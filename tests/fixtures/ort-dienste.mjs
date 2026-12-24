// Ein erfundenes Dorf mit seinen amtlichen Diensten (22.12.2026): Flurstücke, Häuser, Nutzung und Adressen wie aus dem Kataster, Gebäude
// in 3D als glb-Kachel, das Gelände als Höhenbild, die Fachdienste der Umgebung, dazu ein gescannter Bebauungsplan desselben Dorfs als
// PDF. So laufen die Prüfungen durch dieselben Leser wie im Betrieb, ohne Netz. Kein echter Ort.
import {createRequire} from 'node:module';
import zlib from 'node:zlib';
const require=createRequire(import.meta.url),O=require('../../machbarkeit-ort.js'),K=require('../../machbarkeit-kern.js');
const RAD=Math.PI/180,W=8,E0=512340,N0=5290460,dreh=(p,w=W)=>p.map(([x,y])=>[x*Math.cos(w*RAD)-y*Math.sin(w*RAD),x*Math.sin(w*RAD)+y*Math.cos(w*RAD)]);
export const ORT={E0,N0,name:'Tannberg',strasse:'Lindenweg'},boden=(x,y)=>{const [a,b]=dreh([[x,y]],-W)[0];void a;return 505+b*.09};
const R=(x,y,l,b)=>[[x,y],[x+l,y],[x+l,y+b],[x,y+b]];
// Flurstücke im Dorfraster (Straße waagrecht), danach um acht Grad gedreht. 214 und 215 sind frei: dort soll gebaut werden.
const roh=[];let nr=201;for(const [x,l] of [[-100,24],[-76,26],[-50,24],[56,24],[80,22]])roh.push({nr:String(nr++),p:R(x,-22,l,52),h:R(x+6,4,11+(nr%3),9+(nr%2))});
roh.push({nr:'214',p:R(-26,-22,38,52)},{nr:'215',p:R(12,-22,44,52)});for(const [x,l] of [[-100,30],[-70,28],[-42,30],[-12,32],[20,28],[48,30],[78,24]])roh.push({nr:String(nr++),p:R(x,37,l,46),h:R(x+7+(nr%4),46+(nr%5),12+(nr%4),9+(nr%3))});
export const FLST=roh.map(f=>({...f,p:dreh(f.p),h:f.h&&dreh(f.h)})),STRASSE=dreh(R(-112,30,224,7)),HAEUSER=FLST.filter(f=>f.h).map((f,i)=>{const c=K.mitte(f.h),z=boden(...c);return {id:'h'+String(i).padStart(7,'0'),p:f.h,boden:z,traufe:z+5.4+(i%4)*.35,first:z+9.1+(i%5)*.4,nr:i+1}});
// Baufenster im Dorfraster: das eine 18 × 13, das andere 20 × 13 mit einem niedrigen Streifen.
const ROH=[[-17,6,18,13],[24,6,20,13]];export const FENSTER=ROH.map(r=>dreh(R(...r))),GEBIET=dreh(R(-26,-22,82,52));
const welt=p=>p.map(([x,y])=>[E0+x,N0+y]),zu=p=>[...p,p[0]],feature=(p,properties)=>({type:'Feature',geometry:{type:'Polygon',coordinates:[zu(welt(p))]},properties});
export function wfs(url){
  const q=url.searchParams,t=q.get('typeNames').replace('nora:',''),f=q.get('cql_filter')||'',l=x=>({type:'FeatureCollection',features:x});
  if(t==='v_al_gemeinde')return l(/tannberg/i.test(f)?[{type:'Feature',geometry:null,properties:{gemeinde_id:8999001,gemeinde_name:ORT.name}}]:[]);
  if(t==='v_al_strasse_gewann')return l(/08999001/.test(f)&&/linden/i.test(f)?[{type:'Feature',geometry:null,properties:{gesamtschluessel:'0899900100100',lagebezeichnung:ORT.strasse}}]:[]);
  if(t==='v_al_lagebezeichnung'){const n=/hausnummer='([^']+)'/.exec(f)?.[1],p=n==='7'?dreh([[2,12]])[0]:null;return l(p?[{type:'Feature',geometry:{type:'Point',coordinates:[E0+p[0],N0+p[1]]},properties:{hausnummer:n,lagebezeichnung:ORT.strasse}}]:[])}
  if(t==='v_al_flurstueck'){const n=/flurstueckstext='([^']+)'/.exec(f)?.[1];return l(FLST.filter(x=>!n||x.nr===n).map(x=>feature(x.p,{flurstueckskennzeichen:'08999000'+x.nr.padStart(5,'0')+'000000',flurstueckstext:x.nr,gemarkung_name:ORT.name,gemeinde_name:ORT.name,amtliche_flaeche:Math.round(K.flaeche(x.p))})))}
  if(t==='v_al_gebaeude')return l(HAEUSER.map(h=>feature(h.p,{gml_id:'DEBWL001'+h.id,gebaeudefunktion_name:'Wohnhaus'})));
  if(t==='v_al_tatsaechliche_nutzung')return l([feature(STRASSE,{objektname:'Straßenverkehr',unterart_name:'Straße'}),feature(dreh(R(-112,-60,224,30)),{objektname:'Landwirtschaft',unterart_name:'Wiese'})]);
  return l([]);
}
// ---------- Gebäude als glb ----------
const erde=(E,N,h)=>{const [la,lo]=O.geo(E,N),a=6378137,e2=.00669438,s=Math.sin(la*RAD),n=a/Math.sqrt(1-e2*s*s);return [(n+h)*Math.cos(la*RAD)*Math.cos(lo*RAD),(n+h)*Math.cos(la*RAD)*Math.sin(lo*RAD),(n*(1-e2)+h)*s]};
export function haus3d(h){
  const [a,b,c,d]=h.p,l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.hypot(d[0]-a[0],d[1]-a[1]),m=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],lang=l>=t,f1=lang?m(a,d):m(a,b),f2=lang?m(b,c):m(d,c),U=p=>[...p,h.boden-1],T=p=>[...p,h.traufe],F=p=>[...p,h.first],viereck=(p,q,r,s)=>[[p,q,r],[p,r,s]],wand=[...viereck(U(a),U(b),T(b),T(a)),...viereck(U(b),U(c),T(c),T(b)),...viereck(U(c),U(d),T(d),T(c)),...viereck(U(d),U(a),T(a),T(d))];
  if(lang){wand.push([T(d),T(a),F(f1)],[T(b),T(c),F(f2)]);return {wand,dach:[...viereck(T(a),T(b),F(f2),F(f1)),...viereck(T(c),T(d),F(f1),F(f2))]}}
  wand.push([T(a),T(b),F(f1)],[T(c),T(d),F(f2)]);return {wand,dach:[...viereck(T(b),T(c),F(f2),F(f1)),...viereck(T(d),T(a),F(f1),F(f2))]};
}
export function glb(liste,versatz){
  const pos=[],fid=[],ids=[],arten=[];liste.forEach(h=>{const g=haus3d(h);for(const art of ['dach','wand']){const n=ids.length;ids.push('DEBW_001'+h.id);arten.push(art==='dach'?'roof':'wall');for(const t of g[art])for(const p of t){const e=erde(E0+p[0],N0+p[1],p[2]);pos.push(e[0]-versatz[0],e[1]-versatz[1],e[2]-versatz[2]);fid.push(n)}}});
  const n=fid.length,kette=l=>{const o=[0];let s='';for(const x of l){s+=x;o.push(s.length)}return [Buffer.from(s),Buffer.from(new Uint32Array(o).buffer)]},teile=[Buffer.from(new Float32Array(pos).buffer),Buffer.from(new Float32Array(fid).buffer),Buffer.from(new Uint32Array(n).map((_,i)=>i).buffer),...kette(ids),...kette(arten)],bv=[];let o=0;const daten=[];for(const t of teile){const q=Buffer.concat([t,Buffer.alloc((4-t.length%4)%4)]);bv.push({buffer:0,byteOffset:o,byteLength:t.length});o+=q.length;daten.push(q)}
  const j=JSON.stringify({asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,_FEATURE_ID_0:1},indices:2}]}],accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3'},{bufferView:1,componentType:5126,count:n,type:'SCALAR'},{bufferView:2,componentType:5125,count:n,type:'SCALAR'}],bufferViews:bv,buffers:[{byteLength:o}],extensions:{EXT_structural_metadata:{propertyTables:[{class:'p',count:ids.length,properties:{gml_id:{values:3,stringOffsets:4},surface:{values:5,stringOffsets:6}}}]}}}),jb=Buffer.concat([Buffer.from(j),Buffer.alloc((4-Buffer.byteLength(j)%4)%4,32)]),bb=Buffer.concat(daten),k=Buffer.alloc(20),b=Buffer.alloc(8);
  k.writeUInt32LE(0x46546c67,0);k.writeUInt32LE(2,4);k.writeUInt32LE(28+jb.length+bb.length,8);k.writeUInt32LE(jb.length,12);k.writeUInt32LE(0x4e4f534a,16);b.writeUInt32LE(bb.length,0);b.writeUInt32LE(0x004e4942,4);return Buffer.concat([k,jb,b,bb]);
}
const MITTE=erde(E0,N0,500),VERSATZ=MITTE.map(v=>Math.round(v/1000)*1000);
// ---------- Bilder ----------
const crcT=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0}),crc=b=>{let c=0xffffffff;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
export function png(w,h,rgb){const roh=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)Buffer.from(rgb.buffer,rgb.byteOffset+y*w*3,w*3).copy(roh,y*(w*3+1)+1);const st=(t,d)=>{const l=Buffer.alloc(4),c=Buffer.alloc(4),x=Buffer.concat([Buffer.from(t),d]);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(x));return Buffer.concat([l,x,c])},k=Buffer.alloc(13);k.writeUInt32BE(w,0);k.writeUInt32BE(h,4);k[8]=8;k[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),st('IHDR',k),st('IDAT',zlib.deflateSync(roh,{level:1})),st('IEND',Buffer.alloc(0))])}
const kacheln=new Map();
export function gelaende(z,x,y){
  const k=z+'/'+x+'/'+y;if(kacheln.has(k))return kacheln.get(k);const n=512,d=new Uint8Array(n*n*3),w=2**z*n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const lon=(x*n+i+.5)/w*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y*n+j+.5)/w)))/RAD,[E,N]=O.utm(lat,lon),v=Math.round((boden(E-E0,N-N0)+10000)*10),q=(j*n+i)*3;d[q]=v>>16&255;d[q+1]=v>>8&255;d[q+2]=v&255}
  const b=png(n,n,d);kacheln.set(k,b);return b;
}
/* Der Bebauungsplan als Scan: 1:500 auf A3, zweieinhalb Grad schief eingelegt, mit Baugebiet, blauen Baugrenzen und den grauen Nachbarn. Zwei
   Häuser sind älter und stehen nicht darin. */
