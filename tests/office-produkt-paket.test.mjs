// Produktbibliothek: ein ganzes Paket aufnehmen (30.12.2026). Geprüft ohne Netz und ohne Browser, mit erfundenen Firmen:
// - die Tabelle, wie sie wirklich ankommt: anderer Trenner, andere Spaltennamen, Markdown, Windows-Zeichen, fehlende Nummern;
// - Preise, Daten, Einheiten und Adressen, wie Menschen und Assistenten sie hinschreiben; «nicht gefunden» ist keine Angabe;
// - was eine Datei wirklich ist (eine Fehlerseite, die «.pdf» heißt), und zu welchem Produkt sie gehört;
// - aus dem Datenblatt nur das gesuchte Produkt; beschreibt es ein anderes, sagt die Karte es, und das PDF bleibt draußen;
// - der Herstellerkatalog behält, was darin steht;
// - die Leistung eines Heizkörpers bei niedriger Vorlauftemperatur.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const P=require('../produktbibliothek-paket.js'),H=require('../heizleistung.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const b=(...t)=>new Uint8Array(Buffer.concat(t.map(x=>Buffer.isBuffer(x)?x:Buffer.from(x,'latin1'))));
const KOPF='Nr; Name; Hersteller; Produktseite; Preis; Einheit; Preis gilt für; Preis Stand; Preisquelle; Kontakt; Adresse; Telefon; E-Mail; Website; Hinweis';

test('Tabelle: die verlangten Spalten, Zeile für Zeile',()=>{
  const z=P.tabelle('\ufeff'+KOPF+'\r\n'+
    '1; Lamella Plan 180; Wärmewerk; https://waermewerk.invalid/lamella; 1.045,00 netto; Stück; 1800 × 500 mm; 2026-10; https://waermewerk.invalid/preisliste.pdf; Wärmewerk Vertrieb Süd; Musterweg 3, 80000 München; +49 89 000000; info@waermewerk.invalid; www.waermewerk.invalid; \r\n'+
    '2; Rohr Nr. 7; Wärmewerk; ; 890 brutto; ; ; ; ; ; ; ; ; ; unsicher; im Reel nur kurz zu sehen\r\n'+
    '\r\n3; Kugel; "Studio ""Licht""; Köln"; nicht gefunden; auf Anfrage; -; ; ; k. A.; n/a; ; ; ; ; \r\n');
  assert.equal(z.length,3);
  assert.deepEqual({...z[0],kontakt:undefined},{nr:1,name:'Lamella Plan 180',zusatz:'',hersteller:'Wärmewerk',kategorie:'',seite:'https://waermewerk.invalid/lamella',
    preis:{betrag:1045,bis:null,ab:false,mwst:'netto'},einheit:'St',gilt:'1800 × 500 mm',stand:'2026-10-01',quelle:'https://waermewerk.invalid/preisliste.pdf',kontakt:undefined,uvp:false,hinweis:'',gesucht:false,unsicher:false});
  assert.deepEqual(z[0].kontakt,{ansprechpartner:'Wärmewerk Vertrieb Süd',adresse:'Musterweg 3, 80000 München',telefon:'+49 89 000000',email:'info@waermewerk.invalid',website:'https://www.waermewerk.invalid/'});
  // Ein Trenner im letzten Feld gehört zum Text.
  assert.equal(z[1].hinweis,'unsicher; im Reel nur kurz zu sehen');assert.equal(z[1].unsicher,true);assert.equal(z[1].preis.mwst,'brutto');
  assert.deepEqual([z[2].hersteller,z[2].seite,z[2].preis,z[2].kontakt.ansprechpartner,z[2].kontakt.adresse],['Studio "Licht"; Köln','',null,'','']);
});

