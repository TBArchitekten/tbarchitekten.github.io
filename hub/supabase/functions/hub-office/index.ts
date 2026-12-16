// Pages (früher Projekt-Hub; Name seit 08.12.2026, Gari) · hub-office (08.12.2026, Claude; Gari, 07.12.2026: «Tienes mi OK
// hazlo como propones»). Die Vorschau (08.12.2026, Gari: «no pude entrar a ver una») zeigt jedem, der das Projekt im Office
// lesen kann, die Seite so, wie die Bauherrschaft sie sieht: dieselben Regeln wie in der Datenbank (sichtbareDokumente).
// Läuft im Supabase-Projekt von Pages (nicht im Office). Das Werkzeug «Pages» im TBA Office ruft sie mit der
// Anmeldung der Person im Office auf; die Funktion prüft diese Anmeldung beim Office selbst (Konto, aktives Mitglied,
// Projekt lesbar) und lässt Verwalten nur der Projektleitung des Projekts oder einem Admin des Office zu. Erst dann
// schreibt sie mit der Service-Rolle des Hub. Dateien holt sie mit derselben Anmeldung aus dem Desktop des Office
// (dort prüft die Datenbank des Office den Zugriff). Kein geteiltes Geheimnis, keine Schlüssel im Browser.
import { createClient } from "npm:@supabase/supabase-js@2.57.0";
import { ROLLEN, HUB_SEITE, slugAus, startpasswort, pruefeEmail, dateiname, istTag, pruefeTermine, bereicheAus, sichtbareDokumente } from "./logik.mjs";

const OFFICE_URL = "https://ynzsbemisjvfgbqcqliq.supabase.co";
const OFFICE_KEY = "sb_publishable_A59RSOlLQ71V8hEnexaLZA_GFSyMIgR";
const ERLAUBT = new Set(["https://tbarchitekten.github.io"]);
const BUCKET = "project-hub";
const MAX_DATEI = 60 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const hub = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  { auth: { persistSession: false, autoRefreshToken: false } });

class Fehler extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }
const MELDUNG: Record<string, string> = {
  office_anmeldung: "Bitte im Office neu anmelden.",
  kein_mitglied: "Kein aktiver Zugang zum Office.",
  kein_projekt: "Dieses Projekt ist für dieses Konto nicht sichtbar.",
  nur_projektleitung: "Pages verwaltet die Projektleitung (oder ein Admin).",
  kein_hub: "Für dieses Projekt gibt es noch keine Seite in Pages.",
};
function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ERLAUBT.has(origin) ? origin : "https://tbarchitekten.github.io",
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const antwort = (data: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) } });

