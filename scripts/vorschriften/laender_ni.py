"""Niedersachsen: Niedersächsisches Gesetz- und Verordnungsblatt, bis 2023 auf niedersachsen.de, seit 2024 auf verkuendung-niedersachsen.de."""
A = 'https://www.niedersachsen.de/download/'; V = 'https://www.verkuendung-niedersachsen.de/api/ndsgvbl/'
for n, u in {'ni-2012-05': '66625/Nds._GVBl._Nr._5_2012_vom_12.04.2012_S._46-73.pdf', 'ni-2014-14': '89328/Nds._GVBl._Nr._14_2014_vom_29.07.2014_S._205-224.pdf', 'ni-2017-06': '117519/Nds._GVBl._Nr._6_2017_vom_20.04.2017_S._97-119.pdf',
    'ni-2017-19': '123186/Nds._GBVl._Nr._19_2017_vom_29.09.2017_S._320-375.pdf', 'ni-2018-12': '136170/Nds._GVBl._Nr._12_2018_vom_20.09.2018_S._189-201.pdf', 'ni-2019-08': '144204/Nds._GVBl._Nr._8_2019_vom_23.05.2019_S._87-107.pdf',
    'ni-2020-27': '157219/Nds._GVBl._Nr._27_2020_vom_17.07.2020_S._235-258.pdf', 'ni-2020-40': '160851/Nds._GVBl._Nr._40_2020_vom_17.11.2020_S._383-394.pdf', 'ni-2021-43': '176743/Nds._GVBl._Nr._43_2021_vom_16.11.2021_S._731-753.pdf',
    'ni-2022-21': '186552/Nds._GVBl._Nr._21_2022_vom_5._Juli_2022_S._375-422.pdf', 'ni-2022-33': '188501/Nds._GVBl._Nr._33_2022_vom_30.09.2022_S._575-613.pdf', 'ni-2023-11': '196515/Nds._GVBl._Nr._11_2023_vom_27.06.2023_S._105-120.pdf',
    'ni-2023-25': '202386/Nds._GVBl._Nr._25_2023_vom_19.12.2023_S._287-340.pdf', 'ni-2004-32': '66052/Nds._GVBl._Nr._32_2004_vom_16.11.2004_S._425-456.pdf', 'ni-2005-09': '66074/Nds._GVBl._Nr._09_2005_vom_29.04.2005_S._109-128.pdf',
    'ni-2006-07': '66104/Nds._GVBl._Nr._07_2006_vom_02.03.2006_S._75-90.pdf', 'ni-2012-21': '71466/Nds._GVBl._Nr._21_2012_vom_04.10.2012_S._373-392.pdf', 'ni-2012-26': '72743/Nds._GVBl._Nr._26_2012_vom_16.11.2012_S._427-441.pdf',
    'ni-2019-17': '148356/Nds._GVBl._Nr._17_2019_vom_01.10.2019_S._271-286.pdf', 'ni-2021-44': '177265/Nds._GVBl._Nr._44_2021_vom_26.11.2021_S._755-817.pdf', 'ni-2022-18': '186551/Nds._GVBl._Nr._18_2022_vom_27.05.2022_S._335-358.pdf',
    'ni-2023-07': '195040/Nds._GVBl._Nr._7_2023_vom_04.05.2023_S._61-67.pdf', 'ni-2023-18': '199212/Nds._GVBl._Nr._18_2023_vom_19.09.2023_S._201-215.pdf'}.items(): heft(n, A + u)
for j, nr in ((2024, 51), (2024, 119), (2025, 52), (2026, 67), (2026, 128)): heft(f'ni-{j}-{nr:03d}', f'{V}{j}/{nr}/0/nds-gvbl-{j}-{nr}.pdf')
Q = 'Niedersächsisches Gesetz- und Verordnungsblatt (niedersachsen.de, verkuendung-niedersachsen.de)'
E1 = dict(spalten=1, kopf=50, fuss=50, klein=9.6); E2 = dict(kopf=42, fuss=48)

