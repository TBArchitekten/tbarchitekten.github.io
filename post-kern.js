/* TBA Office · Post auspacken (22.12.2026, Claude, Auftrag Edgar Martínez; zu «recibir»: ohne eigenes Postfach und ohne IT). Eine E-Mail
   lässt sich aus Outlook auf die Seite ziehen: .msg (Outlook) oder .eml (alle anderen). Hier wird daraus: wer schreibt, wann, worüber, der
   Text und die Anhänge. ZIP wird mit ausgepackt, auch eine E-Mail in der E-Mail. Alles bleibt auf dem eigenen Rechner.
   Ohne DOM: im Browser window.TBA_POST, in Node module.exports (Tests). */
(root=>{
'use strict';
const s=v=>v===undefined||v===null?'':String(v),zeichen=(b,satz='utf-8')=>{let t=s(satz).trim().toLowerCase().replace(/^"|"$/g,'')||'utf-8';if(/^(us-ascii|ascii|iso-8859-1|latin1)$/.test(t))t='windows-1252';try{return new TextDecoder(t).decode(b)}catch{return new TextDecoder('windows-1252').decode(b)}};
const endung=n=>(/\.([a-z0-9]{1,5})$/i.exec(s(n))||[])[1]?.toLowerCase()||'';
const CFB=[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1],istCfb=b=>CFB.every((x,i)=>b[i]===x),istZip=b=>b[0]===0x50&&b[1]===0x4b&&(b[2]===3&&b[3]===4||b[2]===5&&b[3]===6);
// Was es ist, sagt der Inhalt; die Endung nur, wo der Inhalt nichts Eigenes hat. Office-Dateien (docx, xlsx) sind auch ZIP und bleiben ganz.
function art(name,b){const e=endung(name);if(e==='msg'&&istCfb(b))return 'msg';if(e==='eml')return 'eml';if(e==='zip'&&istZip(b))return 'zip';return ''}
const tagVon=d=>{if(!(d instanceof Date)||isNaN(d))return ['',''];const p=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(d);return [p.slice(0,10),p.slice(11,16)]};
// HTML zu Text: Absätze bleiben, Zitate und Signaturen auch; Skripte und Formate fallen weg.
function ausHtml(h){
  const Z={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',ndash:'–',mdash:'—',euro:'€',sup2:'²',bdquo:'„',ldquo:'“',rdquo:'”',laquo:'«',raquo:'»',hellip:'…',bull:'•',eacute:'é'};
  return s(h).replace(/<(style|script|head|title)\b[\s\S]*?<\/\1>/gi,'').replace(/<!--[\s\S]*?-->/g,'').replace(/\s+/g,' ').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|tr|li|h\d|table|blockquote)>/gi,'\n').replace(/<[^>]*>/g,'')
    .replace(/&(#x?[0-9a-f]+|[a-z0-9]+);/gi,(g,n)=>n[0]==='#'?String.fromCodePoint(Math.min(0x10ffff,n[1]==='x'||n[1]==='X'?parseInt(n.slice(2),16):parseInt(n.slice(1),10))||32):Z[n]??g).replace(/[ \t]*\n[ \t]*/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

// ---------- .eml ----------
const base64=t=>{const r=atob(t.replace(/[^A-Za-z0-9+/=]/g,'').replace(/=+$/,'')),b=new Uint8Array(r.length);for(let i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return b};
const roh=t=>{const b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i)&255;return b};
const quoted=(t,kopf=false)=>roh((kopf?t.replace(/_/g,' '):t.replace(/=\r?\n/g,'')).replace(/=([0-9A-Fa-f]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16))));
// «=?utf-8?Q?L=C3=BCftung?=» in Kopfzeilen; steht dort rohes UTF-8, gilt es.
function kopfText(t){
  const x=s(t).replace(/(=\?[^?]+\?[bq]\?[^?]*\?=)\s+(?==\?)/gi,'$1').replace(/=\?([^?*]+)(?:\*[^?]*)?\?([bq])\?([^?]*)\?=/gi,(g,satz,k,w)=>{try{return zeichen(k.toLowerCase()==='b'?base64(w):quoted(w,true),satz)}catch{return g}});
  return /[\u0080-\u00ff]/.test(x)&&!/[^\u0000-\u00ff]/.test(x)?(()=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(roh(x))}catch{return x}})():x;
}
// Werte einer Kopfzeile: «attachment; filename*=UTF-8''L%C3%BCftung.pdf; size=12»; lange Namen kommen in Stücken (filename*0*=…).
function werte(t){
  const o={},teile=[...s(t).matchAll(/;\s*([\w-]+)(\*\d+)?(\*)?\s*=\s*("(?:[^"\\]|\\.)*"|[^;]*)/g)],stuecke=new Map();o['']=s(t).split(';')[0].trim().toLowerCase();
  for(const [,k0,nr,kodiert,w0] of teile){const k=k0.toLowerCase(),w=w0.trim().replace(/^"|"$/g,'').replace(/\\(.)/g,'$1');if(nr){const l=stuecke.get(k)||[];l[+nr.slice(1)]=[w,!!kodiert];stuecke.set(k,l)}else if(kodiert){const m=/^([^']*)'[^']*'(.*)$/.exec(w);try{o[k]=m?zeichen(roh(m[2].replace(/%([0-9A-Fa-f]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)))),m[1]||'utf-8'):w}catch{o[k]=w}}else o[k]??=kopfText(w)}
  for(const [k,l] of stuecke){let satz='utf-8',r='';l.forEach((x,i)=>{if(!x)return;let [w,kod]=x;if(i===0&&kod){const m=/^([^']*)'[^']*'(.*)$/.exec(w);if(m){satz=m[1]||satz;w=m[2]}}r+=kod?w.replace(/%([0-9A-Fa-f]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16))):w});o[k]=l.some(x=>x?.[1])?zeichen(roh(r),satz):kopfText(r)}
  return o;
}
function kopfzeilen(t){const m=new Map();for(const z of t.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/)){const i=z.indexOf(':');if(i>0){const k=z.slice(0,i).trim().toLowerCase();if(!m.has(k))m.set(k,z.slice(i+1).trim())}}return m}
// «"Müller, Ute" <ute@buero.de>» → {name,email}
function person(t){const x=kopfText(t).trim(),m=/^(.*?)<([^<>\s]+@[^<>\s]+)>/.exec(x),e=m?m[2]:(/[^\s<>,;"]+@[^\s<>,;"]+/.exec(x)||[''])[0];return {name:(m?m[1]:x.replace(e,'')).trim().replace(/^["']+|["',]+$/g,'').trim(),email:e.toLowerCase()}}
const personen=t=>s(t).split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(person).filter(p=>p.email||p.name);
function teil(t,o,tiefe=0){
  const i=t.search(/\r?\n\r?\n/),k=kopfzeilen(i<0?t:t.slice(0,i)),rumpf=i<0?'':t.slice(i).replace(/^\r?\n\r?\n/,''),ct=werte(k.get('content-type')||'text/plain'),cd=werte(k.get('content-disposition')),typ=ct[''],wie=s(k.get('content-transfer-encoding')).trim().toLowerCase();
  if(typ.startsWith('multipart/')&&ct.boundary&&tiefe<12){const g=ct.boundary.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),l=rumpf.split(new RegExp('(?:^|\\r?\\n)--'+g+'(?:--)?[ \\t]*(?=\\r?\\n|$)'));for(const p of l.slice(1))if(p.trim())teil(p.replace(/^\r?\n/,''),o,tiefe+1);return k}
  const name=cd.filename||ct.name||'',b=()=>wie==='base64'?base64(rumpf):wie==='quoted-printable'?quoted(rumpf):roh(rumpf);
  if(typ==='message/rfc822'){o.anhaenge.push({name:(name||'E-Mail').replace(/\.eml$/i,'')+'.eml',typ,bytes:b(),inline:false});return k}
  if(!name&&/^text\/(plain|html)$/.test(typ)&&cd['']!=='attachment'){const x=zeichen(b(),ct.charset||'utf-8');if(typ==='text/plain')o.text+=(o.text?'\n':'')+x;else o.html+=x;return k}
  if(name||!typ.startsWith('text/')&&!typ.startsWith('multipart/'))o.anhaenge.push({name:name||'Anhang'+(typ==='application/pdf'?'.pdf':''),typ,bytes:b(),inline:cd['']!=='attachment'&&k.has('content-id')});
  return k;
}
function eml(bytes){
  // Bytes und Zeichen sind hier eins zu eins; umgesetzt wird erst je Teil, mit dessen eigenem Zeichensatz.
  let t='';for(let i=0;i<bytes.length;i+=32768)t+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));const o={text:'',html:'',anhaenge:[]},k=teil(t.replace(/^\s+/,''),o),d=k.get('date')?new Date(k.get('date').replace(/\s*\([^)]*\)\s*$/,'')):null,[datum,zeit]=tagVon(d);
  return {von:person(k.get('from')||''),an:personen(k.get('to')||''),datum,zeit,betreff:kopfText(k.get('subject')||''),text:(o.text.trim()||ausHtml(o.html)).replace(/\r\n/g,'\n').trim(),anhaenge:o.anhaenge};
}

// ---------- .msg: eine Verbunddatei (MS-CFB) mit den Feldern einer Outlook-Nachricht (MS-OXMSG) ----------
function verbund(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),gr=1<<v.getUint16(30,true),kl=1<<v.getUint16(32,true),grenze=v.getUint32(56,true),ENDE=0xfffffffa,n=Math.floor(b.length/gr),ab=i=>(i+1)*gr;
  const difat=[];for(let i=0;i<109;i++)difat.push(v.getUint32(76+i*4,true));for(let i=v.getUint32(68,true),z=0;i<ENDE&&z<4000&&ab(i)+gr<=b.length;z++){for(let k=0;k<gr/4-1;k++)difat.push(v.getUint32(ab(i)+k*4,true));i=v.getUint32(ab(i)+gr-4,true)}
  const fat=[];for(const f of difat)if(f<ENDE&&ab(f)+gr<=b.length)for(let k=0;k<gr/4;k++)fat.push(v.getUint32(ab(f)+k*4,true));
  const kette=i=>{const l=[];for(let z=0;i<ENDE&&i<=n&&z<=n;z++){l.push(i);i=fat[i]??ENDE}return l};
  const lese=(start,laenge)=>{const l=kette(start),r=new Uint8Array(l.length*gr);l.forEach((k,i)=>r.set(b.subarray(ab(k),Math.min(b.length,ab(k)+gr)),i*gr));return laenge===undefined?r:r.subarray(0,Math.min(r.length,laenge))};
  const dir=lese(v.getUint32(48,true)),dv=new DataView(dir.buffer,dir.byteOffset,dir.byteLength),e=[];for(let i=0;i+128<=dir.length;i+=128){const l=dv.getUint16(i+64,true);e.push({name:new TextDecoder('utf-16le').decode(dir.subarray(i,i+Math.max(0,l-2))),art:dir[i+66],links:dv.getUint32(i+68,true),rechts:dv.getUint32(i+72,true),kind:dv.getUint32(i+76,true),start:dv.getUint32(i+116,true),laenge:dv.getUint32(i+120,true)})}
  const wurzel=e[0]||{},mini=wurzel.laenge?lese(wurzel.start,wurzel.laenge):new Uint8Array(0),mf=v.getUint32(60,true)<ENDE?lese(v.getUint32(60,true)):new Uint8Array(0),mv=new DataView(mf.buffer,mf.byteOffset,mf.byteLength);
  const strom=x=>{if(x.laenge>=grenze)return lese(x.start,x.laenge);const r=new Uint8Array(x.laenge);let i=x.start,o=0;for(let z=0;i<ENDE&&o<x.laenge&&z<1e6;z++){r.set(mini.subarray(i*kl,Math.min(mini.length,i*kl+Math.min(kl,x.laenge-o))),o);o+=kl;i=i*4+4<=mf.length?mv.getUint32(i*4,true):ENDE}return r};
  const kinder=x=>{const l=[],gesehen=new Set(),geh=i=>{if(i>=e.length||gesehen.has(i))return;gesehen.add(i);geh(e[i].links);l.push(e[i]);geh(e[i].rechts)};geh(x.kind);return l};
  return {wurzel,kinder,strom};
}
const TAG=(id,typ)=>'__substg1.0_'+id+typ;
function nachricht(c,ast,kopf=32){
  const kinder=c.kinder(ast),je=new Map(kinder.map(k=>[k.name.toUpperCase(),k])),strom=n=>{const k=je.get(n.toUpperCase());return k&&k.art===2?c.strom(k):null},fest=new Map(),p=strom('__properties_version1.0');
  if(p){const v=new DataView(p.buffer,p.byteOffset,p.byteLength);for(let i=kopf;i+16<=p.length;i+=16)fest.set(v.getUint16(i+2,true),{typ:v.getUint16(i,true),lo:v.getUint32(i+8,true),hi:v.getUint32(i+12,true)})}
  const satz=(x=>x&&x!==1200?x===65001?'utf-8':x===20127?'windows-1252':'windows-'+x:'windows-1252')(fest.get(0x3ffd)?.lo||fest.get(0x3fde)?.lo),text=id=>{const u=strom(TAG(id,'001F'));if(u)return new TextDecoder('utf-16le').decode(u).replace(/\0+$/,'');const a=strom(TAG(id,'001E'));return a?zeichen(a,satz).replace(/\0+$/,''):''},zeitVon=id=>{const f=fest.get(id);return f&&f.typ===0x40&&(f.hi||f.lo)?new Date((f.hi*4294967296+f.lo)/1e4-11644473600000):null};
  return {kinder,text,strom,fest,zeitVon,satz};
}
function msg(bytes){
  const c=verbund(bytes),lies=(ast,kopf,tiefe)=>{
    const m=nachricht(c,ast,kopf),h=kopfzeilen(m.text('007D')),kf=person(h.get('from')||''),mail=[m.text('5D01'),m.text('5D02'),m.text('0C1F'),m.text('0065'),kf.email].find(x=>/^[^\s/]+@[^\s/]+$/.test(x))||'',[datum,zeit]=tagVon(m.zeitVon(0x0e06)||m.zeitVon(0x0039)||(h.get('date')?new Date(h.get('date')):null)||m.zeitVon(0x3007));
    const htm=m.strom(TAG('1013','0102')),anhaenge=[];
    for(const k of m.kinder.filter(k=>k.art===1&&/^__attach_version1\.0_/i.test(k.name))){
      const a=nachricht(c,k,8),name=a.text('3707')||a.text('3704')||a.text('3001'),daten=a.strom(TAG('3701','0102')),innen=a.kinder.find(x=>x.art===1&&x.name.toUpperCase()===TAG('3701','000D').toUpperCase());
      if(innen&&tiefe<3){const x=lies(innen,24,tiefe+1);if(x.betreff||x.anhaenge.length||x.text)anhaenge.push({name:(name||x.betreff||'E-Mail').replace(/[\\/:*?"<>|]+/g,' ').trim(),typ:'message/rfc822',mail:x,inline:false})}
      else if(daten)anhaenge.push({name:name||'Anhang',typ:a.text('370E'),bytes:daten,inline:!!a.fest.get(0x7ffe)?.lo||!!a.text('3712')&&/^image\//.test(a.text('370E')||'image/')&&/\.(png|jpe?g|gif|bmp)$/i.test(name)});
    }
    const an=m.kinder.filter(k=>k.art===1&&/^__recip_version1\.0_/i.test(k.name)).map(k=>{const r=nachricht(c,k,8);return {name:r.text('3001'),email:[r.text('39FE'),r.text('3003')].find(x=>/@/.test(x)&&!/^\//.test(x))?.toLowerCase()||''}});
    return {von:{name:m.text('0C1A')||m.text('0042')||kf.name,email:mail.toLowerCase()},an,datum,zeit,betreff:m.text('0037'),text:(m.text('1000').trim()||ausHtml(htm?zeichen(htm,/charset=["']?utf-8/i.test(zeichen(htm.subarray(0,2000)))?'utf-8':m.satz):m.text('1013'))).replace(/\r\n/g,'\n').trim(),anhaenge};
  };
  return lies(c.wurzel,32,0);
}

// ---------- ZIP ----------
const CP437='ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';
async function zip(b,{hoechstens=6e8}={}){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('Das ZIP ist unvollständig.');
  const n=v.getUint16(e+10,true),l=[];let o=v.getUint32(e+16,true),summe=0;
  for(let i=0;i<n&&o+46<=b.length&&v.getUint32(o,true)===0x02014b50;i++){
    const fl=v.getUint16(o+8,true),wie=v.getUint16(o+10,true),gepackt=v.getUint32(o+20,true),ganz=v.getUint32(o+24,true),nl=v.getUint16(o+28,true),xl=v.getUint16(o+30,true),kl=v.getUint16(o+32,true),ort=v.getUint32(o+42,true),nb=b.subarray(o+46,o+46+nl);
    const name=fl&0x800?zeichen(nb):(()=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(nb)}catch{return [...nb].map(x=>x<128?String.fromCharCode(x):CP437[x-128]).join('')}})();o+=46+nl+xl+kl;
    if(/[\\/]$/.test(name)||/(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini)(\/|$)/i.test(name))continue;if(fl&1)throw Error('Das ZIP hat ein Passwort.');if((summe+=ganz)>hoechstens)throw Error('Das ZIP ist zu groß.');
    const ab=ort+30+v.getUint16(ort+26,true)+v.getUint16(ort+28,true),d=b.subarray(ab,ab+gepackt);if(wie!==0&&wie!==8)continue;
    l.push({name:name.replace(/\\/g,'/'),bytes:wie===0?d.slice():new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())});
  }
  return l;
}

/* Alles, was jemand auf einmal hineinzieht: [{name,bytes}] → {mails:[…ohne Anhänge],dateien:[{name,bytes,ordner}],fehler:[{name,grund}]}.
   Bilder aus Signaturen fallen weg; «ordner» ist der Weg im ZIP. */
async function auspacken(l,{tiefe=0,aus={mails:[],dateien:[],fehler:[]}}={}){
  for(const d of l){
    if(aus.dateien.length>400){aus.fehler.push({name:d.name,grund:'Es sind mehr als 400 Dateien.'});break}
    const a=d.mail?'mail':art(d.name,d.bytes);
    try{
      if(a==='zip'&&tiefe<4){await auspacken((await zip(d.bytes)).map(x=>{const t=x.name.split('/');return {name:t.pop(),bytes:x.bytes,ordner:[d.ordner,...t].filter(Boolean).join('/')}}),{tiefe:tiefe+1,aus});continue}
      if(/^winmail\.dat$/i.test(d.name)){aus.fehler.push({name:d.name,grund:'Darin stecken Anhänge im Format von Outlook. Bitte die E-Mail in Outlook öffnen und von dort hierher ziehen.'});continue}
      if(a&&a!=='zip'&&tiefe<4){const m=d.mail||(a==='msg'?msg(d.bytes):eml(d.bytes)),{anhaenge,...rest}=m;aus.mails.push(rest);await auspacken(anhaenge.filter(x=>!(x.inline&&/^image\//.test(x.typ||'')||x.inline&&/\.(png|jpe?g|gif|bmp)$/i.test(x.name))).filter(x=>!/^(smime\.p7s|signature\.asc)$/i.test(x.name)),{tiefe:tiefe+1,aus});continue}
      // Ein ZIP vom Mac schreibt Umlaute in zwei Zeichen; gelesen und verglichen wird in einem.
      aus.dateien.push({name:s(d.name).normalize('NFC').replace(/[\u0000-\u001f]+/g,' ').trim()||'Datei',bytes:d.bytes,...(d.ordner?{ordner:s(d.ordner).normalize('NFC')}:{})});
    }catch(e){aus.fehler.push({name:d.name,grund:s(e?.message)||'lässt sich nicht öffnen'})}
  }
  return aus;
}
const api={art,eml,msg,zip,auspacken,ausHtml,person};
root.TBA_POST=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
