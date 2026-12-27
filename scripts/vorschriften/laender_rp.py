"""Rheinland-Pfalz: Gesetz- und Verordnungsblatt (gvbl.rlp.de). Die Landesbauordnung beginnt mit der Gegenüberstellung, die das Ministerium der Finanzen 2021 zur Novelle
herausgab: Ihre linke Spalte ist das ganze Gesetz in der Fassung vom 18. Juni 2019; danach jede Änderung aus dem Gesetzblatt."""
R = 'https://gvbl.rlp.de/fileadmin/gvbl/'
for n, u in {'2009-020': 'GVBl._Nr._20_vom_30.12.2009', '2016-003': 'GVBl.Nr.03_vom_23.02.2016', '2018-004': 'GVBl.Nr._04_vom_29.03.2018', '2018-017': 'GVBl.Nr._17_vom_14.12.2018', '2018-018': 'GVBl.Nr._18_vom_27.12.2018',
    '2021-006': 'GVBl._Nr._06_vom_12.02.2021', '2021-039': 'GVBl._Nr._39_vom_30.09.2021', '2022-027': 'GVBl._Nr._27_vom_14.12.2022', '2022-028': 'GVBl._Nr._28_vom_20.12.2022', '2024-027': 'GVBl.Nr._27_vom_04.12.2024',
    '2025-002': 'GVBl.Nr._02_vom_07.02.2025', '2025-019': 'GVBl.Nr._19_vom_26.09.2025', '2025-024': 'GVBl.Nr._24_vom_25.11.2025'}.items(): heft('rp-' + n, R + n[:4] + '/' + u + '.pdf')
for n, u in {'2016-002': 'GVBl.Nr.02_vom_19.02.2016', '2025-003': 'GVBl.Nr._03_vom_28.02.2025', '2025-028': 'GVBl.Nr._28_vom_29.12.2025'}.items(): heft('rp-' + n, R + n[:4] + '/' + u + '.pdf')
heft('rp-synopse-2021', 'https://fm.rlp.de/')
Q = 'Gesetz- und Verordnungsblatt für das Land Rheinland-Pfalz (gvbl.rlp.de)'
import re
def ohne_satzzahlen(k):
    """Das Gesetzblatt zählt die Sätze nicht; die kleinen Zahlen hat erst die Gegenüberstellung: «führen. ²Öffnungen sind zulässig»"""
    for x in k:
        if x[0] == 'p': x[1] = re.sub(r'(^|(?<=[.;:!?“)] )|(?<=[.;:!?“)]))(?:⟨\d+⟩|[¹²³⁰⁴-⁹]{1,2}) ?(?=[A-ZÄÖÜ„§])', lambda m: ' ' if m.start() and x[1][m.start() - 1] in '.;:!?“)' else '', x[1]).replace('⟨1⟩', '')
        elif x[0] == 'a': ohne_satzzahlen(x[2])
        elif x[0] == 'l':
            for p in x[1]: ohne_satzzahlen(p[1])


# Die neuen Überschriften von 2024 und 2025 sind gesperrt gedruckt; am Blatt abgelesen.
GESPERRT = {r'^(„ ?)?§? ?6 4(?: ([a-d]))?$': lambda m: (m[1] or '').strip() + '§ 64' + (' ' + m[2] if m[2] else ''), r'^(„ ?)?§ 3 9$': '„§ 39', r'^Voraussetzungfürdie Eintragungin$': 'Voraussetzung für die Eintragung in',
    r'^d i e L i s t e n a c h § 6 4 A b s . 2 N r . 2$': 'die Liste nach § 64 Abs. 2 Nr. 2', r'^Eintragungsverfahrenfür$': 'Eintragungsverfahren für', r'^Antragstellendemit$': 'Antragstellende mit', r'^Hochschulabschlüssenaus$': 'Hochschulabschlüssen aus',
    r'^Vorübergehendeundgelegentliche$': 'Vorübergehende und gelegentliche', r'^Dienstleistungserbringungvon$': 'Dienstleistungserbringung von', r'^oder Ingenieuren,Anzeigeverfahren$': 'oder Ingenieuren, Anzeigeverfahren',
    r'^Feuerungsanlagen,sonstige Anlagen$': 'Feuerungsanlagen, sonstige Anlagen', r'^zur Wärmeerzeugungund$': 'zur Wärmeerzeugung und'}


def tausche(*paare):
    """Von Hand, an der genannten Stelle: (Ort, alt, neu); steht «alt» dort nicht genau einmal, bricht es ab."""
    def f(g):
        for x in paare: g.ersetze(x[0], x[1], x[2], *(x[3:4] or (1,)))
    return f


