// TBA Office · Höhen, Geschosse und Flächen eines Hauses, gerechnet (27.12.2026, Claude; Edgar Martínez: «creo que aún le falta afinar o comete errores»).
// Das Modell liest in den Plänen nur ab, was dasteht: die Fußböden der Geschosse, das Gelände an den Ecken des Hauses, lichte Höhen, ±0,00 über dem Meer.
// Was daraus folgt, rechnet diese Datei: der oberste Fußboden über dem Gelände im Mittel (danach geht die Gebäudeklasse), die oberirdischen Geschosse, die
// Fläche. Fehlt etwas, sagt sie es: ab dem Erdgeschoss gemessen, höchstens so hoch, oder der Höhenbezug passt nicht. Rein, ohne Netz.
const s = v => v === null || v === undefined ? '' : String(v), kurz = (t, n) => s(t).replace(/\s+/gu, ' ').trim().slice(0, n), rund = (n, k = 2) => Math.round(n * 10 ** k) / 10 ** k;
export const de = (n, k = 2) => Number(n).toLocaleString('de-DE', { minimumFractionDigits: k, maximumFractionDigits: k }), mitZeichen = n => (Math.abs(n) < .005 ? '±' : n > 0 ? '+' : '−') + de(Math.abs(n));
const WORT = ['keiner', 'einer', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
export const GRENZEN = Object.freeze({ geschosse: 14, gelaende: 12, keller: 1.4, knapp: .25, ueber: .6, unter: 6, eben: 1.2, ebene: [2.1, 8], decke: .8, ohneLicht: Object.freeze({ wohnen: 4, buero: 4 }), sonst: 6, gelaendeUnbekannt: 1, klein: 7 });

/* Die Zahl mit dem Vorzeichen, das im Zitat davorsteht: «−3,10», «+3,16», «±0,00». Ohne Vorzeichen zählt das des Modells; steht die Zahl nicht da, gibt es keine. */
const zahl = t => Number(/,/u.test(t) ? t.replace(/\./gu, '').replace(',', '.') : /^\d{1,3}(?:\.\d{3})+$/u.test(t) ? t.replace(/\./gu, '') : t);
/* Eine Zahl, wie das Modell sie abschreibt: «+3,16», «1.520,00 m²», «518,65». → Zahl oder null */
export function alsZahl(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = /([+\-±]\s?)?(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)/u.exec(s(v).replace(/[‐-―−]/gu, '-')); if (!m) return null; const n = zahl(m[2]); return s(m[1]).trim() === '-' ? -n : n;
}
export function koteIm(zitat, n) {
  let ohne = null;
  for (const m of s(zitat).replace(/[‐-―−]/gu, '-').matchAll(/([+\-±]\s?)?(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)(?![\d])/gu)) {
    if (Math.abs(zahl(m[2]) - Math.abs(n)) > .006) continue; const z = s(m[1]).trim(), x = zahl(m[2]);
    if (z === '-') return -x; if (z) return x; ohne = n < 0 ? -x : x;
  }
  return ohne;
}
/* Räume mit ihrer Fläche im Text eines Grundrisses: «KÜCHE 36,81 m2». Was keinen Namen hat, draußen liegt oder schon eine Summe ist, zählt nicht. */
const RAUM = /^(\p{L}[^|]{1,46}?)[\s|:]+(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d{1,4}\.\d{1,2})\s?(?:m2|m²|qm)(?!\p{L})/iu;
const DRAUSSEN = /terrass|balkon|loggi|freisitz|garage|carport|stellpl|einfahrt|zufahrt|rasen|garten|grün|lichthof|innenhof|(?<!\p{L})(?:atrium|hof|wiese|beet)(?!\p{L})|luftraum|schwimmbecken|(?<!\p{L})pool(?!\p{L})|dach(?!geschoss|boden|studio|zimmer)|grundstück|bepflanz|summe|gesamt|zusammen|(?<!\p{L})(?:bgf|nuf|nrf|ngf|nf|vf|tf|wfl)(?!\p{L})|brutto|netto|fläche(?!\p{L})|schacht|umgriff/iu;
export function raeumeIm(text) {
  const l = []; for (const z of s(text).split('\n')) { const m = RAUM.exec(z.trim()); if (!m || DRAUSSEN.test(m[1])) continue; const q = zahl(m[2]); if (q >= 1 && q < 2000) l.push({ n: kurz(m[1], 40), q }); }
  return l;
}

/* Ein Vermessungsplan ist als Text eine lange Reihe von Höhen ohne Ort. Wo das Haus steht, sagt sie nicht, wohl aber, auf welcher Höhe das Grundstück liegt.
   Was ein Wort vor sich hat (Schachtdeckel, Traufe, First, Erdgeschoss), ist kein Gelände. → {n, von, bis, mitte} oder null */
const VERMESSEN = /vermess|höhensystem|höhenstatus|dhhn|geländeaufnahme|höhenplan|höhenpunkt/iu;
export function vermessungIm(text) {
  if (!VERMESSEN.test(s(text))) return null; const alle = [...s(text).matchAll(/(?<![\d.,=:\p{L}])(\d{2,4}[.,]\d{2})(?![\d.,])/gu)].map(m => Number(m[1].replace(',', '.'))).filter(n => n > 30 && n < 3000).sort((a, b) => a - b); if (alle.length < 12) return null;
  const m = alle[Math.floor(alle.length / 2)], l = alle.filter(n => Math.abs(n - m) <= 12); if (l.length < 12 || l.length < alle.length * .6) return null;
  return { n: l.length, von: l[Math.floor(l.length * .1)], bis: l[Math.ceil(l.length * .9) - 1], mitte: l[Math.floor(l.length / 2)] };
}

/* Ein Geschoss unter dem Erdgeschoss, das sich zum Garten öffnet: Auf dieser Seite liegt das Gelände so tief wie sein Fußboden, auch wenn keine Höhe daran steht. */
const HANG = /garten|hang|souterrain|parterre|talgeschoss|talseit|seegeschoss|(?<!\p{L})gg(?!\p{L})/iu;

/** h: ein Haus aus der Antwort des Modells {geschosse:[{name, ebene, boden, licht, flaeche, aufenthalt, grundriss}], hoehen_bezug, null_meer, gelaende:[…]};
    beleg(x) → {s, z} oder null (haus-lesen.mjs); text(nr): der Text einer Stelle; nutzung: die Hauptnutzung; vermessung: {von, bis, mitte, s} aus vermessungIm()
    → {hoehe, geschosse, summe, groesstes: je {n, b:{s, z, r?, h?, x?, u?}} oder null, hoehen: was die Seite davon zeigt, oder null}
    b.x: höchstens so hoch · b.u: über dem Erdgeschoss gemessen, weil das Gelände fehlt · b.t: so viel tiefer reicht es auf einer Seite */
export function geometrie(h, { beleg, text = () => '', nutzung = 'wohnen', vermessung = null }) {
  const kote = w => { const n = alsZahl(w?.zahl); if (n === null) return null; const b = beleg(w), x = b && koteIm(b.z, n); return x === null || !b ? null : { n: x, b }; };
  const g = [], da = new Set();
  for (const x of (Array.isArray(h?.geschosse) ? h.geschosse : []).slice(0, GRENZEN.geschosse)) {
    const e = Number(x?.ebene), n = kurz(x?.name, 24); if (!n || !Number.isInteger(e) || Math.abs(e) > 60 || da.has(e) || /(?<!\p{L})dach(?!\p{L}*(?:geschoss|studio))|dachaufsicht/iu.test(n)) continue; da.add(e);
    g.push({ n, e, auf: ['ja', 'nein', 'offen'].includes(x.aufenthalt) ? x.aufenthalt : 'offen', boden: kote(x.boden), licht: kote(x.licht), flaeche: kote(x.flaeche), plan: text(Number(x.grundriss)) ? Number(x.grundriss) : 0 });
  }
  g.sort((a, b) => a.e - b.e); for (const x of g) if (x.licht && !(x.licht.n >= 2 && x.licht.n <= 12)) x.licht = null;
  // Höhen, die nicht zu den Geschossen passen, zählen nicht: Jeder Fußboden liegt eine Geschosshöhe über dem darunter.
  const mit = g.filter(x => x.boden), schief = mit.some((x, i) => { if (!i) return false; const d = (x.boden.n - mit[i - 1].boden.n) / (x.e - mit[i - 1].e); return d < GRENZEN.ebene[0] || d > GRENZEN.ebene[1]; });
  if (schief) for (const x of g) x.boden = null;
  // Stehen die Fußböden über dem Meer, ist das Erdgeschoss der Bezug.
  const eg = g.find(x => x.e === 0); let meer = kote(h?.null_meer); if (meer && !(meer.n > -20 && meer.n < 3000)) meer = null;
  if (h?.hoehen_bezug === 'meer') { if (eg?.boden) { const n = eg.boden.n; meer = { n, b: eg.boden.b }; for (const x of g) if (x.boden) x.boden = { ...x.boden, n: rund(x.boden.n - n, 3), meer: x.boden.n }; } else for (const x of g) x.boden = null; }

  // ----- Gelände
  const alle = (Array.isArray(h?.gelaende) ? h.gelaende : []).slice(0, GRENZEN.gelaende).flatMap(x => { const k = kote({ zahl: x?.hoehe, stelle: x?.stelle, zitat: x?.zitat }); if (!k) return []; const hoch = x.bezug === 'meer'; if (hoch && !meer) return []; return [{ n: rund(hoch ? k.n - meer.n : k.n, 3), art: ['geplant', 'bestehend'].includes(x.art) ? x.art : 'offen', wo: kurz(x.wo, 30), b: k.b, ...(hoch ? { meer: k.n } : {}) }]; });
  const nimm = ['geplant', 'bestehend'].map(a => alle.filter(x => x.art === a)).find(l => l.length >= 3) || alle; let mittel = nimm.length ? rund(nimm.reduce((a, x) => a + x.n, 0) / nimm.length) : null, wider = null;
  // Die Vermessung legt das Gelände deutlich über oder weit unter das Erdgeschoss: Dann ist ±0,00 noch nicht an das Gelände gebunden, und niemand rechnet damit.
  if (nimm.length && nimm.every(x => x.meer !== undefined) && (mittel > GRENZEN.ueber || mittel < -GRENZEN.unter)) { wider = { null: rund(meer.n), gelaende: rund(meer.n + mittel), s: nimm[0].b.s, z: nimm[0].b.z }; mittel = null; }
  // Steht am Haus keine Höhe, sagt die Vermessung wenigstens, ob ±0,00 zum Grundstück passt; auf einem ebenen Grundstück lässt sich damit auch rechnen.
  const v = meer && vermessung && !nimm.length ? { von: rund(vermessung.von - meer.n), bis: rund(vermessung.bis - meer.n), mitte: rund(vermessung.mitte - meer.n) } : null; let ausVermessung = false;
  if (v && (v.von > GRENZEN.ueber || v.bis < -GRENZEN.unter)) wider = { null: rund(meer.n), gelaende: rund(vermessung.mitte), s: vermessung.s, z: '' }; else if (v && v.bis - v.von <= GRENZEN.eben) { mittel = v.mitte; ausVermessung = true; }
  // Am Hang: Kennt man das Gelände nur auf der hohen Seite, liegt die Mitte zwischen ihm und dem Gartengeschoss. Kennt man es gar nicht, steht wenigstens fest, wie tief es auf einer Seite reicht.
  const hang = wider || ausVermessung ? null : g.filter(x => x.e < 0 && x.boden && x.boden.n < -1 && x.auf !== 'nein' && HANG.test(x.n)).at(-1) || null, gemittelt = !!hang && mittel !== null && nimm.length < 4 && nimm.every(x => x.n > hang.boden.n + .8);
  if (gemittelt) mittel = rund((mittel + hang.boden.n) / 2);
  const art = nimm.length && nimm.every(x => x.art === nimm[0].art) && nimm[0].art !== 'offen' ? nimm[0].art : '', wieviel = nimm.length === 1 ? 'einer Höhe' : (WORT[nimm.length] || nimm.length) + ' Höhen';

  // ----- Der oberste Fußboden
  const unterGelaende = x => { const d = g.find(y => y.e === x.e + 1)?.boden; return d && mittel !== null ? rund(d.n - mittel) : null; };
  const oben = [...g].reverse().find(x => x.e >= 0 && x.auf !== 'nein') || null; let hoehe = null;
  if (oben?.boden) {
    if (mittel !== null) hoehe = { n: Math.max(0, rund(oben.boden.n - mittel)), b: { ...oben.boden.b, r: oben.n + ' ' + mitZeichen(oben.boden.n) + ' m, Gelände im Mittel ' + mitZeichen(mittel) + ' m', h: ausVermessung ? 'Das Gelände kommt aus der Vermessung des ganzen Grundstücks, in der Mitte ' + de(vermessung.mitte) + ' m; es zählen die Ecken des Hauses' : ('Gelände aus ' + wieviel + (art ? ' des ' + (art === 'geplant' ? 'geplanten' : 'vorhandenen') + ' Geländes' : '') + (nimm.length > 1 ? ' am Haus' : '')) + (gemittelt ? ' und dem Fußboden im ' + hang.n + ', das sich auf seiner Seite zum Gelände öffnet' : '') + (nimm.length < 4 ? '; genauer mit allen Ecken des Hauses' : '') } };
    else hoehe = { n: Math.max(0, rund(oben.boden.n - (eg?.boden?.n || 0))), b: { ...oben.boden.b, u: 1, ...(hang ? { t: rund(-hang.boden.n) } : {}), h: wider ? 'Gerechnet ab dem Fußboden des Erdgeschosses: ±0,00 liegt laut Plan auf ' + de(wider.null) + ' m, das Gelände laut Vermessung auf ' + de(wider.gelaende) + ' m. Der Höhenbezug passt noch nicht' : 'Das Gelände ist nicht beschriftet; gerechnet ist ab dem Fußboden des Erdgeschosses' + (hang ? '. ' + hang.n + ' liegt ' + de(-hang.boden.n) + ' m tiefer: Auf seiner Seite reicht das Gelände bis dorthin' : '') } };
  } else if (oben) {
    // Ohne Fußbodenhöhen: Aus lichten Höhen oder der Zahl der Geschosse folgt eine Obergrenze. Sie zählt nur, wenn sie unter der ersten Grenze bleibt.
    const unten = g.filter(x => x.e >= 0 && x.e < oben.e), je = x => x.licht ? x.licht.n + GRENZEN.decke : GRENZEN.ohneLicht[nutzung] || GRENZEN.sonst;
    if (unten.length === oben.e) {
      const bis = Math.ceil((unten.reduce((a, x) => a + je(x), 0) + (mittel !== null ? Math.max(0, -mittel) : GRENZEN.gelaendeUnbekannt)) * 10 - 1e-6) / 10, q = unten.find(x => x.licht)?.licht.b || { s: oben.plan || unten.find(x => x.plan)?.plan || 0, z: '' };
      if (bis <= GRENZEN.klein + 1e-6 && q.s) hoehe = { n: bis, b: { ...q, x: 1, h: 'Die Pläne nennen keine Fußbodenhöhen; mehr als ' + de(bis, 1) + ' m sind es bei ' + (oben.e === 0 ? 'einem Geschoss' : (WORT[oben.e + 1] || oben.e + 1) + ' Geschossen') + (unten.some(x => x.licht) ? ' mit diesen lichten Höhen' : '') + ' nicht' } };
    }
  }

  // ----- Geschosse und Flächen
  for (const x of g) { const u = x.e < 0 ? unterGelaende(x) : null; x.unten = x.e < 0 && !(u !== null && u > GRENZEN.keller + 1e-6); x.u = u; x.hang = x === hang && mittel === null; }
  const oberirdisch = g.filter(x => !x.unten), luecke = oben && g.filter(x => x.e >= 0 && x.e <= oben.e).length !== oben.e + 1, grenze = g.find(x => x.u !== null && x.u !== undefined && Math.abs(x.u - GRENZEN.keller) <= GRENZEN.knapp) || null, keller = g.filter(x => x.unten && !x.hang).length, amHang = g.some(x => x.hang);
  const maass = (oben?.boden || oberirdisch.find(x => x.boden)?.boden || oberirdisch.find(x => x.licht)?.licht)?.b || null;
  // Nur nach den Grundrissen gezählt: Fehlt einer, wären es zu wenige. Dann ist es eine Untergrenze.
  const zaehlt = !luecke && oberirdisch.length ? { n: oberirdisch.length, b: maass ? amHang ? { ...maass, m: 1, h: 'Ohne ' + hang.n + ': Es zählt dazu, wenn seine Decke im Mittel mehr als 1,40 m über dem Gelände liegt' } : maass : (oben?.plan ? { s: oben.plan, z: '', m: 1, h: 'Gezählt nach den Grundrissen, die da sind' } : null) } : null;
  const mitFlaeche = oberirdisch.length > 0 && !luecke && oberirdisch.every(x => x.flaeche), summe = mitFlaeche ? { n: rund(oberirdisch.reduce((a, x) => a + x.flaeche.n, 0)), b: { ...oberirdisch.at(-1).flaeche.b, ...(oberirdisch.length > 1 ? { r: oberirdisch.map(x => x.n + ' ' + de(x.flaeche.n)).join(' + ') + ' m²' } : {}) } } : null;
  const groesstes = mitFlaeche ? oberirdisch.reduce((a, x) => x.flaeche.n > a.flaeche.n ? x : a) : null;
  const netto = oberirdisch.filter(x => x.plan).map(x => { const l = raeumeIm(text(x.plan)); return { g: x.n, q: rund(l.reduce((a, r) => a + r.q, 0)), n: l.length, s: x.plan }; }).filter(x => x.n > 1);
  const hoehen = g.length || nimm.length || wider ? {
    geschosse: g.map(x => ({ n: x.n, e: x.e, ...(x.boden ? { b: rund(x.boden.n) } : {}), ...(x.licht ? { l: rund(x.licht.n) } : {}), ...(x.hang ? { h: 1 } : x.unten ? { k: 1 } : {}), ...(x.auf === 'nein' ? { a: 0 } : {}) })),
    ...(mittel !== null ? { gelaende: { m: mittel, ...(art ? { art } : {}), s: ausVermessung ? vermessung.s : nimm[0].b.s, k: [...nimm.map(x => [x.n, x.wo]), ...(gemittelt ? [[rund(hang.boden.n), hang.n]] : [])], ...(ausVermessung ? { v: 1 } : {}) } } : {}), ...(meer ? { meer: rund(meer.n) } : {}), ...(wider ? { wider } : {}), ...(grenze ? { grenze: { n: grenze.n, u: grenze.u } } : {}), ...(schief ? { schief: 1 } : {}), ...(keller ? { keller } : {}), ...(netto.length ? { netto } : {})
  } : null;
  return { hoehe, geschosse: zaehlt, summe, groesstes: groesstes ? { n: groesstes.flaeche.n, b: groesstes.flaeche.b } : null, hoehen };
}
