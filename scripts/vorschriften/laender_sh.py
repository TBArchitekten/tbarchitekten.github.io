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

gesetz('sh-lbo', lesung=2, rand_weg=r'^GesetzzurÄnderungderLandesbauordnung', giltAb='', absetzen=[('66', 'muss der Standsicherheitsnachweis durch ein Prüfamt')], worte={'Bauvorhabens,die': 'Bauvorhabens, die', '[Datum des Inkrafttretens des Gesetzes]': '5. Juli 2024', 'Übergangsvorschiften': 'Übergangsvorschriften', 'Ingenieurkammergesetzeseingetragen': 'Ingenieurkammergesetzes eingetragen', '305/ 2011': '305/2011'}, stand='in der Fassung vom 5. Juli 2024 (GVOBl. Schl.-H. S. 504), geändert durch Artikel 5 des Gesetzes vom 13. Dezember 2024 (GVOBl. Schl.-H. S. 875)', quelle=Q,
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


gesetz('sh-sbstg', rand_weg=r'^GesetzentwurfderLandesregierung', giltAb='2026-12-22', stand='vom 17. Juli 2009 (GVOBl. Schl.-H. S. 402), zuletzt geändert durch Artikel 3 des Gesetzes vom 16. Dezember 2026 (GVOBl. Schl.-H. 2026/124)', quelle='Schleswig-Holsteinischer Landtag: beschlossene Fassungen (Drucksachen 16/2704, 17/1042, 19/2941, 20/948, 20/4881); § 3 Abs. 2, § 5, § 13 Abs. 1 Nr. 4 und § 19 Abs. 3 nach dem Wortlaut, den die Änderung von 2022 nennt',
    stamm=dict(heft=drs(16, 2704), spalten=1, seiten=(3, 32), kopf=60, fuss=50, synopse=dict(links=71, rechts=308), feste=(308, 521.5), einzug=30, versetzt=10), stamm_hand=sbstg_2009,
    aenderungen=[
        dict(titel='17.12.2010 Artikel 25', heft=drs(17, 1042), spalten=1, seiten=(112, 112), kopf=60, fuss=50, synopse=dict(links=59, rechts=302), ab=r'^Artikel 25$', bis=r'^Artikel 26$', hand={'': siegel_2010}),
        dict(titel='29.03.2022 Artikel 1', heft=drs(19, 2941), spalten=1, seiten=(15, 39), kopf=60, fuss=53, ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand=VON_2022),
        dict(titel='30.05.2023 Artikel 5', heft=drs(20, 948), spalten=1, seiten=(19, 19), kopf=100, fuss=50, synopse=dict(links=76, rechts=303), ab=r'^Artikel 5$', bis=r'^Artikel 6$', hand={'2': tausche(('26', 'bei stationären Einrichtungen und diesen gleichgestellten Wohnformen zu regeln', 'bei stationären Einrichtungen, diesen gleichgestellten Wohnformen und Versorgungsformen nach § 7 Absatz 2 zu regeln'))}),
        dict(titel='16.12.2026 Artikel 3', heft=drs(20, 4881), spalten=1, seiten=(6, 7), kopf=115, fuss=56, synopse=dict(links=74, rechts=301), ab=r'^Artikel 3$', bis=r'^Artikel 4$')])



# Das Verkündungsportal hat jeden Jahrgang des Gesetz- und Verordnungsblatts bis 2023 als eine Datei, seit 2025 jede Nummer für sich. Es antwortet nur dem
# Server des Office (nurHier in quellen.mjs) und will 180 Sekunden Pause. Was bis Ende 2024 geändert wurde, sagt die «Systematische Übersicht» des Landes.
import os, re
V = 'https://verkuendungsportal.schleswig-holstein.de/'
for j in (2019, 2021, 2022, 2023): heft(f'sh-gvobl-{j}', V + f'mm/gvobl_jahrgang_{j}/GVOBl_{j}.pdf')
heft('sh-2025-109', V + 'home/gvobl/veroeffentlichungen/2025/2025_juli/2025-109_juli31.pdf?__blob=publicationFile&v=1')
QV = 'Gesetz- und Verordnungsblatt für Schleswig-Holstein (verkuendungsportal.schleswig-holstein.de)'; ENDE = r'^Die vorstehende Verordnung wird'
BILDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-bilder')


def anlagen_bauvorlvo(g, pdf):
    """Anlage 1 ist eine Zeichnung (S. 32), Anlage 2 der Kriterienkatalog (S. 33)."""
    datei = os.path.join(pdf, 'sh-gvobl-2022.pdf'); G.P.zeichnungen('sh-bauvorlvo', {'abbildungen': [{'name': 'sh-bauvorlvo-1', 'seite': 61, 'kasten': (84, 172, 522, 750)}]}, datei, BILDER)
    g.teile.append({'schluessel': 'anlage-1', 'nr': 'Anlage 1', 'titel': 'Zeichen und Farben für Bauvorlagen (zu § 7 Absatz 5 und § 8 Absatz 4)', 'gliederung': [], 'inhalt': [['a', '', [['b', 'sh-bauvorlvo-1', 'Zeichen und Farben',
        '1. Grenzen des Grundstücks: Violett, gestrichelte Linie. 2. vorhandene bauliche Anlagen oder Bauteile: Grau, gekreuzt schraffiert. 3. geplante bauliche Anlagen oder Bauteile: Rot, einfach schraffiert. 4. zu beseitigende bauliche Anlagen oder Bauteile: Gelb, Umriss mit Kreuzen. 5. Flächen, die von Baulasten betroffen sind: Braun, schraffiert ohne Umriss.']]]]})
    (_, leer, _), (name, k, bezug) = G.stuecke(datei, r'^(Kriterienkatalog)$', seiten=(62, 62), ab=r'^Anlage 2$', spalten=1)
    if leer or bezug != '(zu § 3 Nummer 4, § 4 Absatz 1 Nummer 3 und § 14)' or len(k[0][2]) != 2 or len(k[0][2][1][1]) != 8: raise SystemExit('Anlage 2 der BauVorlVO: ' + str(k)[:300])
    g.teile.append({'schluessel': 'anlage-2', 'nr': 'Anlage 2', 'titel': name + ' ' + bezug, 'gliederung': [], 'inhalt': k})


def elektronisch(g):
    """Artikel 2 Absatz 3 des Gesetzes vom 14. Dezember 2023 fasst «§ 1 Absatz 2 Satz 2» neu und nennt nur den ersten Halbsatz. Der zweite bleibt: § 2 verweist auf ihn."""
    g.ersetze('1/2', '§ 52a des Landesverwaltungsgesetzes bleibt unberührt; die Formerfordernisse', '§ 52a und § 337b des Landesverwaltungsgesetzes bleiben unberührt; die Formerfordernisse')
    if 'Nicht elektronisch nach § 1 Absatz 2 Satz 2 Halbsatz 2 eingereichte' not in str(g.teil('2')['inhalt']): raise SystemExit('BauVorlVO § 2 verweist nicht mehr auf den Halbsatz')
    note('1', '2', 'Das Gesetz vom 14. Dezember 2023 nennt als neuen Wortlaut von Satz 2 nur den ersten Halbsatz. Der zweite steht hier weiter, weil § 2 auf ihn verweist.')(g)


def dateien(g):
    """Artikel 2 Nummer 1 Buchstabe a der Verordnung vom 8. Juli 2025: «In Absatz 2 wird folgender Absatz 2a eingefügt», ohne Anführungszeichen."""
    k = g.teil('1')['inhalt']; i = next(i for i, a in enumerate(k) if a[1] == '2')
    k.insert(i + 1, ['a', '2a', [['p', 'Jede Bauvorlage, die in einem verifizierten Nutzerkonto im Sinne des § 3 Absatz 2 des Onlinezugangsgesetzes eingereicht wird, muss als einzelne Datei im archivfähigen PDF/A nach ISO 19005-1 erstellt sein. Dateianlagen innerhalb der PDF/A-Dateien sind unzulässig. Die Dateinamen der einzelnen Dateien müssen das Erstellungsdatum im Format Jahr, Monat, Tag (jjjjmmtt) und den Inhalt der Bauvorlage gemäß dieser Verordnung bezeichnen. Die oberste Bauaufsichtsbehörde kann darüberhinausgehende Anforderungen zu den Dateinamen bekannt geben. Die untere Bauaufsichtsbehörde kann die Dateigrößen aus technischen Gründen beschränken.']]])


def kriterien(g):
    """Artikel 2 Nummer 2 der Verordnung vom 8. Juli 2025: ein Satz am Ende der Anlage 2."""
    g.teil('anlage-2')['inhalt'][-1][2].append(['p', 'Ungeachtet des Vorliegens der Voraussetzungen nach Satz 1 ist eine Prüfpflicht der Standsicherheitsnachweise für verfahrensfreie Bauvorhaben nach § 61 Absatz 1 Nummer 1 LBO nicht erforderlich.'])


gesetz('sh-bauvorlvo', giltAb='2025-08-01', stand='vom 5. Januar 2022 (GVOBl. Schl.-H. S. 26), zuletzt geändert am 8. Juli 2025 (GVOBl. Schl.-H. 2025/109)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(55, 60), ab=r'^Anzeigen \(Bauvorlagenverordnung', bis=ENDE), stamm_hand=lambda g, pdf: (anlagen_bauvorlvo(g, pdf), g.ersetze('18/1', 'S. 87)*)außer', 'S. 87) außer')),
    aenderungen=[dict(titel='Verordnung vom 9. Oktober 2023', heft='sh-gvobl-2023', seiten=(513, 514), ab=r'^zur Änderung der Landesverordnung der Bauvorlagenverordnung', bis=r'^Artikel 2$'), dict(titel='Gesetz vom 14. Dezember 2023, Artikel 2 Absatz 3', nur=elektronisch),
        dict(titel='Verordnung vom 8. Juli 2025, Artikel 2', heft='sh-2025-109', seiten=(6, 7), spalten=1, ab=r'^Änderung der Bauvorlagenverordnung', bis=r'^Artikel 3$', hand={'1.a': dateien, '2': kriterien})])
