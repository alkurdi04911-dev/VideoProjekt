#!/usr/bin/env python3
"""„Vier Merkmale“: Sprecherspur zusammensetzen und alle Zeitmarken für Szenen und Untertitel berechnen.

  python3 vier_merkmale/zeiten.py schaetzen
      Ohne Ton: Zeiten aus der Textlänge schätzen (zum Bauen der Szenen, bevor die Takes da sind).
  <venv>/bin/python vier_merkmale/zeiten.py ton <takes-ordner> [stimme]
      Mit den sechs Takes (<teil>_<stimme>.wav, Gemini-TTS, Stimme Algenib): jeden Take mit Whisper
      Wort für Wort abhören, Ränder kürzen, lautheitsgleich zusammensetzen, nach „… sagt:“ die
      Rezitation von Scheich Yasser ad-Dosari (aṣ-Ṣaff 61:2–3) einfügen.
      Ergebnis: build/vm_stimme.wav und vier_merkmale/web/zeiten.js

Markierungen im Text (werden zum Vergleich mit dem gesprochenen Text entfernt):
  [#id]   Beginn eines Untertitel-Blocks     ||  Blockende     |  Phrasenende
  {name}  Zeitmarke: Beginn des nächsten Worts   {/name}  Ende des vorigen Worts
  *Wort*  im Untertitel golden hervorgehoben
Arabische Schrift im Sprechertext sorgt für die echte arabische Aussprache; im Untertitel steht
dafür ﷺ, die Umschrift oder „Allah“.
"""
import difflib, json, os, re, subprocess, sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
PROJ = HIER.parent
BUILD = PROJ / 'build'
# Arbeitsordner der Sprachaufnahmen: narr/<teil>.txt (Prompts an die TTS), whisper/ (medium), whisper_large/ (large-v3)
STIMMPROBE = Path(os.environ.get('VM_STIMMPROBE', Path.home() / '.cache' / 'vier_merkmale'))

