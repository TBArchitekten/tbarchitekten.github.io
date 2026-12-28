#!/usr/bin/env python3
"""Ein Gesetz aus einem Gesetz- und Verordnungsblatt lesen: zwei Spalten, Überschriften in der Mitte, keine Lesezeichen.

  from aus_gesetzblatt import lies
  teile, bericht = lies('GVBL_HH_2025-2.pdf', seiten=(1, 36), ab=r'^Hamburgische Bauordnung$', bis=r'^Artikel 2$')

Jede Spalte wird zu einer eigenen Seite mit demselben linken Rand; danach gelten die Regeln von aus_pdf.py für Zeilen, Aufzählungen und Satznummern.
Die Teile haben die Form der Ablage: {schluessel, nr, titel, gliederung, inhalt}. Was das Programm weglässt, steht in bericht['weg'];
bericht['fehlt'] nennt jeden Buchstaben, der im Blatt steht und im Ergebnis fehlt."""
import copy, os, re, sys
from collections import Counter
import pdfplumber
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aus_pdf as P

# Kopf- und Fußzeilen, die je nach Heft verschieden hoch sitzen
ZEILENKOPF = re.compile(r'^(?:\d{1,4} +)?Gesetz- und Verordnungsblatt für Berlin(?: +\d+\. Jahrgang.*)?(?: \d{1,4})?$|^\d{1,3}\. Jahrgang +Nr\. ?\d+ +\d{1,2}\. \w+ \d{4}(?: \d{1,4})?$|^(?:\d{1,4} )?(?:HmbGVBl\. Nr\. \d+ )?(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Sonnabend|Samstag), den \d{1,2}\. \w+ \d{4}(?: HmbGVBl\. Nr\. \d+)?(?: \d{1,4})?$|^(?:\d{1,4} )?HmbGVBl\. Nr\. \d+(?: \d{1,4})?$')
RAND = 60.0  # Hier beginnt jede Spalte, nachdem sie verschoben ist.
TEIL = r'(?:Erst|Zweit|Dritt|Viert|Fünft|Sechst|Siebt|Siebent|Acht|Neunt|Zehnt|Elft|Zwölft|Dreizehnt|Vierzehnt)er (?:Teil|Abschnitt|Unterabschnitt|Titel)|(?:Teil|Abschnitt|Kapitel|Unterabschnitt) (?:[IVX]+|\d+|[A-Z])|[IVX]+\. (?:Teil|Abschnitt|Kapitel)|\d+\. (?:Teil|Abschnitt|Kapitel|Unterabschnitt|ABSCHNITT)'
GLIED = re.compile(r'^(?:' + TEIL + r')\b')


def raender(l, breite):
    """Linker und rechter Rand einer Spalte: wo die meisten Zeilen beginnen und enden."""
    a = Counter(round(x.x0) for x in l); b = Counter(round(x.x1) for x in l)
    links = min((x for x, n in a.items() if n >= max(2, .12 * len(l))), default=min(x.x0 for x in l)); rechts = max((x for x, n in b.items() if n >= max(2, .1 * len(l))), default=max(x.x1 for x in l))
    return links, rechts


class Bildseite:
    """Eine eingescannte Seite: die Zeichen kommen aus aus_bild.py, nicht aus dem Text, den das Blatt mitbringt."""
    def __init__(self, datei, nr, s, spalten):
        import aus_bild
        self.height = s.height; self.width = s.width; self.chars, self.mitte = aus_bild.seite(datei, nr, spalten)


class Haelfte:
    """Eine Broschüre, von der je zwei Seiten nebeneinander im PDF stehen: die linke oder die rechte davon."""
    def __init__(self, s, n):
        w = s.width / 2; self.height = s.height; self.width = w; self.lines = self.rects = self.curves = self.edges = []; self.chars = [dict(c, x0=c['x0'] - n * w, x1=c['x1'] - n * w) for c in s.chars if n * w <= (c['x0'] + c['x1']) / 2 < (n + 1) * w]


def haelften(s): return [Haelfte(s, 0), Haelfte(s, 1)]


class MitZahlen:
    """Eine Seite, auf der die Ziffern der Aufzählung kleine Bilder sind: Was sie zeigen, ist am Blatt abgelesen («3 4 1 2», von oben nach unten)."""
    def __init__(self, s, zahlen):
        bilder = sorted((b for b in s.images if b['height'] < 14), key=lambda b: b['top']); n = zahlen.split()
        if len(bilder) != len(n): raise SystemExit(f'S. {s.page_number}: {len(bilder)} Ziffern als Bild, {len(n)} abgelesen')
        self.height = s.height; self.width = s.width; self.lines, self.rects, self.curves, self.edges = s.lines, s.rects, s.curves, s.edges; self.chars = list(s.chars)
        for b, z in zip(bilder, n):
            y = (b['top'] + b['bottom']) / 2; nah = min((c for c in s.chars if c['top'] - 3 <= y <= c['bottom'] + 3), key=lambda c: abs((c['top'] + c['bottom']) / 2 - y) + abs(c['x0'] - b['x1']) / 1000); w = (b['x1'] - b['x0']) / (len(z) + 1)
            self.chars += [dict(nah, text=x, x0=b['x0'] + i * w, x1=b['x0'] + (i + 1) * w) for i, x in enumerate(z + '.')]


UNVERAENDERT = re.compile(r'^„?((?:\(\d+[a-z]?\)|\d+[a-z]?\.|([a-z])\2{0,2}\)|[a-z]{1,2}\)))? ?unverändert$')
class Eine:
    """Eine Seite der Gegenüberstellung, wie sie beschlossen ist: eine Spalte."""
    def __init__(self, s, chars): self.height = s.height; self.width = s.width; self.lines = self.rects = self.curves = self.edges = []; self.chars = chars


