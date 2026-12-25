// TBA Office · Das Bundesgesetzblatt mitlesen (25.12.2026, Claude). Ein Bundesgesetz kündigt seine Änderung nirgends an als dort: Jede Nummer nennt, welche
// Gesetze sie ändert (FNA, die Nummer im Fundstellennachweis). So weiß das Office am Tag nach der Verkündung, dass sich eines seiner Gesetze ändert, und bei
// einer Änderung, deren Sätze schon bereitliegen (WECHSEL in vorschriften-themen.js), auch, ab wann. Rein und ohne Netz; geholt wird in index.ts.
// www.recht.bund.de gibt /bgbl/ für Maschinen frei und bittet um 30 Sekunden zwischen zwei Seiten (robots.txt, gelesen am 25.12.2026).
import {VORSCHRIFTEN} from './quellen.mjs';

export const PAUSE=31000,ABRUFE=3;
export const seiteVon=(jahr,nr)=>'https://www.recht.bund.de/bgbl/1/'+jahr+'/'+nr+'/VO.html';
const NAMEN={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',auml:'ä',ouml:'ö',uuml:'ü',Auml:'Ä',Ouml:'Ö',Uuml:'Ü',szlig:'ß',shy:'',ndash:'–',mdash:'—',bdquo:'„',ldquo:'“',rdquo:'”',sect:'§'};
const klar=h=>String(h||'').replace(/<[^>]*>/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(Number(x))).replace(/&([a-zA-Z]+);/g,(m,n)=>NAMEN[n]??m).replace(/\s+/g,' ').trim();
const tag=t=>{const m=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(t);return m?m[3]+'-'+m[2]+'-'+m[1]:''};

/* Eine Seite: {titel, am, ausgefertigt, fna:[…]}; null, wenn sie keine Verkündung zeigt. */
export function ausSeite(html){
  const h=String(html||''),feld=n=>klar((new RegExp('<strong>\\s*'+n+'\\s*:?\\s*</strong>\\s*<span[^>]*>([\\s\\S]*?)</span>').exec(h)||[])[1]),titel=klar((/<title>\s*Bundesgesetzblatt Teil I\s*-\s*([\s\S]*?)\s*-\s*Bundesgesetzblatt\s*<\/title>/.exec(h)||[])[1]),am=tag(feld('Veröffentlichungsdatum'));
  if(!titel||!am)return null;
  return {titel:titel.slice(0,1200),am,ausgefertigt:tag(feld('Ausfertigungsdatum')),fna:[...new Set(feld('FNA').match(/\b\d{3,4}(?:-\d+)+\b/g)||[])]};
}
/* Welche unserer Bundesgesetze sie ändert: an der Nummer im Fundstellennachweis oder, wo die nicht bekannt ist, am vollen Namen im Titel. */
export const betroffen=b=>VORSCHRIFTEN.filter(v=>v.land==='BUND'&&(v.fna?b.fna.includes(v.fna):b.titel.includes(v.titel))).map(v=>v.id);

/* Die letzte Nummer, die der amtliche Wortlaut schon enthält, aus seinem Änderungsvermerk: «… G v. 23.7.2026 I Nr. 226» → [2026, 226]; «… v. 19.12.2022; 2023 I Nr. 1»
   → [2023, 1]; ohne solche Angabe [0, 0]. */
export function enthalten(stand){
  let r=[0,0];for(const m of String(stand||'').matchAll(/\bv\.\s*\d{1,2}\.\s*\d{1,2}\.\s*(\d{4})(?:\s*[;,]?\s*(\d{4}))?\s+I\s+Nr\.\s*(\d+)/g)){const x=[Number(m[2]||m[1]),Number(m[3])];if(x[0]>r[0]||x[0]===r[0]&&x[1]>r[1])r=x}
  return r;
}
/* Was für ein Gesetz verkündet ist: [{titel, vom, am, fundstelle, url, da}]. da: Der Wortlaut hier enthält es schon; das bleibt noch 120 Tage stehen, weil die
   Quelle nie sagt, seit wann eine Fassung gilt. Von einem Gesetz, das nur in Teilen hier steht (BGB), sagt eine Nummer nichts Brauchbares. */
export function angekuendigtVon(v,stand,blaetter,heute){
  if(v.land!=='BUND'||v.teil)return [];const [j,n]=enthalten(stand),alt=new Date(Date.parse(heute+'T12:00:00Z')-120*864e5).toISOString().slice(0,10);
  return blaetter.filter(b=>(b.betrifft||[]).includes(v.id)).map(b=>({titel:b.titel,vom:b.ausgefertigt_am||'',am:b.am,fundstelle:'BGBl. '+b.jahr+' I Nr. '+b.nr,url:b.url,da:b.jahr<j||b.jahr===j&&b.nr<=n}))
    .filter(x=>!x.da||x.am>=alt).sort((a,b)=>a.am<b.am?1:a.am>b.am?-1:0).slice(0,8);
}
/* Welche Nummern als nächste zu versuchen sind: die folgende; die danach, falls eine ausgelassen ist; nach dem Jahreswechsel die erste des neuen Jahres. */
export const kandidaten=(l,heute)=>[[l.jahr,l.nr+1],[l.jahr,l.nr+2],...(Number(String(heute).slice(0,4))>l.jahr?[[l.jahr+1,1]]:[])];

/* Weiterlesen nach der letzten bekannten Nummer, höchstens ABRUFE Seiten. hol(url) → HTML oder null, wenn es die Nummer nicht gibt.
   → {neu:[{jahr, nr, titel, am, ausgefertigt, fna, betrifft, url}], fertig: Danach kommt heute nichts mehr, fehler?: hier ging es nicht weiter} */
export async function weiterlesen(letzte,heute,hol,warte=ms=>new Promise(ok=>setTimeout(ok,ms))){
  const neu=[];let l=letzte,n=0;
  for(;;){
    let fund=null;
    for(const [jahr,nr] of kandidaten(l,heute)){
      if(n>=ABRUFE)return {neu,fertig:false};if(n++)await warte(PAUSE);
      const url=seiteVon(jahr,nr);let h;try{h=await hol(url)}catch(e){return {neu,fertig:false,fehler:String(e?.message||e)}}
      if(h===null)continue;const b=ausSeite(h);if(!b)return {neu,fertig:false,fehler:'gesetzblatt_unlesbar: '+jahr+'/'+nr};
      fund={jahr,nr,...b,betrifft:betroffen(b),url};break;
    }
    if(!fund)return {neu,fertig:true};neu.push(fund);l=fund;
  }
}
