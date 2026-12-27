// Die Gesetzblätter der Länder mitlesen (27.12.2026): erfundene Nummern in der Form der amtlichen Seiten, kein Netz. Was die Datenbank daraus macht, prüft
// tests/sql/office-vorschriften-acceptance.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as B from '../supabase/functions/office-vorschriften/landesblatt.mjs';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
const require=createRequire(import.meta.url),K=require('../vorschriften-kern.js');
const ids=(land,t)=>B.betroffen(land,t).map(x=>x.id),kurz=l=>l.map(x=>x.jahr+'/'+x.nr);
/* Ein Haus, das es nicht gibt: seiten[adresse] ist Text; was fehlt, ist 404. */
const haus=(seiten,rufe=[])=>({warte:async()=>{},text:async(u,f)=>{rufe.push(f?[u,f]:u);return seiten[u]??null},pdf:async u=>{rufe.push(u);return seiten[u]??null}});

test('Jedes Gesetz eines Landes, dessen Blatt das Office mitliest, wird dort auch gesucht; Richtlinien nicht, sie stehen im Ministerialblatt',()=>{
  assert.deepEqual([...K.MITGELESEN].sort(),[...B.LAENDER].sort());
  for(const land of B.LAENDER){const soll=VORSCHRIFTEN.filter(v=>v.land===land&&K.blattgesetz(K.kopf(v))).map(v=>v.id).sort();assert.deepEqual(Object.keys(B.NAMEN[land]).sort(),soll,land);assert.ok(B.ANFANG[land].nr>0&&/^2026-(?:07|12)-/.test(B.ANFANG[land].am));assert.match(B.QUELLE[land],/^https:/)}
  assert.ok(B.WACHT.includes('bw-lbo')&&!B.WACHT.includes('bw-lar')&&!B.WACHT.includes('by-baybo'));assert.equal(K.blattgesetz({id:'bw-lar',land:'BW'}),false);assert.equal(K.blattgesetz({id:'sl-lbo',land:'SL'}),false);assert.equal(K.blattgesetz({id:'mv-garvo',land:'MV'}),false,'Schwerin führt nur Hefte mit Gesetzen');
});

test('Fünf Formen, in denen ein Blatt ein Gesetz ändert; wer es nur nennt, ändert es nicht',()=>{
  assert.deepEqual(ids('BW','Artikel 3\nÄnderung der Landesbauordnung\nDie Landesbauordnung wird geändert.'),['bw-lbo']);
  assert.deepEqual(ids('BW','Die Landesbauordnung für Baden-Württemberg in der Fassung vom 1. März 2030 (GBl. Nr. 4), die zuletzt durch Artikel 2 des Gesetzes vom 3. Mai 2031 (GBl. Nr. 9) geändert worden ist, wird wie folgt geändert:'),['bw-lbo']);
  assert.deepEqual(ids('BW','In § 5 Absatz 2 der Garagenverordnung vom 7. Juli 2030 (GBl. S. 3), die zuletzt durch Verordnung vom 1. Mai 2031 (GBl. Nr. 8) geändert worden ist, wird das Wort »vier« durch das Wort »fünf« ersetzt.'),['bw-gavo']);
  assert.deepEqual(ids('HH','Gleichzeitig tritt die Verkaufsstättenverordnung vom 5. August 2030 (HmbGVBl. S. 4) außer Kraft.'),['hh-vkvo']);
  assert.deepEqual(ids('NI','Niedersächsische Verordnung über den Bau und Betrieb von Beherbergungsstätten\n(Niedersächsische Beherbergungsstättenverordnung — NBeStättVO)\nVom 2. Mai 2031'),['ni-nbestaettvo']);
  assert.deepEqual(ids('HH','Verordnung zum Neuerlass der Bauvorlagenverordnung und der Prüfverordnung'),['hh-bauvorlvo']);
  // Getrennt am Zeilenende, im Genitiv, mit dem Land davor
  assert.deepEqual(ids('HE','Gesetz zur Änderung des Hessischen Denk-\nmalschutzgesetzes und der Hessischen Bau-\nordnung'),['he-dschg']);assert.deepEqual(ids('HE','Änderung der Hessischen Bauordnung'),['he-hbo']);
  assert.deepEqual(ids('BE','Änderung der Bauordnung für Berlin und des Denkmalschutzgesetzes Berlin'),['be-bauobln']);
  // Die Verfahrensverordnung zur Landesbauordnung ist nicht die Landesbauordnung.
  assert.deepEqual(ids('BW','Änderung der Verfahrensverordnung zur Landesbauordnung'),['bw-lbovvo']);
  for(const [land,t] of [['BW','nach § 2 Absatz 9 der Landesbauordnung in der Fassung vom 5. März 2030 (GBl. S. 3), zuletzt geändert am 1. Mai 2031, in der jeweils geltenden Fassung. § 4 wird wie folgt geändert:'],
    ['HE','berücksichtigt das dritte Gesetz zur Änderung der Hessischen Bauordnung (GVBl. 2030 Nr. 66)'],['HH','Die Verordnung zum Hamburgischen Wohn- und Betreuungsqualitätsgesetz vom 26. Juli 2030 (HmbGVBl. S. 3) wird wie folgt geändert:'],
    ['HE','werden die Wörter „Garagenverordnung vom 13. Mai 2030 (GVBl. Nr. 18), geändert durch Verordnung vom 1. Dezember 2031 (GVBl. Nr. 90),“ gestrichen. Nr. 18 wird wie folgt geändert:'],['BW','Die Landesbauordnung gilt entsprechend.']])assert.deepEqual(ids(land,t),[],t.slice(0,60));
  assert.deepEqual(ids('SL','Änderung der Landesbauordnung'),[]);
});