def gegenueber(seiten, links, rechts, kopf, fuss, bericht, klein=0):
    """Beschlussempfehlung in zwei Spalten: links der Entwurf, rechts, was der Ausschuss vorschlägt und der Landtag beschließt. Rechts steht der ganze neue Text oder
    «(3) unverändert»; dann gilt links dieselbe Zeile der Tabelle, bis rechts wieder etwas steht. → je Seite nur die beschlossene Spalte, am Rand der rechten."""
    r = []; von_links = False; marke = None; grenze = rechts - 4
    def text_aus(l): return re.sub(r'\s+', ' ', ''.join(c['text'] for c in sorted(l, key=lambda c: (round(c['bottom'] / 3), c['x0'])))).strip()
    for s in seiten:
        z = [c for c in s.chars if c['top'] >= kopf and c['bottom'] <= s.height - fuss]; reihen = {}
        for c in z:
            if c['text'].strip(): reihen.setdefault(round(c['bottom'] / 2), []).append(c)
        fussnoten = [(min(c['top'] for c in l) - 3, max(c['bottom'] for c in l) + 1) for l in reihen.values() if len(l) > 6 and all(c['size'] < klein for c in l)]  # über beide Spalten gedruckt; kein neuer Punkt der Tabelle
        z = [c for c in z if not (c['size'] < klein and any(a <= c['top'] and c['bottom'] <= b for a, b in fussnoten))]; li = [c for c in z if (c['x0'] + c['x1']) / 2 < grenze]; re_ = [c for c in z if (c['x0'] + c['x1']) / 2 >= grenze]; zeilen_ = {}
        for c in re_:
            if c['text'].strip(): zeilen_.setdefault(round(c['bottom'] / 3), []).append(c)
        # Zeilen, die auf zwei Rasterplätze fallen, wieder zusammen
        l = []
        for k in sorted(zeilen_):
            if l and min(c['top'] for c in zeilen_[k]) < max(c['bottom'] for c in l[-1]) - 4: l[-1] += zeilen_[k]
            else: l.append(list(zeilen_[k]))
        aus = []; weg = set(); y = kopf; stuecke_ = []; marke = None  # oben auf der Seite geht der Punkt der vorigen weiter
        for x in l:
            oben = min(c['top'] for c in x) - 2.5; stuecke_.append((y, oben, von_links, marke)); y = oben; text = re.sub(r'\s+', ' ', ''.join(c['text'] if i == 0 or c['x0'] - v['x1'] < 2 else ' ' + c['text'] for i, (c, v) in enumerate(zip(*(lambda q: (q, [None] + q[:-1]))(sorted(x, key=lambda c: c['x0'])))))).strip()
            m = UNVERAENDERT.match(text); von_links = bool(m); marke = m[1] if m else None
            if text == '(entfällt)': weg |= {id(c) for c in x}; continue  # Der Punkt links daneben ist gestrichen.
            if 'unverändert' in text and not m: bericht['hinweis'].append(f'S. {s.page_number}: «{text}» bleibt stehen')
        stuecke_.append((y, 1e4, von_links, marke))
        # Steht rechts eine Strecke lang nichts und links geht der Text weiter, ist der Entwurf dort länger als der Beschluss, oder es fehlt etwas: nennen.
        for a, b, links_, _ in stuecke_:
            if links_: continue
            rechts_unten = max((c['bottom'] for c in re_ if a <= c['top'] + 1 < b and c['text'].strip()), default=a); rest = [c for c in li if c['top'] > rechts_unten + 1 and c['top'] + 1 < b and c['text'].strip()]
            if len(rest) > 3: bericht.setdefault('links_uebergangen', []).append((s.page_number, text_aus(rest)[:160]))
        for a, b, links_, mk in stuecke_:
            if links_:
                q = [c for c in li if a <= c['top'] + 1 < b]
                if mk and q:  # Zählt rechts anders als links, gilt die rechte Nummer.
                    e = min(c['bottom'] for c in q if c['text'].strip()) if any(c['text'].strip() for c in q) else 0; erste = re.sub(r'\s+', ' ', ''.join(c['text'] for c in sorted((c for c in q if abs(c['bottom'] - e) < 3), key=lambda c: c['x0']))).strip()
                    if not erste.replace(' ', '').startswith(mk.replace(' ', '')) and a == next((x[0] for x in stuecke_ if x[2] and x[3] == mk), None): bericht['hinweis'].append(f'S. {s.page_number}: rechts {mk} unverändert, links «{erste[:50]}»')
                aus += [dict(c, x0=c['x0'] + rechts - links, x1=c['x1'] + rechts - links) for c in q]
            else: aus += [c for c in re_ if a <= c['top'] + 1 < b and id(c) not in weg]
        r.append(Eine(s, aus + [c for c in s.chars if c['top'] < kopf or c['bottom'] > s.height - fuss]))  # was am Rand wegfällt, nennt «rand»
    return r


def nah_dran(l, links):
    """Passt dieser linke Rand? Keine Zeile beginnt deutlich davor."""
    return sum(1 for x in l if x.x0 < links - 6) <= max(1, .06 * len(l))


def leerzeichen(cs, trennstellen=False):
    """Manche Hefte schreiben das Leerzeichen als Zeichen 7 und setzen dasselbe an jede mögliche Trennstelle; dort beginnt der nächste Buchstabe an derselben Stelle.
    Andere setzen an die Trennstelle ein gewöhnliches Leerzeichen (trennstellen): «Ab satz», und das «s» beginnt, wo der Abstand beginnt."""
    if trennstellen: cs = [c for c, n in zip(cs, cs[1:] + [None]) if not (c['text'] == ' ' and n is not None and n['text'].strip() and abs(n['bottom'] - c['bottom']) < 2 and abs(n['x0'] - c['x0']) < .8)]
    if not any(c['text'] == '\x07' for c in cs): return cs
    r = []
    for i, c in enumerate(cs):
        if c['text'] == '\x07':
            n = cs[i + 1] if i + 1 < len(cs) else None
            if n is None or abs(n['top'] - c['top']) > 2 or n['x0'] - c['x0'] < 1.2: continue
            c = dict(c, text=' ')
        r.append(c)
    return r


