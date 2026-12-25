/* TBA Office · Vorschriften: Fundstellen, Sätze und Wortlaut (25.12.2026, Claude). Was die Seite, die Karten und die Tests gemeinsam brauchen: eine
   Zeile aus vorschriften-themen.js lesen, prüfen, ob sie im geltenden Text noch steht, Themen und Paragrafen finden, den Wortlaut zeigen und zwei
   Fassungen vergleichen. Rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN, Node: module.exports).
   Der Wortlaut kommt als Knoten aus der Datenbank; ihre Form steht in supabase/functions/office-vorschriften/lesen.mjs. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./vorschriften-themen.js'));else root.TBA_VORSCHRIFTEN=factory(root.TBA_VORSCHRIFTEN_THEMEN)})(typeof globalThis!=='undefined'?globalThis:this,function(T){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eins=t=>s(t).replace(/\s+/g,' ').trim(),datum=i=>/^\d{4}-\d{2}-\d{2}/.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';
const FELD={BUND:'bund',BY:'by',BW:'bw'},LAND_NAME={BUND:'Bund',BY:'Bayern',BW:'Baden-Württemberg'};
const THEMA=new Map(T.THEMEN.map(t=>[t.id,t]));

// ---------- Zeilen ----------
/* '36/1' → {v:'by-baybo', s:'36', a:'1', ab:'', bis:''}; ab: gilt erst ab diesem Tag, bis: gilt nur bis zum Tag davor */
function stelle(ref,land){
  const m=/^(?:([a-z]+):)?([a-z0-9-]+)\/([0-9a-z]*)(?:([@~])(\d{4}-\d{2}-\d{2}))?$/.exec(s(ref));if(!m)return null;
  const v=m[1]?land.toLowerCase()+'-'+m[1]:T.BAUORDNUNG[land];return v?{v,s:m[2],a:m[3],ab:m[4]==='@'?m[5]:'',bis:m[4]==='~'?m[5]:''}:null;
}
// «GK 4», «GK 2 und 3», «GK 1 bis 3» am Anfang eines Satzes → [4], [2,3], [1,2,3]
function klassen(satz){
  const m=/^GK (\d)(?: (und|bis) (\d))?/.exec(s(satz));if(!m)return null;const a=+m[1],b=+(m[3]||m[1]);return m[2]==='und'?[a,b]:Array.from({length:b-a+1},(_,i)=>a+i);
}
function zeilen(thema,land){
  const t=typeof thema==='string'?THEMA.get(thema):thema;
  return (t?.[FELD[land]]||[]).map(([ref,satz,...anker])=>{const gk=t.alle?null:klassen(satz);return {satz,gk,anker,...stelle(ref,land)}});
}
/* Was für Themen und Länder zu laden ist: Map Vorschrift → Set der Schlüssel. */
function gebraucht(themen,laender){const m=new Map();for(const t of themen)for(const l of laender)for(const z of zeilen(t,l)){if(!m.has(z.v))m.set(z.v,new Set());m.get(z.v).add(z.s)}return m}

const ohneMarken=t=>s(t).replace(/⟨\d+[a-z]?⟩/g,'');
function text(k,{saetze=false}={}){
  const satz=t=>saetze?t:ohneMarken(t),r=[];
  const geh=l=>{for(const x of l||[]){
    if(x[0]==='a'){const vor=r.length;geh(x[2]);if(x[1]){if(r.length>vor)r[vor]='('+x[1]+') '+r[vor];else r.push('('+x[1]+')')}}
    else if(x[0]==='p')r.push(satz(x[1]));
    else if(x[0]==='l')for(const [z,n] of x[1]){const vor=r.length;geh(n);if(r.length>vor)r[vor]=z+' '+r[vor];else r.push(z)}
    else if(x[0]==='t')for(const z of [...x[1],...x[2]])r.push(z.map(c=>satz(c[0]).replace(/\n/g,' ')).join(' | '));
    else if(x[0]==='b')r.push('[Abbildung: '+x[1]+']');else if(x[0]==='f')r.push(satz(x[1]))}};
  geh(k);return r.join('\n');
}
const absatz=(teil,a)=>!a?teil?.inhalt||[]:(teil?.inhalt||[]).filter(x=>x[0]==='a'&&x[1]===a);
/* Steht der Satz noch im geltenden Text? 'gilt'; 'ab': erst später, ab z.ab; 'vorbei': galt nur bis z.bis; 'weg': der Text hat sich geändert, ohne dass das
   Office es vorher wusste; 'neu': gilt seit z.ab, aber der Wortlaut hier ist noch der alte (giltAb: seit wann die Fassung hier gilt); 'fehlt': der Artikel
   ist nicht da.
   teile: Map 'by-baybo 36' → {inhalt, …}; null, wenn die Datenbank ihn nicht (mehr) hat. */
