// TBA Office · Musterabgleich (05.12.2026, Claude, auf Wunsch von Gari: «habrá que ver si hay una forma de que con nueva
// info esto se actualice solo … ¿no sería esto algo que podría/debería de encargarse Samantha?»; «Sí construye este aviso
// de puntos desactualizados»).
// Reine Logik, ohne Netz und Datenbank. Die Karten im Planner eines Projekts, die aus einer Aufgabenbibliothek (LPH 3,
// seit 21.12.2026 auch LPH 5 und LPH 6 und 7) angelegt wurden (metadata.source = 'lph3-aufgabenbibliothek' usw.), tragen ihre Prüfpunkte mit dem Code der Bibliothek
// (z. B. L3.FPB.1-02). Ändert sich der Text eines Prüfpunkts in der Bibliothek, steht in den laufenden Projekten noch der
// alte. Diese Datei findet diese Stellen: gleicher Code, anderer Text.
// Vorgeschlagen wird nur eine neue Fassung desselben Punkts. Bis v0.3.5 hat die Bibliothek Codes auch an andere Punkte
// weitergegeben (L3.TRE.1-08 hieß «Ausführungsdetails ausdrücklich der LPH 5 vorbehalten», heute «Tragprinzip mit der
// Tragwerksplanung abgestimmt»). Dort würde ein neuer Text mit stehendem Häkchen etwas als erledigt zeigen, was niemand
// geprüft hat. Deshalb muss der neue Text die Wörter des alten weitgehend teilen (gleicherPunkt); sonst bleibt der Punkt,
// wie er ist, und wird nur gezählt. Neue oder entfallene Prüfpunkte, Titel und selbst ergänzte Punkte (ohne Code) bleiben
// ebenfalls, wie sie sind. Was gefunden wird, schlägt die Office-Funktion office-muster-abgleich der Projektleitung im
// Chat vor; übernommen wird nur mit Bestätigung, die Häkchen bleiben.

export const GRENZEN = Object.freeze({karten: 2000, punktText: 2000, punkteJeNachricht: 30});

// Gleich heißt: gleicher Text bis auf Leerzeichen und Zeilenumbrüche.
const leer = s => String(s ?? "").replace(/\s+/g, " ").trim();
export const gleicherText = (a, b) => leer(a) === leer(b);

// Derselbe Punkt, neu gefasst: Von den Wörtern des kürzeren Texts steht mindestens die Hälfte auch im anderen (Wörter ab
// drei Buchstaben, ohne Füllwörter). Gemessen an den Fassungen v0.3.3 bis v0.3.6: Umformulierungen und Ergänzungen liegen
// bei 0,5 und darüber, an andere Punkte weitergegebene Codes fast alle unter 0,35. Kurze Texte (weniger als vier Wörter)
// brauchen drei Viertel. Im Zweifel bleibt der alte Text: ein Vorschlag weniger ist harmlos, ein falsches Häkchen nicht.
export const GLEICHER_PUNKT = 0.5;
const FUELLWOERTER = new Set(("und oder der die das den dem des ein eine einer eines einem mit für von vom zum zur auf aus bei bis "
  + "nach über unter als auch nicht noch pro sowie bzw ggf inkl etc wie was wer wird werden ist sind sein hat haben").split(" "));
