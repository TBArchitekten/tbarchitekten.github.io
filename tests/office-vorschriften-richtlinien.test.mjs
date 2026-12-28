// Richtlinien, Technische Baubestimmungen, Muster, VOB und DSGVO (25.12.2026): die Texte aus den amtlichen PDFs (vorschriften-texte/, vorschriften-bilder/) sind
// vollständig und passen in die Datenbank, ihre Verweise führen an eine Stelle, die es gibt, und es steht dabei, was sie in welchem Land gelten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN,ARGEBAU} from '../supabase/functions/office-vorschriften/quellen.mjs';
import {ausAblage,seitentext,volltext} from '../supabase/functions/office-vorschriften/lesen.mjs';
import {vorschriftenLesen} from '../supabase/functions/_office/vorschriften-lesen.mjs';
const require=createRequire(import.meta.url),K=require('../vorschriften-kern.js'),V=require('../vorschriften-verweis.js'),L=require('../vorschriften-laender.js'),{THEMEN}=require('../vorschriften-themen.js'),wo=n=>new URL('../'+n,import.meta.url),lies=n=>JSON.parse(fs.readFileSync(wo(n),'utf8'));
const ABLAGE=VORSCHRIFTEN.filter(v=>v.art==='ablage'),TEXTE=new Map(ABLAGE.map(v=>[v.id,ausAblage(lies('vorschriften-texte/'+v.quelle))])),KOPF=new Map(VORSCHRIFTEN.map(v=>[v.id,K.kopf({...v,stand:TEXTE.get(v.id)?.stand||'',gilt_ab:TEXTE.get(v.id)?.giltAb||null})]));
const texte=function*(k){for(const x of k){if(x[0]==='a')yield*texte(x[2]);else if(x[0]==='l')for(const [z,n] of x[1]){yield z;yield*texte(n)}else if(x[0]==='p'||x[0]==='f')yield x[1];else if(x[0]==='t')for(const r of [...x[1],...x[2]])for(const c of r)yield c[0];else if(x[0]==='b'){yield x[2]||'';yield x[3]||''}}};
const bilder=function*(k){for(const x of k){if(x[0]==='a')yield*bilder(x[2]);else if(x[0]==='l')for(const [,n] of x[1])yield*bilder(n);else if(x[0]==='b')yield x}};