VON_2021 = {'7.b': tausche(('30/8', 'feuerbeständigen, selbstschließenden', 'feuerbeständigen, dicht- und selbstschließenden')),
    '16': tausche(('53/3', 'des Ausstellungsdatums und des Aktenzeichens', 'des Ausstellungsdatums, des Aktenzeichens sowie des Namens, der Anschrift und der Rufnummer der Bauherrin oder des Bauherrn')),
    '18.a': tausche(('62/1', 'Antennenanlagen, einschließlich der Masten bis zu 10 m Höhe und', 'Antennenanlagen, einschließlich der Masten bis zu 10 m Höhe, auf Gebäuden gemessen ab dem Schnittpunkt der Anlage mit der Dachhaut, und')),
    '28.a': tausche(('87/1', 'Verbrennungsmotore und', 'Verbrennungsmotoren und')),
    '30.a': tausche(('2/2', 'freistehende landwirtschaftliche Betriebsgebäude', 'freistehende land- oder forstwirtschaftliche Betriebsgebäude'), ('30/2', 'angebauten landwirtschaftlichen Betriebsgebäuden', 'angebauten land- oder forstwirtschaftlichen Betriebsgebäuden'),
        ('30/2', 'dem landwirtschaftlichen Betriebsteil', 'dem land- oder forstwirtschaftlichen Betriebsteil'), ('31/1', 'dem landwirtschaftlichen Betriebsteil', 'dem land- oder forstwirtschaftlichen Betriebsteil'),
        ('31/2', 'von landwirtschaftlichen Betriebsgebäuden', 'von land- oder forstwirtschaftlichen Betriebsgebäuden'), ('66/1', 'landwirtschaftliche Betriebsgebäude', 'land- oder forstwirtschaftliche Betriebsgebäude')),
    '30.c': tausche(('55/1', 'schriftlich mitzuteilen', 'in Textform mitzuteilen'), ('55/5', 'schriftlich mitzuteilen', 'in Textform mitzuteilen'), ('66/5', 'des Datums ihrer Feststellung schriftlich', 'des Datums ihrer Feststellung in Textform'), ('67/2', 'schriftlich mit', 'in Textform mit'),
        ('68/2', 'schriftlich oder zur Niederschrift', 'in Textform oder zur Niederschrift'), ('77/1', 'schriftlich mitgeteilt', 'in Textform mitgeteilt')),
    '31.a': tausche(('9/2', 'ist schriftlich zu beantragen', 'ist zu beantragen'), ('63/1', 'Bauherrn schriftlich bei', 'Bauherrn bei'), ('69/2', 'Abweichung schriftlich zu', 'Abweichung zu')),
    '31.b': tausche(('19/1', 'auf schriftlichen Antrag', 'auf Antrag'), ('24/1', 'auf schriftlichen Antrag', 'auf Antrag'), ('72', 'einen schriftlichen Bescheid', 'einen Bescheid'), ('86/4', 'durch schriftlichen Verzicht', 'durch Verzicht'))}


def leitlinien(g):
    """Die Anlage von 2024 ist ein eingeklebter Scan; am Blatt abgelesen (GVBl. 2024 Nr. 27, S. 371/372)."""
    g.teile.append({'schluessel': 'anlage', 'nr': 'Anlage', 'titel': 'Leitlinien zu Ausbildungsinhalten (zu § 64 Abs. 2 und zu § 64 a Abs. 1)', 'gliederung': [], 'inhalt': [['a', '', [
        ['p', 'Allgemeines'],
        ['p', 'Die theoretischen und praktischen Inhalte des Studiums müssen auf die umfassenden Berufsaufgaben sowie auf die beruflichen Fähigkeiten und Tätigkeiten von Bauingenieurinnen und Bauingenieuren ausgerichtet sein. Die Tätigkeit von Bauingenieurinnen und Bauingenieuren umfasst im Wesentlichen die Planung, den Entwurf, die Konstruktion, die Ausführung, die Instandhaltung, den Betrieb und den Rückbau von Gebäuden und baulichen Anlagen jeder Art, insbesondere in den Bereichen des Hoch-, Verkehrs-, Tief- und Wasserbaus.'],
        ['p', 'Inhaltliche Anforderungen an das Studium des Bauingenieurwesens'],
        ['p', 'Im Rahmen eines hauptsächlich auf das Bauingenieurwesen ausgerichteten Studiengangs mit der Bezeichnung „Bauingenieurwesen“ oder entsprechenden Studiengängen von mit mindestens drei Studienjahren (entspricht 180 ECTS-Leistungspunkten) müssen mindestens 135 ECTS-Punkte in Studienfächern erworben werden, die dem Bauwesen zugeordnet werden können.'],
        ['p', 'Hierzu gehören:'],
        ['l', [['1.', [['p', 'Studienfächer, die ein fundiertes Grundlagenwissen im thematisch-naturwissenschaftlichen Bereich vermitteln: insbesondere Höhere Mathematik, Technische Mechanik, Bauphysik, Bauchemie und Baustoffkunde und Technisches Darstellen,']]],
            ['2.', [['p', 'Studienfächer, die allgemeine fachspezifische Grundlagen des Bauingenieurwesens vermitteln: insbesondere Baukonstruktion/Objektplanung Gebäude, Tragwerkslehreplanung, Bauinformatik/Geoinformatik, Digitales Bauen, Numerische Modellierung, Geotechnik, Bodenmechanik und Geodäsie,']]],
            ['3.', [['p', 'Studienfächer, die spezifische Kenntnisse des konstruktiven Ingenieurbaus vermitteln: insbesondere Baustatik, Massivbau (Beton-, Stahlbeton- und Mauerwerksbau), Stahl- und Metallbau, Holzbau, Verbundbau, Glasbau und Kunststoffe, Brückenbau,']]],
            ['4.', [['p', 'Studienfächer, die vertiefte Kenntnisse in bauingenieurspezifischen Spezialbereichen vermitteln: insbesondere Wasserwirtschaft, Wasserbau, Siedlungswasserwirtschaft, Abfallwirtschaft und Altlasten, Verkehrsplanung, öffentliche Verkehrssysteme und Verkehrswege (Straße, Schiene), Straßenwesen,']]],
            ['5.', [['p', 'Studienfächer, die vertiefte Kenntnisse des Baumanagements vermitteln: insbesondere Bauprojektmanagement, Bauprozessmanagement und Baubetriebswirtschaft, Bauplanungsmanagement,']]],
            ['6.', [['p', 'Studieninhalte, die weitere allgemeine Grundlagen vermitteln: insbesondere Baurecht (Planungsrecht, Ordnungsrecht, Zivilrecht -Verträge, Haftung-), Bauen im Bestand, Ökologie, Fremdsprachen (Fachwortschatz) und technische Gebäudeausrüstung.']]]]],
        ['p', 'Der Anteil der Studienfächer in den Nummern 1 bis 4 muss dabei mindestens 110 ECTS-Punkte betragen.']]]]})


