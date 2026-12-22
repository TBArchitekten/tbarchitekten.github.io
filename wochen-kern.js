/* TBA Office · Das Büro nach Wochen (22.12.2026, Claude; Edgar Martínez: «una vista del despacho entero, por semanas … al
   crear un proyecto, el Office muestra dónde cae … cuenta Vorgänge, nunca horas ni personas»). Zählt aus den Terminplänen, was
   je Woche läuft, was das Büro verlässt und was der Auftraggeber entscheidet. Zwei Projekte zur selben Zeit sind normal: das
   Office zeigt es, es warnt nicht. Ohne DOM und ohne Netz: im Browser window.TBA_WOCHEN, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}/,iso=v=>ISO.test(s(v))?s(v).slice(0,10):'';
const mittag=i=>new Date(i+'T12:00:00Z');
const plus=(i,n)=>{const d=mittag(i);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const tag=i=>iso(i)?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'',kurzTag=i=>tag(i).slice(0,6);
const montag=i=>plus(i,-((mittag(i).getUTCDay()+6)%7));
// Kalenderwoche nach ISO 8601: die Woche mit dem Donnerstag des Jahres.
function kw(i){const d=mittag(montag(i));d.setUTCDate(d.getUTCDate()+3);const j=d.getUTCFullYear(),a=new Date(Date.UTC(j,0,4,12));a.setUTCDate(a.getUTCDate()-((a.getUTCDay()+6)%7)+3);return {kw:1+Math.round((d-a)/6048e5),jahr:j}}
const MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],KURZ=['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'];
function wochen(heute,n=26){const von=montag(heute);return Array.from({length:n},(_,i)=>{const a=plus(von,7*i);const d=mittag(plus(a,3));return {von:a,bis:plus(a,6),freitag:plus(a,4),...kw(a),monat:MONATE[d.getUTCMonth()]+' '+d.getUTCFullYear(),monatKurz:KURZ[d.getUTCMonth()]}})}

// Wer eine Aufgabe hat, steht im Terminplan als Rolle. Was Rollen des Büros sind, sagt projekt-check-kern.js (BUERO); alle
// anderen sind Wartezeit.
const AUFTRAGGEBER=/auftraggeber|bauherr/i;
const PHASE={LPH2:'LPH 1 und 2',LPH3:'LPH 3',LPH4:'LPH 4',LPH5:'LPH 5',LPH6:'Vergabe',LPH8:'Bau'};
const fertig=t=>t?.status==='Abgeschlossen'||!!iso(t?.actualEnd);

// Ein Meilenstein ist eine Abgabe, eine Entscheidung des Auftraggebers oder nur ein Zwischenstand.
function artVon(t,check){
  const name=s(t.name);if(/\bintern/i.test(name))return 'stand';   // bleibt im Büro
  const ag=AUFTRAGGEBER.test(s(t.owner))||t.category==='ag';
  if(ag&&check.ENTSCHEIDET.test(name)&&!check.ABGABE.test(name.replace(check.ENTSCHEIDET,'')))return 'entscheidung';
  return check.istAbgabe(t)?'abgabe':'stand';
}
/* Eine Zeile je Projekt. p: {id,number,name}, plaene: [{id,phase,state}], check: projekt-check-kern.js, planung:
   terminplan-planning.js (nur für den Puffer). */
