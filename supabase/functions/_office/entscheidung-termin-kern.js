/* TBA Office · Bis wann eine Entscheidung gebraucht wird, und was geschieht, wenn sie später kommt (23.12.2026, Claude; Edgar Martínez,
   21.12.2026: der Spielraum einer Entscheidung in Pages, in Worten und mit eigenem Schalter; 23.12.: «hazlo así»).
   Eine Entscheidung der Entscheidungsliste hängt an einem Vorgang des Terminplans: an dem, der bei ihr gewählt ist (daten.termin =
   «<Terminplan>/<Vorgang>»), oder am Meilenstein, den «Entscheidung bis» nennt («M05»). Daraus folgen ihr Tag und, über den Netzplan
   (terminplan-planning.js, nur gelesen), bis wann sie warten kann und was sich danach verschiebt. Ohne DOM und ohne Netz:
   window.TBA_ENTSCHEIDUNG_TERMIN, module.exports. Dieselbe Datei liegt in supabase/functions/_office; ein Test vergleicht beide. */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v),iso=v=>/^\d{4}-\d{2}-\d{2}/.test(s(v))?s(v).slice(0,10):'',tag=i=>iso(i)?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const CODE=/^M\d{2}[A-Z]?$/,ohneCode=n=>s(n).replace(/^M\d{2}[A-Z]?\s*·\s*/,'').trim(),codeVon=n=>/^(M\d{2}[A-Z]?)(?![A-Za-z0-9])/.exec(s(n).trim())?.[1]||'';
const vorgaenge=p=>Array.isArray(p?.state?.tasks)?p.state.tasks:[],entwurf=p=>p?.state?.project?.entwurf===true,fertig=t=>t?.status==='Abgeschlossen'||!!iso(t?.actualEnd);
const ref=(plan,t)=>s(plan?.id)+'/'+s(t?.id);

/* ---------- Woran sie hängt ---------- */
// plaene: [{id,phase,name?,state}] → {plan,t}|null. Ein Entwurf zählt beim gewählten Vorgang; beim Meilenstein gilt nur Freigegebenes,
// und der Plan der LPH 3 zuerst (wie in den Listen).
function vorgangZu(d,plaene=[]){
  const m=/^([^/]{8,60})\/(.{1,120})$/.exec(s(d?.termin).trim());
  if(m){const plan=plaene.find(p=>s(p.id)===m[1]),t=vorgaenge(plan).find(t=>s(t?.id)===m[2]);return t&&iso(t.end||t.start)?{plan,t}:null}
  const c=s(d?.bis).trim();if(!CODE.test(c))return null;
  for(const plan of [...plaene].filter(p=>!entwurf(p)).sort((a,b)=>Number(b.phase==='LPH3')-Number(a.phase==='LPH3')))for(const t of vorgaenge(plan))if(t?.type==='milestone'&&codeVon(t.name)===c&&iso(t.end||t.start))return {plan,t};
  return null;
}
// Der Tag: der eingetragene, sonst der des Vorgangs.
function bis(d,plaene=[]){const v=iso(d?.bis)?null:vorgangZu(d,plaene);return iso(d?.bis)||(v?iso(v.t.end||v.t.start):'')}

/* ---------- Was ein späterer Tag heißt ---------- */
/* → {bis,vorgang,plan,entwurf,grund} und, wenn der Netzplan es hergibt, {puffer (Arbeitstage), spaetestens (der letzte Tag, der nichts
   verschiebt), ende:{name,datum} (was sich danach verschiebt), ende_fest (true: ein zugesagter Termin, nicht das Ende)}.
   grund: 'ohne' (nicht verknüpft), 'entwurf', 'erledigt', 'netz' (in sich nicht stimmig), 'nichts' (nichts hängt daran), '' (gerechnet).
   Gerechnet wird für diese Entscheidung allein. Hängt im Terminplan nichts an ihr, wäre jeder Spielraum falsch: dann steht keiner da. */
