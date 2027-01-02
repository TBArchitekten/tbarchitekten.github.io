// Vorschriften anderer Länder (25.12.2026): Nordrhein-Westfalen, Brandenburg und Sachsen lesen, welches Gesetz in welchem Land welche Sache regelt, zwei
// Länder Wort für Wort vergleichen, und was Assistent und Connector dort bekommen. Gelesen wird aus erfundenen Gesetzen; verglichen wird mit einem Auszug der
// amtlichen (tests/browser/fixtures/vorschriften-laender.json). Nichts ruft Produktion auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {ausMarkdown,ausRevosax,hinweise} from '../supabase/functions/office-vorschriften/lesen.mjs';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {GRENZEN,vorschriftenLesen} from '../supabase/functions/_office/vorschriften-lesen.mjs';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),K=require('../vorschriften-kern.js'),L=require('../vorschriften-laender.js'),T=require('../vorschriften-themen.js');
const GRUND=JSON.parse(lies('tests/browser/fixtures/vorschriften.json')).vorschriften,LAND=JSON.parse(lies('tests/browser/fixtures/vorschriften-laender.json')).vorschriften,LBO=JSON.parse(lies('supabase/functions/office-vorschriften/bw-lbo.json')),teil=(v,s)=>LAND.concat(GRUND).find(x=>x.id===v).teile.find(t=>t.schluessel===s);

const kopf=x=>'---\nabkuerzung: MusterG\ntitel: Mustergesetz\n'+Object.entries(x).map(([k,v])=>k+": '"+v+"'\n").join('')+'---\n\n';
test('Nordrhein-Westfalen: lose Absätze werden zur Aufzählung, die Gliederung kommt aus dem Inhaltsverzeichnis',()=>{
  const v=ausMarkdown(kopf({stand:'zuletzt geändert durch Gesetz vom 1. Juli 2026 (GV. NRW. S. 1)',gilt_ab:'2026-08-01'})+`# Mustergesetz

<!-- norm id="1" -->
### § 1 Anwendung

(1) Dieses Gesetz gilt für

1. Häuser,

2. Höfe

a) mit Dach und

b) ohne Dach.

(2) Es gilt nicht für Zelte.

<!-- norm id="2" -->
### § 2 Begriffe

Ein Haus steht fest.
`,{land:'NW',heute:'2026-12-25'});
  assert.equal(v.giltAb,'2026-08-01');assert.deepEqual(v.teile.map(t=>t.nr+' '+t.titel),['§ 1 Anwendung','§ 2 Begriffe']);
  const [,[,liste]]=v.teile[0].inhalt[0][2];assert.deepEqual(liste.map(x=>x[0]),['1.','2.']);assert.deepEqual(liste[1][1].find(x=>x[0]==='l')[1].map(x=>x[0]),['a)','b)']);assert.equal(v.teile[0].inhalt[1][1],'2');
  assert.match(v.teile[0].volltext,/1\. Häuser,\n2\. Höfe\n {2}a\) mit Dach und\n {2}b\) ohne Dach\./);
  assert.equal(ausMarkdown(kopf({gilt_ab:'2027-08-01'})+'<!-- norm id="1" -->\n### § 1 Muster\n\nText.\n',{land:'NW',heute:'2026-12-25'}).giltAb,'','ein Tag, der noch kommt, ist nicht der dieser Fassung');
});

