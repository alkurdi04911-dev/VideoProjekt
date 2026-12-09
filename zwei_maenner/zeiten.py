#!/usr/bin/env python3
"""„Zwei Männer“: Sprecherspur zusammensetzen und alle Zeitmarken für Szenen und Untertitel berechnen.

Quellen im Video (exakt 3 Qurʾān-Verse + 2 Hadithe):
  - Qurʾān: Sure al-Baqara 2:153, Sure Ṭā-Hā 20:124, Sure Ibrāhīm 14:7 (Rezitation Yasser ad-Dosari)
  - Hadithe: Ṣaḥīḥ Muslim 2999, Ṣaḥīḥ al-Buḫārī 5641

  python3 zwei_maenner/zeiten.py schaetzen
      Ohne Ton: Zeiten aus der Textlänge schätzen (zum Bauen & Prüfen der Szenen).
  <venv>/bin/python zwei_maenner/zeiten.py ton <takes-ordner> [stimme]
      Mit den sechs Takes (<teil>_<stimme>.wav): jeden Take mit Whisper Wort für Wort abhören,
      Ränder kürzen, lautheitsgleich zusammensetzen und die 3 Rezitationen von Scheich Yasser
      ad-Dosari (002153.mp3, 020124.mp3, 014007.mp3) einfügen.
      Ergebnis: build/zm_stimme.wav und zwei_maenner/web/zeiten.js
"""
import difflib, json, os, re, subprocess, sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
PROJ = HIER.parent
BUILD = PROJ / 'build'
STIMMPROBE = Path(os.environ.get('ZM_STIMMPROBE', Path.home() / '.cache' / 'zwei_maenner'))

SAW = 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ'
RA = 'رَضِيَ اللَّهُ عَنْهُ'

