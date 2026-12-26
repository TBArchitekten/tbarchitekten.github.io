/* TBA Office · Modell: eine IFC-Datei lesen (26.12.2026, Claude). Liest die STEP-Datei (IFC2x3, IFC4, IFC4x3) selbst, ohne Bibliothek und ohne Netz: Geschosse,
   Räume, Bauteile mit Kennung, Klassifizierung, Eigenschaften, Aufbau, Mengen und Beziehungen (welches Fenster in welcher Wand, welcher Raum in welcher
   Wohnung). Die Gestalt (Körper, Maße, Bild) liest modell-gestalt.js mit web-ifc; hier steht nur, was in der Datei geschrieben ist.
   Rein, ohne DOM (Browser: window.TBA_IFC, auch im Worker; Node: module.exports).

   lies(bytes) → Datei: {kopf, art(typ), zeile(id), …}   modell(datei) → das Haus als Objekt, siehe unten */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_IFC=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Was nur Gestalt und Darstellung ist, zählt den größten Teil der Zeilen und bleibt ungelesen.
const GESTALT=new Set(('CARTESIANPOINT CARTESIANPOINTLIST2D CARTESIANPOINTLIST3D DIRECTION VECTOR LINE POLYLINE POLYLOOP FACE FACEOUTERBOUND FACEBOUND FACESURFACE CLOSEDSHELL OPENSHELL CONNECTEDFACESET FACETEDBREP FACETEDBREPWITHVOIDS FACEBASEDSURFACEMODEL SHELLBASEDSURFACEMODEL '+
  'ORIENTEDEDGE EDGE EDGECURVE EDGELOOP VERTEXPOINT ADVANCEDFACE ADVANCEDBREP PLANE CYLINDRICALSURFACE SURFACEOFREVOLUTION SURFACEOFLINEAREXTRUSION BSPLINECURVEWITHKNOTS BSPLINESURFACEWITHKNOTS RATIONALBSPLINECURVEWITHKNOTS RATIONALBSPLINESURFACEWITHKNOTS INDEXEDPOLYGONALFACE INDEXEDPOLYGONALFACEWITHVOIDS '+
  'POLYGONALFACESET TRIANGULATEDFACESET INDEXEDPOLYCURVE STYLEDITEM STYLEDREPRESENTATION PRESENTATIONSTYLEASSIGNMENT PRESENTATIONLAYERASSIGNMENT PRESENTATIONLAYERWITHSTYLE SURFACESTYLE SURFACESTYLERENDERING SURFACESTYLESHADING CURVESTYLE CURVESTYLEFONT CURVESTYLEFONTPATTERN FILLAREASTYLE FILLAREASTYLEHATCHING COLOURRGB '+
  'TEXTSTYLE TEXTSTYLEFONTMODEL TEXTSTYLEFORDEFINEDFONT TEXTSTYLETEXTMODEL TEXTLITERAL TEXTLITERALWITHEXTENT ANNOTATION ANNOTATIONFILLAREA DRAUGHTINGPREDEFINEDCOLOUR DRAUGHTINGPREDEFINEDCURVEFONT GEOMETRICSET GEOMETRICCURVESET COMPOSITECURVE COMPOSITECURVESEGMENT TRIMMEDCURVE CIRCLE ELLIPSE BOUNDINGBOX PLANAREXTENT PLANARBOX '+
  'CURVEBOUNDEDPLANE CONNECTIONSURFACEGEOMETRY MAPPEDITEM REPRESENTATIONMAP CARTESIANTRANSFORMATIONOPERATOR3D CARTESIANTRANSFORMATIONOPERATOR3DNONUNIFORM AXIS2PLACEMENT2D AXIS2PLACEMENT3D AXIS1PLACEMENT LOCALPLACEMENT EXTRUDEDAREASOLID EXTRUDEDAREASOLIDTAPERED REVOLVEDAREASOLID SWEPTDISKSOLID BOOLEANRESULT BOOLEANCLIPPINGRESULT HALFSPACESOLID '+
  'POLYGONALBOUNDEDHALFSPACE BLOCK RECTANGLEPROFILEDEF RECTANGLEHOLLOWPROFILEDEF ROUNDEDRECTANGLEPROFILEDEF CIRCLEPROFILEDEF CIRCLEHOLLOWPROFILEDEF ARBITRARYCLOSEDPROFILEDEF ARBITRARYPROFILEDEFWITHVOIDS ARBITRARYOPENPROFILEDEF ISHAPEPROFILEDEF LSHAPEPROFILEDEF USHAPEPROFILEDEF TSHAPEPROFILEDEF CSHAPEPROFILEDEF ZSHAPEPROFILEDEF DERIVEDPROFILEDEF COMPOSITEPROFILEDEF '+
  'SHAPEREPRESENTATION PRODUCTDEFINITIONSHAPE SHAPEASPECT TOPOLOGYREPRESENTATION RELCONNECTSPATHELEMENTS RELCONNECTSELEMENTS RELCONNECTSPORTS RELCONNECTSPORTTOELEMENT DISTRIBUTIONPORT INDEXEDCOLOURMAP COLOURRGBLIST BLOBTEXTURE IMAGETEXTURE TEXTUREVERTEXLIST INDEXEDTRIANGLETEXTUREMAP').split(' ').map(x=>'IFC'+x));
