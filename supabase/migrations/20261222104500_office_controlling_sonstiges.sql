-- TBA Office · Controlling · «Sonstiges» auf der Rechnung (22.12.2026, Claude; Wunsch der Buchhaltung über Gari).
--
-- Eine Rechnung kann zwei weitere, freiwillige Beträge tragen:
--   1. nach den Nebenkosten und vor der MwSt (die 19 % gelten auch für ihn, etwa Fahrten),
--   2. nach der MwSt und vor der Gesamtsumme (ohne MwSt, etwa verauslagte Gebühren).
-- netto bleibt Abschlag + Nebenkosten: daraus rechnet das Controlling den bezahlten Abschlag, Sonstiges zählt nicht zum
-- Honorar. Gesamtsumme = netto + sonstiges_vor_mwst + mwst + sonstiges_nach_mwst.
-- Ein Abzug steht mit Minus. Nur neue Spalten mit Vorgabe 0; Rechte und Policies der Tabelle gelten unverändert.
alter table public.office_controlling_zahlungen
  add column sonstiges_vor_mwst numeric(12,2) not null default 0,
  add column sonstiges_vor_mwst_text text,
  add column sonstiges_nach_mwst numeric(12,2) not null default 0,
  add column sonstiges_nach_mwst_text text,
  add constraint office_controlling_zahlungen_sonstiges_text check (
    (sonstiges_vor_mwst_text is null or char_length(sonstiges_vor_mwst_text) <= 200)
    and (sonstiges_nach_mwst_text is null or char_length(sonstiges_nach_mwst_text) <= 200)),
  add constraint office_controlling_zahlungen_sonstiges_summe check (
    netto + sonstiges_vor_mwst >= 0 and netto + sonstiges_vor_mwst + mwst + sonstiges_nach_mwst >= 0);

comment on column public.office_controlling_zahlungen.sonstiges_vor_mwst is
  'Sonstiges nach den Nebenkosten und vor der MwSt (mit MwSt), etwa Fahrten; zählt nicht zum Honorar.';
comment on column public.office_controlling_zahlungen.sonstiges_nach_mwst is
  'Sonstiges nach der MwSt und vor der Gesamtsumme (ohne MwSt), etwa Auslagen; zählt nicht zum Honorar.';
