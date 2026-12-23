/* TBA Office · Austausch: was ankommt (22.12.2026, Claude; Edgar Martínez zu «Entregar, recibir, reunirse»: «como por ejemplo en Planfred
   (pero 10 veces mejor) y ligado como tú propones a todo el sistema de Office»).
   Die E-Mail auf die Seite ziehen: Das Office packt sie aus, erkennt, von wem sie ist und wozu sie gehört, liest jeden Plankopf,
   vergleicht mit dem letzten Plan desselben Büros, legt den Plan auf unseren und sieht, auf welchem Stand gezeichnet wurde, sucht den
   vereinbarten Umfang und schreibt die Antwort. Eintragen kann das ganze Team; danach steht es in allen Registern.
   Was die Fachplanung in Pages ablegt, kommt denselben Weg (23.12.2026): Es wartet hier, bis jemand es ansieht.
   Teil von austausch.js, das den Rahmen gibt (c). Rechnen: eingang-kern.js, post-kern.js, plan-lage.js (als Worker). */
(()=>{
'use strict';
const E=window.TBA_EINGANG,A=window.TBA_AUSGABE,K=window.TBA_PROJEKTDOKUMENTE,D=window.TBA_AUSTAUSCH_DATEIEN,P=window.TBA_POST,N=window.TBA_NETZ,G=window.TBA_GEMEINSAM;
window.TBA_EINGANG_SEITE=c=>{
const {sb,root,PROJEKT,s,esc,$,tag,wahr,muss,heute,neueId,knopf,melde,teil,frage}=c;
let liste=[],beitraege=[],team=null,e=null,dirty=false,uhr=0,speichert=null,adr=new Map(),geht='',alleDa=false;

// ---------- Laden ----------
async function laden(){
  const [r,b]=await Promise.all([sb.from('office_eingaenge').select('*').eq('project_id',PROJEKT).order('datum',{ascending:false}).limit(300),sb.from('office_pages_beitraege').select('*').eq('project_id',PROJEKT).in('status',['da','uebernommen']).order('am',{ascending:false}).limit(200)]);
  if(r.error)console.warn('Eingänge',r.error);if(b.error)console.warn('Pages',b.error);liste=r.data||[];beitraege=b.data||[];
}
const eingetragen=()=>liste.filter(x=>x.status==='eingegangen').sort((x,y)=>s(y.datum).localeCompare(s(x.datum))||s(y.eingetragen_am).localeCompare(s(x.eingetragen_am)));
const termin=v=>K.terminVon(v),kreis=()=>c.kreis();
// Unsere ausgegebenen Pläne mit ihren Fassungen und dem, was in jeder neu war
function unsere(){const m=new Map();for(const a of c.ausgaben)for(const p of a.inhalt?.plaene||[])if(p.datei_id&&s(p.aenderung).trim())m.set(p.datei_id,s(p.aenderung).trim());return E.unserePlaene(A.letzteStaende(c.ausgaben,c.pages.plaene),c.listen.planliste||[],v=>m.get(v.datei_id)||'')}

// ---------- Übersicht ----------
const wurf=()=>'<label class="aw-wurf an" data-e-wurf><input type="file" multiple data-e-dateien aria-label="Angekommenes auswählen"><b><span class="mit-maus">Was angekommen ist, hierher ziehen</span><span class="ohne-maus">Was angekommen ist, auswählen</span></b><span>die E-Mail aus Outlook, Pläne, ein ZIP oder einen Ordner. Das Office erkennt, von wem es ist, was neu ist und was fehlt.</span></label>';
const inhaltText=x=>[x.inhalt?.plaene?.length&&wahr(x.inhalt.plaene.length,'Plan','Pläne'),x.inhalt?.unterlagen?.length&&wahr(x.inhalt.unterlagen.length,'Unterlage','Unterlagen')].filter(Boolean).join(', ')||(x.inhalt?.mail?'Nachricht':'');
const entwuerfe=()=>pagesZeilen().concat(liste.filter(x=>x.status!=='eingegangen').map(x=>({datum:'',html:'<li class="aw-zeile"><div class="aw-tag"><b>'+tag(x.datum).slice(0,6)+'</b><span>angekommen</span></div><div class="aw-was"><b>'+esc(x.titel)+'</b><span>'+esc([[inhaltText(x),(n=>n&&(n===1?'eine Datei wird':n+' Dateien werden')+' gelesen …')(liestNoch(laeufe.von(x.id))),(x.optionen?.fehlte||[]).length&&wahr(x.optionen.fehlte.length,'Datei','Dateien')+' nicht dabei'].filter(Boolean).join(', '),'noch nicht eingetragen'].filter(Boolean).join(' · '))+'</span></div>'+knopf('Weiter','data-e-oeffnen="'+x.id+'"')+'</li>'})));
// Was noch kommen soll; mehrere Büros zum selben Termin sind eine Zeile.
// Was über Pages schon da ist und nur noch nicht eingetragen, danach fragt niemand mehr.
const liegtVor=x=>beitraege.some(b=>b.disziplin===x.disziplin&&b.art===x.stand&&(b.status==='da'||liste.some(q=>q.id===b.eingang_id&&q.status!=='eingegangen'))),kommen=()=>E.erwartet({liste:c.listen.eingang||[],plaene:c.plaene,kreis:kreis(),termin}).filter(x=>x.fehlt||!liegtVor(x));
const schluessel=x=>x.stand+'|'+x.datum+'|'+(x.fehlt||x.name||'');
function erwartetes(){
  const m=new Map();for(const x of kommen()){const k=schluessel(x);m.set(k,[...(m.get(k)||[]),x])}
  return [...m.entries()].map(([k,l])=>{const x=l[0],spaet=x.datum&&x.datum<heute(),bald=x.datum&&Date.parse(x.datum)-Date.parse(heute())<8*864e5,wer=A.aufzaehlen(l.map(q=>E.NAME[q.disziplin]||q.disziplin));
    return {datum:x.datum,sofort:!!x.fehlt,html:'<li class="aw-zeile"><div class="aw-tag"><b>'+(x.datum?tag(x.datum).slice(0,6):'offen')+'</b><span'+(spaet?' class="spaet"':'')+'>'+(x.datum?c.wt(x.datum)+' · '+c.inTagen(x.datum):'angemahnt')+'</span></div><div class="aw-was"><b>'+esc(x.fehlt?'Fehlt noch von '+wer:(x.name||(x.stand==='endstand'?'Abgestimmte Beiträge':'Beiträge zum Arbeitsstand 01')))+'</b><span>'+esc(x.fehlt?x.fehlt:'von '+wer)+'</span></div>'+(spaet||bald||x.fehlt?knopf('Nachfragen','data-e-nachfragen="'+esc(k)+'"'):'<span class="aw-kommt">kommt</span>')+'</li>'}});
}
function listeHtml(){
  const l=eingetragen();if(!l.length)return '';const z=l.map(x=>{const alt=(x.inhalt.plaene||[]).filter(p=>p.grund?.stand==='ueberholt').length,f=(x.inhalt.fehlt||[]).length;return '<li><button type="button" class="aw-zeile" data-e-oeffnen="'+x.id+'"><span class="aw-tag"><b>'+tag(x.datum)+'</b><span></span></span><span class="aw-was"><b>'+esc(x.titel)+'</b><span>'+esc([inhaltText(x),x.von?.buero&&'von '+x.von.buero,f&&'fehlt: '+A.aufzaehlen(x.inhalt.fehlt,3),alt&&wahr(alt,'Plan','Pläne')+' auf altem Stand'].filter(Boolean).join(' · '))+'</span></span><span class="aw-pfeil" aria-hidden="true">›</span></button></li>'});
  return '<section class="aw-karte"><h2>Eingegangen</h2><ul class="aw-liste">'+(alleDa?z:z.slice(0,6)).join('')+'</ul>'+(z.length>6?knopf(alleDa?'Nur die letzten':(z.length-6)+' weitere','data-e-alle','btn btn-quiet'):'')+'</section>';
}
// Womit jemand wirklich arbeitet: der letzte Eingang seiner Disziplin auf einem unserer überholten Stände
function zeichnetAuf(empfaenger){
  const d=E.code(empfaenger.disziplin);if(!d)return [];const da=new Set(),out=[];for(const x of eingetragen())if(E.code(x.disziplin)===d)for(const p of x.inhalt.plaene||[]){const k=p.nummer||p.titel;if(da.has(k))continue;da.add(k);if(p.grund?.stand!=='ueberholt')continue;const u=unsere().find(q=>q.titel===p.grund.titel);out.push(p.titel+' auf '+p.grund.titel+' '+(p.grund.auf?.index||tag(p.grund.auf?.datum))+(u?.fassungen[0]?.index&&u.fassungen[0].index!==p.grund.auf?.index?' statt '+u.fassungen[0].index:''))}
  return out;
}
async function nachfragen(k){
  const l=kommen().filter(x=>schluessel(x)===k),br=E.braucht(c.plaene,heute()),d=document.createElement('dialog');d.className='aw-frage aw-nach';let i=0;
  const adresse=x=>eingetragen().find(q=>E.code(q.disziplin)===x.disziplin&&q.von?.email)?.von||{},male=()=>{const x=l[i],v=adresse(x),t=E.nachfrage(x,{projekt:c.projekt.name,absender:c.ichName,heute:heute(),braucht:br,name:v.name});d.innerHTML='<h2>Nachfragen</h2>'+(l.length>1?'<div class="aw-pillen">'+l.map((q,n)=>knopf(esc(E.NAME[q.disziplin]||q.disziplin),'data-n="'+n+'" aria-pressed="'+(n===i)+'"','pill')).join('')+'</div>':'')+'<input class="pb-input aw-betreff" value="'+esc(t.betreff)+'" aria-label="Betreff"><textarea class="pb-input aw-text" aria-label="Text">'+esc(t.text)+'</textarea><div class="aw-knoepfe"><button type="button" class="btn" data-zu>Schließen</button><button type="button" class="btn" data-kopie>Text kopieren</button><button type="button" class="btn btn-primary" data-post>E-Mail öffnen</button></div>';
    const w=()=>({betreff:d.querySelector('.aw-betreff').value,text:d.querySelector('.aw-text').value});d.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{i=+b.dataset.n;male()});d.querySelector('[data-zu]').onclick=()=>d.close();d.querySelector('[data-kopie]').onclick=async b=>{await navigator.clipboard.writeText(w().betreff+'\n\n'+w().text);b.target.textContent='Kopiert'};d.querySelector('[data-post]').onclick=()=>void c.post({...w(),an:v.email})};
  document.body.append(d);d.onclose=()=>d.remove();male();d.showModal();
}

// ---------- Über Pages gekommen ----------
/* «Ansehen» macht aus dem Beitrag der Fachplanung einen Eingang wie aus einer E-Mail: Erst gehört er diesem Eingang, dann kommen die Dateien.
   Reißt es dazwischen ab, holt sie der Eingang beim nächsten Öffnen wieder; erst wenn alle im Desktop liegen, leert die Tür ihren Speicher.
   Eine Rückmeldung zu unserem Planstand kommt in die Liste «Eingang»; hat sie Dateien, wird sie außerdem ein Eingang. */
const zwei=v=>String(v).padStart(2,'0'),amTag=b=>{const d=new Date(b.am);return d.getFullYear()+'-'+zwei(d.getMonth()+1)+'-'+zwei(d.getDate())},amZeit=b=>{const d=new Date(b.am);return zwei(d.getHours())+':'+zwei(d.getMinutes())};
const wartet=()=>beitraege.filter(b=>b.status==='da'),dateienText=b=>wahr((b.dateien||[]).length,'Datei','Dateien'),
  pagesTitel=b=>(E.NAME[b.disziplin]||b.disziplin)+(b.art==='rueckmeldung'?(t=>b.ergebnis==='vorbehalt'?': Vorbehalt zu '+(t||'unserem Planstand'):': '+(t||'unser Planstand')+' stimmt überein')(s((c.pages.staende||[]).find(q=>q.id===b.stand_id)?.titel)):' · '+(E.STAND[b.art]||'Eingang')),
  zuHolen=z=>{const b=z?.optionen?.pages&&z.status!=='eingegangen'?beitraege.find(q=>q.id===z.optionen.pages):null;return b&&(b.dateien||[]).some(d=>d.pfad)?b:null};
const pagesZeilen=()=>wartet().map(b=>({datum:'',html:'<li class="aw-zeile"><div class="aw-tag"><b>'+tag(amTag(b)).slice(0,6)+'</b><span>über Pages</span></div><div class="aw-was"><b>'+esc(pagesTitel(b))+'</b><span>'+esc([(b.dateien||[]).length&&dateienText(b),'von '+b.von,s(b.nachricht).trim()&&'«'+s(b.nachricht).trim().replace(/\s+/g,' ').slice(0,140)+'»'].filter(Boolean).join(' · '))+'</span></div>'+knopf('Ansehen','data-e-pages="'+b.id+'"')+'</li>'}));
const tuer=async(aktion,id)=>{const r=await sb.functions.invoke('pages-tuer',{body:{aktion,projekt:PROJEKT,id}});if(r.error)throw Error('Pages antwortet gerade nicht');return r.data||{}};
const leeren=b=>tuer('beitrag_weg',b.id).then(()=>{b.dateien=(b.dateien||[]).map(({pfad,...d})=>d)}).catch(x=>console.warn('Pages leeren',x));
async function ausPages(id){
  const b=wartet().find(x=>x.id===id),n=(b?.dateien||[]).length,rueck=b?.art==='rueckmeldung';if(!b)return neuGeladen('Das hat inzwischen jemand übernommen.');if(!await c.insTeam())return;
  if(rueck){
    const w=await frage(pagesTitel(b),'<p class="meta">'+esc(b.von)+', '+tag(amTag(b))+', über Pages</p>'+(s(b.nachricht).trim()?'<p class="aw-mail">'+esc(b.nachricht)+'</p>':'')+'<p>Kommt in die Liste «Eingang», in die Zeile dieser Disziplin.'+(n?' '+(n===1?'Die Datei':'Die '+n+' Dateien')+' sehen Sie danach als Eingang.':'')+'</p>','Übernehmen','Verwerfen');
    if(!w)return;if(w==='anders'){muss(await sb.rpc('office_pages_beitrag_verwerfen',{p_beitrag:b.id}));if(n)void leeren(b);return neuGeladen('Nicht übernommen. In Pages steht, dass wir uns melden.')}
  }
  let z=null;
  if(n){
    z=await anlegen();const q=kreis().find(x=>x.rolle==='fachplaner'&&E.code(x.disziplin)===b.disziplin);
    Object.assign(z,{disziplin:b.disziplin,datum:amTag(b),von:{name:b.von,email:b.mail,rolle:'fachplaner',buero:s(q?.buero)},optionen:{...z.optionen,vonHand:true,pages:b.id,stand:rueck?'zwischenstand':b.art}});
    if(s(b.nachricht).trim())z.inhalt.mail={betreff:'',datum:z.datum,zeit:amZeit(b),text:b.nachricht};
    if(await sichere(z)!==true)throw Error('Keine Verbindung, bitte noch einmal versuchen');
  }
  try{muss(await N.akt(()=>sb.rpc('office_pages_beitrag_uebernehmen',{p_beitrag:b.id,p_eingang:z?.id||null,p_zeile:rueck?E.listeFuer(c.listen.eingang||[],b.disziplin)?.id||null:null}),async()=>{const r=(await sb.from('office_pages_beitraege').select('status,eingang_id,erledigt_von').eq('id',b.id).maybeSingle()).data;return r?.status==='uebernommen'&&(z?r.eingang_id===z.id:r.erledigt_von===c.ich)}))}
  catch(x){if(z){z.weg=true;await sb.from('office_eingaenge').delete().eq('id',z.id).select('id')}await neuGeladen('');throw x}
  if(!z)return neuGeladen('Steht jetzt in der Liste «Eingang».');await laden();await oeffne(z.id);
}
const neuGeladen=async t=>{await c.laden();c.uebersicht();if(t)melde(t,{bleibt:true})};
// Holt, was in Pages noch liegt. Wer den Beitrag übernommen hat, bei dem geschieht es von selbst; die anderen sehen einen Knopf.
async function holePages(z){
  const b=zuHolen(z);if(!b||laeufe.von(z.id))return;const l=b.dateien.filter(d=>d.pfad);
  await laeufe.tun(z,()=>e===z,async()=>{
    z.arbeit=(z.arbeit||0)+l.length;if(e===z){zeige();melde('')}let roh=[];
    try{const da=((await tuer('beitrag_dateien',b.id)).dateien||[]).filter(d=>d.url).entries();await Promise.all([1,2,3].map(async()=>{for(const [i,d] of da){const r=await N.fetch(d.url);if(!r.ok)throw Error('«'+d.name+'» ließ sich nicht laden');roh[i]={name:d.name,bytes:new Uint8Array(await r.arrayBuffer())}}}));if(roh.length<l.length)throw Error('es fehlt eine Datei')}
    catch(x){console.error('Pages',x);roh=null;if(e===z)melde('Die Dateien aus Pages sind noch nicht da: '+(x?.message||x)+'.',{schlecht:true,bleibt:true})}finally{z.arbeit-=l.length}
    if(roh)await packeAus(roh,z);else if(e===z)zeige();
    if(roh&&!z.weg&&!(z.optionen.fehlte||[]).length)await leeren(b);
  });
  if(e===z)zeige();
}

// ---------- Öffnen ----------
function adresse(){const q=new URLSearchParams({projekt:PROJEKT});if(e)q.set('eingang',e.id);try{history.replaceState(null,'','?'+q)}catch{}}
async function oeffne(id){
  const r=muss(await sb.from('office_eingaenge').select('*').eq('id',id).maybeSingle());if(!r)return c.uebersicht();const i=liste.findIndex(x=>x.id===id);if(i<0)liste.unshift(r);else liste[i]=r;
  // Kommt noch etwas an, ist es derselbe Eingang wie eben.
  const l=laeufe.von(id);c.schliesseAusgabe();e=l&&r.status!=='eingegangen'?l:bereit(r);if(e===l){dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700)}adresse();
  await holeBilder();if(e.status==='eingegangen')return beleg();
  if(!team){const m=await sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT),ids=(m.data||[]).map(x=>x.user_id),n=ids.length?await sb.from('office_members').select('user_id,display_name').in('user_id',ids):{data:[]};team=(n.data||[]).map(x=>({id:x.user_id,name:s(x.display_name)})).sort((a,b)=>a.name.localeCompare(b.name,'de'))}
  zeige();void pruefeAlle();void gibtEsNoch(e);if(c.imTeam&&zuHolen(e)?.erledigt_von===c.ich)void holePages(e);
}
// Der Eingang, wie die Seite ihn führt: fassung und basis sagen, auf welchem gemeinsamen Stand sie weiterschreibt (gemeinsam-kern.js).
const FELDER={titel:1,datum:1,disziplin:1,stand:1,von:1,inhalt:1,antwort:1,optionen:1},bereit=r=>{const z={...r,von:{...r.von},inhalt:{plaene:[],unterlagen:[],fehlt:[],...r.inhalt},optionen:{...r.optionen},antwort:{...r.antwort},fassung:s(r.updated_at)};z.basis=G.kopie(G.nur(r,FELDER));return z};
const holeBilder=async()=>{adr=await D.adressen(sb,e.inhalt.plaene.map(p=>p.vorschau_pfad&&p.vorschau_pfad.slice(0,-4)+'_k.jpg')).catch(()=>new Map())};
async function anlegen(){const r=muss(await sb.from('office_eingaenge').insert({project_id:PROJEKT,titel:'Eingang',datum:heute(),inhalt:{plaene:[],unterlagen:[],fehlt:[]}}).select('*').single());liste.unshift(r);return bereit(r)}

