/* TBA Office · Machbarkeit, der Ort (22.12.2026, Claude; Edgar Martínez: Adresse eingeben und dort stehen, mit Flurstück, Nachbarn,
   Straßen und Gelände, wie bei den besten Werkzeugen dieser Art, aber im Office). Alles kommt aus amtlichen, offenen Diensten, direkt
   im Browser, ohne Schlüssel und ohne Kosten:
   · Baden-Württemberg: Liegenschaftskataster des LGL (Flurstücke, Gebäude, Nutzung, Adressen) als WFS, dl-de/by-2-0.
   · Bayern: ALKIS-Parzellarkarte der Vermessungsverwaltung als Bild, CC BY 4.0. Flurstücke als Vektor gibt Bayern nicht frei; das Office
     liest die Grenze deshalb aus der Karte ab (fünf Zentimeter je Bildpunkt).
   · Ganz Deutschland: Gebäude in 3D (LoD2) und Gelände (DGM5) von Bund und Ländern, basemap.de.
   · Übrige Länder: ihre offenen Kataster (ALKIS) und die Verzeichnisse der Bebauungspläne über die Funktion office-amtsdaten.
   · Adressen außerhalb Baden-Württembergs: OpenStreetMap (Nominatim), eine Anfrage je Suche.
   Rechnet in ETRS89/UTM 32N, Höhen in DHHN2016. Im Browser window.TBA_MB_ORT, in Node module.exports (Tests, ohne Netz). */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null),RAD=Math.PI/180;
const LGL='https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LGL-BW_ALKIS',GEB='https://sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/lod2_4326_dgm5.json',GEL='https://sg.geodatenzentrum.de/gdz_basemapde_3d_gelaende/dgm5_rgb_tiles/',OSM='https://nominatim.openstreetmap.org/search';
const KARTEN=Object.freeze({
  luft_BW:{url:'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C',layer:'IMAGES_DOP_20_RGB'},luft_BY:{url:'https://geoservices.bayern.de/od/wms/dop/v1/dop20',layer:'by_dop20c'},
  parzellen_BY:{url:'https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte',layer:'by_alkis_parzellarkarte_umr_schwarz'},parzellenfarbe_BY:{url:'https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte',layer:'by_alkis_parzellarkarte_farbe'},
  karte:{url:'https://sgx.geodatenzentrum.de/wms_basemapde',layer:'de_basemapde_web_raster_grau'}
});
const jahr=()=>new Date().getFullYear(),QUELLE=Object.freeze({
  BW:()=>'Kataster: LGL-BW ('+jahr()+'), dl-de/by-2-0',BY:()=>'Kataster: Bayerische Vermessungsverwaltung – www.geodaten.bayern.de, CC BY 4.0',lod2:()=>'Gebäude und Gelände: © basemap.de / BKG ('+jahr()+'), Datenquellen der Länder',osm:()=>'Adresse: © OpenStreetMap-Mitwirkende'});