test('Feste Adressen: weiter nach der letzten Nummer, über eine Lücke hinweg, höchstens vier; nach dem Jahreswechsel mit der ersten',async()=>{
  const u=(j,n)=>'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/'+j+'/GBl'+j+String(n).padStart(3,'0')+'.pdf',blatt=(j,n,titel,rest='')=>'GESETZBLATT\nFÜR BADEN-WÜRTTEMBERG\n'+j+' Ausgegeben Stuttgart, Mittwoch, 3. Februar '+j+' Nr. '+n+'\n'+titel+'\nVom 1. Februar '+j+'\n'+rest;
  let rufe=[],r=await B.weiterlesen('BW',{jahr:2030,nr:12},'2030-02-10',haus({[u(2030,13)]:blatt(2030,13,'Verordnung über Muster'),[u(2030,17)]:blatt(2030,17,'Gesetz zur Änderung der Landesbauordnung und anderer Vorschriften','Artikel 1\nÄnderung der Landesbauordnung')},rufe));
  assert.deepEqual(kurz(r.neu),['2030/13','2030/17']);assert.equal(r.fertig,true);assert.deepEqual(r.neu[1],{land:'BW',jahr:2030,nr:17,am:'2030-02-03',titel:'Gesetz zur Änderung der Landesbauordnung und anderer Vorschriften',url:u(2030,17),betrifft:['bw-lbo']});assert.equal(rufe.length,13,'acht fehlende Nummern hintereinander, dann ist Schluss');
  r=await B.weiterlesen('BW',{jahr:2030,nr:1},'2030-02-10',haus(Object.fromEntries([2,3,4,5,6].map(n=>[u(2030,n),blatt(2030,n,'Verordnung über Muster')]))));assert.deepEqual([kurz(r.neu),r.fertig],[['2030/2','2030/3','2030/4','2030/5'],false]);
  r=await B.weiterlesen('BW',{jahr:2030,nr:90},'2031-01-05',haus({[u(2031,1)]:blatt(2031,1,'Verordnung über Muster')}));assert.deepEqual([kurz(r.neu),r.fertig],[['2031/1'],true]);
  r=await B.weiterlesen('BW',{jahr:2030,nr:90},'2030-12-30',haus({[u(2031,1)]:blatt(2031,1,'Zu früh')}));assert.deepEqual([r.neu,r.fertig],[[],true]);
  // Ein Blatt, das sich nicht lesen lässt, zählt trotzdem als gesehen; sein Tag ist dann der, an dem das Office es sah.
  r=await B.weiterlesen('BW',{jahr:2030,nr:90},'2030-12-30',haus({[u(2030,91)]:''}));assert.deepEqual(r.neu.map(x=>[x.nr,x.am,x.titel,x.betrifft]),[[91,'2030-12-30','',[]]]);
  // Hessen setzt den Kopf gesperrt.
  r=await B.weiterlesen('HE',{jahr:2030,nr:1},'2030-12-30',haus({'https://starweb.hessen.de/cache/GVBL/2030/00002.pdf':'Gesetz- und Verordnungsblatt\nfür das Land Hessen\n20 3 0 Wi e sb ad en, d en 1 9. N ov emb e r 2 03 0 Nr . 2\nGesetz zur Änderung der Hessischen Bauordnung\nVom 17. November 2030'}));assert.deepEqual([r.neu[0].am,r.neu[0].betrifft],['2030-11-19',['he-hbo']]);
});

