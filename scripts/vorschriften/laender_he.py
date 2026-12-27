"""Hessen: Gesetz- und Verordnungsblatt für das Land Hessen (Hessischer Landtag, starweb.hessen.de), Broschüre «Nachbarrecht» des Ministeriums der Justiz.
Die Richtlinien zu Beherbergung, Verkauf, Versammlung, Schulen und Hochhäusern stehen in der H-VV TB: aus_pdf.py."""
S = 'https://starweb.hessen.de/cache/GVBL/'
for j, nr in ((2012, 4), (2014, 18), (2016, 23), (2022, 43), (2024, 18), (2024, 52), (2025, 57), (2025, 90), (2025, 110), (2026, 105)): heft(f'he-gvbl-{j}-{nr:03d}', f'{S}{j}/{nr:05d}.pdf')
heft('he-nachbar-broschuere', 'https://justizministerium.hessen.de/')
Q = 'Gesetz- und Verordnungsblatt für das Land Hessen (Hessischer Landtag)'
# Das Heft von 2012 trennt auf manchen Seiten Wörter mitten in der Zeile: «Umf angs».
GERISSEN = '''Ang|elegenheiten Arbeitsg|emeinschaft Arbeitsgemeins|chaft Auskunftsp|flichtigen Be|hinderung Be|treiberinnen Betrei|berin Betreibe|rin Betreuerbeir|at Bewohnerinn|en Bu|ches Buß|geldvorschrift Ein|richtung Einr|ichtung Einrich|tung
    Ent|gegennahme Füh|rungszeugnis Fünft|en Ge|setz Ges|chäftsführer Gieß|en Grund|stücke Instandset|zung Investitionskos|ten Le|ben Lebensf|ührung Leistun|gen Men|schen Mit|arbeiter Mitar|beiterinnen Mäng|eln Pfleg|ebedürftige Pflegebe|dürftigen
    Pflegeeinricht|ungen Pflegekass|en Qualitätssiche|rungsmaßnahmen Rechtsver|ordnung Rechtsver|ordnungen Rechtsverordnun|gen Si|cherung Therap|ie Umf|angs Unang|emessenheit Verb|ot Verhind|erung Vert|rag Vorlieg|en Wohnge|meinschaften an|erkannten
    angemess|ene arb|eiten aus|zuhändigen ber|eits dahin|gehend ei|ner einzuricht|ende ents|prechende entspre|chen erfor|derlich erforder|lichen fahr|lässig ge|setzbuch geg|en ges|etzten geschloss|en gestal|ten gew|ährt gewährleist|et ministeri|ums seelis|chen
    ungehind|ertem unterstüt|zen ver|pflichtet verspre|chen vertretungsb|erechtigten wirt|schaftliche zuwiderhan|delt Übermittl|ung Überprüf|ung'''.split()
HEIL = {r'\b' + x.replace('|', ' ') + r'\b': x.replace('|', '') for x in GERISSEN}
E2 = dict(kopf=60, fuss=50, klein=8, kurz=True); E1 = dict(spalten=1, kopf=50, fuss=60, klein=9, kurz=True)

def fahrgassen(g, pdf):
    """§ 5 Abs. 2: Die Tabelle steht ohne Linien da."""
    k = g.teil('5')['inhalt'][1][2]; kopf = 'Anordnung der Stellplätze Erforderliche Fahrgassenbreite bei einer Stellplatzbreite von zur Fahrgasse 2,30 m 2,40 m 2,50 m 90° 6,50 m 6,00 m 5,50 m bis 45° 3,50 m 3,25 m 3,00 m '
    if len(k) != 2 or not k[1][1].startswith(kopf): raise SystemExit('§ 5 Abs. 2: ' + str(k)[:300])
    e = lambda *l: [[x, 1, 1] for x in l]
    k[1:] = [['t', [[['Anordnung der Stellplätze zur Fahrgasse', 1, 2], ['Erforderliche Fahrgassenbreite bei einer Stellplatzbreite von', 3, 1]], e('2,30 m', '2,40 m', '2,50 m')], [e('90°', '6,50 m', '6,00 m', '5,50 m'), e('bis 45°', '3,50 m', '3,25 m', '3,00 m')]], ['p', k[1][1][len(kopf):]]]


gesetz('he-gav', giltAb='2025-12-06', stand='vom 13. Mai 2024 (GVBl. 2024 Nr. 18), geändert durch Artikel 2 der Verordnung vom 1. Dezember 2025 (GVBl. 2025 Nr. 90)', quelle=Q,
    stamm=dict(heft='he-gvbl-2024-018', spalten=1, kopf=50, fuss=60, ab=r'^§ 27 Inkrafttreten, Außer', bis=r'^Wiesbaden, den'), stamm_hand=fahrgassen,
    aenderungen=[dict(titel='01.12.2025 Artikel 2', heft='he-gvbl-2025-090', seiten=(3, 4), ab=r'^Änderung der Garagenverordnung$', bis=r'^Artikel 3$', **E1)])

