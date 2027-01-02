/* Notizbuch: eine Frage an Sofia, von der Datenbank über die KI zurück ins Gespräch (02.01.2027, Claude). Ohne Deno, damit die Tests es wirklich laufen lassen:
   sb ist die Sitzung der Person, hole der Aufruf ins Netz, verbrauch schreibt auf, was es gekostet hat. Gelesen wird nur, was die Person selbst lesen darf. */
import { GRENZE, MODEL, eingabe, ereignisse, festgehalten, quellen, textTeil, titelAus } from './core.mjs';

const schritt = x => new TextEncoder().encode('data: ' + JSON.stringify(x) + '\n\n'), nein = (status, error) => ({ fehler: { status, error } });

/** f: die geprüfte Frage aus core.mjs. → {fehler: {status, error}} oder {strom, arbeit}; arbeit endet, wenn die Antwort im Gespräch steht.
 * @param {{sb: any, ich: string, f: any, secret: string, hole?: typeof fetch, verbrauch: (x: any) => Promise<unknown>, frist?: number}} x */
export async function frage({ sb, ich, f, secret, hole = fetch, verbrauch, frist = 110000 }) {
  // Der Text, was die Person festgehalten hat und das Gespräch bisher, in einem Zug.
  const leer = Promise.resolve({ data: null, error: null }), hat = f.text || '00000000-0000-0000-0000-000000000000';
  const [text, fassung, hier, sonst, gedanken, verlauf] = await Promise.all([
    f.text ? sb.from('office_notizbuch_texte').select('id,titel,autor,jahr,art,ki,sprache,inhalt').eq('id', f.text).maybeSingle() : leer,
    f.text && f.sprache ? sb.from('office_notizbuch_fassungen').select('sprache,titel,inhalt').eq('text_id', f.text).eq('sprache', f.sprache).maybeSingle() : leer,
    f.text ? sb.from('office_notizbuch_marken').select('stellen,zitat,kommentar').eq('person', ich).eq('text_id', f.text).order('created_at', { ascending: false }).limit(60) : leer,
    sb.from('office_notizbuch_marken').select('zitat,kommentar,text:office_notizbuch_texte(titel,autor)').eq('person', ich).neq('text_id', hat).order('created_at', { ascending: false }).limit(30),
    sb.from('office_notizbuch_eintraege').select('inhalt,am').eq('person', ich).in('art', ['text', 'sprache']).order('am', { ascending: false }).limit(12),
    sb.from('office_notizbuch_nachrichten').select('wer,inhalt,dazu,kennung').eq('gespraech_id', f.gespraech).order('nr', { ascending: false }).limit(GRENZE.verlauf + 2)
  ]);
  if (text.error || fassung.error || hier.error || sonst.error || gedanken.error || verlauf.error) return nein(503, 'notebook_unavailable');
  if (f.text && !text.data) return nein(403, 'no_access');
  // Dieselbe Frage noch einmal, weil die Verbindung riss: Die Antwort gibt es schon.
  const alt = [...(verlauf.data || [])].reverse(), da = alt.find(m => m.wer === 'sofia' && m.kennung === f.kennung);
  if (da) return { strom: new Blob([schritt({ t: da.inhalt }), schritt({ ende: { quellen: da.dazu?.quellen || [], ganz: !da.dazu?.unvollstaendig } })]).stream(), arbeit: Promise.resolve() };

  // Jede Anfrage wird vor dem bezahlten Aufruf gezählt, ohne Person; ein Tageslimit gibt es nicht.
  const { data: erlaubt, error: zaehler } = await sb.rpc('office_projektdokument_ai_consume_request');
  if (zaehler) return nein(503, 'office_ai_quota_unavailable'); if (erlaubt !== true) return nein(403, 'ai_request_not_allowed');
  const g = await sb.from('office_notizbuch_gespraeche').upsert({ id: f.gespraech, text_id: f.text, titel: titelAus(f.frage) }, { onConflict: 'id', ignoreDuplicates: true });
  const q = g.error ? g : await sb.from('office_notizbuch_nachrichten').upsert({ gespraech_id: f.gespraech, kennung: f.kennung, wer: 'ich', inhalt: f.frage, dazu: f.stelle }, { onConflict: 'gespraech_id,kennung,wer', ignoreDuplicates: true });
  if (q.error) { console.error('Office notebook question not stored', String(q.error.code || '')); return nein(503, 'notebook_unavailable') }

  // Gelesen wird in einer anderen Sprache: Dann spricht Sofia über diese Fassung.
  const liest = text.data && { ...text.data, original: text.data.sprache, ...(fassung.data || {}) }, teil = liest ? textTeil(liest, { absatz: f.stelle?.stellen[0].a ?? f.absatz, frage: f.frage }) : null;
  const notizen = festgehalten({ hier: hier.data || [], sonst: (sonst.data || []).map(m => ({ ...m, ...(m.text || {}) })), gedanken: gedanken.data || [] });
  const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), frist); let r;
  try {
    r = await hole('https://api.openai.com/v1/responses', { method: 'POST', signal: abbruch.signal, headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, store: false, stream: true, max_output_tokens: GRENZE.antwort, reasoning: { effort: 'low' }, prompt_cache_options: { mode: 'implicit', ttl: '30m' },
        tools: [{ type: 'web_search', search_context_size: 'low' }], tool_choice: 'auto', input: eingabe({ text: teil?.text, notizen, verlauf: alt.filter(m => m.kennung !== f.kennung), frage: f.frage, stelle: f.stelle }) }) });
  } catch (e) { clearTimeout(uhr); console.error('Office notebook AI request did not start', String(e?.name || '')); return nein(504, 'ai_timeout_or_network') }
  if (!r.ok || !r.body) { clearTimeout(uhr); console.error('Office notebook AI provider failed', r.status); await r.body?.cancel(); return nein(502, r.status === 429 ? 'ai_quota_exhausted' : 'ai_provider_unavailable') }

  // Legt jemand auf, geht das Lesen weiter: Die Antwort steht dann im Gespräch.
  const { readable, writable } = new TransformStream(), feder = writable.getWriter(); let hoert = true;
  const sende = async x => { if (hoert) try { await feder.write(schritt(x)) } catch { hoert = false } };
  const arbeit = (async () => {
    let antwort = '', fertig = null, puffer = '', grund = ''; const leser = r.body.getReader(), schrift = new TextDecoder();
    try {
      while (!grund) {
        const { done, value } = await leser.read(); if (done) break; const neu = [];
        puffer = ereignisse(puffer + schrift.decode(value, { stream: true }), e => {
          if (e.type === 'response.output_text.delta' && e.delta) { antwort += e.delta; neu.push({ t: e.delta }) }
          else if (e.type === 'response.web_search_call.searching') neu.push({ sucht: true });
          else if (e.type === 'response.completed' || e.type === 'response.incomplete') fertig = e.response;
          else if (e.type === 'response.failed' || e.type === 'error') grund = 'ai_provider_unavailable';
        });
        for (const x of neu) void sende(x);
      }
    } catch (e) { grund = 'ai_timeout_or_network'; console.error('Office notebook AI stream broke', String(e?.name || '')) } finally { clearTimeout(uhr) }
    await verbrauch({ funktion: 'notizbuch', modell: MODEL, payload: fertig || {}, details: { text: !!teil, stelle: !!f.stelle, zeichen: teil?.text.length || 0 } });
    const inhalt = antwort.trim(), ganz = fertig?.status === 'completed', belege = quellen(fertig);
    if (inhalt) {
      const dazu = { ...(belege.length ? { quellen: belege } : {}), ...(ganz ? {} : { unvollstaendig: true }) };
      const { error } = await sb.from('office_notizbuch_nachrichten').upsert({ gespraech_id: f.gespraech, kennung: f.kennung, wer: 'sofia', inhalt: inhalt.slice(0, 60000), dazu: Object.keys(dazu).length ? dazu : null }, { onConflict: 'gespraech_id,kennung,wer', ignoreDuplicates: true });
      if (error) console.error('Office notebook answer not stored', String(error.code || ''));
    }
    void sende(inhalt ? { ende: { quellen: belege, ganz } } : { fehler: grund || 'ai_incomplete' });
    // Hört niemand mehr zu, leert sich die Leitung vielleicht nie; die Antwort ist da schon gesichert.
    await Promise.race([feder.close().catch(() => {}), new Promise(ok => setTimeout(ok, 5000))]);
  })();
  return { strom: readable, arbeit };
}