function pruefe(z,teile,heute,giltAb=''){
  if(z.bis&&s(heute)>=z.bis)return 'vorbei';
  const spaeter=!!z.ab&&s(heute)<z.ab,teil=teile.get(z.v+' '+z.s);
  if(teil===undefined&&!z.ab)return 'fehlt';
  const t=teil?eins(text(absatz(teil,z.a))):'';if(t&&z.anker.length&&z.anker.every(a=>t.includes(eins(a))))return 'gilt';
  return spaeter?'ab':z.ab&&giltAb&&s(giltAb)<z.ab?'neu':teil===undefined?'fehlt':'weg';
}
const gkPasst=(z,gk)=>!gk||!z.gk||z.gk.includes(Number(gk));

/* Von einem langen Absatz nur, was die Anker trägt: die Punkte der Aufzählung und Zeilen der Tabelle, mit dem Satz davor; ['…'] steht für das Übrige. */
function ausschnitt(k,anker,grenze=700){
  if(text(k).length<=grenze||!anker?.length)return k;
  const q=anker.map(eins),hat=x=>{const t=eins(text([x]));return q.some(a=>t.includes(a))},punkt=x=>hat(['l',[x]]);
  const mitLuecken=(l,da)=>{const r=[];l.forEach((x,i)=>{if(da[i])r.push(x);else if(r[r.length-1]!==null)r.push(null)});return r};
  const geh=l=>{
    const da=l.map(hat);if(!da.some(Boolean))return l;
    return mitLuecken(l,l.map((x,i)=>da[i]||x[0]==='p'&&!!da[i+1])).map(x=>x===null?['…']:x[0]==='a'?['a',x[1],geh(x[2])]:x[0]==='l'?['l',x[1].some(punkt)?mitLuecken(x[1],x[1].map(punkt)).map(y=>y===null?['',[['…']]]:[y[0],geh(y[1])]):x[1]]
      :x[0]==='t'?['t',x[1],x[2].filter(r=>{const t=eins(r.map(c=>ohneMarken(c[0]).replace(/\n/g,' ')).join(' | '));return q.some(a=>t.includes(a))})]:x);
  };
  const r=geh(k);return text(r).length<text(k).length*.85?r:k;
}

// ---------- Fundstellen in Worten ----------
const kurz=(v,teil,a='')=>eins([teil?.nr||'',a?'Abs. '+a:''].join(' '));
/* «Art. 36 Abs. 2 BayBO» */
const zitat=(v,teil,a='')=>eins(kurz(v,teil,a)+' '+s(v?.kuerzel));
/* In welcher Fassung: Bayern nennt den Tag, der Bund die letzte Änderung; wer nichts nennt, bekommt den Tag, an dem das Office zuletzt gelesen hat. */
function fassung(v,teil=null){
  if(!v)return '';if(teil?.gilt_bis)return 'Fassung bis '+datum(teil.gilt_bis);if(v.gilt_ab)return 'Fassung ab '+datum(v.gilt_ab);
  const m=/ge(?:ändert|aendert) (?:durch )?(.*)$/i.exec(s(v.stand));return m?'geändert durch '+m[1].trim():eins(v.stand)||(v.geprueft_am?'gelesen am '+datum(v.geprueft_am):'');
}
const amtlich=(v,teil)=>!v?'':v.muster&&/^\d+[a-z]*$/.test(s(teil?.schluessel))?v.muster.replace('{nr}',teil.schluessel):v.url;

