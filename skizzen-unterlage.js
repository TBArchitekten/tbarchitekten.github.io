/* TBA Office · Skizzenbuch, die Unterlagen (23.12.2026, Claude): Fotos, Bilder und PDF-Pläne, auf denen man zeichnet. Ein Plan liegt in seiner
   wirklichen Größe auf dem Blatt; steht der Maßstab im Plankopf, kennt ihn die Skizze. Beim Hineinzoomen wird der sichtbare Teil eines PDF
   nachgeschärft. Kennt keine Datenbank: Woher eine Datei kommt, sagt holen(x). window.TBA_SKIZZE_UNTERLAGE. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,D=()=>window.TBA_AUSTAUSCH_DATEIEN,P=()=>window.TBA_PLANKOPF;
const PT=25.4/72,GROSS=matchMedia('(pointer:coarse)').matches?3000:4000; // Kantenlänge des Grundbilds in Bildpunkten
const istPdf=f=>/pdf/i.test(f?.type||'')||/\.pdf$/i.test(f?.name||''),istBild=f=>/^image\//i.test(f?.type||'')||/\.(jpe?g|png|webp|gif|heic|heif|avif|bmp|svg)$/i.test(f?.name||'');
const jpeg=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));

async function alsBild(blob){
  if(window.createImageBitmap&&!/svg/i.test(blob.type||''))try{return await createImageBitmap(blob)}catch{}
  const u=URL.createObjectURL(blob);try{const b=new Image();b.decoding='async';b.src=u;await b.decode();return b}finally{setTimeout(()=>URL.revokeObjectURL(u),30000)}
}
const mass=b=>[b.naturalWidth||b.width,b.naturalHeight||b.height];
function verkleinert(b,lang,grund=null){const [w,h]=mass(b),f=Math.min(1,lang/Math.max(w,h)),c=M.leinwand(w*f,h*f),g=c.getContext('2d');if(grund){g.fillStyle=grund;g.fillRect(0,0,c.width,c.height)}g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);return c}

/* Eine Datei von außen: Foto, Bild oder PDF. Große Fotos werden auf 3200 Bildpunkte gebracht, HEIC wird JPEG.
   → {art:'bild'|'pdf',datei,seiten,groesse(k) in mm,bild(k,lang),kopf(k),schliesse} */
