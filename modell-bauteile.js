/* TBA Office · Modell: der Reiter «Bauteile» (29.12.2026, Claude, Auftrag Gari). Jedes Bauteil mit dem, was im Office an ihm hängt: was es kostet und woher der Preis
   kommt, sein Aufbau, seine Produkte, was daran entschieden ist. Bild und Liste gehen zusammen: Das Haus nimmt die Farbe der Frage an, die man stellt (Preis,
   Entscheidung, Material), jede Zeile zeigt ihre Bauteile und jedes Bauteil seine Zeile. Die Varianten einer Entscheidung lassen sich am Haus ansehen, mit dem
   Unterschied in Euro; geändert wird hier nichts. Gerechnet wird in modell-verbund.js; gelesen, was das Projekt schon weiß.
   window.TBA_MODELL_BAUTEILE.einrichten({sb, projekt, stand, bild, ton, melde, oeffne, neu, knopf}) → Reiter */
(function(root){
'use strict';
const V=root.TBA_MODELL_VERBUND,R=root.TBA_KOSTEN_RECHNEN,K=root.TBA_MODELL;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const de=(n,k=1)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}).replace(/^-/,'−'),viele=(n,e,p)=>n.toLocaleString('de-DE')+' '+(n===1?e:p),tag=t=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s(t));return m?m[3]+'.'+m[2]+'.'+m[1]:s(t)};
const euro=(c,o)=>c===null||c===undefined?'':R.euro(typeof c==='bigint'?c:BigInt(Math.round(c)),o),und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1];
// Die Farben im Haus, mit Weiß gemischt wie an einem Arbeitsmodell. Der Kennwert ist der Normalfall und bleibt fast weiß; ins Auge fallen soll, was unsicher ist oder fehlt.
const TON={preis:{angebot:['--m-success-fill',.28],kennwert:['--m-stift-himmel',.45],annahme:['--m-attention-fill',.22],ohne:['--m-error-fill',.12]},entscheidung:{entschieden:['--m-success-fill',.28],vorgelegt:['--m-decision',.3],offen:['--m-attention-fill',.22]},vergabe:{auftrag:['--m-success-fill',.28],angebote:['--m-blue',.4],laeuft:['--m-stift-himmel',.3],geplant:['--m-stift-violett',.55],spaet:['--m-attention-fill',.22],offen:['--m-stift-grau2',.35]}};
const hell=(f,a)=>{const m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(f);return m?'#'+m.slice(1).map(x=>Math.round(parseInt(x,16)*(1-a)+255*a).toString(16).padStart(2,'0')).join(''):f};
const FRAGEN=[['preis','Preis'],['entscheidung','Entscheidung'],['material','Material'],['vergabe','Vergabe']],BUCKET='office-produkte',QUELLE=Object.fromEntries(Object.entries(R.ARTEN).map(([k,a])=>[k,a.kurz]));

