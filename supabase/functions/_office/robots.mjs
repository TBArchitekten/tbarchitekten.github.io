// Was ein Haus Maschinen erlaubt: robots.txt nach RFC 9309, bevor das Office nachts eine Seite holt. Ohne Netz; das Holen steht in index.ts.
// Strenger als die Regel: Antwortet robots.txt mit 401, 403, 429 oder einem Fehler, bleibt die Seite ungelesen. Nur wo es keine gibt (404, 410), ist alles offen.

const NAME = 'tba-office';
const alsMuster = m => new RegExp('^' + m.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*').replace(/\\\$$/, '$'));
const gleich = s => { try { return decodeURI(s); } catch { return s; } };

/** Der Text von robots.txt → {regeln: [{erlaubt, muster}], pause}: die Gruppe mit unserem Namen, sonst die für alle. */
export function lesen(text) {
  const gruppen = []; let g = null, offen = false;
  for (const roh of String(text || '').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(roh.replace(/#.*$/, '')); if (!m) continue;
    const feld = m[1].toLowerCase(), wert = m[2];
    if (feld === 'user-agent') { if (!offen) { g = { namen: [], regeln: [], pause: 0 }; gruppen.push(g); offen = true; } g.namen.push(wert.toLowerCase()); continue; }
    if (!g) continue; offen = false;
    if (feld === 'allow' || feld === 'disallow') { if (wert) g.regeln.push({ erlaubt: feld === 'allow', muster: gleich(wert) }); }
    else if (feld === 'crawl-delay') g.pause = Math.max(g.pause, Number(wert) || 0);
  }
  const eigene = gruppen.filter(x => x.namen.some(n => n !== '*' && n && NAME.startsWith(n))), hier = eigene.length ? eigene : gruppen.filter(x => x.namen.includes('*'));
  return { regeln: hier.flatMap(x => x.regeln), pause: Math.max(0, ...hier.map(x => x.pause)) };
}

/** Darf unser Leser diese Adresse holen? Die längste passende Regel gilt; bei gleicher Länge die, die erlaubt. */
export function darf({ regeln }, adresse) {
  const u = new URL(adresse), pfad = gleich(u.pathname + u.search); if (pfad === '/robots.txt') return true; let beste = null;
  for (const r of regeln) if (alsMuster(r.muster).test(pfad) && (!beste || r.muster.length > beste.muster.length || r.muster.length === beste.muster.length && r.erlaubt)) beste = r;
  return !beste || beste.erlaubt;
}

/** hole(adresse) → {status, text}; wirft, wenn das Haus nicht antwortet. → '' oder der Grund, warum nicht gelesen wird. merk: Map je Lauf. */
export async function grundDagegen(adresse, hole, merk = new Map()) {
  const haus = new URL(adresse).origin;
  if (!merk.has(haus)) merk.set(haus, (async () => {
    let r; try { r = await hole(haus + '/robots.txt'); } catch (e) { return { grund: 'robots_unerreichbar: ' + String(e?.message || e).slice(0, 80) }; }
    if (r.status === 404 || r.status === 410) return { regeln: [], pause: 0 };
    if (r.status !== 200) return { grund: 'robots_' + r.status };
    return /^\s*</.test(r.text) ? { regeln: [], pause: 0 } : lesen(r.text);  // eine Webseite statt der Datei: Es gibt keine
  })());
  const x = await merk.get(haus); return x.grund || (darf(x, adresse) ? '' : 'robots_verbietet');
}
