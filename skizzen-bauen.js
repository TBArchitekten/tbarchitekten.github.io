/* TBA Office · Skizzenbuch, bauen (23.12.2026, Claude; Edgar Martínez: erst das Bauteil wählen, dann zeichnen): die Hand mit dem Werkzeug
   «Baukörper». Ein Umriss, zwei Seiten oder die Diagonale, und das Haus steht da, ausgerichtet an Grenzen und Baugrenzen, mit seinen Maßen. Danach
   lässt es sich verschieben, an seinen Wänden ziehen und drehen; Geschosse und Dach stehen in der kleinen Leiste daneben. Was gemeint ist, rechnet
   skizzen-raum.js; gezeichnet wird das Haus von skizzen-bauteile.js. Kennt weder Datenbank noch Baurecht: Das kommt von umfeld().
   Dazu die Leiste, in der man wählt, was man baut: Baukörper; Wand, Decke, Fenster, Tür (skizzen-waende.js); Treppe, Dach und Maße
   (skizzen-ausbau.js).
   window.TBA_SKIZZE_BAUEN. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,R=window.TBA_SKIZZE_RAUM,B=window.TBA_SKIZZE_BAUTEILE,s=v=>v===undefined||v===null?'':String(v);
const de=(n,k=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),m=n=>de(n)+' m',m2=n=>Math.round(n).toLocaleString('de-DE')+' m²',zahl=t=>{const n=Number(s(t).replace(/\s|m²?|°/g,'').replace(',','.'));return Number.isFinite(n)?n:NaN};
const DACH=[['flach','Flachdach','<path d="M4 18v-8h16v8"/><path d="M3 10h18"/>'],['sattel','Satteldach','<path d="M4 18v-6h16v6"/><path d="M2.500 13 12 5l9.500 8"/>'],['walm','Walmdach','<path d="M4 18v-5h16v5"/><path d="M2.500 13 8 6h8l5.500 7"/>']];
const bild=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p.replace(/\.500/g,'.5')+'</svg>';
const MODI=[['haus','Baukörper','<path d="M4 8.500 12 4l8 4.500v7L12 20l-8-4.500z"/><path d="M4 8.500 12 13l8-4.500M12 13v7"/>'],['wand','Wand','<path d="M3 20V9l5-3v11zM8 6l13 4v11L8 17"/>'],['decke','Decke','<path d="M3 13.500 12 9l9 4.500-9 4.500z"/><path d="M3 13.500v2.500l9 4.500 9-4.500v-2.500"/>'],['fenster','Fenster','<rect x="5" y="4" width="14" height="16"/><path d="M12 4v16M5 12h14"/>'],['tuer','Tür','<path d="M6 21V3.500h12V21M3.500 21h17"/><path d="M15 12v1.500"/>'],['treppe','Treppe','<path d="M3 20h4.500v-4H12v-4h4.500V8H21V4"/>'],['dach','Dach','<path d="M2.500 13 12 5l9.500 8M5 11.500V19h14v-7.500"/>'],['mass','Maße','<path d="M3 12h18M6 8.500v7M18 8.500v7M4.500 13.500l3-3M16.500 13.500l3-3"/>']],AUSBAU=new Set(['treppe','dach','mass']);
const ZEICHEN=bild('<path d="M4 8.500 12 4l8 4.500v8L12 21l-8-4.500z"/><path d="M4 8.500 12 13l8-4.500M12 13v8"/>');

/* o: {d(),tu(ops),blatt(),nass(),hinweis(t,p),melde,h (der Tisch),still(ops) ohne Schritt im Verlauf,schirm(p),rahmen() → {b,h,oben},dock() Höhe der Leiste unten,massstab(n),an(),umfeld() → {r,netz}|null,
   vorgabe (z.bau, wird geändert und gesichert),sichere(),auf(anker,html,{klasse}),zu(),platziere,I,el,esc,gewaehlt(id)} */
