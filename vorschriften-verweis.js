/* TBA Office · Fundstellen in einem Text erkennen (25.12.2026, Claude): «Art. 6 Abs. 5 BayBO», «§§ 30, 33 oder 34 des Baugesetzbuchs». Im Wortlaut der Gesetze
   (vorschriften-kern.js) und überall, wo das Office eine nennt: Machbarkeit, Assistent, Wissen. Dort wird sie zu einem Link, den vorschriften-blatt.js als Blatt
   über der Seite öffnet. Klein, rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_VERWEIS, Node: module.exports).
   GESETZE: was das Office im Wortlaut hat, wie in supabase/functions/office-vorschriften/quellen.mjs (Test). 'Nr.' statt '§' oder 'Art.': Richtlinien und
   Technische Baubestimmungen; sie zählen «5.2.1», «A 2.2.1», «Anlage A 2.2.1.8/1Bay», «Anhang 4». */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory();else root.TBA_VORSCHRIFTEN_VERWEIS=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// «Kürzel id»; ein Kürzel darf Leerzeichen haben («BauO NRW bauo»)
const GESETZE=Object.freeze(Object.entries({BUND:{'§':'BauGB baugb,BauNVO baunvo,PlanZV planzv,ROG rog,GModG gmodg,GEIG geig,BNatSchG bnatschg,WHG whg,BBodSchG bbodschg,BImSchG bimschg,UVPG uvpg,WoFlV woflv,WEG weg,ErbbauRG erbbaurg,ArbStättV arbstaettv,BaustellV baustellv,BGB bgb,HOAI hoai,VgV vgv,GWB gwb,VOB/A voba,VOB/B vobb,MBO mbo,MBauVorlV mbauvorlv,MGarVO mgarvo,MVStättVO mvstaettvo,MVkVO mvkvo,MFeuV mfeuv,M-EltBauVO meltbauvo','Art.':'DSGVO dsgvo',
    'Nr.':'Feuerwehrflächen-RL mrflfw,M-LAR mlar,M-LüAR mluear,M-SysBöR msysboer,M-HolzBauRL mholzbaurl,M-IndBauRL mindbaurl,Lüftungs-RL mlueftung,MVV TB mvvtb,MHHR mhhr,MSchulbauR mschulbaur,MWR mwr,M-DBA-RL mdba,Bauturbo-Erlass bauturbo'},
  BY:{'Art.':'BayBO baybo,BayVwVfG vwvfg,BayBGG bgg,PfleWoqG pflewoqg,AGBGB agbgb,BayDSchG dschg,BayNatSchG natschg,BayWG wg,BayStrWG strwg','§':'BauVorlV bauvorlv,PrüfVBau pruefvbau,SPrüfV sprfv,GaStellV gastellv,FeuV feuv,EltBauV eltbauv,VStättV vstaettv,BStättV bstaettv,VkV vkv,SchulbauV schulbauv,AVPfleWoqG avpflewoqg','Nr.':'BayTB baytb,HHR hhr'},
  BW:{'§':'LBO lbo'},
  NW:{'§':'BauO NRW bauo,BauPrüfVO baupruefvo,PrüfVO NRW pruefvo,StellplatzVO NRW stellplatzvo,FeuVO NRW feuvo,SBauVO sbauvo,SAN-VO NRW sanvo,WTG DVO wtgdvo,WTG wtg,NachbG NRW nachbg,DSchG NRW dschg'},
  BB:{'§':'BbgBO bbgbo,BbgBauVorlV bauvorlv,BbgSGPrüfV sgpruefv,BbgGStV gstv,BbgFeuV feuv,BbgEltBauV eltbauv,BbgVStättV vstaettv,BbgVBauV vbauv,BbgBeBauV bebauv,BbgKPBauV kpbauv,BbgPBWoG pbwog,BbgNRG nrg,BbgDSchG dschg'},
  SN:{'§':'SächsBO saechsbo,DVOSächsBO dvosaechsbo,SächsTechPrüfVO techpruefvo,SächsGarStellplVO garstellplvo,SächsFeuVO feuvo,SächsVStättVO vstaettvo,SächsWTG wtg,SächsWTVO wtvo,SächsNRG nrg,SächsDSchG dschg'},
  MV:{'§':'LBauO M-V lbauo'}})
  .flatMap(([land,je])=>Object.entries(je).flatMap(([einheit,l])=>l.split(',').map(x=>{const i=x.lastIndexOf(' ');return Object.freeze({id:land.toLowerCase()+'-'+x.slice(i+1),land,kuerzel:x.slice(0,i),einheit})}))));
