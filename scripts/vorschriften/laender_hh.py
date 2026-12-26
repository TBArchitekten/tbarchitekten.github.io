"""Hamburg: Hamburgisches Gesetz- und Verordnungsblatt, Archiv der Druckerei Lütcke & Wulff (luewu.de), die es im Auftrag herausgibt."""
U = 'https://www.luewu.de/wp-content/uploads/'
for n, u in {'hh-2025-02': '2025/08/GVBL_HH_2025-2.pdf', 'hh-2025-20': '2025/08/GVBL_HH_2025-20.pdf', 'hh-2025-29': '2025/08/GVBL_HH_2025-29.pdf', 'hh-2025-40': '2025/11/GVBL_HH_2025-40.pdf', 'hh-2025-41': '2025/12/GVBL_HH_2025-41.pdf',
    'hh-2026-29': '2026/09/GVBL_HH_2026-29.pdf', 'hh-2025-11': '2025/08/GVBL_HH_2025-11.pdf', 'hh-2024-33': '2025/08/GVBL_HH_2024-33.pdf', 'hh-2020-36': '2025/08/GVBL_HH_2020-36.pdf', 'hh-2013-14': '2025/08/GVBL_HH_2013-14.pdf', 'hh-2003-36': '2025/07/GVBL_HH_2003-36.pdf', 'hh-2009-56': '2025/08/GVBL_HH_2009-56.pdf', 'hh-2018-39': '2025/08/GVBL_HH_2018-39.pdf', 'hh-2018-15': '2025/08/GVBL_HH_2018-15.pdf'}.items(): heft(n, U + u)
import os, re
H = dict(kopf=84, schnitt={32: 415})


def anlage_hbauo(g, pdf):
    """Die Anlage (verfahrensfreie Vorhaben nach § 61) hat vier Abschnitte, davor Hinweise und ein eigenes Verzeichnis: Die Hinweise und jeder Abschnitt werden ein Teil."""
    r = G.stuecke(os.path.join(pdf, 'hh-2025-02.pdf'), r'^(I|II|III|IV|Inhaltsübersicht)$', seiten=(30, 36), ab=r'^Anlage$', bis=r'^Artikel 2$', **H); vor = r[0][1]
    assert vor[0][2][0] == ['p', 'Verfahrensfreie Vorhaben nach § 61'], vor[0][2][0]
    teile = [x for x in r[1:] if x[1] and x[0] != 'Inhaltsübersicht' and not re.match(r'1\. Gebäude 2\.', ' '.join(p[0] + ' ' + p[1][0][1] for y in x[1][:1] for z in y[2][:1] if z[0] == 'l' for p in z[1][:2]))]
    assert [x[0] for x in teile] == ['I', 'II', 'III', 'IV'], [x[0] for x in teile]
    g.teile.remove(g.teil('anlage')); g.teile.append({'schluessel': 'anlage', 'nr': 'Anlage', 'titel': 'Verfahrensfreie Vorhaben nach § 61', 'gliederung': [], 'inhalt': [['a', '', vor[0][2][1:]]] + vor[1:]})
    for n, (name, k, titel) in enumerate(teile, 1): g.teile.append({'schluessel': f'anlage-{n}', 'nr': 'Anlage ' + name, 'titel': titel, 'gliederung': ['Anlage: Verfahrensfreie Vorhaben nach § 61'], 'inhalt': k})


Q = 'Hamburgisches Gesetz- und Verordnungsblatt, Teil I (luewu.de)'

gesetz('hh-hbauo', giltAb='2026-09-26', stand='vom 6. Januar 2025 (HmbGVBl. S. 93), zuletzt geändert am 9. September 2026 (HmbGVBl. S. 243)', quelle=Q,
    stamm=dict(heft='hh-2025-02', seiten=(1, 36), ab=r'^\(HBauO\)$', bis=r'^Artikel 2$', **H), stamm_hand=anlage_hbauo,
    aenderungen=[dict(titel='Verordnung vom 19. August 2025, Artikel 4', heft='hh-2025-29', seiten=(1, 8), ab=r'^Artikel 4$', bis=r'^Artikel 5$', dezimal=True, einstieg={'par': 'anlage-1'}, kopf=84),
        dict(titel='Gesetz vom 18. November 2025, Artikel 3', heft='hh-2025-41', seiten=(1, 6), ab=r'^Änderung der Hamburgischen Bauordnung$', bis=r'^Artikel 4$', dezimal=True, kopf=84),
        dict(titel='Gesetz vom 9. September 2026', heft='hh-2026-29', seiten=(1, 8), ab=r'^zur Änderung der Hamburgischen Bauordnung$', bis=r'^Ausgefertigt', dezimal=True, kopf=84)], worte={'Bauaufsichtsb ehörde': 'Bauaufsichtsbehörde'})

