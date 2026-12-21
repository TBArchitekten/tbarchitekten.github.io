-- TBA Office · Pages: die Wahl der Bauherrschaft gilt der Fassung, die ihr vorgelegt war (21.12.2026, Claude; Befund von
-- Dot, von Gari weitergegeben: «Die Wahl an den vorgelegten Stand binden, nicht nur an den Buchstaben. Ändert sich
-- Produkt oder Preis, bisherige Rückmeldung als historisch anzeigen und B erneut wählbar machen. Auch bei einer vor der
-- Änderung geöffneten Seite keine Wahl für den neuen Stand speichern. Kontrollfall: Ohne Änderung bleibt die Wahl
-- erhalten.»).
--
-- Nur hinzufügen: zwei Spalten, beide leer erlaubt (Wahlen von vorher haben keine Fassung und gelten nie als aktuell).
-- «fassung» ist die Kennung der Variante beim Wählen (16 Hexziffern, berechnet in
-- supabase/functions/_office/entscheidung-fassung.mjs und gleich in projektdokumente-kern.js), «variante_daten» der
-- Nachweis, wie die Variante vorgelegt war. Leserechte und Schreibweg bleiben wie in 20261221080000_office_pages_wahlen.

alter table public.office_pages_wahlen
  add column fassung text check (fassung is null or fassung ~ '^[0-9a-f]{16}$'),
  add column variante_daten jsonb check (variante_daten is null or jsonb_typeof(variante_daten) = 'object');

comment on column public.office_pages_wahlen.fassung is
  'Fassung der gewählten Variante beim Wählen (Beschreibung, Produkt, Kennwert, Menge, Betrag, Folgen). Ändert das Büro die Variante, ist die Wahl nur noch eine frühere Rückmeldung.';
comment on column public.office_pages_wahlen.variante_daten is
  'Nachweis: so war die Variante vorgelegt, als die Bauherrschaft sie gewählt hat.';
