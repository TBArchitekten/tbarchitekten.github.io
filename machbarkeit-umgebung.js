/* TBA Office · Machbarkeit, die Umgebung (22.12.2026, Claude): was um das Grundstück herum gilt und was das für den Entwurf heißt.
   Hochwasser, Schutzgebiete, Boden, Lärm und Denkmal fragt das Office bei den Fachdiensten der Länder und des Bundes ab, mit dem Umriss
   des Grundstücks; für vierzehn Länder antwortet bei Hochwasser und Schutzgebieten der Bund (24.12.2026). Starkregen, Hang, Nachbarschaft und Sonne rechnet es selbst aus Gelände und Gebäuden: Die Karte des Bundes für
   Starkregen kennt Baden-Württemberg und Bayern nicht. Jeder Punkt sagt in einem Satz, was zu tun ist, und nennt seine Quelle; was sich
   nicht abfragen ließ, steht als nicht abgefragt da, nie als unauffällig. window.TBA_MB_UMGEBUNG, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null),O=root.TBA_MB_ORT||(typeof require!=='undefined'?require('./machbarkeit-ort.js'):null),s=v=>v===null||v===undefined?'':String(v),de=(n,k=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k});
const LUBW='https://rips-gdi.lubw.baden-wuerttemberg.de/arcgis/rest/services/',LFU='https://www.lfu.bayern.de/gdi/wms/';
// ---------- Fragen an die Dienste ----------
async function lubw(dienst,lage,p,felder='*'){
  const g=JSON.stringify({rings:[[...p,p[0]].map(q=>[Math.round(q[0]*100)/100,Math.round(q[1]*100)/100])],spatialReference:{wkid:25832}}),j=await O.hole(LUBW+dienst+'/MapServer/'+lage+'/query?geometry='+encodeURIComponent(g)+'&geometryType=esriGeometryPolygon&inSR=25832&spatialRel=esriSpatialRelIntersects&outFields='+encodeURIComponent(felder)+'&returnGeometry=false&f=json','json',12000);
  if(j.error)throw Error(j.error.message||'Fehler');return (j.features||[]).map(f=>f.attributes||{});
}
/* WMS GetFeatureInfo an mehreren Punkten; gibt den Text je Punkt. */
async function wms(url,layer,punkte,fmt='text/plain'){
  return Promise.all(punkte.map(p=>O.hole(url+(url.includes('?')?'&':'?')+'service=WMS&version=1.1.1&request=GetFeatureInfo&layers='+layer+'&query_layers='+layer+'&styles=&srs=EPSG:25832&bbox='+[p[0]-25,p[1]-25,p[0]+25,p[1]+25].map(v=>v.toFixed(2)).join(',')+'&width=101&height=101&x=50&y=50&format=image/png&feature_count=8&info_format='+encodeURIComponent(fmt),'text',12000)));
}
// Die Antwort der Kartendienste von Esri: Zeilen «@Layer Feld;Feld;», darunter die Werte.
function esriText(t){const out=[];let felder=null,layer='';for(const z of s(t).split(/\r?\n/)){const l=z.trim();if(!l)continue;if(l.startsWith('@')){const m=/^@(.*?)\s+(\S.*;.*)$/.exec(l);layer=m?m[1]:l.slice(1);felder=(m?m[2]:'').split(';').map(x=>x.trim());continue}if(felder){const w=l.split(';').map(x=>x.trim());out.push({layer,...Object.fromEntries(felder.map((f,i)=>[f,w[i]||'']))})}}return out}
/* Geologischer Dienst Baden-Württemberg: Die Ebenen antworten erst ab einem gröberen Maßstab, deshalb ein großer Ausschnitt um den Punkt.
   Gibt je Treffer die Ebene und ihre Felder. */
const LGRB='https://services.lgrb-bw.de/index.phtml?SERVICE_NAME=',klar=t=>s(t).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&').trim();
function gmlFelder(t){const out=[];for(const m of s(t).matchAll(/<([\w-]+)_feature>([\s\S]*?)<\/\1_feature>/g)){const f={ebene:m[1]};for(const q of m[2].replace(/<gml:boundedBy>[\s\S]*?<\/gml:boundedBy>/g,'').matchAll(/<([A-Za-zÄÖÜäöüß/]+)>([^<]*)<\/\1>/g))f[q[1]]=klar(q[2]);out.push(f)}return out}
async function lgrb(dienst,ebenen,p){const l=ebenen.join(',');return gmlFelder(await O.hole(LGRB+dienst+'&service=WMS&version=1.1.1&request=GetFeatureInfo&layers='+l+'&query_layers='+l+'&styles=&srs=EPSG:25832&bbox='+[p[0]-1000,p[1]-1000,p[0]+1000,p[1]+1000].map(v=>v.toFixed(2)).join(',')+'&width=401&height=401&x=200&y=200&format=image/png&feature_count=12&info_format=application/vnd.ogc.gml','text',12000))}
/* Die Dienste des Bundes, dieselbe Liste wie in office-amtsdaten/core.mjs. Gefragt wird zuerst über das Office, weil nicht jeder Dienst einem Browser
   antwortet, sonst direkt. Gibt die Antwort je Punkt. */
