/*
 * TBA Office · Kostenberechnung: Art der Kostenermittlung, Stände vergleichen, worauf die Summe beruht
 * (23.12.2026, Claude; Gari: «Empieza con todo lo que puedas hacer tú»; Issues #130 und #131).
 *  - STUFEN: Kostenrahmen bis Kostenfeststellung, dazu «Kostenfortschreibung», wie das Büro sie in LPH 5 bis 7 nennt. Der Bericht schrieb
 *    immer «Leistungsphase 3».
 *  - vergleiche(alt, neu): was sich zwischen zwei Ständen geändert hat und warum. Jeder Cent des Unterschieds steht genau unter einer Ursache:
 *    Baupreisindex und Grundlagen · Mengen · Preise · neu · entfallen · anders gerechnet.
 *  - grundlage(state): welcher Teil der Summe auf Angeboten, Kennwerten oder Annahmen beruht, und wie viele Preise allein von der KI stammen.
 *  - pruefung(state): was vor einer Abgabe zu wissen ist. Rechnerisch vollständig heißt nicht geprüft; abgeben kann nur ein Mensch.
 * Rein, ohne DOM und ohne Netz; gerechnet wird mit kosten-rechnen.js (R).
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_KOSTEN_STAND=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const STUFEN=Object.freeze([
  {key:'rahmen',name:'Kostenrahmen',phase:'Leistungsphase 1',kurz:'LPH 1'},
  {key:'schaetzung',name:'Kostenschätzung',phase:'Leistungsphase 2',kurz:'LPH 2'},
  {key:'berechnung',name:'Kostenberechnung',phase:'Leistungsphase 3',kurz:'LPH 3'},
  {key:'fortschreibung',name:'Kostenfortschreibung',phase:'Leistungsphasen 5 bis 7',kurz:'LPH 5 bis 7'},
  {key:'anschlag',name:'Kostenanschlag',phase:'Leistungsphase 7',kurz:'LPH 7'},
  {key:'feststellung',name:'Kostenfeststellung',phase:'Leistungsphase 8',kurz:'LPH 8'}
].map(Object.freeze));
// Ohne Eintrag ist es die Kostenberechnung der LPH 3, wie bisher.
const stufe=state=>STUFEN.find(x=>x.key===state?.stufe)||STUFEN[2];

const s=x=>String(x??'').trim(),norm=x=>s(x).toLowerCase().replace(/\s+/g,' '),abs=c=>c<0n?-c:c;
const prozent=(teil,ganz,R)=>ganz?Number(R.teile(BigInt(teil)*10000n,ganz))/100:null;

// ---------- Zwei Stände ----------
const URSACHEN=Object.freeze([['grundlage','Baupreisindex und Grundlagen'],['menge','Mengen'],['preis','Preise'],['neu','Neu oder erstmals mit Betrag'],['weg','Entfallen'],['anders','Anders gerechnet']]);
const zaehlt=r=>!!r&&!r.ausgeschlossen&&r.status!=='entfaellt'&&r.betragCent!==null;
// Dieselbe Position: dieselbe Kennung; sonst dieselbe Kostengruppe, Bezeichnung und Einheit, wenn das auf beiden Seiten nur einmal vorkommt.
function paare(alt,neu,name){
  const nachId=new Map(neu.map(p=>[p.id,p])),offenAlt=[],belegt=new Set(),out=[];
  for(const p of alt){const n=nachId.get(p.id);if(n&&!belegt.has(n)){belegt.add(n);out.push([p,n])}else offenAlt.push(p)}
  const offenNeu=neu.filter(p=>!belegt.has(p)),merkmal=(p,st)=>[s(p.kg),norm(name(p,st)),norm(p.einheit)].join('|');
  const zaehle=(liste,st)=>{const m=new Map();for(const p of liste){const k=merkmal(p,st);m.set(k,m.has(k)?null:p)}return m};
  const a=zaehle(offenAlt,'alt'),n=zaehle(offenNeu,'neu');
  for(const p of offenAlt){const k=merkmal(p,'alt'),q=a.get(k)&&n.get(k);if(q){out.push([p,q]);belegt.add(q)}else out.push([p,null])}
  for(const p of offenNeu)if(!belegt.has(p))out.push([null,p]);
  return out;
}
/* alt, neu: zwei Stände (state) derselben Kostenberechnung. name(position,'alt'|'neu'): wie die Position heißt.
   → {alt:{cent,brutto,kostenstand},neu:{…},deltaCent,prozent,ursachen:[{key,titel,cent}],gruppen:[{kg,ebene,altCent,neuCent,deltaCent,prozent}],
      positionen:[{id,kg,name,art,altCent,neuCent,deltaCent,grundlageCent,mengeCent,preisCent,mengeAlt,mengeNeu,einheit,epAlt,epNeu}],gleich} */