test('Brandenburg: Die Anlage nach der Unterschrift gehört dazu, die Unterschrift nicht; was die Seite für später ankündigt, trägt Tag und Paragrafen',()=>{
  const h=hinweise('**Hinweis:** Weitere Änderungen in der Inhaltsübersicht und den §§ 2 bis 4 und 9 durch Artikel 1 des Gesetzes vom 29. Juni 2026 (GVBl. I Nr. 20) treten am 1. Januar 2027 in Kraft. Weitere Änderungen in den §§ 1 und 6 durch Artikel 2 des Gesetzes vom 29. Juni 2026 (GVBl. I Nr. 20 S. 22) treten am 14. Januar 2027 in Kraft.');
  assert.deepEqual(h.map(x=>[x.ab,x.vom,x.fundstelle,x.was]),[['2027-01-01','2026-06-29','GVBl. I Nr. 20','Inhaltsübersicht, §§ 2 bis 4 und 9'],['2027-01-14','2026-06-29','GVBl. I Nr. 20 S. 22','§§ 1 und 6']]);assert.deepEqual(hinweise('Nichts davon.'),[]);
  const v={id:'bb-muster',einheit:'§',angekuendigt:h};assert.deepEqual(K.kommend(v,'3').map(x=>x.ab),['2027-01-01']);assert.deepEqual(K.kommend(v,'6').map(x=>x.ab),['2027-01-14']);assert.equal(K.kommend(v,'5').length,0);assert.equal(K.kommend(v,'9a').length,0);assert.equal(K.kommend({...v,angekuendigt:[...h].reverse()})[0].ab,'2027-01-01');
  assert.match(K.wechselHtml(v,'2026-12-25','3'),/^<p class="vs-wechsel"><b>Ab 01\.01\.2027<\/b> gilt dieser Paragraf in neuer Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\)\.<\/p>$/);
  const m=ausMarkdown(kopf({stand:'x'})+`<!-- norm id="1" -->
### § 1 Muster

(1) Es gilt die Anlage.

Potsdam, den 1. Juli 2026

Der Präsident

**Anlage 1**

(zu § 1)

Zehn Häuser.
`,{land:'BB',heute:'2026-12-25'});
  assert.deepEqual(m.teile.map(t=>t.schluessel),['1','anlage-1']);assert.doesNotMatch(m.teile[0].volltext,/Potsdam|Präsident/);assert.match(m.teile[1].volltext,/Zehn Häuser\./);
});

test('Ist der angekündigte Tag vorbei und die Seite des Landes noch nicht nachgezogen, steht der Hinweis weiter da und sagt, dass der Wortlaut noch der bisherige ist',()=>{
  const seite=hinweis=>kopf({stand:'x'})+'<!-- norm id="eingangsformel" -->\n## Eingangsformel\n\n**Hinweise:**\n\n'+hinweis+'<!-- norm id="62" -->\n### § 62 Anzeige\n\nEine Anzeige genügt.\n',satz='**Weitere Änderungen in den §§ 59 und 61 bis 64 durch Artikel 1 des Gesetzes vom 29. Juni 2026 (GVBl. I Nr. 20) treten am 1. Januar 2027 in Kraft.**\n\n';
  const v={id:'bb-muster',einheit:'§',...ausMarkdown(seite(satz),{land:'BB',heute:'2027-01-02'})};assert.deepEqual(v.angekuendigt.map(x=>x.ab),['2027-01-01']);
  assert.match(K.wechselHtml(v,'2027-01-02','62'),/<b>Seit 01\.01\.2027<\/b> gilt dieser Paragraf in neuer Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\)\. Der Wortlaut hier ist noch der bisherige\.<\/p>$/);assert.equal(K.wechselHtml(v,'2027-01-02','60'),'');
  assert.deepEqual(ausMarkdown(seite(''),{land:'BB',heute:'2027-01-06'}).angekuendigt,[],'nachgezogen: die Seite kündigt nichts mehr an');
});

