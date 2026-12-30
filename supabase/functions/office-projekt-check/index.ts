// TBA Office · Projekt-Check (22.12.2026, Claude, auf Wunsch von Edgar Martínez). pg_cron ruft die Funktion mit ihrem eigenen
// Geheimnis (office_projekt_check, verify_jwt = false): nachts über alle Projekte, tagsüber alle zehn Minuten nur für
// Projekte, deren Unterlagen seit der letzten Prüfung neuen Text haben (eilig). Sie schreibt Fragen, Hinweise und Antworten
// nach office_projekt_fragen, belegte Angaben nach office_projekt_angaben und Erkenntnisse nach office_muster_erkenntnisse; nie
// ändert sie einen Terminplan, ein Muster, eine Liste oder eine Seite. Die Regeln stehen in projekt-check-kern.js (dieselbe
// Datei wie im Browser), der Rest in _office/projekt-check.mjs. {probe: true} schreibt nichts und berichtet nur.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import "./projekt-check-kern.js";
import "./projektangaben-kern.js";
import "./terminplan-planning.js";
import "./vergabe.js";
import "../office-kosten-ai/kosten-rechnen.js";   // derselbe Rechenkern wie im Werkzeug
import "./kosten-entscheidungen.js";
import "../_office/gewerke.js";
import "../_office/kostenverfolgung-kern.js";   // Skonto und Fälligkeit von Rechnungen, wie in der Kostenverfolgung
import "../_office/vorschriften-themen.js";
import "../_office/vorschriften-verweis.js";
import "../_office/vorschriften-kern.js";
import "../_office/vorschriften-laender.js";
import "../_office/vorschriften-werte.js";
import "../_office/vorschriften-pruefen.js";
import "../_office/baurecht-kern.js";
import {MODELL, VERSION, checkLauf} from "../_office/projekt-check.mjs";
import {MODELL as HAUS_MODELL} from "../_office/haus-lesen.mjs";
import {rufeModell} from "../_office/haus-modell.mjs";
import {probieren} from "../_office/baurecht-pruefen.mjs";
import {lesen, probelauf} from "../_office/baurecht-probe.mjs";
import {verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";
import {auftragUndInhalt} from "../_office/ki-anfrage.mjs";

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
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_projekt_check").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const schluessel = Deno.env.get("TBA_OFFICE_OPENAI_API_KEY") || "", modell = Deno.env.get("OFFICE_CHECK_MODEL") || MODELL;
  // deno-lint-ignore no-explicit-any
  const rufe = async (a: any) => {
    if (!schluessel) return null;   // ohne KI laufen die Regeln trotzdem
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", signal: AbortSignal.timeout(90000), headers: {"Authorization": "Bearer " + schluessel, "Content-Type": "application/json"},
      body: JSON.stringify({model: modell, store: false, max_output_tokens: 8000, reasoning: {effort: "low"},
        ...auftragUndInhalt(a.anweisung, [{type: "input_text", text: a.eingabe}]), text: {format: {type: "json_schema", name: "office_check_" + a.aufgabe + "_v1", strict: true, schema: a.schema}}})
    });
    // Der Grund entscheidet, was zu tun ist: Guthaben, Schlüssel oder zu viele Anfragen (nie der Text der Anfrage).
    if (!r.ok) { const f = await r.json().catch(() => null); throw new Error(("modell_" + r.status + " " + String(f?.error?.code || f?.error?.type || "")).trim().slice(0, 80)); }
    const payload = await r.json();
    await verbrauchSchreiben(sb, {funktion: "projekt_check", modell, payload, projectId: a.projekt, details: {aufgabe: String(a.aufgabe)}});
    // Eine abgeschnittene Antwort ist keine: sonst gälte als gelesen, was niemand beantwortet hat.
    if (payload?.status === "incomplete") throw new Error(("modell_unvollstaendig " + String(payload?.incomplete_details?.reason || "")).trim().slice(0, 80));
    // deno-lint-ignore no-explicit-any
    const t = (payload?.output || []).flatMap((o: any) => o?.content || []).filter((x: any) => x?.type === "output_text").map((x: any) => x.text).join("");
    try { return JSON.parse(t); } catch { throw new Error("modell_unlesbar"); }
  };
  // deno-lint-ignore no-explicit-any
  const g = globalThis as any;
  // «Baurecht» kennt das Haus: dasselbe Lesen wie beim Öffnen des Reiters (office-baurecht-ai).
  // deno-lint-ignore no-explicit-any
  const haus = {P: g.TBA_VORSCHRIFTEN_PRUEFEN, landAus: g.TBA_VORSCHRIFTEN_LAENDER?.landAus, rufe: async (a: any) => schluessel ? await rufeModell(a, {schluessel, modell: HAUS_MODELL,
    verbrauch: (payload: unknown) => verbrauchSchreiben(sb, {funktion: "baurecht", modell: HAUS_MODELL, payload, projectId: a.projekt, details: {aufgabe: String(a.aufgabe)}})}) : null};
  // Und geht das Baurecht dieses Hauses durch, Paket für Paket (baurecht-pruefen.mjs): dasselbe wie beim Öffnen des Reiters.
  const baurecht = {module: {B: g.TBA_BAURECHT, K: g.TBA_VORSCHRIFTEN, L: g.TBA_VORSCHRIFTEN_LAENDER, P: g.TBA_VORSCHRIFTEN_PRUEFEN}, rufe: haus.rufe};
  const lauf = () => checkLauf({sb, C: g.TBA_PROJEKT_CHECK, A: g.TBA_PROJEKTANGABEN, R: g.TBA_KOSTEN_RECHNEN, E: g.TBA_KOSTEN_ENTSCHEIDUNGEN, KV: g.TBA_KOSTENVERFOLGUNG, planung: g.TBATerminplanPlanning, vergabe: g.TBA_VERGABE, V: g.TBA_VORSCHRIFTEN, rufe, haus, baurecht, probe: body?.probe === true},
    {projekt: typeof body?.projekt === "string" ? body.projekt : null, eilig: body?.eilig === true});
  // Einen anderen Auftrag für das Baurecht am wirklichen Haus versuchen: {probe:true, projekt, baurecht:{paket, anweisung, aufwand}}. Abgelegt wird nichts.
  if (body?.probe === true && body?.baurecht?.paket) {
    try {
      const {data: p} = await sb.from("office_projects").select("id,number,name").eq("id", String(body.projekt || "")).maybeSingle();
      if (!p) return antwort(404, {error: "project_not_found"});
      return antwort(200, await probieren(sb, p, baurecht.module, {...body.baurecht, rufe: baurecht.rufe}));
    } catch (e) { return antwort(500, {error: String((e as Error)?.message || e).slice(0, 200)}); }
  }
  // Ein erdachtes Haus denselben Weg gehen lassen oder die Unterlagen eines Projekts mit einem anderen Auftrag lesen (baurecht-probe.mjs). Abgelegt wird nichts.
  if (body?.probe === true && (body?.erdacht || body?.lesen)) {
    try {
      if (body.erdacht) return antwort(200, await probelauf(sb, baurecht.module, body.erdacht, {rufe: baurecht.rufe, landAus: haus.landAus}));
      const {data: p} = await sb.from("office_projects").select("id,number,name").eq("id", String(body.projekt || "")).maybeSingle();
      if (!p) return antwort(404, {error: "project_not_found"});
      return antwort(200, await lesen(sb, p, {P: haus.P, landAus: haus.landAus, rufe: haus.rufe, auftrag: body.lesen}));
    } catch (e) { return antwort(500, {error: String((e as Error)?.message || e).slice(0, 200)}); }
  }
  if (body?.probe === true || body?.warten === true) {
    try { return antwort(200, await lauf()); } catch (e) { console.error("projekt_check_fehler", String((e as Error)?.message || e).slice(0, 200)); return antwort(500, {error: "projekt_check_failed"}); }
  }
  const er = g.EdgeRuntime, arbeit = lauf().then(b => { if (b.fehler.length) console.error("projekt_check", JSON.stringify(b.fehler).slice(0, 800)); }).catch(e => console.error("projekt_check_fehler", String((e as Error)?.message || e).slice(0, 200)));
  if (er?.waitUntil) er.waitUntil(arbeit); else await arbeit;
  return antwort(202, {ok: true, version: VERSION, gestartet: true});
});