function vergleiche(alt,neu,{R,name=null}={}){
  const heisst=name||((p,st)=>s(p.titel)||s(p.bauteiltyp)||R.katalogTitel(st==='alt'?alt:neu,s(p.kg))||'Position');
  const e0=R.berechne(alt),e2=R.berechne(neu);
  // Eine Aufteilung ist eine Leistung: Verglichen wird das Ganze, mit der Summe seiner Teile. Sonst sähe Aufteilen nach neuen Kosten aus.
  const altG=R.zusammen(alt),neuG=R.zusammen(neu),nachTeilen=(e,ganz,stand)=>{
    const roh=new Map(e.positionen.map(r=>[r.id,r]));if(ganz===stand)return roh;
    const out=new Map(R.berechne(ganz).positionen.map(r=>[r.id,r]));for(const p of ganz.positionen)if(p.teile)out.set(p.id,{...out.get(p.id),betragCent:p.teile.reduce((x,id)=>x+(roh.get(id)?.betragCent??0n),0n)});return out};
  // Der alte Stand mit den Grundlagen von heute: Was sich allein durch Index, Regionalfaktor und Zuschlag bewegt, hat niemand entschieden.
  const e1=R.berechne({...altG,kostenstand:neu.kostenstand,indizes:neu.indizes,regionalfaktor:neu.regionalfaktor,zuschlag:neu.zuschlag,ustProzent:neu.ustProzent});
  const r0=nachTeilen(e0,altG,alt),r1=new Map(e1.positionen.map(r=>[r.id,r])),r2=nachTeilen(e2,neuG,neu),summe={grundlage:0n,menge:0n,preis:0n,neu:0n,weg:0n,anders:0n},positionen=[];let gleich=0;
  for(const [p,q] of paare(altG.positionen||[],neuG.positionen||[],heisst)){
    const a0=p?r0.get(p.id):null,a1=p?r1.get(p.id):null,b=q?r2.get(q.id):null,za=zaehlt(a0),zb=zaehlt(b);
    if(!za&&!zb)continue;
    const x=q||p,z={id:x.id,kg:s(x.kg),name:heisst(x,q?'neu':'alt'),altCent:za?a0.betragCent:0n,neuCent:zb?b.betragCent:0n,grundlageCent:0n,mengeCent:0n,preisCent:0n,
      mengeAlt:p&&p.modus!=='betrag'?R.dezimal(p.menge)??null:null,mengeNeu:q&&q.modus!=='betrag'?R.dezimal(q.menge)??null:null,einheit:s(x.einheit),epAlt:a0?.kennwertCent??null,epNeu:b?.kennwertCent??null};
    z.deltaCent=z.neuCent-z.altCent;
    if(!za)z.art=!p?'neu':a0.ausgeschlossen||a0.status==='entfaellt'?'wieder':'ansatz';
    else if(!zb)z.art=q&&!b.ausgeschlossen&&b.status!=='entfaellt'?'ohne':'weg';
    else{
      const mitte=a1.betragCent,rest=z.neuCent-mitte;z.grundlageCent=mitte-z.altCent;
      const beideMenge=p.modus!=='betrag'&&q.modus!=='betrag'&&norm(p.einheit)===norm(q.einheit)&&z.mengeAlt!==null&&z.mengeNeu!==null&&a1.kennwertCent!==null&&z.epNeu!==null;
      if(beideMenge){
        const gleicheMenge=R.mikro(z.mengeAlt)===R.mikro(z.mengeNeu),gleicherPreis=a1.kennwertCent===z.epNeu;
        z.mengeCent=gleicheMenge?0n:gleicherPreis?rest:R.teile((R.mikro(z.mengeNeu)-R.mikro(z.mengeAlt))*a1.kennwertCent,1000000n);z.preisCent=rest-z.mengeCent;
        z.art=!gleicheMenge&&!gleicherPreis?'beides':!gleicheMenge?'menge':!gleicherPreis?'preis':z.grundlageCent?'grundlage':'gleich';
      }else if(p.modus==='betrag'&&q.modus==='betrag'){z.preisCent=rest;z.art=rest?'pauschale':z.grundlageCent?'grundlage':'gleich'}
      else{z.andersCent=rest;z.art=rest?'anders':'gleich'}
      // Verschoben in eine andere Kostengruppe: der Betrag bleibt, die Gruppen ändern sich.
      if(s(p.kg)!==z.kg)z.vonKg=s(p.kg);
      if(q.aufgeteilt&&s(q.aufgeteilt)!==s(p.aufgeteilt))z.aufgeteilt=q.aufgeteilt;else if(p.aufgeteilt&&!q.aufgeteilt)z.aufgeteilt=[z.kg];
      summe.grundlage+=z.grundlageCent;summe.menge+=z.mengeCent;summe.preis+=z.preisCent;summe.anders+=z.andersCent||0n;
    }
    if(!za)summe.neu+=z.neuCent;else if(!zb)summe.weg-=z.altCent;
    if(!z.vonKg&&!z.aufgeteilt&&(z.art==='gleich'||z.deltaCent===0n&&z.art==='grundlage')){gleich++;continue}
    positionen.push(z);
  }
  const groesse=z=>abs(z.deltaCent)>0n?abs(z.deltaCent):0n;
  positionen.sort((x,y)=>groesse(x)===groesse(y)?x.kg.localeCompare(y.kg)||x.name.localeCompare(y.name,'de'):groesse(y)>groesse(x)?1:-1);
  const gruppen=[];
  for(const kg of [...new Set([...e0.knoten.keys(),...e2.knoten.keys()])].filter(k=>R.ebene(k)<=2).sort()){
    const x=e0.knoten.get(kg)?.bekanntCent||0n,y=e2.knoten.get(kg)?.bekanntCent||0n;if(!x&&!y)continue;
    gruppen.push({kg,ebene:R.ebene(kg),altCent:x,neuCent:y,deltaCent:y-x,prozent:prozent(y-x,x,R)});
  }
  const a=e0.gesamt.bekanntCent,b=e2.gesamt.bekanntCent;
  return {alt:{cent:a,brutto:e0.bruttoCent,kostenstand:s(alt.kostenstand)},neu:{cent:b,brutto:e2.bruttoCent,kostenstand:s(neu.kostenstand)},deltaCent:b-a,prozent:prozent(b-a,a,R),
    ursachen:URSACHEN.map(([key,titel])=>({key,titel,cent:summe[key]})).filter(u=>u.cent!==0n),gruppen,positionen,gleich};
}
// Was an einer Position anders ist, in einem Satz: «Menge 120 → 132 m² (+13.800 €), Preis 1.150,00 → 1.210,00 €/m² (+7.920 €)».
function satz(z,R){
  const e=c=>R.euro(c,{vorzeichen:true}),ep=c=>R.euro(c,{nachkomma:true}).replace(/\s*€$/,''),je=z.einheit?'\u202f€/'+z.einheit:'\u202f€',teile=[];
  if(z.art==='neu')teile.push('neu');
  if(z.art==='ansatz')teile.push('erstmals mit Betrag');
  if(z.art==='wieder')teile.push('wieder dabei');
  if(z.art==='weg')teile.push('entfallen');
  if(z.art==='ohne')teile.push('jetzt ohne Betrag');
  if(z.art==='pauschale')teile.push('Pauschale '+R.euro(z.altCent)+' → '+R.euro(z.neuCent));
  if(z.art==='anders')teile.push('anders gerechnet als vorher');
  const mehrere=[z.mengeCent,z.preisCent,z.grundlageCent].filter(c=>c).length>1;
  if(z.art==='menge'||z.art==='beides')teile.push('Menge '+R.zahl(z.mengeAlt,2)+' → '+R.zahl(z.mengeNeu,2)+(z.einheit?' '+z.einheit:'')+(mehrere?' ('+e(z.mengeCent)+')':''));
  if(z.art==='preis'||z.art==='beides')teile.push('Preis '+ep(z.epAlt)+' → '+ep(z.epNeu)+je+(mehrere?' ('+e(z.preisCent)+')':''));
  if(z.grundlageCent)teile.push('Index und Grundlagen'+(mehrere||z.art!=='grundlage'?' ('+e(z.grundlageCent)+')':''));
  if(z.vonKg)teile.push('aus KG '+z.vonKg);
  if(z.aufgeteilt)teile.push(z.aufgeteilt.length>1?'auf KG '+z.aufgeteilt.slice(0,-1).join(', ')+' und '+z.aufgeteilt.at(-1)+' aufgeteilt':'nicht mehr aufgeteilt');
  return teile.join(', ');
}

