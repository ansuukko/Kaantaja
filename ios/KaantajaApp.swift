// Kääntäjä: kuuntelee ranskaa iPhonen mikrofonilla ja puhuu englanniksi AirPodiin.
// iOS 18+, kaikki tapahtuu laitteella (Apple Speech + Apple Translation + AVSpeechSynthesizer).

import SwiftUI
import AVFoundation
import Speech
import Translation

@main
struct KaantajaApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

// MARK: - UI

struct ContentView: View {
    @StateObject private var engine = ListenEngine()
    @State private var config: TranslationSession.Configuration?

    var body: some View {
        VStack(spacing: 16) {
            Text("Ranska → englanti")
                .font(.largeTitle.bold())

            Text(engine.status)
                .font(.subheadline)
                .foregroundStyle(.secondary)

            ScrollViewReader { proxy in
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(engine.lines) { line in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(line.english).font(.title3)
                                Text(line.french).font(.footnote).foregroundStyle(.secondary)
                            }
                            .id(line.id)
                        }
                        if !engine.partial.isEmpty {
                            Text(engine.partial).font(.footnote).italic().foregroundStyle(.tertiary)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding()
                }
                .onChange(of: engine.lines.count) {
                    if let last = engine.lines.last { proxy.scrollTo(last.id, anchor: .bottom) }
                }
            }

            HStack {
                Text("Puhenopeus")
                Slider(value: $engine.speechRate, in: 0.45...0.65)
            }
            .padding(.horizontal)

            Button {
                if engine.isRunning {
                    engine.stop()
                } else {
                    // Käynnistää käännösistunnon (lataa ranska–englanti-mallit tarvittaessa).
                    config = TranslationSession.Configuration(
                        source: Locale.Language(identifier: "fr"),
                        target: Locale.Language(identifier: "en"))
                    Task { await engine.start() }
                }
            } label: {
                Text(engine.isRunning ? "Lopeta" : "Aloita kuuntelu")
                    .font(.title2.bold())
                    .frame(maxWidth: .infinity, minHeight: 64)
            }
            .buttonStyle(.borderedProminent)
            .tint(engine.isRunning ? .red : .blue)
            .padding()
        }
        // Käännösistunto elää tämän silmukan ajan ja kääntää jokaisen valmiin lauseenpätkän.
        .translationTask(config) { session in
            do {
                try await session.prepareTranslation()
            } catch {
                engine.status = "Käännösmallin lataus epäonnistui: \(error.localizedDescription)"
                return
            }
            for await chunk in engine.chunks {
                do {
                    let response = try await session.translate(chunk)
                    engine.deliver(french: chunk, english: response.targetText)
                } catch {
                    engine.status = "Käännösvirhe: \(error.localizedDescription)"
                }
            }
        }
    }
}

// MARK: - Kuuntelu, pätkintä ja puhe

struct Line: Identifiable {
    let id = UUID()
    let french: String
    let english: String
}

@MainActor
final class ListenEngine: NSObject, ObservableObject {
    @Published var lines: [Line] = []
    @Published var partial = ""
    @Published var status = "Valmis"
    @Published var isRunning = false
    @Published var speechRate: Double = Double(AVSpeechUtteranceDefaultSpeechRate) + 0.03

    /// Valmiit ranskankieliset pätkät käännettäväksi.
    let chunks: AsyncStream<String>
    private let chunkSink: AsyncStream<String>.Continuation

