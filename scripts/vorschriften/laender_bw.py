"""Baden-Württemberg: Gesetzblatt für Baden-Württemberg, Archiv des Landtags (landtag-bw.de)."""
import os, re
from collections import Counter
U = 'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/'
# Bis GBl. 2026 Nr. 127 vom 23.12.2026 durchgesehen; Nr. 69 bis 72 und 100 bis 103 fehlen im Archiv.
for n in ('1995-033', '1996-003', '1997-004', '1997-015=bw-gavo-1997', '2001-003', '2003-005', '2004-008=bw-vstaettvo-2004', '2004-010', '2004-017', '2005-016', '2007-009', '2010-002', '2011-001', '2012-003', '2013-017', '2013-018', '2014-003', '2014-015', '2014-024', '2015-014', '2017-005', '2017-023', '2018-019', '2020-027', '2020-028', '2020-045', '2020-046',
          '2021-003', '2021-005', '2021-031', '2022-001', '2022-016', '2022-038', '2022-039', '2023-002', '2023-020', '2025-025', '2025-053', '2025-077', '2025-124', '2026-011', '2026-020'):
    n, _, name = n.partition('='); j, h = n.split('-'); heft(name or 'bw-' + n, f'{U}{j}/GBl{j}{int(h):0{3 if int(j) >= 2024 else 2}d}.pdf')
T = dict(spalten=1, kopf=55, fuss=42, feste=((43, 363), (57, 377)), fett=True, mittig=8)
heft('dschg-tokio', 'https://tobunken.repo.nii.ac.jp/record/9278')


def fussnote_dschg(g, pdf):
    """§ 29: Die Fußnote steht in der Sammlung unter dem letzten Absatz («Fußnoten 1 …»), ihre Ziffer so groß wie der Text."""
    a, b = g.teil('29')['inhalt'][:2]; p = a[2][-1]; f = b[2][-1]
    assert p[1].endswith('in Kraft.1') and f[1].startswith('Fußnoten 1 Die Vorschrift betrifft'); p[1] = p[1][:-1] + '¹'; f[:] = ['f', '¹ ' + f[1][len('Fußnoten 1 '):]]


