/* TBA Office · Modell: welcher Belag in welchem Raum liegt (29.12.2026, Claude, Auftrag Gari). Ein Muster der Entscheidungsliste nennt seine Zonen in Worten («Büro 30 ·
   Teeküche 9 · Flur 12 m²») und eine Fläche; das Modell kennt die Räume und misst sie. Hier kommt beides zusammen, je Strategie:
     zonen        was der Text eines Musters nennt: Name, Fläche, Geschoss, Strategie
     ordne        welcher Raum welches Muster bekommt; was jemand am Modell gewählt hat, geht dem Text vor
     bilanz       je Muster die Fläche im Modell und in der Liste, und was sie kostet
     setze        einem Raum ein anderes Muster geben; gemerkt wird nur, was der Text nicht sagt
     fuerListe    Zonen und Fläche nach dem Modell, in den Worten der Liste
   Zugeordnet wird nach Raumnummer, Name, dann Kategorie und Zone; ein Raum, den kein Text nennt, bleibt ohne Belag.
   Rein, ohne DOM und Netz (Browser: window.TBA_MODELL_BELAEGE, Node: module.exports). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TBA_MODELL_BELAEGE=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim(),zahl=(a,b)=>Number(s(a).replace(/\./g,'')+(b?'.'+b:'')),r1=x=>Math.round(x*10)/10,summe=l=>l.reduce((n,r)=>n+(r.flaeche||0),0);
const ZAHL='(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d+))?',QM='(?:m²|m2|qm)';
// Mehrzahl und Umgangssprache, die am Wortanfang nicht gleich sind
const AUCH=Object.freeze({'bäder':'bad',badezimmer:'bad',wcs:'wc',toilette:'wc',toiletten:'wc',klo:'wc'}),FUELL=new Set(['dazu','auch','sowie','alle','aller','die','der','das','den','dem','im','in','und','raum','räume','bereich','bereiche','ohne','nur','zuzüglich','plus']);
const worte=t=>s(t).toLocaleLowerCase('de').replace(/ß/g,'ss').replace(/[^a-z0-9äöü.]+/g,' ').split(' ').map(w=>w.replace(/^\.+|\.+$/g,'')).filter(Boolean).map(w=>AUCH[w]||w),kern=t=>worte(t).filter(w=>!FUELL.has(w));
// «EG», «1. OG», «Obergeschoss 2» → «eg», «1og», «2og»; ohne Nummer gilt jedes Obergeschoss
const etage=t=>{const x=s(t).toLocaleLowerCase('de'),n=/\d+/.exec(x)?.[0]||'';return /^eg\b|erdgesch/.test(x)?'eg':/\bog\b|obergesch/.test(x)?n+'og':/\bug\b|untergesch/.test(x)?n+'ug':/^kg\b|keller/.test(x)?'ug':/^dg\b|dachgesch/.test(x)?'dg':x};
const GESCHOSS=/(?:^|\s)(?:im\s+)?((?:\d\.?\s?)?[OU]G|EG|KG|DG|Erdgeschoss|(?:\d\.\s?)?Obergeschoss|(?:\d\.\s?)?Untergeschoss|Dachgeschoss|Keller(?:geschoss)?)(?=$|\s)/i;

/* ---------- Was der Text nennt ---------- */
/* «Empfang EG 52 · Teeküche 9 m²; dazu die Treppen (12 m²); in Strategie B auch Archiv 24 m²» → [{name, text, flaeche, geschoss, strategie, dazu, ohne}]. Eine Strategie, «dazu»
   und ein Geschoss in Klammern am Ende gelten für ihren ganzen Abschnitt. Zahlen sind Flächen, wenn der Text Quadratmeter nennt; sonst gehören sie zum Namen («Zimmer 1»). */