test('Tabelle: anders getrennt, anders benannt, als Markdown, mit Windows-Zeichen, ohne oder mit doppelten Nummern',()=>{
  const komma=P.tabelle('Nombre,Hersteller,Precio,Enlace\n"Lampe, klein",Lichtwerk,"1.200,50 € inkl. MwSt.",https://licht.invalid/l\n');
  assert.deepEqual([komma[0].nr,komma[0].name,komma[0].hersteller,komma[0].preis.betrag,komma[0].preis.mwst,komma[0].seite],[1,'Lampe, klein','Lichtwerk',1200.5,'brutto','https://licht.invalid/l']);
  const tab=P.tabelle('Produkt\tMarke\tPreis (netto)\nBank\tHolzwerk\t450\n');
  assert.deepEqual([tab[0].name,tab[0].hersteller,tab[0].preis.betrag],['Bank','Holzwerk',450]);
  const md=P.tabelle('# Produkte\n\n| Nr | Name | Hersteller | Preis |\n|---|:---:|---|---|\n| 4 | Griff Oval | Beschlag AG | 85 € netto |\n| 7 | Griff Rund | Beschlag AG | |\n');
  assert.deepEqual(md.map(x=>[x.nr,x.name,x.hersteller,x.preis?.betrag??null]),[[4,'Griff Oval','Beschlag AG',85],[7,'Griff Rund','Beschlag AG',null]]);
  // Excel unter Windows: ö ist ein Byte.
  const win=P.tabelle(new Uint8Array(Buffer.from('Nr;Name;Hersteller\n1;Heizk\u00f6rper;W\u00e4rmewerk\n','latin1')));
  assert.deepEqual([win[0].name,win[0].hersteller],['Heizkörper','Wärmewerk']);
  const doppelt=P.tabelle('Nr;Name;Hersteller\n1;A eins;X\n1;B zwei;X\n;C drei;X\n');
  assert.deepEqual(doppelt.map(x=>x.nr),[1,2,3],'doppelte oder fehlende Nummern: es zählt die Reihenfolge');
  assert.equal(P.tabelle('Ein Text ohne Tabelle.\nMit zwei Zeilen; und einem Semikolon.'),null);
  assert.equal(P.tabelle('Nr;Name;Hersteller\n'),null,'nur ein Kopf ist kein Paket');
  assert.equal(P.tabelle('Nr;Name;Hersteller\n'+Array.from({length:60},(_,i)=>(i+1)+';Teil '+i+';X').join('\n')).length,P.MAX_PRODUKTE);
});

test('Preis: netto, brutto, Spanne, fremde Währung; die Bibliothek führt netto',()=>{
  const p=t=>{const x=P.preisAus(t);return x&&(x.fremd||[x.betrag,x.mwst,x.bis,x.ab])};
  assert.deepEqual(p('1.045,00 € netto'),[1045,'netto',null,false]);
  assert.deepEqual(p('1045.00 brutto (inkl. 19 % MwSt.)'),[1045,'brutto',null,false],'19 % ist kein Preis');
  assert.deepEqual(p('119,00 € brutto / 100,00 € netto'),[100,'netto',null,false]);
  assert.deepEqual(p('890–1.200 €'),[890,'',1200,false]);
  assert.deepEqual(p('ab 1.200 € zzgl. MwSt.'),[1200,'netto',null,true]);
  assert.deepEqual(p('12,500 €'),[12500,'',null,false]);
  assert.deepEqual(p('1 045,50'),[1045.5,'',null,false]);
  assert.equal(p('CHF 890.–'),'CHF');assert.deepEqual(p('890 € (CHF 910)'),[890,'',null,false]);
  for(const t of ['auf Anfrage','','nicht gefunden','–'])assert.equal(p(t),null,t);
  assert.equal(P.nettoVon(1190,'brutto'),1000);assert.equal(P.nettoVon(99.99,'brutto'),84.03);assert.equal(P.nettoVon(1045,'netto'),1045);
  assert.deepEqual(['m²','qm','pro Stück','€/m²','lfm','Set','','Eimer'].map(P.einheitAus),['m²','m²','St','m²','m','St','','']);
  assert.deepEqual(['30.12.2026','2026-12','12/2026','Dez. 2026','diciembre de 2026','Preisliste 2026/27','2026-13-01','bald'].map(P.standAus),
    ['2026-12-30','2026-12-01','2026-12-01','2026-12-01','2026-12-01','2026-01-01','2026-01-01',null]);
  assert.deepEqual(['www.firma.invalid/x','[Link](https://a.invalid/b)','http://a.invalid/b?c=1','https://a.invalid/x).','javascript:alert(1)','https://u:p@a.invalid/','nicht gefunden'].map(P.adresse),
    ['https://www.firma.invalid/x','https://a.invalid/b','https://a.invalid/b?c=1','https://a.invalid/x','','','']);
});

