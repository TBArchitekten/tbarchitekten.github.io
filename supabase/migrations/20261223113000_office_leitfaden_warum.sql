-- TBA Office · Leitfaden «Was darf ins TBA Office?» mit dem Abschnitt «Warum das erlaubt ist» (23.12.2026, Claude; Edgar Martínez, 09.12. und
-- 23.12.2026). Neuer Stand 2026-12-23; der Text steht in app/office-leitfaden.js. Der Leitfaden ist noch ausgeschaltet und niemand hat ihn
-- bestätigt; deshalb muss ihn niemand zweimal lesen. Nichts wird gelöscht.
update public.office_leitfaeden set version = '2026-12-23' where leitfaden = 'desktop' and version = '2026-11-26';
