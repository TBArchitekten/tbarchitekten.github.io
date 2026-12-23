/* TBA Office · Was in einer Datei steht (23.12.2026, Claude; Edgar Martínez: «podías cambiarlo para que siempre funcione y pueda leer
   todo»). Der reine Teil: welche Datei sich lesen lässt, wie aus den Textstücken eines PDF wieder Zeilen werden, welche Seite ein Bild
   braucht und wie der Text gespeichert wird. Ohne DOM und ohne Netz; den Rest macht app/datei-lesen.js. */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v),endung=n=>(/\.([a-z0-9]{1,8})$/.exec(s(n).trim().toLowerCase())||[])[1]||'';
const ARTEN={pdf:'pdf',png:'bild',jpg:'bild',jpeg:'bild',webp:'bild',gif:'bild',docx:'word',pptx:'folien',txt:'text',md:'text',eml:'mail',msg:'mail'};
const art=n=>ARTEN[endung(n)]||'';
// Was niemand hier liest, und was hilft. Tabellen und ältere Office-Dateien liest der Server, Modelle (IFC) der Browser beim Hochladen.
const OHNE={mp4:'Film',mov:'Film',m4v:'Film',webm:'Film',avi:'Film',mp3:'Ton',m4a:'Ton',wav:'Ton',zip:'Archiv',rar:'Archiv','7z':'Archiv',
  dwg:'Zeichnung',dxf:'Zeichnung',pln:'Archicad-Datei',pla:'Archicad-Datei',mod:'Archicad-Datei',rvt:'Modell',skp:'Modell','3dm':'Modell',psd:'Bilddatei',ai:'Zeichnung',indd:'Layout',heic:'Foto (HEIC)',heif:'Foto (HEIC)',tif:'Bild (TIFF)',tiff:'Bild (TIFF)'};
const ohneLeser=n=>OHNE[endung(n)]||'';

/* ---------- Schrift, die nur aus Nummern besteht ---------- */
// Manche PDF nennen zu einer Schrift nur die Nummern ihrer Zeichen, nicht die Zeichen: Aus «Hauptstraße» wird «+DXSWVWUD…H». Fast immer
// ist es die übliche Reihenfolge der Zeichen (Arial, Times, Verdana); dann lässt es sich zurückrechnen. Sonst sieht ein Modell die Seite an.
const REIHE=' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»…\u00a0ÀÃÕŒœ–—“”‘’÷';
const STEUER=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g,FREMD=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ue000-\uf8ff\ufffd]/g;
const anteil=(t,m)=>{const b=(t.match(/\p{L}/gu)||[]).length;return {b,v:b?(t.match(m)||[]).length/b:0}},SELBST=/[aeiouyäöüàáâèéêìíòóùú]/gi;
const zurueck=t=>[...t].map(c=>{const n=c.codePointAt(0);return n<32&&n>=3||n>=32&&n<3+REIHE.length?REIHE[n-3]:c}).join('');
function entziffert(items){
  const je=new Map();for(const i of items||[])if(typeof i?.str==='string'&&i.str.trim())je.set(i.fontName||'',(je.get(i.fontName||'')||'')+i.str+'\n');
  const aus=new Set();
  for(const [f,t] of je){const roh=anteil(t,SELBST),neu=anteil(zurueck(t.replace(/\n/g,'')),SELBST),steuer=(t.match(STEUER)||[]).length,deutsch=anteil(zurueck(t.replace(/\n/g,'')),/[a-zäöüß]/gi).v>=.9;if(deutsch&&(steuer?neu.v>=.2:roh.b>=40&&roh.v<.2&&neu.v>=.28))aus.add(f)}
  return aus.size?items.map(i=>typeof i?.str==='string'&&aus.has(i.fontName||'')?{...i,str:zurueck(i.str)}:i):items||[];
}
// Text, den niemand lesen kann, ist keiner: fremde Zeichen, oder viele Buchstaben fast ohne Selbstlaute.
const brauchbar=t=>{const z=t.replace(/\s/g,'').length;if(!z)return true;const {b,v}=anteil(t,SELBST);return (t.match(FREMD)||[]).length<=z*.08&&!(b>=200&&v<.18)};
// Nur, was sich speichern lässt: ohne Steuerzeichen und halbe Zeichen; «ﬁ» und «ﬂ» als zwei Buchstaben, damit die Suche sie findet.
const LIGATUR={'\ufb00':'ff','\ufb01':'fi','\ufb02':'fl','\ufb03':'ffi','\ufb04':'ffl','\ufb05':'st','\ufb06':'st'};
const sauber=t=>s(t).replace(/\r\n?/g,'\n').replace(FREMD,'').replace(/[\ufb00-\ufb06]/g,c=>LIGATUR[c]).replace(/\u00ad(?!\n|$)/g,'').replace(/\u00ad/g,'-').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'');

