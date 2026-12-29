/* TBA Office · Kostenverfolgung (29.12.2026, Claude, Auftrag Gari): die Kosten eines Projekts von der Vergabe bis zur Schlussrechnung. Oben, was das Haus am Ende kostet
   und wie weit es vom Budget weg ist, darunter warum; dann jede Vergabeeinheit mit ihrem Weg vom Budget über LV, Auftrag und Nachträge zur Prognose, und ihre Rechnungen.
   Gerechnet wird in kostenverfolgung-kern.js; eine Rechnung prüft rechnung-seite.js. Budget, LV und Angebote kommen aus der Kostenberechnung und den Vergaben des
   Projekts; hier entstehen nur Aufträge, Nachträge und Rechnungen (office_auftraege, office_nachtraege, office_rechnungen). Beträge sind netto gespeichert. */
(()=>{
'use strict';
const KV=window.TBA_KOSTENVERFOLGUNG,R=window.TBA_KOSTEN_RECHNEN,G=window.TBA_GEWERKE,L=window.TBA_LV,P=window.TBA_PREISSPIEGEL,D=window.TBA_VERGABE_DOKUMENTE,K=window.TBA_KOSTENVERGLEICH,E=window.TBA_KOSTEN_ENTSCHEIDUNGEN,ST=window.TBA_KOSTEN_STAND,BL=window.TBA_KOSTENVERFOLGUNG_BLATT,FE=window.TBA_FENSTER,sb=window.MINDS_SUPABASE;
const root=document.getElementById('kv'),inApp=!!window.WINDOW_NATIVE?.available,params=new URLSearchParams(location.search),UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null,IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug',ANLEITUNG='./anleitung.html?id=kostenverfolgung',MERKE='tba.office.kostenverfolgung.ansicht';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),$=q=>root.querySelector(q);
const heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}),deTag=t=>KV.deTag(s(t).slice(0,10)),muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
let ich='',projekt=null,darf=false,leitet=false,kosten=[],staende=[],katalog=G.index(null),wahl={},budget=null,kobe=null,d={auftraege:[],nachtraege:[],rechnungen:[],vergaben:[],vergleiche:[],zeilen:[]},roh={vergaben:new Map(),vergleiche:new Map()},namen=new Map(),modell=false,x=null,uhr=0,offeneKg=new Set(),alleOffenen=false,laedt=null,nochmal=false;
const ansicht=(()=>{try{return {sicht:'vergabe',brutto:false,...JSON.parse(localStorage.getItem(MERKE)||'{}')}}catch{return {sicht:'vergabe',brutto:false}}})(),merke=()=>{try{localStorage.setItem(MERKE,JSON.stringify(ansicht))}catch{/* nur eine Vorliebe */}};