def tabelle_garvo(g, pdf):
    """§ 5 Absatz 2: Die Tabelle der Fahrgassen steht im Blatt in Spalten ohne Linien (S. 363)."""
    k = g.teil('5')['inhalt'][1][2]; i = next(i for i, x in enumerate(k) if x[0] == 'p' and 'Erforderliche Fahrgassenbreite' in x[1])
    assert re.search(r'2,30 m 2,40 m 2,50 m 90 Grad 6,50 m 6,00 m 5,50 m 45 Grad 3,50 m 3,25 m 3,00 m\.$', k[i][1]), k[i][1]
    k[i] = ['t', [[['Anordnung der Stellplätze zur Fahrgasse im Winkel von', 1, 2], ['Erforderliche Fahrgassenbreite bei einer Stellplatzbreite von', 3, 1]], [['2,30 m', 1, 1], ['2,40 m', 1, 1], ['2,50 m', 1, 1]]],
        [[[x, 1, 1] for x in z] for z in (['90 Grad', '6,50 m', '6,00 m', '5,50 m'], ['45 Grad', '3,50 m', '3,25 m', '3,00 m'])]]


def tabellen_toiletten(g):
    """§ 12 Absatz 1: Die beiden Tabellen stehen im Blatt in Spalten ohne Linien."""
    k = g.teil('12')['inhalt'][0][2]; c = lambda *l: [[x, 1, 1] for x in l]; n = 0
    for i, x in enumerate(k):
        if x[0] != 'p' or not x[1].startswith('Besucherplätze Damen Herren Toiletten Toiletten Urinalbecken '): continue
        z = re.findall(r'((?:bis|über) [\d ]*\d(?: je weitere 100)?) (\d+(?:,\d)?) (\d+(?:,\d)?) (\d+(?:,\d)?)(?=[ .])', x[1][59:].replace('bis 100 ', 'bis 100 ')); n += len(z)
        k[i] = ['t', [[['Besucherplätze', 1, 2], ['Damen', 1, 1], ['Herren', 2, 1]], c('Toiletten', 'Toiletten', 'Urinalbecken')], [c(*y) for y in z]]
    assert n == 6, n


def anlage_vstaettvo(g, pdf):
    """Die Anlage zeigt zwei Muster eines Ausweises; als Text ergeben sie keinen Sinn."""
    t = g.teil('anlage'); t['titel'] = 'Befähigungszeugnis als Verantwortliche oder Verantwortlicher für Veranstaltungstechnik (zu § 39)'; t['inhalt'] = [['a', '', [['f', 'Das Muster des Befähigungszeugnisses steht im HmbGVBl. 2025 S. 389. Als Befähigungszeugnis kann auch ein Ausweis im Format 5,4 cm x 8,6 cm mit den erforderlichen Daten ausgestellt werden.']]]]


B = 'vom 3. Juni 2025 (HmbGVBl. S. 354, '; D = dict(kopf=84); D2 = dict(kopf=84, dezimal=True)
gesetz('hh-garvo', giltAb='2026-01-01', stand=B + '361), geändert am 11. November 2025 (HmbGVBl. S. 653, 675)', quelle=Q, stamm=dict(heft='hh-2025-20', ab=r'^\(Garagenverordnung – GarVO\)$', bis=r'^Artikel 4$', **D), stamm_hand=tabelle_garvo,
    aenderungen=[dict(titel='Verordnung vom 11. November 2025, Artikel 6', heft='hh-2025-40', ab=r'^Änderung der Garagenverordnung$', bis=r'^Artikel 7$', **D2)])
gesetz('hh-vkvo', giltAb='2026-01-01', stand=B + '368), geändert am 11. November 2025 (HmbGVBl. S. 653, 675)', quelle=Q, stamm=dict(heft='hh-2025-20', ab=r'^\(Verkaufsstättenverordnung – VkVO\)$', bis=r'^Artikel 5$', **D),
    aenderungen=[dict(titel='Verordnung vom 11. November 2025, Artikel 7', heft='hh-2025-40', ab=r'^Änderung der Verkaufsstättenverordnung$', bis=r'^Artikel 8$', **D2)])
gesetz('hh-vstaettvo', giltAb='2026-01-01', stand=B + '375), geändert am 19. August 2025', quelle=Q, stamm=dict(heft='hh-2025-20', ab=r'^\(Versammlungsstättenverordnung – VStättVO\)$', bis=r'^Artikel 6$', **D), stamm_hand=anlage_vstaettvo,
    aenderungen=[dict(titel='Verordnung vom 19. August 2025, Artikel 10', heft='hh-2025-29', ab=r'^Artikel 10$', bis=r'^Artikel 11$', danach=tabellen_toiletten, **D2)])
