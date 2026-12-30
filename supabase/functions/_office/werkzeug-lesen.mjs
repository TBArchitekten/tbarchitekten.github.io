// TBA Office · Was der Assistent aus den Werkzeugen eines Projekts liest (20.12.2026, Claude; Edgar: «Agnes debería poder
// leer … cómo funciona la herramienta y los LPhs y los Terminpläne y los Kostenberechnung y todo lo que está dentro de
// Office … si queremos que Agnes pueda ser proactiva y dar propuestas coherentes»; OK zur Lücke 2 der Systemkarte).
// Bisher kannte der Assistent von Terminplänen nur die Meilensteine und von Kosten, Vergaben, Produkten, Mustermappe und
// Pages nur, dass sich etwas geändert hat. Hier liest er ihren Inhalt, mit der Sitzung der Person: die Datenbank (RLS)
// entscheidet, was sie sieht, genau wie im Werkzeug selbst; wer keinen Zugang zum Controlling hat, bekommt nichts davon.
// Nur lesen. Nie Gehälter, Kalkulationssätze oder Stunden einzelner Personen (Leitfaden «Was darf ins TBA Office?»; im
// Office wird niemand einzeln gemessen). Was zurückkommt, ist knapp: Summen, Stände, Listen mit Grenzen und dem Hinweis,
// wie man enger sucht. Gerechnet wird mit den Kernen der Werkzeuge (Kostenberechnung, Kostenvergleich, LV), nie nachgebaut.
import { fold, pickByName } from "../_shared/office-tools.mjs";
import { fassungVon } from "./entscheidung-fassung.mjs";
import { alle } from "./alle.mjs";
import { verfolgungLesen } from "./kostenverfolgung-lesen.mjs";

export const VERSION = 'werkzeug-lesen-12';
export const WERKZEUGE = Object.freeze(['terminplan', 'kostenberechnung', 'kostenvergleich', 'vergabe', 'kostenverfolgung', 'produkte', 'hersteller',
  'mustermappe', 'pages', 'controlling']);
export const GRENZEN = Object.freeze({ vorgaenge: 120, positionen: 120, produkte: 80, hersteller: 60, punkte: 60, vergaben: 30,
  zeilen: 60, zahlungen: 40, zeichen: 60000 });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const s = (t, n) => String(t ?? '').replace(/\s+/gu, ' ').trim().slice(0, n);
const tag = x => /^\d{4}-\d{2}-\d{2}/.test(String(x || '')) ? String(x).slice(0, 10) : '';
const woerter = q => fold(q).split(' ').filter(w => w.length > 1).slice(0, 8);
const trifft = (text, ws) => { const t = ' ' + fold(text) + ' '; return !ws.length || ws.every(w => t.includes(w)); };
const geld = cent => cent === null || cent === undefined ? null : (Number(cent) / 100).toFixed(2);
const zahlText = x => x === null || x === undefined || x === '' ? '' : String(x).slice(0, 20);
function kompakt(o) {
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) continue;
    r[k] = v;
  }
  return r;
}
function muss(res, was) {
  if (res?.error) throw new Error('lesen_' + was);
  return res?.data;
}

/** Das Modell des Projekts, wie es zuletzt abgelegt wurde (Schlüssel «haus_modell», aus der Seite «Modell»): Räume und Mengen in Worten. Gemessen, nicht gelesen. */
export function modellLesen(w) {
  if (!w?.id) return null;const m = (x, k = 1) => Number(x).toLocaleString('de-DE', { minimumFractionDigits: k, maximumFractionDigits: k }), liste = x => Array.isArray(x) ? x : [];
  return kompakt({ datei: s(w.name, 160), stand: tag(w.geschrieben) || tag(w.gemessen), bauteile: Number(w.zahlen?.bauteile) || 0,
    raeume: liste(w.raeume).slice(0, 80).map(r => s([r?.nr, r?.n].filter(Boolean).join(' '), 80) + (r?.g ? ' (' + s(r.g, 40) + ')' : '') + (r?.q > 0 ? ', ' + m(r.q) + ' m²' : '') + (r?.h > 0 ? ', ' + m(r.h, 2) + ' m hoch' : '')),
    mengen: liste(w.mengen).slice(0, 60).map(x => 'KG ' + s(x?.kg, 8) + ' ' + s([x?.art, x?.typ].filter(Boolean).join(' '), 80) + ': ' + (Number(x?.n) || 0) + ' Stück' + (x?.f > 0 ? ', ' + m(x.f) + ' m²' : '') + (x?.l > 0 ? ', ' + m(x.l) + ' m' : '') + (x?.v > 0 ? ', ' + m(x.v) + ' m³' : '')),
    hinweis: w.zahlen?.fehler > 0 ? 'Im Modell sind ' + Number(w.zahlen.fehler) + ' Fehler offen, die Mengen verfälschen können; sie stehen im Reiter «Modell».' : '' });
}