def teile_seite(s, nr, dok):
    """Seite → Liste von Spalten: [(zeichen, x_von, x_bis)] in Lesereihenfolge."""
    h = s.height; oben, unten = dok['kopf'], h - dok['fuss']; alle = leerzeichen(s.chars, dok.get('trennstellen'))
    z = [c for c in alle if oben <= c['top'] and c['bottom'] <= unten and c.get('upright', True) and c['x0'] < (dok.get('bis_x') or 1e4)]  # bis_x: von einer Gegenüberstellung nur die linke Spalte
    rand = {}
    for c in alle:
        if c['text'].strip() and (c['top'] < oben or c['bottom'] > unten) and c.get('upright', True) and c['size'] > 4: rand.setdefault((round(c['bottom'] / 2), dok['spalten'] == 2 and (c['x0'] + c['x1']) / 2 >= (dok.get('mitte_x') or s.width / 2)), []).append(c)
    dok.setdefault('rand', []).extend((nr, ''.join(c['text'] for c in sorted(l, key=lambda c: c['x0']))) for l in rand.values())
    if dok['spalten'] == 1: return [(z, 0, s.width)]
    if nr in (dok.get('einspaltig') or {}): y = dok['einspaltig'][nr]; m = s.width / 2; r = [c for c in z if c['bottom'] > y]; return [x for x in (([c for c in z if c['bottom'] <= y], None, None), ([c for c in r if c['x1'] <= m], 0, m), ([c for c in r if c['x1'] > m], m, s.width)) if x[0]]  # bis zu dieser Höhe eine Spalte in der Mitte
    m = dok.get('mitte_x') or s.width / 2; reihen = {}
    for c in z:
        if c['text'].strip() and c['size'] > 1: reihen.setdefault(round(c['bottom'] / 2), []).append(c)
    # Bänder: Höhen, in denen eine Zeile über den Steg geht (Überschrift über beide Spalten). Dort fehlt die Lücke zwischen den Spalten.
    hoehen = []; baender = []
    for l in reihen.values():
        li = [c for c in l if (c['x0'] + c['x1']) / 2 < m]; re_ = [c for c in l if (c['x0'] + c['x1']) / 2 >= m]
        if li and re_ and min(c['x0'] for c in re_) - max(c['x1'] for c in li) < 2 * dok['steg']: hoehen.append((min(c['top'] for c in l), max(c['bottom'] for c in l)))
    hoehen.sort()
    if len(reihen) >= 5 and len(hoehen) >= .6 * len(reihen): return [(z, None, None)]  # eine einzige Spalte in der Mitte, wie auf der letzten Seite eines Gesetzes
    for a, b in hoehen:
        if baender and a <= baender[-1][1] + 2: baender[-1][1] = max(b, baender[-1][1])
        else: baender.append([a, b])
    if nr in (dok.get('schnitt') or {}): baender = sorted(baender + [[dok['schnitt'][nr]] * 2])  # Hier beginnt mitten auf der Seite etwas Neues, wieder in zwei Spalten.
    r = []; y = oben
    for a, b in baender + [[unten + 1, unten + 1]]:
        stueck = [c for c in z if y <= (c['top'] + c['bottom']) / 2 < a]
        if any(c['text'].strip() for c in stueck): r += [([c for c in stueck if (c['x0'] + c['x1']) / 2 < m], 0, m), ([c for c in stueck if (c['x0'] + c['x1']) / 2 >= m], m, s.width)]
        if a < b <= unten: r.append(([c for c in z if a <= (c['top'] + c['bottom']) / 2 <= b], None, None))
        y = b
    return [x for x in r if any(c['text'].strip() for c in x[0])]


KOPFZEILE = re.compile(r'^\W*\d*(?:Gesetz-?undVerordnungsblatt|HmbGVBl|Nds\.GVBl|GVBl|GVOBl|GBl\.|Nr\.\d+–?(?:TagderAusgabe|Gesetz)|Ausgegeben)|Verordnungsblattfür|^\d+$', re.I)
def abgeschnitten(dok):
    """Zeilen, die an Kopf oder Fuß der Seite wegfielen und keine Kopfzeile sind: Dort fehlt Text. → [(Seite, Zeile)]"""
    l = dok.get('rand', []); form = lambda t: re.sub(r'\d+', '#', t); n = Counter(form(t) for _, t in l)
    return [(s, t) for s, t in l if len(re.sub(r'[^a-zäöüß]', '', t)) > 3 and not KOPFZEILE.search(t) and n[form(t)] < 2]


