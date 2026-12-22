/* TBA Office · Plankopf und Räume aus einem Plan-PDF lesen (22.12.2026, Claude; Edgar Martínez: «el Office lee cada Plankopf»).
   Ein Plan aus dem CAD trägt seinen Text als Text: Nummer, Index, Maßstab und Datum stehen darin mit ihrer Stelle auf dem
   Blatt. Gelesen wird ohne KI und ohne dass die Datei das Büro verlässt. Ein Wert steht im Plankopf über, unter oder neben
   seiner Bezeichnung; was nicht dasteht, bleibt leer. Der Index wird nie erfunden.
   Eingabe: texte [{s,x,y,w,h}] in Punkten, Ursprung oben links (pdf.js, getTextContent), breite und hoehe des Blatts.
   Ohne DOM: im Browser window.TBA_PLANKOPF, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v);
const PN=()=>root.TBA_PLANNAME||(typeof require==='function'?require('./plan-dateiname.js'):null);
const zwei=n=>String(n).padStart(2,'0');
// «01.02.2027», «1.2.27», «2027-02-01» → ISO
function datumAus(t){
  let m=/(?<!\d)(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?!\d)/.exec(s(t)),j,mo,ta;
  if(m){ta=+m[1];mo=+m[2];j=m[3].length===2?2000+ +m[3]:+m[3]}
  else{m=/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/.exec(s(t));if(!m)return '';j=+m[1];mo=+m[2];ta=+m[3]}
  const d=new Date(Date.UTC(j,mo-1,ta));
  return d.getUTCFullYear()===j&&d.getUTCMonth()===mo-1&&d.getUTCDate()===ta&&j>1990&&j<2100?j+'-'+zwei(mo)+'-'+zwei(ta):'';
}
function indexAus(t){
  const x=s(t).trim().replace(/^(?:index|idx)[\s.:]*/i,'');
  const va=/^VA\s?(\d{1,2})$/i.exec(x);if(va)return 'VA'+zwei(+va[1]);
  if(/^[a-z]$/i.test(x))return x.toLowerCase();
  return /^\d{1,2}$/.test(x)?x:'';
}
// Reihenfolge der Indizes: Vorabzüge (VA01, VA02 …), dann a, b … oder 1, 2 … ; -1 heißt: keiner.
function indexRang(x){
  const i=indexAus(x);if(!i)return -1;
  const va=/^VA(\d+)$/.exec(i);if(va)return +va[1];
  return /^\d+$/.test(i)?100+ +i:100+i.charCodeAt(0)-96;
}
const FORMATE=[['A0',841,1189],['A1',594,841],['A2',420,594],['A3',297,420],['A4',210,297]];
function formatAus(breite,hoehe){
  const a=Math.min(breite,hoehe)/72*25.4,b=Math.max(breite,hoehe)/72*25.4;
  const f=FORMATE.find(([,k,l])=>Math.abs(k-a)<6&&Math.abs(l-b)<6);
  return f?f[0]:a>1&&b>1?Math.round(a)+' × '+Math.round(b)+' mm':'';
}
// Bezeichnungen, wie sie in Planköpfen stehen. art: wie der Wert aussehen muss.
const NAMEN=[
  ['index',/^index$|^idx\.?$|^rev(ision)?\.?$/i],
  ['nummer',/^plan-?\s?(nummer|nr\.?|code|codierung)$|^zeichnungs-?\s?(nummer|nr\.?)$|^blatt-?\s?(nummer|nr\.?)$/i],
  ['massstab',/^ma(ß|ss)stab$|^m\.?$/i],
  ['datum',/^datum( letzte änderung)?$|^erstellt( am)?$|^stand( vom)?$|^gezeichnet am$|^änderungsdatum$/i],
  ['format',/^(plan|blatt)?-?format$/i],
  ['status',/^(plan)?-?status$/i],
  ['titel',/^plan-?\s?(inhalt|titel|bezeichnung)$|^darstellung$|^zeichnung$/i],
  ['rest',/^(planverf\.?|planverfasser|projekt|projekt-?nr\.?|lph|leistungsphase|inhalt|blatt\.?\s?nr\.?|geprüft|gez\.?|gezeichnet|bauherr:?|architekt:?|bauvorhaben:?|auftraggeber:?|:)$/i]
];
const bezeichnung=t=>(NAMEN.find(([,r])=>r.test(s(t).trim().replace(/\s*:$/,'')))||[])[0]||'';
const BRAUCHT={index:t=>!!indexAus(t),massstab:t=>/1\s?:\s?\d/.test(t),datum:t=>!!datumAus(t),format:t=>/^(DIN\s?)?A\d\b|\d{3,4}\s?[x×]\s?\d{3,4}/i.test(t),status:t=>/[A-Za-zÄÖÜäöü]{3}/.test(t),titel:t=>/[A-Za-zÄÖÜäöü]{3}/.test(t),nummer:t=>/\d/.test(t)};
// Die nächste Angabe zu einer Bezeichnung: darüber, darunter oder rechts daneben, nie eine andere Bezeichnung.
function wertZu(b,texte,art){
  const kand=[];
  for(const t of texte){
    if(t===b||t.name||!BRAUCHT[art](t.s))continue;
    const h=Math.max(t.h||0,b.h||0,6),dy=t.y-b.y,links=Math.abs(t.x-b.x),deckt=Math.min(t.x+t.w,b.x+Math.max(b.w,24))-Math.max(t.x,b.x);
    if(Math.abs(dy)<=h*.45){const dx=t.x-(b.x+b.w);if(dx>-2&&dx<90)kand.push({t,p:dx*.35+2});continue}
    if(Math.abs(dy)<=h*2.6&&(links<=Math.max(14,h)||deckt>0))kand.push({t,p:Math.abs(dy)+links*.4});
  }
  return kand.sort((a,b)=>a.p-b.p)[0]?.t||null;
}
// Texte einer Zeile, von links nach rechts
const zeileMit=(t,texte)=>texte.filter(x=>!x.name&&Math.abs(x.y-t.y)<=Math.max(2,t.h*.3)).sort((a,b)=>a.x-b.x);
/* Plankopf eines anderen Büros: Die Nummer folgt seinem eigenen Schlüssel, die Bezeichnungen heißen etwas anders, und oft steht
   Bezeichnung und Wert in einem Text («Index: b», «Maßstab 1:50»). Gelesen wird, was dasteht, ohne es unserem Planschlüssel anzupassen. */
