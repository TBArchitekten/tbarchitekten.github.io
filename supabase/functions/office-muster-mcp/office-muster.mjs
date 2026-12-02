// TBA Office · Muster-Zugang (02.12.2026, Gari): ein Connector nur zum Lesen dessen, was das Büro als Muster nutzt, für
// einen persönlichen Assistenten außerhalb des Office (zuerst Dot in ChatGPT): die Produktbibliothek, der
// Herstellerkatalog und die Muster-Terminpläne; die Anleitungen und Bürovorlagen sind ohnehin öffentliche Seiten.
// Nie dabei: Projekte und wo ein Produkt verwendet wird, Personen, Angebote, Ansätze und Abrechnungen, Ansprechpartner,
// Adressen, Telefon, E-Mail, Notizen und das Kontaktprotokoll. Der Filter steht hier, nicht in den Rechten der
// angemeldeten Person (die sieht mehr): jede Abfrage nennt ihre Spalten, und jede Antwort entsteht aus einer festen Liste
// von Feldern. In Freitexten des Büros werden Nummern und Namen der Projekte zu «[Projekt]» (02.12.2026: eine
// Produktbeschreibung verglich die Ansätze zweier Projekte). Nur lesen; nichts wird geändert.

export class ToolError extends Error {}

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
  // Nur, um Projektnummern und -namen in Freitexten zu schwärzen; sie gehen nie hinaus.
  projekte: 'number,name'
};
export const KATEGORIEN = {
  bodenbelag: 'Bodenbeläge', wandbelag: 'Wandbeläge', decke: 'Decken', fassade: 'Fassade', fenster_tueren: 'Fenster und Türen',
  sanitaer: 'Sanitär', licht: 'Licht', beschlaege: 'Beschläge', sonstiges: 'Sonstiges'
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

// extractText(bytes, mime, name) → {text, note}: im Edge-Runtime das PDF-Lesen, in den Tests eine Attrappe; ohne es kein Text.
export function createMusterTools({ sb, extractText }) {
  let schwaerzer = null;
  const ohneProjektLaden = () => (schwaerzer ||= rows(sb.from('office_projects').select(SPALTEN.projekte).limit(5000), 'projekte').then(projektSchwaerzer));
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
    const [produkte, firmen, vorlagen] = await Promise.all([
      rows(sb.from('office_produkte').select('kategorie,status').eq('archiviert', false).limit(5000), 'produkte'),
      rows(sb.from('office_hersteller').select('id').eq('archiviert', false).limit(5000), 'hersteller'),
      rows(sb.from('office_terminplan_templates').select(SPALTEN.vorlagen).eq('is_active', true).order('phase'), 'vorlagen')
    ]);
    const jeKategorie = {};
    for (const p of produkte) { const k = KATEGORIEN[p.kategorie] || 'Sonstiges'; jeKategorie[k] = (jeKategorie[k] || 0) + 1 }
    return {
      inhalt: 'Was das Büro als Muster nutzt, nur zum Lesen. ' + NIE_DABEI,
      produktbibliothek: { produkte: produkte.length, geprueft: produkte.filter(p => p.status === 'geprueft').length, je_kategorie: jeKategorie },
      herstellerkatalog: { firmen: firmen.length },
      muster_terminplaene: vorlagen.map(t => terminplanAus(t)),
      oeffentliche_seiten: OEFFENTLICHE_SEITEN
    };
  }

  async function searchProducts(a = {}) {
    const limit = begrenzt(a.limit, 20, 50);
    let q = sb.from('office_produkte').select(SPALTEN.produkte).eq('archiviert', false);
    const kat = Object.keys(KATEGORIEN).find(k => fold(k) === fold(a.kategorie) || fold(KATEGORIEN[k]) === fold(a.kategorie));
    if (a.kategorie && !kat) throw new ToolError('Unbekannte Kategorie. Möglich: ' + Object.values(KATEGORIEN).join(', ') + '.');
    if (kat) q = q.eq('kategorie', kat);
    if (a.nur_geprueft === true) q = q.eq('status', 'geprueft');
    let liste = await rows(q.order('name').limit(2000), 'produkte');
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
    let liste = await rows(sb.from('office_hersteller').select(SPALTEN.hersteller).eq('archiviert', false).order('firma').limit(2000), 'hersteller');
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

  return { overview, searchProducts, readProduct, readDocument, searchManufacturers, readManufacturer, scheduleTemplates };
}
