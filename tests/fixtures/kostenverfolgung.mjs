// Ein erfundenes Haus auf der Baustelle: Kostenberechnung (abgegeben und heute), Vergaben mit LV und Angeboten, Aufträge, Nachträge und Rechnungen. Namen, Mengen und
// Preise sind erfunden; die Bezeichnungen der Kostengruppen sind unsere eigenen Worte.
export const P1='11111111-1111-4111-8111-111111111111',KB='cccccccc-cccc-4ccc-8ccc-cccccccccccc',STAND='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const id=(v,n)=>v+v+v+v+v+v+v+v+'-0000-4000-8000-'+String(n).padStart(12,'0');
export const A=n=>id('a',n),V=n=>id('b',n),N=n=>id('e',n),RE=n=>id('f',n);
const KATALOG=[['300','Bauwerk'],['310','Baugrube'],['311','Aushub'],['320','Gründung'],['322','Fundamente und Bodenplatte'],['330','Wände außen'],['331','Tragende Außenwände'],['334','Fenster und Türen außen'],['335','Putz außen'],['340','Wände innen'],['341','Tragende Innenwände'],
  ['350','Decken'],['351','Deckenplatten'],['353','Bodenbeläge'],['360','Dach'],['361','Dachtragwerk'],['363','Dachabdichtung'],['380','Einbauten'],['381','Einbaumöbel'],['390','Baustelle'],['391','Baustelleneinrichtung'],['400','Technik'],['410','Sanitär'],['420','Heizung'],['430','Lüftung'],['440','Elektro'],['500','Außenanlagen'],['530','Wege und Terrassen']].map(([kg,titel])=>({kg,titel}));
const p=(n,kg,gewerk,titel,betrag,mehr={})=>({id:'p:kv'+n,kg,titel,gewerk,modus:'betrag',betrag:String(betrag),kennwert:{art:'eigen',fundstelle:'Hof am See, 2024'},...mehr});
const POSITIONEN=()=>[p(1,'311','BM','Baugrube',46000),p(2,'322','BM','Fundamente und Bodenplatte',66000),p(3,'331','BM','Außenwände, Beton',184000),p(4,'341','BM','Innenwände, Mauerwerk',26000),p(5,'351','BM','Stahlbetondecken',66000),p(6,'391','BM','Baustelle einrichten',24000),
  p(7,'331','ZI','Außenwände, Holzrahmen',98000),p(8,'361','ZI','Dachtragwerk',88000),p(9,'334','FE','Fenster und Haustür',148000),p(10,'363','DAB','Dachabdichtung',47000),p(11,'363','SP','Verblechung der Attika',17000),
  p(12,'410','HLS','Sanitär',92000),p(13,'420','HLS','Heizung',104000),p(14,'430','HLS','Lüftung',40000),p(15,'440','ELT','Elektro',128000),p(16,'353','ES','Heizestrich',21000),p(17,'353','BO','Parkett Eiche',67000),
  p(18,'335','PU','Außenputz',96000),p(19,'381','BT','Einbaumöbel und Küche',118000),p(20,'530','AA','Wege, Terrasse, Bepflanzung',74000)];
const stand=(positionen,mehr={})=>({schema:'tba.office.kostenberechnung.v1',stufe:'berechnung',kostenstand:'2026-Q4',ustProzent:'19',katalog:KATALOG,gruppen:{},elemente:[],positionen,...mehr});
// Budget 1.550.000 €. Seither hat die Bauherrschaft Terrazzo statt Parkett gewählt.
export const budget=()=>stand(POSITIONEN());
export const heute=()=>stand(POSITIONEN().map(x=>x.id==='p:kv17'?{...x,titel:'Terrazzo, hell',betrag:'86600',kennwert:{art:'angebot',fundstelle:'Entscheidungsliste E-07, Variante B (entschieden am 21.12.2026, Familie Beispiel): Terrazzo, hell · Angebot'}}:x));
export const ENTSCHEIDUNGEN=[{id:'e7',nr:7,daten:{thema:'Terrazzo statt Parkett',frage:'Welcher Boden im Erdgeschoss?',status:'entschieden',entschieden_am:'2026-12-21',entscheider:'Familie Beispiel',entscheidung:'B: Terrazzo',empfehlung:'A',optionen:[{id:'A',text:'Parkett Eiche',betrag:'67.000 €',kobe_ref:KB+':p:kv17'},{id:'B',text:'Terrazzo, hell',betrag:'86.600 €',kobe_ref:KB+':p:kv17'}]}}];