test('Datei: Es zählt, was darin ist, nicht, wie sie heißt',()=>{
  const jpg=b(Buffer.from([0xff,0xd8,0xff,0xe0]),'JFIF'),webp=b('RIFF\u0010\u0000\u0000\u0000WEBPVP8 '),avif=b('\u0000\u0000\u0000\u001cftypavif');
  assert.deepEqual(P.brauchbar('01_Datenblatt.pdf',b('%PDF-1.7\n')),{typ:'application/pdf',umwandeln:false});
  assert.match(P.brauchbar('01_Datenblatt.pdf',b('\n<!DOCTYPE html><html><title>Access denied</title>')).grund,/kein PDF, sondern eine Webseite/);
  assert.match(P.brauchbar('01_Foto1.jpg',b('<html>')).grund,/Webseite/);
  assert.match(P.brauchbar('01_Datenblatt.pdf',b('abc')).grund,/beschädigt/);
  assert.match(P.brauchbar('leer.pdf',new Uint8Array()).grund,/leer/);
  assert.match(P.brauchbar('zeichnung.dwg',b('AC1032')).grund,/Nur PDF, JPG, PNG oder WebP/);
  assert.equal(P.brauchbar('x.jpg',webp).typ,'image/webp');assert.equal(P.nameZum('01_Foto1.jpg','image/webp'),'01_Foto1.webp');
  assert.equal(P.nameZum('Foto.jpeg','image/jpeg'),'Foto.jpeg');assert.equal(P.nameZum('Foto','image/jpeg'),'Foto.jpg');
  assert.deepEqual(P.brauchbar('x.avif',avif),{typ:'image/avif',umwandeln:true});assert.equal(P.brauchbar('x.jpg',jpg).typ,'image/jpeg');
  assert.deepEqual(['01_Datenblatt.pdf','01_Preisliste_2026.pdf','01_Montageanleitung.pdf','Pflegehinweis.pdf','DoP_123.pdf','01-EPD.pdf','01_LeistungserklärungCE.pdf','Zertifikat.pdf','01.pdf'].map(P.dokumentArt),
    ['datenblatt','preisliste','verlegeanleitung','pflegeanleitung','leistungserklaerung','epd','leistungserklaerung','zertifikat','datenblatt']);
});

test('Nur die Marke gefunden: Die Zeile hat keinen Namen und sagt, was noch zu suchen ist',()=>{
  const l=P.tabelle('Nr;Name;Hersteller;Hinweis\n1;Modell nicht gefunden;Rohrwerk;\n2;Rohrwerk, Modell nicht gefunden;Rohrwerk;siehe Beitrag\n3;;Rohrwerk;Modell nicht gefunden\n4;Serie T;Rohrwerk;Modell angenommen\n5;Modello Uno;Rohrwerk;\n');
  assert.deepEqual(l.map(z=>[z.name,z.gesucht]),[['',true],['',true],['',true],['Serie T',false],['Modello Uno',false]]);
  assert.deepEqual(l.map(z=>P.offen(P.karte(z,[],[]))[0][1]),[P.GESUCHT,P.GESUCHT,P.GESUCHT,P.ANGENOMMEN,'ohne Datenblatt']);
  assert.equal(P.offen(P.karte(l[0],[],[])).length,1,'sonst nichts: Ohne Modell fehlt alles andere von selbst');
});

test('Bild aus dem Beitrag: am Namen zu erkennen, nie mit einem Foto des Herstellers verwechselt',()=>{
  for(const n of ['01_Post.jpg','01_Post2.png','02_Reel_Bild.jpg','3-Instagram.webp','04 Beitrag.jpg','05_Screenshot 2026-12-30.png','06_Bildschirmfoto.png','07_Captura.jpg'])assert.equal(P.istBeitrag(n),true,n);
  for(const n of ['01_Foto1.jpg','02_Foto2_installiert.jpg','03_Poster Edition.jpg','04_Postament.jpg','05_Pin Wandleuchte.jpg','06_Story Regal.jpg','07_Produkt.png'])assert.equal(P.istBeitrag(n),false,n);
});

test('Zuordnen: Nummer im Namen, sonst der Ordner, sonst der Name des Produkts; ohne Tabelle die Nummern allein',()=>{
  const zeilen=P.tabelle('Nr;Name;Hersteller\n1;Lamella Plan;Wärmewerk\n2;Kugelleuchte Mond;Lichtwerk\n12;Griff Oval;Beschlag AG\n');
  const d=(name,ordner='')=>({name,ordner});
  const {zu}=P.zuordnen([d('01_Datenblatt.pdf'),d('1-foto.jpg'),d('12_Foto2.jpg'),d('Datenblatt.pdf','Paket/02_Lichtwerk_Mond'),d('Lichtwerk_Kugelleuchte-Mond.pdf'),d('2026_Preisliste.pdf'),d('75-65-20 Leistung.pdf'),d('Übersicht.pdf')],zeilen);
  assert.deepEqual(zu,[1,1,12,2,2,null,null,null]);
  const ohne=P.zuordnen([d('01_Datenblatt.pdf'),d('01_Foto1.jpg'),d('02_Datenblatt.pdf'),d('02_Foto1.jpg'),d('Foto.jpg','03_Lampe')],null);
  assert.deepEqual(ohne.zeilen.map(z=>[z.nr,z.name]),[[1,''],[2,''],[3,'']]);assert.deepEqual(ohne.zu,[1,1,2,2,3]);
  assert.equal(P.zuordnen([d('Datenblatt GGU.pdf'),d('Preisliste 2026.pdf'),d('1 Foto.jpg')],null),null,'einzelne Unterlagen bleiben einzelne Unterlagen');
  assert.deepEqual(P.zuordnen([],zeilen).zu,[]);
});

