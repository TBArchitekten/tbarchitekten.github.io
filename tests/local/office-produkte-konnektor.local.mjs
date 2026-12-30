// Produkte aus einem Chat in die Bibliothek (30.12.2026): die echte Datenbank-Schnittstelle und der echte Dateidienst, die Werkzeuge mit ihrem
// eigenen Code, die Anmeldung wie beim Konnektor des Office in Claude. Firmen und Produkte sind erfunden. Läuft nur im CI, nach
// tests/sql/office-verbundene-apps-fixtures.sql (Person A aus office-werkzeug-lesen-fixtures.sql, zwei erfundene Apps).
import assert from 'node:assert/strict';
import { umgebung, sitzung } from './rest-client.mjs';
import { createOfficeProdukteTools } from '../../supabase/functions/office-mcp/office-produkte.mjs';
const env = umgebung(), A = 'a1000000-0000-4000-8000-0000000000a1';
const CLAUDE = { client_id: 'aa000000-0000-4000-8000-0000000000c2', session_id: 'aa000000-0000-4000-8000-0000000000d2' };
const sb = sitzung(env, A, { app: CLAUDE }), t = createOfficeProdukteTools({ sb, userId: A }), muss = r => { assert.equal(r.error, null, JSON.stringify(r.error)); return r.data; };
let zahl = 0;
const pruefe = async (name, f) => { try { await f(); zahl++; console.log('ok · ' + name); } catch (e) { console.error('FEHLER · ' + name + '\n' + String(e?.stack || e).slice(0, 1800)); process.exitCode = 1; } };

const marke = crypto.randomUUID().slice(0, 6), firma = 'Lamellenhaus ' + marke, name = 'Falte ' + marke;
const PDF = Buffer.from('%PDF-1.4\n% Datenblatt ' + marke + '\n%%EOF\n'), bild = n => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('Foto ' + n + ' ' + marke), Buffer.from([0xff, 0xd9])]);
const inhalt = { 'Datenblatt Falte.pdf': PDF, 'Falte.jpg': bild(1), 'Falte eingebaut.jpg': bild(2) };
const datei = (n, art, mehr = {}) => ({ name: n, art, mime: /pdf$/.test(n) ? 'application/pdf' : 'image/jpeg', bytes: inhalt[n].length, ...mehr });
const paket = () => ({
  hersteller: [{ firma, website: 'https://lamellenhaus.invalid', ansprechpartner: 'Vertrieb in Deutschland: Badladen e.K., Tel. +49 40 000000' }],
  produkte: [{ name, hersteller: firma, kategorie: 'kamine', serie: 'Falte', beschreibung: 'Ofen aus gefaltetem Stahl.', quelle_url: 'https://lamellenhaus.invalid/falte',
    merkmale: [{ feld: 'Gewicht', wert: '98 kg', seite: 2, datei: 'Datenblatt Falte.pdf' }, { feld: 'Brennstoff', wert: 'Holz' }], fehlend: ['Wirkungsgrad', 'Gewicht'],
    preise: [{ betrag: 1240, einheit: 'St', stand: '2026-12-30', datei: 'Datenblatt Falte.pdf', seite: 3 }],
    dateien: [datei('Datenblatt Falte.pdf', 'datenblatt', { seiten: 3, gelesen: true }), datei('Falte.jpg', 'bild'), datei('Falte eingebaut.jpg', 'bild')] }],
});
const hoch = d => fetch(d.url, { method: 'PUT', headers: { 'content-type': d.mime }, body: inhalt[d.name] });
const eintrag = async () => muss(await sb.from('office_produkte').select('*').eq('name', name).eq('archiviert', false));
let erste, id;

await pruefe('Aufnehmen: Eintrag als Entwurf, Hersteller im Katalog, je Datei eine Adresse', async () => {
  const [alt] = muss(await sb.from('office_produkte').insert({ name: 'Ältere Falte ' + marke, typ: 'produkt', kategorie: 'kamine', hersteller: firma + ' GmbH' }).select('id'));
  erste = await t.addProducts(paket()); id = erste.produkte[0].id;
  // Ein Produkt der Firma, das schon da war, hängt jetzt auch an ihr.
  assert.equal(erste.hersteller[0].verknuepft, 1); assert.ok(muss(await sb.from('office_produkte').select('hersteller_id').eq('id', alt.id))[0].hersteller_id);
  muss(await sb.from('office_produkte').update({ archiviert: true }).eq('id', alt.id).select('id'));
  assert.deepEqual([erste.produkte[0].stand, erste.hersteller[0].stand, erste.dateien.length], ['neu', 'neu im Katalog', 3]);
  const [e] = await eintrag(); assert.deepEqual([e.status, e.kategorie, e.created_by, e.fehlend], ['entwurf', 'kamine', A, ['Wirkungsgrad']], 'was da ist, fehlt nicht mehr');
  const [h] = muss(await sb.from('office_hersteller').select('*').eq('id', e.hersteller_id)); assert.deepEqual([h.firma, h.kategorien, h.website], [firma, ['kamine'], 'https://lamellenhaus.invalid']);
});