TEILE = [
 ('01_einstieg',
  '[#intro] {titel}Zwei *Männer* … | {erinnerung}eine Erinnerung für das Herz.{/titel_end} || '
  '[#stadt] {stadt}Zwei Männer. Dieselbe Stadt. Derselbe Himmel. | '
  '{herzen}Doch zwei völlig verschiedene *Herzen.*{/stadt_end} || '
  '[#fajr1] {morgen}Der eine steht noch vor Sonnenaufgang auf. | '
  '{teppich}Er breitet seinen Gebetsteppich aus … | '
  '{dankt1}und dankt seinem Herrn für jeden neuen *Tag.* || '
  '[#fajr2] {andere_morgen}Der andere drückt den Wecker weg. | '
  '{vergeht}Ein Tag vergeht. Eine Woche. Ein Jahr. | '
  '{kein_gebet}Kein einziges Gebet. Kein einziges ‚Al-ḥamdu lillāh‘.{/fajr_end}'),

 ('02_hadith',
  '[#hadith0] {hadith}صُهَيْب بْن سِنَان, ' + RA + ', berichtete, | '
  'dass der Gesandte اللَّهs, ' + SAW + ', sagte: || '
  '[#hadith1] {h_wunder}„Wunderbar ist die Angelegenheit des *Gläubigen!* | '
  'Denn jede seiner Angelegenheiten ist *gut* für ihn – | '
  'und das gilt für niemanden außer dem Gläubigen: || '
  '[#hadith2] {h_dank}Wenn ihm etwas Erfreuliches widerfährt, ist er *dankbar,* und das ist gut für ihn; | '
  '{h_geduld}und wenn ihn ein Schaden trifft, ist er *geduldig,* und das ist gut für ihn.“{/hadith_end} || '
  '[#pruefungen] {pruefungen}Und dann … kamen die *Prüfungen.*{/pruef_end}'),

 ('03_pruefungen',
  '[#job1] {kuendigung}Eines Tages bekommt der erste Mann seine *Kündigung.* | '
  '{jahre}Jahre harter Arbeit … vorbei an einem einzigen Nachmittag. || '
  '[#job2] {kein_fluch}Kein Fluchen. Keine Verzweiflung. | '
  '{blick_himmel}Er hebt den Blick zum Himmel und flüstert: | '
  '{versorger}‚Al-ḥamdu lillāh. Mein Versorger ist nicht mein Chef – mein Versorger ist *اللَّه.*‘{/job_end} || '
  '[#ehe1] {ehe}Dann zerbricht seine *Ehe.* | '
  '{still}Das Haus wird still. | '
  '{tassen}Zwei Tassen auf dem Tisch … doch er sitzt allein. || '
  '[#ehe2] {schmerz}Es schmerzt zutiefst. Tränen laufen leise. | '
  '{ehe_knie}Doch statt sich von اللَّه abzuwenden, fällt er auf die Knie und hebt seine Hände: || '
  '[#ehe_bitte] {ehe_alhamdu}‚Al-ḥamdu lillāh in jeder *Lage.* | '
  '{ehe_staerke}O اللَّه, stärke mein Herz und führe mich zu dem, was *gut* für mich ist.‘{/ehe_end} || '
  '[#krank1] {krankheit}Und dann trifft ihn eine schwere *Krankheit.* | '
  '{naechte}Nächte im Krankenhaus, Schwäche, Schmerz … || '
  '[#krank2] {atemzug}Selbst auf dem Krankenbett dankt er اللَّه für jeden *Atemzug.* | '
  '{prophet_krank}Denn er kennt die Worte des Propheten, ' + SAW + ': || '
  '[#krank_hadith] {dorn1}„Keinen Muslim trifft Müdigkeit, Krankheit, Sorge, Kummer, Leid oder Betrübnis – | '
  '{dorn2}nicht einmal ein Dorn, der ihn sticht –, | '
  '{suenden}ohne dass اللَّه ihm dadurch etwas von seinen *Sünden* tilgt.“{/krank_end} || '
  '[#sabr1] {sabr}*Kündigung.* Eine zerbrochene *Ehe.* *Krankheit.* | '
  '{bricht_nicht}Und doch bricht er nicht – denn sein Halt ist *اللَّه.* || '
  '[#baqara_sagt] {baqara_sagt}اللَّه, der Erhabene, sagt:{/baqara_sagt_end} || '
  '[#baqara_vers] {baqara_vers}„O ihr, die ihr glaubt, sucht Hilfe in der *Geduld* und im *Gebet.* | '
  '{mit_geduld}Wahrlich, اللَّه ist mit den *Geduldigen.*“{/sabr_end}'),

 ('04_mann2',
  '[#m2_1] {mann2}Und nun schau auf den *zweiten* Mann. | '
  '{m2_alles}Er hat seine Arbeit. Er ist gesund. Sein Tisch ist voll. || '
  '[#m2_2] {m2_nicht}Doch er betet *nicht.* | '
  'Nicht am Morgen. Nicht am Mittag. Nicht in der Nacht. | '
  '{m2_klagt}Er dankt اللَّه nie – über jede Kleinigkeit klagt er, und nie ist ihm etwas genug.{/m2_end} || '
  '[#warn1] {warnung}Er denkt: ‚Ich habe noch Zeit. Ich brauche das Gebet nicht.‘ | '
  '{warn_ab}Er wendet sich vom Gebet ab … || '
  '[#warn2] {warn_dunkel}und mit jedem Tag ohne *Gebet* | wird sein Herz *härter* und dunkler.{/warn_end} || '
  '[#enge1] {enge}Draußen scheint er alles zu haben … | '
  '{brust}doch in seiner Brust ist *Enge.* Keine Ruhe. Kein Frieden. || '
  '[#taha_sagt] {taha_sagt}Denn اللَّه, der Erhabene, sagt:{/taha_sagt_end} || '
  '[#taha_vers] {taha_vers}„Und wer sich von Meiner Ermahnung abwendet, | '
  'für den wird es ein *beengtes* *Leben* geben, | '
  '{taha_blind}und Wir werden ihn am Tag der Auferstehung blind versammeln.“{/taha_end}'),

 ('05_vergleich_vers',
  '[#vgl1] {vergleich}Schau sie dir noch einmal an. | '
  '{reich_herz}Der eine verlor viel – und blieb *reich* im Herzen. | '
  '{arm_seele}Der andere hatte viel – und blieb *arm* in der Seele. || '
  '[#vgl2] {reichtum}Reichtum ist nicht, was in deiner Hand liegt. | '
  '{stirn}Reichtum ist ein *dankbares* *Herz* … und eine Stirn, die sich vor اللَّه niederwirft.{/vgl_end} || '
  '[#weg1] {weg}Yā akhī … mein Bruder … | '
  '{frage}welchen der beiden Wege gehst du heute? || '
  '[#weg2] {tuer_offen}Die Tür der Rückkehr steht *offen.* | '
  '{beginn}Beginn heute mit deinem Gebet. Und sei *dankbar* – in guten wie in schweren Tagen. || '
  '[#ibrahim_sagt] {ibrahim_sagt}Denn اللَّه, der Erhabene, sagt:{/ibrahim_sagt_end} || '
  '[#ibrahim_vers] {ibrahim_vers}„Und als euer Herr verkündete: | ‚Wenn ihr *dankbar* seid, werde Ich euch gewiss noch *mehr* geben; | '
  '{ibrahim_undank}wenn ihr aber undankbar seid, dann ist Meine Strafe wahrlich streng.‘“{/ibrahim_end}'),

 ('06_schluss',
  '[#dua0] {dua_ein}Also wende dein Herz heute zu *اللَّه.* | '
  '{dua_aufsteh}Steh auf zum Gebet – selbst wenn es schwerfällt. || '
  '[#dua1] {dua_alhamdu}Und sag aus tiefstem Herzen: ‚Al-ḥamdu lillāh‘ … | '
  '{dua_naeher}für das, was du hast, und für jede Prüfung, die dich näher zu *اللَّه* bringt.{/dua_end} || '
  '[#schluss] {schluss}*Bete.* Sei *dankbar* – in guten wie in schweren Tagen. | '
  '{teile}Teile diese Erinnerung … | '
  '{oeffnet}vielleicht öffnet sie heute ein *Herz.*{/ende}'),
]

