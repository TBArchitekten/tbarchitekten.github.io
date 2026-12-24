/* TBA Office · Aufbauten (23.12.2026, Claude; Edgar Martínez: «yo escoja una pared y después elija su grosor» · «a un decke que le agreguemos un
   bodenaufbau … un material del Produktbibliothek»): was ein Wand- oder Deckentyp ist. Ein Aufbau ist eine Folge von Schichten mit ihrer Dicke,
   jede auf Wunsch mit einem Produkt; daraus kommen Stärke, Schnitt und Mengen. Die Vorlagen sind Annahmen, mit denen eine Skizze anfängt; die eines
   Projekts (AW 1, DE 2 …) stehen in office_aufbauten und sind unsere Aufbauvorgaben. Den Bauteilkatalog mit bemessenen Aufbauten erstellt die
   Bauphysik. Rein und ohne DOM. window.TBA_AUFBAUTEN_KERN, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v),esc=v=>s(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// seiten: womit die Reihe der Schichten beginnt und endet
const ARTEN=Object.freeze({aussenwand:{name:'Außenwand',mehr:'Außenwände',k:'AW',seiten:['außen','innen']},innenwand:{name:'Innenwand',mehr:'Innenwände',k:'IW',seiten:['',''] },decke:{name:'Decke',mehr:'Decken',k:'DE',seiten:['oben','unten']},dach:{name:'Dach',mehr:'Dächer',k:'DA',seiten:['oben','unten']}});
const STAND=Object.freeze({annahme:'Annahme',vorgabe:'Vorgabe an die Bauphysik',bauphysik:'Aus dem Bauteilkatalog'});
// Schichten von außen nach innen, bei Decken und Dächern von oben nach unten; d in Millimetern
const VORLAGEN=Object.freeze([
  {id:'aw-ziegel',art:'aussenwand',name:'Ziegel, einschalig',schichten:[['Außenputz',20],['Hochlochziegel, wärmedämmend',425],['Innenputz',15]]},
  {id:'aw-ks',art:'aussenwand',name:'Kalksandstein mit Dämmung',schichten:[['Außenputz',10],['Dämmung',200],['Kalksandstein',175],['Innenputz',15]]},
  {id:'aw-beton',art:'aussenwand',name:'Stahlbeton, hinterlüftet',schichten:[['Fassadenbekleidung',30],['Hinterlüftung',40],['Dämmung',200],['Stahlbeton',200],['Innenputz',15]]},
  {id:'aw-holz',art:'aussenwand',name:'Holzrahmen',schichten:[['Holzschalung',24],['Hinterlüftung',40],['Holzfaserplatte',60],['Holzrahmen, gedämmt',240],['OSB-Platte',18],['Installationsebene',60],['Gipskarton, zweilagig',25]]},
  {id:'iw-24',art:'innenwand',name:'Mauerwerk, tragend',schichten:[['Innenputz',15],['Kalksandstein',240],['Innenputz',15]]},
  {id:'iw-175',art:'innenwand',name:'Mauerwerk 17,5',schichten:[['Innenputz',15],['Kalksandstein',175],['Innenputz',15]]},
  {id:'iw-115',art:'innenwand',name:'Mauerwerk 11,5',schichten:[['Innenputz',15],['Kalksandstein',115],['Innenputz',15]]},
  {id:'iw-trocken',art:'innenwand',name:'Trockenbau',schichten:[['Gipskarton, zweilagig',25],['Ständer, gedämmt',75],['Gipskarton, zweilagig',25]]},
  {id:'iw-beton',art:'innenwand',name:'Sichtbeton',schichten:[['Stahlbeton',200]]},
  {id:'de-beton',art:'decke',name:'Stahlbeton, Heizestrich',schichten:[['Bodenbelag',15],['Heizestrich',65],['Trittschalldämmung',30],['Ausgleichsdämmung',40],['Stahlbeton',220],['Deckenputz',10]]},
  {id:'de-holz',art:'decke',name:'Brettsperrholz',schichten:[['Bodenbelag',15],['Heizestrich',65],['Trittschalldämmung',40],['Schüttung',60],['Brettsperrholz',200]]}
].map(t=>Object.freeze({...t,vorlage:true,schichten:Object.freeze(t.schichten.map(([n,d])=>Object.freeze({n,d})))})));
// Was man beim Tippen vorgeschlagen bekommt, mit üblicher Dicke
const SCHICHTEN=Object.freeze([['Außenputz',20],['Innenputz',15],['Deckenputz',10],['Hochlochziegel, wärmedämmend',365],['Kalksandstein',175],['Porenbeton',240],['Klinker',115],['Stahlbeton',200],['Brettsperrholz',120],['Holzrahmen, gedämmt',240],['Holzschalung',24],['Holzfaserplatte',60],['OSB-Platte',18],['Fassadenbekleidung',30],['Hinterlüftung',40],['Dämmung',160],['Trittschalldämmung',30],['Ausgleichsdämmung',40],['Perimeterdämmung',120],['Heizestrich',65],['Zementestrich',50],['Schüttung',60],['Bodenbelag',15],['Parkett',14],['Fliesen',12],['Naturstein',20],['Gipskarton, zweilagig',25],['Ständer, gedämmt',75],['Installationsebene',60],['Dampfbremse',1],['Abdichtung',8],['Gefälledämmung',180],['Kies',50],['Substrat, begrünt',80]]);
const dicke=t=>(t?.schichten||[]).reduce((a,x)=>a+(Number(x.d)||0),0)/1000;
const finde=(id,eigene=[])=>eigene.find(t=>t.id===id)||VORLAGEN.find(t=>t.id===id)||null;
const alle=(art,eigene=[])=>[...eigene.filter(t=>t.art===art&&!t.archiviert),...VORLAGEN.filter(t=>t.art===art)];
const cm=t=>(Math.round(dicke(t)*1000)/10).toLocaleString('de-DE',{maximumFractionDigits:1})+' cm',titel=t=>[t?.kuerzel,t?.name].filter(Boolean).join(' · ');
const MATERIAL=[[/ziegel|klinker|kalksand|mauer|porenbeton/i,'mauerwerk'],[/dämm|holzfaser/i,'daemmung'],[/beton|estrich/i,'beton'],[/luft|lüftung/i,'luft'],[/holz|osb|ständer|rahmen|parkett|diele/i,'holz'],[/./,'duenn']];
const material=n=>(MATERIAL.find(x=>x[0].test(s(n)))||['','duenn'])[1];
// Die tragende Schicht: Was darüber und darunter liegt, bedeckt nur die Räume, nicht die Wände.
const TRAGEND=/ziegel|kalksand|mauer|porenbeton|stahlbeton|^beton|brettsperr|massivholz|rahmen|ständer|balken/i,traegt=t=>{const l=(t?.schichten||[]).map((x,i)=>({i,d:TRAGEND.test(s(x.n))?Number(x.d)||0:0})).sort((a,b)=>b.d-a.d)[0];return l?.d?l.i:-1};
// Das nächste freie Kürzel einer Art: AW 1, AW 2 …
// Wie ein Kürzel geschrieben wird: «aw1A» → «AW 1a»; was keines ist, bleibt in Großbuchstaben stehen
const kuerzel=t=>{const m=/^\s*([a-zäöü]{1,4})\s*(\d{1,3})\s*([a-z]?)\s*$/i.exec(s(t));return m?m[1].toLocaleUpperCase('de')+' '+m[2]+m[3].toLowerCase():s(t).toLocaleUpperCase('de')};
const naechstes=(art,eigene=[])=>{const k=ARTEN[art].k,da=eigene.filter(t=>!t.archiviert).map(t=>new RegExp('^'+k+' ?(\\d+)').exec(s(t.kuerzel))).filter(Boolean).map(m=>+m[1]);let n=1;while(da.includes(n))n++;return k+' '+n};
// Eine Zeile aus office_aufbauten in der Schreibweise der Vorlagen
const ausZeile=z=>({id:z.id,art:z.art,kuerzel:z.kuerzel,name:z.name,schichten:Array.isArray(z.schichten)?z.schichten:[],stand:z.stand,notiz:z.notiz||'',archiviert:!!z.archiviert,rev:z.server_revision,eigen:true});
// Was fehlt, damit er sich sichern lässt, als Satz; leer, wenn alles da ist
function fehlt(t,eigene=[]){
  if(!/^[A-ZÄÖÜ]{1,4} ?[0-9]{1,3}[a-z]?$/.test(s(t.kuerzel).trim()))return 'Das Kürzel besteht aus Buchstaben und einer Nummer, zum Beispiel '+naechstes(t.art,eigene)+'.';
  const k=x=>s(x).replace(/ /g,'').toUpperCase();if(eigene.some(x=>x.id!==t.id&&!x.archiviert&&k(x.kuerzel)===k(t.kuerzel)))return t.kuerzel+' gibt es in diesem Projekt schon.';
  if(!s(t.name).trim())return 'Bitte einen Namen eintragen.';if(!t.schichten.length)return 'Ein Aufbau braucht mindestens eine Schicht.';
  const i=t.schichten.findIndex(x=>!s(x.n).trim()||!(Number(x.d)>=0&&Number(x.d)<=3000));if(i>=0)return 'Schicht '+(i+1)+' braucht einen Namen und eine Dicke in Millimetern.';return dicke(t)>0?'':'Die Dicke ist noch null.';
}
// Die Dicke, die ein Produkt nennt, in Millimetern (aus seinen Merkmalen), sonst null
const produktDicke=p=>{const m=(p?.merkmale||[]).find(x=>/^(gesamt|nenn)?(dicke|stärke|aufbauhöhe)\b/i.test(s(x?.feld).trim())),q=m&&/(\d+(?:[.,]\d+)?)\s*(mm|cm)\b/i.exec(s(m.wert));if(!q)return null;const n=Number(q[1].replace(',','.'))*(q[2].toLowerCase()==='cm'?10:1);return n>0&&n<=600?Math.round(n*10)/10:null};
const produktName=p=>[p?.hersteller,p?.name].filter(Boolean).join(' ').slice(0,200);
/* Welche Produkte in einem Geschoss stecken und wie viel davon. g: {typen:[{typ,flaeche}] (Wände), decken:[{typ,flaeche}],
   raeume:[{name,flaeche,wand (m²),bb,wb}], oeffnungen:[{pr,pn}]}; bb und wb sind {id,n}: Bodenbelag und Wandbelag eines Raums.
   Schichten in Wänden zählen so oft, wie sie vorkommen; auf und unter einer Decke gelten die Räume, und wo ein Raum seinen eigenen Boden hat,
   zählt der. → [{id,n,menge,einheit,wo:[…]}], die größte Menge zuerst */
