/* TBA Office · Produktbibliothek · Unterlagen hochladen (01.12.2026, Claude; Vorschlag von Gari am 01.12.2026 freigegeben).
   Rein und ohne DOM: was aus mehreren Unterlagen gelesen wurde, wird zu Karten geordnet, bevor die Person prüft.
   - Welche Datei wie gelesen wird: bis 8 MB als Datei, ein größeres PDF als Text seiner Seiten (pdf.js im Browser).
   - Wo auf einer PDF-Seite Bilder liegen (aus der Operatorliste von pdf.js), damit die Karte ein echtes Foto bekommt.
   - Welche Einträge der Bibliothek ähnlich sind, damit nichts doppelt angelegt wird.
   - Wie die Quellen einer Gruppe zu einer Karte werden: jede Angabe und jeder Preis behält Datei und Seite.
   Vergleichbare Werkzeuge (Recherche 01.12.2026): Submittal (Hochladen, Analysieren, Extrahieren, Prüfen und Speichern),
   Fohlio (Spec-Book-Import mit Prüfung vor dem Einfügen), Programa (Produkt aus der Herstellerseite mit Bildern und Preis).
   Hier dazu: die Seite zu jeder Angabe, vorhandene Einträge werden ergänzt statt verdoppelt, Preise behalten ihre Herkunft. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_PRODUKT_IMPORT=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';

const MAX_LESEN=8*1024*1024,MAX_DATEI=25*1024*1024,MAX_DATEIEN=12;
const MAX_TEXT_SEITEN=60,MAX_SEITE_ZEICHEN=6000,MAX_TEXT=120000;
const MIMES=Object.freeze(['application/pdf','image/jpeg','image/png','image/webp']);
// Reihenfolge der Quellen einer Karte: Angaben aus dem Datenblatt gehen vor denen aus Preisliste oder Prospekt.
const RANG=Object.freeze({datenblatt:0,leistungserklaerung:1,epd:2,zertifikat:3,verlegeanleitung:4,pflegeanleitung:5,
  angebot:6,preisliste:7,sicherheitsdatenblatt:8,sonstiges:9});
const FUELL=new Set(['und','mit','fuer','von','der','die','das','den','dem','des','aus','zum','zur','oder','ohne','inkl','typ','serie',
  'produkt','artikel','gmbh','co','kg','ag','the','and','for']);

// ---------- Text ----------
function falten(t){
  return String(t??'').replace(/[äÄ]/g,'ae').replace(/[öÖ]/g,'oe').replace(/[üÜ]/g,'ue').replace(/ß/g,'ss')
    .normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[®™]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
// Wörter eines Namens: ab drei Zeichen ohne Füllwörter; mit Buchstaben und Ziffern (MK08, F100) ab zwei Zeichen.
function woerter(t){return [...new Set(falten(t).split(' ').filter(w=>(w.length>=3&&!FUELL.has(w))||(w.length>=2&&/\d/.test(w)&&/[a-z]/.test(w))))]}
// Typenbezeichnungen: Buchstaben mit Ziffern (MK08, F100) oder zwei bis fünf Großbuchstaben (ABC); ohne die Wörter des Herstellers.
// Reine Zahlen (0066) sind oft Größen, die mehrere Modelle teilen: sie zählen als Wort des Namens.
function codes(t,hersteller=''){
  const weg=new Set(woerter(hersteller));
  return [...new Set(String(t??'').split(/[^\p{L}\p{N}]+/u).filter(w=>(/\d/.test(w)&&/\p{L}/u.test(w))||/^\p{Lu}{2,5}$/u.test(w))
    .map(falten).filter(w=>w&&!weg.has(w)))];
}
function trigramme(t){const s=' '+falten(t)+' ',g=new Set();for(let i=0;i+3<=s.length;i++)g.add(s.slice(i,i+3));return g}
function dice(a,b){if(!a.size||!b.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return 2*n/(a.size+b.size)}
const GATTUNG=new Set(('ceramica ceramiche ceramicas ceramics keramik fliesen tiles terrazzo naturstein steinwerk stone marmor marmi beton betonstein betonsteinwerk betonwerkstein estrich parkett holz '+
  'glas licht leuchten bad bathroom kamin kamine ofen oefen fireplaces metall metallbau stahl studio atelier werkstatt manufaktur rubinetterie rubinetteria fratelli gebrueder firma haus design deutsche the').split(' '));
// Firma ohne Rechtsform: «Muster Deutschland GmbH» und «muster» sind dieselbe, wenn das erste Wort gleich ist.
function firma(t){return falten(t).replace(/\b(gmbh|co|kg|ag|se|srl|ohg|ek|deutschland|germany|international|vertrieb|vertriebs)\b/g,' ').replace(/\s+/g,' ').trim()}
function gleicheFirma(a,b){
  const x=firma(a),y=firma(b);if(!x||!y)return false;
  if(x===y)return true;
  // «Ceramica Nord» und «Ceramica Süd» sind zwei Firmen: Was viele im Namen tragen, zählt nicht. Bleibt sonst nichts, gilt nur der ganze Name.
  const kern=t=>t.split(' ').filter(w=>!GATTUNG.has(w))[0]||'',wx=kern(x),wy=kern(y);return wx.length>=4&&wx===wy;
}

// Welche Firma gemeint ist: die mit genau diesem Namen, sonst die eine ähnliche («Muster» → «Muster Vertriebs GmbH»). Nennen beide eine
// Website und ist es nicht dieselbe («muster.de», «muster-bad.de»), sind es zwei Firmen; bei zwei ähnlichen entscheidet niemand.
function seitenName(u){try{const t=new URL(u).hostname.toLowerCase().split('.');return t.length>2&&/^(co|com|org|net)$/.test(t.at(-2))?t.at(-3):t.at(-2)||''}catch{return ''}}
function firmaZu(liste,name,website){
  const n=falten(name),kurz=firma(name);if(!n)return null;
  const da=(liste||[]).filter(f=>f?.firma&&!f.archiviert),genau=da.find(f=>falten(f.firma)===n);if(genau)return genau;
  const gleich=kurz?da.filter(f=>firma(f.firma)===kurz):[];if(gleich.length===1)return gleich[0];
  const seite=seitenName(website),nah=da.filter(f=>{const s=seitenName(f.website);return gleicheFirma(f.firma,name)&&!(seite&&s&&s!==seite)});
  return nah.length===1?nah[0]:null;
}

// ---------- Dateien ----------
/** Wie eine Datei gelesen wird: als Datei (bis 8 MB), als Text der Seiten (größeres PDF) oder verkleinert (großes Bild). */
function dateiPlan(f){
  const type=String(f?.type||''),size=Number(f?.size)||0;
  if(!MIMES.includes(type))return {art:'nein',grund:'Nur PDF, JPG, PNG oder WebP.'};
  if(size<=0)return {art:'nein',grund:'Die Datei ist leer.'};
  if(size>MAX_DATEI)return {art:'nein',grund:'Größer als 25 MB.'};
  if(size<=MAX_LESEN)return {art:'datei',grund:''};
  if(type==='application/pdf')return {art:'text',grund:'Größer als 8 MB: Die KI liest den Text der Seiten, die Bilder kommen aus dem PDF.'};
  return {art:'verkleinern',grund:'Größer als 8 MB: Für die KI wird eine verkleinerte Fassung gelesen.'};
}
/** Der Text der Seiten eines großen PDFs, wie ihn die Funktion annimmt: höchstens 60 Seiten und 120 000 Zeichen. */
function seitenText(seiten){
  const raus=[];let summe=0;
  for(const x of Array.isArray(seiten)?seiten:[]){
    if(raus.length>=MAX_TEXT_SEITEN)break;
    const t=String(x?.text||'').replace(/\s+/g,' ').trim().slice(0,MAX_SEITE_ZEICHEN);
    const nr=Number(x?.seite);
    if(!t||!Number.isInteger(nr)||nr<1)continue;
    if(summe+t.length>MAX_TEXT)break;
    summe+=t.length;raus.push({seite:nr,text:t});
  }
  return raus;
}

