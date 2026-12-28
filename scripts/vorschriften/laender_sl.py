"""Saarland: Amtsblatt und Landesrecht sind für Maschinen nicht frei. Die Ingenieurkammer des Saarlandes, eine Körperschaft des öffentlichen Rechts, führt die
Landesbauordnung und zwei Verordnungen als bereinigte Fassung (www.ing-saarland.de, robots.txt erlaubt alles)."""
import os, re
K = 'https://www.ing-saarland.de/de/service/'


def ohne_fussmarken(g, pdf):
    """Die hochgestellten Ziffern weisen auf Fußnoten der Kammer («vgl. BS-Nr. …»), die nicht zum Gesetz gehören. «m²» und «m³» bleiben."""
    def sauber(x):
        if isinstance(x, list): return [sauber(y) for y in x]
        return re.sub(r'(?<![mM])(?: ?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)+(?=[ .,;:)]|$)', '', x) if isinstance(x, str) else x
    for t in g.teile: t['inhalt'] = sauber(t['inhalt']); t['titel'] = sauber(t['titel'])


def ohne_einzug(k):
    """Drei Aufzählungen sind ohne Einzug gesetzt: Die zweite Zeile eines Buchstabens beginnt am Rand und sieht aus wie ein neuer Satz. Endet die Zeile davor mitten im Satz, gehört sie dazu."""
    for x in k:
        if x[0] == 'a': ohne_einzug(x[2])
        elif x[0] == 'l':
            for _, n in x[1]: ohne_einzug(n)
    i = 1
    while i < len(k):
        vor, x = k[i - 1], k[i]
        if vor[0] == 'l' and x[0] == 'p' and len(vor[1][-1][1]) == 1 and re.search(r'[a-zäöüß0-9²-]$', vor[1][-1][1][0][1]) and not re.search(r'\b(?:und|oder|sowie)$', vor[1][-1][1][0][1]):
            a = vor[1][-1][1][0]; m = re.match(r'(\([^()]{3,20}\)\.) (?=[A-Z])', x[1]); mehr = m[1] if m else x[1]  # «(Repowering). Satz 1 gilt nur …»: Nur die Klammer gehört zum Punkt.
            a[1] = a[1][:-1] + mehr if a[1].endswith('-') else a[1] + ' ' + mehr
            if m: x[1] = x[1][m.end():]; i += 1
            else: k.pop(i)
            continue
        if vor[0] == 'l' and x[0] == 'l' and folgt(vor[1][-1][0], x[1][0][0]): vor[1] += x[1]; k.pop(i); continue
        i += 1


def folgt(a, b): return a[:-1].isdigit() and b[:-1].isdigit() and int(b[:-1]) == int(a[:-1]) + 1 or len(a) == len(b) == 2 and a[1] == b[1] == ')' and ord(b[0]) == ord(a[0]) + 1


def lbo(g, pdf):
    ohne_fussmarken(g, pdf)
    for par, absatz in (('12b', '2'), ('63', '1'), ('63', '3')): ohne_einzug([a for a in g.teil(par)['inhalt'] if a[1] == absatz])
    g.ersetze('8/2', '45o', '45°'); g.ersetze('8/2', '30 m3', '30 m³')
    vier = [x for x in next(a for a in g.teil('63')['inhalt'] if a[1] == '1')[2] if x[0] == 'l'][1][1][3][1]; b = vier[1][1][-1][1][0]; b[1], schluss = b[1].split(' es sei denn, ')  # Das Schlusswort von Nr. 4 hängt an b).
    vier.append(['p', 'es sei denn, ' + schluss])


