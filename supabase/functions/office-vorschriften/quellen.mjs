// TBA Office · Welche Vorschriften das Office im Wortlaut hat und woher sie kommen (25.12.2026, Claude).
//   art 'byrecht'  Bürgerservice BAYERN.RECHT: https://www.gesetze-bayern.de/Content/Zip/<quelle> (Zip mit XML, täglich neu gebaut;
//                  die Staatsregierung gibt Texte und Anlagen ausdrücklich zur Weiterverwendung frei)
//   art 'bund'     Bundesrecht als Markdown, jede Nacht aus gesetze-im-internet.de abgezogen (raw.githubusercontent.com);
//                  das Portal selbst antwortet weder Supabase noch den Prüfläufen
//   art 'land'     Brandenburg und Nordrhein-Westfalen aus demselben Abzug, jede Nacht aus BRAVORS und RECHT.NRW
//   art 'revosax'  Sachsen: die Seite des Portals selbst, https://www.revosax.sachsen.de/vorschrift/<quelle>
//   art 'datei'    einmal aus dem Gesetzblatt gelesen (scripts/vorschriften), liegt neben dieser Datei
// Die übrigen Länder schließen das automatische Lesen ihres Portals aus: vorschriften-laender.js nennt ihre Gesetze und verlinkt sie.
// Gesetze und Verordnungen sind gemeinfrei (§ 5 Abs. 1 UrhG). Normen (DIN) und VOB/C sind es nicht: Sie stehen nie hier.
// muster: die amtliche Seite eines Artikels, {nr} ist seine Nummer. teil: nur diese Artikel, wenn das Büro vom Gesetz sonst nichts braucht.
// fna: seine Nummer im Fundstellennachweis des Bundes; an ihr erkennt gesetzblatt.mjs, dass eine Nummer des Bundesgesetzblatts es ändert (geprüft am 25.12.2026
//   an der jeweils letzten Änderung). Ohne sie zählt der Name im Titel.
// gruppe: wo es in der Liste steht (FACH in vorschriften-kern.js). Ein neues Gesetz braucht eine Zeile hier und eine in vorschriften-verweis.js.
const by=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'by-'+id,land:'BY',kuerzel,titel,einheit:x.einheit||'§',gruppe,art:'byrecht',quelle,url:'https://www.gesetze-bayern.de/Content/Document/'+quelle,muster:'https://www.gesetze-bayern.de/Content/Document/'+quelle+'-{nr}',...x});
const bund=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'bund-'+id,land:'BUND',kuerzel,titel,einheit:'§',gruppe,art:'bund',quelle,url:'https://www.gesetze-im-internet.de/'+quelle+'/',muster:'https://www.gesetze-im-internet.de/'+quelle+'/__{nr}.html',...x});
// quelle: der Pfad im Abzug. Die Nummer am Ende führt in Nordrhein-Westfalen immer zur geltenden Fassung.
const nw=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'nw-'+id,land:'NW',kuerzel,titel,einheit:'§',gruppe,art:'land',quelle,url:'https://recht.nrw.de/taxonomy/term/'+quelle.replace(/^.*-|\.md$/g,''),muster:'',...x});
const bb=(id,quelle,seite,kuerzel,titel,gruppe)=>({id:'bb-'+id,land:'BB',kuerzel,titel,einheit:'§',gruppe,art:'land',quelle:quelle+'.md',url:'https://bravors.brandenburg.de/'+seite,muster:''});
const sn=(id,quelle,kuerzel,titel,gruppe)=>({id:'sn-'+id,land:'SN',kuerzel,titel,einheit:'§',gruppe,art:'revosax',quelle:String(quelle),url:'https://www.revosax.sachsen.de/vorschrift/'+quelle,muster:'https://www.revosax.sachsen.de/vorschrift/'+quelle+'#p{nr}'});

