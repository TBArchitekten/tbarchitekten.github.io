// TBA Office · Das Baurecht eines Hauses prüfen (26.12.2026, Claude; Edgar Martínez: «cuando entro a Baurecht, este ya pasó por el trabajo de Office»). Das
// Office liest jede Regel, die für das Haus gelten kann, mit dem, was das Projekt über das Haus weiß, und legt das Ergebnis je Paket ab (office_baurecht).
// Was zu lesen ist, wie eine Antwort aussehen muss und was davon stehen bleibt, sagt baurecht-regeln.mjs; hier stehen Laden, Suchen, Aufruf und Speichern.
//   stand()          welche Pakete es für dieses Haus gibt und welche nicht mehr stimmen (ohne KI)
//   paketPruefen()   ein Paket lesen, prüfen, ablegen; was fraglich bleibt, sucht das Office vorher noch einmal gezielt in den Unterlagen
//   gesamtPruefen()  zuletzt über alle Pakete: was jetzt das Wichtigste ist, dieselbe Sache nur einmal, und welche Fragen sich lohnen
//   probieren()      ein Paket mit einem anderen Auftrag lesen, ohne etwas abzulegen: So lässt sich ein besserer Auftrag am wirklichen Haus vergleichen
//   nachpruefen()    für den Lauf im Hintergrund: höchstens ein Projekt und vier Pakete je Lauf
// Zwei Abdrücke entscheiden, ob neu gelesen wird: Haus, Gesetz und Regeln (sofort) und die Unterlagen, die zum Paket gehören (gesammelt). So kostet eine neue
// Notiz im Projekt nicht das ganze Baurecht noch einmal. Ohne Netz und ohne Deno testbar: sb, Module und rufe(…) kommen herein.
import { nurJuengste, norm, planText, stellen as hausStellen, ohneDoppelte } from './haus-lesen.mjs';
import { bereinigen, istPrivat } from './wissen-pflege.mjs';
import { landVon } from './vorschriften-lesen.mjs';
import { regelwerk } from './baurecht-regeln.mjs';

export const TABELLE = 'office_baurecht', VORAB = 'vorab', GESAMT = 'gesamt';
export const GRENZEN = Object.freeze({ stelle: 1700, jeSuche: 6, zeichenSuche: 9000, segmente: 60, worte: 14, ruheUnterlagen: 72 * 36e5, ruheOffen: 2 * 36e5, sperre: 4 * 6e4, jeLauf: 4, frist: 100000, gesamt: 132000, groesse: 118000, versuche: 3, aufwand24h: 2e6 });
const s = v => v === null || v === undefined ? '' : String(v), zeit = t => { const n = Date.parse(s(t)); return Number.isFinite(n) ? n : 0; };
const muss = (r, was) => { if (r?.error) throw new Error('baurecht_' + was); return r?.data || []; };
const werk = m => m.R || (m.R = regelwerk(m));
/** Ist das Guthaben bei OpenAI aufgebraucht, liegt es nicht am Haus: Der Versuch zählt nicht, und eine Stunde später geht es weiter. */
export const ohneGuthaben = f => /^modell_(?:402|429)\b.*(?:credit|quota|billing|balance)/.test(s(f?.message || f));
/* Was das Lesen des Baurechts in 24 Stunden gekostet hat, in gelesenen Tokens: wiederholte zählen ein Zehntel, geschriebene fünffach; eine Million ist bei OpenAI ein Dollar. Im
   Hintergrund hört das Office bei GRENZEN.aufwand24h auf und liest am nächsten Tag weiter: Ändert sich eine Regel für alle Häuser, bleibt Guthaben für die Assistenten. */
async function aufwand24h(sb, jetzt) {
  const l = muss(await sb.from('office_ki_verbrauch').select('input_tokens,cached_input_tokens,output_tokens').eq('funktion', 'baurecht').gte('created_at', new Date(zeit(jetzt) - 864e5).toISOString()).limit(1000), 'verbrauch'), z = v => Number(v) || 0;
  return l.reduce((n, x) => n + z(x.input_tokens) - .9 * z(x.cached_input_tokens) + 5 * z(x.output_tokens), 0);
}
const abdruck = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('');
/* Woran man ohne Lesen sieht, dass sich an den Regeln etwas geändert hat: die Sätze des Office und die Fassungen der Gesetze dieses Landes */
const rechtStand = (m, zeilen, land) => abdruck(JSON.stringify([m.B.VERSION, m.K.THEMEN, zeilen.filter(v => v.teile_anzahl && [land, 'BUND'].includes(v.land)).map(werk(m).ausgabe).sort()]));
const heuteBerlin = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

/** Alles, was das Office über das Haus und sein Recht weiß. m: die Module {B,K,L,P}; haus: Name, wenn es mehrere gibt.
    → {…, fehlt:''|'land'|'hoehe'}; fehlt etwas davon, gibt es noch nichts zu prüfen. ohneHoehe: Nur ein Teil lässt sich lesen. */
