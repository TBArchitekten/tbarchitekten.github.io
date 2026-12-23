/* TBA Office · Austausch: Gespräche (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «ligado como tú propones a todo
   el sistema de Office»). Eine Besprechung oder ein Anruf: Die Tagesordnung steht schon da, aus allem, was mit diesen Leuten offen ist.
   Danach erzählt jemand, was war, diktiert oder getippt; das Office verteilt es auf die Punkte, schreibt Protokoll und Nachricht und trägt
   Entscheidungen, Klärungen, Antworten und Aufgaben ein. Teil von austausch.js, das den Rahmen gibt (c). Rechnen: besprechung-kern.js. */
(()=>{
'use strict';
const B=window.TBA_BESPRECHUNG,E=window.TBA_EINGANG,A=window.TBA_AUSGABE,K=window.TBA_PROJEKTDOKUMENTE,D=window.TBA_AUSTAUSCH_DATEIEN,PB=window.TBA_PDF_BLATT,PLANUNG=window.TBATerminplanPlanning,N=window.TBA_NETZ,V=window.TBA_STARTVERMERK,KO=window.TBA_KICKOFF;
window.TBA_BESPRECHUNG_SEITE=c=>{
const {sb,root,PROJEKT,s,esc,$,tag,wahr,muss,heute,neueId,knopf,melde,teil,frage}=c;
let liste=[],b=null,team=[],aufgaben=[],offeneFragen=[],dirty=false,uhr=0,speichert=null,aufnahme=null,alleDa=false,weitereAuf=false,pdf=null,auf='',ohneAuf=false,spaet=0,neuHier='';

// ---------- Laden und Übersicht ----------
async function laden(){const r=await sb.from('office_besprechungen').select('*').eq('project_id',PROJEKT).order('datum',{ascending:false}).limit(300);if(r.error)console.warn('Gespräche',r.error);liste=r.data||[]}
const fertig=()=>liste.filter(x=>x.status==='festgehalten').sort((x,y)=>s(y.datum).localeCompare(s(x.datum))||s(y.festgehalten_am).localeCompare(s(x.festgehalten_am))),mitText=m=>{const g=B.gaeste(m||[]).map(p=>p.name.replace(/^Auftraggeber$/,'dem Auftraggeber'));return g.length?'mit '+A.aufzaehlen(g,4):''};
const zeile=(datum,titel,unter,knoepfe)=>'<li class="aw-zeile"><div class="aw-tag"><b>'+tag(datum).slice(0,6)+'</b><span'+(datum<heute()?' class="spaet"':'')+'>'+c.wt(datum)+' · '+c.inTagen(datum)+'</span></div><div class="aw-was"><b>'+esc(titel)+'</b><span>'+esc(unter)+'</span></div>'+knoepfe+'</li>';
const ART={auftraggeber:'Gespräch mit der Bauherrschaft',fachplaner:'Gespräch mit den Fachplanern',baustelle:'Gespräch auf der Baustelle'};
// Der Tag folgt dem Terminplan, bis jemand hier einen anderen setzt.
const imPlan=v=>s((c.plaene.find(p=>p.id===v?.plan)?.state?.tasks||[]).find(t=>s(t.id)===v?.vorgang)?.start).slice(0,10),tagVon=x=>x.status!=='festgehalten'&&x.vorgang&&!x.optionen?.eigenerTag&&imPlan(x.vorgang)||x.datum;
// Gehen zu einem Gespräch Unterlagen voraus, schließt ihre Ausgabe den Vorgang; besprochen ist damit noch nichts.
const geplant=()=>B.geplant(c.plaene,{heute:heute(),ausgegeben:new Set(c.ausgaben.filter(x=>x.status==='ausgegeben').map(c.vorgangVon).filter(Boolean))});
// Was der Terminplan vorsieht, und was jemand schon vorbereitet hat, nach Tagen
function naechste(){
  // Wer nur hineingesehen hat, hat noch nichts vorbereitet.
  const zaehlt=x=>x.status==='festgehalten'||!!x.optionen?.beruehrt,da=x=>liste.some(q=>zaehlt(q)&&q.vorgang&&q.vorgang.plan===x.plan&&q.vorgang.vorgang===x.vorgang);
  return [...liste.filter(x=>x.status!=='festgehalten'&&zaehlt(x)).map(x=>{const t=tagVon(x);return {datum:t,tun:true,html:zeile(t,x.titel,[mitText(x.mit),x.punkte?.length&&wahr(x.punkte.length,'Punkt','Punkte'),x.optionen?.vorgelegt&&'liegt '+c.beiWem()+' vor'].filter(Boolean).join(' · '),knopf(t>heute()?'Weiter vorbereiten':'Festhalten','data-b-oeffnen="'+x.id+'"'))}}),
    ...geplant().filter(x=>!da(x)).map(x=>({datum:x.datum,tun:true,html:zeile(x.datum,x.titel,ART[x.art]||'',knopf(x.datum>heute()?'Vorbereiten':'Festhalten','data-b-plan="'+esc(x.plan+'|'+x.vorgang)+'"'))}))];
}
function listeHtml(){
  const l=fertig();if(!l.length)return '';const z=l.map(x=>{const n=x.nachweis||{};return '<li><button type="button" class="aw-zeile" data-b-oeffnen="'+x.id+'"><span class="aw-tag"><b>'+tag(x.datum)+'</b><span></span></span><span class="aw-was"><b>'+esc(x.titel)+'</b><span>'+esc([mitText(x.mit),n.entschieden&&wahr(n.entschieden,'Entscheidung','Entscheidungen'),n.aufgaben&&wahr(n.aufgaben,'Aufgabe','Aufgaben')].filter(Boolean).join(' · '))+'</span></span><span class="aw-pfeil" aria-hidden="true">›</span></button></li>'});
  return '<section class="aw-karte"><h2>Besprochen</h2><ul class="aw-liste">'+(alleDa?z:z.slice(0,5)).join('')+'</ul>'+(z.length>5?knopf(alleDa?'Nur die letzten':(z.length-5)+' weitere','data-b-alle','btn btn-quiet'):'')+'</section>';
}

// ---------- Öffnen ----------
function adresse(){const q=new URLSearchParams({projekt:PROJEKT});if(b)q.set('gespraech',b.id);try{history.replaceState(null,'','?'+q)}catch{}}
async function dazu(){
  if(!team.length){const m=await sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT),ids=(m.data||[]).map(x=>x.user_id),n=ids.length?await sb.from('office_members').select('user_id,display_name').in('user_id',ids):{data:[]};team=(n.data||[]).map(x=>({id:x.user_id,name:s(x.display_name)})).sort((x,y)=>x.name.localeCompare(y.name,'de'))}
  const t=await sb.from('isabella_tasks').select('id,title,due_date,metadata').eq('project_id',PROJEKT).is('archived_at',null).is('completed_at',null).eq('metadata->>source','besprechung').limit(60);aufgaben=t.data||[];
  const q=await sb.from('office_projekt_fragen').select('id,schluessel,titel,gewicht,status').eq('project_id',PROJEKT).in('status',['offen','spaeter']).limit(200);offeneFragen=q.data||[];
}
async function anlegen({vorgang=null,titel='',datum=heute(),art='',dabei=[],notizen='',optionen={}}={}){
  // Liegt dafür schon ein Entwurf, an dem noch niemand etwas getan hat, gilt er; den eigenen nimmt das Verlassen wieder weg.
  const liegt=vorgang&&liste.find(x=>x.status!=='festgehalten'&&x.vorgang?.plan===vorgang.plan&&x.vorgang?.vorgang===vorgang.vorgang);if(liegt){if(!liegt.optionen?.beruehrt&&liegt.created_by===c.ich)neuHier=liegt.id;return oeffne(liegt.id)}
  await dazu();const mit=[...B.runde({art,kreis:c.kreis(),team,ich:c.ich}),...dabei],r=await sb.from('office_besprechungen').insert({project_id:PROJEKT,titel:titel||'Gespräch',datum,mit,vorgang,punkte:[],neu:[],notizen,optionen:{...(titel?{eigenerTitel:true}:{}),...optionen}}).select('*').single();
  // Jemand hat es im selben Moment angelegt: dann seines öffnen.
  if(r.error&&/23505/.test(s(r.error.code))){await laden();const da=liste.find(x=>x.vorgang?.vorgang===vorgang?.vorgang);if(da)return oeffne(da.id)}
  liste.unshift(muss(r));neuHier=r.data.id;await oeffne(r.data.id);
}
// Nur hineingesehen: Ein Entwurf, an dem niemand etwas getan hat, bleibt nicht liegen.
async function leerWeg(){const z=b;if(!z||z.id!==neuHier||z.status==='festgehalten'||z.optionen.beruehrt)return;neuHier='';liste=liste.filter(x=>x.id!==z.id);const r=await sb.from('office_besprechungen').delete().eq('id',z.id).select('id');if(r.error)console.warn('Entwurf',r.error)}
async function ausPlan(k){const [p,v]=k.split('|'),x=geplant().find(q=>q.plan===p&&q.vorgang===v);if(x)await anlegen({vorgang:{plan:p,vorgang:v},titel:x.titel,datum:x.datum,art:x.art})}
/* Aus dem Eingang: ein Protokoll im Anhang (datei_id) oder die Nachricht selbst. Beides wird wie ein Gespräch ausgewertet und bleibt, wo es
   liegt; zu einer E-Mail schreibt das Office kein Protokoll. */
const zuEingang=(id,datei_id='')=>liste.find(x=>{const v=x.optionen?.vorlage;return v?.eingang===id&&(datei_id?v.datei_id===datei_id:!!v.nachricht)});
async function ausEingang(x,datei_id=''){
  const da=zuEingang(x.id,datei_id);if(da)return oeffne(da.id);const d=E.code(x.disziplin),k=c.kreis().find(q=>d==='AG'?q.rolle==='auftraggeber':d&&E.code(q.disziplin)===d),wer=k?{name:k.name,rolle:k.rolle}:{name:s(x.von?.buero||x.von?.name||E.NAME[d]||'Absender').slice(0,120),rolle:x.von?.rolle||'fachplaner'},dabei=[{...wer,...(d&&d!=='AG'?{disziplin:d}:{})}],m=x.inhalt?.mail,text=[m?.betreff,m?.text].map(t=>s(t).trim()).filter(Boolean).join('\n\n').slice(0,60000);
  if(!datei_id){await anlegen({titel:'E-Mail von '+wer.name.replace(/^Auftraggeber$/,'der Bauherrschaft'),datum:x.datum,dabei,notizen:text,optionen:{eigenerTag:true,beruehrt:true,liegtVor:true,vorlage:{name:s(m?.betreff).slice(0,300),nachricht:true,eingang:x.id,vom:x.datum}}});return verteilen()}
  const f=await D.laden(sb,datei_id);await anlegen({datum:x.datum,dabei});await nimm([new File([f.blob],f.name,{type:f.mime_type})],{datei_id,pfad:f.storage_path,eingang:x.id});
}
// Von außen gemeint: ein Gespräch oder ein Vorgang des Terminplans; false, wenn es ihn nicht gibt
async function ziel(id){
  if(id==='neu'){await anlegen();return true}
  const da=liste.find(x=>x.id===id)||liste.find(x=>x.vorgang?.vorgang===id);if(da){await oeffne(da.id);return true}
  const x=geplant().find(q=>q.vorgang===id);if(!x)return false;await ausPlan(x.plan+'|'+x.vorgang);return true;
}
function setze(r){const verteilt=b?.id===r.id&&b.verteilt;b={...r,zeit:s(r.zeit).slice(0,5),mit:[...(r.mit||[])],punkte:[...(r.punkte||[])],neu:[...(r.neu||[])],optionen:{...r.optionen}};b.datum=tagVon(b);b.verteilt=verteilt;b.fassung=s(r.updated_at);b.zuletzt=s(r.notizen).trim()}
async function oeffne(id){
  const r=muss(await sb.from('office_besprechungen').select('*').eq('id',id).maybeSingle());if(!r)return c.uebersicht();const i=liste.findIndex(x=>x.id===id);if(i<0)liste.unshift(r);else liste[i]=r;
  // Wird es noch gelesen oder verteilt, ist es dasselbe Gespräch wie eben.
  const l=laeufe.von(id);c.schliesseAusgabe();if(l&&r.status!=='festgehalten'){b=l;dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700)}else setze(r);adresse();weitereAuf=false;pdf=null;auf='';ohneAuf=false;if(b.status==='festgehalten')return beleg();await dazu();rechne();rahmen();male();
}

// ---------- Rechnen ----------
const schonDa=()=>b.datum<=heute(),angekuendigt=()=>!!b.vorgang||!!b.created_at&&s(b.created_at).slice(0,10)<b.datum,uhrzeit=()=>new Date().toTimeString().slice(0,5),kommtNoch=()=>b.datum>heute()||b.datum===heute()&&!!b.zeit&&b.zeit>uhrzeit(),hatErgebnis=()=>b.punkte.some(p=>p.erg)||b.neu.length>0;
let weitere=[];
// Was aus einem früheren Gespräch mit denselben Leuten noch zu tun ist
const vonFrueher=()=>aufgaben.filter(t=>{const q=liste.find(x=>x.id===t.metadata?.besprechung_id);return !q||q.mit.some(p=>p.rolle!=='team'&&b.mit.some(x=>x.name===p.name))||!B.gaeste(q.mit).length&&!B.gaeste(b.mit).length});
// Die Tagesordnung folgt der Runde und dem Tag; was jemand herausgenommen, dazugenommen oder schon beantwortet hat, bleibt.
function rechne(){
  const o=b.optionen,weg=new Set(o.weg||[]),dz=new Set(o.dazu||[]),veraltet=[...B.codes(b.mit)].map(d=>({disziplin:d,text:A.aufzaehlen(c.zeichnetAuf({disziplin:d}),4)})).filter(x=>x.text),t=B.tagesordnung({mit:b.mit,listen:c.listen,datum:b.datum,heute:heute(),termin:v=>K.terminVon(v),erwartet:c.kommen(),veraltet,ausgaben:c.ausgaben,plaene:c.plaene,aufgaben:vonFrueher(),letzte:fertig().find(x=>x.datum<b.datum&&B.gaeste(x.mit).some(p=>b.mit.some(q=>q.name===p.name)))?.datum||'',vorgang:b.vorgang?.vorgang||'',offen:offeneFragen}),alle=[...t.punkte,...t.weitere],fest=b.punkte.filter(p=>p.art==='eigen'||p.erg);
  const l=alle.filter(p=>!weg.has(p.id)&&(t.punkte.includes(p)||dz.has(p.id)||fest.some(q=>q.id===p.id))).map(p=>({...p,...(q=>q?{erg:q.erg}:{})(fest.find(q=>q.id===p.id))}));
  const R=B.REIHE;b.punkte=[...l,...fest.filter(q=>!l.some(p=>p.id===q.id))].map((p,i)=>[p,i]).sort((x,y)=>(R[x[0].art]||8)-(R[y[0].art]||8)||x[1]-y[1]).map(([p])=>p);weitere=alle.filter(p=>!b.punkte.some(q=>q.id===p.id));
  if(!o.eigenerTitel)b.titel=B.titelFuer(b.mit,b.datum,heute());
}
// Was der Terminplan zu einer Entscheidung sagt, je Meilenstein und Tag einmal gerechnet
const gerechnet=new Map(),einmal=(k,f)=>{if(!gerechnet.has(k))gerechnet.set(k,f());return gerechnet.get(k)},raum=p=>p.code?einmal('r'+p.code,()=>B.spielraum({plaene:c.plaene,code:p.code,planung:PLANUNG})):null;
const folge=p=>p.code&&p.erg?.bis&&/^(offen|vertagt)$/.test(p.erg.status)?einmal('f'+p.code+p.erg.bis,()=>B.folge({plaene:c.plaene,code:p.code,bis:p.erg.bis,planung:PLANUNG})):null;
const haengtAb=()=>b.punkte.filter(p=>p.art==='entscheidung'&&raum(p)?.haengtAb).map(p=>({...raum(p).haengtAb,punkt:p.id})).sort((x,y)=>x.vorher.localeCompare(y.vorher))[0]||null;
const daten=()=>({...b,haengtAb:haengtAb(),angekuendigt:angekuendigt(),projekt:c.projekt.name,ich:c.ichName,team:team.map(t=>t.name),einwaende:b.optionen.einwaende,zusammenfassung:b.optionen.zusammenfassung});
const namen=()=>[...new Set([...b.mit.map(p=>p.name),...team.map(t=>t.name),...c.kreis().map(k=>k.name)])];

// ---------- Ansicht ----------
function rahmen(){
  root.innerHTML='<div class="pb-wrap aw-wrap aw-gespraech"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div>'+kicker()+'<h1 class="aw-titel"><input data-b-titel value="'+esc(b.titel)+'" maxlength="200" aria-label="Titel des Gesprächs"></h1><p class="aw-unter" data-b-unter></p></div><div class="aw-knoepfe">'+knopf('Verwerfen','data-b-verwerfen','btn btn-quiet')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p><datalist id="aw-namen"></datalist><div class="aw-spalten"><div class="aw-links"><div data-b-mitschrift></div><div data-b-ansehen></div><div data-b-punkte></div><div data-b-neu></div><div data-b-vermerk></div></div><div class="aw-rechts"><div data-b-mit></div><div data-b-wann></div><div data-b-einladung></div><div data-b-schluss></div></div></div></div>';
}
function male(){
  if(!b||!$('[data-b-unter]'))return;const f=document.activeElement,frei=q=>!f?.closest?.(q)||!/^(TEXTAREA|INPUT)$/.test(f.tagName);$('#aw-namen').innerHTML=namen().map(n=>'<option value="'+esc(n)+'">').join('');const ti=$('[data-b-titel]');if(ti!==f)ti.value=b.titel;
  const pt=b.vorgang&&imPlan(b.vorgang);$('[data-b-unter]').textContent=[tag(b.datum)+(b.zeit?', '+b.zeit+' Uhr':''),c.inTagen(b.datum),pt&&(pt===b.datum?'wie im Terminplan':'im Terminplan am '+tag(pt))].filter(Boolean).join(' · ');
  if(frei('[data-b-mitschrift]'))teil('[data-b-mitschrift]',mitschriftHtml());teil('[data-b-ansehen]',ansehenHtml());if(frei('[data-b-punkte]'))teil('[data-b-punkte]',punkteHtml());if(frei('[data-b-neu]'))teil('[data-b-neu]',neuHtml());teil('[data-b-vermerk]',vermerkHtml());if(frei('[data-b-mit]'))teil('[data-b-mit]',mitHtml());if(frei('[data-b-wann]'))teil('[data-b-wann]',wannHtml());if(frei('[data-b-einladung]'))teil('[data-b-einladung]',einladungHtml());teil('[data-b-schluss]',schlussHtml());
}
const ausMail=()=>!!b.optionen.vorlage?.nachricht,mitNachricht=()=>!b.optionen.liegtVor||ausMail(),kicker=()=>'<p class="kicker">'+(ausMail()?'Nachricht':'Gespräch')+' · '+esc(c.projekt.name)+'</p>';
const kannAufnehmen=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
let seit=0;const dauer=()=>{const n=Math.max(0,Math.round((Date.now()-seit)/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
function mitschriftHtml(){
  if(!schonDa())return '';const leer=s(b.notizen).trim().length<5,laeuft=b.verteilt==='laeuft',v=b.optionen.vorlage,mik=!v?.nachricht&&kannAufnehmen();
  return '<section class="aw-karte" data-b-wurf><h2>'+(ausMail()?'Was in der Nachricht steht':'Was wurde besprochen?')+'</h2><textarea class="pb-input aw-notiz" data-b-notizen maxlength="60000" placeholder="Einfach erzählen, in Ihrer Sprache: was entschieden ist, wer was bis wann macht, was offen bleibt." aria-label="Mitschrift">'+esc(b.notizen)+'</textarea><div class="aw-knoepfe">'+(mik?knopf(aufnahme?'Fertig <span data-b-uhr>'+dauer()+'</span>':leer?'Diktieren':'Weiter diktieren','data-b-diktat aria-pressed="'+!!aufnahme+'"','btn'+(aufnahme?' aw-laeuft':leer?' btn-primary':'')):'')+knopf(laeuft?'Wird verteilt …':hatErgebnis()?'Neu verteilen':'Auf die Punkte verteilen','data-b-verteilen'+(leer||laeuft?' disabled':'')+(leer&&mik?' hidden':''),'btn'+(hatErgebnis()&&!laeuft||leer?'':' btn-primary'))+(aufnahme||laeuft||v?.nachricht?'':knopf(v?'Anderes einlesen':'Protokoll einlesen','data-b-lesen','btn btn-quiet'))+'</div>'+
    (diktate.has(b.id)&&!aufnahme&&!laeufe.von(b.id)?'<p class="aw-warn">Das letzte Diktat ist noch nicht geschrieben.</p><div class="aw-knoepfe">'+knopf('Noch einmal schicken','data-b-nochmal','btn aw-klein')+knopf('Ohne dieses Diktat','data-b-ohnediktat','btn btn-quiet aw-klein')+'</div>':'')+
    (v?.nachricht?'<p class="meta">Aus dem Eingang vom '+tag(v.vom)+'.</p>':v?'<p class="meta">Gelesen aus «'+esc(v.name)+'»; die Datei liegt im Desktop.</p><div class="aw-pillen klein">'+knopf('Damit liegt das Protokoll vor','data-b-liegt="1" aria-pressed="'+!!b.optionen.liegtVor+'"','pill')+knopf('Wir schreiben ein eigenes','data-b-liegt="" aria-pressed="'+!b.optionen.liegtVor+'"','pill')+'</div>':'')+'</section>';
}
function ansehenHtml(){
  const u=b.optionen.unklar||[],o=[...b.punkte.filter(p=>p.erg?.ohneBeleg&&!p.erg.hand).map(p=>[p.id,p.titel,B.ergebnisText(p)]),...b.neu.filter(n=>n.ohneBeleg&&!n.hand).map(n=>[n.id,n.titel,n.text])];if(!u.length&&!o.length)return '';
  return '<section class="aw-karte aw-ansehen"><h2>Bitte ansehen</h2><ul>'+o.map(([id,t,e])=>'<li><p><b>'+esc(t)+'</b>'+(e?': '+esc(e):'.')+' So steht es nicht in der Mitschrift.</p><div>'+knopf('Stimmt','data-b-stimmt="'+esc(id)+'"','btn aw-klein')+knopf('Weg damit','data-b-falsch="'+esc(id)+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+u.map((t,i)=>'<li><p>Nicht verstanden: '+esc(t)+'</p><div>'+knopf('Erledigt','data-b-unklar="'+i+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+'</ul></section>';
}
const feldWer=(id,w)=>'<input class="pb-input" list="aw-namen" data-b-wer="'+esc(id)+'" value="'+esc(w)+'" placeholder="Wer" maxlength="120" aria-label="Wer">',feldBis=(id,t)=>'<input type="date" class="pb-input" data-b-bis="'+esc(id)+'" value="'+esc(t)+'" aria-label="Bis wann">';
const werBis=(w,t)=>[s(w).trim(),t&&'bis '+tag(t)].filter(Boolean).join(' · ');
// Was schon ein Ergebnis hat, liest sich wie im Protokoll; «Ändern» öffnet die Felder dazu.
const steht=(nr,titel,text,wb,id,spaeter='',folgt=false)=>'<li class="aw-punkt steht"><span class="aw-nr">'+nr+'</span><div class="aw-punkttext"><b>'+esc(titel)+'</b>'+(text?'<span class="dunkel">'+esc(text)+'</span>':'')+(wb?'<span>'+esc(wb)+'</span>':'')+(spaeter?'<span class="aw-lage warn">'+esc(spaeter)+(folgt?' '+knopf('Ins Protokoll','data-b-folge="'+esc(id)+'"','aw-link'):'')+'</span>':'')+'</div>'+knopf('Ändern','data-b-auf="'+esc(id)+'" aria-label="'+esc(titel)+' ändern"','btn btn-quiet aw-klein')+'</li>',zu=(id,was)=>'<div class="aw-zu">'+knopf('Fertig','data-b-auf=""','btn aw-klein')+knopf(was,id,'btn btn-quiet aw-klein')+'</div>';
// Kommt es später als vorgesehen: der alte Tag und, hängt es an einem Meilenstein, was es für den Terminplan heißt
function spaeter(p){const g=p.erg,f=folge(p),da=!f||!!f.protokoll&&s(g.text).includes(f.protokoll);return p.bis&&g.bis>p.bis&&p.bis>=b.datum&&/^(offen|vertagt)$/.test(g.status)?['Vorgesehen war der '+tag(p.bis)+'.'+(da?'':' '+f.text),!da&&!!f.protokoll]:[]}
function punktHtml(p,nr){
  const g=p.erg;if(g&&schonDa()&&auf!==p.id)return steht(nr,p.titel,B.ergebnisText(p),werBis(g.wer,g.status==='entschieden'||g.status==='vertagt'?'':g.bis),p.id,...spaeter(p));
  const info=[!/^(eigen|termine|rueckmeldung|projekt)$/.test(p.art)&&B.NAME[p.art],p.text,p.bis&&(p.bis<heute()?'überfällig seit ':'bis ')+tag(p.bis),(r=>r&&!g&&(r.puffer?'kann '+wahr(r.puffer,'Arbeitstag','Arbeitstage')+' warten':'kein Puffer'))(raum(p))].filter(Boolean).join(' · ');
  return '<li class="aw-punkt"><span class="aw-nr">'+nr+'</span><div class="aw-punkttext"><b>'+esc(p.titel)+'</b>'+(info?'<span>'+esc(info)+'</span>':'')+(!schonDa()||p.art==='termine'&&!g?'':'<div class="aw-pillen klein">'+B.wahl(p).map(k=>knopf(B.STATUS[k],'data-b-erg="'+esc(p.id)+'" data-b-status="'+k+'" aria-pressed="'+(g?.status===k)+'"','pill')).join('')+'</div>'+
    (g?.status==='entschieden'&&p.optionen?.length?'<div class="aw-pillen klein">'+p.optionen.map(o=>knopf(esc(o.id+' '+o.text),'data-b-option="'+esc(p.id)+'" data-b-wahl="'+esc(o.id)+'" aria-pressed="'+(g.option===o.id)+'"','pill')).join('')+'</div>':'')+
    (g?'<textarea class="pb-input" rows="1" data-b-text="'+esc(p.id)+'" placeholder="Ergebnis" aria-label="Ergebnis zu '+esc(p.titel)+'">'+esc(g.text)+'</textarea>'+(['offen','vertagt','besprochen'].includes(g.status)?'<div class="aw-werbis">'+feldWer(p.id,g.wer)+feldBis(p.id,g.bis)+'</div>':'')+zu('data-b-heraus="'+esc(p.id)+'"','Punkt herausnehmen'):''))+'</div>'+(g&&schonDa()?'':'<button type="button" class="aw-weg" data-b-heraus="'+esc(p.id)+'" aria-label="'+esc(p.titel)+' herausnehmen" title="Nicht auf die Tagesordnung">×</button>')+'</li>';
}
// Gezählt wird wie im Protokoll: Sobald es Ergebnisse gibt, bekommt nur eine Nummer, was besprochen wurde; der Rest rückt zusammen.
function punkteHtml(){
  const fertig=hatErgebnis(),vorn=fertig?b.punkte.filter(p=>p.erg):b.punkte,ohne=fertig?b.punkte.filter(p=>!p.erg&&p.art!=='termine'):[],ol=(l,z)=>'<ol class="aw-punkte">'+l.map((p,i)=>punktHtml(p,z?i+1:'')).join('')+'</ol>';
  return '<section class="aw-karte"><h2>'+(schonDa()?fertig?ausMail()?'Beantwortet':'Besprochen':'Offen mit dieser Runde':'Tagesordnung<small>'+(vorn.some(p=>s(p.id).startsWith('s:'))?'wie im Büro üblich, dazu, was offen ist':'aus dem, was mit dieser Runde offen ist')+'</small>')+'</h2>'+(vorn.length?ol(vorn,true):fertig?'':'<p class="aw-leer">'+(B.gaeste(b.mit).length?'Mit dieser Runde ist nichts offen.':'Unter «Mit» wählen, mit wem Sie sprechen. Dann steht hier, was mit ihnen offen ist.')+'</p>')+
    (ohne.length?knopf(ohneAuf?'Weniger':wahr(ohne.length,'Punkt','Punkte')+' ohne Ergebnis','data-b-ohne','btn btn-quiet aw-klein')+(ohneAuf?ol(ohne,false):''):'')+'<form class="aw-person zwei" data-b-punktform><input class="pb-input" name="t" placeholder="Weiterer Punkt" maxlength="200" aria-label="Weiterer Punkt"><button class="btn">Dazu</button></form>'+
    (weitere.length?knopf((weitereAuf?'Weniger':wahr(weitere.length,'weiterer offener Punkt','weitere offene Punkte')),'data-b-weitere','btn btn-quiet aw-klein')+(weitereAuf?'<div class="aw-dazu">'+weitere.slice(0,60).map(p=>knopf('+ '+esc(B.kurz(p.titel,90)),'data-b-dazu="'+esc(p.id)+'"','pill')).join('')+'</div>':''):'')+'</section>';
}
function neuHtml(){
  if(!schonDa()||!b.neu.length&&!hatErgebnis())return '';
  const n0=b.punkte.filter(B.hat).length;
  return '<section class="aw-karte"><h2>'+(ausMail()?'Neu aus der Nachricht':'Neu aus dem Gespräch')+'</h2>'+(b.neu.length?'<ul class="aw-neu">'+b.neu.map((n,i)=>auf!==n.id?steht(n0+i+1,B.NEU[n.art]+': '+n.titel,n.text,werBis(n.wer||(n.disziplin?E.NAME[E.code(n.disziplin)]:''),n.bis),n.id):'<li class="aw-punkt"><span class="aw-nr">'+(n0+i+1)+'</span><div class="aw-punkttext"><div class="aw-pillen klein">'+Object.entries(B.NEU).map(([k,t])=>knopf(t,'data-b-art="'+n.id+'" data-b-wird="'+k+'" aria-pressed="'+(k===n.art)+'"','pill')).join('')+'</div><textarea class="pb-input" rows="1" data-b-neutitel="'+n.id+'" aria-label="Was">'+esc(n.titel+(n.text?'\n'+n.text:''))+'</textarea>'+(n.art==='festlegung'?'':'<div class="aw-werbis">'+feldWer(n.id,n.wer)+feldBis(n.id,n.bis)+'</div>')+zu('data-b-neuweg="'+n.id+'"','Herausnehmen')+'</div></li>').join('')+'</ul>':'')+'<form class="aw-person zwei" data-b-neuform><input class="pb-input" name="t" placeholder="Noch eine Aufgabe" maxlength="200" aria-label="Noch eine Aufgabe"><button class="btn">Dazu</button></form></section>';
}
/* ---------- Was nebenbei entsteht (23.12.2026): der Projektstartvermerk im Projektauftakt, das Protokoll im Kick-off ----------
   Was gesagt wurde, steht hier zum Ansehen; hinein kommt es beim Festhalten. W: der Kern des Dokuments, das dieses Gespräch füllt. */
const W=()=>V.istAuftakt(b)?V:KO.istKickoff(b)?KO:null,vermerkDa=()=>{const a=W().ART;return c.docs[a]&&c.listen[a]?.length?c.listen[a]:null},vermerkTeile=()=>{const eintraege=b.optionen.vermerk||[];return {zeilen:vermerkDa(),eintraege,ziele:W().ausGespraech(daten(),{ich:c.ichName,listen:c.listen,eintraege})}};
const vermerkListe=()=>W().vorschau({...vermerkTeile(),an:b.optionen.vermerkAn||{}});
// Sagt ein Büro einen späteren Tag zu, als im Terminplan steht, steht gleich da, was daraus folgt.
const zusagen=()=>new Map(W()!==KO?[]:(b.optionen.vermerk||[]).map(e=>[KO.kennung(e),KO.gegenPlan(e,{plaene:c.plaene,planung:PLANUNG}).map(x=>x.text)]).filter(([,t])=>t.length));
function vermerkHtml(){
  const w=schonDa()&&hatErgebnis()&&W();if(!w)return '';const l=vermerkListe(),da=vermerkDa(),zu=zusagen(),ko=w===KO;
  return '<section class="aw-karte"><h2>'+(ko?'Mit den Fachplanern vereinbart':'Für den Projektstartvermerk')+(l.length?'<small>Was angehakt ist, kommt hinein.</small>':'')+'</h2>'+(l.length?'<ul class="aw-fragen">'+l.map(x=>'<li><label class="aw-haken"><input type="checkbox" data-b-vm="'+esc(x.key)+'"'+(x.an?' checked':'')+'> <span>'+esc(x.text)+'</span></label>'+(zu.get(x.key)||[]).map(t=>'<p class="aw-folge">'+esc(t)+'</p>').join('')+(x.ohneBeleg||x.dort?'<p class="meta">'+[x.dort&&'Dort steht: '+esc(B.kurz(x.dort,220)),x.ohneBeleg&&'So steht es nicht in der Mitschrift.'].filter(Boolean).join(' · ')+'</p>':'')+'</li>').join('')+'</ul>':'')+
    '<p class="meta">'+(ko?'Runde, Festlegungen und beantwortete Fragen kommen von selbst in «Kick-off Fachplanung»'+(c.docs.eingang?', Lieferumfang und zugesagte Tage auch in die Liste «Eingang»':'')+'.'+(da?'':' Das Dokument legt das Office dabei an.'):'Das Protokoll mit Runde, Ergebnissen und offenen Punkten kommt von selbst hinein.'+(da?'':' Den Vermerk legt das Office dabei an.'))+'</p></section>';
}
// Der Auftrag für das Festhalten. Gibt es den Vermerk noch nicht, kommt dazu, was der Projektbeginn schon beantwortet hat.
function vermerkAuftrag(gewaehlt=vermerkListe()){
  const t=vermerkTeile(),frisch=!t.zeilen,leitung=team.find(m=>m.id===c.projekt.projektleiter_id)?.name||'';
  return W().auftrag({...t,...W().auswahl(gewaehlt),eintraege:frisch?[...t.eintraege,...W().ausAngaben(c.angaben)]:t.eintraege,ctx:{projekt:{number:c.projekt.number,name:c.projekt.name},leitung,heute:b.datum,termine:{M00:b.datum,M02:W()===KO?b.datum:K.terminVon('M02')},fachplaner:(c.listen.fachplanerbedarf||[]).map(z=>z.daten)}});
}
// Angehakt ist, was die Liste so sagt; was im Dokument schon genau so steht, fehlt in ihr und gilt auch.
const angehakt=(l=null)=>{const alle=l||vermerkListe(),an=new Set(alle.filter(x=>x.an).map(x=>x.key)),da=new Set(alle.map(x=>x.key));return (b.optionen.vermerk||[]).filter(e=>an.has(W().kennung(e))||!da.has(W().kennung(e))&&!e.ohne_beleg)};
// Umfang und zugesagte Tage gehen in die Liste «Eingang», wenn das Projekt sie führt; nur, was angehakt ist.
function eingangDazu(gewaehlt=null){
  if(W()!==KO||!c.docs.eingang)return [];const buero=d=>s(c.kreis().find(k=>E.code(k.disziplin)===d)?.buero);
  return KO.eingang({eintraege:angehakt(gewaehlt),zeilen:c.listen.eingang||[],termin:v=>K.terminVon(v),buero,leer:()=>K.leereZeile('eingang')});
}
function mitHtml(){
  const da=new Set(b.mit.map(p=>p.name)),l=[...team.map(t=>({name:t.name,rolle:'team',person:t.id})),...c.kreis().map(k=>({name:k.name,rolle:k.rolle,...(E.code(k.disziplin)?{disziplin:E.code(k.disziplin)}:{})}))],alle=[...l,...b.mit.filter(p=>!l.some(q=>q.name===p.name))];
  return '<section class="aw-karte"><h2>Mit</h2><div class="aw-pillen">'+alle.map(p=>knopf(esc(p.name)+(p.disziplin&&p.name!==A.DISZIPLIN[p.disziplin]?' <small>'+esc(p.disziplin)+'</small>':''),'data-b-person="'+esc(p.name)+'" aria-pressed="'+da.has(p.name)+'"','pill')).join('')+'</div><form class="aw-person zwei" data-b-personform><input class="pb-input" name="name" placeholder="Name oder Büro" maxlength="120" aria-label="Weitere Person"><button class="btn">Dazu</button></form></section>';
}
function wannHtml(){return ausMail()?'':'<section class="aw-karte"><h2>Wann und wo</h2><div class="aw-werbis"><input type="date" class="pb-input" data-b-datum value="'+esc(b.datum)+'" aria-label="Tag"><input type="time" class="pb-input" data-b-zeit value="'+esc(b.zeit)+'" step="300" aria-label="Uhrzeit"></div><input class="pb-input" data-b-ort value="'+esc(b.ort)+'" placeholder="Ort, Videokonferenz oder Telefon" maxlength="300" aria-label="Ort"></section>'}
const einladung=()=>b.optionen.einladung||B.einladung(daten());
function einladungHtml(){
  if(!kommtNoch()||hatErgebnis()||!B.gaeste(b.mit).length)return '';const t=einladung();
  return '<section class="aw-karte"><h2>Einladung'+(b.optionen.einladung?knopf('Neu schreiben','data-b-einneu','btn btn-quiet aw-klein'):'')+'</h2><input class="pb-input aw-betreff" data-b-einbetreff value="'+esc(t.betreff)+'" aria-label="Betreff"><textarea class="pb-input aw-text" data-b-eintext aria-label="Text der Einladung">'+esc(t.text)+'</textarea><div class="aw-knoepfe">'+knopf('E-Mail öffnen','data-b-einmail')+knopf('Text kopieren','data-b-einkopie')+(b.zeit?knopf('Kalendereintrag','data-b-ics'):'')+'</div></section>';
}
const zeilen=()=>new Map([...(c.listen.entscheidungsliste||[]),...(c.listen.klaerungsliste||[]),...(c.listen.fragenliste||[])].map(z=>[z.id,z])),eintrag=(karten=[])=>B.register(daten(),{team,zeilen:zeilen(),karten});
function schlussHtml(){
  if(!schonDa())return '';const r=eintrag(),leer=!b.punkte.some(B.hat)&&!b.neu.length,un=B.unfertig(b),darf=c.leitet||!B.entscheidet(r),wohin=[r.entscheidungen.length&&'Entscheidungsliste',r.klaerungen.length&&'Klärungsliste',r.fragen.length&&'Fragenliste',(r.aufgaben.length||r.erledigt.length)&&'Planner',r.termin&&'Terminplan',W()&&(W()===KO?'Kick-off Fachplanung':'Projektstartvermerk'),eingangDazu().length&&'Eingang'].filter(Boolean);
  return '<section class="aw-karte aw-schluss">'+(!mitNachricht()?'':'<label class="aw-datum">Einwände bitte bis <input type="date" class="pb-input" data-b-einwaende value="'+esc(b.optionen.einwaende)+'" min="'+b.datum+'"></label>')+(darf?knopf('Festhalten','data-b-festhalten'+(leer||un.length||b.verteilt==='laeuft'?' disabled':''),'btn btn-primary'):knopf(b.optionen.vorgelegt?'Liegt '+c.beiWem()+' vor':c.beiWem().replace('d','D')+' vorlegen','data-b-vorlegen'+(b.optionen.vorgelegt||un.length?' disabled':''),'btn btn-primary'))+'<p class="meta">'+(leer?'Noch kein Ergebnis eingetragen.':un.length?'Was ist bei «'+esc(un[0].titel)+'» entschieden? Eine Variante wählen oder einen Satz schreiben.':!darf?'Es ist etwas entschieden. Das hält '+c.werDarf()+' fest.':(wohin.length?'Schreibt in '+A.aufzaehlen(wohin)+(b.optionen.liegtVor?'.':' und legt'):b.optionen.liegtVor?ausMail()?'Hält die Nachricht fest.':'Hält das Gespräch fest.':'Legt')+(b.optionen.liegtVor?'':' das Protokoll in den Desktop.')+(mitNachricht()?' Die '+(ausMail()?'Antwort':'Nachricht')+' schicken Sie danach selbst.':''))+'</p></section>';
}

// ---------- Speichern ----------
const zuSpeichern=(z=b)=>({titel:s(z.titel).trim().slice(0,200)||'Gespräch',datum:z.datum,zeit:z.zeit||null,ort:s(z.ort).slice(0,300),mit:z.mit,punkte:z.punkte.map(({gewicht,...p})=>p),neu:z.neu,notizen:s(z.notizen).slice(0,79000),optionen:z.optionen});
function geaendert({neu=true}={}){dirty=true;b.optionen.beruehrt=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700);if(neu)male()}
// Nach einem Textfeld erst einen Moment später neu malen: Wer gleich auf einen Knopf tippt, trifft ihn noch.
function nachher(){geaendert({neu:false});clearTimeout(spaet);spaet=setTimeout(male,350)}
/* Dasselbe Gespräch ist oft an zwei Stellen offen: am Schreibtisch vorbereitet, am Telefon diktiert. Gespeichert wird nur auf dem Stand, den
   diese Seite kennt. Ist er überholt, gilt der neue; was hier inzwischen getippt wurde, kommt dazu. */
async function speichern(){
  clearTimeout(uhr);if(speichert)await speichert;if(!dirty||!b||b.status==='festgehalten')return true;dirty=false;const z=b,w=zuSpeichern();
  speichert=(async()=>{
    const r=await sb.from('office_besprechungen').update(w).eq('id',z.id).eq('updated_at',z.fassung).select('updated_at');if(r.error){dirty=true;melde('Nicht gespeichert: '+r.error.message,{schlecht:true});return false}if(!r.data?.length)return abgleichen(z);
    z.fassung=s(r.data[0].updated_at);z.zuletzt=w.notizen.trim();const i=liste.findIndex(x=>x.id===z.id);if(i>=0)liste[i]={...liste[i],...w};return true})();const g=await speichert;speichert=null;return g;
}
// Die Mitschrift von dort mit dem, was hier neu dazukam; '' heißt: nichts Neues.
function neuesIn(z,dort){const hier=s(z.notizen).trim(),dazu=hier.startsWith(z.zuletzt)?hier.slice(z.zuletzt.length).trim():hier;return dazu&&!s(dort).includes(dazu)?[s(dort).trim(),dazu].filter(Boolean).join('\n'):''}
async function abgleichen(z){
  const {data:r,error}=await sb.from('office_besprechungen').select('*').eq('id',z.id).maybeSingle();if(b!==z)return false;if(error||!r){dirty=!!error;melde(error?'Nicht gespeichert: '+error.message:'Dieses Gespräch hat jemand verworfen.',{schlecht:true,bleibt:true});return false}
  const neu=r.status!=='festgehalten'?neuesIn(z,r.notizen):'';if(neu){r.notizen=neu;dirty=true}
  const nochNicht=dirty;document.activeElement?.blur?.();setze(r);if(b.status==='festgehalten'){dirty=false;beleg()}else{rechne();male();if(nochNicht){clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700)}}melde('Das Gespräch wurde an anderer Stelle geändert. Hier steht jetzt der neue Stand.',{bleibt:true});return false;
}
// Zurück auf der Seite: Hat jemand das Gespräch inzwischen geändert, steht der neue Stand da, bevor man weiterarbeitet.
async function frisch(){
  const z=b;if(!z||dirty||aufnahme||z.verteilt==='laeuft'||z.status==='festgehalten')return;const {data:r}=await sb.from('office_besprechungen').select('updated_at').eq('id',z.id).maybeSingle();
  if(b===z&&!dirty&&r&&s(r.updated_at)!==z.fassung)await oeffne(z.id);
}

// ---------- Diktieren und verteilen ----------
/* Lesen, Schreiben und Verteilen dauern einen Moment und gehören zu ihrem Gespräch, nicht zur Ansicht: Wer weitergeht, findet das Ergebnis
   danach darin. offen(z): Ist es (noch) das offene Gespräch? Nach einem Abgleich ist b ein neues Objekt desselben Gesprächs. */
const offen=z=>!!b&&b.id===z.id,dieses=z=>offen(z)?b:z;
const laeufe=D.unterwegs(async z=>{
  if(b===z){dirty=true;return speichern()}
  const w=zuSpeichern(z),r=await sb.from('office_besprechungen').update(w).eq('id',z.id).eq('updated_at',z.fassung).select('updated_at');if(r.error)throw Error(r.error.message);
  if(r.data?.length){z.fassung=s(r.data[0].updated_at);z.zuletzt=w.notizen.trim();const i=liste.findIndex(x=>x.id===z.id);if(i>=0)liste[i]={...liste[i],...w};if(c.nurUebersicht())c.uebersicht();return true}
  // Inzwischen an anderer Stelle geändert: Dazu kommt nur, was hier neu gesagt oder gelesen ist.
  const n=muss(await sb.from('office_besprechungen').select('notizen,status,optionen').eq('id',z.id).maybeSingle()),neu=n&&n.status!=='festgehalten'?neuesIn(z,n.notizen):'';
  if(neu)muss(await sb.from('office_besprechungen').update({notizen:neu.slice(0,79000),...(z.optionen.vorlage&&!n.optionen?.vorlage?{optionen:{...n.optionen,vorlage:z.optionen.vorlage}}:{})}).eq('id',z.id).select('id'));return true;
});
// Aufgenommen wird nur, was jemand danach selbst erzählt, nie das Gespräch. Kommt ein Diktat nicht an, bleibt es hier, bis es geschrieben ist
// oder jemand darauf verzichtet: Niemand erzählt zweimal. Gespeichert wird die Aufnahme nirgends.
const diktate=new Map();
const diktatWeg=(id,x)=>{const l=(diktate.get(id)||[]).filter(q=>q!==x);if(l.length)diktate.set(id,l);else diktate.delete(id)};
async function diktat(){
  if(aufnahme){aufnahme.stop();return}
  let strom;try{strom=await navigator.mediaDevices.getUserMedia({audio:true})}catch{melde('Das Mikrofon ist nicht freigegeben. Tippen geht auch.',{schlecht:true});return}
  if(!b){strom.getTracks().forEach(t=>t.stop());return}
  const typ=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'',r=new MediaRecorder(strom,typ?{mimeType:typ,audioBitsPerSecond:32000}:{}),l=[],z=b;aufnahme=r;seit=Date.now();const tick=setInterval(()=>{const u=$('[data-b-uhr]');if(u)u.textContent=dauer();if(Date.now()-seit>20*6e4&&r.state==='recording')r.stop()},1000);r.ondataavailable=e=>{if(e.data.size)l.push(e.data)};
  // Wer diktiert, hat etwas getan: Der Entwurf bleibt, auch wenn man gleich weitergeht.
  geaendert({neu:false});
  void laeufe.tun(z,()=>offen(z),async()=>{
    await new Promise(ok=>{r.onstop=ok;r.start(1000);male()});clearInterval(tick);strom.getTracks().forEach(t=>t.stop());aufnahme=null;if(offen(z))male();
    const blob=new Blob(l,{type:r.mimeType||'audio/webm'});if(blob.size>=800){diktate.set(z.id,[...(diktate.get(z.id)||[]),blob]);await schreibe(z)}
  }).finally(()=>{if(offen(z))male()});
}
async function geschrieben(blob){
  const cfg=window.MINDS_SUPABASE_CONFIG||{};let a=null;
  // Reißt die Verbindung ab, geht es gleich noch einmal hinaus.
  for(const p of [800,2500,0]){
    const {data:{session}}=await sb.auth.getSession(),f=new FormData();f.append('file',blob,'diktat.'+(/mp4/.test(blob.type)?'m4a':'webm'));
    a=await fetch(cfg.url+'/functions/v1/isabella-transcribe',{method:'POST',headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+session?.access_token},body:f}).catch(()=>null);
    if(a&&a.status<500||!p)break;await N.pause(p);
  }
  if(!a?.ok)throw Error('Das Diktat kam nicht an. Es ist noch da: bitte noch einmal schicken.');return s((await a.json().catch(()=>({}))).text).trim();
}
async function schreibe(z){
  if(offen(z))melde('Wird geschrieben …',{bleibt:true});let da=false;
  try{
    for(const blob of diktate.get(z.id)||[]){
      const t=await geschrieben(blob);diktatWeg(z.id,blob);if(!t)throw Error('In der Aufnahme war nichts zu hören. Bitte noch einmal oder tippen.');
      const q=dieses(z);q.notizen=[s(q.notizen).trim(),t].filter(Boolean).join('\n');da=true;
    }
    if(offen(z)&&da){geaendert();melde('');void verteilen()}
  }catch(x){if(offen(z)&&da)geaendert();melde((offen(z)?'':'«'+z.titel+'»: ')+x.message,{schlecht:true,bleibt:true})}
}
// Ein Protokoll von anderen, eine E-Mail: Der Text wird hier gelesen, die Datei kommt in den Desktop. Tag und Runde nennt das Schriftstück selbst.
const wegDamit=v=>{if(v&&!v.eingang&&v.datei_id)void D.entfernen(sb,v).catch(()=>{})};
async function nimm(dateien,liegt=null){
  const f=[...dateien].find(x=>x.size>0),z=b;if(!f||!z||z.status==='festgehalten')return;if(f.size>49e6)return melde('«'+f.name+'» ist größer als 49 MB.',{schlecht:true});if(!await c.insTeam())return;
  melde('«'+f.name+'» wird gelesen …',{bleibt:true});z.optionen.beruehrt=true;
  const da=await laeufe.tun(z,()=>offen(z),async()=>{
    let t='';try{t=(await D.text(f)).trim()}catch(x){console.info('Schriftstück',x);return melde('«'+f.name+'» ließ sich nicht lesen. PDF, Word und E-Mail gehen.',{schlecht:true,bleibt:true})}
    if(t.replace(/\s/g,'').length<20)return melde('In «'+f.name+'» steht kein lesbarer Text; es ist wohl ein Scan. Bitte das Wichtigste diktieren.',{schlecht:true,bleibt:true});
    const v=liegt||await D.ablegen({sb,ich:c.ich,projekt:PROJEKT,ordnerId:await ordnerProtokolle(),blob:f,name:f.name,meta:{besprechung:z.id}}).then(d=>({datei_id:d.id,pfad:d.pfad}));if(z.weg){wegDamit(v);return}
    const q=dieses(z),alt=q.optionen.vorlage;wegDamit(alt);const x=B.schriftstueck(f.name,t,{heute:heute(),kreis:c.kreis()});q.optionen={...q.optionen,vorlage:{name:f.name,...v},liegtVor:x.protokoll};
    if(x.datum&&!q.vorgang&&!q.optionen.eigenerTag){q.datum=x.datum;q.optionen.eigenerTag=true}if(x.protokoll&&!q.optionen.eigenerTitel){q.titel=x.titel;q.optionen.eigenerTitel=true}q.mit=[...q.mit,...x.mit.filter(k=>!q.mit.some(p=>p.name===k.name)).map(k=>({name:k.name,rolle:k.rolle,...(E.code(k.disziplin)?{disziplin:E.code(k.disziplin)}:{})}))];
    q.notizen=[alt?'':s(q.notizen).trim(),t].filter(Boolean).join('\n\n').slice(0,60000);if(offen(z)){document.activeElement?.blur?.();rechne();geaendert();melde('')}return true;
  });
  if(da&&offen(z))void verteilen();
}
function lesen(){const i=document.createElement('input');i.type='file';i.accept='.pdf,.docx,.msg,.eml,.txt';i.onchange=()=>void nimm(i.files).catch(x=>melde(x?.message||String(x),{schlecht:true}));i.click()}
const KI_FEHLER={ai_provider_unavailable:'Die KI ist gerade nicht erreichbar.',ai_timeout_or_network:'Die KI hat zu lange gebraucht.',ai_not_configured:'Die KI ist nicht eingerichtet.',already_recorded:'Dieses Gespräch ist schon festgehalten.'};
async function verteilen(){
  const z=b;if(z.verteilt==='laeuft'||s(z.notizen).trim().length<5)return;
  // Die Funktion liest Runde und Punkte aus der Datenbank: Sie muss kennen, was hier steht.
  dirty=true;z.verteilt='laeuft';male();if(!await speichern()){z.verteilt=false;return male()}
  // Auch was nicht auf der Tagesordnung stand, kann beantwortet sein: Dann schließt es den offenen Punkt, statt daneben zu stehen.
  const auch=weitere.filter(p=>!/^(fehlt|termine|rueckmeldung)$/.test(p.art)).slice(0,150);
  await laeufe.tun(z,()=>offen(z),async()=>{
    try{
      const r=await sb.functions.invoke('office-besprechung-ai',{body:{action:'verteilen',besprechung_id:z.id,notizen:z.notizen,weitere:auch.map(({id,art,titel,text,disziplin,bis,optionen})=>({id,art,titel,text,disziplin,bis,optionen}))}});if(r.error||!r.data?.result){let k='';try{k=(await r.error?.context?.json?.())?.error||r.data?.error||''}catch{}throw Error((KI_FEHLER[k]||(r.error?.name==='FunctionsFetchError'?'Keine Verbindung, bitte noch einmal versuchen.':'Das Verteilen hat nicht geklappt.'))+' Die Ergebnisse lassen sich auch von Hand eintragen.')}
      const q=dieses(z);if(q.status==='festgehalten')return;q.lauf=neueId();
      const dran=new Set((r.data.result.punkte||[]).map(x=>x.id)),neuDa=auch.filter(p=>dran.has(p.id)&&!q.punkte.some(x=>x.id===p.id));if(neuDa.length){q.punkte=[...q.punkte,...neuDa];q.optionen={...q.optionen,dazu:[...new Set([...(q.optionen.dazu||[]),...neuDa.map(p=>p.id)])]};if(offen(z))weitere=weitere.filter(p=>!dran.has(p.id))}
      const u=B.uebernehme(q,r.data.result);q.punkte=u.punkte;q.neu=u.neu;q.optionen={...q.optionen,unklar:u.unklar,zusammenfassung:u.zusammenfassung,...(r.data.result.vermerk?{vermerk:r.data.result.vermerk}:{})};z.verteilt=q.verteilt=true;
      if(offen(z)){auf='';document.activeElement?.blur?.();geaendert();melde(wahr(q.punkte.filter(p=>p.erg).length,'Punkt','Punkte')+' mit Ergebnis'+(q.neu.length?', '+q.neu.length+' neu':'')+'. Bitte durchsehen.',{bleibt:true})}
    }catch(x){z.verteilt=dieses(z).verteilt=false;if(offen(z)){male();melde(x.message,{schlecht:true,bleibt:true})}else melde('«'+z.titel+'»: '+x.message,{schlecht:true,bleibt:true})}
  });
  if(!offen(z)&&z.verteilt===true&&c.nurUebersicht())melde('«'+z.titel+'» ist ausgewertet. Bitte durchsehen und festhalten.',{bleibt:true});
}

// ---------- Festhalten ----------
const ordnerProtokolle=async()=>D.ordner(sb,PROJEKT,[await D.hatOrdner(sb,PROJEKT,'05 Termine und Protokolle')?'05 Termine und Protokolle':'Protokolle']);
async function festhalten(kn){
  // Das Protokoll kommt in den Desktop des Projekts.
  if(!await c.insTeam())return;
  if(!await speichern())return;kn.disabled=true;kn.textContent='Wird festgehalten …';await c.hinaus(()=>festhaltenJetzt());
}
async function festhaltenJetzt(){
  let datei=null,gerufen=false;
  // Ob es festgehalten ist, sagt die Datenbank, nicht die Verbindung.
  const z=b,m=mitNachricht(),steht=async()=>(await sb.from('office_besprechungen').select('status').eq('id',z.id).maybeSingle()).data?.status==='festgehalten',fertig=async()=>{await c.laden();neuHier='';await oeffne(z.id);melde(m?'Festgehalten. Jetzt die '+(ausMail()?'Antwort':'Nachricht')+' schicken.':'Festgehalten.',{bleibt:m})};
  try{
    const code=b.vorgang?await c.karteZu(b.vorgang):'',karten=code?muss(await sb.from('isabella_tasks').select('id,checklist').eq('project_id',PROJEKT).is('archived_at',null).eq('metadata->office_planner->>task_code',code).limit(2))||[]:[],r=eintrag(karten),d=daten();
    const liegt=!!b.optionen.vorlage&&!!b.optionen.liegtVor,name=('Protokoll '+b.datum+' '+b.titel).replace(/[/\\:]+/g,' ').slice(0,110)+'.pdf';
    // Was angehakt ist, steht auch im Protokoll und in der Nachricht: Das Kick-off gilt, wie es dort steht.
    const gesehen=W()?vermerkListe():null,vereinbart=W()===KO?angehakt(gesehen):[],dp=vereinbart.length?KO.insProtokoll(d,vereinbart):d;
    if(mitNachricht())b.optionen.nachricht=B.nachricht(vereinbart.length?KO.fuerNachricht(d,vereinbart,{plaene:c.plaene}):d);else delete b.optionen.nachricht;
    if(!liegt)datei=await D.erzeugtes({sb,ich:c.ich,projekt:PROJEKT,ordnerId:await ordnerProtokolle(),blob:new Blob([B.protokollBlatt(dp,PB)],{type:'application/pdf'}),name,meta:{besprechung:b.id,protokoll:true}});
    // Die Mitschrift verschwindet, also auch, was wörtlich aus ihr stammt.
    const ohne=({beleg,ohneBeleg,vonIhnen,hand,...x})=>x,vermerk=gesehen&&vermerkAuftrag(gesehen),w=zuSpeichern(),{unklar,vermerk:_v,vermerkAn:_a,...opt}=w.optionen;Object.assign(w,{punkte:zuSpeichern({...b,punkte:dp.punkte}).punkte.map(p=>p.erg?{...p,erg:ohne(p.erg)}:p),neu:w.neu.map(ohne),optionen:opt});
    muss(await sb.from('office_besprechungen').update(w).eq('id',b.id).select('id'));dirty=false;const p={...r,protokoll:liegt?b.optionen.vorlage.datei_id||null:datei.id,...(vermerk?{vermerk}:{}),...(gesehen&&eingangDazu(gesehen).length?{eingang:eingangDazu(gesehen)}:{})},rufe=()=>N.akt(()=>sb.rpc('office_besprechung_festhalten',{p_besprechung:z.id,p}),steht);gerufen=true;let antwort=await rufe();
    // Am Vermerk hat inzwischen jemand geschrieben: einmal neu rechnen. Ersetzt wird nur, was hier auch zu sehen war.
    if(antwort?.error?.code==='40001'&&vermerk){await c.laden();const war=new Map(gesehen.map(x=>[x.key,x.dort]));p.vermerk=vermerkAuftrag(vermerkListe().map(x=>x.dort&&x.dort!==war.get(x.key)?{...x,an:false}:x));if(!p.vermerk)delete p.vermerk;antwort=await rufe()}
    muss(antwort);if(z.optionen.vorgelegt)await frageZu(z.id);
    await fertig();
  }catch(x){
    console.error('Festhalten',x);if(await steht().catch(()=>false))return fertig().catch(()=>melde('Festgehalten. Bitte die Seite neu laden.',{bleibt:true}));
    if(gerufen&&N.riss({error:x}))return melde('Keine Verbindung. Ob das Gespräch schon festgehalten ist, zeigt die Seite, sobald sie wieder lädt. Bitte erst neu laden, dann weiter.',{schlecht:true,bleibt:true});
    if(datei)await D.entfernen(sb,{datei_id:datei.id,pfad:datei.pfad}).catch(()=>{});melde('Nicht festgehalten: '+(x?.message||x),{schlecht:true,bleibt:true});await c.laden().catch(()=>{});const k=$('[data-b-festhalten]');if(k){k.disabled=false;k.textContent='Festhalten'}}
}
async function frageZu(id){const r=await sb.from('office_projekt_fragen').update({status:'erledigt',antwort_quelle:'system'}).eq('project_id',PROJEKT).eq('schluessel','besprechung:'+id).eq('status','offen').select('id');if(r.error)console.warn('Frage',r.error)}
async function vorlegen(){
  b.optionen.vorgelegt=true;geaendert();if(!await speichern())return;const r=await sb.from('office_projekt_fragen').upsert({project_id:PROJEKT,schluessel:'besprechung:'+b.id,art:'frage',titel:'Gespräch «'+b.titel.slice(0,120)+'» ist aufgeschrieben',text:'Darin ist etwas entschieden.'+(c.ichName?' Aufgeschrieben von '+c.ichName+'.':''),warum:'Entscheidungen hält '+c.werDarf()+' fest.',gewicht:88,status:'offen',antwort_quelle:null,bezug:{besprechung:b.id,antworten:[['gespraech','Ansehen und festhalten']]}},{onConflict:'project_id,schluessel'}).select('id');if(r.error)console.warn('Frage',r.error);melde('Liegt '+c.beiWem()+' vor, unter «Braucht Sie».');
}
function beleg(){
  const {zeilen:l}=B.kapitel(b),n=b.nachweis||{},t=b.optionen.nachricht||{},je=(k,e,m)=>{const x=n[k];return x&&(x.alt||x.neu)?e+': '+[x.alt&&wahr(x.alt,'Zeile','Zeilen')+' fortgeschrieben',x.neu&&x.neu+' neu'].filter(Boolean).join(', '):''},reg=[je('entscheidungen','Entscheidungsliste'),je('klaerungen','Klärungsliste'),je('fragen','Fragenliste'),je('eingang','Eingang'),(l=>l.length&&'Planner: '+l.join(', '))([n.aufgaben&&wahr(n.aufgaben,'neue Aufgabe','neue Aufgaben'),n.erledigt&&n.erledigt+' erledigt',n.punkte&&wahr(n.punkte,'Prüfpunkt','Prüfpunkte')+' belegt'].filter(Boolean)),n.termin==='abgeschlossen'&&'Terminplan: hat stattgefunden'].filter(Boolean);
  root.innerHTML='<div class="pb-wrap aw-wrap"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div>'+kicker()+'<h1>'+esc(b.titel)+'</h1><p class="aw-unter">'+esc([tag(b.datum)+(b.zeit?', '+b.zeit+' Uhr':''),b.ort,b.mit.map(p=>p.name).join(', ')].filter(Boolean).join(' · '))+'</p></div><div class="aw-knoepfe">'+(c.leitet?knopf('Herausnehmen','data-b-herausnehmen','btn btn-quiet'):'')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p><div class="aw-spalten"><div class="aw-links"><section class="aw-karte"><h2>'+(ausMail()?'Festgehalten':b.optionen.nachricht?'Protokoll':'Besprochen')+'</h2>'+(b.optionen.zusammenfassung?'<p class="aw-mail">'+esc(b.optionen.zusammenfassung)+'</p>':'')+'<ol class="aw-punkte">'+l.map(z=>'<li class="aw-punkt fest"><span class="aw-nr">'+z.nr+'</span><div class="aw-punkttext"><b>'+esc(z.thema)+'</b>'+(z.ergebnis?'<span class="dunkel">'+esc(z.ergebnis)+'</span>':'')+(z.wer||z.bis?'<span>'+esc([z.wer,z.bis&&'bis '+tag(z.bis)].filter(Boolean).join(' · '))+'</span>':'')+'</div></li>').join('')+'</ol></section></div><div class="aw-rechts"><section class="aw-karte aw-schluss"><h2>'+(ausMail()?'Antworten':b.optionen.nachricht?'Verschicken':'Protokoll')+'</h2><div class="aw-knoepfe">'+(b.optionen.nachricht?knopf('E-Mail öffnen','data-b-mail','btn btn-primary')+knopf('Text kopieren','data-b-kopie'):'')+(n.protokoll?knopf(b.optionen.nachricht?'Protokoll laden (PDF)':'«'+esc(b.optionen.vorlage?.name||'Protokoll')+'» laden','data-b-pdf')+'<span data-b-teilen></span>':'')+'</div>'+(b.optionen.nachricht?'<p class="aw-mail"><b>'+esc(t.betreff)+'</b></p><p class="aw-mail">'+esc(t.text)+'</p>':'')+'</section>'+(reg.length||n.vermerk?'<section class="aw-karte"><h2>Eingetragen</h2><ul class="aw-reg">'+reg.map(x=>'<li>'+esc(x)+'</li>').join('')+(n.vermerk?'<li>'+(n.vermerk.art==='kickoff'?'Kick-off Fachplanung':'Projektstartvermerk')+': '+(n.vermerk.angelegt?'angelegt und ausgefüllt':'fortgeschrieben')+' '+knopf('Ansehen','data-b-vermerkauf','aw-link')+'</li>':'')+'</ul></section>':'')+'</div></div></div>';
  void teilbar();
}
// Wo das Gerät Dateien weitergeben kann (Telefon, Mac), geht das Protokoll mit einem Griff in die Nachricht. Geladen wird es vorher: Teilen
// muss der Browser direkt beim Tippen dürfen.
async function teilbar(){
  const z=b,id=b.nachweis?.protokoll;if(!id||!b.optionen.nachricht||!navigator.canShare)return;
  try{const f=await D.laden(sb,id),d=new File([f.blob],f.name,{type:'application/pdf'});if(b!==z||!navigator.canShare({files:[d]}))return;pdf=d;const e=$('[data-b-teilen]');if(e)e.outerHTML=knopf('Mit Protokoll teilen','data-b-weiter')}catch(x){console.warn('Protokoll',x)}
}
async function verwerfen(){if(!await frage('Dieses Gespräch verwerfen?','<p>'+(b.vorgang?'Der Termin bleibt im Terminplan und lässt sich neu vorbereiten.':'Notizen und Punkte gehen verloren; in den Listen ändert sich nichts.')+'</p>','Verwerfen'))return;const z=b;clearTimeout(uhr);dirty=false;muss(await sb.from('office_besprechungen').delete().eq('id',z.id).select('id'));z.weg=true;diktate.delete(z.id);if(z.optionen.vorgelegt)await frageZu(z.id);wegDamit(z.optionen.vorlage);await c.laden();c.uebersicht();melde('Verworfen.')}
async function herausnehmen(){if(!await frage('Dieses Gespräch herausnehmen?','<p>Nur, wenn es falsch ist. Was in Listen, Planner und Terminplan steht, bleibt und muss dort berichtigt werden; das Protokoll bleibt im Desktop.</p>','Herausnehmen'))return;const r=muss(await sb.from('office_besprechungen').delete().eq('id',b.id).select('id'));if(!r?.length){melde('Das kann nur die Projektleitung.',{schlecht:true});return}await c.laden();c.uebersicht();melde('Herausgenommen.')}

// ---------- Bedienung ----------
const punkt=id=>b.punkte.find(p=>p.id===id),neues=id=>b.neu.find(n=>n.id===id),hoch=t=>{t.style.height='auto';t.style.height=Math.min(600,t.scrollHeight+2)+'px'},kopiere=async t=>{await navigator.clipboard.writeText(s(t?.betreff)+'\n\n'+s(t?.text));melde('Kopiert.')};
root.addEventListener('click',async ev=>{
  const k=ev.target.closest('button');if(!k)return;const d=k.dataset;
  try{
    if(d.bOeffnen){await speichern();await oeffne(d.bOeffnen)}
    else if(d.bPlan){k.disabled=true;await ausPlan(d.bPlan)}
    else if('bNeugespraech' in d){k.disabled=true;await anlegen()}
    else if('bAlle' in d){alleDa=!alleDa;c.uebersicht()}
    else if(!b)return;
    else if('bVerwerfen' in d)await verwerfen();
    else if('bHerausnehmen' in d)await herausnehmen();
    else if('bDiktat' in d)await diktat();
    else if('bNochmal' in d){const z=b;k.disabled=true;await laeufe.tun(z,()=>offen(z),()=>schreibe(z));if(offen(z))male()}
    else if('bOhnediktat' in d){diktate.delete(b.id);male()}
    else if('bVerteilen' in d)await verteilen();
    else if('bLesen' in d)lesen();
    else if('bLiegt' in d){b.optionen.liegtVor=d.bLiegt==='1';geaendert()}
    else if('bWeitere' in d){weitereAuf=!weitereAuf;male()}
    else if('bOhne' in d){ohneAuf=!ohneAuf;male()}
    else if('bAuf' in d){auf=d.bAuf;male()}
    else if(d.bFolge){const p=punkt(d.bFolge),f=p&&folge(p)?.protokoll;if(f){p.erg={...p.erg,text:[s(p.erg.text).trim().replace(/([^.!?])$/,'$1.'),f].filter(Boolean).join(' '),hand:true};delete p.erg.vonIhnen;geaendert()}}
    else if(d.bDazu){b.optionen.dazu=[...new Set([...(b.optionen.dazu||[]),d.bDazu])];b.optionen.weg=(b.optionen.weg||[]).filter(x=>x!==d.bDazu);rechne();geaendert()}
    else if(d.bHeraus){const p=punkt(d.bHeraus);if(p){if(p.art!=='eigen')b.optionen.weg=[...new Set([...(b.optionen.weg||[]),p.id])];b.optionen.dazu=(b.optionen.dazu||[]).filter(x=>x!==p.id);b.punkte=b.punkte.filter(x=>x!==p);rechne();geaendert()}}
    else if(d.bErg){const p=punkt(d.bErg);if(p){p.erg=p.erg?.status===d.bStatus?undefined:{text:'',wer:'',bis:'',option:'',...p.erg,status:d.bStatus,hand:true};if(p.erg)auf=p.id;else{delete p.erg;auf=''}geaendert()}}
    else if(d.bOption){const p=punkt(d.bOption);if(p?.erg){p.erg={...p.erg,option:p.erg.option===d.bWahl?'':d.bWahl,hand:true};geaendert()}}
    else if(d.bWird){const n=neues(d.bArt);if(n){n.art=d.bWird;n.hand=true;geaendert()}}
    else if(d.bNeuweg){b.neu=b.neu.filter(n=>n.id!==d.bNeuweg);geaendert()}
    else if(d.bStimmt){const p=punkt(d.bStimmt),n=neues(d.bStimmt);if(p)p.erg={...p.erg,hand:true};if(n)n.hand=true;geaendert()}
    else if(d.bFalsch){const p=punkt(d.bFalsch);if(p)delete p.erg;b.neu=b.neu.filter(n=>n.id!==d.bFalsch);geaendert()}
    else if(d.bUnklar){b.optionen.unklar=(b.optionen.unklar||[]).filter((_,i)=>i!==+d.bUnklar);geaendert()}
    else if(d.bPerson){const p=b.mit.find(x=>x.name===d.bPerson);if(p)b.mit=b.mit.filter(x=>x!==p);else{const t=team.find(x=>x.name===d.bPerson),q=c.kreis().find(x=>x.name===d.bPerson);b.mit=[...b.mit,t?{name:t.name,rolle:'team',person:t.id}:{name:d.bPerson,rolle:q?.rolle||'sonstige',...(E.code(q?.disziplin)?{disziplin:E.code(q.disziplin)}:{})}]}rechne();geaendert()}
    else if('bEinneu' in d){delete b.optionen.einladung;geaendert()}
    else if('bEinmail' in d){geaendert({neu:false});await c.post(einladung())}
    else if('bEinkopie' in d){geaendert({neu:false});await kopiere(einladung())}
    else if('bIcs' in d){const von=new Date(b.datum+'T'+b.zeit+':00');D.herunter(new Blob([B.kalender(daten(),{von,bis:new Date(+von+36e5),id:b.id})],{type:'text/calendar'}),D.sicher(b.datum+' '+b.titel)+'.ics')}
    else if('bVorlegen' in d)await vorlegen();
    else if('bFesthalten' in d)await festhalten(k);
    else if('bMail' in d)await c.post(b.optionen.nachricht||{});
    else if('bKopie' in d)await kopiere(b.optionen.nachricht);
    else if('bWeiter' in d){try{await navigator.share({files:[pdf],title:s(b.optionen.nachricht?.betreff),text:s(b.optionen.nachricht?.text)})}catch(x){if(x?.name!=='AbortError')throw x}}
    else if('bVermerkauf' in d)c.oeffneListe(b.nachweis?.vermerk?.art==='kickoff'?'kickoff':'projektstartvermerk');
    else if('bPdf' in d){if(!await c.insTeam())return;const f=await D.laden(sb,b.nachweis.protokoll);D.herunter(f.blob,f.name)}
  }catch(x){console.error(x);k.disabled=false;melde(x?.message||'Das hat nicht geklappt.',{schlecht:true})}
});
root.addEventListener('input',ev=>{const t=ev.target,d=t.dataset;if(!b||b.status==='festgehalten')return;
  if('bNotizen' in d){b.notizen=t.value;hoch(t);geaendert({neu:false});const k=$('[data-b-verteilen]'),leer=t.value.trim().length<5;if(k){k.disabled=leer||b.verteilt==='laeuft';if(!leer){k.hidden=false;if(!hatErgebnis())k.classList.add('btn-primary');$('[data-b-diktat]')?.classList.remove('btn-primary')}}}
  else if('bTitel' in d){b.titel=t.value;b.optionen.eigenerTitel=true;geaendert({neu:false})}
  else if(d.bText){const p=punkt(d.bText);if(p?.erg){p.erg={...p.erg,text:t.value,hand:true};delete p.erg.vonIhnen;hoch(t);geaendert({neu:false})}}
  else if(d.bNeutitel){const n=neues(d.bNeutitel),[a,...r]=t.value.split('\n');if(n){n.titel=a;n.text=r.join('\n');n.hand=true;delete n.vonIhnen;hoch(t);geaendert({neu:false})}}
  else if('bOrt' in d){b.ort=t.value;geaendert({neu:false})}
  else if('bEintext' in d||'bEinbetreff' in d){b.optionen.einladung={betreff:$('[data-b-einbetreff]').value,text:$('[data-b-eintext]').value};geaendert({neu:false})}
});
root.addEventListener('change',ev=>{const t=ev.target,d=t.dataset;if(!b||b.status==='festgehalten')return;
  if('bDatum' in d&&t.value){b.datum=t.value;b.optionen.eigenerTag=true;rechne();geaendert()}
  else if('bZeit' in d){b.zeit=t.value;nachher()}
  else if('bTitel' in d){b.titel=t.value.trim();if(!b.titel){delete b.optionen.eigenerTitel;rechne()}geaendert()}
  else if('bEinwaende' in d){b.optionen.einwaende=t.value;nachher()}
  else if(d.bVm){b.optionen.vermerkAn={...b.optionen.vermerkAn,[d.bVm]:t.checked};geaendert({neu:false})}
  else if(d.bWer){const p=punkt(d.bWer),n=neues(d.bWer);if(p?.erg){p.erg={...p.erg,wer:t.value.trim(),hand:true};delete p.erg.vonIhnen}if(n){n.wer=t.value.trim();n.hand=true;delete n.vonIhnen}nachher()}
  else if(d.bBis){const p=punkt(d.bBis),n=neues(d.bBis);if(p?.erg)p.erg={...p.erg,bis:t.value,hand:true};if(n){n.bis=t.value;n.hand=true}nachher()}
  else if('bOrt' in d||d.bText||d.bNeutitel)nachher();
});
root.addEventListener('submit',ev=>{if(!b)return;const f=ev.target,t=s(f.t?.value||f.name?.value).trim();
  if(f.matches('[data-b-punktform]')){ev.preventDefault();if(!t)return;f.t.value='';f.t.blur();b.punkte.push({id:'n:'+neueId(),art:'eigen',titel:t,text:''});rechne();geaendert()}
  else if(f.matches('[data-b-neuform]')){ev.preventDefault();if(!t)return;f.t.value='';f.t.blur();const n={id:neueId(),art:'aufgabe',titel:t,text:'',wer:'',bis:'',hand:true};b.neu.push(n);auf=n.id;geaendert()}
  else if(f.matches('[data-b-personform]')){ev.preventDefault();const n=s(f.elements.name.value).trim();if(!n)return;f.elements.name.value='';f.elements.name.blur();if(!b.mit.some(p=>p.name===n))b.mit=[...b.mit,B.alsGast(n)];rechne();geaendert()}
});
return {laden,ziel,neuOeffnen:()=>b&&oeffne(b.id),naechste,listeHtml,speichern,pending:()=>dirty,arbeitet:laeufe.arbeitet,diktatOffen:()=>diktate.size>0,zuEnde:laeufe.zuEnde,offen:()=>!!b,entwurfOffen:()=>!!b&&b.status!=='festgehalten'&&schonDa(),nimm,zuEingang,ausEingang,frisch,schliesse:async()=>{await speichern();await leerWeg();b=null;aufnahme?.stop()},vergiss:()=>{b=null}};
};
})();
