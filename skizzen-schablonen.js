/* TBA Office · Skizzenbuch, die Schablonen (23.12.2026, Claude). Möbel, Menschen, Autos und Bäume in ihrer wirklichen Größe (Meter): Kennt eine
   Skizze ihren Maßstab, steht das Bett gleich richtig im Zimmer. Eigene, einfache Zeichnungen des Office; Maße nach üblichen Größen,
   keine Produkte. Zeichen (Nordpfeil, Höhenkote) haben ihre Größe auf dem Papier (mm). window.TBA_SKIZZE_SCHABLONEN, in Node module.exports. */
(function(root){
'use strict';
const n=v=>(Math.round(v*1000)/1000).toString();
const R=(x,y,w,h,r=0)=>{r=Math.min(r,w/2,h/2);return r?'M'+n(x+r)+' '+n(y)+'H'+n(x+w-r)+'A'+n(r)+' '+n(r)+' 0 0 1 '+n(x+w)+' '+n(y+r)+'V'+n(y+h-r)+'A'+n(r)+' '+n(r)+' 0 0 1 '+n(x+w-r)+' '+n(y+h)+'H'+n(x+r)+'A'+n(r)+' '+n(r)+' 0 0 1 '+n(x)+' '+n(y+h-r)+'V'+n(y+r)+'A'+n(r)+' '+n(r)+' 0 0 1 '+n(x+r)+' '+n(y)+'Z':'M'+n(x)+' '+n(y)+'h'+n(w)+'v'+n(h)+'h'+n(-w)+'Z'};
const O=(x,y,r,ry=r)=>'M'+n(x-r)+' '+n(y)+'A'+n(r)+' '+n(ry)+' 0 1 1 '+n(x+r)+' '+n(y)+'A'+n(r)+' '+n(ry)+' 0 1 1 '+n(x-r)+' '+n(y)+'Z';
const L=(...p)=>'M'+p.map(q=>q.map(n).join(' ')).join('L');
// Laub: ein Rand aus Bögen, immer derselbe (zahl: wie viele Bögen)
function laub(x,y,r,zahl,unruhe=.12,z=7){const f=()=>{z=(z*9301+49297)%233280;return z/233280},p=[];for(let i=0;i<zahl;i++){const w=(i+(f()-.5)*.5)/zahl*2*Math.PI,q=r*(1-unruhe*f());p.push([x+Math.cos(w)*q,y+Math.sin(w)*q])}return 'M'+p[0].map(n).join(' ')+p.map((_,i)=>{const b=p[(i+1)%zahl],a=p[i],d=Math.hypot(b[0]-a[0],b[1]-a[1])*.56;return 'A'+n(d)+' '+n(d)+' 0 0 1 '+b.map(n).join(' ')}).join('')+'Z'}
const stuhl=(x,y,dreh)=>{const b=.44,t=.44,k=[[-b/2,-t/2],[b/2,-t/2],[b/2,t/2],[-b/2,t/2]],c=Math.cos(dreh),s=Math.sin(dreh),q=(i,j)=>[x+i*c-j*s,y+i*s+j*c];return {d:L(...k.map(p=>q(...p)))+'Z'+L(q(-b/2,t/2+.05),q(b/2,t/2+.05)),deckt:true,fein:true}};
const mensch=(h,b,kopf,tief=0)=>{const f=(h-tief)/1.75,x=b/2,k=kopf||.108,u=v=>n(v*f+tief),X=v=>n(x+(v-.25)*f);return [{d:O(x,k+.01,k*.92,k)+'M'+X(.205)+' '+u(.25)+'C'+X(.125)+' '+u(.27)+' '+X(.078)+' '+u(.305)+' '+X(.072)+' '+u(.4)+'L'+X(.047)+' '+u(.8)+'C'+X(.042)+' '+u(.86)+' '+X(.096)+' '+u(.866)+' '+X(.106)+' '+u(.81)+'L'+X(.134)+' '+u(.5)+'L'+X(.128)+' '+u(.95)+'L'+X(.138)+' '+u(1.69)+'C'+X(.138)+' '+u(1.755)+' '+X(.224)+' '+u(1.755)+' '+X(.228)+' '+u(1.69)+'L'+X(.25)+' '+u(1.06)+'L'+X(.272)+' '+u(1.69)+'C'+X(.276)+' '+u(1.755)+' '+X(.362)+' '+u(1.755)+' '+X(.362)+' '+u(1.69)+'L'+X(.372)+' '+u(.95)+'L'+X(.366)+' '+u(.5)+'L'+X(.394)+' '+u(.81)+'C'+X(.404)+' '+u(.866)+' '+X(.458)+' '+u(.86)+' '+X(.453)+' '+u(.8)+'L'+X(.428)+' '+u(.4)+'C'+X(.422)+' '+u(.305)+' '+X(.375)+' '+u(.27)+' '+X(.295)+' '+u(.25)+'Z',voll:true}]};
const reihe=(z,f)=>Array.from({length:z},(_,i)=>f(i));

/* [Kennung, Name, Gruppe, Breite, Höhe, Teile]; Maße in Metern, bei der Gruppe «Zeichen» in Millimetern auf dem Papier. */
const LISTE=[
  ['bett2','Doppelbett 180','Möbel',1.8,2.1,[{d:R(0,.08,1.8,2.02,.05),deckt:true},{d:R(0,0,1.8,.1,.03)},{d:R(.12,.2,.7,.42,.09)+R(.98,.2,.7,.42,.09),fein:true},{d:'M0 .86H1.8M0 .98H1.8',fein:true}]],
  ['bett1','Einzelbett 90','Möbel',.9,2.1,[{d:R(0,.08,.9,2.02,.05),deckt:true},{d:R(0,0,.9,.1,.03)},{d:R(.1,.2,.7,.42,.09),fein:true},{d:'M0 .86H.9',fein:true}]],
  ['sofa3','Sofa','Möbel',2.3,.95,[{d:R(0,0,2.3,.95,.09),deckt:true},{d:R(.18,.24,.64,.69,.06)+R(.83,.24,.64,.69,.06)+R(1.48,.24,.64,.69,.06),fein:true},{d:'M.18 .95V.24H2.12V.95',fein:true}]],
  ['sofaeck','Ecksofa','Möbel',2.7,2.1,[{d:'M.08 0H2.62A.08 .08 0 0 1 2.7 .08V.87A.08 .08 0 0 1 2.62 .95H1V2.02A.08 .08 0 0 1 .92 2.1H.08A.08 .08 0 0 1 0 2.02V.08A.08 .08 0 0 1 .08 0Z',deckt:true},{d:'M.2 1.9V.2H2.5M.2 .95H1M1 .2V.95M1.75 .2V.95',fein:true}]],
  ['sessel','Sessel','Möbel',.85,.85,[{d:R(0,0,.85,.85,.12),deckt:true},{d:R(.15,.2,.55,.62,.07),fein:true}]],
  ['tisch6','Esstisch für 6','Möbel',2,2,[...[.4,1,1.6].flatMap(x=>[stuhl(x,.33,Math.PI),stuhl(x,1.67,0)]),{d:R(0,.52,2,.96,.03),deckt:true}]],
  ['tisch8','Esstisch für 8','Möbel',3.1,2,[...[.8,1.55,2.3].flatMap(x=>[stuhl(x,.33,Math.PI),stuhl(x,1.67,0)]),stuhl(.27,1,Math.PI/2),stuhl(2.83,1,-Math.PI/2),{d:R(.42,.5,2.26,1,.03),deckt:true}]],
  ['tischrund','Runder Tisch','Möbel',2.1,2.1,[...reihe(5,i=>{const w=i/5*2*Math.PI-Math.PI/2;return stuhl(1.05+Math.cos(w)*.74,1.05+Math.sin(w)*.74,w-Math.PI/2)}),{d:O(1.05,1.05,.62),deckt:true}]],
  ['schreibtisch','Schreibtisch','Möbel',1.6,1.35,[{d:R(0,0,1.6,.8,.02),deckt:true},{d:R(.45,.12,.7,.06),fein:true},{d:O(.8,1.05,.27),deckt:true}]],
  ['schrank','Schrank 2 m','Möbel',2,.6,[{d:R(0,0,2,.6),deckt:true},{d:'M0 0L2 .6M2 0L0 .6',fein:true}]],
  ['fluegel','Flügel','Möbel',1.5,2.3,[{d:'M0 1.75V.75C0 .3 .22 0 .55 0C.95 0 .98 .5 1.1 .85C1.2 1.12 1.5 1.15 1.5 1.45V1.75Z',deckt:true},{d:'M0 1.55H1.5',fein:true},{d:R(.35,1.9,.8,.36,.04),fein:true}]],
  ['kueche','Küchenzeile 3 m','Küche und Bad',3,.62,[{d:R(0,0,3,.62),deckt:true},{d:R(.2,.1,.5,.42,.06)+O(.95,.31,.02),fein:true},{d:O(1.95,.19,.09)+O(2.25,.19,.09)+O(1.95,.44,.09)+O(2.25,.44,.09),fein:true},{d:'M1.2 0V.62M1.8 0V.62M2.4 0V.62',fein:true}]],
  ['insel','Kochinsel','Küche und Bad',2.6,1,[{d:R(0,0,2.6,1,.02),deckt:true},{d:R(.3,.28,.5,.42,.06),fein:true},{d:O(1.7,.36,.1)+O(2.05,.36,.1)+O(1.7,.66,.1)+O(2.05,.66,.1),fein:true}]],
  ['wanne','Badewanne','Küche und Bad',1.7,.75,[{d:R(0,0,1.7,.75,.03),deckt:true},{d:R(.07,.07,1.56,.61,.28)+O(1.42,.375,.025),fein:true}]],
  ['dusche','Dusche 90','Küche und Bad',.9,.9,[{d:R(0,0,.9,.9),deckt:true},{d:'M0 0L.9 .9M.9 0L0 .9'+O(.45,.45,.05),fein:true}]],
  ['waschtisch','Waschtisch','Küche und Bad',.6,.48,[{d:R(0,0,.6,.48,.05),deckt:true},{d:R(.07,.12,.46,.3,.13)+O(.3,.07,.02),fein:true}]],
  ['doppelwt','Doppelwaschtisch','Küche und Bad',1.3,.48,[{d:R(0,0,1.3,.48,.04),deckt:true},{d:R(.08,.12,.48,.3,.13)+R(.74,.12,.48,.3,.13)+O(.32,.07,.02)+O(.98,.07,.02),fein:true}]],
  ['wc','WC','Küche und Bad',.38,.58,[{d:R(.02,0,.34,.13,.03),deckt:true},{d:'M.05 .13C.0 .3 .02 .58 .19 .58C.36 .58 .38 .3 .33 .13Z',deckt:true},{d:O(.19,.35,.1,.14),fein:true}]],
  ['tuer','Tür 90','Bauteile',.95,.95,[{d:'M0 .95V.02H.05V.95Z',deckt:true},{d:'M.05 .02A.93 .93 0 0 1 .95 .95',fein:true}]],
  ['tuer2','Doppeltür','Bauteile',1.9,.95,[{d:'M0 .95V.02H.05V.95ZM1.9 .95V.02H1.85V.95Z',deckt:true},{d:'M.05 .02A.93 .93 0 0 1 .95 .95A.93 .93 0 0 1 1.85 .02',fein:true}]],
  ['treppe','Treppe, gerade','Bauteile',1.2,4.32,[{d:R(0,0,1.2,4.32),deckt:true},{d:reihe(15,i=>'M0 '+n((i+1)*.27)+'H1.2').join(''),fein:true},{d:'M.6 4.2V.2M.48 .4L.6 .2L.72 .4'}]],
  ['wendel','Wendeltreppe','Bauteile',2.2,2.2,[{d:O(1.1,1.1,1.1),deckt:true},{d:O(1.1,1.1,.12)+reihe(16,i=>{const w=i/16*2*Math.PI;return L([1.1+Math.cos(w)*.12,1.1+Math.sin(w)*.12],[1.1+Math.cos(w)*1.1,1.1+Math.sin(w)*1.1])}).join(''),fein:true}]],
  ['aufzug','Aufzug 110 × 140','Bauteile',1.65,1.8,[{d:R(0,0,1.65,1.8),deckt:true},{d:R(.27,.16,1.1,1.4)+'M.27 .16L1.37 1.56M1.37 .16L.27 1.56',fein:true},{d:'M.37 1.72H1.27'}]],
  ['rollstuhl','Bewegungsfläche 150','Bauteile',1.5,1.5,[{d:O(.75,.75,.75)},{d:'M.62 .42A.05 .05 0 1 1 .72 .42A.05 .05 0 1 1 .62 .42ZM.67 .5V.78H.9L1 1.02M.67 .62H.86M.58 .72A.22 .22 0 1 0 .88 .93',fein:true}]],
  ['mensch','Mensch 1,75','Menschen',.5,1.76,mensch(1.75,.5)],
  ['mensch2','Mensch 1,65','Menschen',.48,1.66,mensch(1.65,.48)],
  ['kind','Kind 1,15','Menschen',.4,1.18,mensch(1.15,.4,.094,.055)],
  ['paar','Zwei Menschen','Menschen',1.05,1.8,[...mensch(1.79,.5),...mensch(1.66,.5).map(t=>({...t,d:t.d,versatz:[.55,.14]}))]],
  ['menschplan','Mensch von oben','Menschen',.56,.42,[{d:'M.03 .2C.02 .1 .12 .07 .28 .07C.44 .07 .54 .1 .53 .2C.52 .29 .47 .36 .42 .39C.38 .41 .35 .37 .38 .33C.41 .29 .42 .26 .4 .25H.16C.14 .26 .15 .29 .18 .33C.21 .37 .18 .41 .14 .39C.09 .36 .04 .29 .03 .2Z',deckt:true},{d:O(.28,.15,.1),deckt:true},{d:'M.2 .12C.23 .07 .33 .07 .36 .12',fein:true}]],
  ['auto','Auto von oben','Draußen',1.85,4.75,[{d:'M.3 0H1.55C1.75 .06 1.82 .3 1.84 .8L1.85 3.9C1.85 4.45 1.75 4.75 1.5 4.75H.35C.1 4.75 0 4.45 0 3.9L.01 .8C.03 .3 .1 .06 .3 0Z',deckt:true},{d:'M.2 1.45C.6 1.2 1.25 1.2 1.65 1.45L1.52 2.05H.33ZM.33 3.55H1.52L1.6 4C1.25 4.15 .6 4.15 .25 4ZM.16 1.7L.3 2.1V3.5L.16 3.75M1.69 1.7L1.55 2.1V3.5L1.69 3.75',fein:true}]],
  ['autoseite','Auto von der Seite','Draußen',4.6,1.5,[{d:'M.12 1.2C0 1.1 0 .9 .05 .82C.4 .68 .8 .62 1.15 .58C1.6 .2 1.95 .04 2.5 .03C3.2 .02 3.6 .25 3.95 .56C4.3 .6 4.52 .7 4.57 .9C4.6 1.05 4.58 1.2 4.45 1.22H4.13A.4 .4 0 0 0 3.33 1.22H1.3A.4 .4 0 0 0 .5 1.22Z',deckt:true},{d:O(.9,1.18,.31)+O(3.73,1.18,.31)},{d:'M1.4 .58C1.75 .28 2 .17 2.35 .16V.58ZM2.5 .16C3 .16 3.35 .3 3.62 .58H2.5ZM2.42 .62V1.18',fein:true}]],
  ['rad','Fahrrad','Draußen',1.8,1.05,[{d:O(.34,.7,.34)+O(1.46,.7,.34),fein:true},{d:'M.34 .7L.66 .28H1.24L1.46 .7M.66 .28L.8 .7H.34M.8 .7L1.24 .28L1.2 .1H1.36M.66 .28L.62 .14M.52 .13H.74'}]],
  ['baum','Baum von oben','Draußen',5,5,[{d:laub(2.5,2.5,2.4,22)},{d:O(2.5,2.5,.12),voll:true},{d:reihe(7,i=>{const w=i/7*2*Math.PI+.3;return L([2.5,2.5],[2.5+Math.cos(w)*1.5,2.5+Math.sin(w)*1.5])}).join(''),fein:true}]],
  ['baumgross','Großer Baum von oben','Draußen',9,9,[{d:laub(4.5,4.5,4.35,34,.1,31)},{d:O(4.5,4.5,.2),voll:true},{d:reihe(9,i=>{const w=i/9*2*Math.PI+.2;return L([4.5,4.5],[4.5+Math.cos(w)*2.9,4.5+Math.sin(w)*2.9])}).join(''),fein:true}]],
  ['baumansicht','Baum in der Ansicht','Draußen',5.4,8,[{d:laub(2.7,3,2.62,20,.14,13)},{d:'M2.58 8C2.62 6.8 2.6 5.8 2.55 4.6M2.86 8C2.82 6.8 2.84 5.8 2.86 4.6M2.6 5.4C2.3 4.9 1.9 4.5 1.5 4.2M2.84 5.2C3.1 4.6 3.5 4.1 3.95 3.8M2.7 4.7V2.6',fein:true}]],
  ['hecke','Hecke','Draußen',3,.8,[{d:'M.2 .1'+reihe(9,()=>'a.16 .16 0 0 1 .29 0').join('')+'a.2 .3 0 0 1 0 .58'+reihe(9,()=>'a.16 .16 0 0 1 -.29 0').join('')+'a.2 .3 0 0 1 0 -.58Z'}]],
  ['nord','Nordpfeil','Zeichen',14,18,[{d:O(7,11,6.4),fein:true},{d:'M7 2L10.4 16.4L7 13.8L3.6 16.4Z',deckt:true},{d:'M7 2L10.4 16.4L7 13.8Z',voll:true}]],
  ['kote','Höhenkote','Zeichen',10,5.2,[{d:'M1.8 .3H8.2L5 5Z',deckt:true},{d:'M0 5H10',fein:true}]],
  ['schnitt','Schnittpfeil','Zeichen',12,9,[{d:'M0 8H12M6 8V1',fein:true},{d:'M6 0L8.4 4H3.6Z',voll:true}]],
  ['achse','Achse','Zeichen',9,9,[{d:O(4.5,4.5,4.2),deckt:true}]]
];
// «Zwei Menschen» rückt den zweiten zur Seite: Pfade kennen nur Zahlen, also hier einmal verschoben
function verschoben(d,[dx,dy]){let x=true;return d.replace(/([A-Za-z])|(-?\d*\.?\d+)/g,(m,b,z)=>{if(b){x=true;verschoben.a=b==='A'?0:-1;return m}if(verschoben.a>=0){const k=verschoben.a++%7;return k<5?m:n(Number(z)+(k===5?dx:dy))}const v=n(Number(z)+(x?dx:dy));x=!x;return v})}
const FORMEN=new Map(LISTE.map(([id,name,gruppe,w,h,teile])=>[id,{id,name,gruppe,w,h,papier:gruppe==='Zeichen',teile:teile.map(t=>t.versatz?{...t,d:verschoben(t.d,t.versatz)}:{...t})}]));
const GRUPPEN=[...new Set(LISTE.map(x=>x[2]))];
/* Größe auf dem Papier in mm; massstab 0: noch keiner, dann wie bei 1:100 */
function groesse(id,massstab){const f=FORMEN.get(id);if(!f)return [10,10];const k=f.papier?1:1000/(massstab||100);return [f.w*k,f.h*k]}
const svg=id=>{const f=FORMEN.get(id);if(!f)return '';const r=Math.max(f.w,f.h)*.04;return '<svg viewBox="'+[-r,-r,f.w+2*r,f.h+2*r].map(n).join(' ')+'" aria-hidden="true">'+f.teile.map(t=>'<path d="'+t.d+'"'+(t.voll?' class="voll"':t.deckt?' class="deckt"':'')+(t.fein?' class="fein"':'')+' vector-effect="non-scaling-stroke"/>').join('')+'</svg>'};
const api={form:id=>FORMEN.get(id),liste:[...FORMEN.values()],GRUPPEN,groesse,svg};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_SKIZZE_SCHABLONEN=api;
})(typeof globalThis!=='undefined'?globalThis:this);