def ohne_fussnote(p):
    """Die Fußnote der Überschrift, die mitten in § 2 Absatz 1 geriet: «… Beherbergung| des Europäischen … beachtet worden. von Gästen …»."""
    a, b = p[1].split('|'); weg, bleibt = b.split(' beachtet worden. '); p[1] = a.rstrip() + ' ' + bleibt
    if 'Informationsverfahren' not in weg or not bleibt.startswith('von Gästen'): raise SystemExit('BeVO § 2: ' + p[1][:200])


def geputzt(*l, danach=None):
    """Fußnoten und Sternchen, die der Satz des Blatts in den Text mischt: (Stelle, alt, neu)."""
    def tu(g, pdf=None):
        for stelle, alt, neu in l: g.ersetze(stelle, alt, neu)
        if danach: danach(g)
    return tu


def ueberschrift_32(g):
    """§ 32 VkVO: Die zweite Zeile der Überschrift steht nicht in der Mitte."""
    t = g.teil('32'); erste = t['inhalt'][0][2][0]
    if t['titel'] != 'Anwendung der Vorschriften auf bestehende' or erste[0] != 'p' or not erste[1].startswith('Verkaufsstätten '): raise SystemExit('VkVO § 32: ' + t['titel'] + ' | ' + str(erste)[:200])
    t['titel'] += ' Verkaufsstätten'; erste[1] = erste[1][len('Verkaufsstätten '):]