// ---------- Koordinaten: geografisch <-> UTM, Zone 32 (Vorgabe) oder 33 (Krüger-Reihe, auf den Millimeter) ----------
const a0=6378137,fl=1/298.257222101,n1=fl/(2-fl),n2=n1*n1,n3=n2*n1,A1=a0/(1+n1)*(1+n2/4+n2*n2/64),k0=.9996;
const AL=[n1/2-2*n2/3+5*n3/16,13*n2/48-3*n3/5,61*n3/240],BE=[n1/2-2*n2/3+37*n3/96,n2/48+n3/15,17*n3/480],DE=[2*n1-2*n2/3-2*n3,7*n2/3-8*n3/5,56*n3/15];
function utm(lat,lon,zone=32){
  const s=Math.sin(lat*RAD),e=2*Math.sqrt(n1)/(1+n1),t=Math.sinh(Math.atanh(s)-e*Math.atanh(e*s)),l=(lon-(zone*6-183))*RAD,x=Math.atan2(t,Math.cos(l)),h=Math.atanh(Math.sin(l)/Math.hypot(1,t));let E=h,N=x;
  AL.forEach((a,i)=>{const j=2*(i+1);E+=a*Math.cos(j*x)*Math.sinh(j*h);N+=a*Math.sin(j*x)*Math.cosh(j*h)});return [500000+k0*A1*E,k0*A1*N];
}
function geo(E,N,zone=32){
  const x=N/(k0*A1),h=(E-500000)/(k0*A1);let x1=x,h1=h;BE.forEach((b,i)=>{const j=2*(i+1);x1-=b*Math.sin(j*x)*Math.cosh(j*h);h1-=b*Math.cos(j*x)*Math.sinh(j*h)});
  const c=Math.asin(Math.sin(x1)/Math.cosh(h1));let p=c;DE.forEach((d,i)=>{p+=d*Math.sin(2*(i+1)*c)});return [p/RAD,zone*6-183+Math.atan2(Math.sinh(h1),Math.cos(x1))/RAD];
}
// Erdmittelpunkt -> geografisch mit Höhe; die Kacheln tragen Höhen über NHN, nicht über dem Ellipsoid.
const e2=fl*(2-fl);
function vonErde(X,Y,Z){const p=Math.hypot(X,Y);let b=Math.atan2(Z,p*(1-e2)),h=0;for(let i=0;i<5;i++){const s=Math.sin(b),N=a0/Math.sqrt(1-e2*s*s);h=p/Math.cos(b)-N;b=Math.atan2(Z,p*(1-e2*N/(N+h)))}return [b/RAD,Math.atan2(Y,X)/RAD,h]}

