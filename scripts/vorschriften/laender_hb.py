"""Bremen: Das Gesetzblatt schließt Maschinen aus. Die Bremische Bürgerschaft hat beide Gesetze zur Landesbauordnung so beschlossen, wie der Senat sie vorgelegt
hat, jeweils in erster und zweiter Lesung am selben Tag (Plenarprotokolle 21/12, S. 3350 f., und 21/36, S. 12358 f.): Die Drucksachen sind der Wortlaut."""
B = 'https://www.bremische-buergerschaft.de/dokumente/wp21/land/drucksache/'
heft('hb-drs-21-449', B + 'D21L0449.pdf'); heft('hb-drs-21-1943', B + 'D21L1943.pdf')
Q = 'Bremische Bürgerschaft: Drucksachen 21/449 und 21/1943, unverändert beschlossen am 29.05.2024 und am 26.08.2026'
# In der Drucksache von 2024 sind viele Ziffern der Aufzählungen kleine Bilder; am Blatt abgelesen, je Seite von oben nach unten.
ZIFFERN = {10: '1 2 3 4 5 6 7', 11: '8 9 10 11 4 5 1', 12: '2 3 4 1 2 3 4 5 6 7', 13: '8 9 10 11 12 13 14 15 16 17 18 19 20', 17: '1 2 1 2 1 2 1 2', 18: '3 4 5 1 2 3 4 5 6', 19: '1 2 3 4 5 6 7 1 2', 24: '1 2', 26: '1 2 3 1 2', 28: '1',
    29: '2 1 2 3 4 5 6', 30: '1 2 3 1 2', 31: '3 4 1 2 1 2 3 1 2 1 2', 32: '1 2 3 4', 33: '1 2 3 1 2 3 4', 34: '5 1 2 3 1 2 1 2 3 4 5', 35: '1', 36: '2 3 1 2 1 2 1 2 3 1', 37: '2 3 4 1 2 3 1 2 3 4 5 1 2', 38: '1 2 3', 39: '1 2', 40: '1 2 1 2 3',
    41: '1 2 3 1 2 3 4 1 2', 42: '3 1 2 3 1 2', 44: '1 2 1 2', 45: '3 4 5 6 7 1 2 3', 46: '1 2 3 4 1 2 3', 47: '1 2 3', 48: '1 2 3', 49: '1 2 3 4', 51: '1 2', 52: '1 2 3 4 5 6 7 8 9 10 1 2 3', 53: '1 2 3 4 5 6 1 2 3 4',
    54: '5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23', 57: '1 2', 59: '1 2 3 4 5', 60: '1', 61: '2 3 4', 62: '5 6 7', 63: '8 9 10 11', 64: '12 13 14', 65: '15 1 2 1 2 3', 66: '1 2', 67: '1 2 3 4 1 2 3', 68: '1 2 1 2 3 4', 70: '1 2 3 1 2',
    71: '1 2 3 1 2', 72: '1 2 3 4 5', 73: '1 2 1 2 1 2 3', 75: '1 2', 76: '1 2', 77: '3 1', 78: '2 3 1 2 1 2 3 4 1', 79: '2 3', 80: '1 2 3 1 2 3', 81: '1 2', 82: '1 2 3', 83: '1 2', 84: '1 2 3 4 5 6 7 1 2', 86: '1 2 3 4', 87: '1 2', 89: '1 2',
    91: '1 2 3 1 2 3 4 5 6', 92: '1 2 1 2 3 4 5 1 2 3 4 1', 93: '2 3 4 1 2 1 2 3 4', 94: '1 2 3', 95: '4 5 6 1 2 3 4', 96: '5 6 7 8'}

gesetz('hb-bremlbo', lesung=1, giltAb='2024-07-01', absetzen=[('35', 'haben. Die Feuerschutz- und Rauchschutzabschlüsse')], worte={'9. Marz 2011': '9. März 2011', '„Architekt”': '„Architekt“'}, stand='vom 29. Mai 2024 (Brem.GBl. S. 270)', quelle=Q,
    stamm=dict(heft='hb-drs-21-449', spalten=1, seiten=(5, 98), kopf=50, fuss=47, feste=(70.9, 524.4), einzug=30, versetzt=12, ab=r'^Bremische Landesbauordnung$', bis=r'^Artikel 2$', bildzahlen=ZIFFERN),
    # Beides ist beschlossen und gilt später: die Novelle vom August 2026 ab 01.01.2027, Artikel 2 des Gesetzes von 2024 ab 14.01.2027.
    aenderungen=[dict(titel='26.08.2026 Artikel 1', heft='hb-drs-21-1943', spalten=1, seiten=(3, 21), kopf=50, fuss=47, feste=(70.9, 524.4), einzug=30, seitenmitte=True, versetzt=6, mittig=1.5, gelesen={r'^d\) Absatz 10 wird durch den folgen Absatz': 'd) Absatz 10 wird durch den folgenden Absatz', r'^a\) Die Absätze 1 und 1a durch die': 'a) Die Absätze 1 und 1a werden durch die'}, ab=r'^Artikel 1$', bis=r'^Artikel 2$', spaeter='2027-01-01'),
        dict(titel='29.05.2024 Artikel 2', heft='hb-drs-21-449', spalten=1, seiten=(98, 98), kopf=50, fuss=47, feste=(70.9, 524.4), einzug=30, ab=r'^Artikel 2$', bis=r'^Artikel 3$', spaeter='2027-01-14')],
    verkuendet={'2027-01-01': dict(vom='', fundstelle='Drucksache 21/1943', titel='Gesetz zur Änderung bauordnungsrechtlicher Vorschriften, beschlossen am 26. August 2026', stand='vom 29. Mai 2024 (Brem.GBl. S. 270), geändert durch das am 26. August 2026 beschlossene Gesetz zur Änderung bauordnungsrechtlicher Vorschriften'),
        '2027-01-14': dict(vom='2024-05-29', fundstelle='Brem.GBl. S. 270', titel='Gesetz vom 29. Mai 2024, Artikel 2', stand='vom 29. Mai 2024 (Brem.GBl. S. 270), geändert durch das am 26. August 2026 beschlossene Gesetz zur Änderung bauordnungsrechtlicher Vorschriften und Artikel 2 des Gesetzes vom 29. Mai 2024')})


