// Handbuch: alle Anleitungen in einem Buch und im Desktop jedes Projekts (23.12.2026; Gari: «hacer con todos los Anleitungen un “Buch“»).
// Kapitel, Blättern, Suche und Markdown aus anleitung-kern.js, geprüft an den echten Anleitungen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const K=createRequire(import.meta.url)('../anleitung-kern.js'),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const LISTE=JSON.parse(read('anleitungen.json')).anleitungen;

test('Jede Anleitung hat ein Kapitel, einen kurzen Namen und eine Zeile, wozu',()=>{
  const kapitel=new Set(K.GRUPPEN.map(g=>g[0]));
  for(const x of LISTE){assert.ok(kapitel.has(x.gruppe),x.id+': Kapitel '+x.gruppe);assert.ok(x.name&&x.name.length<=60,x.id+': Name');assert.ok(x.kurz&&x.kurz.length<=130&&/[.!]$/.test(x.kurz),x.id+': eine Zeile');assert.ok(typeof x.worte==='string',x.id)}
  assert.equal(new Set(LISTE.map(x=>x.name)).size,LISTE.length,'kein Name zweimal');assert.equal(new Set(LISTE.map(x=>x.id)).size,LISTE.length);
  // Die Reihenfolge der Liste ist die des Buchs: Kapitel stehen beisammen.
  const folge=LISTE.map(x=>x.gruppe).filter((g,i,l)=>g!==l[i-1]);assert.deepEqual(folge,K.GRUPPEN.map(g=>g[0]).filter(g=>folge.includes(g)));
});

test('Kapitel und Nummern: Eine Suche ändert die Nummern nicht; Blättern geht über Kapitel hinweg',()=>{
  const l=[{id:'a',gruppe:'anfang',titel:'A',pfad:'a.md'},{id:'b',gruppe:'anfang',titel:'B',name:'Kurz',pfad:'b.md'},{id:'c',gruppe:'kosten',titel:'Straße und Höhe',pfad:'c.md',kurz:'Beträge.'},{id:'d',titel:'Ohne Kapitel',pfad:'d.md'}];
  assert.deepEqual(K.kapitel(l).map(g=>[g.nr,g.titel,g.eintraege.map(x=>x.nr)]),[[1,'Anfangen',['1.1','1.2']],[2,'Kosten und Vergabe',['2.1']],[3,'Weitere',['3.1']]]);
  assert.deepEqual(K.suche(l,'strasse hohe').map(x=>x.id),['c']);assert.deepEqual(K.suche(l,'kosten').map(x=>x.id),['c'],'auch das Kapitel zählt');assert.equal(K.suche(l,'  ').length,4);
  assert.deepEqual(K.kapitel(l,K.suche(l,'beträge')).map(g=>g.eintraege.map(x=>x.nr)),[['2.1']]);
  const n=K.nachbarn(l,'c');assert.equal(n.davor.id,'b');assert.equal(n.danach.id,'d');assert.equal(n.hier.kapitel.titel,'Kosten und Vergabe');assert.equal(K.nachbarn(l,'a').davor,null);assert.equal(K.nachbarn(l,'x'),null);assert.equal(K.name(l[1]),'Kurz');
});

test('Fundstellen im Text: zuerst, wo es in der Überschrift steht, mit einem Auszug um das Wort',()=>{
  const a=[{id:'x',name:'X',titel:'Allgemeines',text:'Wer eine Rechnung schreibt, '+'prüft zuerst den Stand des Projekts und dann die Zahlen. '.repeat(6)},{id:'y',name:'Y',titel:'Rechnung erfassen',text:'Datum und Betrag.'},{id:'z',name:'Z',titel:'Ganz anderes',text:'Nichts davon.'}];
  const s=K.stellen(a,'rechnung');assert.deepEqual(s.map(x=>x.id),['y','x']);assert.match(s[1].auszug,/^Wer eine Rechnung .* …$/);assert.ok(s[1].auszug.length<=176);
  assert.deepEqual(K.stellen(a,'re'),[],'zwei Buchstaben sagen nichts');assert.deepEqual(K.stellen(a,'rechnung betrag').map(x=>x.id),['y']);assert.equal(K.stellen(a,'rechnung',1).length,1);
});

test('Markdown: Listen, Tabellen und Verweise werden Seiten; fremdes HTML und fremde Verweise nicht',()=>{
  const l=[{id:'austausch',titel:'Austausch, lang',name:'Austausch',pfad:'docs/AUSTAUSCH.md'}];
  const r=K.lies('# Titel\nVorspann mit <script>alert(1)</script>.\n\n## Erster Teil\n- eins\n  - tiefer\n- zwei\n\n| A | B |\n| --- | --- |\n| 1 | **2** |\n\nSiehe `docs/AUSTAUSCH.md#versand` und [böse](javascript:alert(1)).\n\n## Technik\nfür Entwickler\n',l);
  assert.equal(r.titel,'Titel');assert.match(r.vorspann,/&lt;script&gt;/);assert.equal(r.abschnitte.length,1);assert.equal(r.abschnitte[0].id,'erster-teil');
  const h=r.abschnitte[0].html;assert.match(h,/<ul class="a-liste"><li>eins<ul><li>tiefer<\/li><\/ul><\/li><li>zwei<\/li><\/ul>/);assert.match(h,/<td>1<\/td><td><strong>2<\/strong><\/td>/);
  assert.match(h,/<a href="\.\/anleitung\.html\?id=austausch#versand">Austausch<\/a>/);assert.doesNotMatch(h,/javascript:/);assert.match(h,/böse/);assert.equal(r.technik[0].titel,'Technik');
});

test('Alle geschriebenen Anleitungen werden sauber gelesen, und jeder Verweis zwischen ihnen trifft eine Stelle',()=>{
  const anker=new Map(LISTE.map(x=>{const t=read(x.pfad);if(/\.html$/.test(x.pfad))return [x.id,new Set([...t.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]))];
    const r=K.lies(t,LISTE);return [x.id,new Set([...r.abschnitte.map(a=>a.id),...[...(r.vorspann+r.abschnitte.map(a=>a.html).join('')).matchAll(/ id="([^"]+)"/g)].map(m=>m[1])])]}));
  for(const x of LISTE.filter(x=>/\.md$/.test(x.pfad))){
    const r=K.lies(read(x.pfad),LISTE),alles=r.vorspann+r.abschnitte.map(a=>a.html).join('\n'),text=alles.replace(/<(pre|code)>[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,'');
    assert.ok(r.titel,x.pfad);assert.ok(r.abschnitte.length>=2,x.pfad+': Abschnitte für das Team');assert.doesNotMatch(text,/\*\*|\]\(|^\s*\|/m,x.pfad+': Markdown bleibt nicht stehen');
    for(const m of alles.matchAll(/href="\.\/anleitung\.html\?id=([\w-]+)(?:#([^"]+))?"/g)){assert.ok(anker.has(m[1]),x.pfad+' → '+m[1]);if(m[2])assert.ok(anker.get(m[1]).has(decodeURIComponent(m[2])),x.pfad+' → '+m[1]+'#'+m[2])}
    for(const m of alles.matchAll(/href="\.\/([A-Za-z0-9_-]+\.html)/g))assert.ok(existsSync(new URL('../'+m[1],import.meta.url)),x.pfad+' → '+m[1]);
  }
});