// ---------- Was das Projekt gerade braucht (22.12.2026): Angaben, offene Fragen, Leitidee ----------
// Steht beim Terminplan dabei, weil jede Planung davon ausgeht. Fehlt eine Tabelle oder das Recht, fehlt nur dieser Teil.
export async function projektStand(sb, projekt, { suche = '' } = {}) {
  const lies = async q => { try { const r = await q; return r?.error ? [] : [].concat(r?.data ?? []); } catch { return []; } };
  const [an, fr, li, pr, nb, mb, au, ei, be] = await Promise.all([
    lies(sb.from('office_projekt_angaben').select('schluessel,wert,stand,fundstelle').eq('project_id', projekt).limit(40)),
    lies(sb.from('office_projekt_fragen').select('titel,text,warum,gewicht,faellig').eq('project_id', projekt).eq('status', 'offen').order('gewicht', { ascending: false }).limit(8)),
    lies(sb.from('office_leitideen').select('satz,saetze').eq('project_id', projekt).limit(1)),
    lies(sb.from('office_leitidee_pruefungen').select('anlass,antworten,created_at').eq('project_id', projekt).order('created_at', { ascending: false }).limit(1)),
    lies(sb.from('office_leitidee_eintraege').select('art,titel,text,quelle').eq('project_id', projekt).eq('archiviert', false).order('created_at', { ascending: false }).limit(12)),
    lies(sb.from('office_machbarkeiten').select('titel,state,updated_at').eq('project_id', projekt).eq('archiviert', false).order('updated_at', { ascending: false }).limit(1)),
    lies(sb.from('office_ausgaben').select(AUSGABE).eq('project_id', projekt).order('created_at', { ascending: false }).limit(40)),
    lies(sb.from('office_eingaenge').select(EINGANG).eq('project_id', projekt).order('datum', { ascending: false }).limit(40)),
    lies(sb.from('office_besprechungen').select(GESPRAECH).eq('project_id', projekt).order('datum', { ascending: false }).limit(20))
  ]);
  // Das Haus in Worten, wie es «Baurecht» kennt, wenn die Funktion das Prüfen geladen hat (vorschriften-pruefen.js)
  const P = globalThis.TBA_VORSCHRIFTEN_PRUEFEN, je = Object.fromEntries(an.map(a => [a.schluessel, a.wert])), haus = P && (je.haus || je.haus_gelesen || je.haus_modell) ? kompakt(P.inKuerze(P.vomProjekt({ haus: je.haus, modell: je.haus_modell, gelesen: je.haus_gelesen, aufgabe: je.aufgabe, baurecht: je.baurecht, ort: je.ort?.adresse }))) : null, modell = modellLesen(je.haus_modell);
  return kompakt({
    angaben: { ...Object.fromEntries(an.filter(a => a.stand !== 'offen' && !['haus_gelesen', 'haus_modell', 'modell_gewollt'].includes(a.schluessel) && !(P && a.schluessel === 'haus')).map(a => [a.schluessel, kompakt({ ...a.wert, stand: a.stand === 'angenommen' ? 'angenommen' : '', fundstelle: s(a.fundstelle, 160) })])), haus, ...(modell ? { modell } : {}) },
    braucht_sie: fr.map(f => kompakt({ frage: s(f.titel, 240), dazu: s([f.text, f.warum].filter(Boolean).join(' '), 400), bis: tag(f.faellig) })),
    leitidee: li[0] ? kompakt({ satz: s(li[0].satz, 600), saetze: (li[0].saetze || []).map(x => s([x?.text, x?.wo && '(zu sehen: ' + x.wo + ')'].filter(Boolean).join(' '), 480)).filter(Boolean),
      zuletzt_geprueft: pr[0] ? kompakt({ am: tag(pr[0].created_at), anlass: s(pr[0].anlass, 160), antworten: (pr[0].antworten || []).map(a => s([a?.text, { ja: 'ist da', schwaecher: 'ist schwächer geworden', nein: 'ist nicht mehr da' }[a?.ist], a?.notiz].filter(Boolean).join(' · '), 500)) }) : null,
      notizbuch: nb.map(e => kompakt({ art: s(e.art, 12), titel: s(e.titel, 160), text: s(e.text, 400), quelle: s(e.quelle, 160) })) }) : null,
    machbarkeit: mb[0] ? machbarkeitKurz(mb[0], { suche }) : null,
    austausch: au.length || ei.length || be.length ? { ...(au.length ? ausgabenStand(au, { grenze: 3 }) : {}), ...(ei.length ? eingaengeStand(ei, { grenze: 4 }) : {}), ...(be.length ? gespraecheStand(be, { grenze: 3 }) : {}) } : null
  });
}
// Was hinausging (Austausch, 22.12.2026): die letzten Ausgaben mit Empfängern und Index je Plan, was in Vorbereitung ist, und wer noch
// einen älteren Stand hat, als inzwischen ausgegeben ist. Die Zeile der Planliste hält den Plan zusammen, auch wenn er umbenannt ist.
const AUSGABE = 'titel,datum,status,empfaenger,inhalt,ausgegeben_am';
// Erst heißt jemand nach seinem Fach («Tragwerk»), später steht das Büro fest: Gibt es für das Fach nur eines, sind es
// dieselben Leute (wie in ausgabe-kern.js).
const FACHNAME = { VER: 'Vermessung', BGR: 'Baugrund', TWP: 'Tragwerk', HLS: 'Haustechnik', ELT: 'Elektro', BPH: 'Bauphysik', BRS: 'Brandschutz', FRA: 'Freianlagen' };
function nameJetzt(leute) {
  const nurFach = e => !!e?.disziplin && (e.name === FACHNAME[e.disziplin] || e.name === e.disziplin), m = new Map();
  for (const e of leute) if (e?.disziplin && !nurFach(e)) m.set(e.disziplin, (m.get(e.disziplin) || new Set()).add(e.name));
  return e => s(nurFach(e) && m.get(e.disziplin)?.size === 1 ? [...m.get(e.disziplin)][0] : e?.name, 80);
}
export function ausgabenStand(rows, { suche = '', grenze = 10 } = {}) {
  const liste = x => Array.isArray(x) ? x : [], ws = woerter(suche), alle = liste(rows), namen = a => liste(a.empfaenger).map(e => s(e?.name, 80)).filter(Boolean);
  const aus = alle.filter(a => a?.status === 'ausgegeben').sort((a, b) => s(b.datum, 10).localeCompare(s(a.datum, 10)) || s(b.ausgegeben_am, 40).localeCompare(s(a.ausgegeben_am, 40)));
  const gueltig = new Map(), hat = new Map(), heisst = nameJetzt(aus.flatMap(a => liste(a.empfaenger)));
  for (const a of [...aus].reverse()) for (const p of liste(a.inhalt?.plaene)) {
    const k = s(p.zeile || p.nummer || p.titel, 160); gueltig.set(k, s(p.index, 12));
    for (const n of liste(a.empfaenger).map(heisst).filter(Boolean)) { if (!hat.has(n)) hat.set(n, new Map()); hat.get(n).set(k, { titel: s(p.titel, 120), index: s(p.index, 12) }); }
  }
  const plan = p => s([p.nummer, p.titel, p.index && 'Index ' + p.index, p.aenderung && '(' + p.aenderung + ')'].filter(Boolean).join(' '), 260);
  const passt = ws.length ? aus.filter(a => trifft([a.titel, ...namen(a), ...liste(a.inhalt?.plaene).flatMap(p => [p.nummer, p.titel]), ...liste(a.inhalt?.unterlagen).map(u => u.titel || u.name)].join(' '), ws)) : aus;
  return kompakt({
    ausgegeben: (passt.length ? passt : aus).slice(0, grenze).map((a, i) => kompakt({ am: tag(a.datum), titel: s(a.titel, 160), an: namen(a).join(', '), plaene_anzahl: liste(a.inhalt?.plaene).length || null,
      plaene: i < 2 ? liste(a.inhalt?.plaene).slice(0, 40).map(plan) : [], unterlagen: liste(a.inhalt?.unterlagen).slice(0, 8).map(u => s(u.titel || u.name, 120)) })),
    in_vorbereitung: alle.filter(a => a?.status && a.status !== 'ausgegeben').slice(0, 6).map(a => kompakt({ titel: s(a.titel, 160), stand: a.status === 'vorgelegt' ? 'liegt der Projektleitung vor' : 'Entwurf', plaene_anzahl: liste(a.inhalt?.plaene).length || null })),
    haben_aeltere_plaene: [...hat].map(([name, m]) => ({ name, plaene: [...m].filter(([k, p]) => gueltig.get(k) !== p.index).slice(0, 20).map(([k, p]) => p.titel + ': hat ' + (p.index || 'keinen Index') + ', ausgegeben ist ' + (gueltig.get(k) || 'ohne Index')) })).filter(x => x.plaene.length).slice(0, 12)
  });
}
// Was ankam (Austausch, 22.12.2026): je Eingang von wem, welche Pläne mit Index, was fehlt und auf welchem unserer Stände gezeichnet
// ist. Die E-Mail selbst nur mit einem Suchwort, das in ihr vorkommt.
const EINGANG = 'titel,datum,status,disziplin,stand,von,inhalt,eingetragen_am';
export function eingaengeStand(rows, { suche = '', grenze = 10 } = {}) {
  const liste = x => Array.isArray(x) ? x : [], ws = woerter(suche), alle = liste(rows), da = alle.filter(e => e?.status === 'eingegangen').sort((a, b) => s(b.datum, 10).localeCompare(s(a.datum, 10)) || s(b.eingetragen_am, 40).localeCompare(s(a.eingetragen_am, 40)));
  const plan = p => s([p.nummer, p.titel, p.index && 'Index ' + p.index, p.notiz && '(' + p.notiz + ')'].filter(Boolean).join(' '), 260), von = e => s([e.von?.buero, e.von?.name].filter(Boolean).join(', '), 160);
  const passt = ws.length ? da.filter(e => trifft([e.titel, von(e), e.inhalt?.mail?.betreff, e.inhalt?.mail?.text, ...liste(e.inhalt?.plaene).flatMap(p => [p.nummer, p.titel]), ...liste(e.inhalt?.unterlagen).map(u => u.titel || u.name)].join(' '), ws)) : da;
  const alt = p => p?.grund?.stand === 'ueberholt' ? s(p.titel, 120) + ': gezeichnet auf ' + s(p.grund.titel, 120) + ' ' + s(p.grund.auf?.index || tag(p.grund.auf?.datum), 12) + ', gültig war ' + s(p.grund.gueltig?.index || tag(p.grund.gueltig?.datum), 12) : '';
  return kompakt({
    eingegangen: (passt.length ? passt : da).slice(0, grenze).map((e, i) => kompakt({ am: tag(e.datum), titel: s(e.titel, 160), von: von(e), betreff: s(e.inhalt?.mail?.betreff, 200), plaene_anzahl: liste(e.inhalt?.plaene).length || null, plaene: i < 3 ? liste(e.inhalt?.plaene).slice(0, 40).map(plan) : [],
      unterlagen: liste(e.inhalt?.unterlagen).slice(0, 8).map(u => s(u.titel || u.name, 120)), fehlt: liste(e.inhalt?.fehlt).map(f => s(f, 160)).slice(0, 12), auf_ueberholtem_stand: liste(e.inhalt?.plaene).map(alt).filter(Boolean).slice(0, 20), nachricht: passt.length && passt.length < da.length ? s(e.inhalt?.mail?.text, 1800) : '' })),
    noch_nicht_eingetragen: alle.filter(e => e?.status && e.status !== 'eingegangen').slice(0, 6).map(e => kompakt({ titel: s(e.titel, 160), am: tag(e.datum), plaene_anzahl: liste(e.inhalt?.plaene).length || null }))
  });
}
// Was besprochen wurde (Austausch, 22.12.2026): je Gespräch, wer dabei war, was herauskam und wer etwas übernommen hat. Entschieden ist nur,
// was die Projektleitung festgehalten hat; ein vorbereitetes Gespräch zeigt nur seine Tagesordnung.
const GESPRAECH = 'titel,datum,status,mit,punkte,neu,optionen,festgehalten_am';
export function gespraecheStand(rows, { suche = '', grenze = 10 } = {}) {
  const liste = x => Array.isArray(x) ? x : [], ws = woerter(suche), alle = liste(rows), da = alle.filter(b => b?.status === 'festgehalten').sort((a, b) => s(b.datum, 10).localeCompare(s(a.datum, 10)) || s(b.festgehalten_am, 40).localeCompare(s(a.festgehalten_am, 40)));
  const mit = b => liste(b.mit).map(p => s(p?.name, 80)).filter(Boolean).join(', '), wb = x => [s(x?.wer, 80), x?.bis && 'bis ' + tag(x.bis)].filter(Boolean).join(', ');
  // Sagt das Ergebnis nur, was die Variante schon sagt, steht es nicht zweimal da.
  const worte = t => s(t, 600).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean), dazu = (t, o) => { const da = new Set(worte(o)); return worte(t).some(w => !da.has(w)) ? t : ''; };
  const punkt = p => { const g = p?.erg; if (!g?.status) return ''; const o = liste(p.optionen).find(q => q?.id === g.option); return s([p.titel + ':', { entschieden: 'ENTSCHIEDEN', vertagt: 'vertagt', offen: 'offen', geklaert: 'geklärt' }[g.status], o && 'Variante ' + o.id + ' ' + o.text, o ? dazu(g.text, o.text) : g.text, wb(g) && '(' + wb(g) + ')'].filter(Boolean).join(' '), 420); };
  const neues = n => s([{ aufgabe: 'Aufgabe:', klaerung: 'Zu klären:', entscheidung: 'Zu entscheiden:', frage: 'Frage:', festlegung: 'Festgelegt:' }[n?.art], n?.titel, n?.text, wb(n) && '(' + wb(n) + ')'].filter(Boolean).join(' '), 420);
  const passt = ws.length ? da.filter(b => trifft([b.titel, mit(b), b.optionen?.zusammenfassung, ...liste(b.punkte).map(punkt), ...liste(b.neu).map(neues)].join(' '), ws)) : da;
  return kompakt({
    besprochen: (passt.length ? passt : da).slice(0, grenze).map((b, i) => kompakt({ am: tag(b.datum), titel: s(b.titel, 160), mit: mit(b), ergebnis: s(b.optionen?.zusammenfassung, 600), punkte: i < 3 || passt.length < da.length ? liste(b.punkte).map(punkt).filter(Boolean).slice(0, 40) : [], neu: i < 3 || passt.length < da.length ? liste(b.neu).map(neues).filter(Boolean).slice(0, 30) : [] })),
    vorbereitet: alle.filter(b => b?.status && b.status !== 'festgehalten').slice(0, 6).map(b => kompakt({ am: tag(b.datum), titel: s(b.titel, 160), mit: mit(b), tagesordnung: liste(b.punkte).map(p => s(p?.titel, 160)).filter(Boolean).slice(0, 20) }))
  });
}
// Die jüngste Machbarkeit: der Ort, was festgesetzt ist (Gelesenes zählt, Entferntes nicht), was in der Umgebung auffällt, und die
// Varianten mit ihren Zahlen (wie im Werkzeug, gerundet). Bebauungsplan und örtliche Bauvorschriften haben zusammen schnell 150 Zeilen:
// Vorn steht, womit gerechnet wird, dann Grenzen und Verbote; mit einem Suchwort kommen die Zeilen, in denen es vorkommt.
const MASS = ['nutzung', 'grz', 'gfz', 'vollgeschosse', 'th', 'gh', 'wohnungen', 'bauweise', 'haustyp', 'dachform', 'neigung', 'anbau', 'stellplaetze'];
export function machbarkeitKurz(r, { suche = '', grenze = 30 } = {}) {
  const st = r?.state || {}, name = new Map((Array.isArray(st.flaechen) ? st.flaechen : []).map(f => [f.id, f.name || (f.art === 'zone' ? 'niedrigere Zone' : '')])), rund = n => Number.isFinite(n) ? Math.round(n / 5) * 5 : null, liste = x => Array.isArray(x) ? x : [];
  const rang = f => MASS.includes(f.art) ? MASS.indexOf(f.art) + (f.art === 'stellplaetze' && !/(je|pro)\s+wohn/iu.test(s(f.wert, 200)) ? .5 : 0) : 20 + Math.max(0, ['grenze', 'verboten', 'pflicht', 'erlaubt', 'hinweis', ''].indexOf(f.wirkung || '')), alle = liste(st.festsetzungen).filter(f => f && f.stand !== 'verworfen' && f.gilt !== '?').map((f, i) => [f, i]).sort((a, b) => rang(a[0]) - rang(b[0]) || a[1] - b[1]).map(x => x[0]);
  const zeile = f => s([f.art, f.gilt && f.gilt !== 'alle' ? name.get(f.gilt) : '', { verboten: 'Verbot:', pflicht: 'Pflicht:', erlaubt: 'erlaubt:' }[f.wirkung] || '', f.wert, f.kurz && !fold(f.wert).includes(fold(f.kurz)) ? '(' + f.kurz + ')' : '', f.quelle?.ziffer && 'Ziffer ' + f.quelle.ziffer].filter(Boolean).join(' '), 260);
  const ws = woerter(suche), gesucht = ws.length ? alle.filter(f => ws.some(w => fold([f.wert, f.kurz, f.quelle?.zitat].join(' ')).includes(w))) : [];
  const haus = h => kompakt({ name: s(h?.name, 60), masse: [h?.l, h?.b].every(Number.isFinite) ? h.l.toFixed(1) + ' × ' + h.b.toFixed(1) + ' m' : '', dach: s(h?.dach?.form, 12) + (h?.dach?.form === 'flach' ? '' : ' ' + s(h?.dach?.neigung, 6) + '°'), traufe: h?.traufe });
  return kompakt({ titel: s(r.titel, 160), geaendert_am: tag(r.updated_at), ort: s([st.ort?.text, liste(st.ort?.flst).map(x => x?.nr).filter(Boolean).slice(0, 6).join(', ')].filter(Boolean).join(', Flurstück '), 200),
    festgesetzt: (gesucht.length ? gesucht : alle).slice(0, grenze).map(zeile),
    weitere_festsetzungen: Math.max(0, alle.length - Math.min(grenze, (gesucht.length ? gesucht : alle).length)) || null,
    hinweis_festsetzungen: alle.length > grenze ? 'Nicht alle Festsetzungen stehen hier; mit suche (ein Wort, zum Beispiel Gaupen oder Einfriedung) kommen die passenden.' : '',
    zu_pruefen: liste(st.festsetzungen).filter(f => f && f.stand !== 'verworfen' && f.stand !== 'bestaetigt' && (f.gilt === '?' || f.andere)).length || null,
    umgebung: liste(st.umgebung?.punkte).filter(p => p?.stand === 'achtung').slice(0, 8).map(p => s([p.titel, p.satz].filter(Boolean).join(': '), 260)),
    vorschlaege: liste(st.ergebnis?.vorschlaege).slice(0, 5).map((v, i) => kompakt({ nr: i + 1, bgf_m2: rund(v?.k?.bgf), anteil_der_groessten: Number.isFinite(v?.anteil) ? Math.round(v.anteil * 100) + ' %' : '', verbauung_grad: Number.isFinite(v?.k?.verbauung) ? Math.round(v.k.verbauung) : null, haeuser: liste(v?.haeuser).map(haus) })),
    behalten: liste(st.varianten).slice(0, 8).map(v => kompakt({ name: s(v?.name, 80), haeuser: liste(v?.haeuser).map(haus) })), empfehlung: s(st.blatt?.text, 600) });
}

