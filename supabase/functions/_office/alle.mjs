/* TBA Office · Lange Listen in den Funktionen des Servers (23.12.2026, Claude).
   Die Datenbank gibt höchstens 1.000 Zeilen auf einmal und sagt nicht, dass etwas fehlt; auch ein höheres Limit ändert daran nichts.
   alle(frage) holt sie in Scheiben. frage() baut die Abfrage jedes Mal neu, mit einer festen Reihenfolge (zuletzt nach id); die Antwort
   sieht aus wie die einer einzelnen Abfrage. Auf den Seiten macht dasselbe TBA_NETZ.alle() (shared/netz.js). */
export async function alle(frage, { je = 1000, hoechstens = 20000 } = {}) {
  const data = [];
  for (let i = 0; i < hoechstens; i += je) {
    const r = await frage().range(i, i + je - 1);
    if (r.error) return r;
    data.push(...(r.data || []));
    if ((r.data || []).length < je) break;
  }
  return { data, error: null };
}
