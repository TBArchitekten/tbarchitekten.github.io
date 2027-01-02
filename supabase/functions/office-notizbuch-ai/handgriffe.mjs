// TBA Office · Notizbuch: was Sofia im Buch tun kann, wenn die Person sie darum bittet (02.01.2027, Claude; Gari: «con IA que organice y con la que se pueda hablar»):
// Dinge zu einem Thema legen, ein Thema umbenennen, einen Gedanken notieren, Bilder ansehen. Alles mit der Sitzung der Person und nur in ihrem eigenen Buch. Was sie
// so sagt, gilt wie von Hand getan: Die KI, die von selbst ordnet, ändert es nicht mehr.
import { dingAn, kuerzel, schlicht, zeile } from '../_office/notizbuch-buch.mjs';
import { bildVon } from './sehen.mjs';
const s = v => v === undefined || v === null ? '' : String(v), objekt = properties => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const kuerzelListe = description => ({ type: 'array', items: { type: 'string' }, description });
export const ANSEHEN = 6;
export const HANDGRIFFE = [
  { type: 'function', name: 'thema', strict: true, description: 'Im Buch der Person ein Thema anlegen, füllen oder ändern. Gibt es eines mit diesem Namen, wird es geändert, sonst entsteht ein neues. Nur, wenn die Person darum bittet.', parameters: objekt({
    name: { type: 'string', description: 'Name des Themas, ein bis fünf Wörter, in der Sprache der Person' }, neuer_name: { type: ['string', 'null'], description: 'Nur, wenn es umbenannt werden soll' },
    satz: { type: ['string', 'null'], description: 'Ein sachlicher Satz, höchstens 160 Zeichen, was diese Dinge gemeinsam haben; null, wenn der alte bleiben soll' },
    dazu: kuerzelListe('Kürzel der Dinge, die dazukommen, zum Beispiel a1b2c3d4'), raus: kuerzelListe('Kürzel der Dinge, die herausgehen; sie bleiben im Buch') }) },
  { type: 'function', name: 'notiere', strict: true, description: 'Einen Gedanken in das Buch der Person schreiben, in ihren Worten. Nur, wenn sie dich darum bittet.', parameters: objekt({ text: { type: 'string' } }) },
  { type: 'function', name: 'ansehen', strict: true, description: 'Bilder, Seiten und Skizzen aus dem Buch selbst ansehen, höchstens ' + ANSEHEN + ' auf einmal: wenn die Beschreibung nicht genügt, zum Beispiel um sie zu vergleichen.', parameters: objekt({ dinge: kuerzelListe('Kürzel der Bilder') }) }
];
// Jede Zeile nennt alle drei Spalten: Mehrere auf einmal nimmt die Datenbank nur mit denselben Feldern.
const spalte = d => ({ eintrag_id: null, marke_id: null, skizze_id: null, [d.art === 'marke' ? 'marke_id' : d.art === 'skizze' ? 'skizze_id' : 'eintrag_id']: d.id }), muss = r => { if (r.error) throw new Error(s(r.error.code || r.error.message)); return r.data };

/** Ein Aufruf der KI. → {zurueck: was sie erfährt, getan?: was die Seite zeigt, bilder?: Teile für die nächste Runde}. buch wird mitgeführt.
 * @param {{sb: any, ich: string, buch: any, ruf: {name: string, arguments?: string}, jetzt?: () => Date}} x @returns {Promise<{zurueck: any, getan?: any, bilder?: any[]}>} */