// ---------- Terminplan: alle Vorgänge, nicht nur die Meilensteine ----------
const ERLEDIGT = /^(abgeschlossen|erledigt|fertig)$/iu;
const AT = n => (n > 0 ? '+' : '') + n + ' AT';
export function terminplanVorgaenge(instanz, { suche = '', von = '', bis = '', nur_offen = false, grenze = GRENZEN.vorgaenge } = {}) {
  const st = instanz?.state || {}, p = st.project || {};
  const gruppen = new Map((Array.isArray(st.groups) ? st.groups : []).map(g => [g.id, g]));
  const alle = Array.isArray(st.tasks) ? st.tasks : [];
  const ws = woerter(suche);
  const imFenster = t => (!von || String(t.end || t.start || '') >= von) && (!bis || String(t.start || '') <= bis);
  const offen = t => !ERLEDIGT.test(String(t.status || '')) && Number(t.progress || 0) < 100;
  const treffer = alle.filter(t => imFenster(t) && (!nur_offen || offen(t))
    && trifft([t.id, t.name, t.owner, t.gewerk, gruppen.get(t.group)?.name, gruppen.get(t.group)?.wbs, t.note].join(' '), ws));
  const zeige = treffer.slice(0, grenze).map(t => {
    const g = gruppen.get(t.group);
    const deps = Array.isArray(t.dependencies) && t.dependencies.length ? t.dependencies : t.pred ? [{ pred: t.pred, rel: t.rel, lagDays: t.lagDays }] : [];
    return kompakt({ id: s(t.id, 20), psp: s(g?.wbs, 12), gruppe: s(g?.name, 120), name: s(t.name, 200),
      art: t.type === 'milestone' ? 'Meilenstein' : 'Vorgang', start: tag(t.start), ende: tag(t.end),
      dauer_at: t.type !== 'milestone' && Number.isFinite(Number(t.durationAT)) ? Number(t.durationAT) : null,
      status: s(t.status, 40), fortschritt: Number(t.progress) || null, verantwortlich: s(t.owner, 80), gewerk: s(t.gewerk, 20),
      bauherrschaft: t.bauherr === true ? true : null, optional: t.optional === true ? true : null, kritisch: t.critical === true ? true : null,
      notiz: s(t.note, 300),
      vorgaenger: deps.slice(0, 6).filter(d => d?.pred).map(d => s(d.pred, 20) + ' ' + (s(d.rel, 3) || 'EA') + (Number(d.lagDays) ? ' ' + AT(Number(d.lagDays)) : '')) });
  });
  // Ein Vergabeterminplan im Entwurf (20.12.2026) ist noch nicht freigegeben: seine Meilensteine sind keine Fristen.
  const entwurf = p.entwurf === true;
  return kompakt({ phase: s(instanz?.phase, 12), plan: s(p.name, 160), fassung: p.freigabe?.stand === 'festgelegt' ? 'festgelegt, Fassung ' + p.freigabe.fassung + ' vom ' + s(p.freigabe.am, 10) : '', art: p.planArt === 'vergabeterminplan' ? 'Vergabeterminplan' : '',
    entwurf: entwurf || null, beginn: tag(p.start), ende: tag(p.end),
    stand: kompakt({ datum: tag(p.standDate), name: s(p.standLabel, 80) }), geaendert_am: tag(instanz?.updated_at),
    vorgaenge_gesamt: alle.length, offen: alle.filter(offen).length, treffer: treffer.length, vorgaenge: zeige,
    hinweis: [entwurf ? 'Entwurf: noch nicht freigegeben; die Termine sind noch keine Fristen.' : '',
      treffer.length > zeige.length ? 'Mehr Vorgänge passen: mit suche, von/bis oder nur_offen enger suchen.' : ''].filter(Boolean).join(' ') });
}

/** Karten des Planners, deren Frist eine andere ist als die ihres Vorgangs (planner-terminplan-sync.js, wie der Hinweis an der Karte), in Worten; null, wenn alle stimmen. */
export async function kartenAmPlan(sb, projekt, plaene, S) {
  if (!S || !plaene?.length) return null;
  let l; try { const r = await sb.from('isabella_tasks').select('id,title,start_date,due_date,office_planner:metadata->office_planner').eq('project_id', projekt).is('archived_at', null).is('completed_at', null)
    .order('due_date', { ascending: true }).limit(1000); if (r?.error) return null; l = r?.data || []; } catch { return null; }
  const heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }), karten = l.map(k => ({ ...k, completed_at: null, metadata: { office_planner: k.office_planner || k.metadata?.office_planner } }));
  const x = plaene.flatMap(p => S.plan(karten, p, { heute }).changes.filter(c => c.frist)); if (!x.length) return null;
  const zeile = c => s(c.title, 160) + ': Karte ' + (tag(c.before.due_date) || 'ohne Frist') + ', Terminplan ' + tag(c.after.due_date) + (c.vorgaenge[0] ? ' («' + s(c.vorgaenge[0], 120) + '»)' : '') + (c.vorbei ? '; dieser Tag ist im Terminplan schon vorbei' : '');
  const offen = x.filter(c => !c.eigen), eigen = x.filter(c => c.eigen);
  return kompakt({ anzahl: offen.length, karten: offen.slice(0, 30).map(zeile), bewusst_anders: eigen.slice(0, 10).map(zeile),
    hinweis: 'Karten mit der Frist des Terminplans folgen ihm von selbst; diese hier tragen eine eigene. Im Planner steht es an jeder Karte («Plan: …») und über dem Board: Ein Klick übernimmt den Termin des Terminplans, «So lassen» behält die Frist der Karte. Ist der Tag im Terminplan schon vorbei, ist meist der Terminplan nachzuziehen.' });
}