test('Jeder Text der Ablage gehört zu einer Quelle, passt in die Datenbank und nennt seine Ausgabe',()=>{
  assert.deepEqual(fs.readdirSync(wo('vorschriften-texte')).sort(),ABLAGE.map(v=>v.quelle).sort());assert.ok(ABLAGE.length>=26);
  assert.deepEqual([...K.ABLAGE].sort(),ABLAGE.map(v=>v.id).sort());
  for(const [id,g] of TEXTE){
    assert.ok(g.stand.length>10&&g.stand.length<=600,id);assert.match(g.giltAb,/^(\d{4}-\d{2}-\d{2})?$/);assert.ok(g.teile.length>=(id==='rp-beherbergung'?3:5),id);assert.equal(new Set(g.teile.map(t=>t.schluessel)).size,g.teile.length,id);
    for(const t of g.teile){assert.match(t.schluessel,/^[a-z0-9][a-z0-9-]{0,40}$/,id);assert.ok(t.nr.length>=1&&t.nr.length<=80,id+' '+t.nr);assert.ok(t.titel.length<=1200,id+' '+t.nr);assert.ok(Array.isArray(t.gliederung)&&Array.isArray(t.inhalt));assert.ok(JSON.stringify(t.inhalt).length<900000);
      const l=[...texte(t.inhalt)].join('\n');assert.doesNotMatch(l+t.titel,/[\ue000-\uf8ff]|\(cid:/,id+' '+t.nr);assert.doesNotMatch(l,/\n\s*Seite \d+ von \d+\s*\n/,id+' '+t.nr);
      assert.ok(t.inhalt.length||!/^(§|Art)/.test(t.nr)||/aufgehoben|weggefallen/.test(t.titel)||t.titel,id+' '+t.nr)}
  }
  // Was ein Regelwerk hergibt: Stichproben aus dem amtlichen Text
  const satz=(id,k)=>volltext(TEXTE.get(id).teile.find(t=>t.schluessel===k).inhalt,{saetze:false});
  assert.match(satz('bund-mlar','4-1'),/ist ein Abstand von mindestens 50 mm erforderlich/);assert.match(satz('bund-mrflfw','3'),/10,5 bis 12 \| 5,0/);assert.match(satz('by-hhr','4-2'),/nicht mehr als 60 m Höhe genügt/);assert.match(satz('bund-vobb','13'),/4 Jahre/);assert.match(satz('bund-voba','3a'),/50[  .]?000/);
  assert.match(satz('bund-dsgvo','28'),/^\(1\) Erfolgt eine Verarbeitung im Auftrag/);assert.match(satz('mv-lbauo','6'),/0,4/);assert.match(satz('bund-mlar','4-1'),/^4\.1\.1 /m,'eine Nummer mit Punkt steht ohne Klammer');
});

test('Aus Gesetzblättern zusammengesetzt: Woher der Text kommt, steht über ihm; was verkündet ist und später gilt, trägt seinen Tag und kommt an ihm von selbst in den Text',()=>{
  const lang=id=>K.fassungLang({...KOPF.get(id),gilt_ab:TEXTE.get(id).giltAb});
  assert.equal(lang('bw-gavo'),'Fassung ab 28.06.2025, vom Office aus dem Gesetzblatt zusammengestellt');assert.equal(lang('mv-dschg'),'Fassung ab 31.12.2025, vom Office aus einer Textsammlung von 2023 und dem Gesetzblatt zusammengestellt');assert.equal(lang('rp-dschg'),'Fassung ab 31.12.2025, aus der Ausgabe der Generaldirektion Kulturelles Erbe');
  for(const v of ABLAGE)if(v.land!=='BUND'&&v.land!=='BY')assert.ok(K.vonHand(KOPF.get(v.id)),v.id);for(const v of ['by-baybo','nw-bauo','bund-baugb','bund-mlar','by-hhr'])assert.ok(!K.vonHand(KOPF.get(v)),v);
  assert.match(K.ohneWortlaut('das Saarland'),/^Für das Saarland hat das Office die Bauordnung gerade nicht im Wortlaut/);
  const teil=(schluessel,text)=>({schluessel,nr:'§ '+schluessel,titel:'Muster',inhalt:[['a','1',[['p',text]]]]}),d={giltAb:'2020-01-01',stand:'vom 1. Mai 2020 (GVBl. S. 1)',teile:[teil('1','Alt.'),teil('2','Bleibt.'),teil('3','Fällt weg.')],
    kuenftig:[{ab:'2028-01-01',vom:'2026-07-06',fundstelle:'GVBl. S. 9',titel:'Zweites Gesetz',teile:[teil('2','Neu ab 2028.')]},{ab:'2027-01-20',vom:'2026-07-06',fundstelle:'GVBl. S. 9',titel:'Erstes Gesetz',stand:'geändert am 6. Juli 2026 (GVBl. S. 9)',teile:[teil('1','Neu.'),teil('2a','Dazu.')],weg:['3'],nach:{'2a':'2'}}]};
  const am=t=>{const g=ausAblage(d,t);return [g.giltAb,g.teile.map(x=>x.schluessel+' '+x.volltext.replace(/^\(1\) /,'')),g.angekuendigt.map(x=>x.ab+' '+x.was)]};
  assert.deepEqual(am('2027-01-19'),['2020-01-01',['1 Alt.','2 Bleibt.','3 Fällt weg.'],['2027-01-20 §§ 1, 2a und 3','2028-01-01 § 2']]);assert.deepEqual(am('2027-01-20'),['2027-01-20',['1 Neu.','2 Bleibt.','2a Dazu.'],['2028-01-01 § 2']]);assert.deepEqual(am('2028-02-01'),['2028-01-01',['1 Neu.','2 Neu ab 2028.','2a Dazu.'],[]]);
  assert.equal(ausAblage(d,'2027-02-01').stand,'geändert am 6. Juli 2026 (GVBl. S. 9)');assert.throws(()=>ausAblage({...d,kuenftig:[{ab:'2027',teile:[]}]}),/ablage_kuenftig/);assert.throws(()=>ausAblage({...d,kuenftig:[{ab:'2027-01-01',teile:[teil('9','x')],nach:{'9':'8'}}]},'2027-01-02'),/ohne_platz/);
  // Hessen, ab 1. Januar 2027: 26 Paragrafen anders, zwei dazu; die Seite sagt es über jedem von ihnen
  const he=ausAblage(lies('vorschriften-texte/he-dschg.json'),'2026-12-26'),kopf={...KOPF.get('he-dschg'),angekuendigt:he.angekuendigt};assert.deepEqual(he.angekuendigt.map(x=>[x.ab,x.was]),[['2027-01-01','§§ 1 bis 12, 18 bis 23, 25, 26, 28, 29 und 31 bis 34']]);assert.match(K.wechselHtml(kopf,'2026-12-26','21'),/^<p class="vs-wechsel"><b>Ab 01\.01\.2027<\/b> gilt dieser Paragraf in neuer Fassung \(GVBl\. 2026 Nr\. 39 und Nr\. 77\)\.<\/p>$/);assert.equal(K.wechselHtml(kopf,'2026-12-26','24'),'');
  const neu=ausAblage(lies('vorschriften-texte/he-dschg.json'),'2027-01-01');assert.equal(neu.teile.length,34);assert.equal(neu.teile.find(t=>t.schluessel==='6').titel,'Hessischer Landesdenkmalrat');assert.deepEqual(neu.angekuendigt,[]);
});

test('Baden-Württemberg: die VwV TB und die sechs eigenen Richtlinien, mit ihren Tabellen, Zeichnungen und Verweisen',()=>{
  const teil=(id,k)=>{const t=TEXTE.get(id).teile.find(t=>t.schluessel===k);assert.ok(t,id+' '+k);return t},satz=(id,k)=>volltext(teil(id,k).inhalt,{saetze:false}),zahl=id=>TEXTE.get(id).teile.length;
  assert.deepEqual(['vwvtb','feuerwehr','holzbaurl','lar','luear','indbaurl','sysboer'].map(x=>zahl('bw-'+x)),[364,29,33,15,29,45,5]);for(const x of ['vwvtb','feuerwehr'])assert.equal(TEXTE.get('bw-'+x).giltAb,'2026-01-12');
  // Teil A bis F: nichts aus dem Inhaltsverzeichnis, Gestrichenes heißt so, der Quellenteil hat zwei Spalten und eine Tabelle
  const vv=TEXTE.get('bw-vwvtb').teile.map(t=>t.nr);assert.deepEqual(vv.filter(n=>/^Teil|D 3$/.test(n)),['Nr. D 3','Teil E','Teil F']);assert.equal(teil('bw-vwvtb','anlage-a-2-2-bw3').titel,'gestrichen in der VwV TB vom 10. Dezember 2025');
  assert.match(satz('bw-vwvtb','teil-f'),/tritt am 12\. Januar 2026 in Kraft und am 11\. Januar 2030 außer Kraft/);assert.match(satz('bw-vwvtb','teil-e'),/9 \| § 30 Abs\. 7 MBO \| § 27c Absatz 8 LBO/);assert.doesNotMatch(satz('bw-vwvtb','teil-e'),/dibt\.de Bezugsquellennachweis|Inkrafttreten/);
  assert.match(satz('bw-vwvtb','a-2-2-1'),/A 2\.2\.1\.8 \| Leitungsanlagen \| Richtlinie/);assert.match(satz('bw-vwvtb','anlage-a-2-2-bw2'),/keine spezifischen Größengrenzen für Nutzungseinheiten/);
  assert.match(satz('bw-feuerwehr','4'),/mindestens 5 m breit, mindestens 11 m lang/);assert.match(satz('bw-feuerwehr','3-1'),/10,5 bis 12 \| 5,0/);assert.match(satz('bw-feuerwehr','vorbemerkung'),/^Der nach § 15 Absatz 3 LBO erforderliche/);
  // Die Schachtlösung 6.3 steht in Baden-Württemberg wie im Muster als Tabelle mit einer Spalte je Bild
  for(const id of ['bw-luear','bund-mluear']){const t=teil(id,'darstellung-6').inhalt[0][2].find(x=>x[0]==='t');assert.deepEqual(t[1][0].map(c=>c[0]),['','Bild 6.3.1','Bild 6.3.2','Bild 6.3.3'],id);assert.equal(t[2].length,5);assert.match(t[2][0][3][0],/Mörtelverguss des freien Schachtquerschnitts/)}
  // Ein Name meint dort die Fassung des Landes, im Text wie in der Suche; «M-LAR» bleibt das Muster
  const liste=[...KOPF.values()],h=K.html(teil('bw-vwvtb','a-2-2-1').inhalt,{eigen:'bw-vwvtb',hier:'a-2-2-1',liste});for(const v of ['bw-feuerwehr','bw-holzbaurl','bw-lar','bw-sysboer','bw-luear','bw-indbaurl'])assert.ok(h.includes('data-gesetz="'+v+'"'),v);assert.ok(!/data-gesetz="bund-m(?!lueftung)/.test(h));
  const d=(q,l)=>K.direkt(q,liste,l)?.v[0];assert.deepEqual(['BW','BY'].map(l=>d('LAR 4.1.3',l)),['bw-lar','bund-mlar']);assert.deepEqual(['BW','BY'].map(l=>d('Leitungsanlagen-Richtlinie 3.5',l)),['bw-lar','bund-mlar']);assert.equal(d('M-LAR 4.1.3','BW'),'bund-mlar');assert.deepEqual(K.direkt('VwV TB Anlage A 2.2/BW2',liste,'BW'),{s:'anlage-a-2-2-bw2',a:'',v:['bw-vwvtb']});
  assert.deepEqual(V.verweise('Anhang 6 der MVV TB und Abschnitt 4.3','bw-vwvtb',V.GESETZE,'anlage-a-2-2-bw2').filter(x=>x[1]).map(x=>x[1].v+':'+x[1].s),['bund-mvvtb:anhang-6','bw-holzbaurl:4-3']);
});

test('Die Technischen Baubestimmungen weiterer Länder: ganz oder nur, was sie am Muster ändern',()=>{
  const g=id=>TEXTE.get(id),teil=(id,k)=>{const t=g(id).teile.find(t=>t.schluessel===k);assert.ok(t,id+' '+k);return t},satz=(id,k)=>volltext(teil(id,k).inhalt,{saetze:false});
  // Hessen druckt durchgestrichen, was es aus dem Muster nicht übernimmt; seine Tabelle A 2.2 läuft über vier Seiten.
  const he=satz('he-vvtb','a-2-2-1');for(const n of [1,2,3,4,6,8,9,10,11,12,14,15,16,17])assert.match(he,new RegExp('A 2\\.2\\.1\\.'+n+' \\|'));assert.match(he,/A 2\.2\.1\.8 \| Leitungsanlagen \| .*03\.09\.2020⁴ \|  \| Anhang HE 3/);assert.match(satz('he-vvtb','a-2-2-2'),/§ 90 Abs\. 1 Satz 3 HBO gilt nicht für Abschn\. A 2\.2\.2/);assert.equal(teil('he-vvtb','a-2-2-2').titel,'Garagen, Fliegende Bauten und Sonderbauten');
  assert.match(satz('he-vvtb','anlage-a-2-2-1-4-1'),/^Hinweis: Der Anwendungsbereich der technischen Regel gemäß A 2\.2\.1\.4/);assert.match(satz('he-vvtb','anlage-a-2-2-2-2-1'),/zu beachten:\n• Dieser Erlass regelt ausschließlich/);assert.match(satz('he-vvtb','anlage-b-4-2-4'),/^Durch mechanische Prozesse/);
  assert.equal(teil('be-vvtb','d-3').titel,'Technische Dokumentation nach § 86a Abs. 2 Nr. 6 BauO Bln');assert.match(satz('be-vvtb','a-2-2-2'),/A 2\.2\.2\.6 \| Wohnformen .* – Anhang B/);assert.match(satz('ni-vvtb','a-2-2-1'),/A 2\.2\.1\.4 \| .*HolzBauRL: 2025-11/);assert.ok(g('ni-holzbaurl').teile.length>=30);
  // Brandenburg, Rheinland-Pfalz und Sachsen veröffentlichen nur die Abweichungen: Eine Nummer darin ist die des Musters.
  assert.match(satz('bb-vvtb','1'),/in der jeweils geltenden Fassung gilt nach Ablauf von drei Monaten nach deren Veröffentlichung/);assert.match(satz('bb-vvtb','anlage-3'),/DIN 4109-2:2018-01/);assert.equal(g('bb-vvtb').teile.length,9);
  const ziel=(t,id,hier)=>V.verweise(t,id,V.GESETZE,hier).filter(x=>x[1]).map(x=>x[1].v+':'+x[1].s);assert.deepEqual(ziel('laufende Nummer A 2.2.1.16, Anhang 14','bb-vvtb','anlage-4').slice(-1),['bund-mvvtb:anhang-14']);assert.deepEqual(ziel('siehe Kapitel C 2','ni-vvtb','vorbemerkungen'),['bund-mvvtb:c-2']);assert.deepEqual(ziel('siehe Kapitel C2','be-vvtb','c-1'),['be-vvtb:c-2']);
  assert.deepEqual(ziel('Anhang HE 3 und Anhang 4','he-vvtb','a-1'),['he-vvtb:anhang-he-3','he-vvtb:anhang-4']);assert.deepEqual(ziel('Richtlinie – Anhang B','be-vvtb','a-2-2-2'),['be-vvtb:anhang-b']);assert.deepEqual(ziel('Richtlinie – Anhang B','he-vvtb','a-2-2-2'),[]);
  // Die Ausgabe 2026/1 kommt aus der digitalen Ausgabe: dieselben Teile wie 2025/1, dazu ihre neuen Anhänge
  const neu=g('bund-mvvtb26'),da=new Set(neu.teile.map(t=>t.schluessel));assert.ok(neu.teile.length>600);for(const k of ['vorbemerkungen','a-2-2-1','a-2-2-2','anlage-a-2-2-1-1-1','b-2-2-1','c-2-1-4','d-2-2-1','d-3','anhang-4-4-3','anhang-14-6-3','anhang-19-1'])assert.ok(da.has(k),k);
  assert.match(satz('bund-mvvtb26','a-2-2-1'),/A 2\.2\.1\.8 \| Leitungsanlagen \| /);assert.match(satz('bund-mvvtb26','anhang-15'),/^- gestrichen in der MVV TB 2026\/1 -$/);assert.match(teil('bund-mvvtb26','anhang-6').titel,/\(Stand: April 2026\)$/);assert.match(satz('bund-mvvtb26','anhang-1-2'),/c_min/);assert.doesNotMatch(JSON.stringify(neu.teile),/&nbsp;|<\/?(?:p|span|br)|\\\\frac/);
  // 2025/1 aus derselben Quelle: Garagen und Sonderbauten (A 2.2.2) stehen für sich, Anhang 15 bleibt, wie er gedruckt ist; Formeln sind ganze Zeilen, ohne Reste ihrer Schreibweise.
  const vorher=g('bund-mvvtb'),hat=new Set(vorher.teile.map(t=>t.schluessel));for(const k of ['a-2-2-2','b-2-2-5','anhang-15-2-7'])assert.ok(hat.has(k),k);assert.doesNotMatch(satz('bund-mvvtb','a-2-2-1'),/Garagen und Sonderbauten/);assert.match(satz('bund-mvvtb','vorbemerkungen'),/^[\s\S]{0,60}1/);
  for(const id of ['bund-mvvtb','bund-mvvtb26']){assert.doesNotMatch(JSON.stringify(g(id).teile),/\$\$|[ ,]space|bullet/,id);assert.match(satz(id,'anhang-12-anlage-1'),/max H'_Ed = 3 \/ 2 · H_Ed \/ L/,id);assert.match(satz(id,'anlage-a-1-2-1-4'),/s_k anzunehmen/,id)}
  // Ein Kürzel in der Tabelle meint die Verordnung dieses Landes, nie die eines anderen.
  const liste=[...KOPF.values()],offen=(id,k)=>[...new Set([...K.html(teil(id,k).inhalt,{eigen:id,hier:k,liste}).matchAll(/data-gesetz="([^"]+)"/g)].map(m=>m[1]))];
  assert.deepEqual(offen('he-vvtb','a-2-2-2').filter(v=>!v.startsWith('bund-')).sort(),['he-gav','he-hber','he-hhhr','he-hvkr','he-hvstaettr','he-mschulbaur']);assert.deepEqual(offen('bb-vvtb','anlage-1').sort(),['bb-bebauv','bb-eltbauv','bb-feuv','bb-gstv','bb-vbauv','bb-vstaettv']);assert.deepEqual(offen('ni-vvtb','a-2-2-1'),['ni-feuerwehr','ni-holzbaurl','ni-lar','ni-sysboer','ni-luear']);
  for(const id of ['be-vvtb','he-vvtb','ni-vvtb','bb-vvtb','rp-vvtb','sl-vvtb'])for(const t of g(id).teile)for(const v of offen(id,t.schluessel))assert.ok(v.startsWith('bund-')||v.startsWith(id.slice(0,3)),id+' '+t.nr+' '+v);
});

test('Jede Zeichnung ist da, und keine liegt herum',()=>{
  // Die Listen der Länder drucken Zeichnungen des Musters unverändert ab: Sie zeigen dieselbe Datei
  const da=new Set(fs.readdirSync(wo('vorschriften-bilder'))),gebraucht=new Set();let n=0;
  for(const [id,g] of TEXTE)for(const t of g.teile)for(const [,name,titel] of bilder(t.inhalt)){n++;assert.ok(da.has(name+'.png'),id+' '+t.nr+' '+name);gebraucht.add(name+'.png');assert.ok(name.startsWith(id+'-')||/-(?:vvtb|vwvtb|baytb)$/.test(id)&&name.startsWith('bund-mvvtb-'),id+' '+name);assert.equal(typeof titel,'string')}
  assert.deepEqual([...da].filter(x=>!gebraucht.has(x)),[]);assert.ok(n>=47);for(const x of da)assert.ok(fs.statSync(wo('vorschriften-bilder/'+x)).size<900000,x);
});

test('Verweise in den Texten führen an eine Stelle, die es gibt',()=>{
  const schluessel=new Map([...TEXTE].map(([id,g])=>[id,g.teile.map(t=>t.schluessel)]));let alle=0,gut=0;const offen=[];
  for(const [id,g] of TEXTE)for(const t of g.teile)for(const x of texte(t.inhalt))for(const [w,z] of V.verweise(x,id,V.GESETZE,t.schluessel)){if(!z||!schluessel.has(z.v))continue;alle++;if(V.finde(schluessel.get(z.v),z.s,z.a))gut++;else offen.push(id+' '+t.nr+': '+w)}
  // Was übrig bleibt, steht so im amtlichen Text: Die VwV TB nennt dreimal einen Abschnitt 4.7 der HolzBauRL, die mit 4.4 endet; Hessen zweimal eine Anlage A 2.2.2/3, die es dort nicht gibt; Bayern, Berlin und Schleswig-Holstein die Anlage 17 zu C 2.15, die das Muster gestrichen hat.
  assert.ok(alle>13000,String(alle));assert.ok(offen.length<=18,offen.join(' ¦ '));assert.ok(gut/alle>.995);
});

test('Das Gesetz steht auch hinter «in Verbindung mit»; ein Paragraf, der ein anderes Gesetz ändert, meint nicht das eigene; ein altes Gesetz ist nicht das geltende',()=>{
  const v=(t,e='',h='')=>V.verweise(t,e,V.GESETZE,h).filter(x=>x[1]).map(x=>x[0]+' → '+[x[1].v,x[1].s,x[1].a].join(':'));
  assert.deepEqual(v('Vorhaben nach § 35 Abs. 1 Nr. 5 in Verbindung mit § 249 des Baugesetzbuchs','th-thuerbo','2'),['§ 35 Abs. 1 → bund-baugb:35:1','§ 249 → bund-baugb:249:']);
  assert.deepEqual(v('eine Vereinbarung nach § 75 Abs. 3 in Verbindung mit § 76 Abs. 1 des Zwölften Buchs des Sozialgesetzbuchs','ni-nuwg','7'),[]);
  assert.deepEqual(v('In § 46 Satz 2 wird der Verweis ersetzt','rp-vkvo','34'),[]);assert.deepEqual(v('Nummer 3 gilt für Anlagen nach § 26 Abs. 1','rp-vkvo','32'),['§ 26 Abs. 1 → rp-vkvo:26:1']);
  assert.deepEqual(v('§ 95 Abs. 6 Nr. 1 bis 3 der Landesbauordnung für Rheinland-Pfalz vom 27. Februar 1974 (GVBl. S. 53)','rp-lbauo','64'),[]);assert.deepEqual(v('§ 88 Abs. 1 der Landesbauordnung Rheinland-Pfalz vom 24. November 1998 (GVBl. S. 365)','rp-garstellvo','27'),['§ 88 Abs. 1 → rp-lbauo:88:1']);
  assert.deepEqual(v('ein Anspruch nach § 19 Absatz 1 des Erneuerbare-Energien-Gesetzes vom 21. Juli 2014','bw-pvpfvo','6'),[]);assert.deepEqual(v('Pflicht nach § 23 Absatz 7 Satz 1 KlimaG BW und den §§ 23 und 31 Absatz 1 des Klimagesetzes Baden-Württemberg','bw-pvpfvo','1').map(x=>x.replace(/^.* → /,'')),['bw-klimag:23:7','bw-klimag:23:']);
  // Wasser und Natur in Baden-Württemberg: das geltende Gesetz, nicht das von 2005; was § 113 WG aufzählt, steht in der Abgabenordnung.
  const nur=(t,e,h='')=>v(t,e,h).map(x=>x.replace(/^.* → /,''));assert.deepEqual(nur('nach § 29 Absatz 3 des Wassergesetzes für Baden-Württemberg und § 33a des Naturschutzgesetzes','bw-lbo','4'),['bw-wg:29:3','bw-natschg:33a:']);
  assert.deepEqual(nur('auf § 80 Absatz 1 Nummer 2 des Naturschutzgesetzes vom 13. Dezember 2005 (GBl. S. 745)','bw-natschg','69'),[]);for(const x of ['Genehmigungen nach § 46 Absatz 1 des Naturschutzgesetzes in der bis 13. Juli 2015 geltenden Fassung','§ 76 Absatz 1 Satz 1 des Wassergesetzes für Baden-Württemberg in seiner bis zum 1. Januar 2014 geltenden Fassung','auf § 120 Absatz 1 Nr. 19 WG in der bis zum Inkrafttreten dieses Gesetzes geltenden Fassung'])assert.deepEqual(nur(x,'bw-natschg','71'),[],x);assert.deepEqual(nur('die Verwaltungsakte nach § 129','bw-wg','113'),[]);assert.deepEqual(nur('das Anzeigeverfahren bestimmt sich nach § 92','bw-wg','43'),['bw-wg:92:']);
  // «ZwEWG» heißt das Gesetz in beiden Ländern: Das Land entscheidet.
  assert.deepEqual(nur('nach Art. 1 ZwEWG und Art. 9 Abs. 2 BayWaldG','by-baybo'),['by-zwewg:1:','by-waldg:9:2']);assert.deepEqual(nur('nach Art. 9 Abs. 1 BayImSchG und Art. 7 des Bayerischen Immissionsschutzgesetzes','by-baybo'),['by-imschg:9:1','by-imschg:7:']);assert.deepEqual(nur('nach § 2 Absatz 1 ZwEWG und § 9 Absatz 1 des Bundesfernstraßengesetzes','bw-lbo'),['bw-zwewg:2:1','bund-fstrg:9:1']);
  assert.deepEqual(v('§ 9 DVO-NBauO, § 5 NBauO, § 7 ThürVStVO, § 4 GarStellVO'),['§ 9 → ni-dvonbauo:9:','§ 5 → ni-nbauo:5:','§ 7 → th-vkvo:7:','§ 4 → rp-garstellvo:4:']);
});

test('Kein Paragraf hat den Anfang einer Anlage, eine Unterschrift oder den nächsten Artikel verschluckt',()=>{
  for(const [id,g] of TEXTE)for(const t of g.teile)if(/^(?:§|Art)/.test(t.nr))for(const x of texte(t.inhalt)){assert.doesNotMatch(x,/(?:Anlage|Anhang)(?: \d+)? ?\(zu (?:den )?§/,id+' '+t.nr);assert.doesNotMatch(x,/wird hiermit (?:verkündet|ausgefertigt)|verfassungsmäßigen Rechte der Landesregierung|^Artikel \d+\S? ?\)?$/,id+' '+t.nr)}
});

test('Hessen, Berlin und Rheinland-Pfalz: Jede spätere Änderung steht drin, die Richtlinien sind die des Landes',()=>{
  const teil=(id,k)=>{const t=TEXTE.get(id).teile.find(t=>t.schluessel===k);assert.ok(t,id+' '+k);return t},satz=(id,k)=>volltext(teil(id,k).inhalt,{saetze:false}),absaetze=(id,k)=>teil(id,k).inhalt.map(a=>a[1]);
  // Garagenverordnung und Pflegegesetz von Hessen tragen auch, was 2025 und im Dezember 2026 dazukam
  assert.match(satz('he-gav','7'),/brauchen Wände, Pfeiler, Stützen und Decken nach Abs\. 1 und 2/);assert.match(satz('he-gav','1'),/gilt nicht für Stellplatzanlagen und Mittel- und Großgaragen/);assert.match(satz('he-hgbp','24'),/^Dieses Gesetz tritt am Tag nach der Verkündung in Kraft\. Es tritt mit Ablauf des 31\. Dezember 2027 außer Kraft\.$/);
  assert.equal(TEXTE.get('he-hgbp').teile.length,24);assert.deepEqual([absaetze('he-hgbp','5'),absaetze('he-hgbp','11')],[['1','2','3','4','5','6','7'],['1','2','3','4']]);assert.deepEqual(teil('he-hgbp','14').gliederung,['Dritter Teil Prüfung, Mängel']);
  // Die Fassung, die Hessen eingeführt hat, ist nicht die des Musters: 30 Gastbetten statt 12, Schulen nach dem Stand von 2009
  assert.match(satz('he-hber','1'),/mehr als 30 Gastbetten/);assert.match(satz('bund-mbevo','1'),/mehr als 12 Gastbetten/);assert.match(satz('he-mschulbaur','2-2'),/ᵍ siehe § 33 Abs\. 2 Nr\. 2 HBO/);assert.equal(teil('he-hvkr','30').titel,'Prüfungen');assert.match(satz('he-bverl','1'),/Freiflächenplan \|  \| 2x ¹⁾ \| 4x \| 4x \| 4x/);
  for(const id of ['he-hvstaettr','bund-mvstaettvo'])assert.match(satz(id,'12'),/über 1 000 je weitere 100 \| 0,9 \| 0,3 \| 0,6/,id);
  // Berlin: ganze Abschnitte kamen 2010 dazu, § 15 und § 47 wurden später neu gefasst
  assert.equal(TEXTE.get('be-betrvo').teile.length,53);assert.deepEqual(teil('be-betrvo','45').gliederung,['Teil IV Gebäudebezogene Betriebsvorschriften','Abschnitt 6 Industriebauten']);assert.deepEqual([absaetze('be-betrvo','15'),absaetze('be-betrvo','48')],[['1','2','3','4','5'],['1','2']]);assert.match(satz('be-betrvo','47'),/mehr als 2 000 m² und für Industriebauten mit einer erhöhten Gefährdung/);
  assert.match(satz('be-bauvorlv','anlage-1'),/Nach § 22a Absatz 4 des Berliner Wassergesetzes/);assert.equal(teil('be-bauvorlv','14').titel,'Ausführungsgenehmigung für Fliegende Bauten, Typengenehmigung');assert.ok(!absaetze('be-wtg','16').includes('7'));
  // Rheinland-Pfalz: der Überbau durch Wärmedämmung vom Dezember 2025, dahinter zählen die Abschnitte eins weiter
  assert.match(satz('rp-lnrg','16a'),/bis zu 0,25 m durch eine Wärmedämmung/);assert.deepEqual([teil('rp-lnrg','17').gliederung[0].split(' ')[0],teil('rp-lnrg','34').gliederung[0],teil('rp-lnrg','56').gliederung[0]],['Fünfter','Achter Abschnitt Fenster- und Lichtrecht','Vierzehnter Abschnitt Schlussbestimmungen']);assert.match(satz('rp-lnrg','35'),/einen Mindestabstand von 2 m zur Grenze/);
  assert.match(satz('rp-beherbergung','zu-7'),/dicht schließende Abschlüsse ausreichend/);
  const v=(t,e='',h='')=>V.verweise(t,e,V.GESETZE,h).filter(x=>x[1]).map(x=>x[0]+' → '+[x[1].v,x[1].s,x[1].a].join(':'));
  assert.deepEqual(v('§ 5 GaV, § 2 H-VStättR, § 14 HGBP, § 47 BetrVO, § 3 BauVorlV Bln, § 7 MBeVO, § 34 LNRG'),['§ 5 → he-gav:5:','§ 2 → he-hvstaettr:2:','§ 14 → he-hgbp:14:','§ 47 → be-betrvo:47:','§ 3 → be-bauvorlv:3:','§ 7 → bund-mbevo:7:','§ 34 → rp-lnrg:34:']);assert.deepEqual(v('§ 3 BauVorlV'),['§ 3 → by-bauvorlv:3:']);
});

test('Eine Richtlinie zählt anders als ein Gesetz: Nummern, Anlagen, Anhänge, und der Name des Regelwerks',()=>{
  const v=(t,e='',h='')=>V.verweise(t,e,V.GESETZE,h).filter(x=>x[1]).map(x=>x[0]+' → '+[x[1].v,x[1].s,x[1].a].join(':'));
  assert.deepEqual(v('gilt nicht für Abschnitt 5.1.1 und 6.4.4; § 40 Abs. 2 MBO','bund-mluear'),['Abschnitt 5.1.1 → bund-mluear:5-1:5.1.1','6.4.4 → bund-mluear:6-4:6.4.4','§ 40 Abs. 2 → bund-mbo:40:2']);
  assert.deepEqual(v('nach DIN 4102-4:2016-05, Abschnitt 11.2.6.3, Satz 1 Nr. 2 und Nr. 6.1 TA Luft','bund-mluear'),[],'Normen und Aufzählungen bleiben Text');
  // Nennt eine Richtlinie eine andere, führt die Nummer zu dieser; der Anhang der TA Lärm zählt «A.1.3».
  for(const eigen of ['bund-mluear','by-baybo',''])assert.deepEqual(v('nach Nr. 6.1 TA Lärm, Nummer A.1.3 der TA Lärm und Nr. 4.3 der M-LAR',eigen),['Nr. 6.1 TA Lärm → bund-talaerm:6-1:','Nummer A.1.3 der TA Lärm → bund-talaerm:a-1-3:','Nr. 4.3 der M-LAR → bund-mlar:4-3:'],eigen);
  assert.deepEqual(v('gemäß Anhang 8 der MVV TB und Abschnitt B.3 der Norm','bund-mvvtb26'),['Anhang 8 der MVV TB → bund-mvvtb26:anhang-8:']);assert.deepEqual(v('gemäß Anhang 8 der MVV TB','be-vvtb'),['Anhang 8 der MVV TB → bund-mvvtb:anhang-8:']);
  assert.deepEqual(v('nach Nummer 6, den Nummern A.1.6 oder A.3 und Nummer A.2.3.4','bund-talaerm'),['Nummer 6 → bund-talaerm:6:','Nummern A.1.6 → bund-talaerm:a-1-6:','A.3 → bund-talaerm:a-3:','Nummer A.2.3.4 → bund-talaerm:a-2-3:A.2.3.4']);
  // Eine Reihe gehört dem, der hinter ihr steht; «Anlage 3 Nr. 3.2» zählt eine Anlage, die nicht hier steht.
  for(const x of ['vgl. auch Ziffern 4.1, 4.2 AVV Baulärm','siehe Hinweis in Anlage 3 Nr. 3.2 zur Checkliste','im Sinne der Nummern 18.7, 18.8 der Anlage 1 UVPG'])assert.deepEqual(v(x,'he-bverl'),[],x);
  assert.deepEqual(K.finde(['1','2','7'],'7-4'),{s:'7',a:'7.4'},'Nr. 7.4 ist ein Absatz von Nr. 7');
  assert.deepEqual(v('Anlage A 2.2.1.1/1Bay (s. Anhang 4), Anhang 14, Abschnitt 6, lfd. Nr. A 2.2.1.4','by-baytb','a-2-2-1'),['Anlage A 2.2.1.1/1Bay → by-baytb:anlage-a-2-2-1-1-1bay:','Anhang 4 → by-baytb:anhang-4:','Anhang 14, Abschnitt 6 → by-baytb:anhang-14-6:','lfd. Nr. A 2.2.1.4 → by-baytb:a-2-2-1-4:']);
  assert.deepEqual(v('Nr. 3.2.1 Satz 2 wird wie folgt gefasst','by-baytb','anlage-a-2-2-1-8-1bay'),['Nr. 3.2.1 → bund-mlar:3-2:3.2.1'],'Eine Anlage spricht von der Regel, die sie einführt');
  assert.deepEqual(v('§ 3a EU Absatz 2 VOB/A, § 13 Abs. 4 VOB/B, Art. 28 DSGVO, §§ 293 ff. BGB, §§ 232b bis 233a StGB'),['§ 3a EU Absatz 2 → bund-voba:3a-eu:2','§ 13 Abs. 4 → bund-vobb:13:4','Art. 28 → bund-dsgvo:28:','§§ 293 → bund-bgb:293:']);
  assert.deepEqual(v('Nr. 5.2.1.2 M-LüAR, Abschnitt 4.3 der M-LAR, Anlage A 4.2/3Bay BayTB, Anhang 6 Nr. 4 BayTB'),['Nr. 5.2.1.2 M-LüAR → bund-mluear:5-2:5.2.1.2','Abschnitt 4.3 der M-LAR → bund-mlar:4-3:','Anlage A 4.2/3Bay BayTB → by-baytb:anlage-a-4-2-3bay:','Anhang 6 Nr. 4 BayTB → by-baytb:anhang-6-4:']);
  assert.match(V.verlinke('Zufahrt 3 m (Nr. 2 Feuerwehrflächen-RL)'),/data-vorschrift="bund-mrflfw:2">Nr\. 2 Feuerwehrflächen-RL<\/a>/);
  // Wo die Nummer steht, die keinen eigenen Abschnitt hat
  assert.deepEqual(V.finde(['1','5-1','5-2','8'],'8-1'),{s:'8',a:'8.1'});assert.deepEqual(V.finde(['5-1','5-2'],'5'),{s:'5-1',a:''});assert.deepEqual(V.finde(['a-2-2-1'],'a-2-2-1-4'),{s:'a-2-2-1',a:''});assert.deepEqual(V.finde(['anhang-6-4'],'anhang-6-4-6'),{s:'anhang-6-4',a:'4.6'});assert.equal(V.finde(['1'],'9'),null);
});

test('Gefunden wird sie, wie man sie nennt; zitiert mit ihrer Ausgabe',()=>{
  const liste=[...KOPF.values()],d=q=>{const x=K.direkt(q,liste,'BY');return x&&[x.v.join(),x.s,x.a].join(':')};
  assert.equal(d('LüAR 5.2.1'),'bund-mluear:5-2:5.2.1');assert.equal(d('M-LAR 4.1.2'),'bund-mlar:4-1:4.1.2');assert.equal(d('Leitungsanlagen-Richtlinie Nr. 3.5'),'bund-mlar:3-5:');assert.equal(d('BayTB A 2.2.1'),'by-baytb:a-2-2-1:');assert.equal(d('baytb Anlage A 4.2/3Bay'),'by-baytb:anlage-a-4-2-3bay:');
  assert.equal(d('BayTB Anhang 6 Nr. 4'),'by-baytb:anhang-6-4:');assert.equal(d('VOB/A § 3a EU Abs. 2'),'bund-voba:3a-eu:2');assert.equal(d('VOB/B 13'),'bund-vobb:13:');assert.equal(d('Art. 28 DSGVO'),'bund-dsgvo:28:');
  assert.ok(!K.direkt('§ 5',liste,'BY').v.some(v=>/^bund-m|^bund-bauturbo/.test(v)&&v!=='bund-bgb'),'«§ 5» ohne Gesetz meint kein Muster und keine Richtlinie');assert.deepEqual(K.gesetzeZu('Holzbaurichtlinie',liste).map(v=>v.id),['bund-mholzbaurl']);
  const lar=KOPF.get('bund-mlar'),t={nr:'Nr. 4.1',schluessel:'4-1'};assert.equal(lar.einheit,'Nr.');assert.equal(K.zitat(lar,t,'4.1.2'),'Nr. 4.1.2 M-LAR');assert.equal(K.fundstelle(lar,t,'4.1.2'),'Nr. 4.1.2 M-LAR (Fassung vom 10. Februar 2015, zuletzt geändert am 3. September 2020)');
  // Die neueste Fassung des Musters trägt ihr Jahr im Namen; ohne Jahr ist die gemeint, die eingeführt ist
  assert.equal(d('M-LAR 2026 Nr. 4.1.2'),'bund-mlar26:4-1:4.1.2');assert.equal(d('LAR 4.1.2'),'bund-mlar:4-1:4.1.2');assert.equal(K.zitat(KOPF.get('bund-mlar26'),t,'4.1.2'),'Nr. 4.1.2 M-LAR 2026');
  assert.equal(K.zitat(KOPF.get('by-baytb'),{nr:'Anhang 6 Nr. 4'},'4.6'),'Anhang 6 Nr. 4.6 BayTB');assert.equal(K.fundstelle(KOPF.get('by-baybo'),{nr:'Art. 6'},'5'),'Art. 6 Abs. 5 BayBO');assert.equal(K.stueckName(lar),'Abschnitt');assert.equal(K.stueckName(KOPF.get('by-baybo'),true),'Artikel');
  assert.deepEqual(K.stelle('bund-mlar:4-1/4.1.2','BY'),{v:'bund-mlar',s:'4-1',a:'4.1.2',ab:'',bis:''});assert.equal(K.stelle('baytb:a-2-2-1/','BY').v,'by-baytb');
});

test('Was sie im Land gilt, steht dabei: eingeführt in Bayern, die eigene Fassung eines Landes, das Muster nirgends',()=>{
  const sagt=(v,l)=>L.rolleText(L.rolle(v,l,KOPF),KOPF);
  assert.equal(sagt('bund-mluear','BY'),'In Bayern eingeführt mit Nr. A 2.2.1.11 BayTB, angepasst durch Anlage A 2.2.1.11/1Bay.');assert.match(sagt('bund-mlar','BY'),/^In Bayern eingeführt mit Nr\. A 2\.2\.1\.8 BayTB, angepasst durch Anlage A 2\.2\.1\.8\/1Bay\. Eine neuere Fassung des Musters, auf die auch die MVV TB 2026\/1 noch nicht verweist: M-LAR 2026\.$/);assert.equal(sagt('bund-mlar','BW'),'In Baden-Württemberg gilt die eigene Fassung des Landes: LAR, eingeführt mit Nr. A 2.2.1.8 VwV TB.');assert.equal(sagt('bw-holzbaurl','BY'),'In Baden-Württemberg eingeführt mit Nr. A 2.2.1.4 VwV TB, angepasst durch Anlage A 2.2/BW2.');assert.match(sagt('bund-mlar','HE'),/^In Hessen eingeführt mit Nr\. A 2\.2\.1\.8 H-VV TB; abgedruckt in Anhang HE 3\. Eine neuere Fassung des Musters/);
  assert.equal(sagt('bund-mluear','BE'),'In Berlin eingeführt mit Nr. A 2.2.1.11 VV TB Bln.');assert.equal(sagt('bund-mhhr','BE'),'In Berlin eingeführt mit Nr. A 2.2.2.7 VV TB Bln, angepasst durch Anlage A 2.2.2.7/1.');assert.equal(sagt('bund-mholzbaurl','NI'),'In Niedersachsen gilt die eigene Fassung des Landes: HolzBauRL, eingeführt mit Nr. A 2.2.1.4 VV TB NI.');assert.equal(sagt('bund-mlar','NI'),'In Niedersachsen gilt die eigene Fassung des Landes: LAR NI, eingeführt mit Nr. A 2.2.1.8 VV TB NI.');assert.equal(sagt('ni-sysboer','NI'),'In Niedersachsen eingeführt mit Nr. A 2.2.1.9 VV TB NI, angepasst durch Anlage A 2.2.1.9/1.');
  // Die neueste Fassung des Musters sagt, dass sie noch nicht gilt, und welche gilt; in der Suche eines Landes steht sie nicht
  assert.equal(sagt('bund-mlar26','BY'),'Die neueste Fassung des Musters. Auch die MVV TB 2026/1 verweist noch auf die vorige; in Bayern gilt M-LAR.');assert.match(sagt('bund-mlar26','BW'),/in Baden-Württemberg gilt LAR\.$/);assert.match(sagt('bund-mlar26','SL'),/im Saarland gilt M-LAR\.$/);for(const l of Object.keys(L.NAMEN))assert.ok(!L.musterFuer(l,KOPF).has('bund-mlar26'),l);
  // Rheinland-Pfalz: fünf eigene Fassungen mit der VV-TB, zwei mit einer Bekanntmachung. Berlin nennt eine frühere Ausgabe des Musters; das steht dabei.
  assert.equal(sagt('bund-mlar','RP'),'In Rheinland-Pfalz gilt die eigene Fassung des Landes: LAR RP, eingeführt mit Nr. A 2.2.1.8 VV-TB RP.');assert.equal(sagt('bund-mschulbaur','RP'),'In Rheinland-Pfalz gilt die eigene Fassung des Landes: SchulbauR RP, eingeführt mit der Bekanntmachung vom 24.06.2026 (MinBl. 2026 Nr. 13).');assert.equal(sagt('rp-dba','RP'),'In Rheinland-Pfalz eingeführt mit der Bekanntmachung vom 24.06.2026 (MinBl. 2026 Nr. 13).');assert.equal(sagt('ni-schulbaur','NI'),'In Niedersachsen eingeführt mit dem Runderlass vom 12.11.2012 (Nds. MBl. S. 997).');
  for(const v of ['bund-mschulbaur','bund-mdba'])assert.ok(!L.musterFuer('RP',KOPF).has(v),v);assert.ok(L.musterFuer('BE',KOPF).has('bund-mschulbaur'));assert.match(sagt('bund-mschulbaur','BE'),/Eingeführt ist die Fassung von April 2009, im Wortlaut unter MSchulbauR HE/);assert.match(sagt('bund-mgarvo','BE'),/Eingeführt ist die Ausgabe Juli 2022/);
  // Fünf Länder übernehmen eine neue Ausgabe des Musters von selbst, nach einer Frist: Der Satz wechselt am Tag.
  const am=(l,tag)=>L.rolleText(L.rolle('bund-mluear',l,KOPF,tag),KOPF).split(', nach der ')[1];assert.equal(am('BB','2026-12-26'),'MVV TB 2025/1, ab 19.03.2027 nach 2026/1.');assert.equal(am('BB','2027-03-19'),'MVV TB 2026/1.');assert.equal(am('MV','2026-12-18'),'MVV TB 2026/1.');assert.equal(am('TH','2027-06-18'),'MVV TB 2025/1, ab 19.06.2027 nach 2026/1.');assert.equal(L.rolleText(L.rolle('bund-mvvtb','SH',KOPF,'2027-12-31'),KOPF).split(', nach der ')[1],'MVV TB 2024/1.');
  assert.match(sagt('bund-mlar','SL'),/^Im Saarland gilt/);assert.equal(sagt('bund-mgarvo','BY'),'Ein Muster gilt in keinem Land unmittelbar. In Bayern gilt: GaStellV.');assert.match(sagt('bund-mgarvo','HB'),/^Bremen wendet dieses Muster an/);assert.equal(sagt('by-baybo','BY'),'');assert.equal(sagt('by-hhr','NW'),'In Bayern eingeführt mit Nr. A 2.2.2.7 BayTB.');
  // Die Richtlinien, die ein Land als Anhang seiner Technischen Baubestimmungen einführt
  assert.equal(sagt('he-hvstaettr','HE'),'In Hessen eingeführt als Anhang HE 10 der H-VV TB (StAnz. 2025 S. 1280).');for(const v of Object.keys(L.ANHANG))assert.ok(KOPF.has(v)&&TEXTE.has(v),v);assert.equal(sagt('bund-mbevo','RP'),'Ein Muster gilt in keinem Land unmittelbar. In Rheinland-Pfalz gilt: Hinweise Beherbergung RP.');
  // Was Bayern und Baden-Württemberg einführen, gibt es: die Nummer, die Anlage und der Text
  for(const [land,ein] of Object.entries(L.EINGEFUEHRT)){const da=new Set(TEXTE.get(ein.tb).teile.map(t=>t.schluessel)),tabellen=volltext(TEXTE.get(ein.tb).teile.map(t=>t.inhalt).flat());for(const v of Object.keys(ein.je)){const r=L.rolle(v,land,KOPF);assert.ok(KOPF.has(v),v);if(r.durch){assert.match(r.durch,/\d{4}/,v);assert.equal(r.nr,'',v)}else{assert.ok(da.has(r.stelle.split(':')[1]),v);assert.ok(tabellen.includes(r.nr),v+' '+r.nr)}if(r.anlage){const [w,k]=r.anlageStelle.split(':');assert.equal(w,r.anlageAus||ein.tb,v);assert.ok(TEXTE.get(w).teile.some(t=>t.schluessel===k),v+' '+land)}if(r.dort)assert.ok(V.finde([...da],r.dortStelle.split(':')[1]),v+' '+r.dort);if(r.v)assert.ok(['eingefuehrt','anhang'].includes(L.rolle(r.v,land,KOPF).art),v)}}
  for(const v of VORSCHRIFTEN)if(v.gruppe==='muster')assert.ok(L.MUSTER[v.id]!==undefined,v.id);else assert.equal(L.MUSTER[v.id],undefined,v.id);assert.deepEqual(Object.keys(L.TB).sort(),Object.keys(L.NAMEN).sort());
  // Muster stehen dort in der Suche, wo die Vorschrift des Landes nicht im Wortlaut da ist
  assert.deepEqual([...L.musterFuer('BY',KOPF)],[]);for(const l of ['BW','HH'])assert.ok(!L.musterFuer(l,KOPF).has('bund-mgarvo'),l);assert.ok(L.musterFuer('BW',new Map([...KOPF].filter(([v])=>v!=='bw-gavo'))).has('bund-mgarvo'),'fehlt der Text, hilft das Muster');assert.ok(L.musterFuer('SL',new Map([...KOPF].filter(([v])=>v!=='sl-lbo'))).has('bund-mbo'));for(const l of Object.keys(L.NAMEN))assert.ok(!L.musterFuer(l,KOPF).has('bund-mbo'),l);assert.ok(L.musterFuer('SL',KOPF).has('bund-mgarvo'));assert.ok(!L.musterFuer('NW',KOPF).has('bund-mhhr'));
  const m=L.musterFuer('BY',KOPF);assert.equal(K.hierher(KOPF.get('bund-mbo'),'BY',m),false);assert.equal(K.hierher(KOPF.get('bund-mlar'),'BY',m),true);assert.equal(K.hierher(KOPF.get('nw-bauo'),'BY',m),false);
  assert.match(L.rolleHtml(L.rolle('bund-mluear','BY',KOPF),KOPF),/<button type="button" class="vs-link" data-stelle="by-baytb a-2-2-1">Nr\. A 2\.2\.1\.11 BayTB<\/button>/);assert.match(L.rolleHtml(L.rolle('bund-mgarvo','BW',KOPF),KOPF),/<button type="button" class="vs-link" data-gesetz="bw-gavo">GaVO<\/button>/);assert.match(L.rolleHtml(L.rolle('bund-mvvtb','HE',KOPF),KOPF),/In Hessen gilt: <button type="button" class="vs-link" data-gesetz="he-vvtb">H-VV TB<\/button>/);assert.match(L.rolleHtml(L.rolle('bund-mvvtb','HB',KOPF),KOPF),/<a href="https:\/\/bau\.bremen\.de\/[^"]+" target="_blank"/);
});

test('Nordrhein-Westfalen, Hamburg und Schleswig-Holstein: ihre Technischen Baubestimmungen; was zwei davon nicht abdrucken, steht beim Muster',()=>{
  const teil=(id,k)=>{const t=TEXTE.get(id+'-vvtb').teile.find(t=>t.schluessel===k);assert.ok(t,id+' '+k);return t},satz=(id,k)=>volltext(teil(id,k).inhalt,{saetze:false}),sagt=(v,l)=>L.rolleText(L.rolle(v,l,KOPF),KOPF);
  assert.deepEqual(['nw','hh','sh'].map(x=>TEXTE.get(x+'-vvtb').teile.length),[55,30,624]);assert.deepEqual(['nw','hh','sh'].map(x=>TEXTE.get(x+'-vvtb').giltAb),['2025-11-21','2026-01-02','2025-06-05']);
  // Der Runderlass sagt, wann eine neue Ausgabe des Musters gilt, und die Anlage, welches Landesrecht statt der Musterbauordnung gemeint ist
  assert.match(satz('nw','2'),/nach Ablauf von sechs Monaten/);assert.match(satz('nw','a-2-2-2'),/A 2\.2\.2\.7 \| Hochhäuser² \| Nicht besetzt\s+Hinweis:\s+Die Anforderungen ergeben sich aus Teil 4 der Sonderbauverordnung/);assert.match(satz('nw','anlage-a-2-2-1-11-1'),/BauO NRW 2018/);
  // Was Hamburg durchstreicht, gilt dort nicht: Es steht nicht im Text, und über ihm steht, dass es fehlt
  assert.match(satz('hh','a-2-2-1'),/A 2\.2\.1\.11 \| Lüftungsanlagen/);assert.doesNotMatch(satz('hh','a-2-2-1'),/A 2\.2\.1\.1[02] \|/);assert.match(satz('hh','a-2-2-2'),/^\s*(?:Lfd|.*\n)*.*A 2\.2\.2\.8 \| Industriebau/);assert.match(K.fassungLang({...KOPF.get('hh-vvtb'),gilt_ab:'2026-01-02'}),/, ohne die Stellen, die Hamburg im Original durchstreicht$/);
  // Schleswig-Holstein: der Erlass davor; Fußnoten, die auf jeder Seite neu zählen, stehen bei ihrer Seite
  assert.match(satz('sh','7'),/am 5\. Juni 2025 tritt/);assert.deepEqual(teil('sh','a-2-2-1').inhalt[0][2].map(x=>x[0]==='f'?x[1].slice(0,6):x[0]),['t','¹ Für ','² Vors','t','¹ Vors','² Für ','³ Die ']);assert.match(satz('sh','a-2-2-1'),/1996-06/);assert.match(satz('sh','a-2-2-2'),/Anforderungen an Schulen: 2009-04/);
  assert.match(satz('sh','anhang-12-anlage-1'),/f_ck\^\(2\/3\)/);assert.equal(teil('sh','anhang-12-b2').titel.slice(0,34),'Zusätzlich zu DIN EN 1992-1-1:2011');assert.equal([...bilder(TEXTE.get('sh-vvtb').teile.map(t=>t.inhalt).flat())].length,14);
  assert.equal(sagt('bund-mrflfw','HH'),'In Hamburg eingeführt mit Nr. A 2.2.1.1 VV TB HH, angepasst durch Anlage A 2.2.1.1/1 der MVV TB.');assert.match(sagt('bund-mluear','SH'),/Eingeführt ist die Fassung vom 11\.12\.2015/);assert.equal(sagt('bund-mindbaurl','NW'),'In Nordrhein-Westfalen eingeführt mit Nr. A 2.2.2.8 VV TB NRW, angepasst durch Anlage A 2.2.2.8/1.');
  const v=(t,e,h='')=>V.verweise(t,e,V.GESETZE,h).filter(x=>x[1]).map(x=>x[0]+' → '+[x[1].v,x[1].s,x[1].a].join(':'));
  assert.deepEqual(v('s. Anhang 4, Anlage A 2.2.1.8/1 und Anlage A 1.2.3/2, lfd. Nr. A 2.2.1.4 und Nr. A 1.2.3.1','nw-vvtb','a-2-2-1'),['Anhang 4 → bund-mvvtb:anhang-4:','Anlage A 2.2.1.8/1 → nw-vvtb:anlage-a-2-2-1-8-1:','Anlage A 1.2.3/2 → bund-mvvtb:anlage-a-1-2-3-2:','lfd. Nr. A 2.2.1.4 → nw-vvtb:a-2-2-1-4:','Nr. A 1.2.3.1 → bund-mvvtb:a-1-2-3-1:']);
  assert.deepEqual(v('Anlage B 4.2/3 und Anlage A 4.2/1','hh-vvtb'),['Anlage B 4.2/3 → hh-vvtb:anlage-b-4-2-3:','Anlage A 4.2/1 → bund-mvvtb:anlage-a-4-2-1:']);assert.deepEqual(v('Abschnitt 8.2 wird ergänzt (s. MVV TB Abschnitt 2.2)','hh-vvtb','anhang-14-8-2'),['Abschnitt 8.2 → bund-mvvtb:anhang-14-8-2:']);
  assert.deepEqual(v('Anlagen C 2.1.2 und C 2.1.3, Anlage A 2.2.1.4/1','sh-vvtb'),['Anlagen C 2.1.2 → sh-vvtb:anlage-c-2-1-2:','C 2.1.3 → sh-vvtb:anlage-c-2-1-3:','Anlage A 2.2.1.4/1 → sh-vvtb:anlage-a-2-2-1-4-1:']);
  const h=(id,k)=>K.html(teil(id,k).inhalt,{eigen:id+'-vvtb',hier:k,liste:[...KOPF.values()]});assert.ok(h('nw','a-2-2-2').includes('data-gesetz="nw-sbauvo"'));assert.ok(h('nw','a-2-2-1').includes('data-gesetz="nw-feuvo"'));for(const x of ['nw','hh','sh'])assert.ok(h(x,'a-2-2-1').includes('data-gesetz="bund-mluear"'),x);
});

test('Im Wortlaut: eigene Zeichnungen, Nummern ohne Klammer, und eine Tabelle der BayTB öffnet die Richtlinie, die sie einführt',()=>{
  const liste=[...KOPF.values()],h=(id,k)=>K.html(TEXTE.get(id).teile.find(t=>t.schluessel===k).inhalt,{eigen:id,hier:k,liste}),fw=h('bund-mrflfw','3');
  assert.match(fw,/<figure class="vs-figur"><a href="\.\/vorschriften-bilder\/bund-mrflfw-1\.png" target="_blank"[^>]*><img src="[^"]+" alt="Bild 1[^"]*" loading="lazy"><\/a><figcaption>Bild 1<\/figcaption><\/figure>/);
  assert.match(h('bund-mlar','4-1'),/data-abs="4\.1\.2"><span class="vs-abs-nr ist-nr">4\.1\.2<\/span>/);const t=h('by-baytb','a-2-2-1');for(const v of ['bund-mrflfw','bund-mholzbaurl','bund-mlar','bund-msysboer','bund-mluear','bund-mindbaurl'])assert.ok(t.includes('data-gesetz="'+v+'"'),v);
  const s=h('by-baytb','a-2-2-2');for(const v of ['by-gastellv','by-bstaettv','by-vkv','by-vstaettv','by-hhr','by-eltbauv','by-feuv'])assert.ok(s.includes('data-gesetz="'+v+'"'),v);assert.ok(!/data-gesetz="bund-m(garvo|feuv)/.test(s+t));
  // In der Liste eines Landes öffnet derselbe Name die Fassung dieses Landes
  const offen=(id,k)=>new Set([...h(id,k).matchAll(/data-gesetz="([^"]+)"/g)].map(m=>m[1]));for(const v of ['ni-feuerwehr','ni-holzbaurl','ni-lar','ni-sysboer','ni-luear'])assert.ok(offen('ni-vvtb','a-2-2-1').has(v),v);for(const v of ['rp-feuerwehr','rp-lar','rp-sysboer','rp-luear','rp-indbaurl'])assert.ok(offen('rp-vvtb','a-2-2-1').has(v),v);for(const v of ['sl-hochhvo','sl-vstaettvo'])assert.ok(offen('sl-vvtb','3-1').has(v),v);for(const id of ['ni-vvtb','rp-vvtb'])assert.ok(![...offen(id,'a-2-2-1')].some(v=>/^bund-m(?:rflfw|lar|luear|sysboer)/.test(v)),id);
  assert.match(K.text(TEXTE.get('bund-mrflfw').teile.find(t=>t.schluessel==='3').inhalt),/\[Bild: Bild 1/);
});

test('Gezeigt wird die Fassung, die eingeführt ist: die M-LAR von 2020, daneben die von 2026; Rheinland-Pfalz und Niedersachsen haben eigene',()=>{
  const T=id=>TEXTE.get(id).teile,alles=id=>volltext(T(id).map(t=>t.inhalt).flat(),{saetze:false}),satz=(id,k)=>volltext(T(id).find(t=>t.schluessel===k).inhalt,{saetze:false}),bilder=id=>[...JSON.stringify(T(id)).matchAll(/\["b","([^"]+)"/g)].map(m=>m[1]);
  const RP={'rp-lar':'bund-mlar','rp-luear':'bund-mluear','rp-indbaurl':'bund-mindbaurl','rp-sysboer':'bund-msysboer','rp-feuerwehr':'bund-mrflfw','rp-schulbaur':'bund-mschulbaur','rp-dba':'bund-mdba'};
  assert.match(TEXTE.get('bund-mlar').stand,/3\. September 2020$/);assert.match(TEXTE.get('bund-mlar26').stand,/24\. April 2026$/);
  // Was die Fassung von 2026 neu regelt, steht in der eingeführten nicht
  for(const x of [/Photovoltaik/,/Koaxialkabel/]){assert.match(alles('bund-mlar26'),x);assert.doesNotMatch(alles('bund-mlar'),x)}assert.doesNotMatch(alles('bund-mlar'),/Hessen|HBO|H-VV TB/,'Hessens Fußnoten gehören nicht zum Muster');
  // Die eigenen Fassungen von Rheinland-Pfalz zählen wie das Muster und nennen die LBauO
  for(const [e,m] of Object.entries(RP))assert.deepEqual(T(e).map(t=>t.schluessel).slice(0,T(m).length),T(m).map(t=>t.schluessel),e);assert.equal(T('rp-feuerwehr').at(-1).titel,'Hinweisschilder');for(const v of ['rp-dba','bund-mdba'])assert.equal(T(v).at(-1).titel,'Druckbelüftungsanlagen in Sicherheitstreppenräumen (zu Abschnitt 3.2)');for(const e of Object.keys(RP)){assert.doesNotMatch(alles(e),/\bMBO\b/,e);assert.match(alles(e),/\bLBauO\b/,e)}
  assert.match(satz('rp-indbaurl','6-2'),/K 1 \| 2\.200 ¹⁾ ³⁾ \| 3\.000 ³⁾ \| 1\.200 ²⁾ \| 1\.600 ²⁾ \| 2\.400 \| 1\.200 ²⁾ \| 1\.800 \| 1\.500 \| 1\.200/);assert.match(satz('rp-indbaurl','6-2'),/Mindestquerschnittsabmessung von 10 cm x 10 cm und in allen anderen Fällen/);assert.match(satz('rp-feuerwehr','4'),/\(Abschnitte 2 und 13\) als Fahrspuren/);assert.deepEqual([bilder('rp-luear').length,bilder('rp-feuerwehr').length,bilder('rp-dba').length],[14,4,1]);
  // Niedersachsen: Die Leitungsanlagen-Richtlinie zählt wie das Muster, die Lüftungsanlagen-Richtlinie anders
  assert.deepEqual(T('ni-lar').map(t=>t.schluessel),T('bund-mlar').map(t=>t.schluessel));assert.match(satz('ni-lar','5-3'),/Sicherheitsbeleuchtungsanlagen, ausgenommen .* höchstens 1600 m² betragen/);assert.match(satz('ni-lar','4-1'),/§ 23 Abs\. 7 in Verbindung mit Abs\. 5 DVO-NBauO/);
  assert.equal(T('ni-luear').find(t=>t.schluessel==='3-1').titel,'Grundlegende Anforderungen');assert.match(satz('ni-luear','5-8'),/mehr als 85° C .* Abstand von mindestens 40 cm/);assert.equal(bilder('ni-luear').length,14);assert.match(satz('ni-luear','darstellung-6'),/Mörtelverguss des freien Schachtquerschnittes mindestens 100 mm dick/);
  assert.deepEqual(bilder('ni-feuerwehr'),['1','2','3','4'].map(n=>'ni-feuerwehr-'+n));assert.match(satz('ni-feuerwehr','3'),/über 40 bis 70 \| 3,2/);assert.deepEqual(T('ni-sysboer').find(t=>t.schluessel==='5').inhalt.map(a=>a[1]),['5.1','5.2','5.3']);
});

test('Ein Thema führt in jedem Land zur eigenen Fassung, an dieselbe Stelle',async()=>{
  const da=(v,x)=>TEXTE.get(v)?.teile.some(t=>t.schluessel===x),bezug=new Set(THEMEN.flatMap(t=>(t.by||[]).map(([r])=>r)).filter(r=>K.richtlinie(r.split(':')[0])).map(r=>r.split('/')[0]));assert.ok(bezug.size>25);
  for(const land of Object.keys(L.NAMEN))for(const r of bezug){const [v,x]=r.split(':'),e=L.eigeneStelle(v,x,land,KOPF);assert.ok(da(e.v,e.s),land+' '+r+' → '+e.v+' '+e.s);assert.equal(e.v,L.EINGEFUEHRT[land]?.je[v]?.eigen||v,land+' '+r)}
  assert.deepEqual([L.eigeneStelle('bund-mluear','5-2','NI'),L.eigeneStelle('bund-mluear','5-2','RP'),L.eigeneStelle('bund-mluear','5-2','HE'),L.eigeneStelle('bund-mrflfw','9','BW')],[{v:'ni-luear',s:'5-7'},{v:'rp-luear',s:'5-2'},{v:'bund-mluear',s:'5-2'},{v:'bw-feuerwehr',s:'4-1'}]);assert.deepEqual(L.eigeneStelle('bund-mlar','4-1','NI',new Set()),{v:'bund-mlar',s:'4-1'},'fehlt der Text des Landes, bleibt das Muster');
});

test('Der erste Punkt einer Aufzählung steht nicht im Satz davor, und eine Zahl am Zeilenanfang ist keine Fußnote',()=>{
  const falsch=[];const geh=(k,wo)=>k.forEach((x,i)=>{
    if(x[0]==='a')return geh(x[2],wo);
    if(x[0]==='l'){const vor=k[i-1]?.[0]==='p'?k[i-1][1]:'',erste=x[1][0][0],striche=[...vor.matchAll(/[\p{L}\d%] [-–] (?=\S)/gu)];
      if(erste==='–'&&striche.length===1&&!/m² [-–] /.test(vor)&&/(?:[,;]| und| oder)$/.test(vor.slice(striche[0].index)))falsch.push(wo+' – '+vor.slice(-60));
      if(erste==='b)'&&/[\p{L},:“)] a\) \S/u.test(vor)&&!/Buchst(?:abe|\.) a\)/.test(vor))falsch.push(wo+' a) '+vor.slice(-60));x[1].forEach(p=>geh(p[1],wo))}
    if(x[0]==='f'&&k[i-1]?.[0]==='f'&&/^[⁰¹²³⁴-⁹]+ ?(?:[mc]m|und|bis|oder)\b/.test(x[1])&&!/[.!?;:“”)]$/.test(k[i-1][1].trim()))falsch.push(wo+' Fußnote '+x[1].slice(0,40))});
  for(const [id,g] of TEXTE)for(const t of [...g.teile,...(g.kuenftig||[]).flatMap(z=>z.teile||[])])geh(t.inhalt,id+' '+t.schluessel);assert.deepEqual(falsch,[]);
});

test('Eine neue Ausgabe fällt auf: Auf der amtlichen Seite steht nicht mehr, was da stehen muss',()=>{
  for(const v of ABLAGE){assert.match(v.url,/^https:/);if(v.url===ARGEBAU)assert.ok(v.wache?.length>=10,v.id)}
  const s=seitentext('<ul><li><a href="IndexSearch.aspx?File=1">Muster-Leitungsanlagen&shy;-Richtlinie\n MLAR) Fassung 10.02.2015 zuletzt ge&auml;ndert durch Beschluss der Fachkommission Bauaufsicht vom 24. April 2026 .pdf</a></li></ul><script>var x="Ausgabe"</script>');
  assert.ok(s.includes(VORSCHRIFTEN.find(v=>v.id==='bund-mlar26').wache));assert.ok(seitentext('<a href="/sites/2025-12/baubestimmungen_h-vv_tb-stand_20-november_2025.pdf.pdf">PDF</a>').includes(VORSCHRIFTEN.find(v=>v.id==='bund-mlar').wache));assert.ok(!s.includes('var x'));assert.ok(seitentext('<a href="/sites/2026-10/LBauO_2026.pdf">PDF</a>').includes(VORSCHRIFTEN.find(v=>v.id==='mv-lbauo').wache));assert.throws(()=>ausAblage({}),/ablage_ohne_teile/);
});

test('Assistent und Connector bekommen die Richtlinie im Wortlaut, mit dem Satz, was sie gilt; Muster nur, wo sie helfen',async()=>{
  const d={office_vorschriften:VORSCHRIFTEN.map(v=>({...v,...(TEXTE.has(v.id)?{stand:TEXTE.get(v.id).stand,gilt_ab:TEXTE.get(v.id).giltAb||null}:{stand:'',gilt_ab:null}),fassungen:[],angekuendigt:[],teile_anzahl:TEXTE.get(v.id)?.teile.length||1,fehler:v.id==='bund-msysboer'?'neue_ausgabe: …':null})),office_vorschrift_teile:[...TEXTE].flatMap(([id,g])=>g.teile.map((t,i)=>({...t,vorschrift_id:id,reihenfolge:i,gilt_ab:null,gilt_bis:null}))),office_projekt_angaben:[],office_projektdokumente:[],office_machbarkeiten:[]},rufe=[];
  const from=t=>{const f=[];let ein=false,n=0;const q={select:()=>q,eq(k,v){f.push(r=>String(r[k])===String(v));return q},is(k,v){f.push(r=>(r[k]??null)===v);return q},in(k,v){f.push(r=>v.includes(r[k]));return q},order:()=>q,limit(x){n=x;return q},maybeSingle(){ein=true;return q},then(ok,schlecht){let l=(d[t]||[]).filter(r=>f.every(x=>x(r)));if(n)l=l.slice(0,n);return Promise.resolve({data:ein?l[0]??null:l,error:null}).then(ok,schlecht)}};return q};
  const sb={from,rpc:async(n,a)=>{rufe.push(a);return {data:[],error:null}}},frag=a=>vorschriftenLesen(sb,a,{K,L,heute:'2026-12-28'});
  const r=(await frag({frage:'Nr. 4.1.2 M-LAR',land:'BY'})).wortlaut[0];assert.equal(r.stelle,'Nr. 4.1.2 M-LAR');assert.match(r.wortlaut,/^4\.1\.2 Die Leitungen müssen/);assert.match(r.gilt,/^In Bayern eingeführt mit Nr\. A 2\.2\.1\.8 BayTB/);assert.match(r.seite,/stelle=bund-mlar:4-1:4\.1\.2$/);
  // Eine Nummer ohne eigenen Abschnitt, eine Zeichnung, eine neue Ausgabe
  assert.equal((await frag({frage:'BayTB A 2.2.1.8'})).wortlaut[0].stelle,'Nr. A 2.2.1 BayTB');assert.match((await frag({frage:'Feuerwehrflächen 9'})).wortlaut[0].wortlaut,/\[Bild: Bild 2/);assert.match((await frag({frage:'SysBöR 3'})).wortlaut[0].gilt,/neue Ausgabe; der Text hier ist noch die bisherige/);
  await frag({frage:'Rampe',land:'BY'});assert.ok(!rufe.at(-1).p_vorschriften.includes('bund-mbo')&&rufe.at(-1).p_vorschriften.includes('bund-mlar'));await frag({frage:'Rampe',land:'Saarland'});assert.ok(rufe.at(-1).p_vorschriften.includes('bund-mgarvo'));await frag({frage:'Rampe im Muster',land:'BY'});assert.ok(rufe.at(-1).p_vorschriften.includes('bund-mbo'));
});
