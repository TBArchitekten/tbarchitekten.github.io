// TBA Office · Fristen und Projektwissen abgleichen (01.12.2026, Claude, auf Wunsch von Gari: «si en Wissen ya está que
// el tema … se hablará en la reunión con los Bauherren el 07.12, y en el Terminplan hay un Frist para el 04.12 … que
// Samantha me dijera algo como oye tienes este Frist pero en el Wissen tienes esto»; «no solo la Projektleitung sino
// todos los del proyecto»).
// Reine Logik, ohne Netz und Datenbank: welche Fristen bald kommen, welche Absätze des Projektwissens dazu gehören, was
// das Modell davon melden darf, und wann ein Hinweis von selbst erledigt ist. Die Funktion office-abgleich zeigt dem
// Modell nur, was diese Datei auswählt, und übernimmt nur, was sie hier wieder prüft: jedes Zitat muss wörtlich im
// Absatz stehen. Erledigt wird ein Hinweis nie, weil das Modell ihn einmal nicht mehr nennt, sondern nur, wenn sich
// Terminplan oder Wissen nachweisbar geändert haben.

export const FENSTER_TAGE = 21;
export const GRENZEN = Object.freeze({
  fristen: 8, seitenJeFrist: 2, absaetzeJeSeite: 3, absatzZeichen: 700, befunde: 3, zitatZeichen: 300, befundZeichen: 300
});

const TAG_MS = 86400000;
const isoTag = d => d.toISOString().slice(0, 10);
function gueltig(jahr, monat, tag) {
  const d = new Date(Date.UTC(jahr, monat - 1, tag));
  return d.getUTCFullYear() === jahr && d.getUTCMonth() === monat - 1 && d.getUTCDate() === tag ? isoTag(d) : null;
}
const plusTage = (iso, n) => isoTag(new Date(Date.parse(iso + "T00:00:00Z") + n * TAG_MS));
export const deutschesDatum = iso => /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "";

// Der Tag in Augsburg, nicht in UTC: um 06:47 ist es dort schon der neue Tag.
export function heuteBerlin(jetzt = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit"}).format(jetzt);
}

// Ein Datum aus dem Terminplan: «2026-12-04» oder «04.12.2026». Ohne Jahr («04.12.») lässt sich eine Frist nicht einordnen.
export function tagAus(wert) {
  const s = String(wert ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return gueltig(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) return gueltig(+m[3], +m[2], +m[1]);
  return null;
}

// Alle Meilensteine eines Plans (für «erledigt»), und die der nächsten Tage (für den Abgleich).
export function meilensteine(state) {
  const out = new Map();
  for (const v of Array.isArray(state?.tasks) ? state.tasks : []) {
    if (!v || v.type !== "milestone") continue;
    const id = String(v.id ?? "").trim(), datum = tagAus(v.start) || tagAus(v.end);
    if (!id || !datum) continue;
    out.set(id, {id, name: String(v.name ?? "").replace(/\s+/g, " ").trim().slice(0, 300) || "Meilenstein", datum, frist: v.frist !== false});
  }
  return out;
}
// Ein Bauzeitenplan im Entwurf (08.12.2026) hat noch keine Fristen; frist:false sind Meilensteine nur für den Plan.
export function fristenAus(state, heute, tage = FENSTER_TAGE) {
  if (state?.project?.entwurf === true) return [];
  const bis = plusTage(heute, tage);
  return [...meilensteine(state).values()].filter(f => f.frist && f.datum >= heute && f.datum <= bis)
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.name.localeCompare(b.name));
}

export const falten = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").toLowerCase();
const leer = s => String(s ?? "").replace(/\s+/g, " ").trim();

