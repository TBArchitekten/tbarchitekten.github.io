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

await pruefe('Die Dateien gehen ohne Anmeldung an ihre Adresse; eingetragen wird, was da ist, ohne sie aufzuzählen; danach zeigt jede Angabe auf ihr Dokument', async () => {
  const [pdf, vorn, zweites] = erste.dateien; assert.deepEqual([pdf.produkt, pdf.name, pdf.mime], [name, 'Datenblatt Falte.pdf', 'application/pdf']);
  assert.equal(muss(await sb.from('office_produkt_ablage').select('name').eq('produkt_id', id)).length, 3);
  for (const d of [pdf, zweites]) { const r = await hoch(d); assert.ok(r.ok, d.name + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); }
  const halb = await t.addProductFiles(); assert.deepEqual([halb.gespeichert, halb.nicht_angekommen, halb.produkte.length], [2, ['Falte.jpg'], 1]);
  // Derselbe Aufruf gibt für das, was fehlt, eine neue Adresse zum selben Platz.
  const noch = await t.addProducts(paket()); assert.deepEqual([noch.produkte[0].stand, noch.dateien.map(d => d.name)], ['schon da', ['Falte.jpg']]); assert.equal(new URL(noch.dateien[0].url).pathname, new URL(vorn.url).pathname);
  assert.ok((await hoch(noch.dateien[0])).ok); assert.ok(!(await hoch(pdf)).ok, 'eine Datei wird nicht überschrieben');
  const ganz = await t.addProductFiles(); assert.deepEqual([ganz.gespeichert, ganz.nicht_angekommen], [1, undefined]); assert.match((await t.addProductFiles()).hinweis, /Es wartet keine Datei/);
  assert.deepEqual(muss(await sb.from('office_produkt_ablage').select('name').eq('produkt_id', id)), []);
  const bilder = muss(await sb.from('office_produkt_dokumente').select('name').eq('produkt_id', id).eq('art', 'bild').order('created_at', { ascending: false })); assert.deepEqual(bilder.map(b => b.name), ['Falte.jpg', 'Falte eingebaut.jpg'], 'das erste Foto steht vorn, auch wenn es später kam');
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
  // Mit Bildern: eine Adresse, hinter der wirklich das Foto der Karte liegt, ohne Anmeldung.
  const b = await t.searchProducts({ query: 'falte ' + marke, bilder: true }), f = await fetch(b.produkte[0].bild); assert.ok(f.ok); assert.deepEqual(Buffer.from(await f.arrayBuffer()), inhalt['Falte.jpg']); assert.equal(r.produkte[0].bild, undefined);
  const andere = crypto.randomUUID(), r2 = await sb.from('office_produkt_ablage').insert({ dokument_id: crypto.randomUUID(), produkt_id: id, art: 'bild', name: 'x.jpg', storage_path: [andere, id, crypto.randomUUID() + '.jpg'].join('/') }).select('name'); assert.ok(r2.error, 'nur unter dem eigenen Pfad');
});

await pruefe('Im Büro archiviert: Der Eintrag bleibt im Archiv und kommt nicht als neuer wieder', async () => {
  muss(await sb.from('office_produkte').update({ archiviert: true }).eq('id', id).select('id'));
  const r = await t.addProducts(paket()); assert.deepEqual([r.produkte[0].stand, r.produkte[0].id, r.dateien], ['im Archiv', id, []]); assert.ok(r.im_archiv.includes('«' + name + '»'));
  assert.equal(muss(await sb.from('office_produkte').select('id').eq('name', name)).length, 1); assert.equal((await t.searchProducts({ query: 'falte ' + marke })).anzahl, 0);
});

// Was dieser Test angelegt hat, nimmt er wieder mit: Die Tests danach zählen ihre eigenen Zeilen.
if (id) { await sb.storage.from('office-produkte').remove(muss(await sb.from('office_produkt_dokumente').select('storage_path').eq('produkt_id', id)).map(d => d.storage_path)); await sb.from('office_produkte').update({ archiviert: true }).eq('id', id).select('id'); }
await sb.from('office_hersteller').update({ archiviert: true }).eq('firma', firma).select('id');
console.log(zahl + ' geprüft');