test('Listen: Berlin, Hamburg, Niedersachsen und Rheinland-Pfalz, jede in ihrer Form; eine Liste ohne Nummern ist ein Fehler, keine Ruhe',async()=>{
  const berlin='https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/',a=(n,t)=>'<a href="/sen/justiz/service/gesetze-und-verordnungen/2030/ausgabe-nr-'+n+'.pdf?ts=17" class="link" title="Herunterladen &#34;Seiten 1 - 8 / Heft Nr. '+n+' vom '+t+'&#34; (PDF-Dokument)">Heft</a>';
  let r=await B.weiterlesen('BE',{jahr:2030,nr:3},'2030-03-01',haus({[berlin+'2030/']:a(5,'7.2.2030')+a(3,'1.2.2030')+a(4,'3.2.2030'),'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2030/ausgabe-nr-4.pdf':'Artikel 1\nÄnderung der Bauordnung für Berlin'}));
  assert.deepEqual(r.neu.map(x=>[x.nr,x.am,x.titel,x.betrifft.join()]),[[4,'2030-02-03','Änderung der Bauordnung für Berlin','be-bauobln'],[5,'2030-02-07','','']]);await assert.rejects(B.weiterlesen('BE',{jahr:2030,nr:3},'2030-03-01',haus({[berlin+'2030/']:'<p>Wartung</p>'})),/landesblatt_unlesbar: BE/);
  const hh=(n,t,c)=>({link:'https://www.luewu.de/gvbl/'+n+'/',title:{rendered:'Ausgabe Nr. '+n+' vom '+t+', Seiten 7 &#8211; 9'},content:{rendered:c}}),rufe=[],hamburg=l=>({warte:async()=>{},text:async u=>{rufe.push(u);return JSON.stringify(l)},pdf:async()=>null});
  r=await B.weiterlesen('HH',{jahr:2030,nr:7},'2030-03-01',hamburg([hh(9,'20.02.2030','<p>Gesetz<br />\nzur Änderung der Hamburgischen Bauordnung</p>'),hh(8,'13.02.2030','<p>Verordnung</p>'),hh(7,'01.02.2030','')]));assert.deepEqual(r.neu.map(x=>[x.nr,x.am,x.betrifft.join()]),[[8,'2030-02-13',''],[9,'2030-02-20','hh-hbauo']]);assert.match(rufe[0],/^https:\/\/www\.luewu\.de\/wp-json\//);
  // Niedersachsen: Das Jahr steht nicht bei jeder Nummer in einem eigenen Feld.
  const ni=(nr,mehr={})=>({fields:Object.fromEntries(Object.entries({proclamation_nr:String(nr),proclamation_date:'2030-02-1'+nr%10+'T08:00:00.000Z',fundstelle:'Nds. GVBl. - 2030, Nr. '+nr,title:'Gesetz '+nr,...mehr}).map(([k,v])=>['metaData.'+k,[v]]))}),s='https://www.verkuendung-niedersachsen.de',gefragt=[];
  r=await B.weiterlesen('NI',{jahr:2030,nr:11,am:'2030-02-11'},'2030-03-01',haus({[s+'/api/search']:JSON.stringify({hits:{hits:[ni(13,{proclamation_year:2030}),ni(12),ni(11)]}}),[s+'/api/ndsgvbl/2030/12']:JSON.stringify({mainDocument:{file:{downloadLink:'/api/datei/12'}}}),[s+'/api/datei/12']:'Änderung der Niedersächsischen Bauordnung'},gefragt));
  assert.deepEqual(r.neu.map(x=>[x.nr,x.am,x.titel,x.betrifft.join(),x.url]),[[12,'2030-02-12','Gesetz 12','ni-nbauo',s+'/ndsgvbl/2030/12'],[13,'2030-02-13','Gesetz 13','',s+'/ndsgvbl/2030/13']]);assert.equal(gefragt[0][1].bool.must[1].range['metaData.proclamation_date'].gte,'2030-02-11');
  const rp=(n,t)=>'<li class="ckan__result"><h2 class="h4 promulgation__header">'+t+'</h2><p>Vom 1. Februar 2030</p><h6>Jahrgang</h6><div>2030</div><h6>Nummer</h6><div>'+n+'</div><h6>Verkündungsdatum</h6><div>0'+n+'.02.2030</div><a href="https://upload.open.rlp.de/x/gvbl-'+n+'.pdf">Download</a></li>',pfalz=[];
  r=await B.weiterlesen('RP',{jahr:2030,nr:4},'2030-03-01',haus({[B.QUELLE.RP]:rp(5,'Landesgesetz zur &Auml;nderung der Landesbauordnung Rheinland-Pfalz')+rp(4,'Alt')},pfalz));assert.deepEqual(r.neu.map(x=>[x.nr,x.am,x.betrifft.join(),x.url]),[[5,'2030-02-05','rp-lbauo','https://upload.open.rlp.de/x/gvbl-5.pdf']]);assert.deepEqual(pfalz,[B.QUELLE.RP],'die Datei selbst holt das Office nicht');
});

test('Parlamentsdokumentation: Thüringen und Mecklenburg-Vorpommern, das neueste Heft zuerst; Schwerin bekommt eine lange Pause und ein Heft je Abruf',async()=>{
  const heft=(id,nr,jahr,date)=>({id,title:'Gesetz- und Verordnungsblatt Nr. '+nr+'/'+jahr,date,kind:'Gesetz- und Verordnungsblatt',number:String(nr)}),antwort=l=>JSON.stringify({success:true,data:JSON.stringify({count:l.length,docs:l})});
  const lauf=async(land,letzte,l,texte)=>{const pausen=[],gefragt=[],b=B.QUELLE[land],r=await B.weiterlesen(land,letzte,'2031-02-01',{warte:async ms=>{pausen.push(ms)},text:async(u,f,formular)=>{gefragt.push([u,JSON.parse(f.data),formular]);return antwort(l)},pdf:async u=>texte[u.replace(b+'dokument/','')]??null});return {...r,pausen,gefragt}};
  let r=await lauf('TH',{jahr:2030,nr:11},[heft(904,2,2031,'20.01.2031'),heft(903,1,2031,'05.01.2031'),heft(902,12,2030,'23.12.2030'),heft(901,11,2030,'27.11.2030')],{902:'Verordnung über Muster',903:'Artikel 7\nÄnderung der Thüringer Bauordnung',904:'Gesetz'});
  assert.deepEqual(r.neu.map(x=>[x.jahr+'/'+x.nr,x.am,x.titel,x.betrifft.join(),x.url]),[['2030/12','2030-12-23','','',B.QUELLE.TH+'dokument/902'],['2031/1','2031-01-05','Änderung der Thüringer Bauordnung','th-thuerbo',B.QUELLE.TH+'dokument/903'],['2031/2','2031-01-20','','',B.QUELLE.TH+'dokument/904']]);assert.equal(r.fertig,true);
  assert.equal(r.gefragt.length,1);assert.equal(r.gefragt[0][0],B.QUELLE.TH+'Fulltext/Search');assert.equal(r.gefragt[0][2],true);assert.deepEqual([r.gefragt[0][1].sort,r.gefragt[0][1].tags[0].id],[2,'4']);
  // Zwischen den Heften fehlen Nummern: Schwerin führt nur die mit einem Gesetz.
  r=await lauf('MV',{jahr:2030,nr:21},[heft(72,27,2030,'22.09.2030'),heft(71,23,2030,'31.07.2030'),heft(70,21,2030,'21.07.2030')],{71:'Das Denkmalschutzgesetz in der Fassung der Bekanntmachung vom 6. Januar 2020 (GVOBl. M-V S. 12), das zuletzt durch Gesetz vom 4. Dezember 2029 (GVOBl. M-V S. 7) geändert worden ist, wird wie folgt geändert:'});
  assert.deepEqual([kurz(r.neu),r.neu[0].betrifft,r.fertig,r.pausen],[['2030/23'],['mv-dschg'],false,[75000]]);
  await assert.rejects(lauf('TH',{jahr:2030,nr:11},[],{}),/landesblatt_unlesbar: TH/);
  // Zwei Gesetze warten auf ein Bundesgesetz: Die Migration legt das Heft dazu an, und ihr Text reicht nur bis zu dem davor.
  for(const id of ['mv-lbauo','mv-dschg']){const v=VORSCHRIFTEN.find(x=>x.id===id);assert.equal(v.bis,'2026/20');assert.equal(B.mitBlatt(v,[],[{land:'MV',jahr:2026,nr:21,titel:'Erstes Gesetz',am:'2026-07-21',betrifft:[id],url:'https://example.invalid/'}]).length,1)}
});

test('Am Gesetz steht, was seit seiner Fassung verkündet ist; eingearbeitet (bis), verschwindet es; seine eigenen Ankündigungen mit Tag bleiben',()=>{
  const z=(nr,b,mehr={})=>({land:'BW',jahr:2027,nr,titel:'Gesetz '+nr,am:'2027-02-0'+nr,betrifft:b,url:'https://example.invalid/'+nr,...mehr}),zeilen=[z(3,['bw-lbo']),z(5,['bw-lbo','bw-gavo'],{titel:''}),z(4,['bw-nrg']),z(120,['bw-lbo'],{jahr:2026}),z(6,['bw-lbo'],{land:'HE'})],v={id:'bw-lbo',land:'BW'},eigen=[{ab:'2028-01-01',was:'§ 5',fundstelle:'GBl. 2026 Nr. 99'}];
  let l=B.mitBlatt(v,eigen,zeilen);assert.deepEqual(l.map(x=>x.fundstelle),['GBl. 2026 Nr. 99','GBl. 2027 Nr. 5','GBl. 2027 Nr. 3']);assert.deepEqual(l[1],{titel:'Änderung',vom:'',am:'2027-02-05',fundstelle:'GBl. 2027 Nr. 5',url:'https://example.invalid/5',da:false});
  l=B.mitBlatt({...v,bis:'2027/3'},eigen,zeilen);assert.deepEqual(l.map(x=>x.fundstelle),['GBl. 2026 Nr. 99','GBl. 2027 Nr. 5']);assert.deepEqual(B.mitBlatt({...v,bis:'2027/5'},[],zeilen),[]);
  assert.deepEqual(B.mitBlatt({id:'by-baybo',land:'BY'},eigen,zeilen),eigen);assert.deepEqual(B.mitBlatt({id:'bw-lar',land:'BW'},undefined,zeilen),[]);
});
