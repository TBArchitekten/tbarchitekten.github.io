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

gesetz('hh-hbauo', lesung=1, giltAb='2026-09-26', stand='vom 6. Januar 2025 (HmbGVBl. S. 93), zuletzt geändert am 9. September 2026 (HmbGVBl. S. 243)', quelle=Q,
    stamm=dict(heft='hh-2025-02', seiten=(1, 36), ab=r'^\(HBauO\)$', bis=r'^Artikel 2$', **H), stamm_hand=anlage_hbauo,
    aenderungen=[dict(titel='Verordnung vom 19. August 2025, Artikel 4', heft='hh-2025-29', seiten=(1, 8), ab=r'^Artikel 4$', bis=r'^Artikel 5$', dezimal=True, einstieg={'par': 'anlage-1'}, kopf=84),
        dict(titel='Gesetz vom 18. November 2025, Artikel 3', heft='hh-2025-41', seiten=(1, 6), ab=r'^Änderung der Hamburgischen Bauordnung$', bis=r'^Artikel 4$', dezimal=True, kopf=84),
        dict(titel='Gesetz vom 9. September 2026', heft='hh-2026-29', seiten=(1, 8), ab=r'^zur Änderung der Hamburgischen Bauordnung$', bis=r'^Ausgefertigt', dezimal=True, kopf=84)], worte={'zurück nehmen': 'zurücknehmen', 'Bauaufsichtsb ehörde': 'Bauaufsichtsbehörde'})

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
gesetz('hh-vkvo', giltAb='2026-01-01', absetzen=[('16', 'Die Zuluftflächen müssen im unteren Raumdrittel in')], stand=B + '368), geändert am 11. November 2025 (HmbGVBl. S. 653, 675)', quelle=Q, stamm=dict(heft='hh-2025-20', ab=r'^\(Verkaufsstättenverordnung – VkVO\)$', bis=r'^Artikel 5$', **D),
    aenderungen=[dict(titel='Verordnung vom 11. November 2025, Artikel 7', heft='hh-2025-40', ab=r'^Änderung der Verkaufsstättenverordnung$', bis=r'^Artikel 8$', **D2)])
gesetz('hh-vstaettvo', giltAb='2026-01-01', stand=B + '375), geändert am 19. August 2025', quelle=Q, stamm=dict(heft='hh-2025-20', ab=r'^\(Versammlungsstättenverordnung – VStättVO\)$', bis=r'^Artikel 6$', **D), stamm_hand=anlage_vstaettvo,
    aenderungen=[dict(titel='Verordnung vom 19. August 2025, Artikel 10', heft='hh-2025-29', ab=r'^Artikel 10$', bis=r'^Artikel 11$', danach=tabellen_toiletten, **D2)])
gesetz('hh-bevo', giltAb='2026-01-01', stand='vom 5. August 2003 (HmbGVBl. S. 448), geändert am 3. Juni 2025 (HmbGVBl. S. 354)', quelle=Q, stamm=dict(heft='hh-2003-36', ab=r'^\(Beherbergungsstättenverordnung', bis=r'^Gegeben in der', **D),
    aenderungen=[dict(titel='Verordnung vom 3. Juni 2025, Artikel 6', heft='hh-2025-20', orte={'6.5': {'par': '9', 'abs': '3'}}, hand={'6.4.2': lambda g: g.ersetze('9/3', 'ausgeführt werden, bei der', 'ausgeführt sein, bei der')}, ab=r'^Änderung der Beherbergungsstättenverordnung$', bis=r'^Artikel 7$', **D2)])
def hand_bauvorlvo(g, pdf):
    """Anlage 1 ist ein Bild (Zeichen und Farben, S. 659)."""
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


