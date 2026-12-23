// Office · Der Ton der Anleitungen (23.12.2026): Das Handbuch liest das ganze Büro. Darin steht, wie man arbeitet, und nicht, wer sich etwas
// gewünscht hat, woher eine Idee kam, seit wann es etwas gibt oder wie es gebaut ist. Entstehung gehört in docs/BITACORA.md, Technik nach
// docs/technik/. Meldet dieser Test eine Stelle, den Satz so schreiben, dass ihn jemand versteht, der heute im Büro anfängt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const LISTE=JSON.parse(read('anleitungen.json')).anleitungen;

const TABU=[
  ['eine Person oder ein Wunsch',/\bGari\b|\bEdgar\b|\bTitus\b(?! Bernhard)|\b(Wunsch|Idee|Vorgabe|Auftrag|Entscheidung|Freigabe) (von|vom|der Büroleitung vom)\s+[A-Z0-9]|wünschte sich|hat sich gewünscht/],
  ['ein Vorbild oder eine fremde Quelle der Idee',/\bnach dem Vorbild\b|\bVorbild(er)?:|\binspiriert\b|\bübernommen von [A-Z]|\bSunsama\b|\bPlanfred\b|\bCapmo\b|\bNotion\b|\bLinear\b/],
  ['ein Assistent außerhalb des Office',/\bClaude\b|\bChatGPT\b|\bOpenAI\b|\bGPT-?\d|\bDot\b|\bAnthropic\b|\bWindow\b/],
  ['seit wann es etwas gibt',/\b[Ss]eit (dem )?\d{1,2}\.\s?(\d{1,2}\.|[A-Z][a-zä]+ 20)|\bStand: ?\d{1,2}\.\d{1,2}\.20\d\d|\bneu seit\b|\bbisher (musste|fragte|stand) man\b|\bfrüher (hieß|stand|war) /i],
  ['eine Fassung des Entwurfs',/\bv0\.\d|\bEntwurf v\d|\bVersion 0\.\d/],
  ['Spanisch',/[¿¡ñ]|\b(para|proyecto|oficina|aquí|también|está|según|porque|hacer)\b/i],
  ['Technik',/(^|[\s(`«])(app|supabase|scripts|tests|shared|hub|pages)\/[\w-]+|\b[\w-]+\.(js|mjs|cjs|ts|sql|css|py)\b|\boffice_[a-z]+_?|\bEdge Function\b|\bRLS\b|\bMigration(en)?\b|\bPull Request\b|\bCommit\b/],
  ['eine Notiz zum Bau des Office',/\bTODO\b|\bfolgt noch\b|\bnoch nicht (gebaut|umgesetzt|programmiert)\b|\bfür die, die das Office bauen\b|\bPhase [123] \((noch|später)/]
];
const ABSCHNITT=/^(Technik|Dateien|Quellen|Herkunft|Entstehung|Entscheidungen vom|Noch offen|Was (noch )?folgt)\b|^(Änderungen|Offen|Verlauf der Änderungen)$|^Änderungen (in|seit) (v|Version|\d)/;

// Der lesbare Text einer Anleitung, Zeile für Zeile, und ihre Überschriften.
function lesen(pfad){
  const t=read(pfad);
  if(pfad.endsWith('.md'))return {zeilen:t.split('\n'),titel:[...t.matchAll(/^#{1,4}\s+(.+)$/gm)].map(m=>m[1].trim())};
  const h=(/<main[\s\S]*<\/main>/.exec(t)||[t])[0].replace(/<(script|style)[\s\S]*?<\/\1>/g,'').replace(/<!--[\s\S]*?-->/g,'');
  const klar=x=>x.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
  return {zeilen:h.split(/<\/(?:p|li|td|th|h[1-6]|figcaption|summary|div|text|small)>/).map(klar).filter(Boolean),titel:[...h.matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/g)].map(m=>klar(m[1]))};
}
const treffer=(name,zeilen)=>zeilen.flatMap(z=>TABU.filter(([,r])=>r.test(z)).map(([was,r])=>name+' · '+was+': «'+z.slice(Math.max(0,z.search(r)-50),z.search(r)+90).trim()+'»'));

test('Keine Anleitung erzählt, wie das Office entstand: keine Namen, Vorbilder, Daten, Entwürfe, fremden Assistenten und keine Technik',()=>{
  const l=LISTE.flatMap(x=>{const {zeilen,titel}=lesen(x.pfad);return [...treffer(x.id,[x.name,x.kurz,x.worte,x.titel].filter(Boolean)),...treffer(x.id,zeilen),...titel.filter(t=>ABSCHNITT.test(t)).map(t=>x.id+' · Abschnitt «'+t+'»')]});
  assert.deepEqual(l,[]);
});

test('Auch die Karten der Bibliothek sprechen so: Sie stehen im Planner und in den Anleitungen',()=>{
  const texte=(v,out=[])=>{if(typeof v==='string')out.push(v);else if(Array.isArray(v))v.forEach(x=>texte(x,out));else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(k!=='origin')texte(x,out);return out};
  for(const f of ['muster-planner-lph2-v0.1.json','muster-planner-lph3-v0.3.json','muster-planner-lph5-v0.1.json','muster-planner-lph67-v0.1.json'])
    assert.deepEqual(treffer(f,texte(JSON.parse(read('app/data/'+f)).buckets)),[],f);
});

test('Die Technik einer Anleitung liegt in docs/technik/ unter demselben Namen, und jede Datei dort gehört zu einer Anleitung',()=>{
  const da=new Set(LISTE.map(x=>x.pfad.split('/').pop()));
  for(const f of readdirSync(new URL('../docs/technik/',import.meta.url)))assert.ok(da.has(f),'docs/technik/'+f+' gehört zu keiner Anleitung');
  assert.ok(existsSync(new URL('../docs/technik/OFFICE-SYSTEM.md',import.meta.url)));
});