// ---------- Rechnen: alles, was die Seite weiß ----------
function stand(){
  const fach=E.FACH.includes(e.disziplin),z=E.listeFuer(c.listen.eingang||[],e.disziplin),d=z?.daten||(fach?{disziplin:e.disziplin}:null),pl=E.zuordnen(e.inhalt.plaene.filter(p=>!p.liest),E.frueherePlaene(liste.filter(x=>x.id!==e.id),e.disziplin)),un=e.inhalt.unterlagen,mail=e.inhalt.mail||null;
  // Eine E-Mail ohne Dateien ist eine Nachricht, noch kein Beitrag; wer es doch so meint, wählt es unter «Gehört zu».
  const st=!fach?'':e.optionen.stand||(!pl.length&&!un.length&&!e.inhalt.plaene.length?'':E.standAus({zeile:d,datum:e.datum,text:[mail?.betreff,...pl.map(p=>p.titel+' '+p.name),...un.map(u=>u.name)].join(' ')},termin));
  const umfang=E.umfangStand(st==='endstand'?d?.umfang_end:st==='arbeitsstand'?d?.umfang01:'',[...pl,...un]),fehlt=e.inhalt.fehlt||[],alles=!fehlt.length&&(e.inhalt.alles??(umfang.length>0&&umfang.every(u=>u.wo))),U=unsere(),weg=new Set(e.optionen.gesehen||[]);
  const fragen=E.fragenZu(e.disziplin,c.listen.fragenliste||[],mail?.text),antworten=e.optionen.antworten||{},hinweise=E.pruefe(pl,U).filter(h=>!weg.has(h.art+':'+h.plaene.join(','))),vorgang=E.vorgangZu(c.plaene,e.disziplin,st),pr=e.optionen.pruefen||{};
  const a={disziplin:e.disziplin,stand:st,von:e.von,mail,datum:e.datum,projekt:c.projekt.name,plaene:pl,unterlagen:un,fehlt,alles,hinweise,unsere:U,offen:fragen.filter(f=>!antworten[f.id]?.ja&&termin(f.bis)&&termin(f.bis)<=heute()),braucht:E.braucht(c.plaene,heute()),pruefen:pr,vorgang,pages:c.pages.seite&&c.ausgaben.some(x=>x.status==='ausgegeben'&&x.nachweis?.pages==='gezeigt'&&(x.optionen?.fachplanung??(x.empfaenger||[]).some(q=>q.rolle==='fachplaner')))?c.PAGES:'',absender:c.ichName};
  return {...a,fach,zeile:z,umfang,fragen,antworten,vorgang,neu:E.antwort(a),titel:E.titel(a)};
}

