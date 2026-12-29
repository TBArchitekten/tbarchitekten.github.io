/* TBA Office · Pages: das Haus im Browser (29.12.2026, Claude, Auftrag Gari). Die Bauherrschaft dreht das Haus, geht Geschoss für Geschoss hinein und sieht, wo eine
   vorgelegte Entscheidung an ihm steckt: jede Variante in der Farbe ihres Materials, die Bodenbeläge im Grundriss, je Strategie. Gewählt wird bei der Entscheidung selbst,
   dort stehen Folgen und Beträge. Die Datei ist die leichte Fassung aus modell-ansicht.js, gezeichnet wird mit modell-3d.js wie im Office; was wo steckt, sagt die Tür.
   window.TBA_PAGES_HAUS.einrichten(element, {holeDatei, zurEntscheidung, bis}) → {setze({entscheidungen, wo, stand}), hin(id), ende()} */
(function(root){
'use strict';
const A=root.TBA_MODELL_ANSICHT,D3=root.TBA_MODELL_3D;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qm=x=>x>0?Number(x).toLocaleString('de-DE',{maximumFractionDigits:x<20?1:0})+' m²':'',ton=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const kurz=n=>{const t=s(n).trim();for(const [r,f] of [[/^(\d+)?\.?\s*(?:obergeschoss|og)(?![a-zäöü])/i,x=>(x[1]?x[1]+'. ':'')+'OG'],[/^(\d+)?\.?\s*(?:untergeschoss|ug)(?![a-zäöü])/i,x=>(x[1]?x[1]+'. ':'')+'UG'],[/^(?:erdgeschoss|eg)(?![a-zäöü])/i,()=>'EG'],[/^(?:keller(?:geschoss)?|kg)(?![a-zäöü])/i,()=>'KG'],[/^(?:dachgeschoss|dg)(?![a-zäöü])/i,()=>'DG']]){const x=r.exec(t);if(x)return f(x)}return t.length>12?t.slice(0,11)+'…':t};
// Ein Belag ohne Farbe und ohne Foto bekommt einen dieser Töne, der Reihe nach
const TOENE=['--m-stift-sand','--m-stift-himmel','--m-stift-oliv','--m-stift-rosa','--m-stift-grau2','--m-stift-gelb','--m-stift-violett','--m-stift-braun'];

function einrichten(el,o){
  let H=null,bild=null,tot=false,L=[],WO={strategien:[],entscheidungen:{}},wunsch='';const Z={geschoss:null,auf:'',variante:{},strategie:'',belag:''},fotoFarbe=new Map();
  el.innerHTML='<div class="hs"><section class="hs-bild" aria-label="Das Haus"><p class="hs-warten" role="status">Das Haus wird geladen …</p></section><div class="hs-leiste"></div><aside class="hs-wahl" aria-label="Zur Entscheidung" hidden></aside></div>';
  const $=q=>el.querySelector(q),melde=t=>{const e=$('.hs-warten');if(!e)return;e.hidden=!t;e.textContent=t};

  /* ---------- Was es zu sehen gibt ---------- */
  const ort=e=>WO.entscheidungen?.[e.id]||null,teile=()=>L.filter(e=>ort(e)?.teile?.length),belaege=()=>L.filter(e=>ort(e)?.belag),strategien=()=>WO.strategien?.length?WO.strategien:[''];
  const inStrategie=(e,st)=>ort(e)?.belag?.[st]||null,option=(e,id)=>e.optionen.find(x=>x.id===id),gewaehlt=e=>e.wahl?.aktuell?s(e.wahl.variante):'',erste=e=>[Z.variante[e.id],gewaehlt(e),e.empfehlung].find(id=>id&&option(e,id))||e.optionen[0]?.id||'';
  const farbeVon=x=>x?s(x.farbe)||fotoFarbe.get(x.bild)||'':'';
  function farbeBelag(e){const f=farbeVon(option(e,erste(e)));if(f)return f;const i=belaege().indexOf(e);return ton(TOENE[Math.max(0,i)%TOENE.length])}
  // Hat eine Variante ein Foto, aber keine Farbe, nimmt das Haus die mittlere aus der Mitte des Fotos.
  async function holeFarben(){
    const l=L.flatMap(e=>e.optionen).filter(x=>x.bild&&!x.farbe&&!fotoFarbe.has(x.bild));if(!l.length||!root.TBA_BILDFARBE)return;for(const x of l)fotoFarbe.set(x.bild,'');
    await Promise.all(l.map(async x=>{fotoFarbe.set(x.bild,await root.TBA_BILDFARBE(x.bild))}));if(!tot&&l.some(x=>fotoFarbe.get(x.bild))){wahl();faerbe()}
  }

  /* ---------- Das Bild ---------- */
  const etage=()=>Z.geschoss===null?null:H.geschosse[Z.geschoss]||null;
  function schnitt(i,{hin=true}={}){
    Z.geschoss=i;const g=etage();leiste();if(!bild)return;if(!g){bild.schneide(null);if(hin)bild.zuhause()}else{bild.schneide(g.hoehe+Math.min(1.2,g.bis!==null?(g.bis-g.hoehe)*.45:1.2));if(hin)bild.geschoss(g.hoehe-.3,g.hoehe+2)}faerbe();
  }
  /* Das Haus zeigt, was gerade offen ist: eine Variante an ihren Bauteilen, die Beläge auf den Böden, sonst die Räume mit ihren Namen */
  function faerbe(){
    if(!bild)return;const e=teile().find(x=>x.id===Z.auf),x=e&&option(e,erste(e)),w=e&&ort(e);bild.hervor(e?[{ids:w.teile,farbe:farbeVon(x)||ton('--m-blue')}]:[],{geister:!!w?.innen});
    if(Z.geschoss===null){bild.raeume([]);return}
    const je=new Map();if(Z.auf==='belaege')for(const b of belaege()){if(Z.belag&&Z.belag!==b.id)continue;for(const k of inStrategie(b,Z.strategie)?.raeume||[])je.set(k,b)}
    bild.raeume(H.raeume.filter(r=>r.geschoss===Z.geschoss).map(r=>({id:r.k,farbe:je.has(r.k)?farbeBelag(je.get(r.k)):ton(r.aussen?'--m-fill':'--m-paper'),name:r.name.length>18?r.name.slice(0,17)+'…':r.name,mass:qm(r.q)})));
  }

  /* ---------- Daneben ---------- */
  function leiste(){
    const l=H?.geschosse.length?[['','Ganzes Haus'],...H.geschosse.map((g,i)=>[i,g.name]).reverse()]:[];
    $('.hs-leiste').innerHTML=!H||!bild?'':'<div class="umschalter" role="group" aria-label="Geschosse">'+l.map(([i,n])=>'<button type="button" data-hs="geschoss" data-wert="'+i+'" aria-pressed="'+((i===''?null:i)===Z.geschoss)+'"'+(i===''?'':' title="'+esc(n)+'"')+'>'+esc(i===''?n:kurz(n))+'</button>').join('')+'</div><div class="umschalter"><button type="button" data-hs="oben">Von oben</button></div>';
  }
  const probe=(x,f)=>'<span class="hs-probe"'+(f?' style="background-color:'+esc(f)+'"':'')+' aria-hidden="true">'+(x?.bild?'<img src="'+esc(x.bild)+'" alt="" loading="lazy">':f?'':esc(x?.id||''))+'</span>',titel=e=>e.thema||e.frage;
  function wahl(){
    const t=teile(),b=belaege(),w=$('.hs-wahl');w.hidden=!t.length&&!b.length;$('.hs').classList.toggle('ohne-wahl',w.hidden);if(w.hidden){w.innerHTML='';return}
    const kopf=(id,name,dazu)=>'<h2><button type="button" data-hs="auf" data-wert="'+esc(id)+'" aria-expanded="'+(Z.auf===id)+'"><span>'+esc(name)+'</span>'+(dazu?'<small>'+esc(dazu)+'</small>':'')+'</button></h2>';
    const frage=e=>{const auf=Z.auf===e.id,jetzt=erste(e);return '<section class="hs-frage'+(auf?' auf':'')+'">'+kopf(e.id,titel(e),e.bis?'bis '+o.datum(e.bis):'')+(auf?'<ul>'+e.optionen.map(x=>'<li><button type="button" data-hs="variante" data-e="'+esc(e.id)+'" data-wert="'+esc(x.id)+'" aria-pressed="'+(x.id===jetzt)+'">'+probe(x,farbeVon(x))+'<span><b>'+esc(x.text||x.produkt||'Variante '+x.id)+'</b><small>'+esc(['Variante '+x.id,x.id===gewaehlt(e)?o.wahlText:x.id===e.empfehlung?'Empfehlung des Büros':''].filter(Boolean).join(' · '))+'</small></span></button></li>').join('')+'</ul>'+zur(e.id):'')+'</section>'};
    const boden=()=>{const auf=Z.auf==='belaege',st=strategien(),da=b.filter(e=>inStrategie(e,Z.strategie));return '<section class="hs-frage'+(auf?' auf':'')+'">'+kopf('belaege','Bodenbeläge','')+(auf?(st.length>1?'<div class="umschalter" role="group" aria-label="Strategie">'+st.map(x=>'<button type="button" data-hs="strategie" data-wert="'+esc(x)+'" aria-pressed="'+(x===Z.strategie)+'">Strategie '+esc(x)+'</button>').join('')+'</div>':'')+
      (da.length?'<ul>'+da.map(e=>{const x=option(e,erste(e));return '<li><button type="button" data-hs="belag" data-wert="'+esc(e.id)+'" aria-pressed="'+(Z.belag===e.id)+'">'+probe(x,farbeBelag(e))+'<span><b>'+esc(titel(e))+'</b><small>'+esc([qm(inStrategie(e,Z.strategie).flaeche),x?.produkt&&x.produkt!==titel(e)?x.produkt:''].filter(Boolean).join(' · '))+'</small></span></button></li>'}).join('')+'</ul>':'<p class="meta">Dazu ist noch nichts vorgelegt.</p>')+zur(Z.belag||da[0]?.id):'')+'</section>'};
    w.innerHTML=(b.length?boden():'')+t.map(frage).join('');
  }
  const zur=id=>id?'<button type="button" class="lnk" data-hs="zur" data-wert="'+esc(id)+'">Zur Entscheidung</button>':'';

  /* ---------- Hand ---------- */
  function auf(id){
    if(Z.auf===id||!id){Z.auf='';Z.belag='';wahl();faerbe();return}Z.auf=id;Z.belag='';
    if(id==='belaege'){
      const st=strategien();if(!st.includes(Z.strategie)||!belaege().some(e=>inStrategie(e,Z.strategie)))Z.strategie=st.find(x=>belaege().some(e=>inStrategie(e,x)))??st[0];
      wahl();const raeume=new Set(belaege().flatMap(e=>inStrategie(e,Z.strategie)?.raeume||[])),je=new Map();for(const r of H?.raeume||[])if(raeume.has(r.k)&&r.geschoss>=0)je.set(r.geschoss,(je.get(r.geschoss)||0)+r.q);
      const wo=[...je].sort((a,c)=>c[1]-a[1])[0]?.[0];if(wo!==undefined&&!je.has(Z.geschoss))return schnitt(wo);faerbe();return;
    }
    // Was außen steckt, sieht man am ganzen Haus; im Schnitt bliebe die Hälfte weg.
    wahl();const e=teile().find(x=>x.id===id);if(e&&!ort(e).innen&&Z.geschoss!==null)return schnitt(null);faerbe();
  }
  function hin(id){if(!H||!L.length){wunsch=id;return}wunsch='';const e=L.find(x=>x.id===id),w=e&&ort(e);if(!w)return;Z.auf='';if(w.belag){const st=strategien().find(x=>w.belag[x]);if(st!==undefined)Z.strategie=st;auf('belaege');Z.belag=id;wahl();faerbe()}else auf(id)}
  const TUN={geschoss:k=>schnitt(k.dataset.wert===''?null:Number(k.dataset.wert)),oben:()=>bild?.vonOben(),auf:k=>auf(k.dataset.wert),variante:k=>{Z.variante[k.dataset.e]=k.dataset.wert;wahl();faerbe()},strategie:k=>{Z.strategie=k.dataset.wert;Z.belag='';Z.auf='';auf('belaege')},belag:k=>{const id=k.dataset.wert;Z.belag=Z.belag===id?'':id;wahl();const w=ort(L.find(e=>e.id===id))?.belag?.[Z.strategie],hier=H.raeume.filter(r=>w?.raeume.includes(r.k));if(Z.belag&&hier.length&&!hier.some(r=>r.geschoss===Z.geschoss))return schnitt(hier.sort((a,b)=>b.q-a.q)[0].geschoss);faerbe()},zur:k=>o.zurEntscheidung(k.dataset.wert)};
  // Der Knopf, den jemand gerade benutzt hat, behält den Fokus, auch wenn seine Zeile neu geschrieben wird.
  const klick=e=>{const k=e.target.closest('[data-hs]');if(!k||!TUN[k.dataset.hs])return;const {hs,wert,e:von}=k.dataset;TUN[hs](k);if(!k.isConnected)el.querySelector('[data-hs="'+hs+'"]'+(wert===undefined?'':'[data-wert="'+CSS.escape(wert)+'"]')+(von?'[data-e="'+CSS.escape(von)+'"]':''))?.focus({preventScroll:true})};
  el.addEventListener('click',klick);
  // Ein Tippen auf das Haus öffnet die Entscheidung, die dort steckt.
  const imBild=k=>{const e=k===null?null:teile().find(x=>ort(x).teile.includes(k));if(e&&Z.auf!==e.id)auf(e.id)};

  (async()=>{
    try{
      const [h,B]=[A.lies(await o.holeDatei()),$('.hs-bild')];if(tot)return;H=h;const art=new Map(h.gruppen.map(g=>[g.k,g.art]));
      try{bild=await D3.einrichten(B,{gewaehlt:imBild,grund:'--m-paper',verloren:()=>melde('Das Bild ist abgestürzt. Bitte die Seite neu laden.')})}catch(x){melde(/kein 3D/.test(x?.message)?'Dieses Gerät zeigt kein 3D.':'Das Bild lädt nicht. Bitte die Seite neu laden.');wahl();return}
      if(tot){bild.ende();return}bild.zeige({netze:h.netze,koerper:h.koerper,box:h.box,art:k=>art.get(k)||null});melde('');leiste();wahl();if(wunsch)hin(wunsch);
    }catch(x){console.warn('Haus',x?.message);if(!tot)melde('Das Haus ließ sich nicht laden. Bitte die Seite neu laden.')}
  })();
  return Object.freeze({
    setze({entscheidungen=[],wo=null}={}){L=entscheidungen;WO=wo||{strategien:[],entscheidungen:{}};if(Z.auf&&!(Z.auf==='belaege'?belaege().length:teile().some(e=>e.id===Z.auf)))Z.auf='';wahl();faerbe();void holeFarben();if(wunsch&&H)hin(wunsch)},
    hin,male:()=>bild?.male(),zustand:()=>({...Z,bild:bild?.zustand()||null}),ende(){tot=true;el.removeEventListener('click',klick);bild?.ende();el.replaceChildren()}
  });
}
root.TBA_PAGES_HAUS=Object.freeze({einrichten});
})(window);
