#!/usr/bin/env python3
"""Ein Änderungsgesetz aus dem Gesetz- und Verordnungsblatt lesen und in den Text einarbeiten.

  a = anweisungen('GVBL_2026-6.pdf', seiten=(12, 17), ab=r'^Änderung der Thüringer Bauordnung$', bis=r'^Artikel 8$')
  p = arbeite_ein(Gesetz(teile), a)            → Protokoll: [(Nummer, 'ok' | Grund, Anweisung)]

Die Sprache der Änderungsgesetze ist eng: «In § 5 Abs. 1 Satz 2 wird das Wort … durch … ersetzt», «Absatz 3 erhält folgende Fassung», «Nach Satz 2 wird
folgender Satz eingefügt». Was das Programm nicht sicher versteht oder nicht genau so im Text findet, führt es nicht aus, sondern nennt es; das
arbeitet jemand von Hand ein (hand={'5.b.aa': lambda g: …}). Geraten wird nichts."""
from collections import Counter
import copy, difflib, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aus_gesetzblatt as G, aus_pdf as P
from aendern import Gesetz, texte, MARKE

MONATE = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember'
KURZ = re.compile(r'(?:^|[\s(„"])(?:Abs|Nr|Nrn|Buchst|S|Art|Halbs|Doppelbuchst|Bek|Bekanntm|vgl|z|B|d|h|u|a|usw|bzw|ca|Dr|lfd|Anl|Anm|Ziff|gem|i|V|m|BGBl|GVBl|GBl|GVOBl|HmbGVBl|Nds|Schl|H|Amtsbl|ABl|EU|Bl|LSA|v|sog|evtl|ggf|inkl|einschl|mind|höchst|o|ä|Tz|St|Tsd|Mio)$')
# Ältere Blätter setzen den Text ohne Abstand hinter die Nummer: «aa)Satz 1 wird aufgehoben», «15.Die Inhaltsübersicht».
LUFT = r'(?:\s|$|(?=[A-ZÄÖÜ§„»"]))'
STUFE = (re.compile(r'^(\d{1,3}[a-z]?)\.' + LUFT), re.compile(r'^([a-z])\)' + LUFT), re.compile(r'^(([a-z])\2)\)' + LUFT), re.compile(r'^(([a-z])\2\2)\)' + LUFT))
DEZIMAL = re.compile(r'^(\d{1,3}(?:\.\d{1,2}){0,4})\.?\s')


class Zitat:
    """Was in Anführungszeichen steht: Zeilen mit ihrem Platz in der Spalte."""
    def __init__(self): self.zeilen = []
    def text(self): return P.verbinde([z.text for z in self.zeilen]).strip()
    def __repr__(self): return '«' + self.text()[:70] + '»'


HOCH = dict(zip('⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789'))


def kopie(z, text, ab=0):
    # «„²Dies gilt …»: Vor einem neuen Satz ist die kleine Zahl seine Nummer.
    text = re.sub(r'^([⁰¹²³⁴-⁹]{1,2})(?=[A-ZÄÖÜ„§])', lambda m: '⟨' + ''.join(HOCH[c] for c in m[1]) + '⟩', text)
    text = re.sub(r'^\((\d{1,2}) ([a-z])\)', r'(\1\2)', text); n = copy.copy(z); n.text = text
    if ab: n.x0 = z.x0 + (z.x1 - z.x0) * ab / max(1, len(z.text))
    return n


class Anweisung:
    def __init__(self, pfad): self.pfad = pfad; self.text = ''; self.zitate = []; self.kinder = []
    def __repr__(self): return re.sub(r'⟦(\d+)⟧', lambda m: repr(self.zitate[int(m[1])]), self.text)


def lies_zeilen(datei, seiten, ab, bis, **k):
    """Die Zeilen eines Artikels, Spalte für Spalte, mit gleichem linken Rand."""
    faenger = {}
    def fang(l, dok, bericht, *r): faenger['l'] = l; faenger['dok'] = dok; return []
    alt = G.gliedern; G.gliedern = fang
    try: G.lies(datei, seiten=seiten, ab=ab, bis=bis, **k)
    finally: G.gliedern = alt
    return faenger['l'], faenger['dok']


def anweisungen(datei, seiten=None, ab=None, bis=None, dezimal=False, gerade=False, **k):
    l, dok = lies_zeilen(datei, seiten, ab, bis, **k); return ordne(l, dezimal, gerade), dok


def ausgeschrieben(a):
    """Hessen schreibt «Abs. 5» und stellt um («Als neuer Abs. 5 wird eingefügt»): dieselben Anweisungen in den Worten der anderen Länder. Zitate bleiben, wie sie sind."""
    N = r'(\d+[a-z]?)'; t = re.sub(r'\s+', ' ', a.text)
    t = re.sub(r'\bAbs\. ' + N + r'( bis |, | und )' + N, r'Absätze \1\2\3', t); t = re.sub(r'\bAbs\.(?= )', 'Absatz', t)
    t = re.sub(r'\bBuchst\.(?= )', 'Buchstabe', t); t = re.sub(r'^(Nach .*? )(wird|werden) als (?:neue[rsn]? )?(§§?|Absatz|Absätze|Satz|Sätze|Nr\.|Buchstabe) (.*?) eingefügt', lambda m: f"{m[1]}{m[2]} folgende{'' if m[2] == 'werden' else 'r neuer'} {m[3]} {m[4]} eingefügt", t)
    t = re.sub(r'^Als (?:neue[rsn]? )?(§§?|Absatz|Absätze|Satz|Sätze|Nr\.|Buchstabe) (.*?) (wird|werden) (ein|an)gefügt', lambda m: f"Es {m[3]} folgende{'' if m[3] == 'werden' else 'r'} {m[1]} {m[2]} {m[4]}gefügt", t)
    t = re.sub(r'(wird|werden) (das Wort|die Wörter|die Angabe) (⟦\d+⟧) (vor|nach|hinter) (dem Wort|den Wörtern|der Angabe) (⟦\d+⟧) eingefügt', r'\1 \4 \5 \6 \2 \3 eingefügt', t)
    t = re.sub(r'\bNr\. (?=\d+[a-z]?(?: bis | und |, )\d)', 'Nummern ', t)
    t = re.sub(r'(⟦\d+⟧) "', r'\1', t)  # ein Anführungszeichen zu viel
    a.text = t.replace(' und wird wie folgt gefasst', ' und wie folgt gefasst').replace(' Nr. ', ' Nummer ')
    for x in a.kinder: ausgeschrieben(x)


def ordne(l, dezimal=False, gerade=False):
    """Zeilen → Baum der Anweisungen. Anführungszeichen zählen: Eine «1.» im neuen Text ist keine Anweisung."""
    wurzel = Anweisung(''); stapel = [(0, wurzel)]; tiefe = 0; akt = wurzel; letzte = {}
    for z in l:
        t = z.text; stufe = None
        if tiefe == 0:
            if dezimal:
                m = DEZIMAL.match(t)
                if m and re.match(r'^\d+\. ?(?:' + MONATE + r')\b', t): m = None
                if m and (len(m[1].split('.')) == 1 and re.match(r'^\d{1,3}\.\s', t) or '.' in m[1]): stufe = len(m[1].split('.')); marke = m[1]; rest = t[m.end():]
                else:  # «4. … a) … b) …» gibt es daneben auch
                    for s, r in ((11, STUFE[2]), (10, STUFE[1])):
                        m = r.match(t)
                        if m: stufe = s; marke = m[1]; rest = t[m.end():]; break
            else:
                for s, r in enumerate(STUFE, 1):
                    m = r.match(t)
                    if m and not re.match(r'^\d+\. ?(?:' + MONATE + r')\b', t):
                        vor = letzte.get(s); marke = m[1]
                        if s == 1 and vor and int(re.match(r'\d+', marke)[0]) not in (int(re.match(r'\d+', vor)[0]), int(re.match(r'\d+', vor)[0]) + 1): break
                        stufe = s; rest = t[m.end():]; break
        if stufe:
            while stapel[-1][0] >= stufe: stapel.pop()
            a = Anweisung((stapel[-1][1].pfad + '.' if stapel[-1][1].pfad and (not dezimal or stufe > 9) else '') + marke); stapel[-1][1].kinder.append(a); stapel.append((stufe, a)); akt = a; letzte[stufe] = marke
            for s in list(letzte):
                if s > stufe: del letzte[s]
            t = rest.lstrip(); ab = len(z.text) - len(t)
        else: ab = 0
        # innen und außen trennen
        i = 0; stueck = ''; start = 0; aussen = []
        while i < len(t):
            c = t[i]; auf = c in '„»' or gerade and c == '"' and tiefe == 0; zu = c in '“”«' or gerade and c == '"' and tiefe > 0
            if auf:
                if tiefe == 0: aussen.append(stueck); akt.zitate.append(Zitat()); aussen.append(f'⟦{len(akt.zitate) - 1}⟧'); stueck = ''; start = i + 1
                else: stueck += c
                tiefe += 1
            elif zu and tiefe:
                tiefe -= 1
                if tiefe == 0:
                    if stueck.strip(): akt.zitate[-1].zeilen.append(kopie(z, stueck.strip(), ab + start if start else 0))
                    stueck = ''
                else: stueck += c
            else: stueck += c
            i += 1
        if tiefe:
            if stueck.strip(): akt.zitate[-1].zeilen.append(kopie(z, stueck.strip(), ab + start if start else 0))
            stueck = ''
        aussen.append(stueck); neu = ''.join(aussen)
        if neu.strip():
            if re.search(r'[a-zäöüß]-$', akt.text) and re.match(r'[a-zäöüß]', neu.strip()): akt.text = akt.text[:-1] + neu.strip()
            else: akt.text = (akt.text + ' ' + neu).strip()
    wurzel.offen = akt.pfad if tiefe else None  # ein Zitat, das bis zum Schluss nicht endet
    return wurzel


# ---------- Orte ----------
ORT = [('par', r'§§? ?(\d+(?: ?[a-z](?![a-zäöüß]))?)'), ('abs', r'(?:Abs\.|Absatz(?:es)?|Absätzen?) ?(\d+(?: ?[a-z](?![a-zäöüß]))?)'), ('satz', r'(?:Satz(?:es)?|Sätzen?) ?(\d+)\b'), ('halb', r'(?:Halbsatz(?:es)?|Halbs\.) ?(\d)\b'), ('nr', r'(?:Nrn?\.|Nummern?) ?(\d+(?:\.\d+)*(?: ?[a-z](?![a-zäöüß]))?)'), ('b', r'(?:Buchst\.|Buchstaben?) ?([a-z])\b(?!\2)'), ('bb', r'(?:Doppelbuchst\.|Doppelbuchstaben?) ?([a-z]{2})\b')]
RANG = [k for k, _ in ORT]


MEHR = re.compile(r'(?P<art>§§?|Abs\.|Absatz(?:es)?|Absätzen?|Satz(?:es)?|Sätzen?|Halbsatz|Nrn?\.|Nummern?|Buchst\.|Buchstaben?|Doppelbuchst\.|Doppelbuchstaben?) ?(?P<zahl>\d+(?:\.\d+)*(?: ?[a-z](?![a-zäöüß]))?|[a-z]{1,2}(?![a-zäöüß]))|(?P<und>,| und| sowie| und in| sowie in)? (?P<nur>\d+(?:[a-z](?![a-zäöüß]))?|(?P<z>[a-z])(?P=z)?(?![a-zäöüß]))(?![.\d]*\d)')
STUFE_VON = {'§': 'par', 'A': 'abs', 'Sa': 'satz', 'Sä': 'satz', 'H': 'halb', 'N': 'nr', 'B': 'b', 'D': 'bb'}