// ---------- Finden ----------
const falte=t=>s(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
const SUCHTEXT=new Map(T.THEMEN.map(t=>[t.id,{name:falte(t.name),worte:falte(t.worte).split(/\s+/),satz:falte(['bund','by','bw'].flatMap(f=>(t[f]||[]).map(z=>z[1])).join(' '))}]));
const FUELL=new Set('aber als am an auf aus bei bin bis brauche braucht darf das dem den der des die dies ein eine einem einen einer es fur gibt gilt haben hat ich im in ist je kann man mein meine mit mussen muss nach nicht noch nur ob oder ohne sein sich sie sind so soll um und viel viele vom von vor wann warum was welche welcher welches wenn wer wie wird wo wohl zu zum zur hoch breit gross'.split(' '));
/* Themen zu einer Frage, die besten zuerst. Ein Wort zählt im Namen am meisten, dann in den Stichworten, dann in den Sätzen. Füllwörter zählen nicht;
   von mehreren Wörtern muss mindestens die Hälfte passen. Was nur nebenbei vorkommt, steht nicht da, wenn es ein eigenes Thema gibt. */
function themen(frage){
  const alle=falte(frage).split(/[^a-z0-9,]+/).filter(x=>x.length>1),kern=alle.filter(x=>!FUELL.has(x)),w=kern.length?kern:alle;if(!w.length)return [];
  const l=T.THEMEN.map(t=>{const x=SUCHTEXT.get(t.id);let p=0,da=0;
    for(const q of w){const stamm=q.length>5?q.replace(/(en|er|e|n|s)$/,''):q,name=x.name.split(/[^a-z0-9]+/);
      const n=name.some(y=>y===q)?10:name.some(y=>y.startsWith(stamm))?9:x.worte.some(y=>y===q)?8:x.name.includes(stamm)?6:x.worte.some(y=>y.startsWith(stamm))?5:x.worte.some(y=>y.includes(stamm))?3:q.length>7&&x.worte.some(y=>y.length>4&&q.startsWith(y))?4:x.satz.includes(q)?1:0;if(n){da++;p+=n}}
    return da*2>=w.length&&da?{t,p:p*da/w.length,stark:p>da}:null}).filter(Boolean).sort((a,b)=>b.p-a.p||T.THEMEN.indexOf(a.t)-T.THEMEN.indexOf(b.t));
  return (l.some(x=>x.stark)?l.filter(x=>x.stark&&x.p>=l[0].p/4):l).map(x=>x.t);
}
/* Wie man es sagt, und wie es im Gesetz steht. Die Suche nimmt beides. */
const GLEICH={gelander:'umwehrung',brustung:'umwehrung',absturzsicherung:'umwehrung',fluchtweg:'rettungsweg',notausgang:'rettungsweg',lift:'aufzug',fahrstuhl:'aufzug',treppenhaus:'treppenraum',kamin:'feuerstätte|schornstein|abgasanlage',schornstein:'abgasanlage',ofen:'feuerstätte',
  parkplatz:'stellplatz',tiefgarage:'garage',carport:'garage|stellplatz',wc:'toilette',pv:'solaranlage|solarenergie',photovoltaik:'solaranlage|solarenergie',zaun:'einfriedung',statik:'standsicherheit',statiker:'standsicherheit',architekt:'entwurfsverfasser',grenzbebauung:'abstandsfläche',grenzabstand:'abstandsfläche',
  wdvs:'wärmedämmung|dämmstoff',brandabschnitt:'brandwand',holzbau:'brennbaren',raumhohe:'lichte',wallbox:'ladepunkt',warmepumpe:'wärmepumpe',rauchmelder:'rauchwarnmelder',rolltreppe:'fahrtreppe',baugenehmigung:'genehmigung',laubengang:'gänge',nachtrag:'anordnung',gewahrleistung:'mängelansprüche|mängel'};
const suchfrage=q=>eins(q).split(' ').map(w=>{const g=GLEICH[falte(w).replace(/[^a-z0-9]/g,'')];return g?w+'|'+g:w}).join(' ');
const NAMEN={baugesetzbuch:'bund-baugb',baunutzungsverordnung:'bund-baunvo',planzeichenverordnung:'bund-planzv',bauordnung:'by-baybo',landesbauordnung:'bw-lbo',geg:'bund-gmodg',gebäudeenergiegesetz:'bund-gmodg',gebäudemodernisierungsgesetz:'bund-gmodg',honorarordnung:'bund-hoai',baybo:'by-baybo'};
/* «Art. 6 BayBO», «§ 34», «baunvo 19 abs 4», «BauGB 34» → {s, a, v:[Kandidaten]}; sonst null. */
function direkt(frage,liste,land='BY'){
  const t=eins(frage).toLowerCase().replace(/[,;]/g,' '),worte=t.split(/\s+/);let v=null;
  const rest=worte.filter(w=>{const g=w.replace(/[.()]/g,''),x=liste.find(l=>l.kuerzel.toLowerCase()===g)||liste.find(l=>l.id===NAMEN[g]);if(x&&!v){v=x;return false}return true}).join(' ');
  const m=/^(art(?:ikel|\.)?|§+|paragra[fp]h?)?\s*(anlage|anhang)?\s*(\d+[a-z]?)?\s*(?:(?:abs(?:atz|\.)?)?\s*\(?(\d+[a-z]?)\)?)?$/.exec(rest);
  if(!m||(!m[3]&&!m[2])||(!v&&!m[1]))return null;
  const schluessel=m[2]?m[2]+(m[3]?'-'+m[3]:''):m[3],einheit=m[1]?(m[1].startsWith('a')?'Art.':'§'):'';
  const v0=v?[v.id]:liste.filter(l=>(l.land==='BUND'||l.land===land)&&(!einheit||l.einheit===einheit)).map(l=>l.id);
  if(!v&&einheit==='§'&&land==='BW')v0.sort((a,b)=>(b==='bw-lbo')-(a==='bw-lbo'));
  return {s:schluessel,a:m[4]||'',v:v0};
}
/* Verweise im Wortlaut: Stücke [Text] und [Text, {v, s, a}]. Das Gesetz steht gleich hinter der Stelle («§ 35 Abs. 1 Nr. 8 Buchst. b BauGB», «§§ 30, 33
   oder 34 des Baugesetzbuchs»); dazwischen stehen nur Absatz, Satz, Nummer und weitere Paragrafen. Steht dort ein Gesetz, das das Office nicht hat, bleibt
   der Verweis Text; steht keines da, ist es die eigene Vorschrift. */
const ZWISCHEN=/^(?:[\s,()]|⟨\d+[a-z]?⟩|Abs(?:\.|atz|ätze)|S(?:atz|ätze)|Halbs(?:atz|\.)|Alt(?:ernative|\.)|Var(?:iante|\.)|N(?:r|rn|ummern?|o)\b\.?|Buchst(?:\.|aben?)|Doppelbuchst(?:\.|aben?)|Spalten?|Zeilen?|Teil|Anlagen?|Anhang|§§?|Art\.|Artikels?|\d+[a-z]*(?:\.\d+)*|[a-z]{1,2}\b|[IVX]+\b|und\b|oder\b|bis\b|sowie\b|ff?\.|jeweils\b|auch\b|in Verbindung mit|i\.\s?V\.\s?m\.|de[rsm]\b)+/;
const FREMD=/^(?:[A-ZÄÖÜ][\wÄÖÜäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie|vertrags?)\b|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|GB|VO|V|O)\b|Verordnung\b|Gesetz(?:es)?\b|Richtlinie\b|[A-ZÄÖÜ][\wäöüß-]+(?:en|er|es)\s+[A-ZÄÖÜ][\wäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie)\b)/;
const VOLL=[[/^Baugesetzbuch/,'bund-baugb'],[/^Baunutzungsverordnung/,'bund-baunvo'],[/^Bürgerlichen Gesetzbuch/,'bund-bgb'],[/^Bayerischen Bauordnung/,'by-baybo'],[/^Bundesnaturschutzgesetz/,'bund-bnatschg'],[/^Wasserhaushaltsgesetz/,'bund-whg'],[/^Bayerischen Verwaltungsverfahrensgesetz/,'by-vwvfg'],[/^Landesbauordnung/,'bw-lbo']];
function verweise(t,eigen,liste){
  t=s(t);const re=/(§§?|Art\.|Artikel)\s?(\d+[a-z]?)(?![\d/])(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?/g,out=[],e=liste.find(l=>l.id===eigen);let ab=0;
  for(const m of t.matchAll(re)){
    const rest=t.slice(m.index+m[0].length,m.index+m[0].length+240),z=ZWISCHEN.exec(rest)?.[0]||'',danach=rest.slice(z.length);let v=null;
    const k=liste.filter(l=>danach.startsWith(l.kuerzel)&&!/^[\wÄÖÜäöüß]/.test(danach.slice(l.kuerzel.length))).sort((a,b)=>(b.land===e?.land)-(a.land===e?.land))[0],voll=VOLL.find(([r])=>r.test(danach));
    if(k)v=k.id;else if(voll)v=liste.some(l=>l.id===voll[1])?voll[1]:null;else if(!FREMD.test(danach)&&e&&(e.einheit==='Art.')===(m[1]!=='§'&&m[1]!=='§§'))v=eigen;
    if(!v)continue;out.push([t.slice(ab,m.index)],[m[0],{v,s:m[2],a:m[3]||''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
// «GK 4; kein Sonderbau», «Gebäudeklasse 3» → 4, 3
const klasseAus=t=>{const m=/(?:GK|Gebäudeklasse)\s*([1-5])(?!\d)/i.exec(s(t));return m?Number(m[1]):null};

// ---------- Zeigen ----------
const marke=n=>'<sup class="vs-satz">'+esc(n)+'</sup>';
/* Ein Textstück: Satznummern hochgestellt, Verweise als Knöpfe, belegte Stellen markiert. o: {eigen, liste, marken:[…]} */
function stueck(t,o){
  t=s(t);const stellen=[];
  if(o.marken?.length){const ort=[];let glatt='';for(let i=0;i<t.length;i++){if(t[i]==='⟨'){const e=t.indexOf('⟩',i);if(e>0){i=e;continue}}const z=/\s/.test(t[i])?' ':t[i];if(z===' '&&glatt.endsWith(' '))continue;glatt+=z;ort.push(i)}
    for(const a of o.marken){const q=eins(a);let i=glatt.indexOf(q);if(i>=0)stellen.push([ort[i],ort[i+q.length-1]+1])}}
  stellen.sort((a,b)=>a[0]-b[0]);const flach=[];for(const x of stellen){const l=flach[flach.length-1];if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else flach.push([...x])}
  const roh=x=>esc(x).replace(/⟨(\d+[a-z]?)⟩/g,(g,n)=>marke(n)).replace(/\n/g,'<br>'),mitVerweis=x=>!o.liste?roh(x):verweise(x,o.eigen,o.liste).map(([q,z])=>z?'<button type="button" class="vs-verweis" data-stelle="'+esc(z.v+' '+z.s+' '+z.a)+'">'+roh(q)+'</button>':roh(q)).join('');
  if(!flach.length)return mitVerweis(t);
  let r='',ab=0;for(const [a,b] of flach){r+=mitVerweis(t.slice(ab,a))+'<mark>'+roh(t.slice(a,b))+'</mark>';ab=b}return r+mitVerweis(t.slice(ab));
}
function html(k,o={}){
  return (k||[]).map(x=>x[0]==='a'?'<div class="vs-abs"'+(x[1]?' data-abs="'+esc(x[1])+'"':'')+'>'+(x[1]?'<span class="vs-abs-nr">('+esc(x[1])+')</span>':'')+'<div>'+html(x[2],o)+'</div></div>'
    :x[0]==='p'?'<p>'+stueck(x[1],o)+'</p>'
    :x[0]==='l'?'<ol class="vs-liste">'+x[1].map(([z,n])=>'<li><span>'+esc(z)+'</span><div>'+html(n,o)+'</div></li>').join('')+'</ol>'
    :x[0]==='t'?'<div class="vs-tab"><table>'+(x[1].length?'<thead>'+x[1].map(r=>reihe(r,'th',o)).join('')+'</thead>':'')+'<tbody>'+x[2].map(r=>reihe(r,'td',o)).join('')+'</tbody></table></div>'
    :x[0]==='b'?'<p class="vs-bild">Abbildung im amtlichen Text'+(x[1]&&x[1]!=='Abbildung'?': '+esc(x[1]):'')+'</p>'
    :x[0]==='…'?'<p class="vs-luecke" aria-label="gekürzt">…</p>':x[0]==='f'?'<p class="vs-fuss">'+stueck(x[1],{})+'</p>':'').join('');
}
const reihe=(r,z,o)=>'<tr>'+r.map(([t,c,w])=>'<'+z+(c>1?' colspan="'+Number(c)+'"':'')+(w>1?' rowspan="'+Number(w)+'"':'')+'>'+stueck(t,{...o,liste:null})+'</'+z+'>').join('')+'</tr>';
// Maße, Zahlen und Fristen in einem Satz fett: Sie sucht man zuerst.
const betone=satz=>esc(satz).replace(/(^|[\s(])((?:\d[\d ]*(?:,\d+)?\s?[×:]\s?)?\d+(?: \d{3})*(?:,\d+)?\s?(?:m²|m³|cm|mm|m|%|kW|°|H)(?![\wäöüß]))/g,(g,vor,mass)=>vor+'<b>'+mass.replace(/ /g,'\u00a0')+'</b>');
// Auszug der Suche: ⟪Treffer⟫
const auszug=t=>esc(t).replace(/⟪/g,'<mark>').replace(/⟫/g,'</mark>').replace(/\n/g,' ');

// ---------- Vergleichen ----------
/* Zwei Fassungen Wort für Wort: [['=',Text],['-',Text],['+',Text],…]. Gleiches am Anfang und Ende zuerst weg, dann die längste gemeinsame Folge. */
function unterschied(alt,neu){
  const w=t=>s(t).match(/\S+|\n/g)||[],a=w(alt),b=w(neu);let v=0;while(v<a.length&&v<b.length&&a[v]===b[v])v++;let h=0;while(h<a.length-v&&h<b.length-v&&a[a.length-1-h]===b[b.length-1-h])h++;
  const x=a.slice(v,a.length-h),y=b.slice(v,b.length-h),out=[],auf=(art,t)=>{const l=out[out.length-1];if(l&&l[0]===art)l[1].push(t);else out.push([art,[t]])};
  for(const t of a.slice(0,v))auf('=',t);
  if(x.length*y.length>6e6){for(const t of x)auf('-',t);for(const t of y)auf('+',t)}
  else{const n=x.length,m=y.length,L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
    let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&x[i]===y[j]){auf('=',x[i]);i++;j++}else if(j<m&&(i===n||L[i][j+1]>L[i+1][j]))auf('+',y[j++]);else auf('-',x[i++])}}
  for(const t of a.slice(a.length-h))auf('=',t);
  // Kaum etwas ist gleich geblieben: Dann stehen beide Texte für sich, statt Wort für Wort verschränkt.
  const gleich=out.reduce((n,[z,l])=>n+(z==='='?l.length:0),0);if(a.length&&b.length&&gleich<Math.min(a.length,b.length)*.45)return [['-',s(alt)],['+',s(neu)]];
  return out.map(([z,l])=>[z,l.join(' ').replace(/ ?\n ?/g,'\n')]);
}
// Die Themen einer Karte («rettungsweg,treppe») in ihren Namen
const namen=liste=>(Array.isArray(liste)?liste:s(liste).split(',')).map(x=>THEMA.get(x)).filter(Boolean);
/* Welche Länder ein Projekt betreffen: das eigene und der Bund. Ein Land, dessen Wortlaut das Office nicht hat, gibt nur den Bund. */
const laender=land=>[T.BAUORDNUNG[land]?land:null,'BUND'].filter(Boolean);
return Object.freeze({GRUPPEN:T.GRUPPEN,THEMEN:T.THEMEN,THEMA,LAND_NAME,BAUORDNUNG:T.BAUORDNUNG,PORTAL:T.PORTAL,WECHSEL:T.WECHSEL,stelle,klassen,zeilen,gebraucht,text,absatz,ausschnitt,pruefe,gkPasst,kurz,zitat,fassung,amtlich,datum,themen,direkt,verweise,klasseAus,html,betone,auszug,suchfrage,unterschied,namen,laender,esc});
});