def tabelle_12(g):
    """§ 12 Absatz 1 VStättVO: Die Tabelle steht im Blatt in Spalten ohne Linien. Dazu die Fußnote zu § 39 und die beiden Muster."""
    k = g.teil('12')['inhalt'][0][2]; vor, rest = k[0][1].split(' Besucherplätze Damen Herren Toiletten Toiletten Urinalbecken '); i = rest.index('Die ermittelten Zahlen'); c = lambda *l: [[x, 1, 1] for x in l]
    z = re.findall(r'((?:bis|über) [\d ]*?\d(?: je weitere 100| 000 je weitere 100)?) (\d+(?:,\d)?) (\d+(?:,\d)?) (\d+(?:,\d)?)(?= )', rest[:i])
    if [y[0] for y in z] != ['bis 100', 'über 100 je weitere 100', 'über 1 000 je weitere 100', 'über 20 000 je weitere 100']: raise SystemExit(f'VStättVO § 12: {z}')
    k[0:1] = [['p', vor], ['t', [[['Besucherplätze', 1, 2], ['Damen', 1, 1], ['Herren', 2, 1]], c('Toiletten', 'Toiletten', 'Urinalbecken')], [c(*y) for y in z]], ['p', rest[i:]]]
    a = next(a for a in g.teil('39')['inhalt'] if a[1] == '2')[2]; j = next(j for j, x in enumerate(a) if x[0] == 'p' and x[1].startswith('⟨2⟩Richtlinie 2005/36/EG')); a[j] = ['f', '² ' + a[j][1][3:]]
    for n, titel, text in (('1', 'Befähigungszeugnis (zu § 39 Absatz 1)', 'Das Muster des Befähigungszeugnisses steht im GVOBl. Schl.-H. 2022 S. 828. Als Befähigungszeugnis kann auch ein Ausweis im Format 5,4 cm x 8,6 cm mit den erforderlichen Daten ausgestellt werden.'),
            ('2', 'Gastspielprüfbuch (zu § 45 Absatz 2)', 'Das Muster des Gastspielprüfbuchs hat sechs Seiten und steht im GVOBl. Schl.-H. 2022 S. 829 bis 834.')):
        g.teile.append({'schluessel': 'anlage-' + n, 'nr': 'Anlage ' + n, 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', [['f', text]]]]})


gesetz('sh-bevo', giltAb='2022-09-01', stand='vom 22. März 2022 (GVOBl. Schl.-H. S. 452)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(573, 576), ab=r'^\(Beherbergungsstättenverordnung', bis=ENDE), aenderungen=[],
    stamm_hand=geputzt(('2/1', ' 1 Die Verpflichtungen aus der Richtlinie 98/34/EG', '|'), ('17', 'S. 175)*) außer', 'S. 175) außer'), danach=lambda g: ohne_fussnote(g.teil('2')['inhalt'][0][2][0])))
gesetz('sh-vkvo', giltAb='2022-09-01', stand='vom 7. Juni 2022 (GVOBl. Schl.-H. S. 686)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(809, 818), ab=r'^\(Verkaufsstättenverordnung', bis=ENDE), aenderungen=[], stamm_hand=geputzt(('33', 'S. 536)*) außer', 'S. 536) außer'), danach=ueberschrift_32))
gesetz('sh-vstaettvo', lesung=1, worte={'Feuerw ehr': 'Feuerwehr'}, giltAb='2022-09-23', stand='vom 6. September 2022 (GVOBl. Schl.-H. S. 810)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(939, 956), ab=r'^\(Versammlungsstättenverordnung', bis=ENDE), aenderungen=[],
    stamm_hand=geputzt(('10/1', 'mite inander', 'miteinander'), ('44', 'mindestens 1: 200', 'mindestens 1:200'), ('49', '(GVOBl. Schl.- H. S. 245)*), geändert', '(GVOBl. Schl.-H. S. 245), geändert'), danach=tabelle_12))
# Die GarVO liegt dem Blatt als Scan bei: am Bild nachgelesen.
GARVO_BILD = {r'^[8S] ?(?=\d{1,2} [A-ZÄÖÜ])': '§ ', r'Innenwände\.und': 'Innenwände und', r'(?<![\d,.])\b8 (?=\d{1,2} (?:Absatz|LBO|Ab-|der\b))': '§ ', r'(?<![\d,.])\b88 (?=\d{1,2} und )': '§§ ', r'& (?=\d)': '§ ', r'^84(?: \|)?$': '§ 4', r'GVOBI': 'GVOBl', r' ?\|$': '', r' °$': '', r'^l: Dienst': '1. Dienst', r'^3: Betriebs': '3. Betriebs', r'FIä-$': 'Flä-', r'als 10\.m': 'als 10 m', r'^RE, 2,30': '1. 2,30', r'^; 2,40': '2. 2,40',
    r'^4\. \. 3,50': '4. 3,50', r'bestimmt\.ist': 'bestimmt ist', r'interpolieren\.:': 'interpolieren.', r'^es in Fahrgassen mit Gegen': '3. in Fahrgassen mit Gegen', r'^id bei offenen': '2. bei offenen', r'Fußbodenöber': 'Fußbodenober', r'^offenen Kleingaragen und anders': '1. offenen Kleingaragen und anders', r'^2 Kleingaragen und Räumen': '2. Kleingaragen und Räumen',
    r'^le m Mi oberirdischen': '1. in oberirdischen', r'^2\. „in sonstigen': '2. in sonstigen', r'Rauchabschhnitt': 'Rauchabschnitt', r'^1 mit geschlossenen': '1. mit geschlossenen', r'^([abcC])\. (?=zwischen Sicherheitsschleusen)': lambda m: m[1].lower() + ') ', r'^3 mit anderen Garagen': '2. mit anderen Garagen', r'^% einen freien': '1. einen freien', r'^2 in den Außenwänden': '2. in den Außenwänden',
    r'^Is untereinander': '1. untereinander', r'als 2 meinen$': 'als 2 m einen', r'100 cm\?/m²': '100 cm³/m³', r'(?<=destens 6 )m²': 'm³', r'(?<=mindestens 12 )m²(?= Abluft)': 'm³', r'^1 entweder': '1. entweder', r'^a\. mehr als 13 m': '2. mehr als 13 m', r'^Mr in geschlossenen': '1. in geschlossenen', r'^I in Geschossen': '1. in Geschossen', r'^es in automatischen': '2. in automatischen',
    r'^1 Öffnungen ins': '1. Öffnungen ins', r'^1: Lüftungs': '1. Lüftungs', r'^T\. Schließ': '7. Schließ', r'beeinträchtigt\.wird': 'beeinträchtigt wird', r'^200 ?[|Il]? ?Diesel': '200 l Diesel', r'(?<=nach )8 (?=\d)': '§ ', r'zu 20 [I|] Benzin': 'zu 20 l Benzin', r'^rung\. mit': 'rung mit', r'Miittel': 'Mittel', r'^1 Einstell-': '1. Einstell-', r'entgegen R 17': 'entgegen § 17', r'Grofßsgaragen': 'Großgaragen',
    r'vonE instell': 'von Einstell', r'Anhänguenrd Elektro': 'Anhänger und Elektro', r'sichtbaurned dauer': 'sichtbare und dauer'}
GARVO_RAND = dict(zip(range(352, 380), (69, 69, 69, 69, 78, 69, 68, 69, 47, 72, 68, 76, 75, 74, 76, 68, 68, 69, 78, 67, 67, 75, 66, 65, 73, 66, 72, 65)))  # Jede Seite liegt anders auf dem Glas.



def tabelle_6(g, pdf):
    """§ 6 Absatz 2 GarVO: Die Tabelle ist am Scan abgelesen (S. 323)."""
    k = next(a for a in g.teil('6')['inhalt'] if a[1] == '2')[2]; c = lambda *l: [[x, 1, 1] for x in l]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and x[1].startswith('Anordnung der Einstellplätze Erforderliche'))
    k[i:i + 1] = [['t', [[['Anordnung der Einstellplätze zur Fahrgasse im Winkel von', 1, 2], ['Erforderliche Fahrgassenbreite (in m) bei einer Einstellplatzbreite von', 3, 1]], c('2,30 m', '2,40 m', '2,50 m')], [c('90 Grad', '6,50', '6,00', '5,50'), c('45 Grad', '3,50', '3,25', '3,00')]], ['p', k[i][1][k[i][1].index('Vor kraftbetriebenen'):]]]
    note('18', '4', 'Im Gesetzblatt folgt auf die Nummer 1 die Nummer 3.')(g)


gesetz('sh-garvo', lesung=1, worte={'unmiittelbar': 'unmittelbar'}, giltAb='2023-07-28', stand='vom 3. Juli 2023 (GVOBl. Schl.-H. S. 315)', quelle=QV, stamm=dict(heft='sh-gvobl-2023', seiten=(352, 379), bild=True, spalten=1, kopf=80, je_seite=lambda s: (297, GARVO_RAND[int(s)], GARVO_RAND[int(s)], 450), mittig=9, versetzt=20, gelesen=GARVO_BILD, ab=r'^\(Garagen- und Stellplatzverordnung', bis=ENDE), stamm_hand=tabelle_6, aenderungen=[])
# Betriebsräume und Feuerungsanlagen: Die VV TB SH nennt sie (A 2.2.1.10, A 2.2.1.12).
def notifiziert(g):
    """§ 2 Absatz 1 Nummer 2 FeuVO: Die Fußnote der Überschrift steht am Fuß der Spalte, mitten im Satz."""
    k = g.teil('2')['inhalt'][0][2]; i = next(i for i, x in enumerate(k) if x[0] == 'l'); punkt = next(p for p in k[i][1] if p[0] == '2.')[1]; weg = [x for x in k + punkt if x[0] == 'p' and x[1].startswith('⟨1⟩Notifiziert gemäß')]
    rest = [x for x in k + punkt if x[0] == 'p' and x[1].startswith('und auf einem Zusatzschild')]
    if len(weg) != 1 or len(rest) != 1 or not punkt[0][1].endswith('fest eingestellte'): raise SystemExit('FeuVO § 2: ' + str(k)[:900])
    for l in (k, punkt): l[:] = [x for x in l if x is not weg[0] and x is not rest[0]]
    punkt[0][1] += ' ' + rest[0][1]; listen = [x for x in k if x[0] == 'l']
    if len(listen) == 2: listen[0][1].extend(listen[1][1]); k.remove(listen[1])


gesetz('sh-eltbauvo', giltAb='2022-09-01', stand='vom 2. Mai 2022 (GVOBl. Schl.-H. S. 602)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(725, 727), ab=r'\(EltBauVO\)', bis=ENDE), aenderungen=[], stamm_hand=geputzt(('5/7', 'bis zu 1 000 I Isolier', 'bis zu 1 000 l Isolier'), ('9', 'S. 140)*) außer', 'S. 140) außer')))
gesetz('sh-feuvo', giltAb='2022-09-23', stand='vom 2. September 2022 (GVOBl. Schl.-H. S. 803)', quelle=QV, stamm=dict(heft='sh-gvobl-2022', seiten=(932, 939), ab=r'\(Feuerungsverordnung', bis=ENDE), aenderungen=[], stamm_hand=geputzt(('11/3', 'HEIZÖLLA-GERUNG', 'HEIZÖLLAGERUNG'), ('14', 'S. 142)*) außer', 'S. 142) außer'), danach=notifiziert))


