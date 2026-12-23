// Jede Abfrage im Quelltext nennt Tabellen, Spalten und Beziehungen, die es gibt (23.12.2026). Eine vergessene oder falsch
// geschriebene Spalte fiel sonst erst auf, wenn jemand die Seite öffnete; eine mehrdeutige Beziehung (PGRST201) auch dann nur dort.
// Läuft im CI gegen die lokale Supabase, frisch migriert: Aus Seiten und Funktionen werden alle Ketten .from('tabelle').select('…')
// mit ihren Filtern gelesen und einmal gestellt, mit limit=0; gelesen wird also keine Zeile. Nie Produktion (rest-client.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { umgebung, token } from './rest-client.mjs';

const wurzel = fileURLToPath(new URL('../../', import.meta.url)), OHNE = new Set(['node_modules', '.git', 'docs', 'tests', 'scripts', 'hub']);
// Tabellen von Window, die es im Office nicht gibt: Die geerbten Ansichten dazu sind verborgen (Issue #117). Die Liste wird nur kürzer.
const WINDOW = new Set(['sofia_skills', 'minds_surface_items', 'minds_surface_feedback', 'minds_feed_jobs', 'isabella_research_queue', 'minds_idea_workspaces', 'minds_idea_messages', 'minds_window_code_jobs']);
const FILTER = new Set(['eq', 'neq', 'in', 'is', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'not', 'contains', 'overlaps', 'order']);

// Die Aufrufe hinter .from('x'): [[name, erstes Argument als fester Text oder null], …], bis die Kette endet.
export function kette(t, pos) {
  const l = [];
  for (;;) {
    const k = /^\s*\??\.(\w+)\s*\(/.exec(t.slice(pos, pos + 80)); if (!k) return l;
    let j = pos + k[0].length, tief = 1, q = ''; const a = j;
    for (; j < t.length && tief; j++) { const c = t[j]; if (q) { if (c === '\\') j++; else if (c === q) q = ''; } else if (c === "'" || c === '"' || c === '`') q = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) tief--; }
    const arg = t.slice(a, j - 1), m = /^\s*(['"`])((?:(?!\1)[^\\])*)\1\s*(,|$)/.exec(arg);
    l.push([k[1], m && !(m[1] === '`' && m[2].includes('${')) ? m[2] : null]); pos = j;
  }
}
function* dateien(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith('.') || OHNE.has(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) yield* dateien(p); else if (/\.(js|mjs|ts|html)$/.test(e.name)) yield p; } }

const fragen = new Map(); let offen = 0;
for (const p of dateien(wurzel)) {
  const t = fs.readFileSync(p, 'utf8'), rel = path.relative(wurzel, p), pages = /^pages\//.test(rel);
  for (const m of t.matchAll(/(\w*)\s*\??\.from\(\s*(['"`])(\w+)\2\s*\)/g)) {
    // Die Seite Pages spricht mit zwei Datenbanken; hier zählt nur, was sie das Office fragt.
    if (m[1] === 'storage' || /storage\s*$/.test(t.slice(Math.max(0, m.index - 10), m.index)) || pages && m[1] !== 'office' || WINDOW.has(m[3])) continue;
    const l = kette(t, m.index + m[0].length), sel = l.find(([n]) => n === 'select');
    if (sel && sel[1] === null) offen++;
    const filter = [...new Set(l.filter(([n, a]) => FILTER.has(n) && a && !a.includes('.') && !a.includes('(')).map(([, a]) => a))].sort(), wo = rel + ':' + t.slice(0, m.index).split('\n').length;
    const k = JSON.stringify([m[3], (sel?.[1] || '*').replace(/\s+/g, ''), filter]); if (!fragen.has(k)) fragen.set(k, []); fragen.get(k).push(wo);
  }
}
assert.ok(fragen.size > 400, 'gefunden: ' + fragen.size);

const env = umgebung(), kopf = { apikey: env.apikey, Authorization: 'Bearer ' + (/^ey/.test(env.dienst) ? env.dienst : token(env, 'dienst')) }, fehler = [];
// Was die Datenbank an der Frage selbst auszusetzen hat; fehlende Rechte des Dienstes sind hier kein Fehler.
const FALSCH = /^(42703|42P01|42883|PGRST1\d\d|PGRST20\d)$/;
const stelle = async (tab, sel, filter = []) => {
  const u = new URLSearchParams({ select: sel, limit: '0' }); for (const f of filter) u.append(f, 'not.is.null');
  const r = await fetch(env.url + '/rest/v1/' + tab + '?' + u, { headers: kopf }); if (r.ok) { await r.arrayBuffer(); return ''; }
  const b = await r.json().catch(() => ({})); return FALSCH.test(String(b.code || '')) ? b.code + ' ' + tab + ': ' + b.message : '';
};
// Gegenprobe: Was falsch ist, fällt auch auf.
for (const [tab, sel, filter] of [['office_projects', 'id,gibt_es_nicht'], ['office_projects', 'id', ['gibt_es_nicht']], ['office_projects', 'id,office_push_kram(id)'], ['gibt_es_nicht', 'id']]) assert.notEqual(await stelle(tab, sel, filter), '', tab + ' ' + sel);
for (const [k, wo] of fragen) { const f = await stelle(...JSON.parse(k)); if (f) fehler.push(f + ' (' + wo.join(', ') + ')'); }
assert.deepEqual(fehler, []);
console.log('ok · ' + fragen.size + ' verschiedene Abfragen aus dem Quelltext, jede mit Tabellen, Spalten und Beziehungen, die es gibt (bei ' + offen + ' Stellen setzt erst das Programm die Spalten zusammen: dort nur Tabelle und Filter)');