SAW = 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ'
TEILE = [
 ('01_einstieg',
  '[#intro] ابْن أَبِي مُلَيْكَة sagte: | „Ich habe dreißig Gefährten des Propheten, ' + SAW + ', erlebt – | '
  'jeder von ihnen fürchtete die *Heuchelei* für sich selbst.“{/intro_end} || '
  '[#undwir] … {undwir}Und *wir?*{/undwir_end} || '
  '[#titel] {titel}Vier Merkmale … | {erinnerung}eine Erinnerung für das Herz.{/titel_end}'),
 ('02_hadith',
  '[#hadith0] {hadith}Von عَبْدُ اللَّه بْن عَمْرو, رَضِيَ اللَّهُ عَنْهُمَا, wird überliefert, | '
  'dass der Prophet, ' + SAW + ', sagte: || '
  '[#hadith1] {h_es}„Es gibt *vier* *Merkmale;* | wer sie alle aufweist, ist ein reiner *Heuchler,* || '
  '[#hadith2] {h_wer}und wer eines dieser Merkmale aufweist, | hat eines der Merkmale der Heuchelei, | '
  '{h_bis}bis er es *aufgibt:* || '
  '[#hadith3] {m1}Wenn er spricht, lügt er. | {m2}Wenn er einen Bund schließt, bricht er ihn. | '
  '{m3}Wenn er ein Versprechen gibt, bricht er es. | {m4}Und wenn er streitet, greift er zu obszöner Sprache.“{/hadith_end} || '
  '[#sufyan] {sufyan}In der Überlieferung von سُفْيَان, einem der Überlieferer, heißt es: | '
  '{s_und}„Und wenn er *eines* davon besitzt, besitzt er eines der Merkmale der Heuchelei.“ || '
  '[#schon] {schon}*Schon* *eines.* || '
  '[#gelehrte] {gelehrte}Die Gelehrten erklären: | Gemeint ist nicht der Unglaube im Herzen – | '
  'sondern ein *Verhalten,* das dem der Heuchler gleicht. || '
  '[#hinschauen] {hinschauen}Also lass uns *ehrlich* hinschauen. | {nicht_andere}Nicht auf die anderen … | '
  '{uns}sondern auf *uns* *selbst.*{/p2_end}'),
 ('03_merkmal_1_2',
  '[#m1] {erstens}Erstens: | Wenn er spricht, {crack1}lügt er. || '
  '[#bett] {freund}Sein Freund schreibt: {wo}„Wo bleibst du?“ | {bett}Er liegt noch im Bett … | '
  '{tippt}und tippt: {unterwegs}„Bin schon unterwegs.“{/unterwegs_end} || '
  '[#luege] {kleine}Nur eine *kleine* Lüge? | {prophet1}Der Prophet, ' + SAW + ', sagte: || '
  '[#luege2] {immer}Ein Mann lügt immer wieder, | {bis}bis er bei اللَّه als *Lügner* {aufgeschrieben}aufgeschrieben wird.{/m1_end} || '
  '[#m2] {zweitens}Zweitens: | Wenn er einen Bund schließt, {crack2}bricht er ihn. || '
  '[#auto] {auto}Er verkauft sein Auto. | {kaeufer}Mit dem Käufer ist alles klar – | {handschlag}Handschlag, {abgemacht}abgemacht. || '
  '[#abend] {abend}Am Abend bietet ein anderer | {euro}fünfhundert Euro mehr … | '
  '{ploetzlich}und plötzlich zählt der Handschlag {nichts}nichts mehr. || '
  '[#bund] {bund}Ein Handschlag ist ein *Bund.* | {prophet2}Und der Prophet, ' + SAW + ', sagte: || '
  '[#fahne] {auferstehung}Am Tag der Auferstehung | wird für jeden Verräter eine {fahne}*Fahne* erhoben, || '
  '[#soundso] {gesagt}und es wird gesagt: | {soundso}Das ist der Verrat von Soundso, dem Sohn von Soundso.{/p3_end}'),
 ('04_merkmal_3_4',
  '[#m3] {drittens}Drittens: | Wenn er ein Versprechen gibt, {crack3}bricht er es. || '
  '[#bruder] {verspricht}Er verspricht seinem kleinen Bruder: | {samstag1}„Samstag spielen wir zusammen Fußball.“ || '
  '[#tuer] {samstag2}Am Samstag sitzt der Kleine mit dem Ball vor der Tür … | {wartet}und wartet. | '
  '{dunkel}Bis es dunkel wird. || '
  '[#satz] {satz}Für ihn war es nur ein Satz. | {woche}Für seinen Bruder war es die ganze *Woche.* || '
  '[#halte] {versprich}Versprich nur, was du halten willst – | {halte}und halte, was du *versprichst.*{/m3_end} || '
  '[#m4] {viertens}Viertens: | Wenn er streitet, {crack4}greift er zu obszöner Sprache. || '
  '[#spiel] {spiel}Ein Streit im Online-Spiel. | {wort}Ein Wort gibt das andere … | '
  '{beleidigungen}und plötzlich schreibt er Beleidigungen, Flüche, | {familie}Worte über die Familie des anderen. || '
  '[#gesicht] {gesicht}Worte, die er niemandem ins *Gesicht* sagen würde. || '
  '[#stark] {prophet4}Der Prophet, ' + SAW + ', sagte: | {starke1}Der Starke ist nicht der, der andere niederringt. | '
  '{starke2}Der *Starke* ist der, der sich {beherrscht}*beherrscht,* wenn er zornig ist.{/p4_end}'),
 ('05_vers',
  '[#vier] {luegen}*Lügen.* {verrat}*Verrat.* {gebrochene}*Gebrochene* *Versprechen.* {boese}*Böse* *Worte.*{/vier_end} || '
  '[#aeussere] {aeussere}Bei allen vier passt das Äußere | nicht zum *Inneren.* || '
  '[#sagt] {sagt}اللَّه, der Erhabene, sagt:{/sagt_end} || '
  '[#vers] {vers}„O ihr, die ihr glaubt, | warum sagt ihr, was ihr nicht tut? | '
  '{verhasst}Höchst verhasst ist es bei اللَّه, | dass ihr sagt, was ihr nicht tut.“{/p5_end}'),
 ('06_hoffnung',
  '[#tuer2] {vergiss}Doch vergiss nicht die Worte: | {bis_aufgibt}„… bis er es *aufgibt.*“ | '
  '{tuer}Die *Tür* ist *offen,* mein Bruder. || '
  '[#punkt] {prophet6}Der Prophet, ' + SAW + ', sagte: | {diener}Wenn der Diener eine Sünde begeht, | '
  '{punkt}entsteht ein schwarzer Punkt in seinem Herzen. || '
  '[#poliert] {laesst}Lässt er davon ab, | {vergebung}bittet um *Vergebung* und bereut, | '
  '{poliert}wird sein Herz wieder *blank* *poliert.*{/poliert_end} || '
  '[#sei] {sei}Also sei *wahrhaftig,* wenn du sprichst. | {bund2}Halte deinen *Bund.* | '
  '{versprechen2}Halte dein *Versprechen.* | {edel}Und bleib *edel* – auch im Streit. || '
  '[#teile] {teile}Teile diese Erinnerung … | {anfang}vielleicht ist sie für jemanden der *Anfang.*{/ende}'),
]
PAUSE_NACH = {'01_einstieg': 1.0, '02_hadith': 1.0, '03_merkmal_1_2': 1.0, '04_merkmal_3_4': 1.1, '05_vers': 1.2}
YASSER = [PROJ / 'audio/quran/yasser_ad-dosari_061002.mp3', PROJ / 'audio/quran/yasser_ad-dosari_061003.mp3']
AYAT = [['يَا', 'أَيُّهَا', 'الَّذِينَ', 'آمَنُوا', 'لِمَ', 'تَقُولُونَ', 'مَا', 'لَا', 'تَفْعَلُونَ'],
        ['كَبُرَ', 'مَقْتًا', 'عِندَ', 'اللَّهِ', 'أَن', 'تَقُولُوا', 'مَا', 'لَا', 'تَفْعَلُونَ']]