const TEXT8=typeof TextDecoder!=='undefined'?new TextDecoder('utf-8',{fatal:true}):null,TEXT1=typeof TextDecoder!=='undefined'?new TextDecoder('windows-1252'):null;
const alsText=b=>{try{return TEXT8.decode(b)}catch{return TEXT1.decode(b)}};
// «K\X2\00FC\X0\che» → «Küche»; auch \X\FC, \S\| und die verdoppelten Zeichen '' und \\
function klar(t){
  if(t.includes("''"))t=t.replace(/''/g,"'");if(!t.includes('\\'))return t;
  return t.replace(/\\X2\\((?:[0-9A-F]{4})+)\\X0\\/gi,(m,h)=>h.match(/.{4}/g).map(x=>String.fromCharCode(parseInt(x,16))).join('')).replace(/\\X4\\((?:[0-9A-F]{8})+)\\X0\\/gi,(m,h)=>h.match(/.{8}/g).map(x=>String.fromCodePoint(parseInt(x,16))).join(''))
    .replace(/\\X\\([0-9A-F]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/\\P[A-I]?\\/g,'').replace(/\\\\/g,'\\');
}
/* Die Angaben einer Zeile: Text, Zahl, true/false, null ($), undefined (*), '.WORT' für eine Auswahl, {r: Nummer} für einen Verweis, Listen.
   Ein Wert mit Art, IFCLABEL('x'), ist der Wert selbst. */
function angaben(t){
  let i=0;const n=t.length,leer=()=>{while(i<n&&t.charCodeAt(i)<=32)i++};
  function wert(){
    leer();const c=t[i];
    if(c==="'"){let j=i+1;for(;;){j=t.indexOf("'",j);if(j<0){j=n;break}if(t[j+1]==="'"){j+=2;continue}break}const x=klar(t.slice(i+1,j));i=j+1;return x}
    if(c==='#'){let j=i+1;while(j<n&&t.charCodeAt(j)>=48&&t.charCodeAt(j)<=57)j++;const x={r:Number(t.slice(i+1,j))};i=j;return x}
    if(c==='('){i++;const l=[];for(;;){leer();if(i>=n||t[i]===')'){i++;return l}if(t[i]===','){i++;continue}l.push(wert())}}
    if(c==='$'){i++;return null}if(c==='*'){i++;return undefined}
    if(c==='.'&&/[A-Z_]/.test(t[i+1]||'')){const j=t.indexOf('.',i+1),w=t.slice(i+1,j);i=j+1;return w==='T'?true:w==='F'?false:w==='U'?null:'.'+w}
    if(c==='"'){const j=t.indexOf('"',i+1);i=j+1;return ''}
    let j=i;while(j<n&&!',()'.includes(t[j]))j++;const w=t.slice(i,j).trim();
    if(t[j]==='('&&/^[A-Z]/i.test(w)){i=j;const l=wert();return l.length===1?l[0]:l}
    i=Math.max(j,i+1);const z=Number(w);return w&&Number.isFinite(z)?z:w;
  }
  const l=[];for(;;){leer();if(i>=n)return l;if(t[i]===','){i++;continue}l.push(wert())}
}
/* Die Datei einmal durchgehen: Zu jeder Zeile Art und Lage merken, gelesen wird sie erst, wenn jemand fragt. fortschritt(0…1) */
function lies(bytes,{fortschritt=null}={}){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),n=b.length;let i=0;
  const kopfEnde=(()=>{const suche=[69,78,68,83,69,67,59];for(let k=0;k<Math.min(n,4e5);k++){let j=0;while(j<7&&b[k+j]===suche[j])j++;if(j===7)return k}return -1})();
  const vorn=alsText(b.subarray(0,kopfEnde<0?Math.min(n,2000):kopfEnde));if(!/ISO-10303-21/.test(vorn)||kopfEnde<0)throw new Error('kein_ifc');
  const wo=new Map(),arten=new Map(),namen=[],nummer=new Map(),von=[],bis=[],art=[];let gemeldet=0;i=kopfEnde+7;
  // Arten werden an ihren Buchstaben wiedererkannt, ohne jedes Mal einen Text daraus zu machen.
  const wort=(a,e)=>{let h=0;for(let k=a;k<e;k++)h=(h*31+b[k])|0;const l=nummer.get(h);if(l)for(const x of l){const w=namen[x.nr];if(w.length===e-a){let k=0;while(k<w.length&&b[a+k]===x.roh[k])k++;if(k===w.length)return x}}
    const roh=b.slice(a,e),name=TEXT1.decode(roh).toUpperCase(),x={nr:namen.length,roh,weg:GESTALT.has(name)};namen.push(name);if(l)l.push(x);else nummer.set(h,[x]);return x};
  while(i<n){
    const c=b[i];
    if(c!==35){if(c===69&&b[i+1]===78&&b[i+2]===68)break;if(c===47&&b[i+1]===42){i+=2;while(i<n&&!(b[i]===42&&b[i+1]===47))i++;i+=2;continue}i++;continue}
    let id=0;i++;while(b[i]>=48&&b[i]<=57){id=id*10+b[i]-48;i++}while(b[i]<=32)i++;if(b[i]!==61){while(i<n&&b[i]!==59)i++;i++;continue}i++;while(b[i]<=32)i++;
    const a=i;while(i<n&&b[i]!==40&&b[i]!==32)i++;const w=wort(a,i);while(b[i]!==40&&i<n)i++;const s=i+1;i=s;
    // bis zum Strichpunkt; in einem Text zählt er nicht
    for(;i<n;i++){const d=b[i];if(d===59)break;if(d===39){i++;for(;i<n;i++)if(b[i]===39){if(b[i+1]===39)i++;else break}}}
    if(!w.weg){let e=i;while(e>s&&b[e]!==41)e--;const k=art.length;art.push(w.nr);von.push(s);bis.push(e);wo.set(id,k);const l=arten.get(w.nr);if(l)l.push(id);else arten.set(w.nr,[id])}
    i++;if(fortschritt&&i-gemeldet>4e6){gemeldet=i;fortschritt(i/n)}
  }
  if(!wo.size)throw new Error('leeres_ifc');
  const nach=new Map(namen.map((x,k)=>[x,k])),gelesen=new Map();
  const zeile=id=>{const k=wo.get(id);if(k===undefined)return null;let z=gelesen.get(id);if(!z){z={id,t:namen[art[k]],a:angaben(alsText(b.subarray(von[k],bis[k])))};gelesen.set(id,z)}return z};
  const kopfText=k=>{const m=new RegExp(k+'\\s*\\(([\\s\\S]*?)\\)\\s*;').exec(vorn);return m?angaben(m[1]):[]},name=kopfText('FILE_NAME'),schema=kopfText('FILE_SCHEMA').flat()[0]||'';
  return {kopf:{name:String(name[0]||'').split(/[\\/]/).pop(),erstellt:String(name[1]||''),system:String(name[5]||''),schema:String(schema)},anzahl:wo.size,zeile,art:t=>arten.get(nach.get(t))||[],arten:()=>[...arten].map(([k,l])=>[namen[k],l.length]),
    // Vergisst gelesene Zeilen, wenn das Modell steht; bei Bedarf werden sie wieder gelesen.
    vergiss:()=>gelesen.clear()};
}