// Anfragen an das Office mit der Anmeldung der Person: die Datenbank des Office prüft, was sie sehen darf.
async function office(pfad: string, token: string, init: RequestInit = {}) {
  return await fetch(OFFICE_URL + pfad, { ...init, headers: { apikey: OFFICE_KEY, Authorization: "Bearer " + token, ...(init.headers || {}) } });
}
async function officeZeilen(pfad: string, token: string) {
  const r = await office(pfad, token, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Fehler(r.status === 401 ? 401 : 502, r.status === 401 ? "office_anmeldung" : "office_fehler", "Das Office antwortet gerade nicht.");
  return await r.json();
}
type Pruefung = { userId: string; name: string; projekt: { id: string; number: string; name: string; status: string }; darfVerwalten: boolean };
async function pruefeOffice(token: string, projektId: string): Promise<Pruefung> {
  const u = await office("/auth/v1/user", token);
  if (!u.ok) throw new Fehler(401, "office_anmeldung", MELDUNG.office_anmeldung);
  const user = await u.json();
  if (!UUID.test(String(user?.id || ""))) throw new Fehler(401, "office_anmeldung", MELDUNG.office_anmeldung);
  const [mitglied] = await officeZeilen("/rest/v1/office_members?select=role,is_active,display_name&user_id=eq." + user.id, token);
  if (!mitglied?.is_active) throw new Fehler(403, "kein_mitglied", MELDUNG.kein_mitglied);
  const [projekt] = await officeZeilen("/rest/v1/office_projects?select=id,number,name,status,projektleiter_id&id=eq." + projektId, token);
  if (!projekt) throw new Fehler(404, "kein_projekt", MELDUNG.kein_projekt);
  return { userId: user.id, name: String(mitglied.display_name || ""), projekt,
    darfVerwalten: mitglied.role === "admin" || projekt.projektleiter_id === user.id };
}
function verwalten(p: Pruefung) { if (!p.darfVerwalten) throw new Fehler(403, "nur_projektleitung", MELDUNG.nur_projektleitung); }
// deno-lint-ignore no-explicit-any
const muss = (r: { data: any; error: unknown }, was: string): any => {
  if (r.error) { console.error("hub_office_" + was, (r.error as { message?: string })?.message || r.error); throw new Fehler(500, "hub_fehler", "Pages konnte das gerade nicht speichern."); }
  return r.data;
};
async function hubProjekt(officeId: string) {
  return muss(await hub.from("projects").select("id,slug,project_name,bereiche,status,landing_path,d5_url,contact").eq("office_project_id", officeId).maybeSingle(), "projekt");
}
async function brauchtHub(officeId: string) {
  const h = await hubProjekt(officeId);
  if (!h) throw new Fehler(404, "kein_hub", MELDUNG.kein_hub);
  return h;
}
// Alle Konten des Hub (wenige): für E-Mail und letzte Anmeldung.
async function alleKonten() {
  const out: Array<{ id: string; email?: string; last_sign_in_at?: string; user_metadata?: Record<string, unknown>; banned_until?: string }> = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await hub.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Fehler(500, "hub_fehler", "Die Zugänge konnten gerade nicht gelesen werden.");
    out.push(...(data?.users || []));
    if ((data?.users || []).length < 200) break;
  }
  return out;
}

async function status(p: Pruefung) {
  const h = await hubProjekt(p.projekt.id);
  if (!h) return { hub: null, darf_verwalten: p.darfVerwalten, seite: HUB_SEITE };
  const [mitglieder, staende, termine, konten] = await Promise.all([
    hub.from("project_members").select("user_id,role,audience,display_name,email,name,created_at,entfernt_am,angelegt_von").eq("project_id", h.id),
    hub.from("document_stands").select("id,label,stand_date,is_current,created_at").eq("project_id", h.id).eq("category", "plaene").order("created_at", { ascending: false }).limit(10),
    hub.from("hub_termine").select("office_vorgang_id,titel,datum,hinweis").eq("project_id", h.id).order("datum"),
    p.darfVerwalten ? alleKonten() : Promise.resolve([]),
  ]);
  const kontoVon = new Map(konten.map(k => [k.id, k]));
  // deno-lint-ignore no-explicit-any
  const zugaenge: any[] = (muss(mitglieder, "mitglieder") || []).map((m: Record<string, string | null>) => {
    const k = kontoVon.get(String(m.user_id));
    return { user_id: m.user_id, name: m.name || m.display_name, email: m.email || null, rolle: m.audience === "fachplaner" ? "fachplaner" : m.audience === "tba" ? "buero" : "bauherr",
      gruppe: !m.email, angelegt_am: m.created_at, angelegt_von: m.angelegt_von || null, entfernt_am: m.entfernt_am,
      angemeldet_am: k?.last_sign_in_at || null, passwort_offen: !!k?.user_metadata?.must_change_password };
  });
  const stand = (muss(staende, "staende") || []).find((s: { is_current: boolean }) => s.is_current) || null;
  let plaene = 0;
  if (stand) plaene = (muss(await hub.from("documents").select("id", { count: "exact", head: false }).eq("project_id", h.id).eq("stand_id", stand.id), "plaene") || []).length;
  return { hub: { slug: h.slug, name: h.project_name, bereiche: bereicheAus(h.bereiche, null), status: h.status },
    zugaenge: p.darfVerwalten ? zugaenge : zugaenge.filter((z: any) => !z.entfernt_am).map((z: any) => ({ name: z.name, rolle: z.rolle, gruppe: z.gruppe })),
    planstand: stand ? { id: stand.id, label: stand.label, datum: stand.stand_date, plaene } : null,
    termine: muss(termine, "termine") || [], darf_verwalten: p.darfVerwalten, seite: HUB_SEITE };
}

