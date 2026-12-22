// Stand einer Vergabe im Projekt (19.12.2026): was in office_vergaben gespeichert wird (vergabe-stand.js). Ein Muster-LV
// geht verlustfrei hin und zurück, die Muster-Angebote ergeben nach dem Speichern denselben Preisspiegel, Fremdes fällt
// weg, Grenzen halten; Bearbeiten (neue Titel und Positionen mit der nächsten freien Ordnungszahl, entfernen). Ohne Netz;
// erfundene Bieter und Preise.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),V=require('../vergabe-stand.js'),D=require('../vergabe-dokumente.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));
const lv05=()=>JSON.parse(JSON.stringify(MUSTER.lvs.find(x=>x.ve==='05')));
const angebote05=()=>INDEX.angebote.filter(a=>a.ve==='05').map(a=>({datei:a.datei,gaeb:L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)),warnungen:[]}));
// Was der Preisspiegel je Bieter zeigt, ohne die Ids.
const kern=ps=>({lv:ps.lv.nettoCent,bieter:ps.bieter.map(b=>({name:b.name,rang:b.rang,geprueft:b.geprueftCent,angebot:b.angebotCent,
  vollstaendig:b.vollstaendig,abw:b.abweichungLv})),
  zeilen:ps.zeilen.filter(z=>z.typ==='position').map(z=>({oz:z.oz,werte:z.werte.map(w=>[w.epM,w.gpCent,[...w.flags].sort().join(',')])}))});

test('ein Muster-LV geht verlustfrei in den Stand und zurück', ()=>{
  for(const m of MUSTER.lvs){
    const st=V.leer({lv:m});
    assert.equal(st.schema,'tba.office.vergabe.v1');
    assert.deepEqual(st.angebote,[]);
    assert.equal(st.vergabe,null);
    const n=V.normalisiere(JSON.parse(JSON.stringify(st)));
    for(const k of ['titel','ve','gewerke','stand','ustProzent','gliederung','vorbemerkungen','stlb','projekt','kostenvorgaben'])
      assert.deepEqual(n.lv[k],m[k],'VE '+m.ve+' · '+k);
    const a=[...L.allePositionen(m)],b=[...L.allePositionen(n.lv)];
    assert.equal(b.length,a.length);
    for(let i=0;i<a.length;i++){
      assert.equal(b[i].oz,a[i].oz);
      for(const k of ['id','kurztext','langtext','menge','einheit','art','ep','kg'])assert.equal(b[i].position[k],a[i].position[k],'VE '+m.ve+' '+a[i].oz+' · '+k);
    }
    assert.equal(L.rechne(n.lv).nettoCent,L.rechne(m).nettoCent);
    assert.deepEqual(L.pruefen(n.lv).filter(p=>p.schwere==='fehler'),L.pruefen(m).filter(p=>p.schwere==='fehler'));
  }
});

test('gespeicherte Angebote ergeben denselben Preisspiegel wie die Dateien', ()=>{
  const lv=lv05(),an=angebote05();
  assert.equal(an.length,4);
  const vorher=P.preisspiegel(lv,an.map(a=>a.gaeb));
  const st=V.ausAnsicht({lv,angebote:an,vergabe:null});
  const json=JSON.stringify(st);
  assert.ok(json.length<200000,'klein genug: '+json.length+' Zeichen');
  const n=V.normalisiere(JSON.parse(json));
  assert.deepEqual(n.angebote.map(a=>a.datei),an.map(a=>a.datei));
  const nachher=P.preisspiegel(n.lv,n.angebote.map(V.angebotZumLesen));
  assert.deepEqual(kern(nachher),kern(vorher));
  // Nachlass, Bieter und Datum bleiben (die Bürovorlagen brauchen sie).
  const b=n.angebote.find(a=>/B/.test(a.gaeb.bieter?.name||''));
  assert.ok(b,'Muster-Bieter B');
  assert.equal(b.gaeb.summen.nachlassProzent,an.find(a=>a.datei===b.datei).gaeb.summen.nachlassProzent);
  assert.ok(b.gaeb.bieter.ort);
  assert.match(b.gaeb.datum,/^\d{4}-\d{2}-\d{2}$/);
  // Die Bürovorlagen aus dem gespeicherten Stand: Vergabevorschlag für Rang 1 entsteht ohne fehlende Angaben.
  const ps=P.preisspiegel(n.lv,n.angebote.map(V.angebotZumLesen)),j=ps.bieter.findIndex(x=>x.rang===2);
  const plan=MUSTER.vergabeplan.find(e=>e.ve==='05');
  const fall={projekt:n.lv.projekt,angaben:{bauvorhaben:'Muster-Villa',bauherrschaft:{name:'Bauherrschaft',strasse:'Weg 1',plz:'00000',ort:'Musterstadt'},
    verfahren:'Angebotsanfrage',nebenangebote:'mitHaupt'},termine:D.termine(plan),plan,lv:n.lv,ps,angebote:n.angebote.map(V.angebotZumLesen),vorschlag:j,
    begruendung:'Begründung des Büros zur Wahl.'};
  assert.deepEqual(D.fehlt('vorschlag',fall),[]);
  const dok=D.dokument('vorschlag',fall,{});
  assert.ok(dok.bloecke.length>5);
});