const BUND=Object.freeze({
  gefahr:{url:'https://geoportal.bafg.de/arcgis1/services/INSPIRE/NZ/MapServer/WmsServer',layer:'NZ.HazardArea',format:'text/xml'},
  wasser:{url:'https://geoportal.bafg.de/arcgis1/services/INSPIRE/AM/MapServer/WmsServer',layer:'AM.DrinkingWaterProtectionArea,AM.MineralSpringProtectionArea,AM.Floodplain',format:'application/geo+json'},
  natur:{url:'https://geodienste.bfn.de/ogc/wms/schutzgebiet',layer:'Naturschutzgebiete,Nationalparke,Nationale_Naturmonumente,Fauna_Flora_Habitat_Gebiete,Vogelschutzgebiete,Biosphaerenreservate,Landschaftsschutzgebiete,Naturparke',format:'application/geo+json'}
});
const bundAnfrage=(was,[lat,lon])=>{const d=BUND[was],r=.0005;return d.url+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo&SRS=EPSG:4326&BBOX='+[lon-r,lat-r,lon+r,lat+r].map(v=>v.toFixed(5)).join(',')+'&WIDTH=101&HEIGHT=101&X=50&Y=50&LAYERS='+d.layer+'&QUERY_LAYERS='+d.layer+'&STYLES=&FORMAT=image/png&FEATURE_COUNT=30&INFO_FORMAT='+encodeURIComponent(d.format)};
async function bund(was,punkte,amt){
  const l=punkte.map(p=>O.geo(...p).slice(0,2).map(v=>Math.round(v*1e6)/1e6));
  if(amt)try{const r=await amt({action:'umgebung',was,punkte:l});if(Array.isArray(r?.antworten)&&r.antworten.length===l.length)return r.antworten.map(s)}catch(e){console.warn('Umgebung über das Office',was,e?.message||e)}
  return Promise.all(l.map(q=>O.hole(bundAnfrage(was,q),'text',14000)));
}
// Hochwasser: welche Stufen einen Punkt erreichen («high» häufig, «medium» etwa alle hundert Jahre, «low/extrem» extrem) und ob es das Meer ist.
function liesGefahr(texte){
  const out={stufen:new Set(),meer:false};for(const t of texte){if(!/FeatureInfoResponse|<FIELDS/i.test(t)||/ServiceException/i.test(t))throw Error('unerwartete Antwort');for(const m of t.matchAll(/<FIELDS\b[^>]*>/gi)){const w=/LikelihoodOfOccurrence="([^"]*)"/i.exec(m[0])?.[1].toLowerCase();if(!w||w==='null')continue;out.stufen.add(/^low|extrem/.test(w)?'extrem':w);if(/seaWater/i.test(m[0]))out.meer=true}}
  return out;
}
const WASSER=Object.freeze({'AM.DrinkingWaterProtectionArea':'Wasserschutzgebiet','AM.MineralSpringProtectionArea':'Heilquellenschutzgebiet','AM.Floodplain':'Überschwemmungsgebiet'}),NATUR=Object.freeze({Naturschutzgebiete:'Naturschutzgebiet',Nationalparke:'Nationalpark',Nationale_Naturmonumente:'Nationales Naturmonument',Fauna_Flora_Habitat_Gebiete:'FFH-Gebiet',Vogelschutzgebiete:'Vogelschutzgebiet',Biosphaerenreservate:'Biosphärenreservat',Landschaftsschutzgebiete:'Landschaftsschutzgebiet',Naturparke:'Naturpark'});
// Gebiete aus einer Antwort in GeoJSON: Art und Name, jedes einmal.
function liesGebiete(texte,arten){
  const out=new Map();for(const t of texte){const j=JSON.parse(t);if(!Array.isArray(j?.features))throw Error('unerwartete Antwort');
    for(const f of j.features){const art=arten[f.layerName];if(!art)continue;const o=f.properties||{},n=wort(o,'NAME')||s(Object.entries(o).find(([k,v])=>/name/i.test(k)&&s(v).trim()&&!/^null$/i.test(s(v)))?.[1]).trim();out.set(art+'|'+n,[art,n])}}
  return [...out.values()].sort((a,b)=>Object.values(arten).indexOf(a[0])-Object.values(arten).indexOf(b[0]));
}
// Was die Karte der Baugrundgefahren nennt, und was das für den Entwurf heißt.
const GEFAHR=Object.freeze({geola_ing_rgk:['Rutschungsgebiet','achtung','Hang und Baugrube früh mit einem Baugrundgutachter planen.'],geola_ing_rgv:['Steinschlag oder Felssturz möglich','achtung','Vor dem Entwurf mit dem Landratsamt klären.'],geola_ing_heb:['Ölschiefer, der sich heben kann','achtung','Nicht austrocknen lassen, die Bodenplatte darauf auslegen.'],
  geola_ing_setz:['Setzungen möglich','achtung','Die Gründung früh mit einem Baugrundgutachter klären.'],geola_ing_kgf:['Verkarstung','achtung','Mit Hohlräumen rechnen; Versickerung und Erdwärme vorher prüfen.'],geola_ing_jv:['Boden, der mit der Jahreszeit schrumpft und quillt','info','Tiefer gründen und Abstand zu großen Bäumen halten.'],geola_ing_vfg:['Fels, der an der Luft rasch zerfällt','info','Die Baugrube schnell schließen, Böschungen schützen.']});
function baugrundBW(geo,gefahr){
  const g=geo.find(f=>f.Einheit||f.Legendentext);if(!g)return null;const satz=s(g.Legendentext).split(/(?<=\w{4}[.;])\s/)[0].replace(/[.;]\s*$/,''),text=satz.length>170?satz.slice(0,170).replace(/\s+\S*$/,'')+' …':satz,l=[...new Map(gefahr.filter(f=>GEFAHR[f.ebene]).map(f=>[f.ebene,f])).values()].map(f=>({d:GEFAHR[f.ebene],b:s(f.Beschreibung)}));
  const nenn=x=>x.d[0]+(x.b&&!x.d[0].toLowerCase().includes(x.b.toLowerCase().slice(0,8))&&!/^jahreszeitlich|^ver(ä|ae)nderlich/i.test(x.b)?' ('+x.b+')':'');
  return {stand:l.some(x=>x.d[1]==='achtung')?'achtung':l.length?'info':'ruhig',satz:'Im Untergrund: '+[g.Einheit,text].filter(Boolean).join(', ')+'. '+(l.length?l.map(x=>nenn(x)+': '+x.d[2]).join(' '):'Rutschung, Setzung, Hebung und Karst sind hier nicht kartiert.')+' Ein Baugrundgutachten ersetzt die Karte nicht.',werte:[['Geologische Einheit',g.Einheit||text],['Gefahren laut Karte',l.length?l.map(x=>x.d[0]).join(' · '):'keine']]};
}
const probe=p=>{const c=K.mitte(p);return [c,...p.filter((_,i)=>i%Math.max(1,Math.ceil(p.length/4))===0).slice(0,4).map(q=>[c[0]+(q[0]-c[0])*.8,c[1]+(q[1]-c[1])*.8])]};
const wort=(o,...n)=>{for(const k of n)for(const [f,v] of Object.entries(o||{}))if(f.toLowerCase()===k.toLowerCase()&&s(v)&&s(v)!=='Null')return s(v);return ''},einmal=l=>[...new Set(l.filter(Boolean))];

// ---------- Aus Gelände und Gebäuden selbst gerechnet ----------
/* Wo Wasser steht und wo es herkommt: Senken bis zum Überlauf gefüllt, danach der Abfluss in Richtung des stärksten Gefälles. */
function wasser(r){
  const {nx,ny,s:sw}=r,n=nx*ny,z=r.hoehe||((i)=>r.z[i]),h=Float64Array.from({length:n},(_,i)=>z(i)),f=new Float64Array(n).fill(Infinity),zu=new Uint8Array(n),halde=[];
  const rein=(v,i)=>{let k=halde.length;halde.push([v,i]);while(k){const p=(k-1)>>1;if(halde[p][0]<=halde[k][0])break;[halde[p],halde[k]]=[halde[k],halde[p]];k=p}},raus=()=>{const o=halde[0],l=halde.pop();if(halde.length){halde[0]=l;let k=0;for(;;){let a=2*k+1;if(a>=halde.length)break;if(a+1<halde.length&&halde[a+1][0]<halde[a][0])a++;if(halde[k][0]<=halde[a][0])break;[halde[k],halde[a]]=[halde[a],halde[k]];k=a}}return o};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(!i||!j||i===nx-1||j===ny-1){const k=j*nx+i;f[k]=h[k];zu[k]=1;rein(h[k],k)}
  const NB=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],folge=[],nach=new Int32Array(n).fill(-1);
  while(halde.length){const [v,k]=raus();folge.push(k);const i=k%nx,j=(k-i)/nx;for(const [a,b] of NB){const x=i+a,y=j+b;if(x<0||y<0||x>=nx||y>=ny)continue;const m=y*nx+x;if(zu[m])continue;zu[m]=1;f[m]=Math.max(v,h[m]);nach[m]=k;rein(f[m],m)}}
  const menge=new Float64Array(n).fill(sw*sw);for(let q=folge.length-1;q>=0;q--){const k=folge[q];if(nach[k]>=0)menge[nach[k]]+=menge[k]}
  const zelle=(x,y)=>Math.max(0,Math.min(nx-1,Math.round((x-r.x0)/sw)))+nx*Math.max(0,Math.min(ny-1,Math.round((y-r.y0)/sw)));
  return {tiefe:(x,y)=>f[zelle(x,y)]-h[zelle(x,y)],zulauf:(x,y)=>menge[zelle(x,y)],gefuellt:f,menge};
}
const raster=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),out=[];for(let x=Math.min(...xs);x<=Math.max(...xs);x+=1.5)for(let y=Math.min(...ys);y<=Math.max(...ys);y+=1.5)if(K.innen([x,y],p))out.push([x,y]);return out.length?out:[K.mitte(p)]};
/* Die Nachbarschaft in Zahlen, für den Vergleich und für § 34: Häuser im Umkreis mit Traufe und First über ihrem Gelände. */
function nachbarschaft(gebaeude,mitte,boden,umkreis=70){
  const l=(gebaeude||[]).map(g=>{const p=g.p||[],c=p.length>2?K.mitte(p):null;if(!c)return null;const w=Math.hypot(c[0]-mitte[0],c[1]-mitte[1]),b=boden(c[0],c[1]);return {w,p,lang:K.alsRechteck(p).l,flaeche:K.flaeche(p),traufe:g.traufe-b,first:g.first-b,kurz:g.kurz}}).filter(x=>x&&x.w>3&&x.w<umkreis&&x.flaeche>45&&x.first>3.5);
  const q=(f,t)=>{const x=l.map(f).sort((a,b)=>a-b);return x.length?x[Math.min(x.length-1,Math.floor(t*(x.length-1)+.5))]:null};
  return {n:l.length,first:{mitte:q(x=>x.first,.5),hoch:q(x=>x.first,.9),max:q(x=>x.first,1)},traufe:{mitte:q(x=>x.traufe,.5),hoch:q(x=>x.traufe,.9)},grund:{mitte:q(x=>x.flaeche,.5),hoch:q(x=>x.flaeche,.9)},lang:q(x=>x.lang,.85),haeuser:l};
}

