/* TBA Office · Vorschriften aller Länder (25.12.2026, Claude, auf Wunsch von Edgar Martínez). Welches Gesetz in welchem Land welche Sache regelt: für die
   Seite «Alle Länder», den Vergleich zweier Länder und den Assistenten. Rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_LAENDER, Node: module.exports).
     'nw-bauo'                          Das Office hat den Wortlaut (office_vorschriften.id); 'nw-sbauvo#Teil 5' nur diesen Teil davon
     ['BauO Bln', 'Bauordnung …', url]  Es hat ihn nicht: Kürzel, Name und die amtliche Stelle; ohne url führt der Name auf das Portal des Landes
     '='                                Die Bauordnung des Landes regelt es selbst oder es gibt nichts Eigenes
   Zwölf Länder schließen das automatische Lesen ihres Portals aus. Dort steht ein Text nur, wenn es ihn amtlich auch an anderer Stelle gibt oder das Office ihn
   aus dem Gesetzblatt zusammengesetzt hat (quellen.mjs).
   Dazu, was eine Richtlinie oder ein Muster im Land gilt (rolle): BAYTB, TB und MUSTER.
   Wer hier etwas ändert, prüft Namen und Link an der amtlichen Seite. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_VORSCHRIFTEN_LAENDER=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const NAMEN=Object.freeze({BW:'Baden-Württemberg',BY:'Bayern',BE:'Berlin',BB:'Brandenburg',HB:'Bremen',HH:'Hamburg',HE:'Hessen',MV:'Mecklenburg-Vorpommern',NI:'Niedersachsen',NW:'Nordrhein-Westfalen',RP:'Rheinland-Pfalz',SL:'Saarland',SN:'Sachsen',ST:'Sachsen-Anhalt',SH:'Schleswig-Holstein',TH:'Thüringen'});
// Im vierten Fall: «Für das Saarland», sonst der Name allein
const wen=land=>land==='SL'?'das Saarland':NAMEN[land];
const PORTAL=Object.freeze({BW:['Landesrecht BW','https://www.landesrecht-bw.de/'],BY:['BAYERN.RECHT','https://www.gesetze-bayern.de/'],BE:['Gesetze Berlin','https://gesetze.berlin.de/'],BB:['BRAVORS','https://bravors.brandenburg.de/'],HB:['Transparenzportal Bremen','https://www.transparenz.bremen.de/'],
  HH:['Landesrecht Hamburg','https://www.landesrecht-hamburg.de/'],HE:['Hessenrecht','https://www.rv.hessenrecht.hessen.de/'],MV:['Landesrecht M-V','https://www.landesrecht-mv.de/'],NI:['NI-VORIS','https://voris.wolterskluwer-online.de/'],NW:['RECHT.NRW','https://recht.nrw.de/'],RP:['Landesrecht Rheinland-Pfalz','https://www.landesrecht.rlp.de/'],
  SL:['Landesrecht Saarland','https://recht.saarland.de/'],SN:['REVOSax','https://www.revosax.sachsen.de/'],ST:['Landesrecht Sachsen-Anhalt','https://www.landesrecht.sachsen-anhalt.de/'],SH:['Landesrecht Schleswig-Holstein','https://www.gesetze-rechtsprechung.sh.juris.de/'],TH:['Landesrecht Thüringen','https://landesrecht.thueringen.de/']});
const ARTEN=Object.freeze([['bauordnung','Bauordnungen'],['vorlagen','Bauvorlagen'],['garagen','Garagen und Stellplätze'],['versammlung','Versammlungsstätten'],['verkauf','Verkaufsstätten'],['beherbergung','Beherbergungsstätten'],['hochhaus','Hochhäuser'],['schulen','Schulen'],['technik','Technische Baubestimmungen'],['nachbar','Nachbarrecht'],['denkmal','Denkmalschutz'],['pflege','Wohnen mit Pflege']]);
const BETRVO=['BetrVO','Betriebs-Verordnung (Betrieb von baulichen Anlagen)','https://gesetze.berlin.de/jportal/?quelle=jlink&query=BauAnlBetrV+BE&psml=bsbeprod.psml&max=true&aiz=true'],HVVTB='https://wirtschaft.hessen.de/sites/wirtschaft.hessen.de/files/2025-12/hessische_verwaltungsvorschrift_technische_baubestimmungen_h-vv_tb-stand_20-november_2025.pdf.pdf',VORIS='https://voris.wolterskluwer-online.de/browse/document/cite/';
const BW_P='https://www.landesrecht-bw.de/perma?j=',RP_P='https://www.landesrecht.rlp.de/bsrp/document/jlr-NNLRP0000',RP_M='https://mkbwk.rlp.de/themen/baurecht-und-bautechnik/bauvorschriften',
  SH_B='https://www.schleswig-holstein.de/DE/landesregierung/themen/planen-bauen-wohnen/bauen/Bauordnungsrecht/Bauordnungsrecht_node.html',HB_B='https://bau.bremen.de/bau/planen-bauen/rechtsgrundlagen-3559',MV_P='https://land-mv.de/aktuelles/publikationen-downloads/publikation/';
const LAENDER=Object.freeze({
  BW:{bauordnung:'bw-lbo',vorlagen:'bw-lbovvo',garagen:'bw-gavo',versammlung:'bw-vstaettvo',verkauf:'bw-vkvo',technik:['VwV TB','Verwaltungsvorschrift Technische Baubestimmungen vom 10.12.2025',BW_P+'VVBW-MLW-20251210-SF'],nachbar:'bw-nrg',denkmal:'bw-dschg',pflege:'bw-tpqg'},
  BY:{bauordnung:'by-baybo',vorlagen:'by-bauvorlv',garagen:'by-gastellv',versammlung:'by-vstaettv',verkauf:'by-vkv',beherbergung:'by-bstaettv',schulen:'by-schulbauv',hochhaus:'by-hhr',technik:'by-baytb',nachbar:'by-agbgb',denkmal:'by-dschg',pflege:'by-pflewoqg'},
  BE:{bauordnung:'be-bauobln',vorlagen:['BauVorlV','Bauvorlagenverordnung','https://gesetze.berlin.de/perma?a=BauVorlV_BE'],garagen:BETRVO,versammlung:BETRVO,verkauf:BETRVO,beherbergung:BETRVO,hochhaus:BETRVO,
    technik:['VV TB Bln','Verwaltungsvorschrift Technische Baubestimmungen','https://www.berlin.de/sen/stadt/_assets/service/rechtsvorschriften/bereich-bauen/vvtbblnlesefassung.pdf'],nachbar:['NachbG Bln','Berliner Nachbarrechtsgesetz'],denkmal:'be-dschg',pflege:['WTG','Wohnteilhabegesetz']},
  BB:{bauordnung:'bb-bbgbo',vorlagen:'bb-bauvorlv',garagen:'bb-gstv',versammlung:'bb-vstaettv',verkauf:'bb-vbauv',beherbergung:'bb-bebauv',technik:['VV TB','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:'bb-nrg',denkmal:'bb-dschg',pflege:'bb-pbwog'},
  HB:{bauordnung:['BremLBO','Bremische Landesbauordnung'],vorlagen:['BremBauVorlV','Bremische Bauvorlagenverordnung',HB_B],garagen:'bund-mgarvo',versammlung:'bund-mvstaettvo',technik:['MVV TB HB','Einführungserlass zur MVV TB, mit den bremischen Abweichungen',HB_B],nachbar:'bund-bgb',denkmal:['BremDSchG','Bremisches Denkmalschutzgesetz'],pflege:['BremWoBeG','Bremisches Wohn- und Betreuungsgesetz']},
  HH:{bauordnung:'hh-hbauo',vorlagen:'hh-bauvorlvo',garagen:'hh-garvo',versammlung:'hh-vstaettvo',verkauf:'hh-vkvo',beherbergung:'hh-bevo',
    technik:['VV TB','Verwaltungsvorschrift Technische Baubestimmungen','https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/bauen/wege-zur-baugenehmigung/techn-baubest-190662'],nachbar:'bund-bgb',denkmal:'hh-dschg',pflege:'hh-wbg'},
  HE:{bauordnung:'he-hbo',vorlagen:['BVErl','Bauvorlagenerlass','https://wirtschaft.hessen.de/wohnen-und-bauen/baurecht-und-bautechnik'],garagen:['GaV','Garagenverordnung','https://www.rv.hessenrecht.hessen.de/perma?j=GaV_HE_Inhaltsverzeichnis'],versammlung:['H-VStättR','Hessische Versammlungsstättenrichtlinie (H-VV TB, Anhang HE 10)',HVVTB],
    verkauf:['H-VkR','Hessische Verkaufsstättenrichtlinie (H-VV TB, Anhang HE 9)',HVVTB],beherbergung:['H-BeR','Hessische Beherbergungsstättenrichtlinie (H-VV TB, Anhang HE 8)',HVVTB],hochhaus:['H-HHR','Hessische Hochhausrichtlinie (H-VV TB, Anhang HE 12)',HVVTB],schulen:['MSchulbauR','Muster-Schulbau-Richtlinie (H-VV TB, Anhang HE 11)',HVVTB],technik:['H-VV TB','Hessische Verwaltungsvorschrift Technische Baubestimmungen',HVVTB],
    nachbar:['NachbRG','Hessisches Nachbarrechtsgesetz'],denkmal:'he-dschg',pflege:['HGBP','Hessisches Gesetz über Betreuungs- und Pflegeleistungen']},
  MV:{bauordnung:'mv-lbauo',vorlagen:['BauVorlVO M-V','Bauvorlagenverordnung'],garagen:['GarVO M-V','Garagenverordnung',MV_P+'garagenverordnung'],versammlung:['VStättVO M-V','Versammlungsstättenverordnung'],verkauf:['VkVO M-V','Verkaufsstättenverordnung'],beherbergung:['BStättVO M-V','Beherbergungsstättenverordnung'],technik:['VV TB M-V','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:'bund-bgb',denkmal:'mv-dschg',pflege:['EQG M-V','Einrichtungenqualitätsgesetz']},
  NI:{bauordnung:'ni-nbauo',vorlagen:['NBauVorlVO','Niedersächsische Bauvorlagenverordnung',VORIS+'38f1a963-6f5a-3345-b4f4-5b98a611eb6f'],garagen:['GaStplVO','Garagen- und Stellplatzverordnung',VORIS+'a1436113-54df-34f7-a714-238a75c3fc1e'],versammlung:['NVStättVO','Niedersächsische Versammlungsstättenverordnung',VORIS+'fe25afa6-4c80-37a8-a077-d03f7d63003a'],
    verkauf:['VKVO','Verkaufsstättenverordnung',VORIS+'27fc1b90-7693-3569-b9e1-8e64a5b4e4df'],schulen:['SchulbauR','Schulbaurichtlinie',VORIS+'45eac94a-6658-3711-9047-452eabe488d9'],technik:['VV TB','Technische Baubestimmungen','https://www.mw.niedersachsen.de/startseite/bauen_wohnen/bauordnungsrecht_bautechnik_und_gebaudeenergierecht/bautechnik/technische_baubestimmungen/technische-baubestimmungen-217328.html'],
    nachbar:['NNachbG','Niedersächsisches Nachbarrechtsgesetz'],denkmal:'ni-dschg',pflege:['NuWG','Niedersächsisches Gesetz über unterstützende Wohnformen']},
  NW:{bauordnung:'nw-bauo',vorlagen:'nw-baupruefvo',garagen:'nw-sbauvo#Teil 5',versammlung:'nw-sbauvo#Teil 1',verkauf:'nw-sbauvo#Teil 3',beherbergung:'nw-sbauvo#Teil 2',hochhaus:'nw-sbauvo#Teil 4',technik:['VV TB NRW','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:'nw-nachbg',denkmal:'nw-dschg',pflege:'nw-wtg'},
  RP:{bauordnung:['LBauO','Landesbauordnung Rheinland-Pfalz',RP_P+'5B3E'],vorlagen:['BauuntPrüfVO','Landesverordnung über Bauunterlagen und die bautechnische Prüfung',RP_P+'5B65'],garagen:['GarStellVO','Garagen- und Stellplatzverordnung',RP_P+'5BDE'],versammlung:['VStättVO','Versammlungsstättenverordnung',RP_M],verkauf:['VkVO','Verkaufsstättenverordnung',RP_P+'5BDC'],
    beherbergung:['Hinweise','Hinweise für die Planung von Beherbergungsstätten','https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Bauvorschriften/Sonderbauten/Hinweise_Planung_Beherbergungsstaetten.pdf'],technik:['VV-TB','Bekanntmachung der Technischen Baubestimmungen',RP_M],nachbar:['LNRG','Landesnachbarrechtsgesetz'],denkmal:'rp-dschg',pflege:['LWTG','Landesgesetz über Wohnformen und Teilhabe']},
  SL:{bauordnung:['LBO','Landesbauordnung Saarland'],vorlagen:['BauVorlVO','Bauvorlagenverordnung'],garagen:['GarVO','Garagenverordnung'],versammlung:['VStättVO','Versammlungsstättenverordnung'],technik:['VVTB','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:['Nachbarrecht','Saarländisches Nachbarrechtsgesetz'],denkmal:['SDSchG','Saarländisches Denkmalschutzgesetz'],pflege:['Pflegequalität','Saarländisches Wohn-, Betreuungs- und Pflegequalitätsgesetz']},
  SN:{bauordnung:'sn-saechsbo',vorlagen:'sn-dvosaechsbo',garagen:'sn-garstellplvo',versammlung:'sn-vstaettvo',technik:['VwV TB','Verwaltungsvorschrift Technische Baubestimmungen','https://www.revosax.sachsen.de/vorschrift/20949'],nachbar:'sn-nrg',denkmal:'sn-dschg',pflege:'sn-wtg'},
  ST:{bauordnung:['BauO LSA','Bauordnung des Landes Sachsen-Anhalt'],vorlagen:['BauVorlVO','Bauvorlagenverordnung'],garagen:['GaVO','Garagenverordnung'],versammlung:['VStättVO','Versammlungsstättenverordnung'],technik:['VV TB','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:['NbG','Nachbarschaftsgesetz'],denkmal:['DenkmSchG LSA','Denkmalschutzgesetz des Landes Sachsen-Anhalt'],pflege:['WTG LSA','Wohn- und Teilhabegesetz']},
  SH:{bauordnung:['LBO','Landesbauordnung für das Land Schleswig-Holstein',SH_B],vorlagen:['BauVorlVO','Bauvorlagenverordnung',SH_B],garagen:['GarVO','Garagenverordnung',SH_B],versammlung:['VStättVO','Versammlungsstättenverordnung',SH_B],verkauf:['VkVO','Verkaufsstättenverordnung',SH_B],beherbergung:['BeVO','Beherbergungsstättenverordnung',SH_B],technik:['VV TB SH','Verwaltungsvorschrift Technische Baubestimmungen',SH_B],nachbar:['NachbG','Nachbarrechtsgesetz für das Land Schleswig-Holstein'],denkmal:['DSchG','Denkmalschutzgesetz'],pflege:['SbStG','Selbstbestimmungsstärkungsgesetz']},
  TH:{bauordnung:'th-thuerbo',vorlagen:['ThürBauVorlVO','Thüringer Bauvorlagenverordnung'],garagen:['ThürGarVO','Thüringer Garagenverordnung'],verkauf:['ThürVStVO','Thüringer Verkaufsstättenverordnung'],technik:['ThürVVTB','Verwaltungsvorschrift zur Einführung Technischer Baubestimmungen'],nachbar:['ThürNRG','Thüringer Nachbarrechtsgesetz'],denkmal:'th-dschg',pflege:['ThürWTG','Thüringer Wohn- und Teilhabegesetz']}
});
/* Bauordnungen: Paragrafen zur selben Sache, deren Überschriften sich nicht gleichen (sonst findet sie K.verwandt). Leer: Das Land hat dazu keinen eigenen. */
const PAARE=Object.freeze([['BY','BW','NW','BB','SN','MV','HE','BE','HH','NI','TH'],['7','9','8','8','8','8','8','8','8','9','8'],['8','11','9','','9','9','9','9','9','10','9'],['11','14','13','13','13','13','13','13','13','13','13'],['20','20','23','20','20','20','23','20','20','20','23'],['21','21','24','21','21','21','24','21','21','21','24'],
  ['31','15','33','33','33','33','36','33','33','33','36'],['36','16','38','38','38','38','41','38','38','','41'],['37','29','39','39','39','39','42','39','39','38','42'],['42','36','43','43','43','43','46','43','43','45','46'],['47','37','48','49','49','49','52','49','49','47','52'],
  ['48','39','49','50','50','50','54','50','50','49','53'],['','38','50','51','51','51','53','51','51','51','54'],['49','41','52','52','52','52','55','52','52','','55'],['50','42','53','53','53','53','56','53','53','52','56'],['51','43','54','54','54','54','57','54','54','53','57'],
  ['52','44','55','55','55','55','58','55','55','54','58'],['','45','56','56','56','56','59','56','56','55','59'],['53','46','57','57','57','57','60','57','','57','60'],['54','47','58','58','58','58','61','58','58','58','61'],['55','49','60','59','59','59','62','59','59','59','62'],
  ['57','50','62','61','61','61','63','61','61','60','63'],['58','51','63','62','62','62','64','62','62','62','64'],['60','','65','64','64','64','66','64','64','64','66'],['62','','68','66','66','66','68','66','66','65','72'],['65','54','71','69','69','69','70','69','69','69','75'],
  ['68','58','74','72','72','72','74','71','72','70','78'],['69','62','75','73','73','73','74','73','73','71','79'],['71','57','77','75','75','75','76','75','75','73','82'],['73','70','79','77','77','77','79','77','77','74','84'],['76','65','82','80','80','80','82','80','80','79','87'],['74','','80','78','78','78','80','78','78','79','85'],
  ['78','67','84','83','82','82','84','83','82','77','89'],['80','73','87','86','88','85','89','86','85','82','95'],['80a','','','','','','','','','',''],['','71','85','84','83','83','85','84','83','81','90'],['17','17','20','17','17','17','20','17','17','17','20'],['23','','','','','','','','','',''],
  ['41','33','','44','44','44','47','44','','41','47'],['61','63','67','65','65','65','67','65','65','53','67'],['61a','63','67','65','65','65','67','65a','65','53','68'],['61b','63','67','65','65','65','67','65d','65','53','71'],['62a','','68','66','66','66','68','66','66','65','72'],
  ['62b','','68','66','66','66','68','66','66','65','72'],['75','64','81','79','79','79','81','79','79','79','86'],['79','75','86','85','87','84','86','85','84','80','94'],['1','1','1','1','1','1','1','1','1','1','1'],['4','4','4','4','4','4','4','4','4','4','4'],['5','15','5','5','5','5','5','5','5','4','5'],
  ['6','5','6','6','6','6','6','6','6','5','6'],['39','30','41','41','41','41','44','41','41','39','44'],['43','33','44','45','45','45','48','45','45','41','48'],['44a','','42a','','','','','','','32a',''],['66','55','72','70','70','70','71','70','70','68','76'],['66a','55','72','70','70','70','71','70','70','68','76']]);
