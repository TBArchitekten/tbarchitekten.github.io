// TBA Office · Abgleich Fristen ↔ Projektwissen (01.12.2026, Claude, auf Wunsch von Gari: «Sí constrúyelo así … no lo
// haría para que solo lo vea el Projektleitung sino todos los del proyecto»).
// pg_cron ruft die Funktion an Werktagen morgens (office_abgleich_v1) mit ihrem eigenen Geheimnis (verify_jwt = false).
// Je aktivem Projekt: die Meilensteine der nächsten drei Wochen aus den Terminplänen, dazu die Absätze des Projektwissens,
// die von ihnen sprechen (Auswahl ohne KI, _office/fristen-wissen.mjs). Nur dann fragt sie das Modell, ob ein Absatz eine
// Frist unhaltbar oder überholt macht, und übernimmt nur Befunde mit wörtlichem Zitat. Neue Hinweise landen in
// office_abgleich_hinweise; die Datenbank schickt daraus allen im Projektteam eine Mitteilung (Auslöser). Erledigt wird
// ein Hinweis nur, wenn sich Terminplan oder Wissen nachweisbar geändert haben. Mit {probe: true} schreibt sie nichts und
// gibt die Befunde nur zurück. Sie ändert nie einen Terminplan, eine Seite oder eine Aufgabe.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";
import {auftragUndInhalt} from "../_office/ki-anfrage.mjs";
import {ANWEISUNG, SCHEMA, auswahl, befundePruefen, eingabe, erledigtGrund, fristenAus, heuteBerlin, meilensteine, schluessel} from "../_office/fristen-wissen.mjs";

const MODELL = Deno.env.get("TBA_OFFICE_ABGLEICH_MODEL") || "gpt-6-luna";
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

async function modellFragen(schluesselOpenAI: string, text: string) {
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", signal: AbortSignal.timeout(60000),
    headers: {"Authorization": "Bearer " + schluesselOpenAI, "Content-Type": "application/json"},
    body: JSON.stringify({
      model: MODELL, store: false, max_output_tokens: 1800, reasoning: {effort: "low"},
      ...auftragUndInhalt(ANWEISUNG, [{type: "input_text", text}]),
      text: {format: {type: "json_schema", name: "office_abgleich_v1", strict: true, schema: SCHEMA}}
    })
  });
  if (!r.ok) throw new Error("ki_" + r.status);
  const payload = await r.json();
  const ausgabe = (payload?.output || []).flatMap((o: any) => o?.content || []).find((c: any) => c?.type === "output_text")?.text || "";
  return {payload, ausgabe};
}

