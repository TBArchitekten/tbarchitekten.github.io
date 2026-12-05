// Avatar des Assistenten (05.12.2026, «Avatarstudio · Serie Blanca v3», von Gari mit Dot entworfen und freigegeben).
// Prüft den Kern (Wahl, Ebenen, Reihenfolge), die 102 Bilder und wo gespeichert wird. Der Browser-Test zeigt den Rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const A=createRequire(import.meta.url)('../app/office-avatar.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Standard: Würfel in Porzellan mit rechteckiger Brille; Ungültiges fällt auf den Standard zurück, Gültiges bleibt',()=>{
  assert.deepEqual(A.normal(null),{form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'frame',kopf:'',ring:false,clip:false,augen:'punkt'});
  assert.deepEqual(A.normal({form:'kugel',oberflaeche:'gold',brille:'lupe',kopf:'hut',ring:'ja',clip:1,farbe:'rot'}),A.normal({}));
  const gespeichert={v:1,form:'icosahedron',oberflaeche:'felt',farbe:'gelb',brille:'mono',kopf:'phones',ring:true,clip:true};
  assert.deepEqual(A.normal(gespeichert),{form:'icosahedron',oberflaeche:'felt',farbe:'gelb',brille:'mono',kopf:'phones',ring:true,clip:true,augen:'punkt'});
  // Was vor den Farben gespeichert wurde, bleibt weiß.
  assert.equal(A.normal({form:'cube',oberflaeche:'stone'}).farbe,'weiss');
});

test('Ebenen in der Reihenfolge des Entwurfs: Oberfläche, Ring, Kopf, Clip, Augen, Brille',()=>{
  assert.deepEqual(A.ebenen(A.STANDARD),['ceramic','eye0','frame']);
  assert.deepEqual(A.ebenen({oberflaeche:'stone',brille:'round',ring:true}),['stone','ring','eye0','round'],'Ring zusammen mit Brille');
  assert.deepEqual(A.ebenen({brille:'mono',clip:true,kopf:'phones'},2),['ceramic','phones','clip','eye2','mono'],'Monokel, Clip und Kopfhörer');
  assert.deepEqual(A.ebenen({brille:'none',kopf:'beret'},3),['ceramic','beret','eye3']);
  assert.equal(A.datei({form:'tetrahedron'},'eye1'),'./avatar/blanca-v3/tetrahedron-eye1.webp');
});

test('Sonnenbrille (nur 3D): gültig und gespeichert; als Bild die rechteckige Fassung; Namen der 3D-Ansicht',()=>{
  assert.deepEqual(A.BRILLEN_3D,[['sonne','Sonnenbrille'],['pilot','Pilot'],['lennon','Lennon'],['retro','Retro']]);
  assert.equal(A.normal({brille:'sonne'}).brille,'sonne');
  assert.deepEqual(A.ebenen({brille:'sonne',kopf:'beret'},1),['ceramic','beret','eye1','frame'],'ohne 3D die Fassung der v3');
  assert.equal(A.EBENEN.includes('sonne'),false,'keine eigenen Bilder');
  assert.equal(A.waehlen(A.normal(null),'brille','sonne').brille,'sonne');
  assert.equal(A.beschreibung({form:'cube',oberflaeche:'felt',brille:'sonne'}),'Würfel in Filz, weiß, Augen schwarz; Sonnenbrille');
  assert.equal(A.beschreibung3d({form:'cube',oberflaeche:'felt',brille:'sonne'}),'Würfel in Kristall, weiß, Augen schwarz; Sonnenbrille');
  assert.equal(A.beschreibung3d({form:'cube',oberflaeche:'stone'}),'Würfel in Marmor, weiß, Augen schwarz; Brille rechteckig');
  assert.deepEqual(A.NAMEN_3D,{stone:'Marmor',felt:'Kristall'});
});

test('Wahl: eine Brille, Baskenmütze oder Kopfhörer, Ring und Clip unabhängig',()=>{
  let s=A.normal(null);
  s=A.waehlen(s,'kopf','beret');assert.equal(s.kopf,'beret');
  s=A.waehlen(s,'kopf','phones');assert.equal(s.kopf,'phones','Kopfhörer ersetzt die Baskenmütze');
  s=A.waehlen(s,'kopf','phones');assert.equal(s.kopf,'','noch einmal: ab');
  s=A.waehlen(A.waehlen(s,'detail','ring'),'detail','clip');assert.deepEqual([s.ring,s.clip],[true,true]);
  s=A.waehlen(s,'brille','opal');s=A.waehlen(s,'brille','mono');assert.equal(s.brille,'mono');
  s=A.waehlen(s,'detail','farbe');assert.equal(s.farbe,'weiss','keine Farbe über das Zubehör');
  s=A.waehlen(s,'farbe','koralle');assert.equal(s.farbe,'koralle');
  assert.equal(A.beschreibung({form:'octahedron',oberflaeche:'enamel',brille:'round',kopf:'beret',clip:true}),
    'Oktaeder in Emaille glänzend, weiß, Augen schwarz; Brille rund, Baskenmütze, Clip');
  assert.equal(A.beschreibung({form:'cube',farbe:'himmel'}),'Würfel in Porzellan seidenmatt, Farbe Himmelblau, Augen schwarz; Brille rechteckig');
});

