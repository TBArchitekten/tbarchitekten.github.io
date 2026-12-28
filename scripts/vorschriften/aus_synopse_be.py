#!/usr/bin/env python3
"""Die Bauordnung für Berlin aus der Gegenüberstellung der Obersten Bauaufsicht, in die Form des Werkzeugs «Vorschriften» (25.12.2026, Claude).

  python3 -I scripts/vorschriften/aus_synopse_be.py <synopse.pdf> [--schau | --text]   → vorschriften-texte/be-bauobln.json

Das Portal des Landes schließt das automatische Lesen aus. Die Senatsverwaltung stellt nach jeder Änderung das ganze Gesetz in zwei Spalten bereit, alt und
geändert; gelesen wird die rechte. Jede Zeile der Tabelle ist ein Absatz, eine Nummer oder ein Buchstabe. Was erst später gilt, steht in Klammern angekündigt
darunter und wird hier eine Fußnote. Am Ende zählt das Programm nach: Jeder Buchstabe der Spalte muss im Ergebnis stehen oder als weggelassen genannt sein.
Die Synopse nennt sich selbst eine unverbindliche Arbeitshilfe; das steht deshalb beim Gesetz."""
import json, os, re, sys
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pdfplumber
from aus_pdf import MIT_STRICH, ZIEL, text_von, verbinde, zeige, zeilen
from ordnen import absetzen, ohne_trennrest, ordne

STAND = 'vom 29. September 2005 (GVBl. S. 495), zuletzt geändert durch Artikel 1 und 5 des Gesetzes für einfaches Bauen vom 9. Juli 2026 (GVBl. S. 692)'
QUELLE = 'Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin, Oberste Bauaufsicht: Synopse, unverbindliche Arbeitshilfe'
SPAETER = re.compile(r'^\(Fassung (?:der |des )?(.+?), die am (\d\d\.\d\d\.\d{4}) in Kraft tritt:\)$')
GLIED = re.compile(r'^(?:Erster|Zweiter|Dritter|Vierter|Fünfter|Sechster|Siebter|Siebenter|Achter|Neunter|Zehnter) (Teil|Abschnitt)$')
# Was in der Quelle offensichtlich verrutscht ist: ein Leerzeichen im Wort wird geschlossen, an der zweiten Stelle steht eine Fußnote; der Text bleibt.
IM_WORT = {'raumab schließenden': 'raumabschließenden', 'nach Satz 1durch': 'nach Satz 1 durch'}
# Einige Stellen der Synopse sind verrutscht (eine stehen gebliebene Seitenzahl, ein offener Platzhalter, Schreibfehler). Dort gilt das Gesetz- und Verordnungsblatt: 2026 S. 692, 2024 S. 614, 2023 S. 475.
ABSETZEN = [('39', 'sein; Fahrschachtwände aus brennbaren Baustoffen'), ('26', 'entsprechen.')]  # Der Satz geht nach der Aufzählung weiter.
NACH_DEM_GESETZBLATT = [
    ('69', '2', 'des 15 Baugesetzbuchs in der Fassung vom 7. November 1999 (GVBl. S. 578), das zuletzt durch Gesetz vom [einsetzen: Ausfertigungsdatum und Fundstelle dieses Gesetzes] geändert worden ist',
     'des Baugesetzbuchs in der Fassung der Bekanntmachung vom 7. November 1999 (GVBl. S. 578), das zuletzt durch Artikel 3 des Gesetzes vom 9. Juli 2026 (GVBl. S. 692) geändert worden ist'),
    ('66', '', 'nach 65 Absatz 3 Nummer 1 gilt', 'nach § 65 Absatz 3 Nummer 1 gilt'),
    ('66', '1', 'die Berechtigung zu Erstellung der bautechnischen Nachweise nur für die dort in den Buschstaben', 'die Berechtigung zur Erstellung der bautechnischen Nachweise nur für die dort in den Buchstaben'),
    ('65b', 'titel', 'Antragstellerinnen und Antragstellerantragsteller', 'Antragstellerinnen und Antragsteller'),
    ('80', 'titel', 'Nutzungsuntersagung,', 'Nutzungsuntersagung')]
rein = lambda t: re.sub(r'[^A-Za-zÄÖÜäöüß0-9]', '', re.sub(r'⟨\d+⟩|[⁰¹²³⁴-⁹₀-₉]', '', t))