function zonen(text){
  const t=s(text),qm=new RegExp(QM).test(t),ende=new RegExp('(?:^|[\\s(])'+ZAHL+'\\s*'+QM+'?\\s*\\)?$');
  return t.split(/\s*[;\n]\s*/).flatMap(x=>{
    const st=/^(?:(?:nur\s+)?in\s+)?Strategie\s+([AB])\b\s*:?\s*/i.exec(x),strategie=st?st[1].toUpperCase():'';if(st)x=x.slice(st[0].length);
    const ohne=!!strategie&&/^ohne\s/i.test(x),dazu=/^(?:dazu|zuzüglich|plus)\s/i.test(x),k=/\(([^()]*)\)\s*$/.exec(x)?.[1]||'',im=!/\d\s*m|\b(?:auch|und|sowie)\b/i.test(k)&&GESCHOSS.exec(k)?.[1]||'';
    return x.split(/\s*·\s*|,\s+(?!\d)|\s+und\s+/).map(y=>{
      y=y.trim();const eigen=/\bStrategie\s+([AB])\b/i.exec(y)?.[1]?.toUpperCase()||'';y=y.replace(/\s*\((?![^)]*\d)[^)]*\)\s*$/,'');const m=qm?ende.exec(y):null;if(m)y=y.slice(0,m.index);y=y.replace(/\([^)]*\)/g,' ').replace(/[(:]+\s*$/,'').replace(/\s+/g,' ').trim();
      const ganz=y,w=y.split(' ');while(w.length>1&&FUELL.has(w[0].toLocaleLowerCase('de')))w.shift();y=w.join(' ');const g=GESCHOSS.exec(y),name=g?(y.slice(0,g.index)+' '+y.slice(g.index+g[0].length)).trim():y;
      return {name,text:name?y:ganz,flaeche:m?zahl(m[1],m[2]):null,geschoss:etage(g?g[1]:im),strategie:strategie||eigen,dazu,ohne};
    });
  }).filter(z=>kern(z.name).length||z.geschoss&&z.text);
}
// Die Fläche, die eine Liste nennt: «61 m² ohne Treppen», «22 m², in Strategie B 46 m²»
function flaecheAus(text,strategie=''){
  const teile=s(text).split(/[,;]\s+/),eigen=strategie&&teile.find(t=>new RegExp('Strategie\\s+'+strategie,'i').test(t)),t=eigen||teile.find(x=>!/Strategie\s+[AB]\b/i.test(x))||'',m=new RegExp(ZAHL+'\\s*'+QM).exec(t);return m?zahl(m[1],m[2]):null;
}
// Was ein Quadratmeter kostet: «70–110 €/m²» → [70, 110], «ab 80 €/m²» → [80, 80]
function preisAus(text){const m=new RegExp(ZAHL+'(?:\\s*(?:–|-|bis)\\s*'+ZAHL+')?\\s*€\\s*(?:/|je|pro)\\s*'+QM).exec(s(text));if(!m)return null;const a=zahl(m[1],m[2]),b=m[3]?zahl(m[3],m[4]):a;return a>0?[a,Math.max(a,b)]:null}

/* ---------- Muster ---------- */
const BODEN=/boden|belag|parkett|diele|holz|estrich|terrazzo|linoleum|lino\b|naturstein|feinstein|fliese|teppich|beschichtung|kautschuk|vinyl/i;
/* Die Beläge der Entscheidungsliste: Muster mit Code, deren Produkt ein Bodenbelag ist, oder deren Name nach einem klingt.
   → [{id, nr, code, name, strategien:['A'], ['B'] oder [] für beide, zonen, zonenText, flaecheText, kosten, wahl:{A:{mit, ohne}, …}, produkt, status}] */
function belaege(entscheidungen,produkte=[]){
  const kat=new Map(produkte.map(p=>[s(p.id),s(p.kategorie)])),out=[];
  for(const z of entscheidungen||[]){
    const d=z?.daten||{},m=d.muster||{};if(!s(m.code)||s(d.status)==='entfällt')continue;const o=(Array.isArray(d.optionen)?d.optionen:[]).filter(x=>s(x?.produkt_id)),art=new Set(o.map(x=>kat.get(s(x.produkt_id))).filter(Boolean));
    if(art.size?!art.has('bodenbelag'):!BODEN.test(s(m.bezeichnung)+' '+s(d.thema)))continue;
    const wahl=/^\s*([A-H])\s*[:·.)]/.exec(s(d.entscheidung))?.[1]||s(d.empfehlung),gilt=o.find(x=>s(x.id)===wahl)||o[0]||null,st=s(m.strategie).toUpperCase();
    out.push({id:z.id,nr:z.nr,code:s(m.code),name:s(m.bezeichnung)||s(d.thema),strategien:st==='A'||st==='B'?[st]:[],zonen:zonen(m.zonen),zonenText:s(m.zonen),flaecheText:s(m.flaeche),kosten:preisAus(gilt?.kennwert)||preisAus(m.kosten),wahl:m.raeume&&typeof m.raeume==='object'?m.raeume:{},produkt:s(gilt?.produkt_id),status:s(d.status)});
  }
  return out.sort((a,b)=>a.code.localeCompare(b.code,'de',{numeric:true})||a.nr-b.nr);
}
// Zwei Strategien, wenn die Muster welche nennen; sonst eine ohne Namen
const strategien=l=>l.some(m=>m.strategien.length)?['A','B']:[''],in_=(m,st)=>!st||!m.strategien.length||m.strategien.includes(st),fach=st=>st||'alle';