def ueberschrift_64d(g):
    t = g.teil('64d'); a = t['inhalt'][0]
    if a[1] or a[2] != [['p', 'bauvorlageberechtigten Ingenieurinnen oder Ingenieuren, Anzeigeverfahren']]: raise SystemExit('§ 64 d: ' + str(a)[:200])
    t['titel'] += ' ' + a[2][0][1]; del t['inhalt'][0]


VON_2024 = {'8': tausche(('67/1', 'Nr. 1 und 10 im Geltungsbereich', 'Nr. 1 und 10 sowie die Modernisierung und der Ersatz von Anlagen zur Erzeugung von Strom aus erneuerbaren Energien (Repowering) im Geltungsbereich')), '10': leitlinien}
VON_2022 = {'12.b': tausche(('88/3', 'verlangen, wenn Bedürfnisse des Verkehrs dies erfordern;', 'verlangen;'))}
VON_2025 = {'9.a.aa': lambda g: komma(g), '14': tausche(('68/2', 'nach Zustellung der Mitteilung', 'nach Zustellung oder Bekanntgabe nach Maßgabe des § 9 Abs. 1 des Onlinezugangsgesetzes (OZG) vom 14. August 2017 (BGBl. I S. 3122 -3138-) in der jeweils geltenden Fassung der Mitteilung')),
    '15.b': tausche(('69/2', 'Abweichung zu beantragen. Die', 'Abweichung zu beantragen; dies gilt nicht in den Fällen des § 62 Abs. 1 Nr. 11 Buchst. l. Die')),
    '21': tausche(('87/1', 'insbesondere über Feuerungsanlagen und', 'insbesondere über Feuerungsanlagen, sonstige Anlagen zur Wärmeerzeugung und Energiebereitstellung und')),
    '23': tausche(('70/1', '§ 66 Abs. 5 Satz 2 Halbsatz 1', '§ 66 Abs. 5 Satz 2'), ('70/6', '§ 66 Abs. 5 Satz 2 Halbsatz 1', '§ 66 Abs. 5 Satz 2')),
    '24': tausche(('70/3', 'zuzustellen', 'zuzustellen oder nach Maßgabe des § 9 Abs. 1 OZG bekannt zu geben', 2), ('74/2', 'zuzustellen', 'zuzustellen oder nach Maßgabe des § 9 Abs. 1 OZG bekannt zu geben'), ('75/2', 'zuzustellen', 'zuzustellen oder nach Maßgabe des § 9 Abs. 1 OZG bekannt zu geben'))}


def komma(g):
    """§ 62 Abs. 1 Nr. 2 Buchst. e: der Strichpunkt am Schluss wird ein Komma; danach kommen neue Buchstaben."""
    p = next(x for x in g._punkt('62/1', '2')[1][1] if x[0] == 'l')[1][-1]
    if p[0] != 'e)' or not p[1][-1][1].endswith('Naturdenkmälern;'): raise SystemExit('§ 62 Abs. 1 Nr. 2: ' + str(p)[-200:])
    p[1][-1][1] = p[1][-1][1][:-1] + ','


def saetze(g, pdf):
    for t in g.teile:
        ohne_satzzahlen(t['inhalt'])
        if '⟨' in str(t['inhalt']): raise SystemExit(t['nr'] + ': eine Satzzahl blieb stehen: ' + re.search(r'.{60}⟨.{40}', str(t['inhalt']))[0])


ENG = {r'^(\d{1,2}\.)(?=[A-ZÄÖÜ][a-zäöü])': r'\1 '}
gesetz('rp-lbauo', lesung=2, giltAb='2025-11-26', worte={'B ehelfsbauten': 'Behelfsbauten', '305/2011des': '305/2011 des', '305/2011gegliedert': '305/2011 gegliedert', 'Abs. 1und § 5': 'Abs. 1 und § 5'}, stand='vom 24. November 1998 (GVBl. S. 365), zuletzt geändert durch Artikel 3 des Gesetzes vom 19. November 2025 (GVBl. S. 672)', quelle=Q + '; Ministerium der Finanzen: Gegenüberstellung zur Novelle 2021',
    stamm=dict(heft='rp-synopse-2021', spalten=1, bis_x=416, kopf=45, fuss=40, feste=(56.6, 408), fett=True, mittig=2, ab=r'^Bisherige Fassung', bis=r'^§ 1 Bauunterlagen für die', letzte='93', ohne=(r'^Seite \d+ von \d+', r'^Bisherige Fassung'), gelesen=ENG), stamm_hand=saetze,
    aenderungen=[dict(titel='03.02.2021 Artikel 1', heft='rp-2021-006', seiten=(16, 18), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand=VON_2021),
        dict(titel='28.09.2021 Artikel 3', heft='rp-2021-039', seiten=(16, 17), ab=r'^Artikel 3$', bis=r'^Artikel 4$'),
        dict(titel='07.12.2022', heft='rp-2022-027', seiten=(5, 7), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand=VON_2022),
        dict(titel='26.11.2024 Artikel 1', heft='rp-2024-027', seiten=(1, 6), ab=r'^Artikel 1$', bis=r'^Artikel 2$', gelesen=GESPERRT, klein=8.6, hand=VON_2024, danach=ueberschrift_64d),
        dict(titel='22.09.2025 Artikel 1', heft='rp-2025-019', seiten=(1, 5), ab=r'^Artikel 1$', bis=r'^Artikel 2$', gelesen=GESPERRT, hand=VON_2025),
        dict(titel='19.11.2025 Artikel 3', heft='rp-2025-024', seiten=(35, 36), ab=r'^Artikel 3$', bis=r'^Artikel 4$')])


