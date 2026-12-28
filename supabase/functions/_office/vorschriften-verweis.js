/* TBA Office · Fundstellen in einem Text erkennen (25.12.2026, Claude): «Art. 6 Abs. 5 BayBO», «§§ 30, 33 oder 34 des Baugesetzbuchs». Im Wortlaut der Gesetze
   (vorschriften-kern.js) und überall, wo das Office eine nennt: Machbarkeit, Assistent, Wissen. Dort wird sie zu einem Link, den vorschriften-blatt.js als Blatt
   über der Seite öffnet. Klein, rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_VERWEIS, Node: module.exports).
   GESETZE: was das Office im Wortlaut hat, wie in supabase/functions/office-vorschriften/quellen.mjs (Test). 'Nr.' statt '§' oder 'Art.': Richtlinien und
   Technische Baubestimmungen; sie zählen «5.2.1», «A 2.2.1», «Anlage A 2.2.1.8/1Bay», «Anhang 4». */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory();else root.TBA_VORSCHRIFTEN_VERWEIS=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// «Kürzel id»; ein Kürzel darf Leerzeichen haben («BauO NRW bauo»)
const GESETZE=Object.freeze(Object.entries({BUND:{'§':'BauGB baugb,BauNVO baunvo,PlanZV planzv,ROG rog,VwGO vwgo,GModG gmodg,GEIG geig,BNatSchG bnatschg,WHG whg,BBodSchG bbodschg,BImSchG bimschg,1. BImSchV bimschv1,FStrG fstrg,UVPG uvpg,WoFlV woflv,WEG weg,ErbbauRG erbbaurg,ArbStättV arbstaettv,BaustellV baustellv,BGB bgb,HOAI hoai,VgV vgv,GWB gwb,VOB/A voba,VOB/B vobb,MBO mbo,MBauVorlV mbauvorlv,MGarVO mgarvo,MVStättVO mvstaettvo,MVkVO mvkvo,MBeVO mbevo,MFeuV mfeuv,M-EltBauVO meltbauvo','Art.':'DSGVO dsgvo',
    'Nr.':'Feuerwehrflächen-RL mrflfw,M-LAR mlar,M-LAR 2026 mlar26,M-LüAR mluear,M-SysBöR msysboer,M-HolzBauRL mholzbaurl,M-IndBauRL mindbaurl,Lüftungs-RL mlueftung,MVV TB mvvtb,MVV TB 2026/1 mvvtb26,MHHR mhhr,MSchulbauR mschulbaur,MWR mwr,M-DBA-RL mdba,Bauturbo-Erlass bauturbo,TA Lärm talaerm'},
  BY:{'Art.':'BayBO baybo,BayVwVfG vwvfg,AGVwGO agvwgo,BayBGG bgg,PfleWoqG pflewoqg,AGBGB agbgb,BayDSchG dschg,BayNatSchG natschg,BayWG wg,BayStrWG strwg,BayWaldG waldg,BayImSchG imschg,ZwEWG zwewg','§':'BauVorlV bauvorlv,PrüfVBau pruefvbau,SPrüfV sprfv,GaStellV gastellv,FeuV feuv,EltBauV eltbauv,VStättV vstaettv,BStättV bstaettv,VkV vkv,SchulbauV schulbauv,AVPfleWoqG avpflewoqg','Nr.':'BayTB baytb,HHR hhr'},
  BW:{'§':'LBO lbo,LBOVVO lbovvo,GaVO gavo,VStättVO vstaettvo,VkVO vkvo,TPQG tpqg,NRG nrg,DSchG dschg,FeuVO feuvo,KlimaG BW klimag,PVPf-VO pvpfvo,LKreiWiG lkreiwig,WG wg,NatSchG natschg,ZwEWG zwewg','Nr.':'VwV TB vwvtb,VwV Feuerwehrflächen feuerwehr,HolzBauRL holzbaurl,LAR lar,LüAR luear,IndBauRL indbaurl,SysBöR sysboer'},
  NW:{'§':'BauO NRW bauo,BauPrüfVO baupruefvo,PrüfVO NRW pruefvo,StellplatzVO NRW stellplatzvo,FeuVO NRW feuvo,SBauVO sbauvo,SAN-VO NRW sanvo,WTG DVO wtgdvo,WTG wtg,NachbG NRW nachbg,DSchG NRW dschg','Nr.':'VV TB NRW vvtb'},
  BB:{'§':'BbgBO bbgbo,BbgBauVorlV bauvorlv,BbgSGPrüfV sgpruefv,BbgGStV gstv,BbgFeuV feuv,BbgEltBauV eltbauv,BbgVStättV vstaettv,BbgVBauV vbauv,BbgBeBauV bebauv,BbgKPBauV kpbauv,BbgPBWoG pbwog,BbgNRG nrg,BbgDSchG dschg','Nr.':'VV TB BB vvtb'},
  SN:{'§':'SächsBO saechsbo,DVOSächsBO dvosaechsbo,SächsTechPrüfVO techpruefvo,SächsGarStellplVO garstellplvo,SächsFeuVO feuvo,SächsVStättVO vstaettvo,SächsWTG wtg,SächsWTVO wtvo,SächsNRG nrg,SächsDSchG dschg','Nr.':'VwV TB SN vwvtb'},
  MV:{'§':'LBauO M-V lbauo,GarVO M-V garvo,WoTG M-V wotg,DSchG M-V dschg'},HE:{'§':'HBO hbo,HDSchG dschg,GaV gav,HGBP hgbp,NachbRG nachbrg,H-VStättR hvstaettr,H-VkR hvkr,H-BeR hber','Nr.':'BVErl bverl,H-VV TB vvtb,H-HHR hhhr,MSchulbauR HE mschulbaur'},BE:{'§':'BauO Bln bauobln,DSchG Bln dschg,BauVorlV Bln bauvorlv,BetrVO betrvo,WTG Bln wtg,NachbG Bln nachbg','Nr.':'VV TB Bln vvtb'},
  HH:{'§':'HBauO hbauo,BauVorlVO bauvorlvo,GarVO garvo,VStättVO vstaettvo,BeVO bevo,VkVO vkvo,HmbWBG wbg,DSchG dschg','Nr.':'VV TB HH vvtb'},NI:{'§':'NBauO nbauo,DVO-NBauO dvonbauo,NBauVorlVO nbauvorlvo,NVStättVO nvstaettvo,NBeStättVO nbestaettvo,NuWG nuwg,NDSchG dschg,NNachbG nnachbg','Nr.':'VV TB NI vvtb,HolzBauRL holzbaurl,SchulbauR schulbaur,Feuerwehrflächen-RL NI feuerwehr,LAR NI lar,SysBöR NI sysboer,LüAR NI luear'},
  TH:{'§':'ThürBO thuerbo,ThürBauVorlVO bauvorlvo,ThürGarVO garvo,ThürVStVO vkvo,ThürWTG wtg,ThürNRG nrg,ThürDSchG dschg'},
  RP:{'§':'LBauO lbauo,BauuntPrüfVO bauuntpruefvo,GarStellVO garstellvo,VStättVO vstaettvo,VkVO vkvo,LWTG lwtg,DSchG dschg,LNRG lnrg','Nr.':'VV-TB RP vvtb,Hinweise Beherbergung RP beherbergung,Feuerwehrflächen-RL RP feuerwehr,LAR RP lar,SysBöR RP sysboer,LüAR RP luear,IndBauRL RP indbaurl,SchulbauR RP schulbaur,DBA-RL RP dba'},
  HB:{'§':'BremLBO bremlbo,BremDSchG dschg,BremWoBeG wobeg'},SH:{'§':'LBO lbo,BauVorlVO bauvorlvo,GarVO garvo,FeuVO feuvo,EltBauVO eltbauvo,VStättVO vstaettvo,VkVO vkvo,BeVO bevo,NachbG nachbg,DSchG dschg,SbStG sbstg','Nr.':'VV TB SH vvtb'},SL:{'§':'LBO lbo,BauVorlVO bauvorlvo,VStättVO vstaettvo,HochhVO hochhvo,NachbG nachbg,SDSchG dschg','Nr.':'VVTB SL vvtb'},ST:{'§':'BauO LSA bauo,NbG nbg'}})
  .flatMap(([land,je])=>Object.entries(je).flatMap(([einheit,l])=>l.split(',').map(x=>{const i=x.lastIndexOf(' ');return Object.freeze({id:land.toLowerCase()+'-'+x.slice(i+1),land,kuerzel:x.slice(0,i),einheit})}))));
