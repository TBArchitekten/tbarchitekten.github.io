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
  assert.ok(B.WACHT.includes('bw-lbo')&&!B.WACHT.includes('bw-lar')&&!B.WACHT.includes('by-baybo'));assert.equal(K.blattgesetz({id:'bw-lar',land:'BW'}),false);assert.equal(K.blattgesetz({id:'st-bauo',land:'ST'}),false);assert.equal(K.blattgesetz({id:'sh-vvtb',land:'SH'}),false);assert.equal(K.blattgesetz({id:'mv-garvo',land:'MV'}),false,'Schwerin führt nur Hefte mit Gesetzen');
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
  assert.deepEqual(ids('ST','Änderung der Bauordnung'),[],'dieses Blatt liest niemand');
  assert.deepEqual([ids('SH','Artikel 3 Änderung des Selbstbestimmungsstärkungsgesetzes'),ids('SH','Landesverordnung\nüber den Bau und Betrieb von Garagen\n(Garagenverordnung - GarVO)\nVom 2. Mai 2031'),ids('SL','Gesetz Nr. 2301 zur Änderung des Saarländischen Denkmalschutzgesetzes')],[['sh-sbstg'],['sh-garvo'],['sl-dschg']]);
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
  // Ein Gesetz mit einem anderen Titel: Die Liste nennt die Nummern aller geänderten Vorschriften.
  r=await B.weiterlesen('RP',{jahr:2030,nr:4},'2030-03-01',haus({[B.QUELLE.RP]:rp(5,'Landesgesetz zur Entlastung der Gemeinden').replace('Februar 2030</p>','Februar 2030<br><br>BS 2020-1, BS 213-1, BS 213-1-12, BS 224-2</p>')+rp(6,'Landesverordnung über die Zahl der Plätze').replace('Februar 2030</p>','Februar 2030<br><br>BS 2213-1 (neu)</p>')}));assert.deepEqual(r.neu.map(x=>[x.nr,x.betrifft]),[[5,['rp-lbauo','rp-dschg']],[6,[]]]);
  assert.deepEqual(['BS 213-1-1','BS 213-1-10, BS 1213-1','213-1 ohne Zeichen','BS Anhang I 168','BS 403-1 (neu); BS 403-1 (alt)'].map(B.ausRegister),[['rp-bauuntpruefvo'],[],[],[],['rp-lnrg']]);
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

/* Die Tabelle office_landesblatt im Speicher, dazu die Köpfe der Gesetze */
const datenbank=(blatt=[],koepfe=[])=>{const T={office_landesblatt:blatt,office_vorschriften:koepfe},b=(name)=>{const f=[],o=[];let n=1e9,tu=null;const q={
  select:()=>q,eq:(k,v)=>(f.push(x=>x[k]===v),q),neq:(k,v)=>(f.push(x=>!(v==='{}'&&!(x[k]||[]).length)),q),gte:(k,v)=>(f.push(x=>x[k]>=v),q),in:(k,v)=>(f.push(x=>v.includes(x[k])),q),is:(k,v)=>(f.push(x=>(x[k]??null)===v),q),order:(k,{ascending=true}={})=>(o.push([k,ascending?1:-1]),q),limit:x=>(n=x,q),
  upsert:z=>{tu=()=>{const l=T[name],da=l.find(x=>x.land===z.land&&x.jahr===z.jahr&&x.nr===z.nr);if(da)Object.assign(da,z);else l.push({offen:false,geprueft_am:null,...z})};return q},update:w=>{tu=()=>T[name].filter(x=>f.every(g=>g(x))).forEach(x=>Object.assign(x,w));return q},
  then:(ok,nein)=>{if(tu){tu();return Promise.resolve({data:null,error:null}).then(ok,nein)}const l=T[name].filter(x=>f.every(g=>g(x))).sort((x,y)=>{for(const [k,r] of o)if(x[k]!==y[k])return (x[k]>y[k]?1:-1)*r;return 0}).slice(0,n);return Promise.resolve({data:structuredClone(l),error:null}).then(ok,nein)}};return q};return {from:b,T}};
