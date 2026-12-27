// TBA Office · Vorschriften im Wortlaut (25.12.2026, Claude, auf Wunsch von Edgar Martínez). pg_cron ruft die Funktion nachts mit ihrem
// eigenen Geheimnis (office_vorschriften, verify_jwt = false). Jeder Aufruf nimmt sich die vier Vorschriften vor, deren Abgleich am längsten
// zurückliegt: holen, lesen (lesen.mjs), ablegen. Ob sich etwas geändert hat, entscheidet die Datenbank (office_vorschrift_speichern); dort
// bleibt auch die alte Fassung. Scheitert eine Quelle, steht der Grund bei der Vorschrift und der bisherige Text bleibt.
// Was aus einem PDF stammt (art 'ablage'), ändert sich selten: Es ist einmal in der Woche dran. Steht auf der amtlichen Seite eine andere Ausgabe, hält
// fehler das fest («neue_ausgabe …»); der bisherige Text bleibt, und die Seite sagt es dazu.
// Danach liest sie im Bundesgesetzblatt weiter (gesetzblatt.mjs), bis nichts Neues mehr kommt: höchstens drei Seiten je Aufruf, mit der Pause, die die
// Seite verlangt, und in den Gesetzblättern der acht Länder, die es Maschinen erlauben (landesblatt.mjs). Und sie hält fest, welche Sätze (vorschriften-themen.js) und Zahlen (vorschriften-werte.js) im geltenden Wortlaut keinen Halt mehr
// haben (ohne_halt).
//   {secret, nur?: ["by-baybo"], warten?: true}   nur: diese und auch, wenn sie heute schon geprüft sind; warten: antwortet mit dem Bericht
//   {secret, probe: true, nur: […]}               liest und zählt, schreibt nichts
//   {secret, probe: true, blatt: [2026, 426]}     liest eine Nummer des Bundesgesetzblatts, schreibt nichts
//   {secret, landesblatt: "BW", probe?: true, ab?: [2026, 120]}   liest im Gesetzblatt eines Landes weiter; mit probe ab einer Nummer, ohne etwas zu schreiben
//   {secret, amtlich: "https://…", bytes?: "0-999999"}   reicht eine Seite oder Datei der Häuser weiter, die nur hier antworten (nurHier in quellen.mjs), oder ein Stück davon; schreibt nichts
// Vor jeder amtlichen Seite liest sie robots.txt (robots.mjs) und nennt sich beim Namen; was ein Haus nicht erlaubt, holt sie nicht.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {LESUNG, ausAblage, ausBeiden, ausByrecht, ausGii, ausMarkdown, ausRevosax, ausZip, auswahl, besserGelesen, seitentext, volltext} from "./lesen.mjs";
import {VORSCHRIFTEN as LISTE, bundAdressen, nurHier} from "./quellen.mjs";
import {grundDagegen} from "./robots.mjs";
import {getDocumentProxy} from "npm:unpdf@1.8.1";
import {angekuendigtVon, ausSeite, betroffen, seiteVon, weiterlesen} from "./gesetzblatt.mjs";
import {ANFANG, LAENDER as LANDESBLAETTER, QUELLE, mitBlatt, weiterlesen as landWeiter} from "./landesblatt.mjs";
import "../_office/vorschriften-themen.js";
import "../_office/vorschriften-verweis.js";
import "../_office/vorschriften-kern.js";
import "../_office/vorschriften-werte.js";
import "../_office/vorschriften-pruefen.js";
import bwLbo from "./bw-lbo.json" with {type: "json"};