def orte_liste(kopf, vorher):
    """«In § 7 Abs. 1 Satz 1 und § 19 Abs. 1 Satz 1 und Abs. 2»: alle Orte, der Reihe nach. Eine Stufe, die noch einmal kommt, beginnt einen neuen Ort und behält die Stufen darüber."""
    r = []; akt = None; letzte = None; ende = 0
    for m in MEHR.finditer(kopf):
        if m['art']:
            s = next(v for k, v in sorted(STUFE_VON.items(), key=lambda x: -len(x[0])) if m['art'].startswith(k)); z = m['zahl'].replace(' ', '')
        elif m['und'] and letzte and not kopf[ende:m.start()].strip(' ,'): s = letzte; z = m['nur']  # «Nummer 3 und 4»
        else: continue
        if akt is None: akt = {}
        if any(RANG.index(k) >= RANG.index(s) for k in akt):
            r.append(akt); akt = {k: v for k, v in akt.items() if RANG.index(k) < RANG.index(s)}
        akt[s] = z; letzte = s; ende = m.end()
    if akt: r.append(akt)
    aus = []
    for x in r:
        hoch = min(RANG.index(k) for k in x); aus.append({**{k: v for k, v in vorher.items() if k not in RANG or RANG.index(k) < hoch}, **x})  # «neu» und «alt» bleiben
    return aus


def ort(text, vorher):
    """Aus «§ 72 Abs. 2 Satz 3 Nr. 3 Buchst. d» und dem, was die übergeordnete Anweisung nennt, der Ort. Eine höhere Stufe setzt die tieferen zurück."""
    text = re.sub(r'\bAbsatz (\d+[a-z]?) bis (?:Absatz )?(\d+[a-z]?)\b', r'Absätze \1 bis \2', text)
    r = dict(vorher); neu = r.pop('neu', None); f = {}
    for k, m in ORT:
        x = re.search(m.replace(r'(?!\2)', ''), text)
        if x: f[k] = x[1].replace(' ', '')
    if f:
        erste = min(RANG.index(k) for k in f)
        for k in RANG[erste:]: r.pop(k, None); r.pop(k + '_bis', None)
        if 'abs' not in f and 'nr' in f and 'satz' not in f and vorher.get('satz') and RANG.index('nr') >= erste: r['satz'] = vorher['satz']
        r.update(f)
    m = re.search(r'\b(Anhang|Anlage)(?:s|n)?(?: ([\dIVX]+[a-z]?))?\b(?! (?:I|II) der| zu Artikel)', text)
    if m and not re.search(r'(?:nach|der|des|dem) (?:Anhang|Anlage) .*(?:gilt|Richtlinie)', text):
        z = {'I': '1', 'II': '2', 'III': '3', 'IV': '4', 'V': '5'}.get(m[2] or '', m[2]); r = {k: v for k, v in f.items() if k in ('nr', 'b', 'bb')}; r['par'] = m[1].lower() + ('-' + z.lower() if z else '')
    if str(r.get('par', '')).startswith('anhang') and re.search(r'\.', r.get('nr', '')): r['abs'] = r.pop('nr')
    for k, wort in (('satz', r'Sätzen?'), ('abs', r'Absätzen?'), ('nr', r'Nummern'), ('b', r'Buchstaben')):
        m = re.search(wort + r' (\w+(?:\.\w+)*) (bis|und) (\w+(?:\.\w+)*)', text); r.pop(k + '_bis', None) if k in f else None
        if m and (f.get(k) == m[1] or k == 'nr' and r.get('abs') == m[1]): r[k + '_bis'] = m[3]
    if str(r.get('par', '')).startswith('anhang') and '.' in r.get('abs', '') and 'nr_bis' in r: r['abs_bis'] = r.pop('nr_bis')
    if re.search(r'Überschrift', text): r['titel'] = True
    r.pop('aus', None)
    # «Der bisherige Absatz 2 wird Absatz 3 und wie folgt geändert: aa) In Satz 1 …»: Tiefer darin bleibt es der neue.
    if neu and all(RANG.index(k) > max([RANG.index(x) for x in vorher if x in RANG] or [-1]) for k in f if k in RANG): r['neu'] = True
    if re.search(r'\bneuen (?:Nummer|Absatz|Buchstaben?|§)', text): r['neu'] = True
    if re.search(r'ausleitende[nr]? Satzteil', text): r['aus'] = True
    return r


# ---------- Sätze ----------
def grenzen(t):
    """Wo in einem Text ein Satz endet (Stelle nach dem Punkt)."""
    r = []
    for m in re.finditer(r'[.!?](?=\s+(?:[A-ZÄÖÜ„"§(⟨]|\d))|[.!?]$', t):
        i = m.start(); vor = t[:i]
        if m[0] == '.':
            # «mindestens 3 m. In …», «Buchst. b. Die …»: hier endet der Satz, bei «i. V. m.» nicht
            if KURZ.search(vor) and not re.search(r'(?:\d (?:m|H|h)|Buchst(?:\.|aben?) [a-z])$', vor): continue
            if re.search(r'\d$', vor) and re.match(r'\.\s+(?:' + MONATE + r')\b', t[i:]): continue
            if re.search(r'(?:^|\s)\d+$', vor) and re.match(r'\.\s+[a-zäöü]', t[i:]): continue
            if re.search(r'\b[A-Z]$', vor) or re.search(r'(?:^|\s)e$', vor) and re.match(r'\.\s+V\.', t[i:]): continue  # «Verbraucherzentrale Rheinland-Pfalz e. V.»
        r.append(m.end())
    return r


def saetze(inhalt):
    """Knoten eines Absatzes → Sätze: je Satz eine Liste (Textstück, von, bis). Eine Aufzählung gehört zum Satz, der sie einleitet."""
    if sum(x[1].count('⟨') for x in texte(inhalt)) > 1:  # Das Blatt zählt die Sätze selbst.
        r = []
        for x in texte(inhalt):
            m = [q.start() for q in re.finditer(r'⟨\d+⟩', x[1])]; a = 0
            for i in m + [len(x[1])]:
                if i > a or i == 0 and not m: (r[-1] if r else r.append([]) or r[-1]).append((x, a, i))
                if i in m: r.append([]); a = i
        return [y for y in r if y]
    r = []; offen = None
    def nimm(x, liste):
        nonlocal offen
        t = x[1]; g = grenzen(t) if not liste else ([len(t)] if re.search(r'[.!?]$', t) else []); a = 0
        for e in g + ([len(t)] if not g or g[-1] < len(t) else []):
            if offen is None: r.append([]); offen = r[-1]
            offen.append((x, a, e)); a = e
            while a < len(t) and t[a] == ' ': a += 1
            if e in g: offen = None
    def gehe(k, liste):
        nonlocal offen
        for i, x in enumerate(k):
            if x[0] == 'p':
                if offen is None and r and not liste and re.match(r'[a-zäöü]', x[1]): offen = r[-1]  # «zulässig.» nach der Aufzählung
                nimm(x, liste)
            elif x[0] == 'l':
                if not r: r.append([])  # ein Absatz, der mit der Aufzählung beginnt
                if offen is None: offen = r[-1]
                for n, p in enumerate(x[1]):
                    if offen is None: offen = r[-1]
                    gehe(p[1], True)
    gehe(inhalt, False); return r


class Fehlt(Exception): pass


def satztexte(a): return [re.sub(r'⟨\d+⟩', '', ' '.join(x[1][i:j] for x, i, j in s)) for s in saetze(a[2])]


