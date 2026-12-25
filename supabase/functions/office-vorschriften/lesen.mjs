// TBA Office · Vorschriften lesen (25.12.2026, Claude). Aus den amtlichen Quellen wird eine Form für alle: Zip und XML des Bürgerservice
// BAYERN.RECHT (byrecht-norm) und die Bundesgesetze als Markdown (Abzug von gesetze-im-internet.de). Rein, ohne Netz und Datenbank.
//
//   Vorschrift {giltAb, stand, angekuendigt:[{titel, vom, fundstelle}], teile:[Teil]}
//   Teil       {schluessel:'31', nr:'Art. 31', titel, gliederung:[…], inhalt:[Knoten], volltext}
//   Knoten     ['a', Nummer, [Knoten]] Absatz · ['p', Text] · ['l', [[Zeichen, [Knoten]], …]] Aufzählung
//              ['t', Kopfzeilen, Zeilen] Tabelle, Zelle [Text, Spalten, Zeilen] · ['b', Name] Abbildung des amtlichen Textes · ['f', Text] Fußnote
//   Text       reiner Text; ⟨2⟩ ist die amtliche Nummer eines Satzes, Hoch- und Tiefgestelltes sind Zeichen (m², CO₂).
// Wer das Lesen verbessert, hebt LESUNG: Dann werden die Texte ersetzt, ohne dass eine neue Fassung entsteht.
export const LESUNG=2;

