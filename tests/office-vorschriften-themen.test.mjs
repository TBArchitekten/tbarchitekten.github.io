// Vorschriften nach Themen (25.12.2026): Jeder Satz hat eine Fundstelle und einen Beleg im Wortlaut, und was das Office zeigt, richtet sich nach dem
// Text, der gilt. Die Sätze zur LBO werden hier gegen das ganze Gesetz geprüft (es liegt im Repo); die zum Bund und zu Bayern prüft
// scripts/vorschriften/anker.mjs gegen die amtlichen Quellen, denn die Tests gehen nicht ins Netz. Rein, ohne Datenbank.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {VORSCHRIFTEN} from '../supabase/functions/office-vorschriften/quellen.mjs';
const require=createRequire(import.meta.url),lies=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const T=require('../vorschriften-themen.js'),K=require('../vorschriften-kern.js'),W=require('../karten-werkzeuge.js'),LBO=JSON.parse(lies('supabase/functions/office-vorschriften/bw-lbo.json')),AUSZUG=JSON.parse(lies('tests/browser/fixtures/vorschriften.json'));
const LISTE=VORSCHRIFTEN.map(v=>({...v})),LAENDER=['BUND','BY','BW'],alle=LAENDER.flatMap(l=>T.THEMEN.flatMap(t=>K.zeilen(t,l).map((z,i)=>({t,l,z,i}))));
const teile=l=>new Map(l.flatMap(v=>v.teile.map(t=>[v.id+' '+t.schluessel,t]))),bw=teile([{id:'bw-lbo',teile:LBO}]),by=teile(AUSZUG.vorschriften);

test('Jeder Satz hat eine Fundstelle, die es gibt, mindestens einen Anker und liest sich in einem Zug',()=>{
  assert.ok(T.THEMEN.length>=55&&alle.length>=450);assert.equal(new Set(T.THEMEN.map(t=>t.id)).size,T.THEMEN.length);const g=new Set(T.GRUPPEN.map(x=>x[0])),ids=new Set(LISTE.map(v=>v.id));
  for(const t of T.THEMEN){assert.match(t.id,/^[a-z]{3,20}$/);assert.ok(g.has(t.gruppe),t.id);assert.ok(t.name.length<44&&t.worte.length>10,t.id);assert.ok(t.bund||t.by||t.bw,t.id);assert.deepEqual(Object.keys(t).filter(k=>!['id','gruppe','name','worte','alle','bund','by','bw','normen','verweis'].includes(k)),[],t.id)}
  for(const {t,l,z,i} of alle){
    const wo=t.id+' '+l+' '+i;assert.ok(z.v&&z.s,wo+': Fundstelle');assert.ok(ids.has(z.v),wo+': '+z.v+' steht nicht in quellen.mjs');assert.ok(z.v.startsWith(l.toLowerCase()+'-')||l!=='BUND'&&K.REGELWERK.has(z.v)&&z.v.startsWith('bund-'),wo+': im Land nur sein eigenes Recht und die Richtlinien, die es einführt');
    assert.ok(z.anker.length>=1&&z.anker.every(a=>a.trim().length>=4&&a.length<140),wo+': Anker');assert.match(z.satz,/^[A-ZÄÖÜ0-9«].*[.]$/,wo+': '+z.satz);assert.ok(z.satz.length<=290,wo+': '+z.satz.length+' Zeichen');assert.doesNotMatch(z.satz,/\b(du|dein|dich|ihr müsst)\b|\s\s|;;|\.\./i,wo);
  }
  // «Nicht im Office» steht nur bei Vorschriften, deren Wortlaut es wirklich nicht hat.
  for(const t of T.THEMEN)for(const [l,namen] of Object.entries(t.verweis||{}))for(const n of namen){const k=/\(([^)]+)\)/.exec(n)?.[1];if(k)assert.ok(!LISTE.some(v=>v.land===l&&(v.kuerzel===k||v.kuerzel.startsWith(k+' ')||k.startsWith(v.kuerzel+' '))),t.id+': '+n+' steht im Office')}
  // Normen nennt das Office nur beim Namen: kein Maß aus ihnen, weil ihr Text nicht frei ist.
  for(const t of T.THEMEN)for(const n of t.normen||[])assert.match(n,/^(DIN|ASR)/,t.id);
});