const frueher=h=>new Date(Date.now()-h*36e5).toISOString(),kiel=(nr,tag,titel,monat='01')=>'<div class="c-announcement__item" role="listitem"> <p class="c-announcement__topline"> GVOBl. Schl.-H. 2031/'+nr+' vom '+tag+'<span class="aural">: </span> </p> <p class="c-announcement__title"> <a href="https://verkuendungsportal.schleswig-holstein.de/home/gvobl/veroeffentlichungen/2031/2031_'+monat+'/2031-'+nr+'_x?nn=1"> '+titel+'</a> </p> <p class="c-announcement__date"> Vom 1. Januar 2031</p> </div>',kielPdf=(nr,monat='01')=>'https://verkuendungsportal.schleswig-holstein.de/home/gvobl/veroeffentlichungen/2031/2031_'+monat+'/2031-'+nr+'_x.pdf?__blob=publicationFile&v=1';
const saar=l=>l.map(([nr,tag])=>'<a href="/jportal/portal/t/x">Ausgabe Nr. '+nr+' vom '+tag+' / Amtsblatt des Saarlandes Teil I</a>').join('\n'),saarPdf=(nr,j=2031)=>'https://www.amtsblatt.saarland.de/jportal/docs/news_anlage/sl/pdf/VerkBl/ABl/ads_'+nr+'-'+j+'_teil_I_signed.pdf';

test('Schleswig-Holstein: die Nummern erscheinen nicht der Reihe nach; ein Lauf merkt vor, was neu ist, jeder folgende liest eines',async()=>{
  const seiten={[B.QUELLE.SH]:kiel(9,'14. Januar 2031','Gesetz zur &Auml;nderung der Landesbauordnung')+kiel(12,'10. Januar 2031','Gesetz zur Entlastung von Bürokratie')},rufe=[],h=haus(seiten,rufe),db=datenbank([],[{id:'sh-lbo',angekuendigt:[]},{id:'sh-sbstg',angekuendigt:[]}]),lauf=()=>B.landesblatt(db,{nur:'SH',heute:'2031-01-15',haus:h});
  let r=await lauf();assert.deepEqual([r.gelesen,r.offen,r.fertig,rufe],[[],['2031/12','2031/9'],false,[B.QUELLE.SH]]);assert.deepEqual(r.betrifft,['sh-lbo'],'sagt es schon der Titel, steht es gleich am Gesetz');assert.deepEqual(db.T.office_vorschriften[0].angekuendigt.map(x=>[x.fundstelle,x.titel]),[['GVOBl. Schl.-H. 2031/9','Gesetz zur Änderung der Landesbauordnung']]);
  assert.deepEqual(K.blattStand('SH',db.T.office_landesblatt),{am:'2026-12-22',nr:''},'bis dahin ist von Hand nachgesehen');
  // Jeder Lauf eine Anfrage, das älteste zuerst; auch wo der Titel nichts sagt
  seiten[kielPdf(12)]='Artikel 3\nÄnderung des Selbstbestimmungsstärkungsgesetzes';r=await lauf();assert.deepEqual([r.gelesen,r.betrifft,r.fertig,rufe.length],[['2031/12'],['sh-sbstg'],false,2]);assert.deepEqual(K.blattStand('SH',db.T.office_landesblatt),{am:'2031-01-10',nr:''});
  // Das andere lässt sich nicht holen: Es bleibt vorgemerkt, und die Seite sagt nicht, es sei gelesen.
  r=await lauf();assert.deepEqual([r.gelesen,r.offen,rufe.at(-1)],[[],['2031/9'],kielPdf(9)]);r=await lauf();assert.deepEqual([r.gelesen,r.offen,r.fertig,rufe.at(-1)],[[],[],true,B.QUELLE.SH]);assert.deepEqual(K.blattStand('SH',db.T.office_landesblatt).am,'2031-01-10');
  // Am nächsten Tag wieder
  for(const z of db.T.office_landesblatt)if(z.geprueft_am)z.geprueft_am=frueher(26);seiten[kielPdf(9)]='Gesetz zur Änderung der Landesbauordnung';r=await lauf();assert.deepEqual(r.gelesen,['2031/9']);assert.deepEqual(K.blattStand('SH',db.T.office_landesblatt).am,'2031-01-14');
  assert.equal(B.ausKiel(kiel(7,'22. Februar 2031','Landesverordnung über Muster')+'<div class="c-announcement__item">ohne Nummer</div>').length,1);
});

