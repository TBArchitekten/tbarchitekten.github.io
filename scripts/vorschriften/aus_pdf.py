#!/usr/bin/env python3
"""Amtliche Vorschriften, die es nur als PDF gibt, in die Form des Werkzeugs «Vorschriften» bringen (25.12.2026, Claude).

  python3 -I scripts/vorschriften/aus_pdf.py <id> <datei.pdf> [--schau]   → supabase/functions/office-vorschriften/texte/<id>.json

Was je Dokument anders ist, steht in DOKUMENTE. Gelesen wird Zeichen für Zeichen mit Ort und Größe: Kopf- und Fußzeilen fallen weg, Zeilen werden zu
Absätzen und Aufzählungen, Linien zu Tabellen, hochgestellte Zahlen zu Satznummern (⟨2⟩), Einheiten (m²) oder Fußnoten. Am Ende zählt das Programm nach:
Jeder Buchstabe des PDF muss im Ergebnis stehen oder als weggelassen genannt sein.
Die Knoten sind die von supabase/functions/office-vorschriften/lesen.mjs."""
import copy, difflib, json, os, re, sys, unicodedata
from collections import Counter
import pdfplumber
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ordnen import absetzen, anziehen, ohne_trennrest, ordne

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.environ.get('VORSCHRIFTEN_ZIEL') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-texte')
HOCH = dict(zip('0123456789+-–−()nia', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁻⁽⁾ⁿⁱᵃ'))
ZAHL = {h: z for z, h in HOCH.items() if z.isdigit()}
TIEF = dict(zip('0123456789+-–−()aeijoruvx', '₀₁₂₃₄₅₆₇₈₉₊₋₋₋₍₎ₐₑᵢⱼₒᵣᵤᵥₓ'))
ZEICHEN = {'\uf0b7': '•', '\u25fc': '■', '\uf0a7': '▪', '\uf02d': '–', '\uf06e': '▪', '\uf0d8': '•', '\u2022': '•', '\uf0fc': '•', '\u2010': '-', '\u2011': '-', '\u00a0': ' ', '\u2002': ' ', '\u2003': ' ', '\u2009': ' ', '\uf0a3': '≤', '\uf0b3': '≥', '\ufb01': 'fi', '\ufb02': 'fl', '\u02d7': '-', '∗': '*'}
# Die Schrift Symbol legt Griechisch und Rechenzeichen auf eigene Plätze.
SYMBOL = dict(zip((0x20, 0x23, 0x2a, 0x2b, 0x2d, 0x3c, 0x3d, 0x3e, 0x43, 0x44, 0x49, 0x53, 0x57, 0x61, 0x62, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6b, 0x6c, 0x6d, 0x6e, 0x70, 0x71, 0x72, 0x73, 0x74, 0x77, 0x79, 0xa3, 0xab, 0xac, 0xad, 0xae, 0xaf, 0xb0, 0xb1, 0xb3, 0xb4, 0xb7, 0xc6, 0xd7, 0xe5),
                  ' #*+–<=>ΧΔIΣΩαβχδεφγηικλμνπθρστωψ≤↔←↑→↓°±≥×•Ø·∑'))


def zeichen_von(c):
    """Der Buchstabe, den man sieht."""
    x = c['text']
    if x == '(cid:1)': return '¹'
    if x and '\ue000' <= x[0] <= '\uf8ff':
        if 'Symbol' in c['fontname'] and ord(x[0]) & 0xff in SYMBOL: return SYMBOL[ord(x[0]) & 0xff]
        if 'MT-Extra' in c['fontname'] and x == '\uf06c': return 'ℓ'
    return ZEICHEN.get(x, x)


MONAT = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember'


# ---------- Zeichen → Zeilen ----------
def ziffern_hoch(pdf, stellen):
    """Eine Fußnotenziffer, die im Blatt so groß und so tief steht wie der Text («ausgeht.2»): (Seite, das Wort davor, die Ziffer, wie oft). Sie wird hochgestellt wie die übrigen;
    sonst liest man «10» als Zahl, und die Fußnote rutscht in den nächsten Abschnitt. Steht sie nicht so oft da, bricht es ab."""
    for nr, davor, ziffer, *mal in stellen:
        z = pdf.pages[nr - 1].chars; t = ''; wo = []
        for i, c in enumerate(z): t += c['text']; wo += [i] * len(c['text'])
        n = 0
        for m in re.finditer(re.escape(davor) + '(' + ziffer + r')(?!\d)', t):
            a, b = z[wo[m.start(1) - 1]], z[wo[m.start(1)]]
            if abs(a['size'] - b['size']) > .3 or abs(a['bottom'] - b['bottom']) > .6: continue
            n += 1
            for i in range(m.start(1), m.end(1)): z[wo[i]]['hoch'] = True
        if n != (mal[0] if mal else 1): raise SystemExit(f'S. {nr}: «{davor}{ziffer}» steht {n}-mal da')


def fett(c):
    return bool(re.search(r'bold|black|heavy', c['fontname'], re.I)) or c['fontname'] in FETT


FETT = set()


class Zeile:
    __slots__ = ('text', 'x0', 'x1', 'oben', 'unten', 'g', 'fett', 'kursiv', 'seite', 'ab', 'roh', 'eigen', 'klammer')

    def __repr__(self):
        return f'{self.seite}:{self.oben:.0f} x{self.x0:.0f}-{self.x1:.0f} g{self.g:.1f}{" F" if self.fett else ""} {self.text!r}'


def gestellt(t, m, auf):
    return ''.join(m[c] for c in t) if all(c in m for c in t) else auf + t


def zeilen(zeichen, seite, haupt=None):
    """Die Zeichen eines Bereichs als Zeilen, von oben nach unten."""
    z = [c for c in zeichen if c.get('upright', True) and abs(c['matrix'][1]) < .01 and c['text'] and c['text'] != '\u00ad' and c['size'] > 1]
    if not z: return []
    g = Counter(round(c['size'] * 2) / 2 for c in z if c['text'].strip()); haupt = haupt or (g.most_common(1)[0][0] if g else 10)
    gross = [c for c in z if c['size'] >= .9 * haupt]; klein = [c for c in z if c['size'] < .9 * haupt]
    bloecke = []

    def ordne(l, nah):
        r = []
        for c in sorted(l, key=lambda c: (c['bottom'], c['x0'])):
            if r and abs(c['bottom'] - r[-1]['u']) <= nah: r[-1]['z'].append(c); r[-1]['u'] = max(r[-1]['u'], c['bottom'])
            else: r.append({'u': c['bottom'], 'z': [c]})
        return r
    bloecke = [b for b in ordne(gross, 2.6) if any(c['text'].strip() for c in b['z'])]  # Ein hochgestellter Leerraum ist keine Zeile und zieht keine Satznummer an.
    for b in list(bloecke):  # «m²», «Richtlinie⁵»: so groß wie die Schrift, aber eine halbe Zeile höher, dort wo die Zeile eine Lücke hat
        d = [c for c in b['z'] if c['text'].strip()]
        if len(d) > 2 or not all(c['text'].isdigit() for c in d): continue
        x0, x1 = min(c['x0'] for c in d), max(c['x1'] for c in d)
        for n in bloecke:
            v = [c for c in n['z'] if c['text'].strip()] if n is not b and 2.6 < n['u'] - b['u'] < 1.2 * d[0]['size'] else []
            if (len(v) > 7 or [c['text'] for c in d] in (['2'], ['3']) and any(c['text'] == 'm' and abs(x0 - c['x1']) < .6 for c in v)) and v and 2.6 < Counter(round(c['bottom'], 1) for c in v).most_common(1)[0][0] - b['u'] < .75 * d[0]['size'] and not any(c['x0'] < x1 - .6 and c['x1'] > x0 + .6 for c in v) and any(-.6 <= x0 - c['x1'] < 3 for c in v): n['z'] += [{**c, 'hoch': True} for c in d]; bloecke = [y for y in bloecke if y is not b]; break
    for b in list(bloecke):  # «V_G»: ein Buchstabe, so groß wie die Schrift, aber tiefer, gleich hinter dem Formelzeichen
        d = [c for c in b['z'] if c['text'].strip()]
        if len(d) > 3 or not all(c['text'].isalnum() for c in d): continue
        x0, x1 = min(c['x0'] for c in d), max(c['x1'] for c in d)
        for n in bloecke:
            v = [c for c in n['z'] if c['text'].strip()] if n is not b and 2.6 < b['u'] - n['u'] < .5 * d[0]['size'] else []
            if v and any(c['text'].isalpha() and abs(x0 - c['x1']) < .6 for c in v) and not any(c['x0'] < x1 - .6 and c['x1'] > x0 + .6 for c in v):
                for c in d: c['tief'] = True
                n['z'] += d; bloecke.remove(b); break
    # Hoch- und Tiefgestelltes gehört zur Zeile daneben, auch wenn es mehrere Zeichen sind («³,⁴»): eines nach dem anderen angehängt.
    rest = sorted(klein, key=lambda c: c['x0']); masse = [(min(x['top'] for x in b['z'][:40]), b['u'], b) for b in bloecke]; geht = True
    while geht and rest:
        geht = False; bleibt = []
        for c in rest:
            m = (c['top'] + c['bottom']) / 2; nah_ = None
            for o, u, b in masse:
                if o - 3 <= m <= u + 3 and min(c['x0'] - x['x1'] if x['x1'] <= c['x0'] + 1 else x['x0'] - c['x1'] if x['x0'] >= c['x1'] - 1 else 0 for x in b['z']) < 7:
                    d = abs(m - (o + u) / 2)
                    if nah_ is None or d < nah_[0]: nah_ = (d, b)
            if nah_: nah_[1]['z'].append(c); geht = True
            else: bleibt.append(c)
        rest = bleibt
    noten_ = ordne(rest, 1.8)
    for b in list(noten_):  # Die Ziffer vor einer Fußnote ist so groß wie ihr Text und sitzt zwei Punkt höher: eine Zeile
        d = [c for c in b['z'] if c['text'].strip()]
        if not d or len(d) > 2 or not all(c['text'].isdigit() for c in d): continue
        n = next((n for n in noten_ if n is not b and 0 < n['u'] - b['u'] < 3.2 and any(c['text'].strip() for c in n['z']) and 0 <= min(c['x0'] for c in n['z'] if c['text'].strip()) - d[-1]['x1'] < 14 and abs(max(c['size'] for c in n['z'] if c['text'].strip()) - d[0]['size']) < .3), None)
        if n:
            for c in d: c['hoch'] = True
            n['z'] = b['z'] + n['z']; noten_.remove(b)
    bloecke += noten_
    r = []
    for b in bloecke:
        x = zeile(b['z'], seite)
        if x: r.append(x)
    r.sort(key=lambda x: (x.unten, x.x0))
    return r


ENG = False
LUECKE = .19  # So breit, gemessen an der Schriftgröße, ist mindestens ein Abstand zwischen zwei Wörtern.
ABC = dict(zip('abcdefghijkA', 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏᴬ'))  # Fußnoten mit Buchstaben


def zeile(zeichen, seite):
    z = sorted(zeichen, key=lambda c: c['x0']); sicht = [c for c in z if c['text'].strip()]
    if not sicht: return None
    groessen = Counter(round(c['size'] * 2) / 2 for c in sicht); g = groessen.most_common(1)[0][0]
    g = max((s for s, n in groessen.items() if g < .8 * s and n >= .3 * len(sicht)), key=lambda s: groessen[s], default=g)  # «σ_c,0,d,fi ≤ 0,8 · σ_c,0,Prüflast»: mehr kleine Zeichen als große
    if len(sicht) < 6 and sicht[0]['text'].isalpha() and sicht[0]['size'] > 1.2 * g and all(c['size'] < 1.1 * g for c in sicht[1:]): g = round(sicht[0]['size'] * 2) / 2  # «S₂₀₀» allein in seiner Zeile
    gros = [c for c in sicht if c['size'] >= .8 * g] or sicht
    grund = Counter(round(c['bottom']) for c in gros).most_common(1)[0][0]
    grund = sum(c['bottom'] for c in gros if abs(c['bottom'] - grund) < 1.6) / max(1, len([c for c in gros if abs(c['bottom'] - grund) < 1.6]))
    laeufe = []; vor = None; tiefe = lambda c: .19 * g < c['bottom'] - grund < .5 * g and c['size'] >= .9 * g
    # Tief stehen ein paar Zeichen hinter einem Buchstaben. Sind es mehr, stehen zwei Zeilen nur wenig versetzt nebeneinander: «Anordnung der» neben «Erforderliche».
    tief = [c for c in sicht if tiefe(c)]; lang = 0
    for i, c in enumerate(tief): lang = max(lang, n := n + 1 if i and c['x0'] - tief[i - 1]['x1'] < 1.2 else 1)
    if lang > 4 or len(tief) > .4 * len(sicht): tiefe = lambda c: False
    for c in z:
        t = zeichen_von(c)
        if not t.strip(): t = ' '
        art = ''
        if t != ' ' and c['size'] < .9 * g:  # Ein Buchstabe steht erst weit oben hoch: Das kleine «d» in «E_d» sitzt kaum tiefer als die Zeile.
            hoch = c['bottom'] < grund - .28 * g if t.isalpha() else c['bottom'] < grund - .16 * g or c['size'] < .84 * g and c['bottom'] < grund - .1 * g
            art = 'h' if hoch else 't' if c['size'] < .84 * g else ''
            if vor is not None and laeufe and laeufe[-1][0] == 't' and abs(c['bottom'] - vor['bottom']) < .4 and c['x0'] - vor['x1'] < 1: art = 't'  # «γ_M1», «F_Q,Ed»
        elif c.get('hoch'): art = 'h'
        elif c.get('tief') or t.isalnum() and tiefe(c) and vor is not None and c['x0'] - vor['x1'] < 1.2 and (vor['text'].isalpha() or laeufe[-1][0] == 't'): art = 't'  # «F_G1»: so groß wie die Schrift, aber tiefer
        elif t.isdigit() and .2 * g < grund - c['bottom'] < .6 * g and vor is not None and vor['text'].strip() and c['x0'] - vor['x1'] < 1.5 and (vor['text'].isalnum() or vor['text'] == ')') and not (vor['text'].isdigit() and laeufe[-1][0] != 'h' and abs(vor['bottom'] - c['bottom']) < .4): art = 'h'  # «MBO²»: so groß wie die Schrift, aber höher; «10 In Deutschland …» am Zeilenanfang bleibt eine Zahl
        if vor is not None and t != ' ':
            luecke = c['x0'] - vor['x1']
            if luecke > max(.9, LUECKE * g) and not laeufe[-1][1].endswith(' '): laeufe.append(['', ' '])
        if laeufe and laeufe[-1][0] == art: laeufe[-1][1] += t
        else: laeufe.append([art, t])
        vor = c
    text = ''
    for i, (art, t) in enumerate(laeufe):
        if not art: text += t; continue
        davor = text.rstrip(); danach = ''.join(x[1] for x in laeufe[i + 1:]).lstrip(); t = t.strip()
        if art == 'h' and re.fullmatch(r'\d{1,2}', t) and (not davor or text.endswith(' ') or davor[-1] in '.;:' or davor[-1] == '„' and laeufe[i + 1][1][:1] != ' ') and re.match(r'[A-ZÄÖÜ„§(\[]', danach) and not re.search(r'[a-zäöüß0-9)]$', text): text += f'⟨{t}⟩'
        elif art == 'h' and re.fullmatch(r'\d{1,2} ?[*)]?', t) and re.search(r'(^|[^A-Za-zäöüß])[cdkm]?m$', text) and t in ('2', '3'): text += {'2': '²', '3': '³'}[t]
        elif art == 'h' and re.fullmatch(r'\d*[a-kA]\)?', t): text += gestellt(re.match(r'\d*', t)[0], HOCH, '') + ABC[re.search(r'[a-kA]', t)[0]] + ('' if t[-1] != ')' or danach[:1] in ' .,;' else ' ')
        elif art == 'h': text += gestellt(t, HOCH, '^') if re.fullmatch(r'[\d+\-–−()]+', t) else ''.join(HOCH.get(c, c) if c.isdigit() else c for c in t)
        else: text += gestellt(t, TIEF, '_') if re.fullmatch(r'[\d+\-a-z]{1,4}|\d{5}|[A-Za-zäöü]\w{0,8}(,\w{1,9})*', t) and re.search(r'[A-Za-zα-ωλψΦФϕ]$', text) else t
    text = re.sub(r'(?:(?<=[.;] )|(?<=„))([¹²³⁴-⁹])(?=[A-ZÄÖÜ„§\[])', lambda m: f'⟨{ZAHL[m[1]]}⟩', text)  # «zulässig. ²Sind» mit fertigem Zeichen
    # «DIN EN 1090-1:2009+A1:20111», «2022-072»: Die Fußnotenziffer hinter dem Jahr oder dem Monat steht im Blatt manchmal so groß wie die Zahl.
    text = re.sub(r'(:(?:19|20)\d\d|: ?(?:19|20)\d\d-(?:0[1-9]|1[0-2]))([1-9]\d?)(?![\d-])', lambda m: m[1] + gestellt(m[2], HOCH, ''), text)
    text = re.sub(r'^(\d{1,2}) \.(\d)', r'\1.\2', re.sub(r'(⟨\d+⟩) +', r'\1', re.sub(r' +', ' ', text)).strip())
    if not text: return None
    r = Zeile(); r.text = unicodedata.normalize('NFC', text); r.x0 = sicht[0]['x0']; r.x1 = sicht[-1]['x1']; r.oben = min(c['top'] for c in gros); r.unten = grund; r.g = g; r.seite = seite
    r.fett = sum(fett(c) for c in sicht) > .7 * len(sicht); r.kursiv = sum('talic' in c['fontname'] or 'blique' in c['fontname'] for c in sicht) > .7 * len(sicht)
    # Wo der Text nach dem ersten Zeichen («1.», «a)», «–») beginnt: daran hängt die Aufzählung
    r.ab = r.x0; luecke = next((i for i, c in enumerate(z) if c['x0'] > r.x0 and not c['text'].strip()), None)
    if luecke is not None:
        n = next((c for c in z[luecke:] if c['text'].strip()), None)
        if n: r.ab = n['x0']
    if ENG and MARKE.match(text):  # Im Gesetzblatt steht zwischen «1.» und dem Text oft kein Leerzeichen, nur ein Abstand.
        for c, n in zip(sicht, sicht[1:]):
            if n['x0'] - c['x1'] > max(.9, .19 * g): r.ab = min(r.ab, n['x0']) if r.ab > r.x0 else n['x0']; break
    r.roh = sum(1 for c in sicht if c['text'].isalnum()); return r


# ---------- Tabellen ----------
MIT_STRICH = set()  # Wörter, die im selben Dokument mitten in der Zeile einen Bindestrich haben: «öffentlich-rechtlich»


def striche(texte):
    """Füllt MIT_STRICH. Steht ein Wort öfter ohne Strich da, ist der eine mitten in der Zeile stehen geblieben: «Brandschutz-bekleidung»."""
    mit = Counter(); ohne = Counter()
    for t in texte:
        mit.update(w.lower() for w in re.findall(r'(?<![\w-])[A-Za-zäöüÄÖÜß]{3,}-[a-zäöüß]{3,}(?![\w-])', t)); ohne.update(w.lower() for w in re.findall(r'(?<![\w-])[A-Za-zäöüÄÖÜß]{6,}(?![\w-])', t))
    MIT_STRICH.update(w for w, n in mit.items() if ohne[w.replace('-', '')] <= n)



def echt(t, w):
    """Der Strich am Zeilenende gehört zum Wort: in einer Adresse, hinter einem Kürzel oder einer Klammer («PCP-» «belasteter»), zwischen zwei Eigenschaftswörtern
    («öffentlich-» «rechtlichen»), hinter «quasi», und wo das Wort im selben Text sonst mit Strich steht."""
    if re.search(r'(?:://|www\.)\S*-$', t): return re.search(r'[a-z]*-$', t)[0][:-1] + re.match(r'[a-z]*', w)[0] not in ('bauprodukte', 'normenausschuesse', 'sectors', 'mitwirken')  # Dort hat der Satz ein Wort der Adresse getrennt.
    if re.search(r'[A-ZÄÖÜ]{2,}-$|\)-$|\bquasi-$', t): return True
    if re.search(r'[a-zäöüß]{3,}(?:lich|isch|iell|mell)-$', t) and re.fullmatch(r'[a-zäöüß]{4,}(?:lich|isch|ig|iv)(?:e[nrsm]?)?', w): return True
    m = re.search(r'\w+-$', t); return bool(m) and (m[0] + w).lower() in MIT_STRICH


def verbinde(l):
    """Zeilen zu einem Absatz: Trennstriche am Zeilenende fallen weg, echte Bindestriche bleiben."""
    t = ''
    for x in l:
        x = x.strip()
        if not t: t = x; continue
        if re.search(r'[A-Za-zäöüÄÖÜß0-9)]-$', t):
            wort = re.match(r'[\wäöüÄÖÜß/]+', x); w = wort[0] if wort else ''
            if w in ('und', 'oder', 'bzw', 'sowie', 'beziehungsweise', 'als', 'noch', 'bis', 'und/oder'): t += ' ' + x
            elif x[:1].islower() and not re.search(r'\d-$', t) and not echt(t, w): t = t[:-1] + x
            else: t += x
        elif re.search(r'(?:[,/(]|\bund|\boder) -$', t) and x[:1].islower() and not re.match(r'(?:mit|ohne|außer|auch|nur|wie|wenn|soweit|sofern|insbesondere|je|nach|in|bei)\b', x): t += x  # «Lüftungsrohren, -» «formstücken»; aber «und -» «mit Ausnahme von … -»
        elif re.search(r'[\wäöüß]/$', t) and re.match(r'\w', x): t += x  # «2006/42/» «EG»
        else: t += ' ' + x
    return re.sub(r'(⟨\d+⟩) +', r'\1', re.sub(r' +([,;:.])(?=\s|$)', r'\1', re.sub(r' +', ' ', t))).strip()


FUSSMARKE = re.compile(r'(?:(\d{1,2})[:)]?|(\*{1,4}\)?)|((?:X|L|KL?|#|⧫{1,2})\*{0,3}:?))(?: +|(?<=[*)]))(?=\S)')


def fussmarken(l):
    """Am Fuß einer Tabelle stehen die Erläuterungen in einer Zelle untereinander: «X muss erfüllt werden», «1 sofern …», «2 …», «* Hinsichtlich …». → die Zeilen, mit denen eine neue beginnt"""
    m = [FUSSMARKE.match(x.text) for x in l]; zahlen = []; sterne = [i for i, x in enumerate(m) if x and x[2] and len(re.findall(r'[A-Za-zÄÖÜäöüß]{4,}', l[i].text)) > 1]; worte = [i for i, x in enumerate(m) if x and x[3] and re.search(r'[a-zäöü]{4}', l[i].text)]
    for i, x in enumerate(m):
        if x and x[1] and int(x[1]) == len(zahlen) + 1 and re.match(r'\d+[:)]? \S*[A-Za-zäöüÄÖÜ\[]{2}', l[i].text): zahlen.append(i)
    if not (worte and worte[0] == 0): worte = []
    if len(zahlen) < 2 and not worte and not (zahlen and sterne): zahlen = []
    return set(zahlen + sterne + worte)


def zellentext(seite, kasten, nr):
    """→ (Text, fett)"""
    x0, o, x1, u = kasten; z = [c for c in seite.chars if x0 - 1 <= (c['x0'] + c['x1']) / 2 <= x1 + 1 and o - 1 <= (c['top'] + c['bottom']) / 2 <= u + 1]
    n = Counter(round(c['size'] * 2) / 2 for c in z if c['text'].strip()); l = zeilen(z, nr, max((g for g, k in n.items() if k > 1), default=None))
    if not l: return '', False
    absatz = [[l[0]]]; marken = {id(l[i]) for i in fussmarken(l)}
    for a, b in zip(l, l[1:]):
        neu = re.match(r'([–•▪-]|\d+[.)]|[a-z]\)) ', b.text) or b.oben - a.unten > .55 * b.g or id(b) in marken
        absatz.append([b]) if neu else absatz[-1].append(b)
    return '\n'.join(verbinde([x.text for x in y]) for y in absatz), all(x.fett for x in l)


def offene_reihen(seite, tabellen_, einzeln):
    """Wo eine Seite eine Tabelle zerschneidet, fehlt oft die Linie: Die Senkrechten gehen über die letzte Waagrechte hinaus, oder es gibt nur Senkrechte. → die Höhen, an denen eine Linie fehlt"""
    je = {}; strecken = []
    for e in seite.edges:
        if e['orientation'] == 'v' and e['height'] > 4: je.setdefault(round(e['x0'] / 3) * 3, []).append((e['top'], e['bottom']))
    for x, l in je.items():
        l.sort(); a = list(l[0])
        for o, u in l[1:]:
            if o <= a[1] + 4: a[1] = max(a[1], u)
            else: strecken.append((x, *a)); a = [o, u]
        strecken.append((x, *a))
    r = []

    def reihe(xs, o, u):  # Steht dort in wenigstens zwei Spalten Text? In einer Zeichnung nicht.
        xs = nah(sorted(xs), 12); n = [sum(c['text'].isalnum() and a < (c['x0'] + c['x1']) / 2 < b and o < (c['top'] + c['bottom']) / 2 < u for c in seite.chars) for a, b in zip(xs, xs[1:])]
        return sum(x > 2 for x in n) > 1 or len(n) > 2 and set(n) == {1}  # «1 2 3 4» zählt die Spalten
    for x0, oben, x1, unten in tabellen_:
        am = [s for s in strecken if x0 - 5 < s[0] < x1 + 5]; auf = [(o, x) for x, o, u in am if o < oben - 7 and u > oben - 3]; ab = [(u, x) for x, o, u in am if u > unten + 7 and o < unten + 3]
        if len(auf) > 1 and reihe([x for _, x in auf], min(auf)[0], oben): r.append(min(auf)[0])
        if len(ab) > 1 and reihe([x for _, x in ab], unten, max(ab)[0]): r.append(max(ab)[0])
    if einzeln:  # eine einzige Reihe, die die ganze Seite füllt: drei gleich lange Senkrechte ohne Waagrechte dazwischen
        for o, u in {(round(o / 6), round(u / 6)) for _, o, u in strecken if u - o > 14}:
            g = sorted({x for x, a, b in strecken if abs(a / 6 - o) <= 1 and abs(b / 6 - u) <= 1}); mitte = (o + u) * 3
            if len(nah(g, 25)) >= 3 and g[-1] - g[0] > .5 * seite.width and reihe(g, o * 6 - 3, u * 6 + 3) and not any(a - 6 <= mitte <= b + 6 for _, a, _, b in tabellen_): r += [min(a for x, a, b in strecken if x in g and abs(a / 6 - o) <= 1), max(b for x, a, b in strecken if x in g and abs(b / 6 - u) <= 1)]
    return sorted(set(r))


def offene_zellen(seite, netz, xs, ys):
    """Läuft eine Zelle auf der nächsten Seite weiter, fehlt unter ihr der Strich («A 1.2.3.1» am Fuß der Seite, daneben ist jede Zeile zu): Sie kommt sonst nicht vor, und ihr Text ginge verloren. → die Spalten, die unten offen sind"""
    belegt = {(i, j) for (a, o), (b, u) in netz.items() for i in range(a, b) for j in range(o, u)}; offen = set()
    for i in range(len(xs) - 1):
        frei = []
        for j in range(len(ys)):  # eine Höhe mehr als Reihen: schließt den letzten Lauf
            if j < len(ys) - 1 and (i, j) not in belegt: frei.append(j); continue
            if frei and len(frei) < len(ys) - 1:
                netz[(i, frei[0])] = [i + 1, frei[-1] + 1]
                if frei[-1] == len(ys) - 2: offen.add(i)
            frei = []
    return offen


def raster(zeilen_):
    """Welche Zelle steht in jeder Reihe in welcher Spalte? Verbundene stehen in allen, durch die sie gehen."""
    r = []; lauf = {}
    for z in zeilen_:
        reihe = {}; s = 0
        for k, (c, n) in list(lauf.items()):
            reihe[k] = c
            if n > 1: lauf[k] = (c, n - 1)
            else: del lauf[k]
        for c in z:
            while s in reihe: s += 1
            for k in range(s, s + c[1]):
                reihe[k] = c
                if c[2] > 1: lauf[k] = (c, c[2] - 1)
            s += c[1]
        r.append(reihe)
    return r


def ohne_flaechen(seite): return seite.filter(lambda o: not (o['object_type'] == 'rect' and o['width'] > 2.5 and o['height'] > 2.5 and o.get('fill') and not o.get('stroke')))  # Eine graue Fläche hinter dem Text ist keine Linie.


def tabellen(seite, nr, offen=True, rand=None):
    r = []; voll = seite; seite = ohne_flaechen(seite)
    wie = {'vertical_strategy': 'lines', 'horizontal_strategy': 'lines', 'snap_tolerance': 4, 'join_tolerance': 4, 'intersection_tolerance': 5, **(rand or {})}; gefunden = seite.find_tables(wie)
    fehlt = offene_reihen(seite, [t.bbox for t in gefunden if len(t.cells) > 1], offen) if offen else []
    if fehlt: gefunden = seite.find_tables({**wie, 'explicit_horizontal_lines': fehlt})
    for t in gefunden:
        zellen = [c for c in t.cells if c]
        xs = nah(sorted({v for c in zellen for v in (c[0], c[2])})); ys = nah(sorted({v for c in zellen for v in (c[1], c[3])}))
        if len(xs) < 3 or len(ys) < 3 and not (offen and len(ys) == 2 and xs[-1] - xs[0] > .5 * seite.width): continue  # eine einzige Reihe: Die Tabelle geht über die Seite
        stelle = lambda l, v: min(range(len(l)), key=lambda i: abs(l[i] - v))
        netz = {(stelle(xs, c[0]), stelle(ys, c[1])): [stelle(xs, c[2]), stelle(ys, c[3])] for c in zellen if stelle(xs, c[2]) > stelle(xs, c[0]) and stelle(ys, c[3]) > stelle(ys, c[1])}
        unten_offen = offene_zellen(voll, netz, xs, ys)
        # Eine waagrechte Linie, die nur durch eine schmale Spalte geht, trennt Textzeilen, keine Tabellenzeilen.
        weg = set()
        for k in range(1, len(ys) - 1):
            paare = [(q, (q[0], k)) for q, e in netz.items() if e[1] == k and netz.get((q[0], k), [None])[0] == e[0]]
            if paare and sum(xs[netz[q][0]] - xs[q[0]] for q, _ in paare) < .5 * (xs[-1] - xs[0]) and any(q[1] < k < e[1] for q, e in netz.items()): weg.add(k)
        for k in sorted(weg):
            for q in [q for q, e in netz.items() if e[1] == k and netz.get((q[0], k), [None])[0] == e[0]]: netz[q][1] = netz.pop((q[0], k))[1]
        zeilen_ = {}; dick = {}; stufe = {k: i for i, k in enumerate(sorted({q[1] for q in netz} | {e[1] for e in netz.values()}))}
        for (a, o), (b, u) in sorted(netz.items()):
            c = (xs[a], ys[o], xs[b], ys[u])
            if b > a and u > o:
                text, f = zellentext(voll, c, nr); zeilen_.setdefault(o, {})[a] = [text, b - a, max(1, stufe[u] - stufe[o])]
                if text: dick.setdefault(o, []).append(f)
        reihen = sorted(zeilen_); inhalt = [[zeilen_[o][a] for a in sorted(zeilen_[o])] for o in reihen]
        if not any(z[0] for r_ in inhalt for z in r_) or len(ys) == 2 and sum(len(re.findall(r'[^\W_]', z[0])) > 2 for z in inhalt[0]) < 2: continue
        for z in inhalt:  # «¹ Im eingebauten Zustand …», «² Entsprechende …» in der Zeile unter der Tabelle: Fußnoten, keine Sätze
            fuss = [c for c in z if c[0]]
            if len(fuss) == 1 and fuss[0][1] >= max(2, len(xs) - 2):
                oben_ = ' '.join(c[0] for y in inhalt for c in y if c is not fuss[0]); fuss[0][0] = re.sub(r'(?m)^⟨(\d{1,2})⟩(?=\S)', lambda m: gestellt(m[1], HOCH, '') + ' ' if gestellt(m[1], HOCH, '') in oben_ else m[0], fuss[0][0])
        fett_ = [bool(dick.get(o)) and all(dick[o]) for o in reihen]; kopf_teilen(inhalt, fett_, [sorted(zeilen_[o]) for o in reihen], [ys[o] for o in reihen] + [ys[-1]], xs, voll, nr, seite.edges)
        r.append({'kasten': t.bbox, 'zeilen': inhalt, 'spalten': len(xs) - 1, 'seite': nr, 'seiten': [nr] * len(inhalt), 'xs': xs, 'fett': fett_, 'unten_offen': unten_offen})
    return mit_kopf(r)


def kopf_teilen(inhalt, fett_, spalten, ys, xs, seite, nr, kanten):
    """«äquivalente Branddauer in Minuten» über fünf Spalten und darunter, ohne Linie dazwischen, «0 15 30 60 > 90», jede Zahl über ihrer Spalte: Das sind zwei Kopfzeilen.
    Ebenso, wenn die senkrechten Linien erst in halber Höhe beginnen: «Zulässige Lagermenge», darunter «WGK 1 | WGK 2 | WGK 3»."""
    for i in range(min(3, len(inhalt) - 1)):
        for k, (text, breit, hoch) in enumerate(inhalt[i]):
            a = spalten[i][k]
            if breit > 1 and hoch == 1 and text:
                kanten = [e for e in kanten if e['orientation'] == 'v' and e['bottom'] - e['top'] > 3]  # ohne die Punkte, an denen sich die Linien treffen
                ab = [min((e['top'] for e in kanten if e['orientation'] == 'v' and abs(e['x0'] - x) < 3 and ys[i] - 3 < e['top'] and e['bottom'] > ys[i] + 3 and e['top'] < ys[i + 1] - 3), default=None) for x in xs[a + 1:a + breit]]
                if None not in ab and max(ab) - min(ab) < 4 and ys[i] + 5 < min(ab) and all(any(e['orientation'] == 'v' and abs(e['x0'] - x) < 3 and e['bottom'] > ys[i + 1] - 3 and e['top'] < ys[i + 1] - 3 for e in kanten) for x in xs[a + 1:a + breit]):
                    y = min(ab); oben, _ = zellentext(seite, (xs[a], ys[i], xs[a + breit], y), nr); drunter = [zellentext(seite, (xs[a + n], y, xs[a + n + 1], ys[i + 1]), nr)[0] for n in range(breit)]
                    if oben and all(drunter) and sorted(re.sub(r'\W', '', unicodedata.normalize('NFKC', oben + ''.join(drunter)))) == sorted(re.sub(r'\W', '', unicodedata.normalize('NFKC', text))):
                        inhalt[i][k][0] = oben
                        for n, z in enumerate(inhalt[i]):
                            if n != k: z[2] += 1
                        inhalt.insert(i + 1, [[z, 1, 1] for z in drunter]); fett_.insert(i + 1, fett_[i]); return
            if breit < 3 or hoch > 1 or '\n' not in text: continue
            l = zeilen([c for c in seite.chars if xs[a] - 1 <= (c['x0'] + c['x1']) / 2 <= xs[a + breit] + 1 and ys[i] - 1 <= (c['top'] + c['bottom']) / 2 <= ys[i + 1] + 1], nr); unten = l[-1]
            zahlen = [''.join(zeichen_von(c) for c in sorted((c for c in seite.chars if xs[a + n] <= (c['x0'] + c['x1']) / 2 < xs[a + n + 1] and unten.oben - 1 <= (c['top'] + c['bottom']) / 2 <= unten.unten + 1), key=lambda c: c['x0'])).strip() for n in range(breit)]
            if len(l) < 2 or not all(re.fullmatch(r'[<>≤≥]? ?\d+(?:[.,]\d+)?', z) for z in zahlen) or re.sub(r'\s', '', unten.text) != re.sub(r'\s', '', ''.join(zahlen)): continue
            inhalt[i][k][0] = verbinde([x.text for x in l[:-1]])
            for n, z in enumerate(inhalt[i]):
                if n != k: z[2] += 1
            inhalt.insert(i + 1, [[z, 1, 1] for z in zahlen]); fett_.insert(i + 1, fett_[i]); return




def mit_kopf(r):
    """Hessen setzt den Kopf als eigene Tabelle über die erste: Beide gehören zusammen."""
    r.sort(key=lambda t: t['kasten'][1]); i = 1
    while i < len(r):
        a, b = r[i - 1], r[i]
        if a['spalten'] == b['spalten'] > 2 and kopfzeilen(a) == len(a['zeilen']) > 1 and not kopfzeilen(b) and 0 <= b['kasten'][1] - a['kasten'][3] < 30 and abs(a['xs'][0] - b['xs'][0]) < 6 and abs(a['xs'][-1] - b['xs'][-1]) < 6:
            r[i - 1:i + 1] = [{**b, 'kasten': (min(a['kasten'][0], b['kasten'][0]), a['kasten'][1], max(a['kasten'][2], b['kasten'][2]), b['kasten'][3]), 'zeilen': a['zeilen'] + b['zeilen'], 'seiten': a['seiten'] + b['seiten'], 'fett': [True] * len(a['zeilen']) + b['fett']}]
        else: i += 1
    return r


def randlos(seite, kasten, nr):
    """Eine Tabelle ohne äußere Linien: Ihre Ränder sind die Enden der inneren, und wo eine Senkrechte ohne Waagrechte beginnt, gehört eine hin."""
    s = seite.crop((kasten[0] - 2, kasten[1] - 2, kasten[2] + 2, kasten[3] + 2)); kanten = ohne_flaechen(s).edges; w = [e for e in kanten if e['orientation'] == 'h' and e['width'] > 8]; v = [e for e in kanten if e['orientation'] == 'v' and e['height'] > 8]
    hoehen = nah(sorted([e['top'] for e in w + v] + [e['bottom'] for e in v]))
    r = tabellen(s, nr, False, {'explicit_vertical_lines': [min(e['x0'] for e in w), max(e['x1'] for e in w)], 'explicit_horizontal_lines': [hoehen[0], hoehen[-1]] + [y for y in hoehen[1:-1] if not any(abs(e['top'] - y) < 5 for e in w)]})
    if len(r) != 1: raise SystemExit(f'S. {nr}: {len(r)} Tabellen im Kasten {kasten}')
    t = r[0]; leer = [i for i, z in enumerate(t['zeilen']) if not any(c[0] for c in z)]
    for i in reversed(leer): del t['zeilen'][i], t['fett'][i], t['seiten'][i]
    t['kopf'] = max(kopfzeilen(t), max(c[2] for c in t['zeilen'][0]), 1 + (len(t['zeilen']) > 1 and not t['zeilen'][1][0][0] and len(t['zeilen'][0]) < len(t['zeilen'][1]))); t['statt_bild'] = True; return r


def als_tabelle(titel, dok): return titel.startswith('Tabelle ') and titel not in dok.get('als_bild', ())  # bilder_fest nennt auch Tabellen ohne äußere Linien


def kopfzeilen(t):
    """Wie viele Zeilen der Kopf der Tabelle hat: bis zur Zeile mit den Nummern der Spalten, sonst die fetten Zeilen am Anfang."""
    for i, r in enumerate(t['zeilen'][:7]):
        voll = [c[0] for c in r if c[0]]
        if len(voll) > 1 and all(re.fullmatch(r'\d{1,2}', x) for x in voll) and [int(x) for x in voll] == list(range(int(voll[0]), int(voll[0]) + len(voll))): return i + 1
    n = 0
    while n < min(4, len(t['zeilen']) - 1) and t['fett'][n] and not re.match(r'[A-D] ?\d+(?:\.\d+)+\s+\S', t['zeilen'][n][0][0]): n += 1  # «C 2.4.5 Verbindungsmittel …» beginnt einen Abschnitt
    return n


MITTEN = re.compile(r'(?:\b(?:mit|von|für|der|die|das|des|dem|den|ein|eine[rsnm]?|in|im|und|oder|nach|zur|zum|aus|bei|gilt:)|[a-zäöüß]-|,)$')  # Hier hört kein Satz auf.


def verbundene_weiter(alt, rest, fett_, offen, kopf):
    """Eine Zelle, die durch mehrere Zeilen geht, ist am Fuß der Seite oft offen; auf der nächsten geht sie leer weiter, oder der wiederholte Kopf reicht dort bis neben die Zeilen hinunter. Beide sind eine.
    Die Zeile daneben ist zerschnitten, wenn ihre erste Zelle drüben leer ist oder ein Satz mitten darin aufhört; ist die offene Zelle auf beiden Seiten nur eine Zeile hoch, liegt die Grenze zwischen den Zeilen am Seitenrand."""
    oben = raster(alt['zeilen'])[-1]; voll = raster(kopf + rest); unten = voll[len(kopf)]; vom_kopf = {s for s, c in unten.items() if kopf and voll[len(kopf) - 1].get(s) is c}
    hoch = lambda s: sum(r.get(s) is unten[s] for r in voll[len(kopf):])
    spalten = [s for s in sorted(unten) if s in oben and oben[s][1] == unten[s][1] and (s in vom_kopf or unten[s][0] == '' and (s in offen or s == 0 and oben[s][0] and max(oben[s][2], unten[s][2]) > 1 or min(oben[s][2], unten[s][2]) > 1))]
    if not spalten or vom_kopf - set(spalten): return rest, fett_
    neben = [s for s in sorted(unten) if s not in spalten]; eine = all(s in offen and oben[s][2] == 1 and hoch(s) == 1 for s in spalten)
    geteilt = not eine and bool(neben) and (unten[neben[0]][0] == '' or unten[neben[0]][0][:1].islower() or any(unten[s][0] and oben.get(s) and MITTEN.search(oben[s][0]) for s in neben)) and any(unten[s][0] for s in neben) and all(oben.get(s) and oben[s][1] == unten[s][1] and unten[s][2] == 1 for s in neben)
    for s, c in {id(oben[s]): (s, oben[s]) for s in spalten}.values(): c[2] += hoch(s) - (1 if geteilt else 0)
    if geteilt:
        for a, b in {id(unten[s]): (oben[s], unten[s]) for s in neben}.values():
            if b[0]: a[0] = a[0] + ('\n' if re.match(r'(?:DIN|Anlagen? |Anhang |Abschnitte? |Für [A-Z]+\d|\d+\. AB|AB \d{4}|[–•-] )', b[0]) else ' ') + b[0] if a[0] else b[0]
        return rest[1:], fett_[1:]
    weg = {id(unten[s]) for s in spalten}; rest[0] = [c for c in rest[0] if id(c) not in weg]
    alt['fest'] = len(alt['zeilen']); return rest, fett_


def weiter(alt, neu):
    """Geht die Tabelle auf der nächsten Seite weiter? Dann ohne den wiederholten Kopf angefügt; eine zerschnittene Zeile wird wieder eine."""
    k = kopfzeilen(alt); kn = kopfzeilen(neu); gleich = lambda a, b: [c[0] for c in a] == [c[0] for c in b]
    if alt['spalten'] != neu['spalten'] or neu['seite'] - alt.get('bis', alt['seite']) != 1: return False
    j = 0  # Was oben auf der nächsten Seite noch einmal dasteht, ist der Kopf, auch wenn er nicht fett ist oder darunter gleich eine fette Zwischenzeile kommt.
    while j < min(4, len(alt['zeilen']), len(neu['zeilen'])) and gleich(alt['zeilen'][j], neu['zeilen'][j]) and sum(bool(c[0]) for c in alt['zeilen'][j]) > 1 and len(alt['zeilen'][j]) > 1: j += 1
    if j and not (kn == k == j):
        gruppe = lambda z: re.fullmatch(r'\d{0,2}', z[0][0]) and sum(bool(c[0]) for c in z[1:]) == 1
        if 'kopf' not in alt: alt['kopf'] = j if k < j or all(gruppe(z) for z in alt['zeilen'][j:k]) else k
        k = kn = j
    if kn and (kn != k or not all(gleich(a, b) for a, b in zip(alt['zeilen'][:k], neu['zeilen'][:kn]))): return False
    if not kn and abs(alt['xs'][0] - neu['xs'][0]) > 12: return False
    rest = neu['zeilen'][kn:]; fett_ = neu['fett'][kn:]; letzte = alt['zeilen'][-1]; offen = alt.pop('unten_offen', None); alt['unten_offen'] = neu.get('unten_offen')
    if rest: rest, fett_ = verbundene_weiter(alt, rest, fett_, offen or set(), neu['zeilen'][:kn])
    letzte = alt['zeilen'][-1]
    if rest and alt.pop('fest', 0) != len(alt['zeilen']) and len(rest[0]) == len(letzte) and len(letzte) > 1 and not rest[0][0][0] and any(c[0] for c in rest[0]) and (len(rest[0]) < 3 or not rest[0][1][0] or rest[0][1][0][:1].islower() or any(b[0] and MITTEN.search(a[0]) for a, b in zip(letzte[1:], rest[0][1:]))):
        for a, b in zip(letzte, rest[0]):
            if b[0]: a[0] = verbinde([a[0], b[0]]) if a[0] else b[0]
        rest = rest[1:]; fett_ = fett_[1:]
    alt['zeilen'] += rest; alt['fett'] += fett_; alt['seiten'] += [neu['seite']] * len(rest); alt['bis'] = neu['seite']; return True


# Manche Hefte zählen die Fußnoten auf jeder Seite neu: Dasselbe Zeichen heißt dann auf der nächsten Seite etwas anderes (Angabe noten_je_seite).
notenkern = lambda x: re.sub(r'\W+', '', x.lower())


def ohne_doppelte(noten):
    """Dieselbe Fußnote, auf der nächsten Seite ein wenig anders geschrieben: Es genügt die ausführlichere."""
    aus = []
    for z in noten:
        gl = next((x for x in aus if x[1] == z[1] and re.sub(r'\D', '', x[2]) == re.sub(r'\D', '', z[2]) and difflib.SequenceMatcher(None, notenkern(x[2]), notenkern(z[2]), autojunk=False).ratio() > .85), None)
        if gl is None: aus.append(z)
        elif len(z[2]) > len(gl[2]): aus[aus.index(gl)] = z
    return aus


def mehrdeutig(noten):
    """Steht dasselbe Zeichen für verschiedene Fußnoten? noten: [[Seite, Zeichen, Text]]"""
    je = {}
    for _, m, x in noten: je.setdefault(m, set()).add(notenkern(x))
    return any(len(x) > 1 for x in je.values())


def seitenweise(alt, neu):
    """Eine Tabelle, deren Fußnoten auf der nächsten Seite neu zählen, bleibt je Seite eine eigene: mit demselben Kopf; eine zerschnittene Zeile bleibt auf der Seite, auf der sie beginnt."""
    a, n = copy.deepcopy(alt), copy.deepcopy(neu); k = kopfzeilen(alt) if 'kopf' not in alt else alt['kopf']; lang = len(alt['zeilen'])
    if not weiter(a, n): return
    alt['zeilen'][-1] = a['zeilen'][lang - 1]; neu['zeilen'] = copy.deepcopy(alt['zeilen'][:k]) + a['zeilen'][lang:]; neu['fett'] = alt['fett'][:k] + a['fett'][lang:]; neu['seiten'] = [neu['seite']] * len(neu['zeilen']); neu['kopf'] = k


def nah(l, d=5):
    r = []
    for v in l:
        if not r or v - r[-1] > d: r.append(v)
    return r


# ---------- Seiten → eine Folge von Zeilen und Tabellen ----------
BILDTITEL = re.compile(r'^(Bild|Abbildung|Abb\.|Prinzipskizze|Skizze) ?[A-Z]? ?\d+(?:\.\d+)*[A-Za-z]?\b')


def bilder(seite, l, dok):
    """Zeichnungen einer Seite mit ihrer Legende: die eingebetteten Bilder und die kleine Schrift daneben. → [{kasten, titel}]; die Zeilen darin fallen aus dem Text."""
    fest = dok.get('bilder_fest', {}).get(seite.page_number - dok.get('seiten', (1,))[0] + 1)
    if fest:  # der Titel einer gezeichneten Abbildung steht darüber, manchmal in zwei oder drei Zeilen: Was davon im Titel steht, fällt aus dem Text
        w = lambda x: re.sub(r'\W', '', x)
        fest = [(k, t) for k, t in fest if not als_tabelle(t, dok)]
        def tafel(k, t):
            if not t.startswith('Tabelle ') or not seite.crop(k).edges: return None
            z = randlos(seite, k, seite.page_number)[0]['zeilen']; return [r[1:] if i == 0 else r for i, r in enumerate(z)] if not z[0][0][0] and z[0][0][2] >= len(z) - 1 else z
        return [{'kasten': k, 'titel': t, 'fest': True, 'tafel': tafel(k, t), 'zeilen': [z for z in l if k[1] - 2 <= z.oben and z.unten <= k[3] + 2 or w(z.text) in w(t) and (BILDTITEL.match(z.text) or len(w(z.text)) > 11 and k[1] - 60 < z.oben < k[1])]} for k, t in fest]
    k = [[b['x0'], b['top'], b['x1'], b['bottom']] for b in seite.images if b['width'] > 24 and b['height'] > 18 and not (b['width'] > .95 * seite.width and b['height'] > .9 * seite.height)]
    if not dok.get('bilder') or not any((b[2] - b[0]) * (b[3] - b[1]) > 5000 for b in k): return []
    k.sort(key=lambda b: b[1]); gruppen = []
    for b in k:
        if gruppen and b[1] < gruppen[-1]['k'][3] + 6: g = gruppen[-1]['k']; g[0] = min(g[0], b[0]); g[1] = min(g[1], b[1]); g[2] = max(g[2], b[2]); g[3] = max(g[3], b[3])
        else: gruppen.append({'k': list(b), 'z': [], 'titel': ''})
    gruppen = [g for g in gruppen if (g['k'][2] - g['k'][0]) * (g['k'][3] - g['k'][1]) > 5000]; frei = [z for z in l]; titel = [z for z in l if BILDTITEL.match(z.text)]
    for g in gruppen:
        kern = list(g['k']); geht = True
        while geht:
            geht = False
            for z in list(frei):
                if z in titel or any(z is y for t in titel for y in t_fort(l, t, dok)): continue
                m = (z.oben + z.unten) / 2; drin = kern[1] - 1 <= m <= kern[3] + 1; daneben = z.g < dok['g'] - .6 and g['k'][1] - 14 <= z.unten and z.oben <= g['k'][3] + 15 and not any(o is not g and o['k'][1] < m < o['k'][3] for o in gruppen)
                if drin or daneben: g['z'].append(z); frei.remove(z); q = g['k']; q[0] = min(q[0], z.x0); q[1] = min(q[1], z.oben); q[2] = max(q[2], z.x1); q[3] = max(q[3], z.unten); geht = True
    r = []
    for g in gruppen:
        q = g['k']; nah_ = sorted(titel, key=lambda z: min(abs(q[1] - z.unten), abs(z.oben - q[3])) if (z.unten <= q[1] + 4 or z.oben >= q[3] - 4) and (dok['bilder'] == 'beide' or (z.unten <= q[1] + 4) == (dok['bilder'] == 'oben')) else 999)
        t = nah_[0] if nah_ and min(abs(q[1] - nah_[0].unten), abs(nah_[0].oben - q[3])) < 70 else None; mit = t_fort(l, t, dok) if t else []
        r.append({'kasten': (max(0, q[0] - 5), max(0, q[1] - 5), min(seite.width, q[2] + 5), min(seite.height, q[3] + 5)), 'titel': verbinde([z.text for z in mit]), 'zeilen': g['z'] + mit})
    for i in range(len(r) - 2, -1, -1):  # Zeichnung oben, Legende darunter als eigenes Bild
        a, b = r[i], r[i + 1]
        if not a['titel'] and b['titel'] and 0 <= b['kasten'][1] - a['kasten'][3] < 45: k, m = a['kasten'], b['kasten']; r[i:i + 2] = [{'kasten': (min(k[0], m[0]), k[1], max(k[2], m[2]), m[3]), 'titel': b['titel'], 'zeilen': a['zeilen'] + b['zeilen']}]
    return r


def beschriftung(z):
    """Was in einer Zeichnung zu lesen ist, als Satz für alle, die sie nicht sehen: ohne den Titel und ohne die einzelnen Buchstaben, die nur auf ein Feld zeigen."""
    if z.get('tafel'):  # eine Tabelle mit Zeichnungen: Zeile für Zeile, jede Zelle mit dem Namen ihrer Spalte
        rein = lambda x: re.sub(r'(?<=[:/])\s*, ', ' ', re.sub(r'\s*\n\s*(?=[A-ZÄÖÜ])', ' ', re.sub(r'\s*\n\s*(?=[^A-ZÄÖÜ\s])', ', ', re.sub(r'\s*[▪◼■•]\s*', ' ¦ ', x))).strip(' ¦').replace(' ¦ ', ', ')); kopf, *reihen = z['tafel']
        return ' '.join('; '.join(f'{rein(k[0])}: {rein(c[0])}' for k, c in zip(kopf, r) if c[0]) + '.' for r in reihen)
    w = lambda x: re.sub(r'\W', '', x); l = [y for y in z['zeilen'] if not BILDTITEL.match(y.text) and not (len(y.text) > 14 and y.oben < z['kasten'][1] + 20 and w(y.text) in w(z['titel']))]; r = []
    while l:  # Ein getrenntes Wort geht in der Zeile weiter, die genau darunter steht, nicht in der nächsten Beschriftung daneben.
        y = l.pop(0); t = y.text
        while re.search(r'[a-zäöüß]-$', t) and (n := next((x for x in l if re.match(r'(?!und |oder |bzw|sowie )[a-zäöüß]', x.text) and -1 < x.oben - y.unten < 1.3 * y.g and min(abs(x.x0 - y.x0), abs(x.x1 - y.x1), abs(x.x0 + x.x1 - y.x0 - y.x1) / 2) < 5), None)): t = t[:-1] + n.text; l.remove(n); y = n
        r.append(t)
    t = ' '.join(r)
    return re.sub(r'(?<!\S)(?:[A-Za-z] ){2,}|(?<=- )V |(?<!\S)V (?=[A-ZÄÖÜ][a-zäöüß])', '', t) if z.get('fest') else t


def t_fort(l, t, dok):
    """Der Titel eines Bildes und seine Fortsetzung in der nächsten Zeile."""
    i = l.index(t); r = [t]
    while i + 1 < len(l) and len(r) < 4 and l[i + 1].oben - l[i].unten < .7 * t.g and abs(l[i + 1].g - t.g) < .4 and l[i + 1].fett == t.fett and not BILDTITEL.match(l[i + 1].text) and (t.fett or r[-1].x1 > dok['rechts'] - 60): r.append(l[i + 1]); i += 1
    return r


def folge(pdf, dok, bericht):
    seiten = []
    for nr, s in enumerate(pdf.pages, 1):
        if nr in dok.get('ohne_seiten', ()): bericht['weg'] += [f'S. {nr}: {z.text}' for z in zeilen(s.chars, nr)]; continue
        if nr in dok.get('zweispaltig', {}):  # erst die linke Spalte, dann die rechte, auf denselben Rand gerückt
            mitte, rechte = dok['zweispaltig'][nr]; oben = [c for c in s.chars if c['bottom'] < dok.get('kopf_bis', 60) or c['top'] > dok.get('fuss_ab', s.height)]
            bericht['weg'] += [f'S. {nr}: {z.text}' for z in zeilen(oben, nr)]; seiten.append((nr, s, zeilen([c for c in s.chars if c['x0'] < mitte and c not in oben], nr), []))
            seiten.append((nr, s, zeilen([{**c, 'x0': c['x0'] - rechte + dok['links'], 'x1': c['x1'] - rechte + dok['links']} for c in s.chars if c['x0'] >= mitte and c not in oben], nr), [])); continue
        tab = [t for t in tabellen(s, nr) if not dok.get('ohne_tabellen')]; fest = [k for k, _ in dok.get('bilder_fest', {}).get(nr, ())]; ohne_rand = [t for k, titel in dok.get('bilder_fest', {}).get(nr, ()) if als_tabelle(titel, dok) for t in randlos(s, k, nr)]
        tab = [t for t in tab if not any(k[0] < (t['kasten'][0] + t['kasten'][2]) / 2 < k[2] and k[1] < (t['kasten'][1] + t['kasten'][3]) / 2 < k[3] for k in fest)]  # steht dort als Bild
        tab += ohne_rand
        drin = lambda c: any(t['kasten'][0] - 1 <= (c['x0'] + c['x1']) / 2 <= t['kasten'][2] + 1 and t['kasten'][1] - 1 <= (c['top'] + c['bottom']) / 2 <= t['kasten'][3] + 1 for t in tab)
        l = zeilen([c for c in s.chars if not drin(c)], nr); bi = bilder(s, l, dok); dabei = [z for b in bi for z in b['zeilen']]
        for b in bi: b['seite'] = nr
        seiten.append((nr, s, [z for z in l if not any(z is y for y in dabei)], tab + bi))
    # Kopf- und Fußzeilen: am Rand der Seite, auf vielen Seiten gleich bis auf die Zahlen
    norm = lambda t: re.sub(r'\d+', '#', re.sub(r'\s+', '', t)); wie = Counter()
    for nr, s, l, _ in seiten:
        h = s.height
        for k in {norm(z.text) for z in l if z.oben < .12 * h or z.unten > .88 * h}: wie[k] += 1
    grenze = max(2, .3 * len(seiten)); r = []
    for nr, s, l, tab in seiten:
        l = list(l); h = s.height  # Das Zeichen einer Fußnote, das für sich steht («1», «*»), gehört vor die Zeile daneben.
        for i in range(len(l) - 2, -1, -1):
            a, b = l[i], l[i + 1]
            if re.fullmatch(r'\d{1,3}|\*+', a.text) and a.g < dok['g'] - 1.5 and b.x0 > a.x1 - 1 and abs(b.unten - a.unten) < 6 and a.unten > .6 * h: b.text = (gestellt(a.text, HOCH, '') if a.text.isdigit() else a.text) + (' ' if b.text[0] != ')' else '') + b.text; b.oben = min(a.oben, b.oben); del l[i]
        for i in range(len(l) - 2, -1, -1):
            if l[i].text in ')⁾' and l[i].g < dok['g'] - 1.5 and re.match(r'\*+ ', l[i + 1].text): l[i + 1].text = re.sub(r'^(\*+) ', r'\1) ', l[i + 1].text); del l[i]
        bleibt = []
        for z in l:
            rand = z.oben < .12 * h or z.unten > .88 * h
            if re.match(r'(§|Art\.) ?\d', z.text) or z.fett and z.g > 11.5 and re.fullmatch(r'Anhang \d+', z.text): bleibt.append(z); continue
            if dok.get('kopf_klein') and z.oben < dok['kopf_bis'] and z.g < 11 and not z.fett: bericht['weg'].append(f'S. {nr}: {z.text}'); continue  # über dem Text steht auf jeder Seite, wo man ist
            if dok.get('kopf_auch') and z.oben < dok['kopf_bis'] and re.match(dok['kopf_auch'], z.text): bericht['weg'].append(f'S. {nr}: {z.text}'); continue
            if dok.get('kopf_bis') and z.oben < dok['kopf_bis'] and (z.g < 9.6 or z.text in ('Teil', 'Anlagen | Teil')) and re.match(r'(Teil|Anhang (?:HE )?\d+)\b|(Anlagen \| Teil|Bezugsquellennachweis)$', z.text) and (len(z.text) < 8 or z.g < 8.6 or not z.fett or z.text == 'Anlagen | Teil'): bericht['weg'].append(f'S. {nr}: {z.text}'); continue
            if rand and (wie[norm(z.text)] >= grenze or re.fullmatch(r'(Seite )?[-–]? ?\d{1,3} ?[-–]?( (von|/) \d+)?', z.text)): bericht['weg'].append(f'S. {nr}: {z.text}'); continue
            bleibt.append(z)
        # Fußnoten: kleine Zeilen am Ende der Seite, die mit einer hochgestellten Zahl beginnen
        haupt = dok['g']; noten = []; i = len(bleibt)
        while i and bleibt[i - 1].g <= haupt - .9 and not (tab and bleibt[i - 1].oben < max(t['kasten'][3] for t in tab)): i -= 1
        bild = [t for t in tab if 'titel' in t]; tab = [t for t in tab if 'titel' not in t]
        for j in range(len(bleibt) - 1, i - 1, -1):  # «1)» klein neben der Zeile, seine Klammer manchmal noch eine Zeile tiefer
            a = bleibt[j]; b = bleibt[j + 1] if j + 1 < len(bleibt) else None; m = re.fullmatch(r'(\d{1,3}|\*+)\)?', a.text)
            if a.text in ')⁾' and a.g < haupt - 1.5:
                if j and re.fullmatch(r'\*+', bleibt[j - 1].text): bleibt[j - 1].text += ')'
                del bleibt[j]
            elif m and b and a.g < haupt - 1.5 and b.x0 > a.x1 and abs(b.unten - a.unten) < 6: b.text = (gestellt(m[1], HOCH, '') if m[1].isdigit() else a.text) + ' ' + b.text; b.oben = min(a.oben, b.oben); del bleibt[j]
        fuss = bleibt[i:]
        note = r'(?:([⁰¹²³⁴-⁹]+[ᵃᵇᶜᵈ]?)[⁾)]?|⟨(\d+)⟩|(\d{1,3})[)]?(?= )|(\*+(?: ?[)⁾])?)|([ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏᴬ])(?= )) ?'
        marke = lambda m: m[1] or gestellt(m[2] or m[3] or '', HOCH, '') or re.sub(r' ?[)⁾]', ')', m[4] or '') or m[5]; zahl = lambda x: int(''.join(ZAHL[c] for c in x)) if x and all(c in ZAHL for c in x) else None

        def beginnt(m, davor):  # «60 Masse-% beträgt» geht nur weiter: Eine Zahl, die nicht hochsteht, muss die nächste sein oder hinter einem Satzende stehen.
            return m and not (m[3] and davor and not dok.get('noten_fest') and zahl(davor[-1][0]) != int(m[3]) - 1 and not re.search(r'[.;:)»“]$', davor[-1][1][-1]))
        oben_ = ' '.join([z.text for z in bleibt[:i]] + [c[0] for t in tab for r_ in t['zeilen'] for c in r_]); steht = lambda n: re.search(r'(?<![⁰¹²³⁴-⁹m])' + gestellt(n, HOCH, '') + r'(?![⁰¹²³⁴-⁹])', oben_)
        while fuss and (not (m := re.match(note, fuss[0].text)) or re.match(r'\d+\)', fuss[0].text) and not steht(m[3])): i += 1; fuss = bleibt[i:]  # «2017)» oder «029» am Zeilenanfang ist keine Fußnote; «2) Schacht …» ohne «²⁾» darüber eine Aufzählung
        for z in fuss:
            m = re.match(note, z.text)
            if beginnt(m, noten): noten.append([marke(m), [z.text[m.end():]]])
            elif noten: noten[-1][1].append(z.text)
        bleibt = bleibt[:i]
        if not fuss:  # so groß wie der Text: «¹⁹ In Deutschland umgesetzt durch …» ganz unten, wenn das Zeichen darüber vorkommt
            i = len(bleibt)
            while i and (m := re.match(r'⟨(\d{1,2})⟩\S', bleibt[i - 1].text)) and steht(m[1]) and bleibt[i - 1].unten > .7 * h: i -= 1
            if 0 < i < len(bleibt) and bleibt[i].oben - max([bleibt[i - 1].unten] + [t['kasten'][3] for t in tab if t['kasten'][3] < bleibt[i].oben]) < 1.2 * bleibt[i].g: i = len(bleibt)  # kein Abstand: Es ist der dritte Satz eines Absatzes, keine dritte Fußnote.
            noten += [[gestellt(m[1], HOCH, ''), [z.text[m.end():]]] for z in bleibt[i:] for m in [re.match(r'⟨(\d+)⟩', z.text)]]; bleibt = bleibt[:i]
        mitten = []; k = 0  # «______», darunter klein «1 In Deutschland umgesetzt durch …»: die Fußnoten einer Anlage, unter der schon die nächste steht
        while k < len(bleibt) - 1:
            n = bleibt[k + 1]; e = k + 1; block = []
            if re.fullmatch(r'[_\s]{6,}', bleibt[k].text) and not n.fett and (n.g <= haupt - .9 or (m := re.match(r'⟨(\d)⟩\S', n.text)) and steht(m[1])):
                while e < len(bleibt) and bleibt[e].g <= n.g + .4 and not bleibt[e].fett and bleibt[e].oben - bleibt[e - 1].unten < 1.6 * n.g:
                    m = re.match(note, bleibt[e].text)
                    if beginnt(m, block): block.append([marke(m), [bleibt[e].text[m.end():]], bleibt[e].unten])
                    elif block: block[-1][1].append(bleibt[e].text)
                    else: break
                    e += 1
            if block: mitten += block; del bleibt[k:e]
            else: k += 1
        bleibt = [z for z in bleibt if dok.get('mager') or not re.fullmatch(r'[_\s]{6,}', z.text)]
        elemente = [('z', z.unten, z) for z in bleibt] + [('t', t['kasten'][1], t) for t in tab] + [('b', b['kasten'][1], b) for b in bild] + [('f', y, [nr, m, verbinde(t)]) for m, t, y in mitten]; elemente.sort(key=lambda e: e[1]); dok.setdefault('mitten', []).extend(x for a, _, x in elemente if a == 'f')
        r += [(a, x) for a, _, x in elemente]; r += [('f', [nr, m, re.sub(r' +Seite \d+ von \d+$', '', verbinde(t))]) for m, t in noten] + ([('f', [nr, *dok['fuss'][nr]])] if nr in dok.get('fuss', {}) else [])
    # Eine Tabelle, die auf der nächsten Seite weitergeht, ist eine.
    aus = []; je = {}
    for a, x in r if dok.get('noten_je_seite') else ():
        if a == 'f': je.setdefault(x[0], []).append(x)
    for a, x in r:
        vor = next((y for y in reversed(aus) if y[0] != 'f'), None)
        if a == 't' and vor and vor[0] == 't':
            if je and mehrdeutig(je.get(vor[1].get('bis', vor[1]['seite']), []) + je.get(x['seite'], [])): seitenweise(vor[1], x)
            elif weiter(vor[1], x): continue
        aus.append((a, x))
    return aus


# ---------- Überschriften ----------
GLIEDERUNG = re.compile(r'^(?:(?:Erst|Zweit|Dritt|Viert|Fünft|Sechst|Siebt|Siebent|Acht|Neunt|Zehnt)er (?:Teil|Abschnitt)|(?:Teil|Abschnitt|Kapitel) (?:[IVX]+|\d+))\b')


def paragrafen(l, dok, bericht):
    """§§ und Anlagen. Vor dem ersten Paragrafen des Textes steht oft ein Inhaltsverzeichnis mit denselben Zeilen."""
    e = dok.get('einheit', '§'); nach = dok.get('zusatz', '')  # «§ 3a EU» in den Abschnitten 2 und 3 der VOB/A
    if dok.get('zwischen'):
        ab, ende_ = dok['zwischen']; i = max((k for k, (a, z) in enumerate(l) if a == 'z' and re.match(ab, z.text)), default=-1) if ab else -1; j = next((k for k in range(max(i + 1, dok.get('fruehestens', 0)), len(l)) if ende_ and l[k][0] == 'z' and re.match(ende_, l[k][1].text)), len(l)); l = l[i + 1:j]
    kopf = re.compile('^' + re.escape(e) + r' ?(\d+ ?[a-z]?)' + (' ' + nach if nach else '') + r'(?:\s+(.*))?$'); an = re.compile(r'^(Anlage|Anhang)(?: ([\dIVX]+[a-z]?))?\b\s*(.*)$')
    kand = []
    for i, (a, z) in enumerate(l):
        if a != 'z': continue
        if z.fett and z.text in dok.get('ohne_zeichen', ()): kand.append((i, z.text, '')); continue  # Druckfehler der Quelle: die Nummer steht ohne «§» da
        m = kopf.match(z.text)
        if m and not re.match(r'(Abs\.|Satz|Nr\.|bis|und|des|der|,|\()', m[2] or '') and (z.fett or not m[2] or dok.get('mager')) and not (dok.get('allein') and (m[2] or not mittig(z, dok))): kand.append((i, m[1].replace(' ', ''), m[2] or ''))
    wert = lambda n: int(re.match(r'\d+', n)[0]) * 100 + (ord(n[-1]) - 96 if n[-1].isalpha() else 0)
    # Das letzte «§ 1» beginnt den Text; davor steht das Inhaltsverzeichnis.
    start = [k for k, x in enumerate(kand) if x[1] == dok.get('erster', '1')]
    if not start: raise SystemExit(f'kein {e} 1 gefunden')
    lang = {}  # ohne Fettdruck sagt nur das Inhaltsverzeichnis, wie weit eine Überschrift reicht
    if dok.get('mager') and len(start) > 1:
        for k, x in enumerate(kand[start[0]:start[-1]]):
            s = [l[x[0]][1].text]; w = x[0] + 1
            while w < len(l) and l[w][0] == 'z' and not kopf.match(l[w][1].text) and l[w][1].x0 > l[x[0]][1].x0 + 10 and len(s) < 4: s.append(l[w][1].text); w += 1
            lang[x[1]] = re.sub(r'\W', '', verbinde(s)).lower()
    kette = []; letzter = -1
    for x in kand[start[-1]:]:
        if wert(x[1]) > letzter and wert(x[1]) - letzter < 900: kette.append(x); letzter = wert(x[1])
        else: bericht['hinweis'].append(f'Überschrift übergangen: § {x[1]} {x[2]}')
    ende = len(l); anlagen = []
    for i in range(kette[-1][0] + 1, len(l)):
        a, z = l[i]
        if a == 'z' and (z.fett or dok.get('anlage_mager')) and an.match(z.text) and len(z.text) < 90 and not re.search(r'[.;]$', z.text): anlagen.append(i)
    teile = []; pfad = []
    grenzen = [x[0] for x in kette] + anlagen + [len(l)]
    for k, i in enumerate(grenzen[:-1]):
        z = l[i][1]; bis = grenzen[k + 1]; j = i + 1; titel = []
        # Überschriften der Teile stehen vor dem Paragrafen, also am Ende des vorigen Stücks
        vor = i - 1; oben = []
        while vor >= 0 and l[vor][0] == 'z' and (k == 0 or vor > grenzen[k - 1]) and (l[vor][1].fett or GLIEDERUNG.match(l[vor][1].text) or dok.get('mitte') and mittig(l[vor][1], dok)): oben.insert(0, l[vor][1].text); vor -= 1
        neu = []
        for t in oben:
            if GLIEDERUNG.match(t): neu.append(t)
            elif neu: neu[-1] += ' ' + t
        if neu: pfad = stufen(pfad, neu)
        if k < len(kette):
            nr = e + ' ' + kette[k][1] + (' ' + nach if nach else ''); schl = kette[k][1] + ('-' + nach.lower() if nach else ''); erste = kette[k][2]
            if erste: titel.append(erste)
        else:
            m = an.match(z.text); nr = m[1] + (' ' + m[2] if m[2] else '') + (' ' + nach if nach else ''); schl = m[1].lower() + ('-' + m[2].lower() if m[2] else '') + ('-' + nach.lower() if nach else ''); erste = m[3]
            if erste: titel.append(erste)
        voll = lang.get(kette[k][1], '') if k < len(kette) else ''
        while voll and j < bis and l[j][0] == 'z' and voll.startswith(re.sub(r'\W', '', verbinde([z.text] + [l[q][1].text for q in range(i + 1, j + 1)])).lower()): titel.append(l[j][1].text); j += 1
        if not titel and j < bis and l[j][0] == 'z' and l[j][1].seite == z.seite + 1 and l[j][1].fett: titel.append(l[j][1].text); j += 1  # die Überschrift steht erst auf der nächsten Seite
        while j < bis and l[j][0] == 'z' and l[j][1].seite == z.seite and (l[j][1].fett or not titel and dok.get('mitte')) and not re.match(r'^(\(\d+[a-z]?\)|⟨1⟩|\d+\. )', l[j][1].text) and l[j][1].oben - l[j - 1][1].unten < 2.2 * z.g: titel.append(l[j][1].text); j += 1
        # Die Überschriften vor dem nächsten Paragrafen («Zweiter Teil», «Das Grundstück …») gehören nicht zu diesem.
        ende = bis
        while ende > j and bis < len(l) and l[ende - 1][0] == 'z' and ((l[ende - 1][1].fett or GLIEDERUNG.match(l[ende - 1][1].text)) and any(GLIEDERUNG.match(x[1].text) for x in l[ende - 1:bis] if x[0] == 'z') or l[ende - 1][1].fett and ueber(l, ende - 1, bis)): ende -= 1
        teile.append({'schluessel': schl, 'nr': nr, 'titel': verbinde(titel), 'gliederung': ([dok['wurzel']] if dok.get('wurzel') else []) + (list(pfad) if k < len(kette) else []), 'zeilen': l[j:ende]})
    bericht['vorspann'] = [x[1].text for x in l[:grenzen[0]] if x[0] == 'z']
    return teile


def ueber(l, i, bis):
    """Gehört die fette Zeile i zu einer Überschrift, die vor dem nächsten Paragrafen steht?"""
    k = i
    while k >= 0 and l[k][0] == 'z' and l[k][1].fett:
        if GLIEDERUNG.match(l[k][1].text): return True
        k -= 1
    return False


def mittig(z, dok): return abs((z.x0 + z.x1) / 2 - dok['mitte']) < 12 and z.x0 > dok['links'] + 40


def stufen(pfad, neu):
    rang = lambda t: 1 if re.match(r'(\w+er Teil|Teil)', t) else 2
    for t in neu:
        pfad = [p for p in pfad if rang(p) < rang(t)] + [t]
    return pfad


def nummern_alle(l, dok, bericht):
    """Hinter der Richtlinie zählt ein Anhang oft neu («Schematische Darstellungen 1.1», «A 1.2»): jedes Stück für sich."""
    stuecke = [(l, dok)]
    for s in dok.get('dann', ()):
        letztes, d = stuecke[-1]; i = max(k for k, (a, z) in enumerate(letztes) if a == 'z' and re.match(s['ab'], z.text) and (z.fett or s.get('mager')))
        stuecke[-1] = (letztes[:i], d); stuecke.append((letztes[i + (0 if s.get('vor') else 1):], {**dok, **s}))
    teile = []
    for x, d in stuecke: teile += nummern(x, d, bericht)
    return teile


def nummern(l, dok, bericht):
    """Richtlinien: «2.1 Unterrichtsräume». Was das Inhaltsverzeichnis nennt, ist eine Überschrift; ohne Verzeichnis zählen fette Zeilen."""
    vor = dok.get('vor', ''); name = dok.get('name_nr', vor); wurzel = [dok['wurzel']] if dok.get('wurzel') else []
    kopf = re.compile('^' + re.escape(vor) + r'(\d{1,2}(?:\.\d{1,2}){0,3})\.? +(\S.*)$'); wert = lambda n: [int(x) for x in n.split('.')]
    rein = lambda t: re.sub(r'[^a-zäöüß0-9]', '', re.sub(r'[.… ]*\d*$', '', re.sub(r'⟨\d+⟩', '', t)).lower())
    kand = [(i, m[1], m[2], z) for i, (a, z) in enumerate(l) if a == 'z' and (m := kopf.match(z.text))]
    start = [k for k, x in enumerate(kand) if x[1] == '1' and (x[3].fett or dok.get('mager'))]
    if not start: raise SystemExit('keine Nr. 1 gefunden')
    # Im Inhaltsverzeichnis folgt auf die 1 gleich die 2; im Text folgt der Text.
    def imtext(k):
        n = kand[k][0] + 1
        while n < len(l) and l[n][0] == 'f': n += 1
        return n < len(l) and (l[n][0] != 'z' or not kopf.match(l[n][1].text))
    ab = start[dok['start'] - 1] if dok.get('start') else next((k for k in start if imtext(k)), start[-1])
    verz = {}
    for k, (i, n, t, z) in enumerate(kand[:ab]):
        # Ein langer Titel geht im Verzeichnis über zwei Zeilen.
        weiter_ = [l[j][1].text for j in range(i + 1, min(i + 4, kand[k + 1][0])) if l[j][0] == 'z' and l[j][1].seite == z.seite and l[j][1].x0 > z.x0 + 8] if k + 1 < ab and kand[k + 1][0] - i < 5 else []
        verz.setdefault(n, rein(re.sub(r'[.… ]{4,}\d*$', '', verbinde([re.sub(r'[.… ]{4,}\d*$', '', x) for x in [t] + weiter_]))))
    if dok.get('ohne_verzeichnis'): verz = {}  # zwei Spalten nebeneinander: Es liest sich nicht
    kette = []; letzter = [0]
    for i, n, t, z in kand[ab:]:
        w = wert(n); folgt = w > letzter and (len(w) > len(letzter) and w[:len(letzter)] == letzter and w[len(letzter)] == 1 or w[:-1] == letzter[:len(w) - 1] and len(w) <= len(letzter) and 0 < w[-1] - letzter[len(w) - 1] <= 2 or z.fett and w == [letzter[0] + 1, 1])
        gemeint = z.fett or n in verz and (rein(t).startswith(verz[n][:18]) or verz[n].startswith(rein(t)[:18])) or dok.get('mager') and n.count('.') <= dok.get('kopf_tiefe', 9) and len(t) < 110 and not re.search(r'[.;:,]$', t)
        if folgt and gemeint and not (verz and n not in verz and not z.fett): kette.append((i, n, t, z)); letzter = w
        elif gemeint and z.fett: bericht['hinweis'].append(f'Nummer übergangen: {n} {t[:60]}')
    an = re.compile(r'^(Anlage|Anhang)(?: ([\dIVX]+[a-z]?))?\s*[:.]?\s*(.*)$'); anlagen = [i for i in range(kette[-1][0] + 1, len(l)) if l[i][0] == 'z' and an.match(l[i][1].text) and (l[i][1].fett or dok.get('anlage_mager')) and len(l[i][1].text) < 120]
    grenzen = [x[0] for x in kette] + anlagen + [len(l)]; namen = {}; teile = []
    for k, i in enumerate(grenzen[:-1]):
        z = l[i][1]; j = i + 1; bis = grenzen[k + 1]
        if k < len(kette):
            n = kette[k][1]; titel = [kette[k][2]]
            # Die Überschrift geht weiter, solange die Zeilen fett sind; ohne Fettdruck sagt es das Verzeichnis.
            while j < bis and l[j][0] == 'z' and l[j][1].seite == z.seite and l[j][1].oben - l[j - 1][1].unten < 1.1 * z.g and (z.fett and l[j][1].fett or not z.fett and n in verz and len(rein(verbinde(titel))) < len(verz[n]) - 2 and verz[n].startswith(rein(verbinde(titel + [l[j][1].text]))[:len(verz[n])])): titel.append(l[j][1].text); j += 1
            t = verbinde(titel); namen[n] = name + n + ' · ' + t; oben = wurzel + [namen['.'.join(n.split('.')[:q])] for q in range(1, n.count('.') + 1) if '.'.join(n.split('.')[:q]) in namen]
            teile.append({'schluessel': re.sub(r'[^a-z0-9]+', '-', (name + n).lower()).strip('-'), 'nr': name + n, 'zahl': n, 'titel': t, 'gliederung': oben, 'zeilen': l[j:bis], 'stufe': n.count('.')})
        else:
            m = an.match(z.text); titel = [m[3]] if m[3] else []
            while j < bis and l[j][0] == 'z' and l[j][1].fett and l[j][1].seite == z.seite and len(titel) < 5: titel.append(l[j][1].text); j += 1
            teile.append({'schluessel': m[1].lower() + ('-' + m[2].lower() if m[2] else ''), 'nr': m[1] + (' ' + m[2] if m[2] else ''), 'titel': verbinde(titel), 'gliederung': [], 'zeilen': l[j:bis], 'stufe': 0})
    # Was vor der ersten Nummer steht und mehr ist als Titel und Verzeichnis, ist ein Stück für sich.
    if dok.get('vorspann_ab') and (i := next((i for i, x in enumerate(l[:grenzen[0]]) if x[0] == 'z' and re.match(dok['vorspann_ab'], x[1].text)), None)) is not None:
        j = next((j for j in range(i + 1, grenzen[0]) if l[j][0] == 'z' and re.match(r'Inhalts?(?:übersicht|verzeichnis)?:?$', l[j][1].text)), grenzen[0])
        n = dok.get('vorspann', 'Vorbemerkung'); teile.insert(0, {'schluessel': n.lower().replace('ä', 'ae').replace('ü', 'ue'), 'nr': n, 'titel': '', 'gliederung': [], 'zeilen': l[i if dok.get('vorspann_mit') else i + 1:j], 'stufe': 0})
    bericht['vorspann'] = [x[1].text for x in l[:grenzen[0]] if x[0] == 'z']
    return teile


def erlass_ni(datei):
    """Der Runderlass vor den beiden Anlagen: Nummern 1 bis 5; in Nummer 1.2 steht, welcher Paragraf des Landes an die Stelle der Musterbauordnung tritt."""
    with pdfplumber.open(datei) as pdf: z = [x.text for nr in (1, 2) for x in zeilen(pdf.pages[nr - 1].chars, nr) if not re.match(r'Nds\. MBl\. 2025|Herausgeber', x.text)]
    i = next(i for i, x in enumerate(z) if x.startswith('1. Gemäß § 83 Abs. 5')); nummern = [[re.match(r'(\d(?:\.\d)?)\.? ', z[i])[1], [z[i].split(' ', 1)[1]]]]; folge_nr = ['1.1', '1.2', '1.3', '1.4', '2', '3', '4', '5']; tafel = []
    for x in z[i + 1:]:
        if folge_nr and re.match(re.escape(folge_nr[0]) + r'\.? +[A-ZÄÖÜ]', x): nummern.append([folge_nr.pop(0), [x.split(' ', 1)[1].strip()]]); continue
        if nummern[-1][0] == '1.2' and (m := re.match(r'(§.*?|MBO) +(§§? .*|NBauO, DVO-NBauO)$', x)) and (tafel or m[1] == 'MBO'): tafel.append([re.sub(r'§(?=\d)', '§ ', m[1]), m[2]]); continue
        nummern[-1][1].append(x)
    if folge_nr or len(tafel) != 19: raise SystemExit(f'Runderlass Niedersachsen: es fehlt {folge_nr}, Tafel {len(tafel)}')
    aus = []
    for nr, l in nummern: aus.append({'schluessel': nr.replace('.', '-'), 'nr': nr, 'titel': '', 'gliederung': [], 'inhalt': [['a', '', [['p', verbinde(l)]] + ([['t', [[[c, 1, 1] for c in tafel[0]]], [[[c, 1, 1] for c in r] for r in tafel[1:]]]] if nr == '1.2' else [])]]})
    return aus


def erlass_sh(datei):
    """Der Erlass aus dem Amtsblatt (eigene Datei daneben): Nummern 1 bis 9, darunter ab wann und für welche laufenden Verfahren die Ausgabe gilt."""
    with pdfplumber.open(re.sub(r'\.pdf$', '-erlass.pdf', datei)) as pdf: z = [x.text for nr, s in enumerate(pdf.pages, 1) for x in zeilen(s.chars, nr) if not re.match(r'\d$|Amtsblatt für Schleswig-Holstein|Nummer 2025/206$|vom 5\. Juni 2025$', x.text)]
    i = next(i for i, x in enumerate(z) if x.startswith('1. Auf Grund des § 85a')); j = next(j for j, x in enumerate(z) if re.match(r'\*+\)? ?Gl\.', x)); nummern = []
    for x in z[i:j]:
        if re.match(str(len(nummern) + 1) + r'\. +[A-ZÄÖÜ]', x): nummern.append([x.split(' ', 1)[1].strip()])
        else: nummern[-1].append(x)
    if len(nummern) != 9: raise SystemExit(f'Erlass Schleswig-Holstein: {len(nummern)} Nummern')
    # Der Hinweis «*) Gl.Nr. 2130.126» nennt nur die Ordnungsnummer der alten Liste.
    return [{'schluessel': str(n), 'nr': str(n), 'titel': '', 'gliederung': ['Erlass vom 5. Mai 2025'], 'inhalt': [['a', '', [['p', re.sub(r' \*\)', '', verbinde(l))]]]]} for n, l in enumerate(nummern, 1)]


def erlass(nr, ab, bis, titel):
    """Der Erlass vor der Liste, auf ihrer ersten oder zweiten Seite: worauf sie beruht und ab wann sie gilt"""
    def lese(datei):
        with pdfplumber.open(datei, pages=[nr]) as pdf: z = zeilen(pdf.pages[0].chars, nr)
        i = next(i for i, x in enumerate(z) if re.match(ab, x.text)); j = next((j for j, x in enumerate(z) if j > i and re.match(bis, x.text)), len(z)); l = [[z[i]]]
        for vor, x in zip(z[i:j], z[i + 1:j]):
            if x.oben - vor.unten > .55 * x.g and re.search(r'[.:]$', vor.text): l.append([x])
            else: l[-1].append(x)
        return [{'schluessel': 'erlass', 'nr': 'Erlass', 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', [['p', verbinde([x.text for x in y])] for y in l]]]}]
    return lese


def magere_titel(l, dok):
    """Niedersachsen setzt nur die Teile und ihre Kapitel fett. Mager stehen «A 1.1 Allgemeines», die Reihen «A 1.2.1 …» über die ganze Tabelle und rechts am Rand «Anlage A 1.2.1/1»."""
    # Unter einem Strich stehen die Fußnoten einer Anlage, mitten auf der Seite.
    i = 0
    while i < len(l):
        if l[i][0] == 'z' and re.fullmatch(r'[_\s]{6,}', l[i][1].text):
            del l[i]
            while i < len(l) and l[i][0] == 'z' and (l[i][1].g < dok['g'] - .4 or re.match(r'\d{1,2}\)|[¹²³⁴-⁹]+⁾', l[i][1].text)):
                z = l[i][1]; m = re.match(r'(?:(\d{1,2})\)|([⁰¹²³⁴-⁹]+)⁾) ?', z.text)
                if m: l[i] = ('f', [z.seite, m[2] or gestellt(m[1], HOCH, ''), z.text[m.end():]]); i += 1
                elif i and l[i - 1][0] == 'f': l[i - 1][1][2] = verbinde([l[i - 1][1][2], z.text]); del l[i]
                else: break
            continue
        i += 1
    vor = None; kopf = False
    for x, z in l:
        if x == 'z':
            abstand = z.oben - vor.unten if vor is not None and vor.seite == z.seite else 99
            if z.fett and z.kursiv and not re.match(r'(Zu |Zur |Anlage [A-D] )', z.text) or z.fett and re.match(r'[A-D] ?\d+(?:\.\d+)+ [a-zäöü(]', z.text): z.fett = False  # so stehen dort die Änderungen, keine Überschriften
            if kopf and abstand < dok['zeile'] + 1.5 and z.x0 > kopf + 10: z.fett = True; z.x0 = kopf; vor = z; continue
            kopf = False
            if re.match(r'[A-D] ?\d+(?:\.\d+)+ [A-ZÄÖÜ]', z.text) and z.x0 < dok['links'] + 6 and abstand > dok['zeile'] + 2: z.fett = True; kopf = z.x0
            if re.fullmatch(r'Anlage [A-D] ?\d[\d.]*/\d+', z.text) and z.x0 > dok['mitte']: z.fett = True
            vor = z
        elif x == 't':
            for i, r in enumerate(z['zeilen']):
                if r and r[0][1] >= z['spalten'] - 1 and re.match(r'[A-D] ?\d+(?:\.\d+)+ [A-ZÄÖÜ]', r[0][0]): z['fett'][i] = True
            vor = None


MODELL = {}


def ueberschrift(nr, text):
    """Manche Länder setzen eine Überschrift mager oder den ersten Satz des Abschnitts in dieselbe Zelle. Heißt der Abschnitt im Muster so? → wo in «text» die Überschrift endet, sonst 0"""
    if not MODELL: MODELL.update({t['nr'][4:]: t['titel'] for t in json.load(open(os.path.join(HIER, '..', '..', 'vorschriften-texte', 'bund-mvvtb.json'), encoding='utf-8'))['teile'] if re.match(r'Nr\. [A-D] ', t['nr'])})
    if nr not in MODELL: return 0
    kern = re.split(r' (?:gem\.|gemäß|nach) §| \[', MODELL[nr])[0]; soll = buchstaben(kern); n = ende = 0
    while n < len(soll) and ende < len(text):
        k = buchstaben(text[ende]); ende += 1
        if not k: continue
        if soll[n:n + len(k)] != k: return 0
        n += len(k)
    if n < len(soll): return 0
    if kern != re.sub(r' \[.*', '', MODELL[nr]): return len(text.split('\n')[0])  # «gem. § 86a Abs. 2 BauO Bln» gehört noch dazu
    return ende + len(re.match(r'[⁰¹²³⁴-⁹,]*', text[ende:])[0])


def baubestimmungen(l, dok, bericht):
    """Die Technischen Baubestimmungen: Teile A bis D mit Tabellen, dahinter ihre Anlagen, am Schluss die Anhänge."""
    kap = re.compile(r'^([A-D]) ?(\d+(?:\.\d+)*)\.? +(\S.*)$'); anlage = re.compile(r'^Anlage ([A-D]) ?(\d[\d.]*/(?:BW ?)?\d+(?: ?Bay)?|(?<=C )(?:2\.\d+\.\d+|[34]\.\d+(?:\.\d+)?))\b[: ]*(.*)$'); anhang = re.compile(r'^Anhang ((?:HE )?\d+)$'); innen = re.compile(r'^(\d{1,2}(?:\.\d{1,2}){0,3})\.? +(\S.*)$'); innenanlage = re.compile(r'^Anlage (\d+)\b[: ]*(.*)$', re.I)
    teile = []; name = {}; buch = {}; akt = None; art = ''; an = None; i = 0; letzte = ''; inhalt = False; stufe_ = {}
    schl = lambda t: re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', t.lower())).strip('-')
    if dok.get('mager'): magere_titel(l, dok)
    for x, z in l:
        if x == 'z' and (z.seite == dok.get('fett_auch', (0, ''))[0] and re.match(dok['fett_auch'][1], z.text) or re.fullmatch(dok.get('fett_zeilen', r'(?!)'), z.text)): z.fett = True  # eine Überschrift, die mager gesetzt ist

    def neu(nr, titel, glied, ab=None):
        nonlocal akt
        s0 = schl(nr); n = 2
        while any(t['schluessel'] == s0 for t in teile): s0 = f'{schl(nr)}-{n}'; n += 1
        akt = {'schluessel': s0, 'nr': nr, 'titel': titel, 'gliederung': glied, 'zeilen': [], 'stufe': 0}; teile.append(akt); return akt

    def oben(b, n): return [name[b + ' ' + '.'.join(n.split('.')[:q])] for q in range(1, n.count('.') + 1) if b + ' ' + '.'.join(n.split('.')[:q]) in name]

    def fortsetzung(j, z, weite=1.4):
        r = []
        while j < len(l) and l[j][0] == 'z' and l[j][1].fett and l[j][1].seite == z.seite and abs(l[j][1].g - z.g) < .6 and l[j][1].oben - l[j - 1][1].unten < weite * z.g and not kap.match(l[j][1].text) and not anlage.match(l[j][1].text) and not innen.match(l[j][1].text) and not re.match(r'(Tabelle|Bild|Abbildung) ', l[j][1].text): r.append(l[j][1].text); j += 1
        return r, j
    while i < len(l):
        a, z = l[i]
        if a == 'z' and z.fett and z.text == 'Bezugsquellennachweis' and dok.get('zweispaltig'): neu(z.text, '', []); art = 'teil'; i += 1; continue  # hinter den Anhängen, ein Teil für sich
        # Berlin hat drei eigene Anhänge, «Anhang A» bis «Anhang C»: klein und fett, auf jeder Seite wieder.
        if a == 'z' and z.fett and dok.get('anhang_abc') and (m := re.match(r'Anhang ([A-C])$', z.text)):
            if art == 'anhang' and an == m[1]: bericht['weg'].append(f'S. {z.seite}: {z.text}'); i += 1; continue
            titel, j = [], i + 1
            while j < len(l) and l[j][0] == 'z' and l[j][1].fett and l[j][1].seite == z.seite and not innen.match(l[j][1].text) and not l[j][1].text.endswith(':'): titel.append(l[j][1].text); j += 1
            art = 'anhang'; an = m[1]; letzte = ''; name['Anhang ' + an] = 'Anhang ' + an + ' · ' + verbinde(titel); neu('Anhang ' + an, verbinde(titel), []); inhalt = False; i = j; continue
        # In Hessen steht «Anhang 1» klein über seinem großen Titel.
        gross = lambda k: k < len(l) and l[k][0] == 'z' and l[k][1].fett and l[k][1].g > 11.5 and l[k][1].seite == z.seite
        if a == 'z' and z.fett and (z.g > 11.5 or anhang.match(z.text) and (gross(i + 1) or 'HE' in z.text)) and not (art == 'teil' and kap.match(z.text)):
            m = anhang.match(z.text); titel, j = [], i + 1
            while m and 'HE' in m[1] and j < len(l) and l[j][0] == 'z' and l[j][1].seite == z.seite and re.match(r'Fachkommission Bauaufsicht|\*$', l[j][1].text): bericht['weg'].append(f'S. {z.seite}: {l[j][1].text}'); j += 1
            while j < len(l) and l[j][0] == 'z' and l[j][1].g > 11.5 and l[j][1].seite == z.seite: titel.append(l[j][1].text); j += 1
            if m:
                art = 'anhang'; an = m[1]; letzte = ''; stufe_ = {}; name['Anhang ' + an] = 'Anhang ' + an + ' · ' + verbinde(titel); neu('Anhang ' + an, verbinde(titel), []); inhalt = False
                while j < len(l) and l[j][0] == 'z' and re.match(r'(Stand|Fassung):', l[j][1].text): akt['titel'] += ' (' + l[j][1].text + ')'; j += 1
            elif art != 'anhang':
                dok.setdefault('buchtitel', []).append(verbinde([z.text] + titel)); buch['neu'] = verbinde([z.text] + titel)
                if re.match(r'(?:[A-D] ?-? ?)?(?:Technische Baubestimmungen(?:, die| für) |Bauprodukte, die keines)', buch['neu']):  # Auf der Titelseite eines Teils steht nur, welche Abschnitte er hat und wovon er handelt.
                    q = j
                    while q < len(l) and l[q][0] == 'z' and not (l[q][1].fett and (l[q][1].g > 11.5 or kap.match(l[q][1].text))): q += 1
                    if q > j and re.match(r'[A-D] ?\d+ ' if dok['buchtitel'].count(buch['neu']) == 1 else r'Voraussetzungen zur Abgabe', l[j][1].text): bericht['weg'] += [f'S. {y.seite}: {y.text}' for _, y in l[j:q]]; j = q  # In Berlin steht derselbe Titel über jeder Seite: Darunter geht der Text weiter.
            i = j; continue
        if a == 'z' and art == 'anhang' and an.startswith('HE') and (k := hessische_richtlinie(l, i, z)):
            was, nr, titel, j = k
            if was == 'inhalt':
                for x, y in l[i:j]:
                    if x == 'f': akt['zeilen'].append((x, y))
                    else: bericht['weg'].append(f"S. {y.seite if x == 'z' else y['seite']}: {y.text if x == 'z' else 'Tabelle'}")
            elif was in ('Teil', 'Abschnitt'): stufe_.update({'Teil': f'Teil {nr} · {titel}', 'Abschnitt': ''} if was == 'Teil' else {'Abschnitt': f'Abschnitt {nr} · {titel}'})
            else:
                kopf_ = [name['Anhang ' + an]]
                if was == 'A': name[f'Anhang {an}, A {nr}'] = f'A {nr} · {titel}'; kopf_ += [name[f'Anhang {an}, A ' + nr.split('.')[0]]] if '.' in nr and f'Anhang {an}, A ' + nr.split('.')[0] in name else []
                if was == '§': kopf_ += [x for x in (stufe_.get('Teil'), stufe_.get('Abschnitt')) if x]
                letzte = ''; neu(f'Anhang {an}, {was} {nr}', titel, kopf_)
            i = j; continue
        if a == 'z' and art == 'anhang' and (z.fett or z.text == 'INHALT') and re.match(r'^(INHALT|Inhalt)(sverzeichnis)?$', z.text): inhalt = z.seite; i += 1; continue
        if inhalt and a == 'z' and z.seite == inhalt and not (z.fett and innen.match(z.text) and z.text != z.text.upper()): bericht['weg'].append(f'S. {z.seite}: {z.text}'); i += 1; continue
        if inhalt and a == 'f' and z[0] == inhalt and z[2] == z[2].upper(): bericht['weg'].append(f'S. {z[0]}: {z[1]} {z[2]}'); i += 1; continue  # klein am Ende der Seite, aber keine Fußnoten
        if a == 'z' and z.fett and art != 'anhang' and (m := kap.match(z.text)):
            b, n = m[1], m[2]; r, j = fortsetzung(i + 1, z)
            if 'neu' in buch: buch[b] = 'Teil ' + b + ' · ' + buch.pop('neu')
            titel = verbinde([m[3]] + r); name[b + ' ' + n] = b + ' ' + n + ' · ' + titel; neu(b + ' ' + n, titel, ([buch[b]] if b in buch else []) + oben(b, n)); art = 'teil'; i = j; continue
        if a == 'z' and not z.fett and art and art != 'anhang' and dok['name'] != 'bund-mvvtb' and (m := kap.match(z.text)) and not any(t['nr'] == m[1] + ' ' + m[2] for t in teile):  # mager gesetzt, heißt aber wie im Muster
            b, n = m[1], m[2]; r, j = [m[3]], i + 1
            while j < len(l) and l[j][0] == 'z' and l[j][1].seite == z.seite and l[j][1].oben - l[j - 1][1].unten < .8 * z.g and not kap.match(l[j][1].text): r.append(l[j][1].text); j += 1
            if ueberschrift(b + ' ' + n, verbinde(r)) == len(verbinde(r)):
                titel = verbinde(r); name[b + ' ' + n] = b + ' ' + n + ' · ' + titel; neu(b + ' ' + n, titel, ([buch[b]] if b in buch else []) + oben(b, n)); art = 'teil'; i = j; continue
        if a == 'z' and z.fett and art != 'anhang' and (m := anlage.match(z.text)):
            r, j = fortsetzung(i + 1, z, 3.2); b, n = m[1], m[2].replace(' ', ''); titel = verbinde(([m[3]] if m[3] and not re.fullmatch(r'\*+\)', m[3]) else []) + r)
            neu('Anlage ' + b + ' ' + n, titel, ([buch[b]] if b in buch else []) + oben(b, n.split('/')[0] if '/' in n else n.rpartition('.')[0])[:2] + ['Anlagen']); i = j; continue
        if a == 'z' and art == 'anhang' and z.fett and (m := innen.match(z.text)) and m[1].count('.') <= dok.get('tiefe_anhang', 1) and folgt_nummer(letzte, m[1]):
            r, j = fortsetzung(i + 1, z); letzte = m[1]; titel = verbinde([m[2]] + r); name[f'Anhang {an}, {m[1]}'] = m[1] + ' · ' + titel
            glied = [name['Anhang ' + an]] + ([name[f"Anhang {an}, {m[1].split('.')[0]}"]] if '.' in m[1] and f"Anhang {an}, {m[1].split('.')[0]}" in name else []); neu(f'Anhang {an}, {m[1]}', titel, glied); i = j; continue
        if a == 'z' and art == 'anhang' and z.fett and (m := innenanlage.match(z.text)):
            r, j = fortsetzung(i + 1, z, 3.2); letzte = ''; neu(f'Anhang {an}, Anlage {m[1]}', verbinde(([m[2]] if m[2] else []) + r), [name['Anhang ' + an]]); i = j; continue
        if a == 'z' and not z.fett and art == 'teil' and z.oben < 60 and z.text in ('Inkrafttreten, Außerkrafttreten', 'Bezugsquellennachweis'): bericht['weg'].append(f'S. {z.seite}: {z.text}'); i += 1; continue  # Kopfzeile der letzten Seite
        if a == 'z' and z.fett and art != 'anhang' and (m := re.match(r'^([EF])\s+(Bezugsquellennachweis|Inkrafttreten, Außerkrafttreten)$', z.text)): neu('Teil ' + m[1], m[2], []); art = 'teil'; i += 1; continue
        if a == 't' and art == 'teil':
            # Eine Tabelle der Teile A bis D: Jede fette Zeile mit Nummer beginnt einen eigenen Abschnitt.
            k = 0 if dok.get('ohne_kopf') and re.match(r'[A-D] ?\d+(?:\.\d+)+\s', z['zeilen'][0][0][0]) else kopfzeilen(z); kopf = z['zeilen'][:k]; stueck = None; hier = []
            for r, f, seite in zip(z['zeilen'][k:], z['fett'][k:], z['seiten'][k:]):
                ganz = r[0][0] if r and r[0][1] >= z['spalten'] - 1 else r[0][0] + ' ' + r[1][0] if len(r) > 1 and r[1][1] >= 2 else ''; m = re.match(r'^([A-D]) ?(\d+(?:\.\d+)*)\s+(\S[\s\S]*)$', ganz)
                satz = m and re.search(r'\n(?=[^\n]*(?:\n[^\n]*)?\bmüssen\b)' if dok.get('mager') else dok.get('satz_darunter', r'(?!)'), m[3])
                nr = m and m[1] + ' ' + m[2]; wie = 0 if not m or f or satz or dok['name'] == 'bund-mvvtb' or any(t['nr'] == nr for t in teile) else ueberschrift(nr, m[3])
                if m and (f and not (re.search(r'\bgestrichen\b', m[3]) and not ueberschrift(nr, m[3])) or satz and not dok.get('mager') or wie):
                    ende, ab = (satz.start(), satz.end()) if satz else (wie, wie) if wie else (len(m[3]), len(m[3])); titel = m[3][:ende].strip().replace('\n', ' '); name[nr] = nr + ' · ' + titel; neu(nr, titel, ([buch[m[1]]] if m[1] in buch else []) + oben(m[1], m[2])); stueck = None
                    if m[3][ab:].strip(): akt['vorsatz'] = verbinde(m[3][ab:].strip().split('\n'))
                    continue
                if stueck is None: stueck = {**z, 'seite': seite, 'zeilen': list(kopf), 'fett': [True] * k, 'seiten': [seite] * k, 'kopf': k}; akt['zeilen'].append(('t', stueck)); hier.append((akt, stueck))
                stueck['zeilen'].append(r); stueck['fett'].append(f); stueck['seiten'].append(seite)
            # Die Fußnoten aller Seiten dieser Tabelle stehen dahinter: Jede kommt zu den Abschnitten, in deren Zeilen ihr Zeichen steht.
            i += 1; rest = []; texte = {}
            for q in range(i, len(l)):
                if l[q][0] != 'f': break
                texte.setdefault(l[q][1][1], set()).add(notenkern(l[q][1][2]))
            while i < len(l) and l[i][0] == 'f':
                zeichen = l[i][1][1]; trifft = lambda st, seiten: re.search(r'(?<![m⁰¹²³⁴-⁹])' + re.escape(zeichen) + r'(?![⁰¹²³⁴-⁹])', ' '.join(c[0] for r, s in zip(st['zeilen'], st['seiten']) if not seiten or s in seiten for c in r))
                wo = [t for t, st in hier if trifft(st, ())]
                if dok.get('noten_je_seite'): wo = [t for t, st in hier if trifft(st, (l[i][1][0],))] or [t for t, st in hier if trifft(st, (l[i][1][0] - 1,))] or wo  # auf derselben Seite; eine zerschnittene Zeile beginnt auf der davor
                for t in wo: t['zeilen'].append(l[i])
                if not wo: rest.append(l[i])
                elif len(texte[zeichen]) == 1: dok.setdefault('mitten', []).append(l[i][1])  # Die Tabelle hat nur eine Fußnote mit dieser Nummer: Sie gilt auf allen ihren Seiten.
                i += 1
            akt['zeilen'] += rest; continue
        if akt is None:
            if a == 'z' and z.text == 'Vorbemerkungen': neu('Vorbemerkungen', '', []); i += 1; continue
            if a == 'z': bericht['weg'].append(f'S. {z.seite}: {z.text}')
            i += 1; continue
        if a == 'z' and z.text == 'Vorbemerkungen' == akt['nr'] and z.oben < dok.get('kopf_vor', dok.get('kopf_bis', 0)): bericht['weg'].append(f'S. {z.seite}: {z.text}'); i += 1; continue  # die Kopfzeile der nächsten Seite
        akt['zeilen'].append((a, z)); i += 1
    return teile


# ---------- Zeilen → Absätze und Aufzählungen ----------
MARKE = re.compile(r'^(\d{1,2}[a-z]?\.|[a-z]\)|([a-z])\2\)|[–−•▪■□-]|\d{1,2}\))(?: |$)(?!(?:' + MONAT + r')\b)')
art_von = lambda m: 'z' if re.match(r'\d+[a-z]?\.', m) else 'k' if re.match(r'\d+\)', m) else 'b2' if re.fullmatch(r'([a-z])\1\)', m) else 'b' if re.match(r'[a-z]\)', m) else 's' + m


def hessische_richtlinie(l, i, z):
    """Hessen druckt im Anhang ganze Richtlinien ab: vorn der Inhalt, der dieselben Überschriften nennt wie der Text, dann «§ 1» für sich oder «§ 1 Geltungsbereich», dazu «Teil 1», «Abschnitt 1»;
    hinten eigene Anhänge, «Anhang 1» oder «A 1.2 …». → (was, Nummer, Überschrift, wo es weitergeht)"""
    zeile_ = lambda k: l[k][1] if k < len(l) and l[k][0] == 'z' else None

    def titel(j, davor=()):  # die fetten Zeilen, die dicht darunter stehen
        r = list(davor); g = zeile_(j - 1)
        while (x := zeile_(j)) and x.fett and x.seite == g.seite and 0 < x.unten - g.unten < 1.7 * g.g and not re.match(r'§ \d|(?:Teil|Abschnitt|Anhang) \d+$|A \d+(?:\.\d+)* ', x.text): r.append(x.text); g = x; j += 1
        return verbinde(r), j
    if re.fullmatch(r'Inhalts(?:verzeichnis|übersicht)', z.text):
        erste = zeile_(i + 1).text; ende = next((k for k in range(i + 2, len(l)) if l[k][0] == 'z' and re.fullmatch(r'Anhang HE \d+', l[k][1].text)), len(l))
        j = next((k for k in range(i + 2, ende) if (x := zeile_(k)) and (x.fett and x.text == erste or erste.startswith('§ 1 ') and x.text == '§ 1')), None)
        return ('inhalt', '', '', j) if j else None
    if (m := re.fullmatch(r'(Teil|Abschnitt|Anhang) (\d+)', z.text)) and z.fett: t, j = titel(i + 1); return m[1], m[2], t, j
    if m := re.fullmatch(r'§ (\d+[a-z]?)(?: (\S.*))?', z.text):
        if m[2] and not z.fett or not m[2] and not ((x := zeile_(i + 1)) and x.fett): return None
        t, j = titel(i + 1, [m[2]] if m[2] else []); return '§', m[1], t, j
    if (m := re.match(r'A (\d+(?:\.\d+)?) (\S.*)$', z.text)) and z.fett: t, j = titel(i + 1, [m[2]]); return 'A', m[1], t, j
    return None


def folgt_nummer(alt, neu):
    a, b = [int(x) for x in (alt or '0').split('.')], [int(x) for x in neu.split('.')]
    return not alt and b[-1] == 1 or len(a) == len(b) and a[:-1] == b[:-1] and 0 < b[-1] - a[-1] <= 2 or len(b) == len(a) + 1 and b[-1] == 1 and b[:-1] == a or len(b) < len(a) and b[:-1] == a[:len(b) - 1] and 0 < b[-1] - a[len(b) - 1] <= 2


LEGENDE = re.compile(r'(?:mit )?[A-Za-zΑ-Ωα-ω]{1,3}(?:_[\w,]+|[₀-₉ᵢ]+)? ?= ?[^\d\s]|((?:mit )?[A-Za-zα-ω]_[\w,]+ [A-ZÄÖÜ][a-zäöüß]{3})')  # «mit A_G = Grundfläche», «σ_m,d,fi Bemessungswert»


def knoten(l, dok, noten, unter=''):
    """Eine Folge von Zeilen und Tabellen → Absätze ['a', Nummer, [Knoten]]"""
    absaetze = []; akt = None; stapel = []; vor = None; rechts = dok['rechts']; links = dok['links']

    def absatz(nr):
        nonlocal akt, stapel
        akt = ['a', nr, []]; absaetze.append(akt); stapel = []

    def anhaengen(kn):
        if akt is None: absatz('')
        (stapel[-1]['punkt'][1] if stapel else akt[2]).append(kn)
    letzte = ''; offen = None; ueber = False  # der Absatz, der noch weitergeht: Liste seiner Zeilen; ist er bisher nur eine Überschrift?

    def nur_ueberschrift(z):
        """«7.4 Zulässige Größen von Brandbekämpfungsabschnittsflächen», darunter der Text in derselben Schrift: Die Zeile endet, obwohl das nächste Wort noch gepasst hätte, und dieses beginnt groß."""
        if not offen or vor.seite != z.seite or not re.match(r'(?:⟨\d+⟩ ?)?[A-ZÄÖÜ§]', t) or MARKE.match(t) or z.oben - vor.unten > 1.5 * z.g: return False
        kopf = verbinde(offen)
        if kopf[0] == '⟨' or re.search(r'\b(?:ist|sind|wird|werden|muss|müssen|darf|dürfen|kann|können|soll|sollen|gilt|gelten|hat|haben|kommt|findet|berechnet|bestimmt)\b|(?:Abs|Nrn?)\. ?\d+\w?$|Satz \d+$', kopf): return False  # ein Satz, kein Titel
        if len(kopf) > 200 or re.search(r'[.:;,!?/–-]$|[;:]|\. [A-ZÄÖÜ]|\b(?:der|die|das|des|dem|den|ein|eine[rsnm]?|für|mit|von|vom|im|in|zur|zum|durch|nach|bei|auf|an|aus|über|unter|gemäß|und|oder|sowie|bzw|als|ist|sind|muss|müssen|darf|dürfen|ETA|EAD|EN|DIN|Nr|Abs|Satz|Tabelle|Anlage|Abschnitt)\.?$', kopf): return False
        return vor.x1 + (z.x1 - z.x0) / max(1, len(t)) * len(t.split()[0]) + 4 <= rechts
    for i, (a, z) in enumerate(l):  # Die Erläuterungen gleich unter einer Tabelle, jede für sich: «1 Die mindestens …», «2 Dauerfunktionsprüfung: …»
        lauf = []
        for b, y in l[i + 1:] if a == 't' else ():
            if b != 'z' or y.fett or lauf and (y.seite != lauf[-1].seite or y.oben - lauf[-1].unten > .9 * y.g or abs(y.g - lauf[-1].g) > .4): break
            lauf.append(y)
        for k in fussmarken(lauf): lauf[k].eigen = True
    texte = []; einzeln = (dok.get('noten_je_seite') or dok.get('art') == 'tb') and mehrdeutig(noten); wo = {}; seite = None

    def merke():  # auf welcher Seite ein Absatz, eine Tabelle oder ein Punkt beginnt
        for k in absaetze[-1][2] if einzeln and absaetze else ():
            wo.setdefault(id(k), seite)
            for x in k[1] if k[0] == 'l' else (): wo.setdefault(id(x), seite)

    def neu(text, ziel):
        nonlocal offen
        offen = [text]; k = ['p', offen]; ziel.append(k); texte.append(k)
    for a, z in l:
        if a == 'f':
            continue
        merke(); seite = z.seite if a == 'z' else z.get('seite', seite)
        if a == 'b':
            if akt is None: absatz('')
            stapel = []; dok['abbildungen'].append(z); akt[2].append(['b', z.setdefault('name', f"{dok['name']}-{len(dok['abbildungen'])}"), z['titel'], beschriftung(z)]); offen = None; vor = None; continue
        if a == 't':
            if z.get('statt_bild'): dok['abbildungen'].append(None)  # Die Bilder dahinter behalten ihre Nummer.
            kopfzahl = z.get('kopf', kopfzeilen(z)); flach = z['zeilen']
            if akt is None: absatz('')
            while stapel and z['kasten'][0] < stapel[-1]['ab'] - 8: stapel.pop()
            anhaengen(['t', flach[:kopfzahl], flach[kopfzahl:]]); offen = None; vor = None; continue
        t = z.text; m = re.match(r'^\((\d{1,2}[a-z]?)\)\s*(.*)$', t); u = re.match(r'^(' + (r'\d{1,2}(?:\.\d{1,2}){0,3}' if unter == '*' else re.escape(unter) + r'\.\d{1,2}(?:\.\d{1,2})*') + r')\.? +(\S.*)$', t) if unter else None
        if u and unter == '*' and (re.match(r'^\d+\.( |$)', t) or z.ab - z.x0 < 9 or vor is not None and vor.seite == z.seite and z.oben - vor.unten < dok['zeile'] + 2 and vor.x1 > rechts - 40): u = None
        if u and z.x0 <= links + 14 and (folgt_nummer(letzte, u[1]) or unter == '*' and letzte and u[1].startswith(letzte.split('.')[0] + '.')):
            letzte = u[1]; absatz(u[1]); vor = z; neu(u[2], akt[2]); ueber = True; continue
        if ueber and a == 'z':
            if nur_ueberschrift(z): ueber = False; neu(t, akt[2]); vor = z; continue
            ueber = len(offen or ()) < 3
        if m and (vor is None or z.x0 <= links + dok.get('einzug', 14)):
            absatz(m[1]); vor = z
            r = m[2]
            if r:
                mm = MARKE.match(r)
                neu(r, akt[2])
            else: offen = None
            continue
        if re.fullmatch(r'[-–] ?(entfällt|aufgehoben|gestrichen in der .+) ?[-–]', t):  # kein Punkt einer Liste
            if akt is None: absatz('')
            neu('– ' + t.strip('-– ') + ' –', akt[2]); vor = z; continue
        # Endet die Zeile davor mitten im Wort oder im Satzteil und geht es klein weiter, ist es derselbe Absatz, wo auch immer die Zeile beginnt.
        if offen and vor is not None and not (stapel and stapel[-1].get('leer')) and re.match(r'(?!(?:und|oder|bzw|sowie|beziehungsweise|bis|als|noch)\b)[a-zäöüß]', t) and not MARKE.match(t) and re.search(r'[a-zäöüß]-$|\b(?:der|die|das|des|dem|den|ein|eine[rsnm]?|für|mit|von|im|in|zur|zum|durch|nach|bei|auf|an|aus|gemäß)$', offen[-1]) and (offen[-1][-1] == '-' or vor.x1 > rechts - 60):
            if stapel and z.x0 > stapel[-1]['x'] + 4: stapel[-1]['haengt'] = True
            offen.append(t); vor = z; continue
        gleich = vor is not None and vor.seite == z.seite; luecke = z.oben - vor.unten if gleich else None
        voll = vor is not None and vor.x1 > rechts - 60; endet = vor is None or re.search(r'[.:;,!?]$|\b(und|oder|sowie|wenn)$', vor.text) is not None
        m = MARKE.match(t)
        if m and m[1] not in '−•▪■□' and vor is not None and not dok.get('frei') and voll and not endet and (luecke or 0) < dok['zeile'] + dok.get('absatz_ab', .42 * z.g) and not (stapel and abs(z.x0 - stapel[-1]['x']) < 3): m = None
        # «- 2006/42/EG» am Zeilenanfang ist kein Punkt einer Liste, wenn der Satz davor nicht zu Ende ist
        if m:
            marke = m[1]; rest = t[m.end():].strip(); w = art_von(marke)
            while stapel and not (stapel[-1]['art'] == w and abs(stapel[-1]['x'] - z.x0) < 9 or z.x0 > stapel[-1]['x'] + 5 and stapel[-1]['art'] != w or stapel[-1]['art'] != w and rangfolge(w) > rangfolge(stapel[-1]['art']) and z.x0 > stapel[-1]['x'] - 4): stapel.pop()
            if akt is None: absatz('')
            if stapel and stapel[-1]['art'] == w: liste = stapel[-1]; punkt = [marke_text(marke), []]; liste['liste'][1].append(punkt); liste['punkt'] = punkt; liste['x'] = z.x0; liste['ab'] = z.ab
            else:
                punkt = [marke_text(marke), []]; n = ['l', [punkt]]; (stapel[-1]['punkt'][1] if stapel else akt[2]).append(n); stapel.append({'art': w, 'x': z.x0, 'ab': z.ab, 'liste': n, 'punkt': punkt})
            if rest: neu(rest, punkt[1])
            else: offen = None; stapel[-1]['leer'] = True
            vor = z; continue
        # Eingerückt ist nur die erste Zeile: Läuft sie bis zum Rand und endet kein Satz, geht der Absatz links davon weiter.
        if offen and len(offen) == 1 and gleich and voll and not endet and z.x0 < vor.x0 - 4 and luecke < dok['zeile'] + .42 * z.g and z.fett == vor.fett and abs(z.g - vor.g) < .6: offen.append(t); vor = z; continue
        if getattr(z, 'eigen', False):
            stapel = []
            if akt is None: absatz('')
            neu(t, akt[2]); vor = z; continue
        lg = offen and gleich and vor.x1 < rechts - 15 and not (stapel and stapel[-1].get('leer')) and LEGENDE.match(t)
        if lg and (lg[1] or not voll) or offen and t.startswith('⟨') and LEGENDE.match(offen[0]):
            if stapel and z.x0 <= stapel[-1]['x'] + 4 or t.startswith('mit '): stapel = []
            neu(t, stapel[-1]['punkt'][1] if stapel else akt[2]); vor = z; continue
        frisch = offen is None or re.fullmatch(dok.get('fett_zeilen', r'(?!)'), t) or t.startswith('⟨1⟩') or gleich and luecke > dok['zeile'] + dok.get('absatz_ab', .42 * z.g) or not gleich and endet and not voll or endet and re.match(r'⟨\d+⟩', t) and stapel and z.x0 < stapel[-1]['ab'] - 3
        if stapel:
            s = stapel[-1]
            if s.get('leer'): s['leer'] = False; s['ab'] = z.x0; neu(t, s['punkt'][1]); vor = z; continue
            if z.x0 > s['x'] + 4: s['haengt'] = True
            if z.x0 < s['x'] + 3 and (frisch or not voll or s.get('haengt') or dok.get('haengend') and s['ab'] > s['x'] + 6):  # zurück am linken Rand: die Aufzählung ist zu Ende
                while stapel and z.x0 < stapel[-1]['ab'] - 4: stapel.pop()
                neu(t, stapel[-1]['punkt'][1] if stapel else akt[2]); vor = z; continue
            if frisch:
                while stapel and z.x0 < stapel[-1]['ab'] - 4: stapel.pop()
        if akt is None: absatz('')
        if frisch: neu(t, stapel[-1]['punkt'][1] if stapel else akt[2])
        else: offen.append(t)
        vor = z
    merke()
    for k in texte: k[1] = verbinde(k[1])
    for x in absaetze: putze(x[2])
    r = [x for x in absaetze if x[2]]
    if einzeln: noten_einordnen(r, noten, wo); return r
    gesehen = {n[1] for n in noten}
    for n in noten: r[-1][2].append(['f', n[1] + ' ' + n[2]]) if r else None
    return r


def noten_einordnen(r, noten, wo):
    """Zählen die Fußnoten auf jeder Seite neu, steht jede hinter dem letzten Absatz, der auf ihrer Seite beginnt; eine Aufzählung über zwei Seiten wird dort geteilt."""
    mit = {n[0] for n in noten}
    for a in r:
        neu = []
        for k in a[2]:
            if k[0] != 'l': neu.append((wo[id(k)], k)); continue
            punkte = []
            for x in k[1]:
                s = wo[id(x)]
                if punkte and (s == punkte[-1][0] or not mit & set(range(punkte[-1][0], s))): punkte[-1][1].append(x)
                else: punkte.append((s, [x]))
            neu += [(s, ['l', x]) for s, x in punkte]
        a[2][:] = [k for _, k in neu]; wo.update({id(k): s for s, k in neu})
    gilt = {}
    for nr, m, x in noten:
        if all(gilt.get(n[1]) == notenkern(n[2]) for n in noten if n[0] == nr): continue  # Diese Seite wiederholt nur, was schon dasteht
        a, i = next(((a, i) for a in reversed(r) for i in range(len(a[2]) - 1, -1, -1) if a[2][i][0] != 'f' and wo[id(a[2][i])] <= nr), (r[0], -1))
        while i + 1 < len(a[2]) and a[2][i + 1][0] == 'f': i += 1
        a[2].insert(i + 1, ['f', m + ' ' + x])
        if (nr, m, x) == tuple([n for n in noten if n[0] == nr][-1]): gilt.update({n[1]: notenkern(n[2]) for n in noten if n[0] == nr})


rangfolge = lambda w: {'z': 1, 'k': 1, 'b': 2, 'b2': 3}.get(w, 4)
marke_text = lambda m: '–' if m in ('-', '–', '−', '•', '▪', '■', '□') else m


def putze(l):
    for x in list(l):
        if x[0] == 'l':
            for p in x[1]: putze(p[1])
        elif x[0] == 'p' and not x[1]: l.remove(x)


# ---------- Alles zusammen ----------
def text_von(k):
    if k[0] == 'p' or k[0] == 'f': return k[1]
    if k[0] == 'a': return ' '.join([k[1]] + [text_von(x) for x in k[2]])
    if k[0] == 'l': return ' '.join(p[0] + ' ' + ' '.join(text_von(x) for x in p[1]) for p in k[1])
    if k[0] == 'b': return ' '.join(k[2:])
    if k[0] == 't': return ' '.join(c[0] for r in k[1] + k[2] for c in r)
    return ''


def nachgezaehlt(teile, l, bericht):
    """Kommt jeder Buchstabe an? Verglichen wird, was in den Zeilen und Tabellen stand, mit dem, was im Ergebnis steht."""
    rein = lambda t: re.sub(r'[^A-Za-zÄÖÜäöüß0-9]', '', re.sub(r'[⁰¹²³⁴-⁹₀-₉]', '', t))
    soll = Counter(); ist = Counter()
    for t in teile:
        for a, z in t['zeilen']:
            if a == 'z': soll.update(rein(re.sub(r'⟨\d+⟩', '', z.text)))
            elif a == 't': soll.update(rein(re.sub(r'⟨\d+⟩', '', ' '.join(c[0] for r in z['zeilen'] for c in r))))
        for k in t['inhalt']: ist.update(rein(re.sub(r'⟨\d+⟩', '', ' '.join(text_von(x) for x in ([k] if k[0] != 'a' else [['p', k[1]]] + [x for x in k[2] if x[0] != 'f' or bericht.get('mit_noten')])))))
        a, b = Counter(), Counter()
        for x, z in t['zeilen']:
            if x == 'z': a.update(rein(re.sub(r'⟨\d+⟩', '', z.text)))
        for k in t['inhalt']: b.update(rein(re.sub(r'⟨\d+⟩', '', text_von(k))))
        if sum((a - b).values()): bericht['hinweis'].append(f"{t['nr']}: fehlt {dict(a - b)}")
    fehlt = {c: soll[c] - ist[c] for c in soll if soll[c] - ist[c] > 0}
    return sum(soll.values()), sum(fehlt.values()), dict(sorted(fehlt.items(), key=lambda x: -x[1])[:8])


# Die Schriften der hessischen Broschüre sagen nicht, welches Zeichen sie zeigen. Ihre Glyphen tragen aber noch die Nummern der Schrift Arial.
ARIAL = {**{g: chr(g + 29) for g in range(3, 98)}, 98: 'Ä', 103: 'Ö', 104: 'Ü', 108: 'ä', 124: 'ö', 129: 'ü', 131: '°', 134: '§', 137: 'ß', 139: '©', 177: '–', 179: '“', 196: '„', 239: '¹', 240: '²', 241: '³'}


ARIAL2 = {0: '□', 145: 'Ø', 148: '≤', 149: '≥', 161: 'ø', 194: '·', 305: 'σ', 545: 'ρ', 302: 'α', 304: 'ε', 507: 'Δ', 533: 'β', 534: 'γ', 536: 'η', 541: 'μ', 590: 'Φ'}  # am Blatt abgelesen (Nds. MBl. 2025 Nr. 550)
SYMBOL_GLYPHEN = {3: ' ', 14: '+', 39: 'Δ', 72: 'ε', 74: 'γ', 80: 'μ', 85: 'ρ', 92: 'ψ', 116: '≥', 120: '·', 135: '∅'}


def mit_zeichen(datei):
    """Dieselbe Datei mit einer Tabelle Nummer → Zeichen je Schrift; eine unbekannte Glyphe bricht ab."""
    import io, logging, tempfile
    import pikepdf
    from fontTools.ttLib import TTFont
    logging.getLogger('fontTools').setLevel(logging.ERROR); fertig = {}
    with pikepdf.open(datei) as p:
        for s in p.pages:
            for f in (s.get('/Resources', {}).get('/Font') or {}).values():
                name = str(f.get('/BaseFont', ''))
                if '/ToUnicode' in f and not re.search(rb'1 beginbfrange\s*<0000><0000><0e00>\s*endbfrange', f['/ToUnicode'].read_bytes()): continue  # eine Tabelle ohne Zeichen ist keine
                if str(f.get('/Subtype')) == '/Type0':  # Niedersachsen: zwei Bytes je Zeichen, die Nummer der Glyphe
                    tafel = next((x for k, x in (('Arial', ARIAL | ARIAL2), ('Symbol', SYMBOL_GLYPHEN), ('Wingdings', {3: ' ', 132: '■'}), ('Cambria', {2019: 'λ'})) if k in name), None)
                    if tafel: f['/ToUnicode'] = p.make_stream(('/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange ' + ' '.join(f'1 beginbfchar <{g:04X}> <{ord(c):04X}> endbfchar' for g, c in sorted(tafel.items())) + ' endcmap CMapName currentdict /CMap defineresource pop end end').encode())
                    continue
                if 'Arial' not in name: continue
                if name not in fertig:
                    t = TTFont(io.BytesIO(f['/FontDescriptor']['/FontFile2'].read_bytes())); cm = {c & 0xff: t.getGlyphID(g) for x in t['cmap'].tables for c, g in x.cmap.items()}
                    fremd = [g for g in cm.values() if g not in ARIAL]
                    if fremd: raise SystemExit(f'{name}: unbekannte Glyphen {fremd}')
                    fertig[name] = p.make_stream(('/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def /CMapType 2 def 1 begincodespacerange <00> <FF> endcodespacerange ' + f'{len(cm)} beginbfchar ' + ' '.join(f'<{c:02X}> <{ord(ARIAL[g]):04X}>' for c, g in sorted(cm.items())) + ' endbfchar endcmap CMapName currentdict /CMap defineresource pop end end').encode())
                f['/ToUnicode'] = fertig[name]
        aus = tempfile.NamedTemporaryFile(suffix='.pdf', delete=False).name; p.save(aus)
    return aus


def ohne_gestrichenes(pdf, farbe=None):
    """Manche Länder zeigen im Text des Musters, was bei ihnen nicht gilt: durchgestrichen. Eine dünne Linie mitten durch die Buchstaben, und sie fallen weg. → was wegfiel, je Seite.
    farbe: Berlin streicht rot, auch einen einzelnen Punkt («Anlage C 4./6»); nur Linien in dieser Farbe zählen, auch ganz kurze."""
    weg = []; rot = lambda r: farbe and any(isinstance(f, (tuple, list)) and len(f) == len(farbe) and all(abs(a - b) < .02 for a, b in zip(f, farbe)) for f in (r.get('stroking_color'), r.get('non_stroking_color')))
    for s in pdf.pages:
        linien = [(r['x0'], r['x1'], (r['top'] + r['bottom']) / 2) for r in s.rects + s.lines if abs(r['bottom'] - r['top']) < 1.6 and (rot(r) and r['x1'] - r['x0'] > .8 if farbe else r['x1'] - r['x0'] > 3)]
        if not linien: continue
        raus = {id(c) for c in s.chars if any(a - .5 <= (c['x0'] + c['x1']) / 2 <= b + .5 and c['top'] + .3 * (c['bottom'] - c['top']) < y < c['top'] + .72 * (c['bottom'] - c['top']) for a, b, y in linien)}
        if raus: weg.append((s.page_number, ''.join(c['text'] for c in s.chars if id(c) in raus))); s.objects['char'] = [c for c in s.chars if id(c) not in raus]
    return weg


def oeffne(datei, dok):
    """Steht die Richtlinie mitten in einem Heft, werden nur ihre Seiten aufgeschlagen (seiten: von, bis); gezählt wird dann ab 1."""
    return pdfplumber.open(datei, pages=list(range(dok['seiten'][0], dok['seiten'][1] + 1)) if dok.get('seiten') else None)


def lies(kennung, datei):
    dok = dict(DOKUMENTE[kennung]); dok['abbildungen'] = []; dok['name'] = kennung; bericht = {'weg': [], 'hinweis': []}
    FETT.clear(); FETT.update(dok.get('fett', ())); MIT_STRICH.clear(); 
    if dok.get('ohne_unicode'): datei = mit_zeichen(datei)
    with oeffne(datei, dok) as pdf:
        if dok.get('fuss_heraus'): ohne_fussnote(pdf, dok)  # vor dem Durchgestrichenen: Die Linien der Tabelle laufen durch die Fußnote.
        if dok.get('durchgestrichen'): bericht['gestrichen'] = ohne_gestrichenes(pdf, dok['durchgestrichen'] if isinstance(dok['durchgestrichen'], tuple) else None)
        ziffern_hoch(pdf, dok.get('ziffern_hoch', ()))
        g = Counter(); links = Counter(); rechts = Counter(); abstand = Counter()
        for s in pdf.pages:
            for c in s.chars:
                if c['text'].strip(): g[round(c['size'] * 2) / 2] += 1
        dok['g'] = g.most_common(1)[0][0]
        if dok.get('spiegel'): spiegeln(pdf, dok)
        texte = []
        for nr, s in enumerate(pdf.pages, 1):
            vor = None
            for z in zeilen(s.chars, nr):
                texte.append(z.text)
                lang = abs(z.g - dok['g']) < .6 and z.x1 - z.x0 > .5 * s.width
                if lang: links[round(z.x0 / 3) * 3] += 1; rechts[round(z.x1 / 4) * 4] += 1
                if vor is not None and 0 < z.oben - vor.unten < 3 * dok['g']: abstand[round((z.oben - vor.unten) * 2) / 2] += 1
                vor = z if lang else None
        striche(texte)
        # Der übliche Abstand zweier Zeilen eines Absatzes: Was deutlich mehr ist, beginnt einen neuen.
        dok['zeile'] = abstand.most_common(1)[0][0]
        dok['links'] = dok.get('links') or min(x for x, n in links.items() if n > .04 * sum(links.values())); dok['rechts'] = max(x for x, n in rechts.items() if n > .03 * sum(rechts.values())); dok['mitte'] = pdf.pages[0].width / 2
        l = folge(pdf, dok, bericht)
    if dok.get('schluss'):  # dahinter steht nur noch das Impressum
        ende = next((i for i, (a, z) in enumerate(l) if a == 'z' and re.match(dok['schluss'], z.text) and z.seite > len(pdf.pages) - 3), len(l)); bericht['weg'] += [f'S. {z.seite}: {z.text}' for a, z in l[ende:] if a == 'z']; l = l[:ende]
    for a, z in l:  # «ERSTER TEIL»
        if a == 'z' and re.match(r'[A-ZÄÖÜ]{4,}ER TEIL$', z.text): z.text = z.text[0] + z.text[1:].lower().replace(' teil', ' Teil')
    for (a, z), (_, vor) in zip(l, [('', None)] + l):  # «[§ 30]», darunter «[Prüfungen]»
        if a == 'z' and re.fullmatch(r'\[§ ?\d+\]', z.text) or a == 'z' and re.fullmatch(r'\[[^\]]+\]', z.text) and getattr(vor, 'klammer', False): z.text = z.text[1:-1]; z.klammer = z.text.startswith('§'); z.fett = True
    teile = {'paragraf': paragrafen, 'nummer': nummern_alle, 'tb': baubestimmungen}[dok['art']](l, dok, bericht)
    noten_zuordnen(teile, bericht, {id(x) for x in dok.get('mitten', ())} | {id(z) for t in teile if t['schluessel'] in dok.get('noten_fest', ()) for a, z in t['zeilen'] if a == 'f'}, dok['art'] == 'nummer')
    eigene = dok['davor'](datei) if dok.get('davor') else []
    if os.environ.get('VORSCHRIFTEN_WEG'):  # zum Nachzählen: was auf welcher Seite gelesen wurde
        je = {}; vor = 1
        for t in teile:
            erste = next(((z['seiten'][0] if a == 't' else z['seite'] if isinstance(z, dict) else z[0] if a == 'f' else z.seite) for a, z in t['zeilen']), vor); je.setdefault(erste, []).append(t['nr'] + ' ' + t['titel'] + ' ' + str(t.get('vorsatz') or ''))
            for a, z in t['zeilen']:
                if a == 't':
                    for r_, q in zip(z['zeilen'], z['seiten']): je.setdefault(q, []).append(' \n '.join(c[0] for c in r_)); vor = q
                elif a == 'f': je.setdefault(z[0], []).append(z[2])
                elif a == 'z': je.setdefault(z.seite, []).append(z.text); vor = z.seite
                elif isinstance(z, dict): je.setdefault(z['seite'], []).append(' '.join(str(z.get(k) or '') for k in ('titel', 'text', 'alt')))
                if a == 'b' and isinstance(z, dict): bericht.setdefault('kaesten', []).append([z['seite'], list(z.get('kasten') or z.get('box') or ())])
        bericht['je_seite'] = je
    if dok.get('bis'): teile = teile[:next(i for i, t in enumerate(teile) if t['schluessel'] == dok['bis']) + 1]
    for t in teile:
        noten = [z for a, z in t['zeilen'] if a == 'f' and (re.search(r'Kultus', z[2]) or not re.search(r'2015/1535|98/34/EG', z[2]))]; noten = noten if dok.get('noten_je_seite') and mehrdeutig(noten) else [z for n, z in enumerate(noten) if z[1:] not in [x[1:] for x in noten[:n]] and not (dok.get('noten_je_seite') and (z[1], notenkern(z[2])) in [(x[1], notenkern(x[2])) for x in noten[:n]])]
        if not dok.get('noten_je_seite'): noten = ohne_doppelte(noten)
        if dok['art'] == 'nummer' and t['titel'].startswith('⟨1⟩') and t['zeilen'] and t['zeilen'][0][0] == 'z': t['titel'] = t['titel'][3:]; t['zeilen'][0][1].text = '⟨1⟩' + t['zeilen'][0][1].text
        t['inhalt'] = knoten(t['zeilen'], dok, noten, t.get('zahl', '') if dok['art'] == 'nummer' else '*' if dok['art'] == 'tb' and t['nr'].startswith('An') else '')
        if t.get('vorsatz'): t['inhalt'].insert(0, ['a', '', [['p', t['vorsatz']]]])  # was in der Reihe mit der Überschrift steht
        if t['schluessel'] in dok.get('gliedern', {}): t['inhalt'] = dok['gliedern'][t['schluessel']](t['zeilen'], dok)
        if dok.get('glaetten'):
            for k in t['inhalt']: dok['glaetten'](k)
        if t['schluessel'] in dok.get('aendern', {}): t['geaendert'] = dok['aendern'][t['schluessel']]
    # Ein Kapitel ohne eigenen Text steht schon als Überschrift über seinen Abschnitten.
    if dok['art'] == 'nummer': teile = zusammen(teile, dok)
    bericht['mit_noten'] = bool(dok.get('glaetten')); zahl = nachgezaehlt(teile, l, bericht)
    doppelt = [k for k, n in Counter(t['schluessel'] for t in teile).items() if n > 1]
    if doppelt: raise SystemExit(f'Schlüssel doppelt: {doppelt}')
    for t in teile:
        if 'geaendert' in t: t['inhalt'] = t['geaendert'](t['inhalt'])
    if dok.get('noten_abc'): noten_verteilen([t for t in teile if dok['noten_abc'] is True or t['schluessel'].startswith(dok['noten_abc'])])
    return dok, eigene + teile, bericht, zahl


def noten_zuordnen(teile, bericht, fest=(), ganz=False):
    """Eine Fußnote steht unten auf ihrer Seite, da läuft oft schon der nächste Abschnitt. Jede kommt zu dem, in dem auf derselben Seite ihr Zeichen steht; steht es in mehreren, zu jedem.
    Steht das Zeichen erst auf einer Seite in der Nähe, kommt sie dorthin; dieselbe Fußnote noch einmal fällt weg. Findet es sich nirgends, bleibt sie bei dem, was auf ihrer Seite zuletzt steht.
    fest: die Fußnoten, die schon unter ihrer Anlage stehen; ganz: Das Heft ist eine einzige Richtlinie, ihre Fußnoten zählen durch."""
    def zeichen(z): k = re.sub(r'[)⁾]$', '', z); return re.compile(r'(?<!\*)' + re.escape(k) + r'(?!\*)' if k[0] == '*' else r'(?<![⁰¹²³⁴-⁹⁻⁄m])(?<!\D10)' + re.escape(k) + r'(?![⁰¹²³⁴-⁹⁄ᵃ-ᵏ])')
    blatt = []; zuletzt = 0; steht = []  # je Abschnitt: was auf welcher Seite steht
    noten = {}; [noten.setdefault(z[0], set()).add(re.sub(r'[)⁾]$', '', z[1])) for t in teile for a, z in t['zeilen'] if a == 'f' and z[1]]
    trenne = lambda q, x: re.sub(r'(?<![⁰¹²³⁴-⁹])([¹²³⁴-⁹])([¹²³⁴-⁹])(?![⁰¹²³⁴-⁹])', lambda m: m[1] + ' ' + m[2] if m[0] not in noten.get(q, ()) and {m[1], m[2]} <= noten.get(q, set()) and int(ZAHL[m[2]]) == int(ZAHL[m[1]]) + 1 else m[0], x)  # «einhalten:⁸⁹» sind zwei Fußnoten
    for t in teile:
        for a, z in t['zeilen']:
            if a == 'z': z.text = trenne(z.seite, z.text)
            elif a == 't':
                for r, q in zip(z['zeilen'], z['seiten']):
                    for c in r: c[0] = trenne(q, c[0])
    for t in teile:
        je = {}; steht.append({q for a, z in t['zeilen'] if a != 'f' for q in ((z['seiten'] if a == 't' else [z['seite']]) if isinstance(z, dict) else [z.seite])})
        for a, z in t['zeilen']:
            if a == 't':
                for r, s in zip(z['zeilen'], z['seiten']): je[s] = je.get(s, '') + ' ' + ' '.join(c[0] for c in r)
            elif a != 'f': s = z['seite'] if isinstance(z, dict) else z.seite; je[s] = je.get(s, '') + ' ' + getattr(z, 'text', '')
        s = min(je, default=zuletzt); je[s] = je.get(s, '') + ' ' + t['titel']; zuletzt = max(je); blatt.append(je)

    def nachgestellt(s, z):  # «Raumheizer9», «EN 13978-1:20051»: Das Zeichen steht nicht hoch, ist aber das einzige seiner Art auf der Seite.
        if not z or any(c not in ZAHL for c in z): return []
        m = re.compile(r'(?:(?<=[a-zäöüß]{3})|(?<=[:+]20\d\d)|(?<=:19\d\d))' + ''.join(ZAHL[c] for c in z) + r'(?![\w.,])'); wo = []
        for j, t in enumerate(teile):
            for a, x in t['zeilen']:
                if a == 'z' and x.seite == s: wo += [(j, x, 'text', None)] * len(m.findall(x.text))
                elif a == 't': wo += [(j, c, 0, None) for r, q in zip(x['zeilen'], x['seiten']) if q == s for c in r for _ in m.findall(c[0])]
        if len(wo) != 1: return []
        j, x, k, _ = wo[0]
        if k == 'text': x.text = m.sub(z, x.text)
        else: x[0] = m.sub(z, x[0])
        blatt[j][s] = m.sub(z, blatt[j].get(s, '')); return [j]
    gruppe = lambda t: re.match(r'anhang-(?:[a-z]+-)?\d+(?=-|$)|', t['schluessel'])[0]; eigen = lambda e: (e[1][1], notenkern(e[1][2]))
    alle = [(i, e) for i, t in enumerate(teile) for e in t['zeilen'] if e[0] == 'f']; lose = []; wohin = {}; mehrfach = {}; belegt = {}; offen = []
    auf = lambda j, s, k: k.search(blatt[j].get(s, '')); hinweis = lambda e: re.search(r'2015/1535|98/34/EG', e[1][2]) and 'Kultus' not in e[1][2]  # die Meldung nach Brüssel: gehört zur Überschrift und fällt weg
    for i, e in alle:
        s, z, _ = e[1]
        if hinweis(e): continue
        mehrfach.setdefault((s, z), set()).add(notenkern(e[1][2]))
        if not z or id(e[1]) in fest or auf(i, s, zeichen(z)): belegt.setdefault((s, z), set()).add(i)
    for i, e in alle:
        s, z, _ = e[1]
        if not z or id(e[1]) in fest or hinweis(e):
            if z and not zeichen(z).search(' '.join(blatt[i].values())): nachgestellt(s, z) or nachgestellt(s - 1, z)
            wohin.setdefault(i, []).append(e); continue
        k = zeichen(z); einmal = len(mehrfach[s, z]) == 1  # Steht die Nummer mehrmals auf der Seite, zählt jede Anlage für sich.
        da = [i] if auf(i, s, k) else []
        if einmal: da = [j for j in range(len(teile)) if auf(j, s, k)]
        elif not da: da = [j for j in range(len(teile)) if auf(j, s, k) and j not in belegt.get((s, z), ())]; da = [j for j in da if j <= i][-1:] or da[:1]
        if not da and auf(i, s - 1, k): da = [i]
        da = da or nachgestellt(s, z) or [j for j in range(i + 1) if auf(j, s - 1, k)][-1:]  # eine zerschnittene Zeile beginnt auf der Seite davor
        if not da and k.search(' '.join(blatt[i].values())): da = [i]
        if not da: lose.append((i, e)); continue
        belegt.setdefault((s, z), set()).update(da)
        for j in da: wohin.setdefault(j, []).append(e)
        if i not in da: bericht['hinweis'].append(f"S. {s}: Fußnote {z} zu {', '.join(teile[j]['nr'] for j in da)} statt {teile[i]['nr']}")
    for i, e in lose:
        k = zeichen(e[1][1])
        if eigen(e) in {eigen(x) for l in wohin.values() for x in l}: continue
        nah_ = sorted((abs(j - i), j) for j in range(max(0, i - 8), min(len(teile), i + 9)) if gruppe(teile[j]) == gruppe(teile[i]) and k.search(' '.join(blatt[j].values())) and e[1][1] not in [x[1][1] for x in wohin.get(j, [])])
        j = nah_[0][1] if nah_ else max((j for j, q in enumerate(steht) if e[1][0] in q), default=i); wohin.setdefault(j, []).append(e); bericht['hinweis'].append(f"S. {e[1][0]}: Fußnote {e[1][1]} " + (f"zu {teile[j]['nr']}, dort steht das Zeichen" if nah_ else f"ohne Zeichen, bei {teile[j]['nr']}"))
    # Im Anhang zählen die Fußnoten durch: Steht ihr Zeichen in einem Abschnitt weiter hinten noch einmal, gilt sie auch dort.
    zahl = lambda e: int(''.join(ZAHL[c] for c in re.sub(r'[)⁾]$', '', e[1][1]))) if e[1][1] and re.fullmatch(r'[⁰¹²³⁴-⁹]+[)⁾]?', e[1][1]) else 0
    reihe = {}
    for j, l in wohin.items():
        for e in l:
            if zahl(e) and (gruppe(teile[j]) or ganz) and not hinweis(e): reihe.setdefault(gruppe(teile[j]), {}).setdefault(zahl(e), {}).setdefault(notenkern(e[1][2]), e)
    stellen = lambda j, k: [x[max(0, m.start() - 70):m.start()] for x in [getattr(z, 'text', '') for a, z in teile[j]['zeilen'] if a == 'z'] + [c[0] for a, z in teile[j]['zeilen'] if a == 't' for r in z['zeilen'] for c in r] for m in zeichen(gestellt(str(k), HOCH, '')).finditer(x)]
    wort = lambda x: (re.findall(r'[A-Za-zÄÖÜäöüß]{3,}', x) or [''])[-1][:14].lower()

    def passt(e, j, k, daheim):  # Dieselbe Norm steht davor oder dasselbe Wort: «EN 15435:2008¹», «der aktive¹ Einsatz». Ein Zeichen allein kann auch zu einer Tabelle gehören.
        norm = re.match(r'In Deutschland .*?\bDIN (?:V )?(?:EN )?(?:ISO )?([\d-]*\d)', e[1][2])
        return any(re.search(r'(?<![\d-])' + re.escape(norm[1]) + r'(?![\d-])', x) if norm else wort(x) and (wort(x) in daheim or len(wort(x)) > 5 and wort(x)[:5] in e[1][2][:20].lower()) for x in stellen(j, k))
    for j, t in enumerate(teile):
        n = reihe.get(gruppe(t), {}); hat = {zahl(e) for e in wohin.get(j, ())}
        for k in sorted(set(n) - hat):
            da = [e for e in n[k].values() if passt(e, j, k, {wort(x) for q, l in list(wohin.items()) if e in l for x in stellen(q, k)} - {''})]
            if len(da) == 1: e = da[0]; wohin.setdefault(j, []).append(e); bericht['hinweis'].append(f"{t['nr']}: Fußnote {e[1][1]} auch hier: {e[1][2][:60]}")
    for i, t in enumerate(teile): t['zeilen'] = [x for x in t['zeilen'] if x[0] != 'f'] + sorted(wohin.get(i, []), key=lambda e: e[1][0])


def noten_verteilen(teile):
    """Fußnoten mit Buchstaben hingen am letzten Abschnitt ihrer Seite: Jede kommt zu dem, in dem ihr Buchstabe steht. Jeder Anhang zählt für sich."""
    gruppen = {}
    for t in teile: gruppen.setdefault(re.match(r'anhang-(?:[a-z]+-)?\d+(?=-|$)|', t['schluessel'])[0], []).append(t)
    for teile in gruppen.values():
        alle = {}
        for t in teile:
            for a in t['inhalt']:
                for k in [k for k in a[2] if k[0] == 'f' and k[1][0] in ABC.values()]: alle.setdefault(k[1][0], k); a[2].remove(k)
        for z, k in alle.items():
            wo = [t for t in teile if z in json.dumps(t['inhalt'], ensure_ascii=False) + t['titel']]
            for t in wo or teile[:1]: t['inhalt'][-1][2].append(k)


def spiegeln(pdf, dok):
    """Buchseiten mit gespiegeltem Rand: alle auf den der ersten geraden Seite rücken. Steht jede Seite anders da, nennt «spiegel» den Rand jeder Seite; Seiten mit Zeichnungen bleiben."""
    if isinstance(dok['spiegel'], dict):
        for nr, x in dok['spiegel'].items():
            for c in pdf.pages[nr - 1].chars: c['x0'] += dok['spiegel'][1] - x; c['x1'] += dok['spiegel'][1] - x
        return
    rand = {}
    for nr, s in enumerate(pdf.pages, 1):
        x = Counter(round(z.x1) for z in zeilen(s.chars, nr) if abs(z.g - dok['g']) < .6 and z.x1 - z.x0 > .5 * s.width)
        if x: rand.setdefault(nr % 2, Counter()).update(x)
    um = rand[0].most_common(1)[0][0] - rand[1].most_common(1)[0][0]
    for nr, s in enumerate(pdf.pages, 1):
        if nr % 2:
            for c in s.chars: c['x0'] += um; c['x1'] += um


def voba_3a(inhalt):
    """§ 3a VOB/A in der Fassung ab 1. Januar 2026: Bekanntmachung vom 24. November 2025 (BAnz AT 16.12.2025 B7), Punkt für Punkt."""
    a = {x[1]: x for x in inhalt if x[0] == 'a'}; eins = lambda s, alt, neu: s.replace(alt, neu) if s.count(alt) == 1 else sys.exit(f'§ 3a: «{alt}» steht {s.count(alt)}-mal da')
    p = a['2'][2][0]; p[1] = eins(p[1], 'Beschränkte Ausschreibung ohne', 'Die Beschränkte Ausschreibung ohne')
    a['2'][2][1][1][0] = ['1.', [['p', 'bis zu einem Auftragswert der Bauleistung von 150 000 Euro ohne Umsatzsteuer,']]]
    p = a['3'][2][0]; p[1] = eins(p[1], 'Freihändige Vergabe ist zulässig, wenn die Öffentliche Ausschreibung oder Beschränkte Ausschreibungen unzweckmäßig sind, besonders,', 'Die Freihändige Vergabe ist zulässig, wenn die Öffentliche Ausschreibung oder die Beschränkte Ausschreibung unzweckmäßig sind, besonders,')
    p = a['3'][2][-1]; assert p[1].startswith('Freihändige Vergabe kann außerdem'), p; p[1] = 'Die Freihändige Vergabe kann außerdem bis zu einem Auftragswert von 100 000 Euro ohne Umsatzsteuer erfolgen.'
    p = a['4'][2][0]; p[1] = eins(re.sub('[¹²]', '', p[1]), 'von 3 000 Euro', 'von 50 000 Euro')
    for x in a.values(): x[2] = [k for k in x[2] if k[0] != 'f']  # die beiden Fußnoten sind gestrichen
    return list(a.values())


def flaechen(teil, kennung='bund-mrflfw'):
    """Flächen für die Feuerwehr: Tabelle und Bilder 1 bis 4 stehen gescannt am Ende der Datei, im Text nur ihre Namen. Die Zahlen der Tabelle sind abgelesen."""
    tabelle = ['t', [[['Außenradius der Kurve (in m)', 1, 1], ['Breite mindestens (in m)', 1, 1]]], [[[a, 1, 1], [b, 1, 1]] for a, b in (('10,5 bis 12', '5,0'), ('über 12 bis 15', '4,5'), ('über 15 bis 20', '4,0'), ('über 20 bis 40', '3,5'), ('über 40 bis 70', '3,2'), ('über 70', '3,0'))]]
    bild = {n: ['b', kennung + '-' + n, 'Bild ' + n, x] for n, x in (('1', 'Kurve: Außenradius 10,50 m, Breite 5 m; davor und dahinter mindestens 11 m Übergangsbereich, Breite 3 m; Fahrspuren je 1,10 m, Zwischenraum 0,80 m'),
        ('2', 'Aufstellfläche entlang der Außenwand: Breite 3,50 m, Geländestreifen 2 m frei von Hindernissen, 8 m über die letzte Anleiterstelle hinaus; Abstand zur Außenwand 3 m bis 9 m bei Brüstungshöhe 8 m bis 18 m, 3 m bis 6 m ab 18 m'),
        ('3', 'Aufstellfläche rechtwinklig zur Außenwand: Breite 3,50 m, beidseitig Geländestreifen 1,25 m, Länge 11 m, Abstand zur Außenwand höchstens 1 m'), ('4', 'Bewegungsflächen 7 m x 12 m mit Übergangsbereichen von 4 m an weiterführenden Zufahrten'))}
    def um(inhalt):
        gefunden = []
        for a in inhalt:
            neu = []
            for k in a[2]:
                m = re.fullmatch(r'(?:Tabelle)?(?: und |, | )?(?:Bild (\d))?', k[1].strip()) if k[0] == 'p' else None
                if not m or not k[1].strip(): neu.append(k); continue
                if 'Tabelle' in k[1]: neu.append(tabelle); gefunden.append('t')
                if m[1]: neu.append(bild[m[1]]); gefunden.append(m[1])
            a[2] = neu
        if not gefunden: sys.exit(f'Flächen für die Feuerwehr {teil}: Bild oder Tabelle nicht gefunden')
        return inhalt
    return um


def flaechen_bw(nr, titel, alt, tabelle=False):
    """VwV Feuerwehrflächen: Die Bilder sind gescannt, darunter steht ihr Titel. Die Tabelle steht neben Bild 1 und kommt in Zeilen an."""
    def um(inhalt):
        for a in inhalt:
            i = next((i for i, k in enumerate(a[2]) if k[0] == 'p' and k[1].startswith(f'Bild {nr}: ')), None)
            if i is None: continue
            neu = [['b', f'bw-feuerwehr-{nr}', titel, alt]]; ab = i
            if tabelle:
                ab = next(j for j, k in enumerate(a[2]) if k[1].startswith('Außenradius der Kurve (m)')); t = ' '.join(k[1] for k in a[2][ab:i]).removeprefix('Außenradius der Kurve (m) Breite mind. (m) ')
                z = re.findall(r'((?:über )?[\d,]+(?: bis \d+)?) (\d,\d)(?: |$)', t); assert len(z) == 6 and ' '.join(' '.join(x) for x in z) == t, t
                neu.append(['t', [[['Außenradius der Kurve (m)', 1, 1], ['Breite mindestens (m)', 1, 1]]], [[[x, 1, 1], [y, 1, 1]] for x, y in z]])
            a[2][ab:i + 1] = neu; return inhalt
        sys.exit(f'VwV Feuerwehrflächen: Bild {nr} nicht gefunden')
    return um


def ohne_fussnote(pdf, dok):
    """In Hessen steht eine Fußnote auf neun Seiten in der Fußzeile, dort über den letzten Reihen der Tabelle: Beides läse sich als eins. Sie wird vorher herausgenommen
    und als Fußnote ihrer Seite gemerkt. fuss_heraus: (erste Seite, letzte Seite, ab dieser Höhe)"""
    von, bis, hoehe = dok['fuss_heraus']; dok['fuss'] = {}
    for s in pdf.pages[von - 1:bis]:
        raus = [c for c in s.chars if 7.5 < c['size'] < 8.6 and c['top'] > hoehe]; drin = {id(c) for c in raus}; m = re.match(r'(\d+) ?(\S.*)$', verbinde([z.text for z in zeilen(raus, s.page_number)]))
        if not m: raise SystemExit(f'S. {s.page_number}: keine Fußnote in der Fußzeile')
        dok['fuss'][s.page_number] = [gestellt(m[1], HOCH, ''), m[2]]; s.objects['char'] = [c for c in s.chars if id(c) not in drin]
    if len({tuple(x) for x in dok['fuss'].values()}) != 1: raise SystemExit('Die Fußnote in der Fußzeile lautet nicht auf jeder Seite gleich: ' + str(set(map(tuple, dok['fuss'].values()))))


ADRESSE = re.compile(r'(?:www\.|shop\.)\S+$|\.(?:de|eu|com|org)$')


def bezugsquellen(l, dok):
    """Wo es die Regeln gibt: Einträge in zwei Spalten, jeder schließt mit einer Adresse; was ohne Adresse abreißt, geht oben in der nächsten Spalte weiter."""
    bloecke = []; vor = None; noten = [['f', z[1] + ' ' + z[2]] for a, z in l if a == 'f']
    for a, z in l:
        if a == 'f': continue
        if a != 'z': raise SystemExit(f'Bezugsquellen: {a} statt einer Zeile')
        if vor is None or z.seite != vor.seite or not 0 <= z.oben - vor.unten < .8 * z.g: bloecke.append([])
        bloecke[-1].append(z.text); vor = z
    r = []
    for b in bloecke:
        if r and not ADRESSE.search(r[-1][-1]): r[-1] += b
        else: r.append(list(b))
    return [['a', '', [['p', verbinde(b)] for b in r] + noten]]


def anlage_he(l, dok):
    """Anlage zu § 63 HBO: Abschnitte I bis IV, darunter 1, 1.1, 1.10.1. Eine Nummer steht am linken Rand; eine fette Zeile ist die Überschrift ihrer Nummer."""
    wurzel = ['l', []]; pfad = [(0, wurzel)]; absatz = vorbehalt = None
    def leg_ab():
        nonlocal absatz
        if absatz: pfad[-1][1].append(['p', verbinde(absatz)])
        absatz = None
    vor = None
    for a, z in l:
        if a != 'z': raise SystemExit(f'Anlage zu § 63 HBO: {a} auf Seite {z}')
        m = re.match(r'(I{1,3}|IV|\d{1,2}(?:\.\d{1,2}){0,2}) +(\S.*)$', z.text) if z.x0 < dok['links'] + 8 and (z.fett or len(pfad) < 2 or pfad[1][1] is not vorbehalt) else None
        if m:
            leg_ab(); tiefe = 1 if m[1][0] == 'I' else 2 + m[1].count('.')
            while pfad[-1][0] >= tiefe: pfad.pop()
            ziel = pfad[-1][1]
            if tiefe > 1 and (not ziel or ziel[-1][0] != 'l'): ziel.append(['l', []])
            liste = ziel[1] if tiefe == 1 else ziel[-1][1]
            punkt = [m[1], []]; liste.append(punkt); pfad.append((tiefe, punkt[1])); absatz = [m[2]]
            if m[1] == 'IV': vorbehalt = punkt[1]  # dort steht Text am Rand; eine Nummer ist fett
        elif absatz and not (vor.fett and not z.fett and z.x0 < dok['links'] + 8): absatz.append(z.text)
        else: leg_ab(); absatz = [z.text]
        vor = z
    leg_ab(); return [['a', '', [wurzel]]]


def hessen(k):
    """Die Broschüre setzt Sternchen an Stellen, die nur bis zu einem Tag gelten: Der Satz dazu wird eine Fußnote. Aus der Zeile «11. a) …» wird ein Unterpunkt,
    aus «Unter- geordnete» wieder ein Wort, aus einem hochgestellten Zeichen eine Satznummer."""
    if k[0] == 'p':
        k[1] = re.sub(r'(?<=[a-zäöüß])- (?=[A-ZÄÖÜ])', '-', k[1]); k[1] = re.sub(r'(?<=[a-zäöüß])- (?!und |oder |noch |bzw|sowie |als |bis )(?=[a-zäöüß])', '', k[1])
        k[1] = re.sub(r'(?:^|(?<=[.;:] ))([¹²³])(?=[A-ZÄÖÜ§])', lambda m: '⟨' + str('¹²³'.index(m[1]) + 1) + '⟩', k[1]); k[1] = re.sub(r'(?<=[.;:])⟨(?=\d+⟩)', ' ⟨', k[1]); return
    kinder = k[2] if k[0] == 'a' else None
    if k[0] == 'l':
        for punkt in k[1]:
            erste = punkt[1][0] if punkt[1] else None
            if erste and erste[0] == 'p' and erste[1].startswith('a) ') and len(punkt[1]) > 1 and punkt[1][1][0] == 'l' and punkt[1][1][1][0][0] == 'b)': punkt[1][1][1].insert(0, ['a)', [['p', erste[1][3:]]]]); punkt[1].pop(0)
            for x in punkt[1]: hessen(x)
    if kinder is not None:
        for i, x in reversed(list(enumerate(kinder))):
            m = re.match(r'\* \((gültig bis [\d.]+)\)\s*(.*)$', x[1]) if x[0] == 'p' else None
            if m: kinder[i:i + 1] = [['p', m[2]]] if m[2] else []; kinder.append(['f', '* ' + m[1]])
        for x in kinder: hessen(x)


def noten_mv(text, absatz):
    """Eine Fußnote am Ende eines Absatzes: beschlossen, aber noch ohne Tag des Inkrafttretens."""
    def f(inhalt):
        a = [a for a in inhalt if a[1] == absatz]
        if len(a) != 1: raise SystemExit(f'Absatz {absatz} steht {len(a)}-mal da')
        a[0][2].append(['f', text]); return inhalt
    return f


def klima_mv(inhalt):
    """§ 86 Abs. 1 LBauO M-V: Der Satz aus Artikel 5 des Gesetzes vom 8. Juli 2026 (GVOBl. M-V S. 659, 668) steht noch nicht in der Ausgabe des Ministeriums."""
    k = next(a for a in inhalt if a[1] == '1')[2]; i = next(i for i, x in enumerate(k) if x[0] == 'l' and x[1][-1][0] == '7.')
    k.insert(i + 1, ['p', 'Anforderungen nach Satz 1 Nummer 1 und 7 sollen auch zur Erreichung von Klimaschutz- und Klimaanpassungszielen beitragen.']); return inhalt


def ab_2027_mv(teile):
    """Artikel 2 des Gesetzes vom 26. Mai 2026 (GVOBl. M-V S. 522): § 1 Abs. 1 Satz 3 ab dem 14. Januar 2027."""
    t = next(t for t in teile if t['schluessel'] == '1'); t = json.loads(json.dumps({'schluessel': t['schluessel'], 'nr': benannt(t['nr']), 'titel': t['titel'], 'gliederung': t['gliederung'], 'inhalt': t['inhalt']})); k = t['inhalt'][0][2][0]; vor, nach = k[1].split(' Ferner gilt es für Windenergieanlagen oder Maschinen, soweit ')
    if not nach.endswith('abgedeckt sind.'): raise SystemExit('§ 1: ' + nach)
    k[1] = vor + ' Ferner gilt es für Windenergieanlagen oder Maschinen, soweit für sie die Konformität mit den Anforderungen der Verordnung (EU) 2023/1230 durch eine EU-Konformitätserklärung und ein CE-Zeichen nachgewiesen ist.'
    return [{'ab': '2027-01-14', 'vom': '2026-05-26', 'fundstelle': 'GVOBl. M-V S. 522', 'titel': 'Gesetz vom 26. Mai 2026, Artikel 2', 'teile': [t]}]


def umwehrung_mv(inhalt):
    """§ 38 Abs. 4 LBauO M-V: Die Höhen stehen in einer eigenen Spalte rechts, neben der ersten Zeile der Nummer; gelesen werden sie nach ihr."""
    def um(k):
        if k[0] == 'p' and 'begehbaren De- 0,90 m, cken' in k[1]:
            um.da = True
            k[1] = k[1].replace('De- 0,90 m, cken', 'Decken') + ' 0,90 m,'
        elif k[0] == 'l':
            for _, n in k[1]:
                for x in n: um(x)
    um.da = False
    for a in inhalt:
        for k in a[2]: um(k)
    if not um.da: sys.exit('LBauO M-V § 38 Abs. 4: Die Spalte mit den Höhen steht nicht mehr so da')
    return inhalt


def bverl_2(inhalt):
    """«§ 15 | (2) HVBG»: Die Klammer am Zeilenanfang ist kein neuer Absatz."""
    a, b = inhalt; vor = next(k for k in reversed(a[2]) if k[0] == 'p')
    if b[1] != '2' or not b[2][0][1].startswith('HVBG'): raise SystemExit('Nr. 2: ' + str(b)[:200])
    vor[1] += ' (2) ' + b[2][0][1]; a[2] += b[2][1:]; return [a]


def bverl_25(inhalt):
    for a in inhalt:
        if a[1]: a[2] = [['p', ' '.join(k[1] for k in a[2])]] if all(k[0] == 'p' for k in a[2]) else a[2]
    return inhalt


def rettungswegen(inhalt):
    """§ 12: «Rettungs-wegen», ein Trennstrich mitten in der Zeile."""
    p = inhalt[0][2][0]
    if p[1].count('Rettungs-wegen') != 1: raise SystemExit('§ 12: kein «Rettungs-wegen»')
    p[1] = p[1].replace('Rettungs-wegen', 'Rettungswegen'); return inhalt


def teil_sieben(teile, vorn='', teil='Teil 7 Schlussvorschriften'):
    """Versammlungsstättenrichtlinie: Über § 47 fehlt im Blatt «Teil 7» (das Inhaltsverzeichnis nennt ihn); nur «Schlussvorschriften» steht da. vorn: im Anhang der Liste."""
    k = next(t for t in teile if t['schluessel'] == vorn + '46')['inhalt'][-1][2]
    if k[-1] != ['p', 'Schlussvorschriften']: raise SystemExit(f'§ 46: {k[-1]}')
    del k[-1]
    for t in teile:
        if t['schluessel'] in (vorn + '47', vorn + '48'): t['gliederung'] = t['gliederung'][:-1] + [teil]


def toiletten(inhalt):
    """§ 12 Versammlungsstätten: Die Tafel steht ohne Linien da."""
    for _, _, k in inhalt:
        i = next((n for n, x in enumerate(k) if x[0] == 'p' and x[1].startswith('Besucherplätze Damen')), None)
        if i is None: continue
        kopf = k[i][1].split(); werte = re.findall(r'((?:bis|über) \d[\d ]*?(?: je weitere 100)?) (\d+(?:,\d)?) (\d+(?:,\d)?) (\d+(?:,\d)?)(?= |$)', k[i + 1][1])
        if len(kopf) != 6 or len(werte) != 4: raise SystemExit(f'§ 12: {kopf} {werte}')
        eins = lambda t: [t, 1, 1]; k[i:i + 2] = [['t', [[['Besucherplätze', 1, 2], eins(kopf[1]), [kopf[2], 2, 1]], [eins(x) for x in kopf[3:]]], [[eins(x) for x in w] for w in werte]]]; return inhalt
    raise SystemExit('§ 12: keine Tafel der Toiletten')


def lueftung_2_1(inhalt):
    """Tabelle 1 der Richtlinie zur Lüftung fensterloser Räume steht ohne Linien da; hier als Tabelle, Zahl für Zahl wie gelesen."""
    a = inhalt[0]; alt = ' '.join(text_von(k) for k in a[2]); zeilen_ = [('Küche: Grundlüftung', '40', '60'), ('Küche: Stoßlüftung', '200', '200'), ('Kochnische', '40', '60'), ('Bad (auch mit WC)', '40', '60'), ('Toilettenraum', '20', '30')]
    for n, x, y in zeilen_:
        if f"{n.split(': ')[-1]} {x} {y}" not in alt: sys.exit(f'Lüftung fensterloser Räume: «{n}» steht nicht mehr so da')
    fuss = a[2][-1][1]; m = re.match(r'⟨1⟩(.*?) ⟨2⟩(.*)$', fuss)
    a[2] = [a[2][0], ['t', [[['Fensterloser Raum: Luftvolumenstrom in m³/h', 1, 1], ['Betriebsfall A¹', 1, 1], ['Betriebsfall B²', 1, 1]]], [[[c, 1, 1] for c in z] for z in zeilen_]], ['f', '¹ ' + m[1]], ['f', '² ' + m[2]]]
    return inhalt


def industrie_6_2(inhalt):
    """Tabelle 2 der Industriebaurichtlinie: Die Spaltenlinien des Kopfs fehlen in der Datei; der Kopf steht hier so, wie ihn die Seite zeigt."""
    for a in inhalt:
        for k in a[2]:
            if k[0] == 't' and 'Anzahl der oberirdischen Geschosse' in json.dumps(k, ensure_ascii=False):
                z = [x for x in k[1] + k[2] if len(x) == 11 and x[0][0].strip() in '12345678' and x[0][0].strip()]; assert len(z) == 8 and all(len(x) == 11 for x in z), [len(x) for x in z]
                for x in z:
                    for c in x: c[0] = re.sub(r'(?<= )(\d)\)', lambda m: gestellt(m[1], HOCH, '') + '⁾', c[0])
                k[1] = [[['', 1, 4], ['Sicherheitskategorie', 1, 3], ['Anzahl der oberirdischen Geschosse', 9, 1]], [['1', 2, 1], ['2', 3, 1], ['3', 2, 1], ['4', 1, 1], ['5', 1, 1]],
                    [['Feuerwiderstandsfähigkeit und Brandverhalten von Baustoffen der tragenden und aussteifenden Bauteile', 9, 1]], [[str(n), 1, 1] for n in range(1, 11)]]; k[2] = z; return inhalt
    sys.exit('Industriebaurichtlinie: Tabelle 2 nicht gefunden')


def industrie_bw(inhalt):
    """Dieselbe Tabelle in Baden-Württemberg; in Fußnote 3 beginnt eine Zeile mit der Ziffer «2» und sah aus wie die nächste Fußnote."""
    inhalt = industrie_6_2(inhalt)
    for a in inhalt:
        for i, k in enumerate(a[2]):
            if k[0] == 'f' and k[1].endswith('§ 27c Absatz 2 Nr.'): assert a[2][i + 1][1].startswith('² LBO eine'); k[1] += ' 2' + a[2].pop(i + 1)[1][1:]; return inhalt
    sys.exit('Industriebaurichtlinie BW: Fußnote 3 nicht gefunden')


def loeschwasser_be(inhalt):
    """Löschwasser-Rückhaltung, Nr. 1: Die Fußnoten 4 bis 6 sind so groß wie der Text und kamen als ein Absatz."""
    k = next(a[2] for a in inhalt if a[1] == '1.6'); noten = re.fullmatch(r'⁴ \) (Die Parameter .*) ⟨5⟩(Nicht zur Brandausbreitung .*) ⁶ (veröffentlicht im .*)', k[-1][1])
    if len(k) != 2 or not noten: sys.exit('Löschwasser-Rückhaltung Nr. 1.6 liest sich anders: ' + str(k)[:200])
    k[1:] = [['f', z + ' ' + x] for z, x in zip('⁴⁵⁶', noten.groups())]; return inhalt


def schnee_ni(inhalt):
    """Zuordnung der Schneelastzonen nach Verwaltungsgrenzen in Niedersachsen: Die Tafel steht ohne Linien da, auf zwei Seiten."""
    kopf = 'Stadt, Region, Landkreis (LK) Schneelastzonen'; k = next(x[1] for a in inhalt for l in a[2] if l[0] == 'l' for x in l[1] if any(y == ['p', kopf] for y in x[1])); i = k.index(['p', kopf]); r = []; offen = ''
    for x in k[i + 1:]:
        if x[0] != 'p': break
        m = re.match(r'(.*) (>?\d(?:[¹²³]⁾)?)\.?$', (offen + ' ' + x[1].replace(' ' + kopf, '')).strip())
        if m: r.append([[m[1], 1, 1], [m[2], 1, 1]]); offen = ''
        else: offen = (offen + ' ' + x[1]).strip()
    if offen or len(r) != 50 or r[0][0][0] != 'Stadt Braunschweig' or r[-1][0][0] != 'LK Wolfenbüttel': sys.exit(f'Schneelastzonen in Niedersachsen: {len(r)} Zeilen, offen «{offen[:80]}», zuletzt {r[-1:]}')
    n = next((n for n, x in enumerate(k[i + 1:]) if x[0] != 'p'), len(k) - i - 1); k[i:i + 1 + n] = [['t', [[['Stadt, Region, Landkreis (LK)', 1, 1], ['Schneelastzonen', 1, 1]]], r]]; return inhalt


def loeschwasser_hinweis(inhalt):
    """Löschwasser-Rückhaltung: Die Fußnoten 7 und 8, «Hinweis: …», sind so groß wie der Text und kamen als Absatz."""
    n = 0
    for a in inhalt:
        for k in a[2]:
            if k[0] == 'p' and (m := re.match(r'⟨([78])⟩(Hinweis: .*)$', k[1])): k[:] = ['f', gestellt(m[1], HOCH, '') + ' ' + m[2]]; n += 1
        a[2].sort(key=lambda k: k[0] == 'f')
    if n != 1: sys.exit(f'Löschwasser-Rückhaltung: {n} Hinweise statt einem')
    return inhalt


def industrie_rp(inhalt):
    """Dieselbe Tabelle in Rheinland-Pfalz, mit eigenen Zahlen; in Fußnote 4 beginnt eine Zeile mit «10 cm», die keine Fußnote 10 ist."""
    inhalt = industrie_6_2(inhalt)
    if not any(k[0] == 'f' and k[1].startswith('⁴ ') and ' von 10 cm x 10 cm und in allen anderen Fällen ' in k[1] for a in inhalt for k in a[2]): sys.exit('Industriebaurichtlinie RP: Fußnote 4 liest sich anders')
    return inhalt


def industrie_7_5_rp(inhalt):
    """Fußnote 2 zu Tabelle 7: Der erste Strich steht zwischen zwei Zeilen und zerriss den Satz; «Zwischenwerte …» hing am letzten Strich."""
    k = inhalt[-1][2]; i = next(i for i, x in enumerate(k) if x[0] == 'l' and x[1][-1][0] == '2)'); note = k[i][1][-1][1]
    satz = note[0][1].split(' bei denen je höchstens 200 m² '); eins, zwei = satz[1].split(' angeordnet wird, je höchstens 1.600 m² ') if len(satz) == 2 else ('', '')
    letzter = note[1][1].pop()[1][0]
    if ' 1,5 m² - aerodynamisch ' not in eins or letzter[1] != 'Zwischenwerte dürfen linear interpoliert werden.' or len(note[1][1]) != 2: sys.exit('Industriebaurichtlinie RP: Fußnote 2 zu Tabelle 7 liest sich anders')
    note[0][1] = satz[0] + ' bei denen'; note[1][1][:0] = [['–', [['p', 'je höchstens 200 m² ' + eins.replace('m² - aero', 'm² aero') + ' angeordnet wird,']]], ['–', [['p', 'je höchstens 1.600 m² ' + zwei]]]]
    k.insert(i + 1, letzter); return inhalt


def getrennt(muster):
    """«zu 1) … zu 2) …»: Was in der Richtlinie untereinander steht, steht auch hier untereinander."""
    def um(inhalt):
        n = 0
        for a in inhalt:
            neu = []
            for k in a[2]:
                x = re.split(muster, k[1]) if k[0] == 'p' else []
                neu += [['p', y] for y in x] if len(x) > 1 else [k]; n += len(x) > 1
            a[2] = neu
        if not n: sys.exit(f'«{muster}» kommt nicht vor')
        return inhalt
    return um


def anlage_dba(teile):
    """Die Anlage der Druckbelüftungsanlagen-Richtlinie: Ihr Titel stand als erster Satz darin; unter der Formel steht je Zeile eine Größe."""
    t = teile[-1]; k = t['inhalt'][0][2]; m = re.match(r'zu Abschnitt 3\.2 (Druckbelüftungsanlagen in Sicherheitstreppenräumen)(?: (.*))?$', k[0][1])
    if t['schluessel'] != 'anlage' or not m: sys.exit('Druckbelüftungsanlagen-Richtlinie: Anlage nicht gefunden')
    t['titel'] = m[1] + ' (zu Abschnitt 3.2)'; k[:1] = [['p', m[2]]] if m[2] else []
    if sum(x[0] == 'p' and re.match(r'(?:LB = lichte|LH = lichte|A_geo = geometrisch)', x[1]) is not None for x in t['inhalt'][0][2]) != 3: sys.exit('Druckbelüftungsanlagen-Richtlinie: Die Größen unter der Formel stehen nicht mehr untereinander')


def schacht_ni(inhalt):
    """Das letzte Blatt der Lüftungsanlagen-Richtlinie steht quer im Heft: Die Zeichnung ist ein gedrehter Ausschnitt, die Tabelle darunter ist abgeschrieben (auch «L 30/60/9», so steht es dort)."""
    p = lambda *l: '\n'.join('▪ ' + x for x in l); k = 'F 30/60/90, L 30/60/90 oder gleichwertige Klassifizierung'; q1000 = 'Querschnitt maximal 1000 cm²'; q350 = 'Querschnitt maximal 350 cm²'; nb = 'aus nichtbrennbaren Baustoffen'
    zeilen = [['Schacht:', p(k.replace('L 30/60/90', 'L 30/60/9'), q1000), p(k, q1000), p(k, 'Querschnitt beliebig, auch > 1000 cm²', 'Mörtelverguss des freien Schachtquerschnittes mindestens 100 mm dick')],
        ['Hauptleitung:', 'Schacht = Hauptleitung', p('Querschnitt ohne Begrenzung, unter Beachtung des zulässigen Schachtquerschnittes,', 'Stahlblech'), p(q1000 + ',', 'Stahlblech')],
        ['Absperrvorrichtung:', p('Im Wesentlichen ' + nb + ',', q350), p('Im Wesentlichen ' + nb + ',', q350), p('brennbare Baustoffe auch für wesentliche Teile der Absperrvorrichtung zulässig,', q350)],
        ['Anschlussleitung:', '----', p(nb), p(nb)], ['Weitere Installationen', p('nicht zulässig'), p('nicht zulässig'), p('nur ' + nb + ' und', 'nur für nichtbrennbare Medien')]]
    inhalt[-1][2] += [['p', '6.3 Schachtlösung für Lüftungsanlagen nach DIN 18017-3:2009-09'], ['b', 'ni-luear-quer', 'Bild 6.3.1 Bild 6.3.2 Bild 6.3.3', '6.3.1: Der Schacht ist die Hauptleitung, mit Absperrvorrichtung. 6.3.2: Hauptleitung im Schacht, Anschlussleitung mit Absperrvorrichtung. 6.3.3: Hauptleitung und weitere Installationen im Schacht, Mörtelverguss min. 100 mm, Anschlussleitung mit Absperrvorrichtung'],
        ['t', [[['', 1, 1]] + [[f'Bild 6.3.{n}', 1, 1] for n in (1, 2, 3)]], [[[z, 1, 1] for z in r] for r in zeilen]]]
    return inhalt


def und_13(inhalt):
    """«(Abschnitte 2 und / 13) als Fahrspuren»: Die zweite Zeile beginnt mit «13)» und sah aus wie ein Punkt einer Aufzählung."""
    k = inhalt[0][2]
    if len(k) != 2 or k[1][0] != 'l' or k[1][1][0][0] != '13)' or not k[0][1].endswith('(Abschnitte 2 und'): sys.exit('Feuerwehrflächen RP: Nr. 4 liest sich anders')
    k[0][1] += ' 13) ' + k[1][1][0][1][0][1]; del k[1]; return inhalt


def halbe_noten(teile):
    """«3.000 ³)»: In den Tabellen ist manchmal nur die Zahl hochgestellt, nicht die Klammer."""
    def geh(k):
        for x in k:
            if x[0] == 'a': geh(x[2])
            elif x[0] == 'l': [geh(y[1]) for y in x[1]]
            elif x[0] == 't':
                for zelle in (c for z in x[1] + x[2] for c in z): zelle[0] = re.sub(r'(?<=[⁰¹²³⁴⁵⁶⁷⁸⁹])\)', '⁾', zelle[0]).replace('nichtbrenn-\nbaren', 'nichtbrennbaren')
    for t in teile: geh(t['inhalt'])


def kurven_rp(inhalt):
    """Feuerwehrflächen, Tabelle 1: Die Zeilen haben keine Linien und kommen als eine an. Gesetzt und an den Worten der Seite geprüft."""
    for a in inhalt:
        for i, k in enumerate(a[2]):
            if k[0] != 't': continue
            alt = re.sub(r'\s+', ' ', ' '.join(c[0] for z in k[1] + k[2] for c in z)); links = ['10,5 bis 12', 'über 12 bis 15', 'über 15 bis 20', 'über 20 bis 40', 'über 40 bis 70', 'über 70']; rechts = ['5,0', '4,5', '4,0', '3,5', '3,2', '3,0']
            if Counter(alt.split()) != Counter(' '.join(['Außenradius der Kurve (in m) Breite mindestens (in m)'] + links + rechts).split()): sys.exit('Feuerwehrflächen RP: Tabelle 1 liest sich anders: ' + alt)
            a[2][i] = ['t', [[['Außenradius der Kurve (in m)', 1, 1], ['Breite mindestens (in m)', 1, 1]]], [[[x, 1, 1], [y, 1, 1]] for x, y in zip(links, rechts)]]; return inhalt
    sys.exit('Feuerwehrflächen RP: Tabelle 1 nicht gefunden')


def buchstabe_a(inhalt):
    """Holzbau 4.3: Der erste der Buchstaben a bis e hängt am Absatz davor."""
    for a in inhalt:
        for i, x in enumerate(a[2]):
            if x[0] == 'p' and ' a. ⟨1⟩Anstelle' in x[1]: vor, nach = x[1].split(' a. ⟨1⟩Anstelle', 1); a[2][i:i + 1] = [['p', vor], ['p', 'a. ⟨1⟩Anstelle' + nach]]; return inhalt
    raise SystemExit('Holzbau 4.3: Buchstabe a nicht gefunden')


def bezuege_bw(inhalt):
    """Wie die Anhänge des Musters in Baden-Württemberg zu lesen sind: eine Tabelle in zwei Hälften, deren Zeilen wie Fußnoten aussehen. Sie wird gesetzt und geprüft."""
    paare = [('MBO', 'LBO'), ('§ 3 MBO', '§ 3 Absatz 1 LBO'), ('§ 16a MBO', '§ 16a LBO'), ('§ 17 MBO', '§ 17 LBO'), ('§ 26 Abs. 1 Satz 2 MBO', '§ 26 Absatz 1 Satz 2 LBO'), ('§ 28 Abs. 3 Satz 1 MBO', '§ 27a Absatz 3 Satz 1 und 2 LBO'),
        ('§ 28 Abs. 3 Satz 1 Halbsatz 2 MBO', '§ 27a Absatz 3 Satz 2 LBO'), ('§ 28 Abs. 4 in Verbindung mit Abs. 5 MBO', '§ 27a Absatz 4 in Verbindung mit Absatz 5 LBO'), ('§ 30 Abs. 7 MBO', '§ 27c Absatz 8 LBO'), ('§ 30 Abs. 7 Satz 1 MBO', '§ 27c Absatz 8 Satz 1 LBO'),
        ('§ 32 Abs. 2 MBO', '§ 27e Absatz 2 LBO'), ('§ 35 Abs. 5 MBO', '§ 28a Absatz 5 LBO'), ('', ''), ('§ 36 Abs. 6 MBO', '§ 28b Absatz 7 LBO'), ('§ 39 Abs. 2 MBO', '§ 29 Absatz 4 LBO'), ('§ 39 Abs. 2 Satz 2 MBO', '§ 29 Absatz 4 Satz 2 LBO'),
        ('§ 39 Abs. 3 Satz 1 MBO', '§ 29 Absatz 5 Satz 1 LBO'), ('Muster-Verkaufsstättenverordnung', 'Verkaufsstättenverordnung (VkVO)'), ('Muster-Verwaltungsvorschrift Technische Baubestimmungen (MVV TB)', 'Verwaltungsvorschrift Technische Baubestimmungen (VwV TB)')]
    k = inhalt[-1][2]; i = next(i for i, x in enumerate(k) if x[0] == 'f' and re.match(r'\*\)? Diese technischen Regeln', x[1])); alt = k[i:]; hinweis = re.search(r'Hinweis: (Ein Brandschutznachweis.*)$', next(x[1] for x in alt if 'Hinweis: ' in x[1]))[1]
    worte = lambda t: Counter(re.findall(r'\w+', t.replace('Absattz', 'Absatz').replace('verordnung verordnung', 'verordnung verordnung')))
    da = worte(' '.join(re.sub(r'^[⁰¹²³⁴-⁹]+ ', '', x[1]) for x in alt[1:]).replace('Hinweis: ' + hinweis, '').replace('Muster-Verkaufsstätten- Verkaufsstättenverordnung verordnung', 'Muster-Verkaufsstättenverordnung Verkaufsstättenverordnung').replace(' 13', ' '))
    if da != worte(' '.join(a + ' ' + b for a, b in paare)): raise SystemExit(f'Bezüge: {da - worte(" ".join(a + " " + b for a, b in paare))} {worte(" ".join(a + " " + b for a, b in paare)) - da}')
    k[i:] = [['p', '*) ' + re.sub(r'^\*\)? ', '', alt[0][1]).replace(' Zeile Muster-Vorschrift Landes-Vorschrift', '')], ['t', [[['Zeile', 1, 1], ['Muster-Vorschrift', 1, 1], ['Landes-Vorschrift', 1, 1]]], [[[str(n), 1, 1], [a, 1, 1], [b, 1, 1]] for n, (a, b) in enumerate(paare, 1)]], ['p', 'Hinweis: ' + hinweis]]
    return inhalt


def schachtloesung(inhalt):
    """Unter den Bildern 6.3.1 bis 6.3.3 steht eine Tabelle; im Muster zerreißt sie. Sie wird gesetzt und Wort für Wort an dem geprüft, was auf der Seite steht."""
    p = lambda *l: '\n'.join('▪ ' + x for x in l); klasse = 'F30/F60/F90 oder L30/L60/L90'; q350 = 'Querschnitt maximal 350 cm²'; nb = 'aus nichtbrennbaren Baustoffen'
    zeilen = [['Schacht:', p(klasse, 'Querschnitt maximal 1000 cm²'), p(klasse, 'Querschnitt maximal 1000 cm²'), p(klasse, 'Querschnitt beliebig, auch > 1000 cm²', 'Mörtelverguss des freien Schachtquerschnitts mindestens 100 mm dick')],
        ['Hauptleitung:', 'Schacht = Hauptleitung', p('Querschnitt ohne Begrenzung, unter Beachtung des zulässigen Schachtquerschnittes,', 'Stahlblech'), p('Querschnitt maximal 1000 cm²,', 'Stahlblech')],
        ['Absperrvorrichtung:', p('Im Wesentlichen ' + nb + ',', q350), p('Im Wesentlichen ' + nb + ',', q350), p('brennbare Baustoffe auch für wesentliche Teile der Absperrvorrichtung zulässig,', q350)],
        ['Anschlussleitung:', '----', p(nb), p(nb)], ['Weitere Installationen', p('nicht zulässig'), p('nicht zulässig'), p('nur ' + nb + ' und', 'nur für nichtbrennbare Medien')]]
    neu = ['t', [[['', 1, 1]] + [[f'Bild 6.3.{n}', 1, 1] for n in (1, 2, 3)]], [[[z, 1, 1] for z in r] for r in zeilen]]
    i = next(i for i, x in enumerate(inhalt[0][2]) if x[0] == 'b' and 'Bild 6.3.1' in x[2]); weg = inhalt[0][2][i + 1:]
    def worte(k):
        for x in k:
            if isinstance(x, list): yield from worte(x)
            elif isinstance(x, str) and len(x) > 1: yield from re.findall(r'[A-Za-zÄÖÜäöüß]{2,}|\d+', x.replace('Absperrvorrichtung', 'Absperr vorrichtung').replace('Schachtquerschnittes', 'Schachtquerschnitts'))
    da, soll = Counter(worte(weg)), Counter(worte(neu[2]))
    if da != soll: raise SystemExit(f'Bild 6.3: {da - soll} {soll - da}')
    inhalt[0][2][i + 1:] = [neu]
    return inhalt


def zusammen(teile, dok):
    r = []; tief = dok.get('tiefe', 1)
    for i, t in enumerate(teile):
        kinder = 'zahl' in t and any(x['nr'].startswith(t['nr'] + '.') for x in teile[i + 1:i + 2])
        if t['stufe'] > tief and r:
            ziel = r[-1]; inhalt = t['inhalt'] or [['a', '', []]]; erster = inhalt[0]
            # 3.1.1 steht im Abschnitt 3.1, mit seiner Nummer und Überschrift
            if erster[1]: ziel['inhalt'].append(['a', t.get('zahl', t['nr']), [['p', t['titel']]]]); ziel['inhalt'] += inhalt
            else: ziel['inhalt'].append(['a', t.get('zahl', t['nr']), [['p', t['titel']]] + erster[2]]); ziel['inhalt'] += inhalt[1:]
            ziel['zeilen'] += t['zeilen']; continue
        if not t['inhalt'] and kinder and t['stufe'] < tief: continue
        r.append(t)
    return r


def benannt(nr):
    """Wie man die Stelle nennt: «Nr. 5.2», «Nr. A 2.2.1», «Nr. A.1.3», «Anhang 4 Nr. 1.1»; Paragrafen, Anlagen und Darstellungen heißen, wie sie heißen."""
    if re.match(r'\d|[A-D][ .]?\d', nr): return 'Nr. ' + nr
    return re.sub(r'^(Anhang (?:(?:HE )?\d+|[A-C])), (\d.*)$', r'\1 Nr. \2', nr)


def betreff(t):
    """Eine Anlage, deren Überschrift im Text steht («Zur bauaufsichtlichen Richtlinie …», «– gestrichen in den BayTB –»): Sie wird ihr Titel."""
    k = t['inhalt'][0] if t['inhalt'] else None
    if t['titel'] or not t['nr'].startswith('Anlage') or not k or k[0] != 'a' or k[1] or not k[2] or k[2][0][0] != 'p': return
    x = k[2][0][1]
    if len(x) > 160 or not (re.match(r'Zu[mr]? ', x) and x[-1] not in '.:' or re.search(r'gestrichen|nicht besetzt', x)): return
    t['titel'] = x.strip(' –-'); k[2] = k[2][1:]
    if not k[2]: t['inhalt'] = t['inhalt'][1:]


def berichtige(teile, liste):
    """Wo die Ausgabe des Ministeriums vom Gesetz- und Verordnungsblatt abweicht, gilt das Blatt: (Paragraf, steht da, richtig). Jede Stelle genau einmal (oder so oft, wie die vierte Angabe sagt), sonst bricht es ab."""
    for par, alt, neu, *mal in liste:
        t = next(t for t in teile if t['schluessel'] == par); n = 0
        def geh(k):
            nonlocal n
            for i, x in enumerate(k):
                if isinstance(x, list): geh(x)
                elif isinstance(x, str) and alt in x: n += x.count(alt); k[i] = x.replace(alt, neu)
        titel = [t['titel']]; geh(titel); t['titel'] = titel[0]; geh(t['inhalt'])
        if n != (mal[0] if mal else 1): raise SystemExit(f'{par}: «{alt[:60]}» steht {n}-mal da')


def ausgabe(kennung, dok, teile):
    for t in teile: betreff(t)
    def ueberall(k):  # «A n h a n g  2»: ein Wort, das überall gesperrt gedruckt ist
        for i, x in enumerate(k):
            if isinstance(x, list): ueberall(x)
            elif isinstance(x, str):
                for muster, dafuer in dok['ersetzen']: k[i] = x = re.sub(muster, dafuer, x)
    if dok.get('ersetzen'): [ueberall(t['inhalt']) for t in teile]
    summe(teile); berichtige(teile, dok.get('berichtigt', ())); anziehen(teile, dok.get('anziehen', ())); absetzen(teile, dok.get('absetzen', ()))
    if dok['art'] == 'tb':  # Teil D zählt seine Bauprodukte auf; zwei kurze stehen im Blatt so dicht, dass sie als ein Absatz ankommen
        zeichen_tb(teile)
        if kennung != 'bund-mvvtb': brueche(teile)
        for t in teile:
            if not t['schluessel'].startswith('d-'): continue
            for a in t['inhalt']:
                if a[0] == 'a': a[2][:] = [y for x in a[2] for y in ([['p', z] for z in re.split(r' (?=D 2\.2\.\d\.\d+ [A-ZÄÖÜ„-])', x[1])] if x[0] == 'p' else [x])]
    if dok.get('nach'): dok['nach'](teile)
    if dok['art'] == 'tb' and kennung != 'bund-mvvtb': ohne_inhalt(teile); nach_muster(teile)
    if dok['art'] == 'tb': noten_unter_tabellen(teile)
    if dok['art'] == 'tb': reste(teile); absaetze_trennen(teile, dok.get('absaetze_trennen'))
    ohne_absatz(teile, dok.get('ohne_absatz', ())); noten_aus_absatz(teile, dok.get('noten_absatz', ())); titel_fest(teile, dok.get('titel_fest', {}))
    for t in teile:
        ohne_unterschrift(t['inhalt']); ordne(t['inhalt'])
        t['gliederung'] = [re.sub(r'(?<![\s/]m)(?<![cdk]m)(?<=[a-zäöüß)])(?:[¹²³⁰⁴-⁹]+⁾?|\*\)?|[ᵃ-ᵏ])', '', g) for g in t.get('gliederung') or []]  # Fußnotenzeichen gehören zur Überschrift, nicht zur Gliederung
    return {'giltAb': dok.get('giltAb', ''), 'stand': dok.get('stand', ''), 'quelle': dok.get('quelle', ''), **({'lesung': dok['lesung']} if dok.get('lesung') else {}), 'teile': [{'schluessel': t['schluessel'], 'nr': benannt(t['nr']), 'titel': t['titel'], 'gliederung': t['gliederung'], 'inhalt': t['inhalt']} for t in teile], **({'kuenftig': dok['kuenftig'](teile)} if dok.get('kuenftig') else {})}


def ohne_unterschrift(k):
    """Die Unterschrift eines Bildes steht am Bild; ihre letzte Zeile bleibt kein Absatz darunter («(parallelen) Rand.»)."""
    nur = lambda x: re.sub(r'[\W_]+', '', x).lower()
    for i in range(len(k) - 1, 0, -1):
        a, b = k[i - 1], k[i]
        if isinstance(a, list) and isinstance(b, list) and a and b and a[0] == 'b' and b[0] == 'p' and len(nur(b[1])) > 3 and nur(a[2]).endswith(nur(b[1])): del k[i]
    for x in k:
        if isinstance(x, list): ohne_unterschrift(x)


def noten_aus_absatz(teile, ganze=()):
    """Unter einer Tabelle stehen Erläuterungen, deren Zeichen so groß ist wie der Text («a Nichtbrennbare …», «1 In Deutschland …»): Steht es hochgestellt in der Tabelle, sind es Fußnoten."""
    for t in teile:
        for a in t['inhalt']:
            tab = ''
            for i, x in enumerate(a[2]):
                if x[0] == 't': tab = ' '.join(c[0] for z in x[1] + x[2] for c in z); continue
                m = re.match(r'([a-k]|[1-9])\)? (?=[A-ZÄÖÜ])', x[1]) if tab and x[0] == 'p' else None
                if m and (z := ABC.get(m[1]) or gestellt(m[1], HOCH, '')) in tab: a[2][i] = ['f', z + ' ' + x[1][m.end():]]
                elif x[0] != 'f': tab = ''
            if t['schluessel'] in ganze:  # «8 Die Anforderungen gelten … 9 Bei Einsatz …»: Die Ziffern stehen klein über ihrer Zeile, die Fußnoten laufen in einen Absatz zusammen.
                a[2][:] = [y for x in a[2] for y in ([['f', gestellt(z[1], HOCH, '') + ' ' + z[2]] for z in re.finditer(r'(\d{1,2}) (.+?)(?= \d{1,2} [A-ZÄÖÜ]|$)', x[1])] if x[0] == 'p' and re.match(r'\d{1,2} [A-ZÄÖÜ]', x[1]) else [x])]


def absaetze_trennen(teile, vorn):
    """Beherbergungsstättenrichtlinie im Anhang HE 8: Die Absätze stehen dort ohne Abstand untereinander, «(2)» läuft im ersten mit. Zählt es weiter, beginnt ein neuer Absatz."""
    for t in teile:
        if not vorn or not t['schluessel'].startswith(vorn): continue
        neu = []
        for a in t['inhalt']:
            neu.append(a)
            if not re.fullmatch(r'\d+', a[1]): continue
            k = a[2]; a[2] = []
            for x in k:
                rest = x
                if x[0] == 'p':
                    while (m := re.search(r'(?:^|(?<=[.;:“] ))\(' + str(int(neu[-1][1]) + 1) + r'\) (?=⟨1⟩|[A-ZÄÖÜ])', rest[1])):
                        if rest[1][:m.start()].strip(): neu[-1][2].append(['p', rest[1][:m.start()].strip()])
                        neu.append(['a', str(int(neu[-1][1]) + 1), []]); rest = ['p', rest[1][m.end():]]
                neu[-1][2].append(rest)
        t['inhalt'] = neu


def reste(teile):
    """Was vom Rand der Seite im Text blieb: «Anlagen | Teil» aus der Kopfzeile, und die eigene Überschrift noch einmal als erster Absatz."""
    for t in teile:
        for a in t['inhalt']: a[2][:] = [x for x in a[2] if x != ['p', 'Anlagen | Teil']]
        if t['inhalt'] and t['inhalt'][0][2][:1] == [['p', t['titel'] or t['nr']]]: del t['inhalt'][0][2][0]


def titel_fest(teile, fest):
    """Eine Überschrift über mehrere Zeilen reißt ab, wenn über einer die Fußnotenziffer für sich steht oder eine Zeichnung ihre Unterschrift wiederholt:
    Schlüssel → (der ganze Titel, was davon im Text steht und wegfällt …). Der Titel muss mit dem beginnen, was gelesen ist; was wegfällt, muss vorn im Text stehen."""
    ohne = lambda x: re.sub(r'[⁰¹²³⁴-⁹ᵃ-ᵏ*]', '', x)
    for sch, (ganz, *rest) in fest.items():
        t = next(t for t in teile if t['schluessel'] == sch); alt = t['titel']; k = t['inhalt'][0][2]
        if alt == ganz or not ohne(ganz).startswith(ohne(alt).rstrip('-')): raise SystemExit(f'{sch}: Titel «{alt}»')
        for w in rest:
            if k[0] == ['p', w]: del k[0]
            elif k[0][0] == 'l' and k[0][1][0][0] == w and len(k[0][1]) == 1: k[:1] = k[0][1][0][1]  # «a)» ist die Fußnote der Überschrift, keine Aufzählung
            else: raise SystemExit(f'{sch}: «{w}» steht nicht vorn, sondern {str(k[0])[:80]}')
        t['titel'] = ganz; kurz = t['nr'].replace('Nr. ', ''); namen = {kurz, f'{kurz} · {alt}'}
        for q in teile: q['gliederung'] = [f'{kurz} · {ohne(ganz)}' if g in namen else g for g in q['gliederung']]


def ohne_absatz(teile, liste):
    """Ein Rest, der kein Satz ist («i i»: zwei tief gestellte Zeichen, die der Strich durch den Text nicht trifft): (Schlüssel, der Absatz). Stand er zwischen zwei Stücken einer Tabelle, sind sie wieder eine."""
    for sch, weg in liste:
        n = 0
        for a in next(t for t in teile if t['schluessel'] == sch)['inhalt']:
            k = a[2]; i = 0
            while i < len(k):
                if k[i] == ['p', weg]:
                    n += 1; del k[i]
                    if 0 < i < len(k) and k[i - 1][0] == k[i][0] == 't' and not k[i][1]: k[i - 1][2] += k.pop(i)[2]
                    continue
                i += 1
        if n != 1: raise SystemExit(f'{sch}: «{weg}» steht {n}-mal da')


def noten_unter_tabellen(teile):
    """Unter einer Tabelle stehen Fußnoten, deren Ziffer so hoch sitzt wie die eines amtlichen Satzes («⟨1⟩CB-Klassen …»): Steht die Ziffer in der Tabelle, sind es Fußnoten.
    Läuft eine Tabelle durch mehrere Abschnitte (A 2.2.1, A 2.2.2), stehen alle unter dem letzten: Jede kommt zu dem, in dem ihr Zeichen steht."""
    def zellen(k): return ' '.join(' '.join(c[0] for z in x[1] + x[2] for c in z) if x and x[0] == 't' else zellen(x) for x in k if isinstance(x, list))
    text = {t['schluessel']: zellen(t['inhalt']) for t in teile}; stamm = lambda t: t['schluessel'].rsplit('-', 1)[0]
    steht = lambda t, n: re.search(r'(?<![⁰¹²³⁴-⁹⁻m])' + gestellt(n, HOCH, '') + r'(?![⁰¹²³⁴-⁹])', text[t['schluessel']])
    nummer = lambda x: int(''.join(ZAHL[c] for c in re.match(r'[⁰¹²³⁴-⁹]+', x[1])[0])) if x[0] == 'f' and re.match(r'[⁰¹²³⁴-⁹]+ ', x[1]) else 0
    for t in teile:
        for a in t['inhalt']:
            nach = False; neu = []
            for x in a[2]:
                if x[0] == 't': nach = True
                m = re.match(r'⟨(\d+)⟩', x[1]) if nach and x[0] == 'p' else None; reihe = [t] + [q for q in teile if q is not t and stamm(q) == stamm(t)]
                if not m or not any(steht(q, m[1]) for q in reihe):
                    if x[0] not in 'tf': nach = False
                    neu.append(x); continue
                for teil in re.split(r' (?=⟨\d+⟩)', x[1]):
                    n = re.match(r'⟨(\d+)⟩', teil); note = ['f', gestellt(n[1], HOCH, '') + ' ' + teil[n.end():].strip()]; wo = [q for q in reihe if steht(q, n[1])] or [t]
                    for q in wo: (neu if q is t else q['inhalt'][-1][2]).append(note if q is t else list(note))
            for i in range(1, len(neu)):  # «², ¹»: nach der Ziffer geordnet
                j = i
                while j and nummer(neu[j]) and nummer(neu[j - 1]) > nummer(neu[j]): neu[j - 1], neu[j] = neu[j], neu[j - 1]; j -= 1
            a[2][:] = neu


def ohne_inhalt(teile):
    """Anhänge, die eine ganze Richtlinie sind, beginnen mit deren Inhaltsverzeichnis. Es sagt nichts, was nicht über den Abschnitten steht: Es bleibt weg wie das der Liste selbst."""
    satz = lambda a: buchstaben(' '.join(x[1] for x in a[2] if x[0] == 'p'))
    for i, t in enumerate(teile):
        steht = {}
        for u in teile[i + 1:]:
            if not u['schluessel'].startswith(t['schluessel'] + '-'): break
            steht.setdefault(u['schluessel'][len(t['schluessel']) + 1:].replace('-', '.'), buchstaben(u['titel']))
            for a in u['inhalt']:
                if a[0] == 'a' and a[1]: steht.setdefault(a[1], satz(a))
        k = t['inhalt']; gleich = lambda a: a[0] == 'a' and a[1] in steht and (b := satz(a)) and steht[a[1]] and (steht[a[1]].startswith(b) or b.startswith(steht[a[1]]))
        wo = [n for n, a in enumerate(k) if gleich(a)]
        if len(wo) < 5 or len(wo) < .8 * (wo[-1] - wo[0] + 1): continue
        fuss = [x for a in k[wo[0]:wo[-1] + 1] for x in a[2] if x[0] == 'f']; nr = k[wo[0]][1]; del k[wo[0]:wo[-1] + 1]; rest = []
        for a in k[:wo[0]]:
            a[2] = [y for x in a[2] for y in ([['p', z[0] + ' ' + z[1][0][1]] for z in x[1]] if x[0] == 'l' and all(z[0] in '-–' for z in x[1]) else [x])]  # «– Fassung August 1992 –»
            a[2] = [x for x in a[2] if not (x[0] == 'p' and re.match(r'(?:INHALT|Inhalt(?:sverzeichnis|sübersicht)?:?$|\d$)', x[1]))]
            for x in a[2]:  # die Zeile, mit der das Verzeichnis auf der nächsten Seite weitergeht
                m = next((m for m in re.finditer(r'(?<= )(\d+(?:\.\d+)*) (?=\S)', x[1]) if steht.get(m[1]) == buchstaben(x[1][m.end():])), None) if x[0] == 'p' else None
                if m: x[1] = x[1][:m.start()].rstrip()
            if a[2]: rest.append(a)
        k[:wo[0]] = rest
        if fuss: (k if k else k.append(['a', '', []]) or k)[-1][2].extend(fuss)
        print('  ohne Inhaltsverzeichnis:', t['nr'], 'ab', nr, '·', len(wo), 'Zeilen')


def zeichnungen(kennung, dok, datei, ordner):
    """Jede Abbildung als Bilddatei: Ausschnitt der Seite, 200 dpi, wenige Graustufen, ohne weißen Rand."""
    from PIL import Image, ImageChops
    os.makedirs(ordner, exist_ok=True); n = 0
    l = [(b['name'], b['seite'], b['kasten']) for b in dok['abbildungen'] if b] + [(f'{kennung}-{k}', s, k_) for k, (s, k_) in dok.get('schnitte', {}).items()]
    with oeffne(datei, dok) as pdf:
        for name, seite, kasten in l:
            s = pdf.pages[seite - 1]; k = (max(0, kasten[0]), max(0, kasten[1]), min(s.width, kasten[2]), min(s.height, kasten[3])); bild = s.crop(k).to_image(resolution=200).original.convert('RGB')
            if name in dok.get('quer', ()): bild = bild.rotate(-90, expand=True)
            rand = ImageChops.difference(bild, Image.new('RGB', bild.size, 'white')).convert('L').point(lambda v: 255 if v > 24 else 0).getbbox()
            if rand: bild = bild.crop((max(0, rand[0] - 14), max(0, rand[1] - 14), min(bild.width, rand[2] + 14), min(bild.height, rand[3] + 14)))
            grau = max(max(abs(a - b) for a, b in ((x[0], x[1]), (x[1], x[2]))) for _, x in bild.resize((160, 160)).getcolors(25600)) < 14
            (bild.convert('L').quantize(12) if grau else bild.quantize(48)).save(os.path.join(ordner, name + '.png'), optimize=True); n += 1; print(name, bild.size, os.path.getsize(os.path.join(ordner, name + '.png')))
    return n


def schau(kennung, dok, teile, bericht, zahl):
    print(f"{kennung}: {len(teile)} Teile, Schrift {dok['g']}, Rand {dok['links']}–{dok['rechts']}; {zahl[0]} Zeichen, {zahl[1]} fehlen {zahl[2] or ''}")
    print('  Vorspann:', ' | '.join(bericht.get('vorspann', []))[:300]); print('  weg:', len(bericht['weg']), list(dict.fromkeys(re.sub(r'^S\. \d+: ', '', x) for x in bericht['weg']))[:6])
    for h in bericht['hinweis'][:12]: print('  !', h)
    for t in teile:
        n = Counter(); gehe(t['inhalt'], n); print(f"  {t['nr']:<10} {t['titel'][:80]:<80} {dict(n)} {' › '.join(t['gliederung'])[:60]}")


def zeige(l, e):
    for x in l:
        if x[0] == 'a': print(' ' * e + '(' + x[1] + ')'); zeige(x[2], e + 2)
        elif x[0] == 'l':
            for p in x[1]: print(' ' * e + p[0]); zeige(p[1], e + 4)
        elif x[0] == 't': print(' ' * e + '┌ ' + ' ‖ '.join(' | '.join(c[0].replace('\n', '⏎') + (f' ↔{c[1]}' if c[1] > 1 else '') + (f' ↕{c[2]}' if c[2] > 1 else '') for c in r) for r in x[1])); [print(' ' * e + '│ ' + ' | '.join(c[0].replace('\n', '⏎') + (f' ↔{c[1]}' if c[1] > 1 else '') + (f' ↕{c[2]}' if c[2] > 1 else '') for c in r)) for r in x[2]]
        elif x[0] == 'b': print(' ' * e + '▣ ' + ' · '.join(x[1:]))
        else: print(' ' * e + ('* ' if x[0] == 'f' else '¶ ') + x[1])


def gehe(l, n):
    for x in l:
        n[x[0]] += 1
        if x[0] == 'a': gehe(x[2], n)
        elif x[0] == 'l':
            for p in x[1]: gehe(p[1], n)


def abteilen(teile, von, anfang, schluessel, nr, titel=''):
    """Eine Anlage, deren Überschrift als Absatz ankam: Was ab «anfang» folgt, wird ein eigener Teil gleich dahinter."""
    def trenne(k):
        for j, x in enumerate(k):
            if x[0] == 'p' and x[1].startswith(anfang):
                rest = x[1][len(anfang):].strip(); return k[:j], ([['p', rest]] if rest else []) + k[j + 1:]
            if x[0] == 'a' and (r := trenne(x[2])): return k[:j] + ([['a', x[1], r[0]]] if r[0] else []), r[1] + k[j + 1:]
            if x[0] == 'l':
                for m, (z, inhalt) in enumerate(x[1]):
                    if r := trenne(inhalt):
                        davor = x[1][:m] + ([[z, r[0]]] if r[0] else []); danach = x[1][m + 1:]
                        return k[:j] + ([['l', davor]] if davor else []), r[1] + ([['l', danach]] if danach else []) + k[j + 1:]
    i = next(i for i, t in enumerate(teile) if t['schluessel'] == von); r = trenne(teile[i]['inhalt'])
    if not r: raise SystemExit(f'{von}: «{anfang}» steht dort nicht')
    neu = []
    for x in r[1]:
        if x[0] == 'a': neu.append(x)
        elif neu and neu[-1][1] == '': neu[-1][2].append(x)
        else: neu.append(['a', '', [x]])
    teile[i]['inhalt'] = r[0]; teile.insert(i + 1, {**teile[i], 'schluessel': schluessel, 'nr': nr, 'titel': titel, 'inhalt': neu})


def zerlegt(teil, anfang, muster):
    """Ein Absatz, der mehrere Einträge enthält: Vor jeder Stelle, auf die «muster» passt, beginnt ein neuer."""
    for a in teil['inhalt']:
        for i, x in enumerate(a[2]):
            if x[0] == 'p' and x[1].startswith(anfang):
                stuecke = re.split(r' (?=(?:' + muster + r'))', x[1])
                if len(stuecke) < 2: break
                a[2][i:i + 1] = [['p', y] for y in stuecke]; return
    raise SystemExit(f"{teil['schluessel']}: «{anfang}» lässt sich nicht teilen")


def punkte_abc(teil, danach=''):
    """«a. … b. … c. …» in einem Absatz: davor die Einleitung, dann die Aufzählung, dahinter, was mit «danach» beginnt."""
    for a in teil['inhalt']:
        for i, x in enumerate(a[2]):
            m = re.search(r'(?:^| )a\. ', x[1]) if x[0] == 'p' and re.search(r'(?:^| )a\. .* b\. ', x[1]) else None
            if not m: continue
            vor, rest = x[1][:m.start()], x[1][m.end():]; rest, _, nach = rest.partition(' ' + danach) if danach else (rest, '', ''); l = []
            for b in 'bcdefgh':
                teil_, s, weiter = rest.partition(f' {b}. ')
                l.append(teil_)
                if not s: break
                rest = weiter
            a[2][i:i + 1] = ([['p', vor]] if vor else []) + [['l', [[z + '.', [['p', y]]] for z, y in zip('abcdefgh', l)]]] + ([['p', danach + nach]] if danach else []); return
    raise SystemExit(f"{teil['schluessel']}: keine Aufzählung a. b.")


# Was unter den drei Zeichnungen von Anhang 12 Anlage 1 steht; beim Muster gehört es zum Titel des Bilds.
UNTERSCHRIFTEN_12 = 'Statische Modelle für horizontale Scherkräfte Rahmenmodell Modell durchgehenden Streben Balkenmodell Bezeichnungen Höhe einer durchgehenden Strebe'
STELLEN_12 = (('c) Balkenmodell', 1), ('0,40 + 0,60', 2), ('Der Bemessungswiderstand H_Rd,2 des Modells', 3))


def formeln_12(mehr='', fehlt='', tausch=()):
    """Anhang 12 Anlage 1: Die Brüche der Gleichungen (1) bis (4) stehen in den Listen der Länder über- und nebeneinander, manche Zeichen sind ein Bild. Es sind Wort für Wort die der MVV TB: Ihr
    Satz wird übernommen, sobald auch alle anderen Wörter dieselben sind. mehr, fehlt: was das Land anders schreibt; seine eigenen Zeichnungen bleiben, wo es sie als Bild gibt."""
    def um(inhalt):
        muster = next(t for t in json.load(open(os.path.join(HIER, '..', '..', 'vorschriften-texte', 'bund-mvvtb.json'), encoding='utf-8'))['teile'] if t['schluessel'] == 'anhang-12-anlage-1')['inhalt'][0][2]
        texte = lambda k: [y for x in k for y in (texte(x[2]) if x[0] == 'a' else [x[1]] if x[0] == 'p' else [z for p in x[1] for z in texte(p[1])] if x[0] == 'l' else [])]
        worte = lambda k: Counter(w for t in texte(k) for w in re.findall(r'(?<![_\w])[A-Za-zÄÖÜäöüß]{4,}(?![_\w])', t) if not re.match(r'(max|HRd|HE|fctk)', w)); viel = lambda x: Counter(w for w in x.split() if len(w) > 3)
        neu = [x for x in muster if x[0] == 'p']; a, b = worte(inhalt), worte([['a', '', neu]])
        if a - b - viel(UNTERSCHRIFTEN_12 + ' ' + mehr) or b - a != viel(fehlt): raise SystemExit(f'Anhang 12 Anlage 1 lautet anders: zu viel {dict(a - b - viel(UNTERSCHRIFTEN_12 + " " + mehr))}, zu wenig {dict(b - a)}')
        eigene = [x for k in inhalt for x in k[2] if x[0] == 'b']; bild = {n: next((x for l in (eigene, muster) for x in l if x[0] == 'b' and x[2].startswith(f'Abb. {n}')), None) for n in (1, 2, 3)}; r = []
        for x in neu:
            y = x[1]
            for alt, dafuer in tausch: y = y.replace(alt, dafuer)
            r.append(['p', y]); r += [bild[n] for anfang, n in STELLEN_12 if y.startswith(anfang)]
        if None in bild.values() or sum(x[0] == 'b' for x in r) != 3: raise SystemExit('Anhang 12 Anlage 1: die Zeichnungen')
        return [['a', '', r]] + ([['a', '', noten]] if (noten := [x for k in inhalt for x in k[2] if x[0] == 'f']) else [])
    return um


def gleichungen_bw(inhalt):
    """Anlage A 1.2.4/8 in Baden-Württemberg berichtigt zwei Gleichungen einer Norm; im Blatt stehen sie als Bruch, gelesen kommen sie als Buchstabenreihe an."""
    n = 0
    for a in inhalt:
        for k in a[2]:
            if k[0] == 'p' and '𝑀𝑟,𝐸𝐷' in k[1]: k[1] = 'M_r,ED = r_k · β · N_2,ED / (2 · (3 + β²)) ersetzt.'; n += 1
            elif k[0] == 'p' and '𝑀𝐹,𝐸𝐷' in k[1]: k[1] = 'M_F,ED = + (p_v,Ed · r³ / (2 · tan α)) · (β / sin β − 1) ersetzt.'; n += 1
    if n != 2: raise SystemExit(f'Anlage A 1.2.4/8: {n} Gleichungen')
    return inhalt


GLEICHE = str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉⋅∙•×ФϕΦµ', '01234567890123456789···xφφφμ')
buchstaben = lambda x: re.sub(r'[\W_ʺ]', '', unicodedata.normalize('NFKC', x.translate(GLEICHE))).lower()


def zerteilt(text, stellen):
    """Einen Absatz dort trennen, wo so viele Buchstaben gezählt sind. → die Teile in den eigenen Worten und Zeichen"""
    r = []; ab = zahl = 0
    for ziel in sorted(stellen):
        i = ab
        while zahl < ziel: zahl += len(buchstaben(text[i])); i += 1
        while i < len(text) and not text[i].isspace(): i += 1  # der Punkt und die Klammer am Ende gehören dazu
        r.append(text[ab:i].strip()); ab = i
    return [x for x in r + [text[ab:].strip()] if x]


def grenzen_im(text, grenzen):
    """Wo in diesem Absatz endet im Muster einer und beginnt der nächste? Die Buchstaben davor und danach müssen dieselben sein; ein kurzer («Standsicherheit») zählt nur am Anfang."""
    b = buchstaben(text); r = set()
    for ende, anfang, kurz in grenzen:
        i = b.find(ende + anfang)
        while i >= 0:
            if not kurz or i == 0 or i in r: r.add(i + len(ende))
            i = b.find(ende + anfang, i + 1)
    return r


def nach_muster(teile):
    """Die Listen der Länder sind im Wesentlichen die MVV TB, Wort für Wort. Wo ein Absatz endet und welche Zeichnung wohin gehört, sagt deren digitale Ausgabe sicherer als der Satz einer Seite:
    Stehen an derselben Stelle dieselben Buchstaben, wird der Absatz wie dort geteilt oder zusammengezogen, und eine Bildunterschrift ohne Bild bekommt die Zeichnung des Musters."""
    muster = {t['schluessel']: t for t in json.load(open(os.path.join(HIER, '..', '..', 'vorschriften-texte', 'bund-mvvtb.json'), encoding='utf-8'))['teile']}; zahl = Counter()

    def folgen(l):  # die Absätze, die nacheinander stehen, und die Bilder
        lauf = []
        for x in l + [['', '']]:
            if x[0] == 'p': lauf.append(x[1]); continue
            if lauf: yield lauf; lauf = []
            if x[0] == 'a': yield from folgen(x[2])
            elif x[0] == 'l':
                for _, k in x[1]: yield from folgen(k)
    alle_bilder = lambda l: [y for x in l for y in ([x] if x[0] == 'b' else alle_bilder(x[2]) if x[0] == 'a' else [z for _, k in x[1] for z in alle_bilder(k)] if x[0] == 'l' else [])]
    alle_tabellen = lambda l: [y for x in l for y in ([x] if x[0] == 't' else alle_tabellen(x[2]) if x[0] == 'a' else [z for _, k in x[1] for z in alle_tabellen(k)] if x[0] == 'l' else [])]
    for t in teile:
        m = muster.get(t['schluessel'])
        if not m: continue
        laeufe = list(folgen(m['inhalt'])); einzeln = {buchstaben(x) for l in laeufe for x in l if len(buchstaben(x)) > 12} | {buchstaben(b[2]) for b in alle_bilder(m['inhalt']) if len(buchstaben(b[2])) > 12}
        grenzen = [(a[-14:], b[:14], len(a) < 14) for l in laeufe for a, b in zip(map(buchstaben, l), map(buchstaben, l[1:])) if a and b and len(a) + len(b) > 18]
        koepfe = {k for x in alle_tabellen(m['inhalt']) for r in x[1] for c in r if (k := buchstaben(c[0]))}
        zeichnungen_ = {} if alle_bilder(t['inhalt']) else {buchstaben(b[2]): b for b in alle_bilder(m['inhalt'])}
        for b in alle_bilder(t['inhalt']):  # Dieselbe Zeichnung ist dort mit Worten beschrieben; hier stehen nur die Buchstaben, die im Bild gedruckt sind.
            wie = next((x for x in alle_bilder(m['inhalt']) if len(buchstaben(b[2])) > 12 and buchstaben(x[2]).startswith(buchstaben(b[2])) and x[3]), None)
            if wie: b[3] = wie[3]

        def geh(l):
            i = 0
            while i < len(l):
                x = l[i]
                if x[0] == 'a': geh(x[2])
                elif x[0] == 'l':
                    for _, k in x[1]: geh(k)
                elif x[0] == 't' and not x[1] and koepfe:  # der Kopf ist hier nicht fett gedruckt
                    wie = lambda a: a in koepfe or any(len(k) > 5 and len(a) > 5 and (a.startswith(k) or k.startswith(a)) for k in koepfe)
                    ist = lambda r: (z := [buchstaben(c[0]) for c in r if c[0]]) and sum(map(wie, z)) >= .6 * len(z)
                    n = 0
                    while n < min(4, len(x[2]) - 1) and ist(x[2][n]): n += 1
                    if n: x[1] = x[2][:n]; x[2] = x[2][n:]; zahl['Kopf'] += 1
                elif x[0] in 'pf' and x[0]:
                    zeichen = re.match(r'(?:\*+\)?|[⁰¹²³⁴-⁹]+⁾?) ', x[1]) if x[0] == 'f' else None; text = x[1]
                    if (s := grenzen_im(text, grenzen)) and len(z := zerteilt(text, s)) > 1:
                        l[i:i + 1] = [['p', y] for y in z] if x[0] == 'p' else [['p', y] for y in z[1:]] + [['f', z[0]]]; zahl['geteilt'] += 1; continue
                    if x[0] == 'p':
                        for n in (2, 3, 4):
                            k = l[i:i + n]
                            if len(k) == n and all(y[0] == 'p' for y in k) and ''.join(buchstaben(y[1]) for y in k) in einzeln: l[i:i + n] = [['p', verbinde([y[1] for y in k])]]; zahl['zusammen'] += 1; break
                        text = l[i][1]; b = next((b for u, b in zeichnungen_.items() if buchstaben(text).endswith(u) and len(buchstaben(text)) - len(u) < 14), None)  # «≥ 750 ≥ 750 Bild: …»: Maße aus der Zeichnung
                        mehr = next(([b, c] for u, b in zeichnungen_.items() for v, c in zeichnungen_.items() if buchstaben(text) == u + v), None)  # zwei Unterschriften nebeneinander
                        if mehr: l[i:i + 1] = mehr; zahl['Bild'] += 2; i += 2; continue
                        if b:
                            vor = [y for y in l[max(0, i - 1):i] if y[0] == 'p' and re.fullmatch(r'(?:[≥≤\d,. ]|mm|ϕ|φ)+', y[1])]; l[i] = b; zahl['Bild'] += 1
                            if vor: del l[i - 1]; i -= 1
                i += 1
        geh(t['inhalt']); fehlt = [b[2] for u, b in zeichnungen_.items() if b[1] not in {y[1] for y in alle_bilder(t['inhalt'])}]
        if fehlt: zahl['ohne Bild'] += len(fehlt); print('  ohne Zeichnung:', t['nr'], fehlt)
    print('  nach dem Muster:', dict(zahl))


def summe(teile):
    """Industriebaurichtlinie 7.4: Das Summenzeichen steht mit seinen Grenzen in drei Zeilen, gelesen kommen sie einzeln an."""
    for t in teile:
        for a in t['inhalt']:
            for k in a[2]:
                if k[0] == 'p': k[1] = re.sub(r'^n zul A_bew > A_G [•∙] F_H1 [•∙] F_A1 \+ ?∑? ?A ?_?Ei [•∙] F_Hi [•∙] F_Ai(?: ∑)? i ?= ?2$', 'zul A_bew > A_G · F_H1 · F_A1 + Σ (i = 2 … n) A_Ei · F_Hi · F_Ai', k[1])


def brueche(teile):
    """Vier Gleichungen der Liste stehen als Bruch da: Gelesen kommen Zähler und Nenner als eigene Zeilen an, oder die Gleichung ist ein Bild. Hier stehen sie als Zeile, wie in der digitalen Ausgabe des Musters."""
    rein = lambda x: re.sub(r'[\s_]', '', x); fertig = Counter()

    def geh(l):
        i = 0
        while i < len(l):
            x = l[i]
            if x[0] == 'l':
                for _, k in x[1]: geh(k)
            elif x[0] == 'p':
                x[1], n = re.subn(r'(erhält Formel \(87\) folgende Fassung:)\s*M ?_?pl_?, ?Verb_?, ?i(?:\s*Ω_?i ?= ?M_?sdi)?', r'\1 Ω_i = M_pl,Verb,i / M_sdi', x[1]); fertig['Ω'] += n
                if fertig['Ω'] and rein(x[1]) == 'Ωi=Msdi': del l[i]; continue
                x[1], n = re.subn(r'indem der (?:S )?Erddruckbeiwert (?:k )?ersetzt wird durch [^“]*“(?: g)?', 'indem der Erddruckbeiwert k ersetzt wird durch k_e = k + a_g · γ_I · S / g.“', x[1]); fertig['k'] += n
                if m := re.match(r'RFläche[⋅·×]nFläche([+×])RFuge[⋅·×]nFugeRd=\S{2,14}?(mit)?$', rein(x[1])):  # In Bayern steht «×» zwischen den beiden Produkten.
                    x[1] = 'R_d = (R_Fläche · n_Fläche + R_Fuge · n_Fuge) / γ_M,S' if m[1] == '+' else 'R_d = (R_Fläche × n_Fläche × R_Fuge × n_Fuge) / γ_M,S'; fertig['R'] += 1
                    if m[2]: l.insert(i + 1, ['p', 'mit'])
                    if m[1] == '×': l.insert(i + 1, ['f', 'So steht es im Blatt. In der Musterliste und in den anderen Ländern steht zwischen den beiden Produkten ein Plus.'])
                elif re.fullmatch(r'Rd=γ(?:M,?S)?', rein(x[1])): x[1] = 'R_d = (R_Fläche · n_Fläche + R_Fuge · n_Fuge) / γ_M,S'; fertig['R'] += 1  # in Hessen ist der Zähler ein Bild
            i += 1
    for t in teile:
        if t['schluessel'] == 'anlage-b-2-2-1-2':
            r = rein(' '.join(x[1] for a in t['inhalt'] for x in a[2] if x[0] == 'p'))
            if not re.fullmatch(r'ZuAbschnitt5\.4\.2:(?:d)?Gleichung\(11\)musswiefolgtlauten:(?:d)?VRk,red=VRk·(?:d\+2[⋅·]zA)?', r): raise SystemExit('Anlage B 2.2.1/2 lautet anders: ' + r)
            t['inhalt'] = [['a', '', [['p', 'Zu Abschnitt 5.4.2:'], ['p', 'Gleichung (11) muss wie folgt lauten: V_Rk,red = V_Rk · d / (d + 2 · z_A)']]]]
        elif t['schluessel'] in ('anlage-a-1-2-9-1', 'anhang-11-2-1'):
            davor = sum(fertig.values())
            for a in t['inhalt']: geh(a[2])
            if sum(fertig.values()) == davor: raise SystemExit(t['schluessel'] + ': keine Gleichung gefunden')


def zeichen_tb(teile):
    """Was in den Listen der Länder als Bild oder aus einer Formelschrift im Satz steht, mit den Zeichen, die gemeint sind."""
    for t in teile:
        for k in (k for a in t['inhalt'] for k in a[2] if k[0] == 'p' and re.search(r'Abminderungsbeiwerte?s \S+ im Bereich des bezogenen Schlankheitsgrade?s zwischen', k[1])):
            k[1] = re.sub(r'(Abminderungsbeiwerte?s) \S+ im', r'\1 χ_x im', re.sub(r'(Schlankheitsgrade?s) zwischen \S+ und \S+ darf', r'\1 zwischen λ₀ und λ_p darf', re.sub(r'Abschnitt 𝜆 𝜆 (?=5)', 'Abschnitt ', k[1])))
            k[1], n = re.subn(r'der Wert von \S+ nicht kleiner (\S+) als \S+ = 1,2\.', r'der Wert von γ_M1 nicht kleiner \1 als γ_M1 = 1,2.', k[1])
            if n != 1: raise SystemExit(t['nr'] + ' lautet anders: ' + k[1][-160:])
        if t['schluessel'].startswith('anhang-12'):
            t['titel'] = re.sub(r'(?<=horizontale Einwirkungen )\( ?[^() ]{0,6} ?\)', '(H_Ed)', t['titel'])
            for k in (k for a in t['inhalt'] for k in a[2] if k[0] == 'p'): k[1] = re.sub(r'(?<=horizontale Einwirkungen )\( ?[^() ]{0,6} ?\)', '(H_Ed)', k[1])


def sh_nachlesen(teile):
    """Schleswig-Holstein setzt den Titel eines Anhangs unter einen Strich; Anhang 12 zählt mit Buchstaben, und was hinter dem letzten Punkt eines Anhangs steht, ist mager überschrieben."""
    # Hinter D 3 steht das Verzeichnis der Anhänge mit ihren Seiten; das erste hängt noch am Absatz davor.
    k = next(t for t in teile if t['schluessel'] == 'd-3')['inhalt'][-1][2]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and ' Anhang 1 zu ' in ' ' + x[1])
    if not all(x[0] == 'p' and re.match(r'Anhang \d+ |– gestrichen', x[1]) for x in k[i + 1:]): raise SystemExit('Schleswig-Holstein, D 3: Hinter dem Verzeichnis der Anhänge steht noch Text')
    k[i][1] = re.split(r'\s*(?:Anhänge\s+)?Anhang 1 zu ', k[i][1])[0]; k[i + (1 if k[i][1] else 0):] = []
    for t in teile:
        if t['nr'].startswith('Anhang') and t['titel'].startswith('- '): t['titel'] = t['titel'][2:]
        t['gliederung'] = [re.sub(r'^(Anhang \d+ · )- ', r'\1', x) for x in t['gliederung']]
    if any(t['titel'].startswith(('- ', '– ')) for t in teile if t['nr'].startswith('Anhang ') and ',' not in t['nr']): raise SystemExit('Schleswig-Holstein: ein Anhang mit Strich im Titel')
    abteilen(teile, 'anhang-4-10-3', 'Anlage zu Anhang 4:', 'anhang-4-anlage', 'Anhang 4 Anlage'); abteilen(teile, 'anhang-10-10-2', 'Anhang A – Obergrenzen', 'anhang-10-anhang-a', 'Anhang 10 Anhang A', 'Obergrenzen')
    abteilen(teile, 'anhang-9-2-4', 'Abkürzungsverzeichnis', 'anhang-9-abkuerzungsverzeichnis', 'Anhang 9 Abkürzungsverzeichnis'); abteilen(teile, 'anhang-9-abkuerzungsverzeichnis', 'Literatur- und Normenverzeichnis', 'anhang-9-literatur-und-normenverzeichnis', 'Anhang 9 Literatur- und Normenverzeichnis')
    je = {t['schluessel']: t for t in teile}; t = je['anhang-4-anlage']; erste = t['inhalt'][0][2]; t['titel'] = erste.pop(0)[1]
    for t in teile:  # was so abgeteilt ist, gehört nicht mehr zu dem Punkt davor
        if t['schluessel'] in ('anhang-4-anlage', 'anhang-10-anhang-a', 'anhang-9-abkuerzungsverzeichnis', 'anhang-9-literatur-und-normenverzeichnis'): t['gliederung'] = t['gliederung'][:1]
    # Die Fußnote zu 2.4 steht hinter dem Verzeichnis der Normen
    von, zu = je['anhang-9-2-4']['inhalt'][-1][2], next(t for t in teile if t['schluessel'] == 'anhang-9-literatur-und-normenverzeichnis')['inhalt'][-1][2]; von += [x for x in zu if x[0] == 'f']; zu[:] = [x for x in zu if x[0] != 'f']
    for k, anfang in (('anlage-a-1-2-5-1', 'DIN 20000-1:'), ('anlage-a-1-2-5-1', 'DIN 20000-4:'), ('anlage-a-1-2-6-1', 'DIN 20000-401:')): zerlegt(je[k], anfang, r'DIN 20000-\d+:\S+ (?:und|Anwendung)|DIN 18580:')
    zerlegt(je['anhang-17-6'], 'DIN 4149:', r'DIN (?:EN |ISO )*[\d-]+:\d{4}-\d{1,2} [A-ZÄÖÜ]|AwSV Verordnung|RAL-GZ|Z-30\.3-6'); k = je['anlage-a-1-2-5-1']['inhalt']; i, j = next((i, j) for i, a in enumerate(k) for j, x in enumerate(a[2]) if x[0] == 'p' and x[1].startswith('1a In Ermangelung'))
    k[i + 1:i + 1] = [['a', '1a', [['p', k[i][2][j][1][3:]]] + k[i][2][j + 1:]]]; del k[i][2][j:]
    punkte_abc(je['anlage-b-2-2-1-1']); punkte_abc(je['anhang-4-5-3'], 'Fahrschachttüren mit der Klassifizierung'); punkte_abc(je['anhang-14-1-7'])
    vor = 'anhang-12'
    for k, anfang, titel in (('a', 'A Spezielle Definitionen', 'Spezielle Definitionen'), ('b', 'B Standsicherheit und Gebrauchstauglichkeit', 'Standsicherheit und Gebrauchstauglichkeit'), ('b1', 'B1 Bemessung, Konstruktion und Ausführung', 'Bemessung, Konstruktion und Ausführung'), ('b2', 'B2 ', ''),
            ('c', 'C Brandschutz', 'Brandschutz'), ('c1', 'C1 Feuerwiderstand', 'Feuerwiderstand'), ('c2', 'C2 Brandverhalten', 'Brandverhalten'), ('d', 'D Schallschutz', 'Schallschutz'), ('e', 'E Wärmeschutz', 'Wärmeschutz'), ('literatur', 'Literatur', '')):
        if k == 'b': vor = 'anhang-12-4'
        neu = 'anhang-12-' + k; abteilen(teile, vor, anfang, neu, 'Anhang 12 ' + (k.upper() if len(k) < 3 else 'Literatur'), titel); vor = neu
    a = next(t for t in teile if t['schluessel'] == 'anhang-12-a'); wurzel = a['gliederung'] = ['Anhang 12 · ' + je['anhang-12']['titel']]
    for n in '1234':
        t = je['anhang-12-' + n]; a['inhalt'].append(['a', n, [['p', t['titel']]] + [x for y in t['inhalt'] for x in y[2]]]); teile.remove(t)
    for t in teile:
        if m := re.fullmatch(r'anhang-12-([b-e])(\d)?', t['schluessel']): t['gliederung'] = wurzel + ([m[1].upper() + ' · ' + next(x['titel'] for x in teile if x['schluessel'] == 'anhang-12-' + m[1])] if m[2] else [])
        if t['schluessel'] == 'anhang-12-literatur':
            t['gliederung'] = wurzel; zerlegt(t, '[1] ', r'\[\d+\] ')
            for x in t['inhalt'][0][2]:  # zwei Normen stehen dort in zwei Zeilen neben ihrem Titel
                x[1] = re.sub(r'^\[7\] (DIN \S+ \S+) (.*) (DIN EN 1992-1-1/A1:2015-03) (.*)$', r'[7] \1, \3 \2 \4', x[1]); x[1] = re.sub(r'^\[8\] (DIN EN 1992-1-1/NA) Nationaler Anhang: (2013-04) - (.*) (DIN EN 1992-1-1/NA/A1:2015-12) (.*)$', r'[8] \1:\2, \4 \3 \5', x[1])
    # B2 ist ein fett gesetzter Satz. Die Fußnoten gehören zum Anfang des Anhangs (B1 nennt sie noch einmal) und zu C2.
    je = {t['schluessel']: t for t in teile}; b2 = je['anhang-12-b2']; satz = b2['inhalt'][0][2].pop(0); fuss = []
    for t in teile:
        for a in t['inhalt'] if re.match(r'anhang-12(-[a-e]\d?|-literatur)?$', t['schluessel']) else (): fuss += [x for x in a[2] if x[0] == 'f']; a[2][:] = [x for x in a[2] if x[0] != 'f']
    fuss = list({x[1]: x for x in fuss}.values())
    if not satz[1].startswith('Zusätzlich zu DIN EN 1992-1-1') or not satz[1].endswith('gilt Folgendes:'): raise SystemExit('Schleswig-Holstein: Anhang 12 B2 steht anders da')
    if [x[1][:44] for x in fuss] != ['¹ In Deutschland umgesetzt durch DIN EN 1543', '² In Deutschland umgesetzt durch DIN EN 1549', '¹ In Deutschland umgesetzt durch DIN EN 1316', '² Bei der sinngemäßen Anwendung der TR „WDVS']: raise SystemExit('Schleswig-Holstein: die Fußnoten in Anhang 12: ' + str(fuss))
    b2['titel'] = satz[1]
    for k, welche in (('anhang-12', fuss[:2]), ('anhang-12-b1', fuss[:2]), ('anhang-12-c2', fuss[2:])): je[k]['inhalt'][-1][2].extend([list(x) for x in welche])


def absatzlisten(k):
    """Alle Listen von Knoten in einem Inhalt: die der Absätze und die der Punkte in Aufzählungen"""
    for x in k:
        if x[0] == 'a': yield x[2]; yield from absatzlisten(x[2])
        elif x[0] == 'l':
            for y in x[1]: yield y[1]; yield from absatzlisten(y[1])


def ohne_anhangzeile(teile):
    """Niedersachsen setzt über jeden Anhang «A n h a n g 2» an den rechten Rand; gelesen steht es am Ende des Abschnitts davor."""
    n = 0
    for t in teile:
        for l in absatzlisten(t['inhalt']):
            weg = [x for x in l if x[0] == 'p' and re.fullmatch(r'A n h a n g +\d', x[1])]; n += len(weg)
            for x in weg: l.remove(x)
    if n != 4: raise SystemExit(f'Holzbaurichtlinie Niedersachsen: {n} Zeilen «A n h a n g»')


def he_nachlesen(teile):
    he_tabelle_a22(teile); je = {t['schluessel']: t for t in teile}; p = lambda x: ['p', x]
    je['anhang-he-3']['titel'] = je['anhang-he-3']['titel'].replace('Leitungsanlagen¹ ', 'Leitungsanlagen ')  # Die Fußnote sagt nur, dass die Richtlinie der Kommission gemeldet ist.
    t = je['c-2-16']; t['titel'] = t['titel'].removesuffix('¹⁰')  # Die Fußnote dazu hat Hessen gestrichen, ihr Zeichen blieb stehen.
    for l in absatzlisten(je['anlage-a-1-2-9-1']['inhalt']):  # die Zeichen k, k_e und der Bruch sind Bilder
        i = next((i for i, x in enumerate(l[1:], 1) if x == p('Erddruckbeiwert ersetzt wird durch γ .“') and l[i - 1][1].endswith(' indem der')), None)
        if i: l[i - 1][1] += ' Erddruckbeiwert k ersetzt wird durch k_e = k + a_g · γ_I · S / g.“'; del l[i]; break
    else: raise SystemExit('Anlage A 1.2.9/1 in Hessen: die Gleichung für k_e')
    # Fett gesetzte Anlagen kommen als Überschrift an
    t = je['anlage-a-2-2-1-15-1']; t['inhalt'] = [['a', '', [p(t['titel'])] + (t['inhalt'][0][2] if t['inhalt'] else [])]] + t['inhalt'][1:]; t['titel'] = ''
    t = je['anlage-a-2-2-2-2-1']; vor, erster = t['titel'].split(' zu beachten: • '); weiter = t['inhalt'][0][2]; liste = weiter[1]
    if not weiter[0][1].startswith('Nutzungsänderungen darstellen') or liste[0] != 'l': raise SystemExit('Anlage A2.2.2.2/1 in Hessen steht anders da')
    t['titel'] = ''; weiter[:2] = [p(vor + ' zu beachten:'), ['l', [['•', [p(erster + ' ' + weiter[0][1])]]] + [['•', x[1]] for x in liste[1]]]]
    abteilen(teile, 'anlage-a-1-2-4-11', 'Anlage A 1.2.4.1/1', 'anlage-a-1-2-4-1-1', 'Anlage A 1.2.4.1/1'); abteilen(teile, 'anlage-a-2-2-1-3-1', 'Anlage A 2.2.1.4/1', 'anlage-a-2-2-1-4-1', 'Anlage A 2.2.1.4/1')
    abteilen(teile, 'anlage-a-2-2-2-2-1', 'Anlage A 2.2.2.12/1 Zu Fliegende Bauten', 'anlage-a-2-2-2-12-1', 'Anlage A 2.2.2.12/1', 'Zu Fliegende Bauten')
    # Anlage B 4.2/4 hängt am Ende einer Fußnote; davor steht das Titelblatt von Teil C.
    i = next(i for i, t in enumerate(teile) if t['schluessel'] == 'anlage-b-4-2-3'); k = teile[i]['inhalt'][-1][2]; f = next(x for x in k if x[0] == 'f' and ' Anlage B 4.2/4 ' in x[1]); f[1], rest = f[1].split(' Anlage B 4.2/4 ')
    k[:] = [x for x in k if not (x[0] == 'p' and x[1].startswith('C 1 Allgemeines C 2 '))]; teile.insert(i + 1, {**teile[i], 'schluessel': 'anlage-b-4-2-4', 'nr': 'Anlage B 4.2/4', 'titel': '', 'inhalt': [['a', '', [p(rest)]]]})


    k = next(a[2] for a in je['anhang-he-13-7']['inhalt'] if any(x[0] == 'b' and x[2] == 'Formel zum Faktor F' for x in a[2])); i = next(i for i, x in enumerate(k) if x[0] == 'b' and x[2] == 'Formel zum Faktor F')
    k[i] = p('zul A_bew > A_G · F_H1 · F_A1 + Σ (i = 2 … n) A_Ei · F_Hi · F_Ai')  # im Druck ein Bild, dieselbe Gleichung wie im Muster
    # Tabelle 7 der Industriebau-Richtlinie: Die beiden letzten Zeilen haben keine Linien, zwei Fußnotenzeichen stehen eine Zeile tiefer.
    teil_sieben(teile, 'anhang-he-10-', 'Teil 7 · Schlussvorschriften'); toiletten(je['anhang-he-10-12']['inhalt']); lueftung_2_1(je['anhang-he-14-2-1']['inhalt'])  # beide Tafeln ohne Linien
    k = next(a[2] for a in je['anhang-14-7-5']['inhalt'] if p('1 2 3 4 5') in a[2]); i = k.index(p('1 2 3 4 5')); fuss = k[i - 1][2][-1][0]; stuecke = re.split(r' (?=je nach )', fuss[0])  # Die Nummern der Erläuterungen stehen links neben der Tabelle.
    if len(stuecke) != 5: raise SystemExit('Tabelle 4 in 14.7.5 in Hessen: ' + str(stuecke)[:300])
    fuss[0] = '\n'.join(f'{n} {x}' for n, x in enumerate(stuecke, 1)); del k[i]
    industrie_6_2(je['anhang-he-13-6']['inhalt']); t = je['anhang-he-13-7']; a = next(a for a in t['inhalt'] if any(x[0] == 'p' and x[1].startswith('Mindestgröße der Wärme') for x in a[2])); i = next(i for i, x in enumerate(a[2]) if x[0] == 'p' and x[1].startswith('Mindestgröße der Wärme')); tab = a[2][i - 1]
    if a[2][i][1] != 'Mindestgröße der Wärme-1 2 3 4 abzugsflächen in % nach DIN 18230-1 Zulässige Breite des 80 60 50 40 Industriebaus in m' or tab[0] != 't' or tab[2][-1][0][0] != 'K 4': raise SystemExit('Tabelle 7 der Industriebau-Richtlinie in Hessen: ' + str(a[2][i])[:200])
    tab[2] += [[[x, 1, 1] for x in ('Mindestgröße der Wärmeabzugsflächen in % nach DIN 18230-1', '1', '2', '3', '4')], [[x, 1, 1] for x in ('Zulässige Breite des Industriebaus in m', '80', '60', '50', '40')]]; del a[2][i]
    for z in tab[2]:
        for c in z: c[0] = re.sub(r' 2\)$', '²⁾', c[0])
    k = je['anhang-he-13-anhang-1']['inhalt'][-1][2]; x = next(x for x in k if x[0] == 'p' and x[1].startswith('DIN 18009: ')); x[:] = ['f', '¹ ' + x[1]]  # Die Zahl vor der Fußnote fehlt im Druck.
    # Die schematischen Darstellungen der Lüftungsanlagen-Richtlinie hängen am letzten Abschnitt: Jede wird ein eigener Teil wie im Muster.
    i = next(i for i, t in enumerate(teile) if t['schluessel'] == 'anhang-he-6-10'); t = teile[i]; n = next(n for n, a in enumerate(t['inhalt']) if a[1] == '1'); bilder_ = t['inhalt'][n:]; t['inhalt'] = t['inhalt'][:n]; neu = []; ueber_ = {}
    if t['inhalt'][-1][2][-1] == p('Schematische Darstellungen'): t['inhalt'][-1][2].pop()
    if bilder_[-1][1] == '6.3': letzte = bilder_.pop(); bilder_[-1][2] += [p('6.3 ' + letzte[2][0][1])] + letzte[2][1:]
    for a in bilder_:
        titel = a[2][0][1]; ueber_[a[1]] = f'Darstellung {a[1]} · {titel}'
        if len(a[2]) == 1 and '.' not in a[1]: continue
        k = [['a', '', a[2][1:]]]; neu.append({**t, 'schluessel': 'anhang-he-6-darstellung-' + a[1].replace('.', '-'), 'nr': f'Anhang HE 6, Darstellung {a[1]}', 'titel': titel, 'gliederung': t['gliederung'][:1] + ['Schematische Darstellungen'] + ([ueber_[a[1].split('.')[0]]] if '.' in a[1] else []), 'inhalt': schachtloesung(k) if a[1] == '6' else k})
    for t in teile:  # Das Zeichen gehört zur Meldung nach Brüssel, die hier wegfällt.
        if t['schluessel'] == 'anhang-he-13' or t['gliederung'][:1] and t['gliederung'][0].startswith('Anhang HE 13 '): t['titel'] = re.sub(r'(im Industriebau)¹$', r'\1', t['titel']); t['gliederung'] = [re.sub(r'(im Industriebau)¹$', r'\1', g) for g in t['gliederung']]
    if [x['schluessel'][24:] for x in neu] != ['1-1', '1-2', '2', '3', '4', '5', '6']: raise SystemExit('Darstellungen der Lüftungsanlagen-Richtlinie in Hessen: ' + str([x['schluessel'] for x in neu]))
    teile[i + 1:i + 1] = neu


def he_tabelle_a22(teile):
    """Hessen führt die Tabelle zu A 2.2 über drei Seiten und wiederholt auf jeder die Überschrift: Die Zeilen gehören zu A 2.2.1, ab «A 2.2.2» zu einer eigenen Nummer."""
    je = {t['schluessel']: t for t in teile}; eins, zwei, drei, vier = (je['a-2-2-' + n] for n in '1234'); folge = lambda x: '*¹²³⁴'.index(x[1][0]) + len(x[1].split(' ')[0]) / 9
    alle = lambda t: t['inhalt'][-1][2]; tab = lambda t: next(x for x in alle(t) if x[0] == 't')[2]; fuss = lambda t: [x for x in alle(t) if x[0] == 'f']
    if tab(eins)[-1][0][0] != 'A 2.2.1.8': raise SystemExit('Tabelle A 2.2 in Hessen endet auf der ersten Seite mit ' + str(tab(eins)[-1])[:120])
    schluss = tab(zwei).pop()
    if schluss[0][0] != 'A 2.2.2 Garagen, Fliegende Bauten und Sonderbauten': raise SystemExit('Tabelle A 2.2 in Hessen: ' + str(schluss)[:120])
    tab(eins).extend(tab(zwei)); da = [x[1] for x in fuss(eins)]; alle(eins).extend(x for x in fuss(zwei) if x[1] not in da)
    alle(eins)[:] = [x for x in alle(eins) if x[0] != 'f'] + sorted(fuss(eins), key=folge)
    tab(drei).extend(tab(vier)); da = [x[1] for x in fuss(drei)]; alle(drei).extend(x for x in fuss(vier) if x[1] not in da)
    teile.remove(zwei); teile.remove(vier); drei.update(schluessel='a-2-2-2', nr='A 2.2.2', titel='Garagen, Fliegende Bauten und Sonderbauten', gliederung=list(eins['gliederung']))
    alle(drei)[:] = [x for x in alle(drei) if x[0] != 'f'] + sorted(fuss(drei), key=folge)
    for t in (eins, drei): text = text_von(['a', '', [x for x in alle(t) if x[0] != 'f']]); alle(t)[:] = [x for x in alle(t) if x[0] != 'f' or re.search(r'(?<!\*)' + re.escape(x[1].split(' ')[0].rstrip(')')) + r'(?!\*)', text)]


ARGE = 'Bauministerkonferenz (is-argebau.de, Mustervorschriften, Bauaufsicht)'
def ohne_hessen(teile):
    """Fußnoten, mit denen Hessen einen Paragrafen der MBO in die HBO übersetzt («² § 40 Abs. 2 MBO siehe § 43 Abs. 2 HBO»), samt ihren Ziffern im Text"""
    n = 0

    def geh(k):
        nonlocal n
        k[:] = [x for x in k if not (x[0] == 'f' and re.search(r' MBO siehe § .* HBO$', x[1]))]
        for x in k:
            if x[0] == 'p': x[1], m = re.subn(r'(?<=\bMBO)(?:\d(?!\d)|[¹²³⁴-⁹]+)', '', x[1]); n += m
            elif x[0] == 'a': geh(x[2])
            elif x[0] == 'l': [geh(y[1]) for y in x[1]]
    for t in teile: geh(t['inhalt'])
    if n != 6: sys.exit(f'{n} Fußnotenziffern statt sechs')


GLEICHUNGEN_LAERM = {  # im Blatt ein Bild: (Abschnitt, Beginn des ersten und Ende des letzten Absatzes, der dafür gelesen wurde) → was dort steht
    'a-1-2': (r'\(G1\)', r'.*lg\( 10 \+ 10 \)', ['L_G = 10 · lg (10^(0,1·L_V) + 10^(0,1·L_Z)) (G1)']),
    'a-1-4': (r'\(G2\)', r'.*nach Maßgabe von Nummer 6\.4', ['L_r = 10 · lg [1/T_r · Σ (j = 1 … N) T_j · 10^(0,1·(L_Aeq,j−C_met+K_T,j+K_I,j+K_R,j))] (G2)', 'mit', 'T_r = Σ (j = 1 … N) T_j', '= 16 h tags', '= 1 h oder 8 h nachts nach Maßgabe von Nummer 6.4']),
    'a-2-3': (r'LAFmax = 10 lg', r'.*∑ i', ['L_AFmax = 10 · lg Σ (i) 10^(0,1·L_AFmax,i) (G3)']),
    'a-2-4': (r'\(G4\)', r'.*Schallleistungspegel der Schallquelle', ['L_Aeq(s_m) = L_WAeq + DI + K_0 − 20 · lg (s_m) − 11 dB (G4)', 'Darin bedeutet', 'L_WAeq der mittlere A-bewertete Schallleistungspegel der Schallquelle']),
    'a-2-5': (r'\(G5\)$', r'.*Informationshaltigkeit K_T', ['L_Aeq,j = 10 · lg [1/T_j · Σ (k) T_E,k,j · 10^(0,1·L_Aeq,k,j)] (G5)', 'A.2.5.2 Zuschlag für Ton- und Informationshaltigkeit K_T']),
    'a-3-3': (r'KI,j = LAFTeq,j', r'.*\(G6\)', ['K_I,j = L_AFTeq,j − L_Aeq,j (G6)'])}


def laerm(teile):
    """TA Lärm: Die Richtwerte sind eine Tabelle ohne Linien, die sechs Gleichungen Bilder. Die Sammlung hat zwei Hinweise für ihre Leser in die Überschriften geschrieben; die gehören nicht zur
    Vorschrift. Was sie meinen, steht als Fußnote da: Seit 2017 zählen zwei Verweise auf Nummer 6.1 einen Buchstaben zu wenig."""
    t = {x['schluessel']: x for x in teile}; verzeichnis = t['anhang']; teile.remove(verzeichnis)
    namen = dict(re.fullmatch(r'(A\.\d\.\d\.\d) (.+)', y).groups() for a in verzeichnis['inhalt'] for x in a[2] for y in re.split(r' (?=A\.\d\.\d\.\d )', x[1]) if re.match(r'A\.\d\.\d\.\d ', y))
    if len(namen) != 27: raise SystemExit(f'TA Lärm: {len(namen)} Unterabschnitte im Verzeichnis')
    for nr, meint in (('6-5', 'e bis g'), ('7-4', 'c bis g')):
        x = t[nr]; k = x['inhalt'][0][2]; x['titel'], hinweis = x['titel'].split(' (Hinweis der ZSV: ')
        if not re.fullmatch(r'(?:vom )?18\.07\.2017 – Az\.: 4-8822\.10/137/39 Link zum Schreiben\)', k.pop(0)[1]): raise SystemExit(f'TA Lärm {nr}: der Hinweis der Sammlung')
        k.append(['f', f'Redaktioneller Fehler: Seit die urbanen Gebiete eingefügt sind, sind die Buchstaben {meint} gemeint (Schreiben des Bundesumweltministeriums vom 7. Juli 2017).'])
    worte = lambda k: ' '.join(z for x in k for z in ([x[1]] if x[0] == 'p' else [y[0] + ' ' + worte(y[1]) for y in x[1]]))
    k = t['6-1']['inhalt'][0][2]; w = worte(k[1:-1]); zeilen_ = re.findall(r'([a-g]\) in .+?) (?:tags )?(\d\d dB\(A\))(?: nachts (\d\d dB\(A\)))?', w)
    if [(a[:1], b[:2], c[:2]) for a, b, c in zeilen_] != [('a', '70', ''), ('b', '65', '50'), ('c', '63', '45'), ('d', '60', '45'), ('e', '55', '40'), ('f', '50', '35'), ('g', '45', '35')] or len(buchstaben(w)) != sum(len(buchstaben(a + b + c)) + (len('tagsnachts') if c else 0) for a, b, c in zeilen_): raise SystemExit('TA Lärm 6.1: ' + w)
    k[1:-1] = [['t', [[['Immissionsort', 1, 1], ['tags', 1, 1], ['nachts', 1, 1]]], [[[a, 1, 1], [b, 1, 1], [c, 1, 1]] if c else [[a, 1, 1], [b, 2, 1]] for a, b, c in zeilen_]]]
    for x in t['6-5']['inhalt'][0][2]:
        if x[0] == 'l':
            for y in x[1]: y[1][0][1] = y[1][0][1].replace(' Uhr ', ' Uhr\n').replace('tagen 0', 'tagen\n0')
    for nr, (von, bis, gleichung) in GLEICHUNGEN_LAERM.items():
        k = t[nr]['inhalt'][0][2]; i = [n for n, x in enumerate(k) if x[0] == 'p' and re.match(von, x[1])]; j = [n for n, x in enumerate(k) if x[0] == 'p' and re.fullmatch(bis, x[1]) and i and n >= i[0]]
        if len(i) != 1 or not j or j[0] - i[0] > 3: raise SystemExit(f'TA Lärm {nr}: die Gleichung')
        k[i[0]:j[0] + 1] = [['p', x] for x in gleichung]
    index = [(r'\bL(?=(?:AFTeq|AFmax|AF95|WAeq|Weq|WOkt|Aeq|Ceq|WA)\b)', 'L_'), (r'\bT(?=E,k,j\b|j\b)', 'T_'), (r'\bK(?=[TIR],j\b)', 'K_'), (r'\bTe ilzeit\b', 'Teilzeit'), ('Lᵣ', 'L_r'), ('Tⱼ', 'T_j'), ('K₀', 'K_0'), (r'^Nummer 2\.7 Nummer', 'Nummer 2.7\nNummer')]
    offen = lambda x: not re.search(r'[.:;,)\]]$|^A\.\d\.\d\.\d |^Tabelle|^mit$|^=|^Darin|[=·]|^(?:T_j|N|L_\w+(?:,j)?|C_met|K_\w(?:,j)?|DI|s_m) ', x)  # kein Satz zu Ende, keine Überschrift, keine Gleichung und keine Legende

    def index_dazu(n):
        for i, x in enumerate(n):
            if isinstance(x, str):
                for a, b in index: x = re.sub(a, b, x)
                n[i] = x
            elif isinstance(x, list): index_dazu(x)
    gesehen = set()
    for x in teile:
        index_dazu(x['inhalt']); index_dazu(l := [x['titel']]); x['titel'] = l[0]; k = x['inhalt'][0][2]; i = 0
        if not x['schluessel'].startswith('a-'): continue
        while i < len(k) - 1:  # eine tiefgestellte Zeile rückt die nächste ab; der Satz geht weiter
            if k[i][0] == k[i + 1][0] == 'p' and (offen(k[i][1]) or k[i + 1][1] == 'aufzusummieren.'): k[i][1] += ' ' + k.pop(i + 1)[1]
            else: i += 1
        neu = [['a', '', []]]
        for y in k:
            m = re.match(r'(A\.\d\.\d\.\d) ', y[1]) if y[0] == 'p' else None
            if not m: neu[-1][2].append(y); continue
            soll = buchstaben(namen[m[1]]); name, *rest = [z for z in zerteilt(y[1][m.end():], [len(soll)]) if z.strip()]; gesehen.add(m[1])
            if buchstaben(name) != soll: raise SystemExit(f'TA Lärm {m[1]}: {name} statt {namen[m[1]]}')
            neu.append(['a', m[1], [['p', z.strip()] for z in (name, *rest)]])
        x['inhalt'] = [a for a in neu if a[2]]
    if gesehen != set(namen): raise SystemExit(f'TA Lärm: ohne Unterabschnitt {set(namen) - gesehen}')


NDS_MBL = 'Niedersächsisches Ministerialblatt (niedersachsen.de)'
MKBWK = 'Ministerium für Kommunen, Bauen, Wohnen und Kultur Rheinland-Pfalz (mkbwk.rlp.de)'
MLW = 'Ministerium für Landesentwicklung und Wohnen Baden-Württemberg (mlw.baden-wuerttemberg.de)'
HVVTB = {'giltAb': '2025-11-20', 'quelle': 'Hessisches Ministerium für Wirtschaft, Energie, Verkehr, Wohnen und ländlichen Raum, H-VV TB, Einführungserlass vom 10. November 2025'}
# art: 'paragraf' §§, 'nummer' Richtlinie mit 1, 2.1, 'tb' Technische Baubestimmungen. fett: Schriften ohne sprechenden Namen, die fett sind; mager: Überschriften sind
# nicht fett; bilder: wo der Titel einer Zeichnung steht; dann: ein Anhang mit eigener Zählung.
DOKUMENTE = {
    'by-baytb': {'berichtigt': [('anhang-8-anlage-2', 'cyclohexasiloxa n', 'cyclohexasiloxan'), ('anhang-4-4-3', 'brandschutztechni sch', 'brandschutztechnisch'), ('anhang-4-4-3', 'undbrandschutztechnisch', 'und brandschutztechnisch'), ('anhang-10-10-2', 'Dime nsion', 'Dimension'), ('anhang-4-4-3', 'Brandschutz-bekleidung', 'Brandschutzbekleidung', 2), ('anhang-4-4-2', 'Abschnitt 4 2der technischen', 'Abschnitt 4.2 der technischen'), ('anhang-14-10-3', 'Betriebs-zuverlässigkeit', 'Betriebszuverlässigkeit')], 'art': 'tb', 'ohne_seiten': (1, 2, 3, 153), 'kopf_bis': 52, 'lesung': 5, 'aendern': {'anhang-12-anlage-1': formeln_12()}, 'fuss_ab': 790, 'zweispaltig': {n: (315, 323) for n in range(352, 357)}, 'gliedern': {'bezugsquellennachweis': bezugsquellen}, 'giltAb': '2025-11-20', 'stand': 'Ausgabe November 2025 (BayMBl. 2025 Nr. 480)', 'quelle': 'BAYERN.RECHT, BayVV_2132_3_B_15282'},
    'by-hhr': {'art': 'nummer', 'lesung': 2, 'vorspann_ab': r'^Vorbemerkung$', 'giltAb': '2015-10-01', 'stand': 'Fassung März 2015 (AllMBl. 2015 S. 274)', 'quelle': 'BAYERN.RECHT, BayVwV306092'},
    'mv-lbauo': {'art': 'paragraf', 'anziehen': [('2', 'Gebäude mit einer Höhe bis zu 7 m und nicht mehr als zwei'), ('2', 'sonstige Gebäude mit einer Höhe bis zu 7 m'), ('2', 'Gebäude mit einer Höhe bis zu 13 m'), ('2', 'sonstige Gebäude einschließlich unterirdischer'), ('32', 'Solaranlagen, die mit maximal 30 cm Höhe')], 'absetzen': [('26', 'Baustoffe, die nicht mindestens normalentflammbar'), ('63', 'ausgenommen Sonderbauten, prüft die')], 'aendern': {'38': umwehrung_mv, '86': klima_mv,
        '59': noten_mv('Beschlossen ist ein Absatz 4: Die §§ 42a und 42b des Landesverwaltungsverfahrensgesetzes finden auf dieses Gesetz keine Anwendung (Artikel 15 des Gesetzes vom 8. Juli 2026, GVOBl. M-V S. 719). Er gilt erst mit einem Bundesgesetz, frühestens ab dem 1. Juli 2027.', '3'),
        '72': noten_mv('Beschlossen ist, dass statt der Schriftform auch die elektronische Form nach § 3b des Landesverwaltungsverfahrensgesetzes genügt (Artikel 15 des Gesetzes vom 8. Juli 2026, GVOBl. M-V S. 719). Das gilt erst mit einem Bundesgesetz, frühestens ab dem 1. Juli 2027.', '3')},
        'kuenftig': ab_2027_mv, 'giltAb': '2026-07-18', 'stand': 'in der Fassung der Bekanntmachung vom 15. Oktober 2015 (GVOBl. M-V S. 344), zuletzt geändert durch Artikel 5 des Gesetzes vom 8. Juli 2026 (GVOBl. M-V S. 659)', 'quelle': 'Land Mecklenburg-Vorpommern (land-mv.de), Ausgabe des Ministeriums; Gesetz- und Verordnungsblatt Nr. 16 und 20/2026'},
    # GVBl. 2025 Nr. 66: «Erweiterte» (§ 64a), «rechtmäßig bestehender Gebäude» (§ 73 Abs. 1 Satz 2 Nr. 1) und «Radfahrer» (Anlage, Abschnitt I Nr. 1.10.1)
    'he-hbo': {'lesung': 3, 'absetzen': [('67', 'sind auch Berufsangehörige, welche')], 'berichtigt': [('89', 'sowie die führung und ergänzende', 'sowie die Durchführung und ergänzende'), ('anlage', 'bis 50 m3 Brutto', 'bis 50 m³ Brutto'), ('64a', 'Erweitere Genehmigungsfreistellung', 'Erweiterte Genehmigungsfreistellung'), ('73', 'die der Weiternutzung bestehender Gebäude dienen', 'die der Weiternutzung rechtmäßig bestehender Gebäude dienen'), ('anlage', 'für Wanderer und Radwanderer, wenn', 'für Wanderer und Radfahrer, wenn')], 'art': 'paragraf', 'ohne_unicode': True, 'schluss': r'^Herausgeber:$', 'gliedern': {'anlage': anlage_he}, 'glaetten': hessen, 'stand': 'vom 28. Mai 2018 (GVBl. S. 198), zuletzt geändert durch Gesetz vom 14. Oktober 2025 (GVBl. 2025 Nr. 66)', 'giltAb': '2025-10-14', 'quelle': 'Hessisches Ministerium für Wirtschaft, Energie, Verkehr, Wohnen und ländlichen Raum (wirtschaft.hessen.de), HBO-Broschüre'},
    # Die Richtlinien des Landes Hessen stehen als Anhänge in der H-VV TB; je Anhang ein Auszug der Seiten (qpdf): HE 8 474–479, HE 9 480–494, HE 10 495–523, HE 11 524–527, HE 12 528–540.
    'he-hber': {'lesung': 1, 'art': 'paragraf', 'einzug': 26, 'noten_abc': True, 'aendern': {'12': rettungswegen}, **HVVTB, 'stand': 'Anhang HE 8 der H-VV TB vom 10. November 2025 (StAnz. S. 1280)'},
    'he-hvkr': {'art': 'paragraf', **HVVTB, 'stand': 'Anhang HE 9 der H-VV TB vom 10. November 2025 (StAnz. S. 1280)'},
    'he-hvstaettr': {'lesung': 1, 'art': 'paragraf', 'durchgestrichen': True, 'nach': teil_sieben, 'aendern': {'12': toiletten}, **HVVTB, 'stand': 'Anhang HE 10 der H-VV TB vom 10. November 2025 (StAnz. S. 1280)'},
    'he-mschulbaur': {'lesung': 1, 'art': 'nummer', 'noten_abc': True, **HVVTB, 'stand': 'Fassung April 2009, Anhang HE 11 der H-VV TB vom 10. November 2025 (StAnz. S. 1280)'},
    'he-hhhr': {'art': 'nummer', **HVVTB, 'stand': 'Anhang HE 12 der H-VV TB vom 10. November 2025 (StAnz. S. 1280)'},
    # Bauvorlagenerlass Hessen: Anlage 2, Seiten 7–35 der Datei (qpdf); Anlage 1 zählt nur die Vordrucke auf.
    'he-bverl': {'art': 'nummer', 'lesung': 3, 'berichtigt': [('1', '¹⁰ Ggf. zukünftig', '¹⁰⁾ Ggf. zukünftig')], 'absetzen': [('1', 'Für einen Vorbescheid sind diejenigen Bauvorlagen')], 'aendern': {'2': bverl_2, '25': bverl_25}, 'giltAb': '', 'stand': 'vom 4. August 2026, Anlage 2', 'quelle': 'Hessisches Ministerium für Wirtschaft, Energie, Verkehr, Wohnen und ländlichen Raum'},
    'bw-vwvtb': {'kopf_vor': 60, 'berichtigt': [('anlage-c-2-1-4', '(50)2)', '(50)²⁾', 2), ('anlage-c-2-1-4', '(200)2)', '(200)²⁾'), ('anlage-a-6-2-5', 'Anwendungs gebiet', 'Anwendungsgebiet'), ('anlage-a-6-2-5', 'Grenzab maße', 'Grenzabmaße')], 'lesung': 3, 'art': 'tb', 'noten_fest': ('teil-e',), 'fett_auch': (156, r'D 3 Technische Dokumentation'), 'aendern': {'teil-e': bezuege_bw, 'anlage-a-1-2-4-8': gleichungen_bw}, 'zweispaltig': {n: (300, 312) for n in range(157, 164)}, 'giltAb': '2026-01-12', 'stand': 'vom 10. Dezember 2025 (GABl. 2025 Nr. 12 S. 1182)', 'quelle': MLW},
    'bw-holzbaurl': {'lesung': 3, 'art': 'nummer', 'als_bild': ('Tabelle 6',), 'bilder': 'unten', 'bilder_fest': {7: [((66, 172, 530, 413), 'Tabelle 1'), ((66, 493, 530, 734), 'Tabelle 2')], 8: [((66, 443, 530, 662), 'Tabelle 3')], 9: [((66, 87, 530, 310), 'Tabelle 4'), ((66, 523, 530, 732), 'Tabelle 5')],
        17: [((66, 77, 540, 545), 'Tabelle 6')], 22: [((66, 570, 530, 690), 'Tabelle A 1.4.1')], 23: [((66, 213, 530, 433), 'Tabelle A 1.4.2'), ((66, 480, 530, 728), 'Tabelle A 1.4.3')],
        25: [((66, 228, 530, 312), 'Prinzipskizze A 2.1: Darstellung Fußbodenaufbau – Zuweisung d₁/d₂ (Horizontalschnitt)'), ((66, 394, 540, 735), 'Tabelle A 2.1')], 27: [((66, 85, 530, 529), 'Tabelle A 3.1')]}, 'dann': [{'ab': r'^A 1 +Nachweis', 'vor': 'A ', 'wurzel': 'Anhänge'}], 'stand': 'Fassung November 2025', 'quelle': MLW},
    'ni-holzbaurl': {'lesung': 3, 'art': 'nummer', 'als_bild': ('Tabelle 6',), 'nach': ohne_anhangzeile, 'ohne_unicode': True, 'kopf_bis': 60, 'kopf_auch': r'Nds\. MBl\. 2025', 'ersetzen': [(r'A n h a n g +(\d) ?(?=[ ,])', r'Anhang \1')], 'aendern': {'4-3': buchstabe_a}, 'ohne_seiten': (1, 2), 'bilder': 'unten', 'bilder_fest': {7: [((66, 107, 530, 335), 'Tabelle 1'), ((66, 427, 530, 655), 'Tabelle 2')], 8: [((66, 366, 530, 572), 'Tabelle 3')], 9: [((66, 96, 530, 304), 'Tabelle 4'), ((66, 529, 530, 739), 'Tabelle 5')],
        17: [((66, 84, 540, 551), 'Tabelle 6')], 22: [((66, 572, 530, 710), 'Tabelle A 1.4.1')], 23: [((66, 200, 530, 419), 'Tabelle A 1.4.2'), ((66, 467, 530, 731), 'Tabelle A 1.4.3')],
        25: [((66, 236, 530, 334), 'Prinzipskizze A 2.1: Darstellung Fußbodenaufbau – Zuweisung d₁/d₂ (Horizontalschnitt)'), ((66, 412, 540, 783), 'Tabelle A 2.1')], 27: [((66, 84, 530, 547), 'Tabelle A 3.1')]}, 'dann': [{'ab': r'^A 1 +Nachweis', 'vor': 'A ', 'wurzel': 'Anhänge'}],
        'giltAb': '2025-11-21', 'stand': 'Fassung 11/2025, Anlage 2 zum Runderlass vom 20. November 2025 (Nds. MBl. 2025 Nr. 550)', 'quelle': 'Niedersächsisches Ministerialblatt (mw.niedersachsen.de)'},
    'bw-lar': {'lesung': 1, 'art': 'nummer', 'stand': 'Fassung November 2025', 'quelle': MLW},
    # Die Zeichnungen der LüAR sind Linien, keine Bilder: Ausschnitt und Titel von Hand.
    'bw-luear': {'lesung': 1, 'art': 'nummer', 'bilder': 'oben', 'bilder_fest': {14: [((66, 168, 552, 580), 'Bild 1.1: Schottlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Decken')],
        15: [((66, 92, 552, 432), 'Bild 1.2: Schachtlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Schachtwände')],
        16: [((66, 100, 600, 382), 'Bild 1.3: Lüftungsanlagen mit getrennten Haupt- und getrennten Außenluft- oder Fortluftleitungen ohne Absperrvorrichtungen'), ((66, 465, 600, 782), 'Bild 1.4: Lüftungsanlagen mit getrennten Hauptleitungen und gemeinsamer Außenluft- oder Fortluftleitung mit Rauchschutzklappe')],
        17: [((60, 400, 552, 635), 'Bild 2.1: Schottlösung')], 18: [((60, 85, 560, 330), 'Bild 2.2: Schachtlösung')], 19: [((66, 150, 560, 620), 'Bild 3.1: notwendiger Flur unbelüftet')], 20: [((66, 84, 600, 694), 'Bild 3.2: notwendiger Flur belüftet')],
        21: [((66, 140, 590, 690), 'Abluftanlagen mit Leitungen und Ventilatoren aus brennbaren Baustoffen ohne Absperrvorrichtungen')],
        22: [((66, 128, 552, 330), 'Bild 5.1: Begrenzung der Krafteinleitung mit Leitungsverziehung'), ((66, 360, 552, 592), 'Bild 5.2: Begrenzung der Krafteinleitung mit Bogen')],
        23: [((66, 120, 552, 460), 'Bild 6.1: Lüftungsanlagen zur Be- und Entlüftung von Wohnungen bzw. abgeschlossene Nutzungseinheiten max. 200 m²'), ((66, 575, 552, 705), 'Bild 6.2: Beispiel für Schottlösung für Lüftungsanlagen nach DIN 18017-3:2022-05 maximaler Anschlussquerschnitt der Absperrvorrichtungen: 350 cm²')],
        24: [((66, 84, 780, 280), 'Bild 6.3.1 Bild 6.3.2 Bild 6.3.3')]}, 'dann': [{'ab': r'^Schematische Darstellungen$', 'name_nr': 'Darstellung ', 'wurzel': 'Schematische Darstellungen'}], 'aendern': {'darstellung-6': schachtloesung}, 'stand': 'Fassung November 2025', 'quelle': MLW},
    'bw-indbaurl': {'art': 'nummer', 'lesung': 3, 'nach': halbe_noten, 'aendern': {'6-2': industrie_bw}, 'stand': 'Fassung November 2025', 'quelle': MLW},
    'bw-sysboer': {'lesung': 1, 'art': 'nummer', 'stand': 'Fassung November 2025', 'quelle': MLW},
    'bw-feuerwehr': {'art': 'nummer', 'vorspann_ab': r'^I\.$', 'schnitte': {'1': (3, (60, 375, 322, 605)), '2': (5, (60, 462, 500, 650)), '3': (7, (60, 72, 450, 246))}, 'aendern': {
        '3-1': flaechen_bw('1', 'Bild 1: Kurven in Zu- und Durchfahrten', 'Kurve: Außenradius 10,50 m, Breite mindestens 5 m; davor und dahinter mindestens 11 m Übergangsbereich auf 3 m Breite; Fahrspuren je mindestens 1,10 m, Zwischenraum 0,80 m', True),
        '4-2': flaechen_bw('2', 'Bild 2: Aufstellflächen entlang der Außenwand bzw. rechtwinklig zur Außenwand', 'Entlang der Außenwand: mindestens 5 m breit, 8 m über die letzte Anleiterstelle hinaus, Abstand mindestens 3 m bis höchstens 9 m, ab Brüstungshöhe 18 m bis höchstens 6 m. Rechtwinklig: mindestens 5 m breit und 11 m lang, Abstand höchstens 1 m, seitlich höchstens 9 m bzw. 6 m bis zur entferntesten Stelle'),
        '5': flaechen_bw('3', 'Bild 3: Bewegungsflächen', 'Bewegungsflächen mindestens 7 m x 12 m, neben der Zufahrt mit Übergangsbereichen von mindestens 4 m oder an ihrem Ende')},
        'berichtigt': [('6-1', 'herzustelle#n', 'herzustellen')], 'giltAb': '2026-01-12', 'stand': 'vom 7. November 2025 (Az. MLW21-26-11/5)', 'quelle': MLW},
    'ni-vvtb': {'lesung': 2, 'art': 'tb', 'mager': True, 'ohne_unicode': True, 'davor': erlass_ni, 'aendern': {'anlage-a-1-2-1-4': schnee_ni}, 'berichtigt': [('anlage-a-1-2-4-1-1', '(Meridianλ λ beulen)', '(Meridianbeulen)'), ('a-2-2-1', '1996-063)', '1996-06³⁾'), ('a-2-2-1', 'Leitungsanlagen-Richtlinie\n– LAR', 'Leitungsanlagen-Richtlinie – LAR'), ('a-2-2-1', '– Holz-BauRL', '– HolzBauRL'),
        ('anlage-a-1-2-1-4', '2 Anzusetzende Schneelast: s_k = 5,5 KN/m.', 'Anzusetzende Schneelast: s_k = 5,5 KN/m².')],
        'ohne_seiten': (1, 2, 3), 'giltAb': '2025-11-21', 'stand': 'Fassung November 2025, Runderlass vom 20. November 2025 (Nds. MBl. 2025 Nr. 550)', 'quelle': 'Niedersächsisches Ministerialblatt (mw.niedersachsen.de)'},
    # Niedersachsen druckt seine eigenen Fassungen in den Anlagenbänden des Ministerialblatts
    'ni-lar': {'art': 'nummer', 'seiten': (423, 430), 'kopf_bis': 60, 'spiegel': dict(enumerate((77, 82, 77, 99, 77, 99, 77, 99), 1)), 'ohne_verzeichnis': True, 'start': 2, 'mager': True, 'kopf_tiefe': 1, 'stand': 'Fassung März 2021 (Nds. MBl. 2021 Nr. 23, 3. Anlagenband, S. 421)', 'quelle': NDS_MBL},
    'ni-luear': {'lesung': 2, 'berichtigt': [('darstellung-1-1', 'kann auch in V anderen', 'kann auch in anderen', 2)], 'art': 'nummer', 'seiten': (431, 452), 'kopf_bis': 50, 'spiegel': dict(enumerate((72, 82, 77, 82, 77, 82, 77, 71, 63, 85, 74), 1)), 'ohne_verzeichnis': True, 'ohne_seiten': (22,), 'bilder': 'oben', 'bilder_fest': {
        12: [((76, 130, 552, 640), 'Bild 1.1: Schottlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Decken')], 13: [((66, 52, 552, 440), 'Bild 1.2: Schachtlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Schachtwände')],
        14: [((66, 52, 560, 372), 'Bild 1.3: Lüftungsanlagen mit getrennten Haupt- und getrennten Außenluft- oder Fortluftleitungen ohne Absperrvorrichtungen')], 15: [((60, 51, 560, 460), 'Bild 1.4: Lüftungsanlagen mit getrennten Hauptleitungen und gemeinsamer Außenluft- oder Fortluftleitung mit Rauchschutz')],
        16: [((70, 162, 552, 460), 'Bild 2.1: Schottlösung'), ((70, 474, 552, 760), 'Bild 2.2: Schachtlösung')], 17: [((60, 85, 552, 580), 'Bild 3.1: notwendiger Flur, unbelüftet')], 18: [((70, 52, 560, 672), 'Bild 3.2: notwendiger Flur, belüftet')],
        19: [((50, 85, 552, 640), 'Abluftanlagen mit Leitungen und Ventilatoren aus brennbaren Baustoffen ohne Absperrvorrichtungen')], 20: [((78, 118, 552, 338), 'Bild 5.1: Begrenzung der Krafteinleitung mit Leitungsverziehung'), ((78, 342, 552, 530), 'Bild 5.2: Begrenzung der Krafteinleitung mit Bogen')],
        21: [((62, 74, 552, 500), 'Bild 6.1: Lüftungsanlagen zur Lüftung von Wohnungen und abgeschlossenen Nutzungseinheiten mit nicht mehr als 200 m² Grundfläche'), ((62, 565, 552, 755), 'Bild 6.2: Beispiel für Schottlösung für Lüftungsanlagen nach DIN 18017-3:2009-09; maximaler Anschlussquerschnitt der Absperrvorrichtungen: 350 cm²')]},
        'schnitte': {'quer': (22, (93, 78, 270, 664))}, 'quer': ('ni-luear-quer',), 'dann': [{'ab': r'^Schematische Darstellungen$', 'name_nr': 'Darstellung ', 'wurzel': 'Schematische Darstellungen'}], 'aendern': {'darstellung-1-1': getrennt(r' (?=zu [23]\) )'), 'darstellung-5': getrennt(r' (?=\* Es gilt )'), 'darstellung-6': schacht_ni}, 'stand': 'Fassung März 2021 (Nds. MBl. 2021 Nr. 23, 3. Anlagenband, S. 429)', 'quelle': NDS_MBL},
    # Der Text steht in abschriften/ni-feuerwehr.txt: Im Heft haben die Schriften keine lesbaren Zeichen. Von hier kommen nur die gescannten Zeichnungen.
    'ni-feuerwehr': {'art': 'nummer', 'nur_bilder': True, 'seiten': (161, 166), 'schnitte': {'1': (4, (50, 305, 512, 640)), '2': (5, (105, 44, 548, 358)), '3': (5, (145, 392, 485, 634)), '4': (6, (56, 44, 480, 246))}},
    'be-vvtb': {'art': 'tb', 'ohne_absatz': [('anhang-14-10-3', 's')], 'noten_absatz': ('anhang-10-4-1',), 'ziffern_hoch': [(221, 'Minuten', '3'), (270, 'ISO 17025', '4')], 'durchgestrichen': (.753, 0, 0), 'davor': erlass(1, r'Auf Grund des § 86a', r'Senatsverwaltung für Stadtentwicklung', 'vom 29. April 2026 (ABl. S. 1210)'), 'berichtigt': [('anlage-a-1-2-2-1', 'Blnangewendet', 'Bln angewendet'), ('a-2-2-1', '(MSys-BöR)', '(MSysBöR)'), ('anhang-4-5-5', 'als Türen gelten, und', 'als Türen gelten und'), ('anhang-8-anlage-2', 'cistrans-', 'cis-trans-'), ('anlage-a-6-2-5', 'kurz zeitig', 'kurzzeitig'), ('anlage-a-6-2-5', 'lang zeitig', 'langzeitig'), ('anhang-c-5', 'nicht- brennbaren', 'nichtbrennbaren'), ('anhang-4-4-3', 'brand-schutztechnisch', 'brandschutztechnisch'), ('anhang-4-4-3', 'Brandschutz-bekleidung', 'Brandschutzbekleidung', 14), ('anlage-a-1-2-1-4', '2,3 µi. s_k', '2,3 µ_i · s_k')], 'lesung': 4, 'fuss_ab': 780, 'aendern': {'anhang-c-1': loeschwasser_be, 'anhang-c-3': loeschwasser_hinweis, 'anhang-c-4': loeschwasser_hinweis, 'anhang-12-anlage-1': formeln_12('Beton Durchbrüche Kernbeton durch Stege Schalungssteine Riegel Stütze tons', 'Betons')}, 'zweispaltig': {n: (315, 323) for n in range(384, 388)}, 'gliedern': {'bezugsquellennachweis': bezugsquellen}, 'ersetzen': [('\uf06cv', 'ℓ_v'), (r'EI 90 \(i\uf06co\)', 'EI 90 (i→o)'), (r'EI 90-ef \(i\uf06co\)', 'EI 90-ef (i←o)'), ('\uf074', '⧫')], 'anhang_abc': True, 'kopf_bis': 56, 'ohne_seiten': (1, 2, 3, 8, 185), 'giltAb': '2026-05-16', 'stand': 'vom 29. April 2026 (ABl. S. 1210)', 'quelle': 'Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen (berlin.de)'},
    'sh-vvtb': {'lesung': 4, 'art': 'tb', 'ziffern_hoch': [(178, 'einseitiger', '1'), (205, 'ausgeht.', '2'), (269, 'angegeben)', '2'), (269, 'zutreffend', '1'), (269, 'angegeben', '2', 2), (270, 'fend', '1'), (270, 'angegeben', '2', 2)],
        'davor': erlass_sh, 'ersetzen': [('\uf074', '⧫'), ('Nicht besetzt Hinweis:', 'Nicht besetzt\nHinweis:')], 'noten_je_seite': True, 'nach': sh_nachlesen, 'berichtigt': [('anhang-4-4-3', 'Brandschutzbeklei dung', 'Brandschutzbekleidung', 10), ('anhang-4-4-3', 'Brandbeanspruchun g', 'Brandbeanspruchung', 2), ('anhang-4-4-3', 'brandschutztechni sch', 'brandschutztechnisch', 2), ('anlage-a-1-2-1-4', '2,3 μᵢ. s_k', '2,3 μᵢ · s_k'), ('anhang-14-10-3', 'Nennansprechbedingun gen', 'Nennansprechbedingungen', 2), ('a-2-2-2', 'Beherbergungsstätten-verordnung', 'Beherbergungsstättenverordnung'), ('anhang-8-anlage-2', 'mono-npropylether', 'mono-n-propylether'), ('anhang-8-anlage-2', 'mono-nbutylether', 'mono-n-butylether', 2), ('anhang-8-anlage-2', 'mono-tbutylether', 'mono-t-butylether'),
        ('anhang-10-3', 'Geringfügigkeits-schwellen', 'Geringfügigkeitsschwellen'), ('anhang-11-2-1', 'ober-flächenbündig', 'oberflächenbündig'), ('anhang-14-10-3', 'Betriebs-zuverlässigkeit', 'Betriebszuverlässigkeit'), ('anhang-17-4-3', 'Auffang-wannen', 'Auffangwannen')],
        'aendern': {'anhang-12-anlage-1': formeln_12('dürfen', 'darf', (('es darf keine Zugspannung', 'es dürfen keine Zugspannung'),))}, 'ohne_seiten': (1, 2, 3), 'zweispaltig': {n: (315, 323) for n in range(329, 334)}, 'gliedern': {'bezugsquellennachweis': bezugsquellen}, 'kopf_bis': 56, 'kopf_klein': True, 'fett_zeilen': r'Abkürzungsverzeichnis|Literatur- und Normenverzeichnis|Literatur', 'ohne_kopf': True, 'bilder_fest': {
        26: [((106, 550, 305, 624), 'Bild: Vertikale Stoßfuge in Wandebene bei Brandwänden')], 148: [((66, 106, 330, 264), 'Bild 1: Übergreifungsstoß mit bestehender Bewehrung für Bewehrungsanschlüsse von Platten und Balken'),
        ((66, 303, 330, 500), 'Bild 2: Übergreifungsstoß mit bestehender Bewehrung einer biegebeanspruchten Stütze oder Wand an ein Fundament. Die Bewehrungsstäbe sind zugbeansprucht.'), ((66, 553, 380, 700), 'Bild 3: Endverankerung von Platten oder Balken')],
        149: [((66, 64, 300, 262), 'Bild 4: Bewehrungsanschlüsse überwiegend auf Druck beanspruchter Bauteile'), ((66, 300, 420, 464), 'Bild 5: Verankerung von Bewehrung zur Abdeckung der Zugkraftlinie im auf Biegung beanspruchten Bauteil')],
        150: [((66, 100, 530, 316), 'Bild 6: Abstände zwischen existierenden und nachträglich zu installierenden Bewehrungsstäben und Abstand zum (parallelen) Rand.')], 196: [((66, 243, 530, 597), 'Abbildung 1: Ansicht und Grundriss des Prüfstandes')],
        197: [((60, 78, 530, 655), 'Abbildung 2: Messstellen am Prüfstand')], 221: [((66, 66, 548, 268), 'Abbildung 1: Beispiel einer Gruppeneinteilung')], 259: [((66, 265, 530, 446), 'Abb. 1: Statische Modelle für horizontale Scherkräfte H_Ed')],
        260: [((66, 332, 300, 478), 'Abb. 2: Bezeichnungen')], 261: [((66, 118, 372, 402), 'Abb. 3: Höhe d_c einer durchgehenden Strebe')], 316: [((66, 79, 240, 356), 'Bild 1. Kennzeichnung')]}, 'satz_darunter': r'[\n ](?=§ 85a Abs\. 1 Satz 3 LBO gilt nicht|Bauliche Anlagen müssen nach § 13|Grundstücksentwässerungsanlagen müssen so)', 'giltAb': '2025-06-05', 'stand': 'Ausgabe März 2025, Erlass vom 5. Mai 2025 (Amtsbl. Schl.-H. 2025/206)', 'quelle': 'Ministerium für Inneres, Kommunales, Wohnen und Sport des Landes Schleswig-Holstein (schleswig-holstein.de)'},
    'he-vvtb': {'art': 'tb', 'absaetze_trennen': 'anhang-he-8-', 'titel_fest': {
        'anhang-he-5': ('Muster einer Verordnung über den Bau von Betriebsräumen für elektrische Anlagen (EltBauVO)¹', '1'), 'anhang-he-6': ('Muster-Richtlinie über brandschutztechnische Anforderungen an Lüftungsanlagen (Muster-Lüftungsanlagen-Richtlinie M-LüAR)¹',),
        'anhang-he-8': ('Hessische Beherbergungsstättenrichtlinie (H-BeR)ᵃ', 'a)'), 'anhang-he-12': ('Hessische Richtlinie über den Bau und Betrieb von Hochhäusern (Hessische-Hochhaus-Richtlinie – H-HHR)*', '*'),
        'anhang-he-13': ('Muster-Richtlinie über den baulichen Brandschutz im Industriebau¹ (Muster-Industriebau-Richtlinie – MIndBauRL)²', '2'), 'anhang-he-14': ('Bauaufsichtliche Richtlinie über die Lüftung fensterloser Küchen, Bäder und Toilettenräume in Wohnungen¹', '1'),
        'anhang-he-15': ('Muster-Richtlinie über brandschutztechnische Anforderungen an Bauteile und Außenwandbekleidungen in Holzbauweise¹ (MHolzBauRL)', '1')},
        'ohne_absatz': [('anlage-a-1-2-1-4', 'i i')], 'ziffern_hoch': [(242, 'Dauerfunktionsprüfung', '2', 2), (344, 'Teillast)', '2', 2), (344, 'kW', '12'), (345, 'Teillast)', '2'), (345, 'zutreffend)', '1'), (345, 'angegeben)', '2', 2), (345, 'zutreffend', '1'), (345, 'angegeben', '2'),
        (578, 'Musterbauordnung', '10'), (586, 'Musterbauordnung', '15'), (587, 'Bauvorlagen', '1'), (587, 'Musterbauordnung', '19')],
        'davor': erlass(2, r'Auf Grund des § 90', r'Seite 1 von', 'Einführungserlass vom 10. November 2025 (StAnz. S. 1280)'), 'lesung': 4, 'noten_abc': ('anhang-he-8', 'anhang-he-11'), 'als_bild': ('Tabelle 6', 'Tabelle zu Kurven, Bild 1'), 'aendern': {'anhang-12-anlage-1': formeln_12()}, 'fuss_ab': 780, 'durchgestrichen': True, 'fuss_heraus': (121, 132, 760), 'zweispaltig': {n: (308, 315) for n in range(596, 602)}, 'gliedern': {'bezugsquellennachweis': bezugsquellen}, 'nach': he_nachlesen, 'bilder_fest': {
        195: [((70, 116, 320, 273), 'Bild 1'), ((70, 339, 285, 531), 'Bild 2'), ((70, 606, 375, 747), 'Bild 3')], 196: [((70, 71, 280, 261), 'Bild 4'), ((70, 319, 395, 478), 'Bild 5')], 197: [((69, 106, 500, 313), 'Bild 6')], 280: [((70, 64, 542, 261), 'Abbildung 1: Beispiel einer Gruppeneinteilung')], 330: [((68, 333, 541, 524), 'Abb. 1: Statische Modelle')],
        332: [((62, 70, 250, 223), 'Abb. 2: Bezeichnungen')], 407: [((69, 351, 176, 540), 'Bild 1: Kennzeichnung')], 426: [((69, 62, 547, 705), 'Tabelle zu Kurven, Bild 1')], 427: [((69, 62, 547, 706), 'Bilder zu Zufahrten und Aufstellflächen')], 428: [((69, 62, 547, 705), 'Bilder zu Aufstellflächen')], 459: [((60, 211, 545, 602), 'Bild 1.1: Schottlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Decken')],
        460: [((60, 128, 545, 470), 'Bild 1.2: Schachtlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Schachtwände')],
        461: [((60, 112, 562, 396), 'Bild 1.3: Lüftungsanlagen mit getrennten Haupt- und getrennten Außenluft- oder Fortluftleitungen ohne Absperrvorrichtungen'), ((60, 452, 562, 748), 'Bild 1.4: Lüftungsanlagen mit getrennten Hauptleitungen und gemeinsamer Außenluft- oder Fortluftleitung mit Rauchschutz')],
        463: [((52, 218, 545, 440), 'Bild 2.1: Schottlösung'), ((52, 494, 545, 734), 'Bild 2.2: Schachtlösung')], 464: [((60, 165, 545, 650), 'Bild 3.1: notwendiger Flur unbelüftet')], 465: [((40, 98, 545, 732), 'Bild 3.2: notwendiger Flur belüftet')],
        466: [((60, 158, 574, 718), 'Bild 4: Abluftanlagen aus brennbaren Baustoffen ohne Absperrvorrichtungen')], 467: [((60, 143, 545, 344), 'Bild 5.1: Begrenzung der Krafteinleitung mit Leitungsverziehung'), ((60, 376, 545, 550), 'Bild 5.2: Begrenzung der Krafteinleitung mit Bogen')],
        468: [((60, 140, 545, 470), 'Bild 6.1: Lüftungsanlagen zur Be- und Entlüftung von Wohnungen bzw. abgeschlossene Nutzungseinheiten max. 200 m²'), ((60, 560, 545, 690), 'Bild 6.2: Beispiel für Schottlösung für Lüftungsanlagen nach DIN 18017-3:2009-09 maximaler Anschlussquerschnitt der Absperrvorrichtungen: 350 cm²')],
        469: [((66, 84, 800, 282), 'Bild 6.3.1 Bild 6.3.2 Bild 6.3.3')], 523: [((60, 62, 545, 735), 'Muster des Befähigungszeugnisses')],
        559: [((117, 295, 349, 339), 'Formel zum Faktor F')], 578: [((69, 202, 509, 477), 'Prinzipskizze 1')], 579: [((69, 308, 236, 416), 'Prinzipskizze 2'), ((69, 466, 236, 573), 'Prinzipskizze 3')], 580: [((69, 70, 346, 249), 'Prinzipskizze 4'), ((69, 393, 467, 618), 'Prinzipskizze 5')], 583: [((69, 70, 526, 464), 'Prinzipskizze 6')], 584: [((66, 97, 535, 566), 'Tabelle 6')],
        585: [((69, 70, 315, 241), 'Prinzipskizze 7'), ((69, 385, 315, 556), 'Prinzipskizze 8')], 586: [((69, 149, 527, 308), 'Prinzipskizze 9'), ((69, 426, 232, 590), 'Prinzipskizze 10')], 590: [((69, 556, 488, 636), 'Prinzipskizze A 2.1')], 591: [((66, 95, 535, 350), 'Tabelle A 2.1')], 592: [((69, 70, 448, 318), 'Prinzipskizze A 3.1')],
        593: [((69, 585, 506, 715), 'Prinzipskizze A 3.2')], 594: [((69, 149, 290, 280), 'Prinzipskizze A 3.3'), ((69, 371, 290, 495), 'Prinzipskizze A 3.4')], 595: [((69, 70, 290, 196), 'Prinzipskizze A 3.5')]},
        'kopf_bis': 56, 'kopf_auch': r'Anhang HE \d+ [A-ZH]|Außenwandbekleidungen in Holzbauweise \(MHolzBauRL\)$', 'ohne_seiten': (1, 3, 4, 5, 6, 7, 11, 184, 185, 186), 'berichtigt': [('anhang-he-5', '²::', 'Aufgrund von § 85 Abs. 1 Nr. 1 und Nr. 4 MBO wird verordnet²:'), ('anhang-4-4-3', 'Brandschutzbekleid ung', 'Brandschutzbekleidung', 2), ('anhang-4-4-3', 'Brandschutzbekleidun g', 'Brandschutzbekleidung'), ('anhang-8-anlage-2', 'Dodecamethylcyclohexasilox an', 'Dodecamethylcyclohexasiloxan'), ('anhang-10-10-2', 'Kohlenwasserstof fe', 'Kohlenwasserstoffe'), ('anhang-13-3', '10 log(SR/10m²)', '10 log(S_R/10m²)')],
        'giltAb': '2025-11-20', 'stand': 'vom 10. November 2025 (StAnz. S. 1280)', 'quelle': 'Hessisches Ministerium für Wirtschaft, Energie, Verkehr, Wohnen und ländlichen Raum (wirtschaft.hessen.de)'},
    # Rheinland-Pfalz führt eigene Fassungen ein; vier stehen als Anhang bei seiner VV-TB, zwei kamen 2026 dazu.
    'rp-schulbaur': {'lesung': 1, 'art': 'nummer', 'stand': 'Fassung vom 29. Mai 2026', 'quelle': MKBWK},
    'rp-dba': {'art': 'nummer', 'bilder': 'beide', 'mager': True, 'nach': anlage_dba, 'stand': 'Fassung vom 29. Mai 2026', 'quelle': MKBWK},
    'rp-lar': {'lesung': 1, 'art': 'nummer', 'stand': 'Fassung September 2020, mit Berichtigung vom 14. März 2025 (Anhang A der VV-TB RP vom 8. Mai 2022)', 'quelle': MKBWK},
    'rp-sysboer': {'lesung': 1, 'art': 'nummer', 'stand': 'Fassung September 2005 (MinBl. 2006 S. 257)', 'quelle': MKBWK},
    'rp-indbaurl': {'lesung': 2, 'art': 'nummer', 'aendern': {'6-2': industrie_rp, '7-5': industrie_7_5_rp}, 'nach': halbe_noten, 'stand': 'Fassung Januar 2020 (Anhang C der VV-TB RP vom 8. Mai 2022)', 'quelle': MKBWK},
    'rp-feuerwehr': {'art': 'nummer', 'aendern': {'3': kurven_rp, '4': und_13}, 'bilder': 'unten', 'bilder_fest': {2: [((66, 365, 552, 757), 'Bild 1: Kurven in Zu- oder Durchfahrten')], 4: [((66, 200, 560, 578), 'Bild 2: Aufstellflächen entlang von Außenwänden')],
        5: [((66, 215, 552, 642), 'Bild 3: Aufstellflächen rechtwinklig zu Außenwänden')], 6: [((66, 300, 552, 534), 'Bild 4: Bewegungsflächen (im Blatt als Bild 3 bezeichnet)')]}, 'stand': 'Fassung Februar 2025 (Anhang C der VV-TB RP vom 20. Dezember 2024)', 'quelle': MKBWK},
    'rp-luear': {'lesung': 2, 'art': 'nummer', 'bilder': 'oben', 'bilder_fest': {15: [((66, 160, 552, 600), 'Bild 1.1: Schottlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Decken')],
        16: [((66, 68, 552, 490), 'Bild 1.2: Schachtlösung Brandschutzklappen an den Durchdringungsstellen der feuerwiderstandsfähigen Schachtwände')],
        17: [((66, 68, 552, 780), 'Bild 1.3: Lüftungsanlagen mit getrennten Haupt- und getrennten Außenluft- oder Fortluftleitungen ohne Absperrvorrichtungen')],
        18: [((66, 68, 552, 556), 'Bild 1.4: Lüftungsanlagen mit getrennten Hauptleitungen und gemeinsamer Außenluft- oder Fortluftleitung mit Rauchschutz')],
        19: [((60, 200, 552, 500), 'Bild 2.1: Schottlösung'), ((60, 507, 552, 775), 'Bild 2.2: Schachtlösung')], 20: [((66, 121, 552, 662), 'Bild 3.1: notwendiger Flur unbelüftet')], 21: [((66, 68, 552, 765), 'Bild 3.2: notwendiger Flur belüftet')],
        22: [((66, 104, 552, 660), 'Abluftanlagen mit Leitungen und Ventilatoren aus brennbaren Baustoffen ohne Absperrvorrichtungen')],
        23: [((66, 121, 552, 408), 'Bild 5.1: Begrenzung der Krafteinleitung mit Leitungsverziehung'), ((66, 412, 552, 634), 'Bild 5.2: Begrenzung der Krafteinleitung mit Bogen')],
        24: [((66, 108, 552, 566), 'Bild 6.1: Lüftungsanlagen zur Be- und Entlüftung von Wohnungen bzw. abgeschlossene Nutzungseinheiten max. 200 m²'), ((66, 571, 552, 785), 'Bild 6.2: Beispiel für Schottlösung für Lüftungsanlagen nach DIN 18017-3:2009-09 maximaler Anschlussquerschnitt der Absperrvorrichtungen: 350 cm²')],
        25: [((66, 84, 825, 272), 'Bild 6.3.1 Bild 6.3.2 Bild 6.3.3')]}, 'dann': [{'ab': r'^Schematische Darstellungen$', 'name_nr': 'Darstellung ', 'wurzel': 'Schematische Darstellungen'}], 'aendern': {'darstellung-6': schachtloesung},
        'stand': 'Fassung September 2020 (Anhang B der VV-TB RP vom 8. Mai 2022)', 'quelle': MKBWK},
    'bund-mvvtb': {'art': 'tb', 'kopf_bis': 60, 'lesung': 5, 'stand': 'Ausgabe 2025/1 vom 20. Mai 2025, mit Druckfehlerberichtigung vom 29. Juli 2025', 'quelle': ARGE},
    'bund-mrflfw': {'art': 'nummer', 'ohne_seiten': (4, 5, 6, 7, 8), 'aendern': {'3': flaechen('3'), '9': flaechen('9'), '10': flaechen('10'), '13': flaechen('13')},
        'schnitte': {'1': (6, (64, 325, 545, 655)), '2': (7, (147, 50, 556, 378)), '3': (7, (147, 408, 490, 655)), '4': (8, (120, 155, 540, 372))}, 'stand': 'Fassung Februar 2007, zuletzt geändert Oktober 2009', 'quelle': ARGE},
    # Eingeführt ist überall die Fassung von 2020, auch nach der MVV TB 2026/1; die Bauministerkonferenz zeigt nur noch die neueste. Hessen druckt die von 2020 ab
    # (H-VV TB, Seiten 430–438) und sagt in Fußnoten, welcher Paragraf der HBO gemeint ist; die gehören nicht zum Muster.
    'bund-mlar': {'berichtigt': [('4-1', 'von Wohnungen.,', 'von Wohnungen,')], 'art': 'nummer', 'lesung': 2, 'nach': ohne_hessen, 'stand': 'Fassung vom 10. Februar 2015, zuletzt geändert am 3. September 2020', 'quelle': 'Bauministerkonferenz, abgedruckt als Anhang HE 3 der Hessischen Verwaltungsvorschrift Technische Baubestimmungen (StAnz. 2025 S. 1280)'},
    'bund-mlar26': {'berichtigt': [('4-1', 'von Wohnungen.,', 'von Wohnungen,')], 'lesung': 2, 'art': 'nummer', 'stand': 'Fassung vom 10. Februar 2015, zuletzt geändert am 24. April 2026', 'quelle': ARGE},
    'bund-mluear': {'titel_fest': {'darstellung-4': ('Abluftanlagen mit Leitungen und Ventilatoren aus brennbaren Baustoffen ohne Absperrvorrichtungen (siehe auch Abschnitte 5.1.1 und 6.4.4)', '(siehe auch Abschnitte 5.1.1 und 6.4.4)')}, 'art': 'nummer', 'lesung': 4, 'aendern': {'darstellung-6': schachtloesung}, 'bilder': 'oben', 'bilder_fest': {24: [((66, 170, 532, 672), 'Bild 3.1: notwendiger Flur unbelüftet')], 25: [((66, 97, 532, 770), 'Bild 3.2: notwendiger Flur belüftet')],
        26: [((66, 130, 532, 666), 'Abluftanlagen mit Leitungen und Ventilatoren aus brennbaren Baustoffen ohne Absperrvorrichtungen')]}, 'dann': [{'ab': r'^Schematische Darstellungen$', 'name_nr': 'Darstellung ', 'wurzel': 'Schematische Darstellungen'}], 'stand': 'Fassung vom 29. September 2005, zuletzt geändert am 3. September 2020', 'quelle': ARGE},
    'bund-msysboer': {'art': 'nummer', 'lesung': 2, 'stand': 'Fassung September 2005', 'quelle': ARGE},
    # Die Tabellen der Holzbaurichtlinie haben graue Felder statt Linien und Schemaskizzen in den Zellen: Sie stehen als Bild da.
    'bund-mholzbaurl': {'art': 'nummer', 'als_bild': ('Tabelle 6',), 'lesung': 4, 'berichtigt': [('7-2', 'Brands perre', 'Brandsperre'), ('a-1-4', 'Brettschichtholz elemente [mm] -', 'Brettschichtholzelemente [mm]')], 'bilder': 'unten', 'bilder_fest': {9: [((66, 108, 530, 330), 'Tabelle 1'), ((66, 401, 530, 624), 'Tabelle 2')], 10: [((66, 411, 530, 624), 'Tabelle 3')], 11: [((66, 98, 530, 312), 'Tabelle 4'), ((66, 490, 530, 685), 'Tabelle 5')],
        18: [((66, 90, 530, 633), 'Tabelle 6')], 23: [((66, 415, 530, 517), 'Tabelle A 1.4.1')], 24: [((66, 88, 530, 244), 'Tabelle A 1.4.2'), ((66, 356, 530, 525), 'Tabelle A 1.4.3')],
        26: [((66, 213, 491, 298), 'Prinzipskizze A 2.1: Darstellung Fußbodenaufbau – Zuweisung d₁/d₂ (Horizontalschnitt)'), ((66, 372, 530, 675), 'Tabelle A 2.1')], 28: [((66, 90, 530, 401), 'Tabelle A 3.1')]}, 'dann': [{'ab': r'^A 1 +Nachweis', 'vor': 'A ', 'wurzel': 'Anhänge'}], 'stand': 'Fassung vom 24. September 2024', 'quelle': ARGE},
    'bund-mindbaurl': {'art': 'nummer', 'lesung': 3, 'nach': halbe_noten, 'aendern': {'6-2': industrie_6_2}, 'stand': 'Fassung Mai 2019', 'quelle': ARGE},
    'bund-mschulbaur': {'art': 'nummer', 'stand': 'Fassung vom 9. September 2025', 'quelle': ARGE},
    'bund-mhhr': {'art': 'nummer', 'stand': 'Fassung April 2008, zuletzt geändert Februar 2012', 'quelle': ARGE},
    'bund-mlueftung': {'art': 'nummer', 'aendern': {'2-1': lueftung_2_1}, 'stand': 'Stand April 2009, zuletzt geändert am 1. Juli 2010', 'quelle': ARGE},
    'bund-mdba': {'art': 'nummer', 'lesung': 1, 'anlage_mager': True, 'nach': anlage_dba, 'bilder': 'beide', 'mager': True, 'stand': 'Stand 21. Oktober 2025', 'quelle': ARGE},
    'bund-mwr': {'lesung': 1, 'art': 'nummer', 'vorspann_ab': r'^Erwägungsgründe:$', 'vorspann': 'Erwägungsgründe', 'stand': 'Fassung Mai 2012', 'quelle': ARGE},
    'bund-mbo': {'lesung': 2, 'art': 'paragraf', 'absetzen': [('34', 'sein. ⟨2⟩Tragende Teile von Außentreppen')], 'ohne_zeichen': ('23',), 'stand': 'Fassung November 2002, zuletzt geändert am 26./27. September 2024', 'quelle': ARGE},
    'bund-mbauvorlv': {'lesung': 2, 'art': 'paragraf', 'bilder': 'beide', 'bilder_fest': {10: [((60, 172, 530, 725), 'Zeichen und Farben für Bauvorlagen')]}, 'stand': 'Fassung Februar 2007, zuletzt geändert am 25. September 2020', 'quelle': ARGE},
    'bund-mgarvo': {'art': 'paragraf', 'lesung': 2, 'stand': 'Fassung vom 14. Juli 2022, zuletzt geändert am 10. Dezember 2024', 'quelle': ARGE},
    'bund-mvstaettvo': {'lesung': 3, 'art': 'paragraf', 'aendern': {'12': toiletten}, 'stand': 'Fassung Juni 2005, zuletzt geändert Juli 2014', 'quelle': ARGE},
    'bund-mvkvo': {'lesung': 2, 'art': 'paragraf', 'stand': 'Fassung September 1995, zuletzt geändert Juli 2014', 'quelle': ARGE},
    'bund-mfeuv': {'art': 'paragraf', 'lesung': 3, 'stand': 'Stand September 2007, zuletzt geändert am 28. November 2023', 'quelle': ARGE},
    'bund-meltbauvo': {'titel_fest': {'8': ('Zusätzliche Anforderungen an elektrische Betriebsräume für Energiespeichersysteme', 'systeme')}, 'lesung': 1, 'art': 'paragraf', 'mager': True, 'stand': 'Stand Januar 2009, zuletzt geändert am 22. Februar 2022', 'quelle': ARGE},
    # Das Umweltministerium zeigt nur die Fassung von 1998 und die Änderung; zusammengeführt steht sie in der Vorschriftensammlung der Gewerbeaufsicht.
    'bund-talaerm': {'art': 'nummer', 'lesung': 1, 'absatz_ab': 1.2, 'nach': laerm, 'absetzen': [('1', 'Ist für eine nicht genehmigungsbedürftige Anlage'), ('a-3-2', 'Können wegen Erschwernissen')],
        'berichtigt': [('1', 'BIm-SchG', 'BImSchG'), ('a-3-2', 'wer-den', 'werden'), ('a-3-3', 'vor-herrschende', 'vorherrschende'), ('a-3-5', 'Immissions-orte', 'Immissionsorte')], 'giltAb': '2017-06-09', 'dann': [{'ab': r'^A\.1 +Allgemeine Vorschriften', 'vor': 'A.', 'wurzel': 'Anhang Ermittlung der Geräuschimmissionen'}],
        'stand': 'vom 26. August 1998 (GMBl S. 503), zuletzt geändert am 1. Juni 2017 (BAnz AT 08.06.2017 B5)', 'quelle': 'Vorschriftensammlung der Gewerbeaufsicht Baden-Württemberg, Nr. 4.1.1, Version 01/2017'},
    'bund-bauturbo': {'vorspann_ab': r'^Paragrafenangaben ohne', 'vorspann_mit': True, 'lesung': 2, 'art': 'nummer', 'stand': 'Beschluss der Fachkommission Städtebau vom 18. März 2026', 'quelle': 'Bauministerkonferenz (is-argebau.de, Mustererlasse, Städtebau)'},
    'bund-voba': {'art': 'paragraf', 'lesung': 3, 'spiegel': True, 'zwischen': (r'^Abschnitt 1$', r'^Abschnitt 2$'), 'wurzel': 'Abschnitt 1 Basisparagrafen', 'aendern': {'3a': voba_3a}, 'dazu': ('bund-vobaeu', 'bund-vobavs'),
        'stand': 'Abschnitt 1 von 2019 (BAnz AT 19.02.2019 B2), § 3a ab 1. Januar 2026 (BAnz AT 16.12.2025 B7); Abschnitte 2 und 3 Ausgabe 2026 (BAnz AT 24.08.2026 B6), anzuwenden seit 8. September 2026', 'quelle': 'Fachinformation Bundesbau (fib-bund.de) und Bundesanzeiger'},
    'bund-vobaeu': {'art': 'paragraf', 'zusatz': 'EU', 'allein': True, 'zwischen': (r'^Abschnitt 2$', r'^Abschnitt 3$'), 'wurzel': 'Abschnitt 2 Vergabebestimmungen im Anwendungsbereich der Richtlinie 2014/24/EU (VOB/A – EU)'},
    'bund-vobavs': {'art': 'paragraf', 'zusatz': 'VS', 'allein': True, 'zwischen': (r'^Abschnitt 3$', None), 'wurzel': 'Abschnitt 3 Vergabebestimmungen im Anwendungsbereich der Richtlinie 2009/81/EG (VOB/A – VS)'},
    'bund-vobb': {'art': 'paragraf', 'stand': 'Fassung 2016 (BAnz AT 19.01.2016 B3, berichtigt BAnz AT 01.04.2016 B1)', 'quelle': 'Fachinformation Bundesbau (fib-bund.de), konsolidierte Fassung'},
}

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in DOKUMENTE: raise SystemExit(__doc__)
    if DOKUMENTE[sys.argv[1]].get('nur_bilder'):
        zeichnungen(sys.argv[1], {**DOKUMENTE[sys.argv[1]], 'abbildungen': []}, sys.argv[2], sys.argv[sys.argv.index('--bilder') + 1]); sys.exit()
    dok, teile, bericht, zahl = lies(sys.argv[1], sys.argv[2])
    for weiteres in dok.get('dazu', ()):  # mehrere Abschnitte, die ein Werk sind: die weitere Datei als dritte Angabe
        d, x, b, z = lies(weiteres, sys.argv[3]); teile += x; bericht['weg'] += b['weg']; bericht['hinweis'] += b['hinweis']; zahl = (zahl[0] + z[0], zahl[1] + z[1], {**zahl[2], **z[2]})
    if os.environ.get('VORSCHRIFTEN_WEG'): json.dump({'weg': bericht['weg'], 'gelesen': bericht.get('je_seite', {}), 'bilder': bericht.get('kaesten', [])}, open(os.path.join(os.environ['VORSCHRIFTEN_WEG'], sys.argv[1] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)  # was der Leser weglässt, für den Vergleich mit einem anderen Programm
    if '--schau' in sys.argv: schau(sys.argv[1], dok, teile, bericht, zahl)
    if '--text' in sys.argv:
        for t in teile: print('\n##', t['nr'], t['titel'], '·', ' › '.join(t['gliederung'])); zeige(t['inhalt'], 0)
    if '--bilder' in sys.argv: zeichnungen(sys.argv[1], dok, sys.argv[2], sys.argv[sys.argv.index('--bilder') + 1])
    if not {'--schau', '--text', '--bilder'} & set(sys.argv):
        os.makedirs(ZIEL, exist_ok=True); json.dump(ohne_trennrest(ausgabe(sys.argv[1], dok, teile)), open(os.path.join(ZIEL, sys.argv[1] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