// ---------- Leistungsverzeichnisse ----------
const pos=(oz,kurztext,kg,menge,einheit,ep)=>({id:'q'+oz.replace(/\./g,''),oz:oz.split('.').pop(),kurztext,langtext:'',menge:String(menge),einheit,art:einheit==='psch'?'pauschal':'normal',kg,ep:String(ep)});
const lv=(ve,titel,gewerke,bereiche)=>({schema:'tba.office.lv.v1',titel,ve,gewerke,stand:'2027-01-11',waehrung:'EUR',ustProzent:'19',gliederung:{stufen:[2],position:4},vorbemerkungen:'',kostenvorgaben:{},bereiche:bereiche.map(([oz,t,l])=>({id:'t'+ve+oz,oz,titel:t,vorbemerkung:'',positionen:l,bereiche:[]}))});
/* preis 0: das Büro, 1: die Firma */
const ROHBAU=preis=>lv('01','Rohbau',['BM'],[['01','Erdarbeiten',[pos('01.0010','Baugrube ausheben','311',1200,'m³',[33,32][preis]),pos('01.0020','Hinterfüllen und verdichten','311',350,'m³',28)]],
  ['02','Gründung',[pos('02.0010','Streifenfundamente, Beton C 25/30','322',72,'m³',[560,550][preis]),pos('02.0030','Bodenplatte, Stahlbeton, 25 cm','322',160,'m²',[175,170][preis])]],
  ['03','Wände',[pos('03.0010','Außenwände Untergeschoss, Stahlbeton','331',310,'m²',[218,214][preis]),pos('03.0020','Außenwände Erd- und Obergeschoss, Stahlbeton','331',640,'m²',[222,219][preis]),pos('03.0030','Innenwände, Mauerwerk 17,5 cm','341',280,'m²',[98,96][preis])]],
  ['04','Decken und Treppen',[pos('04.0010','Decke über Untergeschoss, 22 cm','351',165,'m²',[162,160][preis]),pos('04.0020','Decke über Erdgeschoss, 22 cm','351',165,'m²',[162,160][preis]),pos('04.0030','Treppenlauf, Stahlbeton','351',3,'St',[2100,2040][preis])]],
  ['05','Baustelle',[pos('05.0010','Baustelle einrichten, vorhalten und räumen','391',1,'psch',[13920,12000][preis])]]]);
const einzeln=(ve,titel,gewerk,zeilen)=>lv(ve,titel,[gewerk],[['01',titel,zeilen.map(([t,kg,b],i)=>pos('01.00'+(i+1)+'0',t,kg,1,'psch',b))]]);
const angebot=(name,st,summe)=>({datei:name.replace(/\W+/g,'-')+'.x84',gaeb:{phase:'X84',datum:'2027-01-25',bieter:{name},lv:st,summe:String(summe),summen:{}},warnungen:[]});
const HLS=(a,b,c)=>einzeln('05','Heizung, Lüftung, Sanitär','HLS',[['Sanitär','410',a],['Heizung','420',b],['Lüftung','430',c]]);
export const VERGABEN=[
  {id:V(1),titel:'Rohbau',ve:'01',updated_at:'2027-02-05T10:00:00Z',state:{schema:'tba.office.vergabe.v1',lv:ROHBAU(0),angebote:[angebot('Baufirma Muster GmbH',ROHBAU(1),419300)],vergabe:{termine:{auftrag:'2027-02-05'},vorschlagDatei:'Baufirma-Muster-GmbH.x84',vorschlagName:'Baufirma Muster GmbH'}}},
  {id:V(5),titel:'Heizung, Lüftung, Sanitär',ve:'05',updated_at:'2027-05-03T10:00:00Z',state:{schema:'tba.office.vergabe.v1',lv:HLS(94000,102000,41000),angebote:[angebot('Bieter A',HLS(97000,108000,43500),248500),angebot('Bieter B',HLS(93400,104400,42000),239800),angebot('Bieter C',HLS(99000,110000,46000),255000)],vergabe:{termine:{auftrag:'2027-06-01'}}}},
  {id:V(6),titel:'Elektro',ve:'06',updated_at:'2027-05-03T10:00:00Z',state:{schema:'tba.office.vergabe.v1',lv:einzeln('06','Elektro','ELT',[['Elektro komplett','440',131500]]),angebote:[],vergabe:{termine:{auftrag:'2027-06-15'}}}}];