// Worauf es bei einer Frist ankommt: Wortstämme (7 Zeichen, auch mitten in Komposita: «Fachplanerbeauftragung») und
// Kürzel der Disziplinen (HLS, ELT, BPH). Codes der Meilensteine (M00A) und Füllwörter zählen nicht.
const STOPP = new Set(("aber alle allem allen also auch beim bitte dass dabei damit dann denen diese dieser dieses durch "
  + "eines einem einen einer erforderlich fertig gegen haben hatte ihre immer jetzt kein keine nach nicht noch oder sich "
  + "sind sofern solange sowie uber ubrige ubrigen unter weitere weiteren werden wieder wird zwischen frist fristen "
  + "meilenstein termin stand vorlaufige vorlaufig").split(" "));
export function stichworte(text) {
  const roh = String(text ?? ""), out = [];
  const dazu = (art, wert) => { if (!out.some(x => x.art === art && x.wert === wert)) out.push({art, wert}); };
  for (const k of roh.match(/\b[A-ZÄÖÜ]{2,4}\b/g) || []) if (!/^M\d/.test(k)) dazu("kurz", k.toLowerCase());
  for (const w of falten(roh).split(/[^a-z0-9]+/)) {
    if (w.length < 5 || /^\d/.test(w) || /^m\d+[a-z]?$/.test(w) || STOPP.has(w)) continue;
    dazu("stamm", w.slice(0, 7));
  }
  return out;
}
export function treffer(text, worte) {
  const t = falten(text);
  let n = 0;
  for (const w of worte) {
    if (w.art === "kurz" ? new RegExp("(^|[^a-z0-9])" + w.wert + "([^a-z0-9]|$)").test(t) : t.includes(w.wert)) n++;
  }
  return n;
}

// Daten in einem Absatz: «07.12.2026», «7.12.26» und «07.12.» (das Jahr der Frist; liegt der Tag dann mehr als ein
// halbes Jahr vor der Frist, das folgende Jahr).
export function datenIn(text, bezug) {
  const out = new Set(), jahrBezug = +String(bezug || "").slice(0, 4) || new Date().getUTCFullYear();
  for (const m of String(text ?? "").matchAll(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2}(?!\d))?(?![\d])/g)) {
    let jahr = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : jahrBezug;
    let iso = gueltig(jahr, +m[2], +m[1]);
    if (iso && !m[3] && bezug && iso < plusTage(bezug, -183)) iso = gueltig(jahr + 1, +m[2], +m[1]);
    if (iso) out.add(iso);
  }
  return [...out].sort();
}

