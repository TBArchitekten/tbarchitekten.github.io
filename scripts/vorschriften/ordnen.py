"""Was zu einer Aufzählung gehört und was danach kommt. Ein Blatt zeigt es nur mit dem Einzug, und der trügt: Das Schlusswort eines Punktes («abgewichen wird,»)
steht am Rand, der Satz nach der Liste («sein. Tragende Teile …») hängt am letzten Punkt. Was sicher ist, ordnet ordne() überall; einzelne Stellen nennt das Gesetz."""
import re, unicodedata
from collections import Counter

# Trennstriche, die im Blatt fest gesetzt sind und nach einem neuen Umbruch mitten in der Zeile stehen: Wer nach dem Wort sucht, fände es nicht.
TRENNREST = {a.replace('|', '-'): a.replace('|', '') for a in """An|wendbarkeitsnachweisen Auffang|wannen Bau|produkten Bernsteinsäure|diisobutylester Brand|beanspruchung Brandschutz|klappen brandschutz|technisch Brand|szenarien
    Braun|kohlenflugasche Decamethylcyclopenta|siloxan Dodecamethylcyclohexa|siloxan Durchstanz|bewehrung feuer|hemmend feuerwiderstands|fähige Feuer|widerstandsfähigkeit Fugenüber|brückungsfähigkeit
    Fugenüberbrückungs|fähigkeit Fuß|boden genehmigungs|bedürftige Geokunst|stoffen Einhausungs|systeme Geringfügigkeits|schwellen Luftaufbereitungs|einrichtungen Lüftungs|anlage Holz|werkstoffplatte Methyl|methacrylat Mindestab|messungen Mindest|druckfestigkeitsklasse
    Mindesttrocken|schichtdicke Mindesttrockenschicht|dicke Mischerver|längerung Nachstrom|öffnungen ober|flächenbündig Octamethyl|cyclotetrasiloxan Planungs|grundsätze Planungsunter|lagen Rechtsvor|schriften Rettungs|wegen
    Rissüberbrückungs|fähigkeit Schnür|böden Standard|abweichung Tetradecamethylcyclohepta|siloxan Tragwerks|planer Verarbeitungs|geräte Verschmutzungs|gefahr wasserge|fährdenden wassergefährden|den
    Zentral|entlüftungsanlagen""".split()} | {'Bundes- Immissionsschutzgesetzes': 'Bundes-Immissionsschutzgesetzes', 'Mind-BauRL': 'MIndBauRL', 'Tripropylenglykol- monomethylether': 'Tripropylenglykolmonomethylether',
    'KIassen': 'Klassen', 'UmmanteIungen': 'Ummantelungen', 'Dícke': 'Dicke'}  # Druckfehler: ein großes i, wo ein l gemeint ist, ein fremder Akzent
_REST = re.compile(r'(?<![\w-])(?:' + '|'.join(sorted(map(re.escape, TRENNREST), key=len, reverse=True)) + r')(?![\w-])')


def ohne_trennrest(x):
    """In allem, was ein Text ist: Titel, Gliederung, Absätze, Zellen."""
    if isinstance(x, str):
        # Zeichen, die gleich aussehen und nicht dieselben sind: kyrillische und mathematische Buchstaben, der Grad als hochgestelltes o; «´Grund» mit einem verirrten Akzent
        x = re.sub(r'[\U0001D400-\U0001D7FF]', lambda m: unicodedata.normalize('NFKC', m[0]), unicodedata.normalize('NFC', x)).replace('Ф', 'Φ').replace('Хх', 'χ_x').replace('∆', 'Δ').replace('ʺ', '"').replace('´G', 'G').replace('ℓv', 'ℓ_v'); x = re.sub(r'(?<=\d) ?[º˚]', '°', x)
        x = re.sub(r'(?<=[a-zäöüß])-\n(?!(?:und|oder|bzw|beziehungsweise|sowie|bis|als|noch|auch|u)(?![a-zäöüß]))(?=[a-zäöüß])', '', x)  # am Ende einer schmalen Spalte getrennt
        x = re.sub(r'(§§?|\b(?:Abs|Nr)\.|\b(?:Absatz(?:es)?|Satz(?:es)?|Nummer|Berichtigung))(?=\d)', r'\1 ', x); x = re.sub(r'(?<=\d)(?=(?:oder|und|des|der|bis|nach)\b)', ' ', x)  # «§1», «Abs.1», «6.2.9oder»
        x = re.sub(r'(?:(?<=\d )|(?<=/))([cdkm]?m)([23])(?![\w²³])', lambda m: m[1] + '²³'[int(m[2]) - 2], x)  # «400 m2», «kN/m2», «0,4 m2/m3»
        x = re.sub(r'(?<=-\d[¹²³⁴-⁹])(?=[a-zäöüß]{3,})', ' ', x)  # «DIN EN 12150-2²und»: die Fußnote am Wort danach
        return re.sub(r'(\bDIN (?:EN )?(?:ISO )?\d{3,6})- (?=\d{1,3}:)', r'\1-', _REST.sub(lambda m: TRENNREST[m[0]], x))
    if isinstance(x, list): r = [ohne_trennrest(y) for y in x]; return tafel(r) if len(r) == 3 and r[0] == 't' and isinstance(r[1], list) and isinstance(r[2], list) else r
    return {a: ohne_trennrest(b) for a, b in x.items()} if isinstance(x, dict) else x


