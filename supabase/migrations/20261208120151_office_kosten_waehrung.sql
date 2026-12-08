-- TBA Office · Kosten: Währung je Posten (08.12.2026, Claude; Gari, 08.12.2026, 12:41: «Sobre Apple son 98,99 Euros»).
-- Apple berechnet das Developer Program in Euro, Supabase und OpenAI in US-Dollar. Jeder Posten trägt jetzt seine
-- Währung (USD oder EUR); die Seite summiert je Währung und rechnet nicht um. Die Spalte betrag_usd heißt jetzt betrag
-- (der Betrag in der Währung des Postens). Nichts wird entfernt: umbenannt wird nur die Spalte und ihre Prüfung.
alter table public.office_kosten_posten rename column betrag_usd to betrag;
alter table public.office_kosten_posten rename constraint office_kosten_posten_betrag_usd_check to office_kosten_posten_betrag_check;
alter table public.office_kosten_posten add column waehrung text not null default 'USD'
  constraint office_kosten_posten_waehrung_check check (waehrung in ('USD', 'EUR'));
comment on column public.office_kosten_posten.betrag is 'Betrag in der Währung des Postens (waehrung), ohne Umrechnung.';
comment on column public.office_kosten_posten.waehrung is 'USD oder EUR: so, wie der Anbieter berechnet.';

-- Apple Developer Program: 98,99 € im Jahr (Gari, 08.12.2026).
update public.office_kosten_posten
   set betrag = 98.99, waehrung = 'EUR', notiz = 'Verlängerung jährlich; Apple berechnet in Euro.'
 where anbieter = 'Apple' and bezeichnung like 'Apple Developer Program%';
