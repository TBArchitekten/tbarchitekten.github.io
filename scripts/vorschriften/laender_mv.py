"""Mecklenburg-Vorpommern: Das Landesrecht ist für Maschinen nicht frei. Der Landtag führt das Gesetz- und Verordnungsblatt in seiner Parlamentsdokumentation
(www.dokumentation.landtag-mv.de, robots.txt erlaubt es); ältere Hefte sind eingescannt."""
D = 'https://www.dokumentation.landtag-mv.de/parldok/dokument/'
Q = 'Gesetz- und Verordnungsblatt für Mecklenburg-Vorpommern (dokumentation.landtag-mv.de)'
heft('mv-2025-026', D + '69366')
heft('mv-2013-006-garvo', 'https://land-mv.de/sites/default/files/documents/BO_GaragenVO.pdf')  # Sonderdruck des Ministeriums aus dem GVOBl.


def verschoben(c):
    """Der Sonderdruck hat eine Schrift ohne Zeichentabelle: Jede Nummer ist der Buchstabe elf Stellen weiter, die Umlaute sind abgelesen."""
    import re
    m = re.fullmatch(r'\(cid:(\d+)\)', c['text'])
    return {16: '³', 121: 'Ö', 122: 'Ü', 126: 'ä', 142: 'ö', 147: 'ü', 152: '§', 155: 'ß'}.get(int(m[1])) or chr(int(m[1]) + 11) if m else c['text']


def fahrgassen(g, pdf):
    """§ 5 Abs. 2: Die Tabelle steht ohne Linien da."""
    k = g.teil('5')['inhalt'][1][2]; w = 'Anordnung Erforderliche Fahrgassenbreite in Metern der Einstell- bei einer Einstellplatzbreite von plätze zur Fahrgasse 2,30 Meter 2,40 Meter 2,50 Meter bis 90 Grad 6,50 6,00 5,50 bis 45 Grad 3,50 3,25 3,00'
    if len(k) != 2 or not k[1][1].startswith(w + ' Vor '): raise SystemExit('§ 5 Abs. 2: ' + str(k)[:600])
    e = lambda *l: [[x, 1, 1] for x in l]
    k[1:] = [['t', [[['Anordnung der Einstellplätze zur Fahrgasse', 1, 2], ['Erforderliche Fahrgassenbreite in Metern bei einer Einstellplatzbreite von', 3, 1]], e('2,30 Meter', '2,40 Meter', '2,50 Meter')], [e('bis 90 Grad', '6,50', '6,00', '5,50'), e('bis 45 Grad', '3,50', '3,25', '3,00')]], ['p', k[1][1][len(w) + 1:]]]


gesetz('mv-garvo', rand_weg=r'^\(cid:', giltAb='', stand='vom 8. März 2013 (GVOBl. M-V S. 253)', quelle='Land Mecklenburg-Vorpommern (land-mv.de), Sonderdruck aus dem Gesetz- und Verordnungsblatt',
    stamm=dict(heft='mv-2013-006-garvo', ab=r'^Inhaltsübersicht$', bis=r'^Schwerin, den 8\. März 2013', zeichen=verschoben, ohne=(r'^_{3,}$',)), stamm_hand=fahrgassen, aenderungen=[], worte={'Qua - dratmeter': 'Quadratmeter', 'be - treibt': 'betreibt'})

gesetz('mv-wotg', lesung=1, giltAb='2026-01-01', stand='vom 16. Dezember 2025 (GVOBl. M-V S. 792)', quelle=Q,
    rand_weg=r'^HebtVOvom', stamm=dict(heft='mv-2025-026', seiten=(64, 72), kopf=80, fuss=30, schnitt={64: 530}, ab=r'^§ 25 Übergangsfristen$', bis=r'^Artikel 2$', gelesen={r'^§(?=\d)': '§ '}), aenderungen=[])
