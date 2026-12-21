// Symbol des Büros für Office und Pages (Gari, 21.12.2026: «pon este ícono como el oficial del Office y Pages de TBA … solo el
// círculo naranja con las letras de TBA … sin todo el background blanco»): der Kreis ohne Grund (durchsichtig) im Browser und
// für Android; fürs iPhone deckend (iOS füllt Durchsichtiges schwarz), der Kreis füllt dort das Feld.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const png = p => {
  const b = fs.readFileSync(p);
  assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', `${p} ist ein PNG`);
  return {breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20), farbtyp: b[25], bytes: b};
};

test('Office und Pages tragen dasselbe Symbol, durchsichtig im Browser, deckend auf dem iPhone', () => {
  for (const ordner of ['app', 'pages']) {
    for (const [datei, n] of [['icon-512.png', 512], ['icon-192.png', 192], ['icon-32.png', 32], ['apple-touch-icon.png', 180]]) {
      const b = png(`${ordner}/${datei}`);
      assert.deepEqual([b.breite, b.hoehe], [n, n], `${ordner}/${datei}`);
      // Farbtyp 6: RGBA (mit Transparenz); 2: RGB (deckend)
      assert.equal(b.farbtyp, datei === 'apple-touch-icon.png' ? 2 : 6, `${ordner}/${datei}`);
      assert.ok(b.bytes.equals(fs.readFileSync(`app/${datei}`)), `${ordner}/${datei} wie im Office`);
    }
  }
  // favicon.ico für alle Seiten ohne eigenes Symbol (Werkzeuge in eigenen Fenstern): 16, 32 und 48 px
  const ico = fs.readFileSync('favicon.ico');
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
  // Abzeichen der Mitteilungen: einfarbig mit Transparenz
  const abzeichen = png('app/badge-96.png');
  assert.deepEqual([abzeichen.breite, abzeichen.hoehe, abzeichen.farbtyp], [96, 96, 6]);
  assert.match(fs.readFileSync('app/sw.js', 'utf8'), /badge: '\.\/badge-96\.png'/);
  // Manifeste und Verweise mit Version, damit Browser das neue Symbol holen
  for (const [mf, html, pfad] of [['app/office.webmanifest', 'app/index.html', './'], ['pages/manifest.webmanifest', 'pages/index.html', '']]) {
    const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
    assert.deepEqual(m.icons.map(i => i.src), ['./icon-192.png?v=2', './icon-512.png?v=2'], mf);
    const h = fs.readFileSync(html, 'utf8');
    assert.ok(h.includes(`<link rel="icon" href="${pfad}icon-192.png?v=`), html);
    assert.doesNotMatch(h, /icon\.svg/, `${html}: das schwarze Quadrat ist weg`);
  }
  assert.equal(fs.existsSync('app/icon.svg'), false);
});