function produkte(g,eigene=[]){
  const l=new Map(),dazu=(id,n,menge,einheit,wo)=>{if(!id||!(menge>0))return;const k=id+einheit,e=l.get(k)||{id,n:n||'Produkt',menge:0,einheit,wo:[]};e.menge+=menge;if(wo&&!e.wo.includes(wo))e.wo.push(wo);l.set(k,e)},raeume=g.raeume||[],summe=raeume.reduce((a,r)=>a+r.flaeche,0),ohne=raeume.filter(r=>!r.bb).reduce((a,r)=>a+r.flaeche,0),name=q=>q.kuerzel||q.name;
  for(const w of g.typen||[]){const q=finde(w.typ,eigene);for(const x of q?.schichten||[])if(x.produkt)dazu(x.produkt,x.pn,w.flaeche,'m²',name(q))}
  for(const d of g.decken||[]){const q=finde(d.typ,eigene),tr=traegt(q);(q?.schichten||[]).forEach((x,i)=>{if(x.produkt)dazu(x.produkt,x.pn,i===tr||!summe?d.flaeche:Math.min(d.flaeche,i===0?ohne:summe),'m²',name(q))})}
  for(const r of raeume){if(r.bb)dazu(r.bb.id,r.bb.n,r.flaeche,'m²',r.name||'Raum');if(r.wb)dazu(r.wb.id,r.wb.n,r.wand||0,'m²',r.name||'Raum')}
  for(const x of g.oeffnungen||[])if(x.pr)dazu(x.pr,x.pn,1,'St',x.art==='tuer'?'Türen':'Fenster');
  return [...l.values()].sort((a,b)=>(a.einheit==='St')-(b.einheit==='St')||b.menge-a.menge);
}
// In welcher Abteilung der Produktbibliothek man für eine Schicht zuerst sucht
const abteilung=(n,art)=>/belag|parkett|diele|fliese|naturstein|estrich|teppich/i.test(s(n))?(art==='decke'||/boden|parkett|diele|teppich/i.test(s(n))?'bodenbelag':'wandbelag'):/bekleidung|schalung|klinker|außenputz/i.test(s(n))?'fassade':/innenputz|tapete|farbe|spachtel/i.test(s(n))?'wandbelag':/deckenputz|abhang|akustik/i.test(s(n))?'decke':'';
/* Der Schnitt durch einen Aufbau als kleine Zeichnung, jede Schicht in ihrer Dicke; Wände stehen, Decken liegen. weit: wie viele Millimeter auf die
   Länge lang passen; breit: die andere Seite */