/* ---------- Raum zu Muster ---------- */
const gleich=(a,b)=>a===b||a.length>3&&b.length>3&&(a.startsWith(b)||b.startsWith(a));
/* Wie gut eine Zone einen Raum meint: 0 gar nicht … 100 mit seiner Nummer. «Küche» meint auch die Teeküche, wenn niemand sie genauer nennt. */
function passt(zone,raum){
  const g=etage(raum.geschoss);if(zone.geschoss&&g!==zone.geschoss&&g.replace(/^\d+/,'')!==zone.geschoss)return 0;const z=kern(zone.name),n=kern(raum.name),k=kern([raum.kategorie,...(raum.zonen||[])].join(' '));
  if(!z.length)return zone.geschoss?10:0;if(raum.nr&&z.includes(raum.nr.toLocaleLowerCase('de')))return 100;if(z.join(' ')===n.join(' '))return 90;
  if(n.length&&z.every(w=>n.some(x=>gleich(w,x))))return 70;if(n.length&&n.every(x=>z.some(w=>gleich(w,x))))return 60;if(n.length&&z.every(w=>n.some(x=>gleich(w,x)||w.length>3&&x.endsWith(w))))return 50;return k.length&&z.every(w=>k.some(x=>gleich(w,x)))?40:0;
}
const zu=r=>[r.nr,r.name].filter(Boolean).join(' '),schluessel=r=>r.key+'|'+zu(r);
// Die Wahl am Modell merkt sich die Kennung des Raums; hat Archicad ihm eine neue gegeben, zählen seine Nummer und sein Name.
const steht=(liste,r,alle)=>(Array.isArray(liste)?liste:[]).some(e=>{const [k,...n]=s(e).split('|'),name=n.join('|');return k===r.key||name!==''&&name===zu(r)&&!alle.has(k)});
const gilt=(m,st)=>m.zonen.filter(z=>!z.strategie||!st||z.strategie===st);
// Die Zone eines Musters, die den Raum am besten meint: {z, p}; «ohne Lager» nimmt ihn heraus
function meint(m,r,st){const l=gilt(m,st);if(l.some(z=>z.ohne&&passt(z,r)))return null;return l.filter(z=>!z.ohne).map(z=>({z,p:passt(z,r)})).filter(x=>x.p).sort((a,b)=>b.p-a.p)[0]||null}
/* raeume: [{key, nr, name, kategorie, zonen, geschoss, flaeche, aussen}] → Map(key → {m: Muster, wie: 'hand'|'text', zone, andere: [Muster, die ihn genauso nennen]}).
   text: nur nach den Worten der Liste, ohne die Wahl am Modell */
function ordne(raeume,muster,st='',{text=false}={}){
  const out=new Map(),da=muster.filter(m=>in_(m,st)),alle=new Set(raeume.map(r=>r.key)),f=fach(st);
  for(const r of raeume){
    const hand=text?null:da.find(m=>steht(m.wahl[f]?.mit,r,alle));if(hand){out.set(r.key,{m:hand,wie:'hand',zone:meint(hand,r,st)?.z||null,andere:[]});continue}if(r.aussen)continue;
    const l=da.filter(m=>text||!steht(m.wahl[f]?.ohne,r,alle)).map(m=>({m,...meint(m,r,st)})).filter(x=>x.p).sort((a,b)=>b.p-a.p);if(l.length)out.set(r.key,{m:l[0].m,wie:'text',zone:l[0].z,andere:l.slice(1).filter(x=>x.p===l[0].p).map(x=>x.m)});
  }
  return out;
}
/* Je Muster, was es im Modell bedeckt → zeilen [{m, raeume, flaeche, dazu, liste, anders, kosten:[von, bis]|null}]; ohne: Räume ohne Belag; doppelt: zwei Muster nennen sie.
   dazu: was die Liste ausdrücklich neben der Fläche nennt («dazu die Treppen») */
