/* TBA Office · Fundstellen in einem Text erkennen (25.12.2026, Claude): «Art. 6 Abs. 5 BayBO», «§§ 30, 33 oder 34 des Baugesetzbuchs». Im Wortlaut der Gesetze
   (vorschriften-kern.js) und überall, wo das Office eine nennt: Machbarkeit, Assistent, Wissen. Dort wird sie zu einem Link, den vorschriften-blatt.js als Blatt
   über der Seite öffnet. Klein, rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_VERWEIS, Node: module.exports).
   GESETZE: was das Office im Wortlaut hat, wie in supabase/functions/office-vorschriften/quellen.mjs (Test). */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory();else root.TBA_VORSCHRIFTEN_VERWEIS=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// «Kürzel id»; ein Kürzel darf Leerzeichen haben («BauO NRW bauo»)
const GESETZE=Object.freeze(Object.entries({BUND:{'§':'BauGB baugb,BauNVO baunvo,PlanZV planzv,ROG rog,GModG gmodg,GEIG geig,BNatSchG bnatschg,WHG whg,BBodSchG bbodschg,BImSchG bimschg,UVPG uvpg,WoFlV woflv,WEG weg,ErbbauRG erbbaurg,ArbStättV arbstaettv,BaustellV baustellv,BGB bgb,HOAI hoai,VgV vgv,GWB gwb'},
  BY:{'Art.':'BayBO baybo,BayVwVfG vwvfg,BayBGG bgg,PfleWoqG pflewoqg,AGBGB agbgb,BayDSchG dschg,BayNatSchG natschg,BayWG wg,BayStrWG strwg','§':'BauVorlV bauvorlv,PrüfVBau pruefvbau,SPrüfV sprfv,GaStellV gastellv,FeuV feuv,EltBauV eltbauv,VStättV vstaettv,BStättV bstaettv,VkV vkv,SchulbauV schulbauv,AVPfleWoqG avpflewoqg'},
  BW:{'§':'LBO lbo'},
  NW:{'§':'BauO NRW bauo,BauPrüfVO baupruefvo,PrüfVO NRW pruefvo,StellplatzVO NRW stellplatzvo,FeuVO NRW feuvo,SBauVO sbauvo,SAN-VO NRW sanvo,WTG DVO wtgdvo,WTG wtg,NachbG NRW nachbg,DSchG NRW dschg'},
  BB:{'§':'BbgBO bbgbo,BbgBauVorlV bauvorlv,BbgSGPrüfV sgpruefv,BbgGStV gstv,BbgFeuV feuv,BbgEltBauV eltbauv,BbgVStättV vstaettv,BbgVBauV vbauv,BbgBeBauV bebauv,BbgKPBauV kpbauv,BbgPBWoG pbwog,BbgNRG nrg,BbgDSchG dschg'},
  SN:{'§':'SächsBO saechsbo,DVOSächsBO dvosaechsbo,SächsTechPrüfVO techpruefvo,SächsGarStellplVO garstellplvo,SächsFeuVO feuvo,SächsVStättVO vstaettvo,SächsWTG wtg,SächsWTVO wtvo,SächsNRG nrg,SächsDSchG dschg'}})
  .flatMap(([land,je])=>Object.entries(je).flatMap(([einheit,l])=>l.split(',').map(x=>{const i=x.lastIndexOf(' ');return Object.freeze({id:land.toLowerCase()+'-'+x.slice(i+1),land,kuerzel:x.slice(0,i),einheit})}))));
// Das längere Kürzel zuerst: «§ 5 WTG DVO» ist nicht das WTG.
const NACH_LAENGE=[...GESETZE].sort((a,b)=>b.kuerzel.length-a.kuerzel.length),ALLE_KUERZEL=NACH_LAENGE.map(l=>l.kuerzel).join('|');
/* Verweise im Wortlaut: Stücke [Text] und [Text, {v, s, a}]. Das Gesetz steht gleich hinter der Stelle («§ 35 Abs. 1 Nr. 8 Buchst. b BauGB», «§§ 30, 33
   oder 34 des Baugesetzbuchs»); dazwischen stehen nur Absatz, Satz, Nummer und weitere Paragrafen. Steht dort ein Gesetz, das das Office nicht hat, bleibt
   der Verweis Text; steht keines da, ist es die eigene Vorschrift. */
