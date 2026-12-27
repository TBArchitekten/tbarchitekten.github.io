"""Schleswig-Holstein: Das Gesetz- und Verordnungsblatt steht nicht frei im Netz. Der Landtag beschließt in der Fassung der Beschlussempfehlung seines Ausschusses;
deren rechte Spalte ist der Wortlaut (Informationssystem des Landtags, e-lissh.landtag.ltsh.de, mit Abstimmung und Fundstelle im Gesetzblatt)."""
L = 'https://e-lissh.landtag.ltsh.de/infothek/wahl%d/drucks/%05d/drucksache-%d-%05d.pdf'
def drs(wp, nr): return heft(f'sh-drs-{wp}-{nr:05d}', L % (wp, nr // 100 * 100, wp, nr))


def tausche(*paare):
    """Von Hand, an der genannten Stelle: (Ort, alt, neu); steht «alt» dort nicht genau einmal, bricht es ab."""
    def f(g):
        for x in paare: g.ersetze(x[0], x[1], x[2], *(x[3:4] or (1,)))
    return f


def note(par, absatz, text, statt=None):
    """Eine Fußnote am Ende ihres Absatzes; statt: die bisherige mit diesem Zeichen wird ersetzt."""
    def f(g):
        a = next(a for a in g.teil(par)['inhalt'] if a[1] == absatz)
        if statt: a[2][:] = [x for x in a[2] if not (x[0] == 'f' and x[1].startswith(statt))]
        a[2].append(['f', text])
    return f


def nacheinander(*l):
    def f(g):
        for x in l: x(g)
    return f


MASCHINEN = '¹ Richtlinie 2006/42/EG des Europäischen Parlaments und des Rates vom 17. Mai 2006 über Maschinen und zur Änderung der Richtlinie 95/16/EG (Abl. L 157 S. 24), zuletzt geändert durch Verordnung (EU) Nr. 1243/2019 vom 20.06.2019 (ABl. L 198, S. 241), berichtigt durch ABl. L 076, S. 35 – Maschinenrichtlinie.'
ERNEUERBARE = '² Richtlinie (EU) 2018/2001 des Europäischen Parlaments und des Rates vom 11. Dezember 2018 zur Förderung der Nutzung von Energie aus erneuerbaren Quellen (ABl. L 328 vom 21.12.2018, S. 82; ber. ABl. L 311 vom 25.09.2020, S. 11, L 041 vom 22.02.2022, S. 37), geändert durch Delegierte Verordnung (EU) 2022/759 der Kommission vom 17. Dezember 2021 (ABl. L 139 vom 18.5.2022, S. 1).'
BAUPRODUKTE = ' Verordnung (EU) Nummer 305/2011 des Europäischen Parlaments und des Rates vom 9. März 2011 zur Festlegung harmonisierter Bedingungen für die Vermarktung von Bauprodukten und zur Aufhebung der Richtlinie 89/106/EWG des Rates (ABl. L 88 S. 5, zuletzt ber. 2015 ABl. L 92 S. 118), zuletzt geändert durch Delegierte Verordnung (EU) Nummer 574/2014 der Kommission vom 21. Februar 2014 (ABl. L 159 S. 41)'
def fussnote_2021(g, pdf): note('2', '11', '¹' + BAUPRODUKTE)(g)


def nachweise(g):
    """§ 66 Abs. 2: Satz 3 wird am Semikolon geteilt, der bisherige Satz 4 fällt weg."""
    g.ersetze('66/2', 'verantwortlich; für das', 'verantwortlich. Für das')
    a = next(a for a in g.teil('66')['inhalt'] if a[1] == '2'); alt = ' Die in Satz 1 genannten Personen haben bei der Bauausführung die Einhaltung der bautechnischen Anforderungen zu überwachen und zu bescheinigen; Satz 3 letzter Halbsatz gilt entsprechend.'
    p = [x for x in a[2] if x[0] == 'p' and alt in x[1]]
    if len(p) != 1: raise SystemExit('§ 66 Abs. 2 Satz 4 nicht gefunden')
    p[0][1] = p[0][1].replace(alt, '')


def schon(ort_, text):
    """Steht schon so da: Der Ausschuss hatte es 2021 richtig geschrieben, erst das Gesetzblatt nicht."""
    def f(g): g.ersetze(ort_, text, text)
    return f


VON_2024 = {'26.b': schon('85/5', '§ 27 Absatz 5 ÜAnlG'), '2.a.cc': note('1', '2', MASCHINEN), '3.a.bb': note('2', '4', ERNEUERBARE), '3.c': nacheinander(tausche(('2/11', '305/2011¹', '305/2011³')), note('2', '11', '³' + BAUPRODUKTE, '¹')), '18.a.aa': nachweise, '18.a.bb': lambda g: None}
def beschlossen_2026(g):
    for p, a in (('1', '2'), ('66', '3')): note(p, a, 'Ab 14.01.2027 gilt für Windenergieanlagen die Fassung in § 87 Absatz 5.')(g)
    """Der Landtag hat § 71 und § 75 am 11.12.2026 geändert (Drucksache 20/5135, Artikel 7), in Kraft am Tag nach der Verkündung; das Gesetzblatt stand am 26.12.2026 noch aus."""
    note('71', g.teil('71')['inhalt'][0][1], 'Der Landtag hat am 11.12.2026 eine neue Fassung von § 71 beschlossen (Drucksache 20/5135, Artikel 7). Sie gilt ab dem Tag nach der Verkündung: § 123 der Gemeindeordnung findet keine Anwendung, die Genehmigung gilt zugleich als Ersatzvornahme, die Gemeinde ist vorher anzuhören.')(g)


Q = 'Schleswig-Holsteinischer Landtag: beschlossene Fassungen (Drucksachen 19/3365, 20/1878, 20/2644, 20/5135)'

gesetz('sh-lbo', giltAb='', absetzen=[('66', 'muss der Standsicherheitsnachweis durch ein Prüfamt')], worte={'[Datum des Inkrafttretens des Gesetzes]': '5. Juli 2024', 'Übergangsvorschiften': 'Übergangsvorschriften', 'Ingenieurkammergesetzeseingetragen': 'Ingenieurkammergesetzes eingetragen', '305/ 2011': '305/2011'}, stand='in der Fassung vom 5. Juli 2024 (GVOBl. Schl.-H. S. 504), geändert durch Artikel 5 des Gesetzes vom 13. Dezember 2024 (GVOBl. Schl.-H. S. 875)', quelle=Q,
    stamm=dict(heft=drs(19, 3365), spalten=1, seiten=(3, 115), kopf=60, fuss=48, klein=9.6, synopse=dict(links=76.3, rechts=302.8), feste=(302.8, 521.5), einzug=30, versetzt=10, ab=r'^\(Landesbauordnung – LBO\)$', bis=r'^Artikel 2$', gelesen={r'^72a$': '§ 72a'}), stamm_hand=fussnote_2021,
    aenderungen=[dict(titel='20.03.2024 Artikel 1', heft=drs(20, 1878), spalten=1, seiten=(3, 28), kopf=114, fuss=46, synopse=dict(links=76.3, rechts=299.4), feste=(299.4, 511.9), einzug=30, versetzt=10, ab=r'^Artikel 1$', bis=r'^Artikel 2$',
        gelesen={r'^durch die Wörter “entfällt, ersetzt oder$': 'durch die Wörter „entfällt, ersetzt oder', r'^men\.$': 'men.“'}, hand=VON_2024),
        dict(titel='13.12.2024 Artikel 5', heft=drs(20, 2644), spalten=1, seiten=(60, 60), kopf=60, fuss=50, ab=r'^Artikel 5$', bis=r'^Artikel 6$', gelesen={r'^In § 58a Absatz 1 wird nach Satz 1 wird': '1. In § 58a Absatz 1 wird nach Satz 1'}, danach=beschlossen_2026)])

def dschg_2014(g, pdf):
    """Die Präambel steht vor § 1 (Seiten 4 und 5, rechte Spalte); in § 9 zählt der Ausschuss den bisherigen Absatz 4 als Absatz 3."""
    import logging, pdfplumber
    logging.getLogger('pdfminer').setLevel(logging.ERROR); z = []
    with pdfplumber.open(pdf + '/sh-drs-18-02507.pdf') as d:
        for n in (3, 4): s = d.pages[n]; z += [x['text'].strip() for x in s.crop((305, 60, s.width, s.height - 50)).extract_text_lines()]
    text = G.P.verbinde(z[z.index('Präambel') + 1:z.index('Abschnitt 1')])
    if not (text.startswith('Grundlage für die Gestaltung der Zukunft ist die Erinnerung') and text.endswith('an der Substanzerhaltung orientieren.')): raise SystemExit('Präambel: ' + text[:200])
    g.teile.insert(0, {'schluessel': 'praeambel', 'nr': 'Präambel', 'titel': '', 'gliederung': [], 'inhalt': [['a', '', [['p', text]]]]})
    a = [x for x in g.teil('9')['inhalt'] if x[1] == '4']
    if [x[1] for x in g.teil('9')['inhalt']] != ['1', '2', '4']: raise SystemExit('§ 9: andere Absätze')
    a[0][1] = '3'


def dschg_2026(g):
    """Der Landtag hat am 11.12.2026 § 16 Abs. 3 Satz 2 angepasst (Drucksache 20/5135, Artikel 6), in Kraft am Tag nach der Verkündung; das Gesetzblatt stand am 26.12.2026 noch aus."""
    note('16', '3', 'Der Landtag hat am 11.12.2026 eine Berichtigung beschlossen: Gemeint ist § 89 Absatz 3 der Gemeindeordnung (Drucksache 20/5135, Artikel 6). Sie gilt ab dem Tag nach der Verkündung.')(g)


# Das Denkmalschutzgesetz: angenommen in der Fassung der rechten Spalte (Plenarprotokoll 18/77 vom 12.12.2014), danach zwei Änderungen, beide wie im Entwurf der Landesregierung beschlossen
gesetz('sh-dschg', giltAb='', stand='vom 30. Dezember 2014 (GVOBl. Schl.-H. 2015 S. 2), geändert durch Artikel 5 des Gesetzes vom 1. September 2020 (GVOBl. Schl.-H. S. 508)', quelle='Schleswig-Holsteinischer Landtag: beschlossene Fassungen (Drucksachen 18/2507, 19/1966)',
    stamm=dict(heft=drs(18, 2507), spalten=1, seiten=(4, 23), kopf=60, fuss=50, synopse=dict(links=71, rechts=315), feste=(315, 526), einzug=30, versetzt=10, ab=r'^Präambel$'), stamm_hand=dschg_2014,
    aenderungen=[dict(titel='01.09.2020 Artikel 5', heft=drs(19, 1966), spalten=1, seiten=(16, 16), kopf=60, fuss=50, ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 6$', danach=dschg_2026)])

def sbstg_2009(g, pdf):
    """Zwei Änderungsanträge angenommen: Drucksachen 16/2721 (Ziffer 6) und 16/2728 (Ziffer 10), beide zu § 23 Abs. 4; in der Fassung, die das Gesetz vom 29. März 2022 zitiert."""
    g.ersetze('23/4', 'für einen bestimmten Zeitraum die Aufnahme', 'für einen bestimmten Zeitraum in der Regel nicht länger als drei Monate die Aufnahme')


def siegel_2010(g):
    """17. Dezember 2010, Artikel 25: «In § 9 Absatz 1 werden die Sätze 4 und 5 durch einen neuen Satz 4 ersetzt»"""
    g.ersetze('9/1', 'Anbieter sollen sich um ein Gütesiegel bewerben. Das zuständige Ministerium wird ermächtigt, durch Verordnung das Nähere zu regeln.', 'Anbieter können ein Qualitätssiegel führen, das von einem unabhängigen und qualifizierten Zertifizierer auf der Grundlage der DIN 77800 „Betreutes Wohnen für ältere Menschen“ nach dem Stand der Ausgabe September 2006 (DIN-Anzeiger für technische Regeln/DIN-Mitteilungen September 2006) vergeben wird.')


def ueberschrift(alt, neu):
    """Die Überschrift eines Teils oder Abschnitts steht bei jedem Paragrafen, der darin liegt."""
    def f(g):
        n = 0
        for x in g.teile:
            for i, y in enumerate(x['gliederung']):
                if y == alt: x['gliederung'][i] = neu; n += 1
        if not n: raise SystemExit('Überschrift nicht gefunden: ' + alt)
    return f


def nichts(g): pass
D3 = 'Dritter Teil Voraussetzungen und Pflichten für den Betrieb von besonderen Wohn-, Pflege- und Betreuungsformen sowie von stationären Einrichtungen'
# Vier Stellen lauten im Gesetzblatt von 2009 anders als in der Drucksache; die Änderung von 2022 nennt ihren Wortlaut (§ 3 Abs. 2, § 5, § 13 Abs. 1 Nr. 4, § 19 Abs. 3).
VON_2022 = {
    '2.a.bb': tausche(('1', 'Behinderungen auf:', 'Behinderungen auf')),
    '3.e': lambda g: g.absatz('2/5', """(5) Dieses Gesetz soll auch zur Sicherung der entsprechenden Rechte nach dem Übereinkommen der Vereinten Nationen vom 13. Dezember 2006 über die Rechte von Menschen mit Behinderungen (BGBl. 2008 II S. 1419, 1420) und der Charta der Rechte hilfe- und pflegebedürftiger Menschen beitragen. Auf das Übereinkommen und die Charta ist in den Versorgungsformen nach §§ 7 und 8 durch Aushang hinzuweisen und sie sind auf Anfrage unentgeltlich zugänglich zu machen. Die Zugänglichmachung ist in Form und Verständlichkeit auf die jeweilige Zielgruppe abzustimmen."""),
    '4.b.bb': tausche(('3/2', 'über Einrichtungen im Sinne der §§ 7 bis 10', 'über Versorgungsformen im Sinne der §§ 7 bis 9'), ('3/2', 'die Schaffung von Einrichtungen im Sinne der §§ 7 bis 10', 'die Schaffung von Versorgungsformen im Sinne der §§ 7 bis 9')),
    '6': tausche(('5', 'Menschen mit Pflege- und Betreuungsbedarf', 'Menschen mit Pflegebedarf oder Behinderungen')),
    '7.a': lambda g: (g.absatz('6/1', """(1) Dieses Gesetz gilt vorbehaltlich abweichender Regelungen in §§ 7 bis 9 für volljährige Menschen mit Pflegebedarf oder mit Behinderungen und für volljährige Menschen, die von Pflegebedarf oder Behinderungen bedroht sind, wenn sie in einer stationären Einrichtung oder gleichgestellten Wohnform (§ 7 Absatz 1 und Absatz 1a) oder in einer anbieterverantworteten Wohn-, Pflege- und Betreuungsform (§ 8) leben."""),
        g.absatz('6/2', """(2) Der Erste Teil des Gesetzes gilt auch für Menschen im Sinne von Absatz 1, die nicht in einer in Absatz 1 genannten Einrichtung, Wohnform oder Wohn-, Pflege- und Betreuungsform leben.""")),
    '8.b.bb': lambda g: g.punkt('7/1', '4', 'in denen Menschen mit Pflegebedarf oder Behinderungen die Wohnraumüberlassung und die Leistungen der Pflege, der Betreuung und Assistenz und der hauswirtschaftlichen Versorgung, der Unterstützung oder der Beratung bei der hauswirtschaftlichen Versorgung vertraglich nicht mit verschiedenen Leistungserbringern einzeln regeln können.'),
    '8.d': lambda g: g.absatz('7/2', """(2) Für folgende Versorgungsformen gelten ausschließlich § 8 Absatz 3 und 4 und §§ 12 bis 13 entsprechend:
1. Einrichtungen der Tages- oder Nachtpflege im Sinne des Elften Buches Sozialgesetzbuch,
2. Einrichtungen der Kurzzeitpflege im Sinne des Elften Buches Sozialgesetzbuch,
3. Altenheime, die Unterkunft, Verpflegung und Betreuung gewähren,
4. stationäre Hospize im Sinne des Fünften Buches Sozialgesetzbuch,
5. Einrichtungen, die den Bestimmungen der §§ 45 bis 49 Achtes Buch Sozialgesetzbuch unterliegen und in denen vereinzelt volljährige Menschen mit Pflegebedarf oder Behinderung wohnen,
6. Wohn- und Betreuungsformen, in denen volljährige Menschen mit Behinderungen Leistungen der Betreuung und Assistenz und der hauswirtschaftlichen Versorgung nicht über Tag und Nacht erhalten können."""),
    '9.b': lambda g: (g.absatz('8/1', """(1) Anbieterverantwortete Wohn-, Pflege- und Betreuungsformen im Sinne dieses Gesetzes sind durch Dritte organisierte Formen eines gemeinschaftlichen Wohnens, in denen mehrere Menschen mit Pflegebedarf oder Behinderungen neben der Wohnraumüberlassung ambulante Leistungen der Pflege oder der Betreuung und Assistenz in Anspruch nehmen müssen, und in denen Wahlfreiheit in Bezug auf den Anbieter der Pflege- und der Betreuungs- und Assistenzleistung besteht und die Menschen mit Pflegebedarf oder Behinderungen die Möglichkeit haben, den Alltag des gemeinschaftlichen Wohnens wesentlich zu gestalten und zu beeinflussen. Eine Organisation durch Dritte liegt vor, wenn Personen, die nicht als An- und Zugehörige oder gesetzliche Vertreter der Menschen mit Pflegebedarf oder Behinderungen handeln, gewerblich an der Schaffung oder der Gestaltung der Wohn-, Pflege- und Betreuungsform beteiligt sind."""),
        g.absatz('8/2', """(2) Für selbstverantwortlich organisierte und geführte Formen eines gemeinschaftlichen Wohnens, in denen Leistungen der Pflege- sowie der Betreuung und Assistenz erbracht werden, gelten ausschließlich die Vorschriften des Ersten Teils und der nachfolgende Absatz 3 Satz 2 und 4.""")),
    '11': lambda g: g.ohne_paragraf('10', '(gestrichen)'),
    '12': ueberschrift(D3, D3.replace('besonderen', 'anbieterverantworteten') + ' und diesen gleichgestellten Wohnformen'),
    '13': ueberschrift('Abschnitt I Betrieb besonderer Wohn-, Pflege- und Betreuungsformen', 'Abschnitt I Betrieb anbieterverantworteter Wohn-, Pflege- und Betreuungsformen'),
    '15.c': tausche(('13/1', 'Die Anzeige muss insbesondere umfassen:', 'Die Anzeige muss umfassen'), ('13/1', 'des Trägers und des Betriebs', 'des verantwortlichen Anbieters und der beabsichtigten Wohn-, Pflege- und Betreuungsform'),
        ('13/1', 'der Leitung des Betriebs sowie der Pflegedienstleitung oder der entsprechenden Leitung in Einrichtungen der Hilfe für behinderte Menschen', 'der für den verantwortlichen Anbieter vertretungsberechtigten Person'), ('13/1', 'die Nutzungsart des Betriebs', 'die Nutzungsart der Wohn-, Pflege- und Betreuungsform'),
        ('13/1', 'eine Beratung hinsichtlich der Belange des vorbeugenden Brandschutzes', 'eine Brandverhütungsschau'), ('13/1', '§ 23 Abs. 1', '§ 23 Absatz 1'), ('13/1', 'Gesetz vom 7. Januar 2008 (GVOBl. Schl.-H. S. 12)', 'Gesetz vom 2. Mai 2010 (GVOBl. Schl.-H. S. 162)'), ('13/1', 'stattgefunden hat', 'stattgefunden hat (Brandverhütungsschaubericht)'),
        ('13/1', 'abzuschließenden Verträge.', 'abzuschließenden Verträge,')),
    '15.d.aa': lambda g: (g.punkt('13/1', '7', 'eine Erklärung darüber, welche rechtlichen und wirtschaftlichen Beziehungen zwischen den Leistungserbringern der Pflege- oder Betreuungs- beziehungsweise und Assistenzleistungen und dem Anbieter des Wohnraums bestehen.', hinter='6'),
        g.ersetze('13/2', 'Die zuständige Behörde kann weitere Angaben', 'Die zuständige Behörde kann dem oder der Anzeigenden gegenüber feststellen, inwieweit gemäß den Angaben nach Absatz 1 ein ordnungsgemäßer Betrieb erwartet werden kann. Die zuständige Behörde kann weitere Angaben')),
    '15.d.cc': tausche(('13/2', 'Stehen die Leitung, die Pflegedienstleitung oder die entsprechende Leitung in Einrichtungen der Hilfe für behinderte Menschen', 'Steht die für den verantwortlichen Anbieter vertretungsberechtigte Person')),
    '15.e.aa': tausche(('13/3', 'mitzuteilen', 'anzuzeigen')), '15.f': tausche(('13/4', 'der zuständigen Behörde unverzüglich mitzuteilen', 'der zuständigen Behörde unverzüglich anzuzeigen'), ('13/4', 'Dabei sind Angaben', 'Dabei sind im Falle von Satz 1, 1. Alternative Angaben'), ('13/4', 'mit den Bewohnerinnen und Bewohnern zu machen.', 'mit den Bewohnerinnen und Bewohnern zu machen. Absatz 2 Satz 1 und 2 gilt entsprechend.')),
    '16': ueberschrift('Abschnitt II Betrieb stationärer Einrichtungen, Mitwirkung und Prüfung', 'Abschnitt II Betrieb stationärer Einrichtungen und diesen gleichgestellter Wohnformen; Mitwirkung und Prüfung'),
    '17.b': tausche(('14/1', 'Die Träger und die Leitungen der stationären Einrichtung müssen insbesondere', 'Der Träger und die Leitung der stationären Einrichtung, der Anbieter einer gleichgestellten Wohnform sowie die jeweils für den Träger oder Anbieter vertretungsberechtigte Person müssen insbesondere'),
        ('14/1', 'des Wohnens, der Betreuung, der', 'des Wohnens, der Betreuung und Assistenz, der'), ('14/1', 'Stand der fachlichen Erkenntnisse sowie', 'Stand der fachlichen und wissenschaftlichen Erkenntnisse sowie'), ('14/1', 'bei Menschen mit Behinderung ihre', 'bei Menschen mit Behinderungen ihre'),
        ('14/1', 'der Hilfe für behinderte Menschen sind', 'der Hilfe für Menschen mit Behinderungen sind'), ('14/1', 'ein anerkanntes Verfahren', 'ein nach dem allgemeinen Stand der fachlichen und wissenschaftlichen Erkenntnisse anerkanntes Verfahren')),
    '17.c.aa': tausche(('14/2', 'Der Träger einer stationären Einrichtung muss', 'Der Träger einer stationären Einrichtung, der Anbieter einer gleichgestellten Wohnform sowie die jeweils für den Träger oder Anbieter vertretungsberechtigte Person muss')),
    '19.d.bb': lambda g: anhaengen(g, '16', '3', 'Beiräte in Wohnformen zur Betreuung und Assistenz von Menschen mit Behinderungen sind durch eine unabhängige Begleitung bei der Erfüllung ihrer Aufgaben zu unterstützen.'),
    '20.e': tausche(('17/1', 'sich beim Träger, bei der', 'sich beim Träger der stationären Einrichtung oder beim Anbieter der gleichgestellten Wohnform, bei der')),
    '22.a': tausche(('19/1', 'dem Medizinischen Dienst der Krankenversicherung und den zuständigen Trägern der Sozialhilfe', 'dem Medizinischen Dienst, dem Prüfdienst des Verbandes der Privaten Krankenversicherung e.V., den für die infektionshygienische Überwachung nach § 23 Absatz 6a des Infektionsschutzgesetzes zuständigen Gesundheitsämtern und den zuständigen Trägern der Eingliederungshilfe und der Sozialhilfe')),
    '22.b': tausche(('19/3', 'mit anderen öffentlichen Stellen', 'mit anderen Behörden und öffentlichen Stellen'), ('19/3', 'über die Brandverhütungsschau vom 13. August 1998 (GVOBl. Schl.-H. S. 242)', 'über die Brandverhütungsschau von 2008 (GVOBl. Schl.-H. S. 586), zuletzt geändert durch Verordnung vom 4. Oktober 2018 (GVOBl. Schl.-H. S. 658),')),
    '22.c.bb': tausche(('19/5', 'Werden bis zum Ablauf des nächsten Kalendermonats keine Einwendungen erhoben,', 'Erheben die in Absatz 1 und 3 genannten Behörden und Stellen bis zum Ablauf des nächsten Kalendermonats keine Einwendungen,')),
    '25': ueberschrift('Abschnitt III Maßnahmen zur Qualitätssicherung in stationären Einrichtungen', 'Abschnitt III Maßnahmen zur Qualitätssicherung in stationären Einrichtungen und diesen gleichgestellten Wohnformen'),
    '27.b.cc': tausche(('23/3', 'können der Träger der Einrichtung oder', 'können der Träger der stationären Einrichtung, der Anbieter der gleichgestellten Wohnform oder')),
    '30.a': tausche(('26', 'bei stationären Einrichtungen zu regeln', 'bei stationären Einrichtungen und diesen gleichgestellten Wohnformen zu regeln')),
    '31.d': tausche(('27/3', 'speichern oder an Dritte übermitteln', 'verarbeiten')),
    '34.a': tausche(('30/1', 'Bürgermeister der kreisfreien Städte.', 'Bürgermeister der kreisfreien Städte (Wohnpflegeaufsicht).')),
    '35': lambda g: (g.paragraf('31', 'Übergangsvorschrift', '§ 7 Absatz 1a Satz 2 Nummer 4 ist erst zwölf Monate nach dem Ersten des Monats anzuwenden, der auf das Inkrafttreten der Änderung vom 29. März 2022 folgte.'), note('31', '', 'Im Gesetzblatt steht hier der Tag selbst; die Drucksache lässt ihn offen. Er ist vorbei.')(g))}


def anhaengen(g, par, absatz, satz):
    """Einen Satz an das Ende eines Absatzes setzen."""
    a = next(a for a in g.teil(par)['inhalt'] if a[1] == absatz); p = [x for x in a[2] if x[0] == 'p'][-1]; p[1] = p[1].rstrip() + ' ' + satz


gesetz('sh-sbstg', giltAb='', stand='vom 17. Juli 2009 (GVOBl. Schl.-H. S. 402), zuletzt geändert durch Artikel 3 des Gesetzes vom 16. Dezember 2026 (GVOBl. Schl.-H. 2026/124)', quelle='Schleswig-Holsteinischer Landtag: beschlossene Fassungen (Drucksachen 16/2704, 17/1042, 19/2941, 20/948, 20/4881); § 3 Abs. 2, § 5, § 13 Abs. 1 Nr. 4 und § 19 Abs. 3 nach dem Wortlaut, den die Änderung von 2022 nennt',
    stamm=dict(heft=drs(16, 2704), spalten=1, seiten=(3, 32), kopf=60, fuss=50, synopse=dict(links=71, rechts=308), feste=(308, 521.5), einzug=30, versetzt=10), stamm_hand=sbstg_2009,
    aenderungen=[
        dict(titel='17.12.2010 Artikel 25', heft=drs(17, 1042), spalten=1, seiten=(112, 112), kopf=60, fuss=50, synopse=dict(links=59, rechts=302), ab=r'^Artikel 25$', bis=r'^Artikel 26$', hand={'': siegel_2010}),
        dict(titel='29.03.2022 Artikel 1', heft=drs(19, 2941), spalten=1, seiten=(15, 39), kopf=60, fuss=53, ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand=VON_2022),
        dict(titel='30.05.2023 Artikel 5', heft=drs(20, 948), spalten=1, seiten=(19, 19), kopf=100, fuss=50, synopse=dict(links=76, rechts=303), ab=r'^Artikel 5$', bis=r'^Artikel 6$', hand={'2': tausche(('26', 'bei stationären Einrichtungen und diesen gleichgestellten Wohnformen zu regeln', 'bei stationären Einrichtungen, diesen gleichgestellten Wohnformen und Versorgungsformen nach § 7 Absatz 2 zu regeln'))}),
        dict(titel='16.12.2026 Artikel 3', heft=drs(20, 4881), spalten=1, seiten=(6, 7), kopf=115, fuss=56, synopse=dict(links=74, rechts=301), ab=r'^Artikel 3$', bis=r'^Artikel 4$')])


# Seit Ende 2026 liest der Server des Office das Gesetz- und Verordnungsblatt selbst: Jahrgänge bis 2024 als eine Datei, seit 2025 jede Nummer für sich.
V = 'https://verkuendungsportal.schleswig-holstein.de/'
heft('sh-gvobl-2022', V + 'mm/gvobl_jahrgang_2022/GVOBl_2022.pdf')
QV = 'Gesetz- und Verordnungsblatt für Schleswig-Holstein (verkuendungsportal.schleswig-holstein.de)'; ENDE = r'^Die vorstehende Verordnung wird'
gesetz('sh-bauvorlvo', giltAb='2025-08-01', stand='vom 5. Januar 2022 (GVOBl. Schl.-H. S. 26), zuletzt geändert am 8. Juli 2025 (GVOBl. Schl.-H. 2025/109)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(55, 60), ab=r'^Anzeigen \(Bauvorlagenverordnung', bis=ENDE), aenderungen=[])
gesetz('sh-bevo', giltAb='2022-04-29', stand='vom 22. März 2022 (GVOBl. Schl.-H. S. 452)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(573, 576), ab=r'^\(Beherbergungsstättenverordnung', bis=ENDE), aenderungen=[])
gesetz('sh-vkvo', giltAb='2022-07-01', stand='vom 7. Juni 2022 (GVOBl. Schl.-H. S. 686)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(809, 818), ab=r'^\(Verkaufsstättenverordnung', bis=ENDE), aenderungen=[])
gesetz('sh-vstaettvo', giltAb='2022-09-23', stand='vom 6. September 2022 (GVOBl. Schl.-H. S. 810)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(939, 958), ab=r'^\(Versammlungsstättenverordnung', bis=ENDE), aenderungen=[])