VOR_REZ, ZW_REZ, NACH_REZ = 0.45, 0.35, 0.75      # Stille vor, zwischen und nach den beiden Versen

ANZEIGE = [  # gesprochene arabische Schrift → Untertitel
    (', ' + SAW + ',', ' ﷺ'), (SAW, 'ﷺ'),
    (', رَضِيَ اللَّهُ عَنْهُمَا,', ' (raḍiyallāhu ʿanhumā)'),
    ('عَبْدُ اللَّه بْن عَمْرو', 'ʿAbdullāh ibn ʿAmr'), ('ابْن أَبِي مُلَيْكَة', 'Ibn Abī Mulayka'),
    ('سُفْيَان', 'Sufyān'), ('اللَّه', 'Allah'),
]
ARAB = re.compile('[؀-ۿ]')


def de_norm(w):
    w = {'30': 'dreißig', '500': 'fünfhundert', '4': 'vier', '1': 'eins'}.get(w.strip('.,;:!?…“„"\''), w)
    w = w.lower().replace('ß', 'ss')
    w = re.sub(r'[^a-zäöü0-9]', '', w)
    w = {'oh': 'o'}.get(w, w)               # Whisper schreibt den Ausruf „O“ als „oh“
    return re.sub(r'd$', 't', re.sub(r'b$', 'p', re.sub(r'g$', 'k', w)))


def zerlege(text):
    """→ Liste von Einträgen: ('wort', roh) | ('ar', roh) | ('marke', name, 'vor'|'nach') | ('phrase',) | ('block', id)"""
    out = []
    for tok in re.findall(r'\[#[^\]]+\]|\{/?[^}]+\}|\|\||\||[^\s{|\[]+', text):
        if tok.startswith('[#'):
            out.append(('block', tok[2:-1]))
        elif tok.startswith('{/'):
            out.append(('marke', tok[2:-1], 'nach'))
        elif tok.startswith('{'):
            out.append(('marke', tok[1:-1], 'vor'))
        elif tok == '||':
            out.append(('blockende',))
        elif tok == '|':
            out.append(('phrase',))
        elif ARAB.search(tok):
            if out and out[-1][0] == 'ar':
                out[-1] = ('ar', out[-1][1] + ' ' + tok)
            else:
                out.append(('ar', tok))
        else:
            out.append(('wort', tok))
    return out


def gesprochen(text):
    return ' '.join(e[1].replace('*', '') for e in zerlege(text) if e[0] in ('wort', 'ar'))


