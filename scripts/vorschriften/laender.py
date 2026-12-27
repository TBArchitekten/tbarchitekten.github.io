#!/usr/bin/env python3
"""Gesetze der Länder aus ihren Gesetz- und Verordnungsblättern: Stammfassung lesen, jede spätere Änderung einarbeiten, in die Ablage schreiben.

  python3 scripts/vorschriften/laender.py <id> --pdf <Ordner>             → vorschriften-texte/<id>.json
  python3 scripts/vorschriften/laender.py <id> --pdf <Ordner> --schau [§,§]
  python3 scripts/vorschriften/laender.py --quellen                       welche Hefte es braucht, mit Adresse

Was je Gesetz gilt, steht in laender_<land>.py: das Heft mit der Stammfassung, die Änderungen in ihrer Reihenfolge, was davon von Hand eingearbeitet
ist (hand) und was erst später gilt (spaeter: {Tag: [Nummern der Anweisungen]}). Bleibt eine Anweisung offen, schreibt das Programm nichts."""
import copy, glob, importlib.util, json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import aus_gesetzblatt as G, einarbeiten as E
from aendern import Gesetz, aus_text
from ordnen import absetzen, ohne_trennrest, ordne

ZIEL = os.environ.get('VORSCHRIFTEN_ZIEL') or os.path.join(HIER, '..', '..', 'vorschriften-texte'); PDF = '.'
GESETZE = {}; HEFTE = {}


def heft(name, url): HEFTE[name] = url; return name
def gesetz(kennung, **k): GESETZE[kennung] = k


# Was an Kopf und Fuß einer Seite wegfällt, ist meistens der Kopf des Blatts. Ist es Text, fehlt ein Stück des Gesetzes: Dann schreibt das Programm nichts.
# Was dort steht und nicht zum Gesetz gehört, nennt rand_weg.
KOPF_AM_RAND = re.compile(r'Verordnungsbl|FreistaatThüringen|VVeerroorrddnnuunnggssbbll|Rheinland-Pfalzvom|Holstein\d{4}|gegebenam|Herausgeber|Drucksache|Wahlperiode|TagderAusgabe|GB[lI]\.|Jahrgang|EUR|Euro|Mehrwertsteuer')
def am_rand(l, k): return [(s, x) for s, x in l if len(re.findall(r'[A-Za-zÄÖÜäöüß]', x)) >= 25 and not KOPF_AM_RAND.search(x) and not (k.get('rand_weg') and re.search(k['rand_weg'], x))]