// ---------- Kostenberechnung: Summen je Kostengruppe, was fehlt, Positionen nur für eine Kostengruppe ----------
// Wie die Kostenermittlung heißt (kosten-stand.js, STUFEN); ohne Eintrag die Kostenberechnung der LPH 3.
export const KOSTENERMITTLUNG = Object.freeze({ rahmen: 'Kostenrahmen', schaetzung: 'Kostenschätzung', berechnung: 'Kostenberechnung', fortschreibung: 'Kostenfortschreibung', anschlag: 'Kostenanschlag', feststellung: 'Kostenfeststellung' });
export function kostenUeberblick(instanz, { R, kostenKontext, kg = '', projekt = '', staende = [] } = {}) {
  const st = instanz?.state || {};
  const bereich = String(kg || '').replace(/\D/gu, '').slice(0, 3);
  const stamm = bereich.replace(/0+$/u, '');
  const k = kostenKontext(st, R, { projekt, auswahl: bereich ? { kg: bereich } : {} });
  const ebene = x => String(x).replace(/0+$/u, '').length;
  const katalog = (k.katalog || []).filter(x => bereich ? String(x.kg).startsWith(stamm) : ebene(x.kg) <= 2);
  const alle = bereich ? (k.positionen || []).filter(p => String(p.kg || '').startsWith(stamm)) : [];
  const positionen = alle.slice(0, GRENZEN.positionen);
  // Was abgegeben wurde, mit der Summe von damals, soweit sie gelesen ist; sonst, was festgehalten ist.
  const heute = Number(R.berechne(st).gesamt.bekanntCent) / 100, meine = staende.filter(v => v.instance_id === instanz?.id), netto = v => { try { return v.state ? Number(R.berechne(v.state).gesamt.bekanntCent) / 100 : null; } catch { return null; } };
  const abgegeben = meine.filter(v => v.abgegeben_am).slice(0, 6).map(v => { const n = netto(v);return kompakt({ stand: s(v.label, 160), am: tag(v.abgegeben_am), an: s(v.abgegeben_an, 120), summe_netto: n, seitdem_netto: n === null ? null : Math.round((heute - n) * 100) / 100 }); });
  return kompakt({ art: KOSTENERMITTLUNG[st.stufe] || KOSTENERMITTLUNG.berechnung, geaendert_am: tag(instanz?.updated_at), norm: k.norm, kostenstand: k.kostenstand,
    abgegeben, festgehalten: meine.filter(v => !v.abgegeben_am).slice(0, 8).map(v => s(v.label, 120) + ' (' + tag(v.created_at) + ')'),
    summe: k.summe, grundlagen: k.grundlagen, vergleich_kostenschaetzung: k.vergleich, was_fehlt: (k.was_fehlt || []).slice(0, 25),
    kostengruppen: katalog, positionen,
    hinweis: !bereich ? 'Positionen gibt es mit kg (z. B. 300 oder 334) für diesen Bereich.'
      : alle.length > positionen.length || k.weitere_positionen ? 'Nicht alle Positionen gezeigt: mit einer genaueren Kostengruppe (z. B. 334) lesen.' : '' });
}

// ---------- Modell und Kostenberechnung zusammen (29.12.2026): je Bauteiltyp, was er kostet, woher der Preis kommt und was daran entschieden ist ----------
/** Die Mengen aus dem Steckbrief des Modells («haus_modell») in den Spalten der Auswertung, eine Zeile je Kostengruppe, Art und Bauteiltyp */
export function mengenAusSteckbrief(w) {
  const l = (Array.isArray(w?.mengen) ? w.mengen : []).filter(x => x?.kg);
  return { zeilen: [[], ...l.map((x, i) => [s(x.kg, 3), s(x.typ, 40), '', s(x.art, 40), '', '', 'z' + i, Number(x.n) || 1, Number(x.f) || 0, Number(x.l) || 0, Number(x.v) || 0])], teile: l.map((_, i) => i), geraten: [] };
}
/** Wer ein Bauteil baut, wie weit das vergeben ist und wann es an der Reihe ist (modell-ablauf.js), aus den Plänen und Vergaben des Projekts. Firmen werden nicht genannt. */
async function bauAmModell(lies, sb, projekt, { G, M } = {}) {
  const leer = { satz: () => '', gewerk: () => '', plan: false }; if (!G || !M) return leer;
  const [plaene, lvs, vergleiche, zeilen, auftraege] = await Promise.all([
    lies(sb.from('office_terminplan_instances').select('phase,state').eq('project_id', projekt).eq('is_archived', false).in('phase', ['LPH6', 'LPH8']).order('updated_at', { ascending: false }).limit(12)),
    lies(sb.from('office_vergaben').select('id,ve,titel,gewerke:state->lv->gewerke,termine:state->vergabe->termine,angebot:state->angebote->0->id').eq('project_id', projekt).eq('is_archived', false).limit(200)),
    lies(sb.from('office_kostenvergleiche').select('titel,bieter:state->bieter').eq('project_id', projekt).eq('is_archived', false).limit(200)),
    lies(sb.from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge').limit(200)),
    lies(sb.from('office_auftraege').select('vergabe_id,titel,gewerke,auftrag_cent,auftrag_am').eq('project_id', projekt).eq('is_archived', false).limit(200))]);
  const heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }), katalog = G.index(zeilen), plan = plaene.find(p => p.phase === 'LPH8')?.state || null, stand = M.vergaben({ plaene, lvs, vergleiche, auftraege, heute, katalog });
  if (!plan && !stand.size) return leer;
  const code = g => { const e = g.teile[0], l = M.gewerke(e, g, { katalog }); return (l.find(x => x.kg === g.kg) || l[0])?.code || ''; }, gewerk = g => { const c = code(g); return c ? s(katalog.name(c) || c, 80) : ''; };
  return { plan: !!plan, gewerk, satz: g => {
    const c = code(g), z = plan ? M.zeitraum({ gruppe: g, plan, katalog }) : null, wie = M.satz(stand.get(c), stand.size > 0);
    return (c ? '; Gewerk ' + gewerk(g) + (wie ? ', ' + wie : '') : '') + (z ? '; Einbau nach dem Bauzeitenplan ' + M.tag(z.von) + ' bis ' + M.tag(z.bis) : '');
  } };
}
/** Dieselbe Verbindung wie im Reiter «Bauteile» (modell-verbund.js), in Worten. null, wenn kein Modell im Projekt liegt. */
export async function modellBauteile(sb, projekt, kobe, { V, R, G, M } = {}, { kg = '', suche = '' } = {}) {
  if (!V || !R || !kobe) return null;
  const lies = async q => { try { const r = await q; return r?.error ? [] : [].concat(r?.data ?? []); } catch { return []; } };
  const w = (await lies(sb.from('office_projekt_angaben').select('schluessel,wert').eq('project_id', projekt).eq('schluessel', 'haus_modell').limit(1)))[0]?.wert;
  if (!w?.id || !w.mengen?.length) return null;
  const [aufbauten, listen, verwendungen] = await Promise.all([
    lies(sb.from('office_aufbauten').select('id,kuerzel,name,schichten,stand,archiviert').eq('project_id', projekt).limit(500)),
    lies(sb.from('office_projektdokumente').select('id').eq('project_id', projekt).eq('art', 'entscheidungsliste').limit(1)),
    lies(sb.from('office_produkt_verwendungen').select('produkt_id,code,status,raeume').eq('projekt_id', projekt).limit(1000))]);
  const entscheidungen = listen[0] ? await lies(sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id', listen[0].id).order('nr', { ascending: true }).limit(1000)) : [];
  const ids = [...new Set([...verwendungen.map(v => v.produkt_id), ...aufbauten.flatMap(a => (a.schichten || []).map(x => x?.produkt)), ...entscheidungen.flatMap(z => (z.daten?.optionen || []).map(x => x?.produkt_id))].filter(x => UUID.test(String(x || ''))))];
  const produkte = ids.length ? await lies(sb.from('office_produkte').select('id,name,hersteller').in('id', ids).limit(1000)) : [];
  const bau = await bauAmModell(lies, sb, projekt, { G, M });
  let v; try { v = V.verbinde({ mengen: mengenAusSteckbrief(w), kobe, aufbauten, entscheidungen, verwendungen, produkte }); } catch { return null; }
  if (!v.kobe) return null;
  const m = x => Number(x).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), e = c => R.euro(c), ws = woerter(suche), stamm = String(kg || '').replace(/0+$/u, '');
  const name = g => 'KG ' + g.kg + ' ' + [g.typ || g.arten.join(', '), g.aufbau?.name].filter(Boolean).join(' '), menge = g => [g.n + (g.n === 1 ? ' Bauteil' : ' Bauteile'), g.f > 0 ? m(g.f) + ' m²' : g.l > 0 ? m(g.l) + ' m' : g.v > 0 ? m(g.v) + ' m³' : ''].filter(Boolean).join(', ');
  const entscheidung = ({ e: x }) => 'E-' + String(x.nr ?? '').padStart(2, '0') + ' ' + s(x.thema, 120) + ': ' + V.WEG[x.weg] + (x.wahl ? ' (Variante ' + x.wahl + ')' : '') + (x.bis && x.weg !== 'entschieden' ? ', bis ' + x.bis : '') + (x.wahl ? '' : x.optionen.slice(0, 6).map(o => { const q = V.variante(x, o.id); return ', ' + s(o.id, 3) + ' ' + s(o.text, 80) + ' ' + (q.mehr === undefined ? '(' + q.grund + ')' : q.mehr === 0n ? '(wie gerechnet)' : R.euro(q.mehr, { vorzeichen: true })); }).join(''));
  const zeile = g => name(g) + ': ' + menge(g) + '; ' + (g.cent === null ? (g.positionen.length ? 'ohne Preis' : 'steht nicht in der Kostenberechnung') : e(g.cent) + ' netto, ' + (g.offen ? 'ein Preis fehlt' : 'überwiegend ' + V.PREIS[g.preis])) + g.entscheidungen.map(x => '; ' + entscheidung(x)).join('') + (g.produkte.length ? '; Produkt: ' + g.produkte.slice(0, 4).map(x => s([x.produkt.hersteller, x.produkt.name].filter(Boolean).join(' '), 100) + (x.status ? ' (' + x.status + ')' : '')).join(', ') : '') + bau.satz(g);
  const alle = v.gruppen.filter(g => (!stamm || g.kg.startsWith(stamm)) && trifft([name(g), ...g.positionen.map(q => q.pos.titel), ...g.entscheidungen.map(x => x.e.thema), ...g.produkte.map(x => x.produkt.name), bau.gewerk(g)].join(' '), ws)), da = alle.length || !ws.length ? alle : v.gruppen;
  return kompakt({ modell: s(w.name, 160), stand: tag(w.geschrieben) || tag(w.gemessen), summe_netto: geld(v.summe.cent), davon_angebot: geld(v.summe.je.angebot), davon_kennwert: geld(v.summe.je.kennwert), davon_annahme: geld(v.summe.je.annahme),
    ohne_preis: v.gruppen.filter(g => g.preis === 'ohne').slice(0, 30).map(g => name(g) + ', ' + menge(g)), andere_menge_als_im_modell: v.andereMenge.slice(0, 20).map(x => 'KG ' + x.p.kg + ' ' + s(x.titel, 80) + (x.p.bauteiltyp ? ' (' + s(x.p.bauteiltyp, 20) + ')' : '') + ': Kostenberechnung ' + m(x.andereMenge.kobe) + ' ' + x.andereMenge.einheit + ', Modell ' + m(x.andereMenge.modell) + ' ' + x.andereMenge.einheit),
    bauteile: da.slice(0, GRENZEN.positionen).map(zeile), hinweis: 'Je Bauteiltyp des Modells, verbunden über Bauteiltyp und Kostengruppe. Im Reiter «Modell» unter «Bauteile» leuchtet jeder Typ am Haus, und die Varianten einer Entscheidung lassen sich dort ansehen.' + (bau.plan ? ' Unter «Bauablauf» wächst das Haus nach dem Bauzeitenplan.' : '') });
}

