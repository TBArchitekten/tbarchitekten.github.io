// TBA Office · Vorschriften im Wortlaut (25.12.2026, Claude, auf Wunsch von Edgar Martínez). pg_cron ruft die Funktion nachts mit ihrem
// eigenen Geheimnis (office_vorschriften, verify_jwt = false). Jeder Aufruf nimmt sich die vier Vorschriften vor, deren Abgleich am längsten
// zurückliegt: holen, lesen (lesen.mjs), ablegen. Ob sich etwas geändert hat, entscheidet die Datenbank (office_vorschrift_speichern); dort
// bleibt auch die alte Fassung. Scheitert eine Quelle, steht der Grund bei der Vorschrift und der bisherige Text bleibt.
//   {secret, nur?: ["by-baybo"], warten?: true}   nur: diese und auch, wenn sie heute schon geprüft sind; warten: antwortet mit dem Bericht
//   {secret, probe: true, nur: […]}               liest und zählt, schreibt nichts
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {LESUNG, ausByrecht, ausMarkdown, ausZip, auswahl, volltext} from "./lesen.mjs";
import {VORSCHRIFTEN} from "./quellen.mjs";
import bwLbo from "./bw-lbo.json" with {type: "json"};

const JE_LAUF = 4, RUHE = 20 * 3600e3, DATEIEN: Record<string, unknown> = {"bw-lbo.json": bwLbo};
const KOPF = {"User-Agent": "TBA-Office (Titus Bernhard Architekten; naechtlicher Abgleich)"};

// Vergleich in gleicher Zeit, damit die Antwortzeit nichts über das Geheimnis verrät.
function geheimnisPasst(gegeben: string, erwartet: string) {
  const a = new TextEncoder().encode(gegeben), b = new TextEncoder().encode(erwartet);
  if (!b.length || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const antwort = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {"Content-Type": "application/json"}});

async function hole(url: string, grenze: number) {
  const r = await fetch(url, {headers: KOPF, redirect: "follow", signal: AbortSignal.timeout(25000)});
  if (!r.ok) { await r.body?.cancel(); throw new Error("quelle_" + r.status); }
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length > grenze) throw new Error("quelle_zu_gross");
  return b;
}
// deno-lint-ignore no-explicit-any
async function lies(v: any) {
  if (v.art === "byrecht") {
    const zip = await hole("https://www.gesetze-bayern.de/Content/Zip/" + v.quelle, 20e6), xml = await ausZip(zip, (n: string) => /^bayportalnorm\/.*\.xml$/i.test(n));
    if (!xml) throw new Error("zip_ohne_text");
    return auswahl(ausByrecht(new TextDecoder().decode(xml)), v.teil);
  }
  if (v.art === "bund") {
    const md = await hole("https://raw.githubusercontent.com/Gesetze-fuer-KI/bundesrecht/main/" + v.quelle.slice(0, 2) + "/" + v.quelle + ".md", 8e6);
    return auswahl(ausMarkdown(new TextDecoder().decode(md)), v.teil);
  }
  // deno-lint-ignore no-explicit-any
  const teile = DATEIEN[v.quelle] as any[];
  if (!teile) throw new Error("datei_fehlt");
  return {giltAb: v.giltAb || "", stand: v.stand || "", angekuendigt: [], teile: teile.map(t => ({...t, volltext: volltext(t.inhalt, {saetze: false})}))};
}

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  const url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return antwort(401, {error: "unauthorized"});
  const sb = createClient(url, service, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_vorschriften").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const nur = Array.isArray(body?.nur) ? body.nur.map(String).slice(0, 8) : null, probe = body?.probe === true;
  const lauf = async () => {
    // Die Köpfe folgen quellen.mjs: neue Vorschriften kommen dazu, Namen und Links werden nachgezogen.
    if (!probe) {
      const {error} = await sb.from("office_vorschriften").upsert(VORSCHRIFTEN.map(v => ({id: v.id, land: v.land, kuerzel: v.kuerzel, titel: v.titel, einheit: v.einheit, gruppe: v.gruppe, url: v.url, muster: v.muster, sortierung: v.sortierung})), {onConflict: "id"});
      if (error) throw new Error("koepfe: " + error.message);
    }
    const {data: koepfe, error: lesefehler} = probe ? {data: [], error: null} : await sb.from("office_vorschriften").select("id,versucht_am");
    if (lesefehler) throw new Error("koepfe_lesen: " + lesefehler.message);
    const zuletzt = new Map((koepfe || []).map((k: {id: string; versucht_am: string | null}) => [k.id, k.versucht_am ? Date.parse(k.versucht_am) : 0]));
    const dran = nur ? VORSCHRIFTEN.filter(v => nur.includes(v.id))
      : VORSCHRIFTEN.filter(v => (zuletzt.get(v.id) || 0) < Date.now() - RUHE).sort((a, b) => (zuletzt.get(a.id) || 0) - (zuletzt.get(b.id) || 0) || a.sortierung - b.sortierung).slice(0, JE_LAUF);
    // deno-lint-ignore no-explicit-any
    const bericht: any[] = [];
    for (const v of dran) {
      try {
        const g = await lies(v);
        if (g.teile.length < (v.teil ? 1 : 3)) throw new Error("zu_wenig_gelesen: " + g.teile.length);
        if (probe) { bericht.push({id: v.id, giltAb: g.giltAb, stand: g.stand, teile: g.teile.length, angekuendigt: g.angekuendigt}); continue; }
        const {data, error} = await sb.rpc("office_vorschrift_speichern", {p: {id: v.id, gilt_ab: g.giltAb || "", stand: g.stand, angekuendigt: g.angekuendigt, lesung: LESUNG, teile: g.teile}});
        if (error) throw new Error(error.message);
        bericht.push({id: v.id, teile: data.teile, erst: data.erst, geaendert: data.geaendert.length, neu: data.neu.length, entfallen: data.entfallen.length});
      } catch (e) {
        const grund = String((e as Error)?.message || e).slice(0, 280);
        console.error("vorschrift", v.id, grund);
        if (!probe) await sb.from("office_vorschriften").update({fehler: grund, versucht_am: new Date().toISOString()}).eq("id", v.id);
        bericht.push({id: v.id, fehler: grund});
      }
    }
    return {ok: true, bericht};
  };
  if (probe || body?.warten === true) {
    try { return antwort(200, await lauf()); } catch (e) { console.error("vorschriften_fehler", String((e as Error)?.message || e).slice(0, 200)); return antwort(500, {error: "vorschriften_failed"}); }
  }
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime, arbeit = lauf().catch(e => console.error("vorschriften_fehler", String((e as Error)?.message || e).slice(0, 200)));
  if (er?.waitUntil) er.waitUntil(arbeit); else await arbeit;
  return antwort(202, {ok: true, gestartet: true});
});
