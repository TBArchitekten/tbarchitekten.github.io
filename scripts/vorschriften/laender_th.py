"""Thüringen: Gesetz- und Verordnungsblatt für den Freistaat Thüringen, Parlamentsdokumentation des Landtags (parldok.thueringer-landtag.de)."""
D = 'https://parldok.thueringer-landtag.de/ParlDok/dokument/'
heft('th-gvbl-2024-09', D + '98016'); heft('th-gvbl-2026-06', D + '108471')

gesetz('th-thuerbo', giltAb='2026-07-24', stand='vom 2. Juli 2024 (GVBl. S. 298), geändert durch Artikel 7 des Gesetzes vom 6. Juli 2026 (GVBl. S. 150)', quelle='Gesetz- und Verordnungsblatt für den Freistaat Thüringen 2024 Nr. 9 und 2026 Nr. 6 (Thüringer Landtag)',
    stamm=dict(heft='th-gvbl-2024-09', seiten=(20, 64), ab=r'^Thüringer Bauordnung \(ThürBO\)', bis=r'^Erfurt, den'),
    aenderungen=[dict(titel='Artikel 7 des Gesetzes vom 6. Juli 2026', heft='th-gvbl-2026-06', seiten=(6, 14), ab=r'^Änderung der Thüringer Bauordnung$', bis=r'^Artikel 8$', spaeter={'2027-01-20': ['1.a', '1.b.aa', '15'], '2028-04-04': ['5.b.bb', '9.b']})],
    verkuendet={t: dict(vom='2026-07-06', fundstelle='GVBl. S. 150', titel='Gesetz vom 6. Juli 2026, Artikel 7') for t in ('2027-01-20', '2028-04-04')})