test('102 Ebenen: 6 Körper × 17 (5 Oberflächen, 4 Augen, 4 Brillen, 4 Zubehör), WebP 320 × 320, lokal im Office',()=>{
  // Die Kugel kam am 05.12.2026 dazu (Gari: «me gustaría que hicieras la esfera»), gerendert wie die anderen.
  assert.deepEqual(A.FORMEN.map(([k])=>k),['tetrahedron','cube','octahedron','dodecahedron','icosahedron','sphere']);
  assert.equal(A.beschreibung({form:'sphere'}),'Kugel in Porzellan seidenmatt, weiß, Augen schwarz; Brille rechteckig');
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

test('Eingebunden: Panel-Kopf, Zeile über dem Chat, Editor in «Mein Assistent»; nur Farben aus den Tokens',()=>{
  const html=read('app/index.html');
  assert.ok(html.includes('<link rel="stylesheet" href="./office-avatar.css?v=8">'));
  assert.ok(html.indexOf('./office-personal.js?v=romy7')<html.indexOf('<script src="./office-avatar.js?v=13"></script>'));
  assert.match(read('app/dashboard.js'),/\(key === 'chat' \? '<span class="assistant-avatar" data-assistant-avatar aria-hidden="true"><\/span>' : ''\)/);
  assert.match(read('app/office-personal.js'),/try\{window\.TBA_OFFICE_AVATAR\.editor\(aussehen\)\}catch\{aussehen\.remove\(\)\}/);
  const css=read('app/office-avatar.css');
  assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i,'nur Farben aus den Tokens');
  assert.match(css,/@media \(prefers-reduced-motion:no-preference\)\{\.assistant-avatar--gross\{animation:/,'Schweben nur ohne reduzierte Bewegung');
  assert.match(css,/\.assistant-avatar\.is-fehlt\{display:none\}/,'fehlt ein Bild, verschwindet nur der Avatar');
  assert.doesNotMatch(css,/\.assistant-avatar\{[^}]*background:var/,'ohne graue Kachel (Gari, 05.12.2026)');
  assert.match(css,/@media \(max-width:899px\)\{\s*\.assistant-identity\{position:sticky;/,'auf dem Telefon schwebt der Kopf über dem Chat');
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
  assert.equal(A.beschreibung({form:'sphere',oberflaeche:'pompon',farbe:'gelb',brille:'none'}),'Kugel in Pompón, Farbe Gelb, Augen schwarz');
  const src=readFileSync(new URL('../app/office-avatar.js',import.meta.url),'utf8');
  assert.match(src,/dataset\.nurKugel=''/);
  assert.ok(existsSync(new URL('../app/avatar/blanca-live/pompon.webp',import.meta.url)),'Fellbild für den Pompón');
});

test('Augen und Brillen nur in 3D: fünf Augenformen, drei weitere Brillen; ohne 3D die bisherigen Bilder',()=>{
  // Gari (05.12.2026): «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»
  assert.deepEqual(A.AUGEN.map(([k])=>k),['punkt','gross','hoch','klein','muede']);
  assert.equal(A.normal({augen:'gross'}).augen,'gross');
  assert.equal(A.normal({augen:'riesig'}).augen,'punkt');
  assert.equal(A.waehlen({},'augen','muede').augen,'muede');
  for(const [b,bild] of [['pilot','frame'],['lennon','round'],['retro','round']])assert.equal(A.ebenen({brille:b}).at(-1),bild,b);
  assert.deepEqual(A.ebenen({augen:'muede'}),['ceramic','eye0','frame'],'ohne 3D die bisherigen Augen');
  assert.equal(A.beschreibung({form:'sphere',oberflaeche:'pompon',farbe:'gelb',augen:'gross',brille:'retro'}),'Kugel in Pompón, Farbe Gelb, Augen groß; Retrobrille');
  assert.equal(A.beschreibung({brille:'pilot',augen:'muede'}),'Würfel in Porzellan seidenmatt, weiß, Augen müde; Pilotenbrille');
});