function zeile(p,plaene,liste,{check,planung=null}){
  const z={id:p.id,nummer:s(p.number),name:s(p.name),phasen:[],wochen:liste.map(()=>({buero:0,andere:0,laufend:[],ereignisse:[]}))},ende=liste.at(-1)?.bis||'',anfang=liste[0]?.von||'';
  for(const pl of plaene||[]){
    const st=pl.state||{},alle=(st.tasks||[]).filter(t=>iso(t?.start)&&iso(t?.end)),entwurf=st.project?.entwurf===true;if(!alle.length)continue;
    const offen=alle.filter(t=>!fertig(t)),bis=alle.reduce((e,t)=>t.end>e?t.end:e,'');
    if(bis>=anfang)z.phasen.push({plan:pl.id,phase:pl.phase,name:PHASE[pl.phase]||s(pl.phase),von:alle.reduce((e,t)=>t.start<e?t.start:e,'9'),bis,entwurf,fest:st.project?.freigabe?.stand==='festgelegt',neu:!!pl.neu});
    const netz=planung?.analyze?(()=>{try{return planung.analyze(st)}catch{return null}})():null;
    for(const t of offen){
      if(t.start>ende||t.end<anfang)continue;
      if(t.type==='milestone'){const i=index(liste,t.start);if(i<0)continue;const art=artVon(t,check),f=netz?.valid?netz.byId[t.id]?.totalFloatAT??null:null;
        z.wochen[i].ereignisse.push({art,am:iso(t.start),name:check.ohneCode(t.name),plan:pl.id,vorgang:t.id,phase:pl.phase,entwurf,puffer:f});continue}
      const buero=check.BUERO.test(s(t.owner)),a=Math.max(0,index(liste,t.start<anfang?anfang:t.start)),b=t.end>ende?liste.length-1:index(liste,t.end);
      for(let i=a;i<=b;i++){const w=z.wochen[i];if(!entwurf){buero?w.buero++:w.andere++}w.laufend.push({name:check.ohneCode(t.name),wer:s(t.owner),bis:iso(t.end),buero,plan:pl.id,vorgang:t.id,phase:pl.phase,entwurf})}
    }
  }
  for(const w of z.wochen)w.ereignisse.sort((a,b)=>a.am.localeCompare(b.am));
  z.phasen.sort((a,b)=>a.von.localeCompare(b.von));return z;
}
function index(liste,i){const d=Math.round((mittag(montag(iso(i)))-mittag(liste[0].von))/6048e5);return d>=0&&d<liste.length?d:-1}
// Wochen, in denen das Büro nicht arbeitet: ein Plan, der gerade läuft, nennt alle fünf Tage arbeitsfrei (Betriebsferien).
function freieWochen(plaene,liste){
  const k=(plaene||[]).filter(p=>p.state?.project?.entwurf!==true).map(p=>{const t=(p.state?.tasks||[]).filter(t=>iso(t?.start)&&iso(t?.end));return {frei:new Set(p.state?.project?.calendar?.nonWorkingDates||[]),von:t.reduce((e,x)=>x.start<e?x.start:e,'9'),bis:t.reduce((e,x)=>x.end>e?x.end:e,'')}}).filter(x=>x.bis);
  return liste.map(w=>{const l=k.filter(p=>p.von<=w.bis&&p.bis>=w.von);return l.some(p=>[0,1,2,3,4].every(n=>p.frei.has(plus(w.von,n))))});
}
function summe(zeilen,liste){return liste.map((_,i)=>({buero:zeilen.reduce((n,z)=>n+z.wochen[i].buero,0),andere:zeilen.reduce((n,z)=>n+z.wochen[i].andere,0),abgaben:zeilen.reduce((n,z)=>n+z.wochen[i].ereignisse.filter(e=>e.art==='abgabe').length,0),entscheidungen:zeilen.reduce((n,z)=>n+z.wochen[i].ereignisse.filter(e=>e.art==='entscheidung').length,0)}))}
const alle=(zeilen,art,bisWoche=Infinity)=>zeilen.flatMap(z=>z.wochen.flatMap((w,i)=>i<bisWoche?w.ereignisse.filter(e=>!art||e.art===art).map(e=>({...e,projekt:z.id,nummer:z.nummer,projektName:z.name,woche:i})):[])).sort((a,b)=>a.am.localeCompare(b.am)||a.nummer.localeCompare(b.nummer));

// Entscheidungen je Projekt: zuerst, was nicht warten kann (Puffer), dann nach Datum.
function entscheidungen(zeilen,bisWoche=12){
  return zeilen.map(z=>({id:z.id,nummer:z.nummer,name:z.name,liste:alle([z],'entscheidung',bisWoche).sort((a,b)=>(a.puffer??999)-(b.puffer??999)||a.am.localeCompare(b.am))})).filter(x=>x.liste.length);
}
const wartet=e=>e.puffer===null||e.puffer===undefined?'':e.puffer>0?'kann '+e.puffer+' '+(e.puffer===1?'Arbeitstag':'Arbeitstage')+' warten':'kann nicht warten';
// Für die Nachricht an den Auftraggeber: nur Datum und Sache, in der Reihenfolge der Tage; der Puffer bleibt im Büro.
function alsText(p){const l=[...p.liste].sort((a,b)=>a.am.localeCompare(b.am));return 'Entscheidungen im Projekt '+p.name+':\n'+l.map(e=>'- bis '+tag(e.am)+': '+e.name).join('\n')}

// Wohin ein neues Projekt fällt: zu jeder seiner Abgaben, was in derselben Woche in anderen Projekten ansteht.
function gleichzeitig(neu,zeilen){
  const out=[];neu.wochen.forEach((w,i)=>{const a=w.ereignisse.filter(e=>e.art==='abgabe');if(!a.length)return;
    const auch=zeilen.filter(z=>z.id!==neu.id).flatMap(z=>z.wochen[i].ereignisse.filter(e=>e.art==='abgabe').map(e=>({nummer:z.nummer,name:z.name,was:e.name,am:e.am})));out.push({woche:i,am:a[0].am,was:a.map(e=>e.name).join(', '),auch})});
  return out;
}
const api={wochen,montag,kw,tag,kurzTag,plus,zeile,artVon,freieWochen,summe,alle,entscheidungen,wartet,alsText,gleichzeitig,PHASE};
root.TBA_WOCHEN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