/* ---------- Zeilen aus den Textstücken von pdf.js ---------- */
// items: getTextContent().items, in der Reihenfolge der Datei. Ein Sprung quer zur Schrift ist eine neue Zeile, eine Lücke auf derselben
// Zeile ein Leerzeichen, eine große Lücke eine Spalte («|»). Gedrehte Schrift zählt in ihrer eigenen Richtung.
function seitenText(items){
  const zeilen=[];let z='',v=null;
  const ab=()=>{const t=z.replace(/[\u00a0\t ]+/g,' ').trim();if(t)zeilen.push(t);z='';v=null};
  for(const i of entziffert(items)){
    if(typeof i?.str!=='string')continue;
    const m=i.transform||[1,0,0,1,0,0],w=Math.atan2(m[1],m[0]),h=i.height||Math.hypot(m[2],m[3])||10,x=m[4],y=m[5];
    if(v&&i.str){
      const g=Math.max(v.h,h),dx=x-v.x,dy=y-v.y,laengs=dx*Math.cos(v.w)+dy*Math.sin(v.w)-v.b,quer=Math.abs(-dx*Math.sin(v.w)+dy*Math.cos(v.w));
      // Dasselbe Stück an derselben Stelle: zweimal gesetzt, einmal gemeint.
      if(i.str===v.s&&Math.abs(dx)<.6&&Math.abs(dy)<.6)continue;
      if(Math.abs(w-v.w)>.05||quer>g*.5||laengs<-g*1.5)ab();
      else if(laengs>g*4)z=z.trimEnd()+' | ';
      else if(laengs>g*.12&&!/\s$/.test(z)&&!/^\s/.test(i.str))z+=' ';
    }
    z+=i.str;
    if(i.str.trim())v={s:i.str,x,y,w,h,b:i.width||0};
    if(i.hasEOL)ab();
  }
  ab();if(!brauchbar(zeilen.join('\n')))return '';for(let k=0;k<zeilen.length;k++)zeilen[k]=sauber(zeilen[k]);
  // Ein am Zeilenende getrenntes Wort wird wieder eins; «Nord- und Südseite» bleibt, wie es ist.
  const l=[];for(const t of zeilen){const p=l.length-1;if(p>=0&&/[a-zäöüß]-$/.test(l[p])&&/^[a-zäöüß]{2,}/.test(t)&&!/^(und|oder|bzw|sowie|bis|u)\b/.test(t))l[p]=l[p].slice(0,-1)+t;else l.push(t)}
  return l.join('\n');
}
const zeichen=t=>s(t).replace(/\s+/g,'').length;

/* ---------- Welche Seite ein Bild braucht ---------- */
// lesen: Die Seite hat keinen Text (Scan, Foto, Zeichnung mit umgewandelter Schrift). zeigen: Auf einem großen Blatt (ab A3) steht meist eine
// Zeichnung; ihr Text ist da, aber nicht, was sie darstellt.
const GROSS=1100,HOECHSTENS={lesen:150,zeigen:80};
const aufgabe=({text='',breite=0,hoehe=0}={})=>zeichen(text)<60?'lesen':Math.max(breite,hoehe)>=GROSS?'zeigen':'';
// Welche Seiten das Modell zu sehen bekommt: zuerst die ohne Text; von beidem nicht beliebig viele.
function fuerDasModell(seiten){const l=seiten.map(x=>({seite:x.seite,aufgabe:x.leer?'':aufgabe(x)})).filter(x=>x.aufgabe);return ['lesen','zeigen'].flatMap(a=>l.filter(x=>x.aufgabe===a).slice(0,HOECHSTENS[a]))}
// Ein großes Blatt ohne Text ist als ein Bild zu klein, um es zu lesen: vier Teile mit etwas Überlappung, in Anteilen des Blatts.
const teile=({breite,hoehe},auf)=>auf==='lesen'&&Math.max(breite,hoehe)>1700?[[0,0],[.47,0],[0,.47],[.47,.47]].map(([x,y])=>({x,y,w:.53,h:.53})):[{x:0,y:0,w:1,h:1}];
// Höchstens vier Seiten und acht Bilder in einer Anfrage
function gruppen(liste){const g=[];let a=[],n=0;for(const x of liste){const k=x.bilder||1;if(a.length&&(a.length>=4||n+k>8)){g.push(a);a=[];n=0}a.push(x);n+=k}if(a.length)g.push(a);return g}