# Das Nachbarrechtsgesetz: der erste Text von 1971 und sechs Änderungen. Aus den alten Jahrgängen (Scans, bis 900 MB) liegen nur die Seiten bei, die es braucht.
for j, s in ((1971, '054'), (1973, '122'), (1982, '256'), (2005, '168'), (2016, 'art4')): heft(f'sh-gvobl-{j}-{s}', V + f'mm/gvobl_jahrgang_{j}/GVOBl_{j}.pdf')
NACHBG_BILD = {r'^8 17 benutzt': '§ 17 benutzt', r'^[8&$] ?(?=\d{1,2} [A-ZÄÖÜ])': '§ ', r'\bDie 884 bis 43\b': 'Die §§ 4 bis 43', r'anzubauen, Für\b': 'anzubauen. Für', r'& ?7 Abs': '§ 7 Abs', r'\b86 Abs\. 2 und': '§ 6 Abs. 2 und', r' \|$': '', r'^2 keine erhebliche': '2. keine erhebliche', r'\bÖffentliche(?=[nr] Verkehr)|(?<=zu )Öffentliche(?=n$)': 'öffentliche',
    r'entsprechend\.\.$': 'entsprechend.', r'(?<=gemäß )8 17': '§ 17', r'Absätze1 und': 'Absätze 1 und', r'Kalender-\.$': 'Kalender-', r'^8 (?=37 gilt|56 Abs)': '§ ', r'(?<=nach )8 42': '§ 42', r'\b88 (?=\d)': '§§ ', r'\b810 WHG': '§ 10 WHG', r'\b813 dieses': '§ 13 dieses'}


