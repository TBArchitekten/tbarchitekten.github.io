/* TBA Office · Skizzenbuch, eine Unterlage aussuchen (23.12.2026, Claude): ein Foto oder eine Datei vom Gerät, ein Plan des Projekts in seinem
   letzten Index oder eine Datei aus dem Desktop. Nichts wird kopiert, was schon im Office liegt. window.TBA_SKIZZE_AUSWAHL.waehle(…). */
(()=>{
'use strict';
const s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),tag=t=>s(t).slice(0,10).split('-').reverse().join('.');
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};
/* Die Pläne eines Projekts, je Plan der letzte Index. Quellen: Ausgaben des Austauschs, Pages, dann PDF im Desktop mit einer Plannummer im Namen. */
function plaeneAus({ausgaben=[],indizes=[],pages=[],dateien=[]}){
  const m=new Map(),P=window.TBA_PLANKOPF,rang=x=>P?.indexRang?P.indexRang(x):0,da=new Set(dateien.map(f=>f.id));
  const dazu=x=>{if(!x.datei_id)return;const k=(s(x.nummer)||s(x.titel)).toLowerCase().replace(/[\s_-]+/g,'');if(!k)return;const v=m.get(k);if(!v||s(x.datum)>s(v.datum)||s(x.datum)===s(v.datum)&&rang(x.index)>rang(v.index))m.set(k,{...v,...x})};
  for(const a of ausgaben)for(const p of a.inhalt?.plaene||[])dazu({datei_id:p.datei_id,name:p.name,nummer:s(p.nummer),titel:s(p.titel)||s(p.name),index:s(p.index),massstab:s(p.massstab),datum:s(a.datum||a.created_at).slice(0,10),bild:p.vorschau_pfad||'',woher:a.status==='ausgegeben'?'Ausgabe':'in Vorbereitung'});
  const pl=new Map(pages.map(p=>[p.id,p]));for(const i of indizes){const p=pl.get(i.plan_id);if(p)dazu({datei_id:i.datei_id,name:'',nummer:s(p.nummer),titel:s(p.titel),index:s(i.index_bez),massstab:s(p.massstab),datum:s(i.created_at).slice(0,10),bild:i.vorschau_pfad||'',woher:'Pages'})}
  const PN=window.TBA_PLANNAME,schon=new Set([...m.values()].map(x=>x.datei_id));
  for(const f of dateien){if(schon.has(f.id)||!/\.pdf$/i.test(f.name))continue;let n=null;try{n=PN?.lesen?.(f.name)}catch{}if(n?.nummer)dazu({datei_id:f.id,name:f.name,nummer:s(n.nummer),titel:s(n.titel||n.inhalt)||f.name.replace(/\.pdf$/i,''),index:s(n.index),massstab:'',datum:s(f.created_at).slice(0,10),bild:'',woher:'Desktop'})}
  return [...m.values()].filter(x=>!dateien.length||da.has(x.datei_id)||x.woher!=='Desktop').sort((a,b)=>(a.nummer||'~').localeCompare(b.nummer||'~','de',{numeric:true})||a.titel.localeCompare(b.titel,'de'));
}
async function lade(sb,projekt){
  const still=p=>p.then(r=>r.error?[]:r.data||[]).catch(()=>[]);
  const [ausgaben,indizes,pages,dateien,ordner]=await Promise.all([
    still(sb.from('office_ausgaben').select('id,status,datum,created_at,inhalt').eq('project_id',projekt).order('created_at',{ascending:false}).limit(80)),
    still(sb.from('office_pages_plan_indizes').select('plan_id,index_bez,datei_id,vorschau_pfad,created_at').eq('project_id',projekt).order('created_at',{ascending:false}).limit(600)),
    still(sb.from('office_pages_plaene').select('id,nummer,titel,massstab').eq('project_id',projekt).limit(600)),
    still(sb.from('minds_work_files').select('id,name,mime_type,size_bytes,folder_id,created_at,metadata').eq('project_id',projekt).order('created_at',{ascending:false}).limit(1000)),
    still(sb.from('minds_work_folders').select('id,name').eq('project_id',projekt).limit(1000))
  ]);
  const U=window.TBA_SKIZZE_UNTERLAGE,brauchbar=dateien.filter(f=>U.istPdf({type:f.mime_type,name:f.name})||U.istBild({type:f.mime_type,name:f.name})),wo=new Map(ordner.map(o=>[o.id,o.name]));
  return {plaene:plaeneAus({ausgaben,indizes,pages,dateien:brauchbar}),dateien:brauchbar.map(f=>({...f,ordner:wo.get(f.folder_id)||'Desktop'}))};
}
let gemerkt=null; // je Projekt einmal geholt, eine Minute lang
/* → {dateien:[File]} vom Gerät, {datei_id,plan} aus dem Office, {lageplan:true} aus der Machbarkeit oder null */
function waehle({sb,projekt,dialog}){
  const gross=matchMedia('(pointer:coarse)').matches,d=dialog(`<div class="sz-wahlkopf"><h2>Worauf zeichnen?</h2><button type="button" class="sz-schliessen" data-nein aria-label="Schließen">×</button></div>
    <div class="sz-quellen">${gross?`<label class="btn">Foto aufnehmen<input type="file" accept="image/*" capture="environment" hidden data-geraet></label>`:''}<label class="btn">Bild oder PDF vom Gerät<input type="file" accept="image/*,.heic,.heif,application/pdf,.pdf" multiple hidden data-geraet></label>${projekt?'<button type="button" class="btn" data-lageplan>Lageplan der Machbarkeit</button>':''}<button type="button" class="btn" data-ablage hidden>Aus der Zwischenablage</button></div>
    ${projekt?`<div class="sz-reiter" role="tablist"><button type="button" role="tab" data-r="plaene" aria-selected="true">Pläne</button><button type="button" role="tab" data-r="dateien" aria-selected="false">Dateien im Desktop</button></div><input class="pb-input sz-suche" type="search" placeholder="Nummer oder Name" aria-label="Suchen" data-suche><div class="sz-funde" data-funde><p class="meta">Pläne werden geholt …</p></div>`:'<p class="sz-hilfe">Eigene Skizzen gehören nur Ihnen. Pläne und Dateien eines Projekts finden Sie im Skizzenbuch dieses Projekts.</p>'}`,{breit:true});
  return new Promise(ok=>{
    d.addEventListener('close',()=>ok(d.wert||null));const fertig=w=>{d.wert=w;d.close()},lp=d.querySelector('[data-lageplan]');if(lp)lp.onclick=()=>fertig({lageplan:true});
    d.querySelectorAll('[data-geraet]').forEach(i=>i.onchange=()=>{if(i.files.length)fertig({dateien:[...i.files]})});
    const z=d.querySelector('[data-ablage]');if(navigator.clipboard?.read){z.hidden=false;z.onclick=async()=>{try{for(const x of await navigator.clipboard.read()){const t=x.types.find(q=>q.startsWith('image/'));if(t)return fertig({dateien:[new File([await x.getType(t)],'Zwischenablage.'+t.split('/')[1],{type:t})]})}z.textContent='In der Zwischenablage liegt kein Bild'}catch{z.textContent='Die Zwischenablage ließ sich nicht lesen'}}}
    if(!projekt)return;
    let reiter='plaene',alle=null,bilder=new Map();const funde=d.querySelector('[data-funde]'),suche=d.querySelector('[data-suche]');
    const zeig=()=>{
      if(!alle)return;const q=suche.value.toLowerCase().trim().split(/\s+/).filter(Boolean),passt=t=>q.every(w=>t.toLowerCase().includes(w));
      if(reiter==='plaene'){const l=alle.plaene.filter(p=>passt([p.nummer,p.titel,p.index].join(' '))).slice(0,120);
        funde.innerHTML=l.length?'<div class="sz-planliste">'+l.map(p=>`<button type="button" data-plan="${esc(p.datei_id)}"><span class="sz-planbild">${bilder.get(p.bild)?`<img alt="" loading="lazy" src="${esc(bilder.get(p.bild))}">`:'<i>PDF</i>'}</span><strong>${esc(p.nummer||p.titel)}</strong><span>${esc(p.nummer?p.titel:'')}</span><small>${[p.index&&'Index '+esc(p.index),p.massstab&&esc(p.massstab),tag(p.datum)].filter(Boolean).join(' · ')}</small></button>`).join('')+'</div>':`<p class="meta">${alle.plaene.length?'Nichts gefunden.':'Für dieses Projekt sind noch keine Pläne ausgegeben. Unter «Dateien im Desktop» finden Sie jedes PDF.'}</p>`}
      else{const l=alle.dateien.filter(f=>passt(f.name+' '+f.ordner)).slice(0,150);funde.innerHTML=l.length?'<ul class="sz-dateiliste">'+l.map(f=>`<li><button type="button" data-datei="${esc(f.id)}"><strong>${esc(f.name)}</strong><small>${esc(f.ordner)} · ${tag(f.created_at)}</small></button></li>`).join('')+'</ul>':'<p class="meta">Nichts gefunden.</p>'}
    };
    d.querySelector('.sz-reiter').onclick=e=>{const t=e.target.closest('[data-r]');if(!t)return;reiter=t.dataset.r;d.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-selected',b===t));zeig()};suche.oninput=zeig;
    funde.onclick=e=>{const p=e.target.closest('[data-plan]'),f=e.target.closest('[data-datei]');if(p){const x=alle.plaene.find(q=>q.datei_id===p.dataset.plan);fertig({datei_id:x.datei_id,plan:x})}if(f){const x=alle.dateien.find(q=>q.id===f.dataset.datei);fertig({datei_id:x.id,plan:{name:x.name}})}};
    (async()=>{
      if(!gemerkt||gemerkt.projekt!==projekt.id||Date.now()-gemerkt.wann>60000)gemerkt={projekt:projekt.id,wann:Date.now(),...await lade(sb,projekt.id)};alle=gemerkt;if(!alle.plaene.length&&alle.dateien.length){reiter='dateien';d.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-selected',b.dataset.r===reiter))}zeig();
      const pfade=alle.plaene.map(p=>p.bild).filter(Boolean);if(pfade.length){const klein=pfade.map(p=>p.replace(/\.jpg$/,'_k.jpg')),a=await window.TBA_AUSTAUSCH_DATEIEN.adressen(sb,klein).catch(()=>new Map());bilder=new Map(pfade.map((p,i)=>[p,a.get(klein[i])||'']));if(d.open)zeig()}
    })().catch(e=>{console.warn('Pläne',e);funde.innerHTML='<p class="meta">Die Pläne sind gerade nicht erreichbar.</p>'});
  });
}
window.TBA_SKIZZE_AUSWAHL=Object.freeze({waehle,plaeneAus,lade});
})();