// ---------- Vergabe: je Vergabeeinheit LV, Kostenkontrolle, Angebote, Termine, Vorschlag ----------
const angebotsWert = a => { const x = a?.gaeb?.summen || {}; for (const k of ['nachNachlass', 'netto', 'total']) if (x[k] !== null && x[k] !== undefined && x[k] !== '') return Number(x[k]);
  const v = a?.gaeb?.summe; return v === null || v === undefined || v === '' ? null : Number(v); };
// Rang, geprüfte Summe und Vollständigkeit wie im Preisspiegel (seit 23.12.2026; vorher nach den Summen der Dateien, auch bei Angeboten, denen
// Preise fehlen). Ist ein Angebot dort nicht lesbar, steht nur da, was in der Datei steht.
function angebotePruefen(st, lv, P) {
  const alle = Array.isArray(st.angebote) ? st.angebote : [];
  if (!P || !alle.length || !Array.isArray(lv.bereiche) || !lv.bereiche.length || alle.some(a => !Array.isArray(a?.gaeb?.lv?.bereiche))) return null;
  try { const ps = P.preisspiegel(lv, alle.map(a => a.gaeb)); return { ps, w: P.wertung(ps) }; } catch { return null; }
}
export function vergabeUeberblick(v, L, P = null) {
  const st = v?.state || {}, lv = st.lv || {}, vg = st.vergabe || {};
  const r = L.rechne(lv);
  const kontrolle = L.kostenkontrolle(lv, lv.kostenvorgaben && typeof lv.kostenvorgaben === 'object' ? lv.kostenvorgaben : {})
    .filter(x => x.vorgabeCent !== null || x.lvCent > 0n).slice(0, 25)
    .map(x => kompakt({ kg: x.kg, lv_netto: geld(x.lvCent), vorgabe_netto: geld(x.vorgabeCent), abweichung_netto: geld(x.abweichungCent), abweichung_prozent: x.prozent }));
  const zaehle = bs => (Array.isArray(bs) ? bs : []).reduce((n, b) => n + (Array.isArray(b?.positionen) ? b.positionen.length : 0) + zaehle(b?.bereiche), 0);
  const werte = (Array.isArray(st.angebote) ? st.angebote : []).map(a => ({ a, w: angebotsWert(a) }));
  const geprueft = angebotePruefen(st, lv, P);
  const reihe = geprueft ? [] : werte.filter(x => Number.isFinite(x.w)).sort((x, y) => x.w - y.w);
  const angebote = werte.map(({ a, w }, j) => {
    const g = a?.gaeb || {}, su = g.summen || {}, b = geprueft?.ps.bieter[j], gewertet = geprueft?.w.je.get(j);
    if (b) return kompakt({ bieter: b.name, ort: s(g.bieter?.ort, 80), datum: tag(g.datum), summe_laut_angebot: zahlText(g.summe), geprueft_netto: geld(b.geprueftCent),
      nachlass_prozent: gewertet?.prozent || null, wertungssumme_netto: gewertet?.nachlassCent > 0n ? geld(gewertet.wertungCent) : null,
      rang: geprueft.w.rang.get(j) || null, unvollstaendig: b.vollstaendig ? null : [b.fehlen ? b.fehlen + ' fehlen' : '', b.ohnePreis ? b.ohnePreis + ' ohne Preis' : ''].filter(Boolean).join(', '),
      hinweise: P.bieterHinweise(b).slice(0, 5).map(t => s(t, 200)) });
    return kompakt({ bieter: s(g.bieter?.name, 120), ort: s(g.bieter?.ort, 80), datum: tag(g.datum), summe: zahlText(g.summe),
      netto: zahlText(su.netto), nachlass_prozent: zahlText(su.nachlassProzent), nach_nachlass: zahlText(su.nachNachlass), brutto: zahlText(su.brutto),
      rang: Number.isFinite(w) ? reihe.findIndex(x => x.a === a) + 1 : null,
      hinweise: (Array.isArray(a?.warnungen) ? a.warnungen : []).slice(0, 3).map(t => s(t, 160)) });
  });
  return kompakt({ ve: s(v?.ve || lv.ve, 20), titel: s(v?.titel || lv.titel, 160), geaendert_am: tag(v?.updated_at),
    aufgestellt_von: lv.herkunft?.art === 'fachplanung' ? 'Fachplanung ' + s(lv.herkunft.disziplin, 60) + (lv.herkunft.buero ? ' (' + s(lv.herkunft.buero, 120) + ')' : '') : 'Büro',
    lv: kompakt({ stand: tag(lv.stand), positionen: zaehle(lv.bereiche), ohne_preis: r.ohnePreis || null,
      summe_netto: r.nettoCent > 0n ? geld(r.nettoCent) : null, bedarfspositionen_netto: r.bedarfCent > 0n ? geld(r.bedarfCent) : null,
      kostenkontrolle: kontrolle }),
    grund_und_wahlpositionen: geprueft?.ps.wahl.length ? wahlText(geprueft.ps) : wahlOhneAngebot(lv, L),
    angebote, rangfolge: geprueft ? 'wie im Preisspiegel: geprüfte Summe netto (Mengen des LV × Einheitspreise), abzüglich Nachlass in Prozent; nur vollständige Angebote' : reihe.length ? 'nach Angebotssumme (nach Nachlass, sonst netto), aus den Angebotsdateien' : '',
    termine: kompakt(Object.fromEntries(Object.entries(vg.termine || {}).filter(([k, w]) => k !== 'uhrzeit' && tag(w)).map(([k, w]) => [k, tag(w)]))),
    verfahren: s(vg.angaben?.verfahren, 200),
    vorschlag: kompakt({ bieter: s(vg.vorschlagName, 160), begruendung: s(vg.begruendung, 800) }),
    kostenvergleich_verbunden: UUID.test(String(vg.kostenvergleich || '')) ? true : null,
    entscheidungsliste: Number(vg.entscheidung?.nr) > 0 ? 'E-' + String(vg.entscheidung.nr).padStart(2, '0') : '' });
}

// Je Gruppe, welche Ausführung gerade zählt, was jede andere mehr oder weniger kostet und wer mit ihr vorn läge.
const wahlName = x => s(x.oz + ' ' + x.kurztext, 160);
function wahlText(ps) {
  const mehr = c => c === null ? 'nicht angeboten' : (c > 0n ? '+' : '') + geld(c);
  return ps.wahl.slice(0, 20).map(g => kompakt({ gewaehlt: wahlName(g.varianten.find(x => x.n === g.gewaehlt)),
    andere: g.varianten.filter(x => x.n !== g.gewaehlt).map(x => kompakt({ position: wahlName(x), art: x.n === 0 ? 'Grundposition' : 'Wahlposition', mehr_oder_weniger_netto: Object.fromEntries(ps.bieter.map((b, j) => [b.name, mehr(x.je[j])])),
      damit_am_guenstigsten: x.vorn.map(j => ps.bieter[j].name).join(', ') })) }));
}
function wahlOhneAngebot(lv, L) {
  if (typeof L.wahlgruppen !== 'function') return null;
  const l = [...L.wahlgruppen(lv).values()].filter(g => g.varianten.length > 1).slice(0, 20).map(g => { const n = x => wahlName({ oz: x.oz, kurztext: x.position.kurztext || '' });
    return { gewaehlt: n(g.varianten.find(x => x.n === g.gewaehlt)), andere: g.varianten.filter(x => x.n !== g.gewaehlt).map(n) }; });
  return l.length ? l : null;
}

// ---------- Mustermappe am Modell: welcher Belag in welchem Raum liegt ----------
/** Dieselbe Zuordnung wie im Reiter «Räume» (modell-belaege.js), in Worten und je Strategie. null, wenn kein Modell im Projekt liegt oder die Liste keine Beläge führt. */
export async function modellBelaege(sb, projekt, listenZeilen, { B } = {}) {
  if (!B || !listenZeilen?.length) return null;
  const lies = async q => { try { const r = await q; return r?.error ? [] : [].concat(r?.data ?? []); } catch { return []; } };
  const w = (await lies(sb.from('office_projekt_angaben').select('schluessel,wert').eq('project_id', projekt).eq('schluessel', 'haus_modell').limit(1)))[0]?.wert;
  if (!w?.id || !w.raeume?.length) return null;
  const ids = [...new Set(listenZeilen.flatMap(z => (Array.isArray(z.daten?.optionen) ? z.daten.optionen : []).map(o => o?.produkt_id)).filter(x => UUID.test(String(x || ''))))];
  const produkte = ids.length ? await lies(sb.from('office_produkte').select('id,name,hersteller,kategorie').in('id', ids).limit(1000)) : [];
  const muster = B.belaege(listenZeilen, produkte); if (!muster.length) return null;
  const raeume = w.raeume.map((r, i) => ({ key: 'r' + i, nr: s(r?.nr, 12), name: s(r?.n, 40), geschoss: s(r?.g, 24), flaeche: Number(r?.q) || 0, aussen: !!r?.a, kategorie: s(w.raumarten?.[r?.c], 60), zonen: [] }));
  const m = (x, k = 1) => Number(x).toLocaleString('de-DE', { minimumFractionDigits: k, maximumFractionDigits: k }) + ' m²', name = r => s([r.nr, r.name].filter(Boolean).join(' '), 60), liste = l => l.slice(0, 40).map(r => name(r) + ' ' + m(r.flaeche)).join(', ') + (l.length > 40 ? ' und ' + (l.length - 40) + ' weitere' : '');
  const euro = k => k.map(x => (Math.round(x / 100) * 100).toLocaleString('de-DE')).filter((x, i, l) => l.indexOf(x) === i).join(' bis ') + ' € netto';
  return kompakt({ modell: s(w.name, 160), stand: tag(w.geschrieben) || tag(w.gemessen), strategien: B.strategien(muster).map(st => {
    const b = B.bilanz(raeume, muster, st), k = b.zeilen.filter(z => z.kosten).reduce((a, z) => [a[0] + z.kosten[0], a[1] + z.kosten[1]], [0, 0]);
    return kompakt({ strategie: st, flaeche: m(b.zeilen.reduce((a, z) => a + z.flaeche, 0)), kosten: k[1] ? euro(k) : '',
      belaege: b.zeilen.filter(z => z.flaeche || z.dazu || z.liste).map(z => 'E-' + String(z.m.nr).padStart(2, '0') + ' ' + z.m.code + ' ' + s(z.m.name, 80) + ': ' + m(z.flaeche) + (z.dazu ? ', dazu ' + m(z.dazu) : '') + (z.anders ? ' (in der Liste ' + m(z.liste, z.liste % 1 ? 1 : 0) + ')' : '') + (z.kosten && z.flaeche ? ', ' + euro(z.kosten) : '') + (z.raeume.length ? '; ' + liste(z.raeume) : '')),
      ohne_belag: b.ohne.length ? liste(b.ohne) : '', zwei_muster_nennen: b.doppelt.length ? liste(b.doppelt) : '' });
  }), hinweis: (w.zahlen?.raeume > w.raeume.length ? 'Gerechnet mit den ' + w.raeume.length + ' größten von ' + w.zahlen.raeume + ' Räumen. ' : '') + 'Im Reiter «Modell» unter «Räume» liegt jeder Belag im Grundriss, und ein Raum lässt sich dort einem anderen Muster geben.' });
}