# Dieselbe Gegenüberstellung führt weiter mit der ganzen Verordnung über Bauunterlagen, Fassung vom 18. Juni 2019.
gesetz('rp-bauuntpruefvo', giltAb='2025-10-11', stand='vom 16. Juni 1987 (GVBl. S. 165), zuletzt geändert durch Artikel 2 des Gesetzes vom 22. September 2025 (GVBl. S. 549)', quelle=Q + '; Ministerium der Finanzen: Gegenüberstellung zur Novelle 2021',
    stamm=dict(heft='rp-synopse-2021', spalten=1, bis_x=416, kopf=45, fuss=40, feste=(56.6, 408), fett=True, mittig=2, ab=r'^Dieses Gesetz tritt am 1\. Januar 1999', ohne=(r'^Seite \d+ von \d+', r'^Bisherige Fassung'), gelesen=ENG), stamm_hand=saetze,
    aenderungen=[dict(titel='03.02.2021 Artikel 2', heft='rp-2021-006', seiten=(18, 19), ab=r'^Artikel 2$', bis=r'^Artikel 3$'),
        dict(titel='26.11.2024 Artikel 2', heft='rp-2024-027', seiten=(6, 6), ab=r'^Artikel 2$', bis=r'^Artikel 3$', gelesen={r'^§ 13 Abs\. 1 erhält folgende Fassung:$': '1. § 13 Abs. 1 erhält folgende Fassung:'}),
        dict(titel='13.02.2025', heft='rp-2025-003', seiten=(50, 50), ab=r'^Artikel 1$', bis=r'^Artikel 2$'),
        dict(titel='22.09.2025 Artikel 2', heft='rp-2025-019', seiten=(4, 5), ab=r'^Artikel 2$', bis=r'^Artikel 3$')])

gesetz('rp-garstellvo', giltAb='2025-02-08', stand='vom 8. Dezember 2022 (GVBl. S. 445), geändert durch § 33 der Verordnung vom 21. Januar 2025 (GVBl. S. 5)', quelle=Q,
    stamm=dict(heft='rp-2022-028', seiten=(7, 14), ab=r'^Vom 8\. Dezember 2022$', bis=r'^Mainz, den'),
    aenderungen=[dict(titel='21.01.2025 § 33', heft='rp-2025-002', seiten=(8, 8), ab=r'^Stellplatzanlagenverordnung$', bis=r'^§ 3 ?4$', gelesen={r'^In § 20 Abs\. 1 Satz 2 wird': '1. In § 20 Abs. 1 Satz 2 wird'})])

def toiletten(g):
    """§ 12 Absatz 1: Die Tabelle steht im Blatt in Spalten ohne Linien; der Satz dahinter läuft im Text weiter."""
    k = g.teil('12')['inhalt'][0][2]; c = lambda *l: [[x, 1, 1] for x in l]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and x[1].startswith('Besucherplätze Damen Herren'))
    m = re.match(r'^Besucherplätze Damen Herren Toiletten Toiletten Urinalbecken für die ersten 100 3 1 2 über 100 1,2 0,4 0,8 je weitere 100 über 1 000 0,9 0,3 0,6 je weitere 100 über 20 000 0,6 0,2 0,4 je weitere 100 (Die ermittelten Zahlen .*)$', k[i][1])
    if not m: raise SystemExit('§ 12: ' + k[i][1])
    k[i:i + 1] = [['t', [[['Besucherplätze', 1, 2], ['Damen', 1, 1], ['Herren', 2, 1]], c('Toiletten', 'Toiletten', 'Urinalbecken')],
        [c('für die ersten 100', '3', '1', '2'), c('über 100 je weitere 100', '1,2', '0,4', '0,8'), c('über 1 000 je weitere 100', '0,9', '0,3', '0,6'), c('über 20 000 je weitere 100', '0,6', '0,2', '0,4')]], ['p', m[1]]]


gesetz('rp-vstaettvo', giltAb='2025-02-08', stand='vom 13. März 2018 (GVBl. S. 29), zuletzt geändert durch § 34 der Verordnung vom 21. Januar 2025 (GVBl. S. 5)', quelle=Q,
    stamm=dict(heft='rp-2018-004', seiten=(3, 17), ab=r'^Vom 13\. März 2018$', bis=r'^Mainz, den'), stamm_hand=lambda g, pdf: toiletten(g),
    aenderungen=[dict(titel='15.11.2018 Artikel 1', heft='rp-2018-017', seiten=(2, 3), ab=r'^Artikel 1$', bis=r'^Artikel 2$'),
        dict(titel='21.01.2025 § 34', heft='rp-2025-002', seiten=(8, 8), ab=r'^Versammlungsstättenverordnung$', bis=r'^§ 3 ?5$')])

def ohne_fussnote(g, pdf):
    """Unter § 1 steht die Fußnote der Seite: «* Die Verpflichtungen aus der Richtlinie (EU) 2015/1535 … sind beachtet worden.»"""
    k = g.teil('1')['inhalt'][-1][2]
    if not k[-1][1].startswith('* Die Verpflichtungen aus der Richtlinie'): raise SystemExit('rp-vkvo § 1: keine Fußnote')
    k.pop()


gesetz('rp-vkvo', giltAb='2025-02-08', stand='vom 21. Januar 2025 (GVBl. S. 5)', quelle=Q,
    stamm_hand=ohne_fussnote,
    stamm=dict(heft='rp-2025-002', seiten=(1, 8), ab=r'^Vom 21\. Januar 2025$', bis=r'^Mainz, den', gelesen={r'^§ (\d) (\d)$': r'§ \1\2'}), aenderungen=[])

