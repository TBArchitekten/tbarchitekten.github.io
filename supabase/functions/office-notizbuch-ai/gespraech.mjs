/* Notizbuch: eine Frage an Sofia, von der Datenbank über die KI zurück ins Gespräch (02.01.2027, Claude). Ohne Deno, damit die Tests es wirklich laufen lassen:
   sb ist die Sitzung der Person, hole der Aufruf ins Netz, verbrauch schreibt auf, was es gekostet hat. Gelesen wird nur, was die Person selbst lesen darf.
   Bittet sie darum, ordnet Sofia im Buch oder sieht sich Bilder an (handgriffe.mjs); dann geht es in einer weiteren Runde weiter, und die Antwort bleibt eine. */
import { GRENZE, MODEL, eingabe, ereignisse, hierMarkiert, quellen, textTeil, titelAus } from './core.mjs';
import { leitung, schritt, woran } from './anfrage.mjs';
import { HANDGRIFFE, greife, worum } from './handgriffe.mjs';
import { bildVon } from './sehen.mjs';
import { alsListe, buchLaden } from '../_office/notizbuch-buch.mjs';
const nein = (status, error) => ({ fehler: { status, error } }), RUNDEN = 5;

/** f: die geprüfte Frage aus core.mjs. → {fehler: {status, error}} oder {strom, arbeit}; arbeit endet, wenn die Antwort im Gespräch steht.
 * @param {{sb: any, ich: string, f: any, secret: string, hole?: typeof fetch, verbrauch: (x: any) => Promise<unknown>, frist?: number}} x */