// Das längere Kürzel zuerst: «§ 5 WTG DVO» ist nicht das WTG.
const NACH_LAENGE=[...GESETZE].sort((a,b)=>b.kuerzel.length-a.kuerzel.length),ALLE_KUERZEL=NACH_LAENGE.map(l=>l.kuerzel).join('|');
/* Kürzel, die es in mehreren Ländern gibt: «§ 5 VStättVO» meint die Verordnung des eigenen Landes. Ist kein Land bekannt, zählt eines, das der Text selbst als
   einziges nennt; sonst bleibt die Fundstelle Text. Nur «LBO» heißt dann Baden-Württemberg, außer dahinter steht ein anderes Land. */
const VIELE=new Set('LBO,LBauO,DSchG,VStättVO,VkVO,GarVO,GaVO,BauVorlVO,BeVO,NRG,HolzBauRL,LAR,LüAR,IndBauRL,SysBöR,FeuVO,ZwEWG'.split(',')),LANDNAME=[['BW',/Baden-Württemberg/],['HH',/Hamburg/],['NI',/Niedersachsen/],['RP',/Rheinland-Pfalz/],['SL',/Saarland/],['SH',/Schleswig-Holstein/],['ST',/Sachsen-Anhalt/]];
const landImText=t=>{const l=LANDNAME.filter(([,r])=>r.test(t));return l.length===1?l[0][0]:''},fuerLand=(liste,land)=>liste.filter(l=>!VIELE.has(l.kuerzel)||l.land===land);
/* Verweise im Wortlaut: Stücke [Text] und [Text, {v, s, a}]. Das Gesetz steht gleich hinter der Stelle («§ 35 Abs. 1 Nr. 8 Buchst. b BauGB», «§§ 30, 33
   oder 34 des Baugesetzbuchs»); dazwischen stehen nur Absatz, Satz, Nummer und weitere Paragrafen. Steht dort ein Gesetz, das das Office nicht hat, bleibt
   der Verweis Text; steht keines da, ist es die eigene Vorschrift. */