def lies(datei, seiten=None, ab=None, bis=None, spalten=2, kopf=60, fuss=40, steg=3, einheit='§', mitte_x=None, ohne=(), titel=None, nur_g=None, tabellen=False, zeichen=None, anhang=True, erster='1', zuerst=0, letzte=None, mittig=4.5, klein=0, schnitt=None, feste=None, fett=False, bild=False, gelesen=None, einschub=None, je_seite=None, einspaltig=None, bis_x=None, buchseiten=False, bildzahlen=None, einzug=None, versetzt=0, seitenmitte=False, synopse=None, luecke=.19, trennstellen=False):
    dok = {'trennstellen': trennstellen, 'spalten': spalten, 'einspaltig': einspaltig, 'bis_x': bis_x, 'schnitt': schnitt, 'fett': fett, 'einzug': einzug or (14 if spalten == 2 else 24), 'versetzt': versetzt, 'seitenmitte': seitenmitte, 'mittig': mittig, 'kopf': kopf, 'fuss': fuss, 'steg': steg, 'mitte_x': mitte_x, 'abbildungen': [], 'name': os.path.basename(datei)}; bericht = {'weg': [], 'hinweis': []}
    P.FETT.clear(); P.MIT_STRICH.clear(); P.ENG = True; P.LUECKE = luecke; spaltenliste = []
    with pdfplumber.open(datei) as pdf:
        von, bis_s = seiten or (1, len(pdf.pages)); g = Counter()
        # Manche Hefte schreiben jeden Bindestrich als weiches Trennzeichen («Baden\xadWürttemberg»), auch den am Zeilenende.
        strich = Counter(c['text'] for s in pdf.pages[von - 1:bis_s] for c in s.chars if c['text'] in '-\xad'); weich = strich['\xad'] > 5 * strich['-'] + 5 or buchseiten and strich['\xad'] > strich['-']
        beschlossen = gegenueber(pdf.pages[von - 1:bis_s], kopf=kopf, fuss=fuss, bericht=bericht, klein=klein, **synopse) if synopse else None
        dok['nur_entwurf'] = bericht.get('links_uebergangen', [])
        for nr, s in ((nr + i / 2 if i else nr, x) for nr in range(von, bis_s + 1) for i, x in enumerate(haelften(pdf.pages[nr - 1]) if buchseiten else [pdf.pages[nr - 1]])):  # rechte Buchseite: 15.5
            if je_seite: dok['mitte_x'] = je_seite(nr)[0]  # Broschüre: gerade und ungerade Seiten haben andere Ränder → (Mitte, linker Rand der Spalten, Breite)
            if bild: s = Bildseite(datei, nr, s, spalten); dok['mitte_x'] = s.mitte
            if bildzahlen and nr in bildzahlen: s = MitZahlen(s, bildzahlen[nr])
            if synopse: s = beschlossen[nr - von]
            for z, a, b in teile_seite(s, nr, dok):
                if weich: z = [dict(c, text='-') if c['text'] == '\xad' else c for c in z]
                if zeichen: z = [dict(c, text=zeichen(c)) for c in z]
                spaltenliste.append((nr, z, a))
                for c in z:
                    if c['text'].strip(): g[round(c['size'] * 2) / 2] += 1
            tab = P.tabellen(s, nr) if tabellen else []
            if tab: spaltenliste.append((nr, tab, 'tabelle'))
        dok['g'] = g.most_common(1)[0][0]
    alle = []; v = 0; abstand = Counter(); breiten = Counter(); fuss_ab = (None, 0)
    for nr, z, a in spaltenliste:
        if a == 'tabelle': continue
        v += 1; l = P.zeilen(z, v, dok['g'])
        if not l: continue
        bericht['weg'] += [x.text for x in l if ZEILENKOPF.match(x.text)]; l = [x for x in l if not ZEILENKOPF.match(x.text)]
        i = next((i for i, x in enumerate(l) if x.g < dok['g'] - .6 and (re.match(r'^\*+(?:\) ?\S| [A-ZÄÖÜ][a-zäöü])', x.text) or re.match(r'^\*+\)?$', x.text) and i + 1 < len(l) and l[i + 1].g < dok['g'] - .6 and re.match(r'[A-ZÄÖÜ][a-zäöü]', l[i + 1].text))), None)  # Fußnote am Fuß der Spalte oder der Seite: «*) …», «* Die Verpflichtungen …»
        if i is not None and all(x.g < dok['g'] - .6 for x in l[i:]): fuss_ab = (nr, l[i].oben); bericht['weg'] += [x.text for x in l[i:]]; l = l[:i]
        elif fuss_ab[0] == nr and l and all(x.g < dok['g'] - .6 and x.oben > fuss_ab[1] - 2 for x in l): bericht['weg'] += [x.text for x in l]; l = []  # die Fortsetzung in einem eigenen Stück
        if not l: continue
        if klein: fuer = lambda x: x.g >= klein and not re.match(r'^[—–_]{5,}$', x.text); bericht['weg'] += [x.text for x in l if not fuer(x)]; l = [x for x in l if fuer(x)]  # Fußnoten
        if not l: continue
        for x in l: x.text = glatt(x.text)
        for x in l: x.text = re.sub(r'^(Teil|Abschnitt|Unterabschnitt|Kapitel)(?=\d+\b)', r'\1 ', re.sub(r'^T ?e ?i ?l (?=\d+\b)', 'Teil ', x.text))  # «T e i l 7», «Abschnitt4»
        for x in l:  # Was die Texterkennung in einer ganzen Zeile falsch las: {Muster: richtig}
            for q, r in (gelesen or {}).items():  # (Spalte, Muster): nur in der soundsovielten Spalte, die gelesen wird
                if isinstance(q, tuple) and q[0] != v: continue
                x.text = re.sub(q[1] if isinstance(q, tuple) else q, r, x.text)
        l = [x for x in l if x.text]  # zu '' gelesen: Die Zeile steht schon in der davor.
        if not l: continue
        P.striche(x.text for x in l)
        voll = [x for x in l if abs(x.g - dok['g']) < 1.1]
        links, rechts = raender(voll or l, None)
        if je_seite and a is not None: links = je_seite(nr)[1 if a == 0 else 2]; rechts = links + je_seite(nr)[3]
        alle.append([nr, a is None, links, rechts, l])
    # Eine Spalte mit wenigen Zeilen hat keinen sicheren Rand: Sie bekommt den der anderen auf derselben Seite des Blatts.
    # Wie breit die Spalte ist, sagen die Zeilen, die am weitesten links beginnen: In einer Änderung ist fast alles eingerückt, aber jede Seite hat eine Ziffer am Rand.
    weite = [round((r - min(x.x0 for x in l)) * 2) / 2 for _, breit, li, r, l in alle if not breit and len(l) > 6]
    w = (feste if isinstance(feste[0], (int, float)) else feste[0])[1] - (feste if isinstance(feste[0], (int, float)) else feste[0])[0] if feste else je_seite(seiten[0])[3] if je_seite else max(weite, key=lambda x: (sum(1 for y in weite if abs(y - x) <= 1), x)) if weite else 240  # feste: Flattersatz, der Rand ist gemessen
    dok['links'] = RAND; dok['rechts'] = RAND + w; dok['mitte'] = RAND + w / 2; folge = []
    # Die letzte Seite eines Gesetzes hat oft eine einzige Spalte in der Mitte: so breit wie die anderen, nur nicht am Steg geteilt.
    for e in alle:
        if e[1] and len(e[4]) >= 5:
            li, re_ = raender(e[4], None)
            if abs(re_ - li - w) < 8: e[1:4] = [False, li, re_]
    # Blocksatz: Der rechte Rand ist sicher, der linke nicht (in einer langen Aufzählung beginnt fast jede Zeile weiter innen). Also von rechts messen.
    sicher = [(n2, r) for n2, b2, li, r, l2 in alle if not b2 and sum(1 for x in l2 if abs(x.x1 - r) < 1.2) >= 4]
    for nr, breit, links, rechts, l in alle:
        if feste: links, rechts = feste if isinstance(feste[0], (int, float)) else feste[nr % 2]
        elif not breit and not je_seite:
            if sum(1 for x in l if abs(x.x1 - rechts) < 1.2) < 4:
                nah = [r for n2, r in sicher if abs(r - rechts) < 60 and (n2 - nr) % 2 == 0] or [r for n2, r in sicher if abs(r - rechts) < 60] or [r for _, r in sicher if (r - w) - 8 <= min(x.x0 for x in l) and max(x.x1 for x in l) <= r + 8]
                if nah: rechts = min(nah, key=lambda r: abs(r - rechts) if r >= rechts - 2 else 1000 + abs(r - rechts))
            links = rechts - w if nah_dran(l, rechts - w) else links
        d = RAND - links if not breit else 0; vor = None
        for x in l:
            x.x0 += d; x.x1 += d; x.ab += d
            if breit: x.kursiv = 'breit'
            if vor is not None and 0 < x.oben - vor.unten < 3 * dok['g']: abstand[round((x.oben - vor.unten) * 2) / 2] += 1
            vor = x; folge.append(x)
    dok['zeile'] = abstand.most_common(1)[0][0]
    # Hängt der Text der Punkte ein? Dann ist eine Zeile am Rand der Zahl keine Fortsetzung des Punkts, sondern der Satz danach.
    innen = aussen = 0
    for x, y in zip(folge, folge[1:]):
        if P.MARKE.match(x.text) and x.x1 > dok['rechts'] - 8 and x.seite == y.seite and x.ab > x.x0 + 6 and not P.MARKE.match(y.text):
            if abs(y.x0 - x.ab) < 3: innen += 1
            elif abs(y.x0 - x.x0) < 3: aussen += 1
    dok['haengend'] = innen > 3 * aussen and innen > 2
    # Ausschnitt: von der ersten Zeile, auf die «ab» passt, bis vor «bis»
    i = 0
    if ab:
        t = [k for k, x in enumerate(folge) if re.search(ab, x.text)]
        if len(t) <= zuerst: raise SystemExit(f'Anfang nicht gefunden: {ab}')
        i = t[zuerst] + 1
    j = next((k for k in range(i, len(folge)) if bis and re.search(bis, folge[k].text)), len(folge))
    dok['ohne_ende'] = bis if bis and j == len(folge) else None
    if dok['ohne_ende']: bericht['hinweis'].append(f'Ende nicht gefunden: {bis}')
    f = [x for x in folge[i:j] if not any(re.search(o, x.text) for o in ohne)]; bericht['weg'] += [x.text for x in folge[i:j] if any(re.search(o, x.text) for o in ohne)]
    for q, r in (einschub or {}).items():  # eine Zeile, die die Texterkennung übersah: {Zeile danach: Text}
        i = next(k for k, x in enumerate(f) if re.search(q, x.text)); z = copy.copy(f[i]); z.text = r; z.x0 = dok['mitte'] - 6; z.x1 = dok['mitte'] + 6; f.insert(i, z)
    teile = gliedern(f, dok, bericht, einheit, titel or {}, anhang, erster, letzte)
    dok['frei'] = True
    for t in teile: t['zeilen'] = doppelt(t['zeilen']); marken(t['zeilen']); t['inhalt'] = P.knoten([('z', x) for x in t['zeilen']], dok, [])
    for t in teile:
        ohne_sperre(t['inhalt'])
        if t['nr'].startswith(einheit): flicke(t['inhalt'])
    n = nachgezaehlt(teile); bericht['zahl'] = n; bericht['fehlt'] = n[2]
    for t in teile: del t['zeilen']
    bericht['dok'] = {k: dok[k] for k in ('g', 'zeile', 'links', 'rechts', 'haengend')}; bericht['rand'] = abgeschnitten(dok)
    return teile, bericht


