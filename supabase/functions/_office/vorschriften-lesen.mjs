// TBA Office · Vorschriften für den Assistenten und den Claude-Connector (25.12.2026, Claude). Beide sollen das Recht nicht aus dem Gedächtnis sagen: Sie
// bekommen dieselben Sätze wie die Seite «Vorschriften», jeder am geltenden Wortlaut geprüft (vorschriften-kern.js), dazu Fundstelle, Fassung und auf Wunsch
// den Wortlaut selbst. Land und Gebäudeklasse kommen aus dem Projekt. Gelesen wird mit der Sitzung der Person. Nur lesen, ohne KI.
//   frage      ein Thema oder Worte («Rettungswege», «Höhe Geländer») oder Fundstellen («Art. 6 Abs. 5 BayBO»); leer: die Liste der Themen
//   land       BY, BW, «Hessen» …; ohne Angabe das des Projekts, sonst Bayern (und das steht in der Antwort)
//   vergleich  Bayern und Baden-Württemberg nebeneinander
//   haus       die Maße des Hauses, etwa «hoehe:9.8,geschosse:4,wohnungen:8,plan:ja» (vorschriften-pruefen.js, FELDER); ohne Angabe die aus der Frage
//              («4 Geschosse, 8 Wohnungen, oberster Fußboden 9,60 m»), sonst die des Projekts
// Kennt das Office das Haus (Angaben des Projekts oder seine Machbarkeit), steht unter «am_haus», was daraus zum gefragten Thema folgt; auf «Haus prüfen» alles.
// Nennt die Frage einen Tag («Fristen Bauantrag 11.01.2027»), stehen unter «termine» die Fristen ab diesem Tag, ausgerechnet.
// Für Nordrhein-Westfalen, Hessen, Berlin, Brandenburg, Sachsen und Mecklenburg-Vorpommern kommen die Zahlen des Landes als Sätze (vorschriften-werte.js) und die Paragrafen
// zum Thema im Wortlaut (vorschriften-laender.js).
// Richtlinien und Technische Baubestimmungen (M-LAR, M-LüAR, BayTB …) stehen genauso da; «gilt» sagt dazu, was sie im Land gelten (vorschriften-laender.js, rolle).
// Muster der Bauministerkonferenz gelten nirgends: Sie kommen nur, wenn jemand sie nennt oder das Office die Vorschrift des Landes nicht im Wortlaut hat.
// Fragt jemand, was sich ändert («Was ändert sich 2027?», «Novelle BauGB»), bekommt er die beschlossenen Änderungen, alt und neu, statt eines Themas.
// Ist das Office das Baurecht dieses Hauses schon durchgegangen (office_baurecht), steht unter «durchgegangen», was dabei herauskam: was zu klären ist, was gilt
// und was das Haus nicht betrifft; zu einem Thema nur dessen Punkte. Damit antwortet der Assistent, nicht mit der Liste aller Regeln.
import { baurechtAnsicht } from './baurecht-ansicht.mjs';
export const VERSION = 'vorschriften-lesen-2';
export const GRENZEN = Object.freeze({ punkte: 30, haus: 24, aenderungen: 60, themen: 3, regeln: 24, stellen: 3, fundstellen: 8, wortlaut: 7000, paragrafen: 3, auszug: 2600 });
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

/** Land, Gebäudeklasse und Haus eines Projekts, wie auf der Seite (P.vomProjekt): was jemand eingetragen hat, was im Modell gemessen ist, was das Office in den Unterlagen gelesen hat,
    die Machbarkeit, die anderen Angaben. haus: {werte, aus, quelle} oder null; quelle auch, wenn nur feststeht, was das Projekt zum Baurecht festhält. */
