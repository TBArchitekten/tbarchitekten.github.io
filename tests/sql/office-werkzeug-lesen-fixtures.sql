-- Erfundenes Office für den Test «Der Assistent liest die Werkzeuge eines Projekts» (20.12.2026, Lücke 2 der Systemkarte).
-- Läuft im CI nur auf der lokalen, frisch migrierten Datenbank, als letzter Schritt (die Zeilen bleiben, damit
-- tests/local/office-werkzeug-lesen.local.mjs sie über die REST-Schnittstelle mit echten Sitzungen lesen kann).
-- Erfundene Personen, Projekte, Firmen und Beträge.
-- A = Projektleitung von WL-1, C = Team von WL-1, B = Mitglied ohne Bezug zu WL-1, D = kein Office-Mitglied.
-- Angelegt wird als postgres mit der Sitzung von A (auth.uid() für die Trigger), ohne RLS.
begin;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
insert into auth.users(id,aud,role,email,instance_id) values
 ('a1000000-0000-4000-8000-0000000000a1','authenticated','authenticated','wl-a@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('b1000000-0000-4000-8000-0000000000b1','authenticated','authenticated','wl-b@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('c1000000-0000-4000-8000-0000000000c1','authenticated','authenticated','wl-c@example.invalid','00000000-0000-0000-0000-000000000000'),
 ('d1000000-0000-4000-8000-0000000000d1','authenticated','authenticated','wl-d@example.invalid','00000000-0000-0000-0000-000000000000');
insert into public.office_members(user_id,email,display_name,role,is_active,must_change_password) values
 ('a1000000-0000-4000-8000-0000000000a1','wl-a@example.invalid','WL Leitung','projektleiter',true,false),
 ('b1000000-0000-4000-8000-0000000000b1','wl-b@example.invalid','WL Fremd','member',true,false),
 ('c1000000-0000-4000-8000-0000000000c1','wl-c@example.invalid','WL Team','member',true,false);
insert into public.office_projects(id,number,name,status,projektleiter_id,created_by) values
 ('e1000000-0000-4000-8000-0000000000e1','WL-1','Werkzeughaus','aktiv','a1000000-0000-4000-8000-0000000000a1','a1000000-0000-4000-8000-0000000000a1'),
 ('e1000000-0000-4000-8000-0000000000e2','WL-2','Werkzeughaus Nord','aktiv','b1000000-0000-4000-8000-0000000000b1','b1000000-0000-4000-8000-0000000000b1');
insert into public.office_project_members(project_id,user_id,added_by) values
 ('e1000000-0000-4000-8000-0000000000e1','c1000000-0000-4000-8000-0000000000c1','a1000000-0000-4000-8000-0000000000a1');

-- Terminplan LPH 5: ein Meilenstein, ein Vorgang in Arbeit, einer offen.
insert into public.office_terminplan_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state) values
 ('f1000000-0000-4000-8000-0000000000a1','e1000000-0000-4000-8000-0000000000e1','t1','WL-1','Werkzeughaus','LPH5','a1000000-0000-4000-8000-0000000000a1',
  '{"project":{"name":"Werkzeughaus LPH 5","start":"2027-01-04","end":"2027-06-14","standDate":"2026-12-16","standLabel":"Vorabzug 01"},
    "groups":[{"id":"g00","wbs":"00","name":"Organisation"},{"id":"g01","wbs":"01","name":"Architektur"},{"id":"g02","wbs":"02","name":"Fachplanung"}],
    "tasks":[{"id":"m00","group":"g00","type":"milestone","name":"M00 · Start","start":"2027-01-04","end":"2027-01-04","status":"Abgeschlossen","progress":100,"dependencies":[]},
     {"id":"t010","group":"g01","type":"task","name":"Ausführungspläne 1:50","owner":"ARC","durationAT":20,"start":"2027-01-15","end":"2027-02-11","status":"In Arbeit","progress":40,"critical":true,"dependencies":[{"pred":"m00","rel":"EA","lagDays":1}]},
     {"id":"t020","group":"g02","type":"task","name":"TWP Schalpläne","owner":"TWP","durationAT":15,"start":"2027-02-19","end":"2027-03-11","status":"Nicht begonnen","progress":0,"dependencies":[{"pred":"t010","rel":"EA","lagDays":0}]}]}');