class Werk:
    """Führt eine Anweisung an einem Gesetz aus."""
    def __init__(self, g, dok): self.g = g; self.dok = dok; self.neu = []; self.bewegt = []; self.ersetzt = []; self.vorher = {id(a): satztexte(a) for t in g.teile for a in t['inhalt'] if a[0] == 'a'}  # was diese Änderung eingefügt und was sie zuletzt umgezählt hat

    def noch_alt(self, l):
        """«Die Nummern 12 und 13 werden wie folgt gefasst. Die bisherige Nummer 13 wird Nummer 14»: Dann ist die bisherige schon überschrieben."""
        if any(x is y for x in l for y in self.ersetzt): raise Fehlt('soll umgezählt werden, ist aber in derselben Änderung schon neu gefasst')

    def norm(self, o):
        """Ein Anhang mit Nummern wie 2.3 hat sie anstelle der Absätze."""
        t = next((x for x in self.g.teile if x['schluessel'] == o.get('par')), None)
        if t and 'nr' in o and 'abs' not in o and any(x[1] == o['nr'] for x in t['inhalt']) and any('.' in x[1] for x in t['inhalt']): o = dict(o); o['abs'] = o.pop('nr')
        if str(o.get('par', '')).startswith('anhang') and 'abs' in o: o.pop('titel', None)  # «In der Überschrift» der Nummer 3 heißt: in der Nummer 3 selbst
        return o

    # --- Text am Ort finden
    def teil(self, o):
        t = self.waehle([x for x in self.g.teile if x['schluessel'] == o.get('par')], o)
        if len(t) != 1: raise Fehlt(f"§ {o.get('par')} gibt es {len(t)}-mal")
        return t[0]

    def waehle(self, l, o):
        """Während umgezählt wird, gibt es eine Nummer kurz zweimal: gemeint ist die bisherige, außer die Anweisung sagt «neu» oder hat sie eben selbst bewegt."""
        ist_neu = lambda x: any(x is y for y in self.neu)
        if len(l) > 1 and o.get('alt'):
            f = [x for x in l if not ist_neu(x) and not any(x is y for y in self.bewegt)]
            if len(f) == 1: return f
        if len(l) > 1:
            f = [x for x in l if ist_neu(x) == bool(o.get('neu'))]
            if len(f) == 1: return f
            f = [x for x in l if any(x is y for y in self.bewegt)]
            if len(f) == 1: return f
        return l

    def stelle(self, l, nr, o=None):
        """Der Index des Absatzes oder Punktes mit dieser Nummer."""
        f = self.waehle([x for x in l if x[1 if x[0] == 'a' and isinstance(x[1], str) and len(x) == 3 else 0].rstrip('.)') == nr], o or {})
        if len(f) != 1: raise Fehlt(f'{nr} gibt es {len(f)}-mal')
        return next(i for i, x in enumerate(l) if x is f[0])

    def absatz(self, o):
        t = self.teil(o)
        if 'abs' in o:
            a = self.waehle([x for x in t['inhalt'] if x[0] == 'a' and x[1] == o['abs']], o)
            if len(a) != 1: raise Fehlt(f"§ {o['par']} Abs. {o['abs']} gibt es {len(a)}-mal")
            return a[0]
        if len(t['inhalt']) == 1: return t['inhalt'][0]
        raise Fehlt(f"§ {o['par']}: kein Absatz genannt, es gibt {len(t['inhalt'])}")

    def liste(self, o):
        """Die Aufzählung und der Punkt für nr, b, bb."""
        a = self.absatz(o); k = a[2]
        if 'satz' in o:
            s = saetze(k); n = int(o['satz'])
            if n > len(s): raise Fehlt(f"Satz {n} gibt es nicht ({len(s)} Sätze)")
            drin = {id(x) for x, _, _ in s[n - 1]}
        else: drin = None
        pfad = [o[x] for x in ('nr', 'b', 'bb') if x in o]; l = p = None
        for stufe in pfad:
            f = [(x[1], q) for x in k if x[0] == 'l' for q in x[1] if q[0].rstrip('.)') == stufe and (drin is None or any(id(y) in drin for y in texte(q[1])))]
            if not f and len(pfad) == 1 and stufe.isalpha():  # Buchstabe ohne Nummer davor: in der einzigen Nummer, die ihn hat
                f = [(x[1], q) for y in k if y[0] == 'l' for z in y[1] for x in z[1] if x[0] == 'l' for q in x[1] if q[0].rstrip('.)') == stufe]
            gew = self.waehle([q for _, q in f], o); f = [x for x in f if any(x[1] is y for y in gew)]
            if len(f) != 1: raise Fehlt(f"{stufe} gibt es {len(f)}-mal am Ort {o}")
            l, p = f[0]; k = p[1]
        return l, p

    def stuecke(self, o):
        """Alle Textstücke des Ortes als (Knoten, von, bis)."""
        if o.get('titel'):
            return [(Titel(self.teil(o)), 0, None)]
        if 'aus' in o:  # «In den Buchstaben a und b sowie im ausleitenden Satzteil»: die Punkte und was nach ihnen steht
            k = self.liste({x: y for x, y in o.items() if x not in ('b', 'b_bis', 'aus')})[1][1] if 'nr' in o else self.absatz(o)[2]; n = next((i for i, x in enumerate(k) if x[0] == 'l'), None)
            if n is None: raise Fehlt('keine Aufzählung vor dem ausleitenden Satzteil')
            return [(x, 0, None) for x in texte(k[n if 'b' in o else n + 1:])]
        for k in ('b', 'nr'):
            if k + '_bis' in o and not (k == 'nr' and 'b' in o):  # «In den Nummern 2 und 3 …»
                l, p = self.liste(o); i = l.index(p); e = next((n for n, x in enumerate(l) if x[0].rstrip('.)') == o[k + '_bis']), None)
                if e is None: raise Fehlt(f"{o[k + '_bis']} nicht da")
                return [(x, 0, None) for q in l[i:e + 1] for x in texte(q[1])]
        if 'nr' in o or 'b' in o or 'bb' in o: return [(x, 0, None) for x in texte(self.liste(o)[1][1])]
        if 'satz' in o:
            s = saetze(self.absatz(o)[2]); n = int(o['satz']); e = int(o.get('satz_bis', n))
            if e > len(s): raise Fehlt(f"Satz {e} gibt es nicht ({len(s)} Sätze)")
            return [y for i in range(n - 1, e) for y in s[i]]
        if 'abs_bis' in o:
            t = self.teil(o)['inhalt']; da = [x[1] for x in t]
            if o['abs'] not in da or o['abs_bis'] not in da: raise Fehlt(f"Absätze {o['abs']}–{o['abs_bis']} nicht da")
            return [(x, 0, None) for a in t[self.stelle(t, o['abs'], o):self.stelle(t, o['abs_bis'], o) + 1] for x in texte(a[2])]
        if 'abs' in o: return [(x, 0, None) for x in texte(self.absatz(o)[2])]
        return [(x, 0, None) for x in texte(self.teil(o)['inhalt'])]

    def listen_im_satz(self, o):
        """Die Aufzählungen, die zum genannten Satz gehören."""
        k = self.absatz(o)[2]; s = saetze(k); n = int(o['satz'])
        if n > len(s): raise Fehlt(f"Satz {n} gibt es nicht ({len(s)} Sätze)")
        drin = {id(x) for x, _, _ in s[n - 1]}; return [x[1] for x in k if x[0] == 'l' and any(id(y) in drin for p in x[1] for y in texte(p[1]))]

    def am_schluss(self, o, alt, neu):
        """Das Wort am Ende des Ortes («… und») durch ein Zeichen ersetzen."""
        x, a, e = self.stuecke(o)[-1]; t = x[1]; e = len(t) if e is None else e; m = re.search(r'\s*' + re.escape(alt) + r'\s*$', t[:e])
        if not m: raise Fehlt(f'am Ende steht nicht «{alt}», sondern «{t[max(0, e - 30):e]}»')
        x[1] = re.sub(r',,$', ',', t[:m.start()] + neu) + t[e:]

    def haenge_an(self, o, neu):
        x, a, e = self.stuecke(o)[-1]; t = x[1]; e = len(t) if e is None else e; vor = t[:e].rstrip()
        if re.fullmatch(r' (?:und|oder)', neu) and vor.endswith(','): x[1] = vor + neu + t[e:]; return  # «der Punkt durch ein Komma ersetzt und das Wort „und“ angefügt»
        s = re.search(r'[.,;]$', vor); ende = s[0] if s and not o.get('titel') and not re.search(r'[.,;]$', neu) else ''
        if s and re.search(r'[.,;]$', neu) and neu[:1] == ' ' and s[0] != neu[-1]: ende = ''
        x[1] = vor[:len(vor) - len(ende)] + neu + ende + t[e:]

    def tausche(self, o, alt, neu, alle=False, wie='ersetzt', ende=False):
        alt = alt.strip(); m = re.compile(r'\s*'.join(re.escape(w) for w in re.split(r'\s+', alt))); wort = re.match(r'^\w', alt) and re.search(r'\w$', alt); treffer = []
        for x, a, e in self.stuecke(o):
            t = x[1]; e = len(t) if e is None else e
            for f in m.finditer(t, a, e):
                if wort and (f.start() and re.match(r'\w', t[f.start() - 1]) or f.end() < len(t) and re.match(r'\w', t[f.end()])): continue
                treffer.append((x, f.start(), f.end()))
        if not treffer: raise Fehlt(f'«{alt}» steht nicht am Ort {o}: ' + ' ¶ '.join(x[1][a:e] for x, a, e in self.stuecke(o))[:600])
        if len(treffer) > 1 and ende: treffer = treffer[-1:] if not re.search(r'\w{2}', treffer[-1][0][1][treffer[-1][2]:]) else treffer  # «am Ende der Nummer 2 wird das Wort „und“ gestrichen»
        if len(treffer) > 1 and not alle: raise Fehlt(f'«{alt}» steht {len(treffer)}-mal am Ort {o}')
        for x, a, e in reversed(treffer):
            if wie == 'ersetzt' and re.match(r'[,;]', alt) and re.match(r'\w', neu) and a and x[1][a - 1] != ' ': neu_ = ' ' + neu  # «Abs. 2, 3 und 5» → «Abs. 2 bis 5»: Das Komma hing am Wort, das neue Wort nicht.
            else: neu_ = neu
            t = x[1]; w = {'ersetzt': neu_, 'nach': t[a:e] + ('' if neu[:1] in ',.;:)' else ' ') + neu, 'vor': neu + ('' if neu[-1:] in '(„' else ' ') + t[a:e]}[wie]
            x[1] = re.sub(r' {2,}', ' ', re.sub(r' ([.,;:])', r'\1', t[:a] + w + t[e:])).strip()

    def zeichen(self, o, alt, neu, am_ende=True):
        """«der Punkt am Ende wird durch ein Komma ersetzt», auch wenn das Zeichen fehlt."""
        s = self.stuecke(o); x, a, e = s[-1]; t = x[1]; e = len(t) if e is None else e
        if not t[:e].endswith(alt): raise Fehlt(f'am Ende steht nicht «{alt}», sondern «{t[max(0, e - 30):e]}»')
        x[1] = t[:e - len(alt)] + ('' if neu[:1] in ',.;' or not neu else ' ') + neu + t[e:]

    # --- neuer Text
    def knoten(self, z):
        l = [copy.copy(x) for x in z.zeilen if x.text.strip()]
        if re.match(r'^\d{1,2}\.\d{1,2}\s', l[0].text): return G.nummern(l, self.dok)
        # «„2. den …», darunter «3. die …»: Das Anführungszeichen schob die erste Zahl nach rechts.
        eins = MARKE.match(l[0].text) if not re.match(r'\(\d', l[0].text) else None; zwei = next((x for x in l[1:] if eins and 0 < l[0].x0 - x.x0 < 9 and MARKE.match(x.text) and G.folgt(eins[1], MARKE.match(x.text)[1])), None)
        if zwei: l[0].x0 = zwei.x0
        m = min(x.x0 for x in l[1:]) if len(l) > 1 else l[0].x0
        if MARKE.match(l[0].text) and not re.match(r'\(\d', l[0].text): m = min(m, l[0].x0)  # «3. Gebäudeteilen, die …»: Der Text hängt ein, die Ziffer steht am Rand.
        for x in l: d = G.RAND - m; x.x0 = max(G.RAND, x.x0 + d) if x is l[0] else x.x0 + d; x.x1 += d; x.ab += d
        if len(l) > 1 and not MARKE.match(l[0].text): l[0].x0 = G.RAND
        l = G.doppelt(l); erste = l[0].text; G.marken(l); l[0].text = erste  # womit der neue Text beginnt, das ist seine Nummer
        dok = dict(self.dok, frei=True, abbildungen=[]); r = P.knoten([('z', x) for x in l], dok, []); G.ohne_sperre(r); return G.flicke(r)

    def paragrafen(self, z):
        b = {'weg': [], 'hinweis': []}; erster = re.match(r'^§ ?(\d+ ?[a-z]?)', z.zeilen[0].text)
        if not erster: raise Fehlt(f'neuer Text beginnt nicht mit §: {z}')
        for x in z.zeilen: x.fett = x.fett or bool(re.match(r'^§ ?\d+ ?[a-z]?( |$)', x.text))
        # Der neue Paragraf steht eingerückt in der Anweisung: Seine Mitte ist die Mitte des Eingerückten (seitenmitte: die der Seite).
        lang = sorted(x.x0 for x in z.zeilen if x.x1 > self.dok['rechts'] - 12) or [self.dok['links']]; links = lang[0]; dok = dict(self.dok, links=links, mitte=self.dok['mitte'] if self.dok.get('seitenmitte') else (links + self.dok['rechts']) / 2)
        t = G.gliedern(z.zeilen, dok, b, '§', {}, False, erster[1].replace(' ', ''))
        for x in t:
            q = Zitat(); q.zeilen = x.pop('zeilen'); x['inhalt'] = self.knoten(q) if q.zeilen else []
        return t


class Titel(list):
    def __init__(self, t): super().__init__(['p', t['titel']]); self.t = t
    def __setitem__(self, i, w):
        super().__setitem__(i, w)
        if i == 1: self.t['titel'] = w


Q = r'⟦(\d+)⟧'
WORT = r'(?:(?:das |dem |die |der |den |des |jeweils )*(?:Wort|Wörter|Worte|Wörtern|Worten|Angaben?|Zahl(?:en)?|Verweisung(?:en)?|Verweis|Verweise|Textstellen?|Klammerzusatz(?:es)?|Bezeichnung(?:en)?|Fundstelle|Satzzeichen|Kurzbezeichnung|Zitat|Text|Datumsangaben?|Datum|Jahreszahl(?:en)?|Satzteils?|Ausdruck|Ausdrücke|Abkürzung|Passus|Passage|Formulierung|Zeitangabe|Paragrafenangaben?|Paragraphenangaben?|Paragrafenbezeichnung|Gliederungsbezeichnung|Verweisungsangabe|Prozentangabe|Betrag|Beträge|Ziffer|Buchstabenfolge|Wortfolge|Wendung|Halbsatz))'
ART = r'(Absatz|Absätzen?|Nummern?|Nrn?\.|Buchstaben?|Buchst\.|Doppelbuchstaben?|Satz|Sätzen?|§§?|Paragraf(?:en)?)'
ZAHL = r'(\d+(?:\.\d+)*[a-z]?|[a-z]{1,2})'
FASSUNG = r'(?:(?:erhält|erhalten)(?: die)? folgende Fassung|(?:wird|werden) wie folgt (?:neu )?gefasst|(?:wird|werden) durch (?:den |die |das )?folgenden?(?: neuen?)? (?:' + ART + r'(?: (?:\d+[a-z]?|[a-z]{1,2})(?: (?:bis|und) (?:\d+[a-z]?|[a-z]{1,2}))?)?|Überschrift) ersetzt|lautet(?: wie folgt)?)'


def wert(n): return tuple((int(re.match(r'\d+', x)[0]), re.sub(r'^\d+', '', x)) if re.match(r'\d', x) else (0, x) for x in str(n).split('.'))


def plus(n, um):
    """«4» + 1, «10.5» − 1, «b» + 1"""
    if re.fullmatch(r'[a-z]', n): return chr(ord(n) + um)
    m = re.match(r'^(.*?)(\d+)([a-z]?)$', n); return f'{m[1]}{int(m[2]) + um}{m[3]}'


def abstand(von, neu):
    if re.fullmatch(r'[a-z]', von) and re.fullmatch(r'[a-z]', neu): return ord(neu) - ord(von)
    a, b = re.match(r'^(.*?)(\d+)$', von), re.match(r'^(.*?)(\d+)$', neu); return int(b[2]) - int(a[2]) if a and b and a[1] == b[1] else None


