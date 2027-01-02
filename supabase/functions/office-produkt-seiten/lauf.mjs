// Ein Lauf der Nacht für die Links der Produktbibliothek (index.ts ruft ihn). Das Netz kommt von außen (rufe), damit die Prüfung ohne Netz geht.
import { alle } from '../_office/alle.mjs';
import { adresse, beurteilen, faellig, zeile } from '../_office/produkt-seite.mjs';
import { grundDagegen } from '../_office/robots.mjs';

export const KOPF = { 'User-Agent': 'TBA-Office/1.0 (Titus Bernhard Architekten; Produktbibliothek)', Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'de,en;q=0.7' };
const BUCKET = 'office-produkte', GRENZE = 1_500_000, FRIST = 15000, ZUGLEICH = 4, PAUSE = 1200;

// Höchstens so viel von einer Seite, wie nötig ist, um den Namen des Produkts zu finden.
async function text(r, grenze) {
  const leser = r.body?.getReader(); if (!leser) return '';
  const teile = []; let n = 0;
  while (n < grenze) { const { done, value } = await leser.read(); if (done) break; teile.push(value); n += value.length; }
  await leser.cancel().catch(() => {});
  const ganz = new Uint8Array(n); let i = 0;
  for (const t of teile) { ganz.set(t, i); i += t.length; }
  return new TextDecoder().decode(ganz);
}

/** Eine Seite ansehen, jeder Weiterleitung nach, aber nur an gewöhnliche Adressen und nur, wo das Haus es erlaubt. → {status, ziel, html} oder {grund} */
export async function ansehen(start, { rufe, haeuser }) {
  const holeRobots = async url => { const r = await rufe(url, { headers: KOPF, redirect: 'follow', signal: AbortSignal.timeout(FRIST) }); return { status: r.status, text: await text(r, 2e5) }; };
  let url = adresse(start);
  for (let i = 0; i < 6; i++) {
    if (!url) return { grund: 'adresse' };
    const grund = await grundDagegen(url, holeRobots, haeuser); if (grund) return { grund };
    const r = await rufe(url, { headers: KOPF, redirect: 'manual', signal: AbortSignal.timeout(FRIST) });
    const weiter = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null;
    if (!weiter) { if (r.status === 200) return { status: 200, ziel: url, html: await text(r, GRENZE) }; await r.body?.cancel(); return { status: r.status, ziel: url, html: '' }; }
    await r.body?.cancel(); url = adresse(new URL(weiter, url).href);
  }
  return { grund: 'leitet_im_kreis' };
}

/** nur: bestimmte Produkte statt der fälligen. probe: nichts schreiben, nichts abräumen, dafür das Ergebnis je Produkt. */
export async function lauf({ sb, rufe = fetch, probe = false, nur = [], warte = ms => new Promise(ok => setTimeout(ok, ms)), jetzt = () => new Date() }) {
  const produkte = await alle(() => sb.from('office_produkte').select('id,name,serie,hersteller,quelle_url').eq('typ', 'produkt').eq('archiviert', false).not('quelle_url', 'is', null).order('id'));
  const seiten = await alle(() => sb.from('office_produkt_seiten').select('produkt_id,url,stand,genannt,weg_male,weg_seit,stimmt_am,geprueft_am').order('produkt_id'));
  if (produkte.error || seiten.error) throw new Error('lesen: ' + (produkte.error || seiten.error).message);
  const alt = new Map(seiten.data.map(s => [s.produkt_id, s]));
  const dran = nur.length ? produkte.data.filter(p => nur.includes(p.id) && adresse(p.quelle_url)) : faellig(produkte.data, seiten.data, +jetzt());
  // Je Haus eine Reihe, nacheinander und mit Pause; verschiedene Häuser zugleich.
  const reihen = new Map(); for (const p of dran) { const h = new URL(p.quelle_url).hostname; reihen.set(h, [...(reihen.get(h) || []), p]); }
  const warten = [...reihen.values()], haeuser = new Map(), ergebnis = [];
  await Promise.all(Array.from({ length: ZUGLEICH }, async () => {
    for (let reihe = warten.shift(); reihe; reihe = warten.shift()) for (const [i, p] of reihe.entries()) {
      if (i) await warte(PAUSE);
      const vorher = alt.get(p.id), gleich = vorher?.url === p.quelle_url; let urteil;
      try {
        const a = await ansehen(p.quelle_url, { rufe, haeuser });
        urteil = a.grund ? { stand: 'offen', grund: a.grund } : beurteilen({ ...p, url: p.quelle_url }, a, !!(gleich && vorher.genannt));
      } catch (e) { urteil = { stand: 'offen', grund: 'antwort_keine: ' + String(e?.message || e).slice(0, 50) }; }
      ergebnis.push({ p, z: zeile(p, urteil, vorher, jetzt()) });
    }
  }));
  const zahl = stand => ergebnis.filter(x => x.z.stand === stand).length;
  const bericht = { produkte: produkte.data.length, angesehen: ergebnis.length, da: zahl('da'), weg: zahl('weg'), offen: zahl('offen'), abgeraeumt: 0 };
  const verwaist = await sb.rpc('office_produkt_dateien_ohne_eintrag', { p_anzahl: 40 });
  if (verwaist.error) throw new Error('dateien: ' + verwaist.error.message);
  if (probe) return { ...bericht, ohne_eintrag: verwaist.data.length, einzeln: ergebnis.map(({ p, z }) => ({ name: p.name, hersteller: p.hersteller, stand: z.stand, grund: z.grund, male: z.weg_male })) };
  if (ergebnis.length) { const r = await sb.from('office_produkt_seiten').upsert(ergebnis.map(x => x.z), { onConflict: 'produkt_id' }); if (r.error) throw new Error('schreiben: ' + r.error.message); }
  if (verwaist.data.length) { const r = await sb.storage.from(BUCKET).remove(verwaist.data); if (r.error) throw new Error('abraeumen: ' + r.error.message); bericht.abgeraeumt = r.data?.length || 0; }
  return bericht;
}
