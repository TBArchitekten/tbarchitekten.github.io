/* TBA Office · Skizze (22.12.2026, Claude). Zeichnen im Notizbuch der Leitidee, mit Stift (iPad), Finger oder Maus; auf leerem
   Blatt oder über einem Bild, das wie unter Transparentpapier liegt. Der Druck des Stifts bestimmt die Stärke; sobald ein
   Stift schreibt, zählt der Handballen nicht mehr. Ergebnis ist ein PNG. window.TBA_SKIZZE.oeffnen({unterlage,fertig}). */
(()=>{
'use strict';
const STIFTE=[['fein','Fein',1.6,1],['mittel','Mittel',3.6,1],['marker','Marker',24,.28]];
const FARBEN=[['--m-ink','Tinte'],['--m-ink-faint','Grau'],['--m-error','Rot'],['--m-blue','Blau']];
const farbe=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const bildLaden=url=>new Promise((ja,nein)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ja(i);i.onerror=()=>nein(Error('Das Bild ließ sich nicht laden.'));i.src=url});

function oeffnen({unterlage=null,fertig,titel='Skizze'}){
  const d=document.createElement('dialog');d.className='sk';d.setAttribute('aria-label',titel);
  let stift=STIFTE[1],ton=FARBEN[0][0],radierer=false,mitStift=false,strich=null,breite=0,hoehe=0,bild=null,rahmen=null;const striche=[];
  d.innerHTML='<div class="sk-leiste"><div class="sk-gruppe" role="group" aria-label="Stift">'+STIFTE.map(([k,n])=>'<button type="button" data-stift="'+k+'" aria-pressed="'+(k==='mittel')+'">'+n+'</button>').join('')+'<button type="button" data-radierer aria-pressed="false">Radierer</button></div>'+
    '<div class="sk-gruppe" role="group" aria-label="Farbe">'+FARBEN.map(([v,n],i)=>'<button type="button" class="sk-ton" data-ton="'+v+'" aria-label="'+n+'" title="'+n+'" aria-pressed="'+(i===0)+'"><i style="background:var('+v+')"></i></button>').join('')+'</div>'+
    '<div class="sk-gruppe"><button type="button" data-zurueck disabled>Rückgängig</button><button type="button" data-raster aria-pressed="false">Raster</button></div>'+
    '<div class="sk-ende"><button type="button" class="btn btn-quiet" data-zu>Abbrechen</button><button type="button" class="btn btn-primary" data-fertig disabled>Speichern</button></div></div>'+
    '<div class="sk-blatt"><canvas class="sk-unter" aria-hidden="true"></canvas><canvas class="sk-ink" aria-label="Zeichenfläche"></canvas></div><p class="sk-melde" role="status"></p>';
  document.body.append(d);d.showModal();
  const $=q=>d.querySelector(q),blatt=$('.sk-blatt'),unter=$('.sk-unter'),ink=$('.sk-ink'),u=unter.getContext('2d'),c=ink.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);
  function groesse(){
    breite=Math.max(200,blatt.clientWidth);hoehe=Math.max(200,blatt.clientHeight);
    for(const x of [unter,ink]){x.width=Math.round(breite*dpr);x.height=Math.round(hoehe*dpr);x.style.width=breite+'px';x.style.height=hoehe+'px'}
    for(const x of [u,c]){x.setTransform(dpr,0,0,dpr,0,0);x.lineCap='round';x.lineJoin='round'}
  }
  function unterlageZeichnen(){
    u.clearRect(0,0,breite,hoehe);if(!bild)return;
    const f=Math.min((breite-32)/bild.naturalWidth,(hoehe-32)/bild.naturalHeight),w=bild.naturalWidth*f,h=bild.naturalHeight*f;
    rahmen=[(breite-w)/2,(hoehe-h)/2,w,h];u.globalAlpha=.55;u.drawImage(bild,...rahmen);u.globalAlpha=1;
  }
  const staerke=(s,p)=>s.stift[0]==='marker'?s.stift[2]:s.radierer?26:s.stift[2]*(.45+1.1*(p||.5));
  function stueck(s,i){
    const p=s.punkte,a=p[i-1]||p[i],b=p[i];
    c.globalCompositeOperation=s.radierer?'destination-out':'source-over';c.strokeStyle=c.fillStyle=s.ton;c.lineWidth=staerke(s,b[2]);
    if(p.length===1||i===0){c.beginPath();c.arc(b[0],b[1],c.lineWidth/2,0,7);c.fill();return}
    const m=(q,r)=>[(q[0]+r[0])/2,(q[1]+r[1])/2],v=p[i-2]?m(p[i-2],a):a,z=m(a,b);
    c.beginPath();c.moveTo(v[0],v[1]);c.quadraticCurveTo(a[0],a[1],z[0],z[1]);c.stroke();
  }
  // Ein fertiger Zug wird als Ganzes gezeichnet, wenn seine Stärke gleich bleibt (Marker, Finger, Maus): keine Nähte, und
  // der durchscheinende Marker dunkelt sich nicht selbst nach. Mit Stiftdruck bleibt er Stück für Stück, bis ans Ende.
  function ganz(s){
    const p=s.punkte,marker=s.stift[0]==='marker'&&!s.radierer;
    if(!marker&&p.some(q=>q[2]!==p[0][2])){p.forEach((_,i)=>stueck(s,i));const a=p.at(-2),b=p.at(-1);c.lineWidth=staerke(s,b[2]);c.beginPath();c.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);c.lineTo(b[0],b[1]);c.stroke();return}
    c.save();c.globalAlpha=marker?s.stift[3]:1;c.globalCompositeOperation=marker?'multiply':s.radierer?'destination-out':'source-over';c.strokeStyle=c.fillStyle=s.ton;c.lineWidth=staerke(s,p[0][2]);c.beginPath();
    if(p.length<2){c.arc(p[0][0],p[0][1],c.lineWidth/2,0,7);c.fill()}else{c.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)c.quadraticCurveTo(p[i-1][0],p[i-1][1],(p[i-1][0]+p[i][0])/2,(p[i-1][1]+p[i][1])/2);c.lineTo(p.at(-1)[0],p.at(-1)[1]);c.stroke()}
    c.restore();
  }
  function alles(){c.globalCompositeOperation='source-over';c.clearRect(0,0,breite,hoehe);striche.forEach(ganz);if(strich)ganz(strich)}
  function stand(){$('[data-zurueck]').disabled=!striche.length;$('[data-fertig]').disabled=!striche.length;const z=$('[data-zu]');z.textContent='Abbrechen';delete z.dataset.sicher}
  const punkt=e=>{const r=ink.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top,e.pointerType==='pen'?e.pressure:.5]};
  ink.addEventListener('pointerdown',e=>{
    if(e.pointerType==='pen')mitStift=true;if(mitStift&&e.pointerType==='touch'||e.button>0||strich)return;
    e.preventDefault();try{ink.setPointerCapture(e.pointerId)}catch{}
    strich={stift,ton:farbe(ton),radierer:radierer||e.buttons===32,punkte:[punkt(e)],id:e.pointerId};if(strich.stift[0]==='marker'&&!strich.radierer)alles();else stueck(strich,0);
  });
  ink.addEventListener('pointermove',e=>{
    if(!strich||e.pointerId!==strich.id)return;e.preventDefault();
    const neu=e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e];
    for(const x of neu){const p=punkt(x),l=strich.punkte.at(-1);if(Math.hypot(p[0]-l[0],p[1]-l[1])<1)continue;strich.punkte.push(p);if(strich.stift[0]!=='marker'||strich.radierer)stueck(strich,strich.punkte.length-1)}
    if(strich.stift[0]==='marker'&&!strich.radierer)alles();
  });
  const ende=e=>{if(!strich||e.pointerId!==strich.id)return;striche.push(strich);strich=null;alles();stand()};
  ink.addEventListener('pointerup',ende);ink.addEventListener('pointercancel',ende);
  const druecke=(sel,b)=>d.querySelectorAll(sel).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  const zurueck=()=>{striche.pop();alles();stand()};
  d.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.stift){stift=STIFTE.find(x=>x[0]===b.dataset.stift);radierer=false;druecke('[data-stift],[data-radierer]',b)}
    else if(b.dataset.radierer!==undefined){radierer=true;druecke('[data-stift],[data-radierer]',b)}
    else if(b.dataset.ton){ton=b.dataset.ton;druecke('[data-ton]',b);if(radierer){radierer=false;druecke('[data-stift],[data-radierer]',d.querySelector('[data-stift="'+stift[0]+'"]'))}}
    else if(b.dataset.zurueck!==undefined)zurueck();
    else if(b.dataset.raster!==undefined){const an=blatt.classList.toggle('mit-raster');b.setAttribute('aria-pressed',String(an))}
    else if(b.dataset.zu!==undefined){if(striche.length&&!b.dataset.sicher){b.dataset.sicher='1';b.textContent='Skizze verwerfen?';return}d.close()}
    else if(b.dataset.fertig!==undefined){
      b.disabled=true;$('.sk-melde').textContent='Wird gespeichert …';
      try{await fertig(await blob());d.close()}catch(x){b.disabled=false;$('.sk-melde').textContent='Nicht gespeichert: '+(x?.message||x)}
    }
  });
  d.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();if(striche.length)zurueck()}});
  d.addEventListener('cancel',e=>{if(striche.length){e.preventDefault();$('[data-zu]').click()}});
  d.addEventListener('close',()=>{window.removeEventListener('resize',neu);d.remove()});
  // Dreht man das iPad, bleibt das Blatt, wie es ist; nur die Fläche passt sich an, solange nichts gezeichnet ist.
  const neu=()=>{if(striche.length||strich)return;groesse();unterlageZeichnen()};window.addEventListener('resize',neu);
  // Der Ausschnitt mit Inhalt: bei einer Unterlage ihr Rahmen, sonst die Striche mit Rand.
  function blob(){
    const p=striche.flatMap(s=>s.radierer?[]:s.punkte.map(q=>[q[0],q[1],s.stift[2]])),x0=Math.min(...p.map(q=>q[0]-q[2]),rahmen?rahmen[0]:1e9),y0=Math.min(...p.map(q=>q[1]-q[2]),rahmen?rahmen[1]:1e9),x1=Math.max(...p.map(q=>q[0]+q[2]),rahmen?rahmen[0]+rahmen[2]:0),y1=Math.max(...p.map(q=>q[1]+q[2]),rahmen?rahmen[1]+rahmen[3]:0);
    const rand=rahmen?0:28,x=Math.max(0,x0-rand),y=Math.max(0,y0-rand),w=Math.max(40,Math.min(breite,x1+rand)-x),h=Math.max(40,Math.min(hoehe,y1+rand)-y),z=document.createElement('canvas');z.width=Math.round(w*dpr);z.height=Math.round(h*dpr);
    const k=z.getContext('2d');k.fillStyle=farbe('--m-paper')||'white';k.fillRect(0,0,z.width,z.height);for(const q of [unter,ink])k.drawImage(q,x*dpr,y*dpr,w*dpr,h*dpr,0,0,z.width,z.height);
    return new Promise((ja,nein)=>z.toBlob(b=>b?ja(b):nein(Error('Die Skizze ließ sich nicht umwandeln.')),'image/png'));
  }
  groesse();
  if(unterlage)bildLaden(unterlage).then(i=>{bild=i;unterlageZeichnen()}).catch(e=>{$('.sk-melde').textContent=e.message});
  return d;
}
window.TBA_SKIZZE={oeffnen};
})();