def ruecke(a, ist, soll):
    """Zwei Sätze tauschen die Reihenfolge: nur, wenn alle dazwischen in einem Stück Text stehen."""
    s = saetze(a[2]); l = s[min(ist, soll):max(ist, soll) + 1]
    if soll >= len(s) or any(len(x) != 1 or x[0][0] is not l[0][0][0] for x in l): raise Fehlt(f'Satz {ist + 1} lässt sich nicht an die Stelle {soll + 1} rücken')
    x = l[0][0][0]; t = x[1]; i, j = l[0][0][1], l[-1][0][2]; teile = [re.sub(r'^⟨\d+⟩', '', t[y[0][1]:y[0][2]].strip()) for y in l]; w = teile.pop(0 if ist < soll else -1); teile.insert(len(teile) if ist < soll else 0, w)
    mit = nummeriert(a[2]); x[1] = (t[:i] + ' '.join(('⟨1⟩' if mit else '') + y for y in teile) + ' ' + t[j:]).strip()
    if mit: zaehle_saetze(a[2])


def zaehle_um(w, o, art, von, bis, neu):
    """Der bisherige … wird …"""
    g = w.g; um = abstand(von, neu)
    if art[0] == '§' or art.startswith('Para'):
        l = [von] if von == bis else [str(i) for i in range(int(von), int(bis) + 1)]
        for n in (reversed(l) if um and um > 0 else l):
            t = w.waehle([x for x in g.teile if x['schluessel'] == n], {}); m = plus(n, um) if um is not None else neu
            if len(t) != 1: raise Fehlt(f'§ {n} gibt es {len(t)}-mal')
            w.noch_alt(t); t[0]['schluessel'] = m; t[0]['nr'] = re.sub(r'\d+ ?[a-z]?$', m, t[0]['nr']); w.neu.append(t[0]); w.bewegt = [t[0]]
        return 'umbenannt'
    if art.startswith(('Satz', 'Sätz')):  # Nach dem Einfügen zählen die Sätze schon richtig
        a = w.absatz(o); z = [int(x) for y in texte(a[2]) for x in re.findall(r'⟨(\d+)⟩', y[1])]; jetzt = satztexte(a); vorher = w.vorher.get(id(a))
        if z != list(range(1, len(z) + 1)): raise Fehlt(f'Sätze zählen {z}')
        if vorher:
            for i in range(int(bis) - int(von) + 1):
                n = int(von) + i - 1; soll = int(neu) + i - 1
                if n >= len(vorher): raise Fehlt(f'bisheriger Satz {n + 1} nicht da')
                aehnlich = [difflib.SequenceMatcher(None, vorher[n], x, False).ratio() for x in jetzt]; ist = max(range(len(jetzt)), key=lambda i: aehnlich[i])
                if ist != soll and not (soll < len(jetzt) and aehnlich[soll] > .97 * aehnlich[ist]):
                    if von != bis: raise Fehlt(f'bisheriger Satz {n + 1} steht als Satz {ist + 1}, soll Satz {soll + 1} werden')
                    ruecke(a, ist, soll); return f'Satz {n + 1} an die Stelle {soll + 1} gerückt'
        return 'Sätze zählen schon'
    if art.startswith('Abs') or art.startswith(('Nu', 'Nr')) and str(o.get('par', '')).startswith('anhang') and '.' in von:
        t = w.teil(o); da = [x[1] if not any(x is y for y in w.neu) else 'neu ' + x[1] for x in t['inhalt']]
        if von not in da or bis not in da: raise Fehlt(f'{art} {von}–{bis} nicht da: {da}')
        i, j = da.index(von), da.index(bis)
        if um is None:
            if i != j: raise Fehlt('Umzählen mit Buchstaben')
            t['inhalt'][i][1] = neu; return 'gezählt'
        l = [x for x in t['inhalt'][i:j + 1] if not any(x is y for y in w.neu)]; w.noch_alt(l)
        for x in l: x[1] = plus(x[1], um)
        w.bewegt = l; w.neu += l; return 'gezählt'
    ebene = 'nr' if art[0] == 'N' else 'bb' if art[0] == 'D' else 'b'; oben = {k: v for k, v in o.items() if k in RANG[:RANG.index(ebene)] + ['titel'] and k != 'titel'}
    k = w.liste(oben)[1][1] if 'nr' in oben or 'b' in oben else w.absatz(oben)[2]; listen = [x[1] for x in k if x[0] == 'l']
    if 'satz' in oben and 'nr' not in oben: listen = w.listen_im_satz(oben)
    for l in listen:
        marken = [p[0].rstrip('.)') if not any(p is y for y in w.neu) else 'neu ' + p[0] for p in l]
        if marken.count(von) == 1 and marken.count(bis) == 1: break
    else: raise Fehlt(f'Punkte {von}–{bis} nicht eindeutig: {[[p[0] for p in l] for l in listen]}')
    i, j = marken.index(von), marken.index(bis)
    if um is None:
        if i != j: raise Fehlt('Umzählen mit Buchstaben')
        l[i][0] = neu + l[i][0][-1]; return 'gezählt'
    m = [p for p in l[i:j + 1] if not any(p is y for y in w.neu)]; w.noch_alt(m)
    for p in m: p[0] = plus(p[0].rstrip('.)'), um) + p[0][-1]
    w.bewegt = m; w.neu += m; return 'gezählt'


def ein_punkt(k):
    """Neuer Text für einen Punkt: Was nach seinen Unterpunkten steht, gehört noch zu ihm."""
    if len(k) != 1: raise Fehlt('neuer Punkt hat mehrere Absätze')
    n = k[0][2]
    if n and n[0][0] == 'l' and len(n) > 1:
        if len(n[0][1]) != 1: raise Fehlt('nach den Punkten steht noch Text')
        n[0][1][0][1].extend(n[1:]); del n[1:]; G.flicke(n[0][1][0][1])
    return n


def neu_gefasst(w, a, o, davor, q, bis=None):
    g = w.g
    if o.get('titel'): w.teil(o)['titel'] = re.sub(r'^§ ?\d+ ?[a-z]? ', '', q.text()); return 'Überschrift neu'
    if re.match(r'^§§? ?\d', q.zeilen[0].text) and 'abs' not in o:
        neu = w.paragrafen(q); vor = None
        # «§ 64 erhält folgende Fassung: „§ 6 4 …“»: Gesperrt gedruckt, würde daraus § 6.
        if o.get('par') and neu and neu[0]['schluessel'] != re.sub(r'\s', '', o['par']): raise Fehlt(f"genannt ist § {o['par']}, der neue Text beginnt mit § {neu[0]['schluessel']}")
        for n in neu:
            k = next((x for x in g.teile if x['schluessel'] == n['schluessel']), None)
            if k: k['titel'] = n['titel'] or k['titel']; k['inhalt'] = n['inhalt']; vor = k; w.ersetzt.append(k); continue
            if vor is None: raise Fehlt(f"§ {n['schluessel']} gibt es nicht")
            n['gliederung'] = list(vor['gliederung']); g.teile.insert(next(i for i, x in enumerate(g.teile) if x is vor) + 1, n); vor = n
        return f'{len(neu)} Paragrafen neu'
    k = w.knoten(q)
    if 'nr' in o or 'b' in o or 'bb' in o:
        neu = ein_punkt(k); l, p = w.liste(o); ende = bis or o.get('b_bis') or (o.get('nr_bis') if 'b' not in o else None)
        if neu and neu[0][0] == 'l':
            punkte = neu[0][1]; i = l.index(p); e = i
            if ende:
                e = next((n for n, x in enumerate(l) if x[0].rstrip('.)') == ende), None)
                if e is None: raise Fehlt(f'{ende} nicht da')
            if punkte[0][0].rstrip('.)') == p[0].rstrip('.)'): w.neu += punkte if len(punkte) > e - i + 1 or any(x is y for x in l[i:e + 1] for y in w.neu) else []; w.ersetzt += punkte; l[i:e + 1] = punkte
            elif i == e: p[1][:] = neu
            else: raise Fehlt('neue Punkte beginnen anders')
        else: p[1][:] = neu
        return 'Punkt neu'
    if 'satz' in o: setze_satz(w, o, k, int(o['satz']), int(o.get('satz_bis', o['satz']))); return 'Satz neu'
    t = w.teil(o)
    if 'abs' in o:
        da = [x[1] for x in t['inhalt']]
        if o['abs'] not in da: raise Fehlt(f"Absatz {o['abs']} nicht da: {da}")
        i = w.stelle(t['inhalt'], o['abs'], o); e = w.stelle(t['inhalt'], o['abs_bis'], o) if 'abs_bis' in o else i
        if k[0][1] == '': k[0][1] = o['abs']
        if k[0][1] != o['abs']: raise Fehlt(f'neuer Text beginnt mit Absatz {k[0][1]}')
        if any(x is y for x in t['inhalt'][i:e + 1] for y in w.neu): w.neu += k
        w.ersetzt += k; t['inhalt'][i:e + 1] = k; return 'Absatz neu'
    t['inhalt'] = k; return 'Paragraf neu'