// ---------- Bilder auf einer PDF-Seite ----------
// Matrizen wie im Canvas: [a,b,c,d,e,f], ein Punkt wird zu (a·x + c·y + e, b·x + d·y + f).
function mal(m,n){return [m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]]}
function punkt(m,x,y){return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]}
const matrix=m=>Array.isArray(m)&&m.length===6&&m.every(Number.isFinite)?m:null;
/**
 * Wo die Bilder einer Seite liegen, in Bildpunkten der gezeichneten Seite: pdf.js zeichnet ein Bild in das Einheitsquadrat
 * der aktuellen Matrix. Gelesen werden save/restore, transform, Formulare und Gruppen; Masken (Schrift, Symbole) nicht.
 * @param {number[]} fnArray @param {any[]} argsArray @param {Record<string,number>} OPS @param {number[]} ansicht viewport.transform
 */
function bildBoxen(fnArray,argsArray,OPS,ansicht){
  const bilder=new Set([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageXObjectRepeat].filter(Number.isInteger));
  let ctm=[1,0,0,1,0,0];const stapel=[],raus=[];
  for(let i=0;i<(fnArray||[]).length;i++){
    const fn=fnArray[i],args=argsArray?.[i];
    if(fn===OPS.save)stapel.push(ctm);
    else if(fn===OPS.restore)ctm=stapel.pop()||ctm;
    else if(fn===OPS.transform){const m=matrix(args);if(m)ctm=mal(ctm,m)}
    else if(fn===OPS.paintFormXObjectBegin){stapel.push(ctm);const m=matrix(args?.[0]);if(m)ctm=mal(ctm,m)}
    else if(fn===OPS.paintFormXObjectEnd)ctm=stapel.pop()||ctm;
    else if(fn===OPS.beginGroup){stapel.push(ctm);const m=matrix(args?.[0]?.matrix);if(m)ctm=mal(ctm,m)}
    else if(fn===OPS.endGroup)ctm=stapel.pop()||ctm;
    else if(bilder.has(fn)){
      const voll=mal(matrix(ansicht)||[1,0,0,1,0,0],ctm);
      const ecken=[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>punkt(voll,x,y));
      const xs=ecken.map(p=>p[0]),ys=ecken.map(p=>p[1]);
      raus.push({x1:Math.min(...xs),y1:Math.min(...ys),x2:Math.max(...xs),y2:Math.max(...ys)});
    }
  }
  return raus;
}
// Manche Programme zerlegen ein Foto beim Export in Streifen: Liegen schmale Bilder nacheinander Kante an Kante, sind sie eines.
function streifenZusammen(boxen){
  const out=[],nah=(a,b)=>Math.abs(a-b)<=2,schmal=b=>{const w=b.x2-b.x1,h=b.y2-b.y1;return w>3*h||h>3*w};let vorher=null;
  for(const b of boxen||[]){
    const v=out[out.length-1],passt=vorher&&schmal(vorher)&&schmal(b)&&(nah(v.x1,b.x1)&&nah(v.x2,b.x2)&&(nah(v.y2,b.y1)||nah(v.y1,b.y2))||nah(v.y1,b.y1)&&nah(v.y2,b.y2)&&(nah(v.x2,b.x1)||nah(v.x1,b.x2)));
    if(passt)out[out.length-1]={x1:Math.min(v.x1,b.x1),y1:Math.min(v.y1,b.y1),x2:Math.max(v.x2,b.x2),y2:Math.max(v.y2,b.y2)};else out.push(b);
    vorher=b;
  }
  return out;
}
/** Die Bilder, die als Foto in Frage kommen: groß genug, kein schmaler Streifen, ähnliche nur einmal, die größten zuerst. */
function waehleBoxen(stuecke,breite,hoehe,{min=140,anteil=0.02,max=6}={}){
  const boxen=streifenZusammen(stuecke);
  const gross=boxenAb(boxen,breite,hoehe,min,anteil,5);
  if(gross.some(b=>!b.ganzeSeite))return gross.slice(0,max);
  // Manches Datenblatt zeigt sein Produkt nur klein: Dann zählt das eine Bild, das deutlich größer ist als die übrigen. Eine Reihe gleicher sind Zeichen.
  const [k,zweites]=boxenAb(boxen,breite,hoehe,40,0,1.6).filter(b=>!b.ganzeSeite);
  const allein=k&&k.w>=min*0.7&&k.h>=min*0.7&&k.w*k.h>=anteil*0.3*breite*hoehe&&!(zweites&&zweites.w*zweites.h>=0.6*k.w*k.h);
  return [...(allein?[{...k,klein:true}]:[]),...gross].slice(0,max);
}
function boxenAb(boxen,breite,hoehe,min,anteil,schlank){
  const flaeche=breite*hoehe,out=[];
  for(const b of boxen||[]){
    const x1=Math.max(0,Math.min(b.x1,breite)),x2=Math.max(0,Math.min(b.x2,breite)),y1=Math.max(0,Math.min(b.y1,hoehe)),y2=Math.max(0,Math.min(b.y2,hoehe));
    const w=x2-x1,h=y2-y1;
    if(w<min||h<min||w*h<anteil*flaeche||w/h>schlank||h/w>schlank)continue;
    const box={x:Math.round(x1),y:Math.round(y1),w:Math.round(w),h:Math.round(h),ganzeSeite:w*h>=0.85*flaeche};
    if(out.some(o=>ueberlappung(o,box)>0.85))continue;
    out.push(box);
  }
  return out.sort((a,b)=>Number(a.ganzeSeite)-Number(b.ganzeSeite)||b.w*b.h-a.w*a.h);
}
/**
 * Foto, Zeichnung oder Zeichen? Gemessen an einem kleinen Abbild (ImageData, längste Seite 160 Punkte): Eine Zeichnung ist auf Weiß fast nur Linie,
 * ein Logo oder Prüfzeichen hat ein oder zwei glatte Töne, die sich stark abheben; ein Produkt hat einen Körper mit weichen Übergängen.
 * @returns {'foto'|'zeichnung'|'zeichen'}
 */