export async function lageVon(sb, pid, K, P = globalThis.TBA_VORSCHRIFTEN_PRUEFEN, L = globalThis.TBA_VORSCHRIFTEN_LAENDER) {
  const leise = async q => { try { const r = await q; return r.error ? null : r.data; } catch { return null; } };
  const [an, dok, mb] = await Promise.all([
    leise(sb.from('office_projekt_angaben').select('schluessel,wert,fundstelle').eq('project_id', pid).in('schluessel', ['ort', 'haus', 'haus_gelesen', 'haus_modell', 'aufgabe', 'baurecht'])),
    leise(sb.from('office_projektdokumente').select('id').eq('project_id', pid).eq('art', 'projektstartvermerk').limit(5)),
    leise(sb.from('office_machbarkeiten').select('id,ort:state->ort,belege:state->belege,masse:state->masse').eq('project_id', pid).eq('archiviert', false).order('updated_at', { ascending: false }).limit(1))]);
  const z = dok?.length ? await leise(sb.from('office_projektdokument_zeilen').select('daten').in('dokument_id', dok.map(d => d.id)).eq('daten->>code', 'P-GKL').limit(3)) : null, erste = (l, f) => (l || []).map(f).find(Boolean) || 0;
  const wert = k => (an || []).find(x => x.schluessel === k)?.wert || null, ort = wert('ort'), gelesen = wert('haus_gelesen'), m = mb?.[0];
  const quelle = P ? P.vomProjekt({ haus: wert('haus'), modell: wert('haus_modell'), gelesen, studie: m?.masse?.haeuser?.length ? { id: m.id, masse: m.masse } : null, aufgabe: wert('aufgabe'), baurecht: wert('baurecht'), ort: ort?.adresse }) : null, mehrere = quelle?.haeuser.length > 1;
  return { quelle, haus: quelle && Object.keys(quelle.werte).length ? { werte: quelle.werte, aus: s(P.inKuerze(quelle).aus, 600) + (mehrere ? ', ' + s(quelle.name, 60) + ' (das höchste von ' + quelle.haeuser.length + ' Häusern)' : '') } : null,
    land: landVon(ort?.land) || L?.landAus(ort?.adresse) || L?.landAus(gelesen?.ort?.adresse) || landVon(gelesen?.ort?.land) || landVon(m?.ort?.land), gk: erste(z, x => K.klasseAus(x.daten?.festlegung)) || erste(Array.isArray(m?.belege) ? m.belege : [], b => K.klasseAus(b?.satz)) };
}

/** Der Tag in einer Frage: «11.01.2027» oder «2027-01-11» → [Tag, Frage ohne ihn]. */
export function tagAus(frage) {
  const m = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(frage), d = m ? null : /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d{2})\b/.exec(frage), t = m ? m[0] : d ? d[3] + '-' + d[2].padStart(2, '0') + '-' + d[1].padStart(2, '0') : '';
  const gibt = t && !Number.isNaN(Date.parse(t + 'T12:00:00Z')) && new Date(t + 'T12:00:00Z').toISOString().slice(0, 10) === t;return gibt ? [t, s(frage.replace((m || d)[0], ' ').replace(/\b(?:am|ab|vom|zum|seit|bis)\s*(?=$|[?.!])/giu, ' ').replace(/[?.!]+\s*$/, ''))] : ['', frage];
}
// «Haus prüfen», «Prüfe den Entwurf»: gemeint ist alles, was am Haus gilt. «Was prüft das Bauamt am Gebäude?» ist etwas anderes.
const HAUS = /^(?:(?:das|dieses|unser|am|den|unseren)\s+)?(?:haus|gebäude|entwurf|projekt)$|(?:haus|gebäude|entwurf|bauordnung|projekt)[^.?!]{0,40}(?<!\p{L})prüf(?:e|en|ung)?(?!\p{L})|(?<!\p{L})prüf(?:e|en|ung)?(?!\p{L})[^.?!]{0,30}(?:haus|gebäude|entwurf|projekt)/iu;