// ---------- Ansehen und ergänzen ----------
function rahmen(x){
  root.innerHTML='<div class="pb-wrap aw-wrap"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div><p class="kicker">Eingang · '+esc(c.projekt.name)+'</p><h1 data-e-titel></h1><p class="aw-unter" data-e-unter></p></div><div class="aw-knoepfe">'+knopf('Verwerfen','data-e-verwerfen','btn btn-quiet')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p>'+c.teamHinweis()+'<div class="aw-spalten"><div class="aw-links"><div data-e-lauf></div><div data-e-hinweise></div><div data-e-plaene></div><div data-e-unterlagen></div><div data-e-antwort></div><div data-e-mail></div><label class="aw-wurf klein" data-e-wurf><input type="file" multiple data-e-dateien aria-label="Weitere Dateien auswählen"><b>Weitere Dateien</b><span>hierher ziehen oder auswählen</span></label></div><div class="aw-rechts"><div data-e-von></div><div data-e-umfang></div><div data-e-fragen></div><div data-e-pruefen></div><div data-e-schluss></div></div></div></div>';void x;
}
function zeige(){const x=stand();if(!$('[data-e-titel]'))rahmen(x);male(x)}
function male(x=stand()){
  if(!e||!$('[data-e-titel]'))return;const f=document.activeElement?.closest?.('[data-e-text],[data-e-betreff],[data-e-buero],[data-e-antwortfeld],[data-e-mehr]'),frei=q=>!f||!f.closest(q),m=e.inhalt.mail;
  $('[data-e-titel]').textContent=x.titel;$('[data-e-unter]').textContent=m?[(e.optionen.pages?'Über Pages':'E-Mail')+(e.von.name?' von '+e.von.name:'')+(e.optionen.pages?' am ':' vom ')+tag(m.datum)+(m.zeit?', '+m.zeit:''),m.betreff&&'«'+m.betreff+'»'].filter(Boolean).join(' · '):(e.optionen.pages?'über Pages'+(e.von.name?' von '+e.von.name:''):'angekommen')+' am '+tag(e.datum);
  teil('[data-e-lauf]',laufHtml());teil('[data-e-hinweise]',hinweiseHtml(x));teil('[data-e-plaene]',plaeneHtml(x));teil('[data-e-unterlagen]',unterlagenHtml(x));teil('[data-e-mail]',mailHtml());if(frei('[data-e-von]'))teil('[data-e-von]',vonHtml(x));if(frei('[data-e-umfang]'))teil('[data-e-umfang]',umfangHtml(x));if(frei('[data-e-fragen]'))teil('[data-e-fragen]',fragenHtml(x));teil('[data-e-pruefen]',pruefenHtml(x));if(frei('[data-e-antwort]'))teil('[data-e-antwort]',antwortHtml(x));teil('[data-e-schluss]',schlussHtml(x));
}
const liestNoch=z=>z?z.inhalt.plaene.filter(p=>p.liest).length+(z.arbeit||0):0;
function laufHtml(){const n=liestNoch(e);return n?'<div class="aw-lauf"><progress></progress><span>'+(n===1?'Eine Datei wird':n+' Dateien werden')+' gelesen und abgelegt …</span></div>':geht?'<div class="aw-lauf"><progress></progress><span>'+esc(geht)+'</span></div>':zuHolen(e)?'<p class="aw-team">In Pages '+((k=>k===1?'liegt noch eine Datei':'liegen noch '+k+' Dateien')(zuHolen(e).dateien.filter(d=>d.pfad).length))+' dieses Beitrags. '+knopf('Jetzt holen','data-e-holen','btn aw-klein')+'</p>':''}
function hinweiseHtml(x){
  const m=e.inhalt.mail,da=m&&!e.optionen.pages&&liste.find(q=>q.id!==e.id&&q.inhalt?.mail?.betreff===m.betreff&&q.inhalt.mail.datum===m.datum&&q.inhalt.mail.zeit===m.zeit),link=m&&!x.plaene.length&&!x.unterlagen.length&&!liestNoch(e)?E.linkIn(m.text):'',nein=[...(link?['In der E-Mail steht nur ein Link ('+link+'). Bitte die Dateien dort laden und hierher ziehen.']:[]),...(e.optionen.nichtGelesen||[])];const nichtDa=e.optionen.fehlte||[];if(!x.hinweise.length&&!da&&!nein.length&&!nichtDa.length)return '';
  return '<section class="aw-karte aw-ansehen"><h2>Bitte ansehen</h2><ul>'+(da?'<li><p>Diese E-Mail liegt schon im Austausch'+(da.status==='eingegangen'?', eingetragen am '+tag(s(da.eingetragen_am).slice(0,10)||da.datum):'')+'.</p><div>'+knopf('Dorthin','data-e-oeffnen="'+da.id+'"','btn aw-klein')+'</div></li>':'')+nichtDa.map(q=>'<li><p>«'+esc(q.name)+'» ist nicht dabei: '+esc(q.grund)+'.'+(behalten.has(q.id)?'':' Bitte noch einmal hierher ziehen.')+'</p><div>'+(behalten.has(q.id)?knopf('Noch einmal','data-e-nochmal="'+q.id+'"','btn aw-klein'):'')+knopf('Ohne diese Datei','data-e-ohne="'+q.id+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+nein.map(t=>'<li><p>'+esc(t)+'</p></li>').join('')+x.hinweise.map((h,i)=>'<li><p>'+esc(h.text)+'</p><div>'+(h.plaene.length===1&&['grundlage','gleicher_index','zurueck'].includes(h.art)?knopf('Ansehen','data-e-blick="'+h.plaene[0]+'" data-e-art="'+(h.art==='grundlage'?'unser':'alt')+'"','btn aw-klein'):'')+(h.art==='widerspruch'&&h.plaene.length===1?(p=>[p.index,p.widerspruch].map(v=>knopf(esc(v),'data-e-index="'+esc(v)+'" data-e-plan="'+p.id+'"','btn aw-klein')).join(''))(x.plaene.find(p=>p.id===h.plaene[0])):'')+knopf(h.antwort?'Nicht in die Antwort':'Ist in Ordnung','data-e-gesehen="'+i+'"','btn btn-quiet aw-klein')+'</div></li>').join('')+'</ul></section>';
}
const LAGE={neu:['neu',''],neuer_index:['neuer Index','blau'],gleich:['unverändert','leise'],zurueck:['älter als der letzte','warn'],neue_fassung:['neue Fassung','blau'],aelter:['ältere Fassung','leise']};
const grundText=g=>g.stand==='aktuell'?['liegt auf '+g.titel+(g.gueltig.index?' '+g.gueltig.index:'')+', gültig','gut']:g.stand==='ueberholt'?['liegt auf '+g.titel+(g.auf.index?' '+g.auf.index:' vom '+tag(g.auf.datum))+', überholt','warn']:null;
function planHtml(p,g,{fest=false}={}){
  const [lt,lk]=p.lage==='gleich'&&p.vergleich?.anders?['geändert, gleicher Index','warn']:LAGE[p.lage]||['',''],b=adr.get(s(p.vorschau_pfad).slice(0,-4)+'_k.jpg')||p.klein||'',gt=grundText(g||{}),neu=[p.notiz,p.vergleich?.anders&&p.vergleich.vermerk].filter(Boolean).join(' · ');
  return '<li class="aw-plan"><button type="button" class="aw-bild" data-e-blick="'+p.id+'" aria-label="'+esc(p.titel)+' ansehen">'+(b?'<img src="'+esc(b)+'" alt="" loading="lazy">':'')+'</button><div class="aw-plantext"><b>'+esc(p.titel)+'</b><span>'+esc([p.nummer,p.massstab,p.format,p.datum&&tag(p.datum),p.seiten>1&&'Blatt '+p.seite+' von '+p.seiten,(p.austausch||[]).map(d=>A.endung(d.name).toUpperCase()).join(', ')].filter(Boolean).join(' · '))+'</span></div><div class="aw-ix"><b>'+(p.vorher?.index&&p.lage!=='gleich'?'<s>'+esc(p.vorher.index)+'</s> ':'')+esc(p.index||'–')+'</b>'+(lt&&!(p.lage==='neu'&&fest)?'<span class="aw-lage '+lk+'">'+lt+'</span>':'')+'</div>'+(gt||neu?'<div class="aw-dazu2">'+(gt?'<span class="aw-lage '+gt[1]+'">'+esc(gt[0])+'</span>':'')+(neu?'<span>'+esc(neu)+'</span>':'')+'</div>':'')+(fest?'':'<button type="button" class="aw-weg" data-e-heraus="'+p.id+'" aria-label="'+esc(p.titel)+' herausnehmen" title="Herausnehmen">×</button>')+'</li>';
}
function plaeneHtml(x){return x.plaene.length?'<section class="aw-karte"><h2>'+wahr(x.plaene.length,'Plan','Pläne')+'</h2><ul class="aw-plaene">'+x.plaene.map(p=>planHtml(p,E.grundlageVon(p,x.unsere))).join('')+'</ul></section>':''}
const unterlagenHtml=x=>x.unterlagen.length?'<section class="aw-karte"><h2>Unterlagen</h2><ul class="aw-unterlagen">'+x.unterlagen.map(u=>'<li><button type="button" class="aw-link" data-e-datei="'+u.id+'">'+esc(u.titel||u.name)+'</button><small>'+esc([u.seiten>1&&u.seiten+' Seiten',u.ordner].filter(Boolean).join(' · '))+'</small><button type="button" class="aw-weg" data-e-heraus="'+u.id+'" aria-label="'+esc(u.name)+' herausnehmen">×</button></li>').join('')+'</ul></section>':'';
function mailHtml(){const m=e.inhalt.mail;if(!m?.text)return '';const lang=m.text.length>420;return '<section class="aw-karte"><h2>Nachricht'+knopf('Text nicht aufheben','data-e-ohnetext','btn btn-quiet aw-klein')+'</h2>'+(lang?'<details><summary>'+esc(m.text.replace(/\s+/g,' ').slice(0,180))+' …</summary>':'')+'<p class="aw-mail">'+esc(m.text)+'</p>'+(lang?'</details>':'')+'</section>'}
function vonHtml(x){
  const l=[],da=new Set(),dazu=(k,b)=>{if(k&&!da.has(k)){da.add(k);l.push([k,b])}};for(const q of kreis())dazu(q.rolle==='auftraggeber'?'AG':q.rolle==='behoerde'?'BEH':E.code(q.disziplin),q.rolle==='auftraggeber'&&q.name==='Auftraggeber'?'':s(q.buero||(q.rolle==='auftraggeber'?q.name:'')));dazu(e.disziplin,s(e.von.buero));
  return '<section class="aw-karte"><h2>Von'+(e.disziplin?'':'<small>Das sagt die Post nicht. Wer ist es?</small>')+'</h2><div class="aw-pillen">'+l.map(([k,b])=>knopf(esc(E.NAME[k]||k)+(b?' <small>'+esc(b)+'</small>':''),'data-e-disziplin="'+k+'" aria-pressed="'+(k===e.disziplin)+'"','pill')).join('')+'</div><div class="aw-person"><input class="pb-input" data-e-buero value="'+esc(e.von.buero)+'" placeholder="Büro" maxlength="120" aria-label="Büro"><select class="pb-input" data-e-andere aria-label="Jemand anderes"><option value="">Andere …</option>'+Object.entries(E.NAME).filter(([k])=>!da.has(k)).map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('')+'</select></div>'+
    (x.fach?'<h2>Gehört zu</h2><div class="aw-pillen">'+Object.entries(E.STAND).map(([k,n])=>knopf(esc(k==='arbeitsstand'&&E.beitragName(E.vorgangZu(c.plaene,e.disziplin,k))||n),'data-e-stand="'+k+'" aria-pressed="'+(k===x.stand)+'"','pill')).join('')+'</div>':'')+'</section>';
}
function umfangHtml(x){
  if(!x.fach||!['arbeitsstand','endstand'].includes(x.stand))return '';const fehlt=new Set(x.fehlt),offen=x.umfang.filter(u=>!u.wo).map(u=>u.teil),mehr=x.fehlt.filter(t=>!offen.includes(t)),da=x.umfang.filter(u=>u.wo&&!fehlt.has(u.teil));
  return '<section class="aw-karte"><h2>Vereinbarter Umfang</h2>'+(da.length?'<ul class="aw-da">'+da.map(u=>'<li><span>'+esc(u.teil)+'</span><small>'+esc(u.wo)+'</small></li>').join('')+'</ul>':'')+(offen.length||mehr.length?'<p class="meta">'+(da.length?'Nicht gefunden':'In den Dateinamen nicht zu finden')+'. Was fehlt, anklicken: Die Antwort bittet darum.</p><div class="aw-pillen">'+[...offen,...mehr].map(t=>knopf(esc(t),'data-e-fehlt="'+esc(t)+'" aria-pressed="'+fehlt.has(t)+'"','pill')).join('')+'</div>':x.umfang.length?'':'<p class="meta">In der Liste «Eingang» steht für diese Disziplin kein Umfang.</p>')+
    '<form class="aw-person" data-e-mehrform><input class="pb-input" name="t" data-e-mehr placeholder="Es fehlt außerdem …" maxlength="160" aria-label="Es fehlt außerdem"><button class="btn">Dazu</button></form>'+(x.fehlt.length?'':'<label class="aw-haken"><input type="checkbox" data-e-alles'+(x.alles?' checked':'')+'> Es ist alles da</label>')+'</section>';
}
function fragenHtml(x){
  if(!x.fragen.length)return '';return '<section class="aw-karte"><h2>Offene Fragen an '+esc(E.NAME[e.disziplin]||'')+'<small>Was jetzt beantwortet ist, anhaken.</small></h2><ul class="aw-fragen">'+x.fragen.slice(0,40).map(f=>{const w=x.antworten[f.id]||{};return '<li><label class="aw-haken"><input type="checkbox" data-e-frage="'+f.id+'"'+(w.ja?' checked':'')+'> <span>'+esc(f.frage)+'</span></label>'+(w.ja?'<textarea class="pb-input" rows="2" data-e-antwortfeld="'+f.id+'" aria-label="Antwort">'+esc(w.text??f.vorschlag)+'</textarea>':f.vorschlag?'<p class="meta">'+(e.optionen.pages?'Dazu steht in der Nachricht':'Dazu schreibt die E-Mail')+': «'+esc(f.vorschlag.slice(0,220))+'»</p>':'')+'</li>'}).join('')+'</ul></section>';
}
function pruefenHtml(){const p=e.optionen.pruefen||{};return '<section class="aw-karte"><h2>Prüfen<small>Wird eine Aufgabe im Planner.</small></h2><div class="aw-person"><select class="pb-input" data-e-wer aria-label="Wer prüft"><option value="">niemand</option>'+(team||[]).map(m=>'<option value="'+m.id+'"'+(m.id===p.wer?' selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select><input type="date" class="pb-input" data-e-bis value="'+esc(p.bis)+'" min="'+heute()+'" aria-label="Prüfen bis"'+(p.wer?'':' disabled')+'></div></section>'}
const text=x=>e.antwort.eigen?{betreff:s(e.antwort.betreff),text:s(e.antwort.text)}:x.neu;
function antwortHtml(x){const t=text(x);return '<section class="aw-karte"><h2>Antwort'+(e.antwort.eigen?knopf('Neu schreiben','data-e-neutext','btn btn-quiet aw-klein'):'')+'</h2><input class="pb-input aw-betreff" data-e-betreff value="'+esc(t.betreff)+'" aria-label="Betreff"><textarea class="pb-input aw-text" data-e-text aria-label="Text der Antwort">'+esc(t.text)+'</textarea></section>'}
function register(x){return [...(x.fach&&['arbeitsstand','endstand'].includes(x.stand)?['Eingang']:[]),...(x.fach&&x.vorgang&&x.vorgang.vorgang.status!=='Abgeschlossen'&&!x.fehlt.length?['Terminplan']:[]),...(Object.values(x.antworten).some(w=>w.ja)?['Fragenliste']:[]),...(x.pruefen.wer?['Planner']:[])]}
function schlussHtml(x){
  const laeuft=liestNoch(e)>0,leer=!x.plaene.length&&!x.unterlagen.length&&!e.inhalt.mail,grund=laeuft?'Die Dateien werden noch gelesen.':zuHolen(e)&&!(e.optionen.fehlte||[]).length?'In Pages liegen noch Dateien.':leer?'Noch nichts angekommen.':!e.disziplin?'Von wem ist es?':'',r=register(x);
  return '<section class="aw-karte aw-schluss"><label class="aw-datum">Eingegangen am <input type="date" class="pb-input" data-e-datum value="'+esc(e.datum)+'" max="'+heute()+'"></label>'+knopf('Eintragen','data-e-eintragen'+(grund?' disabled':''),'btn btn-primary')+'<p class="meta">'+(grund||(r.length?'Schreibt in '+A.aufzaehlen(r)+' und legt die Dateien in den Desktop.':'Legt die Dateien in den Desktop und hält den Eingang fest.')+' Die Antwort schicken Sie danach selbst.')+'</p></section>';
}

// ---------- Speichern ----------
// Rechnet einen Moment lang mit einem anderen Eingang als dem offenen.
const fuer=(z,tun)=>{const alt=e;e=z;try{return tun()}finally{e=alt}};
function zuSpeichern(){const x=stand();return {titel:x.titel.slice(0,200),datum:e.datum,disziplin:e.disziplin,stand:x.stand,von:e.von,inhalt:{...e.inhalt,plaene:e.inhalt.plaene.filter(p=>!p.liest).map(({klein,liest,ecke,...p})=>p)},antwort:e.antwort,optionen:e.optionen}}
function geaendert({neu=true}={}){dirty=true;clearTimeout(uhr);uhr=setTimeout(()=>void speichern(),700);if(neu)zeige()}
async function speichern(){
  clearTimeout(uhr);if(speichert)await speichert;if(!dirty||!e||e.status==='eingegangen')return true;dirty=false;
  speichert=sichere(e);const g=await speichert;speichert=null;return g;
}
/* Schreibt einen Eingang, ob er gerade offen ist oder nicht, eins nach dem anderen. Hat ihn inzwischen jemand anderes geändert, steht danach
   beides darin, hier wie dort; was währenddessen getippt wurde, auch. */
const sichere=z=>z.kette=(z.kette||Promise.resolve()).then(()=>schreibe(z)).catch(x=>{console.error('Speichern',x);return false});
async function schreibe(z,mit={}){
  if(z.weg)return true;const w={...G.kopie(fuer(z,zuSpeichern)),...mit},r=await G.speichere(sb,'office_eingaenge',z,w,'eingegangen');
  if(r.fehler){if(e===z){dirty=true;melde('Nicht gespeichert: '+s(r.fehler.message),{schlecht:true})}return false}
  if(r.weg||r.zu){z.weg=!!r.weg;if(e===z){dirty=false;await oeffne(z.id);melde(r.weg?'Diesen Eingang hat jemand verworfen.':'Dieser Eingang ist inzwischen eingetragen.',{schlecht:true,bleibt:true})}return true}
  const i=liste.findIndex(x=>x.id===z.id);if(i>=0)liste[i]={...liste[i],...r.felder};if(c.nurUebersicht())c.uebersicht();
  if(r.anders){uebernimm(z,G.drei(w,fuer(z,zuSpeichern),r.felder));if(e===z){await holeBilder();if(e===z){zeige();void pruefeAlle();melde('Jemand hat diesen Eingang inzwischen auch geändert. Jetzt steht beides hier.',{bleibt:true})}}return 'anders'}return true;
}
function uebernimm(z,w){const alt=new Map(z.inhalt.plaene.map(p=>[p.id,p]));Object.assign(z,w,{inhalt:{...w.inhalt,plaene:[...w.inhalt.plaene.map(p=>({...p,...(alt.get(p.id)?.klein?{klein:alt.get(p.id).klein}:{})})),...z.inhalt.plaene.filter(p=>p.liest)]}})}
// Was im Desktop inzwischen gelöscht ist, kann nicht eingetragen werden: Es steht dann unter «nicht dabei» → true, wenn etwas fehlt.
async function gibtEsNoch(z){
  if(!c.imTeam||z.status==='eingegangen'||laeufe.von(z.id))return false;const v=await D.verschwunden(sb,z.inhalt).catch(()=>null);if(!v||e!==z)return false;
  z.inhalt.plaene=v.plaene;z.inhalt.unterlagen=v.unterlagen;delete z.inhalt.alles;z.optionen.fehlte=[...(z.optionen.fehlte||[]).filter(x=>!v.namen.includes(x.name)),...v.namen.map(name=>({id:neueId(),name,grund:'liegt nicht mehr im Desktop'}))].slice(-60);geaendert();return true;
}
// Zurück auf der Seite, oder bevor eingetragen wird: Hat jemand den Eingang inzwischen geändert, steht zuerst der neue Stand da (dann false).
async function frisch(dann=''){
  const z=e;if(!z||dirty||speichert||z.status==='eingegangen'||laeufe.von(z.id))return true;const {data:r,error}=await sb.from('office_eingaenge').select('updated_at').eq('id',z.id).maybeSingle();
  if(error||e!==z||dirty||r&&s(r.updated_at)===z.fassung)return true;await oeffne(z.id);melde(!r?'Diesen Eingang hat jemand verworfen.':e?.status==='eingegangen'?'Dieser Eingang ist inzwischen eingetragen.':'Jemand hat diesen Eingang inzwischen geändert. Hier steht jetzt der neue Stand.'+dann,{bleibt:true});return false;
}
const laeufe=D.unterwegs(z=>sichere(z));
// Eine Datei ist da (oder nicht dabei): Im offenen Eingang sieht man es, sonst wird er im Hintergrund gesichert.
const angekommen=z=>{if(z.weg)return;if(e===z)geaendert();else void laeufe.sichern(z)};

// ---------- Dateien ----------
const ordnerName=z=>z.datum+' Eingang (noch nicht eingetragen)',ordnerLauf=new Map();
function ordner(z){
  if(!ordnerLauf.has(z.id))ordnerLauf.set(z.id,(async()=>{
    const pfad=await D.hatOrdner(sb,PROJEKT,'06 Fachplanung')?['06 Fachplanung']:['Eingang'],id=await D.eigenerOrdner(sb,PROJEKT,{da:z.optionen.ordner,pfad,name:ordnerName(z),belegt:async o=>!!muss(await sb.from('office_eingaenge').select('id').eq('project_id',PROJEKT).neq('id',z.id).eq('optionen->>ordner',o).limit(1))?.length});
    if(z.optionen.ordner!==id){z.optionen.ordner=id;if(e===z)dirty=true}return id;
  })().catch(x=>{ordnerLauf.delete(z.id);throw x}));
  return ordnerLauf.get(z.id);
}
async function nimm(dateien){
  const l=[...dateien].filter(f=>f.size>0);if(!l.length){if(dateien.length)melde('Das kam leer an. Bitte die E-Mail zuerst auf den Schreibtisch ziehen und von dort hierher.',{schlecht:true});return}
  // In den offenen Eingang, sonst in einen neuen; wer inzwischen einen anderen öffnet, ändert daran nichts.
  if(!await c.insTeam())return;const hier=e&&e.status!=='eingegangen'?e:null,alle=await Promise.all(l.map(async f=>({name:f.name,bytes:new Uint8Array(await f.arrayBuffer())})));
  // Mehrere E-Mails auf einmal: je Absender ein eigener Eingang.
  if(!hier&&alle.filter(d=>/msg|eml/.test(P.art(d.name,d.bytes))).length>1){
    const g=new Map();for(const d of alle){let k='';if(/msg|eml/.test(P.art(d.name,d.bytes))){const w=E.absender({mails:(await P.auspacken([d])).mails,kreis:kreis(),frueher:eingetragen(),eigene:c.meineMail});k=w.disziplin||w.von.email||d.name}g.set(k,[...(g.get(k)||[]),d])}
    if(g.size>1){
      // Alle stehen gleich in der Übersicht und werden nacheinander gelesen; öffnen kann man sie schon.
      const neu=[];for(const x of g.values()){const z=await anlegen();z.arbeit=x.length;neu.push([z,x])}
      let kette=Promise.resolve();const laeuft=neu.map(([z,x])=>{const dran=kette,p=laeufe.tun(z,()=>true,async()=>{await dran;z.arbeit-=x.length;await packeAus(x,z)});kette=p.catch(()=>{});return p});
      if(c.nurUebersicht())c.uebersicht();const r=await Promise.allSettled(laeuft),nein=r.filter(q=>q.status==='rejected');for(const q of nein)console.error('Eingang',q.reason);
      if(c.nurUebersicht()){c.uebersicht();melde(g.size+' Eingänge sind da. Bitte einzeln ansehen und eintragen.'+(nein.length?' '+wahr(nein.length,'E-Mail ließ','E-Mails ließen')+' sich nicht lesen.':''),{bleibt:true})}return;
    }
  }
  const z=hier||await anlegen();await laeufe.tun(z,()=>e===z,async()=>{if(!hier){z.arbeit=1;try{await oeffne(z.id)}finally{z.arbeit=0}}await packeAus(alle,z)});
}
// Was von diesem Eingang nicht im Desktop gelandet ist: Es steht unter «Bitte ansehen», bis es da ist oder jemand darauf verzichtet. Es steht am
// Eingang selbst: auch morgen noch, dann ohne «Noch einmal», weil die Datei nur bis zum Neuladen da ist.
const behalten=new Map(),wiederDa=(z,namen)=>{const l=(z.optionen.fehlte||[]).filter(q=>!namen.has(q.name));if(l.length)z.optionen.fehlte=l;else delete z.optionen.fehlte};
const fehltHier=(z,d,x)=>{const id=neueId();behalten.set(id,d);z.optionen.fehlte=[...(z.optionen.fehlte||[]).filter(q=>q.name!==d.name),{id,name:d.name,grund:s(x?.message||x).replace(/[.\s]+$/,'')}].slice(-60)};
const packeAus=(roh,z)=>laeufe.tun(z,()=>e===z,async()=>{
  z.arbeit=(z.arbeit||0)+1;if(e===z)zeige();let r;
  try{r=await P.auspacken(roh)}finally{z.arbeit--}
  const nein=[...r.fehler.map(f=>'«'+f.name+'» ließ sich nicht öffnen: '+f.grund),...r.dateien.filter(d=>d.bytes.length>49e6).map(d=>'«'+d.name+'» ist größer als 49 MB und liegt nicht dabei.')];if(nein.length)z.optionen.nichtGelesen=[...(z.optionen.nichtGelesen||[]),...nein].slice(-12);
  absender(z,r.mails,r.dateien.map(d=>({name:d.name})));
  const gut=r.dateien.filter(d=>d.bytes.length<=49e6),pdf=gut.filter(d=>A.endung(d.name)==='pdf'),rest=gut.filter(d=>A.endung(d.name)!=='pdf');wiederDa(z,new Set(gut.map(d=>d.name)));
  const blatt=pdf.map(d=>[d,{id:neueId(),name:d.name,titel:d.name,liest:true}]);z.inhalt.plaene.push(...blatt.map(([,p])=>p));z.arbeit+=rest.length;angekommen(z);
  let ord=null;if(gut.length)try{ord=await ordner(z)}catch(x){console.error('Ordner',x);z.inhalt.plaene=z.inhalt.plaene.filter(q=>!blatt.some(([,p])=>p===q));z.arbeit-=rest.length;for(const d of gut)fehltHier(z,d,x);angekommen(z);return}
  const datei=(d,typ='')=>new File([d.bytes],d.name,{type:typ});
  await Promise.all(blatt.map(([d,p])=>c.nacheinander(()=>liesPdf(z,p,d,datei(d,'application/pdf'),ord)).catch(x=>{console.error(d.name,x);z.inhalt.plaene=z.inhalt.plaene.filter(q=>q!==p);fehltHier(z,d,x)}).finally(()=>angekommen(z))));
  for(const d of rest){try{const f=await D.ablegen({sb,ich:c.ich,projekt:PROJEKT,ordnerId:ord,blob:datei(d),name:d.name,meta:{eingang:z.id}});einordnen(z,{id:neueId(),name:d.name,datei_id:f.id,pfad:f.pfad,groesse:d.bytes.length,...(d.ordner?{ordner:d.ordner}:{})})}catch(x){console.error(d.name,x);fehltHier(z,d,x)}finally{z.arbeit--;angekommen(z)}}
  // Sagt die Post nichts, sagen es vielleicht die Planköpfe.
  if(z.weg)return loesche(z);if(!z.disziplin)absender(z,[],[...z.inhalt.plaene.map(p=>({name:p.name,ecke:p.ecke})),...z.inhalt.unterlagen.map(u=>({name:u.name}))]);if(e===z){geaendert();void pruefeAlle()}
});
function absender(z,mails,dateien){
  const w=E.absender({mails,dateien,kreis:kreis(),frueher:eingetragen(),eigene:c.meineMail}),m=w.mail;
  if(m){const t=E.nurOben(m.text).slice(0,20000);if(z.inhalt.mail){if(!s(z.inhalt.mail.text).includes(t))z.inhalt.mail={...z.inhalt.mail,text:[z.inhalt.mail.text,t].filter(Boolean).join('\n\n')}}else{z.inhalt.mail={betreff:s(m.betreff).slice(0,300),datum:s(m.datum)||heute(),zeit:s(m.zeit),text:t};if(m.datum&&m.datum<=heute())z.datum=m.datum}}
  if(!z.optionen.vonHand){if(w.von.name||w.von.email||!z.von.email)z.von={...z.von,...Object.fromEntries(Object.entries(w.von).filter(([,v])=>v)),...(w.rolle?{rolle:w.rolle}:{})};if(w.disziplin&&(!z.disziplin||w.sicher))z.disziplin=w.disziplin}
}
// Eine Austauschdatei gehört zu dem Plan gleichen Namens, sonst zu den Unterlagen. Dieselbe noch einmal ersetzt die alte, auch im Desktop.
function einordnen(z,x){
  const ersetzt=l=>{for(const d of l)if(d.datei_id!==x.datei_id)void D.entfernen(sb,d).catch(()=>{})};
  if(A.artDerDatei(x.name)==='austausch'){const p=z.inhalt.plaene.find(q=>!q.liest&&E.stamm(q.name)===E.stamm(x.name));if(p){const l=p.austausch||[],alt=l.filter(d=>A.endung(d.name)===A.endung(x.name));p.austausch=[...l.filter(d=>!alt.includes(d)),x];ersetzt(alt);return}}
  const alt=z.inhalt.unterlagen.filter(u=>u.name===x.name&&u.ordner===x.ordner);z.inhalt.unterlagen=[...z.inhalt.unterlagen.filter(u=>!alt.includes(u)),x];ersetzt(alt);
}
async function liesPdf(z,p,d,f,ord){
  let abgelegt=null,erste=true,seiten=1;const ab=async()=>abgelegt||(abgelegt=await D.ablegen({sb,ich:c.ich,projekt:PROJEKT,ordnerId:ord,blob:f,name:d.name,meta:{eingang:z.id}}));
  seiten=await D.blaetter(f,async b=>{
    const g=E.fremdPlan({...b,name:d.name});if(!E.istPlan(b,g))return !erste;const [gross,klein]=await D.vorschau(await b.bild()),dt=await ab(),v=await D.vorschauAblegen({sb,ich:c.ich,projekt:PROJEKT,gross,klein,name:d.name+(b.seiten>1?'-'+b.seite:'')}),neu={id:erste?p.id:neueId(),name:d.name,datei_id:dt.id,pfad:dt.pfad,vorschau_pfad:v,groesse:d.bytes.length,seite:b.seite,seiten:b.seiten,klein:URL.createObjectURL(klein),...(d.ordner?{ordner:d.ordner}:{}),...g};
    const alt=z.inhalt.plaene.find(q=>q!==p&&!q.liest&&q.name===d.name&&q.seite===b.seite&&q.datei_id!==dt.id);if(alt){if(alt.austausch?.length)neu.austausch=alt.austausch;z.inhalt.plaene=z.inhalt.plaene.filter(q=>q!==alt);if(!z.inhalt.plaene.some(q=>q.datei_id===alt.datei_id))void D.entfernen(sb,alt).catch(()=>{})}
    if(erste){Object.keys(p).forEach(k=>delete p[k]);Object.assign(p,neu);erste=false}else z.inhalt.plaene.push(neu);if(e===z)male();return true;
  },{kennungen:c.kennungen()});
  if(erste){const dt=await ab();z.inhalt.plaene=z.inhalt.plaene.filter(q=>q!==p);einordnen(z,{id:p.id,name:d.name,datei_id:dt.id,pfad:dt.pfad,groesse:d.bytes.length,seiten,...(d.ordner?{ordner:d.ordner}:{})})}
}

// ---------- Vergleichen und auf unseren Plan legen: im Hintergrund, einer nach dem anderen ----------
let werk=null,nr=0;const offen=new Map();
function rechne(was,daten){
  if(!werk){werk=new Worker('./plan-lage.js?v=1');werk.onmessage=m=>{const q=offen.get(m.data.nr);offen.delete(m.data.nr);m.data.fehler?q?.[1](Error(m.data.fehler)):q?.[0](m.data.wert)};werk.onerror=x=>{for(const q of offen.values())q[1](Error(x.message||'Das Rechnen ging nicht.'));offen.clear();werk=null}}
  return new Promise((ok,nein)=>{const n=++nr;offen.set(n,[ok,nein]);werk.postMessage({nr:n,was,...daten})});
}
const blattCache=new Map();
async function blattVon(datei_id,seite=1){
  const k=datei_id+'#'+seite;if(!blattCache.has(k)){while(blattCache.size>5)blattCache.delete(blattCache.keys().next().value);const w=(async()=>{const f=await D.laden(sb,datei_id),r=await D.lies(f.blob,{seite});return {...r,mm:r.breite/72*25.4,m:+(/1\s?:\s?(\d+)/.exec(s(r.kopf.massstab))||[])[1]||0}})();blattCache.set(k,w);w.catch(()=>blattCache.delete(k))}return blattCache.get(k);
}
// So viele Millimeter in Wirklichkeit je Bildpunkt, dass beide Blätter ohne Vergrößern passen und eine Wand noch zu sehen ist
const jePunkt=l=>Math.max(...l.map(([b,m])=>Math.max(b.mm*m/2700,m*.4))),grau=(b,m,z)=>D.inGrau(b.bild,Math.round(b.mm*m/z));
const mitText=u=>u.fassungen.slice(0,4).map(f=>f.datei_id).join(',');
async function legeAuf(p,U){
  let l=E.kandidaten(p,U);const mit=l.map(mitText).join('|'),nichts={stand:'',mit};if(!l.length)return nichts;const ihr=await blattVon(p.datei_id,p.seite),neu=await Promise.all(l.map(u=>blattVon(u.fassungen[0].datei_id))),m0=neu[0].m||100,eigen=+(/1\s?:\s?(\d+)/.exec(s(p.massstab))||[])[1]||0;
  for(const m of eigen?[eigen]:[m0,...[50,100,200].filter(x=>x!==m0)]){
    const z=jePunkt([[ihr,m],...neu.map(b=>[b,b.m||m0])]),bild=grau(ihr,m,z);let r=await rechne('finde',{unsere:neu.map(b=>({fassungen:[grau(b,b.m||m0,z)]})),ihr:bild});if(!r||!p.geschoss&&r.deckung<.7)continue;const u=l[r.plan],fs=u.fassungen.slice(0,4);
    if(fs.length>1){const alle=[neu[r.plan]];for(const f of fs.slice(1))alle.push(await blattVon(f.datei_id));const q=await rechne('finde',{unsere:[{fassungen:alle.map(b=>grau(b,b.m||m0,z))}],ihr:bild});if(q)r={...q,plan:r.plan}}
    return {schluessel:u.titel,stand:r.stand,auf:r.auf,datei:u.fassungen[r.auf]?.datei_id||null,dx:r.dx,dy:r.dy,dreh:r.dreh,z,m,mu:neu[r.plan].m||m0,mit};
  }
  return nichts;
}
let prueft=false;
async function pruefeAlle(){
  if(prueft||!e)return;prueft=true;const z=e,fertig=new Set();
  try{for(;;){
    if(e!==z||z.status==='eingegangen')break;const x=stand(),p=x.plaene.find(q=>!fertig.has(q.id)&&(q.vorher?.datei_id&&q.lage!=='zurueck'&&q.vergleich?.mit!==q.vorher.datei_id||E.kandidaten(q,x.unsere).length&&q.lage3?.mit!==E.kandidaten(q,x.unsere).map(mitText).join('|')));if(!p)break;fertig.add(p.id);const roh=z.inhalt.plaene.find(q=>q.id===p.id);
    try{if(p.vorher?.datei_id&&p.lage!=='zurueck'&&p.vergleich?.mit!==p.vorher.datei_id){geht='«'+p.titel+'» wird mit der letzten Fassung verglichen …';male();const [a,b]=[await blattVon(p.vorher.datei_id,p.vorher.seite),await blattVon(p.datei_id,p.seite)],v=D.vergleiche({bild:a.bild,raeume:a.raeume},{bild:b.bild,raeume:b.raeume,breite:b.breite});roh.vergleich={mit:p.vorher.datei_id,anders:v.anders,anteil:v.anteil,boxen:v.boxen.slice(0,30),vermerk:v.vermerk}}}catch(q){console.warn('Vergleich',p.name,q)}
    try{if(E.kandidaten(p,x.unsere).length){geht='«'+p.titel+'» wird auf unseren Grundriss gelegt …';male();roh.lage3=await legeAuf(p,x.unsere)}}catch(q){console.warn('Lage',p.name,q)}
    if(e===z)geaendert({neu:false});male();
  }}finally{prueft=false;geht='';male()}
}

// ---------- Große Ansicht: der Plan, auf unserem, zur letzten Fassung ----------
async function blick(p,erst=''){
  if(!p||!await c.insTeam())return;const U=unsere(),u=p.lage3?.schluessel?U.find(q=>q.titel===p.lage3.schluessel):null,g=E.grundlageVon(p,U),alt=p.vorher?.datei_id?p.vorher:null,d=document.createElement('dialog');d.className='aw-blick';const l=[['plan','Plan']];if(u&&p.lage3.z)l.push(['unser','Auf unserem '+u.titel+' '+u.fassungen[0].index]);if(g.stand==='ueberholt'&&p.lage3?.z)l.push(['altunser','Auf '+(g.auf.index||tag(g.auf.datum))]);if(alt)l.push(['alt','Zur letzten Fassung'+(alt.index?' '+alt.index:'')]);
  let art=l.some(q=>q[0]===erst)?erst:u&&p.lage3.z?'unser':alt&&p.lage!=='zurueck'?'alt':'plan';const b={},FUSS={unser:['nur auf unserem gültigen Plan','nur auf seinem Plan'],altunser:['nur auf unserem alten Plan','nur auf seinem Plan'],alt:['nur in der letzten Fassung','nur in der neuen']};
  d.innerHTML='<header><b>'+esc(p.titel)+'</b><span class="aw-stufen">'+(l.length>1?l.map(([k,t])=>knopf(esc(t),'data-b="'+k+'" aria-pressed="'+(k===art)+'"')).join(''):'')+'</span><button type="button" class="btn" data-skizze>Skizzieren</button><button type="button" class="btn" data-zu>Schließen</button></header><div class="aw-flaeche" tabindex="0"><p>wird geladen …</p></div><footer></footer>';document.body.append(d);d.showModal();const fl=d.querySelector('.aw-flaeche'),fu=d.querySelector('footer');d.onclose=()=>d.remove();d.querySelector('[data-zu]').onclick=()=>d.close();d.querySelector('[data-skizze]').onclick=()=>{d.close();c.skizziere(p.datei_id)};
  const auf=async f=>{const o=p.lage3,a=await blattVon(f.datei_id),i=await blattVon(p.datei_id,p.seite),un=grau(a,o.mu,o.z),rgba=await rechne('ueberlagern',{unser:un,ihr:grau(i,o.m,o.z),lage:o}),q=D.leinwand(un.w,un.h);q.getContext('2d').putImageData(new ImageData(rgba,un.w,un.h),0,0);return q};
  const mache={plan:async()=>{const q=(await blattVon(p.datei_id,p.seite)).bild,k=D.leinwand(q.width,q.height);k.getContext('2d').drawImage(q,0,0);return k},unser:()=>auf(u.fassungen[0]),altunser:()=>auf(u.fassungen[g.nr]),alt:async()=>{const v=D.ueberlagert((await blattVon(alt.datei_id,alt.seite)).bild,(await blattVon(p.datei_id,p.seite)).bild);if(!v)throw Error('Das Blatt hat ein anderes Format; übereinander geht es nicht.');return v}};
  const setze=async()=>{const k=art;fu.innerHTML=FUSS[k]?'<span><i class="alt"></i> '+FUSS[k][0]+'</span><span><i class="neu"></i> '+FUSS[k][1]+'</span>'+(k!=='alt'&&g.neu?'<span>Neu bei uns: '+esc(g.neu)+'</span>':'')+(k==='alt'&&p.notiz?'<span>'+esc(p.notiz)+'</span>':''):'';fu.hidden=!FUSS[k];try{b[k]??=await mache[k]();if(k!==art||!d.isConnected)return;fl.replaceChildren(b[k]);c.einpassen(fl,b[k])}catch(q){fl.innerHTML='<p>'+esc(q?.message||q)+'</p>'}};
  d.querySelectorAll('[data-b]').forEach(k=>k.onclick=()=>{art=k.dataset.b;d.querySelectorAll('[data-b]').forEach(q=>q.setAttribute('aria-pressed',String(q===k)));void setze()});await setze();
}
// Das Fenster geht auf, solange der Klick noch gilt; bleibt es leer, geht es wieder zu.
async function dateiOeffnen(u){
  if(!c.imTeam&&!await c.insTeam())return;const t=window.open('','_blank');
  try{
    const f=muss(await sb.from('minds_work_files').select('storage_path').eq('id',u.datei_id).maybeSingle());if(!f)throw Error('«'+u.name+'» liegt nicht mehr im Desktop.');
    const {data}=await sb.storage.from('minds-work').createSignedUrl(f.storage_path,600);if(!data?.signedUrl)throw Error('Die Datei lässt sich nicht öffnen.');if(t)t.location=data.signedUrl;else location.href=data.signedUrl;
  }catch(x){t?.close();throw x}
}

// ---------- Eintragen ----------
// Bis er eingetragen ist, lässt sich auf der Seite nichts anderes anklicken (hinaus).
async function eintragen(kn){
  if(!await c.insTeam())return;const z=e;kn.disabled=true;kn.textContent='Einen Moment …';
  const dann=' Bitte ansehen, dann eintragen.',g=await speichern();if(g==='anders'&&e===z)melde('Jemand hat diesen Eingang inzwischen auch geändert. Jetzt steht beides hier.'+dann,{bleibt:true});
  let gut=g===true&&await frisch(dann)&&e===z;if(gut&&await gibtEsNoch(z)){melde('Eine Datei liegt nicht mehr im Desktop.'+dann,{schlecht:true,bleibt:true});gut=false}
  if(!gut){const k=$('[data-e-eintragen]');if(k){k.disabled=false;k.textContent='Eintragen'}return}
  kn.textContent='Wird eingetragen …';await c.hinaus(()=>eintragenJetzt());
}
async function eintragenJetzt(){
  const x=stand(),t=text(x),z=e;let gerufen=false;
  // Ob er eingetragen ist, sagt die Datenbank, nicht die Verbindung.
  const steht=async()=>(await sb.from('office_eingaenge').select('status').eq('id',z.id).maybeSingle()).data?.status==='eingegangen',fertig=async()=>{await c.laden();await oeffne(z.id);melde('Eingetragen. Jetzt die Antwort schicken.',{bleibt:true})};
  try{
    // Die Karten der Koordination, deren Prüfpunkt der Eingang belegt
    const kr=x.fach&&['arbeitsstand','endstand'].includes(x.stand)?muss(await sb.from('isabella_tasks').select('id,checklist').eq('project_id',PROJEKT).is('archived_at',null).like('metadata->office_planner->>task_code','%.KLA.%').limit(30))||[]:[];
    const beantwortet=x.fragen.filter(f=>x.antworten[f.id]?.ja).map(f=>({id:f.id,antwort:s(x.antworten[f.id].text??f.vorschlag).trim()||'Siehe '+(x.mail?e.optionen.pages?'Nachricht':'E-Mail':'Unterlagen')+' vom '+tag(e.datum)+'.'})),pr=x.pruefen,aufgabe=pr.wer?{titel:x.titel.replace(' · ',', ')+' prüfen',notiz:[e.von.buero&&'Von '+e.von.buero+', eingegangen am '+tag(e.datum)+'.',...x.plaene.map(p=>'– '+p.titel+(p.index?' '+p.index:'')),...x.unterlagen.map(u=>'– '+(u.titel||u.name)),...x.hinweise.map(h=>h.text)].filter(Boolean).join('\n').slice(0,3900),bis:pr.bis||null,wer:pr.wer}:null;
    const punkte=E.belege(kr,x,{liste:c.listen.eingang||[],kreis:kreis()}),p=E.register({...x,beantwortet,aufgabe,punkte});
    // Festgehalten wird, was gerechnet ist: Lage, letzte Fassung und unser Stand stehen danach im Eingang selbst.
    e.antwort={...t,eigen:!!e.antwort.eigen};e.inhalt={...e.inhalt,alles:x.alles,plaene:x.plaene.map(({klein,liest,ecke,...q})=>({...q,vorher:q.vorher?{index:q.vorher.index,eingegangen:q.vorher.eingegangen,datei_id:q.vorher.datei_id,seite:q.vorher.seite}:null,grund:(({stand,titel,auf,gueltig,neu})=>stand?{stand,titel,auf,gueltig,neu}:null)(E.grundlageVon(q,x.unsere))}))};
    const {fehlte,...optionen}=e.optionen;dirty=false;const w=await schreibe(z,{optionen});if(e!==z||z.weg)return;if(w!==true)throw Error(w?'Jemand hat den Eingang gerade geändert. Bitte ansehen und noch einmal eintragen':'Keine Verbindung, bitte noch einmal versuchen');
    if(e.optionen.ordner){const oben=x.fach?await D.ordner(sb,PROJEKT,[...(await D.hatOrdner(sb,PROJEKT,'06 Fachplanung')?['06 Fachplanung']:['Eingang']),E.NAME[e.disziplin]]):await D.hatOrdner(sb,PROJEKT,'09 Schriftverkehr')?await D.ordner(sb,PROJEKT,['09 Schriftverkehr']):null;await D.benennen(sb,e.optionen.ordner,(e.datum+' '+(x.fach?E.STAND[x.stand]||'Eingang':x.titel)).slice(0,90),oben)}
    // Was nach einem Abriss zweimal im Ordner liegt, geht vorher weg: Mit dem Eintragen bleibt jede Datei des Eingangs.
    await D.reste(sb,PROJEKT,{eingang:z.id},dateienVon(z)).catch(()=>{});
    const pg=zuHolen(z);gerufen=true;muss(await N.akt(()=>sb.rpc('office_eingang_eintragen',{p_eingang:z.id,p}),steht));if(pg)void leeren(pg);await fertig();
  }catch(q){
    console.error('Eintragen',q);if(await steht().catch(()=>false))return fertig().catch(()=>melde('Eingetragen. Bitte die Seite neu laden.',{bleibt:true}));
    if(gerufen&&N.riss({error:q}))return melde('Keine Verbindung. Ob der Eingang schon eingetragen ist, zeigt die Seite, sobald sie wieder lädt. Bitte erst neu laden, dann weiter.',{schlecht:true,bleibt:true});
    if(e.optionen.ordner)await D.benennen(sb,e.optionen.ordner,ordnerName(z)).catch(()=>{});melde('Nicht eingetragen: '+(q?.message||q),{schlecht:true,bleibt:true});await c.laden().catch(()=>{});zeige();const k=$('[data-e-eintragen]');if(k){k.disabled=false;k.textContent='Eintragen'}}
}
// Ein Protokoll im Anhang, eine Entscheidung in der Nachricht: ausgewertet wird beides wie ein Gespräch (austausch-besprechung.js).
const auswerten=(datei='')=>{const g=c.gespraechAus(e.id,datei);return knopf(!g?'Auswerten':g.status==='festgehalten'?'Ausgewertet':'Weiter auswerten','data-e-auswerten="'+esc(datei)+'"','btn btn-quiet aw-klein')},HINWEIS='<p class="meta">«Auswerten» bringt in die Listen, was darin entschieden, beantwortet oder vereinbart ist. Vorher sehen Sie es durch.</p>';
function beleg(){
  const pl=e.inhalt.plaene||[],un=e.inhalt.unterlagen||[],n=e.nachweis||{},m=e.inhalt.mail,prot=u=>!!u.datei_id&&window.TBA_BESPRECHUNG.istProtokoll(u.name),reg=[n.liste&&'Liste «Eingang»: '+(n.liste==='neu'?'neue Zeile':'Zeile fortgeschrieben'),n.termin==='abgeschlossen'&&'Terminplan: Vorgang abgeschlossen',n.fragen&&'Fragenliste: '+wahr(n.fragen,'Frage','Fragen')+' beantwortet',n.punkte&&'Planner: '+wahr(n.punkte,'Prüfpunkt','Prüfpunkte')+' belegt',n.aufgabe&&'Planner: Aufgabe zum Prüfen'].filter(Boolean);
  root.innerHTML='<div class="pb-wrap aw-wrap"><button type="button" class="pb-back aw-zurueck" data-uebersicht>‹ Austausch</button><header class="aw-kopf"><div><p class="kicker">Eingang · '+esc(c.projekt.name)+'</p><h1>'+esc(e.titel)+'</h1><p class="aw-unter">'+esc(['Eingegangen am '+tag(e.datum),e.von?.buero||e.von?.name,m?.betreff&&'«'+m.betreff+'»'].filter(Boolean).join(' · '))+'</p></div><div class="aw-knoepfe">'+(c.leitet?knopf('Herausnehmen','data-e-herausnehmen','btn btn-quiet'):'')+'</div></header><p class="aw-melde" data-melde role="status" aria-live="polite"></p>'+c.teamHinweis()+'<div class="aw-spalten"><div class="aw-links">'+(pl.length?'<section class="aw-karte"><h2>'+wahr(pl.length,'Plan','Pläne')+'</h2><ul class="aw-plaene fest">'+pl.map(p=>planHtml(p,p.grund,{fest:true})).join('')+'</ul></section>':'')+(un.length?'<section class="aw-karte"><h2>Unterlagen</h2><ul class="aw-unterlagen">'+un.map(u=>'<li><button type="button" class="aw-link" data-e-datei="'+u.id+'">'+esc(u.titel||u.name)+'</button>'+(prot(u)?auswerten(u.datei_id):'')+'</li>').join('')+'</ul>'+(un.some(prot)?HINWEIS:'')+'</section>':'')+(m?.text?'<section class="aw-karte"><h2>Nachricht'+(m.text.trim().length>40?auswerten():'')+'</h2><p class="aw-mail">'+esc(m.text)+'</p>'+(m.text.trim().length>40&&!un.some(prot)?HINWEIS:'')+'</section>':'')+'</div><div class="aw-rechts"><section class="aw-karte aw-schluss"><h2>Antworten</h2><div class="aw-knoepfe">'+knopf('E-Mail öffnen','data-e-post','btn btn-primary')+knopf('Text kopieren','data-e-kopieren')+'</div><p class="aw-mail"><b>'+esc(e.antwort?.betreff)+'</b></p><p class="aw-mail">'+esc(e.antwort?.text)+'</p></section>'+(reg.length||(e.inhalt.fehlt||[]).length?'<section class="aw-karte"><h2>Eingetragen</h2><ul class="aw-reg">'+reg.map(t=>'<li>'+esc(t)+'</li>').join('')+((e.inhalt.fehlt||[]).length?'<li>Fehlt noch: '+esc(A.aufzaehlen(e.inhalt.fehlt,8))+'</li>':'')+'</ul></section>':'')+'</div></div></div>';
}
const dateienVon=x=>[...new Map([...(x.inhalt.plaene||[]).filter(p=>!p.liest).flatMap(p=>[p,...(p.austausch||[])]),...(x.inhalt.unterlagen||[])].map(q=>[q.datei_id+'|'+(q.vorschau_pfad||''),q])).values()];
async function loesche(x){for(const q of dateienVon(x))await D.entfernen(sb,q).catch(()=>{});if(x.optionen?.ordner&&!(x.arbeit||x.inhalt.plaene.some(p=>p.liest)))await sb.from('minds_work_folders').delete().eq('id',x.optionen.ordner)}
async function verwerfen(){if(!await c.insTeam())return;const n=dateienVon(e).length;if(!await frage('Diesen Eingang verwerfen?','<p>'+(n?wahr(new Set(dateienVon(e).map(q=>q.datei_id)).size,'Datei wird','Dateien werden')+' aus dem Desktop genommen. ':'')+''+(e.optionen.pages?'In Pages steht dann, dass wir es nicht übernommen haben und uns melden.':'Die E-Mail in Ihrem Postfach bleibt, wo sie ist.')+'</p>','Verwerfen'))return;const z=e,pg=beitraege.find(q=>q.id===z.optionen.pages);clearTimeout(uhr);dirty=false;if(pg&&pg.art!=='rueckmeldung')muss(await sb.rpc('office_pages_beitrag_verwerfen',{p_beitrag:pg.id}));muss(await sb.from('office_eingaenge').delete().eq('id',z.id).select('id'));z.weg=true;if(pg)void leeren(pg);await loesche(z);await c.laden();c.uebersicht();melde('Verworfen.')}
async function herausnehmen(){if(!await c.insTeam())return;if(!await frage('Diesen Eingang herausnehmen?','<p>Nur, wenn er falsch ist, zum Beispiel ein anderes Projekt. Seine Dateien werden gelöscht. Was in Liste, Terminplan und Fragen steht, bleibt und muss dort berichtigt werden.</p>','Herausnehmen'))return;const z=e,r=muss(await sb.from('office_eingaenge').delete().eq('id',z.id).select('id'));if(!r?.length){melde('Das kann nur die Projektleitung.',{schlecht:true});return}await loesche(z);await c.laden();c.uebersicht();melde('Herausgenommen.')}

// ---------- Bedienung ----------
const plan=id=>e.inhalt.plaene.find(p=>p.id===id);
root.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  try{
    if(d.eOeffnen){await speichern();await oeffne(d.eOeffnen)}
    else if('eAlle' in d){alleDa=!alleDa;c.uebersicht()}
    else if(d.eNachfragen!==undefined)await nachfragen(d.eNachfragen);
    else if(d.ePages){b.disabled=true;await ausPages(d.ePages);b.disabled=false}
    else if(!e)return;
    else if('eHolen' in d){if(await c.insTeam())await holePages(e)}
    else if('eVerwerfen' in d)await verwerfen();
    else if('eHerausnehmen' in d)await herausnehmen();
    else if(d.eBlick)await blick(e.status==='eingegangen'?plan(d.eBlick):stand().plaene.find(p=>p.id===d.eBlick),d.eArt);
    else if(d.eDatei)await dateiOeffnen(e.inhalt.unterlagen.find(u=>u.id===d.eDatei));
    else if(d.eIndex){const p=plan(d.ePlan);if(p){p.eigen={...p.eigen,index:d.eIndex};geaendert()}}
    else if(d.eNochmal){const q=behalten.get(d.eNochmal);if(q){ordnerLauf.delete(e.id);await packeAus([q],e)}}
    else if(d.eOhne){const q=(e.optionen.fehlte||[]).find(x=>x.id===d.eOhne);if(q){wiederDa(e,new Set([q.name]));geaendert()}}
    else if(d.eGesehen){const h=stand().hinweise[+d.eGesehen];if(h){e.optionen.gesehen=[...(e.optionen.gesehen||[]),h.art+':'+h.plaene.join(',')].slice(-60);geaendert()}}
    else if(d.eHeraus){const p=plan(d.eHeraus),u=e.inhalt.unterlagen.find(x=>x.id===d.eHeraus);if(p){e.inhalt.plaene=e.inhalt.plaene.filter(x=>x!==p);if(!e.inhalt.plaene.some(x=>x.datei_id===p.datei_id))for(const q of [p,...(p.austausch||[])])void D.entfernen(sb,q).catch(()=>{})}if(u){e.inhalt.unterlagen=e.inhalt.unterlagen.filter(x=>x!==u);void D.entfernen(sb,u).catch(()=>{})}geaendert()}
    else if('eAuswerten' in d){b.disabled=true;await c.auswerten(e,d.eAuswerten)}
    else if('eOhnetext' in d){e.inhalt.mail={...e.inhalt.mail,text:''};geaendert()}
    else if(d.eDisziplin)setzeVon(d.eDisziplin);
    else if(d.eStand){e.optionen.stand=d.eStand;geaendert()}
    else if(d.eFehlt){const f=new Set(e.inhalt.fehlt||[]);f.has(d.eFehlt)?f.delete(d.eFehlt):f.add(d.eFehlt);e.inhalt.fehlt=[...f];if(f.size)delete e.inhalt.alles;geaendert()}
    else if('eNeutext' in d){e.antwort={};document.activeElement?.blur();geaendert()}
    else if('eEintragen' in d)await eintragen(b);
    else if('ePost' in d)await c.post({betreff:s(e.antwort?.betreff),text:s(e.antwort?.text),an:s(e.von?.email)});
    else if('eKopieren' in d){await navigator.clipboard.writeText(s(e.antwort?.betreff)+'\n\n'+s(e.antwort?.text));melde('Kopiert.')}
  }catch(q){console.error(q);b.disabled=false;melde(q?.message||'Das hat nicht geklappt.',{schlecht:true})}
});
function setzeVon(k){const q=kreis().find(x=>x.rolle==='auftraggeber'?k==='AG':x.rolle==='behoerde'?k==='BEH':E.code(x.disziplin)===k);e.disziplin=k;e.von={...e.von,rolle:q?.rolle||(k==='AG'?'auftraggeber':k==='BEH'?'behoerde':k==='FIR'?'firma':'fachplaner'),buero:s(q?.buero)||(q?.rolle==='auftraggeber'&&q.name!=='Auftraggeber'?q.name:'')||(e.optionen.vonHand?'':s(e.von.buero))};e.optionen={...e.optionen,vonHand:true};delete e.optionen.stand;geaendert();void pruefeAlle()}
root.addEventListener('input',ev=>{const t=ev.target,d=t.dataset;if(!e||e.status==='eingegangen')return;
  if('eText' in d||'eBetreff' in d){e.antwort={eigen:true,betreff:$('[data-e-betreff]').value,text:$('[data-e-text]').value};geaendert({neu:false})}
  else if('eBuero' in d){e.von={...e.von,buero:t.value.trim()};e.optionen.vonHand=true;geaendert({neu:false})}
  else if(d.eAntwortfeld){const w=e.optionen.antworten||{};e.optionen.antworten={...w,[d.eAntwortfeld]:{ja:true,text:t.value}};geaendert({neu:false})}
});
root.addEventListener('change',ev=>{const t=ev.target,d=t.dataset;
  if('eDateien' in d){void nimm(t.files).catch(q=>melde(q?.message||String(q),{schlecht:true}));t.value='';return}if(!e||e.status==='eingegangen')return;
  if('eAndere' in d&&t.value)setzeVon(t.value);
  else if('eBuero' in d)geaendert();
  else if('eAlles' in d){e.inhalt.alles=t.checked;geaendert()}
  else if(d.eFrage){const w={...(e.optionen.antworten||{})},f=stand().fragen.find(q=>q.id===d.eFrage);if(t.checked)w[d.eFrage]={ja:true,text:w[d.eFrage]?.text??f?.vorschlag??''};else delete w[d.eFrage];e.optionen.antworten=w;geaendert()}
  else if('eWer' in d){e.optionen.pruefen=t.value?{...(e.optionen.pruefen||{}),wer:t.value}:{};geaendert()}
  else if('eBis' in d){e.optionen.pruefen={...(e.optionen.pruefen||{}),bis:t.value};geaendert()}
  else if('eDatum' in d&&t.value){e.datum=t.value;geaendert()}
});
root.addEventListener('submit',ev=>{const f=ev.target.closest('[data-e-mehrform]');if(!f||!e)return;ev.preventDefault();const t=f.t.value.trim();if(!t)return;f.t.blur();e.inhalt.fehlt=[...new Set([...(e.inhalt.fehlt||[]),t])];delete e.inhalt.alles;geaendert()});
return {laden,oeffne,neuOeffnen:()=>e&&oeffne(e.id),nimm,wurf,entwuerfe,kommen,erwartetes,listeHtml,zeichnetAuf,speichern,offen:()=>!!e,entwurfOffen:()=>!!e&&e.status!=='eingegangen',pending:()=>dirty,frisch,arbeitet:laeufe.arbeitet,zuEnde:laeufe.zuEnde,gibtEs:id=>liste.some(x=>x.id===id),schliesse:async()=>{await speichern();e=null},vergiss:()=>{e=null},hat:()=>liste.length>0||wartet().length>0};
};
})();
