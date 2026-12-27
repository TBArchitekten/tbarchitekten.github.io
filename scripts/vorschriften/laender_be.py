"""Berlin: Gesetz- und Verordnungsblatt für Berlin (Senatsverwaltung für Justiz, berlin.de; mit Kennung und Pausen, wie die Seite es verlangt)."""
import os
B = 'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/'
for n, u in {'be-2007-027': '2007/mdb-senatsverwaltungen-justiz-gesetz-undverordnungsblatt2007-heft_27.pdf', 'be-2025-021': '2025/ausgabe-nr-21-vom-2972025-s-333-352.pdf', 'be-2010-016': '2010/mdb-senatsverwaltungen-justiz-gesetz-undverordnungsblatt2010-ausgabe_nr__16_v__10_7_2010_seite_341_bis_356.pdf',
    'be-2017-009': '2017/ausgabe-nr-9-vom-7-4-2017-s-261-288.pdf', 'be-2019-014': '2019/ausgabe-nr-14-vom-29-5-2019-s-269-276.pdf', 'be-2021-035': '2021/ausgabe_nr._35_vom_12.5.2021_s._413-440.pdf', 'be-2026-005': '2026/ausgabe-nr-5-vom-2722026-s-65-72.pdf'}.items(): heft(n, B + u)
Q = 'Gesetz- und Verordnungsblatt für Berlin (Senatsverwaltung für Justiz und Verbraucherschutz)'
E2 = dict(kopf=56, fuss=50)

