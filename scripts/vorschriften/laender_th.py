"""Thüringen: Gesetz- und Verordnungsblatt für den Freistaat Thüringen, Parlamentsdokumentation des Landtags (parldok.thueringer-landtag.de)."""
D = 'https://parldok.thueringer-landtag.de/ParlDok/dokument/'
heft('th-gvbl-2024-09', D + '98016'); heft('th-gvbl-2026-06', D + '108471')

def anlage_thuerbo(g, pdf):
    """Der Titel der Anlage steht im Blatt unter dem Verweis."""
    t = g.teil('anlage'); k = t['inhalt'][0][2]
    if t['titel'] or k[0][1] != '(zu § 67 Abs. 3 Nr. 3, § 68 Abs. 1 Nr. 1 und § 100 Abs. 5 Satz 1)' or k[1][1] != 'Leitlinien zu Ausbildungsinhalten': raise SystemExit('Anlage: ' + str(k)[:300])
    t['titel'] = k[1][1] + ' ' + k[0][1]; del k[:2]


gesetz('th-thuerbo', rand_weg=r'^HinweisezumAusfüllen', giltAb='2026-07-24', stand='vom 2. Juli 2024 (GVBl. S. 298), geändert durch Artikel 7 des Gesetzes vom 6. Juli 2026 (GVBl. S. 150)', quelle='Gesetz- und Verordnungsblatt für den Freistaat Thüringen 2024 Nr. 9 und 2026 Nr. 6 (Thüringer Landtag)',
    stamm=dict(heft='th-gvbl-2024-09', seiten=(20, 64), ab=r'^Thüringer Bauordnung \(ThürBO\)', bis=r'^Erfurt, den'), stamm_hand=anlage_thuerbo,
    aenderungen=[dict(titel='Artikel 7 des Gesetzes vom 6. Juli 2026', heft='th-gvbl-2026-06', seiten=(6, 14), ab=r'^Änderung der Thüringer Bauordnung$', bis=r'^Artikel 8$', spaeter={'2027-01-20': ['1.a', '1.b.aa', '15'], '2028-04-04': ['5.b.bb', '9.b']})],
    verkuendet={t: dict(vom='2026-07-06', fundstelle='GVBl. S. 150', titel='Gesetz vom 6. Juli 2026, Artikel 7') for t in ('2027-01-20', '2028-04-04')})

Q = 'Gesetz- und Verordnungsblatt für den Freistaat Thüringen (Thüringer Landtag)'; K = dict(kopf=76); KG = dict(kopf=76, gerade=True)
for n in ('1992-031-7426', '1995-009-11814', '1997-013-15198', '2006-005-26818', '2010-005-37322', '2010-010-38739', '2014-005-52867', '2015-010-56799', '2015-011-56823', '2016-003-57806', '2018-006-67333', '2024-009-98016', '2026-003-106483'): heft('th-' + n, D + n.rpartition('-')[2])

import re


def teil_anlage(n, titel, bezug, inhalt): return {'schluessel': f'anlage-{n}', 'nr': f'Anlage {n}', 'titel': f'{titel} ({bezug})', 'gliederung': [], 'inhalt': [['a', '', inhalt]]}


def verarbeiten(g):
    """§ 15 Abs. 4 Satz 5: «Sie dürfen personenbezogene Daten über Bewohner nicht verarbeiten.»"""
    k = g._knoten('15/4')[-1]; s = re.split(r'(?<=[a-zäöüß)]\.) (?=[A-ZÄÖÜ])', k[1])
    if not s[-1].startswith('Sie dürfen personenbezogene Daten'): raise SystemExit('§ 15 Abs. 4: ' + s[-1])
    s[-1] = 'Sie dürfen personenbezogene Daten über Bewohner nicht verarbeiten.'; k[1] = ' '.join(s)


def abgasanlagen(g):
    n = 0
    for t in g.teile:
        for i, x in enumerate(t['gliederung']):
            if 'Schornsteinen' in x: t['gliederung'][i] = x.replace('Schornsteinen', 'Abgasanlagen'); n += 1
    if not n: raise SystemExit('Vierter Abschnitt: kein Wort «Schornsteinen»')


def lueftung(g):
    """§ 8 Abs. 2 Nr. 1: Der bisherige Buchstabe g wird h, aus seinem Komma wird «und»."""
    p = next(x for x in g._punkt('8/2', '1')[1][1] if x[0] == 'l')[1][-1]
    if not p[1][0][1].endswith('Lüftungsanlagen,'): raise SystemExit('§ 8 Abs. 2 Nr. 1: ' + p[1][0][1])
    p[0] = 'h)'; p[1][0][1] = p[1][0][1][:-1] + ' und'


