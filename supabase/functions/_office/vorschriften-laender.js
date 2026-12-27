/* TBA Office · Vorschriften aller Länder (25.12.2026, Claude, auf Wunsch von Edgar Martínez). Welches Gesetz in welchem Land welche Sache regelt: für die
   Seite «Alle Länder», den Vergleich zweier Länder und den Assistenten. Rein, ohne DOM und Netz (Browser: window.TBA_VORSCHRIFTEN_LAENDER, Node: module.exports).
     'nw-bauo'                          Das Office hat den Wortlaut (office_vorschriften.id); 'nw-sbauvo#Teil 5' nur diesen Teil davon
     ['BauO Bln', 'Bauordnung …', url]  Es hat ihn nicht: Kürzel, Name und die amtliche Stelle; ohne url führt der Name auf das Portal des Landes
     '='                                Die Bauordnung des Landes regelt es selbst oder es gibt nichts Eigenes
   Zwölf Länder schließen das automatische Lesen ihres Portals aus. Dort steht ein Text nur, wenn es ihn amtlich auch an anderer Stelle gibt oder das Office ihn
   aus dem Gesetzblatt zusammengesetzt hat (quellen.mjs).
   Dazu, was eine Richtlinie oder ein Muster im Land gilt (rolle): EINGEFUEHRT, TB und MUSTER.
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
const VORIS='https://voris.wolterskluwer-online.de/browse/document/cite/';
const SH_B='https://www.schleswig-holstein.de/DE/landesregierung/themen/planen-bauen-wohnen/bauen/Bauordnungsrecht/Bauordnungsrecht_node.html',HB_B='https://bau.bremen.de/bau/planen-bauen/rechtsgrundlagen-3559';
const LAENDER=Object.freeze({
  BW:{bauordnung:'bw-lbo',vorlagen:'bw-lbovvo',garagen:'bw-gavo',versammlung:'bw-vstaettvo',verkauf:'bw-vkvo',technik:'bw-vwvtb',nachbar:'bw-nrg',denkmal:'bw-dschg',pflege:'bw-tpqg'},
  BY:{bauordnung:'by-baybo',vorlagen:'by-bauvorlv',garagen:'by-gastellv',versammlung:'by-vstaettv',verkauf:'by-vkv',beherbergung:'by-bstaettv',schulen:'by-schulbauv',hochhaus:'by-hhr',technik:'by-baytb',nachbar:'by-agbgb',denkmal:'by-dschg',pflege:'by-pflewoqg'},
  BE:{bauordnung:'be-bauobln',vorlagen:'be-bauvorlv',garagen:'be-betrvo#Abschnitt 3',versammlung:'be-betrvo#Abschnitt 4',verkauf:'be-betrvo#Abschnitt 1',beherbergung:'be-betrvo#Abschnitt 2',hochhaus:'be-betrvo#Abschnitt 5',
    technik:'be-vvtb',nachbar:'be-nachbg',denkmal:'be-dschg',pflege:'be-wtg'},
  BB:{bauordnung:'bb-bbgbo',vorlagen:'bb-bauvorlv',garagen:'bb-gstv',versammlung:'bb-vstaettv',verkauf:'bb-vbauv',beherbergung:'bb-bebauv',technik:'bb-vvtb',nachbar:'bb-nrg',denkmal:'bb-dschg',pflege:'bb-pbwog'},
  HB:{bauordnung:'hb-bremlbo',vorlagen:['BremBauVorlV','Bremische Bauvorlagenverordnung',HB_B],garagen:'bund-mgarvo',versammlung:'bund-mvstaettvo',technik:['MVV TB HB','Einführungserlass zur MVV TB, mit den bremischen Abweichungen',HB_B],nachbar:'bund-bgb',denkmal:'hb-dschg',pflege:'hb-wobeg'},
  HH:{bauordnung:'hh-hbauo',vorlagen:'hh-bauvorlvo',garagen:'hh-garvo',versammlung:'hh-vstaettvo',verkauf:'hh-vkvo',beherbergung:'hh-bevo',
    technik:'hh-vvtb',nachbar:'bund-bgb',denkmal:'hh-dschg',pflege:'hh-wbg'},
  HE:{bauordnung:'he-hbo',vorlagen:'he-bverl',garagen:'he-gav',versammlung:'he-hvstaettr',
    verkauf:'he-hvkr',beherbergung:'he-hber',hochhaus:'he-hhhr',schulen:'he-mschulbaur',technik:'he-vvtb',
    nachbar:'he-nachbrg',denkmal:'he-dschg',pflege:'he-hgbp'},
  MV:{bauordnung:'mv-lbauo',vorlagen:['BauVorlVO M-V','Bauvorlagenverordnung'],garagen:'mv-garvo',versammlung:['VStättVO M-V','Versammlungsstättenverordnung'],verkauf:['VkVO M-V','Verkaufsstättenverordnung'],beherbergung:['BStättVO M-V','Beherbergungsstättenverordnung'],technik:['VV TB M-V','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:'bund-bgb',denkmal:'mv-dschg',pflege:'mv-wotg'},
  NI:{bauordnung:'ni-nbauo',vorlagen:'ni-nbauvorlvo',garagen:['GaStplVO','Garagen- und Stellplatzverordnung',VORIS+'a1436113-54df-34f7-a714-238a75c3fc1e'],versammlung:'ni-nvstaettvo',
    verkauf:['VKVO','Verkaufsstättenverordnung',VORIS+'27fc1b90-7693-3569-b9e1-8e64a5b4e4df'],beherbergung:'ni-nbestaettvo',schulen:'ni-schulbaur',technik:'ni-vvtb',
    nachbar:'ni-nnachbg',denkmal:'ni-dschg',pflege:'ni-nuwg'},
  NW:{bauordnung:'nw-bauo',vorlagen:'nw-baupruefvo',garagen:'nw-sbauvo#Teil 5',versammlung:'nw-sbauvo#Teil 1',verkauf:'nw-sbauvo#Teil 3',beherbergung:'nw-sbauvo#Teil 2',hochhaus:'nw-sbauvo#Teil 4',technik:'nw-vvtb',nachbar:'nw-nachbg',denkmal:'nw-dschg',pflege:'nw-wtg'},
  RP:{bauordnung:'rp-lbauo',vorlagen:'rp-bauuntpruefvo',garagen:'rp-garstellvo',versammlung:'rp-vstaettvo',verkauf:'rp-vkvo',
    beherbergung:'rp-beherbergung',schulen:'rp-schulbaur',technik:'rp-vvtb',nachbar:'rp-lnrg',denkmal:'rp-dschg',pflege:'rp-lwtg'},
  SL:{bauordnung:'sl-lbo',vorlagen:'sl-bauvorlvo',garagen:['GarVO','Garagenverordnung'],versammlung:'sl-vstaettvo',hochhaus:'sl-hochhvo',technik:['VVTB','Verwaltungsvorschrift Technische Baubestimmungen','https://www.ing-saarland.de/de/service/VVTB_Muster-Verwaltungsvorschrift.pdf'],nachbar:'sl-nachbg',denkmal:['SDSchG','Saarländisches Denkmalschutzgesetz'],pflege:['Pflegequalität','Saarländisches Wohn-, Betreuungs- und Pflegequalitätsgesetz']},
  SN:{bauordnung:'sn-saechsbo',vorlagen:'sn-dvosaechsbo',garagen:'sn-garstellplvo',versammlung:'sn-vstaettvo',technik:'sn-vwvtb',nachbar:'sn-nrg',denkmal:'sn-dschg',pflege:'sn-wtg'},
  ST:{bauordnung:'st-bauo',vorlagen:['BauVorlVO','Bauvorlagenverordnung'],garagen:['GaVO','Garagenverordnung'],versammlung:['VStättVO','Versammlungsstättenverordnung'],technik:['VV TB','Verwaltungsvorschrift Technische Baubestimmungen'],nachbar:'st-nbg',denkmal:['DenkmSchG LSA','Denkmalschutzgesetz des Landes Sachsen-Anhalt'],pflege:['WTG LSA','Wohn- und Teilhabegesetz']},
  SH:{bauordnung:'sh-lbo',vorlagen:['BauVorlVO','Bauvorlagenverordnung',SH_B],garagen:['GarVO','Garagenverordnung',SH_B],versammlung:['VStättVO','Versammlungsstättenverordnung',SH_B],verkauf:['VkVO','Verkaufsstättenverordnung',SH_B],beherbergung:['BeVO','Beherbergungsstättenverordnung',SH_B],technik:'sh-vvtb',nachbar:['NachbG','Nachbarrechtsgesetz für das Land Schleswig-Holstein'],denkmal:'sh-dschg',pflege:'sh-sbstg'},
  TH:{bauordnung:'th-thuerbo',vorlagen:'th-bauvorlvo',garagen:'th-garvo',verkauf:'th-vkvo',technik:['ThürVVTB','Verwaltungsvorschrift zur Einführung Technischer Baubestimmungen'],nachbar:'th-nrg',denkmal:'th-dschg',pflege:'th-wtg'}
});
/* Bauordnungen: Paragrafen zur selben Sache, deren Überschriften sich nicht gleichen (sonst findet sie K.verwandt). Leer: Das Land hat dazu keinen eigenen. */
const PAARE=Object.freeze([['BY','BW','NW','BB','SN','MV','HE','BE','HH','NI','TH','RP','HB','SH','SL','ST'],['7','9','8','8','8','8','8','8','8','9','8','10','8','8','10','8'],['8','11','9','','9','9','9','9','9','10','9','5','9','9','4','9'],
  ['11','14','13','13','13','13','13','13','13','13','13','14','13','13','14','13'],['20','20','23','20','20','20','23','20','20','20','23','21','20','20','21','20'],
  ['21','21','24','21','21','21','24','21','21','21','24','22','21','21','22','21'],['31','15','33','33','33','33','36','33','33','33','36','15','33','33','33','32'],
  ['36','16','38','38','38','38','41','38','38','','41','38','38','38','38','37'],['37','29','39','39','39','39','42','39','39','38','42','36','39','39','39','38'],
  ['42','36','43','43','43','43','46','43','43','45','46','46','43','43','46','42'],['47','37','48','49','49','49','52','49','49','47','52','47','49','49','47','48'],
  ['48','39','49','50','50','50','54','50','50','49','53','51','50','50','50','49'],['','38','50','51','51','51','53','51','51','51','54','50','51','51','51','50'],
  ['49','41','52','52','52','52','55','52','52','','55','54','52','52','52','51'],['50','42','53','53','53','53','56','53','53','52','56','55','53','53','53','52'],
  ['51','43','54','54','54','54','57','54','54','53','57','56','54','54','54','53'],['52','44','55','55','55','55','58','55','55','54','58','57','55','55','55','54'],
  ['','45','56','56','56','56','59','56','56','55','59','56a','56','56','56','55'],['53','46','57','57','57','57','60','57','','57','60','58','57','57','58','56'],
  ['54','47','58','58','58','58','61','58','58','58','61','59','58','58','57','57'],['55','49','60','59','59','59','62','59','59','59','62','61','59','59','60','58'],
  ['57','50','62','61','61','61','63','61','61','60','63','62','61','61','61','60'],['58','51','63','62','62','62','64','62','62','62','64','67','62','62','63','61'],
  ['59','52','64','63','63','63','65','63','63','63','65','66','63','63','64','62'],['60','','65','64','64','64','66','64','64','64','66','','64','64','65','63'],
  ['62','','68','66','66','66','68','66','66','65','72','','66','66','67','65'],['65','54','71','69','69','69','70','69','69','69','75','65','69','69','70','68'],
  ['68','58','74','72','72','72','74','71','72','70','78','70','72','72','73','71'],['69','62','75','73','73','73','74','73','73','71','79','74','73','73','74','72'],
  ['71','57','77','75','75','75','76','75','75','73','82','72','75','75','76','74'],['73','70','79','77','77','77','79','77','77','74','84','83','64a','77','62','76'],
  ['76','65','82','80','80','80','82','80','80','79','87','81','79','80','82','79'],['74','','80','78','78','78','80','78','78','79','85','','77','78','80','77'],
  ['78','67','84','83','82','82','84','83','82','77','89','79','81','82','79','81'],['80','73','87','86','88','85','89','86','85','82','95','87','84','85','86','84'],['80a','','','','','','','','','','','','','','',''],
  ['','71','85','84','83','83','85','84','83','81','90','86','82','83','83','82'],['17','17','20','17','17','17','20','17','17','17','20','18b','17','17','18','17'],['23','','','','','','','','','','','','','','',''],
  ['41','33','','44','44','44','47','44','','41','47','42','44','44','42','43'],['61','63','67','65','65','65','67','65','65','53','67','64','65','65','66','64'],
  ['61a','63','67','65','65','65a','67','65a','65','53','68','64b','65','65','66','64a'],['61b','63','67','65','65','65d','67','65d','65','53','71','64d','65','65','66','64d'],
  ['62a','','68','66','66','66','68','66','66','65','72','','66','66','67','65'],['62b','','68','66','66','66','68','66','66','65','72','','66','66','67','65'],
  ['75','64','81','79','79','79','81','79','79','79','86','80','78','79','81','78'],['79','75','86','85','87','84','86','85','84','80','94','89','83','84','87','83'],['1','1','1','1','1','1','1','1','1','1','1','1','1','1','1','1'],
  ['4','4','4','4','4','4','4','4','4','4','4','6','4','4','5','4'],['5','15','5','5','5','5','5','5','5','4','5','7','5','5','6','5'],['6','5','6','6','6','6','6','6','6','5','6','8','6','6','7','6'],
  ['39','30','41','41','41','41','44','41','41','39','44','40','41','41','40','40'],['43','33','44','45','45','45','48','45','45','41','48','10','45','45','43','44'],['44a','','42a','','','','','','','32a','','','','','12a',''],
  ['66','55','72','70','70','70','71','70','70','68','76','68','70','70','71','69'],['66a','55','72','70','70','70','71','70','70','68','76','','70','70a','71','69']]);
