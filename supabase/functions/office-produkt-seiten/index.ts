// TBA Office · Führen die Links der Produktbibliothek noch zum Produkt? (02.01.2027, Claude, auf Wunsch von Gari)
// pg_cron ruft die Funktion jede Nacht (office_produkt_seiten_v1) mit ihrem eigenen Geheimnis (verify_jwt = false). Sie sieht einige Seiten an, jede
// etwa einmal im Monat: liest vorher robots.txt, auch nach jeder Weiterleitung, nennt sich beim Namen, fragt ein Haus nie zweimal zugleich und merkt
// sich nur das Ergebnis, nie den Inhalt (lauf.mjs, _office/produkt-seite.mjs). Kein Produkt ändert sich: Was nicht mehr passt, zeigt die
// Produktbibliothek, und ein Mensch entscheidet. Danach räumt sie Dateien ab, deren Eintrag jemand entfernt hat. {probe: true} schreibt und löscht nichts.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {lauf} from "./lauf.mjs";

// Vergleich in gleicher Zeit, damit die Antwortzeit nichts über das Geheimnis verrät.
function geheimnisPasst(gegeben: string, erwartet: string) {
  const a = new TextEncoder().encode(gegeben), b = new TextEncoder().encode(erwartet);
  if (!b.length || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const antwort = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {"Content-Type": "application/json"}});

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  const url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return antwort(401, {error: "unauthorized"});
  const sb = createClient(url, service, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_produkt_seiten").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const probe = body?.probe === true, nur = (Array.isArray(body?.nur) ? body.nur : []).map(String).slice(0, 30);
  const arbeit = lauf({sb, probe, nur}).then(b => { if (!probe) console.log("office-produkt-seiten", JSON.stringify(b)); return b; });
  if (probe || body?.warten === true) { try { return antwort(200, await arbeit); } catch (e) { return antwort(500, {error: String((e as Error)?.message || e).slice(0, 200)}); } }
  // Der Zeitplan wartet nicht auf das Ende: Die Seiten der Hersteller antworten, wann sie wollen.
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(arbeit.catch(e => console.error("office-produkt-seiten", String(e?.message || e))));
  return antwort(202, {angenommen: true});
});