def anlagen_bauvorlvo(g):
    """Anlage 1 (Dateien) steht am Schluss der Verordnung von 2026, mit einer Tabelle ohne Linien; der Kriterienkatalog ist die Anlage 2 von 2010, 2026 an zwei Stellen geändert.
    Anlage 3 (früher 1) zeichnet nur Zeichen und Farben vor."""
    import pdfplumber
    l, dok = E.lies_zeilen(pdf('th-2026-003-106483'), (7, 7), r'^\(zu § 2 Abs\. 3\)$', None, spalten=1, kopf=76); titel = [z.text for z in l[:2]]; eins = G.nummern(l[2:], dok); zeilen = []; art = ''
    with pdfplumber.open(pdf('th-2026-003-106483')) as d:
        for n in (8, 9, 10):
            s = d.pages[n - 1]; w = [x for x in s.extract_words(extra_attrs=['fontname']) if 110 < x['top']]; reihen = {}
            for x in w: reihen.setdefault(round(x['bottom'] / 3), []).append(x)
            for k in sorted(reihen):
                r = sorted(reihen[k], key=lambda x: x['x0']); li = ' '.join(x['text'] for x in r if x['x0'] < s.width * .57); re_ = ' '.join(x['text'] for x in r if x['x0'] >= s.width * .57)
                if li.startswith('13. Die bisherige'): break
                if re.match(r'(Kennnummern mit|\(zu Nummer 3|Anhang)', li) or re_ in ('Anhang', '(zu Nummer 3 Buchst. a Satz 1)'): continue
                if re.match(r'\d\d_', li): zeilen.append([li, re_])
                elif re.match(r'\d\. ', li): zeilen.append([li, None])
                elif li and zeilen: zeilen[-1][0] += (' ' if not zeilen[-1][0].endswith('-') else '') + li
                if re_ and not re.match(r'\d\d_', li) and zeilen: zeilen[-1][1] = ((zeilen[-1][1] or '') + ' ' + re_).strip()
            else: continue
            break
    glatt = lambda x: re.sub(r'(?<=[a-zäöüß])- (?=[a-zäöüß])', '', re.sub(r'Aufga- be', 'Aufgabe', x or '')).replace('“', '') if x and x.endswith('“') else re.sub(r'(?<=[a-zäöüß])- (?=[a-zäöüß])', '', x or '')
    tab = ['t', [[['Kennnummer mit textlicher Beschreibung', 1, 1], ['Anmerkungen', 1, 1]]], [[[glatt(a), 2, 1]] if b is None else [[glatt(a), 1, 1], [glatt(b), 1, 1]] for a, b in zeilen]]
    inhalt = [x for a in eins for x in (a[2] if a[0] == 'a' else [a])]; g.teile.append(teil_anlage(1, ' '.join(titel).rstrip(), 'zu § 2 Abs. 3', [*inhalt, ['p', 'Anhang: Kennnummern mit textlicher Beschreibung für Dateinamen (zu Nummer 3 Buchst. a Satz 1)'], tab]))


def kriterien(g):
    l, dok = E.lies_zeilen(pdf('th-2010-005-37322'), (30, 30), r'^Kriterienkatalog$', None, spalten=1, kopf=76); k = G.nummern(l, dok); g.teile.append(teil_anlage(2, 'Kriterienkatalog', 'zu § 3 Abs. 1 Nr. 4, § 4 Abs. 1 Nr. 3 und § 14 Abs. 2', [x for a in k for x in (a[2] if a[0] == 'a' else [a])]))
    g.ersetze('anlage-2', 'Flachgründung entsprechend DIN 1054', 'Flächengründung entsprechend DIN EN 1997-1:2009-09 mit dem nationalen Anhang und DIN 1054:2021-04')
    g.teile.append(teil_anlage(3, 'Zeichen und Farben für Bauvorlagen', 'zu § 7 Abs. 5 und § 8 Abs. 4', [['p', 'Die Zeichen und Farben stehen im Gesetz- und Verordnungsblatt 2010, S. 133.']]))


gesetz('th-garvo', giltAb='1995-05-12', absetzen=[('6', 'Baustoffen bestehen. Bei Großgaragen dürfen Verkleidungen')], stand='vom 28. März 1995 (GVBl. S. 185)', quelle=Q,
    stamm=dict(heft='th-1995-009-11814', seiten=(1, 7), ab=r'^Vom 28\. März 1995$', bis=r'^Erfurt, den 28\. März 1995', **K))