const s=v=>v===null||v===undefined?'':String(v);
/* Womit ein Land die Technischen Baubestimmungen eingeführt hat: [Fundstelle, Ausgabe des Musters, [Tag, Ausgabe ab diesem Tag]]. Deutsches Institut für Bautechnik,
   Stand 15.01.2026; Berlin und Hamburg nach ihrem Amtsblatt. Fünf Länder übernehmen jede neue Ausgabe von selbst: Mecklenburg-Vorpommern sofort, Brandenburg drei,
   Nordrhein-Westfalen, Sachsen und Thüringen sechs Monate nach der Bekanntmachung. Die Ausgabe 2026/1 ist vom 18.12.2026. */
const TB=Object.freeze({BW:['GABl. 2025 Nr. 12 S. 1182','2025/1'],BY:['BayMBl. 2025 Nr. 480','2025/1'],BE:['ABl. 2026 S. 1210','2025/1'],BB:['ABl. 2025 Nr. 51 S. 825','2025/1',['2027-03-19','2026/1']],HB:['Brem.ABl. 2025 Nr. 197 S. 986','2025/1'],HH:['Amtl. Anz. 2026 Nr. 1 S. 7','2025/1'],HE:['StAnz. 2025 S. 1280','2025/1'],MV:['AmtsBl. M-V 2023 S. 44','2025/1',['2026-12-18','2026/1']],NI:['Nds. MBl. 2025 Nr. 550','2025/1'],
  NW:['MBl. NRW. 2025 Nr. 168','2025/1',['2027-06-19','2026/1']],RP:['MinBl. RP 2025, Bekanntmachung vom 02.10.2025','2025/1'],SL:['Amtsbl. 2025 S. 1029','2025/1'],SN:['SächsABl. 2025 S. 764','2025/1',['2027-06-19','2026/1']],ST:['MBl. LSA 2025 Nr. 39 S. 616','2025/1'],SH:['Amtsbl. Schl.-H. 2025/206','2024/1'],TH:['ThürStAnz 2025 Nr. 13 S. 390','2025/1',['2027-06-19','2026/1']]});