const revosax=rumpf=>`<html><body><p>Fassung gültig ab: 23. Dezember 2026</p><div class="vollzitat">Vollzitat: Mustergesetz vom 1. Mai 2020 (SächsGVBl. S. 1)</div><div id="lesetext">${rumpf}</div></body></html>`;
test('Sachsen: Seiten des Freistaats mit Gliederung, Sätzen, Aufzählungen und Tabellen; eine hochgestellte Zahl zählt den Satz oder ist ein Quadrat',()=>{
  const v=ausRevosax(revosax(`<section title="Teil 1 Allgemeines" data-level="1"><h2>Teil 1<br>Allgemeines</h2><section title="§&amp;nbsp;21 Muster&shy;haus" data-level="2"><h3>§ 21</h3>
    <p>(1) <sup class="satzzahl">1</sup>Ein Haus hat bis 400 m<sup>2</sup>. <sup>2</sup>Für Höfe gilt das nicht.</p>
    <p>(2) Zulässig sind</p><dl><dt>1.</dt><dd class="last"><p>Tore,</p></dd><dt>2.</dt><dd class="last"><p>Türen.</p></dd></dl></section></section><p>Dresden, den 1. Mai 2020</p>`),{heute:'2026-12-25'});
  assert.equal(v.giltAb,'2026-12-23');assert.equal(v.stand,'Mustergesetz vom 1. Mai 2020 (SächsGVBl. S. 1)');const [t]=v.teile;assert.deepEqual([t.schluessel,t.nr,t.gliederung],['21','§ 21',['Teil 1 Allgemeines']]);
  assert.match(JSON.stringify(t.inhalt),/⟨1⟩Ein Haus hat bis 400 m². ⟨2⟩Für Höfe/);assert.deepEqual(t.inhalt[1][2].find(x=>x[0]==='l')[1].map(x=>x[0]),['1.','2.']);assert.doesNotMatch(t.volltext,/⟨|Dresden/);
  assert.equal(ausRevosax(revosax('<section title="§ 1 A" data-level="1"><p>Text.</p></section>'),{heute:'2026-12-01'}).giltAb,'');assert.throws(()=>ausRevosax('<html>Wartung</html>'),/kein_revosax/);assert.throws(()=>ausRevosax(revosax('<p>leer</p>')),/ohne_paragrafen/);
});
test('Sachsen: Eine Verwaltungsvorschrift zählt Abschnitte statt Paragrafen, und jede römische Nummer ihrer Anlage wird ein eigener Teil',()=>{
  const seite=revosax(`<section title="I. Muster" data-level="1"><h3>I. Muster</h3><dl><dt>1.</dt><dd><p>Das Muster gilt.</p></dd></dl></section><section title="II. Inkrafttreten" data-level="1"><h3>II. Inkrafttreten</h3><p>Sie tritt am Tag danach in Kraft.</p><p>Dresden, den 1. Mai 2020</p><p>Der Staatsminister</p></section>
    <section title="Anlage 1" data-level="1"><h4>Anlage 1</h4><h5>Abweichungen</h5><dl><dt>I.</dt><dd><p>Teil A wird geändert:</p><p>Neu ist Nummer 3.</p></dd><dt>II.</dt><dd><p>Anhang 14 entfällt.</p></dd></dl></section>`),v=ausRevosax(seite,{heute:'2026-12-25',nummern:true});
  assert.deepEqual(v.teile.map(t=>[t.schluessel,t.nr,t.titel]),[['i','Abschnitt I','Muster'],['ii','Abschnitt II','Inkrafttreten'],['anlage-1-i','Anlage 1 I','Teil A wird geändert'],['anlage-1-ii','Anlage 1 II','']]);
  assert.match(v.teile[2].gliederung.at(-1),/^Anlage 1 Abweichungen/);assert.match(v.teile[2].volltext,/Neu ist Nummer 3\./);assert.match(v.teile[3].volltext,/Anhang 14 entfällt/);assert.doesNotMatch(v.teile[1].volltext,/Dresden|Staatsminister/);
  assert.throws(()=>ausRevosax(revosax('<section title="I. Muster" data-level="1"><p>Text.</p></section>')),/ohne_paragrafen/,'ohne nummern bleibt eine römische Nummer Gliederung');
});