-- Zwei Karten im Planner: die eine trägt eine andere Frist als ihr Vorgang, die andere dieselbe.
insert into public.isabella_tasks(id,user_id,project_id,title,due_date,metadata) values
 ('f1000000-0000-4000-8000-0000000000c1','a1000000-0000-4000-8000-0000000000a1','e1000000-0000-4000-8000-0000000000e1','Grundrisse zeichnen','2027-02-26','{"office_planner":{"terminplan":{"instance_id":"f1000000-0000-4000-8000-0000000000a1","executes":["t010"],"waits_for":[],"anchor":null}}}'),
 ('f1000000-0000-4000-8000-0000000000c2','a1000000-0000-4000-8000-0000000000a1','e1000000-0000-4000-8000-0000000000e1','Schalpläne prüfen','2027-03-11','{"office_planner":{"terminplan":{"instance_id":"f1000000-0000-4000-8000-0000000000a1","executes":["t020"],"waits_for":[],"anchor":null}}}');

-- Kostenberechnung LPH 3: eine Wand mit Angebotspreis, eine Bekleidung ohne Kennwert.
insert into public.office_kosten_instances(id,project_id,template_version,project_number,project_name,phase,owner_id,state) values
 ('f1000000-0000-4000-8000-0000000000b1','e1000000-0000-4000-8000-0000000000e1','0.0','WL-1','Werkzeughaus','LPH3','a1000000-0000-4000-8000-0000000000a1',
  '{"schema":"tba.office.kostenberechnung.v1","ustProzent":"19","kostenstand":"2026-Q4","indizes":[],"regionalfaktor":{"wert":""},"zuschlag":{"wert":""},
    "katalog":[{"kg":"300","titel":"Bauwerk – Baukonstruktionen"},{"kg":"330","titel":"Außenwände"},{"kg":"331","titel":"Tragende Außenwände"},{"kg":"335","titel":"Außenwandbekleidungen außen"}],
    "positionen":[{"id":"p1","kg":"331","titel":"Wand KS 17,5","modus":"menge","menge":"100","einheit":"m²","mengenquelle":{"art":"manuell"},"kennwert":{"art":"angebot","wert":"90","fundstelle":"Angebot A"}},
     {"id":"p2","kg":"335","titel":"WDVS","modus":"menge","menge":"120","einheit":"m²","mengenquelle":{"art":"manuell"},"kennwert":{"art":"kennwert","wert":""}}],
    "elemente":[],"gruppen":{}}');

-- Ein abgelegtes Modell, wie es die Seite «Modell» beim Projekt festhält: Außenwände in 331, ein Bodenbelag mit dem Code seines Musters und zwei Räume.
insert into public.office_projekt_angaben(project_id,schluessel,wert,stand,quelle,fundstelle) values
 ('e1000000-0000-4000-8000-0000000000e1','haus_modell',
  '{"version":"modell-1","id":"f1000000-0000-4000-8000-0000000000aa","name":"Werkzeughaus.ifczip","geschrieben":"2026-12-20T10:00:00","gemessen":"2026-12-21","werte":{},"belege":{},"raumarten":["Verkehrsfläche"],"raeume":[{"n":"Werkraum","nr":"0.02","q":56,"g":"Erdgeschoss","h":2.8},{"n":"Flur","nr":"0.01","q":24.4,"g":"Erdgeschoss","h":2.6,"c":0}],"zahlen":{"bauteile":5,"raeume":2},
    "mengen":[{"kg":"331","art":"Wand","typ":"AW-01","n":4,"f":100,"l":40,"v":30},{"kg":"353","art":"Decke","typ":"BO-01","n":1,"f":80,"l":0,"v":1}]}','angegeben','dokument','Werkzeughaus.ifczip');

-- Kostenvergleich «Fenster» mit zwei Bietern.
insert into public.office_kostenvergleiche(id,project_id,titel,owner_id,state) values
 ('f1000000-0000-4000-8000-0000000000c1','e1000000-0000-4000-8000-0000000000e1','Fenster','a1000000-0000-4000-8000-0000000000a1',
  '{"schema":"tba.office.kostenvergleich.v1","titel":"Fenster","stand":"2026-12-01","ustProzent":"19","kostenberechnung":"",
    "bieter":[{"id":"b1","name":"Muster-Fensterbau","angebot":"2026-11-28","art":"angebot","brutto":false},{"id":"b2","name":"Beispiel-Fenster","angebot":"2026-11-30","art":"angebot","brutto":false}],
    "zeilen":[{"id":"z1","titel":"Fenster EG","gruppe":"vergleichbar","kobe":{"positionen":[],"kgs":["331"]},"werte":{"b1":{"betrag":"52000"},"b2":{"betrag":"48500"}}}],
    "vergabe":{"bieter":"","text":""}}');

