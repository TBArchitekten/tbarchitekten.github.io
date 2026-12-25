-- TBA Office · Vorschriften für mehr Länder (25.12.2026, Claude, auf Wunsch von Edgar Martínez). Nordrhein-Westfalen, Brandenburg und Sachsen
-- kommen dazu, vom Bund und von Bayern die Gesetze, die noch fehlten: aus 31 Vorschriften werden 75. Der Lauf der Nacht nimmt je Aufruf vier;
-- damit jede einmal in der Nacht drankommt, ruft pg_cron ihn von 4 bis 7 Uhr (Berlin, Winter) alle fünf Minuten. Nur Neues.
begin;

-- Nummern des Bundesgesetzblatts vor dem Beginn des Mitlesens, die eine der Vorschriften ändern (gelesen am 25.12.2026)
insert into public.office_gesetzblatt (jahr, nr, titel, am, ausgefertigt_am, fna, betrifft, url) values
  (2026, 226, 'Gesetz zur Änderung des Gebäudeenergiegesetzes, zur Änderung des Gebäude-Elektromobilitätsinfrastruktur-Gesetzes und zur Änderung weiterer Vorschriften im Wärmebereich', '2026-07-28', '2026-07-23', array['754-30', '2129-69', '400-2', '752-11', '206-9', '213-1', '2330-31', '7111-1-3', '7111-5', '752-6', '754-25', '754-30-1', '754-34-1', '754-36', '806-21-7-41'], array['bund-baugb', 'bund-gmodg', 'bund-geig', 'bund-bgb'], 'https://www.recht.bund.de/bgbl/1/2026/226/VO.html'),
  (2026, 250, 'Verordnung zur Änderung der Vergabeverordnung und der Vergabeverordnung Verteidigung und Sicherheit im Zuge des Gesetzes zur Beschleunigung der Vergabe öffentlicher Aufträge', '2026-09-07', '2026-09-02', array['703-5-5', '703-5-3'], array['bund-vgv'], 'https://www.recht.bund.de/bgbl/1/2026/250/VO.html'),
  (2026, 286, 'Gesetz zur Änderung des Umwelt-Rechtsbehelfsgesetzes und weiterer umweltrechtlicher Vorschriften', '2026-10-05', '2026-09-30', array['2129-46', '791-9', '2129-20', '750-15', '2129-42'], array['bund-bnatschg', 'bund-uvpg'], 'https://www.recht.bund.de/bgbl/1/2026/286/VO.html'),
  (2026, 304, 'Gesetz zur Umsetzung der Richtlinie (EU) 2024/1785 zur Änderung der Richtlinie 2010/75/EU über Industrieemissionen', '2026-10-19', '2026-10-13', array['2129-8', '753-13', '2129-56', '750-15', '2129-20', '2129-29', '2129-8-9'], array['bund-whg', 'bund-bimschg', 'bund-uvpg'], 'https://www.recht.bund.de/bgbl/1/2026/304/VO.html'),
  (2026, 361, 'Gesetz zur Ausweitung der notariellen Online-Verfahren im Gesellschafts- und Registerrecht', '2026-12-02', '2026-11-30', array['400-2', '400-17', '4100-1', '4121-1', '4123-1'], array['bund-bgb'], 'https://www.recht.bund.de/bgbl/1/2026/361/VO.html'),
  (2026, 410, 'Gesetz zur Änderung der Regelung über ärztliche Zwangsmaßnahmen im Betreuungsrecht und zur Stärkung des ultima-ratio-Gebots sowie der Selbstbestimmung der Betroffenen', '2026-12-22', '2026-12-21', array['400-2', '315-24', '303-1-1', '319-111'], array['bund-bgb'], 'https://www.recht.bund.de/bgbl/1/2026/410/VO.html'),
  (2026, 421, 'Gesetz zur Neuregelung des Rechts über entwaldungsfreie Produkte sowie zur Umsetzung von bestimmten Vorschriften der Richtlinie (EU) 2024/1203 über den strafrechtlichen Schutz der Umwelt', '2026-12-23', '2026-12-21', array['790-22', '790-20', '703-5', '703-7'], array['bund-gwb'], 'https://www.recht.bund.de/bgbl/1/2026/421/VO.html'),
  (2026, 424, 'Zwölftes Gesetz zur Änderung des Gesetzes gegen Wettbewerbsbeschränkungen und anderer Gesetze', '2026-12-23', '2026-12-21', array['703-5', '703-5-4', '703-7', '330-1'], array['bund-gwb'], 'https://www.recht.bund.de/bgbl/1/2026/424/VO.html')
on conflict (jahr, nr) do nothing;

comment on table public.office_vorschriften is 'Vorschriften im amtlichen Wortlaut (Bund, Bayern, Nordrhein-Westfalen, Brandenburg, Sachsen, LBO Baden-Württemberg): Fassung, Änderungsvermerk und Zeitpunkt des letzten Abgleichs.';

do $zeitplan$
begin
  if to_regclass('cron.job') is null or to_regprocedure('cron.schedule(text,text,text)') is null
     or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return; end if;
  perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'office_vorschriften_nacht_v1';
  perform cron.schedule('office_vorschriften_nacht_v1', '*/5 3-5 * * *', $job$select net.http_post(
          url:='https://ynzsbemisjvfgbqcqliq.supabase.co/functions/v1/office-vorschriften',
          headers:='{"Content-Type":"application/json"}'::jsonb,
          body:=jsonb_build_object('secret',s.value),
          timeout_milliseconds:=10000)
        from public.isabella_runtime_secrets s
        where s.key='office_vorschriften' and length(s.value)>0$job$);
end $zeitplan$;

commit;
