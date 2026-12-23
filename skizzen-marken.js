/* TBA Office · Skizzenbuch, die Marken (23.12.2026, Claude). Eine Marke zeigt auf eine Stelle und sagt, was dort ist. Im Projekt wird daraus, wenn man
   will, eine Aufgabe im Planner, ein Punkt der Klärungsliste oder eine Frage an die Fachplanung: mit dem Plan darunter und dem Weg zurück an die
   Stelle. Ob sie erledigt ist, steht dort; die Marke liest es nur und wird grün. Marke in der Skizze:
   {a:'m',x,y,nr,t:Text,ref:{art:'aufgabe'|'klaerung'|'frage',id},erledigt}. window.TBA_SKIZZE_MARKEN.neu(tisch). */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,BUCKET='minds-work';
const s=v=>v===undefined||v===null?'':String(v),muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data},tag=i=>/^\d{4}-\d\d-\d\d/.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';
const kurz=(t,n)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};
const heute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const FACH=[['ARCH','Architektur'],['AG','Auftraggeber'],['TWP','Tragwerk'],['HLS','Haustechnik'],['ELT','Elektro'],['BPH','Bauphysik'],['BRS','Brandschutz'],['FRA','Freianlagen'],['VER','Vermessung'],['GEO','Baugrund']],fach=c=>FACH.find(f=>f[0]===c)?.[1]||s(c);
/* Was aus einer Marke werden kann: Name der Wahl, Knopf, wo es danach steht. Die beiden Listen gehören zu projektdokumente-kern.js. */
const ARTEN={aufgabe:{wahl:'Aufgabe',knopf:'Aufgabe anlegen',da:'Steht im Planner, mit dem Ausschnitt.',auf:'Karte öffnen'},klaerung:{wahl:'Klären',knopf:'In die Klärungsliste',da:'Steht in der Klärungsliste.',auf:'In der Liste ansehen',liste:'klaerungsliste',fertig:['gelöst','entfällt'],name:'Klärungsliste',eins:'Punkt'},frage:{wahl:'Frage',knopf:'In die Fragenliste',da:'Steht in der Fragenliste.',auf:'In der Liste ansehen',liste:'fragenliste',fertig:['beantwortet','entfällt'],name:'Fragenliste',eins:'Frage'}};

// Der Plan unter einer Stelle: der oberste, der sie enthält → {nummer,titel,index}
function planUnter(d,p){const l=K.reihe(d).filter(x=>x.a==='u'&&(x.plan||x.nummer)&&K.blattVon(d,x.b)?.da!==0).filter(x=>{const k=K.ausmass(x);return p[0]>=k[0]&&p[0]<=k[2]&&p[1]>=k[1]&&p[1]<=k[3]});const x=l.at(-1);return x?{nummer:s(x.nummer),titel:s(x.name),index:s(x.index)}:null}
const naechste=d=>Math.max(0,...[...d.dinge.values()].filter(x=>x.a==='m').map(x=>Number(x.nr)||0))+1;
// Der Ausschnitt um die Marke: so groß, dass man erkennt, wo es ist
function feldUm(d,x,sicht){const b=Math.min(140,Math.max(46,(sicht[2]-sicht[0])*.62));return [x.x-b/2,x.y-b*.42,x.x+b/2,x.y+b*.33]}