// ---------- Aufträge, Nachträge, Rechnungen ----------
const auftrag=(n,nr,titel,gewerke,mehr={})=>({id:A(n),project_id:P1,vergabe_id:null,kostenvergleich_id:null,nr,titel,firma:'',gewerke,positionen_dazu:[],positionen_weg:[],auftrag_cent:null,auftrag_am:null,bedingungen:{},notiz:'',is_archived:false,server_revision:1,...mehr});
export const AUFTRAEGE=[
  auftrag(1,'01','Rohbau',[],{vergabe_id:V(1),firma:'Baufirma Muster GmbH',auftrag_cent:41930000,auftrag_am:'2027-02-05',bedingungen:{einbehalt:5,einbehalt_bis:5,einbehalt_schluss:3,skonto:2,skonto_tage:14}}),
  auftrag(2,'02','Holzbau',['ZI'],{firma:'Zimmerei Beispiel',auftrag_cent:17890000,auftrag_am:'2027-02-12'}),auftrag(3,'03','Fenster und Außentüren',['FE'],{firma:'Fensterbau Muster',auftrag_cent:15620000,auftrag_am:'2027-02-19'}),
  auftrag(4,'04','Dachabdichtung, Spengler',['DAB','SP'],{firma:'Spenglerei Beispiel',auftrag_cent:6170000,auftrag_am:'2027-03-05'}),auftrag(7,'07','Estrich und Bodenbeläge',['ES','BO'])];
const nachtrag=(n,a,nr,titel,grund,betrag,st,mehr={})=>({id:N(n),project_id:P1,auftrag_id:A(a),nr,titel,text:'',grund,angebot_cent:betrag,cent:null,stand:st,eingegangen_am:null,entschieden_am:null,server_revision:1,...mehr});
export const NACHTRAEGE=[nachtrag(1,1,1,'Fels in der Baugrube','baugrund',1240000,'beauftragt',{text:'Abbau und Abfuhr, 62 m³',entschieden_am:'2027-04-14'}),nachtrag(2,1,2,'Stützwand 40 cm höher','planung',680000,'offen',{text:'Angebot vom 28.04.2027',eingegangen_am:'2027-04-28'}),
  nachtrag(3,1,3,'Kran vier Wochen länger','firma',390000,'abgelehnt',{entschieden_am:'2027-04-20'}),nachtrag(4,3,1,'Raffstores','bauherrschaft',430000,'beauftragt',{entschieden_am:'2027-03-10'})];
const rechnung=(n,a,nr,gefordert,ein,st,mehr={})=>({id:RE(n),project_id:P1,auftrag_id:A(a),art:'abschlag',nr,nummer:'2027-'+(90+n),datum:ein,eingegangen_am:ein,gefordert_cent:gefordert,geprueft_cent:null,einbehalt_cent:0,bezahlt_cent:null,bezahlt_am:null,stand:st,lesung:null,pruefung:null,datei_id:null,server_revision:1,...mehr});
export const RECHNUNGEN=[
  rechnung(1,1,1,11800000,'2027-03-01','bezahlt',{geprueft_cent:11800000,einbehalt_cent:702100,bezahlt_am:'2027-03-22',bezahlt_cent:13339900}),rechnung(2,1,2,21200000,'2027-03-29','bezahlt',{geprueft_cent:21200000,einbehalt_cent:559300,bezahlt_am:'2027-04-19',bezahlt_cent:10626700}),
  rechnung(3,1,3,28600000,'2027-04-28','offen'),rechnung(4,3,1,4690000,'2027-04-12','bezahlt',{geprueft_cent:4690000,bezahlt_am:'2027-05-03',bezahlt_cent:5581100})];