export async function greife({ sb, ich, buch, ruf, jetzt = () => new Date() }) {
  let a; try { a = JSON.parse(ruf.arguments || '{}') } catch { return { zurueck: { status: 'unlesbar' } } }
  try {
    if (ruf.name === 'notiere') {
      const inhalt = s(a.text).trim().slice(0, 40000); if (!inhalt) return { zurueck: { status: 'leer' } }; const id = crypto.randomUUID(), am = jetzt().toISOString();
      muss(await sb.from('office_notizbuch_eintraege').insert({ id, person: ich, art: 'text', inhalt, am }).select('id')); buch.dinge.unshift({ id, art: 'gedanke', was: 'gedanke', am, worte: inhalt, titel: '', beschreibung: '', lesetext: '', suchworte: '', zitat: '', themen: [] });
      return { zurueck: { status: 'notiert', kuerzel: kuerzel(id) }, getan: { art: 'gedanke', id } };
    }
    if (ruf.name === 'ansehen') {
      const l = [...new Set((a.dinge || []).map(k => dingAn(buch, k)))].filter(d => d && (d.art === 'bild' || d.art === 'skizze')).slice(0, ANSEHEN), bilder = [], ohne = [];
      for (const d of l) { const q = await bildVon(sb, ich, d, true).catch(() => null); if (q?.bild) bilder.push({ type: 'input_text', text: '{{' + kuerzel(d.id) + '}}' }, { type: 'input_image', image_url: q.bild, detail: 'auto' }); else ohne.push(kuerzel(d.id)) }
      return { zurueck: { status: bilder.length ? 'ok' : 'keine_bilder', gezeigt: bilder.length / 2, ...(ohne.length ? { nicht_lesbar: ohne } : {}) }, ...(bilder.length ? { bilder } : {}) };
    }
    if (ruf.name === 'thema') {
      const name = s(a.name).replace(/\s+/g, ' ').trim().slice(0, 80), satz = a.satz ? s(a.satz).trim().slice(0, 400) : '', neuerName = a.neuer_name ? s(a.neuer_name).replace(/\s+/g, ' ').trim().slice(0, 80) : ''; if (!name) return { zurueck: { status: 'ohne_namen' } };
      const T = () => sb.from('office_notizbuch_themen'), unbekannt = [], dinge = l => [...new Set((l || []).map(k => { const d = dingAn(buch, k); if (!d) unbekannt.push(s(k)); return d }))].filter(Boolean), dazu = dinge(a.dazu), raus = dinge(a.raus).filter(d => !dazu.includes(d));
      let t = buch.themen.find(x => schlicht(x.name) === schlicht(name)); const neu = !t; if (neu && !dazu.length && !satz) return { zurueck: { status: 'thema_nicht_gefunden', themen: buch.themen.map(x => x.name) } };
      if (!t) { const z = muss(await T().insert({ person: ich, name: neuerName || name, satz, von: 'ich', fest: true }).select('id').single()); t = { id: z.id, name: neuerName || name, satz, von: 'ich', fest: true, dinge: [], raus: [] }; buch.themen.push(t) }
      else if (neuerName && neuerName !== t.name || satz && satz !== t.satz) { const x = { name: neuerName || t.name, satz: satz || t.satz, fest: true }; muss(await T().update(x).eq('id', t.id).select('id')); Object.assign(t, x) }
      const zeilen = [...dazu.map(d => [d, false]), ...raus.map(d => [d, true])].map(([d, weg]) => ({ thema_id: t.id, ding: d.id, person: ich, von: 'ich', raus: weg, ...spalte(d) }));
      if (zeilen.length) muss(await sb.from('office_notizbuch_zuordnung').upsert(zeilen, { onConflict: 'thema_id,ding' }).select('ding'));
      t.dinge = [...new Set([...t.dinge, ...dazu.map(d => d.id)])].filter(id => !raus.some(d => d.id === id)); for (const d of buch.dinge) d.themen = buch.themen.filter(x => x.dinge.includes(d.id)).map(x => x.name);
      return { zurueck: { status: 'ok', thema: t.name, dinge_darin: t.dinge.length, dazu: dazu.length, raus: raus.length, ...(unbekannt.length ? { unbekannte_kuerzel: unbekannt } : {}) }, getan: { art: 'thema', id: t.id, name: t.name, neu, dazu: dazu.length, raus: raus.length, dinge: t.dinge.length } };
    }
  } catch (e) { console.error('Office notebook action not stored', ruf.name, s(e?.message).slice(0, 60)); return { zurueck: { status: 'nicht_gespeichert' } } }
  return { zurueck: { status: 'unbekannt' } };
}
/** Worum es geht, wenn die Person ein Ding oder ein Thema vor sich hat: steht vor ihrer Frage. */
export function worum(buch, { ding = null, thema = null } = {}) {
  if (ding) return 'Vor mir liegt aus meinem Buch {{' + kuerzel(ding.id) + '}}: ' + zeile(ding, 2400) + (ding.themen.length ? ' [Thema: ' + ding.themen.join(', ') + ']' : '');
  if (!thema) return ''; const l = thema.dinge.map(id => buch.dinge.find(d => d.id === id)).filter(Boolean); return 'Vor mir liegt mein Thema «' + thema.name + '»' + (thema.satz ? ': ' + thema.satz : '.') + (l.length ? ' Dazu gehören ' + l.slice(0, 80).map(d => '{{' + kuerzel(d.id) + '}}').join(' ') : ' Es ist noch leer.');
}
