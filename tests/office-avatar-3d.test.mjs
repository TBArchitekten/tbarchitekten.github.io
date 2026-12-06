// 3D-Ansicht des Avatars (Serie Blanca 3D von Dot, 05.12.2026): Herkunft und Inhalt der Dateien, und dass das Office sie
// nur mit dem Schalter je Gerät lädt. Was im Browser passiert, prüft tests/browser/office-avatar-3d.chromium.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const text = f => read(f).toString('utf8');
const FORMEN = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron', 'sphere'];
const TEILE = ['beret', 'body', 'clip', 'eye0', 'eye1', 'eye2', 'eye3', 'frame', 'mono', 'opal', 'phones', 'ring', 'round'];

test('Das gebaute Skript ist das aus scripts/avatar-3d/runtime.mjs (three 0.180.0, esbuild 0.25.11), mit Lizenz', () => {
  // Am 05.12.2026 zuerst byte-gleich mit Dots Lieferung nachgebaut, dann mit Garis Feinschliff neu gebaut (schwarzes
  // Zubehör, Gold, Fell, neutrale Töne; danach Marmor, Kopfhörer ganz schwarz, Fell in dritter Fassung, kein Aufblitzen;
  // dann Plüsch statt Fell, runde Brille kreisrund, Sonnenbrille, hellere Schatten; dann Kristall statt Plüsch,
  // aufgehellte Seiten, leichte Perspektive, Blick; dann Wayfarer, Klick-Spange, Glanzpunkte, Ruhe wie bei den dots
  // ohne festen Winkel, Reaktionen; dann Farben der dots und Sonnenbrille als Wayfarer; dann die Kugel).
  // Wer neu baut, trägt hier die neue Prüfsumme ein.
  assert.equal(createHash('sha256').update(read('app/office-avatar-3d.js')).digest('hex'),
    '794f08b574c55c2aa9dbe932b7c7f717e4d6e6f629416b7cb3faa54f57c9027d');
  assert.match(text('app/office-avatar-3d.js'), /@license[\s\S]{0,120}three\.js authors[\s\S]{0,60}SPDX-License-Identifier: MIT/i);
  assert.match(text('app/office-avatar-3d.LICENSE.txt'), /^The MIT License\n\nCopyright © 2010-2025 three\.js authors/);
  assert.match(text('scripts/avatar-3d/README.md'), /three@0\.180\.0 esbuild@0\.25\.11/);
});