async function anlegen(p: Pruefung) {
  verwalten(p);
  const vorhanden = await hubProjekt(p.projekt.id);
  if (vorhanden) return { angelegt: false, slug: vorhanden.slug };
  // Kontakt des Büros wie im ersten Projekt.
  const vorlage = muss(await hub.from("projects").select("contact").not("contact", "is", null).order("created_at").limit(1).maybeSingle(), "vorlage");
  let slug = slugAus(p.projekt.number, p.projekt.name);
  for (let i = 2; i < 50; i++) {
    const frei = muss(await hub.from("projects").select("id").eq("slug", slug).maybeSingle(), "slug");
    if (!frei) break;
    slug = slugAus(p.projekt.number, p.projekt.name).slice(0, 56) + "-" + i;
  }
  muss(await hub.from("projects").insert({ slug, project_name: p.projekt.name, office_project_id: p.projekt.id, contact: vorlage?.contact || {} }).select("id").single(), "anlegen");
  return { angelegt: true, slug };
}

async function bereiche(p: Pruefung, neu: Record<string, unknown>) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const b = bereicheAus(h.bereiche, neu || {});
  muss(await hub.from("projects").update({ bereiche: b, updated_at: new Date().toISOString() }).eq("id", h.id).select("id"), "bereiche");
  return { bereiche: b };
}

async function zugangAnlegen(p: Pruefung, a: Record<string, unknown>) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const email = pruefeEmail(a.email), name = String(a.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const rolle = a.rolle === "fachplaner" ? "fachplaner" : a.rolle === "buero" ? "buero" : "bauherr";
  if (!email) throw new Fehler(400, "email", "Bitte eine gültige E-Mail-Adresse eingeben.");
  if (!name) throw new Fehler(400, "name", "Bitte den Namen eingeben.");
  const konten = await alleKonten();
  let konto = konten.find(k => String(k.email || "").toLowerCase() === email) || null, passwort: string | null = null;
  if (!konto) {
    passwort = startpasswort();
    const { data, error } = await hub.auth.admin.createUser({ email, password: passwort, email_confirm: true,
      user_metadata: { name, must_change_password: true } });
    if (error || !data?.user) throw new Fehler(500, "hub_fehler", "Der Zugang konnte nicht angelegt werden.");
    konto = data.user;
  } else if (konto.banned_until && new Date(konto.banned_until) > new Date()) {
    // Früher entfernt: wieder freigeben, mit neuem Startpasswort.
    passwort = startpasswort();
    const { error } = await hub.auth.admin.updateUserById(konto.id, { ban_duration: "none", password: passwort,
      user_metadata: { ...(konto.user_metadata || {}), name, must_change_password: true } });
    if (error) throw new Fehler(500, "hub_fehler", "Der Zugang konnte nicht freigegeben werden.");
  }
  const bisher = muss(await hub.from("project_members").select("user_id,entfernt_am").eq("project_id", h.id).eq("user_id", konto.id).maybeSingle(), "mitglied");
  if (bisher && !bisher.entfernt_am) throw new Fehler(409, "schon_zugang", "Diese Person hat schon einen Zugang zu diesem Projekt.");
  const zeile = { role: rolle === "buero" ? "editor" : "viewer", audience: ROLLEN[rolle], display_name: name, name, email, angelegt_von: p.name || null, entfernt_am: null };
  if (bisher) muss(await hub.from("project_members").update(zeile).eq("project_id", h.id).eq("user_id", konto.id).select("user_id"), "wieder");
  else muss(await hub.from("project_members").insert({ project_id: h.id, user_id: konto.id, ...zeile }).select("user_id"), "neu");
  return { email, name, rolle, startpasswort: passwort, bestehendes_konto: !passwort, seite: HUB_SEITE };
}

