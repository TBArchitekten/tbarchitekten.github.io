/* TBA Office · Modell: was im Modell steckt (26.12.2026, Claude). Aus der gelesenen Datei (ifc-lesen.js) und ihren Körpern (modell-masse.js) folgt:
     pruefe      was nach den Modellierregeln des Büros fehlt oder falsch ist (Anleitung zur Kostenberechnung, Teil III)
     haus        die Maße für «Baurecht»: oberster Fußboden über dem Gelände, Geschosse, Grundfläche, Räume
     auswertung  die Mengen je Bauteil in den Spalten der Archicad-Auswertung, für die Kostenberechnung
     vergleiche  was zwischen zwei Ständen neu, entfallen oder geändert ist, über die Kennung der Bauteile
   Rein, ohne DOM und Netz (Browser: window.TBA_MODELL, Node: module.exports). Längen in m. Was die Datei nicht sagt und die Körper nicht zeigen, wird nicht
   angenommen: Es steht als Befund da. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./modell-masse.js'));else root.TBA_MODELL=factory(root.TBA_MODELL_MASSE)})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),de=(n,k=2)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}).replace(/^-/,'−'),m=n=>de(n)+' m',cm=n=>de(n*100,n*100<10&&Math.abs(n*100-Math.round(n*100))>.05?1:0)+' cm',qm=n=>de(n,1)+' m²',anz=(n,e,p)=>n+' '+(n===1?e:p);
const und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1],nach=(l,f)=>{const o=new Map();for(const x of l){const k=f(x);if(!o.has(k))o.set(k,[]);o.get(k).push(x)}return o},sum=(l,f)=>l.reduce((n,x)=>n+(f(x)||0),0);
const MEHR=Object.freeze({Wand:'Wände',Decke:'Decken',Dach:'Dächer',Bodenplatte:'Bodenplatten',Bekleidung:'Bekleidungen','Träger':'Träger','Stütze':'Stützen',Fundament:'Fundamente',Pfahl:'Pfähle','Tür':'Türen',Fenster:'Fenster',Treppe:'Treppen',Treppenlauf:'Treppenläufe',Rampe:'Rampen','Geländer':'Geländer',Fassade:'Fassaden',Platte:'Platten',Stab:'Stäbe',Kamin:'Kamine',Sonnenschutz:'Sonnenschutz',Sonstiges:'sonstige Bauteile',Schicht:'Schichten',Aufzug:'Aufzüge','Möbel':'Möbel','Sanitärobjekt':'Sanitärobjekte',Leuchte:'Leuchten',Technik:'Teile der Technik',Bewehrung:'Bewehrungen'});
const wieviele=(art,n)=>n+' '+(n===1?art:MEHR[art]||art),jeArt=l=>und([...nach(l,t=>t.art)].sort((a,b)=>b[1].length-a[1].length).map(([a,x])=>wieviele(a,x.length)));
// Was nach der Anleitung ohne Kostengruppe bleiben darf: Möbel, Technik der Fachplanung, Hilfskörper
const OHNE_KG=new Set(['Möbel','Technik','Leuchte','Sanitärobjekt','Bewehrung','Schicht']),HILFE=/raumvorschlag|bgf|bri\b|din ?277|gelände|grundstück|umgebung|nachbar|hilfs|kontext/i;
// Körper, die kein Bauteil sind: Raumvorschläge, die BGF- und BRI-Körper nach DIN 277, das Gelände
const istHilfe=t=>HILFE.test(t.name)||!t.kg&&Object.keys(t.klassen||{}).some(k=>/din\s*277/i.test(k));
const AUSSEN=/balkon|terrasse|loggia|freisitz|laubengang|innenhof|lichthof/i;
const BODEN=/estrich|fu(?:ß|ss)boden|bodenaufbau|belag|parkett|dielen|fliese|naturstein|terrazzo|linoleum|teppich|screed|floor(?:ing| finish)/i,DECKE_UNTEN=/abgehängt|abhang|unterdecke|akustik|gipskarton|gk-?decke|suspended|ceiling/i,DAEMM=/dämmung|abdichtung|dachhaut|deckung|eindeckung|kies|begrünung|attika|dachaufbau|dachbelag|insulation|membrane/i;
// Trägt eine der Schichten, ist es die Rohdecke; sonst der Aufbau darauf
const TRAGWERK=/stahlbeton|ortbeton|beton(?!estrich|werkstein)|holz(?!dielen|belag|faser)|sparren|mauerwerk|ziegel|brettsperr|brettstapel|stahlträger|trapezblech|concrete/i,nurAufbau=(t,re)=>t.schichten?.length>1&&t.schichten.some(x=>re.test(x.stoff))&&!t.schichten.some(x=>TRAGWERK.test(x.stoff));

/* ---------- Kostengruppe je Bauteil: die Tabelle der Anleitung ---------- */
// Außen oder innen: Was am Umriss des Geschosses liegt, steht außen (lage, aus dem Raster); ist der Umriss offen, zählt die Angabe in der Datei.
const draussen=(t,lage)=>lage?.get(t.id)??t.aussen??null;
function kgVorschlag(t,c){
  const a=draussen(t,c?.lage),wirt=t.in?c?.nach.get(t.in):null,text=[t.name,t.aufbau,...Object.values(t.klassen||{}).flat(),...(t.schichten||[]).map(x=>x.stoff)].join(' '),b=c?.masse.get(t.id)?.box,liegt=['Decke','Dach','Bodenplatte'].includes(t.art),d=t.mengen.dicke??(liegt?b&&b[5]-b[2]:c?.masse.get(t.id)?.dicke)??null;
  switch(t.art){
    case 'Wand':return a===null?'':a?(t.tragend===false?'332':'331'):t.tragend===true||t.tragend===null&&d!==null&&d>=.17?'341':'342';
    case 'Fassade':return '337';
    case 'Fenster':case 'Tür':{if(wirt&&(wirt.art==='Dach'||wirt.art==='Decke'))return '362';const w=wirt?draussen(wirt,c?.lage):t.aussen;return w===null||w===undefined?'':w?'334':'344'}
    case 'Stütze':return a===null?'':a?'333':'343';
    case 'Träger':case 'Stab':return /pfette|sparren|first|kehlbalken|rafter|purlin/i.test(text)?'361':'351';
    case 'Bodenplatte':return BODEN.test(text)?'324':'322';
    case 'Fundament':return '322';case 'Pfahl':return '323';
    case 'Decke':return DECKE_UNTEN.test(text)&&!BODEN.test(text)?'354':(BODEN.test(s(t.name)+' '+s(t.aufbau))||nurAufbau(t,BODEN))&&(d===null||d<.36)?(c?.aufSohle?.has(t.id)?'324':'353'):DAEMM.test(s(t.name)+' '+s(t.aufbau))?'363':c?.sohle?.has(t.id)?'322':'351';
    case 'Dach':return DAEMM.test(s(t.name)+' '+s(t.aufbau))||nurAufbau(t,DAEMM)?'363':'361';
    case 'Bekleidung':return t.unterart==='CEILING'?'354':t.unterart==='FLOORING'?(c?.aufSohle?.has(t.id)?'324':'353'):t.unterart==='ROOFING'?'363':t.unterart==='CLADDING'?(a===false?'345':a?'335':''):DECKE_UNTEN.test(text)?'354':BODEN.test(text)?'353':'';
    case 'Treppe':case 'Treppenlauf':case 'Rampe':return '351';case 'Geländer':return '359';case 'Aufzug':return '461';case 'Sonnenschutz':return '338';
    default:return '';
  }
}
// Welche Kostengruppen zu einem Bauteil passen; null: Dazu sagt die Anleitung nichts
function kgErlaubt(t,c){
  const a=draussen(t,c?.lage),w=t.in?c?.nach.get(t.in):null,wa=w?draussen(w,c?.lage):t.aussen;
  switch(t.art){
    case 'Wand':return a===true?['331','332','335','336','337','322','325','339','363']:a===false?['341','342','345','346','322','349','336']:['331','332','335','336','337','339','341','342','345','346','349','322','325','363'];
    case 'Fenster':case 'Tür':return w&&(w.art==='Dach'||w.art==='Decke')?['362','352']:wa===true?['334','337','362']:wa===false?['344','346']:['334','337','344','346','362','352'];
    case 'Stütze':return a===true?['333','322','339']:a===false?['343','322','349']:['333','343','322','339','349'];
    case 'Decke':return ['322','324','325','351','352','353','354','355','359','361','363','364','339'];case 'Bodenplatte':return ['322','324','325'];case 'Fundament':return ['322','323','325'];case 'Pfahl':return ['323','322'];
    case 'Dach':return ['361','363','364','365','362'];case 'Treppe':case 'Treppenlauf':case 'Rampe':return ['351','359','353'];case 'Geländer':return ['359','339','349','369'];case 'Bekleidung':return ['324','325','335','336','345','353','354','363','364'];
    case 'Träger':return ['351','331','361','322','325','335','333','343','363','359','369','339','341'];default:return null;
  }
}