def wie_zitiert(g):
    """Das Änderungsgesetz nennt vier Stellen nicht ganz so, wie sie im Gesetz stehen: Sie werden erst so geschrieben, wie es sie zitiert, und dann ersetzt."""
    g.ersetze('3/1', 'Einrichtung nach § 2 Abs. 1 Nr. 1 oder 2', 'Einrichtung nach § 2 Abs. 1 Nr. 1 oder Nr. 2', pfad='4'); g.ersetze('22/1', 'Einrichtung nach § 2 Abs. 1 Nr. 1 oder 2', 'Einrichtung nach § 2 Abs. 1 Nr. 1 oder Nr. 2')
    g.ersetze('6/3', 'der vollstationären Einrichtung', 'der vollstationäre Einrichtung'); g.ersetze('16/8', 'Einrichtung im Sinne von § 2 Abs. 1', 'Einrichtung nach § 2 Abs. 1')


gesetz('he-hgbp', lesung=1, giltAb='2026-12-15', stand='vom 7. März 2012 (GVBl. S. 34), zuletzt geändert durch Artikel 1 des Gesetzes vom 14. Dezember 2026 (GVBl. 2026 Nr. 105)', quelle=Q,
    stamm=dict(heft='he-gvbl-2012-004', seiten=(2, 14), ab=r'^§ 29 Inkrafttreten, Außer', bis=r'^Artikel 2(?!\d)', kopf=60, fuss=50, gelesen=HEIL),
    aenderungen=[
        dict(titel='15.10.2014 Artikel 4', heft='he-gvbl-2014-018', seiten=(15, 15), ab=r'^Änderung des Hessischen Gesetzes$', bis=r'^Artikel 5$', **E2),
        dict(titel='19.12.2016 Artikel 1', heft='he-gvbl-2016-023', seiten=(6, 12), ab=r'^Artikel 1$', bis=r'^Artikel 2$', **E2),
        dict(titel='19.12.2016 Artikel 2', heft='he-gvbl-2016-023', seiten=(6, 12), ab=r'^Artikel 2$', bis=r'^Artikel 3$', davor=wie_zitiert, gelesen={r'(?<=[a-zäöüß]) -$': '-'}, **E2),
        dict(titel='09.12.2022 (S. 761)', heft='he-gvbl-2022-043', seiten=(15, 15), ab=r'^Artikel 2', bis=r'^Artikel 3', **E2),
        dict(titel='09.12.2022 (S. 764)', heft='he-gvbl-2022-043', seiten=(17, 19), ab=r'^Artikel 3', bis=r'^Artikel 4', **E2),
        dict(titel='17.09.2024 Artikel 2', heft='he-gvbl-2024-052', seiten=(1, 1), ab=r'^Änderung des Hessischen Gesetzes über Betreuungs', bis=r'^Artikel 3', **E1),
        dict(titel='16.09.2025 Artikel 6', heft='he-gvbl-2025-057', seiten=(2, 3), ab=r'^über Betreuungs- und Pflegeleistungen$', bis=r'^Artikel 7', **E1),
        dict(titel='16.12.2025 Artikel 3', heft='he-gvbl-2025-110', seiten=(6, 7), ab=r'^Änderung des Hessischen Gesetzes über Betreuungs', bis=r'^Artikel 4', **E1),
        dict(titel='14.12.2026 Artikel 1', heft='he-gvbl-2026-105', seiten=(1, 1), ab=r'^Artikel 1', bis=r'^Artikel 2', gelesen={r'(BGB|GVB)I\.?': r'\1l.', r'(?<=[\w).])"': '“'}, **E1)],
    worte={'Rückz ahlungspflicht': 'Rückzahlungspflicht', 'verwal ten': 'verwalten', 'Person en sind': 'Personen sind', 'Pflege zustand': 'Pflegezustand', 'ins besondere': 'insbesondere', 'Leistung en versprechen': 'Leistungen versprechen', 'Maß nahmen': 'Maßnahmen', 'zuständig en Ministerin': 'zuständigen Ministerin', 'Betrei berin': 'Betreiberin', 'Ein richtungsplatzes': 'Einrichtungsplatzes', 'Ein - richtung': 'Einrichtung', 'Arznei - mitteln': 'Arzneimitteln', 'Verständi gung': 'Verständigung', 'Dokumenta tion': 'Dokumentation', 'Zusam - menarbeit': 'Zusammenarbeit'})

gesetz('he-nachbrg', giltAb='2022-10-01', absetzen=[('10a', 'Die Duldungspflicht nach Satz 1 erstreckt')], stand='vom 24. September 1962 (GVBl. I S. 417), zuletzt geändert durch Artikel 2 des Gesetzes vom 22. September 2022 (GVBl. S. 460)', quelle='Hessisches Ministerium der Justiz, Broschüre «Nachbarrecht», Januar 2023',
    stamm=dict(heft='he-nachbar-broschuere', seiten=(15, 21), buchseiten=True, kopf=40, fuss=20, fett=True, je_seite=lambda nr: (209.76, 44, 214, 160) if nr == int(nr) else (209.76, 50, 220, 160)),
    worte={'Be treten': 'Betreten', 'ge ringeren': 'geringeren', 'bee inträchtigt': 'beeinträchtigt'})