async function lies(datei){
  if(istPdf(datei)){
    const pdf=await D().oeffne(datei);
    return {art:'pdf',datei,seiten:pdf.seiten,async groesse(k=1){const g=await pdf.groesse(k);return [g.breite*PT,g.hoehe*PT]},bild:(k,lang)=>pdf.bild(k,lang),
      async kopf(k=1){try{const t=await pdf.texte(k),h=P()?.lesen({...t,datei:datei.name})||null,texte=t.texte.map(x=>x.s).join(' ');return {...h,m:K.massstabAus(h?.massstab)||0,text:texte.slice(0,20000),leer:!t.texte.length}}catch{return null}},schliesse:()=>pdf.schliesse()};
  }
  if(!istBild(datei))throw Error('«'+(datei?.name||'Die Datei')+'» ist kein Bild und kein PDF.');
  const vor=await Promise.resolve(window.MINDS_DATEI_VORBEREITUNG?.vorbereiten?.(datei)).catch(()=>null);let f=vor?.file||datei,b;
  try{b=await alsBild(f)}catch{throw Error(/hei[cf]/i.test(f.type+f.name)?'Dieser Browser kann HEIC nicht lesen. Bitte in Safari hochladen oder als JPEG exportieren.':'«'+datei.name+'» lässt sich nicht als Bild lesen.')}
  const [w,h]=mass(b);
  if(Math.max(w,h)>3200||f.size>4.5e6&&!/png|svg/i.test(f.type)){const c=verkleinert(b,3200,'#fff'),j=await jpeg(c,.88);if(j)f=new File([j],String(f.name||'Foto').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg',lastModified:datei.lastModified||Date.now()});b=c}
  const [bw,bh]=mass(b);return {art:'bild',datei:f,seiten:1,groesse:async()=>[bw,bh],pixel:[bw,bh],bild:async(k,lang)=>verkleinert(b,lang),kopf:async()=>null,schliesse(){b.close?.()}};
}

/* Das Lager einer offenen Skizze: bilder(x) gibt sofort, was da ist, und holt den Rest. holen(x) → Blob; neu(x): Bild ist gekommen. */
function lager({holen,neu}){
  const m=new Map(),pdfs=new Map();let lauf=null,zu=false; // Schlüssel → {bild,pdf,fehler,lupe}
  const datei=x=>x.lokal||x.datei||x.pfad||'',schluessel=x=>datei(x)+'#'+(x.seite||1);
  const dinge=new Map(); // Schlüssel → Dinge, die das Bild zeigen (für das Nachmalen)
  async function laden(x,k){
    const e=m.get(k);
    try{
      const blob=e.blob||await holen(x);if(zu)return;
      if(x.art==='pdf'){let p=pdfs.get(datei(x));if(!p){p=D().oeffne(blob);pdfs.set(datei(x),p)}e.pdf=await p;e.groesse=await e.pdf.groesse(x.seite||1);e.bild=await e.pdf.bild(x.seite||1,GROSS)}
      else{const b=await alsBild(blob),[w,h]=mass(b);e.bild=Math.max(w,h)>GROSS?verkleinert(b,GROSS):b;if(e.bild!==b)b.close?.()}
      e.fehler='';delete e.blob;
    }catch(f){console.warn('Unterlage',f);e.fehler=f?.message||'Die Unterlage lässt sich nicht laden.';e.wann=Date.now()}
    e.laedt=false;if(!zu)for(const y of dinge.get(k)||[])neu(y);
  }
  function eintrag(x){
    if(x.art==='lage')return {}; // Ein Lageplan aus der Machbarkeit ist gezeichnet, er hat keine Datei.
    const k=schluessel(x);if(!dinge.has(k))dinge.set(k,new Set());dinge.get(k).add(x);let e=m.get(k);if(!e){e={laedt:true};m.set(k,e);void laden(x,k)}return e;
  }
  return {
    bilder:x=>eintrag(x),
    // Was gerade vom Gerät kommt, ist sofort da; die Sicherung läuft nebenher.
    gib(x,blob){const k=schluessel(x);if(!m.has(k)){m.set(k,{laedt:true,blob});if(!dinge.has(k))dinge.set(k,new Set());dinge.get(k).add(x);void laden(x,k)}},
    // Aus «lokal» wird die gesicherte Datei: dasselbe Bild unter seinem bleibenden Namen
    umbenannt(alt,x){for(const [k,e] of [...m])if(k.startsWith(alt+'#')){const n=datei(x)+k.slice(alt.length);m.set(n,e);dinge.set(n,new Set([x]))}if(pdfs.has(alt))pdfs.set(datei(x),pdfs.get(alt))},
    nochmal(x){const k=schluessel(x),e=m.get(k);if(e?.fehler){m.delete(k);pdfs.delete(datei(x));eintrag(x)}},
    fehler:()=>[...m.values()].filter(e=>e.fehler).length,laedt:()=>[...m.values()].some(e=>e.laedt),
    /* Nachschärfen: Wer weiter hineinzoomt, als das Grundbild hergibt, bekommt den sichtbaren Teil des PDF in voller Schärfe. */
    schaerfe(liste,{z,dpr,feld}){
      lauf?.abbrechen();lauf=null;const dichte=z*dpr;let ziel=null;
      for(const x of liste){
        if(x.art!=='pdf')continue;const e=m.get(schluessel(x));if(!e?.bild||!e.pdf)continue;const grund=e.bild.width/x.w;if(dichte<=grund*1.15){if(e.lupe){delete e.lupe;neu(x)}continue}
        // der sichtbare Teil, in den Maßen der Unterlage (auch, wenn sie gedreht liegt)
        const mx=x.x+x.w/2,my=x.y+x.v/2,c=Math.cos(-(x.d||0)),s=Math.sin(-(x.d||0)),l=[[feld[0],feld[1]],[feld[2],feld[1]],[feld[2],feld[3]],[feld[0],feld[3]]].map(([a,b])=>[(a-mx)*c-(b-my)*s+x.w/2,(a-mx)*s+(b-my)*c+x.v/2]);
        let q=K.kasten(l);const r=.06*Math.max(q[2]-q[0],q[3]-q[1]);q=[Math.max(0,q[0]-r),Math.max(0,q[1]-r),Math.min(x.w,q[2]+r),Math.min(x.v,q[3]+r)];const b=q[2]-q[0],h=q[3]-q[1];if(b<=0||h<=0)continue;
        const f=Math.min(dichte,Math.sqrt(9e6/(b*h)),24*e.groesse.breite/x.w);if(e.lupe&&e.lupe.f>=f*.86&&e.lupe.x<=q[0]+r*.9&&e.lupe.y<=q[1]+r*.9&&e.lupe.x+e.lupe.w>=q[2]-r*.9&&e.lupe.y+e.lupe.h>=q[3]-r*.9)continue;
        if(!ziel||b*h>ziel.b*ziel.h)ziel={x,e,q,b,h,f};
      }
      if(!ziel)return false;const {x,e,q,b,h,f}=ziel,pt=e.groesse.breite/x.w,a=e.pdf.ausschnitt(x.seite||1,{x:q[0]*pt,y:q[1]*pt,b:b*pt,h:h*pt},f/pt);lauf=a;
      a.ende.then(c=>{if(!c||zu||lauf!==a)return;lauf=null;e.lupe={bild:c,x:q[0],y:q[1],w:b,h,f};neu(x);this.weiter?.()}).catch(z=>console.warn('Nachschärfen',z));return true;
    },
    ruhe(){lauf?.abbrechen();lauf=null},
    zerstoere(){zu=true;lauf?.abbrechen();for(const p of pdfs.values())Promise.resolve(p).then(q=>q.schliesse()).catch(()=>{});for(const e of m.values())e.bild?.close?.();m.clear();pdfs.clear();dinge.clear()}
  };
}
window.TBA_SKIZZE_UNTERLAGE=Object.freeze({lies,lager,istPdf,istBild,verkleinert,PT});
})();