def pruefe_gegen_prompts():
    for name, text in TEILE:
        p = STIMMPROBE / 'narr' / f'{name}.txt'
        if not p.exists():
            continue
        soll = ' '.join(p.read_text(encoding='utf-8').split('#### TRANSCRIPT', 1)[1].split())
        ist = ' '.join(gesprochen(text).split())
        if soll != ist:
            sm = difflib.SequenceMatcher(None, soll.split(), ist.split(), autojunk=False)
            d = [(soll.split()[a:b], ist.split()[c:e]) for op, a, b, c, e in sm.get_opcodes() if op != 'equal']
            raise SystemExit(f'{name}: markierter Text weicht vom Prompt ab: {d}')
    print('Markierter Text = gesprochener Text (alle Teile)')


def zeiten_fuer_teil(text, woerter):
    """Jedem gesprochenen Eintrag (Wort oder arabische Stelle) [start, ende] zuordnen.
    woerter: erkannte Wörter [[wort, start, ende], ...] oder None (dann geschätzt)."""
    ent = zerlege(text)
    sprech = [i for i, e in enumerate(ent) if e[0] in ('wort', 'ar')]
    zeit = {}
    if woerter:
        de_idx = [i for i in sprech if ent[i][0] == 'wort' and de_norm(ent[i][1].replace('*', ''))]
        sm = difflib.SequenceMatcher(None, [de_norm(ent[i][1].replace('*', '')) for i in de_idx],
                                     [de_norm(w[0]) for w in woerter], autojunk=False)
        benutzt = set()
        for blk in sm.get_matching_blocks():
            for k in range(blk.size):
                w = woerter[blk.b + k]
                zeit[de_idx[blk.a + k]] = [w[1], w[2]]
                benutzt.add(blk.b + k)
        t_anfang, t_ende = woerter[0][1], woerter[-1][2]
    else:
        t = 0.0
        for i in sprech:
            roh = ent[i][1].replace('*', '')
            d = len(roh) / (11.0 if ent[i][0] == 'ar' else 15.5)
            zeit[i] = [t, t + d]
            t += d + 0.05
            if roh[-1] in ',;–':
                t += 0.12
            elif roh[-1] in '.:?!“' or roh.endswith('.“'):
                t += 0.35
            if roh == '…' or roh.endswith('…'):
                t += 0.45
        t_anfang, t_ende = 0.0, t
    # Lücken (nicht erkannte Wörter, arabische Stellen) nach Zeichenzahl verteilen
    k = 0
    while k < len(sprech):
        if sprech[k] in zeit:
            k += 1
            continue
        j = k
        while j < len(sprech) and sprech[j] not in zeit:
            j += 1
        a = zeit[sprech[k - 1]][1] if k > 0 else t_anfang
        b = zeit[sprech[j]][0] if j < len(sprech) else t_ende
        if woerter:
            # Was Whisper in dieser Lücke gehört, aber keinem Wort zugeordnet hat (arabische Stellen,
            # anders geschriebene Wörter), gibt den wirklichen Anfang und das Ende der Lücke an.
            frei = [w for n, w in enumerate(woerter) if n not in benutzt and w[1] >= a - .02 and w[2] <= b + .02]
            if frei:
                a, b = max(a, frei[0][1]), min(b, frei[-1][2])
        if b < a:
            b = a
        laengen = [len(ent[sprech[m]][1]) + 2 for m in range(k, j)]
        ges = sum(laengen)
        pos = a
        for m, l in zip(range(k, j), laengen):
            d = (b - a) * l / ges
            zeit[sprech[m]] = [pos, pos + d]
            pos += d
        k = j
    return ent, zeit


def anzeige(s):
    for a, b in ANZEIGE:
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()