export async function lage(sb, projekt, m, { haus = '', heute = heuteBerlin() } = {}) {
  const { B, K, L, P } = m, R = werk(m), pid = projekt.id;
  const [an, tp, mb] = await Promise.all([
    sb.from('office_projekt_angaben').select('schluessel,wert').eq('project_id', pid).in('schluessel', ['ort', 'haus', 'haus_gelesen', 'haus_modell', 'aufgabe', 'baurecht', 'phase']),
    sb.from('office_terminplan_instances').select('phase,updated_at,entwurf:state->project->entwurf').eq('project_id', pid).eq('is_archived', false).order('updated_at', { ascending: false }).limit(20),
    sb.from('office_machbarkeiten').select('id,titel,ort:state->ort,masse:state->masse').eq('project_id', pid).eq('archiviert', false).order('updated_at', { ascending: false }).limit(1)
  ]).then(l => l.map((r, i) => muss(r, ['angaben', 'terminplan', 'machbarkeit'][i])));
  const w = Object.fromEntries(an.map(x => [x.schluessel, x.wert || {}])), g = w.haus_gelesen || null, studie = mb[0]?.masse?.haeuser?.length ? { id: mb[0].id, masse: mb[0].masse } : null;
  const alles = { haus: w.haus || {}, modell: w.haus_modell || null, gelesen: g, studie, aufgabe: w.aufgabe || null, baurecht: w.baurecht || null, ort: w.ort?.adresse || '' }; let q = P.vomProjekt(alles, null);
  const i = haus ? q.haeuser.findIndex(x => x.name === haus) : -1; if (i >= 0 && i !== q.i) q = P.vomProjekt(alles, i);
  const land = landVon(w.ort?.land) || L.landAus(w.ort?.adresse) || L.landAus(g?.ort?.adresse) || landVon(g?.ort?.land) || landVon(mb[0]?.ort?.land), phase = B.phaseVon(tp.find(p => p.entwurf !== true && /[1-9]/.test(s(p.phase)))?.phase || g?.phase?.lph || w.phase?.beginn);
  const name = q.haeuser.length > 1 ? q.name.slice(0, 80) : '', grund = { land, phase, quelle: q, haus: name, vorgabe: q.i === q.vorgabe, heute, ort: s(w.ort?.adresse || g?.ort?.adresse) };
  if (!land) return { ...grund, fehlt: 'land' };
  // Ohne die Höhe gibt es keine Klasse. Weiß das Office sonst genug über das Haus, liest es trotzdem alles, was nicht an ihr hängt; Rettungswege, Bauteile und
  // Treppen warten.
  const ohneHoehe = P.angaben(q.werte).hoehe === null; if (ohneHoehe && !(q.werte.nutzung && ['geschosse', 'wohnungen', 'einheiten', 'summe', 'groesste'].some(k => Number(q.werte[k]) > 0))) return { ...grund, fehlt: 'hoehe' };
  const zeilen = muss(await sb.from('office_vorschriften').select('id,land,kuerzel,titel,einheit,gilt_ab,stand,angekuendigt,fassungen,teile_anzahl').in('land', [land, 'BUND']), 'vorschriften'), recht = await rechtStand(m, zeilen, land), koepfe = new Map(zeilen.filter(v => v.teile_anzahl).map(v => [v.id, K.kopf(v)])), teile = new Map();
  const hole = map => Promise.all([...map].map(async ([v, l]) => { const offen = [...l].filter(x => !teile.has(v + ' ' + x)); if (!offen.length || !koepfe.has(v)) return; const r = muss(await sb.from('office_vorschrift_teile').select('vorschrift_id,schluessel,nr,titel,inhalt').eq('vorschrift_id', v).is('gilt_bis', null).in('schluessel', offen), 'teile'); for (const x of offen) teile.set(v + ' ' + x, r.find(t => t.schluessel === x) || null); }));
  const tag = /^20\d\d-\d\d-\d\d$/.test(s(q.werte.tag)) && s(q.werte.tag) > heute ? s(q.werte.tag) : heute; await Promise.all([hole(P.gebraucht([land])), hole(R.gebraucht(land))]);
  const r = P.pruefen(q.werte, { land, tag, heute, teile, koepfe, angaben: q.werte }), klasse = r.klasse && r.klasse.von === r.klasse.bis ? r.klasse.von : 0, buecher = R.buecher(land, r.ergebnisse).filter(v => koepfe.has(v));
  const verzeichnis = (await Promise.all(buecher.map(async v => muss(await sb.from('office_vorschrift_teile').select('schluessel,nr,titel').eq('vorschrift_id', v).is('gilt_bis', null).order('reihenfolge').limit(400), 'verzeichnis').map(t => ({ v, s: t.schluessel, nr: t.nr, titel: t.titel }))))).flat();
  const rohling = { land, klasse, werte: q.werte, nutzungen: [q.werte.nutzung, ...(q.werte.nutzungen || [])].filter(Boolean), massnahme: q.massnahme || s(w.aufgabe?.massnahme), ergebnisse: r.ergebnisse, heute, tag: tag > heute ? tag : '', phase, teile, koepfe, verzeichnis, ohneHoehe };
  // Erst welche Paragrafen ganz gelesen werden, dann ihr Wortlaut: Nach seiner Länge richten sich die Pakete.
  const ganz = new Map(); for (const x of R.katalog(rohling).pakete.flatMap(p => p.regeln).filter(x => x.ganz)) ganz.set(x.v, (ganz.get(x.v) || new Set()).add(x.s)); await hole(ganz);
  const eigene = q.haeuser.length > 1 && w.haus?.je?.[q.name]?.antworten || w.haus?.antworten || {}, antworten = Object.values(eigene).filter(x => x?.frage && x?.text).map(x => ({ frage: s(x.frage).slice(0, 200), text: s(x.text).slice(0, 300), r: Array.isArray(x.r) ? x.r.map(s) : [] }));
  return { ...grund, fehlt: '', ohneHoehe, hebel: P.hebel(q.werte, { land, tag, heute, teile, koepfe, angaben: q.werte }, r), ort2: R.ortText(grund.ort, land), recht, klasse, ergebnisse: r.ergebnisse, teile, koepfe, katalog: R.katalog(rohling), antworten, hausText: R.hausText(q, { land: L.NAMEN[land], phase, ort: R.ortText(grund.ort, land) }), festgehalten: q.projekt.map(x => ({ satz: x.satz, stand: x.stand, thema: x.thema, name: P.herkunft(x.beleg) })), zurSache: P.zurSache,
    raeume: (q.raeume || []).filter(r => r.flaeche >= 20).map(r => ['raum', s(r.geschoss), Math.round(r.flaeche)].join('|')) };
}