function neu(t){
  const {sb,ich,skizze,esc}=t,stand=new Map(),meine=new Set(),listen={};let team=null,blatt=null,laeuft=null;const gefragt=new Set();
  const marken=()=>[...t.d().dinge.values()].filter(x=>x.a==='m');
  async function leute(){
    if(team)return team;const m=muss(await sb.from('office_project_members').select('user_id').eq('project_id',skizze.project_id))||[],ids=m.map(x=>x.user_id);if(!ids.length)return team=[];
    const n=muss(await sb.from('office_members').select('user_id,display_name').in('user_id',ids))||[];return team=n.map(x=>({id:x.user_id,name:s(x.display_name)})).sort((a,b)=>(b.id===ich)-(a.id===ich)||a.name.localeCompare(b.name,'de'));
  }
  // Was aus den Marken geworden ist. Geschrieben wird nur, was sich geändert hat, damit Bild und PDF dieselbe Farbe zeigen.
  async function frisch(){
    if(!skizze.project_id)return;const l=marken().filter(x=>x.ref?.id);if(!l.length)return;for(const x of l)gefragt.add(x.ref.id);
    try{
      const aufgaben=l.filter(x=>x.ref.art==='aufgabe').map(x=>x.ref.id),zeilen=l.filter(x=>ARTEN[x.ref.art]?.liste),[au,ze]=await Promise.all([aufgaben.length?sb.from('isabella_tasks').select('id,title,due_date,completed_at,archived_at,assignee_person_id').in('id',aufgaben):{data:[]},zeilen.length?sb.from('office_projektdokument_zeilen').select('id,nr,daten').in('id',zeilen.map(x=>x.ref.id)):{data:[]}]);
      if(au.error||ze.error)return;stand.clear();for(const a of au.data||[])stand.set(a.id,{fertig:!!a.completed_at,weg:!!a.archived_at,bis:a.due_date,wer:a.assignee_person_id});
      for(const x of zeilen){const z=(ze.data||[]).find(q=>q.id===x.ref.id),w=z?.daten;if(w)stand.set(z.id,{fertig:ARTEN[x.ref.art].fertig.includes(w.status),status:s(w.status),nr:z.nr,bis:w.frist||w.bis,wer:w.verantwortlich||w.disziplin,antwort:s(w.antwort||w.loesung).trim()})}
      const ops=l.filter(x=>stand.has(x.ref.id)&&!!x.erledigt!==stand.get(x.ref.id).fertig).map(x=>['~',x.i,{erledigt:stand.get(x.ref.id).fertig?1:null}]);if(ops.length)t.leise(ops);
      // Steht das Blatt einer Marke offen, aus der schon etwas geworden ist, zeigt es den neuen Stand; wer noch schreibt oder wählt, wird nicht gestört.
      if(blatt?.b.isConnected&&blatt.jetzt()?.ref)void blatt.male();
    }catch(e){console.warn('Marken',e)}
  }
  // ---------- Das Blatt einer Marke ----------
  function setze(p){const x={i:K.kennung(),a:'m',b:t.aktiv().id,x:K.rund(p[0]),y:K.rund(p[1]),nr:naechste(t.d())};meine.add(x.i);t.tu([['+',x]]);zeige(x.i,{neu:true})}
  // Setzen zwei im selben Augenblick eine Marke, bekommt eine von beiden die nächste Nummer (immer dieselbe, auf jedem Gerät).
  function nummern(){for(const i of meine){const x=t.d().dinge.get(i);if(x&&!x.ref&&marken().some(y=>y.i<i&&Number(y.nr)===Number(x.nr)))t.leise([['~',i,{nr:naechste(t.d())}]])}}
  // Jemand anderes hat eine Marke gesetzt oder etwas daraus gemacht
  function gekommen(){nummern();if(marken().some(x=>x.ref?.id&&!gefragt.has(x.ref.id)))void frisch()}
  const kurzStand=(x,st,wer='')=>{const a=x.ref?.art;if(!a)return '';if(!st)return a==='aufgabe'?'Aufgabe':ARTEN[a]?.name||'';return [a==='aufgabe'?'Aufgabe':ARTEN[a].eins+' '+st.nr,st.weg?'im Archiv':a==='aufgabe'?(st.fertig?'erledigt':'offen'):st.status,wer||(a==='aufgabe'?'':fach(st.wer)),!st.fertig&&st.bis&&'bis '+tag(st.bis)].filter(Boolean).join(' · ')};
  // Alle Marken dieser Skizze: antippen führt hin
  function liste(anker){
    const l=marken().sort((a,b)=>a.nr-b.nr),b=t.auf(anker,`<div class="sz-kopf"><strong>Marken</strong></div>`+(l.length?l.map(x=>`<button type="button" class="sz-zeile" data-m="${esc(x.i)}"><i class="sz-nr${x.erledigt?' fertig':''}">${esc(x.nr)}</i><span>${esc(kurz(x.t,90)||'ohne Text')}<small>${esc(kurzStand(x,stand.get(x.ref?.id)))}</small></span></button>`).join(''):'<p class="sz-hilfe">Auf eine Stelle tippen setzt eine Marke. Im Projekt wird daraus eine Aufgabe, ein Punkt der Klärungsliste oder eine Frage an die Fachplanung.</p>'),{klasse:'sz-markenliste'});
    if(b)b.onclick=e=>{const i=e.target.closest('[data-m]')?.dataset.m;if(!i)return;t.zu();t.hinZu(i);zeige(i)};
  }
  function zeige(id,{neu:frischGesetzt=false}={}){
    const x=t.d().dinge.get(id);if(!x)return;const b=t.blaseBei([x.x,x.y],'sz-marke');if(!b)return;let art=t.merker.lies('marke','notiz');if(!skizze.project_id||!ARTEN[art])art='notiz';
    const jetzt=()=>t.d().dinge.get(id),text=()=>b.querySelector('[data-text]')?.value.trim()||'';
    const merke=()=>{const q=jetzt(),w=text();if(q&&s(q.t)!==w)t.tu([['~',id,{t:w||null}]])};
    // Eine Marke, zu der niemand etwas gesagt hat, bleibt nicht liegen.
    const schluss=()=>{merke();const q=jetzt();if(frischGesetzt&&q&&!s(q.t).trim()&&!q.ref)t.tu([['-',id]])};
    // Was geschrieben wird, bleibt stehen, auch wenn die Namen des Teams erst danach ankommen.
    let lauf=0;
    async function male(){
      const nr=++lauf,r=jetzt()?.ref,st=r&&stand.get(r.id),personen=(r?r.art==='aufgabe'&&st?.wer:art==='aufgabe')?await leute().catch(()=>[]):[],n=personen.find(p=>p.id===st?.wer)?.name||'';
      const q=jetzt();if(!q||!b.isConnected||nr!==lauf)return;const feld=b.querySelector('[data-text]'),w=feld?feld.value:s(q.t),stelle=feld&&document.activeElement===feld?[feld.selectionStart,feld.selectionEnd]:null,bis=b.querySelector('[data-bis]')?.value||'';
      b.innerHTML=`<div class="sz-kopf"><strong>Marke ${esc(q.nr)}</strong><button type="button" class="sz-rot" data-weg>Löschen</button></div><textarea class="pb-input" rows="3" maxlength="1500" placeholder="Was ist hier?" aria-label="Was ist hier?" data-text>${esc(w)}</textarea>`+(r?
        `<p class="sz-hilfe" data-geworden>${esc(kurzStand(q,st,n))}</p>${st?.antwort?`<blockquote>${esc(kurz(st.antwort,600))}</blockquote>`:''}<button type="button" class="btn" data-hin>${esc(ARTEN[r.art]?.auf||'Öffnen')}</button>`:
        skizze.project_id?`<div class="sz-segmente" role="group" aria-label="Daraus wird">${[['notiz','Notiz'],...Object.entries(ARTEN).map(([k,v])=>[k,v.wahl])].map(([k,l])=>`<button type="button" data-art="${k}" aria-pressed="${art===k}">${l}</button>`).join('')}</div>`+(art==='notiz'?'':
          `<div class="sz-felder"><label>${art==='aufgabe'?'Wer':art==='frage'?'An wen':'Wer klärt'}<select class="pb-input" data-wer>${art==='aufgabe'?'<option value="">noch niemand</option>'+personen.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join(''):FACH.filter(([k])=>art!=='frage'||!['ARCH','AG'].includes(k)).map(([k,l])=>`<option value="${k}"${k===t.merker.lies('marke-fach','')?' selected':''}>${esc(l)}</option>`).join('')}</select></label><label>Bis<input class="pb-input" type="date" data-bis min="${heute()}" value="${esc(bis)}"></label></div>`+(art==='klaerung'?'<label class="sz-schalter"><input type="checkbox" data-ag><span>Der Auftraggeber entscheidet</span></label>':'')+
          `<button type="button" class="btn btn-primary" data-los>${esc(ARTEN[art].knopf)}</button>`):'');
      if(stelle){const f=b.querySelector('[data-text]');f.focus();f.setSelectionRange(...stelle)}t.platziere(b);
    }
    blatt={b,male,jetzt};b.schliesst=schluss;b.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'||e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();t.zu()}});void male().then(()=>{if(frischGesetzt)b.querySelector('[data-text]')?.focus()});
    b.onchange=e=>{if(e.target.matches('[data-text]'))merke()};
    b.onclick=async e=>{
      const k=e.target.closest('button');if(!k)return;
      if('weg' in k.dataset){const q=jetzt();b.schliesst=null;t.zu();if(q){t.tu([['-',id]]);t.melde(q.ref?'Die Marke ist weg; '+({aufgabe:'die Aufgabe',frage:'die Frage'}[q.ref.art]||'der Punkt')+' bleibt.':'Marke gelöscht.')}return}
      if(k.dataset.art){art=k.dataset.art;t.merker.schreib('marke',art);merke();void male();return}
      if('hin' in k.dataset){merke();void t.hin(jetzt().ref);return}
      if('los' in k.dataset){
        const w=text();if(!w){t.melde('Bitte sagen, was hier ist.');b.querySelector('[data-text]').focus();return}merke();k.disabled=true;k.textContent='Wird angelegt …';
        const werte={text:w,wer:b.querySelector('[data-wer]')?.value||'',bis:b.querySelector('[data-bis]')?.value||'',ag:!!b.querySelector('[data-ag]')?.checked};
        try{if(art!=='aufgabe')t.merker.schreib('marke-fach',werte.wer);const ref=await(laeuft=art==='aufgabe'?aufgabe(jetzt(),werte):inListe(jetzt(),art,werte));t.leise([['~',id,{ref}]]);await frisch();t.melde(ARTEN[art].da)}
        catch(x){console.warn('Marke',x);t.melde('Das ging nicht: '+s(x.message),{ms:6000});if(b.isConnected)void male()}
      }
    };
  }
  const woher=x=>'Skizze «'+(s(skizze.titel).trim()||'Ohne Titel')+'», Marke '+x.nr;
  // Das Bild der Stelle geht als Anhang mit: Wer die Karte öffnet, sieht, worum es geht, auch ohne die Skizze.
  async function ausschnitt(x){const b=M.bild(t.d(),{lang:1100,feld:feldUm(t.d(),x,t.sicht()),bilder:q=>t.lager.bilder(q)}).bild;return new Promise((ok,nein)=>b.toBlob(f=>f?ok(f):nein(Error('kein Bild')),'image/jpeg',.86))}
  async function aufgabe(x,{text,wer,bis}){
    const plan=planUnter(t.d(),[x.x,x.y]),id=window.TBA_NETZ?.neueId?.()||crypto.randomUUID();
    const zeile={id,user_id:ich,project_id:skizze.project_id,title:kurz(text,190),notes:[text.length>190?text:'',plan&&'Plan: '+[plan.nummer||plan.titel,plan.index&&'Index '+plan.index].filter(Boolean).join(', '),'Aus: '+woher(x)+'.'].filter(Boolean).join('\n').slice(0,3900),due_date:bis||null,work_status:'not_started',assignee_person_id:wer||null,metadata:{source:'skizze',skizze:{id:skizze.id,marke:x.i,nr:x.nr}}};
    muss(await sb.from('isabella_tasks').insert(zeile));
    if(wer){const r=await sb.from('minds_work_task_assignees').insert({task_id:id,person_id:wer,project_id:skizze.project_id,user_id:ich});if(r.error)console.warn('Verantwortlich',r.error.message)}
    // Das Bild ist eine Zugabe: Klappt es nicht, steht die Aufgabe trotzdem.
    try{const f=await ausschnitt(x),pfad=ich+'/'+skizze.project_id+'/tasks/'+id+'/'+Date.now().toString(36)+'-marke-'+x.nr+'.jpg';muss(await sb.storage.from(BUCKET).upload(pfad,f,{contentType:'image/jpeg',upsert:false}));muss(await sb.from('isabella_tasks').update({attachments:[{id:K.kennung(12),name:'Skizze, Marke '+x.nr+'.jpg',path:pfad,mime:'image/jpeg',size:f.size,created_at:new Date().toISOString()}]}).eq('id',id))}catch(e){console.warn('Ausschnitt',e)}
    return {art:'aufgabe',id};
  }
  // Die Liste des Projekts; gibt es sie noch nicht, entsteht sie mit dem ersten Punkt.
  async function dokument(art){
    if(listen[art])return listen[art];const da=()=>sb.from('office_projektdokumente').select('id').eq('project_id',skizze.project_id).eq('art',art).limit(1);let l=muss(await da());
    if(!l?.length){const r=await sb.from('office_projektdokumente').insert({project_id:skizze.project_id,art,owner_id:ich,meta:art==='klaerungsliste'?{runde:'01'}:{}}).select('id').single();l=r.error?muss(await da()):[r.data]}
    if(!l?.length)throw Error('Die Liste ließ sich nicht anlegen.');return listen[art]=l[0].id;
  }
  async function inListe(x,art,w){const z=muss(await sb.from('office_projektdokument_zeilen').insert({dokument_id:await dokument(ARTEN[art].liste),daten:zeileAus(art,{...w,plan:planUnter(t.d(),[x.x,x.y]),woher:woher(x),skizze:{id:skizze.id,marke:x.i,nr:x.nr}})}).select('id').single());return {art,id:z.id}}
  // Für das PDF, das hinausgeht: je Marke mit Text eine Zeile. Wer im Büro was bis wann macht, bleibt im Büro.
  const fuerListe=()=>marken().filter(x=>s(x.t).trim()).sort((a,b)=>a.nr-b.nr).map(x=>({nr:s(x.nr),text:s(x.t).trim(),dazu:x.ref?.art==='aufgabe'?'':kurzStand(x,stand.get(x.ref?.id)),erledigt:!!x.erledigt}));
  // Wer die Skizze schließt, während eine Aufgabe entsteht, wartet kurz: Sonst fehlte der Marke der Weg zu ihr.
  const fertig=async()=>{await Promise.race([Promise.resolve(laeuft).catch(()=>{}),new Promise(ok=>setTimeout(ok,8000))]);await 0};
  return {setze,zeige,frisch,gekommen,liste,fuerListe,fertig,marken,stand};
}
// Die Zeile einer Liste, in ihren Feldern (projektdokumente-kern.js, leereZeile)
function zeileAus(art,{text,wer='',bis='',ag=false,plan=null,woher='',skizze}){
  const p=plan?[plan.nummer,plan.index&&'Index '+plan.index].filter(Boolean).join(' · '):'';
  return art==='frage'?{code:'',disziplin:wer,wer:'Architektur → Fachplanung',thema:plan?.titel||'',frage:text.slice(0,1500),zweck:'',grundlage:p,bis,antwort:'',status:'offen',bemerkung:woher,skizze}:
    {runde:'',erfasst_am:heute(),disziplinen:wer?[wer]:[],ort:plan?.titel||'',plan:p,sachverhalt:text.slice(0,1500),loesung:'',verantwortlich:wer,frist:bis,status:'offen',ag:ag?'ja':'nein',folgen:'',erledigt_am:'',protokoll:woher,skizze};
}
window.TBA_SKIZZE_MARKEN=Object.freeze({neu,planUnter,naechste,feldUm,zeileAus,FACH,ARTEN});
})();
