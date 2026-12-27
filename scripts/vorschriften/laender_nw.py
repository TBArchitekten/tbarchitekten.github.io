"""Nordrhein-Westfalen: die Gesetze kommen jede Nacht aus recht.nrw.de; hier steht nur, was es dort als Datei gibt. Das Haus antwortet nur dem Server des Office,
der die Datei weiterreicht ({amtlich: …}, siehe docs/technik/VORSCHRIFTEN.md)."""
import re
heft('nw-vvtb', 'https://recht.nrw.de/system/files/2025-11/mbl2025-168-1anlage.pdf')
heft('nw-vvtb-erlass', 'https://recht.nrw.de/system/files/pdf/state-law-ministerial-gazette/2026/01/16/243bc4/2025-11-21-verwaltungsvorschrift-technische-baubes.pdf')
HOCH = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
ZEILE = re.compile(r'[Zz]u Abschnitt [\d.]+(?: Satz \d+)?|Energieversorgung')


def vvtb(pdf):
    """Der Runderlass hat fünf Nummern; seine Anlage nennt auf 25 Seiten, was in Nordrhein-Westfalen von der MVV TB abweicht. Jede Nummer und jede Anlage zu ihr wird ein Teil;
    Tabellen haben Linien, Absätze trennt der Abstand."""
    import pdfplumber
    from aus_pdf import verbinde
    p = lambda x: ['p', x]; z1 = lambda x, n=1: [x, n, 1]; teile = []
    ANL = 'Anlage · Landesrechtliche Verweise und Anpassungen gegenüber der Muster-Verwaltungsvorschrift Technische Baubestimmungen'
    A = 'Teil A · Technische Baubestimmungen, die bei der Erfüllung der Grundanforderungen an Bauwerke zu beachten sind'
    KAPITEL = {'A 1': 'Mechanische Festigkeit und Standsicherheit', 'A 2': 'Brandschutz', 'A 3': 'Hygiene, Gesundheit und Umweltschutz', 'A 4': 'Sicherheit und Barrierefreiheit bei der Nutzung', 'A 5': 'Schallschutz', 'A 6': 'Wärmeschutz'}
    kap = lambda nr: [ANL, A, (k := 'A ' + nr[2]) + ' · ' + KAPITEL[k]]
    schl = lambda nr: re.sub(r'[ ./]+', '-', nr.lower()).strip('-')

    def neu(k, nr, titel, glied): teile.append({'schluessel': k, 'nr': nr, 'titel': titel, 'gliederung': glied, 'inhalt': [['a', '', []]]}); return teile[-1]

    def woerter(s, bis=9999):
        w = [x for x in s.extract_words(extra_attrs=['fontname', 'size'], x_tolerance=1.5) if x['bottom'] < bis]; g = [x for x in w if x['size'] >= 7.9]
        for k in (x for x in w if x['size'] < 7.9):
            vor = [x for x in g if 0 <= x['bottom'] - k['bottom'] <= 8 and abs(k['x0'] - x['x1']) <= 3]; nach = [x for x in g if 0 <= x['bottom'] - k['bottom'] <= 8 and 0 <= x['x0'] - k['x1'] <= 8]
            if vor: vor[0]['text'] += k['text'].translate(HOCH)
            elif nach: nach[0]['text'] = k['text'].translate(HOCH) + ' ' + nach[0]['text']; nach[0]['x0'] = k['x0']
            else: raise SystemExit('Fußnotenziffer ohne Wort: ' + k['text'])
        return g

    def zeilen(w):
        r = []
        for x in sorted(w, key=lambda x: (round(x['bottom']), x['x0'])):
            if r and abs(r[-1][0]['bottom'] - x['bottom']) < 3: r[-1].append(x)
            else: r.append([x])
        for l in r: l.sort(key=lambda x: x['x0'])
        return [{'top': l[0]['top'], 'bottom': l[0]['bottom'], 'x': l[0]['x0'], 'x2': l[1]['x0'] if len(l) > 1 else 0, 'fett': all('F2' in x['fontname'] for x in l), 'worte': [x['text'] for x in l], 'text': ' '.join(x['text'] for x in l)} for l in r]

    def zelle(w, b):
        l = [z['text'] for z in zeilen([x for x in w if b[0] - 1 <= (x['x0'] + x['x1']) / 2 <= b[2] + 1 and b[1] - 1 <= (x['top'] + x['bottom']) / 2 <= b[3] + 1])]; stuecke = [[]]
        for i, t in enumerate(l):
            if i and (l[i - 1] in ('Nicht besetzt', 'Hinweis:') or t == 'Hinweis:'): stuecke.append([])
            stuecke[-1].append(t)
        return '\n'.join(verbinde(x) for x in stuecke if x)

    # Der Runderlass
    akt = neu('eingang', 'Eingang', '', []); alt = None
    with pdfplumber.open(f'{pdf}/nw-vvtb-erlass.pdf') as d:
        for z in (z for s in d.pages for z in zeilen(woerter(s, 770))):
            t = z['text']
            if t == 'Anlagen': break
            if alt is None: alt = z if t.startswith('Auf Grund des § 88') else None; akt['inhalt'][-1][2] += [p(t)] if alt else []; continue
            if re.fullmatch('[1-5]', t): akt = neu(t, 'Nr. ' + t, '', []); alt = {'bottom': 0}; continue
            e = akt['inhalt'][-1][2]
            if not e or z['top'] - alt['bottom'] > 8: e.append(p(t))
            else: e[-1][1] = verbinde([e[-1][1], t])
            alt = z
    if [x['schluessel'] for x in teile] != ['eingang', '1', '2', '3', '4', '5']: raise SystemExit('Nummern des Runderlasses: ' + str([x['schluessel'] for x in teile]))
    folge = []
    with pdfplumber.open(f'{pdf}/nw-vvtb.pdf') as d:
        for nr, s in enumerate(d.pages, 1):
            if nr == 1: continue
            w = [x for x in woerter(s) if (62 if nr > 3 else 40) < x['bottom'] < 815 and not (x['size'] > 11.5 and nr > 3)]; tab = s.find_tables()
            for t in tab: folge.append((nr, t.bbox[1], 't', [[None if c is None else zelle(w, c) for c in r.cells] for r in t.rows]))
            frei = [x for x in w if not any(t.bbox[1] - 1 <= (x['top'] + x['bottom']) / 2 <= t.bbox[3] + 1 for t in tab)]
            folge += [(nr, z['top'], 'z', z) for z in zeilen(frei)]
    folge.sort(key=lambda x: x[:2])

    def reihe(r):  # leere Verbundzellen: Die Zelle davor reicht über sie hinweg
        q = []
        for c in r:
            if c is None and q: q[-1][1] += 1
            elif c is not None: q.append(z1(c))
        return q
    akt = None; vor = None; glied = []
    an = lambda x: akt['inhalt'][-1][2].append(x)
    letzter = lambda: akt['inhalt'][-1][2][-1] if akt['inhalt'][-1][2] else None
    for nr, _, art, z in folge:
        if art == 't':
            kopf = []; rest = z
            if z[0][0] == 'Lfd. Nr.': kopf = [z[0]] + ([z[1]] if z[1][0] == '1' else []); rest = z[len(kopf):]
            for r in rest:
                t = r[0] or ''
                if m := re.match(r'(?:Abschnitt )?(A 2\.1(?:\.\d+)?) (.*)', t) if r[1] is None else None:
                    if '.' in m[1][5:] or m[1] == 'A 2.1': akt = neu(schl(m[1]), 'Nr. ' + m[1], m[2], kap('A 2') + ['A 2.1 · Allgemeine Anforderungen an bauliche Anlagen aus Gründen des Brandschutzes'][: m[1] != 'A 2.1']); vor = None; continue
                if m := re.fullmatch(r'(A 2\.2\.[12]) (.*)', (t + ' ' + (r[1] or '')).strip()): akt = neu(schl(m[1]), 'Nr. ' + m[1], m[2], kap('A 2') + [glied[0]]); an(['t', [reihe(q) for q in kopf], []]); vor = None; continue
                if not t and letzter() and letzter()[0] == 't' and letzter()[2] and kopf and not r[1] and not r[3]: letzter()[2][-1][2][0] = verbinde([letzter()[2][-1][2][0], r[2]]); continue  # die Zelle läuft auf der nächsten Seite weiter
                tafel = next((x for x in reversed(akt['inhalt'][-1][2]) if x[0] != 'f'), None)
                if not tafel or tafel[0] != 't': tafel = ['t', [reihe(q) for q in kopf], []]; an(tafel)
                tafel[2].append(reihe(r))
            vor = None; continue
        t = z['text']; abstand = z['top'] - vor['bottom'] if vor and vor['seite'] == nr else 99; z['seite'] = nr; alt, vor = vor, z
        # Überschriften
        if z['fett']:
            if m := re.match(r'(Landesrechtliche Bezüge und Verweise)$', t): akt = neu('anlage', 'Anlage', t, [ANL]); continue
            if nr in (2, 3) and not akt or nr == 3: continue
            if m := re.match(r'(A [1-6]) (\D.*)', t): akt = neu(schl(m[1]), 'Nr. ' + m[1], m[2], [ANL, A]); continue
            if m := re.match(r'(A [34]\.[12]|A 2\.2) (.*)', t):
                if m[1] == 'A 2.2': glied = [m[1] + ' · ' + m[2]]; akt = None; continue
                akt = neu(schl(m[1]), 'Nr. ' + m[1], m[2], kap(m[1])); continue
            if m := re.match(r'D 2\.1 (.*)', t): akt = neu('d-2-1', 'Nr. D 2.1', m[1], [ANL, 'Teil D · Bauprodukte, die keines Verwendbarkeitsnachweises bedürfen']); continue
            if m := re.match(r'Anlage (A )?(\d[\d./]*\d)$', t): akt = neu('anlage-' + schl('A ' + m[2]), 'Anlage A ' + m[2], '', kap('A ' + m[2]) + ['Anlagen']); continue
            if re.fullmatch(r'Anlage A \d', t): continue
            if t == 'Zu allen Anhängen': akt = neu('anhaenge', 'Zu allen Anhängen', '', [ANL, 'Anhänge']); continue
            if m := re.match(r'Zu Anhang 14 „(.*)“', t): akt = neu('anhang-14', 'Zu Anhang 14', m[1], [ANL, 'Anhänge']); continue
            if glied and akt is None: glied[0] += ' ' + t; continue
            if akt and not akt['inhalt'][-1][2]: akt['titel'] = verbinde([akt['titel'], t]) if akt['titel'] else t; continue
        if akt is None or nr == 3: continue
        if re.fullmatch(r'_+', t) or nr == 4 and (t.startswith('A Technische Baubestimmungen') or t == 'beachten sind'): continue
        a = akt['inhalt']; neuer = abstand > 6 and abstand != 99
        if akt['schluessel'] == 'anlage' and t.startswith('Die MVV TB Ausgabe'): a.append(['a', '', [p(t)]]); continue
        if t.startswith('Nach der lfd. Nr. A 1.2.9.1'): akt = next(x for x in teile if x['schluessel'] == 'a-1'); an(p(t)); continue
        # Nummern und Buchstaben am Rand
        if m := re.fullmatch(r'\d{1,2}(\.\d)?', z['worte'][0]) if z['x'] < 72 and (z['x2'] > 97 or t.startswith('2.3 Bei Anordnung')) else None: a.append(['a', m[0], [p(' '.join(z['worte'][1:]))]]); vor['bottom'] -= 9 * bool(ZEILE.fullmatch(a[-1][2][0][1])); continue
        if re.match(r'5\.3\.3: ', t) or ZEILE.fullmatch(t): an(p(t)); vor['bottom'] -= 9; continue  # eine Zeile für sich
        if (m := re.fullmatch(r'[a-f]\)|[■•\uf06e\uf0b7\uf0a7]', z['worte'][0])) and z['x2']:
            zeichen = z['worte'][0] if ')' in z['worte'][0] else '–'
            if not letzter() or letzter()[0] != 'l': an(['l', []])
            letzter()[1].append([zeichen, [p(' '.join(z['worte'][1:]))]]); continue
        if m := re.match(r'([¹²]) (.*)', t): an(['f', t]); continue
        if akt['schluessel'].startswith('anlage-') and len(a) == 1 and not a[0][2] and (t.startswith(('Zur ', 'Zu ')) and not akt['titel'] or akt['titel'] and not neuer): akt['titel'] = verbinde([akt['titel'], t]); continue
        e = letzter()
        if e and e[0] == 'f' and not neuer: e[1] = verbinde([e[1], t]); continue
        if e and e[0] == 'l' and not neuer: e[1][-1][1][-1][1] = verbinde([e[1][-1][1][-1][1], t]); continue
        if not e or e[0] != 'p' or neuer or abstand == 99 and re.search(r'[.:]$', alt['text'] if alt else '.'): an(p(t))
        else: e[1] = verbinde([e[1], t])
    # Die Fußnoten einer Tabelle, die hier in mehrere Teile zerfällt, stehen unter jedem, der sie nennt
    f21 = ['f', '¹ Diese Vorschrift beziehungsweise diese Vorschriften der Landesbauordnung 2018 sind inhaltlich nicht identisch mit der beziehungsweise den Vorschriften der Musterbauordnung.']
    sb = next(x for x in teile if x['schluessel'] == 'a-2-2-2'); f22 = {a[1]: a for a in sb['inhalt'] if a[1] in ('1', '2')}; sb['inhalt'] = [a for a in sb['inhalt'] if a[1] not in f22]
    if sorted(f22) != ['1', '2']: raise SystemExit('Fußnoten zu A 2.2')
    sb['titel'], _, satz = sb['titel'].partition(' § 88 '); sb['inhalt'][0][2].insert(0, p('§ 88 ' + satz))
    for t in teile:
        a = t['inhalt'][-1][2]; text = str(a); a21 = t['schluessel'].startswith('a-2-1'); a[:] = [x for x in a if x[0] != 'f']
        if a21 and '¹' in text: a.append(f21)
        elif t['schluessel'].startswith('a-2-2'): a += [['f', '¹²'[int(k) - 1] + ' ' + f22[k][2][0][1]] for k in ('1', '2') if '¹²'[int(k) - 1] in text]
    for t in teile:
        t['inhalt'] = [x for x in t['inhalt'] if x[2]]
        for a in t['inhalt']:
            for x in a[2]:
                if x[0] == 'p': x[1] = x[1].replace('( ', '(')
                if x[0] == 't': x[2] = [[[c[0].replace('PCBbel', 'PCB-bel')] + c[1:] for c in r] for r in x[2]]
    return [t for t in teile if t['inhalt']], {}


gesetz('nw-vvtb', lesung=2, giltAb='2025-11-21', stand='vom 15. Juni 2021 (MBl. NRW. S. 444), zuletzt geändert durch Runderlass vom 20. November 2025 (MB.NRW 2025 Nr. 168)', quelle='Ministerium für Heimat, Kommunales, Bau und Digitalisierung des Landes Nordrhein-Westfalen (recht.nrw.de)', lies=vvtb, worte={'F euerungsverordnung': 'Feuerungsverordnung', 'Pflege-und': 'Pflege- und'})