async function mitgliedDesProjekts(hubId: string, userId: string) {
  if (!UUID.test(userId)) throw new Fehler(400, "user_id", "Unbekannter Zugang.");
  const m = muss(await hub.from("project_members").select("user_id,email,entfernt_am").eq("project_id", hubId).eq("user_id", userId).maybeSingle(), "mitglied");
  if (!m) throw new Fehler(404, "user_id", "Diesen Zugang gibt es in diesem Projekt nicht.");
  return m;
}
async function passwortNeu(p: Pruefung, userId: string) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const m = await mitgliedDesProjekts(h.id, userId);
  if (!m.email) throw new Fehler(400, "gruppe", "Ein Zugang für eine Gruppe bekommt sein Passwort nicht hier.");
  if (m.entfernt_am) throw new Fehler(400, "entfernt", "Dieser Zugang ist entfernt.");
  const { data: alt } = await hub.auth.admin.getUserById(userId);
  const passwort = startpasswort();
  const { error } = await hub.auth.admin.updateUserById(userId, { password: passwort, ban_duration: "none",
    user_metadata: { ...(alt?.user?.user_metadata || {}), must_change_password: true } });
  if (error) throw new Fehler(500, "hub_fehler", "Das Passwort konnte nicht gesetzt werden.");
  return { email: m.email, startpasswort: passwort, seite: HUB_SEITE };
}
async function zugangEntfernen(p: Pruefung, userId: string) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const m = await mitgliedDesProjekts(h.id, userId);
  if (m.entfernt_am) return { entfernt: true };
  muss(await hub.from("project_members").update({ entfernt_am: new Date().toISOString() }).eq("project_id", h.id).eq("user_id", userId).select("user_id"), "entfernen");
  // Ohne einen anderen Zugang kann sich das Konto nicht mehr anmelden; die Daten sieht es ohnehin nicht mehr.
  const weitere = muss(await hub.from("project_members").select("project_id").eq("user_id", userId).is("entfernt_am", null), "weitere") || [];
  if (!weitere.length) await hub.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
  return { entfernt: true };
}

async function termine(p: Pruefung, liste: unknown) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const t = pruefeTermine(liste);
  if (!t) throw new Fehler(400, "termine", "Die Termine sind unvollständig.");
  const ids = t.map(x => x.office_vorgang_id);
  const alt = muss(await hub.from("hub_termine").select("office_vorgang_id").eq("project_id", h.id), "termine_alt") || [];
  const weg = alt.map((x: { office_vorgang_id: string }) => x.office_vorgang_id).filter((id: string) => !ids.includes(id));
  if (weg.length) muss(await hub.from("hub_termine").delete().eq("project_id", h.id).in("office_vorgang_id", weg).select("id"), "termine_weg");
  if (t.length) muss(await hub.from("hub_termine").upsert(t.map(x => ({ ...x, project_id: h.id, updated_at: new Date().toISOString() })),
    { onConflict: "project_id,office_vorgang_id" }).select("id"), "termine");
  return { termine: t.length };
}

