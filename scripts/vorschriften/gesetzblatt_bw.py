"""Liest eine Neufassung aus dem Gesetzblatt für Baden-Württemberg (amtliches PDF) in die Form von
supabase/functions/office-vorschriften/lesen.mjs. Einmal je Neufassung, von Hand:

    pdftotext -layout -f 7 -l 125 GBl2026044.pdf lbo.txt
    python3 scripts/vorschriften/gesetzblatt_bw.py lbo.txt > supabase/functions/office-vorschriften/bw-lbo.json

Das Landesportal schließt das automatische Lesen aus, deshalb der Weg über das Gesetzblatt. Danach jede Zahl gegen das PDF prüfen:
tests/office-vorschriften-lesen.test.mjs zählt Paragrafen, Absätze und offene Sätze."""
import json, re, sys

FUSS = re.compile(r'^\s*(Gesetzblatt für Baden-Württemberg, Jahrgang .*|Seite \d+ von \d+)\s*$')
ABSATZ = re.compile(r'^\((\d+[a-z]?)\)\s+(.*)$')
PUNKT = re.compile(r'^(\d+[a-z]?\.|[a-z]{1,2}\)|–|-)\s+(.*)$')


def folgt(a, b):
    """Ist b das nächste Zeichen nach a? 1. → 2., h) → i), z) → aa)"""
    if a[-1:] != b[-1:]: return a == b
    x, y = a.rstrip('.)'), b.rstrip('.)')
    if x.isdigit() and y.isdigit(): return int(y) == int(x) + 1
    if len(x) == 1 and len(y) == 1 and x.isalpha() and y.isalpha(): return ord(y) == ord(x) + 1
    return (x, y) == ('z', 'aa') or len(x) == 2 and len(y) == 2 and x[0] == x[1] and y[0] == y[1] and ord(y[0]) == ord(x[0]) + 1


def lies(text):
    teile, gliederung, i = [], [], 0
    zeilen = text.replace('\f', '\n').split('\n')
    # Kopf- und Fußzeilen heraus; der Seitenwechsel bleibt als Zeichen stehen
    z = []
    for x in zeilen:
        z.append('\f' if FUSS.match(x) else x.rstrip())
    teil = None; stapel = []; absatz = None; offen = None; leer = False; wechsel = False

    def neuer_knoten(ziel, art, t):
        k = [art, t]; ziel.append(k); return k

    def ziel_fuer(ein):
        # Text ohne Zeichen: eingerückt gehört er zum letzten Punkt, sonst zum Absatz
        while stapel and ein < stapel[-1]['ein'] + 2: stapel.pop()
        return stapel[-1]['k'] if stapel else absatz[2]

    while i < len(z):
        x = z[i]
        if x == '\f': wechsel = True; i += 1; continue
        if not x.strip(): leer = True; i += 1; continue
        ein, t = len(x) - len(x.lstrip()), x.strip()
        if ein > 12 and re.match(r'^[A-ZÄÖÜ]+ TEIL$', t):
            titel = []; i += 1
            while z[i].strip() and z[i] != '\f': titel.append(z[i].strip()); i += 1
            gliederung = [t.title() + ' · ' + ' '.join(titel)]; leer = True; wechsel = False; continue
        kopf = re.match(r'^(?:§\s?(\d+[a-z]?)|(Anhang)\s(\d+))$', t)
        if ein > 12 and kopf:
            titel = []; i += 1
            while not z[i].strip(): i += 1
            while z[i].strip() and z[i] != '\f': titel.append(z[i].strip()); i += 1
            nr = '§ ' + kopf.group(1) if kopf.group(1) else 'Anhang ' + kopf.group(3)
            teil = dict(schluessel=kopf.group(1) or 'anhang-' + kopf.group(3), nr=nr, titel=' '.join(titel), gliederung=list(gliederung) if kopf.group(1) else [], inhalt=[])
            teile.append(teil); absatz = None; stapel = []; offen = None; leer = True; wechsel = False; continue
        if teil is None: i += 1; continue
        a = ABSATZ.match(t); p = PUNKT.match(t)
        if a and leer:
            absatz = ['a', a.group(1), []]; teil['inhalt'].append(absatz); stapel = []; offen = neuer_knoten(absatz[2], 'p', a.group(2))
        elif p and (leer or offen is None or True) and not (offen is not None and not leer and not wechsel and not re.search(r'[.,;:]$|\b(und|oder)$', offen[1])):
            if absatz is None: absatz = ['a', '', []]; teil['inhalt'].append(absatz)
            zeichen = p.group(1)
            # Führt das Zeichen eine offene Aufzählung fort («h)» → «i)»), gehört es zu ihr, auch wenn der Satz etwas anders einrückt
            n = next((i for i in range(len(stapel) - 1, -1, -1) if folgt(stapel[i]['z'], zeichen) and abs(stapel[i]['ein'] - ein) <= 4), None)
            if n is not None: del stapel[n:]
            else:
                while stapel and ein <= stapel[-1]['ein']: stapel.pop()
            ziel = stapel[-1]['k'] if stapel else absatz[2]
            if not ziel or ziel[-1][0] != 'l': ziel.append(['l', []])
            k = []; ziel[-1][1].append([zeichen, k]); stapel.append(dict(ein=ein, k=k, z=zeichen)); offen = neuer_knoten(k, 'p', p.group(2))
        elif offen is not None and (not leer or (wechsel and not re.search(r'[.:;,]$', offen[1]) and not (stapel and ein <= stapel[-1]['ein'])) or (wechsel and not stapel and offen[1].endswith(','))):
            # Fortsetzung der Zeile; ein Trennstrich am Zeilenende bleibt nur vor «und», «oder» und Großem und zwischen zwei Eigenschaftswörtern («öffentlich-rechtlich»)
            if re.search(r'(?:lich|isch|iell|mell)-$', offen[1]) and re.match(r'^[a-zäöüß]+(?:lich|isch|ig|iv)(?:e[mnrs]?)?\b', t): offen[1] += t
            elif re.search(r'[a-zäöüß]-$', offen[1]) and re.match(r'^(?!und\b|oder\b|bzw|sowie\b)[a-zäöüß]', t): offen[1] = offen[1][:-1] + t
            elif re.search(r'[A-Za-zäöüß]-$', offen[1]) and re.match(r'^[A-ZÄÖÜ]', t): offen[1] += t
            else: offen[1] += ' ' + t
        else:
            if absatz is None: absatz = ['a', '', []]; teil['inhalt'].append(absatz)
            offen = neuer_knoten(ziel_fuer(ein), 'p', t)
        leer = False; wechsel = False; i += 1
    return teile


if __name__ == '__main__':
    teile = lies(open(sys.argv[1], encoding='utf8').read())
    json.dump(teile, sys.stdout, ensure_ascii=False, separators=(',', ':'))
