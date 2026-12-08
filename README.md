# Die glühende Kohle – Animationsvideo

Hochformat-Animation (1080 × 1920, 30 fps, 4:03 min) zum Hadith:

> Anas ibn Mālik berichtete, dass der Gesandte Allahs ﷺ sagte: „Es wird eine Zeit auf die Menschen
> zukommen, in der derjenige, der an seiner Religion festhält, so sein wird wie jemand, der eine
> glühende Kohle in der Hand hält.“ — *Jāmiʿ at-Tirmiḏī 2260*

Alle Bilder werden im Code gezeichnet (HTML5-Canvas, keine fremden Grafiken). Die Geräuschkulisse
ist synthetisch und **ohne Musikinstrumente** (Wind, Glut-Knistern, Regen, Stadt, Uhr, Vögel).
Im Video sind nur Männer zu sehen, Gesichter ohne Augen/Mund.
Wasserzeichen oben links: **Riya Rast** (Kurmancî: „der richtige Weg“).
Schriften: Amiri und EB Garamond (SIL Open Font License).

**Ton (Version 4):**
- Deutscher Text, Übersetzungen und Quellenangaben: ElevenLabs (eleven_v4), Stimme „Bastian – Clear, Deep“, Take 1 (178,2 s).
- Qurʾān-Verse: echte Rezitation von Scheich **Yasser ad-Dosari** (everyayah.com, `Yasser_Ad-Dussary_128kbps`,
  Dateien `041030.mp3` und `057012.mp3`, abgelegt in `audio/quran/`, nicht im Repository).
- Die arabischen Ahādīth werden nicht gesprochen; sie stehen als Text über der deutschen Übersetzung.
- Jeder arabische Hadith-Text steht nur zusammen mit seiner deutschen Übersetzung im Bild, und zwar genau so lange,
  wie Bastian die Übersetzung und die Quellenangabe spricht. Arabischer Text ohne Deutsch erscheint nur bei den
  Qurʾān-Versen, während Yasser ad-Dosari sie hörbar rezitiert (Wort für Wort eingeblendet).
- Szenenwechsel liegen in den Sprechpausen: die Überblendung ist fertig, bevor der nächste Satz beginnt.

## Szenen (Version 4)

| Zeit | Szene |
|---|---|
| 0:00 | Titel. Eine Hand umschließt die glühende Kohle (Finger von oben über der Glut, Daumen seitlich, Licht durch die Fingerspalten), hebt sie ins Bild und greift beim „… sagte:“ fester zu |
| 0:12 | Nahaufnahme der Hand – Hadith arabisch im Bild, deutsch gesprochen |
| 0:17 | Der Bruder auf einem Hügel über der Neon-Stadt, „Überliefert von at-Tirmiḏī …“ |
| 0:27 | „Diese Zeit … ist unsere Zeit.“ – Menschen, die nur auf ihr Handy schauen |
| 0:30 | Prüfung im Klassenzimmer: alle schreiben ab, ein Spickzettel wird ihm hingehalten – er lehnt ab und bleibt ehrlich |
| 0:38 | Freunde: „Komm schon, nur dieses eine Mal!“ – er sagt Nein und geht zur Moschee |
| 0:45 | Verbotenes Geld regnet, er hält sein erlaubtes Brot – die Münzen werden zu Asche |
| 0:52 | Gebet mitten im Büro, Kollegen starren |
| 0:57 | Regenstraße: alle gehen in eine Richtung, er in die andere (Ṣaḥīḥ Muslim 145) |
| 1:16 | Die Glut brennt, geflüsterte Wörter wehen gegen ihn – die Hand schließt sich zur Faust, das Licht dringt durch die Finger |
| 1:32 | „Yā akhī … sei standhaft. Gib nicht auf!“ – Aufstieg, Fallen, Aufstehen |
| 1:48 | Gipfel im Morgengrauen: Yasser ad-Dosari rezitiert Fuṣṣilat 41:30, danach die Übersetzung |
| 2:36 | Die Glut wird zu Licht, das vor ihm herläuft: Rezitation al-Ḥadīd 57:12, danach die Übersetzung |
| 3:37 | Bittgebet unter dem Baum, beide Hände erhoben (Jāmiʿ at-Tirmiḏī 2140) |
| 3:52 | Abspann: „Halte fest. Gib nicht auf, mein Bruder. Teile diese Erinnerung …“ |

## Quellen im Video

- Jāmiʿ at-Tirmiḏī 2260 (Kitāb al-Fitan), überliefert von Anas ibn Mālik – die glühende Kohle
- Ṣaḥīḥ Muslim 145 (Kitāb al-Īmān), überliefert von Abū Hurayra – „Der Islam begann fremd …“
- Sure Fuṣṣilat 41:30 – „Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann standhaft bleiben …“
- Sure al-Ḥadīd 57:12 (vollständig) – „An dem Tag, an dem du die gläubigen Männer und Frauen siehst, wie ihr Licht ihnen vorauseilt …“
- Jāmiʿ at-Tirmiḏī 2140 (Kitāb al-Qadar), überliefert von Anas ibn Mālik – „Yā Muqallib al-qulūb, ṯabbit qalbī ʿalā dīnik“

## Aufbau

```
src/         index.html, engine.js (Zeichen-Helfer), chars.js (Figuren, Hände, Glut),
             scenes.js (Szenen), timeline.js (Zeitleiste zur Stimme), captions.js (Texte, Zeitstempel,
             Wasserzeichen), main.js, fonts/
audio/       ambient.py – erzeugt die Geräuschkulisse (numpy, ohne Instrumente; Zeitanker aus src/timeline.js)
             sprechertext_v5_bastian.txt – Text, wie er an ElevenLabs ging (Bastian)
             quran/ – Rezitationen Yasser ad-Dosari (lokal, siehe oben)
render/      render.cjs (Bild-für-Bild-Rendering mit Playwright → ffmpeg), snap.cjs (Einzelbilder),
             stimme_v4.sh (Bastian + Rezitationen zu einer Sprecherspur), mux.sh (Video + Geräusche + Stimme)
blender/     Versuch einer 3D-Fassung (Blender, Eevee) – nicht weiterverfolgt
```

## Erstellen

```bash
node render/render.cjs build/video_v4_noaudio.mp4 3        # Video (3 parallele Prozesse)
python3 audio/ambient.py build/ambient_v4.wav              # Geräuschkulisse
render/stimme_v4.sh audio/bastian_take1.mp3 build/stimme_v4.wav  # Sprecherspur (Bastian + Yasser ad-Dosari)
render/mux.sh build/video_v4_noaudio.mp4 build/ambient_v4.wav build/die_gluehende_kohle_v4.mp4 build/stimme_v4.wav
```

Vorschau im Browser: `src/index.html` öffnen und in der Konsole z. B. `render(70)` aufrufen.
Einzelbild: `node render/snap.cjs src/index.html bild.png 70`.

Alle Einblendungen sind auf **Bastian Take 1** (Zeitstempel aus der Transkription) und die Länge der
beiden Rezitationen abgestimmt (Schnittpunkte in `render/stimme_v4.sh`). Bei einer anderen Aufnahme
die Anker in `src/timeline.js` und die Zeiten in `src/captions.js` anpassen; `audio/ambient.py`
liest die Anker selbst aus `src/timeline.js`.

## Sprechertext

Siehe `audio/sprechertext_v5_bastian.txt` (Regieanweisungen in eckigen Klammern; an den Stellen
`[long pause]` nach „… sagt:“ wird die Rezitation eingesetzt).
