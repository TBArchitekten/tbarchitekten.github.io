"""Denkmalschutzgesetze: Grundlage ist die Sammlung «Denkmalschutzgesetze» (Fassungen vom April 2023, tobunken.repo.nii.ac.jp), danach jede spätere Änderung
aus dem Gesetzblatt des Landes. Rheinland-Pfalz gibt die geltende Fassung selbst heraus; Hessen hat sein Gesetz 2016 neu gefasst, dort beginnt es im Gesetzblatt."""
import aus_ausgabe as A
T = dict(heft='dschg-tokio', spalten=1, kopf=55, fuss=42, feste=((43, 363), (57, 377)), fett=True, mittig=8)
heft('dschg-tokio', 'https://tobunken.repo.nii.ac.jp/record/9278')
heft('be-2024-40', 'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2024/ausgabe-nr-40-vom-21122024-s-613-632.pdf')
heft('be-2026-25', 'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2026/ausgabe-nr-25-vom-2272026-s-685-724.pdf')
heft('mv-2025-026-69366', 'https://www.dokumentation.landtag-mv.de/parldok/dokument/69366'); heft('rp-dschg-2025', 'https://gdke.rlp.de/fileadmin/gdke/Wer_wir_sind/Landesdenkmalpflege/Denkmalschutzgesetz__DSchG_.pdf')
for n in ('2016-018', '2026-039', '2026-077'): heft('he-' + n, f"https://starweb.hessen.de/cache/GVBL/{n[:4]}/00{n[5:]}.pdf")

def aufgaben_be(g):
    """Nummer 1 a und b (GVBl. 2024 S. 616): Neu sind 12 und 13; «die bisherige Nummer 13 wird Nummer 14». Der Reihe nach ausgeführt, ginge die bisherige verloren."""
    l = next(x[1] for a in g.teil('5')['inhalt'] if a[1] == '2' for x in a[2] if x[0] == 'l'); alt = l[-1]; assert alt[0] == '13.' and alt[1][0][1].startswith('Entscheidung über die Zustimmung nach § 6'), alt
    l[-2][1] = [['p', 'Wahrnehmung von Ordnungsaufgaben nach diesem Gesetz, soweit es sich um Aufgaben von hauptstädtischer Bedeutung handelt,']]
    l.insert(-1, ['13.', [['p', 'Stellungnahmen zu bauaufsichtlichen Verfahren einschließlich der Widerspruchsverfahren, soweit nach der Bauordnung für Berlin die für den Denkmalschutz zuständige Senatsverwaltung zu beteiligen ist,']]]); alt[0] = '14.'


gesetz('be-dschg', lesung=1, giltAb='2026-07-23', stand='vom 24. April 1995 (GVBl. S. 274), zuletzt geändert am 9. Juli 2026 (GVBl. S. 692)', quelle='', stamm=dict(seiten=(241, 256), ab=r'^Vom 24\. April 1995$', bis=r'^BRANDENBURG$', **T),
    aenderungen=[dict(titel='Schneller-Bauen-Gesetz vom 11. Dezember 2024, Artikel 5', heft='be-2024-40', ab=r'^Änderung des Denkmalschutzgesetzes Berlin$', bis=r'^Artikel 6$', hand={'1.a': aufgaben_be, '1.b': lambda g: None}), dict(titel='Gesetz für einfaches Bauen vom 9. Juli 2026, Artikel 2', heft='be-2026-25', ab=r'^Änderung des Denkmalschutzgesetzes Berlin$', bis=r'^Artikel 3$')])
gesetz('mv-dschg', giltAb='2025-12-31', stand='in der Fassung vom 6. Januar 1998 (GVOBl. M-V S. 12, 247), zuletzt geändert am 4. Dezember 2025 (GVOBl. M-V S. 731)', quelle='', stamm=dict(seiten=(293, 303), ab=r'^In der Fassung der Bekanntmachung vom 6\. Januar 1998$', bis=r'^NIEDERSÄCHSISCHES$', **T),
    aenderungen=[dict(titel='Gesetz vom 4. Dezember 2025, Artikel 1', heft='mv-2025-026-69366', mittig=11, ab=r'^Änderung des Denkmalschutzgesetzes', bis=r'^Artikel 2$', hand={'2': lambda g: None}, fuss=33)], worte={'Denkma lerhalts': 'Denkmalerhalts'})