    private let audioEngine = AVAudioEngine()
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "fr-FR"))
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private let synth = AVSpeechSynthesizer()

    // Pätkintä: sanat, jotka on jo lähetetty käännettäväksi tämän tunnistuspyynnön sisällä.
    private var words: [String] = []
    private var committed = 0
    private var silenceTimer: Timer?
    private var requestGeneration = 0

    /// Tauko, jonka jälkeen pätkä lähetetään (sekunteja). Pienempi = nopeampi mutta katkonaisempi.
    private let pause: TimeInterval = 0.55
    /// Pitkässä yhtäjaksoisessa puheessa pätkä lähetetään viimeistään näin monen sanan jälkeen.
    private let maxWords = 12

    override init() {
        var sink: AsyncStream<String>.Continuation!
        chunks = AsyncStream { sink = $0 }
        chunkSink = sink
        super.init()
    }

    func start() async {
        guard await Self.requestPermissions() else {
            status = "Salli mikrofoni ja puheentunnistus Asetuksista."
            return
        }
        guard let recognizer, recognizer.isAvailable else {
            status = "Ranskan puheentunnistus ei ole saatavilla."
            return
        }
        do {
            try configureAudioSession()
            try startAudioEngine()
            startRecognition()
            isRunning = true
            UIApplication.shared.isIdleTimerDisabled = true
            status = recognizer.supportsOnDeviceRecognition
                ? "Kuuntelen (laitteella)…" : "Kuuntelen (verkon kautta)…"
        } catch {
            status = "Äänen käynnistys epäonnistui: \(error.localizedDescription)"
        }
    }

    func stop() {
        isRunning = false
        silenceTimer?.invalidate()
        task?.cancel()
        request?.endAudio()
        audioEngine.stop()
        audioEngine.inputNode.removeTap(onBus: 0)
        synth.stopSpeaking(at: .immediate)
        UIApplication.shared.isIdleTimerDisabled = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        status = "Pysäytetty"
        partial = ""
    }

    /// Kutsutaan käännöksen valmistuttua: näytä ja puhu.
    func deliver(french: String, english: String) {
        lines.append(Line(french: french, english: english))
        if lines.count > 200 { lines.removeFirst(lines.count - 200) }

        let u = AVSpeechUtterance(string: english)
        u.voice = AVSpeechSynthesisVoice(language: "en-US")
        // Jos jonoa kertyy, puhu hieman nopeammin, jotta viive ei kasva.
        let backlog = synth.isSpeaking ? 0.06 : 0
        u.rate = Float(min(speechRate + backlog, Double(AVSpeechUtteranceMaximumSpeechRate)))
        u.preUtteranceDelay = 0
        u.postUtteranceDelay = 0
        synth.speak(u)
    }

    // MARK: Ääni

    private func configureAudioSession() throws {
        let s = AVAudioSession.sharedInstance()
        // allowBluetoothA2DP ilman allowBluetooth: ääni AirPodiin hyvälaatuisena,
        // mutta mikrofonina pysyy iPhonen oma mikki (AirPodin mikki kuulisi vain sinut).
        try s.setCategory(.playAndRecord, mode: .default,
                          options: [.allowBluetoothA2DP, .mixWithOthers])
        try s.setActive(true)
        if let builtIn = s.availableInputs?.first(where: { $0.portType == .builtInMic }) {
            try? s.setPreferredInput(builtIn)
        }
    }

    private func startAudioEngine() throws {
        let input = audioEngine.inputNode
        let format = input.outputFormat(forBus: 0)
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            // Ajetaan ääniketjun säikeessä: välitetään suoraan nykyiselle pyynnölle.
            self?.currentRequestBox.request?.append(buffer)
        }
        audioEngine.prepare()
        try audioEngine.start()
    }

    /// Säieturvallinen laatikko, josta äänisäie lukee nykyisen pyynnön.
    private nonisolated let currentRequestBox = RequestBox()

    // MARK: Tunnistus

    private func startRecognition() {
        guard let recognizer else { return }
        requestGeneration += 1
        let generation = requestGeneration

        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        req.taskHint = .dictation
        if recognizer.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true }
        req.addsPunctuation = true
        request = req
        currentRequestBox.request = req
        words = []
        committed = 0

        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            let text = result?.bestTranscription.formattedString
            let isFinal = result?.isFinal ?? false
            Task { @MainActor in
                guard let self, self.isRunning, generation == self.requestGeneration else { return }
                if let text { self.handle(text: text) }
                if isFinal || error != nil {
                    // Pyyntö päättyi (tauko, aikaraja tai virhe): lähetä loput ja aloita uusi.
                    self.commit(all: true)
                    self.request?.endAudio()
                    self.startRecognition()
                }
            }
        }
    }

    private func handle(text: String) {
        words = text.split(separator: " ").map(String.init)
        partial = words.dropFirst(min(committed, words.count)).joined(separator: " ")

        if words.count - committed >= maxWords {
            // Pitkä puhe ilman taukoa: lähetä kaikki paitsi kaksi viimeistä (ne voivat vielä muuttua).
            commit(upTo: words.count - 2)
        }
        silenceTimer?.invalidate()
        silenceTimer = Timer.scheduledTimer(withTimeInterval: pause, repeats: false) { [weak self] _ in
            Task { @MainActor in self?.commit(all: true) }
        }
    }

    private func commit(all: Bool) { commit(upTo: words.count) }

    private func commit(upTo end: Int) {
        guard end > committed, end <= words.count else { return }
        let chunk = words[committed..<end].joined(separator: " ")
        committed = end
        partial = words.dropFirst(committed).joined(separator: " ")
        if !chunk.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            chunkSink.yield(chunk)
        }
    }

    // MARK: Luvat

    private static func requestPermissions() async -> Bool {
        let speech = await withCheckedContinuation { c in
            SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0 == .authorized) }
        }
        let mic = await AVAudioApplication.requestRecordPermission()
        return speech && mic
    }
}

final class RequestBox: @unchecked Sendable {
    private let lock = NSLock()
    private var _request: SFSpeechAudioBufferRecognitionRequest?
    var request: SFSpeechAudioBufferRecognitionRequest? {
        get { lock.withLock { _request } }
        set { lock.withLock { _request = newValue } }
    }
}