def sammle(teile_zeiten):
    """teile_zeiten: [(text, ent, zeit, verschiebe_fn)] → K, BLOCKS"""
    K, blocks, cur, ph = {}, [], None, None
    letzte_ende, offene_vor = None, []
    for text, ent, zeit, versch in teile_zeiten:
        for i, e in enumerate(ent):
            if e[0] == 'block':
                cur = {'id': e[1], 'ph': []}
                blocks.append(cur)
                ph = None
            elif e[0] in ('wort', 'ar'):
                s, en = versch(zeit[i][0]), versch(zeit[i][1])
                for name in offene_vor:
                    K[name] = round(s, 3)
                    K[name + '_p'] = round(letzte_ende if letzte_ende is not None else s, 3)
                offene_vor = []
                if ph is None:
                    ph = {'a': s, 'b': en, 'roh': []}
                    cur['ph'].append(ph)
                ph['roh'].append(e[1])
                ph['b'] = en
                letzte_ende = en
            elif e[0] == 'marke':
                if e[2] == 'vor':
                    offene_vor.append(e[1])
                else:
                    K[e[1]] = round(letzte_ende, 3)
            elif e[0] in ('phrase', 'blockende'):
                ph = None
    for name in offene_vor:
        K[name] = round(letzte_ende, 3)
    out = {}
    for n, b in enumerate(blocks):
        p0, p1 = b['ph'][0], b['ph'][-1]
        nxt = blocks[n + 1]['ph'][0]['a'] if n + 1 < len(blocks) else p1['b'] + 4
        out[b['id']] = {'a': round(p0['a'] - .3, 3), 'b': round(min(p1['b'] + 1.2, nxt - .34), 3),
                        'ph': [[round(p['a'], 3), round(p['b'], 3), anzeige(' '.join(p['roh']))] for p in b['ph']]}
    return K, out


def schreibe_js(K, blocks, ayat, dauer, quelle):
    js = ['// Automatisch erzeugt von vier_merkmale/zeiten.py – nicht von Hand ändern.',
          f'// Quelle: {quelle}',
          f'const VM_DURATION = {dauer:.2f};',
          'const K = ' + json.dumps(K, ensure_ascii=False, indent=0).replace('\n', ' ') + ';',
          'const BLOCKS = {\n' + ',\n'.join(f'  {json.dumps(k)}: ' + json.dumps(v, ensure_ascii=False) for k, v in blocks.items()) + '\n};',
          'const AYAT_T = ' + json.dumps(ayat, ensure_ascii=False) + ';', '']
    (HIER / 'web' / 'zeiten.js').write_text('\n'.join(js), encoding='utf-8')
    print('geschrieben:', HIER / 'web' / 'zeiten.js', f'({dauer:.1f} s)')


# ---------------------------------------------------------------- Schätzung ohne Ton
def schaetzen():
    pruefe_gegen_prompts()
    teile, t0 = [], 0.0
    rez = None
    for name, text in TEILE:
        ent, zeit = zeiten_fuer_teil(text, None)
        dauer = max(z[1] for z in zeit.values())
        if name == '05_vers':
            i_sagt = [i for i, e in enumerate(ent) if e[0] == 'marke' and e[1] == 'sagt_end'][0]
            sagt_ende = zeit[max(j for j in zeit if j < i_sagt)][1]
            einschub = VOR_REZ + 7.6 + ZW_REZ + 7.2 + NACH_REZ
            rez = t0 + sagt_ende + VOR_REZ
            teile.append((text, ent, zeit, lambda x, t0=t0, c=sagt_ende, d=einschub: t0 + x + (d if x > c else 0)))
            dauer += einschub
        else:
            teile.append((text, ent, zeit, lambda x, t0=t0: t0 + x))
        t0 += dauer + PAUSE_NACH.get(name, 0)
    K, blocks = sammle(teile)
    ayat = []
    for v, (worte, dur) in enumerate(zip(AYAT, (7.6, 7.2))):
        start = rez + (0 if v == 0 else 7.6 + ZW_REZ)
        ayat.append([[w, round(start + .3 + i * (dur - .6) / len(worte), 3)] for i, w in enumerate(worte)])
    K['rez_a'], K['rez_b'] = round(rez, 3), round(rez + 7.6 + ZW_REZ + 7.2, 3)
    schreibe_js(K, blocks, ayat, K['ende'] + 4.0, 'geschätzt (14 Zeichen/s), noch ohne Ton')