test('Saarland: Hefte mit Buchstaben, je Lauf eines; was fehlt, bleibt vorgemerkt; geprüft wird nur, was der Name des Heftes hergibt',async()=>{
  const seiten={'https://www.amtsblatt.saarland.de/':saar([['3A','17. Januar 2031'],['3','16. Januar 2031'],['2','9. Januar 2031']])+' Ausgabe Nr. 3 vom 16. Januar 2031 / Amtsblatt des Saarlandes Teil II',[saarPdf('2')]:'Verordnung über Muster',[saarPdf('3A')]:'Gesetz Nr. 2301 zur Änderung der Landesbauordnung\nVom 10. Januar 2031'},rufe=[],h=haus(seiten,rufe),db=datenbank([],[{id:'sl-lbo',angekuendigt:[]}]),lauf=()=>B.landesblatt(db,{nur:'SL',heute:'2031-01-20',haus:h});
  let r=await lauf();assert.deepEqual([r.gelesen,r.offen,r.fertig],[[],['2031/20','2031/30','2031/31'],false]);assert.deepEqual(rufe,['https://www.amtsblatt.saarland.de/']);
  r=await lauf();assert.deepEqual([r.gelesen,r.offen],[['2031/20'],[]]);r=await lauf();assert.deepEqual([r.gelesen,r.offen],[[],['2031/30']],'gibt es noch nicht');r=await lauf();assert.deepEqual([r.gelesen,r.betrifft],[['2031/31'],['sl-lbo']]);assert.deepEqual(rufe.slice(1),[saarPdf('2'),saarPdf('3'),saarPdf('3A')]);assert.equal(db.T.office_vorschriften[0].angekuendigt[0].fundstelle,'Amtsbl. I 2031 Nr. 3A');
  r=await lauf();assert.deepEqual([r.gelesen,r.fertig],[[],true]);
  assert.deepEqual(K.blattStand('SL',db.T.office_landesblatt),{am:'2031-01-09',nr:'2'},'Nr. 3 steht noch aus');for(const z of db.T.office_landesblatt)if(z.geprueft_am)z.geprueft_am=frueher(26);seiten[saarPdf('3')]='Bekanntmachung';r=await lauf();assert.deepEqual(r.gelesen,['2031/30']);assert.deepEqual(K.blattStand('SL',db.T.office_landesblatt),{am:'2031-01-17',nr:'3A'});
  for(const n of [1,20,31,492,529])assert.equal(K.heftNr('SL',n),B.heftNr('SL',n));assert.deepEqual([B.heftNr('SL',492),B.heftNr('SL',490),B.heftNr('BW',492),B.fundstelle('BW',2031,7)],['49B','49','492','GBl. 2031 Nr. 7']);
  // Nachsehen, was früher erschien: Nummer für Nummer, mit den Buchstaben
  const alt={[saarPdf('7',2030)]:'Inhalt\nGesetz Nr. 2300. Vom 2. Januar 2030\n1369_2 Amtsblatt des Saarlandes Teil I vom 14. Februar 2030\nText',[saarPdf('7A',2030)]:'Änderung des Denkmalschutzgesetzes',[saarPdf('9A',2030)]:'Nr. 9A'};r=await B.weiterlesen('SL',{jahr:2030,nr:69,am:'2030-01-01',ab:true},'2031-01-20',haus(alt));assert.deepEqual([kurz(r.neu),r.neu.map(x=>x.betrifft.join()),r.fertig],[['2030/70','2030/71','2030/91'],['','sl-dschg',''],true],'auch ein Heft, das es nur mit Buchstaben gibt');assert.equal(r.neu[0].am,'2030-02-14','der Tag des Heftes, nicht der des Gesetzes');
});