import os, re


def anhang_nbauo(g, pdf):
    """Der Anhang (zu § 60 Abs. 1) zählt mit 1.1, 1.2 …; seine Übersicht wiederholt nur die Überschriften."""
    l, dok = E.lies_zeilen(os.path.join(pdf, 'ni-2012-05.pdf'), (2, 32), r'^Vom 3\. April 2012$', r'^(Verlag: |Lieferbar)', ohne=(r'^Herausgegeben von',), **E2); i = max(k for k, z in enumerate(l) if z.text == 'Anhang'); l = l[i + 1:]
    i = [k for k, z in enumerate(l) if z.text.startswith('1. Gebäude')][-1]; g.teile.append({'schluessel': 'anhang', 'nr': 'Anhang', 'titel': 'Verfahrensfreie Baumaßnahmen (zu § 60 Abs. 1)', 'gliederung': [], 'inhalt': G.nummern(l[i:], dok)})


def saetze_70a(g, a):
    """Die neuen Sätze 2 und 3 stehen vor dem bisherigen Satz 4, die bisherigen Sätze 2 und 3 rücken hinter ihn (sie werden Sätze 6 und 7)."""
    p = g.teil('70a')['inhalt'][0][2][-1]; s = re.split(r'⟨\d+⟩', p[1]); neu = re.split(r'⟨\d+⟩', a.zitate[0].text())[1:]  # s[0]: Schluss von Satz 1, s[1] ist Satz 2
    if len(s) != 6 or len(neu) != 2: raise SystemExit(f'§ 70a: {len(s)} Sätze, {len(neu)} neue')
    p[1] = ' '.join([s[0].strip()] + [f'⟨{n}⟩{x.strip()}' for n, x in enumerate([*neu, s[3], s[1], s[2], s[4], s[5]], 2)])


