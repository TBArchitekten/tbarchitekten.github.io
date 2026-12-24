/* TBA Office · Das Kick-off schreibt sein Protokoll mit (23.12.2026, Claude; Edgar Martínez, 23.12.: «Empieza con todo lo que puedas hacer
   tú»). Was mit den Fachplanern vereinbart ist, gehört in «Kick-off Fachplanung» (M02): wer da war, was je TOP festgelegt ist, Lieferumfang
   und Kostenbeitrag je Disziplin, Schnittstellen, beantwortete Rückfragen, Austausch und Rhythmus. Gefüllt wird es nach denselben Regeln wie
   der Projektstartvermerk (startvermerk-kern.js, werk): Leeres wird gefüllt, Eingetragenes bleibt. Dazu gehen Umfang und zugesagte Tage in
   die Liste «Eingang», und ein zugesagter Tag wird gleich gegen den Terminplan gehalten. Ohne DOM und ohne Netz: window.TBA_KICKOFF. */
(function(root){
'use strict';
const hol=(n,d)=>root[n]||(typeof require==='function'?require(d):null),T=()=>hol('TBA_PD_TEXTE','./projektdokumente-texte.js'),V=()=>hol('TBA_STARTVERMERK','./startvermerk-kern.js'),B=()=>hol('TBA_BESPRECHUNG','./besprechung-kern.js'),E=()=>hol('TBA_EINGANG','./eingang-kern.js');
const ART='kickoff',s=v=>v===undefined||v===null?'':String(v),eins=t=>s(t).replace(/\s+/g,' ').trim(),glatt=t=>s(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),iso=v=>/^\d{4}-\d{2}-\d{2}/.test(s(v))?s(v).slice(0,10):'',tag=i=>iso(i)?i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4):'';
const voll=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>eins(v)));

/* ---------- Was die KI nennt ---------- */
// Dieselben Disziplinen und Felder wie office-besprechung-ai (KICKOFF); ein Test vergleicht beide.
const DISZIPLINEN=['TWP','HLS','ELT','BPH','BRS','GEO','VER','FRA','AUF'];
const AUSTAUSCH={dateiformat:'Dateiformat',nullpunkt:'Nullpunkt',hoehe:'Höhenbezug',struktur:'Layer und Modell',weg:'Plattform'},RHYTHMUS={runden:'Koordinationsrunden',kommunikation:'Kommunikationsweg',planstaende:'Planstände'};
const GRUPPE={einladung:'Einladung',protokoll:'Protokoll',teilnehmer:'Protokoll',top1:'Protokoll',top2:'Protokoll',top8:'Protokoll',top10:'Protokoll',rueckfragen:'Protokoll',lieferumfang:'Lieferumfang',kostenbeitrag:'Kostenbeitrag',schnittstellen:'Schnittstellen',austausch:'Austausch',rhythmus:'Rhythmus'};
const REIHENFOLGE=['Lieferumfang','Kostenbeitrag','Schnittstellen','Austausch','Rhythmus','Protokoll','Einladung'];
const name=d=>E().NAME[d]||d;
/* Einträge: {feld:'lieferung',disziplin,werte:{umfang01,umfang_end,tag01,tag_end,bestaetigt}}, {feld:'kosten',disziplin,werte:{kostengruppen,
   tiefe,preisstand,format,termin}}, {feld:'schnittstelle',werte:{thema,entscheidung,zustaendig}}, {feld:'austausch:…'|'rhythmus:…',wert} */
