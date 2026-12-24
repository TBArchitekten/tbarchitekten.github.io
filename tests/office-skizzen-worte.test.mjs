// Skizzenbuch, bauen mit Worten: was der KI vom Blatt gesagt wird, was ihre Anweisungen zeichnen, was sich dabei ändert, und der Vertrag mit ihr.
// Rechnet ohne DOM und ohne Netz; die Zeile zum Tippen und Sprechen prüft tests/browser/office-skizzen-grundriss.chromium.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import * as V from '../supabase/functions/office-skizzen-ai/core.mjs';
const require=createRequire(import.meta.url),W=require('../skizzen-worte.js'),G=require('../skizzen-grundriss.js');
let nr=0;const grund=(mehr={})=>({kennung:()=>'k'+(++nr),dicke:{aussen:.46,innen:.145,decke:.38},typ:{aussen:'aw-ziegel',innen:'iw-115',decke:'de-beton'},finde:(n,a)=>n==='AW 1'&&a!=='decke'?{id:'typ-1',dicke:.5}:n==='DE 1'&&a==='decke'?{id:'typ-2',dicke:.4}:null,mitte:[100,50],richtung:0,...mehr});
const nah=(a,b,d=.02,m='')=>assert.ok(Math.abs(a-b)<=d,(m?m+': ':'')+a+' statt '+b);
// Wie im Browser: beschreiben, ausführen
const tu=(g,ops,mehr={})=>{const b=W.beschreibe(g);return {...W.fuehreAus(g,ops,{...grund(mehr),karte:b.karte}),stand:b.stand}},leer={waende:[],oeffnungen:[],decken:[],namen:[]};
const HAUS=[{tun:'haus',breite:12,tiefe:8,winkel_breite:null,winkel_tiefe:null,name:'Alles'},{tun:'teile',raum:'Alles',ab:'West',bei:6.5,name:'Wohnen',rest:'Rest'},{tun:'teile',raum:'Rest',ab:'Süd',bei:3.5,name:'Schlafen',rest:'Rest'},{tun:'teile',raum:'Rest',ab:'Ost',bei:2,name:'Bad',rest:'Flur'}];
const raum=(m,n)=>m.raeume.find(r=>r.name===n);

test('Ein ganzer Grundriss aus vier Sätzen, auch wenn das Grundstück gedreht ist: Räume, Maße, Namen',()=>{
  for(const richtung of [0,.4,-.7]){
    const r=tu(leer,HAUS,{richtung});assert.deepEqual(r.nicht,[]);assert.equal(r.getan,4);assert.deepEqual(r.m.raeume.map(x=>x.name).sort(),['Bad','Flur','Schlafen','Wohnen']);nah(raum(r.m,'Wohnen').flaeche,6.5*7.08);nah(raum(r.m,'Schlafen').flaeche,3.5*(12-.92-6.5-.145));nah(raum(r.m,'Bad').flaeche,2*(7.08-3.5-.145));
    nah(r.m.aussen[0].flaeche,96,.05,'12 × 8 sind Außenmaße');const A=W.achsen(r.m.waende);nah(A.b,12);nah(A.t,8);nah(A.w,richtung,1e-6);assert.equal(r.m.waende.filter(w=>w.typ==='aw-ziegel').length,4);assert.equal(r.m.waende.filter(w=>w.typ==='iw-115').length,3);
  }
});

