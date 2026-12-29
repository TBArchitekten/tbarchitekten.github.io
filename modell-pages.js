/* TBA Office · Modell: das Haus in Pages (29.12.2026, Claude, Auftrag Gari). Die Bauherrschaft sieht das Haus im Browser: von allen Seiten, Geschoss für Geschoss, und wo eine
   vorgelegte Entscheidung an ihm steckt. Dafür entsteht aus dem abgelegten Stand eine leichte Datei (modell-ansicht.js) im Ordner «Pages» des Projekts. Sie nennt Bauteile
   nur mit ihrer Art und einer Nummer; was die Nummern bedeuten (Kostengruppe, Bauteiltyp, Raumkategorie), steht an der Datei im Office, die Tür von Pages liest es und
   behält es. Gezeigt wird das Haus erst, wenn die Projektleitung es sagt; ein neuer Stand ersetzt den alten und bleibt für dieselben sichtbar.
     zusammenstellen({e, netze, raeume}) → {geschosse, gruppen, raeume, ansicht: {mengen, raeume}}   rein, auch in Node (module.exports)
     window.TBA_MODELL_PAGES.einrichten({sb, projekt, ich, stand, abgelegt, raeume, darf, team, melde, oeffne, neu}) → Teil des Reiters «Stände» */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.TBA_MODELL_PAGES=api})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),r1=x=>Math.round((Number(x)||0)*10)/10;
const GELAENDE=/gelände|gelaende|terrain|freifläche/i,ABBRUCH=/abbruch|abzubrechen|demoli/i;

/* e: Ergebnis des Arbeiters (Modell, Mengen, Befunde), netze: Map(id → {d, glas, kanten}), raeume: [{id, key, nr, name, kategorie, zonen, geschoss, flaeche, aussen}] */
function zusammenstellen({e,netze,raeume=[],istHilfe=()=>false}){
  const m=e.modell,zeile=new Map((e.mengen?.teile||[]).map((id,i)=>[id,e.mengen.zeilen[i+1]])),verirrt=new Set((e.befunde||[]).find(b=>b.id==='verirrt')?.teile||[]),land=new Set([m.grundstueck?.id,...(m.gelaende||[])].filter(x=>x!==undefined&&x!==null)),je=new Map();
  const dazu=(schluessel,x,netz)=>{let g=je.get(schluessel);if(!g)je.set(schluessel,g={...x,k:String(je.size+1),n:0,f:0,l:0,v:0,netze:[]});g.netze.push(netz);return g};
  for(const t of m.teile){
    const x=netze.get(t.id);if(!x||verirrt.has(t.id)||ABBRUCH.test(s(t.umbau)))continue;if(land.has(t.id)||istHilfe(t)){if(land.has(t.id)||GELAENDE.test(s(t.name)))dazu('Gelaende',{art:'Gelaende',kg:'',typ:''},x);continue}
    // Ein Teil eines anderen Bauteils (Pfosten einer Fassade) gehört zu dem, das die Mengen zählen.
    const z=zeile.get(t.id)||zeile.get(t.von),kg=s(z?.[0]),typ=s(z?.[1]),g=dazu([kg,typ,t.art].join('|'),{art:t.art,kg,typ},x);if(zeile.has(t.id)){g.n++;g.f+=Number(z[8])||0;g.l+=Number(z[9])||0;g.v+=Number(z[10])||0}
  }
  if(land.size)for(const id of land)if(!m.teile.some(t=>t.id===id)&&netze.get(id))dazu('Gelaende',{art:'Gelaende',kg:'',typ:''},netze.get(id));
  const etagen=(m.geschosse||[]).filter(g=>g.bgf||raeume.some(r=>r.geschoss===g.name)),da=raeume.filter(r=>netze.get(r.id));
  return {geschosse:etagen.map(g=>({name:s(g.name),hoehe:g.hoehe,bis:g.naechstes??null})),gruppen:[...je.values()].map(({k,art,netze:l})=>({k,art,l})),
    raeume:da.map((r,i)=>({k:'r'+(i+1),name:s(r.name||r.nr),q:r1(r.flaeche),geschoss:etagen.findIndex(g=>g.name===r.geschoss),aussen:!!r.aussen,d:netze.get(r.id).d})),
    ansicht:{mengen:[...je.values()].filter(g=>g.kg).map(({k,kg,typ,art,n,f,l,v})=>({k,kg,typ,art,n,f:r1(f),l:r1(l),v:r1(v)})),raeume:da.map((r,i)=>({k:'r'+(i+1),key:s(r.key),nr:s(r.nr),name:s(r.name),kategorie:s(r.kategorie),zonen:(r.zonen||[]).map(s),geschoss:s(r.geschoss),flaeche:r1(r.flaeche),...(r.aussen?{aussen:true}:{})}))}};
}

