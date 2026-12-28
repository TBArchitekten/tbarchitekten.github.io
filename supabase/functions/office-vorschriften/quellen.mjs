// TBA Office · Welche Vorschriften das Office im Wortlaut hat und woher sie kommen (25.12.2026, Claude).
//   art 'byrecht'  Bürgerservice BAYERN.RECHT: https://www.gesetze-bayern.de/Content/Zip/<quelle> (Zip mit XML, täglich neu gebaut;
//                  die Staatsregierung gibt Texte und Anlagen ausdrücklich zur Weiterverwendung frei)
//   art 'bund'     Bundesrecht als Markdown, jede Nacht aus gesetze-im-internet.de abgezogen (raw.githubusercontent.com);
//                  das Portal selbst antwortet weder Supabase noch den Prüfläufen
//   art 'land'     Brandenburg und Nordrhein-Westfalen aus demselben Abzug, jede Nacht aus BRAVORS und RECHT.NRW
//   art 'revosax'  Sachsen: die Seite des Portals selbst, https://www.revosax.sachsen.de/vorschrift/<quelle>
//   art 'datei'    einmal aus dem Gesetzblatt gelesen (scripts/vorschriften), liegt neben dieser Datei
//   art 'ablage'   aus dem amtlichen PDF gelesen (scripts/vorschriften/aus_pdf.py, aus_eu.py, aus_synopse_be.py) oder aus Gesetzblättern zusammengesetzt (laender.py): vorschriften-texte/<id>.json auf der Seite selbst. Einmal in der
//                  Woche wird nachgesehen, ob auf der amtlichen Seite noch dieselbe Ausgabe steht: wache ist ein Stück Text, das dort stehen muss.
//                  seite: wo nachgesehen wird, wenn es nicht url ist, der Link für die Leute.
//                  einheit: In der Datenbank steht bei Richtlinien «§»; dass sie «Nr. 5.2.1» zählen, weiß vorschriften-verweis.js.
// Die übrigen Länder schließen das automatische Lesen ihres Portals aus: vorschriften-laender.js nennt ihre Gesetze und verlinkt sie.
// Gesetze, Verordnungen, amtliche Erlasse und Bekanntmachungen sind gemeinfrei (§ 5 Abs. 1 UrhG); Muster der Bauministerkonferenz sind amtliche Werke (Abs. 2:
// Quelle nennen, nichts ändern). VOB/A und VOB/B stehen im vollen Wortlaut im Bundesanzeiger. Normen (DIN) und VOB/C sind nicht frei: Sie stehen nie hier.
// muster: die amtliche Seite eines Artikels, {nr} ist seine Nummer. teil: nur diese Artikel, wenn das Büro vom Gesetz sonst nichts braucht.
// fna: seine Nummer im Fundstellennachweis des Bundes; an ihr erkennt gesetzblatt.mjs, dass eine Nummer des Bundesgesetzblatts es ändert (geprüft am 25.12.2026
//   an der jeweils letzten Änderung). Ohne sie zählt der Name im Titel.
// gruppe: wo es in der Liste steht (FACH in vorschriften-kern.js). Ein neues Gesetz braucht eine Zeile hier und eine in vorschriften-verweis.js.
const by=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'by-'+id,land:'BY',kuerzel,titel,einheit:x.einheit||'§',gruppe,art:'byrecht',quelle,url:'https://www.gesetze-bayern.de/Content/Document/'+quelle,muster:'https://www.gesetze-bayern.de/Content/Document/'+quelle+'-{nr}',...x});
// Die Nummer, unter der gesetze-im-internet.de ein Gesetz führt: So heißt sein amtliches XML.
const DOK=Object.freeze({arbst_ttv_2004:'BJNR217910004',bbaug:'BJNR003410960',baunvo:'BJNR004290962',baustellv:'BJNR128300998',bbodschg:'BJNR050210998',bgb:'BJNR001950896',bimschg:'BJNR007210974',bimschv_1_2010:'BJNR003800010',bnatschg_2009:'BJNR254210009',erbbauv:'BJNR000720919',fstrg:'BJNR009030953',geig:'BJNR035400021',geg:'BJNR172810020',gwb:'BJNR252110998',hoai_2013:'BJNR227600013',planzv_90:'BJNR000580991',rog_2008:'BJNR298610008',uvpg:'BJNR102050990',vgv_2016:'BJNR062410016',vwgo:'BJNR000170960',woeigg:'BJNR001750951',whg_2009:'BJNR258510009',woflv:'BJNR234610003'});
// Jedes Bundesgesetz liegt zweimal offen: das amtliche XML, wie es ein Archiv von gesetze-im-internet.de übernimmt, und dasselbe Gesetz als Markdown in einer zweiten Sammlung.
export const bundAdressen=v=>({xml:'https://raw.githubusercontent.com/QuantLaw/gesetze-im-internet/data/data/items/'+v.quelle+'/'+v.dok+'.xml',md:'https://raw.githubusercontent.com/Gesetze-fuer-KI/bundesrecht/main/'+v.quelle.slice(0,2)+'/'+v.quelle+'.md'});
// Diese Anlagen gibt die zweite Sammlung nicht vollständig wieder (Kennzeichen ihrer Wörter, lesen.mjs, ausBeiden). Neu: node scripts/vorschriften/bund-abzug.mjs
const ABZUG=Object.freeze({planzv_90:{anlage:'188qlc3e5lmbg'},rog_2008:{'anlage-2':'u02x38cfiglc'},geg:{'anlage-2':'1gwn701q9dl4u'},bnatschg_2009:{'anlage-2':'3cig78ogy5gqi'},whg_2009:{'anlage-2':'24e799sw0j6wn'},
  bimschg:{'anlage-2':'1glcznnz91gmk'},bimschv_1_2010:{'anlage-1':'1o8o6gad8gofg','anlage-3':'vvfwskyrkxqx','anlage-4':'1xdm9msn12gti'},arbst_ttv_2004:{anhang:'29n9t4tmdhz1b'},baustellv:{'anhang-i':'tpzubdkxyg6p'},hoai_2013:{'anlage-10':'30hcz8xjtm5md','anlage-11':'2pllwxtfoht8j','anlage-14':'2q62diymwpy00','anlage-15':'2czq54lld2nlv'}});
const bund=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'bund-'+id,land:'BUND',kuerzel,titel,einheit:'§',gruppe,art:'bund',lesung:1,quelle,dok:DOK[quelle],abzug:ABZUG[quelle]||{},url:'https://www.gesetze-im-internet.de/'+quelle+'/',muster:'https://www.gesetze-im-internet.de/'+quelle+'/__{nr}.html',...x});
// quelle: der Pfad im Abzug. Die Nummer am Ende führt in Nordrhein-Westfalen immer zur geltenden Fassung.
const nw=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'nw-'+id,land:'NW',kuerzel,titel,einheit:'§',gruppe,art:'land',quelle,url:'https://recht.nrw.de/taxonomy/term/'+quelle.replace(/^.*-|\.md$/g,''),muster:'',...x});
const bb=(id,quelle,seite,kuerzel,titel,gruppe,x={})=>({id:'bb-'+id,land:'BB',kuerzel,titel,einheit:'§',gruppe,art:'land',quelle:quelle+'.md',url:'https://bravors.brandenburg.de/'+seite,muster:'',...x});
// Die Fußnotenzeichen der Anlage fehlen im Abzug, die Fußnoten nicht. So stehen sie auf der Seite des Landes.
const NOTEN_SGPRUEF=[['Installation der Übertragungswege (SW)','¹⁾'],['und der Signalwege (SW)','¹⁾'],['der Fehlersimulation (S) + (SW)','¹⁾','¹⁾'],['Selektivitätsbedingungen (S) + (SW)','¹⁾','¹⁾'],['der Oberschwingungsbelastung (S) + (SW)','¹⁾'],['Funktionserhalt der Kabel- und Leitungsanlagen (SW)','¹⁾'],
  ['Spannungsfall unter Brandeinwirkung (SW)','¹⁾'],['Zuordnung der Leiter (S)+(SW)','¹⁾'],['Selektivitätsbedingungen (SW)','¹⁾'],['auf Allstromtauglichkeit (S) + (SW)','¹⁾','¹⁾'],['Aufteilung auf die Stromkreise (SW)','²⁾'],['Beschriftung der Sicherheitsleuchten (SW)','²⁾'],
  ['zu Meldergruppen und Melderbereichen (SW)','³⁾'],['Funktion der Melder (S) + (SW)','³⁾','³⁾'],['Alarm- und Signalgeber (S) + (SW)','⁴⁾','⁴⁾']].map(([a,sw,s])=>[a,(s?a.replace('(S)','(S)'+s):a)+sw]);