gesetz('hh-bevo', giltAb='2026-01-01', stand='vom 5. August 2003 (HmbGVBl. S. 448), geändert am 3. Juni 2025 (HmbGVBl. S. 354)', quelle=Q, stamm=dict(heft='hh-2003-36', ab=r'^\(Beherbergungsstättenverordnung', bis=r'^Gegeben in der', **D),
    aenderungen=[dict(titel='Verordnung vom 3. Juni 2025, Artikel 6', heft='hh-2025-20', orte={'6.5': {'par': '9', 'abs': '3'}}, hand={'6.4.2': lambda g: g.ersetze('9/3', 'ausgeführt werden, bei der', 'ausgeführt sein, bei der')}, ab=r'^Änderung der Beherbergungsstättenverordnung$', bis=r'^Artikel 7$', **D2)])
def hand_bauvorlvo(g, pdf):
    """§ 7 Absatz 3: Nummer 4 beginnt im Blatt mitten in der Zeile der Nummer 3. Anlage 1 ist ein Bild (Zeichen und Farben, S. 659)."""
    l = next(x[1] for x in next(a for a in g.teil('7')['inhalt'] if a[1] == '3')[2] if x[0] == 'l'); i = next(i for i, x in enumerate(l) if x[0] == '3.'); vor, nach = l[i][1][0][1].split(' 4. die vorhandenen', 1)
    l[i][1][0][1] = vor; l.insert(i + 1, ['4.', [['p', 'die vorhandenen' + nach]]])
    # Der Kopf der Anlage 1 und ihr einziger Satz stehen im Blatt unter § 17, ohne eigene Überschrift.
    k = g.teil('17')['inhalt'][0][2]; rest = k[0][1].split(' Zeichen und Farben für Bauvorlagen Anlage 1 (zu', 1)
    if len(rest) != 2 or 'Farbe Grün nicht zu verwenden' not in str(k[1:]): raise SystemExit('§ 17: ' + str(k)[-300:])
    k[:] = [['p', rest[0]]]
    j = next(i for i, x in enumerate(g.teile) if x['schluessel'] == 'anlage-2')
    g.teile.insert(j, {'schluessel': 'anlage-1', 'nr': 'Anlage 1', 'titel': 'Zeichen und Farben für Bauvorlagen (zu § 7 Absatz 5, § 8 Absatz 3 und § 10 Absatz 5)', 'gliederung': [], 'inhalt': [['a', '', [['p', 'In Bauvorlagen ist die Farbe Grün nicht zu verwenden. Dies gilt nicht, sofern die Verwendung zur Darstellung des Bauvorhabens erforderlich ist.'], ['f', 'Die Zeichen und Farben stehen als Bild im HmbGVBl. 2025 S. 659.']]]]})
    anlagen_bauvorlvo(g)


def anlagen_bauvorlvo(g):
    """Anlage 2 hat 13 Abschnitte, Anlage 3 zwei: Jeder wird ein Teil. In Anlage 2 zählen die Punkte «3.1» und «4.1.2» weiter; sie gehören unter ihren Punkt."""
    def punkte(k):
        r, liste = [], None
        for x in k:
            if x[0] == 'l' and re.match(r'\d+\.$', x[1][0][0]):
                if liste is None: liste = ['l', []]; r.append(liste)
                liste[1].extend(x[1])
            elif x[0] == 'p' and liste is not None and re.match(r'\d\.\d', x[1]):
                n = re.match(r'(\d)\.', x[1])[1]
                for y in re.split(r'(?<=[,.;:)]) (?=' + n + r'\.\d{1,2}(?:\.\d{1,2})? [A-Za-zÄÖÜäöü])', x[1]):
                    y, _, schluss = y.partition(' Das Anforderungsprofil '); m = re.match(r'(\d+(?:\.\d+)+) (.*)$', y); ziel = liste[1][-1][1]
                    for _ in range(m[1].count('.') - 1):
                        if ziel[-1][0] != 'l': ziel.append(['l', []])
                        if not ziel[-1][1]: break
                        ziel = ziel[-1][1][-1][1]
                    if not ziel or ziel[-1][0] != 'l': ziel.append(['l', []])
                    ziel[-1][1].append([m[1], [['p', m[2]]]])
                if schluss: r.append(['p', 'Das Anforderungsprofil ' + schluss]); liste = None
            else: r.append(x); liste = None if x[0] == 'p' else liste
        return r
    for n, titel, bezug in ((2, 'Unterlagen nach anderen öffentlich-rechtlichen Vorschriften', 'zu § 3 Absatz 1 Nummer 17'), (3, 'Datenschutz', 'zu § 16')):
        t = g.teil(f'anlage-{n}'); i = g.teile.index(t); teile = []
        for a in t['inhalt']:
            zeichen = a[1]
            for x in a[2]:
                m = re.match(r'^(?:\(zu § [^)]*\) .*? )?Abschnitt (\d+)(?: (.*))?$', x[1]) if x[0] == 'p' else None
                if m: teile.append({'schluessel': f'anlage-{n}-{m[1]}', 'nr': f'Anlage {n} Abschnitt {m[1]}', 'titel': m[2] or '', 'gliederung': [f'Anlage {n}: {titel} ({bezug})'], 'inhalt': []}); zeichen = ''; continue
                if not teile[-1]['titel']: teile[-1]['titel'] = x[1]; continue
                k = teile[-1]['inhalt']
                if not k or k[-1][1] != zeichen: k.append(['a', zeichen, []])
                k[-1][2].append(x)
        assert [x['nr'].split()[-1] for x in teile] == [str(z) for z in range(1, len(teile) + 1)] and len(teile) == {2: 13, 3: 2}[n], [x['nr'] for x in teile]
        for x in teile: x['inhalt'] = [['a', a[1], punkte(a[2])] for a in x['inhalt'] if a[2]]
        g.teile[i:i + 1] = teile


