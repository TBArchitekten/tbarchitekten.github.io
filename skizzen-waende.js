/* TBA Office · Skizzenbuch, die Hand für Wand, Decke, Fenster und Tür (23.12.2026, Claude). Erst wählen, dann zeichnen: Ein Zug wird eine Wand,
   ein Winkel zwei, ein geschlossener Zug ein Raum; Enden greifen nach dem, was da ist. Fenster und Tür setzt ein Tippen auf die Wand, ein Ziehen
   entlang der Wand gibt ihnen die Breite. Eine Decke ist ihr Umriss oder ein Tippen ins Haus. Was verbunden ist, bleibt verbunden: Wer eine Wand
   schiebt oder eine Ecke zieht, nimmt die Nachbarn mit. Rechnen: skizzen-grundriss.js; Aufbauten: aufbauten-kern.js; die gemeinsame Leiste und
   die Auswahl hält skizzen-bauen.js, das dieses Werkzeug mit denselben Mitteln (o) aufruft. window.TBA_SKIZZE_WAENDE. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,R=window.TBA_SKIZZE_RAUM,G=window.TBA_SKIZZE_GRUNDRISS,A=window.TBA_AUFBAUTEN_KERN,B=window.TBA_SKIZZE_BAUTEILE,s=v=>v===undefined||v===null?'':String(v);
const de=(n,k=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),m=n=>de(n)+' m',zahl=t=>{const n=Number(s(t).replace(/\s|cm|m/g,'').replace(',','.'));return Number.isFinite(n)?n:NaN},zenti=n=>de(n*100,1).replace(/,0$/,'')+' cm';
const RAUMNAMEN=['Wohnen','Essen','Kochen','Schlafen','Kind','Arbeiten','Bad','WC','Flur','Diele','Abstellen','Hauswirtschaft','Technik','Garderobe'];
const VORGABE={wandart:'aussenwand',typ:{aussenwand:'aw-ziegel',innenwand:'iw-115',decke:'de-beton'},dick:{},fenster:{w:1.26,bh:.9,hh:1.38},tuer:{w:1.01,bh:0,hh:2.13}};
const FENSTER=[['Fenster',{w:1.26,bh:.9,hh:1.38}],['Breit',{w:2.01,bh:.9,hh:1.38}],['Bodentief',{w:1.26,bh:0,hh:2.26}],['Glastür, breit',{w:2.51,bh:0,hh:2.26}],['Klein',{w:.76,bh:1.5,hh:.76}],['Band, hoch',{w:2.51,bh:1.76,hh:.51}]];
const TUEREN=[['Innentür',{w:.885,bh:0,hh:2.13}],['Breit',{w:1.01,bh:0,hh:2.13}],['Haustür',{w:1.135,bh:0,hh:2.26}],['Schmal',{w:.76,bh:0,hh:2.13}]];

/* o wie in skizzen-bauen.js, dazu: modus() 'wand'|'decke'|'fenster'|'tuer', wahl(), waehle(i), netz(), schrift(ctx,…), blaseBei(p,klasse),
   typen() die Aufbauten des Projekts, aufbau({von,art}) ihr Dialog, produkt({titel,ab,wahl}) die Auswahl aus der Produktbibliothek, zeigen() die Leiste neu, geschossBlatt(n,dinge) legt das Blatt eines Geschosses */
