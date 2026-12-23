// Kostenberechnung als Excel (23.12.2026): Blätter, Gliederung und Formeln. Erfundene Kostenberechnung, neutrale Titel, kein Netz.
// Die Formeln rechnet der Test selbst nach (ROUND, SUBTOTAL ohne verschachtelte, SUM, SUMIFS, IF, Verweise auf ein anderes Blatt):
// Jede ergibt den Wert, den der Rechenkern kennt und den die Datei mitführt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const R=require('../kosten-rechnen.js'),X=require('../projektdokumente-export.js'),E=require('../kosten-excel.js');
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

const kat=['100','110','300','330','334','335','400','410','411','412','420','421','422','700','730','740'].map(kg=>({kg,titel:'Gruppe '+kg}));
const pos=(id,kg,titel,mehr)=>({id,kg,titel,modus:'menge',einheit:'m²',mengenquelle:{art:'manuell'},kennwert:{art:'angebot',wert:'',kostenstand:'',fundstelle:'Angebot, Pos. '+id},...mehr});
const kw=(wert,art='angebot',fundstelle='Beleg')=>({art,wert,kostenstand:'',fundstelle});
const ST={schema:R.SCHEMA,norm:'DIN 276:2018-12',ustProzent:'19',kostenstand:'2026-Q4',indizes:[],katalog:kat,gruppen:{'100':{status:'entfaellt'}},bezug:{BGF:'250.5'},regionalfaktor:{wert:''},zuschlag:{wert:''},annahmen:'Keller bleibt.\nOhne Außenanlagen.',
  elemente:[{id:'e1',kg:'335',titel:'Fassade',notiz:'nach Detail 4'}],
  positionen:[pos('a','334','Fenster <groß> & klein',{menge:'16',einheit:'St',gewerk:'FE',kennwert:kw('1564.2')}),pos('b','335','Dämmung',{menge:'412.537',element:'e1',gewerk:'PU',kennwert:kw('128.35')}),
    pos('c','335','Putz',{menge:'412.537',element:'e1',gewerk:'PU',kennwert:kw('41.05')}),pos('d','335','Sockel',{menge:'31.7',einheit:'m',kennwert:kw('62')}),
    pos('e','412','Bad pauschal',{modus:'betrag',betrag:'100000.55',gewerk:'HLS'}),
    // Ein Angebot für die ganze KG 420; was vorher einzeln dastand, ist entfallen (wie nach «In die Kostenberechnung übernehmen»).
    pos('f','420','Angebot Heizung',{modus:'betrag',betrag:'90600',gewerk:'HLS'}),pos('g','421','Wärmeerzeuger',{menge:'1',einheit:'St',status:'entfaellt',kennwert:kw('30000')}),pos('h','422','Leitungen',{menge:'80',einheit:'m',status:'entfaellt',kennwert:kw('90')}),
    pos('i','730','Honorar',{modus:'betrag',betrag:'55000',kennwert:kw('','annahme','')}),pos('j','740','Statik',{menge:'1',einheit:'St',kennwert:kw('','angebot','')}),pos('k','110','Grund',{menge:'1',einheit:'St',kennwert:kw('5')})]};
const M=E.mappe(ST,{R,projekt:'T-01 · Testhaus',stand:'23.12.2026',gewerkName:c=>({FE:'Fenster',PU:'Putz',HLS:'Haustechnik'}[c])}),K=R.berechne(ST);
const blatt=n=>M.blaetter.find(b=>b.name===n),zeile=(n,f)=>blatt(n).reihen.findIndex(z=>f(z.zellen))+7;

