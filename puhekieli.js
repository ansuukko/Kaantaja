// Puhekieli -> yleiskieli. Muuttaa suomen puhekielen sellaiseen muotoon, jonka ilmainen kone-
// kääntäjä ymmärtää ("mä oon tullu bussil" -> "minä olen tullut bussilla"). Pelkkiä sääntöjä,
// ei verkkoa eikä maksullisia palveluita.
(function (root) {
  // Kokonaiset sanat (pienillä kirjaimilla). Pidemmät ilmaukset ensin.
  const PHRASES = [
    ['en mä tiiä', 'en tiedä'], ['en mä tiedä', 'en tiedä'], ['emmä tiiä', 'en tiedä'], ['emmä tiedä', 'en tiedä'], ['en tiiä', 'en tiedä'],
    ['ei se mitään', 'ei se haittaa'], ['ihan sama', 'aivan sama'], ['älä viitti', 'älä viitsi'],
    ['mitäs tässä', 'ei mitään erikoista'], ['mitä kuuluu', 'mitä kuuluu'], ['ei oo', 'ei ole'], ['ei ollu', 'ei ollut'],
    ['oot sä', 'oletko sinä'], ['ootko sä', 'oletko sinä'], ['onks se', 'onko se'], ['eiks nii', 'eikö niin'], ['eiks niin', 'eikö niin'],
    ['vai mitä', 'eikö niin'], ['se sano', 'hän sanoi'], ['paljo sä', 'paljonko sinä'], ['paljo se', 'paljonko se'], ['paljo te', 'paljonko te'], ['paljo tää', 'paljonko tämä'], ['paljo toi', 'paljonko tuo'], ['se sanoo', 'hän sanoo'], ['lähen nukkuu', 'lähden nukkumaan'], ['mennään nukkuu', 'mennään nukkumaan'], ['tuu tänne', 'tule tänne'], ['mennään jo', 'mennään jo'],
  ];
  const WORDS = {
    // pronominit
    'ite': 'itse', 'itte': 'itse', 'itellä': 'itsellä', 'itelle': 'itselle', 'itestä': 'itsestä', 'itteä': 'itseä', 'itellään': 'itsellään',
    'viel': 'vielä', 'sil': 'sillä', 'tol': 'tuolla', 'täl': 'tällä', 'kotii': 'kotiin', 'tuntii': 'tuntia', 'rahii': 'rahaa', 'lähettii': 'lähdettiin', 'lähettiin': 'lähdettiin',
    'mä': 'minä', 'mää': 'minä', 'mie': 'minä', 'sä': 'sinä', 'sää': 'sinä', 'sie': 'sinä',
    'mun': 'minun', 'sun': 'sinun', 'mua': 'minua', 'sua': 'sinua', 'mut': 'mutta', 'sut': 'sinut',
    'mul': 'minulla', 'mulla': 'minulla', 'sul': 'sinulla', 'sulla': 'sinulla', 'mulle': 'minulle', 'sulle': 'sinulle',
    'multa': 'minulta', 'sulta': 'sinulta', 'musta': 'minusta', 'susta': 'sinusta', 'muhun': 'minuun', 'suhun': 'sinuun',
    'meil': 'meillä', 'teil': 'teillä', 'niil': 'niillä', 'meiän': 'meidän', 'teiän': 'teidän', 'heiän': 'heidän', 'niiden': 'niiden',
    'meijän': 'meidän', 'teijän': 'teidän',
    'tää': 'tämä', 'toi': 'tuo', 'noi': 'nuo', 'nää': 'nämä', 'tän': 'tämän', 'ton': 'tuon', 'tätä': 'tätä', 'tota': 'tuota',
    'tos': 'tuossa', 'tossa': 'tuossa', 'täs': 'tässä', 'tääl': 'täällä', 'tuol': 'tuolla', 'siel': 'siellä', 'sielt': 'sieltä',
    'täält': 'täältä', 'tuolt': 'tuolta', 'tost': 'tuosta', 'tost': 'tuosta', 'täst': 'tästä', 'siit': 'siitä', 'siin': 'siinä',
    'tollanen': 'tuollainen', 'tällanen': 'tällainen', 'tämmönen': 'tällainen', 'semmonen': 'sellainen', 'sellanen': 'sellainen',
    'tommonen': 'tuollainen', 'millanen': 'millainen', 'minkälainen': 'millainen', 'jollain': 'jollakin', 'jotain': 'jotakin',
    // olla
    'oon': 'olen', 'oot': 'olet', 'oo': 'ole', 'ollu': 'ollut', 'ois': 'olisi', 'olis': 'olisi', 'oisin': 'olisin', 'oisit': 'olisit',
    'oisko': 'olisiko', 'oisitko': 'olisitko', 'ootko': 'oletko', 'ootsä': 'oletko sinä', 'ootsää': 'oletko sinä', 'oonko': 'olenko',
    'onks': 'onko', 'oliks': 'oliko', 'oisks': 'olisiko', 'ollaanks': 'ollaanko', 'ollaa': 'ollaan',
    // muut yleiset verbit
    'tuun': 'tulen', 'tuut': 'tulet', 'tuu': 'tule', 'tuutsä': 'tuletko sinä', 'tuutko': 'tuletko', 'tuliks': 'tuliko', 'tulee': 'tulee',
    'meen': 'menen', 'meet': 'menet', 'mee': 'mene', 'meetsä': 'menetkö sinä', 'meneksä': 'menetkö sinä', 'meetkö': 'menetkö',
    'lähen': 'lähden', 'lähet': 'lähdet', 'lähe': 'lähde', 'lähetää': 'lähdetään', 'lähetään': 'lähdetään', 'lähettiin': 'lähdettiin',
    'tiiän': 'tiedän', 'tiiät': 'tiedät', 'tiiä': 'tiedä', 'tiiäksä': 'tiedätkö sinä', 'tiiätkö': 'tiedätkö', 'tieksä': 'tiedätkö sinä',
    'kattoo': 'katsoo', 'katon': 'katson', 'katot': 'katsot', 'kato': 'katso', 'katotaan': 'katsotaan', 'kattoa': 'katsoa', 'kattonu': 'katsonut',
    'tehään': 'tehdään', 'tehää': 'tehdään', 'tehtii': 'tehtiin', 'nähään': 'nähdään', 'nähää': 'nähdään', 'syyään': 'syödään',
    'haluuks': 'haluatko', 'haluuksä': 'haluatko sinä', 'haluun': 'haluan', 'haluut': 'haluat', 'haluu': 'haluaa',
    'voiksä': 'voitko sinä', 'voiks': 'voiko', 'voisksä': 'voisitko sinä', 'osaaks': 'osaako', 'osaaksä': 'osaatko sinä',
    'sanoin': 'sanoin', 'sanoo': 'sanoo', 'sanoks': 'sanoiko', 'pitäs': 'pitäisi', 'pitäis': 'pitäisi', 'vois': 'voisi', 'voisin': 'voisin',
    'kävin': 'kävin', 'käyny': 'käynyt', 'saatiin': 'saatiin', 'tarviin': 'tarvitsen', 'tarviit': 'tarvitset', 'tarttee': 'tarvitsee',
    'tartteeks': 'tarvitseeko', 'kuulu': 'kuuluu', 'kuuluuks': 'kuuluuko', 'näkyy': 'näkyy', 'jaksa': 'jaksa', 'emmä': 'en minä', 'etsä': 'etkö sinä',
    'eiks': 'eikö', 'eks': 'eikö', 'ettekö': 'ettekö',
    // partikkelit ja sidesanat
    'et': 'että', 'ku': 'kun', 'nii': 'niin', 'sit': 'sitten', 'sitte': 'sitten', 'kans': 'kanssa', 'kyl': 'kyllä', 'vaa': 'vain',
    'mitäs': 'mitä', 'miks': 'miksi', 'mihi': 'mihin', 'mist': 'mistä', 'mis': 'missä', 'mil': 'millä', 'mite': 'miten', 'kuinka': 'kuinka',
    'jos': 'jos', 'ehk': 'ehkä', 'ehkä': 'ehkä', 'emt': 'en tiedä', 'silleen': 'sillä tavalla', 'sillee': 'sillä tavalla', 'tolleen': 'tuolla tavalla',
    'tälleen': 'tällä tavalla', 'vähä': 'vähän', 'paljo': 'paljon', 'aina': 'aina', 'tänää': 'tänään', 'myöhää': 'myöhään', 'aikasin': 'aikaisin', 'nopee': 'nopea', 'helppo': 'helppo', 'vaikee': 'vaikea', 'kivaa': 'kivaa', 'huomenna': 'huomenna', 'eilen': 'eilen',
    'kauheen': 'kauhean', 'tosi': 'tosi', 'hirveen': 'hirveän', 'älyttömän': 'erittäin', 'sairaan': 'erittäin', 'ihan': 'ihan',
    'joo': 'kyllä', 'juu': 'kyllä', 'jep': 'kyllä', 'kiitti': 'kiitos', 'sori': 'anteeksi', 'anteeks': 'anteeksi', 'okei': 'okei',
    // numerot
    'yks': 'yksi', 'kaks': 'kaksi', 'viis': 'viisi', 'kuus': 'kuusi', 'seittemän': 'seitsemän', 'kaheksan': 'kahdeksan', 'yheksän': 'yhdeksän',
    'kakskyt': 'kaksikymmentä', 'kolkyt': 'kolmekymmentä', 'nelkyt': 'neljäkymmentä', 'viiskyt': 'viisikymmentä', 'yheksän': 'yhdeksän',
    'yhet': 'yhdet', 'kahet': 'kahdet', 'yhen': 'yhden', 'kahen': 'kahden', 'yhes': 'yhdessä', 'yhessä': 'yhdessä',
  };
  // Täytesanat, jotka poistetaan (ne sotkevat konekäännöksen)
  const FILLER = new Set(['niinku', 'niinkun', 'tota', 'tuota', 'öö', 'öh', 'ööh', 'äh', 'hmm', 'hmmm', 'tavallaan']);

  const VOWELS = 'aeiouyäö';
  const back = w => /[aou]/.test(w) && !/[äöy]/.test(w);   // vokaalisointu
  const h = (w, a, ä) => back(w) ? a : ä;

  function fixWord(w) {
    if (WORDS[w] !== undefined) return WORDS[w];
    if (w.length < 4) return w;
    // pudonneet sijapäätteet: bussil -> bussilla, kaupast -> kaupasta, siltält -> ..., kotii -> kotiin
    if (/[aeiouyäö]l$/.test(w)) return w + h(w, 'la', 'lä');
    if (/[aeiouyäö]st$/.test(w)) return w + h(w, 'a', 'ä');
    if (/[aeiouyäö]lt$/.test(w)) return w + h(w, 'a', 'ä');
    if (/[aeiouyäö]ll$/.test(w)) return w + h(w, 'a', 'ä');
    // partisiipin loppu-t: ollu -> ollut, menny -> mennyt, sanonu -> sanonut
    if (/[nlrs][uy]$/.test(w) && w.length >= 5) return w + 't';
    // passiivin loppu-n: mennää -> mennään, ollaa -> ollaan, nähää -> nähdään (käsitelty sanalistassa)
    if (/(nn|ll|rr)(aa|ää)$/.test(w)) return w + 'n';
    // kysymysliite -ks -> -ko/-kö: onks -> onko, tuleeks -> tuleeko
    if (/[aeiouyäö]ks$/.test(w) && w.length >= 5) return w.slice(0, -2) + h(w, 'ko', 'kö');
    // -ksä/-tsä -> -ko sinä / -tko sinä: tuleeksä -> tuleeko sinä
    if (/[aeiouyäö]ksä$/.test(w)) return w.slice(0, -3) + h(w.slice(0, -3), 'ko', 'kö') + ' sinä';
    if (/[aeiouyäö]tsä$/.test(w)) return w.slice(0, -3) + 't' + h(w.slice(0, -3), 'ko', 'kö') + ' sinä';
    // passiivin imperfekti: mentii -> mentiin, oltii -> oltiin
    if (/tii$/.test(w)) return w + 'n';
    return w;
  }

  function normalize(text) {
    let t = ' ' + text + ' ';
    // fraasit (kirjainkoosta riippumatta)
    for (const [a, b] of PHRASES) t = t.replace(new RegExp('(^|[\\s,.!?])' + a.replace(/ /g, '\\s+') + '(?=[\\s,.!?]|$)', 'giu'), '$1' + b);
    const toks = t.trim().split(/\s+/).filter(Boolean);
    const out = [];
    for (const tok of toks) {
      const m = tok.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}-]+)([^\p{L}\p{N}]*)$/u);
      if (!m) { out.push(tok); continue; }
      const [, pre, word, post] = m;
      const low = word.toLowerCase();
      if (FILLER.has(low)) { if (post && out.length) out[out.length - 1] += post; continue; }
      // Isolla alkava sana keskellä lausetta on todennäköisesti nimi: vain sanalistan muutokset
      const proper = word[0] !== low[0] && out.length > 0;
      let fixed = proper ? (WORDS[low] !== undefined ? WORDS[low] : low) : fixWord(low);
      if (fixed === low) { out.push(tok); continue; }
      if (word[0] !== low[0]) fixed = fixed[0].toUpperCase() + fixed.slice(1);   // säilytä iso alkukirjain
      out.push(pre + fixed + post);
    }
    return out.join(' ');
  }
  root.puhekieli = { normalize, fixWord };
  if (typeof module !== 'undefined') module.exports = root.puhekieli;
})(typeof window !== 'undefined' ? window : globalThis);