export function planBild({px=2480,schief=2.5}={}){
  const b=px,h=Math.round(px*297/420),mm=px/420,pxm=mm*2,d=new Uint8Array(b*h*3).fill(253),um=p=>dreh(p,schief).map(([x,y])=>[b/2+x*pxm,h/2-(y-10)*pxm]),setze=(X,Y,f)=>{if(X>=0&&Y>=0&&X<b&&Y<h){const i=(Y*b+X)*3;d[i]=f[0];d[i+1]=f[1];d[i+2]=f[2]}};
  const innen=(p,x,y)=>{let e=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])e=!e;return e};
  const fuelle=(p,f)=>{const q=um(p),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]);for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<=Math.min(h-1,Math.max(...ys));y++)for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<=Math.min(b-1,Math.max(...xs));x++)if(innen(q,x+.5,y+.5))setze(x,y,f)};
  const linie=(p,breite,f)=>{const q=um(p),r=breite/2;for(let i=0;i<q.length;i++){const a=q[i],c=q[(i+1)%q.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let t=0;t<=l;t+=.45){const X=a[0]+(c[0]-a[0])*t/l,Y=a[1]+(c[1]-a[1])*t/l;for(let y=Math.floor(Y-r);y<=Y+r;y++)for(let x=Math.floor(X-r);x<=X+r;x++)if((x+.5-X)**2+(y+.5-Y)**2<=r*r)setze(x,y,f)}}};
  fuelle(STRASSE,[255,204,51]);fuelle(GEBIET,[235,138,106]);for(const f of FLST)linie(f.p,1,[30,30,30]);
  // Die Baugrenze ist der äußere Rand der blauen Linie, 1,3 mm auf dem Papier.
  for(const [x,y,l,q] of ROH)linie(dreh(R(x+.325,y+.325,l-.65,q-.65)),1.3*mm,[38,104,166]);
  HAEUSER.forEach((q,i)=>{if(i===3||i===8)return;fuelle(q.p,[194,196,195]);linie(q.p,1,[30,30,30])});return {b,h,d};
}
/* Eine PDF aus Seiten: {bild} als ganzseitiger Scan auf A3 quer, {text} als Zeilen auf A4. */
export function pdf(seiten){
  const o=[],neu=t=>{o.push(t);return o.length},kopf=neu(''),baum=neu(''),schrift=neu('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),kinder=[];
  const strom=(d,x='')=>Buffer.concat([Buffer.from('<< /Length '+d.length+' '+x+' >>\nstream\n'),d,Buffer.from('\nendstream')]);
  for(const s of seiten){if(s.bild){const z=zlib.deflateSync(Buffer.from(s.bild.d.buffer),{level:1}),i=neu(strom(z,'/Type /XObject /Subtype /Image /Width '+s.bild.b+' /Height '+s.bild.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode')),c=neu(strom(Buffer.from('q 1190.55 0 0 841.89 0 0 cm /B Do Q')));kinder.push(neu('<< /Type /Page /Parent '+baum+' 0 R /MediaBox [0 0 1190.55 841.89] /Resources << /XObject << /B '+i+' 0 R >> >> /Contents '+c+' 0 R >>'))}
    else{const t='BT /F 10 Tf 50 780 Td 14 TL '+s.text.map(z=>'('+z.replace(/([()\\])/g,'\\$1')+") '").join(' ')+' ET',c=neu(strom(Buffer.from(t,'latin1')));kinder.push(neu('<< /Type /Page /Parent '+baum+' 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F '+schrift+' 0 R >> >> /Contents '+c+' 0 R >>'))}}
  o[kopf-1]='<< /Type /Catalog /Pages '+baum+' 0 R >>';o[baum-1]='<< /Type /Pages /Kids ['+kinder.map(k=>k+' 0 R').join(' ')+'] /Count '+kinder.length+' >>';
  const teile=[Buffer.from('%PDF-1.5\n')],weit=[];let l=teile[0].length;o.forEach((x,i)=>{weit.push(l);const b=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),Buffer.isBuffer(x)?x:Buffer.from(x),Buffer.from('\nendobj\n')]);teile.push(b);l+=b.length});teile.push(Buffer.from('xref\n0 '+(o.length+1)+'\n0000000000 65535 f \n'+weit.map(w=>String(w).padStart(10,'0')+' 00000 n \n').join('')+'trailer << /Size '+(o.length+1)+' /Root '+kopf+' 0 R >>\nstartxref\n'+l+'\n%%EOF'));return Buffer.concat(teile);
}
export const TEXTTEIL=['Textliche Festsetzungen zum Bebauungsplan Lindenweg','1.1 Allgemeines Wohngebiet (WA) nach § 4 BauNVO. Tankstellen und Gartenbaubetriebe sind unzulaessig.','1.2 Die Grundflaechenzahl betraegt 0,4, die Geschossflaechenzahl 0,8.','1.3 Es sind nur Einzelhaeuser zulaessig, hoechstens 4 Wohnungen je Wohngebaeude.','2.1 Zulaessig ist das Satteldach mit einer Neigung von 30 bis 45 Grad.','2.2 Fassaden sind in Putz oder Holz auszufuehren.','3.1 Je angefangene 500 Quadratmeter Grundstueck ist ein heimischer Laubbaum zu pflanzen.'];
// ---------- Alles an eine Seite gehängt ----------
/* weg: Dienste, die nicht antworten sollen (RegExp). Gibt die Liste der Anfragen. */
// Vorschläge wie von Photon: eine Straße des Dorfs mit und ohne Hausnummer, eine gleichnamige anderswo.
export const PHOTON=()=>{const [lat,lon]=O.geo(E0,N0),f=(p,c=[lon,lat])=>({type:'Feature',geometry:{type:'Point',coordinates:c},properties:{countrycode:'DE',country:'Deutschland',...p}});return {type:'FeatureCollection',features:[f({type:'house',osm_key:'building',street:ORT.strasse,housenumber:'7',postcode:'78999',city:ORT.name,state:'Baden-Württemberg'}),f({type:'street',osm_key:'highway',name:ORT.strasse,postcode:'86999',city:'Musterstadt',district:'Nord',state:'Bayern'},[10.9,48.3])]}};
/* photon: Vorschläge zur Adresse; ohne die Angabe antwortet der Dienst leer. */
export async function haengeAn(page,{weg=null,hochwasser=false,photon=false,osm=null}={}){
  const da=[],kopf={'access-control-allow-origin':'*'},j=(r,x)=>r.fulfill({headers:kopf,contentType:'application/json',body:JSON.stringify(x)}),leer=png(4,4,new Uint8Array(48).fill(240));
  await page.route(/owsproxy\.lgl-bw\.de|geodatenzentrum\.de|geoservices\.bayern\.de|lfu\.bayern\.de|lubw\.baden-wuerttemberg\.de|services\.bgr\.de|services\.lgrb-bw\.de|photon\.komoot\.io|eisenbahn-bundesamt\.de|nominatim\.openstreetmap\.org|geoportal\.bafg\.de|geodienste\.bfn\.de/,r=>{
    const u=new URL(r.request().url());da.push(u.host+u.pathname);if(weg?.test(u.href))return r.abort();
    if(u.pathname.includes('WFS_LGL-BW_ALKIS'))return j(r,wfs(u));if(u.host==='nominatim.openstreetmap.org'){const [lat,lon]=O.geo(...welt(dreh([[2,12]]))[0]);return j(r,osm?[{lat,lon,address:{road:ORT.strasse,house_number:'7',postcode:'99999',town:ORT.name,state:osm}}]:[])}if(u.host==='photon.komoot.io')return j(r,photon&&/linden/i.test(u.searchParams.get('q')||'')?PHOTON():{type:'FeatureCollection',features:[]});
    if(u.host==='services.lgrb-bw.de')return r.fulfill({headers:kopf,contentType:'text/xml',body:/geola_geo/.test(u.search)?'<msGMLOutput><geola_geo_gfl_layer><geola_geo_gfl_feature><Einheit>Tannberg-Formation</Einheit><Legendentext>Kies und Sand über Mergel.</Legendentext></geola_geo_gfl_feature></geola_geo_gfl_layer></msGMLOutput>':'<msGMLOutput></msGMLOutput>'});
    if(u.pathname.endsWith('lod2_4326_dgm5.json')){const [la,lo]=O.geo(E0,N0),b=[(lo-.01)*RAD,(la-.01)*RAD,(lo+.01)*RAD,(la+.01)*RAD,0,900];return j(r,{asset:{version:'1.0'},root:{transform:[1,0,0,0,0,1,0,0,0,0,1,0,...VERSATZ,1],children:[{boundingVolume:{region:[0,0,.01,.01,0,9]},content:{uri:'fern.json'}},{boundingVolume:{region:b},content:{uri:'nah/kachel.json'}}]}})}
    if(u.pathname.endsWith('kachel.json'))return j(r,{root:{children:[{content:{uri:'inhalt/1.glb'}}]}});if(u.pathname.endsWith('.glb'))return r.fulfill({headers:kopf,contentType:'application/octet-stream',body:glb(HAEUSER,VERSATZ)});
    const g=/dgm5_rgb_tiles\/(\d+)\/(\d+)\/(\d+)\.png/.exec(u.pathname);if(g)return r.fulfill({headers:kopf,contentType:'image/png',body:gelaende(...g.slice(1).map(Number))});
    if(u.host.includes('lubw')){const treffer=hochwasser&&/2660000[34]/.test(u.pathname)||/GDI_Schutzgebiete_Wasser/.test(u.pathname);return u.pathname.endsWith('/export')?r.fulfill({headers:kopf,contentType:'image/png',body:leer}):j(r,{features:treffer?[{attributes:{OBJECTID:1,KURZNAME:'Tannberg Brunnen II'}}]:[]})}
    if(u.host==='services.bgr.de')return r.fulfill({headers:kopf,contentType:'text/plain',body:'@CC8718 OBJECTID;Legendentext;Legende;\n4;Böden der Moränen;verbreitet Parabraunerden aus Geschiebemergel; gering Gleye;'});
    if(/bafg|bfn/.test(u.host))return u.pathname.includes('/NZ/')?r.fulfill({headers:kopf,contentType:'text/xml',body:'<FeatureInfoResponse></FeatureInfoResponse>'}):j(r,{type:'FeatureCollection',features:[]});
    if(/GetFeatureInfo/i.test(u.search))return r.fulfill({headers:kopf,contentType:'text/plain',body:''});return r.fulfill({headers:kopf,contentType:'image/png',body:leer});
  });
  return da;
}
// Zwei erfundene Kostenberechnungen: je m² BGF netto, Verteilung über die Kostengruppen, ein Preisstand.
const R0=require('../../kosten-rechnen.js'),TEILE=[['311',.03],['322',.06],['331',.2],['341',.07],['351',.14],['361',.13],['391',.06],['411',.05],['421',.09],['431',.03],['441',.1],['451',.02],['461',.02]];
export const kosten=[['2690','Haus Birke',640,2900,'2025-Q2'],['2691','Haus Linde',410,3350,'2026-Q1']].map(([nummer,name,bgf,je,stand],i)=>({id:'kk'+i,project_number:nummer,project_name:name,is_archived:false,state:{schema:R0.SCHEMA,ustProzent:'19',kostenstand:stand,bezug:{BGF:String(bgf),BRI:String(bgf*3.2)},
  katalog:[...new Set([...TEILE.map(t=>t[0]),'534','711'].flatMap(kg=>[kg[0]+'00',kg.slice(0,2)+'0',kg]))].sort().map(kg=>({kg,titel:'KG '+kg})),positionen:[...TEILE,['534',.08],['711',.24]].map(([kg,t],j)=>({id:'p'+j,kg,titel:'Teil '+kg,modus:'betrag',betrag:String(Math.round(bgf*je*t))}))}}));

/* Ein Scan als TIFF, wie ihn ältere Pläne haben: ein Vorschaubild, dann das Blatt in Streifen; gepackt oder roh, mit Auflösung. */
export function tiff({b,h,d},{gepackt=true,dpi=150,vorschau=true}={}){
  const teile=[],wert=(t,typ,n,v)=>{const e=Buffer.alloc(12);e.writeUInt16LE(t,0);e.writeUInt16LE(typ,2);e.writeUInt32LE(n,4);if(typ===3&&n===1)e.writeUInt16LE(v,8);else e.writeUInt32LE(v,8);return e};let ort=8;const lege=x=>{const o=ort;teile.push(x);ort+=x.length;if(ort%2){teile.push(Buffer.alloc(1));ort++}return o},u32=l=>{const x=Buffer.alloc(l.length*4);l.forEach((v,i)=>x.writeUInt32LE(v,i*4));return x};
  const ifd=(B,H,daten,art)=>{const R=200,st=[];for(let y=0;y<H;y+=R){const z=Buffer.from(daten.buffer,daten.byteOffset+y*B*3,Math.min(R,H-y)*B*3);st.push(gepackt?zlib.deflateSync(z,{level:1}):z)}const orte=st.map(lege),bits=lege(Buffer.from([8,0,8,0,8,0])),res=lege(u32([dpi*100,100])),lo=st.length>1?lege(u32(orte)):orte[0],ll=st.length>1?lege(u32(st.map(x=>x.length))):st[0].length;
    return [wert(254,4,1,art),wert(256,4,1,B),wert(257,4,1,H),wert(258,3,3,bits),wert(259,3,1,gepackt?8:1),wert(262,3,1,2),wert(273,4,st.length,lo),wert(277,3,1,3),wert(278,4,1,R),wert(279,4,st.length,ll),wert(282,5,1,res),wert(283,5,1,res),wert(296,3,1,2)]};
  const kl=vorschau?ifd(400,310,new Uint8Array(400*310*3).fill(200),1):null,gr=ifd(b,h,d,0),alle=[kl,gr].filter(Boolean),orte=[];for(const [i,e] of alle.entries()){orte.push(ort);const n=Buffer.alloc(2);n.writeUInt16LE(e.length);const w=Buffer.alloc(4);w.writeUInt32LE(i<alle.length-1?ort+2+e.length*12+4:0);lege(Buffer.concat([n,...e,w]))}
  const kopf=Buffer.alloc(8);kopf.write('II',0,'latin1');kopf.writeUInt16LE(42,2);kopf.writeUInt32LE(orte[0],4);return Buffer.concat([kopf,...teile]);
}
/* Die Funktion office-amtsdaten für dasselbe Dorf: dieselben Leser wie im Betrieb, gefüttert mit Antworten in der Form der Länder. */
export const alsGml=(liste,typ='ave:Flurstueck')=>'<?xml version="1.0" encoding="UTF-8"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:ave="urn:ave">'+liste.map(({f,p})=>'<wfs:member><'+typ+' gml:id="x'+(f.flstkennz||'1')+'"><gml:boundedBy><gml:Envelope srsName="EPSG:25832"><gml:lowerCorner>1 1</gml:lowerCorner><gml:upperCorner>2 2</gml:upperCorner></gml:Envelope></gml:boundedBy>'+Object.entries(f).map(([k,w])=>'<ave:'+k+'>'+String(w).replace(/&/g,'&amp;')+'</ave:'+k+'>').join('')+'<ave:geometrie><gml:MultiSurface srsName="EPSG:25832"><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>'+zu(p).map(q=>q.map(v=>v.toFixed(3)).join(' ')).join(' ')+'</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></ave:geometrie></'+typ+'></wfs:member>').join('')+'</wfs:FeatureCollection>';
export const FLST_GML=()=>alsGml(FLST.map(x=>({f:{flstkennz:'059999001'+x.nr.padStart(5,'0')+'______',gemarkung:ORT.name,gemeinde:ORT.name,flaeche:K.flaeche(x.p).toFixed(1),lagebeztxt:ORT.strasse},p:welt(x.p)})));
export const NUTZUNG_GML=()=>alsGml([{f:{nutzart:'Straßenverkehr'},p:welt(STRASSE)},{f:{nutzart:'Wohnbaufläche'},p:welt(FLST[0].p)}],'ave:NutzungFlurstueck');
