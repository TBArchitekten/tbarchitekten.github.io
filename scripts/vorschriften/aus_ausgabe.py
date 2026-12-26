#!/usr/bin/env python3
"""Ein Gesetz aus seiner Gesamtausgabe lesen: So gibt juris die geltende Fassung aus, und so stellen sie manche Behörden auf ihre eigene Seite.

Eine Spalte, Überschriften fett in der Mitte, am Fuß «- Seite 4 von 22 -». Vorn stehen Angaben zur Ausgabe und ein nichtamtliches Verzeichnis; beides bleibt weg.
Danach gelten die Regeln von aus_gesetzblatt.py. Der Stand, den die Ausgabe selbst nennt, kommt aus stand()."""
import os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aus_gesetzblatt as G


def lies(datei, **k):
    k = {'spalten': 1, 'kopf': 20, 'fuss': 20, 'feste': (77, 541), 'mittig': 6, 'ohne': (r'^- Seite \d+ von \d+ -$',), **k}; teile, b = G.lies(datei, **k)
    for t in teile: glaette(t['inhalt'])
    return teile, b


def glaette(k):
    """In der Ausgabe fehlt manchmal das Leerzeichen nach dem Punkt: «… zu berücksichtigen.Bei Maßnahmen …»"""
    for x in k:
        if x[0] == 'p': x[1] = re.sub(r'(?<=[a-zäöüß]{3})\.(?=[A-ZÄÖÜ][a-zäöüß])', '. ', x[1])
        elif x[0] == 'a': glaette(x[2])
        elif x[0] == 'l':
            for p in x[1]: glaette(p[1])


def stand(datei):
    t = re.sub(r'\s+', ' ', subprocess.run(['pdftotext', '-layout', '-l', '3', datei, '-'], capture_output=True, text=True).stdout); m = re.search(r'Zum (\d\d\.\d\d\.\d{4}) aktuellste verfügbare Fassung', t); s = re.search(r'letzte berücksichtigte Änderung: ?(.*?)(?= Nichtamtliches| Inhalts| Der | Auf Grund| Aufgrund| \d\)|$)', t)
    return (m[1] if m else ''), (s[1][:300] if s else '')


if __name__ == '__main__':
    import json
    print(stand(sys.argv[1])); t, b = lies(sys.argv[1], **(json.loads(sys.argv[2]) if len(sys.argv) > 2 else {})); print(len(t), b['zahl'], b['dok']); print('\n'.join(b['hinweis'][:30])); G.zeige(t, sys.argv[3].split(',') if len(sys.argv) > 3 else None)