const s=v=>v===null||v===undefined?'':String(v);
/* Womit ein Land die Technischen Baubestimmungen eingeführt hat: [Fundstelle, Ausgabe des Musters]. Deutsches Institut für Bautechnik, Stand 15.01.2026. */
const TB=Object.freeze({BW:['GABl. 2025 Nr. 12 S. 1182','2025/1'],BY:['BayMBl. 2025 Nr. 480','2025/1'],BE:['ABl. 2025 S. 1192','2024/1'],BB:['ABl. 2025 Nr. 51 S. 825','2025/1'],HB:['Brem.ABl. 2025 Nr. 197 S. 986','2025/1'],HH:['Amtl. Anz. 2025 Nr. 90 S. 2162','2025/1'],HE:['StAnz. 2025 S. 1280','2025/1'],MV:['AmtsBl. M-V 2023 S. 44','2025/1'],NI:['Nds. MBl. 2025 Nr. 550','2025/1'],
  NW:['MBl. NRW. 2025 Nr. 168','2025/1'],RP:['MinBl. RP 2025, Bekanntmachung vom 02.10.2025','2025/1'],SL:['Amtsbl. 2025 S. 1029','2025/1'],SN:['SächsABl. 2025 S. 764','2025/1'],ST:['MBl. LSA 2025 Nr. 39 S. 616','2025/1'],SH:['Amtsbl. Schl.-H. 2025/206','2024/1'],TH:['ThürStAnz 2025 Nr. 13 S. 390','2025/1']});