-- Vergabe VE 05 mit LV, Kostenvorgabe und einem Angebot.
insert into public.office_vergaben(id,project_id,titel,ve,owner_id,state) values
 ('f1000000-0000-4000-8000-0000000000d1','e1000000-0000-4000-8000-0000000000e1','Fenster','05','a1000000-0000-4000-8000-0000000000a1',
  '{"schema":"tba.office.vergabe.v1","lv":{"titel":"Fenster","ve":"05","stand":"2026-12-01","ustProzent":"19","kostenvorgaben":{"334":"1500"},
     "bereiche":[{"id":"b1","oz":"01","titel":"Fenster","positionen":[{"id":"p1","oz":"0010","kurztext":"Fenster 1","menge":"2","einheit":"St","ep":"1000","art":"normal","kg":"334"}],"bereiche":[]}]},
    "angebote":[{"datei":"A.x84","warnungen":[],"gaeb":{"datum":"2026-12-05","bieter":{"name":"Muster-Fensterbau","ort":"Augsburg"},"summe":"2100","summen":{"netto":"2100"},"lv":{"bereiche":[{"oz":"01","titel":"","positionen":[{"oz":"0010","menge":"2","ep":"1050"}],"bereiche":[]}]}}}],
    "vergabe":{"termine":{"versand":"2026-12-01","angebotsfrist":"2026-12-15","uhrzeit":"12:00"},"vorschlagName":"Muster-Fensterbau","begruendung":"Einziges Angebot."}}');

-- Kostenverfolgung: der Auftrag zu dieser Vergabe, ein offener Nachtrag und ein geprüfter Abschlag.
insert into public.office_auftraege(id,project_id,vergabe_id,nr,titel,gewerke,firma,auftrag_cent,auftrag_am,bedingungen,created_by) values
 ('f1000000-0000-4000-8000-0000000000e1','e1000000-0000-4000-8000-0000000000e1','f1000000-0000-4000-8000-0000000000d1','05','Fenster','{FE}','Muster-Fensterbau',210000,'2026-12-18','{"skonto":2,"skonto_tage":10}','a1000000-0000-4000-8000-0000000000a1');
insert into public.office_nachtraege(project_id,auftrag_id,nr,titel,grund,angebot_cent,created_by) values
 ('e1000000-0000-4000-8000-0000000000e1','f1000000-0000-4000-8000-0000000000e1',1,'Insektenschutz','bauherrschaft',30000,'a1000000-0000-4000-8000-0000000000a1');
insert into public.office_rechnungen(id,project_id,auftrag_id,nr,nummer,eingegangen_am,gefordert_cent,created_by) values
 ('f1000000-0000-4000-8000-0000000000e2','e1000000-0000-4000-8000-0000000000e1','f1000000-0000-4000-8000-0000000000e1',1,'R-7','2027-01-11',80000,'a1000000-0000-4000-8000-0000000000a1');
update public.office_rechnungen set stand='geprueft',geprueft_cent=80000,skonto_cent=1904,zahlbar_cent=93296 where id='f1000000-0000-4000-8000-0000000000e2';

-- Produkt im Projekt (mit Projektpreis), ein verworfenes, ein Hersteller mit Kontakt.
insert into public.office_hersteller(id,firma,typ,kategorien,website) values
 ('f1000000-0000-4000-8000-0000000000e1','Muster-Parkett GmbH','hersteller',array['bodenbelag'],'https://example.invalid');
insert into public.office_produkte(id,kategorie,name,hersteller,serie,hersteller_id) values
 ('f1000000-0000-4000-8000-0000000000e2','bodenbelag','Eiche Landhausdiele','Muster-Parkett GmbH','Landhaus','f1000000-0000-4000-8000-0000000000e1'),
 ('f1000000-0000-4000-8000-0000000000e3','bodenbelag','Fliese grau','Muster-Fliesen',null,null);
insert into public.office_produkt_verwendungen(produkt_id,projekt_id,code,status,raeume,menge,einheit) values
 ('f1000000-0000-4000-8000-0000000000e2','e1000000-0000-4000-8000-0000000000e1','BO-01','bemustert','Flure',120,'m²'),
 ('f1000000-0000-4000-8000-0000000000e3','e1000000-0000-4000-8000-0000000000e1','BO-02','verworfen',null,null,null);
insert into public.office_produkt_preise(produkt_id,art,betrag,einheit,stand,projekt_id,kg,created_by) values
 ('f1000000-0000-4000-8000-0000000000e2','angebot_eingebaut',89,'m²','2026-11-20','e1000000-0000-4000-8000-0000000000e1','352','a1000000-0000-4000-8000-0000000000a1');