def toiletten(g, pdf):
    """§ 12 Abs. 1: Die Tafel hat keine Linien und wird als Text gelesen."""
    ohne_fussmarken(g, pdf); g.ersetze('16/3', '10.000 m3/h', '10.000 m³/h'); k = next(a for a in g.teil('12')['inhalt'] if a[1] == '1')[2]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and x[1].startswith('Besucherplätze Damen Herren'))
    roh = 'Besucherplätze Damen Herren Toiletten Toiletten Urinalbecken bis 100 3 1 2 über 100 1,2 0,4 0,8 je weitere 100 über 1 000 0,9 0,3 0,6 je weitere 100 über 20 000 0,6 0,2 0,4 je weitere 100 '
    if not k[i][1].startswith(roh): raise SystemExit('§ 12: die Tafel steht anders da: ' + k[i][1][:260])
    c = lambda *z: [[x, 1, 1] for x in z]
    k[i:i + 1] = [['t', [[['Besucherplätze', 1, 2], ['Damen', 1, 1], ['Herren', 2, 1]], c('Toiletten', 'Toiletten', 'Urinalbecken')],
        [c('bis 100', '3', '1', '2'), c('über 100 je weitere 100', '1,2', '0,4', '0,8'), c('über 1 000 je weitere 100', '0,9', '0,3', '0,6'), c('über 20 000 je weitere 100', '0,6', '0,2', '0,4')]], ['p', k[i][1][len(roh):]]]


# Das Amtsblatt gibt nur seine jüngsten Hefte heraus (Startseite, kein Archiv); gelesen hat es der Server des Office.
# Artikel 52 Abs. 2 des Gesetzes lässt «Artikel 25 Ziffer 2, Buchstabe a und Ziffer 22, Buchstabe c» erst am 14. Januar 2027 gelten. Artikel 25 ändert nur einen Paragrafen des
# Wohnungsaufsichtsgesetzes und hat keine Ziffern; gemeint ist Artikel 24: Dort nennen genau diese beiden Stellen die Maschinenverordnung (EU) 2023/1230.
heft('sl-2026-48', 'https://www.amtsblatt.saarland.de/jportal/docs/news_anlage/sl/pdf/VerkBl/ABl/ads_48-2026_teil_I_signed.pdf')


def erklaerung(g):
    """§ 63 Abs. 5 Satz 4: Das Änderungsgesetz will «Absatz 2 Nummer 2» durch «Absatz 2 Nummer 3» ersetzen, im Satz steht aber «Absatz 2 Nummer 4». Gemeint ist die Erklärung der Gemeinde, jetzt Nummer 3."""
    g.ersetze('63/5', 'Absatz 2 Nummer 4 als Bauantrag', 'Absatz 2 Nummer 3¹ als Bauantrag')
    next(a for a in g.teil('63')['inhalt'] if a[1] == '5')[2].append(['f', '¹ Das Änderungsgesetz vom 19. November 2026 nennt als bisherige Angabe „Absatz 2 Nummer 2“; im Satz stand „Absatz 2 Nummer 4“.'])


NOVELLE_2026 = {'20.e.bb': erklaerung,
    '25.a': lambda g: g.ersetze('71/1', 'nach § 68 und vor der Erteilung von Befreiungen nach § 31 Abs. 2 des Baugesetzbuchs', 'nach § 68 Absatz 1 und vor der Erteilung von bauplanungsrechtlichen Befreiungen und Abweichungen'),
    '28.b': lambda g: g.ersetze('78/6', 'Verordnung (EU) 305/2011', 'Verordnung (EU) 2024/3110')}  # Das Gesetz nennt «Nummer 305/2011»
