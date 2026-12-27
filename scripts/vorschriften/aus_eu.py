#!/usr/bin/env python3
"""TBA Office · Eine Verordnung der EU in den Aufbau der Vorschriften lesen (25.12.2026, Claude).
Quelle ist die konsolidierte Fassung des Amts für Veröffentlichungen, etwa für die DSGVO:
  curl -L -H 'Accept: application/xhtml+xml' -H 'Accept-Language: deu' http://publications.europa.eu/resource/celex/02016R0679-20160504 -o dsgvo.xhtml
  python3 -I scripts/vorschriften/aus_eu.py bund-dsgvo dsgvo.xhtml [--schau]
Schreibt vorschriften-texte/<id>.json wie aus_pdf.py: Artikel mit Absätzen, Aufzählungen und Fußnoten; die Erwägungsgründe gehören nicht zum Gesetz."""
import html.parser, json, os, re, sys

ZIEL = os.environ.get('VORSCHRIFTEN_ZIEL') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-texte')
DOKUMENTE = {'bund-dsgvo': {'giltAb': '2018-05-25', 'lesung': 2, 'stand': 'Verordnung (EU) 2016/679 vom 27. April 2016 (ABl. L 119 vom 4.5.2016, S. 1), berichtigt ABl. L 314 vom 22.11.2016, S. 72, ABl. L 127 vom 23.5.2018, S. 2, und ABl. L 74 vom 4.3.2021, S. 35',
    'quelle': 'Amt für Veröffentlichungen der EU, CELEX 02016R0679-20160504'}}
LEER = {'br', 'col', 'hr', 'img', 'link', 'meta'}


class Baum(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.w = {'n': '', 'a': {}, 'k': []}; self.s = [self.w]

    def handle_starttag(self, n, a):
        k = {'n': n, 'a': dict(a), 'k': []}; self.s[-1]['k'].append(k)
        if n not in LEER: self.s.append(k)

    def handle_startendtag(self, n, a): self.s[-1]['k'].append({'n': n, 'a': dict(a), 'k': []})

    def handle_endtag(self, n):
        for i in range(len(self.s) - 1, 0, -1):
            if self.s[i]['n'] == n: del self.s[i:]; return

    def handle_data(self, t): self.s[-1]['k'].append(t)


klasse = lambda x: set((x['a'].get('class') or '').split()) if isinstance(x, dict) else set()
glatt = lambda t: re.sub(r'\( (\d+) \)', r'(\1)', re.sub(r' (?=[,;](?: |$))', '', re.sub(r'\s+', ' ', t.replace('\u00a0', ' ').replace(' _Artikels', ' Artikels')))).strip()  # Art. 65 Abs. 6 der DSGVO: ein Strich zu viel im Amtsblatt der EU


def text(x):
    if isinstance(x, str): return x
    if klasse(x) & {'modref', 'arrow'}: return ''
    return ''.join(text(k) for k in x['k'])


def alle(x, pruefe):
    if isinstance(x, str): return
    for k in x['k']:
        if isinstance(k, dict):
            if pruefe(k): yield k
            else: yield from alle(k, pruefe)


def bloecke(x):
    """Der Inhalt eines Absatzes: Text, Aufzählungen, wieder Text."""
    r = []; lose = ''

    def zu():
        nonlocal lose
        t = glatt(re.sub(r'[►▼◄][A-Z]?\d*', '', lose)); lose = ''
        if t: r.append(['p', t])
    for k in x['k']:
        c = klasse(k)
        if isinstance(k, str): lose += k; continue
        if c & {'modref', 'arrow', 'no-parag'}: continue
        if 'grid-list' in c:
            zu(); s = [q for q in k['k'] if isinstance(q, dict)]; punkt = [glatt(text(s[0])), bloecke(s[1])]
            if r and r[-1][0] == 'l': r[-1][1].append(punkt)
            else: r.append(['l', [punkt]])
        elif k['n'] in ('div', 'p'): zu(); r += bloecke(k)
        else: lose += text(k)
    zu(); return r


def lies(datei):
    b = Baum(); b.feed(open(datei, encoding='utf-8').read()); teile = []; pfad = {}

    def geh(x):
        for k in x['k']:
            if isinstance(k, str): continue
            c = klasse(k); m = re.fullmatch(r'art_(\d+)', k['a'].get('id') or '')
            if 'title-division-1' in c: stufe = 0 if re.match(r'\s*KAPITEL', text(k)) else 1; pfad['stufe'] = stufe; pfad[stufe] = glatt(text(k)).replace('KAPITEL', 'Kapitel').replace('Abschnitt', 'Abschnitt'); pfad.pop(1, None) if stufe == 0 else None
            elif 'title-division-2' in c: pfad[pfad['stufe']] += ' ' + glatt(text(k))
            elif m:
                titel = next(alle(k, lambda q: 'stitle-article-norm' in klasse(q)), None); inhalt = []
                for q in k['k']:
                    if isinstance(q, str) or klasse(q) & {'title-article-norm', 'eli-title', 'modref', 'arrow'}: continue
                    nr = next((glatt(text(z)) for z in q['k'] if isinstance(z, dict) and 'no-parag' in klasse(z)), ''); n = nr.strip('()')
                    stueck = bloecke({'n': 'div', 'a': {}, 'k': [q] if 'grid-list' in klasse(q) else q['k']})
                    if n: inhalt.append(['a', n, stueck])
                    elif stueck and inhalt and stueck[0][0] == 'l' and inhalt[-1][2] and inhalt[-1][2][-1][0] == 'l': inhalt[-1][2][-1][1].extend(stueck[0][1]); inhalt[-1][2].extend(stueck[1:])
                    elif stueck and inhalt: inhalt[-1][2].extend(stueck)
                    elif stueck: inhalt.append(['a', '', stueck])
                teile.append({'schluessel': m[1], 'nr': 'Art. ' + m[1], 'titel': glatt(text(titel)) if titel else '', 'gliederung': [pfad[i] for i in (0, 1) if i in pfad], 'inhalt': inhalt})
            else: geh(k)
    geh(b.w); return teile


if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in DOKUMENTE: raise SystemExit(__doc__)
    teile = lies(sys.argv[2])
    if [t['schluessel'] for t in teile] != [str(i + 1) for i in range(len(teile))]: raise SystemExit('Ein Artikel fehlt')
    if '--schau' in sys.argv:
        for t in teile: print(t['nr'], t['titel'], '·', ' › '.join(t['gliederung'])); print('   ', json.dumps(t['inhalt'], ensure_ascii=False)[:240])
    else:
        os.makedirs(ZIEL, exist_ok=True)
        with open(os.path.join(ZIEL, sys.argv[1] + '.json'), 'w', encoding='utf-8') as f: json.dump({**DOKUMENTE[sys.argv[1]], 'teile': teile}, f, ensure_ascii=False, separators=(',', ':'))
