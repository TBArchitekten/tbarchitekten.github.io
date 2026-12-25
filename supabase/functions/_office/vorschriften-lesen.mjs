// TBA Office · Vorschriften für den Assistenten und den Claude-Connector (25.12.2026, Claude). Beide sollen das Recht nicht aus dem Gedächtnis sagen: Sie
// bekommen dieselben Sätze wie die Seite «Vorschriften», jeder am geltenden Wortlaut geprüft (vorschriften-kern.js), dazu Fundstelle, Fassung und auf Wunsch
// den Wortlaut selbst. Land und Gebäudeklasse kommen aus dem Projekt. Gelesen wird mit der Sitzung der Person. Nur lesen, ohne KI.
//   frage      ein Thema oder Worte («Rettungswege», «Höhe Geländer») oder Fundstellen («Art. 6 Abs. 5 BayBO»); leer: die Liste der Themen
//   land       BY, BW, «Hessen» …; ohne Angabe das des Projekts, sonst Bayern (und das steht in der Antwort)
//   vergleich  Bayern und Baden-Württemberg nebeneinander
// Für Nordrhein-Westfalen, Brandenburg und Sachsen gibt es keine Kurzfassungen: Dort kommen die Paragrafen zum Thema im Wortlaut (vorschriften-laender.js).
// Richtlinien und Technische Baubestimmungen (M-LAR, M-LüAR, BayTB …) stehen genauso da; «gilt» sagt dazu, was sie im Land gelten (vorschriften-laender.js, rolle).
// Muster der Bauministerkonferenz gelten nirgends: Sie kommen nur, wenn jemand sie nennt oder das Office die Vorschrift des Landes nicht im Wortlaut hat.
// Fragt jemand, was sich ändert («Was ändert sich 2027?», «Novelle BauGB»), bekommt er die beschlossenen Änderungen, alt und neu, statt eines Themas.
export const VERSION = 'vorschriften-lesen-1';
export const GRENZEN = Object.freeze({ aenderungen: 60, themen: 3, regeln: 24, stellen: 3, fundstellen: 8, wortlaut: 7000, paragrafen: 3, auszug: 2600 });
export const SEITE = 'https://tbarchitekten.github.io/vorschriften.html';
const LAND = Object.freeze({ BY: 'Bayern', BW: 'Baden-Württemberg', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' });
const HINWEIS = 'Kurzfassungen für den Entwurf. Verbindlich ist der Wortlaut; Bebauungsplan und Satzungen der Gemeinde stehen hier nicht.';
const s = (t, n = 4000) => String(t ?? '').replace(/\s+/gu, ' ').trim().slice(0, n);
const muss = (r, was) => { if (r?.error) throw new Error('lesen_' + was); return r?.data; };
const glatt = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
// Länder, für die vorschriften-themen.js Sätze hat
const SAETZE = new Set(['BY', 'BW']);
const LAND_KURZ = Object.freeze({ nrw: 'NW', bawu: 'BW', bawue: 'BW', meckpomm: 'MV' });
/** «Bayern», «BW», «baden württemberg», «NRW» → Kürzel, sonst ''. */
export function landVon(t) { const g = glatt(t); return g ? LAND_KURZ[g] || Object.entries(LAND).find(([k, n]) => k.toLowerCase() === g || glatt(n) === g)?.[0] || '' : ''; }
const tagDavor = t => new Date(Date.parse(t + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
const heuteInBerlin = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
const ohneLeeres = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && !v.length)));

/** Land und Gebäudeklasse eines Projekts, wie auf der Seite: Angaben, Projektstartvermerk, Machbarkeit. */
export async function lageVon(sb, pid, K) {
  const leise = async q => { try { const r = await q; return r.error ? null : r.data; } catch { return null; } };
  const [ort, dok, mb] = await Promise.all([
    leise(sb.from('office_projekt_angaben').select('wert').eq('project_id', pid).eq('schluessel', 'ort').maybeSingle()),
    leise(sb.from('office_projektdokumente').select('id').eq('project_id', pid).eq('art', 'projektstartvermerk').limit(5)),
    leise(sb.from('office_machbarkeiten').select('ort:state->ort,belege:state->belege').eq('project_id', pid).eq('archiviert', false).order('updated_at', { ascending: false }).limit(1))]);
  const z = dok?.length ? await leise(sb.from('office_projektdokument_zeilen').select('daten').in('dokument_id', dok.map(d => d.id)).eq('daten->>code', 'P-GKL').limit(3)) : null, erste = (l, f) => (l || []).map(f).find(Boolean) || 0;
  return { land: landVon(ort?.wert?.land || mb?.[0]?.ort?.land), gk: erste(z, x => K.klasseAus(x.daten?.festlegung)) || erste(Array.isArray(mb?.[0]?.belege) ? mb[0].belege : [], b => K.klasseAus(b?.satz)) };
}

/** @param {any} sb @param {{frage?:string,land?:string,gebaeudeklasse?:number|string,vergleich?:boolean}} a @param {{K:any,heute?:string,projekt?:{id:string,name:string}|null}} o */
export async function vorschriftenLesen(sb, a, { K, L = globalThis.TBA_VORSCHRIFTEN_LAENDER, heute = heuteInBerlin(), projekt = null }) {
  const frage = s(a?.frage, 200), lage = projekt ? await lageVon(sb, projekt.id, K) : { land: '', gk: 0 }, gewollt = landVon(a?.land), vergleich = a?.vergleich === true;
  if (s(a?.land) && !gewollt) return { status: 'land_unbekannt', hinweis: 'Das Land bitte als Name oder Kürzel nennen, zum Beispiel «Bayern» oder «BW».' };
  const land = gewollt || lage.land || 'BY', gk = Number(/[1-5]/.exec(s(a?.gebaeudeklasse))?.[0]) || lage.gk || 0, laender = vergleich ? ['BUND', 'BY', 'BW'] : K.laender(land);
  const koepfe = muss(await sb.from('office_vorschriften').select('id,land,kuerzel,titel,einheit,url,muster,gilt_ab,stand,angekuendigt,fassungen,teile_anzahl,geprueft_am,sortierung,gruppe,fehler').order('sortierung'), 'vorschriften') || [], kopf = new Map(koepfe.filter(v => v.teile_anzahl).map(v => [v.id, K.kopf(v)])), hier = [...kopf.values()].filter(v => laender.includes(v.land));
  const antwort = ohneLeeres({ status: 'ok', projekt: projekt?.name, land: vergleich ? 'Bayern und Baden-Württemberg' : LAND[land], land_annahme: gewollt || lage.land || vergleich ? '' : 'Kein Land genannt: Bayern angenommen.', gebaeudeklasse: gk || null,
    land_hinweis: vergleich || SAETZE.has(land) ? '' : K.BAUORDNUNG[land] ? 'Für ' + LAND[land] + ' gibt es keine geprüften Kurzfassungen: Unter «paragrafen» und «fundstellen» steht der Wortlaut des Landes. Nur daraus antworten, mit Fundstelle.' : 'Für ' + LAND[land] + ' hat das Office nur das Bundesrecht und die Richtlinien der Bauministerkonferenz im Wortlaut. Das Landesrecht: ' + (L?.PORTAL[land] || K.PORTAL.sonst)[1] });
  if (!kopf.size) return { ...antwort, status: 'nicht_verfuegbar', hinweis: 'Der Wortlaut ist gerade nicht erreichbar. Nichts aus dem Gedächtnis ergänzen.' };
  const dort = !vergleich && !!L && !SAETZE.has(land), betrifft = t => laender.some(l => K.zeilen(t, l).length) || !!t.verweis?.[land] || dort && (K.BAUORDNUNG[land] ? K.zeilen(t, 'BY').length > 0 : K.mitRichtlinie(t));
  if (!frage) return { ...antwort, themen: K.GRUPPEN.map(([g, name]) => ({ gruppe: name, themen: K.THEMEN.filter(t => t.gruppe === g && betrifft(t)).map(t => t.name) })).filter(g => g.themen.length), hinweis: HINWEIS };

  // Fundstellen in der Frage: der Wortlaut. «§ 6» ohne Gesetz gilt nur, wenn die Frage aus nichts anderem besteht.
  const alle = [...kopf.values()], d = K.direkt(frage, alle.filter(v => laender.includes(v.land) || frage.toLowerCase().includes(v.kuerzel.toLowerCase())), land);
  const refs = (d ? d.v.slice(0, 6).map(v => ({ v, s: d.s, a: d.a })) : K.verweise(frage, '', alle).map(x => x[1]).filter(Boolean)).slice(0, 8), wortlaut = [];
  for (const r of refs) { if (wortlaut.length >= GRENZEN.stellen) break; const w = await stelleLesen(sb, r, { K, L, heute, kopf, land }); if (w) wortlaut.push(w); }
  if (refs.length && !wortlaut.length) return { ...antwort, status: 'stelle_nicht_gefunden', gefragt: frage, hinweis: 'Diese Stelle hat das Office nicht im Wortlaut. Nicht aus dem Gedächtnis ergänzen.' };
  if (wortlaut.length) return { ...antwort, ...(d && d.v.length > 1 ? {} : { land_annahme: undefined }), wortlaut, hinweis: HINWEIS };

  // Was sich ändert: nennt die Frage kein Thema dazu, ist das die ganze Antwort.
  const wandel = K.wandel(frage), gemeint = wandel?.rest ? K.themen(wandel.rest).filter(betrifft).slice(0, GRENZEN.themen) : [], aenderungen = wandel && (!wandel.rest || gemeint.length) ? aenderungenVon({ K, heute, koepfe: wandel.v.length ? alle.filter(v => wandel.v.includes(v.id)) : hier, themen: gemeint, projekt }) : null;
  if (aenderungen && !wandel.rest) return ohneLeeres({ ...antwort, ...aenderungen, hinweis: HINWEIS });

  const themen = (gemeint.length ? gemeint : K.themen(frage).filter(betrifft)).slice(0, GRENZEN.themen), teile = new Map();
  await Promise.all([...K.gebraucht(themen, laender)].map(async ([v, l]) => { const r = muss(await sb.from('office_vorschrift_teile').select('vorschrift_id,schluessel,nr,inhalt,gilt_ab').eq('vorschrift_id', v).is('gilt_bis', null).in('schluessel', [...l]), 'teile') || [];
    for (const x of l) teile.set(v + ' ' + x, r.find(t => t.schluessel === x) || null); }));
  const regel = z => {
    const v = kopf.get(z.v), t = teile.get(z.v + ' ' + z.s) || null, p = K.pruefe(z, teile, heute, v || ''); if (p === 'vorbei' || !v) return null;
    const stelle = K.zitat(v, t || { nr: v.einheit + ' ' + z.s }, z.a);
    if (p === 'weg' || p === 'fehlt') return { satz: stelle + ' hat sich geändert; vor einer Aussage den Wortlaut lesen.', stelle };
    const { ab, bis } = K.wann(z, v);
    return ohneLeeres({ satz: z.satz, stelle, ab: p === 'ab' || p === 'neu' ? ab === K.OFFEN ? 'beschlossen, noch nicht verkündet' : K.datum(ab) : '', bis: p === 'gilt' && bis ? bis === K.OFFEN ? 'die beschlossene neue Fassung verkündet ist' : K.datum(tagDavor(bis)) : '' });
  };
  const regeln = (t, l) => K.zeilen(t, l).filter(z => K.gkPasst(z, gk)).map(regel).filter(Boolean).slice(0, GRENZEN.regeln);
  const stellen = dort ? await Promise.all(themen.map(t => paragrafenZu(sb, t, land, { K, L, kopf }))) : [];
  const aus = themen.map((t, i) => ohneLeeres({ thema: t.name, paragrafen: stellen[i] || [], regeln: vergleich ? [] : laender.flatMap(l => regeln(t, l)), ...(vergleich ? { bund: regeln(t, 'BUND'), bayern: regeln(t, 'BY'), baden_wuerttemberg: regeln(t, 'BW') } : {}),
    nicht_im_wortlaut: s(t.verweis?.[land]?.[0] || ''), normen: t.normen || [], seite: SEITE + '?' + (projekt ? 'projekt=' + projekt.id + '&' : '') + 'themen=' + t.id }));
  // Was sonst im Wortlaut steht, ohne die Artikel, die schon genannt sind
  const da = new Set([...[...K.gebraucht(themen, laender)].flatMap(([v, l]) => [...l].map(x => v + ' ' + x)), ...stellen.flat().map(x => x.schluessel)]);for (const x of stellen.flat()) delete x.schluessel;
  const muster = L?.musterFuer(land, kopf) || new Set(), suchbar = [...kopf.values()].filter(v => vergleich ? laender.includes(v.land) && v.gruppe !== 'muster' : /\bmuster/i.test(frage) ? laender.includes(v.land) : K.hierher(v, land, muster)).map(v => v.id);
  const treffer = (muss(await sb.rpc('office_vorschriften_suchen', { p_frage: K.suchfrage(frage), p_laender: laender, p_vorschriften: suchbar, p_limit: 30 }), 'suche') || []).filter(t => !da.has(t.vorschrift_id + ' ' + t.schluessel)).slice(0, GRENZEN.fundstellen)
    .map(t => ohneLeeres({ stelle: t.nr + ' ' + (kopf.get(t.vorschrift_id)?.kuerzel || ''), titel: s(t.titel, 160), auszug: s(t.auszug, 400).replace(/[⟪⟫]/g, ''), gilt: giltVon(L, kopf.get(t.vorschrift_id), land, kopf) }));
  if (!aus.length && !treffer.length) return { ...antwort, status: 'nichts_gefunden', gefragt: frage, themen: K.THEMEN.filter(betrifft).map(t => t.name), hinweis: 'Mit einem dieser Themen oder einem Wort des Gesetzes noch einmal fragen, etwa «Umwehrung» statt «Reling».' };
  const ansage = (w, v) => { const [vorn, , ende] = K.ansage(w, heute, '', v), q = K.quelle(w, v); return vorn + (K.abWann(w, v) === K.OFFEN ? ' eine neue Fassung für ' : ' gilt eine neue Fassung: ') + v.kuerzel + ' (' + q.titel + ', ' + q.fundstelle + ')' + ende; };
  const wechsel = hier.flatMap(v => K.wechsel(v, heute).filter(w => w.themen.some(x => themen.some(t => t.id === x))).map(w => ansage(w, v) + ' Was sich hier ändert, steht unter «ab» und «bis».' + (w.tag ? ' ' + w.tag : '')));
  return ohneLeeres({ ...antwort, ...(aenderungen || {}), themen: aus, fundstellen: treffer, aenderung: wechsel, fassungen: [...new Set(aus.flatMap(t => [...(t.regeln || []), ...(t.bund || []), ...(t.bayern || []), ...(t.baden_wuerttemberg || [])]).map(r => r.stelle.split(' ').pop()))].map(k => { const v = alle.find(x => x.kuerzel === k); return v ? k + ': ' + K.fassungLang(v) : ''; }).filter(Boolean), hinweis: HINWEIS });
}

/** Die Paragrafen eines Landes ohne Sätze zur selben Sache, im Wortlaut: gefunden über die Artikel, auf denen die bayerischen Sätze beruhen. */
const verzeichnisse = new WeakMap();
async function verzeichnis(sb, v) {
  if (!verzeichnisse.has(sb)) verzeichnisse.set(sb, new Map());const m = verzeichnisse.get(sb);
  if (!m.has(v)) m.set(v, (async () => muss(await sb.from('office_vorschrift_teile').select('schluessel,nr,titel,gliederung,reihenfolge').eq('vorschrift_id', v).is('gilt_bis', null).order('reihenfolge').limit(1000), 'verzeichnis') || [])());
  return m.get(v);
}
async function paragrafenZu(sb, t, land, { K, L, kopf }) {
  const ziel = [], da = new Set();
  for (const z of K.zeilen(t, 'BY')) {
    const q = z.v + ' ' + z.s;if (da.has(q)) continue;da.add(q);
    if (K.richtlinie(z.v)) { if (kopf.has(z.v)) ziel.push({ v: z.v, s: z.s });if (ziel.length >= GRENZEN.paragrafen) break;continue; }
    const g = L.geschwister(z.v, kopf), nach = g.laender.find(x => x.land === land);if (!nach) continue;
    const paar = g.art === 'bauordnung' ? L.paar('BY', z.s, land) : undefined, dort = await verzeichnis(sb, nach.v), x = paar !== undefined ? dort.find(y => y.schluessel === paar) : K.verwandt((await verzeichnis(sb, z.v)).find(y => y.schluessel === z.s)?.titel, dort, nach.teil);
    if (x && !ziel.some(y => y.v === nach.v && y.s === x.schluessel)) ziel.push({ v: nach.v, s: x.schluessel });
    if (ziel.length >= GRENZEN.paragrafen) break;
  }
  return (await Promise.all(ziel.map(async ({ v, s: k }) => { const [x] = muss(await sb.from('office_vorschrift_teile').select('nr,titel,inhalt').eq('vorschrift_id', v).eq('schluessel', k).is('gilt_bis', null).limit(1), 'paragraf') || [], w = x ? K.text(x.inhalt || []) : '';
    return x ? ohneLeeres({ schluessel: v + ' ' + k, stelle: K.zitat(kopf.get(v), x), titel: x.titel, fassung: K.fassungLang(kopf.get(v)), gilt: giltVon(L, kopf.get(v), land, kopf), wortlaut: w.length > GRENZEN.auszug ? w.slice(0, GRENZEN.auszug) + ' …' : w, seite: SEITE + '?stelle=' + v + ':' + k }) : null; }))).filter(Boolean);
}

/** Was beschlossen, verkündet oder gerade geändert ist, je Anlass und Gesetz, mit dem bisherigen und dem neuen Satz; dazu, was zuletzt schon gewechselt hat. */
function aenderungenVon({ K, heute, koepfe, themen, projekt }) {
  const seite = x => SEITE + '?' + (projekt ? 'projekt=' + projekt.id + '&' : '') + 'aenderung=' + x, ids = new Set(koepfe.map(v => v.id)), vor = n => new Date(Date.parse(heute + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);let platz = GRENZEN.aenderungen;
  const liste = K.wasSichAendert(koepfe, heute, themen).map(e => ({ ab: e.ab === K.OFFEN ? 'beschlossen, noch nicht verkündet; gilt ab dem Tag nach der Verkündung' : K.datum(e.ab) + (heute < e.ab ? '' : ' (gilt schon)'),
    gesetze: e.gesetze.map(({ v, w, saetze }) => { const q = K.quelle(w, v), l = saetze.slice(0, platz);platz -= l.length;return ohneLeeres({ gesetz: v.kuerzel, worum: w.worum, quelle: q.titel + ', ' + q.fundstelle, link: q.url, gilt_fuer: w.tag || '', saetze: l.map(({ thema, z }) => ({ thema: thema.name, stelle: v.einheit + ' ' + z.s + (z.a ? ' Abs. ' + z.a : ''), [z.bis ? 'bisher' : 'neu']: z.satz })) }); }), seite: seite('alle:' + e.id) }));
  // Verkündet, aber noch ohne eigene Sätze
  const weitere = koepfe.flatMap(v => (v.angekuendigt || []).filter(x => !x.da && !K.WECHSEL.some(w => w.v === v.id && (K.quelle(w, v).fundstelle === x.fundstelle || w.titel === x.titel))).map(x => x.ab ? ohneLeeres({ gesetz: v.kuerzel, quelle: x.fundstelle, verkuendet_am: K.datum(x.vom), gilt_ab: K.datum(x.ab), betrifft: x.was, hinweis: 'Im Wortlaut hier noch nicht enthalten.' }) : { gesetz: v.kuerzel, quelle: x.titel + ', ' + x.fundstelle, link: x.url || '', verkuendet_am: K.datum(x.am || x.vom), hinweis: 'Im Wortlaut hier noch nicht enthalten; ab wann es gilt, steht im Gesetz.' }));
  const zuletzt = koepfe.flatMap(v => (v.fassungen || []).filter(f => f.ab >= vor(400)).map(f => ({ v, f }))).sort((a, b) => a.f.ab < b.f.ab ? 1 : -1).slice(0, 6).map(({ v, f }) => { const l = [...(f.geaendert || []), ...(f.neu || []), ...(f.entfallen || [])].map(x => x.nr || x.s);return { gesetz: v.kuerzel, [f.genau ? 'ab' : 'gelesen_am']: K.datum(f.ab), geaendert: l.slice(0, 30).join(', ') + (l.length > 30 ? ' und ' + (l.length - 30) + ' weitere' : ''), seite: seite(v.id + ':' + f.ab) }; });
  return { aenderungen: liste, weitere_verkuendet: weitere, zuletzt_geaendert: themen.length ? [] : zuletzt,
    ...(liste.length || weitere.length ? {} : { keine_aenderung: 'Dazu ist keine Änderung beschlossen, von der das Office weiß. Es vergleicht die Texte jede Nacht mit der amtlichen Quelle.' + (ids.has('bw-lbo') ? ' Nur Änderungen der LBO kommen von Hand.' : '') }) };
}

/** Was eine Richtlinie oder ein Muster im Land gilt, als Satz; '' bei einem Gesetz. Dazu, wenn auf der amtlichen Seite schon eine neue Ausgabe steht. */
const giltVon = (L, v, land, kopf) => [v && L ? L.rolleText(L.rolle(v.id, land, kopf), kopf) : '', String(v?.fehler || '').startsWith('neue_ausgabe') ? 'Auf der amtlichen Seite steht eine neue Ausgabe; der Text hier ist noch die bisherige.' : ''].filter(Boolean).join(' ');

/** Eine Stelle im Wortlaut, mit Fassung, Link und, wenn es eine frühere gibt, deren Text. null: hat das Office nicht. */
async function stelleLesen(sb, r0, { K, L, heute, kopf, land }) {
  const v = kopf.get(r0.v); if (!v) return null;let r = r0;
  const holen = async k => muss(await sb.from('office_vorschrift_teile').select('schluessel,nr,titel,inhalt,gilt_ab,gilt_bis').eq('vorschrift_id', v.id).eq('schluessel', k).order('gilt_bis', { ascending: false, nullsFirst: true }).limit(2), 'teil') || [];
  let l = await holen(r.s), t = l.find(x => !x.gilt_bis);
  // «Nr. 8.1» in Abschnitt 8, «Nr. 5» beginnt mit 5.1
  if (!t) { const y = K.finde((await verzeichnis(sb, v.id)).map(x => x.schluessel), r.s, r.a); if (!y) return null; r = { v: v.id, ...y };l = await holen(y.s);t = l.find(x => !x.gilt_bis); }
  if (!t) return null;
  const abs = r.a && K.absatz(t, r.a).length ? r.a : '', text = (x, a) => K.text(a ? K.absatz(x, a) : x.inhalt || []), voll = text(t, abs), kurz = voll.length > GRENZEN.wortlaut, alt = l.find(x => x.gilt_bis), vorher = alt ? text(alt, abs) : '';
  return ohneLeeres({ stelle: K.zitat(v, t, abs), titel: t.titel, gesetz: v.titel, fassung: K.fassungLang(v), gilt: giltVon(L, v, land, kopf), wortlaut: kurz ? voll.slice(0, GRENZEN.wortlaut) + ' …' : voll,
    gekuerzt: kurz && K.phasen(t).length > 1 ? 'Die Anlage ist länger. Eine Leistungsphase einzeln lesen: «' + K.zitat(v, t, K.phasen(t)[2]?.a || 'lph3') + '».' : kurz ? 'Der ' + K.stueckName(v) + ' ist länger. Einen Absatz einzeln lesen: «' + K.zitat(v, t, (t.inhalt || []).filter(x => x[0] === 'a' && x[1])[1]?.[1] || '2') + '».' : '', absaetze: abs ? '' : (t.inhalt || []).filter(x => x[0] === 'a' && x[1]).map(x => x[1]).join(', '),
    geaendert_am: vorher && vorher !== voll ? K.datum(t.gilt_ab) : '', vorher: vorher && vorher !== voll ? vorher.slice(0, GRENZEN.wortlaut) : '',
    aenderung: [...K.kommend(v, heute, r.s).map(x => 'Ab ' + K.datum(x.ab) + ' gilt eine neue Fassung (' + x.fundstelle + ' vom ' + K.datum(x.vom) + '); ihr Wortlaut steht hier noch nicht.'), ...K.wechsel(v, heute, r.s).map(w => { const [vorn, , ende] = K.ansage(w, heute, '', v), q = K.quelle(w, v); return vorn + (K.abWann(w, v) === K.OFFEN ? ' eine neue Fassung (' : ' gilt eine neue Fassung (') + q.titel + ', ' + q.fundstelle + ')' + ende + (w.tag ? ' ' + w.tag : ''); }),
      // Verkündet, aber noch ohne eigene Sätze: Ob dieser Paragraf betroffen ist, steht nur dort.
      ...(v.angekuendigt || []).filter(x => x.am && !x.da && !K.WECHSEL.some(w => w.v === v.id && K.quelle(w, v).fundstelle === x.fundstelle)).map(x => 'Verkündet am ' + K.datum(x.am) + ', hier noch nicht enthalten: ' + x.titel + ' (' + x.fundstelle + ', ' + x.url + '). Ob es ' + (v.einheit === 'Art.' ? 'diesen Artikel' : 'diesen Paragrafen') + ' betrifft, steht dort.')].join(' '),
    ...(K.wechsel(v, heute, r.s).length ? { kuenftig: [...new Set(K.THEMEN.flatMap(x => K.zeilen(x, v.land)).filter(z => z.v === r.v && z.s === r.s && (!abs || z.a === abs) && z.ab).map(z => z.satz))] } : {}),
    amtlich: K.amtlich(v, t), seite: SEITE + '?stelle=' + [r.v, r.s, abs].filter(Boolean).join(':') });
}