def behinderungen(g):
    """Nummer 32: «Menschen mit Behinderung» heißt an den genannten Stellen «Menschen mit Behinderungen»; § 10 hat keine Absätze, das Blatt nennt trotzdem einen."""
    for o, n in {'1/1': 1, '1/2': 3, '2/1': 2, '2/3': 1, '3/1': 1, '4/1': 1, '10': 1, '13/1': 1, '13/2': 1, '14/1': 1, '14/3': 2, '15/1': 1, '20/3': 1}.items(): g.ersetze(o, 'Menschen mit Behinderung', 'Menschen mit Behinderungen', n)


def teil_acht(g):
    n = 0
    for t in g.teile:
        for i, x in enumerate(t['gliederung']):
            if x == 'Teil 8 Übergangs- und Schlussbestimmungen': t['gliederung'][i] = 'Teil 8 Schlussbestimmungen'; n += 1
    if not n: raise SystemExit('Teil 8 nicht gefunden')


VON_2016 = {'4.a': tausche(('4/2', ', wobei die für die Verlobung und die Ehe geltenden Bestimmungen für eine Lebenspartnerschaft entsprechend Anwendung finden', '')),
    '9.c.aa': tausche(('9/3', 'mit der Leitung der Einrichtung bestellt', 'mit der Leitung der Einrichtung für längstens zwei Jahre bestellt')),
    '14.b.bb': tausche(('14/2', 'Interesse an einer Beratung haben und', 'Interesse an einer Beratung zu den sich nach diesem Gesetz und den aufgrund dieses Gesetzes erlassenen Rechtsverordnungen ergebenden Rechten und Pflichten haben.')),
    '15.a.aa': tausche(('15/1', 'eine dem allgemein anerkannten Stand fachlicher Erkenntnisse entsprechende Qualität des Wohnens', 'die Umsetzung der Ziele des § 1 sowie eine dem allgemein anerkannten Stand fachlicher Erkenntnisse entsprechende Qualität des Wohnens')),
    '29': teil_acht, '32': behinderungen}
gesetz('rp-lwtg', giltAb='2019-01-01', absetzen=[('4', 'Satz 1 Nr. 4 findet keine Anwendung')], stand='vom 22. Dezember 2009 (GVBl. S. 399), zuletzt geändert durch Artikel 17 des Gesetzes vom 19. Dezember 2018 (GVBl. S. 448)', quelle=Q,
    stamm=dict(heft='rp-2009-020', seiten=(1, 14), ab=r'^Vom 22\. ?Dezember ?2009$', bis=r'^Mainz, ?den'),
    aenderungen=[dict(titel='16.02.2016 Artikel 1', heft='rp-2016-003', seiten=(1, 9), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand=VON_2016),
        dict(titel='19.12.2018', heft='rp-2018-018', seiten=(45, 46), ab=r'^Artikel 17$', bis=r'^Artikel 18$', hand={'2.c': tausche(('30/4', 'zulässig; für die Einwilligung gelten die Bestimmungen des § 5 Abs. 2 bis 4 LDSG entsprechend. Eine', 'zulässig. Eine'))})])


heft('rp-nachbar-broschuere', 'https://mjv.rlp.de/fileadmin/05/Publikationen/barrierefreie_Broschueren/25Nachbarrecht.pdf')
ZAEHL = ('Erster', 'Zweiter', 'Dritter', 'Vierter', 'Fünfter', 'Sechster', 'Siebenter', 'Achter', 'Neunter', 'Zehnter', 'Elfter', 'Zwölfter', 'Dreizehnter', 'Vierzehnter')
def abschnitte_plus_eins(g):
    """«Die bisherige Abschnittzählung vier bis dreizehn erhält die Abschnittzählung fünf bis vierzehn.» Die §§ 16a und 16b stehen im neuen Vierten."""
    n = set()
    for t in g.teile:
        if t['schluessel'] in ('16a', '16b'): continue
        for i, x in enumerate(t['gliederung']):
            a, _, b = x.partition(' ')
            if a in ZAEHL[3:13]: t['gliederung'][i] = f'{ZAEHL[ZAEHL.index(a) + 1]} {b}'; n.add(a)
    if len(n) != 10: raise SystemExit(f'Abschnitte: {n} ')


def siebter(g, pdf):
    """Die Überschrift des Siebten Abschnitts sitzt nicht in der Mitte und hing am Text von § 33."""
    k = g.teil('33')['inhalt'][-1][2]
    if k[-1] != ['p', 'Siebter Abschnitt Fenster- und Lichtrecht']: raise SystemExit('§ 33: ' + str(k[-1])[:200])
    del k[-1]
    for n in ('34', '35', '36'): g.teil(n)['gliederung'] = ['Siebenter Abschnitt Fenster- und Lichtrecht']


gesetz('rp-lnrg', giltAb='2025-12-30', absetzen=[('17', 'Sie können die Berechtigten darauf verweisen')], stand='vom 15. Juni 1970 (GVBl. S. 198), zuletzt geändert durch Artikel 1 des Gesetzes vom 22. Dezember 2025 (GVBl. S. 733)', quelle='Ministerium der Justiz Rheinland-Pfalz, Broschüre «Nachbarrecht» (Fassung 2003); Gesetz- und Verordnungsblatt für das Land Rheinland-Pfalz 2025 Nr. 28',
    stamm=dict(heft='rp-nachbar-broschuere', seiten=(18, 36), spalten=1, kopf=30, fuss=26, bis=r'^Auszug aus dem Ersten Landesgesetz', je_seite=lambda nr: (0, 54 if nr % 2 else 49, None, 325), gelesen={r'^1\) Der Anspruch auf Beseitigung von': '(1) Der Anspruch auf Beseitigung von'}), stamm_hand=siebter,
    aenderungen=[dict(titel='22.12.2025', heft='rp-2025-028', seiten=(28, 28), ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand={'2': abschnitte_plus_eins}, gelesen={r'§ 1 6 a': '§ 16a', r'§ 1 6 b': '§ 16b', r'^H a u p t p f l i c h t e n$': 'Hauptpflichten',
        r'^A n z e i g e p f l i c h t ?, S c h a d e n s e r s a t z u n d$': 'Anzeigepflicht, Schadensersatz und', r'^E n t s c h ä d i g u n g$': 'Entschädigung'})],
    worte={'Anzeigepflicht,Schadensersatzund Entschädigung': 'Anzeigepflicht, Schadensersatz und Entschädigung'})


