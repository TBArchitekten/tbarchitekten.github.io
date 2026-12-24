/* TBA Office · Skizzenbuch, Hilfen beim Zeichnen (24.12.2026, Claude): eine Symmetrieachse, ein Lineal, das auf der Zeichnung liegt, und das Füllen einer
   Fläche mit einem Tippen. Achse und Lineal gehören nur zu dem Gerät, an dem man sitzt; gezeichnet wird mit gewöhnlichen Schritten. Gerechnet wird in
   skizzen-spiegel.js und skizzen-fuellen.js, die Kante und der Zwilling greifen in skizzen-tafel.js. window.TBA_SKIZZE_HILFEN. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,R=window.TBA_SKIZZE_RAUM,F=window.TBA_SKIZZE_FUELLEN,B=window.TBA_SKIZZE_BAUTEILE,G=window.TBA_SKIZZE_GRUNDRISS,RAD=Math.PI/180;
const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>',ICON={schieben:svg('<path d="M12 3v18M8.500 8.500 5 12l3.500 3.500M15.500 8.500 19 12l-3.500 3.500"/>'.replace(/\.500/g,'.5')),drehen:svg('<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4.5V11h-6.5"/>'),weg:svg('<path d="M6 6l12 12M18 6 6 18"/>')};
/* Womit eine Fläche gefüllt ist: ein heller Ton mit ihren Quadratmetern, voll wie eine geschnittene Wand, oder schraffiert */
const FUELLUNGEN=[['ton','Ton'],['voll','Voll'],['s','Schraffur'],['x','Kreuzschraffur']],fuellung=(art,z)=>art==='voll'?{o:1,q:null,mu:null,ab:null,g:null}:art==='s'||art==='x'?{o:1,q:null,mu:art,ab:K.rund(8/z,4),g:K.rund(.95/z,4)}:{o:.28,q:1,mu:null,ab:null,g:null},ohneLeer=x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v!==null&&v!==undefined));

/* o: {h, tafel, el, tu(ops), aktiv() (das Blatt), melde(text,{ms,rueck,knopf:[Name,fn]}), bilder(x), farbe() (die Farbe der Formen), art() (die Füllung),
   leisten() (Höhe der Leisten unten), geaendert() (Knöpfe neu)} */
