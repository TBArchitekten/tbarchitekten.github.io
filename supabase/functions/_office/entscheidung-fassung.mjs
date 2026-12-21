// Fassung einer Variante der Entscheidungsliste (21.12.2026, Befund von Dot, von Gari weitergegeben: «Die Wahl an den
// vorgelegten Stand binden, nicht nur an den Buchstaben. Ändert sich Produkt oder Preis, bisherige Rückmeldung als
// historisch anzeigen und B erneut wählbar machen. Auch bei einer vor der Änderung geöffneten Seite keine Wahl für den
// neuen Stand speichern. Kontrollfall: Ohne Änderung bleibt die Wahl erhalten.»).
//
// Die Fassung ist eine kurze Kennung dessen, was die Bauherrschaft von einer Variante sieht und wählt: Beschreibung,
// Produkt (auch die Verknüpfung zur Produktbibliothek), Kennwert, Menge, Betrag und die Folgen für Kosten, Termine,
// Qualität und Genehmigung. Belege und Quellen gehören nicht dazu: eine neue Quelle für dieselbe Zahl ändert nicht, was
// gewählt wurde. Leerraum zählt nicht. FNV-1a mit 64 Bit über die UTF-8-Bytes, 16 Hexziffern.
//
// Dieselbe Rechnung steht als fassungVon in projektdokumente-kern.js (das Office im Browser); ein Test prüft, dass beide
// gleich rechnen. Benutzt von der Tür (pages-tuer) und vom Leser der Werkzeuge (office-werkzeug-lesen).

const FELDER = ["text", "produkt", "produkt_id", "kennwert", "menge", "betrag", "kosten", "termine", "qualitaet", "genehmigung"];
const rein = (v) => (v === null || v === undefined ? "" : String(v)).replace(/\s+/g, " ").trim();
const MASKE = 0xffffffffffffffffn;

/** @param {any} o */
export function fassungVon(o) {
  const bytes = new TextEncoder().encode(JSON.stringify(FELDER.map((k) => rein(o?.[k]))));
  let h = 0xcbf29ce484222325n;
  for (const b of bytes) {
    h ^= BigInt(b);
    h = (h * 0x100000001b3n) & MASKE;
  }
  return h.toString(16).padStart(16, "0");
}

export const FASSUNG_MUSTER = /^[0-9a-f]{16}$/;

// Was von einer Variante beim Wählen festgehalten wird (Nachweis: so war sie vorgelegt).
/** @param {any} o */
export function variantenDaten(o) {
  const d = {};
  for (const k of FELDER) {
    if (k === "produkt_id") continue;
    const v = rein(o?.[k]).slice(0, 400);
    if (v) d[k] = v;
  }
  return d;
}
