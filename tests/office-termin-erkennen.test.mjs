// Kalender-Knopf unter der Entwurfskarte (05.12.2026, Gari: «Botón sí»). Die App erkennt den Tag im Entwurf selbst;
// das hängt nicht davon ab, ob das Modell fragt. Erfundene Namen, keine echten Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
const T=createRequire(import.meta.url)('../app/termin-erkennen.js');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const SA=new Date(2026,11,5,9,0); // Samstag, 05.12.2026
const kurz=(text,ref=SA)=>T.termineImText(text,ref).map(t=>[t.datum,t.start,t.ende,t.frist]);

test('Termine mit Tag und Uhrzeit, auf Deutsch und Spanisch',()=>{
  assert.deepEqual(kurz('Hallo Tobias, Freitag um 10 Uhr passt mir gut.'),[['2026-12-11','10:00',null,false]]);
  assert.deepEqual(kurz('Sehr geehrter Herr Brandt, Mittwoch um 14 Uhr passt mir gut.'),[['2026-12-09','14:00',null,false]]);
  assert.deepEqual(kurz('Gerne am 12.12. von 14 bis 15:30 Uhr in Ihrem Büro.'),[['2026-12-12','14:00','15:30',false]]);
  assert.deepEqual(kurz('Freitag, den 18.12.2026 um 11:30 Uhr passt.'),[['2026-12-18','11:30',null,false]],'Wochentag mit Datum: das Datum gilt');
  assert.deepEqual(kurz('Guten Morgen Frau Huber, morgen früh um 9:00 komme ich vorbei.'),[['2026-12-06','09:00',null,false]]);
  assert.deepEqual(kurz('Hola Ana, el viernes a las 10 me va bien.'),[['2026-12-11','10:00',null,false]]);
  assert.deepEqual(kurz('por la mañana estoy en obra, mañana a las 9:30 en la oficina.'),[['2026-12-06','09:30',null,false]]);
  assert.deepEqual(kurz('Treffen am 3.1. um 10 Uhr'),[['2027-01-03','10:00',null,false]],'Anfang Januar im Dezember: nächstes Jahr');
  assert.deepEqual(kurz('Heute habe ich die Pläne geschickt. Heute um 15 Uhr rufe ich an.'),[['2026-12-05','15:00',null,false]]);
});

test('Fristen werden Aufgaben; ganze Tage nur, wenn klar ein Tag gemeint ist',()=>{
  assert.deepEqual(kurz('Wir senden Ihnen die Pläne bis zum 15. Dezember.'),[['2026-12-15',null,null,true]]);
  assert.deepEqual(kurz('hasta el 20 de diciembre de 2026 enviamos el plano'),[['2026-12-20',null,null,true]]);
  assert.deepEqual(kurz('Am Montag komme ich vorbei. Freitag passt nicht.'),[['2026-12-07',null,null,false]]);
  assert.deepEqual(kurz('Morgen schicke ich die Pläne; bis morgen brauche ich Ihre Freigabe.'),[['2026-12-06',null,null,true]]);
});

test('Kein Knopf für Öffnungszeiten, Vergangenes, Tageszeiten und bloße Zahlen',()=>{
  assert.deepEqual(kurz('Ich bin Montag bis Freitag von 8 bis 17 Uhr erreichbar.'),[]);
  assert.deepEqual(kurz('Atendemos de lunes a viernes.'),[]);
  assert.deepEqual(kurz('Ihre E-Mail vom 3.12. habe ich erhalten.'),[]);
  assert.deepEqual(kurz('Die Wohnung hat 3 Zimmer, Montag 12 Personen.'),[]);
  assert.deepEqual(kurz('Guten Morgen! Am Morgen bin ich auf der Baustelle.'),[]);
  assert.deepEqual(kurz(''),[]);
  assert.equal(T.termineImText('Freitag um 10 Uhr, Montag um 9 Uhr, Dienstag um 8 Uhr',SA).length,2,'höchstens zwei Knöpfe');
});

test('Beschriftung, Titel aus dem Betreff, Schlüssel',()=>{
  assert.equal(T.beschriftung({datum:'2026-12-11',start:'10:00',ende:null}),'Fr 11.12., 10:00');
  assert.equal(T.beschriftung({datum:'2026-12-12',start:'14:00',ende:'15:30'}),'Sa 12.12., 14:00–15:30');
  assert.equal(T.beschriftung({datum:'2026-12-15',start:null,ende:null}),'Di 15.12.');
  assert.equal(T.titel('AW: Re: BV Lindenhof – Abstimmung',false),'BV Lindenhof – Abstimmung');
  assert.equal(T.titel('',false),'Termin aus Entwurf');
  assert.equal(T.titel('Pläne Bauantrag',true),'Frist: Pläne Bauantrag');
  assert.equal(T.schluessel('email','a','b'),T.schluessel('email','a','b'));
  assert.notEqual(T.schluessel('email','a','b'),T.schluessel('email','a','c'));
});