const woerter = s => new Set((leer(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => w.length >= 3 && !FUELLWOERTER.has(w)));
export function aehnlichkeit(a, b) {
  const A = woerter(a), B = woerter(b), klein = Math.min(A.size, B.size);
  if (!klein) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / klein;
}
export function gleicherPunkt(alt, neu) {
  const klein = Math.min(woerter(alt).size, woerter(neu).size);
  if (!klein) return false;
  return aehnlichkeit(alt, neu) >= (klein < 4 ? 0.75 : GLEICHER_PUNKT);
}

// Fassungen wie «0.3.6-draft»: ist a neuer als b? Unlesbares gilt nie als neuer.
const fassung = v => (String(v || "").match(/(\d+)\.(\d+)\.(\d+)/) || []).slice(1).map(Number);
export function neuereFassung(a, b) {
  const x = fassung(a), y = fassung(b);
  if (x.length !== 3 || y.length !== 3) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

// Seit 21.12.2026 (Lücke 9 der Systemkarte) auch die Bibliotheken LPH 5 und LPH 6 und 7, seit 22.12.2026 LPH 1 und 2: je Bibliothek die Herkunft, die
// ihre Karten in metadata.source tragen.
export const QUELLEN = Object.freeze({ LPH2: "lph2-aufgabenbibliothek", LPH3: "lph3-aufgabenbibliothek", LPH5: "lph5-aufgabenbibliothek", LPH6: "lph67-aufgabenbibliothek" });

// Die Bibliothek, wie das Office sie gerade ausliefert, muss eine Bibliothek LPH 3, LPH 5 oder LPH 6 und 7 mit Aufgaben sein.
export function bibliothekGueltig(bib, phase = "") {
  return Boolean(QUELLEN[bib?.phase]) && (!phase || bib.phase === phase) && Array.isArray(bib?.buckets) && bib.buckets.length > 0
    && bib.buckets.every(b => Array.isArray(b?.tasks)) && bib.buckets.some(b => b.tasks.length > 0);
}

// Die Bibliothek als Nachschlagewerk: Aufgabencode → {titel, punkte: Code → Text}; dazu ihr Stand und ihre Fassung.
export function bibliothekPunkte(bib) {
  const karten = new Map();
  for (const bucket of Array.isArray(bib?.buckets) ? bib.buckets : []) {
    for (const t of Array.isArray(bucket?.tasks) ? bucket.tasks : []) {
      const codes = Array.isArray(t?.checkCodes) ? t.checkCodes : [], texte = Array.isArray(t?.checks) ? t.checks : [];
      const punkte = new Map();
      codes.forEach((code, i) => { if (code && typeof texte[i] === "string" && texte[i].trim()) punkte.set(String(code), texte[i]); });
      if (t?.id) karten.set(String(t.id), {titel: String(t.title || ""), punkte});
    }
  }
  const stand = [bib?.version, bib?.updated].filter(Boolean).join(" · ") || "unbekannt";
  // Karten je Vergabe (LPH 6 und 7) fassen mehrere Karten der Bibliothek zusammen; ihre Prüfpunkte behalten deren Codes.
  const alle = {punkte: new Map([...karten.values()].flatMap(k => [...k.punkte]))};
  return {karten, alle, stand: stand.slice(0, 80), fassung: String(bib?.version || ""), quelle: QUELLEN[bib?.phase] || QUELLEN.LPH3};
}

// Was an einer Karte anders ist als in der Bibliothek: Prüfpunkte mit dem Code der Bibliothek und anderem Text, jeweils
// mit der Angabe, ob es derselbe Punkt in neuer Fassung ist (gleich) oder ein anderer Punkt unter demselben Code. Der alte
// Text bleibt genau so, wie er in der Karte steht (das Übernehmen prüft ihn noch einmal wörtlich). Eine Karte aus einer
// neueren Fassung als der ausgelieferten (die Seite lädt gerade neu) bleibt unberührt.
export function unterschiedeFuerKarte(karte, bib) {
  if (karte?.metadata?.source !== (bib?.quelle || QUELLEN.LPH3)) return [];
  if (neuereFassung(karte?.metadata?.office_planner?.template_version, bib?.fassung)) return [];
  const code = String(karte?.metadata?.office_planner?.task_code || "");
  const vorlage = bib?.karten?.get(code) || (/^VE\d{2}\.S\d$/.test(code) ? bib?.alle : null);
  if (!vorlage) return [];
  const out = [];
  for (const p of Array.isArray(karte?.checklist) ? karte.checklist : []) {
    const id = typeof p?.id === "string" ? p.id : "", text = typeof p?.text === "string" ? p.text : "";
    if (!id || !text || !vorlage.punkte.has(id)) continue;
    const neu = vorlage.punkte.get(id);
    if (gleicherText(text, neu)) continue;
    if (text.length > GRENZEN.punktText || neu.length > GRENZEN.punktText) continue;
    out.push({task_id: String(karte.id), punkt_id: id, alt: text, neu, abgehakt: p?.done === true, gleich: gleicherPunkt(text, neu)});
  }
  return out;
}

// Derselbe neue Text für denselben Punkt derselben Karte ist derselbe Befund: einmal vorgeschlagen, einmal entschieden.
export async function schluessel({task_id, punkt_id, neu}) {
  const text = [task_id, punkt_id, leer(neu)].join("|");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}

// Alle Befunde der offenen Karten. karten: Zeilen aus isabella_tasks. vorschlaege: neue Fassungen desselben Punkts, mit
// Schlüssel; andere: Codes, die in der Bibliothek inzwischen einen anderen Punkt bezeichnen (nur gezählt, nie geändert).
export async function befunde(karten, bib) {
  const vorschlaege = [], andere = [];
  for (const k of (Array.isArray(karten) ? karten : []).slice(0, GRENZEN.karten)) {
    for (const u of unterschiedeFuerKarte(k, bib)) {
      if (!u.gleich) { andere.push({task_id: u.task_id, punkt_id: u.punkt_id}); continue; }
      const {gleich: _gleich, ...b} = u;
      vorschlaege.push({...b, schluessel: await schluessel(b)});
    }
  }
  return {vorschlaege, andere};
}