test('Ein dickes Heft füllt die Zeit eines Laufs: Der nächste liest ab der Seite weiter; was es ändert, sammelt sich an; bis dahin gilt es nicht als gelesen',async()=>{
  // Seite für Seite, zwei je Lauf
  const buch=['Gesetz über den Haushalt','Artikel 2\nÄnderung der Landesbauordnung','Tabellen','Tabellen','Artikel 9\nÄnderung der Garagenverordnung'],u=n=>'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2031/GBl2031'+String(n).padStart(3,'0')+'.pdf',geholt=[];
  const h=()=>{let voll=false;return {warte:async()=>{},text:async()=>null,voll:()=>voll,pdf:async(a,ab=0)=>{geholt.push([a,ab]);if(a===u(9))return {text:'GESETZBLATT Ausgegeben Stuttgart, 3. Februar 2031 Nr. 9\nVerordnung über Muster',seite:1,ganz:true};if(a!==u(8))return null;const von=Math.max(0,ab-1),bis=Math.min(buch.length,Math.max(ab,0)+2);voll=true;return {text:(von?'':'GESETZBLATT Ausgegeben Stuttgart, 1. Februar 2031 Nr. 8\n')+buch.slice(von,bis).join('\n'),seite:bis,ganz:bis===buch.length}}}};
  const db=datenbank([{land:'BW',jahr:2031,nr:7,am:'2031-01-20',titel:'',url:'',betrifft:[],offen:false,seite:0,geprueft_am:frueher(30)}],[{id:'bw-lbo',angekuendigt:[]},{id:'bw-gavo',angekuendigt:[]}]),lauf=()=>B.landesblatt(db,{nur:'BW',heute:'2031-02-05',haus:h()}),acht=()=>db.T.office_landesblatt.find(x=>x.nr===8);
  let r=await lauf();assert.deepEqual([r.gelesen,r.offen,r.betrifft,r.fertig],[[],['2031/8 bis S. 2'],['bw-lbo'],false],'nach einem dicken Heft ist Schluss');assert.deepEqual([acht().offen,acht().seite,acht().am,acht().geprueft_am],[true,2,'2031-02-01',null]);assert.equal(db.T.office_vorschriften[0].angekuendigt.length,1,'was schon zu sehen ist, steht gleich am Gesetz');assert.deepEqual(K.blattStand('BW',db.T.office_landesblatt),{am:'2031-01-20',nr:'7'});
  r=await lauf();assert.deepEqual([r.offen,geholt.at(-1)],[['2031/8 bis S. 4'],[u(8),2]]);r=await lauf();assert.deepEqual([r.gelesen,r.offen,r.betrifft],[['2031/8'],[],['bw-lbo','bw-gavo']]);assert.deepEqual([acht().offen,acht().seite,acht().betrifft],[false,0,['bw-lbo','bw-gavo']]);assert.equal(db.T.office_vorschriften[1].angekuendigt.length,1);
  r=await lauf();assert.deepEqual([r.gelesen,r.fertig],[['2031/9'],true]);assert.deepEqual(K.blattStand('BW',db.T.office_landesblatt),{am:'2031-02-03',nr:'9'});
});

test('Bricht ein Lauf mitten im Lesen ab, blockiert das Heft die anderen nicht: Es wartet bis zum nächsten Tag, sein Land vierzig Minuten',async()=>{
  const zeile=(land,x={})=>({land,jahr:2031,nr:1,am:'2031-01-02',titel:'',url:'https://example.invalid/',betrifft:[],offen:false,seite:0,geprueft_am:frueher(1),...x}),haengt={...haus({}),pdf:()=>new Promise(()=>{})},bald=()=>new Promise(r=>setTimeout(r,30));
  // Ein vorgemerktes Heft im Saarland, dazu Hessen, das seit gestern wartet
  let l=B.LAENDER.map(x=>zeile(x));l.push(zeile('SL',{nr:20,am:'2031-01-09',url:saarPdf('2'),offen:true,geprueft_am:null}));l.find(x=>x.land==='HE').geprueft_am=frueher(30);let db=datenbank(l);B.landesblatt(db,{heute:'2031-01-20',haus:haengt});await bald();
  const sl=db.T.office_landesblatt.find(x=>x.land==='SL'&&x.offen);assert.ok(sl.geprueft_am);let r=await B.landesblatt(db,{heute:'2031-01-20',haus:haus({})});assert.equal(r.land,'HE','die anderen kommen dran');assert.equal(await B.landesblatt(db,{heute:'2031-01-20',haus:haus({})}),null,'heute nicht noch einmal');
  sl.geprueft_am=frueher(21);db.T.office_landesblatt.find(x=>x.land==='SL'&&!x.offen).geprueft_am=frueher(21);r=await B.landesblatt(db,{heute:'2031-01-21',haus:haus({[saarPdf('2')]:'Bekanntmachung'})});assert.deepEqual([r.land,r.gelesen],['SL',['2031/20']],'am nächsten Tag wieder');
  // Eine Nummer mit fester Adresse, die niemand vorgemerkt hat
  l=B.LAENDER.map(x=>zeile(x));l.find(x=>x.land==='BW').geprueft_am=frueher(40);l.find(x=>x.land==='HE').geprueft_am=frueher(30);db=datenbank(l);B.landesblatt(db,{heute:'2031-01-20',haus:haengt});await bald();r=await B.landesblatt(db,{heute:'2031-01-20',haus:haus({})});assert.equal(r.land,'HE');
});