/* Welche Richtlinie Bayern unter welcher Nummer der BayTB einführt und in welcher Anlage es sie ändert. anders: worin sich der Text hier von der eingeführten
   Fassung unterscheidet (am 25.12.2026 verglichen). */
const BAYTB=Object.freeze({'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1Bay'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1Bay'},'bund-msysboer':{nr:'A 2.2.1.9',anlage:'A 2.2.1.9/1Bay'},'bund-mluear':{nr:'A 2.2.1.11',anlage:'A 2.2.1.11/1Bay'},'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:'A 2.2.1.15/1Bay'},'bund-mlueftung':{nr:'A 3.2.6',anlage:'A 3.2/5Bay'},'by-hhr':{nr:'A 2.2.2.7',anlage:''},
  'bund-mlar':{nr:'A 2.2.1.8',anlage:'A 2.2.1.8/1Bay',anders:'Eingeführt ist die Fassung vom 03.09.2020. Der Text hier ist vom 24.04.2026; neu gefasst sind darin nur Nr. 1, 3.2, 4.1, 4.4, 5.2 und 5.3.'}});
/* Muster der Bauministerkonferenz: zu welcher Sache sie gehören, oder welche Vorschriften mit Wortlaut hier dieselbe regeln. */
const MUSTER=Object.freeze({'bund-mbo':'bauordnung','bund-mbauvorlv':'vorlagen','bund-mgarvo':'garagen','bund-mvstaettvo':'versammlung','bund-mvkvo':'verkauf','bund-mhhr':'hochhaus','bund-mschulbaur':'schulen','bund-mvvtb':'technik','bund-mfeuv':['by-feuv','nw-feuvo','bb-feuv','sn-feuvo'],'bund-meltbauvo':['by-eltbauv','nw-sbauvo','bb-eltbauv'],'bund-mwr':[],'bund-mdba':[]});
const schluessel=x=>s(x).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/* Was eine Richtlinie oder ein Muster in einem Land gilt; null: Es ist ein Gesetz.
     {art:'eingefuehrt', land, tb, nr, stelle, anlage, anlageStelle, anders}   mit Nummer und Anlage der Technischen Baubestimmungen
     {art:'richtlinie', land, tb:{kuerzel, url}, fundstelle, ausgabe}          eingeführt über die Technischen Baubestimmungen des Landes; dort steht die Fassung
     {art:'muster', land, eigene:{v}|{kuerzel, titel, url}|null, angewandt}    gilt nur, wenn das Land es übernimmt */