// Eine Seite in Absätze: Leerzeilen und Überschriften trennen; lange Absätze werden an Satzenden geteilt.
export function absaetze(body, zeichen = GRENZEN.absatzZeichen) {
  const teile = [];
  let jetzt = [];
  const fertig = () => { const t = leer(jetzt.join(" ")); if (t) teile.push(t); jetzt = []; };
  for (const zeile of String(body ?? "").split(/\r?\n/)) {
    if (!zeile.trim()) { fertig(); continue; }
    if (/^\s*#{1,6}\s/.test(zeile)) { fertig(); continue; }
    jetzt.push(zeile.trim());
  }
  fertig();
  const out = [];
  for (const t of teile) {
    if (t.length <= zeichen) { out.push(t); continue; }
    let stueck = "";
    for (const satz of t.split(/(?<=[.!?])\s+/)) {
      if (stueck && (stueck + " " + satz).length > zeichen) { out.push(stueck); stueck = ""; }
      stueck = stueck ? stueck + " " + satz : satz.slice(0, zeichen);
    }
    if (stueck) out.push(stueck);
  }
  return out;
}

// Was das Modell sieht: je Frist die zwei Seiten, die am meisten von ihr sprechen, und darin die drei passendsten Absätze.
// Ein Absatz zählt nur mit mindestens einem Stichwort; ein Datum darin, vor allem eines nach der Frist, rückt ihn vor.
export function auswahl(fristen, seiten, g = GRENZEN) {
  const absatzListe = new Map(), fristListe = [];
  const vorbereitet = (seiten || []).filter(s => s && s.id && String(s.body || "").trim())
    .map(s => ({id: String(s.id), titel: leer(s.title || "Seite").slice(0, 200), body: String(s.body), teile: absaetze(s.body, g.absatzZeichen)}));
  for (const f of (fristen || []).slice(0, g.fristen)) {
    const worte = stichworte(f.name);
    if (!worte.length) continue;
    const seitenWertung = vorbereitet.map(s => ({s, w: treffer(s.titel, worte) * 3 + treffer(s.body, worte)}))
      .filter(x => x.w > 0).sort((a, b) => b.w - a.w).slice(0, g.seitenJeFrist);
    const ids = [];
    for (const {s} of seitenWertung) {
      const gewertet = s.teile.map((text, i) => {
        const n = treffer(text, worte);
        if (!n) return null;
        const daten = datenIn(text, f.datum);
        return {i, text, daten, w: n * 2 + (daten.length ? 1 : 0) + (daten.some(d => d > f.datum) ? 2 : 0)};
      }).filter(Boolean).sort((a, b) => b.w - a.w || a.i - b.i).slice(0, g.absaetzeJeSeite);
      for (const x of gewertet) {
        const schluessel = s.id + ":" + x.i;
        let a = absatzListe.get(schluessel);
        if (!a) {
          a = {aid: "A" + (absatzListe.size + 1), seiteId: s.id, seiteTitel: s.titel, text: x.text, daten: x.daten};
          absatzListe.set(schluessel, a);
        }
        ids.push(a.aid);
      }
    }
    if (ids.length) fristListe.push({fid: "F" + (fristListe.length + 1), ...f, absaetze: ids});
  }
  return {fristen: fristListe, absaetze: new Map([...absatzListe.values()].map(a => [a.aid, a]))};
}

export const ANWEISUNG = [
  "Du prüfst für ein Architekturbüro, ob Fristen aus dem Terminplan eines Projekts zu dem passen, was im Projektwissen steht.",
  "Melde einen Befund nur, wenn ein Absatz ausdrücklich etwas sagt, womit die Frist so nicht zu halten oder überholt ist:",
  "- dieselbe Sache ist für ein Datum nach der Frist angesetzt (zum Beispiel wird sie erst danach besprochen, vorgestellt oder entschieden);",
  "- die Sache hängt von einer Entscheidung, Freigabe oder Beauftragung ab, die laut Absatz erst nach der Frist kommt oder noch offen ist;",
  "- die Sache ist verschoben, entfallen oder anders festgelegt, als die Frist sie voraussetzt.",
  "Keine Vermutungen, keine bloße Ähnlichkeit der Wörter, keine Befunde zu anderen Dingen. Passt alles, ist die Liste leer.",
  "Für jeden Befund: frist = die F-Nummer; absatz = die A-Nummer; zitat = die entscheidende Stelle wörtlich aus diesem Absatz",
  "(höchstens 300 Zeichen, Buchstabe für Buchstabe unverändert); befund = ein sachlicher Satz auf Deutsch, der die Frist mit",
  "Datum und das Gegenteil im Wissen nennt, ohne Wertung von Personen. Höchstens drei Befunde, die wichtigsten zuerst."
].join("\n");

export const SCHEMA = Object.freeze({
  type: "object", additionalProperties: false, required: ["befunde"],
  properties: {befunde: {type: "array", maxItems: 3, items: {
    type: "object", additionalProperties: false, required: ["frist", "absatz", "zitat", "befund"],
    properties: {frist: {type: "string"}, absatz: {type: "string"}, zitat: {type: "string"}, befund: {type: "string"}}
  }}}
});

export function eingabe({heute, projekt, gewaehlt}) {
  const zeilen = ["Heute: " + deutschesDatum(heute) + ". Projekt: " + leer(projekt || "") + ".", "", "Fristen aus dem Terminplan:"];
  for (const f of gewaehlt.fristen) zeilen.push(f.fid + " · " + deutschesDatum(f.datum) + " · " + f.name + " (Absätze: " + f.absaetze.join(", ") + ")");
  zeilen.push("", "Absätze aus dem Projektwissen:");
  for (const a of gewaehlt.absaetze.values()) {
    const daten = a.daten.length ? "; Daten im Absatz: " + a.daten.map(deutschesDatum).join(", ") : "";
    zeilen.push(a.aid + " (Seite «" + a.seiteTitel + "»" + daten + "): " + a.text);
  }
  return zeilen.join("\n");
}

// Das Zitat muss wörtlich im Absatz stehen. Sonst nimmt der Hinweis den Satz des Absatzes, der am meisten von der Frist
// spricht (mit einem Datum nach der Frist vorn): so steht nie etwas im Office, was das Wissen nicht sagt.
function kuerzen(text, max) {
  const t = leer(text);
  if (t.length <= max) return t;
  const schnitt = t.slice(0, max - 1), leerstelle = schnitt.lastIndexOf(" ");
  return (leerstelle > max * 0.6 ? schnitt.slice(0, leerstelle) : schnitt) + "…";
}
export function zitatPruefen(zitat, absatz, frist, g = GRENZEN) {
  const z = leer(zitat).replace(/^["'«»„“”‚‘’]+|["'«»„“”‚‘’]+$/g, "").trim();
  if (z.length >= 12 && leer(absatz).includes(z)) return kuerzen(z, g.zitatZeichen);
  const worte = stichworte(frist?.name || "");
  const saetze = leer(absatz).split(/(?<=[.!?])\s+/).filter(Boolean);
  const best = saetze.map((s, i) => ({s, i, w: treffer(s, worte) * 2 + (datenIn(s, frist?.datum).some(d => d > frist?.datum) ? 3 : 0)}))
    .sort((a, b) => b.w - a.w || a.i - b.i)[0];
  return kuerzen(best ? best.s : absatz, g.zitatZeichen);
}

export function befundePruefen(antwort, gewaehlt, g = GRENZEN) {
  let daten = antwort;
  if (typeof daten === "string") { try { daten = JSON.parse(daten); } catch { return []; } }
  const liste = Array.isArray(daten?.befunde) ? daten.befunde : [];
  const out = [], gesehen = new Set();
  for (const b of liste) {
    if (out.length >= g.befunde) break;
    const f = gewaehlt.fristen.find(x => x.fid === String(b?.frist || "").trim());
    const a = gewaehlt.absaetze.get(String(b?.absatz || "").trim());
    if (!f || !a || !f.absaetze.includes(a.aid) || gesehen.has(f.fid + "|" + a.aid)) continue;
    const befund = kuerzen(b?.befund || "", g.befundZeichen);
    if (befund.length < 10) continue;
    gesehen.add(f.fid + "|" + a.aid);
    out.push({vorgangId: f.id, fristName: f.name, fristDatum: f.datum, seiteId: a.seiteId, seiteTitel: a.seiteTitel,
      absatz: a.text, zitat: zitatPruefen(b?.zitat, a.text, f, g), befund});
  }
  return out;
}

// Derselbe Absatz zur selben Frist am selben Tag ist derselbe Hinweis: er kommt nicht jeden Morgen neu, auch nicht nach
// «Passt so». Ändert sich das Datum der Frist oder der Absatz, ist es ein neuer.
export async function schluessel({projektId, instanzId, vorgangId, fristDatum, seiteId, absatz}) {
  const text = [projektId, instanzId, vorgangId, fristDatum, seiteId, leer(absatz)].map(x => String(x ?? "")).join("|");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

// Wann ein offener Hinweis von selbst erledigt ist: nur bei einer nachweisbaren Änderung.
export function erledigtGrund(h, {plaene, seiten, heute}) {
  const plan = plaene.get(String(h.instance_id || ""));
  const f = plan ? plan.get(String(h.vorgang_id || "")) : null;
  if (!f) return "frist_entfernt";
  if (f.datum !== String(h.frist_datum || "")) return "frist_verschoben";
  if (String(h.frist_datum || "") < heute) return "frist_vorbei";
  const body = h.seite_id ? seiten.get(String(h.seite_id)) : null;
  if (typeof body !== "string" || !leer(body).includes(leer(h.absatz))) return "wissen_geaendert";
  return null;
}