SPERRE = '\u2063'  # unsichtbar: «1. Januar» am Zeilenanfang ist kein Punkt einer Aufzählung


def doppelt(l):
    """«3. a) Anlagen zum Abstellen …»: Punkt und Unterpunkt beginnen in derselben Zeile."""
    r = []
    for z in l:
        m = re.match(r'^(\d{1,2}\.|[a-z]\)) +((?:a|aa|1)\)|1\.) +(\S.*)$', z.text)
        if m and m[1][-1] + m[1][:1].isalpha().__str__() != m[2][-1] + m[2][:1].isalpha().__str__() and z.ab > z.x0 + 3:
            a, b = copy.copy(z), copy.copy(z); a.text = m[1]; a.x1 = z.ab - 2; b.text = m[2] + ' ' + m[3]; b.x0 = z.ab; b.ab = z.ab + 1.5 * z.g; r += [a, b]
        else: r.append(z)
    return r


def marken(l):
    """Beginnt die Zeile einen Punkt? Ja, wenn der Satz davor zu Ende ist oder die Zählung im selben Absatz weitergeht: vor «2.» steht «1.» am selben Rand."""
    m = [P.MARKE.match(z.text) if not re.match(r'\(\d', z.text) else None for z in l]; ende = lambda i: i == 0 or re.search(r'[.:;,!?]$|\b(und|oder|sowie)$', l[i - 1].text) is not None
    def geht(i, r):
        a = m[i][1]; k = i + r
        while 0 <= k < len(l) and not re.match(r'\(\d+[a-z]?\)', l[k].text):
            if m[k] and P.art_von(m[k][1]) == P.art_von(a) and (abs(l[k].x0 - l[i].x0) < 5 or (len(a) != len(m[k][1]) or gleich_danach(*((a, m[k][1]) if r > 0 else (m[k][1], a)))) and abs(l[k].x0 - l[i].x0) < 9): return folgt(a, m[k][1]) if r > 0 else folgt(m[k][1], a)
            k += r
        return False
    for i, z in enumerate(l):
        if not m[i]: continue
        a = m[i][1]
        if re.match(r'[–•▪■□-]', a): echt = ende(i) or i and l[i - 1].text.endswith(':')
        elif re.match(r'(1|1a|a|aa)[.)]', a): echt = geht(i, 1) or ende(i) and not re.search(r'\b(Nr|Abs|Buchst|Art|S)\.$', l[i - 1].text if i else '')
        else: echt = geht(i, -1)
        if not echt: z.text = SPERRE + z.text


