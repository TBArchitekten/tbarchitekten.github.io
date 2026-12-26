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
