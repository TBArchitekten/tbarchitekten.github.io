/* TBA Office · Modell: der Reiter «Bauablauf» (29.12.2026, Claude, Auftrag Gari). Der Bauzeitenplan des Projekts am Haus: Mit dem Regler wächst es Tag für Tag, was an dem Tag
   in Arbeit ist, steht in Blau da, was noch kommt, als feine Linie. Daneben die Vorgänge dieses Tages und der nächste Meilenstein. Verknüpft wird nichts von Hand; welches
   Bauteil zu welchem Vorgang gehört, rechnet modell-ablauf.js. Hier steht auch, wie weit jedes Gewerk vergeben ist («Bauteile → Vergabe»). Geschrieben wird nichts.
   window.TBA_MODELL_BAUABLAUF.einrichten({sb, projekt, stand, bild, ton, verbund, oeffne, neu, heute}) → Reiter */
(function(root){
'use strict';
const A=root.TBA_MODELL_ABLAUF,G=root.TBA_GEWERKE;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),viele=(n,e,p)=>n.toLocaleString('de-DE')+' '+(n===1?e:p);
const lang=n=>new Date(n*864e5).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}),kurz=n=>new Date(n*864e5).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',timeZone:'UTC'});
const woche=n=>{const d=new Date(n*864e5),t=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-t+3);const j=Date.UTC(d.getUTCFullYear(),0,4);return 1+Math.round(((d-j)/864e5-3+(new Date(j).getUTCDay()+6)%7)/7)};
const DAUER=15000;