const ergebnis=(produkte,art='datenblatt')=>({erkannt:true,dokument_art:art,seiten:4,produkte});
const produkt=(name,mehr={})=>({name,hersteller:'Wärmewerk GmbH',serie:'',kategorie:'heizkoerper',familie:'Heizkörper',beschreibung:'',farbe:'',merkmale:[],fehlend:[],preise:[],bild_seiten:[],...mehr});
const zeile=(mehr={})=>({...P.tabelle(KOPF+'\n1;Lamella Plan;Wärmewerk;https://waermewerk.invalid/l;1.190 brutto;;1800 × 500 mm;2026;;;;;;;')[0],...mehr});

test('Preis: «zzgl. Versand» sagt nichts über die Steuer; das Wort «brutto» oder «netto» entscheidet, sonst die Steuer dahinter',()=>{
  const p=t=>P.preisAus(t).mwst;
  for(const t of ['1.428,00 € brutto (inkl. MwSt., zzgl. Versand)','1368.50 brutto (VAT included)','890 € inkl. 19 %','890 € inkl. MwSt. zzgl. Versand','890 € IVA incluido','890 € inkl. der gesetzlichen Umsatzsteuer'])assert.equal(p(t),'brutto',t);
  for(const t of ['820 netto (ohne MwSt.)','1240 netto (zzgl. gesetzl. MwSt.)','890 € zzgl. 19 % MwSt., inkl. Versand','890 € excl. VAT','890 € + IVA','450 € zuzüglich der gesetzlichen Mehrwertsteuer'])assert.equal(p(t),'netto',t);
  for(const t of ['890 € zzgl. Versand','890 € inkl. Versand','890 € ohne Montage','890 € mit Ventil','1035.30'])assert.equal(p(t),'',t);
  // Steht es über der Spalte, gilt es für alle; was in der Zeile steht, geht vor.
  assert.deepEqual(P.tabelle('Nr;Name;Preis netto\n1;A eins;890\n2;B zwei;1.190 brutto\n').map(z=>z.preis.mwst),['netto','brutto']);
});

// So kam das erste wirkliche Paket an, hier mit erfundenen Firmen.
const ECHT=P.tabelle(KOPF.replace(/; /g,';')+`
01;Stufe;Rohrwerk Radiatori;https://www.rohrwerkradiatori.invalid/en/stufe/;1.428,00 € brutto (inkl. MwSt., zzgl. Versand);Stück;Einzelmodul, H 120 cm;2026-12-30;https://www.badladen.invalid/rohrwerk-stufe;BADLADEN e.K. (Inhaberin: Erika Muster);Hafenstraße 3, 20000 Hamburg, Deutschland;+49 (0)40-70 980 400;kontakt@badladen.invalid;https://www.badladen.invalid;unsicher: Reel nennt nur die Marke, kein Modell,  Stufe als repräsentatives Flaggschiff-Modell gewählt.
02;Serie T;Lamellenhaus IT;https://www.lamellenhaus.invalid/de/serie-t/;690 €;Stück;Preis von (kleinste Ausführung);2026-12-30;https://www.lamellenhaus.invalid/de/serie-t/;Heizstudio Nord (Muster GbR);Am Markt 5, 10000 Berlin, Deutschland;+49 (0)30 51 30 11 11;info@heizstudio.invalid;https://heizstudio.invalid;unsicher
03;Kontur;Polarhaus (Polarhaus Design);https://www.polarhausdesign.invalid/kontur;1.190,00 € brutto (inkl. 19% MwSt., zzgl. Versand);Stück;600 x 600 mm, 577 W (UVP, Verkaufspreis 990,00 €);2026-12-30;https://heizstudio.invalid/kontur.html;Heizstudio Nord (Muster GbR);Am Markt 5, 10000 Berlin, Deutschland;+49 (0)30 51 30 11 11;info@heizstudio.invalid;https://heizstudio.invalid;unsicher
05;Säule (Warmwasserbetrieb);Zentral;https://www.zentral-systeme.invalid/de/saeule;1035.30;EUR/Stück;73,6 x 55 cm (UVP lt. Laden);2026-12-30;https://www.grossladen.invalid/saeule.htm;Zentral Group Deutschland GmbH;Europaweg 10, 70000 Stuttgart, Deutschland;+49 711 586-0;info@zentral-systeme.invalid;https://www.zentral-systeme.invalid;unsicher: Reel ohne exaktes Modell
06;Fläche (ehem. Brise Fläche, jetzt Zentral Fläche);Brise (Zentral Group UK);https://www.zentral-radiators.co.uk/flaeche;;;;2026-12-30;;Zentral Group Deutschland GmbH;Europaweg 10, 70000 Stuttgart, Deutschland;+49 711 586-0;info@zentral-systeme.invalid;https://www.zentral-systeme.invalid;unsicher
08;Relief & Relief Falte;Steinwerk;https://shop.steinwerk.invalid/en/relief;4760 brutto (Tax included);EUR/Stück;220 x 50 cm;2026-12-30;https://shop.steinwerk.invalid/en/relief;Frau Erika Muster (Kontakt für Deutschland und Österreich);;;verkauf@steinwerk.invalid;https://www.steinwerk.invalid/de/revendeurs/;unsicher
`);