function neu(o){
  const {I,el,esc}=o,W=window.TBA_SKIZZE_WAENDE,X=window.TBA_SKIZZE_AUSBAU;let zug=null,wahl='',vorschau=null,wand=null;const v0=o.vorgabe,modus=()=>MODI.some(x=>x[0]===v0.modus)?v0.modus:'haus';
  const grob=matchMedia('(pointer:coarse)').matches,grund=()=>R.grund(o.d()),netz=()=>o.umfeld()?.netz||R.LEER,recht=()=>o.umfeld()?.r||null;
  const ding=i=>{const x=o.d().dinge.get(i);return x?.a==='e'&&x.e!=='raum'?x:null},istHaus=x=>x?.e==='haus',gruppe=x=>x?.gr?R.bauten(o.d(),x.b).filter(y=>y.gr===x.gr):x?[x]:[];
  const mitte=x=>[x.x+x.w/2,x.y+x.v/2],um=(x,u,v)=>{const c=Math.cos(x.d||0),e=Math.sin(x.d||0),q=mitte(x);return [q[0]+u*c-v*e,q[1]+u*e+v*c]},lokal=(x,p)=>{const c=Math.cos(x.d||0),e=Math.sin(x.d||0),q=mitte(x),u=p[0]-q[0],v=p[1]-q[1];return [u*c+v*e,v*c-u*e]};
  const treffer=p=>[...R.bauten(o.d(),o.blatt())].reverse().find(x=>K.getroffen(x,p,0))||null;
  // Griffe am gewählten Haus: vier Wände und, etwas abgesetzt, einer zum Drehen
  const griffe=(x,z)=>[[0,-x.v/2,'n'],[x.w/2,0,'o'],[0,x.v/2,'s'],[-x.w/2,0,'w'],[x.w/2+20/z,-x.v/2-20/z,'d']].map(([u,v,art])=>({p:um(x,u,v),art}));
  const griffBei=(p,z)=>{const x=ding(wahl);if(!istHaus(x)||x.b!==o.blatt())return null;const g=griffe(x,z).map(q=>({...q,n:K.abstand(q.p,p)})).sort((a,b)=>a.n-b.n)[0];return g.n<(g.art==='d'?(grob?20:11)/z:Math.min((grob?20:11)/z,Math.min(x.w,x.v)*.32))?{...g,x}:null};
  const raster=(z,fein)=>fein?.05:z*R.mmJeMeter(grund())>14?.1:.25;

  function sorgeFuerMassstab(){if(grund())return true;const haus=modus()==='haus';o.massstab(haus?200:100);o.melde(haus?'Die Skizze ist jetzt in 1:200, damit das Haus Meter kennt. Den Maßstab stellen Sie oben.':'Die Skizze ist jetzt in 1:100, damit Wände Meter kennen. Den Maßstab stellen Sie oben.',{ms:5200});return !!grund()}
  // ---------- Die Hand ----------
  /* Wessen Zug das ist: Was gewählt ist, greift zuerst; sonst zeichnet, was in der Leiste gewählt ist. */
  let fremd=false;
  function beginne(p,q){
    if(!sorgeFuerMassstab())return;const {z,nurZu}=q,x=ding(wahl),amHaus=istHaus(x)&&(griffBei(p,z)||treffer(p)?.i===wahl);fremd=!amHaus&&(!!wand.griff(p,z)||modus()!=='haus');if(fremd){wand.beginne(p,q);leiste();return}
    const g=griffBei(p,z);if(g){zug={art:g.art==='d'?'drehen':'wand',seite:g.art,id:g.x.i,alt:lage(g.x),von:p};leiste();return}
    const t=treffer(p);zug=t&&(t.i===wahl||t.gr&&gruppe(t).some(x=>x.i===wahl))?{art:'schieben',id:t.i,von:p,alt:gruppe(t).map(x=>[x.i,lage(x)])}:{art:'neu',l:[p],t,nurZu};leiste();
  }
  const lage=x=>({x:x.x,y:x.y,w:x.w,v:x.v,d:x.d||0,g:x.g}),still=l=>o.still(l.filter(Boolean));
  function ziehe(pp,mehr){
    if(fremd)return wand.ziehe(pp,mehr);const {z,schirm,fein}=mehr,q=zug,p=pp.at(-1),x0=grund();if(!q||!x0)return;
    if(q.art==='neu'){for(const a of pp)if(K.abstand(a,q.l.at(-1))>1.2/z)q.l.push(a);vorschau=R.gemeint(q.l.map(a=>R.zuPlan(x0,a)),netz());const f=vorschau?.teile.reduce((a,t)=>a+t.l*t.b,0);if(f)o.hinweis(vorschau.teile.length>1?m2(f):de(vorschau.teile[0].l,1)+' × '+de(vorschau.teile[0].b,1)+' m · '+m2(f),schirm);else o.hinweis('');return}
    q.zieht=true;
    if(q.art==='schieben')return verschiebe(q,p[0]-q.von[0],p[1]-q.von[1],fein);
    const x=ding(q.id),a=q.alt;if(!x)return;const k=R.mmJeMeter(x0);
    if(q.art==='drehen'){const c=[a.x+a.w/2,a.y+a.v/2],w0=Math.atan2(q.von[1]-c[1],q.von[0]-c[0]),w1=Math.atan2(p[1]-c[1],p[0]-c[0]);let w=a.d+w1-w0;const n=[...netz().richtungen.map(r=>-r+(x0.d||0)),0].flatMap(r=>[0,1,2,3].map(i=>r+i*Math.PI/2)).map(r=>[Math.abs(Math.atan2(Math.sin(w-r),Math.cos(w-r))),r]).sort((b,c1)=>b[0]-c1[0])[0];if(!fein&&n&&n[0]<.05)w=n[1];w=Math.atan2(Math.sin(w),Math.cos(w));still([['~',x.i,{d:K.rund(w,5)}]]);o.hinweis(de(((-w*180/Math.PI)%180+180)%180,1)+'°',schirm);return}
    const l=lokal({...x,...a},p),quer=q.seite==='o'||q.seite==='w',zu=q.seite==='o'||q.seite==='s'?1:-1;o.hinweis(m(dehne(x,a,q.seite,(zu*(quer?l[0]:l[1])+(quer?a.w:a.v)/2)/k,raster(z,fein),fein)),schirm);
  }
  // Alle Teile eines Hauses gehen mit; nahe an einer Baugrenze legt es sich an.
  function verschiebe(q,dx,dy,fein){const x0=grund(),k=ding(q.id),a=q.alt.find(y=>y[0]===q.id)[1];if(!fein){const t=R.mass(x0,{...k,...a,x:a.x+dx,y:a.y+dy}),n=R.angelegt(t,netz()),v=R.zuPapier(x0,[n.x,n.y]);dx=v[0]-a.w/2-a.x;dy=v[1]-a.v/2-a.y}still(q.alt.map(([i,l])=>['~',i,{x:K.rund(l.x+dx,3),y:K.rund(l.y+dy,3)}]))}
  // Eine Wand ziehen: Die gegenüber bleibt stehen. → das neue Maß in Metern
  function dehne(x,a,seite,wunsch,r,fein){
    const x0=grund(),k=R.mmJeMeter(x0),quer=seite==='o'||seite==='w',zu=seite==='o'||seite==='s'?1:-1;let n=Math.max(2.5,Math.round(wunsch/r)*r);
    if(!fein){const t=R.mass(x0,{...x,...a}),[X,Y]=netz().linien(t.w),[c]=R.dreh([[t.x,t.y]],-t.w),vz=quer?zu:-zu,fest=(quer?c[0]:c[1])-vz*(quer?t.l:t.b)/2;for(const b of quer?X:Y){const f=(b-fest)*vz;if(f>2.4&&Math.abs(f-n)<.5)n=Math.round(f*100)/100}}
    const mm=n*k,dm=(mm-(quer?a.w:a.v))/2*zu,c=um({...x,...a},quer?dm:0,quer?0:dm),w=quer?mm:a.w,v=quer?a.v:mm;still([['~',x.i,{x:K.rund(c[0]-w/2,3),y:K.rund(c[1]-v/2,3),w:K.rund(w,3),v:K.rund(v,3)}]]);return n;
  }
  // Beim Ziehen stand alles schon da; gesichert wird ein Schritt, vom Anfang bis hierher.
  function sichere(alt){const nach=alt.map(([i])=>[i,ding(i)&&lage(ding(i))]);still([]);const ops=nach.map(([i,l])=>{const x=ding(i);if(!x||!l)return null;const da=lage(x),u=Object.fromEntries(Object.entries(l).filter(([f,w])=>w!==undefined&&w!==da[f]));return Object.keys(u).length?['~',i,u]:null}).filter(Boolean);if(ops.length)o.tu(ops)}
  /* Dieselben Griffe im Modell, in Metern: schieben [dx,dy] · wand [Seite 0 bis 3, Meter] · hoch Meter · fertig */
  let vomRaum=null;const SEITE=['s','o','n','w'];
  function imRaum(art,id,w){
    if(art!=='fertig'&&ding(id)&&!istHaus(ding(id)))return wand.imRaum(art,id,w);if(art==='fertig'&&!vomRaum){wand.imRaum('fertig');leiste();o.nass();return}
    const x0=grund();if(art==='fertig'){const q=vomRaum;vomRaum=null;if(q){sichere(q.alt);leiste();o.nass()}return}const x=ding(id);if(!x||!x0)return;
    if(!vomRaum||vomRaum.id!==id||vomRaum.art!==art){if(vomRaum)imRaum('fertig');if(wahl!==id)waehle(id);vomRaum={art,id,alt:gruppe(x).map(y=>[y.i,lage(y)]),u:0,v:0}}
    const q=vomRaum,a=q.alt.find(y=>y[0]===id)[1];
    if(art==='schieben'){q.u+=w[0];q.v+=w[1];const p=R.zuPapier(x0,[0,0]),e=R.zuPapier(x0,[q.u,q.v]);verschiebe(q,e[0]-p[0],e[1]-p[1])}
    else if(art==='wand'){q.u+=w[1];const seite=SEITE[w[0]],k=R.mmJeMeter(x0);dehne(x,a,seite,(w[0]%2?a.w:a.v)/k+q.u,.25)}
    else if(art==='hoch'){q.u+=w;still([['~',id,{g:K.klemme(Math.round((a.g||1)+q.u/3),1,20)}]])}
    leiste();o.nass();
  }
  function ende(p,mehr){
    if(fremd){fremd=false;wand.ende(p,mehr);leiste();return}const {z,weg}=mehr;
    const q=zug;zug=null;o.hinweis('');if(!q)return;
    if(q.art==='neu'){
      const v=vorschau;vorschau=null;if(weg<7){const t=q.t||wand.treffer(p,z);if(!q.nurZu||t)waehle(t?.i||'');return}
      if(!v){if(weg>40)o.melde('Daraus wird noch kein Haus. Zeichnen Sie den Umriss, zwei Seiten oder die Diagonale.',{ms:4600});leiste();return}
      setze(v.teile.map(t=>({t:{...t,w:v.w},will:{}})));return}
    if(!q.zieht){if(q.art==='schieben')waehle(q.id===wahl?wahl:q.id);leiste();return}
    sichere(q.art==='schieben'?q.alt:[[q.id,q.alt]]);leiste();
  }
  function abbruch(){if(fremd){fremd=false;wand.abbruch();leiste();return}const q=zug;zug=null;vorschau=null;o.hinweis('');if(q?.zieht)still([]);leiste()}
  /* Häuser hinstellen: l: [{t:{x,y,l,b,w} in Metern, will:{g,dach,n,first}}]; weg: Kennungen, die dafür gehen */
  function setze(l,weg=[]){
    const x=grund(),r=recht(),v=o.vorgabe,gr=l.length>1?K.kennung(6):'',name=R.freierName(o.d(),o.blatt()),ops=[...new Set(weg)].map(i=>['-',i]),ids=[];
    l.forEach(({t,will},j)=>{const i=K.kennung();ids.push(i);
      // Der Flügel eines Winkels: Sein First läuft auf das Haupthaus zu.
      if(j&&gr&&!will.first){const [q]=R.dreh([[t.x-l[0].t.x,t.y-l[0].t.y]],-t.w);will={...will,first:Math.abs(q[0])*(t.b+l[0].t.b)>=Math.abs(q[1])*(t.l+l[0].t.l)?'l':'b'}}
      const w={...(v.g>0?{g:v.g}:{}),...(v.dach&&v.dach!=='auto'?{dach:v.dach}:{}),...(v.n>0?{n:v.n}:{}),...will};ops.push(['+',{i,...R.ding(x,t,t.w,{b:o.blatt(),t:name,...R.vorschlag(t,r,w),...(gr?{gr}:{})})}])});
    o.tu(ops);waehle(ids[0]);return ids;
  }
  // Vom Baukörper zum Grundriss: seine Außenwände auf einem eigenen Blatt, und in der Leiste steht die Wand.
  function grundriss(i){const x=ding(i);if(!istHaus(x))return false;const alle=gruppe(x),teile=alle.map(y=>R.mass(grund(),y)),kasten=alle.reduce((a,y)=>K.vereint(a,K.ausmass(y)),K.leer());waehle('');if(!wand.beginnen(teile))return false;v0.modus='wand';o.sichere();o.zeige(kasten);leiste();return true}
  /* Mit Worten gebaut (skizzen-sagen.js): neue, geänderte und gelöschte Baukörper in Metern → Schritte für dieses Blatt. Was offenbleibt (g 0, kein
     Dach), kommt wie mit der Hand aus der Voreinstellung und aus dem, was hier zulässig ist. */
  function ausWorten({neu=[],anders=[],weg=[]}){
    const x=grund(),r=recht(),v=o.vorgabe,ops=weg.map(i=>['-',i]);
    for(const h of neu)ops.push(['+',{i:h.i,...R.ding(x,h,h.w,{b:o.blatt(),t:h.name,...R.vorschlag(h,r,{...(h.g||v.g>0?{g:h.g||v.g}:{}),...(h.dach?{dach:h.dach}:v.dach&&v.dach!=='auto'?{dach:v.dach}:{}),...(h.n||v.n>0?{n:h.n||v.n}:{})})})}]);
    for(const h of anders){const alt=ding(h.i);if(!alt)continue;const q=R.ding(x,h,h.w),u={},dach=h.dach||'flach';for(const k of ['x','y','w','v','d'])if(Math.abs((alt[k]||0)-q[k])>.002)u[k]=q[k];if(h.name!==(alt.t||''))u.t=h.name;if(dach!==(alt.dach||'flach')){u.dach=dach;u.n=h.n||R.vorschlag(h,r,{dach,g:1}).n}else if(h.n&&h.n!==alt.n)u.n=h.n;
      if(!h.g){u.g=R.vorschlag(h,r,{dach,...(h.n?{n:h.n}:{}),first:alt.first}).g;u.hg=null}else if(h.g!==alt.g)u.g=h.g;if(Object.keys(u).length)ops.push(['~',h.i,u])}
    return ops;
  }
  function waehle(i){const war=wahl;wahl=ding(i)?i:'';if(war!==wahl)o.gewaehlt?.(wahl);leiste();o.nass()}

  // ---------- Was gerade entsteht und was gewählt ist ----------
  function schrift(ctx,t,p,w,z,c){const g=12.5/z;ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(B.aufrecht(w));ctx.font='600 '+g+'px '+M.SCHRIFT();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=g*.36;ctx.lineJoin='round';ctx.strokeStyle=M.farbe('weiss');ctx.strokeText(t,0,0);ctx.fillStyle=c;ctx.fillText(t,0,0);ctx.restore()}
  function kontur(ctx,x,z,{fuell=.08,masse=true,dick=1.6}={}){const c=M.farbe('blau'),e=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>um(x,i*x.w/2,j*x.v/2));ctx.beginPath();e.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fuell){ctx.globalAlpha=fuell;ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1}ctx.lineWidth=dick/z;ctx.strokeStyle=c;ctx.stroke();
    if(masse){const t=R.mass(grund(),x),n=15/z;if(x.w*z>56)schrift(ctx,m(t.l),um(x,0,x.v/2+n),x.d||0,z,c);if(x.v*z>56)schrift(ctx,m(t.b),um(x,-x.w/2-n,0),(x.d||0)+Math.PI/2,z,c)}}
  function male(ctx,v){
    const z=v.z,x0=grund();if(!x0)return;const c=M.farbe('blau');if(fremd||ding(wahl)&&!istHaus(ding(wahl))){if(ding(wahl)?.b===o.blatt()||fremd)wand.male(ctx,v);return}
    if(zug?.art==='neu'){const l=zug.l;if(l.length>1){ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.lineWidth=1.5/z;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=M.farbe('tinte');ctx.globalAlpha=.55;ctx.stroke();ctx.globalAlpha=1}if(vorschau)for(const t of vorschau.teile)kontur(ctx,R.ding(x0,t,vorschau.w),z);return}
    const x=ding(wahl);if(!x||x.b!==o.blatt()){if(wahl&&!x){wahl='';leiste();o.gewaehlt?.('')}return}
    for(const y of gruppe(x))if(y!==x)kontur(ctx,y,z,{fuell:0,masse:false,dick:1.2});kontur(ctx,x,z,{fuell:0,dick:2});
    for(const g of griffe(x,z)){ctx.beginPath();ctx.arc(g.p[0],g.p[1],(g.art==='d'?5.5:5)/z,0,7);ctx.fillStyle=M.farbe('weiss');ctx.fill();ctx.lineWidth=1.8/z;ctx.strokeStyle=c;ctx.stroke();if(g.art==='d'){ctx.beginPath();ctx.arc(g.p[0],g.p[1],2.2/z,-2.2,2.2);ctx.lineWidth=1.2/z;ctx.stroke()}}
  }
  const zeiger=(p,z)=>{const g=griffBei(p,z);if(g)return g.art==='d'?'grab':'pointer';const t=treffer(p);if(modus()!=='haus'||wand.griff(p,z))return t&&t.i===wahl?'move':wand.zeiger(p,z);return t?t.i===wahl?'move':'pointer':wand.treffer(p,z)?'pointer':'crosshair'};

  // ---------- Die kleine Leiste am Haus ----------
  const l_=el('<div class="sz-bau" role="toolbar" aria-label="Baukörper" data-rollt hidden></div>');o.h.append(l_);
  function leiste(){
    const x=ding(wahl),da=x&&x.b===o.blatt()&&!zug&&!fremd&&o.an();l_.hidden=!da;zeigeWahl();if(!da)return;const knopf=(k,t,i,an=null)=>'<button type="button" data-bau="'+k+'" aria-label="'+esc(t)+'" title="'+esc(t)+'"'+(an===null?'':' aria-pressed="'+an+'"')+'>'+i+'</button>';
    if(!istHaus(x)){l_.setAttribute('aria-label',{wand:'Wand',decke:'Decke',oeffnung:x.art==='tuer'?'Tür':'Fenster',treppe:'Treppe',dach:'Dach',kette:'Maßkette'}[x.e]||'Bauteil');l_.innerHTML=wand.leiste(x,knopf);stelle();return}l_.setAttribute('aria-label','Baukörper');
    l_.innerHTML='<div>'+knopf('weniger','Ein Geschoss weniger','−')+'<output aria-label="'+x.g+(x.g===1?' Geschoss':' Geschosse')+'">'+esc(B.geschosse(x))+'</output>'+knopf('mehr','Ein Geschoss mehr','+')+'</div><div role="group" aria-label="Dach">'+DACH.map(([k,n,p])=>knopf('dach-'+k,n,bild(p),(x.dach||'flach')===k)).join('')+(x.dach&&x.dach!=='flach'?knopf('first','First drehen',I.dreh):'')+'</div><div>'+knopf('waende','Außenwände zeichnen: der Grundriss auf einem eigenen Blatt',bild(MODI[1][2]))+knopf('genau','Maße und mehr',I.mehr)+knopf('weg','Löschen',I.weg)+'</div>';stelle();
  }
  const eckenAmSchirm=x=>(istHaus(x)||x.e==='oeffnung'||x.e==='treppe'?[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>um(x,i*x.w/2,j*x.v/2)):wand.eckenVon(x)).map(p=>o.schirm(p));
  // Was an der Leiste des Bauteils aufgeht, legt sich neben das Bauteil: Man sieht, was man ändert.
  const meide=()=>{const x=ding(wahl);if(!x||l_.hidden)return null;const e=eckenAmSchirm(x),r=o.h.getBoundingClientRect(),q=l_.getBoundingClientRect();return [Math.min(q.left-r.left,...e.map(p=>p[0])),Math.min(...e.map(p=>p[1])),Math.max(q.right-r.left,...e.map(p=>p[0])),Math.max(...e.map(p=>p[1]))]},auf=(anker,html,q={})=>o.auf(anker,html,l_.contains(anker)?{...q,meide}:q);
  function stelle(){
    if(l_.hidden)return;const x=ding(wahl);if(!x)return;const e=eckenAmSchirm(x),r=o.rahmen(),w=l_.offsetWidth,hh=l_.offsetHeight,unten=Math.max(...e.map(p=>p[1])),oben=Math.min(...e.map(p=>p[1])),mx=(Math.min(...e.map(p=>p[0]))+Math.max(...e.map(p=>p[0])))/2,boden=r.h-o.dock()-hh-10;
    let y=unten+34;if(y>boden)y=oben-hh-34>r.oben?oben-hh-34:boden;l_.style.transform='translate('+Math.round(K.klemme(mx-w/2,8,Math.max(8,r.b-w-8)))+'px,'+Math.round(Math.max(r.oben,y))+'px)';o.frei?.();
  }
  l_.addEventListener('click',e=>{const b=e.target.closest('[data-bau]'),x=ding(wahl);if(!b||!x)return;const k=b.dataset.bau,alle=gruppe(x);if(!istHaus(x)){wand.klick(k,x,b);if(k!=='weg'){if(!['typ','masse','laenge','form','neigung'].includes(k))leiste();o.nass()}return}
    if(k==='waende'){if(grundriss(x.i))o.melde('Die Außenwände stehen auf einem eigenen Blatt. Zeichnen Sie jetzt die Innenwände; ein Zug von Wand zu Wand genügt.',{ms:7000});return}
    if(k==='mehr'||k==='weniger')o.tu([['~',x.i,{g:K.klemme((x.g||1)+(k==='mehr'?1:-1),1,20)}]]);
    else if(k.startsWith('dach-')){const dach=k.slice(5);o.tu(alle.map(y=>['~',y.i,{dach,...(y.n?{}:{n:R.vorschlag(R.mass(grund(),y),recht(),{dach,g:1}).n})}]))}
    else if(k==='first')o.tu([['~',x.i,{first:x.first==='b'?'l':'b'}]]);
    else if(k==='weg'){o.tu(alle.map(y=>['-',y.i]));waehle('');o.melde('Gelöscht.',{rueck:true});return}
    else if(k==='genau')return genau(b);leiste();o.nass()});
  function genau(anker){
    const x=ding(wahl),t=R.mass(grund(),x),h=recht()?R.haus(t,x,recht()):null,feld=(n,k,w,e)=>'<label class="sz-genau"><span>'+n+'</span><input class="pb-input" inputmode="decimal" data-f="'+k+'" value="'+esc(w)+'" autocomplete="off"><i>'+e+'</i></label>';
    const b=auf(anker,'<div class="sz-kopf"><strong>Haus '+esc(x.t||'')+'</strong><span>'+m2(t.l*t.b)+' Grundfläche</span></div>'+feld('Länge','l',de(t.l),'m')+feld('Breite','b',de(t.b),'m')+feld('Geschosshöhe','hg',de(x.hg||h?.hoehe||3),'m')+((x.dach||'flach')!=='flach'?feld('Dachneigung','n',de(x.n||30,0),'°'):'')+'<label class="sz-genau"><span>Name</span><input class="pb-input" data-f="t" value="'+esc(x.t||'')+'" maxlength="24" autocomplete="off"><i></i></label>'+(recht()?'<button type="button" class="sz-zeile" data-hoch>'+I.pfeil+'<span>So hoch wie zulässig<small>Geschosse nach dem Bebauungsplan an dieser Stelle</small></span></button>':''),{klasse:'sz-genauwahl'});if(!b)return;
    b.onchange=e=>{const k=e.target.dataset.f,y=ding(wahl);if(!k||!y)return;if(k==='t'){o.tu([['~',y.i,{t:e.target.value.trim()}]]);return}const n=zahl(e.target.value),q=R.mmJeMeter(grund());if(k==='l'||k==='b'){if(!(n>=2&&n<=300)){e.target.value=de(k==='l'?t.l:t.b);return o.melde('Bitte ein Maß zwischen 2 und 300 Metern.')}const c=mitte(y),mm=n*q;o.tu([['~',y.i,k==='l'?{x:K.rund(c[0]-mm/2,3),w:K.rund(mm,3)}:{y:K.rund(c[1]-mm/2,3),v:K.rund(mm,3)}]])}
      else if(k==='hg'){if(!(n>=2.2&&n<=8))return o.melde('Bitte eine Höhe zwischen 2,20 und 8 Metern.');o.tu([['~',y.i,{hg:Math.round(n*100)/100}]])}else if(k==='n'){if(!(n>=3&&n<=75))return o.melde('Bitte eine Neigung zwischen 3 und 75 Grad.');o.tu(gruppe(y).map(q1=>['~',q1.i,{n}]))}o.nass()};
    b.onclick=e=>{if(!e.target.closest('[data-hoch]'))return;const y=ding(wahl),r=recht();if(!y||!r)return;const v=R.vorschlag(R.mass(grund(),y),r,{dach:y.dach,n:y.n,first:y.first});o.zu();o.tu([['~',y.i,{g:v.g,hg:null}]]);leiste();o.nass()};
  }
  // Noch einmal auf das Werkzeug tippen: womit ein neues Haus beginnt
  function vorgabe(anker){
    const v=o.vorgabe,r=recht(),b=o.auf(anker,'',{klasse:'sz-genauwahl'});if(!b)return;
    const zeig=()=>{b.innerHTML='<div class="sz-kopf"><strong>Neuer Baukörper</strong></div><p class="sz-hilfe">Umriss, zwei Seiten oder die Diagonale zeichnen.</p><div class="sz-wahl2" role="group" aria-label="Geschosse"><span>Geschosse</span>'+[...(r?[[0,'zulässig'],[1,'I'],[2,'II']]:[[1,'I'],[0,'II']]),[3,'III'],[4,'IV'],[5,'V']].map(([n,t])=>'<button type="button" data-g="'+n+'" aria-pressed="'+((v.g||0)===n)+'">'+t+'</button>').join('')+'</div><div class="sz-wahl2" role="group" aria-label="Dach"><span>Dach</span><button type="button" data-dach="auto" aria-pressed="'+(!v.dach||v.dach==='auto')+'">'+(r?'nach Plan':'von selbst')+'</button>'+DACH.map(([k,n,p])=>'<button type="button" data-dach="'+k+'" aria-label="'+n+'" title="'+n+'" aria-pressed="'+(v.dach===k)+'">'+bild(p)+'</button>').join('')+'</div>'};zeig();o.platziere(b,anker);
    b.onclick=e=>{const q=e.target.closest('button');if(!q)return;if(q.dataset.g!==undefined)v.g=+q.dataset.g;if(q.dataset.dach)v.dach=q.dataset.dach;o.sichere();zeig()};
  }
  /* «Als Baukörper»: aus gewählten Strichen, mit First, Graten und Ziffern, die darin stehen */
  function ausStrichen(l){if(!sorgeFuerMassstab())return false;const g=R.ausStrichen(grund(),l,netz());if(!g.length){o.melde('Darin ist kein Umriss zu erkennen, der sich schließt.');return false}setze(g.map(({t,will})=>({t,will})),g.flatMap(q=>q.quelle));return true}

  // ---------- Wählen, was gebaut wird: über der Stiftleiste, solange das Werkzeug in der Hand ist ----------
  const w_=el('<div class="sz-bauwahl" role="toolbar" aria-label="Was gebaut wird" data-rollt hidden><div class="sz-modi" role="group" aria-label="Bauteil">'+MODI.map(([k,n,p])=>'<button type="button" data-modus="'+k+'" aria-pressed="false">'+bild(p)+'<span>'+n+'</span></button>').join('')+'</div><div class="sz-womit" data-womit></div>'+(o.sagen?'<button type="button" class="sz-sagknopf" data-sagen aria-label="Sagen, was entstehen soll" title="Sagen, was entstehen soll">'+I.mikro+'</button>':'')+'</div>');o.h.append(w_);let stehtDa='';
  /* Zwei Hände, ein Werkzeug: Was gewählt oder in der Leiste an der Reihe ist, entscheidet, welche zeichnet; antippen lässt sich immer alles. */
  const mittel={...o,auf,modus,wahl:()=>ding(wahl)?wahl:'',waehle,netz,schrift,zeigen:()=>{leiste();o.nass()}},waende=W.neu({...mittel,anderes:(p,z)=>ausbau.treffer(p,z)}),ausbau=X.neu({...mittel,anderes:(p,z)=>waende.treffer(p,z),umriss:waende.umriss});
  let hand=waende;const dran=()=>AUSBAU.has(modus())?ausbau:waende,fuer=x=>X.meins(x)?ausbau:waende;
  wand={griff:(p,z)=>ausbau.griff(p,z)||waende.griff(p,z),beginne(p,q){hand=ausbau.griff(p,q.z)?ausbau:waende.griff(p,q.z)?waende:dran();hand.beginne(p,q)},ziehe:(...a)=>hand.ziehe(...a),ende:(...a)=>hand.ende(...a),abbruch:()=>hand.abbruch(),
    male(ctx,v){(hand.zieht?hand:ding(wahl)?fuer(ding(wahl)):dran()).male(ctx,v)},zeiger:(p,z)=>ausbau.griff(p,z)||dran()===ausbau||!waende.griff(p,z)&&!waende.treffer(p,z)&&ausbau.treffer(p,z)?ausbau.griff(p,z)||ausbau.treffer(p,z)||!waende.treffer(p,z)?ausbau.zeiger(p,z):'pointer':waende.zeiger(p,z),
    treffer:(p,z)=>dran().treffer(p,z)||(dran()===ausbau?waende:ausbau).treffer(p,z),eckenVon:waende.eckenVon,leiste:(x,k)=>fuer(x).leiste(x,k),klick:(was,x,b)=>fuer(x).klick(was,x,b),loesche:x=>fuer(x).loesche(x),imRaum(was,id,w){if(was==='fertig'){ausbau.imRaum(was);waende.imRaum(was)}else fuer(ding(id)).imRaum(was,id,w)},
    optionen:()=>dran()===ausbau?ausbau.optionen()+waende.geschossKnopf():waende.optionen(),option:(was,b)=>dran()===ausbau&&was!=='geschoss'?ausbau.option(was,b):waende.option(was,b),beginnen:waende.beginnen,raumBei:waende.raumBei,aussenwaende:waende.aussenwaende,womit:waende.womit};
  function zeigeWahl(){
    const da=o.an();w_.hidden=!da;o.h.classList.toggle('baut',da);if(!da)return;w_.querySelector('[data-sagen]')?.setAttribute('aria-pressed',o.h.classList.contains('sagt'));const mo=modus();for(const b of w_.querySelectorAll('[data-modus]'))b.setAttribute('aria-pressed',b.dataset.modus===mo);
    const g=v0.g||0,html=mo==='haus'?'<button type="button" class="sz-typ" data-opt="haus" aria-expanded="false"><b>'+(g?g+(g===1?' Geschoss':' Geschosse'):recht()?'so hoch wie zulässig':'2 Geschosse')+'</b><span>'+(!v0.dach||v0.dach==='auto'?recht()?'Dach nach Plan':'Dach von selbst':DACH.find(q=>q[0]===v0.dach)[1])+'</span></button>':wand.optionen();if(html!==stehtDa){stehtDa=html;w_.querySelector('[data-womit]').innerHTML=html}
  }
  w_.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('sagen' in b.dataset)return o.sagen();if(b.dataset.modus){const war=modus();o.zu();v0.modus=b.dataset.modus;o.sichere();if(war!==v0.modus){waehle('');o.gewechselt?.()}else leiste();o.nass();return}if(b.dataset.opt==='haus')vorgabe(b);else if(b.dataset.opt)wand.option(b.dataset.opt,b)});
  function tippe(p,z){const t=(modus()==='haus'?treffer(p)||wand.treffer(p,z):wand.treffer(p,z)||treffer(p));waehle(t?.i||'');if(!t&&modus()!=='haus')wand.raumBei(p)}
  function loesche(){const x=ding(wahl);if(!x)return false;if(istHaus(x))o.tu(gruppe(x).map(y=>['-',y.i]));else wand.loesche(x);waehle('');return true}
  return {hand:{beginne,ziehe,ende,abbruch,male,zeiger},imRaum,waehle,grundriss,ausWorten,tippe,leiste,stelle,vorgabe,ausStrichen,setze,loesche,wand,modus,setzeModus(m){v0.modus=m;o.sichere();leiste();o.gewechselt?.()},get wahl(){return wahl},zerstoere(){l_.remove();w_.remove()}};
}
window.TBA_SKIZZE_BAUEN=Object.freeze({neu,ZEICHEN,DACH,MODI});
})();