gesetz('hh-bauvorlvo', giltAb='2026-01-01', stand='vom 11. November 2025 (HmbGVBl. S. 653)', quelle=Q, stamm=dict(heft='hh-2025-40', ab=r'^\(BauVorlVO\)$', bis=r'^Artikel 2$', **D), stamm_hand=hand_bauvorlvo, aenderungen=[])
def enteignung_dschg(g, pdf):
    """§ 19: Der kurze Satz vor der Aufzählung steht zufällig in der Mitte der Spalte und sieht aus wie die zweite Zeile der Überschrift."""
    t = g.teil('19'); kopf, satz = 'Enteignungsgründe', 'Enteignungen im Rahmen dieses Gesetzes sind zulässig'
    assert t['titel'] == kopf + ' ' + satz, t['titel']; t['titel'] = kopf; t['inhalt'][0][2].insert(0, ['p', satz])


gesetz('hh-dschg', giltAb='2025-11-29', stand='vom 5. April 2013 (HmbGVBl. S. 142), zuletzt geändert am 18. November 2025 (HmbGVBl. S. 679, 680)', quelle=Q, stamm=dict(heft='hh-2013-14', ab=r'^Denkmalschutzgesetz', bis=r'^Artikel 2$', **D), stamm_hand=enteignung_dschg,
    aenderungen=[dict(titel='Gesetz vom 26. Juni 2020, Artikel 14', heft='hh-2020-36', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 15$', **D2),
        dict(titel='Gesetz vom 19. November 2024, Artikel 6', heft='hh-2024-33', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 7$', **D2),
        dict(titel='Gesetz vom 5. März 2025, Artikel 7', heft='hh-2025-11', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 8$', **D2),
        dict(titel='Gesetz vom 18. November 2025, Artikel 6', heft='hh-2025-41', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 7$', **D2)])
gesetz('hh-wbg', giltAb='2018-10-13', stand='vom 15. Dezember 2009 (HmbGVBl. S. 494), zuletzt geändert am 4. Oktober 2018 (HmbGVBl. S. 336)', quelle=Q, stamm=dict(heft='hh-2009-56', ab=r'^Betreuungsqualitätsgesetz – HmbWBG\)$', bis=r'^Artikel 2$', schnitt={23: 505}, **D),
    aenderungen=[dict(titel='Gesetz vom 17. April 2018, Artikel 5', heft='hh-2018-15', ab=r'^Änderung des Hamburgischen Wohn-', bis=r'^Artikel 6$', **D2),
        dict(titel='Gesetz vom 4. Oktober 2018', heft='hh-2018-39',  # Nummer 29.2 zitiert «aufrechtzuhalten»; im Gesetz steht «aufrechtzuerhalten».
            hand={'29.2': lambda g: g.ersetze('34/2', 'geeignete Leitung eingesetzt', 'geeignete Leitung eingesetzt oder wurde ein Betrieb nicht ordnungsgemäß abgewickelt oder übertragen').ersetze('34/2', 'Wohneinrichtung aufrechtzuerhalten', 'Wohneinrichtung aufrechtzuerhalten oder ordnungsgemäß abzuwickeln')}, ab=r'^zur Änderung des Hamburgischen Wohn- und Betreuungsqualitätsgesetzes$', bis=r'^Ausgefertigt', **D2)], worte={'Au - gust': 'August', 'Me - thoden': 'Methoden'})
