/* TBA Office · Skizzenbuch, die Hand für Treppe, Dach und Maßkette (24.12.2026, Claude). Wie bei der Wand: erst wählen, dann zeichnen. Eine Treppe
   beginnt, wo der Stift aufsetzt, und läuft in seine Richtung; ihre Stufen kommen aus der Geschosshöhe. Ein Dach entsteht mit einem Tippen ins Haus
   oder aus seinem Umriss. Eine Maßkette ist eine Linie durch das Haus oder daneben; was sie misst, kommt immer aus den Wänden. Gerechnet wird in
   skizzen-treppen.js, skizzen-dach.js und skizzen-masse.js, gezeichnet in skizzen-bauteile.js; die Leiste und die Auswahl hält skizzen-bauen.js,
   das dieses Werkzeug mit denselben Mitteln aufruft wie skizzen-waende.js. window.TBA_SKIZZE_AUSBAU. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,R=window.TBA_SKIZZE_RAUM,G=window.TBA_SKIZZE_GRUNDRISS,B=window.TBA_SKIZZE_BAUTEILE,T=window.TBA_SKIZZE_TREPPEN,D=window.TBA_SKIZZE_DACH,MA=window.TBA_SKIZZE_MASSE,s=v=>v===undefined||v===null?'':String(v);
const de=(n,k=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),m=n=>de(n)+' m',zahl=t=>{const n=Number(s(t).replace(/\s|cm|m|°/g,'').replace(',','.'));return Number.isFinite(n)?n:NaN};
const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const FORM={g:svg('<path d="M8 3h8v18H8zM8 7.500h8M8 12h8M8 16.500h8"/>'),l:svg('<path d="M4 21V4h17v7h-10v10zM4 16.500h7M4 11h7V4M16 4v7"/>'),u:svg('<path d="M4 21V4h16v17M12 21V9M4 9h16M4 15h8M12 15h8M4 21h8M12 21h8"/>'),s:svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1.500"/><path d="M12 3.500v7M12 13.500v7M3.500 12h7M13.500 12h7M6 6l5 5M13 13l5 5M18 6l-5 5M11 13l-5 5"/>')};
const DACH={flach:svg('<path d="M4 19v-9h16v9M2.500 10h19"/>'),sattel:svg('<path d="M5 19v-6M19 19v-6M2.500 14 12 5l9.500 9M5 19h14"/>'),walm:svg('<path d="M5 19v-5M19 19v-5M2 14.500 8 7h8l6 7.500M5 19h14"/>'),pult:svg('<path d="M5 19v-4.500M19 19V7M2.500 15.500 21.500 6M5 19h14"/>')};
for(const l of [FORM,DACH])for(const k of Object.keys(l))l[k]=l[k].replace(/\.500/g,'.5');
const NAME=Object.fromEntries([...T.FORMEN,...D.FORMEN]),VORGABE={treppe:{form:'g',lb:1,ws:0},gdach:{form:'sattel',n:35,ue:.5}};

/* o wie in skizzen-waende.js, dazu: anderes(p,z) was dort liegt und nicht hierher gehört, umriss(l,z,fein) aus einem Zug ein Vieleck, aufbau */
function neu(o){
  const {esc}=o,v=o.vorgabe,grob=matchMedia('(pointer:coarse)').matches;let zug=null,vorschau=null,vomRaum=null;v.treppe={...VORGABE.treppe,...(typeof v.treppe==='object'?v.treppe:{})};v.gdach={...VORGABE.gdach,...(typeof v.gdach==='object'?v.gdach:{})};
  const grund=()=>R.grund(o.d()),k=()=>R.mmJeMeter(grund()),plan=p=>R.zuPlan(grund(),p),blattP=p=>R.zuPapier(grund(),p),blatt=()=>K.blattVon(o.d(),o.blatt()),hoehe=()=>blatt()?.gh>0?blatt().gh:R.GH;
  const ding=i=>{const x=o.d().dinge.get(i);return meins(x)&&x.b===o.blatt()?x:null},waende=()=>R.waende(o.d(),grund(),o.blatt()),treppe=i=>R.treppen(o.d(),grund(),o.blatt()).find(x=>x.i===i),dach=i=>R.daecher(o.d(),grund(),o.blatt()).find(x=>x.i===i);
  const richtungen=()=>[...waende().map(w=>Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])),...o.netz().richtungen],haus=()=>B.gerechnet(o.d(),o.blatt()),geschoss=()=>{const w=waende();return {waende:w,oeffnungen:R.oeffnungen(o.d(),grund(),o.blatt(),w)}};
  // Was unter dem Stift liegt: eine Maßkette, eine Treppe, der Rand oder der First eines Dachs
  function treffer(p,z){
    const l=[...K.reihe(o.d(),o.blatt())].reverse().filter(meins),r=(grob?9:5)/z;const q=l.find(x=>x.e==='kette'&&beiKette(x,p,r))||l.find(x=>x.e==='treppe'&&K.getroffen(x,p,0));if(q)return q;
    for(const x of l)if(x.e==='dach'){const d=dach(x.i),e=d&&D.rechne(d.e,d.p),nah=(a,b)=>K.zumSegment(p,blattP(a),blattP(b))<=r;if(e&&(e.linien.some(y=>nah(y.a,y.b))||e.rand.some((a,i)=>nah(a,e.rand[(i+1)%e.rand.length]))||o.modus()==='dach'&&G.innen(plan(p),d.p)))return x}return null;
  }
  const beiKette=(x,p,r)=>{const e=haus().ketten.find(q=>q.i===x.i);if(!e)return K.getroffen(x,p,r);const l=e.teile;return K.zumSegment(p,blattP(MA.ort(e,l[0].a)),blattP(MA.ort(e,l.at(-1).b)))<=r};

  // ---------- Die Hand ----------
  const drehGriff=(x,z)=>{const c=Math.cos(x.d||0),e=Math.sin(x.d||0),u=x.w/2+20/z,w=-x.v/2-20/z,q=[x.x+x.w/2,x.y+x.v/2];return [q[0]+u*c-w*e,q[1]+u*e+w*c]};
  function griff(p,z){
    const x=ding(o.wahl());if(!x)return null;if(x.e==='treppe'){if(K.abstand(drehGriff(x,z),p)<(grob?20:11)/z)return {art:'drehen',i:x.i};if(K.getroffen(x,p,4/z))return {art:'schieben',i:x.i,von:plan(p)}}
    else if(x.e==='kette'&&beiKette(x,p,(grob?16:8)/z))return {art:'kette',i:x.i,von:p};return null;
  }
  function beginne(p,{z,nurZu}){const g=griff(p,z);vorschau=null;if(g){const x=ding(g.i);zug={...g,x:{...x},...(x.e==='treppe'?{t:treppe(x.i)}:{})};return}zug={art:'neu',l:[p],t:treffer(p,z)||o.anderes?.(p,z)||null,nurZu}}
  // Die Richtung eines Zugs legt sich an die des Hauses.
  function gerade(a,b,fein){if(fein)return b;const l=G.abst(a,b),w=Math.atan2(b[1]-a[1],b[0]-a[0]),n=[...richtungen(),0].flatMap(r=>[0,1,2,3].map(i=>r+i*Math.PI/2)).map(r=>[Math.abs(Math.atan2(Math.sin(w-r),Math.cos(w-r))),r]).sort((x,y)=>x[0]-y[0])[0];return n&&n[0]<.2?[a[0]+Math.cos(n[1])*l,a[1]+Math.sin(n[1])*l]:b}
  function ziehe(pp,{z,schirm,fein}){
    const q=zug,p=pp.at(-1);if(!q)return;
    if(q.art==='neu'){
      for(const a of pp)if(K.abstand(a,q.l.at(-1))>1.1/z)q.l.push(a);const mo=o.modus(),a=plan(q.l[0]),b=plan(p);
      if(mo==='treppe'){const r=G.abst(a,b)*k()*z>18?T.vonHand(v.treppe,hoehe(),a,b,{richtungen:richtungen(),fein}):null;if(r&&!fein)r.m=T.angelegt(r.t,r.m,r.w,waende());vorschau=r?{treppe:r}:null;o.hinweis(r?T.beschrieben(r.t):'',schirm)}
      else if(mo==='mass'){const e=G.abst(a,b)>.4?MA.laengs(geschoss(),a,gerade(a,b,fein)):null;vorschau=e?{kette:e,ax:[a,gerade(a,b,fein)]}:null;o.hinweis(e?m(e.teile.reduce((n,t)=>n+t.m,0)):'',schirm)}
      else{const u=o.umriss(q.l.map(plan),z,fein);vorschau=u?{dach:u}:null;o.hinweis(u?B.flaecheText(Math.abs(G.flaeche(u))):'',schirm)}
      return;
    }
    q.zieht=true;const x=q.x,g=grund();
    if(q.art==='schieben'){const u=plan(p),neu1=[q.t.m[0]+u[0]-q.von[0],q.t.m[1]+u[1]-q.von[1]],t=T.rechne(q.t.e,hoehe()),e=fein?neu1:T.angelegt(t,neu1,q.t.w,waende());q.ops=[['~',x.i,R.treppeDing(g,{m:e,w:q.t.w,t})]]}
    else if(q.art==='drehen'){const c=blattP(q.t.m),a=drehGriff(x,z),w0=Math.atan2(a[1]-c[1],a[0]-c[0]);let w=q.t.w-(Math.atan2(p[1]-c[1],p[0]-c[0])-w0);if(!fein){const n=[...richtungen(),0].flatMap(r=>[0,1,2,3].map(i=>r+i*Math.PI/2)).map(r=>[Math.abs(Math.atan2(Math.sin(w-r),Math.cos(w-r))),r]).sort((e,f)=>e[0]-f[0])[0];if(n&&n[0]<.12)w=n[1]}q.ops=[['~',x.i,{d:K.rund(Math.atan2(Math.sin(-w+(g.d||0)),Math.cos(-w+(g.d||0))),5)}]]}
    else{const a=[x.ax[0],x.ax[1]],b=[x.ax[2],x.ax[3]],l=K.abstand(a,b)||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],h=(p[0]-q.von[0])*n[0]+(p[1]-q.von[1])*n[1];q.ops=[['~',x.i,{ax:[a[0]+n[0]*h,a[1]+n[1]*h,b[0]+n[0]*h,b[1]+n[1]*h].map(e=>K.rund(e,3))}]]}
    o.still(q.ops);
  }
  function ende(p,{weg}){
    const q=zug,e=vorschau;zug=null;vorschau=null;o.hinweis('');if(!q)return;const x=grund(),mo=o.modus();
    if(q.art!=='neu'){o.still([]);if(q.zieht&&q.ops)o.tu(q.ops);return}
    if(weg<7){
      if(q.t)return o.waehle(q.t.i);if(o.wahl())return o.waehle('');if(q.nurZu)return;if(mo==='dach')return dachBei(p);
      if(mo==='treppe'){const r=T.vonHand(v.treppe,hoehe(),plan(p),plan(p),{richtungen:richtungen()});r.m=T.angelegt(r.t,r.m,r.w,waende());return setzeTreppe(r)}
      return o.melde('Ziehen Sie eine Linie durch das Haus oder daneben: Sie wird eine Maßkette. Rechts in der Leiste schalten Sie die Ketten ein, die von selbst entstehen.',{ms:5200});
    }
    if(mo==='treppe'){if(e?.treppe)setzeTreppe(e.treppe);return}
    if(mo==='mass'){if(!e?.kette){if(weg>40)o.melde(waende().length?'Hier ist nichts zu messen. Ziehen Sie die Linie durch die Wände oder dicht neben eine.':'Zuerst braucht es Wände.');return}const i=K.kennung();o.tu([['+',{i,a:'e',e:'kette',b:o.blatt(),ax:e.ax.flatMap(blattP).map(n=>K.rund(n,3))}]]);o.waehle(i);return}
    if(!e?.dach){if(weg>40)o.melde('Daraus wird noch kein Dach. Zeichnen Sie seinen Umriss, oder tippen Sie ins Haus.');return}setzeDach(e.dach);
  }
  function abbruch(){zug=null;vorschau=null;o.hinweis('');o.still([])}
  function setzeTreppe(r){const i=K.kennung();o.tu([['+',{i,a:'e',e:'treppe',b:o.blatt(),...ohneLeer({...R.treppeDing(grund(),r),...R.treppeAls(r.e)})}]]);o.waehle(i);if(!T.bequem(r.t))o.melde('Schrittmaß '+de(r.t.schritt*100,1)+' cm: üblich sind 59 bis 65 cm.')}
  const ohneLeer=x=>Object.fromEntries(Object.entries(x).filter(([,w])=>w!==null&&w!==undefined));
  function setzeDach(p){const i=K.kennung(),e=v.gdach,geht=D.rechne({form:e.form,n:e.n,ue:e.ue},p),form=geht?e.form:'flach';o.tu([['+',{i,a:'e',e:'dach',b:o.blatt(),...R.deckeDing(grund(),p),df:form,...(form==='flach'?{ue:0}:{dn:e.n,ue:e.ue})}]]);o.waehle(i);if(!geht)o.melde(KEINS)}
  const KEINS='Über diesen Umriss geht nur ein Flach- oder ein Pultdach.';
  // Ein Tippen ins Haus: Das Dach gehört auf das oberste Geschoss, das an dieser Stelle steht.
  function dachBei(p){
    const q=plan(p),hier=R.geschossVon(blatt()),um=g=>G.raeume(g.waende).aussen.find(x=>G.innen(q,x.p)),oben=R.gebaut(o.d(),o.blatt()).filter(g=>g.n>hier&&um(g)).at(-1);
    if(oben){const da=oben.daecher.find(x=>G.innen(q,x.p)),p1=[...um(oben).p].reverse();o.geschossBlatt(oben.n);if(da)o.waehle(da.i);else setzeDach(p1);return o.melde('Das Dach liegt auf dem obersten Geschoss, '+oben.name+'.')}
    const u=haus().raeume.aussen.find(x=>G.innen(q,x.p));if(!u)return o.melde('Tippen Sie in ein Haus, dessen Wände sich schließen, oder zeichnen Sie den Umriss des Dachs.');setzeDach([...u.p].reverse());
  }
  function imRaum(was,id,w){
    if(was==='fertig'){const q=vomRaum;vomRaum=null;if(q?.ops){o.still([]);o.tu(q.ops)}return}const x=ding(id);if(!x||was!=='schieben'||x.e!=='treppe')return;if(!vomRaum||vomRaum.id!==id){if(o.wahl()!==id)o.waehle(id);vomRaum={id,t:treppe(id),u:0,v:0}}
    const q=vomRaum;q.u+=w[0];q.v+=w[1];const t=T.rechne(q.t.e,hoehe());q.ops=[['~',id,R.treppeDing(grund(),{m:T.angelegt(t,[q.t.m[0]+q.u,q.t.m[1]+q.v],q.t.w,waende()),w:q.t.w,t})]];o.still(q.ops);o.nass();
  }

  // ---------- Was entsteht und was gewählt ist ----------
  function male(ctx,a){
    const z=a.z;if(!grund())return;const c=M.farbe('blau'),fein=1/z/.35*.5,vieleck=(l,f)=>{ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(f){ctx.globalAlpha=f;ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1}ctx.lineWidth=1.6/z;ctx.lineJoin='miter';ctx.strokeStyle=c;ctx.stroke()},F=Math.max(fein,.6);
    if(zug?.art==='neu'){const l=zug.l;if(l.length>1&&!vorschau?.treppe){ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.lineWidth=1.5/z;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=M.farbe('tinte');ctx.globalAlpha=.45;ctx.stroke();ctx.globalAlpha=1}
      if(vorschau?.treppe)B.treppe(ctx,{m:vorschau.treppe.m,w:vorschau.treppe.w,e:vorschau.treppe.e},hoehe(),blattP,{farbe:c,f:F});if(vorschau?.kette)B.massReihe(ctx,vorschau.kette,blattP,{farbe:c,h:12.5/z,f:Math.max(.4,5.2/z),papier:M.farbe('weiss')});
      if(vorschau?.dach){vieleck(vorschau.dach.map(blattP),.1);B.dachlinien(ctx,{p:vorschau.dach,e:v.gdach},blattP,{farbe:c,f:F})}return}
    const x=ding(o.wahl());if(!x)return;
    if(x.e==='treppe'){const co=Math.cos(x.d||0),e=Math.sin(x.d||0),q=[x.x+x.w/2,x.y+x.v/2],t=T.rechne(R.treppeAus(x),hoehe()),pl=T.imPlan(t,plan(q),treppe(x.i).w);vieleck(t.umriss.map(u=>blattP(pl(u))),.14);const g=drehGriff(x,z);void co;void e;ctx.beginPath();ctx.arc(g[0],g[1],5.5/z,0,7);ctx.fillStyle=M.farbe('weiss');ctx.fill();ctx.lineWidth=1.8/z;ctx.strokeStyle=c;ctx.stroke();ctx.beginPath();ctx.arc(g[0],g[1],2.2/z,-2.2,2.2);ctx.lineWidth=1.2/z;ctx.stroke()}
    else if(x.e==='dach'){const d=dach(x.i),r=D.rechne(d.e,d.p);if(r)vieleck(r.rand.map(blattP),.08)}
    else{const e=haus().ketten.find(q=>q.i===x.i);if(e)B.massReihe(ctx,e,blattP,{farbe:c,h:Math.max(12.5/z,Math.min(2.5,k()*.25)),f:Math.max(.4,5.2/z),papier:M.farbe('weiss')})}
  }
  function zeiger(p,z){const g=griff(p,z);if(g)return g.art==='drehen'?'grab':'move';return treffer(p,z)?'pointer':'crosshair'}

  // ---------- Die Leiste am Gewählten ----------
  const typ=(was,n,w,offen='data-bau')=>'<button type="button" class="sz-typ" '+offen+'="'+was+'" aria-expanded="false"><b>'+esc(n)+'</b><span>'+esc(w)+'</span></button>',feld=(n,f,w,e,platz='')=>'<label class="sz-genau"><span>'+n+'</span><input class="pb-input" inputmode="decimal" data-f="'+f+'" value="'+esc(w)+'" placeholder="'+esc(platz)+'" autocomplete="off"><i>'+e+'</i></label>';
  const SPIEGEL=svg('<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7 3.500 17H9zM15 7l5.500 10H15z"/>'.replace(/\.500/g,'.5')),UM=svg('<path d="M8 20V5M8 5 4.500 8.500M8 5l3.500 3.500M16 4v15M16 19l-3.500-3.500M16 19l3.500-3.500"/>'.replace(/\.500/g,'.5'));
  function leiste(x,knopf){
    if(x.e==='kette')return '<div><span class="sz-sagt">'+esc((e=>e?m(e.teile.reduce((n,t)=>n+t.m,0)):'misst nichts mehr')(haus().ketten.find(q=>q.i===x.i)))+'</span></div><div>'+knopf('weg','Löschen',o.I.weg)+'</div>';
    if(x.e==='treppe'){const t=T.rechne(R.treppeAus(x),hoehe());return '<div>'+typ('form',NAME[t.form],T.beschrieben(t))+'</div><div>'+(t.form==='g'?'':knopf('spiegeln','Spiegeln',SPIEGEL))+knopf('wenden','Antritt und Austritt tauschen',UM)+knopf('weg','Löschen',o.I.weg)+'</div>'}
    const d=dach(x.i),r=D.rechne(d.e,d.p);return '<div role="group" aria-label="Dachform">'+D.FORMEN.map(([f,n])=>knopf('form-'+f,n,DACH[f],(x.df||'flach')===f)).join('')+(['sattel','pult'].includes(x.df)?knopf('first',x.df==='pult'?'Gefälle drehen':'First drehen',o.I.dreh):'')+'</div><div>'+typ('neigung',x.df==='flach'||!x.df?'Überstand':Math.round(r?.n||x.dn)+'°',r?B.flaecheText(r.flaeche):'')+knopf('weg','Löschen',o.I.weg)+'</div>';
  }
  const aendereTreppe=(x,neu1)=>{const alt=treppe(x.i),e={...R.treppeAus(x),...neu1},t0=T.rechne(R.treppeAus(x),hoehe()),t=T.rechne(e,hoehe()),m=T.mitteVon(t,alt.w,T.imPlan(t0,alt.m,alt.w)(t0.lauf[0]));return ['~',x.i,{...R.treppeDing(grund(),{m,w:alt.w,t}),...R.treppeAls(e)}]};
  function klick(was,x,b){
    if(was==='weg'){o.tu([['-',x.i]]);o.waehle('');o.melde('Gelöscht.',{rueck:true});return}
    if(x.e==='treppe'){
      if(was==='spiegeln')return o.tu([aendereTreppe(x,{sp:!x.sp})]);if(was==='form')return treppenWahl(b,x);
      // Der Lauf bleibt liegen, nur beginnt er am anderen Ende: beim geraden Lauf und bei der Spindel einfach umgedreht, sonst auch gespiegelt.
      if(was==='wenden'){const w=(x.d||0)+Math.PI,n={d:K.rund(Math.atan2(Math.sin(w),Math.cos(w)),5)};return o.tu([['~',x.i,x.tf==='l'?umgekehrt(x):n]])}return;
    }
    if(was.startsWith('form-')){const f=was.slice(5),d=dach(x.i),n=x.dn||(f==='pult'?10:v.gdach.n)||35,e={form:f,n,ue:f==='flach'?0:x.ue||v.gdach.ue};if(!D.rechne(e,d.p))return o.melde(KEINS);o.tu([['~',x.i,{df:f,dn:f==='flach'?null:n,ue:e.ue,dr:null}]]);v.gdach={form:f,n,ue:e.ue||v.gdach.ue};o.sichere();return}
    if(was==='first')return o.tu([['~',x.i,{dr:x.df==='pult'?((Number(x.dr)||0)+1)%4:x.dr==='b'?null:'b'}]]);
    if(was==='neigung')dachWahl(b,x);
  }
  // Bei der L-Form beginnt der Lauf am Ende des zweiten: um 90 Grad gedreht und gespiegelt liegt sie auf derselben Fläche.
  function umgekehrt(x){const e=R.treppeAus(x),alt=treppe(x.i),t0=T.rechne(e,hoehe()),e1={...e,sp:!e.sp},t=T.rechne(e1,hoehe()),plan0=T.imPlan(t0,alt.m,alt.w),a=plan0(t0.lauf.at(-1)),b=plan0(t0.lauf.at(-2)),w=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2;return {...R.treppeDing(grund(),{m:T.mitteVon(t,w,a),w,t}),...R.treppeAls(e1)}}
  /* Form, Breite und Stufen: an der gewählten Treppe oder für die nächste */
  function treppenWahl(anker,x=null){
    const b=o.auf(anker,'',{klasse:'sz-genauwahl'});if(!b)return;const jetzt=()=>x?R.treppeAus(ding(x.i)||x):{...v.treppe,ws:!!v.treppe.ws};
    const zeig=()=>{const e=jetzt(),t=T.rechne(e,hoehe());b.innerHTML='<div class="sz-kopf"><strong>Treppe</strong><span>'+T.beschrieben(t)+'</span></div><div class="sz-wahl2" role="group" aria-label="Form">'+T.FORMEN.map(([f,n])=>'<button type="button" data-form="'+f+'" aria-label="'+n+'" title="'+n+'" aria-pressed="'+(e.form===f)+'">'+FORM[f]+'</button>').join('')+'</div>'+(e.form==='l'||e.form==='u'?'<div class="sz-wahl2" role="group" aria-label="Ecke"><button type="button" data-ws="0" aria-pressed="'+!e.ws+'">Podest</button><button type="button" data-ws="1" aria-pressed="'+!!e.ws+'">Gewendelt</button></div>':'')+
      feld('Laufbreite','lb',de(e.lb||1),'m')+feld('Steigungen','n',e.n?s(e.n):'','',s(t.n))+feld('Auftritt','a',e.a?de(e.a*100,1).replace(/,0$/,''):'','cm',de(t.a*100,1).replace(/,0$/,''))+'<p class="sz-hilfe'+(T.bequem(t)?'':' warn')+'">Von Boden zu Boden '+m(hoehe())+'. Zwei Steigungen und ein Auftritt: '+de(t.schritt*100,1)+' cm'+(T.bequem(t)?'.':', üblich sind 59 bis 65.')+' Was leer bleibt, wird gerechnet.</p>'};zeig();o.platziere(b,anker);
    const setz=w=>{if(x){const y=ding(x.i);if(!y)return;o.tu([aendereTreppe(y,w)])}if('form' in w||'lb' in w||'ws' in w){v.treppe={...v.treppe,...w,ws:'ws' in w?(w.ws?1:0):v.treppe.ws};o.sichere()}else if(!x){v.treppe={...v.treppe,...w};o.sichere()}o.zeigen();zeig();if(x)o.platziere(b,anker)};
    b.onclick=e=>{const q=e.target.closest('button');if(!q)return;if(q.dataset.form)setz({form:q.dataset.form,...(x?{a:0}:{})});if(q.dataset.ws!==undefined)setz({ws:q.dataset.ws==='1'})};
    b.onchange=e=>{const f=e.target.dataset.f,t=e.target.value.trim(),n=zahl(t);if(!f)return;if(f==='lb'){if(!(n>=.5&&n<=4)){zeig();return o.melde('Bitte eine Breite zwischen 0,50 und 4 Metern.')}return setz({lb:n})}if(!t)return setz({[f]:0});if(f==='n'&&!(Number.isInteger(n)&&n>=2&&n<=60)||f==='a'&&!(n>=10&&n<=60)){zeig();return o.melde('Dieses Maß geht hier nicht.')}setz({[f]:f==='a'?n/100:n})};
  }
  function dachWahl(anker,x=null){
    const b=o.auf(anker,'',{klasse:'sz-genauwahl'});if(!b)return;const jetzt=()=>{const y=x&&ding(x.i);return y?{form:y.df||'flach',n:y.dn,ue:y.ue||0}:v.gdach};
    const zeig=()=>{const e=jetzt(),d=x&&dach(x.i),r=d&&D.rechne(d.e,d.p);b.innerHTML='<div class="sz-kopf"><strong>'+(x?NAME[e.form]:'Dach')+'</strong>'+(r?'<span>'+B.flaecheText(r.flaeche)+'</span>':'')+'</div>'+(x?'':'<div class="sz-wahl2" role="group" aria-label="Form">'+D.FORMEN.map(([f,n])=>'<button type="button" data-form="'+f+'" aria-label="'+n+'" title="'+n+'" aria-pressed="'+(e.form===f)+'">'+DACH[f]+'</button>').join('')+'</div>')+(e.form==='flach'?'':feld('Neigung','n',de(e.n||35,1).replace(/,0$/,''),'°'))+feld('Überstand','ue',de(e.ue||0),'m')+(x?'<p class="sz-hilfe">Die Fläche ist geneigt gemessen, mit Überstand.</p>':'<p class="sz-hilfe">Ins Haus tippen oder den Umriss zeichnen.</p>')};zeig();o.platziere(b,anker);
    b.onclick=e=>{const f=e.target.closest('[data-form]')?.dataset.form;if(f){v.gdach={...v.gdach,form:f};o.sichere();o.zeigen();zeig()}};
    b.onchange=e=>{const f=e.target.dataset.f,n=zahl(e.target.value);if(!f)return;if(!(f==='n'?n>=3&&n<=70:n>=0&&n<=3)){zeig();return o.melde(f==='n'?'Bitte eine Neigung zwischen 3 und 70 Grad.':'Bitte einen Überstand bis 3 Meter.')}if(x&&ding(x.i))o.tu([['~',x.i,{[f==='n'?'dn':'ue']:n}]]);if(!x||jetzt().form!=='flach')v.gdach={...v.gdach,[f]:n};o.sichere();o.zeigen();zeig()};
  }
  // Was die Werkzeugleiste zeigt: womit das Nächste entsteht; bei den Maßen, welche Ketten von selbst da sind
  function optionen(){
    const mo=o.modus();if(mo==='treppe'){const t=T.rechne(v.treppe,hoehe());return typ('treppe',NAME[t.form],de(t.b)+' m · '+T.beschrieben(t),'data-opt')}if(mo==='dach')return typ('dach',NAME[v.gdach.form],v.gdach.form==='flach'?'über dem Haus':v.gdach.n+'° · '+de(v.gdach.ue)+' m Überstand','data-opt');
    const n=Number(blatt()?.mk)||0,kn=(bit,t,u)=>'<button type="button" class="sz-typ" data-opt="mk'+bit+'" aria-pressed="'+!!(n&bit)+'"><b>'+t+'</b><span>'+u+'</span></button>';return kn(1,'Außen','ringsum')+kn(2,'Innen','jeder Raum');
  }
  function option(was,b){if(was==='treppe')return treppenWahl(b);if(was==='dach')return dachWahl(b);if(was.startsWith('mk')){const n=(Number(blatt()?.mk)||0)^+was.slice(2);if(!waende().length)return o.melde('Zuerst braucht es Wände.');o.tu([['b',{id:o.blatt(),mk:n||null}]]);o.zeigen()}}
  const loesche=x=>o.tu([['-',x.i]]);
  return {meins,treffer,griff,beginne,ziehe,ende,abbruch,male,zeiger,imRaum,leiste,klick,loesche,optionen,option,get zieht(){return !!zug}};
}
const meins=x=>x?.a==='e'&&['treppe','dach','kette'].includes(x.e);
window.TBA_SKIZZE_AUSBAU=Object.freeze({neu,meins,VORGABE,FORM,DACH});
})();