PAUSE_NACH = {
    '01_einstieg': 1.0,
    '02_hadith': 1.0,
    '03_pruefungen': 1.1,
    '04_mann2': 1.1,
    '05_vergleich_vers': 1.1,
}

# Drei Qurʾān-Rezitationen (Scheich Yasser ad-Dosari, everyayah.com Yasser_Ad-Dussary_128kbps)
REZ_SPECS = [
    {
        'id': 'baqara',
        'teil': '03_pruefungen',
        'marke': 'baqara_sagt_end',
        'datei': PROJ / 'audio/quran/yasser_ad-dosari_002153.mp3',
        'schaetz_s': 14.32,
        'worte': ['يَا', 'أَيُّهَا', 'الَّذِينَ', 'آمَنُوا', 'اسْتَعِينُوا', 'بِالصَّبْرِ', 'وَالصَّلَاةِ',
                  'إِنَّ', 'اللَّهَ', 'مَعَ', 'الصَّابِرِينَ'],
    },
    {
        'id': 'taha',
        'teil': '04_mann2',
        'marke': 'taha_sagt_end',
        'datei': PROJ / 'audio/quran/yasser_ad-dosari_020124.mp3',
        'schaetz_s': 12.65,
        'worte': ['وَمَنْ', 'أَعْرَضَ', 'عَن', 'ذِكْرِي', 'فَإِنَّ', 'لَهُ', 'مَعِيشَةً', 'ضَنكًا',
                  'وَنَحْشُرُهُ', 'يَوْمَ', 'الْقِيَامَةِ', 'أَعْمَىٰ'],
    },
    {
        'id': 'ibrahim',
        'teil': '05_vergleich_vers',
        'marke': 'ibrahim_sagt_end',
        'datei': PROJ / 'audio/quran/yasser_ad-dosari_014007.mp3',
        'schaetz_s': 14.92,
        'worte': ['وَإِذْ', 'تَأَذَّنَ', 'رَبُّكُمْ', 'لَئِن', 'شَكَرْتُمْ', 'لَأَزِيدَنَّكُمْ',
                  'وَلَئِن', 'كَفَرْتُمْ', 'إِنَّ', 'عَذَابِي', 'لَشَدِيدٌ'],
    },
]
VOR_REZ, NACH_REZ = 0.5, 0.8

ANZEIGE = [
    (', ' + SAW + ',', ' ﷺ'), (', ' + SAW + ':', ' ﷺ:'), (SAW, 'ﷺ'),
    (', ' + RA + ',', ' (raḍiyallāhu ʿanhu)'),
    ('صُهَيْب بْن سِنَان', 'Ṣuhayb ibn Sinān'),
    ('اللَّهs', 'Allahs'),
    ('*اللَّه.*', '*Allah.*'), ('*اللَّه,*', '*Allah,*'), ('*اللَّه*', '*Allah*'),
    ('اللَّه', 'Allah'),
]
ARAB = re.compile('[؀-ۿ]')