const kennung=e=>s(e?.feld)+(e?.disziplin?':'+e.disziplin:'')+(e?.feld==='schnittstelle'?':'+glatt(e.werte?.thema).slice(0,80):'');
const zusage=w=>[iso(w.tag01)&&'Arbeitsstand 01 am '+tag(w.tag01),iso(w.tag_end)&&'Endstand am '+tag(w.tag_end)].filter(Boolean).join(', ')||(w.bestaetigt==='ja'?'ja':w.bestaetigt==='nein'?'nein, offen':'');
function ziel(e){
  const w=e?.werte||{},k=kennung(e),disz=DISZIPLINEN.includes(e?.disziplin)?e.disziplin:'',mit=(block,x,werte)=>{const v=voll(werte);return Object.keys(v).length?{key:k,block,name:disz?name(disz):GRUPPE[block],...x,werte:v}:null};
  if(e?.feld==='lieferung')return disz?mit('lieferumfang',{an:{disziplin:disz},sonst:{disziplin:disz}},{umfang01:eins(w.umfang01),umfang_end:eins(w.umfang_end),termin:zusage(w)}):null;
  if(e?.feld==='kosten')return disz?mit('kostenbeitrag',{an:{disziplin:disz},sonst:{disziplin:disz}},{kostengruppen:eins(w.kostengruppen),tiefe:eins(w.tiefe),preisstand:eins(w.preisstand),format:eins(w.format),termin:tag(w.termin)}):null;
  if(e?.feld==='schnittstelle')return eins(w.thema)?mit('schnittstellen',{an:{thema:eins(w.thema)},sonst:{thema:eins(w.thema)}},{entscheidung:eins(w.entscheidung),zustaendig:eins(w.zustaendig)}):null;
  const [art,feld]=s(e?.feld).split(':');if(art==='austausch'&&AUSTAUSCH[feld])return mit('austausch',{an:{},sonst:{}},{[feld]:eins(e.wert)});if(art==='rhythmus'&&RHYTHMUS[feld])return mit('rhythmus',{an:{},sonst:{}},{[feld]:eins(e.wert)});return null;
}
// Ein Satz dazu, wie er zum Anhaken und im Protokoll dasteht: «Tragwerk · Arbeitsstand 01: Bauteildicken, Gründung; zugesagt: …»
function satz(e){
  const z=ziel(e);if(!z)return '';const w=e.werte||{},v=z.werte,t=l=>l.filter(Boolean).join('; ');
  if(z.block==='lieferumfang')return z.name+' · '+t([v.umfang01&&'Arbeitsstand 01: '+v.umfang01,v.umfang_end&&'Endstand: '+v.umfang_end,iso(w.tag01)||iso(w.tag_end)?'zugesagt: '+v.termin:v.termin==='ja'?'Termine bestätigt':v.termin?'kann die Termine nicht bestätigen':'']);
  if(z.block==='kostenbeitrag')return 'Kosten '+z.name+': '+[v.kostengruppen,v.tiefe,v.preisstand&&'Preisstand '+v.preisstand,v.format,v.termin&&'bis '+v.termin].filter(Boolean).join(', ');
  if(z.block==='schnittstellen')return 'Schnittstelle «'+z.an.thema+'»: '+(v.entscheidung?v.entscheidung+(v.zustaendig?' ('+name(v.zustaendig)+')':''):'plant '+name(v.zustaendig));
  const [,feld]=s(e.feld).split(':');return (AUSTAUSCH[feld]||RHYTHMUS[feld])+': '+Object.values(v)[0];
}
const W=V().werk({art:ART,gruppe:GRUPPE,reihenfolge:REIHENFOLGE,kennung,ziel,satz});

