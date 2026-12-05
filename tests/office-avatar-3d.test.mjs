// 3D-Ansicht des Avatars (Serie Blanca 3D von Dot, 05.12.2026): Herkunft und Inhalt der Dateien, und dass das Office sie
// nur mit dem Schalter je Gerät lädt. Was im Browser passiert, prüft tests/browser/office-avatar-3d.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const text = f => read(f).toString('utf8');
const FORMEN = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron'];
const TEILE = ['beret', 'body', 'clip', 'eye0', 'eye1', 'eye2', 'eye3', 'frame', 'mono', 'opal', 'phones', 'ring', 'round'];

test('Das gebaute Skript ist das aus scripts/avatar-3d/runtime.mjs (three 0.180.0, esbuild 0.25.11), mit Lizenz', () => {
  // Am 05.12.2026 zuerst byte-gleich mit Dots Lieferung nachgebaut, dann mit Garis Feinschliff neu gebaut (schwarzes
  // Zubehör, Gold, Fell, neutrale Töne; danach Marmor, Kopfhörer ganz schwarz, Fell in dritter Fassung, kein Aufblitzen;
  // dann Plüsch statt Fell, runde Brille kreisrund, Sonnenbrille, hellere Schatten; dann Kristall statt Plüsch,
  // aufgehellte Seiten, leichte Perspektive, Blick).
  // Wer neu baut, trägt hier die neue Prüfsumme ein.
  assert.equal(createHash('sha256').update(read('app/office-avatar-3d.js')).digest('hex'),
    '7e3223d9fda2fd3fa6de59d05ff4b4f4551983a6722bcbb1793aa5076259b122');
  assert.match(text('app/office-avatar-3d.js'), /@license[\s\S]{0,120}three\.js authors[\s\S]{0,60}SPDX-License-Identifier: MIT/i);
  assert.match(text('app/office-avatar-3d.LICENSE.txt'), /^The MIT License\n\nCopyright © 2010-2025 three\.js authors/);
  assert.match(text('scripts/avatar-3d/README.md'), /three@0\.180\.0 esbuild@0\.25\.11/);
});