def baue(kennung, still=False):
    """→ (Gesetz am Stichtag heute, [(Tag, Gesetz)] für später, offene Punkte)"""
    k = GESETZE[kennung]; offen = []
    if 'lies' in k: teile, b = k['lies'](PDF)
    else:
        l = dict(k['stamm']); teile, b = G.lies(os.path.join(PDF, l.pop('heft') + '.pdf'), **l)
    if b.get('fehlt'): offen.append(('Stammfassung', f"Buchstaben fehlen: {b['fehlt']}"))
    if not still: print(kennung, len(teile), 'Teile', b.get('zahl'), '|', '\n   '.join(x[:220] for x in b.get('hinweis', []) if 'Gliederung' not in x))
    if not still: [print('      Rand Stammfassung', s, '|', x[:140]) for s, x in b.get('rand', [])]; [print('      nur im Entwurf', s, '|', x) for s, x in b.get('links_uebergangen', [])]
    offen += [('Stammfassung', f'FEHLT am Rand der Seite {s}: {x}') for s, x in am_rand(b.get('rand', []), k)]
    g = Gesetz(teile, kennung)
    if k.get('stamm_hand'): k['stamm_hand'](g, PDF)
    spaeter = {}
    for n, a in enumerate(k.get('aenderungen', []), 1):
        a = dict(a); titel = a.pop('titel', f'Änderung {n}'); hand = a.pop('hand', {}); ohne = list(a.pop('ohne', ())); dann = a.pop('spaeter', {}); einstieg = a.pop('einstieg', None); danach = a.pop('danach', None); davor = a.pop('davor', None); bisschluss = a.pop('bisschluss', False); geprueft = a.pop('geprueft', ()); orte = a.pop('orte', None)
        if davor: davor(g)
        if 'nur' in a: a['nur'](g); print('  ', titel, '· von Hand') if not still else None; continue
        kurz = a.pop('kurz', False); baum, dok = E.anweisungen(os.path.join(PDF, a.pop('heft') + '.pdf'), **a)
        if not still: [print('      Rand', titel, s, '|', x[:140]) for s, x in G.abgeschnitten(dok)]; [print('      nur im Entwurf', titel, s, '|', x) for s, x in dok.get('nur_entwurf', [])]
        offen += [(titel, ('', f'FEHLT am Rand der Seite {s}: {x}', '')) for s, x in am_rand(G.abgeschnitten(dok), k)]
        # Ein Heft hat mehr Seiten als «seiten», oder die Überschrift danach heißt anders: Dann fehlt der Schluss der Änderung.
        if dok.get('ohne_ende') and not bisschluss: offen.append((titel, ('', 'FEHLT Ende nicht gefunden: ' + dok['ohne_ende'], '')))
        if baum.offen is not None and baum.offen not in hand: offen.append((titel, (baum.offen, 'FEHLT Zitat endet nicht', '')))
        if kurz: E.ausgeschrieben(baum)
        offen += [(titel, x) for x in verschluckt(baum) if x[0] not in hand]
        if isinstance(dann, str): dann = {dann: [x.pfad for x in baum.kinder] or ['']}  # die ganze Änderung gilt erst ab diesem Tag
        zu_spaet = [x for l in dann.values() for x in l]
        for tag, l in dann.items(): spaeter.setdefault(tag, []).append((titel, baum, dok, l, hand, einstieg))
        p = E.arbeite_ein(g, baum, dok, {x: y for x, y in hand.items() if x not in zu_spaet}, ohne + zu_spaet, einstieg, True, orte, geprueft); f = [x for x in p if x[1].startswith('FEHLT')]
        if not still: print('  ', titel, '·', len(p) - len(f), 'von', len(p)); [print('      ✗', x[0], '|', x[1][:1100], '|', x[2][:420]) for x in f]
        offen += [(titel, x) for x in f]
        if danach: danach(g)
    kuenftig = []; stand = g
    for tag in sorted(spaeter):
        stand = Gesetz(copy.deepcopy(stand.teile), kennung)
        for titel, baum, dok, l, hand, einstieg in spaeter[tag]:
            alle = [x for x in pfade(baum)]; ohne = [x for x in alle if x not in l and not any(y.startswith(x + '.') or x.startswith(y + '.') for y in l)]
            p = E.arbeite_ein(stand, copy.deepcopy(baum), dok, {x: y for x, y in hand.items() if x in l}, ohne, einstieg, False, orte); f = [x for x in p if x[1].startswith('FEHLT')]
            if not still: print('   ab', tag, titel, '·', len(p) - len(f), 'von', len(p)); [print('      ✗', x[0], '|', x[1][:900], '|', x[2][:300]) for x in f]
            offen += [(tag + ' ' + titel, x) for x in f]
        if d := E.doppelte(stand): offen.append((tag, ('–', 'FEHLT doppelt: ' + ', '.join(d), ''))); print('      ✗ doppelt', d)
        kuenftig.append((tag, stand))
    for tag, f in sorted((k.get('kuenftig_hand') or {}).items()): stand = Gesetz(copy.deepcopy((kuenftig[-1][1] if kuenftig else g).teile), kennung); f(stand); kuenftig.append((tag, stand))  # was nur eine Fußnote nennt
    return g, kuenftig, offen


