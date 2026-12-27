// TBA Office · Vorschriften lesen (25.12.2026, Claude). Aus den amtlichen Quellen wird eine Form für alle: Zip und XML des Bürgerservice
// BAYERN.RECHT (byrecht-norm), Bundesgesetze und das Landesrecht von Brandenburg und Nordrhein-Westfalen als Markdown (Abzug der amtlichen
// Portale) und die Seiten von REVOSax (Sachsen). Rein, ohne Netz und Datenbank.
//
//   Vorschrift {giltAb, stand, angekuendigt:[{titel, vom, fundstelle}], teile:[Teil]}
//   Teil       {schluessel:'31', nr:'Art. 31', titel, gliederung:[…], inhalt:[Knoten], volltext}
//   Knoten     ['a', Nummer, [Knoten]] Absatz · ['p', Text] · ['l', [[Zeichen, [Knoten]], …]] Aufzählung
//              ['t', Kopfzeilen, Zeilen] Tabelle, Zelle [Text, Spalten, Zeilen] · ['b', Name] Abbildung des amtlichen Textes · ['f', Text] Fußnote
//   Text       reiner Text; ⟨2⟩ ist die amtliche Nummer eines Satzes, Hoch- und Tiefgestelltes sind Zeichen (m², CO₂).
// Wer das Lesen verbessert, hebt LESUNG: Dann werden die Texte ersetzt, ohne dass eine neue Fassung entsteht. Für einen einzelnen Text der Ablage steht
// dasselbe als lesung in seiner Datei (scripts/vorschriften/aus_pdf.py), für ein Gesetz von einer amtlichen Seite an seinem Eintrag in quellen.mjs: Dann wird nur dieser ersetzt.
export const LESUNG=7;