def tafel(t):
    """Jede Zeile füllt die Tabelle genau. Reicht eine Zelle von oben zu weit herunter (zwei Zeilen am Seitenwechsel wurden eine), schiebt sie die nächste Zeile zur Seite: Sie wird
    um so viel kürzer. Und reicht eine Zelle des Kopfs in die erste Zeile darunter, gehört diese Zeile noch zum Kopf: Sonst rückt sie im Browser unter die falsche Spalte."""
    zeilen = t[1] + t[2]; weit = lambda z: sum(c[1] for c in z)
    def offen(i): return [c for j, z in enumerate(zeilen[:i]) for c in z if j + c[2] > i]
    breiten = [weit(z) + weit(offen(i)) for i, z in enumerate(zeilen)]; W = Counter(breiten).most_common(1)[0][0] if breiten else 0
    for i, z in enumerate(zeilen):
        while (zu := weit(z) + weit(offen(i)) - W) > 0:
            von = {id(c): j for j, y in enumerate(zeilen) for c in y}; c = max(offen(i), key=lambda c: von[id(c)], default=None)
            if not c or c[1] > zu: raise SystemExit(f'Tabelle: eine Zeile ist {zu} Spalten zu breit: ' + ' | '.join(str(x[0])[:40] for x in z))
            c[2] = i - von[id(c)]
    while t[1] and t[2] and any(j + c[2] > len(t[1]) for j, z in enumerate(t[1]) for c in z): t[1].append(t[2].pop(0))
    return t



def folgt(a, b):
    """Zählt b nach a weiter? 2. → 3., a) → b), aa) → bb)"""
    a, b = a.rstrip('.)'), b.rstrip('.)')
    if a.isdigit() and b.isdigit(): return int(b) == int(a) + 1
    return a.isalpha() and b.isalpha() and len(a) == len(b) and len(set(a)) == len(set(b)) == 1 and ord(b[0]) == ord(a[0]) + 1


# «… müssen a) in Schlitzen …» und darunter b): Der erste Punkt steht noch im Satz davor. Nicht «Satz 1», «am 1. Januar», «Buchstabe a)».
IM_SATZ = {'b)': re.compile(r'(?<=[^\W\d_]|[,:“)]) (a\)) (?=\S)'), '2.': re.compile(r'(?<![Aa]m)(?<![Vv]om)(?<![Zz]um)(?<!Nr)(?<!Nr\.)(?<!Satz)(?<!Absatz)(?<!Nummer)(?<!Klasse)(?<!Anlage)(?<=[a-zäöüß,:“]) (1\.) (?=[a-zäöüA-ZÄÖÜ§„])')}


def erster_punkt(k):
    for i in range(len(k) - 1):
        if k[i][0] != 'p' or k[i + 1][0] != 'l': continue
        m = list(IM_SATZ[z].finditer(k[i][1])) if (z := k[i + 1][1][0][0]) in IM_SATZ else []
        if len(m) == 1 and not re.search(r'(?:Buchst(?:abe|\.)|Nr\.)$', k[i][1][:m[0].start()]):
            k[i + 1][1].insert(0, [m[0][1], [['p', k[i][1][m[0].end():]]]]); k[i][1] = k[i][1][:m[0].start()]


# «… Außenwände dürfen bestehen bei – eingeschossigen Industriebauten,» und darunter die übrigen Striche: Auch der erste Strich steht noch im Satz.
# Ein Einschub hat zwei Striche («und – mit Ausnahme der Türen – aus …»); nach «1,5 m² –» geht es mit etwas anderem weiter.
STRICH = re.compile(r'(?<=[\w%])(?<!m²)\s[-–]\s(?=\S)')


def erster_strich(k):
    for i in range(len(k) - 1):
        if k[i][0] != 'p' or k[i + 1][0] != 'l' or k[i + 1][1][0][0] != '–': continue
        m = list(STRICH.finditer(k[i][1])); rest = k[i][1][m[0].end():] if len(m) == 1 else ''
        if rest and (re.search(r'(?:[,;]| und| oder|\d m)$', rest) or (len(rest) < 40 and re.match(r'[a-zäöü]', rest) and not re.search(r'[.:]$', rest))):
            k[i + 1][1].insert(0, ['–', [['p', rest]]]); k[i][1] = k[i][1][:m[0].start()]


HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹'


def fussnote_weiter(k):
    """Eine Zeile einer Fußnote beginnt mit einer Zahl («nicht mehr als / 15 mm betragen»): Das ist keine neue Fußnote."""
    i = 1
    while i < len(k):
        m = re.match(f'([{HOCH}]+)\\s?((?:[mc]m|und|bis|oder)\\b.*)', k[i][1], re.S) if k[i][0] == k[i - 1][0] == 'f' else None
        if m and not re.search(r'[.!?;:“”)]$', k[i - 1][1].rstrip()): k[i - 1][1] += ' ' + ''.join(str(HOCH.index(c)) for c in m[1]) + ' ' + m[2]; del k[i]; continue
        i += 1


def ordne(k):
    erster_punkt(k); erster_strich(k); fussnote_weiter(k)
    k[:] = [x for i, x in enumerate(k) if not (i and x == ['p', '.'] and k[i - 1][0] == 'l')]  # Der Punkt des Satzes, in dem die Aufzählung steht, für sich allein in einer Zeile
    for x in k:
        if x[0] == 'a': ordne(x[2])
        elif x[0] == 'l':
            for _, n in x[1]:
                # «2. a) …» und darunter b): a) ist der erste Punkt derselben Aufzählung
                if len(n) > 1 and n[0][0] == 'p' and n[0][1].startswith('a) ') and n[1][0] == 'l' and n[1][1][0][0] == 'b)': n[1][1].insert(0, ['a)', [['p', n[0][1][3:]]]]); n.pop(0)
                ordne(n)
    i = 0
    while i < len(k):
        x = k[i]
        if x[0] == 'l':
            p = x[1]
            # 1. 2. 3. und noch einmal 1.: zwei Aufzählungen, der letzte Absatz davor leitet die zweite ein
            j = next((j for j in range(2, len(p)) if p[j][0].rstrip('.)') in ('1', 'a') and folgt(p[j - 2][0], p[j - 1][0]) and len(p[j - 1][1]) > 1 and p[j - 1][1][-1][0] == 'p'), None)
            if j: k[i + 1:i + 1] = [p[j - 1][1].pop(), ['l', p[j:]]]; del p[j:]
            # 2. a) … b) …, Schlusswort, 3.: Das Schlusswort gehört zu 2., und die Aufzählung geht weiter
            elif i + 2 < len(k) and k[i + 1][0] == 'p' and k[i + 2][0] == 'l' and folgt(p[-1][0], k[i + 2][1][0][0]) and p[-1][1] and p[-1][1][-1][0] == 'l':
                p[-1][1].append(k.pop(i + 1)); p += k.pop(i + 1)[1]; continue
        i += 1
    return k


def _teil(teile, par): return next(t for t in teile if t['schluessel'] == par)


def absetzen(teile, stellen, alle=True):
    """(Paragraf, Anfang): Was so beginnt, steht am letzten Punkt einer Aufzählung und gehört dahinter. Jede Stelle genau einmal, sonst bricht es ab;
    in einer späteren Fassung (alle=False) darf eine Stelle fehlen."""
    for par, anfang in stellen:
        n = 0
        for a in _teil(teile, par)['inhalt']:
            k = a[2]; i = 0
            while i < len(k):
                x = k[i]; i += 1
                while x and x[0] == 'l':
                    inhalt = x[1][-1][1]; p = next((p for p in inhalt if p[0] == 'p' and anfang in p[1]), None)
                    if p:
                        vor, _, nach = p[1].partition(anfang); n += 1; k.insert(i, ['p', anfang + nach]); p[1] = vor.strip()
                        if not p[1]: inhalt.remove(p)
                        break
                    x = inhalt[-1] if inhalt else None
        if n != 1 and (alle or n): raise SystemExit(f'{par}: «{anfang[:60]}» steht {n}-mal am Ende einer Aufzählung')
    return teile


def anziehen(teile, stellen):
    """(Paragraf, Anfang): Der Absatz nach einer Aufzählung ist die Fortsetzung ihres letzten Punktes («2. Gebäudeklasse 2:» und darunter, was sie ist)."""
    for par, anfang in stellen:
        n = 0
        for a in _teil(teile, par)['inhalt']:
            k = a[2]; i = 1
            while i < len(k):
                if k[i][0] == 'p' and k[i][1].startswith(anfang) and k[i - 1][0] == 'l':
                    n += 1; letzter = k[i - 1][1][-1]; letzter[1][-1][1] += ' ' + k.pop(i)[1]
                    if i < len(k) and k[i][0] == 'l' and folgt(letzter[0], k[i][1][0][0]): k[i - 1][1] += k.pop(i)[1]
                    continue
                i += 1
        if n != 1: raise SystemExit(f'{par}: «{anfang[:60]}» steht {n}-mal nach einer Aufzählung')
    return teile
