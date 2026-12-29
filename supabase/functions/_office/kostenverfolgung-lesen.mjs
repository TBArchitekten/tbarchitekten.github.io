// TBA Office · Was der Assistent aus der Kostenverfolgung liest (29.12.2026, Claude, Auftrag Gari). Gerechnet wird mit demselben Kern wie auf der Seite
// (kostenverfolgung-kern.js, Kopie, per Test gleich), gelesen mit der Sitzung der Person: Aufträge, Nachträge und Rechnungen gibt die Datenbank nur dem
// Projektteam. Wer nicht dazugehört, bekommt das gesagt und keine Zahlen; ohne die Aufträge wären sie falsch. Nur lesen.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const s = (t, n = 200) => String(t ?? '').replace(/\s+/gu, ' ').trim().slice(0, n);
const geld = c => c === null || c === undefined ? null : (Number(c) / 100).toFixed(2);
const wort = t => s(t).toLocaleLowerCase('de').normalize('NFD').replace(/[\u0300-\u036f]/gu, '');
const kompakt = o => Object.fromEntries(Object.entries(o).filter(([, v]) => !(v === '' || v === null || v === undefined || Array.isArray(v) && !v.length)));

/** Ob die Person zum Projekt gehört, wie private.office_projekt_zugang. @param {any} sb @param {string} projekt @param {string} ich */
async function gehoertDazu(sb, projekt, ich) {
  const [m, p, t] = await Promise.all([sb.from('office_members').select('role').eq('user_id', ich).limit(1), sb.from('office_projects').select('projektleiter_id').eq('id', projekt).limit(1), sb.from('office_project_members').select('user_id').eq('project_id', projekt).eq('user_id', ich).limit(1)]);
  return m.data?.[0]?.role === 'admin' || p.data?.[0]?.projektleiter_id === ich || !!t.data?.length;
}
/**
 * @param {any} sb Client mit der Sitzung der Person (RLS). @param {{id:string}} projekt
 * @param {any} d Rechenkerne {R, K, L, P, D, E, G, KV} und ich (Kennung der Person)
 * @param {{ve?:any, suche?:any, heute?:string}} a
 */
export async function verfolgungLesen(sb, projekt, { R, K, L, P, D, E, G, KV, ich = '' } = {}, { ve = '', suche = '', heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }) } = {}) {
  if (!R || !K || !L || !P || !D || !G || !KV) return { status: 'nicht_verfuegbar' };
  if (UUID.test(ich) && !await gehoertDazu(sb, projekt.id, ich)) return { status: 'nur_projektteam', guidance: 'Orders, supplements and invoices are visible to the project team only. Say so; give no figures.' };
  const muss = (r, was) => { if (r?.error) throw new Error('lesen_' + was); return r?.data || []; }, eq = q => q.eq('project_id', projekt.id), kann = async q => { try { const r = await q; return r?.error ? [] : r?.data || []; } catch { return []; } };
  const [ko, au, na, re, va, vg, ge, an, li] = await Promise.all([
    eq(sb.from('office_kosten_instances').select('id,phase,updated_at,state')).eq('is_archived', false).limit(12), eq(sb.from('office_auftraege').select('*')).eq('is_archived', false).limit(300), eq(sb.from('office_nachtraege').select('*')).limit(1000),
    eq(sb.from('office_rechnungen').select('id,auftrag_id,art,nr,nummer,datum,eingegangen_am,gefordert_cent,geprueft_cent,einbehalt_cent,skonto_cent,zahlbar_cent,stand,geprueft_am,bezahlt_am,bezahlt_cent,pruefung')).limit(1000),
    eq(sb.from('office_vergaben').select('id,titel,ve,updated_at,is_archived,state')).limit(300), eq(sb.from('office_kostenvergleiche').select('id,titel,updated_at,is_archived,state')).order('updated_at', { ascending: false }).limit(300),
    kann(sb.from('office_gewerke').select('code,name,stlb,block,reihenfolge,vorlauf_wochen,witterung,aliase,aktiv').order('reihenfolge').limit(200)), kann(eq(sb.from('office_projekt_angaben').select('schluessel,wert')).eq('schluessel', 'kostenverfolgung').limit(1)),
    kann(eq(sb.from('office_projektdokumente').select('id')).eq('art', 'entscheidungsliste').limit(1))]);
  const wahl = an[0]?.wert || {}, kosten = KV.welcheKosten(muss(ko, 'kosten').filter(k => k.state?.schema === R.SCHEMA), wahl), kobe = kosten[0];
  if (!kobe) return { status: 'keine_kostenberechnung', guidance: 'Cost tracking starts with a Kostenberechnung as budget; this project has none. Never guess costs.' };
  const staende = await kann(sb.from('office_kosten_versions').select('id,instance_id,label,created_at,abgegeben_am,stufe:state->>stufe').in('instance_id', kosten.map(k => k.id)).order('created_at', { ascending: false }).limit(200)), st = KV.welchesBudget(staende, wahl);
  const stand = st ? (await kann(sb.from('office_kosten_versions').select('id,state').eq('id', st.id).limit(1)))[0]?.state : null, budget = stand?.schema === R.SCHEMA ? stand : null;
  const zeilen = li[0] ? (await kann(sb.from('office_projektdokument_zeilen').select('id,nr,daten').eq('dokument_id', li[0].id).order('nr', { ascending: true }).limit(1000))).filter(z => z.daten?.status === 'entschieden') : [];
  const heil = f => { try { return f(); } catch { return null; } };
  // Fehlt eine Auskunft, fehlt sie nicht still: Ohne die Vergaben wäre die Prognose falsch.
  const auftraege = muss(au, 'auftraege'), gilt = (r, was, feld) => KV.geltende(muss(r, was), auftraege, feld);
  const x = KV.bilde({ budget, heute: kobe.state, auftraege, nachtraege: muss(na, 'nachtraege'), rechnungen: muss(re, 'rechnungen'), vergaben: gilt(va, 'vergaben', 'vergabe_id').filter(v => v.state?.lv).map(v => heil(() => KV.ausVergabe(v, { L, P, D }))).filter(Boolean),
    vergleiche: gilt(vg, 'vergleiche', 'kostenvergleich_id').map(v => heil(() => KV.ausKostenvergleich(v, { K, R, kobe: kobe.state }))).filter(Boolean), entscheidungen: E ? heil(() => E.faelle({ zeilen, stand: kobe.state, id: kobe.id, R })) || [] : [], katalog: G.index(ge.length ? ge : null), tag: heute, R });
  return inWorten(x, { KV, L, ve, suche, budget: budget ? 'abgegeben am ' + KV.deTag(s(st.abgegeben_am || st.created_at, 10)) + (st.label ? ' («' + s(st.label, 80) + '»)' : '') : 'die Kostenberechnung, wie sie heute steht', titelKg: kg => R.katalogTitel(kobe.state, kg) || '' });
}

