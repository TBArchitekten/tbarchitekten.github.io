/* TBA Office · Auftrag und Eingabe einer Anfrage an OpenAI (28.12.2026, Claude).
   Seit GPT-5.6 merkt sich OpenAI ungefragt jede Eingabe für eine halbe Stunde und berechnet, was es sich merkt, mit dem 1,25-Fachen. Das lohnt sich nur, wo derselbe
   Anfang gleich noch einmal kommt. Einen Plan, ein Haus oder eine Seite liest das Office einmal; gleich bleibt der Auftrag davor. Also wird nur er gemerkt, und beim
   nächsten Aufruf kostet er ein Zwanzigstel. Gespräche und Werkzeuge mit mehreren Schritten brauchen das nicht: Dort kommt der ganze Anfang wieder. */
export const auftragUndInhalt = (auftrag, content) => ({
  prompt_cache_options: { mode: 'explicit', ttl: '30m' },
  input: [{ role: 'developer', content: [{ type: 'input_text', text: auftrag, prompt_cache_breakpoint: { mode: 'explicit' } }] }, { role: 'user', content }]
});