async function planstandAnlegen(p: Pruefung, a: Record<string, unknown>) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const label = String(a.bezeichnung ?? "").replace(/\s+/g, " ").trim().slice(0, 120), datum = String(a.datum ?? "");
  if (!label) throw new Fehler(400, "bezeichnung", "Bitte den Planstand benennen.");
  if (!istTag(datum)) throw new Fehler(400, "datum", "Bitte das Datum des Planstands angeben.");
  const s = muss(await hub.from("document_stands").insert({ project_id: h.id, category: "plaene", label, stand_date: datum,
    note: String(a.notiz ?? "").trim().slice(0, 500), is_current: false, sort_order: 0 }).select("id").single(), "stand");
  return { stand_id: s.id };
}
async function standDesProjekts(hubId: string, standId: string) {
  if (!UUID.test(standId)) throw new Fehler(400, "stand", "Unbekannter Planstand.");
  const s = muss(await hub.from("document_stands").select("id,label,stand_date").eq("id", standId).eq("project_id", hubId).eq("category", "plaene").maybeSingle(), "stand");
  if (!s) throw new Fehler(404, "stand", "Diesen Planstand gibt es in diesem Projekt nicht.");
  return s;
}
async function planUebernehmen(p: Pruefung, token: string, a: Record<string, unknown>) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const stand = await standDesProjekts(h.id, String(a.stand_id ?? ""));
  const dateiId = String(a.datei_id ?? "");
  if (!UUID.test(dateiId)) throw new Fehler(400, "datei", "Unbekannte Datei.");
  // Die Datei muss im Desktop dieses Projekts liegen; gelesen wird sie mit der Anmeldung der Person.
  const [datei] = await officeZeilen("/rest/v1/minds_work_files?select=id,name,mime_type,size_bytes,storage_path,project_id&id=eq." + dateiId + "&project_id=eq." + p.projekt.id, token);
  if (!datei) throw new Fehler(404, "datei", "Diese Datei liegt nicht im Desktop des Projekts.");
  if (Number(datei.size_bytes) > MAX_DATEI) throw new Fehler(413, "zu_gross", "Die Datei ist größer als 60 MB.");
  const r = await office("/storage/v1/object/authenticated/minds-work/" + String(datei.storage_path).split("/").map(encodeURIComponent).join("/"), token);
  if (!r.ok) throw new Fehler(r.status === 401 ? 401 : 502, "datei_lesen", "Die Datei konnte im Office nicht gelesen werden.");
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (bytes.byteLength > MAX_DATEI) throw new Fehler(413, "zu_gross", "Die Datei ist größer als 60 MB.");
  const pfad = h.slug + "/plaene/" + stand.id + "/" + crypto.randomUUID().slice(0, 8) + "-" + dateiname(datei.name);
  const up = await hub.storage.from(BUCKET).upload(pfad, bytes, { contentType: datei.mime_type || "application/pdf", upsert: false });
  if (up.error) throw new Fehler(500, "hub_fehler", "Die Datei konnte in Pages nicht gespeichert werden.");
  const titel = String(a.titel ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || String(datei.name).replace(/\.[a-z0-9]{1,8}$/i, "");
  const anzahl = (muss(await hub.from("documents").select("id").eq("stand_id", stand.id), "anzahl") || []).length;
  const d = muss(await hub.from("documents").insert({ project_id: h.id, category: "plaene", title: titel, file_path: pfad, stand_id: stand.id,
    sort_order: anzahl, is_published: true, meta: "", document_kind: "plan", document_date: stand.stand_date }).select("id").single(), "dokument");
  return { dokument_id: d.id, titel };
}
async function planstandFreigeben(p: Pruefung, a: Record<string, unknown>) {
  verwalten(p);
  const h = await brauchtHub(p.projekt.id);
  const stand = await standDesProjekts(h.id, String(a.stand_id ?? ""));
  const docs = muss(await hub.from("documents").select("id,title").eq("stand_id", stand.id).order("sort_order"), "plaene") || [];
  if (!docs.length) throw new Fehler(400, "leer", "Der Planstand hat noch keine Pläne.");
  muss(await hub.from("document_stands").update({ is_current: false }).eq("project_id", h.id).eq("category", "plaene").neq("id", stand.id).select("id"), "alt");
  muss(await hub.from("document_stands").update({ is_current: true, updated_at: new Date().toISOString() }).eq("id", stand.id).select("id"), "aktuell");
  const ev = muss(await hub.from("timeline_events").insert({ project_id: h.id, event_date: stand.stand_date, category: "planstand",
    title: stand.label, description: docs.length + (docs.length === 1 ? " Plan veröffentlicht" : " Pläne veröffentlicht") }).select("id").single(), "verlauf");
  muss(await hub.from("timeline_event_documents").insert(docs.map((d: { id: string }, i: number) => ({ event_id: ev.id, document_id: d.id, sort_order: i }))).select("event_id"), "verlauf_dokumente");
  return { planstand: { id: stand.id, label: stand.label, datum: stand.stand_date, plaene: docs.length }, titel: docs.map((d: { title: string }) => d.title) };
}