test('Ein wirkliches Paket: Der Name steht vor der Klammer, lange Hinweise bleiben ganz',()=>{
  assert.deepEqual(ECHT.map(z=>[z.nr,z.name,z.zusatz,z.hersteller]),[[1,'Stufe','','Rohrwerk Radiatori'],[2,'Serie T','','Lamellenhaus IT'],[3,'Kontur','','Polarhaus'],[5,'Säule','Warmwasserbetrieb','Zentral'],
    [6,'Fläche','ehem. Brise Fläche, jetzt Zentral Fläche','Brise'],[8,'Relief & Relief Falte','','Steinwerk']]);
  assert.deepEqual(ECHT.map(z=>z.preis&&P.nettoVon(z.preis.betrag,z.preis.mwst)),[1200,690,1000,1035.3,null,4000]);assert.deepEqual(ECHT.map(z=>z.preis?.mwst??null),['brutto','','brutto','',null,'brutto']);
  assert.equal(P.tabelle('Nr;Name;Hinweis\n1;A eins;'+'x'.repeat(900)+' Ende\n2;B;\n')[0].hinweis.endsWith('Ende'),true);
  const k=P.karte(ECHT[3],[],[]);assert.equal(k.name,'Säule');assert.equal(k.paket.name,'Säule (Warmwasserbetrieb)');
});

test('Händler oder Hersteller: Der Laden wird nie zur Firma; sein Preis heißt Händlerpreis',()=>{
  const f=Object.fromEntries(P.firmen(ECHT,()=>null).map(x=>[x.firma,Object.fromEntries(x.ergaenzt.map(([k,,w])=>[k,w]))]));
  assert.deepEqual(f['Rohrwerk Radiatori'],{ansprechpartner:'Vertrieb in Deutschland: BADLADEN e.K. (Inhaberin: Erika Muster), Hafenstraße 3, 20000 Hamburg, Tel. +49 (0)40-70 980 400, kontakt@badladen.invalid, badladen.invalid',website:'https://www.rohrwerkradiatori.invalid'});
  assert.deepEqual([f['Lamellenhaus IT'].website,f.Polarhaus.website],['https://www.lamellenhaus.invalid','https://www.polarhausdesign.invalid']);assert.match(f.Polarhaus.ansprechpartner,/^Vertrieb in Deutschland: Heizstudio Nord/);
  // Die eigene Gesellschaft in Deutschland ist die Firma selbst, eine Person ihr Ansprechpartner.
  assert.deepEqual(f.Zentral,{adresse:'Zentral Group Deutschland GmbH, Europaweg 10, 70000 Stuttgart',telefon:'+49 711 586-0',email:'info@zentral-systeme.invalid',website:'https://www.zentral-systeme.invalid'});
  assert.deepEqual(f.Steinwerk,{ansprechpartner:'Frau Erika Muster (Kontakt für Deutschland und Österreich)',email:'verkauf@steinwerk.invalid',website:'https://www.steinwerk.invalid'});
  // Eine andere Marke desselben Konzerns: Verkauft wird über ihn, die Seite bleibt die der Marke.
  assert.match(f.Brise.ansprechpartner,/^Vertrieb in Deutschland: Zentral Group Deutschland GmbH, /);assert.equal(f.Brise.website,'https://www.zentral-radiators.co.uk');
  // Steht dieselbe Domain bei zwei Marken, ist sie von keiner: Hier hat jemand Seiten eines Ladens als Produktseiten genommen.
  const laden=P.firmen(P.tabelle('Nr;Name;Hersteller;Produktseite;Kontakt;Website\n1;A eins;Marke Alpha;https://grossladen.invalid/a;Grossladen GmbH;https://grossladen.invalid\n2;B zwei;Ohrwurm;https://grossladen.invalid/b;Grossladen GmbH;https://grossladen.invalid\n'),()=>null);
  assert.deepEqual(laden.map(x=>x.ergaenzt.map(([k,,w])=>[k,w])),[0,1].map(()=>[['ansprechpartner','Vertrieb in Deutschland: Grossladen GmbH, grossladen.invalid']]));
  const preis=n=>P.karte(ECHT.find(z=>z.nr===n),[],[]);
  assert.deepEqual([1,2,3,5,8].map(n=>preis(n).preise[0].bezug.split(';')[0]),['Händlerpreis','Preis von (kleinste Ausführung)','UVP beim Händler','UVP beim Händler','220 x 50 cm']);
  assert.deepEqual(P.offen(preis(1)).map(x=>x[1]),['Modell nur angenommen','ohne Datenblatt','Händlerpreis','ohne Foto']);assert.deepEqual(P.offen(preis(2)).map(x=>x[1]),['Produkt unsicher','ohne Datenblatt','ohne Foto']);
  const kurz=P.tabelle('Nr;Name;Hinweis\n1;A eins;Modell angenommen\n2;B zwei;\n').map(z=>P.offen(P.karte(z,[],[]))[0][1]);assert.deepEqual(kurz,['Modell nur angenommen','ohne Datenblatt']);
});