function raum(d,plaene=[],planung=null){
  const v=vorgangZu(d,plaene);if(!v)return {bis:iso(d?.bis),grund:'ohne'};
  const {plan,t}=v,r={bis:iso(d?.bis)||iso(t.end||t.start),am:iso(t.end||t.start),vorgang:ohneCode(t.name),plan:s(plan.id),entwurf:entwurf(plan),grund:''};
  if(fertig(t))return {...r,grund:'erledigt'};if(r.entwurf)return {...r,grund:'entwurf'};
  if(!vorgaenge(plan).some(x=>(Array.isArray(x?.dependencies)?x.dependencies:[]).some(a=>s(a?.pred)===s(t.id))))return {...r,grund:'nichts'};
  let a=null;try{a=planung?.analyze?.(plan.state)||null}catch{a=null}const n=a?.valid?a.byId?.[t.id]?.totalFloatAT:null;if(!Number.isInteger(n))return {...r,grund:'netz'};
  const puffer=Math.max(0,n),i=a.calendar.index.get(r.am),spaetestens=i===undefined?'':a.calendar.days[i+puffer]||'';if(!spaetestens)return {...r,grund:'netz'};
  // Ein Tag mehr als der Puffer: Was verschiebt sich dann? Das Ende des Plans oder ein zugesagter Termin davor.
  const {ende,fest}=danach(plan.state,t,i+puffer+1,a,planung);
  return {...r,puffer,spaetestens,ende,...(fest?{ende_fest:true}:{})};
}
// Der Vorgang endet am Tag mit der Nummer «tag» des Kalenders: Was rückt nach? Gerechnet auf einer Kopie; der Plan bleibt, wie er ist.
function danach(state,t,tagNr,a,planung){
  try{
    const kopie=JSON.parse(JSON.stringify(state)),x=kopie.tasks.find(q=>q.id===t.id),neu=a.calendar.days[tagNr];if(!neu||!planung.previewSuccessors)return {ende:null,fest:false};
    x.end=neu;if(x.type==='milestone')x.start=neu;if(!kopie.project.end||neu>kopie.project.end)kopie.project.end=neu;
    const k=planung.previewSuccessors(kopie,t.id),art=new Map(state.tasks.map(q=>[q.id,q])),nach=[...k.updates].sort((p,q)=>p.before.end.localeCompare(q.before.end));
    // Rückt das Ende, nennt es der letzte Meilenstein, der mitgeht; was nur vielleicht kommt («Optionaler Folgeplanlauf»), ist nicht das Ende.
    if(k.state.tasks.some(q=>q.end>a.projectFinish)){const m=nach.filter(q=>art.get(q.id)?.type==='milestone'&&!/^optional/i.test(ohneCode(q.name))).at(-1)||nach.at(-1);return {ende:m?{name:kurz(m.name),datum:m.before.end}:null,fest:false}}
    const w=nach.find(q=>{const v=art.get(q.id),g=[iso(v?.deadline),iso(v?.protectedDate)].filter(Boolean).sort()[0];return g&&q.before.end<=g&&q.after.end>g});
    return {ende:w?{name:kurz(w.name),datum:w.before.end}:null,fest:!!w};
  }catch{return {ende:null,fest:false}}
}
// «Abschlussbesprechung · Ergebnisse LPH 3 übergeben und erläutern» → «Abschlussbesprechung»; «Bezug» bleibt.
function kurz(n){const t=ohneCode(n),a=t.split(/\s+·\s+/)[0].trim();return (a.length>=5?a:t).replace(/\s*\((vorläufig|Zieltermin)\)$/i,'').slice(0,90)}

/* ---------- In Worten ---------- */
/* Für die Bauherrschaft: zwei Tage, was dazwischen und was danach geschieht. Nie eine Zahl von Arbeitstagen, nie ein Entwurf. Leer, wenn
   nichts gerechnet ist, wenn schon alles vorbei ist oder wenn das Büro einen späteren Tag genannt hat, als der Terminplan hergibt. */
