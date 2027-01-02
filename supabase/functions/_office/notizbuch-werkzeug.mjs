/* TBA Office · Das eigene Notizbuch für die Assistenten (02.01.2027, Claude): nachschlagen, was die Person gelesen, markiert und gedacht hat, und die Texte lesen.
   Der eigene Assistent fragt über office-werkzeug-lesen, Claude über den Konnektor, beide mit der Sitzung der Person. Zurück kommt nur das Eigene: Was jemand
   anders in einem Text zeigt, steht nur dort. Absätze zählen ab eins, wie auf der Seite und bei Sofia. Gelesen wird nur. */
import './notizbuch-kern.js';
import { alle } from './alle.mjs';

const K = globalThis.TBA_NOTIZBUCH_KERN, s = v => v === undefined || v === null ? '' : String(v), SEITE = 'https://tbarchitekten.github.io/notizbuch.html';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, KOPF = 'id,titel,autor,jahr,art,kurz,woerter,archiviert,eigen,created_at';
/** Der Weg auf die Seite: {text, marke, absatz (ab null), gespraech, ansicht}. */
export const weg = z => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(z)) if (v !== undefined && v !== null && v !== '') p.set(k, v); const q = p.toString(); return SEITE + (q ? '?' + q : ''); };
const muss = (r, was) => { if (r.error) throw new Error(was + ': ' + (r.error.code || r.error.message || 'query_failed')); return r.data || []; };
const flach = t => s(t).toLocaleLowerCase('de'), worte = t => [...new Set(flach(t).match(/[\p{L}\p{N}]{2,}/gu) || [])].slice(0, 8), trefferIn = (t, w) => { const k = flach(t); return w.filter(x => k.includes(x)).length; };
const wer = t => [t?.autor, t?.titel].map(x => s(x).trim()).filter(Boolean).join(', ') || 'Ein Text aus dem Archiv', tag = am => am ? K.tagVon(am) : null;
// Ein Stück um das erste gefundene Wort herum, an Wortgrenzen.
function stueck(t, w, n = 360) {
  const k = flach(t), da = w.map(x => k.indexOf(x)).filter(i => i >= 0), i = da.length ? Math.min(...da) : 0; if (t.length <= n) return t;
  let v = Math.max(0, i - Math.round(n / 3)), b = Math.min(t.length, v + n); if (v) v = t.indexOf(' ', v) + 1; if (b < t.length) b = Math.max(t.lastIndexOf(' ', b), v + 1); return (v ? '… ' : '') + t.slice(v, b) + (b < t.length ? ' …' : '');
}
const stand = x => !x ? null : x.gelesen_am ? 'gelesen' : x.anteil > 0 ? 'angefangen, ' + Math.max(1, Math.round(x.anteil * 100)) + ' %' : x.spaeter ? 'für später' : null;
const kopf = (t, st) => ({ id: t.id, titel: t.titel, autor: t.autor, jahr: t.jahr, kurz: t.kurz, lesezeit_min: K.minuten(t.woerter || 0), ...(t.eigen ? { nur_fuer_die_person: true } : {}), ...(stand(st) ? { stand: stand(st) } : {}), link: weg({ text: t.id }) });
const texte = async sb => muss(await alle(() => sb.from('office_notizbuch_texte').select(KOPF).order('created_at', { ascending: false }).order('id')), 'Texte');

