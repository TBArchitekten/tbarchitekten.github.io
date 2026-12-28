/* TBA Office · Was das Office von sich aus liest, hat je Monat ein Budget (28.12.2026, Claude, auf Wunsch von Gari).
   Im Hintergrund lesen drei mit KI: das Baurecht, wenn sich Haus, Unterlagen oder Regeln geändert haben, nachts die Pflege des Projektwissens und der
   Projekt-Check, der offene Angaben in neuen Dokumenten sucht. Ist ihr Geld für den Monat ausgegeben, hören sie auf und machen am Ersten weiter. Wer etwas öffnet, fragt oder hochlädt, wartet nie; was das kostet, zählt hier mit, damit die Summe
   stimmt. BUDGET und PREISE stehen auch in office-uebersicht.js, die beides zeigt (Test). */
import { alle } from './alle.mjs';

/** Dollar je Kalendermonat und, wo genannt, in 24 Stunden: Ändert sich eine Regel für alle Häuser, ist nicht in einer Nacht der ganze Monat verbraucht. */
export const BUDGET = Object.freeze({ baurecht: Object.freeze({ monat: 3, tag: .5 }), wissen_pflege: Object.freeze({ monat: 3 }), projekt_check: Object.freeze({ monat: 1 }) });
// Dollar je Million Tokens: gelesen, wiederholt gelesen, geschrieben
export const PREISE = Object.freeze({ 'gpt-6.1-terra': [1, .05, 5], 'gpt-6.2-sol': [2, .1, 10], 'gpt-6.3-astra': [8, .4, 40], 'gpt-6.2-astra': [8, .4, 40], 'gpt-6-luna': [.1, .01, .5], 'gpt-6-astra': [10, 1, 50], 'gpt-5.6-luna': [.2, .02, 1.2], 'gpt-5.6-terra': [2, .2, 12], 'gpt-5.6-sol': [4, .4, 20] });
const NACH_LAENGE = Object.keys(PREISE).sort((a, b) => b.length - a.length), TEUER = [10, 1, 50], z = v => Math.max(0, Number(v) || 0);
/** Was ein Aufruf gekostet hat. Was sich OpenAI dabei merkt, kostet ein Viertel mehr (ki-anfrage.mjs); wo es nicht dabeisteht, war es alles Neue. Ein unbekanntes Modell
    zählt wie das teuerste: lieber zu früh aufhören als zu spät. */
export function dollar(x) {
  const m = String(x?.modell || '').toLowerCase(), k = NACH_LAENGE.find(n => m === n || m.startsWith(n + '-')), [ein, wieder, aus] = k ? PREISE[k] : TEUER, gelesen = z(x?.input_tokens), alt = Math.min(gelesen, z(x?.cached_input_tokens)), neu = gelesen - alt, lang = gelesen > 272000;
  const gemerkt = typeof x?.gemerkt === 'number' ? Math.min(neu, z(x.gemerkt)) : gelesen >= 1024 ? neu : 0;
  return ((neu + gemerkt / 4) * ein + alt * wieder) * (lang ? 2 : 1) / 1e6 + z(x?.output_tokens) * aus * (lang ? 1.5 : 1) / 1e6;
}
const BERLIN = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Der Erste des Monats, 0 Uhr in Berlin */
export function monatsBeginn(jetzt) {
  const m = BERLIN.format(new Date(jetzt)).slice(0, 7), mitte = Date.parse(m + '-01T00:00:00Z');
  return new Date([2, 1].map(h => mitte - h * 36e5).find(t => BERLIN.format(new Date(t)).startsWith(m + '-01 00:00')) ?? mitte);
}
/** Darf diese Arbeit im Hintergrund noch lesen? → {frei, monat, tag} (Dollar) */
export async function budget(sb, funktion, jetzt = new Date().toISOString()) {
  const b = BUDGET[funktion], ab = monatsBeginn(jetzt).getTime(), gestern = Date.parse(jetzt) - 864e5;
  const r = await alle(() => sb.from('office_ki_verbrauch').select('modell,input_tokens,cached_input_tokens,output_tokens,created_at,gemerkt:details->gemerkt').eq('funktion', funktion).gte('created_at', new Date(Math.min(ab, gestern)).toISOString()).order('id', { ascending: true }));
  if (r.error) throw new Error('ki_budget');
  let monat = 0, tag = 0;
  for (const x of r.data) { const d = dollar(x), t = Date.parse(x.created_at); if (t >= ab) monat += d; if (t >= gestern) tag += d; }
  return { frei: monat < b.monat && (!b.tag || tag < b.tag), monat, tag };
}
