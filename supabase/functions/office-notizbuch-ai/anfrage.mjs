// TBA Office · Notizbuch: eine Anfrage an die KI, die eine feste Form zurückgibt (02.01.2027, Claude). Für Lektüren (lektuere.mjs) und Übersetzungen (fassung.mjs);
// das Gespräch mit Sofia läuft Wort für Wort und hat seinen eigenen Weg (gespraech.mjs). Ohne Deno, damit die Tests es wirklich laufen lassen.
import { auftragUndInhalt } from '../_office/ki-anfrage.mjs';

/* Eine Leitung zur Seite, ein Ereignis nach dem anderen. Legt jemand auf, wird nur noch gearbeitet, nicht mehr gesendet. */
export const schritt = x => new TextEncoder().encode('data: ' + JSON.stringify(x) + '\n\n');
export function leitung() {
  const { readable, writable } = new TransformStream(), feder = writable.getWriter(); let hoert = true;
  // Hört niemand mehr zu, leert sich die Leitung vielleicht nie: Dann schließt die Zeit.
  return { strom: readable, sende: async x => { if (hoert) try { await feder.write(schritt(x)) } catch { hoert = false } }, schliesse: () => Promise.race([feder.close().catch(() => {}), new Promise(ok => setTimeout(ok, 5000))]) };
}

/** Was schiefging, in einem Wort, das die Seite versteht: guthaben, zeit, ki. */
export class Panne extends Error { constructor(grund, mehr = '') { super(mehr || grund); this.grund = grund; } }
/** Woran der KI-Anbieter sich stieß, für das Protokoll: nur Art, Kennung und Feld, nie der Wortlaut, denn darin kann stehen, was die Person geschrieben hat. */
export async function woran(r) { try { const e = JSON.parse(await r.text())?.error || {}; return [e.type, e.code, e.param].filter(x => typeof x === 'string').join(' ').slice(0, 160) } catch { return '' } }
const ausgabe = p => p?.output_text || (p?.output || []).filter(x => x?.type === 'message').flatMap(x => x.content || []).filter(x => x?.type === 'output_text').map(x => x.text).join('');

/** → {wert, payload}. form: {name, schema}. netz: Die KI sucht und liest im Netz; was sie dort geöffnet hat, steht in payload.
 * inhalt: Text, oder Teile, zum Beispiel ein Bild mit Text. ersatz: ein zweites Modell, falls der Anbieter das erste ablehnt (nicht freigeschaltet, Feld unbekannt).
 * @param {{modell: string, auftrag: string, inhalt: string|any[], form: {name: string, schema: any}, ersatz?: string, aufwand?: string, hoechstens?: number, netz?: string|null, frist?: number, secret: string, hole?: typeof fetch, verbrauch: (x: any) => Promise<unknown>, details?: any}} x */
export async function frageKi(x) {
  const { modell, auftrag, inhalt, form, ersatz = '', aufwand = 'low', hoechstens = 8000, netz = null, frist = 120000, secret, hole = fetch, verbrauch, details = {} } = x;
  const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), frist); let r, payload;
  try {
    r = await hole('https://api.openai.com/v1/responses', { method: 'POST', signal: abbruch.signal, headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modell, store: false, max_output_tokens: hoechstens, reasoning: { effort: aufwand }, ...auftragUndInhalt(auftrag, Array.isArray(inhalt) ? inhalt : [{ type: 'input_text', text: inhalt }]),
        ...(netz ? { tools: [{ type: 'web_search', search_context_size: netz }], tool_choice: 'auto', include: ['web_search_call.action.sources'] } : {}), text: { format: { type: 'json_schema', name: form.name, strict: true, schema: form.schema } } }) });
    if (!r.ok) {
      console.error('Office notebook AI provider failed', form.name, modell, r.status, await woran(r)); if (ersatz && [400, 403, 404].includes(r.status)) return await frageKi({ ...x, modell: ersatz, ersatz: '' });
      throw new Panne(r.status === 429 ? 'guthaben' : 'ki');
    }
    payload = await r.json();
  } catch (e) { if (e instanceof Panne) throw e; console.error('Office notebook AI request did not complete', form.name, String(e?.name || '')); throw new Panne('zeit') } finally { clearTimeout(uhr) }
  await verbrauch({ funktion: 'notizbuch', modell, payload, details });
  try { return { wert: JSON.parse(ausgabe(payload)), payload } } catch { console.error('Office notebook AI answer not readable', form.name, String(payload?.status || ''), String(payload?.incomplete_details?.reason || '')); throw new Panne('ki') }
}