# Mecklenburg-Vorpommern: Artikel 73 des Ersten Gesetzes zur Bürokratieentlastung vom 8. Juli 2026 (GVOBl. M-V S. 719) gilt frühestens ab dem 1. Juli 2027 und erst mit einem Bundesgesetz; er steht hier nicht.
gesetz('ni-dschg', lesung=1, giltAb='2026-12-17', stand='vom 30. Mai 1978 (Nds. GVBl. S. 517), zuletzt geändert am 14. Dezember 2026 (Nds. GVBl. Nr. 128)', quelle='', stamm=dict(seiten=(303, 316), ab=r'^Vom 30\. Mai 1978$', **T),
    aenderungen=[dict(titel='Gesetz vom 28. Juni 2022, Artikel 2', heft='ni-2022-21', seiten=(16, 22), ab=r'^Artikel 2$', bis=r'^Artikel 3$', kopf=42, fuss=48), dict(titel='Gesetz vom 22. September 2022, Artikel 10', heft='ni-2022-33', seiten=(5, 10), ab=r'^Artikel 10$', bis=r'^Artikel 11$', kopf=42, fuss=48),
        dict(titel='Gesetz vom 12. Dezember 2023, Artikel 3', heft='ni-2023-25', seiten=(3, 12), ab=r'^Artikel 3$', bis=r'^Artikel 4$', kopf=42, fuss=48), dict(titel='Gesetz vom 14. Dezember 2026, Artikel 3', heft='ni-2026-128', ab=r'^Änderung des Niedersächsischen Denkmalschutzgesetzes', bis=r'^Artikel 4$', spalten=1, kopf=50, fuss=50)])
gesetz('sl-dschg', giltAb='2026-12-11', stand='vom 13. Juni 2018 (Amtsbl. I S. 358), zuletzt geändert durch Artikel 35 des Gesetzes vom 19. November 2026 (Amtsbl. I S. 1111)', quelle='', stamm=dict(seiten=(357, 371), ab=r'^Vom 13\. Juni 2018', bis=r'^SACHSEN$', **T),
    aenderungen=[dict(titel='Gesetz Nr. 2231 vom 19. November 2026, Artikel 35', heft='sl-2026-48', seiten=(31, 32), ab=r'^Artikel 35$', bis=r'^Artikel 36$',
        danach=lambda g: g.ersetze('28/3', 'Verwaltungsbehörde im Sinne des § 36', '⟨6⟩Verwaltungsbehörde im Sinne des § 36'))], rand_weg=r'^AmtsblattdesSaarlandes')
gesetz('st-dschg', giltAb='2005-12-28', stand='vom 21. Oktober 1991 (GVBl. LSA S. 368)', quelle='', stamm=dict(seiten=(388, 401), ab=r'^Vom 21\. Oktober 1991$', bis=r'^SCHLESWIG-HOLSTEIN$', **T), aenderungen=[])
gesetz('sh-dschg', giltAb='2020-09-25', stand='vom 30. Dezember 2014 (GVOBl. 2015 S. 2), geändert am 1. September 2020 (GVOBl. S. 508)', quelle='', stamm=dict(seiten=(401, 413), ab=r'^Vom 30\. Dezember 2014$', bis=r'^THÜRINGEN$', **T), aenderungen=[])
gesetz('th-dschg', giltAb='2019-01-01', stand='in der Fassung vom 14. April 2004 (GVBl. S. 465), zuletzt geändert am 18. Dezember 2018 (GVBl. S. 731, 735)', quelle='', stamm=dict(seiten=(413, 428), ab=r'^in der Fassung der Bekanntmachung vom 14\. April 2004$', **T), aenderungen=[])
def absatz_29(g, pdf):
    """§ 29: Absatz 2 rückt im Blatt nicht ein, deshalb steht er noch im ersten (GVBl. 2016 S. 217)."""
    i = g.teil('29')['inhalt']; k = i[0][2][0]; vor, nach = k[1].split(' (2) Bei kircheneigenen', 1); k[1] = vor; i.insert(1, ['a', '2', [['p', 'Bei kircheneigenen' + nach]]])


gesetz('he-dschg', giltAb='2016-12-06', stand='vom 28. November 2016 (GVBl. S. 211)', quelle='', stamm=dict(heft='he-2016-018', seiten=(3, 9), kopf=60, fuss=50, ab=r'^Hessisches Denkmalschutzgesetz', bis=r'^Die verfassungsmäßigen Rechte'), stamm_hand=absatz_29,
    aenderungen=[dict(titel='Gesetz vom 22. Juni 2026, Artikel 1', heft='he-2026-039', spaeter='2027-01-01', kurz=True, mittig=14, spalten=1, kopf=60, fuss=60, ab=r'^Artikel 1$', bis=r'^Artikel 2$'), dict(titel='Gesetz vom 11. November 2026, Artikel 6', heft='he-2026-077', spaeter='2027-01-01', kurz=True, mittig=14, seiten=(5, 7), spalten=1, kopf=60, fuss=60, ab=r'^Änderung des Hessischen Denkmalschutzgesetzes', bis=r'^Artikel 7')],
    verkuendet={'2027-01-01': dict(vom='', fundstelle='GVBl. 2026 Nr. 39 und Nr. 77', titel='Gesetze vom 22. Juni 2026 und vom 11. November 2026', stand='vom 28. November 2016 (GVBl. S. 211), zuletzt geändert am 11. November 2026 (GVBl. 2026 Nr. 77)')})
gesetz('rp-dschg', giltAb='2025-12-31', stand='vom 23. März 1978 (GVBl. S. 159), zuletzt geändert am 22. Dezember 2025 (GVBl. S. 738)', quelle='', lies=lambda pdf: A.lies(pdf + '/rp-dschg-2025.pdf'), aenderungen=[])