function bildArt({data:d,width:w,height:h}){
  const n=w*h,farbe=i=>[d[i*4],d[i*4+1],d[i*4+2]],abstand=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
  // Der häufigste Ton dieser Punkte, gemittelt; ähnliche Töne zählen zusammen.
  const haeufig=(punkte,grob)=>{const m=new Map();for(const i of punkte){const f=farbe(i),k=f.map(v=>v>>grob).join(),s=m.get(k)||[0,0,0,0];s[3]++;f.forEach((v,j)=>{s[j]+=v});m.set(k,s)}
    const s=[...m.values()].sort((a,b)=>b[3]-a[3])[0];return s&&[s[0]/s[3],s[1]/s[3],s[2]/s[3]]};
  const punkte=Array.from({length:n},(_,i)=>i),grund=haeufig(punkte,3);if(!grund)return 'foto';
  const weg=punkte.map(i=>abstand(farbe(i),grund)>6),menge=weg.filter(Boolean).length;if(!menge)return 'foto';
  const koerper=punkte.filter(i=>i>=w&&i<n-w&&i%w>0&&i%w<w-1&&weg[i]&&weg[i-1]&&weg[i+1]&&weg[i-w]&&weg[i+w]),innen=koerper.length/menge;
  const weich=koerper.filter(i=>{const f=farbe(i),a=Math.max(abstand(f,farbe(i+1)),abstand(f,farbe(i+w)));return a>=1&&a<=24}).length/menge;
  if(Math.min(...grund)>=245&&(innen<0.4||innen<0.6&&weich<0.2||innen<0.9&&weich<0.06))return 'zeichnung';
  if(!koerper.length)return 'foto';
  const eins=haeufig(koerper,4),rest=koerper.filter(i=>abstand(farbe(i),eins)>16),zwei=haeufig(rest,4),bunt=zwei?rest.filter(i=>abstand(farbe(i),zwei)>16).length:0;
  return bunt<=0.22*koerper.length&&abstand(eins,grund)>=90?'zeichen':'foto';
}
// Schnitt durch Vereinigung: ein Foto auf einer ganzseitigen Fläche ist ein eigenes Bild, nicht dasselbe.
function ueberlappung(a,b){
  const x=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  const schnitt=x*y;return schnitt/(a.w*a.h+b.w*b.h-schnitt);
}
/** Seiten, auf denen der Text ein Produkt nennt (Typenbezeichnung oder die meisten Wörter des Namens). */
function erwaehnungsSeiten(seiten,produkt,max=3){
  const text=[produkt?.name,produkt?.serie].join(' '),weg=new Set(woerter(produkt?.hersteller));
  const typ=codes(text,produkt?.hersteller),namen=woerter(text).filter(w=>!typ.includes(w)&&!weg.has(w));
  if(!typ.length&&!namen.length)return [];
  const out=[];
  for(const s of seiten||[]){
    const t=' '+falten(s.text)+' ';
    const tTreffer=typ.filter(w=>t.includes(' '+w+' ')).length,nTreffer=namen.filter(w=>t.includes(w)).length;
    const ok=typ.length?tTreffer>=1&&(nTreffer>=1||!namen.length||tTreffer>=2):nTreffer>=Math.min(2,namen.length);
    if(ok)out.push({seite:s.seite,punkte:tTreffer*2+nTreffer});
  }
  return out.sort((a,b)=>b.punkte-a.punkte||a.seite-b.seite).slice(0,max).map(x=>x.seite);
}