// ---------- Unterlagen ----------
/* Woran man in den Unterlagen erkennt, dass etwas zu einem Paket gehört: die Suchworte seiner Themen, ohne die, die überall stehen */
const UEBERALL = new Set('haus gebäude wohnung wohnungen nutzung büro raum räume fläche geschoss planung gemeinde straße garten größe anzahl metall holz praxis schule bestand umbau anbau dach decke wand wände'.split(' '));
export function worteVon(paket, K) { return [...new Set(paket.regeln.flatMap(r => s(K.THEMA.get(r.thema)?.worte).split(/\s+/)))].filter(w => w.length > 5 && !UEBERALL.has(w) && !/^\d/.test(w)); }
const treffer = (text, worte) => { const t = text.toLowerCase(); return worte.reduce((n, w) => n + (t.includes(w.toLowerCase()) ? 1 : 0), 0); };
/** Gezielt nach Worten in den Texten des Projekts suchen: die besten Abschnitte, jeder um seine Fundstelle herum. da: Set der schon bekannten Stellen (Name und Seite). */
export async function sucheStellen(sb, pid, worte, { da = new Set(), ab = 1, zahl = GRENZEN.jeSuche, zeichen = GRENZEN.zeichenSuche } = {}) {
  const l = worte.map(w => s(w).replace(/[%,()."'\\]/g, ' ').trim()).filter(w => w.length > 2).slice(0, GRENZEN.worte); if (!l.length) return [];
  const [seg, dateien, ordner] = await Promise.all([sb.from('minds_work_source_segments').select('id,file_id,segment_no,locator,content,created_at').eq('project_id', pid).or(l.map(w => 'content.ilike.%' + w + '%').join(',')).order('created_at', { ascending: false }).limit(GRENZEN.segmente),
    sb.from('minds_work_files').select('id,name,folder_id,created_at').eq('project_id', pid).order('created_at', { ascending: false }).limit(500), sb.from('minds_work_folders').select('id,name').eq('project_id', pid).limit(200)]).then(x => x.map((r, i) => muss(r, ['segmente', 'dateien', 'ordner'][i])));
  const wo = new Map(ordner.map(o => [o.id, s(o.name)])), je = new Map(nurJuengste(dateien.filter(d => !istPrivat(d.name, wo.get(d.folder_id)))).map(d => [d.id, d])), out = []; let laenge = 0;
  const gut = ohneDoppelte(seg.filter(x => je.has(x.file_id)), x => s(je.get(x.file_id).name)).map(x => { const t = planText(bereinigen(s(x.content)), s(je.get(x.file_id).name)); return { x, t, p: treffer(t, l) }; }).filter(y => y.p > 0).sort((a, b) => b.p - a.p || s(b.x.created_at).localeCompare(s(a.x.created_at)));
  for (const { x, t } of gut) {
    if (out.length >= zahl) break; const d = je.get(x.file_id), stelle = Number(x.locator?.page) ? 'Seite ' + Number(x.locator.page) : '', k = s(d.name) + '|' + stelle; if (da.has(k)) continue;
    // Um die erste Fundstelle herum, nicht der Anfang der Seite
    const i = Math.min(...l.map(w => { const n = t.toLowerCase().indexOf(w.toLowerCase()); return n < 0 ? Infinity : n; })), von = t.length <= GRENZEN.stelle ? 0 : Math.max(0, Math.min(i - 300, t.length - GRENZEN.stelle)), text = t.slice(von, von + GRENZEN.stelle).trim();
    if (text.length < 12 || laenge + text.length > zeichen) continue; laenge += text.length; da.add(k); out.push({ art: 'dokument', id: d.id, name: s(d.name), stelle, am: s(d.created_at).slice(0, 10), text });
  }
  return out.map((x, i) => ({ ...x, nr: ab + i }));
}
const zahlenVon = t => [...new Set(s(t).match(/\d+(?:[.,]\d+)*/gu) || [])].sort().join(' ');
/* Zwei Abdrücke, die nicht am Wortlaut einer KI hängen: Liest das Office die Unterlagen neu, beschreibt es dasselbe Haus oft mit anderen Worten.
   recht: die Regeln des Pakets und der Wortlaut ihrer Paragrafen, die Maße, an denen sie hängen, was daraus gerechnet ist, und die Antworten auf seine
   Fragen. unterlagen: die Stellen, in denen eines der
   Worte des Pakets steht, was das Projekt dazu festhält (Thema, Stand und Zahlen) und die Räume auf ganze Quadratmeter. */
const rechtSpur = (m, l, p) => abdruck(JSON.stringify([m.B.VERSION, l.ort2, p.regeln.map(r => [r.ref, r.satz, r.neu === true, r.auch || 0, ...(r.ab ? [r.ab] : [])]), [...new Set(p.regeln.map(r => r.v + ' ' + r.s))].sort().map(k => [k, norm(m.K.text(l.teile.get(k)?.inhalt || []))]), werk(m).haengtAn(p.id, l.quelle.werte, l.ergebnisse), l.quelle.massnahme, l.antworten.filter(x => x.r.some(r => p.regeln.some(y => y.ref === r)))]));
const unterlagenSpur = (stellen, worte, l, themen) => abdruck([...stellen.filter(x => !['angabe', 'wissen'].includes(x.art) && treffer(x.text, worte) > 0).map(x => x.art + '|' + x.name + '|' + norm(x.text)),
  // Die Wissensseiten schreibt das Office jede Nacht neu; dort zählen die Zahlen, nicht der Satz darum.
  ...stellen.filter(x => x.art === 'wissen' && treffer(x.text, worte) > 0).map(x => 'wissen|' + x.name + '|' + zahlenVon(x.text)), ...l.festgehalten.filter(x => themen.some(t => l.zurSache(x.thema, t))).map(x => ['fest', x.thema, x.stand, zahlenVon(x.satz)].join('|')), ...l.raeume].sort().join('\n'));

/* Die Zusammenfassung hängt an dem, was sie ordnet: den Punkten, die zu klären sind, den Fragen und der Phase. */
const gesamtSpur = (m, l, zeilen) => { const g = werk(m).sammle(zeilen); return abdruck(JSON.stringify([m.B.VERSION, l.phase, g.punkte.map(x => [x.k, x.t, x.h, x.st, x.ph, x.g, x.sch || '']), g.fragen.map(x => [x.k, x.f])])); };
const FELD = 'haus,paket,spur,ergebnis,version,fehler,versuche,geprueft_am,laeuft_seit,updated_at';
/* Stimmt das Abgelegte noch? → 'fehlt' | 'haus' (Haus, Regeln oder Gesetz anders) | 'unterlagen' | 'aktuell' */
const zustand = (z, spur) => !z || !z.geprueft_am ? 'fehlt' : z.spur === spur ? 'aktuell' : z.spur.split('.')[0] !== spur.split('.')[0] ? 'haus' : 'unterlagen';
/* Ab wann ein Paket wieder gelesen werden darf (Millisekunden): Neues in den Unterlagen gesammelt, Gescheitertes nicht sofort wieder. offen: Jemand sieht zu. */
const dranAb = (z, status, offen) => status === 'aktuell' ? Infinity : Math.max(status === 'unterlagen' ? zeit(z.geprueft_am) + (offen ? GRENZEN.ruheOffen : GRENZEN.ruheUnterlagen) : 0, z?.laeuft_seit ? zeit(z.laeuft_seit) + GRENZEN.sperre : 0, z?.fehler ? zeit(z.updated_at) + (Number(z.versuche || 0) >= GRENZEN.versuche ? 24 : 1) * 36e5 : 0);

/** Welche Pakete es gibt und welche neu zu lesen sind; legt ab, was ohne KI feststeht. → {fehlt, haus, pakete:[{id,name,regeln,spur,status,geprueft_am,ruht}], …} */
export async function stand(sb, projekt, m, o = {}) {
  const jetzt = o.jetzt || new Date().toISOString(), l = await lage(sb, projekt, m, o); if (l.fehlt) return { fehlt: l.fehlt, haus: l.haus, land: l.land, pakete: [], lage: l };
  const [stellen, da] = await Promise.all([hausStellen(sb, projekt.id, { P: m.P }), sb.from(TABELLE).select(FELD).eq('project_id', projekt.id).eq('haus', l.haus).then(r => muss(r, 'abgelegt'))]), je = new Map(da.map(z => [z.paket, z]));
  const pakete = await Promise.all(l.katalog.pakete.map(async p => {
    const spur = await rechtSpur(m, l, p) + '.' + await unterlagenSpur(stellen, worteVon(p, m.K), l, [...new Set(p.regeln.map(r => r.thema).filter(Boolean))]), z = je.get(p.id), status = zustand(z, spur), dran = dranAb(z, status, o.offen);
    return { id: p.id, name: p.name, regeln: p.regeln.reduce((n, r) => n + 1 + (r.auch?.length || 0), 0), spur, status, geprueft_am: z?.geprueft_am || null, dran, ruht: dran > zeit(jetzt) };
  }));
  // Die Zusammenfassung wartet, bis kein Paket mehr aussteht.
  const g0 = je.get(GESAMT), fertig = pakete.every(p => p.status !== 'fehlt' && p.ruht), gspur = fertig ? await gesamtSpur(m, l, pakete.map(p => je.get(p.id))) : '', gstatus = !fertig ? 'wartet' : g0?.geprueft_am && g0.spur === gspur ? 'aktuell' : 'haus', gdran = gstatus === 'wartet' ? Infinity : dranAb(g0, gstatus, o.offen), gesamt = { status: gstatus, spur: gspur, ruht: gdran > zeit(jetzt) };
  const ergebnis = { v: 1, haus: l.haus, ...(l.vorgabe ? { vorgabe: true } : {}), land: l.land, phase: l.phase, recht: l.recht, tag: l.katalog.tag, anzahl: l.katalog.anzahl, pakete: pakete.map(p => ({ id: p.id, name: p.name, regeln: p.regeln })), nicht: l.katalog.vorab.map(x => ({ r: x.refs, g: x.grund })), ohne: l.katalog.ohne, ...(l.katalog.wartet.length ? { wartet: l.katalog.wartet } : {}), offen: pakete.filter(p => p.status !== 'aktuell').map(p => p.id) }, spur = await abdruck(JSON.stringify(ergebnis)), naechste = Math.min(gdran, ...pakete.map(p => p.dran)); if (Number.isFinite(naechste)) ergebnis.dran = new Date(naechste).toISOString();
  if (o.ablegen !== false) await lege(sb, projekt.id, l.haus, VORAB, { spur, ergebnis, version: m.B.VERSION, fehler: null, versuche: 0, geprueft_am: jetzt, laeuft_seit: null });
  return { fehlt: '', haus: l.haus, land: l.land, anzahl: l.katalog.anzahl, pakete, gesamt, vorab: ergebnis, lage: l, stellen, abgelegt: je };
}
const lege = async (sb, pid, haus, paket, x) => { muss(await sb.from(TABELLE).upsert({ project_id: pid, haus, paket, ...x }, { onConflict: 'project_id,haus,paket' }), 'speichern'); };
/* Zwei, die dasselbe Paket zugleich öffnen, lesen es nicht zweimal. → true, wenn dieser Aufruf es übernimmt */
async function nimm(sb, pid, haus, z, paket, version, jetzt) {
  if (!z) { const r = await sb.from(TABELLE).upsert({ project_id: pid, haus, paket, spur: '', ergebnis: {}, version, geprueft_am: null, laeuft_seit: jetzt }, { onConflict: 'project_id,haus,paket', ignoreDuplicates: true }).select('paket'); return muss(r, 'sperre').length > 0; }
  const alt = new Date(zeit(jetzt) - GRENZEN.sperre).toISOString(), r = await sb.from(TABELLE).update({ laeuft_seit: jetzt }).eq('project_id', pid).eq('haus', haus).eq('paket', paket).or('laeuft_seit.is.null,laeuft_seit.lt.' + alt).select('paket'); return muss(r, 'sperre').length > 0;
}

/* Unter der Sperre arbeiten: Was scheitert, wird gezählt und lässt das alte Ergebnis stehen. */
async function unterSperre(sb, pid, haus, paket, alt, version, jetzt, arbeit) {
  if (!await nimm(sb, pid, haus, alt, paket, version, jetzt)) return { status: 'laeuft' };
  const setze = async x => { muss(await sb.from(TABELLE).update({ laeuft_seit: null, ...x }).eq('project_id', pid).eq('haus', haus).eq('paket', paket), 'sperre'); };
  try { const r = await arbeit(); if (r.status === 'ohne_ki') await setze({}); return r; }
  catch (f) { await setze({ fehler: s(f?.message || f).slice(0, 160), versuche: Number(alt?.versuche || 0) + (ohneGuthaben(f) ? 0 : 1) }).catch(() => {}); throw f; }
}
// Zu viele Anfragen in derselben Minute: einmal kurz warten.
const geduldig = (rufe, warte, uhr) => { const ab = uhr(); return async a => { try { return await rufe(a); } catch (f) { if (!/^modell_429 rate_limit/.test(s(f?.message)) || uhr() - ab > 40000) throw f; await new Promise(r => setTimeout(r, warte)); return await rufe(a); } }; };
const kopfVon = (projekt, l, heute) => ({ projekt: s(projekt.number) + ' ' + s(projekt.name), heute, haus: l.hausText, phase: l.phase, ergebnisse: l.ergebnisse, festgehalten: l.festgehalten.map(x => ({ ...x, stelle: '' })), antworten: l.antworten, koepfe: l.koepfe, teile: l.teile, hebel: l.hebel });
const umfeldVon = (R, l) => [l.hausText, R.gerechnetText(l.ergebnisse), R.hebelText(l.hebel), l.festgehalten.map(x => x.satz).join('\n'), l.antworten.map(x => x.frage + ' ' + x.text).join('\n')].join('\n');

/* Ein Paket lesen, ohne etwas abzulegen. auftrag: {anweisung, aufwand}, wenn ein anderer als der übliche gelten soll. → {e, stellen, roh} oder null ohne KI */
async function lies(sb, projekt, m, { voll, st, rufe, heute, uhr, auftrag = {} }) {
  const { K } = m, R = werk(m), l = st.lage, ab = uhr(), kopf = kopfVon(projekt, l, heute), umfeld = umfeldVon(R, l), stellen = [...st.stellen], kennt = new Set(stellen.map(x => x.name + '|' + x.stelle));
  stellen.push(...await sucheStellen(sb, projekt.id, worteVon(voll, K), { da: kennt, ab: stellen.length + 1 }));
  const anweisung = auftrag.anweisung || R.ANWEISUNG, json = await rufe({ aufgabe: 'regeln', projekt: projekt.id, anweisung, eingabe: R.eingabe(voll, { ...kopf, stellen }), schema: R.SCHEMA, aufwand: auftrag.aufwand || 'medium', laenge: 22000, frist: GRENZEN.frist }); if (!json) return null;
  let e = R.pruefe(json, { paket: voll, stellen, umfeld, ergebnisse: l.ergebnisse, teile: l.teile });
  // Bevor das Office fragt, sucht es: mit den Worten, unter denen die Antwort stünde, in allen Texten des Projekts.
  const offen = e.fraglich.filter(x => x.such.length), rest = GRENZEN.gesamt - (uhr() - ab);
  if (offen.length && rest > 25000) {
    const mehr = await sucheStellen(sb, projekt.id, offen.flatMap(x => x.such), { da: kennt, ab: stellen.length + 1 }).catch(() => []); for (const x of offen) x.ges = 1;
    if (mehr.length) {
      const refs = new Set(offen.flatMap(x => x.r)), klein = { ...voll, regeln: voll.regeln.filter(r => refs.has(r.ref)).map((r, i) => ({ ...r, n: i + 1 })) }, alle = [...stellen, ...mehr];
      const j2 = await rufe({ aufgabe: 'nachlesen', projekt: projekt.id, anweisung, eingabe: R.eingabe(klein, { ...kopf, stellen: mehr }), schema: R.SCHEMA, aufwand: 'low', frist: Math.min(60000, rest - 5000) }).catch(() => null);
      if (j2) { const z = R.pruefe(j2, { paket: klein, stellen: alle, umfeld, ergebnisse: l.ergebnisse, teile: l.teile }); for (const x of z.fraglich) x.ges = 1; stellen.push(...mehr); e = { punkte: [...e.punkte, ...z.punkte], gerechnet: [...e.gerechnet, ...z.gerechnet], bedingt: [...e.bedingt, ...z.bedingt], fraglich: [...e.fraglich.filter(x => !offen.includes(x)), ...z.fraglich], nicht: [...e.nicht, ...z.nicht], bericht: { ...e.bericht, nachgelesen: offen.length - z.fraglich.length } }; }
    }
  }
  return { e, stellen, roh: json };
}
/* Nur die Stellen, auf die sich etwas beruft */
const belegte = (e, stellen) => { const nr = new Set(e.punkte.flatMap(x => (x.b || []).map(b => b.s))); return Object.fromEntries(stellen.filter(x => nr.has(x.nr)).map(x => [x.nr, { art: x.art, ...(x.id ? { id: x.id } : {}), name: s(x.name).slice(0, 140), ...(x.stelle ? { stelle: x.stelle } : {}), ...(x.am ? { am: x.am } : {}) }])); };

/** Ein Paket prüfen und ablegen. s0: das Ergebnis von stand(), wenn es schon da ist. rufe({aufgabe,anweisung,eingabe,schema,projekt,aufwand,frist}) → JSON oder null
    → {status:'fehlt'|'unbekannt'|'aktuell'|'laeuft'|'ohne_ki'|'geprueft', zeile} */
export async function paketPruefen(sb, projekt, m, { paket, haus = '', neu = false, rufe, heute = heuteBerlin(), jetzt = new Date().toISOString(), s0 = null, uhr = () => Date.now(), warte = 12000 }) {
  const { B } = m, st = s0 || await stand(sb, projekt, m, { haus, heute, jetzt, ablegen: false }); if (st.fehlt) return { status: 'fehlt', fehlt: st.fehlt };
  const p = st.pakete.find(x => x.id === paket), l = st.lage, voll = l.katalog.pakete.find(x => x.id === paket), alt = st.abgelegt.get(paket) || null; if (!p) return { status: 'unbekannt' };
  if (!neu && p.status === 'aktuell') return { status: 'aktuell', zeile: alt };
  return unterSperre(sb, projekt.id, l.haus, paket, alt, B.VERSION, jetzt, async () => {
    const g = await lies(sb, projekt, m, { voll, st, rufe: geduldig(rufe, warte, uhr), heute, uhr }); if (!g) return { status: 'ohne_ki' };
    const war = werk(m).geaendert(alt?.ergebnis, g.e), frueher = (alt?.ergebnis?.anders || []).filter(x => zeit(jetzt) - zeit(x.am) < 7 * 864e5 && !war.some(y => y.r === x.r)), ergebnis = { v: 1, regeln: voll.regeln.length, ...g.e, stellen: belegte(g.e, g.stellen), anders: [...war.map(x => ({ ...x, am: jetzt })), ...frueher].slice(0, 40) };
    if (new TextEncoder().encode(JSON.stringify(ergebnis)).length > GRENZEN.groesse) throw new Error('zu_gross');
    const zeile = { spur: p.spur, ergebnis, version: B.VERSION, fehler: null, versuche: 0, geprueft_am: jetzt, laeuft_seit: null }; await lege(sb, projekt.id, l.haus, paket, zeile); return { status: 'geprueft', zeile: { haus: l.haus, paket, ...zeile }, bericht: g.e.bericht };
  });
}
/** Zuletzt, über alle Pakete. → {status:'fehlt'|'wartet'|'aktuell'|'laeuft'|'ohne_ki'|'geprueft', zeile} */
export async function gesamtPruefen(sb, projekt, m, { haus = '', neu = false, rufe, heute = heuteBerlin(), jetzt = new Date().toISOString(), s0 = null, uhr = () => Date.now(), warte = 12000 }) {
  const { B } = m, R = werk(m), st = s0 || await stand(sb, projekt, m, { haus, heute, jetzt, ablegen: false, offen: true }); if (st.fehlt) return { status: 'fehlt', fehlt: st.fehlt };
  const l = st.lage, alt = st.abgelegt.get(GESAMT) || null; if (st.gesamt.status === 'wartet') return { status: 'wartet' }; if (!neu && st.gesamt.status === 'aktuell') return { status: 'aktuell', zeile: alt };
  return unterSperre(sb, projekt.id, l.haus, GESAMT, alt, B.VERSION, jetzt, async () => {
    const g = R.sammle(st.pakete.map(p => st.abgelegt.get(p.id))), leer = !g.punkte.length && !g.fragen.length;
    const json = leer ? {} : await geduldig(rufe, warte, uhr)({ aufgabe: 'gesamt', projekt: projekt.id, anweisung: R.ANWEISUNG_GESAMT, eingabe: R.eingabeGesamt(g, kopfVon(projekt, l, heute)), schema: R.SCHEMA_GESAMT, aufwand: 'medium', laenge: 14000, frist: GRENZEN.frist }); if (!json) return { status: 'ohne_ki' };
    const zeile = { spur: st.gesamt.spur, ergebnis: { v: 1, ...R.pruefeGesamt(json, g, umfeldVon(R, l), l.ergebnisse) }, version: B.VERSION, fehler: null, versuche: 0, geprueft_am: jetzt, laeuft_seit: null }; await lege(sb, projekt.id, l.haus, GESAMT, zeile); return { status: 'geprueft', zeile: { haus: l.haus, paket: GESAMT, ...zeile } };
  });
}
/** Einen anderen Auftrag am wirklichen Haus versuchen; abgelegt wird nichts. paket: ein Paket oder «gesamt» → {paket, regeln, ergebnis, roh} */
export async function probieren(sb, projekt, m, { paket, haus = '', anweisung = '', aufwand = '', rufe, heute = heuteBerlin(), uhr = () => Date.now() }) {
  const st = await stand(sb, projekt, m, { haus, heute, ablegen: false }), R = werk(m); if (st.fehlt) return { fehlt: st.fehlt };
  if (paket === GESAMT) { const g = R.sammle(st.pakete.map(p => st.abgelegt.get(p.id)).filter(Boolean)), json = await rufe({ aufgabe: 'gesamt', projekt: projekt.id, anweisung: anweisung || R.ANWEISUNG_GESAMT, eingabe: R.eingabeGesamt(g, kopfVon(projekt, st.lage, heute)), schema: R.SCHEMA_GESAMT, aufwand: aufwand || 'medium', laenge: 14000, frist: GRENZEN.frist }); return { paket, punkte: g.punkte.length, fragen: g.fragen.length, ergebnis: json && R.pruefeGesamt(json, g, umfeldVon(R, st.lage), st.lage.ergebnisse), roh: json }; }
  const voll = st.lage.katalog.pakete.find(x => x.id === paket); if (!voll) return { unbekannt: paket }; const g = await lies(sb, projekt, m, { voll, st, rufe, heute, uhr, auftrag: { anweisung, aufwand } }); return g ? { paket, regeln: voll.regeln.map(r => [r.n, r.ref]), ergebnis: { ...g.e, stellen: belegte(g.e, g.stellen) }, roh: g.roh } : { ohne_ki: true };
}

/** Im Hintergrund: ein Projekt, bei dem etwas nicht mehr stimmt, höchstens vier Pakete zugleich. Vorher ein billiger Blick, ob sich seit dem letzten Mal
    überhaupt etwas geändert hat. → {projekt, geprueft, offen} oder null, wenn nichts zu tun war */
export async function nachpruefen(sb, projekte, m, { rufe, heute = heuteBerlin(), jetzt = new Date().toISOString(), probe = false, warte } = {}) {
  const gesetze = muss(await sb.from('office_vorschriften').select('id,land,gilt_ab,stand,teile_anzahl').limit(1000), 'vorschriften'), je = new Map(), rechtVon = async land => { if (!je.has(land)) je.set(land, await rechtStand(m, gesetze, land)); return je.get(land); };
  for (const p of projekte) {
    const [v, a, t] = await Promise.all([sb.from(TABELLE).select('ergebnis,geprueft_am').eq('project_id', p.id).eq('paket', VORAB).order('geprueft_am', { ascending: false }).limit(20), sb.from('office_projekt_angaben').select('schluessel,updated_at').eq('project_id', p.id).in('schluessel', ['ort', 'haus', 'haus_gelesen', 'haus_modell', 'aufgabe', 'baurecht']),
      sb.from('minds_work_source_text_receipts').select('created_at').eq('project_id', p.id).order('created_at', { ascending: false }).limit(1)]).then(l => l.map((r, i) => muss(r, ['vorab', 'angaben', 'neu'][i])));
    if (!a.some(x => x.schluessel === 'haus_gelesen' || x.schluessel === 'haus')) continue;
    // Im Hintergrund zählt das Haus, das auch die Seite zuerst zeigt; ein anderes desselben Projekts liest das Office, wenn es jemand öffnet.
    const z = v.find(x => x.ergebnis?.vorgabe) || null, e = z?.ergebnis || {}, am = zeit(z?.geprueft_am), neu = Math.max(zeit(t[0]?.created_at), ...a.map(x => zeit(x.updated_at)));
    if (am && neu <= am && !(e.dran && zeit(e.dran) <= zeit(jetzt)) && (!!e.fehlt || e.recht === await rechtVon(e.land))) continue;
    const st = await stand(sb, p, m, { heute, jetzt, ablegen: !probe }); if (st.fehlt) { if (!probe) await lege(sb, p.id, st.haus || '', VORAB, { spur: 'fehlt', ergebnis: { v: 1, fehlt: st.fehlt, vorgabe: true, pakete: [], nicht: [], anzahl: 0 }, version: m.B.VERSION, fehler: null, versuche: 0, geprueft_am: jetzt, laeuft_seit: null }); continue; }
    const dran = st.pakete.filter(x => !x.ruht).slice(0, GRENZEN.jeLauf), zuletzt = !dran.length && !probe && ['haus', 'unterlagen'].includes(st.gesamt.status) && !st.gesamt.ruht;
    if ((dran.length && !probe || zuletzt) && await aufwand24h(sb, jetzt) >= GRENZEN.aufwand24h) return { projekt: p.number, geprueft: [], offen: st.pakete.filter(x => x.status !== 'aktuell').length, grenze: true, fehler: [] };
    if (zuletzt) { const r = await gesamtPruefen(sb, p, m, { haus: st.haus, rufe, heute, jetzt, s0: st, warte }).catch(f => ({ fehler: s(f?.message).slice(0, 80) })); return { projekt: p.number, geprueft: [GESAMT + ' ' + (r.status || r.fehler)], offen: 0, fehler: r.fehler ? [r.fehler] : [] }; }
    if (!dran.length || probe) { if (probe) return { projekt: p.number, offen: st.pakete.filter(x => x.status !== 'aktuell').length, pakete: st.pakete.map(x => ({ id: x.id, status: x.status, regeln: x.regeln })) }; continue; }
    const r = await Promise.allSettled(dran.map(x => paketPruefen(sb, p, m, { paket: x.id, haus: st.haus, rufe, heute, jetzt, s0: st, warte })));
    return { projekt: p.number, geprueft: r.map((x, i) => dran[i].id + ' ' + (x.status === 'fulfilled' ? x.value.status : s(x.reason?.message).slice(0, 60))), offen: st.pakete.filter(x => x.status !== 'aktuell').length - r.filter(x => x.status === 'fulfilled' && x.value.status === 'geprueft').length, fehler: r.filter(x => x.status === 'rejected').map(x => s(x.reason?.message).slice(0, 80)) };
  }
  return null;
}