function rolle(v,land,da=null){
  const eigen=art=>{const e=art&&eintrag(land,art,da);return e&&(e.v||e.kuerzel)?e:null};
  if(MUSTER[v]!==undefined){
    const m=MUSTER[v],e=Array.isArray(m)?((x=>x?{v:x,teil:''}:null)(m.find(x=>x.startsWith(s(land).toLowerCase()+'-')&&(!da||da.has(x))))):eigen(m);
    return {art:'muster',land,eigene:e&&e.v!==v?e:null,angewandt:e?.v===v};
  }
  if(!BAYTB[v])return null;const b=BAYTB[v];
  if(land==='BY')return {art:'eingefuehrt',land,tb:'by-baytb',nr:b.nr,stelle:'by-baytb:'+schluessel(b.nr.replace(/\.\d+$/,'')),anlage:b.anlage,anlageStelle:b.anlage?'by-baytb:anlage-'+schluessel(b.anlage):'',anders:b.anders||''};
  return v==='by-hhr'?null:{art:'richtlinie',land,tb:eigen('technik'),fundstelle:TB[land]?.[0]||'',ausgabe:TB[land]?.[1]||''};
}
/* Dasselbe als Satz, in Stücken: Text oder [Text, {stelle|gesetz|url}]. koepfe: Map der Vorschriften, für ihre Kürzel. */
function rolleSatz(r,koepfe){
  if(!r)return [];const land=NAMEN[r.land],im=r.land==='SL'?'Im Saarland':'In '+land,k=v=>koepfe?.get?.(v)?.kuerzel||v,ziel=e=>e.v?[k(e.v),{gesetz:e.v+(e.teil?':'+e.teil:'')}]:[e.kuerzel,{url:e.url}];
  if(r.art==='eingefuehrt')return [im+' eingeführt mit ',['Nr. '+r.nr+' '+k(r.tb),{stelle:r.stelle}],...(r.anlage?[', angepasst durch ',['Anlage '+r.anlage,{stelle:r.anlageStelle}]]:[]),'.',...(r.anders?[' '+r.anders]:[])];
  if(r.art==='richtlinie')return [im+' gilt die Fassung, die das Land mit seinen Technischen Baubestimmungen einführt',...(r.tb?[': ',ziel(r.tb),...(r.fundstelle?[' ('+r.fundstelle+')']:[])]:[]),'.'];
  return r.angewandt?[land+' wendet dieses Muster an, mit den Änderungen in seinen Technischen Baubestimmungen.']:['Ein Muster gilt in keinem Land unmittelbar.',...(r.eigene?[' '+im+' gilt: ',ziel(r.eigene),'.']:[])];
}
const esc=x=>s(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rolleHtml=(r,koepfe)=>rolleSatz(r,koepfe).map(x=>typeof x==='string'?esc(x):x[1].url?'<a href="'+esc(x[1].url)+'" target="_blank" rel="noopener">'+esc(x[0])+' ↗</a>':'<button type="button" class="vs-link" '+(x[1].stelle?'data-stelle="'+esc(x[1].stelle.replace(':',' '))+'"':'data-gesetz="'+esc(x[1].gesetz)+'"')+'>'+esc(x[0])+'</button>').join('');
const rolleText=(r,koepfe)=>rolleSatz(r,koepfe).map(x=>typeof x==='string'?x:x[0]).join('');
/* Welche Muster einem Land helfen, weil das Office dessen eigene Vorschrift nicht im Wortlaut hat (oder weil es das Muster selbst anwendet). */
const musterFuer=(land,da=null)=>new Set(Object.keys(MUSTER).filter(v=>{const r=rolle(v,land,da);return r.angewandt||!r.eigene?.v&&!/-(?:mwr|mdba)$/.test(v)}));
/* Der Paragraf der anderen Bauordnung nach dieser Tabelle; undefined: Sie sagt dazu nichts. */
function paar(von,schluessel,nach){const [l,...z]=PAARE,i=l.indexOf(von),j=l.indexOf(nach);return i<0||j<0?undefined:z.find(r=>r[i]===s(schluessel)&&r[i])?.[j]}
/* Ein Eintrag: {v, teil} mit Wortlaut, {kuerzel, titel, url} ohne, null: gibt es nicht eigens. da: Welche Vorschriften das Office gerade hat (Map oder Set). */
function eintrag(land,art,da=null){
  const x=LAENDER[land]?.[art];if(!x)return null;
  if(Array.isArray(x))return {kuerzel:x[0],titel:x[1],url:x[2]||PORTAL[land][1],portal:!x[2]};
  const [v,teil='']=x.split('#');return !da||da.has(v)?{v,teil}:{kuerzel:'',titel:'',url:PORTAL[land][1],portal:true};
}
/* Zu welcher Sache eine Vorschrift gehört und welche anderen Länder dafür einen Wortlaut hier haben: [{land, v, teil}] ohne das eigene. */
function geschwister(v,da){
  const land=s(v).split('-')[0].toUpperCase(),art=ARTEN.map(([a])=>a).find(a=>typeof LAENDER[land]?.[a]==='string'&&LAENDER[land][a].split('#')[0]===v);
  return art?{art,laender:Object.keys(NAMEN).filter(l=>l!==land).map(l=>({land:l,...eintrag(l,art,da)})).filter(x=>x.v&&x.v!==v)}:{art:'',laender:[]};
}
/* Ein Land beim Namen: «Hessen», «NRW», «Nordrhein», «BaWü» → 'HE' …, sonst ''. */
const RUFNAME={nrw:'NW',nordrhein:'NW',westfalen:'NW',bawu:'BW',bawue:'BW',wurttemberg:'BW',meckpomm:'MV',vorpommern:'MV',pfalz:'RP',holstein:'SH'},klein=t=>s(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
const landZu=t=>{const q=klein(t);return q.length<2?'':RUFNAME[q]||Object.keys(NAMEN).find(l=>klein(NAMEN[l])===q||l.toLowerCase()===q&&s(t).trim()===l)||''};
/* Das Land zu einer Adresse, aus ihrer Postleitzahl: Bereiche, in denen alle Orte im selben Land liegen; wo eine Zahl in zwei Ländern gilt (ZWEI), sagt sie
   nichts. Verglichen aus zwei unabhängigen Verzeichnissen mit 8255 Postleitzahlen, Stand Dezember 2026. */
const PLZ=(
  'SN01067-01936 BB01945-01998 SN02625-02999 BB03042-03253 SN04103-04579 TH04600-04639 SN04643-04889 BB04895-04938 ST06108-06548 TH06556-06578 ST06618-06928 TH07318-07989 SN08056-09669 BE10115-12527 BB12529 BE12555-14199 BB14467-16949 '+
  'MV17033-17259 BB17279-17291 MV17309-17322 BB17326 MV17328-19306 BB19309-19348 MV19370-19417 HH20095-21149 NI21217-21449 SH21465-21521 NI21522 SH21524-21529 NI21614-21789 HH22041-22769 SH22844-23919 MV23923-23999 SH24103-25999 '+
  'NI26121-27478 SH27498 HH27499 HB27568-27580 NI27607-27809 HB28195-28779 NI28790-29399 ST29410-29416 NI29439-31868 NW32049-33829 HE34117-34329 NI34346 HE34359-34399 NW34414-34439 HE34454-36399 TH36404-36469 NI37073-37199 HE37213-37299 '+
  'TH37308-37359 NI37412-37649 NW37671-37688 NI37691 NW37696 NI37697-38479 ST38486-38489 NI38518-38729 ST38820-39649 NW40210-48432 NI48455-48465 NW48477 NI48480 NW48485 NI48488 NW48493-48496 NI48499-48531 NW48565-48739 NI49074-49459 '+
  'NW49477-49549 NI49565-49849 NW50126-51597 RP51598 NW51643-53359 RP53424-53579 NW53604 RP53619 NW53639-53949 RP54290-55239 HE55246-55252 RP55257-56869 NW57072-57489 RP57518-57648 NW58089-59964 HE60308-63699 BY63739-63939 HE64283-65556 '+
  'RP65558-65582 HE65589-65620 RP65623-65626 HE65627 RP65629 HE65719-65936 SL66111-66459 RP66482-66509 SL66538-66839 RP66849-67829 BW68159-68309 HE68519 BW68526-68549 HE68623-68649 BW68723-69234 HE69239 BW69242-69469 HE69483-69488 '+
  'BW69493-69502 HE69509 BW69514 HE69517-69518 BW70173-76709 RP76726-76891 BW77652-79879 BY80331-87789 BW88045-88099 BY88131-88179 BW88212-89198 BY89231-89447 BW89518-89619 BY90402-96489 TH96515-96529 BY97070-97859 BW97877 BY97892 BW97900 '+
  'BY97901-97909 BW97922-97999 TH98527-99998').split(' ').map(x=>[x.slice(0,2),Number(x.slice(2,7)),Number(x.slice(8)||x.slice(2,7))]);
const ZWEI=new Set('07919 07952 07985 12625 14715 17258 17268 17337 19273 19357 21039 22113 22145 34355 37194 59969 63776 63928 64754 65326 65391 69412 69434 74594 88147 89081 97896'.split(' '));
function landAus(adresse){const p=[...s(adresse).trim().matchAll(/(?<![\d-])(?:D-?)?(\d{5})(?=\s+\p{L})|^(\d{5})$/gu)].map(m=>m[1]||m[2]).pop();return !p||ZWEI.has(p)?'':PLZ.find(([,a,b])=>Number(p)>=a&&Number(p)<=b)?.[0]||''}
return Object.freeze({NAMEN,wen,PORTAL,ARTEN,LAENDER,PAARE,TB,BAYTB,MUSTER,rolle,rolleHtml,rolleText,musterFuer,paar,eintrag,geschwister,landZu,landAus});
});
