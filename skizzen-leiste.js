/* TBA Office · Skizzenbuch, die Leiste (23.12.2026, Claude): womit man gerade zeichnet. Ein Stift zeigt sich als die Linie, die er zieht: in seiner
   Farbe, in seiner Stärke und von derselben Hand gemalt wie auf dem Blatt (skizzen-malen.js). Jeder stellt sich seinen Satz selbst zusammen. Stärke
   und Deckkraft liegen am Rand, in den Linienstärken der Tuschefüller; auch wer auf einer Linie nach oben oder unten zieht, ändert ihre Stärke.
   Der Tisch (skizzen-tisch.js) gibt z, was gewählt ist, und bekommt jede Änderung über setzeGeraet(). window.TBA_SKIZZE_LEISTE. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN;
// Linienstärken in Millimetern: Jede ist rund √2-mal so stark wie die davor. So bleibt eine Zeichnung lesbar, auch verkleinert.
const REIHE=[.05,.08,.1,.13,.18,.25,.35,.5,.7,1,1.4,2,2.8,4,5.6,8,11,16,22,32,40];
const ARTEN=['fein','feder','blei','marker','pinsel'],SATZ={fein:{c:'tinte',g:.35},feder:{c:'tinte',g:.7},blei:{c:'graphit',g:.5},marker:{c:'grau3',g:5.6},pinsel:{c:'tinte',g:2.8}},RADIERER=[4,5.6,8,11,16,22,32,44],HOECHSTENS=10;
const stufen=w=>w==='radierer'?RADIERER:REIHE.filter(g=>g>=K.werkzeug(w).min-1e-9&&g<=K.werkzeug(w).max+1e-9);
const stufe=(l,g)=>l.reduce((a,x,i)=>Math.abs(Math.log(x/g))<Math.abs(Math.log(l[a]/g))?i:a,0);
const zahl=g=>Number(g).toLocaleString('de-DE',{maximumFractionDigits:2});
const licht=c=>{const h=/^#([0-9a-f]{6})$/i.exec(c||'')?.[1];if(!h)return 0;const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);return .3*r+.59*g+.11*b};

/* Der Satz: welche Stifte in der Leiste liegen und in welcher Reihenfolge. Ein Stift ist seine Art, seine Farbe und seine Stärke; von jeder Art darf es
   mehrere geben. Was gespeichert ist, wird vorsichtig gelesen; ein Satz ohne Stift gibt es nicht. */
function ordne(z){
  const gut=k=>z.stifte[k]&&ARTEN.includes(z.stifte[k].w||k);
  for(const a of ARTEN){z.stifte[a]={...SATZ[a],...z.stifte[a]};z.stifte[a].w=ARTEN.includes(z.stifte[a].w)?z.stifte[a].w:a}
  z.reihe=[...new Set((Array.isArray(z.reihe)?z.reihe:ARTEN).filter(gut))].slice(0,HOECHSTENS);if(!z.reihe.length)z.reihe=[...ARTEN];
  if(z.stifte[z.werkzeug]?.w&&!z.reihe.includes(z.werkzeug))z.werkzeug=z.reihe[0];return z;
}
const istStift=(z,k)=>!!z.stifte[k]?.w;
/* Was von den Einstellungen zur Person gehört und auf jedem Gerät gleich ist: die Stifte mit ihrer Reihenfolge, die Farben, Radierer, Formen und die
   Regler am Rand. Womit gerade gezeichnet wird, ob der Finger zeichnet und was zuletzt gebaut wurde, bleibt beim Gerät. */
const MIT=['reihe','schnell','radierer','form','fuell','fest','ruhe','rand','schrift'];
function satz(z){const o={stifte:{}};for(const k of [...new Set([...z.reihe,...ARTEN,'form','text','schablone'])].filter(k=>z.stifte[k]))o.stifte[k]={...z.stifte[k]};for(const k of MIT)if(z[k]!==undefined&&z[k]!==null)o[k]=JSON.parse(JSON.stringify(z[k]));return o}
// Nimmt einen Satz an, der von einem anderen Gerät kommt; was darin fehlt oder unbrauchbar ist, bleibt, wie es war.
function nimm(z,w){
  if(!w||typeof w!=='object'||!w.stifte||!Array.isArray(w.reihe))return false;const gut=x=>x&&typeof x==='object'&&typeof x.c==='string'&&x.g>0&&x.g<=60;
  for(const k of Object.keys(z.stifte))if(!ARTEN.includes(k)&&!['form','text','schablone'].includes(k))delete z.stifte[k];for(const [k,x] of Object.entries(w.stifte))if(gut(x)&&/^[\w-]{1,24}$/.test(k))z.stifte[k]={...x};
  for(const k of MIT){if(w[k]===undefined){if(['ruhe','rand','schrift'].includes(k))delete z[k];continue}if(k==='schnell'&&!(Array.isArray(w[k])&&w[k].length===6))continue;z[k]=k==='radierer'?{...z[k],...w[k]}:Array.isArray(w[k])?[...w[k]]:w[k]}
  ordne(z);return true;
}

