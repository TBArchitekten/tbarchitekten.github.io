// TBA Office · Der Aufruf des Modells für «Baurecht» (26.12.2026, Claude). Ein Ort für beide Wege, auf denen das Haus gelesen wird: beim Öffnen des Reiters
// (office-baurecht-ai, mit der Sitzung der Person) und alle zehn Minuten nach neuen Unterlagen (office-projekt-check). Antworten kommen nach festem Schema;
// geprüft werden sie in haus-lesen.mjs. Nie steht der Text einer Anfrage im Protokoll.
/** @param {{aufgabe:string,anweisung:string,eingabe:string,schema:object}} a
    @param {{schluessel:string,modell:string,verbrauch?:(payload:any)=>Promise<unknown>,frist?:number,hole?:any}} o */
export async function rufeModell(a, { schluessel, modell, verbrauch, frist = 110000, hole = fetch }) {
  const r = await hole('https://api.openai.com/v1/responses', {
    method: 'POST', signal: AbortSignal.timeout(frist), headers: { Authorization: 'Bearer ' + schluessel, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modell, store: false, max_output_tokens: 14000, reasoning: { effort: 'medium' }, instructions: a.anweisung,
      input: [{ role: 'user', content: [{ type: 'input_text', text: a.eingabe }] }], text: { format: { type: 'json_schema', name: 'office_baurecht_' + a.aufgabe + '_v1', strict: true, schema: a.schema } } })
  });
  if (!r.ok) { const f = await r.json().catch(() => null); throw new Error(('modell_' + r.status + ' ' + String(f?.error?.code || f?.error?.type || '')).trim().slice(0, 80)); }
  const payload = await r.json(); await verbrauch?.(payload);
  if (payload?.status === 'incomplete') throw new Error(('modell_unvollstaendig ' + String(payload?.incomplete_details?.reason || '')).trim().slice(0, 80));
  const t = (payload?.output || []).flatMap(o => o?.content || []).filter(x => x?.type === 'output_text').map(x => x.text).join('');
  try { return JSON.parse(t); } catch { throw new Error('modell_unlesbar'); }
}
