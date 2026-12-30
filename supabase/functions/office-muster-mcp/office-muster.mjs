// TBA Office · Muster-Zugang (02.12.2026, Gari): ein Connector nur zum Lesen dessen, was das Büro als Muster nutzt, für
// einen persönlichen Assistenten außerhalb des Office (zuerst Dot in ChatGPT): die Produktbibliothek, der
// Herstellerkatalog und die Muster-Terminpläne; die Anleitungen und Bürovorlagen sind ohnehin öffentliche Seiten.
// Nie dabei: Projekte und wo ein Produkt verwendet wird, Personen, Angebote, Ansätze und Abrechnungen, Ansprechpartner,
// Adressen, Telefon, E-Mail, Notizen und das Kontaktprotokoll. Der Filter steht hier, nicht in den Rechten der
// angemeldeten Person (die sieht mehr): jede Abfrage nennt ihre Spalten, und jede Antwort entsteht aus einer festen Liste
// von Feldern. In Freitexten des Büros werden Nummern und Namen der Projekte zu «[Projekt]» (02.12.2026: eine
// Produktbeschreibung verglich die Ansätze zweier Projekte). Nur lesen; nichts wird geändert.
// Seit 04.12.2026 (Gari: «ábrele el Aufgabenbibliothek y el Projektstart», dazu die Kostenberechnung): die
// Muster-Kostenberechnung (office_kosten_templates, leere Vorlage ohne Beträge), die Aufgabenbibliothek LPH 3 und die
// Bürovorlagen des Projektstarts. Die beiden letzten sind dieselben Dateien wie im Werkzeug (öffentlich auf der Seite);
// die Funktion bekommt sie als Kopie (per Test gleich gehalten) von index.ts gereicht.
// Seit 05.12.2026 (Gari: «Construye la bandeja así»): Vorabzüge. Der Assistent schlägt Änderungen an Produktbibliothek
// und Herstellerkatalog vor (propose_changes); die Datenbank prüft sie (office_muster_vorschlaege_einreichen) und legt sie
// der Person in den Chat des Office, die mit «Bestätigen» übernimmt. Geschrieben wird hier nie in eine Tabelle; zurück
// bekommt der Assistent nur seine eigenen Vorschläge und deren Entscheidung (my_proposals), nie den Stand des Büros darin.

export class ToolError extends Error {}

import { alle } from '../_office/alle.mjs';

export const BUCKET = 'office-produkte';
// Dokumentarten ohne Projekt und ohne Preise: Datenblätter, Anleitungen, Erklärungen, Nachweise.
export const DOKUMENT_ARTEN = ['datenblatt', 'verlegeanleitung', 'pflegeanleitung', 'leistungserklaerung', 'epd', 'zertifikat', 'sicherheitsdatenblatt'];
// Spalten, die eine Abfrage nennt; nichts darüber hinaus (keine Personen, keine Projekte, keine Freitexte des Büros zu Firmen).
export const SPALTEN = {
  produkte: 'id,typ,kategorie,name,hersteller,hersteller_id,serie,familie,beschreibung,merkmale,fehlend,farbe,quelle_url,bestand,status,geprueft_am,updated_at',
  // projekt_id und projekt_bezeichnung nur, um Zeilen mit Projektbezug zu verwerfen; sie gehen nie hinaus.
  preise: 'produkt_id,art,betrag,einheit,stand,quelle,kg,gewerk,projekt_id,projekt_bezeichnung',
  dokumente: 'id,produkt_id,art,name,mime_type,seiten,storage_path,created_at',
  hersteller: 'id,firma,typ,kategorien,produkte,website,updated_at',
  vorlagen: 'phase,title,description,version,status,state,updated_at',
  kosten: 'title,norm,version,status,description,state,updated_at',
  // Nur, um Projektnummern und -namen in Freitexten zu schwärzen; sie gehen nie hinaus.
  projekte: 'number,name',
  // Eigene Vorabzüge: was der Assistent geschickt hat (eingabe) und die Entscheidung; nie «vorher» oder «anzeige».
  vorschlaege: 'id,art,produkt_id,hersteller_id,status,erledigt_grund,ergebnis_id,eingabe,created_at,erledigt_am'
};
export const KATEGORIEN = {
  bodenbelag: 'Bodenbeläge', wandbelag: 'Wandbeläge', decke: 'Decken', fassade: 'Fassade', fenster_tueren: 'Fenster und Türen',
  sanitaer: 'Sanitär', spiegel: 'Spiegel', heizkoerper: 'Heizkörper', kamine: 'Kamine und Öfen', licht: 'Licht', schalter: 'Schalter und Steckdosen',
  beschlaege: 'Beschläge', sonstiges: 'Sonstiges'
};
export const HERSTELLER_TYPEN = {
  hersteller: 'Hersteller', systemhersteller: 'Systemhersteller', ausfuehrender: 'Ausführende Firma', vertrieb: 'Vertrieb', verband: 'Verband'
};
export const DOKUMENT_NAMEN = {
  datenblatt: 'Datenblatt', verlegeanleitung: 'Verlegeanleitung', pflegeanleitung: 'Pflegeanleitung', leistungserklaerung: 'Leistungserklärung',
  epd: 'EPD', zertifikat: 'Zertifikat', sicherheitsdatenblatt: 'Sicherheitsdatenblatt'
};
// Öffentliche Seiten des Office (ohne Anmeldung, wie das Repo): die Muster und Anleitungen zum Lesen im Browser.
export const OEFFENTLICHE_SEITEN = [
  { titel: 'Muster LPH 3 mit Anleitung (Planner)', url: 'https://tbarchitekten.github.io/planner-lph3-hilfe.html' },
  { titel: 'Anleitung Terminplan', url: 'https://tbarchitekten.github.io/terminplan-hilfe.html' },
  { titel: 'Anleitung Kostenberechnung', url: 'https://tbarchitekten.github.io/kostenberechnung-hilfe.html' },
  { titel: 'Projektstart mit den Bürovorlagen', url: 'https://tbarchitekten.github.io/projektstart.html' }
];
// Vorabzüge: Arten, Zustände und Gründe, wie der Assistent sie liest.
export const VORSCHLAG_ARTEN = ['produkt_neu', 'produkt_aendern', 'listenpreis', 'hersteller_neu', 'hersteller_aendern'];
export const VORSCHLAG_STATUS = { offen: 'wartet auf Entscheidung', uebernommen: 'übernommen', abgelehnt: 'abgelehnt', erledigt: 'nicht übernommen' };
export const VORSCHLAG_GRUENDE = {
  ueberholt: 'Der Eintrag hat sich inzwischen im Office geändert; nichts übernommen.', gibt_es_schon: 'Gab es inzwischen schon.',
  ziel_fehlt: 'Der Eintrag ist nicht mehr da oder archiviert.'
};
export const NIE_DABEI = 'Nie dabei: Projekte und wo ein Produkt verwendet wird, Personen, Angebote, Ansätze und Abrechnungen, Ansprechpartner, Adressen, Telefon, E-Mail, Notizen und das Kontaktprotokoll.';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PHASE = /^LPH[1-9]$/;
const text = (v, max) => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  return s ? (max && s.length > max ? s.slice(0, max) + ' …' : s) : null;
};
const datum = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const httpsUrl = v => (typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v) && v.length <= 600 ? v : null);
const ohneLeere = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && !v.length)));
const fold = s => String(s || '').toLocaleLowerCase('de').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const begrenzt = (n, def, max) => { const x = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : def; return Math.min(Math.max(x, 1), max) };
function id(value, was) {
  const v = String(value || '').trim();
  if (!UUID.test(v)) throw new ToolError(`Unbekannte ${was}-ID. Erst suchen, dann die ID aus dem Ergebnis nehmen.`);
  return v.toLowerCase();
}
// Wörter aus Projektnamen, die zugleich Alltagswörter sind (eine Farbe im Datenblatt bleibt eine Farbe).
const ALLTAGSWOERTER = new Set(['schwarz', 'weiss', 'grau', 'braun', 'gruen', 'roth', 'rot', 'blau', 'gelb', 'haus', 'villa', 'museum', 'neubau', 'umbau',
  'sanierung', 'wohnhaus', 'wohnung', 'buero', 'halle', 'schule', 'kita']);