const sn=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'sn-'+id,land:'SN',kuerzel,titel,einheit:'§',gruppe,art:'revosax',quelle:String(quelle),url:'https://www.revosax.sachsen.de/vorschrift/'+quelle,muster:'https://www.revosax.sachsen.de/vorschrift/'+quelle+'#p{nr}',...x});
// bis: die Nummer des Gesetzblatts, bis zu der sein Text reicht, wenn sie von der des Landes abweicht (landesblatt.mjs, ANFANG).
const ablage=(id,kuerzel,titel,gruppe,x={})=>({id,land:id.split('-')[0].toUpperCase(),kuerzel,titel,einheit:'§',gruppe,art:'ablage',quelle:id+'.json',muster:'',...x});
// Die Vorschriften und Richtlinien der Bauministerkonferenz stehen alle auf einer Seite; der Dateiname dort nennt die Ausgabe.
export const ARGEBAU='https://www.is-argebau.de/verzeichnis.aspx?id=991&o=759O986O991';
// Aus Gesetzblättern zusammengesetzt (scripts/vorschriften/laender.py): Das Portal dieser Länder schließt Maschinen aus. url ist der Weg für die Leute.
const BW_P='https://www.landesrecht-bw.de/perma?j=',HH_B='https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/bauen/wege-zur-baugenehmigung/start-bauordnungsrecht-1120124';
// So verlinkt das Innenministerium Schleswig-Holstein seine Verordnungen (Seite «Bauordnungsrecht»).
const sh=(id,kuerzel,titel,gruppe,suche)=>ablage('sh-'+id,kuerzel,titel,gruppe,{url:'https://www.gesetze-rechtsprechung.sh.juris.de/jportal/?quelle=jlink&query='+encodeURIComponent(suche)+'+SH&psml=bsshoprod.psml&max=true&aiz=true'});
const sl=(id,kuerzel,titel,gruppe,wache)=>ablage('sl-'+id,kuerzel,titel,gruppe,{url:'https://recht.saarland.de/',seite:'https://www.ing-saarland.de/de/service/gesetze.php',wache});
// Baden-Württemberg stellt seine Technischen Baubestimmungen und die eigenen Richtlinien dazu als PDF auf eine Seite; der Dateiname nennt die Ausgabe.
const BW_TB='https://mlw.baden-wuerttemberg.de/de/bauen-wohnen/bautechnik-und-bauoekologie/technische-baubestimmungen',BW_D='https://mlw.baden-wuerttemberg.de/fileadmin/redaktion/m-mlw/intern/Dateien/03_Bauen-Wohnen/Baurecht/3_Verwaltungsvorschriften/VWV_TB/VwV_TB_2025_12/';
const bwtb=(id,datei,kuerzel,titel)=>ablage('bw-'+id,kuerzel,titel,'technik',{url:BW_D+datei,seite:BW_TB,wache:datei});
const NI_TB='https://www.mw.niedersachsen.de/download/',NI_TBS='https://www.mw.niedersachsen.de/startseite/bauen_wohnen/bauordnungsrecht_bautechnik_und_gebaudeenergierecht/bautechnik/technische_baubestimmungen/technische-baubestimmungen-217328.html';
const HE_P='https://wirtschaft.hessen.de/',HE_TB=HE_P+'sites/wirtschaft.hessen.de/files/2025-12/hessische_verwaltungsvorschrift_technische_baubestimmungen_h-vv_tb-stand_20-november_2025.pdf.pdf',hvvtb=(id,kuerzel,titel,gruppe,x={})=>ablage('he-'+id,kuerzel,titel,gruppe,{url:HE_TB,seite:HE_P+'wohnen-und-bauen/baurecht-und-bautechnik',wache:'h-vv_tb-stand_20-november_2025.pdf',...x});
const RP_TB='https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Technische_Baubestimmungen/',RP_BEK='Bekanntmachung_von_Technischen_Baubestimmungen_VV-TB/';
const rpTb=(id,kuerzel,titel,datei)=>ablage('rp-'+id,kuerzel,titel,'technik',{url:RP_TB+datei,seite:'https://mkbwk.rlp.de/themen/baurecht-und-bautechnik/technische-baubestimmungen',wache:datei.split('/').pop()});
const arge=(id,wache,kuerzel,titel,gruppe,x={})=>ablage('bund-'+id,kuerzel,titel,gruppe,{url:ARGEBAU,wache,...x});