function bilanz(raeume,muster,st=''){
  const wo=ordne(raeume,muster,st),zeilen=muster.filter(m=>in_(m,st)).map(m=>{
    const l=raeume.filter(r=>wo.get(r.key)?.m===m),neben=l.filter(r=>wo.get(r.key).zone?.dazu),f=r1(summe(l)-summe(neben)),liste=flaecheAus(m.flaecheText,st);return {m,raeume:l,flaeche:f,dazu:r1(summe(neben)),liste,anders:liste!==null&&Math.abs(f-liste)>Math.max(1,liste*.01),kosten:m.kosten?m.kosten.map(x=>Math.round(x*f)):null};
  });
  return {wo,zeilen,ohne:raeume.filter(r=>!r.aussen&&!wo.has(r.key)),doppelt:raeume.filter(r=>wo.get(r.key)?.andere.length)};
}
/* Einem Raum ein Muster geben (id) oder keines (''). Sagt der Text schon dasselbe, braucht es keine Wahl. → [{id, raeume}], nur die Muster, bei denen sich etwas ändert */
function setze(raeume,muster,st,key,id){
  const r=raeume.find(x=>x.key===key),f=fach(st),neu=muster.find(m=>m.id===id)||null,alle=new Set(raeume.map(x=>x.key));if(!r||(ordne(raeume,muster,st).get(key)?.m||null)===neu)return [];
  const text=ordne([r],muster,st,{text:true}).get(key)?.m||null,out=[];
  for(const m of muster.filter(x=>in_(x,st))){
    const alt=m.wahl[f]||{},rest=l=>(Array.isArray(l)?l:[]).filter(e=>!steht([e],r,alle)),mit=rest(alt.mit),ohne=rest(alt.ohne);if(m===neu&&text!==neu)mit.push(schluessel(r));if(!neu&&!r.aussen&&meint(m,r,st))ohne.push(schluessel(r));
    if(mit.join()===(alt.mit||[]).join()&&ohne.join()===(alt.ohne||[]).join())continue;const w={...m.wahl,[f]:{...(mit.length?{mit}:{}),...(ohne.length?{ohne}:{})}};if(!mit.length&&!ohne.length)delete w[f];out.push({id:m.id,raeume:w});
  }
  return out;
}
/* Zonen und Fläche eines Musters nach dem Modell: in den Worten der Liste und in ihrer Reihenfolge, mit den gemessenen Flächen; was sie nicht nennt, kommt mit seinem Namen dazu.
   Was sie neben der Fläche nennt («dazu die Treppen») und das Modell nicht kennt, bleibt stehen. → {zonen, flaeche, fehlt:[Zonen, die es im Modell nicht gibt]} */