test('Richtlinien, BayTB, VOB und DSGVO: Jeder Anker steht im Text, der hier liegt',()=>{
  const da=new Map(VORSCHRIFTEN.filter(v=>v.art==='ablage').flatMap(v=>JSON.parse(lies('vorschriften-texte/'+v.quelle)).teile.map(t=>[v.id+' '+t.schluessel,t]))),ids=new Set(VORSCHRIFTEN.filter(v=>v.art==='ablage').map(v=>v.id)),l=alle.filter(x=>ids.has(x.z.v));assert.ok(l.length>=110,String(l.length));
  for(const {t,z,l:land} of l){assert.ok(da.has(z.v+' '+z.s),t.id+': '+z.v+' '+z.s);assert.equal(K.pruefe(z,da,'2026-12-25'),'gilt',t.id+' '+land+': '+z.satz)}
  // Baden-Württemberg hat eigene Fassungen: Aus dem Muster steht dort nur, was seine VwV TB unverändert übernimmt.
  assert.deepEqual([...new Set(alle.filter(x=>x.l==='BW'&&x.z.v.startsWith('bund-')).map(x=>x.z.v))].sort(),['bund-mlueftung','bund-mvvtb']);
  // Garage, Nachbar, Denkmal, Bauvorlagen, Nachweise, Versammlung und Läden: Dort hat Baden-Württemberg eigene Verordnungen, und jede ist vertreten.
  for(const [th,v] of [['garage','bw-gavo'],['nachbar','bw-nrg'],['denkmal','bw-dschg'],['bauvorlagen','bw-lbovvo'],['nachweise','bw-lbovvo'],['versammlung','bw-vstaettvo'],['verkauf','bw-vkvo'],['technikpruefung','bw-gavo'],['solar','bw-klimag'],['solar','bw-pvpfvo'],['feuerstaette','bw-feuvo'],['hochwasser','bw-wg'],['natur','bw-natschg']])assert.ok(K.zeilen(th,'BW').filter(z=>z.v===v).length>=(th==='technikpruefung'?1:3),th);
  assert.ok(K.zeilen('bauvorlagen','BW').some(z=>z.v==='bw-lkreiwig'&&/500 m³ Bodenaushub/.test(z.satz)));
  for(const v of ['bw-lar','bw-luear','bw-holzbaurl','bw-indbaurl','bw-feuerwehr','bw-vwvtb'])assert.ok(alle.some(x=>x.l==='BW'&&x.z.v===v),v);
  // Was das Muster zu Nr. 1 der Holzbaurichtlinie sagt (höchstens 400 m²), gilt dort nicht.
  assert.ok(!K.zeilen('holzbau','BW').some(z=>/400 m²/.test(z.satz)));assert.ok(K.zeilen('holzbau','BY').some(z=>/400 m²/.test(z.satz)));
});

test('Kamin: Für Holz im Neubau gilt in jedem Land die strengere Regel des Bundes, und der Satz des Landes sagt es dazu',()=>{
  const bund=K.zeilen('feuerstaette','BUND');assert.ok(bund.length>=6);assert.deepEqual([bund[0].v,bund[0].s,bund[0].a],['bund-bimschv1','19','1']);assert.ok(bund.some(z=>/Flachdach/.test(z.satz)&&/20°/.test(z.satz)));
  for(const l of ['BY','BW'])for(const z of K.zeilen('feuerstaette',l).filter(z=>/1 m von der Dachfläche/.test(z.satz)))assert.match(z.satz,/§ 19 der 1\. BImSchV/,l+': '+z.satz);
  // Was ein offener Kamin braucht, steht in beiden Ländern.
  for(const l of ['BY','BW'])for(const w of [/80 cm/,/50 cm nach vorn/,/Lüftungsanlage oder Dunstabzug/,/feuerbeständigen Unterbau/])assert.ok(K.zeilen('feuerstaette',l).some(z=>w.test(z.satz)),l+' '+w);
});

test('Neben der Bauordnung: Grundwasser, Boden, Ufer, Biotope, Nebenanlagen, Lärm, Sanierungsgebiet und Eigentumswohnungen haben ihren Satz in jedem Land',()=>{
  const da=(thema,land,v,s)=>K.zeilen(thema,land).some(z=>z.v===v&&z.s===s);
  for(const [t,v,s] of [['hochwasser','bund-whg','9'],['hochwasser','bund-whg','49'],['hochwasser','bund-whg','52'],['natur','bund-bnatschg','61'],['natur','bund-bnatschg','30'],['natur','bund-bnatschg','34'],['ortsrecht','bund-baugb','144'],['ortsrecht','bund-baugb','172'],['wohnung','bund-weg','7'],['hochwasser','bund-bbodschg','4'],['zulaessig','bund-baugb','14'],['nutzung','bund-baunvo','12'],['nutzung','bund-baunvo','14'],['nutzung','bund-baunvo','15'],['schall','bund-bimschg','22']])assert.ok(da(t,'BUND',v,s),t+' '+v+' '+s);
  for(const s of ['20','30','70'])assert.ok(da('hochwasser','BY','by-wg',s),'BayWG '+s);for(const s of ['28','29','43','65'])assert.ok(da('hochwasser','BW','bw-wg',s),'WG '+s);for(const s of ['21','33','33a'])assert.ok(da('natur','BW','bw-natschg',s),'NatSchG '+s);assert.ok(da('gruen','BW','bw-natschg','21a'));
  // Ein altes Haus abbrechen, Wald roden, an der Bundesstraße bauen.
  for(const [t,l,v,s] of [['ortsrecht','BY','by-zwewg','1'],['ortsrecht','BY','by-zwewg','2'],['ortsrecht','BW','bw-zwewg','2'],['ortsrecht','BW','bw-zwewg','3'],['natur','BY','by-waldg','9'],['natur','BY','by-imschg','9'],['feuerstaette','BY','by-imschg','7'],['zufahrt','BUND','bund-fstrg','9']])assert.ok(da(t,l,v,s),l+' '+v+' '+s);
  // Was im Land gilt, steht dort im Wortlaut und nicht mehr als Hinweis auf ein Gesetz, das fehlt.
  assert.deepEqual(K.THEMEN.find(t=>t.id==='hochwasser').verweis?.BW||[],[]);assert.ok(da('denkmal','BY','by-dschg','8'));assert.ok(da('zufahrt','BY','by-strwg','23'));
  // Eigentumswohnungen gibt es erst ab zwei Wohnungen: Ein Einfamilienhaus betrifft das nicht.
  assert.ok(K.zeilen('wohnung','BUND').every(z=>z.we===2));
  for(const [q,id] of Object.entries({'Bauwasserhaltung':'hochwasser','Tiefgarage im Grundwasser':'hochwasser','Sanierungsgebiet':'ortsrecht','Aufteilungsplan':'wohnung','Natura 2000':'natur','Altlasten':'hochwasser','Veränderungssperre':'zulaessig','Schwimmbecken im Garten':'nutzung','Schornsteinhöhe Flachdach':'feuerstaette','Erdsonde':'hochwasser','Gewässerrandstreifen':'hochwasser','Fassadenbeleuchtung':'natur','Streuobstwiese':'natur','Schottergarten':'gruen','Zweckentfremdung':'ortsrecht','Ersatzwohnraum':'ortsrecht','Wald roden':'natur','Bundesstraße':'zufahrt'}))assert.ok(K.themen(q).slice(0,2).some(t=>t.id===id),q+': '+K.themen(q).slice(0,3).map(t=>t.id));
});