// Ein kleiner Rechner für genau die Formeln dieser Mappe
function rechner(m){
  const wert=(b,ref,tief=0)=>{assert.ok(tief<60,'Kreis bei '+ref);const [,s,r]=/^\$?([A-Z]+)\$?(\d+)$/.exec(ref),i=s.charCodeAt(0)-65,n=Number(r),bl=m.blaetter.find(x=>x.name===b);
    const z=n>=7?bl.reihen[n-7]?.zellen[i]:(bl.oben[n]||[]).find(x=>x[0]===i)?.[1];return z&&typeof z==='object'?z.f?formel(b,z.f,tief+1):z.n:z===undefined?'':z};
  const spanne=(b,t)=>{const [a,c]=t.replace(/\$/g,'').split(':'),s=a[0],l=[];for(let n=Number(a.slice(1));n<=Number(c.slice(1));n++)l.push(s+n);return l};
  const runde=(x,n)=>Math.round((x+Number.EPSILON*Math.sign(x)*Math.abs(x))*10**n)/10**n;
  function formel(b,f,t){
    let x=f.replace(/'([^']+)'!(\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?)/g,(_,n,r)=>'«'+n+'|'+r+'»');
    const ref=q=>{const g=/^«([^|]+)\|(.+)»$/.exec(q);return g?[g[1],g[2]]:[b,q]},num=q=>{const [n,r]=ref(q),v=wert(n,r,t);return v===''?0:v};
    // Eine Teilsumme überspringt andere Teilsummen in ihrem Bereich
    let g=/^SUBTOTAL\(9,(.+)\)$/.exec(x);if(g){const [n,r]=ref(g[1]),bl=m.blaetter.find(q=>q.name===n);return spanne(n,r).reduce((s,c)=>{const z=bl.reihen[Number(c.slice(1))-7]?.zellen[c.charCodeAt(0)-65];return z?.f?.startsWith('SUBTOTAL')||z===''||z===undefined?s:s+num(c)},0)}
    g=/^SUM\((.+)\)$/.exec(x);if(g)return spanne(b,g[1]).reduce((s,c)=>s+num(c),0);
    g=/^SUMIFS\((.+),(.+),(\w+)\)$/.exec(x);if(g){const [n,s]=ref(g[1]),[,k]=ref(g[2]),will=wert(b,g[3],t),ks=spanne(n,k);return spanne(n,s).reduce((q,c,i)=>wert(n,ks[i],t)===will?q+(Number(wert(n,c,t))||0):q,0)}
    const js=x.replace(/«[^»]+»|\$?[A-Z]+\$?\d+/g,q=>'('+num(q)+')').replace(/IF\(([^,]+),(.*)\)$/,(_,c,r)=>{const i=r.startsWith('""')?2:r.lastIndexOf(',""');const j=r.startsWith('""')?['""',r.slice(3)]:[r.slice(0,i),'""'];return '(('+c.replace(/([^<>=])=([^=])/g,'$1===$2')+')?'+j[0]+':'+j[1]+')'}).replace(/ROUND\(/g,'runde(');
    return new Function('runde','return '+js)(runde);
  }
  return {wert,formel};
}

test('Jede Formel ergibt den Wert, den die Datei mitführt; die Summen sind die des Rechenkerns',()=>{
  const re=rechner(M);let n=0;
  for(const b of M.blaetter)b.reihen.forEach((z,j)=>z.zellen.forEach((w,i)=>{if(w&&typeof w==='object'&&w.f){n++;const r=re.formel(b.name,w.f,0);assert.ok(Math.abs(Number(r)-w.n)<0.0051,b.name+' '+String.fromCharCode(65+i)+(j+7)+': '+w.f+' = '+r+', mitgeführt '+w.n)}}));
  assert.ok(n>60,'geprüft: '+n);
  const d=blatt('Kostenberechnung');assert.equal(Math.round(re.wert(d.name,'H5')*100),Number(K.gesamt.bekanntCent));assert.equal(Math.round(re.wert(d.name,'I5')*100),Number(K.bruttoCent));
  for(const kg of ['300','330','334','335','400','410','412','420','700','730']){const r=zeile(d.name,z=>z[0]===kg);assert.equal(Math.round(re.wert(d.name,'H'+r)*100),Number(K.knoten.get(kg).bekanntCent),'KG '+kg)}
  // Die Gewerke ergeben zusammen dieselbe Summe
  const g=blatt('Gewerke');assert.deepEqual(g.reihen.map(z=>[z.zellen[0],z.zellen[1]]),[['FE','Fenster'],['HLS','Haustechnik'],['PU','Putz'],['–','ohne Gewerk'],['','Summe']]);assert.equal(Math.round(re.wert('Gewerke','C'+(7+4))*100),Number(K.gesamt.bekanntCent));
});

test('Eine Pauschale der Gruppe zählt, auch wenn alle ihre Unter-KG entfallen sind',()=>{
  // Vorher stand in der Gliederung «entfällt», während der Betrag in der Summe mitzählte.
  const n=K.knoten.get('420');assert.equal(n.status,'vollstaendig');assert.equal(n.bekanntCent,9060000n);assert.equal(K.knoten.get('421').status,'entfaellt');
  assert.equal(K.knoten.get('100').status,'entfaellt','ausdrücklich entfallen bleibt entfallen');
  const nur={...ST,positionen:ST.positionen.filter(p=>['g','h'].includes(p.id))},k=R.berechne(nur);assert.equal(k.knoten.get('420').status,'entfaellt','ohne die Pauschale entfällt die Gruppe');
  const oben={...ST,positionen:ST.positionen.filter(p=>['f','g','h'].includes(p.id)),gruppen:{'411':{status:'entfaellt'},'412':{status:'entfaellt'}}};assert.equal(R.berechne(oben).knoten.get('400').status,'vollstaendig','auch eine Ebene höher');
  const z=blatt('Kostenberechnung').reihen[zeile('Kostenberechnung',c=>c[0]==='420')-7];assert.equal(z.zellen[7].n,90600);assert.equal(z.zellen[11],'');
});

