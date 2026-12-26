// TBA Office · «Woche für Woche» in den Anleitungen der Leistungsphasen (Gari, 23.12.2026). Aus dem Muster-Planner und den Tagen des
// Muster-Terminplans, aufgeteilt von planner-wochen-kern.js; dieselbe Aufteilung zeigt der Planner jedes Projekts unter «Wochen».
// Die drei Planner-Anleitungen bauen den Abschnitt beim Erzeugen ein. Die Anleitung Vergabe ist von Hand geschrieben: Dort steht er zwischen
// zwei Marken, neu geschrieben mit   node scripts/wochen-anleitung.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),require=createRequire(import.meta.url);
const K=require('../planner-wochen-kern.js'),W=require('../wochen-kern.js'),V=require('../vergabe.js');
const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

const wer=k=>k.rolleText||K.ROLLEN[k.rolle];
function woche(w,offen,alle){
  const nrVon=tag=>alle.find(x=>tag>=x.montag&&tag<=W.plus(x.montag,6))?.nr||null;
  const li=(k,zusatz='')=>'<li class="wo-'+k.rolle+'"><a href="#'+esc(k.ziel||k.id)+'">'+esc(k.titel)+'</a><small>'+[wer(k),zusatz,k.bedingt?'nur, wenn es zutrifft':''].filter(Boolean).map(esc).join(' · ')+'</small></li>';
  const spalte=(titel,l,z)=>l.length?'<div class="wo-spalte"><h4>'+titel+'</h4><ul>'+l.map(k=>li(k,z(k))).join('')+'</ul></div>':'';
  const ziel=w.abgaben.length?w.abgaben.map(a=>'<b>'+(a.id?'Abgabe '+esc(a.id)+': ':'')+esc(a.name)+'</b>').join('<br>'):w.fuehrtZu?(w.fuehrtZu.id?'führt zu '+esc(w.fuehrtZu.id)+' · ':'als Nächstes: ')+esc(w.fuehrtZu.name):'';
  const nur=r=>({...w,fertig:w.fertig.filter(k=>k.rolle===r),beginnen:w.beginnen.filter(k=>k.rolle===r),laufen:w.laufen.filter(k=>k.rolle===r)}),zahl=r=>{const x=nur(r);x.ruhig=!x.fertig.length&&!x.beginnen.length;return x.ruhig&&!x.laufen.length?'nichts':K.kurz(x)};
  return '<details class="wo-woche"'+(offen?' open':'')+'><summary><strong>'+K.wocheText(w)+'</strong><span>'+ziel+'</span><em class="wo-z-alle">'+K.kurz(w)+'</em><em class="wo-z-leitung">'+zahl('leitung')+'</em><em class="wo-z-mitarbeit">'+zahl('mitarbeit')+'</em></summary>'+
    '<div class="wo-spalten">'+spalte('Fertig werden',w.fertig,()=>'')+spalte('Beginnen',w.beginnen,k=>{const n=nrVon(k.ende);return n?'bis Woche '+n:''})+'</div>'+
    (w.laufen.length?'<p class="wo-weiter"><b>Läuft weiter:</b> '+w.laufen.map(k=>'<span class="wo-'+k.rolle+'"><a href="#'+esc(k.ziel||k.id)+'">'+esc(k.titel)+'</a></span>').join(' ')+'</p>':'')+'</details>';
}
function liste(karten,abgaben){
  const alle=K.aufteilen(karten,{abgaben}),w=K.zusammen(alle);
  return {n:alle.length,html:'<div class="wo"><input type="radio" name="wo-wer" value="alle" id="wo-alle" checked><label for="wo-alle">Alle</label><input type="radio" name="wo-wer" value="leitung" id="wo-leitung"><label for="wo-leitung">Projektleitung</label><input type="radio" name="wo-wer" value="mitarbeit" id="wo-mitarbeit"><label for="wo-mitarbeit">Mitarbeiter/in</label>\n'+
    w.map((x,i)=>woche(x,i===0,alle)).join('\n')+'\n</div>'};
}
/* Der Abschnitt einer Planner-Anleitung und die Karte im Menü darüber. */
export function wochenAbschnitt(bib,phase){
  const {karten,abgaben}=K.ausMuster(bib),l=liste(karten,abgaben);
  return '<section class="kap" id="wochen"><p class="kicker">Woche für Woche</p><h2>Was in welcher Woche ansteht</h2>'+
    '<p>Die '+karten.length+' Karten der '+esc(phase)+', auf '+l.n+' Wochen verteilt wie im Muster-Terminplan. Jede Woche sagt drei Dinge: zu welcher Abgabe sie führt, was fertig sein muss und was beginnt. Ein Klick auf eine Aufgabe führt zu ihrer Erklärung.</p>'+
    '<div class="hinweis"><strong>Im eigenen Projekt gelten die Termine seines Terminplans.</strong> Work → Planner → «Wochen» zeigt dieselbe Ansicht mit den richtigen Tagen, auf Wunsch nur die eigenen Aufgaben. Verschiebt sich der Terminplan, verschieben sich die Wochen mit.</div>'+l.html+'</section>';
}
export const wochenMenue='<a href="#wochen"><span class="kicker">Zuerst</span><strong>Woche für Woche</strong><small>Was in Woche 1, 2, 3 beginnt und was fertig sein muss.</small></a>';
// Beim Drucken sind alle Wochen aufgeklappt.
// Fundstellen im Text öffnen ihren Wortlaut als Blatt (vorschriften-blatt.js).
export const recht='<script src="./vorschriften-verweis.js?v=11"></script>\n<script src="./vorschriften-blatt.js?v=23" data-verlinke="main"></script>\n';
export const druckAuf="<script>\naddEventListener('beforeprint',()=>document.querySelectorAll('details').forEach(d=>{d.dataset.zu=d.open?'':'1';d.open=true}));\naddEventListener('afterprint',()=>document.querySelectorAll('details[data-zu=\"1\"]').forEach(d=>{d.open=false}));\n</script>\n";