const ABLAGE = "https://raw.githubusercontent.com/TBArchitekten/tbarchitekten.github.io/main/vorschriften-texte/";
const JE_LAUF = 4, ZWEITE = 100000, RUHE = 20 * 3600e3, WOCHE = 6.5 * 864e5, BLATT_RUHE = 12 * 3600e3, DATEIEN: Record<string, unknown> = {"bw-lbo.json": bwLbo};
const KOPF = {"User-Agent": "TBA-Office (Titus Bernhard Architekten; naechtlicher Abgleich)"};
// Das Amtsblatt des Saarlandes gibt Programmen, deren Kennung es nicht einordnen kann, eine leere Seite für alte Telefone. In der üblichen Schreibweise für Programme liest es denselben Namen.
const KOPF_UEBLICH = {"User-Agent": "Mozilla/5.0 (compatible; TBA-Office/1.0; Titus Bernhard Architekten, naechtlicher Abgleich)"};
const kopf = (url: string) => new URL(url).hostname === "www.amtsblatt.saarland.de" ? KOPF_UEBLICH : KOPF;
// deno-lint-ignore no-explicit-any
const VORSCHRIFTEN = LISTE as readonly any[], K = (globalThis as any).TBA_VORSCHRIFTEN, heuteHier = () => new Date().toLocaleDateString("sv-SE", {timeZone: "Europe/Berlin"});

// Vergleich in gleicher Zeit, damit die Antwortzeit nichts über das Geheimnis verrät.
function geheimnisPasst(gegeben: string, erwartet: string) {
  const a = new TextEncoder().encode(gegeben), b = new TextEncoder().encode(erwartet);
  if (!b.length || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const antwort = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers: {"Content-Type": "application/json"}});