const ZWISCHEN=/^(?:[\s,()]|in Verbindung mit|i\.\s?V\.\s?m\.|⟨\d+[a-z]?⟩|Abs(?:\.|atz|ätze)|S(?:atz|ätze)|Halbs(?:atz|\.)|Alt(?:ernative|\.)|Var(?:iante|\.)|N(?:r|rn|ummern?|o)\b\.?|Buchst(?:\.|aben?)|Doppelbuchst(?:\.|aben?)|Spalten?|Zeilen?|Teil|Anlagen?|Anhang|§§?|Art\.|Artikels?|(?!\d+\.\s(?:BImSchV|DV)\b)\d+[a-z]*(?:\.\d+)*|ff?\.|[a-z]{1,2}\b|[IVX]+\b|und\b|oder\b|bis\b|sowie\b|jeweils\b|auch\b|EU\b|VS\b|de[rsm]\b|(?:die|den)(?=\s§))+/;
const FREMD=/^(?:Veranstaltungstechnikmeister-|\d+\.\s(?:BImSchV|DV)\b|(?:[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*-\s(?:und|oder)\s)?[A-ZÄÖÜ][\wÄÖÜäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie|vertrags?)\b|[A-ZÄÖÜ][A-Za-zÄÖÜäöü-]*(?:G|GB|VO|V|O)\b|[A-ZÄÖÜ][\wäöüß-]*-(?:Gesetz(?:es)?|Verordnung)\b|Verordnung\b|Gesetz(?:es)?\b|Richtlinie\b|Vertrags?\b|Charta\b|[a-z]+\.\s[A-ZÄÖÜ][\wäöüß-]*(?:gesetz|ordnung)|[A-ZÄÖÜ][\wäöüß]+(?:en|er|es)\s+(?:Buch(?:e?s)?|Gesetz(?:es)?|Verordnung)\b|[A-ZÄÖÜ][\wäöüß-]+(?:en|er|es)\s+(?:[A-ZÄÖÜ][a-zäöüß]+-\s(?:und|oder)\s)?[A-ZÄÖÜ][\wäöüß-]*(?:gesetz(?:es|buch(?:e?s)?)?|verordnung|ordnung|richtlinie)\b)/;
const VOLL=[[/^Baugesetzbuch/,'bund-baugb'],[/^Baunutzungsverordnung/,'bund-baunvo'],[/^Bürgerlichen Gesetzbuch/,'bund-bgb'],[/^Bayerischen Bauordnung/,'by-baybo'],[/^Bundesnaturschutzgesetz/,'bund-bnatschg'],[/^Wasserhaushaltsgesetz/,'bund-whg'],[/^Bayerischen Verwaltungsverfahrensgesetz/,'by-vwvfg'],[/^Landesbauordnung 2018/,'nw-bauo'],[/^Landesbauordnung Mecklenburg-Vorpommern/,'mv-lbauo'],[/^Landesbauordnung (?:für )?Rheinland-Pfalz(?! vom \d+\. \S+ 19[0-8])/,'rp-lbauo'],[/^Landesbauordnung(?: für das Land)? Schleswig-Holstein/,'sh-lbo'],[/^Landesbauordnung (?:des Saarlandes|Saarland)/,'sl-lbo'],[/^Landesbauordnung(?! (?:für )?Rheinland-Pfalz vom)/,{BW:'bw-lbo',MV:'mv-lbauo',RP:'rp-lbauo',SH:'sh-lbo',SL:'sl-lbo'}],[/^Bremischen Landesbauordnung/,'hb-bremlbo'],[/^Bauordnung des Landes Sachsen-Anhalt/,'st-bauo'],[/^Brandenburgischen Bauordnung/,'bb-bbgbo'],[/^Sächsischen Bauordnung/,'sn-saechsbo'],[/^Hessischen Bauordnung/,'he-hbo'],[/^Bauordnung für Berlin/,'be-bauobln'],[/^Hamburgischen Bauordnung/,'hh-hbauo'],[/^Niedersächsischen Bauordnung(?! (?:vom \d+\. \S+ 19|in der bis))/,'ni-nbauo'],[/^Thüringer Bauordnung/,'th-thuerbo'],
  [/^Klimagesetz(?:es)? Baden-Württemberg/,'bw-klimag'],[/^Wassergesetz(?:es)? für Baden-Württemberg(?! in (?:der|seiner) bis)/,'bw-wg'],[/^Wassergesetz(?:es)?(?![\wäöüß-]| für| des| in (?:der|seiner) bis| vom (?!3\. Dezember 2013))/,{BW:'bw-wg'}],[/^Naturschutzgesetz(?:es)?(?![\wäöüß-]| für| des| in (?:der|seiner) bis| vom (?!23\. Juni 2015))/,{BW:'bw-natschg'}],[/^Garagenverordnung/,{BW:'bw-gavo',HH:'hh-garvo',HE:'he-gav',MV:'mv-garvo'}],[/^Garagen- und Stellplatzanlagenverordnung/,'rp-garstellvo'],[/^Garagen- und Stellplatzverordnung/,{SH:'sh-garvo'}],[/^Versammlungsstättenverordnung/,{BY:'by-vstaettv',BW:'bw-vstaettvo',HH:'hh-vstaettvo',RP:'rp-vstaettvo',SL:'sl-vstaettvo',SH:'sh-vstaettvo'}],[/^Verkaufsstättenverordnung/,{BY:'by-vkv',BW:'bw-vkvo',HH:'hh-vkvo',RP:'rp-vkvo',SH:'sh-vkvo'}],
  [/^Allgemeinen Durchführungsverordnung zur Niedersächsischen Bauordnung/,'ni-dvonbauo'],[/^Niedersächsischen Versammlungsstättenverordnung/,'ni-nvstaettvo'],[/^Niedersächsischen Bauvorlagenverordnung/,'ni-nbauvorlvo'],[/^Thüringer Bauvorlagenverordnung/,'th-bauvorlvo'],[/^Thüringer Garagenverordnung/,'th-garvo'],
  [/^Bauvorlagenverordnung/,{BY:'by-bauvorlv',HH:'hh-bauvorlvo',BE:'be-bauvorlv',SL:'sl-bauvorlvo',SH:'sh-bauvorlvo'}],[/^Hochhausverordnung/,{SL:'sl-hochhvo'}],[/^Betriebs-Verordnung/,{BE:'be-betrvo'}],[/^Wohnteilhabegesetz/,{BE:'be-wtg'}],[/^Landesnachbarrechtsgesetz/,{RP:'rp-lnrg'}],[/^Hessischen (?:Nachbarrechtsgesetz)/,'he-nachbrg'],[/^Hessischen Gesetzes über Betreuungs- und Pflegeleistungen/,'he-hgbp'],
  [/^Raumordnungsgesetz/,'bund-rog'],[/^Verwaltungsgerichtsordnung/,'bund-vwgo'],[/^Bundes-Immissionsschutzgesetz/,'bund-bimschg'],[/^Verordnung über kleine und mittlere Feuerungsanlagen/,'bund-bimschv1'],[/^Technischen? Anleitung zum Schutz gegen Lärm/,'bund-talaerm'],[/^Bundes-Bodenschutzgesetz/,'bund-bbodschg'],[/^Bundesfernstraßengesetz/,'bund-fstrg'],[/^Zweckentfremdungsgesetz/,'by-zwewg'],[/^Zweckentfremdungsverbotsgesetz/,'bw-zwewg'],[/^(?:Bayerischen Waldgesetz|Waldgesetz(?:es)? für Bayern)/,'by-waldg'],[/^Bayerischen Immissionsschutzgesetz/,'by-imschg'],[/^Gesetzes über die Umweltverträglichkeitsprüfung/,'bund-uvpg'],[/^Erbbaurechtsgesetz/,'bund-erbbaurg'],[/^Wohnungseigentumsgesetz/,'bund-weg'],[/^Gesetzes gegen Wettbewerbsbeschränkungen/,'bund-gwb'],[/^Musterbauordnung/,'bund-mbo'],[/^Datenschutz-Grundverordnung/,'bund-dsgvo']];
// Paragrafen, die ein anderes Gesetz ändern oder aufzählen, was daraus gilt: «In § 46 Satz 2 wird der Verweis …» meint dort nicht das eigene.
const AENDERT=Object.freeze({'sh-nachbg':['45'],'bw-wg':['113','123'],'ni-dschg':['38'],'ni-nbauo':['87'],'rp-garstellvo':['27'],'rp-lwtg':['36','37'],'rp-vkvo':['33','34','35']});
function verweise(t,eigen,liste,hier='',land=''){
  t=s(t);{const e=liste.find(l=>l.id===eigen);if(e){land=e.land;liste=fuerLand(liste,land)}}const re=/(§§?|Art\.|Artikel)\s?(\d+[a-z]?)(?![\d/])(?:\s(EU|VS)\b)?(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?/g,out=[],e=liste.find(l=>l.id===eigen);let ab=0;
  for(const m of t.matchAll(re)){
    const rest=t.slice(m.index+m[0].length,m.index+m[0].length+240),z=ZWISCHEN.exec(rest)?.[0]||'',danach=rest.slice(z.length);let v=null;
    const k=liste.filter(l=>danach.startsWith(l.kuerzel)&&!/^(?:[\wÄÖÜäöüß]| in (?:der|seiner) bis )/.test(danach.slice(l.kuerzel.length))).sort((a,b)=>b.kuerzel.length-a.kuerzel.length||(b.land===e?.land)-(a.land===e?.land))[0],voll=VOLL.map(([r,v])=>r.test(danach)?[r,typeof v==='string'?v:v[land||'BW']||'']:null).find(Boolean);
    if(k)v=(k.einheit==='Art.')===(m[1][0]==='A')&&k.einheit!=='Nr.'?k.id:null;else if(voll)v=liste.some(l=>l.id===voll[1])?voll[1]:null;else if(!AENDERT[eigen]?.includes(hier)&&!FREMD.test(danach)&&e&&e.einheit!=='Nr.'&&(e.einheit==='Art.')===(m[1]!=='§'&&m[1]!=='§§'))v=eigen;
    // «§ 3a EU» gibt es nur in den Abschnitten 2 und 3 der VOB/A
    if(m[3])v=(k?.id==='bund-voba'||eigen==='bund-voba')&&liste.some(l=>l.id==='bund-voba')?'bund-voba':null;if(!v)continue;out.push([t.slice(ab,m.index)],[m[0],{v,s:m[2]+(m[3]?'-'+m[3].toLowerCase():''),a:m[4]||''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);const r=out.filter(x=>x[0]);return r.flatMap(x=>x[1]?[x]:e?.einheit==='Nr.'?aussen(x[0],liste,eigen).flatMap(y=>y[1]?[y]:innen(y[0],eigen,hier,liste)):aussen(x[0],liste).flatMap(y=>y[1]?[y]:eigeneAnlage(y[0],eigen,hier)));
}
/* Ein Gesetz und seine eigenen Anlagen: «nach Anlage 2», «Anlage 1 Nummer 1.2», «in der Anlage zu dieser Verordnung». Folgt ein anderes Gesetz («Anlage 1 zum
   Gesetz über die Umweltverträglichkeitsprüfung»), bleibt es Text. ANLAGEN: wie viele es gibt; 0: eine ohne Nummer. «Anlage» allein heißt oft das Bauwerk; es
   zählt nur in den Vorschriften mit einer einzigen Anlage und nur nach «nach», «gemäß», «in der». */
const ANLAGEN=Object.freeze({anlage:{'bund-baugb':3,'bund-rog':3,'by-bauvorlv':2,'by-pruefvbau':3,'by-schulbauv':9,'by-avpflewoqg':4,'by-wg':3,'nw-sbauvo':2,'sn-dvosaechsbo':2,'bund-gmodg':11,'bund-bnatschg':2,'bund-whg':3,'bund-bimschg':2,'bund-bimschv1':4,'bund-uvpg':6,'bund-hoai':15,'bund-vgv':1,'bund-mbo':1,'bund-mbauvorlv':2,'bw-vstaettvo':2,'bw-klimag':2,'bw-wg':5,'bw-natschg':2,'hh-bauvorlvo':3,'th-bauvorlvo':3,'be-bauvorlv':3,'be-betrvo':2,
  'bund-planzv':0,'by-gastellv':0,'nw-stellplatzvo':0,'nw-wtgdvo':0,'bb-bbgbo':0,'bb-sgpruefv':0,'mv-lbauo':0,'he-hbo':0,'be-bauobln':0,'bw-lbovvo':0,'hh-hbauo':0,'hh-vstaettvo':0,'th-thuerbo':0,'rp-lbauo':0,'st-bauo':0,'sl-bauvorlvo':0},anhang:{'bw-lbo':2,'bund-baustellv':2,'nw-pruefvo':0,'bw-vkvo':0,'ni-nbauo':0}});
const ANLAGE_NR=/(?<![\wÄÖÜäöüß-])(Anlagen?|Anhangs?)\s(\d{1,2}|[IVX]+)(?!,\d|[\w.]*\d|[a-z])/g,ANLAGE_OHNE=/(?<=\b(?:nach|gemäß|in|aus|siehe)\s(?:der\s|dem\s)?|\b\d\sder\s(?=Anlage zu dieser ))(Anlage|Anhang)(?!\s(?:\d|[IVX]+\b|de[rs]\b|befindlich))(?![\wäöüß])/g,
  ANDERSWO=/^(?:(?:,?\s(?:und|oder|bis)\s|,\s)(?:\d{1,2}|[IVX]+)\b|\s(?:Nummern?|Nr\.|Spalten?|Buchstaben?|Abschnitt|Teil|Satz|Absatz|Zeile|Tabelle)\s[\w.]+(?:\s(?:bis|und|oder|Buchstabe)\s[\w.]+)*)*\s(?:zu[rm]?|de[rs])\s(?!dies)(?:[\wäöüß.-]+\s){0,6}?[\wäöüßÄÖÜ.-]*(?:[Gg]esetz(?:es|buche?s?)?|[Vv]erordnung|[Oo]rdnung|[Rr]ichtlinie|[Vv]erzeichnis(?:ses)?|Anleitung)\b/;
function eigeneAnlage(t,eigen,hier){
  const art=ANLAGEN.anlage[eigen]!==undefined?'anlage':ANLAGEN.anhang[eigen]!==undefined?'anhang':'';if(!art)return [[t]];const zahl=ANLAGEN[art][eigen],l=[];
  for(const m of t.matchAll(ANLAGE_NR)){
    if(!m[1].toLowerCase().startsWith(art)||ANDERSWO.test(t.slice(m.index+m[0].length,m.index+m[0].length+200)))continue;const roemisch=/^[IVX]/.test(m[2]);if(roemisch!==(eigen==='bund-baustellv')||zahl&&!roemisch&&Number(m[2])>zahl)continue;
    const nr=eigen==='bund-hoai'&&m[2]==='1'?/^\s(?:Nummer|Nr\.)\s(\d+(?:\.\d+)+)/.exec(t.slice(m.index+m[0].length)):null;l.push([m.index,m[0]+(nr?nr[0]:''),{v:eigen,s:art+(zahl?'-'+m[2].toLowerCase():''),a:nr?.[1]||''}]);
  }
  if(!zahl)for(const m of t.matchAll(ANLAGE_OHNE))if(m[1].toLowerCase()===art)l.push([m.index,m[0],{v:eigen,s:art,a:''}]);
  const out=[];let ab=0;for(const [i,x,z] of l.sort((a,b)=>a[0]-b[0])){if(z.s===hier&&!z.a)continue;out.push([t.slice(ab,i)],[x,z]);ab=i+x.length}
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
/* Verweise einer Richtlinie auf sich selbst: «Abschnitt 5.2.1», «Nr. 4.2.5», «Abschnitte 3.1.2 bis 3.5.6». Eine Anlage der Technischen Baubestimmungen spricht mit
   «Zu Abschnitt 4.2» von der Regel, die sie einführt (ANLAGE_ZU); hat das Office deren Text nicht, bleibt es Text. In einem Anhang ist es dessen eigene Nummer. */
const ANLAGE_ZU=Object.freeze({'by-baytb':{'anlage-a-2-2-1-1-1bay':'bund-mrflfw','anlage-a-2-2-1-4-1bay':'bund-mholzbaurl','anlage-a-2-2-1-8-1bay':'bund-mlar','anlage-a-2-2-1-9-1bay':'bund-msysboer','anlage-a-2-2-1-11-1bay':'bund-mluear','anlage-a-2-2-1-15-1bay':'bund-mindbaurl'},'bw-vwvtb':{'anlage-a-2-2-1-4-1':'bw-holzbaurl','anlage-a-2-2-bw2':'bw-holzbaurl'},
  'be-vvtb':{'anlage-a-2-2-1-1-1':'bund-mrflfw','anlage-a-2-2-1-4-1':'bund-mholzbaurl','anlage-a-2-2-2-7-1':'bund-mhhr'},'he-vvtb':{'anlage-a-2-2-1-1-1':'bund-mrflfw','anlage-a-2-2-1-4-1':'bund-mholzbaurl','anlage-a-2-2-1-15-1':'bund-mindbaurl'},'ni-vvtb':{'anlage-a-2-2-1-4-1':'ni-holzbaurl'},
  'nw-vvtb':{'anlage-a-2-2-1-1-1':'bund-mrflfw','anlage-a-2-2-1-4-1':'bund-mholzbaurl','anlage-a-2-2-1-8-1':'bund-mlar','anlage-a-2-2-1-9-1':'bund-msysboer','anlage-a-2-2-1-11-1':'bund-mluear','anlage-a-2-2-2-8-1':'bund-mindbaurl','anlage-a-3-2-5':'bund-mlueftung'},'hh-vvtb':{'anlage-a-2-2-1-4-1':'bund-mholzbaurl'},'sh-vvtb':{'anlage-a-2-2-1-1-1':'bund-mrflfw','anlage-a-2-2-1-4-1':'bund-mholzbaurl'}});
// Eigene Zählung in Anhängen: «A 1.2» der Holzbaurichtlinien, «Anhang 1» der Industriebaurichtlinien
const HOLZBAU=new Set(['bund-mholzbaurl','bw-holzbaurl','ni-holzbaurl']),INDUSTRIE=new Set(['bund-mindbaurl','bw-indbaurl','rp-indbaurl']);
const ZAHL='\\d{1,2}(?:\\.\\d{1,2}){0,4}(?![\\d/:]|\\.\\d)',WORT='(?:Abschnitte?n?|Kapitel|lfd\\. ?Nrn?\\.|Nrn?\\.|Nummern?|Ziffern?)',NORM=/(?:\b(?:DIN|EN|ISO|VDE|VDI|ETA|EAD|ETAG|Eurocode)\b|Norm)[^.;()„“]{0,80}$/,GEHOERT=/^\s?(?:de[rs]|von|in|aus|zu)?\s?(?:DIN|EN|Norm|VDI|VDE|Eurocode|TA|AVV|Anlage|UVPG)\b/;
const INNEN=new RegExp('Anlagen?\\s([A-D] ?\\d+(?:\\.\\d+)*/(?:BW ?)?\\d+ ?(?:Bay)?)(?![\\w/])|Anhang\\s((?:HE )?\\d{1,2}|[A-C](?![\\wäöüß.]))(?![\\d.])(?:,? (?:Abschnitt|Nr\\.|Ziffer) ('+ZAHL+'))?|('+WORT+')\\s((?:[A-D][ .]?)?'+ZAHL+')|Anlagen?\\s(C ?\\d+(?:\\.\\d+)+)(?![\\w/]|\\.\\d)','g'),MEHR=new RegExp('(,? (?:und|oder|bis|sowie) |, )((?:[A-D][ .]?)?'+ZAHL+')','y'),WEITERE=new RegExp('^(?:(?:,? (?:und|oder|bis|sowie) |, )(?:[A-D][ .]?)?'+ZAHL+')+');
/* Drei Länder veröffentlichen nur, worin sie vom Muster abweichen: Eine Nummer darin ist die des Musters. Zwei drucken die Anhänge nicht ab,
   Niedersachsen auch die Teile C und D nicht. */
const ABWEICHUNG=new Set(['bb-vvtb','rp-vvtb','sl-vvtb','sn-vwvtb']),OHNE_ANHANG=new Set(['bw-vwvtb','ni-vvtb','nw-vvtb','hh-vvtb']);
/* Nordrhein-Westfalen und Hamburg drucken einen Teil neu ab und lassen den Rest beim Muster: Was in ihrer Liste nicht steht, meint das Muster. */
const TEILWEISE=Object.freeze({'nw-vvtb':/^(?:a-2(?:-[\d-]+)?|a-[3-6](?:-[\d-]+)?|anlage-a-(?:1-2-4-12|1-2-9-2|2-2-1-(?:1|3|4|8|9|11)-1|2-2-2-8-1|3-2-[1-5]|4-2-[1-3]))$/,
  'hh-vvtb':/^(?:a-2-1-(?:1|5|14|15-5|16|18)|a-2-2(?:-[\d-]+)?|a-3-2-[47]|anlage-(?:a-1-2-8-6-1|a-1-2-1-[345]|a-1-2-3-1|a-2-2-1-4-1|a-2-2-2-1-1|a-3-2-1|a-4-2-[23]|b-4-2-[23]))$/});
const tbWo=(eigen,k)=>TEILWEISE[eigen]&&!TEILWEISE[eigen].test(k)?'bund-mvvtb':eigen;
const alsSchluessel=x=>s(x).replace(/^([A-D])(?=\d)/,'$1 ').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// «Nr. 5.2.1 M-LüAR», «Abschnitt 4.3 der M-LAR», «Anlage A 4.2/3Bay BayTB», «Anhang 6 Nr. 4 BayTB»: der Name des Regelwerks gehört zum Verweis.
const REGELWERK=GESETZE.filter(l=>l.einheit==='Nr.').sort((a,b)=>b.kuerzel.length-a.kuerzel.length),AUSSEN=new RegExp('(?:'+WORT+'\\s((?:[A-D][ .]?)?'+ZAHL+')|Anlage\\s([A-D] ?\\d+(?:\\.\\d+)*/(?:BW ?)?\\d+ ?(?:Bay)?)|Anhang\\s(\\d{1,2})(?:\\sNr\\.\\s('+ZAHL+'))?)\\s(?:de[rs] |zu den |zur )?('+REGELWERK.map(l=>l.kuerzel).join('|')+')(?![\\wÄÖÜäöüß-])','g');
const BAUBESTIMMUNG=/(?:baytb|vwvtb|vvtb|mvvtb26)$/;  // ihre Nummern haben immer einen Buchstaben
function aussen(t,liste,eigen=''){  // «Anhang 8 der MVV TB» in der Ausgabe 2026/1 meint sie selbst
  const out=[];let ab=0;
  for(const m of t.matchAll(AUSSEN)){
    const w=REGELWERK.find(l=>l.kuerzel===m[5]&&liste.some(x=>x.id===l.id))?.id,v=w&&eigen.startsWith(w)?eigen:w;if(!v||m[1]&&/^\d/.test(m[1])&&BAUBESTIMMUNG.test(v))continue;const n=s(m[1]).split('.');
    out.push([t.slice(ab,m.index)],[m[0],m[2]?{v,s:'anlage-'+alsSchluessel(m[2]),a:''}:m[3]?{v,s:'anhang-'+m[3]+(m[4]?'-'+alsSchluessel(m[4]):''),a:''}:/^[A-D]/.test(m[1])?{v,s:alsSchluessel(m[1]),a:''}:{v,s:n.slice(0,2).join('-'),a:n.length>2?m[1]:''}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
function innen(t,eigen,hier,liste){
  const tb=BAUBESTIMMUNG.test(eigen),anhang=/^anhang-\d+/.exec(s(hier))?.[0]||'',regel=ANLAGE_ZU[eigen]?.[hier]||'',da=v=>liste.some(l=>l.id===v),out=[];let ab=0;INNEN.lastIndex=0;
  const nummer=n=>{
    if(/^[A-D]\./.test(n))return eigen==='bund-talaerm'?{v:eigen,s:alsSchluessel(n.split('.').slice(0,3).join('.')),a:n.split('.').length>3?n:''}:null;  // «Abschnitt B.3» meint sonst eine Norm
    if(/^[A-D]/.test(n))return tb?{v:ABWEICHUNG.has(eigen)||eigen==='ni-vvtb'&&/^[CD]/.test(n)?'bund-mvvtb':tbWo(eigen,alsSchluessel(n)),s:alsSchluessel(n),a:''}:HOLZBAU.has(eigen)?{v:eigen,s:alsSchluessel(n.split('.').slice(0,2).join('.')),a:''}:null;
    const z=n.split('.');
    if(anhang&&TEILWEISE[eigen]){const dort=/^anhang-\d+-(\d+)/.exec(s(hier))?.[1];return dort&&dort!==z[0]?null:{v:'bund-mvvtb',s:anhang+'-'+z.slice(0,2).join('-'),a:''}}  // sie ändern einzelne Abschnitte eines Anhangs, der beim Muster steht
    const ziel=!tb?eigen:anhang?eigen:da(regel)?regel:'';return ziel?{v:ziel,s:(anhang&&tb?anhang+'-':'')+z.slice(0,2).join('-'),a:z.length>2?n:''}:null;
  };
  // Schleswig-Holstein nennt die Anlagen zu Teil C ohne Schrägstrich: «Anlagen C 2.1.2 und C 2.1.3».
  const anlage=x=>{const k='anlage-'+alsSchluessel(x);return {v:ABWEICHUNG.has(eigen)&&eigen!=='rp-vvtb'?'bund-mvvtb':tbWo(eigen,k),s:k,a:''}};
  for(let m;(m=INNEN.exec(t));){
    if(NORM.test(t.slice(Math.max(0,m.index-100),m.index)))continue;
    // «Satz 1 Nr. 2» zählt eine Aufzählung; eine Nummer der Richtlinie hat einen Punkt. Die TA Lärm sagt «Nummer 6» und meint ihre.
    if(m[4]&&/^N/.test(m[4])&&!m[5].includes('.')&&!/^[A-D]/.test(m[5])&&!(eigen==='bund-talaerm'&&m[4][1]==='u')||eigen==='bund-talaerm'&&s(m[4]).startsWith('lfd'))continue;
    // «Anlage 3 Nr. 3.2» zählt die Anlage. «Ziffern 4.1, 4.2 AVV Baulärm»: Wem die Reihe gehört, steht hinter ihrem Ende.
    if(m[4]&&(/\bAnlage \d{1,2},? $/.test(t.slice(0,m.index))||GEHOERT.test(t.slice(INNEN.lastIndex).replace(WEITERE,''))))continue;
    // «Anhang B» heißt nur in Berlin einer; die Technischen Baubestimmungen, die ihre Anhänge nicht abdrucken, meinen die des Musters.
    if(/^[A-C]$/.test(s(m[2]))&&eigen!=='be-vvtb')continue;
    const z=m[1]?tb?anlage(m[1]):null:m[6]?eigen==='sh-vvtb'?anlage(m[6]):null:m[2]?tb?{v:ABWEICHUNG.has(eigen)||OHNE_ANHANG.has(eigen)?'bund-mvvtb':eigen,s:'anhang-'+alsSchluessel(m[2])+(m[3]?'-'+alsSchluessel(m[3]):''),a:''}:HOLZBAU.has(eigen)?Number(m[2])>4?{v:'bund-mvvtb',s:'anhang-'+m[2],a:''}:{v:eigen,s:'a-'+m[2],a:''}:INDUSTRIE.has(eigen)?{v:eigen,s:'anhang-'+m[2],a:''}:null:nummer(m[5]);
    if(!z)continue;out.push([t.slice(ab,m.index)],[m[0],z]);ab=INNEN.lastIndex;
    if(m[4]||m[6]){MEHR.lastIndex=ab;for(let w;(w=MEHR.exec(t));){const y=m[6]?anlage(w[2]):nummer(w[2]);if(!y)break;out.push([w[1]],[w[2],y]);ab=MEHR.lastIndex}INNEN.lastIndex=ab}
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
/* Mit dem Gesetz vorn, wie in Anleitungen und Notizen: «BayBO Art. 62a, 62b», «VOB/A § 7 Abs. 2», «HOAI Anlage 10 LPH 3 a) und b); Anlage 14 LPH 3 c)».
   Das Gesetz gilt für jede Stelle der Reihe, auch hinter einer Klammer («BauGB § 30 (Bebauungsplan), § 34 (Innenbereich)»). Steht hinter einer Stelle ein
   anderes Gesetz, endet die Reihe davor. Eine Leistungsphase der HOAI ist ein Ziel für sich: a = 'lph3' oder 'lph3.ab'. */
const VORN=[['Baugesetzbuch','bund-baugb'],['Baunutzungsverordnung','bund-baunvo'],['Bayerische Bauordnung','by-baybo'],['Bauvorlagenverordnung','by-bauvorlv'],['Musterbauordnung','bund-mbo']],VORN_ID=new Map(VORN),gesetzMit=(name,liste)=>liste.find(l=>l.kuerzel===name)||liste.find(l=>l.id===VORN_ID.get(name))||null;
const GESETZ=NACH_LAENGE.map(l=>l.kuerzel).concat(VORN.map(x=>x[0])).join('|'),GRENZ='(?![\\wÄÖÜäöüß])',
  KOPF=new RegExp('(?<![\\wÄÖÜäöüß/-])('+GESETZ+')(?=[,:]?\\s(?:§|Art\\.|Artikel|Anlagen?\\s\\d))','g'),
  // Gehört das Gesetz zu einer Stelle davor («§ 34 BauGB, § 35 …»), führt es keine Reihe an.
  DAVOR=/(?:§§?|Art\.|Artikel|Anlagen?|Abschnitt|Nr\.)\s?\d+[a-z]?(?:[\s,.]|\d+[a-z]?|Abs\.|Absatz|Satz|S\.|Nr\.|Nummer|Buchst\.|und\b|oder\b|bis\b|de[rs]\b|zu[rm]\b|LPH|[a-k]\)|[a-k]\b)*$/,
  PARAGRAF=/(§§?|Art\.|Artikel)\s?(\d+[a-z]?)(?![\d/]|\.\d)(?:\s(EU|VS)\b)?(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?(?:\s(?:Satz|S\.|Halbsatz|Nr\.|Nummer|Buchst\.|Buchstabe)\s?[0-9a-z]{1,3}(?![\w]))*/y,
  ANLAGE=/(Anlagen?)\s(\d{1,2})(?:\.\d+)?(?![\d.]*\d)(?:,?\s(?:Nr\.|Nummer)\s(\d+(?:\.\d+)+))?/y,PHASE=/,?\s?(?:LPH|Leistungsphase)\s([1-9])(?!\d)/y,
  WEITER=/(?:\s\([^()§]{1,160}\))?(?:,\s|;\s|\s?\/\s?|\s(?:und|oder|bis|sowie)\s)/y,BLANK=/(\d+[a-z]?)(?:\s(?:Abs\.|Absatz)\s?(\d+[a-z]?))?(?=\s\(|\s(?:und|oder|bis|sowie)\s|[.,;:)\]/]|$)(?![,.]\d)/y;
const nimm=(re,t,i)=>{re.lastIndex=i;const m=re.exec(t);return m&&m.index===i?m:null};
// «a)», «a) und b)», «a, b», «a) bis d)» → die Buchstaben und wo es weitergeht
function buchstaben(t,i){
  const erst=nimm(/\s([a-k])\)?(?![\wäöüß])/y,t,i);if(!erst)return ['',i];let l=erst[1],j=i+erst[0].length;
  for(let m;(m=nimm(/(,\s?|\s(?:und|oder|bis)\s|\s?–\s?)([a-k])\)?(?![\wäöüß])/y,t,j));){const von=l[l.length-1].charCodeAt(0);if(/bis|–/.test(m[1]))for(let c=von+1;c<m[2].charCodeAt(0);c++)l+=String.fromCharCode(c);l+=m[2];j+=m[0].length}
  return [l,j];
}
// Eine Stelle ab i: {ende, art, s, a} oder null; vorher: die Stelle davor, für «62b» und «LPH 2 d)»
function eineStelle(t,i,g,vorher){
  let m=nimm(PARAGRAF,t,i);
  if(m){if((g.einheit==='Art.')!==(m[1][0]==='A')||g.einheit==='Nr.'||m[3]&&g.id!=='bund-voba')return null;return {ende:i+m[0].length,art:m[1]==='§§'||m[1][0]==='A'?'reihe':'einzeln',s:m[2]+(m[3]?'-'+m[3].toLowerCase():''),a:m[4]||''}}
  const phase=(s0,nr,j)=>{const p=g.id==='bund-hoai'&&nimm(PHASE,t,j);if(!p)return {ende:j,art:'anlage',s:s0,nr,a:nr};const [l,e]=buchstaben(t,j+p[0].length);return {ende:e,art:'anlage',s:s0,nr,a:nr+'lph'+p[1]+(l?'.'+l:'')}};
  m=nimm(ANLAGE,t,i);if(m)return phase('anlage-'+m[2],m[3]||'',i+m[0].length);
  if(!vorher)return null;
  if(vorher.art==='anlage'){const p=nimm(PHASE,t,i);if(p)return phase(vorher.s,vorher.nr,i);m=nimm(/(\d{1,2})(?=\s\(|[.,;:)]|$)(?!\.\d)/y,t,i);return m?phase('anlage-'+m[1],'',i+m[0].length):null}
  m=nimm(BLANK,t,i);return m&&(vorher.art==='reihe'||/[a-z]$/.test(m[1]))?{ende:i+m[0].length,art:'reihe',s:m[1],a:m[2]||''}:null;
}
const FOLGT=new RegExp('^\\s(?:de[rs]\\s|zu[rm]\\s)?(?:'+GESETZ+')'+GRENZ);
function gesetzVorn(t,liste){
  const out=[];let ab=0;KOPF.lastIndex=0;
  for(let k;(k=KOPF.exec(t));){
    const g=gesetzMit(k[1],liste),vor=t.slice(Math.max(0,k.index-80),k.index).replace(/\s$/,' ');
    // «BauGB § 34, BayBO Art. 62a»: Nach dem Komma beginnt das nächste Gesetz.
    if(!g||DAVOR.test(vor)&&!(/[,;] $/.test(vor)&&!/^[,:]/.test(t.slice(k.index+k[0].length))))continue;
    let i=k.index+k[0].length;i+=/^[,:]?\s/.exec(t.slice(i))[0].length;let x=eineStelle(t,i,g,null),anfang=k.index,da=false;
    while(x){
      if(FOLGT.test(t.slice(x.ende,x.ende+40)))break;
      if(anfang>ab)out.push([t.slice(ab,anfang)]);out.push([t.slice(anfang,x.ende),{v:g.id,s:x.s,a:x.a}]);ab=x.ende;da=true;
      const w=nimm(WEITER,t,x.ende);if(!w)break;anfang=x.ende+w[0].length;x=eineStelle(t,anfang,g,x);
    }
    if(da)KOPF.lastIndex=ab;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
// «Anlage 10 LPH 3 a) HOAI», «Anlage 1 der BauVorlV», «Anlage GaStellV»
const ANLAGE_VON=new RegExp('(Anlage|Anhang)(?:\\s(\\d{1,2})(?:\\.\\d+)?(?:,?\\sNr\\.\\s(\\d+(?:\\.\\d+)+))?(?:,?\\s(?:LPH|Leistungsphase)\\s([1-9])((?:\\s|,\\s|\\s(?:und|bis)\\s)[a-k]\\))*)?)?\\s(?:de[rs]\\s|zu[rm]\\s)?('+GESETZE.filter(l=>l.einheit!=='Nr.').sort((a,b)=>b.kuerzel.length-a.kuerzel.length).map(l=>l.kuerzel).join('|')+')'+GRENZ,'g');
function anlageVon(t,liste){
  const out=[];let ab=0;
  for(const m of t.matchAll(ANLAGE_VON)){
    const g=gesetzMit(m[6],liste);if(!g||m[4]&&g.id!=='bund-hoai')continue;const p=m[4]?m.index+m[0].indexOf(m[4],m[0].search(/LPH|Leistungsphase/))+1:0,l=p?buchstaben(t,p)[0]:'';
    out.push([t.slice(ab,m.index)],[m[0],{v:g.id,s:m[1].toLowerCase()+(m[2]?'-'+m[2]:''),a:s(m[3])+(m[4]?'lph'+m[4]+(l?'.'+l:''):'')}]);ab=m.index+m[0].length;
  }
  out.push([t.slice(ab)]);return out.filter(x=>x[0]);
}
/* Fundstellen in fertigem HTML zu Links: nur in Text, nie in einem Tag, einem Link, einem Knopf oder Code. land: für Kürzel, die es in mehreren Ländern gibt (VIELE);
   wo: der Weg zur Seite. Der Link nimmt den Namen des Gesetzes mit. */
const FEST=/(<(a|button|code|pre|textarea|select)\b[\s\S]*?<\/\2>|<[^>]*>)/i,ANDERES=/^\s*\(?(?:Schleswig|Saarland|Rheinland|Bremen|Berlin|Brandenburg|Sachsen|Thüringen|Hessen|Hamburg|Niedersachsen|Nordrhein|Mecklenburg|S[HL]\b|RP\b|NRW\b)/;
const NAME=new RegExp('^(?:\\s(?:Satz|Halbsatz|Nr\\.|Buchst\\.)\\s?[0-9a-z]+)*\\s(?:'+ALLE_KUERZEL+')(?![\\wÄÖÜäöüß])');
const REIHE=new RegExp('(§§|Art\\.)\\s?(\\d+[a-z]?)((?:\\s?(?:,|und|oder|bis)\\s\\d+[a-z]?)+)(?=\\s(?:'+GESETZE.map(l=>l.kuerzel).join('|')+')(?![\\wÄÖÜäöüß]))','g');
function verlinke(html,{land='',wo='./vorschriften.html'}={}){
  html=s(html);if(!/§|Art\.|Artikel|Nr\.|Abschnitt|Anlage|Anhang/.test(html))return html;html=html.replace(/&nbsp;|&#160;/g,'\u00a0');const hier=land||landImText(html),liste=fuerLand(GESETZE,hier).concat(hier?[]:GESETZE.filter(l=>l.id==='bw-lbo')),teile=html.split(FEST);let r='';
  for(let i=0;i<teile.length;i+=3){
    // «§§ 19, 20 BauNVO», «§§ 33 und 35 HOAI»: jede Zahl für sich
    const l=gesetzVorn(teile[i],liste).flatMap(x=>x[1]?[x]:anlageVon(x[0],liste)).flatMap(x=>x[1]?[x]:verweise(x[0].replace(REIHE,(g,z,a,b)=>{const e=z==='§§'?'§ ':'Art. ';return e+a+b.replace(/\d+[a-z]?/g,q=>e+q)}),'',liste,'',hier));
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
/* Eine amtliche Adresse, die das Office selbst im Wortlaut hat: gesetze-im-internet.de/hoai_2013/anlage_10.html → 'bund-hoai:anlage-10'; sonst ''. */
const ANDERS={bimschv_1:'bimschv1',bbaug:'baugb',geg:'gmodg',woeigg:'weg',erbbauv:'erbbaurg',arbst_ttv:'arbstaettv',bo:'baybo',spruefv:'sprfv',gav:'gastellv'};
function ausAdresse(url){
  const b=/gesetze-im-internet\.de\/([a-z0-9_]+)\/(?:__(\d+[a-z]*)|anlage(?:_(\d+[a-z]*))?)\.html/.exec(s(url)),y=b?null:/gesetze-bayern\.de\/Content\/Document\/Bay([A-Za-z]+)(?:2008)?-(\d+[a-z]*)(?![\w-])/.exec(s(url));if(!b&&!y)return '';
  const n=b?b[1].replace(/_\d+$/,''):y[1].toLowerCase(),id=(b?'bund-':'by-')+(ANDERS[n]||n);return GESETZE.some(l=>l.id===id)?id+':'+(b?b[2]||'anlage'+(b[3]?'-'+b[3]:''):y[2]):'';
}
return Object.freeze({GESETZE,verweise,finde,verlinke,ausAdresse});
});