gesetz('hh-dschg', lesung=1, giltAb='2025-11-29', stand='vom 5. April 2013 (HmbGVBl. S. 142), zuletzt geändert am 18. November 2025 (HmbGVBl. S. 679, 680)', quelle=Q, stamm=dict(heft='hh-2013-14', ab=r'^Denkmalschutzgesetz', bis=r'^Artikel 2$', **D), stamm_hand=enteignung_dschg,
    aenderungen=[dict(titel='Gesetz vom 26. Juni 2020, Artikel 14', heft='hh-2020-36', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 15$', **D2),
        dict(titel='Gesetz vom 19. November 2024, Artikel 6', heft='hh-2024-33', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 7$', **D2),
        dict(titel='Gesetz vom 5. März 2025, Artikel 7', heft='hh-2025-11', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 8$', **D2),
        dict(titel='Gesetz vom 18. November 2025, Artikel 6', heft='hh-2025-41', ab=r'^Änderung des Denkmalschutzgesetzes$', bis=r'^Artikel 7$', **D2)])
gesetz('hh-wbg', lesung=1, giltAb='2018-10-13', stand='vom 15. Dezember 2009 (HmbGVBl. S. 494), zuletzt geändert am 4. Oktober 2018 (HmbGVBl. S. 336)', quelle=Q, stamm=dict(heft='hh-2009-56', ab=r'^Betreuungsqualitätsgesetz – HmbWBG\)$', bis=r'^Artikel 2$', schnitt={23: 505}, **D),
    aenderungen=[dict(titel='Gesetz vom 17. April 2018, Artikel 5', heft='hh-2018-15', ab=r'^Änderung des Hamburgischen Wohn-', bis=r'^Artikel 6$', **D2),
        dict(titel='Gesetz vom 4. Oktober 2018', heft='hh-2018-39',  # Nummer 29.2 zitiert «aufrechtzuhalten»; im Gesetz steht «aufrechtzuerhalten».
            hand={'29.2': lambda g: g.ersetze('34/2', 'geeignete Leitung eingesetzt', 'geeignete Leitung eingesetzt oder wurde ein Betrieb nicht ordnungsgemäß abgewickelt oder übertragen').ersetze('34/2', 'Wohneinrichtung aufrechtzuerhalten', 'Wohneinrichtung aufrechtzuerhalten oder ordnungsgemäß abzuwickeln')}, ab=r'^zur Änderung des Hamburgischen Wohn- und Betreuungsqualitätsgesetzes$', bis=r'^Ausgefertigt', **D2)], worte={'Au - gust': 'August', 'Me - thoden': 'Methoden'})


heft('hh-vvtb', 'https://dokumente.hamburg.de/resource/blob/190622/b2f5cbc2ad3ae413d8119d099f516c45/verwaltungsvorschrift-technische-baubestimmungen-vv-tb--data.pdf')
HOCH, TIEF = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹'), str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')


def vvtb(pdf):
    """Seiten 3–26: was in Hamburg von der MVV TB 2025/1 abweicht; dahinter hängt diese selbst (bund-mvvtb). Was von ihr wegfällt, steht dort durchgestrichen und bleibt hier weg;
    nur wo der Satz selbst sagt, dass etwas gestrichen wird, steht es dabei. Jede Nummer und jede Anlage, die geändert wird, wird ein Teil."""
    import json, pdfplumber
    from aus_pdf import verbinde
    MUSTER = {x['schluessel']: x for x in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-texte', 'bund-mvvtb.json'), encoding='utf-8'))['teile']}
    p = lambda x: ['p', x]; teile = []; noten = {}; schl = lambda nr: re.sub(r'[ ./]+', '-', nr.lower()).strip('-'); durch = lambda s: [r for r in s.rects if r['height'] < 1.2 and r['width'] > 1.5]
    TEIL = {'A': 'Teil A · Technische Baubestimmungen, die bei der Erfüllung der Grundanforderungen an Bauwerke zu beachten sind', 'B': 'Teil B · Änderungen zu Teil B der MVV TB'}
    KAP = {'A 1': 'Mechanische Festigkeit und Standsicherheit', 'A 2': 'Brandschutz', 'A 3': 'Hygiene, Gesundheit und Umweltschutz', 'A 4': 'Sicherheit und Barrierefreiheit bei der Nutzung', 'B 4': ''}

    def neu(k, nr, titel='', glied=None):
        n = re.search(r'([AB]) ?(\d)', nr); g = glied if glied is not None else [TEIL[n[1]], (f'{n[1]} {n[2]} · ' + KAP[f'{n[1]} {n[2]}']).rstrip(' ·')] + ['Anlagen'] * nr.startswith('Anlage')
        teile.append({'schluessel': k, 'nr': nr, 'titel': titel or MUSTER.get(k, {}).get('titel', ''), 'gliederung': g, 'inhalt': [['a', '', []]]}); return teile[-1]

    def woerter(s, behalten=()):
        linien = durch(s)

        def weg(c):
            h = c['bottom'] - c['top']; m = (c['x0'] + c['x1']) / 2
            return not any(o <= c['top'] <= u for o, u in behalten) and any(r['x0'] - .5 <= m <= r['x1'] + .5 and c['top'] + .3 * h <= (r['top'] + r['bottom']) / 2 <= c['top'] + .78 * h for r in linien)
        w = s.filter(lambda o: o['object_type'] != 'char' or not weg(o)).extract_words(extra_attrs=['fontname', 'size'], x_tolerance=1.5); g = [x for x in w if x['size'] >= 8]
        for k in sorted((x for x in w if x['size'] < 8), key=lambda x: x['x0']):
            nah = [x for x in g if abs(x['bottom'] - k['bottom']) < 8 and -1 <= k['x0'] - x['x1'] <= 4]; hoch = nah and nah[0]['bottom'] - k['bottom'] > 1.2
            k['text'] = k['text'].replace('ﬁ', 'fi')
            if k['text'] == '.': continue  # das Malzeichen in μ · s
            if nah and hoch: nah[0]['text'] += k['text'].translate(HOCH); nah[0]['x1'] = k['x1']
            elif nah: nah[0]['text'] += k['text'].translate(TIEF) if re.fullmatch(r'\d', k['text']) else '_' + k['text']; nah[0]['x1'] = k['x1']
            else: k['note'] = True; g.append(k)
        return g

    def zeilen(w):
        r = []
        for x in sorted(w, key=lambda x: (round(x['bottom']), x['x0'])):
            if r and abs(r[-1][0]['bottom'] - x['bottom']) < 4: r[-1].append(x)
            else: r.append([x])
        for l in r: l.sort(key=lambda x: x['x0'])
        return [{'top': l[0]['top'], 'bottom': l[-1]['bottom'], 'x': l[0]['x0'], 'bis': l[-1]['x1'], 'fett': all('Bold' in x['fontname'] for x in l), 'note': l[0].get('note') and re.fullmatch(r'\d+', l[0]['text']) and l[0]['x0'] < 95, 'gross': l[0]['size'],
            'worte': [x['text'] for x in l], 'text': ' '.join(x['text'] for x in l)} for l in r]
    glatt = lambda t: re.sub(r'(\d)- (\d)', r'\1-\2', re.sub(r',(\s*,)+', ',', re.sub(r' ([“.,:;)])', r'\1', re.sub(r'([„(]) ', r'\1', t)))).replace('dicht - und', 'dicht- und').replace('μ_i s_k', 'μ_i · s_k').replace('PCBbel', 'PCB-bel').strip()
    folge = []
    with pdfplumber.open(f'{pdf}/hh-vvtb.pdf') as d:
        if 'Ausgabe 3 | 20. Mai 2025' not in (d.pages[26].extract_text() or ''): raise SystemExit('Auf Seite 27 beginnt nicht mehr die MVV TB 2025/1')
        for nr in range(3, 27):
            s = d.pages[nr - 1]; oben = lambda t: next(x['top'] for x in s.search(t))
            behalten = {9: lambda: [(oben(r'In A 2\.1\.1 wird'), oben(r'In A 2\.1\.5') - 2), (oben(r'In A 2\.1\.14 wird'), oben(r'In A 2\.1\.15\.5 wird') - 2)], 17: lambda: [(0, 900)]}.get(nr, tuple)()
            w = [x for x in woerter(s, behalten) if x['bottom'] < 795 and not (re.fullmatch(r'\d+', x['text']) and x['x0'] > 285 and x['x1'] < 310 and x['top'] > 740)]; unten = [e['bottom'] for e in s.edges if e['orientation'] == 'v' and e['bottom'] - e['top'] > 8]
            tab = s.find_tables({'explicit_horizontal_lines': [max(unten)]} if unten and 11 <= nr <= 15 else {})  # eine Zeile, die auf der nächsten Seite weitergeht, hat unten keinen Strich
            zelle = lambda b: verbinde([z['text'] for z in zeilen([x for x in w if b[0] - 1 <= (x['x0'] + x['x1']) / 2 <= b[2] + 1 and b[1] - 1 <= (x['top'] + x['bottom']) / 2 <= b[3] + 1])])
            for t in tab: folge.append((nr, t.bbox[1], 't', [[None if c is None else zelle(c) for c in r.cells] for r in t.rows]))
            note = None
            for z in zeilen([x for x in w if not any(t.bbox[1] - 1 <= (x['top'] + x['bottom']) / 2 <= t.bbox[3] + 1 for t in tab)]):
                if z['note']: note = noten.setdefault(int(z['worte'][0]), []); note.append(' '.join(z['worte'][1:])); continue
                if note is not None: note.append(z['text']); continue
                folge.append((nr, z['top'], 'z', z))
    folge.sort(key=lambda x: x[:2]); akt = vor = None; glied22 = None
    an = lambda x: akt['inhalt'][-1][2].append(x)
    ANKER = [(r'Die Tabelle unter Punkt (A 1\.2) wird', 'Nr. '), (r'In (A 2\.1\.\d+(?:\.\d)?) (?:wird|erhält)', 'Nr. '), (r'(A 2\.1\.\d+) (?:erhält|wird)', 'Nr. '), (r'(A 2\.2) erhält folgende Fassung', 'Nr. '), (r'In der Tabelle (A 3\.2) werden', 'Nr. '),
        (r'Zu Punkt A 1\.2\.8\.8 Lehmbau gilt die neue Anlage (A 1\.2\.8/6\.1)', 'Anlage '), (r'(?:Die )?Anlage ([AB] [\d.]+/\d)(?:,| wird| zu DIN| \(robuste)', 'Anlage '), (r'Anlage (A 2\.2\.1\.4/1)$', 'Anlage ')]
    for nr, _, art, z in folge:
        if art == 't':
            reihe = lambda r: [[c or '', 1, 1] for c in r]
            if akt['schluessel'] == 'a-1-2': an(['t', [], [reihe(z[0])]]); vor = None; continue
            if akt['schluessel'] == 'a-3-2': an(['t', [reihe(r) for r in z[:2]], [reihe(r) for r in z[2:]]]); vor = None; continue
            for r in z:
                if len(r) == 5: r = [r[0], r[1] or r[2]] + r[3:]  # die Zeile «A 2.2.1 Planung …» teilt die zweite Spalte
                if not any(r): continue  # im Original durchgestrichen
                if r[0] == 'Lfd. Nr.': kopf = [reihe(r)]; continue
                if r[0] == '1': kopf.append(reihe(r)); continue
                if m := re.fullmatch(r'(A 2\.2\.[12]) (.*)', ' '.join(x for x in r if x)): akt = neu(schl(m[1]), 'Nr. ' + m[1], m[2], glied22[:]); an(['t', kopf, []]); continue
                if not r[0]: akt['inhalt'][-1][2][-1][2][-1][2][0] = verbinde([akt['inhalt'][-1][2][-1][2][-1][2][0], r[2]]); continue
                k = [[c, 1, 1] for c in r if c is not None] if None in r else reihe(r)
                if None in r: k[-1][1] = 1 + sum(c is None for c in r)
                akt['inhalt'][-1][2][-1][2].append(k)
            vor = None; continue
        t = z['text']; abstand = z['top'] - vor['bottom'] if vor and vor['seite'] == nr else 99; z['seite'] = nr; alt, vor = vor, z; punkt = z['worte'][0] in ('•', '▪', '\uf0b7', '\uf0a7') and z['x'] < 95
        u = ' '.join(z['worte'][1:]) if punkt else t
        if z['fett'] and re.match(r'Kapitel ', t): continue
        if z['gross'] > 13:  # die Sätze am Anfang jedes Teils
            if t.startswith('Änderungen und Ergänzungen der Muster'): akt = neu('eingang', 'Eingang', '', []); an(p(t))
            elif t.startswith('In Teil A'): akt = neu('teil-a', 'Teil A', '', []); an(p(t))
            elif t.startswith('In Teil B'): akt = neu('teil-b', 'Teil B', '', []); an(p(t))
            elif t.startswith('Die Teile C'): akt = neu('teil-c-d', 'Teile C und D', '', []); an(p(t))
            elif t.startswith('In den Anhängen'): akt = neu('anhaenge', 'Anhänge', '', []); an(p(t))
            else: akt['inhalt'][-1][2][-1][1] = verbinde([akt['inhalt'][-1][2][-1][1], t])
            continue
        if m := re.match(r'Abschnitt (8\.\d) ', t): akt = neu('anhang-14-' + schl(m[1]), 'Anhang 14 Nr. ' + m[1], '', ['Anhänge', 'Anhang 14 · Technische Regel Technische Gebäudeausrüstung – TR TGA']) if teile[-1]['nr'] != 'Anhang 14 Nr. ' + m[1] else akt; an(p(t)); continue
        if t == 'Anhang 14': continue
        treffer = next(((m[1], v) for r, v in ANKER if (m := re.match(r, u)) and z['x'] < 95), None)
        if treffer and not (treffer[0] == 'A 1.2.8/6.1' and not punkt):
            k, n = ('anlage-' if treffer[1] == 'Anlage ' else '') + schl(treffer[0]), treffer[1] + treffer[0]
            if akt['schluessel'] != k: akt = neu(k, n)
            if treffer[0] == 'A 2.2': glied22 = [TEIL['A'], 'A 2 · Brandschutz', 'A 2.2 · Technische Anforderungen hinsichtlich Planung, Bemessung und Ausführung und Technische Anforderungen an Bauteile gemäß § 85a Abs. 2 HBauO']
            if u != n: an(p(u))
            continue
        a = akt['inhalt']; letzter = a[-1][2][-1] if a[-1][2] else None; frei = abstand > 6 and abstand != 99 or alt and re.search(r'[.:;“]$', alt['text']) and alt['bis'] < 505
        if t.startswith('Anlage A 1.2.8/6.1'): vor['bottom'] -= 9; continue
        if t.startswith('A 2.2 Technische') or akt['schluessel'] == 'a-2-2' and t.startswith('und Technische'): continue  # steht schon in der Nummer
        if m := re.fullmatch(r'\d(?:\.\d)?\)?', z['worte'][0]) if z['x'] < 108 and nr not in (23, 24, 25, 26) and (len(z['worte']) == 1 or z['x'] < 100 or akt['schluessel'].startswith('anlage-a-1-2')) and not re.match(r'\d/NA', t) and t != '3/NA' else None:
            if not (a[-1][1] and abstand < 3 and alt and not frei and not re.fullmatch(r'\d', z['worte'][0])): a.append(['a', m[0].rstrip(')'), [p(' '.join(z['worte'][1:]))]]); continue
        if (punkt or z['worte'][0] in ('•', '▪', '\uf0b7', '\uf0a7', 'o', '-', '–')) and len(z['worte']) > 1 and (frei or z['worte'][0] != '-' or abstand < 3):
            ein = z['worte'][0] == 'o'; liste = letzter if letzter and letzter[0] == 'l' else None
            if not liste: an(['l', []]); liste = a[-1][2][-1]
            if ein:
                q = liste[1][-1][1]
                if q[-1][0] != 'l': q.append(['l', []])
                liste = q[-1]
            liste[1].append(['–', [p(' '.join(z['worte'][1:]))]]); continue
        if letzter and letzter[0] == 'l' and not (frei and z['x'] < 95 and abstand > 6) and not re.match(r'(In Verbindung|Bei der Anwendung|Abweichend davon)', t):
            q = letzter[1][-1][1][-1]
            while q[0] == 'l': q = q[1][-1][1][-1]
            q[1] = verbinde([q[1], t]); continue
        if z['fett'] and not akt['titel'] or z['fett'] and re.match(r'Zu DIN|3/NA', t): akt['titel'] = MUSTER[akt['schluessel']]['titel']; continue
        if not letzter or letzter[0] != 'p' or frei or re.fullmatch(r'(Außenluftansaugung|Außen- und Zuluftleitungen|Abluft- und Entrauchungsleitungen|Überströmöffnungen|Abströmöffnungen|Energieversorgung|Notwendige Angaben im Brandschutzkonzept)', alt['text'] if alt else ''): an(p(t))
        else: letzter[1] = verbinde([letzter[1], t])

    def saeubern(k):
        if isinstance(k, list): return [saeubern(x) for x in k]
        return glatt(k) if isinstance(k, str) and len(k) > 3 else k
    NOTEN = {'a-2-1-15-5': [1], 'a-2-2-1': [2, 3, 4, 5], 'a-2-2-2': [6], 'anlage-a-4-2-2': [7], 'anlage-a-4-2-3': [8, 9], 'anhang-14-8-2': [10], 'anhang-14-8-3': [11]}
    if sorted(noten) != list(range(1, 12)) or not set(NOTEN) <= {t['schluessel'] for t in teile}: raise SystemExit('Fußnoten: ' + str(sorted(noten)))
    for t in teile:
        t['inhalt'] = [['a', a[1], saeubern([x for x in a[2] if x[1] not in ('', '-')])] for a in t['inhalt'] if a[2]]; text = json.dumps(t['inhalt'], ensure_ascii=False)
        for n in NOTEN.get(t['schluessel'], ()):
            z = str(n).translate(HOCH)
            if not re.search('(?<![⁰¹²³⁴⁵⁶⁷⁸⁹])' + z + '(?![⁰¹²³⁴⁵⁶⁷⁸⁹])', text + t['titel']): raise SystemExit(f"Fußnote {n} steht nicht in {t['nr']}")
            l = [x for x in noten[n] if x not in ('', '-')]; k = t['inhalt'][-1][2]
            if n != 6: k.append(['f', z + ' ' + glatt(verbinde(l)).removeprefix('- ').replace(' - Hamburg regelt', '; Hamburg regelt')]); continue
            k.append(['f', z + ' ' + l[0]])
            for x in l[1:]:
                if x.startswith('- '): k[-1][0] == 'l' or k.append(['l', []]); k[-1][1].append(['–', [p(x[2:])]])
                elif x.startswith('Außerdem'): k.append(p(x))
                else: q = k[-1][1][-1][1][0]; q[1] = verbinde([q[1], x])
            k[-4:] = saeubern(k[-4:])
    return [t for t in teile if t['inhalt']], {}


gesetz('hh-vvtb', giltAb='2026-01-02', stand='Stand 2. Januar 2026 (Amtl. Anz. 2026 Nr. 1 S. 7)', quelle='Behörde für Stadtentwicklung und Wohnen der Freien und Hansestadt Hamburg (hamburg.de)', lies=vvtb,
    worte={'D er Begriff': 'Der Begriff', 'Schadensfo lge': 'Schadensfolge', 'Bemessungs-situation': 'Bemessungssituation', 'Außenwand-bekleidungen': 'Außenwandbekleidungen', 'PCB-Rcihtlinie': 'PCB-Richtlinie', '(Gar VO)': '(GarVO)', 'g/cm3': 'g/cm³',
        '13978-1:20051 ': '13978-1:2005 ', '+A1:20112 ': '+A1:2011 '})  # die letzten beiden: Fußnotenziffern der MVV TB, deren Noten hier fehlen