# ---------------------------------------------------------------- mit den echten Takes
def whisper_woerter(wav, cache, sprache='de'):
    if cache.exists():
        return json.loads(cache.read_text(encoding='utf-8'))
    from faster_whisper import WhisperModel
    if sprache == 'de':
        m = WhisperModel('medium', device='cpu', compute_type='int8', download_root=str(STIMMPROBE / 'whisper'))
    else:
        m = WhisperModel(str(STIMMPROBE / 'whisper_large'), device='cpu', compute_type='int8')
    import numpy as np                      # Ton selbst über ffmpeg laden (16 kHz mono), unabhängig von PyAV
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(wav), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768
    segs, _ = m.transcribe(audio, language=sprache, beam_size=5, temperature=0.0, vad_filter=False,
                           condition_on_previous_text=False, word_timestamps=True)
    w = [[x.word.strip(), round(x.start, 3), round(x.end, 3)] for s in segs for x in (s.words or [])]
    cache.write_text(json.dumps(w, ensure_ascii=False), encoding='utf-8')
    return w


def knack_ende(pfad, sr=48000):
    """Gemini-TTS hängt ans Ende jedes Takes einen kurzen Störimpuls (Sprünge über die halbe Skala).
    → Sekunde kurz davor, oder None, wenn keiner da ist."""
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(pfad), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    ende = int(.6 * sr)
    idx = np.where(np.abs(np.diff(x[-ende:])) > .5)[0]
    return (len(x) - ende + idx[0]) / sr - .03 if len(idx) else None


def lade_normiert(pfad, ziel_lufs, ende=None):
    """Datei → 48 kHz mono float32 mit ziel_lufs (lineare Verstärkung, Spitzen über -2 dBFS weich begrenzt).
    ende: nur bis zu dieser Sekunde (Störimpuls am Ende weglassen)."""
    import numpy as np
    af = (f'atrim=end={ende:.4f},' if ende else '') + 'aresample=48000'
    m = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(pfad), '-af', f'{af},ebur128=framelog=quiet',
                        '-f', 'null', '-'], capture_output=True, text=True).stderr
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', m)[-1])
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(pfad), '-af', af, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32) * 10 ** ((ziel_lufs - lufs) / 20)
    lim = 10 ** (-2 / 20)
    a = np.abs(y)
    hoch = a > lim
    y[hoch] = np.sign(y[hoch]) * (lim + (1 - lim) * np.tanh((a[hoch] - lim) / (1 - lim)))
    return y.astype(np.float32)


