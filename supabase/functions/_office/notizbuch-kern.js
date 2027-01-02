/* TBA Office · Notizbuch, der Kern (02.01.2027, Claude; Gari: «leer, subrayar y comentar … y que tenga su propio asistente», «empezaríamos de cero»).
   Der reine Teil: aus einem Text werden Absätze mit fester Nummer, aus einer Auswahl wird eine Stelle darin, und eine Stelle findet ihren Platz
   wieder, auch wenn jemand den Text verbessert hat. Dieselben Nummern kennt der Server (_office/notizbuch-kern.js ist eine Kopie): So führt ein
   Verweis von Sofia («[[14]]») auf dem Telefon und am Rechner an dieselbe Stelle. Ohne DOM und ohne Netz. window.TBA_NOTIZBUCH_KERN. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_NOTIZBUCH_KERN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glatt=t=>s(t).replace(/[ \t\u00a0]*\n[ \t\u00a0]*/g,'\n').replace(/[ \t\u00a0]+/g,' ').trim();

/* ---------- Ein Text wird zu Absätzen ---------- */
// Im Satz: *kursiv*, **fett**, [Wort](https://…); mit \ davor bleibt ein Zeichen, was es ist. → {text, spannen:[{v,b,art,href?}]}
const IM_SATZ=/\\([\\*_[\]()#>.-])|\*\*(?=\S)([\s\S]*?\S)\*\*|\*(?=\S)([^*]*?\S)\*|(?<![\p{L}\p{N}])_(?=\S)([^_]*?\S)_(?![\p{L}\p{N}])|\[([^[\]]+)\]\((https?:\/\/[^\s)]+)\)/u;
function innen(roh){
  let text='';const spannen=[];
  const lauf=q=>{
    for(let m;(m=IM_SATZ.exec(q));){
      text+=q.slice(0,m.index);const v=text.length;
      if(m[1])text+=m[1];
      else{const [inhalt,art]=m[2]?[m[2],'fett']:m[3]||m[4]?[m[3]||m[4],'kursiv']:[m[5],'link'];lauf(inhalt);spannen.push({v,b:text.length,art,...(art==='link'?{href:m[6]}:{})})}
      q=q.slice(m.index+m[0].length);
    }
    text+=q;
  };
  lauf(glatt(roh));return {text,spannen};
}
/* Leerzeile trennt Absätze; # bis #### sind Überschriften, > ein Zitat, «- » und «1. » eine Aufzählung, *** ein Trenner. Ein Zeilenende mit zwei
   Leerzeichen oder \ bleibt eines (Verse, Anschriften). → [{nr, art: h2|h3|p|zitat|punkt|trenner, text, spannen, marke?}] */
function absaetze(roh){
  const l=[],dazu=(art,t,mehr)=>{const {text,spannen}=innen(t);if(text||art==='trenner')l.push({nr:l.length,art,text,spannen,...mehr})};
  const umbruch=t=>t.replace(/(?: {2,}|\\)\n/g,'\u0001').replace(/\n/g,' ').replace(/\u0001/g,'\n');
  for(const stueck of s(roh).replace(/\r\n?/g,'\n').replace(/^\ufeff/,'').split(/\n[ \t]*\n+/)){
    let zeilen=stueck.split('\n').filter((z,i,a)=>z.trim()||i&&i<a.length-1);
    while(zeilen.length){
      const z=zeilen[0].trim(),k=/^(#{1,4})\s+(.+?)\s*#*$/.exec(z);
      if(!z){zeilen.shift();continue}
      if(/^(?:[*_-]\s*){3,}$/.test(z)){dazu('trenner','');zeilen.shift();continue}
      if(k){dazu(k[1].length<3?'h2':'h3',k[2]);zeilen.shift();continue}
      if(z.startsWith('>')){const q=[];while(zeilen.length&&zeilen[0].trim().startsWith('>'))q.push(zeilen.shift().trim().replace(/^>\s?/,''));for(const t of q.join('\n').split(/\n\s*\n/))dazu('zitat',umbruch(t));continue}
      const punkt=/^(?:([-*•–])|(\d{1,3}[.)]))\s+(?=\S)/,p=punkt.exec(z);
      if(p&&(p[1]!=='–'||zeilen.length>1&&punkt.test(zeilen[1].trim()))){
        const t=[zeilen.shift().trim().replace(punkt,'')];while(zeilen.length&&!punkt.test(zeilen[0].trim()))t.push(zeilen.shift());dazu('punkt',umbruch(t.join('\n')),{marke:p[2]?p[2].replace(')','.'):'•'});continue;
      }
      const bis=zeilen.findIndex((q,i)=>i&&/^\s*(?:#{1,4}\s|>)/.test(q));dazu('p',umbruch(zeilen.splice(0,bis<0?zeilen.length:bis).join('\n')));
    }
  }
  return l;
}
// Ein gewöhnlicher Text, der nichts auszeichnen will: Sterne und Rauten bleiben stehen, wie sie sind.
const alsText=t=>s(t).replace(/([\\*_[\]])/g,'\\$1').replace(/^(\s*)(#{1,4}\s|>)/gm,'$1\\$2');
const woerter=t=>(s(t).match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)||[]).length,minuten=w=>Math.max(1,Math.round(w/210));
/* Und zurück: aus Absätzen wieder Text mit Auszeichnung, jeder für sich. So kommt eine Übersetzung mit genau denselben Nummern an. */
const SATZ={fett:['**','**'],kursiv:['*','*'],link:['[',']']};
function satzRoh({text,spannen}){
  const l=spannen.map((x,i)=>({...x,i})),auf=n=>l.filter(x=>x.v===n).sort((x,y)=>y.b-x.b||x.i-y.i).map(x=>SATZ[x.art][0]).join(''),zu=n=>l.filter(x=>x.b===n).sort((x,y)=>y.v-x.v||y.i-x.i).map(x=>SATZ[x.art][1]+(x.art==='link'?'('+x.href+')':'')).join('');
  const grenzen=[...new Set([0,text.length,...l.flatMap(x=>[x.v,x.b])])].sort((x,y)=>x-y);return grenzen.map((n,i)=>zu(n)+auf(n)+text.slice(n,grenzen[i+1]??n).replace(/([\\*_[\]])/g,'\\$1')).join('');
}
// Geht eine verschlungene Auszeichnung nicht auf, bleiben die Worte und fällt sie weg.
const alsRoh=bl=>bl.map(b=>{const t=blockRoh(b),[z,mehr]=absaetze(t);return !mehr&&z&&z.art===b.art&&z.text===b.text?t:blockRoh({...b,spannen:[]})}).join('\n\n');
function blockRoh(b){
  if(b.art==='trenner')return '***';let t=satzRoh(b);if(b.art==='zitat')return '> '+t.replace(/\n/g,'  \n> ');t=t.replace(/\n/g,'  \n');if(b.art==='h2'||b.art==='h3')return (b.art==='h2'?'## ':'### ')+t;
  if(b.art==='punkt')return (b.marke==='•'?'-':b.marke)+' '+t;return t.replace(/^(#{1,4}\s|>|-\s)/,'\\$1').replace(/^(\d{1,3})\.(\s)/,'$1\\.$2');
}

/* ---------- Sprachen ---------- */
// Dazwischen wählt, wer liest. Ein Text kann daneben in jeder anderen Sprache geschrieben sein.
const SPRACHEN=Object.freeze({de:'Deutsch',es:'Español',en:'English'});
const MERKWORTE=Object.entries({de:'der die das und ist nicht ein eine zu den mit von auf für sich dem im als auch wie es',es:'el la los las que y en un una no se por con para es del su como lo más al',en:'the of and to in is that it for as with are this not be on by an or from',it:'il lo gli che di e un una per non con del della sono si come le nel più al',fr:'le les des et est une dans que qui pour pas sur au en ce ne un la il sont plus',pt:'os as que e do da em um uma não para com se por dos mais ao na no é'}).map(([k,w])=>[k,new Set(w.split(' '))]);
// So heißt sie auf dem Knopf, in ihrer eigenen Sprache; und so in einem deutschen Satz («auf Spanisch»).
const imSatz=k=>{try{return new Intl.DisplayNames(['de'],{type:'language'}).of(k)}catch{return s(k)}},sprachname=k=>SPRACHEN[k]||imSatz(k);
// In welcher Sprache ein Text geschrieben ist: nach seinen kleinen Wörtern. Zu wenig davon: sonst.
function spracheVon(t,sonst='de'){
  const w=(s(t).slice(0,12000).toLowerCase().match(/\p{L}+/gu)||[]),l=MERKWORTE.map(([k,m])=>[k,w.filter(x=>m.has(x)).length]).sort((x,y)=>y[1]-x[1]);return l[0][1]>=3&&l[0][1]>l[1][1]?l[0][0]:sonst;
}
// Wie weit jemand ist, in Anteilen der Wörter, nicht der Absätze.
function anteil(bl,absatz){let n=0,da=0;for(const b of bl){const w=woerter(b.text);n+=w;if(b.nr<absatz)da+=w}return n?da/n:0}
const gliederung=bl=>bl.filter(b=>b.art==='h2'||b.art==='h3').map(b=>({nr:b.nr,text:b.text,tief:b.art==='h3'}));

/* ---------- Stellen: {a: Absatz, v: von, b: bis} ---------- */
const WORT=/[\p{L}\p{N}]/u,ganz=n=>Number.isInteger(n)&&n>=0;
const gueltig=(l,bl)=>Array.isArray(l)&&l.length>0&&l.every(x=>x&&ganz(x.a)&&ganz(x.v)&&ganz(x.b)&&x.v<x.b&&(!bl||bl[x.a]&&x.b<=bl[x.a].text.length));
const zitat=(l,bl)=>l.map(x=>bl[x.a].text.slice(x.v,x.b)).join('\n\n');
// Eine Auswahl mit der Maus oder dem Finger sitzt selten genau: Ränder ohne Leerzeichen, angeschnittene Wörter ganz.
function zurecht(l,bl){
  const q=(l||[]).filter(x=>x&&bl[x.a]&&bl[x.a].text).map(x=>({a:x.a,v:Math.max(0,x.v),b:Math.min(bl[x.a].text.length,x.b)})).filter(x=>x.v<x.b).sort((x,y)=>x.a-y.a||x.v-y.v);
  const aus=q.map((x,i)=>{
    const t=bl[x.a].text;let {v,b}=x;while(v<b&&/\s/.test(t[v]))v++;while(b>v&&/\s/.test(t[b-1]))b--;if(v>=b)return null;
    if(!i)while(v>0&&WORT.test(t[v-1])&&WORT.test(t[v]))v--;if(i===q.length-1)while(b<t.length&&WORT.test(t[b-1])&&WORT.test(t[b]))b++;return {a:x.a,v,b};
  }).filter(Boolean);
  return aus.some(x=>WORT.test(bl[x.a].text.slice(x.v,x.b)))?aus:[];
}
const trifft=(l,m)=>l.some(x=>m.some(y=>x.a===y.a&&x.v<y.b&&y.v<x.b)),vereint=(l,m)=>{const aus=[];for(const x of [...l,...m].sort((p,q)=>p.a-q.a||p.v-q.v)){const z=aus.at(-1);if(z&&z.a===x.a&&x.v<=z.b)z.b=Math.max(z.b,x.b);else aus.push({...x})}return aus};
/* Wer über eine eigene Markierung hinweg markiert, meint dieselbe Stelle: Aus beiden wird eine, mit allem, was dazu geschrieben steht.
   → {stellen, kommentar, geteilt, id (die bleibt), weg: [ids, die darin aufgehen]} */
function verschmelze(neu,marken){
  let l=neu,da=[];for(let vor=-1;vor!==da.length;){vor=da.length;da=marken.filter(m=>trifft(l,m.stellen));l=da.reduce((x,m)=>vereint(x,m.stellen),l)}
  da.sort((x,y)=>s(x.created_at).localeCompare(s(y.created_at)));
  return {stellen:l,kommentar:da.map(m=>s(m.kommentar).trim()).filter(Boolean).join('\n\n'),geteilt:da.some(m=>m.geteilt),id:da[0]?.id||null,weg:da.slice(1).map(m=>m.id)};
}
/* Der Text hat sich geändert (ein Tippfehler, ein Absatz dazu): Die Stelle sucht ihre Worte, zuerst nebenan. null, wenn es sie nicht mehr gibt. */
function verankert(marke,bl){
  const teile=s(marke.zitat).split('\n\n');if(!Array.isArray(marke.stellen)||teile.length!==marke.stellen.length)return gueltig(marke.stellen,bl)?marke.stellen:null;
  const aus=[];
  for(const [i,x] of marke.stellen.entries()){
    const t=teile[i],b=bl[x.a];if(b&&b.text.slice(x.v,x.b)===t){aus.push(x);continue}
    let fund=null;for(const q of [...bl].sort((p,r)=>Math.abs(p.nr-x.a)-Math.abs(r.nr-x.a))){let n=-1,nah=-1;while((n=q.text.indexOf(t,n+1))>=0)if(nah<0||Math.abs(n-x.v)<Math.abs(nah-x.v))nah=n;if(nah>=0&&t){fund={a:q.nr,v:nah,b:nah+t.length};break}}
    if(!fund)return null;aus.push(fund);
  }
  return aus;
}

/* ---------- Ein Absatz als HTML, mit Auszeichnung und Markierungen ---------- */
/* marken: [{id, stellen, eigen, mit (es steht etwas dazu)}]. Jeder Textknoten zusammen ergibt genau block.text: Darauf verlässt sich die Auswahl. */
function html(block,marken=[]){
  const t=block.text,m=marken.flatMap(k=>(k.stellen||[]).filter(x=>x.a===block.nr).map(x=>({v:x.v,b:Math.min(x.b,t.length),k}))),grenzen=[...new Set([0,t.length,...block.spannen.flatMap(x=>[x.v,x.b]),...m.flatMap(x=>[x.v,x.b])])].filter(n=>n>=0&&n<=t.length).sort((x,y)=>x-y);
  let aus='';
  for(let i=0;i<grenzen.length-1;i++){
    const v=grenzen[i],b=grenzen[i+1],hier=x=>x.v<=v&&x.b>=b,stil=block.spannen.filter(hier),da=m.filter(hier);let h=esc(t.slice(v,b));if(!h)continue;
    if(stil.some(x=>x.art==='kursiv'))h='<em>'+h+'</em>';if(stil.some(x=>x.art==='fett'))h='<strong>'+h+'</strong>';const w=stil.find(x=>x.art==='link');if(w)h='<a href="'+esc(w.href)+'" target="_blank" rel="noopener noreferrer">'+h+'</a>';
    if(da.length){const eigen=da.some(x=>x.k.eigen!==false),k=['nb-marke',eigen?'':'andere',da.some(x=>x.k.mit)?'mit':'',da.some(x=>x.k.gewaehlt)?'gewaehlt':''].filter(Boolean).join(' ');h='<mark class="'+k+'" data-marken="'+esc([...new Set(da.sort((x,y)=>(y.k.eigen!==false)-(x.k.eigen!==false)).map(x=>x.k.id))].join(' '))+'">'+h+'</mark>'}
    aus+=h;
  }
  return aus;
}

/* ---------- Was Sofia antwortet ---------- */
const BEZUG=/\[\[\s*(\d{1,5})(?:\s*(?:[-–,]|bis)\s*(\d{1,5}))?\s*\]\]/g;
// Welche Absätze sie nennt; im Text zählt sie ab eins.
const DINGBEZUG=/\{\{\s*([0-9a-f]{8})[0-9a-f-]*\s*\}\}/gi,dingbezuege=t=>[...new Set([...s(t).matchAll(DINGBEZUG)].map(m=>m[1].toLowerCase()))];
const bezuege=(t,anzahl)=>[...new Set([...s(t).matchAll(BEZUG)].flatMap(m=>[m[1],m[2]]).filter(Boolean).map(Number).filter(n=>n>=1&&n<=anzahl))];
// dinge(kürzel) → {titel, bild?} oder null: Wovon sie mit «{{a1b2c3d4}}» spricht, liegt unter dem Absatz, zum Ansehen und Antippen. Was es nicht gibt, verschwindet.
function antwortHtml(t,anzahl=0,dinge=()=>null){
  let da=[];const ding=(q,k)=>{k=k.toLowerCase();if(!da.some(x=>x[0]===k)){const d=dinge(k);if(d)da.push([k,d])}return ''},lege=()=>{const h=da.map(([k,d])=>'<button type="button" class="nb-dingbezug'+(d.bild!==undefined?' bild':'')+'" data-ding="'+esc(k)+'">'+(d.bild?'<img src="'+esc(d.bild)+'" alt="">':d.bild!==undefined?'<i></i>':'')+'<span>'+esc(d.titel)+'</span></button>').join('');da=[];return h?'<div class="nb-bezuege">'+h+'</div>':''};
  let aus='',liste='';const zu=()=>{if(liste)aus+='</'+liste+'>';liste=''};
  for(const b of absaetze(s(t).replace(/\{\{[^{}]*\}?$/,'').replace(/\{\{/g,'\u0004').replace(/\}\}/g,'\u0005').replace(/\[\[/g,'\u0002').replace(/\]\]/g,'\u0003').replace(/^(\s*[-*•].+|\s*\d{1,3}[.)]\s.+)\n(?=\s*(?:[-*•]|\d{1,3}[.)])\s)/gm,'$1\n\n'))){
    const h=html(b).replace(/\u0002\s*(\d{1,5})(?:\s*(?:[-–,]|bis)\s*(\d{1,5}))?\s*\u0003/g,(q,x,y)=>+x>=1&&+x<=anzahl?'<button type="button" class="nb-bezug" data-absatz="'+(+x-1)+'">Absatz '+x+(y&&+y<=anzahl&&+y!==+x?'–'+y:'')+'</button>':'').replace(/\u0004\s*([0-9a-f]{8})[0-9a-f-]*\s*\u0005/gi,ding).replace(/[\u0002-\u0005]/g,'').replace(/\(\s*[,;]?\s*\)/g,'').replace(/ {2,}/g,' ').replace(/ +([.,;:!?]|$)/g,'$1');
    if(b.art==='punkt'){const art=b.marke==='•'?'ul':'ol';if(liste!==art){zu();aus+='<'+art+'>';liste=art}aus+='<li>'+h+lege()+'</li>';continue}
    zu();aus+=b.art==='trenner'?'':b.art==='zitat'?'<blockquote>'+h+'</blockquote>':b.art==='h2'||b.art==='h3'?'<p><strong>'+h+'</strong></p>':'<p>'+h+'</p>';aus+=lege();
  }
  zu();return aus;
}
/* Ein langes Buch geht nicht ganz mit: die Gliederung, was um die Stelle herum steht, und wo Worte der Frage vorkommen. → {bloecke, ganz} */
const FUELL=new Set([...'aber alle allem allen alles auch auf aus bei bin bis bist dann dass dem den denn der des die dies diese diesem diesen dieser dieses doch dort durch ein eine einem einen einer eines euch für gegen hab habe haben hat hatte hier ich ihm ihn ihr ihre immer ist jede jeder kann kein keine könnte man mehr mein meine mich mir mit muss nach nicht noch nur oder schon sehr sein seine sich sie sind soll über und uns unter vom von vor war warum was weil wenn wer werden wie wird wohl würde zum zur text autor absatz stelle que qué como cómo para por los las una uno con del esto este esta son sus the and what how why does this that with from'.split(' '),'dein','deine','dich','dir']);
function auswahl(bl,{absatz=0,frage='',hoechstens=60000}={}){
  const g=b=>b.text.length+12,alles=bl.reduce((n,b)=>n+g(b),0);if(alles<=hoechstens)return {bloecke:bl,ganz:true};
  const nimm=new Set(),frei={n:hoechstens},dazu=b=>{if(!b||nimm.has(b.nr)||g(b)>frei.n)return false;nimm.add(b.nr);frei.n-=g(b);return true};
  let kopf=Math.min(hoechstens*.15,6000);for(const b of bl)if((b.art==='h2'||b.art==='h3')&&kopf>0){kopf-=g(b);dazu(b)}
  const nah=frei.n*.6;let weit=0;for(let i=0;i<bl.length&&weit<nah;i++)for(const n of i?[absatz-i,absatz+i]:[absatz])if(bl[n]&&weit<nah&&dazu(bl[n]))weit+=g(bl[n]);
  const worte=[...new Set((s(frage).toLocaleLowerCase('de').match(/\p{L}{3,}/gu)||[]).filter(w=>!FUELL.has(w)))].map(w=>w.length>6?w.slice(0,-2):w);
  if(worte.length)for(const {b} of bl.map(b=>{const t=b.text.toLocaleLowerCase('de');return {b,n:worte.filter(w=>t.includes(w)).length}}).filter(x=>x.n).sort((x,y)=>y.n-x.n||x.b.nr-y.b.nr))dazu(b);
  for(const b of bl)if(!dazu(b)&&frei.n<200)break;
  return {bloecke:bl.filter(b=>nimm.has(b.nr)),ganz:false};
}

/* ---------- Das Buch: was wann dazukam ---------- */
const ZONE='Europe/Berlin',tagVon=(t,zone=ZONE)=>new Date(t).toLocaleDateString('sv-SE',{timeZone:zone});
function tagName(tag,heute=tagVon(Date.now())){
  const d=new Date(tag+'T12:00:00Z'),n=Math.round((new Date(heute+'T12:00:00Z')-d)/864e5),lang=d.toLocaleDateString('de-DE',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',...(tag.slice(0,4)===heute.slice(0,4)?{}:{year:'numeric'})});
  return n===0?'Heute, '+lang:n===1?'Gestern, '+lang:lang;
}
// dinge: [{am, …}] → [{tag, dinge}], das Neueste zuerst
function nachTagen(dinge,zone=ZONE){const je=new Map();for(const x of [...dinge].sort((p,q)=>s(q.am).localeCompare(s(p.am)))){const t=tagVon(x.am,zone);if(!je.has(t))je.set(t,[]);je.get(t).push(x)}return [...je].map(([tag,l])=>({tag,dinge:l}))}
const suchwort=q=>s(q).toLocaleLowerCase('de').split(/\s+/).filter(Boolean),findet=(t,q)=>{const k=s(t).toLocaleLowerCase('de');return suchwort(q).every(w=>k.includes(w))};

// Ein Link, allein oder mit ein paar Worten dazu: «schau mal https://…». Ein langer Gedanke, in dem einer vorkommt, bleibt ein Gedanke. → {url, worte} oder null
function linkAus(t){
  const roh=s(t).trim(),m=/(?:^|\s)(https?:\/\/[^\s<>"']+)/i.exec(roh);if(!m)return null;const url=m[1].replace(/[).,;:!?»]+$/,'');try{new URL(url)}catch{return null}
  const worte=roh.replace(url,' ').replace(/[ \t]+/g,' ').replace(/ ([.,;:!?)])/g,'$1').replace(/^[\s.,;:!?)»]+$/,'').trim();return worte.length<=300&&!/https?:\/\//i.test(worte)?{url,worte}:null;
}
/* Bilder in Zeilen, jede gleich hoch und so breit wie die Seite: Umbrochen wird, wo alle Zeilen zusammen dem Maß am nächsten kommen, nicht wo die erste voll ist.
   l: [{r: Breite durch Höhe}] → [{l, b: höchste Breite der Zeile oder 0, wenn sie ganz füllt}] */
function zeilen(l,breite,mass,luecke=6){
  const n=l.length,best=Array(n+1).fill(Infinity),von=Array(n+1).fill(0),hoch=(i,j)=>(breite-luecke*(j-i-1))/l.slice(i,j).reduce((a,x)=>a+x.r,0),GRENZE=1.7;best[0]=0;
  for(let j=1;j<=n;j++)for(let i=j-1;i>=0&&j-i<=12;i--){const h=hoch(i,j)/mass,k=best[i]+(h>GRENZE?j===n?.5:2+Math.log(h)**2:Math.log(h)**2);if(k<best[j]-1e-9){best[j]=k;von[j]=i}}
  const aus=[];for(let j=n;j>0;j=von[j]){const i=von[j],h=hoch(i,j);aus.unshift({l:l.slice(i,j),b:h>mass*GRENZE?Math.round(l.slice(i,j).reduce((a,x)=>a+x.r,0)*mass*GRENZE+luecke*(j-i-1)):0})}return aus;
}
// Nebeneinander in Säulen, das Neueste oben links: Jedes kommt dorthin, wo am meisten Platz ist. hoehe(ding) in Breiten einer Säule.
function saeulen(l,n,hoehe){const aus=Array.from({length:Math.max(1,n)},()=>({h:0,l:[]}));for(const d of l){const z=aus.reduce((a,b)=>b.h<a.h-.001?b:a);z.l.push(d);z.h+=hoehe(d)+.06}return aus.map(x=>x.l)}
/* Was zueinander gehört, ohne KI: gemeinsame Themen und gemeinsame Worte; ein seltenes Wort zählt mehr als eines, das überall steht.
   l: [{id, worte, themen: [id]}] → [id], das Ähnlichste zuerst */
function aehnlich(id,l,n=6){
  const w=x=>new Set((s(x.worte).toLocaleLowerCase('de').match(/\p{L}{4,}/gu)||[]).filter(y=>!FUELL.has(y))),je=new Map(l.map(x=>[x.id,w(x)])),oft=new Map(),hier=l.find(x=>x.id===id);if(!hier)return [];
  for(const m of je.values())for(const x of m)oft.set(x,(oft.get(x)||0)+1);const mein=je.get(id),gewicht=x=>Math.log(1+l.length/oft.get(x))/Math.log(1+l.length/2);
  return l.filter(x=>x.id!==id).map(x=>{const m=je.get(x.id),g=[...mein].filter(y=>m.has(y)),th=(x.themen||[]).filter(t=>hier.themen?.includes(t)).length;return {id:x.id,w:th+g.reduce((a,y)=>a+gewicht(y),0)/Math.sqrt(8+Math.min(m.size,mein.size)),ok:th||g.length>1}}).filter(x=>x.ok&&x.w>.3).sort((a,b)=>b.w-a.w).slice(0,n).map(x=>x.id);
}

/* ---------- Aus einem PDF oder Word-Dokument wird Lesetext ---------- */
/* seiten: [{breite,hoehe,zeilen:[{t,x,y,b,h}]}], y von oben, h die Schrifthöhe. Kopf- und Fußzeilen und Seitenzahlen fallen weg, Zeilen werden
   Absätze, getrennte Wörter wieder eins, Größeres wird Überschrift, Anmerkungen in kleiner Schrift kommen ans Ende. */
function ausPdf(seiten){
  const alle=seiten.flatMap((p,i)=>p.zeilen.map(z=>({...z,p:i,breite:p.breite,hoehe:p.hoehe}))).filter(z=>s(z.t).trim());if(!alle.length)return '';
  const je=new Map();for(const z of alle){const h=Math.round(z.h*2)/2;je.set(h,(je.get(h)||0)+z.t.length)}const mass=[...je].sort((x,y)=>y[1]-x[1])[0][0];
  const rand=z=>z.y<z.hoehe*.1||z.y>z.hoehe*.9,form=z=>z.t.toLowerCase().replace(/\d+/g,'#').replace(/\s+/g,' ').trim(),oft=new Map();for(const z of alle)if(rand(z)){const k=form(z);oft.set(k,(oft.get(k)||new Set()).add(z.p))}
  const weg=z=>rand(z)&&(/^[\s–—-]*(?:seite\s*)?(?:\d{1,4}|[ivxlc]{1,7})(?:\s*(?:\/|von|of)\s*\d{1,4})?[\s–—-]*$/i.test(z.t.trim())||(oft.get(form(z))?.size||0)>=Math.max(3,Math.min(4,seiten.length*.3)));
  const text=alle.filter(z=>!weg(z)),klein=z=>z.h<mass*.88&&z.y>z.hoehe*.55,haupt=[],noten=[];
  const spalte=text.filter(z=>Math.abs(z.h-mass)<1).map(z=>z.b).sort((x,y)=>x-y).at(-1-Math.floor(text.length*.1))||0;
  const fuege=(ziel,z)=>{
    const a=ziel.at(-1),v=a?.l,kopf=z.h>mass*1.16&&z.t.length<140,links=Math.min(...text.filter(q=>q.p===z.p&&Math.abs(q.x-z.x)<z.breite*.2).map(q=>q.x));let neu=!a||a.kopf!==kopf;
    if(!neu&&v){const naechste=z.p===v.p&&z.y>v.y,luecke=naechste?z.y-v.y:0,enge=a.enge||mass*1.25,kurz=v.b<Math.max(a.breit||0,a.kopf?0:spalte)*.82,ende=/[.!?:»“"…)]\s*$/.test(v.t);
      neu=naechste?luecke>Math.max(enge*1.45,mass*1.9)||ende&&(kurz||z.x-links>mass*.9)||!kopf&&kurz&&z.x-links>mass*.9:ende&&(kurz||z.x-links>mass*.9);if(!neu&&naechste)a.enge=Math.min(a.enge||Infinity,luecke)}
    if(neu)ziel.push({kopf,t:z.t.trim(),l:z,breit:z.b});
    else{a.t=/[\p{L}]-$/u.test(a.t)&&/^\p{Ll}/u.test(z.t)&&!/^(?:und|oder|bzw|sowie|bis)\b/.test(z.t)?a.t.slice(0,-1)+z.t.trim():a.t+' '+z.t.trim();a.l=z;a.breit=Math.max(a.breit,z.b)}
  };
  for(const z of text)fuege(klein(z)?noten:haupt,z);
  const satz=a=>(a.kopf?'## ':'')+alsText(a.t.replace(/\s+/g,' '));return [...haupt.map(satz),...(noten.length?['## Anmerkungen',...noten.map(satz)]:[])].join('\n\n');
}
// Word: die Absätze aus word/document.xml, mit Überschriften, Aufzählungen, kursiv und fett
function ausWord(xml){
  const klar=t=>t.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,(q,k)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k]||String.fromCodePoint(k[1]==='x'?parseInt(k.slice(2),16):+k.slice(1)))),l=[];
  for(const p of s(xml).match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[]){
    const laeufe=[];for(const r of p.match(/<w:r[ >][\s\S]*?<\/w:r>/g)||[]){
      const q=(r.match(/<w:t[^>]*>[^<]*<\/w:t>|<w:br\s*\/>|<w:tab\s*\/>/g)||[]).map(x=>x.startsWith('<w:br')?'\\\n':x.startsWith('<w:tab')?' ':alsText(klar(x.replace(/<[^>]+>/g,'')))).join('');if(!q)continue;
      const an=k=>new RegExp('<w:'+k+'(?:\\s*/>|\\s+w:val="(?:1|true|on)")').test(r),zier=an('b')?'**':an('i')?'*':'',v=laeufe.at(-1);if(v&&(v.zier===zier||!q.trim()))v.q+=q;else laeufe.push({zier,q});
    }
    const t=laeufe.map(({zier,q})=>zier&&q.trim()?q.replace(/^(\s*)([\s\S]*?)(\s*)$/,(z,v,m,n)=>v+zier+m+zier+n):q).join('').trim();if(!t)continue;const stil=(/<w:pStyle w:val="([^"]+)"/.exec(p)||[])[1]||'',kopf=/^(?:heading|berschrift|titel|title|Überschrift)\s*(\d)?/i.exec(stil);
    l.push((kopf?(+kopf[1]>2?'### ':'## '):/<w:numPr>/.test(p)?'- ':/quote|zitat/i.test(stil)?'> ':'')+(kopf?t.replace(/\*\*/g,''):t));
  }
  return l.join('\n\n');
}
return Object.freeze({SPRACHEN,sprachname,imSatz,spracheVon,absaetze,innen,alsText,satzRoh,alsRoh,woerter,minuten,anteil,gliederung,gueltig,zitat,zurecht,trifft,verschmelze,verankert,html,bezuege,dingbezuege,antwortHtml,auswahl,tagVon,tagName,nachTagen,findet,suchwort,linkAus,zeilen,saeulen,aehnlich,ausPdf,ausWord,esc});
});