/* ---------- Aus dem Gespräch: das Protokoll ---------- */
const istKickoff=b=>(b?.punkte||[]).some(p=>/^s:kickoff:/.test(s(p?.id)));
// Was zu einem TOP mit eigener Tabelle nur als Text dasteht oder offen ist, steht unter «Verschiedenes», sonst ginge es verloren.
const TABELLE={3:['lieferung','Lieferumfang'],4:['kosten','Kostenbeitrag'],5:['schnittstelle','Schnittstellen'],6:['','Rückfragen'],7:['austausch','Austausch'],9:['rhythmus','Koordination']};
// b: Gespräch mit Ergebnissen; ich: wer es aufschreibt; listen: für die Nummern der Rückfragen; eintraege: was die KI je Disziplin nennt
function ausGespraech(b,{ich='',listen={},eintraege=[]}={}){
  if(!istKickoff(b))return [];
  const l=[],wer=x=>eins(x?.wer),punkte=(b.punkte||[]).filter(p=>B().hat(p)),neu=b.neu||[],erg=p=>eins(B().ergebnisText(p)),wann=[tag(b.datum),s(b.zeit)&&s(b.zeit).slice(0,5)+' Uhr'].filter(Boolean).join(', '),ein=(block,k,titel,v)=>{if(eins(v))l.push({key:block+':'+k,block,name:titel,an:{},sonst:{},werte:{[k]:eins(v)}})};
  ein('einladung','termin','Termin',wann);ein('einladung','ort','Ort',b.ort);ein('protokoll','datum_ort','Datum, Ort',[wann,eins(b.ort)].filter(Boolean).join(', '));ein('protokoll','protokoll','Protokoll',ich);ein('protokoll','verteiler','Verteiler','alle Teilnehmenden');
  // Wer da war: das Büro, der Auftraggeber, je Disziplin ihr Büro. Heißt die Zeile schon so, steht nur der Haken da.
  const runde=b.mit||[],leute=r=>runde.filter(p=>p.rolle===r).map(p=>eins(p.name)).filter(Boolean),da=(k,titel,an,sonst,werte)=>l.push({key:'dabei:'+k,block:'teilnehmer',name:titel,an,sonst,werte:{...voll(werte),anwesend:'ja'}});
  if(leute('team').length)da('ARCH','Architektur',{kuerzel:'ARCH'},{kuerzel:'ARCH',disziplin:'Architektur'},{name:leute('team').join(', ')});
  for(const p of runde.filter(p=>p.rolle==='fachplaner')){const d=E().code(p.disziplin),n=eins(p.name),ohne=glatt(n)===glatt(name(d))||n===d;da(d||glatt(n),d?name(d):n,d?{kuerzel:d}:{disziplin:n},d?{kuerzel:d,disziplin:name(d)}:{disziplin:n},ohne?{}:{firma:n})}
  if(leute('auftraggeber').length)da('AG','Auftraggeber',{disziplin:'Auftraggeber'},{disziplin:'Auftraggeber'},{name:leute('auftraggeber').filter(n=>n!=='Auftraggeber').join(', ')});
  const zeile=(q,text)=>voll({ergebnis:text.slice(0,1500),wer:wer(q),bis:tag(iso(q?.bis))}),dazu=(key,block,q,text)=>l.push({key,block,name:'Protokoll',woran:'ergebnis',neu:zeile(q,text)});
  const codes=new Map((listen.fragenliste||[]).map(z=>['f:'+z.id,eins(z.daten?.code)||(z.nr?'Nr '+z.nr:'')]));
  for(const p of punkte){
    const m=/^s:kickoff:(\d+)$/.exec(s(p.id)),offen=p.erg.status==='offen',text=offen?eins(p.erg.text)?'offen: '+erg(p):'offen':erg(p);
    if(m&&/^(1|2|8)$/.test(m[1])){dazu('top:'+m[1],'top'+m[1],p.erg,text);continue}
    if(m){const [feld,titel]=TABELLE[m[1]]||['',''];if(!feld||offen||wer(p.erg)||iso(p.erg.bis)||!eintraege.some(e=>s(e.feld).startsWith(feld)))dazu('top:'+m[1],'top10',p.erg,(titel||eins(p.titel))+': '+text);continue}
    if(p.art==='frage'){const nr=codes.get(p.id)||eins(p.titel).slice(0,120);l.push({key:'frage:'+p.id,block:'rueckfragen',name:'Rückfrage '+nr,an:{frage:nr},sonst:{frage:nr},werte:voll({antwort:offen?['offen',eins(p.erg.text),p.erg.bis&&'Antwort bis '+tag(iso(p.erg.bis))].filter(Boolean).join(', '):eins(p.erg.text)||erg(p),wer:wer(p.erg)||(p.disziplin?name(E().code(p.disziplin)):'')})});continue}
    if(p.art!=='termine'&&p.art!=='rueckmeldung')dazu('dazu:'+p.id,'top10',p.erg,eins(p.titel).replace(/[.:]$/,'')+': '+text);
  }
  const VOR={klaerung:'Zu klären: ',entscheidung:'Zu entscheiden: ',frage:'Frage: ',aufgabe:'',festlegung:''};
  for(const n of neu)dazu('dazu:'+n.id,'top10',{...n,wer:wer(n)||(n.disziplin?name(E().code(n.disziplin)):'')},(VOR[n.art]||'')+eins(n.titel)+(eins(n.text)?(/[.!?:]$/.test(eins(n.titel))?' ':': ')+eins(n.text):''));
  return l;
}

/* ---------- Protokoll und Nachricht ---------- */
const TOP={lieferung:3,kosten:4,schnittstelle:5,austausch:7,rhythmus:9},topVon=e=>TOP[s(e?.feld).split(':')[0]]||0;
/* Das Protokoll für alle nennt, was vereinbart ist, je Zeile eine Vereinbarung unter ihrem TOP. b bleibt, wie es ist. */
function insProtokoll(b,eintraege=[]){
  const punkte=[...(b.punkte||[])];
  for(const n of [3,4,5,7,9]){
    const l=eintraege.filter(e=>topVon(e)===n&&ziel(e)).map(e=>B().punktSatz(satz(e)));if(!l.length)continue;const id='s:kickoff:'+n,i=punkte.findIndex(p=>p.id===id),p=i<0?{id,art:'projekt',titel:B().STANDARD.kickoff.find(q=>q.top===String(n))?.titel||'TOP '+n}:punkte[i];
    const neu={...p,erg:{status:'besprochen',wer:'',bis:'',option:'',...p.erg,text:[eins(p.erg?.text)&&B().punktSatz(eins(p.erg.text)),...l].filter(Boolean).join('\n')}};if(i<0)punkte.push(neu);else punkte[i]=neu;
  }
  return {...b,punkte};
}
/* Die Nachricht sagt jedem Büro, was wir von ihm brauchen und bis wann: den Tag, den es zugesagt hat, oder den es bestätigt hat, wie er im
   Terminplan steht. Die TOP dazu stehen dann nicht noch einmal unter «Besprochen». */