def verschluckt(a):
    """Fehlt am Rand einer Seite das schließende Anführungszeichen, steht der Rest des Gesetzes im neuen Text: Anweisungen haben dort nichts zu suchen."""
    r = [(a.pfad, 'FEHLT Zitat endet nicht: ' + q.text()[-160:]) for q in a.zitate if re.search(r'(?:wird|werden) (?:wie folgt|folgende[rs]?|durch (?:das Wort|die Wörter|die Angabe)|die Wörter|das Wort|aufgehoben|gestrichen)\b', q.text())]
    # Eine Nummer mitten im Satz: Dort beginnt eine Anweisung, die sonst niemand ausführt.
    if re.search(r'(?:^|[\s.;⟧])(?:([a-z])\1{0,2}\)|\d{1,2}\.)(?=[A-ZÄÖÜ§])(?!(?:' + E.MONATE + r')\b)', a.text): r.append((a.pfad, 'FEHLT eine Nummer mitten im Satz: ' + a.text[:300]))
    for x in a.kinder: r += verschluckt(x)
    return r


def pfade(a):
    for x in a.kinder: yield x.pfad; yield from pfade(x)


def zeichen(t):
    """Im Blatt steht das untere halbe Anführungszeichen oft als Komma: ,substanziell‘ → ‚substanziell‘; und «Abs.2» ohne Abstand."""
    t = re.sub(r'(?<![A-Za-z_])(?<!_f,)((?:[A-Za-zÄÖÜäöüß]*)[Ff][li]) (?=[a-zäöüß]{2})', r'\1', t)  # «Verkehrsfl ächen»: Die Ligatur trennt das Wort; der Index in p_fi nicht.
    t = re.sub(r'\b(Abs|Nrn?|Art|Buchst|S)\.(?=\d)', r'\1. ', t); t = re.sub(r'\bBuchst\.(?=[a-z]\b)', 'Buchst. ', t); t = re.sub(r'(?<=\d\.)(?=(?:' + E.MONATE + r')\b)', ' ', t)
    return re.sub(r'(?<![\w.)]),(?=[A-Za-zÄÖÜäöü][^,‘‚]{1,90}‘)', '‚', t)


def sauber(k): return [sauber(x) if isinstance(x, list) else zeichen(x) if isinstance(x, str) and len(x) > 6 else x for x in k]
def anfang(g, pdf):
    """Manche Broschüren setzen den ersten Buchstaben eines Punkts mit Abstand («d er Nachbar»): Ein Satz beginnt nie so."""
    def um(k):
        if isinstance(k, list): return [um(x) for x in k]
        return re.sub(r'^([A-Za-zÄÖÜäöü]) (?=[a-zäöüß])', r'\1', k) if isinstance(k, str) else k
    for t in g.teile: t['inhalt'] = um(t['inhalt'])


def berichtigt(k, worte, da):
    """Silben, die das Blatt trennt («Denkma lerhalts»), und Druckfehler der Abschrift; jede Berichtigung steht in laender_<land>.py."""
    if isinstance(k, str):
        for a, b in worte.items():
            if a in k: da.add(a); k = k.replace(a, b)
        return k
    return [berichtigt(x, worte, da) for x in k] if isinstance(k, list) else {a: berichtigt(b, worte, da) for a, b in k.items()} if isinstance(k, dict) else k
UNTERSCHRIFT = re.compile(r'^(?:[A-ZÄÖÜ][a-zäöüß]+(?: \w\. ?\w\. ?\w\.)?, den \d|Das vorstehende Gesetz wird|Die verfassungsmäßigen Rechte|Der (?:Regierende Bürgermeister|\w+ische Ministerpräsident)\b|Artikel \d)')
def ohne_unterschrift(teile):
    """Hinter dem letzten Paragrafen stehen Ort, Tag und Namen, manchmal schon der nächste Artikel: Das gehört nicht zum Gesetz."""
    for t in [t for t in teile if t['nr'].startswith('§')][-1:]:
        for a in t['inhalt'][-1:]:
            i = next((i for i, k in enumerate(a[2]) if i and k[0] == 'p' and UNTERSCHRIFT.match(k[1])), None)
            if i is not None: del a[2][i:]
    return teile