test('normalisiere: fremde Felder fallen weg, Längen und Anzahl sind begrenzt', ()=>{
  const lv=lv05();
  lv.geheim='x';lv.bereiche[0].fremd=1;lv.bereiche[0].positionen[0].skript='<b>';
  lv.bereiche[0].positionen[0].kurztext='K'.repeat(500);
  lv.bereiche[0].positionen[1].id=lv.bereiche[0].positionen[0].id; // doppelte Kennung
  lv.bereiche[0].positionen[2].id='nicht gültig!';
  lv.bereiche[0].positionen[3].kg='999';
  lv.kostenvorgaben={...lv.kostenvorgaben,'12':'5','400':'abc'};
  lv.ustProzent='19%';
  const an=angebote05();
  const viele=Array.from({length:12},(_,i)=>({...an[i%4],datei:'Angebot '+i+'.X84'}));
  const n=V.normalisiere({schema:'x',lv,angebote:[...viele,viele[0]],vergabe:{angaben:{bauvorhaben:'B'.repeat(900)},termine:{versand:'gestern',auftrag:'2027-12-01',uhrzeit:'25 Uhr'},
    plan:{versand:'2027-01-01',x:{y:1},z:'z'.repeat(300)},kostenvergleich:'kein-uuid',entscheidung:{dokument:'7B0C7C0E-1111-4111-8111-111111111111',zeile:'7b0c7c0e-2222-4222-8222-222222222222',nr:'3',fremd:1},fremd:true}});
  assert.equal(n.schema,'tba.office.vergabe.v1');
  assert.equal(n.lv.geheim,undefined);
  assert.equal(n.lv.bereiche[0].fremd,undefined);
  const [p0,p1,p2,p3]=n.lv.bereiche[0].positionen;
  assert.equal(p0.skript,undefined);
  assert.equal(p0.kurztext.length,V.GRENZE.kurztext);
  assert.notEqual(p1.id,p0.id,'doppelte Kennung ersetzt');
  assert.match(p2.id,/^[A-Za-z0-9_-]{1,40}$/);
  assert.equal(p3.kg,undefined,'keine DIN-276-Gruppe');
  assert.equal(n.lv.kostenvorgaben['12'],undefined);
  assert.equal(n.lv.kostenvorgaben['400'],undefined);
  assert.equal(n.lv.ustProzent,'19');
  assert.equal(n.angebote.length,V.GRENZE.angebote);
  assert.equal(new Set(n.angebote.map(a=>a.datei)).size,n.angebote.length);
  const v=n.vergabe;
  assert.equal(v.fremd,undefined);
  assert.equal(v.angaben.bauvorhaben.length,300);
  assert.equal(v.termine.versand,'');
  assert.equal(v.termine.auftrag,'2027-12-01');
  assert.equal(v.termine.uhrzeit,'12:00');
  assert.deepEqual(Object.keys(v.termine).sort(),[...V.TERMINE,'uhrzeit'].sort());
  assert.deepEqual(v.plan,{versand:'2027-01-01'});
  assert.equal(v.kostenvergleich,undefined);
  assert.deepEqual(v.entscheidung,{zeile:'7b0c7c0e-2222-4222-8222-222222222222',dokument:'7b0c7c0e-1111-4111-8111-111111111111',nr:3});
  assert.equal(V.vergabeNormal({entscheidung:{dokument:'7b0c7c0e-1111-4111-8111-111111111111'}}).entscheidung,undefined,'ohne Zeile nichts');
  assert.equal(V.vergabeNormal({kostenvergleich:'7B0C7C0E-1111-4111-8111-111111111111'}).kostenvergleich,'7b0c7c0e-1111-4111-8111-111111111111');
  // Kaputtes bleibt lesbar.
  for(const x of [null,undefined,'text',42,[],{lv:'x',angebote:'y',vergabe:7}]){
    const k=V.normalisiere(x);
    assert.equal(k.lv.bereiche.length,0);
    assert.deepEqual(k.angebote,[]);
  }
});

