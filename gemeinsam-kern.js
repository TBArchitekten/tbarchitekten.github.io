/* TBA Office · Zwei Personen am selben Entwurf (23.12.2026, Claude; Durchsicht vom 22.12.2026). Jemand bereitet eine Ausgabe am Schreibtisch
   vor, eine Kollegin öffnet denselben Entwurf und ergänzt ihn. Gespeichert wird nur auf dem Stand, den die Seite kennt (updated_at). Ist er
   überholt, werden beide Änderungen zusammengeführt statt überschrieben: Was nur eine Seite geändert hat, gilt; haben beide dasselbe Feld
   geändert, gilt, was hier steht. In Listen zählt jede Zeile für sich. Rein, ohne DOM, im Browser und in Node. */
(function(root){
'use strict';
const ist=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),kopie=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const form=v=>Array.isArray(v)?v.map(form):ist(v)?Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined&&v[k]!==null).map(k=>[k,form(v[k])])):v,text=v=>JSON.stringify(form(v??null)),gleich=(a,b)=>text(a)===text(b);
// Woran man eine Zeile wiedererkennt: an ihrer Kennung, sonst am Namen, sonst am ganzen Inhalt
const kennung=l=>['id','name'].find(k=>l.length&&l.every(x=>ist(x)&&x[k]))||'';
/* basis: was zuletzt gemeinsam war; hier: was diese Seite will; dort: was inzwischen gespeichert ist */
function drei(basis,hier,dort){
  if(gleich(hier,dort)||gleich(hier,basis))return dort;
  if(gleich(dort,basis))return hier;
  if(ist(hier)&&ist(dort)){
    const b=ist(basis)?basis:{},r={};for(const k of new Set([...Object.keys(dort),...Object.keys(hier)])){const v=drei(b[k],hier[k],dort[k]);if(v!==undefined)r[k]=v}return r;
  }
  if(Array.isArray(hier)&&Array.isArray(dort)){
    const b=Array.isArray(basis)?basis:[],k=kennung([...b,...hier,...dort]),m=l=>new Map(l.map(x=>[k?String(x[k]):text(x),x])),B=m(b),H=m(hier),D=m(dort),r=[];
    for(const [i,x] of D){if(H.has(i))r.push(k?drei(B.get(i),H.get(i),x):x);else if(!B.has(i))r.push(x)}   // sonst: hier herausgenommen
    for(const [i,x] of H)if(!D.has(i)&&!B.has(i))r.push(x);                                                 // sonst: dort herausgenommen
    return r;
  }
  return hier;
}
const nur=(zeile,felder)=>Object.fromEntries(Object.keys(felder).map(k=>[k,zeile[k]]));
/* Schreibt felder in die Zeile z.id, wenn sie noch auf dem Stand z.fassung ist. z.basis: ihre Felder, wie sie zuletzt gemeinsam waren.
   → {ok,felder} gespeichert; mit anders:true hat jemand dazwischen gespeichert, und felder ist beides zusammen; {weg:true} verworfen;
     {zu:zeile} inzwischen abgeschlossen (status = fertig); {fehler}. spalte: woran z.id steht, sonst «id». */
async function speichere(sb,tabelle,z,felder,fertig='',spalte='id'){
  let w=felder,anders=false;
  for(let i=0;i<5;i++){
    const r=await sb.from(tabelle).update(w).eq(spalte,z.id).eq('updated_at',z.fassung).select('updated_at');if(r.error)return {fehler:r.error};
    if(r.data?.length){z.fassung=String(r.data[0].updated_at);z.basis=kopie(w);return {ok:true,anders,felder:w}}
    const q=await sb.from(tabelle).select('*').eq(spalte,z.id).maybeSingle();if(q.error)return {fehler:q.error};
    if(!q.data)return {weg:true};if(fertig&&q.data.status===fertig)return {zu:q.data};
    const dort=nur(q.data,w);if(!gleich(dort,z.basis))anders=true;w=drei(z.basis,w,dort);z.basis=kopie(dort);z.fassung=String(q.data.updated_at);
  }
  return {fehler:{message:'bitte die Seite neu laden'}};
}
const api={drei,gleich,nur,speichere,kopie};
root.TBA_GEMEINSAM=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