// Das längere Kürzel zuerst: «§ 5 WTG DVO» ist nicht das WTG.
const NACH_LAENGE=[...GESETZE].sort((a,b)=>b.kuerzel.length-a.kuerzel.length),ALLE_KUERZEL=NACH_LAENGE.map(l=>l.kuerzel).join('|');
/* Verweise im Wortlaut: Stücke [Text] und [Text, {v, s, a}]. Das Gesetz steht gleich hinter der Stelle («§ 35 Abs. 1 Nr. 8 Buchst. b BauGB», «§§ 30, 33
   oder 34 des Baugesetzbuchs»); dazwischen stehen nur Absatz, Satz, Nummer und weitere Paragrafen. Steht dort ein Gesetz, das das Office nicht hat, bleibt
   der Verweis Text; steht keines da, ist es die eigene Vorschrift. */
const ZWISCHEN=/^(?:[\s,()]|⟨\d+[a-z]?⟩|Abs(?:\.|atz|ätze)|S(?:atz|ätze)|Halbs(?:atz|\.)|Alt(?:ernative|\.)|Var(?:iante|\.)|N(?:r|rn|ummern?|o)\b\.?|Buchst(?:\.|aben?)|Doppelbuchst(?:\.|aben?)|Spalten?|Zeilen?|Teil|Anlagen?|Anhang|§§?|Art\.|Artikels?|\d+[a-z]*(?:\.\d+)*|ff?\.|[a-z]{1,2}\b|[IVX]+\b|und\b|oder\b|bis\b|sowie\b|jeweils\b|auch\b|EU\b|VS\b|in Verbindung mit|i\.\s?V\.\s?m\.|de[rsm]\b)+/;
const FREMD=/^(?:[A-ZÄÖÜ][\wÄÖÜäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie|vertrags?)\b|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|GB|VO|V|O)\b|Verordnung\b|Gesetz(?:es)?\b|Richtlinie\b|Vertrags?\b|Charta\b|[A-ZÄÖÜ][\wäöüß-]+(?:en|er|es)\s+[A-ZÄÖÜ][\wäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie)\b)/;
const VOLL=[[/^Baugesetzbuch/,'bund-baugb'],[/^Baunutzungsverordnung/,'bund-baunvo'],[/^Bürgerlichen Gesetzbuch/,'bund-bgb'],[/^Bayerischen Bauordnung/,'by-baybo'],[/^Bundesnaturschutzgesetz/,'bund-bnatschg'],[/^Wasserhaushaltsgesetz/,'bund-whg'],[/^Bayerischen Verwaltungsverfahrensgesetz/,'by-vwvfg'],[/^Landesbauordnung 2018/,'nw-bauo'],[/^Landesbauordnung/,'bw-lbo'],[/^Brandenburgischen Bauordnung/,'bb-bbgbo'],[/^Sächsischen Bauordnung/,'sn-saechsbo'],
  [/^Raumordnungsgesetz/,'bund-rog'],[/^Bundes-Immissionsschutzgesetz/,'bund-bimschg'],[/^Bundes-Bodenschutzgesetz/,'bund-bbodschg'],[/^Gesetzes über die Umweltverträglichkeitsprüfung/,'bund-uvpg'],[/^Erbbaurechtsgesetz/,'bund-erbbaurg'],[/^Wohnungseigentumsgesetz/,'bund-weg'],[/^Gesetzes gegen Wettbewerbsbeschränkungen/,'bund-gwb'],[/^Musterbauordnung/,'bund-mbo'],[/^Datenschutz-Grundverordnung/,'bund-dsgvo']];