def gleich_danach(a, b):
    x, y = a.rstrip('.)'), b.rstrip('.)'); return x.isdigit() and y.isdigit() and int(y) == int(x) + 1 or len(x) == len(y) == 1 and x.isalpha() and y.isalpha() and ord(y) == ord(x) + 1


def folgt(a, b):
    x, y = a.rstrip('.)'), b.rstrip('.)')
    if x[:1].isdigit() and y[:1].isdigit():
        n, k = int(re.match(r'\d+', x)[0]), int(re.match(r'\d+', y)[0]); return k in (n, n + 1, n + 2)
    return 0 < ord(y[-1]) - ord(x[-1]) <= 2


def ohne_sperre(k):
    for x in k:
        if x[0] in 'pf' and SPERRE in x[1]: x[1] = x[1].replace(SPERRE, '')
        elif x[0] == 'a': ohne_sperre(x[2])
        elif x[0] == 'l':
            for p in x[1]: ohne_sperre(p[1])


def flicke(k):
    """Zwei Stücke Text hintereinander, obwohl der Satz weitergeht (Umbruch der Spalte, falsch gemessener Rand): eines daraus machen."""
    i = 0
    while i < len(k):
        x = k[i]
        if x[0] == 'a': flicke(x[2])
        elif x[0] == 'l':
            for p in x[1]: flicke(p[1])
        elif x[0] == 'p' and i + 1 < len(k) and k[i + 1][0] == 'p' and not re.search(r'[.:;!?“”«‘)]$', x[1]) and not re.match(r'⟨|(?:Teil|Abschnitt|Anlage) \d', k[i + 1][1]): k[i:i + 2] = [['p', P.verbinde([x[1], k[i + 1][1]])]]; continue
        i += 1
    return k


def glatt(t):
    """Druckfehler, die man nicht sieht: großes I statt l in «GVBl.», geschütztes Leerzeichen."""
    t = re.sub(r'(BGB|GVB|GB|GVOB|AB|Amtsb)I\.', r'\1l.', t.replace('\u00a0', ' ')); t = re.sub(r'^\((\d{1,2}) ([a-z])\)', r'(\1\2)', t); w = t.split(' ')
    if len(w) > 5 and sum(1 for x in w if len(x) == 1 and x.isalpha()) >= .85 * len(w): t = re.sub(r'(?<=[a-zäöüß])(?=[A-ZÄÖÜ])', ' ', ''.join(w))  # gesperrt: «E r s t e r T e i l»
    return t


def stuecke(datei, muster, seiten=None, ab=None, bis=None, zuerst=0, **k):
    """Ein Abschnitt ohne Paragrafen (eine Anlage), an Zeilen geteilt, auf die «muster» passt: [(Zeile, Knoten, Titelzeilen)]. Das Stück vor der ersten heißt ''."""
    import einarbeiten as E
    l, dok = E.lies_zeilen(datei, seiten, ab, bis, zuerst=zuerst, **k); r = [['', []]]
    for z in l:
        if muster and re.match(muster, z.text) and in_mitte(z, dok): r.append([z.text, []])
        else: r[-1][1].append(z)
    aus = []
    for name, z in r:
        t = []
        while z and name and in_mitte(z[0], dok) and not re.match(r'^(\(\d|\d+\. )', z[0].text): t.append(z.pop(0).text)
        z = doppelt(z); marken(z); n = P.knoten([('z', x) for x in z], dict(dok, frei=True, abbildungen=[]), []) if z else []; ohne_sperre(n); aus.append((name, n, P.verbinde(t)))
    return aus


def nummern(l, dok):
    """Ein Anhang, der mit 1, 1.1, 1.2, 2 … zählt: Jede Nummer steht wie ein Absatz da."""
    m = [re.match(r'^(\d{1,2}(?:\.\d{1,2})?)\.?\s+(\S.*)$', z.text) for z in l]; rand = min((z.x0 for z, x in zip(l, m) if x and '.' in x[1]), default=dok['links']); r = []; vor = None; block = None
    def passt(n):
        a = [int(x) for x in n.split('.')]; b = [int(x) for x in vor.split('.')] if vor else None
        return b is None or len(a) == 2 and (len(b) == 1 and a[0] == b[0] and a[1] in (0, 1) or len(b) == 2 and a[0] == b[0] and 0 < a[1] - b[1] <= 2) or len(a) == 1 and 0 < a[0] - b[0] <= 2
    for z, x in zip(l, m):
        if x and z.x0 < rand + 6 and passt(x[1]) and (len(x[1].split('.')) == 2 or z.fett or re.match(r'^\d+\. ', z.text)): block = [x[1], []]; r.append(block); vor = x[1]; z.x0 += (z.x1 - z.x0) * (len(z.text) - len(x[2])) / len(z.text); z.text = x[2]
        elif block is None: block = ['', []]; r.append(block)
        block[1].append(z)
    aus = []
    for n, z in r:
        d = dok['links'] - min(y.x0 for y in z)
        for y in z: y.x0 += d; y.ab += d; y.x1 += d
        z = doppelt(z); marken(z); k = P.knoten([('z', y) for y in z], dict(dok, frei=True, abbildungen=[], rechts=max(y.x1 for y in z)), []); ohne_sperre(k)
        if k: k[0][1] = n; aus += k[:1]; [aus[-1][2].extend(y[2]) for y in k[1:]]
    return aus