await pruefe('Die Dateien gehen ohne Anmeldung an ihre Adresse; was fehlt, wird genannt; danach zeigt jede Angabe auf ihr Dokument', async () => {
  const [pdf, vorn, zweites] = erste.dateien; for (const d of [pdf, vorn]) { const r = await hoch(d); assert.ok(r.ok, d.name + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); }
  const halb = await t.addProductFiles({ dateien: erste.dateien }); assert.deepEqual([halb.gespeichert, halb.nicht_angekommen], [2, ['Falte eingebaut.jpg']]);
  assert.ok((await hoch(zweites)).ok); assert.ok(!(await hoch(vorn)).ok, 'eine Datei wird nicht überschrieben');
  const ganz = await t.addProductFiles({ text: JSON.stringify({ dateien: erste.dateien.map(({ url: _, ...d }) => d) }) }); assert.deepEqual([ganz.gespeichert, ganz.schon_da], [1, 2]);
  const doks = muss(await sb.from('office_produkt_dokumente').select('*').eq('produkt_id', id)), blatt = doks.find(d => d.art === 'datenblatt'), [e] = await eintrag();
  assert.deepEqual([doks.length, blatt.size_bytes, blatt.mime_type, blatt.seiten, !!blatt.gelesen_am], [3, PDF.length, 'application/pdf', 3, true]);
  assert.equal(e.merkmale.find(m => m.feld === 'Gewicht').dokument_id, blatt.id); assert.equal(e.merkmale.find(m => m.feld === 'Brennstoff').dokument_id, null);
  const [p] = muss(await sb.from('office_produkt_preise').select('*').eq('produkt_id', id)); assert.deepEqual([Number(p.betrag), p.dokument_id, p.seite, p.art], [1240, blatt.id, 3, 'listenpreis_material']);
  assert.deepEqual(Buffer.from(await muss(await sb.storage.from('office-produkte').download(blatt.storage_path)).arrayBuffer()), PDF);
});

await pruefe('Noch einmal dasselbe: nichts doppelt. Was ein Mensch geprüft hat, bleibt; Neues kommt dazu', async () => {
  const zwei = await t.addProducts({ text: JSON.stringify(paket()) }); assert.deepEqual([zwei.produkte[0].stand, zwei.produkte[0].id, zwei.dateien, zwei.hersteller[0].stand], ['schon da', id, [], 'unverändert']);
  muss(await sb.from('office_produkte').update({ status: 'geprueft' }).eq('id', id).select('id'));
  const mehr = paket(); mehr.produkte[0].merkmale = [{ feld: 'Gewicht', wert: '12 kg' }, { feld: 'Wirkungsgrad', wert: '81 %' }]; mehr.produkte[0].dateien = []; mehr.produkte[0].preise = []; mehr.produkte[0].beschreibung = 'Anders.';
  const drei = await t.addProducts(mehr), [e] = await eintrag(); assert.deepEqual(drei.produkte[0].ergaenzt, ['Wirkungsgrad']);
  assert.deepEqual([e.status, e.beschreibung, e.fehlend, e.merkmale.map(m => m.wert)], ['geprueft', 'Ofen aus gefaltetem Stahl.', [], ['98 kg', 'Holz', '81 %']]);
  assert.equal((await eintrag()).length, 1); assert.equal(muss(await sb.from('office_hersteller').select('id').eq('firma', firma)).length, 1);
});

await pruefe('Suchen findet den Eintrag mit Angaben, Preis und Dokumenten; ein fremder Pfad wird nicht eingetragen', async () => {
  const r = await t.searchProducts({ query: 'falte ' + marke, kategorie: 'kamine' }); assert.equal(r.anzahl, 1);
  assert.deepEqual([r.produkte[0].preise_netto[0].betrag, r.produkte[0].dokumente.length, r.produkte[0].stand], [1240, 3, 'geprüft']);
  const fremd = { ...erste.dateien[0], pfad: erste.dateien[0].pfad.replace(A, crypto.randomUUID()) }; await assert.rejects(t.addProductFiles({ dateien: [fremd] }), /passt nicht zu dem, was add_products genannt hat/);
});

// Was dieser Test angelegt hat, nimmt er wieder mit: Die Tests danach zählen ihre eigenen Zeilen.
if (id) { await sb.storage.from('office-produkte').remove(erste.dateien.map(d => d.pfad)); await sb.from('office_produkte').update({ archiviert: true }).eq('id', id).select('id'); }
await sb.from('office_hersteller').update({ archiviert: true }).eq('firma', firma).select('id');
console.log(zahl + ' geprüft');
