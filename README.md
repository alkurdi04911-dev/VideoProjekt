# Die glühende Kohle – Animationsvideo

Hochformat-Animation (1080 × 1920, 30 fps, 3:04 min) zum Hadith:

> Anas ibn Mālik berichtete, dass der Gesandte Allahs ﷺ sagte: „Es wird eine Zeit auf die Menschen
> zukommen, in der derjenige, der an seiner Religion festhält, so sein wird wie jemand, der eine
> glühende Kohle in der Hand hält.“ — *Jāmiʿ at-Tirmiḏī 2260*

Alle Bilder werden im Code gezeichnet (HTML5-Canvas, keine fremden Grafiken). Die Geräuschkulisse
ist synthetisch und **ohne Musikinstrumente** (Wind, Glut-Knistern, Regen, Stadt, Uhr, Vögel).
Im Video sind nur Männer zu sehen, Gesichter ohne Augen/Mund.
Stimme: ElevenLabs (eleven_v4), Stimme „Adam“ – Deutsch, arabische Namen, Ahādīth und Verse auf Arabisch.
Wasserzeichen oben links: **Riya Rast** (Kurmancî: „der richtige Weg“).
Schriften: Amiri und EB Garamond (SIL Open Font License).

## Szenen (Version 3, Stimme Adam)

| Zeit | Szene |
|---|---|
| 0:00 | Eine Hand umschließt die glühende Kohle von Anfang an (Finger von oben über der Glut, Daumen seitlich, Licht durch die Fingerspalten), hebt sie ins Bild und greift beim „… sagte:“ fester zu |
| 0:09 | Nahaufnahme der Hand, Hadith auf Arabisch |
| 0:18 | Der Bruder auf einem Hügel über der Neon-Stadt, Hadith auf Deutsch |
| 0:28 | „Diese Zeit … ist unsere Zeit.“ – Menschen, die nur auf ihr Handy schauen |
| 0:31 | Prüfung im Klassenzimmer: alle schreiben ab, ein Spickzettel wird ihm hingehalten – er lehnt ab und bleibt ehrlich |
| 0:38 | Freunde: „Komm schon, nur dieses eine Mal!“ – er sagt Nein und geht zur Moschee |
| 0:45 | Verbotenes Geld regnet, er hält sein erlaubtes Brot – die Münzen werden zu Asche |
| 0:53 | Gebet mitten im Büro, Kollegen starren |
| 0:57 | Regenstraße: alle gehen in eine Richtung, er in die andere (Ṣaḥīḥ Muslim 145, arabisch + deutsch) |
| 1:20 | Die Glut brennt, Wörter wehen gegen ihn – die Hand schließt sich zur Faust, das Licht dringt durch die Finger |
| 1:29 | „Mein Bruder … sei standhaft. Gib nicht auf!“ – Aufstieg, Fallen, Aufstehen |
| 1:44 | Morgendämmerung auf dem Gipfel (Sure Fuṣṣilat 41:30, arabisch + deutsch) |
| 2:15 | Die Glut wird zu Licht, das vor ihm herläuft (Sure al-Ḥadīd 57:12, arabisch + deutsch) |
| 2:42 | Bittgebet unter dem Baum, beide Hände erhoben (Jāmiʿ at-Tirmiḏī 2140) |
| 2:57 | Abspann: „Halte fest. Gib nicht auf, mein Bruder.“ |

## Quellen im Video

- Jāmiʿ at-Tirmiḏī 2260 (Kitāb al-Fitan), überliefert von Anas ibn Mālik – die glühende Kohle
- Ṣaḥīḥ Muslim 145 (Kitāb al-Īmān), überliefert von Abū Hurayra – „Der Islam begann fremd …“
- Sure Fuṣṣilat 41:30 – „Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann standhaft bleiben …“
- Sure al-Ḥadīd 57:12 – „An dem Tag, an dem du die gläubigen Männer und Frauen siehst, wie ihr Licht ihnen vorauseilt …“
- Jāmiʿ at-Tirmiḏī 2140 (Kitāb al-Qadar), überliefert von Anas ibn Mālik – „Yā Muqallib al-qulūb, ṯabbit qalbī ʿalā dīnik“

## Aufbau

```
src/         index.html, engine.js (Zeichen-Helfer), chars.js (Figuren, Hände, Glut),
             scenes.js (Szenen), timeline.js (Zeitleiste zur Stimme), captions.js (Texte, Zeitstempel,
             Wasserzeichen), main.js, fonts/
audio/       ambient.py – erzeugt die Geräuschkulisse (numpy, ohne Instrumente)
             sprechertext_v3.txt – Text, wie er an ElevenLabs ging (Adam)
render/      render.cjs (Bild-für-Bild-Rendering mit Playwright → ffmpeg), snap.cjs (Einzelbilder),
             mux.sh (Video + Geräusche + Stimme mischen)
blender/     Versuch einer 3D-Fassung (Blender, Eevee) – nicht weiterverfolgt
```

## Erstellen

```bash
node render/render.cjs build/video_v3_noaudio.mp4 3        # Video (3 parallele Prozesse)
python3 audio/ambient.py build/ambient.wav                 # Geräuschkulisse
render/mux.sh build/video_v3_noaudio.mp4 build/ambient.wav build/ohne_stimme.mp4
render/mux.sh build/video_v3_noaudio.mp4 build/ambient.wav build/die_gluehende_kohle.mp4 assets/audio/adam_take1.mp3
```

Vorschau im Browser: `src/index.html` öffnen und in der Konsole z. B. `render(70)` aufrufen.
Einzelbild: `node render/snap.cjs src/index.html bild.png 70`.

Die Einblendungen sind auf die Zeitstempel von **Take 1 der Adam-Stimme** (176,6 s) abgestimmt
(Stimme beginnt bei 0:00). Bei einer anderen Aufnahme die Anker in `src/timeline.js`,
die Zeiten in `src/captions.js` und `ANCHORS` in `audio/ambient.py` anpassen.

## Sprechertext

Siehe `audio/sprechertext_v3.txt` (arabische Wörter in arabischer Schrift mit Vokalzeichen,
damit sie arabisch ausgesprochen werden; Regieanweisungen in eckigen Klammern).