// ---------- Worauf die Summe beruht ----------
const ANGENOMMEN=new Set(['annahme','ki','ohne']);
// Aus einer früheren Kostenberechnung (Büro-Excel, PDF) übernommen: Die Fundstelle ist deren Zeile oder Seite; woher der Preis kommt, stand
// dort nicht. Im Werkzeug heißt er «Annahme TBA», angenommen hat ihn aber niemand hier. Darum wird er eigens gezählt.
const AUS_FRUEHER=/(^|,\s*)(Zeile|PDF S\.)\s*\d/;
/* → {summeCent,teile:[{art,name,cent,prozent}],angenommenCent,angenommen:%,uebernommenCent,uebernommen:%,kiCent,kiAnzahl}; angenommen ohne das Übernommene */
function grundlage(state,{R,e=null}={}){
  const erg=e||R.berechne(state),teile=Object.entries(erg.herkunft).filter(([,c])=>c>0n).sort((a,b)=>b[1]>a[1]?1:-1),summe=teile.reduce((x,[,c])=>x+c,0n);
  const von=(c)=>summe?Number(R.teile(c*1000n,summe))/10:0,nach=new Map(erg.positionen.map(r=>[r.id,r]));
  const uebernommen=(state.positionen||[]).filter(p=>p.kennwert?.art==='annahme'&&AUS_FRUEHER.test(s(p.kennwert.fundstelle))&&zaehlt(nach.get(p.id))).reduce((x,p)=>x+nach.get(p.id).betragCent,0n);
  const angenommen=teile.filter(([a])=>ANGENOMMEN.has(a)).reduce((x,[,c])=>x+c,0n)-uebernommen;
  return {summeCent:summe,teile:teile.map(([art,cent])=>({art,name:R.ARTEN[art]?.label||'ohne Quelle',cent,prozent:von(cent)})),angenommenCent:angenommen,angenommen:von(angenommen),uebernommenCent:uebernommen,uebernommen:von(uebernommen),
    kiCent:erg.herkunft.ki||0n,kiAnzahl:(state.positionen||[]).filter(p=>p.kennwert?.art==='ki'&&zaehlt(nach.get(p.id))).length};
}