def fuege_ein(w, o, t, was, nrn, q, stelle, davor, vorn, ans_ende):
    """«folgender Absatz 3 wird eingefügt», «folgende Nummer 4 wird angefügt» …; nrn: die Nummer, die die Anweisung nennt."""
    g = w.g
    if was[0] == '§' or was.startswith('Para'):
        neu = w.paragrafen(q); r = re.search(r'§ ?(\d+(?: ?[a-z](?![a-zäöüß]))?)', stelle or davor or '')
        if r: i = next((i for i, x in enumerate(g.teile) if x['schluessel'] == r[1].replace(' ', '')), None)
        elif ans_ende: i = max(i for i, x in enumerate(g.teile) if x['nr'].startswith('§'))
        else: i = max((i for i, x in enumerate(g.teile) if x['nr'].startswith('§') and wert(x['schluessel']) < wert(neu[0]['schluessel'])), default=None)
        if i is None: raise Fehlt(f'Stelle für § {neu[0]["schluessel"]}')
        vorbild = g.teile[i]; i += 0 if davor and not stelle else 1
        for n in neu:
            # Gibt es die Nummer schon, zählt meist erst die nächste Anweisung um («Der bisherige § 26 wird § 27»); bleibt sie doppelt, meldet es das Ende.
            n['gliederung'] = list(vorbild['gliederung'])
        w.neu += neu; g.teile[i:i] = neu; return f'§ {", ".join(n["schluessel"] for n in neu)} eingefügt'
    k = w.knoten(q); anhang = str(o.get('par', '')).startswith('anhang') and re.match(r'\d+\.\d', q.zeilen[0].text)
    if was.startswith('Abs') or anhang:
        t_ = w.teil(o); da = [x[1] for x in t_['inhalt']]; r = re.search((r'(?:Nr\.|Nummer)' if anhang else r'(?:Abs\.|Absatz)') + r' ?' + ZAHL, stelle or ''); r2 = re.search(r'(?:Abs\.|Absatz) ?' + ZAHL, davor or '')
        if any(x[1] == '' for x in k): raise Fehlt(f'neuer Absatz ohne Nummer: {q}')
        if r: i = da.index(r[1]) + 1 if r[1] in da else None
        elif r2: i = da.index(r2[1]) if r2[1] in da else None
        elif vorn: i = 0
        elif ans_ende and not anhang: i = len(da)
        else:
            v = [i for i, x in enumerate(t_['inhalt']) if any(x is y for y in w.neu) and re.fullmatch(r'(.*\.)?\d+', x[1]) and plus(x[1], 1) == k[0][1]]; i = v[-1] + 1 if v else max((i for i, x in enumerate(da) if x and wert(x) < wert(k[0][1])), default=-1) + 1
        if i is None: raise Fehlt(f'Stelle für den neuen Absatz: {da}')
        if da == [''] and k[0][1] == '2': raise Fehlt('der bisherige Text ist noch kein Absatz 1')
        t_['inhalt'][i:i] = k; w.neu += k; return f'Absatz {", ".join(x[1] for x in k)} eingefügt'
    if was.startswith(('Satz', 'Sätz', 'Halb')):
        if was in ('Satzteil', 'Halbsatz'): raise Fehlt(was + ' von Hand')
        if len(k) != 1: raise Fehlt('neuer Satz hat mehrere Absätze')
        r = re.search(r'(?:Satz|Sätzen?) ?(\d+)(?: (?:bis|und) (\d+))?', stelle or ''); r2 = re.search(r'(?:Satz|Sätzen?) ?(\d+)', davor or '')
        if stelle and not r and re.search(r'Nr\.|Nummer', stelle): raise Fehlt('nach einer Nummer von Hand')
        erste = re.match(r'⟨(\d+)⟩', next(texte(k))[1]); oo = {x: y for x, y in o.items() if not x.startswith('satz')} if r or r2 or not ('nr' in o) else o
        n = int(r[2] or r[1]) if r else int(r2[1]) - 1 if r2 else 0 if vorn else None if ans_ende else int(nrn) - 1 if nrn and nrn.isdigit() else int(erste[1]) - 1 if erste else -1
        if n == -1: raise Fehlt('Stelle für den neuen Satz')
        fuege_satz(w, oo, k[0][2], n); return 'Satz eingefügt'
    # Nummern und Buchstaben
    ebene = 'nr' if was[0] == 'N' else 'bb' if was[0] == 'D' else 'b'; oben = {x: y for x, y in o.items() if x in RANG[:RANG.index(ebene)]}
    r = re.search({'nr': r'(?:Nr\.|Nummer)', 'b': r'(?:Buchst\.|Buchstabe)', 'bb': r'(?:Doppelbuchst\.|Doppelbuchstabe)'}[ebene] + r' ?' + ZAHL + r'(?![a-zäöüß])', stelle or ''); r2 = re.search({'nr': r'(?:Nr\.|Nummer)', 'b': r'(?:Buchst\.|Buchstabe)', 'bb': r'(?:Doppelbuchst\.|Doppelbuchstabe)'}[ebene] + r' ?' + ZAHL, davor or '')
    if 'nr' in oben or 'b' in oben: l = [x[1] for x in w.liste(oben)[1][1] if x[0] == 'l']
    elif 'satz' in oben: l = w.listen_im_satz(oben)
    else: l = [x[1] for x in w.absatz(oben)[2] if x[0] == 'l']
    neu = ein_punkt(k)
    if not neu or neu[0][0] != 'l': raise Fehlt(f'neuer Punkt ist keine Aufzählung: {q}')
    punkte = neu[0][1]; erste = punkte[0][0].rstrip('.)')
    if len(l) != 1 and (r or r2): l = [x for x in l if any(p[0].rstrip('.)') == (r or r2)[1] for p in x)]
    if len(l) > 1 and re.match(r'\d+$', erste): l = [x for x in l if x[-1][0].rstrip('.)') == str(int(erste) - 1)] or l
    if len(l) != 1: raise Fehlt(f'{len(l)} Aufzählungen am Ort {oben}')
    l = l[0]; marken = [p[0].rstrip('.)') for p in l]
    if r: i = marken.index(r[1]) + 1 if r[1] in marken else None
    elif r2: i = marken.index(r2[1]) if r2[1] in marken else None
    elif vorn: i = 0
    elif ans_ende: i = len(l)
    else:
        v = [n for n, p in enumerate(l) if any(p is y for y in w.neu) and re.fullmatch(r'\d+|[a-y]', p[0].rstrip('.)')) and plus(p[0].rstrip('.)'), 1) == erste]; i = v[-1] + 1 if v else max((n for n, x in enumerate(marken) if wert(x) < wert(erste)), default=-1) + 1
    if i is None: raise Fehlt(f'Stelle für den neuen Punkt: {marken}')
    l[i:i] = punkte; w.neu += punkte; return f'Punkt {erste} eingefügt'


REIHE = re.compile(ART + ' ?' + ZAHL + r'(?![a-zäöüß])((?:, ' + ZAHL + r'(?![a-zäöüß]))*(?: (und|bis|sowie) ' + ZAHL + r'(?![a-zäöüß]))?)')


def abschnitte_ein(w, nach, vor, q):
    """«Nach § 39 werden die folgenden Abschnitte eingefügt: „Abschnitt 5 Hochhäuser § 40 …“»: die neuen Paragrafen unter ihrer eigenen Überschrift."""
    i = next((n for n, z in enumerate(q.zeilen) if re.match(r'^§ ?\d', z.text)), None)
    if not i or not G.GLIED.match(q.zeilen[0].text): raise Fehlt('neue Abschnitte ohne Überschrift oder ohne §')
    z = Zitat(); z.zeilen = q.zeilen[i:]; neu = w.paragrafen(z); g = w.g; n = next((n for n, x in enumerate(g.teile) if x['schluessel'] == nach), None)
    if n is None: raise Fehlt(f'§ {nach} nicht da')
    pfad = G.stufen(list(g.teile[n]['gliederung']), [P.verbinde([y.text for y in q.zeilen[:i]])])
    for x in neu: pfad = G.stufen(list(pfad), x['gliederung']) if x['gliederung'] else pfad; x['gliederung'] = list(pfad)
    w.neu += neu; n += 0 if vor else 1; g.teile[n:n] = neu; return f"{q.zeilen[0].text}: § {', '.join(x['schluessel'] for x in neu)} eingefügt"


def hebe_auf(w, o, text=''):
    """Streicht, was die Anweisung nennt: eins, zwei («und»), mehrere («1, 3 und 5») oder eine Reihe («bis»)."""
    g = w.g; m = list(REIHE.finditer(text))
    if m:
        m = m[-1]; stufe = STUFE_VON[next(k for k in sorted(STUFE_VON, key=len, reverse=True) if m[1].startswith(k))]; zahlen = [m[2]] + re.findall(r'(?:, | und | sowie )' + ZAHL + r'(?![a-zäöüß])', m[3])
        if m[5] == 'bis' and stufe == 'par':
            i = next((i for i, x in enumerate(g.teile) if x['schluessel'] == m[2]), None); e = next((i for i, x in enumerate(g.teile) if x['schluessel'] == m[6]), None)
            if i is None or e is None or e <= i: raise Fehlt(f'§§ {m[2]} bis {m[6]} nicht da')
            zahl = e - i + 1; del g.teile[i:e + 1]; return f'§§ {m[2]} bis {m[6]} aufgehoben ({zahl})'
        if m[5] != 'bis' and len(zahlen) > 1:
            if stufe not in o or o[stufe] != zahlen[0]: raise Fehlt(f'{m[0]} passt nicht zu {o}')
            unten = {k: v for k, v in o.items() if k != stufe + '_bis'}
            for z in reversed(zahlen): hebe_auf(w, {**unten, stufe: z})
            return f"{', '.join(zahlen)} gestrichen"
    if o.get('titel'): raise Fehlt('Überschrift streichen von Hand')
    if 'nr' in o or 'b' in o or 'bb' in o:
        l, p = w.liste(o); i = l.index(p); ende = o.get('b_bis') or (o.get('nr_bis') if 'b' not in o else None); e = next((n for n, x in enumerate(l) if x[0].rstrip('.)') == ende), None) if ende else i
        if e is None: raise Fehlt(f'{ende} nicht da')
        del l[i:e + 1]; return 'Punkt gestrichen'
    if 'satz' in o: setze_satz(w, o, None, int(o['satz']), int(o.get('satz_bis', o['satz']))); return 'Satz gestrichen'
    if 'abs' in o:
        t = w.teil(o); da = [x[1] for x in t['inhalt']]
        if o['abs'] not in da or o.get('abs_bis', o['abs']) not in da: raise Fehlt(f"Absatz {o['abs']} nicht da: {da}")
        i = w.stelle(t['inhalt'], o['abs'], o); del t['inhalt'][i:w.stelle(t['inhalt'], o.get('abs_bis', o['abs']), o) + 1]; return 'Absatz gestrichen'
    g.teile.remove(w.teil(o)); return f"§ {o['par']} aufgehoben"


def teil_weg(w, name):
    """«Der Dritte Teil wird aufgehoben»: alle Paragrafen, die unter dieser Überschrift stehen."""
    weg = [x for x in w.g.teile if any(y == name or y.startswith(name + ' ') for y in x['gliederung'])]
    if not weg: raise Fehlt(f'{name} nicht da')
    w.g.teile[:] = [x for x in w.g.teile if x not in weg]; return f"{name} aufgehoben ({', '.join(x['nr'] for x in weg)})"


def gliederung_neu(w, t, text):
    """«Die Überschrift des Zweiten Abschnitts des Fünften Teils erhält folgende Fassung»"""
    grad = r'((?:Erst|Zweit|Dritt|Viert|Fünft|Sechst|Siebt|Siebent|Acht|Neunt|Zehnt|Elft|Zwölft)e)[nrs] (Teil|Abschnitt|Unterabschnitt)e?s?'; m = re.findall(grad, t); zahl = re.search(r'Überschrift (?:zu|des|der|von) (Teil|Abschnitt|Unterabschnitt)s? ([IVX]+|\d+)\b', t)
    if not m and not zahl: return None
    soll = [a + 'r ' + b for a, b in m] or [f'{zahl[1]} {zahl[2]}']; n = 0
    text = re.sub('^' + re.escape(soll[0]) + r'\s+', '', text); selbst = re.match(r'([A-ZÄÖÜ]+)ER (TEIL|ABSCHNITT)\s+', text)  # «Die Überschrift des Vierten Teils wird wie folgt gefasst: „DRITTER TEIL Prüfung, Mängel“»
    name = f'{selbst[1].capitalize()}er {selbst[2].capitalize()}' if selbst else soll[0]; text = text[selbst.end():] if selbst else text
    for x in w.g.teile:
        i = next((i for i, y in enumerate(x['gliederung']) if y.startswith(soll[0] + ' ') or y == soll[0]), None)
        if i is not None and all(any(y.startswith(z + ' ') for y in x['gliederung']) for z in soll[1:]): x['gliederung'] = [y if j != i else name + ' ' + text for j, y in enumerate(x['gliederung'])]; n += 1
    return f'Gliederung neu ({n} Paragrafen)' if n else None


def in_der_gliederung(w, t, z):
    """«In der Überschrift zum Teil 2 wird hinter … eingefügt»"""
    m = re.search(r'Überschrift (?:zum|zu|des|der|von) ((?:Teil|Abschnitt|Unterabschnitt|Kapitel) (?:\d+|[IVX]+))\b', t)
    if not m: return None
    alt = {y for x in w.g.teile for y in x['gliederung'] if y.startswith(m[1] + ' ')}
    if len(alt) != 1: raise Fehlt(f'{m[1]} gibt es {len(alt)}-mal')
    alt = alt.pop(); k = ['p', alt]
    class Ort(Werk):
        def __init__(self): self.neu = []; self.bewegt = []; self.ersetzt = []
        def stuecke(self, o): return [(k, 0, None)]
    woerter(Ort(), {'titel': True}, re.sub(r'Überschrift \S+ \S+ \S+', 'Überschrift', t, count=1), z)
    for x in w.g.teile: x['gliederung'] = [k[1] if y == alt else y for y in x['gliederung']]
    return 'Überschrift ' + m[1]


def halbsatz_weg(w, o, n):
    """Streicht den n-ten Halbsatz (zwischen Strichpunkten) des genannten Satzes; der Punkt am Ende bleibt."""
    s = w.stuecke(o)
    if len(s) != 1: raise Fehlt('Halbsatz in einer Aufzählung')
    x, a, e = s[0]; t = x[1]; e = len(t) if e is None else e; satz = t[a:e]; luft = satz[len(satz.rstrip()):]; l = satz.strip().rstrip('.').split('; ')
    if len(l) < 2 or n > len(l): raise Fehlt(f'Satz hat {len(l)} Halbsätze: ' + satz[:200])
    del l[n - 1]; neu = '; '.join(l); x[1] = t[:a] + satz[:len(satz) - len(satz.lstrip())] + (neu[:1].upper() + neu[1:] if n == 1 else neu) + '.' + luft + t[e:]; return 'Halbsatz gestrichen'


# «Der bisherige Absatz 8 wird Absatz 9 und wird wie folgt geändert»
UND_WIRD = re.compile(r'^((?:(?:Der|Die|Das) )?(?:bisherigen? )?(?:Absatz|§|Nummer|Satz|Buchstabe) ?\w+ wird (?:zu |zum )?(?:Absatz|§|Nummer|Satz|Buchstabe) ?\w+) und wird wie folgt (geändert|gefasst)')


