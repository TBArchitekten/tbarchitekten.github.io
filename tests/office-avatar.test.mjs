// Avatar des Assistenten (05.12.2026, «Avatarstudio · Serie Blanca v3», von Gari mit Dot entworfen und freigegeben).
// Prüft den Kern (Wahl, Ebenen, Reihenfolge), die 102 Bilder und wo gespeichert wird. Der Browser-Test zeigt den Rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const A=createRequire(import.meta.url)('../app/office-avatar.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

// Seit 06.12.2026 ist der Standard für alle die Kugel in Filz, Koralle, runde Brille, müde Augen (Gari: «la esfera con Filz
// de color naranja … con los ojos y los lentes como en mi screenshot»). Die älteren Tests rechnen mit dem alten Bild.
const ALT={form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'frame',augen:'punkt'};
test('Standard: Kugel in Filz, Koralle, runde Brille, große Augen; Ungültiges fällt auf den Standard zurück, Gültiges bleibt',()=>{
  assert.deepEqual(A.normal(null),{form:'sphere',oberflaeche:'filz',farbe:'koralle',brille:'round',kopf:'',ring:false,clip:false,augen:'gross'});
  assert.equal(A.beschreibung(null),'Kugel in Filz, Farbe Koralle, Augen groß; Brille rund');
  assert.deepEqual(A.normal({form:'kugel',oberflaeche:'gold',brille:'lupe',kopf:'hut',ring:'ja',clip:1,farbe:'rot'}),A.normal({}));
  const gespeichert={v:1,form:'icosahedron',oberflaeche:'felt',farbe:'gelb',brille:'mono',kopf:'phones',ring:true,clip:true};
  assert.deepEqual(A.normal(gespeichert),{form:'icosahedron',oberflaeche:'felt',farbe:'gelb',brille:'mono',kopf:'phones',ring:true,clip:true,augen:'punkt'});
  // Was vor den Farben und Augenformen gespeichert wurde (mit «v»), bleibt weiß mit Punkten.
  assert.deepEqual([A.normal({v:1,form:'cube',oberflaeche:'stone'}).farbe,A.normal({v:1,form:'cube'}).augen],['weiss','punkt']);
});

test('Ebenen in der Reihenfolge des Entwurfs: Oberfläche, Ring, Kopf, Clip, Augen, Brille',()=>{
  assert.deepEqual(A.ebenen(A.STANDARD),['filz','eye0','round']);
  assert.deepEqual(A.ebenen({...ALT,oberflaeche:'stone',brille:'round',ring:true}),['stone','ring','eye0','round'],'Ring zusammen mit Brille');
  assert.deepEqual(A.ebenen({...ALT,brille:'mono',clip:true,kopf:'phones'},2),['ceramic','phones','clip','eye2','mono'],'Monokel, Clip und Kopfhörer');
  assert.deepEqual(A.ebenen({...ALT,brille:'none',kopf:'beret'},3),['ceramic','beret','eye3']);
  assert.equal(A.datei({form:'tetrahedron'},'eye1'),'./avatar/blanca-v3/tetrahedron-eye1.webp');
});

test('Sonnenbrille (nur 3D): gültig und gespeichert; als Bild die rechteckige Fassung; Namen der 3D-Ansicht',()=>{
  assert.deepEqual(A.BRILLEN_3D,[['sonne','Sonnenbrille'],['pilot','Pilot'],['rundsonne','Rund dunkel'],['retro','Retro'],['architekt','Architekt']]);
  assert.equal(A.normal({brille:'sonne'}).brille,'sonne');
  assert.equal(A.normal({brille:'lennon'}).brille,'round','der alte Name gilt nicht mehr');
  assert.deepEqual(A.ebenen({...ALT,brille:'sonne',kopf:'beret'},1),['ceramic','beret','eye1','frame'],'ohne 3D die Fassung der v3');
  assert.equal(A.EBENEN.includes('sonne'),false,'keine eigenen Bilder');
  assert.equal(A.waehlen(A.normal(null),'brille','sonne').brille,'sonne');
  assert.equal(A.beschreibung({...ALT,oberflaeche:'felt',brille:'sonne'}),'Würfel in Filz, weiß, Augen schwarz; Sonnenbrille');
  assert.equal(A.beschreibung3d({...ALT,oberflaeche:'felt',brille:'sonne'}),'Würfel in Kristall, weiß, Augen schwarz; Sonnenbrille');
  assert.equal(A.beschreibung3d({...ALT,oberflaeche:'stone'}),'Würfel in Marmor, weiß, Augen schwarz; Brille rechteckig');
  assert.deepEqual(A.NAMEN_3D,{stone:'Marmor',felt:'Kristall'});
});