insert into public.office_hersteller_kontakte(hersteller_id,projekt_id,person_id,art,datum,notiz) values
 ('f1000000-0000-4000-8000-0000000000e1','e1000000-0000-4000-8000-0000000000e1','a1000000-0000-4000-8000-0000000000a1','muster','2026-11-18','Muster bis KW 48');

-- Mustermappe: eine Mappe (Entscheidungsvorlage) mit zwei Positionen (Zeilen der Entscheidungsliste), eine entschieden.
insert into public.office_projektdokumente(id,project_id,art,owner_id) values
 ('f1000000-0000-4000-8000-0000000000f1','e1000000-0000-4000-8000-0000000000e1','entscheidungsvorlagen','a1000000-0000-4000-8000-0000000000a1'),
 ('f1000000-0000-4000-8000-0000000000f5','e1000000-0000-4000-8000-0000000000e1','entscheidungsliste','a1000000-0000-4000-8000-0000000000a1');
insert into public.office_projektdokument_zeilen(id,dokument_id,nr,daten,created_by) values
 ('f1000000-0000-4000-8000-0000000000f2','f1000000-0000-4000-8000-0000000000f5',1,
  '{"thema":"Boden Flure","status":"entschieden","entscheidung":"A: Eiche","entschieden_am":"2026-12-02","entscheider":"Bauherrschaft","muster":{"code":"BO-01","bezeichnung":"Eiche","zonen":"Flure 20 m²","flaeche":"20 m²","anforderungen":"R10 · Aufbau ≤ 15 mm"},"optionen":[{"id":"A","text":"Eiche","kennwert":"89 €/m²","muster_produkt":{"name":"Eiche Landhausdiele","merkmale":[{"feld":"Rutschhemmung","wert":"R10"},{"feld":"Stärke","wert":"14 mm"}]}},{"id":"B","text":"Linoleum"}]}',
  'a1000000-0000-4000-8000-0000000000a1'),
 ('f1000000-0000-4000-8000-0000000000f3','f1000000-0000-4000-8000-0000000000f5',2,
  '{"thema":"Boden Bäder","status":"offen","frage":"Welche Fliese?","optionen":[{"id":"A","text":"Feinsteinzeug"}]}','a1000000-0000-4000-8000-0000000000a1'),
 ('f1000000-0000-4000-8000-0000000000f4','f1000000-0000-4000-8000-0000000000f1',3,
  '{"form":"mustermappe","titel":"Mustermappe Bodenbeläge","themenpaket":"Bodenbeläge","status":"vorgelegt","punkte":["f1000000-0000-4000-8000-0000000000f2","f1000000-0000-4000-8000-0000000000f3"]}',
  'a1000000-0000-4000-8000-0000000000a1');

-- Pages: die Seite mit verbundenem Terminplan und einem Planstand für die Bauherrschaft.
insert into public.office_pages_seiten(project_id,titel,ort,terminplan_id) values
 ('e1000000-0000-4000-8000-0000000000e1','Haus Werkzeug','Augsburg','f1000000-0000-4000-8000-0000000000a1');
insert into public.office_pages_staende(project_id,titel,art,datum,fuer_bauherr,fuer_fachplanung,veroeffentlicht) values
 ('e1000000-0000-4000-8000-0000000000e1','Vorentwurf','praesentation','2026-09-22',true,false,true);
insert into public.office_pages_fragen(project_id,an,frage,von,zurueck_am) values
 ('e1000000-0000-4000-8000-0000000000e1','buero','Wann beginnt der Rohbau?','Frau Muster',null),
 ('e1000000-0000-4000-8000-0000000000e1','bauherr','Zurückgenommen','Anna',now());

-- Controlling: ein Paket mit Kalkulationssatz (wird nie gelesen), Stand und Zahlung.
insert into public.office_controlling_pakete(id,project_id,bezeichnung,honorar_netto,nebenkosten_prozent,kalkulationssatz,status) values
 ('f1000000-0000-4000-8000-0000000000c9','e1000000-0000-4000-8000-0000000000e1','LPH 1–4',120000,5,87,'beauftragt');
insert into public.office_controlling_staende(paket_id,stichtag,leistungsstand) values
 ('f1000000-0000-4000-8000-0000000000c9','2026-10-31',30),('f1000000-0000-4000-8000-0000000000c9','2026-11-30',45);
insert into public.office_controlling_zahlungen(paket_id,datum,bezeichnung,netto,mwst,status) values
 ('f1000000-0000-4000-8000-0000000000c9','2026-11-15','AR 2',30000,5700,'bezahlt');
commit;