const s=v=>v===null||v===undefined?'':String(v);
const HOCH=Object.fromEntries([...'0123456789+-–−()nia¹²³'].map((c,i)=>[c,[...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁻⁽⁾ⁿⁱᵃ¹²³'][i]]));
const TIEF=Object.fromEntries([...'0123456789+-–−()aeijoruvx'].map((c,i)=>[c,[...'₀₁₂₃₄₅₆₇₈₉₊₋₋₋₍₎ₐₑᵢⱼₒᵣᵤᵥₓ'][i]]));
const gestellt=(t,m,auf)=>{t=s(t).trim();return !t?'':[...t].every(c=>m[c])?[...t].map(c=>m[c]).join(''):auf+t};
export const hoch=t=>gestellt(t,HOCH,'^'),tief=t=>gestellt(t,TIEF,'_');
// Ein Zeilenumbruch der Quelle ist keiner im Text; ein gewollter (br) steht als \n.
const glatt=t=>t.replace(/[ \t\r\u00a0]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/ +([,;:.])(?=\s|$)/g,'$1').replace(/(⟨\d+[a-z]?⟩) /g,'$1').trim();

// ---------- XML ----------
const ZEICHEN={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const entzeichnet=t=>t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(g,e)=>e[0]!=='#'?ZEICHEN[e]??g:String.fromCodePoint(/^#x/i.test(e)?parseInt(e.slice(2),16):parseInt(e.slice(1),10)));
export function baum(t){
  const wurzel={n:'',a:{},k:[]},st=[wurzel],re=/<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>[]*(?:\[[^\]]*\])?[^>]*>|<(\/?)([\w.:-]+)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|</g;
  for(const m of s(t).replace(/^\ufeff/,'').matchAll(re)){
    const oben=st[st.length-1];
    if(m[1]!==undefined)oben.k.push(m[1]);
    else if(m[6]!==undefined)oben.k.push(entzeichnet(m[6]));
    else if(m[3]&&m[2]){if(st.length<2||oben.n!==m[3])throw Error('xml_ungueltig');st.pop()}
    else if(m[3]){const a={};for(const x of m[4].matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))a[x[1]]=entzeichnet(x[2]??x[3]);const e={n:m[3],a,k:[]};oben.k.push(e);if(!m[5])st.push(e)}
    else if(m[0]==='<')throw Error('xml_ungueltig');
  }
  if(st.length!==1)throw Error('xml_ungueltig');
  return wurzel;
}
const kinder=(e,n)=>(e?.k||[]).filter(x=>x.n===n),kind=(e,...w)=>w.reduce((x,n)=>x&&kinder(x,n)[0],e)||null;
const alle=(e,n,r=[])=>{for(const x of e?.k||[])if(x.n){if(x.n===n)r.push(x);alle(x,n,r)}return r};
const roh=e=>typeof e==='string'?e:(e?.k||[]).map(roh).join('');

// ---------- Bayern ----------
const TAG=/(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})/,iso=t=>{const m=TAG.exec(s(t));return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
function zeile(e,noten){
  let t='';
  for(const x of e.k){
    if(typeof x==='string')t+=x.replace(/\s+/g,' ');
    else if(x.n==='satz.nr'){const n=roh(x).trim();t+=n?'⟨'+n+'⟩':''}
    else if(x.n==='sup')t+=hoch(roh(x));
    else if(x.n==='sub')t+=tief(roh(x));
    else if(x.n==='br')t+='\n';
    else if(x.n==='fn.call'){const f=alle(x,'fn.def').map(d=>kinder(d,'p').map(p=>glatt(zeile(p,[]))).join('\n')).join('\n');const z=glatt(alle(x,'fn.text').map(roh).join('')),m=/^\d+\)?$/.test(z)?hoch(z.replace(/\)?$/,')')):z||'*';if(f){if(!noten.includes(m+' '+f))noten.push(m+' '+f);t+=m}}
    else if(x.n!=='graphic')t+=zeile(x,noten);
  }
  return t;
}
function zellen(tr,noten){return tr.k.filter(x=>x.n==='td'||x.n==='th').map(z=>[glatt(z.k.map(x=>typeof x==='string'?x.replace(/\s+/g,' '):zeile(x,noten)+(x.n==='p'?'\n':'')).join('')),Math.max(1,Number(z.a.colspan)||1),Math.max(1,Number(z.a.rowspan)||1)])}
function knoten(e,noten){
  const r=[];
  for(const x of e.k){
    if(typeof x==='string'){const t=glatt(x.replace(/\s+/g,' '));if(t)r.push(['p',t]);continue}
    if(x.n==='p'){const t=glatt(zeile(x,noten));if(t)r.push(['p',t]);for(const g of alle(x,'graphic'))r.push(['b',s(g.a.Desc).trim()||'Abbildung'])}
    else if(x.n==='ul'||x.n==='ol'){const l=kinder(x,'li').map(li=>[glatt(roh(kind(li,'symbol')||'')),knoten({k:li.k.filter(y=>y.n!=='symbol')},noten)]);if(l.length)r.push(['l',l])}
    else if(x.n==='table'){const z=k=>kinder(x,k).flatMap(b=>kinder(b,'tr')).map(tr=>zellen(tr,noten)),koerper=[...z('tbody'),...kinder(x,'tr').map(tr=>zellen(tr,noten))];r.push(['t',z('thead'),koerper])}
    else if(x.n==='graphic')r.push(['b',s(x.a.Desc).trim()||'Abbildung']);
    else r.push(...knoten(x,noten));
  }
  return r;
}
const nummerAus=t=>(/(\d+)\s?([a-z])?(?![\w])/.exec(s(t))||[]).slice(1).filter(Boolean).join('');
/* heute: Der Beginn der Fassung ist im Kopf mancher Verordnungen alt geblieben; als angekündigt gilt nur, was im letzten Jahr beschlossen wurde. */
export function ausByrecht(xml,{heute=new Date().toISOString().slice(0,10)}={}){
  const w=baum(xml),norm=kind(w,'byrecht-norm');if(!norm)throw Error('kein_byrecht');
  const fassung=kind(norm,'kopf','angaben.versabh'),rumpf=kind(norm,'rumpf'),giltAb=roh(kind(fassung,'inkraft')||'').trim(),teile=[];
  if(!rumpf||!/^\d{4}-\d{2}-\d{2}$/.test(giltAb))throw Error('byrecht_unvollstaendig');
  const einzeln=(e,pfad)=>{
    const nr=glatt(roh(kind(e,'para.nr')||'')),schluessel=nummerAus(nr).toLowerCase();if(!schluessel)return;
    const noten=[],titel=glatt(zeile(kind(e,'para.titel')||{k:[]},noten).replace(/\n/g,' ')),inhalt=[];
    for(const a of kinder(e,'jurAbsatz')){const n=glatt(roh(kind(a,'absatz.nr')||'')).replace(/^\(|\)$/g,''),k=knoten(kind(a,'absatz.text')||{k:[]},noten);if(!k.length)continue;if(!n&&/^(München|M ü n c h e n)\s?,\s*den/.test(s(k[0][1])))break;inhalt.push(['a',n,k])}
    for(const f of noten)inhalt.push(['f',f]);
    teile.push({schluessel,nr,titel,gliederung:pfad,inhalt});
  };
  const geh=(e,pfad)=>{for(const x of e.k){if(x.n==='einzelnorm')einzeln(x,pfad);else if(x.n==='gliederung')geh(x,[...pfad,glatt(zeile(kind(x,'gliederung.titel')||{k:[]},[]).replace(/\n/g,' '))].filter(Boolean))}};
  geh(rumpf,[]);
  const anlagen=kinder(norm,'annex').flatMap(a=>kinder(a,'annex.koerper'));
  anlagen.forEach((a,i)=>{
    const noten=[],kopf=glatt(zeile(kind(a,'annex.titel')||{k:[]},noten).replace(/\n/g,' ')),l=kinder(a,'annex.nummer').filter(x=>x.a.int!=='1').map(x=>glatt(zeile(x,noten).replace(/\n/g,' '))).filter(Boolean),name=l[0]||'Anlage',n=(/^Anlage\s*(\d+)/i.exec(name)||[])[1]||(anlagen.length>1?String(i+1):''),inhalt=[];
    for(const x of a.k)if(x.n==='annex.text'){const k=knoten(x,noten);if(k.length)inhalt.push(['a','',k])}else if(x.n==='einzelnorm')for(const j of kinder(x,'jurAbsatz')){const k=knoten(kind(j,'absatz.text')||{k:[]},noten);if(k.length)inhalt.push(['a',glatt(roh(kind(j,'absatz.nr')||'')).replace(/^\(|\)$/g,''),[...(j===kinder(x,'jurAbsatz')[0]?[['p',glatt([roh(kind(x,'para.nr')||''),roh(kind(x,'para.titel')||'')].join(' ').replace(/\s+/g,' '))]]:[]),...k]])}
    for(const f of noten)inhalt.push(['f',f]);
    const zu=name.replace(/^Anlage\s*\d*\s*/i,'');
    if(inhalt.length)teile.push({schluessel:'anlage'+(n?'-'+n:''),nr:'Anlage'+(n?' '+n:''),titel:kopf?kopf+(zu?' '+zu:''):zu.replace(/^\(|\)$/g,''),gliederung:[],inhalt});
  });
  // Was nach dem Beginn dieser Fassung beschlossen ist, steht schon im Verlauf, aber noch nicht im Text.
  const verlauf=kinder(kind(rumpf,'aenderungsverlauf','ul'),'li').map(li=>{const t=glatt(zeile({k:kinder(li,'p')},[]).replace(/\n/g,' ')).replace(/\*/g,'');return {titel:glatt(t.replace(/\s*vom\s+\d{1,2}\.\s?\d{1,2}\.\s?\d{4}[\s\S]*$/,'')),vom:iso(t),fundstelle:(/\(([^()]*S\.\s*\d+[^()]*)\)\s*$/.exec(t)||[])[1]||''}}).filter(x=>x.vom);
  const vorEinemJahr=(Number(heute.slice(0,4))-1)+heute.slice(4),neuer=verlauf.filter(x=>x.vom>giltAb);
  return fertig({giltAb:neuer.some(x=>x.vom<vorEinemJahr)?'':giltAb,stand:glatt(roh(kind(rumpf,'normzitat')||'').replace(/\s+/g,' ')),angekuendigt:neuer.filter(x=>x.vom>=vorEinemJahr),teile});
}

// ---------- Bund ----------
const flach=t=>s(t).replace(/<br\s*\/?>/gi,'\n').replace(/\*\*\*\*/g,'').replace(/\*\(Abbildung, siehe Originalfassung\)\*/g,'[Abbildung]').replace(/!\[([^\]]*)\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\(<?https?:[^)]*\)/g,'$1').replace(/<(https?:[^>]+)>/g,'$1').replace(/(^|[^\\*])\*\*([^*\n]+)\*\*/g,'$1$2').replace(/(^|[^\\*\w])\*([^*\n]+)\*(?!\w)/g,'$1$2')
  .replace(/_\(([^()]{1,12})\)/g,(g,x)=>tief(x)).replace(/\^\(([^()]{1,12})\)/g,(g,x)=>hoch(x)).replace(/<\/?(?:sup|sub|u|em|strong)>/g,'').replace(/\\([\\`*_{}\[\]()#+\-.!|<>~^])/g,'$1');
/* In Tabellen stehen Aufzählungen im Abzug ohne Abstand hintereinander («…Aufgabenstellungb)Festlegen», «–Bedarfsplanung–Bedarfsermittlung»):
   Die Buchstaben zählen in ihrer Reihenfolge, ein Strich vor einem Buchstaben beginnt einen Punkt. */
function aufzaehlung(t){
  let r='',ab=0,soll='a';
  for(const m of t.matchAll(/([a-z])\)(?=[A-Za-zÄÖÜäöü])/g)){
    const neu=m[1]==='a'&&!/[a-zäöüß]/.test(t[m.index-1]||'');if(m[1]!==soll&&!neu||m[1]==='a'&&!neu)continue;
    r+=t.slice(ab,m.index)+'\n'+m[1]+') ';ab=m.index+2;soll=String.fromCharCode(m[1].charCodeAt(0)+1);
  }
  return (r+t.slice(ab)).replace(/\s*([–•])(?=[A-Za-zÄÖÜäöü])/g,(g,z,i,g0)=>/\d$/.test(g0.slice(0,i))&&!/^[A-ZÄÖÜ]/.test(g0.slice(i+g.length))?g:'\n'+z+' ').replace(/([a-zäöüß])- (?!(?:und|oder|bzw|sowie|noch|bis)\b)(?=[a-zäöüß])/g,'$1');
}
const zelle=t=>[glatt(aufzaehlung(entzeichnet(flach(t)))),1,1];
function tabelle(l){
  const z=l.map(x=>x.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'').split(/(?<!\\)\|/).map(zelle)),strich=l.findIndex(x=>/^\s*\|?\s*:?-{3,}/.test(x)),kopf=strich>0?z.slice(0,strich).filter(r=>r.some(c=>c[0])):[],rest=z.slice(strich+1);
  const breite=Math.max(...z.map(r=>r.length)),leer=i=>[...kopf,...rest].every(r=>!r[i]||!r[i][0]),spalten=Array.from({length:breite},(_,i)=>i).filter(i=>!leer(i)),nur=r=>spalten.map(i=>r[i]||['',1,1]);
  return ['t',kopf.map(nur),rest.map(nur)];
}
/* Zeilen eines Abschnitts zu Knoten. ein: Einrückung, ab der eine Zeile dazugehört. */
function bloecke(l){
  const r=[];let i=0;
  const absatz=t=>{t=glatt(entzeichnet(flach(t)));if(t)r.push(['p',t])};
  while(i<l.length){
    const z=l[i];
    if(!z.trim()){i++;continue}
    if(/^>/.test(z)){while(i<l.length&&/^>/.test(l[i]))i++;continue}
    if(/^\s*\|/.test(z)){const t=[];while(i<l.length&&/^\s*\|/.test(l[i]))t.push(l[i++]);r.push(tabelle(t));continue}
    if(/^```/.test(z)){const t=[];i++;while(i<l.length&&!/^```/.test(l[i]))t.push(l[i++]);i++;if(t.join('').trim())r.push(['p',t.join('\n').trim()]);continue}
    const punkt=/^(\s*)[-*+] (.*)$/.exec(z);
    if(punkt){
      const ein=punkt[1].length,punkte=[];
      while(i<l.length){
        const p=/^(\s*)[-*+] (.*)$/.exec(l[i]);if(!p||p[1].length!==ein)break;
        const innen=[p[2]];i++;
        while(i<l.length){if(!l[i].trim()){let j=i;while(j<l.length&&!l[j].trim())j++;if(j<l.length&&/^\s/.test(l[j])&&l[j].search(/\S/)>ein){innen.push('');i=j;continue}break}if(l[i].search(/\S/)<=ein&&/^\s*[-*+] /.test(l[i]))break;if(l[i].search(/\S/)<=ein&&/^\s*(\||>|\(\d+[a-z]?\) )/.test(l[i]))break;innen.push(l[i].slice(Math.min(ein+2,l[i].search(/\S/))));i++}
        const k=/^((?:\d+(?:\.\d+)*|[a-z]{1,3}|[IVX]+|[A-Z])[a-z]?(?:\\?[.)])+|[–—•-]|\\-|\*\\?\))\s+([\s\S]*)$/.exec(innen[0]);
        if(k)innen[0]=k[2];
        punkte.push([k?k[1].replace(/\\/g,'').replace(/^-$/,'–'):'–',bloecke(innen)]);
        while(i<l.length&&!l[i].trim()&&i+1<l.length&&/^\s*[-*+] /.test(l[i+1])&&l[i+1].search(/\S/)===ein)i++;
      }
      r.push(['l',punkte]);continue;
    }
    const t=[];while(i<l.length&&l[i].trim()&&!/^\s*\||^>|^```/.test(l[i])&&!(t.length&&/^\s*[-*+] /.test(l[i])))t.push(l[i++].replace(/ {2,}$/,'\n'));
    const text=t.join(' ').replace(/\n /g,'\n');
    if(/!\[[^\]]*\]\([^)]*\)/.test(text)){absatz(text);for(const m of text.matchAll(/!\[([^\]]*)\]/g))r.push(['b',m[1].trim()||'Abbildung'])}else absatz(text);
  }
  return r;
}
/* Die Absätze eines Paragrafen: «(1) …» beginnt einen neuen, alles danach gehört dazu. */
function absaetze(k){
  const r=[];
  for(const x of k){
    const m=x[0]==='p'&&/^\((\d+[a-z]*)\)\s*([\s\S]*)$/.exec(x[1]);
    if(m)r.push(['a',m[1],m[2]?[['p',m[2]]]:[]]);
    else if(r.length)r[r.length-1][2].push(x);
    else r.push(['a','',[x]]);
  }
  return r.filter(a=>a[2].length);
}
export function ausMarkdown(md){
  const t=s(md).replace(/\r/g,''),kopf=/^---\n([\s\S]*?)\n---\n/.exec(t);if(!kopf)throw Error('kein_kopf');
  const feld=k=>(new RegExp('^'+k+':\\s*(.*)$','m').exec(kopf[1])||[])[1]?.trim().replace(/^'(.*)'$/,'$1').replace(/^"(.*)"$/,'$1')||'';
  const bau=feld('builddate'),teile=[],pfad=[],l=t.slice(kopf[0].length).split('\n');let i=0;
  const naechste=j=>{while(j<l.length&&!/^<!-- (norm|gliederung) /.test(l[j]))j++;return j};
  i=naechste(0);
  while(i<l.length){
    const art=/^<!-- (norm|gliederung) /.exec(l[i]),ebene=/ ebene="(\d+)"/.exec(l[i]),ende=naechste(i+1);let j=i+1;while(j<ende&&!l[j].trim())j++;
    const u=/^(#+)\s+(.*)$/.exec(l[j]||''),titel=u?glatt(entzeichnet(flach(u[2])).replace(/\n/g,' ')):'';
    if(art[1]==='gliederung'){const e=ebene?Number(ebene[1]):1;pfad.length=Math.max(0,Math.min(pfad.length,e-1));if(titel)pfad.push(titel)}
    else if(u){
      const m=/^((?:§§?|Art\.?|Artikel)\s*\d+[a-z]*(?:\s*(?:bis|und|,)\s*§?\s*\d+[a-z]*)*)\s*([\s\S]*)$/.exec(titel),a=/^(Anlage|Anhang)\s*([\dIVX]+[a-z]?)?\b\s*([\s\S]*)$/.exec(titel);
      if(m||a){
        const k=bloecke(l.slice(j+1,ende)),nr=m?m[1].replace(/\s+/g,' '):(a[1]+(a[2]?' '+a[2]:'')),schluessel=m?nummerAus(nr).toLowerCase():a[1].toLowerCase()+(a[2]?'-'+a[2].toLowerCase():'');
        teile.push({schluessel,nr,titel:(m?m[2]:a[3]).trim(),gliederung:[...pfad],inhalt:m?absaetze(k):k.length?[['a','',k]]:[]});
      }
    }
    i=ende;
  }
  return fertig({giltAb:'',stand:feld('stand'),bau:/^\d{8}/.test(bau)?bau.slice(0,4)+'-'+bau.slice(4,6)+'-'+bau.slice(6,8):'',angekuendigt:[],teile});
}

// ---------- Gemeinsam ----------
/* Der Text eines Teils, wie ihn Suche und Assistent lesen. saetze: die Nummern der Sätze mitschreiben. */
export function volltext(inhalt,{saetze=true}={}){
  const satz=t=>saetze?t.replace(/⟨(\d+[a-z]?)⟩/g,(g,n)=>hoch(n)):t.replace(/⟨\d+[a-z]?⟩/g,''),r=[];
  const geh=(k,ein)=>{for(const x of k){
    if(x[0]==='a'){const vor=r.length;geh(x[2],ein);if(x[1]){if(r.length>vor)r[vor]='('+x[1]+') '+r[vor];else r.push('('+x[1]+')')}}
    else if(x[0]==='p')r.push(ein+satz(x[1]));
    else if(x[0]==='l')for(const [z,n] of x[1]){const vor=r.length;geh(n,ein+'  ');if(r.length>vor)r[vor]=ein+z+' '+r[vor].trimStart();else r.push(ein+z)}
    else if(x[0]==='t')for(const z of [...x[1],...x[2]])r.push(ein+z.map(c=>satz(c[0]).replace(/\n/g,' ')).join(' | '));
    else if(x[0]==='b')r.push(ein+'[Abbildung: '+x[1]+']');
    else if(x[0]==='f')r.push(satz(x[1]));
  }};
  geh(inhalt,'');return r.join('\n');
}
function fertig(v){
  const gesehen=new Set();
  v.teile=v.teile.filter(t=>{let k=t.schluessel,i=2;while(gesehen.has(k))k=t.schluessel+'-'+i++;gesehen.add(k);t.schluessel=k;return true});
  // Für die Suche ohne die Nummern der Sätze: «¹Rettungswege» wäre ein anderes Wort als «Rettungswege».
  for(const t of v.teile)t.volltext=volltext(t.inhalt,{saetze:false});
  return v;
}
/* Nur ein Teil eines Gesetzes: '631-650v' (Paragrafen in der Reihenfolge des Gesetzes). */
export function auswahl(v,bereich){
  if(!bereich)return v;
  const zahl=k=>{const m=/^(\d+)([a-z]*)$/.exec(k);return m?Number(m[1])*1000+(m[2]?m[2].charCodeAt(0)-96:0):NaN},g=s(bereich).split(',').map(b=>b.trim().split('-').map(zahl)),drin=n=>g.some(([a,b])=>n>=a&&n<=(b??a));
  return {...v,teile:v.teile.filter(t=>drin(zahl(t.schluessel)))};
}

// ---------- Zip ----------
/* Die erste Datei eines Zips, deren Name passt. Nur, was die Quelle schickt: gespeichert oder mit Deflate gepackt. */
export async function ausZip(bytes,passt){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;
  while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('kein_zip');
  let p=d.getUint32(e+16,true);const zahl=d.getUint16(e+10,true),name=new TextDecoder();
  for(let i=0;i<zahl;i++){
    if(p+46>b.length||d.getUint32(p,true)!==0x02014b50)throw Error('zip_ungueltig');
    const art=d.getUint16(p+10,true),gepackt=d.getUint32(p+20,true),gross=d.getUint32(p+24,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),kl=d.getUint16(p+32,true),ort=d.getUint32(p+42,true),n=name.decode(b.subarray(p+46,p+46+nl));
    if(passt(n)){
      if(gross>20e6)throw Error('zip_zu_gross');
      const von=ort+30+d.getUint16(ort+26,true)+d.getUint16(ort+28,true),teil=b.slice(von,von+gepackt);
      if(art===0)return teil;if(art!==8)throw Error('zip_art');
      return new Uint8Array(await new Response(new Blob([teil]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    }
    p+=46+nl+xl+kl;
  }
  return null;
}