/** @param {any} sb @param {{frage?:string,land?:string,gebaeudeklasse?:number|string,vergleich?:boolean,haus?:string|object}} a @param {{K:any,L?:any,P?:any,heute?:string,projekt?:{id:string,name:string}|null}} o */
export async function vorschriftenLesen(sb, a, { K, L = globalThis.TBA_VORSCHRIFTEN_LAENDER, P = globalThis.TBA_VORSCHRIFTEN_PRUEFEN, B = globalThis.TBA_BAURECHT, heute = heuteInBerlin(), projekt = null }) {
  const [tag, frage] = tagAus(s(a?.frage, 400)), lage = projekt ? await lageVon(sb, projekt.id, K, P) : { land: '', gk: 0, haus: null }, gewollt = landVon(a?.land), vergleich = a?.vergleich === true;
  if (s(a?.land) && !gewollt) return { status: 'land_unbekannt', hinweis: 'Das Land bitte als Name oder Kürzel nennen, zum Beispiel «Bayern» oder «BW».' };
  const land = gewollt || lage.land || 'BY', wen = land === 'SL' ? 'das Saarland' : LAND[land], rechnet = !!P, liste = P && a?.haus ? P.angabenRoh(typeof a.haus === 'string' ? P.ausText(a.haus) : a.haus) : {};
  // Stehen die Maße unter «haus» als Satz statt als Liste, gilt dasselbe.
  const satz = P && typeof a?.haus === 'string' && !Object.keys(liste).length ? P.ausWorten(s(a.haus, 400)) : null, genannt = satz ? satz.werte : liste;
  // Genannte Maße gelten für diese Frage allein, nicht zusätzlich zu denen des Projekts: Es könnte ein anderes Haus sein.
  // Stehen sie in der Frage selbst («Haus mit 5 Geschossen und 12 Wohnungen: Aufzug?»), ebenso; kennt das Office das Haus des Projekts, nur mit der Höhe
  // oder wenn es um etwas anderes geht («Restaurant mit 80 Plätzen: Sonderbau?»).
  const worte = P && !Object.keys(genannt).length ? P.ausWorten(frage) : { werte: {}, hinweise: [], allgemein: false, rest: '' }, neben = worte.werte.menge !== undefined && (worte.werte.nutzung || 'wohnen') !== (lage.haus?.werte.nutzung || 'wohnen'),
    gesagt = Object.keys(genannt).length ? genannt : ['hoehe', ...(lage.haus && !neben ? [] : ['geschosse', 'wohnungen', 'menge', 'garage', 'summe', 'groesste'])].some(k => worte.werte[k] !== undefined) ? worte.werte : {};
  const hinweise = [...(satz?.hinweise || []), ...worte.hinweise], haus = Object.keys(gesagt).length ? { werte: gesagt, aus: 'die Frage' } : lage.haus, ausHaus = rechnet && haus ? P.klasse(P.angaben(haus.werte), P.buch({ land, tag: heute })) : null;
  const gk = Number(/[1-5]/.exec(s(a?.gebaeudeklasse))?.[0]) || lage.gk || (ausHaus && ausHaus.von === ausHaus.bis && P.angaben(haus.werte).hoehe !== null ? ausHaus.von : 0), laender = vergleich ? ['BUND', 'BY', 'BW'] : K.laender(land);
  const koepfe = muss(await sb.from('office_vorschriften').select('id,land,kuerzel,titel,einheit,url,muster,gilt_ab,stand,angekuendigt,fassungen,teile_anzahl,geprueft_am,sortierung,gruppe,fehler').order('sortierung'), 'vorschriften') || [], kopf = new Map(koepfe.filter(v => v.teile_anzahl).map(v => [v.id, K.kopf(v)])), hier = [...kopf.values()].filter(v => laender.includes(v.land)), imWortlaut = kopf.has(K.BAUORDNUNG[land]);
  const antwort = ohneLeeres({ status: 'ok', projekt: projekt?.name, land: vergleich ? 'Bayern und Baden-Württemberg' : LAND[land], land_annahme: gewollt || lage.land || vergleich ? '' : 'Kein Land genannt: Bayern angenommen.', gebaeudeklasse: gk || null,
    land_hinweis: vergleich || SAETZE.has(land) ? '' : imWortlaut ? 'Für ' + wen + (rechnet ? ' stehen unter «regeln» die geprüften Zahlen des Landes, unter «paragrafen» und «fundstellen» sein Wortlaut.' : ' gibt es keine geprüften Kurzfassungen: Unter «paragrafen» und «fundstellen» steht der Wortlaut des Landes.') + ' Nur daraus antworten, mit Fundstelle.' : 'Für ' + wen + ' hat das Office nur das Bundesrecht und die Richtlinien der Bauministerkonferenz im Wortlaut. Das Landesrecht: ' + (L?.PORTAL[land] || K.PORTAL.sonst)[1] });
  if (!kopf.size) return { ...antwort, status: 'nicht_verfuegbar', hinweis: 'Der Wortlaut ist gerade nicht erreichbar. Nichts aus dem Gedächtnis ergänzen.' };
  const dort = !vergleich && !!L && !SAETZE.has(land), betrifft = t => laender.some(l => K.zeilen(t, l).length) || !!t.verweis?.[land] || dort && (imWortlaut ? K.zeilen(t, 'BY').length > 0 || rechnet && P.saetze(t.id, land).length > 0 : K.mitRichtlinie(t));
  if (!frage && !tag && !Object.keys(genannt).length) return { ...antwort, themen: K.GRUPPEN.map(([g, name]) => ({ gruppe: name, themen: K.THEMEN.filter(t => t.gruppe === g && betrifft(t)).map(t => t.name) })).filter(g => g.themen.length), hinweis: HINWEIS };

  const teile = new Map(), holen = gebraucht => Promise.all([...gebraucht].map(async ([v, l]) => {
    const offen = [...l].filter(x => !teile.has(v + ' ' + x));if (!offen.length || !kopf.has(v)) return;
    const r = muss(await sb.from('office_vorschrift_teile').select('vorschrift_id,schluessel,nr,inhalt,gilt_ab').eq('vorschrift_id', v).is('gilt_bis', null).in('schluessel', offen), 'teile') || [];
    for (const x of offen) teile.set(v + ' ' + x, r.find(t => t.schluessel === x) || null); }));
  const ort = z => { const v = kopf.get(z.v);return v ? K.zitat(v, teile.get(z.v + ' ' + z.s) || { nr: v.einheit + ' ' + z.s }, z.a) : ''; }, orte = l => [...new Set(l.map(ort).filter(Boolean))].join('; ');
  const seite = x => SEITE + '?' + (projekt ? 'projekt=' + projekt.id + '&' : '') + x;
  /* Was am Haus gilt; nur: diese Themen, null: alles. gerechnet: zu welchem Thema ein Ergebnis gehört */
  const gerechnet = new Map();
  const amHaus = async nur => {
    if (!rechnet || !haus) return null;await holen(P.gebraucht([land]));const am = /^20\d{2}-\d{2}-\d{2}$/.test(s(haus.werte.tag)) && s(haus.werte.tag) > heute ? s(haus.werte.tag) : heute, o = { land, tag: am, heute, teile, koepfe: kopf }, r = P.pruefen(haus.werte, o), passt = e => (gerechnet.set(e.id, e.thema), !nur || nur.has(e.thema)), l = r.ergebnisse.filter(passt).slice(0, GRENZEN.haus), b = P.bald(haus.werte, o, r), anders = (b?.anders || []).filter(passt);if (!l.length) return null;
    const zeile = e => ohneLeeres({ was: e.name, ergebnis: e.wert, offen: e.stand === 'offen' || null, grund: e.satz, stelle: orte(e.z) });
    return ohneLeeres({ was: haus === lage.haus ? s(lage.quelle.kurz, 160) : '', masse: P.inWorten(haus.werte), masse_aus: haus.aus, nicht_eindeutig: haus.aus === 'die Frage' ? hinweise : [], bauantrag_am: am === heute ? '' : K.datum(am), gebaeudeklasse: P.klassenText(r.klasse), ergebnisse: l.map(zeile), im_projekt_festgehalten: haus === lage.haus ? P.inKuerze(lage.quelle, nur).festgehalten || [] : [], aendert_sich: anders.length ? { ab: K.datum(b.ab), dann: anders.map(zeile) } : null, seite: seite('pruefen=' + (haus.aus === 'die Frage' ? P.alsText(haus.werte) : '1')) });
  };
  /* Was das Office mit den Unterlagen dieses Projekts schon durchgegangen ist. nur: diese Themen, null: das Wichtigste und je Bereich, was gilt */
  const durchgegangen = async nur => {
    if (!projekt || !B || haus && haus !== lage.haus || gewollt && lage.land && gewollt !== lage.land) return null; const a = await baurechtAnsicht(sb, projekt.id, { B, name: lage.quelle?.haeuser?.length > 1 ? s(lage.quelle.name, 80) : '' }); if (!a) return null;
    const vom = r => B.regelVon(r, a.land), passt = x => !nur || x.r.some(r => nur.has(vom(r)?.thema || r.split('/')[0]) || r.startsWith('rechnung/') && nur.has(gerechnet.get(r.slice(9)))), gilt = [...a.gruppen.flatMap(g => g.punkte.map(x => ({ ...x, bereich: g.name }))), ...a.spaeter.flatMap(g => g.punkte)],
      jetzt = a.jetzt.filter(passt), rest = gilt.filter(passt), bedingt = nur ? a.bedingt.filter(passt).slice(0, 12) : [], fragen = a.fragen.filter(passt).slice(0, 6), nicht = nur ? a.nicht.map(x => ({ ...x, r: x.refs.filter(r => passt({ r: [r] })) })).filter(x => x.r.length).slice(0, 8) : [];
    if (nur && !jetzt.length && !rest.length && !bedingt.length && !fragen.length && !nicht.length) return null;
    const g = new Map(); for (const z of [...jetzt, ...rest.slice(0, GRENZEN.punkte), ...bedingt].flatMap(x => x.r.map(vom)).filter(Boolean)) (g.get(z.v) || g.set(z.v, new Set()).get(z.v)).add(z.s); await holen(g);
    const stellen = r => orte(r.map(vom).filter(Boolean)), STAND = { widerspricht: 'widerspricht', offen: 'offen', eingehalten: 'eingehalten' }, PH = { LPH2: 'im Vorentwurf', LPH3: 'im Entwurf', LPH4: 'im Bauantrag', LPH5: 'in der Ausführungsplanung', LPH8: 'auf der Baustelle oder danach' };
    const punkt = (x, ganz) => ohneLeeres({ punkt: s(x.t, 160), heisst: s(x.h, 400), stand: STAND[x.st] || '', naechster_schritt: ganz ? s(x.sch, 300) : '', wer: ganz && x.wer !== 'buero' ? B.WER[x.wer] || '' : '', wann: x.ph && x.ph !== 'LPH3' ? PH[x.ph] || '' : '', beleg: (x.belege || []).slice(0, ganz ? 2 : 1).map(b => '«' + s(b.z, 160) + '»' + (b.q?.name ? ' (' + s(b.q.name, 90) + ')' : '')), stelle: stellen(x.r) });
    return ohneLeeres({ hinweis: 'Das Office ist die Regeln mit den Unterlagen dieses Projekts durchgegangen. Damit antworten, das Wichtigste zuerst: was zu klären ist, dann was gilt. Nicht aufzählen, was das Haus nicht betrifft.' + (a.fehlen ? ' ' + a.fehlen + ' Bereiche liest es noch.' : ''),
      geprueft_am: a.am ? new Date(a.am).toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' }) : '', in_einem_satz: nur ? '' : s(a.satz, 400), jetzt_klaeren: jetzt.slice(0, 8).map(x => punkt(x, true)), offene_fragen: fragen.map(f => ohneLeeres({ frage: s(f.f, 200), davon_haengt_ab: f.wv.map(w => s(w, 200)).join('; '), steht: s(f.wo, 120) })),
      gilt: nur ? rest.slice(0, GRENZEN.punkte).map(x => punkt(x, true)) : B.PAKETE.map(p => ({ bereich: p.name, punkte: rest.filter(x => x.bereich === p.name).slice(0, 6).map(x => s(x.t, 120) + ': ' + s(x.h, 220) + (x.st === 'eingehalten' ? ' (eingehalten)' : '')) })).filter(x => x.punkte.length),
      nur_wenn: bedingt.map(x => ohneLeeres({ wenn: s(x.t, 160), dann: s(x.h, 320), stelle: stellen(x.r) })), betrifft_das_haus_nicht: nicht.map(x => s(x.grund, 200)), seite: SEITE + '?projekt=' + projekt.id + '&pruefen=1' });
  };
  const termine = async () => {
    if (!rechnet || !tag) return null;await holen(P.gebraucht([land]));const o = { land, tag: heute, heute, teile, koepfe: kopf, angaben: haus?.werte || {} };
    return { hinweis: 'Ausgerechnet: Fällt das Ende auf ein Wochenende oder einen Feiertag des Landes, steht schon der nächste Werktag da.', fristen: P.FRISTEN.map(f => ({ wenn: f.name + ': ' + f.felder[0][1].replace(/^./, x => x.toLowerCase()) + ' ' + K.datum(tag), dann: P.fristen(f.id, { tag }, o).map(r => ohneLeeres({ am: K.datum(r.tag), was: r.wert, grund: r.satz, stelle: orte(r.z) })) })).filter(f => f.dann.length) };
  };
  // Das ganze Haus: «Haus prüfen», «Was gilt für unser Haus?», oder jemand beschreibt eines und fragt nach nichts Bestimmtem. Hat es eine eigene Nutzung, kommen deren Regeln dazu.
  let eigene = null;
  if (rechnet && (HAUS.test(frage) || worte.allgemein && P.genug(worte.werte) || P.meintHaus(frage) || Object.keys(genannt).length > 0 && (frage ? P.fragtAllgemein(frage) : !tag))) {
    const h = await amHaus(null);eigene = h ? P.eigeneThemen(haus.werte).map(id => K.THEMA.get(id)).filter(betrifft) : [];
    if (h && !eigene.length) return ohneLeeres({ ...antwort, durchgegangen: await durchgegangen(null), am_haus: h, hinweis: HINWEIS });
    if (!h) return { ...antwort, status: 'masse_fehlen', ...(hinweise.length ? { nicht_eindeutig: hinweise } : {}), hinweis: 'Das Office kennt die Maße dieses Hauses nicht. Es braucht mindestens die Höhe des obersten Fußbodens über dem Gelände, dazu Geschosse, Wohnungen, die größte Einheit und ob der Bebauungsplan eingehalten ist: ' + seite('pruefen=1') };
  }

  // Fundstellen in der Frage: der Wortlaut. «§ 6» ohne Gesetz gilt nur, wenn die Frage aus nichts anderem besteht.
  const alle = [...kopf.values()], d = eigene ? null : K.direkt(frage, alle.filter(v => laender.includes(v.land) || frage.toLowerCase().includes(v.kuerzel.toLowerCase())), land);
  const refs = (d ? d.v.slice(0, 6).map(v => ({ v, s: d.s, a: d.a })) : eigene ? [] : K.verweise(frage, '', alle).map(x => x[1]).filter(Boolean)).slice(0, 8), wortlaut = [];
  for (const r of refs) { if (wortlaut.length >= GRENZEN.stellen) break; const w = await stelleLesen(sb, r, { K, L, heute, kopf, land }); if (w) wortlaut.push(w); }
  if (refs.length && !wortlaut.length) return { ...antwort, status: 'stelle_nicht_gefunden', gefragt: frage, hinweis: 'Diese Stelle hat das Office nicht im Wortlaut. Nicht aus dem Gedächtnis ergänzen.' };
  if (wortlaut.length) return { ...antwort, ...(d && d.v.length > 1 ? {} : { land_annahme: undefined }), wortlaut, hinweis: HINWEIS };

  // Was sich ändert: nennt die Frage kein Thema dazu, ist das die ganze Antwort.
  const wandel = eigene ? null : K.wandel(frage), gemeint = wandel?.rest ? K.themen(wandel.rest).filter(betrifft).slice(0, GRENZEN.themen) : [], aenderungen = wandel && (!wandel.rest || gemeint.length) ? aenderungenVon({ K, heute, koepfe: wandel.v.length ? alle.filter(v => wandel.v.includes(v.id)) : hier, themen: gemeint, projekt }) : null;
  if (aenderungen && !wandel.rest) {
    const h = await amHaus(null);
    return ohneLeeres({ ...antwort, am_haus: h && { masse: h.masse, masse_aus: h.masse_aus, aendert_sich: h.aendert_sich || 'Was aus diesen Maßen folgt, ändert sich nach heutigem Stand nicht.', seite: h.seite }, ...aenderungen, hinweis: HINWEIS });
  }

  // «Reicht bei 5 Geschossen ein Treppenraum?» fragt nach dem Treppenraum, nicht nach den Geschossen.
  const sache = Object.keys(worte.werte).length && K.hatSache(worte.rest) ? worte.rest : frage;
  const themen = (eigene || (gemeint.length ? gemeint : frage ? K.themen(sache).filter(betrifft) : [K.THEMA.get('fristen')])).slice(0, GRENZEN.themen), ids = new Set(themen.map(t => t.id)), zahlen = t => rechnet && dort ? P.saetze(t.id, land) : [];
  await holen(K.gebraucht(themen, laender));{ const g = new Map();for (const z of themen.flatMap(zahlen)) (g.get(z.v) || g.set(z.v, new Set()).get(z.v)).add(z.s);await holen(g); }
  // Bayern und Baden-Württemberg nebeneinander: dazu dieselben Zahlen in allen Ländern, deren Bauordnung im Wortlaut da ist
  const reihen = vergleich && P ? (await holen(P.gebraucht()), P.vergleich({ tag: heute, heute, teile, koepfe: kopf }).flatMap(g => g.zeilen)) : [], benutzt = new Set();
  const regel = z => {
    const v = kopf.get(z.v), t = teile.get(z.v + ' ' + z.s) || null, p = K.pruefe(z, teile, heute, v || ''); if (p === 'vorbei' || !v) return null;
    const stelle = K.zitat(v, t || { nr: v.einheit + ' ' + z.s }, z.a);
    if (p === 'weg' || p === 'fehlt') return { satz: stelle + ' hat sich geändert; vor einer Aussage den Wortlaut lesen.', stelle };
    benutzt.add(z.v);const { ab, bis } = K.wann(z, v);
    return ohneLeeres({ satz: z.satz, stelle, ab: p === 'ab' || p === 'neu' ? ab === K.OFFEN ? 'beschlossen, noch nicht verkündet' : K.datum(ab) : '', bis: p === 'gilt' && bis ? bis === K.OFFEN ? 'die beschlossene neue Fassung verkündet ist' : K.datum(tagDavor(bis)) : '' });
  };
  const regeln = (t, l) => [...K.zeilen(t, l).filter(z => K.gkPasst(z, gk)), ...(l === land ? zahlen(t) : [])].map(regel).filter(Boolean).slice(0, GRENZEN.regeln);
  const stellen = dort ? await Promise.all(themen.map(t => paragrafenZu(sb, t, land, { K, L, kopf }))) : [];
  const aus = themen.map((t, i) => ohneLeeres({ thema: t.name, paragrafen: stellen[i] || [], regeln: vergleich ? [] : laender.flatMap(l => regeln(t, l)), ...(vergleich ? { bund: regeln(t, 'BUND'), bayern: regeln(t, 'BY'), baden_wuerttemberg: regeln(t, 'BW'), zahlen_der_laender: reihen.filter(z => z.thema === t.id).map(z => ({ was: z.name, ...Object.fromEntries(Object.entries(z.je).filter(([, c]) => c.stand !== 'weg' && c.stand !== 'fehlt').map(([l, c]) => [LAND[l], c.satz + ' (' + ort(c.z) + ')' + (c.dann ? '; ab ' + K.datum(c.dann.ab) + ': ' + c.dann.satz : '')])) })) } : {}),
    nicht_im_wortlaut: s(t.verweis?.[land]?.[0] || ''), normen: t.normen || [], seite: seite('themen=' + t.id) }));
  // Was sonst im Wortlaut steht, ohne die Artikel, die schon genannt sind
  const da = new Set([...[...K.gebraucht(themen, laender)].flatMap(([v, l]) => [...l].map(x => v + ' ' + x)), ...stellen.flat().map(x => x.schluessel)]);for (const x of stellen.flat()) delete x.schluessel;
  const muster = L?.musterFuer(land, kopf) || new Set(), suchbar = [...kopf.values()].filter(v => vergleich ? laender.includes(v.land) && v.gruppe !== 'muster' : /\bmuster/i.test(frage) ? laender.includes(v.land) : K.hierher(v, land, muster)).map(v => v.id);
  const treffer = eigene ? [] : (muss(await sb.rpc('office_vorschriften_suchen', { p_frage: K.suchfrage(sache || 'Fristen'), p_laender: laender, p_vorschriften: suchbar, p_limit: 30 }), 'suche') || []).filter(t => !da.has(t.vorschrift_id + ' ' + t.schluessel)).slice(0, GRENZEN.fundstellen)
    .map(t => ohneLeeres({ stelle: t.nr + ' ' + (kopf.get(t.vorschrift_id)?.kuerzel || ''), titel: s(t.titel, 160), auszug: s(t.auszug, 400).replace(/[⟪⟫]/g, ''), gilt: giltVon(L, kopf.get(t.vorschrift_id), land, kopf) }));
  if (!aus.length && !treffer.length) return { ...antwort, status: 'nichts_gefunden', gefragt: frage, themen: K.THEMEN.filter(betrifft).map(t => t.name), hinweis: 'Mit einem dieser Themen oder einem Wort des Gesetzes noch einmal fragen, etwa «Umwehrung» statt «Reling».' };
  const ansage = (w, v) => { const [vorn, , ende] = K.ansage(w, heute, '', v), q = K.quelle(w, v); return vorn + (K.abWann(w, v) === K.OFFEN ? ' eine neue Fassung für ' : ' gilt eine neue Fassung: ') + v.kuerzel + ' (' + q.titel + ', ' + q.fundstelle + ')' + ende; };
  const wechsel = hier.flatMap(v => K.wechsel(v, heute).filter(w => w.themen.some(x => themen.some(t => t.id === x))).map(w => ansage(w, v) + ' Was sich hier ändert, steht unter «ab» und «bis».' + (w.tag ? ' ' + w.tag : '')));
  const h = eigene ? await amHaus(null) : vergleich ? null : await amHaus(ids), pruefbar = rechnet && projekt && !haus && !vergleich && themen.some(t => P.hatThema(t.id));
  const durch = vergleich ? null : await durchgegangen(eigene ? null : ids);
  return ohneLeeres({ ...antwort, ...(aenderungen || {}), termine: await termine(), durchgegangen: durch, am_haus: h, am_haus_fehlt: pruefbar ? 'Die Maße des Hauses kennt das Office nicht. Unter «Vorschriften», «Prüfen» eingetragen, steht hier auch, was für dieses Haus gilt: ' + seite('pruefen=1') : '', themen: aus, fundstellen: treffer, aenderung: wechsel, fassungen: [...benutzt].map(v => kopf.get(v)).filter(Boolean).map(v => v.kuerzel + ': ' + K.fassungLang(v)), hinweis: HINWEIS });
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
    if (K.richtlinie(z.v)) { const e = L.eigeneStelle(z.v, z.s, land, kopf);if (kopf.has(e.v) && !ziel.some(y => y.v === e.v && y.s === e.s)) ziel.push(e);if (ziel.length >= GRENZEN.paragrafen) break;continue; }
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
    ...(liste.length || weitere.length ? {} : { keine_aenderung: 'Dazu ist keine Änderung beschlossen, von der das Office weiß. Es vergleicht die Texte jede Nacht mit der amtlichen Quelle.' + (koepfe.some(K.blattgesetz) ? (koepfe.some(v => K.blattgesetz(v) && v.land === 'RP') ? ' Im Gesetzblatt des Landes liest es jede Nacht die Titel; zu ' : ' Das Gesetzblatt des Landes liest es ebenfalls jede Nacht; zu ') + koepfe.filter(K.blattgesetz).map(v => v.kuerzel).join(', ') + ' ist dort nichts verkündet, was hier fehlt.' : '') + (koepfe.some(v => K.vonHand(v) && !K.blattgesetz(v)) ? ' Landesrecht, das es aus dem Gesetzblatt oder einer Broschüre hat (' + koepfe.filter(v => K.vonHand(v) && !K.blattgesetz(v)).map(v => v.kuerzel).join(', ') + '), ändert sich hier erst, wenn es eingearbeitet ist.' : '') }) };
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
    aenderung: [...K.kommend(v, heute, r.s).map(x => 'Ab ' + K.datum(x.ab) + ' gilt eine neue Fassung (' + x.fundstelle + (x.vom ? ' vom ' + K.datum(x.vom) : '') + '); ihr Wortlaut steht hier noch nicht.'), ...K.wechsel(v, heute, r.s).map(w => { const [vorn, , ende] = K.ansage(w, heute, '', v), q = K.quelle(w, v); return vorn + (K.abWann(w, v) === K.OFFEN ? ' eine neue Fassung (' : ' gilt eine neue Fassung (') + q.titel + ', ' + q.fundstelle + ')' + ende + (w.tag ? ' ' + w.tag : ''); }),
      // Verkündet, aber noch ohne eigene Sätze: Ob dieser Paragraf betroffen ist, steht nur dort.
      ...(v.angekuendigt || []).filter(x => x.am && !x.da && !K.WECHSEL.some(w => w.v === v.id && K.quelle(w, v).fundstelle === x.fundstelle)).map(x => 'Verkündet am ' + K.datum(x.am) + ', hier noch nicht enthalten: ' + x.titel + ' (' + x.fundstelle + ', ' + x.url + '). Ob es ' + (v.einheit === 'Art.' ? 'diesen Artikel' : 'diesen Paragrafen') + ' betrifft, steht dort.')].join(' '),
    ...(K.wechsel(v, heute, r.s).length ? { kuenftig: [...new Set(K.THEMEN.flatMap(x => K.zeilen(x, v.land)).filter(z => z.v === r.v && z.s === r.s && (!abs || z.a === abs) && z.ab).map(z => z.satz))] } : {}),
    amtlich: K.amtlich(v, t), seite: SEITE + '?stelle=' + [r.v, r.s, abs].filter(Boolean).join(':') });
}