Deno.serve(async req => {
  if (req.method !== "POST") return antwort(405, {error: "method_not_allowed"});
  let body: any = {};
  try { body = await req.json(); } catch { return antwort(400, {error: "invalid_json"}); }
  const url = Deno.env.get("SUPABASE_URL") || "", service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !service) return antwort(401, {error: "unauthorized"});
  const sb = createClient(url, service, {auth: {persistSession: false, autoRefreshToken: false}});
  const {data: geheim} = await sb.from("isabella_runtime_secrets").select("value").eq("key", "office_abgleich").maybeSingle();
  if (!geheim?.value || !geheimnisPasst(String(body?.secret || ""), String(geheim.value))) return antwort(401, {error: "unauthorized"});

  const probe = body?.probe === true, heute = heuteBerlin();
  const openai = Deno.env.get("TBA_OFFICE_OPENAI_API_KEY") || "";
  const bericht: any = {heute, probe, projekte: 0, gefragt: 0, neu: 0, erledigt: 0, befunde: [], fehler: []};
  const {data: projekte, error: pFehler} = await sb.from("office_projects").select("id,number,name").eq("status", "aktiv").limit(60);
  if (pFehler) return antwort(500, {error: "projects_unavailable"});

  for (const p of projekte || []) {
    try {
      const [plaeneR, seitenR, offenR] = await Promise.all([
        sb.from("office_terminplan_instances").select("id,state").eq("project_id", p.id).eq("is_archived", false).limit(20),
        sb.from("minds_work_memory").select("id,title,body").eq("project_id", p.id).eq("memory_type", "document_state")
          .eq("metadata->>kind", "wissensseite").eq("status", "confirmed").limit(400),
        sb.from("office_abgleich_hinweise").select("id,status,instance_id,vorgang_id,frist_datum,seite_id,absatz,schluessel")
          .eq("project_id", p.id).in("status", ["offen", "passt"]).limit(200)
      ]);
      if (plaeneR.error || seitenR.error || offenR.error) throw new Error("lesen");
      bericht.projekte++;
      const plaene = new Map((plaeneR.data || []).map((i: any) => [String(i.id), meilensteine(i.state)]));
      const seiten = new Map((seitenR.data || []).map((s: any) => [String(s.id), String(s.body || "")]));

      // Erledigt von selbst: Frist verschoben, entfernt oder vorbei, oder der Absatz steht so nicht mehr im Wissen.
      // «Passt so» bleibt als Gedächtnis stehen, damit derselbe Hinweis nicht wiederkommt.
      // Hinweise ohne Seite des Wissens kommen aus dem Projekt-Check (22.12.2026) und werden dort erledigt.
      for (const h of (offenR.data || []).filter((h: any) => h.status === "offen" && h.instance_id && h.seite_id)) {
        const grund = erledigtGrund(h, {plaene, seiten, heute});
        if (!grund || probe) continue;
        const {error} = await sb.from("office_abgleich_hinweise").update({status: "erledigt", erledigt_grund: grund, erledigt_am: new Date().toISOString()})
          .eq("id", h.id).eq("status", "offen");
        if (!error) bericht.erledigt++;
      }

      const bekannt = new Set((offenR.data || []).map((h: any) => h.schluessel));
      for (const i of plaeneR.data || []) {
        const fristen = fristenAus(i.state, heute);
        if (!fristen.length || !seiten.size) continue;
        const gewaehlt = auswahl(fristen, seitenR.data || []);
        if (!gewaehlt.fristen.length) continue;
        if (!openai) { bericht.fehler.push({projekt: p.number, fehler: "kein_ki_schluessel"}); break; }
        const {payload, ausgabe} = await modellFragen(openai, eingabe({heute, projekt: (p.number || "") + " " + (p.name || ""), gewaehlt}));
        bericht.gefragt++;
        if (!probe) await verbrauchSchreiben(sb, {funktion: "abgleich", modell: MODELL, payload, projectId: p.id, details: {fristen: gewaehlt.fristen.length}});
        for (const b of befundePruefen(ausgabe, gewaehlt)) {
          const k = await schluessel({projektId: p.id, instanzId: i.id, vorgangId: b.vorgangId, fristDatum: b.fristDatum, seiteId: b.seiteId, absatz: b.absatz});
          bericht.befunde.push({projekt: p.number, frist: b.fristName, datum: b.fristDatum, seite: b.seiteTitel, zitat: b.zitat, befund: b.befund, neu: !bekannt.has(k)});
          if (probe) continue;
          if (bekannt.has(k)) {
            await sb.from("office_abgleich_hinweise").update({geprueft_am: new Date().toISOString()}).eq("schluessel", k);
            continue;
          }
          const {error} = await sb.from("office_abgleich_hinweise").insert({
            project_id: p.id, instance_id: i.id, vorgang_id: b.vorgangId, frist_name: b.fristName, frist_datum: b.fristDatum,
            seite_id: b.seiteId, seite_titel: b.seiteTitel, absatz: b.absatz, zitat: b.zitat, befund: b.befund, schluessel: k
          });
          if (!error) { bericht.neu++; bekannt.add(k); }
          else if (error.code !== "23505") throw new Error("schreiben");
        }
      }
    } catch (e) {
      bericht.fehler.push({projekt: p.number, fehler: e instanceof Error ? e.message.slice(0, 40) : "unbekannt"});
    }
  }
  if (!probe) bericht.befunde = bericht.befunde.length;
  console.log("office_abgleich", JSON.stringify({projekte: bericht.projekte, gefragt: bericht.gefragt, neu: bericht.neu, erledigt: bericht.erledigt, fehler: bericht.fehler.length}));
  return antwort(200, bericht);
});