test('Der Renderer lädt nur die eigenen Modelle, ohne Netz nach außen', () => {
  const src = text('scripts/avatar-3d/runtime.mjs');
  assert.match(src, /opts\.source\|\|\(\(f\)=>'\.\/avatar\/blanca-live\/'\+f\+'\.glb'\)/);
  assert.match(src, /const forms=\['tetrahedron','cube','octahedron','dodecahedron','icosahedron'\];/);
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttpRequest|eval\(|new Function|innerHTML|localStorage/);
  assert.match(src, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(src, /document\.addEventListener\('visibilitychange'/, 'hält bei verdeckter Seite an');
  // Feinschliff (Gari, 05.12.2026): Zubehör schwarz, Ring und Clip in Gold, Fell aus Schalen, die nie über den Augen liegen.
  assert.match(src, / frame:material\(0x161618,/);
  assert.match(src, / ring:material\(0xe3c06a,\.24,\{metalness:1\}\),\n clip:material\(0xe3c06a,\.22,\{metalness:1\}\),/);
  // Kristall statt Filz, Fell und Plüsch (Gari: «cambiemos de material, ¿se puede un cristal?»): Glas mit Brechung und
  // Dispersion; die Kulisse dafür schreibt nur im Zwischenbild des Glases Farbe; Augen und Zubehör bleiben außerhalb.
  assert.match(src, / felt:material\(0xffffff,\.03,\{transmission:1,thickness:1\.1,ior:1\.52,dispersion:3\.5,/);
  assert.match(src, /kulisse\.onBeforeRender=r=>\{kulisse\.material\.colorWrite=r\.getRenderTarget\(\)!==null;\};/);
  assert.match(src, /for\(const k of \['black','frame','ring','clip','hat','sonnenglas',/, 'Augen und Zubehör nicht im Glas gespiegelt');
  assert.doesNotMatch(src, /alphaToCoverage|tba-fell-v3|tba-pluesch|function fibers\(|plueschSchalen/, 'keine Haare und kein Plüsch mehr');
  // Seiten und Unterseite aufgehellt (der «dunkle Schatten dahinter»), leichte Perspektive mit Grundwinkel, Blick.
  assert.match(src, /light\(scene,-6,\.6,\.9,AUFHELLUNG\);light\(scene,6,\.6,\.9,AUFHELLUNG\);light\(scene,0,-6,1\.4,AUFHELLUNG\*\.8\);/);
  assert.match(src, /const PERSPEKTIVE=true,GRUNDWINKEL=-\.16;/);
  assert.match(src, /look\(x,y\)\{const z=v=>Math\.max\(-1,Math\.min\(1,\+v\|\|0\)\);i\.blickZiel=x==null\?null:/);
  assert.match(src, /function sakkade\(i,ms\)\{/);
  assert.match(src, /const ziel=reduced\.matches\?\{x:0,y:0\}:/, 'bei reduzierter Bewegung ruhige Augen');
  // Sonnengläser über Strahlen gegen die Kanten der Fassung (am Würfel ragten zu große Gläser schwarz heraus).
  assert.match(src, /const s=\(x1\*ey-y1\*ex\)\/den,q=\(x1\*dy-y1\*dx\)\/den;/);
  // Runde Brille kreisrund, Sonnenbrille aus der rechteckigen Fassung mit dunklen Gläsern, Schatten halb so dunkel.
  assert.match(src, /parts\.round\.traverse\(o=>\{if\(o\.isMesh&&o\.geometry\.attributes\.position\.count>300\)kreisrund\(o\.geometry\);\}\);/);
  assert.match(src, /const sonne=parts\.frame\.clone\(true\);sonne\.name='part_sonne';/);
  assert.match(src, /const optics=\['none','frame','round','opal','mono','sonne'\]/);
  assert.match(src, /state\.brille==='sonne'\?'':'eye'\+\(o\.pose\|\|0\)/, 'hinter Sonnengläsern keine Augen');
  assert.match(src, /const SCHATTEN=\.45;/);
  assert.match(src, /l\.shadow\.intensity=SCHATTEN;/);
  // Die ruhige Bewegung läuft mit 20 Bildern je Sekunde; Drehen, Blinzeln und Wechsel zeichnen sofort.
  assert.match(src, /const TAKT=50;/);
  assert.match(src, /if\(i\.dirty\|\|\(motion&&ms-last>=TAKT\)\)i\.draw\(ms\);/);
  // Marmor statt «Mineral porös», Kopfhörer ganz schwarz (Gari, 05.12.2026).
  assert.match(src, / stone:marmor\(material\(0xf7f7f5,/);
  assert.match(src, /const kopfhoerer=\(o,art\)=>art==='ring'\?'phonesMetall':art==='hat'\?'phonesPolster':art==='clip'\?'phonesPlatte'/);
  for (const k of ['phonesBand', 'phonesSchale', 'phonesPlatte', 'phonesMetall', 'phonesPolster'])
    assert.match(src, new RegExp(' ' + k + ':material\\(0x[0-3][0-9a-f]{5},'), k + ' schwarz oder dunkel');
  // Beim Wechseln bleibt das letzte 3D-Bild stehen, bis das neue fertig ist; Vorschaubilder kommen aus dem Modell.
  assert.match(src, /if\(!i\.gezeigt\)\{i\.current=null;i\.fallback\(true\);root\.dataset\.avatar3d='loading';\}/);
  assert.match(src, /globalThis\.TBA_AVATAR_3D=Object\.freeze\(\{create,bild,normal,standard,forms\}\);/);
  assert.match(src, /else if\(o\.userData\.key&&o\.userData\.key!=='body'\)o\.renderOrder=2;/, 'Augen und Zubehör nach dem Fell');
  assert.match(src, /renderer\.toneMapping=NeutralToneMapping;/, 'Weiß bleibt weiß');
  assert.match(src, /Math\.min\(3,window\.devicePixelRatio\|\|1\)/, 'scharf auf dem iPhone');
  assert.match(src, /new IntersectionObserver/, 'zeichnet nichts außerhalb des Bildschirms');
});

test('Modelle: fünf GLB aus Blender, je 13 Teile, ohne Texturen und ohne Verweise nach außen', () => {
  for (const form of FORMEN) {
    const b = read('app/avatar/blanca-live/' + form + '.glb');
    assert.equal(b.toString('latin1', 0, 4), 'glTF', form);
    assert.equal(b.readUInt32LE(8), b.length, form);
    assert.equal(b.toString('latin1', 16, 20), 'JSON', form);
    const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    assert.match(j.asset.generator, /^Khronos glTF Blender I\/O/, form);
    assert.deepEqual([...(j.buffers || []), ...(j.images || [])].filter(x => x.uri), [], form + ': keine externen Dateien');
    assert.equal((j.images || []).length, 0, form);
    assert.deepEqual((j.extensionsUsed || []).filter(e => !/^KHR_materials_(clearcoat|specular|sheen)$/.test(e)), [], form);
    assert.deepEqual(j.nodes.map(n => n.name).filter(n => n?.startsWith('part_')).map(n => n.slice(5)).sort(), TEILE, form);
    assert.ok(b.length < 700000, form + ' unter 700 kB');
  }
});

test('Office: 3D nur mit dem Schalter je Gerät; ohne ihn bleiben die Bilder und nichts wird geladen', () => {
  const js = text('app/office-avatar.js');
  assert.match(js, /const DREI_D='minds-avatar-3d';/);
  assert.match(js, /const liveModule=\(el,z\)=>\{\n      if\(!dreiD\(\)\)return;/, 'ohne Schalter kein Import');
  assert.equal((js.match(/liveImport\?\?=import\('\.\/office-avatar-3d\.js\?v=5'\)\.catch\(\(\)=>null\);/g) || []).length, 2);
  assert.match(js, /const arbeitet=\(\)=>!!d\.getElementById\('isabellaChatActivity'\)\|\|!!d\.querySelector\('#sendButton\.is-working'\);/, 'Blick beim Arbeiten');
  assert.match(text('app/office-avatar.css'), /\.assistant-avatar \.tba-avatar-3d-canvas\{filter:none\}/, 'kein Schatten hinter dem 3D-Bild');
  assert.match(js, /if\(el\.__tba3d&&dreiD\(\)&&el\.dataset\.avatar3d==='ready'\)\{/, 'beim Wechseln kein Neuaufbau');
  assert.match(js, /if\(!an\)d\.querySelectorAll\('\.assistant-avatar'\)\.forEach\(el=>el\.__tba3d\?\.destroy\(\)\);/, 'aus heißt wieder Bilder');
  assert.match(js, /3D-Ansicht testen/);
  // dataset.avatar3dControl ist im DOM data-avatar3d-control (die Ziffer bekommt keinen Bindestrich).
  assert.match(js, /querySelectorAll\('\[data-avatar3d-control\]'\)/);
  assert.doesNotMatch(js, /\[data-avatar-3d-control\]/);
  assert.doesNotMatch(js.slice(js.indexOf('function dreiDSetzen'), js.indexOf('function alleFuellen')), /sb\.|isabella_preferences/, 'der Schalter bleibt auf dem Gerät');
  const css = text('app/office-avatar.css'), drei = css.slice(css.indexOf('/* 3D-Ansicht'));
  assert.match(drei, /\.assistant-avatar\[data-avatar3d="ready"\]\{animation:none\}/, 'keine CSS-Bewegung über der eigenen');
  assert.doesNotMatch(drei, /#[0-9a-f]{3,8}\b|rgba?\(/i, 'nur Farben aus den Tokens');
  assert.ok(text('app/index.html').includes('<script src="./office-avatar.js?v=7"></script>'));
  assert.ok(!text('app/index.html').includes('office-avatar-3d.js'), 'das Modul steht nicht in der Seite, es wird nur bei Bedarf geladen');
});