test('Datenblatt: kurze Namen, zwei Namen in einem, eine andere Marke desselben Konzerns',()=>{
  const passt=(name,hersteller,p)=>P.waehle({produkte:[].concat(p)},{name,hersteller}).passt;
  assert.equal(passt('Serie T','Lamellenhaus IT',{name:'Serie T [T1M]',hersteller:'Lamellenhaus'}),true);
  assert.equal(passt('Serie T','Lamellenhaus IT',{name:'Serie K',hersteller:'Lamellenhaus'}),false,'eine andere Serie derselben Marke');
  assert.equal(passt('Relief & Relief Falte','Steinwerk',{name:'Relief towel warmer',hersteller:'Steinwerk'}),true);
  assert.equal(passt('Fläche','Brise',{name:'Zentral Fläche',hersteller:'Zentral Group UK Ltd'}),true);
  assert.equal(passt('Säule','Zentral',{name:'Kontur',hersteller:'Polarhaus'}),false);
});

test('Karte: aus einem Katalog nur das gesuchte Produkt, mit Datei und Seite; der Preis der Tabelle steht vorn',()=>{
  const katalog=ergebnis([produkt('Rohrheizkörper Trio'),produkt('Lamella Plan 180',{serie:'Lamella',merkmale:[{feld:'Gewicht',wert:'24 kg',seite:12}],fehlend:['Preis','Nabenabstand']})]);
  const k=P.karte(zeile(),[{name:'01_Datenblatt.pdf',ergebnis:katalog},{name:'01_Foto1.jpg',ergebnis:null}],[0],{fotos:[1]});
  assert.deepEqual([k.name,k.hersteller,k.serie,k.kategorie],['Lamella Plan','Wärmewerk','Lamella','heizkoerper'],'Name wie in der Tabelle, der Rest aus dem Datenblatt');
  assert.deepEqual(k.merkmale,[{feld:'Gewicht',wert:'24 kg',seite:12,datei:0}]);
  assert.deepEqual(k.fehlend,['Nabenabstand'],'der Preis steht in der Tabelle');
  assert.deepEqual({betrag:k.preise[0].betrag,mwst:k.preise[0].mwst,einheit:k.preise[0].einheit,stand:k.preise[0].stand,bezug:k.preise[0].bezug,quelle:k.preise[0].quelle},
    {betrag:1190,mwst:'brutto',einheit:'St',stand:'2026-01-01',bezug:'1800 × 500 mm',quelle:'https://waermewerk.invalid/l'});
  assert.deepEqual(P.offen(k),[]);assert.deepEqual(k.paket.fremde,[]);
  // Derselbe Preis steht netto im Datenblatt: Dort hat er eine Seite, also gilt er dort und zählt nur einmal.
  katalog.produkte[1].preise=[{art:'listenpreis_material',betrag:1000,einheit:'St',stand:null,seite:3,bezug:''}];
  const eins=P.karte(zeile(),[{name:'a.pdf',ergebnis:katalog}],[0]);
  assert.equal(eins.preise.length,1);assert.equal(eins.preise[0].seite,3);
});

