#!/usr/bin/env python3
"""Die Muster-Verwaltungsvorschrift Technische Baubestimmungen aus der digitalen Ausgabe des Deutschen Instituts für Bautechnik (mvvtb.dibt.de) in die Ablage.

  python3 scripts/vorschriften/aus_mvvtb.py --ausgaben                          welche Ausgaben es dort gibt
  python3 scripts/vorschriften/aus_mvvtb.py bund-mvvtb26 --lager <Ordner>       → vorschriften-texte/bund-mvvtb26.json, Zeichnungen in vorschriften-bilder
  python3 scripts/vorschriften/aus_mvvtb.py bund-mvvtb26 --lager <Ordner> --nur-lager   ohne Netz, nur was schon geholt ist

Die Seite liefert jede Nummer einzeln: eine Anfrage nach der anderen, mit Pause; was da ist, wird nicht noch einmal geholt. Die Teile heißen wie bei der
Ausgabe aus dem PDF (aus_pdf.py): «a-2-2-1», «anlage-a-2-2-1-1-1», «anhang-4-4-3». Ein Abschnitt eines Anhangs ohne Überschrift («3.1 …») steht im Abschnitt darüber."""
import base64, hashlib, html, json, os, re, sys, time, urllib.request
from html.parser import HTMLParser
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
WEG = 'https://mvvtb.dibt.de/backend/api/mvvtb/'; KOPF = {'User-Agent': 'TBA-Office/1.0 (Titus Bernhard Architekten; Baurecht-Abgleich)', 'Accept': 'application/json'}; PAUSE = 1.2
ABLAGE = os.environ.get('VORSCHRIFTEN_ZIEL') or os.path.join(HIER, '..', '..', 'vorschriften-texte'); BILDER = os.environ.get('VORSCHRIFTEN_BILDER') or os.path.join(HIER, '..', '..', 'vorschriften-bilder')
# Anhang 15 (Abdichtung) kommt 2025/1 in zehn Stücken, jedes für sich gezählt; dort bleibt, was aus der Druckfassung gelesen ist («bleibt»). Seit 2026/1 ist er gestrichen.
QUELLE = 'Deutsches Institut für Bautechnik, digitale MVV TB (mvvtb.dibt.de)'
AUSGABEN = {
    'bund-mvvtb': {'ausgabe': '2025/1', 'stand': 'Ausgabe 2025/1 vom 20. Mai 2025, digitale Ausgabe vom 24. Oktober 2025', 'quelle': QUELLE + '; Anhang 15 aus der Druckfassung (is-argebau.de)', 'bleibt': 'anhang-15', 'lesung': 4},
    'bund-mvvtb26': {'ausgabe': '2026/1', 'stand': 'Ausgabe 2026/1 vom 18. Dezember 2026', 'lesung': 3},
}


# ---------- Holen ----------
class Lager:
    def __init__(self, ordner, netz=True): self.ordner, self.netz, self.zahl = ordner, netz, 0; os.makedirs(ordner, exist_ok=True)

    def roh(self, pfad, art='json'):
        p = os.path.join(self.ordner, hashlib.sha1(pfad.encode()).hexdigest() + '.' + art)
        if not os.path.exists(p):
            if not self.netz: raise SystemExit('nicht im Lager: ' + pfad)
            for versuch in range(4):
                time.sleep(PAUSE * (1 + 6 * versuch))
                try:
                    with urllib.request.urlopen(urllib.request.Request(WEG + pfad, headers=KOPF), timeout=60) as r: b = r.read()
                    break
                except OSError as f:
                    if versuch == 3: raise SystemExit(f'{pfad}: {f}')
            open(p, 'wb').write(b); self.zahl += 1
        return open(p, 'rb').read()

    def json(self, pfad): return json.loads(self.roh(pfad))


def versionen(lager): return {v['workingTitle']: v for v in json.loads(lager.roh('versions'))}


