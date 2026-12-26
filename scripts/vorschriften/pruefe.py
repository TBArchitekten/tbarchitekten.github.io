#!/usr/bin/env python3
"""Sieht ein gelesenes Gesetz so aus, wie Gesetze aussehen? Nennt, was auffällt: python3 scripts/vorschriften/pruefe.py <id> […]"""
import json, os, re, sys
ORT = os.environ.get('VORSCHRIFTEN_ZIEL') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vorschriften-texte')
GLIED = r'(?:Erst|Zweit|Dritt|Viert|Fünft|Sechst|Siebt|Siebent|Acht|Neunt|Zehnt)er (?:Teil|Abschnitt|Unterabschnitt)|Abschnitt (?:[IVX]+|\d+)|Teil (?:[IVX]+|\d+)'


def alle(k):
    for x in k:
        if x[0] in ('p', 'f'): yield x[1]
        elif x[0] == 'a': yield from alle(x[2])
        elif x[0] == 'l':
            for p in x[1]: yield from alle(p[1])
        elif x[0] == 't':
            for r in x[1] + x[2]:
                for c in r: yield c[0]


def listen(k, ort=''):
    for x in k:
        if x[0] == 'a': yield from listen(x[2], ort + '(' + x[1] + ')')
        elif x[0] == 'l':
            yield ort, [p[0] for p in x[1]]
            for p in x[1]: yield from listen(p[1], ort + p[0])


def risse(k):
    """Zwei Stücke Text hintereinander, obwohl der Satz weitergeht"""
    for x, y in zip(k, k[1:]):
        if x[0] == y[0] == 'p' and re.search(r'[a-zäöüß,-]$', x[1]) and not re.match(r'⟨', y[1]): yield x[1], y[1]
    for x in k:
        if x[0] == 'a': yield from risse(x[2])
        elif x[0] == 'l':
            for p in x[1]: yield from risse(p[1])


FREMD = re.compile(r'^(?:[ ,]|⟨\d+⟩|\d+[a-z]?\b|Abs\.|Absatz|Absätze|Satz|Sätze|Nrn?\.|Nummern?|Buchst\.|Buchstaben?|Halbsatz|und|oder|bis|sowie|auch|jeweils|in Verbindung mit|§§?|[a-z]{1,2}\b)*(?:de[rs]|zu[rm]?|im|vom)? ?(?:[A-ZÄÖÜ][\wäöüß.-]*(?:gesetz(?:es|buche?s?)?|ordnung|verordnung|vertrags?|richtlinie)|[\wäöüß.-]+(?:en|er) [A-ZÄÖÜ][\w-]*(?:gesetz|ordnung|recht|buch)|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|O|V|B)\b|Gesetz|Verordnung|Richtlinie|Artikels?|Anhangs?|Anlage)')


def bezuege(t):
    """Verweist ein Absatz auf Sätze, Absätze oder Nummern, die es nicht gibt? So fällt auf, was eine Änderung zu viel oder zu wenig genommen hat."""
    from einarbeiten import saetze
    r = []; absaetze = [x for x in t['inhalt'] if x[0] == 'a']; nummern = {x[1] for x in absaetze}; zahl = lambda x: int(re.match(r'\d+', x)[0])
    for a in absaetze:
        s = saetze(a[2]); punkte = {p[0].rstrip('.)') for _, l in listen([a]) for p in [(y,) for y in l]}
        for i, satz in enumerate(s, 1):
            for x, von, bis in satz:
                p = x[1][von:bis]
                for m in re.finditer(r'\b(Satz|Sätze|Sätzen|Satzes) (\d+)(?: (?:und|oder|bis) (\d+))?', p):
                    vor = p[max(0, m.start() - 60):m.start()]
                    if re.search(r'(?:§§? ?\d+[a-z]?|Abs\.|Absatz|Absätze[n]?|Artikel|Anlage|Anhang|\))[^.;:]{0,55}$', vor) or FREMD.match(p[m.end():]): continue
                    n = int(m[3] or m[2])
                    if n > len(s): r.append(f"({a[1]}) nennt Satz {n}, hat aber {len(s)}: …{p[max(0, m.start() - 40):m.end() + 50]}")
                    elif int(m[2]) == i and not m[3] and re.match(r'(?:⟨\d+⟩)?Satz', p[m.start() - 3 if m.start() > 2 else 0:]): r.append(f"({a[1]}) Satz {i} beginnt mit «Satz {i}»: {p[:90]}")
                for m in re.finditer(r'\b(?:Abs\.|Absatz|Absatzes|Absätze|Absätzen|Absätzes) (\d+)( ?[a-z])?\b(?: (?:und|oder|bis) (\d+))?', p):
                    vor = p[max(0, m.start() - 70):m.start()]
                    if re.search(r'(?:§§? ?\d+[a-z]?|Artikel|Anlage|Anhang)[^.;:]{0,60}$', vor) or FREMD.match(p[m.end():]): continue
                    n = m[3] or m[1]
                    if nummern and max((zahl(y) for y in nummern if re.match(r'\d', y)), default=1) < int(n): r.append(f"({a[1]}) nennt Absatz {n}, es gibt {len(absaetze)}: …{p[max(0, m.start() - 40):m.end() + 50]}")
                for m in re.finditer(r'\bSatz(?:es)? (\d+) (?:Nummern?|Nrn?\.) (\d+)[a-z]?(?: (?:und|oder|bis) (\d+))?', p):
                    vor = p[max(0, m.start() - 60):m.start()]
                    if re.search(r'(?:§§? ?\d+[a-z]?|Abs\.|Absatz|Absätze[n]?|Artikel|Anlage|Anhang)[^.;:]{0,55}$', vor) or FREMD.match(p[m.end():]): continue
                    if (m[3] or m[2]) not in punkte: r.append(f"({a[1]}) nennt Nummer {m[3] or m[2]}, die es nicht gibt: …{p[max(0, m.start() - 40):m.end() + 50]}")
    return r