// ---------- Vorhandene Einträge ----------
/** Wie ähnlich ein gelesenes Produkt einem Eintrag der Bibliothek ist, 0 … 1. */
function aehnlichkeit(p,e){
  const firmaGleich=p.hersteller&&e.hersteller?gleicheFirma(p.hersteller,e.hersteller):null;
  if(firmaGleich===false)return 0;
  const typP=codes([p.name,p.serie].join(' '),p.hersteller),typE=codes([e.name,e.serie].join(' '),e.hersteller);
  const typ=typP.length&&typE.length?typP.filter(w=>typE.includes(w)).length/Math.min(typP.length,typE.length):0;
  const name=dice(trigramme(p.name),trigramme(e.name));
  const serie=p.serie&&e.serie&&falten(p.serie)===falten(e.serie)?1:0;
  let s=Math.max(name,0.85*typ,serie?0.6:0);
  if(firmaGleich)s=Math.min(1,s+0.15);
  return Math.round(s*100)/100;
}
/** Die Einträge, die zu irgendeinem gelesenen Produkt passen könnten, für «ordnen» und die Auswahl auf der Karte. */
function kandidaten(produkte,bibliothek,{schwelle=0.45,max=40}={}){
  const out=[];
  for(const e of bibliothek||[]){
    if(e.archiviert)continue;
    let best=0;for(const p of produkte||[])best=Math.max(best,aehnlichkeit(p,e));
    if(best>=schwelle)out.push({e,score:best});
  }
  return out.sort((a,b)=>b.score-a.score||String(a.e.name).localeCompare(String(b.e.name),'de')).slice(0,max).map(x=>x.e);
}

