# Die glühende Kohle – Animationsvideo

Hochformat-Animation (1080 × 1920, 30 fps, 2:13 min) zum Hadith:

> Anas ibn Mālik berichtete, dass der Gesandte Allahs ﷺ sagte: „Es wird eine Zeit auf die Menschen
> zukommen, in der derjenige, der an seiner Religion festhält, so sein wird wie jemand, der eine
> glühende Kohle in der Hand hält.“ — *Jāmiʿ at-Tirmiḏī 2260*

Alle Bilder werden im Code gezeichnet (HTML5-Canvas, keine fremden Grafiken). Die Geräuschkulisse
ist synthetisch und **ohne Musikinstrumente** (Wind, Glut-Knistern, Regen, Stadt, Vögel).
Stimme: ElevenLabs, Stimme „Abdullah“. Schriften: Amiri und EB Garamond (SIL Open Font License).

## Szenen

| Zeit | Szene |
|---|---|
| 0:00 | Eine Glut fällt aus dem Nachthimmel in eine offene Hand |
| 0:06 | Nahaufnahme der Hand, Hadith auf Arabisch |
| 0:13 | Der Bruder auf einem Hügel über der Neon-Stadt, Hadith auf Deutsch |
| 0:23 | „Diese Zeit … ist unsere Zeit.“ – Menschen, die nur auf ihr Handy schauen |
| 0:26 | Nachts: Benachrichtigungen kreisen, das Handy wird umgedreht |
| 0:34 | Freunde: „Komm schon, nur dieses eine Mal!“ – er sagt Nein und geht zur Moschee |
| 0:40 | Verbotenes Geld regnet, er trägt sein erlaubtes Brot – die Münzen werden zu Asche |
| 0:48 | Gebet mitten im Büro, Kollegen starren |
| 0:53 | Regenstraße: alle gehen in eine Richtung, er in die andere (Ṣaḥīḥ Muslim 145) |
| 1:07 | Die Glut brennt, Wörter wehen gegen ihn – die Hand schließt sich fest |
| 1:16 | „Mein Bruder … sei standhaft. Gib nicht auf!“ – Aufstieg, Fallen, Aufstehen |
| 1:29 | Morgendämmerung auf dem Gipfel (Sure Fuṣṣilat 41:30) |
| 1:43 | Die Glut wird zu Licht, das vor ihm herläuft (vgl. Sure al-Ḥadīd 57:12) |
| 1:52 | Bittgebet unter dem Baum (Jāmiʿ at-Tirmiḏī 2140) |
| 2:06 | Abspann: „Halte fest. Gib nicht auf, mein Bruder.“ |

## Quellen im Video

- Jāmiʿ at-Tirmiḏī 2260 – die glühende Kohle
- Ṣaḥīḥ Muslim 145 – „Der Islam begann fremd …“
- Sure Fuṣṣilat 41:30 – „Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann standhaft bleiben …“
- Sure al-Ḥadīd 57:12 – das Licht der Gläubigen läuft vor ihnen her
- Jāmiʿ at-Tirmiḏī 2140 – „Yā Muqallib al-qulūb, ṯabbit qalbī ʿalā dīnik“

## Aufbau

```
src/         index.html, engine.js (Zeichen-Helfer), chars.js (Figuren, Hände, Glut),
             scenes.js (Szenen + Zeitleiste), captions.js (Texte, Zeitstempel), main.js, fonts/
audio/       ambient.py – erzeugt die Geräuschkulisse (numpy, ohne Instrumente)
render/      render.cjs (Bild-für-Bild-Rendering mit Playwright → ffmpeg), snap.cjs (Einzelbilder),
             mux.sh (Video + Geräusche + Stimme mischen)
```

## Erstellen

```bash
node render/render.cjs build/video_noaudio.mp4 3          # Video (3 parallele Prozesse)
python3 audio/ambient.py build/ambient.wav                 # Geräuschkulisse
render/mux.sh build/video_noaudio.mp4 build/ambient.wav build/ohne_stimme.mp4
render/mux.sh build/video_noaudio.mp4 build/ambient.wav build/die_gluehende_kohle.mp4 assets/audio/stimme.mp3
```

Vorschau im Browser: `src/index.html` öffnen und in der Konsole z. B. `render(70)` aufrufen.
Einzelbild: `node render/snap.cjs src/index.html bild.png 70`.

Die Einblendungen sind auf die Zeitstempel von **Take 1** der Abdullah-Stimme abgestimmt
(Stimme beginnt bei 0:00). Bei einer anderen Aufnahme die Zeiten in `src/captions.js` anpassen.

## Sprechertext

Anas ibn Mālik berichtete, dass der Gesandte Allahs ﷺ sagte:
يَأْتِي عَلَى النَّاسِ زَمَانٌ، الصَّابِرُ فِيهِمْ عَلَى دِينِهِ، كَالْقَابِضِ عَلَى الْجَمْرِ
„Es wird eine Zeit auf die Menschen zukommen, in der derjenige, der an seiner Religion festhält,
so sein wird wie jemand, der eine glühende Kohle in der Hand hält.“

Diese Zeit … ist unsere Zeit.
Wenn dein Handy mitten in der Nacht leuchtet und dich ruft … und du es trotzdem weglegst, weil du weißt: Allah sieht dich.
Wenn deine Freunde lachen und sagen: „Komm schon, nur dieses eine Mal“ … und du trotzdem Nein sagst.
Wenn das verbotene Geld schnell kommt und das erlaubte Brot schwer verdient ist … und du trotzdem das Halal wählst.
Wenn du mitten im Alltag dein Gebet verrichtest, während alle dich anstarren.
Dann fühlst du dich manchmal wie ein Fremder. Doch der Prophet ﷺ sagte:
„Der Islam begann fremd und wird wieder fremd werden, so wie er begann. Also Glückseligkeit für die Fremden.“

Ja … es brennt. Die Kohle festzuhalten tut weh. Doch gerade deshalb ist dein Festhalten so kostbar bei Allah.
Mein Bruder … sei standhaft. Gib nicht auf! Und wenn du fällst, dann steh wieder auf und kehre zu Allah zurück.
Jedes Nein zur Sünde, jede Träne in der Nacht … nichts davon geht bei Allah verloren.

Allah sagt: „Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann standhaft bleiben, auf sie kommen die
Engel herab: Fürchtet euch nicht und seid nicht traurig, und freut euch über das Paradies, das euch versprochen wurde.“

Also halte die Glut fest, mein Bruder. Heute brennt sie in deiner Hand … doch in schāʾ Allāh wird am Tag der
Auferstehung Licht vor dir herlaufen. Und bitte Allah, so wie es der Prophet ﷺ oft tat:
يَا مُقَلِّبَ الْقُلُوبِ، ثَبِّتْ قَلْبِي عَلَى دِينِكَ
„O Umwender der Herzen, festige mein Herz auf Deiner Religion.“