const FREMD=[['nummer',/^(plan|zeichnungs|zeichn\.?|zchng\.?|blatt|dokument(en)?)[-\s.]*(nummer|nr\.?|no\.?|code)$/i],['index',/^(änderungs-?)?index$|^(ä|ae)nd(\.|erung)$/i],['titel',/^(plan-?\s?(inhalt|titel|bezeichnung|name|art)|darstellung|zeichnung|inhalt|bauteil|planart)$/i],['massstab',/^m(aß|ass)?st(ab|\.)?$/i],['datum',/^(plan)?-?datum$|^ausgabe(datum)?$/i]];
const fremdName=t=>bezeichnung(t)||(FREMD.find(([,r])=>r.test(s(t).trim().replace(/\s*:$/,'')))||[])[0]||'';
function geteilt(l){return l.flatMap(t=>{if(fremdName(t.s))return [t];const m=/^([A-Za-zÄÖÜäöüß.\- ]{1,22}?)\s*:\s*(\S.*)$/.exec(t.s)||/^(Index|Maßstab|Datum|Plan-?Nr\.?|Rev\.?)\s+(\S.*)$/i.exec(t.s);if(!m||!fremdName(m[1]))return [t];const q=(t.w||0)*(m[1].length/t.s.length);return [{...t,s:m[1],w:q},{...t,s:m[2],x:t.x+q+2,w:Math.max(1,(t.w||0)-q-2)}]})}
function fremdeNummer(kopf){for(const b of kopf.filter(t=>t.name==='nummer')){const w=wertZu(b,kopf,'nummer');if(!w)continue;let r=w.s,bis=w.x+w.w;for(const t of zeileMit(w,kopf))if(t.x>=bis-1&&t.x-bis<Math.max(6,(w.h||6)*.7)&&t!==w){r+=(t.x-bis>1.5?' ':'')+t.s;bis=t.x+t.w}r=r.trim();if(r.length<=40&&!datumAus(r)&&!/^1\s?:/.test(r))return r}return ''}
const PLATZHALTER=/(?<![A-Za-z])X{3,}(?![A-Za-z])|\?{3,}|\bTT\.MM\.JJJJ\b|\bXX\.XX\.|\blorem ipsum\b/i;
const VORLAEUFIG=/vorabzug|vorläufig|arbeitsstand|nicht zur ausführung|entwurf/i;