function einrichten(o){
  const {sb,projekt,neu}=o,ton=([n,a])=>hell(o.ton(n),a);let daten=null,laedt=null,frage='',wort='',nur='',offen='',nurDiese=null,wunsch=null,heran=false,uhr=0;const probe=new Map(),fotos=new Map(),ausFoto=new Map();
  const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data};

  /* ---------- Was das Projekt weiß ---------- */
  async function hole(){
    const [ko,au,dok,ve]=await Promise.all([
      sb.from('office_kosten_instances').select('id,phase,updated_at,state').eq('project_id',projekt).eq('is_archived',false).order('updated_at',{ascending:false}).limit(1),
      sb.from('office_aufbauten').select('id,art,kuerzel,name,schichten,stand,archiviert').eq('project_id',projekt).limit(500),
      sb.from('office_projektdokumente').select('id').eq('project_id',projekt).eq('art','entscheidungsliste').limit(1),
      sb.from('office_produkt_verwendungen').select('id,produkt_id,code,status,raeume').eq('projekt_id',projekt).limit(1000)
    ]);
    const kobe=muss(ko)?.[0]||null,aufbauten=muss(au)||[],liste=muss(dok)?.[0]?.id,verwendungen=muss(ve)||[],entscheidungen=liste?muss(await sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id',liste).order('nr').limit(1000))||[]:[];
    const ids=[...new Set([...verwendungen.map(x=>x.produkt_id),...aufbauten.flatMap(a=>(Array.isArray(a.schichten)?a.schichten:[]).map(x=>x.produkt)),...entscheidungen.flatMap(z=>(Array.isArray(z.daten?.optionen)?z.daten.optionen:[]).map(x=>x?.produkt_id))].filter(x=>/^[0-9a-f-]{36}$/i.test(s(x))))];
    const [pr,fo]=ids.length?await Promise.all([sb.from('office_produkte').select('id,name,hersteller,kategorie,farbe').in('id',ids).limit(1000),sb.from('office_produkt_dokumente').select('produkt_id,storage_path,created_at').eq('art','bild').in('produkt_id',ids).order('created_at').limit(1000)]):[{data:[]},{data:[]}];
    return {kobe,aufbauten,entscheidungen,verwendungen,produkte:muss(pr)||[],bilder:muss(fo)||[]};
  }
  /* Einmal je Seite; danach nur noch das Rechnen je Stand des Modells */
  function lade(){
    if(!laedt)laedt=Promise.all([hole(),o.vergabeLaden?.()]).then(([d])=>{daten=d;const m=o.stand();if(m)m.verbund=null;neu()}).catch(e=>{console.warn('Bauteile',e?.message);daten={fehler:true,aufbauten:[],entscheidungen:[],verwendungen:[],produkte:[],bilder:[],kobe:null};neu()});return laedt;
  }
  // Jemand hat in der Entscheidungsliste etwas gespeichert: noch einmal holen, bis dahin gilt das Alte
  function nochmal(){laedt=null;return lade()}
  function verbund(){
    const m=o.stand();if(!m)return null;if(!daten){void lade();return null}
    if(!m.verbund){
      const v=m.verbund=V.verbinde({mengen:m.e.mengen,teile:m.teil,kobe:daten.kobe,aufbauten:daten.aufbauten,entscheidungen:daten.entscheidungen,verwendungen:daten.verwendungen,produkte:daten.produkte,geschosse:m.e.modell.geschosse});
      if(!frage)frage=v.kobe||!v.gruppen.some(g=>g.weg||g.produkte.length)?'preis':v.gruppen.some(g=>g.weg)?'entscheidung':'material';if(offen&&!v.gruppen.some(g=>g.id===offen))offen='';if(wunsch)hin(wunsch);
    }
    return m.verbund;
  }
  /* Der Weg aus einem anderen Werkzeug: nur die Bauteile, um die es dort geht */
  function hin(z){const v=o.stand()?.verbund;if(!v){wunsch=z;return}wunsch=null;if(z.gewerk){if(vergabe()){frage='vergabe';wort=offen='';nurDiese=null;nur=vergabe().code(z.gewerk);heran=true}return}const x=V.ziel(v,z);if(!x)return;wort=nur='';nurDiese=x;offen=x.gruppen.length===1?x.gruppen[0]:'';heran=x.gruppen.length>0;if(x.gruppen.length)frage=z.entscheidung?'entscheidung':z.produkt?'material':v.kobe?'preis':frage}
  /* Bilder der Produkte, erst wenn eine Zeile sie zeigt */
  async function holeFotos(ids){
    const l=ids.filter(id=>!fotos.has(id)).map(id=>[id,daten.bilder.find(b=>b.produkt_id===id)?.storage_path]).filter(x=>x[1]);if(!l.length)return;for(const [id] of l)fotos.set(id,'');
    const {data}=await sb.storage.from(BUCKET).createSignedUrls(l.map(x=>x[1]),3600);for(const x of data||[]){const id=l.find(q=>q[1]===x.path)?.[0];if(id&&x.signedUrl){fotos.set(id,x.signedUrl);for(const e of document.querySelectorAll('[data-foto="'+id+'"]'))e.style.backgroundImage='url("'+x.signedUrl+'")'}}
  }

  /* ---------- Farben ---------- */
  const farbeVon=p=>p?s(p.farbe)||ausFoto.get(p.id)||'':'';
  /* Hat ein Produkt ein Foto, aber keine Farbe, nimmt das Haus die mittlere aus der Mitte des Fotos. */
  async function holeFarben(){
    const l=(daten?.produkte||[]).filter(p=>!p.farbe&&!ausFoto.has(p.id)&&daten.bilder.some(b=>b.produkt_id===p.id));if(!l.length)return false;for(const p of l)ausFoto.set(p.id,'');await holeFotos(l.map(p=>p.id));
    await Promise.all(l.map(async p=>{ausFoto.set(p.id,await root.TBA_BILDFARBE(fotos.get(p.id)))}));
    return l.some(p=>ausFoto.get(p.id));
  }
  const gewaehlt_=(g,x)=>!!x.variante&&g.entscheidungen.some(q=>q.e.nr===x.nr&&q.e.wahl===x.variante);
  // Woraus ein Bauteil ist: die Variante, die man gerade ansieht, sonst die entschiedene, sonst das Produkt mit seinem Code oder aus seinem Aufbau
  function material(g){
    for(const {e} of g.entscheidungen){const id=probe.get(e.id);if(id){const p=s(e.optionen.find(x=>s(x.id)===id)?.produkt_id);return daten.produkte.find(x=>x.id===p)||null}}
    return (g.produkte.find(x=>gewaehlt_(g,x))||g.produkte.find(x=>x.wie.includes('code'))||g.produkte.find(x=>x.wie.includes('aufbau')))?.produkt||null;
  }
  const vergabe=()=>{const x=o.vergabe?.();return x?.da()?x:null};
  const farbe=g=>frage==='vergabe'?ton(TON.vergabe[vergabe()?.stufe(nur&&nur!=='-'?nur:vergabe().gewerk(g))||'offen']):frage==='preis'?(g.preis&&daten.kobe?ton(TON.preis[g.preis]):''):frage==='entscheidung'?(g.weg?ton(TON.entscheidung[g.weg]):''):farbeVon(material(g));
  const inStufe=g=>!nur||(frage==='vergabe'?nur==='-'?!vergabe()?.gewerk(g):!!vergabe()?.wer(g).includes(nur):frage==='preis'?nur==='ohne'?g.preis==='ohne':g.preis===nur||g.je?.[nur]>0n:frage==='entscheidung'?(nur==='ohne'?!g.weg:g.entscheidungen.some(x=>x.e.weg===nur)):material(g)?.id===nur);
  // Ist ein Geschoss gewählt, zählen nur seine Bauteile.
  const sichtbar=()=>gemeint().filter(inStufe);
  function gemeint(){const v=verbund();if(!v)return [];const p=V.suche(wort),etage=s(o.geschoss()),teil=o.stand().teil;return V.auswahl(v,(e,g)=>(!nurDiese||nurDiese.gruppen.includes(g.id))&&(!etage||s(teil.get(e.id)?.geschoss)===etage)&&p(e,g))}
  /* Das Haus in den Farben der Frage; was nicht gemeint ist, tritt zurück. Wer eine Variante ansieht, sieht das ganze Haus. */
  function zeige(){
    if(frage==='material'&&daten)void holeFarben().then(neue=>{if(neue)frisch()});
    const b=o.bild(),v=b&&verbund();if(!v)return;const ganz=frage==='material'&&probe.size>0&&!wort&&!nur&&!nurDiese,l=sichtbar().filter(g=>ganz||!offen||g.id===offen),eng=!ganz&&!!(offen||wort||nur||nurDiese),je=new Map();
    for(const g of l){const f=farbe(g)||(eng||g.entscheidungen.some(x=>probe.has(x.e.id))?o.ton('--m-blue'):'');if(!f)continue;if(!je.has(f))je.set(f,[]);je.get(f).push(...g.teile.map(e=>e.id))}
    b.hervor([...je].map(([f,ids])=>({farbe:f,ids})),{geister:eng});if(heran){heran=false;b.hin(l.flatMap(g=>g.teile.map(e=>e.id)))}
  }

  /* ---------- Die Seite ---------- */
  const punkt=f=>'<i class="bt-farbe"'+(f?' style="background:'+esc(f)+'"':'')+' aria-hidden="true"></i>',foto=(p,gross=false)=>'<span class="bt-foto'+(gross?' gross':'')+'" data-foto="'+esc(p.id)+'" style="'+(farbeVon(p)?'background-color:'+esc(farbeVon(p))+';':'')+(fotos.get(p.id)?'background-image:url(&quot;'+esc(fotos.get(p.id))+'&quot;)':'')+'" aria-hidden="true"></span>';
  const menge=g=>[g.f&&de(g.f)+' m²',!g.f&&g.l&&de(g.l)+' m',!g.f&&!g.l&&g.v&&de(g.v)+' m³'].filter(Boolean)[0]||viele(g.n,'Stück','Stück'),name=g=>g.typ||und(g.arten.map(a=>g.n===1?a:K.MEHR[a]||a)),dazu=g=>g.typ?g.aufbauten.length>1?g.aufbauten.length+' Aufbauten':g.aufbau?.name||g.aufbauten[0]||und(g.arten):g.n>1&&g.f?viele(g.n,'Stück','Stück'):'';
  const satzWeg=e=>e.weg==='entschieden'?'entschieden'+(e.am?' am '+tag(e.am):''):(e.weg==='vorgelegt'?'beim Bauherrn':e.status==='vertagt'?'vertagt':'noch offen')+(e.bis?', bis '+tag(e.bis):'');
  const mehrText=c=>c===0n?'wie gerechnet':euro(c,{vorzeichen:true});
  // Die Farben und ihre Summen, für alles, was Suche, Geschoss und Weg gerade übrig lassen; ein Tippen lässt nur eine Farbe stehen.
  function legende(v){
    const da=gemeint();
    if(frage==='preis'){
      if(!v.kobe)return '';const u=V.stand(da),l=V.PREISE.map(k=>[k,V.PREIS[k],k==='ohne'?u.ohne?viele(u.ohne,'Typ','Typen'):'':u.je[k]>0n?euro(u.je[k]):'',ton(TON.preis[k])]).filter(x=>x[2]),ganz=Number(u.cent)||1;
      return '<div class="bt-balken" aria-hidden="true">'+V.PREISE.filter(k=>u.je[k]>0n).map(k=>'<i style="flex:'+(Number(u.je[k])/ganz).toFixed(4)+' 1 0;background:'+ton(TON.preis[k])+'"></i>').join('')+'</div>'+stufen(l);
    }
    if(frage==='entscheidung'){const alle=new Set(da.flatMap(g=>g.entscheidungen.map(x=>x.e))),l=V.WEGE.map(k=>[k,V.WEG[k],[...alle].filter(e=>e.weg===k).length,ton(TON.entscheidung[k])]).filter(x=>x[2]).map(([k,n,z,f])=>[k,n,String(z),f]);return l.length?stufen(l):'<p class="meta">Zu keinem Bauteil dieses Modells steht etwas in der Entscheidungsliste.</p>'}
    if(frage==='vergabe'){
      const x=vergabe();return x?stufen(x.je(da).filter(e=>e.code||e.gruppen.size).map(e=>[e.code||'-',e.code?x.name(e.code):'ohne Gewerk',e.cent>0n?euro(e.cent):'',ton(TON.vergabe[x.stufe(e.code)]),e.code?x.satz(e.code):'']),true):'';
    }
    const je=new Map();for(const g of da){const p=material(g);if(!p)continue;const e=je.get(p.id)||{p,f:0,n:0};e.f+=g.f;e.n+=g.n;je.set(p.id,e)}const l=[...je.values()].sort((a,b)=>b.f-a.f).map(({p,f,n})=>[p.id,[p.hersteller,p.name].filter(Boolean).join(' · '),f?de(f)+' m²':viele(n,'Stück','Stück'),farbeVon(p)]);
    return l.length?stufen(l):'<p class="meta">Noch hat kein Bauteil ein Produkt aus der Produktbibliothek.</p>';
  }
  const stufen=(l,lang=false)=>'<ul class="bt-stufen'+(lang?' lang':'')+'">'+l.map(([k,n,z,f,dazu])=>'<li><button type="button" data-mo="bt-nur" data-wert="'+esc(k)+'" aria-pressed="'+(nur===k)+'">'+punkt(f)+'<span>'+esc(n)+(dazu?'<small>'+esc(dazu)+'</small>':'')+'</span><b>'+esc(z)+'</b></button></li>').join('')+'</ul>';
  /* Was eine Entscheidung an diesen Bauteilen ändert: jede Variante als Knopf, der sie am Haus zeigt */
  function entscheidung({e,wie}){
    const auf=probe.get(e.id)||'';
    return '<section class="bt-wahl"><h4><button type="button" class="mo-link" data-mo="bt-entscheidung" data-wert="'+esc(e.id)+'">'+esc(e.thema)+'</button> <small>'+esc(satzWeg(e))+(wie==='kg'?', nach Kostengruppe':'')+'</small></h4>'+(e.frage&&e.frage!==e.thema?'<p>'+esc(e.frage)+'</p>':'')+'<ul>'+e.optionen.map(x=>{
      const id=s(x.id),p=daten.produkte.find(q=>q.id===s(x.produkt_id)),q=V.variante(e,id),an=auf?auf===id:e.wahl===id;
      return '<li><button type="button" data-mo="bt-variante" data-e="'+esc(e.id)+'" data-wert="'+esc(id)+'" aria-pressed="'+an+'">'+(p?foto(p):'<span class="bt-foto leer" aria-hidden="true">'+esc(id)+'</span>')+'<span><b>'+esc(s(x.text)||p?.name||'Variante '+id)+'</b>'+(p&&p.name!==s(x.text)?'<small>'+esc([p.name,p.hersteller].filter(Boolean).join(', '))+'</small>':'')+'</span><em>'+(q.mehr===undefined?'<small>'+esc(q.grund)+'</small>':esc(mehrText(q.mehr)))+(e.wahl===id?'<small>gewählt</small>':!e.wahl&&e.empfehlung===id?'<small>empfohlen</small>':'')+'</em></button></li>'}).join('')+'</ul></section>';
  }
  function einzeln(g){
    const a=g.aufbau,pos=g.positionen,cm=x=>de(x*100,1).replace(/,0$/,'')+' cm',frei=g.produkte.filter(x=>x.wie.some(w=>w!=='entscheidung')||gewaehlt_(g,x));
    return '<div class="bt-mehr">'+(pos.length?'<table class="bt-pos"><tbody>'+pos.map(q=>{const p=q.pos.p,m=p.modus==='betrag'?'':[p.menge&&de(Number(R.dezimal(p.menge)),2)+' '+s(p.einheit),q.pos.kennwertCent!==null&&'× '+euro(q.pos.kennwertCent,{nachkomma:true})].filter(Boolean).join(' ');
      return '<tr><th scope="row"><button type="button" class="mo-link" data-mo="bt-position" data-wert="'+esc(q.pos.id)+'">'+esc(p.kg)+' '+esc(q.pos.titel)+'</button><small>'+esc([m,q.pos.wie==='kg'?'für KG '+p.kg:q.ganz?'':'anteilig',QUELLE[p.kennwert?.art]||'ohne Quelle'].filter(Boolean).join(' · '))+'</small>'+(q.pos.andereMenge?'<small class="achtung">Im Modell '+de(q.pos.andereMenge.modell,2)+' '+esc(q.pos.andereMenge.einheit)+'</small>':'')+'</th><td>'+punkt(ton(TON.preis[q.pos.preis]))+(q.cent===null?'<span>ohne Preis</span>':euro(q.cent))+'</td></tr>'}).join('')+'</tbody></table>':daten.kobe?'<p class="achtung">Steht noch nicht in der Kostenberechnung.</p>':'')+
      g.entscheidungen.map(entscheidung).join('')+
      (frei.length?'<ul class="bt-produkte">'+frei.map(x=>'<li>'+foto(x.produkt,true)+'<span><b><button type="button" class="mo-link" data-mo="bt-produkt" data-wert="'+esc(x.id)+'">'+esc(x.produkt.name)+'</button></b><small>'+esc([x.produkt.hersteller,x.status,x.schicht&&'im Aufbau: '+x.schicht].filter(Boolean).join(' · '))+'</small></span></li>').join('')+'</ul>':'')+
      (a?'<p class="bt-aufbau"><b>'+esc(a.kuerzel)+'</b> '+esc(a.name)+', '+cm(a.dicke)+(a.imModell?' <span class="achtung">im Modell '+cm(a.imModell)+'</span>':'')+'</p>':'')+'</div>';
  }
  const betrag=g=>V.betrag(g,probe);
  const zeile=g=>{const auf=offen===g.id,c=betrag(g);
    return '<li class="bt-zeile" data-gruppe="'+esc(g.id)+'"><button type="button" data-mo="bt-auf" data-wert="'+esc(g.id)+'" aria-expanded="'+auf+'"><i class="bt-nr" title="'+esc(R.katalogTitel(daten.kobe?.state||{},g.kg)||'')+'">'+esc(g.kg)+'</i>'+punkt(farbe(g))+'<span><b>'+esc(name(g))+'</b> '+esc(dazu(g))+'</span><small>'+esc(menge(g))+'</small><em>'+(c===null?daten.kobe?'ohne Preis':'':euro(c))+'</em></button>'+(auf?einzeln(g):'')+'</li>'};
  function hinweise(v){
    const l=[];if(!v.kobe)return '';if(v.nurModell.length&&v.nurModell.length<v.gruppen.length)l.push(['ohne',viele(v.nurModell.length,'Bauteiltyp steht','Bauteiltypen stehen')+' nicht in der Kostenberechnung']);if(v.andereMenge.length)l.push(['menge',viele(v.andereMenge.length,'Menge ist','Mengen sind')+' im Modell anders als in der Kostenberechnung']);
    return l.length?'<ul class="bt-hinweise">'+l.map(([k,t])=>'<li>'+(k==='menge'?'<button type="button" class="mo-link" data-mo="werkzeug" data-wert="kosten">'+esc(t)+'</button>':esc(t))+'</li>').join('')+'</ul>':'';
  }
  function liste(v){
    const l=sichtbar();if(!l.length)return nurDiese&&!nurDiese.gruppen.length?'':'<p class="meta">Dazu gibt es kein Bauteil.</p>';let war='';
    return '<ul class="bt-liste">'+l.map(g=>{const e=g.kg.slice(0,2)+'0',kopf=e===war?'':'<li class="bt-kg"><span><b>'+e+'</b> '+esc(R.katalogTitel(daten.kobe?.state||{},e)||'')+'</span><em>'+(daten.kobe?euro(l.filter(x=>x.kg.slice(0,2)===e.slice(0,2)).reduce((a,x)=>a+(betrag(x)||0n),0n)):'')+'</em></li>';war=e;return kopf+zeile(g)}).join('')+'</ul>'+
      (v.ohneBauteil.length&&!wort&&!nur&&!nurDiese&&!o.geschoss()?'<details class="bt-rest"><summary>Nicht im Modell: '+viele(v.ohneBauteil.length,'Position','Positionen')+', '+euro(v.ohneBauteil.reduce((a,x)=>a+(x.cent||0n),0n))+'</summary><ul>'+v.ohneBauteil.map(x=>'<li><button type="button" class="mo-link" data-mo="bt-position" data-wert="'+esc(x.id)+'">'+esc(x.p.kg)+' '+esc(x.titel)+'</button><small>'+(x.wie==='fehlt'?esc(s(x.p.bauteiltyp))+' gibt es im Modell nicht':'')+'</small><em>'+(x.cent===null?'ohne Preis':euro(x.cent))+'</em></li>').join('')+'</ul></details>':'');
  }
  function kopf(v){
    if(nurDiese&&!nurDiese.gruppen.length)return '<p class="bt-ziel"><b>'+esc(nurDiese.titel)+'</b> <button type="button" class="mo-link" data-mo="bt-alle">Alle Bauteile</button></p><p class="meta">'+esc(nurDiese.grund)+'</p>';
    const l=sichtbar(),n=l.reduce((a,g)=>a+g.n,0),c=l.reduce((a,g)=>a+(betrag(g)||0n)-(g.cent||0n),0n),summe=l.reduce((a,g)=>a+(betrag(g)||0n),0n);
    return (nurDiese?'<p class="bt-ziel"><b>'+esc(nurDiese.titel)+'</b> <button type="button" class="mo-link" data-mo="bt-alle">Alle Bauteile</button></p>':'')+'<p class="mo-summe">'+(v.kobe?'<b>'+euro(summe)+'</b> netto in '+viele(n,'Bauteil','Bauteilen'):'<b>'+viele(n,'Bauteil','Bauteile')+'</b>')+(probe.size?' <span class="bt-probe">'+esc(c===0n?'mit der gewählten Variante':euro(c,{vorzeichen:true})+' mit '+(probe.size===1?'dieser Variante':'diesen Varianten'))+' <button type="button" class="mo-link" data-mo="bt-zurueck">Wie gerechnet</button></span>':'')+'</p>'+
      (v.kobe?'':'<p class="meta">'+(daten.fehler?'Was im Projekt dazu steht, lädt gerade nicht.':'Das Projekt hat noch keine Kostenberechnung. Mit ihr steht hier an jedem Bauteil, was es kostet.')+'</p>');
  }
  function seite(){
    const m=o.stand(),x=m.e.mengen,v=verbund();if(!x.gezaehlt)return '<h2>Keine Bauteile</h2><p>Kein Bauteil lässt sich einer Kostengruppe zuordnen.</p>';if(!v)return '<p class="meta">Wird geladen …</p>';
    return '<div class="bt" data-bt><div data-bt-kopf>'+kopf(v)+'</div><div class="bt-fragen" role="group" aria-label="Das Haus färben nach">'+FRAGEN.filter(([k])=>k!=='vergabe'||vergabe()).map(([k,n])=>'<button type="button" data-mo="bt-frage" data-wert="'+k+'" aria-pressed="'+(k===frage)+'">'+n+'</button>').join('')+'</div><div data-bt-legende>'+legende(v)+'</div>'+hinweise(v)+
      '<label class="bt-suche"><span class="mo-vh">Bauteil suchen</span><input type="search" data-bt-suche placeholder="Suchen: AW-01, Fenster EG, Putz …" value="'+esc(wort)+'" autocomplete="off" spellcheck="false"></label><div data-bt-liste>'+liste(v)+'</div>'+
      (x.vorgeschlagen?'<p class="meta">'+(x.vorgeschlagen===x.gezaehlt?'Im Modell stehen keine Kostengruppen. Diese Zuordnung folgt':viele(x.vorgeschlagen,'Bauteil hat','Bauteile haben')+' im Modell keine Kostengruppe. '+(x.vorgeschlagen===1?'Seine':'Ihre')+' Zuordnung folgt')+' der Tabelle des Büros und ist zu prüfen.</p>':'')+
      (x.ohne.length?'<p><button type="button" class="mo-link" data-mo="teile" data-teile="'+o.merke(x.ohne)+'">'+viele(x.ohne.length,'Bauteil','Bauteile')+' ohne Zuordnung</button></p>':'')+
      '<p class="mo-los"><button type="button" class="btn" data-mo="werkzeug" data-wert="kosten">Kostenberechnung</button><button type="button" class="btn" data-mo="bt-excel">Als Excel</button></p></div>';
  }
  /* Nur, was sich geändert hat: Das Suchfeld behält den Cursor. */
  function frisch({alles=false}={}){
    const e=document.querySelector('[data-bt]'),v=verbund();if(!e||!v)return;e.querySelector('[data-bt-kopf]').innerHTML=kopf(v);e.querySelector('[data-bt-liste]').innerHTML=liste(v);
    e.querySelector('[data-bt-legende]').innerHTML=legende(v);if(alles)for(const b of e.querySelectorAll('[data-mo=bt-frage]'))b.setAttribute('aria-pressed',String(b.dataset.wert===frage));zeige();const g=v.gruppen.find(x=>x.id===offen);if(g)void holeFotos([...new Set([...g.produkte.map(x=>x.id),...g.entscheidungen.flatMap(x=>x.e.optionen.map(q=>s(q.produkt_id)))])]);
  }
  const tippt=e=>{if(!e.target.matches('[data-bt-suche]'))return false;clearTimeout(uhr);uhr=setTimeout(()=>{wort=e.target.value;offen='';if(wort)nurDiese=null;frisch()},160);return true};

  /* Was in der Liste steht, Bauteil für Bauteil. Die Spalten sind die der Archicad-Auswertung, dazu Betrag, Preis, Entscheidung und Produkt, und wenn das Projekt so weit ist, Gewerk, Vergabe und Einbau. */
  function excel(){
    const v=verbund();if(!v)return;const raum=new Map(o.stand().e.mengen.teile.map((id,i)=>[id,o.stand().e.mengen.zeilen[i+1]])),x=n=>n>0?{betrag:n}:'',bau=o.vergabe?.()?.spalten();
    o.tabelle('Bauteile',{titel:'Bauteile aus dem Modell',hinweis:v.kobe?'Beträge netto, anteilig aus der Kostenberechnung':'',koepfe:[...K.KOPF.slice(0,8),'Fläche m²','Länge m','Volumen m³',...(v.kobe?['Betrag netto €','Preis']:[]),'Entscheidung','Produkt',...(bau?['Gewerk','Vergabe','Einbau von','Einbau bis']:[])],breiten:[7,12,30,14,18,18,38,8,11,11,11,...(v.kobe?[15,13]:[]),34,34,...(bau?[30,34,12,12]:[])],fixiert:{spalten:2,zeilen:6},
      zeilen:sichtbar().flatMap(g=>{const p=material(g);return g.teile.map(e=>{const z=raum.get(e.id)||[];return [...z.slice(0,7).map(s),e.n,x(e.f),x(e.l),x(e.v),...(v.kobe?[e.cent===null?'':{betrag:Math.round(e.cent)/100},V.PREIS[g.preis]]:[]),g.entscheidungen.map(q=>q.e.thema+' ('+satzWeg(q.e)+')').join('; '),p?[p.hersteller,p.name].filter(Boolean).join(', '):'',...(bau?.(e.id,g)||[])]})})});
  }
  // Klappt eine Zeile auf oder zu, bleibt sie dort stehen, wo man sie angetippt hat.
  function halte(id,tun){
    const da=()=>document.querySelector('[data-gruppe="'+CSS.escape(id)+'"]'),vor=da()?.getBoundingClientRect().top;tun();const nach=da()?.getBoundingClientRect().top;if(vor===undefined||nach===undefined||Math.abs(nach-vor)<1)return;
    const e=document.querySelector('[data-inhalt]');if(e.scrollHeight>e.clientHeight+1&&getComputedStyle(e).overflowY!=='visible')e.scrollTop+=nach-vor;else root.scrollBy(0,nach-vor);
  }

  // Reicht das Aufgeklappte unten hinaus, rückt seine Zeile nach oben.
  const rolle=e=>e.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});

  /* ---------- Ein Bauteil im Bild ---------- */
  // kurz: Im Reiter «Bauteile» steht alles, was für den ganzen Typ gilt, daneben in der Liste.
  function karte(id,{kurz=false}={}){
    const v=verbund(),g=v?.nachTeil.get(id);if(!g)return '';const e=g.teile.find(x=>x.id===id),zeile=(n,x)=>x?'<div><dt>'+n+'</dt><dd>'+x+'</dd></div>':'',p=material(g),rund=c=>{const x=Math.abs(c)/100,k=x<1000?10:x<100000?100:1000;return BigInt(Math.round(c/100/k)*k)*100n};
    return zeile('Kosten',v.kobe?e.cent===null?'<span class="achtung">'+(g.positionen.length?'ohne Preis':'nicht in der Kostenberechnung')+'</span>':'<b>rund '+euro(rund(e.cent))+'</b> <small>'+punkt(ton(TON.preis[g.preis]))+(g.preis==='ohne'?'ein Preis fehlt':V.PREIS[g.preis])+'</small>':'')+
      (kurz?'':g.entscheidungen.filter(x=>x.wie!=='kg').map(x=>zeile('Entscheidung',punkt(ton(TON.entscheidung[x.e.weg]))+esc(x.e.thema)+' <small>'+esc(satzWeg(x.e))+'</small>')).join('')+zeile('Produkt',p?punkt(farbeVon(p))+esc(p.name):''));
  }
  // Im Reiter klappt die Zeile des Bauteils auf; die Farben bleiben.
  function gewaehlt(id){const g=id===null?null:verbund()?.nachTeil.get(id);if(!g||!document.querySelector('[data-bt]'))return;wort=nur='';nurDiese=null;offen=g.id;const f=document.querySelector('[data-bt-suche]');if(f)f.value='';frisch({alles:true});const li=document.querySelector('[data-gruppe="'+CSS.escape(g.id)+'"]');if(li)rolle(li)}

  const TUN={
    'bt-frage':k=>{frage=k.dataset.wert;nur='';frisch({alles:true})},'bt-nur':k=>{nur=nur===k.dataset.wert?'':k.dataset.wert;offen='';frisch({alles:true})},
    'bt-auf':k=>{const id=k.dataset.wert;halte(id,()=>{offen=offen===id?'':id;frisch()});const li=document.querySelector('[data-gruppe="'+CSS.escape(id)+'"]');li?.querySelector('button').focus({preventScroll:true});if(offen&&li&&li.getBoundingClientRect().bottom>innerHeight)rolle(li)},'bt-excel':excel,
    'bt-variante':k=>{const id=k.dataset.e,w=k.dataset.wert;if(probe.get(id)===w)probe.delete(id);else probe.set(id,w);halte(offen,()=>{frage='material';nur='';frisch({alles:true})});document.querySelector('[data-mo=bt-variante][data-e="'+CSS.escape(id)+'"][data-wert="'+CSS.escape(w)+'"]')?.focus({preventScroll:true})},'bt-zurueck':()=>{probe.clear();frisch({alles:true})},'bt-position':k=>o.oeffne('kosten',{id:verbund().kobe.id,position:k.dataset.wert}),'bt-entscheidung':k=>o.oeffne('listen',{liste:'entscheidungsliste',id:k.dataset.wert}),'bt-produkt':k=>o.oeffne('produkte',{id:k.dataset.wert}),
    'bt-alle':()=>{nurDiese=null;offen='';frisch({alles:true})}
  };
  return Object.freeze({lade,nochmal,verbund,seite,zeige,frisch,tippt,karte,gewaehlt,hin,TUN,daten:()=>daten,farben:holeFarben,farbe:id=>farbeVon(daten?.produkte.find(p=>p.id===id))});
}
root.TBA_MODELL_BAUTEILE=Object.freeze({einrichten});
})(window);