def de_norm(w):
    w = w.lower().replace('ß', 'ss')
    w = re.sub(r'[^a-zäöü0-9]', '', w)
    w = {'oh': 'o'}.get(w, w)
    return re.sub(r'd$', 't', re.sub(r'b$', 'p', re.sub(r'g$', 'k', w)))


def zerlege(text):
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


def zeiten_fuer_teil(text, woerter):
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
            d = len(roh) / (18.0 if ent[i][0] == 'ar' else 18.5)
            zeit[i] = [t, t + d]
            t += d + 0.045
            if roh[-1] in ',;–':
                t += 0.10
            elif roh[-1] in '.:?!“‘' or roh.endswith('.“') or roh.endswith('.‘'):
                t += 0.28
            if roh == '…' or roh.endswith('…'):
                t += 0.36
        t_anfang, t_ende = 0.0, t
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
        out[b['id']] = {
            'a': round(p0['a'] - .3, 3),
            'b': round(min(p1['b'] + 1.2, nxt - .34), 3),
            'ph': [[round(p['a'], 3), round(p['b'], 3), anzeige(' '.join(p['roh']))] for p in b['ph']],
        }
    return K, out


def schreibe_js(K, blocks, ayat, dauer, quelle):
    js = [
        '// Automatisch erzeugt von zwei_maenner/zeiten.py – nicht von Hand ändern.',
        f'// Quelle: {quelle}',
        f'const ZM_DURATION = {dauer:.2f};',
        'const K = ' + json.dumps(K, ensure_ascii=False, indent=0).replace('\n', ' ') + ';',
        'const BLOCKS = {\n' + ',\n'.join(f'  {json.dumps(k)}: ' + json.dumps(v, ensure_ascii=False) for k, v in blocks.items()) + '\n};',
        'const AYAT_T = ' + json.dumps(ayat, ensure_ascii=False) + ';',
        '',
    ]
    out_path = HIER / 'web' / 'zeiten.js'
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text('\n'.join(js), encoding='utf-8')
    print('geschrieben:', out_path, f'({dauer:.1f} s)')


def schaetzen():
    rez_by_teil = {r['teil']: r for r in REZ_SPECS}
    teile, t0 = [], 0.0
    rez_starts = {}
    for name, text in TEILE:
        ent, zeit = zeiten_fuer_teil(text, None)
        dauer = max(z[1] for z in zeit.values())
        if name in rez_by_teil:
            spec = rez_by_teil[name]
            i_m = [i for i, e in enumerate(ent) if e[0] == 'marke' and e[1] == spec['marke']][0]
            sagt_ende = zeit[max(j for j in zeit if j < i_m)][1]
            einschub = VOR_REZ + spec['schaetz_s'] + NACH_REZ
            rez_starts[spec['id']] = (t0 + sagt_ende + VOR_REZ, spec['schaetz_s'])
            teile.append((text, ent, zeit, lambda x, t0=t0, c=sagt_ende, d=einschub: t0 + x + (d if x > c else 0)))
            dauer += einschub
        else:
            teile.append((text, ent, zeit, lambda x, t0=t0: t0 + x))
        t0 += dauer + PAUSE_NACH.get(name, 0)
    K, blocks = sammle(teile)
    ayat = {}
    for spec in REZ_SPECS:
        start, dur = rez_starts[spec['id']]
        worte = spec['worte']
        ayat[spec['id']] = [[w, round(start + .35 + i * (dur - .7) / len(worte), 3)] for i, w in enumerate(worte)]
        K[spec['id'] + '_rez_a'] = round(start, 3)
        K[spec['id'] + '_rez_b'] = round(start + dur, 3)
    schreibe_js(K, blocks, ayat, K['ende'] + 5.2, 'geschätzt (15 Zeichen/s), noch ohne Ton')