const heuteHier=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
function tbStand(land,heute=heuteHier()){const [fundstelle='',ausgabe='',dann=null]=TB[land]||[];return dann&&heute>=dann[0]?{fundstelle,ausgabe:dann[1],dann:null}:{fundstelle,ausgabe,dann}}
/* Welche Richtlinie ein Land unter welcher Nummer seiner Technischen Baubestimmungen einführt und in welcher Anlage es sie ändert, soweit das Office diese im
   Wortlaut hat. aus: Die Anlage steht nicht beim Land, sondern im Muster. eigen: Das Land hat eine eigene Fassung mit Wortlaut hier. dort: der Anhang seiner Technischen Baubestimmungen, der die Richtlinie abdruckt. anders: worin sich der Text hier von der eingeführten Fassung
   unterscheidet (am 25.12.2026 verglichen). */
const RP_2026='der Bekanntmachung vom 24.06.2026 (MinBl. 2026 Nr. 13)';
const EINGEFUEHRT=Object.freeze({BY:{tb:'by-baytb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1Bay'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1Bay'},'bund-msysboer':{nr:'A 2.2.1.9',anlage:'A 2.2.1.9/1Bay'},'bund-mluear':{nr:'A 2.2.1.11',anlage:'A 2.2.1.11/1Bay'},'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:'A 2.2.1.15/1Bay'},'bund-mlueftung':{nr:'A 3.2.6',anlage:'A 3.2/5Bay'},'by-hhr':{nr:'A 2.2.2.7',anlage:''},
    'bund-mlar':{nr:'A 2.2.1.8',anlage:'A 2.2.1.8/1Bay'}}},
  BW:{tb:'bw-vwvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',eigen:'bw-feuerwehr',paare:{'1':'6-1','2':'3','3':'3-1','9':'4-1','10':'4-2','11':'4-4','12':'4-5','13':'5','14':'2'}},'bund-mholzbaurl':{nr:'A 2.2.1.4',eigen:'bw-holzbaurl'},'bund-mlar':{nr:'A 2.2.1.8',eigen:'bw-lar'},'bund-msysboer':{nr:'A 2.2.1.9',eigen:'bw-sysboer'},'bund-mluear':{nr:'A 2.2.1.11',eigen:'bw-luear'},'bund-mindbaurl':{nr:'A 2.2.1.15',eigen:'bw-indbaurl'},'bund-mlueftung':{nr:'A 3.2.6',anlage:''},
    'bw-feuerwehr':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1'},'bw-holzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2/BW2'},'bw-lar':{nr:'A 2.2.1.8',anlage:''},'bw-sysboer':{nr:'A 2.2.1.9',anlage:''},'bw-luear':{nr:'A 2.2.1.11',anlage:''},'bw-indbaurl':{nr:'A 2.2.1.15',anlage:''}}},
  BE:{tb:'be-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1'},'bund-mlar':{nr:'A 2.2.1.8',anlage:''},'bund-msysboer':{nr:'A 2.2.1.9',anlage:''},'bund-mluear':{nr:'A 2.2.1.11',anlage:''},'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:''},'bund-mlueftung':{nr:'A 3.2.6',anlage:''},
    'bund-meltbauvo':{nr:'A 2.2.1.10',anlage:''},'bund-mfeuv':{nr:'A 2.2.1.12',anlage:''},'bund-mgarvo':{nr:'A 2.2.2.1',anlage:'A 2.2.2.1/1',anders:'Eingeführt ist die Ausgabe Juli 2022; der Text hier enthält auch die Änderung vom 10.12.2024.'},'bund-mbevo':{nr:'A 2.2.2.2',anlage:''},'bund-mvkvo':{nr:'A 2.2.2.3',anlage:''},'bund-mvstaettvo':{nr:'A 2.2.2.4',anlage:''},'bund-mschulbaur':{nr:'A 2.2.2.5',anlage:'',anders:'Eingeführt ist die Fassung von April 2009, im Wortlaut unter MSchulbauR HE; der Text hier ist vom 09.09.2025.'},'bund-mhhr':{nr:'A 2.2.2.7',anlage:'A 2.2.2.7/1'}}},
  HE:{tb:'he-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1',dort:'HE 1'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1',dort:'HE 15'},'bund-mlar':{nr:'A 2.2.1.8',anlage:'',dort:'HE 3'},'bund-msysboer':{nr:'A 2.2.1.9',anlage:'',dort:'HE 4'},'bund-mluear':{nr:'A 2.2.1.11',anlage:'',dort:'HE 6'},
    'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:'A 2.2.1.15/1',dort:'HE 13'},'bund-mlueftung':{nr:'A 3.2.6',anlage:'',dort:'HE 14'},'bund-meltbauvo':{nr:'A 2.2.1.10',anlage:'',dort:'HE 5'},'bund-mschulbaur':{nr:'A 2.2.2.5',eigen:'he-mschulbaur'}}},
  NI:{tb:'ni-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',eigen:'ni-feuerwehr'},'ni-feuerwehr':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1'},'bund-mholzbaurl':{nr:'A 2.2.1.4',eigen:'ni-holzbaurl'},'ni-holzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1'},'bund-mlar':{nr:'A 2.2.1.8',eigen:'ni-lar'},'ni-lar':{nr:'A 2.2.1.8',anlage:''},
    'bund-msysboer':{nr:'A 2.2.1.9',eigen:'ni-sysboer'},'ni-sysboer':{nr:'A 2.2.1.9',anlage:'A 2.2.1.9/1'},'bund-mluear':{nr:'A 2.2.1.11',eigen:'ni-luear',paare:{'5-1':'5-2','5-2':'5-7'}},'ni-luear':{nr:'A 2.2.1.11',anlage:''},'bund-mlueftung':{nr:'A 3.2.6',anlage:''},
    'ni-schulbaur':{durch:'dem Runderlass vom 12.11.2012 (Nds. MBl. S. 997)'}}},
  // Rheinland-Pfalz führt fünf eigene Fassungen mit seiner VV-TB ein, zwei weitere mit einer Bekanntmachung.
  RP:{tb:'rp-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',eigen:'rp-feuerwehr'},'bund-mlar':{nr:'A 2.2.1.8',eigen:'rp-lar'},'bund-msysboer':{nr:'A 2.2.1.9',eigen:'rp-sysboer'},'bund-mluear':{nr:'A 2.2.1.11',eigen:'rp-luear'},'bund-mindbaurl':{nr:'A 2.2.1.15',eigen:'rp-indbaurl'},'bund-mschulbaur':{durch:RP_2026,eigen:'rp-schulbaur'},'bund-mdba':{durch:RP_2026,eigen:'rp-dba'},
    'rp-feuerwehr':{nr:'A 2.2.1.1',anlage:''},'rp-lar':{nr:'A 2.2.1.8',anlage:''},'rp-sysboer':{nr:'A 2.2.1.9',anlage:''},'rp-luear':{nr:'A 2.2.1.11',anlage:''},'rp-indbaurl':{nr:'A 2.2.1.15',anlage:''},'rp-schulbaur':{durch:RP_2026},'rp-dba':{durch:RP_2026}}},
  NW:{tb:'nw-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1'},'bund-mlar':{nr:'A 2.2.1.8',anlage:'A 2.2.1.8/1'},'bund-msysboer':{nr:'A 2.2.1.9',anlage:'A 2.2.1.9/1'},'bund-mluear':{nr:'A 2.2.1.11',anlage:'A 2.2.1.11/1'},'bund-mindbaurl':{nr:'A 2.2.2.8',anlage:'A 2.2.2.8/1'},'bund-mlueftung':{nr:'A 3.2.6',anlage:'A 3.2/5'}}},
  HH:{tb:'hh-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1',aus:'bund-mvvtb'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1'},'bund-mlar':{nr:'A 2.2.1.8',anlage:''},'bund-msysboer':{nr:'A 2.2.1.9',anlage:''},'bund-mluear':{nr:'A 2.2.1.11',anlage:''},'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:''}}},
  // Schleswig-Holstein folgt noch der Ausgabe 2024/1 des Musters; zwei Richtlinien gelten dort in einer älteren Fassung.
  SH:{tb:'sh-vvtb',je:{'bund-mrflfw':{nr:'A 2.2.1.1',anlage:'A 2.2.1.1/1'},'bund-mholzbaurl':{nr:'A 2.2.1.4',anlage:'A 2.2.1.4/1'},'bund-mlar':{nr:'A 2.2.1.8',anlage:''},'bund-msysboer':{nr:'A 2.2.1.9',anlage:''},'bund-mluear':{nr:'A 2.2.1.11',anlage:'',anders:'Eingeführt ist die Fassung vom 11.12.2015; der Text hier enthält auch die Änderung vom 03.09.2020.'},'bund-mindbaurl':{nr:'A 2.2.1.15',anlage:''},'bund-mlueftung':{nr:'A 3.2.6',anlage:''},
    'bund-mschulbaur':{nr:'A 2.2.2.5',anlage:'',anders:'Eingeführt ist die Fassung von April 2009, im Wortlaut unter MSchulbauR HE; der Text hier ist vom 09.09.2025.'},'bund-mhhr':{nr:'A 2.2.2.7',anlage:''}}}});