/* ---------- Was die Regeln brauchen ---------- */
/* umfeld(modell, netze) → {masse: Map(id → Körper), nach: Map(id → Bauteil), geschosse:[{…, oben, umriss, bgf, teile, raeume}], lage: Map(id → außen?), aufSohle, sohle, gelaende}
   netze: Map(id → Float32Array der Dreiecke, z nach oben) */
function umfeld(modell,netze){
  const masse=new Map();for(const [id,d] of netze){const k=M.koerper(d);if(k)masse.set(id,k)}
  const nach_=new Map(modell.teile.map(t=>[t.id,t])),haus=modell.teile.filter(t=>masse.has(t.id)&&!['Technik','Möbel','Leuchte','Sanitärobjekt'].includes(t.art)&&!istHilfe(t));
  // Die Hülle des Hauses: ohne die äußersten Ausreißer, damit ein verirrtes Teil sie nicht verzerrt
  const mitten=haus.map(t=>M.mitte(masse.get(t.id).box)),q=(l,p)=>{const x=[...l].sort((a,b)=>a-b);return x[Math.min(x.length-1,Math.floor(p*x.length))]};
  const am=(k,ende)=>{const l=mitten.map(p=>p[k]).sort((a,b)=>a-b),n=Math.min(Math.max(1,Math.ceil(l.length*.03)),Math.floor((l.length-1)/2));return l[ende?l.length-1-n:n]},kern=mitten.length?[am(0,0),am(1,0),am(0,1),am(1,1)]:null,weit=kern?Math.max(12,Math.hypot(kern[2]-kern[0],kern[3]-kern[1])):0;
  const verirrt=new Set();if(kern)haus.forEach((t,i)=>{const p=mitten[i],dx=Math.max(kern[0]-p[0],0,p[0]-kern[2]),dy=Math.max(kern[1]-p[1],0,p[1]-kern[3]);if(Math.hypot(dx,dy)>weit*1.5)verirrt.add(t.id)});
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const t of haus){if(verirrt.has(t.id))continue;const b=masse.get(t.id).box;for(let i=0;i<3;i++){box[i]=Math.min(box[i],b[i]);box[i+3]=Math.max(box[i+3],b[i+3])}}
  const c={modell,netze,masse,nach:nach_,verirrt,box:box[3]>box[0]?box:null,lage:new Map(),aufSohle:new Set(),sohle:new Set(),geschosse:[],gelaende:null};if(!c.box)return c;
  // Geschosse mit ihren Bauteilen, Räumen und dem Umriss. Steht das Haus in der Datei höher oder tiefer, als seine Geschosse sagen (Nullpunkt über NN), gilt die Lage der Wände.
  const versatz=(()=>{const l=[];for(const x of modell.geschosse){if(x.hoehe===null)continue;const w=haus.filter(t=>t.geschoss===x.id&&t.art==='Wand').map(t=>masse.get(t.id).box[2]-x.hoehe);if(w.length>2)l.push(q(w,.5))}const d=l.length?q(l,.5):0;return Math.abs(d)>1&&l.filter(x=>Math.abs(x-d)<.6).length>l.length*.6?Math.round(d*100)/100:0})();c.versatz=versatz;
  const g=modell.geschosse.filter(x=>x.hoehe!==null).map(x=>({...x,hoehe:Math.round((x.hoehe+versatz)*1e4)/1e4}));
  g.forEach((x,i)=>{
    const teile=haus.filter(t=>t.geschoss===x.id&&!verirrt.has(t.id)),raeume=modell.raeume.filter(r=>r.geschoss===x.id),hoch=g[i+1]?g[i+1].hoehe:null,e={...x,naechstes:hoch,teile,raeume,umriss:null,bgf:null};c.geschosse.push(e);
    // Aufgehendes in der Höhe des Geschosses, gleich, welchem es zugeordnet ist: Eine Fassade geht oft über alle
    const zu=hoch??x.hoehe+3,auf=haus.filter(t=>{if(!(['Wand','Fassade','Fenster','Tür','Stütze'].includes(t.art)||['Platte','Stab'].includes(t.art)&&nach_.get(t.von)?.art==='Fassade')||verirrt.has(t.id))return false;if(t.geschoss===x.id)return true;const b=masse.get(t.id).box;return Math.min(b[5],zu)-Math.max(b[2],x.hoehe)>Math.min(.8,(zu-x.hoehe)*.3)});if(auf.filter(t=>t.art==='Wand'||t.art==='Fassade'||t.art==='Platte').length<3)return;
    const R=M.raster(c.box[0],c.box[1],c.box[3],c.box[4],.1,1.5);for(const t of auf)M.lege(R,netze.get(t.id));for(const r of raeume)if(!r.aussen&&!AUSSEN.test(r.name)&&netze.has(r.id))M.lege(R,netze.get(r.id));
    e.umriss=M.umriss(R);e.bgf=Math.round(e.umriss.flaeche()*10)/10;
    // Ist der Umriss nicht geschlossen, bleibt nur der Schatten der Wände; dann gilt die Decke darunter.
    const D=R.leer();for(const t of haus)if((t.art==='Decke'||t.art==='Bodenplatte')&&Math.abs(masse.get(t.id).box[5]-x.hoehe)<.35)M.lege(D,M.grundriss(netze.get(t.id)));const platte=D.flaeche();
    if(platte>10&&e.bgf<platte*.6){e.umriss=M.umriss(D);e.bgf=Math.round(e.umriss.flaeche()*10)/10;e.ausDecke=true}
    // Außen liegt eine Wand, wenn gleich neben ihr draußen ist
    const U=e.umriss,n=Math.max(1,Math.round(.25/U.f)),rand=k=>{const i=k%U.b,j=Math.floor(k/U.b);for(let d=1;d<=n;d++)if(i<d||i>=U.b-d||j<d||j>=U.h-d||!U.a[k-d]||!U.a[k+d]||!U.a[k-d*U.b]||!U.a[k+d*U.b])return true;return false};
    if(!e.ausDecke)for(const t of teile)if(t.art==='Wand'||t.art==='Stütze'){const L=M.lege({...U,a:new Uint8Array(U.a.length)},netze.get(t.id));let alle=0,am=0;for(let k=0;k<L.a.length;k++)if(L.a[k]){alle++;if(rand(k))am++}const k=masse.get(t.id),breit=Math.max(1,Math.round(k.dicke/U.f));if(alle)c.lage.set(t.id,t.art==='Wand'?am/alle>Math.min(.5,.8/breit):am/alle>.25)}
  });
  // Die unterste Rohdecke ist die Sohle, wenn nichts darunter liegt
  const sohlen=haus.filter(t=>t.art==='Bodenplatte');if(!sohlen.length){const l=haus.filter(t=>t.art==='Decke'&&!BODEN.test(t.name+' '+t.aufbau)&&masse.get(t.id).box[2]<=box[2]+.6&&masse.get(t.id).oben>4);l.forEach(t=>c.sohle.add(t.id));sohlen.push(...l)}
  if(sohlen.length){const ok=Math.max(...sohlen.map(t=>masse.get(t.id).box[5]));for(const t of haus)if((t.art==='Decke'||t.art==='Bekleidung')&&!c.sohle.has(t.id)&&Math.abs(masse.get(t.id).box[2]-ok)<.06)c.aufSohle.add(t.id)}
  // Das Gelände: der Körper des Grundstücks, sonst ein Bauteil, das so heißt
  const land=[modell.grundstueck?.id,...(modell.gelaende||[]),...modell.teile.filter(t=>/gelände|gelaende|terrain|freifläche/i.test(t.name)).map(t=>t.id)].map(id=>netze.get(id)).filter(Boolean),unten=c.geschosse.find(e=>e.umriss&&e.hoehe>=-.5)||c.geschosse.find(e=>e.umriss);
  if(land.length&&unten){const l=land.reduce((a,b)=>b.length>a.length?b:a),x=M.gelaendeAm(unten.umriss,l);if(x)c.gelaende={...x,aus:'Gelände im Modell'}}
  if(!c.gelaende){const x=modell.gebaeude.find(b=>b.gelaende!==null);if(x)c.gelaende={mittel:x.gelaende,tief:x.gelaende,hoch:x.gelaende,punkte:0,aus:'Geländehöhe des Gebäudes'}}
  return c;
}