test('ausAnsicht: der Name des Vorschlags kommt mit, zu Großes wird nicht gespeichert', ()=>{
  const lv=lv05(),an=angebote05();
  const st=V.ausAnsicht({lv,angebote:an,vergabe:{angaben:{},termine:{},vorschlagDatei:an[1].datei,begruendung:'b'},vorschlagName:'Muster-Bieter X'});
  assert.equal(st.vergabe.vorschlagName,'Muster-Bieter X');
  assert.equal(st.vergabe.vorschlagDatei,an[1].datei);
  const gross=lv05();
  for(const p of L.allePositionen(gross))p.position.langtext='L'.repeat(V.GRENZE.langtext);
  const kopie=JSON.stringify(gross.bereiche);
  for(let i=0;i<10;i++)gross.bereiche.push(...JSON.parse(kopie));
  assert.ok([...L.allePositionen(gross)].length*V.GRENZE.langtext>V.GRENZE.bytes);
  assert.throws(()=>V.ausAnsicht({lv:gross,angebote:[]}),/zu groß zum Speichern/);
});

test('bearbeiten: neue Titel und Positionen mit der nächsten freien Ordnungszahl, ohne die anderen zu ändern', ()=>{
  const lv=V.normalisiere({lv:lv05()}).lv;
  const vorher=[...L.allePositionen(lv)].map(x=>x.oz);
  const b=lv.bereiche[0],letzte=b.positionen.at(-1).oz;
  const p=V.positionNeu(lv,b.id);
  assert.equal(p.oz,String(Number(letzte)+10).padStart(4,'0'));
  assert.equal(p.menge,'1');assert.equal(p.einheit,'St');assert.equal(p.art,'normal');
  assert.deepEqual([...L.allePositionen(lv)].map(x=>x.oz).filter(o=>o!==b.oz+'.'+p.oz),vorher);
  // Lücke in den Nummern: die nächste nach der höchsten, auf Zehner gerundet.
  b.positionen.at(-1).oz='0137';
  assert.equal(V.naechsteOz(b),'0140');
  const t=V.titelNeu(lv);
  assert.equal(t.oz,String(lv.bereiche.length).padStart(2,'0'));
  assert.equal(t.titel,'Neuer Titel');
  const q=V.positionNeu(lv,t.id,{kurztext:'Neue Leistung'});
  assert.equal(q.oz,'0010');
  assert.equal(V.findePosition(lv,q.id).b,t);
  assert.equal(V.finde(lv,t.id),t);
  assert.ok(V.entfernePosition(lv,q.id));
  assert.equal(V.findePosition(lv,q.id),null);
  assert.ok(V.entferneTitel(lv,t.id));
  assert.equal(V.finde(lv,t.id),null);
  assert.equal(V.entfernePosition(lv,'gibt-es-nicht'),false);
  assert.throws(()=>V.positionNeu(lv,'gibt-es-nicht'),/nicht gefunden/);
  // Ein Titel mit Untertiteln bekommt keine Positionen.
  const mit=V.normalisiere({lv:{titel:'T',gliederung:{stufen:[2,2],position:4},bereiche:[{id:'a',oz:'01',titel:'A',bereiche:[{id:'a1',oz:'01',titel:'A1',positionen:[]}],positionen:[]}]}}).lv;
  assert.throws(()=>V.positionNeu(mit,'a'),/Untertitel/);
  assert.equal(V.positionNeu(mit,'a1').oz,'0010');
  // Ids sind gültig und eindeutig.
  const ids=new Set();for(let i=0;i<200;i++){const id=V.neueId('p');assert.match(id,/^[A-Za-z0-9_-]{1,40}$/);ids.add(id)}
  assert.equal(ids.size,200);
});

test('ein leeres LV und eine GAEB-Datei als Grundlage', ()=>{
  const leer=V.leer({lv:L.leer({titel:'Fenster',ve:'05'})});
  assert.equal(leer.lv.titel,'Fenster');
  assert.deepEqual(leer.lv.bereiche,[]);
  assert.deepEqual(leer.lv.kostenvorgaben,{});
  const t=V.titelNeu(leer.lv);
  assert.equal(t.oz,'01');
  const x83=L.gaebSchreiben(lv05(),{phase:'X83',datum:'2027-11-01'});
  const g=L.gaebLesen(x83);
  const st=V.leer({lv:g.lv});
  assert.equal([...L.allePositionen(st.lv)].length,[...L.allePositionen(lv05())].length);
  assert.equal(L.pruefen(st.lv).filter(p=>p.schwere==='fehler').length,0);
});
