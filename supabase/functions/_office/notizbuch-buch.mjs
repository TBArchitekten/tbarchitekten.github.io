/* TBA Office · Das Buch einer Person, wie es die KI und die Assistenten sehen (02.01.2027, Claude): markierte Stellen, Gedanken, Bilder, Seiten aus Papier, eigene
   Skizzen und Links als eine Reihe von Dingen, das Neueste zuerst, jedes mit seinen Themen. Gelesen wird mit der Sitzung der Person und nur das Eigene. */
import './notizbuch-kern.js';
import { alle } from './alle.mjs';
const K = globalThis.TBA_NOTIZBUCH_KERN, s = v => v === undefined || v === null ? '' : String(v), muss = (r, was) => { if (r.error) throw new Error(was + ': ' + (r.error.code || r.error.message || 'query_failed')); return r.data || []; };
const kurz = (t, n) => { const k = s(t).replace(/\s+/g, ' ').trim(); return k.length > n ? k.slice(0, n - 1).trimEnd() + '…' : k; };
export const WAS = Object.freeze({ foto: 'Foto', seite: 'Seite aus Papier', skizze: 'Skizze', plan: 'Plan', bildschirm: 'Bildschirmfoto', bild: 'Bild', gedanke: 'Gedanke', link: 'Link', marke: 'Markiert' });

