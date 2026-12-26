"""Niedersachsen: Niedersächsisches Gesetz- und Verordnungsblatt, bis 2023 auf niedersachsen.de, seit 2024 auf verkuendung-niedersachsen.de."""
A = 'https://www.niedersachsen.de/download/'; V = 'https://www.verkuendung-niedersachsen.de/api/ndsgvbl/'
for n, u in {'ni-2012-05': '66625/Nds._GVBl._Nr._5_2012_vom_12.04.2012_S._46-73.pdf', 'ni-2014-14': '89328/Nds._GVBl._Nr._14_2014_vom_29.07.2014_S._205-224.pdf', 'ni-2017-06': '117519/Nds._GVBl._Nr._6_2017_vom_20.04.2017_S._97-119.pdf',
    'ni-2017-19': '123186/Nds._GBVl._Nr._19_2017_vom_29.09.2017_S._320-375.pdf', 'ni-2018-12': '136170/Nds._GVBl._Nr._12_2018_vom_20.09.2018_S._189-201.pdf', 'ni-2019-08': '144204/Nds._GVBl._Nr._8_2019_vom_23.05.2019_S._87-107.pdf',
    'ni-2020-27': '157219/Nds._GVBl._Nr._27_2020_vom_17.07.2020_S._235-258.pdf', 'ni-2020-40': '160851/Nds._GVBl._Nr._40_2020_vom_17.11.2020_S._383-394.pdf', 'ni-2021-43': '176743/Nds._GVBl._Nr._43_2021_vom_16.11.2021_S._731-753.pdf',
    'ni-2022-21': '186552/Nds._GVBl._Nr._21_2022_vom_5._Juli_2022_S._375-422.pdf', 'ni-2022-33': '188501/Nds._GVBl._Nr._33_2022_vom_30.09.2022_S._575-613.pdf', 'ni-2023-11': '196515/Nds._GVBl._Nr._11_2023_vom_27.06.2023_S._105-120.pdf',
    'ni-2023-25': '202386/Nds._GVBl._Nr._25_2023_vom_19.12.2023_S._287-340.pdf'}.items(): heft(n, A + u)
for j, nr in ((2024, 51), (2025, 52), (2026, 67), (2026, 128)): heft(f'ni-{j}-{nr:03d}', f'{V}{j}/{nr}/0/nds-gvbl-{j}-{nr}.pdf')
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


gesetz('ni-nbauo', giltAb='2026-12-17', stand='vom 3. April 2012 (Nds. GVBl. S. 46), zuletzt geändert durch Artikel 1 des Gesetzes vom 14. Dezember 2026 (Nds. GVBl. 2026 Nr. 128)', quelle=Q,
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