test('Karte: Beschreibt das PDF ein anderes Produkt, kommt davon nichts in die Bibliothek, und die Karte sagt es',()=>{
  const falsch=P.karte(zeile(),[{name:'a.pdf',ergebnis:ergebnis([produkt('Konvektor Boden 90',{hersteller:'Andere AG',merkmale:[{feld:'Gewicht',wert:'9 kg',seite:1}]})])}],[0]);
  assert.deepEqual(falsch.merkmale,[]);assert.equal(falsch.name,'Lamella Plan');
  assert.deepEqual(P.offen(falsch)[0],['att','Das PDF beschreibt «Konvektor Boden 90, Andere AG»']);assert.deepEqual(falsch.paket.fremde,[0],'das falsche PDF kommt nicht mit');
  assert.deepEqual(P.offen(P.karte(zeile(),[],[])).map(x=>x[1]),['ohne Datenblatt','ohne Foto']);
  assert.equal(P.offen(P.karte(zeile(),[{name:'a.pdf',ergebnis:null}],[0]))[0][1],'Datenblatt nicht gelesen','es liegt bei, die KI kam nicht dazu');
  const unsicher=P.karte(zeile({unsicher:true}),[{name:'a.pdf',ergebnis:ergebnis([produkt('Lamella Plan')])}],[0]);
  assert.deepEqual(P.offen(unsicher).map(x=>x[1]),['Produkt unsicher','ohne Foto']);
  // Ohne Tabelle kommt der Name aus dem Datenblatt.
  const nummer=P.zuordnen([{name:'01_a.pdf'},{name:'02_a.pdf'}],null).zeilen[0];
  assert.equal(P.karte(nummer,[{name:'01_a.pdf',ergebnis:ergebnis([produkt('Lamella Plan')])}],[0]).name,'Lamella Plan');
  const franken=P.karte(zeile({preis:{fremd:'CHF'}}),[],[]);assert.equal(franken.preise.length,0);assert.ok(P.offen(franken).some(x=>x[1]==='Preis nur in CHF'));
});

test('Seiten: Aus einem dicken Katalog gehen nur die ersten zwei und die mit, die das Produkt nennen',()=>{
  const texte=Array.from({length:180},(_,i)=>({seite:i+1,text:i===120?'Lamella Plan Technische Daten Wärmewerk':'Katalog Seite '+(i+1)}));
  assert.deepEqual(P.seitenWahl(texte,{name:'Lamella Plan',hersteller:'Wärmewerk'}).map(x=>x.seite),[1,2,120,121,122]);
  assert.equal(P.seitenWahl(texte,{name:'Gibt es nicht',hersteller:''}).length,24,'steht der Name nirgends, die ersten Seiten');
  assert.equal(P.seitenWahl(texte.slice(0,8),{name:'x'}).length,8);
});

test('Hersteller: ein Kontakt für alle Produkte der Firma; der Katalog behält, was darin steht',()=>{
  const z=P.tabelle('Nr;Name;Hersteller;Kontakt;Telefon;E-Mail;Website\n1;A eins;Wärmewerk;Vertrieb Süd;089 000000;;waermewerk.invalid\n2;B zwei;Wärmewerk GmbH;;;info@waermewerk.invalid;\n3;C drei;Lichtwerk;;;;\n4;D vier;Neu Haus;;;;\n');
  const katalog=[{id:'k1',firma:'Wärmewerk GmbH',telefon:'+49 89 999999',email:'',website:'https://www.waermewerk.invalid/de/',ansprechpartner:null,adresse:''},{id:'k2',firma:'Lichtwerk',telefon:'1234567'}];
  const f=P.firmen(z,name=>katalog.find(h=>h.firma.toLowerCase().startsWith(name.toLowerCase().split(' ')[0]))||null);
  assert.deepEqual(f.map(x=>[x.imKatalog||x.firma,x.nrn,x.an]),[['Wärmewerk GmbH',[1,2],true],['Lichtwerk',[3],false],['Neu Haus',[4],true]]);
  assert.deepEqual(f[0].ergaenzt.map(x=>[x[0],x[2]]),[['ansprechpartner','Vertrieb Süd'],['email','info@waermewerk.invalid']]);
  assert.deepEqual(f[0].anders.map(x=>[x[0],x[2],x[3]]),[['telefon','+49 89 999999','089 000000']],'die Website ist dieselbe, das Telefon ein anderes');
  assert.equal(f[2].id,null);
});

test('Hersteller: Zwei Marken mit demselben ersten Wort und eigener Website sind zwei Firmen',()=>{
  const z=P.tabelle('Nr;Name;Hersteller;Produktseite;Kontakt;Telefon;Website\n1;Becken;Lichtwerk Bad GmbH;https://www.lichtwerk-bad.invalid/a;Lichtwerk Bad GmbH;+49 221 1234567;https://www.lichtwerk-bad.invalid\n'+
    '2;Ballon;Lichtwerk;https://www.lichtwerk.invalid/b;Lichtwerk;+49 89 7654321;https://www.lichtwerk.invalid\n3;Wolke;Lichtwerk;https://www.lichtwerk.invalid/c;;;\n'),gefragt=[];
  const f=P.firmen(z,(name,website)=>{gefragt.push([name,website]);return null});
  assert.deepEqual(f.map(x=>[x.firma,x.nrn]),[['Lichtwerk Bad GmbH',[1]],['Lichtwerk',[2,3]]]);
  assert.deepEqual(gefragt,[['Lichtwerk Bad GmbH','https://www.lichtwerk-bad.invalid'],['Lichtwerk','https://www.lichtwerk.invalid']]);
});