test('Türen und Fenster: zwischen Räumen, nach draußen, nach Himmelsrichtung verteilt; Türen schlagen in den Raum auf',()=>{
  const r=tu(leer,[...HAUS,{tun:'tuer',raum:'Wohnen',zu:'Flur'},{tun:'tuer',raum:'Bad',zu:'Flur'},{tun:'tuer',raum:'Flur',zu:'außen'},{tun:'fenster',raum:'Wohnen',seite:'Süd',anzahl:2,breite:2.01,hoehe:2.26,bruestung:0},{tun:'fenster',raum:'Schlafen',seite:'Ost',anzahl:1},{tun:'fenster',raum:'Flur',seite:'Süd',anzahl:1},{tun:'tuer',raum:'Wohnen',zu:'Bad'},{tun:'decke'}]);
  assert.deepEqual(r.nicht,['«Flur» hat nach Süden keine Außenwand.','«Wohnen» und «Bad» haben keine gemeinsame Wand.']);const t=r.m.oeffnungen.filter(o=>o.art==='tuer'),f=r.m.oeffnungen.filter(o=>o.art==='fenster');assert.deepEqual([t.length,f.length,r.m.decken.length],[3,3,1]);assert.deepEqual(t.map(o=>o.w),[.885,.885,1.135]);
  // Zwei Fenster gleichmäßig in der Südwand des Wohnraums, nicht in der ganzen Wand
  const A=W.achsen(r.m.waende),ort=o=>{const w=r.m.waende.find(x=>x.i===o.an);return A.hin(G.plus(w.a,G.richt(w.a,w.b),o.m))},x=f.slice(0,2).map(o=>ort(o)[0]).sort((a,b)=>a-b);nah(x[0],.46+6.5/4,.06);nah(x[1],.46+6.5*3/4,.06);
  // Aufschlag in den Raum, von dem die Rede war
  const o=t[0],w=r.m.waende.find(q=>q.i===o.an),c=G.plus(G.plus(w.a,G.richt(w.a,w.b),o.m),G.links(G.richt(w.a,w.b)),o.au*(w.s/2+.3));assert.ok(G.innen(c,raum(r.m,'Wohnen').p));
});

test('Ändern: Wand schieben mit Nachbarn und Fenstern, Öffnung ändern, löschen, umbenennen, Aufbau wechseln',()=>{
  const v=tu(leer,[...HAUS,{tun:'fenster',raum:'Schlafen',seite:'Süd',anzahl:1},{tun:'tuer',raum:'Bad',zu:'Flur'}]).m,b=W.beschreibe(v,{geschoss:'EG',wahl:v.waende[4].i,aussen:['AW 1 · Ziegel'],dicke:{aussen:.395,innen:.145,decke:.38}});
  // Was die KI liest: Räume mit Größe und Nachbarn, das Gewählte, die Aufbauten
  const s=b.stand,w=s.raeume.find(q=>q.name==='Wohnen');assert.deepEqual(s.haus,{breite:12,tiefe:8});assert.equal(s.gewaehlt,'W5');assert.equal(s.blatt,'Grundriss');assert.deepEqual(s.neue_waende,{aussen:.395,innen:.145});assert.deepEqual(w.lichte,{breite:6.5,tiefe:7.08});assert.deepEqual(w.seiten['Süd'][0].dahinter,'außen');assert.deepEqual(w.seiten.Ost.map(k=>s.raeume.find(q=>q.id===k.dahinter).name).sort(),['Flur','Schlafen']);assert.equal(s.waende[0].art,'außen');assert.equal(s.waende[4].art,'innen');assert.deepEqual(s.aufbauten.aussen,['AW 1 · Ziegel']);assert.ok(JSON.stringify(s).length<4000);
  const r=W.fuehreAus(v,[{tun:'schiebe',wand:'W5',um:.5,nach:'Ost'},{tun:'schiebe',wand:'W5',um:.5,nach:'Nord'},{tun:'nenne',raum:s.raeume.find(q=>q.name==='Schlafen').id,name:'Atelier'},{tun:'aendere',oeffnung:'O1',mitte:null,breite:2.01,hoehe:null,bruestung:.5},{tun:'aufbau',ziel:'außen',name:'AW 1'},{tun:'aufbau',ziel:'W6',name:'gibt es nicht'},{tun:'loesche',ids:['O2']}],{...grund(),karte:b.karte});
  assert.deepEqual(r.nicht,['Diese Wand lässt sich nicht nach Norden schieben.','Den Aufbau «gibt es nicht» gibt es nicht.']);// Die Achsen bleiben, die Außenwand wird 4 cm dicker: lichte Breite 6,5 + 0,5 − 0,02, lichte Tiefe 7,08 − 0,04
  nah(raum(r.m,'Wohnen').flaeche,6.98*7.04);assert.ok(raum(r.m,'Atelier'));assert.equal(r.m.oeffnungen.length,1);assert.deepEqual([r.m.oeffnungen[0].w,r.m.oeffnungen[0].bh],[2.01,.5]);assert.ok(r.m.waende.slice(0,4).every(q=>q.typ==='typ-1'&&q.s===.5));
  // Der Unterschied: ein Schritt mit genau dem, was sich geändert hat; das Fenster in der verschobenen Nachbarwand bleibt an seiner Stelle
  const u=W.unterschied(v,r.m);assert.deepEqual(u.weg,[v.oeffnungen[1].i]);assert.equal(u.neu.waende.length,0);assert.ok(u.anders.waende.some(q=>q.i===v.waende[4].i));assert.equal(u.anders.namen.some(n=>n.t==='Atelier'),true);assert.equal(W.unterschied(v,W.modell(v)).anders.waende.length,0,'ohne Änderung kein Schritt');
});

