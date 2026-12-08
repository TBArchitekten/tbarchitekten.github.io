/* Projekt-Hub · Regeln der Seite ohne Oberfläche (08.12.2026, Claude). Für hub.js und die Tests. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.TBA_HUB=api;
})(typeof self!=='undefined'?self:globalThis,function(){
'use strict';
const ISO=/^\d{4}-\d{2}-\d{2}/;
function datumLang(iso){const t=String(iso||'');if(!ISO.test(t))return '';const [j,m,d]=t.slice(0,10).split('-');return d+'.'+m+'.'+j}
function heute(jetzt=new Date()){return jetzt.getFullYear()+'-'+String(jetzt.getMonth()+1).padStart(2,'0')+'-'+String(jetzt.getDate()).padStart(2,'0')}
// Ein Passwort, das die Person selbst festlegt: mindestens zehn Zeichen, beide Eingaben gleich.
function passwortFehler(a,b){
  if(String(a||'').length<10)return 'Bitte mindestens zehn Zeichen.';
  if(a!==b)return 'Die beiden Eingaben sind nicht gleich.';
  return '';
}
// Antwort der Anmeldung beim Speichern des eigenen Passworts, in Worten für die Bauherrschaft.
function speicherFehler(error){
  const code=String(error?.code||''),text=String(error?.message||'');
  if(code==='weak_password'||/weak|leaked|pwned|easy to guess/i.test(text))return 'Dieses Passwort ist zu leicht zu erraten oder schon einmal bekannt geworden. Bitte ein anderes wählen.';
  if(code==='same_password'||/should be different|same/i.test(text))return 'Bitte ein anderes Passwort als das Startpasswort wählen.';
  return 'Das Passwort konnte nicht gespeichert werden.';
}
const KATEGORIE={plaene:'Pläne',dokumente:'Dokumente',terminplan:'Terminplan'};
const ART={praesentation:'Präsentation',protokoll:'Protokoll',plan:'Plan',terminplan:'Terminplan',sonstiges:'Dokument'};
// Was die Bauherrschaft sieht: nur Veröffentlichtes. Pläne: der aktuelle Planstand (ohne Planstand alle Pläne);
// Terminplan: unter «Termine» (wie in der Datenbank, Bereich termine); Dokumente: alles Übrige, das Neueste zuerst.
function ordnen(dokumente,staende){
  const sichtbar=(Array.isArray(dokumente)?dokumente:[]).filter(d=>d&&d.is_published!==false);
  const aktuell=(Array.isArray(staende)?staende:[]).find(s=>s.is_current&&s.category==='plaene')||null;
  const plaeneAlle=sichtbar.filter(d=>d.category==='plaene');
  const plaene=(aktuell?plaeneAlle.filter(d=>d.stand_id===aktuell.id):plaeneAlle).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)||String(a.title).localeCompare(String(b.title),'de'));
  const neuesteZuerst=(a,b)=>String(b.document_date||'').localeCompare(String(a.document_date||''))||String(a.title).localeCompare(String(b.title),'de');
  const terminplan=sichtbar.filter(d=>d.category==='terminplan').sort(neuesteZuerst);
  const weitere=sichtbar.filter(d=>d.category!=='plaene'&&d.category!=='terminplan').sort(neuesteZuerst);
  return {stand:aktuell,plaene,terminplan,dokumente:weitere};
}
// Termine: was noch kommt zuerst (nach Datum), Vergangenes danach (das Jüngste zuerst).
function termineOrdnen(termine,tag=heute()){
  const t=(Array.isArray(termine)?termine:[]).filter(x=>x&&ISO.test(String(x.datum||'')));
  const kommend=t.filter(x=>x.datum>=tag).sort((a,b)=>a.datum.localeCompare(b.datum));
  const vorbei=t.filter(x=>x.datum<tag).sort((a,b)=>b.datum.localeCompare(a.datum));
  return {kommend,vorbei};
}
const KONTAKT=[['office','Büro'],['street','Straße'],['postal','Ort'],['phone','Telefon'],['fax','Fax'],['email','E-Mail'],['website','Web']];
function kontaktZeilen(kontakt){
  const k=kontakt&&typeof kontakt==='object'?kontakt:{};
  return KONTAKT.map(([key,name])=>[name,String(k[key]??'').trim(),key]).filter(([,wert])=>wert);
}
// Kopfzeile des Planstands: das Datum nur, wenn es nicht schon in der Bezeichnung steht.
function standZeile(stand){const label=String(stand?.label||'').trim(),d=datumLang(stand?.stand_date);return d&&!label.includes(d)?(label?label+' · '+d:d):label}
// Ein Link nach außen nur mit https.
function sichererLink(url){try{const u=new URL(String(url||''));return u.protocol==='https:'?u.href:''}catch{return ''}}
return Object.freeze({datumLang,heute,passwortFehler,speicherFehler,KATEGORIE,ART,ordnen,termineOrdnen,kontaktZeilen,standZeile,sichererLink});
});