// ---------- Netz ----------
async function hole(url,als='json',warte=20000){
  const h=new AbortController(),u=setTimeout(()=>h.abort(),warte);
  try{const r=await fetch(url,{signal:h.signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('Antwort '+r.status);return als==='json'?await r.json():als==='bytes'?await r.arrayBuffer():als==='bild'?await r.blob():await r.text()}finally{clearTimeout(u)}
}
const q1=t=>"'"+String(t).replace(/'/g,"''")+"'",wfs=(typ,{filter='',box=null,n=2000}={})=>hole(LGL+'?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=nora:'+typ+'&count='+n+(filter?'&cql_filter='+encodeURIComponent(filter):'')+(box?'&bbox='+box.map(v=>v.toFixed(2)).join(',')+',urn:ogc:def:crs:EPSG::25832':'')).then(j=>j.features||[]);
const karte=(k,box,b,h)=>{const q=KARTEN[k];return q.url+'?service=WMS&version=1.1.1&request=GetMap&layers='+q.layer+'&styles=&srs=EPSG:25832&bbox='+box.map(v=>v.toFixed(2)).join(',')+'&width='+Math.round(b)+'&height='+Math.round(h)+'&format=image/'+(k.startsWith('luft')?'jpeg':'png')};

// ---------- Suchen ----------
/* Aus einem Satz: Flurstück «Tannberg 3630/4», «Gemarkung Tannberg, Flst. 512» oder Adresse «Obere Straße 12 a, 86199 Augsburg». */
function zerlege(text){
  const t=String(text||'').replace(/\s+/g,' ').trim();if(!t)return null;
  const g=/^(-?\d{1,2}[.,]\d+)\s*[,; ]\s*(-?\d{1,3}[.,]\d+)$/.exec(t);if(g)return {art:'punkt',lat:Number(g[1].replace(',','.')),lon:Number(g[2].replace(',','.'))};
  const v=/^(?:flur\s*\d+[\s,]+)?(?:(?:flurst(?:ü|ue)ck|flurst\.?|flst\.?|fl\.?\s*-?\s*nr\.?)\s*)?(\d+\s*\/\s*\d+)[\s,]+(\D.*)$/i.exec(t);if(v)return {art:'flurstueck',ort:v[2].trim(),nummer:v[1].replace(/\s/g,'')};
  const f=/^(?:gemarkung\s+)?(.+?)[\s,]+(?:flur\s*\d+[\s,]+)?(?:(?:flurst(?:ü|ue)ck|flurst\.?|flst\.?|fl\.?\s*-?\s*nr\.?|nr\.?)\s*)?(\d+(?:\s*\/\s*\d+)?)$/i.exec(t),wort=/flurst|flst|fl\.?\s*-?\s*nr|gemarkung/i.test(t);
  if(f&&(wort||/\//.test(f[2])))return {art:'flurstueck',ort:f[1].replace(/^gemarkung\s+/i,'').replace(/[\s,]*(flurst(ü|ue)ck|flurst\.?|flst\.?|fl\.?\s*-?\s*nr\.?|nr\.?)\s*$/i,'').replace(/,$/,'').trim(),nummer:f[2].replace(/\s/g,'')};
  const m=/^(.*?\D)\s+((?!\d{5}\b)\d+\s*[a-zA-Z]?(?:\s*[-–]\s*\d+\s*[a-zA-Z]?)?)\s*(?:,|\s)\s*(\d{5})?\s*(\D[^,]*)$/.exec(t);if(m)return {art:'adresse',strasse:m[1].replace(/,$/,'').trim(),nummer:m[2].replace(/\s+/g,' ').trim(),plz:m[3]||'',ort:m[4].trim(),text:t};
  const o=/^(.+?),\s*(\d{5})?\s*(\D[^,]*)$/.exec(t);if(o)return {art:'adresse',strasse:o[1].trim(),nummer:'',plz:o[2]||'',ort:o[3].trim(),text:t};
  return {art:'adresse',strasse:'',nummer:'',plz:'',ort:'',text:t};
}
const strasseArt=t=>t.replace(/stra(ß|ss)e\b/gi,'str').replace(/str\.?(\s|$)/gi,'str%$1').trim();
async function sucheBW(q){
  const ort=q.ort.replace(/^(insel|stadt|gemeinde)\s+/i,'').split(/[(/]/)[0].trim();if(!ort)return [];
  if(q.art==='flurstueck'){
    const l=await wfs('v_al_flurstueck',{filter:'flurstueckstext='+q1(q.nummer)+' AND (gemarkung_name ILIKE '+q1(ort+'%')+' OR gemeinde_name ILIKE '+q1(ort+'%')+')',n:12});
    return l.map(f=>{const p=ring(f.geometry),c=K.mitte(p);return {art:'flurstueck',land:'BW',text:'Flurstück '+f.properties.flurstueckstext+', Gemarkung '+f.properties.gemarkung_name,ort:f.properties.gemeinde_name,gemarkung:f.properties.gemarkung_name,punkt:c,flst:f.properties.flurstueckskennzeichen}});
  }
  const g=await wfs('v_al_gemeinde',{filter:'gemeinde_name ILIKE '+q1(ort+'%'),n:6});if(!g.length||!q.strasse)return [];const genau=g.filter(x=>x.properties.gemeinde_name.toLowerCase()===ort.toLowerCase()),liste=(genau.length?genau:g).slice(0,3),out=[];
  for(const x of liste){
    const id=String(x.properties.gemeinde_id).padStart(8,'0'),s=await wfs('v_al_strasse_gewann',{filter:'gesamtschluessel LIKE '+q1(id+'%')+' AND lagebezeichnung ILIKE '+q1(strasseArt(q.strasse)+'%'),n:4});
    for(const y of s){const nr=q.nummer.toLowerCase().replace(/(\d)\s*([a-z])/,'$1 $2'),h=await wfs('v_al_lagebezeichnung',{filter:'gesamtschluessel='+q1(y.properties.gesamtschluessel)+(nr?' AND hausnummer='+q1(nr):' AND hausnummer IS NOT NULL'),n:nr?3:1});
      for(const z of h)out.push({art:'adresse',land:'BW',text:y.properties.lagebezeichnung+(nr?' '+z.properties.hausnummer:'')+', '+x.properties.gemeinde_name,ort:x.properties.gemeinde_name,punkt:z.geometry.coordinates.slice(0,2)})}
  }
  return out;
}
// Alle sechzehn Länder mit ihrem Kürzel; vier rechnen im Kataster in der östlichen Zone.
const LANDKURZ=Object.freeze({'Baden-Württemberg':'BW','Bayern':'BY','Berlin':'BE','Brandenburg':'BB','Bremen':'HB','Hamburg':'HH','Hessen':'HE','Mecklenburg-Vorpommern':'MV','Niedersachsen':'NI','Nordrhein-Westfalen':'NW','Rheinland-Pfalz':'RP','Saarland':'SL','Sachsen':'SN','Sachsen-Anhalt':'ST','Schleswig-Holstein':'SH','Thüringen':'TH'}),LAENDER=Object.freeze(Object.fromEntries(Object.entries(LANDKURZ).map(([n,k])=>[k,n]))),ZONE33=new Set(['BE','BB','MV','SN']);
async function sucheOSM(text){
  const l=await hole(OSM+'?format=jsonv2&addressdetails=1&countrycodes=de&limit=5&q='+encodeURIComponent(text));
  return l.map(x=>{const a=x.address||{},o=a.city||a.town||a.village||a.municipality||a.hamlet||'';return {art:'adresse',osm:true,genau:!!a.house_number,land:LANDKURZ[a.state]||'andere',text:[[a.road,a.house_number].filter(Boolean).join(' '),[a.postcode,o].filter(Boolean).join(' ')].filter(Boolean).join(', ')||x.display_name.split(',').slice(0,3).join(','),ort:o,punkt:utm(Number(x.lat),Number(x.lon))}}).filter((x,i,l)=>l.findIndex(y=>y.text===x.text)===i);
}
async function suche(text){
  const q=zerlege(text);if(!q)return [];if(q.art==='punkt'){const l=landVon(q.lat,q.lon);return [{art:'punkt',land:l,text:q.lat.toFixed(5)+', '+q.lon.toFixed(5),ort:'',punkt:utm(q.lat,q.lon)}]}
  const amt=await sucheBW(q).catch(e=>{console.warn('Kataster BW',e.message);return []});if(amt.length)return amt;
  if(q.art==='flurstueck')throw Error('Nach Flurstücksnummern lässt sich nur in Baden-Württemberg suchen. Bitte die nächste Adresse eingeben und das Flurstück im Modell anklicken.');
  return sucheOSM(q.text);
}
// Grob, nur für Punkte ohne Adresse: ob das bayerische oder das württembergische Kataster gefragt wird.
const landVon=(lat,lon)=>lat>47.5&&lat<49.8&&lon>7.5&&lon<10.1?'BW':lat>47.2&&lat<50.6&&lon>=9.9&&lon<13.9?'BY':'andere';

// ---------- Kataster in Baden-Württemberg ----------
function ring(g){const c=g?.type==='MultiPolygon'?[...g.coordinates].sort((a,b)=>b[0].length-a[0].length)[0][0]:g?.type==='Polygon'?g.coordinates[0]:null;if(!c)return [];const p=c.map(x=>[x[0],x[1]]);if(p.length>1&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.001)p.pop();return p}
const ringe=g=>g?.type==='MultiPolygon'?g.coordinates.map(c=>ring({type:'Polygon',coordinates:c})):g?.type==='Polygon'?[ring(g)]:[];
// Eine Fläche auf den gezeigten Ausschnitt gekappt (Sutherland-Hodgman): ganze Straßennetze sind sonst ein einziges Vieleck.
function kappe(p,[x0,y0,x1,y1]){
  const seite=(l,ein,quer)=>{const o=[];for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],A=ein(a),B=ein(b);if(A)o.push(a);if(A!==B)o.push(quer(a,b))}return o},bei=(i,v)=>(a,b)=>{const t=(v-a[i])/(b[i]-a[i]);return i?[a[0]+(b[0]-a[0])*t,v]:[v,a[1]+(b[1]-a[1])*t]};
  let l=p;for(const [f,g] of [[q=>q[0]>=x0,bei(0,x0)],[q=>q[0]<=x1,bei(0,x1)],[q=>q[1]>=y0,bei(1,y0)],[q=>q[1]<=y1,bei(1,y1)]]){l=seite(l,f,g);if(l.length<3)return []}return l;
}
const NUTZUNG=[[/verkehr|platz/i,'strasse'],[/^weg/i,'weg'],[/gew(ä|ae)sser|hafen/i,'gewaesser'],[/wald|geh(ö|oe)lz|heide|moor|sumpf|landwirt|friedhof|sport|freizeit|erholung|vegetation|unland/i,'gruen']];
const nutzungArt=n=>NUTZUNG.find(([r])=>r.test(n||''))?.[1]||'';
async function katasterBW(punkt,radius){
  const b=[punkt[0]-radius,punkt[1]-radius,punkt[0]+radius,punkt[1]+radius],[f,g,t]=await Promise.all([wfs('v_al_flurstueck',{box:b}),wfs('v_al_gebaeude',{box:b}),wfs('v_al_tatsaechliche_nutzung',{box:b}).catch(()=>[])]);
  return {
    flurstuecke:f.map(x=>({id:x.properties.flurstueckskennzeichen||x.id,nr:x.properties.flurstueckstext,gemarkung:x.properties.gemarkung_name,gemeinde:x.properties.gemeinde_name,buch:x.properties.amtliche_flaeche,p:ring(x.geometry)})).filter(x=>x.p.length>2),
    gebaeude:g.map(x=>({id:String(x.properties.gml_id||'').slice(-8),art:x.properties.gebaeudefunktion_name||'',p:ring(x.geometry)})).filter(x=>x.p.length>2),
    nutzung:t.flatMap(x=>{const a=nutzungArt(x.properties.objektname);return a?ringe(x.geometry).map(p=>({art:a,name:x.properties.unterart_name||x.properties.objektname,p:kappe(p,b)})).filter(y=>y.p.length>2&&K.flaeche(y.p)>1):[]})
  };
}

/* Kataster in den übrigen Ländern: über die Funktion office-amtsdaten, weil nicht jeder Dienst einem Browser antwortet. frage(body) stellt die
   Anfrage und gibt ihr Ergebnis zurück. Vier Länder rechnen in Zone 33; hier kommt alles in Zone 32 an. */
async function kataster(land,punkt,radius,frage){
  if(land==='BW')return katasterBW(punkt,radius);if(land==='BY'||!LAENDER[land])return null;const ost=ZONE33.has(land),mitte=ost?utm(...geo(...punkt),33):punkt,um=p=>ost?p.map(q=>utm(...geo(q[0],q[1],33))):p,b=[punkt[0]-radius,punkt[1]-radius,punkt[0]+radius,punkt[1]+radius];
  const r=await frage({action:'flurstuecke',land,mitte:mitte.map(v=>Math.round(v*1000)/1000),radius});if(!r?.dienst)return null;
  return {quelle:r.quelle||'',gebaeude:[],flurstuecke:(r.flurstuecke||[]).map(f=>({...f,p:um(f.p)})).filter(f=>f.p.length>2),nutzung:(r.nutzung||[]).flatMap(x=>{const a=nutzungArt(x.name),p=a?kappe(um(x.p),b):[];return p.length>2&&K.flaeche(p)>1?[{art:a,name:x.name,p}]:[]})};
}

// ---------- Gebäude in 3D (LoD2, basemap.de) ----------
/* Ein Kachelinhalt (glb): je Fläche Kennung und Art. Gibt Dreiecke in UTM mit Höhe über NHN, je Gebäude zusammen. */
function liesKachel(bytes,versatz=[0,0,0]){
  const d=new DataView(bytes),len=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len))),bo=20+len+8,bv=j.bufferViews||[],t=j.extensions?.EXT_structural_metadata?.propertyTables?.[0],haus=new Map();
  const wort=(p,i)=>{if(!p)return '';const o=bo+(bv[p.stringOffsets].byteOffset||0),v=bo+(bv[p.values].byteOffset||0),a=d.getUint32(o+i*4,true),e=d.getUint32(o+i*4+4,true);return new TextDecoder().decode(new Uint8Array(bytes,v+a,e-a))};
  for(const m of j.meshes||[])for(const q of m.primitives||[]){
    const ac=n=>{const a=j.accessors[n],v=bv[a.bufferView],g={5121:1,5123:2,5125:4,5126:4}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3}[a.type],s=v.byteStride||g*k,o=bo+(v.byteOffset||0)+(a.byteOffset||0);return {n:a.count,an:(i,c=0)=>{const p=o+i*s+c*g;return a.componentType===5126?d.getFloat32(p,true):a.componentType===5125?d.getUint32(p,true):a.componentType===5123?d.getUint16(p,true):d.getUint8(p)}}};
    const pos=ac(q.attributes.POSITION),fid=q.attributes._FEATURE_ID_0===undefined?null:ac(q.attributes._FEATURE_ID_0),ix=q.indices===undefined?{n:pos.n,an:i=>i}:ac(q.indices),punkt=new Array(pos.n);
    const lage=i=>punkt[i]||(punkt[i]=(()=>{const [la,lo,h]=vonErde(pos.an(i,0)+versatz[0],pos.an(i,1)+versatz[1],pos.an(i,2)+versatz[2]),u=utm(la,lo);return [u[0],u[1],h]})());
    for(let i=0;i+2<ix.n;i+=3){const a=ix.an(i),f=fid?Math.round(fid.an(a)):0,id=wort(t?.properties?.gml_id,f)||String(f),art=/roof|dach/i.test(wort(t?.properties?.surface,f))?'dach':'wand';let h=haus.get(id);if(!h)haus.set(id,h={id,dach:[],wand:[]});h[art].push([lage(a),lage(ix.an(i+1)),lage(ix.an(i+2))])}
  }
  return [...haus.values()];
}
// Der Umriss aus den Dachflächen: Kanten, die nur eine Fläche hat, zum Ring gekettet.
function umrissAus(dreiecke){
  const s=q=>Math.round(q[0]*20)+','+Math.round(q[1]*20),k=new Map(),pt=new Map();
  for(const t of dreiecke){if(Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0]))<.02)continue;for(let i=0;i<3;i++){const a=s(t[i]),b=s(t[(i+1)%3]);if(a===b)continue;pt.set(a,t[i]);pt.set(b,t[(i+1)%3]);const n=a<b?a+'|'+b:b+'|'+a;k.set(n,(k.get(n)||0)+1)}}
  const nach=new Map();for(const [n,z] of k)if(z===1){const [a,b]=n.split('|');(nach.get(a)||nach.set(a,[]).get(a)).push(b);(nach.get(b)||nach.set(b,[]).get(b)).push(a)}
  let best=[];const weg=new Set();for(const st of nach.keys()){if(weg.has(st))continue;const r=[st];weg.add(st);let c=st,vor='';for(let i=0;i<4000;i++){const n=(nach.get(c)||[]).find(x=>x!==vor&&!weg.has(x));if(!n)break;r.push(n);weg.add(n);vor=c;c=n}const p=r.map(x=>pt.get(x).slice(0,2));if(p.length>2&&K.flaeche(p)>(best.length?K.flaeche(best):0))best=p}
  // Punkte auf der Geraden weglassen.
  return best.filter((q,i)=>{const a=best[(i+best.length-1)%best.length],b=best[(i+1)%best.length];return Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)>.04});
}
function mitHoehen(h){
  const zD=h.dach.flat().map(p=>p[2]),zW=h.wand.flat().map(p=>p[2]),alle=[...zD,...zW];if(!alle.length)return null;const boden=Math.min(...alle),first=Math.max(...alle);
  // Traufe: das obere Ende der längsten Wandkanten; bei Flachdach gleich der Oberkante.
  let l=new Map();for(const t of h.dach)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];if(Math.abs(a[2]-b[2])<.05){const n=Math.round((a[2]+b[2])*5)/10;l.set(n,(l.get(n)||0)+Math.hypot(a[0]-b[0],a[1]-b[1]))}}
  const lang=[...l].filter(([z])=>z>boden+1.5&&z<first-.3).sort((a,b)=>b[1]-a[1])[0];return {...h,boden,first,traufe:lang?Math.min(first,lang[0]):first};
}
let wurzel=null;
async function gebaeude3d(punkt,radius){
  const ecken=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>geo(punkt[0]+a*radius,punkt[1]+b*radius)),r=[Math.min(...ecken.map(e=>e[1]))*RAD,Math.min(...ecken.map(e=>e[0]))*RAD,Math.max(...ecken.map(e=>e[1]))*RAD,Math.max(...ecken.map(e=>e[0]))*RAD];
  const trifft=k=>{const b=k?.boundingVolume?.region;return !b||(b[0]<=r[2]&&b[2]>=r[0]&&b[1]<=r[3]&&b[3]>=r[1])},inhalt=[];wurzel=wurzel||hole(GEB,'json',30000);wurzel.catch(()=>{wurzel=null});const w=await wurzel,vers=(w.root.transform||[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]).slice(12,15);let n=0;
  const geh=async(knoten,basis)=>{if(!trifft(knoten))return;const u=knoten.content&&(knoten.content.uri||knoten.content.url);if(u){const v=new URL(u,basis).href;if(/\.json(\?|$)/.test(v)){if(n++<60){const j=await hole(v).catch(()=>null);if(j?.root)await geh(j.root,v)}}else if(trifft(knoten))inhalt.push(v)}await Promise.all((knoten.children||[]).map(c=>geh(c,basis)))};
  await geh({children:w.root.children},GEB);const kacheln=await Promise.all([...new Set(inhalt)].slice(0,16).map(u=>hole(u,'bytes',30000).then(b=>liesKachel(b,vers)).catch(()=>[])));
  const nah=h=>[...h.dach,...h.wand].some(t=>t.some(p=>Math.hypot(p[0]-punkt[0],p[1]-punkt[1])<radius));return kacheln.flat().filter(nah).map(h=>mitHoehen({...h,kurz:h.id.slice(-8)})).filter(Boolean);
}