def dezimal(l, dok):
    """Eine Anlage, die mit 1., 1.1, 2.2.1 zählt: Die erste Zahl steht wie ein Absatz da, was darunter zählt, als Aufzählung darin."""
    folgt = lambda a, b: b == a + [1] or any(b == a[:i] + [a[i] + 1] for i in range(len(a))); vor = [0]; r = [['', []]]
    for z in l:
        x = re.match(r'^(\d{1,2}(?:\.\d{1,2}){0,3})(?:\.(?= |[A-Za-zÄÖÜäöü])| )\s*(\S.*)$', z.text); n = [int(i) for i in x[1].split('.')] if x else None
        if n and folgt(vor, n): vor = n; z = copy.copy(z); z.x0 = max(z.x0 + 6, z.ab); z.ab = z.x0; z.text = re.sub(r'^([A-ZÄÖÜ]) (?=[a-zäöü]{2})', r'\1', x[2]); r.append([x[1], [z]])  # «2.2.1 N ach § 22a»
        else: r[-1][1].append(z)
    aus = []; oben = []
    for n, z in r:
        if not z: continue
        z = doppelt(z); marken(z); k = [y for a in P.knoten([('z', y) for y in z], dict(dok, frei=True, abbildungen=[], links=min(y.x0 for y in z), rechts=max(y.x1 for y in z)), []) for y in a[2]]; tiefe = n.count('.')
        if not tiefe: aus.append(['a', n, k]); oben = [k]; continue
        del oben[tiefe:]
        if not oben[-1] or oben[-1][-1][0] != 'l' or not re.match(r'\d+\.\d', oben[-1][-1][1][0][0]): oben[-1].append(['l', []])
        oben[-1][-1][1].append([n, k]); oben.append(k)
    return aus


def nachgezaehlt(teile):
    rein = lambda t: re.sub(r'[^A-Za-zÄÖÜäöüß0-9]', '', re.sub(r'[⁰¹²³⁴-⁹₀-₉]', '', re.sub(r'⟨\d+⟩', '', t))); fehlt = Counter(); summe = 0
    for t in teile:
        a = Counter(); b = Counter()
        for z in t['zeilen']: a.update(rein(z.text))
        for k in t['inhalt']: b.update(rein(P.text_von(k)))
        summe += sum(a.values()); fehlt += a - b
    return summe, sum(fehlt.values()), dict(fehlt)


def in_mitte(z, dok):
    """Steht die Zeile in der Mitte der Spalte?"""
    return abs((z.x0 + z.x1) / 2 - dok['mitte']) < dok.get('mittig', 4.5) and z.x0 > dok['links'] + 2.5 and z.x1 < dok['rechts'] + 4