export const VORSCHRIFTEN=Object.freeze([
  bund('baugb','bbaug','BauGB','Baugesetzbuch','planung',{fna:'213-1'}),
  bund('baunvo','baunvo','BauNVO','Baunutzungsverordnung','planung',{fna:'213-1-2',lesung:2}),
  bund('planzv','planzv_90','PlanZV','Planzeichenverordnung','planung',{fna:'213-1-6',lesung:2}),
  bund('rog','rog_2008','ROG','Raumordnungsgesetz','planung',{fna:'2301-2'}),
  bund('vwgo','vwgo','VwGO','Verwaltungsgerichtsordnung (Widerspruch, Klage und Fristen: §§ 42, 57, 58, 60, 68 bis 80b)','bauordnung',{teil:'42,57,58,60,68-80b',fna:'340-1'}),
  by('baybo','BayBO','BayBO','Bayerische Bauordnung','bauordnung',{lesung:1,einheit:'Art.'}),
  by('bauvorlv','BayBauVorlV2008','BauVorlV','Bauvorlagenverordnung','bauordnung'),
  by('vwvfg','BayVwVfG','BayVwVfG','Bayerisches Verwaltungsverfahrensgesetz (Fristen, Bekanntgabe und Genehmigungsfiktion: Art. 31, 41, 42a)','bauordnung',{einheit:'Art.',teil:'31,41,42a'}),
  by('agvwgo','BayAGVwGO','AGVwGO','Gesetz zur Ausführung der Verwaltungsgerichtsordnung (Widerspruchsverfahren: Art. 12)','bauordnung',{einheit:'Art.',teil:'12'}),
  by('pruefvbau','BayPruefVBau','PrüfVBau','Verordnung über die Prüfingenieure, Prüfämter und Prüfsachverständigen im Bauwesen','bauordnung'),
  by('sprfv','BaySPruefV','SPrüfV','Sicherheitsanlagen-Prüfverordnung','bauordnung'),
  by('gastellv','BayGaV','GaStellV','Garagen- und Stellplatzverordnung','bauordnung'),
  by('feuv','BayFeuV2008','FeuV','Feuerungsverordnung','bauordnung'),
  by('eltbauv','BayEltBauV','EltBauV','Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','bauordnung'),
  by('bgg','BayBGG','BayBGG','Bayerisches Behindertengleichstellungsgesetz','bauordnung',{einheit:'Art.'}),
  by('vstaettv','BayVStaettV','VStättV','Versammlungsstättenverordnung','sonderbau'),
  by('bstaettv','BayBStaettV','BStättV','Beherbergungsstättenverordnung','sonderbau'),
  by('vkv','BayVkV','VkV','Verkaufsstättenverordnung','sonderbau'),
  by('schulbauv','BaySchulBauV','SchulbauV','Schulbauverordnung','sonderbau'),
  by('pflewoqg','BayPfleWoqG','PfleWoqG','Pflege- und Wohnqualitätsgesetz','pflege',{einheit:'Art.'}),
  by('avpflewoqg','BayAVPfleWoqG','AVPfleWoqG','Ausführungsverordnung zum Pflege- und Wohnqualitätsgesetz (bauliche Mindestanforderungen: Teil 1)','pflege',{lesung:1}),
  by('agbgb','BayAGBGB','AGBGB','Gesetz zur Ausführung des Bürgerlichen Gesetzbuchs (Nachbarrecht: Art. 43 bis 54)','nachbar',{einheit:'Art.'}),
  by('dschg','BayDSchG','BayDSchG','Bayerisches Denkmalschutzgesetz','denkmal',{einheit:'Art.'}),
  by('natschg','BayNatSchG','BayNatSchG','Bayerisches Naturschutzgesetz','umwelt',{einheit:'Art.'}),
  by('wg','BayWG','BayWG','Bayerisches Wassergesetz','umwelt',{einheit:'Art.'}),
  by('strwg','BayStrWG','BayStrWG','Bayerisches Straßen- und Wegegesetz','umwelt',{einheit:'Art.'}),
  by('waldg','BayWaldG','BayWaldG','Bayerisches Waldgesetz','umwelt',{einheit:'Art.'}),
  by('imschg','BayImSchG','BayImSchG','Bayerisches Immissionsschutzgesetz','umwelt',{einheit:'Art.'}),
  by('zwewg','BayZwEWG2008','ZwEWG','Zweckentfremdungsgesetz','wohnen',{einheit:'Art.'}),
  ablage('by-hhr','HHR','Hochhausrichtlinie (Richtlinie über die bauaufsichtliche Behandlung von Hochhäusern)','technik',{url:'https://www.gesetze-bayern.de/Content/Document/BayVwV306092'}),
  ablage('by-baytb','BayTB','Bayerische Technische Baubestimmungen','technik',{url:'https://www.gesetze-bayern.de/Content/Document/BayVV_2132_3_B_15282',wache:'BayMBl. Nr. 480'}),
  {id:'bw-lbo',land:'BW',kuerzel:'LBO',titel:'Landesbauordnung für Baden-Württemberg',einheit:'§',gruppe:'bauordnung',art:'datei',quelle:'bw-lbo.json',lesung:1,url:'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2026/GBl2026044.pdf',muster:'',
    giltAb:'2026-03-16',stand:'Neufassung vom 16. März 2026 (GBl. 2026 Nr. 44 vom 15. April 2026)'},
  ablage('bw-lbovvo','LBOVVO','Verfahrensverordnung zur Landesbauordnung','bauordnung',{url:BW_P+'BauRVfV_BW'}),
  ablage('bw-gavo','GaVO','Garagenverordnung','bauordnung',{url:BW_P+'GaV_BW'}),
  ablage('bw-vstaettvo','VStättVO','Versammlungsstättenverordnung','sonderbau',{url:BW_P+'VSt%C3%A4ttV_BW'}),
  ablage('bw-vkvo','VkVO','Verkaufsstättenverordnung','sonderbau',{url:BW_P+'VerkStV_BW'}),
  bwtb('vwvtb','_A2.1__VwV_TB_2025-2_vom_10._Dezember_2025.pdf','VwV TB','Verwaltungsvorschrift Technische Baubestimmungen'),
  bwtb('feuerwehr','_A2.7__VwV_Feuerwehrfl%C3%A4chen_vom_7._November_2025.pdf','VwV Feuerwehrflächen','Verwaltungsvorschrift über Flächen für Rettungsgeräte der Feuerwehr auf Grundstücken und Zufahrten'),
  bwtb('holzbaurl','_A2.2__HolzBauRL_2025-11.pdf','HolzBauRL','Holzbau-Richtlinie Baden-Württemberg (Bauteile und Außenwandbekleidungen in Holzbauweise)'),
  bwtb('lar','_A2.3__LAR_2025-11.pdf','LAR','Leitungsanlagen-Richtlinie Baden-Württemberg'),
  bwtb('luear','_A2.4__L%C3%BCAR_2025-11.pdf','LüAR','Lüftungsanlagen-Richtlinie Baden-Württemberg'),
  bwtb('indbaurl','_A2.5__IndBauRL_2025-11.pdf','IndBauRL','Industriebau-Richtlinie Baden-Württemberg'),
  bwtb('sysboer','_A2.6__SysB%C3%B6R_2025-11.pdf','SysBöR','Systemböden-Richtlinie Baden-Württemberg'),
  ablage('bw-tpqg','TPQG','Teilhabe- und Pflegequalitätsgesetz','pflege',{url:'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2026/GBl2026011.pdf'}),
  ablage('bw-nrg','NRG','Nachbarrechtsgesetz','nachbar',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-dschg','DSchG','Denkmalschutzgesetz','denkmal',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-feuvo','FeuVO','Feuerungsverordnung','bauordnung',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-klimag','KlimaG BW','Klimagesetz Baden-Württemberg (Klimaschutz- und Klimawandelanpassungsgesetz)','energie',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-pvpfvo','PVPf-VO','Photovoltaik-Pflicht-Verordnung','energie',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-lkreiwig','LKreiWiG','Landes-Kreislaufwirtschaftsgesetz','umwelt',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-wg','WG','Wassergesetz für Baden-Württemberg','umwelt',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-natschg','NatSchG','Naturschutzgesetz','umwelt',{url:'https://www.landesrecht-bw.de/'}),
  ablage('bw-zwewg','ZwEWG','Zweckentfremdungsverbotsgesetz','wohnen',{url:'https://www.landesrecht-bw.de/'}),
  nw('bauo','32/nw-32203.md','BauO NRW','Landesbauordnung 2018','bauordnung',{lesung:1}),
  nw('baupruefvo','27/nw-27719.md','BauPrüfVO','Verordnung über bautechnische Prüfungen (Bauvorlagen)','bauordnung',{lesung:1,berichtigt:[['Bauantragim vereinfachten','Bauantrag im vereinfachten']]}),
  nw('pruefvo','29/nw-29993.md','PrüfVO NRW','Prüfverordnung (technische Anlagen, wiederkehrende Prüfungen)','bauordnung'),
  nw('stellplatzvo','01/nw-01072022-verordnung-ueber-notwendige-stellplaetze-fuer-kraftfahrzeuge-und.md','StellplatzVO NRW','Stellplatzverordnung','bauordnung',{url:'https://recht.nrw.de/lrgv/rechtsverordnung/01072022-verordnung-ueber-notwendige-stellplaetze-fuer-kraftfahrzeuge-und'}),
  nw('feuvo','32/nw-32303.md','FeuVO NRW','Feuerungsverordnung','bauordnung',{lesung:1}),
  nw('sbauvo','31/nw-31721.md','SBauVO','Sonderbauverordnung (Versammlung, Beherbergung, Verkauf, Hochhäuser, Garagen, elektrische Betriebsräume)','sonderbau',{lesung:1,berichtigt:[['10 000Besucherplätzen','10 000 Besucherplätzen'],['brennbaremMaterial','brennbarem Material'],['Veranstalterund Beauftragten','Veranstalter und Beauftragten'],['ortsfesteStromerzeugungsaggregate','ortsfeste Stromerzeugungsaggregate']]}),
  nw('sanvo','34/nw-34102.md','SAN-VO NRW','Solaranlagen-Verordnung','energie'),
  nw('wtg','31/nw-31146.md','WTG','Wohn- und Teilhabegesetz','pflege',{lesung:1,berichtigt:[['undfreiheitsentziehende','und freiheitsentziehende'],['vonfreiheitsentziehenden','von freiheitsentziehenden'],['zugrunde zulegen','zugrunde zu legen']]}),
  nw('wtgdvo','31/nw-31159.md','WTG DVO','Verordnung zur Durchführung des Wohn- und Teilhabegesetzes (bauliche Anforderungen)','pflege'),
  nw('nachbg','26/nw-26658.md','NachbG NRW','Nachbarrechtsgesetz','nachbar',{lesung:1}),
  nw('dschg','33/nw-33502.md','DSchG NRW','Denkmalschutzgesetz','denkmal'),
  // Die Seite zählt die Fassungen des Runderlasses: Kommt eine vierte dazu, steht «3 Fassungen» dort nicht mehr.
  ablage('nw-vvtb','VV TB NRW','Verwaltungsvorschrift Technische Baubestimmungen NRW','technik',{url:'https://recht.nrw.de/taxonomy/term/33148',seite:'https://recht.nrw.de/lrmb/verwaltungsvorschrift/01072021-verwaltungsvorschrift-technische-baubestimmungen-nrw-vv-tb-nrw/',wache:'3 Fassungen'}),
  bb('bbgbo','24/bb-240062','gesetze/bbgbo_2016','BbgBO','Brandenburgische Bauordnung','bauordnung',{lesung:1,berichtigt:[['\n\nIm Rahmen eines hauptsächlich auf das Bauingenieurwesen ausgerichteten Studiengangs','\n\nInhaltliche Anforderungen an das Studium des Bauingenieurwesens\n\nIm Rahmen eines hauptsächlich auf das Bauingenieurwesen ausgerichteten Studiengangs'],['Gebäudeabschluss-wänden','Gebäudeabschlusswänden'],['Verbandsgemein-den','Verbandsgemeinden']]}),
  bb('bauvorlv','24/bb-241474','verordnungen/bbgbauvorlv','BbgBauVorlV','Brandenburgische Bauvorlagenverordnung','bauordnung',{lesung:1}),
  bb('sgpruefv','21/bb-212241','verordnungen/bbgsgpruefv','BbgSGPrüfV','Verordnung über die wiederkehrende Prüfung sicherheitstechnischer Gebäudeausrüstungen','bauordnung',{lesung:1,berichtigt:NOTEN_SGPRUEF}),
  bb('gstv','26/bb-261812','verordnungen/bbggstv','BbgGStV','Brandenburgische Garagen- und Stellplatzverordnung','bauordnung',{lesung:1,berichtigt:[['Bau-ordnung','Bauordnung'],['Gasversorgungs-leitungen','Gasversorgungsleitungen']]}),
  bb('feuv','21/bb-212515','verordnungen/bbgfeuv','BbgFeuV','Brandenburgische Feuerungsverordnung','bauordnung',{lesung:1}),
  bb('eltbauv','21/bb-212962','verordnungen/bbgeltbauv','BbgEltBauV','Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','bauordnung'),
  bb('vstaettv','24/bb-243733','verordnungen/bbgvstaettv','BbgVStättV','Brandenburgische Versammlungsstättenverordnung','sonderbau'),
  bb('vbauv','24/bb-243357','verordnungen/bbgvbauv','BbgVBauV','Brandenburgische Verkaufsstättenverordnung','sonderbau',{lesung:1}),
  bb('bebauv','24/bb-243234','verordnungen/bbgbebauv','BbgBeBauV','Brandenburgische Beherbergungsstättenverordnung','sonderbau'),
  bb('kpbauv','21/bb-212240','de/verordnungen-212240','BbgKPBauV','Brandenburgische Krankenhaus- und Pflegeheim-Bauverordnung','sonderbau'),
  bb('pbwog','21/bb-212541','gesetze/bbgpbwog','BbgPBWoG','Brandenburgisches Pflege- und Betreuungswohngesetz','pflege',{lesung:1,berichtigt:[['zustän-digen','zuständigen']]}),
  bb('nrg','21/bb-212898','de/gesetze-212898','BbgNRG','Brandenburgisches Nachbarrechtsgesetz','nachbar'),
  ablage('bb-vvtb','VV TB BB','Verwaltungsvorschrift Technische Baubestimmungen Brandenburg','technik',{url:'https://bravors.brandenburg.de/fm/76/Amtsblatt%2051_25.pdf'}),
  bb('dschg','21/bb-211719','gesetze/bbgdschg','BbgDSchG','Brandenburgisches Denkmalschutzgesetz','denkmal',{lesung:1,berichtigt:[['Denkmalschutzbehö;rde','Denkmalschutzbehörde']]}),
  sn('saechsbo',1779,'SächsBO','Sächsische Bauordnung','bauordnung'),
  sn('dvosaechsbo',2089,'DVOSächsBO','Durchführungsverordnung zur Sächsischen Bauordnung (Bauvorlagen, Prüfingenieure)','bauordnung',{lesung:1}),
  sn('techpruefvo',4130,'SächsTechPrüfVO','Sächsische Technische Prüfverordnung','bauordnung'),
  sn('garstellplvo',12067,'SächsGarStellplVO','Sächsische Garagen- und Stellplatzverordnung','bauordnung'),
  sn('feuvo',9613,'SächsFeuVO','Sächsische Feuerungsverordnung','bauordnung'),
  sn('vstaettvo',2111,'SächsVStättVO','Sächsische Versammlungsstättenverordnung','sonderbau'),
  sn('wtg',20766,'SächsWTG','Sächsisches Wohnteilhabegesetz','pflege',{lesung:1}),
  sn('wtvo',21127,'SächsWTVO','Verordnung zur Durchführung des Sächsischen Wohnteilhabegesetzes','pflege',{lesung:1}),
  sn('nrg',20110,'SächsNRG','Sächsisches Nachbarrechtsgesetz','nachbar'),
  sn('dschg',5198,'SächsDSchG','Sächsisches Denkmalschutzgesetz','denkmal',{lesung:1}),
  // nummern: Eine Verwaltungsvorschrift zählt Abschnitte (I., II.) statt Paragrafen.
  sn('vwvtb',20949,'VwV TB SN','Verwaltungsvorschrift über Technische Baubestimmungen','technik',{nummern:true,muster:''}),
  ablage('mv-lbauo','LBauO M-V','Landesbauordnung Mecklenburg-Vorpommern','bauordnung',{url:'https://land-mv.de/aktuelles/publikationen-downloads/publikation/landesbauordnung-mecklenburg-vorpommern-lbauo-m-v',wache:'LBauO_2026.pdf',bis:'2026/20'}),
  ablage('mv-garvo','GarVO M-V','Garagenverordnung','bauordnung',{url:'https://land-mv.de/aktuelles/publikationen-downloads/publikation/garagenverordnung',wache:'BO_GaragenVO.pdf'}),
  ablage('mv-wotg','WoTG M-V','Wohnformen- und Teilhabegesetz Mecklenburg-Vorpommern','pflege',{url:'https://www.landesrecht-mv.de/'}),
  ablage('mv-dschg','DSchG M-V','Denkmalschutzgesetz','denkmal',{url:'https://www.landesrecht-mv.de/',bis:'2026/20'}),
  // Hessen: die Broschüre des Ministeriums. Berlin: die Gegenüberstellung der Obersten Bauaufsicht mit dem ganzen Gesetz (aus_synopse_be.py); amtlich ist das Portal.
  ablage('he-hbo','HBO','Hessische Bauordnung','bauordnung',{url:'https://www.rv.hessenrecht.hessen.de/perma?j=BauO_HE',seite:'https://wirtschaft.hessen.de/wohnen-und-bauen/baurecht-und-bautechnik',wache:'hbo_broschuere_stand_oktober_2025-baupaket_i.pdf'}),
  ablage('he-dschg','HDSchG','Hessisches Denkmalschutzgesetz','denkmal',{url:'https://www.rv.hessenrecht.hessen.de/'}),
  ablage('he-gav','GaV','Garagenverordnung','bauordnung',{url:'https://www.rv.hessenrecht.hessen.de/perma?j=GaV_HE_Inhaltsverzeichnis'}),
  ablage('he-bverl','BVErl','Bauvorlagenerlass','bauordnung',{url:HE_P+'Bauvorlagen-Bauvorlagenerlass-und-Vordrucke',wache:'Bauvorlagenerlass vom 4. August 2026'}),
  // Die Richtlinien stehen als Anhänge in der H-VV TB: Gibt das Ministerium eine neue Ausgabe heraus, meldet das Office alle fünf.
  hvvtb('vvtb','H-VV TB','Hessische Verwaltungsvorschrift Technische Baubestimmungen','technik'),
  hvvtb('hvstaettr','H-VStättR','Hessische Versammlungsstättenrichtlinie','sonderbau'),
  hvvtb('hvkr','H-VkR','Hessische Verkaufsstättenrichtlinie','sonderbau'),
  hvvtb('hber','H-BeR','Hessische Beherbergungsstättenrichtlinie','sonderbau'),
  hvvtb('hhhr','H-HHR','Hessische Hochhausrichtlinie','technik'),
  hvvtb('mschulbaur','MSchulbauR HE','Schulbau-Richtlinie, in Hessen eingeführt','technik'),
  ablage('he-nachbrg','NachbRG','Hessisches Nachbarrechtsgesetz','nachbar',{url:'https://www.rv.hessenrecht.hessen.de/'}),
  ablage('he-hgbp','HGBP','Hessisches Gesetz über Betreuungs- und Pflegeleistungen','pflege',{url:'https://www.rv.hessenrecht.hessen.de/'}),
  ablage('be-bauobln','BauO Bln','Bauordnung für Berlin','bauordnung',{url:'https://gesetze.berlin.de/perma?j=BauO_BE',seite:'https://www.berlin.de/sen/stadt/service/rechtsvorschriften/bereich-bauen/bauaufsicht/gesetze/',wache:'vom 9. Juli 2026 (GVBl. S. 692)'}),
  ablage('be-bauvorlv','BauVorlV Bln','Bauvorlagenverordnung','bauordnung',{url:'https://gesetze.berlin.de/perma?a=BauVorlV_BE'}),
  ablage('be-betrvo','BetrVO','Betriebs-Verordnung','sonderbau',{url:'https://gesetze.berlin.de/jportal/?quelle=jlink&query=BauAnlBetrV+BE&psml=bsbeprod.psml&max=true&aiz=true'}),
  ablage('be-wtg','WTG Bln','Wohnteilhabegesetz','pflege',{url:'https://gesetze.berlin.de/'}),
  ablage('be-dschg','DSchG Bln','Denkmalschutzgesetz Berlin','denkmal',{url:'https://gesetze.berlin.de/bsbe/document/jlr-DSchGBE1995rahmen'}),
  ablage('be-nachbg','NachbG Bln','Berliner Nachbarrechtsgesetz','nachbar',{url:'https://gesetze.berlin.de/'}),
  ablage('be-vvtb','VV TB Bln','Verwaltungsvorschrift Technische Baubestimmungen','technik',{url:'https://www.berlin.de/sen/stadt/_assets/service/rechtsvorschriften/bereich-bauen/vvtbblnlesefassung.pdf',seite:'https://www.berlin.de/sen/stadt/service/rechtsvorschriften/bereich-bauen/bauaufsicht/verwaltungsvorschriften/',wache:'am 04.06.2026 redaktionell geändert'}),
  ablage('hh-hbauo','HBauO','Hamburgische Bauordnung','bauordnung',{url:'https://www.hamburg.de/resource/blob/1120174/a1f3778eb712e7a95605fbc6872df915/hamburgische-bauordnung-hbauo-2025-nichtamtliche-lesefassung-data.pdf'}),
  ablage('hh-bauvorlvo','BauVorlVO','Bauvorlagenverordnung','bauordnung',{url:HH_B}),
  ablage('hh-garvo','GarVO','Garagenverordnung','bauordnung',{url:'https://www.hamburg.de/resource/blob/1120164/1e03ac94b293b75a4224f6b81cec2291/garagenverordnung-garvo-nichtamtliche-lesefassung-data.pdf'}),
  ablage('hh-vstaettvo','VStättVO','Versammlungsstättenverordnung','sonderbau',{url:HH_B}),
  ablage('hh-bevo','BeVO','Beherbergungsstättenverordnung','sonderbau',{url:'https://www.hamburg.de/resource/blob/1120160/3900cb9682af0c19831a2a364a636c2d/beherbergungsstaettenverordnung-bevo-nicht-amtliche-lesefassung-data.pdf'}),
  ablage('hh-vkvo','VkVO','Verkaufsstättenverordnung','sonderbau',{url:HH_B}),
  ablage('hh-wbg','HmbWBG','Hamburgisches Wohn- und Betreuungsqualitätsgesetz','pflege',{url:'https://www.landesrecht-hamburg.de/'}),
  ablage('hh-dschg','DSchG','Denkmalschutzgesetz','denkmal',{url:'https://www.landesrecht-hamburg.de/'}),
  ablage('hh-vvtb','VV TB HH','Verwaltungsvorschrift Technische Baubestimmungen','technik',{url:HH_B.replace('start-bauordnungsrecht-1120124','techn-baubest-190662'),seite:HH_B,wache:'190622/b2f5cbc2ad3ae413d8119d099f516c45'}),
  ablage('ni-nbauo','NBauO','Niedersächsische Bauordnung','bauordnung',{url:'https://voris.wolterskluwer-online.de/browse/document/cite/102e3c10-c202-3644-a645-fbdef33f301f'}),
  ablage('ni-dvonbauo','DVO-NBauO','Allgemeine Durchführungsverordnung zur Niedersächsischen Bauordnung','bauordnung',{url:'https://voris.wolterskluwer-online.de/'}),
  ablage('ni-nbauvorlvo','NBauVorlVO','Niedersächsische Bauvorlagenverordnung','bauordnung',{url:'https://voris.wolterskluwer-online.de/browse/document/cite/38f1a963-6f5a-3345-b4f4-5b98a611eb6f'}),
  ablage('ni-nvstaettvo','NVStättVO','Niedersächsische Versammlungsstättenverordnung','sonderbau',{url:'https://voris.wolterskluwer-online.de/browse/document/cite/fe25afa6-4c80-37a8-a077-d03f7d63003a'}),
  ablage('ni-nbestaettvo','NBeStättVO','Niedersächsische Beherbergungsstättenverordnung','sonderbau',{url:'https://voris.wolterskluwer-online.de/'}),
  ablage('ni-nuwg','NuWG','Niedersächsisches Gesetz über unterstützende Wohnformen','pflege',{url:'https://voris.wolterskluwer-online.de/'}),
  ablage('ni-nnachbg','NNachbG','Niedersächsisches Nachbarrechtsgesetz','nachbar',{url:'https://voris.wolterskluwer-online.de/'}),
  ablage('ni-schulbaur','SchulbauR','Richtlinie über bauaufsichtliche Anforderungen an Schulen','sonderbau',{url:'https://voris.wolterskluwer-online.de/browse/document/cite/45eac94a-6658-3711-9047-452eabe488d9'}),
  ablage('ni-dschg','NDSchG','Niedersächsisches Denkmalschutzgesetz','denkmal',{url:'https://voris.wolterskluwer-online.de/'}),
  ablage('ni-vvtb','VV TB NI','Technische Baubestimmungen Niedersachsen','technik',{url:NI_TB+'223572/VVTB_-_Fassung_November_2025_Rd.Erl._Anlage_1_-_MBI_550_2025_.pdf',seite:NI_TBS,wache:'VVTB_-_Fassung_November_2025_Rd.Erl.'}),
  ablage('ni-holzbaurl','HolzBauRL','Richtlinie über brandschutztechnische Anforderungen an Bauteile und Außenwandbekleidungen in Holzbauweise','technik',{url:NI_TB+'223573/Richtlinie_ueber_brandschutztechnische_Anforderungen_an_Bauteile_und_Aussenwandbekleidungen_HolzBauRL_Anlage_2_der_VVTB_-_MBI_550_2025_.pdf',seite:NI_TBS,wache:'HolzBauRL_Anlage_2_der_VVTB_-_MBI_550_2025_'}),
  // Seine übrigen eigenen Fassungen druckt das Land im Ministerialblatt; welche gilt, sagt seine Liste der Technischen Baubestimmungen
  ...[['ni-feuerwehr','Feuerwehrflächen-RL NI','Richtlinie über Flächen für die Feuerwehr','127059/Nds._MBl._Nr._37_2012_vom_30.10.2012_Anlagenband_37q.pdf#page=161'],['ni-lar','LAR NI','Leitungsanlagen-Richtlinie Niedersachsen','170412/Nds._MBl._Nr._23c_2021_vom_21.06.2021_Anlagenband_3.pdf#page=423'],
    ['ni-sysboer','SysBöR NI','Systembödenrichtlinie Niedersachsen','65987/Nds._MBl._Nr._21_2006_vom_28.06.2006_S._603-612.pdf#page=3'],['ni-luear','LüAR NI','Lüftungsanlagen-Richtlinie Niedersachsen','170412/Nds._MBl._Nr._23c_2021_vom_21.06.2021_Anlagenband_3.pdf#page=431']]
    .map(([id,kuerzel,titel,datei])=>ablage(id,kuerzel,titel,'technik',{url:'https://www.niedersachsen.de/download/'+datei,seite:NI_TBS,wache:'VVTB_-_Fassung_November_2025_Rd.Erl.'})),
  ablage('th-thuerbo','ThürBO','Thüringer Bauordnung','bauordnung',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-bauvorlvo','ThürBauVorlVO','Thüringer Bauvorlagenverordnung','bauordnung',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-garvo','ThürGarVO','Thüringer Garagenverordnung','bauordnung',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-vkvo','ThürVStVO','Thüringer Verkaufsstättenverordnung','sonderbau',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-wtg','ThürWTG','Thüringer Wohn- und Teilhabegesetz','pflege',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-nrg','ThürNRG','Thüringer Nachbarrechtsgesetz','nachbar',{url:'https://landesrecht.thueringen.de/'}),
  ablage('th-dschg','ThürDSchG','Thüringer Denkmalschutzgesetz','denkmal',{url:'https://landesrecht.thueringen.de/'}),
  // Rheinland-Pfalz: Landesbauordnung und Verordnung über Bauunterlagen beginnen mit der Gegenüberstellung des Ministeriums der Finanzen von 2021.
  ablage('hb-bremlbo','BremLBO','Bremische Landesbauordnung','bauordnung',{url:'https://www.transparenz.bremen.de/'}),
  ablage('hb-dschg','BremDSchG','Bremisches Denkmalschutzgesetz','denkmal',{url:'https://www.transparenz.bremen.de/'}),
  ablage('hb-wobeg','BremWoBeG','Bremisches Wohn- und Betreuungsgesetz','pflege',{url:'https://www.transparenz.bremen.de/'}),
  ablage('sh-lbo','LBO','Landesbauordnung für das Land Schleswig-Holstein','bauordnung',{url:'https://www.gesetze-rechtsprechung.sh.juris.de/'}),
  sh('bauvorlvo','BauVorlVO','Bauvorlagenverordnung','bauordnung','BauVorlV'),
  sh('garvo','GarVO','Garagen- und Stellplatzverordnung','bauordnung','GaV'),
  sh('feuvo','FeuVO','Feuerungsverordnung','bauordnung','FeuerAnlV'),
  sh('eltbauvo','EltBauVO','Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','bauordnung','EltBauVO'),
  sh('vstaettvo','VStättVO','Versammlungsstättenverordnung','sonderbau','VStättV'),
  sh('vkvo','VkVO','Verkaufsstättenverordnung','sonderbau','VkStättV'),
  sh('bevo','BeVO','Beherbergungsstättenverordnung','sonderbau','BehStV'),
  ablage('sh-nachbg','NachbG','Nachbarrechtsgesetz für das Land Schleswig-Holstein','nachbar',{url:'https://www.gesetze-rechtsprechung.sh.juris.de/'}),
  ablage('sh-dschg','DSchG','Denkmalschutzgesetz','denkmal',{url:'https://www.gesetze-rechtsprechung.sh.juris.de/'}),
  ablage('sh-sbstg','SbStG','Selbstbestimmungsstärkungsgesetz','pflege',{url:'https://www.gesetze-rechtsprechung.sh.juris.de/'}),
  ablage('sh-vvtb','VV TB SH','Verwaltungsvorschrift Technische Baubestimmungen Schleswig-Holstein','technik',{url:'https://www.schleswig-holstein.de/mm/downloads/MILIG/0325_VVTBSH.pdf',seite:'https://www.schleswig-holstein.de/DE/landesregierung/themen/planen-bauen-wohnen/bauen/Bautechnik',wache:'0325_VVTBSH.pdf'}),
  // Die Ingenieurkammer führt die bereinigten Fassungen; ihre Dateinamen nennen die letzte Änderung.
  sl('lbo','LBO','Landesbauordnung Saarland','bauordnung','LBO_zuletzt-geaendert-durch-das-Gesetz-vom-27.-August-2025.pdf'),
  sl('bauvorlvo','BauVorlVO','Bauvorlagenverordnung','bauordnung','Bauvorlagenverordnung-geaendert-am-16_02_2022.pdf'),
  sl('vstaettvo','VStättVO','Versammlungsstättenverordnung','sonderbau','VStaettVO-vom-16_03_2022.pdf'),
  sl('hochhvo','HochhVO','Hochhausverordnung','sonderbau','HochhausVO-vom-16_03_2022.pdf'),
  ablage('sl-nachbg','NachbG','Saarländisches Nachbarrechtsgesetz','nachbar',{url:'https://recht.saarland.de/'}),
  ablage('sl-vvtb','VVTB SL','Verwaltungsvorschrift Technische Baubestimmungen Saarland','technik',{url:'https://www.saarland.de/SharedDocs/Downloads/DE/mibs/tp_bauen_und_wohnen/ba_bt_gesetze/bauprodukte/VVTB_Muster-Verwaltungsvorschrift.pdf?__blob=publicationFile&v=2'}),
  ablage('sl-dschg','SDSchG','Saarländisches Denkmalschutzgesetz','denkmal',{url:'https://recht.saarland.de/'}),
  ablage('st-bauo','BauO LSA','Bauordnung des Landes Sachsen-Anhalt','bauordnung',{url:'https://www.landesrecht.sachsen-anhalt.de/'}),
  ablage('st-nbg','NbG','Nachbarschaftsgesetz Sachsen-Anhalt','nachbar',{url:'https://www.landesrecht.sachsen-anhalt.de/'}),
  ablage('rp-lbauo','LBauO','Landesbauordnung Rheinland-Pfalz','bauordnung',{url:'https://www.landesrecht.rlp.de/bsrp/document/jlr-NNLRP00005B3E'}),
  ablage('rp-bauuntpruefvo','BauuntPrüfVO','Landesverordnung über Bauunterlagen und die bautechnische Prüfung','bauordnung',{url:'https://www.landesrecht.rlp.de/bsrp/document/jlr-NNLRP00005B65'}),
  ablage('rp-garstellvo','GarStellVO','Garagen- und Stellplatzanlagenverordnung','bauordnung',{url:'https://www.landesrecht.rlp.de/bsrp/document/jlr-NNLRP00005BDE'}),
  ablage('rp-vstaettvo','VStättVO','Versammlungsstättenverordnung','sonderbau',{url:'https://mkbwk.rlp.de/themen/baurecht-und-bautechnik/bauvorschriften'}),
  ablage('rp-vkvo','VkVO','Verkaufsstättenverordnung','sonderbau',{url:'https://www.landesrecht.rlp.de/bsrp/document/jlr-NNLRP00005BDC'}),
  ablage('rp-lwtg','LWTG','Landesgesetz über Wohnformen und Teilhabe','pflege',{url:'https://www.landesrecht.rlp.de/'}),
  // Rheinland-Pfalz: Die Generaldirektion Kulturelles Erbe gibt die geltende Fassung heraus.
  ablage('rp-beherbergung','Hinweise Beherbergung RP','Hinweise für die Planung von Beherbergungsstätten in Rheinland-Pfalz','sonderbau',{url:'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Bauvorschriften/Sonderbauten/Hinweise_Planung_Beherbergungsstaetten.pdf'}),
  ablage('rp-vvtb','VV-TB RP','Bekanntmachung der Technischen Baubestimmungen Rheinland-Pfalz','technik',{url:'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Technische_Baubestimmungen/Bekanntmachung_von_Technischen_Baubestimmungen_VV-TB/VV_TB_RLP_25.pdf',seite:'https://mkbwk.rlp.de/themen/baurecht-und-bautechnik/technische-baubestimmungen/bekanntmachung-von-technischen-baubestimmungen-vv-tb-rp',wache:'VV_TB_RLP_25.pdf'}),
  // Seine eigenen Fassungen der Richtlinien: vier stehen als Anhang bei der VV-TB, zwei hat eine Bekanntmachung vom 24.06.2026 eingeführt.
  rpTb('feuerwehr','Feuerwehrflächen-RL RP','Richtlinie über Flächen für die Feuerwehr, Rheinland-Pfalz','Richtlinien_ueber_Flaechen_fuer_die_Feuerwehr_Anhang_C_VVTB_28_02_2025.pdf'),
  rpTb('lar','LAR RP','Leitungsanlagenrichtlinie Rheinland-Pfalz',RP_BEK+'LAR_RLP_Anhang_A_VVTB_RLP_14_03_2025.pdf'),
  rpTb('sysboer','SysBöR RP','Systembödenrichtlinie Rheinland-Pfalz','Systemboedenrichtlinie_SysBoeR_2005_veroeffentlichte_Version_in_VV_TB_RLP.1.pdf'),
  rpTb('luear','LüAR RP','Lüftungsanlagenrichtlinie Rheinland-Pfalz','LueAR_RLP_Anlage_B_zur_VV_TB_RLP_01_10_2021_neu.pdf'),
  rpTb('indbaurl','IndBauRL RP','Industriebaurichtlinie Rheinland-Pfalz','IndBauRL_RLP_Anhang_C_VVTB_01_10_2021.pdf'),
  rpTb('schulbaur','SchulbauR RP','Schulbau-Richtlinie Rheinland-Pfalz',RP_BEK+'SchulbauR_RP_Anlage_1_zur_VV_Veroeffentlichung_Homepage.pdf'),
  rpTb('dba','DBA-RL RP','Druckbelüftungsanlagen-Richtlinie Rheinland-Pfalz',RP_BEK+'DBA-RL_RP_Anlage_2_zur_VV_Veroeffentlichung_Homepage.pdf'),
  ablage('rp-lnrg','LNRG','Landesnachbarrechtsgesetz','nachbar',{url:'https://www.landesrecht.rlp.de/'}),
  ablage('rp-dschg','DSchG','Denkmalschutzgesetz','denkmal',{url:'https://gdke.rlp.de/fileadmin/gdke/Wer_wir_sind/Landesdenkmalpflege/Denkmalschutzgesetz__DSchG_.pdf'}),
  arge('mrflfw','Fassung Februar 2007, geändert Oktober 2009','Feuerwehrflächen-RL','Muster-Richtlinien über Flächen für die Feuerwehr','technik'),
  // Eingeführt ist in allen Ländern, die keine eigene haben, die Fassung von 2020, auch nach der MVV TB 2026/1. Die Bauministerkonferenz zeigt nur noch die von 2026 (mlar26); gedruckt steht die von 2020 in Hessen.
  ablage('bund-mlar','M-LAR','Muster-Leitungsanlagen-Richtlinie','technik',{url:HE_TB+'#page=430',seite:HE_P+'wohnen-und-bauen/baurecht-und-bautechnik',wache:'h-vv_tb-stand_20-november_2025.pdf'}),
  arge('mluear','Stand: 29.09.2005, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom 03. September 2020','M-LüAR','Muster-Lüftungsanlagen-Richtlinie','technik'),
  arge('msysboer','MSysBöR(Fassung September 2005)','M-SysBöR','Muster-Systemböden-Richtlinie','technik'),
  arge('mholzbaurl','MHolzBauRL (Fassung: 24. September 2024)','M-HolzBauRL','Muster-Holzbaurichtlinie (Bauteile und Außenwandbekleidungen in Holzbauweise)','technik'),
  arge('mindbaurl','MIndBauRL (Mai 2019)','M-IndBauRL','Muster-Industriebau-Richtlinie','technik'),
  arge('mlueftung','Fassg. April 2009, zuletzt geänd. d. Beschl. d. FK BA v. 1.7.2010','Lüftungs-RL','Bauaufsichtliche Richtlinie über die Lüftung fensterloser Küchen, Bäder und Toilettenräume in Wohnungen','technik'),
  bund('gmodg','geg','GModG','Gebäudemodernisierungsgesetz (bis 2026 Gebäudeenergiegesetz, GEG)','energie',{fna:'754-30',lesung:2}),
  bund('geig','geig','GEIG','Gebäude-Elektromobilitätsinfrastruktur-Gesetz','energie',{fna:'752-11'}),
  bund('bnatschg','bnatschg_2009','BNatSchG','Bundesnaturschutzgesetz','umwelt',{fna:'791-9'}),
  bund('whg','whg_2009','WHG','Wasserhaushaltsgesetz','umwelt',{fna:'753-13'}),
  bund('bbodschg','bbodschg','BBodSchG','Bundes-Bodenschutzgesetz','umwelt',{fna:'2129-32'}),
  bund('bimschg','bimschg','BImSchG','Bundes-Immissionsschutzgesetz','umwelt',{fna:'2129-8'}),
  bund('bimschv1','bimschv_1_2010','1. BImSchV','Verordnung über kleine und mittlere Feuerungsanlagen','umwelt',{fna:'2129-8-1-3'}),
  // Die Sammlung der Gewerbeaufsicht führt die Fassung von 1998 und die Änderung von 2017 zusammen; ob sich etwas ändert, sagt die Seite des Bayerischen Landesamts für Umwelt.
  ablage('bund-talaerm','TA Lärm','Technische Anleitung zum Schutz gegen Lärm','umwelt',{url:'https://gewerbeaufsicht.baden-wuerttemberg.de/documents/20121/54272/4_1_1.pdf',seite:'https://www.umweltpakt.bayern.de/laerm/recht/bund/119/ta-laerm-technische-anleitung-zum-schutz-gegen-laerm',wache:'in der geänderten Fassung vom 01. Juni 2017'}),
  bund('fstrg','fstrg','FStrG','Bundesfernstraßengesetz','umwelt',{fna:'911-1'}),
  bund('uvpg','uvpg','UVPG','Gesetz über die Umweltverträglichkeitsprüfung','umwelt',{fna:'2129-20'}),
  bund('woflv','woflv','WoFlV','Wohnflächenverordnung','wohnen'),
  bund('weg','woeigg','WEG','Wohnungseigentumsgesetz','wohnen',{fna:'403-1'}),
  bund('erbbaurg','erbbauv','ErbbauRG','Erbbaurechtsgesetz','wohnen',{fna:'403-6'}),
  bund('arbstaettv','arbst_ttv_2004','ArbStättV','Arbeitsstättenverordnung','arbeit',{fna:'7108-35'}),
  bund('baustellv','baustellv','BaustellV','Baustellenverordnung','arbeit',{fna:'805-3-5'}),
  bund('bgb','bgb','BGB','Bürgerliches Gesetzbuch (Nachbarrecht und Dienstbarkeiten: §§ 903 bis 924, 1004, 1018 bis 1029, 1090 bis 1093; Bauvertrag: §§ 631 bis 650v; Fristen: §§ 186 bis 193)','vertrag',{teil:'186-193,631-650v,903-924,1004,1018-1029,1090-1093',fna:'400-2'}),
  bund('hoai','hoai_2013','HOAI','Honorarordnung für Architekten und Ingenieure','vertrag',{fna:'402-24-8-2-3',lesung:2}),
  ablage('bund-dsgvo','DSGVO','Datenschutz-Grundverordnung','vertrag',{einheit:'Art.',url:'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02016R0679-20160504'}),
  ablage('bund-voba','VOB/A','Vergabe- und Vertragsordnung für Bauleistungen, Teil A: Vergabe von Bauleistungen','vergabe',{url:'https://www.bundesanzeiger.de/pub/publication/73xO0rpP1jfX5HRt0Ja?0'}),
  ablage('bund-vobb','VOB/B','Vergabe- und Vertragsordnung für Bauleistungen, Teil B: Vertragsbedingungen für die Ausführung','vergabe',{url:'https://www.fib-bund.de/Inhalt/Vergabe/VOB/'}),
  bund('vgv','vgv_2016','VgV','Vergabeverordnung','vergabe',{fna:'703-5-5'}),
  bund('gwb','gwb','GWB','Gesetz gegen Wettbewerbsbeschränkungen (Vergabe öffentlicher Aufträge: §§ 97 bis 184)','vergabe',{teil:'97-184',fna:'703-5'}),
  arge('bauturbo','(BauGBÄndG 2025 - Mustererlass) beschlossen durch die Fachkommission Städtebau am 18.03.2026','Bauturbo-Erlass','Muster-Einführungserlass zum Bauturbo (§ 246e, § 31 Abs. 3 und § 34 Abs. 3b BauGB)','planung',{url:'https://www.is-argebau.de/verzeichnis.aspx?id=993&o=759O986O993'}),
  arge('mbo','(MBO), zuletzt geändert durch Beschluss der BMK vom 26./27.09.2024','MBO','Musterbauordnung','muster'),
  arge('mbauvorlv','Fassung Februar 2007, zuletzt geändert 25.09.2020','MBauVorlV','Musterbauvorlagenverordnung','muster'),
  arge('mgarvo','Fassung 14. Juli 2022, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom 10. Dezember 2024','MGarVO','Muster-Garagen- und Stellplatzverordnung','muster'),
  arge('mvstaettvo','MVStättVO (Fassung Juni 2005, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom Juli 2014)','MVStättVO','Muster-Versammlungsstättenverordnung','muster'),
  arge('mvkvo','MVKVO (Fassung September 1995, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom Juli 2014)','MVkVO','Muster-Verkaufsstättenverordnung','muster'),
  arge('mhhr','MHHR (Fassung April 2008)','MHHR','Muster-Hochhaus-Richtlinie','muster'),
  arge('mbevo','MBeVO (Fassung Dezember 2000, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht von Mai 2014)','MBeVO','Muster-Beherbergungsstättenverordnung','muster'),
  arge('mschulbaur','Anforderungen an Schulen - Fassung 2025','MSchulbauR','Muster-Schulbau-Richtlinie','muster'),
  arge('mwr','MWR (Fassung Mai 2012)','MWR','Muster-Wohnformen-Richtlinie (Wohnformen für Menschen mit Pflegebedürftigkeit oder Behinderung)','muster'),
  arge('mfeuv','Stand: September 2007 zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom 28.11.2023','MFeuV','Muster-Feuerungsverordnung','muster'),
  arge('meltbauvo','Stand Januar 2009, zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom 22.02.2022','M-EltBauVO','Muster einer Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','muster'),
  arge('mlar26','Fassung 10.02.2015 zuletzt geändert durch Beschluss der Fachkommission Bauaufsicht vom 24. April 2026','M-LAR 2026','Muster-Leitungsanlagen-Richtlinie, Fassung vom 24. April 2026','muster'),
  arge('mdba','(Muster-Druckbelüftungsanlagen-Richtlinie - M-DBA-RL) Stand 21.10.2025','M-DBA-RL','Muster-Druckbelüftungsanlagen-Richtlinie','muster'),
  arge('mvvtb','Ausgabe 2025/1 vom 20. Mai 2025 mit Druckfehlerberichtigung vom 29. Juli 2025','MVV TB','Muster-Verwaltungsvorschrift Technische Baubestimmungen','muster'),
  // Die digitale Ausgabe des DIBt nennt alle Ausgaben in einer Liste; kommt eine dazu, endet sie anders.
  ablage('bund-mvvtb26','MVV TB 2026/1','Muster-Verwaltungsvorschrift Technische Baubestimmungen, Ausgabe 2026/1','muster',{land:'BUND',url:'https://mvvtb.dibt.de/',seite:'https://mvvtb.dibt.de/backend/api/mvvtb/versions',wache:'"publishingDate":"2026-12-18T14:47:02.3193096","documentType":"Published","inObjectionUntil":null}]'})
].map((v,i)=>Object.freeze({teil:'',...v,sortierung:(i+1)*10})));

/* Häuser, die dem Server antworten, dem Rechner, an dem die Texte entstehen, aber nicht. Von dort reicht er weiter, was Gari bestellt hat (27.12.2026),
   und nur das: die Listen der Technischen Baubestimmungen von Nordrhein-Westfalen, Hamburg und Schleswig-Holstein und die amtlichen Blätter von Schleswig-Holstein,
   Sachsen-Anhalt und dem Saarland. Daraus werden die Texte in vorschriften-texte/. */
const NUR_HIER=Object.freeze({
  'recht.nrw.de':/^\/(system\/files|lrmb)\//,
  'www.hamburg.de':/^\/(resource\/blob|politik-und-verwaltung\/behoerden\/behoerde-fuer-stadtentwicklung-und-wohnen)\//,
  'dokumente.hamburg.de':/^\/resource\/blob\//,
  'www.schleswig-holstein.de':/^\/(mm\/downloads\/MILIG\/|DE\/landesportal\/service\/Landesrecht|DE\/landesregierung\/themen\/planen-bauen-wohnen\/bauen\/)/,
  'schleswig-holstein.de':/^\/mm\/downloads\/MILIG\//,
  'verkuendungsportal.schleswig-holstein.de':/^\//,
  'gesetz-und-verordnungsblatt.schleswig-holstein.de':/^\//,
  'gvbl.sachsen-anhalt.de':/^\//,
  'mbl.sachsen-anhalt.de':/^\//,
  'www.amtsblatt.saarland.de':/^\//
});
export const nurHier=adresse=>{try{const u=new URL(adresse);return u.protocol==='https:'&&!u.username&&!u.port&&!!NUR_HIER[u.hostname]?.test(u.pathname)}catch{return false}};