test('Wahl: eine Brille, Baskenmütze oder Kopfhörer, Ring und Clip unabhängig',()=>{
  let s=A.normal(ALT);
  s=A.waehlen(s,'kopf','beret');assert.equal(s.kopf,'beret');
  s=A.waehlen(s,'kopf','phones');assert.equal(s.kopf,'phones','Kopfhörer ersetzt die Baskenmütze');
  s=A.waehlen(s,'kopf','phones');assert.equal(s.kopf,'','noch einmal: ab');
  s=A.waehlen(A.waehlen(s,'detail','ring'),'detail','clip');assert.deepEqual([s.ring,s.clip],[true,true]);
  s=A.waehlen(s,'brille','opal');s=A.waehlen(s,'brille','mono');assert.equal(s.brille,'mono');
  s=A.waehlen(s,'detail','farbe');assert.equal(s.farbe,'weiss','keine Farbe über das Zubehör');
  s=A.waehlen(s,'farbe','koralle');assert.equal(s.farbe,'koralle');
  assert.equal(A.beschreibung({...ALT,form:'octahedron',oberflaeche:'enamel',brille:'round',kopf:'beret',clip:true}),
    'Oktaeder in Emaille glänzend, weiß, Augen schwarz; Brille rund, Baskenmütze, Clip');
  assert.equal(A.beschreibung({...ALT,farbe:'himmel'}),'Würfel in Porzellan seidenmatt, Farbe Himmelblau, Augen schwarz; Brille rechteckig');
});

test('102 Ebenen: 6 Körper × 17 (5 Oberflächen, 4 Augen, 4 Brillen, 4 Zubehör), WebP 320 × 320, lokal im Office',()=>{
  // Die Kugel kam am 05.12.2026 dazu (Gari: «me gustaría que hicieras la esfera»), gerendert wie die anderen.
  assert.deepEqual(A.FORMEN.map(([k])=>k),['tetrahedron','cube','octahedron','dodecahedron','icosahedron','sphere']);
  assert.equal(A.beschreibung({...ALT,form:'sphere'}),'Kugel in Porzellan seidenmatt, weiß, Augen schwarz; Brille rechteckig');
  assert.equal(A.EBENEN.length,17);
  let n=0;
  for(const [form] of A.FORMEN)for(const e of A.EBENEN){
    const p='app/avatar/blanca-v3/'+form+'-'+e+'.webp';assert.ok(existsSync(new URL('../'+p,import.meta.url)),p);
    const b=readFileSync(new URL('../'+p,import.meta.url));
    assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWEBP',p);
    // VP8X: Leinwand 24 Bit Breite−1 und Höhe−1 ab Byte 24
    assert.equal(b.toString('latin1',12,16),'VP8X',p);
    assert.deepEqual([b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1],[320,320],p);
    n++;
  }
  assert.equal(n,102);
});

