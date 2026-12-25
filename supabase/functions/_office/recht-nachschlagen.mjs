// TBA Office · Baurecht für die Spezialisten (25.12.2026, Claude): Terminplan, Kosten und Listen haben je einen eigenen Assistenten. Geht es um eine
// Vorschrift, schlägt auch er nach, statt aus dem Gedächtnis zu antworten: Das Modell ruft «vorschriften» auf und bekommt dieselben geprüften Sätze und
// denselben amtlichen Wortlaut wie die Seite und der Assistent im Chat (vorschriften-lesen.mjs), für Land und Gebäudeklasse des Projekts. Gelesen wird mit
// der Sitzung der Person; an die Suche geht nur die Frage selbst. Wer das hier einbindet, lädt vorher
// vorschriften-{themen,verweis,laender,kern,werte,pruefen}.js.
import { vorschriftenLesen } from './vorschriften-lesen.mjs';

export const VERSION = 'recht-nachschlagen-1';
export const GRENZE = Object.freeze({ runden: 3, antwort: 26000, restMs: 45000 });
export const RECHT_WERKZEUG = Object.freeze({
  type: 'function', name: 'vorschriften', strict: true,
  description: 'Schlägt im Office nach, was gilt: geprüfte Kurzregeln mit Fundstelle und der amtliche Wortlaut, für Land und Gebäudeklasse des Projekts. Bauordnung und Verfahren (Fristen der Genehmigung), BauGB, BauNVO, Sonderbauten, Brandschutz, ' +
    'Technische Baubestimmungen und Richtlinien (Leitungen, Lüftung, Holzbau, Feuerwehrflächen), Energie, Denkmal, Nachbarrecht, Arbeitsstätten und Baustelle, HOAI mit den Grundleistungen und Besonderen Leistungen jeder Leistungsphase, Bauvertrag nach BGB, VOB/A, VOB/B. ' +
    'Vor jeder Aussage über eine Vorschrift, eine gesetzliche Frist oder ein vorgeschriebenes Maß aufrufen. Kennt das Office die Maße des Hauses, steht unter «am_haus», was daraus folgt; auf «Was gilt für unser Haus?» kommt alles; ein anderes Haus beschreibt die Frage selbst («Bürohaus, 5 Geschosse, oberster Fußboden 15,20 m: Aufzug?»), und unter «nicht_eindeutig» steht, was davon noch zu klären ist; «aendert_sich» sagt, was dort ab einem bekannten Tag anders ist. Nennt die Frage einen Tag («Fristen Bauantrag 11.01.2027»), rechnet es die Termine aus. frage: ein Thema («Baugenehmigung Fristen», «Rettungswege»), eine Fundstelle («Art. 68 BayBO», «HOAI Anlage 10 LPH 3», «§ 13 VOB/B») oder ein, zwei Wörter; ohne Namen von Personen oder Projekten.',
  parameters: Object.freeze({ type: 'object', additionalProperties: false, required: ['frage'], properties: { frage: { type: 'string' } } }),
});
export const RECHT_REGEL = 'Baurecht, HOAI, VOB, Bauvertrag: Vor jeder Aussage darüber, auch wenn sie nur nebenbei fällt, rufst du das Werkzeug vorschriften auf. Du antwortest nur aus seinem Ergebnis und nennst die Fundstelle, wie sie dort steht («Art. 68 Abs. 2 BayBO»); ' +
  'gilt etwas erst ab einem Tag oder nur für eine Gebäudeklasse, sagst du es dazu. Steht es dort nicht, sagst du das und ergänzt nichts aus dem Gedächtnis. Termine aus gesetzlichen Fristen nimmst du aus «termine» (die Frage mit dem Tag stellen) und rechnest sie nicht selbst. Bebauungsplan, Satzungen und der Vertrag des Projekts stehen nicht darin. Geht es nicht um eine Vorschrift, brauchst du es nicht.';