/** → {dinge: [{id, art: marke|gedanke|bild|skizze|link, was, am, worte (der Person), titel, beschreibung, lesetext, suchworte, gesehen_am, zitat, text_id, aus, themen: [Name]}], themen: [{id, name, satz, von, fest, dinge: [id], raus: [id]}], aufgeloest: [Name]} */
export async function buchLaden(sb, ich) {
  const t = n => sb.from('office_notizbuch_' + n), [marken, texte, eintraege, skizzen, gesehen, themen, zu] = await Promise.all([
    alle(() => t('marken').select('id,text_id,stellen,zitat,kommentar,created_at').eq('person', ich).order('created_at', { ascending: false }).order('id')).then(r => muss(r, 'Markierungen')),
    alle(() => t('texte').select('id,titel,autor,ki').order('id')).then(r => muss(r, 'Texte')),
    alle(() => t('eintraege').select('id,art,inhalt,daten,am').eq('person', ich).order('am', { ascending: false }).order('id')).then(r => muss(r, 'Einträge')),
    alle(() => sb.from('office_skizzen').select('id,titel,lesetext,created_at,updated_at').eq('eigen', ich).eq('archiviert', false).order('updated_at', { ascending: false }).order('id')).then(r => muss(r, 'Skizzen')),
    alle(() => t('gesehen').select('ding,was,titel,beschreibung,lesetext,worte,updated_at').eq('person', ich).order('ding')).then(r => muss(r, 'Gesehen')),
    alle(() => t('themen').select('id,name,satz,von,fest,aufgeloest').eq('person', ich).order('created_at').order('id')).then(r => muss(r, 'Themen')),
    alle(() => t('zuordnung').select('thema_id,ding,raus').eq('person', ich).order('thema_id').order('ding')).then(r => muss(r, 'Zuordnung'))]);
  const g = new Map(gesehen.map(x => [x.ding, x])), text = new Map(texte.map(x => [x.id, x])), aus = id => { const x = text.get(id); return x ? x.ki ? x.titel : [x.autor, x.titel].filter(Boolean).join(', ') : ''; }, je = new Map(themen.filter(x => !x.aufgeloest).map(x => [x.id, { ...x, dinge: [], raus: [] }])), vonDing = new Map();
  for (const z of zu) { const x = je.get(z.thema_id); if (!x) continue; (z.raus ? x.raus : x.dinge).push(z.ding); if (!z.raus) { if (!vonDing.has(z.ding)) vonDing.set(z.ding, []); vonDing.get(z.ding).push(x.name); } }
  const mit = (x, y) => ({ worte: '', titel: '', beschreibung: '', lesetext: '', suchworte: '', zitat: '', themen: vonDing.get(x.id) || [], ...x, ...y }), gesehenes = id => { const x = g.get(id); return x ? { was: x.was, titel: x.titel, beschreibung: x.beschreibung, lesetext: x.lesetext, suchworte: x.worte, gesehen_am: x.updated_at } : {}; };
  const dinge = [
    ...marken.map(m => mit({ id: m.id, art: 'marke', was: 'marke', am: m.created_at, worte: s(m.kommentar).trim(), zitat: m.zitat, text_id: m.text_id, absatz: m.stellen?.[0]?.a ?? 0, aus: aus(m.text_id) })),
    ...eintraege.map(e => e.art === 'bild' || e.art === 'skizze' ? mit({ id: e.id, art: 'bild', was: 'bild', am: e.am, worte: s(e.inhalt).trim(), aus: s(e.daten?.quelle), url: s(e.daten?.url) }, gesehenes(e.id)) : e.art === 'link' ? mit({ id: e.id, art: 'link', was: 'link', am: e.am, worte: s(e.inhalt).trim(), titel: s(e.daten?.titel), url: s(e.daten?.url) }) : mit({ id: e.id, art: 'gedanke', was: 'gedanke', am: e.am, worte: s(e.inhalt).trim() })),
    ...skizzen.map(z => { const x = gesehenes(z.id); return mit({ id: z.id, art: 'skizze', am: z.updated_at || z.created_at }, { ...x, was: 'skizze', titel: s(z.titel).trim() || x.titel || '', lesetext: s(z.lesetext).trim() || x.lesetext || '' }); })
  ].sort((a, b) => s(b.am).localeCompare(s(a.am)));
  return { dinge, themen: [...je.values()], aufgeloest: themen.filter(x => x.aufgeloest).map(x => x.name) };
}
export const kuerzel = id => s(id).slice(0, 8), schlicht = t => s(t).toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Ein Ding an seinem Kürzel, mit oder ohne Klammern; null, wenn es das nicht oder mehrfach gibt. */
export const dingAn = (buch, k) => { const w = /[0-9a-f]{8}/.exec(s(k).toLowerCase())?.[0], l = w ? buch.dinge.filter(d => d.id.startsWith(w)) : []; return l.length === 1 ? l[0] : null; };
/** Ein Ding in einer Zeile, wie es die KI liest. */
export function zeile(d, n = 420) {
  const teile = d.art === 'marke' ? ['«' + kurz(d.zitat, n * .6) + '»' + (d.aus ? ' (' + d.aus + ')' : '')] : d.art === 'gedanke' ? [kurz(d.worte, n)] : [d.titel && '«' + kurz(d.titel, 90) + '»', kurz(d.beschreibung, n * .6), d.lesetext && 'Darauf steht: «' + kurz(d.lesetext, n * .5) + '»', d.url && kurz(d.url, 120), d.aus && 'Quelle: ' + kurz(d.aus, 90)];
  return WAS[d.was] + ', ' + K.tagVon(d.am) + ': ' + (teile.filter(Boolean).join('. ').replace(/([.!?…])\./g, '$1') || 'noch ohne Beschreibung') + (d.worte && d.art !== 'gedanke' ? ' — dazu geschrieben: ' + kurz(d.worte, n * .7) : '');
}
/** Das Buch als Liste mit Kürzeln; was nicht hineinpasst, fällt hinten weg, und das steht dabei. */
export function alsListe({ dinge, themen }, { hoechstens = 60000, ohne = () => false } = {}) {
  const l = dinge.filter(d => !ohne(d)); if (!l.length) return ''; const zeilen = []; let n = 0, i = 0;
  for (; i < l.length; i++) { const z = '{{' + kuerzel(l[i].id) + '}} ' + zeile(l[i], i < 60 ? 420 : 220) + (l[i].themen.length ? ' [Thema: ' + l[i].themen.join(', ') + ']' : ''); if (n + z.length > hoechstens) break; n += z.length + 1; zeilen.push(z); }
  const th = themen.filter(t => t.dinge.length).map(t => '- ' + t.name + ' (' + t.dinge.length + ')' + (t.satz ? ': ' + t.satz : ''));
  return 'MEIN BUCH: was ich hineingelegt und markiert habe, das Neueste zuerst\n\n' + zeilen.join('\n') + (i < l.length ? '\n(' + (l.length - i) + ' ältere Dinge stehen hier nicht.)' : '') + (th.length ? '\n\nMEINE THEMEN\n' + th.join('\n') : '');
}