function fuerListe(raeume,muster,m,{stand=''}={}){
  const n=x=>Math.round(x).toLocaleString('de-DE'),kurz=g=>{const e=etage(g);return e?(/^\d/.test(e)?e.replace(/^(\d+)/,'$1. '):e).toLocaleUpperCase('de'):''},alle=strategien(muster).filter(st=>in_(m,st)),je=alle.map(st=>{const wo=ordne(raeume,muster,st);return raeume.filter(r=>wo.get(r.key)?.m===m).map(r=>({r,z:wo.get(r.key).zone}))});
  const gruppen=l=>{const g=new Map(),namen=l.filter(x=>!x.z).map(x=>x.r.name||x.r.nr),orte=new Set(l.filter(x=>!x.z).map(x=>(x.r.name||x.r.nr)+'|'+x.r.geschoss));
    for(const {r,z} of l){const name=r.name||r.nr,k=z?z.text:name+([...orte].filter(o=>o.startsWith(name+'|')).length>1&&kurz(r.geschoss)?' '+kurz(r.geschoss):'');if(!g.has(k))g.set(k,{i:z?m.zonen.indexOf(z):1e6+namen.indexOf(name),f:0});g.get(k).f+=r.flaeche||0}return [...g].sort((a,b)=>a[1].i-b[1].i)};
  const text=l=>gruppen(l).map(([k,x])=>k+' '+n(x.f)).join(' · ')+' m²',haupt=l=>l.filter(x=>!x.z?.dazu),erste=je[0]||[],hat=(l,x)=>l.some(y=>y.r===x.r),neben=erste.filter(x=>x.z?.dazu);
  const mehr=alle.slice(1).flatMap((st,i)=>{const dort=haupt(je[i+1]),hier=haupt(erste),auch=dort.filter(x=>!hat(hier,x)),weg=hier.filter(x=>!hat(dort,x));return [auch.length?'in Strategie '+st+' auch '+text(auch):'',weg.length?'in Strategie '+st+' ohne '+gruppen(weg).map(x=>x[0]).join(' · '):'']}).filter(Boolean);
  const da=z=>raeume.some(r=>passt(z,r)),dazu=[neben.length?text(neben):'',m.zonen.filter(z=>z.dazu&&!da(z)).map(z=>z.text+(z.flaeche===null?'':' ('+z.flaeche.toLocaleString('de-DE')+' m²)')).join(' · ')].filter(Boolean).join(' · ');
  const f=je.map(l=>summe(haupt(l).map(x=>x.r))),ohne=/\bohne\s+[^\s,;(]+/.exec(m.flaecheText)?.[0]||'';
  return {zonen:[haupt(erste).length?text(haupt(erste)):'',dazu?'dazu '+dazu:'',...mehr].filter(Boolean).join('; '),flaeche:n(f[0]||0)+' m²'+(ohne?' '+ohne:'')+alle.slice(1).map((st,i)=>n(f[i+1])===n(f[0])?'':', in Strategie '+st+' '+n(f[i+1])+' m²').join('')+(stand?' (Modell '+stand+')':''),
    fehlt:m.zonen.filter(z=>!z.dazu&&!z.ohne&&!da(z)).map(z=>z.text)};
}
/* Die Muster, deren Zonen oder Flächen in der Liste andere sind als am Modell → [{m, neu}] */
function abweichend(raeume,muster,mehr){
  const st=strategien(muster).map(x=>({b:bilanz(raeume,muster,x),t:ordne(raeume,muster,x,{text:true})}));
  return muster.filter(m=>st.some(({b,t})=>{const z=b.zeilen.find(x=>x.m===m);return !!z&&(z.anders||z.liste===null&&z.flaeche>0||raeume.some(r=>(t.get(r.key)?.m===m)!==(b.wo.get(r.key)?.m===m)))})).map(m=>({m,neu:fuerListe(raeume,muster,m,mehr)})).filter(({m,neu})=>neu.zonen!==m.zonenText||flaecheAus(neu.flaeche)!==flaecheAus(m.flaecheText));
}
/* ---------- Farben ---------- */
// Ein Belag ohne Farbe und ohne Foto bekommt den Ton seines Materials; ist der vergeben oder das Material unbekannt, den nächsten freien
const MATERIAL=[[/eiche|esche|holz|parkett|diele|kork/i,'--m-stift-sand'],[/terrazzo|kalkstein|travertin/i,'--m-stift-grau1'],[/estrich|beton|zement/i,'--m-stift-grau2'],[/feinstein|fliese|naturstein|granit|schiefer/i,'--m-stift-grau3'],[/teppich|velours/i,'--m-stift-himmel'],[/lino|kautschuk|vinyl/i,'--m-stift-oliv'],[/beschichtung|epoxid/i,'--m-stift-rosa']],
  TOENE=['--m-stift-sand','--m-stift-himmel','--m-stift-oliv','--m-stift-rosa','--m-stift-grau2','--m-stift-gelb','--m-stift-grau3','--m-stift-violett','--m-stift-grau1','--m-stift-braun'];
/* → Map(id → Name der Farbe aus minds-design-tokens.css) */
function toene(l){const da=new Set(),out=new Map();for(const m of l){const w=MATERIAL.find(([q])=>q.test(m.name))?.[1],t=w&&!da.has(w)?w:TOENE.find(x=>!da.has(x)&&x!==w)||w||TOENE[0];da.add(t);out.set(m.id,t)}return out}
return Object.freeze({zonen,flaecheAus,preisAus,belaege,strategien,toene,passt,ordne,bilanz,setze,fuerListe,abweichend,etage});
});
