// TBA Office · Entscheidungen der Gerichte zu einem Artikel oder zu Worten (25.12.2026, Claude). Zwei amtliche Quellen, die ihre Nutzung durch Programme erlauben:
//   Bayern  BAYERN.RECHT (www.gesetze-bayern.de): Verwaltungsgerichtshof und Verwaltungsgerichte; die Suche der Seite, mit dem Feld «Norm»
//   Bund    Rechtsinformationen des Bundes (testphase.rechtsinformationen.bund.de/v1): Bundesverwaltungsgericht und Bundesgerichtshof
// Das Office zeigt Gericht, Art, Tag, Aktenzeichen, Überschrift und den Link zur amtlichen Seite; vom Bund auch den amtlichen Leitsatz. Die Leitsätze in
// BAYERN.RECHT sind zum Teil von der Redaktion und bleiben dort. Rein: hol(url, {method, body, headers}) → {status, text, cookies, ziel} kommt vom Aufrufer.
export const VERSION = 'urteile-1';
export const GRENZEN = Object.freeze({ treffer: 10, zeigen: 6, seiten: 3, genug: 8, worte: 120, auszug: 420, leitsatz: 1600 });
export const BY = 'https://www.gesetze-bayern.de', BUND = 'https://testphase.rechtsinformationen.bund.de';
const s = (t, n = 4000) => String(t ?? '').replace(/\s+/gu, ' ').trim().slice(0, n);
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', ndash: '–', sect: '§' };
const entzeichnet = t => String(t || '').replace(/&#x([0-9a-f]+);/gi, (m, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (m, x) => String.fromCodePoint(Number(x))).replace(/&([a-z]+);/gi, (m, x) => ZEICHEN[x] ?? m);
const glatt = (t, n) => s(entzeichnet(String(t || '').replace(/<[^>]+>/g, '')), n);
const deutsch = i => /^\d{4}-\d\d-\d\d$/.test(i || '') ? i.slice(8) + '.' + i.slice(5, 7) + '.' + i.slice(0, 4) : '', iso = d => { const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s(d)); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
const GERICHT = { 'VGH München': 'Bayerischer Verwaltungsgerichtshof', BVerwG: 'Bundesverwaltungsgericht', BGH: 'Bundesgerichtshof', BVerfG: 'Bundesverfassungsgericht' };

/** Die Trefferliste von BAYERN.RECHT. → {anzahl, treffer: [{gericht, art, datum, az, titel, url, auszug}]}; null: Das ist keine Trefferliste. */
export function ausTreffern(html) {
  const t = String(html || ''), kopf = /id="readable">([\s\S]*?)<\/p>/.exec(t); if (!kopf) return /Gerichtsentscheidungen \(0\)/.test(glatt(t, 200000)) ? { anzahl: 0, treffer: [] } : null;
  const treffer = [];
  for (const [, x] of t.matchAll(/<li class="hitlistItem">([\s\S]*?)<\/li>/g)) {
    const url = /href="(\/Content\/Document\/Y-300-Z-[\w-]+)/.exec(x)?.[1], titel = glatt((/hltitel">([\s\S]*?)<\/p>/.exec(x) || [])[1], 600), unter = glatt((/hlSubTitel">([\s\S]*?)<\/p>/.exec(x) || [])[1]), m = /^(\S+(?: \S+)?) vom (\d{1,2}\.\d{1,2}\.\d{4})(?:\s*[–-]\s*(.*))?$/.exec(unter);
    if (!url || !m) continue;
    const g = /^([^:]{2,60}): ([\s\S]+)$/.exec(titel);
    treffer.push({ gericht: g ? g[1] : '', art: m[1], datum: iso(m[2]), az: s(m[3], 60).replace(/ ,/g, ','), titel: kuerze(g ? g[2] : titel), url: BY + url, auszug: glatt((/hlSnippet">([\s\S]*?)<\/p>/.exec(x) || [])[1], GRENZEN.auszug) });
  }
  const n = /^([\d.]+) Treffer/.exec(glatt(kopf[1])); return { anzahl: n ? Number(n[1].replace(/\./g, '')) : treffer.length, treffer };
}
// Manche Überschriften sind eine Kette von Schlagworten: die ersten genügen.
const kuerze = t => { if (t.length <= 170) return t; const l = t.split(', '); let r = l[0]; for (const x of l.slice(1)) { if (r.length + x.length > 160) break; r += ', ' + x; } return (r.length > 170 ? r.slice(0, 168).replace(/\s+\S*$/, '') : r) + ' …'; };

/* Worum es in einem Artikel geht, aus seiner Überschrift: «Abstandsflächen, Abstände» → [abstandsflach, abstand]. Wörter, die in jeder zweiten Überschrift
   stehen, sagen nichts. Nennt eine Entscheidung die Sache im Titel, geht sie den übrigen vor, die den Artikel nur am Rande anführen. */
const falte = t => s(t).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), LEER = /^(allgemein|anforderung|anlage|anwend\w*|baulich|begriff\w*|besonder|bestimmung|ermachtigung|gebaude|genehmigung|grundstuck|innerhalb|massnahm|notwendig|pflicht|regelung|sonstig|uberleitung\w*|verfahren|verordnungsermachtigung|vertragstypisch|voraussetzung|vorhaben|\w*vorschrift|zulassig(keit)?|zusammenhang)(en|er|es|e|n|s)?$/;
export const sache = titel => [...new Set(falte(titel).split(/[^a-z]+/).filter(w => w.length > 5 && !LEER.test(w)).map(w => w.replace(/(ern|en|er|es|e|n|s)$/, '')))];
const nenntSache = (titel, worte) => { const t = falte(titel); return worte.some(w => t.includes(w)); };

const marke = h => /__RequestVerificationToken" type="hidden" value="([^"]+)"/.exec(h || '')?.[1] || '';
/** Bayern. a: {norm: 'BayBO Art. 6', worte, von: '2025-01-01', vgh: true, sache: ['abstand']} → {anzahl, treffer, weitere}. Mit sache liest es bis zu drei Seiten der Liste. */
export async function bayern(a, hol) {
  const felder = new URLSearchParams(), start = await hol(BY + '/', {}), t = marke(start.text); if (start.status !== 200 || !t) throw Error('bayern_nicht_erreichbar');
  if (a.norm) felder.set('SearchFields.Norm', a.norm); if (a.worte) felder.set('SearchFields.Content', a.worte); if (a.von) felder.set('SearchFields.DatumVon', deutsch(a.von)); felder.set('__RequestVerificationToken', t);
  let r = await hol(BY + '/Search', { method: 'POST', body: felder.toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  let alle = ausTreffern(r.text); if (!alle) throw Error('bayern_unlesbar'); if (!alle.anzahl) return alle;
  const weiter = async l => {
    if (!a.sache?.length) return l;
    for (let n = 2; n <= GRENZEN.seiten && l.treffer.length < l.anzahl; n++) { const x = ausTreffern((await hol(BY + '/Search/Page/' + n, {})).text), da = new Set(l.treffer.map(t => t.url)), neu = (x?.treffer || []).filter(t => !da.has(t.url)); if (!neu.length) break; l.treffer.push(...neu); }
    for (const t of l.treffer) t.kern = nenntSache(t.titel, a.sache); return l;
  };
  // Worte finden auch Vorschriften: nur die Entscheidungen. Und zuerst die des Verwaltungsgerichtshofs, wenn es welche gibt
  if (!a.norm) { r = await hol(BY + '/Search/Filter/DOKTYP/rspr', {}); alle = ausTreffern(r.text); if (!alle) throw Error('bayern_unlesbar'); }
  if (!a.vgh || !alle.anzahl) return await weiter(alle);
  if (/LEVEL1RSPRTREENODE\/Verwaltungsgerichtsbarkeit"/.test(r.text)) { await hol(BY + '/Search/Filter/LEVEL1RSPRTREENODE/Verwaltungsgerichtsbarkeit', {}); const v = ausTreffern((await hol(BY + '/Search/Filter/LEVEL2RSPRTREENODE/' + encodeURIComponent('VGH München') + '/Verwaltungsgerichtsbarkeit', {})).text); if (v?.treffer.length) return { ...await weiter(v), weitere: alle.anzahl - v.anzahl }; }
  return await weiter(alle);
}

/** Bund. a: {norm: '§ 34 BauGB', worte, gericht: 'BVerwG'|'BGH', von}. «§ 34» und «BauGB» getrennt, damit auch «§ 34 Abs. 1 Satz 1 BauGB» dabei ist. */
export async function bund(a, hol) {
  const n = /^(§ \d+[a-z]*) (\S+)$/.exec(a.norm || ''), q = new URLSearchParams({ size: '30' }), wort = [n ? '"' + n[1] + '" ' + n[2] : '', a.worte || ''].filter(Boolean).join(' '), nennt = n && new RegExp(n[1].replace(' ', '\\s*') + '(?![\\da-z])[^§;]{0,60}' + n[2] + '|' + n[2] + '[^§;]{0,12}' + n[1].replace(' ', '\\s*') + '(?![\\da-z])', 'i'); q.set('searchTerm', wort); if (a.gericht) q.set('court', a.gericht); if (a.von) q.set('dateFrom', a.von);
  const r = await hol(BUND + '/v1/rechtsprechung?' + q, { headers: { accept: 'application/json' } }); if (r.status !== 200) throw Error('bund_' + r.status);
  const j = JSON.parse(r.text), l = Array.isArray(j.member) ? j.member : []; if (!Array.isArray(j.member)) throw Error('bund_unlesbar');
  const treffer = l.map(m => {
    const i = m.item || m, nr = s(i.documentNumber || i.dokumentNummer, 40), titel = s(i.titleLine || i.titelzeile, 400), stellen = (m.textMatches || []).map(x => ({ wo: x.name, t: glatt(x.text, GRENZEN.auszug) }));
    // Steht die Norm in der Überschrift oder im Leitsatz, geht es um sie; in den Gründen ist sie oft nur ein Zitat.
    const kern = !!nennt && (nennt.test(titel) || stellen.some(x => /guiding|leitsatz/i.test(x.wo) && nennt.test(x.t)));
    return { gericht: s(i.courtName || i.gericht || i.courtType, 60), art: s(i.documentType || i.dokumenttyp, 40), datum: s(i.decisionDate || i.datum, 10), az: s([].concat(i.fileNumbers || i.aktenzeichenListe || [])[0], 60), titel: kuerze(titel.replace(/^\(([\s\S]*)\)$/, '$1')), url: BUND + '/gerichtsentscheidungen/' + nr, nr, auszug: stellen.find(x => !/title|titel/i.test(x.wo))?.t || '', kern };
  }).filter(x => /^[A-Z]{4}\d{6,14}$/.test(x.nr) && x.titel && x.datum);
  return { anzahl: Number(j.totalItems) || treffer.length, treffer };
}
/* «1. … überholt. 34 2. …», «… nichtig.22», «… kann. 19 Zu den …»: Die Zahl hinter jedem Satz ist die Randnummer der Gründe. → jeder Leitsatz in einer
   Zeile, mit «(Rn. 34)». Hinter «Abs.», «Nr.» oder «S.» steht keine Randnummer, und «1.500» ist keine. */
const ABKUERZUNG = /(?:^|[^\p{L}])(?:Abs|Nrn?|Art|S|Rn|Rz|Tz|Buchst|Anm|vgl|Bd|Az|Ziff|Kap|Anl|Alt|Hs|Halbs|ff?|Fn|Rs|[a-z]|[IVX]+)$/u;
export function leitsatzText(t) {
  const x = glatt(t, 6000).replace(/([.!?][)“"»]?)( ?)(\d{1,3})(?=(\s*$)|\s+(\d{1,2}\. [A-ZÄÖÜ§„])|\s+[A-ZÄÖÜ„][a-zäöüß])/gu, (m, punkt, luecke, zahl, ende, naechster, stelle, alles) => {
    const davor = alles.slice(0, stelle), sicher = ende !== undefined || !!naechster;
    return ABKUERZUNG.test(davor) || /\d$/.test(davor) && !(luecke && sicher) ? m : punkt + ' (Rn. ' + zahl + ')';
  }).replace(/(\(Rn\. \d{1,3}\)) (?=\S)/g, '$1\n');
  return x.length > GRENZEN.leitsatz ? x.slice(0, GRENZEN.leitsatz).replace(/\s+\S*$/, '') + ' …' : x;
}
/** Der amtliche Leitsatz einer Entscheidung des Bundes, sonst ''. Die meisten Beschlüsse haben keinen. */
export async function leitsatz(nr, hol) {
  try { const r = await hol(BUND + '/v1/rechtsprechung/' + nr, { headers: { accept: 'application/json' } }), j = r.status === 200 ? JSON.parse(r.text) : {}; return leitsatzText(j.leitsatz || j.guidingPrinciple || ''); } catch { return ''; }
}

// ---------- Eine Anfrage, beide Quellen ----------
/* Welches Bundesgericht zu welchem Gesetz spricht: über Verträge, Nachbarn und Wohnungseigentum der Bundesgerichtshof, sonst das Bundesverwaltungsgericht. */
const ZIVIL = new Set(['bund-bgb', 'bund-hoai', 'bund-weg', 'bund-erbbaurg', 'bund-gwb', 'bund-vgv', 'bund-woflv']);
const NORM = /^([a-z]{2,4}-[a-z0-9]{2,24}):(\d{1,4}[a-z]{0,2})$/;
/** Prüft und ordnet eine Anfrage. a: {norm: 'by-baybo:6', worte, neu, alle}; gesetze: [{id, land, kuerzel, einheit}] (vorschriften-verweis.js). Wirft bei Unsinn. */
export function anfrageAus(a, gesetze) {
  const worte = s(s(a?.worte).replace(/[<>{}\\]/g, ''), GRENZEN.worte), m = NORM.exec(s(a?.norm, 60)), g = m ? gesetze.find(x => x.id === m[1]) : null;
  if (s(a?.norm) && !g) throw Error('norm_unbekannt'); if (!g && worte.length < 3 && a?.neu !== true) throw Error('anfrage_leer');
  return { ...(g ? { v: g.id, s: m[2], land: g.land, stelle: g.einheit + ' ' + m[2] + ' ' + g.kuerzel, nachBy: g.kuerzel + ' ' + g.einheit + ' ' + m[2] } : {}), worte, neu: !g && a?.neu === true, alle: a?.alle === true };
}
export const schluesselVon = q => [VERSION, q.neu ? 'neu' : q.v ? q.v + ':' + q.s : '', q.worte.toLowerCase(), q.alle ? 'alle' : ''].join('|').slice(0, 300);
const nachTag = (x, y) => x.datum < y.datum ? 1 : x.datum > y.datum ? -1 : 0, geordnet = (x, y) => (y.kern ? 1 : 0) - (x.kern ? 1 : 0) || nachTag(x, y), vor = (heute, tage) => new Date(Date.parse(heute + 'T12:00:00Z') - tage * 864e5).toISOString().slice(0, 10);
/** Fragt beide Quellen. → [{quelle, name, anzahl, weitere, seit, treffer, fehler}]; eine Quelle, die nicht antwortet, trägt fehler und stört die andere nicht. */
export async function entscheidungen(q, { hol, heute }) {
  let l = []; const by = !q.v || q.land === 'BY' || q.land === 'BUND', bu = !q.v || q.land === 'BUND', zivil = !!q.v && ZIVIL.has(q.v);
  if (by) l.push(['bayern', 'Bayerischer Verwaltungsgerichtshof', async () => {
    const a = { norm: q.nachBy || '', worte: q.neu ? 'Baugenehmigung' : q.worte, vgh: !q.alle && !zivil, sache: q.sache || [] }; let r, seit = '';
    // Zu einem Artikel zuerst drei Jahre; steht dort wenig, alles seit 2008 (seither hat die Bayerische Bauordnung ihre Nummern). Mit einem Tag ordnet die
    // Quelle nach dem Datum. Zu Worten entscheidet sie, was passt.
    for (const von of q.neu ? [vor(heute, 120)] : q.v ? [vor(heute, 1100), '2008-01-01'] : ['']) { seit = von === '2008-01-01' ? '' : von; r = await bayern({ ...a, von }, hol()); if (r.anzahl >= GRENZEN.genug) break; }
    // Zu diesem Artikel nichts: dann zum ganzen Gesetz, wenn es ein kleines ist; das steht dabei.
    if (!r.anzahl && q.v && q.land === 'BY' && !/^by-(baybo|dschg)$/.test(q.v)) { const g = await bayern({ ...a, norm: q.nachBy.replace(/ (?:§|Art\.) .*$/, ''), von: '' }, hol()); if (g.anzahl) { r = { ...g, ganz: true }; seit = ''; } }
    if (q.v || q.neu) r.treffer.sort(geordnet); return { ...r, seit };
  }]);
  // Zu Worten beide Bundesgerichte: Über den Überbau entscheidet das eine, über die Rücksichtnahme das andere.
  if (bu) for (const gericht of q.v ? [zivil ? 'BGH' : 'BVerwG'] : q.neu ? ['BVerwG'] : ['BVerwG', 'BGH']) l.push(['bund', GERICHT[gericht], async () => {
    const seit = q.neu ? vor(heute, 400) : vor(heute, 3650), r = await bund({ norm: q.stelle || '', worte: q.neu ? 'Baugenehmigung' : q.worte, gericht, von: seit }, hol());
    // Zu einem Artikel zuerst, was ihn oder seine Sache in Überschrift oder Leitsatz nennt; darin und sonst das Neueste zuerst. Zu Worten bleibt die
    // Reihenfolge der Quelle. Der 4. Senat des Bundesverwaltungsgerichts entscheidet über Bauplanung und Baugenehmigung: er geht den anderen vor.
    const bausenat = x => gericht === 'BVerwG' && /^4 /.test(x.az);
    if (q.neu) r.treffer = r.treffer.filter(bausenat); if (q.sache?.length) for (const x of r.treffer) x.kern ||= nenntSache(x.titel, q.sache);
    if (q.v || q.neu) r.treffer.sort((x, y) => (y.kern ? 1 : 0) - (x.kern ? 1 : 0) || bausenat(y) - bausenat(x) || nachTag(x, y));
    const h = hol(); r.treffer = await Promise.all(r.treffer.slice(0, GRENZEN.treffer).map(async x => ({ ...x, leitsatz: await leitsatz(x.nr, h) }))); return { seit, ...r };
  }]);
  // Über Verträge und Nachbarn spricht zuerst der Bundesgerichtshof, über das Baurecht das Gericht, das hier entscheidet.
  if (zivil) l = [...l.filter(x => x[0] === 'bund'), ...l.filter(x => x[0] !== 'bund')];
  return await Promise.all(l.map(async ([quelle, name, f]) => { try { const r = await f(); return { quelle, name: quelle === 'bayern' && r.treffer.some(x => x.gericht !== 'VGH München') ? 'Bayerische Gerichte' : name, anzahl: r.anzahl, weitere: r.weitere || 0, seit: r.seit || '', ...(r.ganz ? { ganz: true } : {}), treffer: r.treffer.slice(0, GRENZEN.treffer).map(({ kern, nr, ...x }) => Object.fromEntries(Object.entries(x).filter(([, w]) => w !== ''))) }; } catch (e) { return { quelle, name, anzahl: 0, weitere: 0, seit: '', treffer: [], fehler: s(e?.message, 80) || 'nicht_erreichbar' }; } }));
}
/** Für Assistent und Connector: kurz, mit Aktenzeichen und Link. */
export const kurzfassung = (q, l) => ({ status: l.some(x => x.treffer.length) ? 'ok' : l.every(x => x.fehler) ? 'nicht_verfuegbar' : 'nichts_gefunden', zu: q.stelle || q.worte || 'neueste Entscheidungen zum Baurecht',
  gerichte: l.map(x => ({ gericht: x.name, gefunden: x.anzahl, ...(x.seit ? { seit: deutsch(x.seit) } : {}), ...(x.fehler ? { hinweis: 'gerade nicht erreichbar' } : x.ganz ? { hinweis: 'Zu diesem Paragrafen selbst nichts; diese Entscheidungen betreffen dieselbe Verordnung.' } : {}), entscheidungen: x.treffer.slice(0, GRENZEN.zeigen).map(t => ({ gericht: GERICHT[t.gericht] || t.gericht, was: t.art + ' vom ' + deutsch(t.datum), aktenzeichen: t.az, worum: t.titel, ...(t.leitsatz ? { leitsatz: t.leitsatz } : {}), link: t.url })) })),
  hinweis: 'Eine Entscheidung gilt für ihren Fall und kann überholt sein. Nur nennen, was hier steht, mit Aktenzeichen, Datum und Link; den Inhalt nicht aus dem Gedächtnis ergänzen.' });
/** Der Weg von Assistent und Connector: dieselbe Funktion wie die Seite, mit der Anmeldung der Person. z: {url, key, authorization, holen} → kurzfassung oder null */
export async function nachfragen(anfrage, z) {
  try {
    const r = await (z.holen || fetch)(z.url + '/functions/v1/office-rechtsprechung', { method: 'POST', headers: { 'content-type': 'application/json', authorization: z.authorization, apikey: z.key }, body: JSON.stringify(anfrage), signal: AbortSignal.timeout(28000) });
    if (!r.ok) return null; const j = await r.json(); return kurzfassung({ stelle: j.stelle, worte: anfrage.worte }, j.quellen || []);
  } catch { return null; }
}