def nach_dem_gesetzblatt(teile):
    for par, absatz, alt, neu in NACH_DEM_GESETZBLATT:
        t = next(t for t in teile if t['schluessel'] == par); n = 0
        if absatz == 'titel': n = t['titel'].count(alt); t['titel'] = t['titel'].replace(alt, neu)
        def geh(k):
            nonlocal n
            for i, x in enumerate(k):
                if isinstance(x, list): geh(x)
                elif isinstance(x, str) and alt in x: n += x.count(alt); k[i] = x.replace(alt, neu)
        for a in t['inhalt']:
            if not absatz or a[1] == absatz: geh(a[2])
        if n != 1: raise SystemExit(f'§ {par}: «{alt[:60]}» steht {n}-mal da')


def zellen(pdf):
    """Die rechte Spalte als Folge von Zellen: [Seite, Zeilen]. Eine Zelle, die über die Seite geht, bleibt eine."""
    r = []; begonnen = False
    for nr, s in enumerate(pdf.pages, 1):
        waag = sorted({round(x['top']) for x in s.rects if x['height'] < 2 and x['x0'] > s.width / 2 - 5 and x['width'] > 180})
        if len(waag) < 2: continue
        mitte = min(x['x0'] for x in s.rects if x['height'] < 2 and x['x0'] > s.width / 2 - 5 and x['width'] > 180); grenzen = [waag[0]] + [b for a, b in zip(waag, waag[1:]) if b - a > 3]; erste = True
        for a, b in zip(grenzen, grenzen[1:]):
            z = zeilen([c for c in s.chars if c['x0'] >= mitte - 2 and a - 1 <= (c['top'] + c['bottom']) / 2 <= b + 1], nr)
            if not z: continue
            if not begonnen and not any(x.text == 'Abschnitt' or re.match(r'§ 1$', x.text) for x in z): pass
            geht_weiter = erste and r and not z[0].fett and not re.match(r'(\(\d+[a-z]?\)|\d{1,2}[a-z]?\.|[a-z]\)|([a-z])\2\)|⟨\d+⟩|\(Fassung|§ )', z[0].text) and not r[-1][1][-1].fett and not re.search(r'[.;:]$', r[-1][1][-1].text)
            if geht_weiter: r[-1][1].extend(z)
            else: r.append([nr, z])
            erste = False
    return r


def satznummern(x):
    """Hochgestelltes am Satzanfang wird zur Satznummer; auch eine Ziffer in normaler Größe, wenn sie auf die vorige folgt («… führt. 2Zu Gebäuden»)."""
    for a, b in IM_WORT.items(): x = x.replace(a, b)
    x = re.sub(r'(^|[ .;:])([¹²³⁴-⁹])(?=[A-ZÄÖÜ§„])', lambda m: m[1] + '⟨' + str('⁰¹²³⁴⁵⁶⁷⁸⁹'.index(m[2])) + '⟩', x)
    x = re.sub(r'(?<=[.;:] )([2-9])(?=[A-ZÄÖÜ][a-zäöüß])', lambda m: f'⟨{m[1]}⟩' if f'⟨{int(m[1]) - 1}⟩' in x[:m.start()] else m[1], x)
    return re.sub(r'(?<=[.;:])⟨(?=\d+⟩)', ' ⟨', x)


def stuecke(z):
    """Mehrere Nummern in einer Zelle werden getrennt: Eine neue beginnt am Rand und folgt auf die vorige; die erste folgt auf einen offenen Satz."""
    r = []; n = re.compile(r'(\d{1,2})\. ?(?=[A-Za-zÄÖÜäöü])|([a-z])\) ')
    for x in z:
        m = n.match(x.text); v = n.match(r[-1][0].text) if r else None
        if r and (x.text.startswith('(Fassung ') or SPAETER.match(verbinde([y.text for y in r[-1]]))): r.append([x]); continue
        if m and r and (m[1] == '1' or m[2] == 'a') and not re.search(r'(?:[.;]|(?:Nr\.|Nummer|Nummern|Satz|Sätze|Absatz|Abs\.|§|§§|Buchstabe|Artikel|Art\.|und|oder|bis))$', r[-1][-1].text): r.append([x]); continue
        if m and v and (m[1] and v[1] and int(m[1]) == int(v[1]) + 1 or m[2] and v[2] and ord(m[2]) == ord(v[2]) + 1): r.append([x]); continue
        if r: r[-1].append(x)
        else: r.append([x])
    return r