// ---------- Das Haus ----------
const s=v=>v===null||v===undefined?'':String(v),ref=x=>x&&typeof x==='object'&&!Array.isArray(x)?x.r:null,refs=x=>(Array.isArray(x)?x:[x]).map(ref).filter(y=>y!==null),wahl=x=>typeof x==='string'&&x[0]==='.'?x.slice(1):'';
const ARTEN=Object.freeze({IFCWALL:'Wand',IFCWALLSTANDARDCASE:'Wand',IFCWALLELEMENTEDCASE:'Wand',IFCSLAB:'Decke',IFCSLABSTANDARDCASE:'Decke',IFCSLABELEMENTEDCASE:'Decke',IFCROOF:'Dach',IFCCOVERING:'Bekleidung',IFCBEAM:'Träger',IFCBEAMSTANDARDCASE:'Träger',IFCCOLUMN:'Stütze',IFCCOLUMNSTANDARDCASE:'Stütze',IFCFOOTING:'Fundament',IFCPILE:'Pfahl',
  IFCDOOR:'Tür',IFCDOORSTANDARDCASE:'Tür',IFCWINDOW:'Fenster',IFCWINDOWSTANDARDCASE:'Fenster',IFCSTAIR:'Treppe',IFCSTAIRFLIGHT:'Treppenlauf',IFCRAMP:'Rampe',IFCRAMPFLIGHT:'Rampe',IFCRAILING:'Geländer',IFCCURTAINWALL:'Fassade',IFCPLATE:'Platte',IFCPLATESTANDARDCASE:'Platte',IFCMEMBER:'Stab',IFCMEMBERSTANDARDCASE:'Stab',IFCCHIMNEY:'Kamin',IFCSHADINGDEVICE:'Sonnenschutz',
  IFCBUILDINGELEMENTPROXY:'Sonstiges',IFCBUILDINGELEMENTPART:'Schicht',IFCTRANSPORTELEMENT:'Aufzug',IFCFURNISHINGELEMENT:'Möbel',IFCFURNITURE:'Möbel',IFCSYSTEMFURNITUREELEMENT:'Möbel',IFCSANITARYTERMINAL:'Sanitärobjekt',IFCLIGHTFIXTURE:'Leuchte',IFCFLOWTERMINAL:'Technik',IFCFLOWSEGMENT:'Technik',IFCFLOWFITTING:'Technik',IFCPIPESEGMENT:'Technik',IFCDUCTSEGMENT:'Technik',IFCREINFORCINGBAR:'Bewehrung',IFCREINFORCINGMESH:'Bewehrung'});