test('Baden-Württemberg: Jeder Anker steht im geltenden Absatz der LBO',()=>{
  const l=alle.filter(x=>x.l==='BW'&&x.z.v==='bw-lbo');assert.ok(l.length>150);
  for(const {t,z,i} of l)assert.equal(K.pruefe(z,bw,'2026-12-25'),'gilt',t.id+' BW '+i+': '+z.satz+' ('+z.s+'/'+z.a+')');
});

test('Bayern im Auszug: Anker gelten heute; zum 01.01.2027 tritt an ihre Stelle, was das Bauturbo-Gesetz ändert',()=>{
  const da=alle.filter(x=>x.l==='BY'&&by.has(x.z.v+' '+x.z.s));assert.ok(da.length>=40,da.length+" Sätze im Auszug");
  for(const {t,z} of da)assert.equal(K.pruefe(z,by,'2026-12-25','2026-05-01'),z.ab?'ab':'gilt',t.id+': '+z.satz);
  const j=new Map(by);for(const x of AUSZUG.januar.teile)j.set('by-baybo '+x.schluessel,x);
  const flur=K.zeilen('flur','BY'),stufen=flur.find(z=>z.bis),laubengang=flur.find(z=>z.ab);assert.equal(K.pruefe(stufen,by,'2026-12-31'),'gilt');assert.equal(K.pruefe(stufen,j,'2027-01-01'),'vorbei');
  assert.equal(K.pruefe(laubengang,by,'2026-12-31','2026-05-01'),'ab');assert.equal(K.pruefe(laubengang,by,'2027-01-02','2026-05-01'),'neu','gilt schon, die Quelle zeigt noch den alten Text');assert.equal(K.pruefe(laubengang,j,'2027-01-02','2027-01-01'),'gilt');
  // Ändert sich ein Absatz, ohne dass es jemand eingetragen hat, sagt das Office den Satz nicht mehr.
  const z=K.zeilen('umwehrung','BY')[0],anders=new Map([['by-baybo 36',{inhalt:[['a','1',[['p','Umwehrungen sind ab 1 m erforderlich.']]]]}]]);assert.equal(K.pruefe(z,anders,'2026-12-25'),'weg');assert.equal(K.pruefe(z,new Map([['by-baybo 36',null]]),'2026-12-25'),'weg');assert.equal(K.pruefe(z,new Map(),'2026-12-25'),'fehlt');
  // Angekündigt ist genau, was einen Tag trägt: Themen und Artikel stimmen mit den Sätzen überein.
  const mitTag=alle.filter(x=>x.z.ab||x.z.bis);for(const {z} of mitTag)assert.ok(T.WECHSEL.some(w=>w.v===z.v&&w.ab===(z.ab||z.bis)&&w.artikel.includes(z.s)),z.v+' '+z.s);
  for(const w of T.WECHSEL){assert.ok(LISTE.some(v=>v.id===w.v));assert.match(w.ab,/^\d{4}-\d\d-\d\d$|^\?$/);if(w.ab===K.OFFEN)assert.ok(w.id&&/^\d{4}-\d\d-\d\d$/.test(w.beschlossen)&&w.anlass,w.v);assert.match(w.url,/^https:\/\//);assert.deepEqual([...w.themen].sort(),[...new Set(mitTag.filter(x=>x.z.v===w.v&&(x.z.ab||x.z.bis)===w.ab).map(x=>x.t.id))].sort(),w.v)}
  // Bund: Die Quelle nennt keinen Tag. Solange dort der alte Text steht, gilt der neue Satz trotzdem; ist die neue Fassung da und fehlt sein Anker, verschwindet er.
  assert.equal(K.seit({gilt_ab:'2026-05-01',fassungen:[]}),'2026-05-01');assert.equal(K.seit({stand:'x'}),'0001-01-01');assert.equal(K.seit({fassungen:[{ab:'2026-12-28'},{ab:'2027-01-03'}]}),'2027-01-03');assert.equal(K.seit(undefined),'');
  const laden=K.zeilen('laden','BUND').find(z=>z.s==='6'&&z.ab),geig=new Map([['bund-geig 6',{inhalt:[['a','',[['p','Wer ein Wohngebäude errichtet, das über mehr als fünf Stellplätze verfügt']]]]}]]);
  assert.equal(K.pruefe(laden,geig,'2026-12-31',K.seit({})),'ab');assert.equal(K.pruefe(laden,geig,'2027-01-02',K.seit({fassungen:[]})),'neu');assert.equal(K.pruefe(laden,geig,'2027-01-05',K.seit({fassungen:[{ab:'2027-01-03'}]})),'weg');
  assert.equal(K.wechsel({id:'bund-geig'},'2027-01-02').length,1);assert.equal(K.wechsel({id:'bund-geig',fassungen:[{ab:'2027-01-03'}]},'2027-01-05').length,0);assert.equal(K.wechsel({id:'bund-geig'},'2026-12-28','1').length,0,'ein Paragraf, der bleibt');
});

test('Beschlossen, aber noch nicht verkündet: Das Bisherige gilt, bis der neue Text hier ankommt; dann wechseln die Sätze von selbst, ohne Datum von Hand',()=>{
  const l=alle.filter(x=>x.z.ab===K.OFFEN||x.z.bis===K.OFFEN),[alt]=K.zeilen('vollgeschoss','BUND').filter(z=>z.bis),neu=K.zeilen('vollgeschoss','BUND').find(z=>z.ab&&z.s==='20'),nurNeu=K.zeilen('mass','BUND').find(z=>z.s==='19a');assert.ok(l.length>=10&&alt&&neu&&nurNeu);
  const text=t=>new Map([['bund-baunvo 20',{inhalt:[['a','1',[['p',t]]]]}],['bund-baunvo 19a',null]]),heute=text('Als Vollgeschosse gelten Geschosse, die nach landesrechtlichen Vorschriften Vollgeschosse sind oder auf ihre Zahl angerechnet werden.'),
    dann=text('Vollgeschosse sind Geschosse, deren Deckenoberkante im Mittel mehr als 1,4 Meter über die Geländeoberfläche hinausragt und die über mindestens zwei Drittel ihrer Grundfläche eine lichte Höhe von mindestens 2,3 Metern haben.');
  const f=(ab,...s)=>({ab,geaendert:s.map(s=>({s})),neu:[],entfallen:[]}),vor={id:'bund-baunvo',land:'BUND',kuerzel:'BauNVO',fassungen:[f('2026-08-03','1','3','11','13','14','17')]},da={...vor,fassungen:[f('2027-01-06','1','3','11','13','14','17','20'),...vor.fassungen]},anderes={...vor,fassungen:[f('2027-01-04','11')]};
  for(const kopf of ['',vor,anderes]){assert.equal(K.pruefe(alt,heute,'2027-01-10',kopf),'gilt');assert.equal(K.pruefe(neu,heute,'2027-01-10',kopf),'ab');assert.equal(K.pruefe(nurNeu,heute,'2027-01-10',kopf),'ab')}
  assert.equal(K.pruefe(alt,dann,'2027-01-10',da),'vorbei');assert.equal(K.pruefe(neu,dann,'2027-01-10',da),'gilt');assert.equal(K.pruefe(nurNeu,dann,'2027-01-10',da),'weg','angekommen, aber ohne diesen Paragrafen: nachlesen');
  // Ändert vorher ein anderes Gesetz denselben Absatz, sagt das Office den alten Satz nicht mehr und den neuen noch nicht als geltend.
  assert.equal(K.pruefe(alt,text('Etwas anderes.'),'2027-01-10',anderes),'weg');assert.equal(K.pruefe(neu,text('Etwas anderes.'),'2027-01-10',anderes),'ab');
  // Der Hinweis: ohne Tag, mit einem Namen, der bleibt; weg, sobald die neue Fassung da ist.
  const w=T.WECHSEL.find(w=>w.v==='bund-baunvo');assert.equal(K.ankunft(w,vor),'','vor dem Beschluss');assert.equal(K.ankunft(w,anderes),'','ein einzelner Paragraf ist nicht die Reform');assert.equal(K.ankunft(w,da),'2027-01-06');
  assert.equal(K.wechsel(vor,'2027-03-01').length,1);assert.equal(K.wechsel(vor,'2027-03-01','22').length,0);assert.equal(K.wechsel(da,'2027-01-10').length,0);assert.match(K.wechselHtml({...vor,einheit:'§'},'2026-12-28','20'),/^<p class="vs-wechsel"><b>Beschlossen, noch nicht verkündet:<\/b> eine neue Fassung für diesen Paragrafen \(Gesetz zur Modernisierung .*BR-Drs\. 737\/26<\/a>\)\. Sie gilt ab dem Tag nach der Verkündung\./);
  const [a]=K.aenderungen('BY',[vor],'2026-12-28'),[b]=K.aenderungen('BY',[da],'2027-01-10');assert.deepEqual([a.id,a.ab,b.id,b.ab],['staedtebau-2026','?','staedtebau-2026','2027-01-06']);assert.equal(K.aenderungen('BY',[da],'2027-04-01').length,0);
  assert.deepEqual(K.aenderungen('BY',[vor,{id:'bund-baugb',land:'BUND',kuerzel:'BauGB',fassungen:[]}],'2026-12-28')[0].gesetze.map(g=>g.kuerzel),['BauGB','BauNVO'],'die Folge hängt nicht an der Datenbank');
});

test('Steht das Gesetz im Bundesgesetzblatt, kennt das Office den Tag: Der alte Satz endet mit ihm, auch wenn die amtliche Seite noch den alten Text zeigt',()=>{
  const [alt]=K.zeilen('vollgeschoss','BUND').filter(z=>z.bis),neu=K.zeilen('vollgeschoss','BUND').find(z=>z.ab&&z.s==='20'),w=T.WECHSEL.find(w=>w.v==='bund-baunvo');
  const text=t=>new Map([['bund-baunvo 20',{inhalt:[['a','1',[['p',t]]]]}]]),heute=text('Als Vollgeschosse gelten Geschosse, die nach landesrechtlichen Vorschriften Vollgeschosse sind oder auf ihre Zahl angerechnet werden.'),dann=text('Vollgeschosse sind Geschosse, deren Deckenoberkante im Mittel mehr als 1,4 Meter über die Geländeoberfläche hinausragt und die über mindestens zwei Drittel ihrer Grundfläche eine lichte Höhe von mindestens 2,3 Metern haben.');
  const blatt=(x={})=>({titel:'Gesetz zur Modernisierung des Städtebau- und Raumordnungsrechts',am:'2027-01-05',fundstelle:'BGBl. 2027 I Nr. 4',url:'https://www.recht.bund.de/bgbl/1/2027/4/VO.html',da:false,...x}),v={id:'bund-baunvo',land:'BUND',kuerzel:'BauNVO',einheit:'§',fassungen:[],angekuendigt:[blatt()]};
  assert.equal(K.abWann(w,v),'2027-01-06');assert.equal(K.abWann(w,{...v,angekuendigt:[blatt({titel:'Zweites Gesetz über etwas anderes'})]}),K.OFFEN);assert.deepEqual(K.wann(alt,v),{ab:'',bis:'2027-01-06'});
  assert.equal(K.pruefe(alt,heute,'2027-01-05',v),'gilt');assert.equal(K.pruefe(neu,heute,'2027-01-05',v),'ab');assert.equal(K.pruefe(alt,heute,'2027-01-06',v),'vorbei');assert.equal(K.pruefe(neu,heute,'2027-01-06',v),'neu','gilt schon, der Wortlaut hier ist noch der alte');
  assert.deepEqual(K.ansage(w,'2027-01-05','die BauNVO',v),['Ab 06.01.2027',' gilt die BauNVO in neuer Fassung','.']);assert.deepEqual(K.ansage(w,'2027-01-07','die BauNVO',v),['Seit 06.01.2027',' gilt die BauNVO in neuer Fassung','. Der Wortlaut hier ist noch der bisherige.']);
  assert.match(K.wechselHtml(v,'2027-01-05','20'),/^<p class="vs-wechsel"><b>Ab 06\.01\.2027<\/b> gilt dieser Paragraf in neuer Fassung \(Gesetz .*, <a href="https:\/\/www\.recht\.bund\.de\/bgbl\/1\/2027\/4\/VO\.html"[^>]*>BGBl\. 2027 I Nr\. 4<\/a>\)\./);
  // Kommt der Wortlaut einige Tage später, bleibt der Tag der aus dem Gesetzblatt, und der Text entscheidet wieder.
  const da={...v,angekuendigt:[blatt({da:true})],fassungen:[{ab:'2027-01-09',geaendert:['1','3','11','13','14','17','20'].map(s=>({s})),neu:[],entfallen:[]}]};assert.equal(K.abWann(w,da),'2027-01-06');assert.equal(K.wechsel(da,'2027-01-10').length,0);assert.equal(K.pruefe(neu,dann,'2027-01-10',da),'gilt');assert.equal(K.pruefe(alt,dann,'2027-01-10',da),'vorbei');
  const a=x=>K.aenderungen('BY',[x],'2027-01-12').map(e=>[e.id,e.ab]);assert.deepEqual(a(v),[['staedtebau-2026','2027-01-06']]);assert.deepEqual(a(da),[['staedtebau-2026','2027-01-06']],'eine Karte, kein zweiter Hinweis auf dieselbe Fassung');
});

test('Gebäudeklasse: Ein Satz «GK 4: …» gilt nur für sie; das Thema Gebäudeklasse selbst zeigt alle',()=>{
  assert.deepEqual(K.klassen('GK 4: tragende Teile nichtbrennbar.'),[4]);assert.deepEqual(K.klassen('GK 2 und 3: feuerhemmend.'),[2,3]);assert.deepEqual(K.klassen('GK 1 bis 3: x'),[1,2,3]);assert.equal(K.klassen('Die GK 4 …'),null);
  const l=K.zeilen('treppe','BY');assert.equal(l.filter(z=>z.gk).length,3);assert.equal(l.filter(z=>K.gkPasst(z,4)).length,l.length-2);assert.equal(l.filter(z=>K.gkPasst(z,0)).length,l.length);assert.ok(K.zeilen('gebaeudeklasse','BY').every(z=>z.gk===null));
  // Wo eine Klasse eigene Sätze hat, fehlt keine, die der Artikel nennt.
  for(const l of ['BY','BW'])for(const t of ['treppe','treppenraum','tragwerk','trennwand','aufzug'])for(const gk of [3,4,5])assert.ok(K.zeilen(t,l).some(z=>z.gk?.includes(gk))||t==='trennwand'&&gk===5,t+' '+l+' GK '+gk);
  assert.equal(K.klasseAus('GK 4; kein Sonderbau'),4);assert.equal(K.klasseAus('Gebäudeklasse 2, freistehend'),2);assert.equal(K.klasseAus('noch offen'),null);
});

test('Wer fragt, was sich ändert, meint keine Regel; eine neue Treppe ist kein neues Gesetz',()=>{
  const w=f=>{const x=K.wandel(f);return x&&[x.v.join(' '),x.rest]};
  for(const f of ['Was ändert sich 2027?','Welche Gesetze ändern sich ab Januar 2027?','Neue Gesetze','Was ist neu in den Vorschriften?','Jahreswechsel'])assert.deepEqual(w(f),['',''],f);
  for(const [f,v] of [['Was ändert sich im BauGB?','bund-baugb'],['Novelle BauGB und BauNVO','bund-baugb bund-baunvo'],['neue BayBO','by-baybo'],['Bauturbo-Gesetz','by-baybo'],['neues Städtebaurecht','bund-baugb bund-baunvo'],['HOAI-Reform','bund-hoai'],['Gebäudeenergiegesetz neu','bund-gmodg']])assert.deepEqual(w(f),[v,''],f);
  assert.deepEqual(w('Was ändert sich zum Jahreswechsel bei Solaranlagen?'),['','solaranlagen']);assert.deepEqual(w('Änderungen BayBO Laubengang'),['by-baybo','laubengang']);assert.deepEqual(w('Änderung der Nutzung'),['','nutzung'],'beides möglich: Das Thema bleibt');
  for(const f of ['neue Treppe im Bestand','Nutzungsänderung Scheune','neues Fenster','Bauturbo','Rettungswege','§ 34 BauGB','Neubau Garage','BauGB'])assert.equal(w(f),null,f);
  // Je Anlass einmal, der bekannte Tag zuerst; vorbei ist es sechzig Tage danach.
  const koepfe=[{id:'bund-baunvo',land:'BUND',kuerzel:'BauNVO',einheit:'§',fassungen:[]},{id:'by-baybo',land:'BY',kuerzel:'BayBO',einheit:'Art.',gilt_ab:'2026-05-01',fassungen:[]},{id:'bund-baugb',land:'BUND',kuerzel:'BauGB',einheit:'§',fassungen:[]}],l=K.wasSichAendert(koepfe,'2026-12-28');
  assert.deepEqual(l.map(e=>[e.id,e.ab,e.gesetze.map(g=>g.v.kuerzel).join()]),[['2027-01-01','2027-01-01','BayBO'],['staedtebau-2026','?','BauGB,BauNVO']]);assert.ok(l[0].gesetze[0].saetze.length>15);assert.ok(l[1].gesetze.every(g=>g.saetze.some(x=>x.z.ab)));
  assert.deepEqual(K.wasSichAendert(koepfe,'2027-04-01').map(e=>e.id),['staedtebau-2026']);assert.deepEqual(K.wasSichAendert(koepfe,'2026-12-28',[K.THEMA.get('flur')]).map(e=>[e.id,e.gesetze[0].saetze.length]),[['2027-01-01',2]]);assert.deepEqual(K.wasSichAendert(koepfe,'2026-12-28',[K.THEMA.get('denkmal')]),[]);
  // In dieser Liste steht jeder Satz für sich: Er bezieht sich nicht auf den davor.
  for(const e of l)for(const g of e.gesetze)for(const {z} of g.saetze)assert.doesNotMatch(z.satz,/^(Dafür|Dabei|Dazu|Ebenso|Auch hier|Sie |Er |Es |Dort|Davon)\b/,z.satz);
});

test('Finden: Alltagswörter führen zum Thema, Fundstellen zum Paragrafen',()=>{
  const erst=q=>K.themen(q)[0]?.id;for(const [q,id] of Object.entries({'geländer':'umwehrung','Treppenbreite':'treppe','fluchtweg':'rettungsweg','wie hoch muss eine Brüstung sein':'umwehrung','GRZ':'mass','grenzabstand garage':'abstand','lift':'aufzug','raumhöhe':'aufenthalt','photovoltaik':'solar','solarpflicht':'solar','weiche bedachung':'dach','wohnfläche balkon':'wohnflaeche','ladepunkt':'laden','bebauungsplan befreiung':'befreiung','hoai':'honorar','Solarpflicht neues Bürogebäude':'solar','Umbau Scheune zu Wohnung':'umbau','Müllraum im Erdgeschoss':'muell','Regenwasser versickern':'gruen','Hochwassergebiet bauen':'hochwasser','Arztpraxis':'nutzung','Bauvoranfrage':'verfahren','Blitzschutz':'leitungen','Kurvenradius Feuerwehr':'zufahrt','Aufstellfläche Drehleiter':'zufahrt','sichtbares Holz':'holzbau','Bad ohne Fenster':'lueftung','Dunstabzug':'lueftung','Gaszähler':'leitungen','Behinderungsanzeige':'vob','Bindefrist':'ausschreibung','Hochhaus Treppenraum':'hochhaus','Löschwasser Halle':'industrie','DSGVO':'datenschutz','Außenlärm':'schall','Treppenlift':'treppe','Plattformlift':'barrierefrei'}))assert.equal(erst(q),id,q);
  // Ein Wort, das genau ein Thema meint, zählt auch in einem langen Satz.
  for(const [q,id] of Object.entries({'Denkmal Fenster austauschen':'denkmal','Neues Wohnhaus mit sechs Wohnungen, braucht es einen Aufzug?':'aufzug','Wer darf den Bauantrag unterschreiben?':'bauvorlagen'}))assert.ok(K.themen(q).slice(0,4).some(x=>x.id===id),q);
  // Ganze Fragen, wie man sie einem Assistenten stellt: zuerst das Thema, nach dem gefragt ist
  for(const [q,id] of Object.entries({'Welche Regeln gelten hier für die Treppe?':'treppe','Wie breit muss die Treppe im Mehrfamilienhaus sein?':'treppe','Muss die Tiefgarage entraucht werden?':'garage','Wie nah darf die Garage an die Grenze?':'abstand','Müssen alle Wohnungen barrierefrei sein?':'barrierefrei','Brauchen wir Aufstellflächen für die Drehleiter?':'zufahrt','Wie lange gilt der Vorbescheid?':'fristen','Welche Unterlagen gehören in den Bauantrag?':'bauvorlagen','Dürfen Kinderwagen im Treppenraum stehen?':'treppenraum','Was gilt für Holz in der Fassade?':'aussenwand','Welche Raumhöhe im Dachgeschoss?':'aufenthalt','Was muss in die LPH 3?':'honorar'}))assert.equal(erst(q),id,q);
  // Fragt jemand nach zwei Dingen, stehen beide vorn; ein Komma gehört nicht zum Wort.
  for(const [q,ids] of Object.entries({'Reicht ein Treppenraum ohne Aufzug?':['aufzug','treppenraum'],'Fenster in der Brandwand':['aufenthalt','trennwand'],'Aufzug, wenn das Haus hoch ist?':['aufzug'],'Holz in der tragenden Konstruktion':['tragwerk','holzbau']})){const l=K.themen(q).slice(0,3).map(x=>x.id);assert.ok(ids.every(x=>l.includes(x)),q+': '+l)}
  assert.deepEqual(K.themen('xyzquatsch'),[]);assert.deepEqual(K.themen(''),[]);
  const d=(q,land='BY')=>K.direkt(q,LISTE,land);assert.deepEqual([d('Art. 6 BayBO').s,d('Art. 6 BayBO').v],['6',['by-baybo']]);assert.deepEqual([d('baunvo 19 abs 4').s,d('baunvo 19 abs 4').a,d('baunvo 19 abs 4').v],['19','4',['bund-baunvo']]);
  assert.equal(d('§ 34').v[0],'bund-baugb');assert.equal(d('§ 34','BW').v[0],'bw-lbo');assert.equal(d('art 6').v[0],'by-baybo');assert.equal(d('Anlage 10 HOAI').s,'anlage-10');assert.equal(d('GEG 15').v[0],'bund-gmodg');assert.equal(d('Treppe'),null);assert.equal(d('34'),null);
  assert.equal(K.suchfrage('Geländer Höhe'),'umwehrung Höhe');
  // Ein Kürzel darf mit einer Zahl beginnen, und zwischen Paragraf und Gesetz darf «der» oder «des» stehen.
  for(const [q,soll] of Object.entries({'§ 19 Abs. 1 der 1. BImSchV':'bund-bimschv1:19:1','1. BImSchV 19':'bund-bimschv1:19:','Art. 6 Abs. 5 der BayBO':'by-baybo:6:5','§ 34 des BauGB':'bund-baugb:34:'})){const x=d(q);assert.equal([x?.v[0],x?.s,x?.a].join(':'),soll,q)}
});

test('Verweise im Wortlaut führen zum richtigen Gesetz; was das Office nicht hat, bleibt Text',()=>{
  const v=(t,e='by-baybo')=>K.verweise(t,e,LISTE).filter(x=>x[1]).map(x=>[x[0],x[1].v,x[1].s,x[1].a]);
  assert.deepEqual(v('nach Art. 31 Abs. 2 Satz 2 dienen'),[['Art. 31 Abs. 2','by-baybo','31','2']]);assert.deepEqual(v('gemäß § 35 Abs. 1 Nr. 8 Buchst. b BauGB sowie'),[['§ 35 Abs. 1','bund-baugb','35','1']]);
  assert.deepEqual(v('im Sinn der §§ 12 und 30 Abs. 1 des Baugesetzbuchs'),[['§§ 12','bund-baugb','12','']]);assert.deepEqual(v('gelten nach § 650b Absatz 2 die Entgeltberechnungsregeln der Honorarordnung','bund-bgb'),[['§ 650b Absatz 2','bund-bgb','650b','2']]);
  assert.deepEqual(v('nach § 5 des Handwerksgesetzes','bund-baugb'),[]);assert.deepEqual(v('nach § 3 der Verordnung über Anlagen','bund-baugb'),[]);assert.deepEqual(v('nach Art. 3 GG'),[]);
  // «der 1. BImSchV»: Die Zahl gehört zum Namen, nicht zum Paragrafen davor; andere Verordnungen zum BImSchG hat das Office nicht.
  assert.deepEqual(v('gilt § 19 Absatz 1 der 1. BImSchV'),[['§ 19 Absatz 1','bund-bimschv1','19','1']]);assert.deepEqual(v('nach § 2 der 4. BImSchV','bund-bimschg'),[]);
  assert.deepEqual(v('im Sinne von § 1 Absatz 1 und § 2 Nummer 5 der Verordnung über kleine und mittlere Feuerungsanlagen','bund-gmodg').map(x=>x[1]),['bund-bimschv1','bund-bimschv1']);
  // Der Name des anderen Gesetzes kann lang sein oder erst nach «und» fertig werden.
  assert.deepEqual(v('nach § 5 Absatz 1 der Straßenbahn-Bau- und Betriebsordnung sind','be-bauvorlv'),[]);assert.deepEqual(v('nach § 4 Nummer 1 und 3 in Verbindung mit den §§ 6 bis 10 und 17 bis 20 Veranstaltungstechnikmeister-Bachelor Professional für Veranstaltungstechnik-Fortbildungsprüfungsverordnung','sh-vstaettvo'),[]);
  const h=K.html([['a','2',[['p','⟨1⟩Fenster nach Art. 31 Abs. 2 sind\nmindestens 0,60 m breit <b>.'],['l',[['1.',[['p','erstens']]]]]]]],{eigen:'by-baybo',liste:LISTE,marken:['mindestens 0,60 m']});
  assert.match(h,/data-abs="2"/);assert.match(h,/<sup class="vs-satz">1<\/sup>Fenster/);assert.match(h,/<a class="vs-verweis" href="\.\/vorschriften\.html\?stelle=by-baybo:31:2" data-stelle="by-baybo 31 2">Art\.\u00a031 Abs\.\u00a02<\/a>/);assert.match(h,/<mark>mindestens 0,60 m<\/mark>/);assert.match(h,/&lt;b&gt;/);assert.match(h,/<li><span>1\.<\/span>/);
});

test('Ein langer Absatz zeigt nur die Stelle, die den Satz trägt; ein kurzer bleibt ganz',()=>{
  const z=K.zeilen('verfahrensfrei','BW')[0],k=K.absatz(bw.get('bw-lbo anhang-1'),''),x=K.ausschnitt(k,z.anker),t=K.text(x);assert.ok(t.length<K.text(k).length/8,t.length+' von '+K.text(k).length);for(const a of z.anker)assert.ok(t.replace(/\s+/g,' ').includes(a),a);assert.match(K.html(x),/vs-luecke/);
  const kurz=K.absatz(by.get('by-baybo 36'),'2');assert.equal(K.ausschnitt(kurz,['ausreichend hoch']),kurz);
  // Der Ausschnitt verliert nie seinen Anker, bei keinem Satz.
  const da=new Map([...bw,...VORSCHRIFTEN.filter(v=>v.art==='ablage').flatMap(v=>JSON.parse(lies('vorschriften-texte/'+v.quelle)).teile.map(t=>[v.id+' '+t.schluessel,t]))]);
  for(const {t:th,z:y} of alle.filter(q=>q.l==='BW')){const g=K.absatz(da.get(y.v+' '+y.s),y.a),a=K.text(K.ausschnitt(g,y.anker)).replace(/\s+/g,' ');for(const q of y.anker)assert.ok(a.includes(q),th.id+': '+q)}
});

test('Zwei Fassungen: Neues, Weggefallenes, und bei ganz anderem Text beide für sich',()=>{
  assert.deepEqual(K.unterschied('Fenster mindestens 1 m hoch und dicht','Fenster mindestens 1,20 m hoch und dicht'),[['=','Fenster mindestens'],['-','1'],['+','1,20'],['=','m hoch und dicht']]);
  assert.deepEqual(K.unterschied('','neu'),[['+','neu']]);assert.deepEqual(K.unterschied('gleich','gleich'),[['=','gleich']]);
  assert.deepEqual(K.unterschied('Gebäude brauchen eine Zufahrt zur Straße','Die Schaffung von Wohnraum liegt im überragenden Interesse').map(x=>x[0]),['-','+']);
  assert.equal(K.betone('0,4 H, mindestens 3 m; ab 1 600 m²'),'<b>0,4_H</b>, mindestens <b>3_m</b>; ab <b>1_600_m²</b>'.replace(/_/g,'\u00a0'),'Zahl und Einheit bleiben zusammen');assert.equal(K.auszug('a ⟪b⟫ <i>'),'a <mark>b</mark> &lt;i&gt;');
});

test('Fundstelle in Worten, mit Fassung und amtlicher Seite',()=>{
  const v={...LISTE.find(x=>x.id==='by-baybo'),gilt_ab:'2026-05-01'},x={schluessel:'36',nr:'Art. 36'};assert.equal(K.zitat(v,x,'2'),'Art. 36 Abs. 2 BayBO');assert.equal(K.zitat(LISTE.find(x=>x.id==='bund-bimschv1'),{nr:'§ 19'},'1'),'§ 19 Abs. 1 der 1. BImSchV');assert.equal(K.fassung(v),'Fassung ab 01.05.2026');assert.match(K.amtlich(v,x),/BayBO-36$/);
  assert.equal(K.fassung({stand:'zuletzt geändert durch Art. 8 Abs. 2 G v. 23.7.2026 I Nr. 226'}),'geändert durch Art. 8 Abs. 2 G v. 23.7.2026 I Nr. 226');
  assert.equal(K.fassung({stand:'Feuerungsverordnung (FeuV) vom 11. November 2007 (GVBl. S. 800, BayRS 2132-1-3-B), die zuletzt durch § 2 der Verordnung vom 7. August 2018 (GVBl. S. 694) geändert worden ist'}),'geändert durch § 2 der Verordnung vom 7. August 2018 (GVBl. S. 694)');assert.equal(K.amtlich({url:'https://x.de/',muster:'https://x.de/__{nr}.html'},{schluessel:'anlage-1'}),'https://x.de/');
});

test('In den Karten: eine Zeile, nur wo ein Gesetz entscheidet, höchstens vier Themen, die es gibt',()=>{
  const l=Object.keys(W.KARTEN).filter(c=>W.vorschriften(c).length);assert.ok(l.length>=20&&l.length<=Object.keys(W.KARTEN).length/4,l.length+' von '+Object.keys(W.KARTEN).length+' Karten');const benutzt=new Set();
  for(const c of l){const v=W.vorschriften(c);assert.ok(v.length<=4,c);assert.ok(v.map(x=>x.name).join(', ').length<=76,c+': '+v.map(x=>x.name).join(', '));for(const x of v){assert.ok(K.THEMA.has(x.id),c+' '+x.id);assert.ok(x.name,x.id);benutzt.add(x.id)}}
  const Z=require('../karten-zuordnung.js');assert.deepEqual(Object.keys(Z.VORSCHRIFTEN).sort(),[...benutzt].sort());assert.deepEqual(W.vorschriften('VE00.S2').map(x=>x.id),['vergabe','ausschreibung']);assert.deepEqual(W.vorschriften('L3.PLI.1'),[]);
});

test('Die Seite ist ein Werkzeug wie die anderen',()=>{
  assert.match(lies('app/office-werkzeug.js'),/'vorschriften\.html'/);assert.match(lies('app/shell.js'),/id="officeToolsVorschriften"/);assert.match(lies('app/office-projects.js'),/officeToolsVorschriften'\)\?\.addEventListener\('click',\(\)=>werkzeugOeffnen\('\.\.\/vorschriften\.html'\)/);
  const h=lies('vorschriften.html');assert.ok(h.indexOf('vorschriften-themen.js')<h.indexOf('vorschriften-kern.js')&&h.indexOf('vorschriften-kern.js')<h.indexOf('vorschriften.js?'));assert.doesNotMatch(lies('vorschriften.css'),/#[0-9a-f]{3,8}\b/i,'Farben nur aus den Design-Tokens');assert.doesNotMatch(lies('vorschriften.js'),/\b(alert|confirm|prompt)\(/);
});