/* ---------- Der Text als Segmente ---------- */
const LANG=6000,SEGMENTE=250;
// An Absätzen und Zeilen teilen; eine einzelne überlange Zeile hart.
function stuecke(t,n=LANG){
  const l=[];let r=sauber(t).trim();
  while(r.length>n){let i=r.lastIndexOf('\n\n',n);if(i<n*.5)i=r.lastIndexOf('\n',n);if(i<n*.5)i=r.lastIndexOf(' ',n);if(i<n*.5)i=n;l.push(r.slice(0,i).trim());r=r.slice(i).trim()}
  if(r)l.push(r);return l.map(x=>sauber(x)).filter(Boolean);
}
const GEZEIGT='Dargestellt (von der KI beschrieben): ';
/* seiten: [{seite (0 = ohne Seiten), text, dargestellt, vomModell, fehlt}] → {segmente, umfang, seitenangabe, angaben} für office_datei_lesen_ablegen */
function segmente(seiten,{gesamt=0}={}){
  const mit=seiten.map(x=>({...x,ganz:[s(x.text).trim(),s(x.dargestellt).trim()&&GEZEIGT+s(x.dargestellt).trim()].filter(Boolean).join('\n\n')})).filter(x=>x.ganz);
  const ohne=mit.every(x=>!x.seite),ort=x=>x.seite?{page:x.seite,verified:true,...(x.vomModell?{reading:'model'}:{})}:x.vomModell?{reading:'model'}:{};
  let l=mit.flatMap(x=>stuecke(x.ganz).map(content=>({segment_kind:x.seite?'page_text':'unpaged_text',locator:ort(x),content})));
  // Mehr Seiten als Plätze: mehrere kurze Seiten in ein Segment, jede unter ihrer Überschrift.
  if(l.length>SEGMENTE){
    const dicht=[];let a=null;
    for(const x of l){const kopf=x.locator.page&&x.locator.page!==(a?.letzte||0)?'## Seite '+x.locator.page+'\n':'',c=kopf+x.content;
      if(a&&a.content.length+c.length+2<=LANG){a.content+='\n\n'+c;a.letzte=x.locator.page;a.locator={...a.locator,page_end:x.locator.page}}else{a={segment_kind:x.segment_kind,locator:{...x.locator},content:x.content,letzte:x.locator.page};dicht.push(a)}}
    l=dicht.map(({letzte,...x})=>x);
  }
  const gekuerzt=l.length>SEGMENTE;l=l.slice(0,SEGMENTE).map((x,i)=>({segment_no:i,...x}));
  const fehlen=seiten.filter(x=>x.fehlt||x.ohneText).map(x=>x.seite),modell=seiten.filter(x=>x.vomModell).length,gezeigt=seiten.filter(x=>s(x.dargestellt).trim()).length;
  return {segmente:l,umfang:gekuerzt||fehlen.length||ohne&&modell||gesamt>seiten.length?'partial_text':'complete_text',seitenangabe:ohne?'unverified_page':'pdf_page',
    angaben:{seiten:gesamt||seiten.length,vom_modell:modell,beschrieben:gezeigt,...(fehlen.length?{ohne:fehlen.slice(0,60)}:{}),...(gekuerzt?{gekuerzt:true}:{})}};
}