test('Eine Datei, die es zu einer Nummer der Liste nicht gibt, gilt nicht als gelesen',async()=>{
  const berlin='https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/',a=(n,t)=>'<a href="/x/ausgabe-nr-'+n+'.pdf" class="link" title="Seiten 1 - 8 / Heft Nr. '+n+' vom '+t+'&#34; (PDF-Dokument)">Heft</a>',r=await B.weiterlesen('BE',{jahr:2030,nr:3},'2030-03-01',haus({[berlin+'2030/']:a(4,'3.2.2030')}));
  assert.deepEqual(r.neu.map(x=>[x.nr,x.offen,!!x.geprueft_am]),[[4,true,true]]);
});

test('Ein Land je Lauf, das am längsten wartet; antwortet eines nicht, kommen die anderen trotzdem dran, und seine vorgemerkten Hefte am nächsten Tag',async()=>{
  const zeile=(land,x={})=>({land,jahr:2031,nr:1,am:'2031-01-02',titel:'',url:'https://example.invalid/',betrifft:[],offen:false,geprueft_am:frueher(1),...x}),alle=()=>B.LAENDER.map(l=>zeile(l));
  assert.equal(await B.landesblatt(datenbank(alle()),{heute:'2031-01-20',haus:haus({})}),null,'alle in den letzten zwölf Stunden angesehen');
  const l=alle();l.find(x=>x.land==='HE').geprueft_am=frueher(20);l.find(x=>x.land==='BW').geprueft_am=frueher(30);let r=await B.landesblatt(datenbank(l),{heute:'2031-01-20',haus:haus({})});assert.deepEqual([r.land,r.fertig],['BW',true]);
  // Etwas Vorgemerktes in Schleswig-Holstein geht vor; scheitert der Abruf, steht es zurück und das Land wartet vierzig Minuten.
  const m=alle();m.push(zeile('SH',{nr:4,am:'2031-01-05',url:kielPdf(4),offen:true,geprueft_am:null}));const db=datenbank(m),kaputt={...haus({}),pdf:async()=>{throw Error('landesblatt_503')}};await assert.rejects(B.landesblatt(db,{heute:'2031-01-20',haus:kaputt}),/^Error: SH landesblatt_503$/);
  const sh=db.T.office_landesblatt.filter(x=>x.land==='SH');assert.ok(sh.every(x=>x.geprueft_am));assert.ok(sh.some(x=>x.offen));assert.equal(await B.landesblatt(db,{heute:'2031-01-20',haus:kaputt}),null,'heute nicht noch einmal gleich');
  // Ein Land, von dem noch keine Nummer da ist, beginnt mit der, bis zu der von Hand nachgesehen wurde.
  const neu=datenbank([]);r=await B.landesblatt(neu,{nur:'SH',heute:'2026-12-28',haus:haus({[B.QUELLE.SH]:kiel(3,'2. Januar 2020','Alt')})});assert.equal(r.fertig,true);assert.deepEqual(neu.T.office_landesblatt.map(x=>[x.land,x.jahr,x.nr,x.am,!!x.geprueft_am]),[['SH',2026,112,'2026-12-22',true]]);
  await assert.rejects(B.landesblatt(datenbank([]),{nur:'SL',heute:'2026-12-28',haus:haus({})}),/landesblatt_unlesbar: SL/);
});

test('In Schleswig-Holstein zählt der Tag, nicht die Nummer: auch am Gesetz und bei dem, was eingearbeitet ist',()=>{
  const z=(nr,am)=>({land:'SH',jahr:2027,nr,titel:'Gesetz '+nr,am,betrifft:['sh-lbo'],url:'https://example.invalid/'+nr}),zeilen=[z(9,'2027-03-04'),z(40,'2027-02-01'),{...z(143,'2026-12-16'),jahr:2026}];
  assert.deepEqual(B.mitBlatt({id:'sh-lbo',land:'SH'},[],zeilen).map(x=>x.fundstelle),['GVOBl. Schl.-H. 2027/9','GVOBl. Schl.-H. 2027/40']);assert.deepEqual(B.mitBlatt({id:'sh-lbo',land:'SH',bis:'2027-02-01'},[],zeilen).map(x=>x.fundstelle),['GVOBl. Schl.-H. 2027/9']);
  assert.deepEqual([K.blattStand('BW',[{jahr:2026,nr:127,am:'2026-12-23'},{jahr:2027,nr:3,am:'2027-01-12'}]),K.blattStand('RP',[]),K.blattStand('BE',null)],[{am:'2027-01-12',nr:'3'},null,null]);
});