/** Ohne suche das Neueste und die Liste der Texte; mit suche, was alle Worte enthält, und wenn es das nicht gibt, was eines davon enthält. */
export async function nachschlagen(sb, ich, { suche = '', anzahl = 20 } = {}) {
  const w = worte(suche), max = Math.min(Math.max(Math.round(Number(anzahl)) || 20, 1), 40);
  const [alleTexte, marken, gedanken, lese] = await Promise.all([texte(sb),
    alle(() => sb.from('office_notizbuch_marken').select('id,text_id,stellen,zitat,kommentar,created_at').eq('person', ich).order('created_at', { ascending: false }).order('id')).then(r => muss(r, 'Markierungen')),
    alle(() => sb.from('office_notizbuch_eintraege').select('id,inhalt,am').eq('person', ich).in('art', ['text', 'sprache']).order('am', { ascending: false }).order('id')).then(r => muss(r, 'Gedanken')),
    alle(() => sb.from('office_notizbuch_stand').select('text_id,anteil,gelesen_am,spaeter').eq('person', ich).order('text_id')).then(r => muss(r, 'Lesestand'))]);
  const je = new Map(alleTexte.map(t => [t.id, t])), st = new Map(lese.map(x => [x.text_id, x])), offen = alleTexte.filter(t => !t.archiviert);
  const marke = m => ({ zitat: m.zitat.length > 700 ? m.zitat.slice(0, 690) + ' …' : m.zitat, ...(s(m.kommentar).trim() ? { dazu_geschrieben: m.kommentar.trim() } : {}), text: wer(je.get(m.text_id)), absatz: (m.stellen?.[0]?.a ?? 0) + 1, am: tag(m.created_at), link: weg({ text: m.text_id, marke: m.id }) });
  const gedanke = e => ({ gedanke: w.length ? stueck(e.inhalt, w, 1200) : e.inhalt.length > 1200 ? e.inhalt.slice(0, 1190) + ' …' : e.inhalt, am: tag(e.am) });
  if (!w.length) return { status: 'ok', markiert_gesamt: marken.length, gedanken_gesamt: gedanken.length, markiert: marken.slice(0, max).map(marke), gedanken: gedanken.slice(0, max).map(gedanke), texte: offen.map(t => kopf(t, st.get(t.id))), link: weg({ ansicht: 'buch' }) };

  // Im Wortlaut der Texte und in den Gesprächen sucht die Datenbank; die ganzen Texte holt das Office nur dort, wo etwas steht.
  const suchen = async (w, jedes) => {
    const muster = x => '%' + x + '%', eng = q => jedes ? w.reduce((k, x) => k.ilike('inhalt', muster(x)), q) : q.or(w.map(x => 'inhalt.ilike.' + muster(x)).join(',')), gut = n => jedes ? n === w.length : n > 0;
    const [m, g, kopfTreffer] = [marken.filter(x => gut(trefferIn([x.zitat, x.kommentar, wer(je.get(x.text_id))].join(' '), w))), gedanken.filter(x => gut(trefferIn(x.inhalt, w))), offen.filter(t => gut(trefferIn([t.autor, t.titel, t.jahr, t.kurz].join(' '), w)))];
    const [darin, gesagt] = await Promise.all([eng(sb.from('office_notizbuch_texte').select('id')).eq('archiviert', false).order('created_at', { ascending: false }).limit(12).then(r => muss(r, 'Wortlaut')),
      eng(sb.from('office_notizbuch_nachrichten').select('gespraech_id,wer,inhalt,created_at')).eq('person', ich).order('nr', { ascending: false }).limit(8).then(r => muss(r, 'Gespräche'))]);
    return { m, g, kopfTreffer, darin, gesagt, da: m.length + g.length + kopfTreffer.length + darin.length + gesagt.length };
  };
  let r = await suchen(w, true), nurEines = false; if (!r.da && w.length > 1) { r = await suchen(w, false); nurEines = r.da > 0; }
  const inhalte = await Promise.all(r.darin.slice(0, 4).map(t => sb.from('office_notizbuch_texte').select('id,inhalt').eq('id', t.id).maybeSingle())), stellen = [];
  for (const x of inhalte) {
    if (x.error || !x.data) continue; const l = K.absaetze(x.data.inhalt).map(b => ({ b, n: trefferIn(b.text, w) })).filter(q => q.n).sort((p, q) => q.n - p.n || p.b.nr - q.b.nr).slice(0, 3);
    for (const { b } of l) stellen.push({ text: wer(je.get(x.data.id)), absatz: b.nr + 1, stelle: stueck(b.text, w), link: weg({ text: x.data.id, absatz: b.nr }) });
  }
  const gs = r.gesagt.length ? muss(await sb.from('office_notizbuch_gespraeche').select('id,titel,text_id').in('id', [...new Set(r.gesagt.map(x => x.gespraech_id))]), 'Gespräche') : [], zu = new Map(gs.map(g => [g.id, g]));
  const gespraeche = r.gesagt.filter(x => zu.has(x.gespraech_id)).map(x => { const g = zu.get(x.gespraech_id); return { gesagt_von: x.wer === 'sofia' ? 'Sofia' : 'der Person selbst', stelle: stueck(x.inhalt, w), gespraech: g.titel, ...(g.text_id ? { text: wer(je.get(g.text_id)) } : {}), am: tag(x.created_at), link: weg(g.text_id ? { text: g.text_id, gespraech: g.id } : { ansicht: 'gespraeche', gespraech: g.id }) }; });
  return { status: 'ok', suche: w.join(' '), markiert_gesamt: r.m.length, gedanken_gesamt: r.g.length, markiert: r.m.slice(0, max).map(marke), gedanken: r.g.slice(0, max).map(gedanke), gespraeche, im_wortlaut: stellen, texte: r.kopfTreffer.slice(0, max).map(t => kopf(t, st.get(t.id))),
    ...(nurEines ? { hinweis: 'Nichts enthält alle Worte zusammen; das hier enthält jeweils eines davon.' } : r.da ? {} : { hinweis: 'Dazu steht nichts im Notizbuch und in keinem Text. Die Texte sind meist deutsch; ein anderes oder kürzeres Wort kann helfen.' }) };
}