function schnitt(t,{weit=500,lang=132,breit=33,liegt=t.art==='decke'||t.art==='dach'}={}){
  const f=(lang-1)/weit,h=breit;let x=.5;const teile=[];
  for(const l of t.schichten){const w=Math.max(.8,(Number(l.d)||0)*f),art=material(l.n),r='<rect x="'+x.toFixed(1)+'" y=".5" width="'+w.toFixed(1)+'" height="'+(h-1)+'"',schraeg=(dx,st)=>{let p='';for(let u=-h/st;u<w;u+=dx){const a=Math.max(0,u),e=Math.min(w,u+(h-1)/st);if(e>a)p+='M'+(x+a).toFixed(1)+' '+(h-.5-(a-u)*st).toFixed(1)+'L'+(x+e).toFixed(1)+' '+(h-.5-(e-u)*st).toFixed(1)}return '<path d="'+p+'"/>'},n0=v=>Math.max(1,Math.round(h/v));
    if(art==='mauerwerk')teile.push(r+' class="leer"/>'+schraeg(5,1));else if(art==='beton')teile.push(r+' class="grau"/>'+schraeg(7,1));else if(art==='daemmung'){let p='M'+x.toFixed(1)+' .5';const n=n0(5)*2;for(let i=1;i<=n;i++)p+='L'+(i%2?x+w:x).toFixed(1)+' '+(.5+(h-1)*i/n).toFixed(1);teile.push(r+' class="leer"/><path d="'+p+'"/>')}else if(art==='holz'){let p='';const n=n0(11);for(let i=1;i<n;i++)p+='M'+x.toFixed(1)+' '+(h*i/n).toFixed(1)+'h'+w.toFixed(1);teile.push(r+' class="leer"/>'+(p?'<path d="'+p+'"/>':''))}else teile.push(r+' class="'+(art==='luft'?'leer':'voll')+'"/>');x+=w}
  const [B,H]=liegt?[breit,lang]:[lang,breit];return '<svg class="ab-schnitt" viewBox="0 0 '+B+' '+H+'" width="'+B+'" height="'+H+'" aria-hidden="true">'+(liegt?'<g transform="matrix(0 1 1 0 0 0)">'+teile.join('')+'</g>':teile.join(''))+'</svg>';
}
const api={ARTEN,STAND,VORLAGEN,SCHICHTEN,dicke,finde,alle,cm,titel,material,traegt,kuerzel,naechstes,ausZeile,fehlt,produktDicke,produktName,produkte,abteilung,schnitt,esc};
root.TBA_AUFBAUTEN_KERN=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