// ---------- Vergabe: eine Vergabeeinheit, vorwärts gerechnet, ohne Feiertage ----------
const tagNach=n=>{const w=Math.floor((n-1)/5);return W.plus('2027-01-11',7*w+(n-1)%5)}; // der n-te Arbeitstag ab einem Montag
const ZIELE={lv:'lv',kosten:'lv',freigabe:'terminplan',versand:'lv',angebotsfrist:'preisspiegel',angebotsabgabe:'preisspiegel',wertung:'preisspiegel',vorschlag:'vergabe',vergabeentscheidung:'vergabe',auftrag:'vergabe'};
export function kette(umfang){
  const ende={},out=[];
  for(const t of V.kette({nr:'01',titel:'Muster',gewerke:['FE'],umfang,lv:'arch',bedarf:{vergabe:['x']}})){
    const nach=Math.max(0,...(t.dependencies||[]).map(d=>ende[d.pred]+(d.lagDays===0?0:1))),a=t.type==='milestone'?nach||1:Math.max(1,nach),b=t.type==='milestone'?a:a+t.durationAT-1;ende[t.id]=b;
    out.push({id:t.schritt,titel:t.name.replace(/: Muster$/,''),start:tagNach(a),ende:tagNach(b),rolle:/^ARC|Projektleitung/.test(t.owner)?'leitung':'mitarbeit',rolleText:t.owner.replace('ARC','Büro'),ziel:ZIELE[t.schritt],meilenstein:t.type==='milestone'});
  }
  return out;
}
const MARKE=['<!-- WOCHEN: scripts/wochen-anleitung.mjs -->','<!-- /WOCHEN -->'];
export function vergabeAbschnitt(){
  const wochenVon=u=>K.aufteilen(kette(u)).length,k=kette('M'),alle=K.aufteilen(k,{abgaben:k.filter(x=>x.id==='versand'||x.id==='auftrag').map(x=>({am:x.ende,name:x.id==='versand'?'Versand an die Bieter':'Auftrag'}))});
  // Hier gibt es keine Rollenwahl: Je Zeile steht, bei wem der Schritt liegt.
  return MARKE[0]+'\n<section class="kap" id="wochen">\n<p class="kicker">Woche für Woche</p>\n<h2>Eine Vergabe in '+alle.length+' Wochen</h2>\n'+
    '<p>So verteilt sich eine Vergabeeinheit mittleren Umfangs mit den Richtdauern des Büros, ohne Feiertage gerechnet. Kleine Vergaben brauchen '+wochenVon('S')+' Wochen, große '+wochenVon('L')+', sehr große '+wochenVon('XL')+'. Im Projekt gilt der Vergabeterminplan: Er rechnet vom Bedarf laut Bauzeitenplan zurück, und Work → Planner → «Wochen» zeigt, was davon diese Woche ansteht.</p>\n<div class="wo">\n'+
    K.zusammen(alle).map((w,i)=>woche(w,i===0,alle).replace(/<em class="wo-z-(leitung|mitarbeit)">.*?<\/em>/g,'')).join('\n')+'\n</div>\n</section>\n'+MARKE[1];
}
export function vergabeSeite(html){
  const neu=vergabeAbschnitt(),a=html.indexOf(MARKE[0]),b=html.indexOf(MARKE[1]);if(a<0||b<a)throw new Error('Marken fehlen in vergabe-hilfe.html');
  return html.slice(0,a)+neu+html.slice(b+MARKE[1].length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const p=path.join(REPO,'vergabe-hilfe.html');fs.writeFileSync(p,vergabeSeite(fs.readFileSync(p,'utf8')));console.log('geschrieben: vergabe-hilfe.html')}