const regexText = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alsWort = t => `(?<![\\p{L}\\p{N}])${regexText(t)}(?![\\p{L}\\p{N}])`;
// Aus der Liste der Projekte: eine Funktion, die Projektnummern (ab drei Zeichen) und Projektnamen (ganz, und einzelne
// Wörter ab fünf Buchstaben außer Alltagswörtern) durch «[Projekt]» ersetzt. Bei Dokumenten ohne die Nummern: dort
// sind vierstellige Zahlen meist Maße und Werte.
export function projektSchwaerzer(projekte = []) {
  const nummern = [...new Set(projekte.map(p => String(p?.number || '').trim()).filter(n => n.length >= 3))];
  const namen = new Set();
  for (const p of projekte) {
    const name = String(p?.name || '').trim();
    if (name.length >= 4) namen.add(name);
    for (const w of name.split(/[\s,;:()\/–-]+/)) if (w.length >= 5 && !ALLTAGSWOERTER.has(fold(w))) namen.add(w);
  }
  const reNamen = namen.size ? new RegExp([...namen].sort((x, y) => y.length - x.length).map(alsWort).join('|'), 'giu') : null;
  const reNummern = nummern.length ? new RegExp(nummern.sort((x, y) => y.length - x.length).map(alsWort).join('|'), 'giu') : null;
  return (wert, { nummern: mitNummern = true } = {}) => {
    if (typeof wert !== 'string' || !wert) return wert;
    let r = reNamen ? wert.replace(reNamen, '[Projekt]') : wert;
    if (mitNummern && reNummern) r = r.replace(reNummern, '[Projekt]');
    return r;
  };
}
const unveraendert = w => w;

async function rows(query, was) {
  const { data, error } = await query;
  if (error) throw new Error(`office_muster_${was}: ${error.message || error.code || 'query_failed'}`);
  return data || [];
}