/* ---------- Die Maße für «Baurecht» ---------- */
const KEIN_AUFENTHALT=/^(?:ar|vr|hz|tr|fl|sr|hr|ha|ga|gar|bk|lo|tg)\d*$|keller|technik|heizung|hausanschluss|hwr|abstell|lager|speicher|dachboden|spitzboden|bad(?![a-zäöü])|wc|dusch|toilette|flur|diele|gang(?![a-z])|treppe|aufzug|schacht|garage|stellpl|carport|loggia|balkon|terrasse|dachterrasse|luftraum|waschk|putz|müll|fahrrad|windfang|vorraum|schleuse|installation/i,GARAGE=/garage|stellpl|carport|parken/i,LUFT=/luftraum|schacht|void/i;
const bodenIm=(c,r)=>{ // Oberkante des Fußbodens im Raum: die höchste Fläche unter seiner Mitte
  const d=c.netze.get(r.id),k=c.masse.get(r.id);if(!d||!k)return null;const G=M.grundriss(d,-1),R=M.raster(k.box[0],k.box[1],k.box[3],k.box[4],.25,.1);M.lege(R,G);let oben=k.box[2],wer=null;
  for(const t of c.modell.teile){if(!['Decke','Bekleidung','Bodenplatte'].includes(t.art))continue;const b=c.masse.get(t.id)?.box;if(!b||b[5]>k.box[2]+.4||b[5]<k.box[2]-.05||b[0]>k.box[3]||b[3]<k.box[0]||b[1]>k.box[4]||b[4]<k.box[1])continue;
    const L=M.lege(R.leer(),c.netze.get(t.id));let n=0,alle=0;for(let i=0;i<R.a.length;i++)if(R.a[i]){alle++;if(L.a[i])n++}if(alle&&n/alle>.5&&(b[5]>oben+1e-4||!wer&&b[5]>oben-.02&&(t.schichten.length>1||BODEN.test(t.name+' '+t.aufbau)))){oben=Math.max(oben,b[5]);wer=t}}
  return {z:Math.round(oben*1e4)/1e4,teil:wer};
};
/* → {werte, belege:{feld:{satz, teile:[…], hinweis}}, raeume:[{name, nr, flaeche, geschoss, hoehe}], offen:[Sätze]} in den Feldern von vorschriften-pruefen.js */
function haus(c){
  const w={},b={},offen=[],{modell}=c,g0=c.gelaende;if(!c.box)return {werte:w,belege:b,raeume:[],offen:['Im Modell steht kein Haus mit Geschossen.']};
  const innen=modell.raeume.filter(r=>!r.aussen&&!AUSSEN.test(r.name)&&!LUFT.test(r.name)),nachG=nach(innen,r=>r.geschoss);
  // Der oberste Aufenthaltsraum
  const kandidaten=innen.filter(r=>!KEIN_AUFENTHALT.test(r.name)&&c.masse.has(r.id)),oberste=[...c.geschosse].reverse().find(e=>kandidaten.some(r=>r.geschoss===e.id));
  if(oberste){
    const l=kandidaten.filter(r=>r.geschoss===oberste.id).map(r=>({r,f:bodenIm(c,r)})).filter(x=>x.f).sort((x,y)=>y.f.z-x.f.z),x=l[0];
    if(x&&g0){w.hoehe=Math.round((x.f.z-g0.mittel)*100)/100;b.hoehe={satz:'Fußboden «'+[x.r.nr,x.r.name].filter(Boolean).join(' ')+'» ('+oberste.name+') auf '+m(x.f.z)+', Gelände rundum im Mittel '+m(g0.mittel)+(g0.punkte?' ('+m(g0.tief)+' bis '+m(g0.hoch)+')':'')+'.',teile:[x.r.id],hinweis:x.f.teil?'':'Gemessen ab der Unterkante des Raums; ein Fußbodenaufbau ist dort nicht modelliert.'}}
    else if(x)offen.push('Der oberste Fußboden liegt auf '+m(x.f.z)+' über dem Nullpunkt. Wie hoch das über dem Gelände ist, sagt das Modell nicht: Es enthält kein Gelände.');
  }else offen.push(modell.raeume.length?'Kein Raum ist als Aufenthaltsraum zu erkennen.':'Das Modell enthält keine Räume.');
  // Die Brüstung, an die eine Leiter reichen muss: das am tiefsten sitzende Fenster des obersten Geschosses, durch das man hinauskommt (0,60 × 1,00 m)
  if(oberste&&g0){const x=modell.teile.filter(t=>t.art==='Fenster'&&t.geschoss===oberste.id&&c.masse.has(t.id)&&Math.min(t.breite||0,t.hoehe||0)>=.6&&Math.max(t.breite||0,t.hoehe||0)>=1).map(t=>({t,z:c.masse.get(t.id).box[2]})).sort((p,q)=>p.z-q.z)[0];if(x){w.bruestung=Math.round((x.z-g0.mittel)*100)/100;b.bruestung={satz:'Unterkante '+(x.t.name?'von «'+x.t.name+'»':'des untersten Fensters')+' ('+oberste.name+') auf '+m(x.z)+', im Rohbau.',teile:[x.t.id]}}}
  // Oberirdische Geschosse: Die Decke liegt im Mittel mehr als 1,40 m über dem Gelände. Was über dem obersten Raum liegt, ist meist ein Dachraum und zählt nicht.
  const oben=c.geschosse.filter(e=>(nachG.get(e.id)?.length||e.umriss)&&(g0?(e.naechstes??c.box[5])-g0.mittel>1.4:(e.naechstes===null?1.01:e.naechstes-c.versatz)>1)),letzt=oben.findLastIndex(e=>nachG.get(e.id)?.length);
  const zaehlt=letzt<0?(nachG.size?[]:oben):oben.slice(0,letzt+1);
  if(zaehlt.length){const drueber=letzt<0?[]:oben.slice(letzt+1);w.geschosse=zaehlt.length;b.geschosse={satz:und(zaehlt.map(e=>e.name))+(g0?'. Gezählt sind Geschosse, deren Decke mehr als 1,40 m über dem Gelände liegt.':'.'),teile:[],hinweis:drueber.length?'Ohne Räume im Modell und darum nicht mitgezählt: '+und(drueber.map(e=>e.name))+'.':''}}
  const gross=oben.filter(e=>e.bgf).sort((x,y)=>y.bgf-x.bgf)[0];if(gross){w.geschoss=Math.round(gross.bgf);b.geschoss={satz:'Umriss des Geschosses «'+gross.name+'», '+(gross.ausDecke?'Rand der Decke, weil die Außenwände nicht geschlossen sind':'Außenkante der Wände')+', auf 10 cm genau gemessen.',teile:[]}}
  if(g0){const hoch=Math.max(...c.modell.teile.filter(t=>c.masse.has(t.id)&&!c.verirrt.has(t.id)&&!['Technik','Möbel','Kamin'].includes(t.art)&&!istHilfe(t)).map(t=>c.masse.get(t.id).box[5]));w.bauhoehe=Math.round((hoch-g0.mittel)*100)/100;b.bauhoehe={satz:'Höchster Punkt des Hauses auf '+m(hoch)+', ohne Kamine und Technik.',teile:[]}}
  // Alles über der Erde zusammen: Hat das Haus nur eine Wohnung oder Einheit, ist das ihre Fläche.
  if(zaehlt.length&&zaehlt.every(e=>e.bgf)){w.oberirdisch=Math.round(sum(zaehlt,e=>e.bgf));b.oberirdisch={satz:'Umrisse von '+und(zaehlt.map(e=>e.name+' '+de(e.bgf,0)+' m²'))+'.',teile:[]}}
  const gar=innen.filter(r=>GARAGE.test(r.name)&&r.flaeche);if(gar.length){w.garage=Math.round(sum(gar,r=>r.flaeche)*10)/10;b.garage={satz:und(gar.map(r=>r.name))+', Netto.',teile:gar.map(r=>r.id)}}
  // Wohnungen: Zonen, in denen Räume zum Wohnen liegen
  const wohn=modell.zonen.map(z=>({z,l:modell.raeume.filter(r=>z.raeume.includes(r.id))})).filter(x=>x.l.some(r=>/wohn|küche|kochen|schlaf|zimmer/i.test(r.name)));
  if(wohn.length){w.wohnungen=w.einheiten=wohn.length;b.wohnungen={satz:und(wohn.slice(0,6).map(x=>x.z.name))+(wohn.length>6?' und '+(wohn.length-6)+' weitere':''),teile:wohn.flatMap(x=>x.l.map(r=>r.id))};const f=wohn.map(x=>({n:x.z.name,f:sum(x.l,r=>r.flaeche)})).sort((x,y)=>y.f-x.f)[0];if(f.f>0)b.wohnungen.satz+='. Die größte hat '+qm(f.f)+' Netto-Grundfläche.'}
  return {werte:w,belege:b,offen,raeume:raumbuch(c)};
}
/* Jeder Raum mit dem, was an ihm zu messen ist: [{id, nr, name, kategorie, geschoss, flaeche, aussen, aufenthalt, hoehe, schraeg, ueber, fenster, fensterTeile}] */
function raumbuch(c){
  const name=new Map(c.modell.geschosse.map(g=>[g.id,g.name]));return c.modell.raeume.map(r=>{
    const k=c.masse.get(r.id),aussen=!!r.aussen||AUSSEN.test(r.name),auf=!aussen&&!!r.name&&!KEIN_AUFENTHALT.test(r.name),h=k?hoehen(c,r):null,l=k&&auf?licht(c,r):null;
    return {id:r.id,nr:r.nr,name:r.name,kategorie:r.kategorie||'',geschoss:name.get(r.geschoss)||'',flaeche:r.flaeche??(k?Math.round(k.unten*100)/100:null),aussen,aufenthalt:auf,hoehe:h?.mitte??r.hoehe??null,schraeg:!!h?.schraeg,ueber:h?.ueber||null,fenster:l?l.fenster:null,fensterTeile:l?l.teile:[]};
  });
}
/* Lichte Höhen eines Raums: über jedem Viertelmeter seines Grundrisses die nächste Fläche über dem Fußboden. → {mitte, schraeg, ueber: {2.2: Anteil, …}} oder null.
   Bei schrägen Decken zählt der Anteil der Fläche, die wenigstens 1,50 m hoch ist; so rechnen es die Bauordnungen. */