// Welche Schutzgebiete hier gelten und was das heißt; treffer: [Art, Name]. null, wenn keines.
function schutzSatz(treffer){
  const l=einmal(treffer.map(t=>t.filter(Boolean).join(' ')));if(!l.length)return null;const streng=treffer.some(t=>/Natursch|FFH|Vogel|Biotop|Landschaftss|Landschaftsb|Nationalp|Naturmonument/.test(t[0])),wsg=treffer.some(t=>/wasser|quelle/i.test(t[0]));
  return {stand:streng||wsg?'achtung':'info',satz:(l.length===1?'Hier gilt: ':'Hier gelten: ')+l.slice(0,4).join(', ')+'.'+(streng?' Vor dem Bauantrag mit der unteren Naturschutzbehörde sprechen.':'')+(wsg?' Im Wasserschutzgebiet: Verordnung lesen, vor allem für Gründung, Erdwärme und Versickerung.':''),werte:l.slice(0,8).map(x=>[x,'betroffen'])};
}

// ---------- Alles zusammen ----------
/* o: {land, umriss (Grundstück in UTM), mitte (UTM), gelaende (Raster in UTM), boden(x,y), gebaeude (mit Umriss), haeuser (eigene, im Plan), amt (fragt office-amtsdaten)}
   melde(punkt) nach jedem fertigen Punkt. Gibt die Liste in fester Reihenfolge. */