def entzischen(x, sr=48000, fc=4500, schwelle_db=-22.0, ratio=3.0, max_db=10.0):
    """De-Esser: Algenibs S-Laute sind sehr scharf (die lautesten so laut wie die lautesten Vokale).
    Das Band über fc wird nur dort leiser, wo es über schwelle_db liegt (5-ms-Fenster, schnell an, langsam ab)."""
    import numpy as np
    n = len(x)
    m = 1 << (n - 1).bit_length()
    f = np.fft.rfftfreq(m, 1 / sr)
    hoch = np.fft.irfft(np.fft.rfft(x, m) / np.sqrt(1 + (fc / np.maximum(f, 1)) ** 8), m)[:n].astype(np.float32)
    tief = x - hoch
    h = int(.005 * sr)
    k = -(-n // h)
    e = np.sqrt(np.mean(np.pad(hoch, (0, k * h - n)).reshape(k, h) ** 2, 1) + 1e-12)
    red = np.clip((20 * np.log10(e) - schwelle_db) * (1 - 1 / ratio), 0, max_db)
    glatt = np.zeros(k)
    v = 0.0
    for j in range(k):                       # an: sofort, ab: ca. 40 ms
        v = red[j] if red[j] > v else v + (red[j] - v) * .12
        glatt[j] = v
    g = 10 ** (-np.interp(np.arange(n) / h - .5, np.arange(k), glatt) / 20)
    return (tief + hoch * g).astype(np.float32)


def blenden(x, sr=48000, ein=.005, aus=.03):
    """weiche Ränder, damit kein Schnitt knackt"""
    import numpy as np
    x = x.copy()
    n1, n2 = int(ein * sr), int(aus * sr)
    x[:n1] *= np.linspace(0, 1, n1, dtype=np.float32)
    x[-n2:] *= np.linspace(1, 0, n2, dtype=np.float32)
    return x


def raender(x, sr=48000, db=-42):
    import numpy as np
    f = sr // 100
    rms = np.sqrt(np.convolve(x ** 2, np.ones(f) / f, mode='same') + 1e-12)
    laut = np.where(20 * np.log10(rms) > db)[0]
    return max(0, laut[0] - int(.06 * sr)), min(len(x), laut[-1] + int(.18 * sr))


def ton(ordner, stimme='Algenib'):
    import numpy as np, soundfile as sf
    pruefe_gegen_prompts()
    ordner = Path(ordner)
    cache = BUILD / 'vm_woerter'
    cache.mkdir(parents=True, exist_ok=True)
    SR = 48000
    stuecke, teile, t0, rez = [], [], 0.0, None
    for name, text in TEILE:
        wav = ordner / f'{name}_{stimme}.wav'
        x = entzischen(lade_normiert(wav, -16, knack_ende(wav)))
        a, b = raender(x)
        x = blenden(x[a:b])
        tmp = cache / f'{name}_{stimme}_geschnitten.wav'
        sf.write(tmp, x, SR)
        woerter = whisper_woerter(tmp, cache / f'{name}_{stimme}.json')
        ent, zeit = zeiten_fuer_teil(text, woerter)
        if name == '05_vers':
            i_sagt = [i for i, e in enumerate(ent) if e[0] == 'marke' and e[1] == 'sagt_end'][0]
            i_vor = max(j for j in zeit if j < i_sagt)
            i_nach = min(j for j in zeit if j > i_sagt)
            schnitt = (zeit[i_vor][1] + zeit[i_nach][0]) / 2
            c = int(schnitt * SR)
            y = [lade_normiert(p, -17) for p in YASSER]
            y = [blenden(v[slice(*raender(v))]) for v in y]
            stille = lambda s: np.zeros(int(s * SR), dtype=np.float32)
            einschub = np.concatenate([stille(VOR_REZ), y[0], stille(ZW_REZ), y[1], stille(NACH_REZ)])
            rez = t0 + c / SR + VOR_REZ
            d_rez = [len(v) / SR for v in y]
            x = np.concatenate([x[:c], einschub, x[c:]])
            d = len(einschub) / SR
            teile.append((text, ent, zeit, lambda v, t0=t0, s=schnitt, d=d: t0 + v + (d if v > s else 0)))
        else:
            teile.append((text, ent, zeit, lambda v, t0=t0: t0 + v))
        stuecke.append(x)
        pause = PAUSE_NACH.get(name, 0)
        stuecke.append(np.zeros(int(pause * SR), dtype=np.float32))
        print(f'{name}: {len(x) / SR:6.2f} s ab {t0:6.2f}', flush=True)
        t0 += len(x) / SR + pause
    spur = np.concatenate(stuecke)
    sf.write(BUILD / 'vm_stimme.wav', spur, SR, subtype='PCM_16')
    K, blocks = sammle(teile)
    # Rezitation Wort für Wort (Whisper large-v3, Arabisch)
    ayat = []
    start = rez
    for v, p in enumerate(YASSER):
        yy = lade_normiert(p, -17)
        a, b = raender(yy)
        tmp = cache / f'yasser_{v}.wav'
        sf.write(tmp, yy[a:b], SR)
        w = whisper_woerter(tmp, cache / f'yasser_{v}.json', 'ar')
        zeiten = [x[1] for x in w]
        worte = AYAT[v]
        if len(zeiten) != len(worte):     # Wortzahl weicht ab → gleichmäßig verteilen
            zeiten = [.25 + i * (d_rez[v] - .5) / len(worte) for i in range(len(worte))]
        ayat.append([[wt, round(start + z, 3)] for wt, z in zip(worte, zeiten)])
        start += d_rez[v] + ZW_REZ
    K['rez_a'], K['rez_b'] = round(rez, 3), round(rez + d_rez[0] + ZW_REZ + d_rez[1], 3)
    schreibe_js(K, blocks, ayat, len(spur) / SR + 5.0, f'Takes {stimme} (Gemini-TTS) + Yasser ad-Dosari, build/vm_stimme.wav')
    print('Sprecherspur:', BUILD / 'vm_stimme.wav', f'{len(spur) / SR:.2f} s')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'ton':
        ton(sys.argv[2], *(sys.argv[3:4] or []))
    else:
        schaetzen()