// Vorschau: die Seite des Projekts so, wie die Bauherrschaft sie sieht (veröffentlicht, eingeschaltete Bereiche).
async function vorschau(p: Pruefung) {
  const h = await brauchtHub(p.projekt.id);
  const b = bereicheAus(h.bereiche, null) as Record<string, boolean>;
  // deno-lint-ignore no-explicit-any
  const leer: Promise<any> = Promise.resolve({ data: [], error: null });
  const [d, s, t, v] = await Promise.all([
    hub.from("documents").select("id,category,title,file_path,stand_id,sort_order,is_published,document_kind,document_date").eq("project_id", h.id),
    b.plaene ? hub.from("document_stands").select("id,category,label,stand_date,is_current").eq("project_id", h.id) : leer,
    b.termine ? hub.from("hub_termine").select("titel,datum,hinweis").eq("project_id", h.id) : leer,
    b.verlauf ? hub.from("timeline_events").select("id,event_date,category,title,description").eq("project_id", h.id).order("event_date", { ascending: false }).limit(60) : leer,
  ]);
  let bild = "";
  if (h.landing_path) { const { data } = await hub.storage.from(BUCKET).createSignedUrl(h.landing_path, 3600); bild = data?.signedUrl || ""; }
  return { projekt: { name: h.project_name, d5_url: h.d5_url || null, contact: h.contact || {}, bereiche: b }, bild,
    dokumente: sichtbareDokumente(muss(d, "vorschau_dokumente") || [], b), staende: muss(s, "vorschau_staende") || [],
    termine: muss(t, "vorschau_termine") || [], verlauf: muss(v, "vorschau_verlauf") || [] };
}
// Eine Datei der Vorschau: nur, wenn die Bauherrschaft sie sieht; der Link gilt fünf Minuten.
async function vorschauDatei(p: Pruefung, pfad: string) {
  const h = await brauchtHub(p.projekt.id);
  if (!pfad || pfad.length > 600) throw new Fehler(400, "datei", "Unbekannte Datei.");
  const d = muss(await hub.from("documents").select("category,is_published,file_path").eq("project_id", h.id).eq("file_path", pfad), "vorschau_datei") || [];
  if (!sichtbareDokumente(d, bereicheAus(h.bereiche, null)).length) throw new Fehler(404, "datei", "Diese Datei sieht die Bauherrschaft nicht.");
  const { data, error } = await hub.storage.from(BUCKET).createSignedUrl(pfad, 300);
  if (error || !data?.signedUrl) throw new Fehler(500, "hub_fehler", "Die Datei konnte gerade nicht geöffnet werden.");
  return { url: data.signedUrl };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return antwort({ error: "method" }, 405, origin);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) throw new Fehler(401, "office_anmeldung", MELDUNG.office_anmeldung);
    const a = await req.json().catch(() => ({})) as Record<string, unknown>;
    const projektId = String(a.projekt ?? "");
    if (!UUID.test(projektId)) throw new Fehler(400, "projekt", "Unbekanntes Projekt.");
    const p = await pruefeOffice(token, projektId);
    switch (a.action) {
      case "status": return antwort(await status(p), 200, origin);
      case "anlegen": return antwort(await anlegen(p), 200, origin);
      case "bereiche": return antwort(await bereiche(p, a.bereiche as Record<string, unknown>), 200, origin);
      case "zugang_anlegen": return antwort(await zugangAnlegen(p, a), 200, origin);
      case "passwort_neu": return antwort(await passwortNeu(p, String(a.user_id ?? "")), 200, origin);
      case "zugang_entfernen": return antwort(await zugangEntfernen(p, String(a.user_id ?? "")), 200, origin);
      case "termine": return antwort(await termine(p, a.termine), 200, origin);
      case "planstand_anlegen": return antwort(await planstandAnlegen(p, a), 200, origin);
      case "plan_uebernehmen": return antwort(await planUebernehmen(p, token, a), 200, origin);
      case "planstand_freigeben": return antwort(await planstandFreigeben(p, a), 200, origin);
      case "vorschau": return antwort(await vorschau(p), 200, origin);
      case "vorschau_datei": return antwort(await vorschauDatei(p, String(a.pfad ?? "")), 200, origin);
      default: throw new Fehler(400, "action", "Unbekannte Aktion.");
    }
  } catch (e) {
    if (e instanceof Fehler) return antwort({ error: e.code, message: e.message }, e.status, origin);
    console.error("hub_office_failed", e instanceof Error ? e.message : String(e));
    return antwort({ error: "fehler", message: "Pages konnte das gerade nicht erledigen." }, 500, origin);
  }
});