function satz(r,heute=''){
  if(!r||r.grund||!r.bis||!r.spaetestens||!r.ende||r.bis>r.spaetestens)return '';
  const e='«'+r.ende.name+'»',am=' ('+(r.ende_fest?'zugesagt':'geplant')+' am '+tag(r.ende.datum)+')',spaeter=r.spaetestens>r.bis;
  if(heute&&heute>r.spaetestens)return 'Geplant war Ihre Entscheidung bis '+tag(r.bis)+'. Mit jedem weiteren Tag verschiebt sich jetzt '+e+am+'.';
  if(heute&&heute>r.bis)return 'Geplant war Ihre Entscheidung bis '+tag(r.bis)+'. Kommt sie bis '+tag(r.spaetestens)+', bleibt es bei '+e+' am '+tag(r.ende.datum)+'.';
  return 'Entscheiden Sie bis '+tag(r.bis)+', bleibt alles wie geplant. '+(spaeter?'Kommt Ihre Entscheidung später, rücken die nächsten Schritte nach; nach dem '+tag(r.spaetestens)+' verschiebt sich auch '+e+am+'.':'Jeder Tag danach verschiebt '+e+am+'.');
}
// Für das Büro: woran sie hängt und wie lange sie warten kann.
function intern(r){
  if(!r||r.grund==='ohne')return '';
  const kopf='Im Terminplan'+(r.entwurf?' (Entwurf)':'')+': «'+r.vorgang+'», '+tag(r.am)+'. ',e=r.ende?'«'+r.ende.name+'» ('+tag(r.ende.datum)+')':'das Ende';
  if(r.grund)return kopf+({entwurf:'Wie lange sie warten kann, steht nach «Freigeben» da.',erledigt:'Dort ist sie schon abgeschlossen.',nichts:'Dort hängt nichts an ihr; wie lange sie warten kann, lässt sich so nicht sagen.',netz:'Der Netzplan ist in sich nicht stimmig; wie lange sie warten kann, lässt sich so nicht sagen.'}[r.grund]||'');
  if(r.bis>r.spaetestens)return kopf+'Eingetragen ist der '+tag(r.bis)+'; gebraucht wird sie spätestens am '+tag(r.spaetestens)+', sonst verschiebt sich '+e+'.';
  return kopf+(r.puffer?'Kann '+r.puffer+' '+(r.puffer===1?'Arbeitstag':'Arbeitstage')+' warten, bis '+tag(r.spaetestens)+'; danach verschiebt sich '+e+'.':'Kein Puffer: Jeder Tag später verschiebt '+e+'.');
}

/* ---------- Aus dem Terminplan in die Liste ---------- */
const VERLANGT=/^Entscheidung\s+(?:der\s+|des\s+)?(?:Bauherrschaft|Bauherren?|Bauherrn|Auftraggebers?|AG)\s*:\s*/i;
// Was sich mit einer Entscheidung verknüpfen lässt: offene Meilensteine und Entscheidungen, Passendes zuerst.
function kandidaten(plaene=[]){
  const l=[];for(const plan of plaene)for(const t of vorgaenge(plan))if(t&&iso(t.end||t.start)&&!fertig(t)&&t.type==='milestone')
    l.push({ref:ref(plan,t),name:ohneCode(t.name),code:codeVon(t.name),datum:iso(t.end||t.start),phase:s(plan.phase),entwurf:entwurf(plan),passt:VERLANGT.test(ohneCode(t.name))||/entscheid|freigabe|beauftrag|bemuster/i.test(s(t.name))});
  return l.sort((a,b)=>Number(b.passt)-Number(a.passt)||a.datum.localeCompare(b.datum)||a.name.localeCompare(b.name,'de'));
}
/* «Entscheidung Bauherrschaft: Fenster (Profil, Farbe, Glas)» → Zeilen für die Entscheidungsliste: Thema «Fenster», als Anlass, was dabei zu
   entscheiden ist. zeilen: was in der Liste schon steht (verknüpft oder mit demselben Thema). → [{ref,datum,entwurf,daten}] nach Datum. */
const glatt=t=>s(t).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function ausTerminplan(plaene=[],zeilen=[]){
  const da=new Set(zeilen.map(z=>s(z.daten?.termin)).filter(Boolean)),themen=new Set(zeilen.map(z=>glatt(z.daten?.thema)).filter(Boolean)),l=[];
  for(const plan of plaene)for(const t of vorgaenge(plan)){
    const name=ohneCode(t?.name);if(!VERLANGT.test(name)||fertig(t)||!iso(t.end||t.start)||da.has(ref(plan,t)))continue;
    const m=/^(.*?)\s*(?:\(([^()]*)\))?$/.exec(name.replace(VERLANGT,'').trim()),thema=s(m?.[1]).trim(),dazu=s(m?.[2]).trim();if(!thema||themen.has(glatt(thema)))continue;themen.add(glatt(thema));
    l.push({ref:ref(plan,t),datum:iso(t.end||t.start),entwurf:entwurf(plan),daten:{herkunft:'Terminplan',thema,frage:'',anlass:dazu?(/^(vor|nach|bis)\s/i.test(dazu)?dazu.replace(/^./,c=>c.toUpperCase()):'Zu entscheiden: '+dazu)+'.':'',optionen:[{id:'A',text:''},{id:'B',text:''}],empfehlung:'',begruendung:'',festliegt:'',bis:'',termin:ref(plan,t),status:'vorbereitet'}});
  }
  return l.sort((a,b)=>a.datum.localeCompare(b.datum));
}
const api={vorgangZu,bis,raum,satz,intern,kandidaten,ausTerminplan,kurz,ref,CODE};
root.TBA_ENTSCHEIDUNG_TERMIN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