// ---------- Mustermappe: Mappen, Positionen, Varianten und was entschieden ist ----------
// Die Mappe ist eine Zeile der Entscheidungsvorlagen; ihre Positionen sind Zeilen der Entscheidungsliste (E-01 …).
// Je Variante dazu, wie sie die Anforderungen der Position nach ihren Kennwerten erfüllt (feste Regeln, AF).
export function mustermappenUeberblick(zeilen = [], listenZeilen = [], { AF = null } = {}) {
  const byId = new Map([...zeilen, ...listenZeilen].map(z => [z.id, z]));
  const kennwerte = o => Array.isArray(o?.muster_merkmale) ? o.muster_merkmale : (Array.isArray(o?.muster_produkt?.merkmale) ? o.muster_produkt.merkmale : []);
  const variante = (o, m) => kompakt({ id: s(o.id, 4), name: s(o.muster_name || o.muster_produkt?.name || o.text, 160), hersteller: s(o.muster_produkt?.hersteller, 80),
    serie: s(o.muster_produkt?.serie, 80), kennwert: s(o.kennwert, 60),
    kennwerte: kennwerte(o).slice(0, 12).map(x => [s(x.feld, 40), s(x.wert, 80)].filter(Boolean).join(': ')),
    anforderungen: m && AF ? s(AF.kurzText(m, s(o.id)), 300) : '' });
  const punkt = z => {
    const d = z?.daten || {}, m = d.muster || {};
    const optionen = (Array.isArray(d.optionen) ? d.optionen : []).filter(o => o && typeof o === 'object' && (s(o.text, 9) || s(o.produkt_id, 9))).slice(0, 8);
    const pruefung = AF && s(m.anforderungen, 600).trim() ? AF.matrix(s(m.anforderungen, 600), optionen.map(o => ({ id: s(o.id, 4), merkmale: kennwerte(o) }))) : null;
    const ue = d.kobe_uebernahme && typeof d.kobe_uebernahme === 'object' ? d.kobe_uebernahme : null;
    return kompakt({ nr: 'E-' + String(Number(z?.nr) || 0).padStart(2, '0'), code: s(m.code, 20), bezeichnung: s(m.bezeichnung || d.thema, 160),
      zonen: s(m.zonen, 160), anforderungen: s(m.anforderungen, 300), kosten: s(m.kosten, 80), status: s(d.status, 40), frage: s(d.frage, 300), empfehlung: s(d.empfehlung, 300),
      entscheidung: s(d.entscheidung, 300), entschieden_am: tag(d.entschieden_am), entscheider: s(d.entscheider, 80),
      in_kostenberechnung: ue ? kompakt({ am: tag(ue.am), variante: s(ue.variante, 4), kennwert: s(ue.kennwert, 60) }) : null,
      varianten: optionen.map(o => variante(o, pruefung)) });
  };
  const mappen = zeilen.filter(z => z?.daten?.form === 'mustermappe').map(z => {
    const d = z.daten || {};
    const punkte = (Array.isArray(d.punkte) ? d.punkte : []).map(id => byId.get(id)).filter(Boolean).slice(0, GRENZEN.punkte).map(punkt);
    return kompakt({ titel: s(d.titel, 160), themenpaket: s(d.themenpaket, 80), status: s(d.status, 40), termin: tag(d.besprechung_am),
      vorgelegt_am: tag(d.vorgelegt_am), punkte, offen: punkte.filter(p => !p.entscheidung).length || null });
  });
  return { mappen };
}

// ---------- Lesen ----------
const label = p => [p?.number, p?.name].filter(Boolean).join(' · ');
async function projekt(sb, ref) {
  if (!s(ref, 120)) return { fehler: 'project_required' };
  const alle = muss(await sb.from('office_projects').select('id,number,name').eq('status', 'aktiv').limit(300), 'projekte') || [];
  const m = pickByName(ref, alle, x => [x.name, x.number, [x.number, x.name].filter(Boolean).join(' ')]);
  if (m.status === 'ok') return { p: m.item };
  return { fehler: m.status === 'ambiguous' ? 'project_ambiguous' : 'project_not_found',
    kandidaten: [...new Set([...(m.items || []), ...alle])].slice(0, 12).map(label) };
}

/** Das Projekt zu einem Namen oder einer Nummer, wie bei den Werkzeugen: {id, name} oder {fehler, kandidaten}. @param {any} sb @param {any} ref @returns {Promise<any>} */
export async function projektFuer(sb, ref) { const r = await projekt(sb, ref); return r.fehler ? r : { id: r.p.id, name: label(r.p) }; }

/**
 * @param {any} sb Client mit der Sitzung der Person (RLS).
 * @param {any} a {werkzeug, project, phase?, suche?, von?, bis?, nur_offen?, kg?, ve?}
 * @param {{R?:any, K?:any, L?:any, P?:any, AF?:any, V?:any, B?:any, G?:any, M?:any, S?:any, D?:any, E?:any, KV?:any, ich?:string, kostenKontext?:Function, vergleichKontext?:Function}} deps Rechenkerne der Werkzeuge.
 */
