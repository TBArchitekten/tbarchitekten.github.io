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


gesetz('sl-lbo', giltAb='2025-10-15', absetzen=[('34', 'sein. Tragende Teile von Außentreppen')], stand='vom 18. Februar 2004 (Amtsbl. S. 822), zuletzt geändert durch Artikel 6 des Gesetzes vom 27. August 2025 (Amtsbl. I S. 854)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung',
       stamm=dict(heft=heft('sl-lbo-2025', K + 'gesetze/LBO_zuletzt-geaendert-durch-das-Gesetz-vom-27.-August-2025.pdf'), spalten=1, seiten=(1, 57), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=lbo)
gesetz('sl-vstaettvo', giltAb='', stand='vom 21. Juni 2021 (Amtsbl. I S. 1684), geändert durch Gesetz vom 16. März 2022 (Amtsbl. I S. 648)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung, ohne die Anlagen',
       stamm=dict(heft=heft('sl-vstaettvo-2022', K + 'VStaettVO-vom-16_03_2022.pdf'), spalten=1, seiten=(1, 21), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=toiletten)
def anlage_bauvorlvo(g, pdf):
    """Die Anlage ist ein Bild: Zeichen und Farben, als Zeichnung ausgeschnitten, mit ihrem Inhalt in Worten."""
    ohne_fussmarken(g, pdf); G.P.zeichnungen('sl-bauvorlvo', {'abbildungen': [{'name': 'sl-bauvorlvo-1', 'seite': 13, 'kasten': (95, 120, 500, 665)}]}, os.path.join(pdf, 'sl-bauvorlvo-2022.pdf'), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-bilder'))
    g.teile.append({'schluessel': 'anlage', 'nr': 'Anlage', 'titel': 'Zeichen und Farben für Bauvorlagen', 'gliederung': [], 'inhalt': [['a', '', [['b', 'sl-bauvorlvo-1', 'Lageplan, Bauzeichnungen und Grundstücksentwässerung',
        '1. Lageplan/Bauzeichnungen: 1.1 Grenzen des Baugrundstücks: Violett. 1.2 Begrenzung von Abstandsflächen: Orange. 1.3 Flächen, die von Baulasten betroffen sind: Braun. 1.4 vorhandene bauliche Anlagen oder Bauteile: Grau. 1.5 geplante bauliche Anlagen oder Bauteile: Rot. 1.6 zu beseitigende bauliche Anlagen oder Bauteile: Gelb. '
        '2. Grundstücksentwässerung: 2.1 geplante, 2.2 vorhandene und 2.3 zu beseitigende Anlagen, je mit eigenem Zeichen für Schmutzwasserleitung, Regenwasserleitung und Mischwasserleitung.']]]]})


gesetz('sl-bauvorlvo', giltAb='', stand='vom 15. Juni 2011 (Amtsbl. I S. 254), zuletzt geändert durch Gesetz vom 16. Februar 2022 (Amtsbl. I S. 456)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung',
       stamm=dict(heft=heft('sl-bauvorlvo-2022', K + 'gesetze/Bauvorlagenverordnung-geaendert-am-16_02_2022.pdf'), spalten=1, seiten=(1, 12), kopf=52, fuss=50, klein=9.5, fett=True, feste=(71, 524)), stamm_hand=anlage_bauvorlvo)
gesetz('sl-hochhvo', giltAb='', stand='vom 26. Januar 2011 (Amtsbl. I S. 24), zuletzt geändert durch Gesetz vom 16. März 2022 (Amtsbl. I S. 648)', quelle='Ingenieurkammer des Saarlandes: bereinigte Fassung',
       stamm=dict(heft=heft('sl-hochhvo-2022', K + 'HochhausVO-vom-16_03_2022.pdf'), spalten=1, seiten=(1, 10), kopf=52, fuss=50, klein=9.5, fett=True, feste=(56.7, 538.6)), stamm_hand=ohne_fussmarken)