/* Dieselbe Stelle in der eigenen Fassung des Landes, sonst die des Musters: {v, s}. paare: wo die eigene Fassung anders zählt. */
const eigeneStelle=(v,x,land,da=null)=>{const b=EINGEFUEHRT[land]?.je[v];return b?.eigen&&(!da||da.has(b.eigen))?{v:b.eigen,s:b.paare?.[x]||x}:{v,s:x}};
/* Eine neuere Fassung des Musters, auf die noch keine Ausgabe der MVV TB verweist: In den Ländern gilt weiter die bisherige. */
const NEUER=Object.freeze({'bund-mlar26':'bund-mlar'});
/* Muster der Bauministerkonferenz: zu welcher Sache sie gehören, oder welche Vorschriften mit Wortlaut hier dieselbe regeln. */
const MUSTER=Object.freeze({'bund-mbo':'bauordnung','bund-mbauvorlv':'vorlagen','bund-mgarvo':'garagen','bund-mvstaettvo':'versammlung','bund-mvkvo':'verkauf','bund-mbevo':'beherbergung','bund-mhhr':'hochhaus','bund-mschulbaur':'schulen','bund-mvvtb':'technik','bund-mvvtb26':'technik','bund-mfeuv':['by-feuv','nw-feuvo','bb-feuv','sn-feuvo'],'bund-meltbauvo':['by-eltbauv','nw-sbauvo','bb-eltbauv'],'bund-mwr':[],'bund-mdba':['rp-dba'],'bund-mlar26':[]});
// Die Technischen Baubestimmungen gibt es in zwei Ausgaben: Welche ein Land übernimmt, steht in TB.
const AUSGABE=Object.freeze({'bund-mvvtb':'2025/1','bund-mvvtb26':'2026/1'});
/* Richtlinien eines Landes, die als Anhang seiner Technischen Baubestimmungen eingeführt sind. */
const ANHANG=Object.freeze({'he-hber':'HE 8','he-hvkr':'HE 9','he-hvstaettr':'HE 10','he-mschulbaur':'HE 11','he-hhhr':'HE 12'});
const schluessel=x=>s(x).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/* Was eine Richtlinie oder ein Muster in einem Land gilt; null: Es ist ein Gesetz.
     {art:'eingefuehrt', land, tb, nr, stelle, anlage, anlageStelle, dort, dortStelle, anders}   mit Nummer, Anlage und Anhang der Technischen Baubestimmungen
     {art:'eigene', land, tb, nr, stelle, v}                                  das Land führt statt des Musters seine eigene Fassung v ein
     durch statt nr: nicht über die Technischen Baubestimmungen eingeführt, sondern mit diesem Erlass; neuer: Das Muster gibt es in einer neueren Fassung
     {art:'neuer', land, v}                                                   die neuere Fassung selbst; im Land gilt noch v
     {art:'richtlinie', land, tb:{kuerzel, url}, fundstelle, ausgabe, dann}    eingeführt über die Technischen Baubestimmungen des Landes; dort steht die Fassung
     {art:'anhang', land, tb, anhang, fundstelle}                              Richtlinie des Landes selbst, Anhang seiner Technischen Baubestimmungen
     {art:'muster', land, eigene:{v}|{kuerzel, titel, url}|null, angewandt}    gilt nur, wenn das Land es übernimmt */