// ---------- Die dritte Abschlagsrechnung ----------
/* Der Text des Blatts mit seiner Lage, wie ihn pdf.js liefert */
const BLATT=[['Baufirma Muster GmbH'],['Kiesweg 4, 80000 Musterstadt'],['3. Abschlagsrechnung'],['Rechnung Nr. 2027-118 vom 27.04.2027'],['Leistungszeitraum April 2027'],['Bauvorhaben Haus am Hang'],['Pos.','Leistung','Menge','Einheitspreis','Betrag'],
  ['01.0010','Baugrube ausheben','1.200,000 m³','32,00','38.400,00'],['01.0020','Hinterfüllen und verdichten','350,000 m³','28,00','9.800,00'],['02.0010','Streifenfundamente, Beton','72,000 m³','550,00','39.600,00'],['02.0030','Bodenplatte, Stahlbeton','186,000 m²','170,00','31.620,00'],
  ['03.0010','Außenwände Untergeschoss','310,000 m²','214,00','66.340,00'],['03.0020','Außenwände Erd- und Obergeschoss','160,000 m²','219,00','35.040,00'],['04.0010','Decke über Untergeschoss','165,000 m²','160,00','26.400,00'],['04.0020','Decke über Erdgeschoss','165,000 m²','160,00','26.400,00'],
  ['N1','Fels in der Baugrube, Abbau und Abfuhr','62,000 m³','200,00','12.400,00'],['Leistung bis heute, netto','','','','286.000,00'],['abzüglich 1. und 2. Abschlagsrechnung, netto','','','','-212.000,00'],['Rechnungsbetrag netto','','','','74.000,00'],['zuzüglich 19 % Umsatzsteuer','','','','14.060,00'],['Rechnungsbetrag','','','','88.060,00'],
  ['Zahlbar innerhalb von 14 Tagen mit 2 % Skonto. IBAN DE12 5001 0517 5407 3249 31, Tel. 089 1234567']];
const SPALTEN=[56,120,330,410,490];
export const blattText=()=>BLATT.flatMap((z,i)=>z.map((s,k)=>s?{s,x:SPALTEN[z.length>1?k:0],y:70+i*24,w:s.length*5,h:10}:null).filter(Boolean));
export const BLATT_ZEILEN=BLATT;
/* Was das Modell daraus liest */
export const GELESEN=()=>({firma:'Baufirma Muster GmbH',nummer:'2027-118',datum:'2027-04-27',art:'abschlag',nr:3,bauvorhaben:'Haus am Hang',auftrag:'',zeitraum:'April 2027',kumuliert:true,
  positionen:BLATT.slice(7,16).map((z,i)=>({oz:z[0],text:z[1],menge:z[2].split(' ')[0].replace('.','').replace(',','.'),einheit:z[2].split(' ')[1],ep:z[3].replace(',','.'),betrag:z[4].replace('.','').replace(',','.'),nachtrag:z[0]==='N1',summe:false,zeile:'1-'+(i+8)})),
  leistung:'286000.00',abzuege:[{art:'abschlag',text:'1. und 2. Abschlagsrechnung',nr:null,netto:'212000.00',brutto:null,zeile:'1-18'}],netto:'74000.00',ust_prozent:'19',ust:'14060.00',brutto:'88060.00',zahlbetrag:null,skonto_prozent:'2',skonto_tage:14,aufmass:false,
  zeilen:{firma:'1-1',nummer:'1-4',datum:'1-4',bauvorhaben:'1-6',auftrag:'',zeitraum:'1-5',leistung:'1-17',netto:'1-19',ust:'1-20',brutto:'1-21',zahlbetrag:''}});