/** Ein Text mit seinen Nummern, in Teilen: ab_absatz ist der erste (ab eins), zeichen begrenzt den Teil. Dazu, was die Person darin markiert hat. */
export async function textLesen(sb, ich, { text = '', ab_absatz = 1, zeichen = 24000 } = {}) {
  const l = (await texte(sb)).filter(t => !t.archiviert), q = s(text).trim(), w = worte(q); let wahl = UUID.test(q) ? l.filter(t => t.id === q.toLowerCase()) : l.filter(t => worte(t.titel).join(' ') === w.join(' '));
  if (!wahl.length && w.length) wahl = l.filter(t => trefferIn([t.autor, t.titel, t.jahr].join(' '), w) === w.length);
  if (!wahl.length) return { status: 'text_nicht_gefunden', texte: l.map(wer) }; if (wahl.length > 1) return { status: 'mehrere_texte', kandidaten: wahl.slice(0, 12).map(t => ({ id: t.id, text: wer(t) + (t.jahr ? ' (' + t.jahr + ')' : '') })) };
  const t = wahl[0], [voll, marken] = await Promise.all([sb.from('office_notizbuch_texte').select('inhalt,warum,quelle,quelle_url').eq('id', t.id).maybeSingle(),
    sb.from('office_notizbuch_marken').select('id,stellen,zitat,kommentar').eq('person', ich).eq('text_id', t.id).order('created_at').limit(500)]), x = voll.error ? muss(voll, 'Text') : voll.data;
  if (!x) return { status: 'text_nicht_gefunden', texte: l.map(wer) };
  const bl = K.absaetze(x.inhalt), ab = Math.min(Math.max(Math.round(Number(ab_absatz)) || 1, 1), Math.max(bl.length, 1)) - 1, grenze = Math.min(Math.max(Number(zeichen) || 24000, 1000), 60000), zeilen = []; let n = 0, i = ab;
  for (; i < bl.length; i++) { const b = bl[i], z = '[' + (b.nr + 1) + '] ' + (b.art === 'h2' || b.art === 'h3' ? '## ' : b.art === 'zitat' ? '> ' : b.marke ? b.marke + ' ' : '') + (b.art === 'trenner' ? '* * *' : b.text); if (zeilen.length && n + z.length > grenze) break; n += z.length + 1; zeilen.push(z); }
  const markiert = muss(marken, 'Markierungen').map(m => ({ m, a: (K.verankert(m, bl) || m.stellen)?.[0]?.a ?? 0 })).filter(({ a }) => a >= ab && a < i).sort((p, q) => p.a - q.a).map(({ m, a }) => ({ absatz: a + 1, zitat: m.zitat.length > 400 ? m.zitat.slice(0, 390) + ' …' : m.zitat, ...(s(m.kommentar).trim() ? { dazu_geschrieben: m.kommentar.trim() } : {}), link: weg({ text: t.id, marke: m.id }) }));
  return { status: 'ok', ...kopf(t), ...(s(x.warum).trim() ? { zum_text: x.warum.trim() } : {}), ...(s(x.quelle).trim() ? { quelle: x.quelle.trim() } : {}), ...(x.quelle_url ? { quelle_url: x.quelle_url } : {}), absaetze_gesamt: bl.length, absaetze: zeilen.join('\n'), ...(i < bl.length ? { weiter_ab_absatz: i + 1 } : {}), markiert_von_der_person: markiert, link_zum_absatz: weg({ text: t.id, absatz: ab }) };
}

/** Was der eigene Assistent fragt: {text, ab_absatz} liest, alles andere schlägt nach. */
export const notizbuchLesen = (sb, ich, a = {}) => s(a.text).trim() ? textLesen(sb, ich, { text: a.text, ab_absatz: a.ab_absatz }) : nachschlagen(sb, ich, { suche: a.suche });