// Was hinaus darf, Feld für Feld.
export function listenpreisAus(p, ohneProjekt = unveraendert) {
  return ohneLeere({ betrag: Number.isFinite(Number(p.betrag)) ? Number(p.betrag) : null, einheit: text(p.einheit, 8), stand: datum(p.stand),
    quelle: ohneProjekt(text(p.quelle, 300)), kg: text(p.kg, 3), gewerk: text(p.gewerk, 12) });
}
// Nur Listenpreise ohne jeden Projektbezug.
export const istListenpreis = p => p && p.art === 'listenpreis_material' && !p.projekt_id && !text(p.projekt_bezeichnung);
export function dokumentAus(d, ohneProjekt = unveraendert) {
  return ohneLeere({ id: d.id, art: DOKUMENT_NAMEN[d.art] || null, name: ohneProjekt(text(d.name, 200)), seiten: Number.isInteger(d.seiten) ? d.seiten : null,
    hochgeladen: datum(d.created_at), lesbar: d.mime_type === 'application/pdf' });
}
export function merkmaleAus(liste, ohneProjekt = unveraendert) {
  return (Array.isArray(liste) ? liste : []).filter(m => m && text(m.feld)).slice(0, 200)
    .map(m => ohneLeere({ feld: ohneProjekt(text(m.feld, 120)), wert: ohneProjekt(text(m.wert, 600)), seite: Number.isInteger(m.seite) ? m.seite : null }));
}
export function produktAus(p, { firmen = new Map(), preise = [], dokumente = [], kurz = false, ohneProjekt = unveraendert } = {}) {
  const firma = p.hersteller_id ? firmen.get(p.hersteller_id) : null;
  const basis = {
    id: p.id, name: ohneProjekt(text(p.name, 200)), art: p.typ === 'leistung' ? 'Leistung' : 'Produkt', kategorie: KATEGORIEN[p.kategorie] || null,
    hersteller: text(firma?.firma || p.hersteller, 200), hersteller_id: firma ? firma.id : null, serie: ohneProjekt(text(p.serie, 160)), familie: ohneProjekt(text(p.familie, 160)),
    geprueft: p.status === 'geprueft', geprueft_am: datum(p.geprueft_am), stand: datum(p.updated_at)
  };
  const listenpreise = preise.filter(istListenpreis).map(x => listenpreisAus(x, ohneProjekt));
  const docs = dokumente.filter(d => DOKUMENT_ARTEN.includes(d.art)).map(d => dokumentAus(d, ohneProjekt));
  if (kurz) {
    const fehlend = Array.isArray(p.fehlend) ? p.fehlend.length : 0;
    return ohneLeere({ ...basis, listenpreis: listenpreise[0] || null, dokumente: [...new Set(docs.map(d => d.art))], fehlende_angaben: fehlend || null });
  }
  return ohneLeere({
    ...basis, beschreibung: ohneProjekt(text(p.beschreibung, 4000)), merkmale: merkmaleAus(p.merkmale, ohneProjekt),
    fehlende_angaben: (Array.isArray(p.fehlend) ? p.fehlend : []).map(f => ohneProjekt(text(typeof f === 'string' ? f : f?.feld, 160))).filter(Boolean),
    farbe: /^#[0-9a-f]{6}$/i.test(p.farbe || '') ? p.farbe : null, quelle_url: httpsUrl(p.quelle_url), bestand: p.bestand === true ? true : null,
    listenpreise, dokumente: docs
  });
}
export function herstellerAus(h, { produkte = null, anzahl = null, ohneProjekt = unveraendert } = {}) {
  return ohneLeere({
    id: h.id, firma: text(h.firma, 200), typ: HERSTELLER_TYPEN[h.typ] || null,
    kategorien: (Array.isArray(h.kategorien) ? h.kategorien : []).map(k => KATEGORIEN[k]).filter(Boolean),
    angebot: ohneProjekt(text(h.produkte, 1000)), website: httpsUrl(h.website), stand: datum(h.updated_at),
    produkte_in_der_bibliothek: anzahl, produkte
  });
}
// Ein Muster-Terminplan kompakt: Gruppen und Vorgänge mit Dauer, Abhängigkeiten und Zuständigkeit (Rollen des Musters).
export function terminplanAus(t, { mitVorgaengen = false } = {}) {
  const st = t.state && typeof t.state === 'object' ? t.state : {};
  const gruppen = Array.isArray(st.groups) ? st.groups : [], vorgaenge = Array.isArray(st.tasks) ? st.tasks : [];
  const kopf = ohneLeere({ phase: PHASE.test(t.phase || '') ? t.phase : null, titel: text(t.title, 200), version: text(t.version, 20),
    status: text(t.status, 40), beschreibung: text(t.description, 2000), stand: datum(t.updated_at), gruppen: gruppen.length, vorgaenge: vorgaenge.length });
  if (!mitVorgaengen) return kopf;
  const gruppe = new Map(gruppen.map(g => [g.id, ohneLeere({ id: text(g.id, 40), psp: text(g.wbs, 20), name: text(g.name, 200) })]));
  // Abhängigkeiten wie im Terminplan: {pred, rel (EA, AA, EE, AE), lagDays}; ältere Muster nur pred und rel am Vorgang.
  const vorgaenger = v => (Array.isArray(v.dependencies) && v.dependencies.length ? v.dependencies : (v.pred ? [{ pred: v.pred, rel: v.rel }] : []))
    .filter(d => d && d.pred)
    .map(d => ohneLeere({ id: text(d.pred, 40), art: text(d.rel, 4), versatz_at: Number.isFinite(Number(d.lagDays)) && Number(d.lagDays) ? Number(d.lagDays) : null }));
  return {
    ...kopf, gruppen_liste: [...gruppe.values()],
    vorgaenge_liste: vorgaenge.slice(0, 400).map(v => ohneLeere({
      id: text(v.id, 40), name: text(v.name, 240), gruppe: gruppe.get(v.group)?.name || text(v.group, 40),
      art: v.type === 'milestone' ? 'Meilenstein' : 'Vorgang', dauer_at: Number.isFinite(Number(v.durationAT)) ? Number(v.durationAT) : null,
      vorgaenger: vorgaenger(v), zustaendig: text(v.owner, 80), optional: v.optional === true ? true : null,
      bedingung: text(v.planningCondition, 400), hinweis: text(v.note, 600)
    }))
  };
}

// Freie Werte der Bürovorlagen (Texte, Listen, kleine Objekte) gekürzt und ohne Leeres weitergeben.
function kappen(v, max = 1500, tiefe = 0) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') return text(v, max);
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v;
  if (tiefe > 4) return null;
  if (Array.isArray(v)) { const a = v.slice(0, 80).map(x => kappen(x, max, tiefe + 1)).filter(x => x !== null); return a.length ? a : null }
  if (typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v).slice(0, 40)) { const y = kappen(x, max, tiefe + 1); if (y !== null) o[k] = y }
    return Object.keys(o).length ? o : null;
  }
  return null;
}

const EINGABE = { menge: 'Menge × Kennwert', betrag: 'Betrag' };
// Muster-Kostenberechnung: die Kostengruppen der DIN 276 mit dem, was das Büro vorbelegt (entfällt, Eingabeart, Einheit,
// Hinweis), und die Reihe des Baupreisindex. Die Vorlage hat keine Beträge und keine Mengen.
export function kostenvorlageAus(t, { kg = null } = {}) {
  const st = t.state && typeof t.state === 'object' ? t.state : {};
  const ziffern = kg === null || kg === undefined || kg === '' ? '' : String(kg).replace(/\D/g, '').slice(0, 3);
  if (kg && !ziffern) throw new ToolError('Kostengruppe als Zahl angeben, z. B. «300» für alle 3xx oder «331».');
  const praefix = ziffern.replace(/0+$/, '') || ziffern;
  const gruppen = st.gruppen && typeof st.gruppen === 'object' ? st.gruppen : {};
  const vorlagen = st.vorlagen && typeof st.vorlagen === 'object' ? st.vorlagen : {};
  const zeilen = (Array.isArray(st.katalog) ? st.katalog : [])
    .filter(z => z && /^\d{3}$/.test(String(z.kg || '')) && (!praefix || String(z.kg).startsWith(praefix)))
    .map(z => {
      const g = gruppen[z.kg] || {}, v = vorlagen[z.kg] || {};
      return ohneLeere({ kg: String(z.kg), titel: text(z.titel, 200), optional: z.optional === true ? true : null,
        entfaellt: g.status === 'entfaellt' ? true : null, bemerkung: text(g.notiz, 300),
        eingabe: EINGABE[v.modus] || null, einheit: text(v.einheit, 12), hinweis: text(v.hinweis, 400) });
    });
  const indizes = (Array.isArray(st.indizes) ? st.indizes : [])
    .filter(x => x && /^\d{4}-Q[1-4]$/.test(String(x.quartal || '')) && Number.isFinite(Number(x.wert)))
    .map(x => ({ quartal: x.quartal, wert: Number(x.wert) }));
  return ohneLeere({
    titel: text(t.title, 200), norm: text(t.norm, 40), version: text(t.version, 20), status: text(t.status, 40),
    beschreibung: text(t.description, 1200), stand: datum(t.updated_at),
    umsatzsteuer_prozent: Number.isFinite(Number(st.ustProzent)) && String(st.ustProzent).trim() ? Number(st.ustProzent) : null,
    baupreisindex: indizes.length ? ohneLeere({ reihe: text(st.indexReihe, 300), werte: indizes }) : null,
    zuschlag_hinweis: text(st.zuschlag?.notiz, 300),
    kostengruppen_gesamt: zeilen.length, kostengruppen: zeilen,
    anleitung: 'https://tbarchitekten.github.io/kostenberechnung-hilfe.html'
  });
}

