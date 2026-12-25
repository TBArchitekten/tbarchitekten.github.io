// TBA Office · Was die Gerichte zu einem Artikel oder zu Worten gesagt haben (25.12.2026, Claude). Anmeldung und Mitgliedschaft prüfen, dann in den amtlichen
// Datenbanken suchen (_office/urteile.mjs): BAYERN.RECHT und die Rechtsinformationen des Bundes. Eine Antwort bleibt drei Tage liegen (Worte: einen), damit
// dieselbe Frage die Portale nur einmal erreicht. An die Portale geht nur, was gesucht wird: ein Artikel oder die eingegebenen Worte, nie Projekt oder Person.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import "../_office/vorschriften-verweis.js";
import {anfrageAus, entscheidungen, sache, schluesselVon, VERSION} from "../_office/urteile.mjs";

const ORIGIN = "https://tbarchitekten.github.io", UA = "TBA-Office/1.0 (Titus Bernhard Architekten; Suche in Entscheidungen)", GROESSE = 3_000_000;
const headers = {"Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8"};
const respond = (status: number, payload: unknown) => new Response(JSON.stringify(payload), {status, headers});
type Wunsch = {method?: string, body?: string, headers?: Record<string, string>};

/* Eine Sitzung bei einer Quelle: Die Suche von BAYERN.RECHT merkt sich die Frage in einem Cookie. Weiterleitungen nur auf demselben Server. */
function sitzung() {
  const kekse = new Map<string, string>();
  return async (url: string, o: Wunsch = {}) => {
    let ziel = url, method = o.method || "GET", body = o.body;
    for (let i = 0; i < 6; i++) {
      const r = await fetch(ziel, {method, body, redirect: "manual", signal: AbortSignal.timeout(15000), headers: {"User-Agent": UA, ...(o.headers || {}), ...(kekse.size ? {cookie: [...kekse].map(([k, v]) => k + "=" + v).join("; ")} : {})}});
      for (const c of r.headers.getSetCookie()) { const m = /^([^=;\s]+)=([^;]*)/.exec(c); if (m) kekse.set(m[1], m[2]); }
      const ort = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
      if (ort) { await r.body?.cancel(); const n = new URL(ort, ziel); if (n.protocol !== "https:" || n.host !== new URL(url).host) throw Error("fremde_weiterleitung"); ziel = n.href; method = "GET"; body = undefined; continue; }
      const text = await r.text(); if (text.length > GROESSE) throw Error("antwort_zu_gross"); return {status: r.status, text};
    }
    throw Error("zu_viele_weiterleitungen");
  };
}

Deno.serve(async req => {
  const origin = req.headers.get("origin");
  if (origin && origin !== ORIGIN) return respond(403, {error: "origin_forbidden"});
  if (req.method === "OPTIONS") return new Response(null, {status: 204, headers});
  if (req.method !== "POST") return respond(405, {error: "method_not_allowed"});
  const authHeader = req.headers.get("authorization") || "", token = /^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if (!token) return respond(401, {error: "authentication_required"});
  const url = Deno.env.get("SUPABASE_URL") || "", key = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", dienst = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !key || !dienst) return respond(503, {error: "office_auth_unavailable"});
  const sb = createClient(url, key, {global: {headers: {Authorization: authHeader}}, auth: {persistSession: false, autoRefreshToken: false}});
  const {data: auth, error: authError} = await sb.auth.getUser(token);
  if (authError || !auth?.user) return respond(401, {error: "invalid_session"});
  const {data: mitglied} = await sb.from("office_members").select("is_active").eq("user_id", auth.user.id).maybeSingle();
  if (!mitglied?.is_active) return respond(403, {error: "not_an_office_member"});
  // deno-lint-ignore no-explicit-any
  let input: any;
  try { const raw = await req.text(); if (raw.length > 2000) return respond(413, {error: "request_too_large"}); input = JSON.parse(raw); } catch { return respond(400, {error: "invalid_json"}); }

  const db = createClient(url, dienst, {auth: {persistSession: false, autoRefreshToken: false}}), jetzt = Date.now();
  const liegt = async (schluessel: string, tage: number) => { const {data} = await db.from("office_rechtsprechung").select("antwort,am").eq("schluessel", schluessel).maybeSingle(); return data && jetzt - Date.parse(data.am) < tage * 864e5 ? data.antwort : null; };
  const legt = async (schluessel: string, antwort: unknown) => { const {error} = await db.from("office_rechtsprechung").upsert({schluessel, antwort, am: new Date(jetzt).toISOString()}, {onConflict: "schluessel"}); if (error) console.error("rechtsprechung_ablage", error.code); else await db.from("office_rechtsprechung").delete().lt("am", new Date(jetzt - 90 * 864e5).toISOString()); };
  try {
    // deno-lint-ignore no-explicit-any
    let q; try { q = anfrageAus(input, (globalThis as any).TBA_VORSCHRIFTEN_VERWEIS.GESETZE); } catch (e) { return respond(400, {error: (e as Error).message}); }
    // deno-lint-ignore no-explicit-any
    const schluessel = schluesselVon(q);let antwort: any = await liegt(schluessel, q.v ? 3 : 1);
    if (!antwort) {
      // Die Überschrift des Artikels sagt, worum es geht: Was sie nennt, steht in der Antwort vorn.
      if (q.v) { const {data: teil} = await sb.from("office_vorschrift_teile").select("titel").eq("vorschrift_id", q.v).eq("schluessel", q.s).order("gilt_ab", {ascending: false, nullsFirst: false}).limit(1); q = {...q, sache: sache(teil?.[0]?.titel || "")}; }
      antwort = {stelle: q.stelle || "", quellen: await entscheidungen(q, {hol: sitzung, heute: new Date().toLocaleDateString("sv-SE", {timeZone: "Europe/Berlin"})})};
      for (const x of antwort.quellen) if (x.fehler) console.error("rechtsprechung_quelle", x.quelle, x.fehler);
      if (antwort.quellen.every((x: {fehler?: string}) => !x.fehler)) await legt(schluessel, antwort);
    }
    return respond(200, {version: VERSION, ...antwort});
  } catch (e) {
    console.error("rechtsprechung_fehler", String((e as Error)?.message || e).slice(0, 120));
    return respond(502, {error: "service_unavailable"});
  }
});