/* o.nurHier: nur die eigene Rechnung aus Gelände und Nachbarhäusern, ohne die Dienste noch einmal zu fragen. */
async function pruefe(o,melde=()=>{}){
  const p=o.umriss,pr=probe(p),BW=o.land==='BW',BY=o.land==='BY',out=new Map(),setze=x=>{out.set(x.key,x);melde(x)},frage=async(key,titel,quelle,f)=>{try{setze({key,titel,quelle,...await f()})}catch(e){console.warn('Umgebung',key,e?.message||e);setze({key,titel,quelle,stand:'fehlt',satz:'Der Dienst hat gerade nicht geantwortet.'})}};
  const fern=[];if(o.nurHier){eigene();return REIHE.map(k=>out.get(k)).filter(Boolean)}
  // Was in diesem Land kein offener Dienst beantwortet, steht da und zählt nicht als ruhig. nie: Noch einmal fragen hilft nicht.
  if(!BY)setze({key:'denkmal',titel:'Denkmal',quelle:'',stand:'fehlt',nie:true,satz:'Eine offene Denkmalkarte ist für dieses Land nicht angebunden. Auskunft gibt die Gemeinde oder die untere Denkmalschutzbehörde.'});
  // Vierzehn Länder: der Bund sammelt, was sie melden. Fällt einer der beiden Dienste aus, steht dabei, was nicht gefragt werden konnte.
  if(!BW&&!BY){
    const still=q=>q.catch(e=>{console.warn('Umgebung, Bund',e?.message||e);return null}),wasser=still(bund('wasser',pr,o.amt).then(t=>liesGebiete(t,WASSER)));
    fern.push(frage('hochwasser','Hochwasser','Hochwassergefahrenflächen und Überschwemmungsgebiete, WasserBLIcK/BfG und zuständige Behörden der Länder',async()=>{
      const [g,w]=await Promise.all([still(bund('gefahr',pr,o.amt).then(liesGefahr)),wasser]),fest=!!w?.some(x=>x[0]==='Überschwemmungsgebiet');if(!g&&!fest)throw Error('keine Antwort');
      const hundert=!!g&&(g.stufen.has('medium')||g.stufen.has('high')),extrem=!!g&&g.stufen.has('extrem'),ja=(x,da=true)=>da?x?'ja':'nein':'nicht abgefragt',werte=[['Überschwemmungsgebiet',ja(fest,!!w)],['Hundertjährliches Hochwasser',ja(hundert,!!g)],['Extremhochwasser',ja(extrem||hundert,!!g)]],flut=g?.meer?' Es ist eine Sturmflut, kein Fluss.':'';
      return fest?{stand:'achtung',satz:'Das Grundstück liegt in einem Überschwemmungsgebiet. Bauen geht dort nur mit Ausnahme nach § 78 WHG; das EG über den Wasserstand legen.'+flut,werte}
        :hundert?{stand:'achtung',satz:'Das Grundstück liegt in der Fläche eines hundertjährlichen Hochwassers.'+flut+' Mit der Wasserbehörde klären, ob dort ein Überschwemmungsgebiet gilt; das EG über den Wasserstand legen.',werte}
        :extrem?{stand:'info',satz:'Nur ein Extremhochwasser erreicht das Grundstück.'+flut+' Keller, Technik und Öltanks danach planen.',werte}
        :{stand:'ruhig',satz:'Laut der Karte des Bundes liegt das Grundstück außerhalb der Hochwasserflächen. Kleine Bäche fehlen dort; verbindlich ist die Karte des Landes.',werte}}));
    fern.push(frage('schutz','Schutzgebiete','Schutzgebiete, Bundesamt für Naturschutz; Wasserschutzgebiete, WasserBLIcK/BfG und zuständige Behörden der Länder',async()=>{
      const [n,w]=await Promise.all([still(bund('natur',pr,o.amt).then(t=>liesGebiete(t,NATUR))),wasser]);if(!n&&!w)throw Error('keine Antwort');
      const fehlt=!n?'Natur- und Landschaftsschutzgebiete ließen sich gerade nicht abfragen.':!w?'Wasserschutzgebiete ließen sich gerade nicht abfragen.':'',x=schutzSatz([...(n||[]),...(w||[]).filter(q=>q[0]!=='Überschwemmungsgebiet')]);
      return x?{...x,satz:x.satz+(fehlt?' '+fehlt:'')}:fehlt?{stand:'fehlt',satz:fehlt}:{stand:'ruhig',satz:'Kein Natur-, Landschafts- oder Wasserschutzgebiet auf dem Grundstück. Geschützte Biotope nennt die Übersicht des Bundes nicht.'}}));
  }
  if(BW||BY)fern.push(frage('hochwasser','Hochwasser',BW?'Hochwassergefahrenkarten Baden-Württemberg, LUBW':'Hochwassergefahrenflächen und Überschwemmungsgebiete, LfU Bayern',async()=>{
    let hq100,extrem,fest;if(BW){const [a,b,c]=await Promise.all([lubw('wms/UIS_0100000026600003',0,p,'OBJECTID'),lubw('wms/UIS_0100000026600004',0,p,'OBJECTID'),lubw('wms/UIS_0100000003900001',0,p,'OBJECTID').catch(()=>[])]);hq100=a.length;extrem=b.length;fest=c.length}
    else{const je=await Promise.all(['hwgf_hq100','hwgf_hqextrem','festsetzung,sicherung'].map(l=>wms(LFU+'wasser/ueberschwemmungsgebiete',l,pr).then(t=>t.some(x=>esriText(x).length))));[hq100,extrem,fest]=je}
    const karte=BW?{dienst:'lubw',name:'wms/UIS_0100000026600003'}:{url:LFU+'wasser/ueberschwemmungsgebiete',layer:'hwgf_hq100'};
    return hq100||fest?{stand:'achtung',karte,satz:'Das Grundstück liegt '+(fest?'in einem Überschwemmungsgebiet':'in der Fläche eines hundertjährlichen Hochwassers')+'. Bauen geht dort nur mit Ausnahme nach § 78 WHG; das EG über den Wasserstand legen.',werte:[['Hundertjährliches Hochwasser','ja'],['Überschwemmungsgebiet',fest?'ja':'nein']]}:extrem?{stand:'info',karte:{...karte,...(BW?{name:'wms/UIS_0100000026600004'}:{layer:'hwgf_hqextrem'})},satz:'Nur ein Extremhochwasser erreicht das Grundstück. Keller, Technik und Öltanks danach planen.',werte:[['Hundertjährliches Hochwasser','nein'],['Extremhochwasser','ja']]}:{stand:'ruhig',satz:'Das Grundstück liegt außerhalb der Hochwasserflächen, auch beim Extremhochwasser.',werte:[['Hundertjährliches Hochwasser','nein'],['Extremhochwasser','nein']]}}));
  if(BW||BY)fern.push(frage('schutz','Schutzgebiete',BW?'Schutzgebiete, LUBW':'Schutzgebiete, LfU Bayern',async()=>{
    const treffer=[];if(BW){const N=['Naturschutzgebiet','Biosphärenreservat','FFH-Gebiet','Vogelschutzgebiet','Naturpark','Landschaftsschutzgebiet'];await Promise.all([...N.map((n,i)=>lubw('wms/GDI_Schutzgebiete_Natur',i,p).then(l=>{for(const x of l)treffer.push([n,wort(x,'OBJEKT','NAME')])})),lubw('wms/GDI_Schutzgebiete_Wasser',0,p).then(l=>{for(const x of l)treffer.push(['Wasserschutzgebiet',wort(x,'KURZNAME','WSG_NAME','NAME')])}),lubw('wms/UIS_0100000030200001',0,p).then(l=>{for(const x of l)treffer.push(['Geschütztes Biotop',wort(x,'BIOTOP','BIOTOPNAME')])})])}
    else await Promise.all([['natur/schutzgebiete',[['naturschutzgebiet','Naturschutzgebiet'],['landschaftsschutzgebiet','Landschaftsschutzgebiet'],['fauna_flora_habitat_gebiet','FFH-Gebiet'],['vogelschutzgebiet','Vogelschutzgebiet'],['naturpark','Naturpark'],['landschaftsbestandteil_flaechig','Geschützter Landschaftsbestandteil']]],['wasser/wsg',[['twsg','Trinkwasserschutzgebiet'],['hqsg','Heilquellenschutzgebiet']]]].flatMap(([d,l])=>l.map(([la,n])=>wms(LFU+d,la,pr.slice(0,3)).then(t=>{for(const x of t.flatMap(esriText))treffer.push([n,wort(x,'NAME','NAME_','BEZEICHNUNG','GEBIETSNAME')])}))));
    return schutzSatz(treffer)||{stand:'ruhig',satz:'Kein Natur-, Landschafts- oder Wasserschutzgebiet auf dem Grundstück.'}}));
  if(BY)fern.push(frage('denkmal','Denkmal','Bayerischer Denkmal-Atlas, BLfD',async()=>{
    const t=(await wms('https://geoservices.bayern.de/od/wms/gdi/v1/denkmal','einzeldenkmalO,bauensembleO,bodendenkmalO,landschaftsdenkmalO',pr)).join('\n'),art=[['einzeldenkmal','Baudenkmal'],['bauensemble','Ensemble'],['bodendenkmal','Bodendenkmal'],['landschaftsdenkmal','landschaftsprägendes Denkmal']].filter(([k])=>new RegExp("Layer '"+k+"O?'[\\s\\S]{0,40}Feature",'i').test(t)).map(x=>x[1]);
    return art.length?{stand:'achtung',karte:{url:'https://geoservices.bayern.de/od/wms/gdi/v1/denkmal',layer:'einzeldenkmalO,bauensembleO,bodendenkmalO'},satz:(art.length===1?art[0]:art.join(' und '))+' auf oder am Grundstück: denkmalrechtliche Erlaubnis nötig'+(art.includes('Bodendenkmal')?', beim Bodendenkmal vor jedem Erdeingriff':'')+'.',werte:art.map(x=>[x,'betroffen'])}:{stand:'ruhig',satz:'Kein Bau- oder Bodendenkmal auf dem Grundstück eingetragen.'}}));
  fern.push(frage('boden','Baugrund',BY?'Digitale Ingenieurgeologische Karte 1:25.000, LfU Bayern':BW?'Geologische Karte und Baugrundgefahren 1:50.000, LGRB Baden-Württemberg':'Bodenübersichtskarte 1:200.000, © BGR',async()=>{
    if(BW){const [geo,gefahr]=await Promise.all([lgrb('lgrb_geola_geo',['geola_geo_gfl'],pr[0]),lgrb('lgrb_geola_ing',Object.keys(GEFAHR),pr[0])]).catch(()=>[[],[]]),x=baugrundBW(geo,gefahr);if(x)return x}
    if(BY){const x=(await wms(LFU+'geologie/digk25','baugrund_digk25',[pr[0]])).flatMap(esriText)[0];if(x){const typ=wort(x,'BAUGRUNDTYP','BAUGRUND','BGT_TEXT','EINHEIT','TEXT'),trag=wort(x,'TRAGFAEHIGKEIT','MITTLERE_TRAGFAEHIGKEIT','TRAGF'),hin=wort(x,'HINWEIS','HINWEISE','ALLGEMEINER_BAUGRUNDHINWEIS','BAUGRUNDHINWEIS'),alle=Object.entries(x).filter(([k,v])=>k!=='layer'&&v&&v!=='Null'&&v.length>12&&!/shape|objectid/i.test(k)).map(([,v])=>v);const text=einmal([typ,trag&&'Tragfähigkeit '+trag,hin,...alle]).join('. ');return {stand:/setzung|aufweich|wasserempfindlich|gering|organisch|torf|rutsch|quell/i.test(text)?'achtung':'info',satz:(text.slice(0,260)||'Baugrund laut Karte ohne Beschreibung.')+(/\.$/.test(text.slice(0,260))?'':'.')+' Ein Baugrundgutachten ersetzt die Karte nicht.'}}}
    const mitte=O.geo(...pr[0]),blatt=buek(mitte[0],mitte[1]);if(blatt===null)throw Error('kein Blatt');const x=(await wms('https://services.bgr.de/wms/boden/buek200/',String(blatt),[pr[0]])).flatMap(esriText)[0],t=s(wort(x,'Legende','Legendentext')).replace(/\*/g,'').split(';')[0].trim();if(!t)throw Error('ohne Legende');
    return {stand:/moor|gley|aue|torf/i.test(t)?'achtung':'info',quelle:'Bodenübersichtskarte 1:200.000, © BGR',satz:'Laut Bodenkarte: '+t.slice(0,220)+'.'+(/moor|gley|aue|torf/i.test(t)?' Mit Grundwasser und weichem Boden rechnen, Baugrundgutachten früh beauftragen.':' Ein Baugrundgutachten ersetzt die Karte nicht.')}}));
  fern.push(frage('laerm','Lärm',(BY?'Lärmkartierung 2022, LfU Bayern; ':BW?'Lärmkartierung, LUBW; ':'')+'Schienenlärm, Eisenbahn-Bundesamt',async()=>{
    const zahl=t=>{const m=(s(t).match(/(\d{2})(?:[.,]\d+)?\s*(?:-|–|bis|dB|;)/g)||[]).map(x=>Number.parseInt(x,10)).filter(n=>n>=40&&n<=90);return m.length?Math.max(...m):0};
    const [str,bahn]=await Promise.all([BY?wms(LFU+'laerm/hauptverkehrsstrassen','mroadbylden2022',pr).then(l=>Math.max(...l.map(t=>zahl(t.replace(/NoData/gi,''))))):BW?lubw('GDI/INSPIRE_Gesundheit_Laerm',2,p).then(l=>l.length?Math.max(55,...l.map(x=>zahl(Object.values(x).join(';')+';'))):0).catch(()=>0):0,wms('https://geoinformation.eisenbahn-bundesamt.de/wms/isophonen','isophonen_ek_lden',pr).then(l=>Math.max(...l.map(zahl))).catch(()=>null)]);
    const m=Math.max(str||0,bahn||0),werte=[['Hauptverkehrsstraßen',str?'ab '+str+' dB(A)':'nicht betroffen'],['Schiene',bahn===null?'nicht abgefragt':bahn?'ab '+bahn+' dB(A)':'nicht betroffen']];
    return m>=65?{stand:'achtung',satz:'Laut: '+m+' dB(A) über den Tag gemittelt. Schlafräume zur ruhigen Seite, Schallschutznachweis mit hohem Außenlärmpegel.',werte}:m>=55?{stand:'info',satz:'Hörbar: etwa '+m+' dB(A) über den Tag gemittelt. Schlafräume möglichst zur ruhigen Seite legen.',werte}:{stand:'ruhig',satz:'Keine kartierte Hauptstraße oder Bahnstrecke in Hörweite. Gemeindestraßen sind nicht kartiert.',werte}}));
  // Eigene Rechnung: sofort da.
  eigene();
  await Promise.all(fern);return REIHE.map(k=>out.get(k)).filter(Boolean);
  function eigene(){
  if(o.gelaende){
    const w=wasser(o.gelaende),r=raster(p),hs=(o.haeuser||[]).map(h=>K.grundrisse(h).flatMap(raster).map(q=>[q[0]+(o.versatz?.[0]||0),q[1]+(o.versatz?.[1]||0)])),wo=hs.length?hs.flat():r,tief=Math.max(...wo.map(q=>w.tiefe(...q))),zu=Math.max(...wo.map(q=>w.zulauf(...q))),tg=Math.max(...r.map(q=>w.tiefe(...q)));
    const hoch=r.map(q=>o.boden(...q)),dh=Math.max(...hoch)-Math.min(...hoch),weite=Math.sqrt(K.flaeche(p))||1,steil=dh/weite*100;
    setze({key:'starkregen',titel:'Starkregen',quelle:'eigene Rechnung aus dem Geländemodell DGM5, ohne Kanal und Bordsteine',stand:tief>.25||zu>2500?'achtung':tg>.25||zu>900?'info':'ruhig',satz:tief>.25?'In der Senke '+(hs.length?'am Haus':'auf dem Grundstück')+' kann Wasser bis etwa '+de(Math.round(tief*20)*5)+' cm stehen. EG und Lichtschächte darüber legen, Rückstau sichern.':zu>2500?'Bei Starkregen fließt Wasser von etwa '+de(Math.round(zu/100)*100)+' m² Hang '+(hs.length?'auf das Haus':'über das Grundstück')+' zu. Eine Mulde oder Rinne oberhalb einplanen.':tg>.25?'Auf dem Grundstück gibt es eine Senke, '+(hs.length?'das Haus steht nicht darin':'für das Haus eine höhere Stelle wählen')+'.':'Kein auffälliger Zulauf, keine Senke '+(hs.length?'am Haus':'auf dem Grundstück')+'.',werte:[['Senke '+(hs.length?'am Haus':'auf dem Grundstück'),tief>.05?'bis '+de(tief*100)+' cm':'keine'],['Einzugsfläche oberhalb',de(Math.round(zu/50)*50)+' m²']]});
    setze({key:'hang',titel:'Gelände',quelle:'Geländemodell DGM5, basemap.de',stand:steil>15?'achtung':steil>6?'info':'ruhig',satz:steil>15?'Steiles Grundstück: '+de(dh,1)+' m Höhenunterschied. Geschoss in den Hang, Aushub und Stützwände früh rechnen.':steil>6?'Das Grundstück fällt um '+de(dh,1)+' m. Ein Gartengeschoss zum Tal kann zusätzliche Fläche bringen.':'Fast eben: '+de(dh,1)+' m Höhenunterschied.',werte:[['Höchster Punkt',de(Math.max(...hoch),1)+' m ü. NN'],['Tiefster Punkt',de(Math.min(...hoch),1)+' m ü. NN'],['Mittleres Gefälle',de(steil,0)+' %']]});
  }
  if(o.gebaeude?.length&&o.boden){const n=nachbarschaft(o.gebaeude,o.mitte,o.boden),h=(o.haeuser||[]).map(x=>K.first(x)-o.boden(x.x+(o.versatz?.[0]||0),x.y+(o.versatz?.[1]||0))),m=h.length?Math.max(...h):null;if(n.n>2)setze({key:'nachbarn',titel:'Nachbarschaft',quelle:'Amtliches 3D-Gebäudemodell LoD2',stand:m!==null&&m>n.first.max+.5?'achtung':'ruhig',satz:n.n+' Häuser im Umkreis von 70 m, im Mittel '+de(n.first.mitte,1)+' m hoch, neun von zehn unter '+de(n.first.hoch,1)+' m.'+(m!==null?m>n.first.max+.5?' Der Entwurf wäre mit '+de(m,1)+' m das höchste Haus.':' Der Entwurf ist '+de(m,1)+' m hoch.':''),werte:[['First im Mittel',de(n.first.mitte,1)+' m'],['Traufe im Mittel',de(n.traufe.mitte,1)+' m'],['Grundfläche im Mittel',de(n.grund.mitte)+' m²']],zahlen:n})}
  }
}
const REIHE=['hochwasser','starkregen','hang','boden','laerm','schutz','denkmal','nachbarn'];
// Das Blatt der Bodenübersichtskarte, in dem ein Punkt liegt: Blattschnitt der TÜK200, 1°20' breit und 48' hoch; Nummern wie im Dienst.
const BLAETTER=[['8742',0,12.6667,47.2],['8734',1,11.3333,47.2],['8726',2,10,47.2],['8718',3,8.6667,47.2],['8710',4,7.3333,47.2],['7942',5,12.6667,48],['7934',6,11.3333,48],['7926',7,10,48],['7918',8,8.6667,48],['7910',9,7.3333,48],['7142',10,12.6667,48.8],['7134',11,11.3333,48.8],['7126',12,10,48.8],['7118',13,8.6667,48.8],['7110',14,7.3333,48.8],['7102',15,6,48.8],['6334',16,11.3333,49.6],['6326',17,10,49.6],['6318',18,8.6667,49.6],['6310',19,7.3333,49.6],['6302',20,6,49.6],['5550',21,14,50.4],['5542',22,12.6667,50.4],['5534',23,11.3333,50.4],['5526',24,10,50.4],['5518',25,8.6667,50.4],['5510',26,7.3333,50.4],['5502',27,6,50.4],['4750',28,14,51.2]];
const buek=(lat,lon)=>{const b=BLAETTER.find(x=>lon>=x[2]&&lon<x[2]+1.3334&&lat>=x[3]&&lat<x[3]+.8);return b?b[1]:null};
// Karte eines Punktes als Bild über dem Modell.
const kartenBild=(k,box,px)=>k.dienst==='lubw'?LUBW+k.name+'/MapServer/export?bbox='+box.map(v=>v.toFixed(1)).join(',')+'&bboxSR=25832&imageSR=25832&size='+px+','+px+'&format=png32&transparent=true&f=image':k.url+(k.url.includes('?')?'&':'?')+'service=WMS&version=1.1.1&request=GetMap&layers='+k.layer+'&styles=&srs=EPSG:25832&bbox='+box.map(v=>v.toFixed(1)).join(',')+'&width='+px+'&height='+px+'&format=image/png&transparent=true';

const api={pruefe,BUND,bundAnfrage,liesGefahr,liesGebiete,wasser,nachbarschaft,esriText,gmlFelder,baugrundBW,buek,kartenBild,REIHE,probe,lubw,wms};
root.TBA_MB_UMGEBUNG=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