# Das Wohn- und Betreuungsgesetz ist seit Dezember 2022 ein neues Gesetz: am 08.12.2022 in erster und zweiter Lesung beschlossen, wie der Senat es vorgelegt hatte
# (Beschlussprotokoll 20/42, Nr. 20/894). Fundstelle und Tag nennt das Änderungsgesetz von 2026 (Drucksache 21/1971), das in zweiter Lesung beschlossen ist
# (Beschlussprotokoll 21/38) und am Tag nach seiner Verkündung gilt.
heft('hb-drs-20-1686', 'https://www.bremische-buergerschaft.de/drs_abo/2022-11-30_Drs-20-1686_8849f.pdf'); heft('hb-drs-21-1971', B + 'D21L1971.pdf')
def erste_zeile(g, nr, anfang, dann):
    """Die erste Zeile steht so dicht unter der Überschrift, dass sie dazu zählte: zurück in den Text."""
    k = g.teil(nr)['inhalt'][0][2][0]
    if not k[1].startswith(dann): raise SystemExit('§ ' + nr + ': ' + k[1][:80])
    k[1] = anfang + k[1]
def wobeg_2026(g):
    """Der Tag der Verkündung steht nur im Gesetzblatt; die Zuständigkeit, um die es geht, ist hier als Hinweis genannt."""
    erste_zeile(g, '13a', 'Die Nutzerinnen und Nutzer haben bei der individuellen Hilfe-, Pflege- und Unter', 'stützungsplanung und'); erste_zeile(g, '26', 'Bei selbstverantworteten Wohngemeinschaften prüft die zuständige Behörde, ob ', 'die Vereinbarungen der')
    g.teil('37')['inhalt'].append(['a', '', [['f', 'Beschlossen im November 2026 (Drucksache 21/1971), in Kraft am Tag nach der Verkündung: Zuständig ist die Senatorin für Gesundheit, Frauen und Verbraucherschutz; sie kann die Zuständigkeit durch Rechtsverordnung auf eine andere Behörde übertragen. § 41 (Leichte Sprache) entfällt.']]])

gesetz('hb-wobeg', giltAb='2023-01-01', stand='vom 13. Dezember 2022 (Brem.GBl. S. 972)', quelle='Bremische Bürgerschaft: Drucksache 20/1686, unverändert beschlossen am 08.12.2022',
    stamm=dict(heft='hb-drs-20-1686', spalten=1, seiten=(2, 36), kopf=60, fuss=40, feste=(70.9, 524.4), einzug=30, ab=r'^Bremisches Wohn- und Betreuungsgesetz$', titel={'13a': 'Beteiligungs- und Einsichtsrechte', '26': 'Überwachung selbstverantworteter Wohngemeinschaften'}), stamm_hand=lambda g, pdf: wobeg_2026(g))


# Denkmalschutzgesetz: am 30.08.2018 in erster und am 13.12.2018 in zweiter Lesung beschlossen, wie der Senat es vorgelegt hatte (Beschlussprotokoll 19/74, Nr. 19/1176)
heft('hb-drs-19-1754', 'https://www.bremische-buergerschaft.de/drs_abo/2018-08-01_Drs-19-1754_ca5d2.pdf')
gesetz('hb-dschg', giltAb='2018-12-21', stand='vom 18. Dezember 2018 (Brem.GBl. S. 631)', quelle='Bremische Bürgerschaft: Drucksache 19/1754, unverändert beschlossen am 13.12.2018',
    stamm=dict(heft='hb-drs-19-1754', spalten=1, seiten=(3, 15), kopf=50, fuss=47, feste=(70.9, 524.4), einzug=30, ab=r'^\(Bremisches Denkmalschutzgesetz - BremDSchG\)$', titel={'21': 'Sonstige entschädigungspflichtige Maßnahmen'}),
    stamm_hand=lambda g, pdf: erste_zeile(g, '21', 'Soweit Maßnahmen auf Grund dieses Gesetzes enteignende Wirkung haben, ist ', 'eine angemessene'))