// ---------- Vor der Abgabe ----------
// Was man über die Herkunft wissen sollte; aus grundlage() oder pruefung().
function herkunftSaetze(g,R){
  const out=[];
  if(g.uebernommen>=1)out.push(R.prozent(g.uebernommen)+' der Summe sind aus einer früheren Kostenberechnung übernommen; woher die Preise kommen, steht dort nicht.');
  if(g.angenommen>=1)out.push(R.prozent(g.angenommen)+' der Summe sind Annahmen.');
  if(g.kiAnzahl)out.push(g.kiAnzahl+(g.kiAnzahl===1?' Preis stammt':' Preise stammen')+' allein von der KI ('+R.euro(g.kiCent)+'); bestätigt hat '+(g.kiAnzahl===1?'ihn':'sie')+' noch niemand.');
  return out;
}
/* → {vorlaeufig,erledigt,gesamt,offen,klaerungen,angenommen,uebernommen,kiAnzahl,kiCent,grundlagen:[Text]}; mit saetze() als Text */
function pruefung(state,{R,e=null}={}){
  const erg=e||R.berechne(state),g=grundlage(state,{R,e:erg});
  return {vorlaeufig:!erg.gesamt.vollstaendig,erledigt:erg.vollstaendigkeit.erledigt,gesamt:erg.vollstaendigkeit.gesamt,offen:erg.fehlt.filter(f=>f.schwere==='hoch').length,
    klaerungen:(Array.isArray(state.klaerungen)?state.klaerungen:[]).filter(k=>k&&k.status!=='geklaert').length,angenommen:g.angenommen,uebernommen:g.uebernommen,kiAnzahl:g.kiAnzahl,kiCent:g.kiCent,
    grundlagen:erg.fehlt.filter(f=>f.art==='grundlage').map(f=>f.text)};
}
function saetze(p,R){
  const n=(z,ein,mehr)=>z+' '+(z===1?ein:mehr),out=[];
  if(p.vorlaeufig)out.push('Vorläufig: '+p.erledigt+' von '+p.gesamt+' Kostengruppen sind geklärt.');
  if(p.klaerungen)out.push(n(p.klaerungen,'Frage ist','Fragen sind')+' noch zu klären.');
  out.push(...herkunftSaetze(p,R),...p.grundlagen.map(x=>x+'.'));
  return out;
}
// Was mit dem Stand gespeichert wird: Zahlen, keine Sätze.
const pruefungKurz=p=>({vorlaeufig:p.vorlaeufig,geklaert:p.erledigt,kostengruppen:p.gesamt,offen:p.offen,klaerungen:p.klaerungen,annahmen_prozent:p.angenommen,uebernommen_prozent:p.uebernommen,ki_preise:p.kiAnzahl});

return Object.freeze({STUFEN,stufe,URSACHEN,vergleiche,satz,grundlage,herkunftSaetze,pruefung,saetze,pruefungKurz});
});
