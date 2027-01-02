// Ein kleiner Supabase-Client für Tests gegen die lokale Supabase im CI (22.12.2026): so viel von supabase-js, wie die
// Module des Office brauchen, mit echten Sitzungen über REST, also mit dem echten Schema und den echten RLS-Regeln. Nie
// Produktion: die Adresse muss lokal sein. Schlüssel und Token werden nie ausgegeben.
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';

export function umgebung() {
  const env = Object.fromEntries(execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8' }).split(/\r?\n/)
    .map(l => /^([A-Z0-9_]+)=("?)(.*)\2$/.exec(l.trim())).filter(Boolean).map(m => [m[1], m[3]]));
  const url = env.API_URL || '', apikey = env.ANON_KEY || env.PUBLISHABLE_KEY || '';
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !apikey) { console.error('Lokale Supabase nicht gefunden.'); process.exit(1); }
  return { url, apikey, dienst: env.SERVICE_ROLE_KEY || '', secret: env.JWT_SECRET || 'super-secret-jwt-token-with-at-least-32-characters-long' };
}
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
// app: weitere Angaben im Token, etwa {client_id, session_id} einer verbundenen App.
export function token({ secret }, sub, app = {}) {
  const jetzt = Math.floor(Date.now() / 1000), kopf = b64({ alg: 'HS256', typ: 'JWT' }), inhalt = b64(sub === 'dienst' ? { role: 'service_role', iat: jetzt, exp: jetzt + 3600 } : { sub, role: 'authenticated', aud: 'authenticated', iat: jetzt, exp: jetzt + 3600, ...app });
  return kopf + '.' + inhalt + '.' + createHmac('sha256', secret).update(kopf + '.' + inhalt).digest('base64url');
}
// hole: ein anderes fetch, etwa mit Abrissen; was dann nicht ankommt, sieht aus wie in supabase-js (Status 0).
export function sitzung(env, sub, { hole = fetch, app = {}, koepfe = {} } = {}) {
  const { url, apikey } = env, kopf = { apikey, Authorization: 'Bearer ' + token(env, sub, app), ...koepfe };
  const wert = v => v === null ? 'null' : String(v);
  const rufe = async (pfad, o = {}) => {
    let r; try { r = await hole(url + pfad, { ...o, headers: { ...kopf, Accept: 'application/json', ...(o.headers || {}) } }); } catch (e) { return { data: null, error: { code: '', message: e.name + ': ' + e.message }, status: 0 }; }
    const text = await r.text(); let body = null; try { body = text ? JSON.parse(text) : null; } catch { body = { message: text.slice(0, 200) }; }
    return r.ok ? { data: body, error: null, status: r.status, count: Number((r.headers.get('content-range') || '').split('/')[1]) || null } : { data: null, error: { code: body?.code || String(r.status), message: body?.message || body?.error || 'HTTP ' + r.status }, status: r.status };
  };
  return {
    from(table) {
      const st = { op: 'GET', p: [], sel: null, ein: '', body: undefined, head: false }, q = {};
      q.select = (c, o) => { st.sel = String(c || '*').replace(/\s+/g, ''); if (o?.head) st.head = true; return q; };
      q.insert = v => { st.op = 'POST'; st.body = v; return q; }; q.upsert = (v, o = {}) => { st.op = 'POST'; st.body = v; st.up = o; if (o.onConflict) st.p.push(['on_conflict', o.onConflict]); return q; }; q.or = t => { st.p.push(['or', '(' + t + ')']); return q; }; q.update = v => { st.op = 'PATCH'; st.body = v; return q; }; q.delete = () => { st.op = 'DELETE'; return q; };
      for (const k of ['eq', 'neq', 'gt', 'gte', 'lt', 'lte']) q[k] = (c, v) => { st.p.push([c, k + '.' + wert(v)]); return q; };
      q.is = (c, v) => { st.p.push([c, 'is.' + wert(v)]); return q; }; q.like = (c, v) => { st.p.push([c, 'like.' + String(v).replaceAll('%', '*')]); return q; }; q.ilike = (c, v) => { st.p.push([c, 'ilike.' + String(v)]); return q; }; q.not = (c, o, v) => { st.p.push([c, 'not.' + o + '.' + wert(v)]); return q; };
      q.in = (c, l) => { st.p.push([c, 'in.(' + l.map(x => '"' + String(x).replace(/["\\]/g, '\\$&') + '"').join(',') + ')']); return q; };
      // Mehrere Sortierungen stehen in einer Angabe, mit Komma: So macht es supabase-js, und von zweien zählte sonst nur eine.
      q.order = (c, o = {}) => { const s = c + (o.ascending === false ? '.desc' : '.asc') + (o.nullsFirst === undefined ? '' : o.nullsFirst ? '.nullsfirst' : '.nullslast'), da = st.p.find(x => x[0] === 'order'); if (da) da[1] += ',' + s; else st.p.push(['order', s]); return q; }; q.limit = n => { st.p.push(['limit', String(n)]); return q; }; q.range = (von, bis) => { st.p.push(['offset', String(von)], ['limit', String(bis - von + 1)]); return q; };
      q.single = () => { st.ein = 'genau'; return q; }; q.maybeSingle = () => { st.ein = 'einer'; return q; };
      const lauf = async () => {
        const u = new URLSearchParams(); if (st.sel) u.set('select', st.sel); else if (st.op === 'GET') u.set('select', '*');
        for (const [c, v] of st.p) u.append(c, v);
        const r = await rufe('/rest/v1/' + table + '?' + u, { method: st.op, ...(st.body === undefined ? {} : { body: JSON.stringify(st.body) }),
          headers: { ...(st.body === undefined ? {} : { 'Content-Type': 'application/json' }), Prefer: [st.up ? 'resolution=' + (st.up.ignoreDuplicates ? 'ignore' : 'merge') + '-duplicates' : '', st.op === 'GET' ? '' : st.sel ? 'return=representation' : 'return=minimal', st.head ? 'count=exact' : ''].filter(Boolean).join(',') } });
        if (r.error) { r.error.message = table + ': ' + String(r.error.message).slice(0, 300); return r; }
        if (st.head) return { data: null, error: null, count: r.count };
        if (st.ein) { const l = [].concat(r.data ?? []); return st.ein === 'genau' && l.length !== 1 ? { data: null, error: { code: 'PGRST116', message: table + ': ' + l.length + ' Zeilen' } } : { data: l[0] ?? null, error: null }; }
        return r;
      };
      q.then = (ja, nein) => lauf().then(ja, nein); return q;
    },
    rpc: (name, args) => rufe('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(args || {}), headers: { 'Content-Type': 'application/json' } }),
    storage: { from: bucket => ({
      upload: async (pfad, file, o = {}) => rufe('/storage/v1/object/' + bucket + '/' + pfad, { method: 'POST', body: Buffer.from(await file.arrayBuffer()), headers: { 'Content-Type': o.contentType || 'application/octet-stream' } }),
      download: async pfad => { const r = await hole(url + '/storage/v1/object/' + bucket + '/' + pfad, { headers: kopf }); return r.ok ? { data: await r.blob(), error: null } : { data: null, error: { code: String(r.status), message: (await r.text()).slice(0, 200) } }; },
      createSignedUploadUrl: async pfad => { const r = await rufe('/storage/v1/object/upload/sign/' + bucket + '/' + pfad, { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }); return r.error ? r : { data: { signedUrl: url + '/storage/v1' + r.data.url, path: pfad }, error: null }; },
      createSignedUrls: async (pfade, sekunden) => { const r = await rufe('/storage/v1/object/sign/' + bucket, { method: 'POST', body: JSON.stringify({ expiresIn: sekunden, paths: pfade }), headers: { 'Content-Type': 'application/json' } }); return r.error ? r : { data: r.data.map(x => ({ error: x.error, path: x.path, signedUrl: x.signedURL ? url + '/storage/v1' + x.signedURL : null })), error: null }; },
      list: async (prefix, o = {}) => rufe('/storage/v1/object/list/' + bucket, { method: 'POST', body: JSON.stringify({ prefix, limit: 100, offset: 0, sortBy: { column: 'name', order: 'asc' }, ...o }), headers: { 'Content-Type': 'application/json' } }),
      remove: async pfade => rufe('/storage/v1/object/' + bucket, { method: 'DELETE', body: JSON.stringify({ prefixes: pfade }), headers: { 'Content-Type': 'application/json' } })
    }) }
  };
}