# ---------------------------------------------------------------- mit den echten Takes
def whisper_woerter(wav, cache, sprache='de'):
    if cache.exists():
        return json.loads(cache.read_text(encoding='utf-8'))
    from faster_whisper import WhisperModel
    if sprache == 'de':
        m = WhisperModel('medium', device='cpu', compute_type='int8', download_root=str(STIMMPROBE / 'whisper'))
    else:
        m = WhisperModel(str(STIMMPROBE / 'whisper_large'), device='cpu', compute_type='int8')
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(wav), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype='<i2').astype(np.float32) / 32768
    segs, _ = m.transcribe(audio, language=sprache, beam_size=5, temperature=0.0, vad_filter=False,
                           condition_on_previous_text=False, word_timestamps=True)
    w = [[x.word.strip(), round(x.start, 3), round(x.end, 3)] for s in segs for x in (s.words or [])]
    cache.write_text(json.dumps(w, ensure_ascii=False), encoding='utf-8')
    return w


def lade_normiert(pfad, ziel_lufs):
    import numpy as np
    af = 'aresample=48000'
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


def blenden(x, sr=48000, ein=.005, aus=.03):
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
    ordner = Path(ordner)
    cache = BUILD / 'zm_woerter'
    cache.mkdir(parents=True, exist_ok=True)
    SR = 48000
    rez_by_teil = {r['teil']: r for r in REZ_SPECS}
    stuecke, teile, t0, rez_info = [], [], 0.0, {}
    for name, text in TEILE:
        wav = ordner / f'{name}_{stimme}.wav'
        x = lade_normiert(wav, -16)
        a, b = raender(x)
        x = blenden(x[a:b])
        tmp = cache / f'{name}_{stimme}_geschnitten.wav'
        sf.write(tmp, x, SR)
        woerter = whisper_woerter(tmp, cache / f'{name}_{stimme}.json')
        ent, zeit = zeiten_fuer_teil(text, woerter)
        if name in rez_by_teil:
            spec = rez_by_teil[name]
            i_m = [i for i, e in enumerate(ent) if e[0] == 'marke' and e[1] == spec['marke']][0]
            i_vor = max(j for j in zeit if j < i_m)
            i_nach = min(j for j in zeit if j > i_m)
            schnitt = (zeit[i_vor][1] + zeit[i_nach][0]) / 2
            c = int(schnitt * SR)
            y = lade_normiert(spec['datei'], -17)
            y = blenden(y[slice(*raender(y))])
            stille = lambda s: np.zeros(int(s * SR), dtype=np.float32)
            einschub = np.concatenate([stille(VOR_REZ), y, stille(NACH_REZ)])
            rez_info[spec['id']] = (t0 + c / SR + VOR_REZ, len(y) / SR, y)
            x = np.concatenate([x[:c], einschub, x[c:]])
            d = len(einschub) / SR
            teile.append((text, ent, zeit, lambda v, t0=t0, s=schnitt, d=d: t0 + v + (d if v > s else 0)))
        else:
            teile.append((text, ent, zeit, lambda v, t0=t0: t0 + v))
        stuecke.append(x)
        pause = PAUSE_NACH.get(name, 0)
        stuecke.append(np.zeros(int(pause * SR), dtype=np.float32))
        t0 += len(x) / SR + pause
    spur = np.concatenate(stuecke)
    BUILD.mkdir(parents=True, exist_ok=True)
    sf.write(BUILD / 'zm_stimme.wav', spur, SR, subtype='PCM_16')
    K, blocks = sammle(teile)
    ayat = {}
    for spec in REZ_SPECS:
        start, dur, y = rez_info[spec['id']]
        tmp = cache / f'yasser_{spec["id"]}.wav'
        sf.write(tmp, y, SR)
        w = whisper_woerter(tmp, cache / f'yasser_{spec["id"]}.json', 'ar')
        zeiten = [x[1] for x in w]
        worte = spec['worte']
        if len(zeiten) != len(worte):
            zeiten = [.25 + i * (dur - .5) / len(worte) for i in range(len(worte))]
        ayat[spec['id']] = [[wt, round(start + z, 3)] for wt, z in zip(worte, zeiten)]
        K[spec['id'] + '_rez_a'] = round(start, 3)
        K[spec['id'] + '_rez_b'] = round(start + dur, 3)
    schreibe_js(K, blocks, ayat, len(spur) / SR + 5.2, f'Takes {stimme} + Yasser ad-Dosari, build/zm_stimme.wav')
    print('Sprecherspur:', BUILD / 'zm_stimme.wav', f'{len(spur) / SR:.2f} s')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'ton':
        ton(sys.argv[2], *(sys.argv[3:4] or []))
    else:
        schaetzen()
