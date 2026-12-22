/* TBA Office · Machbarkeit, die Zeichenfläche (22.12.2026, Claude): Lageplan mit Unterlage, zeichnen und fassen mit Maus, Finger oder
   Stift, und die Ansicht zum Drehen. Sie kennt nur Meter; was gezeichnet ist, geht über ctx zurück an machbarkeit.js. */
(()=>{
'use strict';
const K=window.TBA_MACHBARKEIT,B=window.TBA_MB_BILD,esc=B.esc,f=n=>(Math.round(n*1000)/1000).toString(),zahl=n=>(Math.round(n*100)/100).toLocaleString('de-DE');
const WERKZEUG={
  auswahl:['Fassen','Anklicken wählt aus; Ecken und Häuser lassen sich ziehen. Leere Fläche ziehen verschiebt den Plan, Mausrad oder zwei Finger vergrößern.'],
  rechteck:['Rechteck','Zwei Punkte für die eine Seite, der dritte gibt die Tiefe.'],
  vieleck:['Vieleck','Ecke für Ecke anklicken; der erste Punkt oder die Eingabetaste schließt. Rücktaste nimmt den letzten Punkt weg.'],
  antippen:['Antippen','Eine Fläche anklicken, die im Plan von Linien umschlossen ist: ein Flurstück, die Straße, ein Haus.'],
  teilen:['Teilen','Zwei Punkte quer durch eine Fläche: dort wird sie geteilt.'],
  hoehe:['Höhe','Den Punkt anklicken, dann die Höhe eintragen.'],
  massstab:['Maßstab','Zwei Punkte anklicken, deren Entfernung bekannt ist, zum Beispiel die Enden der Maßstabsleiste.'],
  norden:['Norden','Den Nordpfeil im Plan nachziehen: erst das Ende, dann die Spitze.'],
  blick:['Blick','Vom Haus dorthin ziehen, wohin es schauen soll.']
};
function einrichten(el,ctx){
  let modus='plan',werk='auswahl',art='grundstueck',sicht=null,punkte=[],maus=null,fang=null,zug=null,frei=false,bild=null,fertig=null;const finger=new Map();
  let von=null,steil=34,umgebung=true,sonne={an:false,tag:'maerz',stunde:12};
  el.innerHTML='<div class="mb-leiste"><div class="mb-umschalter" role="group" aria-label="Darstellung"><button type="button" data-modus="plan">Lageplan</button><button type="button" data-modus="ansicht">Ansicht</button></div><div class="mb-werkzeuge" role="group" aria-label="Zeichnen"></div><div class="mb-zoom"><button type="button" data-zoom="1" aria-label="Größer">+</button><button type="button" data-zoom="-1" aria-label="Kleiner">−</button><button type="button" data-zoom="0">Einpassen</button></div></div>'+
    '<div class="mb-buehne" tabindex="0" aria-label="Zeichnung"><svg xmlns="http://www.w3.org/2000/svg"><g data-g="plan"></g><g data-g="oben"></g></svg><div data-ansicht hidden></div><p class="mb-hinweis" aria-live="polite"></p><form class="mb-eingabe" hidden></form></div><div class="mb-sonne" hidden></div>';
  const $=q=>el.querySelector(q),buehne=$('.mb-buehne'),svg=$('.mb-buehne>svg'),gp=$('[data-g="plan"]'),go=$('[data-g="oben"]'),an=$('[data-ansicht]'),ein=$('.mb-eingabe');
  const st=()=>ctx.stand(),px=()=>{const b=svg.clientWidth||800;return (sicht?.b||60)/b};
  const meter=e=>{const m=svg.getScreenCTM();if(!m)return [0,0];const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return [p.x,-p.y]};
  function einpassen(){const o={flaechen:st().flaechen,haeuser:ctx.haeuser(),bild:bildAngabe()},r=B.rahmen(o,5),v=(svg.clientHeight||520)/(svg.clientWidth||800),b=Math.max(r.b,r.h/v);sicht={x:r.x+r.b/2-b/2,y:r.y+r.h/2-b*v/2,b}}
  const bildAngabe=()=>{const b=st().bild;return b&&bild&&b.an!==false?{href:bild.href,breite:bild.breite*b.m,hoehe:bild.hoehe*b.m,x:b.x||0,y:b.y||0,dreh:b.dreh||0}:null};
  const schattenJetzt=()=>{if(!sonne.an)return [];const g=ctx.feld().gelaende,r=ctx.regeln();return B.schatten(ctx.haeuser(),K.sonne(K.TAGE[sonne.tag],sonne.stunde,r.breite),r.nord,(x,y)=>K.gelaendeAn(g,x,y))};
  function zeige(){
    el.querySelectorAll('[data-modus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modus===modus)));const zeichnet=modus==='plan'&&ctx.zeichnen();
    $('.mb-werkzeuge').innerHTML=zeichnet?['auswahl','rechteck','vieleck',...(ctx.antippen&&bild&&st().bild?.geeicht?['antippen']:[]),...(st().flaechen.some(q=>q.p.length>2)?['teilen']:[]),'hoehe'].map(w=>'<button type="button" data-werk="'+w+'" aria-pressed="'+(werk===w)+'">'+WERKZEUG[w][0]+'</button>').join('')+'<button type="button" data-zurueck'+(ctx.kannZurueck()?'':' disabled')+'>Rückgängig</button>':'';
    $('.mb-zoom').hidden=modus!=='plan';svg.style.display=modus==='plan'?'':'none';an.hidden=modus!=='ansicht';
    if(modus==='plan')zeigePlan();else zeigeAnsicht();zeigeSonne();
  }
  function zeigePlan(){
    if(!sicht)einpassen();const h=(svg.clientHeight||520)/(svg.clientWidth||800);svg.setAttribute('viewBox',[sicht.x,sicht.y,sicht.b,sicht.b*h].map(f).join(' '));svg.classList.add('mb-plan');
    const s=st(),r=ctx.regeln(),rahmen={x:sicht.x,y:sicht.y,b:sicht.b,h:sicht.b*h};
    gp.innerHTML=B.plan({kataster:ctx.kataster?.(),karte:ctx.karte?.(),flaechen:s.flaechen,haeuser:ctx.haeuser(),feld:ctx.feld(),regeln:r,abstand:ctx.abstand(),bild:bildAngabe(),auswahl:ctx.auswahl(),schatten:schattenJetzt(),schrift:13*px(),hoehen:true,rahmen})+B.massstab(rahmen,true)+B.nordpfeil(rahmen,r.nord);zeigeOben();
    const w=WERKZEUG[werk];$('.mb-hinweis').textContent=ctx.zeichnen()||werk!=='auswahl'?(['rechteck','vieleck','antippen'].includes(werk)?B.FLAECHE[art]+': ':'')+w[1]:'';buehne.dataset.werk=werk;
  }
  function zeigeOben(){
    const p=px(),s=st(),a=s.flaechen.find(x=>x.id===ctx.auswahl());let t='';
    if(werk==='auswahl'&&a&&ctx.zeichnen())t+=a.p.map((q,i)=>'<circle class="mb-griff" data-ecke="'+i+'" cx="'+f(q[0])+'" cy="'+f(-q[1])+'" r="'+f(6.5*p)+'"/>').join('');
    const z=fang||maus,l=punkte.length&&z?[...punkte,z]:punkte;
    if(l.length){const r=werk==='rechteck'&&punkte.length===2&&z?ausDrei(punkte[0],punkte[1],z):null;t+='<path class="mb-entwurf" d="'+B.pfad(r||l,!!r)+'"/>'+punkte.map(q=>'<circle class="mb-punkt" cx="'+f(q[0])+'" cy="'+f(-q[1])+'" r="'+f(4*p)+'"/>').join('');
      if(z&&punkte.length){const u=punkte.at(-1),n=r?Math.hypot(r[2][0]-r[1][0],r[2][1]-r[1][1]):Math.hypot(z[0]-u[0],z[1]-u[1]);t+='<text class="mb-mass" x="'+f(z[0]+10*p)+'" y="'+f(-z[1]-10*p)+'" font-size="'+f(13*p)+'">'+zahl(n)+' m</text>'}}
    if(fang)t+='<circle class="mb-fang" cx="'+f(fang[0])+'" cy="'+f(-fang[1])+'" r="'+f(8*p)+'"/>';go.innerHTML=t;
  }
  function zeigeAnsicht(){
    if(von===null)von=((ctx.regeln().blick??180)+28)%360;
    an.innerHTML='<div class="mb-drehen">'+B.ansicht({flaechen:st().flaechen,haeuser:ctx.haeuser(),feld:ctx.feld(),regeln:ctx.regeln(),abstand:ctx.abstand(),von,steil,umgebung,schatten:schattenJetzt()})+'</div><div class="mb-blickwahl"><label>Drehen <input type="range" min="0" max="359" step="1" value="'+Math.round(von)+'" data-von></label><label>Höhe <input type="range" min="8" max="80" step="1" value="'+steil+'" data-steil></label><label class="mb-haken"><input type="checkbox" data-umgebung'+(umgebung?' checked':'')+'> Umgebung</label><span class="meta">Blick von '+K.richtungsName(von)+'</span></div>';$('.mb-hinweis').textContent='';
  }
  function zeigeSonne(){
    const s=$('.mb-sonne');if(!ctx.haeuser().length){s.hidden=true;return}s.hidden=false;const r=ctx.regeln(),o=K.sonne(K.TAGE[sonne.tag],sonne.stunde,r.breite),uhr=Math.floor(sonne.stunde)+':'+String(Math.round(sonne.stunde%1*60)).padStart(2,'0');
    if(!s.innerHTML||s.dataset.an!==String(sonne.an)){s.dataset.an=String(sonne.an);s.innerHTML='<label class="mb-haken"><input type="checkbox" data-sonne'+(sonne.an?' checked':'')+'> Sonne und Schatten</label>'+(sonne.an?'<select class="pb-input" data-tag aria-label="Tag"><option value="maerz">21. März</option><option value="juni">21. Juni</option><option value="dezember">21. Dezember</option></select><input type="range" min="5" max="20" step="0.25" value="'+sonne.stunde+'" data-stunde aria-label="Uhrzeit"><output></output>':'');if(sonne.an)s.querySelector('[data-tag]').value=sonne.tag}
    const a=s.querySelector('output');if(a)a.textContent=uhr+' Uhr Sonnenzeit · '+(o.hoehe>0?'Sonne '+Math.round(o.hoehe)+'° hoch aus '+K.richtungsName(o.richtung):'Sonne unter dem Horizont');
  }
  // ---------- Fangen ----------
  function fangen(p,e){
    if(e?.altKey)return null;const r=11*px();let best=null,d=r;for(const q of st().flaechen)for(const c of q.p){const n=Math.hypot(c[0]-p[0],c[1]-p[1]);if(n<d){d=n;best=[...c]}}for(const c of punkte){const n=Math.hypot(c[0]-p[0],c[1]-p[1]);if(n<d){d=n;best=[...c]}}if(best)return best;
    d=r*.8;for(const q of st().flaechen)if(q.p.length>2)for(let i=0;i<q.p.length;i++){const a=q.p[i],b=q.p[(i+1)%q.p.length],n=K.abstand(p,a,b);if(n<d){const l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=l?((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l:0;d=n;best=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}}return best;
  }
  // Mit der Umschalttaste rechtwinklig oder in Verlängerung der letzten Seite.
  function gerade(p,e){if(!e?.shiftKey||!punkte.length)return p;const u=punkte.at(-1),v=punkte.at(-2),w0=v?Math.atan2(u[1]-v[1],u[0]-v[0]):0,l=Math.hypot(p[0]-u[0],p[1]-u[1]),w=Math.round((Math.atan2(p[1]-u[1],p[0]-u[0])-w0)/(Math.PI/4))*Math.PI/4+w0;return [u[0]+l*Math.cos(w),u[1]+l*Math.sin(w)]}
  function ausDrei(a,b,c){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],t=(c[0]-a[0])*n[0]+(c[1]-a[1])*n[1];return [a,b,[b[0]+n[0]*t,b[1]+n[1]*t],[a[0]+n[0]*t,a[1]+n[1]*t]]}
  function werkzeug(w,o={}){werk=w;art=o.art||art;fertig=o.fertig||null;punkte=[];fang=null;maus=null;ein.hidden=true;ein.innerHTML='';if(modus!=='plan')modus='plan';zeige();if(w!=='auswahl')buehne.focus({preventScroll:true})}
  const abbrechen=()=>{punkte=[];fang=null;ein.hidden=true;ein.innerHTML='';if(['massstab','norden','blick'].includes(werk))werkzeug('auswahl');else zeigePlan()};
  function eingabe(label,platz,los){ein.hidden=false;ein.innerHTML='<label>'+esc(label)+'<input class="pb-input" inputmode="decimal" required placeholder="'+esc(platz)+'"></label><button class="btn btn-primary">Übernehmen</button><button type="button" class="btn btn-quiet" data-ab>Abbrechen</button>';ein.querySelector('[data-ab]').onclick=abbrechen;ein.onsubmit=e=>{e.preventDefault();const n=K.zahlVon(ein.querySelector('input').value);if(n===null)return;ein.hidden=true;ein.innerHTML='';los(n)};ein.querySelector('input').focus()}
  function tippen(p){
    if(werk==='rechteck'){punkte.push(p);if(punkte.length===3){const q=ausDrei(...punkte);punkte=[];if(K.flaeche(q)>.5)ctx.neu({art,p:q});else zeigePlan()}else zeigeOben();return}
    if(werk==='vieleck'){if(punkte.length>2&&Math.hypot(p[0]-punkte[0][0],p[1]-punkte[0][1])<11*px())return schliessen();if(!punkte.length||Math.hypot(p[0]-punkte.at(-1)[0],p[1]-punkte.at(-1)[1])>2*px())punkte.push(p);return zeigeOben()}
    if(werk==='antippen')return ctx.antippen(p,art);
    if(werk==='teilen'){punkte.push(p);if(punkte.length<2)return zeigeOben();const [a,b]=punkte;punkte=[];if(Math.hypot(b[0]-a[0],b[1]-a[1])<3*px())return zeigeOben();return ctx.teilen(a,b)}
    if(werk==='hoehe'){punkte=[p];zeigeOben();return eingabe('Höhe an diesem Punkt, m ü. NN','407,33',n=>{const q=punkte[0]||p;punkte=[];ctx.neu({art:'hoehe',p:[q],z:zahlText(n)},{bleibt:true})})}
    if(['massstab','norden','blick'].includes(werk)){punkte.push(p);if(punkte.length<2)return zeigeOben();const [a,b]=punkte,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<3*px()){punkte.pop();return}
      if(werk==='massstab')return eingabe('Entfernung zwischen den beiden Punkten in Metern','20',n=>{punkte=[];if(n>0)ctx.massstab(n/l,a);werkzeug('auswahl')});
      const w=Math.atan2(b[0]-a[0],b[1]-a[1])/Math.PI*180,wer=werk;punkte=[];if(wer==='norden')ctx.norden(Math.round(w*10)/10);else ctx.blick(Math.round(K.azimut([b[0]-a[0],b[1]-a[1]],ctx.regeln().nord)));werkzeug('auswahl')}
  }
  const zahlText=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false});
  function schliessen(){if(werk!=='vieleck'||punkte.length<3)return;const q=punkte;punkte=[];if(K.flaeche(q)>.5)ctx.neu({art,p:q});else zeigePlan()}
  // ---------- Zeigen, ziehen, vergrößern ----------
  svg.addEventListener('pointerdown',e=>{
    buehne.focus({preventScroll:true});svg.setPointerCapture?.(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);if(finger.size===2){zug={typ:'zwei',start:[...finger.values()].map(x=>[...x]),sicht:{...sicht}};return}
    const p=meter(e),ecke=e.target.closest?.('[data-ecke]'),haus=e.target.closest?.('[data-haus]'),fl=e.target.closest?.('[data-flaeche]');frei=false;
    if(werk==='auswahl'&&ecke)zug={typ:'ecke',i:Number(ecke.dataset.ecke),id:ctx.auswahl(),vor:true};
    else if(werk==='auswahl'&&haus&&ctx.hausZiehen())zug={typ:'haus',id:haus.dataset.haus,p,vor:true};
    else zug={typ:'schieben',x:e.clientX,y:e.clientY,sicht:{...sicht},ziel:haus?{haus:haus.dataset.haus}:fl?{flaeche:fl.dataset.flaeche}:null};
  });
  svg.addEventListener('pointermove',e=>{
    if(finger.has(e.pointerId))finger.set(e.pointerId,[e.clientX,e.clientY]);const p=meter(e);
    if(zug?.typ==='zwei'&&finger.size===2){const [a,b]=zug.start,[c,d]=[...finger.values()],k=(Math.hypot(a[0]-b[0],a[1]-b[1])||1)/(Math.hypot(c[0]-d[0],c[1]-d[1])||1),r=svg.getBoundingClientRect(),m0=zug.sicht.b/r.width,mx=(a[0]+b[0])/2-r.left,my=(a[1]+b[1])/2-r.top,nx=(c[0]+d[0])/2-r.left,ny=(c[1]+d[1])/2-r.top,nb=Math.max(5,Math.min(2000,zug.sicht.b*k)),m1=nb/r.width;sicht={b:nb,x:zug.sicht.x+mx*m0-nx*m1,y:zug.sicht.y+my*m0-ny*m1};return zeigePlan()}
    if(zug?.typ==='schieben'&&finger.size){const dx=e.clientX-zug.x,dy=e.clientY-zug.y;if(!frei&&Math.hypot(dx,dy)<5)return;frei=true;const m=px();sicht={...sicht,x:zug.sicht.x-dx*m,y:zug.sicht.y-dy*m};return zeigePlan()}
    if(zug?.typ==='ecke'){frei=true;fang=fangenOhne(p,e,zug.id);ctx.ecke(zug.id,zug.i,fang||p,zug.vor);zug.vor=false;return zeigePlan()}
    if(zug?.typ==='haus'){frei=true;ctx.hausNach(zug.id,[p[0]-zug.p[0],p[1]-zug.p[1]],zug.vor);zug.p=p;zug.vor=false;return}
    if(werk!=='auswahl'&&e.pointerType!=='touch'){fang=['norden','blick','antippen'].includes(werk)?null:fangen(p,e);maus=fang||gerade(p,e);zeigeOben()}
  });
  const fangenOhne=(p,e,id)=>{const alle=st().flaechen,weg=alle.find(x=>x.id===id);const merk=weg?.p;if(weg)weg.p=[];const q=fangen(p,e);if(weg)weg.p=merk;return q};
  const los=e=>{
    const z=zug;finger.delete(e.pointerId);if(finger.size)return;zug=null;fang=null;
    if(z?.typ==='ecke'||z?.typ==='haus'){if(frei)ctx.losgelassen();else if(z.typ==='haus')ctx.waehle({haus:z.id});return zeigePlan()}
    if(frei||z?.typ==='zwei'||e.type==='pointercancel')return;const p=meter(e);if(werk==='auswahl')return ctx.waehle(z?.ziel||null);const q=['norden','blick','antippen'].includes(werk)?p:fangen(p,e)||gerade(p,e);tippen(q);
  };
  svg.addEventListener('pointerup',los);svg.addEventListener('pointercancel',los);svg.addEventListener('dblclick',()=>{if(werk==='vieleck'){punkte.pop();schliessen()}});
  const zoome=(k,mx=.5,my=.5)=>{const h=(svg.clientHeight||520)/(svg.clientWidth||800),nb=Math.max(5,Math.min(2000,sicht.b*k));sicht={b:nb,x:sicht.x+(sicht.b-nb)*mx,y:sicht.y+(sicht.b-nb)*h*my};zeigePlan()};
  svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();zoome(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.004),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)},{passive:false});
  buehne.addEventListener('keydown',e=>{
    if(e.target.closest('input,select,textarea'))return;if(e.key==='Escape')abbrechen();else if(e.key==='Enter'&&werk==='vieleck'){e.preventDefault();schliessen()}
    else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();if(punkte.length){punkte.pop();zeigeOben()}else if(werk==='auswahl'&&ctx.auswahl())ctx.loesche(ctx.auswahl())}
    else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();ctx.zurueck()}
  });
  el.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.closest('.mb-eingabe'))return;
    if(b.dataset.modus){modus=b.dataset.modus;punkte=[];zeige();ctx.modusGeaendert?.(modus)}else if(b.dataset.werk){if(b.dataset.werk==='auswahl')werkzeug('auswahl');else ctx.beginne(b.dataset.werk)}else if(b.dataset.zurueck!==undefined)ctx.zurueck();
    else if(b.dataset.zoom!==undefined){const z=Number(b.dataset.zoom);if(!z){einpassen();zeigePlan()}else zoome(z>0?.75:1/.75)}
  });
  el.addEventListener('input',e=>{const t=e.target;if(t.dataset.von!==undefined){von=Number(t.value);dreheNur()}else if(t.dataset.steil!==undefined){steil=Number(t.value);dreheNur()}else if(t.dataset.umgebung!==undefined){umgebung=t.checked;dreheNur()}else if(t.dataset.sonne!==undefined){sonne.an=t.checked;zeige()}else if(t.dataset.tag!==undefined){sonne.tag=t.value;schattenNur()}else if(t.dataset.stunde!==undefined){sonne.stunde=Number(t.value);schattenNur()}});
  const schattenNur=()=>{modus==='plan'?zeigePlan():dreheNur();zeigeSonne()};
  function dreheNur(){const d=an.querySelector('.mb-drehen');if(!d)return zeigeAnsicht();d.innerHTML=B.ansicht({flaechen:st().flaechen,haeuser:ctx.haeuser(),feld:ctx.feld(),regeln:ctx.regeln(),abstand:ctx.abstand(),von,steil,umgebung,schatten:schattenJetzt()});const m=an.querySelector('.meta');if(m)m.textContent='Blick von '+K.richtungsName(von)}
  // In der Ansicht dreht Ziehen das Modell.
  let dreh=null;an.addEventListener('pointerdown',e=>{if(!e.target.closest('.mb-drehen'))return;dreh={x:e.clientX,y:e.clientY,von,steil};an.setPointerCapture?.(e.pointerId)});an.addEventListener('pointermove',e=>{if(!dreh)return;von=((dreh.von+(e.clientX-dreh.x)*.5)%360+360)%360;steil=Math.max(8,Math.min(80,dreh.steil+(e.clientY-dreh.y)*.25));dreheNur();const a=an.querySelector('[data-von]'),b=an.querySelector('[data-steil]');if(a)a.value=Math.round(von);if(b)b.value=Math.round(steil)});for(const t of ['pointerup','pointercancel'])an.addEventListener(t,()=>{dreh=null});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(modus==='plan'&&svg.clientWidth)zeigePlan()}).observe(buehne);
  return {zeige,zeigePlan,werkzeug,einpassen:()=>{sicht=null;zeige()},modus:m=>{if(m&&m!==modus){modus=m;punkte=[]}zeige();return modus},welcher:()=>modus,setzeBild:b=>{bild=b;sicht=null;zeige()},blickVon:()=>von,sonne:()=>sonne,WERKZEUG};
}
window.TBA_MB_ZEICHNEN={einrichten,WERKZEUG};
})();
