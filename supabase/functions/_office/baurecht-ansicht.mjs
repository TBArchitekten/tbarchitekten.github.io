// TBA Office · Was das Office am Haus eines Projekts schon durchgegangen ist (26.12.2026, Claude). Die Seite «Baurecht» baut dieselbe Ansicht im Browser
// (baurecht-seite.js); hier bekommen sie der Assistent und der Claude-Connector (vorschriften-lesen.mjs) und «Braucht Sie» (projekt-check.mjs). Gerechnet und
// geordnet wird beides in baurecht-kern.js. Nur lesen: mit der Sitzung der Person sieht jeder nur seine Projekte.
const s = v => v === null || v === undefined ? '' : String(v);

/** Das Ergebnis eines Hauses, oder null, wenn das Office es noch nicht gelesen hat. name: welches Haus, wenn es mehrere sind; sonst das, das die Seite zuerst zeigt.
    → was ansicht() liefert, dazu {haus, land, phase, am (zuletzt geprüft), fehlen (Bereiche, die noch ausstehen)} */
export async function baurechtAnsicht(sb, pid, { B = globalThis.TBA_BAURECHT, name = '' } = {}) {
  if (!B || !pid) return null;
  const r = await sb.from('office_baurecht').select('haus,paket,ergebnis,geprueft_am').eq('project_id', pid).not('geprueft_am', 'is', null).limit(300); if (r.error || !r.data?.length) return null;
  const vorab = r.data.filter(z => z.paket === 'vorab' && z.ergebnis?.pakete?.length), v = vorab.find(z => name && z.haus === name.slice(0, 80)) || vorab.find(z => z.ergebnis.vorgabe) || vorab[0]; if (!v) return null;
  const hier = new Map(r.data.filter(z => z.haus === v.haus).map(z => [z.paket, z])), pakete = v.ergebnis.pakete.flatMap(p => { const z = hier.get(p.id); return z ? [{ paket: p.id, ergebnis: z.ergebnis, am: z.geprueft_am }] : []; }); if (!pakete.length) return null;
  const e = await sb.from('office_baurecht_entscheide').select('regel,stand,bei').eq('project_id', pid).eq('haus', v.haus).limit(1000);
  const phase = B.phaseVon(v.ergebnis.phase || 'LPH3');
  return { haus: v.haus, land: s(v.ergebnis.land), phase, am: pakete.map(p => s(p.am)).sort().at(-1), fehlen: v.ergebnis.pakete.length - pakete.length,
    ...B.ansicht({ pakete, gesamt: hier.get('gesamt')?.ergebnis || null, entscheide: new Map((e.data || []).map(x => [x.regel, x])), phase, vorab: (v.ergebnis.nicht || []).map(x => ({ grund: x.g, refs: x.r })), anzahl: v.ergebnis.anzahl || 0 }) };
}