test('Die Karte zeigt den Knopf, trägt mit einem Tippen ein und nimmt es zurück',()=>{
  const eintraege=new Map(),aufrufe=[];
  const window={TBA_TERMIN_ERKENNEN:T,ISABELLA_APP:{
    entwurfEintrag:k=>eintraege.get(k)||null,
    entwurfEintragen:p=>{aufrufe.push(p);const r={id:'e1',kind:p.frist?'task':'event'};eintraege.set(p.key,r);return r},
    entwurfZuruecknehmen:k=>eintraege.delete(k)}};
  let klick=null;
  const document={addEventListener(type,fn){if(type==='click')klick=fn},
    createElement:()=>({set innerHTML(h){this.html=h},get firstElementChild(){return {html:this.html,querySelector:()=>({focus(){}})}}})};
  runInNewContext(read('app/termin-erkennen.js'),{window,globalThis:window});
  runInNewContext(read('app/entwurf-karte.js'),{window,document,navigator:{},setTimeout});
  const e={art:'email',varianten:[{titel:'Zusagen',betreff:'AW: BV Lindenhof',text:'Hallo Tobias, Freitag um 10 Uhr passt mir gut.'},
    {titel:'Später',betreff:'AW: BV Lindenhof',text:'Hallo Tobias, die Pläne schicke ich bis zum 15. Dezember.'}]};
  const k=window.TBA_ENTWURF.html(e,{am:'2026-12-05T08:00:00.000Z'});
  assert.match(k,/<div class="entwurf-termine"><span class="entwurf-termin" data-key="entwurf-[a-z0-9]+" data-datum="2026-12-11" data-start="10:00" data-ende="" data-frist="" data-titel="BV Lindenhof" data-notiz="Aus dem Entwurf «Zusagen»: Freitag um 10 Uhr"><button type="button" data-entwurf-termin><svg[^>]*>.*?<\/svg>In den Kalender: Fr 11\.12\., 10:00<\/button><\/span><\/div>/);
  assert.match(k,/data-datum="2026-12-15" data-start="" data-ende="" data-frist="1" data-titel="Frist: BV Lindenhof"[^>]*><button type="button" data-entwurf-termin><svg[^>]*>.*?<\/svg>Als Aufgabe: bis Di 15\.12\.<\/button>/);
  assert.doesNotMatch(window.TBA_ENTWURF.html({art:'email',varianten:[{titel:'Danke',text:'Vielen Dank für die Pläne.'}]}),/entwurf-termine/,'ohne Tag kein Knopf');
  // Ein Tippen: eintragen, dann zeigt die Karte «Im Kalender» mit «Rückgängig».
  const box={dataset:{key:'entwurf-x',datum:'2026-12-11',start:'10:00',ende:'',frist:'',titel:'BV Lindenhof',notiz:'n'},isConnected:true,
    replaceWith(n){this.ersetzt=n}};
  const knopf={hasAttribute:a=>false,closest:sel=>sel.includes('data-entwurf-termin')?knopf:sel==='.entwurf-termin'?box:null};
  klick({target:{closest:sel=>knopf.closest(sel)}});
  assert.deepEqual(aufrufe.map(a=>[a.key,a.datum,a.start,a.frist,a.titel]),[['entwurf-x','2026-12-11','10:00',false,'BV Lindenhof']]);
  assert.match(box.ersetzt.html,/^<span class="entwurf-termin is-eingetragen"[^>]*><span><svg[^>]*>.*?<\/svg>Im Kalender: Fr 11\.12\., 10:00<\/span><button type="button" data-entwurf-zurueck aria-label="Termin Fr 11\.12\., 10:00 wieder entfernen">Rückgängig<\/button><\/span>$/);
  // Nach dem Neuzeichnen bleibt es eingetragen.
  assert.match(window.TBA_ENTWURF.html({art:'email',varianten:[{titel:'Zusagen',betreff:'AW: BV Lindenhof',text:'Hallo Tobias, Freitag um 10 Uhr passt mir gut.'}]},{am:'2026-12-05T08:00:00.000Z'}),/entwurf-termin is-eingetragen|In den Kalender/);
});

test('App: eintragen als Termin oder Aufgabe, mit Schlüssel, und zurücknehmen',()=>{
  const app=read('app/app.js');
  assert.match(app,/entwurfEintragen:\(p\)=>\{/);
  assert.match(app,/kind='event';item=\{id:uid\(\),title,date:datum,start:start\|\|'00:00',duration:start\?dauer:1440,allDay:!start,categoryId,projectId:null,recurrence:\{\},notes,metadata:meta\};/);
  assert.match(app,/kind='task';item=\{id:uid\(\),title,date:datum,done:false/);
  assert.match(app,/const meta=\{source:'entwurf',entwurf:key\}/);
  assert.match(app,/entwurfZuruecknehmen:\(key\)=>\{[\s\S]{0,300}tombstone\(found\.kind,found\.id\);\s*mutation\(found\.kind,'delete',before,null,'manual'\)/);
});
