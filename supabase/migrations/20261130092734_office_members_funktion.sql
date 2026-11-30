-- TBA Office · Funktion einer Person (30.11.2026, Claude; Entscheidung Gari: «Campo Funktion visible», etwa
-- «Geschäftsführung»). Sie ist nur sichtbar: im Team eines Projekts, in der Verwaltung und im Menü «Mehr».
-- Rechte regelt weiter allein die Rolle (admin, projektleiter, member); keine Policy und keine Prüfung liest die Funktion.
-- Lesen dürfen alle Mitglieder (wie Name und Rolle, über das bestehende select auf office_members); geändert wird sie
-- wie Name und Rolle nur über die Funktion office-admin (Administration).
alter table public.office_members add column funktion text
  check (funktion is null or (char_length(funktion) between 1 and 60 and funktion !~ '[<>]'));
comment on column public.office_members.funktion is
  'Sichtbare Funktion im Büro, z. B. Geschäftsführung. Ohne Rechte; die Rechte regelt role. Pflege über office-admin.';