def fuehre_aus(w, a, o, text):
    """Eine Anweisung ohne Unterpunkte. Gibt zurück, was geschah, oder wirft Fehlt."""
    z = [q.text() for q in a.zitate]; t = re.sub(r' ([.,;:])', r'\1', re.sub(r'[\s‘’\'“”]+$', '', re.sub(r'\s+', ' ', text))).strip(); t = UND_WIRD.sub(r'\1 und wie folgt \2', t); t = re.sub(r'((?:§|Abs\.|Absatz(?:es)?|Nummer|Nr\.) ?\d+) ([a-z])(?![a-zäöüß])', r'\1\2', t)
    if re.match(r'^(?:Die |Der |In )?(?:bisherigen? )?(?:der )?Fußnoten? ?\d', t): raise Fehlt('eine Fußnote: von Hand')  # sonst träfe «erhält folgende Fassung» den Absatz darüber
    # «Der bisherige § 60 wird zu Absatz 1.» «In Absatz 5 wird Satz 2 wie folgt gefasst: …» (Schleswig-Holstein, 2024)
    t = re.sub(r'^Der bisherige § ?\d+[a-z]? wird (?:zu )?(?:der )?Absatz 1\.?$', 'Der bisherige Wortlaut wird Absatz 1.', t); t = re.sub(r'^In (.{4,60}?) (?:wird|werden) ((?:Satz|Sätze|Nummern?|Buchstaben?) ' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')?) (wie folgt (?:neu )?gefasst)', lambda m: f'{m[1]} {m[2]} wird {m[5]}', t)
    # «§ 3 Absatz 3 wird wie folgt geändert: Die Angabe «…» wird ersetzt durch die Angabe «…»» (Baden-Württemberg, 2025)
    m = re.match(r'^(?:In )?(§ .*?) (?:wird|werden) wie folgt geändert: ?((?:Die|Das) .*(?:wird|werden) ersetzt durch .*)$', t)
    if m:
        x = re.sub(r'(⟦\d+⟧) (?:wird|werden) ersetzt durch', r'\1 durch', m[2]).rstrip('. '); t = f"In {m[1]} werden {x[0].lower() + x[1:]} ersetzt."
    # «… wird die Nummernbezeichnung «1)» durch «1.» ersetzt»: Die Zeichen der Aufzählung setzt das Lesen selbst.
    if 'Nummernbezeichnung' in t:
        t = re.sub(r'(?:(?:wird|werden) |, |und )?die Nummernbezeichnung(?:en)? ⟦\d+⟧ durch die Nummernbezeichnung(?:en)? ⟦\d+⟧(?: ersetzt)?', '', t); t = re.sub(r'\s+', ' ', t).strip()
        if '⟦' not in t: return 'nur Nummernzeichen'
        t = re.sub(r'^(In \S+ \S+) und (die (?:Wörter|Angaben?)|das Wort) (⟦\d+⟧) (?:wird|werden) durch', r'\1 werden \2 \3 durch', t); t = re.sub(r'^(In \S+ \S+) und (nach (?:dem Wort|den Wörtern|der Angabe) ⟦\d+⟧) (?:wird|werden) ', r'\1 werden \2 ', t)
    # «Nach § 27 wird folgende Überschrift eingefügt: «Achter Abschnitt …»»
    m = re.match(r'^Nach § ?(\d+[a-z]?) (?:wird|werden) (?:die )?folgende Überschrift eingefügt\s*:? ?⟦(\d+)⟧\.?$', t)
    if m:
        i = next(i for i, x in enumerate(w.g.teile) if x is w.teil({'par': m[1], 'neu': True} if sum(x['schluessel'] == m[1] for x in w.g.teile) > 1 else {'par': m[1]})); war = w.g.teile[i + 1]['gliederung']
        for x in w.g.teile[i + 1:]:
            if x['gliederung'] == war: x['gliederung'] = war[:-1] + [z[int(m[2])]]
        return 'neuer Abschnitt ab ' + w.g.teile[i + 1]['nr']
    # Umzählen, auch mit einer Änderung im selben Satz
    m = re.match(r'^(?:(?:Der|Die|Das) )?(?:bisherigen? )?' + ART + ' ?' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')? (?:wird|werden) (?:zu |zum |zu den |die |der |das )?(?:neue[nr]? )?' + ART + ' ?' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')?(?: und (wie folgt geändert:?|wie folgt gefasst:?|darin|(?:erhält|erhalten) folgende Fassung:?)(.*))?\.?$', t)
    if m:
        r = zaehle_um(w, o, m[1], m[2], m[3] or m[2], m[5])
        if not m[7]: return r
        n = dict(w.norm(ort(m[4] + ' ' + m[5], o)), neu=True)
        return r + ', ' + (neu_gefasst(w, a, n, '', a.zitate[0]) if 'Fassung' in m[7] or 'gefasst' in m[7] else fuehre_aus(w, a, ort(re.split('⟦', m[8])[0], n), m[8].strip()))
    # «Der bisherige Absatz 3 wird Absatz 4 und Satz 2 wird wie folgt gefasst:» sind zwei Anweisungen in einem Satz.
    m = re.match(r'^(?:Der|Die|Das) (?:bisherigen? )?' + ART + ' ?' + ZAHL + r' wird (?:zu |zum |der |die |das )?(?:neuen? )?' + ART + ' ?' + ZAHL + r'(?:,| und) ((?:[Ii]n (?:de[mnr] )?|(?:[Nn]ach|[Vv]or|[Hh]inter) (?:de[mnr] )?|[Dd]ie |[Dd]as |[Dd]er |[Dd]em |[Ee]s )?(?:Satz|Sätze|Nummer|Buchstabe|Halbsatz|Wort|Wörter|Angabe|Punkt|Strichpunkt|Komma|Semikolon|folgende[rs]?)\b.*)$', t)
    if m:
        r = zaehle_um(w, o, m[1], m[2], m[2], m[4]); n = dict(w.norm(ort(m[3] + ' ' + m[4], o)), neu=True); rest = m[5][:1].upper() + m[5][1:]
        return r + ', ' + fuehre_aus(w, a, dict(ort(re.split('⟦', rest)[0], n), neu=True), rest)
    if re.match(r'^(?:Der|Die|Das) bisherigen? ' + ART + ' ?' + ZAHL + r' wird (?:zu |zum |der |die |das )?(?:neue[nr]? )?' + ART + ' ?' + ZAHL + r'(?![a-z\d])(?! (?:aufgehoben|gestrichen))', t): raise Fehlt('umzählen und noch etwas')
    m = re.match(r'^(?:In Absatz \w+ wird der|Der|Das) (?:bisherige )?(?:Wortlaut|Text|einzige Absatz)(?: des § \d+[a-z]?)? (?:wird )?(?:zu |zum |einziger )?(Absatz|Satz) 1(?: und (?:wie folgt geändert:?|(erhält folgende Fassung):?)(.*))?\.?$', t)
    if m:
        if m[1] == 'Satz':
            k = w.absatz({x: y for x, y in o.items() if x != 'satz'})[2]; x = next(texte(k))
            # Nur, wo das Blatt die Sätze zählt; Rheinland-Pfalz zählt sie nicht.
            if not x[1].startswith('⟨') and any('⟨2⟩' in y[1] for p_ in w.g.teile for q_ in p_['inhalt'] for y in texte(q_[2])): x[1] = '⟨1⟩' + x[1]
            n = dict(o, satz='1')
        else:
            t_ = w.teil(o)
            if len(t_['inhalt']) != 1 or t_['inhalt'][0][1]: raise Fehlt('Wortlaut hat schon Absätze')
            t_['inhalt'][0][1] = '1'; n = dict(o, abs='1')
        if m[2]: return m[1] + ' 1, ' + neu_gefasst(w, a, n, '', a.zitate[0])
        return m[1] + ' 1' + (', ' + fuehre_aus(w, a, ort(re.split('⟦', m[3])[0], n), m[3].strip()) if m[3] and m[3].strip() else '')
    if re.match(r'^(?:In Absatz 1 wird )?(?:Die|die) Absatzbezeichnung ⟦0⟧ (?:wird )?(?:gestrichen|entfällt)', t): w.absatz(dict(o, abs='1'))[1] = ''; return 'Absatzzeichen gestrichen'
    # Neufassung
    m = re.match(r'^(.*?) ?' + FASSUNG + r'\s*:? ?' + Q + r'\.?$', t) or re.match(r'^(.*?)(?:wird|werden) (?:der|die|das) (?:bisherigen? )?' + ART + ' ?' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')? durch (?:den |die |das )?folgenden?(?: neuen?)? ' + ART + r'(?: ' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')?)? ersetzt\s*:? ?' + Q + r'\.?$', t)
    if m:
        q = a.zitate[int(m[m.lastindex])]
        if re.search(r'Überschrift (?:de[sr] .*(?:Teils|Abschnitts)|zum \w+ (?:Teil|Abschnitt)\b|zu (?:Teil|Abschnitt) (?:[IVX]+|\d+)\b)', t):
            r = gliederung_neu(w, t, q.text())
            if r: return r
        return neu_gefasst(w, a, o, m[1], q)
    # Einfügen und Anfügen ganzer Teile
    m = re.search(r'(?:^|(?:der |die |das )?)[Ff]olgende[rsnm]?(?: neue[rsnm]?)? (Absatz|Absätze|Satz|Sätze|Satzteil|Halbsatz|Nummern?|Buchstaben?|Doppelbuchstaben?|§§?|Paragraf(?:en)?)(?!\w)(?: ' + ZAHL + r'(?![a-zäöüß]))?.*?(angefügt|eingefügt|vorangestellt)\s*:? ?' + Q + r'\.?$', t) or re.search(r'(?:wird|werden) (?:als )?(?:der |die |das )?(?:neuer? |neue[nrs]? )?(Absatz|Absätze|Satz|Sätze|Nummern?|Buchstaben?|§§?)(?: ' + ZAHL + r'(?![a-zäöüß]))?.*?(angefügt|eingefügt)\s*:? ?' + Q + r'\.?$', t)
    if m:
        vor = t[:m.start()]; nachher = re.search(r'(?:^|\b)(?:[Nn]ach|[Hh]inter)(?:dem)? (.*?)(?: wird| werden|$)', vor); davor = re.search(r'(?:^|\b)[Vv]or (.*?)(?: wird| werden|$)', vor)
        return fuege_ein(w, o, t, m[1], m[2], a.zitate[int(m[4])], nachher[1] if nachher else None, davor[1] if davor else None, m[3] == 'vorangestellt', m[3] == 'angefügt')
    # «Halbsatz 2 wird gestrichen»: vom Strichpunkt an. Was sonst mit einem Halbsatz geschieht und kein Zitat hat, bleibt offen.
    m = re.match(r'^(?:In (.*?) (?:wird|werden) )?(?:[Dd]er )?(?:(?:Halbsatz|Halbs\.) ?(\d)|(ersten?|zweiten?|dritten?) Halbsatz)(?: (?:wird|werden))? (?:gestrichen|aufgehoben|entfällt)\.?$', re.sub(r'^(.*?\bSatz \d+)(?: Halbsatz (\d)) (?:wird|werden) (gestrichen|aufgehoben)\.?$', r'In \1 wird Halbsatz \2 \3.', t))
    if m and not a.zitate: return halbsatz_weg(w, o, int(m[2] or {'e': 1, 'z': 2, 'd': 3}[m[3][0]]))
    if re.search(r'Halbs(?:atz|\.)', t) and not a.zitate: raise Fehlt('Halbsatz ohne Zitat')
    # Aufheben; auch «In § 64a Absatz 1 werden die Sätze 2 und 3 gestrichen»
    m = re.match(r'^(Nach|Vor) § ?(\d+[a-z]?) (?:wird|werden) (?:der |die )?folgende[rn]? (?:neue[rn]? )?(?:\w+ )?(?:Teile?|Abschnitte?|Unterabschnitte?) eingefügt\s*:? ?' + Q + r'\.?$', t)
    if m: return abschnitte_ein(w, m[2], m[1] == 'Vor', a.zitate[int(m[3])])
    m = re.match(r'^Der (\w+)e (Teil|Abschnitt|Unterabschnitt) wird (?:aufgehoben|gestrichen)\.?$', t)
    if m: return teil_weg(w, f'{m[1]}er {m[2]}')
    if not a.zitate and re.search(r'(?:wird|werden|sind|entfällt|entfallen)\b.*(?:aufgehoben|gestrichen)\.?$|(?:entfällt|entfallen)\.?$', t) and not re.search(r'Komma|Punkt|Semikolon', t): return hebe_auf(w, dict(o, alt=True) if re.match(r'^(?:Der|Die|Das) bisherigen?\b', t) else o, t)
    if 'par' not in o:
        r = in_der_gliederung(w, t, z)
        if r: return r
    if mit_liste(w, o, t, a): return 'mit Aufzählung eingefügt'
    return woerter(w, o, t, z)


