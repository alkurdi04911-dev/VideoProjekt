# Vier Merkmale: Animationsvideo

Hochformat-Animation (1080 × 1920, 30 fps) zum Hadith Ṣaḥīḥ Muslim 58:

> „Es gibt vier Merkmale; wer sie alle aufweist, ist ein reiner Heuchler, und wer eines dieser Merkmale aufweist,
> hat eines der Merkmale der Heuchelei, bis er es aufgibt: Wenn er spricht, lügt er; wenn er einen Bund schließt,
> bricht er ihn; wenn er ein Versprechen gibt, bricht er es; und wenn er streitet, greift er zu obszöner Sprache.“

**Leitmotiv: ein Spiegel.** Bei jedem Merkmal bekommt er einen Riss. Am Ende, bei der Reue, füllen sich die Risse
mit Gold, und der Spiegel wird wieder blank (Jāmiʿ at-Tirmiḏī 3334).
Skript: `skript_v1.md`, Sprechertext: `sprechertext_v1.txt`.

- Im Video sind nur Männer zu sehen. Wasserzeichen: **Riya Rast**; im Abspann erscheint das Logo groß
  (die Wege zeichnen sich, das Licht geht auf, dann der Schriftzug) und bleibt bis zum letzten Bild.
- Die Geräuschkulisse kommt **ohne Musikinstrumente** aus: Raumklang, Stadt, Wind, Fahne, Schritte, Glasrisse,
  Handy, Tastatur, Uhr, Tür und Vögel, alles synthetisch mit numpy erzeugt.
- Hadith-Nummern und Versangaben werden nicht gesprochen, sie stehen nur als Quelle im Bild.

## Ton

- **Sprecher:** Gemini-TTS, Stimme **Algenib**, sechs Teile (`zeiten.py`, `TEILE`).
  Der Text ist deutsch. Arabische Begriffe (ﷺ, raḍiyallāhu ʿanhumā, Namen, Allah) stehen im Prompt in arabischer
  Schrift, damit die Stimme sie arabisch ausspricht. Jeder Teil wurde mit Whisper geprüft: Deutsch Wort für Wort,
  arabische Stellen Buchstabe für Buchstabe.
- **Rezitation aṣ-Ṣaff 61:2–3:** Scheich **Yasser ad-Dosari** (everyayah.com, `Yasser_Ad-Dussary_128kbps`,
  `061002.mp3` und `061003.mp3` in `audio/quran/`, nicht im Repository).

## Aufbau

```
zeiten.py      Sprechertext mit Zeitmarken ([#block], {marke}, |, ||, *gold*) → web/zeiten.js
               „ton“: schneidet die Takes, fügt die Rezitation ein, misst jedes Wort (Whisper) → build/vm_stimme.wav
ambient.py     Geräuschfläche + Effekte, Zeitpunkte aus web/zeiten.js und web/timeline.js
mische.py      Stimme + Fläche (unter der Stimme abgesenkt) + Effekte → -16 LUFS, unter das Video
web/           index.html, scenes.js (Szenen), timeline.js (Schnitte in den Sprechpausen),
               captions.js (Untertitel, Arabisch, Quellen, Wasserzeichen), main.js (Abspann mit Logo),
               logo.js (Logo „Riya Rast“), logo.html, zeiten.js (erzeugt)
logo_export.cjs  Logo als PNG: durchsichtig (2400 × 820) und quadratisch auf Dunkel (1080 × 1080)
```

Gezeichnet wird mit der Engine aus `../src` (engine.js, chars.js).

## Erstellen

```bash
VM_STIMMPROBE=<arbeitsordner> python vier_merkmale/zeiten.py ton <ordner-mit-takes> Algenib   # build/vm_stimme.wav + web/zeiten.js
python3 vier_merkmale/ambient.py build/vm_flaeche.wav build/vm_effekte.wav
HTML=vier_merkmale/web/index.html node render/render.cjs build/vm_video_ohne_ton.mp4 3
python3 vier_merkmale/mische.py build/vm_video_ohne_ton.mp4 build/vm_stimme.wav \
        build/vm_flaeche.wav build/vm_effekte.wav build/Vier_Merkmale.mp4
```

`VM_STIMMPROBE` ist der Arbeitsordner der Aufnahmen: `narr/<teil>.txt` (die Prompts, gegen die `zeiten.py` den Text prüft),
`whisper/` (Whisper medium) und `whisper_large/` (large-v3 als CTranslate2-Modell).
Beim Zusammensetzen wird der Störimpuls entfernt, den Gemini-TTS ans Ende jedes Takes hängt. Ein De-Esser dämpft die
lautesten S-Laute, und die Ränder werden weich ausgeblendet.

Einzelbild zum Prüfen: `node render/snap.cjs vier_merkmale/web/index.html bild.png 42.5`.
Ohne Takes schätzt `python3 vier_merkmale/zeiten.py` die Zeiten (14 Zeichen/s), damit die Szenen vorab laufen.