function neu(o){
  const {esc}=o,v=o.vorgabe;let zug=null,vorschau=null,vomRaum=null;const grob=matchMedia('(pointer:coarse)').matches;
  v.wandart=v.wandart||VORGABE.wandart;v.typ={...VORGABE.typ,...v.typ};v.dick={...v.dick};v.fenster={...VORGABE.fenster,...(typeof v.fenster==='object'?v.fenster:{})};v.tuer={...VORGABE.tuer,...(typeof v.tuer==='object'?v.tuer:{})};
  const grund=()=>R.grund(o.d()),k=()=>R.mmJeMeter(grund()),plan=p=>R.zuPlan(grund(),p),blattP=p=>R.zuPapier(grund(),p);
  const waende=()=>R.waende(o.d(),grund(),o.blatt()),oeffnungen=l=>R.oeffnungen(o.d(),grund(),o.blatt(),l),decken=()=>R.decken(o.d(),grund(),o.blatt()),ding=i=>{const x=o.d().dinge.get(i);return x?.a==='e'&&x.b===o.blatt()?x:null};
  const art=()=>o.modus()==='decke'?'decke':v.wandart,typVon=a=>A.finde(v.typ[a],o.typen())||A.VORLAGEN.find(t=>t.art===a),dickeVon=a=>v.dick[a]>0?v.dick[a]:A.dicke(typVon(a)),nahe=(z,px=grob?17:10)=>px/z/k(),raster=z=>{const px=z*k();return px>60?.05:px>18?.125:.25};
  // Eine Öffnung endet spätestens unter der Decke dieses Geschosses.
  const unterDecke=()=>{const g=R.gebaut(o.d(),o.blatt()).find(q=>q.b.id===o.blatt());return Math.round(Math.max(1,g?g.hoehe-g.decke:R.GH-.3)*100)/100},passtDrunter=n=>{const h=unterDecke(),bh=Math.max(0,Math.min(n.bh||0,h-.3));return {...n,bh,hh:Math.min(n.hh,Math.round((h-bh)*1000)/1000)}};
  const std=()=>o.modus()==='tuer'?v.tuer:v.fenster,mitTyp=a=>v.dick[a]>0?{}:{typ:typVon(a).id};
  // Was unter dem Stift liegt: erst Öffnungen, dann Wände, zuletzt der Rand einer Decke; mit dem Werkzeug Decke auch ihre Fläche
  function treffer(p,z){
    const l=[...K.reihe(o.d(),o.blatt())].reverse().filter(x=>x.a==='e'),r=(grob?7:4)/z,von=e=>l.find(x=>x.e===e&&K.getroffen(x,p,r));
    if(o.modus()==='decke'){const q=plan(p),d=decken().reverse().find(x=>G.innen(q,x.p));if(d)return ding(d.i)}return von('oeffnung')||von('wand')||von('decke')||null;
  }
  const wandBei=(q,l,r)=>l.map(w=>({w,f:G.fuss(q,w.a,w.b)})).filter(x=>x.f.n<=x.w.s/2+r).sort((a,b)=>a.f.n-b.f.n)[0];
  const seiteVon=(w,q)=>{const n=G.links(G.richt(w.a,w.b));return (q[0]-w.a[0])*n[0]+(q[1]-w.a[1])*n[1]>=0?1:-1},laengs=(w,q)=>{const u=G.richt(w.a,w.b);return (q[0]-w.a[0])*u[0]+(q[1]-w.a[1])*u[1]};
  const griffeWand=w=>[{p:w.a,ende:'a'},{p:w.b,ende:'b'}],griffeOeff=(x,w)=>{const u=G.richt(w.a,w.b);return [{p:G.plus(w.a,u,x.m-x.w/2),ende:0},{p:G.plus(w.a,u,x.m+x.w/2),ende:1}]},griffeDecke=x=>x.p.map((a,i)=>{const b=x.p[(i+1)%x.p.length];return {p:[(a[0]+b[0])/2,(a[1]+b[1])/2],i}});
  const naechster=(l,q)=>l.map(x=>({...x,n:G.abst(x.p,q)})).sort((a,b)=>a.n-b.n)[0];

  // ---------- Die Hand ----------
  // Der Stand vor dem Ziehen: Achsen der Wände und Lage der Öffnungen
  const stand=()=>({waende:waende(),oeff:oeffnungen()});
  // Greift ein Griff des Gewählten oder das Gewählte selbst? → der Zug. Ist ein Teil klein zu sehen, bleibt in seiner Mitte Platz zum Schieben.
  function griff(p,z){
    const g=ding(o.wahl());if(!g)return null;const q=plan(p),nah=nahe(z);
    if(g.e==='wand'){const w=waende().find(x=>x.i===g.i),e=w&&naechster(griffeWand(w),q);if(e&&e.n<Math.min(nah,G.abst(w.a,w.b)*.3))return {art:'ecke',i:g.i,p:e.p,fest:e.ende==='a'?w.b:w.a};if(w&&K.getroffen(g,p,4/z))return {art:'quer',i:g.i,von:q,w}}
    else if(g.e==='oeffnung'){const l=waende(),x=oeffnungen(l).find(y=>y.i===g.i),w=x&&l.find(y=>y.i===x.an);if(w){const e=naechster(griffeOeff(x,w),q);if(e.n<Math.min(nah*.8,x.w*.3))return {art:'breite',x,w,ende:e.ende};if(K.getroffen(g,p,6/z))return {art:'schieb',x,w,von:laengs(w,q)}}}
    else if(g.e==='decke'){const x=decken().find(y=>y.i===g.i),e=x&&naechster(griffeDecke(x),q);if(e&&e.n<nah)return {art:'rand',x,i:e.i,von:q}}
    return null;
  }
  function beginne(p,{z,nurZu}){
    const q=plan(p),g=griff(p,z);vorschau=null;if(g){zug={...g,...stand()};return}const t=treffer(p,z),mo=o.modus();
    if(mo==='fenster'||mo==='tuer'){if(t?.e==='oeffnung'){zug={art:'tipp',t,nurZu};return}const w=wandBei(q,waende(),nahe(z));const x=w?null:o.anderes?.(p,z)||null;zug=w?{art:'setz',w:w.w,m0:laengs(w.w,q),q0:q}:{art:'tipp',t:x,nurZu,leer:!x};if(w)setzVorschau(q);return}
    zug={art:'strich',l:[p],t:t||o.anderes?.(p,z)||null,nurZu,z};
  }
  // Neue Achsen; die Öffnungen bleiben, wo sie im Haus sind. Was in einer kürzeren Wand keinen Platz mehr hat, ist beim Ziehen nicht zu sehen (an: '')
  // und geht erst, wenn man loslässt.
  function schritteFuer(q,l){
    const x=grund(),ops=l.map(w=>['~',w.i,R.wandDing(x,{a:w.a,b:w.b})]);
    for(const w of l){const alt=q.waende.find(y=>y.i===w.i),neuW={...alt,...w};for(const f of G.mitWand(alt,neuW,q.oeff.filter(y=>y.an===w.i)))ops.push(['~',f.i,f.weg?{an:''}:R.oeffDing(x,neuW,f.m,f.w)])}
    return ops;
  }
  // Beim Ziehen zeigt das Blatt den neuen Stand; ein Schritt wird er mit dem Loslassen.
  function zeige(q,ops){q.ops=ops;o.still(ops)}
  function sichere(q){
    o.still([]);const l=[],weg=[];for(const [,i,w] of q.ops||[]){const g=ding(i);if(!g)continue;if(w.an===''){l.push(['-',i]);weg.push(g.art)}else if(Object.keys(w).some(f=>JSON.stringify(w[f])!==JSON.stringify(g[f])))l.push(['~',i,w])}
    if(l.length)o.tu(l);if(!weg.length)return;const n=weg.length,nur=a=>weg.every(q=>q===a);
    o.melde((nur('fenster')?n===1?'Ein Fenster hat':n+' Fenster haben':nur('tuer')?n===1?'Eine Tür hat':n+' Türen haben':n+' Öffnungen haben')+' in der Wand keinen Platz mehr.',{rueck:true});
  }
  function setzVorschau(q){
    const g=zug,tuer=o.modus()==='tuer',m1=laengs(g.w,q),weit=Math.abs(m1-g.m0),frei=weit>.4,breit=frei?Math.round(weit/.05)*.05:std().w,x=oeffnungen().filter(y=>y.an===g.w.i),l=G.sitz(g.w,frei?(m1+g.m0)/2:g.m0,breit,x,.05,G.hausecke(waende(),g.w));
    // Die Tür schlägt auf die Seite auf, zu der der Stift zeigt; von wo man zieht, da sitzt das Band.
    vorschau=l===null?null:{w:g.w,m:l,breit,au:seiteVon(g.w,Math.abs(G.fuss(q,g.w.a,g.w.b).n)>g.w.s/2?q:g.q0),sp:tuer&&frei&&m1<g.m0?1:0};
  }
  // Ein geschlossener Zug ist ihr Umriss, auch klein wie ein Balkon; zwei Seiten oder die Diagonale genügen für ein Rechteck. Läuft ein Rand
  // dicht an einer Wand entlang, liegt er an ihr an.
  function deckeAus(l,z,fein){
    const n=netzMitWaenden(),nah=Math.max(.12,Math.min(.9,nahe(z,grob?20:14))),q=G.ausZug(l,[],{richtungen:n.richtungen,raster:raster(z),nah,fein}),d=q?.zu?null:R.gemeint(l,n);let p=q?.zu?q.waende.map(w=>w.a):d&&G.vereint(d.teile.map(t=>({...t,w:d.w})));if(!p)return null;if(G.flaeche(p)<0)p=[...p].reverse();if(fein)return p;
    p.forEach((_,i)=>{const a=p[i],b=p[(i+1)%p.length],u=G.richt(a,b),nn=G.links(u),mitte=[(a[0]+b[0])/2,(a[1]+b[1])/2];let best=null;for(const w of waende()){const v=G.richt(w.a,w.b);if(Math.abs(v[0]*u[1]-v[1]*u[0])>.02)continue;const f=G.fuss(mitte,w.a,w.b);if(f.t<=0||f.t>=1)continue;for(const h of [w.s/2,-w.s/2]){const r=G.plus(w.a,G.links(v),h),t=(r[0]-mitte[0])*nn[0]+(r[1]-mitte[1])*nn[1];if(Math.abs(t)<nah&&(!best||Math.abs(t)<Math.abs(best)))best=t}}if(best){const q1=randSchieben(p,i,best);if(q1)p=q1}});return p;
  }
  const netzMitWaenden=()=>{const n=o.netz(),l=waende().map(w=>Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0]));return l.length?{...n,richtungen:[...l,...n.richtungen]}:n};
  function ziehe(pp,{z,schirm,fein}){
    const g=zug,p=pp.at(-1),q=plan(p);if(!g)return;
    if(g.art==='strich'){
      for(const a of pp)if(K.abstand(a,g.l.at(-1))>1.1/z)g.l.push(a);
      if(o.modus()==='decke'){const u=deckeAus(g.l.map(plan),z,fein);vorschau=u?{decke:u}:null;o.hinweis(u?B.flaecheText(Math.abs(G.flaeche(u))):'',schirm);return}
      vorschau=G.ausZug(g.l.map(plan),waende(),{richtungen:o.netz().richtungen,raster:raster(z),nah:Math.max(.12,Math.min(.9,nahe(z,grob?20:14))),fein});
      const l=vorschau?.waende||[];if(!l.length)return o.hinweis('');if(vorschau.zu){const r=G.raeume(l.map((w,i)=>({...w,i:'v'+i,s:dickeVon(art())})));o.hinweis(r.raeume.length?B.flaecheText(r.raeume.reduce((a,x)=>a+x.flaeche,0)):'',schirm)}else o.hinweis(m(G.abst(l.at(-1).a,l.at(-1).b)),schirm);return}
    if(g.art==='setz'){setzVorschau(q);o.hinweis(vorschau?m(vorschau.breit):'kein Platz',schirm);return}
    if(g.art==='tipp')return;
    g.zieht=true;const r=fein?.01:raster(z);
    if(g.art==='quer'){const n=G.links(G.richt(g.w.a,g.w.b)),d=((q[0]-g.von[0])*n[0]+(q[1]-g.von[1])*n[1]);o.hinweis(m(Math.abs(quer(g,g.i,d,r))),schirm)}
    else if(g.art==='ecke'){
      // Die Ecke bleibt in der Richtung ihrer Wand, bis man sie deutlich herauszieht; an anderen Ecken greift sie.
      const u=G.richt(g.fest,g.p),t=(q[0]-g.fest[0])*u[0]+(q[1]-g.fest[1])*u[1],n=Math.abs((q[0]-g.fest[0])*-u[1]+(q[1]-g.fest[1])*u[0]);let zu=fein?q:n<nahe(z,26)?G.plus(g.fest,u,Math.round(t/r)*r):[Math.round(q[0]/r)*r,Math.round(q[1]/r)*r];
      if(!fein){let nah=nahe(z,14);for(const w of g.waende){for(const e of [w.a,w.b])if(G.abst(e,g.p)>.08&&G.abst(e,q)<nah){nah=G.abst(e,q);zu=e}}}zeige(g,schritteFuer(g,G.bewege(g.waende,{i:g.i,p:g.p,zu})));o.hinweis(m(G.abst(g.fest,zu)),schirm)}
    else if(g.art==='schieb')schieb(g,laengs(g.w,q)-g.von,fein,schirm);
    else if(g.art==='breite'){const t=laengs(g.w,q),fest=g.ende?g.x.m-g.x.w/2:g.x.m+g.x.w/2,r1=fein?.01:.05,breit=Math.max(.4,Math.round(Math.abs(t-fest)/r1)*r1),m1=fest+(g.ende?1:-1)*breit/2,frei=G.sitz(g.w,m1,breit,g.oeff.filter(y=>y.an===g.w.i&&y.i!==g.x.i),.005);if(frei!==null&&Math.abs(frei-m1)<.02){zeige(g,[['~',g.x.i,R.oeffDing(grund(),g.w,m1,breit)]]);o.hinweis(m(breit),schirm)}}
    else if(g.art==='rand'){const l=g.x.p,a=l[g.i],b=l[(g.i+1)%l.length],u=G.richt(a,b),n=G.links(u),d=Math.round(((q[0]-g.von[0])*n[0]+(q[1]-g.von[1])*n[1])/r)*r,neuP=randSchieben(l,g.i,d);if(neuP){zeige(g,[['~',g.x.i,R.deckeDing(grund(),neuP)]]);o.hinweis(m(Math.abs(d)),schirm)}}
  }
  function randSchieben(l,i,d){const n=l.length,a=l[i],b=l[(i+1)%n],u=G.richt(a,b),q=G.plus(a,G.links(u),d),v0=l[(i+n-1)%n],v1=l[(i+2)%n],A1=G.schnitt(q,u,v0,G.richt(v0,a)),B1=G.schnitt(q,u,b,G.richt(b,v1));if(!A1||!B1)return null;const o1=l.map(p=>[...p]);o1[i]=A1;o1[(i+1)%n]=B1;return Math.abs(G.flaeche(o1))>.5?o1:null}
  function quer(q,i,d,r){const n=Math.round(d/r)*r;zeige(q,schritteFuer(q,G.bewege(q.waende,{i,quer:n})));return n}
  function schieb(g,um,fein,schirm=null){const m1=G.sitz(g.w,g.x.m+um,g.x.w,g.oeff.filter(y=>y.an===g.w.i&&y.i!==g.x.i),fein?.01:.05,G.hausecke(g.waende,g.w));if(m1===null)return;zeige(g,[['~',g.x.i,R.oeffDing(grund(),g.w,m1,g.x.w)]]);if(schirm)o.hinweis(m(m1-g.x.w/2)+' · '+m(G.abst(g.w.a,g.w.b)-m1-g.x.w/2),schirm)}
  function ende(p,{weg}){
    const g=zug,q=vorschau;zug=null;vorschau=null;o.hinweis('');if(!g)return;const x=grund();
    if(g.art==='strich'){
      const mo=o.modus();if(weg<7){if(g.t)return o.waehle(g.t.i);if(o.wahl())return o.waehle('');if(g.nurZu)return;if(mo==='decke')return deckeBei(p);raumBei(p);return}
      if(mo==='decke'){if(!q?.decke){if(weg>40)o.melde('Daraus wird noch keine Decke. Zeichnen Sie ihren Umriss oder die Diagonale, oder tippen Sie ins Haus.');return}setzeDecke(q.decke);return}
      if(!q){if(weg>40)o.melde('Daraus wird noch keine Wand. Ziehen Sie sie so lang, wie sie werden soll.');return}
      const a=art(),st=dickeVon(a);o.tu(q.waende.map(w=>['+',{i:K.kennung(),a:'e',e:'wand',b:o.blatt(),...R.wandDing(x,{...w,s:st}),...mitTyp(a)}]));o.waehle('');return;
    }
    if(g.art==='setz'){if(!q)return o.melde('Hier ist kein Platz für diese Öffnung.');const tuer=o.modus()==='tuer',n=passtDrunter(std()),i=K.kennung();o.tu([['+',{i,a:'e',e:'oeffnung',art:tuer?'tuer':'fenster',an:q.w.i,b:o.blatt(),...R.oeffDing(x,q.w,q.m,q.breit),bh:n.bh,hh:n.hh,...(tuer?{au:q.au,...(q.sp?{sp:1}:{})}:{})}]]);o.waehle(i);return}
    if(g.art==='tipp'){if(g.t)return o.waehle(g.t.i);o.waehle('');if(g.leer&&weg<12&&!g.nurZu)o.melde(waende().length?'Tippen Sie auf die Wand, in die es kommt.':'Zuerst braucht es eine Wand.');return}
    if(g.zieht)sichere(g);
  }
  function abbruch(){zug=null;vorschau=null;o.hinweis('');o.still([])}
  function setzeDecke(p){const i=K.kennung();o.tu([['+',{i,a:'e',e:'decke',b:o.blatt(),...R.deckeDing(grund(),p,dickeVon('decke')),...mitTyp('decke')}]]);o.waehle(i)}
  function deckeBei(p){const q=plan(p),e=B.gerechnet(o.d(),o.blatt()),u=e.raeume.aussen.find(x=>G.innen(q,x.p));if(!u)return o.melde('Zeichnen Sie den Umriss der Decke, oder tippen Sie in ein Haus, dessen Wände sich schließen.');setzeDecke([...u.p].reverse())}

  /* Dieselben Griffe im Modell: schieben [dx,dy] in Metern, die Wand quer, die Öffnung entlang ihrer Wand */
  function imRaum(was,id,w){
    if(was==='fertig'){const q=vomRaum;vomRaum=null;if(q)sichere(q);return}const x=ding(id);if(!x||was!=='schieben')return;
    if(!vomRaum||vomRaum.id!==id){if(vomRaum)imRaum('fertig');if(o.wahl()!==id)o.waehle(id);const l=waende();vomRaum={id,...stand(),u:0,v:0,...(x.e==='wand'?{w:l.find(y=>y.i===id)}:x.e==='oeffnung'?{x:oeffnungen(l).find(y=>y.i===id)}:{})};if(vomRaum.x)vomRaum.w=l.find(y=>y.i===vomRaum.x.an)}
    const q=vomRaum;q.u+=w[0];q.v+=w[1];if(!q.w)return;const u=G.richt(q.w.a,q.w.b),n=G.links(u);if(q.x)schieb(q,q.u*u[0]+q.v*u[1],false);else quer(q,id,q.u*n[0]+q.v*n[1],.125);o.nass();
  }

  // ---------- Was entsteht und was gewählt ist ----------
  function male(ctx,a){
    const z=a.z,x=grund();if(!x)return;const c=M.farbe('blau'),vieleck=l=>{ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath()},flaeche=(l,f,d=1.4)=>{vieleck(l);ctx.fillStyle=c;ctx.globalAlpha=f;ctx.fill();ctx.globalAlpha=1;ctx.lineWidth=d/z;ctx.lineJoin='miter';ctx.strokeStyle=c;ctx.stroke()};
    const mass=(w,n,off)=>{if(n*k()*z<54)return;const u=G.richt(w.a,w.b),t=blattP(G.plus(G.plus(w.a,u,G.abst(w.a,w.b)/2),G.links(u),-w.s/2-off/z/k())),p=blattP(w.a),q=blattP(w.b);o.schrift(ctx,m(n),t,Math.atan2(q[1]-p[1],q[0]-p[0]),z,c)};
    if(zug?.art==='strich'){const l=zug.l;if(l.length>1){ctx.beginPath();l.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.lineWidth=1.5/z;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=M.farbe('tinte');ctx.globalAlpha=.5;ctx.stroke();ctx.globalAlpha=1}
      if(vorschau?.decke)flaeche(vorschau.decke.map(blattP),.12);else if(vorschau){const w=vorschau.waende.map((q,i)=>({...q,i:'v'+i,s:dickeVon(art())}));for(const u of G.umrisse(w))flaeche(u.p.map(blattP),.16);for(const q of w)mass(q,G.abst(q.a,q.b),14)}return}
    const zeichneOeff=(w,m1,breit)=>{const u=G.richt(w.a,w.b),n=G.links(u),e=(t,q)=>blattP(G.plus(G.plus(w.a,u,t),n,q));vieleck([e(m1-breit/2,-w.s/2),e(m1+breit/2,-w.s/2),e(m1+breit/2,w.s/2),e(m1-breit/2,w.s/2)]);ctx.lineWidth=2/z;ctx.strokeStyle=c;ctx.stroke();
      const l=G.abst(w.a,w.b),p=blattP(w.a),q=blattP(w.b),dreh=Math.atan2(q[1]-p[1],q[0]-p[0]),ab=-w.s/2-15/z/k();for(const [t0,t1] of [[0,m1-breit/2],[m1-breit/2,m1+breit/2],[m1+breit/2,l]])if((t1-t0)*k()*z>44)o.schrift(ctx,m(t1-t0),blattP(G.plus(G.plus(w.a,u,(t0+t1)/2),n,ab)),dreh,z,c)};
    if(zug?.art==='setz'){if(vorschau)zeichneOeff(vorschau.w,vorschau.m,vorschau.breit);return}
    const g=ding(o.wahl());if(!g||g.e==='haus')return;const l=waende(),knopf=(p,r=5)=>{ctx.beginPath();ctx.arc(p[0],p[1],r/z,0,7);ctx.fillStyle=M.farbe('weiss');ctx.fill();ctx.lineWidth=1.8/z;ctx.strokeStyle=c;ctx.stroke()};
    if(g.e==='wand'){const w=l.find(q=>q.i===g.i);if(!w)return;const u=G.umrisse(l)[l.indexOf(w)];flaeche(u.p.map(blattP),.28,2);mass(w,(G.abst(u.l0,u.l1)+G.abst(u.r0,u.r1))/2,15);for(const e of griffeWand(w))knopf(blattP(e.p))}
    else if(g.e==='oeffnung'){const q=oeffnungen(l).find(y=>y.i===g.i),w=q&&l.find(y=>y.i===q.an);if(!w)return;zeichneOeff(w,q.m,q.w);for(const e of griffeOeff(q,w))knopf(blattP(e.p),4.5)}
    else if(g.e==='decke'){const q=decken().find(y=>y.i===g.i);if(!q)return;flaeche(q.p.map(blattP),.1,2);for(const e of griffeDecke(q))knopf(blattP(e.p),4.5)}
  }
  function zeiger(p,z){if(griff(p,z))return 'move';const t=treffer(p,z);if(t)return 'pointer';return (o.modus()==='fenster'||o.modus()==='tuer')&&wandBei(plan(p),waende(),nahe(z))?'copy':'crosshair'}
  // Die Ecken des Gewählten auf dem Blatt: Daneben steht die Leiste.
  const eckenVon=g=>{const q=K.ausmass(g);return [[q[0],q[1]],[q[2],q[1]],[q[2],q[3]],[q[0],q[3]]]};

  // ---------- Die Leiste am Bauteil ----------
  const wenden='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M8 5 4.500 9M8 5l3.500 4M16 19V5M16 19l-3.500-4M16 19l3.500-4"/></svg>'.replace(/\.500/g,'.5'),anschlag='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5a15 15 0 0 1 15 15"/><path d="M3 20h18"/></svg>';
  const knopfTyp=(was,n,w,offen=false)=>'<button type="button" class="sz-typ" data-bau="'+was+'" aria-expanded="'+offen+'"><b>'+esc(n)+'</b><span>'+esc(w)+'</span></button>';
  function leiste(g,knopf){
    if(g.e==='wand'||g.e==='decke'){const t=A.finde(g.typ,o.typen()),d=g.e==='decke'&&decken().find(y=>y.i===g.i);return '<div>'+knopfTyp('typ',t?A.titel(t):'Eigene Dicke',zenti(g.s/k())+(d?' · '+B.flaecheText(Math.abs(G.flaeche(d.p))):''))+'</div><div>'+(g.e==='wand'?knopf('laenge','Länge eintippen',o.I.mass):'')+knopf('weg','Löschen',o.I.weg)+'</div>'}
    return '<div>'+knopfTyp('masse',g.art==='tuer'?'Tür':'Fenster',de(g.w/k())+' × '+de(g.hh))+'</div><div>'+(g.art==='tuer'?knopf('spiegeln','Anschlag wechseln',anschlag)+knopf('wenden','Aufschlag auf die andere Seite',wenden):'')+knopf('weg','Löschen',o.I.weg)+'</div>';
  }
  const feld=(n,f,w,e)=>'<label class="sz-genau"><span>'+n+'</span><input class="pb-input" inputmode="decimal" data-f="'+f+'" value="'+esc(w)+'" autocomplete="off"><i>'+e+'</i></label>';
  const loesche=g=>o.tu([g.i,...(g.e==='wand'?K.reihe(o.d(),o.blatt()).filter(x=>x.an===g.i).map(x=>x.i):[])].map(i=>['-',i]));
  function klick(was,g,b){
    if(was==='weg'){loesche(g);o.waehle('');o.melde('Gelöscht.',{rueck:true});return}
    if(was==='spiegeln')return o.tu([['~',g.i,{sp:g.sp?null:1}]]);if(was==='wenden')return o.tu([['~',g.i,{au:g.au<0?1:-1}]]);
    if(was==='typ')return typenWahl(b,g);
    if(was==='laenge'){const w=waende().find(x=>x.i===g.i),q=o.auf(b,'<div class="sz-kopf"><strong>Länge der Achse</strong></div>'+feld('Länge','l',de(G.abst(w.a,w.b)),'m'),{klasse:'sz-genauwahl'});if(!q)return;const i=q.querySelector('input');i.focus();i.select();
      q.onchange=e=>{const n=zahl(e.target.value);if(!(n>=.2&&n<=100))return o.melde('Bitte eine Länge zwischen 0,20 und 100 Metern.');const st=stand();o.zu();sichere({ops:schritteFuer(st,G.bewege(st.waende,{i:g.i,laenge:n}))})};return}
    if(was==='masse')oeffnungWahl(b,g);
  }
  // Maße einer Öffnung: am gewählten Teil oder für die nächste; Vorschläge als kleine Ansichten
  const ansicht=q=>'<svg viewBox="0 0 34 32" aria-hidden="true"><path class="boden" d="M1 30.5h32"/><rect x="'+(17-q.w*5.6).toFixed(1)+'" y="'+(30-(q.bh+q.hh)*11).toFixed(1)+'" width="'+(q.w*11.2).toFixed(1)+'" height="'+(q.hh*11).toFixed(1)+'"/></svg>';
  function oeffnungWahl(anker,g=null){
    const tuer=g?g.art==='tuer':o.modus()==='tuer',jetzt=()=>{const x=g&&ding(g.i);return x?{w:x.w/k(),bh:x.bh||0,hh:x.hh}:tuer?v.tuer:v.fenster},b=o.auf(anker,'',{klasse:'sz-genauwahl'});if(!b)return;
    const zeig=()=>{const n=jetzt(),gleich=q=>Math.abs(q.w-n.w)<.006&&Math.abs(q.bh-n.bh)<.006&&Math.abs(q.hh-n.hh)<.006;b.innerHTML='<div class="sz-kopf"><strong>'+(tuer?'Tür':'Fenster')+'</strong></div><div class="sz-ansichten">'+(tuer?TUEREN:FENSTER).map(([t,q],i)=>'<button type="button" data-vor="'+i+'" aria-pressed="'+gleich(q)+'">'+ansicht(q)+'<span>'+t+'</span></button>').join('')+'</div>'+feld('Breite','w',de(n.w),'m')+feld('Höhe','hh',de(n.hh),'m')+(tuer?'':feld('Brüstung','bh',de(n.bh),'m'))+(g&&o.produkt?'<button type="button" class="sz-zeile" data-produkt>'+o.I.plus+'<span>'+esc(ding(g.i)?.pn||'Produkt wählen')+'</span></button>':'')};zeig();o.platziere(b,anker);
    const setz=neu1=>{const will={...jetzt(),...neu1},n=passtDrunter(will);if(n.hh<will.hh-.0005||n.bh<will.bh-.0005)o.melde('Bis zur Decke sind es '+m(unterDecke())+(n.hh<will.hh-.0005?': '+(tuer?'Die Tür':'Das Fenster')+' ist jetzt '+m(n.hh)+' hoch.':'.'));if(g){const x=ding(g.i);if(!x)return;const l=waende(),y=oeffnungen(l).find(q=>q.i===x.i),w=l.find(q=>q.i===y.an),m1=G.sitz(w,y.m,n.w,oeffnungen(l).filter(q=>q.an===w.i&&q.i!==y.i),.005);if(m1===null)return o.melde('So breit passt sie nicht in diese Wand.');o.tu([['~',x.i,{...R.oeffDing(grund(),w,m1,n.w),bh:n.bh,hh:n.hh}]])}const r=Object.fromEntries(Object.entries(n).map(([f,q])=>[f,Math.round(q*1000)/1000]));if(tuer)v.tuer=r;else v.fenster=r;o.sichere();o.zeigen();zeig()};
    b.onclick=async e=>{const q=e.target.closest('[data-vor]');if(q)return setz((tuer?TUEREN:FENSTER)[+q.dataset.vor][1]);if(!e.target.closest('[data-produkt]'))return;const x=ding(g.i);o.zu();const w=await o.produkt({titel:tuer?'Tür':'Fenster',ab:'fenster_tueren',wahl:x?.pr});if(w&&ding(g.i))o.tu([['~',g.i,w.ohne?{pr:null,pn:null}:{pr:w.id,pn:w.n}]])};b.onchange=e=>{const f=e.target.dataset.f,n=zahl(e.target.value);if(!f)return;if(!(n>=(f==='bh'?0:.3)&&n<=12)){zeig();return o.melde('Dieses Maß geht hier nicht.')}setz({[f]:n})};
  }

  // ---------- Aufbauten ----------
  /* Aus welchem Aufbau das Teil ist: zuerst die des Projekts, dann die Vorlagen. Der Stift daneben öffnet einen Aufbau des Projekts oder macht aus
     einer Vorlage einen eigenen (o.aufbau, nur in Skizzen eines Projekts). */
  function typenWahl(anker,g=null,a0=null){
    const b=o.auf(anker,'',{klasse:'sz-typenwahl'});if(!b)return;const jetzt=()=>g?ding(g.i):null,arten=(g?g.e==='decke':(a0||art())==='decke')?['decke']:a0?[a0]:['aussenwand','innenwand'],gilt=a=>g?jetzt()?.typ||'':v.dick[a]>0?'':typVon(a).id;
    const zeig=()=>{
      const x=jetzt(),frei=x?(x.typ?'':de(x.s/k()*100,1).replace(/,0$/,'')):v.dick[arten[0]]>0?de(v.dick[arten[0]]*100,1).replace(/,0$/,''):'',alle=arten.flatMap(a=>A.alle(a,o.typen())),weit=Math.max(...alle.map(t=>A.dicke(t)*1000))*1.02;
      const reihe=(a,t)=>'<div class="sz-typzeile"><button type="button" data-t="'+esc(t.id)+'" aria-pressed="'+(gilt(a)===t.id)+'">'+A.schnitt(t,a==='decke'?{weit,lang:52,breit:92}:{weit})+'<span><b>'+esc(A.titel(t))+'</b><small>'+A.cm(t)+'</small></span></button>'+(o.aufbau?'<button type="button" class="sz-stiftchen" data-stift-t="'+esc(t.id)+'" aria-label="'+esc(t.eigen?A.titel(t)+' bearbeiten':t.name+': daraus einen eigenen Aufbau machen')+'" title="'+(t.eigen?'Bearbeiten':'Anpassen')+'">'+o.I.stift+'</button>':'')+'</div>';
      b.innerHTML=arten.map(a=>{const l=A.alle(a,o.typen()),eigene=l.filter(t=>t.eigen),vor=l.filter(t=>!t.eigen);return '<h3>'+A.ARTEN[a].mehr+(eigene.length?' dieses Projekts':'')+'</h3>'+eigene.map(t=>reihe(a,t)).join('')+(eigene.length?'<h3>Vorlagen</h3>':'')+vor.map(t=>reihe(a,t)).join('')+(o.aufbau?'<button type="button" class="sz-zeile" data-neuer="'+a+'">'+o.I.plus+'<span>Eigener Aufbau</span></button>':'')}).join('')+'<label class="sz-genau"><span>Eigene Dicke</span><input class="pb-input" inputmode="decimal" data-frei value="'+esc(frei)+'" placeholder="z. B. 30" autocomplete="off"><i>cm</i></label><p class="sz-hilfe">Annahmen für die Skizze. Die Aufbauten bemisst die Bauphysik.</p>'};zeig();o.platziere(b,anker);
    const setz=(id,a,st)=>{if(!g){if(id)v.typ[a]=id;v.dick[a]=id?0:st;if(a!=='decke')v.wandart=a;o.sichere()}else if(jetzt())o.tu([['~',g.i,{typ:id||null,s:K.rund(st*k(),3)}]]);o.zeigen()};
    b.onclick=async e=>{
      const st=e.target.closest('[data-stift-t]'),nn=e.target.closest('[data-neuer]');if(st||nn){const von=st?A.finde(st.dataset.stiftT,o.typen()):null;o.zu();const t=await o.aufbau({von,art:nn?.dataset.neuer});if(t&&!t.archiviert&&(!von||!von.eigen))setz(t.id,t.art,A.dicke(t));else o.zeigen();return}
      const q=e.target.closest('[data-t]');if(q){const t=A.finde(q.dataset.t,o.typen());setz(t.id,t.art,A.dicke(t));o.zu()}};
    b.onchange=e=>{if(!('frei' in e.target.dataset))return;const n=zahl(e.target.value);if(!(n>=3&&n<=150)){zeig();return o.melde('Bitte eine Dicke zwischen 3 und 150 cm.')}setz('',arten.length>1?v.wandart:arten[0],n/100);zeig()};
  }

  // ---------- Räume: Name, Boden und Wand ----------
  function raumBei(p){
    const x=grund(),e=B.gerechnet(o.d(),o.blatt()),q=plan(p),r=e.raeume.raeume.find(y=>G.imRaum(q,y));if(!r)return;const da=()=>K.reihe(o.d(),o.blatt()).find(y=>y.a==='e'&&y.e==='raum'&&G.imRaum(R.zuPlan(x,[y.x,y.y]),r)),b=o.blaseBei(p,'sz-raumname');if(!b)return;
    const belag=(k,n)=>{const w=da()?.[k];return '<button type="button" class="sz-zeile" data-belag="'+k+'"><i class="sz-probe"'+(w?.f?' style="--tinte:'+esc(w.f)+'"':'')+'></i><span>'+esc(w?w.n:n+' wählen')+(w?'<small>'+n+'</small>':'')+'</span></button>'};
    b.innerHTML='<div class="sz-kopf"><strong>Raum</strong><span>'+B.flaecheText(r.flaeche)+'</span></div><input class="pb-input" data-name placeholder="Name des Raums" aria-label="Name des Raums" maxlength="40" autocomplete="off" value="'+esc(da()?.t||'')+'"><div class="sz-namen">'+RAUMNAMEN.map(n=>'<button type="button" data-n="'+n+'">'+n+'</button>').join('')+'</div>'+(o.produkt?'<hr>'+belag('bb','Bodenbelag')+belag('wb','Wandbelag'):'');b.neuOrt?.();
    // Der Raum trägt nur, was man ihm gibt; Fläche und Form kommen aus den Wänden. Trägt er nichts mehr, verschwindet er.
    const gib=w=>{const y=da(),n={t:y?.t||'',bb:y?.bb||null,wb:y?.wb||null,...w};if(!n.t&&!n.bb&&!n.wb){if(y)o.tu([['-',y.i]]);return}if(y)return o.tu([['~',y.i,w]]);const ort=R.zuPapier(x,r.mitte);o.tu([['+',{i:K.kennung(),a:'e',e:'raum',b:o.blatt(),x:K.rund(ort[0],2),y:K.rund(ort[1],2),w:0,v:0,t:n.t,...(n.bb?{bb:n.bb}:{}),...(n.wb?{wb:n.wb}:{})}]])};
    // Der Name wird gesichert, wie auch immer die Blase zugeht: Eingabetaste, ein Vorschlag, ein Belag oder ein Tippen daneben.
    let name=da()?.t||'';b.schliesst=()=>{const t=name.trim();if(t!==(da()?.t||''))gib({t})};b.oninput=e=>{if(e.target.matches('[data-name]'))name=e.target.value};b.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('[data-name]')){e.preventDefault();o.zu()}};
    b.onclick=async e=>{const n=e.target.closest('[data-n]'),k=e.target.closest('[data-belag]')?.dataset.belag;if(n){name=n.dataset.n;return o.zu()}if(!k)return;o.zu();const w=await o.produkt({titel:(k==='bb'?'Bodenbelag':'Wandbelag')+(name.trim()?' · '+name.trim():''),ab:k==='bb'?'bodenbelag':'wandbelag',wahl:da()?.[k]?.id});if(w)gib({[k]:w.ohne?null:{id:w.id,n:w.n,...(w.f?{f:w.f}:{})}})};
  }

  // ---------- Geschosse: Jedes liegt auf seinem Blatt ----------
  const blattJetzt=()=>K.blattVon(o.d(),o.blatt()),geschoss=()=>R.geschossVon(blattJetzt());
  // Die Außenwände dieses Geschosses als neue Dinge für ein anderes Blatt
  function aussenwaende(){const e=B.gerechnet(o.d(),o.blatt()),x=grund();return e.waende.filter(w=>G.freieSeite(w,e.raeume.aussen)).map(w=>({a:'e',e:'wand',...R.wandDing(x,w),...(w.typ?{typ:w.typ}:{})}))}
  function geschossWahl(anker){
    const b=o.auf(anker,'',{klasse:'sz-genauwahl'});if(!b)return;let mit=true;
    const zeig=()=>{const n=geschoss(),da=new Set([...R.mitWaenden(o.d()).map(R.geschossVon),n]),alle=[...da].sort((p,q)=>q-p),oben=Math.max(...da)+1,unten=Math.min(...da)-1,hoch=blattJetzt()?.gh>0?blattJetzt().gh:R.GH,kann=waende().length>2;
      b.innerHTML='<div class="sz-kopf"><strong>Geschoss</strong></div><div class="sz-geschosse"><button type="button" class="neu" data-neu="'+oben+'">'+o.I.plus+'<span>'+R.geschossName(oben)+'</span></button>'+alle.map(q=>'<button type="button" data-ge="'+q+'" aria-pressed="'+(q===n)+'"><span>'+R.geschossName(q)+'</span></button>').join('')+'<button type="button" class="neu" data-neu="'+unten+'">'+o.I.plus+'<span>'+R.geschossName(unten)+'</span></button></div>'+(kann?'<label class="sz-haken"><input type="checkbox" data-mit '+(mit?'checked':'')+'><span>Außenwände ins neue Geschoss mitnehmen</span></label>':'')+feld('Geschosshöhe','gh',de(hoch),'m')+'<p class="sz-hilfe">Die Höhe zählt von Boden zu Boden. Jedes Geschoss liegt auf seinem eigenen Transparentpapier.</p>'};zeig();o.platziere(b,anker);
    b.onclick=e=>{const q=e.target.closest('button');if(!q)return;if(q.dataset.neu){const n=+q.dataset.neu;o.zu();o.geschossBlatt(n,mit&&waende().length>2?aussenwaende():[]);return}if(q.dataset.ge){const n=+q.dataset.ge;o.zu();if(n!==geschoss())o.geschossBlatt(n)}};
    b.onchange=e=>{if('mit' in e.target.dataset){mit=e.target.checked;return}if(e.target.dataset.f==='gh'){const n=zahl(e.target.value);if(!(n>=2&&n<=12)){zeig();return o.melde('Bitte eine Höhe zwischen 2 und 12 Metern.')}const gh=Math.round(n*100)/100;o.tu([['b',{id:o.blatt(),gh}],...R.treppenNach(o.d(),o.blatt(),gh)])}};
  }
  /* Vom Baukörper zum Grundriss: teile (Rechtecke in Metern) → seine Außenwände, innen am Umriss, auf einem eigenen Blatt */
  function beginnen(teile){const p=teile.length===1&&teile[0].um?R.umrissVon(teile[0]):G.vereint(teile);if(!p)return false;const st=dickeVon('aussenwand'),x=grund();o.geschossBlatt(0,G.ausUmriss(p,st).map(w=>({a:'e',e:'wand',...R.wandDing(x,{...w,s:st}),...mitTyp('aussenwand')})),{neu:true});v.wandart='innenwand';o.sichere();return true}

  const geschossKnopf=()=>'<button type="button" class="sz-ge" data-opt="geschoss" aria-label="Geschoss: '+R.geschossName(geschoss())+'" aria-expanded="false">'+R.geschossName(geschoss())+'</button>';
  // Was die Werkzeugleiste zum Gewählten zeigt: womit das nächste Teil gezeichnet wird
  function optionen(){
    const mo=o.modus(),ge=geschossKnopf(),eins=(was,n,w,an=null)=>'<button type="button" class="sz-typ" data-opt="'+was+'" aria-expanded="false"'+(an===null?'':' aria-pressed="'+an+'"')+'><b>'+esc(n)+'</b><span>'+esc(w)+'</span></button>';
    const womit=a=>[v.dick[a]>0?'':typVon(a).kuerzel,zenti(dickeVon(a))].filter(Boolean).join(' · ');
    if(mo==='wand')return eins('aussenwand','Außenwand',womit('aussenwand'),v.wandart==='aussenwand')+eins('innenwand','Innenwand',womit('innenwand'),v.wandart==='innenwand')+ge;
    if(mo==='decke')return eins('decke',v.dick.decke>0?'Eigene Dicke':A.titel(typVon('decke')),womit('decke'))+ge;const n=std();return eins('masse',mo==='tuer'?'Tür':n.bh<.05?'Bodentief':'Fenster',de(n.w)+' × '+de(n.hh))+ge;
  }
  function option(was,b){if(was==='geschoss')return geschossWahl(b);if(was==='masse')return oeffnungWahl(b);if(was==='decke')return typenWahl(b,null,'decke');if(v.wandart!==was){v.wandart=was;o.sichere();o.zeigen();return}typenWahl(b,null,was)}
  return {umriss:deckeAus,geschossKnopf,beginne,ziehe,ende,abbruch,male,zeiger,griff,treffer,eckenVon,leiste,klick,loesche,imRaum,optionen,option,beginnen,raumBei,aussenwaende,womit:()=>{const a={aussen:'aussenwand',innen:'innenwand',decke:'decke'},je=f=>Object.fromEntries(Object.entries(a).map(([k1,x])=>[k1,f(x)]));return {dicke:je(dickeVon),typ:je(x=>v.dick[x]>0?'':typVon(x).id)}},get zieht(){return !!zug}};
}
window.TBA_SKIZZE_WAENDE=Object.freeze({neu,VORGABE,FENSTER,TUEREN,RAUMNAMEN});
})();