const STUFEN=[2.1,2.2,2.3,2.4];
function hoehen(c,r){
  const k=c.masse.get(r.id),d=c.netze.get(r.id);if(!k||!d)return null;const f=bodenIm(c,r).z,R=M.raster(k.box[0],k.box[1],k.box[3],k.box[4],.25,.05);M.lege(R,M.grundriss(d,-1));const H=new Float32Array(R.a.length).fill(k.box[5]-f);
  for(const t of c.modell.teile){
    if(!['Decke','Bekleidung','Dach','Bodenplatte'].includes(t.art))continue;const b=c.masse.get(t.id)?.box;if(!b||b[5]<f+1.2||b[2]>k.box[5]+.05||b[0]>k.box[3]||b[3]<k.box[0]||b[1]>k.box[4]||b[4]<k.box[1])continue;
    const n=c.netze.get(t.id);for(let i=0;i<n.length;i+=9)if(Math.max(n[i+2],n[i+5],n[i+8])>f+1.2)M.felder(R,n,i,(x,z)=>{if(z>f+1.2&&z-f<H[x])H[x]=z-f});
  }
  const l=[];for(let i=0;i<H.length;i++)if(R.a[i])l.push(H[i]);if(!l.length)return null;l.sort((x,y)=>x-y);const q=p=>Math.round(l[Math.min(l.length-1,Math.floor(p*l.length))]*1e3)/1e3,hoch=l.filter(x=>x>=1.5-.004);
  return {mitte:q(.5),schraeg:q(.9)-q(.1)>.05,ueber:Object.fromEntries(STUFEN.map(h=>[h,hoch.length?Math.round(hoch.filter(x=>x>=h-.004).length/hoch.length*100)/100:0]))};
}
const lichte=(c,r)=>hoehen(c,r)?.mitte??r.hoehe??null;

/* ---------- Prüfen ---------- */
const HILFE_SEITE='kostenberechnung-hilfe.html#';
/* pruefe(c) → [{id, gruppe, stufe, titel, satz, hilfe, teile:[id …], je:[{text, teile}]}]
     stufe  'fehler' verfälscht Mengen oder Maße · 'pruefen' bitte ansehen · 'hinweis' gut zu wissen */
