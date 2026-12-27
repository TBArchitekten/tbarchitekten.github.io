// TBA Office · Das Baurecht ausprobieren, ohne etwas abzulegen (27.12.2026, Claude; Edgar Martínez: «haz un par de ejemplos ficticios y prueba que funcione
// bien»). Zwei Wege, beide nur für office-projekt-check mit seinem Geheimnis:
//   erdacht()   ein Haus, das es nicht gibt: Seine Unterlagen kommen mit dem Aufruf und gehen denselben Weg wie die eines Projekts: lesen (haus-lesen.mjs),
//               rechnen (vorschriften-pruefen.js), Regeln einordnen (baurecht-pruefen.mjs). Nur die Gesetze kommen aus der Datenbank.
//   lesen()     die Unterlagen eines Projekts oder eines erdachten Hauses lesen, auf Wunsch mit einem anderen Auftrag
// So steht vorher fest, was herauskommen muss, und ein besserer Auftrag lässt sich vergleichen. Geschrieben wird nie: Der Nachbau kennt kein Schreiben.
import { ANWEISUNG, SCHEMA, eingabe, pruefe, stellen } from './haus-lesen.mjs';
import { probieren, stand } from './baurecht-pruefen.mjs';

export const GRENZEN = Object.freeze({ dateien: 30, seiten: 60, zeichen: 60000 });
const s = v => v === null || v === undefined ? '' : String(v), heuteBerlin = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

/* Eine Tabelle im Speicher, mit den Abfragen, die das Lesen braucht */
function abfrage(zeilen) {
  let l = [...zeilen]; const wert = (x, k) => x[k], q = {
    select: () => q, eq: (k, v) => { l = l.filter(x => wert(x, k) === undefined || wert(x, k) === v); return q; }, in: (k, v) => { l = l.filter(x => wert(x, k) === undefined || v.includes(wert(x, k))); return q; },
    is: () => q, not: () => q, or: f => { const w = s(f).split(',').map(x => /^content\.ilike\.%(.*)%$/.exec(x)?.[1]?.toLowerCase()).filter(Boolean); if (w.length) l = l.filter(x => w.some(y => s(x.content).toLowerCase().includes(y))); return q; },
    order: (k, o = {}) => { l.sort((a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * (o.ascending === false ? -1 : 1)); return q; }, limit: n => { l = l.slice(0, n); return q; },
    maybeSingle: () => Promise.resolve({ data: l[0] || null, error: null }), then: (ja, nein) => Promise.resolve({ data: l, error: null }).then(ja, nein)
  };
  return q;
}
/** Die Unterlagen eines erdachten Hauses als Datenbank: dateien [{name, am, seiten:[Text …]}], wissen [{titel, text}], entscheidungen [Text …],
    angaben {ort:{…}, aufgabe:{…}, haus:{…}, haus_gelesen:{…} …}, abgelegt {Paket: Ergebnis}. Alle anderen Tabellen kommen aus sb. */
export function erdacht(sb, { dateien = [], wissen = [], entscheidungen = [], angaben = {}, abgelegt = {}, version = '' } = {}) {
  const am = '2026-12-01', d = dateien.slice(0, GRENZEN.dateien).map((x, i) => ({ id: 'd' + (i + 1), name: s(x.name), folder_id: null, created_at: s(x.am) || am })), t = {
    minds_work_files: d, minds_work_folders: [], office_terminplan_instances: [], office_machbarkeiten: [], minds_work_source_text_receipts: [],
    minds_work_source_segments: dateien.slice(0, GRENZEN.dateien).flatMap((x, i) => (Array.isArray(x.seiten) ? x.seiten : [x.text]).map((text, n) => ({ id: 'd' + (i + 1) + 's' + (n + 1), file_id: 'd' + (i + 1), segment_no: n, locator: { page: n + 1 }, content: s(text), created_at: s(x.am) || am }))).slice(0, GRENZEN.seiten),
    minds_work_memory: [...wissen.map((x, i) => ({ id: 'w' + (i + 1), memory_type: 'document_state', title: s(x.titel), body: s(x.text), updated_at: am })), ...entscheidungen.map((x, i) => ({ id: 'e' + (i + 1), memory_type: 'decision', title: s(x), body: '', updated_at: am }))],
    office_projekt_angaben: Object.entries(angaben).map(([schluessel, wert]) => ({ schluessel, wert, fundstelle: null, updated_at: am })),
    office_baurecht: Object.entries(abgelegt).map(([paket, ergebnis]) => ({ haus: '', paket, spur: '', ergebnis, version, fehler: null, versuche: 0, geprueft_am: am + 'T08:00:00Z', laeuft_seit: null, updated_at: am + 'T08:00:00Z' }))
  };
  return { from: name => name in t ? abfrage(t[name]) : sb.from(name) };
}
const zuGross = f => JSON.stringify([f.dateien || [], f.wissen || []]).length > GRENZEN.zeichen;

/** Die Unterlagen lesen. sb: die Datenbank oder ein erdachtes Haus; auftrag {anweisung, schema, aufwand} ersetzt den üblichen. → {stellen, gelesen, roh} */
export async function lesen(sb, projekt, { P, landAus, rufe, auftrag = {}, heute = heuteBerlin() }) {
  const l = await stellen(sb, projekt.id, { P }); if (!l.length) return { stellen: [], gelesen: null, roh: null };
  const roh = await rufe({ aufgabe: 'haus', projekt: projekt.id || null, anweisung: s(auftrag.anweisung) || ANWEISUNG, eingabe: eingabe(l, { projekt: (s(projekt.number) + ' ' + s(projekt.name)).trim(), heute }), schema: auftrag.schema || SCHEMA, ...(auftrag.aufwand ? { aufwand: auftrag.aufwand } : {}), ...(auftrag.laenge ? { laenge: auftrag.laenge } : {}) });
  return { stellen: l, gelesen: roh && !auftrag.schema ? pruefe(roh, l, { landAus }) : null, roh };
}

/** Ein erdachtes Haus. schritt: 'lesen' | 'stand' (ohne KI: Klasse, Ergebnisse, Pakete) | 'paket' (dazu paket: ein Paket oder «gesamt») */
export async function probelauf(sb, m, fiktiv, { rufe, landAus, heute = heuteBerlin() }) {
  if (zuGross(fiktiv)) return { fehler: 'zu_gross' }; const projekt = { id: null, number: '', name: s(fiktiv.name) || 'Probe' }, db = erdacht(sb, { ...fiktiv, version: m.B.VERSION });
  if (fiktiv.schritt === 'lesen') return lesen(db, projekt, { P: m.P, landAus, rufe, auftrag: fiktiv.auftrag || {}, heute });
  if (fiktiv.schritt === 'paket') return probieren(db, projekt, m, { paket: s(fiktiv.paket), anweisung: s(fiktiv.auftrag?.anweisung), aufwand: s(fiktiv.auftrag?.aufwand), rufe, heute });
  const st = await stand(db, projekt, m, { heute, ablegen: false }), l = st.lage;
  return { fehlt: st.fehlt, land: st.land, phase: l.phase, klasse: l.klasse || 0, haus: l.hausText || '', ergebnisse: (l.ergebnisse || []).map(e => ({ id: e.id, name: e.name, stand: e.stand, wert: e.wert, satz: e.satz })), pakete: st.pakete.map(p => ({ id: p.id, name: p.name, regeln: p.regeln })), nicht: st.vorab?.nicht || [] };
}