export const VORSCHRIFTEN=Object.freeze([
  bund('baugb','bbaug','BauGB','Baugesetzbuch','planung',{fna:'213-1'}),
  bund('baunvo','baunvo','BauNVO','Baunutzungsverordnung','planung',{fna:'213-1-2'}),
  bund('planzv','planzv_90','PlanZV','Planzeichenverordnung','planung',{fna:'213-1-6'}),
  bund('rog','rog_2008','ROG','Raumordnungsgesetz','planung',{fna:'2301-2'}),
  by('baybo','BayBO','BayBO','Bayerische Bauordnung','bauordnung',{einheit:'Art.'}),
  by('bauvorlv','BayBauVorlV2008','BauVorlV','Bauvorlagenverordnung','bauordnung'),
  by('vwvfg','BayVwVfG','BayVwVfG','Bayerisches Verwaltungsverfahrensgesetz (Genehmigungsfiktion: Art. 42a)','bauordnung',{einheit:'Art.',teil:'42a'}),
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
  by('avpflewoqg','BayAVPfleWoqG','AVPfleWoqG','Ausführungsverordnung zum Pflege- und Wohnqualitätsgesetz (bauliche Mindestanforderungen: Teil 1)','pflege'),
  by('agbgb','BayAGBGB','AGBGB','Gesetz zur Ausführung des Bürgerlichen Gesetzbuchs (Nachbarrecht: Art. 43 bis 54)','nachbar',{einheit:'Art.'}),
  by('dschg','BayDSchG','BayDSchG','Bayerisches Denkmalschutzgesetz','denkmal',{einheit:'Art.'}),
  by('natschg','BayNatSchG','BayNatSchG','Bayerisches Naturschutzgesetz','umwelt',{einheit:'Art.'}),
  by('wg','BayWG','BayWG','Bayerisches Wassergesetz','umwelt',{einheit:'Art.'}),
  by('strwg','BayStrWG','BayStrWG','Bayerisches Straßen- und Wegegesetz','umwelt',{einheit:'Art.'}),
  {id:'bw-lbo',land:'BW',kuerzel:'LBO',titel:'Landesbauordnung für Baden-Württemberg',einheit:'§',gruppe:'bauordnung',art:'datei',quelle:'bw-lbo.json',url:'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2026/GBl2026044.pdf',muster:'',
    giltAb:'2026-03-16',stand:'Neufassung vom 16. März 2026 (GBl. 2026 Nr. 44 vom 15. April 2026)'},
  nw('bauo','32/nw-32203.md','BauO NRW','Landesbauordnung 2018','bauordnung'),
  nw('baupruefvo','27/nw-27719.md','BauPrüfVO','Verordnung über bautechnische Prüfungen (Bauvorlagen)','bauordnung'),
  nw('pruefvo','29/nw-29993.md','PrüfVO NRW','Prüfverordnung (technische Anlagen, wiederkehrende Prüfungen)','bauordnung'),
  nw('stellplatzvo','01/nw-01072022-verordnung-ueber-notwendige-stellplaetze-fuer-kraftfahrzeuge-und.md','StellplatzVO NRW','Stellplatzverordnung','bauordnung',{url:'https://recht.nrw.de/lrgv/rechtsverordnung/01072022-verordnung-ueber-notwendige-stellplaetze-fuer-kraftfahrzeuge-und'}),
  nw('feuvo','32/nw-32303.md','FeuVO NRW','Feuerungsverordnung','bauordnung'),
  nw('sbauvo','31/nw-31721.md','SBauVO','Sonderbauverordnung (Versammlung, Beherbergung, Verkauf, Hochhäuser, Garagen, elektrische Betriebsräume)','sonderbau'),
  nw('sanvo','34/nw-34102.md','SAN-VO NRW','Solaranlagen-Verordnung','energie'),
  nw('wtg','31/nw-31146.md','WTG','Wohn- und Teilhabegesetz','pflege'),
  nw('wtgdvo','31/nw-31159.md','WTG DVO','Verordnung zur Durchführung des Wohn- und Teilhabegesetzes (bauliche Anforderungen)','pflege'),
  nw('nachbg','26/nw-26658.md','NachbG NRW','Nachbarrechtsgesetz','nachbar'),
  nw('dschg','33/nw-33502.md','DSchG NRW','Denkmalschutzgesetz','denkmal'),
  bb('bbgbo','24/bb-240062','gesetze/bbgbo_2016','BbgBO','Brandenburgische Bauordnung','bauordnung'),
  bb('bauvorlv','24/bb-241474','verordnungen/bbgbauvorlv','BbgBauVorlV','Brandenburgische Bauvorlagenverordnung','bauordnung'),
  bb('sgpruefv','21/bb-212241','verordnungen/bbgsgpruefv','BbgSGPrüfV','Verordnung über die wiederkehrende Prüfung sicherheitstechnischer Gebäudeausrüstungen','bauordnung'),
  bb('gstv','26/bb-261812','verordnungen/bbggstv','BbgGStV','Brandenburgische Garagen- und Stellplatzverordnung','bauordnung'),
  bb('feuv','21/bb-212515','verordnungen/bbgfeuv','BbgFeuV','Brandenburgische Feuerungsverordnung','bauordnung'),
  bb('eltbauv','21/bb-212962','verordnungen/bbgeltbauv','BbgEltBauV','Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','bauordnung'),
  bb('vstaettv','24/bb-243733','verordnungen/bbgvstaettv','BbgVStättV','Brandenburgische Versammlungsstättenverordnung','sonderbau'),
  bb('vbauv','24/bb-243357','verordnungen/bbgvbauv','BbgVBauV','Brandenburgische Verkaufsstättenverordnung','sonderbau'),
  bb('bebauv','24/bb-243234','verordnungen/bbgbebauv','BbgBeBauV','Brandenburgische Beherbergungsstättenverordnung','sonderbau'),
  bb('kpbauv','21/bb-212240','de/verordnungen-212240','BbgKPBauV','Brandenburgische Krankenhaus- und Pflegeheim-Bauverordnung','sonderbau'),
  bb('pbwog','21/bb-212541','gesetze/bbgpbwog','BbgPBWoG','Brandenburgisches Pflege- und Betreuungswohngesetz','pflege'),
  bb('nrg','21/bb-212898','de/gesetze-212898','BbgNRG','Brandenburgisches Nachbarrechtsgesetz','nachbar'),
  bb('dschg','21/bb-211719','gesetze/bbgdschg','BbgDSchG','Brandenburgisches Denkmalschutzgesetz','denkmal'),
  sn('saechsbo',1779,'SächsBO','Sächsische Bauordnung','bauordnung'),
  sn('dvosaechsbo',2089,'DVOSächsBO','Durchführungsverordnung zur Sächsischen Bauordnung (Bauvorlagen, Prüfingenieure)','bauordnung'),
  sn('techpruefvo',4130,'SächsTechPrüfVO','Sächsische Technische Prüfverordnung','bauordnung'),
  sn('garstellplvo',12067,'SächsGarStellplVO','Sächsische Garagen- und Stellplatzverordnung','bauordnung'),
  sn('feuvo',9613,'SächsFeuVO','Sächsische Feuerungsverordnung','bauordnung'),
  sn('vstaettvo',2111,'SächsVStättVO','Sächsische Versammlungsstättenverordnung','sonderbau'),
  sn('wtg',20766,'SächsWTG','Sächsisches Wohnteilhabegesetz','pflege'),
  sn('wtvo',21127,'SächsWTVO','Verordnung zur Durchführung des Sächsischen Wohnteilhabegesetzes','pflege'),
  sn('nrg',20110,'SächsNRG','Sächsisches Nachbarrechtsgesetz','nachbar'),
  sn('dschg',5198,'SächsDSchG','Sächsisches Denkmalschutzgesetz','denkmal'),
  bund('gmodg','geg','GModG','Gebäudemodernisierungsgesetz (bis 2026 Gebäudeenergiegesetz, GEG)','energie',{fna:'754-30'}),
  bund('geig','geig','GEIG','Gebäude-Elektromobilitätsinfrastruktur-Gesetz','energie',{fna:'752-11'}),
  bund('bnatschg','bnatschg_2009','BNatSchG','Bundesnaturschutzgesetz','umwelt',{fna:'791-9'}),
  bund('whg','whg_2009','WHG','Wasserhaushaltsgesetz','umwelt',{fna:'753-13'}),
  bund('bbodschg','bbodschg','BBodSchG','Bundes-Bodenschutzgesetz','umwelt',{fna:'2129-32'}),
  bund('bimschg','bimschg','BImSchG','Bundes-Immissionsschutzgesetz','umwelt',{fna:'2129-8'}),
  bund('uvpg','uvpg','UVPG','Gesetz über die Umweltverträglichkeitsprüfung','umwelt',{fna:'2129-20'}),
  bund('woflv','woflv','WoFlV','Wohnflächenverordnung','wohnen'),
  bund('weg','woeigg','WEG','Wohnungseigentumsgesetz','wohnen',{fna:'403-1'}),
  bund('erbbaurg','erbbauv','ErbbauRG','Erbbaurechtsgesetz','wohnen',{fna:'403-6'}),
  bund('arbstaettv','arbst_ttv_2004','ArbStättV','Arbeitsstättenverordnung','arbeit',{fna:'7108-35'}),
  bund('baustellv','baustellv','BaustellV','Baustellenverordnung','arbeit',{fna:'805-3-5'}),
  bund('bgb','bgb','BGB','Bürgerliches Gesetzbuch (Nachbarrecht und Dienstbarkeiten: §§ 903 bis 924, 1004, 1018 bis 1029, 1090 bis 1093; Bauvertrag: §§ 631 bis 650v)','vertrag',{teil:'631-650v,903-924,1004,1018-1029,1090-1093',fna:'400-2'}),
  bund('hoai','hoai_2013','HOAI','Honorarordnung für Architekten und Ingenieure','vertrag',{fna:'402-24-8-2-3'}),
  bund('vgv','vgv_2016','VgV','Vergabeverordnung','vergabe',{fna:'703-5-5'}),
  bund('gwb','gwb','GWB','Gesetz gegen Wettbewerbsbeschränkungen (Vergabe öffentlicher Aufträge: §§ 97 bis 184)','vergabe',{teil:'97-184',fna:'703-5'})
].map((v,i)=>Object.freeze({teil:'',...v,sortierung:(i+1)*10})));