test('Der Renderer lädt nur die eigenen Modelle, ohne Netz nach außen', () => {
  const src = text('scripts/avatar-3d/runtime.mjs');
  assert.match(src, /opts\.source\|\|\(\(f\)=>'\.\/avatar\/blanca-live\/'\+f\+'\.glb'\)/);
  assert.match(src, /const forms=\['tetrahedron','cube','octahedron','dodecahedron','icosahedron','sphere'\];/);
  assert.match(src, /const sizes=\[1\.43,1\.19,1\.34,1\.38,1\.31,1\.31\];\nconst heights=\[\.32,\.11,\.08,\.08,\.12,\.12\];\nconst yaws=\[0,0,0,0,0,0\];/, 'Kugel wie der Ikosaeder');
  assert.doesNotMatch(src, /https?:\/\/|fetch\(|XMLHttpRequest|eval\(|new Function|innerHTML|localStorage/);
  assert.match(src, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(src, /document\.addEventListener\('visibilitychange'/, 'hält bei verdeckter Seite an');
  // Feinschliff (Gari, 05.12.2026): Zubehör schwarz, Ring und Clip in Gold, Fell aus Schalen, die nie über den Augen liegen.
  assert.match(src, / frame:material\(0x161618,/);
  assert.match(src, / ring:material\(0xe3c06a,\.24,\{metalness:1\}\),/);
  assert.match(src, / clip:material\(0xecc96f,\.34,\{metalness:\.82\}\),/, 'Clip satiniert, nicht oliv');
  // Kristall statt Filz, Fell und Plüsch (Gari: «cambiemos de material, ¿se puede un cristal?»): Glas mit Brechung und
  // Dispersion; die Kulisse dafür schreibt nur im Zwischenbild des Glases Farbe; Augen und Zubehör bleiben außerhalb.
  assert.match(src, / felt:material\(0xffffff,\.03,\{transmission:1,thickness:1\.1,ior:1\.52,dispersion:3\.5,/);
  assert.match(src, /kulisse\.onBeforeRender=r=>\{kulisse\.material\.colorWrite=r\.getRenderTarget\(\)!==null;\};/);
  assert.match(src, /for\(const k of \['black','frame','ring','clip','hat','sonnenglas',/, 'Augen und Zubehör nicht im Glas gespiegelt');
  assert.doesNotMatch(src, /alphaToCoverage|tba-fell-v3|tba-pluesch|function fibers\(|plueschSchalen/, 'keine Haare und kein Plüsch mehr');
  // Seiten und Unterseite aufgehellt (der «dunkle Schatten dahinter»), leichte Perspektive mit Grundwinkel, Blick.
  assert.match(src, /light\(scene,-6,\.6,\.9,AUFHELLUNG\);light\(scene,6,\.6,\.9,AUFHELLUNG\);light\(scene,0,-6,1\.4,AUFHELLUNG\*\.8\);/);
  assert.match(src, /const PERSPEKTIVE=true,GRUNDWINKEL=0;/, 'kein fester Winkel mehr (Gari: «siempre en un ángulo»)');
  assert.match(src, /look\(x,y\)\{const z=v=>Math\.max\(-1,Math\.min\(1,\+v\|\|0\)\);i\.blickZiel=x==null\?null:/);
  assert.match(src, /function sakkade\(i,ms\)\{/);
  assert.match(src, /const roh=reduced\.matches\?\{x:0,y:0\}:/, 'bei reduzierter Bewegung ruhige Augen');
  // Ruhe wie bei den dots: Kreis von 6 s; die Drehung wandert ohne festen Takt; die Augen gleichen sie aus.
  assert.match(src, /const kreis=t\*2\*Math\.PI\/6;/);
  assert.match(src, /yaw:\.13\*Math\.sin\(t\*2\*Math\.PI\/17\)\+\.08\*Math\.sin\(t\*2\*Math\.PI\/29\)\+\.05\*Math\.sin\(kreis\)/);
  assert.match(src, /x:Math\.max\(-1,Math\.min\(1,roh\.x-ruhe\.yaw\*2\.2\)\)/, 'die Augen suchen dich');
  // Reaktionen: Freude 2,3 s, Nicken 0,9 s; nie bei reduzierter Bewegung; mit voller Bildrate nur solange sie laufen.
  assert.match(src, /react\(art\)\{if\(reduced\.matches\|\|!i\.animated\|\|!REAKTIONEN\[art\]\)return false;/);
  assert.match(src, /freude\(s\)\{\n  if\(s>2\.3\)return null;/);
  assert.match(src, /nicken\(s\)\{\n  if\(s>\.9\)return null;/);
  assert.match(src, /if\(i\.reaktion\|\|\(unruhig&&!animate\)\)\{i\.dirty=true;wake\(\);\}else i\.dirty=false;/, 'Ruhe bleibt beim Takt');
  assert.match(src, /model\.position\.set\(0,\(o\.hoehe\|\|0\)\+\(cur\.boden\|\|0\)\*\(1-\(o\.sy\|\|1\)\),0\);/, 'gestaucht über dem Boden');
  // Sonnenbrille als Wayfarer aus eigener Geometrie (Maße aus der rechteckigen Fassung), Clip als Klick-Spange mit
  // Ausschnitt, Glanzpunkte in den offenen Augen.
  assert.match(src, /function wayfarer\(ringe,gross\)\{\n const g=new Group\(\);g\.name='part_sonne';/);
  assert.match(src, /parts\.frame\.parent\.add\(wayfarer\(ringe,form==='tetrahedron'\?1\.1:1\.24\)\);/);
  // Wayfarer im Stil des Fotos von Gari: eine Fassung für beide Gläser (keine Naht am Steg), Nieten, dunkelgraue Gläser.
  assert.match(src, /for\(const \[k,cx\] of \[\[-1,lc\],\[1,rc\]\]\)front\.holes\.push\(rund\(glasPunkte\(k,cx\),Path\)\);/);
  assert.match(src, /const n=new Mesh\(new CylinderGeometry\(\.011,\.011,\.008,14\),mats\.niete\);/);
  assert.match(src, /sonnenglas:material\(0x1a1c20,/, 'Sonnengläser ohne Glanzstreifen (06.12.2026)');
  assert.doesNotMatch(src, /sonnenglas:glanzstreifen/);
  assert.match(src, /retroglas:glanzstreifen\(/);
  assert.match(src, /o\.material===mats\.filzFlor/, 'der Flor wirft keinen Schatten');
  // Farbe je Avatar: unmittelbar vor dem Zeichnen; Kristall wird getönt.
  assert.match(src, /body\.onBeforeRender=\(\)=>\{if\(m\.attenuationColor&&m\.transmission>0\)\{m\.attenuationColor\.copy\(glas\);m\.attenuationDistance=weite;\}else m\.color\.copy\(farbe\);\};/);
  assert.match(src, /body\.material=mats\[ob\];faerben\(body,\{\.\.\.state,oberflaeche:ob\}\);/);
  // Filz und Pompón nur in 3D (Gari, 05.12.2026: «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos»):
  // Filz aus einer Fasertextur mit Mipmaps (kein Rauschen je Bildpunkt, kein Alpha zu Abdeckung) und sechs Schalen Flor;
  // Pompón als Fellbild aus Blender, das zur Kamera schaut, über einem Körper, der nur Tiefe schreibt.
  assert.match(src, /const finish=\['chalk','ceramic','stone','felt','enamel','filz','pompon'\];/);
  assert.match(src, /faserTextur\.minFilter=LinearMipmapLinearFilter;faserTextur\.generateMipmaps=true;/);
  assert.match(src, /function florGeometrie\(g,n=6\)/);
  assert.match(src, /pompon:new MeshBasicMaterial\(\{colorWrite:false\}\)/);
  assert.match(src, /const ob=state\.oberflaeche==='pompon'&&state\.form!=='sphere'\?'filz':state\.oberflaeche;/);
  assert.match(src, /new Sprite\(new SpriteMaterial\(\{map:pomponTex,/);
  assert.match(src, /'pompon\.webp'/);
  assert.match(src, /farbe:Object\.hasOwn\(palette,s\.farbe\)\?s\.farbe:'weiss'/);
  assert.match(src, /sh\.holes\.push\(kapsel\(/);
  assert.match(src, /const neu=spange\(parts\.clip\);parts\.clip\.clear\(\);parts\.clip\.add\(neu\);/);
  assert.match(src, /glanzpunkte\(parts\.eye0\);/);
  assert.match(src, /glanzpunkt:new MeshBasicMaterial\(\{color:0xffffff,toneMapped:false\}\)/);
  // Runde Brille kreisrund, Sonnenbrille aus der rechteckigen Fassung mit dunklen Gläsern, Schatten halb so dunkel.
  assert.match(src, /parts\.round\.traverse\(o=>\{if\(o\.isMesh&&o\.geometry\.attributes\.position\.count>300\)kreisrund\(o\.geometry\);\}\);/);
  assert.match(src, /const optics=\['none','frame','round','opal','mono','sonne','pilot','rundsonne','retro','architekt'\]/);
  // Augen und Brillen nur in 3D (Gari, 05.12.2026: «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»).
  assert.match(src, /const augenformen=\['punkt','gross','hoch','klein','muede','wimpern','laessig'\];/);
  assert.match(src, /const dunkel=new Set\(\['sonne','pilot','rundsonne'\]\);/, 'hinter dunklen Gläsern keine Augen');
  assert.match(src, /for\(const art of \['pilot','rundsonne','retro','architekt'\]\)parts\.frame\.parent\.add\(brille3d\(art,ringe,/);
  // Standard für alle (Gari, 06.12.2026) und Bügel ohne Schatten (der Streifen auf der Kugel).
  assert.match(src, /const standard=\{form:'sphere',oberflaeche:'filz',farbe:'koralle',brille:'round',kopf:'',ring:false,clip:false,augen:'gross'\};/);
  assert.match(src, /\|\|buegelTeil\(o\);o\.castShadow=!ohne;/);
  assert.match(src, /const pose=state\.augen==='muede'\?\[1,2,2,3\]\[o\.pose\|\|0\]:\(o\.pose\|\|0\);/);
  assert.match(src, /dunkel\.has\(state\.brille\)\?'':'eye'\+pose/, 'hinter Sonnengläsern keine Augen');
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
  assert.match(src, /globalThis\.TBA_AVATAR_3D=Object\.freeze\(\{create,bild,normal,standard,forms,palette\}\);/);
  assert.match(src, /else if\(o\.userData\.key&&o\.userData\.key!=='body'\)o\.renderOrder=2;/, 'Augen und Zubehör nach dem Fell');
  assert.match(src, /renderer\.toneMapping=NeutralToneMapping;/, 'Weiß bleibt weiß');
  assert.match(src, /Math\.min\(3,window\.devicePixelRatio\|\|1\)/, 'scharf auf dem iPhone');
  assert.match(src, /new IntersectionObserver/, 'zeichnet nichts außerhalb des Bildschirms');
});

test('Modelle: fünf GLB aus Blender und die Kugel daraus, je 13 Teile, ohne Texturen und ohne Verweise nach außen', () => {
  for (const form of FORMEN) {
    const b = read('app/avatar/blanca-live/' + form + '.glb');
    assert.equal(b.toString('latin1', 0, 4), 'glTF', form);
    assert.equal(b.readUInt32LE(8), b.length, form);
    assert.equal(b.toString('latin1', 16, 20), 'JSON', form);
    const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    if (form === 'sphere') {
      // Aus dem Ikosaeder abgeleitet (scripts/avatar-3d/kugel.py): Körper eine Kugel mit Radius 0,95 um die Mitte.
      assert.equal(j.asset.generator, 'TBA Office · Kugel aus dem Ikosaeder (scripts/avatar-3d/kugel.py)');
      const body = j.nodes.find(n => n.name === 'body_0');
      const pos = j.accessors[j.meshes[body.mesh].primitives[0].attributes.POSITION];
      for (const v of [...pos.min, ...pos.max]) assert.ok(Math.abs(Math.abs(v) - .95) < 1e-4, 'Radius 0,95');
      assert.ok(!('translation' in body || 'rotation' in body || 'scale' in body || 'matrix' in body));
    } else assert.match(j.asset.generator, /^Khronos glTF Blender I\/O/, form);
    assert.deepEqual([...(j.buffers || []), ...(j.images || [])].filter(x => x.uri), [], form + ': keine externen Dateien');
    assert.equal((j.images || []).length, 0, form);
    assert.deepEqual((j.extensionsUsed || []).filter(e => !/^KHR_materials_(clearcoat|specular|sheen)$/.test(e)), [], form);
    assert.deepEqual(j.nodes.map(n => n.name).filter(n => n?.startsWith('part_')).map(n => n.slice(5)).sort(), TEILE, form);
    assert.ok(b.length < 700000, form + ' unter 700 kB');
  }
});

test('Office: 3D für alle (seit 06.12.2026), ohne Schalter; «0» im Gerät nur für Tests und Fehlersuche', () => {
  const js = text('app/office-avatar.js');
  assert.match(js, /const DREI_D='minds-avatar-3d';/);
  assert.match(js, /const dreiD=\(\)=>\{try\{return w\.localStorage\.getItem\(DREI_D\)!=='0'\}catch\{return true\}\};/);
  assert.match(js, /const liveModule=\(el,z\)=>\{\n      if\(!dreiD\(\)\)return;/, 'ohne Schalter kein Import');
  assert.equal((js.match(/liveImport\?\?=import\('\.\/office-avatar-3d\.js\?v=11'\)\.catch\(\(\)=>null\);/g) || []).length, 2);
  // Reaktionen: nicken, wenn die Antwort da ist; Freude beim Wählen einer Form (sobald sie steht), beim Speichern, mit der Geste.
  assert.match(js, /else if\(vorher==='denken'\)\{blicken\(0,0\);reagieren\('nicken'\);/);
  assert.match(js, /if\(el\.dataset\.freude\)\{delete el\.dataset\.freude;if\(ok\)view\.react\?\.\('freude'\)\}/);
  assert.match(js, /try\{await speichern\(vorschau\);geaendert=true;gross\.__tba3d\?\.react\?\.\('freude'\)\}/);
  assert.match(js, /const arbeitet=\(\)=>!!d\.getElementById\('isabellaChatActivity'\)\|\|!!d\.querySelector\('#sendButton\.is-working'\);/, 'Blick beim Arbeiten');
  assert.match(text('app/office-avatar.css'), /\.assistant-avatar \.tba-avatar-3d-canvas\{filter:none\}/, 'kein Schatten hinter dem 3D-Bild');
  assert.match(js, /if\(el\.__tba3d&&dreiD\(\)&&el\.dataset\.avatar3d==='ready'\)\{/, 'beim Wechseln kein Neuaufbau');
  assert.match(js, /if\(!an\)d\.querySelectorAll\('\.assistant-avatar'\)\.forEach\(el=>el\.__tba3d\?\.destroy\(\)\);/, 'aus heißt wieder Bilder');
  assert.doesNotMatch(js, /el\('span',null,'3D-Ansicht testen'\)/, 'kein Schalter im Editor');
  // dataset.avatar3dControl ist im DOM data-avatar3d-control (die Ziffer bekommt keinen Bindestrich).
  assert.match(js, /querySelectorAll\('\[data-avatar3d-control\]'\)/);
  assert.doesNotMatch(js, /\[data-avatar-3d-control\]/);
  assert.doesNotMatch(js.slice(js.indexOf('function dreiDSetzen'), js.indexOf('function alleFuellen')), /sb\.|isabella_preferences/, 'der Schalter bleibt auf dem Gerät');
  const css = text('app/office-avatar.css'), drei = css.slice(css.indexOf('/* 3D-Ansicht'));
  assert.match(drei, /\.assistant-avatar\[data-avatar3d="ready"\]\{animation:none\}/, 'keine CSS-Bewegung über der eigenen');
  assert.doesNotMatch(drei, /#[0-9a-f]{3,8}\b|rgba?\(/i, 'nur Farben aus den Tokens');
  assert.ok(text('app/index.html').includes('<script src="./office-avatar.js?v=16"></script>'));
  assert.ok(!text('app/index.html').includes('office-avatar-3d.js'), 'das Modul steht nicht in der Seite, es wird nur bei Bedarf geladen');
});