def nachbg_1971(g, pdf):
    """Drei Paragrafen haben im Blatt keine Überschrift, nur ihr Abschnitt; er zählt dort zweimal XII."""
    for nr, titel, anfang in (('25', 'Bodenerhöhung', 'Der Eigentümer, der den Boden seines Grundstücks über '), ('26', 'Traufe', ''), ('27', 'Schutz des Grundwassers', '')):
        t = g.teil(nr); p = t['inhalt'][0][2][0]
        if t['titel'] != anfang.strip(): raise SystemExit(f'NachbG § {nr}: {t["titel"]}')
        p[1] = anfang + p[1]; t['titel'] = titel
    for t in g.teile:
        n = int(re.match(r'\d+', t['schluessel'])[0]); t['gliederung'] = ['Abschnitt XII Grenzabstände für Anpflanzungen'] if 37 <= n <= 41 else ['Abschnitt XIII Grenzabstände für Gebäude'] if n in (42, 43) else t['gliederung']
    k = g.teil('45')['inhalt'][0][2]; k[:] = [x for x in k if not (x[0] == 'p' and x[1].startswith('*)GS Schl.-H.'))]
    g.ersetze('17/4', 'Eigentümer Öffentlicher', 'Eigentümer öffentlicher'); g.ersetze('39', 'zu Öffentlichen Verkehrsflächen', 'zu öffentlichen Verkehrsflächen'); g.ersetze('33', 'Kalender-. jahres', 'Kalenderjahres')
    for alt, neu in (('S. 39)*), zuletzt', 'S. 39), zuletzt'), ('sowie 813 dieses', 'sowie § 13 dieses'), ('8 56 Abs. 1', '§ 56 Abs. 1')): g.ersetze('45', alt, neu)