const LPH3_ANLEITUNG = 'https://tbarchitekten.github.io/planner-lph3-hilfe.html';
// Seit 21.12.2026 (Lücke 9 der Systemkarte): auch die Aufgabenbibliotheken LPH 5 und LPH 6 und 7, dieselben Dateien wie im
// Planner (Kopien, per Test gleich). Ohne Phase die LPH 3 wie bisher; eine Aufgabe findet ihre Bibliothek am Code (L3, L5, L6, L7).
export const BIBLIOTHEKEN = Object.freeze({
  LPH2: { titel: 'Aufgabenbibliothek LPH 1 und 2 (Muster-Planner)', anleitung: 'https://tbarchitekten.github.io/planner-lph2-hilfe.html' },
  LPH3: { titel: 'Aufgabenbibliothek LPH 3 (Muster-Planner)', anleitung: LPH3_ANLEITUNG },
  LPH5: { titel: 'Aufgabenbibliothek LPH 5 (Muster-Planner)', anleitung: 'https://tbarchitekten.github.io/planner-lph5-hilfe.html' },
  LPH6: { titel: 'Aufgabenbibliothek LPH 6 und 7 (Vergabe)', anleitung: 'https://tbarchitekten.github.io/vergabe-hilfe.html' }
});
// «LPH 5», «5», «lph6», «LPH 6 und 7», «LPH7», «LPH 1 und 2» → Schlüssel der Bibliothek; L7-Codes gehören zur LPH 6 und 7,
// L1-Codes zur LPH 1 und 2 (seit 22.12.2026).
export function bibliothekSchluessel(phase = '', code = '') {
  const c = /^L([123567])\./i.exec(String(code || '').trim());
  if (c) return c[1] === '7' ? 'LPH6' : c[1] === '1' ? 'LPH2' : 'LPH' + c[1];
  const p = String(phase || '').toUpperCase().replace(/LPH|PHASE|\s|UND.*$/g, '');
  if (!p) return 'LPH3';
  if (p === '7' || p.startsWith('6')) return 'LPH6';
  if (/^[12]/.test(p)) return 'LPH2';
  return ['3', '5'].includes(p) ? 'LPH' + p : '';
}
// Aufgabenbibliothek: Abgaben oder Schritte (Buckets) mit ihren Aufgaben, Prüfpunkten und Rollen. Ohne Stundenwerte.
export function aufgabeAus(t, anleitung = LPH3_ANLEITUNG) {
  const checks = Array.isArray(t.checks) ? t.checks : [], codes = Array.isArray(t.checkCodes) ? t.checkCodes : [];
  return ohneLeere({
    id: text(t.id, 40), titel: text(t.title, 300), ergebnis: text(t.result, 1200),
    pruefpunkte: checks.slice(0, 40).map((c, i) => ohneLeere({ code: text(codes[i], 40), text: text(c, 800) })),
    psp: kappen(t.psp, 200), umfang: kappen(t.scope, 600), zustaendig: kappen(t.owner, 200), pruefung: kappen(t.review, 300),
    beteiligte: kappen(t.participants, 300), grundlage: kappen(t.basis, 1200), hoai: kappen(t.hoai, 800),
    bedingung: kappen(t.condition, 800), erledigt_wenn: kappen(t.doneWhen, 1200), erzeugt: kappen(t.produces, 400),
    braucht: kappen(t.requires, 400), schritt: kappen(t.step, 200), labels: kappen(t.labels, 120), termin: kappen(t.schedule, 200),
    anleitung: t.id && anleitung ? anleitung + (anleitung === LPH3_ANLEITUNG ? '#' + encodeURIComponent(String(t.id)) : '') : null
  });
}
export function abgabeAus(b, { mitAufgaben = false, anleitung = LPH3_ANLEITUNG } = {}) {
  const aufgaben = Array.isArray(b.tasks) ? b.tasks : [];
  return ohneLeere({
    code: text(b.code, 40), titel: text(b.title, 300), tor: text(b.gate, 300), art: text(b.kind, 60), empfaenger: text(b.recipient, 200),
    zusammenfassung: text(b.summary, 1200), lieferungen: kappen(b.deliverables, 600), abschluss: kappen(b.closingResults, 600),
    hinweis: text(b.note, 800), aufgaben: mitAufgaben ? aufgaben.map(x => aufgabeAus(x, anleitung)) : aufgaben.length
  });
}

// Bürovorlagen des Projektstarts: Textbausteine (Kopf, Überschriften, Tabellen mit ihren Spalten, Felder) und die
// vorbelegten Zeilen, wie ein neues Projekt sie bekommt; das Datum des Tages fällt weg.
function bausteinAus(b) {
  return ohneLeere({
    typ: text(b?.typ, 20), id: text(b?.id, 40), titel: text(b?.titel || b?.text, 800),
    felder: Array.isArray(b?.felder) ? b.felder.map(f => ohneLeere({ feld: text(Array.isArray(f) ? f[1] : f?.kopf, 120), hilfe: text(Array.isArray(f) ? f[2] : null, 300) })) : null,
    spalten: Array.isArray(b?.spalten) ? b.spalten.map(x => text(x?.kopf, 80)).filter(Boolean) : null
  });
}