function einrichten(o){
  const {sb,projekt,ton,neu}=o;let daten=null,laedt=null,tag=null,laeuft=0,vor=0,nur='',wunsch='',fremd='';
  const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data||[]};
  async function hole(){
    const [pl,lv,kv,gw,au]=await Promise.all([
      sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',projekt).eq('is_archived',false).in('phase',['LPH6','LPH8']).order('updated_at',{ascending:false}).limit(12),
      // Vom LV nur, was die Vergabe sagt: Die Angebote selbst sind groß.
      sb.from('office_vergaben').select('id,ve,titel,gewerke:state->lv->gewerke,termine:state->vergabe->termine,angebot:state->angebote->0->id').eq('project_id',projekt).eq('is_archived',false).limit(200),
      sb.from('office_kostenvergleiche').select('id,titel,bieter:state->bieter').eq('project_id',projekt).eq('is_archived',false).limit(200),
      sb.from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge').limit(200),
      // Aufträge sieht das Projektteam; ohne sie gilt, was die Pläne sagen.
      sb.from('office_auftraege').select('vergabe_id,titel,gewerke,auftrag_cent,auftrag_am').eq('project_id',projekt).eq('is_archived',false).limit(200)]);
    const plaene=muss(pl),bau=plaene.filter(p=>p.phase==='LPH8'),katalog=G.index(muss(gw));return {plaene,bau:bau.find(p=>p.state?.project?.entwurf!==true)||bau[0]||null,katalog,vergaben:A.vergaben({plaene,lvs:muss(lv),vergleiche:muss(kv),auftraege:au?.data||[],heute:o.heute(),katalog})};
  }
  function lade(){if(!laedt)laedt=hole().then(d=>{daten=d;const m=o.stand();if(m)m.ablauf=null;neu()}).catch(e=>{console.warn('Bauablauf',e?.message);daten={fehler:true,plaene:[],bau:null,katalog:G.index(null),vergaben:new Map()};neu()});return laedt}
  /* Je Stand des Modells einmal gerechnet */
  function ablauf(){
    const m=o.stand(),v=o.verbund();if(!m||!v)return null;if(!daten){void lade();return null}if(!daten.bau)return null;
    if(m.ablauf?.v!==v){const x=A.ablauf({verbund:v,plan:daten.bau.state,geschosse:m.e.modell.geschosse,koerper:m.e.koerper,stoffe:id=>(m.teil.get(id)?.schichten||[]).map(q=>s(q.stoff)),katalog:daten.katalog});
      // Ohne eigenen Vorgang gilt, was für das Bauteil gilt, zu dem es gehört; sonst erscheint es zum Schluss.
      const wann=new Map([...x.teile].map(([id,l])=>[id,l[0].von]));for(const t of m.e.modell.teile)if(!wann.has(t.id)&&t.von&&wann.has(t.von))wann.set(t.id,wann.get(t.von));m.ablauf={v,x,wann};const h=A.nr(o.heute());if(tag===null||tag<x.von||tag>x.bis)tag=h>=x.von&&h<=x.bis?h:x.bis}
    if(wunsch){const v=m.ablauf.x.vorgaenge.find(q=>q.id===wunsch&&q.teile.length);fremd=v?'':s(daten.bau.state.tasks?.find(t=>s(t?.id)===wunsch)?.name)||'Dieser Vorgang';nur=v?v.id:'';if(v)tag=v.bis;wunsch=''}
    return m.ablauf;
  }
  // Hinter dem Plan, an dem gezeigten Tag schon fällig
  const hinten=(x,n)=>A.hinten(x,o.heute()).filter(v=>v.teile.length&&v.bis<n);
  const jetzt=(x,n)=>x.vorgaenge.filter(v=>v.teile.length&&v.von<=n&&v.bis>=n),name=c=>daten.katalog.name(c)||c,knapp=t=>s(t).replace(/\s*\([^)]*\)\s*$/,'');

  /* ---------- Das Bild ---------- */
  function zeige(){
    const b=o.bild(),a=b&&ablauf();if(!a){b?.bauzeit(null);return}const {x,wann}=a;b.bauzeit(wann,x.bis);b.tag(tag);male(a);
  }
  function male(a){
    const b=o.bild();if(!b)return;const {x}=a,v=nur?x.vorgaenge.find(q=>q.id===nur):null,ids=v?v.teile:[...x.teile].filter(([,l])=>A.stand(l,tag)==='jetzt').map(([id])=>id);const spaet=v?[]:hinten(x,tag).flatMap(q=>q.teile).filter(id=>!ids.includes(id));b.hervor([spaet.length&&{ids:spaet,farbe:ton('--m-attention-fill')},ids.length&&{ids,farbe:ton('--m-blue')}].filter(Boolean),{geister:false});
  }
  const weg=()=>{halt();o.bild()?.bauzeit(null)};

  /* ---------- Die Seite ---------- */
  function seite(){
    if(!daten||!o.verbund()){void lade();return '<p class="meta">Wird geladen …</p>'}if(daten.fehler)return '<h2>Bauablauf</h2><p>Der Bauzeitenplan lädt gerade nicht.</p><p class="mo-los"><button type="button" class="btn" data-mo="ba-nochmal">Noch einmal versuchen</button></p>';const a=ablauf();if(!a)return '<h2>Kein Bauzeitenplan</h2><p>Mit dem Bauzeitenplan des Projekts wächst das Haus hier Tag für Tag.</p>';const {x}=a;
    if(!x.teile.size)return '<h2>Bauablauf</h2><p>Kein Vorgang des Bauzeitenplans passt zu einem Bauteil dieses Modells. Es zählen Gewerk, Bauteil und Geschoss im Namen des Vorgangs.</p>'+knoepfe();
    return '<div class="ba" data-ba><div class="ba-kopf" data-ba-kopf>'+kopf(x)+'</div><div class="ba-regler"><button type="button" class="ba-spiel" data-mo="ba-spiel" aria-label="'+(laeuft?'Anhalten':'Abspielen')+'">'+zeichen()+'</button><span class="ba-bahn"><input type="range" min="'+x.von+'" max="'+x.bis+'" step="1" value="'+tag+'" data-ba-tag aria-label="Tag im Bauzeitenplan" aria-valuetext="'+esc(lang(tag))+'">'+marken(x)+'</span></div>'+
      (daten.bau.state?.project?.entwurf===true?'<p class="meta">Der Bauzeitenplan ist noch ein Entwurf.</p>':'')+'<div data-ba-liste>'+liste(x)+'</div>'+rest(x)+knoepfe()+'</div>';
  }
  const zeichen=()=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="'+(laeuft?'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z':'M8.5 5.2v13.6L19.2 12z')+'"/></svg>';
  const kopf=x=>{const n=[...x.teile.values()].filter(l=>l[0].von<=tag).length;return '<p class="mo-summe"><b>'+esc(lang(tag))+'</b> KW '+woche(tag)+'</p><p class="meta">'+(n===x.teile.size?'Nach dem Plan steht alles.':'Nach dem Plan '+(n===1?'steht 1 Bauteil':'stehen '+n.toLocaleString('de-DE')+' Bauteile')+', '+viele(x.teile.size-n,'kommt','kommen')+' noch.')+'</p>'};
  // Meilensteine als Striche unter dem Regler; Heute als eigener
  const marken=x=>{const p=n=>((n-x.von)/Math.max(1,x.bis-x.von)*100).toFixed(2),h=A.nr(o.heute());return '<span class="ba-marken" aria-hidden="true">'+x.meilensteine.map(m=>'<i style="left:'+p(m.tag)+'%" title="'+esc(m.name+', '+kurz(m.tag))+'"></i>').join('')+(h>=x.von&&h<=x.bis?'<i class="heute" style="left:'+p(h)+'%" title="Heute"></i>':'')+'</span>'};
  const zeile=(v,dazu)=>'<li><button type="button" data-mo="ba-vorgang" data-wert="'+esc(v.id)+'" aria-pressed="'+(nur===v.id)+'"><i class="bt-nr" title="'+esc(name(v.gewerk))+'">'+esc(v.gewerk)+'</i><span>'+esc(v.name)+'<small>'+esc(dazu)+'</small></span></button></li>';
  function liste(x){
    const spaet=hinten(x,tag),l=jetzt(x,tag),danach=x.vorgaenge.filter(v=>v.teile.length&&v.von>tag).slice(0,l.length?3:4),m=x.meilensteine.find(q=>q.tag>=tag),fertig=v=>v.teile.filter(id=>{const e=x.teile.get(id).find(q=>q.v===v);return e.bis<tag}).length,wahl=nur&&![...spaet,...l,...danach].some(v=>v.id===nur)?x.vorgaenge.find(v=>v.id===nur):null;
    return (fremd?'<p class="meta">'+esc(fremd)+' hat in diesem Modell kein Bauteil.</p>':'')+(wahl?'<ul class="ba-liste">'+zeile(wahl,kurz(wahl.von)+' bis '+kurz(wahl.bis)+' · '+viele(wahl.teile.length,'Bauteil','Bauteile'))+'</ul>':'')+(spaet.length?'<h3 class="ba-spaet">Hinter dem Plan</h3><ul class="ba-liste">'+spaet.map(v=>zeile(v,'sollte am '+kurz(v.bis)+' fertig sein'+(v.stand?', steht bei '+v.stand+' %':''))).join('')+'</ul>':'')+(l.length?'<h3>In Arbeit</h3><ul class="ba-liste">'+l.map(v=>zeile(v,'bis '+kurz(v.bis)+(v.teile.length>1?' · '+fertig(v)+' von '+v.teile.length+' Bauteilen':''))).join('')+'</ul>':'<p class="meta">'+(tag>=x.vorgaenge.reduce((n,v)=>Math.max(n,v.bis),0)?'Am Haus ist nichts mehr in Arbeit.':'An diesem Tag ist am Haus nichts in Arbeit.')+'</p>')+
      (danach.length?'<h3>Danach</h3><ul class="ba-liste">'+danach.map(v=>zeile(v,'ab '+kurz(v.von)+' · '+viele(v.teile.length,'Bauteil','Bauteile'))).join('')+'</ul>':'')+(m?'<p class="ba-marke"><b>'+esc(m.name)+'</b> '+(m.tag===tag?'an diesem Tag':'am '+esc(kurz(m.tag)))+'</p>':'');
  }
  function rest(x){
    const z=[...x.ohneTermin];return (x.ohneTeil.length||z.length?'<details class="bt-rest"><summary>Ohne Gegenstück: '+[x.ohneTeil.length&&viele(x.ohneTeil.length,'Vorgang','Vorgänge'),z.length&&viele(z.length,'Bauteil','Bauteile')].filter(Boolean).join(', ')+'</summary>'+
      (x.ohneTeil.length?'<p class="meta">Diese Vorgänge haben im Modell kein Bauteil.</p><ul class="ba-liste">'+x.ohneTeil.map(v=>'<li><span class="ba-fest"><i class="bt-nr">'+esc(v.gewerk)+'</i><span>'+esc(v.name)+'<small>'+kurz(v.von)+' bis '+kurz(v.bis)+'</small></span></span></li>').join('')+'</ul>':'')+(z.length?'<p class="meta">'+viele(z.length,'Bauteil findet','Bauteile finden')+' keinen Vorgang und '+(z.length===1?'erscheint':'erscheinen')+' zum Schluss. <button type="button" class="mo-link" data-mo="ba-ohne">Zeigen</button></p>':'')+'</details>':'');
  }
  const knoepfe=()=>'<p class="mo-los"><button type="button" class="btn" data-mo="ba-plan">Bauzeitenplan</button></p>';
  /* Nur, was sich mit dem Tag ändert; der Regler behält Finger und Fokus. Bleibt die Liste gleich, bleiben auch ihre Zeilen. */
  function frisch(){
    const e=document.querySelector('[data-ba]'),a=ablauf();if(!e||!a)return;e.querySelector('[data-ba-kopf]').innerHTML=kopf(a.x);const l=e.querySelector('[data-ba-liste]'),h=liste(a.x),f=document.activeElement?.dataset?.mo==='ba-vorgang'&&l.contains(document.activeElement)?document.activeElement.dataset.wert:'';if(gezeigt.get(l)!==h){gezeigt.set(l,h);l.innerHTML=h;if(f)l.querySelector('[data-wert="'+CSS.escape(f)+'"]')?.focus({preventScroll:true})}
    const r=e.querySelector('[data-ba-tag]');if(Number(r.value)!==tag)r.value=String(tag);r.setAttribute('aria-valuetext',lang(tag));const k=e.querySelector('.ba-spiel'),n=laeuft?'Anhalten':'Abspielen';if(k.getAttribute('aria-label')!==n){k.innerHTML=zeichen();k.setAttribute('aria-label',n)}o.bild()?.tag(tag);male(a);
  }

  /* ---------- Hand ---------- */
  /* Wer in der Seite drückt, hält den Tag an, bis er loslässt: Sonst wechselt unter dem Finger, was er drückt, und der Klick geht verloren. */
  const gezeigt=new WeakMap();let ruht=0;const drueckt=e=>{if(e.target.closest?.('[data-ba]'))ruht=Infinity},laesst=()=>{if(ruht===Infinity)ruht=performance.now()+350};
  const hoere=an=>{const f=an?'addEventListener':'removeEventListener';ruht=0;document[f]('pointerdown',drueckt,true);document[f]('pointerup',laesst,true);document[f]('pointercancel',laesst,true)};
  function halt(){if(laeuft)cancelAnimationFrame(laeuft);laeuft=0;hoere(false)}
  function spiel(){
    if(laeuft){halt();frisch();return}const a=ablauf();if(!a)return;const {x}=a;nur=fremd='';if(tag>=x.bis)tag=x.von;let zuletzt=0,genau=tag;const je=(x.bis-x.von)/DAUER;vor=0;
    const geh=t=>{if(!document.querySelector('[data-ba]')){halt();return}if(vor&&t>=ruht)genau+=(t-vor)*je;vor=t;if(t<ruht){laeuft=requestAnimationFrame(geh);return}const n=Math.min(x.bis,Math.round(genau));if(n!==tag&&(t-zuletzt>60||n===x.bis)){zuletzt=t;tag=n;frisch()}if(tag>=x.bis){laeuft=0;hoere(false);frisch();return}laeuft=requestAnimationFrame(geh)};laeuft=requestAnimationFrame(geh);hoere(true);frisch();
  }
  const zieht=e=>{if(!e.target.matches('[data-ba-tag]'))return false;halt();nur=fremd='';tag=Number(e.target.value);frisch();return true};
  const TUN={'ba-spiel':spiel,'ba-nochmal':()=>{daten=laedt=null;neu()},'ba-plan':()=>o.oeffne(daten.bau?.id||''),'ba-ohne':()=>{const a=ablauf();nur='';o.bild()?.hervor([{ids:a.x.ohneTermin,farbe:ton('--m-attention-fill')}],{geister:false})},
    'ba-vorgang':k=>{const a=ablauf(),v=a.x.vorgaenge.find(q=>q.id===k.dataset.wert);halt();fremd='';if(nur===v.id)nur='';else{nur=v.id;if(tag<v.von||tag>v.bis)tag=v.bis}frisch();if(nur)o.bild()?.hin(v.teile)}};

  /* ---------- Am einzelnen Bauteil, und für «Bauteile → Vergabe» ---------- */
  function karte(id,{lang=false}={}){
    const g=o.verbund()?.nachTeil.get(id);if(!g||!daten||!daten.bau&&!daten.vergaben.size)return '';const l=ablauf()?.x.teile.get(id)||[],eig=l.filter(q=>q.eigen),w=gewerk(g),zeile=(n,x)=>x?'<div><dt>'+n+'</dt><dd>'+x+'</dd></div>':'',tage=q=>esc(kurz(q.von)+(q.bis>q.von?' bis '+kurz(q.bis):''));
    return zeile('Gewerk',w?esc(knapp(name(w)))+(satz(w)?' <small>'+esc(satz(w))+'</small>':''):'')+(lang?zeile('Vorgänge',l.length?'<ul class="mo-dazu ba-vorgaenge">'+l.map(q=>'<li>'+esc(knapp(q.v.name))+' <small>'+tage(q)+'</small></li>').join('')+'</ul>':''):zeile('Einbau',eig.length?tage({von:eig[0].von,bis:Math.max(...eig.map(q=>q.bis))}):''));
  }
  // Alle Gewerke einer Zeile; das erste stellt das Bauteil her, die anderen arbeiten danach daran.
  const jeGruppe=new WeakMap();
  function wer(g){
    if(!jeGruppe.has(g)){const e=g.teile[0],l=A.gewerke(e,g,{katalog:daten.katalog,stoffe:(o.stand().teil.get(e.id)?.schichten||[]).map(q=>s(q.stoff))}),b=l.find(x=>x.kg===g.kg)||l[0];jeGruppe.set(g,b?[...new Set([b,...l].map(x=>x.code))]:[])}return jeGruppe.get(g);
  }
  const gewerk=g=>wer(g)[0]||'',stufe=c=>{const v=daten.vergaben.get(c);return v?.spaet?'spaet':v?.stufe||'offen'};
  // Für das Excel der Bauteile: Gewerk, Vergabe, Einbau von und bis; nur wenn das Projekt Vergaben oder einen Bauzeitenplan hat.
  const spalten=()=>daten&&(daten.bau||daten.vergaben.size)?(id,g)=>{const w=gewerk(g),l=(ablauf()?.x.teile.get(id)||[]).filter(q=>q.eigen);return [w?name(w):'',w?satz(w):'',...(l.length?[l[0].von,Math.max(...l.map(q=>q.bis))].map(n=>({datum:n+25569})):['',''])]}:null;
  const satz=c=>A.satz(daten.vergaben.get(c),daten.vergaben.size>0);
  return Object.freeze({lade,daten:()=>daten,hin:id=>{wunsch=s(id)},seite,zeige,weg,zieht,karte,TUN,vergabe:Object.freeze({da:()=>!!daten?.vergaben.size,wer,gewerk,stufe,satz,name:c=>knapp(name(c)),spalten,code:c=>daten.katalog.aufloesen(c),je:l=>A.jeGewerk(l,wer,daten.katalog)}),frisch,zustand:()=>({tag:tag===null?'':A.tag(tag),laeuft:!!laeuft,nur}),setze:t=>{tag=A.nr(t);frisch()}});
}
root.TBA_MODELL_BAUABLAUF=Object.freeze({einrichten});
})(window);