export async function werkzeugLesen(sb, a = {}, deps = {}) {
  const werkzeug = String(a?.werkzeug || '').toLowerCase().trim();
  if (!WERKZEUGE.includes(werkzeug)) return { status: 'werkzeug_unbekannt', werkzeuge: WERKZEUGE };
  const pr = await projekt(sb, a?.project);
  if (pr.fehler) return { status: pr.fehler, kandidaten: pr.kandidaten, guidance: 'Ask which project is meant; do not guess.' };
  const P = pr.p, kopf = { status: 'ok', werkzeug, projekt: label(P) };
  const ws = woerter(a?.suche);

  if (werkzeug === 'terminplan') {
    const rows = muss(await sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id', P.id).eq('is_archived', false)
      .order('phase', { ascending: true }).limit(12), 'terminplan') || [];
    const phase = fold(a?.phase).replace(/\s/gu, '').replace(/^(lph|lp|phase)/u, '');
    const plaene = rows.filter(r => !phase || fold(r.phase).replace(/\s/gu, '').replace(/^(lph|lp|phase)/u, '') === phase);
    // Am Anfang eines Projekts gibt es oft noch keinen Terminplan, wohl aber Angaben und eine Machbarkeit.
    if (!plaene.length) return { ...kopf, status: rows.length ? 'phase_nicht_gefunden' : 'kein_terminplan', phasen: rows.map(r => r.phase), ...(await projektStand(sb, P.id, { suche: a?.suche })) };
    const karten = await kartenAmPlan(sb, P.id, plaene, deps.S);
    return { ...kopf, ...(await projektStand(sb, P.id, { suche: a?.suche })), ...(karten ? { karten_mit_anderer_frist: karten } : {}), plaene: plaene.map(r => terminplanVorgaenge(r, { suche: a?.suche, von: tag(a?.von), bis: tag(a?.bis), nur_offen: a?.nur_offen === true,
      grenze: Math.max(20, Math.floor(GRENZEN.vorgaenge / plaene.length)) })) };
  }

  if (werkzeug === 'kostenberechnung') {
    if (!deps.R || typeof deps.kostenKontext !== 'function') return { ...kopf, status: 'nicht_verfuegbar' };
    const rows = muss(await sb.from('office_kosten_instances').select('id,phase,state,updated_at').eq('project_id', P.id).eq('is_archived', false)
      .order('updated_at', { ascending: false }).limit(4), 'kosten') || [];
    if (!rows.length) return { ...kopf, status: 'keine_kostenberechnung', guidance: 'The project has no Kostenberechnung yet (or the member cannot read it). Never guess costs.' };
    const kg = String(a?.kg || '').replace(/\D/gu, '').slice(0, 3);
    // Stände: alle mit Namen; den Inhalt nur vom zuletzt abgegebenen, für die Summe von damals.
    const staende = muss(await sb.from('office_kosten_versions').select('id,instance_id,label,created_at,abgegeben_am,abgegeben_an').in('instance_id', rows.map(r => r.id)).order('created_at', { ascending: false }).limit(60), 'staende') || [];
    const letzte = [...staende].filter(v => v.abgegeben_am).sort((x, y) => String(y.abgegeben_am).localeCompare(String(x.abgegeben_am)))[0];
    if (letzte) letzte.state = muss(await sb.from('office_kosten_versions').select('state').eq('id', letzte.id).maybeSingle(), 'stand')?.state || null;
    const bauteile = await modellBauteile(sb, P.id, rows[0], deps, { kg, suche: a?.suche });
    return { ...kopf, ...(bauteile ? { modell_bauteile: bauteile } : {}), kostenberechnungen: rows.map(r => {
      try { return kostenUeberblick(r, { ...deps, kg, projekt: label(P), staende }); }
      catch (e) { return { phase: s(r.phase, 12), fehler: /too_large/u.test(String(e?.message)) ? 'Zu viele Positionen zum Lesen; bitte im Werkzeug ansehen.' : 'nicht lesbar' }; }
    }) };
  }

  if (werkzeug === 'kostenvergleich') {
    if (!deps.R || !deps.K || typeof deps.vergleichKontext !== 'function') return { ...kopf, status: 'nicht_verfuegbar' };
    const rows = muss(await sb.from('office_kostenvergleiche').select('id,titel,state,updated_at').eq('project_id', P.id).eq('is_archived', false)
      .order('updated_at', { ascending: false }).limit(20), 'kostenvergleich') || [];
    if (!rows.length) return { ...kopf, status: 'kein_kostenvergleich' };
    const passend = rows.filter(r => trifft(r.titel, ws));
    const liste = rows.map(r => ({ titel: s(r.titel, 160), geaendert_am: tag(r.updated_at) }));
    if (!passend.length) return { ...kopf, status: 'nicht_gefunden', vergleiche: liste };
    if (passend.length > 1 && !ws.length) return { ...kopf, vergleiche: liste, hinweis: 'Mehrere Kostenvergleiche: mit suche (Titel) einen wählen.' };
    // Die Kostenberechnung des Projekts wie im Assistenten des Kostenvergleichs: die im Vergleich gemerkte, sonst die zuletzt geänderte.
    const kobeRows = muss(await sb.from('office_kosten_instances').select('id,state,updated_at').eq('project_id', P.id).eq('is_archived', false)
      .order('updated_at', { ascending: false }).limit(4), 'kosten') || [];
    return { ...kopf, vergleiche: liste, inhalt: passend.slice(0, 3).map(r => {
      try {
        const gemerkt = UUID.test(String(r.state?.kostenberechnung || '')) ? kobeRows.find(k => k.id === r.state.kostenberechnung) : null;
        const kobe = (gemerkt || kobeRows[0])?.state || null;
        const rechnung = deps.K.rechne(r.state, { R: deps.R, kobe });
        const c = deps.vergleichKontext({ stand: r.state, rechnung, kobe, R: deps.R, projekt: label(P) });
        return kompakt({ titel: s(r.titel, 160), vergleich: c.vergleich, bieter: c.bieter, summen: c.summen, zeilen: (c.zeilen || []).slice(0, GRENZEN.zeilen), vergabe: c.vergabe });
      } catch { return { titel: s(r.titel, 160), fehler: 'nicht lesbar' }; }
    }) };
  }

  if (werkzeug === 'vergabe') {
    if (!deps.L) return { ...kopf, status: 'nicht_verfuegbar' };
    const rows = muss(await sb.from('office_vergaben').select('id,titel,ve,state,updated_at').eq('project_id', P.id).eq('is_archived', false)
      .order('ve', { ascending: true }).limit(GRENZEN.vergaben), 'vergaben') || [];
    if (!rows.length) return { ...kopf, status: 'keine_vergabe' };
    const ve = s(a?.ve, 20).replace(/^ve\s*/iu, '');
    const passend = rows.filter(r => (!ve || String(r.ve) === ve || String(Number(r.ve)) === String(Number(ve))) && trifft(r.titel + ' ' + r.ve, ws));
    if (!passend.length) return { ...kopf, status: 'nicht_gefunden', vergaben: rows.map(r => 'VE ' + r.ve + ' · ' + r.titel) };
    return { ...kopf, vergaben: passend.map(r => { try { return vergabeUeberblick(r, deps.L, deps.P || null); } catch { return { ve: s(r.ve, 20), titel: s(r.titel, 160), fehler: 'nicht lesbar' }; } }) };
  }

  if (werkzeug === 'kostenverfolgung') return { ...kopf, ...(await verfolgungLesen(sb, P, deps, { ve: a?.ve, suche: a?.suche })) };

  if (werkzeug === 'produkte') {
    const v = muss(await sb.from('office_produkt_verwendungen').select('id,produkt_id,code,status,raeume,menge,einheit,notiz,updated_at')
      .eq('projekt_id', P.id).neq('status', 'verworfen').limit(300), 'verwendungen') || [];
    if (!v.length) return { ...kopf, status: 'keine_produkte', guidance: 'No product of the Produktbibliothek is assigned to this project yet.' };
    const ids = [...new Set(v.map(x => x.produkt_id))];
    const [pr2, preise] = await Promise.all([
      sb.from('office_produkte').select('id,name,hersteller,serie,kategorie,typ,status,farbe').in('id', ids).limit(400),
      sb.from('office_produkt_preise').select('produkt_id,projekt_id,art,betrag,einheit,stand,kg,quelle').in('produkt_id', ids).order('stand', { ascending: false }).limit(800)
    ]);
    const produkte = new Map((muss(pr2, 'produkte') || []).map(p => [p.id, p]));
    const preisJe = new Map();
    for (const q of muss(preise, 'preise') || []) { if (!preisJe.has(q.produkt_id)) preisJe.set(q.produkt_id, []); preisJe.get(q.produkt_id).push(q); }
    const liste = v.map(x => {
      const p = produkte.get(x.produkt_id) || {};
      const qs = (preisJe.get(x.produkt_id) || []).slice().sort((a2, b2) => (b2.projekt_id === P.id) - (a2.projekt_id === P.id));
      return kompakt({ code: s(x.code, 20), produkt: s(p.name, 160), hersteller: s(p.hersteller, 120), serie: s(p.serie, 80), kategorie: s(p.kategorie, 80),
        status: s(x.status, 30), raeume: s(x.raeume, 200), menge: zahlText(x.menge), einheit: s(x.einheit, 10), farbe: s(p.farbe, 60), notiz: s(x.notiz, 200),
        preise: qs.slice(0, 3).map(q => kompakt({ art: s(q.art, 20), betrag: zahlText(q.betrag), einheit: s(q.einheit, 10), stand: tag(q.stand), kg: s(q.kg, 3),
          fuer: q.projekt_id === P.id ? 'dieses Projekt' : q.projekt_id ? 'anderes Projekt' : 'allgemein' })) });
    }).filter(x => trifft(Object.values(x).map(y => typeof y === 'string' ? y : '').join(' '), ws));
    return { ...kopf, produkte_gesamt: v.length, produkte: liste.slice(0, GRENZEN.produkte),
      ...(liste.length > GRENZEN.produkte ? { hinweis: 'Mehr Produkte: mit suche enger suchen.' } : {}) };
  }

  if (werkzeug === 'hersteller') {
    const k = muss(await sb.from('office_hersteller_kontakte').select('hersteller_id,art,datum,notiz,created_at').eq('projekt_id', P.id)
      .order('datum', { ascending: false }).limit(200), 'kontakte') || [];
    if (!k.length) return { ...kopf, status: 'keine_hersteller', guidance: 'No manufacturer contact is recorded for this project.' };
    const ids = [...new Set(k.map(x => x.hersteller_id))];
    const h = new Map((muss(await sb.from('office_hersteller').select('id,firma,typ,produkte,website,ansprechpartner,telefon,email').in('id', ids).limit(200), 'hersteller') || []).map(x => [x.id, x]));
    const liste = ids.map(id => {
      const x = h.get(id) || {}, kontakte = k.filter(c => c.hersteller_id === id);
      return kompakt({ firma: s(x.firma, 160), typ: s(x.typ, 60), produkte: s(x.produkte, 300), website: s(x.website, 200),
        ansprechpartner: s(x.ansprechpartner, 160), telefon: s(x.telefon, 60), email: s(x.email, 160),
        kontakte: kontakte.slice(0, 5).map(c => kompakt({ art: s(c.art, 40), datum: tag(c.datum || c.created_at), notiz: s(c.notiz, 300) })) });
    }).filter(x => trifft([x.firma, x.typ, x.produkte, ...(x.kontakte || []).map(c => c.art + ' ' + (c.notiz || ''))].join(' '), ws));
    return { ...kopf, hersteller: liste.slice(0, GRENZEN.hersteller) };
  }

  if (werkzeug === 'mustermappe') {
    const dok = muss(await sb.from('office_projektdokumente').select('id').eq('project_id', P.id).eq('art', 'entscheidungsvorlagen').limit(1).maybeSingle(), 'dokument');
    if (!dok) return { ...kopf, status: 'keine_mustermappe' };
    const zeilen = muss(await sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id', dok.id).order('nr', { ascending: true }).limit(400), 'zeilen') || [];
    // Die Positionen stehen in der Entscheidungsliste des Projekts.
    const liste = muss(await sb.from('office_projektdokumente').select('id').eq('project_id', P.id).eq('art', 'entscheidungsliste').limit(1).maybeSingle(), 'dokument');
    const listenZeilen = liste ? muss(await sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id', liste.id).order('nr', { ascending: true }).limit(400), 'zeilen') || [] : [];
    const u = mustermappenUeberblick(zeilen, listenZeilen, { AF: deps.AF || null });
    if (!u.mappen.length) return { ...kopf, status: 'keine_mustermappe' };
    const mappen = u.mappen.filter(m => trifft(m.titel + ' ' + (m.themenpaket || ''), ws));
    const belaege = await modellBelaege(sb, P.id, listenZeilen, deps);
    return mappen.length ? { ...kopf, ...(belaege ? { belaege_am_modell: belaege } : {}), mappen } : { ...kopf, status: 'nicht_gefunden', mappen: u.mappen.map(m => m.titel) };
  }

  if (werkzeug === 'pages') {
    const seite = muss(await sb.from('office_pages_seiten').select('titel,ort,phase,bereiche,terminplan_id,updated_at').eq('project_id', P.id).maybeSingle(), 'pages');
    // Was ausgegeben, was angekommen und was besprochen ist, gehört dazu, auch ohne Seite. Fehlt die Tabelle, fehlt nur dieser Teil.
    const ar = await sb.from('office_ausgaben').select(AUSGABE).eq('project_id', P.id).order('created_at', { ascending: false }).limit(80), er = await sb.from('office_eingaenge').select(EINGANG).eq('project_id', P.id).order('datum', { ascending: false }).limit(80), br = await sb.from('office_besprechungen').select(GESPRAECH).eq('project_id', P.id).order('datum', { ascending: false }).limit(60), raus = ar && !ar.error && ar.data?.length ? ausgabenStand(ar.data, { suche: a?.suche }) : null, rein = er && !er.error && er.data?.length ? eingaengeStand(er.data, { suche: a?.suche }) : null, rede = br && !br.error && br.data?.length ? gespraecheStand(br.data, { suche: a?.suche }) : null, austausch = raus || rein || rede ? { austausch: { ...raus, ...rein, ...rede } } : {};
    if (!seite) return { ...kopf, status: 'keine_pages', guidance: 'This project has no Pages yet, or the member is not in the project team.', ...austausch };
    const [staende, kosten, verlauf, medien, plaene, wahlen, fragen, beitraege] = await Promise.all([
      sb.from('office_pages_staende').select('titel,art,datum,phase,fuer_bauherr,fuer_fachplanung,veroeffentlicht').eq('project_id', P.id).order('datum', { ascending: false }).limit(30),
      sb.from('office_pages_kosten').select('titel,stufe,datum,gesamt_netto,gesamt_brutto,fuer_bauherr,fuer_fachplanung,veroeffentlicht').eq('project_id', P.id).order('datum', { ascending: false }).limit(20),
      sb.from('office_pages_verlauf').select('datum,art,titel,fuer_bauherr,fuer_fachplanung,veroeffentlicht').eq('project_id', P.id).order('datum', { ascending: false }).limit(15),
      alle(() => sb.from('office_pages_medien').select('veroeffentlicht').eq('project_id', P.id).order('id', { ascending: true })),
      alle(() => sb.from('office_pages_plaene').select('id').eq('project_id', P.id).order('id', { ascending: true })),
      // Wahl der Bauherrschaft zu vorgelegten Entscheidungen (21.12.2026); fehlt die Tabelle, bleibt die Liste leer.
      sb.from('office_pages_wahlen').select('zeile_id,variante,am,fassung').eq('project_id', P.id).order('am', { ascending: false }).limit(60),
      // Fragen zwischen Büro und Bauherrschaft (23.12.2026)
      sb.from('office_pages_fragen').select('an,frage,am,bis,antwort,antwort_am').eq('project_id', P.id).is('zurueck_am', null).order('am', { ascending: false }).limit(40),
      // Was die Fachplanung über Pages schickt (23.12.2026); in den Registern steht es erst, wenn jemand es im Austausch einträgt.
      sb.from('office_pages_beitraege').select('disziplin,art,ergebnis,nachricht,dateien,status,am').eq('project_id', P.id).order('am', { ascending: false }).limit(30)
    ]);
    const b = seite.bereiche && typeof seite.bereiche === 'object' ? seite.bereiche : {};
    const an = k => ['kosten', 'entscheidungen', 'spielraum', 'fragen', 'planlauf'].includes(k) ? b[k] === true : b[k] !== false;
    const wer = x => !x.veroeffentlicht ? 'unveröffentlicht' : [x.fuer_bauherr ? 'Bauherrschaft' : '', x.fuer_fachplanung ? 'Fachplanung' : ''].filter(Boolean).join(', ') || 'niemand';
    const m = muss(medien, 'medien') || [];
    const neueste = new Map();
    for (const w of (wahlen && !wahlen.error ? wahlen.data : null) || []) if (!neueste.has(w.zeile_id)) neueste.set(w.zeile_id, w);
    const zeilen = neueste.size ? ((await sb.from('office_projektdokument_zeilen').select('id,nr,daten').in('id', [...neueste.keys()])).data || []) : [];
    return { ...kopf, ...austausch, seite: kompakt({ titel: s(seite.titel, 160), ort: s(seite.ort, 120), phase: s(seite.phase, 40), geaendert_am: tag(seite.updated_at),
      bereiche: Object.fromEntries(['plaene', 'termine', 'entscheidungen', 'spielraum', 'fragen', 'planlauf', 'kosten', 'verlauf', 'dokumente', 'bilder', 'modell', 'kontakt'].map(k => [k, an(k)])),
      terminplan_verbunden: !!seite.terminplan_id }),
      planstaende: (muss(staende, 'staende') || []).map(x => kompakt({ titel: s(x.titel, 120), art: s(x.art, 40), datum: tag(x.datum), phase: s(x.phase, 40), sichtbar_fuer: wer(x) })),
      plaene: (muss(plaene, 'plaene') || []).length,
      kosten: (muss(kosten, 'kosten') || []).map(x => kompakt({ titel: s(x.titel, 120), stufe: s(x.stufe, 40), datum: tag(x.datum), netto: zahlText(x.gesamt_netto),
        brutto: zahlText(x.gesamt_brutto), sichtbar_fuer: wer(x) })),
      verlauf: (muss(verlauf, 'verlauf') || []).map(x => kompakt({ datum: tag(x.datum), art: s(x.art, 40), titel: s(x.titel, 160), sichtbar_fuer: wer(x) })),
      medien: { gesamt: m.length, veroeffentlicht: m.filter(x => x.veroeffentlicht).length },
      // Ohne Namen; beantwortet ist eine Frage der Bauherrschaft erst, wenn das Büro die Antwort in Pages gezeigt hat.
      fragen: ((fragen && !fragen.error ? fragen.data : null) || []).map(f => kompakt({ von: f.an === 'buero' ? 'Bauherrschaft' : 'Büro', frage: s(f.frage, 400), am: tag(f.am), bis: tag(f.bis), antwort: s(f.antwort, 600), beantwortet_am: tag(f.antwort_am) })),
      von_der_fachplanung: ((beitraege && !beitraege.error ? beitraege.data : null) || []).map(b => kompakt({ disziplin: s(b.disziplin, 8), was: { arbeitsstand: 'Arbeitsstand 01', endstand: 'Endstand', zwischenstand: 'Zwischenstand', rueckmeldung: b.ergebnis === 'vorbehalt' ? 'Vorbehalt zum Planstand' : 'Planstand stimmt überein' }[b.art],
        am: tag(b.am), dateien: (b.dateien || []).length || '', nachricht: s(b.nachricht, 400), stand: { da: 'wartet im Austausch', uebernommen: 'im Austausch übernommen', verworfen: 'nicht übernommen' }[b.status] })),
      // Nur Rückmeldung der Bauherrschaft: entschieden ist erst, was in der Entscheidungsliste «entschieden» steht. Eine Wahl
      // gilt nur für die Fassung der Variante, die vorgelegt war (21.12.2026): hat das Büro sie danach geändert, ist sie
      // eine frühere Rückmeldung (fuer_aktuelle_fassung: false).
      wahlen_der_bauherrschaft: zeilen.map(z => { const w = neueste.get(z.id);
        const o = (Array.isArray(z.daten?.optionen) ? z.daten.optionen : []).find(x => x && String(x.id ?? '').trim().slice(0, 20) === String(w?.variante ?? '').trim().slice(0, 20));
        return kompakt({ entscheidung: 'E-' + String(z.nr).padStart(2, '0'),
        thema: s(z.daten?.thema || z.daten?.frage, 120), gewaehlt: s(w?.variante, 20), am: tag(w?.am), status_in_der_liste: s(z.daten?.status, 20),
        fuer_aktuelle_fassung: !!o && /^[0-9a-f]{16}$/.test(String(w?.fassung || '')) && fassungVon(o) === w.fassung }); }) };
  }

  // Controlling: nur, wer Zugang hat (RLS). Nie Kalkulationssätze, Gehälter oder Stunden einzelner Personen.
  const pakete = muss(await sb.from('office_controlling_pakete').select('id,bezeichnung,leistung,honorar_netto,nebenkosten_prozent,status,vorlaeufig,notiz')
    .eq('project_id', P.id).limit(60), 'controlling') || [];
  if (!pakete.length) return { ...kopf, status: 'kein_controlling', guidance: 'Either the project has no Controlling yet, or the member has no Controlling access. Never guess fees.' };
  const ids = pakete.map(p => p.id);
  const [staende, zahlungen] = await Promise.all([
    sb.from('office_controlling_staende').select('paket_id,stichtag,leistungsstand').in('paket_id', ids).order('stichtag', { ascending: false }).limit(400),
    sb.from('office_controlling_zahlungen').select('paket_id,datum,bezeichnung,netto,status,vorlaeufig').in('paket_id', ids).order('datum', { ascending: false }).limit(200)
  ]);
  const st = muss(staende, 'staende') || [], za = muss(zahlungen, 'zahlungen') || [];
  return { ...kopf, pakete: pakete.map(p => {
    const letzter = st.find(x => x.paket_id === p.id);
    return kompakt({ bezeichnung: s(p.bezeichnung, 160), leistung: s(p.leistung, 300), honorar_netto: zahlText(p.honorar_netto),
      nebenkosten_prozent: zahlText(p.nebenkosten_prozent), status: s(p.status, 40), vorlaeufig: p.vorlaeufig === true ? true : null, notiz: s(p.notiz, 300),
      leistungsstand: letzter ? kompakt({ stichtag: tag(letzter.stichtag), prozent: zahlText(letzter.leistungsstand) }) : null,
      zahlungen: za.filter(z => z.paket_id === p.id).slice(0, GRENZEN.zahlungen).map(z => kompakt({ datum: tag(z.datum), bezeichnung: s(z.bezeichnung, 120),
        netto: zahlText(z.netto), status: s(z.status, 30), vorlaeufig: z.vorlaeufig === true ? true : null })) });
  }), hinweis: 'Ohne Kalkulationssätze, Gehälter und Stunden einzelner Personen.' };
}

// Die Antwort hat eine Obergrenze: die längste Liste wird halbiert, bis es passt, und das wird gesagt.
export function begrenzen(ergebnis, n = GRENZEN.zeichen) {
  if (JSON.stringify(ergebnis).length <= n) return ergebnis;
  const kopie = JSON.parse(JSON.stringify(ergebnis));
  const laengste = (o, best = null) => {
    if (Array.isArray(o)) {
      const l = JSON.stringify(o).length;
      if (o.length > 1 && (!best || l > best.l)) best = { a: o, l };
      for (const x of o) best = laengste(x, best);
    } else if (o && typeof o === 'object') for (const v of Object.values(o)) best = laengste(v, best);
    return best;
  };
  for (let i = 0; i < 40 && JSON.stringify(kopie).length > n; i++) {
    const b = laengste(kopie);
    if (!b) break;
    b.a.length = Math.ceil(b.a.length / 2);
  }
  if (JSON.stringify(kopie).length > n) return { status: ergebnis?.status || 'ok', werkzeug: ergebnis?.werkzeug, projekt: ergebnis?.projekt, gekuerzt: true,
    hinweis: 'Zu viel auf einmal: enger suchen (suche, phase, von/bis, kg, ve).' };
  return { ...kopie, gekuerzt: true, hinweis_kuerzung: 'Gekürzt, weil es zu viel auf einmal war: enger suchen (suche, phase, von/bis, kg, ve).' };
}