/* ---------- Auf der Seite ---------- */
const MEDIEN='office_pages_medien',BUCKET='minds-work',TYP='model/gltf-binary';
const SICHT=[['niemand','Noch niemand','erst selbst ansehen'],['bauherr','Bauherrschaft',''],['beide','Bauherrschaft und Fachplanung','']];
function einrichten(o){
  const A=root.TBA_MODELL_ANSICHT,FE=root.TBA_FENSTER,{sb,projekt}=o;let da=null,laedt=null,lauf=null;
  const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data},tag=t=>{const x=/^(\d{4})-(\d\d)-(\d\d)/.exec(s(t));return x?x[3]+'.'+x[2]+'.'+x[1]:''};
  async function hole(){
    const [se,me]=await Promise.all([sb.from('office_pages_seiten').select('project_id,bereiche').eq('project_id',projekt).maybeSingle(),sb.from(MEDIEN).select('id,titel,datei_id,datum,veroeffentlicht,fuer_bauherr,fuer_fachplanung').eq('project_id',projekt).eq('art','modell').order('datum',{ascending:false}).limit(1)]);
    const medium=muss(me)?.[0]||null,datei=medium?muss(await sb.from('minds_work_files').select('id,storage_path,metadata').eq('id',medium.datei_id).maybeSingle()):null;return {seite:muss(se)||null,medium,datei};
  }
  function lade(){if(!laedt)laedt=hole().then(x=>{da=x;o.neu()}).catch(x=>{console.warn('Pages',x?.message);da={fehler:true};o.neu()});return laedt}
  const wer=m=>!m.veroeffentlicht||!m.fuer_bauherr&&!m.fuer_fachplanung?'noch für niemanden sichtbar':'sichtbar für '+[m.fuer_bauherr&&'Bauherrschaft',m.fuer_fachplanung&&'Fachplanung'].filter(Boolean).join(' und ');
  function seite(){
    if(!da){void lade();return ''}if(da.fehler)return '';const f=o.abgelegt(),m=da.medium,gleich=m&&f&&da.datei?.metadata?.ansicht?.von===f.id,darf=o.darf(),knopf=(was,text,wichtig)=>'<button type="button" class="btn'+(wichtig?' btn-primary':'')+'" data-mo="'+was+'"'+(lauf?' disabled':'')+'>'+text+'</button>';
    const satz=!da.seite?'Dieses Projekt hat noch keine Seite in Pages.':!m?'Die Bauherrschaft kann das Haus im Browser ansehen: von allen Seiten, Geschoss für Geschoss, mit den vorgelegten Entscheidungen.':'<b>Stand vom '+esc(tag(m.datum)||'–')+'</b>, '+esc(wer(m))+(da.seite.bereiche?.modell===false?'. Der Bereich «Modell» ist auf der Seite ausgeschaltet':'')+'.';
    const tun=!da.seite?'':(darf&&f&&!gleich?knopf('pages-zeigen',lauf?'Wird vorbereitet …':m?'Diesen Stand zeigen':'In Pages zeigen',!m):'')+(m?knopf('pages-ansehen','In Pages ansehen',gleich):'');
    return '<h2>In Pages</h2><p>'+satz+'</p>'+(tun?'<p class="mo-los">'+tun+'</p>':'')+(da.seite&&darf&&!f?'<p class="meta">Gezeigt wird ein Stand, der im Projekt liegt.</p>':'');
  }
  async function ordner(ich){
    const hole_=async(eltern,name)=>{const da_=async()=>{const q=sb.from('minds_work_folders').select('id').eq('project_id',projekt).eq('name',name);return muss(await(eltern?q.eq('parent_id',eltern):q.is('parent_id',null)).limit(1))?.[0]?.id||null},id=await da_();if(id)return id;
      const r=await sb.from('minds_work_folders').insert({user_id:ich,project_id:projekt,parent_id:eltern,name,sort_order:0}).select('id').single();if(!r.error)return r.data.id;const doch=r.error.code==='23505'?await da_():null;if(!doch)throw Error(r.error.message);return doch};
    return hole_(await hole_(null,'Pages'),'Modell');
  }
  async function zeigen(){
    const m=o.stand(),f=o.abgelegt();if(lauf||!m||!f||!da?.seite)return;const alt=da.medium;let sicht=null;
    if(!alt){const x=await FE.waehle('Wer sieht das Haus in Pages?',SICHT.map(([id,name,dazu])=>({id,name,dazu})),{gewaehlt:'niemand',knopf:'In Pages ablegen',text:'Mit dabei: das Haus, seine Geschosse, Namen und Flächen der Räume und die vorgelegten Entscheidungen.\n\nNicht dabei: Preise, Kostengruppen, Bauteiltypen, Notizen und die IFC-Datei.'});if(!x)return;sicht=x.id}
    if(!await o.team()||lauf)return;lauf=lege(m,f,alt,sicht);o.neu();try{const satz=await lauf;lauf=null;laedt=null;await lade();o.melde(satz)}catch(x){console.warn('Pages',x?.message);lauf=null;o.neu();o.melde(x?.message==='zu_gross'?'Das Modell ist zu groß für den Browser der Bauherrschaft. In Archicad Möbel und Technik beim Export weglassen.':'Nicht in Pages abgelegt. Bitte noch einmal versuchen.',true)}
  }
  /* Die leichte Datei in den Ordner «Pages» und an die Seite; → der Satz, der danach dasteht */
  async function lege(m,f,alt,sicht){
    await new Promise(r=>setTimeout(r,30));const z=zusammenstellen({e:m.e,netze:m.netze,raeume:o.raeume(),istHilfe:root.TBA_MODELL.istHilfe}),stand=/^\d{4}-\d\d-\d\d/.exec(s(m.e.modell.datei.erstellt))?.[0]||s(f.created_at).slice(0,10)||null,p=A.packe({titel:'Haus',stand:s(stand),geschosse:z.geschosse,gruppen:z.gruppen.map(g=>({k:g.k,art:g.art,...A.vereine(g.l)})),raeume:z.raeume});
    const ordnerId=await ordner(o.ich()),name='Haus '+(stand||'')+'.glb',pfad=o.ich()+'/'+projekt+'/'+ordnerId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-haus.glb',u=await sb.storage.from(BUCKET).upload(pfad,new Blob([p.bytes],{type:TYP}),{contentType:TYP,upsert:false});if(u.error)throw Error(u.error.message);
    const r=await sb.from('minds_work_files').insert({user_id:o.ich(),project_id:projekt,folder_id:ordnerId,name:name.replace(/\s+\./,'.'),mime_type:TYP,size_bytes:p.bytes.length,storage_path:pfad,source_kind:'file',metadata:{pages:true,ansicht:{von:f.id,...z.ansicht}}}).select('id,storage_path,metadata').single();if(r.error){await sb.storage.from(BUCKET).remove([pfad]);throw Error(r.error.message)}
    const w=alt?await sb.from(MEDIEN).update({datei_id:r.data.id,datum:stand}).eq('id',alt.id).select('id'):await sb.from(MEDIEN).insert({project_id:projekt,art:'modell',titel:'Haus',datei_id:r.data.id,datum:stand,veroeffentlicht:sicht!=='niemand',fuer_bauherr:true,fuer_fachplanung:sicht!=='bauherr'}).select('id');
    if(w.error||!w.data?.length){await sb.storage.from(BUCKET).remove([pfad]);await sb.from('minds_work_files').delete().eq('id',r.data.id);throw Error(w.error?.message||'nicht erlaubt')}
    // Die Datei des vorigen Stands braucht niemand mehr; was einer Kollegin gehört, bleibt im Ordner liegen.
    if(alt&&da.datei?.storage_path){const weg=await sb.storage.from(BUCKET).remove([da.datei.storage_path]);if(!weg.error&&weg.data?.length)await sb.from('minds_work_files').delete().eq('id',da.datei.id)}
    return p.weg.length?'Liegt in Pages, ohne '+p.weg.join(', ')+': So bleibt die Datei leicht.':alt?'Pages zeigt jetzt diesen Stand.':sicht==='niemand'?'Liegt in Pages, noch für niemanden sichtbar.':'Das Haus steht in Pages.';
  }
  return Object.freeze({seite,lauf:()=>lauf,TUN:{'pages-zeigen':()=>void zeigen(),'pages-ansehen':()=>o.oeffne()}});
}
return Object.freeze({zusammenstellen,einrichten});
});