def gliedern(l, dok, bericht, einheit, fest, anhang, erster, letzte=None):
    # Baden-Württemberg schreibt «TEIL 2» und «ABSCHNITT 1», früher «ERSTER ABSCHNITT».
    for z in l:
        m = re.match(r'^(TEIL|ABSCHNITT|KAPITEL) ?(\d+|[IVX]+)\b(.*)$', z.text)
        if m: z.text = m[1].capitalize() + ' ' + m[2] + m[3]
        m = re.match(r'^((?:ERS|ZWEI|DRIT|VIER|FÜNF|SECHS|SIEB|SIEBEN|ACH|NEUN|ZEHN|ELF|ZWÖLF)TER) (TEIL|ABSCHNITT|UNTERABSCHNITT|KAPITEL)$', z.text)
        if m: z.text = m[1].capitalize() + ' ' + m[2].capitalize()
    kopf = re.compile(r'^' + re.escape(einheit) + r' ?(\d+ ?[a-z]?)(?:\s+(.*))?$'); an = re.compile(r'^(Anlage|Anhang)(?: ([\dIVX]+[a-z]?))?\s*(?:\(zu .*\)|zu .*)?$')
    wert = lambda n: int(re.match(r'\d+', n)[0]) * 100 + (ord(n[-1]) - 96 if n[-1].isalpha() else 0)
    kand = [(i, m[1].replace(' ', ''), m[2] or '') for i, z in enumerate(l) for m in [kopf.match(z.text)] if m and (not m[2] and abs((z.x0 + z.x1) / 2 - dok['mitte']) < dok['versetzt'] or in_mitte(z, dok) and (not m[2] or z.x0 > dok['links'] + 25 or z.fett) or dok.get('fett') and z.x0 < dok['links'] + 3 and (z.fett or m[2] in ('(aufgehoben)', '(weggefallen)') or not m[2] and i + 1 < len(l) and l[i + 1].fett))]
    start = [k for k, x in enumerate(kand) if x[1] == erster]
    if not start: raise SystemExit(f'kein {einheit} {erster} gefunden: {[x[1] for x in kand][:10]}')
    # Das Inhaltsverzeichnis: Nummer und Überschrift, links am Rand
    verz = {}; wege = {}; weg = []; i = 0; erste_zeile = kand[start[0]][0]
    # Wo im Verzeichnis die zweite Zeile einer Überschrift beginnt; sie kann zufällig auch in der Mitte stehen.
    haengt = Counter(round(y.x0) for x, y in zip(l[:erste_zeile], l[1:erste_zeile]) if kopf.match(x.text) and not kopf.match(y.text) and not GLIED.match(y.text) and y.x0 > dok['links'] + 12).most_common(1)
    haengt = haengt[0][0] if haengt and haengt[0][1] > 3 else -99
    while i < erste_zeile:
        if GLIED.match(l[i].text):  # «Erster Teil», darunter eine oder mehrere Zeilen, bis der erste Paragraf oder die nächste Überschrift kommt
            s = [l[i].text]; k = i + 1
            while k < erste_zeile and not kopf.match(l[k].text) and not GLIED.match(l[k].text) and len(s) < 6: s.append(l[k].text); k += 1
            if any(kopf.match(x.text) or GLIED.match(x.text) for x in l[k:k + 1]): weg = stufen(weg, s)
            i = k; continue
        m = re.match(r'^' + re.escape(einheit) + r' ?(\d+ ?[a-z]?)\s+(\S.*)$', l[i].text)
        if m:
            s = [m[2]]; k = i + 1
            while k < erste_zeile and l[k].x0 > dok['links'] + 12 and not kopf.match(l[k].text) and not GLIED.match(l[k].text) and (not in_mitte(l[k], dok) or abs(l[k].x0 - haengt) < 2 or re.search(r'(,|-|\b(?:und|oder|sowie|von|der|des|für|zur|zum|bei|an))$', s[-1])) and len(s) < 5: s.append(l[k].text); k += 1
            verz[m[1].replace(' ', '')] = re.sub(r'(?: ?\.){2,} ?\d*$', '', P.verbinde(s)); wege[m[1].replace(' ', '')] = list(weg); i = k
        else: i += 1
    kette = []; letzter = -1
    for x in kand[start[0]:]:
        w = wert(x[1])
        if w > letzter and (w - letzter <= 1000 or letzter < 0): kette.append(x); letzter = w
        else: bericht['hinweis'].append(f'Überschrift übergangen: {einheit} {x[1]} {x[2]}')
        if letzte and x[1] == letzte: break
    anl = [i for i in range(kette[-1][0] + 1, len(l)) if anhang and an.match(l[i].text) and len(l[i].text) < 80 and not re.search(r'[.;]$', l[i].text)]
    grenzen = [x[0] for x in kette] + anl + [len(l)]; teile = []; pfad = []
    for k, i in enumerate(grenzen[:-1]):
        b = grenzen[k + 1]; j = i + 1; t = []
        if k < len(kette):
            nr = einheit + ' ' + kette[k][1]; sch = kette[k][1]
            if kette[k][2]: t.append(kette[k][2])
        else: m = an.match(l[i].text); nr = m[1] + (' ' + m[2] if m[2] else ''); sch = m[1].lower() + ('-' + m[2].lower() if m[2] else '')
        soll = re.sub(r'\W', '', verz.get(sch, '')).lower() if k < len(kette) else ''
        # «§ 32 / Evaluierung / Die für den Denkmalschutz … zustän-»: Füllt die Zeile die Spalte und geht darunter am Rand weiter, ist es schon der Text.
        def text_schon(n): z = l[n]; return bool(t) and z.x1 > dok['rechts'] - 3 and z.x0 < dok['links'] + 15 and n + 1 < b and not in_mitte(l[n + 1], dok) and not re.match(r'^\(\d', l[n + 1].text)
        def passt(z): return in_mitte(z, dok) and not dok.get('fett') or dok.get('fett') and z.fett and not GLIED.match(z.text) or soll and soll.startswith(re.sub(r'\W', '', P.verbinde(t + [z.text])).lower())
        while j < b and not re.match(r'^(\(\d+[a-z]?\)|⟨1⟩|\d+\. )', l[j].text) and passt(l[j]) and not text_schon(j) and not (t and GLIED.match(l[j].text)) and not (t and not soll and re.search(r'[a-zäöü]\.$', l[j].text)) and (not soll or not t or len(re.sub(r'\W', '', P.verbinde(t))) < len(soll) or soll.startswith(re.sub(r'\W', '', P.verbinde(t + [l[j].text])).lower())): t.append(l[j].text); j += 1
        # Eine Überschrift, die eine ganze Zeile füllt, steht nicht in der Mitte; zwischen «§ 12» und «(1)» steht aber nichts anderes.
        if not t and j + 1 < b and not re.match(r'^\(\d', l[j].text) and re.match(r'^\(1\)', l[j + 1].text): t.append(l[j].text); j += 1
        titel = P.verbinde(t); titel = fest.get(sch, titel)
        # Gesperrt gedruckte Überschriften verlieren die Lücken zwischen den Wörtern («Änderungder Landesverordnung»); im Verzeichnis stehen sie richtig.
        if soll and re.sub(r'\W', '', titel).lower() == soll and verz[sch].count(' ') > titel.count(' '): titel = verz[sch]
        if soll and re.sub(r'\W', '', titel).lower() != soll: bericht['hinweis'].append(f'{nr}: Überschrift «{titel}», im Verzeichnis «{verz[sch]}»')
        # Überschriften der Teile stehen am Ende des Stücks, vor dem nächsten Paragrafen
        e = b; oben = []
        if b < len(l):
            q = b - 1
            while q >= j and (in_mitte(l[q], dok) or dok.get('fett') and l[q].fett) and not re.search(r'[.:]$', l[q].text): q -= 1
            q += 1
            while q < b and not GLIED.match(l[q].text): q += 1
            if q == b: q = next((i for i in range(b - 1, max(j, b - 7), -1) if GLIED.match(l[i].text) and in_mitte(l[i], dok) and re.search(r'[.;:]$', l[i - 1].text)), b)
            if q < b: e = q; oben = [z.text for z in l[q:b]]
        teile.append({'schluessel': sch, 'nr': nr, 'titel': titel, 'gliederung': list(pfad) if k < len(kette) else [], 'zeilen': l[j:e]})
        if k == 0:  # vor dem ersten Paragrafen
            q = i - 1; vor = []
            while q >= 0 and (in_mitte(l[q], dok) or dok.get('fett') and l[q].fett): vor.insert(0, l[q].text); q -= 1
            while vor and not GLIED.match(vor[0]): vor.pop(0)
            pfad = stufen([], vor); teile[0]['gliederung'] = list(pfad)
        pfad = stufen(pfad, oben)
    if any(wege.values()):  # Das Inhaltsverzeichnis nennt die Teile sicherer als der Satz im Text
        for t in teile:
            if t['schluessel'] in wege:
                if t['gliederung'] != wege[t['schluessel']] and len(t['gliederung']) >= len(wege[t['schluessel']]): bericht['hinweis'].append(f"{t['nr']}: Gliederung {t['gliederung']}, im Verzeichnis {wege[t['schluessel']]}")
                t['gliederung'] = wege[t['schluessel']]
    bericht['vorspann'] = [z.text for z in l[:grenzen[0]]]; bericht['verzeichnis'] = verz
    return teile


def stufen(pfad, zeilen):
    rang = lambda t: 3 if re.match(r'\S+ Unterabschnitt|Unterabschnitt', t) else 2 if re.match(r'\S+ Abschnitt|Abschnitt', t) else 1
    neu = []
    for t in zeilen:
        if GLIED.match(t): neu.append([t])
        elif neu: neu[-1].append(t)
    for t in neu: x = P.verbinde(t); pfad = [p for p in pfad if rang(p) < rang(x)] + [x]
    return pfad


def zeige(teile, nur=None):
    for t in teile:
        if nur and t['schluessel'] not in nur: continue
        print(f"== {t['nr']} | {t['titel']} | {' › '.join(t['gliederung'])}"); P.zeige(t['inhalt'], 1)


if __name__ == '__main__':
    import json
    datei = sys.argv[1]; k = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}; t, b = lies(datei, **k)
    print(len(t), b['zahl'], b['dok'], b['hinweis'][:20]); zeige(t, sys.argv[3].split(',') if len(sys.argv) > 3 else None)