test('Gliederung, Stand und Herkunft; was entfällt, zählt nicht; was offen ist, steht nicht als 0 da',()=>{
  const d=blatt('Kostenberechnung'),von=f=>d.reihen.find(z=>f(z.zellen));
  assert.deepEqual(d.koepfe,['KG','GW','Bezeichnung','Ort','Menge','EH','EP netto','Netto','Brutto','Quelle','Fundstelle · Kommentar','Stand']);
  assert.deepEqual(d.reihen.filter(z=>['300','330','335'].includes(z.zellen[0])||['Fassade','Dämmung','Sockel'].includes(z.zellen[2])).map(z=>[z.zellen[0]||z.zellen[2],z.ebene]),[['300',0],['330',1],['335',2],['Sockel',3],['Fassade',3],['Dämmung',4]]);
  assert.equal(von(z=>z[2]==='Grund'),undefined,'unter einer entfallenen Kostengruppe steht nichts');assert.equal(von(z=>z[0]==='100').zellen[11],'entfällt');assert.equal(von(z=>z[0]==='110'),undefined);
  const weg=von(z=>z[2]==='Leitungen').zellen;assert.deepEqual([weg[7],weg[8],weg[11]],['','','entfällt']);
  const offen=von(z=>z[2]==='Statik').zellen;assert.deepEqual([offen[4].n,offen[6],offen[7],offen[11]],[1,'','','offen']);
  const bad=von(z=>z[2]==='Bad pauschal').zellen;assert.deepEqual([bad[4].n,bad[5],bad[6].n,bad[9],bad[10]],[1,'psch',100000.55,R.ARTEN.angebot.kurz,'Angebot, Pos. e']);
  assert.equal(blatt('Zusammenfassung').untertitel,'nach DIN 276:2018-12 · Kostenstand 4. Quartal 2026 · Stand 23.12.2026 · vorläufig');
  assert.deepEqual(blatt('Offene Punkte').reihen.slice(0,2).map(z=>z.zellen),[['Annahme','','Keller bleibt.'],['Annahme','','Ohne Außenanlagen.']]);assert.ok(blatt('Offene Punkte').reihen.some(z=>z.zellen[0]==='offen'));
  const leer=E.mappe({...ST,positionen:[],elemente:[],annahmen:''},{R});assert.deepEqual(leer.blaetter.map(b=>b.name),['Zusammenfassung','Kostenberechnung','Offene Punkte'],'ohne Positionen kein Blatt «Gewerke»');
  assert.equal(leer.blaetter[0].reihen.find(z=>z.zellen[0]==='300').zellen[2],'offen');
});

test('Die Datei: vier Blätter, Gliederung, Filter, Druck; Sonderzeichen sicher; nichts verweist ins Leere',()=>{
  const b=E.xlsx(M,X,{jetzt:new Date('2026-12-23T12:00:00Z')}),t=new TextDecoder().decode(b),teil=n=>{const i=t.indexOf(n+'<?xml');assert.ok(i>0,n);return t.slice(i+n.length,t.indexOf('</worksheet>',i)+12)};
  for(const n of ['Zusammenfassung','Kostenberechnung','Gewerke','Offene Punkte'])assert.ok(t.includes('<sheet name="'+n+'"'),n);
  const d=teil('xl/worksheets/sheet2.xml');assert.match(d,/<outlinePr summaryBelow="0"\/>/);assert.match(d,/outlineLevelRow="4"/);assert.match(d,/outlineLevel="4"/);assert.match(d,/<autoFilter ref="A6:L\d+"\/>/);assert.match(d,/state="frozen"/);assert.match(d,/Fenster &lt;groß&gt; &amp; klein/);
  assert.match(d,/<f>SUBTOTAL\(9,H7:H\d+\)<\/f><v>[\d.]+<\/v>/);assert.match(d,/Titus Bernhard Architekten BDA/);
  // Jede Zelle nennt einen Stil, den es gibt; jedes Element ist geschlossen
  const xfs=Number(/<cellXfs count="(\d+)"/.exec(t)[1]);for(const m of t.matchAll(/<c r="[A-Z]+\d+" s="(\d+)"/g))assert.ok(Number(m[1])<xfs);
  for(const x of ['row','c','is','f','v'])assert.equal((d.match(new RegExp('<'+x+'[ >]','g'))||[]).length-(d.match(new RegExp('<'+x+'(?: [^>]*)?/>','g'))||[]).length,(d.match(new RegExp('</'+x+'>','g'))||[]).length,x);
});

test('Knopf und Anleitung heißen gleich; die Module kommen erst beim Klick',()=>{
  const js=read('kostenberechnung.js'),html=read('kostenberechnung.html'),hilfe=read('kostenberechnung-hilfe.html');
  assert.match(js,/data-act="excel"[^>]*>Excel<\/button>/);assert.match(hilfe,/«Excel» daneben gibt dieselbe Kostenberechnung/);assert.doesNotMatch(html,/kosten-excel\.js|projektdokumente-export\.js/);
  assert.ok(js.includes('./projektdokumente-export.js?v='+/projektdokumente-export\.js\?v=(\w+)/.exec(read('kostenvergleich.html'))[1]+"'"),'dieselbe Fassung wie im Kostenvergleich');
});
