"""Sachsen-Anhalt: Landesrecht, Landtagspapiere und Gesetzblatt sind für Maschinen nicht frei; die Kammern verweisen nur dorthin. Der Wortlaut eines Gesetzes ist
gemeinfrei. Gelesen wird deshalb eine frei angebotene Abschrift (www.weise-software.de: robots.txt erlaubt es, eine Sitemap nennt sie). Sie ist nicht amtlich; das
steht beim Gesetz. Zur Probe wird sie gegen die amtliche Ausgabe von 2019 gehalten: Was sich seither nicht geändert hat, muss Wort für Wort gleich sein."""
import os, re
AMTLICH = dict(heft=heft('st-bauo-2019', 'Landesrecht Sachsen-Anhalt, Gesamtausgabe vom 28.03.2019'), spalten=1, seiten=(1, 61), kopf=40, fuss=15, feste=(71.7, 543.6), versetzt=12, mittig=6, ohne=(r'^- Seite \d+ von \d+ -$',))
# Was die Gesetze von 2020 bis 2026 geändert haben; jeder andere Paragraf muss mit der amtlichen Ausgabe übereinstimmen.
GEAENDERT = set('1 2 6 7 8 14 27 31 32 38 41 46 47 48 49 52 59 60 61 62 63 64 65 66 68 70 71 75 83 84 85 87'.split())


def wort(k):
    """Der Wortlaut ohne Satzzeichen, Marken und Schreibweisen («Abs.», «Absatz»; «m 2», «m²»)."""
    def flach(k):
        for x in k:
            if isinstance(x, str): yield x
            elif x and x[0] == 'l': yield from (z for m, n in x[1] for z in (m, *flach(n)))
            elif x and x[0] == 'a': yield x[1]; yield from flach(x[2])
            elif x and x[0] in ('p', 'f'): yield x[1]
            else: yield from flach([y for y in x if isinstance(y, list)])
    t = ' '.join(flach(k)); t = re.sub(r'© juris GmbH', '', t); t = re.sub(r'(?<=m) ?(?:⟨([23])⟩|([²³]))', lambda m: m[1] or {'²': '2', '³': '3'}[m[2]], t); t = re.sub(r'\bAbs\.', 'Absatz', re.sub(r'\bNr\.', 'Nummer', t))
    return re.sub(r'[^a-zäöüß0-9§]', '', t.lower())


def gegen_amtlich(g, pdf):
    l = dict(AMTLICH); alt, _ = G.lies(os.path.join(pdf, l.pop('heft') + '.pdf'), **l); alt = {t['schluessel']: t for t in alt}
    anders = {t['schluessel'] for t in g.teile if t['schluessel'] in alt and wort([t['titel'], t['inhalt']]) != wort([alt[t['schluessel']]['titel'], alt[t['schluessel']]['inhalt']])}
    if anders - GEAENDERT: raise SystemExit('st-bauo: anders als die amtliche Ausgabe von 2019, ohne dass ein Gesetz es geändert hätte: ' + ', '.join(sorted(anders - GEAENDERT)))
    if set(alt) - {t['schluessel'] for t in g.teile}: raise SystemExit('st-bauo: fehlt: ' + ', '.join(set(alt) - {t['schluessel'] for t in g.teile}))


def berichtige(g, pdf):
    """Fußnoten der Abschrift, die unter einem anderen Paragrafen stehen, und ihre Schreibfehler."""
    for par, absatz, anfang in (('2', '1', '⟨1⟩Ab dem 20. Januar 2027 wird folgender Satz'), ('67', '3', '⟨3⟩Ab dem 20. Januar 2027 wird die')):
        a = next(a for a in g.teil(par)['inhalt'] if a[1] == absatz); n = len(a[2]); a[2][:] = [x for x in a[2] if not (x[0] == 'p' and x[1].startswith(anfang))]
        if len(a[2]) != n - 1: raise SystemExit(f'§ {par}: Fußnote nicht gefunden')
    satz = ' Abweichend von Satz 1 sind auf die dort genannten Windenergieanlagen die §§ 6, 56 bis 63, 66 bis 74, 76, 78, 81 und 83 entsprechend anzuwenden.'
    g.ersetze('1/2', satz.strip() + ' ¹ ²', ''); next(a for a in g.teil('1')['inhalt'] if a[1] == '2')[2].append(['p', satz.strip()])
    k = g.teil('24')['inhalt'][0][2]; p = next(x for x in k if x[0] == 'l')[1][-1][1][0]; vor, nach = p[1].split(' und § 25 Abs. 1 anerkennen, wenn ')  # Der Satz nach der Aufzählung hängt am letzten Punkt.
    p[1] = vor + ' und § 25 Abs. 1'; k.append(['p', 'anerkennen, wenn ' + nach])
    g.ersetze('28/1', 'Brandausbreiturig', 'Brandausbreitung'); g.ersetze('29/3', 'hochfeuer-hemmend', 'hochfeuerhemmend'); g.ersetze('49/2a', 'Altenbegegnungsstätten.', 'Altenbegegnungsstätten,')
    g.ersetze('65/3', '2006/42/EG³', '2006/42/EG'); g.ersetze('65/3', 'nach § 84 Abs. 1 Nr. 3 und,', 'nach § 84 Abs. 1 Nr. 3 und')
    g.ersetze('66/2', 'Abweichungen nach Absatz l,', 'Abweichungen nach Absatz 1,'); g.ersetze('66/2', 'einer Genehmigung nicht bedürfen, die einer Genehmigung nicht bedürfen,', 'einer Genehmigung nicht bedürfen,')
    g.ersetze('83/1', 'mit dem U-Zeichen', 'mit dem Ü-Zeichen'); t = g.teil('86a'); t['titel'] = t['titel'].replace('an bestehenden Gebäude', 'an bestehenden Gebäuden')
    t = g.teil('anlage'); k = t['inhalt'][0][2]
    if k[1] != ['p', 'Leitlinien zu Ausbildungsinhalten']: raise SystemExit('Anlage: ' + str(k[:2]))
    t['titel'] = k[1][1] + ' ' + k[0][1]; del k[:2]
    gegen_amtlich(g, pdf)