def pruefe(d):
    r = []
    hoechster = max([int(m[1]) for t in d['teile'] for m in [re.match(r'(\d+)', t['schluessel'])] if m] or [0])
    vor = 0
    for t in d['teile']:
        nr = t['nr']; m = re.match(r'(\d+)', t['schluessel'])
        if m:
            if int(m[1]) not in (vor, vor + 1): r.append((nr, f'nach § {vor}'))
            vor = int(m[1])
        if not t['titel'] and not t['schluessel'].startswith('anl'): r.append((nr, 'ohne Überschrift'))
        if re.search(r'[a-zäöüß][-,]$|\b(?:wird|werden|ist|sind|kann|können|darf|dürfen|muss|müssen|hat|haben)\b', t['titel']): r.append((nr, 'Überschrift mit Text: ' + t['titel'][:120]))
        if len(t['titel']) > 170: r.append((nr, 'lange Überschrift: ' + t['titel'][:200]))
        a = [x[1] for x in t['inhalt'] if x[0] == 'a']; z = [int(re.match(r'\d+', x)[0]) for x in a if re.match(r'\d+$', x)]
        if z and z != list(range(1, len(z) + 1)): r.append((nr, 'Absätze ' + ','.join(a)))
        w = [tuple(int(y) for y in x.split('.')) for x in a if re.match(r'\d+(\.\d+)+$', x)]
        for x, y in zip(w, w[1:]):
            if not (y[:-1] == x[:-1] and y[-1] == x[-1] + 1 or y[-1] == 1 and y[:-1] > x[:-1]): r.append((nr, f"Nummern {'.'.join(map(str, x))} → {'.'.join(map(str, y))}"))
        r += [(nr, x) for x in bezuege(t)]
        for p in alle(t['inhalt']):
            for m in re.finditer(r'§ ?(\d+)[a-z]?', p):
                if int(m[1]) > hoechster and not re.search(r'§§? ?[\d ,a-z]*(?:und|bis|oder|,)? ?$', p[max(0, m.start() - 20):m.start()]) and not FREMD.match(p[m.end():]) and not re.search(r'(?:gesetz|ordnung|buch)\w* ?\(?$', p[max(0, m.start() - 30):m.start()]): r.append((nr, f'§ {m[1]} gibt es hier nicht: …{p[max(0, m.start() - 40):m.end() + 60]}'))
            for m in re.finditer(r'\b([A-Za-zÄÖÜäöüß]{2,}) \1\b', p):
                if m[1] not in ('die', 'der', 'das', 'sie', 'Die'): r.append((nr, f'doppelt: …{p[max(0, m.start() - 40):m.end() + 40]}'))
            # Der Kopf einer Anlage («Anlage 1 (zu § 7 Abs. 5)») gehört nicht in einen Paragrafen.
            m = re.search(r'(?:Anlage|Anhang)(?: \d+)? ?\(zu (?:den )?§', p) if re.match(r'^(?:§|Art)', nr) else None
            if m: r.append((nr, f'Kopf einer Anlage im Text: …{p[max(0, m.start() - 60):m.end() + 40]}'))
        for p in alle(t['inhalt']):
            m = re.search(r'verfassungsmäßigen Rechte de|wird hiermit (?:verkündet|ausgefertigt)|Ministerpräsident(?:in)? [A-Z][a-z]+$', p)
            if m: r.append((nr, f'Unterschrift im Text: …{p[max(0, m.start() - 40):m.end() + 40]}'))
        for x, y in risse(t['inhalt']): r.append((nr, f'Zeile gerissen: …{x[-50:]} ¶ {y[:50]}…'))
        if '' in a and len(a) > 1: r.append((nr, 'Absatz ohne Nummer neben ' + ','.join(a)))
        if not t['inhalt'] and not re.search(r'frei|aufgehoben|weggefallen|gestrichen|entfallen|entfällt|gegenstandslos|\(Inkraft|änderung', t['titel'], re.I): r.append((nr, 'leer: ' + t['titel'][:80]))
        for ort, l in listen(t['inhalt']):
            if len(l) == 1: r.append((nr, f'{ort} Aufzählung mit einem Punkt: {l}'))
            n = [x.rstrip('.)') for x in l]
            for x, y in zip(n, n[1:]):
                gut = x.isdigit() and re.match(r'\d+', y) and int(re.match(r'\d+', y)[0]) in (int(x), int(x) + 1) or x == '–' or len(x) == 1 and len(y) == 1 and x.isalpha() and y.isalpha() and ord(y) - ord(x) == 1 or len(x) == 2 and x[0] == x[1] and len(y) == 2 and ord(y[0]) - ord(x[0]) == 1 or re.match(r'\d+[a-z]$', x) and re.match(r'\d+', y) or x == 'z' and y == 'aa' or re.match(r'\d+(\.\d+)+$', x) and re.match(r'\d+(\.\d+)+$', y) and x.rsplit('.', 1)[0] == y.rsplit('.', 1)[0] and int(y.rsplit('.', 1)[1]) == int(x.rsplit('.', 1)[1]) + 1
                if not gut: r.append((nr, f'{ort} Aufzählung {x} → {y}'))
        for p in alle(t['inhalt']):
            for grund, muster in (('Kopfzeile', r'Verordnungsblatt|HmbGVBl\. Nr\. \d+ |(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag), den|Ausgegeben|Nr\. \d+ [-–] Tag der|\bSeite \d+ von'), ('Gliederung', r'(?:' + GLIED + r') [A-ZÄÖÜ][a-zäöü]+(?: [a-zäöü]+| [A-ZÄÖÜ][a-zäöü,]+)*$'), ('Trennung', r'\w[a-zäöü]- (?!und\b|oder\b|bzw|sowie\b|beziehungsweise|als\b|noch\b|bis\b|&|an\b|in\b)[a-zäöü]'),
                ('Marke im Text', r'[:;,] (?:\d{1,2}\.|[a-z]\)|[a-z]{2}\)) (?!Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)[a-zäöüA-ZÄÖÜ]'), ('Absatz im Text', r'[.;:] \(\d{1,2}[a-z]?\) [A-ZÄÖÜ]'), ('Paragraf im Text', r'[.;] § \d+[a-z]? (?!Abs|Satz|Sätze|Nr|Nummer|[A-ZÄÖÜ]\w*[A-ZÄÖÜ])[A-ZÄÖÜ]\w+'), ('Zeichen', r'\(cid:|[\ufffd\u2063\uf000-\uf8ff]|  |^[.,;]|\b(?:und|oder)[,;]$| [,;]|[a-zäöüß](?:der|die|das|eines|einer)s? (?=[A-Z])(?<=\bodereines )')):
                for m in re.finditer(muster, p): r.append((nr, grund + ': …' + p[max(0, m.start() - 50):m.end() + 50]))
    return r


if __name__ == '__main__':
    for k in sys.argv[1:]:
        d = json.load(open(os.path.join(ORT, k + '.json'))); r = pruefe(d); print(f"{k}: {len(d['teile'])} Teile, {len(r)} Auffälligkeiten"); [print('   ', a, '|', b[:230]) for a, b in r[:60]]
        for z in d.get('kuenftig', []):  # Auch was später gilt, muss aussehen wie ein Gesetz; genannt wird, was dabei neu auffällt.
            neu = {t['schluessel']: t for t in z['teile']}; teile = [neu.pop(t['schluessel'], t) for t in d['teile'] if t['schluessel'] not in z.get('weg', [])]
            for x, t in neu.items(): teile.insert(next((i for i, y in enumerate(teile) if y['schluessel'] == z.get('nach', {}).get(x)), -1) + 1, t)
            [print('   ab', z['ab'], a, '|', b[:230]) for a, b in pruefe({'teile': teile}) if (a, b) not in r]
