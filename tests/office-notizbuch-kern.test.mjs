// TBA Office · Notizbuch, der Kern: Absätze mit fester Nummer, Stellen darin, Verweise, Lesetext aus PDF und Word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const K = createRequire(import.meta.url)('../notizbuch-kern.js');
const ohne = h => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const TEXT = `# Vom Warten am Fenster

Ein Fenster ist *kein* Loch in der Wand.
Es ist der Ort, an dem man **stehen bleibt**.

## Die Bank

> Wer sitzt, sieht länger.
>
> Und wer länger sieht, baut anders.

- Tiefe Laibung
- Warmes Holz,
  geölt
1. Erst die Höhe
2. Dann die Breite

***

Zeile eins\\
Zeile zwei

Siehe [die Zeichnung](https://haus.invalid/a_b) und 3 \\* 4 und snake_case_bleibt.`;

test('Ein Text wird zu Absätzen: Überschriften, Zitat, Aufzählung, Trenner, Verse; die Auszeichnung steht daneben, nicht im Text', () => {
  const b = K.absaetze(TEXT);
  assert.deepEqual(b.map(x => x.art), ['h2', 'p', 'h2', 'zitat', 'zitat', 'punkt', 'punkt', 'punkt', 'punkt', 'trenner', 'p', 'p']);
  assert.deepEqual(b.map(x => x.nr), b.map((_, i) => i));
  assert.equal(b[1].text, 'Ein Fenster ist kein Loch in der Wand. Es ist der Ort, an dem man stehen bleibt.');
  assert.deepEqual(b[1].spannen.map(x => [b[1].text.slice(x.v, x.b), x.art]), [['kein', 'kursiv'], ['stehen bleibt', 'fett']]);
  assert.deepEqual(b.slice(5, 9).map(x => [x.marke, x.text]), [['•', 'Tiefe Laibung'], ['•', 'Warmes Holz, geölt'], ['1.', 'Erst die Höhe'], ['2.', 'Dann die Breite']]);
  assert.equal(b[10].text, 'Zeile eins\nZeile zwei');
  assert.equal(b[11].text, 'Siehe die Zeichnung und 3 * 4 und snake_case_bleibt.');
  assert.deepEqual(b[11].spannen, [{ v: 6, b: 19, art: 'link', href: 'https://haus.invalid/a_b' }]);
  assert.deepEqual(K.gliederung(b), [{ nr: 0, text: 'Vom Warten am Fenster', tief: false }, { nr: 2, text: 'Die Bank', tief: false }]);
  assert.deepEqual([K.absaetze(''), K.absaetze(null), K.absaetze('\n\n \n')], [[], [], []]);
  // Ein Gedankenstrich am Anfang ist noch keine Aufzählung.
  assert.deepEqual(K.absaetze('– sagte er und ging.').map(x => [x.art, x.text]), [['p', '– sagte er und ging.']]);
  // Was als gewöhnlicher Text kommt, bleibt, wie es ist.
  const roh = 'Maß 3*4*5 und [Anm.] und _so_\n\n# keine Überschrift\n\n> kein Zitat';
  assert.deepEqual(K.absaetze(K.alsText(roh)).map(x => [x.art, x.text, x.spannen.length]), [['p', 'Maß 3*4*5 und [Anm.] und _so_', 0], ['p', '# keine Überschrift', 0], ['p', '> kein Zitat', 0]]);
});