test('Gespeichert pro Person in isabella_preferences; der Zwischenspeicher gehört immer einer Person',()=>{
  const js=read('app/office-avatar.js');
  assert.equal(A.SCHLUESSEL,'assistant_avatar');
  assert.match(js,/upsert\(\{user_id:id,preference_key:SCHLUESSEL,value,\s*status:'confirmed',confidence:1,evidence:\[\{source:'explicit_user_setting',kind:SCHLUESSEL\}\]/);
  assert.match(js,/\{onConflict:'user_id,preference_key'\}/);
  assert.match(js,/if\(c&&c\.user===id\)\{zustand=normal\(c\.value\);anwenden\(\)\}else if\(c\)\{cacheLoeschen\(\);zustand=normal\(STANDARD\);anwenden\(\)\}/);
  assert.match(js,/select\('value'\)\.eq\('user_id',id\)\.eq\('preference_key',SCHLUESSEL\)\.maybeSingle\(\)/,'der Server entscheidet');
  assert.doesNotMatch(js,/Samantha/,'kein Name fest im Code');
  assert.match(js,/w\.MINDS_ASSISTANT_NAME\?\.\(\)\|\|'KI-Assistent'/,'der eigene Name des Assistenten');
});

test('Eingebunden: mittig über dem Chat (Desktop und Telefon), Editor in «Mein Assistent»; nur Farben aus den Tokens',()=>{
  const html=read('app/index.html');
  assert.ok(html.includes('<link rel="stylesheet" href="./office-avatar.css?v=16">'));
  assert.ok(html.indexOf('./office-personal.js?v=romy10')<html.indexOf('<script src="./office-avatar.js?v=18"></script>'));
  // Seit 06.12.2026 nicht mehr im Kopf des Panels, sondern mittig über dem Chat, auch am Desktop.
  assert.doesNotMatch(read('app/dashboard.js'),/data-assistant-avatar/);
  assert.match(read('app/office-personal.js'),/try\{window\.TBA_OFFICE_AVATAR\.editor\(aussehen\)\}catch\{aussehen\.remove\(\)\}/);
  const css=read('app/office-avatar.css');
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i,'nur Farben aus den Tokens');
  assert.match(css,/@media \(prefers-reduced-motion:no-preference\)\{\.assistant-avatar--gross\{animation:/,'Schweben nur ohne reduzierte Bewegung');
  assert.match(css,/\.assistant-avatar\.is-fehlt\{display:none\}/,'fehlt ein Bild, verschwindet nur der Avatar');
  assert.doesNotMatch(css,/\.assistant-avatar\{[^}]*background:var/,'ohne graue Kachel (Gari, 05.12.2026)');
  assert.match(css,/@media \(max-width:899px\)\{\s*\.assistant-identity\{position:sticky;/,'auf dem Telefon schwebt der Kopf über dem Chat');
  assert.match(css,/\.desk-enabled \.assistant-identity\{position:sticky;top:-9px;/,'am Desktop ebenso');
  assert.doesNotMatch(css,/\.desk-enabled \.assistant-identity\{display:none\}/);
  // Seit 07.12.2026 ohne Kopfzeile im großen Chat-Panel: Griff und Knöpfe schweben, der Name steht unter dem Avatar; im
  // schmalen Stapel bleibt der Kopf. Und der Schleier reicht nicht über den Rand (sonst scrollte der Chat seitlich).
  assert.doesNotMatch(css,/\.desk-enabled \.assistant-identity-name\{display:none\}/,'der Name steht am Desktop unter dem Avatar');
  assert.match(css,/body\[data-section="assistant"\]\.desk-enabled \.desk-stage>\.desk-panel--chat>\.desk-panel-head\{position:absolute;top:0;left:0;right:0;z-index:6;\s*border-bottom:0;background:transparent;box-shadow:none;pointer-events:none\}/);
  assert.match(css,/\.desk-stage>\.desk-panel--chat>\.desk-panel-head>\*\{pointer-events:auto\}/);
  assert.match(css,/\.desk-stage>\.desk-panel--chat \.desk-panel-title\{position:absolute;width:1px;height:1px;/,'der Name im Kopf nur noch für Vorleser');
  assert.match(css,/\.desk-enabled \.desk-rail \.assistant-identity-name\{display:none\}/);
  assert.match(css,/\.desk-enabled \.assistant-identity::before\{inset:0 0 -26px\}/);
  assert.match(css,/@media \(prefers-reduced-motion:no-preference\)\{\s*\.assistant-identity \.assistant-avatar\{animation:office-avatar-atmen 7s ease-in-out infinite;/,'ruhige Bewegung nur ohne reduzierte Bewegung');
  assert.match(read('app/minds-unified-surface.css'),/@media \(max-width:949px\)\{\s*body\[data-section="assistant"\] \.message\{font-size:17px;line-height:1\.5\}/,'Chat auf dem Telefon in 17 px');
  assert.match(read('app/office-avatar.js'),/function planen\(\)\{\s*clearTimeout\(timer\);timer=null;\s*if\(reduziert\.matches\)return;/,'kein Blinzeln bei reduzierter Bewegung');
  // Blinzeln wie bei den dots: etwa alle drei bis vier Sekunden, manchmal doppelt.
  assert.match(read('app/office-avatar.js'),/if\(Math\.random\(\)<\.3\)setTimeout\(\(\)=>\{if\(!d\.hidden\)blinzeln\(\)\},330\)\}planen\(\)\},2800\+Math\.random\(\)\*1400\);/);
});

test('Farben wie bei den dots: Weiß und neun Töne in ihrer Reihenfolge; im Bild eine Fläche unter dem weißen Körper',()=>{
  assert.deepEqual(A.FARBEN.map(([k])=>k),['weiss','rosa','orchidee','violett','blau','himmel','tuerkis','limette','gelb','koralle']);
  assert.deepEqual(A.FARBEN.slice(1).map(([,,h])=>h),['#e977a8','#cf70d6','#995ef6','#5177f6','#4eaef8','#54b8a0','#bbd746','#f6cd57','#ef876e']);
  // Dieselben Töne im 3D-Modul.
  const rt=read('scripts/avatar-3d/runtime.mjs');
  for(const [k,,h] of A.FARBEN.slice(1))assert.ok(rt.includes(k+":'"+h+"'"),k);
  const js=read('app/office-avatar.js'),css=read('app/office-avatar.css');
  assert.match(js,/if\(z\.farbe!=='weiss'\)\{\s*const f=d\.createElement\('span'\);f\.className='assistant-avatar-farbe';/);
  assert.match(js,/f\.style\.webkitMaskImage=maske;f\.style\.maskImage=maske;liste\[0\]\.dataset\.gefaerbt='1';liste\.unshift\(f\);/);
  assert.match(css,/\.assistant-avatar img\[data-gefaerbt\]\{mix-blend-mode:multiply\}/);
  assert.match(css,/\.assistant-avatar\[data-avatar3d="ready"\] \.assistant-avatar-farbe\{visibility:hidden\}/,'in 3D färbt das Modell');
  assert.match(css,/\.assistant-avatar\{position:relative;[^}]*isolation:isolate\}/,'die Multiplikation bleibt im Avatar');
});

test('Filz und Pompón nur in 3D: Pompón nur an der Kugel, ohne 3D das Bild «Filz» der v3',()=>{
  // Gari (05.12.2026): «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos».
  assert.deepEqual(A.OBERFLAECHEN_3D,[['filz','Filz'],['pompon','Pompón']]);
  assert.equal(A.normal({form:'sphere',oberflaeche:'pompon'}).oberflaeche,'pompon');
  assert.equal(A.normal({form:'cube',oberflaeche:'pompon'}).oberflaeche,'filz','an anderen Formen Filz');
  assert.equal(A.normal({form:'cube',oberflaeche:'filz'}).oberflaeche,'filz');
  assert.equal(A.waehlen({form:'sphere',oberflaeche:'pompon'},'form','cube').oberflaeche,'filz');
  assert.deepEqual(A.ebenen({form:'sphere',oberflaeche:'pompon'}).slice(0,1),['pompon']);
  assert.match(A.datei({form:'sphere',oberflaeche:'pompon'},'pompon'),/\/sphere-felt\.webp$/);
  assert.match(A.datei({form:'cube',oberflaeche:'filz'},'filz'),/\/cube-felt\.webp$/);
  assert.equal(A.beschreibung({form:'sphere',oberflaeche:'pompon',farbe:'gelb',brille:'none',augen:'punkt'}),'Kugel in Pompón, Farbe Gelb, Augen schwarz');
  const src=readFileSync(new URL('../app/office-avatar.js',import.meta.url),'utf8');
  assert.match(src,/dataset\.nurKugel=''/);
  assert.ok(existsSync(new URL('../app/avatar/blanca-live/pompon.webp',import.meta.url)),'Fellbild für den Pompón');
});

test('Augen und Brillen nur in 3D: sieben Augenformen, fünf weitere Brillen; ohne 3D die bisherigen Bilder',()=>{
  // Gari (05.12.2026): «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»; 06.12.2026: Wimpern und «T T»
  // dazu, «Lennon» heißt «Rund dunkel», die Architektenbrille dazu.
  assert.deepEqual(A.AUGEN.map(([k])=>k),['punkt','gross','hoch','klein','muede','wimpern','laessig']);
  assert.equal(A.normal({augen:'gross'}).augen,'gross');
  assert.equal(A.normal({augen:'riesig'}).augen,'gross','Ungültiges: der Standard');
  assert.equal(A.waehlen({},'augen','laessig').augen,'laessig');
  for(const [b,bild] of [['pilot','frame'],['rundsonne','round'],['retro','round'],['architekt','round']])assert.equal(A.ebenen({brille:b}).at(-1),bild,b);
  assert.deepEqual(A.ebenen({...ALT,augen:'muede'}),['ceramic','eye0','frame'],'ohne 3D die bisherigen Augen');
  assert.equal(A.beschreibung({form:'sphere',oberflaeche:'pompon',farbe:'gelb',augen:'gross',brille:'retro'}),'Kugel in Pompón, Farbe Gelb, Augen groß; Retrobrille');
  assert.equal(A.beschreibung({...ALT,brille:'pilot',augen:'muede'}),'Würfel in Porzellan seidenmatt, weiß, Augen müde; Pilotenbrille');
  assert.equal(A.beschreibung({...ALT,brille:'architekt',augen:'laessig'}),'Würfel in Porzellan seidenmatt, weiß, Augen lässig; Architektenbrille');
  // Ein einziges «Speichern» in «Mein Assistent», der Name im Editor, Spitzname und Anrede verborgen; Tippen auf den Avatar.
  const src=readFileSync(new URL('../app/office-avatar.js',import.meta.url),'utf8');
  assert.match(src,/alterName\.hidden=true/);
  assert.match(src,/P\.saveAssistantName\(\{name:nameEingabe\.value\.trim\(\)\}\)/,'nur der Name, ohne Spitzname und Anrede');
  assert.match(src,/regeln\.requestSubmit\(\)/,'die Arbeitsweise mit demselben Knopf');
  assert.match(src,/void w\.TBA_OFFICE_PERSONAL\?\.openPanel\?\.\(\)/);
  assert.doesNotMatch(src,/3D-Ansicht testen'/,'kein Schalter mehr');
});