/** Dasselbe Produkt im Archiv: Jemand hat es weggelegt. Es kommt nicht als neuer Eintrag wieder, sondern nur, wenn man es zurückholt. */
function imArchiv(p,bibliothek){
  const gleich=e=>falten(e.name)===falten(p?.name)&&(!p.hersteller||!e.hersteller||falten(p.hersteller)===falten(e.hersteller)||gleicheFirma(p.hersteller,e.hersteller));
  return falten(p?.name)?(bibliothek||[]).find(e=>e.archiviert&&e.typ!=='leistung'&&gleich(e))||null:null;
}

// ---------- Ordnen ----------
const ref=(i,j)=>'D'+(i+1)+(j==null?'':'P'+(j+1));
/** Was «ordnen» bekommt: die gelesenen Produkte, Unterlagen ohne eigenes Produkt und ähnliche Einträge. */
function ordnenEingabe(gelesen,bibliothek){
  const produkte=[],dateien=[],alle=[];
  (gelesen||[]).forEach((g,i)=>{
    const r=g?.ergebnis;if(!r)return;
    if(r.produkte?.length)r.produkte.forEach((p,j)=>{alle.push(p);produkte.push({ref:ref(i,j),datei:g.name,dokument_art:r.dokument_art,name:p.name,
      hersteller:p.hersteller,serie:p.serie,kategorie:p.kategorie,familie:p.familie,
      merkmale:(p.merkmale||[]).slice(0,8).map(m=>m.feld+': '+m.wert),
      preise:(p.preise||[]).slice(0,4).map(x=>String(x.betrag).replace('.',',')+' €/'+x.einheit+(x.bezug?' ('+x.bezug+')':''))})});
    else dateien.push({ref:ref(i),datei:g.name,dokument_art:r.dokument_art||'sonstiges',text:String(r.text||'').slice(0,400)});
  });
  const vorhandene=kandidaten(alle,bibliothek).map(e=>({id:e.id,name:e.name,hersteller:e.hersteller||'',serie:e.serie||'',familie:e.familie||'',kategorie:e.kategorie||''}));
  return {produkte,dateien,vorhandene};
}
/** Ohne «ordnen» (nur ein Produkt, oder die KI antwortet nicht): gleicher Hersteller und Name sind eine Gruppe. */
function gruppenOhneKi(gelesen,bibliothek){
  const gruppen=new Map(),dateien=[];
  (gelesen||[]).forEach((g,i)=>{
    const r=g?.ergebnis;if(!r)return;
    if(!r.produkte?.length){dateien.push(ref(i));return}
    r.produkte.forEach((p,j)=>{
      const k=firma(p.hersteller)+'|'+falten(p.name);
      if(!gruppen.has(k)){
        const gleich=(bibliothek||[]).filter(e=>!e.archiviert&&falten(e.name)===falten(p.name)&&(!p.hersteller||!e.hersteller||gleicheFirma(p.hersteller,e.hersteller)));
        gruppen.set(k,{quellen:[],dateien:[],vorhanden_id:gleich.length===1?gleich[0].id:null,name:'',hersteller:'',serie:'',kategorie:'',familie:'',beschreibung:'',grund:''});
      }
      gruppen.get(k).quellen.push(ref(i,j));
    });
  });
  const liste=[...gruppen.values()];
  // Eine Unterlage ohne eigenes Produkt (etwa ein Foto) gehört zur einzigen Karte, wenn es nur eine gibt.
  if(liste.length===1)liste[0].dateien.push(...dateien);
  return liste;
}
const quelleAus=(gelesen,r)=>{const m=/^D(\d+)P(\d+)$/.exec(r);if(!m)return null;const i=Number(m[1])-1,j=Number(m[2])-1;
  const p=gelesen?.[i]?.ergebnis?.produkte?.[j];return p?{datei:i,produkt:p,art:gelesen[i].ergebnis.dokument_art||'sonstiges'}:null};