# Am Scan abgelesen, jede ein paar Zeilen lang
def nachbg_1973(g):
    """§ 77 des Landschaftspflegegesetzes vom 16. April 1973 (GVOBl. S. 122, dort S. 138)"""
    g.ersetze('37/2', 'bis zum 15. März erfüllt', 'bis zum letzten Tag des Monats Februar erfüllt'); g.streiche('41/1', ' Dies gilt nicht für die Ersetzung einzelner abgestorbener Heckenpflanzen einer geschlossenen Hecke.')
    g.ersetze('41/2', 'gilt Absatz 1 entsprechend', 'gilt Absatz 1 und 2 entsprechend'); g.zaehle('41', _2='3')
    g.absatz('41/2', '(2) Unter Einhaltung des bisherigen Abstandes dürfen\n1. einzelne abgestorbene Heckenpflanzen einer geschlossenen Hecke ersetzt werden,\n2. einzelne Sträucher und Bäume in einem Knick nachgepflanzt werden,\n3. Ersatzanpflanzungen für beseitigte Knicks vorgenommen werden.')


def nachbg_1982(g):
    """Artikel 4 des Gesetzes vom 19. November 1982 (GVOBl. S. 256, dort S. 281)"""
    g.ersetze('37/2', 'Die Verpflichtung zum Zurückschneiden braucht nur in der Zeit vom 1. Oktober bis zum letzten Tag des Monats Februar erfüllt zu werden.', 'Die Verpflichtung nach Satz 1 darf nur unter Beachtung der nach § 24 Abs. 3 des Landschaftspflegegesetzes bestehenden Beschränkungen erfüllt werden.')
    g.ersetze('39', 'Wald;', 'Wald, bei Erst- und Wiederaufforstungen jedoch nur nach Maßgabe des § 18 Abs. 3 des Landeswaldgesetzes;')


