/* TBA Office · Wartezeit der Werkzeug-Assistenten (08.12.2026; Gari: «que en el tiempo de espera uno va viendo lo que la
   IA hace, así se de cuenta uno que la IA está trabajando … Sería bueno para todos los asistentes esto»).
   Terminplan, Kostenberechnung, Kostenvergleich und Listen antworten in einem Stück: ihr Server meldet keine Schritte.
   Die Texte sagen darum nur, was sicher stimmt – worum es geht, dass sie gründlich nachdenkt, dass es länger dauert –,
   gestuft nach der Zeit seit dem Senden. Der Chat und die Threads zeigen die echten Schritte (app/ai.js). */
(function(root){
'use strict';
const SPAETER=[[25,'🧠 {Wer} denkt gründlicher nach …'],[60,'⏳ Das dauert etwas länger, {wer} arbeitet noch …']];
let lauf=null;

// Der Name aus «Mein Assistent» wie im Terminplan; ohne Namen «der KI-Assistent».
function name(){
  for(const w of [root,root.parent]){try{const n=w?.MINDS_ASSISTANT_NAME?.();if(n)return String(n).trim().slice(0,40)}catch{}}
  try{const v=JSON.parse(root.localStorage.getItem('minds-assistant-name')||'null');const n=String(v?.name||'').trim();if(n&&n.length<=40)return n}catch{}
  return '';
}
function einsetzen(text,n=name()){
  return String(text).replace(/\{Wer\}/g,n||'Der KI-Assistent').replace(/\{wer\}/g,n||'der KI-Assistent');
}
// Reine Regel (für die Tests): der Text der letzten Stufe, deren Sekunde erreicht ist.
function textBei(sekunden,stufen,n){
  let text=stufen[0][1];
  for(const [ab,t] of stufen)if(sekunden>=ab)text=t;
  return einsetzen(text,n);
}
// Beim Senden: erste Stufe zum Thema des Werkzeugs, danach die gemeinsamen.
function beginnen(thema){lauf={start:Date.now(),stufen:[[0,thema||'💭 {Wer} denkt nach …'],...SPAETER]}}
function ende(){lauf=null}
function text(){return lauf?textBei((Date.now()-lauf.start)/1000,lauf.stufen):''}
// Hält den Text eines Elements im Takt der Zeit, solange es im Dokument ist und derselbe Lauf dauert.
function binden(el){
  if(!el||!lauf)return false;
  const eigen=lauf,setzen=()=>{const t=text();if(t&&el.textContent!==t)el.textContent=t};
  setzen();
  const uhr=root.setInterval(()=>{if(!el.isConnected||lauf!==eigen){root.clearInterval(uhr);return}setzen()},1000);
  return true;
}
root.TBA_ASSISTANT_WARTEN=Object.freeze({beginnen,ende,text,binden,textBei});
})(window);
