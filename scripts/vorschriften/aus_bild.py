"""Ein eingescanntes Gesetzblatt lesen: die Seite als Bild, Spalte für Spalte mit Tesseract, und jedes Wort mit seinem Ort als «Zeichen» zurück, damit
aus_gesetzblatt.py damit arbeitet wie mit einem Blatt, das Text hat. Der Text, den alte Blätter mitbringen, ist schlechter («clie» für «die»).

Was Tesseract regelmäßig verwechselt, ist hier berichtigt («$ 5» → «§ 5»); alles andere steht als «worte» in laender_<land>.py und ist am Bild nachgesehen."""
import csv, io, json, os, re, subprocess, tempfile
from collections import Counter
from PIL import Image

DPI = 400; LAGER = os.environ.get('OCR_LAGER') or os.path.join(tempfile.gettempdir(), 'ocr')


def luecke(im):
    """Der weiße Streifen zwischen den Spalten: im mittleren Fünftel die breiteste Lücke ohne Schrift."""
    w, h = im.size; k = im.crop((int(w * .4), int(h * .1), int(w * .6), int(h * .9))).convert('L').point(lambda p: 1 if p < 140 else 0); b, t = k.size; px = k.load()
    tinte = [sum(px[x, y] for y in range(0, t, 3)) for x in range(b)]; grenze = max(2, .01 * t / 3); best = (0, b // 2); x = 0
    while x < b:
        if tinte[x] > grenze: x += 1; continue
        y = x
        while y < b and tinte[y] <= grenze: y += 1
        if y - x > best[0]: best = (y - x, (x + y) // 2)
        x = y
    return int(w * .4) + best[1]


def berichtigt(t):
    t = re.sub(r'^\$\$$', '§§', t); t = re.sub(r'\$\$ ?(?=\d|$)', '§§ ', t).strip() if '$$' in t else t; t = re.sub(r'\$ ?(?=\d)', '§ ', t); t = re.sub(r'^\$$', '§', t)
    # «10m» ist «10 m»; «100 m?» ist fast immer «m²»; Rauminhalte stehen in laender_<land>.py
    t = re.sub(r'(?<=m)[?/}](?=$|[.,;)])', '²', t.replace('$', '§')); return re.sub(r'^(\d+)(c?m²?)(?=$|[.,;)])', r'\1 \2', t)


def seite(pdf, nr, spalten=2, lang='deu'):
    """→ (Zeichen, Mitte): jedes Zeichen mit x0, x1, top, bottom in Punkt, wie pdfplumber sie gibt"""
    os.makedirs(LAGER, exist_ok=True); lager = os.path.join(LAGER, f'{os.path.basename(pdf)[:-4]}-{nr}-{spalten}.json')
    if os.path.exists(lager): return json.load(open(lager))
    with tempfile.TemporaryDirectory() as ort:
        subprocess.run(['pdftoppm', '-r', str(DPI), '-gray', '-png', '-f', str(nr), '-l', str(nr), pdf, ort + '/s'], check=True); im = Image.open(ort + '/' + os.listdir(ort)[0]); w, h = im.size; m = luecke(im) if spalten == 2 else None; r = []
        for a, b in ([(0, m), (m, w)] if m else [(0, w)]):
            p = f'{ort}/k{a}.png'; im.crop((a, 0, b, h)).save(p); tsv = subprocess.run(['tesseract', p, '-', '-l', lang, '--psm', '4', 'tsv'], capture_output=True, text=True, check=True).stdout
            zeilen = {}
            for z in csv.DictReader(io.StringIO(tsv), delimiter='\t', quoting=csv.QUOTE_NONE):
                if z['level'] == '5' and z['text'].strip() and float(z['conf']) >= 0: zeilen.setdefault((z['block_num'], z['par_num'], z['line_num']), []).append(z)
            # Schmutz am Rand: einzelne Striche und Punkte links von der Spalte
            erste = Counter(round(int(l[0]['left']) / 12) for l in zeilen.values() if len(l) > 2); links = min((x for x, n in erste.items() if n >= max(3, .12 * sum(erste.values()))), default=0) * 12 - 14
            for l in zeilen.values():
                while l and int(l[0]['left']) + int(l[0]['width']) < links: l.pop(0)
                while len(l) > 1 and int(l[0]['left']) < links and len(l[0]['text']) < 3 and not re.match(r'\(?\d', l[0]['text']): l.pop(0)
                if not l: continue
                # «83» allein in der Mitte ist «§ 3», «3, eine» am Anfang «3. eine»
                x = l[0]['text']; mitte = abs(int(l[0]['left']) + (int(l[-1]['left']) + int(l[-1]['width']) - int(l[0]['left'])) / 2 - (links + b - a) / 2) < .12 * (b - a)
                if len(l) == 1 and mitte and re.match(r'^[8$S]\d{1,2}[a-z]?$', x): l[0]['text'] = '§ ' + x[1:]
                elif len(l) == 2 and mitte and x in '8S$' and re.match(r'^\d{1,3}[a-z]?$', l[1]['text']): l[0]['text'] = '§'
                elif len(l) > 2 and re.match(r'^\d{1,2},$', x): l[0]['text'] = x[:-1] + '.'
                # «l.in Garagen»: die Nummer 1 mit einem kleinen L
                elif re.match(r'^[lI]\.(?=[a-zäöü]|$)', x) and len(l) > 1: l[0]['text'] = '1. ' + x[2:] if x[2:] else '1.'
                elif re.match(r'^\d{1,2}\.[a-zäöü]', x) and len(l) > 1: l[0]['text'] = x.replace('.', '. ', 1)
                unten = sorted(int(z['top']) + int(z['height']) for z in l)[len(l) // 2]; f = 72 / DPI
                for i, z in enumerate(l):
                    t = berichtigt(z['text']); x0 = (a + int(z['left'])) * f; x1 = x0 + int(z['width']) * f; d = (x1 - x0) / max(1, len(t)); y = unten * f
                    for k, c in enumerate(t): r.append({'text': c, 'x0': x0 + k * d, 'x1': x0 + (k + 1) * d, 'top': y - 9.5, 'bottom': y, 'size': 9.5, 'upright': True, 'matrix': [1, 0, 0, 1, 0, 0], 'fontname': 'Bild', 'conf': float(z['conf'])})
                    if i + 1 < len(l): r.append({'text': ' ', 'x0': x1, 'x1': (a + int(l[i + 1]['left'])) * f, 'top': y - 9.5, 'bottom': y, 'size': 9.5, 'upright': True, 'matrix': [1, 0, 0, 1, 0, 0], 'fontname': 'Bild', 'conf': 100})
    json.dump([r, m * 72 / DPI if m else None], open(lager, 'w')); return [r, m * 72 / DPI if m else None]