function pruefe(c){
  const {modell,masse}=c,out=[],neu=(id,gruppe,stufe,titel,satz,teile,mehr={})=>out.push({id,gruppe,stufe,titel,satz,teile:[...new Set(teile)],je:mehr.je||[],hilfe:mehr.hilfe?HILFE_SEITE+mehr.hilfe:''}),name=t=>t.name||t.art,g=id=>modell.geschosse.find(x=>x.id===id)?.name||'ohne Geschoss';
  const teile=modell.teile.filter(t=>!t.von||!c.nach.get(t.von)),bau=teile.filter(t=>!OHNE_KG.has(t.art)&&!istHilfe(t)&&!(t.art==='Sonstiges'&&!t.kg)),mitKg=modell.teile.filter(t=>t.kg),system=[...new Set(modell.teile.flatMap(t=>Object.keys(t.klassen)))];
  // ----- Was der Export mitgibt
  const kgFehlt=bau.length>0&&!mitKg.length;
  if(kgFehlt)neu('kg-keine','Kostengruppen','fehler','Keine Kostengruppen in der Datei',(system.length?'Klassifiziert ist nur nach '+und(system.map(x=>'«'+x+'»'))+'. ':'')+'Entweder sind die Bauteile nicht nach «DIN 276:2018-12 (TBA)» klassifiziert, oder der Übersetzer schreibt die Klassifizierung nicht mit.',[],{hilfe:'ac-einrichten'});
  if(!modell.raeume.length)neu('raum-keine','Räume','pruefen','Keine Räume in der Datei','Ohne Räume fehlen Flächen, Raumhöhen und das oberste Geschoss mit Aufenthaltsräumen.',[],{hilfe:'ac-flaechen'});
  if(!c.gelaende)neu('gelaende-keins','Export','pruefen','Kein Gelände im Modell','Gebäudeklasse und Höhe messen ab der Geländeoberfläche. Das Gelände als Freifläche modellieren und mit ausgeben.',[],{});
  // ----- Kostengruppen
  if(!kgFehlt){
    const ohne=bau.filter(t=>!t.kg&&!modell.teile.some(x=>x.von===t.id&&x.kg));if(ohne.length)neu('kg-ohne','Kostengruppen','fehler',anz(ohne.length,'Bauteil ohne Kostengruppe','Bauteile ohne Kostengruppe'),jeArt(ohne)+(ohne.length===1?'. Es fehlt':'. Sie fehlen')+' in den Mengen.',ohne.map(t=>t.id),{hilfe:'ac-zuordnung',je:[...nach(ohne,t=>t.art)].map(([a,l])=>({text:wieviele(a,l.length),teile:l.map(t=>t.id)}))});
    const falsch=mitKg.filter(t=>{if(c.verirrt.has(t.id))return false;const l=kgErlaubt(t,c);return l&&!l.includes(t.kg)});if(falsch.length)neu('kg-falsch','Kostengruppen','fehler',anz(falsch.length,'Bauteil mit unpassender Kostengruppe','Bauteile mit unpassender Kostengruppe'),'Nach der Tabelle des Büros '+(falsch.length===1?'gehört es':'gehören sie')+' woanders hin.',falsch.map(t=>t.id),{hilfe:'ac-zuordnung',je:[...nach(falsch,t=>t.art+'|'+t.kg+'|'+(kgVorschlag(t,c)||'?'))].map(([k,l])=>{const [a,ist,soll]=k.split('|'),au=draussen(l[0].in?c.nach.get(l[0].in)||l[0]:l[0],c.lage);return {text:wieviele(a,l.length)+(au===true?' außen':au===false?' innen':'')+': KG '+ist+(soll!=='?'?', erwartet '+soll:''),teile:l.map(t=>t.id)}})});
    const doppelt=mitKg.filter(t=>t.von&&c.nach.get(t.von)?.kg);if(doppelt.length)neu('kg-doppelt','Kostengruppen','fehler','Ganzes und Teile klassifiziert',anz(doppelt.length,'Teil trägt','Teile tragen')+' eine Kostengruppe, und das Bauteil, zu dem sie gehören, auch. Ihre Mengen zählen doppelt.',doppelt.map(t=>t.id),{hilfe:'ac-regeln'});
  }
  // ----- Bauteiltyp
  const schichtig=t=>['Wand','Decke','Dach','Bodenplatte','Bekleidung'].includes(t.art),typen=mitKg.filter(schichtig),ohneTyp=typen.filter(t=>!t.bauteiltyp);
  if(typen.length&&ohneTyp.length)neu('typ-ohne','Bauteiltyp',ohneTyp.length===typen.length?'pruefen':'fehler',ohneTyp.length===typen.length?'Kein Bauteil hat einen Bauteiltyp':anz(ohneTyp.length,'Bauteil ohne Bauteiltyp','Bauteile ohne Bauteiltyp'),jeArt(ohneTyp)+'. Ohne ihn findet die Kostenberechnung das Rezept nicht.',ohneTyp.map(t=>t.id),{hilfe:'ac-regeln',je:[...nach(ohneTyp,t=>t.aufbau||'ohne Aufbau')].sort((a,b)=>b[1].length-a[1].length).slice(0,12).map(([a,l])=>({text:a+': '+jeArt(l),teile:l.map(t=>t.id)}))});
  const bild=t=>(t.schichten||[]).map(x=>x.stoff+(x.dicke===null?'':' '+de(x.dicke*100,1))).join(' + ')||t.aufbau,mitTyp=modell.teile.filter(t=>t.bauteiltyp&&schichtig(t)&&bild(t)),mehrere=[...nach(mitTyp,t=>t.bauteiltyp)].map(([k,l])=>[k,nach(l,bild)]).filter(([,x])=>x.size>1);
  if(mehrere.length)neu('typ-mehrere','Bauteiltyp','fehler',anz(mehrere.length,'Code mit verschiedenen Aufbauten','Codes mit verschiedenen Aufbauten'),'Gleicher Code heißt gleicher Aufbau. Sonst rechnet das Rezept mit den falschen Schichten.',mehrere.flatMap(([,x])=>[...x.values()].flat().map(t=>t.id)),{hilfe:'ac-regeln',je:mehrere.flatMap(([k,x])=>[...x].map(([a,l])=>({text:k+': '+a+' ('+l.length+')',teile:l.map(t=>t.id)}))).slice(0,24)});
  const codes=[...nach(mitTyp.filter(t=>t.schichten.length>1),t=>t.kg+'|'+bild(t))].map(([k,l])=>[k,nach(l,t=>t.bauteiltyp)]).filter(([,x])=>x.size>1);
  if(codes.length)neu('typ-codes','Bauteiltyp','hinweis',anz(codes.length,'Aufbau mit mehreren Codes','Aufbauten mit mehreren Codes'),'Derselbe Aufbau steht unter verschiedenen Codes und damit in der Kostenberechnung getrennt.',codes.flatMap(([,x])=>[...x.values()].flat().map(t=>t.id)),{hilfe:'ac-regeln',je:codes.map(([k,x])=>({text:k.split('|')[1].slice(0,90)+': '+[...x.keys()].join(', '),teile:[...x.values()].flat().map(t=>t.id)})).slice(0,12)});
  // ----- Modell
  const mitK=teile.filter(t=>masse.has(t.id)&&!['Technik','Möbel'].includes(t.art)),gleich=[...nach(mitK,t=>t.art+'|'+masse.get(t.id).box.map(x=>Math.round(x*200)).join('|')+'|'+Math.round(masse.get(t.id).volumen*500))].filter(([,l])=>l.length>1&&masse.get(l[0].id).volumen>1e-4);
  if(gleich.length){const l=gleich.flatMap(([,x])=>x.slice(1));neu('doppelt','Modell','fehler',anz(l.length,'Bauteil liegt doppelt','Bauteile liegen doppelt'),'Genau an derselben Stelle steht noch einmal das gleiche: '+jeArt(l)+'. Die Mengen zählen doppelt.',gleich.flatMap(([,x])=>x.map(t=>t.id)),{je:gleich.slice(0,20).map(([,x])=>({text:x.length+' × '+name(x[0])+' ('+g(x[0].geschoss)+')',teile:x.map(t=>t.id)}))})}
  // Decken derselben Lage, die sich überdecken
  const lagen=nach(mitK.filter(t=>['Decke','Bodenplatte'].includes(t.art)&&!gleich.some(([,x])=>x.includes(t))),t=>Math.round(masse.get(t.id).box[5]*50)+'|'+Math.round((masse.get(t.id).box[5]-masse.get(t.id).box[2])*20)),ueber=[];
  for(const l of lagen.values())if(l.length>1&&l.length<200&&c.box)for(const x of M.ueberdeckt(l.map(t=>({id:t.id,d:M.grundriss(c.netze.get(t.id))})),c.box,{f:.1,ab:.5}))ueber.push(x);
  if(ueber.length)neu('ueberdeckt','Modell','fehler','Decken überdecken sich auf '+qm(sum(ueber,x=>x.flaeche)),'In derselben Höhe liegen Decken übereinander; ihre Fläche zählt doppelt.',ueber.flatMap(x=>[x.a,x.b]),{je:ueber.slice(0,15).map(x=>({text:name(c.nach.get(x.a))+' und '+name(c.nach.get(x.b))+': '+qm(x.flaeche),teile:[x.a,x.b]}))});
  // Wände, die knapp an einer Decke vorbei enden
  const eben=t=>{const b=masse.get(t.id).box;return ['Decke','Bodenplatte'].includes(t.art)||t.art==='Dach'&&b[5]-b[2]<.6},platten=mitK.filter(t=>eben(t)&&masse.get(t.id).oben>1),knapp=[];
  for(const t of mitK.filter(t=>t.art==='Wand'&&!BODEN.test(t.name))){
    const b=masse.get(t.id).box,x=M.mitte(b);let best=null;for(const p of platten){const q=masse.get(p.id).box;if(q[0]>x[0]+.3||q[3]<x[0]-.3||q[1]>x[1]+.3||q[4]<x[1]-.3)continue;for(const [z,wo] of [[q[2],'unter'],[q[5],'oben']]){const d=b[5]-z;if(best===null||Math.abs(d)<Math.abs(best.d))best={d,p,wo}}}
    if(best&&Math.abs(best.d)>=.004&&Math.abs(best.d)<=.08)knapp.push({t,...best});
  }
  if(knapp.length)neu('knapp','Modell','pruefen',anz(knapp.length,'Wand endet knapp neben der Decke','Wände enden knapp neben der Decke'),'Zwischen Oberkante Wand und der nächsten Rohdecke bleiben Fugen oder Überstände von wenigen Zentimetern. Meist ist die Wand nicht mit dem Geschoss verknüpft.',knapp.map(x=>x.t.id),{hilfe:'ac-modellieren',je:[...nach(knapp,x=>(x.d>0?'ragt '+cm(x.d)+' über die ':'endet '+cm(-x.d)+' unter der ')+(x.wo==='oben'?'Oberkante':'Unterkante')+' der Decke')].sort((a,b)=>b[1].length-a[1].length).slice(0,12).map(([k,l])=>({text:anz(l.length,'Wand','Wände')+' '+k.replace(/^ragt/,l.length===1?'ragt':'ragen').replace(/^endet/,l.length===1?'endet':'enden'),teile:l.map(x=>x.t.id)}))});
  // Rohdecke mit Schichten: der Aufbau gehört in ein eigenes Element
  const roh=mitKg.filter(t=>['351','322','361'].includes(t.kg)&&['Decke','Bodenplatte'].includes(t.art)&&t.schichten.length>1);
  if(roh.length)neu('rohdecke','Modell','pruefen',anz(roh.length,'Rohdecke mit mehreren Schichten','Rohdecken mit mehreren Schichten'),'Die Rohdecke ist einschichtig; Fußbodenaufbau und abgehängte Decke sind eigene Elemente mit eigener Kostengruppe.',roh.map(t=>t.id),{hilfe:'ac-modellieren',je:[...nach(roh,bild)].slice(0,8).map(([k,l])=>({text:k+' ('+l.length+')',teile:l.map(t=>t.id)}))});
  // Im falschen Geschoss
  const hoehen=c.geschosse,falschG=mitK.filter(t=>{if(!['Wand','Stütze','Tür','Fenster','Decke','Träger'].includes(t.art))return false;const e=hoehen.find(x=>x.id===t.geschoss);if(!e||e.naechstes===null)return false;const b=masse.get(t.id).box;return b[2]>e.naechstes-.2&&!(t.art==='Decke'&&b[2]<e.naechstes+.6)||b[5]<e.hoehe-1.2});
  if(falschG.length)neu('geschoss','Modell','pruefen',anz(falschG.length,'Bauteil steht in einem anderen Geschoss','Bauteile stehen in einem anderen Geschoss')+', als es sagt'.replace('es sagt',falschG.length===1?'es angibt':'sie angeben'),'Auswertungen je Geschoss stimmen damit nicht.',falschG.map(t=>t.id),{hilfe:'ac-modellieren',je:[...nach(falschG,t=>{const z=masse.get(t.id).box[2],ist=[...hoehen].reverse().find(x=>x.hoehe<=z+.3);return g(t.geschoss)+' statt '+(ist?.name||'?')})].map(([k,l])=>({text:'Zugeordnet '+k+': '+jeArt(l),teile:l.map(t=>t.id)})).slice(0,12)});
  // Außen oder innen: die Angabe gegen die Lage im Grundriss
  const seite=modell.teile.filter(t=>t.art==='Wand'&&t.aussen!==null&&c.lage.has(t.id)&&c.lage.get(t.id)!==t.aussen);if(seite.length)neu('lage','Modell',seite.every(t=>t.kg)?'hinweis':'pruefen',anz(seite.length,'Wand steht nicht dort, wo sie es angibt','Wände stehen nicht dort, wo sie es angeben'),'Die Eigenschaft «Lage» sagt innen, die Wand steht außen, oder umgekehrt.'+(seite.every(t=>t.kg)?' Die Kostengruppen sind eingetragen und davon nicht betroffen.':' Davon hängt die Kostengruppe ab.'),seite.map(t=>t.id),{hilfe:'ac-zuordnung',je:[...nach(seite,t=>t.aussen?'als außen angegeben, steht innen':'als innen angegeben, steht außen')].map(([k,l])=>({text:wieviele('Wand',l.length)+' '+k.replace('steht',l.length===1?'steht':'stehen'),teile:l.map(t=>t.id)}))});
  // Verirrt, ohne Körper, Abbruch
  if(c.verirrt.size)neu('verirrt','Modell','pruefen',anz(c.verirrt.size,'Bauteil liegt weit neben dem Haus','Bauteile liegen weit neben dem Haus'),jeArt([...c.verirrt].map(id=>c.nach.get(id)))+'. Meist vergessene Kopien; sie zählen in den Mengen mit.',[...c.verirrt]);
  const leer=bau.filter(t=>masse.has(t.id)&&masse.get(t.id).volumen<1e-5&&!['Bekleidung','Geländer'].includes(t.art));if(leer.length)neu('leer','Modell','pruefen',anz(leer.length,'Bauteil ohne Rauminhalt','Bauteile ohne Rauminhalt'),jeArt(leer)+'. Ihre Körper sind flach oder offen.',leer.map(t=>t.id));
  const ab=modell.teile.filter(t=>/abbruch|abzubrechen|demoli/i.test(t.umbau));if(ab.length)neu('abbruch','Modell','hinweis',anz(ab.length,'Bauteil auf «Abbruch»','Bauteile auf «Abbruch»'),jeArt(ab)+'. In den Mengen für den Neubau zählen sie nicht mit.',ab.map(t=>t.id),{hilfe:'ac-auswertungen'});
  // ----- Räume
  const raeume=modell.raeume,rn=r=>[r.nr,r.name].filter((x,i,l)=>x&&l.indexOf(x)===i).join(' ')||'Raum ohne Namen';
  if(raeume.length){
    const namenlos=raeume.filter(r=>!r.name||/^(?:raum|zone|room|unbenannt)?\s*\d*$/i.test(r.name));if(namenlos.length)neu('raum-name','Räume','hinweis',anz(namenlos.length,'Raum ohne Namen','Räume ohne Namen'),'Der Name sagt dem Office, was ein Aufenthaltsraum ist.',namenlos.map(r=>r.id));
    const nrn=[...nach(raeume.filter(r=>r.nr),r=>r.nr)].filter(([,l])=>l.length>1);if(nrn.length)neu('raum-nummer','Räume','pruefen',anz(nrn.length,'Raumnummer kommt mehrfach vor','Raumnummern kommen mehrfach vor'),und(nrn.slice(0,6).map(([k,l])=>'«'+k+'» ('+l.length+'×)'))+(nrn.length>6?' und weitere':'')+'.',nrn.flatMap(([,l])=>l.map(r=>r.id)),{je:nrn.slice(0,20).map(([k,l])=>({text:k+': '+l.map(r=>r.name+' ('+g(r.geschoss)+')').join(', '),teile:l.map(r=>r.id)}))});
    const kat=raeume.filter(r=>!r.kategorie);if(kat.length&&kat.length<raeume.length)neu('raum-kategorie','Räume','hinweis',anz(kat.length,'Raum ohne Kategorie','Räume ohne Kategorie'),'Für die Flächen nach DIN 277 braucht jeder Raum seine Kategorie.',kat.map(r=>r.id),{hilfe:'ac-flaechen'});
    const gemessen=raeume.filter(r=>c.netze.has(r.id)),doppel=[];for(const l of nach(gemessen,r=>r.geschoss).values()){if(l.length<2||!c.box)continue;for(const x of M.ueberdeckt(l.map(r=>({id:r.id,d:M.grundriss(c.netze.get(r.id),-1)})),c.box,{f:.1,ab:.6})){const [p,q]=[masse.get(x.a).box,masse.get(x.b).box];if(Math.min(p[5],q[5])-Math.max(p[2],q[2])>.5)doppel.push(x)}}
    if(doppel.length)neu('raum-doppelt','Räume','fehler','Räume überdecken sich auf '+qm(sum(doppel,x=>x.flaeche)),'Diese Fläche steht in zwei Räumen und zählt doppelt.',doppel.flatMap(x=>[x.a,x.b]),{je:doppel.slice(0,12).map(x=>({text:rn(raeume.find(r=>r.id===x.a))+' und '+rn(raeume.find(r=>r.id===x.b))+': '+qm(x.flaeche),teile:[x.a,x.b]}))});
    // Fläche im Umriss, die zu keinem Raum gehört
    const frei=[];for(const e of c.geschosse){if(!e.umriss||e.raeume.length<3||e.raeume.some(r=>!c.netze.has(r.id)))continue;const U=e.umriss,L={...U,a:new Uint8Array(U.a.length)};for(const r of e.raeume)if(c.netze.has(r.id))M.lege(L,c.netze.get(r.id));for(const t of e.teile)if(['Wand','Fassade','Fenster','Tür','Stütze','Platte','Stab','Kamin','Treppe','Treppenlauf'].includes(t.art))M.lege(L,c.netze.get(t.id));
      // Nur Flecken, in denen ein Quadrat von einem Meter Platz hat
      const n=Math.max(2,Math.round(1/U.f)),b=U.b,I=new Int32Array(U.a.length);let f=0;for(let j=0;j<U.h;j++)for(let i=0;i<b;i++){const k=j*b+i;I[k]=(U.a[k]&&!L.a[k]?1:0)&&(i&&j?Math.min(I[k-1],I[k-b],I[k-b-1])+1:1);if(I[k]>=n)f=Math.max(f,I[k])}
      if(f){const rein=new Uint8Array(U.a.length);for(let k=0;k<I.length;k++)if(I[k]>=n)for(let y=0;y<I[k];y++)for(let x=0;x<I[k];x++)rein[k-x-y*b]=1;let q=0;for(const x of rein)q+=x;q*=U.f*U.f;if(q>=2)frei.push({e,q})}}
    if(frei.length)neu('raum-luecke','Räume','pruefen',qm(sum(frei,x=>x.q))+' gehören zu keinem Raum',und(frei.map(x=>x.e.name+' '+qm(x.q)))+'. Schächte und Lufträume dürfen das sein.',[],{hilfe:'ac-flaechen'});
  }
  return reihe(out);
}
const RANG=Object.freeze({fehler:0,pruefen:1,hinweis:2}),reihe=l=>[...l].sort((a,b)=>RANG[a.stufe]-RANG[b.stufe]);
/* Die Aufenthaltsräume gegen die Bauordnung: raeume aus raumbuch(), regeln {hoehe:{wert, ref}, dach:{wert, ref}, fenster:{teil, ref}} aus den Werten des Landes.
   Ohne Regel keine Aussage: In kleinen Wohnhäusern ist die Höhe in manchen Ländern frei. */