// Was ein Haus erlaubt, gilt für einen Aufruf. Unsere eigene Ablage und die offenen Sammlungen auf GitHub fragt niemand.
let haeuser = new Map();
async function holeRobots(url: string) {
  const r = await fetch(url, {headers: kopf(url), redirect: "follow", signal: AbortSignal.timeout(12000)});
  return {status: r.status, text: (await r.text()).slice(0, 2e5)};
}
// Eine Adresse rufen: zuerst robots.txt ihres Hauses, auch nach jeder Weiterleitung. nur: welche Adressen überhaupt gemeint sind. stueck: nur diese Bytes («0-999999»).
async function rufe(url: string, frage?: unknown, formular = false, nur?: (adresse: string) => boolean, stueck = "") {
  for (let i = 0; i < 6; i++) {
    if (nur && !nur(url)) throw new Error("nicht_bestellt: " + url.slice(0, 160));
    if (!url.startsWith("https://raw.githubusercontent.com/")) { const grund = await grundDagegen(url, holeRobots, haeuser); if (grund) throw new Error(grund); }
    const r = await fetch(url, {headers: frage ? {...kopf(url), ...(formular ? {"X-Requested-With": "XMLHttpRequest"} : {}), "Content-Type": formular ? "application/x-www-form-urlencoded; charset=UTF-8" : "application/json"} : {...kopf(url), ...(stueck ? {Range: "bytes=" + stueck} : {})}, redirect: "manual", signal: AbortSignal.timeout(25000), ...(frage ? {method: "POST", body: formular ? new URLSearchParams(frage as Record<string, string>).toString() : JSON.stringify(frage)} : {})}), weiter = r.headers.get("location");
    if (r.status < 300 || r.status > 399 || !weiter) return r;
    await r.body?.cancel();url = new URL(weiter, url).href;
  }
  throw new Error("quelle_leitet_im_kreis");
}
async function hole(url: string, grenze: number) {
  const r = await rufe(url);
  if (!r.ok) { await r.body?.cancel(); throw new Error("quelle_" + r.status); }
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length > grenze) throw new Error("quelle_zu_gross");
  return b;
}
// Eine Seite oder Datei der bestellten Häuser, wie sie dort liegt: Text als Text, alles andere in base64. Was sie ist, steht im Kopf der Antwort.
// Ein ganzer Jahrgang ist zu groß für einen Aufruf: Dann nennt die Antwort die Größe, und stueck holt nur einen Teil («0-999999», «-999999» das Ende).
async function amtlich(adresse: string, stueck = "") {
  if (stueck && !/^(\d{1,10}-\d{0,10}|-\d{1,8})$/.test(stueck)) throw new Error("stueck_unklar");
  const r = await rufe(adresse, undefined, false, nurHier, stueck), art = r.headers.get("content-type") || "", lang = Number(r.headers.get("content-length")) || 0;
  if (lang > 25e6) { await r.body?.cancel(); throw new Error("quelle_zu_gross: " + lang); }
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length > 25e6) throw new Error("quelle_zu_gross: " + b.length);
  let inhalt = "";
  if (/^(text\/|application\/(json|xml|xhtml))/i.test(art)) inhalt = new TextDecoder(/iso-8859/i.test(art) ? "windows-1252" : "utf-8").decode(b);
  else for (let i = 0; i < b.length; i += 32766) inhalt += btoa(String.fromCharCode(...b.subarray(i, i + 32766)));
  return new Response(inhalt, {headers: {"Content-Type": "text/plain; charset=utf-8", "X-Quelle": [r.status, b.length, art.replace(/[^ -~]/g, "").slice(0, 80), (r.headers.get("content-range") || "").replace(/[^ -~]/g, "").slice(0, 60)].join(" | ")}});
}
// deno-lint-ignore no-explicit-any
async function lies(v: any) {
  if (v.art === "byrecht") {
    const zip = await hole("https://www.gesetze-bayern.de/Content/Zip/" + v.quelle, 20e6), xml = await ausZip(zip, (n: string) => /^bayportalnorm\/.*\.xml$/i.test(n));
    if (!xml) throw new Error("zip_ohne_text");
    return auswahl(ausByrecht(new TextDecoder().decode(xml)), v.teil);
  }
  if (v.art === "bund") {
    // Das amtliche XML und eine zweite Sammlung derselben Texte. Ist das XML dort älter, gilt, was die zweite anders sagt (quellen.mjs, lesen.mjs).
    const adressen = bundAdressen(v), [xml, md] = await Promise.all([hole(adressen.xml, 8e6).catch(e => String(e?.message || e)), hole(adressen.md, 8e6).catch(e => String(e?.message || e))]);
    const x = typeof xml === "string" ? null : ausGii(new TextDecoder().decode(xml), {teil: v.teil || ""}), m = typeof md === "string" ? null : auswahl(ausMarkdown(new TextDecoder().decode(md)), v.teil);
    if (!x && !m) throw new Error(String(xml));
    return ausBeiden(x, m, v.abzug);
  }
  if (v.art === "land") {
    const md = await hole("https://raw.githubusercontent.com/Gesetze-fuer-KI/landesrecht-" + v.land.toLowerCase() + "/main/" + v.quelle, 8e6);
    return auswahl(ausMarkdown(new TextDecoder().decode(md), {land: v.land, heute: heuteHier(), berichtigt: v.berichtigt || []}), v.teil);
  }
  if (v.art === "ablage") return ausAblage(JSON.parse(new TextDecoder().decode(await hole(ABLAGE + v.quelle, 12e6))), heuteHier());
  if (v.art === "revosax") return auswahl(ausRevosax(new TextDecoder().decode(await hole("https://www.revosax.sachsen.de/vorschrift/" + v.quelle, 8e6)), {heute: heuteHier(), nummern: v.nummern === true}), v.teil);
  // deno-lint-ignore no-explicit-any
  const teile = DATEIEN[v.quelle] as any[];
  if (!teile) throw new Error("datei_fehlt");
  return {giltAb: v.giltAb || "", stand: v.stand || "", angekuendigt: [], teile: teile.map(t => ({...t, volltext: volltext(t.inhalt, {saetze: false})}))};
}

// Liegt auf der amtlichen Seite noch dieselbe Ausgabe? Jede Seite wird je Aufruf einmal geholt.
// deno-lint-ignore no-explicit-any
async function andereAusgabe(v: any, seiten: Map<string, Promise<string>>) {
  if (!v.wache) return "";
  const seite = v.seite || v.url;
  if (!seiten.has(seite)) seiten.set(seite, hole(seite, 8e6).then(b => seitentext(new TextDecoder().decode(b))));
  try { return (await seiten.get(seite))!.includes(v.wache) ? "" : "neue_ausgabe: Auf der amtlichen Seite steht nicht mehr «" + v.wache.slice(0, 160) + "»"; }
  catch (e) { return "ausgabe_ungeprueft: " + String((e as Error)?.message || e).slice(0, 120); }
}