def mit_liste(w, o, t, a):
    """«Am Ende der Nummer 2.3 werden nach dem Wort … die Worte „sowie a) … b) … angebracht werden“ eingefügt»: Das Neue bringt eine Aufzählung mit."""
    m = re.search(r'\b[Nn]ach ' + WORT + ' ' + Q + r'(?: (?:wird|werden))? ' + WORT + ' ' + Q + r' eingefügt', t)
    if not m or not any(MARKE.match(x.text) for x in a.zitate[int(m[2])].zeilen[1:]): return False
    alt, q = a.zitate[int(m[1])].text(), a.zitate[int(m[2])]; x, a0, e = w.stuecke(o)[-1]; f = re.search(re.escape(alt) + r'([.,;]?)$', x[1])
    if not f: raise Fehlt(f'nach «{alt}» steht noch Text')
    k = w.absatz(o)[2] if 'nr' not in o and 'b' not in o else w.liste(o)[1][1]
    if k[-1] is not x: raise Fehlt('Aufzählung nicht am Ende')
    n = w.knoten(q)[0][2]; x[1] = x[1][:len(x[1]) - len(f[1])] + (' ' + n[0][1] if n[0][0] == 'p' else ''); k += n[1:] if n[0][0] == 'p' else n
    letzter = list(texte(k))[-1]; letzter[1] += f[1]; return True


def woerter(w, o, t, z):
    """Wörter ersetzen, einfügen, streichen: auch mehrere Schritte in einem Satz."""
    alle = bool(re.search(r'\bjeweils\b|an allen Stellen|überall', t)); geschah = []; rest = t; am_ende = bool(re.search(r'\b[Aa]m Ende\b|am Satzende', t))
    zeichen = {'Punkt': '.', 'Komma': ',', 'Semikolon': ';', 'Strichpunkt': ';'}
    def weg(m, n): return m.replace(n[0], ' ⟨⟩ ', 1)
    # «der Punkt am Ende durch ein Komma (und das Wort …) ersetzt»
    while True:
        m = re.search(r'(?:[Dd]er (?:abschließende |abschliessende )?(Punkt|Strichpunkt)|das (Komma|Semikolon)|der Schluss(punkt))(?: am (?:Ende|Satzende))?(?: der Nummer \w+| des Satzes(?: \d)?)?(?: wird)? durch (?:(?:ein|einen) (Komma|Punkt|Semikolon|Strichpunkt)(?: und ' + WORT + ' ' + Q + r')?|' + WORT + ' ' + Q + r')', rest)
        if not m: break
        alt = zeichen[(m[1] or m[2] or 'Punkt').capitalize()]; neu = zeichen[m[4]] + (' ' + z[int(m[5])] if m[5] else '') if m[4] else z[int(m[6])]; w.zeichen(o, alt, neu); geschah.append('Zeichen'); rest = weg(rest, m)
    # «das Wort … am Ende durch ein Komma ersetzt»
    while True:
        m = re.search(Q + r'(?: am (?:Ende|Satzende))?(?: (?:wird|werden))? durch (?:ein|einen) (Komma|Punkt|Semikolon|Strichpunkt)(?: und ' + WORT + ' ' + Q + r')?(?! und ' + WORT + r')', rest)
        if not m: break
        w.am_schluss(o, z[int(m[1])], zeichen[m[2]] + (' ' + z[int(m[3])] if m[3] else '')); geschah.append('Zeichen'); rest = weg(rest, m)
    while True:
        m = re.search(r'nach ' + WORT + ' ' + Q + r'(?: (?:wird|werden))? das (Komma|Semikolon)(?: und ' + WORT + ' ' + Q + r')? durch ' + WORT + ' ' + Q + ' ersetzt', rest)
        if not m: break
        alt = z[int(m[1])]; w.tausche(o, alt + zeichen[m[2]] + (' ' + z[int(m[3])] if m[3] else ''), alt + ' ' + z[int(m[4])], alle); geschah.append('ersetzt'); rest = weg(rest, m)
    # «das Wort „eine“ vor dem Wort „Rechtsverordnung“ gestrichen»
    while True:
        m = re.search(WORT + ' ' + Q + r' (vor|nach|hinter) ' + WORT + ' ' + Q + ' gestrichen', rest)
        if not m: break
        a, b = z[int(m[1])], z[int(m[3])]; w.tausche(o, a + ' ' + b if m[2] == 'vor' else b + ' ' + a, b, alle); geschah.append('gestrichen'); rest = weg(rest, m)
    durch = Q + r'(?: am (?:Ende|Satzende))?(?: in Satz \d+)?(?: (?:wird|werden))?(?: jeweils)? durch (?:jeweils )?(?:(ein Komma und |ein Semikolon und )?' + WORT + r'|das Satzzeichen)? ?' + Q
    while True:
        m = re.search(durch, rest)
        if not m: break
        w.tausche(o, z[int(m[1])], (', ' if m[2] and 'Komma' in m[2] else '; ' if m[2] else '') + z[int(m[3])], alle, ende=am_ende); geschah.append('ersetzt'); rest = weg(rest, m)
    while True:  # «nach den Worten „im Außenbereich“ die Angabe „(§ 19 …)“ gestrichen»: Das Erste sagt nur, wo das Zweite steht.
        m = re.search(r'\b[Nn]ach ' + WORT + ' ' + Q + r'(?: (?:wird|werden))?(?: jeweils)? ' + WORT + ' ' + Q + r' (?:gestrichen|aufgehoben)', rest)
        if not m: break
        w.tausche(o, z[int(m[1])] + ' ' + z[int(m[2])], z[int(m[1])], alle); geschah.append('gestrichen'); rest = weg(rest, m)
    dazu = r'\b([Nn]ach|[Hh]inter|[Vv]or) ' + WORT + ' ' + Q + r'(?: (?:wird|werden))?(?: jeweils)? ((?:ein Komma und |ein Semikolon und |ein Komma sowie )?)(?:' + WORT + r'|folgende Wörter|folgende Worte)? ?' + Q + r'( und ein Komma)?'
    while True:
        m = re.search(dazu, rest)
        if not m: break
        neu = (', ' if 'Komma' in m[3] else '; ' if 'Semikolon' in m[3] else '') + z[int(m[4])] + (',' if m[5] else ''); w.tausche(o, z[int(m[2])], neu, alle, 'vor' if m[1].lower() == 'vor' else 'nach', ende=am_ende); geschah.append('eingefügt'); rest = weg(rest, m)
    while True:  # «nach dem Wort … wird ein Komma eingefügt»
        m = re.search(r'\b([Nn]ach|[Hh]inter) ' + WORT + ' ' + Q + r'(?: (?:wird|werden))?(?: jeweils)? (?:ein|einen) (Komma|Punkt|Semikolon) eingefügt', rest)
        if not m: break
        w.tausche(o, z[int(m[2])], zeichen[m[3]], alle, 'nach'); geschah.append('Zeichen'); rest = weg(rest, m)
    while True:
        m = re.search(r'nach ' + WORT + ' ' + Q + r'(?: (?:wird|werden))? das (Komma|Semikolon)(?: und ' + WORT + ' ' + Q + r')? gestrichen', rest)
        if not m: break
        alt = z[int(m[1])]; w.tausche(o, alt + zeichen[m[2]] + (' ' + z[int(m[3])] if m[3] else ''), alt, alle); geschah.append('gestrichen'); rest = weg(rest, m)
    while True:
        m = re.search(r'(?:' + WORT + ' )' + Q + r'((?:(?:,| und| sowie|, und) (?:' + WORT + r' )?' + Q + r')*)(?: am (?:Ende|Satzende))?(?: (?:wird|werden))?(?: jeweils)?(?: ersatzlos)? (?:gestrichen|aufgehoben)', rest)
        if not m: break
        for i in re.findall(Q, m[0]): w.tausche(o, z[int(i)], '', alle, ende=am_ende); geschah.append('gestrichen')
        rest = weg(rest, m)
    m = re.search(r'((?:ein Komma und |ein Semikolon und )?)(?:' + WORT + r'|[Ff]olgende (?:Textstelle|Wörter|Worte)|[Ff]olgender (?:Text|Halbsatz))(?: angefügt)?:? ' + Q + r'(?: angefügt|$|\s*\.?$)', rest) if re.search('angefügt', rest) else None
    if m: w.haenge_an(o, (', ' if 'Komma' in m[1] else '; ' if 'Semikolon' in m[1] else ' ') + z[int(m[2])]); geschah.append('angefügt'); rest = weg(rest, m)
    if re.search(Q, rest) or not geschah or re.search(r'(?:gestrichen|ersetzt|eingefügt|angefügt).*(?:Komma|Punkt|Semikolon).*(?:gestrichen|ersetzt|eingefügt|angefügt)', rest.split('⟨⟩')[-1]): raise Fehlt('nicht verstanden')
    return ', '.join(geschah)


def nummeriert(k): return any('⟨' in x[1] for x in texte(k))


def zaehle_saetze(k):
    """Trägt der Absatz amtliche Satznummern, zählen sie nach einer Änderung neu durch."""
    n = 0
    for x in texte(k):
        def f(m):
            nonlocal n
            n += 1; return f'⟨{n}⟩'
        x[1] = re.sub(r'⟨\d+⟩', f, x[1])


def setze_satz(w, o, neu, von, bis):
    """Sätze von–bis durch neuen Text ersetzen oder streichen."""
    a = w.absatz(o); k = a[2]; s = saetze(k)
    if bis > len(s): raise Fehlt(f'Satz {bis} gibt es nicht ({len(s)} Sätze)')
    mit = nummeriert(k); stuecke = [y for n in range(von - 1, bis) for y in s[n]]; erste, anfang, _ = stuecke[0]
    neue = copy.deepcopy(neu[0][2]) if neu else []
    if neu and len(neu) != 1: raise Fehlt('neuer Satz hat mehrere Absätze')
    if not any(erste is y for y in k): raise Fehlt('Satz beginnt in einer Aufzählung')
    vorher = erste[1][:anfang].rstrip(); letzte, _, ende = stuecke[-1]; nachher = letzte[1][ende:].lstrip() if any(letzte is y for y in k) else ''
    i = next(i for i, y in enumerate(k) if y is erste); j = max(i, *[n for n, y in enumerate(k) if any(q[0] is y or y[0] == 'l' and any(q[0] is v for p in y[1] for v in texte(p[1])) for q in stuecke)])
    mitte = []
    if vorher: mitte.append(['p', vorher])
    for y in neue:
        if y[0] == 'p' and mitte and mitte[-1][0] == 'p' and y is neue[0]: mitte[-1][1] += ' ' + y[1]
        else: mitte.append(y)
    if nachher:
        if mitte and mitte[-1][0] == 'p': mitte[-1][1] += ' ' + nachher
        else: mitte.append(['p', nachher])
    k[i:j + 1] = mitte
    if mit: zaehle_saetze(k)