def alles(lager, version):
    """Vorspann, Teile A bis D in ihrer Folge und die Anhänge mit ihren Abschnitten"""
    inhalt = lambda x: lager.json(f"{'sections' if x['elementType'] == 'Section' else 'serialnumbers'}/{x['elementId']}/content-versions/{x['contentVersionId']}")
    vor = [{**x, 'inhalt': inhalt(x)} for x in lager.json(f'versions/{version}/parts/foreword')['results']]; teile = {}

    def geh(t, eltern, tiefe):
        for x in lager.json(f'versions/{version}/parts/{t}/elements' + (f'?elementId={eltern}' if eltern else ''))['results']:
            if x['elementId'] == eltern: continue
            x['tiefe'] = tiefe; teile.setdefault(t, []).append(x)
            if x['contentVersionId'] and x['elementType'] != 'Part': x['inhalt'] = inhalt(x)
            if x['childCount'] and x['elementType'] != 'Part': geh(t, x['elementId'], tiefe + 1)
    for t in 'ABCD': geh(t, None, 0)
    anhaenge = []
    for x in lager.json(f'versions/{version}/appendices')['results']:
        n = lager.json(f"{version}/serialnumbers/{x['elementId']}"); p = f"serialnumbers/{x['elementId']}/content-versions/{n['latestContentVersion']}/appendix-content-version"; a = lager.json(p)
        for s in a['sections']: s['inhalt'] = lager.json(f"{p}s/{a['id']}/sections/{s['id']}")
        for s in a['attachments']: s['inhalt'] = lager.json(f"{p}s/{a['id']}/attachments/{s['id']}")
        anhaenge.append({**x, 'anhang': a})
    return vor, teile, anhaenge


# ---------- Lesen ----------
class Baum(HTMLParser):
    LEER = {'br', 'img', 'col', 'hr', 'input'}

    def __init__(self, t): super().__init__(convert_charrefs=True); self.wurzel = {'n': '', 'a': {}, 'k': []}; self.offen = [self.wurzel]; self.feed(t); self.close()

    def handle_starttag(self, n, a):
        x = {'n': n, 'a': dict(a), 'k': []}
        if n in ('li', 'tr', 'td', 'th', 'p'):  # was nicht geschlossen wurde
            ende = {'li': ('li', ('ul', 'ol')), 'tr': ('tr', ('table',)), 'td': (('td', 'th'), ('tr',)), 'th': (('td', 'th'), ('tr',)), 'p': ('p', ('li', 'td', 'th', 'div'))}[n]
            for i in range(len(self.offen) - 1, 0, -1):
                if self.offen[i]['n'] in ende[1]: break
                if self.offen[i]['n'] in (ende[0] if isinstance(ende[0], tuple) else (ende[0],)): del self.offen[i:]; break
        self.offen[-1]['k'].append(x)
        if n not in self.LEER: self.offen.append(x)

    def handle_startendtag(self, n, a): self.offen[-1]['k'].append({'n': n, 'a': dict(a), 'k': []})

    def handle_endtag(self, n):
        for i in range(len(self.offen) - 1, 0, -1):
            if self.offen[i]['n'] == n: del self.offen[i:]; return

    def handle_data(self, t): self.offen[-1]['k'].append(t)


HOCH = str.maketrans('0123456789+-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'); TIEF = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')
GRIECHISCH = {'alpha': 'α', 'beta': 'β', 'gamma': 'γ', 'delta': 'δ', 'epsilon': 'ε', 'varepsilon': 'ε', 'eta': 'η', 'theta': 'θ', 'vartheta': 'ϑ', 'lambda': 'λ', 'mu': 'μ', 'nu': 'ν', 'xi': 'ξ', 'pi': 'π', 'rho': 'ρ', 'sigma': 'σ', 'tau': 'τ', 'phi': 'φ', 'varphi': 'φ', 'chi': 'χ',
              'psi': 'ψ', 'omega': 'ω', 'Delta': 'Δ', 'Omega': 'Ω', 'Sigma': 'Σ', 'Phi': 'Φ', 'Psi': 'Ψ', 'cdot': '·', 'times': '×', 'le': '≤', 'leq': '≤', 'ge': '≥', 'geq': '≥', 'pm': '±', 'sum': 'Σ', 'infty': '∞', 'approx': '≈', 'neq': '≠', 'to': '→', 'rightarrow': '→', 'leftarrow': '←',
              'leftrightarrow': '↔', 'circ': '°', 'ell': 'ℓ', 'emptyset': 'Ø', 'varnothing': 'Ø', 'varnothing ': 'Ø', 'dots': '…', 'ldots': '…', 'quad': ' ', 'qquad': ' ', 'mid': '|', 'prime': '′', 'sqrt': '√', 'space': ' ', 'bullet': '·', 'ast': '·'}