test('Winkel, einzelne Wände, Geschoss; was nicht geht, steht als Satz da und hält den Rest nicht auf',()=>{
  const l=tu(leer,[{tun:'haus',breite:14,tiefe:10,winkel_breite:6,winkel_tiefe:5,name:null}]).m;assert.equal(l.waende.length,6);nah(l.aussen[0].flaeche,6*10+8*5,.05);
  const r=tu(l,[{tun:'haus',breite:5,tiefe:5},{tun:'wand',von:[6,0],bis:[6,5],art:'innen'},{tun:'teile',raum:'Küche',ab:'West',bei:2},{tun:'fenster',raum:null,wand:null,seite:'Süd',anzahl:3},{tun:'nenne',raum:'',name:'x'},{tun:'unbekannt'},{tun:'geschoss',n:1,mit:true},{tun:'decke'}]);
  assert.equal(r.m.raeume.length,2,'die Wand schließt an die Achsen an');assert.deepEqual(r.geschoss,{n:1,mit:true});assert.equal(r.m.decken.length,0,'nach dem Wechsel des Geschosses geschieht hier nichts mehr');assert.equal(r.nicht.length,3);assert.match(r.nicht[0],/steht schon ein Haus/);assert.match(r.nicht[1],/«Küche» gibt es nicht/);assert.match(r.nicht[2],/Welcher Raum/);assert.equal(r.m.oeffnungen.length,3);
  assert.match(tu(leer,[{tun:'decke'}]).nicht[0],/Außenwände/);assert.match(tu(leer,[{tun:'teile',raum:'',ab:'West',bei:3}]).nicht[0],/Welcher Raum/);assert.match(tu(l,[{tun:'teile',raum:'',ab:'West',bei:40}]).nicht[0],/kein Platz/);const w=tu(l,[{tun:'alles_loeschen'}]);assert.deepEqual([w.m.waende.length,w.m.raeume.length],[0,0]);
});

// Ein Lageplan wie im Büro: zwei Baufenster auf einem Grundstück, alles um `w` gedreht
const LAGE=(w=0,koerper=[],nord=0)=>{const d=l=>l.map(([x,y])=>[x*Math.cos(w)-y*Math.sin(w),x*Math.sin(w)+y*Math.cos(w)]),k=(a,b,c,e)=>d([[a,b],[c,b],[c,e],[a,e]]);return {nord,koerper,felder:[{name:'101',art:'Grundstück',p:k(0,0,60,34)},{name:'BF 1',art:'Baufenster',p:k(4,6,30,30)},{name:'BF 2',art:'Baufenster',p:k(36,6,54,30)}]}};
const baue=(lage,ops,mehr={})=>{const b=W.beschreibe(leer,{lage,blatt:'Lageplan',...mehr});return {...W.fuehreAus(leer,ops,{...grund(),lage,blatt:'Lageplan',karte:b.karte}),stand:b.stand}};
const K0={tun:'koerper',geschosse:null,dach:null,neigung:null,name:null,in:null,neben:null,seite:null,abstand:null,laengs:null};

