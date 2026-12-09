# Zwei Männer – Animationsvideo

Hochformat-Animation (1080 × 1920, 30 fps) nach dem Vorbild von *Die glühende Kohle* ([../README.md](../README.md)) und *Vier Merkmale*.

**Thema:** Zwei Männer in derselben Stadt – der eine betet und bleibt in jeder Prüfung (Kündigung, zerbrochene Ehe, Krankheit) dankbar und geduldig; der andere hat äußerlich alles, betet aber gar nicht, klagt und lebt in innerer Enge.

- Alle Bilder werden im Code auf HTML5-Canvas gezeichnet (nutzt die gemeinsame Engine aus `../src` und das Logo aus `../vier_merkmale/web/logo.js`).
- **Nur Männer zu sehen**, Gesichter ohne Augen/Mund. (Die zerbrochene Ehe wird still über das leere Haus, zwei Tassen, den Ehering neben einem Brief und einen Koffer dargestellt.)
- **Ohne Musikinstrumente:** synthetische Geräuschkulisse (Wind, Regen, Stadt, Wecker, Krankenhaus-EKG-Ton, Schritte, Papier, Morgenvögel).
- Wasserzeichen oben links und animierter Abspann: **Riya Rast**.
- Schriften: Amiri und EB Garamond (`../src/fonts`).

## Im Video verwendete Quellen (exakt 3 Qurʾān-Verse + 2 Hadithe)

### Qurʾān-Verse (Rezitation Scheich Yasser ad-Dosari, everyayah.com `Yasser_Ad-Dussary_128kbps`)
- **Sure al-Baqara 2:153** (`002153.mp3`) – *„O ihr, die ihr glaubt, sucht Hilfe in der Geduld und im Gebet. Wahrlich, Allah ist mit den Geduldigen.“*
- **Sure Ṭā-Hā 20:124** (`020124.mp3`) – *„Und wer sich von Meiner Ermahnung abwendet, für den wird es ein beengtes Leben geben, und Wir werden ihn am Tag der Auferstehung blind versammeln.“*
- **Sure Ibrāhīm 14:7** (`014007.mp3`) – *„Und als euer Herr verkündete: ‚Wenn ihr dankbar seid, werde Ich euch gewiss noch mehr geben; wenn ihr aber undankbar seid, dann ist Meine Strafe wahrlich streng.‘“*

### Authentische Hadithe
- **Ṣaḥīḥ Muslim 2999** (Ṣuhayb ibn Sinān) – *„Wunderbar ist die Angelegenheit des Gläubigen! Denn jede seiner Angelegenheiten ist gut für ihn – und das gilt für niemanden außer dem Gläubigen: Wenn ihm etwas Erfreuliches widerfährt, ist er dankbar, und das ist gut für ihn; und wenn ihn ein Schaden trifft, ist er geduldig, und das ist gut für ihn.“*
- **Ṣaḥīḥ al-Buḫārī 5641** (Abū Saʿīd al-Ḫudrī & Abū Hurayra) – *„Keinen Muslim trifft Müdigkeit, Krankheit, Sorge, Kummer, Leid oder Betrübnis – nicht einmal ein Dorn, der ihn sticht –, ohne dass Allah ihm dadurch etwas von seinen Sünden tilgt.“*

## Szenen (14 Szenen)

| Nr. | Szene | Inhalt |
|---|---|---|
| 1 | `scIntro` | Split-Screen über nächtlicher Stadt: Mann 1 mit warmem Herzlicht vs. Mann 2 im kalten Handylicht |
| 2 | `scFajr` | Morgengebet (Qiyām → Rukūʿ → Suǧūd) vs. Wecker wegdrücken & eingerollter Gebetsteppich |
| 3 | `scHadith1` | Hadith 1 (**Ṣaḥīḥ Muslim 2999**) – Mann 1 auf dem Hügel im Morgengrauen |
| 4 | `scJob` | Prüfung 1: Kündigung im Regen vor dem Bürogebäude → „Al-ḥamdu lillāh, mein Versorger ist Allah“ |
| 5 | `scMarriage` | Prüfung 2: Zerbrochene Ehe – stilles Haus, zwei Tassen, Ehering, Koffer → stilles Bittgebet auf dem Teppich |
| 6 | `scIllness` | Prüfung 3: Krankenhausbett, Tropf, EKG-Monitor + Hadith 2 (**Ṣaḥīḥ al-Buḫārī 5641**) |
| 7 | `scSabrPrayer` | Suǧūd im Sturm vor dem Bogenfenster – Rezitation **Sure al-Baqara 2:153** |
| 8 | `scMan2Life` | Mann 2: voller Tisch, Neon-Aussicht, eingerollter Gebetsteppich, rastlose Klagen |
| 9 | `scNoPrayer` | Abkehr vom Gebet (Moschee im Rücken, Schattenwände rücken näher) |
| 10 | `scNarrow` | Das beengte Leben zwischen engen Mauern – Rezitation **Sure Ṭā-Hā 20:124** |
| 11 | `scContrast` | Direkter Split-Screen-Vergleich: reich im Herzen vs. arm in der Seele |
| 12 | `scShukr` | Goldener Sonnenaufgang & offener Weg – Rezitation **Sure Ibrāhīm 14:7** |
| 13 | `scDua` | Friedlicher Morgen unter dem Baum – Aufruf zu Gebet & Dankbarkeit |
| 14 | `scOutro` | Abschlusskarten („Bete. Sei dankbar.“) + großes animiertes Logo **Riya Rast** |

## Erstellen

```bash
# 1. Zeiten berechnen (ohne Takes vorab schätzen; mit Takes: `zeiten.py ton <takes-ordner> [stimme]`)
python3 zwei_maenner/zeiten.py schaetzen

# 2. Geräuschkulisse erzeugen
python3 zwei_maenner/ambient.py build/zm_flaeche.wav build/zm_effekte.wav

# 3. Video Bild für Bild rendern (nutzt das gemeinsame render/render.cjs)
HTML=zwei_maenner/web/index.html node render/render.cjs build/zm_video_ohne_ton.mp4 3

# 4. Mit Sprecherspur mischen (sobald build/zm_stimme.wav vorliegt)
python3 zwei_maenner/mische.py build/zm_video_ohne_ton.mp4 build/zm_stimme.wav \
        build/zm_flaeche.wav build/zm_effekte.wav build/Zwei_Maenner.mp4
```

Vorschau im Browser: `zwei_maenner/web/index.html` öffnen und in der Konsole z. B. `render(75)` aufrufen.
Einzelbild: `node render/snap.cjs zwei_maenner/web/index.html bild.png 75`.