const s=v=>v===null||v===undefined?'':String(v);
const HOCH=Object.fromEntries([...'0123456789+-–−()nia¹²³'].map((c,i)=>[c,[...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁻⁽⁾ⁿⁱᵃ¹²³'][i]]));
const TIEF=Object.fromEntries([...'0123456789+-–−()aeijoruvx'].map((c,i)=>[c,[...'₀₁₂₃₄₅₆₇₈₉₊₋₋₋₍₎ₐₑᵢⱼₒᵣᵤᵥₓ'][i]]));
const gestellt=(t,m,auf)=>{t=s(t).trim();return !t?'':[...t].every(c=>m[c])?[...t].map(c=>m[c]).join(''):auf+t};
export const hoch=t=>gestellt(t,HOCH,'^'),tief=t=>gestellt(t,TIEF,'_');
// Ein Zeilenumbruch der Quelle ist keiner im Text; ein gewollter (br) steht als \n.
// Ein Wort, das eine schmale Spalte trennt («Geschoss-», neue Zeile, «flächenzahl»), ist eines; «Wohn- und Nutzfläche» bleibt.
const GETRENNT=/([a-zäöüß])-\n(?!(?:und|oder|bzw|beziehungsweise|sowie|bis|als|noch|auch|u)(?![a-zäöüß]))(?=[a-zäöüß])/g;
const glatt=t=>t.replace(/[ \t\r\u00a0]+/g,' ').replace(/ ?\n ?/g,'\n').replace(GETRENNT,'$1').replace(/ +([,;:.])(?=\s|$)/g,'$1').replace(/(⟨\d+[a-z]?⟩) /g,'$1').trim();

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
  .replace(/_\(([^()]{1,12})\)/g,(g,x)=>tief(x)).replace(/\^\(([^()]{1,12})\)/g,(g,x)=>hoch(x)).replace(/<\/?(?:sup|sub|u|em|strong)>/g,'').replace(/(\d\s?[cdkm]?m)([23])(?![\w²³])/g,(g,x,z)=>x+hoch(z)).replace(/\\([\\`*_{}\[\]()#+\-.!|<>~^])/g,'$1');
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
/* Nordrhein-Westfalen schreibt Aufzählungen als einzelne Absätze («1. …», «a) …», «aa) …»). Sie werden zu Listen, ineinander, solange die Zeichen weiterzählen.
   Manchmal fehlt der Abstand («1.die Berufsbezeichnung») oder der Punkt («2 Vorräumen»). Ein Absatz ohne Zeichen gehört zu dem Punkt davor, wenn die
   Aufzählung danach weiterzählt: als Schlusswort nach einer inneren Aufzählung («abgewichen wird, oder») oder als abgerissene Zeile. Sonst endet sie dort. */
const MONAT='Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember',ZEICHEN_AM_ANFANG=new RegExp('^(\\d+[a-z]?\\.|([a-z])\\2\\)|[a-z]\\))(?:\\s+|(?=[A-Za-zÄÖÜäöü„(]))(?!(?:'+MONAT+')\\b)([\\s\\S]+)$');
const artVon=z=>/^\d/.test(z)?1:/^([a-z])\1\)$/.test(z)?3:2,wert=z=>{const m=/^(\d+)([a-z]?)/.exec(z);return m?Number(m[1])*100+(m[2]?m[2].charCodeAt(0)-96:0):z.charCodeAt(0)};
const zaehltWeiter=(a,b)=>artVon(a)===artVon(b)&&(wert(b)===wert(a)+1||artVon(a)===1&&wert(b)===(Math.floor(wert(a)/100)+1)*100);
export function listen(k){
  const r=[],st=[],zeichen=x=>x&&x[0]==='p'?ZEICHEN_AM_ANFANG.exec(x[1]):null,am=e=>e.punkt[1][e.punkt[1].length-1];
  const weiter=i=>{for(let j=i+1;j<k.length;j++){const m=zeichen(k[j]);if(m)return st.findLastIndex(e=>zaehltWeiter(e.punkt[0],m[1]))}return -1};
  const dazu=(x,i)=>{
    const e=st[st.length-1];if(!e)return false;
    const ende=am(e),text=ende[0]==='p'?ende[1]:'',offen=/[^.,;:]$/.test(text),anhaengen=()=>{if(x[0]==='p'&&offen)ende[1]+=' '+x[1];else e.punkt[1].push(x);e.eigen=true;return true};
    // «2. Gebäudeklasse 2:» und darunter, was sie ist
    if(x[0]==='p'&&e.punkt[1].length===1&&/:$/.test(text)){e.punkt[1].push(x);return true}
    if(x[0]==='p'&&/^-[a-zäöü]/.test(x[1])&&offen){ende[1]+=' '+x[1];return true}
    const t=weiter(i);
    if(t>=0&&t<st.length-1){st.length=t+1;st[t].punkt[1].push(x);st[t].innen=st[t].punkt;return true}
    if(e.innen===e.punkt&&t>=0)return anhaengen();
    if(t<0)return !!e.eigen&&(x[0]!=='p'||offen)&&anhaengen();
    return (x[0]!=='p'||/^(?:und|oder|sowie)$/.test(x[1])||offen&&(/^(?:und|oder|sowie) /.test(x[1])||e.liste[1].length===1||e.eigen))&&anhaengen();
  };
  for(let i=0;i<k.length;i++){
    const x=k[i];let m=zeichen(x);
    if(!m&&x[0]==='p'&&st.length){const z=/^(\d{1,2}) (?=[A-ZÄÖÜa-zäöü])([\s\S]+)$/.exec(x[1]);if(z&&zaehltWeiter(st[st.length-1].punkt[0],z[1]+'.'))m=[x[1],z[1]+'.','',z[2]]}
    if(!m){if(!dazu(x,i)){st.length=0;r.push(x)}continue}
    const art=artVon(m[1]),punkt=[m[1],[['p',m[3]]]],t=st.findIndex(e=>artVon(e.punkt[0])===art);
    if(t>=0){st.length=t+1;if(wert(m[1])<=wert(st[t].punkt[0]))st.pop();else{st[t].liste[1].push(punkt);st[t].punkt=punkt;continue}}
    else if(!/^(?:1\.|a\)|aa\))$/.test(m[1]))while(st.length&&artVon(st[st.length-1].punkt[0])>art)st.pop();
    const liste=['l',[punkt]],oben=st[st.length-1];(oben?oben.punkt[1]:r).push(liste);st.push({liste,punkt});
  }
  return r;
}
/* Und seine Überschriften stehen am Ende des Paragrafen davor: «Dritter Teil», «Bauliche Anlagen». Wo ein Inhaltsverzeichnis da ist, sagt es, welcher
   Paragraf wohin gehört; sonst zählen die fetten Zeilen. Buch, Teil, Kapitel, Abschnitt, Unterabschnitt. */
const RANG={buch:0,teil:1,kapitel:2,abschnitt:3,unterabschnitt:4,titel:4},GLIEDERT=/^(?:(?:Erst|Zweit|Dritt|Viert|Fünft|Sechst|Sieb(?:en)?t|Acht|Neunt|Zehnt|Elft|Zwölft)er\s+)?(Buch|Teil|Kapitel|Abschnitt|Unterabschnitt|Titel)\b(?:\s+[\dIVX]+[a-z]?\b)?/;
const zeileOhne=z=>glatt(entzeichnet(flach(z.replace(/^\s*\*\*|\*\*\s*$/g,'')))),kenn=z=>zeileOhne(z).toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
function rein(pfad,m,text){const rang=RANG[m[1].toLowerCase()];while(pfad.length&&pfad[pfad.length-1].rang>=rang)pfad.pop();pfad.push({rang,text})}
function inhaltsverzeichnis(l){
  const wohin=new Map(),zeilen=new Set(),pfad=[];let offen=false;
  for(const z of l){
    if(!z.trim()||/^>/.test(z))continue;const t=zeileOhne(z),p=/^§\s*(\d+\s?[a-z]?)\b/.exec(t),m=GLIEDERT.exec(t);
    if(p){wohin.set(p[1].replace(/\s/g,'').toLowerCase(),pfad.map(x=>x.text));offen=false}
    else if(m){rein(pfad,m,t);zeilen.add(kenn(z));offen=true}
    else if(offen){pfad[pfad.length-1].text+=' '+t;zeilen.add(kenn(z))}
  }
  return {wohin,zeilen};
}
function ueberschriften(l,ab,bis,bekannt){
  let e=bis;while(e>ab&&(!l[e-1].trim()||/^>/.test(l[e-1])||/^\*\*[^*]+\*\*\s*$/.test(l[e-1])||bekannt.has(kenn(l[e-1]))))e--;
  const r=[];for(const z of l.slice(e,bis)){if(!z.trim()||/^>/.test(z))continue;const f=zeileOhne(z),m=GLIEDERT.exec(f);if(m)r.push([m,f]);else if(r.length)r[r.length-1][1]+=' '+f}
  return {ende:r.length?e:bis,l:r};
}
/* In Brandenburg stehen Ort, Tag und Unterschrift am Ende des letzten Paragrafen und danach der Kopf der Anlage: «**Anlage**», «(zu § 2)». */
function anlageAmEnde(l,ab,bis){
  let a=-1,u=-1;for(let i=ab;i<bis;i++){if(u<0&&/^Potsdam, (?:den|am) /.test(l[i]))u=i;if(/^\*\*(Anlage|Anhang)(?:\s+[\dIVX]+[a-z]?)?\*\*\s*$/.test(l[i]))a=i}
  if(a<0)return u<0?null:{ab:u};
  const m=/^\*\*(Anlage|Anhang)(?:\s+([\dIVX]+[a-z]?))?\*\*/.exec(l[a]);let n=a+1;while(n<bis&&!l[n].trim())n++;const zu=(/^\(zu [^)]*\)\s*$/.exec(s(l[n]))||[''])[0].trim();
  return {ab:u>=0&&u<a?u:a,name:m[1],nr:m[2]||'',zu,nach:zu?n+1:a+1};
}
/* Brandenburg nennt vor dem Gesetz, was beschlossen ist und noch nicht gilt: «Weitere Änderungen in den §§ 1 und 66 durch Artikel 2 des Gesetzes vom
   29. Juni 2026 (GVBl. I Nr. 20 S. 22) treten am 14. Januar 2027 in Kraft.» */
const tagAus=t=>{const m=new RegExp('(\\d{1,2})\\.\\s*('+MONAT+')\\s*(\\d{4})').exec(s(t));return m?m[3]+'-'+String(MONAT.split('|').indexOf(m[2])+1).padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
export function hinweise(t){
  const r=[],tag='\\d{1,2}\\. \\p{L}+ \\d{4}',form=new RegExp('^([\\s\\S]*?) vom ('+tag+') \\(([^()]*)\\) tr(?:itt|eten) am ('+tag+')(?: und (?:am )?'+tag+')? in Kraft','u');
  for(const x of s(t).replace(/\*/g,'').split(/Hinweis:\s*(?=Weitere)|(?=Hinweis:|Weitere Änderung)/)){
    const m=form.exec(x);if(!m)continue;const vom=tagAus(m[2]),ab=tagAus(m[4]),w=/^Weitere Änderung(?:en)?\s*(.*?)\s*durch ([\s\S]*)$/.exec(m[1]);if(!vom||!ab)continue;
    // «in der Inhaltsübersicht und den §§ 59 und 60» → «Inhaltsübersicht, §§ 59 und 60»
    r.push({titel:glatt((w?w[2]:m[1]).replace(/^(?:Hinweis:|Weitere Änderung(?:en)?)\s*/,'').replace(/^(?:De[rs]|Die|Das|de[rs]) /,'')).replace(/ de[rs] (?:Gesetzes|Verordnung)$/,'').replace(/^Gesetzes$/,'Gesetz'),vom,fundstelle:glatt(m[3]),ab,
      was:glatt(w?.[1]||'').replace(/^(?:in|an) /,'').replace(/^(?:der|dem|den) /,'').replace(/ (?:und|sowie) (?:in )?(?:der|dem|den) (?=§|Anlage|Anhang)/g,', ')});
  }
  return r;
}
/* Eine Anlage, deren Abschnitte als Striche einer Liste dastehen (HOAI, Anlage 1: «– 1.2.2 Leistungsbild Bauphysik», darunter «– (1) Die Grundleistungen …»):
   Jede Nummer wird ein Abschnitt für sich, «(1)» das Zeichen ihres Absatzes. Alles andere bleibt, wie es ist. */
const ABSCHNITT=/^(\d{1,2}(?:\.\d{1,2})+)\s+(?=[A-ZÄÖÜ])/,ZAEHLT=/^(\(\d+[a-z]?\))\s+/;
function abschnitte(k){
  const erste=n=>n?.[0]?.[0]==='p'?n[0][1]:'',l=k.length===1&&k[0][0]==='l'?k[0][1]:[];
  if(l.filter(([z,n])=>z==='–'&&ABSCHNITT.test(erste(n))).length<Math.max(3,l.length*.8))return [['a','',k]];
  const ohneStrich=x=>x[0]!=='l'?x:['l',x[1].map(([z,n])=>{const m=z==='–'&&ZAEHLT.exec(erste(n)),r=n.map(ohneStrich);return m?[m[1],[['p',erste(n).slice(m[0].length)],...r.slice(1)]]:[z,r]})];
  return l.map(([z,n])=>{const m=ABSCHNITT.exec(erste(n)),r=n.map(ohneStrich);return m?['a',m[1],[['p',erste(n).slice(m[0].length)],...r.slice(1)]]:['a','',[['l',[[z,r]]]]]});
}
/* BRAVORS zählt innerhalb einer Nummer mit Buchstaben («Nummer 1 Buchstabe a»); der Abzug schreibt auch dort «1.». */
const ALPHABET='abcdefghijklmnopqrstuvwxyz';
export function buchstaben(k,tiefe=0){
  return k.map(x=>{
    if(x[0]==='a')return [x[0],x[1],buchstaben(x[2])];if(x[0]!=='l')return x;
    const zaehlt=x[1].every(([z],i)=>z===i+1+'.'),marke=i=>ALPHABET[i].repeat(tiefe)+')',um=tiefe>0&&zaehlt&&x[1].length<=26;
    return ['l',x[1].map(([z,n],i)=>[um?marke(i):z,buchstaben(n,/^\d+\.$/.test(z)?tiefe+1:0)])];
  });
}
export function ausMarkdown(md,{land='',heute=new Date().toISOString().slice(0,10)}={}){
  const t=s(md).replace(/\r/g,''),kopf=/^---\n([\s\S]*?)\n---\n/.exec(t);if(!kopf)throw Error('kein_kopf');
  const feld=k=>(new RegExp('^'+k+':\\s*(.*)$','m').exec(kopf[1])||[])[1]?.trim().replace(/^'(.*)'$/,'$1').replace(/^"(.*)"$/,'$1')||'';
  const bau=feld('builddate'),ab=feld('gilt_ab'),teile=[],pfad=[],raenge=[],l=t.slice(kopf[0].length).split('\n').filter(z=>land!=='BB'||z.trim()!=='Einzelnorm');let i=0,vorspann='',anlage=null;
  const erster=l.findIndex(z=>/^#+\s+§\s*\d/.test(z)),verz=land==='NW'?inhaltsverzeichnis(l.slice(0,Math.max(0,erster))):{wohin:new Map(),zeilen:new Set()};
  const naechste=j=>{while(j<l.length&&!/^<!-- (norm|gliederung) /.test(l[j]))j++;return j};
  i=naechste(0);
  while(i<l.length){
    const art=/^<!-- (norm|gliederung) /.exec(l[i]),ebene=/ ebene="(\d+)"/.exec(l[i]),grenze=naechste(i+1);let j=i+1;while(j<grenze&&!l[j].trim())j++;
    const u=/^(#+)\s+(.*)$/.exec(l[j]||''),titel=u?glatt(entzeichnet(flach(u[2])).replace(/\n/g,' ')):'',danach=land==='NW'&&art[1]==='norm'?ueberschriften(l,j+1,grenze,verz.zeilen):{ende:grenze,l:[]},an=land==='BB'?anlageAmEnde(l,j+1,grenze):null,ende=an?an.ab:danach.ende;
    if(art[1]==='gliederung'){const e=ebene?Number(ebene[1]):1;pfad.length=Math.max(0,Math.min(pfad.length,e-1));if(titel)pfad.push(titel)}
    else if(u){
      const m=/^((?:§§?|Art\.?|Artikel)\s*\d+[a-z]*(?:\s*(?:bis|und|,)\s*§?\s*\d+[a-z]*)*)\s*([\s\S]*)$/.exec(titel),a=/^(Anlage|Anhang)\s*([\dIVX]+[a-z]?)?\b\s*([\s\S]*)$/.exec(titel);
      if(m||a){
        const k=bloecke(l.slice(j+1,ende)),nr=m?m[1].replace(/\s+/g,' '):(a[1]+(a[2]?' '+a[2]:'')),schluessel=m?nummerAus(nr).toLowerCase():a[1].toLowerCase()+(a[2]?'-'+a[2].toLowerCase():''),inhalt=m?absaetze(k):k.length?abschnitte(k):[];
        teile.push({schluessel,nr,titel:(m?m[2]:a[3]).trim(),gliederung:land==='NW'?verz.wohin.get(schluessel)||raenge.map(x=>x.text):[...pfad],inhalt:land==='NW'?inhalt.map(x=>[x[0],x[1],listen(x[2])]):inhalt});
      }
      // Brandenburg: was ohne Nummer auf den Kopf der Anlage folgt, gehört zu ihr
      else if(anlage&&!/^Anlagen$|^Fußnoten$/.test(titel)){const k=bloecke(l.slice(j+1,ende)),a=anlage.inhalt[0]||(anlage.inhalt[0]=['a','',[]]);if(!anlage.titel)anlage.titel=titel+(anlage.zu?' '+anlage.zu:'');else a[2].push(['p',titel]);a[2].push(...k)}
      // «Abschnitt 1» und darunter, als eigener Eintrag ohne Text, wie er heißt
      else if(pfad.length&&/^(Buch|Teil|Kapitel|Abschnitt|Unterabschnitt|Titel)\s+[\dIVX]+[a-z]?$/.test(pfad[pfad.length-1])&&!l.slice(j+1,ende).join('').trim())pfad[pfad.length-1]+=' '+titel;
      else if(!teile.length)vorspann+=l.slice(j+1,ende).join('\n')+'\n';
    }
    for(const [m,f] of danach.l)rein(raenge,m,f);
    if(an&&an.name){anlage={schluessel:an.name.toLowerCase()+(an.nr?'-'+an.nr.toLowerCase():''),nr:an.name+(an.nr?' '+an.nr:''),titel:'',zu:an.zu,gliederung:[],inhalt:[]};const k=bloecke(l.slice(an.nach,grenze));if(k.length)anlage.inhalt.push(['a','',k]);teile.push(anlage)}
    i=grenze;
  }
  for(const x of teile){delete x.zu;if(land==='BB')x.inhalt=buchstaben(x.inhalt)}
  // Das Land nennt den ersten Tag dieser Fassung; ein späterer als heute ist noch nicht ihrer.
  return fertig({giltAb:/^\d{4}-\d{2}-\d{2}$/.test(ab)&&ab<=heute?ab:'',stand:feld('stand').replace(/\[(Nr\. ?\d+)\]/g,'$1').replace(/\bS\.(?=\d)/g,'S. '),bau:/^\d{8}/.test(bau)?bau.slice(0,4)+'-'+bau.slice(4,6)+'-'+bau.slice(6,8):'',angekuendigt:land==='BB'?hinweise(vorspann).filter(x=>x.ab>heute):[],teile});
}

// ---------- Sachsen ----------
/* Die Seiten von REVOSax: HTML, wie es der Browser liest. Leere Zeichen (br, img) haben kein Ende; ein vergessenes Ende schließt das nächste größere. */
const LEER=new Set(['br','img','hr','input','meta','link','col','wbr','source']);
export function htmlBaum(t){
  const wurzel={n:'',a:{},k:[]},st=[wurzel];t=s(t).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,'').replace(/&(?:amp;)?nbsp;?/g,'&nbsp;');
  for(const m of t.matchAll(/<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|</g)){
    const oben=st[st.length-1];
    if(m[4]!==undefined)oben.k.push(entzeichnet(m[4]));
    else if(!m[2]){if(m[0]==='<')oben.k.push('<')}
    else{
      const n=m[2].toLowerCase();
      if(m[1]){const i=st.map(x=>x.n).lastIndexOf(n);if(i>0)st.length=i}
      else{const a={};for(const x of m[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g))a[x[1].toLowerCase()]=entzeichnet(x[2]??x[3]??x[4]??'');const e={n,a,k:[]};oben.k.push(e);if(!LEER.has(n)&&!/\/\s*$/.test(m[3]))st.push(e)}
    }
  }
  return wurzel;
}
const klasse=(e,k)=>s(e?.a?.class).split(/\s+/).includes(k),finde=(e,p)=>{for(const x of e?.k||[])if(x.n){if(p(x))return x;const y=finde(x,p);if(y)return y}return null};
function rvZeile(e){
  let t='';
  for(const [i,x] of e.k.entries()){
    // Eine hochgestellte Zahl direkt vor einem Großbuchstaben zählt den Satz, auch wenn die Seite sie nicht so nennt: «¹Für», nicht «m²».
    const satz=()=>klasse(x,'satzzahl')||/^\s*\d{1,2}\s*$/.test(roh(x))&&/(^|\s)$/.test(t)&&/^[A-ZÄÖÜ„]/.test(typeof e.k[i+1]==='string'?e.k[i+1]:'');
    if(typeof x==='string')t+=x.replace(/\s+/g,' ');
    else if(x.n==='sup')t+=satz()?'⟨'+roh(x).trim()+'⟩':hoch(roh(x));
    else if(x.n==='sub')t+=tief(roh(x));
    else if(x.n==='br')t+='\n';
    else if(x.n==='a'&&klasse(x,'fussnote_link'))continue;
    else if(x.n!=='img')t+=rvZeile(x);
  }
  return t;
}
/* Eine Liste ist dort eine Tabelle aus dt und dd: Zeichen der ersten Stufe, Zeichen der zweiten, Text. Eine leere erste Stelle setzt den Punkt darüber fort. */
function rvListe(dl){
  const wurzel=[],st=[];let zeichen=[];
  const lege=(z,inhalt)=>{
    const tiefe=z.reduce((m,x,i)=>x?i:m,-1);
    if(tiefe<0){const o=st[st.length-1];(o?o[1]:wurzel).push(...inhalt);return}
    z.forEach((x,i)=>{
      if(!x)return;st.length=Math.min(st.length,i);const ziel=i?st[i-1]?.[1]||wurzel:wurzel;let liste=ziel[ziel.length-1];if(!liste||liste[0]!=='l'){liste=['l',[]];ziel.push(liste)}
      const punkt=[x,i===tiefe?inhalt:[]];liste[1].push(punkt);st[i]=punkt;
    });
  };
  for(const x of dl.k){
    if(x.n==='dt')zeichen=[glatt(roh(x))];
    else if(x.n==='dd'&&/(^|\s)td_\d/.test(s(x.a.class))&&!klasse(x,'last'))zeichen.push(glatt(roh(x)));
    else if(x.n==='dd'){lege(zeichen,rvKnoten(x));zeichen=zeichen.map(()=>'')}
  }
  return wurzel;
}
const BLOCK=new Set(['p','dl','ul','ol','table','div','section']);
function rvKnoten(e){
  const r=[];let lose={k:[]};const absatz=q=>{const t=glatt(rvZeile(q));if(t)r.push(['p',t])},schliess=()=>{if(lose.k.length)absatz(lose);lose={k:[]}};
  for(const x of e.k){
    if(typeof x==='string'||!BLOCK.has(x.n)){if(x.n==='img'){schliess();r.push(['b',s(x.a.alt).trim()||'Abbildung'])}else if(!/^h\d$/.test(s(x.n)))lose.k.push(x);continue}
    schliess();
    if(x.n==='p'){absatz(x);for(const b of alle(x,'img'))r.push(['b',s(b.a.alt).trim()||'Abbildung'])}
    else if(x.n==='dl')r.push(...rvListe(x));
    else if(x.n==='ul'||x.n==='ol'){const l=kinder(x,'li').map((li,i)=>[x.n==='ol'?i+1+'.':'–',rvKnoten(li)]);if(l.length)r.push(['l',l])}
    else if(x.n==='table'){const z=q=>kinder(q,'tr').map(tr=>tr.k.filter(c=>c.n==='td'||c.n==='th').map(c=>[rvKnoten(c).map(y=>y[0]==='p'?y[1]:volltext([y])).join('\n'),Math.max(1,Number(c.a.colspan)||1),Math.max(1,Number(c.a.rowspan)||1)])).filter(tr=>tr.some(c=>c[0]));r.push(['t',kinder(x,'thead').flatMap(z),[...z(x),...kinder(x,'tbody').flatMap(z)]])}
    else r.push(...rvKnoten(x));
  }
  schliess();return r;
}
const ROEMISCH=/^([IVX]+)\.\s*([\s\S]*)$/;
/* Die Anlage einer Verwaltungsvorschrift ist oft eine einzige lange Liste: Jede römische Nummer dort wird ein eigener Teil, was danach lose folgt, gehört dazu. */
function rvRoemisch(k){
  const r=[];for(const x of k){
    if(x[0]==='l'&&x[1].some(([m])=>ROEMISCH.test(m))){for(const [m,inhalt] of x[1]){const z=ROEMISCH.exec(m);if(z){const kopf=inhalt[0]?.[0]==='p'&&inhalt.length>1?inhalt[0][1].replace(/:$/,''):'';r.push({z:z[1],titel:kopf,inhalt:kopf?inhalt.slice(1):[...inhalt]})}else r.at(-1)?.inhalt.push(['l',[[m,inhalt]]])}}
    else if(r.length&&!(x[0]==='p'&&/^(?:Anhänge|Anlagen)$/.test(x[1])))r.at(-1).inhalt.push(x);
  }
  return r;
}
export function ausRevosax(html,{heute=new Date().toISOString().slice(0,10),nummern=false}={}){
  const w=htmlBaum(html),text=finde(w,x=>x.a.id==='lesetext'),zitat=finde(w,x=>klasse(x,'vollzitat'));if(!text)throw Error('kein_revosax');
  const ab=tagAus((/Fassung gültig ab:\s*([^<]{6,40})/.exec(entzeichnet(s(html)))||[])[1]),teile=[],pfad=[];
  const einer=(e,titel,m,a)=>{
    const nr=m?(m[1].startsWith('§')?'§ ':'Art. ')+m[2]:a[1]+(a[2]?' '+a[2]:''),k=[];for(const x of rvKnoten({k:e.k.filter(x=>x.n!=='section'&&x.n!=='footer')})){if(x[0]==='p'&&/^Dresden, (?:den|am) /.test(x[1]))break;k.push(x)}
    teile.push({schluessel:m?m[2].toLowerCase():a[1].toLowerCase()+(a[2]?'-'+a[2].toLowerCase():''),nr,titel:glatt(m?m[3]:a[3]),gliederung:pfad.map(x=>x[1]),inhalt:m?absaetze(k):k.length?[['a','',k]]:[]});
  };
  const geh=e=>{for(const x of e.k)if(x.n==='section'){
    const titel=glatt(s(x.a.title).replace(/\s+/g,' ')),ebene=Number(x.a['data-level'])||1,m=/^(§|Art\.?|Artikel)\s*(\d+\s?[a-z]?)\b\s*([\s\S]*)$/.exec(titel),a=/^(Anlage|Anhang)\s*([\dIVX]+[a-z]?)?\b\s*([\s\S]*)$/.exec(titel);
    if(m)m[2]=m[2].replace(/\s/g,'');while(pfad.length&&pfad[pfad.length-1][0]>=ebene)pfad.pop();
    const v=nummern&&!m&&!a&&ROEMISCH.exec(titel);
    if(v)teile.push({schluessel:v[1].toLowerCase(),nr:'Abschnitt '+v[1],titel:glatt(v[2]),gliederung:pfad.map(x=>x[1]),inhalt:[['a','',rvKnoten({k:x.k.filter(y=>y.n!=='section'&&y.n!=='footer')}).filter(y=>!(y[0]==='p'&&/^Dresden, (?:den|am) |^Der Staatsminister|^Die Staatsministerin/.test(y[1])))]]});
    else if(nummern&&a){const l=rvRoemisch(rvKnoten({k:x.k.filter(y=>y.n!=='section'&&y.n!=='footer')})),h=finde(x,y=>y.n==='h5'),name=a[1]+(a[2]?' '+a[2]:''),dazu=glatt(a[3]||(h?rvZeile(h):'')).replace(/\s+/g,' ');if(l.length)for(const y of l)teile.push({schluessel:name.toLowerCase().replace(/\s+/g,'-')+'-'+y.z.toLowerCase(),nr:name+' '+y.z,titel:glatt(y.titel),gliederung:[...pfad.map(z=>z[1]),(name+(dazu?' '+dazu:''))],inhalt:[['a','',y.inhalt]]});else einer(x,titel,m,a)}
    else if(m||a)einer(x,titel,m,a);else if(titel&&!/^(Gesetz|Verordnung|Inhaltsübersicht|Bekanntmachung)$/.test(titel))pfad.push([ebene,titel]);
    geh(x);
  }else if(x.n)geh(x)};
  geh(text);if(!teile.length)throw Error('revosax_ohne_paragrafen');
  return fertig({giltAb:ab&&ab<=heute?ab:'',stand:glatt(zitat?rvZeile(zitat):'').replace(/^Vollzitat:\s*/,''),angekuendigt:[],teile});
}

// ---------- Gemeinsam ----------
/* Der Text eines Teils, wie ihn Suche und Assistent lesen. saetze: die Nummern der Sätze mitschreiben. */
export function volltext(inhalt,{saetze=true}={}){
  const satz=t=>saetze?t.replace(/⟨(\d+[a-z]?)⟩/g,(g,n)=>hoch(n)):t.replace(/⟨\d+[a-z]?⟩/g,''),r=[];
  const geh=(k,ein)=>{for(const x of k){
    if(x[0]==='a'){const vor=r.length,nr=/\./.test(x[1])?x[1]:'('+x[1]+')';geh(x[2],ein);if(x[1]){if(r.length>vor)r[vor]=nr+' '+r[vor];else r.push(nr)}}
    else if(x[0]==='p')r.push(ein+satz(x[1]));
    else if(x[0]==='l')for(const [z,n] of x[1]){const vor=r.length;geh(n,ein+'  ');if(r.length>vor)r[vor]=ein+z+' '+r[vor].trimStart();else r.push(ein+z)}
    else if(x[0]==='t')for(const z of [...x[1],...x[2]])r.push(ein+z.map(c=>satz(c[0]).replace(/\n/g,' ')).join(' | '));
    else if(x[0]==='b')r.push(ein+(x.length>2?[x[2],x[3]].filter(Boolean).join('\n'):'[Abbildung: '+x[1]+']'));
    else if(x[0]==='f')r.push(satz(x[1]));
  }};
  geh(inhalt,'');return r.join('\n');
}
function fertig(v){
  const gesehen=new Set();
  v.teile=v.teile.filter(t=>{let k=t.schluessel,i=2;while(gesehen.has(k))k=t.schluessel+'-'+i++;gesehen.add(k);t.schluessel=k;return true});
  // Für die Suche ohne die Nummern der Sätze: «¹Rettungswege» wäre ein anderes Wort als «Rettungswege».
  // «(zu § 34 Absatz 4)Grundleistungen»: In der Quelle steht dort ein Umbruch.
  for(const t of v.teile){t.titel=s(t.titel).replace(/\)(?=[A-ZÄÖÜ][a-zäöüß])/g,') ');t.volltext=volltext(t.inhalt,{saetze:false})}
  return v;
}
/* Ein Text aus der eigenen Ablage (vorschriften-texte/<id>.json, aus dem amtlichen PDF gelesen): {giltAb, stand, teile:[…], kuenftig?}.
   kuenftig: was schon verkündet ist und an einem späteren Tag gilt: [{ab, vom, fundstelle, titel, stand, teile: nur die geänderten, weg: Schlüssel, nach: {neu: davor}}].
   Am Tag selbst steht es im Text, ohne dass jemand etwas tut; bis dahin sagt die Vorschrift, ab wann welche Paragrafen anders lauten. heute: JJJJ-MM-TT. */
const PARA=/^\d+[a-z]?$/;
function bereiche(schluessel){
  const l=schluessel.filter(k=>PARA.test(k)),r=[];for(const k of l){const n=Number(k),v=r.at(-1);if(v&&Number.isInteger(n)&&n===v[1]+1)v[1]=n;else r.push([k,n])}
  const w=r.map(([von,bis])=>String(bis)==='NaN'||String(bis)===von?von:Number(bis)===Number(von)+1?von+', '+bis:von+' bis '+bis),n=schluessel.length-l.length;
  return [w.length?(l.length>1?'§§ ':'§ ')+(w.length>1&&!n?w.slice(0,-1).join(', ')+' und '+w.at(-1):w.join(', ')):'',n?n>1?'Anlagen':'eine Anlage':''].filter(Boolean).join(' und ');
}
export function ausAblage(d,heute=''){
  if(!Array.isArray(d?.teile))throw new Error('ablage_ohne_teile');
  let teile=[...d.teile],giltAb=s(d.giltAb),stand=s(d.stand);const angekuendigt=[];
  for(const k of [...(Array.isArray(d.kuenftig)?d.kuenftig:[])].sort((a,b)=>s(a.ab).localeCompare(s(b.ab)))){
    if(!Array.isArray(k.teile)||!/^\d{4}-\d{2}-\d{2}$/.test(s(k.ab)))throw new Error('ablage_kuenftig');
    if(!heute||heute<k.ab){angekuendigt.push({titel:s(k.titel),vom:s(k.vom),fundstelle:s(k.fundstelle),ab:k.ab,was:bereiche([...k.teile.map(t=>t.schluessel),...(k.weg||[])])});continue}
    const neu=new Map(k.teile.map(t=>[t.schluessel,t]));teile=teile.filter(t=>!(k.weg||[]).includes(t.schluessel)).map(t=>{const n=neu.get(t.schluessel);neu.delete(t.schluessel);return n||t});
    for(const [x,t] of neu){const davor=s(k.nach?.[x]),i=davor?teile.findIndex(y=>y.schluessel===davor):-1;if(davor&&i<0)throw new Error('ablage_kuenftig_ohne_platz');teile.splice(i+1,0,t)}
    giltAb=k.ab;if(k.stand)stand=s(k.stand);
  }
  return fertig({giltAb,stand,angekuendigt,lesung:Number(d.lesung)||0,teile:teile.map(t=>({schluessel:t.schluessel,nr:t.nr,titel:t.titel,gliederung:t.gliederung||[],inhalt:t.inhalt}))});
}
/* Was auf einer Seite steht, ohne Auszeichnung: um nachzusehen, ob dort noch dieselbe Ausgabe liegt (quellen.mjs, wache). Links bleiben stehen. */
export function seitentext(html){
  const links=[...s(html).matchAll(/href="([^"]*)"/g)].map(m=>m[1]).join(' ');
  return (s(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>/g,' ')+' '+links).replace(/&#(\d+);/g,(g,n)=>String.fromCodePoint(Number(n)||32)).replace(/&#x([0-9a-f]+);/gi,(g,n)=>String.fromCodePoint(parseInt(n,16)||32))
    .replace(/&([a-z]+);/gi,(g,n)=>({auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',nbsp:' ',amp:'&',quot:'"',ndash:'–',shy:''})[n]??g).replace(/\s+/g,' ');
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