def form(teile): return [{'schluessel': t['schluessel'], 'nr': t['nr'], 'titel': re.sub(r'(?<=[a-zäöüß)])\.$', '', zeichen(t['titel'])), 'gliederung': [zeichen(x) for x in t['gliederung']], 'inhalt': ordne(sauber(t['inhalt']))} for t in teile]


def schreibe(kennung):
    k = GESETZE[kennung]; g, kuenftig, offen = baue(kennung)
    if offen: raise SystemExit(f'{kennung}: {len(offen)} offen, nichts geschrieben' + ''.join('\n   ' + str(x)[:420] for x in offen if 'Zitat endet' in str(x) or 'Ende nicht' in str(x) or 'am Rand' in str(x) or x[0] == 'Stammfassung'))
    absetzen(g.teile, k.get('absetzen', ()))
    d = {'giltAb': k['giltAb'], 'stand': k['stand'], 'quelle': k['quelle'], **({'lesung': k['lesung']} if k.get('lesung') else {}), 'teile': form(ohne_unterschrift(g.teile))}
    alt = d['teile']; r = []
    for tag, s in kuenftig:  # später: nur, was sich ändert
        absetzen(s.teile, k.get('absetzen', ()), False); neu = form(s.teile); da = {t['schluessel']: t for t in alt}; anders = [t for t in neu if da.get(t['schluessel']) != t]; weg = [t['schluessel'] for t in alt if t['schluessel'] not in {x['schluessel'] for x in neu}]
        nach = {t['schluessel']: neu[i - 1]['schluessel'] if i else '' for i, t in enumerate(neu) if t['schluessel'] not in da}
        wer = (k.get('verkuendet') or {}).get(tag)
        if not wer: raise SystemExit(f'{kennung}: verkuendet[{tag}] fehlt (vom, fundstelle, titel, stand)')
        r.append({'ab': tag, **wer, 'teile': anders, **({'weg': weg} if weg else {}), **({'nach': nach} if nach else {})}); alt = neu
    if r: d['kuenftig'] = r
    da = set(); d = {a: berichtigt(b, k.get('worte', {}), da) if a in ('teile', 'kuenftig') else b for a, b in d.items()}
    if set(k.get('worte', {})) - da: raise SystemExit(f"{kennung}: steht nicht (mehr) da: {set(k['worte']) - da}")
    os.makedirs(ZIEL, exist_ok=True); p = os.path.join(ZIEL, kennung + '.json'); json.dump(ohne_trennrest(d), open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('→', p, os.path.getsize(p), 'Bytes', [x['ab'] + ': ' + ', '.join(t['nr'] for t in x['teile']) for x in r])


for p in sorted(glob.glob(os.path.join(HIER, 'laender_*.py'))):
    s = importlib.util.spec_from_file_location(os.path.basename(p)[:-3], p); m = importlib.util.module_from_spec(s); m.heft = heft; m.gesetz = gesetz; m.G = G; m.E = E; m.anfang = anfang; m.aus_text = aus_text; m.pdf = lambda h: os.path.join(PDF, h + '.pdf'); s.loader.exec_module(m)

if __name__ == '__main__':
    a = sys.argv[1:]
    if '--pdf' in a: i = a.index('--pdf'); PDF = a[i + 1]; del a[i:i + 2]
    if a[0] == '--quellen': [print(n, u) for n, u in HEFTE.items()]; sys.exit()
    if '--schau' in a:
        i = a.index('--schau'); nur = a[i + 1].split(',') if len(a) > i + 1 else None; g, kuenftig, offen = baue(a[0], True); G.zeige(g.teile, nur); print('offen:', len(offen)); [print('   ab', t, [x['nr'] for x, y in zip(s.teile, g.teile) if x != y][:20]) for t, s in kuenftig]; sys.exit()
    for x in (a if a != ['alle'] else list(GESETZE)): schreibe(x)
