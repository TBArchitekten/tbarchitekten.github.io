// TBA Office · Welche Vorschriften das Office im Wortlaut hat und woher sie kommen (25.12.2026, Claude).
//   art 'byrecht'  Bürgerservice BAYERN.RECHT: https://www.gesetze-bayern.de/Content/Zip/<quelle> (Zip mit XML, täglich neu gebaut;
//                  die Staatsregierung gibt Texte und Anlagen ausdrücklich zur Weiterverwendung frei)
//   art 'bund'     Bundesrecht als Markdown, jede Nacht aus gesetze-im-internet.de abgezogen (raw.githubusercontent.com);
//                  das Portal selbst antwortet weder Supabase noch den Prüfläufen
//   art 'datei'    einmal aus dem Gesetzblatt gelesen (scripts/vorschriften), liegt neben dieser Datei
// Gesetze und Verordnungen sind gemeinfrei (§ 5 Abs. 1 UrhG). Normen (DIN) und VOB/C sind es nicht: Sie stehen nie hier.
// muster: die amtliche Seite eines Artikels, {nr} ist seine Nummer. teil: nur diese Artikel, wenn das Büro vom Gesetz sonst nichts braucht.
// fna: seine Nummer im Fundstellennachweis des Bundes; an ihr erkennt gesetzblatt.mjs, dass eine Nummer des Bundesgesetzblatts es ändert (geprüft am 25.12.2026
//   an der jeweils letzten Änderung). Ohne sie zählt der Name im Titel.
// Ein neues Gesetz braucht nur eine Zeile.
const by=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'by-'+id,land:'BY',kuerzel,titel,einheit:x.einheit||'§',gruppe,art:'byrecht',quelle,url:'https://www.gesetze-bayern.de/Content/Document/'+quelle,muster:'https://www.gesetze-bayern.de/Content/Document/'+quelle+'-{nr}',...x});
const bund=(id,quelle,kuerzel,titel,gruppe,x={})=>({id:'bund-'+id,land:'BUND',kuerzel,titel,einheit:'§',gruppe,art:'bund',quelle,url:'https://www.gesetze-im-internet.de/'+quelle+'/',muster:'https://www.gesetze-im-internet.de/'+quelle+'/__{nr}.html',...x});

export const VORSCHRIFTEN=Object.freeze([
  bund('baugb','bbaug','BauGB','Baugesetzbuch','planung',{fna:'213-1'}),
  bund('baunvo','baunvo','BauNVO','Baunutzungsverordnung','planung',{fna:'213-1-2'}),
  bund('planzv','planzv_90','PlanZV','Planzeichenverordnung','planung',{fna:'213-1-6'}),
  by('baybo','BayBO','BayBO','Bayerische Bauordnung','bauordnung',{einheit:'Art.'}),
  by('bauvorlv','BayBauVorlV2008','BauVorlV','Bauvorlagenverordnung','bauordnung'),
  by('vwvfg','BayVwVfG','BayVwVfG','Bayerisches Verwaltungsverfahrensgesetz (Genehmigungsfiktion: Art. 42a)','bauordnung',{einheit:'Art.',teil:'42a'}),
  by('pruefvbau','BayPruefVBau','PrüfVBau','Verordnung über die Prüfingenieure, Prüfämter und Prüfsachverständigen im Bauwesen','bauordnung'),
  by('sprfv','BaySPruefV','SPrüfV','Sicherheitsanlagen-Prüfverordnung','bauordnung'),
  by('gastellv','BayGaV','GaStellV','Garagen- und Stellplatzverordnung','bauordnung'),
  by('feuv','BayFeuV2008','FeuV','Feuerungsverordnung','bauordnung'),
  by('eltbauv','BayEltBauV','EltBauV','Verordnung über den Bau von Betriebsräumen für elektrische Anlagen','bauordnung'),
  by('vstaettv','BayVStaettV','VStättV','Versammlungsstättenverordnung','sonderbau'),
  by('bstaettv','BayBStaettV','BStättV','Beherbergungsstättenverordnung','sonderbau'),
  by('vkv','BayVkV','VkV','Verkaufsstättenverordnung','sonderbau'),
  by('schulbauv','BaySchulBauV','SchulbauV','Schulbauverordnung','sonderbau'),
  by('agbgb','BayAGBGB','AGBGB','Gesetz zur Ausführung des Bürgerlichen Gesetzbuchs (Nachbarrecht: Art. 43 bis 54)','grundstueck',{einheit:'Art.'}),
  by('dschg','BayDSchG','BayDSchG','Bayerisches Denkmalschutzgesetz','grundstueck',{einheit:'Art.'}),
  by('natschg','BayNatSchG','BayNatSchG','Bayerisches Naturschutzgesetz','grundstueck',{einheit:'Art.'}),
  by('bgg','BayBGG','BayBGG','Bayerisches Behindertengleichstellungsgesetz','bauordnung',{einheit:'Art.'}),
  {id:'bw-lbo',land:'BW',kuerzel:'LBO',titel:'Landesbauordnung für Baden-Württemberg',einheit:'§',gruppe:'bauordnung',art:'datei',quelle:'bw-lbo.json',url:'https://www.landtag-bw.de/files/live/sites/LTBW/files/dokumente/gesetzblaetter/2026/GBl2026044.pdf',muster:'',
    giltAb:'2026-03-16',stand:'Neufassung vom 16. März 2026 (GBl. 2026 Nr. 44 vom 15. April 2026)'},
  bund('gmodg','geg','GModG','Gebäudemodernisierungsgesetz (bis 2026 Gebäudeenergiegesetz, GEG)','energie',{fna:'754-30'}),
  bund('geig','geig','GEIG','Gebäude-Elektromobilitätsinfrastruktur-Gesetz','energie',{fna:'752-11'}),
  bund('bnatschg','bnatschg_2009','BNatSchG','Bundesnaturschutzgesetz','grundstueck',{fna:'791-9'}),
  bund('whg','whg_2009','WHG','Wasserhaushaltsgesetz','grundstueck',{fna:'753-13'}),
  bund('woflv','woflv','WoFlV','Wohnflächenverordnung','nutzung'),
  bund('weg','woeigg','WEG','Wohnungseigentumsgesetz','nutzung',{fna:'403-1'}),
  bund('arbstaettv','arbst_ttv_2004','ArbStättV','Arbeitsstättenverordnung','nutzung',{fna:'7108-35'}),
  bund('baustellv','baustellv','BaustellV','Baustellenverordnung','ausfuehrung',{fna:'805-3-5'}),
  bund('bgb','bgb','BGB','Bürgerliches Gesetzbuch (Werk-, Bau-, Architekten- und Bauträgervertrag: §§ 631 bis 650v)','vertrag',{teil:'631-650v',fna:'400-2'}),
  bund('hoai','hoai_2013','HOAI','Honorarordnung für Architekten und Ingenieure','vertrag',{fna:'402-24-8-2-3'}),
  bund('vgv','vgv_2016','VgV','Vergabeverordnung','vertrag',{fna:'703-5-5'})
].map((v,i)=>Object.freeze({teil:'',...v,sortierung:(i+1)*10})));