gesetz('bw-dschg', lesung=1, stamm_hand=fussnote_dschg, rand_weg=r'Wohngebäuden|Solarnutzung|Stellplätzen', giltAb='2023-02-11', stand='in der Fassung vom 6. Dezember 1983 (GBl. S. 797), zuletzt geändert am 7. Februar 2023 (GBl. S. 26, 46)', quelle='', stamm=dict(heft='dschg-tokio', seiten=(219, 240), ab=r'^in der Fassung vom 6\. Dezember 1983', bis=r'^BAYERN$', **T),
    aenderungen=[dict(titel='Gesetz vom 7. Februar 2023, Artikel 6', heft='bw-2023-002', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 7$')], worte={'Gemeinaden': 'Gemeinden', 'Zugriffen ge sichert': 'Zugriffen gesichert'})
gesetz('bw-tpqg', lesung=1, worte={'Ent gelte': 'Entgelte', 'vorläu fige': 'vorläufige', 'Unter sagung': 'Untersagung'}, giltAb='2026-02-28', stand='vom 10. Februar 2026 (GBl. 2026 Nr. 11)', quelle='', stamm=dict(heft='bw-2026-011', spalten=1, kopf=60, fuss=60, feste=((71, 525), (71, 525)), ab=r'^\(Teilhabe- und Pflegequalitätsgesetz – TPQG\)$', bis=r'^Artikel 2$',
    # Das Blatt setzt nach dem ersten Buchstaben eines Punkts einen Abstand: «1. d ie Würde»
    gelesen={r'^((?:\d+[a-z]?\.|[a-z]{1,2}\)|§ \d+[a-z]?) )([A-Za-zÄÖÜäöü]) (?=[a-zäöüß])': r'\1\2', r'Ges etzes': 'Gesetzes'}), aenderungen=[])


def berichtigung_vstaettvo(g, pdf):
    """Berichtigung vom 23. Juli 2004 (GBl. S. 653)"""
    def tausche(par, abs_, alt, neu, wie_oft=1):
        n = 0
        for x in E.texte(next(a for a in g.teil(par)['inhalt'] if a[1] == abs_)[2]):
            k = x[1].count(alt); n += k; x[1] = x[1].replace(alt, neu)
        assert n == wie_oft, (par, abs_, alt, n)
    tausche('4', '1', 'müssen feuerbeständig sein; für', 'müssen feuerbeständig sein; für Tragwerke von Dächern erdgeschossiger Versammlungsstätten genügen feuerhemmende Bauteile.')
    tausche('10', '5', '30 Sitzplätze', '20 Sitzplätze')
    tausche('35', '2', 'Anzündemitteln', 'Anzündmitteln', 2)
    tausche('39', '1', 'Inkrafttretens', 'Inkrafttreten')


def tausche(g, par, abs_, alt, neu, wie_oft=1):
    n = 0
    for x in E.texte(next(a for a in g.teil(par)['inhalt'] if a[1] == abs_)[2]):
        n += x[1].count(alt); x[1] = x[1].replace(alt, neu)
    assert n == wie_oft, (par, abs_, alt, n)


def anlagen_vstaettvo(g):
    """Die beiden Anlagen sind Vordrucke zum Ausfüllen; als Text ergeben sie keinen Sinn."""
    for n, titel, satz in ((1, 'Befähigungszeugnis als Verantwortliche oder Verantwortlicher für Veranstaltungstechnik (zu § 39)', 'Das Muster des Befähigungszeugnisses steht im GBl. 2011 S. 27.'), (2, 'Gastspielprüfbuch (zu § 45)', 'Das Muster des Gastspielprüfbuchs steht im GBl. 2004 ab S. 329, geändert im GBl. 2011 S. 27.')):
        g.teile.append({'schluessel': f'anlage-{n}', 'nr': f'Anlage {n}', 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', [['f', satz]]]]})


def anhang_vkvo(g, pdf=None):
    g.teile.append({'schluessel': 'anhang', 'nr': 'Anhang', 'titel': 'Abbildungen zu § 6', 'gliederung': [], 'inhalt': [['a', '', [['f', 'Die Abbildungen 1 bis 3 (Brandabschnitte durch Ladenstraßen, Ladenstraße im Kreuzungsbereich mit Brandwänden) stehen im GBl. 1997 S. 92 bis 94.']]]]})


def toiletten(g):
    """§ 12 Absatz 1: Die Tabelle der Toiletten steht im Blatt ohne Linien (GBl. 2011 S. 26)."""
    a = next(a for a in g.teil('12')['inhalt'] if a[1] == '1'); k = next(x for x in a[2] if 'Besucherplätze' in str(x[1])); i = a[2].index(k); nach = re.search(r'Die ermittelten Zahlen sind.*', k[1], re.S)[0]
    c = lambda *l: [[x, 1, 1] for x in l]
    a[2][i:i + 1] = [['t', [[['Besucherplätze', 1, 2], ['Damentoiletten', 1, 1], ['Herrentoiletten', 2, 1]], c('Toilettenbecken', 'Toilettenbecken', 'Urinale')],
        [c('bis 1000 je 100', '1,5', '0,5', '1,2'), c('über 1000 je weitere 100', '1,0', '0,3', '0,6'), c('über 20 000 je weitere 100', '0,5', '0,2', '0,5')]], ['p', nach]]


def ueberschrift(g, alt, neu):
    n = 0
    for t in g.teile:
        for i, x in enumerate(t['gliederung']):
            if re.search(alt, x): t['gliederung'][i] = re.sub(alt, neu, x); n += 1
    assert n, alt


def brandmelde(g):
    """Nummer 15 b und c: Im Blatt endet «Alarmierungs-» mit dem falschen Zeichen, deshalb liest das Programm beide als eine."""
    tausche(g, '20', '3', 'Brandmelde-, Alarmierungs- und Lautsprecheranlagen', 'Brandmelde- und Alarmierungs-, insbesondere Sprachalarmanlagen,')
    tausche(g, '20', '4', 'ausgelöst wird. Die Brandfallsteuerung', 'ausgelöst wird. § 14 Abs. 6 LBOAVO bleibt unberührt. Die Brandfallsteuerung')


MIN = ('Wirtschaftsministeriums', 'Ministeriums für Verkehr und Infrastruktur', 'Ministeriums für Landesentwicklung und Wohnen')
gesetz('bw-vstaettvo', lesung=1, giltAb='2025-06-28', stand='vom 28. April 2004 (GBl. S. 311, ber. S. 653), zuletzt geändert am 12. Juni 2025 (GBl. 2025 Nr. 53)', quelle='', stamm=dict(heft='bw-vstaettvo-2004', ab=r'^\(Versammlungsstättenverordnung', bis=r'^[Ss][Tt][Uu][Tt][Tt][Gg][Aa][Rr][Tt], ?den 28'), stamm_hand=berichtigung_vstaettvo,
    aenderungen=[dict(titel='Verordnung vom 5. Januar 2011, Artikel 1', heft='bw-2011-001', seiten=(25, 28), ab=r'^Änderung der Versammlungsstättenverordnung$', bis=r'^Artikel 2$', hand={'6.b': lambda g: None,  # § 7 Absatz 4 ist seit 2020 ganz neu gefasst
            '10.a': toiletten, '12': lambda g: ueberschrift(g, r'^(Abschnitt 4) Technische Einrichtungen$', r'\1 Technische Anlagen und Einrichtungen, besondere Räume'),
            '15.b': brandmelde}, danach=anlagen_vstaettvo),
        dict(titel='Verordnung vom 25. Januar 2012, Artikel 222', heft='bw-2012-003', ab=r'^Artikel 222$', bis=r'^Artikel 223$', hand={'': lambda g: tausche(g, '1', '4', MIN[0], MIN[1])}),
        dict(titel='Verordnung vom 23. Februar 2017, Artikel 130', heft='bw-2017-005', ab=r'^Artikel 130$', bis=r'^Artikel 131$', hand={'': lambda g: tausche(g, '1', '4', MIN[1], MIN[0])}),
        dict(titel='Verordnung vom 8. Dezember 2020, Artikel 3', heft='bw-2020-045', ab=r'^Änderung der Versammlungsstättenverordnung$', bis=r'^Artikel 4$'),
        dict(titel='Verordnung vom 21. Dezember 2021, Artikel 152', heft='bw-2022-001', ab=r'^Artikel 152$', bis=r'^Artikel 153$', hand={'': lambda g: tausche(g, '1', '4', MIN[0], MIN[2])}),
        dict(titel='Verordnung vom 12. Juni 2025, Artikel 1', heft='bw-2025-053', spalten=1, ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand={'4': lambda g: tausche(g, '20', '4', '§ 14 Abs. 6 LBOAVO', '§ 29 Absatz 7 LBO')})], worte={'feuer hemmend': 'feuerhemmend', 'Berurfserfahrung': 'Berufserfahrung'})


def fahrgassen(g, pdf=None):
    """§ 4 Absatz 3: die Tabelle der Fahrgassen (GBl. 1997 S. 333), am Bild nachgesehen"""
    a = next(a for a in g.teil('4')['inhalt'] if a[1] == '3'); k = next(x for x in a[2] if 'Anordnung der' in str(x[1])); i = a[2].index(k); nach = re.search(r'Vor kraftbetriebenen Hebebühnen.*', k[1], re.S)[0]
    c = lambda *l: [[x, 1, 1] for x in l]
    a[2][i:i + 1] = [['t', [[['Anordnung der Garagenstellplätze zur Fahrgasse im Winkel von', 1, 2], ['Erforderliche Fahrgassenbreite (in m) bei einer Breite des Garagenstellplatzes von', 3, 1]], c('2,3 m', '2,4 m', '2,5 m')],
        [c('90°', '6,5', '6', '5,5'), c('75°', '5,5', '5', '5'), c('60°', '4,5', '4', '4'), c('45°', '3,5', '3', '3'), c('bis 30°', '3', '3', '3')]], ['p', nach]]


def einfahrt(g):
    """Nummer 4 Buchstabe a: ein Satz unmittelbar nach der Tabelle"""
    a = next(a for a in g.teil('4')['inhalt'] if a[1] == '3'); i = next(i for i, x in enumerate(a[2]) if x[0] == 't')
    a[2][i + 1][1] = 'Für Stellplätze, die am Ende der Fahrgasse in einem Winkel von 90° angeordnet sind, muss die Einfahrtsbreite mindestens 2,75 m betragen. ' + a[2][i + 1][1]


def kopf_ministerium(alt, neu):
    """In der Überschrift, in § 6 Absatz 1 Satz 1 und in § 11 Absatz 3 Nummer 1 heißt das Ministerium anders; die Überschrift steht nicht im Text."""
    return lambda g: (tausche(g, '6', '1', alt, neu), tausche(g, '11', '3', alt, neu))


# Was die Texterkennung im eingescannten Blatt falsch las (GBl. 1997 S. 332 bis 337), am Bild nachgesehen
GAVO_BILD = {r'^s[ıi]l$': '§ 11', r'\bdie in der Stunde einen$': 'die in der Stunde einen', r'(?<=70000 )m²': 'm³', r'(?<=6000 )m²(?= Brutto)': 'm³', r'\b87 Abs\.': '§ 7 Abs.', r'(?<=mindestens 6 )m²,': 'm³,', r'(?<=mindestens 12 )m²': 'm³',
    r'§ I BauSVO': '§ 1 BauSVO', r'^\((\d)\}': r'(\1)', r'(?<=200 )\](?= Diesel)': 'l', r'(?<=20 )1(?= Benzin)': 'l', r'(?<=12 )1(?= beträgt)': 'l', r'\bal[iIl1]gemein(?= |$)': 'allgemein', r'\b812(?= Abs|$)': '§ 12', r', 8 12(?= Abs)': ', § 12', r'Abs\.2 N\. 2': 'Abs. 2 Nr. 2', r'Absatz I\b': 'Absatz 1',
    r'GBl\. 8\.458': 'GBl. S. 458', r'^sind, oder$': 'sind, oder', r'entfernt\.(?= ?sind|$)': 'entfernt', r'‚(?=weniger)': '', r' -$': '', r'(?<=Nr\.2),(?=§)': ', '}
gesetz('bw-gavo', lesung=1, giltAb='2025-06-28', stand='vom 7. Juli 1997 (GBl. S. 332), zuletzt geändert am 12. Juni 2025 (GBl. 2025 Nr. 53)', quelle='', stamm=dict(heft='bw-gavo-1997', bild=True, gelesen=GAVO_BILD, ohne=(r'^\* Die Verpflichtungen aus', r'^28\. ?März 1983 über', r'^Normen und technischen Vorschriften \(ABl', r'^letzt geändert durch die Richtlinie 94', r'^ments und des Rates vom 23', r'^sind beachtet worden\.$'), ab=r'^\(Garagenverordnung', bis=r'^STUTTGART, den|^Stuttgart, den|^sTUTTGART'), stamm_hand=fahrgassen,
    aenderungen=[dict(titel='Verordnung vom 5. Januar 2011, Artikel 3', heft='bw-2011-001', seiten=(27, 29), ab=r'^Änderung der Garagenverordnung$', bis=r'^Artikel 4$', hand={'1': lambda g: None, '4.a': einfahrt}),
        dict(titel='Verordnung vom 25. Januar 2012, Artikel 223', heft='bw-2012-003', ab=r'^Artikel 223$', bis=r'^Artikel 224$', hand={'': kopf_ministerium(MIN[0], MIN[1])}),
        dict(titel='Verordnung vom 23. Februar 2017, Artikel 131', heft='bw-2017-005', ab=r'^Artikel 131$', bis=r'^Artikel 132$', hand={'': kopf_ministerium(MIN[1], MIN[0])}),
        dict(titel='Verordnung vom 8. Dezember 2020, Artikel 4', heft='bw-2020-045', ab=r'^Änderung der Garagenverordnung$', bis=r'^Artikel 5$', hand={'3.b': lambda g: tausche(g, '12', '2', 'In sonst anders genutzten Gebäuden müssen Geschosse von Großgaragen, deren Fußboden im Mittel mehr als 4 m unter der Geländeoberfläche liegt', 'Unterirdische Geschosse von Großgaragen müssen')}),
        dict(titel='Verordnung vom 21. Dezember 2021, Artikel 153', heft='bw-2022-001', ab=r'^Artikel 153$', bis=r'^Artikel 154$', hand={'': kopf_ministerium(MIN[0], MIN[2])}),
        dict(titel='Verordnung vom 12. Juni 2025, Artikel 3', heft='bw-2025-053', spalten=1, ab=r'^Artikel 3$', bis=r'^Artikel 4$')],
    worte={'vorhanden sein, Satz 1': 'vorhanden sein. Satz 1', 'erreichbar ist,': 'erreichbar ist.', 'Ausgänge vorhanden sein,': 'Ausgänge vorhanden sein.', 'aligemein': 'allgemein', 'gehördenden': 'gehörenden', 'Zwischen Öffentlicher Verkehrsfläche': 'Zwischen öffentlicher Verkehrsfläche'})


# Was die Texterkennung im eingescannten Blatt falsch las (GBl. 1997 S. 84 bis 91), am Bild nachgesehen
VKVO_BILD = {r'^s ?11$': '§ 11', r'^5 20$': '§ 20', r'\bIm unter': '1 m unter', r'zu trennen,(?= ?Diese|$)': 'zu trennen.', r'nicht mehr als 3000 m,': 'nicht mehr als 3000 m²,', r'\bNr\. ?\](?=$| )': 'Nr. 1', r'\bAbs\. ?[\]|]': 'Abs. 1', r'Retfungs': 'Rettungs', r'Reitungs': 'Rettungs', r'von Im\.': 'von 1 m.',
    r'Abspertvor': 'Absperrvor', r'\bÖffnen sein': 'öffnen sein', r'\bKönnen\.': 'können.', r'Abs, 5': 'Abs. 5', r'der § 8 24': 'der §§ 24', r'bei’ einem': 'bei einem', r'\bAnderung': 'Änderung'}
NUR_KOPF = {'': lambda g: None}  # Nur die Überschrift nennt das Ministerium; sie steht nicht im Text.
gesetz('bw-vkvo', lesung=1, giltAb='2025-06-28', stand='vom 11. Februar 1997 (GBl. S. 84), zuletzt geändert am 12. Juni 2025 (GBl. 2025 Nr. 53)', quelle='', stamm=dict(heft='bw-1997-004', seiten=(12, 19), bild=True, gelesen=VKVO_BILD, einschub={r'^Decken$': '§ 7'}, ab=r'^\(Verkaufsst', bis=r'^STUTTGART, den'), stamm_hand=anhang_vkvo,
    aenderungen=[dict(titel='Verordnung vom 5. Januar 2011, Artikel 2', heft='bw-2011-001', seiten=(27, 27), ab=r'^Änderung der Verkaufsstättenverordnung$', bis=r'^Artikel 3$'),
        dict(titel='Verordnung vom 25. Januar 2012, Artikel 221', heft='bw-2012-003', ab=r'^Artikel 221$', bis=r'^Artikel 222$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 23. Februar 2017, Artikel 129', heft='bw-2017-005', ab=r'^Artikel 129$', bis=r'^Artikel 130$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 21. Dezember 2021, Artikel 151', heft='bw-2022-001', ab=r'^Artikel 151$', bis=r'^Artikel 152$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 12. Juni 2025, Artikel 2', heft='bw-2025-053', spalten=1, ab=r'^Artikel 2$', bis=r'^Artikel 3$', hand={'': lambda g: tausche(g, '13', '6', '§ 12 LBOAVO', '§ 28b LBO')})],
    worte={'schwer entflammbaren Baustoffen': 'schwerentflammbaren Baustoffen', 'Retfungsweg': 'Rettungsweg', 'gilt als Ausgang ins Freie,': 'gilt als Ausgang ins Freie.', 'Vertreter ständig anwesend sein,': 'Vertreter ständig anwesend sein.', 'Unterkonstruktionen müssen aus nichtbrennbaren Baustoffen bestehen,': 'Unterkonstruktionen müssen aus nichtbrennbaren Baustoffen bestehen.'})



def anlage_lbovvo(g):
    """Verordnung vom 21. November 2005, Artikel 1: Nummer 2 (§ 17 Absatz 1) und die Anlage neu. Nummer 1 betrifft die Überschrift."""
    tausche(g, '17', '1', 'nach den Absätzen 2 bis 5', 'nach den Absätzen 2 bis 4')
    l, dok = E.lies_zeilen(pdf('bw-2005-016'), (4, 5), r'^3\. Die Anlage erhält folgende Fassung', r'^Artikel 2$', bild=True); k = []; orte = None
    for z in l:
        x = re.sub(r'^[^A-ZÄÖÜa-zäöü(—\d]*(?:(?:u|1|E|FR|Eu)\b\s*)?(?=—|\d\. Reg|[A-ZÄÖÜ(a-z])', '', z.text.replace('Taun', 'Tann')).strip()
        if re.match(r'^(Anlage|\(zu § 18|Gemeinden und Gemeindeteile in|(?:\W *)?erdbebengefährdeten Gebieten)', x): continue
        m = re.match(r'^(?:(\d)\. )?(Regierungsbezirk \w+|Exklaven anderer.*)$', x)
        if m: k.append([('1.', '2.', '3.')[len(k)], [['p', m[2]]]]); orte = None
        elif x.startswith('—'):
            if orte is None: orte = []; k[-1][1].append(['l', orte])
            orte.append(['–', [['p', x[1:].strip()]]])
        else:
            q = orte[-1][1][0] if orte else k[-1][1][0]; q[1] = q[1][:-1] + x if re.search(r'[a-zäöüß]-$', q[1]) and re.match(r'[a-zäöüß]', x) else q[1] + ' ' + x
    a = g.teil('anlage'); a['titel'] = 'Gemeinden und Gemeindeteile in besonders erdbebengefährdeten Gebieten (zu § 18 Abs. 5)'; a['inhalt'] = [['a', '', [['l', k]]]]


def absatz(g, par, abs_): return next(a for a in g.teil(par)['inhalt'] if a[1] == abs_)


def lbovvo_1995(g, wo):
    k = g.teil('22')['inhalt'][0][2]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and x[1].startswith('STUTTGART')); del k[i:]  # die Unterschriften
    for n in '123': g.teil(n)['gliederung'] = ['Erster Abschnitt Allgemeine Vorschriften zu den Bauvorlagen im Kenntnisgabeverfahren und im Genehmigungsverfahren']


def lbovvo_2003(g):
    """§ 9 Absatz 1: Nummer 2 (Wärmeschutznachweis) entfällt, Nummer 3 wird Nummer 2."""
    l = next(x for x in absatz(g, '9', '1')[2] if x[0] == 'l')[1]; assert 'Wärmeschutz' in str(l[1]) and len(l) == 3; del l[1]; l[1][0] = '2.'


def lbovvo_2010(g):
    """§ 2 Absatz 1 Satz 1: «In» statt «Im», die Nummern 5 und 6 neu (GBl. 2010 S. 10)"""
    tausche(g, '2', '1', 'Im Genehmigungsverfahren hat', 'In Genehmigungsverfahren hat'); l = next(x for x in absatz(g, '2', '1')[2] if x[0] == 'l')[1]; assert [x[0] for x in l][4:] == ['5.', '6.']
    l[4][1] = [['p', 'die bautechnischen Nachweise (§ 9) und im Fall des § 10 Abs. 2 die Erklärung zum Standsicherheitsnachweis (§ 10 Abs. 1), im vereinfachten Baugenehmigungsverfahren nur die Erklärung zum Standsicherheitsnachweis,']]
    l[5][1] = [['p', 'die Angabe von Name und Anschrift des Bauleiters unter Beifügung seiner Unterschrift, soweit ein solcher bestellt wurde.']]


def abschnitt_fuenf(g): ueberschrift(g, r'^(F[Üü][Nn][Ff][Tt][Ee][Rr] A[Bb][Ss][Cc][Hh][Nn][Ii][Tt][Tt]) .*$', r'\1 Erstellung der bautechnischen Nachweise, bautechnische Prüfung und bautechnische Prüfbestätigung')


# Eingescannte Hefte: Paragrafenzeichen als «8», verlorene Nummern
B2001 = {r'^2\.8 1 Abs': '2. § 1 Abs', r'^7\.817 Abs': '7. § 17 Abs', r'^§ 18 erhält folgende Fassung:$': '8. § 18 erhält folgende Fassung:', r'^»8 (?=\d)': '»§ ', r'^Die Überschrift von § 19 erhält': '9. Die Überschrift von § 19 erhält', r'^&§ 21 erhält': '10. § 21 erhält', r'8&18': '§ 18',
    r'^sofern die Anforderungen nach Absatz 3 erfüllt sind,$': 'sofern die Anforderungen nach Absatz 3 erfüllt sind.'}
B2004 = {r'^1\.8 1 Abs': '1. § 1 Abs', r'^2\.8 3 Abs': '2. § 3 Abs', r'^3\.In': '3. In'}
B1995 = {r'(?<=\d)Nr\.': ' Nr.', r'Nr\.1LBO': 'Nr. 1 LBO', r'undderFl': 'und der Fl', r'\baufden\b': 'auf den', r'\bderin\b': 'der in', r'\bdienach\b': 'die nach', r'\bfürden\b': 'für den', r'\bWegfallder\b': 'Wegfall der', r'§ 8§': '§§', r'Vermessungsingemeur': 'Vermessungsingenieur',
    r'zu erstellen, Dies': 'zu erstellen. Dies', r'^nommen werden können,$': 'nommen werden können.', r'Löschwasserversorgung,$': 'Löschwasserversorgung.', r'von 8 59 Abs': 'von § 59 Abs', r'\b85 Abs\.1': '§ 5 Abs.1', r'\b8 73 Abs': '§ 73 Abs', r'500\. m²': '500 m²', r'^"binder': 'binder', r'oder5L\.BO oder§': 'oder 5 LBO oder §'}
gesetz('bw-lbovvo', lesung=1, giltAb='2025-06-28', stand='vom 13. November 1995 (GBl. S. 794), zuletzt geändert am 12. Juni 2025 (GBl. 2025 Nr. 53)', quelle='', stamm=dict(heft='bw-1995-033', seiten=(2, 9), bild=True, gelesen=B1995, ab=r'^Vom 13\. November 1995$', bis=None), stamm_hand=lbovvo_1995,
    aenderungen=[dict(titel='Verordnung vom 13. Februar 2001, Artikel 1', heft='bw-2001-003', seiten=(9, 11), ab=r'^Artikel 1$', bis=r'^Artikel 2$', bild=True, gelesen=B2001, hand={'1': lambda g: None, '5': abschnitt_fuenf}),
        dict(titel='Verordnung vom 6. Mai 2003, Artikel 2', heft='bw-2003-005', seiten=(30, 30), ab=r'^Artikel 2$', bis=r'^Artikel 3$', bild=True, gelesen={r'gestrichen, Die': 'gestrichen. Die', r'^mer 3 wird Nummer 2,$': 'mer 3 wird Nummer 2.', r'^2\. Absatz\. 3': '2. Absatz 3'}, einstieg={'par': '9'}, hand={'1': lbovvo_2003}),
        dict(titel='Gesetz vom 14. Dezember 2004, Artikel 15', heft='bw-2004-017', seiten=(10, 10), ab=r'^Artikel 15$', bis=r'^Artikel 16$', bild=True, gelesen=B2004),
        dict(titel='Verordnung vom 21. November 2005, Artikel 1', nur=anlage_lbovvo),
        dict(titel='Verordnung vom 25. April 2007, Artikel 70', heft='bw-2007-009', ab=r'^Artikel 70$', bis=r'^Artikel 71$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 27. Januar 2010, Artikel 1', heft='bw-2010-002', seiten=(2, 7), ab=r'^Artikel 1$', bis=r'^Artikel 2$',
            gelesen={r'^»6\. die Angabe von Name': '6. die Angabe von Name', r'^»3\. die Qualifikationsanforderungen nach$': '3. die Qualifikationsanforderungen nach', r'^maximal 4 m beträgt\.«$': 'maximal 4 m beträgt.', r'^nachgerechnet werden müssen\.$': 'nachgerechnet werden müssen.«'}, hand={'2.b': lbovvo_2010}),
        dict(titel='Verordnung vom 25. Januar 2012, Artikel 218', heft='bw-2012-003', ab=r'^Artikel 218$', bis=r'^Artikel 219$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 23. Februar 2017, Artikel 125', heft='bw-2017-005', ab=r'^Artikel 125$', bis=r'^Artikel 126$', hand=NUR_KOPF),
        dict(titel='Verordnung vom 28. Juli 2020, Artikel 1', heft='bw-2020-028', seiten=(2, 7), ab=r'^Die Verfahrensverordnung zur Landesbauordnung vom$', bis=r'^Artikel 2$', ohne=('7',), gelesen={r'^vorgeben\.«$': 'vorgeben.', r'^\(3\) Im vereinfachten Baugenehmigungsverfahren$': '»(3) Im vereinfachten Baugenehmigungsverfahren'}, hand={'5.a': lambda g: tausche(g, '10', '1', 'Namen, Anschriften und Unterschriften des Bauherrn', 'Namen und Anschriften des Bauherrn')}),
        # Nummer 7 wurde neu gefasst, bevor sie in Kraft trat.
        dict(titel='Verordnung vom 12. Januar 2021, Artikel 1 Nummer 1', heft='bw-2021-003', seiten=(9, 10), ab=r'^1\. Artikel 1 Nummer 7 wird wie folgt gefasst:$', bis=r'^2\. Artikel 2 Satz 1 wird', gelesen={r'^»7\. § 18': '7. § 18', r'^4« durch die Angabe »bis 5« ersetzt\.«$': '4« durch die Angabe »bis 5« ersetzt.', r'^» \(': '»('}),
        dict(titel='Verordnung vom 21. Dezember 2021, Artikel 148', heft='bw-2022-001', ab=r'^Artikel 148$', bis=r'^Artikel 149$', hand=NUR_KOPF),
        dict(titel='Gesetz vom 20. November 2023, Artikel 2', heft='bw-2023-020', ab=r'^Die Verfahrensverordnung zur Landesbauordnung vom$', bis=r'^Artikel 3$'),
        dict(titel='Gesetz vom 18. März 2025, Artikel 2', heft='bw-2025-025', seiten=(58, 59), spalten=1, ab=r'^§ 12 der Verfahrensverordnung zur Landesbauordnung', bis=r'^Artikel 3$', gelesen={r'^Seite \d+ von \d+$': ''}, einstieg={'par': '12'}),
        dict(titel='Verordnung vom 12. Juni 2025, Artikel 5', heft='bw-2025-053', spalten=1, ab=r'^Artikel 5$', bis=r'^Artikel 6$', hand={'': lambda g: tausche(g, '11', '1', '§ 43 LBO', '§§ 63 bis 63d LBO')})],
    worte={'au-Berhalb': 'außerhalb', 'Stra-Bengruppe': 'Straßengruppe', 'von sonstigen Öffentlichen Lasten': 'von sonstigen öffentlichen Lasten'})


def nrg_2014(g):
    """Nummer 2: Die bisherigen §§ 7c bis 7e werden §§ 7d bis 7f; im bisherigen § 7d Absatz 3 zeigt der Verweis auf den neuen § 7d. Der neue § 7c steht schon da."""
    alt = {k: [t for t in g.teile if t['schluessel'] == k][-1] for k in ('7c', '7d', '7e')}; assert 'Hammerschlag' in alt['7c']['titel'] and len([t for t in g.teile if t['schluessel'] == '7c']) == 2
    for k, neu in (('7e', '7f'), ('7d', '7e'), ('7c', '7d')): alt[k]['schluessel'] = neu; alt[k]['nr'] = '§ ' + neu
    tausche(g, '7e', '3', '§ 7 c Abs', '§ 7 d Abs')


# Der Ratgeber des Ministeriums der Justiz (Stand Dezember 2024) druckt das Gesetz ab, aber mit Lücken (in § 16 fehlen zwei Abstände). Grundlage ist deshalb das Gesetzblatt; am Ratgeber ist es gegengelesen.

def zwischentitel_nrg(g, pdf):
    """Der vierte Abschnitt hat zwei Teile. Ihre Überschriften («1. Abstände», «2. Überragende Zweige …») sind im Blatt nicht größer als der Text."""
    ganz = 'Einfriedigungen, Spaliervorrichtungen und Pflanzungen'; zwei = ' 2. Überragende Zweige und eingedrungene Wurzeln'; p = g.teil('22')['inhalt'][-1][2][-1]
    assert p[1].endswith(zwei); p[1] = p[1][:-len(zwei)]; hinter = False; n = 0
    for t in g.teile:
        k = t['gliederung']
        if k and k[-1].endswith(ganz + ' 1. Abstände'): t['gliederung'] = [*k[:-1], k[-1][:-len(' 1. Abstände')], zwei[1:] if hinter else '1. Abstände']; n += 1
        if t['schluessel'] == '22': hinter = True
    assert n > 10, n


gesetz('bw-nrg', lesung=1, stamm_hand=zwischentitel_nrg, giltAb='2022-12-21', stand='in der Fassung vom 8. Januar 1996 (GBl. S. 54), zuletzt geändert am 6. Dezember 2022 (GBl. S. 617)', quelle='', stamm=dict(heft='bw-1996-003', seiten=(2, 9), bild=True, kopf=52, ab=r'^in der Fassung vom 8\. Januar 1996', bis=r'^Verordnung der Landesregierung zur$',
        gelesen={(2, r'^4$'): '§ 4', r'^§ Tc$': '§ 7c', r'^8§ 7d$': '§ 7d', r'^S Te$': '§ 7e', (10, r'^§ 2$'): '§ 22', r'^5, ABSCHNITT': '5. ABSCHNITT', r'Nummer\?': 'Nummer 2', r'3eingehalten': '3 eingehalten', r'soweitsienichtin': 'soweit sie nicht in', r'\bmitartgemäß': 'mit artgemäß', r'aufstark': 'auf stark',
            r'mitgroßwüchsigen': 'mit großwüchsigen', r'Gehölze, Einzeln': 'Gehölze. Einzeln', r'durclı': 'durch', r'^12\. 16 und 18': '12, 16 und 18', r'^88 23 und 24': '§§ 23 und 24', r'\(nicht abgedruckt\)\*$': '', r'Uhnter': 'Unter', r'\b88 5\b': '§§ 5', r'Vorteil des -$': 'Vorteil des', r'Absatz22\.': 'Absatz 2.', r'^\(3\) 8 7 ?c': '(3) § 7 c', r'sıe': 'sie', r'Beschaffenlieit': 'Beschaffenheit', r'Äbwend': 'Abwend',
            r'Spaher': 'Spalier', r'Gaarten': 'Garten', r'& 28\b': '§ 28', r'Ermeue': 'Erneue'}),
    aenderungen=[dict(titel='Gesetz vom 1. Juli 2004, Artikel 63', heft='bw-2004-010', seiten=(39, 39), ab=r'^Artikel 63$', bis=r'^Artikel 64$', bild=True,
            gelesen={r'^1\.In § 7 Abs\. \| Satz I nnd § 19 Äbs\. 1 Satz \| und Abs\. \|$': '1. In § 7 Abs. 1 Satz 1 und § 19 Abs. 1 Satz 1 und Abs. 2', r'»in: Außenbereich«': '»im Außenbereich«', r'« ga-$': '« ge-', r'^2\.528 Abs': '2. § 28 Abs', r'nach den PA$': 'nach den', r'^Absätzen \|, 2': 'Absätzen 1, 2'}),
        dict(titel='Gesetz vom 4. Februar 2014, Artikel 1', heft='bw-2014-003', seiten=(1, 2), kopf=80, ab=r'^Artikel 1$', bis=r'^Artikel 2$', hand={'2': nrg_2014}),
        dict(titel='Gesetz vom 6. Dezember 2022, Artikel 15', heft='bw-2022-039', ab=r'^Artikel 15$', bis=r'^Artikel 16$')],
    worte={'Ausblick aufsein': 'Ausblick auf sein', 'Eber eschen': 'Ebereschen', 'Weiß buchen': 'Weißbuchen', 'ähn licher': 'ähnlicher', 'Beschaffenlieit': 'Beschaffenheit', 'Äbwendung': 'Abwendung', 'Grundstükken': 'Grundstücken', 'auf2 m': 'auf 2 m', 'auf einen Öffentlichen Weg': 'auf einen öffentlichen Weg', '§§ 13,15, 16': '§§ 13, 15, 16', 'der Erhöhung gleichkommt,': 'der Erhöhung gleichkommt.'})



# Das Blatt von 2025 setzt nach dem ersten Buchstaben eines Punkts manchmal einen Abstand
N = dict(spalten=1, kopf=60, fuss=60, feste=((71, 525), (71, 525)))
ABSTAND = {r'^((?:\d+[a-z]?\.|[a-z]{1,2}\)|§ \d+[a-z]?) )([A-Za-zÄÖÜäöü]) (?=[a-zäöüß])': r'\1\2'}


def klimag_2023(g, pdf):
    """Die Anlagen (GBl. 2023 S. 40) liegen im Blatt doppelt übereinander: am Bild abgelesen. In einigen Überschriften steht nach dem ersten Buchstaben ein Abstand."""
    for t in g.teile: t['titel'] = re.sub(r'^([A-ZÄÖÜ]) (?=[a-zäöü])', r'\1', t['titel']).replace('Klima wandels', 'Klimawandels').replace('Gemeinde verbände', 'Gemeindeverbände')
    assert [t['schluessel'] for t in g.teile if not t['schluessel'].isdigit()] == ['anlage-1', 'anlage-2', 'anlage-1']; g.teile[:] = [t for t in g.teile if t['schluessel'].isdigit()]
    c = lambda *x: [[y, 1, 1] for y in x]
    ziele = [('Energiewirtschaft', '75', 'Umweltministerium'), ('Industrie', '62', 'Wirtschaftsministerium'), ('Verkehr', '55', 'Verkehrsministerium'), ('Gebäude', '49', 'Ministerium für Landesentwicklung und Wohnen'), ('Landwirtschaft', '39', 'Ministerium Ländlicher Raum'),
             ('Abfallwirtschaft und Sonstiges', '88', 'Umweltministerium'), ('Landnutzung, Landnutzungsänderung und Forstwirtschaft', '-4,4', 'Ministerium Ländlicher Raum')]
    flaechen = [('Stuttgart', '3 653,56'), ('Heilbronn-Franken', '4 764,76'), ('Ostwürttemberg', '2 138,53'), ('Mittlerer Oberrhein', '2 137,03'), ('Rhein-Neckar', '2 441,30'), ('Nordschwarzwald', '2 339,28'), ('Südlicher Oberrhein', '4 071,45'),
                ('Schwarzwald-Baar-Heuberg', '2 529,14'), ('Hochrhein-Bodensee', '2 755,76'), ('Neckar-Alb', '2 529,17'), ('Donau-Iller', '2 886,75'), ('Bodensee-Oberschwaben', '3 501,08')]
    g.teile += [
        {'schluessel': 'anlage-1', 'nr': 'Anlage 1', 'titel': 'Sektorziele für das Jahr 2030 (zu § 10 Absatz 2 und § 14 Absatz 2 Satz 1 Nummer 1)', 'gliederung': [], 'inhalt': [['a', '', [['t', [c('Sektor', 'Zielsetzung*', 'Zuständigkeit**')], [c(*z) for z in ziele]],
            ['f', '* Minderungsziele in Prozent jeweils im Vergleich zu den Treibhausgasemissionen des Jahres 1990; für den Sektor »Landnutzung, Landnutzungsänderung und Forstwirtschaft« Senkenleistung in Millionen Tonnen Kohlenstoffdioxid-Äquivalent'],
            ['f', '** Federführende Verantwortlichkeit im Sinne von § 10 Absatz 2 Satz 2 und § 14 Absatz 2 Satz 1 Nummer 1']]]]},
        {'schluessel': 'anlage-2', 'nr': 'Anlage 2', 'titel': 'Regionsflächen (zu § 20 Absatz 1 und § 21 Satz 1)', 'gliederung': [], 'inhalt': [['a', '', [['t', [c('Region', 'Regionsfläche beziehungsweise baden-württembergischer Anteil (in km²)*')], [c(*z) for z in flaechen]],
            ['f', '* Entsprechend Statistisches Landesamt Baden-Württemberg, Daten aus dem Statistischen Bericht Baden-Württemberg: Flächenerhebung nach Art der tatsächlichen Nutzung 2020, Stand: 31. Dezember 2020']]]]}]


def klimag_15a(g):
    """Der neue § 15a hat keine Zeile bis zum Rand; das Programm sieht seine Überschrift deshalb nicht."""
    i = next(i for i, t in enumerate(g.teile) if t['schluessel'] == '15')
    g.teile.insert(i + 1, {'schluessel': '15a', 'nr': '§ 15a', 'titel': 'Klimaangepasste Landesliegenschaften', 'gliederung': list(g.teile[i]['gliederung']), 'inhalt': [['a', '', [['p', 'Das Land setzt sich zum Ziel, die Liegenschaften des Landes an die Folgen des Klimawandels anzupassen. Bei der Errichtung und Modernisierung von Gebäuden im Eigentum des Landes werden angemessene Maßnahmen ergriffen. Ein Bewertungssystem für das nachhaltige Bauen entsprechend § 7 KAnG soll dazu in geeigneter Form angewendet werden.']]]]})


def klimag_abschnitte(g):
    """Nummern 8, 9, 12, 15, 16 und 17: Aus fünf Abschnitten werden neun."""
    neu = (('18', 'Abschnitt 4 Energieverbrauchserfassung'), ('19', 'Abschnitt 5 Erneuerbare Energien'), ('27', 'Abschnitt 6 Wärmeplanung'), ('28', 'Abschnitt 7 Nachhaltige Mobilität'), ('29a', 'Abschnitt 8 Kommunale Klimawandelanpassung'), ('30', 'Abschnitt 9 Ergänzende Bestimmungen'))
    ab = dict(neu); jetzt = None
    for t in g.teile:
        jetzt = None if t['schluessel'].startswith('anlage') else ab.pop(t['schluessel'], jetzt)
        if jetzt: t['gliederung'] = [jetzt]
    assert not ab, ab
    # Die Überschrift von § 15 hat zwei Zeilen; die zweite hing am Text.
    t = g.teil('15'); p = t['inhalt'][0][2][0]; zeile = 'Folgen des Klimawandels '; assert p[1].startswith(zeile); t['titel'] += ' ' + zeile.strip(); p[1] = p[1][len(zeile):]


# § 8a steht im Blatt als «§ 8 a»
KSG = {r'(?<=§ )8 ([a-e])(?![a-zäöü])': r'8\1', r'\b8 ([bc])(?= KSG| des)': r'8\1'}
gesetz('bw-klimag', lesung=1, giltAb='2025-08-06', stand='vom 7. Februar 2023 (GBl. S. 26), geändert am 29. Juli 2025 (GBl. 2025 Nr. 77)', quelle='', rand_weg=r'Wohngebäuden|Solarnutzung|Stellplätzen', stamm=dict(heft='bw-2023-002', ab=r'^Baden-Württemberg \(KlimaG BW\)$', bis=r'^Artikel 2$'), stamm_hand=klimag_2023,
    aenderungen=[dict(titel='Gesetz vom 29. Juli 2025, Artikel 1', heft='bw-2025-077', **N, ab=r'^Das Klimaschutz- und Klimawandelanpassungsgesetz Baden-Württemberg vom', bis=r'^Artikel 2$', gelesen={**ABSTAND, r'“berichten“': '„berichten“', r'^(16\. ?Nach § 29) wird folgender Abschnitt 8 eingefügt:$': r'\1 werden die folgenden §§ 29a bis 29f eingefügt:',
            r'^„ABSCHNITT 8$': '', r'^Kommunale Klimawandelanpassung$': '', r'^§ 29a$': '„§ 29a'}, hand={'1': lambda g: None, '6': klimag_15a, '8': lambda g: None, '9': lambda g: None, '12': lambda g: None, '15': lambda g: None, '17': lambda g: None}, danach=klimag_abschnitte)],
    worte={a + ' ' + b: a + b for a, b in (x.split('|') for x in 'A|bwärme Ab|sätze Ent|stehung Ge|bäudeenergiegesetzes Install|ation Lade|infrastruktur Landese|bene ak|tuell be|stehende ent|sprechen insbeson|dere planungsverantwortl|ichen verbind|liche veröffent|lichen'.split())})
# Zwei Verweise auf § 23 sind schon im Änderungsgesetz unvollständig («§ 23 Absatz Satz 1», «§ 23 Satz 3»); so gelten sie.
gesetz('bw-pvpfvo', lesung=1, giltAb='2025-08-06', stand='vom 11. Oktober 2021 (GBl. S. 847), zuletzt geändert am 29. Juli 2025 (GBl. 2025 Nr. 77)', quelle='', stamm=dict(heft='bw-2021-031', ab=r'^PVPf-VO\)$', bis=r'^[Ss][Tt][Uu][Tt][Tt][Gg][Aa][Rr][Tt], den 11\. Oktober 2021', gelesen=KSG),
    aenderungen=[dict(titel='Verordnung vom 29. März 2022, Artikel 1', heft='bw-2022-016', ab=r'^Die Photovoltaik-Pflicht-Verordnung vom 11\. Oktober', bis=r'^Artikel 2$', gelesen={**KSG, r'^(ragende Dachüberstände\.)$': r'\1«', r'(?<=Absatz 8 wird )neu gefasst:$': 'wie folgt gefasst:'},
            # 5.d meint den bisherigen Absatz 2, der gerade Absatz 3 geworden ist
            hand={'5.d': lambda g: tausche(g, '6', '3', 'nach Absatz 1 ist im Einzelfall', 'nach Absatz 1 und Absatz 2 ist im Einzelfall'), '6.d.bb.aaa': lambda g: tausche(g, '7', '4', 'nach Satz 1 sind insbesondere', 'nach Satz 1 sind insbesondere:'), '6.g.bb': lambda g: (tausche(g, '7', '6', 'Die zuständige Behörde kann als Nachweis', 'Die zuständige Behörde kann außerdem als Nachweis'), tausche(g, '7', '6', 'der Absätze 1 und 2', 'von Absatz 2 Satz 1 und Absatz 3')),
                '6.g.cc': lambda g: tausche(g, '7', '6', 'Qualifizierte Sachverstände nach Satz 1 sind', 'Qualifizierte Sachverständige nach Satz 2 sind insbesondere')}),
        dict(titel='Verordnung vom 21. November 2022, Artikel 1', heft='bw-2022-038', ab=r'^§ 7 der Photovoltaik-Pflicht-Verordnung vom 11\. Okto', bis=r'^Artikel 2$', gelesen=KSG, einstieg={'par': '7'}),
        dict(titel='Gesetz vom 29. Juli 2025, Artikel 4', heft='bw-2025-077', **N, ab=r'^Die Photovoltaik-Pflicht-Verordnung vom 11\. Oktober 2021', bis=r'^Artikel 5$', gelesen=ABSTAND)], worte={'Solar nutzung': 'Solarnutzung', 'nach § § 23': 'nach § 23'})
gesetz('bw-lkreiwig', lesung=1, rand_weg=r'Wohngebäuden|Solarnutzung|Stellplätzen', giltAb='2023-02-11', stand='vom 17. Dezember 2020 (GBl. S. 1233), geändert am 7. Februar 2023 (GBl. S. 26, 44)', quelle='', stamm=dict(heft='bw-2020-046', ab=r'^\W?\(Landes-Kreislaufwirtschaftsgesetz – LKreiWiG\)$', bis=r'^Artikel 2$'),
    aenderungen=[dict(titel='Gesetz vom 7. Februar 2023, Artikel 10', heft='bw-2023-002', ab=r'^Änderung des Landes-Kreislaufwirtschaftsgesetzes$', bis=r'^Artikel 11$')], worte={'Abfallentsorgungs anlagen': 'Abfallentsorgungsanlagen', 'ers tellen': 'erstellen'})
gesetz('bw-feuvo', lesung=1, giltAb='2025-06-28', stand='vom 8. Dezember 2020 (GBl. S. 1182, 1184), zuletzt geändert am 12. Juni 2025 (GBl. 2025 Nr. 53)', quelle='', stamm=dict(heft='bw-2020-045', ab=r'^\(Feuerungsverordnung.*FeuVO\)', bis=r'^Artikel 3$'),
    aenderungen=[dict(titel='Verordnung vom 21. Dezember 2021, Artikel 155', heft='bw-2022-001', ab=r'^Artikel 155$', bis=r'^Artikel 156$', hand={'': lambda g: None}),  # nur die Überschrift
        dict(titel='Verordnung vom 12. Juni 2025, Artikel 4', heft='bw-2025-053', **N, ab=r'^Änderung der Feuerungsverordnung$', bis=r'^Artikel 5$', gelesen=ABSTAND)], worte={'Schäch ten': 'Schächten', 'raumluftabs augenden': 'raumluftabsaugenden', 'HEIZÖLLAGE-RUNG': 'HEIZÖLLAGERUNG', 'FLÜS-SIGGASANLAGE': 'FLÜSSIGGASANLAGE', '8 m 3 und': '8 m³ und'})
def zelle_wg(z):
    """Die Zeilen einer Zelle: Ein Strich am Ende trennt eine Silbe, außer vor einem großen Buchstaben und in «baden-württembergisch»."""
    r = ''
    for x in (z or '').split('\n'):
        x = re.sub(r'\s+', ' ', x.replace('\xad', '-')).strip()
        r = x if not r else r + x if r.endswith('-') and (x[:1].isupper() or r.endswith('baden-')) else r[:-1] + x if r.endswith('-') and x[:1].islower() and not re.match(r'(?:und|oder)\b', x) else r + ' ' + x
    return re.sub(r'(?<=[a-zäöüßIVX])([1-4])$', lambda m: '¹²³⁴'[int(m[1]) - 1], r)


def anlagen_wg(g, pdf):
    """Die fünf Anlagen (GBl. 2013 S. 427 bis 439): Verzeichnisse mit Linien, außen offen; Anlage 2 ist eine Karte."""
    import pdfplumber
    def tafel(seiten, spalten):
        z = []
        for nr in seiten:
            s = blatt.pages[nr - 1]; q = [e for e in s.edges if e['orientation'] == 'h' and e['x1'] - e['x0'] > 60 and 45 < e['top'] and e['x0'] > 60]; haeufig = lambda l: [x for x, n in sorted(Counter(l).items()) if n > 8]
            v = haeufig(round(e['x0']) for e in s.edges if e['orientation'] == 'v' and 105 < e['x0'] < 540); v = [x for k, x in enumerate(v) if not k or x - v[k - 1] > 3]; assert len(v) == spalten - 1, (nr, v)
            unten = max(e['bottom'] for e in s.edges if e['orientation'] == 'v' and abs(e['x0'] - v[-1]) < 2); li = min(e['x0'] for e in q if abs(e['x1'] - v[0]) < 3) if spalten == 3 else v[0] - 38; re_ = max(e['x1'] for e in q if abs(e['x0'] - v[-1]) < 3)
            h = sorted(e['top'] for e in q if any(abs(e['x0'] - x) < 3 for x in [li, *v]) and e['top'] < unten + 2); h = [x for k, x in enumerate(h) if not k or x - h[k - 1] > 4]
            if unten - h[-1] > 6: h.append(unten)
            for a, b in zip(h, h[1:]): z.append([zelle_wg(s.filter(lambda o: o['object_type'] == 'char' and a <= (o['top'] + o['bottom']) / 2 < b and x <= (o['x0'] + o['x1']) / 2 < y).extract_text(x_tolerance=1.5, y_tolerance=4)) for x, y in zip([li - 2, *v], [*v, re_ + 2])])
        return [x for x in z if any(x)]
    c = lambda l: [[x, 1, 1] for x in l]
    blatt = pdfplumber.open(pdf + '/bw-2013-017.pdf'); noten = {
        1: ['¹ Durchgehender Altrheinzug.', 'Der durchgehende Altrheinzug beginnt am Einlaufbauwerk bei Rhein-km 228,35 auf der Markung Breisach a. Rh. und endet an seiner Mündung in den Rhein bei Rhein-km 292,00 auf Markung Kehl. Er umfasst alle damit zusammenhängenden Wasserläufe zwischen dem Rhein und dem Hauptdamm III, dem Hochgestade von der Burg Sponeck bis Sasbach, den Hauptdämmen IV, V, VI, VII, VIII, IX und XII.',
            'Dazu gehören auch der Wasserlauf vom Düker unter dem Leopoldskanal bis zur Mündung in den Inneren Rhein (Altrhein-Leopoldskanal-Kappel) und der Parallelgraben zum Hauptdamm X vom Einlaufbauwerk auf Höhe Rhein-km 281,00 bis zur Mündung in den Altenheimer Mühlbach auf Höhe Rhein-km 295,00. Ausgenommen sind die Seitengräben entlang der Seitendämme, das Blauwasser (Altrhein-Burkheim-Rhein), der Jechtinger Dorfbach (Altrhein-Jechtingen-Rhein), der Sasbacher Abwasservorfluter (Altrhein-Sasbach-Rhein), der neue Weisweiler Mühlbach (vom Einlaufbauwerk bei Rhein-km 242,80 bis zur Kreuzung mit dem alten Weisweiler Mühlbach), der Ottenheimer Mühlbach vom Abzweig bei Rhein-km 264,70 bis zur Mündung in das Entenwasser, der Meißenheimer Mühlbach vom Regulierbauwerk im Meißenheimer Faschinat bis zur Mündung in den Holländer-Rhein und der Altenheimer Mühlbach vom Altenheimer Faschinat bis zum Hauptdamm X. Weiterhin sind ausgenommen alle Baggerseen einschließlich deren Zu- und Abläufe.'],
        4: ['¹ Auf den für die Schifffahrt bestimmten Gewässern ist neben den in dieser Spalte zugelassenen Verkehrsarten der Verkehr mit Fahrzeugen der Polizei, der Wasserwirtschaftsverwaltung und sonstiger Stellen, soweit die Erfüllung ihrer hoheitlichen Aufgaben es erfordert, sowie mit Fahrzeugen der für die Gewässerstrecke eingerichteten Rettungsdienste zulässig.', '² Gewerbsmäßige Beförderung von Fahrgästen gegen Entgelt.'],
        5: ['¹ Abgetragen.', '² Der Hauptdamm ist bis auf ein Reststück von rund 200 Metern, das nicht mehr als Schutzdamm dient, abgetragen.', '³ Ausgenommen die Strecke auf dem Gebiet von Rheinland-Pfalz.', '⁴ Ausgenommen die Strecke auf dem Gebiet von Rheinland-Pfalz.']}
    # Die Anmerkungen stehen so im Blatt: Fehlt ein Wort oder ist eines falsch geschrieben, bricht das Programm ab.
    eng = lambda x: re.sub(r'[\W_¹²³⁴]+', '', x); blaetter = {n: eng(''.join((blatt.pages[s - 1].extract_text(x_tolerance=1.5) or '') for s in seiten)) for n, seiten in ((1, [40]), (4, [48]), (5, [50, 51]))}
    for n, l in noten.items():
        for x in l: assert eng(x) in blaetter[n], (n, x[:80])
    def dazu(n, titel, inhalt): g.teile.append({'schluessel': f'anlage-{n}', 'nr': f'Anlage {n}', 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', inhalt]]})
    for n, titel, seiten, spalten in ((1, 'Verzeichnis der Gewässer erster Ordnung (zu § 4 Satz 3)', range(39, 44), 3), (2, '', (), 0), (3, 'Verzeichnis der Gewässer zweiter Ordnung in der Unterhaltung des Landes (zu § 32 Absatz 2 Satz 2)', range(45, 48), 3),
                                      (4, 'Verzeichnis der für die Schifffahrt bestimmten Gewässer (zu § 39 Absatz 1 Satz 2)', range(48, 50), 4), (5, 'Verzeichnis der Hauptdämme (zu § 61 Absatz 2)', range(50, 52), 3)):
        if n == 2: dazu(2, 'Einzugsgebiete der Flussgebietseinheiten und Bearbeitungsgebiete in Baden-Württemberg (zu § 13 Absatz 1 Satz 2)', [['f', 'Die Karte steht im GBl. 2013 S. 432.']]); continue
        z = tafel(seiten, spalten); kopf = {3: ['Dammsystem' if n == 5 else 'Gewässer', 'von', 'bis'], 4: ['lfd. Nr.', 'Bezeichnung der für die Schifffahrt bestimmten Gewässer', 'Begrenzung', 'Zugelassene Verkehrsart¹']}[spalten]; z = [x for x in z if x != kopf]
        if n == 1:  # vier Gewässer in einer Zelle, jedes in seiner Zeile
            x = next(x for x in z if x[0] == 'Salemer Aach Kleiner Riedgraben Schwarzer Graben Stefansfelder Kanal'); assert x[2] == 'Abzweigung des Kleinen Riedgrabens Zusammenfluss mit der Deggenhauser Aach', x
            x[0] = 'Salemer Aach\nKleiner Riedgraben\nSchwarzer Graben\nStefansfelder Kanal'; x[2] = 'Abzweigung des Kleinen Riedgrabens\nZusammenfluss mit der Deggenhauser Aach'
        assert len(z) == {1: 72, 3: 59, 4: 18, 5: 52}[n], (n, len(z)); dazu(n, titel, [['t', [c(kopf)], [c(x) for x in z]], *[['f', x] for x in noten.get(n, ())]])


# Rechte und linke Seiten des Blatts haben andere Ränder: (Mitte, linker Rand der ersten und der zweiten Spalte, Breite)
BLATT_2013 = lambda nr: (315, 88.5, 324.5, 217) if nr % 2 else (327, 100.5, 336.5, 217)
gesetz('bw-wg', lesung=1, stamm_hand=anlagen_wg, rand_weg=r'Wohngebäuden|Solarnutzung|Stellplätzen', giltAb='2026-02-28', stand='vom 3. Dezember 2013 (GBl. S. 389), zuletzt geändert am 10. Februar 2026 (GBl. 2026 Nr. 20)', quelle='', stamm=dict(heft='bw-2013-017', seiten=(3, 38), trennstellen=True, je_seite=BLATT_2013, kopf=40, ab=r'^Anlage 5', bis=r'^Artikel 2$', gelesen=ABSTAND),
    aenderungen=[dict(titel='Gesetz vom 29. Juli 2014, Artikel 5', heft='bw-2014-015', seiten=(3, 3), je_seite=BLATT_2013, kopf=40, ab=r'^für Baden-Württemberg$', bis=r'^Artikel 6$'),
        dict(titel='Gesetz vom 16. Dezember 2014, Artikel 2', heft='bw-2014-024', seiten=(9, 9), je_seite=BLATT_2013, kopf=88, ab=r'^Änderung des Wassergesetzes$', bis=r'^Artikel 3$'),
        dict(titel='Verordnung vom 23. Februar 2017, Artikel 65', heft='bw-2017-005', seiten=(10, 11), je_seite=BLATT_2013, kopf=88, ab=r'^Artikel 65$', bis=r'^Artikel 66$'),
        dict(titel='Gesetz vom 28. November 2018, Artikel 3', heft='bw-2018-019', seiten=(9, 11), ab=r'^Änderung des Wassergesetzes$', bis=r'^Artikel 4$'),
        dict(titel='Gesetz vom 17. Dezember 2020, Artikel 4', heft='bw-2020-046', ab=r'^Änderung des Wassergesetzes für Baden-Württemberg$', bis=r'^Artikel 5$'),
        dict(titel='Gesetz vom 7. Februar 2023, Artikel 9', heft='bw-2023-002', ab=r'^Änderung des Wassergesetzes für Baden-Württemberg$', bis=r'^Artikel 10$'),
        dict(titel='Gesetz vom 18. November 2025, Artikel 3', heft='bw-2025-124', **N, ab=r'^Änderung des Wassergesetzes für Baden-Württemberg$', bis=r'^Artikel 4$', gelesen=ABSTAND),
        dict(titel='Gesetz vom 10. Februar 2026, Artikel 96', heft='bw-2026-020', **N, ab=r'^Änderung des Wassergesetzes für Baden-Württemberg$', bis=r'^Artikel 97$', gelesen=ABSTAND)], worte={'Bürgerl ichen': 'Bürgerlichen', 'Über nahme': 'Übernahme', 'm indestens': 'mindestens', 'd ie Folgen': 'die Folgen', 'd ie Gewässer': 'die Gewässer'})
def natschg_anlagen(g, pdf):
    """Anlage 1 ist eine Karte. Anlage 2 ändert das Gesetz vom 21. November 2017 an elf Stellen, die Überschriften darin haben keine eigene Form:
    Sie steht in abschriften/ in der Fassung, die gilt; jede Zeile muss Buchstabe für Buchstabe in einem der beiden Hefte stehen."""
    import pdfplumber
    eng = lambda x: re.sub(r'[\W_¹²³⁴]+', '', x); 
    def heft_(n, von, bis, kopf, mitte):
        r = ''
        for s in pdfplumber.open(f'{pdf}/{n}.pdf').pages[von - 1:bis]:
            for a in (0, 1): r += s.filter(lambda o: o['object_type'] == 'char' and o['top'] > kopf and ((o['x0'] + o['x1']) / 2 >= mitte(s.page_number)) == bool(a)).extract_text(x_tolerance=1.5) or ''
        return eng(r)
    hefte = heft_('bw-2015-014', 26, 28, 40, lambda nr: BLATT_2013(nr)[0]) + '|' + heft_('bw-2017-023', 5, 7, 60, lambda nr: 291.5 if nr % 2 else 303.5); zeilen = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'abschriften', 'bw-natschg-anlage2.txt'), encoding='utf-8').read().strip().split('\n')
    geaendert = ('# 1 ', '# 2 ', '# 6 ', '# 6.2', '# 6.3', '# 6.4')  # Hier ist nur ein Wort neu oder die Ziffer.
    for z in zeilen:
        x = eng(re.sub(r'^(?:# |[–|] |\d\. )', '', z))
        if not z.startswith(geaendert) and x not in hefte and not all(eng(y) in hefte for y in re.split(r'(?<=[.:;,)]) ', z)): raise SystemExit('steht nicht im Blatt: ' + z[:160])
    p = g.teil('37'); erste = p['inhalt'][0][2].pop(0); assert not p['titel'] and erste[1] == 'Allgemeine Schutzvorschriften, Verschlechterungsverbot (zu § 33 BNatSchG)', erste; p['titel'] = erste[1]  # die Überschrift hing am Text
    g.teil('anlage-1').update(titel='Kleine Naturräume Dritter Ordnung in Baden-Württemberg zur Durchführung von Ersatzmaßnahmen (zu § 15 Absatz 1)', inhalt=[['a', '', [['f', 'Die Karte steht im GBl. 2015 S. 610.']]]])
    g.teil('anlage-2').update(titel='Definitionen der gesetzlich geschützten Biotope (zu § 33 Absatz 1)', inhalt=aus_text('\n'.join(re.sub(r'^# ', '| ', z) for z in zeilen)))


nichts = lambda g: None


def natschg_berichtigung(g):
    """Berichtigungen des Gesetzes von 2017 (GBl. 2017 S. 643 und 2018 S. 4); die dritte steht schon in der Überschrift von Anlage 2."""
    tausche(g, '58', '3', '§ 40 c Absatz 1 bis 3 BNatSchG.', '§ 40 c Absatz 1 bis 3 BNatSchG,')
    p = next(x for x in E.texte(g.teil('71')['inhalt'][0][2]) if 'Für Verfahren zum' in x[1]); i = p[1].index('Für Verfahren zum')
    p[1] = p[1][:i] + 'Für Verfahren zum Erlass von Rechtsverordnungen nach § 23 Absatz 2 bis 5, § 44 Absatz 5 und § 47 Absatz 2 gelten die Sätze 1 und 2 jeweils ab der Einleitung der Anhörung nach § 24 Absatz 1.'
gesetz('bw-natschg', lesung=1, rand_weg=r'Wohngebäuden|Solarnutzung|Stellplätzen', giltAb='2025-12-03', stand='vom 23. Juni 2015 (GBl. S. 585), zuletzt geändert am 18. November 2025 (GBl. 2025 Nr. 124)', quelle='', stamm=dict(heft='bw-2015-014', trennstellen=True, je_seite=BLATT_2013, seiten=(1, 30), kopf=40, ab=r'^Anlage 2', bis=r'^Artikel 2$', gelesen={**ABSTAND, r'^3 Kohärenzsicherungsmaßnahmen': '3. Kohärenzsicherungsmaßnahmen'}), stamm_hand=natschg_anlagen,
    aenderungen=[dict(titel='Gesetz vom 21. November 2017, Artikel 1', heft='bw-2017-023', mittig=9, ab=r'^Änderung des Naturschutzgesetzes$', bis=r'^Artikel 2$', danach=natschg_berichtigung,
            hand={'4': nichts, '17.b': lambda g: tausche(g, '60', '2', 'erstellen.', 'erstellen,'), '23': nichts, **{'24.' + x: nichts for x in ('a.aa', 'a.bb', 'b.aa', 'b.bb', 'b.cc', 'b.dd', 'c', 'd', 'e.aa', 'e.bb')}}),
        dict(titel='Gesetz vom 23. Juli 2020, Artikel 1', heft='bw-2020-027', ab=r'^Änderung des Naturschutzgesetzes$', bis=r'^Artikel 2$', hand={'5.c.cc': lambda g: tausche(g, '18', '3', 'Absatz 5 Satz 3 BNatSchG und', 'Absatz 5 Satz 3 BNatSchG,'),
            '5.c.ff': lambda g: tausche(g, '18', '3', 'zu erfassen sind. Abweichend', 'im Verzeichnis zu erfassen und hierzu von den jeweiligen Zulassungsbehörden und Gemeinden sowie dem Naturschutzfonds zu übermitteln sind. Abweichend'),
            '8.d': lambda g: (tausche(g, '22', '3', 'Fachplan Landesweiter Biotopverbund dargestellten', 'Fachplan Landesweiter Biotopverbund einschließlich des Generalwildwegeplans dargestellten'), tausche(g, '22', '3', 'zu ergänzen, den Biotopverbund', 'zu ergänzen, den funktionalen Biotopverbund'))}),
        dict(titel='Gesetz vom 17. Dezember 2020, Artikel 8', heft='bw-2020-046', ab=r'^Änderung des Naturschutzgesetzes$', bis=r'^Artikel 9$'),
        dict(titel='Gesetz vom 7. Februar 2023, Artikel 11', heft='bw-2023-002', ab=r'^Änderung des Naturschutzgesetzes$', bis=r'^Artikel 12$'),
        dict(titel='Gesetz vom 18. November 2025, Artikel 5', heft='bw-2025-124', **N, ab=r'^Änderung des Naturschutzgesetzes$', bis=r'^Artikel 6$', gelesen={**ABSTAND, r'^\( (\d)\)': r'(\1)'}, hand={'1.b': nichts}, danach=lambda g: g.teil('8')['inhalt'][0].__setitem__(1, ''))], worte={'D ie Naturschutzbehörde': 'Die Naturschutzbehörde', **{a + ' ' + b: a + b for a, b in (x.split('|') for x in 'Ab|weichend De|zember Rechtsv|erbindlich Stellungn|ahme Tü|bingen betrof|fenen eins|chließlich kos|tenlosen so|weit verurs|achen'.split())}})
gesetz('bw-zwewg', lesung=1, giltAb='2021-02-16', stand='vom 19. Dezember 2013 (GBl. S. 484), geändert am 4. Februar 2021 (GBl. S. 116)', quelle='', stamm=dict(heft='bw-2013-018', trennstellen=True, je_seite=BLATT_2013, seiten=(4, 5), kopf=40, ohne=(r'^Nr\. 18\b',), ab=r'^ZwEWG\)$', bis=r'^Das vorstehende Gesetz wird', gelesen=ABSTAND),
    aenderungen=[dict(titel='Gesetz vom 4. Februar 2021, Artikel 1', heft='bw-2021-005', ab=r'^Änderung des Zweckentfremdungsverbotsgesetzes$', bis=r'^Artikel 2$')], worte={})