ABC = dict(zip('abcdefghijkA', 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏᴬ'))  # Fußnoten mit Buchstaben
def hoch(t):
    if not t.strip() or re.fullmatch(r'\*+\)?|°', t): return t
    if re.fullmatch(r'[\d+\-(),*#°†:⬧♦ ]+', t): return t.translate(HOCH).replace('(', '⁽').replace(')', '⁾')
    return ABC.get(t) or ('^(' + t + ')' if '/' in t else '^' + t)
def tief(t): return t.translate(TIEF) if re.fullmatch(r'\d+', t) else '_' + t if t.strip() else t


def formel(t):
    """LaTeX als Zeile: \\frac{a}{b} → a / b, Hoch- und Tiefgestelltes als Zeichen, sonst mit ^ und _"""
    t = html.unescape(t).replace('$', ''); i = 0

    def gruppe(i):
        while i < len(t) and t[i] == ' ': i += 1
        if i < len(t) and t[i] == '{':
            tiefe, j = 1, i + 1
            while j < len(t) and tiefe: tiefe += {'{': 1, '}': -1}.get(t[j], 0); j += 1
            return t[i + 1:j - 1], j
        m = re.compile(r'\\[A-Za-z]+|\\.|.').match(t, i); return (m[0], m.end()) if m else ('', i)
    klammer = lambda x: x if re.fullmatch(r'[\wα-ωΑ-Ω₀-₉⁰-⁹²³¹,._^′ ]*', x) and ' ' not in x.strip() else '(' + x + ')'; aus = ''
    while i < len(t):
        if t.startswith('\\frac', i) or t.startswith('\\dfrac', i): a, i = gruppe(i + (5 if t[i + 1] == 'f' else 6)); b, i = gruppe(i); aus += klammer(formel(a)) + ' / ' + klammer(formel(b)) + (' · ' if re.match(r'\s*(?:\\(?:d?frac|sqrt|[A-Za-z]*(?:alpha|beta|gamma|eta|lambda|mu|psi|sigma|tau|rho|text|mathrm))|[A-Za-zα-ωΑ-Ω(])', t[i:]) else ''); continue
        if t.startswith('\\sqrt', i): a, i = gruppe(i + 5); aus += '√' + klammer(formel(a)); continue
        if m := re.compile(r'\\(?:text|mathrm|mathit|mathbf|operatorname|textit|textbf|textrm)').match(t, i): a, i = gruppe(m.end()); aus += formel(a); continue
        if m := re.compile(r'\\(?:(?:left|right|big|Big|bigg|Bigg|displaystyle|limits)(?![A-Za-z])|,|;|:|!|\s)').match(t, i): i = m.end(); aus += ' ' if m[0][1] in ',;: ' else ''; continue
        if m := re.compile(r'\\([A-Za-z]+)').match(t, i): aus += GRIECHISCH.get(m[1], m[1]); i = m.end(); continue
        if t[i] in '^_':
            a, j = gruppe(i + 1); a = formel(a).replace(' ', ''); z = hoch(a) if t[i] == '^' else tief(a); aus += z; i = j
            # «V_Ed,r l_r» ist ein Produkt; ohne Zeichen dazwischen liefe der nächste Buchstabe in den Index.
            if z[:1] == '_' and re.match(r'\s*(?:[A-Za-zα-ωΑ-Ω]|\\(?:d?frac|sqrt|alpha|beta|gamma|eta|lambda|mu|psi|sigma|tau|rho)\b)', t[i:]): aus += ' · '
            continue
        if t[i] == '\\': aus += t[i + 1:i + 2]; i += 2; continue
        if t[i] in '{}': i += 1; continue
        aus += t[i]; i += 1
    aus = re.sub(r'(\^\([^)]*\))(_[\w,;]+)', r'\2\1', aus)  # «f_ck^(2/3)»: der Index vor der Hochzahl
    return re.sub(r' {2,}', ' ', re.sub(r'\bmax(?=[A-Z])', 'max ', re.sub(r'\s*([=≤≥±<>·])\s*', r' \1 ', aus))).strip()


class Leser:
    def __init__(self, kennung, bilder): self.kennung, self.bilder, self.offen, self.namen, self.gebraucht = kennung, bilder, set(), {}, []

    # Eine Formel steht im Satz: Fehlt dort das Leerzeichen zum Wort davor oder danach, kommt es dazu («s_k anzunehmen»).
    ist_formel = staticmethod(lambda x: isinstance(x, dict) and 'math-equation' in x['a'].get('class', ''))

    def dazu(self, aus, x, vorher, fuss):
        s = self.text(x, fuss); return aus + (' ' if self.ist_formel(vorher) and re.match(r'[^\W\d_]{2}', s) or self.ist_formel(x) and re.search(r'[^\W\d_]{2}$', aus) else '') + s

    def text(self, x, fuss):
        if isinstance(x, str): return re.sub(r'[\s\u00a0\u202f\u2009]+', ' ', x).replace('\u00ad', '').replace('\u200b', '').replace('\u2011', '-').replace('\u2010', '-')
        n, a = x['n'], x['a']; art = a.get('data-ref-type', '')
        if n == 'br': return '\n'
        if 'math-equation' in a.get('class', ''): return formel(base64.b64decode(a['data-lexical-equation']).decode() if re.fullmatch(r'[A-Za-z0-9+/]{16,}={0,2}', a.get('data-lexical-equation', '')) and '\\' not in a['data-lexical-equation'] else a.get('data-lexical-equation', ''))
        if art in ('GeneralFootnote', 'Footnote'):
            z = fuss.get(a.get('data-ref-id')) or (re.match(r'(\d+) - ', a.get('data-rte-display') or '') or [None, None])[1]
            if z is None: self.offen.add('Fußnote ' + str(a.get('data-rte-display'))[:60]); return ''
            self.gebraucht.append(a.get('data-ref-id')); return hoch(str(z))
        t = ''; vor = None
        for k in x['k']: t = self.dazu(t, k, vor, fuss); vor = k
        if n in ('sup', 'sub') and t.strip():
            # Steht nur eine Fußnote oder ein Komma dazwischen, ist es schon hochgestellt.
            if re.fullmatch(r'[⁰¹²³⁴-⁹, )]+', t): return t
            return re.match(r'\s*', t)[0] + (hoch if n == 'sup' else tief)(t.strip()) + re.search(r'\s*$', t)[0]
        return t

    zeilen = staticmethod(lambda t: [y for y in (re.sub(r' {2,}', ' ', z).strip() for z in t.split('\n')) if y])

    def knoten(self, k, fuss, ebene=0):
        """Die Kinder eines Blocks als Knoten der Ablage"""
        r = []; lose = ''; vor = None

        def ab():
            nonlocal lose
            r.extend(['p', z] for z in self.zeilen(lose)); lose = ''
        for x in k:
            n = x['n'] if isinstance(x, dict) else ''
            if n in ('ul', 'ol'):
                ab(); l = []; z = int(x['a'].get('start') or 1); typ = x['a'].get('type', '1'); stil = x['a'].get('style', '')
                if 'lower-alpha' in stil: typ = 'a'
                for li in x['k']:
                    if not isinstance(li, dict) or li['n'] != 'li': continue
                    i = self.knoten(li['k'], fuss, ebene + 1)
                    if not i: continue
                    if len(li['k']) and all(isinstance(q, dict) and q['n'] in ('ul', 'ol') for q in li['k'] if not (isinstance(q, str) and not q.strip())) and l: l[-1][1].extend(i); continue  # eine Unterliste, die als eigener Punkt kommt
                    z = int(li['a'].get('value') or z); l.append([('–' if ebene else '•') if n == 'ul' else chr(96 + z) + ')' if typ == 'a' else str(z) + '.', i]); z += 1
                if l: r.append(['l', l])
            elif n == 'table': ab(); t = self.tabelle(x, fuss); r.append(t) if t[1] or t[2] else None
            elif n in ('p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'figure', 'figcaption', 'blockquote'):
                ab()
                if any(isinstance(q, dict) and q['n'] in ('p', 'div', 'table', 'ul', 'ol', 'figure', 'img') for q in x['k']): r.extend(self.knoten(x['k'], fuss, ebene))
                else: r.extend(['p', z] for z in self.zeilen(self.text(x, fuss)))
            elif n == 'img' or n and self.bild_von(x): ab(); r.append(self.bild(x))
            elif n == 'span' and any(isinstance(q, dict) and self.hat_block(q) for q in x['k']): ab(); r.extend(self.knoten(x['k'], fuss, ebene))
            else: lose = self.dazu(lose, x, vor, fuss)
            vor = x
        ab(); return r

    def hat_block(self, x): return x['n'] in ('p', 'div', 'table', 'ul', 'ol', 'img') or any(isinstance(q, dict) and self.hat_block(q) for q in x['k'])

    @staticmethod
    def bild_von(x):
        m = re.search(r'([0-9a-f]{8}-[0-9a-f-]{27})', x['a'].get('src', '') if x['n'] == 'img' else x['a'].get('data-ref-id', '') if x['a'].get('data-ref-type') == 'Illustration' else ''); return m[1] if m else ''

    def bild(self, x):
        i = self.bild_von(x); name = self.namen.setdefault(i or x['a'].get('src', '')[:200], f'{self.kennung}-{len(self.namen) + 1}'); self.bilder[name] = i or x['a'].get('src', '')
        return ['b', name, re.sub(r'\s+', ' ', x['a'].get('title') or x['a'].get('alt') or '').strip()[:200], '']

    def tabelle(self, x, fuss):
        kopf, rumpf = [], []

        def reihen(y, im_kopf):
            for q in y['k']:
                if not isinstance(q, dict): continue
                if q['n'] in ('thead', 'tbody', 'tfoot'): reihen(q, q['n'] == 'thead')
                elif q['n'] == 'tr':
                    z = [c for c in q['k'] if isinstance(c, dict) and c['n'] in ('td', 'th')]
                    if not z: continue
                    zeile = [[self.zelle(c, fuss), int(c['a'].get('colspan') or 1), int(c['a'].get('rowspan') or 1)] for c in z]
                    (kopf if (im_kopf or all(c['n'] == 'th' for c in z)) and not rumpf else rumpf).append(zeile)
        reihen(x, False); return ['t', kopf, rumpf]

    def zelle(self, c, fuss):
        def flach(l, vor=''):
            r = []
            for y in l:
                if y[0] == 'p': r.append(y[1])
                elif y[0] == 'l':
                    for z, i in y[1]:
                        f = flach(i); r.append(z + ' ' + (f[0] if f else '')); r.extend(f[1:])
                elif y[0] == 't': r.extend(' | '.join(q[0] for q in w) for w in y[1] + y[2])
                elif y[0] == 'b': r.append('[' + (y[2] or 'Zeichnung') + ']')
            return r
        return '\n'.join(flach(self.knoten(c['k'], fuss)))


def nummeriert(k):
    """«2.1 Hinweisschilder für …» in einer Anlage: ein eigener Absatz mit seiner Nummer"""
    r = [['a', '', []]]; letzte = ()
    for x in k:
        m = x[0] == 'p' and re.match(r'(\d{1,2}(?:\.\d{1,2}){0,3})\.? (?=[A-ZÄÖÜ„"(])', x[1]); z = tuple(int(q) for q in m[1].split('.')) if m else ()
        # Die Nummern zählen weiter: 1, 2, 2.1, 2.2, 3; «0,5 mm» oder «31 Tage» beginnen keinen Absatz.
        if z and (z == (1,) or z == (1, 1) or letzte and (z[:-1] == letzte[:len(z) - 1] and len(z) <= len(letzte) and z[-1] == letzte[len(z) - 1] + 1 or z == letzte + (1,))): r.append(['a', m[1], [['p', x[1][m.end():]]] if x[1][m.end():] else []]); letzte = z
        else: r[-1][2].append(x)
    return [x for x in r if x[2]]


def baue(kennung, vor, teile, anhaenge):
    bilder = {}; L = Leser(kennung, bilder); aus = []
    dek = lambda t: base64.b64decode(t).decode('utf-8') if t else ''; lies = lambda t, fuss: L.knoten(Baum(dek(t)).wurzel['k'], fuss)
    noten = lambda o: {f['hashCode']: f['number'] for f in o.get('footnotes') or []}; unten = lambda o: [['f', hoch(str(f['number'])) + ' ' + re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', f['text']))).strip()] for f in sorted(o.get('footnotes') or [], key=lambda f: f['number'])]
    glatt = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<br ?/?>', ' ', re.sub(r'</?(?:p|span|strong|b|em)[^>]*>', '', t or ''))).replace('\u00a0', ' ')).strip(); schl = lambda t: re.sub(r'[^a-z0-9]+', '-', t.lower().translate({228: 'ae', 246: 'oe', 252: 'ue', 223: 'ss'})).strip('-')

    def dazu(schluessel, nr, titel, gliederung, inhalt): aus.append({'schluessel': schluessel, 'nr': nr, 'titel': titel, 'gliederung': gliederung, 'inhalt': [x for x in inhalt if x[0] != 'a' or x[2]] or [['a', '', []]]})

    def bilder_zu(o):
        """Zeichnungen hängen am Ende eines Abschnitts oder einer Anlage, mit Unterschrift und Beschreibung."""
        l = []
        for b in sorted(o.get('illustrations') or [], key=lambda b: b.get('order') or 0):
            name = L.namen.setdefault(b['id'], f'{kennung}-{len(L.namen) + 1}'); bilder[name] = b['id']; unter = ' '.join(x[1] for x in lies(b.get('subtitle'), noten(o)) if x[0] == 'p') if b.get('subtitle') else ''
            l.append(['b', name, unter[:200], glatt(b.get('alternateText'))[:400]])
        return l

    def mit_noten(l, o):
        f = unten(o)
        if f and l: l[-1][2].extend(f)
        elif f: l.append(['a', '', f])
        return l
    # Vorbemerkungen: ein Teil, seine Abschnitte darin
    def vorschau(titel, k):  # Einen Abschnitt ohne Überschrift nennt die digitale Ausgabe nach dem Anfang seines Textes, nach 130 Zeichen abgeschnitten: keine Überschrift.
        nur = lambda t: re.sub(r'[\W_⁰¹²³⁴-⁹]+', '', re.sub(r'\[[^\]]*\]', '', t)).lower(); text = lambda x: x if isinstance(x, str) else ' '.join(map(text, x)) if isinstance(x, list) else ''
        return len(titel) > 100 and nur(' '.join(text(x[1:]) for x in k)).startswith(nur(titel)[:-1])
    v = []; fussnoten = {}
    for x in vor: k = lies(x['inhalt']['content'], noten(x['inhalt'])); v.append(['a', x['sequenceNumber'], ([] if vorschau(glatt(x['title']), k) else [['p', glatt(x['title'])]]) + k]); fussnoten.update({f['number']: f for f in x['inhalt'].get('footnotes') or []})
    dazu('vorbemerkungen', 'Vorbemerkungen', '', [], mit_noten(v, {'footnotes': list(fussnoten.values())}))
    for T, l in teile.items():
        kopf = f'Teil {T} · ' + glatt(next(x['title'] for x in l if x['elementType'] == 'Part')); namen = {x['sequenceNumber']: glatt(x['title']) for x in l if x['elementType'] == 'Section'}; kinder = {}
        ueber = lambda n: [kopf] + [f'{T} {m} · {namen[m]}' for i in range(1, n.count('.') + 1) for m in ['.'.join(n.split('.')[:i])] if m in namen]
        eltern = lambda n: next((e for i in range(n.count('.'), 0, -1) for e in ['.'.join(n.split('.')[:i])] if e in namen), '')  # «C 4.1.1» steht unter der Zeile C 4.1, nicht unter einem Abschnitt: in dieselbe Tabelle
        for x in l:
            if x['elementType'] == 'SerialNumber': kinder.setdefault(eltern(x['sequenceNumber']), []).append(x)
        ober = ''; anlagen = {}

        def anlagen_ab():
            for (p, n), a in sorted(anlagen.items(), key=lambda y: ([int(q) for q in y[0][0].split('.')], y[0][1])):
                k = lies(a['content'], noten(a)); titel = ''
                if k and k[0][0] == 'p' and re.match(r'Zu[rm]? |Hinweis zu ', k[0][1]) and len(k) > 1 and len(k[0][1]) < 260 and re.match(r'\s*<p[^>]*>\s*(?:<span[^>]*>\s*)?<(?:b|strong)\b', dek(a['content'])): titel = k.pop(0)[1]
                dazu(f'anlage-{T.lower()}-{schl(p)}-{n}', f'Anlage {T} {p}/{n}', titel, [kopf] + ([f'{T} {ober} · {namen[ober]}'] if ober in namen else []) + ['Anlagen'], mit_noten(nummeriert(k + bilder_zu(a)), a))
            anlagen.clear()
        for x in l:
            if x['elementType'] != 'Section': continue
            n = x['sequenceNumber']
            if n == '0': continue  # wiederholt nur, wovon Teil C handelt
            if n.split('.')[0] != ober: anlagen_ab(); ober = n.split('.')[0]
            k = [['a', '', lies(x['inhalt']['content'], noten(x['inhalt']))]]; o = {'footnotes': list(x['inhalt'].get('footnotes') or [])}; reihen = kinder.get(n, [])
            if reihen:
                spalten = [glatt(c['headLine']) for c in sorted(reihen[0]['inhalt']['template']['columns'], key=lambda c: c['order'])]; m = len(spalten); zeilen = []
                for y in reihen:
                    i = y['inhalt']; f = noten(i); nr = f"{T} {y['sequenceNumber']}"; o['footnotes'] += [q for q in i.get('footnotes') or [] if q['hashCode'] not in {w['hashCode'] for w in o['footnotes']}]
                    ein = [[L.zelle(Baum(dek(e.get(f'content{j + 1}'))).wurzel, f) for j in range(m)] for e in i['serialNumberEntries']] or [[glatt(y['title'])] + [''] * (m - 1)]
                    if len(ein) == 1: zeilen.append([[nr, 1, 1]] + ([[ein[0][0] or glatt(y['title']), m, 1]] if m > 1 and not any(ein[0][1:]) else [[c, 1, 1] for c in ein[0]]))
                    else:
                        zeilen.append([[f"{nr} {glatt(y['title'])}", m + 1, 1]]); zeilen += [([['', 1, len(ein)]] if not j else []) + [[c, 1, 1] for c in e] for j, e in enumerate(ein)]
                    for a in i.get('attachments') or []: anlagen.setdefault((a['parentNumber'], a['number']), a)
                if spalten == ['']: k[0][2] += [['p', z[0][0] + ' ' + p] if not j else ['p', p] for z in zeilen for j, p in enumerate(z[1][0].split('\n'))]
                else: k[0][2].append(['t', [[['Lfd. Nr.', 1, 1]] + [[c, 1, 1] for c in spalten], [[str(j + 1), 1, 1] for j in range(m + 1)]], zeilen])
            # Fußnoten einer Tabelle zählen je Nummer: dieselbe Zahl mit demselben Text nur einmal
            einzeln = {}
            for f in o['footnotes']: einzeln.setdefault((f['number'], f['text']), f)
            dazu(f'{T.lower()}-{schl(n)}', f'{T} {n}', namen[n], ueber(n), mit_noten([y for y in k if y[2]], {'footnotes': list(einzeln.values())}))
        anlagen_ab()
    # Anhänge; einer kann in mehreren Stücken kommen, eines je Bauprodukt
    je = {}
    for x in anhaenge: je.setdefault(x['sequenceNumber'], []).append(x['anhang'])
    for n, stuecke in je.items():
        stand = f" (Stand: {MONATE[stuecke[0]['versionDateMonth'] - 1]} {stuecke[0]['versionDateYear']})" if stuecke[0].get('versionDateMonth') else ''; titel = glatt(stuecke[0]['title'].split('\n')[0]); kopf = f'Anhang {n} · {titel}'; eigene = {}
        dazu(f'anhang-{n}', f'Anhang {n}', titel + stand, [], [['a', '', [['p', z] for z in dict.fromkeys(glatt(a['note']) for a in stuecke) if z]]]); erster = len(aus) - 1; oben = {}
        for a in stuecke:
            f = noten(a); zu = []  # Die Fußnoten eines Anhangs stehen an seinem Ende: Jede kommt zu den Abschnitten, in denen ihr Zeichen steht.
            for s in a['sections']:
                L.gebraucht = []; i = s['inhalt']; nr = (i.get('number') or s['sequenceNumber'] or '').strip('. '); t = glatt(i.get('title')); g = {**f, **noten(i)}; k = lies(i.get('content'), g) + bilder_zu(i)
                if not nr: aus[erster]['inhalt'].append(['a', '', ([['p', t]] if t else []) + k]); zu.append((aus[erster], L.gebraucht)); continue
                tiefe = nr.count('.') + 1
                if t and tiefe <= 2:
                    oben[nr] = t; dazu(f'anhang-{n}-{schl(nr)}', f'Anhang {n} Nr. {nr}', t, [kopf] + ([f"{nr.split('.')[0]} · {oben[nr.split('.')[0]]}"] if tiefe == 2 and nr.split('.')[0] in oben else []), [['a', '', k]]); eigene[nr] = aus[-1]
                else:
                    m = nr
                    while m and m not in eigene: m = m.rsplit('.', 1)[0] if '.' in m else ''
                    (eigene[m] if m else aus[erster])['inhalt'].append(['a', nr, ([['p', t]] if t else []) + k])
                zu.append((eigene.get(nr) or (eigene[m] if m else aus[erster]), L.gebraucht))
                eigen = unten(i)
                if eigen: (eigene.get(nr) or aus[-1])['inhalt'][-1][2].extend(eigen)
            for s in a['attachments']:
                L.gebraucht = []; i = s['inhalt']; t = glatt(i.get('title')); z = re.sub(r'^Anlagen? ?', '', str(i.get('number') or s.get('sequenceNumber') or s.get('number') or s['order']).strip()); g = {**f, **noten(i)}
                anlage = not re.search(r'[A-Za-zäöü]{4}', z)  # «Anhang A», «Literatur» heißen selbst so
                dazu(f'anhang-{n}' + ('-anlage' if anlage else '') + (f'-{schl(z)}' if z else ''), f"Anhang {n} {'Anlage ' if anlage else ''}{z}".strip(), t, [kopf, 'Anlagen'], mit_noten([['a', '', lies(i.get('content'), g) + bilder_zu(i)]], i)); zu.append((aus[-1], L.gebraucht))
            je_teil = {}
            for t, l in zu: je_teil.setdefault(id(t), (t, set()))[1].update(l)
            for t, l in je_teil.values(): t['inhalt'][-1:] = mit_noten(t['inhalt'][-1:], {'footnotes': [x for x in a.get('footnotes') or [] if x['hashCode'] in l]})
            rest = [x for x in a.get('footnotes') or [] if not any(x['hashCode'] in l for _, l in je_teil.values())]
            if rest: mit_noten(aus[-1]['inhalt'][-1:], {'footnotes': rest}); print(f'  Anhang {n}: ohne Zeichen', [(x['number'], x['text'][:60]) for x in rest])
    for t in aus: t['inhalt'] = [x for x in t['inhalt'] if x[0] != 'a' or x[2]]
    return aus, bilder, sorted(L.offen)


MONATE = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split()


def main():
    a = sys.argv[1:]; wert = lambda n: a[a.index(n) + 1] if n in a else ''
    if '--ausgaben' in a:
        with urllib.request.urlopen(urllib.request.Request(WEG + 'versions', headers=KOPF), timeout=60) as r: [print(v['workingTitle'], v['publishingDate'][:10], v['businessId']) for v in json.load(r)]
        return
    kennung = a[0]; g = AUSGABEN[kennung]; lager = Lager(wert('--lager') or '/tmp/mvvtb-lager', '--nur-lager' not in a); v = versionen(lager)[g['ausgabe']]
    teile, bilder, offen = baue(kennung, *alles(lager, v['businessId'])); print(kennung, len(teile), 'Teile ·', len(bilder), 'Zeichnungen ·', lager.zahl, 'neu geholt'); [print('  offen:', x) for x in offen]
    if bilder:
        from PIL import Image
        import io
        os.makedirs(BILDER, exist_ok=True)
        for name, i in bilder.items():
            b = Image.open(io.BytesIO(base64.b64decode(lager.json('illustrations/file/' + i)['base64FileContent'])))
            if b.mode in ('RGBA', 'LA', 'P'): b = b.convert('RGBA'); w = Image.new('RGBA', b.size, 'white'); w.alpha_composite(b); b = w
            b = b.convert('L')
            if b.width > 1500: b = b.resize((1500, round(b.height * 1500 / b.width)), Image.LANCZOS)
            b.quantize(16).save(os.path.join(BILDER, name + '.png'), optimize=True)
    from aus_pdf import benannt, noten_unter_tabellen
    from ordnen import ohne_trennrest, ordne
    def klassen(k):  # Die digitale Ausgabe schreibt die Feuerwiderstandsklasse «EI 30» mit einem kleinen L («El 30»); wer nach EI 30 sucht, fände sie nicht.
        for i, x in enumerate(k):
            if isinstance(x, list): klassen(x)
            elif isinstance(x, str): k[i] = re.sub(r'\bEl (?=(?:30|60|90|120) \(v)', 'EI ', x).replace('v_eh_o', 'v_e h_o')
    for t in teile: t['nr'] = benannt(t['nr']); ordne(t['inhalt']); klassen(t['inhalt'])
    if b := g.get('bleibt'):
        hier = lambda t: re.match(b + r'(?:-|$)', t['schluessel']); alt = [t for t in json.load(open(os.path.join(HIER, '..', '..', 'vorschriften-texte', kennung + '.json'), encoding='utf-8'))['teile'] if hier(t)]
        i = next(i for i, t in enumerate(teile) if hier(t)); noten_unter_tabellen(alt); teile = [t for t in teile[:i] if not hier(t)] + alt + [t for t in teile[i:] if not hier(t)]
    doppelt = {t['schluessel'] for t in teile if sum(x['schluessel'] == t['schluessel'] for x in teile) > 1}
    if doppelt: raise SystemExit('zweimal da: ' + ', '.join(sorted(doppelt)))
    json.dump({'giltAb': g.get('giltAb', ''), 'stand': g['stand'], 'quelle': g.get('quelle', QUELLE), **({'lesung': g['lesung']} if g.get('lesung') else {}), 'teile': ohne_trennrest(teile)}, open(os.path.join(ABLAGE, kennung + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('→', os.path.join(ABLAGE, kennung + '.json'))


if __name__ == '__main__': main()