function lesen({texte=[],breite=0,hoehe=0,datei='',kennungen=[],fremd=false}={}){
  const P=PN(),aus={nummer:'',projekt:'',lph:'',planart:'',geschoss:'',lfd:'',index:'',titel:'',massstab:'',datum:'',format:formatAus(breite,hoehe),status:'',vorlaeufig:false,gruppe:'',platzhalter:[],woher:{},widerspruch:[],mitText:false};
  const roh=texte.map(t=>({...t,s:s(t.s).trim()})).filter(t=>t.s),alle=fremd?geteilt(roh):roh,benenne=fremd?fremdName:bezeichnung;
  aus.mitText=alle.length>=8;
  // Der Plankopf steht unten rechts; bei schmalen Blättern und Streifen reicht er weiter. Zuerst die Ecke, dann das ganze Blatt.
  const ecke=alle.filter(t=>t.x>breite*.62&&t.y>hoehe*.45),name=P?.lesen(datei,{kennungen})||{};
  let kopf=null;
  for(const bereich of [ecke,alle]){
    if(!bereich.length)continue;
    const b=bereich.map(t=>({...t,name:benenne(t.s)}));
    if(b.filter(t=>t.name).length<2&&bereich===ecke&&alle.length>ecke.length)continue;
    kopf=b;break;
  }
  if(kopf){
    // Die Nummer: die Zeile zu «Plannummer» oder ein Text, der selbst eine vollständige Plannummer ist.
    const versuche=[];
    for(const b of kopf.filter(t=>t.name==='nummer')){const w=wertZu(b,kopf,'nummer');if(w){const z=zeileMit(w,kopf).map(t=>t.s);versuche.push(z.join(' '),z.join('-'),z.join('_'),w.s)}}
    for(const t of kopf)if(!t.name&&/\b(LP|GR|SC|SN|AN|DT|TH|SO)[-_ .]/.test(t.s)&&/\d/.test(t.s)){const z=zeileMit(t,kopf).map(x=>x.s);versuche.push(z.join(' '),z.join('-'),t.s)}
    for(const v of versuche){const g=P?.lesen(v,{kennungen});if(g?.nummer){for(const k of ['nummer','projekt','lph','planart','geschoss','lfd','gruppe'])aus[k]=g[k];aus.woher.nummer='plankopf';if(g.index){aus.index=g.index;aus.woher.index='plankopf'}break}}
    if(fremd&&!aus.nummer){let n=fremdeNummer(kopf);const m=/^(.{3,}?)[-_ .]([a-z])$/.exec(n);if(m){n=m[1];aus.index=m[2];aus.woher.index='plankopf'}if(n){aus.nummer=n;aus.woher.nummer='plankopf'}}
    const hole=(art,fn)=>{for(const b of kopf.filter(t=>t.name===art)){const w=wertZu(b,kopf,art),x=w?fn(w.s):'';if(x)return x}return ''};
    const ix=hole('index',indexAus);if(ix){aus.index=ix;aus.woher.index='plankopf'}
    const ms=hole('massstab',t=>[...t.matchAll(/1\s?:\s?(\d{1,5})/g)].map(m=>'1:'+m[1]).join(' / '));if(ms){aus.massstab=ms;aus.woher.massstab='plankopf'}
    const daten=kopf.filter(t=>t.name==='datum').map(b=>wertZu(b,kopf,'datum')).filter(Boolean).map(t=>datumAus(t.s)).filter(Boolean).sort();
    if(daten.length){aus.datum=daten.at(-1);aus.woher.datum='plankopf'}
    aus.status=hole('status',t=>t);
    const ti=hole('titel',t=>t.length<90?t:'');if(ti&&!P?.lesen(ti,{kennungen})?.nummer){aus.titel=ti;aus.woher.titel='plankopf'}
    aus.vorlaeufig=kopf.some(t=>VORLAEUFIG.test(t.s));
    aus.platzhalter=[...new Set(kopf.filter(t=>PLATZHALTER.test(t.s)).map(t=>t.s.slice(0,80)))];
  }
  // Was der Plankopf nicht sagt, sagt vielleicht der Dateiname; sagen beide etwas anderes, steht es als Widerspruch da.
  for(const k of ['nummer','index','massstab','titel']){
    const n=s(name[k]);if(!n)continue;
    if(!aus[k]){aus[k]=n;aus.woher[k]='dateiname';if(k==='nummer')for(const q of ['projekt','lph','planart','geschoss','lfd','gruppe'])aus[q]=name[q]}
    else if(k==='index'&&indexRang(n)!==indexRang(aus.index))aus.widerspruch.push({was:'index',plankopf:aus.index,dateiname:n});
    else if(k==='nummer'&&gleicheNummer(n,aus.nummer)===false)aus.widerspruch.push({was:'nummer',plankopf:aus.nummer,dateiname:n});
  }
  if(P?.gruppeAusTitel(aus.titel)==='nachweise')aus.gruppe='nachweise';
  if(!aus.gruppe)aus.gruppe=name.gruppe||P?.gruppeAusTitel(aus.titel)||'sonstige';
  return aus;
}
// Zwei Schreibweisen derselben Nummer: Planart, Geschoss und laufende Nummer entscheiden. null: eine davon ist keine Nummer.
function gleicheNummer(a,b){
  const P=PN(),k=t=>{const g=P?.lesen(t);return g?.nummer?[g.planart.replace('SN','SC'),/^x+$/i.test(g.geschoss)?'':g.geschoss.toUpperCase(),String(+g.lfd)].join('|'):''},x=k(a),y=k(b);
  return x&&y?x===y:null;
}