def fuege_satz(w, o, neu, nach):
    """Nach Satz n einen neuen Satz einfügen; nach=None am Ende, 0 am Anfang."""
    if 'nr' in o or 'b' in o: k = w.liste(o)[1][1]
    else: k = w.absatz(o)[2]
    neu = copy.deepcopy(neu); mit = nummeriert(k)
    if nach is None:
        if k and k[-1][0] == 'p' and neu[0][0] == 'p': k[-1][1] += ' ' + neu[0][1]; k += neu[1:]
        else: k += neu
    elif nach == 0:
        if k and k[0][0] == 'p' and neu[-1][0] == 'p': k[0][1] = neu[-1][1] + ' ' + k[0][1]; k[0:0] = neu[:-1]
        else: k[0:0] = neu
    else:
        s = saetze(k)
        if nach > len(s): raise Fehlt(f'Satz {nach} gibt es nicht ({len(s)} Sätze)')
        x, _, e = s[nach - 1][-1]; i = next((i for i, y in enumerate(k) if y is x or y[0] == 'l' and any(v is x for p in y[1] for v in texte(p[1]))), None)
        if i is None: raise Fehlt('Satzende nicht gefunden')
        if k[i][0] == 'l': k[i + 1:i + 1] = neu
        else:
            vor, hinter = x[1][:e].rstrip(), x[1][e:].lstrip(); r = [['p', vor]]
            for y in neu:
                if y[0] == 'p' and r[-1][0] == 'p' and y is neu[0]: r[-1][1] += ' ' + y[1]
                else: r.append(y)
            if hinter:
                if r[-1][0] == 'p': r[-1][1] += ' ' + hinter
                else: r.append(['p', hinter])
            k[i:i + 1] = r
    if mit: zaehle_saetze(k)


def raeume_auf(k):
    """Ein Komma, das allein in einer Zeile steht, gehört an den Text davor."""
    for i in range(len(k) - 1, -1, -1):
        x = k[i]
        if x[0] == 'a': raeume_auf(x[2])
        elif x[0] == 'l':
            for p in x[1]: raeume_auf(p[1])
        elif x[0] == 'p' and i and re.fullmatch(r'\s*[.,;]\s*', x[1]):
            v = [y for y in texte(k[:i])]
            if v: v[-1][1] = re.sub(r'[.,;]$', '', v[-1][1].rstrip()) + x[1].strip(); del k[i]


def doppelte(g):
    """Paragrafen und Absätze, die es am Ende zweimal gibt: Dort hat eine Anweisung zu wenig ersetzt."""
    return [x['nr'] for i, x in enumerate(g.teile) if any(y['schluessel'] == x['schluessel'] for y in g.teile[:i])] + [f"{x['nr']} Abs. {n}" for x in g.teile for n, m in Counter(a[1] for a in x['inhalt'] if a[0] == 'a' and a[1]).items() if m > 1]


def arbeite_ein(g, baum, dok, hand=None, ohne=(), einstieg=None, pruefe=True, orte=None, geprueft=()):
    """Alle Anweisungen der Reihe nach. hand: {Nummer: Funktion(g)} für das, was das Programm nicht kann; ohne: Nummern, die nicht gelten (noch nicht in Kraft)."""
    w = Werk(g, dok); hand = hand or {}; protokoll = []; benutzt = set(); zweifach = []
    def gehe(a, o, ueber=''):  # ueber: der Satz darüber («Es werden folgende Worte ersetzt:»), wenn der Unterpunkt kein eigenes Tätigkeitswort hat
        a.text = UND_WIRD.sub(r'\1 und wie folgt \2', a.text)
        if a.pfad in ohne: protokoll.append((a.pfad, 'noch nicht', repr(a)[:160])); benutzt.add(a.pfad); return
        if a.pfad in hand: hand[a.pfad](g, a) if hand[a.pfad].__code__.co_argcount == 2 else hand[a.pfad](g); protokoll.append((a.pfad, 'von Hand', repr(a)[:160])); benutzt.add(a.pfad); return
        t = re.sub(r'\s+', ' ', a.text); kopf = re.sub(Q, ' ', re.split(r'(?:[Ff]olgende[rsnm]?|wie folgt|⟦)', t)[0]) if a.kinder or a.zitate else t
        if re.search(r'Inhalts(?:übersicht|verzeichnis)|\bÜbersicht\b', t) and not re.search(r'§ \d+ .*wird', kopf): protokoll.append((a.pfad, 'Inhaltsübersicht', '')); return
        # «Der bisherige Absatz 4 wird Absatz 5»: Was sich bewegt, ist nicht der Ort.
        n = dict(o) if re.match(r'^(?:(?:Der|Die|Das) )?(?:bisherigen? )?' + ART + ' ?' + ZAHL + r'(?: (?:bis|und) ' + ZAHL + r')? (?:wird|werden) (?:zu |zum |zu den |die |der |das )?(?:neue[nr]? )?' + ART + ' ?' + ZAHL, t) else w.norm(ort(kopf, o))
        if re.match(r'^Im neuen (?:Absatz|Satz) ', t): n = dict(n, neu=True)
        if a.pfad in (orte or {}): n = {**{x: y for x, y in n.items() if RANG.index(x) < max(RANG.index(k) for k in orte[a.pfad]) if x in RANG}, **orte[a.pfad], **{x: y for x, y in ort(kopf, {}).items()}}  # Das Blatt nennt den Ort nicht oder falsch.
        if a.kinder:
            um = re.match(r'^(Der|Die) (?:bisherigen? )?(Absatz|Nummer|§|Buchstabe|Satz) ?(\w+) wird (?:zum? |neuer? )?(Absatz|Nummer|§|Buchstabe|Satz) ?(\w+) und (?:wie folgt|darin (?:wird|werden) (.*?) wie folgt) geändert:?$', t)
            if um:
                try: r = zaehle_um(w, o, um[2], um[3], um[3], um[5]); protokoll.append((a.pfad, 'ok', r)); n = dict(w.norm(ort(um[4] + ' ' + um[5] + ' ' + (um[6] or ''), o)), neu=True)
                except Fehlt as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:300]))
            wort = re.match(r'^(?:Der|Das) (?:bisherige )?(?:Wortlaut|Text|einzige Absatz)(?: des § \d+[a-z]?)? wird (?:zu |zum |einziger )?(Absatz|Satz) 1 und wie folgt geändert:?$', t)
            if wort:
                try: r = fuehre_aus(w, a, o, 'Der bisherige Text wird ' + wort[1] + ' 1.'); protokoll.append((a.pfad, 'ok', r)); n = dict(o, **{'abs' if wort[1] == 'Absatz' else 'satz': '1'})
                except Fehlt as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:300]))
            for x in a.kinder: gehe(x, n, '' if re.search(r'geändert:?$', t) else t)
            return
        if not t: return
        # «Der bisherige Absatz 2 wird Absatz 1. In Satz 1 wird …»: erst umzählen, dann an der neuen Stelle ändern.
        zwei = re.match(r'^((?:(?:Der|Die|Das) )?(?:bisherigen? )?' + ART + ' ?' + ZAHL + r' wird (?:zu |zum |der |die |das )?(?:neue[nr]? )?' + ART + ' ?' + ZAHL + r')\. ?([A-ZÄÖÜ§].*)$', t)
        if zwei:
            try: r = fuehre_aus(w, a, dict(o), zwei[1] + '.'); protokoll.append((a.pfad, 'ok', r))
            except Fehlt as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:300]))
            da = w.norm(ort(zwei[4] + ' ' + zwei[5], o)); t = zwei[6]; kopf = re.sub(Q, ' ', re.split(r'(?:[Ff]olgende[rsnm]?|wie folgt|⟦)', t)[0]) if a.zitate else t; n = dict(w.norm(ort(kopf, da)), neu=True)
        elif re.search(r'\b(?:wird|werden|erhält|erhalten|entfällt)\b[^.]*\. (?=[A-ZÄÖÜ§])[^.]*\b(?:wird|werden|erhält|erhalten|entfällt)\b', re.sub(r'\b(?:Abs|Nr|Nrn|S|Art|Buchst|Satz|GVBl|GBl)\.', '', t)): zweifach.append((a.pfad, t))
        # «In § 7 Abs. 1 Satz 1 und § 19 Abs. 1 …»: dasselbe an jedem Ort. Wo eine einzige neue Fassung für mehrere steht, bleibt es eine Anweisung.
        mehr = orte_liste(re.sub(r'\([^()]*\)', ' ', kopf), o) if a.zitate and not zwei and re.search(r'ersetzt|gestrichen|eingefügt|angefügt|⟧ durch ', t + ' ' + ueber) and not re.search(r'folgende Fassung|wie folgt (?:neu )?gefasst|durch (?:die |den |das )?folgende[nrs]? (?:neue[nr]? )?(?:Nummern?|Buchstaben?|Absatz|Absätze|Absätzen|Sätze|Satz|§|Paragraf)|\b(?:wird|werden) (?:zu |die |der |das )?(?:neue[nr]? )?(?:Absatz|Absätze|Nummern?|§§?|Sätze|Satz|Buchstaben?) ?(?:\d|[a-z]\b)', t) else []
        # Wer mehrere Orte nennt und nur an einem geändert wird, wird gemeldet: Sonst bleibt es unbemerkt.
        if not mehr and a.zitate and not zwei and len(viele := orte_liste(re.sub(r'\([^()]*\)', ' ', kopf), o)) > 1 and a.pfad not in geprueft and not re.match(r'(?:Der|Die|Das) (?:bisherige|§§)', t) and not re.search(r'folgende Fassung|wie folgt (?:neu )?gefasst|durch (?:die )?folgenden? ', t): protokoll.append((a.pfad, 'FEHLT mehrere Orte, geändert wird einer', repr(a)[:400]))
        # «In den Buchstaben a und b sowie im ausleitenden Satzteil»: der ganze Punkt
        if len(mehr) > 1 and re.search(r'(?:ein|aus)leitenden Satz(?:teil)?\b', kopf): mehr = [{**o}]; n = w.norm(dict(o))
        if len(mehr) > 1:
            for x in mehr:
                try: r = fuehre_aus(w, a, w.norm(x), t); protokoll.append((a.pfad, 'ok', ' '.join(k + v for k, v in x.items() if isinstance(v, str)) + ': ' + r + ' · ' + repr(a)[:120]))
                except (Fehlt, SystemExit, ValueError) as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:500]))
            return
        try: r = fuehre_aus(w, a, n, t); protokoll.append((a.pfad, 'ok', r + ' · ' + repr(a)[:150]))
        except Fehlt as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:500]))
        except (SystemExit, ValueError) as f: protokoll.append((a.pfad, 'FEHLT ' + str(f), repr(a)[:500]))
    # «Auf Grund von § 85 … wird verordnet:» nennt die Ermächtigung, nicht den Ort der Änderung.
    baum.text = re.sub(r'^.*?\b(?:verordnet|beschlossen|verkündet|erlassen)(?: das Folgende)?: ?', '', baum.text)
    start = einstieg or {}
    if not baum.kinder: gehe(baum, start)
    else:
        start = ort(re.split(r'⟦', baum.text)[0], start) if not einstieg and re.search(r'§ ?\d', baum.text) and not re.search(r'geändert:?$', baum.text.split('§')[0]) else start
        for a in baum.kinder: gehe(a, start)
    for x in g.teile: raeume_auf(x['inhalt'])
    # Zwei Sätze in einer Anweisung: Wer nur den zweiten ausführt, merkt es nicht.
    protokoll += [(p, 'FEHLT zwei Anweisungen in einer', t[:400]) for p, t in zweifach if p not in (orte or {}) and p not in geprueft]
    doppelt = doppelte(g)
    if doppelt and pruefe: protokoll.append(('–', 'FEHLT doppelt: ' + ', '.join(doppelt), ''))
    fehlt = [p for p in list(hand) + list(ohne) if p not in benutzt]
    if fehlt and pruefe: protokoll.append(('–', 'FEHLT nicht benutzt: ' + ', '.join(fehlt), ''))
    return protokoll


def berichte(p, alles=False):
    n = sum(1 for x in p if not x[1].startswith('FEHLT')); print(f'{n} von {len(p)} Anweisungen eingearbeitet')
    for x in p:
        if alles or x[1].startswith('FEHLT'): print('  ', x[0], '|', x[1][:900], '|', x[2][:260])