test('Als HTML ergibt jeder Absatz wieder genau seinen Text, mit Markierungen quer über Auszeichnungen; nichts daraus wird Code', () => {
  const b = K.absaetze(TEXT + '\n\n<img src=x onerror=alert(1)> & "so" [x](https://a.invalid/"onclick=1)');
  for (const x of b) {
    const marken = [{ id: 'm1', stellen: [{ a: x.nr, v: 2, b: Math.max(3, x.text.length - 2) }] }, { id: 'm2', stellen: [{ a: x.nr, v: 0, b: 5 }], eigen: false, mit: true }];
    assert.equal(ohne(K.html(x)), x.text); assert.equal(ohne(K.html(x, x.text.length > 6 ? marken : [])), x.text, 'Absatz ' + x.nr);
  }
  const h = K.html(b[1], [{ id: 'eins', stellen: [{ a: 1, v: 16, b: 25 }], mit: true }]);
  assert.equal(h, 'Ein Fenster ist <mark class="nb-marke mit" data-marken="eins"><em>kein</em></mark><mark class="nb-marke mit" data-marken="eins"> Loch</mark> in der Wand. Es ist der Ort, an dem man <strong>stehen bleibt</strong>.');
  const boese = K.html(b.at(-1)); assert.doesNotMatch(boese, /<img|"onclick/); assert.match(boese, /&lt;img src=x onerror=alert\(1\)&gt;/);
  // Die eigene Markierung steht vor der geteilten einer Kollegin.
  assert.match(K.html(b[1], [{ id: 'sie', stellen: [{ a: 1, v: 0, b: 11 }], eigen: false }, { id: 'ich', stellen: [{ a: 1, v: 4, b: 11 }] }]), /<mark class="nb-marke andere" data-marken="sie">Ein <\/mark><mark class="nb-marke" data-marken="ich sie">Fenster<\/mark>/);
});

test('Eine Auswahl sitzt selten genau: Ränder ohne Leerzeichen, angeschnittene Wörter ganz, leere Absätze fallen weg', () => {
  const b = K.absaetze('Das Grenzwesen, das keine Grenze hat.\n\nUnd die Brücke.');
  const z = l => K.zitat(K.zurecht(l, b), b);
  assert.equal(z([{ a: 0, v: 6, b: 21 }]), 'Grenzwesen, das keine'.slice(0, 21), 'angeschnitten vorn und hinten');
  assert.equal(z([{ a: 0, v: 3, b: 15 }]), 'Grenzwesen,'); assert.equal(z([{ a: 0, v: 4, b: 14 }]), 'Grenzwesen');
  assert.equal(z([{ a: 1, v: 0, b: 7 }, { a: 0, v: 27, b: 37 }]), 'Grenze hat.\n\nUnd die', 'in der Reihenfolge des Textes');
  assert.deepEqual(K.zurecht([{ a: 0, v: 14, b: 16 }], b), [], 'nur ein Komma ist keine Stelle'); assert.deepEqual(K.zurecht([{ a: 9, v: 0, b: 3 }], b), []);
  assert.equal(K.gueltig([{ a: 0, v: 0, b: 5 }], b), true); for (const x of [[], null, [{ a: 0, v: 5, b: 5 }], [{ a: 0, v: 0, b: 500 }], [{ a: 7, v: 0, b: 1 }], [{ a: 0, v: 0.5, b: 2 }]]) assert.equal(K.gueltig(x, b), false);
});

test('Über eine eigene Markierung hinweg markiert: Es wird eine, und was dazu geschrieben stand, bleibt', () => {
  const m = [{ id: 'b', created_at: '2027-01-02', stellen: [{ a: 0, v: 20, b: 30 }], kommentar: 'zwei', geteilt: true }, { id: 'a', created_at: '2027-01-01', stellen: [{ a: 0, v: 0, b: 12 }], kommentar: 'eins' }, { id: 'c', created_at: '2027-01-03', stellen: [{ a: 1, v: 0, b: 4 }], kommentar: '' }];
  assert.deepEqual(K.verschmelze([{ a: 0, v: 10, b: 22 }], m), { stellen: [{ a: 0, v: 0, b: 30 }], kommentar: 'eins\n\nzwei', geteilt: true, id: 'a', weg: ['b'] });
  assert.deepEqual(K.verschmelze([{ a: 0, v: 13, b: 18 }], m), { stellen: [{ a: 0, v: 13, b: 18 }], kommentar: '', geteilt: false, id: null, weg: [] });
  // Eine zieht die nächste nach.
  const kette = [{ id: 'x', stellen: [{ a: 0, v: 0, b: 10 }] }, { id: 'y', stellen: [{ a: 0, v: 8, b: 20 }] }];
  assert.deepEqual(K.verschmelze([{ a: 0, v: 5, b: 7 }], kette).stellen, [{ a: 0, v: 0, b: 20 }]);
});

test('Der Text wurde verbessert: Die Stelle findet ihre Worte wieder, zuerst nebenan; gibt es sie nicht mehr, sagt sie es', () => {
  const alt = K.absaetze('Eins.\n\nDie Tür ist ein Raum.\n\nDrei.'), neu = K.absaetze('Vorwort.\n\nEins.\n\nDoch die Tür ist ein Raum.\n\nDrei.');
  const stellen = [{ a: 1, v: 4, b: 20 }], marke = { stellen, zitat: K.zitat(stellen, alt) };
  assert.equal(marke.zitat, 'Tür ist ein Raum'); assert.deepEqual(K.verankert(marke, alt), stellen);
  const da = K.verankert(marke, neu); assert.deepEqual(da, [{ a: 2, v: 9, b: 25 }]); assert.equal(K.zitat(da, neu), marke.zitat);
  assert.equal(K.verankert(marke, K.absaetze('Ganz anders.')), null);
  const zwei = { stellen: [{ a: 0, v: 0, b: 5 }, { a: 1, v: 0, b: 3 }], zitat: 'Eins.\n\nDie' }; assert.deepEqual(K.verankert(zwei, neu), null, 'ein Teil fehlt: «Die» gibt es nicht mehr'); assert.deepEqual(K.verankert(zwei, alt), zwei.stellen);
});

test('Verweise von Sofia werden Knöpfe zum Absatz; was es nicht gibt, fällt weg, und ihre Antwort bleibt Text', () => {
  const h = K.antwortHtml('Die **Tiefe**, sagt er [[14]], und später [[16-17]] .\n\n- eins\n- zwei [[99]]\n\n1. erst\n2. dann\n\n<b>nein</b>', 20);
  assert.match(h, /^<p>Die <strong>Tiefe<\/strong>, sagt er <button type="button" class="nb-bezug" data-absatz="13">Absatz 14<\/button>, und später <button type="button" class="nb-bezug" data-absatz="15">Absatz 16–17<\/button>\.<\/p>/);
  assert.match(h, /<ul><li>eins<\/li><li>zwei<\/li><\/ul><ol><li>erst<\/li><li>dann<\/li><\/ol><p>&lt;b&gt;nein&lt;\/b&gt;<\/p>$/);
  assert.deepEqual(K.bezuege('[[3]] und [[5–6]] und [[3]] und [[0]] und [[40]]', 12), [3, 5, 6]); assert.equal(K.antwortHtml(''), '');
  // Mitten im Schreiben ist ein Verweis noch nicht zu Ende: Er blitzt nicht als Klammern auf.
  assert.doesNotMatch(K.antwortHtml('Das steht in [[1', 20), /\[\[/);
});

test('Ein langes Buch: die Gliederung, was um die Stelle steht, und wo die Worte der Frage vorkommen, nie mehr als erlaubt', () => {
  const lang = Array.from({ length: 400 }, (_, i) => (i % 40 ? '' : '## Kapitel ' + i / 40 + '\n\n') + 'Absatz ' + i + ' ' + 'über Wände und Räume '.repeat(12) + (i === 371 ? 'Scheunentor' : '')).join('\n\n'), b = K.absaetze(lang);
  const a = K.auswahl(b, { absatz: 100, frage: 'Was ist mit dem Scheunentor?', hoechstens: 20000 });
  assert.equal(a.ganz, false); const nr = new Set(a.bloecke.map(x => x.nr)); assert.ok(a.bloecke.reduce((n, x) => n + x.text.length, 0) <= 20000);
  assert.ok(nr.has(100) && nr.has(99) && nr.has(104)); assert.ok(a.bloecke.some(x => x.text.includes('Scheunentor')), 'weit weg, aber gefragt'); assert.equal(a.bloecke.filter(x => x.art === 'h2').length, 10);
  assert.deepEqual([...nr], [...nr].sort((x, y) => x - y)); const kurz = K.absaetze(TEXT); assert.deepEqual(K.auswahl(kurz, { absatz: 2 }), { bloecke: kurz, ganz: true });
  assert.ok(Math.abs(K.anteil(b, 200) - .5) < .02); assert.equal(K.anteil(b, 0), 0); assert.equal(K.minuten(2100), 10); assert.equal(K.minuten(3), 1); assert.equal(K.woerter('Ein Satz-Teil, 3 m²'), 4);
});

test('Das Buch geht nach Tagen in Berlin, das Neueste zuerst', () => {
  const l = K.nachTagen([{ am: '2027-01-01T23:30:00Z', n: 1 }, { am: '2027-01-02T09:00:00Z', n: 2 }, { am: '2026-12-31T10:00:00Z', n: 3 }]);
  assert.deepEqual(l.map(x => [x.tag, x.dinge.map(d => d.n)]), [['2027-01-02', [2, 1]], ['2026-12-31', [3]]]);
  assert.equal(K.tagName('2027-01-02', '2027-01-02'), 'Heute, Samstag, 2. Januar'); assert.equal(K.tagName('2027-01-01', '2027-01-02'), 'Gestern, Freitag, 1. Januar'); assert.equal(K.tagName('2026-12-28', '2027-01-02'), 'Montag, 28. Dezember 2026');
  assert.ok(K.findet('Die Tür als Raum', 'raum tür')); assert.ok(!K.findet('Die Tür', 'Wand'));
});

test('Aus einem PDF wird Lesetext: ohne Kopfzeile und Seitenzahl, Zeilen zu Absätzen, getrennte Wörter wieder eins, Anmerkungen am Ende', () => {
  const zeile = (t, y, mehr = {}) => ({ t, x: 60, y, b: 380, h: 10, ...mehr });
  const seite = (nr, zeilen) => ({ breite: 500, hoehe: 700, zeilen: [zeile('Hefte für Baukunst 3', 30, { b: 120, h: 8 }), ...zeilen, zeile(String(nr), 670, { b: 8, x: 246 })] });
  const t = K.ausPdf([
    seite(41, [zeile('Die tiefe Wand', 90, { h: 16, b: 160 }), zeile('Eine Wand ist erst dann eine Wand, wenn man ihr die Schwel-', 130), zeile('le ansieht. Dünne Wände trennen nur. Nord- und Süd-', 144), zeile('seite sind verschieden.', 158, { b: 150 }), zeile('Wer eintritt, soll es merken. Das dauert einen Schritt,', 172, { x: 74, b: 366 }), zeile('mehr nicht, und doch ändert dieser Schritt alles, was', 186), zeile('1 Siehe den Grundriss.', 640, { h: 7.5, b: 110 })]),
    seite(42, [zeile('danach kommt.', 90, { b: 90 }), zeile('Ein neuer Gedanke.', 130, { b: 120 })]), seite(43, [zeile('Schluss.', 90, { b: 50 })])
  ]);
  assert.equal(t, '## Die tiefe Wand\n\nEine Wand ist erst dann eine Wand, wenn man ihr die Schwelle ansieht. Dünne Wände trennen nur. Nord- und Südseite sind verschieden.\n\nWer eintritt, soll es merken. Das dauert einen Schritt, mehr nicht, und doch ändert dieser Schritt alles, was danach kommt.\n\nEin neuer Gedanke.\n\nSchluss.\n\n## Anmerkungen\n\n1 Siehe den Grundriss.');
  assert.equal(K.ausPdf([{ breite: 500, hoehe: 700, zeilen: [] }]), '');
});

test('Aus Word: Überschriften, Aufzählung, kursiv und fett; Sonderzeichen bleiben Zeichen', () => {
  const p = (inhalt, stil = '') => '<w:p><w:pPr>' + stil + '</w:pPr>' + inhalt + '</w:p>', r = (t, zier = '') => '<w:r><w:rPr>' + zier + '</w:rPr><w:t xml:space="preserve">' + t + '</w:t></w:r>';
  const t = K.ausWord('<w:document><w:body>' + p(r('Die Bank'), '<w:pStyle w:val="berschrift1"/>') + p(r('Ein ') + r('Ort', '<w:i/>') + r(' &amp; ') + r('kein', '<w:b/>') + r(' 3*4', '<w:b w:val="0"/>')) + p(r('Holz'), '<w:numPr><w:ilvl w:val="0"/></w:numPr>') + p('') + '</w:body></w:document>');
  assert.equal(t, '## Die Bank\n\nEin *Ort* & **kein** 3\\*4\n\n- Holz'); assert.deepEqual(K.absaetze(t).map(x => x.text), ['Die Bank', 'Ein Ort & kein 3*4', 'Holz']);
});

test('Der Server zählt dieselben Absätze: eine Kopie, Zeichen für Zeichen', () => {
  const lies = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'); assert.equal(lies('supabase/functions/_office/notizbuch-kern.js'), lies('notizbuch-kern.js'));
});

test('Überall eingetragen: Werkzeug, Anleitung, Farben nur aus den Tokens, das Notizbuch der Leitidee bleibt ein anderes',()=>{
  const l=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  assert.match(l('app/office-werkzeug.js'),/'notizbuch\.html'/);assert.match(l('app/shell.js'),/id="officeToolsNotizbuch" aria-label="Mein Notizbuch öffnen"/);assert.match(l('app/office-projects.js'),/officeToolsNotizbuch'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/notizbuch\.html'\)\)/);
  assert.ok(JSON.parse(l('anleitungen.json')).anleitungen.some(a=>a.id==='notizbuch'&&a.pfad==='docs/NOTIZBUCH.md'&&a.gruppe==='entwurf'));assert.deepEqual(l('notizbuch.css').match(/#[0-9a-f]{3,8}\b|rgba?\(/gi)||[],[]);
  const reihe=[...l('notizbuch.html').matchAll(/<script src="\.\/(notizbuch[\w-]*\.js|assistant-window\.js)/g)].map(m=>m[1]);assert.deepEqual(reihe,['assistant-window.js','notizbuch-kern.js','notizbuch-speicher.js','notizbuch-lesen.js','notizbuch-dinge.js','notizbuch-buch.js','notizbuch-sofia.js','notizbuch.js']);
  // Wer liest, vergrößert mit zwei Fingern: Die Seite sperrt das nicht.
  assert.doesNotMatch(l('notizbuch.html'),/maximum-scale|user-scalable/);assert.match(l('docs/NOTIZBUCH.md'),/Das Notizbuch eines Projekts ist ein anderes\./);
});
test('Die Sprache eines Textes steht in seinen kleinen Wörtern; gewählt wird zwischen dreien',()=>{
  assert.deepEqual(Object.keys(K.SPRACHEN),['de','es','en']);for(const [k,t] of [['de','Ein Fenster ist kein Loch in der Wand, es ist ein Ort.'],['es','Una ventana no es un agujero en la pared, es un lugar.'],['en','A window is not a hole in the wall, it is a place.'],['it','La finestra non è un buco nel muro, ma un luogo che si abita.'],['fr','La fenêtre n’est pas un trou dans le mur, elle est un lieu.']])assert.equal(K.spracheVon(t),k,t);
  assert.equal(K.spracheVon('Beton, Glas, Holz'),'de');assert.equal(K.spracheVon('Beton','es'),'es');assert.deepEqual([K.sprachname('es'),K.imSatz('es'),K.sprachname('it')],['Español','Spanisch','Italienisch']);
});
test('Aus Absätzen wird wieder Text, und daraus dieselben Absätze: So kommt eine Übersetzung mit denselben Nummern zurück',()=>{
  const stand=bl=>bl.map(({nr,art,text,marke,spannen})=>[nr,art,text,marke||'',[...spannen].sort((x,y)=>x.v-y.v||y.b-x.b||x.art.localeCompare(y.art))]);
  for(const t of [TEXT,'- a\n- b *kursiv*\n- c','1. eins\n2. zwei **fett**','> Zitat eins\n> weiter\n>\n> Zitat zwei','Ein *kursives [Wort](https://a.example/b_c) mit* Link','Verse  \nmit Umbruch\\\nund noch einer','> Vers  \n> im Zitat','\\# keine Überschrift','1987\\. war ein Jahr','a \\* b \\_ c','***','**[fetter Link](https://x.example)** am Anfang','– Gedankenstrich am Anfang','\\- kein Punkt'])assert.deepEqual(stand(K.absaetze(K.alsRoh(K.absaetze(t)))),stand(K.absaetze(t)),t);
  // Verschlungenes verliert höchstens die Auszeichnung, nie ein Wort und nie eine Nummer.
  let z=7;const zahl=m=>(z=(z*16807)%2147483647)%m,W=['Haus','*Licht*','**Wand**','[Tür](https://t.example/a)','_Maß_','\\*','a*b','c_d','(x)','–','3.','>','Öffnung,'];
  for(let i=0;i<800;i++){const bl=K.absaetze(Array.from({length:1+zahl(5)},()=>['','## ','> ','- ','1. ','### '][zahl(6)]+Array.from({length:1+zahl(8)},()=>W[zahl(W.length)]).join(' ')).join('\n\n')),neu=K.absaetze(K.alsRoh(bl));assert.deepEqual(neu.map(b=>[b.nr,b.art,b.text]),bl.map(b=>[b.nr,b.art,b.text]))}
});
