// TBA Office · Musterabgleich (05.12.2026, Claude, auf Wunsch von Gari: «Sí construye este aviso de puntos
// desactualizados»). pg_cron ruft die Funktion jede Nacht mit ihrem eigenen Geheimnis auf (office_muster_abgleich_v1,
// verify_jwt = false). Sie vergleicht die offenen Planner-Karten der aktiven Projekte, die aus der Aufgabenbibliothek LPH 3
// kommen, mit der Bibliothek, wie das Office sie gerade ausliefert (dieselbe Datei, aus der der Projektstart die Karten
// anlegt), ohne KI: gleicher Code, anderer Text, und derselbe Punkt in neuer Fassung (_office/muster-abgleich.mjs).
// Ist die Bibliothek nicht zu laden, endet der Lauf ohne zu schreiben: eine ältere Fassung würde neuere Karten als veraltet
// melden. Schreiben, Erledigen und die Nachricht an die Projektleitung macht die Datenbank in einem Zug
// (office_muster_abgleich_schreiben). Mit {probe: true} schreibt sie nichts und meldet nur, was sie fände (ohne Texte).
// Sie ändert nie selbst eine Karte: übernommen wird erst, wenn die Projektleitung den Vorschlag im Chat bestätigt.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {GRENZEN, befunde, bibliothekGueltig, bibliothekPunkte} from "../_office/muster-abgleich.mjs";

const BIBLIOTHEK_URL = "https://tbarchitekten.github.io/app/data/muster-planner-lph3-v0.3.json";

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

async function ausgelieferteBibliothek() {
  try {
    const r = await fetch(BIBLIOTHEK_URL + "?abgleich=" + Date.now(), {signal: AbortSignal.timeout(15000)});
    if (!r.ok) return null;
    const bib = await r.json();
    return bibliothekGueltig(bib) ? bib : null;
  } catch {
    return null;
  }
}

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  let body: any = {};
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  const url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return antwort(401, {error: "unauthorized"});
  const sb = createClient(url, service, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_muster_abgleich").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const probe = body?.probe === true;
  const quelle = await ausgelieferteBibliothek();
  if (!quelle) return antwort(503, {error: "library_unavailable"});
  const bib = bibliothekPunkte(quelle);
  const {data: projekte, error: pFehler} = await sb.from("office_projects").select("id").eq("status", "aktiv").limit(200);
  if (pFehler) return antwort(500, {error: "projects_unavailable"});
  const ids = (projekte || []).map((p: any) => p.id);
  let karten: any[] = [];
  if (ids.length) {
    const {data, error} = await sb.from("isabella_tasks").select("id,project_id,title,checklist,metadata")
      .in("project_id", ids).is("completed_at", null).is("archived_at", null)
      .eq("metadata->>source", "lph3-aufgabenbibliothek").limit(GRENZEN.karten);
    if (error) return antwort(500, {error: "tasks_unavailable"});
    karten = data || [];
  }
  const {vorschlaege, andere} = await befunde(karten, bib);
  const bericht = {bibliothek: bib.stand, karten: karten.length, vorschlaege: vorschlaege.length, anderer_punkt: andere.length};
  if (probe) {
    const jeKarte = new Map<string, string[]>();
    for (const v of vorschlaege) jeKarte.set(v.task_id, [...(jeKarte.get(v.task_id) || []), v.punkt_id]);
    return antwort(200, {probe: true, ...bericht, abgehakt: vorschlaege.filter(v => v.abgehakt).length,
      je_karte: [...jeKarte].map(([task_id, punkte]) => ({task_id, punkte}))});
  }
  const {data: ergebnis, error} = await sb.rpc("office_muster_abgleich_schreiben", {
    p_befunde: vorschlaege.map(b => ({task_id: b.task_id, punkt_id: b.punkt_id, alt: b.alt, neu: b.neu, abgehakt: b.abgehakt, schluessel: b.schluessel})),
    p_karten: karten.map(k => k.id), p_bibliothek: bib.stand
  });
  if (error) return antwort(500, {error: "write_failed"});
  return antwort(200, {...bericht, ...(ergebnis || {})});
});