gesetz('sl-lbo', lesung=2, worte={'Absätze 2 und 3in Einklang': 'Absätze 2 und 3 in Einklang', 'Satz 2 oder 3zulässig': 'Satz 2 oder 3 zulässig'}, giltAb='2026-12-11', absetzen=[('34', 'sein. Tragende Teile von Außentreppen')], stand='vom 18. Februar 2004 (Amtsbl. S. 822), zuletzt geändert durch Artikel 24 des Gesetzes vom 19. November 2026 (Amtsbl. I S. 1111)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung vom 27. August 2025, danach das Amtsblatt des Saarlandes',
       aenderungen=[dict(titel='Gesetz Nr. 2231 vom 19. November 2026, Artikel 24', heft='sl-2026-48', seiten=(19, 28), ab=r'^Artikel 24$', bis=r'^Artikel 25$', gelesen={r'^21\. 64 wird wie folgt': '21. § 64 wird wie folgt'}, hand=NOVELLE_2026, spaeter={'2027-01-14': ['2.a', '22.c']})],
       verkuendet={'2027-01-14': dict(vom='2026-11-19', fundstelle='Amtsbl. I 2026 S. 1111', titel='Gesetz vom 19. November 2026, Artikel 24 Nr. 2 Buchst. a und Nr. 22 Buchst. c', stand='vom 18. Februar 2004 (Amtsbl. S. 822), zuletzt geändert durch Artikel 24 des Gesetzes vom 19. November 2026 (Amtsbl. I S. 1111)')},
       stamm=dict(heft=heft('sl-lbo-2025', K + 'gesetze/LBO_zuletzt-geaendert-durch-das-Gesetz-vom-27.-August-2025.pdf'), spalten=1, seiten=(1, 57), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=lbo)
gesetz('sl-vstaettvo', lesung=1, giltAb='', stand='vom 21. Juni 2021 (Amtsbl. I S. 1684), geändert durch Gesetz vom 16. März 2022 (Amtsbl. I S. 648)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung, ohne die Anlagen',
       stamm=dict(heft=heft('sl-vstaettvo-2022', K + 'VStaettVO-vom-16_03_2022.pdf'), spalten=1, seiten=(1, 21), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=toiletten)
def anlage_bauvorlvo(g, pdf):
    """Die Anlage ist ein Bild: Zeichen und Farben, als Zeichnung ausgeschnitten, mit ihrem Inhalt in Worten."""
    ohne_fussmarken(g, pdf); G.P.zeichnungen('sl-bauvorlvo', {'abbildungen': [{'name': 'sl-bauvorlvo-1', 'seite': 13, 'kasten': (95, 120, 500, 665)}]}, os.path.join(pdf, 'sl-bauvorlvo-2022.pdf'), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-bilder'))
    g.teile.append({'schluessel': 'anlage', 'nr': 'Anlage', 'titel': 'Zeichen und Farben für Bauvorlagen', 'gliederung': [], 'inhalt': [['a', '', [['b', 'sl-bauvorlvo-1', 'Lageplan, Bauzeichnungen und Grundstücksentwässerung',
        '1. Lageplan/Bauzeichnungen: 1.1 Grenzen des Baugrundstücks: Violett. 1.2 Begrenzung von Abstandsflächen: Orange. 1.3 Flächen, die von Baulasten betroffen sind: Braun. 1.4 vorhandene bauliche Anlagen oder Bauteile: Grau. 1.5 geplante bauliche Anlagen oder Bauteile: Rot. 1.6 zu beseitigende bauliche Anlagen oder Bauteile: Gelb. '
        '2. Grundstücksentwässerung: 2.1 geplante, 2.2 vorhandene und 2.3 zu beseitigende Anlagen, je mit eigenem Zeichen für Schmutzwasserleitung, Regenwasserleitung und Mischwasserleitung.']]]]})


gesetz('sl-bauvorlvo', giltAb='', stand='vom 15. Juni 2011 (Amtsbl. I S. 254), zuletzt geändert durch Gesetz vom 16. Februar 2022 (Amtsbl. I S. 456)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung',
       stamm=dict(heft=heft('sl-bauvorlvo-2022', K + 'gesetze/Bauvorlagenverordnung-geaendert-am-16_02_2022.pdf'), spalten=1, seiten=(1, 12), kopf=52, fuss=50, klein=9.5, fett=True, feste=(71, 524)), stamm_hand=anlage_bauvorlvo)
gesetz('sl-hochhvo', lesung=1, giltAb='', stand='vom 26. Januar 2011 (Amtsbl. I S. 24), zuletzt geändert durch Gesetz vom 16. März 2022 (Amtsbl. I S. 648)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung',
       stamm=dict(heft=heft('sl-hochhvo-2022', K + 'HochhausVO-vom-16_03_2022.pdf'), spalten=1, seiten=(1, 10), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=ohne_fussmarken)

def nachbarrecht(g, pdf):
    """§ 1 bis 14: Die Überschriften der ersten beiden Abschnitte hingen am Text. §§ 48, 49 und 53: Jede Pflanze hat ihren Abstand in der Zeile darunter, eingerückt; die Namen
    gehen in der nächsten Zeile weiter, die am Rand beginnt. § 59 und § 60 sind aufgehoben und standen am Ende von § 58.
    Der Neusatz von 2023 hat vier Fehler; seit 2002 ist nur § 19a dazugekommen (2015), deshalb gilt dort der Satz der Ausgabe von 2008 (Stadt Lebach)."""
    k = next(a for a in g.teil('2')['inhalt'] if a[1] == '2')[2]
    if k.pop() != ['p', 'Zweiter Abschnitt Nachbarwand']: raise SystemExit('§ 2 endet anders')
    for t in g.teile: n = int(re.match(r'\d+', t['schluessel'])[0]); t['gliederung'] = ['Erster Abschnitt Allgemeine Vorschriften'] if n < 3 else ['Zweiter Abschnitt Nachbarwand'] if n < 15 else t['gliederung']
    def ordnen(k):
        i = 1
        while i < len(k):  # «… wie Hainbuche (Carpinus betulus),» und darunter «Vogelbeere …»: derselbe Punkt; ebenso «wobei die Gehölze …» nach Nr. 6 und 7
            if k[i][0] == 'p' and k[i - 1][0] == 'l' and re.match(r'(?:Vogelbeere|Alpenrose|und veredelten|wobei) ', k[i][1]):
                letzter = k[i - 1][1][-1][1]; text = k.pop(i)[1]
                if text.startswith('wobei'): letzter[-1][1] += ', ' + text
                else: letzter[-1][1] += ' ' + text
                if i < len(k) and k[i][0] == 'l': k[i - 1][1] += k.pop(i)[1]
                continue
            i += 1
        for x in k:
            if x[0] == 'l':
                for _, n in x[1]: ordnen(n)
    def abstand(k):
        for x in k:
            if x[0] == 'l':
                for _, n in x[1]:
                    m = re.fullmatch(r'(.*\S) (\d+(?:,\d+)? m)(, wobei .*)?', n[0][1])
                    if m: n[0][1] = m[1]; n.insert(1, ['p', m[2] + (m[3] or '')])
                    abstand(n)
    for par in ('48', '49', '53'):
        for a in g.teil(par)['inhalt']: ordnen(a[2]); abstand(a[2])
    g.ersetze('21/1', 'seines angrenzenden niedrigeren', 'seines angrenzenden niedrigeren Gebäudes befestigt, wenn')  # die Zeile fehlt
    g.ersetze('38/3', ', wenn er auf seinem Grundstück Veränderungen vornehmen will, die wesentliche Auswirkungen auf die Benutzung oder Unterhaltung der verlegten Leitungen haben könnten.', '.')  # der Satz aus § 29
    g.ersetze('57/2', 'Die §§ 199 bis 218 des', 'Die §§ 198 bis 225 des'); g.ersetze('57/2', 'des Bürgerlichen Gesetzbuchs sind', 'des Bürgerlichen Gesetzbuchs¹ sind'); next(a for a in g.teil('57')['inhalt'] if a[1] == '2')[2].append(['f', '¹ Vgl. jetzt §§ 199 bis 218 BGB.'])
    zwei = next(x for x in g.teil('48')['inhalt'][0][2] if x[0] == 'l')[1][1][1][1][1]  # Nr. 2 Buchst. c fehlt
    if [z for z, _ in zwei] != ['a)', 'b)']: raise SystemExit('§ 48 Nr. 2 steht anders da')
    zwei.append(['c)', [['p', 'Kernobstbäumen, auf schwach wachsenden Unterlagen veredelt, sowie Steinobstbäumen ausgenommen Süßkirschenbäume'], ['p', '1,5 m']]])
    k = g.teil('58')['inhalt'][-1][2]
    if k.pop() != ['p', '§§ 59 und 60 (aufgehoben)']: raise SystemExit('§ 58 endet anders')
    i = g.teile.index(g.teil('61')); g.teile[i:i] = [{'schluessel': n, 'nr': '§ ' + n, 'titel': '', 'gliederung': g.teil('58')['gliederung'], 'inhalt': [['a', '', [['p', '(aufgehoben)']]]]} for n in ('59', '60')]
    for par, falsch, richtig in (('2/1', 'Grund- stücks', 'Grundstücks'), ('3/3', 'desNachbarn', 'des Nachbarn'), ('15/3', 'Grenzwandverlangen', 'Grenzwand verlangen'), ('19', 'kleinere,nicht', 'kleinere, nicht'), ('19a/1', 'angbracht', 'angebracht'), ('21/3', 'nicht,wenn', 'nicht, wenn'), ('26/2', 'ander- weitige', 'anderweitige'), ('27/2', 'Bankbürgschaftbestehen', 'Bankbürgschaft bestehen'), ('43/2', 'zubieten', 'zu bieten'), ('53/1', 'Grundstücken,die', 'Grundstücken, die')): g.ersetze(par, falsch, richtig)


# Das Nachbarrechtsgesetz druckt das Ministerium der Justiz im Anhang seiner Broschüre ab; Gemeinden des Landes bieten sie an
gesetz('sl-nachbg', giltAb='2015-09-04', stand='vom 28. Februar 1973, zuletzt geändert durch Artikel 3 des Gesetzes vom 15. Juli 2015 (Amtsbl. I S. 632)', quelle='Ministerium der Justiz des Saarlandes, Broschüre zum Nachbarrecht (2023, Gemeinde Heusweiler), verglichen mit der Ausgabe von 2008 (Stadt Lebach)',
       absetzen=[('19a', 'Eine nur geringfügige Beeinträchtigung im Sinne von Satz 1')], stamm_hand=nachbarrecht,
       stamm=dict(heft=heft('sl-nachbar-heusweiler', 'https://www.heusweiler.de/fileadmin/user_upload/dl_broschuere_nachbarrecht.pdf'), spalten=1, seiten=(21, 35), kopf=30, fuss=34, fett=True, feste=(42.5, 510)))


heft('sl-vvtb-2025', 'https://nullbarriere.de/files/pdf/gesetze/vv-tb/saarland-vvtb.pdf')
def vvtb(pdf):
    """Der Erlass vom 7. November 2025 führt das Muster in der Ausgabe 2025/1 ein, mit wenigen Abweichungen (Amtsbl. I S. 1029). Das Amtsblatt gibt Hefte von 2025 nicht mehr heraus; zwei seiner
    Seiten, 1029 und 1031, druckt nullbarriere.de im Original ab (robots.txt erlaubt /files/pdf/). Auf ihnen stehen alle Abweichungen. Es fehlen S. 1030 mit dem Rest der Tabelle der
    Paragrafen und S. 1032 mit dem Schluss von Nr. 3.6 und dem Tag des Inkrafttretens; der Text sagt es an beiden Stellen."""
    import pdfplumber
    from aus_pdf import verbinde
    p = lambda x: ['p', eng(x)]; eng = lambda t: re.sub(r'(?<=\d) (?=\.\d)|(?<=\d\.) (?=\d+[.,/ )])|(?<=[\w)“%²]) (?=[.,;:](?:\s|$|\d))', '', t).replace('§', '§ ').replace('§  ', '§ ').replace('www. dibt .de', 'www.dibt.de').replace('A llgemeine', 'Allgemeine').replace('MInd-BauRL', 'MIndBauRL')
    d = pdfplumber.open(f'{pdf}/sl-vvtb-2025.pdf'); teile = []

    def spalte(s, x0, x1, y0, y1): return [eng(z).strip() for z in (s.crop((x0, y0, x1, y1)).extract_text(x_tolerance=1.5) or '').split('\n') if z.strip() and not re.match(r'Amtsblatt des Saarlandes Teil$|l I vom 20\.', z)]

    def neu(schl, nr, titel, *inhalt): teile.append({'schluessel': schl, 'nr': nr, 'titel': titel, 'gliederung': [], 'inhalt': [['a', '', list(inhalt)]]}); return teile[-1]['inhalt'][0][2]

    def zwischen(l, von, bis):  # die Zeilen nach der Zeile, die mit von beginnt, bis vor die mit bis
        i = next(i for i, z in enumerate(l) if re.match(von, z)); j = next((j for j, z in enumerate(l) if j > i and re.match(bis, z)), len(l)) if bis else len(l); return l[i:j]
    eins, drei = d.pages[1], d.pages[2]; m = eins.width / 2; links = spalte(eins, 0, m, 55, 735); rechts = spalte(eins, m, eins.width, 55, 126); tafel = eins.find_tables()[0].extract()
    neu('eingang', 'Eingang', '', p(verbinde(zwischen(links, r'Gemäß § 86a', r'1\. ')))); a = zwischen(links, r'1\. ', r'2\. ')[1:]; k = next(i for i, z in enumerate(a) if z.startswith('Die MVV TB in der'))
    neu('1', 'Nr. 1', 'Veröffentlichung', p(verbinde(a[:k])), p(verbinde(a[k:])))
    zelle = lambda x: eng(verbinde((x or '').split('\n'))); kopf, *zeilen = [[[zelle(x), 1, 1] for x in z] for z in tafel]
    neu('2', 'Nr. 2', 'Landesrechtliche Bezüge und Verweise', p(verbinde(zwischen(links, r'2\. ', '')[1:])), p(verbinde(rechts)), ['t', [kopf], zeilen], p('[Die Tabelle geht im Amtsblatt auf S. 1030 weiter; diese Seite fehlt hier.]'))
    l = [z for x in ((0, m), (m, drei.width)) for z in spalte(drei, *x, 60, 785)]; neu('3', 'Nr. 3', 'Abweichungen', p(verbinde(zwischen(l, r'3\. Abw', r'3\.1 ')[1:])))
    t = zwischen(l, r'3\.1 ', r'3\.2 '); marken = [i for i, z in enumerate(t) if re.fullmatch(r'A 2\.2\.\d\.\d+', z)]; schluss = next(i for i, z in enumerate(t) if z.startswith('Die hier unter Nummer 3.1')); b = next(i for i, z in enumerate(t) if z.startswith('B 2.1.2, Anlage'))
    neu('3-1', 'Nr. 3.1', '', p(verbinde([t[0][4:], *t[1:marken[0]]])), ['l', [[t[i], [p(verbinde(t[i + 1:j]))]] for i, j in zip(marken, marken[1:] + [schluss])]], p(verbinde(t[schluss:b])), ['l', [[t[b], [p(t[b + 1]), p(verbinde(t[b + 2:]))]]]])
    for nr in ('3.2', '3.3', '3.4', '3.5', '3.6'):
        t = zwischen(l, re.escape(nr) + ' ', re.escape('3.' + str(int(nr[2]) + 1)) + ' ' if nr != '3.6' else ''); t[0] = t[0][4:]; ein = next((i for i, z in enumerate(t) if re.match(r'(Die Einführung bezieht sich|Die Technische Regel Technische)', z)), None)
        inhalt = [p(verbinde(t[:ein]))] if ein else [p(verbinde(t))]
        if nr == '3.4': inhalt.append(p(verbinde(t[ein:])))
        if nr == '3.5':
            striche = [i for i, z in enumerate(t) if z.startswith('— ')]; ende = next(i for i, z in enumerate(t) if z.startswith('Die Abschnitte 4.3.6'))
            inhalt += [p(verbinde(t[ein:striche[0]])), ['l', [['—', [p(verbinde([t[i][2:], *t[i + 1:j]]))]] for i, j in zip(striche, striche[1:] + [ende])]], p(verbinde(t[ende:]))]
        if nr == '3.6': g = verbinde(t[ein:]); i = g.index(' Der Verweis führt'); inhalt += [p(g[:i]), p('[Der Schluss dieser Nummer und was danach folgt, stehen im Amtsblatt auf S. 1032; diese Seite fehlt hier.]')]
        neu(nr.replace('.', '-'), 'Nr. ' + nr, '', *inhalt)
    return teile, {}


gesetz('sl-vvtb', giltAb='', stand='Erlass vom 7. November 2025 (Amtsbl. I S. 1029), Auszug, mit der MVV TB 2025/1', quelle='Amtsblatt des Saarlandes, S. 1029 und 1031, abgedruckt bei nullbarriere.de', lies=vvtb)