/* ---------- Word und PowerPoint: ZIP mit XML (dateien: [{name,bytes}]) ---------- */
const ZEICHEN={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"},klar=t=>s(t).replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi,(q,h,d,n)=>h?String.fromCodePoint(parseInt(h,16)):d?String.fromCodePoint(+d):ZEICHEN[n]??q);
// Eine Folie: jeder Absatz eine Zeile; Tabellenzeilen mit «|» zwischen den Zellen.
function folienText(xml){
  const t=s(xml).replace(/<a:tr[ >][\s\S]*?<\/a:tr>/g,r=>'<a:p><a:t>'+(r.match(/<a:tc[ >][\s\S]*?<\/a:tc>/g)||[]).map(c=>(c.match(/<a:t>[^<]*<\/a:t>/g)||[]).map(q=>q.slice(5,-6)).join('')).join(' | ')+'</a:t></a:p>');
  return (t.match(/<a:p[ >][\s\S]*?<\/a:p>/g)||[]).map(p=>klar((p.match(/<a:t>[^<]*<\/a:t>|<a:br\s*\/?>/g)||[]).map(q=>q.startsWith('<a:br')?'\n':q.slice(5,-6)).join('')).trim()).filter(Boolean).join('\n');
}
// Welche Folie auf welche folgt und welche Notizen zu ihr gehören, steht in den Verweisen der Präsentation, nicht im Namen der Datei. Eine
// Folie, auf der nur ein Bild liegt, hat keinen Text: Das steht dann da (ohneText), statt zu fehlen.
function folien(dateien,alsText){
  const je=new Map(dateien.map(f=>[f.name,f])),text=n=>je.has(n)?s(alsText(je.get(n).bytes)):'',nr=n=>+(/(\d+)\.xml$/.exec(n)||[])[1]||0;
  const verweise=n=>{const i=n.lastIndexOf('/'),m=new Map();for(const r of text(n.slice(0,i)+'/_rels'+n.slice(i)+'.rels').match(/<Relationship\s[^>]*>/g)||[]){const w=k=>(new RegExp('\\s'+k+'="([^"]*)"').exec(r)||[])[1]||'',t=w('Target');m.set(w('Id'),{art:w('Type').split('/').pop(),ziel:t.startsWith('/')?t.slice(1):(n.slice(0,i)+'/'+t).split('/').reduce((l,p)=>{if(p==='..')l.pop();else if(p!=='.')l.push(p);return l},[]).join('/')})}return m};
  const alle=dateien.map(f=>f.name).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>nr(a)-nr(b)),rel=verweise('ppt/presentation.xml'),folge=[...text('ppt/presentation.xml').matchAll(/<p:sldId\s[^>]*r:id="([^"]+)"/g)].map(m=>rel.get(m[1])?.ziel).filter(n=>alle.includes(n)),l=folge.length?folge:alle;
  return l.map((n,i)=>{const z=[...verweise(n).values()].find(r=>r.art==='notesSlide')?.ziel,nt=z?folienText(text(z)).replace(/^\d+$/gm,'').trim():'',x=text(n),t=folienText(x);return {seite:i+1,text:[t,nt&&'Notizen: '+nt].filter(Boolean).join('\n\n'),...(!t&&/<p:pic[ >]/.test(x)?{ohneText:true}:{})}});
}
// Ein Word-Dokument: Kopfzeilen, der Text, Fuß- und Endnoten. Textfelder stehen doppelt darin (neu und für alte Fassungen); einmal genügt.
function wort(dateien,alsText,wordText){
  const lies=re=>dateien.filter(f=>re.test(f.name)).sort((a,b)=>a.name<b.name?-1:1).map(f=>wordText(s(alsText(f.bytes)).replace(/<mc:Fallback[ >][\s\S]*?<\/mc:Fallback>/g,'')).trim()).filter(Boolean),haupt=lies(/^word\/document\.xml$/);
  if(!haupt.length&&!dateien.some(f=>f.name==='word/document.xml'))return null;
  const kopf=[...new Set(lies(/^word\/header\d*\.xml$/))],fuss=lies(/^word\/(?:footnotes|endnotes)\.xml$/);
  return [...kopf,...haupt,...(fuss.length?['Fußnoten:\n'+fuss.join('\n')]:[])].join('\n\n');
}

/* ---------- Wie weit eine Datei ist, in Worten ---------- */
// f: Zeile aus minds_work_files; lesung: office_datei_lesungen dazu, wenn es eine gibt
function stand(f,lesung=null){
  const k=f?.metadata?.knowledge_intake||{},t=k.structured_text||{};
  if(t.status==='materialized')return 'Gelesen';
  const ohne=ohneLeser(f?.name);if(ohne)return ohne+', wird nicht gelesen';
  if(lesung?.fehler&&lesung.versuche>=3)return lesung.fehler;
  if(f?.index_status==='indexed')return 'Gelesen';
  if(f?.index_status==='failed')return 'Noch nicht gelesen';
  return 'Wird noch gelesen';
}
const api={art,endung,ohneLeser,entziffert,brauchbar,sauber,wort,seitenText,zeichen,aufgabe,fuerDasModell,teile,gruppen,stuecke,segmente,folienText,folien,stand,GEZEIGT,LANG,SEGMENTE,HOECHSTENS};
root.TBA_DATEI_LESEN_KERN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