// extractText(bytes, mime, name) → {text, note}: im Edge-Runtime das PDF-Lesen, in den Tests eine Attrappe; ohne es kein Text.
/** @param {{sb:any, extractText?:any, bibliothek?:any, bibliotheken?:Record<string, any>|null, projektstart?:any}} opts */
export function createMusterTools({ sb, extractText, bibliothek, bibliotheken = null, projektstart }) {
  // bibliotheken: {LPH2, LPH3, LPH5, LPH6}; bibliothek allein ist die LPH 3 (wie bis 20.12.2026).
  const BIB = { LPH3: bibliothek || null, ...(bibliotheken || {}) };
  let schwaerzer = null;
  const ohneProjektLaden = () => (schwaerzer ||= rows(alle(() => sb.from('office_projects').select(SPALTEN.projekte).order('id')), 'projekte').then(projektSchwaerzer));
  async function firmenVon(ids) {
    const liste = [...new Set(ids.filter(Boolean))];
    if (!liste.length) return new Map();
    const firmen = await rows(sb.from('office_hersteller').select(SPALTEN.hersteller).in('id', liste).eq('archiviert', false), 'hersteller');
    return new Map(firmen.map(f => [f.id, f]));
  }
  async function zuProdukten(produkte) {
    const ids = produkte.map(p => p.id);
    if (!ids.length) return { preise: [], dokumente: [], firmen: new Map() };
    const [preise, dokumente, firmen] = await Promise.all([
      rows(sb.from('office_produkt_preise').select(SPALTEN.preise).in('produkt_id', ids).eq('art', 'listenpreis_material').is('projekt_id', null)
        .order('stand', { ascending: false, nullsFirst: false }), 'preise'),
      rows(sb.from('office_produkt_dokumente').select(SPALTEN.dokumente).in('produkt_id', ids).in('art', DOKUMENT_ARTEN).order('created_at', { ascending: false }), 'dokumente'),
      firmenVon(produkte.map(p => p.hersteller_id))
    ]);
    return { preise, dokumente, firmen };
  }
  const von = (liste, produktId) => liste.filter(x => x.produkt_id === produktId);

  async function overview() {
    const [produkte, firmen, vorlagen, kosten] = await Promise.all([
      rows(alle(() => sb.from('office_produkte').select('kategorie,status').eq('archiviert', false).order('id')), 'produkte'),
      rows(alle(() => sb.from('office_hersteller').select('id').eq('archiviert', false).order('id')), 'hersteller'),
      rows(sb.from('office_terminplan_templates').select(SPALTEN.vorlagen).eq('is_active', true).order('phase'), 'vorlagen'),
      rows(sb.from('office_kosten_templates').select(SPALTEN.kosten).eq('is_active', true).order('updated_at', { ascending: false }).limit(1), 'kostenvorlage')
    ]);
    const jeKategorie = {};
    for (const p of produkte) { const k = KATEGORIEN[p.kategorie] || 'Sonstiges'; jeKategorie[k] = (jeKategorie[k] || 0) + 1 }
    return {
      inhalt: 'Was das Büro als Muster nutzt, nur zum Lesen. ' + NIE_DABEI,
      produktbibliothek: { produkte: produkte.length, geprueft: produkte.filter(p => p.status === 'geprueft').length, je_kategorie: jeKategorie },
      herstellerkatalog: { firmen: firmen.length },
      muster_terminplaene: vorlagen.map(t => terminplanAus(t)),
      muster_kostenberechnung: kosten[0] ? ohneLeere({ titel: text(kosten[0].title, 200), norm: text(kosten[0].norm, 40), version: text(kosten[0].version, 20),
        status: text(kosten[0].status, 40), stand: datum(kosten[0].updated_at), werkzeug: 'cost_template' }) : null,
      aufgabenbibliothek: bibliothek && Array.isArray(bibliothek.buckets) ? ohneLeere({ phase: text(bibliothek.phase, 20), version: text(bibliothek.version, 20),
        status: text(bibliothek.status, 120), abgaben: bibliothek.buckets.length,
        aufgaben: bibliothek.buckets.reduce((n, b) => n + (Array.isArray(b.tasks) ? b.tasks.length : 0), 0), werkzeug: 'task_library' }) : null,
      weitere_aufgabenbibliotheken: ['LPH2', 'LPH5', 'LPH6'].filter(k => BIB[k] && Array.isArray(BIB[k].buckets)).map(k => ohneLeere({ phase: k, titel: BIBLIOTHEKEN[k].titel,
        version: text(BIB[k].version, 20), status: text(BIB[k].status, 120), abgaben: BIB[k].buckets.length,
        aufgaben: BIB[k].buckets.reduce((n, b) => n + (Array.isArray(b.tasks) ? b.tasks.length : 0), 0), werkzeug: 'task_library (phase «' + k + '»)' })),
      projektstart: projektstart?.listen && projektstart?.texte ? { listen: Object.keys(projektstart.listen).length,
        texte: (projektstart.texte.ARTEN || []).length, werkzeug: 'project_start_templates' } : null,
      oeffentliche_seiten: OEFFENTLICHE_SEITEN
    };
  }

  async function searchProducts(a = {}) {
    const limit = begrenzt(a.limit, 20, 50);
    const kat = Object.keys(KATEGORIEN).find(k => fold(k) === fold(a.kategorie) || fold(KATEGORIEN[k]) === fold(a.kategorie));
    if (a.kategorie && !kat) throw new ToolError('Unbekannte Kategorie. Möglich: ' + Object.values(KATEGORIEN).join(', ') + '.');
    let liste = await rows(alle(() => {
      let q = sb.from('office_produkte').select(SPALTEN.produkte).eq('archiviert', false);
      if (kat) q = q.eq('kategorie', kat);
      if (a.nur_geprueft === true) q = q.eq('status', 'geprueft');
      return q.order('name').order('id');
    }), 'produkte');
    const firmenAlle = await firmenVon(liste.map(p => p.hersteller_id));
    const begriffe = fold(a.query).split(/[^a-z0-9]+/).filter(t => t.length > 1).slice(0, 12);
    const herstellerFilter = fold(a.hersteller);
    const suchtext = p => fold([p.name, p.hersteller, firmenAlle.get(p.hersteller_id)?.firma, p.serie, p.familie, p.beschreibung,
      ...(Array.isArray(p.merkmale) ? p.merkmale : []).map(m => (m?.feld || '') + ' ' + (m?.wert || ''))].join(' '));
    if (herstellerFilter) liste = liste.filter(p => fold(firmenAlle.get(p.hersteller_id)?.firma || p.hersteller).includes(herstellerFilter));
    if (begriffe.length) {
      const treffer = p => { const s = suchtext(p); return begriffe.filter(t => s.includes(t)).length };
      liste = liste.map(p => [treffer(p), p]).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0]).map(([, p]) => p);
    }
    const gesamt = liste.length;
    const seite = liste.slice(0, limit);
    const [extra, ohneProjekt] = await Promise.all([zuProdukten(seite), ohneProjektLaden()]);
    return {
      gesamt, gezeigt: seite.length,
      produkte: seite.map(p => produktAus(p, { firmen: extra.firmen, preise: von(extra.preise, p.id), dokumente: von(extra.dokumente, p.id), kurz: true, ohneProjekt }))
    };
  }

  async function readProduct(a = {}) {
    const pid = id(a.produkt_id, 'Produkt');
    const [p] = await rows(sb.from('office_produkte').select(SPALTEN.produkte).eq('id', pid).eq('archiviert', false).limit(1), 'produkt');
    if (!p) throw new ToolError('Dieses Produkt steht nicht (mehr) in der Produktbibliothek.');
    const [extra, ohneProjekt] = await Promise.all([zuProdukten([p]), ohneProjektLaden()]);
    return produktAus(p, { firmen: extra.firmen, preise: extra.preise, dokumente: extra.dokumente, ohneProjekt });
  }

  async function readDocument(a = {}) {
    const did = id(a.dokument_id, 'Dokument');
    const [d] = await rows(sb.from('office_produkt_dokumente').select(SPALTEN.dokumente).eq('id', did).in('art', DOKUMENT_ARTEN).limit(1), 'dokument');
    if (!d) throw new ToolError('Dieses Dokument gibt es hier nicht. Lesbar sind Datenblätter, Anleitungen, Leistungserklärungen, EPD, Zertifikate und Sicherheitsdatenblätter.');
    const [p] = await rows(sb.from('office_produkte').select('id,name').eq('id', d.produkt_id).eq('archiviert', false).limit(1), 'produkt');
    if (!p) throw new ToolError('Das Produkt zu diesem Dokument steht nicht mehr in der Produktbibliothek.');
    const ohneProjekt = await ohneProjektLaden();
    const kopf = { dokument: dokumentAus(d, ohneProjekt), produkt: { id: p.id, name: ohneProjekt(text(p.name, 200)) } };
    if (d.mime_type !== 'application/pdf') return { ...kopf, text: '', hinweis: 'Ein Bild, kein Text.' };
    if (!extractText) return { ...kopf, text: '', hinweis: 'Text lesen geht hier nicht.' };
    const { data, error } = await sb.storage.from(BUCKET).download(d.storage_path);
    if (error || !data) throw new Error('office_muster_download: ' + (error?.message || 'no_data'));
    const bytes = new Uint8Array(await data.arrayBuffer());
    const gelesen = await extractText(bytes, d.mime_type, d.name || 'dokument.pdf');
    // Im Dokument nur die Namen schwärzen: vierstellige Zahlen sind dort meist Maße und Werte.
    const inhalt = ohneProjekt(String(gelesen?.text || ''), { nummern: false }), note = gelesen?.note;
    const offset = Math.max(0, Math.trunc(Number(a.offset) || 0));
    const max = begrenzt(a.max_chars, 20000, 60000);
    const teil = inhalt.slice(offset, offset + max);
    const next = offset + teil.length < inhalt.length ? offset + teil.length : null;
    return ohneLeere({ ...kopf, zeichen: inhalt.length, offset, text: teil, next_offset: next, hinweis: note || null });
  }

  async function searchManufacturers(a = {}) {
    const limit = begrenzt(a.limit, 20, 50);
    let liste = await rows(alle(() => sb.from('office_hersteller').select(SPALTEN.hersteller).eq('archiviert', false).order('firma').order('id')), 'hersteller');
    const kat = Object.keys(KATEGORIEN).find(k => fold(k) === fold(a.kategorie) || fold(KATEGORIEN[k]) === fold(a.kategorie));
    if (a.kategorie && !kat) throw new ToolError('Unbekannte Kategorie. Möglich: ' + Object.values(KATEGORIEN).join(', ') + '.');
    if (kat) liste = liste.filter(h => Array.isArray(h.kategorien) && h.kategorien.includes(kat));
    const typ = Object.keys(HERSTELLER_TYPEN).find(k => fold(k) === fold(a.typ) || fold(HERSTELLER_TYPEN[k]) === fold(a.typ));
    if (a.typ && !typ) throw new ToolError('Unbekannter Typ. Möglich: ' + Object.values(HERSTELLER_TYPEN).join(', ') + '.');
    if (typ) liste = liste.filter(h => h.typ === typ);
    const begriffe = fold(a.query).split(/[^a-z0-9]+/).filter(t => t.length > 1).slice(0, 12);
    if (begriffe.length) {
      const treffer = h => { const s = fold([h.firma, h.produkte, ...(h.kategorien || []).map(k => KATEGORIEN[k])].join(' ')); return begriffe.filter(t => s.includes(t)).length };
      liste = liste.map(h => [treffer(h), h]).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0]).map(([, h]) => h);
    }
    const gesamt = liste.length, seite = liste.slice(0, limit);
    const zahl = new Map();
    if (seite.length) {
      const produkte = await rows(sb.from('office_produkte').select('hersteller_id').in('hersteller_id', seite.map(h => h.id)).eq('archiviert', false), 'produkte');
      for (const p of produkte) zahl.set(p.hersteller_id, (zahl.get(p.hersteller_id) || 0) + 1);
    }
    const ohneProjekt = await ohneProjektLaden();
    return { gesamt, gezeigt: seite.length, hersteller: seite.map(h => herstellerAus(h, { anzahl: zahl.get(h.id) || 0, ohneProjekt })) };
  }

  async function readManufacturer(a = {}) {
    const hid = id(a.hersteller_id, 'Hersteller');
    const [h] = await rows(sb.from('office_hersteller').select(SPALTEN.hersteller).eq('id', hid).eq('archiviert', false).limit(1), 'hersteller');
    if (!h) throw new ToolError('Diese Firma steht nicht (mehr) im Herstellerkatalog.');
    const produkte = await rows(sb.from('office_produkte').select('id,name,kategorie,status').eq('hersteller_id', hid).eq('archiviert', false).order('name').limit(200), 'produkte');
    const ohneProjekt = await ohneProjektLaden();
    return herstellerAus(h, { anzahl: produkte.length, ohneProjekt,
      produkte: produkte.map(p => ohneLeere({ id: p.id, name: ohneProjekt(text(p.name, 200)), kategorie: KATEGORIEN[p.kategorie] || null, geprueft: p.status === 'geprueft' })) });
  }

  async function scheduleTemplates(a = {}) {
    const phase = a.phase ? String(a.phase).toUpperCase().replace(/\s+/g, '') : null;
    if (phase && !PHASE.test(phase)) throw new ToolError('Phase als LPH 1 bis LPH 9 angeben, z. B. «LPH3».');
    let q = sb.from('office_terminplan_templates').select(SPALTEN.vorlagen).eq('is_active', true);
    if (phase) q = q.eq('phase', phase);
    const vorlagen = await rows(q.order('phase'), 'vorlagen');
    if (phase && !vorlagen.length) throw new ToolError('Für ' + phase + ' gibt es keinen aktiven Muster-Terminplan.');
    return { muster_terminplaene: vorlagen.map(t => terminplanAus(t, { mitVorgaengen: Boolean(phase) })) };
  }

  async function costTemplate(a = {}) {
    const [t] = await rows(sb.from('office_kosten_templates').select(SPALTEN.kosten).eq('is_active', true)
      .order('updated_at', { ascending: false }).limit(1), 'kostenvorlage');
    if (!t) throw new ToolError('Es gibt gerade keine aktive Muster-Kostenberechnung.');
    return kostenvorlageAus(t, { kg: a.kg });
  }

  async function taskLibrary(a = {}) {
    const schluessel = bibliothekSchluessel(a.phase, a.aufgabe);
    if (!schluessel) throw new ToolError('Aufgabenbibliotheken gibt es für LPH 1 und 2, LPH 3, LPH 5 und LPH 6 und 7 (phase «LPH2», «LPH3», «LPH5» oder «LPH6»).');
    const b = BIB[schluessel], info = BIBLIOTHEKEN[schluessel];
    if (!b || !Array.isArray(b.buckets)) throw new ToolError('Die Aufgabenbibliothek ist hier gerade nicht verfügbar.');
    const weitere = Object.keys(BIBLIOTHEKEN).filter(k => k !== schluessel && BIB[k] && Array.isArray(BIB[k].buckets))
      .map(k => ohneLeere({ phase: k, titel: BIBLIOTHEKEN[k].titel, version: text(BIB[k].version, 20) }));
    const kopf = ohneLeere({ titel: info.titel, phase: text(b.phase, 20), version: text(b.version, 20),
      status: text(b.status, 120), entwurf: b.draft === true ? true : null, stand: datum(b.updated), grundlage: text(b.reference, 400),
      hinweis: text(b.warning, 800), anleitung: info.anleitung, weitere_bibliotheken: weitere });
    const alle = b.buckets.flatMap(k => (Array.isArray(k.tasks) ? k.tasks : []).map(t => [k, t]));
    if (a.aufgabe) {
      const code = String(a.aufgabe).trim().toUpperCase();
      const f = alle.find(([, t]) => String(t.id || '').toUpperCase() === code);
      if (!f) throw new ToolError('Diese Aufgabe gibt es in der Bibliothek nicht. Kennungen wie «L3.PSV.1» oder «L5.…»; ohne Angabe kommt die Übersicht.');
      return { ...kopf, abgabe: abgabeAus({ ...f[0], tasks: [] }), aufgabe: aufgabeAus(f[1], info.anleitung) };
    }
    if (a.abgabe) {
      const code = String(a.abgabe).trim().toUpperCase();
      const k = b.buckets.find(x => String(x.code || '').toUpperCase() === code || String(x.id || '').toUpperCase() === code);
      if (!k) throw new ToolError('Diese Abgabe gibt es nicht. Möglich: ' + b.buckets.map(x => x.code).filter(Boolean).join(', ') + '.');
      return { ...kopf, abgabe: abgabeAus(k, { mitAufgaben: true, anleitung: info.anleitung }) };
    }
    if (a.query) {
      const begriffe = fold(a.query).split(/[^a-z0-9]+/).filter(t => t.length > 1).slice(0, 12);
      const treffer = alle.map(([k, t]) => {
        const s = fold([t.id, t.title, t.result, ...(Array.isArray(t.checks) ? t.checks : []), k.title].join(' '));
        return [begriffe.filter(w => s.includes(w)).length, k, t];
      }).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0]).slice(0, 25);
      return { ...kopf, gefunden: treffer.length, aufgaben: treffer.map(([, k, t]) => ohneLeere({ id: text(t.id, 40), titel: text(t.title, 300), abgabe: text(k.code, 40) })) };
    }
    return { ...kopf, abgaben: b.buckets.map(k => abgabeAus(k)), parameter: kappen(b.parameters, 600), ergebnisse: Array.isArray(b.results) ? b.results.length : null };
  }

  async function projectStartTemplates(a = {}) {
    const listen = projektstart?.listen, texte = projektstart?.texte;
    if (!listen || !texte || !Array.isArray(texte.ARTEN)) throw new ToolError('Die Bürovorlagen des Projektstarts sind hier gerade nicht verfügbar.');
    const namen = Object.keys(listen).filter(k => Array.isArray(listen[k]));
    const wahl = a.vorlage ? fold(a.vorlage).replace(/[^a-z]/g, '') : '';
    const kopf = { seite: 'https://tbarchitekten.github.io/projektstart.html', stand_der_fundstellen: text(texte.STAND, 800) };
    if (!wahl) return {
      inhalt: 'Bürovorlagen LPH 3, mit denen ein Projekt startet: Listen (eine Zeile je Punkt) und zwei Texte. Im Projekt gehören sie danach dem Projekt.',
      ...kopf,
      listen: namen.map(k => ({ vorlage: k, zeilen: listen[k].length, spalten: Object.keys(listen[k][0] || {}) })),
      texte: texte.ARTEN.map(art => { const d = texte.DOKUMENTE?.[art] || {}; return ohneLeere({ vorlage: art, titel: text(d.titel, 200), code: text(d.code, 60),
        untertitel: text(d.untertitel, 300), inhalt: text(d.karte, 400), meilenstein: text(d.meilenstein, 20) }) })
    };
    if (namen.includes(wahl)) return { ...kopf, vorlage: wahl, zeilen: listen[wahl].slice(0, 300).map(z => kappen(z, 1200)).filter(Boolean) };
    if (texte.ARTEN.includes(wahl)) {
      const d = texte.DOKUMENTE?.[wahl] || {};
      const vorbelegt = (typeof texte.vorlage === 'function' ? texte.vorlage(wahl) : []).map(z => { const { datum: _heute, ...rest } = z || {}; return kappen(rest, 1200) }).filter(Boolean);
      return { ...kopf, vorlage: wahl, titel: text(d.titel, 200), code: text(d.code, 60), untertitel: text(d.untertitel, 300),
        aufbau: (Array.isArray(texte.BLOECKE?.[wahl]) ? texte.BLOECKE[wahl] : []).map(bausteinAus), vorbelegt };
    }
    throw new ToolError('Unbekannte Vorlage. Möglich: ' + [...namen, ...texte.ARTEN].join(', ') + '.');
  }

  // Vorabzüge: die Datenbank prüft jeden Vorschlag und sagt, was nicht durchkam und warum. Hier nur die Namen aus den
  // Leseantworten (z. B. «Bodenbeläge», «Ausführende Firma») auf die Schlüssel der Datenbank abbilden.
  async function proposeChanges(a = {}) {
    const liste = Array.isArray(a.vorschlaege) ? a.vorschlaege : [];
    if (!liste.length || liste.length > 20) throw new ToolError('Ein bis zwanzig Vorschläge je Aufruf.');
    const { data, error } = await sb.rpc('office_muster_vorschlaege_einreichen', { p_vorschlaege: liste.map(vorschlagFuerDb), p_absender: text(a.absender, 40) || 'Assistent' });
    if (error) {
      const m = String(error.message || '');
      if (/kein_zugriff|nicht_angemeldet/.test(m)) throw new ToolError('Vorschlagen kann nur ein aktives Mitglied mit eigenem Passwort.');
      if (/ungueltig/.test(m)) throw new ToolError('Ein bis zwanzig Vorschläge je Aufruf, als Liste.');
      throw new Error('office_muster_vorschlaege: ' + (m || error.code || 'rpc_failed'));
    }
    const ein = Array.isArray(data?.eingereicht) ? data.eingereicht : [], nicht = Array.isArray(data?.nicht_eingereicht) ? data.nicht_eingereicht : [];
    return ohneLeere({
      eingereicht: ein.map(x => ({ nr: x.nr, id: x.id, art: x.art })),
      nicht_eingereicht: nicht.map(x => ({ nr: x.nr, grund: text(x.grund, 400) })),
      hinweis: ein.length
        ? 'Liegt als Vorabzug im Chat des TBA Office. Geändert wird erst, wenn die Person bestätigt; was sich inzwischen im Office geändert hat, bleibt. Die Entscheidung steht später in my_proposals.'
        : 'Nichts eingereicht; die Gründe stehen bei jedem Vorschlag.'
    });
  }
  async function myProposals(a = {}) {
    const limit = begrenzt(a.limit, 30, 100);
    let q = sb.from('office_muster_vorschlaege').select(SPALTEN.vorschlaege).order('created_at', { ascending: false }).limit(limit);
    if (a.status) {
      const st = Object.keys(VORSCHLAG_STATUS).find(k => k === fold(a.status) || fold(VORSCHLAG_STATUS[k]) === fold(a.status));
      if (!st) throw new ToolError('Unbekannter Status. Möglich: ' + Object.keys(VORSCHLAG_STATUS).join(', ') + '.');
      q = q.eq('status', st);
    }
    const liste = await rows(q, 'vorschlaege');
    return {
      vorabzuege: liste.map(v => ohneLeere({
        id: v.id, art: VORSCHLAG_ARTEN.includes(v.art) ? v.art : null, produkt_id: v.produkt_id || null, hersteller_id: v.hersteller_id || null,
        status: VORSCHLAG_STATUS[v.status] || null, grund: VORSCHLAG_GRUENDE[v.erledigt_grund] || null, ergebnis_id: v.ergebnis_id || null,
        eingereicht: datum(v.created_at), entschieden: datum(v.erledigt_am), vorschlag: kappen(v.eingabe, 1200)
      }))
    };
  }

  return { overview, searchProducts, readProduct, readDocument, searchManufacturers, readManufacturer, scheduleTemplates,
    costTemplate, taskLibrary, projectStartTemplates, proposeChanges, myProposals };
}

// Ein Vorschlag für die Datenbank: Namen aus den Leseantworten (Kategorie, Typ) werden zu Schlüsseln; alles andere geht,
// wie es ist, und die Datenbank prüft es.
const schluessel = (wert, namen) => {
  if (typeof wert !== 'string') return wert;
  return Object.keys(namen).find(k => fold(k) === fold(wert) || fold(namen[k]) === fold(wert)) || wert;
};
export function vorschlagFuerDb(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const felder = v.felder && typeof v.felder === 'object' && !Array.isArray(v.felder) ? { ...v.felder } : v.felder;
  if (felder && typeof felder === 'object') {
    if ('kategorie' in felder) felder.kategorie = schluessel(felder.kategorie, KATEGORIEN);
    if (Array.isArray(felder.kategorien)) felder.kategorien = felder.kategorien.map(k => schluessel(k, KATEGORIEN));
    if ('typ' in felder) felder.typ = String(v.art || '').startsWith('hersteller') ? schluessel(felder.typ, HERSTELLER_TYPEN) : schluessel(felder.typ, { produkt: 'Produkt', leistung: 'Leistung' });
  }
  return felder === undefined ? { ...v } : { ...v, felder };
}