/* Die Linie eines Stifts, wie in einer Zeichnungslegende: Der Fineliner bleibt gleich breit, die Feder atmet mit dem Druck, der Bleistift zeigt das
   Korn des Papiers, der Marker deckt nicht, der Pinsel setzt spitz an und schwillt. Was am Bildschirm zu stark wäre, bleibt so stark, wie das Feld
   es zulässt. */
const PX=5.2,HAND={fein:{hoch:17},feder:{hoch:9,druck:t=>.3+.62*Math.sin(t*Math.PI)},blei:{hoch:15,druck:t=>.52+.1*Math.sin(t*9),flach:.08},marker:{hoch:12,welle:0},pinsel:{hoch:11,druck:t=>.03+.95*(t**1.7*(1-t)**.62)/.373,welle:1.6}};
function male(c,st,{b=50,h=24}={}){
  const f=Math.max(2,Math.min(3,window.devicePixelRatio||1)),A=HAND[st.w]||HAND.fein,W=K.werkzeug(st.w),dick=W.gleich?1:W.druck[0]+W.druck[1]*.92,g=Math.min(st.g,A.hoch/PX/dick),rand=2.5+(W.gleich?g*PX/2:st.w==='blei'?1:.5),l=[];
  if(c.width!==b*f||c.height!==h*f){c.width=b*f;c.height=h*f;c.style.width=b+'px';c.style.height=h+'px'}
  for(let i=0;i<=44;i++){const t=i/44;l.push([(rand+t*(b-2*rand))/PX,(h/2-Math.sin(t*6.283)*(A.welle??.9))/PX,A.druck?.(t)??.5,A.flach||0])}
  const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(f*PX,0,0,f*PX,0,0);M.strich(x,{a:'s',w:st.w,c:M.farbe(st.c)||st.c,g,e:1,...(st.o?{o:st.o}:{}),p:K.packe(l,9)},{z:PX,dpr:f});return c;
}

