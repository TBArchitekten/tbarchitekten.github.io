// TBA Office · Der Assistent liest die Werkzeuge eines Projekts (20.12.2026, Claude; Lücke 2 der Systemkarte, OK von
// Edgar). Der Motor (Werkzeug read_project_werkzeug) ruft diese Funktion mit der Sitzung der Person auf; gelesen wird
// mit derselben Sitzung (RLS): was die Person im Office nicht sieht, sieht auch der Assistent nicht. Nur lesen. Die
// Kostenberechnung, der Kostenvergleich, das LV und der Preisspiegel rechnen mit denselben Kernen wie die Werkzeuge (Kopien, per Test gleich);
// die Anforderungen der Mustermappe prüft derselbe Kern wie im Browser (anforderungen-kern.js, Kopie).
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import "../office-kosten-ai/kosten-rechnen.js";
import "../office-projekt-check/kosten-entscheidungen.js";
import "../_office/modell-verbund.js";
import "../_office/modell-belaege.js";
import "../_office/gewerke.js";
import "../_office/modell-ablauf.js";
import "../_office/planner-terminplan-sync.js";
import "../office-kostenvergleich-ai/kostenvergleich-kern.js";
import "./lv-kern.js";
import "./preisspiegel-kern.js";
import "./vergabe-dokumente.js";
import "../_office/kostenverfolgung-kern.js";
import "./anforderungen-kern.js";
import {toContext as kostenKontext} from "../office-kosten-ai/core.mjs";
import {toContext as vergleichKontext} from "../office-kostenvergleich-ai/core.mjs";
import "../_office/vorschriften-themen.js";
import "../_office/vorschriften-verweis.js";
import "../_office/vorschriften-laender.js";
import "../_office/vorschriften-kern.js";
import "../_office/vorschriften-werte.js";
import "../_office/vorschriften-pruefen.js";
import "../_office/baurecht-kern.js";
import {VERSION, begrenzen, projektFuer, werkzeugLesen} from "../_office/werkzeug-lesen.mjs";
import {vorschriftenLesen} from "../_office/vorschriften-lesen.mjs";
import {nachfragen} from "../_office/urteile.mjs";
import {notizbuchLesen} from "../_office/notizbuch-werkzeug.mjs";

const headers = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store"};
const antwort = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers});

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  if (Number(req.headers.get("content-length") || "0") > 20000) return antwort(413, {error: "request_too_large"});
  const authHeader = req.headers.get("authorization") || "";
  const token = /^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if (!token) return antwort(401, {error: "authentication_required"});
  const url = Deno.env.get("SUPABASE_URL") || "";
  const key = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
  if (!url || !key) return antwort(503, {error: "office_auth_unavailable"});
  // Alles mit der Sitzung der Person: RLS entscheidet, was sie lesen darf.
  const sb = createClient(url, key, {global: {headers: {Authorization: authHeader}}, auth: {persistSession: false, autoRefreshToken: false}});
  const {data: auth, error: authError} = await sb.auth.getUser(token);
  if (authError || !auth?.user) return antwort(401, {error: "invalid_session"});
  const {data: mitglied} = await sb.from("office_members").select("is_active").eq("user_id", auth.user.id).maybeSingle();
  if (!mitglied?.is_active) return antwort(403, {error: "office_member_required"});
  // deno-lint-ignore no-explicit-any
  let body: any;
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  // deno-lint-ignore no-explicit-any
  const g = globalThis as any;
  try {
    // Vorschriften gehören keinem Projekt; mit einem Projekt gelten sein Land und seine Gebäudeklasse.
    if (body?.werkzeug === "vorschriften") {
      const pr = body.project ? await projektFuer(sb, body.project) : null;
      if (pr?.fehler) return antwort(200, {version: VERSION, status: pr.fehler, kandidaten: pr.kandidaten, guidance: "Ask which project is meant, or ask again without a project and with the Land."});
      // «Was sagt der VGH zu Abstandsflächen?» fragt nach Entscheidungen, nicht nach der Regel.
      const urteil = g.TBA_VORSCHRIFTEN.urteilsfrage(String(body.frage || ""), g.TBA_VORSCHRIFTEN_VERWEIS.GESETZE);
      if (urteil) return antwort(200, {version: VERSION, werkzeug: "vorschriften", ...begrenzen(await nachfragen(urteil, {url, key, authorization: authHeader}) || {status: "nicht_verfuegbar", hinweis: "Die Datenbanken der Gerichte sind gerade nicht erreichbar. Nichts aus dem Gedächtnis ergänzen."})});
      return antwort(200, {version: VERSION, werkzeug: "vorschriften", ...begrenzen(await vorschriftenLesen(sb, body, {K: g.TBA_VORSCHRIFTEN, projekt: pr}))});
    }
    // Das eigene Notizbuch gehört der Person, keinem Projekt: was sie gelesen, markiert und gedacht hat.
    if (body?.werkzeug === "notizbuch") return antwort(200, {version: VERSION, werkzeug: "notizbuch", ...begrenzen(await notizbuchLesen(sb, auth.user.id, body))});
    const ergebnis = await werkzeugLesen(sb, body || {}, {R: g.TBA_KOSTEN_RECHNEN, K: g.TBA_KOSTENVERGLEICH, L: g.TBA_LV, P: g.TBA_PREISSPIEGEL, AF: g.TBA_ANFORDERUNGEN, V: g.TBA_MODELL_VERBUND, G: g.TBA_GEWERKE, M: g.TBA_MODELL_ABLAUF, S: g.TBAPlannerTerminplanSync, B: g.TBA_MODELL_BELAEGE,
      D: g.TBA_VERGABE_DOKUMENTE, E: g.TBA_KOSTEN_ENTSCHEIDUNGEN, KV: g.TBA_KOSTENVERFOLGUNG, ich: auth.user.id, kostenKontext, vergleichKontext});
    return antwort(200, {version: VERSION, ...begrenzen(ergebnis)});
  } catch (e) {
    console.error("werkzeug_lesen_fehler", String((e as Error)?.message || e).slice(0, 120));
    return antwort(500, {error: "werkzeug_unavailable"});
  }
});