function verweise(t,eigen,liste,hier=''){
  t=s(t);const re=/(§§?|Art\.|Artikel)\s?(\d+[a-z]?)(?![\d/])(?:\s(EU|VS)\b)?(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?/g,out=[],e=liste.find(l=>l.id===eigen);let ab=0;
  for(const m of t.matchAll(re)){
    const rest=t.slice(m.index+m[0].length,m.index+m[0].length+240),z=ZWISCHEN.exec(rest)?.[0]||'',danach=rest.slice(z.length);let v=null;
    const k=liste.filter(l=>danach.startsWith(l.kuerzel)&&!/^[\wÄÖÜäöüß]/.test(danach.slice(l.kuerzel.length))).sort((a,b)=>b.kuerzel.length-a.kuerzel.length||(b.land===e?.land)-(a.land===e?.land))[0],voll=VOLL.find(([r])=>r.test(danach));
    if(k)v=k.id;else if(voll)v=liste.some(l=>l.id===voll[1])?voll[1]:null;else if(!FREMD.test(danach)&&e&&e.einheit!=='Nr.'&&(e.einheit==='Art.')===(m[1]!=='§'&&m[1]!=='§§'))v=eigen;
    // «§ 3a EU» gibt es nur in den Abschnitten 2 und 3 der VOB/A
    if(m[3])v=(k?.id==='bund-voba'||eigen==='bund-voba')&&liste.some(l=>l.id==='bund-voba')?'bund-voba':null;if(!v)continue;out.push([t.slice(ab,m.index)],[m[0],{v,s:m[2]+(m[3]?'-'+m[3].toLowerCase():''),a:m[4]||''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);const r=out.filter(x=>x[0]);return r.flatMap(x=>x[1]?[x]:e?.einheit==='Nr.'?innen(x[0],eigen,hier,liste):aussen(x[0],liste));
}
/* Verweise einer Richtlinie auf sich selbst: «Abschnitt 5.2.1», «Nr. 4.2.5», «Abschnitte 3.1.2 bis 3.5.6». Eine Anlage der Technischen Baubestimmungen spricht mit
   «Zu Abschnitt 4.2» von der Regel, die sie einführt (ANLAGE_ZU); hat das Office deren Text nicht, bleibt es Text. In einem Anhang ist es dessen eigene Nummer. */
const ANLAGE_ZU=Object.freeze({'by-baytb':{'anlage-a-2-2-1-1-1bay':'bund-mrflfw','anlage-a-2-2-1-4-1bay':'bund-mholzbaurl','anlage-a-2-2-1-8-1bay':'bund-mlar','anlage-a-2-2-1-9-1bay':'bund-msysboer','anlage-a-2-2-1-11-1bay':'bund-mluear','anlage-a-2-2-1-15-1bay':'bund-mindbaurl'}});
const ZAHL='\\d{1,2}(?:\\.\\d{1,2}){0,4}(?![\\d/:]|\\.\\d)',WORT='(?:Abschnitte?n?|Kapitel|lfd\\. ?Nrn?\\.|Nrn?\\.|Nummern?|Ziffern?)',NORM=/(?:\b(?:DIN|EN|ISO|VDE|VDI|ETA|EAD|ETAG|Eurocode)\b|Norm)[^.;()„“]{0,80}$/,GEHOERT=/^\s?(?:de[rs]|von|in|aus|zu)?\s?(?:DIN|EN|Norm|VDI|VDE|Eurocode|TA|Anlage|UVPG)\b/;
const INNEN=new RegExp('Anlagen?\\s([A-D] ?\\d+(?:\\.\\d+)*/\\d+ ?(?:Bay)?)(?![\\w/])|Anhang\\s(\\d{1,2})(?![\\d.])(?:,? (?:Abschnitt|Nr\\.|Ziffer) ('+ZAHL+'))?|('+WORT+')\\s((?:[A-D] ?)?'+ZAHL+')','g'),MEHR=new RegExp('(,? (?:und|oder|bis|sowie) |, )((?:[A-D] ?)?'+ZAHL+')','y');
const alsSchluessel=x=>s(x).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// «Nr. 5.2.1 M-LüAR», «Abschnitt 4.3 der M-LAR», «Anlage A 4.2/3Bay BayTB», «Anhang 6 Nr. 4 BayTB»: der Name des Regelwerks gehört zum Verweis.
const REGELWERK=GESETZE.filter(l=>l.einheit==='Nr.').sort((a,b)=>b.kuerzel.length-a.kuerzel.length),AUSSEN=new RegExp('(?:'+WORT+'\\s((?:[A-D] ?)?'+ZAHL+')|Anlage\\s([A-D] ?\\d+(?:\\.\\d+)*/\\d+ ?(?:Bay)?)|Anhang\\s(\\d{1,2})(?:\\sNr\\.\\s('+ZAHL+'))?)\\s(?:de[rs] |zu den |zur )?('+REGELWERK.map(l=>l.kuerzel).join('|')+')(?![\\wÄÖÜäöüß-])','g');
function aussen(t,liste){
  const out=[];let ab=0;
  for(const m of t.matchAll(AUSSEN)){
    const v=REGELWERK.find(l=>l.kuerzel===m[5]&&liste.some(x=>x.id===l.id))?.id;if(!v)continue;const n=s(m[1]).split('.');
    out.push([t.slice(ab,m.index)],[m[0],m[2]?{v,s:'anlage-'+alsSchluessel(m[2]),a:''}:m[3]?{v,s:'anhang-'+m[3]+(m[4]?'-'+alsSchluessel(m[4]):''),a:''}:/^[A-D]/.test(m[1])?{v,s:alsSchluessel(m[1]),a:''}:{v,s:n.slice(0,2).join('-'),a:n.length>2?m[1]:''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
function innen(t,eigen,hier,liste){
  const tb=/(?:baytb|mvvtb)$/.test(eigen),anhang=/^anhang-\d+/.exec(s(hier))?.[0]||'',regel=ANLAGE_ZU[eigen]?.[hier]||'',da=v=>liste.some(l=>l.id===v),out=[];let ab=0;INNEN.lastIndex=0;
  const nummer=n=>{
    if(/^[A-D]/.test(n))return tb?{v:eigen,s:alsSchluessel(n),a:''}:eigen==='bund-mholzbaurl'?{v:eigen,s:alsSchluessel(n.split('.').slice(0,2).join('.')),a:''}:null;
    const z=n.split('.'),ziel=!tb?eigen:anhang?eigen:da(regel)?regel:'';return ziel?{v:ziel,s:(anhang&&tb?anhang+'-':'')+z.slice(0,2).join('-'),a:z.length>2?n:''}:null;
  };
  for(let m;(m=INNEN.exec(t));){
    if(NORM.test(t.slice(Math.max(0,m.index-100),m.index)))continue;
    // «Satz 1 Nr. 2» zählt eine Aufzählung; eine Nummer der Richtlinie hat einen Punkt.
    if(m[4]&&/^N/.test(m[4])&&!m[5].includes('.')&&!/^[A-D]/.test(m[5]))continue;
    if(m[4]&&GEHOERT.test(t.slice(INNEN.lastIndex)))continue;
    const z=m[1]?tb?{v:eigen,s:'anlage-'+alsSchluessel(m[1]),a:''}:null:m[2]?tb?{v:eigen,s:'anhang-'+m[2]+(m[3]?'-'+alsSchluessel(m[3]):''),a:''}:eigen==='bund-mholzbaurl'?{v:eigen,s:'a-'+m[2],a:''}:null:nummer(m[5]);
    if(!z)continue;out.push([t.slice(ab,m.index)],[m[0],z]);ab=INNEN.lastIndex;
    if(m[4]){MEHR.lastIndex=ab;for(let w;(w=MEHR.exec(t));){const y=nummer(w[2]);if(!y)break;out.push([w[1]],[w[2],y]);ab=MEHR.lastIndex}INNEN.lastIndex=ab}
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
/* Wo eine Nummer steht, die kein eigener Abschnitt ist: «8.1» in Nr. 8, «A 2.2.1.4» in der Tabelle von A 2.2.1, «5» beginnt mit 5.1. schluessel: alle der Vorschrift,
   in ihrer Folge. → {s, a} oder null */
function finde(schluessel,x,a=''){
  const da=new Set(schluessel);x=s(x);if(da.has(x))return {s:x,a};
  for(let k=x;k.includes('-');){k=k.slice(0,k.lastIndexOf('-'));if(da.has(k))return {s:k,a:a||(/^(?:anhang-\d+-)?(\d+(?:-\d+)+)$/.exec(x)?.[1]||'').replace(/-/g,'.')}}
  const erste=schluessel.find(k=>k.startsWith(x+'-'));return erste?{s:erste,a:''}:null;
}
/* Fundstellen in fertigem HTML zu Links: nur in Text, nie in einem Tag, einem Link, einem Knopf oder Code. land: für «LBO», das es in mehreren Ländern gibt
   (ohne Angabe: Baden-Württemberg, außer dahinter steht ein anderes Land); wo: der Weg zur Seite. Der Link nimmt den Namen des Gesetzes mit. */
const FEST=/(<(a|button|code|pre|textarea|select)\b[\s\S]*?<\/\2>|<[^>]*>)/i,ANDERES=/^\s*\(?(?:Schleswig|Saarland|Rheinland|Bremen|Berlin|Brandenburg|Sachsen|Thüringen|Hessen|Hamburg|Niedersachsen|Nordrhein|Mecklenburg|S[HL]\b|RP\b|NRW\b)/;
const NAME=new RegExp('^(?:\\s(?:Satz|Halbsatz|Nr\\.|Buchst\\.)\\s?[0-9a-z]+)*\\s(?:'+ALLE_KUERZEL+')(?![\\wÄÖÜäöüß])');
const REIHE=new RegExp('(§§|Art\\.)\\s?(\\d+[a-z]?)((?:\\s?(?:,|und|oder|bis)\\s\\d+[a-z]?)+)(?=\\s(?:'+GESETZE.map(l=>l.kuerzel).join('|')+')(?![\\wÄÖÜäöüß]))','g');
function verlinke(html,{land='',wo='./vorschriften.html'}={}){
  html=s(html);if(!/§|Art\.|Artikel|Nr\.|Abschnitt|Anlage|Anhang/.test(html))return html;const liste=land&&land!=='BW'?GESETZE.filter(l=>l.id!=='bw-lbo'):GESETZE,teile=html.split(FEST);let r='';
  for(let i=0;i<teile.length;i+=3){
    // «§§ 19, 20 BauNVO», «§§ 33 und 35 HOAI»: jede Zahl für sich
    const l=verweise(teile[i].replace(REIHE,(g,z,a,b)=>{const e=z==='§§'?'§ ':'Art. ';return e+a+b.replace(/\d+[a-z]?/g,q=>e+q)}),'',liste);
    for(let n=0;n<l.length;n++){
      let [t,z]=l[n];const nach=s(l[n+1]?.[1]?'':l[n+1]?.[0]),name=z?NAME.exec(nach)?.[0]||'':'';
      if(!z||z.v==='bw-lbo'&&ANDERES.test(nach.slice(nach.indexOf('LBO')+3))){r+=t;continue}
      if(name){t+=name;l[n+1]=[nach.slice(name.length)]}
      r+='<a class="vs-zitat" href="'+esc(wo+(wo.includes('?')?'&':'?')+'stelle='+[z.v,z.s,z.a].filter(Boolean).join(':'))+'" data-vorschrift="'+esc([z.v,z.s,z.a].filter(Boolean).join(':'))+'">'+t+'</a>';
    }
    r+=s(teile[i+1]);
  }
  return r;
}
return Object.freeze({GESETZE,verweise,finde,verlinke});
});
