// Womit eine Aufgabe erledigt wird und wer jeden Prüfpunkt trägt: für die Anleitungen der Phasen aus derselben Zuordnung wie die Karte im Planner
// (karten-werkzeuge.js, karten-zuordnung.js).
import {createRequire} from 'node:module';
const WZ=createRequire(import.meta.url)('../karten-werkzeuge.js'),esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Hinter dem Prüfpunkt, wenn das Office ihn macht oder vorbereitet
export const traegt=code=>{const p=WZ.punkt(code),w=p&&WZ.WERKZEUGE[p.werkzeug]?.name;return !p||p.grad==='s'?'':' <span class="pl-meta">'+(p.grad==='o'?'● macht das Office':'◐ bereitet das Office vor')+(w?': '+w:'')+'</span>'};
// Die Zeile «Womit» in den Angaben der Karte
export const womit=code=>{const k=WZ.karte(code);return k?'<dt>Womit</dt><dd>'+k.w.map(([w,tun])=>esc(tun)+' <span class="pl-meta">('+esc(WZ.WERKZEUGE[w].name)+')</span>').join(' · ')+'</dd>':''};