export async function frage({ sb, ich, f, secret, hole = fetch, verbrauch, frist = 120000 }) {
  // Der Text, das Buch der Person und das Gespräch bisher, in einem Zug.
  const leer = Promise.resolve({ data: null, error: null });
  const [text, fassung, buch, verlauf] = await Promise.all([
    f.text ? sb.from('office_notizbuch_texte').select('id,titel,autor,jahr,art,ki,sprache,inhalt').eq('id', f.text).maybeSingle() : leer,
    f.text && f.sprache ? sb.from('office_notizbuch_fassungen').select('sprache,titel,inhalt').eq('text_id', f.text).eq('sprache', f.sprache).maybeSingle() : leer,
    buchLaden(sb, ich).catch(e => { console.error('Office notebook not readable', String(e?.message || '').slice(0, 80)); return null }),
    sb.from('office_notizbuch_nachrichten').select('wer,inhalt,dazu,kennung').eq('gespraech_id', f.gespraech).order('nr', { ascending: false }).limit(GRENZE.verlauf + 2)
  ]);
  if (text.error || fassung.error || !buch || verlauf.error) return nein(503, 'notebook_unavailable');
  const ding = f.ding ? buch.dinge.find(d => d.id === f.ding) : null, thema = f.thema ? buch.themen.find(t => t.id === f.thema) : null;
  if (f.text && !text.data || f.ding && !ding || f.thema && !thema) return nein(403, 'no_access');
  // Dieselbe Frage noch einmal, weil die Verbindung riss: Die Antwort gibt es schon.
  const alt = [...(verlauf.data || [])].reverse(), da = alt.find(m => m.wer === 'sofia' && m.kennung === f.kennung);
  if (da) return { strom: new Blob([schritt({ t: da.inhalt }), schritt({ ende: { quellen: da.dazu?.quellen || [], ganz: !da.dazu?.unvollstaendig, ...(da.dazu?.getan ? { getan: da.dazu.getan } : {}) } })]).stream(), arbeit: Promise.resolve() };

  // Jede Anfrage wird vor dem bezahlten Aufruf gezählt, ohne Person; ein Tageslimit gibt es nicht.
  const { data: erlaubt, error: zaehler } = await sb.rpc('office_projektdokument_ai_consume_request');
  if (zaehler) return nein(503, 'office_ai_quota_unavailable'); if (erlaubt !== true) return nein(403, 'ai_request_not_allowed');
  const dazu = f.stelle || (ding ? { ding: ding.id } : thema ? { thema_id: thema.id, thema_name: thema.name } : null);
  const g = await sb.from('office_notizbuch_gespraeche').upsert({ id: f.gespraech, text_id: f.text, ding: f.ding, thema_id: f.thema, titel: titelAus(f.frage) }, { onConflict: 'id', ignoreDuplicates: true });
  const q = g.error ? g : await sb.from('office_notizbuch_nachrichten').upsert({ gespraech_id: f.gespraech, kennung: f.kennung, wer: 'ich', inhalt: f.frage, dazu }, { onConflict: 'gespraech_id,kennung,wer', ignoreDuplicates: true });
  if (q.error) { console.error('Office notebook question not stored', String(q.error.code || '')); return nein(503, 'notebook_unavailable') }

  // Gelesen wird in einer anderen Sprache: Dann spricht Sofia über diese Fassung.
  const liest = text.data && { ...text.data, original: text.data.sprache, ...(fassung.data || {}) }, teil = liest ? textTeil(liest, { absatz: f.stelle?.stellen[0].a ?? f.absatz, frage: f.frage }) : null;
  const hier = f.text ? buch.dinge.filter(d => d.text_id === f.text) : [], notizen = [hierMarkiert(hier), alsListe(buch, { hoechstens: f.text ? GRENZE.buchBeimLesen : GRENZE.buch, ohne: d => !!f.text && d.text_id === f.text })].filter(Boolean).join('\n\n');
  // Hat sie ein Bild vor sich, sieht Sofia es auch.
  const bild = ding && (ding.art === 'bild' || ding.art === 'skizze') ? (await bildVon(sb, ich, ding).catch(() => null))?.bild || '' : '';
  const weiter = eingabe({ text: teil?.text, notizen, verlauf: alt.filter(m => m.kennung !== f.kennung), frage: f.frage, stelle: f.stelle, worum: worum(buch, { ding, thema }), bild });
  const abbruch = new AbortController(), uhr = setTimeout(() => abbruch.abort(), frist);
  const rufe = ohneGriffe => hole('https://api.openai.com/v1/responses', { method: 'POST', signal: abbruch.signal, headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, store: false, stream: true, include: ['reasoning.encrypted_content'], max_output_tokens: GRENZE.antwort, reasoning: { effort: 'low' }, prompt_cache_options: { mode: 'implicit', ttl: '30m' },
      tools: [{ type: 'web_search', search_context_size: 'low' }, ...HANDGRIFFE], tool_choice: ohneGriffe ? 'none' : 'auto', input: weiter }) });
  let r; try { r = await rufe(false) } catch (e) { clearTimeout(uhr); console.error('Office notebook AI request did not start', String(e?.name || '')); return nein(504, 'ai_timeout_or_network') }
  if (!r.ok || !r.body) { clearTimeout(uhr); console.error('Office notebook AI provider failed', r.status, r.ok ? '' : await woran(r)); return nein(502, r.status === 429 ? 'ai_quota_exhausted' : 'ai_provider_unavailable') }

  // Legt jemand auf, geht das Lesen weiter: Die Antwort steht dann im Gespräch.
  const { strom, sende, schliesse } = leitung();
  const arbeit = (async () => {
    let antwort = '', grund = '', ganz = false; const belege = new Map(), getan = [];
    try {
      for (let runde = 1; ; runde++) {
        let fertig = null, puffer = '', hier = ''; const leser = r.body.getReader(), schrift = new TextDecoder();
        while (!grund) {
          const { done, value } = await leser.read(); if (done) break; const neu = [];
          puffer = ereignisse(puffer + schrift.decode(value, { stream: true }), e => {
            if (e.type === 'response.output_text.delta' && e.delta) { const t = (!hier && antwort ? '\n\n' : '') + e.delta; hier += e.delta; antwort += t; neu.push({ t }) }
            else if (e.type === 'response.web_search_call.searching') neu.push({ sucht: true });
            else if (e.type === 'response.completed' || e.type === 'response.incomplete') fertig = e.response;
            else if (e.type === 'response.failed' || e.type === 'error') grund = 'ai_provider_unavailable';
          });
          for (const x of neu) void sende(x);
        }
        await verbrauch({ funktion: 'notizbuch', modell: MODEL, payload: fertig || {}, details: { text: !!teil, stelle: !!f.stelle, bild: !!bild, runde, zeichen: (teil?.text.length || 0) + notizen.length } });
        for (const x of quellen(fertig)) belege.set(x.url, x); ganz = fertig?.status === 'completed';
        const griffe = (fertig?.output || []).filter(x => x?.type === 'function_call'); if (!griffe.length || grund || runde >= RUNDEN) break;
        // Was die KI erzeugt hat, geht unverändert in die nächste Runde, dazu, was dabei herauskam.
        weiter.push(...fertig.output); const bilder = [];
        for (const ruf of griffe) { const z = await greife({ sb, ich, buch, ruf }); weiter.push({ type: 'function_call_output', call_id: ruf.call_id, output: JSON.stringify(z.zurueck) }); if (z.bilder) bilder.push(...z.bilder); if (z.getan) { getan.push(z.getan); void sende({ getan: z.getan }) } }
        if (bilder.length) weiter.push({ role: 'user', content: bilder }); ganz = false;
        r = await rufe(runde + 1 >= RUNDEN); if (!r.ok || !r.body) { console.error('Office notebook AI provider failed', r.status, r.ok ? '' : await woran(r)); grund = r.status === 429 ? 'ai_quota_exhausted' : 'ai_provider_unavailable'; break }
      }
    } catch (e) { grund = 'ai_timeout_or_network'; ganz = false; console.error('Office notebook AI stream broke', String(e?.name || '')) } finally { clearTimeout(uhr) }
    // Getan ist getan: Bleibt danach die Antwort aus, steht wenigstens da, was geschah.
    const inhalt = antwort.trim() || (getan.length ? 'Das ist erledigt.' : ''), l = [...belege.values()].slice(0, 6);
    if (inhalt) {
      const dazu = { ...(l.length ? { quellen: l } : {}), ...(getan.length ? { getan: getan.slice(0, 12) } : {}), ...(ganz ? {} : { unvollstaendig: true }) };
      const { error } = await sb.from('office_notizbuch_nachrichten').upsert({ gespraech_id: f.gespraech, kennung: f.kennung, wer: 'sofia', inhalt: inhalt.slice(0, 60000), dazu: Object.keys(dazu).length ? dazu : null }, { onConflict: 'gespraech_id,kennung,wer', ignoreDuplicates: true });
      if (error) console.error('Office notebook answer not stored', String(error.code || ''));
    }
    if (inhalt && !antwort.trim()) void sende({ t: inhalt });
    void sende(inhalt ? { ende: { quellen: l, ganz, ...(getan.length ? { getan } : {}) } } : { fehler: grund || 'ai_incomplete' });
    await schliesse();
  })();
  return { strom, arbeit };
}