gesetz('ni-nbauo', lesung=1, worte={'Berufsbezeichnung,Innenarchitektin‘ oder,Innenarchitekt‘': 'Berufsbezeichnung ‚Innenarchitektin‘ oder ‚Innenarchitekt‘', 'veröffentlichten,Muster-Verwaltungsvorschriften': 'veröffentlichten ‚Muster-Verwaltungsvorschriften'}, giltAb='2026-12-17', stand='vom 3. April 2012 (Nds. GVBl. S. 46), zuletzt geändert durch Artikel 1 des Gesetzes vom 14. Dezember 2026 (Nds. GVBl. 2026 Nr. 128)', quelle=Q,
    stamm=dict(heft='ni-2012-05', seiten=(2, 32), ab=r'^Vom 3\. April 2012$', bis=r'^Hannover, den', **E2), stamm_hand=anhang_nbauo,
    aenderungen=[
        dict(titel='23.07.2014 Artikel 2', heft='ni-2014-14', seiten=(1, 3), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 3$', **E2),
        dict(titel='06.04.2017 § 4', heft='ni-2017-06', seiten=(18, 23), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^§ ?5$', **E2),
        dict(titel='25.09.2017 Artikel 2 (S. 322)', heft='ni-2017-19', seiten=(3, 18), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 3$', **E2),
        dict(titel='25.09.2017 (S. 338)', heft='ni-2017-19', seiten=(18, 24), ab=r'^zur Änderung der Niedersächsischen Bauordnung', bis=r'^Artikel 2$', **E2),
        dict(titel='12.09.2018', heft='ni-2018-12', seiten=(2, 14), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E2),
        dict(titel='20.05.2019 Artikel 3 § 18', heft='ni-2019-08', seiten=(1, 24), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^§ ?19$', **E2),
        dict(titel='15.07.2020 Artikel 7', heft='ni-2020-27', seiten=(10, 18), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 8$', **E2),
        dict(titel='10.11.2020 Artikel 1', heft='ni-2020-40', seiten=(1, 6), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', **E2),
        dict(titel='10.11.2021 Artikel 1', heft='ni-2021-43', seiten=(1, 12), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', **E2),
        dict(titel='28.06.2022 Artikel 3', heft='ni-2022-21', seiten=(16, 22), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 4$', **E2),
        dict(titel='22.09.2022 Artikel 8', heft='ni-2022-33', seiten=(5, 10), ab=r'^Artikel 8$', bis=r'^Artikel 9$', **E2),
        dict(titel='21.06.2023 Artikel 1', heft='ni-2023-11', seiten=(1, 8), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', **E2),
        dict(titel='12.12.2023 Artikel 4', heft='ni-2023-25', seiten=(5, 14), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 5$', **E2),
        dict(titel='18.06.2024 Artikel 1', heft='ni-2024-051', danach=lambda g: g.ueberall('odereines', 'oder eines', 1), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', seiten=(1, 9), **E1),
        # Artikel 3 des Gesetzes zur Architektengesetz-Novelle gilt erst ab dem 1. Dezember 2024, seine Nummer 2 hat das Gesetz vom 18. Juni 2024 gestrichen.
        dict(titel='10.11.2021 (S. 739) Artikel 3', heft='ni-2021-43', seiten=(17, 17), ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 4$', ohne=('2',), **E2),
        # Seine Nummer 2 (§ 70a gestrichen) hat das Gesetz vom 14. Dezember 2026 aufgehoben.
        dict(titel='18.06.2024 Artikel 2', ohne=('2',), heft='ni-2024-051', ab=r'^Weitere Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 3$', seiten=(1, 9), **E1),
        dict(titel='25.06.2025 Artikel 1', heft='ni-2025-052', hand={'10.a': saetze_70a, '10.b': lambda g: None}, ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', seiten=(1, 7), **E1),
        dict(titel='14.12.2026 Artikel 1', heft='ni-2026-128', ab=r'^Änderung der Niedersächsischen Bauordnung$', bis=r'^Artikel 2$', seiten=(1, 3), **E1)])


def teil_sechs(g):
    n = 0
    for t in g.teile:
        for i, x in enumerate(t['gliederung']):
            if x == 'Teil 6 Bestehende Versammlungsstätten, Prüfungen': t['gliederung'][i] = 'Teil 6 Bestehende Versammlungsstätten, vorübergehende Nutzung, Prüfungen'; n += 1
    if not n: raise SystemExit('Teil 6: Überschrift nicht gefunden')


def toiletten(g, pdf):
    k = g._knoten('12/1'); i = next(i for i, x in enumerate(k) if x[0] == 'p' and x[1].startswith('Besucherplätze für Frauen'))
    if k[i][1] != 'Besucherplätze für Frauen für Männer Toiletten- Toiletten- Urinalbecken becken becken bis 1 000 je 100 1,2 0,8 1,2 über 1 000 je weitere 100 0,8 0,4 0,6 über 20 000 je weitere 100 0,4 0,3 0,6.': raise SystemExit('§ 12: ' + k[i][1])
    z = lambda *w: [[x, 1, 1] for x in w]
    k[i] = ['t', [[['Besucherplätze', 1, 2], ['für Frauen', 1, 1], ['für Männer', 2, 1]], z('Toilettenbecken', 'Toilettenbecken', 'Urinalbecken')], [z('bis 1 000 je 100', '1,2', '0,8', '1,2'), z('über 1 000 je weitere 100', '0,8', '0,4', '0,6'), z('über 20 000 je weitere 100', '0,4', '0,3', '0,6')]]


def letzter_absatz_42(g):
    """§ 42 hat im Blatt zweimal den Absatz 3; der letzte wird 4, sein Wortlaut Satz 1, dazu ein Satz 2."""
    a = g.teil('42')['inhalt'][-1]
    if a[1] != '3' or not a[2][0][1].startswith('Im Einvernehmen'): raise SystemExit('§ 42: ' + str(a)[:200])
    a[1] = '4'; a[2][0][1] = '⟨1⟩' + a[2][0][1] + ' ⟨2⟩Auf Feuerwehrpläne kann im Einvernehmen mit der für den Brandschutz zuständigen Dienststelle verzichtet werden, wenn sie nicht erforderlich sind.'


DVO = r'^Änderung der Allgemeinen Durchführungsverordnung(?: zur Niedersächsischen Bauordnung)?$'
gesetz('ni-dvonbauo', lesung=1, giltAb='2026-08-13', stand='vom 26. September 2012 (Nds. GVBl. S. 382), zuletzt geändert durch Artikel 1 der Verordnung vom 12. August 2026 (Nds. GVBl. 2026 Nr. 67)', quelle=Q,
    stamm=dict(heft='ni-2012-21', seiten=(10, 19), ab=r'^Vom 26\. September 2012$', bis=r'^Hannover, den 26\. September', einspaltig={19: 250}, **E2),
    aenderungen=[dict(titel='13.11.2012 Artikel 10', heft='ni-2012-26', seiten=(15, 15), ab=DVO, bis=r'^Artikel 11$', **E2),
        dict(titel='19.09.2019 Artikel 1', heft='ni-2019-17', seiten=(7, 7), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E2),
        dict(titel='18.05.2022 Artikel 1', heft='ni-2022-18', seiten=(23, 24), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E2),
        dict(titel='04.09.2023 Artikel 1', heft='ni-2023-18', seiten=(5, 5), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E2),
        dict(titel='17.12.2024 Artikel 1', heft='ni-2024-119', seiten=(1, 2), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E1),
        dict(titel='12.08.2026 Artikel 1', heft='ni-2026-067', seiten=(1, 1), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E1)])
gesetz('ni-nbauvorlvo', giltAb='2022-01-01', stand='vom 23. November 2021 (Nds. GVBl. S. 760)', quelle=Q,
    stamm=dict(heft='ni-2021-44', seiten=(6, 11), ab=r'^Vom 23\. November 2021$', bis=r'^Hannover, den 23\. November', **E2))
gesetz('ni-nbestaettvo', giltAb='2023-05-05', stand='vom 2. Mai 2023 (Nds. GVBl. S. 65)', quelle=Q,
    stamm=dict(heft='ni-2023-07', seiten=(5, 7), ab=r'^Vom 2\. Mai 2023$', bis=r'^Hannover, den 2\. Mai', **E2))
gesetz('ni-nvstaettvo', giltAb='2012-11-17', stand='vom 8. November 2004 (Nds. GVBl. S. 426), zuletzt geändert durch Artikel 3 der Verordnung vom 13. November 2012 (Nds. GVBl. S. 438)', quelle=Q,
    stamm=dict(heft='ni-2004-32', seiten=(2, 14), ab=r'^Vom 8\. November 2004$', bis=r'^Hannover, den 8\. November', **E2), stamm_hand=toiletten,
    aenderungen=[dict(titel='22.04.2005 Artikel 1', heft='ni-2005-09', seiten=(18, 19), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand={'6.c.aa': letzter_absatz_42, '6.c.bb': lambda g: None, '6.c.cc': lambda g: None, '7': teil_sechs}, **E2),
        # Im Blatt fehlt nach dem neuen Absatz 9 das schließende Anführungszeichen.
        dict(titel='13.11.2012 Artikel 3', heft='ni-2012-26', seiten=(13, 14), ab=r'^Artikel 3$', bis=r'^Artikel 4$', gelesen={r'^sind nicht anzuwenden\.$': 'sind nicht anzuwenden.“'}, **E2)])

import aus_ausgabe as A


def vorsorge(g):
    """§ 2 Abs. 8: «werden das Wort „sowie“ durch ein Komma ersetzt und nach dem Wort „Nachtpflege“ die Worte … eingefügt»"""
    g.ersetze('2/8', ' sowie', ','); g.nach('2/8', 'Nachtpflege', 'und nicht für Einrichtungen, die stationäre Leistungen zur medizinischen Vorsorge oder Rehabilitation erbringen')


heft('ni-nuwg', 'https://soziales.niedersachsen.de/soziales_gesundheit/heimaufsicht/zustaendigkeit-der-heimaufsicht-nach-dem-nuwg-214.html')  # Ausgabe vom 21.10.2019
gesetz('ni-nuwg', lesung=1, giltAb='2023-01-01', stand='vom 29. Juni 2011 (Nds. GVBl. S. 196), zuletzt geändert durch Artikel 3 des Gesetzes vom 22. September 2022 (Nds. GVBl. S. 593)', quelle=Q, lies=lambda pdf: A.lies(pdf + '/ni-nuwg.pdf'),
    aenderungen=[dict(titel='15.07.2020 Artikel 3', heft='ni-2020-27', seiten=(10, 18), ab=r'^über unterstützende Wohnformen$', bis=r'^Artikel 4$', hand={'': vorsorge}, **E2),
        dict(titel='22.09.2022 Artikel 3', heft='ni-2022-33', seiten=(18, 20), ab=r'^über unterstützende Wohnformen$', bis=r'^Artikel 4$', **E2)])

# Das Nachbarrechtsgesetz: Ausgabe der Stadt Munster (Stand 2014); was 2006 und 2014 geändert wurde, ist am Gesetzblatt geprüft, danach bis Dezember 2026 kein Heft
NNACHBG = (('Erster Abschnitt Allgemeine Vorschriften', 1), ('Zweiter Abschnitt Nachbarwand', 3), ('Dritter Abschnitt Grenzwand', 16), ('Vierter Abschnitt Fenster- und Lichtrecht', 23), ('Fünfter Abschnitt Bodenerhöhungen', 26), ('Sechster Abschnitt Einfriedung', 27),
    ('Siebenter Abschnitt Wasserrechtliches Nachbarrecht', 38), ('Achter Abschnitt Dachtraufe', 45), ('Neunter Abschnitt Hammerschlags- und Leiterrecht', 47), ('Zehnter Abschnitt Höherführen von Schornsteinen', 49), ('Elfter Abschnitt Grenzabstände für Pflanzen, ausgenommen Waldungen', 50),
    ('Zwölfter Abschnitt Grenzabstände für Waldungen', 58), ('Dreizehnter Abschnitt Grenzabstände für Gebäude im Außenbereich', 61), ('Vierzehnter Abschnitt Schlussbestimmungen', 63))


def abschnitte_nnachbg(g, pdf):
    """Die Ausgabe nennt die Abschnitte nur in der Übersicht."""
    for t in g.teile: n = int(re.match(r'\d+', t['schluessel'])[0]); t['gliederung'] = [[a for a, ab in NNACHBG if ab <= n][-1]]


heft('ni-nnachbg', 'https://www.munster.de/Portaldata/1/Resources/dokumente/fg31-bauverwaltung/nachbarschaftsrecht/Nds._Nachbarrechtsgesetz_(Stand_2014).pdf')
gesetz('ni-nnachbg', giltAb='2014-08-01', stand='vom 31. März 1967 (Nds. GVBl. S. 91), zuletzt geändert durch Artikel 1 des Gesetzes vom 23. Juli 2014 (Nds. GVBl. S. 206)', quelle='Stadt Munster: Nds. Nachbarrechtsgesetz (Stand 2014); Änderungen von 2006 und 2014 am ' + Q.replace('Niedersächsisches', 'Niedersächsischen') + ' geprüft',
    stamm=dict(heft='ni-nnachbg', seiten=(5, 19), spalten=1, kopf=30, fuss=40, feste=(72, 530), fett=True, ab=r'^\(Inhaltsverzeichnis und amtliche Hinweise', ohne=(r'© 2024 Wolters Kluwer',), gelesen={r'^§ (\d+ ?[a-z]?) NNachbG – (.*)$': r'§ \1 \2', r'^§ (\d+) NNachbG$': r'§ \1', r'(?<=\d) (?=[,.;])': '', r'(?<=\() (?=§)': '', r' (?=\))': ''}), stamm_hand=abschnitte_nnachbg, worte={'( § 35 Abs. 1': '(§ 35 Abs. 1'})

# Die Schulbau-Richtlinie steht nur im Ministerialblatt: zwei Spalten, die Nummern mit Überschrift
heft('ni-mbl-2012-41', 'https://www.niedersachsen.de/download/72820/Nds._MBl._Nr._41_2012_vom_21.11.2012_S._967-1014.pdf')


def schulbaur(pdf):
    import logging, pdfplumber
    from ordnen import ordne
    logging.getLogger('pdfminer').setLevel(logging.ERROR); z = []
    with pdfplumber.open(pdf + '/ni-mbl-2012-41.pdf') as d:
        for n, von, bis, rand in ((30, 0, .5, 51), (30, .5, 1, 10), (31, 0, .5, 57)):
            s = d.pages[n]; z += [(l['x0'] - s.width * von - rand, l['text'].replace('m2', 'm²')) for l in s.crop((s.width * von, 45, s.width * bis, s.height - 52)).extract_text_lines(x_tolerance=1.5)]
    a = next(k for k, x in enumerate(z) if x[1].startswith('1. Anwendungsbereich')); e = next(k for k, x in enumerate(z) if 'F. Kultusministerium' in x[1]); z = z[a:e]
    i = next(k for k, x in enumerate(z) if x[1].startswith('*)')); j = next(k for k, x in enumerate(z) if x[1].startswith('2.2 ')); z[i:j] = []  # Fußnote zur Notifizierung
    teile = []; gruppe = ''; stuecke = []
    def fertig():
        if teile and not teile[-1]['inhalt']: teile[-1]['inhalt'] = aus_text('\n'.join(G.P.verbinde(x) for x in stuecke))
        stuecke.clear()
    for x, t in z:
        m = re.match(r'^(\d)\. ([A-ZÄÖÜ].*)$', t); u = re.match(r'^(\d)\.(\d) (\S.*)$', t)
        if m or u:
            fertig()
            if m and m[1] in '23': gruppe = f'{m[1]} · {m[2]}'; continue
            nr = m[1] if m else f'{u[1]}.{u[2]}'; teile.append({'schluessel': nr.replace('.', '-'), 'nr': 'Nr. ' + nr, 'titel': (m or u)[2 if m else 3], 'gliederung': [] if m else [gruppe], 'inhalt': []}); continue
        if re.match(r'^[a-c]\) ', t) or not stuecke: stuecke.append([t])
        elif re.match(r'^[a-c]\) ', stuecke[-1][0]) and x < 9: stuecke.append(['| ' + t])  # der Satz nach der Aufzählung
        else: stuecke[-1].append(t)
    fertig()
    for t in teile: t['inhalt'] = ordne(t['inhalt'])
    if [t['schluessel'] for t in teile] != ['1', '2-1', '2-2', '2-3', '2-4', '2-5', '3-1', '3-2', '3-3', '3-4', '4', '5', '6', '7', '8', '9']: raise SystemExit('SchulbauR: ' + str([t['nr'] for t in teile]))
    return teile, {}


gesetz('ni-schulbaur', giltAb='2012-11-01', stand='RdErl. vom 11. August 2000 (Nds. MBl. S. 519), Richtlinie neu gefasst durch RdErl. vom 12. November 2012 (Nds. MBl. S. 997)', quelle='Niedersächsisches Ministerialblatt (niedersachsen.de)', lies=schulbaur)