/**
 * Aus einer Gruppe wird eine Karte: Angaben (die erste Quelle mit Datenblatt gewinnt), alle Preise, was in keiner Quelle
 * steht, die Dateien und die Seiten mit Fotos. Jede Angabe und jeder Preis behält Datei und Seite.
 */
function karte(g,gelesen,{dateiRefs=true}={}){
  const quellen=(g.quellen||[]).map(r=>quelleAus(gelesen,r)).filter(Boolean)
    .sort((a,b)=>(RANG[a.art]??9)-(RANG[b.art]??9)||a.datei-b.datei);
  if(!quellen.length)return null;
  const erste=quellen[0].produkt,wert=k=>String(g[k]||quellen.map(q=>q.produkt[k]).find(Boolean)||'').trim();
  const merkmale=[],felder=new Set();
  for(const q of quellen)for(const m of q.produkt.merkmale||[]){
    const k=falten(m.feld);if(!k||felder.has(k))continue;
    felder.add(k);merkmale.push({feld:m.feld,wert:m.wert,seite:m.seite||null,datei:q.datei});
  }
  const preise=[],gesehen=new Set();
  for(const q of quellen)for(const x of q.produkt.preise||[]){
    const k=[x.art,Number(x.betrag).toFixed(2),x.einheit,falten(x.bezug)].join('|');if(gesehen.has(k))continue;
    gesehen.add(k);preise.push({...x,datei:q.datei});
  }
  const fehlend=[...new Set(quellen.flatMap(q=>q.produkt.fehlend||[]))]
    .filter(f=>!felder.has(falten(f))&&!(falten(f)==='preis'&&preise.length)).slice(0,20);
  const dateien=[...new Set([...quellen.map(q=>q.datei),...(dateiRefs?(g.dateien||[]).map(r=>Number(String(r).slice(1))-1).filter(i=>gelesen?.[i]):[])])].sort((a,b)=>a-b);
  const bildSeiten={};
  for(const q of quellen)for(const s of q.produkt.bild_seiten||[])(bildSeiten[q.datei]||(bildSeiten[q.datei]=[])).includes(s)||bildSeiten[q.datei].push(s);
  return {quellen:g.quellen.slice(),vorhanden_id:g.vorhanden_id||null,grund:g.grund||'',
    name:wert('name')||erste.name,hersteller:wert('hersteller'),serie:wert('serie'),
    kategorie:String(g.kategorie||quellen.map(q=>q.produkt.kategorie).find(Boolean)||''),
    familie:wert('familie'),beschreibung:wert('beschreibung'),farbe:quellen.map(q=>q.produkt.farbe).find(Boolean)||'',
    merkmale,preise,fehlend,dateien,bildSeiten};
}