test('Baukörper im Lageplan: ins Baufenster, an eine Seite, daneben; frei von den anderen, auch auf gedrehtem Grund',()=>{
  for(const w of [0,.35]){
    const l=LAGE(w),r=baue(l,[{...K0,laenge:18,breite:12,geschosse:3,dach:'sattel'},{...K0,laenge:16,breite:10,in:'BF 2',seite:'Süd'},{...K0,laenge:10,breite:6,neben:'Haus A',seite:'Nord',abstand:3}]),[a,b,c]=r.koerper.neu;assert.deepEqual(r.nicht,[]);assert.deepEqual([a.name,b.name,c.name],['A','B','C']);
    assert.ok(W.drin(a,l.felder[1].p),'im größten Baufenster');assert.ok(W.drin(b,l.felder[2].p)&&!W.trifft(a,b,5.9));assert.deepEqual([a.g,a.dach,b.g,b.dach],[3,'sattel',0,''],'ohne Angabe entscheidet, was zulässig ist');
    // An der Südseite heißt: Die Unterkante liegt auf der Baugrenze.
    const q=(h)=>W.ecken(h).map(([x,y])=>-x*Math.sin(w)+y*Math.cos(w)),y=q(b);nah(Math.min(...y),6,.03);nah(Math.min(...q(c))-Math.max(...q(a)),3,.01,'drei Meter dazwischen');
  }
  // Passt der Länge nach nicht, wohl aber gedreht; und wer die Richtung nennt, bekommt sie
  const r=baue(LAGE(),[{...K0,laenge:22,breite:10,in:'BF 2'},{...K0,laenge:16,breite:10,in:'BF 1',laengs:'Nord-Süd'}]);assert.deepEqual(r.nicht,[]);for(const h of r.koerper.neu){const y=W.ecken(h).map(p=>p[1]);nah(Math.max(...y)-Math.min(...y),h.l,.01)}
  const z=baue(LAGE(),[{...K0,laenge:40,breite:30,in:'BF 2'},{...K0,laenge:10,breite:8,in:'BF 9'},{tun:'haus',breite:10,tiefe:8},{...K0,laenge:10,breite:8,neben:'Q'}]);assert.equal(z.koerper.neu.length,1);assert.equal(z.nicht.length,4);assert.match(z.nicht[0],/passt er so nicht/);assert.match(z.nicht[1],/«BF 9» gibt es/);assert.match(z.nicht[2],/eigenes Blatt/);assert.match(z.nicht[3],/«Q» gibt es nicht/);assert.equal(z.m.waende.length,0);
});