/* o: {h, z, esc, el, I, tafel, grundzoom, auf, zu, platziere, melde, setzeGeraet, setzeFarbe, palette, farbname, sichere} */
function neu(o){
  const {h,z,esc,el,I,tafel}=o,$=q=>h.querySelector(q);ordne(z);
  const name=st=>K.werkzeug(st.w).name,farbe=st=>M.farbe(st.c)||st.c;

  // ---------- Die Linien ----------
  function zeige(){
    const kasten=$('[data-stifte]');if([...kasten.children].map(b=>b.dataset.stift).join()!==z.reihe.join())kasten.innerHTML=z.reihe.map(k=>'<button type="button" class="sz-strich" data-stift="'+esc(k)+'"><canvas aria-hidden="true"></canvas><small></small></button>').join('');
    for(const b of kasten.children){const st=z.stifte[b.dataset.stift];male(b.firstChild,st);b.lastChild.textContent=zahl(st.g);b.classList.toggle('hell',licht(farbe(st))>.84);const t=name(st)+', '+zahl(st.g)+' mm, '+(o.farbname(st.c)||'eigene Farbe');b.setAttribute('aria-label',t);b.title=t}
    zeigeRand();
  }

  // ---------- Stärke und Deckkraft am Rand ----------
  const rand=el('<div class="sz-rand" data-rollt role="group" aria-label="Stärke und Deckkraft" hidden><div class="sz-schieber" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Stärke" data-schieber="g"><svg viewBox="0 0 30 132" aria-hidden="true"><path d="M14.4 122h1.200l3.400-112h-8z"/></svg><i></i></div><div class="sz-schieber" role="slider" tabindex="0" aria-orientation="vertical" aria-label="Deckkraft" data-schieber="o"><svg viewBox="0 0 30 132" aria-hidden="true"><defs><linearGradient id="sz-deckt" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-opacity=".12"/><stop offset="1" stop-opacity=".62"/></linearGradient></defs><path d="M13 10h4v112h-4z" fill="url(#sz-deckt)"/></svg><i></i></div></div>'),
    zeigt=el('<div class="sz-zeigt" aria-hidden="true" hidden><i></i><b></b></div>');
  h.append(rand,zeigt);const WEG=108;
  // Was der Regler gerade stellt: den Stift, den Radierer oder die Linie der Formen
  const ziel=()=>istStift(z,z.werkzeug)?{st:z.stifte[z.werkzeug],w:z.stifte[z.werkzeug].w}:z.werkzeug==='radierer'?{st:z.radierer,w:'radierer'}:z.werkzeug==='form'&&z.form!=='flaeche'?{st:z.stifte.form,w:'fein'}:null;
  const deck=t=>t.st.o??K.werkzeug(t.w).deck??1;
  function zeigeRand(){
    const t=ziel();rand.hidden=!t||z.rand===false;rand.classList.toggle('rechts',z.rand==='rechts');if(!t)return;
    const l=stufen(t.w),i=Math.max(0,Math.min(1,Math.log(t.st.g/l[0])/Math.log(l.at(-1)/l[0]))),g=rand.querySelector('[data-schieber=g]'),q=rand.querySelector('[data-schieber=o]');
    g.querySelector('i').style.transform='translateY('+(-i*WEG)+'px)';g.setAttribute('aria-valuemin',0);g.setAttribute('aria-valuemax',l.length-1);g.setAttribute('aria-valuenow',stufe(l,t.st.g));g.setAttribute('aria-valuetext',zahl(t.st.g)+' mm');
    q.hidden=t.w==='radierer';if(!q.hidden){const d=deck(t);q.querySelector('i').style.transform='translateY('+(-(d-.05)/.95*WEG)+'px)';q.setAttribute('aria-valuemin',5);q.setAttribute('aria-valuemax',100);q.setAttribute('aria-valuenow',Math.round(d*100));q.setAttribute('aria-valuetext',Math.round(d*100)+' %')}
  }
  // Beim Ziehen steht daneben, wie stark der Strich auf dem Blatt wird.
  let zeigtUhr=0;
  function probe(art,bei,seite='rechts'){
    const t=ziel();if(!t)return;clearTimeout(zeigtUhr);const px=t.w==='radierer'?t.st.g*o.grundzoom:t.st.g*(z.fest?tafel.sicht.z:o.grundzoom),k=zeigt.firstChild,r=h.getBoundingClientRect(),a=bei.getBoundingClientRect(),B=112;
    k.style.cssText='width:'+px+'px;height:'+px+'px;'+(t.w==='radierer'?'background:none;box-shadow:0 0 0 1.5px var(--m-ink-soft)':'background:'+farbe(t.st)+';opacity:'+deck(t));zeigt.classList.toggle('hell',t.w!=='radierer'&&licht(farbe(t.st))>.84);
    zeigt.lastChild.textContent=art==='o'?Math.round(deck(t)*100)+' %':zahl(t.st.g)+' mm';zeigt.hidden=false;const x=seite==='oben'?a.left-r.left+a.width/2-B/2:seite==='links'?a.left-r.left-B-14:a.right-r.left+14,y=seite==='oben'?a.top-r.top-B-16:a.top-r.top+a.height/2-B/2;zeigt.style.transform='translate('+Math.round(K.klemme(x,8,r.width-B-8))+'px,'+Math.round(K.klemme(y,8,r.height-B-8))+'px)';
  }
  const probeWeg=(ms=500)=>{clearTimeout(zeigtUhr);zeigtUhr=setTimeout(()=>{zeigt.hidden=true},ms)};
  // schritte: ganze Stufen; genau: dazwischen, wenn der Finger seitlich weit vom Regler weg ist
  function stelle(art,von,schritte,genau=false){
    const t=ziel();if(!t)return;
    if(art==='o'){const d=K.klemme(Math.round((von+schritte*.05)*20)/20,.05,1);if(d===(K.werkzeug(t.w).deck??1))delete t.st.o;else t.st.o=K.rund(d,2)}
    else{const l=stufen(t.w),a=genau?Math.log(von/l[0])/Math.log(l.at(-1)/l[0])*(l.length-1):stufe(l,von),i=K.klemme(a+schritte,0,l.length-1);t.st.g=genau?K.rund(l[0]*(l.at(-1)/l[0])**(i/(l.length-1)),2):l[Math.round(i)]}
    o.setzeGeraet();
  }
  for(const s of rand.querySelectorAll('.sz-schieber')){
    const art=s.dataset.schieber;let g=null;
    s.addEventListener('pointerdown',e=>{const t=ziel();if(!t)return;e.preventDefault();s.setPointerCapture(e.pointerId);s.focus({preventScroll:true});g={y:e.clientY,x:e.clientX,von:art==='o'?deck(t):t.st.g};s.classList.add('zieht');probe(art,s,z.rand==='rechts'?'links':'rechts')});
    s.addEventListener('pointermove',e=>{if(!g)return;const weit=Math.abs(e.clientX-g.x)>70,dy=g.y-e.clientY,n=art==='o'?19:stufen(ziel().w).length-1;stelle(art,g.von,weit?dy/WEG*n*.25:Math.round(dy/WEG*n),weit&&art==='g');probe(art,s,z.rand==='rechts'?'links':'rechts')});
    for(const f of ['pointerup','pointercancel'])s.addEventListener(f,()=>{if(!g)return;g=null;s.classList.remove('zieht');probeWeg()});
    s.addEventListener('keydown',e=>{const n={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];if(!n)return;e.preventDefault();e.stopPropagation();const t=ziel();stelle(art,art==='o'?deck(t):t.st.g,n);probe(art,s,z.rand==='rechts'?'links':'rechts');probeWeg(900)});
  }
  function staerker(n){const t=ziel();if(!t)return;stelle('g',t.st.g,n);const b=$('[data-stift="'+z.werkzeug+'"]');if(b){probe('g',b,'oben');probeWeg(900)}}

  // Auf einer Linie nach oben oder unten ziehen: Stärke. Ein Tippen bleibt ein Tippen, auch gleich nach dem Ziehen.
  let zug=null;const kasten=$('[data-stifte]');
  kasten.addEventListener('pointerdown',e=>{delete kasten.dataset.gezogen;const b=e.target.closest('.sz-strich');if(b)zug={b,id:e.pointerId,x:e.clientX,y:e.clientY,an:false}});
  kasten.addEventListener('pointermove',e=>{
    if(zug?.id!==e.pointerId)return;const dy=zug.y-e.clientY;if(!zug.an){if(Math.abs(dy)<12||Math.abs(dy)<Math.abs(e.clientX-zug.x)*1.3)return;zug.an=true;try{kasten.setPointerCapture(e.pointerId)}catch{}o.zu();if(z.werkzeug!==zug.b.dataset.stift){z.werkzeug=zug.b.dataset.stift;o.setzeGeraet()}zug.von=ziel().st.g;zug.y=e.clientY}
    stelle('g',zug.von,Math.round((zug.y-e.clientY)/16));probe('g',zug.b,'oben');
  });
  for(const f of ['pointerup','pointercancel'])kasten.addEventListener(f,()=>{if(zug?.an){probeWeg();kasten.dataset.gezogen='1';setTimeout(()=>{delete kasten.dataset.gezogen},60)}zug=null});
  const gezogen=()=>!!kasten.dataset.gezogen;

  // ---------- Ein Stift im Einzelnen ----------
  function blase(anker,k){
    const b=o.auf(anker,'',{klasse:'sz-stiftwahl'});if(!b)return;const st=()=>z.stifte[k];
    const zeig=()=>{
      const x=st(),l=stufen(x.w),W=K.werkzeug(x.w),platz=z.reihe.indexOf(k);
      b.innerHTML='<div class="sz-kopf"><strong>'+esc(W.name)+'</strong><output data-g></output></div><div class="sz-arten" role="radiogroup" aria-label="Art des Stifts">'+ARTEN.map(a=>'<button type="button" role="radio" data-art="'+a+'" aria-checked="'+(a===x.w)+'" aria-label="'+esc(K.werkzeug(a).name)+'" title="'+esc(K.werkzeug(a).name)+'"><canvas aria-hidden="true"></canvas></button>').join('')+'</div>'+
        '<label class="sz-deck"><span>Stärke</span><input type="range" min="0" max="'+(l.length-1)+'" step="1" value="'+stufe(l,x.g)+'" data-staerke></label><label class="sz-deck"><span>Deckkraft</span><input type="range" min="5" max="100" step="5" value="'+Math.round((x.o??W.deck??1)*100)+'" data-deck></label><label class="sz-deck"><span>Ruhige Hand</span><input type="range" min="0" max="100" step="10" value="'+(z.ruhe??30)+'" data-ruhe></label>'+
        o.palette(x.c)+'<label class="sz-schalter"><input type="checkbox" data-fest '+(z.fest?'checked':'')+'><span>Stärke in mm auf dem Papier<small>Sonst ist der Strich am Bildschirm immer gleich stark, auch weit hineingezoomt.</small></span></label>'+
        '<div class="sz-knoepfe sz-satz">'+(z.reihe.length<HOECHSTENS?'<button type="button" data-satz="dazu">'+I.plus+'<span>Weiterer Stift</span></button>':'')+(z.reihe.length>1?'<button type="button" data-satz="links" aria-label="Weiter nach links" title="Weiter nach links"'+(platz?'':' disabled')+'>'+I.links+'</button><button type="button" data-satz="rechts" aria-label="Weiter nach rechts" title="Weiter nach rechts"'+(platz<z.reihe.length-1?'':' disabled')+'>'+I.rechts+'</button><button type="button" data-satz="weg" aria-label="Aus der Leiste nehmen" title="Aus der Leiste nehmen">'+I.weg+'</button>':'')+'</div>';
      male_();
    },male_=()=>{const x=st();b.querySelector('[data-g]').textContent=zahl(x.g)+' mm';for(const q of b.querySelectorAll('[data-art]'))male(q.firstChild,{...x,w:q.dataset.art,g:q.dataset.art===x.w?x.g:SATZ[q.dataset.art].g,...(q.dataset.art===x.w?{}:{o:undefined})},{b:46,h:26})};
    zeig();
    b.oninput=e=>{const q=e.target.dataset,x=st();if('staerke' in q)x.g=stufen(x.w)[+e.target.value];else if('deck' in q){const d=+e.target.value/100;if(d===(K.werkzeug(x.w).deck??1))delete x.o;else x.o=d}else if('ruhe' in q)z.ruhe=+e.target.value;else return;male_();o.setzeGeraet()};
    b.onchange=e=>{if('fest' in e.target.dataset){z.fest=e.target.checked;o.setzeGeraet()}};
    b.farbe=c=>{o.setzeFarbe(c);b.querySelectorAll('[data-farbe]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.farbe===c));male_()};
    b.onclick=e=>{
      const a=e.target.closest('[data-art]'),q=e.target.closest('[data-satz]')?.dataset.satz,i=z.reihe.indexOf(k);
      if(a){const x=st();x.w=a.dataset.art;x.g=SATZ[x.w].g;delete x.o;o.setzeGeraet();zeig();o.platziere(b,anker);return}
      if(q==='dazu'){let n=2;while(z.stifte[st().w+'-'+n])n++;const neu=st().w+'-'+n;z.stifte[neu]={...st()};z.reihe.splice(i+1,0,neu);z.werkzeug=neu;o.zu();o.setzeGeraet();o.melde('Der neue Stift liegt daneben. Farbe und Stärke gehören ihm allein.')}
      if(q==='links'||q==='rechts'){const j=i+(q==='links'?-1:1);[z.reihe[i],z.reihe[j]]=[z.reihe[j],z.reihe[i]];o.setzeGeraet();zeig()}
      if(q==='weg'){z.reihe.splice(i,1);if(!ARTEN.includes(k))delete z.stifte[k];z.werkzeug=z.reihe[Math.max(0,i-1)];o.zu();o.setzeGeraet();const alt={k,i};o.melde('Aus der Leiste genommen.',{rueck:()=>{z.stifte[alt.k]??={...SATZ[K.WERKZEUGE[alt.k]?alt.k:'fein'],w:'fein'};z.reihe.splice(alt.i,0,alt.k);z.werkzeug=alt.k;o.setzeGeraet()}})}
    };
    o.platziere(b,anker);
  }

  // ---------- Pipette ----------
  const lupe=el('<div class="sz-pipette" aria-hidden="true" hidden></div>');h.append(lupe);
  function pipette({schirm,farbe:c,ende}){
    if(ende){lupe.hidden=true;if(c)o.setzeFarbe(c);return}
    const t=ziel(),alt=t&&t.w!=='radierer'?farbe(t.st):c;lupe.hidden=false;lupe.style.background='linear-gradient('+c+' 50%,'+alt+' 50%)';const f=$('[data-flaeche]').getBoundingClientRect(),r=h.getBoundingClientRect();lupe.style.transform='translate('+Math.round(schirm[0]+f.left-r.left-44)+'px,'+Math.round(schirm[1]+f.top-r.top-44)+'px)';
  }
  return {zeige,blase,pipette,staerker,gezogen,rand};
}
window.TBA_SKIZZE_LEISTE=Object.freeze({neu,ordne,satz,nimm,istStift,male,stufen,ARTEN,REIHE,SATZ,licht});
})();