function raumPruefung(raeume,regeln={}){
  const out=[],rn=r=>[r.nr,r.name].filter((x,i,l)=>x&&l.indexOf(x)===i).join(' ')||'Raum ohne Namen',auf=raeume.filter(r=>r.aufenthalt),{hoehe,dach,fenster}=regeln,neu=(id,titel,satz,l,text)=>out.push({id,gruppe:'Baurecht',stufe:'pruefen',titel,satz,teile:[...new Set(l.flatMap(r=>[r.id,...(id==='raum-licht'?r.fensterTeile:[])]))],je:l.slice(0,40).map(r=>({text:rn(r)+': '+text(r),teile:[r.id,...(id==='raum-licht'?r.fensterTeile:[])]})),hilfe:''});
  if(hoehe?.wert){const l=auf.filter(r=>!r.schraeg&&r.hoehe!==null&&r.hoehe>1.2&&r.hoehe<hoehe.wert-.004);if(l.length)neu('raum-hoehe',anz(l.length,'Aufenthaltsraum ist niedriger','Aufenthaltsräume sind niedriger')+' als '+m(hoehe.wert),'Lichte Höhe nach '+hoehe.ref+', gemessen vom Fußboden bis zur nächsten Decke.',l,r=>m(r.hoehe))}
  if(dach?.wert){const l=auf.filter(r=>r.schraeg&&r.ueber&&(r.ueber[dach.wert]??1)<.5);if(l.length)neu('raum-dach',anz(l.length,'Raum mit schräger Decke ist','Räume mit schräger Decke sind')+' zu niedrig','Nach '+dach.ref+' muss die Hälfte der Fläche '+m(dach.wert)+' hoch sein; was unter 1,50 m liegt, zählt nicht mit.',l,r=>Math.round(r.ueber[dach.wert]*100)+' % der Fläche')}
  if(fenster?.teil){const l=auf.filter(r=>r.fenster!==null&&r.flaeche&&r.fenster<r.flaeche/fenster.teil-.02);if(l.length)neu('raum-licht',anz(l.length,'Aufenthaltsraum hat','Aufenthaltsräume haben')+' weniger Fensterfläche als 1/'+fenster.teil,'Verlangt nach '+fenster.ref+'. Gezählt ist die Öffnung im Rohbau; der Rahmen zieht davon noch ab.',l,r=>de(r.fenster)+' m² Fenster für '+qm(r.flaeche)+(r.fensterTeile.length?'':', keines gefunden'))}
  return out;
}
// Die Fenster eines Raums: aus den Raumgrenzen der Datei, sonst die, hinter denen der Raum liegt
function licht(c,r){
  const k=c.masse.get(r.id),l=new Set(r.grenzen.map(id=>c.nach.get(id)).filter(t=>t&&(t.art==='Fenster'||t.art==='Tür')).map(t=>t.id)),R=M.raster(k.box[0],k.box[1],k.box[3],k.box[4],.1,.8);M.lege(R,c.netze.get(r.id));
  for(const t of c.modell.teile){if(l.has(t.id)||t.art!=='Fenster'&&t.art!=='Tür')continue;const b=c.masse.get(t.id)?.box;if(!b||b[5]<k.box[2]+.3||b[2]>k.box[5]-.1)continue;const x=M.mitte(b),w=t.in?c.masse.get(t.in):null,ri=(w?w.richtung:b[3]-b[0]<b[4]-b[1]?0:90)*Math.PI/180;for(const d of [.45,-.45,.65,-.65]){const f=R.feld(x[0]+Math.cos(ri)*d,x[1]+Math.sin(ri)*d);if(f>=0&&R.a[f]){l.add(t.id);break}}}
  const aussen=[...l].map(id=>c.nach.get(id)).filter(t=>{const w=t.in?c.nach.get(t.in):null,a=w?draussen(w,c.lage):t.aussen;return a!==false&&(t.art==='Fenster'||/fenster|terrass|balkon|glas/i.test(t.name+' '+t.aufbau))});
  return {flaeche:r.flaeche??k.unten,fenster:Math.round(sum(aussen,t=>t.breite&&t.hoehe?t.breite*t.hoehe:c.masse.get(t.id)?.seite||0)*100)/100,teile:aussen.map(t=>t.id)};
}