test('Baukörper ändern, schieben, drehen, löschen: Teile eines Hauses bleiben zusammen; der Grundriss kommt zuletzt',()=>{
  const h=(i,name,x,y,mehr={})=>({i,name,x,y,l:18,b:12,w:0,g:3,dach:'flach',n:0,...mehr}),vor=[h('a','A',17,18),h('b','B',45,14,{gr:'g',l:12,b:8}),h('c','C',45,22,{gr:'g',l:6,b:8})],l=LAGE(0,vor),b=W.beschreibe(leer,{lage:l,blatt:'Lageplan',wahl:'b',vorher:[{auftrag:'x',antwort:'y'}]}).stand;
  assert.deepEqual(b.koerper.map(k=>[k.id,k.name,k.laenge,k.geschosse,k.laengs]),[['K1','A',18,3,'Ost-West'],['K2','B',12,3,'Ost-West'],['K3','C',6,3,'Ost-West']]);assert.equal(b.gewaehlt,'K2');assert.deepEqual(b.felder[1],{name:'BF 1',art:'Baufenster',laenge:26,breite:24,laengs:'Ost-West',flaeche:624,mitte:[17,18]});assert.equal(b.waende,undefined);assert.equal(b.vorher.length,1);
  const r=baue(l,[{tun:'koerper_aendere',koerper:'K1',laenge:20,breite:null,geschosse:2,dach:'walm',neigung:25,name:'Kopfbau'},{tun:'koerper_schiebe',koerper:'Haus B',um:2,nach:'West'},{tun:'koerper_drehe',koerper:'Kopfbau',grad:90},{tun:'koerper_aendere',koerper:'C',laenge:null,breite:null,geschosse:null,dach:'sattel',neigung:null,name:null},{tun:'grundriss',koerper:'K1'},{tun:'loesche',ids:['K1']}]);
  assert.deepEqual(r.nicht,[]);assert.equal(r.grundriss,'a');assert.deepEqual([r.koerper.neu.length,r.koerper.weg.length,r.koerper.anders.length],[0,0,3],'nach dem Grundriss geschieht hier nichts mehr');const je=Object.fromEntries(r.koerper.anders.map(q=>[q.i,q]));assert.deepEqual([je.a.l,je.a.g,je.a.dach,je.a.n,je.a.name],[20,2,'walm',25,'Kopfbau']);nah(je.a.w,Math.PI/2,1e-9);nah(je.b.x,43,1e-9);nah(je.c.x,43,1e-9);assert.equal(je.b.dach,'sattel','ein Haus, ein Dach');assert.deepEqual(vor[0].l,18,'das Alte bleibt unberührt');
  const w=baue(l,[{tun:'loesche',ids:['K3','K9']},{tun:'koerper_schiebe',koerper:'',um:2,nach:'Nord'}]);assert.deepEqual(w.koerper.weg,['b','c'],'ein Haus geht ganz');assert.deepEqual(w.nicht,[]);nah(w.koerper.anders[0].y,20,1e-9,'es gibt nur noch einen');assert.deepEqual(baue(l,[{tun:'alles_loeschen'}]).koerper.weg,['a','b','c']);
  // Himmelsrichtung, wenn Norden im Plan gedreht ist
  const n=W.nach('Nord',90);nah(n[0],1,1e-9);nah(baue(LAGE(0,[vor[0]],90),[{tun:'koerper_schiebe',koerper:'A',um:3,nach:'Nord'}]).koerper.anders[0].x,20,1e-9);
  // Auf einem leeren Blatt ohne Lageplan stehen sie da, wo man hinsieht, nebeneinander
  const f=W.fuehreAus(leer,[{...K0,laenge:18,breite:12},{...K0,laenge:18,breite:12}],{...grund(),lage:{felder:[],koerper:[]},blatt:'leer'});assert.equal(f.koerper.neu.length,2);nah(f.koerper.neu[0].x,100,1e-9);assert.ok(!W.trifft(f.koerper.neu[0],f.koerper.neu[1],2.9));
});