export const RECHT_REGEL_EN = 'Building law, permit deadlines, HOAI, VOB and construction contracts: before any statement about them call `vorschriften` (never web_search, never memory), answer only from its result and cite the stelle as given there (e.g. "Art. 68 Abs. 2 BayBO"); say so when something applies only from a certain day or ' +
  'Gebäudeklasse. Dates that follow from legal periods come from `termine` (put the day into the question: "Fristen Bauantrag 11.01.2027"), never from your own arithmetic. If it is not there, say so. It does not hold the Bebauungsplan, municipal statutes or the contract of this project. Do not call it when no rule is involved.';

/** Die Frage des Modells → das Ergebnis als Text. Dieselbe Frage wird in einem Lauf nur einmal gelesen; fällt die Datenbank aus, steht das da.
 * @param {any} sb @param {{projekt?:{id:string,name:string}|null,K?:any,L?:any,heute?:string}} [o] */
export function nachschlagenFuer(sb, { projekt = null, K = globalThis.TBA_VORSCHRIFTEN, L = globalThis.TBA_VORSCHRIFTEN_LAENDER, heute = undefined } = {}) {
  const da = new Map();
  return frage => {
    const q = String(frage ?? '').replace(/\s+/gu, ' ').trim().slice(0, 400);
    if (!da.has(q)) da.set(q, (async () => {
      try {
        const r = q.length < 2 ? { status: 'frage_fehlt', hinweis: 'Ein Thema, eine Fundstelle oder ein Wort nennen.' } : await vorschriftenLesen(sb, { frage: q }, { K, L, projekt, ...(heute ? { heute } : {}) });
        const t = JSON.stringify(r);return t.length > GRENZE.antwort ? t.slice(0, GRENZE.antwort) + ' … (gekürzt; eine Fundstelle einzeln lesen)' : t;
      } catch (e) {
        console.error('Office law lookup failed', String(e?.message || e).slice(0, 120));
        return JSON.stringify({ status: 'nicht_verfuegbar', hinweis: 'Die Vorschriften sind gerade nicht erreichbar. Das sagen und nichts aus dem Gedächtnis ergänzen.' });
      }
    })());
    return da.get(q);
  };
}
/** Der Aufruf eines Werkzeugs aus der Antwort des Modells → sein Ergebnis für die nächste Runde. */
export async function ergebnisVon(ruf, nachschlagen) {
  let a = null;try { a = JSON.parse(ruf?.arguments || '{}'); } catch { a = null; }
  return { type: 'function_call_output', call_id: ruf.call_id, output: ruf.name === RECHT_WERKZEUG.name ? await nachschlagen(a?.frage) : JSON.stringify({ status: 'unbekanntes_werkzeug' }) };
}
/**
 * Eine Anfrage, bei der das Modell zwischendurch nachschlagen darf: fragen → (vorschriften …)* → Antwort. Überlegung und Aufrufe gehen unverändert in die
 * nächste Runde (store:false, verschlüsselt). Nach GRENZE.runden Nachfragen oder wenn die Zeit knapp wird, muss es antworten.
 * @param {{body:any, sende:(body:any,runde:number)=>Promise<any>, nachschlagen:(frage:string)=>Promise<string>, rest?:()=>number}} o  sende: eine Anfrage → die Antwort des Anbieters
 */
export async function mitRecht({ body, sende, nachschlagen, rest = () => Infinity }) {
  const input = [...(body.input || [])], tools = [...(body.tools || []), RECHT_WERKZEUG];
  for (let runde = 1; ; runde++) {
    const darf = runde <= GRENZE.runden && (runde === 1 || rest() > GRENZE.restMs);
    const antwort = await sende({ ...body, input, include: [...new Set([...(body.include || []), 'reasoning.encrypted_content'])], tools, ...(darf ? {} : { tool_choice: 'none' }) }, runde);
    const out = Array.isArray(antwort?.output) ? antwort.output : [], rufe = out.filter(x => x?.type === 'function_call');
    if (!rufe.length || !darf) return antwort;
    input.push(...out.filter(x => x && typeof x === 'object'), ...await Promise.all(rufe.map(r => ergebnisVon(r, nachschlagen))));
  }
}