/* ---------- Mengen in den Spalten der Archicad-Auswertung ---------- */
const KOPF=Object.freeze(['KG','Bauteiltyp','Aufbau','Elementtyp','Geschoss','Element-ID','Eindeutige ID','Anzahl','Fläche','Länge','Volumen']);
/* → {zeilen:[KOPF, …], teile:[id je Zeile], geraten:[id …], gezaehlt, vorgeschlagen, ohne:[id …]}  vorschlag: Bauteile ohne Kostengruppe bekommen die der Tabelle des Büros */
function auswertung(c,{vorschlag=true}={}){
  const z=[[...KOPF]],ohne=[],ids=[],geraten=[];const k3=x=>x===null||x===undefined||!(x>0)?'':String(Math.round(x*1e3)/1e3),geschoss=new Map(c.modell.geschosse.map(g=>[g.id,g.name]));
  const teile=c.modell.teile.filter(t=>!/abbruch|abzubrechen|demoli/i.test(t.umbau)&&!OHNE_KG.has(t.art)&&!istHilfe(t));
  for(const t of teile){
    if(t.von&&c.nach.get(t.von)&&(c.nach.get(t.von).kg||!t.kg))continue;if(!t.kg&&teile.some(x=>x.von===t.id&&x.kg))continue;
    let kg=t.kg;if(!kg&&vorschlag){kg=kgVorschlag(t,c);if(kg)geraten.push(t.id)}if(!kg){ohne.push(t.id);continue}ids.push(t.id);
    const k=c.masse.get(t.id),n=t.mengen,stab=['Träger','Stütze','Stab','Pfahl','Geländer'].includes(t.art);
    const flaeche=t.art==='Fenster'||t.art==='Tür'?(t.breite&&t.hoehe?t.breite*t.hoehe:null):t.art==='Wand'?n.flaeche??k?.seite:stab||['Treppe','Treppenlauf','Aufzug','Fundament'].includes(t.art)?null:t.art==='Dach'?k?.flaecheOben??n.flaeche:n.flaeche??k?.oben;
    const laenge=stab?(k?Math.max(k.laenge,k.dicke,k.box[5]-k.box[2]):n.laenge):t.art==='Wand'?n.laenge??k?.laenge:null;
    z.push([kg,t.bauteiltyp,t.aufbau,t.art,geschoss.get(t.geschoss)||'',t.name,t.kennung||t.guid,'1',k3(flaeche),k3(laenge),k3(n.volumen??(k?.geschlossen===false?null:k?.volumen))]);
  }
  return {zeilen:z,teile:ids,geraten,gezaehlt:z.length-1,vorgeschlagen:geraten.length,ohne};
}
/* Dieselben Zeilen, zusammengefasst: [{kg, art, typ, aufbau, n, f, l, v, teile:[id …], geraten}] nach Kostengruppe, darin die größten zuerst */
function gruppen(mengen){
  const g=new Map(),raten=new Set(mengen.geraten),zahl=x=>Number(x)||0;mengen.zeilen.slice(1).forEach((z,i)=>{const [kg,typ,aufbau,art]=z,k=[kg,art,typ,aufbau].join('|');let e=g.get(k);if(!e)g.set(k,e={kg,art,typ,aufbau,n:0,f:0,l:0,v:0,teile:[],geraten:0});e.n++;e.f+=zahl(z[8]);e.l+=zahl(z[9]);e.v+=zahl(z[10]);e.teile.push(mengen.teile[i]);if(raten.has(mengen.teile[i]))e.geraten++});
  const r2=x=>Math.round(x*100)/100;return [...g.values()].map(e=>({...e,f:r2(e.f),l:r2(e.l),v:r2(e.v)})).sort((a,b)=>a.kg<b.kg?-1:a.kg>b.kg?1:b.f+b.l+b.v-a.f-a.l-a.v);
}
/* Was vom Modell beim Projekt steht (office_projekt_angaben, Schlüssel «haus_modell»): die Maße für «Baurecht», die Räume und die Mengen für die Assistenten.
   Die Zeile fasst 12.000 Zeichen; ist das Haus groß, fallen zuerst kleine Räume und Mengen weg. */
