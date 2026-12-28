// TBA Office · Wissenspflege des Office (20.12.2026, Claude; Edgar: das Projektwissen jedes Projekts soll gepflegt werden,
// nicht nur die Projekte mit ihm im Team). pg_cron ruft die Funktion nachts alle 10 Minuten mit ihrem eigenen Geheimnis
// auf (office_wissen_pflege_v1, verify_jwt = false). Sie antwortet sofort und arbeitet im Hintergrund höchstens knapp fünf
// Minuten (_office/wissen-pflege.mjs); der nächste Aufruf macht weiter. Geschrieben wird nur über die Funktionen
// office_wissen_pflege_* der Datenbank. Mit {probe: true} schreibt sie nichts und meldet nur, was offen ist (ohne Texte);
// mit {warten: true} wartet die Antwort auf das Ende des Laufs (für die Prüfung nach dem Deploy).
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {GRENZEN, MODELL, VERSION, pflegeLauf} from "../_office/wissen-pflege.mjs";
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
const antwort = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {status, headers: {"Content-Type": "application/json"}});

// deno-lint-ignore no-explicit-any
function ausgabeText(payload: any) {
  if (payload?.status !== "completed") return null;
  const teile: string[] = [];
  for (const item of payload.output || []) {
    if (item.type !== "message") continue;
    for (const c of item.content || []) if (c.type === "output_text" && typeof c.text === "string") teile.push(c.text);
  }
  return teile.join("").trim() || null;
}

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  const url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return antwort(401, {error: "unauthorized"});
  const sb = createClient(url, service, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_wissen_pflege").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const schluessel = Deno.env.get("TBA_OFFICE_OPENAI_API_KEY") || "";
  const modell = Deno.env.get("OFFICE_WISSEN_MODEL") || MODELL;
  const projekt = typeof body?.projekt === "string" ? body.projekt : null;
  const probe = body?.probe === true;
  if (!schluessel && !probe) return antwort(503, {error: "ai_not_configured"});

  // deno-lint-ignore no-explicit-any
  const rufeModell = async (a: any) => {
    const steuerung = new AbortController();
    const frist = setTimeout(() => steuerung.abort(), GRENZEN.modellMs);
    try {
      const r = await fetch("https://api.openai.com/v1/responses", {
        method: "POST", signal: steuerung.signal,
        headers: {"Authorization": "Bearer " + schluessel, "Content-Type": "application/json"},
        body: JSON.stringify({
          model: modell, store: false, max_output_tokens: a.aufgabe === "seite" ? 16000 : 8000,
          reasoning: {effort: a.aufwand === "medium" ? "medium" : "low"},
          ...auftragUndInhalt(a.anweisung, [{type: "input_text", text: a.eingabe}]),
          text: {format: {type: "json_schema", name: "office_wissen_" + a.aufgabe + "_v1", strict: true, schema: a.schema}}
        })
      });
      if (!r.ok) {
        // 429 heißt zweierlei: gerade zu viel auf einmal, oder das Guthaben ist aufgebraucht.
        const code = String((await r.json().catch(() => null))?.error?.code || "");
        throw new Error("modell_" + (/quota|billing|credit/i.test(code) ? "guthaben" : r.status));
      }
      const payload = await r.json();
      await verbrauchSchreiben(sb, {funktion: "wissen_pflege", modell, payload, projectId: a.projekt, details: {aufgabe: String(a.aufgabe)}});
      const t = ausgabeText(payload);
      if (!t) throw new Error("modell_unvollstaendig");
      const tokens = Number(payload?.usage?.total_tokens) || 0;
      return {json: JSON.parse(t), tokens};
    } finally { clearTimeout(frist); }
  };

  const lauf = () => pflegeLauf({sb, rufeModell, projekt, probe, log: (...x: unknown[]) => console.error(...x)});
  if (probe || body?.warten === true) {
    try { return antwort(200, await lauf()); } catch (e) {
      console.error("wissen_pflege_fehler", String((e as Error)?.message || e).slice(0, 200));
      return antwort(500, {error: "wissen_pflege_failed"});
    }
  }
  // Im Hintergrund weiterarbeiten; pg_cron wartet nicht auf das Ende.
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime;
  const arbeit = lauf().catch(e => console.error("wissen_pflege_fehler", String((e as Error)?.message || e).slice(0, 200)));
  if (er?.waitUntil) er.waitUntil(arbeit); else await arbeit;
  return antwort(202, {ok: true, version: VERSION, gestartet: true});
});
