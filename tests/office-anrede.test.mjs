// Anrede (24.12.2026): Das Office siezt. Nur der KI-Assistent duzt (28.11.2026), in Chat, Live, Threads und den Gesprächen der Werkzeuge. Geprüft wird,
// was am Bildschirm steht: Texte im Code, ohne Kommentare.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const wurzel=new URL('../',import.meta.url),liste=d=>fs.readdirSync(new URL(d,wurzel)).filter(f=>/\.(js|html)$/.test(f)).map(f=>d+f);
// Hier spricht der Assistent, oder man spricht mit ihm
const ASSISTENT=/-assistent\.js$|^notizbuch-sofia\.js$|^terminplan(\.html|-dialogue\.js|-rebuild\.js)$|^app\/(ai|app|assistant-i18n|bandeja|chat-stream-recovery|final-round|office-avatar|office-engine-chat|office-personal|shell|turn-integrity|voice-output|work)\.js$/;
const ohne=t=>t.replace(/<!--[\s\S]*?-->/g,'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[\s;{}])\/\/.*$/gm,'$1');
test('Außerhalb des Assistenten siezt das Office',()=>{
  const da=[];for(const f of ['','app/','pages/'].flatMap(liste)){if(ASSISTENT.test(f))continue;
    // «dir» ist im Code auch eine Richtung: Es zählt nur in einem Satz.
    for(const m of ohne(fs.readFileSync(new URL(f,wurzel),'utf8')).matchAll(/(?<![\p{L}\d_.$'"[-])([Dd]ich|[Dd]ein(?:e[nmrs]?)?|[Dd]u)(?![\p{L}\d_.(=:-])/gu)){const s=m.input.slice(Math.max(0,m.index-40),m.index+40);if(!/^\s*[,)=]/.test(m.input.slice(m.index+m[0].length)))da.push(f+': …'+s.replace(/\s+/g,' ')+'…')}}
  assert.deepEqual(da,[]);
});
