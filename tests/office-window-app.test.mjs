// The Window iPhone app opens TBA Office as its second account (decision of Gari, 07.11.2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('In the app the office session comes from the app, never from the page', ()=>{
  const client=read('shared/supabase-client.js');
  // Outside the app (browser) nothing changes: own session with the office storage key.
  assert.match(client,/if \(!bridge\) \{\n    window\.MINDS_SUPABASE = fertig\(window\.supabase\.createClient\(config\.url, config\.publishableKey, \{\n      global,\n      auth: \{\n        storageKey: office\.storageKey,/);
  // Inside the app: access token borrowed through the bridge, no stored session, sign-in in the app.
  assert.match(client,/accessToken: async \(\) => \(await current\(\)\)\?\.access_token \?\? null/);
  assert.match(client,/localStorage\.removeItem\(office\.storageKey\)/);
  assert.match(client,/signOut: async \(\) => \{ cached = null; await call\('session\.signOut'\); return \{ error: null \}; \}/);
  assert.match(client,/signInWithPassword: signInInApp/);
  assert.doesNotMatch(client,/refresh_token|refreshToken/,'the page never sees the refresh token');
});

test('Sign-in and sign-out go through the app; the browser keeps the start page', ()=>{
  const sync=read('app/sync.js'),shell=read('app/shell.js');
  assert.match(sync,/if\(window\.WINDOW_NATIVE\?\.available\)\{void window\.WINDOW_NATIVE\.call\('session\.signIn'\);return\}\n  location\.replace\('\.\.\/'\);/);
  assert.match(sync,/onAuthStateChange\(\(event,session\)=>\{if\(event==='SIGNED_OUT'\|\|!session\)openLogin\(\)\}\)/);
  assert.match(shell,/if\(window\.WINDOW_NATIVE\?\.available\)return;\n  location\.replace\('\.\.\/'\);/);
});

test('Office tabs in the app: Romy, Heute, Kalender, Work, Tools; switch to Persönlich in the menu', ()=>{
  const app=read('app/app.js'),shell=read('app/shell.js');
  assert.match(app,/const WINDOW_TAB_FOR=OFFICE\?\{assistant:'chat',feed:'ahora',calendar:'tiempo',work:'work',tools:'tools',projects:'tools',plans:'tools',planners:'tools',werkzeug:'tools'\}/);
  assert.match(shell,/<button id="officeSwitchAccount" type="button" hidden>Zu Persönlich wechseln<\/button>/);
  assert.match(shell,/includes\('account\.switch'\)/);
  assert.match(shell,/native\.call\('account\.switch',\{to:'personal'\}\)/);
  const index=read('app/index.html');
  for(const s of ['../shared/supabase-client.js?v=office7','./shell.js?v=office101','./app.js?v=office103','./sync.js?v=office9'])
    assert.ok(index.includes(s),s);
});

test('Kalender shows the other account (Persönlich) read-only, only in the app, never saved or synced', ()=>{
  const app=read('app/app.js');
  assert.match(app,/const OTHER_CALENDAR_LABEL=OFFICE\?'Persönlich':'Office';/);
  // Only when the app offers it, through the bridge; the app reads with its own session.
  assert.match(app,/if\(!windowShell\|\|!windowShellCaps\.includes\('calendar\.other'\)\|\|otherCalendar\.loading\)return;/);
  assert.match(app,/native\.call\('calendar\.other',\{from,to\}\)/);
  // Kept apart from state: rendered only, ids marked, no data-kind (so no editor, no drag).
  assert.doesNotMatch(app,/state\.events\.push\([^)]*other|otherCalendar\.rows[^;]*save\(\)/);
  for(const tpl of ['function otherChip','function otherAgendaRow'])assert.ok(app.includes(tpl),tpl);
  const helpers=app.slice(app.indexOf('function otherChip'),app.indexOf('function renderCalendar'));
  assert.doesNotMatch(helpers,/data-kind|calendar-entry/);
  assert.match(app,/if\(e\.otherAccount\)\{\n        h\+=`<div class="wk-event other-account-entry/);
  assert.match(app,/if\(e\.otherAccount\)\{\n      h\+='<div class="event other-account-entry"/);
  assert.match(app,/function renderCalendar\(\)\{loadAkteFristen\(\);loadOtherCalendar\(\);/);
  assert.match(read('app/minds-calendar-shell.css'),/\.other-account-entry/);
});
