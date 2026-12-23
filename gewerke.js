/*
 * TBA Office · Gewerke des Büros (08.12.2026, Claude; Gari: «definida una vez, sirve para la KB, la Vergabe y el
 * Bauzeitenplan … La agrupación la propone el asistente y tú la corriges»).
 *
 * Ein Gewerk ist die Vergabeeinheit (GW, Kürzel wie im Büro-Excel: BM, ZI, FE …), nicht die Kostengruppe: KG 331 ist
 * im selben Haus Rohbau (Stahlbeton UG) und Holzbau (Holzrahmen EG/OG). Der Katalog steht in der Datenbank
 * (office_gewerke, Projektleitung und Admin pflegen ihn); STANDARD ist derselbe Stand für Tests und als Rückfall.
 * Die Regel schlägt für eine Position ohne GW ein Gewerk vor, aus KG und Text (Bezeichnung, Element). Was die Person
 * in die Spalte GW schreibt, gilt; «--» heißt ausdrücklich ohne Gewerk. Rein und deterministisch, ohne Netz.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_GEWERKE=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  // Blöcke für die Bauherren-Ansicht des Bauzeitenplans (in der Reihenfolge des Bauablaufs).
  const BLOECKE=Object.freeze([['rohbau','Rohbau'],['huelle','Gebäudehülle'],['technik','Technische Anlagen'],
    ['ausbau','Innenausbau'],['aussen','Außenanlagen'],['abschluss','Abschluss']]);
  // Vorschlag vom 08.12.2026 aus der Hoja «Leistungsbereiche» der Büro-Kostenberechnung (STLB-Bau) und den GW der
  // alten Kostenberechnungen; vorlauf = Wochen nach dem Zuschlag für Werkplanung, Fertigung und Lieferung.
  const e=(code,name,stlb,block,vorlauf,witterung,aliase=[])=>Object.freeze({code,name,stlb:Object.freeze(stlb),block,
    vorlauf,witterung,aliase:Object.freeze(aliase)});
  const STANDARD=Object.freeze([
    e('AR','Abbruch und Rückbau',['084','087'],'rohbau',0,false),
    e('ER','Erdarbeiten',['002','008','009','010'],'rohbau',0,true),
    e('BM','Rohbau (Beton- und Maurerarbeiten)',['000','001','012','013'],'rohbau',0,true,['RB']),
    e('AB','Abdichtung',['018'],'rohbau',0,true),
    e('SB','Stahlbau',['017'],'rohbau',6,false),
    e('ZI','Holzbau (Zimmerer)',['016'],'rohbau',8,true),
    e('DA','Dachdeckung',['020'],'huelle',0,true),
    e('DAB','Dachabdichtung',['021'],'huelle',0,true),
    e('SP','Spengler (Klempner)',['022'],'huelle',0,true,['HS']),
    e('FE','Fenster und Außentüren',['026'],'huelle',10,false),
    e('SS','Sonnenschutz',['030'],'huelle',6,false,['SO']),
    e('FA','Fassadenbekleidung',['038'],'huelle',8,true),
    e('PU','Putz und Stuck, Wärmedämmsysteme',['023'],'huelle',0,true,['WD']),
    e('HA','Hausanschlüsse (Versorger)',[],'technik',12,false),
    e('HLS','Heizung, Lüftung, Sanitär',['040','041','042','044','045','046','047','075','078'],'technik',0,false,['HZG','SAN']),
    e('ELT','Elektro',['050','053','054','055','057','058','059','061','062','063','064','070'],'technik',0,false),
    e('AZ','Aufzug',['069'],'technik',14,false),
    e('MM','Medientechnik',['060'],'technik',4,false),
    e('TB','Trockenbau',['039'],'ausbau',0,false),
    e('ES','Estrich',['025'],'ausbau',0,false),
    e('FL','Fliesen und Platten',['024'],'ausbau',0,false),
    e('NS','Naturstein',['014'],'ausbau',8,false),
    e('BO','Parkett und Bodenbeläge',['028','036'],'ausbau',4,false),
    e('MA','Maler und Lackierer',['034','037'],'ausbau',0,false),
    e('IT','Innentüren',['027'],'ausbau',8,false),
    e('BT','Schreiner (Einbaumöbel, Küche)',['027'],'ausbau',8,false,['TI']),
    e('SL','Schlosser (Metallbau)',['031'],'ausbau',6,false),
    e('GL','Glas (Ganzglas, Glaswände)',['032'],'ausbau',4,false),
    e('KA','Kamin und Ofen',[],'ausbau',8,false),
    e('WE','Sauna und Wellness',[],'ausbau',8,false),
    e('SA','Schließanlage',['029'],'abschluss',4,false),
    e('RE','Baureinigung',['033'],'abschluss',0,false),
    e('AU','Ausstattung (Vorhänge, lose Möbel)',[],'abschluss',8,false),
    e('AA','Außenanlagen (Garten- und Landschaftsbau)',['003','004','080'],'aussen',0,true)
  ]);
  // Kürzel wie in der Kostenberechnung (kosten-rechnen.js): groß, ohne Leerzeichen, höchstens 8 Zeichen.
  function kurz(x){return String(x??'').trim().toUpperCase().replace(/\s+/g,'').slice(0,8)}
  const OHNE=/^-+$/;

  // ---------- Regel: KG + Text → Gewerk ----------
  // Erste passende Regel gilt. sicher=false heißt: nur die Kostengruppe passt, der Text sagt nichts (zu prüfen).
  const HOLZ=/holz|kvh|\bbsp\b|brettsperr|\bbsh\b|brettschicht|gl ?2[48]|\bc ?24\b|sparren|pfette|\bosb\b|balkenlage/;
  const STAHL=/stahl(?!beton)|metallstütze|\bhe[abm] ?\d|\bipe ?\d/;
  const BETON=/stahlbeton|sichtbeton|ortbeton|streifenfundament|fundament|c ?25\/30|c ?30\/37|betonwand|stützwand/;
  const r=(kg,code,grund,{text=null,nicht=null,sicher=true}={})=>Object.freeze({kg,code,grund,text,nicht,sicher});
  const REGELN=Object.freeze([
    // Keine Bauleistung: Grundstück, Baunebenkosten, Finanzierung, Ausgleich und Übergang.
    r(/^[178]\d\d$/,'','keine Bauleistung (KG 100, 700, 800)'),
    r(/^2[45]\d$/,'','keine Bauleistung (KG 240, 250)'),
    r(/^22\d$/,'HA','öffentliche Erschließung: Hausanschlüsse der Versorger'),
    r(/^21\d$/,'AR','Abbruch',{text:/abbruch|rückbau|rueckbau|entkern|abriss/}),
    r(/^2[13]\d$/,'ER','Herrichten und Erschließung auf dem Grundstück',{sicher:false}),
    // Fachwörter vor Material: was den Handwerker nennt, entscheidet.
    r(/^[3-6]\d\d$/,'WE','Sauna, Wellness, Pool',{text:/sauna|dampfbad|infrarotkabine|whirlpool|schwimmbad|\bpool\b|swimspa/,nicht:/maler|anstrich/}),
    r(/^[3-6]\d\d$/,'KA','Kamin, Ofen',{text:/\bkamin|kachelofen|heizkamin|feuerstätte|feuerstaette/}),
    r(/^[3-5]\d\d$/,'ELT','Photovoltaik',{text:/photovoltaik|\bpv\b|pv-anlage|solarstrom/}),
    r(/^[3-5]\d\d$/,'HLS','Solarthermie',{text:/solarthermie/}),
    r(/^(38\d|47\d|6\d\d)$/,'BT','Küche',{text:/küche|kueche/}),
    r(/^(338|347|366|6\d\d)$/,'AU','Vorhänge, Textilien',{text:/vorhang|vorhänge|gardine|textil/}),
    r(/^3\d\d$/,'MA','Maler',{text:/maler|lackier|tapez|lasur/,nicht:/gipskarton|\bgkf?\b|trockenbau|ständer|staender/}),
    r(/^(33[5689]|34[5-9]|35[49]|36[49]|39\d)$/,'MA','Anstrich',{text:/anstrich|beschichtung/,nicht:/putz|gipskarton|\bgkf?\b|trockenbau|ständer|staender|epoxi/}),
    r(/^(33[269]|34[2569]|35[249]|36[49])$/,'TB','Trockenbau',{text:/gipskarton|\bgkf?\b|gk-|trockenbau|ständerwand|ständerwerk|metallständer|vorsatzschale|abgehängt|akustikdecke|feuerschutzplatte/}),
    r(/^(324|353|523)$/,'ES','Estrich',{text:/estrich|trittschall|ausgleichsschicht/}),
    r(/^(324|353|42\d)$/,'HLS','Fußbodenheizung',{text:/fußbodenheizung|fussbodenheizung|\bfbh\b/}),
    r(/^(32\d|33[5689]|34\d|35\d|38\d|5\d\d)$/,'NS','Naturstein',{text:/naturstein|marmor|granit|travertin|schiefer|quarzit|solnhofer|juramarmor/}),
    r(/^(32\d|336|34\d|35\d|38\d|5\d\d)$/,'FL','Fliesen',{text:/fliese|feinsteinzeug|mosaik|keramik/}),
    r(/^(324|353|523)$/,'AB','Abdichtung',{text:/abdichtung/}),
    r(/^(324|353|523)$/,'BO','Parkett, Bodenbelag, Beschichtung',{text:/parkett|diele|holzboden|teppich|linoleum|vinyl|kautschuk|bodenbelag|epoxi|beschichtung/}),
    r(/^(33[689]|34\d|35\d|36[4-9]|38\d|5\d\d)$/,'GL','Ganzglas, Glaswände',{text:/ganzglas|glaswand|glas-trennwand|glastrennwand|glastür|glastuer|glasbrüstung|glasgeländer|duschwand/}),
    r(/^(339|34[39]|35[29]|36[49]|38\d|5\d\d)$/,'SL','Geländer, Brüstung',{text:/geländer|gelaender|brüstung|bruestung|absturz|handlauf/}),
    // KG 300 nach Kostengruppe.
    r(/^31\d$/,'ER','Baugrube, Erdbau'),
    r(/^321$/,'BM','Baugrundverbesserung in Beton',{text:/beton|fundament/}),
    r(/^321$/,'ER','Baugrundverbesserung'),
    r(/^32[23]$/,'BM','Gründung, Bodenplatte'),
    r(/^324$/,'BO','Gründungsbelag',{sicher:false}),
    r(/^325$/,'BM','Sauberkeitsschicht, Folie, Perimeterdämmung',{text:/sauberkeit|folie|perimeter|\bxps\b|magerbeton/}),
    r(/^325$/,'AB','Abdichtung der Gründung'),
    r(/^326$/,'ER','Dränage'),
    r(/^329$/,'BM','Gründung, Sonstiges',{sicher:false}),
    r(/^355$/,'SL','Stahltreppe',{text:/stahl(?!beton)|metall/}),
    r(/^355$/,'BT','Holztreppe',{text:/holz.*treppe|treppe.*holz/}),
    r(/^(33[123]|34[13]|35[15]|36[15])$/,'ZI','Holzbau',{text:HOLZ}),
    r(/^(333|343|351|361)$/,'SB','Stahlbau',{text:STAHL}),
    r(/^(33[12]|34[12]|35[15]|36[15])$/,'BM','Rohbau, Massivbau',{text:/beton|mauerwerk|ziegel|kalksand|\bks\b|porenbeton|kalkstein-\/ks/}),
    r(/^(33[123]|34[13]|35[15])$/,'BM','Rohbau',{sicher:false}),
    r(/^36[15]$/,'ZI','Dachkonstruktion (meist Holz)',{sicher:false}),
    r(/^342$/,'BM','nichttragende Wand, massiv',{sicher:false}),
    r(/^334$/,'SL','Tor',{text:/garagentor|sektionaltor|rolltor|\btore?\b/}),
    r(/^334$/,'FE','Fenster und Außentüren'),
    r(/^335$/,'PU','Außenputz, WDVS',{text:/putz|wdvs|wärmedämmverbund|waermedaemmverbund/}),
    r(/^335$/,'ZI','Holzfassade',{text:/holzschalung|lärche|laerche|holzfassade|boden-deckel|rhombus/}),
    r(/^335$/,'FA','Fassadenbekleidung',{text:/metall|blech|alu|bronze|hinterlüftet|hinterlueftet|platte|faserzement|keramik/}),
    r(/^335$/,'FA','Fassadenbekleidung',{sicher:false}),
    r(/^(336|345)$/,'PU','Innenputz',{text:/putz/}),
    r(/^(336|345)$/,'BT','Holzbekleidung innen',{text:/holz|paneel/}),
    r(/^(336|345)$/,'PU','Wandbekleidung innen',{sicher:false}),
    r(/^337$/,'FA','Elementfassade'),
    r(/^(338|366)$/,'SS','Sonnenschutz'),
    r(/^347$/,'AU','Lichtschutz innen'),
    r(/^344$/,'IT','Innentüren'),
    r(/^346$/,'TB','elementierte Innenwand'),
    r(/^352$/,'BM','Deckenöffnung',{sicher:false}),
    r(/^353$/,'BO','Deckenbelag',{sicher:false}),
    r(/^354$/,'PU','Deckenputz',{text:/putz/}),
    r(/^354$/,'TB','Deckenbekleidung',{sicher:false}),
    r(/^362$/,'DAB','Lichtkuppel, Flachdachfenster',{text:/lichtkuppel|flachdach/}),
    r(/^362$/,'DA','Dachfenster (setzt der Dachdecker)',{sicher:false}),
    r(/^363$/,'DAB','Dachabdichtung',{text:/abdichtung|bitumen|flachdach|gründach|gruendach|begrünung|kunststoffbahn|epdm|terrasse|gefälle/}),
    r(/^363$/,'SP','Spenglerarbeiten',{text:/blech|spengler|klempner|verblechung|attika|rinne|kupfer|zink|stehfalz/}),
    r(/^363$/,'DA','Dachdeckung',{text:/ziegel|biber|dachstein|deckung|schindel/}),
    r(/^363$/,'DA','Dachbelag',{sicher:false}),
    r(/^364$/,'TB','Dachbekleidung innen',{sicher:false}),
    r(/^369$/,'DA','Dach, Sonstiges',{sicher:false}),
    r(/^3[3-5]9$/,'BM','Sonstiges zur Kostengruppe',{sicher:false}),
    r(/^37\d$/,'BM','Infrastrukturanlage',{sicher:false}),
    r(/^38\d$/,'BM','Einbau in Beton',{text:/beton|wand|wände|waende|mauer/}),
    r(/^38\d$/,'AA','Einbau im Freien',{text:/kies|platten|terrasse|pflanz|garten/}),
    r(/^38\d$/,'BT','Einbaumöbel',{text:/schrank|schränke|einbau|möbel|regal|garderobe|waschtisch/}),
    r(/^38\d$/,'BT','Einbau',{sicher:false}),
    r(/^39\d$/,'RE','Baureinigung',{text:/reinigung/}),
    r(/^39\d$/,'SA','Schließanlage',{text:/schließ|schliess/}),
    r(/^39\d$/,'BM','Baustelleneinrichtung, Gerüst',{text:/gerüst|geruest|baustelleneinrichtung|einrichten|räumen/}),
    r(/^39\d$/,'BM','Sonstige Maßnahmen',{sicher:false}),
    // KG 400.
    r(/^4[123]\d$/,'HLS','Heizung, Lüftung, Sanitär'),
    r(/^44\d$/,'ELT','Elektro'),
    r(/^45\d$/,'MM','Medientechnik',{text:/multimedia|heimkino|beschallung|audio|medientechnik/}),
    r(/^45\d$/,'ELT','Kommunikation, Sicherheit'),
    r(/^46\d$/,'AZ','Förderanlagen'),
    r(/^471$/,'BT','Küchentechnik',{sicher:false}),
    r(/^47\d$/,'HLS','Nutzungsspezifische Anlagen',{sicher:false}),
    r(/^48\d$/,'ELT','Gebäudeautomation'),
    r(/^49\d$/,'HLS','Technik, Sonstiges',{sicher:false}),
    // KG 500.
    r(/^5\d\d$/,'ZI','Nebengebäude in Holz',{text:/(gartenhaus|nebengebäude|nebengebaeude).*(holz|ständer|staender|sparren)|(holz|ständer|sparren).*gartenhaus/}),
    r(/^5\d\d$/,'PU','Putz am Nebengebäude',{text:/putz/}),
    r(/^5\d\d$/,'BM','Stützwand, Fundament in Beton',{text:BETON}),
    r(/^5\d\d$/,'SL','Pergola, Überdachung',{text:/pergola|glasdach|überdachung|ueberdachung|carport/}),
    r(/^5\d\d$/,'AA','Außenanlagen'),
    // KG 600.
    r(/^6\d\d$/,'AU','lose Ausstattung',{text:/leuchte|lampe|sofa|teppich|lose möbel/}),
    r(/^6\d\d$/,'BT','Einbaumöbel',{text:/schrank|schränke|einbau|möbel|regal|garderobe|waschtisch|küche/}),
    r(/^6\d\d$/,'BT','Ausstattung',{sicher:false})
  ]);
  function normText(...teile){return teile.filter(Boolean).map(x=>String(x)).join(' ').toLowerCase().replace(/\s+/g,' ')}
  // Vorschlag für eine Position (Bezeichnung, Bauteiltyp und der Titel ihres Elements).
  function vorschlag(pos,{element=''}={}){
    const kg=String(pos?.kg??'').trim();
    const text=normText(pos?.titel,pos?.bauteiltyp,element);
    for(const x of REGELN){
      if(!x.kg.test(kg))continue;
      if(x.text&&!x.text.test(text))continue;
      if(x.nicht&&x.nicht.test(text))continue;
      return {code:x.code,regel:'KG '+kg+': '+x.grund,sicher:!!x.text||x.sicher};
    }
    return {code:'',regel:/^\d{3}$/.test(kg)?'Keine Regel für KG '+kg:'Ohne Kostengruppe',sicher:false};
  }

  // ---------- Katalog: Namen, Alias, Lose ----------
  // liste: Zeilen aus office_gewerke ({code,name,…,aliase,aktiv}) oder STANDARD.
  const LOS=/^([A-ZÄÖÜ]+?)(\d{1,2}|I{1,3}|IV|V|VI{1,3}|IX|X)$/;
  function index(liste){
    const alle=(Array.isArray(liste)&&liste.length?liste:STANDARD).filter(x=>x&&x.code);
    const nachCode=new Map(),nachAlias=new Map();
    for(const x of alle){
      const z={code:kurz(x.code),name:String(x.name||''),stlb:x.stlb||[],block:x.block||'ausbau',
        vorlauf:Number.isInteger(x.vorlauf)?x.vorlauf:(Number.isInteger(x.vorlauf_wochen)?x.vorlauf_wochen:0),
        witterung:!!x.witterung,aliase:(x.aliase||[]).map(kurz),aktiv:x.aktiv!==false};
      nachCode.set(z.code,z);
    }
    for(const z of nachCode.values())for(const a of z.aliase)if(a&&!nachCode.has(a))nachAlias.set(a,z);
    // Das Kürzel des Katalogs zu einem Kürzel: es selbst, sein Alias (SO → SS) oder unverändert (Lose wie BTII bleiben).
    function aufloesen(code){const c=kurz(code);if(!c||OHNE.test(c))return '';return nachCode.has(c)?c:(nachAlias.get(c)?.code||c)}
    // Eintrag mit Name; ein Los (BTII, BT2) heißt wie sein Gewerk mit «Los».
    function eintrag(code){
      const c=aufloesen(code);if(!c)return null;
      if(nachCode.has(c))return nachCode.get(c);
      const m=LOS.exec(c),basis=m&&(nachCode.get(m[1])||nachAlias.get(m[1]));
      if(basis)return {...basis,code:c,name:basis.name+' · Los '+m[2],los:m[2],basis:basis.code};
      return null;
    }
    const name=code=>eintrag(code)?.name||'';
    const liste_=()=>[...nachCode.values()];
    return Object.freeze({aufloesen,eintrag,name,liste:liste_});
  }
  // Das Gewerk, das gilt: was in der Spalte GW steht, sonst der Vorschlag der Regel.
  function wirksam(pos,{element='',katalog=null}={}){
    const k=katalog||index(null);
    const gesetzt=kurz(pos?.gewerk);
    if(gesetzt)return {code:k.aufloesen(gesetzt),quelle:'gesetzt',sicher:true,regel:OHNE.test(gesetzt)?'ausdrücklich ohne Gewerk':'in der Spalte GW eingetragen'};
    const v=vorschlag(pos,{element});
    return {code:k.aufloesen(v.code),quelle:v.code?'regel':'',sicher:v.sicher,regel:v.regel};
  }
  // Gewerk einer Vergabeeinheit aus ihrem Titel (Kostenvergleich «Holzbau», «Fenster», «Schreiner: Küche» …).
  const TITEL=Object.freeze([
    [/holzbau|zimmer/,'ZI'],[/fenster|außentür|aussentuer|haustür/,'FE'],[/aufzug|lift/,'AZ'],[/sauna|wellness|whirlpool|pool/,'WE'],
    [/schreiner|tischler|einbaumöbel|küche|kueche/,'BT'],[/kamin|kachelofen/,'KA'],[/innentür|innentuer|türen|tueren/,'IT'],
    [/heizung|lüftung|lueftung|sanitär|sanitaer|hls/,'HLS'],[/elektro|\belt\b|photovoltaik/,'ELT'],[/erdarbeit|aushub/,'ER'],
    [/rohbau|baumeister|beton|maurer|gerüst|baustelleneinrichtung/,'BM'],[/dachabdichtung|flachdach/,'DAB'],[/abdichtung/,'AB'],[/stahlbau/,'SB'],[/dach/,'DA'],
    [/spengler|klempner/,'SP'],[/sonnenschutz|raffstore|rollladen/,'SS'],[/fassade|bekleidung/,'FA'],[/putz|wdvs|stuck/,'PU'],
    [/trockenbau/,'TB'],[/estrich/,'ES'],[/fliese/,'FL'],[/außenanlage|aussenanlage|garten|landschaft|pflaster/,'AA'],
    [/naturstein|steinmetz/,'NS'],[/parkett|bodenbel[aä]g/,'BO'],[/maler/,'MA'],[/schlosser|metallbau|geländer|gelaender/,'SL'],
    [/glas/,'GL'],[/schließ|schliess/,'SA'],[/reinigung/,'RE'],[/hausanschl/,'HA']]);
  function ausTitel(titel){const t=normText(titel);for(const [re,code] of TITEL)if(re.test(t))return code;return ''}
  return Object.freeze({STANDARD,BLOECKE,REGELN,kurz,vorschlag,index,wirksam,ausTitel});
});