function rolle(v,land,da=null,heute=heuteHier()){
  if(NEUER[v])return {art:'neuer',land,v:EINGEFUEHRT[land]?.je[NEUER[v]]?.eigen||NEUER[v]};
  const neuer=Object.keys(NEUER).find(x=>NEUER[x]===v&&(!da||da.has(x)))||'';
  const eigen=art=>{const e=art&&eintrag(land,art,da);return e&&(e.v||e.kuerzel)?e:null};
  // Die Richtlinie eines Landes gilt dort, gleich welches Land gerade gewählt ist.
  const wo=s(v).startsWith('bund-')?land:s(v).slice(0,2).toUpperCase(),ein=EINGEFUEHRT[wo],b=ein?.je[v],stelle=x=>ein.tb+':'+schluessel(x);
  const nr=b?.nr||'',ort={land:wo,tb:ein?.tb,nr,stelle:nr?stelle(nr.replace(/\.\d+$/,'')):'',...(b?.durch?{durch:b.durch}:{})};
  if(b)return b.eigen?{art:'eigene',...ort,v:b.eigen}:{art:'eingefuehrt',...ort,...(neuer&&!b.anders?{neuer}:{}),anlage:b.anlage||'',anlageStelle:b.anlage?(b.aus?b.aus+':'+schluessel('anlage-'+b.anlage):stelle('anlage-'+b.anlage)):'',...(b.aus?{anlageAus:b.aus}:{}),dort:b.dort||'',dortStelle:b.dort?stelle('anhang-'+b.dort):'',anders:b.anders||''};
  if(MUSTER[v]!==undefined){
    const m=MUSTER[v],e=Array.isArray(m)?((x=>x?{v:x,teil:''}:null)(m.find(x=>x.startsWith(s(land).toLowerCase()+'-')&&(!da||da.has(x))))):eigen(m);
    return {art:'muster',land,eigene:e&&e.v!==v?e:null,angewandt:e?.v===v,...(AUSGABE[v]&&e?tbStand(land,heute):{})};
  }
  if(ANHANG[v]){const l=v.slice(0,2).toUpperCase(),e=eintrag(l,'technik',da);return {art:'anhang',land:l,tb:e&&(e.v||e.kuerzel)?e:null,anhang:ANHANG[v],fundstelle:TB[l]?.[0]||''}}
  if(!Object.values(EINGEFUEHRT).some(x=>x.je[v]))return null;
  return {art:'richtlinie',land,tb:eigen('technik'),...tbStand(land,heute),...(neuer?{neuer}:{})};
}
const nachAusgabe=r=>', nach der MVV TB '+r.ausgabe+(r.dann?', ab '+r.dann[0].split('-').reverse().join('.')+' nach '+r.dann[1]:'');
/* Dasselbe als Satz, in Stücken: Text oder [Text, {stelle|gesetz|url}]. koepfe: Map der Vorschriften, für ihre Kürzel. */
function rolleSatz(r,koepfe){
  if(!r)return [];const land=NAMEN[r.land],im=r.land==='SL'?'Im Saarland':'In '+land,k=v=>koepfe?.get?.(v)?.kuerzel||v,ziel=e=>e.v?[k(e.v),{gesetz:e.v+(e.teil?':'+e.teil:'')}]:[e.kuerzel,{url:e.url}];
  const mit=r.durch||['Nr. '+r.nr+' '+k(r.tb),{stelle:r.stelle}],neuer=r.neuer?[' Eine neuere Fassung des Musters, auf die auch die MVV TB 2026/1 noch nicht verweist: ',[k(r.neuer),{gesetz:r.neuer}],'.']:[];
  if(r.art==='neuer')return ['Die neueste Fassung des Musters. Auch die MVV TB 2026/1 verweist noch auf die vorige; '+im.toLowerCase().slice(0,1)+im.slice(1)+' gilt ',[k(r.v),{gesetz:r.v}],'.'];
  if(r.art==='eingefuehrt')return [im+' eingeführt mit ',mit,...(r.anlage?[', angepasst durch ',['Anlage '+r.anlage+(r.anlageAus?' der '+k(r.anlageAus):''),{stelle:r.anlageStelle}]]:[]),...(r.dort?['; abgedruckt in ',['Anhang '+r.dort,{stelle:r.dortStelle}]]:[]),'.',...(r.anders?[' '+r.anders]:[]),...neuer];
  if(r.art==='eigene')return [im+' gilt die eigene Fassung des Landes: ',[k(r.v),{gesetz:r.v}],', eingeführt mit ',mit,'.'];
  if(r.art==='anhang')return [im+' eingeführt als Anhang '+r.anhang,...(r.tb?[' der ',ziel(r.tb)]:[]),...(r.fundstelle?[' ('+r.fundstelle+')']:[]),'.'];
  if(r.art==='richtlinie')return [im+' gilt die Fassung, die das Land mit seinen Technischen Baubestimmungen einführt',...(r.tb?[': ',ziel(r.tb),...(r.fundstelle?[' ('+r.fundstelle+')']:[])]:[]),...(r.ausgabe?[nachAusgabe(r)]:[]),'.',...neuer];
  return r.angewandt?[land+' wendet dieses Muster an, mit den Änderungen in seinen Technischen Baubestimmungen.']:['Ein Muster gilt in keinem Land unmittelbar.',...(r.eigene?[' '+im+' gilt: ',ziel(r.eigene),...(r.ausgabe?[nachAusgabe(r)]:[]),'.']:[])];
}
const esc=x=>s(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rolleHtml=(r,koepfe)=>rolleSatz(r,koepfe).map(x=>typeof x==='string'?esc(x):x[1].url?'<a href="'+esc(x[1].url)+'" target="_blank" rel="noopener">'+esc(x[0])+' ↗</a>':'<button type="button" class="vs-link" '+(x[1].stelle?'data-stelle="'+esc(x[1].stelle.replace(':',' '))+'"':'data-gesetz="'+esc(x[1].gesetz)+'"')+'>'+esc(x[0])+'</button>').join('');
const rolleText=(r,koepfe)=>rolleSatz(r,koepfe).map(x=>typeof x==='string'?x:x[0]).join('');
/* Welche Muster einem Land helfen, weil das Office dessen eigene Vorschrift nicht im Wortlaut hat (oder weil es das Muster selbst anwendet). */
const musterFuer=(land,da=null)=>new Set(Object.keys(MUSTER).filter(v=>{const r=rolle(v,land,da);return r.angewandt||r.art!=='eigene'&&r.art!=='neuer'&&!r.eigene?.v&&!/-(?:mwr|mdba)$/.test(v)&&(!AUSGABE[v]||AUSGABE[v]===tbStand(land).ausgabe)}));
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
return Object.freeze({NAMEN,wen,PORTAL,ARTEN,LAENDER,PAARE,TB,AUSGABE,tbStand,EINGEFUEHRT,ANHANG,MUSTER,NEUER,eigeneStelle,rolle,rolleHtml,rolleText,musterFuer,paar,eintrag,geschwister,landZu,landAus});
});