function fuerNachricht(b,eintraege=[],{plaene=[]}={}){
  const neu=[],soll=(d,stand)=>{const v=E().vorgangZu(plaene,d,stand);return v?iso(v.vorgang.end||v.vorgang.start):''},dazu=(e,was,bis)=>neu.push({id:'v'+neu.length,art:'aufgabe',titel:was,text:'',wer:'',disziplin:e.disziplin,bis:iso(bis),vonIhnen:name(e.disziplin)+': '+was});
  for(const e of eintraege.filter(e=>ziel(e))){
    const w=e.werte||{},ja=w.bestaetigt==='ja';
    if(e.feld==='lieferung')for(const [u,t,titel,stand] of [['umfang01','tag01','den Arbeitsstand 01','arbeitsstand'],['umfang_end','tag_end','den Endstand','endstand']])if(eins(w[u])||iso(w[t]))dazu(e,titel+(eins(w[u])?' ('+eins(w[u])+')':''),iso(w[t])||ja&&soll(e.disziplin,stand)||'');
    if(e.feld==='kosten')dazu(e,'die Kosten'+(eins(w.kostengruppen)?' für '+eins(w.kostengruppen):'')+(eins(w.tiefe)?' in der '+eins(w.tiefe):'')+(eins(w.format)?' als '+eins(w.format):''),w.termin);
  }
  const weg=new Set([neu.some(n=>/^den /.test(n.titel))&&'s:kickoff:3',neu.some(n=>/^die Kosten/.test(n.titel))&&'s:kickoff:4']);
  return {...b,punkte:(b.punkte||[]).filter(p=>!weg.has(p.id)||p.erg?.status==='offen'),neu:[...(b.neu||[]),...neu]};
}

/* ---------- Was daraus folgt ---------- */
/* Ein zugesagter Tag gegen den Terminplan, solange alle noch am Tisch sitzen. → [{stand,tag,plan,text}]: Der Beitrag steht im Terminplan
   früher; text sagt, was sich verschiebt, wenn es sich nicht aufholen lässt. Leer: Die Zusage hält. */
function gegenPlan(e,{plaene=[],planung=null}={}){
  if(e?.feld!=='lieferung')return [];const aus=[];
  for(const [stand,feld,titel] of [['arbeitsstand','tag01','Arbeitsstand 01'],['endstand','tag_end','Endstand']]){
    const am=iso(e.werte?.[feld]),v=am&&E().vorgangZu(plaene,e.disziplin,stand),soll=v?iso(v.vorgang.end||v.vorgang.start):'';if(!soll||am<=soll)continue;
    const f=B().folge({plaene,code:s(v.plan.id)+'/'+s(v.vorgang.id),bis:am,planung});aus.push({stand,tag:am,plan:soll,text:titel+': im Terminplan am '+tag(soll)+'.'+(f?.text?' '+f.text:'')});
  }
  return aus;
}
/* Umfang und zugesagte Tage in die Liste «Eingang»: daran erinnert das Office, wenn ein Beitrag fehlt. eintraege: was hineinkommt; zeilen:
   die Liste; termin: Meilenstein → Datum. → [{zeile,daten}|{neu:true,daten}]; nur, was dort noch nicht so steht. */
function eingang({eintraege=[],zeilen=[],termin=()=>'',buero=()=>'',leer=()=>({})}={}){
  const aus=[];
  for(const e of eintraege.filter(e=>e.feld==='lieferung'&&DISZIPLINEN.includes(e.disziplin))){
    const w=e.werte||{},z=zeilen.find(x=>s(x.daten?.disziplin).trim().toUpperCase()===e.disziplin),d=z?.daten||{},p={};
    for(const f of ['umfang01','umfang_end']){const v=eins(w[f]);if(v&&v!==eins(d[f]))p[f]=v}
    for(const [f,q] of [['erwartet01','tag01'],['erwartet_end','tag_end']]){const v=iso(w[q]);if(v&&iso(termin(d[f]||(f==='erwartet01'?'M03':'M07')))!==v)p[f]=v}
    if(Object.keys(p).length)aus.push(z?{zeile:z.id,daten:p}:{neu:true,daten:{...leer(),disziplin:e.disziplin,buero:s(buero(e.disziplin)),...p}});
  }
  return aus;
}
const api={ART,TITEL:'Protokoll des Kick-offs',DISZIPLINEN,AUSTAUSCH,RHYTHMUS,GRUPPE,REIHENFOLGE,kennung,ziel,satz,ausAngaben:()=>[],istKickoff,ausGespraech,insProtokoll,fuerNachricht,gegenPlan,eingang,...W};
root.TBA_KICKOFF=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
