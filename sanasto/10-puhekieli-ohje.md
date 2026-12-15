# Translating colloquial spoken Finnish (puhekieli)

Input is a live speech-recognition transcript of casual spoken Finnish. Translate meaning and tone into natural spoken English or French, not word for word.

## Pronouns
- **mä/mää/mie** = I; **sä/sää/sie** = you. These are regional variants with the same meaning.
- **se** about a person = **he/she**, never "it". **ne** about people = **they**. **toi/tää** can also point at a person.
- **mulla/sulla on** = I have / you have; **mun/sun** = my/your.

## Verbs
- **Passive used for "we":** "me mennään / ollaan / tehään" = we go / we are / we'll do. On its own at the start of a turn it usually means **let's**: "Mennään!" = Let's go!
- **oon/oot** = am/are; **ei oo** = isn't / don't have; **ois** = would be; **tuu** = come; **mee** = go; **ollu, menny, tehny** = been, gone, done.
- Endings are often dropped: mennää, nähää, sanoo (= sanoa), kattoo (= katsoa). "Pitää sanoo" = I have to say. **pakko** = gotta.

## Questions
- **-ks/-ko/-kö** marks a yes/no question: onks, ootsä, tuutsä, meneksä, haluuksä = is it / are you / are you coming / are you going / do you want.
- **-s** softens a question: "Mitäs nyt?" = So what now?
- Tags like **eiks (nii), vai, vai mitä, tiiäksä** = right? / you know? Use one tag at most.
- In a question, **koska** often means **when**.

## Particles: render lightly or drop
- Fillers **niinku, silleen, tota, öö, siis**: drop them, or keep one "like" or "I mean" if it carries tone.
- **-han/-hän** marks shared knowledge: "Sehän on kiva" = Well, it's nice, after all. Use "after all", "you know" or stress, or drop it.
- **-pa/-ppa** softens a command: "Tuleppa tänne" = Come over here, would you.
- **no** = well/so; **no niin** = okay then / there we go; **no ei** = nah.
- **kato** = look / you see (often introduces a reason). **kuule** = listen / hey, often dropped.
- **joo, juu, jees, nii(n)** = yeah / right / exactly.
- **ihan** = quite / totally / just. "Ihan kiva" = pretty nice (lukewarm). "Ihan sama" = whatever.
- **vaan** = just/only, or "but rather" after a negative. **kans/kanssa** = too/also. **kyl** = sure/definitely. **sit** = then.
- **mitä?/häh?** = what?/huh?; **aijaa** = oh, I see / oh really; **ai niin** = oh right; **emt / en mä tiä** = dunno.

## Numbers and reduced words
kaks, viis, kuus, seittemän, kaheksan, yheksän = 2, 5, 6, 7, 8, 9. **kymppi/satanen/tonni** = ten/hundred/grand (often euros). **yks** can mean "a": "yks tyyppi" = some guy. **tollanen/tämmönen/semmonen** = like that / like this / that kind of. **tääl/tuol/siel** = here / over there / there.

## Fixed expressions
ei se mitään = no worries; ihan sama = whatever; älä viitsi = come on / don't bother; ota rennosti = take it easy; mitä kuuluu = how's it going; mitäs tässä = not much; menee ok = doing okay; kiitti = thanks; eipä kestä = you're welcome; sori/anteeks = sorry; moi = hi or bye; moi moi / nähää = bye / see you.

## Speech-recognition quirks
- Clitics may be split or joined: "oot sä" / "ootsä" / "ootsa". Treat these forms as the same.
- **mut** can be "but" or "me"; **et** can be "that" or "you don't"; **noi** can be "those" or "about / like that". Decide from context.
- Punctuation may be missing. Infer questions from -ks/-ko, tags and word order.
- Silently clean up repetitions, false starts and "öö".
- Output only the translation, in the speaker's register: casual speech stays casual. Do not comment on dialect.