heft('rp-hinweise-beherbergung', 'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Bauvorschriften/Sonderbauten/Hinweise_Planung_Beherbergungsstaetten.pdf')
def hinweise_beherbergung(pdf):
    """Ein Rundschreiben von zwei Seiten, eingescannt: abgeschrieben, ohne Anschriften und Grußformel."""
    p = lambda x: ['p', x]
    t = lambda schl, nr, titel, *k: {'schluessel': schl, 'nr': nr, 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', list(k)]]}
    return [t('hinweise', 'Hinweise', 'Das Muster als Planungsgrundlage',
        p('Auf Ebene der Bauministerkonferenz der Bundesländer gibt es die „Muster-Verordnung über den Bau und Betrieb von Beherbergungsstätten“ (Muster-Beherbergungsstättenverordnung - MBeVO) Fassung Dezember 2000 (zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom Mai 2014).'),
        p('In Rheinland-Pfalz ist diese „Muster-Beherbergungsstättenverordnung“ bauaufsichtlich nicht eingeführt.'),
        p('Beherbergungsstätten fallen deshalb in Rheinland-Pfalz als „ungeregelte Sonderbauten“ unter den § 50 Landesbauordnung Rheinland-Pfalz (LBauO).'),
        p('Bauherrinnen und Bauherrn sowie Planerinnen und Planer, können bei beiderseitigem Einverständnis, die MBeVO als Planungsgrundlage für Beherbergungsstätten in Rheinland-Pfalz verwenden.'),
        p('Damit stehen allen am Bau und Betrieb von Beherbergungsstätten Beteiligten und den sachverständigen Personen einheitliche Planungsvorgaben und Rahmenbedingungen zur Verfügung, die auch den unteren Bauaufsichtsbehörden (UBA) und den Brandschutzdienststellen (BSDST) als Prüfungsgrundlage dienen.')),
        t('zu-7', 'Zu § 7 MBeVO', 'Türen',
        p('Abweichend von den Regelungen in § 7 MBeVO (Türen) können in Rheinland-Pfalz folgende besondere Anforderungen bei der Planung berücksichtigt werden.'),
        p('„In Öffnungen notwendiger Flure zu Beherbergungsräumen sind abweichend von § 7 Abs. 2 Satz 1 Nr. 2 MBeVO dicht schließende Abschlüsse ausreichend, wenn eine Brandmeldeanlage (BMA) mit automatischen Brandmeldern flächendeckend (Vollschutz) vorhanden ist.“')),
        t('zu-9', 'Zu § 9 MBeVO', 'Alarmierungseinrichtungen, Brandmeldeanlagen, Brandfallsteuerung von Aufzügen',
        p('Zusätzlich zu den Anforderungen in § 9 MBeVO (Alarmierungseinrichtungen, Brandmeldeanlagen, Brandfallsteuerung von Aufzügen) sind in Rheinland-Pfalz folgende besondere Anforderungen bei der Planung zu berücksichtigen.'),
        p('„Bei Beherbergungsstätten sind im Sinne von § 44 Abs. 7 LBauO in den Beherbergungsräumen Rauchwarnmelder (RWM) anzuordnen, es sei denn es ist eine BMA mit automatischen Brandmeldern flächendeckend (Vollschutz) vorhanden. Die Auslösung muss in Beherbergungsräumen nach § 11 MBeVO akustisch und optisch erkennbar sein.“'))], {}


gesetz('rp-beherbergung', giltAb='2019-05-07', stand='Schreiben vom 7. Mai 2019', quelle='Ministerium der Finanzen Rheinland-Pfalz (mkbwk.rlp.de)', lies=hinweise_beherbergung)


heft('rp-vvtb', 'https://mkbwk.rlp.de/'); heft('rp-vvtb-a2', 'https://mkbwk.rlp.de/')
def vvtb(pdf):
    """Die Verwaltungsvorschrift hat vier Nummern: Es gilt das Muster (Anlage 1), mit den Abweichungen des Landes (Anlage 2). Anlage 1 ist die MVV TB 2025/1 und steht im Office für sich;
    hier stehen die vier Nummern und die ganze Anlage 2. Absätze trennt der Abstand der Zeilen, Tabellen ihre Linien."""
    import pdfplumber
    from aus_pdf import verbinde
    p = lambda *x: ['p', *x]; teile = []; B2 = 'Anlage 2 · Landesrechtliche Verweise und Anpassungen gegenüber der Muster-Verwaltungsvorschrift Technische Baubestimmungen (MVV TB Ausgabe 2025/1) für das Land Rheinland-Pfalz'

    def neu(schl, nr, titel, glied): teile.append({'schluessel': schl, 'nr': nr, 'titel': titel, 'gliederung': glied, 'inhalt': [['a', '', []]]}); return teile[-1]

    def zeilen(s, boxen):
        w = [x for x in s.extract_words(extra_attrs=['fontname'], x_tolerance=1.5) if x['top'] < 800 and not any(b[0] - 1 <= x['x0'] and x['x1'] <= b[2] + 1 and b[1] - 1 <= x['top'] and x['bottom'] <= b[3] + 1 for b in boxen)]
        z = []
        for x in sorted(w, key=lambda x: (round(x['bottom']), x['x0'])):
            if z and abs(z[-1][0]['bottom'] - x['bottom']) < 3: z[-1].append(x)
            else: z.append([x])
        r = []
        for l in z: l.sort(key=lambda x: x['x0']); r.append({'top': l[0]['top'], 'bottom': l[0]['bottom'], 'x': l[0]['x0'], 'fett': 'Bold' in l[0]['fontname'], 'text': ' '.join(x['text'] for x in l)})
        return r

    def tabelle(s, box, grenzen):
        """Zeilen zwischen den waagrechten Linien, Spalten an den genannten Stellen."""
        y = sorted({round(e['top'], 0) for e in s.edges if e['orientation'] == 'h' and e['x1'] - e['x0'] > 20 and abs(e['x0'] - box[0]) < 2.2 and box[1] - 2 <= e['top'] <= box[3] + 2} | {round(box[1]), round(box[3])}); g = [y[0]]
        for a in y[1:]:
            if a - g[-1] > 4: g.append(a)
        r = []
        for a, b in zip(g, g[1:]):
            zelle = []
            for x0, x1 in zip(grenzen, grenzen[1:]):
                t = s.crop((x0, a, x1, b)).extract_text(x_tolerance=1.5) or ''; zelle.append(verbinde([x for x in t.split('\n') if x.strip()]).replace(' - )', ' -)').replace('– vorschriften', '–vorschriften').replace('- vorschriften', '-vorschriften'))
            if len(zelle) == 4 and re.match(r'1 ?', zelle[0]) and zelle[3].startswith('4') and zelle != ['1', '2', '3', '4']:  # die Zeile mit den Spaltennummern hängt an der nächsten
                r.append(['1', '2', '3', '4']); zelle = [x[1:].strip() for x in zelle]
            if re.fullmatch(r'A 2\.2\.[12]', zelle[0]): zelle[1:] = [re.sub(r'^[\d ]+(?=[A-Z])', '', (s.crop((grenzen[1], a, box[2], b)).extract_text(x_tolerance=1.5) or '').split('\n')[-1]), '', '']
            if m := re.match(r'(M-GarVO\)) (§.*)', zelle[0]): zelle = [m[2], re.sub(r'^- GarStellVO\) ', '', zelle[1])]  # die letzte Zeile der Überschrift ragt in die nächste Reihe
            if any(zelle): r.append(zelle)
        return r
    # Nummern 1 bis 4 der Verwaltungsvorschrift
    with pdfplumber.open(f'{pdf}/rp-vvtb.pdf') as d: alle = [z for s in d.pages for z in zeilen(s, [])]
    n = 0; text = {}
    for z in alle:
        if m := re.match(r'([1-4]) (?=[A-Z])', z['text']):
            if int(m[1]) == n + 1: n += 1; text[n] = [z['text'][2:]]; continue
        if re.match(r'\*|- ?2 ?-', z['text']) and n in (2, 4):
            if z['text'].startswith('*'): break
            continue
        if n: text[n].append(z['text'])
    if sorted(text) != [1, 2, 3, 4]: raise SystemExit('Nummern der VV TB RP: ' + str(sorted(text)))
    vorspann = [z['text'] for z in alle]; i = next(i for i, x in enumerate(vorspann) if x.startswith('Aufgrund des § 3 Abs. 2')); j = next(i for i, x in enumerate(vorspann) if x.startswith('1 Die Technischen'))
    neu('eingang', 'Eingang', '', [])['inhalt'][0][2].append(p(verbinde(vorspann[i:j])))
    for k, l in text.items():
        t = re.sub(r'https://\S+(?: \S+?)*?\.pdf', lambda m: m[0].replace(' ', ''), ' '.join(l) if 'https' in ' '.join(l) else verbinde(l)); t = re.sub(r'(?<=[a-zäöü])- (?=[a-zäöü])', '', t).replace('Rhein- land-Pfalz', 'Rheinland-Pfalz')
        saetze = re.split(r'(?<=\.) (?=(?:Diese treten|Gleichzeitig tritt))', t); neu(str(k), f'Nr. {k}', '', [])['inhalt'][0][2].append(p(' '.join(saetze)))
    # Anlage 2
    d = pdfplumber.open(f'{pdf}/rp-vvtb-a2.pdf'); folge = []
    for nr, s in enumerate(d.pages, 1):
        aussen = []
        for t in sorted(s.find_tables(), key=lambda t: -(t.bbox[2] - t.bbox[0])):
            if not any(b[1] - 2 <= t.bbox[1] and t.bbox[3] <= b[3] + 2 for b in aussen): aussen.append(t.bbox)
        teil = [(z['top'], 'z', nr, z) for z in zeilen(s, aussen)] + [(b[1], 't', nr, tabelle(s, b, (b[0], 319.5, b[2]) if nr < 8 else (b[0], 125.5, 264.5, 451, b[2]) if b[1] > 500 else (b[0], 129.5, 275.5, 451.5, b[2]))) for b in aussen]
        folge += [x[1:] for x in sorted(teil, key=lambda x: x[0])]
    akt = None; glied = []; alt = None; g2 = [B2]

    def an(inhalt):  # an den letzten Absatz des laufenden Teils
        akt['inhalt'][-1][2].append(inhalt)
    kopf = {}
    for art, nr, z in folge:
        if art == 't':
            rows = z; k = [r for r in rows if r[0] in ('Lfd. Nr.', '1') or re.match(r'(Mustervorschrift in der|Musterbauordnung$|Musterbauvorlagenverordnung \(MBauVorlV\)$|MVV TB$)', r[0])][:2 if len(rows[0]) == 4 else 1]
            rest = [r for r in rows if r not in k]; letzt = akt['inhalt'][-1][2][-1] if akt['inhalt'][-1][2] else None
            if len(rows[0]) == 2:
                if letzt and letzt[0] == 't' and letzt[1] == [[[x, 1, 1] for x in k[0]]]:  # Fortsetzung auf der nächsten Seite
                    if nr in (2, 3): letzt[2][-1] = [[verbinde([a[0], b]) if b else a[0], 1, 1] for a, b in zip(letzt[2][-1], rest[0])]; rest = rest[1:]
                    letzt[2].extend([[x, 1, 1] for x in r] for r in rest)
                else: an(['t', [[[x, 1, 1] for x in r] for r in k], [[[x, 1, 1] for x in r] for r in rest]])
                continue
            for r in rest:
                if re.fullmatch(r'A 2\.2\.[12]', r[0]): akt = neu(r[0].lower().replace(' ', '-').replace('.', '-'), 'Nr. ' + r[0], r[1], g2 + [glied[0], kopf['A 2.2']]); an(['t', [[[x, 1, 1] for x in q] for q in k], []]); continue
                if not akt['inhalt'][-1][2] or akt['inhalt'][-1][2][-1][0] != 't': an(['t', [[[x, 1, 1] for x in q] for q in k], []])
                ziel = akt['inhalt'][-1][2][-1][2]
                if not r[0]: ziel[-1] = [[verbinde([a[0], b]) if b else a[0], 1, 1] for a, b in zip(ziel[-1], r)]
                else: ziel.append([[x, 1, 1] for x in r])
            alt = None; continue
        t = z['text']; abstand = z['top'] - alt['bottom'] if alt and alt['seite'] == nr else 99; z['seite'] = nr
        if nr == 1 and not akt and not re.match(r'1\. Die in der', t): alt = z; continue
        if m := re.match(r'([1-4])\. (?=Die in der|Für die in der|Warnvermerke|In Rheinland-Pfalz gelten)', t):
            akt = neu('anlage-2-' + m[1], 'Anlage 2 Nr. ' + m[1], '', []); an(p(t[3:])); alt = z; continue
        if z['fett']:
            if m := re.match(r'(A \d) ([A-Z].*)', t): glied = [m[1] + ' · ' + m[2]]; alt = z; akt = neu(m[1].lower().replace(' ', '-'), 'Nr. ' + m[1], m[2], g2) if m[1] == 'A 3' else None; continue
            if m := re.match(r'(A \d\.\d(?:\.\d)?) ([A-Z].*)', t):
                if m[1] == 'A 2.2': kopf['A 2.2'] = m[1] + ' · ' + m[2]; alt = z; continue
                akt = neu(m[1].lower().replace(' ', '-').replace('.', '-'), 'Nr. ' + m[1], m[2], g2 + glied); alt = z; continue
            if m := re.match(r'Anlage (A [\d./]+)$', t): akt = neu('anlage-' + re.sub(r'[ ./]+', '-', m[1].lower()), 'Anlage ' + m[1], '', g2 + glied + ['Anlagen']); alt = z; continue
            if t.startswith('Technische Anforderungen an Bauteile') and 'A 2.2' in kopf: kopf['A 2.2'] = verbinde([kopf['A 2.2'], t]); alt = z; continue
            if re.match(r'Zur? ', t): akt['titel'] = t; alt = z; continue
            raise SystemExit('fette Zeile: ' + t)
        a = akt['inhalt']; formel = any(ord(c) > 0x1d400 for c in t) or nr == 8 and re.fullmatch(r'\d|2\(3.*', t)
        if formel:
            f = 'M_r,Ed = r_k β N_2,Ed / (2 (3 + β²))' if '7.15' in str(a[-1][2][-1]) else 'M_F,Ed = + (p_v,Ed r³ / (2 tan α)) · (β / sin β − 1)'
            if a[-1][2][-1] != p(f) and 'Gleichung (7.' in str(a[-1][2][-1]): an(p(f))
            alt = z; continue
        if akt['schluessel'].startswith('anlage-a') and z['x'] < 73 and (m := re.match(r'(\d)\.? (?=[A-ZD])', t)) and not re.match(r'\d+\. Berichtigung', t): a.append(['a', m[1], [p(t[m.end():])]]); alt = z; continue
        if m := re.match(r'([ab])\.\) ', t):
            if m[1] == 'a': an(['l', []])
            a[-1][2][-1][1].append([m[1] + '.)', [p(t[m.end():])]]); alt = z; continue
        ziel = a[-1][2][-1][1][-1][1] if a[-1][2] and a[-1][2][-1][0] == 'l' and z['x'] > 110 else a[-1][2]
        neuer = abstand > 8 and not (abstand == 99 and alt and not re.search(r'[.:]$', alt['text'])) or re.match(r'Bei der Anwendung der Technischen Baubestimmung ist Folgendes|Für Geräusche, die|\* Die Hinweise|Mit der nachstehenden|„?ANMERKUNG|ersetzt\.$|Hinweis:$', t) or not ziel or ziel[-1][0] != 'p'
        if neuer: ziel.append(p(t))
        else: ziel[-1][1] = verbinde([ziel[-1][1], t])
        alt = z
    for t in teile: t['inhalt'] = [x for x in t['inhalt'] if x[2]]
    return [t for t in teile if t['inhalt']], {}


gesetz('rp-vvtb', giltAb='2025-11-20', stand='vom 2. Oktober 2025, mit der MVV TB 2025/1 als Anlage 1', quelle='Ministerium der Finanzen Rheinland-Pfalz (mkbwk.rlp.de)', lies=vvtb)