/* Räume: eine Fläche steht als «12,34 m» mit einer kleinen 2 daneben (oder als «12,34 m²»), der Name darüber, manchmal in
   zwei Zeilen. → [{name,m2,x,y}] nach Name. */
const FLAECHE=/^(?:NF|NRF|NGF|F|A)?\s*[=:]?\s*(\d{1,3}(?:\.\d{3})*,\d{1,2}|\d+[.,]\d{1,2})\s*m(?:²|2)?$/i;
function raeume(texte=[]){
  const t0=texte.map(t=>({...t,s:s(t.s).trim()})).filter(t=>t.s),fl=t0.map(t=>({t,m:FLAECHE.exec(t.s)})).filter(x=>x.m);
  const tx=t0.filter(t=>/[A-Za-zÄÖÜäöü]{2,}/.test(t.s)&&!FLAECHE.test(t.s)&&!/^(NF|NRF|NGF|LRH|RH|BRH|OK|UK)\b/.test(t.s));
  const zahl=x=>/,\d{1,2}$/.test(x)?+x.replace(/\./g,'').replace(',','.'):+x;
  return fl.map(({t:a,m})=>{
    const h=Math.max(a.h||6,5),k=tx.map(t=>({t,dy:a.y-t.y,ov:Math.min(t.x+t.w,a.x+a.w+6)-Math.max(t.x,a.x-6)})).filter(k=>k.dy>h*.5&&k.dy<h*2.4&&k.ov>0).sort((p,q)=>p.dy-q.dy)[0];
    if(!k)return null;
    let name=k.t.s;
    const o=tx.map(t=>({t,dy:k.t.y-t.y,ov:Math.min(t.x+t.w,k.t.x+k.t.w)-Math.max(t.x,k.t.x)})).filter(q=>q.dy>h*.5&&q.dy<h*1.9&&q.ov>0&&Math.abs((q.t.h||h)-(k.t.h||h))<1.5).sort((p,q)=>p.dy-q.dy)[0];
    if(o)name=o.t.s+' '+name;
    return {name:name.replace(/-\s+(?!(?:und|oder|bzw)\b)(?=[a-zäöü])/,'').replace(/\s+/g,' '),m2:zahl(m[1]),x:a.x,y:a.y};
  }).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'de')||a.m2-b.m2);
}
const api={lesen,raeume,indexAus,indexRang,datumAus,formatAus,gleicheNummer,PLATZHALTER,VORLAEUFIG};
root.TBA_PLANKOPF=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