def ab_2027(g):
    """Die Abschrift nennt es in ihren Fußnoten: Aus der Maschinenrichtlinie wird die Maschinenverordnung der EU."""
    a = next(a for a in g.teil('1')['inhalt'] if a[1] == '2')[2]; p = a[1][1][-1]
    if p[0] != '9.': raise SystemExit('§ 1 Abs. 2: ' + p[0])
    p[1][0][1] = ('Windenergieanlagen und Teile von Windenergieanlagen, für die die Konformität mit den Anforderungen der Verordnung (EU) 2023/1230 des Europäischen Parlaments und des Rates vom 14. Juni 2023 über Maschinen und zur '
                  'Aufhebung der Richtlinie 2006/42/EG des Europäischen Parlaments und des Rates und der Richtlinie 73/361/EWG des Rates (ABl. L 165 vom 29.6.2023, S. 1; L 169 vom 4.7.2023, S. 35; L, 2025/90297, 1.4.2025), geändert '
                  'durch Verordnung (EU) 2024/2748 (ABl. L, 2024/2748, 8.11.2024; 2025/90332, 22.4.2025), durch eine EU-Konformitätserklärung und ein CE-Zeichen nachgewiesen ist.')
    g.ersetze('1/2', 'Abweichend von Satz 1 sind auf', 'Abweichend von Satz 1 Nr. 9 sind auf'); g.ersetze('65/3', 'Richtlinie 2006/42/EG', 'Verordnung (EU) 2023/1230')


gesetz('st-bauo', lesung=1, giltAb='2026-08-01', stand='in der Fassung vom 10. September 2013 (GVBl. LSA S. 440), zuletzt geändert durch Gesetz vom 17. Juni 2026 (GVBl. LSA S. 316)', quelle='nicht amtliche Abschrift (weise-software.de), geprüft an der amtlichen Ausgabe von 2019',
       stamm=dict(heft=heft('weise-lsa1', 'https://www.weise-software.de/lbo/lsa1.pdf'), spalten=1, seiten=(2, 59), kopf=60, fuss=50, fett=True, feste=(85.1, 539)), stamm_hand=berichtige, kuenftig_hand={'2027-01-20': ab_2027},
       verkuendet={'2027-01-20': dict(vom='', fundstelle='GVBl. LSA 2026', titel='Beschlossene Änderung der §§ 1 und 65')})

heft('st-nachbar-broschuere', 'https://gemeinde-nordharz.de/wp-content/uploads/2021/04/Nachbarrecht.pdf')  # Broschüre des Ministeriums für Justiz, 18. Auflage, September 2020
gesetz('st-nbg', lesung=1, giltAb='', stand='vom 13. November 1997 (GVBl. LSA S. 958), zuletzt geändert durch Artikel 6 des Gesetzes vom 18. Mai 2010 (GVBl. LSA S. 340)', quelle='Ministerium der Justiz des Landes Sachsen-Anhalt, Broschüre «Einigung am Gartenzaun», 18. Auflage, September 2020',
    stamm=dict(heft='st-nachbar-broschuere', seiten=(25, 34), kopf=30, fuss=30, je_seite=lambda nr: (209, 44, 218, 157), gelesen={r'\s*[\ufffd\uf000-\uf8ff]\s*': ''}, ohne=(r'^\d{2}$',)), stamm_hand=anfang, aenderungen=[],
    worte={'leist en;': 'leisten;', 'Gelände oberfläche': 'Geländeoberfläche', 'Ausüb ung': 'Ausübung', 'Lüftungslei tun gen': 'Lüftungsleitungen', 'Leist ung': 'Leistung', 'ersatzleist ung': 'ersatzleistung', 'mind estens': 'mindestens', 'der Ein wirkenden': 'der Einwirkenden', 'Grunds tücken': 'Grundstücken',
        'unmit telbare': 'unmittelbare', 'entgeg enstehen': 'entgegenstehen', 'bisherig en': 'bisherigen', 'der Nachbar in,': 'der Nachbarin,', 'Abdekkungen': 'Abdeckungen', 'unmittelbare Besitzern genügt': 'unmittelbare Besitzerin genügt'})