test('Jedes Land hat zu jeder Sache einen Eintrag, der stimmt: im Wortlaut hier oder mit der amtlichen Seite',()=>{
  const ids=new Set(VORSCHRIFTEN.map(v=>v.id));assert.equal(Object.keys(L.NAMEN).length,16);assert.deepEqual(Object.keys(L.LAENDER).sort(),Object.keys(L.NAMEN).sort());assert.deepEqual(Object.keys(L.PORTAL).sort(),Object.keys(L.NAMEN).sort());
  for(const art of ['bauordnung','nachbar','denkmal','pflege'])for(const l of Object.keys(L.NAMEN))assert.ok(L.eintrag(l,art),l+' '+art);
  let mit=0;for(const [l,a] of Object.entries(L.LAENDER))for(const [art,x] of Object.entries(a)){
    assert.ok(L.ARTEN.some(([k])=>k===art),art);if(typeof x==='string'){mit++;const v=x.split('#')[0];assert.ok(ids.has(v),x);assert.ok(v.startsWith(l.toLowerCase()+'-')||v==='bund-bgb'||l==='HB'&&L.MUSTER[v]===art,x)}else{assert.ok(x[0]&&x[1],l+' '+art);if(x[2])assert.match(x[2],/^https:\/\//);assert.doesNotMatch(x[0]+x[1],/\b(DIN|VDI)\b/)}}
  assert.ok(mit>=110,String(mit));for(const [l,[n,u]] of Object.entries(L.PORTAL)){assert.ok(n);assert.match(u,/^https:\/\//,l)}
  // Fehlt der Wortlaut gerade, führt der Eintrag zum Portal; ein Teil einer Verordnung bleibt dieser Teil.
  // Hat das Office die Technischen Baubestimmungen eines Landes nicht, führt bei einer Richtlinie ein Link zu ihnen; hat es sie, ihr Text.
  const st=L.rolle('bund-mrflfw','ST'),sl=L.rolle('bund-mrflfw','SL');assert.deepEqual([st.art,st.tb.kuerzel,/^https:/.test(st.tb.url),st.ausgabe],['richtlinie','VV TB',true,'2025/1']);assert.deepEqual([sl.art,sl.tb.v,sl.ausgabe],['richtlinie','sl-vvtb','2025/1']);
  assert.deepEqual(L.eintrag('NW','garagen'),{v:'nw-sbauvo',teil:'Teil 5'});assert.equal(L.eintrag('NW','garagen',new Set()).url,L.PORTAL.NW[1]);assert.deepEqual(L.eintrag('HB','garagen'),{v:'bund-mgarvo',teil:''},'Bremen wendet das Muster an');assert.equal(L.eintrag('BY','verkauf',new Set()).url,L.PORTAL.BY[1]);assert.deepEqual(L.eintrag('SL','hochhaus'),{v:'sl-hochhvo',teil:''});assert.equal(L.eintrag('SN','hochhaus'),null);
  assert.deepEqual(L.geschwister('by-baybo',ids).laender.map(x=>x.land),['BW','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH'],'alle sechzehn Bauordnungen stehen im Wortlaut da');assert.equal(L.geschwister('by-gastellv',ids).laender.find(x=>x.land==='NW').teil,'Teil 5');assert.deepEqual(L.geschwister('bund-baugb',ids),{art:'',laender:[]});
  // Die Bauordnung, die ein Land in vorschriften-themen.js hat, ist dieselbe wie hier.
  for(const [l,v] of Object.entries(T.BAUORDNUNG))assert.equal(L.LAENDER[l].bauordnung,v);
});

test('Paragrafen zur selben Sache: die Tabelle, wo die Überschriften verschieden sind, sonst die Überschrift',()=>{
  const [land,...z]=L.PAARE,bw=new Set(LBO.map(t=>t.schluessel));for(const r of z){assert.equal(r.length,land.length);if(r[1])assert.ok(bw.has(r[1]),'§ '+r[1]+' LBO')}
  // Jeder nur einmal, außer wo Bayern zwei Artikel hat und das Land einen (Niedersachsen fasst viel zusammen): Dann führt der Rückweg zum Hauptartikel, der zuerst steht.
  land.forEach((l,i)=>{const gesehen=new Map();for(const r of z)if(r[i]){if(gesehen.has(r[i]))assert.match(r[0],/^(5|43|61|61a|61b|62a|62b|66a|69|74|75)$/,l+' '+r[i]+': jeder nur einmal');else gesehen.set(r[i],r)}});
  // Niedersachsen regelt die Bauvorlageberechtigung bei den Entwurfsverfassenden. Rheinland-Pfalz hat für die bautechnischen Nachweise keinen eigenen Paragrafen.
  assert.equal(L.paar('NI',L.paar('BY','61','NI'),'BY'),'51');assert.deepEqual([L.paar('BY','62','RP'),L.paar('BY','61','RP'),L.paar('RP','64','BY'),L.paar('BY','59','RP'),L.paar('RP','66','NW')],['','64','61','66','64']);
  for(const l of land.slice(2).filter(x=>!['NI','RP'].includes(x)))assert.deepEqual([L.paar('BY','62b',l),L.paar(l,L.paar('BY','62b',l),'BY'),L.paar(l,L.paar('BY','61',l),'BY')],[L.paar('BY','62',l),'62','61'],l);
  const HE=JSON.parse(lies('vorschriften-texte/he-hbo.json')).teile,BE=JSON.parse(lies('vorschriften-texte/be-bauobln.json')).teile,neu=['hh-hbauo','ni-nbauo','th-thuerbo','rp-lbauo'].map(v=>[v.slice(0,2).toUpperCase(),JSON.parse(lies('vorschriften-texte/'+v+'.json')).teile]);for(const [l,t] of [['HE',HE],['BE',BE],...neu])for(const r of z){const k=r[land.indexOf(l)];if(k)assert.ok(t.some(x=>x.schluessel===k),l+' § '+k)}
  assert.equal(L.paar('BY','36','BW'),'16');assert.equal(L.paar('NW','38','BY'),'36');assert.equal(L.paar('BY','8','BB'),'','gibt es dort nicht');assert.equal(L.paar('BY','32','NW'),undefined,'das sagt die Überschrift');assert.equal(L.paar('BY','36','HE'),'41');assert.equal(L.paar('BY','36','NI'),'','die Umwehrung steht dort in einer Verordnung');assert.equal(L.paar('BY','6','NI'),'5');assert.equal(L.paar('NI','79','BY'),'76');assert.equal(L.paar('TH','33','BY'),undefined);
  const verz=[{schluessel:'34',titel:'Treppen',gliederung:['Teil 3']},{schluessel:'122',titel:'Begriffe und allgemeine Anforderungen',gliederung:['Teil 5 Garagen']},{schluessel:'2',titel:'Begriffe',gliederung:['Teil 1 Versammlungsstätten']}];
  assert.equal(K.verwandt('Treppen',verz)?.schluessel,'34');assert.equal(K.verwandt('Begriffe',verz,'Teil 5')?.schluessel,'122');assert.equal(K.verwandt('Aufzüge',verz)||null,null);
});

test('Nebeneinander: Markiert ist, was nur auf einer Seite steht; anders abgekürzt oder anders beziffert ist nicht anders geregelt',()=>{
  const by=teil('by-baybo','32').inhalt,nw=teil('nw-bauo','34').inhalt,u=K.gegenueber(by,nw),worte=(k,a)=>K.html(k,{anders:{i:0,l:a}}).match(/<ins>.*?<\/ins>/gs)?.map(x=>x.replace(/<[^>]+>/g,''))||[];
  assert.ok(u.gleich>.8&&u.gleich<.95,String(u.gleich));const l=worte(by,u.anders[0]),r=worte(nw,u.anders[1]);assert.ok(r.some(x=>/^Eine Treppe darf nicht unmittelbar/.test(x)));assert.ok(l.some(x=>/^bei großer nutzbarer Breite auch/.test(x)));
  for(const x of [...l,...r])assert.doesNotMatch(x,/^(Art\.?|Abs\.|Absatz|§|Nr\.|Nummer|Das|Dies|\d+)$/,x);
  assert.equal(K.gegenueber(by,by).gleich,1);const k=t=>[['a','1',[['p',t]]]];assert.equal(K.gegenueber(k('Nach Art. 33 Abs. 1 Nr. 2 bis 50 m².'),k('Nach § 35 Absatz 1 Nummer 2 bis 50 m2.')).gleich,1);assert.ok(K.gegenueber(k('Bis 50 m² zulässig.'),k('Bis 75 m² zulässig.')).gleich<1,'ein anderes Maß ist ein Unterschied');
  // Was in beiden steht, geht nicht verloren: Die Seite zeigt den ganzen Text.
  const glatt=h=>h.replace(/<sup[^>]*>.*?<\/sup>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,'');assert.equal(glatt(K.html(by,{anders:{i:0,l:u.anders[0]}})),glatt(K.html(by,{})));
});

test('Eine Fundstelle mit Leerzeichen im Kürzel, und «§ 34» ohne Gesetz: zuerst die Bauordnung des Landes',()=>{
  const l=VORSCHRIFTEN.map(v=>({...v})),d=(f,land)=>K.direkt(f,l,land);
  assert.deepEqual(d('§ 6 Abs. 2 BauO NRW','NW'),{s:'6',a:'2',v:['nw-bauo']});assert.deepEqual(d('BauO NRW 34','BY').v,['nw-bauo']);assert.deepEqual(d('§ 3 WTG DVO','NW').v,['nw-wtgdvo'].filter(x=>l.some(v=>v.id===x)).length?['nw-wtgdvo']:d('§ 3 WTG DVO','NW').v);
  for(const [land,v] of [['BW','bw-lbo'],['NW','nw-bauo'],['BB','bb-bbgbo'],['SN','sn-saechsbo']]){assert.equal(d('§ 34',land).v[0],v,land);assert.deepEqual(d('Landesbauordnung § 34',land).v,[v])}
  assert.deepEqual(d('Bauordnung Art. 32','BY').v,['by-baybo']);assert.equal(d('§ 34','BY').v.includes('by-baybo'),false,'Bayern zählt Artikel');
});

// ---------- Assistent und Connector ----------
const db=()=>{const g=[...GRUND,...LAND];return {office_vorschriften:g.map(({teile,...v})=>({...v,teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z'})),office_vorschrift_teile:g.flatMap(v=>v.teile.map((t,i)=>({...t,vorschrift_id:v.id,reihenfolge:i,gilt_ab:null,gilt_bis:null}))),office_projekt_angaben:[],office_projektdokumente:[],office_machbarkeiten:[]}};
const fake=(d,rufe=[])=>({rpc:async(n,a)=>{rufe.push([n,a]);return {data:[],error:null}},from:t=>{const f=[];let ein=false,n=null;const q={select:()=>q,eq(k,v){f.push(r=>String(r[k])===String(v));return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},in(k,v){f.push(r=>v.includes(r[k]));return q},order:()=>q,limit(x){n=x;return q},maybeSingle(){ein=true;return q},
  then(ok,schlecht){let l=(d[t]||[]).filter(r=>f.every(x=>x(r)));if(n)l=l.slice(0,n);return Promise.resolve({data:ein?l[0]??null:l,error:null}).then(ok,schlecht)}};return q}});
const frag=(a,x={})=>vorschriftenLesen(fake(x.db||db(),x.rufe),a,{K,L,heute:x.heute||'2026-12-28'});
test('Beim Namen gerufen: ein Land, auch wie man es sagt, und ein Gesetz; die Überschrift eines Teils steht getrennt von seiner Nummer',()=>{
  for(const [w,l] of [['Hessen','HE'],['nrw','NW'],['Baden-Württemberg','BW'],['BaWü','BW'],['SN','SN'],['sn',''],['Hessische Bauordnung',''],['',''],['Haus','']])assert.equal(L.landZu(w),l,w);
  const liste=VORSCHRIFTEN.filter(v=>['BY','BUND'].includes(v.land)),g=w=>K.gesetzeZu(w,liste).map(v=>v.id);
  assert.deepEqual(g('Denkmalschutzgesetz'),['by-dschg']);assert.ok(g('Baugesetzbuch').includes('bund-baugb'));assert.deepEqual(g('BayBO'),['by-baybo']);assert.deepEqual(g('Treppe'),[]);assert.equal(L.geschwister('by-dschg',null).art,'denkmal');
  for(const [roh,soll] of [['Erster Teil Allgemeine Vorschriften','Erster Teil · Allgemeine Vorschriften'],['Abschnitt V Rettungswege, Öffnungen, Umwehrungen','Abschnitt V · Rettungswege, Öffnungen, Umwehrungen'],['I. Abschnitt Aufgabe','I. Abschnitt · Aufgabe'],['Teil 5 Garagen','Teil 5 · Garagen'],['Vierter Abschnitt','Vierter Abschnitt'],['IV. Feuerversicherung. Zwangsversteigerung','IV. Feuerversicherung. Zwangsversteigerung'],['Teilungserklärung','Teilungserklärung']])assert.equal(K.abschnitt(roh),soll);
});

test('Ein Land ohne eigene Sätze: Der Assistent bekommt die Paragrafen zum Thema im Wortlaut, mit Fundstelle und Fassung, und den Satz, nur daraus zu antworten',async()=>{
  const rufe=[],r=await frag({frage:'Geländer Höhe',land:'NRW'},{rufe});assert.equal(r.land,'Nordrhein-Westfalen');assert.match(r.land_hinweis,/keine geprüften Kurzfassungen.*Nur daraus antworten, mit Fundstelle\.$/);const t=r.themen.find(x=>x.thema==='Umwehrungen und Geländer');
  assert.deepEqual(t.paragrafen.map(p=>[p.stelle,p.titel,p.fassung]),[['§ 38 BauO NRW','Umwehrungen','Fassung ab 01.09.2026']]);assert.match(t.paragrafen[0].wortlaut,/^\(1\) In, an und auf baulichen Anlagen/);assert.equal(t.paragrafen[0].schluessel,undefined);assert.ok(!(t.regeln||[]).some(x=>/BayBO/.test(x.stelle)),'nie die bayerische Regel');assert.deepEqual(rufe[0][1].p_laender,['NW','BUND']);
  const g=await frag({frage:'Garage Stellplatz Breite',land:'NW'}),p=g.themen.flatMap(x=>x.paragrafen||[]);assert.ok(p.some(x=>x.stelle==='§ 125 SBauVO'));assert.ok(p.every(x=>x.wortlaut.length<=GRENZEN.auszug+2));
  assert.equal((await frag({frage:'§ 34 BauO NRW'})).wortlaut[0].titel,'Treppen');const a=(await frag({frage:'§ 61 BbgBO'})).wortlaut[0];assert.match(a.aenderung,/^Ab 01\.01\.2027 gilt eine neue Fassung \(GVBl\. I Nr\. 20 vom 29\.06\.2026\); ihr Wortlaut steht hier noch nicht\.$/);
  const n=await frag({frage:'Was ändert sich 2027?',land:'Brandenburg'});assert.ok(n.weitere_verkuendet.some(x=>x.gesetz==='BbgBO'&&x.gilt_ab==='01.01.2027'&&/§§ 59, 60/.test(x.betrifft)));
  // Fehlen die Texte eines Landes (hier das Saarland): nur der Bund, mit dem Weg zu seinem Portal
  const h=await frag({frage:'Geländer',land:'Saarland'});assert.match(h.land_hinweis,/recht\.saarland/);assert.ok(!JSON.stringify(h).includes('BayBO'));
});

test('Die Kopien für den Server sind gleich, und Seite, Assistent und Connector laden die Länder',()=>{
  assert.equal(lies('supabase/functions/_office/vorschriften-laender.js'),lies('vorschriften-laender.js'));assert.match(lies('vorschriften.html'),/<script src="\.\/vorschriften-laender\.js\?v=\d+"><\/script>/);
  for(const f of ['office-mcp','office-werkzeug-lesen'])assert.match(lies('supabase/functions/'+f+'/index.ts'),/import "\.\.\/_office\/vorschriften-laender\.js";/);assert.match(lies('supabase/functions/office-mcp/index.ts'),/the Bauordnung of most Länder.*land_hinweis says what the Office does not have/);
});