// ---------- In einen vorhandenen Eintrag ----------
/** Neue Angaben kommen dazu; eine Angabe mit demselben Namen ersetzt die alte (das zeigt die Karte vorher). */
function merkmaleMischen(alt,neu){
  const liste=new Map((alt||[]).map(m=>[falten(m.feld),m])),ersetzt=[];
  for(const m of neu||[]){
    const k=falten(m.feld),vorher=liste.get(k);
    if(vorher&&falten(vorher.wert)!==falten(m.wert))ersetzt.push({feld:m.feld,alt:vorher.wert,neu:m.wert});
    liste.set(k,m);
  }
  return {liste:[...liste.values()].slice(0,40),ersetzt};
}
/** Was der Hersteller nicht mehr führt oder wovon nur noch der Vorrat da ist: der Satz aus der Angabe «Lieferbarkeit», sonst ''. Eine Lieferzeit ist kein Hinweis. */
function lieferbarkeit(merkmale){
  const m=(merkmale||[]).find(m=>/^lieferbar/.test(falten(m?.feld))&&/auslauf|nicht mehr|(nur|solange).*vorrat|restbest|abverkauf|eingestellt|klären/i.test(m.wert||''));
  return m?String(m.wert).trim():'';
}
/** Führte der Link zum Hersteller an zwei Tagen nicht mehr zum Produkt (office_produkt_seiten): der Satz dazu, sonst ''. Ein neuer Link oder «Der Link stimmt» beendet das. */
function linkWeg(seite,url){
  if(!seite||seite.stand!=='weg'||!(seite.weg_male>=2)||seite.stimmt_am||seite.url!==url)return '';
  const am=new Date(seite.weg_seit||NaN);
  return 'Der Link zum Hersteller führt nicht mehr zu diesem Produkt'+(Number.isNaN(+am)?'':', bemerkt am '+am.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'}))+'.';
}
/** Was der Planung noch fehlt, ohne das, was inzwischen da ist: ein Preis, ein Datenblatt, eine Angabe desselben Namens. «Preis mit Licht» bleibt offen. */
function nochOffen(fehlend,{preis=false,datenblatt=false,merkmale=[]}={}){
  const da=new Set([...(merkmale||[]).map(m=>falten(m?.feld)),...(preis?['preis','preise','listenpreis']:[]),...(datenblatt?['datenblatt']:[])]);
  return (fehlend||[]).filter(f=>!da.has(falten(f)));
}
/** Der nächste freie Code je Projekt (BO-01, FE-02 …), auch innerhalb eines Imports. */
function naechsterFreierCode(kurz,benutzt){
  for(let i=1;i<1000;i++){const c=String(kurz||'SO')+'-'+String(i).padStart(2,'0');if(!benutzt.has(c))return c}
  return '';
}

return Object.freeze({MAX_LESEN,MAX_DATEI,MAX_DATEIEN,MIMES,falten,woerter,gleicheFirma,firmaZu,dateiPlan,seitenText,bildBoxen,waehleBoxen,bildArt,
  erwaehnungsSeiten,aehnlichkeit,kandidaten,imArchiv,ordnenEingabe,gruppenOhneKi,karte,merkmaleMischen,lieferbarkeit,linkWeg,nochOffen,naechsterFreierCode});
});