test('Der Vertrag: dieselben Anweisungen hier und bei der KI, streng geprüft, nichts Fremdes kommt durch',()=>{
  assert.deepEqual([...V.TUN].sort(),[...W.TUN].sort());for(const t of V.TUN)assert.ok(V.ANWEISUNG.includes(t),'in der Anleitung für das Modell: '+t);assert.doesNotMatch(JSON.stringify(V.SCHEMA),/minimum|maximum|minItems|maxItems/);
  const gut={tun:'teile',raum:'R1',ab:'West',bei:3,name:'Bad',rest:null},p=V.pruefeAntwort({anweisungen:[gut,{...gut,ab:'Oben'},{...gut,bei:'3'},{...gut,bei:1e9},{tun:'teile',raum:'R1'},{tun:'skript',text:'x'},null,{tun:'decke'}],antwort:'  Ein  Bad. '});assert.deepEqual(p.anweisungen,[gut,{tun:'decke'}]);assert.equal(p.verworfen,6);assert.deepEqual(V.pruefeAntwort({anweisungen:[{tun:'teile',raum:'R1',ab:'West',bei:3,fremd:1}],antwort:''}).anweisungen,[{tun:'teile',raum:'R1',ab:'West',bei:3,name:null,rest:null}],'was leer sein darf, darf fehlen; Fremdes fällt weg');
  for(const a of V.ANWEISUNGEN)for(const k of a.required)assert.ok(V.VERTRAG.split('\n').some(z=>z.includes('"tun":"'+a.properties.tun.enum[0]+'"')&&z.includes('"'+k+'":')),'im Vertrag als Text: '+k);assert.match(V.VERTRAG,/JSON/);assert.equal(p.antwort,'Ein Bad.');for(const x of [null,{},{anweisungen:'x',antwort:''},{anweisungen:[]}])assert.throws(()=>V.pruefeAntwort(x));
  assert.equal(V.pruefeWorte(' Haus 12 mal 8 '),'Haus 12 mal 8');assert.throws(()=>V.pruefeWorte('x'.repeat(2001)));assert.throws(()=>V.pruefeWorte(''));assert.throws(()=>V.pruefeStand([]));assert.throws(()=>V.pruefeStand({x:'y'.repeat(70000)}));assert.equal(V.pruefeStand({a:1}),'{"a":1}');
  // Das Beispiel in der Anleitung ist selbst ein gültiger Auftrag und ergibt, was es verspricht.
  const b=JSON.parse(/→\n(\{.*\})$/.exec(V.ANWEISUNG)[1]),q=V.pruefeAntwort(b);assert.equal(q.verworfen,0);const m=tu(leer,q.anweisungen);assert.deepEqual(m.nicht,[]);assert.deepEqual(m.m.raeume.map(r=>r.name).sort(),['Wohnen','Zimmer 1','Zimmer 2']);nah(raum(m.m,'Zimmer 1').flaeche,raum(m.m,'Zimmer 2').flaeche,.3);
  const ts=readFileSync(new URL('../supabase/functions/office-skizzen-ai/index.ts',import.meta.url),'utf8');assert.ok(ts.indexOf('from("office_members")')<ts.indexOf('from("office_skizzen")')&&ts.indexOf('from("office_skizzen")')<ts.indexOf('consume_request')&&ts.indexOf('consume_request')<ts.indexOf('api.openai.com'),'Mitglied, Skizze, Zählung, dann erst die KI');assert.doesNotMatch(ts,/\.(insert|update|upsert|delete)\(/,'schreibt nichts');assert.match(ts,/store:false/);
});

test('Was nicht geht, steht als Satz da, den man versteht: ohne leere Namen und ohne Kürzel',()=>{
  const haus=[{tun:'haus',breite:12,tiefe:8,winkel_breite:null,winkel_tiefe:null,name:null}],m=tu(leer,haus).m,F={tun:'fenster',raum:null,seite:null,wand:null,breite:null,hoehe:null,bruestung:null,anzahl:null},T={tun:'tuer',raum:null,zu:null,wand:null,breite:null,hoehe:null,schiebe:null};
  const saetze=l=>tu(m,l).nicht;
  for(const t of [...saetze([{tun:'teile',raum:'R1',ab:'West',bei:40,name:'Bad',rest:null}]),...saetze([{tun:'teile',raum:'R1',ab:'West',bei:4,name:null,rest:null},{...T,raum:'R1',zu:'R9'}]),...saetze([{tun:'aufbau',ziel:'aussenwand',name:''}]),...saetze([{...F,raum:'R7'}])]){assert.doesNotMatch(t,/«\s*»|\b[RWOK]\d+\b|undefined|null/,t);assert.match(t,/[.]$/)}
  // Höher als das Geschoss geht nicht: Das Fenster endet unter der Decke, und ein Satz sagt es.
  const h=W.fuehreAus({...m,hoehe:3,decke:.3},[{...F,raum:'R1',seite:'Süd',hoehe:3.2,bruestung:.9}],{...grund(),karte:W.beschreibe(m).karte});assert.equal(h.getan,1);assert.equal(h.m.oeffnungen.length,1);nah(h.m.oeffnungen[0].bh+h.m.oeffnungen[0].hh,2.7,.005);assert.match(h.nicht.join(' '),/Bis zur Decke sind es 2,70 m; das Fenster ist 1,80 m hoch\./);
});
