// robots.txt, bevor das Office nachts eine amtliche Seite holt (27.12.2026). Erfundene Häuser, nichts ruft ein Netz auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {darf,grundDagegen,lesen} from '../supabase/functions/office-vorschriften/robots.mjs';
import {nurHier} from '../supabase/functions/office-vorschriften/quellen.mjs';
const A='https://amt.example';

test('Die Gruppe mit unserem Namen geht vor; die längste passende Regel gilt, bei gleicher Länge die, die erlaubt',()=>{
  const alle=lesen('User-agent: *\nDisallow: /suche\nAllow: /suche/hilfe\nDisallow: /*.pdf$\nCrawl-delay: 10\n\nUser-agent: AndererBot\nDisallow: /\n');
  assert.equal(alle.pause,10);assert.deepEqual(['/gesetze/','/suche?q=x','/suche/hilfe','/a/b.pdf','/a/b.pdf?x=1'].map(p=>darf(alle,A+p)),[true,false,true,false,true]);
  const wir=lesen('User-agent: *\nDisallow: /\n\nUser-agent: TBA-Office\nUser-agent: Zweiter\nDisallow: /intern/\n');assert.deepEqual(['/','/intern/x'].map(p=>darf(wir,A+p)),[true,false]);
  assert.equal(darf(lesen('User-agent: *\nDisallow:\n'),A+'/x'),true,'ein leeres Verbot verbietet nichts');assert.equal(darf(lesen(''),A+'/x'),true);assert.equal(darf(lesen('User-agent: *\nDisallow: /a\nAllow: /a\n'),A+'/a'),true);
  assert.equal(darf(lesen('User-agent: *\nDisallow: /übersicht/\n'),A+'/%C3%BCbersicht/1'),false,'Umlaute zählen gleich, wie immer sie geschrieben sind');
});

test('Ohne lesbare robots.txt wird nichts geholt; nur wo es keine gibt, ist alles offen; je Haus wird einmal gefragt',async()=>{
  const mit=(status,text='')=>grundDagegen(A+'/liste.pdf',async()=>({status,text}));
  assert.deepEqual([await mit(404),await mit(410),await mit(200,'User-agent: *\nDisallow: /geheim/'),await mit(200,'<!DOCTYPE html><html></html>')],['','','','']);
  assert.deepEqual([await mit(403),await mit(429),await mit(503),await mit(200,'User-agent: *\nDisallow: /')],['robots_403','robots_429','robots_503','robots_verbietet']);
  assert.match(await grundDagegen(A+'/x',async()=>{throw new Error('timeout')}),/^robots_unerreichbar: timeout$/);
  let n=0;const merk=new Map(),hole=async()=>{n++;return {status:200,text:'User-agent: *\nDisallow: /b'}};assert.deepEqual([await grundDagegen(A+'/a',hole,merk),await grundDagegen(A+'/b',hole,merk),n],['','robots_verbietet',1]);
});

test('Weitergereicht wird nur Bestelltes: drei Listen und drei amtliche Blätter, auch nach einer Weiterleitung nichts sonst; geschrieben wird dabei nichts',()=>{
  const ja=['https://recht.nrw.de/system/files/2025-11/liste.pdf','https://dokumente.hamburg.de/resource/blob/1/a/liste.pdf','https://www.schleswig-holstein.de/mm/downloads/MILIG/GVOBl/GVOBl_1.pdf','https://verkuendungsportal.schleswig-holstein.de/gvobl/','https://gvbl.sachsen-anhalt.de/2026/12','https://www.amtsblatt.saarland.de/jportal/docs/a.pdf'],
    nein=['http://www.amtsblatt.saarland.de/a.pdf','https://www.schleswig-holstein.de/DE/Impressum','https://www.hamburg.de/','https://recht.nrw.de/suche?q=x','https://amtsblatt.saarland.de.amt.example/a.pdf','https://amt.example/a.pdf','https://name@gvbl.sachsen-anhalt.de/','https://gvbl.sachsen-anhalt.de:8443/','file:///etc/passwd','liste.pdf',''];
  assert.deepEqual(ja.map(nurHier),ja.map(()=>true));assert.deepEqual(nein.map(nurHier),nein.map(()=>false));
  const quelle=fs.readFileSync(new URL('../supabase/functions/office-vorschriften/index.ts',import.meta.url),'utf8'),rufe=quelle.slice(quelle.indexOf('async function rufe('),quelle.indexOf('async function hole(')),weiter=quelle.slice(quelle.indexOf('async function amtlich('),quelle.indexOf('async function lies('));
  assert.ok(rufe.indexOf('for (')<rufe.indexOf('!nur(url)')&&rufe.indexOf('!nur(url)')<rufe.indexOf('grundDagegen(')&&rufe.indexOf('grundDagegen(')<rufe.indexOf('await fetch('),'bei jeder Adresse zuerst: bestellt?, dann robots.txt, dann holen');
  assert.match(weiter,/rufe\(adresse, undefined, false, nurHier, stueck\)/);assert.ok(!/\bsb\b|from\(/.test(weiter));assert.ok(quelle.indexOf('geheimnisPasst(String(body?.secret')<quelle.indexOf('amtlich(String(body.amtlich)'));
  for(const m of quelle.matchAll(/"User-Agent": "([^"]+)"/g))assert.match(m[1],/TBA-Office.*Titus Bernhard Architekten/,'das Office nennt überall seinen Namen');
});