def anlagen_bauvorlv(g, pdf):
    """Anlage 1 zählt mit 1., 1.1, 2.2.1; Anlage 3 zeigt die Zeichen als Bild."""
    datei = os.path.join(pdf, 'be-2025-021.pdf'); l, dok = E.lies_zeilen(datei, (11, 12), r'^Die nachfolgend aufgeführten besonderen Bauvorlagen sind, so', None, **E2)
    t = g.teil('14'); weg = t['inhalt'].pop(0)  # die zweite Zeile der Überschrift
    if weg != ['a', '', [['p', 'Typengenehmigung']]]: raise SystemExit('§ 14: ' + str(weg)[:200])
    t = g.teil('anlage-1'); kopf = t['inhalt'][0][2][0][1]; satz = kopf[kopf.index('Die nachfolgend'):kopf.index('vorzulegen sind:') + 16]; i = next(k for k, z in enumerate(l) if z.text.endswith('Bauantrag vorzulegen sind:'))
    t['titel'] = 'Besondere Bauvorlagen (zu § 1 Absatz 4)'; t['inhalt'] = [['a', '', [['p', satz]]], *G.dezimal(l[i + 1:], dok)]
    t = g.teil('anlage-2'); k = t['inhalt'][0][2][0]; ort, _, rest = k[1].partition(' Kriterienkatalog '); t['titel'] = f'Kriterienkatalog {ort}'; k[1] = rest
    bilder = [{'name': f'be-bauvorlv-{n}', 'seite': 13 + n, 'kasten': kasten} for n, kasten in ((1, (40, 120, 560, 780)), (2, (40, 56, 560, 780)))]
    G.P.zeichnungen('be-bauvorlv', {'abbildungen': bilder}, datei, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-bilder'))
    g.teile.append({'schluessel': 'anlage-3', 'nr': 'Anlage 3', 'titel': 'Zeichen und Farben für Bauvorlagen (zu § 7 Absatz 5, § 8 Absatz 4)', 'gliederung': [], 'inhalt': [
        ['a', '', [['b', 'be-bauvorlv-1', 'Lageplan', 'a) Grenzen des Baugrundstücks (Begleitlinie): Violett. Grenzen der vom Baugrundstück betroffenen Buchgrundstücke (Begleitlinie): Türkis. b) vorhandene bauliche Anlagen: Grau. c) geplante bauliche Anlagen: Rot. d) zu beseitigende bauliche Anlagen: Gelb. e) Flächen, die von Baulasten betroffen sind (sich überlagernde Flächen sind dunkler darzustellen): Braun. f) Begrenzung von Abstandsflächen, vorhandener Gebäude: Grau, geplanter Gebäude: Rot. g) vorhandene Straßenverkehrsfläche: Goldocker.'],
            ['b', 'be-bauvorlv-2', 'Lageplan und Bauzeichnungen', 'Lageplan: h) festgesetzte, aber noch nicht vorhandene Straßenverkehrsfläche: Goldocker (geplant). i) Teilungslinie für die beabsichtigte Grundstücksteilung: Rot. Bauzeichnungen: a) vorhandene Bauteile: Grau. b) geplante Bauteile: Rot. c) zu beseitigende Bauteile: Gelb. d) barrierefreie Wohnungen: Schwarz. e) rollstuhlgerechte Wohnungen: Schwarz.']]]]})


gesetz('be-bauvorlv', giltAb='2025-07-30', stand='vom 19. Juni 2025 (GVBl. S. 334)', quelle=Q,
    stamm=dict(heft='be-2025-021', seiten=(2, 13), ab=r'^§ 20 Inkrafttreten, Außerkrafttreten, Übergangsvorschrift$', titel={'14': 'Ausführungsgenehmigung für Fliegende Bauten, Typengenehmigung'}, **E2), stamm_hand=anlagen_bauvorlv)

gesetz('be-wtg', giltAb='2026-02-28', stand='vom 4. Mai 2021 (GVBl. S. 417), zuletzt geändert durch Artikel 1 des Gesetzes vom 16. Februar 2026 (GVBl. S. 66)', quelle=Q,
    stamm=dict(heft='be-2021-035', seiten=(5, 22), ab=r'^§ 40 +Übergangsvorschrift', bis=r'^Artikel 2$', **E2),
    aenderungen=[
        dict(titel='04.05.2021 Artikel 2', heft='be-2021-035', seiten=(22, 22), ab=r'^Artikel 2$', bis=r'^Artikel 3$', **E2),
        dict(titel='16.02.2026 Artikel 1', heft='be-2026-005', seiten=(2, 4), ab=r'^Änderung des Wohnteilhabegesetzes$', bis=r'^Artikel 2$', gelesen={r'^(\d{1,2}) \.': r'\1.', r'(?<=[a-zäöüß“]) \.$': '.'}, **E2)])


def absatz_2(g):
    """§ 48: Der zweite Absatz steht im Blatt am Anfang einer Spalte und hing am ersten."""
    t = g.teil('48'); k = t['inhalt'][-1][2][-1]; eins, zwei, rest = k[1].partition(' (2) ')
    if not zwei: raise SystemExit('§ 48: kein Absatz 2 im Text')
    k[1] = eins; t['inhalt'].append(['a', '2', [['p', rest]]])


def anlagen_betrvo(g, pdf):
    for n, titel, wo in (('1', 'Befähigungszeugnis als Verantwortliche oder Verantwortlicher für Veranstaltungstechnik (zu § 33)', 'Das Muster des Befähigungszeugnisses steht im GVBl. 2007 S. 524.'), ('2', 'Gastspielprüfbuch (zu § 38)', 'Das Muster des Gastspielprüfbuchs steht im GVBl. 2007 ab S. 525.')):
        g.teile.append({'schluessel': 'anlage-' + n, 'nr': 'Anlage ' + n, 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', [['f', wo]]]]})


gesetz('be-betrvo', lesung=1, giltAb='2019-05-30', stand='vom 10. Oktober 2007 (GVBl. S. 516), zuletzt geändert durch Verordnung vom 10. Mai 2019 (GVBl. S. 273)', quelle=Q,
    stamm=dict(heft='be-2007-027', seiten=(4, 11), ab=r'^§ 41 ', bis=r'^Berlin, den', **E2), stamm_hand=anlagen_betrvo,
    aenderungen=[
        dict(titel='18.06.2010', heft='be-2010-016', seiten=(9, 12), ab=r'^Artikel I$', bis=r'^Artikel II$', danach=absatz_2, **E2),
        dict(titel='17.03.2017', heft='be-2017-009', seiten=(17, 19), ab=r'^Artikel 1$', bis=r'^Artikel 2$', gelesen={r'(?<=[a-zäöüß]) ([:;])$': r'\1'}, **E2),
        dict(titel='10.05.2019', heft='be-2019-014', seiten=(5, 6), ab=r'^Artikel 1$', bis=r'^Artikel 2$', gelesen={'mehr als 2000 m²': 'mehr als 2 000 m²'}, **E2)])


# Das Nachbarrechtsgesetz: Sonderdruck des Gesetzes von 1973 aus der Sammlung des Berliner Rechts (403-6) und die drei Änderungen aus dem Gesetz- und Verordnungsblatt
heft('be-nachbg', 'https://www.verband-wohneigentum.de/sg-neuland3-4/downloadmime/2418/Nachbarschaftsgesetz.pdf')
heft('be-2006-028', B + '2006/mdb-senatsverwaltungen-justiz-gvbl2006-seiten_809___824_heft_nr._28_vom_21.07.2006.pdf')
heft('be-2009-033', B + '2009/mdb-senatsverwaltungen-justiz-gesetz-undverordnungsblatt2009-heft_33_vom_30_12_2009_seite_845___896.pdf')
def nachbg_2005(g):
    """4. März 2005, Nr. 65 der Anlage: § 36 Abs. 2 Satz 1 Nr. 1 ist aufgehoben."""
    l = next(k for a in g.teil('36')['inhalt'] if a[1] == '2' for k in a[2] if k[0] == 'l')
    if not l[1][0][1][0][1].startswith('der Nachbar nicht innerhalb eines Jahres'): raise SystemExit('§ 36: ' + str(l)[:200])
    l[1][0][1] = [['p', '(aufgehoben)']]

def nachbg_2009(g):
    """17. Dezember 2009, Nr. 2: Der neue § 16a läuft im Blatt über zwei Spalten."""
    g.paragraf('16a', 'Wärmeschutzüberbau der Grenzwand', """(1) Der Eigentümer eines Grundstücks hat die Überbauung seines Grundstücks für Zwecke der Wärmedämmung zu dulden, wenn das zu dämmende Gebäude auf dem Nachbargrundstück bereits besteht.
(2) Im Falle des Wärmeschutzüberbaus ist der duldungsverpflichtete Nachbar berechtigt, die Beseitigung des Überbaus zu verlangen, wenn und soweit er selbst zulässigerweise an die Grenzwand anbauen will.
(3) Der Begünstigte des Wärmeschutzüberbaus muss die Wärmedämmung in einem ordnungsgemäßen und funktionsgerechten Zustand erhalten. Er ist zur baulichen Unterhaltung der wärmegedämmten Grenzwand verpflichtet.
(4) § 17 Absatz 3 gilt entsprechend.
(5) § 912 Absatz 2 des Bürgerlichen Gesetzbuches gilt entsprechend.""", hinter='16')

gesetz('be-nachbg', giltAb='2009-12-31', stand='vom 28. September 1973 (GVBl. S. 1654), zuletzt geändert durch Gesetz vom 17. Dezember 2009 (GVBl. S. 870)', quelle='Sammlung des Berliner Rechts, 403-6 (Stand 2004); ' + Q,
    stamm=dict(heft='be-nachbg', seiten=(2, 13), spalten=1, kopf=54, fuss=62, luecke=.15, bis=r'^§ 37 Satz 2: Aufhebungsvorschrift', gelesen={r'^§ 37\*$': '§ 37', r'(?: \.){3,}': '', 'anbauberechtigtee': 'anbauberechtigte'}),
    aenderungen=[
        dict(titel='04.03.2005', nur=nachbg_2005),
        dict(titel='11.07.2006 Artikel VII', heft='be-2006-028', seiten=(12, 12), ab=r'^Artikel VII$', bis=r'^Artikel VIII$', **E2),
        dict(titel='17.12.2009 Artikel I', heft='be-2009-033', seiten=(26, 26), ab=r'^Artikel I$', bis=r'^Artikel II$', hand={'2': nachbg_2009}, **E2)],
    worte={'dem ein seinem Besitz berührten': 'dem in seinem Besitz berührten'})
