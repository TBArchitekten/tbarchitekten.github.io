"""Brandenburg: Amtsblatt für Brandenburg (bravors.brandenburg.de). Die Verwaltungsvorschrift Technische Baubestimmungen vom 3. Mai 2023 hat fünf Nummern; ihre Anlage
hat der Erlass vom 27. November 2025 ganz neu gefasst. Der Text steht hier abgeschrieben, jeder Absatz wird beim Bauen mit dem Amtsblatt verglichen."""
import re, subprocess
A = 'https://bravors.brandenburg.de/fm/76/Amtsblatt%20'
heft('bb-abl-2023-20', A + '20_23.pdf'); heft('bb-abl-2025-51', A + '51_25.pdf')


def bb_vvtb(pdf):
    p = lambda t: ['p', t]; glatt = lambda t: re.sub(r'[\s\u00ad-]+', '', t.replace('ﬀ', 'ff').replace('ﬁ', 'fi').replace('ﬂ', 'fl').replace('ﬄ', 'ffl').replace('–', ''))
    seite = lambda h, a, b: glatt(re.sub(r'\n\d{3}\n+Amtsblatt für Brandenburg – Nr\. \d+ vom [^\n]*\n|\nAmtsblatt für Brandenburg – Nr\. \d+ vom [^\n]*\n', '\n', subprocess.run(['pdftotext', '-f', str(a), '-l', str(b), f'{pdf}/{h}.pdf', '-'], capture_output=True, text=True).stdout))
    alt, neu = seite('bb-abl-2023-20', 12, 13), seite('bb-abl-2025-51', 29, 30); teile = []; ANL = ['Anlage (zu Nummer 3) · Landesrechtliche Abweichungen gegenüber der Muster-Verwaltungsvorschrift Technische Baubestimmungen für das Land Brandenburg']

    def teil(schl, nr, titel, glied, blatt, inhalt):
        def durch(k):
            for x in k:
                if x[0] == 'p':
                    if glatt(x[1]) not in blatt: raise SystemExit('steht so nicht im Amtsblatt: ' + x[1][:120])
                elif x[0] == 't':
                    for z in x[2]:
                        for c in z:
                            if glatt(c[0]) not in blatt: raise SystemExit('steht so nicht im Amtsblatt: ' + c[0][:120])
                elif x[0] == 'l':
                    for y in x[1]: durch(y[1])
        durch(inhalt); teile.append({'schluessel': schl, 'nr': nr, 'titel': titel, 'gliederung': glied, 'inhalt': [['a', '', inhalt]]})
    teil('1', 'Nr. 1', 'Veröffentlichung', [], alt, [
        p('Gemäß § 86a Absatz 5 Satz 3 der Brandenburgischen Bauordnung in der Fassung der Bekanntmachung vom 15. November 2018 (GVBl. I Nr. 39), die zuletzt durch Artikel 1 des Gesetzes vom 9. Februar 2021 (GVBl. I Nr. 5) geändert worden ist, gibt das Ministerium für Infrastruktur und Landesplanung bekannt:'),
        p('Die durch das Deutsche Institut für Bautechnik bekanntgemachte Muster-Verwaltungsvorschrift Technische Baubestimmungen in der jeweils geltenden Fassung gilt nach Ablauf von drei Monaten nach deren Veröffentlichung als Verwaltungsvorschrift Technische Baubestimmung des Landes Brandenburg nach § 86a Absatz 5 Satz 3 der Brandenburgischen Bauordnung, soweit in der Anlage nach Nummer 3 nicht anders bestimmt.'),
        p('Die Muster-Verwaltungsvorschrift Technische Baubestimmungen wird in der jeweils geltenden Fassung vom Deutschen Institut für Bautechnik auf seiner Internetseite unter www.dibt.de, Menüpunkt: Technische Baubestimmungen veröffentlicht. Die oberste Bauaufsichtsbehörde verweist auf ihrer Internetseite auf die entsprechende Fundstelle. Die oberste Bauaufsichtsbehörde macht die Anlage nach Nummer 3 öffentlich bekannt.')])
    teil('2', 'Nr. 2', 'Verweise', [], alt, [p('Bezüglich der in der Verwaltungsvorschrift enthaltenen Verweise zur Musterbauordnung gelten jeweils die Anforderungen nach der Brandenburgischen Bauordnung in der jeweils geltenden Fassung.')])
    teil('3', 'Nr. 3', 'Abweichungen', [], alt, [p('Notwendige landesrechtliche Abweichungen gegenüber der Muster-Verwaltungsvorschrift Technische Baubestimmungen werden in der Anlage zu dieser Verwaltungsvorschrift aufgeführt.')])
    teil('4', 'Nr. 4', 'Weitere Fundstellen', [], alt, [
        p('Die Verwaltungsvorschrift Technische Baubestimmungen sowie die von der obersten Bauaufsichtsbehörde bekanntgemachten Richtlinien, die Löschwasser-Rückhalteanlagen-Richtlinie und Verordnungen können unter www.mil.brandenburg.de, Menüpunkte: Service > Rechtsgrundlagen > Planen & Bauen abgerufen werden.'),
        p('Die Muster-Richtlinien können über das Informationssystem der Bauministerkonferenz unter www.bauministerkonferenz.de, Menüpunkte: Öffentlicher Bereich > Mustervorschriften/Mustererlasse > Bauaufsicht/Bautechnik abgerufen werden.')])
    teil('5', 'Nr. 5', 'Inkrafttreten, Außerkrafttreten', [], alt, [p('Diese Bekanntmachung tritt am Tag nach der Bekanntmachung im Amtsblatt für Brandenburg in Kraft. Zugleich tritt die Bekanntmachung der Verwaltungsvorschrift Technische Baubestimmungen - VV TB vom 29. Juni 2022 (ABl. S. 616) außer Kraft.')])
    teil('anlage-1', 'Anlage Nr. 1', 'Verordnungen und Richtlinien des Landes anstelle der Muster', ANL, neu, [
        p('In der Verwaltungsvorschrift sind unter den Abschnitten A 2.2 und A 5.2 Technische Anforderungen hinsichtlich Planung, Bemessung, Ausführung und Technische Anforderungen an Bauteile sowie an bestimmte bauliche Anlagen und ihre Teile gemäß § 86a Absatz 2 der Brandenburgischen Bauordnung konkretisiert.'),
        p('Gemäß § 86a Absatz 5 Satz 2 der Brandenburgischen Bauordnung gelten abweichend von der Verwaltungsvorschrift die von der obersten Bauaufsichtsbehörde bekanntgemachten Richtlinien und Verordnungen zu den nachfolgend laufenden Nummern:'),
        ['t', [], [[[a, 1, 1], [b, 1, 1]] for a, b in [
            ['A 2.2.1.10', 'Verordnung über den Bau von Betriebsräumen für elektrische Anlagen im Land Brandenburg vom 15. August 2014 (GVBl. II Nr. 61), zuletzt geändert durch Verordnung vom 19. Februar 2025 (GVBl. II Nr. 17)'],
            ['A 2.2.1.12', 'Brandenburgische Feuerungsverordnung vom 13. Januar 2006 (GVBl. II S. 58), zuletzt geändert durch Artikel 1 der Verordnung vom 13. März 2023 (GVBl. II Nr. 17, S. 1)'],
            ['A 2.2.1.14', 'Kunststofflager-Richtlinie vom 29. Juni 1998 (ABl. S. 747)'],
            ['A 2.2.2.1', 'Brandenburgische Garagen- und Stellplatzverordnung vom 11. November 2025 (GVBl. II Nr. 83, S. 1)'],
            ['A 2.2.2.2', 'Brandenburgische Beherbergungsstättenbau-Verordnung vom 8. November 2017 (GVBl. II Nr. 59), geändert durch Artikel 4 der Verordnung vom 11. November 2025 (GVBl. II Nr. 83, S. 20)'],
            ['A 2.2.2.3', 'Brandenburgische Verkaufsstätten-Bauverordnung vom 8. November 2017 (GVBl. II Nr. 60), geändert durch Artikel 2 der Verordnung vom 11. November 2025 (GVBl. II Nr. 83, S. 14)'],
            ['A 2.2.2.4', 'Brandenburgische Versammlungsstättenverordnung vom 28. November 2017 (GVBl. 2018 II Nr. 1), geändert durch Artikel 3 der Verordnung vom 11. November 2025 (GVBl. II Nr. 83, S. 16)'],
            ['A 2.2.2.6', 'Brandenburgische Wohnformen-Richtlinie vom 24. Juli 2017 (ABl. S. 703).']]]],
        p('Die hier unter der Nummer 1 anstelle der in den Tabellen des Abschnittes A 2.2 der Verwaltungsvorschrift gelisteten Verordnungen sind nur deklaratorisch aufgeführt und werden damit nicht gesondert als Technische Baubestimmungen eingeführt. Die landesspezifischen Verordnungen sind auf der Grundlage des § 86 Absatz 1 der Brandenburgischen Bauordnung erlassen und über das Gesetz- und Verordnungsblatt Teil II bekanntgemacht.')])
    teil('anlage-2', 'Anlage Nr. 2', 'Industriebau: Werkfeuerwehr', ANL, neu, [
        p('Zur Anwendung der Muster-Industriebaurichtlinie (laufende Nummern A 2.2.1.15 und A 2.2.2.8) erfolgt nachfolgende Klarstellung:'),
        p('Nach den Nummern 3.12 und 3.13 der Muster-Industriebaurichtlinie besteht in den Sicherheitskategorien K 3.1 bis K 3.4 die Anforderung zur Einrichtung und Vorhaltung einer Werkfeuerwehr, die sich an den feuerwehrspezifischen Vorgaben des Landesrechts orientieren muss. Im Land Brandenburg sind dahingehend die Anforderungen aus dem Brandenburgischen Brand- und Katastrophenschutzgesetz und der Werkfeuerwehrverordnung zu berücksichtigen. Nach der Werkfeuerwehrverordnung wird im Land Brandenburg abweichend zwischen der staatlichen Anerkennung und der staatlichen Anordnung einer Werkfeuerwehr unterschieden. Welches Verfahren zur Anwendung kommt, ist im Einzelfall zu prüfen. Das für Brand- und Katastrophenschutz zuständige Ministerium ist das Ministerium des Innern und für Kommunales.')])
    teil('anlage-3', 'Anlage Nr. 3', 'Schallschutz: zu DIN 4109-2', ANL, neu, [
        p('Abweichend zur Verwaltungsvorschrift, laufende Nummer A 5.2.1 Anlage A 5.2/2 gilt für die DIN 4109-2:2018-01 nachfolgende Maßgabe gemäß § 86a Absatz 2 der Brandenburgischen Bauordnung:'), p('Zu DIN 4109-2'),
        ['l', [['1', [p('Zu Abschnitt 4.4.5.3'), p('Eine Minderung des Beurteilungspegels für Schienenverkehr gemäß Abschnitt 4.4.5.3, Absatz 3 ist mit der Bauaufsichtsbehörde abzustimmen. Erforderlichenfalls ist eine gutachterliche Stellungnahme eines Sachverständigen einzuholen.')]],
               ['2', [p('Die informativen Anhänge B, C und D sind nicht anzuwenden.')]]]]])
    teil('anlage-4', 'Anlage Nr. 4', 'Hinweis zur TR TGA', ANL, neu, [
        p('Bei Anwendung der Abschnitte 1, 2, 3, 4, 5 und 7 der Technischen Regel Technische Gebäudeausrüstung (laufende Nummer A 2.2.1.16, Anhang 14) der Verwaltungsvorschrift gilt nachfolgender Hinweis:'),
        p('Die Technische Regel Technische Gebäudeausrüstung verweist bei der Planung, Bemessung und Ausführung baulicher Anlagen zur Konkretisierung bauaufsichtlicher Anforderungen auch auf technische Regeln und deren Fundstellen. Der Verweis führt in diesem Zusammenhang jedoch nicht dazu, dass diese technischen Regeln den Status einer Technischen Baubestimmung im Sinne des § 86a Absatz 1 Satz 1 der Brandenburgischen Bauordnung haben. Sie stellen lediglich eine Vermutungsregelung mit empfehlendem Charakter dar. Mit den in Bezug genommenen technischen Regeln können die bauordnungsrechtlichen Anforderungen an die spezifische technische Gebäudeausrüstung erfüllt werden, sofern in der Brandenburgischen Bauordnung, in Vorschriften aufgrund der Bauordnung oder den bautechnischen Nachweisen zum Brandschutz nicht weitergehende Anforderungen gestellt beziehungsweise Abweichungen zugelassen werden.')])
    return teile, {}


gesetz('bb-vvtb', giltAb='2025-12-18', stand='vom 3. Mai 2023 (ABl. S. 492), Anlage neu gefasst durch Erlass vom 27. November 2025 (ABl. S. 825)', quelle='Amtsblatt für Brandenburg (bravors.brandenburg.de)', lies=bb_vvtb)