// ---------- Gelände (DGM5, basemap.de) ----------
const Z=15,KP=512,merk=(lat,lon)=>{const n=2**Z*KP;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*RAD))/Math.PI)/2*n]};
async function kachelHoehen(x,y){
  const b=await hole(GEL+Z+'/'+x+'/'+y+'.png','bild'),i=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);const p=g.getImageData(0,0,c.width,c.height).data,h=new Float32Array(c.width*c.height);
  for(let k=0;k<h.length;k++)h[k]=p[k*4+3]?-10000+(p[k*4]*65536+p[k*4+1]*256+p[k*4+2])*.1:NaN;return h;
}
/* Ein Raster in Metern um den Punkt: {x0,y0,s,nx,ny,z}. Die Höhen stehen in Dezimetern, dazwischen wird gemittelt. */
async function gelaende(punkt,radius,s=2.5){
  const n=Math.ceil(radius/s),x0=punkt[0]-n*s,y0=punkt[1]-n*s,nx=2*n+1,z=new Float32Array(nx*nx),ka=new Map(),ort=[];
  for(let j=0;j<nx;j++)for(let i=0;i<nx;i++){const [la,lo]=geo(x0+i*s,y0+j*s),m=merk(la,lo);ort.push(m)}
  const teil=(px,py)=>Math.floor(px/KP)+'/'+Math.floor(py/KP),noetig=new Set();for(const [px,py] of ort)for(const [a,b] of [[-.5,-.5],[.5,.5]])noetig.add(teil(px+a,py+b));
  await Promise.all([...noetig].slice(0,16).map(async k=>{const [x,y]=k.split('/');ka.set(k,await kachelHoehen(x,y).catch(()=>null))}));
  const an=(px,py)=>{const k=ka.get(teil(px,py));return k?k[(py%KP|0)*KP+(px%KP|0)]:NaN};let gut=0;
  ort.forEach(([px,py],i)=>{const x=px-.5,y=py-.5,fx=x-Math.floor(x),fy=y-Math.floor(y),X=Math.floor(x),Y=Math.floor(y),v=(an(X,Y)*(1-fx)+an(X+1,Y)*fx)*(1-fy)+(an(X,Y+1)*(1-fx)+an(X+1,Y+1)*fx)*fy;z[i]=v;if(Number.isFinite(v))gut++});
  if(!gut)throw Error('Für diesen Ort gibt es keine Geländehöhen.');return {x0,y0,s,nx,ny:nx,z:glaette(z,nx,nx)};
}
// Höhen in ganzen Dezimetern geben Treppen: ein leichtes Mitteln über die Nachbarn nimmt sie weg, ohne Böschungen zu verschleifen.
function glaette(z,nx,ny){const o=new Float32Array(z.length);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let s=0,g=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=nx||y>=ny)continue;const v=z[y*nx+x];if(!Number.isFinite(v))continue;const w=(a?1:2)*(b?1:2);s+=v*w;g+=w}o[j*nx+i]=g?s/g:NaN}return o}
function hoeheIm(r,x,y){if(!r)return null;const u=Math.max(0,Math.min(r.nx-1.001,(x-r.x0)/r.s)),v=Math.max(0,Math.min(r.ny-1.001,(y-r.y0)/r.s)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,z=(p,q)=>r.z[q*r.nx+p];return (z(i,j)*(1-a)+z(i+1,j)*a)*(1-b)+(z(i,j+1)*(1-a)+z(i+1,j+1)*a)*b}

/* Die farbige Parzellarkarte in den ruhigen Tönen des Modells: Bauland als Grund, Straßen hell, Grün und Wasser blass, Linien und Schrift grau.
   Gibt eine Leinwand zurück; weiss(p) sagt, wie viel eines Vielecks auf der Karte weiß ist, also Straße. */
function ruhig(bild){
  const c=document.createElement('canvas');c.width=bild.width||bild.naturalWidth;c.height=bild.height||bild.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bild,0,0);const d=g.getImageData(0,0,c.width,c.height),q=d.data,art=new Uint8Array(c.width*c.height);
  for(let i=0,j=0;i<q.length;i+=4,j++){
    const r=q[i],e=q[i+1],b=q[i+2],hi=Math.max(r,e,b),lo=Math.min(r,e,b),s=hi-lo;let f;
    if(hi<150&&s<60)f=[176,179,184];else if(s<14)f=lo>240?(art[j]=1,[251,251,251]):[lo*.35+150,lo*.35+152,lo*.35+155];else if(e===hi&&e-b>10&&e-r>4)f=[224,230,219];else if(b===hi&&b-r>14)f=[207,221,232];else f=[236,237,237];
    q[i]=f[0];q[i+1]=f[1];q[i+2]=f[2];q[i+3]=255}
  g.putImageData(d,0,0);c.weiss=(p,kasten)=>{const [x0,y0,x1]=kasten,m=c.width/(x1-x0),xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),X0=Math.min(...xs),X1=Math.max(...xs),Y0=Math.min(...ys),Y1=Math.max(...ys);let n=0,w=0;for(let i=1;i<14;i++)for(let k=1;k<14;k++){const a=[X0+(X1-X0)*i/14,Y0+(Y1-Y0)*k/14];let ein=false;for(let u=0,v=p.length-1;u<p.length;v=u++)if((p[u][1]>a[1])!==(p[v][1]>a[1])&&a[0]<(p[v][0]-p[u][0])*(a[1]-p[u][1])/(p[v][1]-p[u][1])+p[u][0])ein=!ein;if(!ein)continue;const px=Math.round((a[0]-x0)*m),py=Math.round(c.height-(a[1]-y0)*m);if(px<0||py<0||px>=c.width||py>=c.height)continue;n++;w+=art[py*c.width+px]}return n?w/n:0};
  return c;
}
const api={ruhig,utm,geo,vonErde,zerlege,suche,sucheBW,sucheOSM,landVon,ring,kappe,nutzungArt,katasterBW,kataster,LAENDER,LANDKURZ,ZONE33,liesKachel,umrissAus,mitHoehen,gebaeude3d,gelaende,glaette,hoeheIm,karte,KARTEN,QUELLE,hole};
root.TBA_MB_ORT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
