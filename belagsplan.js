/* TBA Office · Belagsplan (29.12.2026, Claude, Auftrag Gari): der Grundriss eines Geschosses in den Farben der Bodenbeläge, als Zeichnung im Maßstab. Der Grundriss kommt aus
   dem Modell (modell-plan.js, office_modell_grundrisse), welcher Belag in welchem Raum liegt, sagen die Muster der Entscheidungsliste (modell-belaege.js).
     inhalt(geschosse, {name, strategie, muster, dabei, farbe}) → {geschoss, strategie, stand, mass, w, f, t, s, raeume:[{p, n, q, code, farbe, a}], legende:[{id, code, name,
                q, farbe}], ohne:[{n, q}], andere:[{n, q, code}], anders:[{code, plan, liste}]}
     massstaebe(mass, breite, hoehe) → die üblichen Maßstäbe, die in den Rahmen passen, der größte zuerst
     svg(inhalt, {breite, hoehe, massstab, flaechen, gedreht}) → Zeichnung für einen Rahmen in Millimetern Papier; gedreht: um 90°, wenn das Haus so besser auf das Blatt passt
   Rein, ohne DOM und Netz (Browser: window.TBA_BELAGSPLAN, Node: module.exports). */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./modell-belaege.js'):root.TBA_MODELL_BELAEGE);if(typeof module==='object'&&module.exports)module.exports=api;else root.TBA_BELAGSPLAN=api})(typeof globalThis!=='undefined'?globalThis:this,function(B){
'use strict';
const MASSSTAEBE=[20,25,50,75,100,125,150,200,250,300,400,500,750,1000,1500,2000,2500,5000],UEBLICH=new Set([20,50,100,200,250,500,1000,2000,2500,5000]),UNTEN=9;
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),de=(n,k=1)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),r1=x=>Math.round(x*10)/10,summe=l=>l.reduce((n,r)=>n+(r.q||0),0);

/* ---------- Was der Plan zeigt ---------- */
// Alle Räume des Hauses, wie modell-belaege.js sie braucht
const raeumeVon=geschosse=>geschosse.flatMap(g=>(g.daten?.r||[]).map(r=>({key:s(r.k)||g.name+'|'+s(r.nr)+'|'+s(r.n),nr:s(r.nr),name:s(r.n),geschoss:g.name,flaeche:Number(r.q)||0,aussen:!!r.a,kategorie:s(r.c),zonen:Array.isArray(r.z)?r.z.map(s):[],plan:r})));
/* geschosse: [{name, stand, daten}] des ganzen Hauses; muster: alle Beläge der Liste (B.belaege); dabei: Set der Zeilen, die in der Mappe stehen (null: alle); farbe(m) → #rrggbb */
function inhalt(geschosse,{name='',strategie='',muster=[],dabei=null,farbe=()=>''}={}){
  const g=(geschosse||[]).find(x=>x.name===name);if(!g)return null;const alle=raeumeVon(geschosse),wo=B.ordne(alle,muster,strategie),hier=alle.filter(r=>r.geschoss===name),mit=m=>!!m&&(!dabei||dabei.has(m.id)),d=g.daten,n=r=>r.name||r.nr;
  const legende=muster.filter(mit).map(m=>({id:m.id,code:m.code,name:m.name,farbe:farbe(m),q:r1(summe(hier.filter(r=>wo.get(r.key)?.m===m).map(r=>({q:r.flaeche}))))})).filter(x=>x.q>0);
  const b=B.bilanz(alle,muster,strategie).zeilen.filter(z=>z.anders&&mit(z.m)&&z.raeume.some(r=>r.geschoss===name));
  return {geschoss:name,strategie,stand:s(g.stand),mass:d.mass,w:d.w||[],f:d.f||[],t:d.t||[],s:d.s||[],raeume:hier.map(r=>{const m=wo.get(r.key)?.m;return {p:r.plan.p,n:n(r),q:r1(r.flaeche),...(mit(m)?{code:m.code,farbe:farbe(m)}:{}),...(r.aussen?{a:1}:{})}}),legende,
    ohne:hier.filter(r=>!r.aussen&&!wo.has(r.key)).map(r=>({n:n(r),q:r1(r.flaeche)})),andere:dabei?hier.filter(r=>wo.has(r.key)&&!mit(wo.get(r.key).m)).map(r=>({n:n(r),q:r1(r.flaeche),code:wo.get(r.key).m.code})):[],anders:b.map(z=>({code:z.m.code,plan:z.flaeche,liste:z.liste}))};
}