/* ---------- Zahlen ---------- */
// Gerechnet wird netto; brutto zeigt dieselbe Zahl mit der Umsatzsteuer der Kostenberechnung.
const ust=()=>Number(R.dezimal(kobe?.state.ustProzent??'19')||19),mit=c=>ansicht.brutto?c+KV.prozentVon(c,ust()):c,inEuro=c=>KV.teile(mit(c),100n);
const tausender=n=>(n<0n?'−':'')+s(n<0n?-n:n).replace(/\B(?=(\d{3})+(?!\d))/g,'.'),vz=n=>(n>0n?'+':'')+tausender(n),art=n=>n>0n?'mehr':n<0n?'weniger':'';
const eur=c=>tausender(inEuro(c))+' €',genau=c=>{const m=mit(c),b=m<0n?-m:m,r=b%100n;return (m<0n?'−':'')+tausender(b/100n)+(r?','+s(r).padStart(2,'0'):'')},plus=c=>(c>0n?'+':'')+genau(c);
const wort=(n,e,m)=>n+' '+(n===1?e:m);
/* «419.300», «12.400 + 6.800» → Cent; '' → null; undefined, wenn es keine Zahl ist */
const lies=t=>{const r=R.rechne(t,2);return !r?null:r.fehler?undefined:R.centAusMikro(R.mikro(r.wert))},alsText=c=>c===null||c===undefined?'':(c=>{const b=BigInt(c),a=b<0n?-b:b,r=a%100n;return (b<0n?'-':'')+s(a/100n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(r?','+s(r).padStart(2,'0'):'')})(c);

/* ---------- Laden ---------- */
function fehler(text){root.innerHTML='<div class="kv-seite">'+(IM_REITER?'':'<a class="kv-weg" href="'+(PROJEKT?'./app/#section=work&project='+PROJEKT:'./app/#section=tools')+'">‹ '+(PROJEKT?'Zum Projekt':'Werkzeuge')+'</a>')+'<div class="pb-banner warn">'+esc(text)+'</div></div>'}
function melde(text,schlecht=false){let e=$('[data-melde]');if(!e){e=document.createElement('p');e.className='kv-melde';e.dataset.melde='';e.setAttribute('role','status');root.append(e)}clearTimeout(uhr);e.textContent=text;e.classList.toggle('schlecht',schlecht);if(text)uhr=setTimeout(()=>{e.textContent=''},schlecht?9000:4500)}
async function start(){
  if(!sb)return fehler('Office-Verbindung nicht verfügbar.');if(!PROJEKT)return fehler('Die Kostenverfolgung gehört zu einem Projekt. Bitte dort öffnen: Work, dann «Kostenverfolgung».');
  const {data,error}=await sb.auth.getSession(),session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');return fehler('Bitte in der App anmelden.')}if(IM_REITER)return fehler('Bitte in TBA Office neu anmelden.');location.href='./';return}
  ich=session.user.id;
  try{
    const [mi,pr,te]=await Promise.all([sb.from('office_members').select('user_id,display_name,role,is_active').order('display_name'),sb.from('office_projects').select('id,number,name,status,projektleiter_id').eq('id',PROJEKT).maybeSingle(),
      sb.from('office_project_members').select('user_id').eq('project_id',PROJEKT).eq('user_id',ich).limit(1)]);
    const m=(mi.data||[]).find(q=>q.user_id===ich);if(!m?.is_active)return fehler('Kein Zugriff auf TBA Office.');projekt=pr.data;if(!projekt)return fehler('Dieses Projekt gibt es nicht, oder es fehlt der Zugriff.');
    namen=new Map((mi.data||[]).map(q=>[q.user_id,q.display_name]));leitet=m.role==='admin'||projekt.projektleiter_id===ich;darf=projekt.status==='aktiv';
    // Aufträge und Rechnungen gibt die Datenbank nur dem Projektteam; ohne sie wäre jede Zahl hier falsch.
    if(!te.data?.length&&!leitet)return fehler('Die Kostenverfolgung sieht das Projektteam mit der Projektleitung: Darin stehen Aufträge und Rechnungen.');await laden();
    const v=params.get('vergabe');if(v&&UUID.test(v)&&!location.hash){const e=x?.einheiten.concat(x.neben).find(e=>e.vergabe?.id===v);if(e)history.replaceState(null,'','#'+new URLSearchParams({einheit:e.id}))}
    zeichne();if(params.get('auftrag')==='neu'){const e=einheit(ort().einheit);if(e&&e.auftragNetto===null)void auftragFenster(e)}
  }catch(e){console.error('Kostenverfolgung',e);fehler(e?.message||'Die Kostenverfolgung ist nicht erreichbar.')}
}
async function laden(){
  const eq=q=>q.eq('project_id',PROJEKT),[kb,va,vg,au,na,re,ge,an,dk,mo]=await Promise.all([eq(sb.from('office_kosten_instances').select('id,phase,updated_at,state')).eq('is_archived',false),eq(sb.from('office_vergaben').select('id,titel,ve,updated_at,is_archived,state')),
    eq(sb.from('office_kostenvergleiche').select('id,titel,updated_at,is_archived,state')).order('updated_at',{ascending:false}),eq(sb.from('office_auftraege').select('*')).eq('is_archived',false),eq(sb.from('office_nachtraege').select('*')),
    eq(sb.from('office_rechnungen').select('id,project_id,auftrag_id,art,nr,nummer,datum,eingegangen_am,zeitraum,gefordert_cent,geprueft_cent,einbehalt_cent,skonto_cent,zahlbar_cent,stand,geprueft_am,geprueft_von,bezahlt_am,bezahlt_cent,datei_id,vermerk_id,pruefung,notiz,server_revision')).limit(1000),
    sb.from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge').limit(200),eq(sb.from('office_projekt_angaben').select('schluessel,wert')).in('schluessel',['kostenverfolgung','ort']),
    eq(sb.from('office_projektdokumente').select('id')).eq('art','entscheidungsliste').limit(1),eq(sb.from('minds_work_files').select('id,name,metadata')).like('name','%.ifc%').limit(50)]);
  if(ge.data?.length)katalog=G.index(ge.data);modell=(mo.data||[]).some(f=>f.metadata?.modell===true);
  const angaben=Object.fromEntries((an.data||[]).map(a=>[a.schluessel,a.wert]));wahl=angaben.kostenverfolgung||{};projekt.adresse=s(angaben.ort?.adresse);kosten=KV.welcheKosten(muss(kb)||[],wahl);
  const auf=muss(au)||[],gilt=(r,feld)=>new Map(KV.geltende(muss(r),auf,feld).map(v=>[v.id,v]));roh={vergaben:gilt(va,'vergabe_id'),vergleiche:gilt(vg,'kostenvergleich_id')};
  staende=kosten.length?(muss(await sb.from('office_kosten_versions').select('id,instance_id,label,created_at,abgegeben_am,abgegeben_an,stufe:state->>stufe').in('instance_id',kosten.map(k=>k.id)).order('created_at',{ascending:false}).limit(200))||[]):[];
  kobe=kosten[0]||null;await budgetLaden();
  if(dk.data?.length){const z=await window.TBA_NETZ.alle(()=>sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',dk.data[0].id).order('nr').order('id'));d.zeilen=(z.data||[]).filter(q=>q.daten?.status==='entschieden')}else d.zeilen=[];
  Object.assign(d,{auftraege:auf,nachtraege:muss(na)||[],rechnungen:muss(re)||[]});rechne();
}
async function budgetLaden(){
  const v=KV.welchesBudget(staende,wahl);budget=null;if(!v)return;const {data}=await sb.from('office_kosten_versions').select('id,state').eq('id',v.id).maybeSingle();if(data?.state?.schema===R.SCHEMA)budget={...v,state:data.state};
}
function rechne(){
  if(!kobe||kobe.state?.schema!==R.SCHEMA){x=null;return}
  d.vergaben=[...roh.vergaben.values()].filter(v=>v.state?.lv).map(v=>{try{return KV.ausVergabe(v,{L,P,D})}catch(e){console.warn('Vergabe',e?.message);return null}}).filter(Boolean);
  d.vergleiche=[...roh.vergleiche.values()].map(v=>{try{return KV.ausKostenvergleich(v,{K,R,kobe:kobe.state})}catch(e){console.warn('Kostenvergleich',e?.message);return null}}).filter(Boolean);
  let faelle=[];try{faelle=E.faelle({zeilen:d.zeilen,stand:kobe.state,id:kobe.id,R})}catch(e){console.warn('Entscheidungen',e?.message)}
  x=KV.bilde({budget:budget?.state||null,heute:kobe.state,auftraege:d.auftraege,nachtraege:d.nachtraege,rechnungen:d.rechnungen,vergaben:d.vergaben,vergleiche:d.vergleiche,entscheidungen:faelle,katalog,tag:heute(),R});
}
/* Nach jedem Speichern alles neu holen: Vielleicht hat inzwischen jemand anders etwas eingetragen. Wer fragt, während schon geladen wird, bekommt, was danach gilt. */
function frisch(){
  if(laedt){nochmal=true;return laedt}
  return laedt=(async()=>{try{do{nochmal=false;await laden()}while(nochmal);zeichne()}catch(e){console.warn('Neu laden',e?.message);melde('Das Neueste ließ sich nicht holen.',true)}finally{laedt=null}})();
}

/* ---------- Wo man ist ---------- */
const ort=()=>{const q=new URLSearchParams(location.hash.slice(1));return {einheit:q.get('einheit')||'',rechnung:q.get('rechnung')||'',gewerk:q.get('gewerk')||''}};
const adresse=z=>location.pathname+location.search+(z?'#'+new URLSearchParams(z):'');
function gehe(z,{statt=false}={}){history[statt?'replaceState':'pushState'](null,'',adresse(z));zeichne();scrollTo(0,0);$('h1')?.focus({preventScroll:true})}
const alle=()=>x?[...x.einheiten,...x.neben]:[],einheit=id=>alle().find(e=>e.id===id)||null;
function zeichne(){
  if(!projekt)return;const o=ort(),re=o.rechnung&&d.rechnungen.find(r=>r.id===o.rechnung),e=re?einheit(re.auftrag_id):o.einheit?einheit(o.einheit):o.gewerk?alle().find(e=>e.codes.has(o.gewerk)):null;
  if(!re)RS.weg();if(!x||!x.summe.budget&&!x.summe.prognose&&!d.auftraege.length)return leer();if(re&&e)return RS.zeige(re,e);if(e)return seiteEinheit(e);uebersicht();
}
const kopfWeg=()=>IM_REITER?'':'<a class="kv-weg" href="./app/#section=work&project='+PROJEKT+'">‹ '+esc([projekt.number,projekt.name].filter(Boolean).join(' '))+'</a>',zurueck=(text,z)=>'<button type="button" class="kv-weg" data-kv="gehe" data-ziel="'+esc(new URLSearchParams(z||{}))+'">‹ '+esc(text)+'</button>';
function leer(){
  const satz=kosten.length&&!x?'Die Kostenberechnung dieses Projekts lässt sich nicht lesen.':'Die Kostenverfolgung beginnt mit einer Kostenberechnung: Sie ist das Budget, an dem Angebote, Aufträge und Rechnungen gemessen werden. '+(x?'In der Kostenberechnung dieses Projekts steht noch kein Betrag.':'Dieses Projekt hat noch keine.');
  root.innerHTML='<div class="kv-seite">'+kopfWeg()+'<h1 tabindex="-1">Kostenverfolgung</h1><p class="kv-unter" style="margin-top:14px">'+satz+'</p>'+(kosten.length&&!x?'':'<p style="margin-top:18px"><button type="button" class="btn btn-primary" data-kv="kosten">'+(x?'Zur Kostenberechnung':'Kostenberechnung anlegen')+'</button></p>')+'</div>';
}

/* ---------- Alles zusammen ---------- */
const einheitName=e=>[e.nr,e.titel||(e.kg?'KG '+e.kg+' '+(R.katalogTitel(kobe.state,e.kg)||''):'Ohne Gewerk')].filter(Boolean).join(' ').trim();
const budgetName=()=>budget?ST.stufe(budget.state).name+' vom '+deTag(budget.abgegeben_am||budget.created_at):'Kostenberechnung, wie sie heute steht';
const balken=t=>t===null?'':'<span class="kv-lauf" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,t))+'%"></i></span><em>'+Math.round(t)+' %</em>';
/* zeilen: [{html (erste Spalte), id, klasse, budget, prognose, abgerechnet, zeigt}]; die Spalten gehen auf ganze Euro genau auf. */
function tabelle(kopf,zeilen,su,{budgetEuro,prognoseEuro}={}){
  const b=budgetEuro||KV.ganzeEuro(zeilen.map(z=>mit(z.budget)),inEuro(su.budget)),p=prognoseEuro||KV.ganzeEuro(zeilen.map(z=>mit(z.prognose)),inEuro(su.prognose)),zahl=(z,i)=>{const u=p[i]-b[i];return '<td class="weg">'+tausender(b[i])+'</td><td>'+tausender(p[i])+'</td><td class="'+art(u)+'">'+(u?vz(u):'0')+'</td><td class="weg">'+(z.zeigt?balken(KV.inProzent(z.abgerechnet,z.prognose)??0):'')+'</td>'};
  const u=inEuro(su.prognose)-inEuro(su.budget);
  return '<table class="kv-tabelle"><thead><tr><th><span class="kv-vh">'+kopf+'</span></th><th class="weg">Budget</th><th>Prognose</th><th>Unterschied</th><th class="weg">abgerechnet</th></tr></thead><tbody>'+zeilen.map((z,i)=>'<tr'+(z.id?' data-einheit="'+esc(z.id)+'"':'')+(z.klasse?' class="'+z.klasse+'"':'')+'><td>'+z.html+'</td>'+zahl(z,i)+'</tr>').join('')+
    '</tbody><tfoot><tr><td>Zusammen</td><td class="weg">'+tausender(inEuro(su.budget))+'</td><td>'+tausender(inEuro(su.prognose))+'</td><td class="'+art(u)+'">'+(u?vz(u):'0')+'</td><td class="weg">'+(su.abgerechnet?Math.round(KV.inProzent(su.abgerechnet,su.prognose))+' %':'')+'</td></tr></tfoot></table>';
}
function jeVergabe(){
  // Was noch offen ist und kostet, was das Budget sagt, steht in einer Zeile, bis jemand sie aufklappt.
  const ruhig=x.einheiten.filter(e=>e.rest&&!e.delta&&!e.uebrig),zusammen=ruhig.length>2&&!alleOffenen,l=x.einheiten.filter(e=>!zusammen||!ruhig.includes(e)).map(e=>({id:e.id,html:'<button type="button" class="kv-link" data-kv="einheit" data-id="'+esc(e.id)+'">'+esc(einheitName(e))+'</button><small>'+esc(KV.satz(e))+'</small>',budget:e.budget,prognose:e.prognose,abgerechnet:e.abgerechnet,zeigt:e.auftragNetto!==null}));
  const su=f=>ruhig.reduce((n,e)=>n+f(e),0n),n=ruhig.map(e=>einheitName(e).replace(/ \(.*\)$/,''));
  if(zusammen)l.push({html:'<button type="button" class="kv-auf" data-kv="offene" aria-expanded="false">'+ruhig.length+' weitere, noch offen</button><small>'+esc(n.slice(0,4).join(', ')+(n.length>4?' und '+(n.length-4)+' mehr':'')+'; es zählt das Budget')+'</small>',budget:su(e=>e.budget),prognose:su(e=>e.prognose),abgerechnet:0n});
  return tabelle('Vergabeeinheit',l,x.summe)+(alleOffenen&&ruhig.length>2?'<p class="kv-leise klein"><button type="button" class="kv-link" data-kv="offene">Offene zusammenfassen</button></p>':'');
}
function jeKostengruppe(){
  const g=x.gruppen,kinder=k=>[...g.values()].filter(q=>k===null?!q.kg||q.kg.endsWith('00'):k.endsWith('00')?q.kg&&q.kg[0]===k[0]&&q.kg.endsWith('0')&&!q.kg.endsWith('00'):k.endsWith('0')&&q.kg.slice(0,2)===k.slice(0,2)&&!q.kg.endsWith('0')),l=[],b=[],p=[];
  const dazu=(k,tiefe,zb,zp)=>{const q=kinder(k),eb=KV.ganzeEuro(q.map(z=>mit(z.budget)),zb),ep=KV.ganzeEuro(q.map(z=>mit(z.prognose)),zp);
    // Was direkt auf der oberen Kostengruppe steht, bleibt dort; darunter nur, was die Unterteilung kennt.
    q.forEach((z,i)=>{const mehr=z.kg&&kinder(z.kg).length,auf=offeneKg.has(z.kg),t=z.kg?z.kg+' '+(R.katalogTitel(kobe.state,z.kg)||''):'Ohne Kostengruppe';l.push({html:mehr?'<button type="button" class="kv-auf" data-kv="kg" data-id="'+z.kg+'" aria-expanded="'+auf+'">'+esc(t)+'</button>':esc(t),klasse:'e'+tiefe,budget:z.budget,prognose:z.prognose,abgerechnet:z.abgerechnet,zeigt:z.abgerechnet>0n});b.push(eb[i]);p.push(ep[i]);
      if(mehr&&auf){const su=f=>kinder(z.kg).reduce((n,q)=>n+f(q),0n);dazu(z.kg,tiefe+1,su(q=>q.budget)===z.budget?eb[i]:undefined,su(q=>q.prognose)===z.prognose?ep[i]:undefined)}})};
  dazu(null,1,inEuro(x.summe.budget),inEuro(x.summe.prognose));return tabelle('Kostengruppe',l,x.summe,{budgetEuro:b,prognoseEuro:p});
}
const zuTunZeile=t=>{
  const e=t.einheit,wer=esc(einheitName(e)),frist=t.skonto?'mit Skonto bis '+deTag(t.skonto):t.bis?(t.spaet?'war fällig am ':'fällig am ')+deTag(t.bis):'';
  if(t.art==='nachtrag')return '<li><span><button type="button" class="kv-link" data-kv="einheit" data-id="'+esc(e.id)+'">Nachtrag entscheiden</button>: N'+t.nachtrag.nr+' '+esc(t.nachtrag.titel)+', '+wer+'</span><small>'+eur(t.cent)+'</small></li>';
  return '<li><span><button type="button" class="kv-link" data-kv="rechnung" data-id="'+t.rechnung.id+'">'+(t.art==='pruefen'?'Rechnung prüfen':'Zahlung offen')+'</button>: '+esc(KV.rechnungName(t.rechnung))+', '+wer+'</span><small class="'+(t.spaet?'spaet':'')+'">'+(t.zahlen===null?eur(t.cent):tausender(KV.teile(t.zahlen,100n))+' € brutto')+(frist?', '+frist:'')+'</small></li>';
};
function hinweise(){
  const l=[],eck=x.hinweise;for(const h of eck.filter(h=>h.art==='ohne_budget'))l.push('«'+esc(h.titel)+'» zählt noch nicht: '+(h.bei?'Die Positionen dazu stehen schon bei '+esc(h.bei.map(t=>'«'+t+'»').join(' und '))+'.':'In der Kostenberechnung findet sich nichts dazu.')+' <button type="button" class="kv-link" data-kv="einheit" data-id="'+esc(h.einheit)+'">Zuordnen</button>');
  const lu=eck.filter(h=>h.art==='luecke');if(lu.length)l.push('Zu Teilen dieser Angebote steht im Budget nichts: '+lu.map(h=>'<button type="button" class="kv-link" data-kv="einheit" data-id="'+esc(h.einheit)+'">'+esc(h.titel)+'</button>').join(', ')+'. Steht es dort an anderer Stelle, zählt es doppelt, bis es zugeordnet ist.');
  const en=eck.filter(h=>h.art==='entscheidung');if(en.length)l.push(esc(wort(en.length,'Entscheidung','Entscheidungen')+' mit Kosten '+(en.length===1?'ist':'sind')+' noch nicht in der Kostenberechnung: '+en.slice(0,3).map(h=>h.titel||h.nr).join(', ')+'.')+' <button type="button" class="kv-link" data-kv="kosten">Dort einrechnen</button>');
  const o=eck.find(h=>h.art==='ohne_betrag');if(o)l.push(esc(wort(o.zahl,'Position','Positionen')+' der Kostenberechnung '+(o.zahl===1?'hat':'haben')+' noch keinen Betrag; so lange ist die Prognose zu niedrig.')+' <button type="button" class="kv-link" data-kv="kosten">Ansehen</button>');
  if(!budget)l.push('Als Budget gilt die Kostenberechnung, wie sie heute steht. Ein abgegebener Stand hält es fest: So bleibt sichtbar, was sich ändert.');
  return l.length?'<ul class="kv-hinweise">'+l.map(t=>'<li>'+t+'</li>').join('')+'</ul>':'';
}
function uebersicht(){
  const u=x.summe,delta=inEuro(u.prognose)-inEuro(u.budget),ganz=u.prognose>u.budget?u.prognose:u.budget,teil=c=>ganz?Number(c*10000n/ganz)/100:0,ur=KV.ganzeEuro(x.ursachen.map(q=>mit(q.cent)),delta),groesste=x.ursachen.reduce((m,q)=>{const a=q.cent<0n?-q.cent:q.cent;return a>m?a:m},1n);
  const warum=x.ursachen.filter((q,i)=>ur[i]).length?'<h2>'+(delta>0n?'Warum es mehr ist':delta<0n?'Warum es weniger ist':'Was sich aufhebt')+'</h2><ul class="kv-warum">'+x.ursachen.map((q,i)=>'<li><span>'+esc(q.titel)+(q.text?'<small>'+esc(q.text)+'</small>':'')+'</span><div><u class="'+art(q.cent)+'" style="width:'+Number((q.cent<0n?-q.cent:q.cent)*1000n/groesste)/10+'%"></u></div><b>'+vz(ur[i])+' €</b></li>').join('')+'</ul>':'';
  root.innerHTML='<div class="kv-seite">'+kopfWeg()+'<header class="kv-kopf"><div><h1 tabindex="-1">Kostenverfolgung</h1></div><div class="kv-tun"><button type="button" class="btn btn-quiet" data-kv="excel">Excel</button><a class="btn btn-quiet" href="'+ANLEITUNG+'" target="_blank" rel="noopener">Anleitung</a></div></header>'+
    '<p class="kv-gross">'+eur(u.prognose)+'</p><p class="kv-unter">Prognose <button type="button" class="kv-link" data-kv="steuer" title="Mit oder ohne Umsatzsteuer">'+(ansicht.brutto?'brutto':'netto')+'</button>, '+(delta?'<b class="'+art(delta)+'">'+tausender(delta<0n?-delta:delta)+' € '+(delta>0n?'über':'unter')+' dem Budget</b> von ':'<b>genau im Budget</b> von ')+eur(u.budget)+' <span style="white-space:nowrap">('+(darf?'<button type="button" class="kv-link" data-kv="budget">'+esc(budgetName())+'</button>':esc(budgetName()))+')</span></p>'+
    '<div class="kv-balken" role="img" aria-label="'+esc('abgerechnet '+eur(u.abgerechnet)+', beauftragt '+eur(u.beauftragt)+', noch zu vergeben '+eur(u.offen)+', Budget '+eur(u.budget))+'"><div style="width:'+teil(u.prognose)+'%">'+[['kv-voll',u.abgerechnet],['kv-halb',u.beauftragt],['kv-frei',u.offen]].filter(q=>q[1]>0n).map(([k,c])=>'<i class="'+k+'" style="flex:'+Number(c/100n)+' 0 0"></i>').join('')+'</div><span class="kv-strich" style="left:'+teil(u.budget)+'%"></span></div>'+
    '<ul class="kv-legende"><li><i class="kv-voll"></i>abgerechnet <b>'+eur(u.abgerechnet)+'</b></li><li><i class="kv-halb"></i>beauftragt <b>'+eur(u.beauftragt)+'</b></li><li><i class="kv-frei"></i>noch zu vergeben <b>'+eur(u.offen)+'</b></li><li><i class="strich"></i>Budget</li></ul>'+
    (x.zuTun.length?'<ul class="kv-jetzt" aria-label="Was zu tun ist">'+x.zuTun.slice(0,5).map(zuTunZeile).join('')+(x.zuTun.length>5?'<li><small>und '+(x.zuTun.length-5)+' weitere, bei ihren Vergaben</small></li>':'')+'</ul>':'')+warum+
    '<div class="kv-kopf" style="margin-top:36px;align-items:center"><h2 style="margin:0">'+(ansicht.sicht==='kg'?'Kostengruppen':'Vergaben')+'</h2><div class="kv-sicht" role="group" aria-label="Ordnen"><button type="button" data-kv="sicht" data-id="vergabe" aria-pressed="'+(ansicht.sicht!=='kg')+'">Nach Vergabe</button><button type="button" data-kv="sicht" data-id="kg" aria-pressed="'+(ansicht.sicht==='kg')+'">Nach Kostengruppe</button></div></div>'+
    '<div style="margin-top:14px">'+(ansicht.sicht==='kg'?jeKostengruppe():jeVergabe())+'</div>'+(darf?'':'<p class="kv-leise klein">Das Projekt ist abgeschlossen; hier lässt sich nichts mehr ändern.</p>')+(darf&&ansicht.sicht!=='kg'?'<p style="margin:14px 0 0"><button type="button" class="btn" data-kv="neu">Neue Vergabeeinheit</button></p>':'')+hinweise()+'</div>';
}

/* ---------- Eine Vergabeeinheit ---------- */
function kette(e){
  const l=[['Budget',e.budget,budget?'Kostenberechnung':'von heute',''],['LV',e.lv,'vom Büro bepreist',''],e.basis.art==='angebot'||e.basis.art==='vorschlag'?[e.basis.art==='angebot'?'Angebot':'Vorschlag',e.basis.cent,wort(e.basis.n,'Angebot','Angebote'),'']:null,['Auftrag',e.auftrag?.auftrag_cent===null||!e.auftrag?null:BigInt(e.auftrag.auftrag_cent),e.auftrag?.auftrag_am?deTag(e.auftrag.auftrag_am):'','']].filter(q=>q&&q[1]!==null);
  if(e.nachtraege.some(n=>n.zaehlt))l.push(['Nachträge',e.nachtrag,e.offen?(n=>n===1?'einer noch offen':n+' noch offen')(e.nachtraege.filter(n=>n.zaehlt&&n.n.stand!=='beauftragt').length):'beauftragt','plus']);
  const delta=e.prognose-e.budget;
  return '<ol class="kv-kette">'+l.map(([t,c,k,p])=>'<li><span>'+t+'</span><b>'+(p?plus(c):genau(c))+' €</b><small>'+esc(k)+'</small></li>').join('')+'<li class="jetzt"><span>'+(e.fertig?'Abgerechnet':'Prognose')+'</span><b>'+genau(e.prognose)+' €</b><small class="'+art(delta)+'">'+(delta?plus(delta)+' € zum Budget':'wie das Budget')+'</small></li></ol>';
}
const knopfWeg=(was,id,text)=>'<button type="button" class="kv-link" data-kv="'+was+'" data-id="'+esc(id)+'">'+text+'</button>';
function nachtragTabelle(e){
  if(!e.nachtraege.length)return '';const farbe={offen:'mehr',erwartet:'mehr'};
  return '<h2>Nachträge</h2><table class="kv-tabelle"><thead><tr><th><span class="kv-vh">Nachtrag</span></th><th class="weg">Grund</th><th>Betrag</th><th>Stand</th></tr></thead><tbody>'+e.nachtraege.map(({n,cent,ohneBetrag,zaehlt})=>'<tr'+(zaehlt?'':' class="leise"')+'><td>'+(darf?knopfWeg('nachtrag',n.id,'N'+n.nr+' '+esc(n.titel)):'<b>N'+n.nr+' '+esc(n.titel)+'</b>')+(n.text?'<small>'+esc(n.text)+'</small>':'')+'</td>'+
    '<td class="weg"><span class="kv-art">'+KV.GRUND[n.grund]+'</span></td><td>'+(ohneBetrag?'offen':zaehlt?plus(cent):genau(cent))+'</td><td class="'+(farbe[n.stand]||'')+'">'+KV.STAND_NACHTRAG[n.stand]+'<small>'+(n.stand==='abgelehnt'?'zählt nicht':n.stand==='beauftragt'?deTag(n.entschieden_am):'zählt in der Prognose')+'</small></td></tr>').join('')+'</tbody></table>';
}
function rechnungTabelle(e){
  const l=e.rechnungen.zeilen;if(!l.length)return '';const rest=(e.auftragNetto??e.prognose)+(e.offen||0n)-e.abgerechnet;
  return '<h2>Rechnungen</h2><table class="kv-tabelle"><thead><tr><th><span class="kv-vh">Rechnung</span></th><th class="weg">bis dahin geleistet</th><th>diese Rechnung</th><th>Stand</th></tr></thead><tbody>'+l.map(({r,leistung,diese,zaehlt})=>{const f=KV.fristen(r,e.auftrag?.bedingungen),da=r.stand==='offen'||r.stand==='geprueft',spaet=da&&f.faellig<heute();
    return '<tr'+(zaehlt?'':' class="leise"')+'><td>'+knopfWeg('rechnung',r.id,KV.rechnungName(r))+'<small>eingegangen '+deTag(r.eingegangen_am)+'</small></td><td class="weg">'+genau(leistung)+'</td><td>'+(zaehlt?genau(diese):'–')+'</td><td class="'+(r.stand==='offen'||spaet?'mehr':'')+'">'+KV.STAND_RECHNUNG[r.stand]+'<small>'+(r.stand==='bezahlt'?deTag(r.bezahlt_am):da?(spaet?'war fällig ':'fällig ')+deTag(f.faellig):'zählt nicht')+'</small></td></tr>'}).join('')+
    '</tbody>'+(e.fertig?'':'<tfoot><tr><td>'+(rest<0n?'Mehr abgerechnet als beauftragt':'Noch zu leisten')+'</td><td class="weg"></td><td>'+genau(rest<0n?-rest:rest)+'</td><td></td></tr></tfoot>')+'</table>';
}
function positionen(e){
  const l=[...e.positionen].filter(p=>p.von||p.nach||p.c?.ohne).sort((a,b)=>a.kg.localeCompare(b.kg)||(b.nach>a.nach?1:-1)),fremd=e.rest?[]:alle().filter(q=>q!==e&&q.rest).flatMap(q=>q.positionen).filter(p=>p.von||p.nach);
  const dazu=darf&&!e.rest&&fremd.length?'<button type="button" class="kv-link" data-kv="position-dazu">Position dazunehmen</button>':'',luecke=e.luecke?.length?'<p class="kv-leise klein" style="margin:26px 0 0">Angeboten, im Budget steht dazu nichts: '+e.luecke.map(l=>esc(l.titel)+' <span style="white-space:nowrap">('+genau(l.cent)+' €)</span>').join('; ')+'. '+dazu+'</p>':'';
  if(!l.length&&!fremd.length)return luecke;const nr=p=>s((p.c||p.b).p?.titel)||s((p.c||p.b).p?.bauteiltyp)||R.katalogTitel(kobe.state,p.kg)||'Position';
  return luecke+'<details class="kv-mehr"'+(l.length?'':' open')+'><summary>'+(l.length?wort(l.length,'Position','Positionen')+' der Kostenberechnung':'Noch keine Position der Kostenberechnung zugeordnet')+'</summary><ul class="kv-positionen">'+l.map(p=>'<li><span>'+p.kg+'</span><span>'+esc(nr(p))+(p.nach!==p.von?' <small class="kv-leise klein">Budget '+genau(p.von)+' €</small>':'')+'</span><span>'+(p.c?.ohne?'ohne Betrag':genau(p.nach)+' €')+'</span>'+(darf&&!e.rest?knopfWeg('position-weg',p.id,'Nicht hier'):'<span></span>')+'</li>').join('')+'</ul>'+
    (dazu&&!luecke?'<p>'+dazu+'</p>':'')+'</details>';
}
function seiteEinheit(e){
  const a=e.auftrag,ohne=e.auftragNetto===null,gewerk=[...e.codes][0],offen=(q,r)=>q&&!r.get(q.id)?.is_archived,v=offen(e.vergabe,roh.vergaben)?e.vergabe:null,k=offen(e.vergleich,roh.vergleiche)?e.vergleich:null,b=KV.bedingungen(a?.bedingungen),zahlung=[b.einbehalt&&deProzent(b.einbehalt)+' Sicherheitseinbehalt',b.skonto&&b.skonto_tage&&deProzent(b.skonto)+' Skonto binnen '+b.skonto_tage+' Tagen'].filter(Boolean).join(', ');
  root.innerHTML='<div class="kv-seite kv-eine">'+zurueck('Kostenverfolgung')+'<header class="kv-kopf"><div><h1 tabindex="-1">'+esc(einheitName(e))+'</h1><small>'+esc([a?.firma,KV.satz(e)].filter(Boolean).join(' · '))+'</small></div><div class="kv-tun">'+(modell&&gewerk?'<button type="button" class="btn" data-kv="haus" data-id="'+esc(gewerk)+'">Am Haus zeigen</button>':'')+(v?'<button type="button" class="btn btn-quiet" data-kv="vergabe" data-id="'+esc(v.id)+'">Vergabe</button>':'')+(k?'<button type="button" class="btn btn-quiet" data-kv="vergleich" data-id="'+esc(k.id)+'">Kostenvergleich</button>':'')+(darf?'<button type="button" class="btn btn-quiet" data-kv="bearbeiten">Bearbeiten</button>':'')+'</div></header>'+kette(e)+
    (ohne?(darf?'<p style="margin:28px 0 0"><button type="button" class="btn btn-primary" data-kv="auftrag">Auftrag erteilt</button></p>':''):'<p class="kv-leise" style="margin:22px 0 0">'+(zahlung?esc(zahlung)+'. ':'')+(darf?'<button type="button" class="kv-link" data-kv="auftrag">Auftrag ändern</button>':'')+'</p>')+
    nachtragTabelle(e)+rechnungTabelle(e)+(darf&&!ohne?'<div class="kv-tun" style="margin-top:26px">'+(e.rechnungen.schluss?'':'<button type="button" class="btn btn-primary" data-kv="rechnung-neu">Rechnung</button>')+'<button type="button" class="btn" data-kv="nachtrag">Nachtrag</button></div>'+(e.rechnungen.schluss?'':'<p class="kv-leise klein kv-ziehen" style="margin-top:8px">Eine Rechnung lässt sich auch hierher ziehen.</p>'):'')+positionen(e)+'</div>';
}
const deProzent=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:2})+' %';

/* ---------- Fenster mit Feldern ---------- */
/* felder: [{k, name, wert, art: 'text'|'geld'|'tag'|'zahl'|'wahl'|'lang'|'titel'|'haken', liste, breite, dazu, pflicht}] → Werte oder null. Geld kommt als Cent (BigInt) zurück. */
function formular(titel,felder,{knopf='Speichern',weg='',pruefe=null}={}){
  return new Promise(ok=>{
    const q=document.createElement('dialog');q.className='tf-fenster breit kv-form';q.setAttribute('aria-labelledby','kv-form-titel');
    const feld=f=>{const n='name="'+f.k+'"',dazu=f.dazu?'<small>'+esc(f.dazu)+'</small>':'',um=i=>'<label class="tf-feld '+(f.breite||'')+'"><span>'+esc(f.name)+'</span>'+i+dazu+'</label>',w=f.art==='geld'?alsText(f.wert):f.art==='zahl'?s(f.wert).replace('.',','):s(f.wert);
      if(f.art==='titel')return '<h3>'+esc(f.name)+'</h3>';if(f.art==='wahl')return um('<select '+n+'>'+f.liste.map(([k,t])=>'<option value="'+esc(k)+'"'+(s(k)===w?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>');if(f.art==='lang')return um('<textarea '+n+' maxlength="'+(f.max||4000)+'">'+esc(w)+'</textarea>');
      if(f.art==='haken')return '<fieldset class="kv-wahl"><legend>'+esc(f.name)+'</legend>'+f.liste.map(([k,t])=>'<label><input type="checkbox" '+n+' value="'+esc(k)+'"'+(f.wert.includes(k)?' checked':'')+'>'+esc(t)+'</label>').join('')+dazu+'</fieldset>';
      return um('<input '+n+' type="'+(f.art==='tag'?'date':'text')+'" value="'+esc(w)+'"'+(f.art==='geld'||f.art==='zahl'?' inputmode="decimal"':'')+' maxlength="'+(f.max||200)+'" autocomplete="off">')};
    q.innerHTML='<form method="dialog" novalidate><h2 id="kv-form-titel">'+esc(titel)+'</h2><div class="kv-felder">'+felder.map(feld).join('')+'</div><p class="tf-fehler" role="alert" hidden></p><div class="tf-knoepfe">'+(weg?'<button type="button" class="tf-knopf" data-weg style="margin-right:auto">'+esc(weg)+'</button>':'')+'<button type="button" class="tf-knopf" data-nein>Abbrechen</button><button type="submit" class="tf-knopf ja">'+esc(knopf)+'</button></div></form>';
    let r=null;const form=q.querySelector('form'),sage=(t,k)=>{const e=q.querySelector('.tf-fehler');e.textContent=t;e.hidden=!t;const i=k&&form.elements[k];if(i?.focus){i.setAttribute('aria-invalid','true');i.focus()}};
    form.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');sage('')});q.querySelector('[data-nein]').onclick=()=>q.close();q.querySelector('[data-weg]')?.addEventListener('click',()=>{r={weg:true};q.close()});q.addEventListener('close',()=>{ok(r);setTimeout(()=>q.remove(),0)});
    for(const a of ['keydown','keyup','keypress'])q.addEventListener(a,e=>e.stopPropagation());
    form.addEventListener('submit',e=>{
      e.preventDefault();const w={};
      for(const f of felder){if(!f.k)continue;const el=form.elements[f.k];if(f.art==='haken'){w[f.k]=[...q.querySelectorAll('input[name="'+f.k+'"]:checked')].map(i=>i.value);continue}const t=s(el.value).trim();
        if(f.art==='geld'){const c=lies(t);if(c===undefined)return sage('«'+t+'» ist kein Betrag.',f.k);w[f.k]=c}else if(f.art==='zahl'){const n=t?Number(t.replace(/[%\s]/g,'').replace(',','.')):null;if(n!==null&&!Number.isFinite(n))return sage('«'+t+'» ist keine Zahl.',f.k);w[f.k]=n}else w[f.k]=t;
        if(f.pflicht&&(w[f.k]===''||w[f.k]===null))return sage((f.name||'Dieses Feld')+' fehlt noch.',f.k)}
      const g=pruefe?.(w);if(g)return sage(g[0],g[1]);r=w;q.close();
    });
    document.body.append(q);q.showModal();const e=form.querySelector('input:not([type=checkbox]),select');if(matchMedia('(pointer:fine)').matches)e?.focus();
  });
}

/* ---------- Speichern ---------- */
const TEAM='Das darf nur das Projektteam.',grund=e=>/row-level security|42501/.test(s(e?.message)+s(e?.code))?TEAM:/duplicate key|23505/.test(s(e?.message)+s(e?.code))?'Diese Nummer gibt es schon.':s(e?.message)||'Das Speichern ging nicht.';
/* Eine Zeile ändern, wenn sie noch so ist, wie sie hier steht. → die neue Zeile, oder null, wenn jemand schneller war */
async function schreibe(tabelle,zeile,neu){
  const {data,error}=await sb.from(tabelle).update(neu).eq('id',zeile.id).eq('server_revision',zeile.server_revision).select('id,server_revision');if(error)throw error;
  if(!data?.length){await frisch();melde('Inzwischen hat jemand anders das geändert. Hier steht jetzt der neue Stand.',true);return null}return data[0];
}
const tu=async f=>{try{return await f()}catch(e){console.warn('Kostenverfolgung',e?.message||e);melde(grund(e),true);return null}};
/* Die Zeile einer Einheit: Es gibt sie erst, wenn es etwas zu ihr festzuhalten gibt. */
async function zeileFuer(e,mehr={}){
  if(e.auftrag){if(Object.keys(mehr).length&&!await schreibe('office_auftraege',e.auftrag,mehr))return null;return e.auftrag.id}
  const {data,error}=await sb.from('office_auftraege').insert({project_id:PROJEKT,vergabe_id:e.vergabe?.id||null,kostenvergleich_id:e.vergabe?null:e.vergleich?.id||null,nr:e.nr.slice(0,20),titel:(e.titel||einheitName(e)).slice(0,160),gewerke:e.genau||e.vergabe?.gewerke.length?[]:[...e.codes],created_by:ich,...mehr}).select('id').single();if(error)throw error;return data.id;
}
const alsZahl=c=>c===null||c===undefined?null:Number(c);
async function auftragFenster(e){
  const a=e.auftrag,neu=e.auftragNetto===null,v=e.vergabe,k=e.vergleich,vor=v?.vorschlag||k?.vorschlag,b=neu&&!a?.bedingungen?.ust?{...KV.bedingungen({}),...(a?.bedingungen||{})}:KV.bedingungen(a?.bedingungen),leerNull=n=>n||'';
  const w=await formular(neu?'Auftrag erteilt':'Auftrag ändern',[{k:'firma',name:'Firma',wert:a?.firma||vor?.firma||'',max:160,pflicht:true},{k:'cent',name:'Auftragssumme netto',art:'geld',wert:neu?(vor?.cent??null):a.auftrag_cent,breite:'halb',pflicht:true,dazu:neu&&vor?(v?.vorschlag?'aus der Vergabe':'aus dem Kostenvergleich')+', nach Abzug des Nachlasses':''},{k:'am',name:'Auftrag vom',art:'tag',wert:a?.auftrag_am||v?.auftragAm||heute(),breite:'halb',pflicht:true},
    {art:'titel',name:'Zahlung laut Vertrag'},{k:'einbehalt',name:'Einbehalt je Abschlag, %',art:'zahl',wert:leerNull(b.einbehalt),breite:'drittel'},{k:'einbehalt_bis',name:'bis % vom Auftrag',art:'zahl',wert:leerNull(b.einbehalt_bis),breite:'drittel'},{k:'einbehalt_schluss',name:'Schlussrechnung, %',art:'zahl',wert:leerNull(b.einbehalt_schluss),breite:'drittel',dazu:'für Mängelansprüche'},
    {k:'skonto',name:'Skonto, %',art:'zahl',wert:leerNull(b.skonto),breite:'halb eng'},{k:'skonto_tage',name:'innerhalb von Tagen',art:'zahl',wert:leerNull(b.skonto_tage),breite:'halb eng'},
    {k:'frist_abschlag',name:'Abschlag fällig, Tage',art:'zahl',wert:b.frist_abschlag,breite:'drittel',dazu:'VOB/B: 21'},{k:'frist_schluss',name:'Schlussrechnung, Tage',art:'zahl',wert:b.frist_schluss,breite:'drittel',dazu:'VOB/B: 30'},{k:'ust',name:'Umsatzsteuer, %',art:'zahl',wert:b.ust,breite:'drittel'}],
    {knopf:neu?'Auftrag festhalten':'Speichern',weg:neu||e.nachtraege.length||e.rechnungen.zeilen.length?'':'Auftrag zurücknehmen',pruefe:w=>w.cent<0n?['Eine Auftragssumme ist nicht negativ.','cent']:w.einbehalt>10?['Mehr als zehn Prozent je Zahlung sieht die VOB/B nicht vor (§ 17 Abs. 6).','einbehalt']:w.skonto&&!w.skonto_tage?['Zum Skonto gehört eine Frist.','skonto_tage']:w.frist_schluss>60?['Mehr als 60 Tage lässt die VOB/B nicht zu (§ 16 Abs. 3).','frist_schluss']:null});
  if(!w)return;if(w.weg)return tu(async()=>{if(!await FE.ja('Auftrag zurücknehmen?',{text:'Firma, Summe und Bedingungen fallen weg. Die Zuordnung zur Kostenberechnung bleibt.',knopf:'Zurücknehmen'}))return;if(await schreibe('office_auftraege',a,{auftrag_cent:null,auftrag_am:null,firma:'',bedingungen:{}}))await frisch()});
  const bed=Object.fromEntries(['einbehalt','einbehalt_bis','einbehalt_schluss','skonto','skonto_tage','frist_abschlag','frist_schluss','ust'].map(k=>[k,w[k]??0]));
  await tu(async()=>{const id=await zeileFuer(e,{firma:w.firma,auftrag_cent:alsZahl(w.cent),auftrag_am:w.am,bedingungen:bed});if(!id)return;await frisch();gehe({einheit:id},{statt:true});melde(neu?'Auftrag festgehalten. Ab jetzt zählt er.':'Gespeichert.')});
}
async function nachtragFenster(e,n=null){
  const naechste=Math.max(0,...e.nachtraege.map(q=>q.n.nr))+1,w=await formular(n?'Nachtrag N'+n.nr:'Nachtrag',[{k:'nr',name:'Nummer',art:'zahl',wert:n?.nr||naechste,breite:'drittel',pflicht:true},{k:'titel',name:'Worum es geht',wert:n?.titel||'',max:200,pflicht:true},{k:'grund',name:'Grund',art:'wahl',wert:n?.grund||'bauherrschaft',liste:Object.entries(KV.GRUND),breite:'halb'},{k:'stand',name:'Stand',art:'wahl',wert:n?.stand||'offen',liste:Object.entries(KV.STAND_NACHTRAG),breite:'halb'},
    {k:'angebot',name:'Betrag der Firma, netto',art:'geld',wert:n?.angebot_cent??null,breite:'halb'},{k:'cent',name:'geprüft oder erwartet',art:'geld',wert:n?.cent??null,breite:'halb',dazu:'leer: wie die Firma'},{k:'eingegangen',name:'Eingegangen am',art:'tag',wert:n?.eingegangen_am||'',breite:'halb'},{k:'entschieden',name:'Entschieden am',art:'tag',wert:n?.entschieden_am||'',breite:'halb'},{k:'text',name:'Notiz',art:'lang',wert:n?.text||'',max:4000}],
    {weg:n&&(['erwartet','offen'].includes(n.stand)||leitet)?'Löschen':'',pruefe:w=>!Number.isInteger(w.nr)||w.nr<1||w.nr>999?['Die Nummer ist eine Zahl von 1 bis 999.','nr']:w.stand==='beauftragt'&&w.cent===null&&w.angebot===null?['Ein beauftragter Nachtrag hat einen Betrag.','angebot']:null});
  if(!w)return;if(w.weg)return tu(async()=>{if(!await FE.ja('Nachtrag N'+n.nr+' löschen?',{knopf:'Löschen',gefahr:true}))return;muss(await sb.from('office_nachtraege').delete().eq('id',n.id));await frisch()});
  const fest=['beauftragt','abgelehnt'].includes(w.stand),zeile={nr:w.nr,titel:w.titel,text:w.text,grund:w.grund,stand:w.stand,angebot_cent:alsZahl(w.angebot),cent:alsZahl(w.cent),eingegangen_am:w.eingegangen||null,entschieden_am:fest?w.entschieden||heute():null};
  await tu(async()=>{if(n){if(!await schreibe('office_nachtraege',n,zeile))return}else muss(await sb.from('office_nachtraege').insert({project_id:PROJEKT,auftrag_id:await zeileFuer(e),created_by:ich,...zeile}));await frisch();melde('Gespeichert.')});
}
async function einheitFenster(e){
  const codes=new Set([...(x?.einheiten||[]).flatMap(q=>q.positionen.map(p=>p.code)),...(e?.codes||[])].filter(Boolean)),liste=katalog.liste().filter(g=>codes.has(g.code)).map(g=>[g.code,g.name.replace(/ \(.*\)$/,'')]),a=e?.auftrag,eigene=e&&!a?.gewerke?.length&&(e.vergabe||e.genau)?[]:[...(e?.codes||[])];
  const w=await formular(e?'Vergabeeinheit':'Neue Vergabeeinheit',[{k:'nr',name:'Nummer',wert:e?.nr||'',max:20,breite:'drittel'},{k:'titel',name:'Name',wert:e?.titel||'',max:160,pflicht:true},{k:'gewerke',name:'Gewerke, die dazugehören',art:'haken',liste,wert:eigene,dazu:e?.genau?'Ohne Haken gilt, was im Kostenvergleich verknüpft ist.':e?.vergabe?'Ohne Haken gelten die Gewerke und Kostengruppen des LV.':'Ihre Positionen in der Kostenberechnung sind das Budget dieser Einheit.'}],
    {weg:a&&a.auftrag_cent===null&&!e.nachtraege.length&&!e.rechnungen.zeilen.length?'Auflösen':''});
  if(!w)return;if(w.weg)return tu(async()=>{muss(await sb.from('office_auftraege').delete().eq('id',a.id));await frisch();gehe(null)});
  await tu(async()=>{const zeile={nr:w.nr,titel:w.titel,gewerke:w.gewerke},id=e?await zeileFuer(e,zeile):muss(await sb.from('office_auftraege').insert({project_id:PROJEKT,created_by:ich,...zeile}).select('id').single()).id;if(!id)return;await frisch();gehe({einheit:id},{statt:!!e})});
}
async function position(e,id,dazu){
  const a=e.auftrag||{positionen_dazu:[],positionen_weg:[]},ohne=l=>l.filter(q=>q!==id),neu=dazu?{positionen_dazu:[...ohne(a.positionen_dazu),id],positionen_weg:ohne(a.positionen_weg)}:{positionen_dazu:ohne(a.positionen_dazu),positionen_weg:[...ohne(a.positionen_weg),id]};
  await tu(async()=>{const z=await zeileFuer(e,neu);if(!z)return;await frisch();gehe({einheit:z},{statt:true});$('.kv-mehr')?.setAttribute('open','')});
}
async function positionDazu(e){
  const l=alle().filter(q=>q!==e&&q.rest).flatMap(q=>q.positionen.filter(p=>p.von||p.nach).map(p=>({id:p.id,name:p.kg+' '+(s((p.c||p.b).p?.titel)||R.katalogTitel(kobe.state,p.kg)||'Position'),dazu:genau(p.nach)+' € · '+einheitName(q)}))),r=await FE.waehle('Welche Position gehört dazu?',l,{knopf:'Dazunehmen'});if(r)await position(e,r.id,true);
}
async function budgetWaehlen(){
  const l=[...staende.filter(v=>v.abgegeben_am),...staende.filter(v=>!v.abgegeben_am)].slice(0,60).map(v=>({id:v.id,name:(ST.STUFEN.find(q=>q.key===v.stufe)||ST.STUFEN[2]).name+' vom '+deTag(v.abgegeben_am||v.created_at),dazu:[v.label,v.abgegeben_am?'abgegeben'+(v.abgegeben_an?' an '+v.abgegeben_an:''):'nur festgehalten'].filter(Boolean).join(' · ')}));
  const r=await FE.waehle('Welcher Stand ist das Budget?',[...l,{id:'heute',name:'Kostenberechnung, wie sie heute steht',dazu:'ändert sich mit ihr'}],{gewaehlt:budget?.id||'heute',knopf:'Als Budget nehmen',text:'Daran wird gemessen, was teurer oder günstiger wird. Es gilt für das ganze Projekt.'});if(!r)return;
  await tu(async()=>{const wert={...wahl,stand:r.id},q=await sb.from('office_projekt_angaben').update({wert,stand:'angegeben',quelle:'person'}).eq('project_id',PROJEKT).eq('schluessel','kostenverfolgung').select('schluessel');if(q.error)throw q.error;if(!q.data?.length)muss(await sb.from('office_projekt_angaben').insert({project_id:PROJEKT,schluessel:'kostenverfolgung',wert,stand:'angegeben',quelle:'person',created_by:ich}));await frisch();melde('Als Budget gilt jetzt: '+budgetName()+'.')});
}

/* ---------- Bedienen ---------- */
const hin=(kind,adr,mehr={})=>{if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind,...mehr},location.origin);else location.href=adr};
const RS=window.TBA_RECHNUNG_SEITE.einrichten({sb,root,projekt:()=>projekt,PROJEKT,ich:()=>ich,darf:()=>darf,leitet:()=>leitet,namen:id=>namen.get(id)||'',einheiten:alle,einheit,einheitName,vergabe:id=>roh.vergaben.get(id),kobe:()=>kobe,modell:()=>modell,rechnungen:()=>d.rechnungen,nachtraege:()=>d.nachtraege,zeileFuer,schreibe,frisch,gehe,melde,tu,muss,formular,hin,zurueck,heute,deTag,grund,esc,s,katalog:()=>katalog});
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-kv]'),t=e.target.closest('tr[data-einheit]');if(!b){if(t&&!e.target.closest('a,button')&&!s(getSelection()))gehe({einheit:t.dataset.einheit});return}
  const id=b.dataset.id,o=ort(),u=o.einheit?einheit(o.einheit):o.gewerk?alle().find(q=>q.codes.has(o.gewerk)):null;
  switch(b.dataset.kv){
    case 'gehe':return gehe(b.dataset.ziel?Object.fromEntries(new URLSearchParams(b.dataset.ziel)):null);case 'einheit':return gehe({einheit:id});case 'rechnung':return gehe({rechnung:id});
    case 'sicht':ansicht.sicht=id;merke();uebersicht();return $('[data-kv=sicht][data-id='+id+']').focus();case 'steuer':ansicht.brutto=!ansicht.brutto;merke();uebersicht();return $('[data-kv=steuer]').focus();
    case 'kg':if(!offeneKg.delete(id))offeneKg.add(id);uebersicht();return $('[data-kv=kg][data-id="'+id+'"]')?.focus();case 'offene':alleOffenen=!alleOffenen;uebersicht();return $('[data-kv=offene]')?.focus();
    case 'budget':return void budgetWaehlen();case 'neu':return void einheitFenster(null);case 'bearbeiten':return void(u&&einheitFenster(u));case 'auftrag':return void(u&&auftragFenster(u));case 'nachtrag':return void(u&&nachtragFenster(u,id?d.nachtraege.find(n=>n.id===id):null));case 'rechnung-neu':return void(u&&RS.neu(u));
    case 'position-weg':return void(u&&position(u,id,false));case 'position-dazu':return void(u&&positionDazu(u));
    case 'excel':return BL.excel({x,projekt,budgetName:budgetName(),katalogTitel:kg=>R.katalogTitel(kobe.state,kg),name:einheitName,heute:heute()});
    case 'kosten':return hin('kosten','./kostenberechnung.html?'+(kobe?'id='+encodeURIComponent(kobe.id):'neu='+encodeURIComponent(PROJEKT)),kobe?{id:kobe.id}:{});case 'vergabe':return hin('vergabe','./lv.html?id='+encodeURIComponent(id),{id});case 'vergleich':return hin('kostenvergleich','./kostenvergleich.html?id='+encodeURIComponent(id),{id});case 'haus':return hin('modell','./modell.html?projekt='+encodeURIComponent(PROJEKT)+'#gewerk='+encodeURIComponent(id),{gewerk:id});
  }
});
// Eine Datei auf die Seite einer Einheit ziehen: ihre nächste Rechnung
for(const a of ['dragover','drop'])root.addEventListener(a,e=>{const o=ort(),u=o.einheit&&einheit(o.einheit);if(!darf||!u||u.auftragNetto===null||u.rechnungen.schluss||!e.dataTransfer?.types?.includes('Files'))return;e.preventDefault();if(a==='drop'&&e.dataTransfer.files.length)void RS.neu(u,e.dataTransfer.files[0])});
addEventListener('popstate',()=>zeichne());
// Work: Es steht nie etwas aus, das nicht gespeichert ist; wer zurückkommt, sieht das Neueste.
window.TBA_OFFICE_TOOL=Object.freeze({kind:'kostenverfolgung',revision:()=>0,pending:()=>RS.ausstehend(),flush:()=>RS.sichern(),arbeitet:()=>RS.arbeitet(),zuEnde:()=>RS.zuEnde(),ziel:async z=>{await frisch();if(z?.vergabe){const e=alle().find(e=>e.vergabe?.id===z.vergabe);if(e){gehe({einheit:e.id});if(z.auftrag&&e.auftragNetto===null)void auftragFenster(e)}}else if(z?.rechnung)gehe({rechnung:z.rechnung});else if(z?.gewerk)gehe({gewerk:z.gewerk})}});
let zuletzt=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&projekt&&Date.now()-zuletzt>60000&&!RS.ausstehend()&&!document.querySelector('dialog[open]')){zuletzt=Date.now();void frisch()}});
void start();
})();