test('Heizkörper: Leistung bei 55 und 45 °C aus dem, was im Datenblatt steht',()=>{
  const n=(m)=>H.rechne(m),w=x=>x.zeilen.map(z=>z.werte[0].watt);
  // Ein veröffentlichtes Beispiel: 587 W bei 75/65/20 sind 307 W bei 55/45 und 179 W bei 45/35.
  const mit=n([{feld:'Wärmeleistung 75/65/20 °C',wert:'587 W (1800 × 500 mm)'},{feld:'Heizkörperexponent',wert:'n = 1,27'}]);
  assert.deepEqual(w(mit).map((x,i)=>Math.abs(x-[587,307,179][i])<=4),[true,true,true],w(mit).join());
  assert.deepEqual([mit.herkunft,mit.groesse,mit.zeilen[0].werte[0].blatt,mit.zeilen[1].werte[0].blatt],['blatt','1800 × 500 mm',true,false]);
  const zwei=n([{feld:'Wärmeleistung 75/65/20 °C',wert:'587 W'},{feld:'Wärmeleistung 55/45/20 °C',wert:'307 W'}]);
  assert.equal(zwei.herkunft,'zwei');assert.equal(zwei.zeilen[1].werte[0].watt,307);assert.ok(Math.abs(zwei.zeilen[2].werte[0].watt-179)<=5);
  const frei=n([{feld:'Wärmeleistung',wert:'1.045 W bei 75/65/20 °C'}]);assert.deepEqual([frei.herkunft,frei.n,frei.zeilen[0].werte[0].watt],['angenommen',1.3,1045]);
  assert.ok(frei.zeilen[2].werte[1].watt<frei.zeilen[2].werte[0].watt,'im wärmeren Bad gibt er weniger ab');
  for(const m of [[],[{feld:'Leistung',wert:'600 W'}],[{feld:'Wärmeleistung 75/65/20 °C',wert:'auf Anfrage'}],[{feld:'Heizkörperexponent',wert:'1,3'}]])assert.equal(n(m),null);
  assert.equal(n([{feld:'Wärmeleistung 75/65/20 °C',wert:'587 W'},{feld:'Heizkörperexponent',wert:'7'}]).n,1.3,'ein unmöglicher Exponent zählt nicht');
});

test('Die Seite lädt, was sie für ein Paket braucht, und die Kategorie steht überall gleich',()=>{
  const html=read('produktbibliothek.html');
  const reihe=['produktbibliothek-import.js','post-kern.js','produktbibliothek-paket.js','heizleistung.js','produktbibliothek.js'].map(x=>html.indexOf('./'+x+'?v='));
  assert.ok(reihe.every(i=>i>0)&&reihe.every((x,i)=>!i||x>reihe[i-1]),'Reihenfolge der Skripte');
  const liste=/array\[([^\]]+)\]::text\[\]\n\$\$/.exec(read('supabase/migrations/20261230140000_office_produkte_schalter_spiegel.sql'))[1].match(/[a-z_]+/g);
  const von=(p,re)=>[...re.exec(read(p))[1].matchAll(/([a-z_]+)(?=['"]?\s*[:,\]])/g)].map(x=>x[1]).filter(x=>liste.includes(x));
  const aus=(p,re)=>[...new Set(von(p,re))].sort();
  const soll=[...liste].sort();
  assert.ok(['heizkoerper','kamine','spiegel','schalter'].every(k=>soll.includes(k)));
  assert.deepEqual(aus('supabase/functions/office-produkt-ai/core.mjs',/export const KATEGORIEN=Object\.freeze\(\[([^\]]+\])/),soll);
  assert.deepEqual(aus('supabase/functions/office-muster-mcp/office-muster.mjs',/export const KATEGORIEN = \{([^}]+)\}/),soll);
  assert.deepEqual(aus('projektdokumente-zahlen.js',/const KUERZEL=Object\.freeze\(\{([^}]+)\}/),soll);
  for(const p of ['produktbibliothek.js','herstellerkatalog.js']){
    const block=/const KATEGORIEN=\[(\[[\s\S]*?\])\];/.exec(read(p))[1];
    assert.deepEqual([...block.matchAll(/\['([a-z_]+)'/g)].map(x=>x[1]).sort(),soll,p);
  }
  for(const k of soll)assert.match(read('app/app.js'),new RegExp('MUSTER_VORSCHLAG_NAMEN=\\{[^}]*\\b'+k+":'"),k);
});