// So lang wird ein Wert als jsonb geschrieben: mit einem Leerzeichen nach jedem Komma und Doppelpunkt. Danach misst die Datenbank.
const alsJsonb=v=>Array.isArray(v)?'['+v.map(alsJsonb).join(', ')+']':v&&typeof v==='object'?'{'+Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>JSON.stringify(k)+': '+alsJsonb(x)).join(', ')+'}':JSON.stringify(v??null),platz=v=>new TextEncoder().encode(alsJsonb(v)).length;
// Kurze Kennung eines Bauteils oder Raums, aus seiner Eindeutigen ID in Archicad: sechs, sieben Zeichen, die in jedem Stand dieselben sind
function kurz(t){const k=s(t?.kennung||t?.guid);let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
const PLATZ=11800,VERSION='modell-1';
function steckbrief({id,name,ergebnis,heute,haus=''}){
  const {modell,haus:h,mengen,befunde}=ergebnis,k=(x,n)=>s(x).slice(0,n),satz=Object.fromEntries(Object.entries(h.belege).map(([f,b])=>[f,k([b.satz,b.hinweis].filter(Boolean).join(' '),260)])),zaehle=st=>befunde.filter(b=>b.stufe===st&&!b.gewollt).length;
  // Kategorie und Zonen eines Raums («Öffentlich») stehen einmal in raumarten; der Raum nennt nur die Stelle.
  const raumarten=[],artVon=r=>{const t=k([r.kategorie,...(modell.raeume.find(x=>x.id===r.id)?.zonen||[])].filter(Boolean).join(' · '),60);if(!t)return {};let i=raumarten.indexOf(t);if(i<0)i=raumarten.push(t)-1;return {c:i}};
  const raeume=h.raeume.filter(r=>r.flaeche>0).sort((a,b)=>b.flaeche-a.flaeche).map(r=>({n:k(r.name,40),nr:k(r.nr,12),q:Math.round(r.flaeche*10)/10,g:k(r.geschoss,24),h:r.hoehe?Math.round(r.hoehe*100)/100:0,...(r.aussen?{a:1}:{}),...artVon(r)})),l=new Map();
  for(const x of gruppen(mengen)){const q=[x.kg,x.art,x.typ].join('|'),e=l.get(q);if(!e)l.set(q,{kg:x.kg,art:x.art,typ:k(x.typ,24),n:x.n,f:x.f,l:x.l,v:x.v});else{e.n+=x.n;e.f+=x.f;e.l+=x.l;e.v+=x.v}}
  const r1=x=>Math.round(x*10)/10,w={version:VERSION,id,name:k(name,160),geschrieben:k(modell.datei.erstellt,19),gemessen:heute,haus:k(haus,80),werte:h.werte,belege:satz,offen:h.offen.map(x=>k(x,240)).slice(0,6),zahlen:{bauteile:modell.teile.length,raeume:modell.raeume.length,fehler:zaehle('fehler'),pruefen:zaehle('pruefen')},...(raumarten.length?{raumarten}:{}),raeume,mengen:[...l.values()].map(x=>({...x,f:r1(x.f),l:r1(x.l),v:r1(x.v)}))};
  while(platz(w)>PLATZ&&(w.raeume.length>10||w.mengen.length>10)){if(w.raeume.length>=w.mengen.length)w.raeume=w.raeume.slice(0,Math.floor(w.raeume.length*.85));else w.mengen=[...w.mengen].sort((a,b)=>b.f+b.v-a.f-a.v).slice(0,Math.floor(w.mengen.length*.85)).sort((a,b)=>a.kg<b.kg?-1:1)}
  return w;
}

/* ---------- Zwei Stände ---------- */
/* Über die Kennung, die Archicad einem Bauteil gibt. → {neu:[t], weg:[t], anders:[{alt, neu, was:[…]}], gleich, raeume:{neu, weg, anders}} */
function vergleiche(a,b){
  const schluessel=t=>t.kennung||t.guid,lage=(c,t)=>c.masse.get(t.id)?.box,A=new Map(a.modell.teile.map(t=>[schluessel(t),t])),r={neu:[],weg:[],anders:[],gleich:0,raeume:{neu:[],weg:[],anders:[]}};
  for(const t of b.modell.teile){
    const v=A.get(schluessel(t));if(!v){r.neu.push(t);continue}A.delete(schluessel(t));const was=[],p=lage(a,v),q=lage(b,t),vp=a.masse.get(v.id)?.volumen,vq=b.masse.get(t.id)?.volumen;
    if(p&&q){const d=Math.hypot((q[0]+q[3]-p[0]-p[3])/2,(q[1]+q[4]-p[1]-p[4])/2,(q[2]+q[5]-p[2]-p[5])/2),g=[0,1,2].some(i=>Math.abs(q[i+3]-q[i]-(p[i+3]-p[i]))>.004)||Math.abs(vq-vp)>Math.max(.002,vp*.002);if(g)was.push('Maße');else if(d>.004)was.push('verschoben um '+(d<1?cm(d):m(d)))}
    if((v.aufbau||'')!==(t.aufbau||''))was.push('Aufbau');if(v.kg!==t.kg)was.push('Kostengruppe '+(v.kg||'ohne')+' → '+(t.kg||'ohne'));if(v.bauteiltyp!==t.bauteiltyp)was.push('Bauteiltyp');if(v.art!==t.art)was.push(v.art+' → '+t.art);
    if(was.length)r.anders.push({alt:v,neu:t,was});else r.gleich++;
  }
  r.weg=[...A.values()];
  const RA=new Map(a.modell.raeume.map(x=>[schluessel(x),x]));for(const x of b.modell.raeume){const v=RA.get(schluessel(x));if(!v){r.raeume.neu.push(x);continue}RA.delete(schluessel(x));const was=[];if(v.name!==x.name)was.push('heißt jetzt '+x.name);if(v.flaeche!==null&&x.flaeche!==null&&Math.abs(v.flaeche-x.flaeche)>.05)was.push(qm(v.flaeche)+' → '+qm(x.flaeche));if(was.length)r.raeume.anders.push({alt:v,neu:x,was})}r.raeume.weg=[...RA.values()];
  return r;
}
return Object.freeze({VERSION,PLATZ,kurz,platz,umfeld,haus,pruefe,raumPruefung,raumbuch,reihe,auswertung,gruppen,steckbrief,vergleiche,kgVorschlag,kgErlaubt,istHilfe,hoehen,lichte,licht,bodenIm,KOPF,MEHR,wieviele,jeArt,KEIN_AUFENTHALT});
});