def nachbg_2005(g):
    """Artikel 4 des Verjährungsrechtsanpassungsgesetzes vom 15. Februar 2005 (GVOBl. S. 168)"""
    g.paragraf('3', 'Verjährung', '(1) Für die Verjährung der auf Zahlung gerichteten Ansprüche nach diesem Gesetz gelten die §§ 195, 197 Abs. 1 Nr. 3 bis 5 und Abs. 2, §§ 199, 201 bis 207 und 209 bis 217 des Bürgerlichen Gesetzbuches entsprechend.\n'
        '(2) Für Ansprüche auf Schadensersatz nach diesem Gesetz ist darüber hinaus § 852 des Bürgerlichen Gesetzbuches entsprechend anzuwenden.')


def nachbg_2016(g):
    """Artikel 4 des Gesetzes vom 27. Mai 2016 (GVOBl. S. 162)"""
    g.ersetze('37/2', '§ 24 Abs. 3 des Landschaftspflegegesetzes', '§ 39 Absatz 5 Nummer 2 des Bundesnaturschutzgesetzes')


gesetz('sh-nachbg', lesung=1, giltAb='2021-10-15', stand='vom 24. Februar 1971 (GVOBl. Schl.-H. S. 54), zuletzt geändert am 15. September 2021 (GVOBl. Schl.-H. S. 1067)', quelle=QV, stamm=dict(heft='sh-gvobl-1971-054', seiten=(1, 9), bild=True, gelesen=NACHBG_BILD, bis=r'^Das vorstehende Gesetz'), stamm_hand=nachbg_1971,
    aenderungen=[dict(titel='Gesetz vom 16. April 1973, § 77', nur=nachbg_1973), dict(titel='Gesetz vom 19. November 1982, Artikel 4', nur=nachbg_1982), dict(titel='Gesetz vom 15. Februar 2005, Artikel 4', nur=nachbg_2005), dict(titel='Gesetz vom 27. Mai 2016, Artikel 4', nur=nachbg_2016),
        dict(titel='Gesetz vom 13. November 2019, Artikel 8', heft='sh-gvobl-2019', seiten=(506, 507), ab=r'^Änderung des Nachbarrechtsgesetzes für das Land', bis=r'^Artikel 9$', danach=note('35', '2', 'Die Änderung von 2019 ersetzt im Gesetzblatt auch das Wort „nach“ vor dem Paragrafen; gemeint ist die Unterhaltungspflicht nach § 30 des Landeswassergesetzes.')),
        dict(titel='Gesetz vom 15. September 2021, Artikel 1', heft='sh-gvobl-2021', seiten=(1113, 1114), ab=r'^Änderung des Nachbarrechtsgesetzes', bis=r'^Artikel 2$', hand={'3.a': lambda g: g.titel('15', 'Einseitige Grenzwand; Wärmeschutzüberbau'),
            '5.a': tausche(('40/1', 'bis zum Ablauf des zweiten darauffolgenden Kalenderjahres', 'bis zum Ablauf des vierten darauffolgenden Kalenderjahres')), '6': tausche(('41/1', 'nach § 40 ausgeschlossen', 'nach § 40 Absatz 1 Satz 1 ausgeschlossen'))})])