/** Die Prognose und ihre Einheiten als knappe Antwort. Eine einzelne Einheit (ve oder suche) kommt ganz. */
export function inWorten(x, { KV, L, ve = '', suche = '', budget = '', titelKg = () => '' }) {
  const name = e => s([e.nr, e.titel || (e.kg ? 'KG ' + e.kg + ' ' + titelKg(e.kg) : 'Ohne Gewerk')].filter(Boolean).join(' '), 160), 
    // Auf den Cent, glatte Beträge ohne «,00»
    euro = c => L.euro(BigInt(c ?? 0)).replace(',00', ''), nr = t => s(t, 20).replace(/^ve\s*/iu, '').replace(/^0+(?=\d)/u, '').toLowerCase(), ws = wort(suche).split(' ').filter(w => w.length > 1).slice(0, 8);
  const alle = [...x.einheiten, ...x.neben], passend = alle.filter(e => (!s(ve) || nr(e.nr) === nr(ve)) && ws.every(w => wort([name(e), e.auftrag?.firma, ...e.nachtraege.map(n => n.n.titel)].join(' ')).includes(w))), eng = !!s(ve) || ws.length > 0, ganz = eng && passend.length <= 3;
  const einheit = e => {
    const b = KV.bedingungen(e.auftrag?.bedingungen);
    return kompakt({ ve: s(e.nr, 20), titel: name(e).replace(e.nr ? e.nr + ' ' : '', ''), stand: KV.satz(e), firma: s(e.auftrag?.firma, 160), budget_netto: geld(e.budget), lv_netto: geld(e.lv), auftrag_netto: e.auftrag ? geld(e.auftrag.auftrag_cent) : null, auftrag_am: s(e.auftrag?.auftrag_am, 10),
      nachtraege_netto: e.nachtraege.length ? geld(e.nachtrag) : null, prognose_netto: geld(e.prognose), unterschied_netto: geld(e.delta), abgerechnet_netto: e.auftragNetto === null ? null : geld(e.abgerechnet),
      ...(ganz ? { zahlung: e.auftragNetto === null ? '' : [b.einbehalt ? b.einbehalt + ' % Sicherheitseinbehalt' : '', b.skonto && b.skonto_tage ? b.skonto + ' % Skonto binnen ' + b.skonto_tage + ' Tagen' : '', 'Abschlag fällig nach ' + b.frist_abschlag + ' Tagen'].filter(Boolean).join(', '),
        nachtraege: e.nachtraege.map(({ n, cent, ohneBetrag }) => 'N' + n.nr + ' ' + s(n.titel) + ': ' + (ohneBetrag ? 'noch ohne Betrag' : euro(cent) + ' netto') + ', ' + (KV.GRUND[n.grund] || '') + ', ' + (KV.STAND_NACHTRAG[n.stand] || '') + (n.entschieden_am ? ' am ' + KV.deTag(n.entschieden_am) : '') + (n.stand === 'abgelehnt' ? ' (zählt nicht)' : '') + (s(n.text) ? '; ' + s(n.text, 200) : '')),
        rechnungen: e.rechnungen.zeilen.map(z => { const f = KV.fristen(z.r, b); return KV.rechnungName(z.r) + (s(z.r.nummer) ? ' (Nr. ' + s(z.r.nummer, 60) + ')' : '') + ', eingegangen am ' + KV.deTag(z.r.eingegangen_am) + ': bis dahin geleistet ' + euro(z.leistung) + ' netto' + (z.zaehlt ? ', davon neu ' + euro(z.diese) : '') + '; ' + (KV.STAND_RECHNUNG[z.r.stand] || '') +
          (z.r.stand === 'bezahlt' ? ' am ' + KV.deTag(z.r.bezahlt_am) + ' mit ' + euro(z.r.bezahlt_cent) + ' brutto' : z.r.stand === 'geprueft' ? ', zu zahlen ' + euro(z.r.zahlbar_cent) + ' brutto' : '') + (['offen', 'geprueft'].includes(z.r.stand) ? (f.skonto ? ', Skonto bis ' + KV.deTag(f.skonto) : '') + ', fällig am ' + KV.deTag(f.faellig) : '') + (s(z.r.pruefung?.vermerk) ? '; Vermerk: ' + s(z.r.pruefung.vermerk, 300) : ''); }),
        positionen_der_kostenberechnung: e.positionen.slice(0, 60).map(p => 'KG ' + p.kg + ' ' + s((p.c || p.b)?.p?.titel, 100) + ': ' + (p.von === p.nach ? euro(p.nach) : 'im Budget ' + euro(p.von) + ', heute ' + euro(p.nach))) } : {}) });
  };
  const zuTun = x.zuTun.filter(t => !eng || passend.includes(t.einheit)).slice(0, 20).map(t => t.art === 'nachtrag' ? 'Nachtrag entscheiden: N' + t.nachtrag.nr + ' ' + s(t.nachtrag.titel) + ', ' + name(t.einheit) + ', ' + euro(t.cent) + ' netto'
    : (t.art === 'pruefen' ? 'Rechnung prüfen: ' : 'Zahlung offen: ') + KV.rechnungName(t.rechnung) + ', ' + name(t.einheit) + ', ' + (t.zahlen === null ? euro(t.cent) + ' netto' : euro(t.zahlen) + ' brutto') + (t.skonto ? ', mit Skonto bis ' + KV.deTag(t.skonto) : '') + (t.spaet ? ', war fällig am ' : ', fällig am ') + KV.deTag(t.faellig));
  const u = x.summe, hinweise = x.hinweise.map(h => h.art === 'ohne_budget' ? '«' + s(h.titel) + '» zählt noch nicht: ' + (h.bei ? 'Die Positionen dazu stehen schon bei ' + h.bei.map(t => '«' + s(t) + '»').join(' und ') + '.' : 'Es ist keiner Position der Kostenberechnung zugeordnet.')
    : h.art === 'luecke' ? 'Zu Teilen des Angebots «' + s(h.titel) + '» steht im Budget nichts (' + s(h.zeilen.map(z => z.titel + ' ' + euro(z.cent)).join('; '), 400) + '). Steht es dort an anderer Stelle, zählt es doppelt, bis es jemand zuordnet.' : h.art === 'ohne_betrag' ? h.zahl + (h.zahl === 1 ? ' Position hat' : ' Positionen haben') + ' noch keinen Betrag; so lange ist die Prognose zu niedrig.' : 'Entscheidung ' + s(h.nr, 8) + ' ' + s(h.titel) + ' ist noch nicht in der Kostenberechnung.');
  return kompakt({ status: eng && !passend.length ? 'nicht_gefunden' : 'ok', budget_ist: budget, prognose_netto: geld(u.prognose), budget_netto: geld(u.budget), unterschied_netto: geld(u.delta), abgerechnet_netto: geld(u.abgerechnet), beauftragt_noch_abzurechnen_netto: geld(u.beauftragt), noch_zu_vergeben_netto: geld(u.offen),
    warum: x.ursachen.map(q => q.titel + ': ' + (q.cent > 0n ? '+' : '') + euro(q.cent) + (q.text ? ' (' + q.text + ')' : '')), zu_tun: zuTun, vergabeeinheiten: (eng && passend.length ? passend : alle).map(e => eng && !passend.length ? name(e) : einheit(e)), hinweise,
    hinweis: ganz ? 'Beträge netto; was zu zahlen ist, brutto.' : 'Beträge netto. Eine Einheit mit Nachträgen, Rechnungen und Fristen: ve oder suche angeben. Die Prognose nimmt je Einheit die jüngste Auskunft: Schlussrechnung, Auftrag mit Nachträgen, Vorschlag, Angebot, LV, Kostenberechnung.' });
}
