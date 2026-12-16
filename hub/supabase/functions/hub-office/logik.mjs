// Pages (früher Projekt-Hub) · reine Regeln der Funktion hub-office (08.12.2026). Ohne Netz und ohne Datenbank, damit sie geprüft
// werden können (tests/office-projekt-hub.test.mjs).

export const BEREICHE = Object.freeze(["plaene", "dokumente", "termine", "verlauf"]);
// «buero»: ein Zugang des Büros, der auf der Seite selbst bearbeitet (Rolle editor in Pages; 16.12.2026, Gari: die Dokumente
// direkt auf der Seite hochladen wie in Bernried).
export const ROLLEN = Object.freeze({ bauherr: "bauherren", fachplaner: "fachplaner", buero: "tba" });
const UMLAUTE = { "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue" };

/** Kurzname des Hub aus Nummer und Name des Projekts: «2608 Schwarz Höhenweg» → «2608-schwarz-hoehenweg». */
export function slugAus(nummer, name) {
  const roh = [nummer, name].map(x => String(x ?? "").trim()).filter(Boolean).join(" ");
  const s = roh.replace(/[äöüßÄÖÜ]/g, c => UMLAUTE[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  return s || "projekt";
}

// Startpasswort: zwölf Zeichen aus einem Alphabet ohne Verwechslungen (kein 0/O, 1/l/I), in Dreiergruppen.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function startpasswort(zufall = n => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = zufall(24), zeichen = [];
  for (const b of bytes) {
    if (b >= 256 - (256 % ALPHABET.length)) continue; // ohne Schieflage
    zeichen.push(ALPHABET[b % ALPHABET.length]);
    if (zeichen.length === 12) break;
  }
  while (zeichen.length < 12) zeichen.push(ALPHABET[zufall(1)[0] % ALPHABET.length]);
  return [0, 3, 6, 9].map(i => zeichen.slice(i, i + 3).join("")).join("-");
}

export function pruefeEmail(email) {
  const e = String(email ?? "").trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/.test(e) && e.length <= 254 ? e : null;
}

/** Ein Dateiname für den Speicher: nur Buchstaben, Ziffern, Punkt, Minus und Unterstrich; die Endung bleibt. */
export function dateiname(name) {
  // Nur der Name selbst, ohne Ordner davor.
  const roh = String(name ?? "").split(/[\\/]/).pop()?.trim() || "datei";
  const punkt = roh.lastIndexOf(".");
  const stamm = punkt > 0 ? roh.slice(0, punkt) : roh, endung = punkt > 0 ? roh.slice(punkt + 1) : "";
  const sauber = t => t.replace(/[äöüßÄÖÜ]/g, c => UMLAUTE[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "");
  const s = (sauber(stamm) || "datei").slice(0, 120), e = sauber(endung).toLowerCase().slice(0, 10);
  return e ? s + "." + e : s;
}

const TAG = /^\d{4}-\d{2}-\d{2}$/;
export function istTag(t) {
  if (!TAG.test(String(t ?? ""))) return false;
  const d = new Date(t + "T12:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === t;
}

/** Termine für den Hub: höchstens 200, jeder mit Kennung, Titel und gültigem Tag; sonst null. */
export function pruefeTermine(liste) {
  if (!Array.isArray(liste) || liste.length > 200) return null;
  const out = [], ids = new Set();
  for (const [i, t] of liste.entries()) {
    const id = String(t?.id ?? "").trim(), titel = String(t?.titel ?? "").replace(/\s+/g, " ").trim();
    if (!id || id.length > 120 || ids.has(id) || !titel || titel.length > 200 || !istTag(t?.datum)) return null;
    ids.add(id);
    out.push({ office_vorgang_id: id, titel, datum: t.datum, hinweis: String(t?.hinweis ?? "").trim().slice(0, 500), sort_order: i });
  }
  return out;
}

/** Zu welchem Bereich ein Dokument gehört (wie private.hub_dokument_bereich in der Datenbank). */
export function bereichVon(kategorie) {
  return kategorie === "plaene" ? "plaene" : kategorie === "terminplan" ? "termine" : "dokumente";
}

/** Was die Bauherrschaft von den Dokumenten sieht: veröffentlicht und im eingeschalteten Bereich (wie die Datenbank). */
export function sichtbareDokumente(dokumente, bereiche) {
  const b = bereicheAus(bereiche, null);
  return (Array.isArray(dokumente) ? dokumente : []).filter(d => d && d.is_published === true && b[bereichVon(d.category)]);
}

/** Was veröffentlicht ist: nur bekannte Bereiche, jeweils ja oder nein; Fehlendes bleibt, wie es war. */
export function bereicheAus(alt, neu) {
  const out = {};
  for (const b of BEREICHE) out[b] = typeof neu?.[b] === "boolean" ? neu[b] : alt?.[b] !== false;
  return out;
}

/** Die Seite (Pages), die die Bauherrschaft öffnet. */
export const HUB_SEITE = "https://tbarchitekten.github.io/pages/";
