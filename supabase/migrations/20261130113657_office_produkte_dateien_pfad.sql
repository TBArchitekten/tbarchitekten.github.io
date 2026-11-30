-- Produktbibliothek: Dokumente und Bilder lassen sich im Browser wieder hochladen · 30.11.2026, Claude (tägliche
-- Codeprüfung). In der Regel office_produkte_dateien_hochladen (Migration 20261123180000) stand im Unterabfrage-Teil
-- «storage.foldername(name)» ohne Tabelle; Postgres las dort die Spalte name des Produkts (p.name), nicht den Pfad der
-- Datei. Die Bedingung «es gibt den Eintrag» war damit für jedes Produkt falsch, und jeder Upload aus
-- produktbibliothek.js (Pfad <Person>/<Produkt>/<Datei>) wurde abgelehnt; nur der Import über die Edge Function
-- (Service-Rolle) kam durch. Jetzt mit objects.name, sonst unverändert: hochladen nur unter dem eigenen Pfad und zu
-- einem Eintrag, den es gibt. Nur ALTER POLICY: nichts wird gelöscht.
begin;

alter policy office_produkte_dateien_hochladen on storage.objects
  with check (bucket_id = 'office-produkte' and (select private.office_is_member())
              and (storage.foldername(objects.name))[1] = (select auth.uid())::text
              and exists (select 1 from public.office_produkte p where p.id::text = (storage.foldername(objects.name))[2]));

commit;