function neu(o){
  const {tafel,el}=o,ort=tafel.ort,d=()=>tafel.dok,grund=()=>R.grund(d());let achsgriff=null,brett=null,lage=null,luecke=null;

  // ---------- Symmetrieachse ----------
  // Woran sie einrastet: an der Mitte des Hauses auf diesem Blatt und an der Mitte dessen, was gezeichnet ist
  function mitten(){
    const l=[],x=grund(),b=tafel.blatt;if(x&&R.hatWaende(d(),b))for(const u of B.gerechnet(d(),b).raeume.aussen){const p=u.p.map(q=>R.zuPapier(x,q)),k=K.kasten(p,0);l.push([[(k[0]+k[2])/2,(k[1]+k[3])/2],'Mitte des Hauses'])}
    let k=K.leer();for(const q of K.reihe(d(),b))if(q.a!=='u')k=K.vereint(k,K.ausmass(q));if(!K.istLeer(k)&&!l.length)l.push([[(k[0]+k[2])/2,(k[1]+k[3])/2],'Mitte der Zeichnung']);return l;
  }
  const richtungen=()=>{const x=grund(),l=[0,45,90,135].map(w=>w*RAD);if(x&&R.hatWaende(d(),tafel.blatt)){const w=R.waende(d(),x,tafel.blatt).sort((a,b)=>G.abst(b.a,b.b)-G.abst(a.a,a.b))[0];if(w){const a=R.zuPapier(x,w.a),b=R.zuPapier(x,w.b),q=Math.atan2(b[1]-a[1],b[0]-a[0]);l.push(q,q+Math.PI/2)}}return l};
  const raste=(w,grad=3)=>{const n=richtungen().flatMap(r=>[r,r+Math.PI]).map(r=>[Math.abs(Math.atan2(Math.sin(w-r),Math.cos(w-r))),r]).sort((a,b)=>a[0]-b[0])[0];return n&&n[0]<grad*RAD?n[1]:w};
  function achse(an){
    if(!an){tafel.achse=null;achsgriff?.remove();achsgriff=null;o.geaendert?.();return}
    const k=tafel.sichtbar(),m=mitten().map(q=>q[0]).find(q=>q[0]>k[0]&&q[0]<k[2]&&q[1]>k[1]&&q[1]<k[3])||[(k[0]+k[2])/2,(k[1]+k[3])/2];tafel.achse={p:m,w:Math.PI/2};
    if(!achsgriff){achsgriff=el('<div class="sz-achse" role="group" aria-label="Symmetrieachse" data-rollt><button type="button" data-schieben aria-label="Achse verschieben" title="Achse verschieben">'+ICON.schieben+'</button><button type="button" data-drehen aria-label="Achse drehen" title="Ziehen dreht, Tippen dreht um 90 Grad">'+ICON.drehen+'</button><button type="button" data-aus aria-label="Symmetrie beenden" title="Symmetrie beenden">'+ICON.weg+'</button></div>');o.h.append(achsgriff);greife()}
    lege();o.geaendert?.();
  }
  // Der Griff sitzt auf der Achse, oben im Bild; bei einer liegenden rechts.
  function lege(){
    const a=tafel.achse;if(a&&achsgriff){
      const p=tafel.schirm(a.p),u=[Math.cos(a.w),Math.sin(a.w)],r=[70,78,tafel.breite-70,tafel.hoehe-o.leisten()-34];let t0=-Infinity,t1=Infinity;for(const [i,lo,hi] of [[0,r[0],r[2]],[1,r[1],r[3]]]){if(Math.abs(u[i])<1e-6)continue;const s=[(lo-p[i])/u[i],(hi-p[i])/u[i]].sort((x,y)=>x-y);t0=Math.max(t0,s[0]);t1=Math.min(t1,s[1])}
      const t=t1>=t0?(Math.abs(u[1])>.2?u[1]>0?t0:t1:u[0]>0?t1:t0):K.klemme(0,Math.min(t0,t1),Math.max(t0,t1)),q=[p[0]+u[0]*t,p[1]+u[1]*t];achsgriff.style.transform='translate('+Math.round(K.klemme(q[0],70,Math.max(70,tafel.breite-70))-achsgriff.offsetWidth/2)+'px,'+Math.round(K.klemme(q[1],78,Math.max(78,r[3]))-achsgriff.offsetHeight/2)+'px)';
    }
    if(luecke){const p=tafel.schirm(luecke.p);luecke.e.style.transform='translate('+p[0]+'px,'+p[1]+'px)'}if(brett)striche();
  }
  function greife(){
    let zug=null;const welt=e=>{const r=ort.getBoundingClientRect();return tafel.welt(e.clientX-r.left,e.clientY-r.top)},schirm=e=>{const r=ort.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
    achsgriff.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||'aus' in b.dataset)return;e.preventDefault();achsgriff.setPointerCapture(e.pointerId);zug={art:'drehen' in b.dataset?'drehen':'schieben',von:welt(e),a:tafel.achse,weg:0,s:schirm(e)}});
    achsgriff.addEventListener('pointermove',e=>{
      if(!zug||!tafel.achse)return;const p=welt(e),z=tafel.sicht.z,a=zug.a;zug.weg=Math.max(zug.weg,K.abstand(schirm(e),zug.s));if(zug.weg<4)return;
      if(zug.art==='schieben'){const n=[-Math.sin(a.w),Math.cos(a.w)];let h=(p[0]-zug.von[0])*n[0]+(p[1]-zug.von[1])*n[1],sagt='';for(const [q,t] of mitten()){const w=(q[0]-a.p[0])*n[0]+(q[1]-a.p[1])*n[1];if(Math.abs(w-h)*z<9){h=w;sagt=t;break}}tafel.achse={p:[a.p[0]+n[0]*h,a.p[1]+n[1]*h],w:a.w};tafel.hinweis(sagt,schirm(e))}
      else{const m=tafel.welt(tafel.breite/2,(tafel.hoehe-o.leisten())/2),u=[Math.cos(a.w),Math.sin(a.w)],t=(m[0]-a.p[0])*u[0]+(m[1]-a.p[1])*u[1],c=[a.p[0]+u[0]*t,a.p[1]+u[1]*t];let w=Math.atan2(p[1]-c[1],p[0]-c[0]);if(Math.cos(w-a.w)<0&&!zug.herum)zug.herum=true;if(zug.herum)w+=Math.PI;w=raste(w);tafel.achse={p:c,w};tafel.hinweis(Math.round(((-w/RAD)%180+180)%180)+'°',schirm(e))}
      lege();
    });
    const los=e=>{if(!zug)return;const g=zug;zug=null;tafel.hinweis('');if(e.type==='pointerup'&&g.weg<4&&g.art==='drehen'){const m=tafel.welt(tafel.breite/2,(tafel.hoehe-o.leisten())/2),a=tafel.achse,u=[Math.cos(a.w),Math.sin(a.w)],t=(m[0]-a.p[0])*u[0]+(m[1]-a.p[1])*u[1];tafel.achse={p:[a.p[0]+u[0]*t,a.p[1]+u[1]*t],w:a.w+Math.PI/2};lege()}};
    achsgriff.addEventListener('pointerup',los);achsgriff.addEventListener('pointercancel',los);achsgriff.addEventListener('click',e=>{if(e.target.closest('[data-aus]'))achse(false)});
  }

  // ---------- Lineal ----------
  const HOCH=78,SCHRITTE=[.001,.002,.005,.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200,500,1000];
  function lineal(an){
    if(!an){tafel.kante=null;brett?.remove();brett=null;o.geaendert?.();return}
    if(!brett){brett=el('<div class="sz-lineal" role="group" aria-label="Lineal" data-rollt><canvas></canvas><div class="sz-lineal-mitte"><button type="button" data-drehen aria-label="Lineal drehen" title="Ziehen dreht, Tippen legt es gerade">'+ICON.drehen+'</button><output>0°</output><button type="button" data-aus aria-label="Lineal weglegen" title="Lineal weglegen">'+ICON.weg+'</button></div></div>');ort.append(brett);lage={x:tafel.breite/2,y:(tafel.hoehe-o.leisten())*.46,w:0};bediene();tafel.kante=kante}
    striche();o.geaendert?.();
  }
  /* Dicht an einer der beiden Kanten: die Linie, an der der Strich entlangläuft, um die halbe Strichdicke nach außen gerückt. p am Schirm */
  function kante(p,dick){
    const u=[Math.cos(lage.w),Math.sin(lage.w)],n=[-u[1],u[0]],q=(p[0]-lage.x)*n[0]+(p[1]-lage.y)*n[1];let best=null;for(const s of [-1,1]){const h=s*(HOCH/2+Math.max(.5,dick/2)),weit=Math.abs(q-h);if(weit<=(q*s>HOCH/2?18:15)&&(!best||weit<best.weit))best={weit,h}}
    if(!best)return null;const a=[lage.x+n[0]*best.h,lage.y+n[1]*best.h];return [a,[a[0]+u[0]*100,a[1]+u[1]*100]];
  }
  let gemalt='';
  function striche(){
    const c=brett.querySelector('canvas'),L=Math.ceil(Math.hypot(tafel.breite,tafel.hoehe)*1.5/2)*2,dpr=Math.min(2,window.devicePixelRatio||1),mst=d().seite.massstab,je=tafel.sicht.z*(mst?1000/mst:10);brett.style.width=L+'px';brett.style.height=HOCH+'px';brett.style.transform='translate('+(lage.x-L/2)+'px,'+(lage.y-HOCH/2)+'px) rotate('+lage.w+'rad)';brett.querySelector('output').textContent=(Math.round(((-lage.w/RAD)%180+180)%180*10)/10).toLocaleString('de-DE')+'°';
    const k=[L,dpr,je.toFixed(4),mst].join();if(k===gemalt&&c.width)return;gemalt=k;c.width=L*dpr;c.height=HOCH*dpr;c.style.width=L+'px';c.style.height=HOCH+'px';const x=c.getContext('2d');x.scale(dpr,dpr);
    // Einheit: Meter im Maßstab der Skizze, ohne Maßstab Zentimeter auf dem Papier. Die Null liegt links der Mitte, dort legt man sie an.
    const fein=SCHRITTE.find(s=>s*je>=4.5)||1000,i0=SCHRITTE.indexOf(fein),halb=SCHRITTE[i0+(String(fein).includes('2')?1:2)]||fein*5,zehn=fein*10,dezimal=q=>q.toLocaleString('de-DE',{maximumFractionDigits:3}),ab=Math.max(1,Math.ceil(44/(zehn*je))),null_=L/2-Math.min(260,tafel.breite*.34);
    x.strokeStyle=x.fillStyle=M.farbe('graphit');x.lineWidth=1;x.font='500 11px '+M.SCHRIFT();x.textAlign='center';x.textBaseline='middle';x.beginPath();const n0=Math.ceil(-null_/je/fein),n1=Math.floor((L-null_)/je/fein);
    for(let i=n0;i<=n1;i++){const w=i*fein,px=Math.round(null_+w*je)+.5,ganz=i%10===0,mitte=!ganz&&Math.abs(w/halb-Math.round(w/halb))<1e-6,l=ganz?15:mitte?10:6;x.moveTo(px,0);x.lineTo(px,l);x.moveTo(px,HOCH);x.lineTo(px,HOCH-l);if(ganz&&(i/10)%ab===0&&Math.abs(px-L/2)>78){const t=dezimal(Math.abs(w))+(i===0?mst?' m':' cm':'');x.fillText(t,px,23);x.fillText(t,px,HOCH-23)}}
    x.globalAlpha=.75;x.stroke();
  }
  function bediene(){
    const finger=new Map();let griff=null;const p=e=>{const r=ort.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},rand=q=>HOCH/2-Math.abs((q[0]-lage.x)*-Math.sin(lage.w)+(q[1]-lage.y)*Math.cos(lage.w)),dreheUm=(m,w)=>{const c=Math.cos(w),s=Math.sin(w),x=lage.x-m[0],y=lage.y-m[1];lage.x=m[0]+x*c-y*s;lage.y=m[1]+x*s+y*c;lage.w+=w};
    const halt=()=>{lage.x=K.klemme(lage.x,30,tafel.breite-30);lage.y=K.klemme(lage.y,80,Math.max(90,tafel.hoehe-o.leisten()-20))};
    brett.addEventListener('pointerdown',e=>{
      const b=e.target.closest('button'),q=p(e);if(b&&'aus' in b.dataset)return;e.preventDefault();e.stopPropagation();
      // Die Kante gehört dem Stift: Wer dicht am Rand ansetzt, zeichnet.
      if(!b&&e.pointerType!=='touch'&&rand(q)<13&&tafel.geraet.art!=='l'&&tafel.geraet.art!=='h'){tafel.uebernimm(e);return}
      brett.setPointerCapture(e.pointerId);finger.set(e.pointerId,q);griff={art:b?'drehen':'schieben',von:q,weg:0,w0:lage.w};
    });
    brett.addEventListener('pointermove',e=>{
      if(!finger.has(e.pointerId))return;const alt=finger.get(e.pointerId),q=p(e),andere=[...finger].find(([i])=>i!==e.pointerId)?.[1];griff.weg+=K.abstand(alt,q);
      if(andere){const w0=Math.atan2(alt[1]-andere[1],alt[0]-andere[0]),w1=Math.atan2(q[1]-andere[1],q[0]-andere[0]);dreheUm(andere,Math.atan2(Math.sin(w1-w0),Math.cos(w1-w0)))}
      else if(griff.art==='drehen'){const w0=Math.atan2(alt[1]-lage.y,alt[0]-lage.x),w1=Math.atan2(q[1]-lage.y,q[0]-lage.x);griff.frei=(griff.frei??lage.w)+Math.atan2(Math.sin(w1-w0),Math.cos(w1-w0));lage.w=raste(griff.frei,2)}
      else{lage.x+=q[0]-alt[0];lage.y+=q[1]-alt[1]}finger.set(e.pointerId,q);halt();striche();
    });
    const los=e=>{if(!finger.delete(e.pointerId))return;if(finger.size)return;if(griff?.art==='drehen'&&griff.weg<4&&e.type==='pointerup')lage.w=Math.abs(Math.sin(lage.w))<.02?lage.w+Math.PI/2:0;else lage.w=raste(lage.w,1.6);griff=null;halt();striche()};
    brett.addEventListener('pointerup',los);brett.addEventListener('pointercancel',los);brett.addEventListener('click',e=>{if(e.target.closest('[data-aus]'))lineal(false)});
    brett.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();dreheUm([lage.x,lage.y],Math.sign(e.deltaY||e.deltaX)*(e.shiftKey?.1:1)*RAD);striche()},{passive:false});
  }

  // ---------- Füllen ----------
  // Was dabei als Linie gilt: alles Gezeichnete und die Unterlage, aber keine Schrift, keine Maßkette und kein Raster
  function aufnahme(feld,z){
    const b=Math.max(8,Math.round((feld[2]-feld[0])*z)),h=Math.max(8,Math.round((feld[3]-feld[1])*z)),c=M.leinwand(b,h),x=c.getContext('2d',{willReadFrequently:true}),bl=o.aktiv();
    M.alles(x,d(),{z,x:-feld[0]*z,y:-feld[1]*z,dpr:1,bilder:o.bilder,geschoss:Number.isInteger(bl.ge)?bl.ge:undefined,ohneRaster:true,ohneMarken:true,nurLinien:true},feld,{reihe:K.reihe(d()).filter(q=>q.a!=='t'&&q.a!=='m'&&!(q.a==='g'&&q.form==='mass'))});return x.getImageData(0,0,b,h);
  }
  const vergiss=()=>{if(luecke){luecke.e.remove();clearTimeout(luecke.uhr);luecke=null}};
  function zeigeLuecke(p){vergiss();const e=el('<i class="sz-luecke" aria-hidden="true"></i>');ort.append(e);luecke={p,e,uhr:setTimeout(vergiss,9000)};const s=tafel.schirm(p);if(s[0]<30||s[1]<90||s[0]>tafel.breite-30||s[1]>tafel.hoehe-o.leisten()-30){const v=tafel.sicht;tafel.gleite({z:v.z,x:v.x+tafel.breite/2-s[0],y:v.y+(tafel.hoehe-o.leisten())/2-s[1]})}lege()}
  /* p auf dem Papier. Mit Maßstab endet die Fläche an Türöffnungen; wer mehr will, tippt auf «Auch dahinter». weit: so breite Lücken (mm) gelten als zu */
  function fuelle(p,{weit=null,dahinter=false}={}){
    vergiss();const v=tafel.sicht,bl=o.aktiv(),sicht=tafel.sichtbar();if(bl.fest)return o.melde('Dieses Blatt ist gesperrt.');
    const mst=d().seite.massstab,eng=5/v.z,tuer=!dahinter&&mst&&mst<=500?1250/mst:0,weiten=weit!==null?[weit]:tuer>eng*1.5?[tuer,eng]:[eng];
    const nimm=(feld,z)=>{const b=aufnahme(feld,z),q=[(p[0]-feld[0])*z,(p[1]-feld[1])*z],l=weiten.map(w=>F.fuelle(b,q,{weit:w*z,klein:(20*z/v.z)**2,linie:Math.max(.45*z,3*z/v.z)})),gut=l.map((r,i)=>({r,i})).filter(e=>e.r?.umriss);return {l,feld,z,...(gut[0]?{r:gut[0].r,mehr:gut[1]&&gut[1].r.n>gut[0].r.n*1.03}:{})}};
    const zoom=feld=>Math.min(v.z*1.6,2400/Math.max(feld[2]-feld[0],feld[3]-feld[1]));let e=nimm(sicht,zoom(sicht));
    // Läuft sie über den Rand des Bildschirms, zählt die ganze Zeichnung.
    if(!e.r||e.l.some(r=>r?.offen)){const g=K.vereint(K.weiter(K.inhalt(d()),12),sicht);if(g[0]<sicht[0]-1||g[1]<sicht[1]-1||g[2]>sicht[2]+1||g[3]>sicht[3]+1){const f=nimm(g,zoom(g));if(f.r&&(!e.r||f.mehr))e=f;else if(!e.r&&f.l.some(r=>r?.offen))e=f}}
    if(!e.r){
      const l=e.l.filter(r=>r?.offen).at(-1)?.offen;if(!l)return o.melde('Hier ist eine Linie. Bitte mitten in die Fläche tippen.');const w=l.weit/e.z;
      if(w*v.z>130)return o.melde('Hier schließt sich keine Linie. Tippen Sie in eine Fläche, die ganz umrandet ist.',{ms:5200});
      zeigeLuecke([e.feld[0]+l.p[0]/e.z,e.feld[1]+l.p[1]/e.z]);return o.melde('Hier ist die Linie offen.',{ms:9000,knopf:['Trotzdem füllen',()=>fuelle(p,{weit:w*1.12+2/e.z})]});
    }
    const zu=q=>q.map(([x,y])=>[e.feld[0]+x/e.z,e.feld[1]+y/e.z,.5,0]),fein=K.feinheitFuer(e.z*2),c=o.farbe(),art=fuellung(o.art(),v.z);let fl=K.rund(e.r.n/e.z**2,2),umriss=zu(e.r.umriss),loecher=e.r.loecher.map(zu);
    // Ist es ein Raum aus gebauten Wänden, gilt sein genauer Umriss, und seine Quadratmeter stehen schon da.
    const x0=grund(),raum=x0&&R.hatWaende(d(),bl.id)?B.gerechnet(d(),bl.id).raeume.raeume.find(r=>G.imRaum(R.zuPlan(x0,p),r)):null;if(raum){const q=raum.flaeche*R.mmJeMeter(x0)**2;if(Math.abs(q-fl)<q*.12){const P=l=>l.map(a=>[...R.zuPapier(x0,a),.5,0]);umriss=P(raum.p);loecher=(raum.loecher||[]).map(P);fl=K.rund(q,2);art.q=null;const vz=l=>Math.sign(l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a[0]*b[1]-b[0]*a[1]},0));loecher=loecher.map(l=>vz(l)===vz(umriss)?[...l].reverse():l)}}
    /* Ist hier schon gefüllt, wird daraus die neue Füllung; ist es dieselbe Schraffur, dreht sie sich. */
    const da=[...K.reihe(d(),bl.id)].reverse().find(x=>x.a==='f'&&K.getroffen(x,p,0)&&x.fl&&Math.abs(x.fl-fl)<x.fl*.12);
    if(da){const gleich=da.c===c&&(da.mu||null)===art.mu&&Math.abs((da.o??.28)-art.o)<.01;if(gleich&&!da.mu)return o.melde('Diese Fläche ist schon so gefüllt.');o.tu([['~',da.i,gleich?{mw:(da.mw??45)===45?135:null}:{c,...art,...(da.mu&&art.mu?{ab:da.ab,g:da.g}:{})}]]);return}
    o.tu(tafel.mitZwilling({i:K.kennung(),a:'f',b:bl.id,c,...ohneLeer(art),fl,p:K.packe(umriss,fein),...(loecher.length?{lo:loecher.map(l=>K.packe(l,fein))}:{})}));
    if(e.mehr)o.melde('Gefüllt bis an die Öffnungen.',{ms:6000,knopf:['Auch dahinter',()=>{o.zurueck();fuelle(p,{dahinter:true})}]});
  }
  return {achse,lineal,fuelle,lege,mitten,get hatAchse(){return !!tafel.achse},get hatLineal(){return !!brett},vergiss,zerstoere(){vergiss();tafel.kante=null;achsgriff?.remove();brett?.remove()}};
}
window.TBA_SKIZZE_HILFEN=Object.freeze({neu,FUELLUNGEN,fuellung,ohneLeer});
})();