const KEIN_TEIL=new Set(['IFCSPACE','IFCOPENINGELEMENT','IFCOPENINGSTANDARDCASE','IFCANNOTATION','IFCGRID','IFCBUILDINGSTOREY','IFCBUILDING','IFCSITE','IFCPROJECT','IFCSPATIALZONE','IFCEXTERNALSPATIALELEMENT','IFCVIRTUALELEMENT','IFCDISTRIBUTIONPORT','IFCGEOGRAPHICELEMENT']);
// Archicad schreibt die Eindeutige ID mit einem Strich zu viel («…-AD-66-B87F1A8D67A1»); in der Auswertung steht sie ohne.
const kennungVon=x=>{const h=s(x).replace(/[^0-9A-F]/gi,'').toUpperCase();return h.length===32&&/^[0-9A-F-]+$/i.test(s(x).trim())?[h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-'):''};
const VORSATZ={EXA:1e18,PETA:1e15,TERA:1e12,GIGA:1e9,MEGA:1e6,KILO:1e3,HECTO:100,DECA:10,DECI:.1,CENTI:.01,MILLI:.001,MICRO:1e-6};
const KG=/(?:^|[^\d])([1-8]\d\d)(?![\d.,]*\d)/,DIN276=/din\s*276|kostengruppe|^\s*kg\b/i,DIN277=/din\s*277|flächenart|zonenkategorie|raumkategorie/i;
const nurZahl=v=>typeof v==='number'&&Number.isFinite(v)?v:null;

/* modell(datei) → {datei, massstab, projekt, grundstueck, gelaende:[id …], gebaeude:[…], geschosse:[{id, name, hoehe, gebaeude}], teile:[…], raeume:[…], zonen:[…], eigenschaften(id), typVon(id)}
   Ein Teil: {id, guid, kennung, art, ifc, unterart, name, geschoss, von (Bauteil, zu dem es gehört), aussen, tragend, kg, kgAus, klassen, bauteiltyp, aufbau, schichten:[{stoff, dicke, luft}], in (Wand mit der Öffnung), mengen:{laenge, hoehe, breite, dicke, flaeche, volumen, …}, umbau}
   Längen in m, Flächen in m², Rauminhalte in m³; null heißt: Die Datei sagt es nicht. */
function modell(d){
  const z=d.zeile,name=id=>s(z(id)?.a[2]);
  // Einheiten
  let laenge=1,flaeche=1,inhalt=1;
  for(const id of d.art('IFCUNITASSIGNMENT').slice(0,1))for(const u of refs(z(id).a[0])){
    const e=z(u);if(!e)continue;const art=wahl(e.a[1]);let f=null;
    if(e.t==='IFCSIUNIT'){const v=VORSATZ[wahl(e.a[2])]||1;f=art==='AREAUNIT'?v*v:art==='VOLUMEUNIT'?v*v*v:v}
    else if(e.t.startsWith('IFCCONVERSIONBASEDUNIT')){const k=z(ref(e.a[3]));f=nurZahl(k?.a[0]);const g=z(ref(k?.a[1]));if(f!==null&&g?.t==='IFCSIUNIT'){const v=VORSATZ[wahl(g.a[2])]||1;f*=art==='AREAUNIT'?v*v:art==='VOLUMEUNIT'?v*v*v:v}}
    if(f===null)continue;if(art==='LENGTHUNIT')laenge=f;else if(art==='AREAUNIT')flaeche=f;else if(art==='VOLUMEUNIT')inhalt=f;
  }
  // Beziehungen
  const steckt=new Map(),teilVon=new Map(),kinder=new Map(),sets=new Map(),typ=new Map(),stoff=new Map(),klasse=new Map(),fuellt=new Map(),wandVon=new Map(),offen=new Map(),gruppe=new Map(),grenzen=new Map();
  const dazu=(m,k,v)=>{const l=m.get(k);if(l)l.push(v);else m.set(k,[v])};
  for(const id of d.art('IFCRELCONTAINEDINSPATIALSTRUCTURE')){const a=z(id).a,o=ref(a[5]);for(const x of refs(a[4]))steckt.set(x,o)}
  for(const t of ['IFCRELAGGREGATES','IFCRELNESTS'])for(const id of d.art(t)){const a=z(id).a,o=ref(a[4]);for(const x of refs(a[5])){teilVon.set(x,o);dazu(kinder,o,x)}}
  for(const id of d.art('IFCRELDEFINESBYPROPERTIES')){const a=z(id).a;for(const p of refs(a[5]))for(const x of refs(a[4]))dazu(sets,x,p)}
  for(const id of d.art('IFCRELDEFINESBYTYPE')){const a=z(id).a,o=ref(a[5]);for(const x of refs(a[4]))typ.set(x,o)}
  for(const id of d.art('IFCRELASSOCIATESMATERIAL')){const a=z(id).a,o=ref(a[5]);for(const x of refs(a[4]))if(!stoff.has(x))stoff.set(x,o)}
  for(const id of d.art('IFCRELASSOCIATESCLASSIFICATION')){const a=z(id).a,o=ref(a[5]);for(const x of refs(a[4]))dazu(klasse,x,o)}
  for(const id of d.art('IFCRELVOIDSELEMENT')){const a=z(id).a,w=ref(a[4]),o=ref(a[5]);wandVon.set(o,w);dazu(offen,w,o)}
  for(const id of d.art('IFCRELFILLSELEMENT')){const a=z(id).a;fuellt.set(ref(a[5]),ref(a[4]))}
  for(const id of d.art('IFCRELASSIGNSTOGROUP')){const a=z(id).a,g=ref(a[6]);if(z(g)?.t==='IFCZONE')for(const x of refs(a[4]))dazu(gruppe,x,g)}
  for(const t of ['IFCRELSPACEBOUNDARY','IFCRELSPACEBOUNDARY1STLEVEL','IFCRELSPACEBOUNDARY2NDLEVEL'])for(const id of d.art(t)){const a=z(id).a,r=ref(a[4]),w=ref(a[5]);if(r&&w)dazu(grenzen,r,w)}
  // Eigenschaften: {Name der Gruppe: {Name: Wert}}; zuerst die des Bauteils, dann die seines Typs
  const wertVon=p=>{const a=p.a;if(p.t==='IFCPROPERTYSINGLEVALUE')return a[2]===undefined?null:typeof a[2]==='string'&&a[2][0]==='.'?a[2].slice(1):a[2];if(p.t==='IFCPROPERTYENUMERATEDVALUE'||p.t==='IFCPROPERTYLISTVALUE')return (Array.isArray(a[2])?a[2]:[a[2]]).filter(x=>x!==null&&x!==undefined).join(', ');if(p.t==='IFCPROPERTYBOUNDEDVALUE')return a[2]??a[3]??null;return null};
  const satzVon=(id,ziel)=>{const e=z(id);if(!e)return;if(e.t==='IFCPROPERTYSETDEFINITIONSET'){for(const x of refs(e.a[0]))satzVon(x,ziel);return}
    if(e.t==='IFCPROPERTYSET'){const o=ziel[s(e.a[2])||'ohne Namen']??={};for(const p of refs(e.a[4])){const q=z(p);if(!q)continue;if(q.t==='IFCCOMPLEXPROPERTY'){for(const r of refs(q.a[3])){const y=z(r);if(y)o[s(q.a[0])+' › '+s(y.a[0])]??=wertVon(y)}}else o[s(q.a[0])]??=wertVon(q)}}
    else if(e.t==='IFCELEMENTQUANTITY'){const o=ziel[s(e.a[2])||'Mengen']??={};const mal=t=>t==='IFCQUANTITYLENGTH'?laenge:t==='IFCQUANTITYAREA'?flaeche:t==='IFCQUANTITYVOLUME'?inhalt:1;for(const q of refs(e.a[5])){const y=z(q);if(!y)continue;const w=nurZahl(y.a[3]);if(w!==null)o[s(y.a[0])]??=w*mal(y.t)}}
    else if(/^IFC(?:DOOR|WINDOW)(?:LINING|PANEL)PROPERTIES$/.test(e.t))return};
  const eigenschaften=id=>{const o={};for(const p of sets.get(id)||[])satzVon(p,o);const t=typ.get(id);if(t){for(const p of refs(z(t)?.a[5]))satzVon(p,o);for(const p of sets.get(t)||[])satzVon(p,o)}return o};
  // Klassifizierung: {System: [Nummer, Name]}
  const klassenVon=id=>{const o={};for(const k of [...(klasse.get(id)||[]),...(klasse.get(typ.get(id))||[])]){const e=z(k);if(!e||!/^IFCCLASSIFICATIONREFERENCE$/.test(e.t))continue;const q=z(ref(e.a[3])),sys=q?.t==='IFCCLASSIFICATION'?s(q.a[3])||s(q.a[0]):q?.t==='IFCCLASSIFICATIONREFERENCE'?s(z(ref(q.a[3]))?.a[3]):'';o[sys||'ohne System']??=[s(e.a[1]),s(e.a[2])]}return o};
  // Aufbau: Name und Schichten von außen nach innen, wie sie in der Datei stehen
  const aufbauVon=id=>{
    const e=z(id);if(!e)return {name:'',schichten:[]};const n=x=>s(z(ref(x))?.a[0]);
    switch(e.t){
      case 'IFCMATERIALLAYERSETUSAGE':return aufbauVon(ref(e.a[0]));
      case 'IFCMATERIALLAYERSET':{const l=refs(e.a[0]).map(x=>z(x)).filter(Boolean).map(x=>({stoff:n(x.a[0]),dicke:nurZahl(x.a[1])===null?null:Math.round(x.a[1]*laenge*1e5)/1e5,luft:x.a[2]===true}));return {name:s(e.a[1]),schichten:l}}
      case 'IFCMATERIAL':return {name:s(e.a[0]),schichten:[{stoff:s(e.a[0]),dicke:null,luft:false}]};
      case 'IFCMATERIALLIST':return {name:'',schichten:refs(e.a[0]).map(x=>({stoff:s(z(x)?.a[0]),dicke:null,luft:false}))};
      case 'IFCMATERIALPROFILESETUSAGE':return aufbauVon(ref(e.a[0]));
      case 'IFCMATERIALPROFILESET':return {name:s(e.a[0]),schichten:refs(e.a[2]).map(x=>z(x)).filter(Boolean).map(x=>({stoff:n(x.a[2]),dicke:null,luft:false}))};
      case 'IFCMATERIALCONSTITUENTSET':return {name:s(e.a[0]),schichten:refs(e.a[2]).map(x=>z(x)).filter(Boolean).map(x=>({stoff:n(x.a[2]),dicke:null,luft:false}))};
      default:return {name:'',schichten:[]};
    }
  };
  const holeStoff=id=>{const e=stoff.get(id)??stoff.get(typ.get(id));return e?aufbauVon(e):{name:'',schichten:[]}};
  const geschossVon=id=>{let x=id;for(let i=0;i<12&&x;i++){const o=steckt.get(x)??teilVon.get(x)??null;if(!o)return null;if(z(o)?.t==='IFCBUILDINGSTOREY')return o;x=o}return null};
  const suche=(e,re,satz=null)=>{for(const [g,o] of Object.entries(e)){if(satz&&!satz.test(g))continue;for(const [k,v] of Object.entries(o))if(re.test(k)&&v!==null&&v!=='')return v}return null};
  const menge=(e,l)=>{for(const n of l)for(const [g,o] of Object.entries(e)){if(!/quantit|mengen|^qto/i.test(g))continue;const v=o[n];if(typeof v==='number'&&v>0)return Math.round(v*1e4)/1e4}return null};
  const jaNein=v=>v===true||v===false?v:/^(?:ja|yes|true|wahr)$/i.test(s(v))?true:/^(?:nein|no|false|falsch)$/i.test(s(v))?false:null;

  // Räumliches Gerüst
  const app=z(d.art('IFCAPPLICATION')[0])?.a||[],pr=z(d.art('IFCPROJECT')[0]),st=z(d.art('IFCSITE')[0]),grad=l=>Array.isArray(l)&&l.length>1?l.slice(0,4).reduce((n,x,i)=>n+x/[1,60,3600,36e8][i],0):null;
  const geschosse=d.art('IFCBUILDINGSTOREY').map(id=>{const a=z(id).a;return {id,guid:s(a[0]),name:s(a[2])||s(a[7])||'Geschoss',hoehe:nurZahl(a[9])===null?null:Math.round(a[9]*laenge*1e4)/1e4,gebaeude:teilVon.get(id)||null}}).sort((a,b)=>(a.hoehe??0)-(b.hoehe??0));
  const gebaeude=d.art('IFCBUILDING').map(id=>{const a=z(id).a;return {id,name:s(a[2])||s(a[7]),lang:s(a[7]),nullhoehe:nurZahl(a[9])===null?null:a[9]*laenge,gelaende:nurZahl(a[10])===null?null:a[10]*laenge}});

  // Bauteile: was in einem Geschoss steckt oder zu einem solchen Bauteil gehört
  const teile=[];
  for(const [t,n] of d.arten()){
    if(KEIN_TEIL.has(t)||/^IFC(?:REL|PROPERTY|QUANTITY|MATERIAL|.*TYPE$|.*STYLE$)/.test(t)||!n)continue;
    for(const id of d.art(t)){
      if(!steckt.has(id)&&!teilVon.has(id)&&!fuellt.has(id))continue;const e=z(id),a=e.a;if(typeof a[0]!=='string'||a[0].length!==22)continue;
      const p=eigenschaften(id),k=klassenVon(id),stf=holeStoff(id),ac=p.ArchiCADProperties||p.ARCHICADProperties||{},vor=t==='IFCDOOR'||t==='IFCWINDOW'?wahl(a[10]):wahl(a[8]);
      let art=ARTEN[t]||(/^IFC(?:FLOW|DISTRIBUTION|ENERGY|PIPE|DUCT|CABLE|ELECTRIC|SENSOR|ALARM|VALVE|PUMP|FAN|BOILER|TANK|AIR|SPACEHEATER|WASTE|FIRE|CONTROLLER|OUTLET|SWITCH)/.test(t)?'Technik':'Sonstiges');
      if(art==='Decke'){if(vor==='ROOF')art='Dach';else if(vor==='BASESLAB')art='Bodenplatte'}if(art==='Fundament'&&vor==='SLAB')art='Bodenplatte';if(art==='Aufzug'&&vor&&vor!=='ELEVATOR'&&vor!=='LIFT')art='Sonstiges';
      let kg='',kgAus='';for(const [sys,[nr,nm]] of Object.entries(k))if(DIN276.test(sys)){const m=KG.exec(nr)||KG.exec(nm);if(m){kg=m[1];kgAus='Klassifizierung «'+sys+'»';break}}
      if(!kg){const v=suche(p,DIN276);const m=v!==null&&KG.exec(s(v));if(m){kg=m[1];kgAus='Eigenschaft'}}
      const pset=re=>suche(p,re,/^Pset_.*Common$/),lage=s(ac['Lage']),trag=s(ac['Tragende Funktion']),oeffnung=fuellt.get(id)||null;
      teile.push({id,guid:a[0],kennung:kennungVon(ac['Eindeutige ID']||a[7]),art,ifc:'Ifc'+t.slice(3,4)+t.slice(4).toLowerCase(),unterart:vor==='NOTDEFINED'||vor==='USERDEFINED'?'':vor,name:s(a[2]),geschoss:geschossVon(id)??geschossVon(wandVon.get(oeffnung)),
        von:teilVon.has(id)&&!KEIN_TEIL.has(z(teilVon.get(id))?.t)?teilVon.get(id):null,aussen:jaNein(pset(/^IsExternal$/))??(/^(?:außen|exterior)/i.test(lage)?true:/^(?:innen|interior)/i.test(lage)?false:null),tragend:jaNein(pset(/^LoadBearing$/))??(/^(?:tragend|load)/i.test(trag)?true:/^nicht ?-?tragend|^non/i.test(trag)?false:null),
        kg,kgAus,klassen:k,bauteiltyp:s(suche(p,/^bauteiltyp$/i)).trim(),aufbau:stf.name||s(ac['Baustoff/Mehrschicht/Profil']||''),schichten:stf.schichten,in:oeffnung?wandVon.get(oeffnung)||null:null,oeffnungen:(offen.get(id)||[]).length,
        umbau:s(suche(p,/^(?:renovation status|umbau-?status|renovierungsstatus|status)$/i)),referenz:s(ac['Lage der Referenzlinie']||''),
        breite:t.startsWith('IFCDOOR')||t.startsWith('IFCWINDOW')?(nurZahl(a[9])===null?null:Math.round(a[9]*laenge*1e4)/1e4):null,hoehe:t.startsWith('IFCDOOR')||t.startsWith('IFCWINDOW')?(nurZahl(a[8])===null?null:Math.round(a[8]*laenge*1e4)/1e4):null,
        mengen:{laenge:menge(p,['Length','Länge']),hoehe:menge(p,['Height','Höhe']),dicke:menge(p,['Width','Dicke','Thickness','Depth']),flaeche:menge(p,art==='Wand'?['NetSideArea','GrossSideArea']:['NetArea','GrossArea','Area','NetSideArea','GrossSideArea','TotalSurfaceArea']),volumen:menge(p,['NetVolume','GrossVolume','Netto-Volumen'])}});
    }
  }
  const zonen=d.art('IFCZONE').map(id=>({id,name:name(id)||s(z(id).a[5]),raeume:[]})),zoneNach=new Map(zonen.map(x=>[x.id,x]));
  const raeume=d.art('IFCSPACE').map(id=>{const a=z(id).a,p=eigenschaften(id),k=klassenVon(id),l=[...new Set(gruppe.get(id)||[])];for(const g of l)zoneNach.get(g)?.raeume.push(id);
    let kat='';for(const [sys,[nr,nm]] of Object.entries(k))if(DIN277.test(sys)||/^(?:NUF|NF|TF|VF|BGF|KGF|BRI|NRF|GF|AF|BF|UF)\b/i.test(nr)){kat=[nr,nm].filter(Boolean).join(' ');break}
    return {id,guid:a[0],kennung:kennungVon(a[7]&&kennungVon(a[7])?a[7]:suche(p,/^eindeutige id$/i)),nr:s(a[2]),name:s(a[7])||s(a[3])||s(a[2]),geschoss:geschossVon(id),kategorie:kat||s(suche(p,/^(?:raumkategorie|zonenkategorie|flächenart nach din 277|category|kategorie)$/i)),aussen:wahl(a[9])==='EXTERNAL'||jaNein(suche(p,/^IsExternal$/,/^Pset_SpaceCommon$/)),
      flaeche:menge(p,['NetFloorArea','Netto-Grundfläche','GrossFloorArea','Area','Fläche']),hoehe:menge(p,['Height','FinishCeilingHeight','ClearHeight','Höhe']),volumen:menge(p,['NetVolume','GrossVolume','Volumen']),zonen:l.map(g=>zoneNach.get(g)?.name||'').filter(Boolean),grenzen:[...new Set(grenzen.get(id)||[])]}});
  return {datei:{...d.kopf,programm:[s(app[2])||s(z(ref(app[0]))?.a[1]),s(app[1])].filter(Boolean).join(' '),sprache:/\b(GER|AUT|CHE|INT|ENG|NED|FRA|ITA|ESP)\b/.exec(d.kopf.system)?.[1]||''},massstab:laenge,projekt:{guid:s(pr?.a[0]),name:s(pr?.a[2])||s(pr?.a[5]),lang:s(pr?.a[5])},
    grundstueck:st?{id:st.id,name:s(st.a[2])||s(st.a[7]),lage:grad(st.a[9])===null?null:[grad(st.a[9]),grad(st.a[10])],hoehe:nurZahl(st.a[11])===null?null:st.a[11]*laenge}:null,gelaende:[...d.art('IFCGEOGRAPHICELEMENT'),...d.art('IFCSITE').slice(1)],gebaeude,geschosse,teile,raeume,zonen,eigenschaften};
}
return Object.freeze({lies,modell,angaben,klar,kennungVon,ARTEN});
});
