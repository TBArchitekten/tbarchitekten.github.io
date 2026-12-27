// Amtliche Fassungen, die es nur als PDF gibt: welche Dateien eine Seite des Landes anbietet und was auf einem Blatt wo steht. Ohne Netz; das Holen steht in index.ts.

const zeichen = s => s.replace(/&(?:amp|#38);/g, '&').replace(/&(?:quot|#34);/g, '"').replace(/&(?:nbsp|#160);/g, ' ').replace(/&auml;/g, 'ä').replace(/&ouml;/g, 'ö').replace(/&uuml;/g, 'ü').replace(/&Auml;/g, 'Ä').replace(/&Ouml;/g, 'Ö').replace(/&Uuml;/g, 'Ü').replace(/&szlig;/g, 'ß').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const glatt = s => zeichen(String(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Die Verweise einer Seite: [[Adresse, Worte]], jede Adresse einmal; nur ganze Adressen des Netzes. */
export function links(html, basis) {
  const r = new Map();
  for (const m of String(html || '').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[1]), titel = /\btitle\s*=\s*"([^"]*)"/i.exec(m[1]); if (!h) continue;
    let u; try { u = new URL(zeichen(h[1] ?? h[2] ?? h[3]).trim(), basis); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue; u.hash = ''; const worte = glatt(m[2]) || glatt(titel?.[1] || '');
    if (!r.has(u.href) || !r.get(u.href) && worte) r.set(u.href, worte.slice(0, 200));
  }
  return [...r];
}

/** Ein Blatt: {n, breit, hoch, stuecke: [[links, oben, Schriftgröße, Breite, Text]]}; oben zählt vom oberen Rand. */
export async function blatt(pdf, n) {
  const s = await pdf.getPage(n), [, , breit, hoch] = s.view, rund = x => Math.round(x * 10) / 10, t = await s.getTextContent();
  return { n, breit, hoch, stuecke: t.items.filter(x => x.str?.trim()).map(x => [rund(x.transform[4]), rund(hoch - x.transform[5]), rund(x.height), rund(x.width), x.str]) };
}