def lies(datei):
    MIT_STRICH.clear(); weg = []; hinweis = []
    with pdfplumber.open(datei) as pdf:
        l = zellen(pdf)
        for _, z in l:
            for x in z: MIT_STRICH.update(w.lower() for w in re.findall(r'(?<![\w-])[A-Za-zäöüÄÖÜß]{3,}-[a-zäöüß]{3,}(?![\w-])', x.text))
    # Das Gesetz beginnt mit dem letzten «§ 1», das allein in seiner Zelle steht; davor stehen Übersicht und Inhalt.
    ab = max(i for i, (_, z) in enumerate(l) if len(z) == 1 and z[0].text == '§ 1' and z[0].fett); i = ab
    while l[i - 1][1][0].fett and len(l[i - 1][1]) < 3 and i > 0 and not l[i - 1][1][0].text.startswith('§'): i -= 1
    weg += [f'S. {s}: ' + verbinde([x.text for x in z]) for s, z in l[:i]]
    teile = []; pfad = []; glied = None; t = None; a = None; liste = []; frist = None; soll = Counter(); schon = set()

    def punkt(tiefe, marke, inhalt):
        nonlocal liste
        liste = liste[:tiefe - 1]; ziel = liste[-1][1] if liste else a[2]
        # «1. es a) im Geltungsbereich …», darunter «b) …»: Der erste Buchstabe steht mitten in der Zeile.
        if marke == 'b)' and (not ziel or ziel[-1][0] != 'l') and ziel and ziel[-1][0] == 'p' and (m := re.match(r'(.*?)(?:^| )a\) (.*)$', ziel[-1][1])):
            if m[1]: ziel[-1][1] = m[1]
            else: ziel.pop()
            ziel.append(['l', [['a)', [['p', m[2]]]]]])
        if len(liste) < tiefe - 1: hinweis.append(f"{t['nr']}: {marke} ohne Nummer darüber")
        if not ziel or ziel[-1][0] != 'l': ziel.append(['l', []])
        p = [marke, [['p', inhalt]] if inhalt else []]; ziel[-1][1].append(p); liste.append(p)

    folge = [(s, z, verbinde([x.text for x in z])) for s, z in l[i:]]
    def gehoert_zur_nummer(k):
        """Steht zwischen Nr. 2 und Nr. 3 noch ein Satzteil, gehört er zu Nr. 2."""
        n = re.match(r'(\d+)', liste[0][0]) if liste else None
        for _, z, x in folge[k + 1:k + 6] if n else []:
            if m := re.match(r'(\d{1,2})\. ?(?=[A-Za-zÄÖÜäöü])', x): return int(m[1]) == int(n[1]) + 1
            if z[0].fett or re.match(r'\(\d|⟨', x): return False
        return False

    for k, (s, z, ganz) in enumerate(folge):
        if z[0].fett and GLIED.match(ganz): glied = ganz; t = None; soll.update(rein(ganz)); continue
        if glied and z[0].fett:  # die Überschrift des Teils oder Abschnitts
            stufe = 1 if glied.endswith('Teil') else 2; pfad = [x for x in pfad if (1 if ' Teil ' in x else 2) < stufe] + [glied + ' ' + ganz]; glied = None; soll.update(rein(ganz)); continue
        m = re.fullmatch(r'§ ?(\d+ ?[a-z]?)', ganz) if z[0].fett else None
        if m:
            n = m[1].replace(' ', ''); t = {'schluessel': n, 'nr': '§ ' + n, 'titel': '', 'gliederung': list(pfad), 'inhalt': []}; soll.update(rein(ganz)); a = None; liste = []; frist = None
            if n in schon: hinweis.append(f'§ {n} doppelt')
            schon.add(n); teile.append(t); continue
        if m := re.match(r'Anlage (\(zu §.+\))$', ganz):  # am Schluss: Der Bezug steht vorn im Titel, die Überschrift in der nächsten Zelle
            t = {'schluessel': 'anlage', 'nr': 'Anlage', 'titel': m[1], 'gliederung': [], 'inhalt': [], 'offen': True}; soll.update(rein(ganz)); a = None; liste = []; teile.append(t); continue
        if t is None: weg.append(f'S. {s}: {ganz}'); continue
        if t.pop('offen', False): t['titel'] += ' ' + ganz; soll.update(rein(ganz)); continue
        if not t['titel'] and z[0].fett: t['titel'] = ganz; soll.update(rein(ganz)); continue
        for st in stuecke(z):
            x = satznummern(verbinde([y.text for y in st])); soll.update(rein(x)); f = SPAETER.match(x)
            if f: frist = [f[1], f[2]]; soll.subtract(rein(x)); weg.append(f'S. {s}: {x}'); continue
            if frist:  # die künftige Fassung der Stelle, die eben dastand; ihr Zeichen («8.», «d)») steht schon in der Ankündigung
                kopf = f'Ab {frist[1]} lautet {frist[0]}: '; marke = re.match(r'(\d+\.|[a-z]\)) |', x)[0]; soll.update(rein(kopf)); soll.subtract(rein(marke))
                t['noten'] = t.get('noten', []) + [(a, ['f', kopf + x[len(marke):]])]; frist = None; continue
            m = re.match(r'\(?(\d+[a-z]?)\)\s*(.*)$', x)  # «3)» ist ein Druckfehler der Quelle
            if m and (x[0] == '(' or a and a[1].isdigit() and m[1] == str(int(a[1]) + 1)):
                a = ['a', m[1], []]; t['inhalt'].append(a); liste = []
                if m[2]: a[2].append(['p', m[2]])
                continue
            if a is None: a = ['a', '', []]; t['inhalt'].append(a); liste = []
            if m := re.match(r'(\d{1,2}[a-z]?\.) ?(?=[A-Za-zÄÖÜäöü„§(])(.*)$', x): punkt(1, m[1], m[2])
            elif m := re.match(r'(([a-z])\2\))\s+(.*)$', x): punkt(3, m[1], m[3])
            elif m := re.match(r'([a-z]\))\s+(.*)$', x): punkt(2 if liste and liste[0][0][0].isdigit() else 1, m[1], m[2])
            elif liste and x[0] != '⟨' and (gehoert_zur_nummer(k) or liste[0][1] and text_von(liste[0][1][-1]).endswith(':')): liste[0][1].append(['p', x]); liste = liste[:1]
            else: a[2].append(['p', x]); liste = []
    for t in teile:
        for a, n in t.pop('noten', []): a[2].append(n)
    ist = Counter(rein(' '.join(' '.join([t['nr'], t['titel'], *[text_von(k) for k in t['inhalt']]]) for t in teile)))
    for g in dict.fromkeys(g for t in teile for g in t['gliederung']): ist.update(rein(g))
    fehlt = {c: soll[c] - ist[c] for c in soll if soll[c] > ist[c]}
    nach_dem_gesetzblatt(teile)  # erst nach dem Zählen: Diese Wörter stehen nicht in der Synopse
    absetzen(teile, ABSETZEN); [ordne(t['inhalt']) for t in teile]
    return teile, weg, hinweis, sum(soll.values()), fehlt


if __name__ == '__main__':
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    teile, weg, hinweis, zahl, fehlt = lies(sys.argv[1])
    if '--schau' in sys.argv:
        print(f'be-bauobln: {len(teile)} Teile, {zahl} Zeichen, fehlen {fehlt or 0}; weg {len(weg)}'); [print('  !', h) for h in hinweis[:30]]
        for t in teile: print(f"  {t['nr']:<7} {t['titel'][:90]:<90} {len(t['inhalt'])} {' › '.join(t['gliederung'])[:70]}")
    elif '--text' in sys.argv:
        for t in teile: print('\n##', t['nr'], t['titel'], '·', ' › '.join(t['gliederung'])); zeige(t['inhalt'], 0)
    else:
        if fehlt or hinweis: raise SystemExit(f'Nicht geschrieben: {fehlt} {hinweis}')
        json.dump({'giltAb': '2026-07-23', 'stand': STAND, 'quelle': QUELLE, 'lesung': 2, 'teile': ohne_trennrest(teile)}, open(os.path.join(ZIEL, 'be-bauobln.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
