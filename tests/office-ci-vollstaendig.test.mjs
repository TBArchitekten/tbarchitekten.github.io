// Jeder Browser-Test läuft in der CI (08.12.2026: sechs liefen bisher nur von Hand). Ein neuer Test ohne Schritt im
// Workflow fällt hier auf. Dazu: die alte Adresse /hub/ führt zu /pages/.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Jeder Browser-Test steht in einem Workflow',()=>{
  const workflows=readdirSync(new URL('../.github/workflows/',import.meta.url)).filter(f=>/\.ya?ml$/.test(f)).map(f=>read('.github/workflows/'+f)).join('\n');
  const tests=readdirSync(new URL('./browser/',import.meta.url)).filter(f=>f.endsWith('.chromium.mjs'));
  assert.ok(tests.length>40);
  assert.deepEqual(tests.filter(f=>!workflows.includes('tests/browser/'+f)),[]);
});

test('Die alte Adresse /hub/ führt mit ihren Parametern zu /pages/',()=>{
  const html=read('hub/index.html');
  assert.match(html,/location\.replace\('\.\.\/pages\/'\+location\.search\+location\.hash\)/);
  assert.match(html,/<meta http-equiv="refresh" content="0; url=\.\.\/pages\/">/);
  assert.match(html,/<meta name="robots" content="noindex">/);
});