const ZWISCHEN=/^(?:[\s,()]|⟨\d+[a-z]?⟩|Abs(?:\.|atz|ätze)|S(?:atz|ätze)|Halbs(?:atz|\.)|Alt(?:ernative|\.)|Var(?:iante|\.)|N(?:r|rn|ummern?|o)\b\.?|Buchst(?:\.|aben?)|Doppelbuchst(?:\.|aben?)|Spalten?|Zeilen?|Teil|Anlagen?|Anhang|§§?|Art\.|Artikels?|\d+[a-z]*(?:\.\d+)*|[a-z]{1,2}\b|[IVX]+\b|und\b|oder\b|bis\b|sowie\b|ff?\.|jeweils\b|auch\b|in Verbindung mit|i\.\s?V\.\s?m\.|de[rsm]\b)+/;
const FREMD=/^(?:[A-ZÄÖÜ][\wÄÖÜäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie|vertrags?)\b|[A-ZÄÖÜ][A-Za-zÄÖÜäöü]*(?:G|GB|VO|V|O)\b|Verordnung\b|Gesetz(?:es)?\b|Richtlinie\b|[A-ZÄÖÜ][\wäöüß-]+(?:en|er|es)\s+[A-ZÄÖÜ][\wäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie)\b)/;
const VOLL=[[/^Baugesetzbuch/,'bund-baugb'],[/^Baunutzungsverordnung/,'bund-baunvo'],[/^Bürgerlichen Gesetzbuch/,'bund-bgb'],[/^Bayerischen Bauordnung/,'by-baybo'],[/^Bundesnaturschutzgesetz/,'bund-bnatschg'],[/^Wasserhaushaltsgesetz/,'bund-whg'],[/^Bayerischen Verwaltungsverfahrensgesetz/,'by-vwvfg'],[/^Landesbauordnung 2018/,'nw-bauo'],[/^Landesbauordnung/,'bw-lbo'],[/^Brandenburgischen Bauordnung/,'bb-bbgbo'],[/^Sächsischen Bauordnung/,'sn-saechsbo'],
  [/^Raumordnungsgesetz/,'bund-rog'],[/^Bundes-Immissionsschutzgesetz/,'bund-bimschg'],[/^Bundes-Bodenschutzgesetz/,'bund-bbodschg'],[/^Gesetzes über die Umweltverträglichkeitsprüfung/,'bund-uvpg'],[/^Erbbaurechtsgesetz/,'bund-erbbaurg'],[/^Wohnungseigentumsgesetz/,'bund-weg'],[/^Gesetzes gegen Wettbewerbsbeschränkungen/,'bund-gwb']];
function verweise(t,eigen,liste){
  t=s(t);const re=/(§§?|Art\.|Artikel)\s?(\d+[a-z]?)(?![\d/])(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?/g,out=[],e=liste.find(l=>l.id===eigen);let ab=0;
  for(const m of t.matchAll(re)){
    const rest=t.slice(m.index+m[0].length,m.index+m[0].length+240),z=ZWISCHEN.exec(rest)?.[0]||'',danach=rest.slice(z.length);let v=null;
    const k=liste.filter(l=>danach.startsWith(l.kuerzel)&&!/^[\wÄÖÜäöüß]/.test(danach.slice(l.kuerzel.length))).sort((a,b)=>b.kuerzel.length-a.kuerzel.length||(b.land===e?.land)-(a.land===e?.land))[0],voll=VOLL.find(([r])=>r.test(danach));
    if(k)v=k.id;else if(voll)v=liste.some(l=>l.id===voll[1])?voll[1]:null;else if(!FREMD.test(danach)&&e&&(e.einheit==='Art.')===(m[1]!=='§'&&m[1]!=='§§'))v=eigen;
    if(!v)continue;out.push([t.slice(ab,m.index)],[m[0],{v,s:m[2],a:m[3]||''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
/* Fundstellen in fertigem HTML zu Links: nur in Text, nie in einem Tag, einem Link, einem Knopf oder Code. land: für «LBO», das es in mehreren Ländern gibt
   (ohne Angabe: Baden-Württemberg, außer dahinter steht ein anderes Land); wo: der Weg zur Seite. Der Link nimmt den Namen des Gesetzes mit. */
const FEST=/(<(a|button|code|pre|textarea|select)\b[\s\S]*?<\/\2>|<[^>]*>)/i,ANDERES=/^\s*\(?(?:Schleswig|Saarland|Rheinland|Bremen|Berlin|Brandenburg|Sachsen|Thüringen|Hessen|Hamburg|Niedersachsen|Nordrhein|Mecklenburg|S[HL]\b|RP\b|NRW\b)/;
const NAME=new RegExp('^(?:\\s(?:Satz|Halbsatz|Nr\\.|Buchst\\.)\\s?[0-9a-z]+)*\\s(?:'+ALLE_KUERZEL+')(?![\\wÄÖÜäöüß])');
const REIHE=new RegExp('(§§|Art\\.)\\s?(\\d+[a-z]?)((?:\\s?(?:,|und|oder|bis)\\s\\d+[a-z]?)+)(?=\\s(?:'+GESETZE.map(l=>l.kuerzel).join('|')+')(?![\\wÄÖÜäöüß]))','g');
function verlinke(html,{land='',wo='./vorschriften.html'}={}){
  html=s(html);if(!/§|Art\.|Artikel/.test(html))return html;const liste=land&&land!=='BW'?GESETZE.filter(l=>l.id!=='bw-lbo'):GESETZE,teile=html.split(FEST);let r='';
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
return Object.freeze({GESETZE,verweise,verlinke});
});