/* ---------- Maßstab ---------- */
const passt=(mass,breite,hoehe,m)=>mass[0]/m<=breite+.01&&mass[1]/m<=hoehe-UNTEN+.01;
function massstaebe(mass,breite,hoehe){const l=MASSSTAEBE.filter(m=>passt(mass,breite,hoehe,m)),erster=l.find(m=>UEBLICH.has(m));return erster?[erster,...l.filter(m=>m!==erster)]:l.length?l:[MASSSTAEBE[MASSSTAEBE.length-1]]}

/* ---------- Beschriftung ---------- */
const hell=f=>{const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s(f));if(!m)return true;const [r,g,b]=m.slice(1).map(x=>parseInt(x,16));return r*.299+g*.587+b*.114>140};
// Breite eines Textes in Millimetern, grob nach Arial: schmale Zeichen, Großbuchstaben, der Rest
const breit=(t,mm,fett)=>[...s(t)].reduce((n,c)=>n+(/[iljtfr.,:;·|!' ()]/.test(c)?.31:/[A-ZÄÖÜmwMW²]/.test(c)?.72:.56),0)*mm*(fett?1.07:1);
// Ein Name in zwei Zeilen, so geteilt, dass die längere möglichst kurz ist; null, wenn er nur ein Wort hat
function umbrochen(n){const w=s(n).split(/ +/);let best=null;for(let i=1;i<w.length;i++){const l=[w.slice(0,i).join(' '),w.slice(i).join(' ')],b=Math.max(...l.map(t=>breit(t,1,true)));if(!best||b<best.b)best={b,l}}return best?.l||null}
/* Wo eine Beschriftung von w × h im Raum am besten steht → {x, y, passt} in Millimetern des Modells. Geprüft wird ein Raster aus Punkten, jeder nach dem Platz links, rechts, oben und unten. */
function stelle(zuege,w,h){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;const K=[];for(const z of zuege)for(let i=0;i<z.length;i+=2){const j=(i+2)%z.length;x0=Math.min(x0,z[i]);x1=Math.max(x1,z[i]);y0=Math.min(y0,z[i+1]);y1=Math.max(y1,z[i+1]);K.push([z[i],z[i+1],z[j],z[j+1]])}
  let best={x:(x0+x1)/2,y:(y0+y1)/2,passt:0};const N=18;
  // Zuerst die Mitte; die meisten Räume brauchen nicht mehr.
  for(let nr=-1;nr<(N+1)*(N+1);nr++){
    const a=nr<0?N/2:Math.floor(nr/(N+1)),b=nr<0?N/2:nr%(N+1),x=x0+(x1-x0)*(a+.5)/(N+1),y=y0+(y1-y0)*(b+.5)/(N+1);let l=Infinity,r=Infinity,o=Infinity,u=Infinity,innen=false;
    for(const dy of [-h*.45,0,h*.45])for(const [ax,ay,bx,by] of K){if((ay>y+dy)===(by>y+dy))continue;const q=ax+(y+dy-ay)/(by-ay)*(bx-ax);if(!dy&&q>x)innen=!innen;if(q>x)r=Math.min(r,q-x);else l=Math.min(l,x-q)}
    if(!innen)continue;for(const [ax,ay,bx,by] of K){if((ax>x)===(bx>x))continue;const q=ay+(x-ax)/(bx-ax)*(by-ay);if(q>y)o=Math.min(o,q-y);else u=Math.min(u,y-q)}
    // Genug ist genug: Wo es überall reicht, gewinnt die Mitte.
    const p=Math.min(l,r)/(w/2),q=Math.min(o,u)/(h/2),wert=Math.min(p,q),mitte=1-Math.hypot((x-(x0+x1)/2)/(x1-x0||1),(y-(y0+y1)/2)/(y1-y0||1)),guete=wert>=1.15?10+mitte:wert;if(guete>(best.g??0))best={x,y,passt:wert,g:guete};if(nr<0&&wert>=1.15)break;
  }
  return best;
}

/* ---------- Zeichnung ---------- */
/* breite, hoehe: der Rahmen in Millimetern Papier. Linien und Schrift sind Millimeter Papier, das Haus steht im Maßstab. */
const GEZEICHNET=new WeakMap();
/* Um 90° nach links gedreht: Aus der rechten Seite wird oben. */
function drehe(p){const W=p.mass[1],l=z=>{const o=new Array(z.length);for(let i=0;i<z.length;i+=2){o[i]=W-z[i+1];o[i+1]=z[i]}return o};return {...p,mass:[p.mass[1],p.mass[0]],raeume:p.raeume.map(r=>({...r,p:r.p.map(l)})),w:p.w.map(w=>w.map(l)),f:p.f.map(l),t:p.t.map(l),s:l(p.s)}}
function svg(p,{breite=284,hoehe=252,massstab=0,flaechen=true,gedreht=false}={}){
  // Dieselbe Seite steht im Streifen, auf der Bühne und im Druck: einmal zeichnen genügt.
  const wie=[breite,hoehe,massstab,flaechen,gedreht].join('|'),da=GEZEICHNET.get(p)||new Map();if(da.has(wie))return da.get(wie);GEZEICHNET.set(p,da);const o=zeichne(gedreht?drehe(p):p,{breite,hoehe,massstab,flaechen});da.set(wie,o);return o;
}
function zeichne(p,{breite,hoehe,massstab,flaechen}){
  const m=massstab&&passt(p.mass,breite,hoehe,massstab)?massstab:massstaebe(p.mass,breite,hoehe)[0],k=1/m,W=p.mass[0]*k,H=p.mass[1]*k,tx=Math.max(0,(breite-W)/2),ty=Math.max(0,(hoehe-UNTEN-H)/2)+H,z=x=>Math.round(x*100)/100,X=x=>z(tx+x*k),Y=y=>z(ty-y*k);
  const zug=l=>{let d='';for(let i=0;i<l.length;i+=2)d+=(i?'L':'M')+X(l[i])+' '+Y(l[i+1]);return d+'Z'},weg=l=>l.map(zug).join(''),linie=(x,y,a,b)=>'M'+X(x)+' '+Y(y)+'L'+X(a)+' '+Y(b);
  const boden=p.raeume.map(r=>'<path class="bp-raum'+(r.a?' bp-aussen':'')+'"'+(r.farbe?' style="fill:'+esc(r.farbe)+'"':'')+' d="'+weg(r.p)+'"/>').join('');
  let stufen='';for(let i=0;i<p.s.length;i+=4)stufen+=linie(p.s[i],p.s[i+1],p.s[i+2],p.s[i+3]);
  const glas=p.f.map(q=>zug(q)+linie((q[0]+q[6])/2,(q[1]+q[7])/2,(q[2]+q[4])/2,(q[3]+q[5])/2)).join('');
  const texte=p.raeume.map(r=>{
    // Zuerst der Name mit allem in zwei Zeilen, dann der Name umbrochen, dann ohne Fläche, zuletzt nur Code oder Fläche
    const f=flaechen&&r.q?de(r.q)+' m²':'',zwei=[r.code,f].filter(Boolean).join(' · '),g=2.65,U=umbrochen(r.n),arten=[[[r.n],zwei],...(U?[[U,zwei]]:[]),...(r.code&&f?[[[r.n],r.code],...(U?[[U,r.code]]:[])]:[]),[[],r.code||f]];
    for(const [a,b] of arten){
      const l=[...a.map(t=>[t,true]),...(b?[[b,false]]:[])].filter(([t])=>t);if(!l.length)continue;const w=Math.max(...l.map(([t,fett])=>breit(t,g,fett)))+1,h=l.length*3.3+.6,o=stelle(r.p,w*m,h*m);if(o.passt<1)continue;const x=X(o.x),y=z(Y(o.y)+.95-(l.length-1)*1.7);
      return '<text class="bp-text'+(r.farbe&&!hell(r.farbe)?' bp-hell':'')+'" x="'+x+'" y="'+y+'">'+l.map(([t,fett],i)=>'<tspan'+(fett?' class="bp-name"':'')+' x="'+x+'"'+(i?' dy="3.4"':'')+'>'+esc(t)+'</tspan>').join('')+'</text>';
    }return '';
  }).join('');
  // Die Maßstabsleiste: so lang, dass sie 20 bis 50 mm auf dem Papier misst
  const schritt=[1,2,5,10,20,50,100].find(x=>x*1000*k>=20)||100,L=z(schritt*1000*k),y=z(hoehe-3),x=z(tx);
  const leiste='<path class="bp-leiste" d="M'+x+' '+z(y-1.4)+'V'+y+'H'+z(x+L)+'V'+z(y-1.4)+'M'+z(x+L/2)+' '+z(y-.9)+'V'+y+'"/><text class="bp-klein" x="'+z(x+L+1.6)+'" y="'+z(y+.1)+'">'+schritt+' m</text>';
  return {massstab:m,svg:'<svg class="bp" viewBox="0 0 '+breite+' '+hoehe+'" role="img" aria-label="'+esc('Grundriss '+p.geschoss+' mit den Bodenbelägen')+'">'+boden+(stufen?'<path class="bp-linie" d="'+stufen+'"/>':'')+'<path class="bp-wand" fill-rule="evenodd" d="'+p.w.map(weg).join('')+'"/>'+(glas?'<path class="bp-glas" d="'+glas+'"/>':'')+(p.t.length?'<path class="bp-tuer" d="'+p.t.map(zug).join('')+'"/>':'')+texte+leiste+'</svg>'};
}
return Object.freeze({inhalt,massstaebe,svg,stelle,raeumeVon});
});