// ---------- Bundesgesetzblatt ----------
// Eine Nummer; null, wenn es sie (noch) nicht gibt.
async function holeBlatt(url: string) {
  const r = await rufe(url);
  if (r.status === 404) { await r.body?.cancel(); return null; }
  if (!r.ok) { await r.body?.cancel(); throw new Error("gesetzblatt_" + r.status); }
  return (await r.text()).slice(0, 2e6);
}
// Was für eines unserer Gesetze verkündet ist, aus den letzten achtzehn Monaten
// deno-lint-ignore no-explicit-any
async function blaetterLesen(sb: any) {
  const {data, error} = await sb.from("office_gesetzblatt").select("jahr,nr,titel,am,ausgefertigt_am,betrifft,url").neq("betrifft", "{}").gte("am", new Date(Date.now() - 548 * 864e5).toISOString().slice(0, 10)).order("am", {ascending: false}).limit(400);
  if (error) throw new Error("gesetzblatt_lesen: " + error.message);
  return data || [];
}
// deno-lint-ignore no-explicit-any
async function gesetzblatt(sb: any) {
  const {data, error} = await sb.from("office_gesetzblatt").select("jahr,nr,geprueft_am").order("jahr", {ascending: false}).order("nr", {ascending: false}).limit(1);
  if (error) throw new Error("gesetzblatt_stand: " + error.message);
  const letzte = data?.[0];if (!letzte || letzte.geprueft_am && Date.parse(letzte.geprueft_am) > Date.now() - BLATT_RUHE) return null;
  const heute = heuteHier(), {neu, fertig, fehler} = await weiterlesen(letzte, heute, holeBlatt), ende = neu.at(-1) || letzte;
  if (neu.length) {
    const r = await sb.from("office_gesetzblatt").upsert(neu.map(b => ({jahr: b.jahr, nr: b.nr, titel: b.titel, am: b.am, ausgefertigt_am: b.ausgefertigt || null, fna: b.fna, betrifft: b.betrifft, url: b.url})), {onConflict: "jahr,nr"});
    if (r.error) throw new Error("gesetzblatt_ablegen: " + r.error.message);
  }
  if (fertig) await sb.from("office_gesetzblatt").update({geprueft_am: new Date().toISOString()}).eq("jahr", ende.jahr).eq("nr", ende.nr);
  // Der Kopf der betroffenen Gesetze weiß es noch in derselben Nacht.
  const ids = [...new Set(neu.flatMap(b => b.betrifft))];
  if (ids.length) {
    const blaetter = await blaetterLesen(sb), {data: koepfe} = await sb.from("office_vorschriften").select("id,stand").in("id", ids);
    for (const k of koepfe || []) await sb.from("office_vorschriften").update({angekuendigt: angekuendigtVon(VORSCHRIFTEN.find(v => v.id === k.id), k.stand, blaetter, heute)}).eq("id", k.id);
  }
  if (fehler) throw new Error(fehler);
  return {gelesen: neu.map(b => b.jahr + "/" + b.nr), betrifft: ids, fertig};
}
// ---------- Gesetzblätter der Länder ----------
// Ein PDF als Text, Spalte nach Spalte, wie es gesetzt ist
async function pdfText(b: Uint8Array) {
  const pdf = await getDocumentProxy(b);let t = "";
  // deno-lint-ignore no-explicit-any
  for (let n = 1; n <= Math.min(pdf.numPages, 150); n++) { for (const x of (await (await pdf.getPage(n)).getTextContent()).items as any[]) t += (x.str || "") + (x.hasEOL ? "\n" : "");t += "\n"; }
  return t;
}
const HAUS = {
  warte: (ms: number) => new Promise(ok => setTimeout(ok, ms)),
  text: async (url: string, frage?: unknown, formular = false) => {
    const r = await rufe(url, frage, formular);if (r.status === 404) { await r.body?.cancel();return null; }
    if (!r.ok) { await r.body?.cancel();throw new Error("landesblatt_" + r.status); }
    return (await r.text()).slice(0, 12e6);
  },
  // null: Diese Nummer gibt es nicht. Ein Blatt von mehr als 15 MB (Haushaltspläne, Karten) bleibt ungelesen und zählt trotzdem als gesehen.
  pdf: async (url: string) => {
    const r = await rufe(url);if (r.status === 404) { await r.body?.cancel();return null; }
    if (!r.ok) { await r.body?.cancel();throw new Error("landesblatt_" + r.status); }
    if (Number(r.headers.get("content-length") || 0) > 15e6) { await r.body?.cancel();return ""; }
    const b = new Uint8Array(await r.arrayBuffer());
    return b[0] !== 0x25 || b[1] !== 0x50 ? null : b.length > 15e6 ? "" : await pdfText(b);
  }
};
// deno-lint-ignore no-explicit-any
async function landzeilen(sb: any) {
  const {data, error} = await sb.from("office_landesblatt").select("land,jahr,nr,titel,am,betrifft,url").neq("betrifft", "{}").gte("am", new Date(Date.now() - 548 * 864e5).toISOString().slice(0, 10)).order("am", {ascending: false}).limit(400);
  if (error) throw new Error("landesblatt_lesen: " + error.message);
  return data || [];
}
/* Ein Land je Aufruf: das, dessen Blatt am längsten nicht angesehen ist, höchstens zweimal am Tag. */
// deno-lint-ignore no-explicit-any
async function landesblatt(sb: any, nur = "") {
  // deno-lint-ignore no-explicit-any
  const stand = await Promise.all(LANDESBLAETTER.filter(l => !nur || l === nur).map(async (land): Promise<any> => {
    const {data, error} = await sb.from("office_landesblatt").select("land,jahr,nr,am,geprueft_am").eq("land", land).order("jahr", {ascending: false}).order("nr", {ascending: false}).limit(1);
    if (error) throw new Error("landesblatt_stand: " + error.message);
    // deno-lint-ignore no-explicit-any
    return data?.[0] || {land, ...(ANFANG as any)[land], geprueft_am: null};
  }));
  const wann = (x: {geprueft_am: string | null}) => x.geprueft_am ? Date.parse(x.geprueft_am) : 0, l = stand.filter(x => nur || wann(x) < Date.now() - BLATT_RUHE).sort((a, b) => wann(a) - wann(b))[0];
  if (!l) return null;
  const heute = heuteHier();
  try {
    const {neu, fertig} = await landWeiter(l.land, l, heute, HAUS), ende = neu.at(-1) || l;
    // Steht hinter der letzten Nummer nichts, ist sie geprüft; auch die erste, mit der ein Land beginnt.
    // deno-lint-ignore no-explicit-any
    const zeilen = [...(neu.length ? neu : [{land: l.land, jahr: l.jahr, nr: l.nr, am: l.am, titel: "", url: (QUELLE as any)[l.land], betrifft: []}])].map((z: any, i: number, a: any[]) => ({...z, ...(fertig && i === a.length - 1 ? {geprueft_am: new Date().toISOString()} : {})}));
    if (neu.length || !l.geprueft_am) { for (const z of zeilen) { const r = await sb.from("office_landesblatt").upsert(z, {onConflict: "land,jahr,nr"});if (r.error) throw new Error("landesblatt_ablegen: " + r.error.message); } }
    else if (fertig) await sb.from("office_landesblatt").update({geprueft_am: new Date().toISOString()}).eq("land", l.land).eq("jahr", l.jahr).eq("nr", l.nr);
    // deno-lint-ignore no-explicit-any
    const ids = [...new Set(neu.flatMap((b: any) => b.betrifft))] as string[];
    if (ids.length) {
      const da = await landzeilen(sb), {data: koepfe} = await sb.from("office_vorschriften").select("id,angekuendigt").in("id", ids);
      for (const k of koepfe || []) await sb.from("office_vorschriften").update({angekuendigt: mitBlatt(VORSCHRIFTEN.find(v => v.id === k.id), k.angekuendigt, da)}).eq("id", k.id);
    }
    // deno-lint-ignore no-explicit-any
    return {land: l.land, bis: ende.jahr + "/" + ende.nr, gelesen: neu.map((b: any) => b.jahr + "/" + b.nr), betrifft: ids, fertig};
  } catch (e) {
    // Antwortet ein Haus nicht, kommen die anderen trotzdem an die Reihe: Dieses versucht es beim nächsten Mal wieder.
    const spaeter = {geprueft_am: new Date(Date.now() - BLATT_RUHE + 40 * 60e3).toISOString()};
    // deno-lint-ignore no-explicit-any
    if (l.geprueft_am) await sb.from("office_landesblatt").update(spaeter).eq("land", l.land).eq("jahr", l.jahr).eq("nr", l.nr);else await sb.from("office_landesblatt").upsert({land: l.land, jahr: l.jahr, nr: l.nr, am: l.am, titel: "", url: (QUELLE as any)[l.land], betrifft: [], ...spaeter}, {onConflict: "land,jahr,nr"});
    throw new Error(l.land + " " + String((e as Error)?.message || e));
  }
}
// Welche Sätze (vorschriften-themen.js) und welche Zahlen (vorschriften-werte.js) zu diesem Gesetz im geltenden Wortlaut nicht mehr stehen: Dafür fehlt dort eine
// neue Zeile. Eine Zahl ohne Halt rechnet auf der Seite schon nicht mehr mit.
// deno-lint-ignore no-explicit-any
function ohneHalt(kopf: any, teile: any[]) {
  // deno-lint-ignore no-explicit-any
  const da = new Map(teile.map(t => [kopf.id + " " + t.schluessel, t])), heute = heuteHier(), r: any[] = [];
  for (const t of K.THEMEN) for (const land of ["BUND", "BY", "BW"]) for (const z of K.zeilen(t, land)) {
    if (z.v !== kopf.id) continue;const k = z.v + " " + z.s;if (!da.has(k)) da.set(k, null);
    if (["weg", "fehlt"].includes(K.pruefe(z, da, heute, kopf))) r.push({thema: t.id, stelle: z.s + (z.a ? "/" + z.a : ""), satz: String(z.satz).slice(0, 160)});
  }
  for (const z of (globalThis as any).TBA_VORSCHRIFTEN_PRUEFEN.alleZellen()) {
    if (z.v !== kopf.id) continue;const k = z.v + " " + z.s;if (!da.has(k)) da.set(k, null);
    if (["weg", "fehlt"].includes(K.pruefe(z, da, heute, kopf))) r.push({thema: "zahl:" + z.zeile, stelle: z.s + (z.a ? "/" + z.a : ""), satz: String(z.satz || z.anker?.[0] || "").slice(0, 160)});
  }
  return r.slice(0, 60);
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
  haeuser = new Map();
  const lauf = async () => {
    // Die Köpfe folgen quellen.mjs: neue Vorschriften kommen dazu, Namen und Links werden nachgezogen.
    if (!probe) {
      const {error} = await sb.from("office_vorschriften").upsert(VORSCHRIFTEN.map(v => ({id: v.id, land: v.land, kuerzel: v.kuerzel, titel: v.titel, einheit: v.einheit, gruppe: v.gruppe, url: v.url, muster: v.muster, sortierung: v.sortierung})), {onConflict: "id"});
      if (error) throw new Error("koepfe: " + error.message);
    }
    const {data: koepfe, error: lesefehler} = probe ? {data: [], error: null} : await sb.from("office_vorschriften").select("id,versucht_am,angekuendigt,lesung");
    if (lesefehler) throw new Error("koepfe_lesen: " + lesefehler.message);
    const zuletzt = new Map((koepfe || []).map((k: {id: string; versucht_am: string | null}) => [k.id, k.versucht_am ? Date.parse(k.versucht_am) : 0]));
    // Der Tag einer angekündigten Änderung ist da: Dann wartet auch ein Text aus der Ablage keine Woche.
    const faellig = new Set((koepfe || []).filter((k: {versucht_am: string | null; angekuendigt: {ab?: string}[] | null}) => (k.angekuendigt || []).some(x => x.ab && x.ab <= heuteHier() && String(k.versucht_am || "").slice(0, 10) <= x.ab)).map((k: {id: string}) => k.id));
    const dran = nur ? VORSCHRIFTEN.filter(v => nur.includes(v.id))
      : VORSCHRIFTEN.filter(v => (zuletzt.get(v.id) || 0) < Date.now() - (v.art === "ablage" && !faellig.has(v.id) ? WOCHE : RUHE)).sort((a, b) => (zuletzt.get(a.id) || 0) - (zuletzt.get(b.id) || 0) || a.sortierung - b.sortierung).slice(0, JE_LAUF);
    // deno-lint-ignore no-explicit-any
    const bericht: any[] = [];
    // deno-lint-ignore no-explicit-any
    let blaetter: any[] = [], laenderblaetter: any[] = [];
    const seiten = new Map<string, Promise<string>>();
    if (!probe && dran.some(v => v.art === "bund")) blaetter = await blaetterLesen(sb).catch(e => { console.error("gesetzblatt", String(e?.message || e).slice(0, 200)); return []; });
    // Fehlen die Zeilen gerade, bleibt an einem Gesetz stehen, was aus dem Gesetzblatt schon dort steht.
    let landDa = true;if (!probe && dran.some(v => v.land in ANFANG && v.art === "ablage")) laenderblaetter = await landzeilen(sb).catch(e => { console.error("landesblatt", String(e?.message || e).slice(0, 200));landDa = false;return []; });
    for (const v of dran) {
      try {
        const g = await lies(v), anders = await andereAusgabe(v, seiten);
        if (g.teile.length < (v.teil ? 1 : 3)) throw new Error("zu_wenig_gelesen: " + g.teile.length);
        if (probe) { bericht.push({id: v.id, giltAb: g.giltAb, stand: g.stand, teile: g.teile.length, angekuendigt: g.angekuendigt, ...(anders ? {anders} : {})}); continue; }
        // Zwei Sammlungen, ein Gesetz: Wechselt nur die Lesung, ist das keine neue Fassung. Die Zahl der Lesung springt dann einmal hin und bleibt dort.
        let lesung = LESUNG + 100 * (g.lesung || v.lesung || 0);
        if (v.art === "bund") {
          const da = Number((koepfe || []).find((k: {id: string}) => k.id === v.id)?.lesung), andere = lesung + ZWEITE;
          if (da === lesung || da === andere) {
            const {data: alt, error: altfehler} = await sb.from("office_vorschrift_teile").select("schluessel,nr,titel,inhalt,volltext").eq("vorschrift_id", v.id).is("gilt_bis", null).limit(1000);
            if (altfehler) throw new Error("teile_lesen: " + altfehler.message);
            const b = besserGelesen(alt || [], g.teile);g.teile = b.teile;lesung = b.nurLesung ? (da === lesung ? andere : lesung) : da;
          }
        }
        const {data, error} = await sb.rpc("office_vorschrift_speichern", {p: {id: v.id, gilt_ab: g.giltAb || "", stand: g.stand, angekuendigt: v.art === "bund" ? angekuendigtVon(v, g.stand, blaetter, heuteHier()) : landDa ? mitBlatt(v, g.angekuendigt, laenderblaetter) : [...g.angekuendigt, ...((koepfe || []).find((k: {id: string}) => k.id === v.id)?.angekuendigt || []).filter((x: {ab?: string}) => !x.ab)], lesung, teile: g.teile}});
        if (error) throw new Error(error.message);
        const {data: kopf} = await sb.from("office_vorschriften").select("id,gilt_ab,angekuendigt,fassungen,ohne_halt").eq("id", v.id).maybeSingle(), halt = kopf ? ohneHalt(kopf, g.teile) : [];
        if (kopf && JSON.stringify(halt) !== JSON.stringify(kopf.ohne_halt)) await sb.from("office_vorschriften").update({ohne_halt: halt}).eq("id", v.id);
        if (halt.length) console.warn("vorschriften_ohne_halt", v.id, halt.length, halt.map(x => x.thema + " " + x.stelle).join(", ").slice(0, 400));
        if (anders) { console.warn("vorschrift", v.id, anders); await sb.from("office_vorschriften").update({fehler: anders.slice(0, 280)}).eq("id", v.id); }
        bericht.push({id: v.id, ...(anders ? {anders} : {}), teile: data.teile, erst: data.erst, geaendert: data.geaendert.length, neu: data.neu.length, entfallen: data.entfallen.length, ohne_halt: halt.length});
      } catch (e) {
        const grund = String((e as Error)?.message || e).slice(0, 280);
        console.error("vorschrift", v.id, grund);
        if (!probe) await sb.from("office_vorschriften").update({fehler: grund, versucht_am: new Date().toISOString()}).eq("id", v.id);
        bericht.push({id: v.id, fehler: grund});
      }
    }
    // Zuletzt, damit seine Pausen kein Gesetz aufhalten; mit nur: […] nicht.
    let blatt: unknown = null;
    if (!probe && !nur) try { blatt = await gesetzblatt(sb); } catch (e) { const grund = String((e as Error)?.message || e).slice(0, 200);console.error("gesetzblatt", grund);blatt = {fehler: grund}; }
    let land: unknown = null;
    if (!probe && !nur && (blatt === null || (blatt as {fehler?: string}).fehler)) try { land = await landesblatt(sb); } catch (e) { const grund = String((e as Error)?.message || e).slice(0, 200);console.error("landesblatt", grund);land = {fehler: grund}; }
    return {ok: true, bericht, blatt, land};
  };
  if (body?.amtlich) { try { return await amtlich(String(body.amtlich), String(body.bytes || "")); } catch (e) { return antwort(200, {ok: false, grund: String((e as Error)?.message || e).slice(0, 200)}); } }
  if (body?.landesblatt) {
    const land = String(body.landesblatt);if (!LANDESBLAETTER.includes(land)) return antwort(400, {error: "landesblatt"});
    const [jahr, nr] = (Array.isArray(body?.ab) ? body.ab : []).map(Number);
    // deno-lint-ignore no-explicit-any
    try { return antwort(200, probe ? await landWeiter(land, {...(ANFANG as any)[land], ...(jahr && Number.isInteger(nr) ? {jahr, nr, am: jahr + "-01-01"} : {})}, heuteHier(), HAUS) : {ok: true, land: await landesblatt(sb, land)}); }
    catch (e) { return antwort(502, {error: String((e as Error)?.message || e).slice(0, 200)}); }
  }
  if (probe && Array.isArray(body?.blatt)) {
    const [jahr, nr] = body.blatt.map(Number);if (!Number.isInteger(jahr) || !Number.isInteger(nr)) return antwort(400, {error: "blatt"});
    try { const h = await holeBlatt(seiteVon(jahr, nr)), b = h === null ? null : ausSeite(h);return antwort(200, {ok: true, blatt: b && {...b, betrifft: betroffen(b)}}); } catch (e) { return antwort(502, {error: String((e as Error)?.message || e).slice(0, 120)}); }
  }
  if (probe || body?.warten === true) {
    try { return antwort(200, await lauf()); } catch (e) { console.error("vorschriften_fehler", String((e as Error)?.message || e).slice(0, 200)); return antwort(500, {error: "vorschriften_failed"}); }
  }
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime, arbeit = lauf().catch(e => console.error("vorschriften_fehler", String((e as Error)?.message || e).slice(0, 200)));
  if (er?.waitUntil) er.waitUntil(arbeit); else await arbeit;
  return antwort(202, {ok: true, gestartet: true});
});