gesetz('th-vkvo', giltAb='1997-07-18', stand='vom 13. Juni 1997 (GVBl. S. 242)', quelle=Q,
    stamm=dict(heft='th-1997-013-15198', seiten=(2, 7), ab=r'^Vom 13\. Juni 1997$', bis=r'^Erfurt, den 13\. Juni 1997', **K))
gesetz('th-bauvorlvo', worte={'Aufga-be': 'Aufgabe'}, giltAb='2026-04-01', stand='vom 23. März 2010 (GVBl. S. 129), zuletzt geändert durch Verordnung vom 24. Februar 2026 (GVBl. S. 84)', quelle=Q,
    stamm=dict(heft='th-2010-005-37322', seiten=(25, 34), ab=r'^Vom 23\. März 2010$', bis=r'^Erfurt, den 23\. März 2010', **K),
    aenderungen=[dict(titel='02.12.2015', heft='th-2015-010-56799', seiten=(32, 33), ab=r'^zur Änderung der Thüringer Bauvorlagenverordnung$', bis=r'^Artikel 2$', **KG),
        dict(titel='02.07.2024 Artikel 59', heft='th-2024-009-98016', seiten=(16, 17), ab=r'^Änderung der Thüringer Bauvorlagenverordnung$', bis=r'^Artikel 60$', **KG),
        dict(titel='24.02.2026', heft='th-2026-003-106483', seiten=(4, 6), ab=r'^zur Änderung der Thüringer Bauvorlagenverordnung$', bis=r'^12\. Der bisherigen Anlage 1', danach=lambda g: (anlagen_bauvorlvo(g), kriterien(g)),
            hand={'4.b': lambda g: g.ersetze('7/3', 'Telekommunikation und Rohrleitungen, die dem Ferntransport von Stoffen dienen sowie', 'Telekommunikation dienen, und Rohrleitungen, die dem Ferntransport von Stoffen dienen, sowie'), '5.a.dd': lueftung,
                '5.b': lambda g: g.ersetze('8/2', 'die Wandhöhe', 'das senkrechte Maß der Außenwand')}, **K)])
gesetz('th-wtg', giltAb='2024-07-19', stand='vom 10. Juni 2014 (GVBl. S. 161), zuletzt geändert durch Artikel 54 des Gesetzes vom 2. Juli 2024 (GVBl. S. 277)', quelle=Q,
    stamm=dict(heft='th-2014-005-52867', seiten=(5, 17), ab=r'^Vom 10\. Juni 2014$', bis=r'^Erfurt, den 10\. Juni 2014', **K),
    aenderungen=[dict(titel='06.06.2018 Artikel 32', heft='th-2018-006-67333', seiten=(40, 41), ab=r'^Artikel 32$', bis=r'^Artikel 33$', hand={'': verarbeiten}, **KG),
        dict(titel='02.07.2024 Artikel 54', heft='th-2024-009-98016', seiten=(16, 16), ab=r'^Artikel 54$', bis=r'^Artikel 55$', **KG)])
gesetz('th-nrg', worte={'Grundstükke geplante': 'Grundstücke geplante'}, lesung=2, giltAb='2016-03-31', stand='vom 22. Dezember 1992 (GVBl. S. 599), zuletzt geändert durch Gesetz vom 8. März 2016 (GVBl. S. 149)', quelle=Q,
    stamm=dict(heft='th-1992-031-7426', seiten=(1, 10), ab=r'^Vom 22\. Dezember 1992$', bis=r'^Erfurt, den 22\. Dezember 1992', **K),
    aenderungen=[dict(titel='09.03.2006 Artikel 1', heft='th-2006-005-26818', seiten=(1, 3), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand={'1': lambda g: None, '7': abgasanlagen, '4.b.bb': lambda g: g.ersetze('10/3', 'Rohbauabnahme', 'Fertigstellung des Rohbaus')}, **KG),
        dict(titel='09.09.2010 Artikel 11', heft='th-2010-010-38739', seiten=(8, 9), ab=r'^Änderung des Thüringer Nachbarrechtsgesetzes$', bis=r'^Artikel 12$', **KG),
        dict(titel='21.12.2015', heft='th-2015-011-56823', seiten=(21, 22), ab=r'^Erstes Gesetz zur Änderung des Thüringer Nachbarrechtsgesetzes$', bis=r'^Artikel 2$', **KG),
        dict(titel='08.03.2016', heft='th-2016-003-57806', seiten=(1, 3), ab=r'^Zweites Gesetz zur Änderung des Thüringer Nachbarrechtsgesetzes$', bis=r'^Artikel 2$', **KG)])
