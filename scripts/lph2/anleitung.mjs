// TBA Office · Anleitung zum Planner LPH 1 und 2 und shared/codes-lph2.js (22.12.2026, Claude).
//   node scripts/lph2/anleitung.mjs   schreibt planner-lph2-hilfe.html und shared/codes-lph2.js
// Karten und Prüfpunkte kommen aus der Bibliothek (scripts/lph2/bibliothek.mjs), Termine aus dem Muster-Terminplan. Nie von Hand.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {wochenAbschnitt,wochenMenue,druckAuf} from '../wochen-anleitung.mjs';
import {bibliothek,vorgaenge,KARTEN,BAUSTEINE,PARAMETER,VERSION,STAND,TERMINPLAN} from './bibliothek.mjs';

const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..'),lies=p=>fs.readFileSync(path.join(REPO,p),'utf8');
export const ZIEL='planner-lph2-hilfe.html',CODES_ZIEL='shared/codes-lph2.js';
const esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const tag=i=>i?i.slice(8,10)+'.'+i.slice(5,7)+'.':'–';
// Grundleistungen der HOAI (Anlage 10.1), kurz gefasst.
const HOAI={'1a':'Aufgabenstellung klären, auf Grundlage der Vorgaben oder der Bedarfsplanung des Auftraggebers','1b':'Ortsbesichtigung','1c':'Beraten zum gesamten Leistungs- und Untersuchungsbedarf',
  '1d':'Entscheidungshilfen für die Auswahl anderer fachlich Beteiligter','1e':'Ergebnisse zusammenfassen, erläutern, dokumentieren',
  '2a':'Grundlagen analysieren, Leistungen mit den fachlich Beteiligten abstimmen','2b':'Zielvorstellungen abstimmen, auf Zielkonflikte hinweisen',
  '2c':'Vorplanung erarbeiten: Varianten nach gleichen Anforderungen untersuchen, darstellen, bewerten; Zeichnungen','2d':'Wesentliche Zusammenhänge, Vorgaben und Bedingungen klären und erläutern',
  '2e':'Arbeitsergebnisse bereitstellen, Leistungen der fachlich Beteiligten koordinieren und integrieren','2f':'Vorverhandlungen über die Genehmigungsfähigkeit',
  '2g':'Kostenschätzung nach DIN 276, Vergleich mit den finanziellen Rahmenbedingungen','2h':'Terminplan mit den wesentlichen Vorgängen des Planungs- und Bauablaufs','2i':'Ergebnisse zusammenfassen, erläutern, dokumentieren'};
const MS={M00:'Der Auftrag liegt vor. Ab hier zählt die Zusage an den Auftraggeber.',M01:'Ende der LPH 1: Aufgabe, Grundstück, Baurecht und Bedarf sind bestätigt.',
  M02:'Die Büroleitung gibt frei, was der Auftraggeber sieht.',M03:'Der Termin, an dem der Auftraggeber zwischen Varianten wählt. Mit ihm wird nach Vertrag der zweite Abschlag fällig.',
  M04:'Die Wahl liegt vor. Ohne sie steht der Vorentwurf still.',M05:'Ein Planstand für Kosten, Bilder, Beschreibung und Termine. Danach ändert nur noch die Projektleitung.',
  M06:'Der zugesagte Tag: Schlusspräsentation und Übergabe der Planunterlagen.',M07:'Ohne Freigabe in Textform beginnt keine Entwurfsplanung.'};

export function seite({vorlage,stil}){
  const bib=bibliothek({vorlage}),{V}=vorgaenge(vorlage),karten=bib.buckets.flatMap(b=>b.tasks),wozu=new Map(KARTEN.map(k=>[k.id,k.wozu]));
  const link=id=>'<a href="#'+esc(id)+'">'+esc(id)+'</a>',erzeuger=new Map(karten.flatMap(k=>k.produces.map(e=>[e,k])));
  const vg=id=>{const v=V.get(id);return (v.ms?'<strong>'+v.ms+'</strong> ':'')+esc(v.name.replace(/^M\d+A? · /,''))+' <span class="pl-meta">('+v.psp+', im Muster '+(v.typ==='milestone'?tag(v.end):tag(v.start)+'–'+tag(v.end))+')</span>'};
  const punkte=karten.reduce((n,k)=>n+k.checks.length,0),tab=(kopf,zeilen)=>'<div class="a-tab-wrap"><table class="a-tab"><thead><tr>'+kopf.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+zeilen.join('')+'</tbody></table></div>';
  const karte=k=>{
    const s=k.schedule,wann=[...(s.executes.length?['führt aus: '+s.executes.map(vg).join('; ')]:[]),...(s.anchor?['fällig mit '+vg(s.anchor.taskId)]:[]),...(s.waitsFor.length?['wartet auf: '+s.waitsFor.map(vg).join('; ')]:[])];
    const braucht=k.requires.map(e=>{const p=erzeuger.get(e);return p?esc(p.title)+' <span class="pl-meta">('+link(p.id)+')</span>':esc(e)});
    return '<article class="pl-karte" id="'+k.id+'"><p class="pl-kopf">'+k.id+' · '+esc(k.step)+(k.labels.includes('Abgabe')?' · <span class="pl-tag">Abgabe</span>':'')+(/^Bedingt/.test(k.scope)?' · <span class="pl-tag pl-tag-b">bedingt</span>':'')+
      '</p><h3>'+esc(k.title)+'</h3><p class="pl-zweck">'+esc(wozu.get(k.id))+'</p><dl class="pl-daten"><dt>Ergebnis</dt><dd>'+esc(k.result)+'</dd><dt>Wer</dt><dd>'+esc(k.owner)+(k.review!=='–'?' · Prüfung: '+esc(k.review):'')+(k.participants!=='–'?' · beteiligt: '+esc(k.participants):'')+
      '</dd><dt>Wann</dt><dd>'+wann.join('<br>')+'</dd>'+(braucht.length?'<dt>Braucht</dt><dd>'+braucht.join(' · ')+'</dd>':'')+'<dt>Fertig, wenn</dt><dd>'+esc(k.doneWhen)+'</dd><dt>Grundlage</dt><dd class="pl-meta">'+esc(k.basis)+'</dd></dl><ol class="pl-liste">'+
      k.checks.map((c,i)=>'<li id="'+k.checkCodes[i]+'"><span class="pl-nr">'+k.checkCodes[i].slice(-2)+'</span><div><p class="pl-pp">'+esc(c)+(k.checkBlocks[i]?' <a class="pl-chip" href="#baustein-'+k.checkBlocks[i].toLowerCase()+'">Baustein '+k.checkBlocks[i]+'</a>':'')+'</p></div></li>').join('')+'</ol></article>'};
  const bucket=b=>'<section class="kap" id="'+b.id+'"><p class="kicker">Abgabe '+b.id+' · an '+esc(b.recipient)+'</p><h2>'+esc(b.title)+'</h2><p>'+esc(b.summary)+'</p>'+
    tab(['Rolle','Vorgang im Muster-Terminplan'],b.scheduleReferences.map(r=>'<tr><td>'+esc(r.role)+'</td><td>'+vg(r.taskId)+'</td></tr>'))+b.tasks.map(karte).join('')+'</section>';
  const objekte=[...bib.results.map(r=>'<tr id="code-'+r.code+'"><td><strong>'+r.code+'</strong></td><td>'+esc(r.name)+'</td><td><ul class="pl-staende">'+Object.entries(r.states).map(([z,t])=>'<li><strong>'+z+'</strong> '+esc(t)+' <span class="pl-meta">durch</span> '+link(r.producedBy[z])+'</li>').join('')+'</ul></td></tr>'),
    ...bib.buckets.map(b=>'<tr><td><strong><a href="#'+b.id+'">'+b.id+'</a></strong></td><td>Abgabe '+b.id+' · '+esc(b.title)+'</td><td><ul class="pl-staende">'+b.tasks.filter(k=>/\.A\d\./.test(k.id)).map(k=>'<li><strong>'+k.id.split('.')[2]+'</strong> '+esc(k.step)+' <span class="pl-meta">durch</span> '+link(k.id)+'</li>').join('')+'</ul></td></tr>')];
  const ms=[...V.values()].filter(v=>v.ms);
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Planner LPH 1 und 2 · Anleitung | TBA Office</title>
<meta name="description" content="TBA Office Planner LPH 1 und 2: Grundlagenermittlung und Vorplanung als ein Paket, alle Karten und Prüfpunkte, der Muster-Terminplan und das zugesagte Datum der Schlusspräsentation.">
<link rel="stylesheet" href="./shared/minds-design-tokens.css?v=5">
<link rel="stylesheet" href="./anleitung.css?v=office10">
<style>${stil}</style>
</head>
<body>
<header class="a-top"><div class="a-top-in"><span class="a-brand">TBA Office · Anleitung</span><a class="a-back" href="./muster-planner-lph2.html">‹ Zum Muster-Planner</a></div></header>
<main class="a-wrap">
<div class="a-hero">
  <p class="kicker">Anleitung · Planner LPH 1 und 2</p>
  <h1>Vom Auftrag zur freigegebenen Vorplanung, zum zugesagten Tag.</h1>
  <p class="lead">Grundlagenermittlung und Vorplanung gehören im Büro zusammen: ein Auftrag, zwei Termine beim Auftraggeber, sechs bis acht Wochen. Der Terminplan sagt, <em>wann</em> etwas fertig sein muss. Der Planner sagt, <em>was das Büro dafür tut</em> und woran man erkennt, dass es fertig ist.</p>
  <nav class="a-menu" aria-label="Kapitel" style="--a-spalten:4">
    ${wochenMenue}
    <a href="#aufbau"><span class="kicker">Teil I · Aufbau</span><strong>Das Paket LPH 1 und 2</strong><small>Ablauf, zugesagtes Datum, Meilensteine, Grundleistungen, Codes.</small></a>
    <a href="#karten"><span class="kicker">Teil II · Karten</span><strong>Alle ${karten.length} Karten</strong><small>Abgabe für Abgabe, mit ${punkte} Prüfpunkten.</small></a>
    <a href="#nachschlagen"><span class="kicker">Teil III · Nachschlagen</span><strong>Codes und Quellen</strong><small>Alle Codes, Parameter, Fundstellen.</small></a>
  </nav>
  <div class="hinweis warm"><strong>Entwurf v${VERSION.replace('-draft','')}.</strong> Die Aufgabenbibliothek LPH 1 und 2 ist ein Entwurf zur gemeinsamen Prüfung. Termine des Musters sind Beispielwerte. Was im Projekt geschuldet ist, sagt der Vertrag. Prüfpunkte sind Arbeitshilfen des Büros, keine Rechtsberatung.</div>
</div>
${wochenAbschnitt(bib,'LPH 1 und 2')}
<section class="kap" id="aufbau">
  <p class="kicker">Teil I · Aufbau</p>
  <h2>Das Paket LPH 1 und 2</h2>
  <h3 id="ablauf">Vier Abgaben</h3>
  ${tab(['Abgabe','An','Ausgabe','Abschluss','Karten'],bib.buckets.map(b=>{const r=x=>{const f=b.scheduleReferences.find(y=>y.role===x);return f?(V.get(f.taskId).ms||V.get(f.taskId).psp)+' <span class="pl-meta">'+tag(V.get(f.taskId).end)+'</span>':'–'};
    return '<tr><td><a href="#'+b.id+'">'+b.id+'</a> · '+esc(b.title)+'</td><td>'+esc(b.recipient)+'</td><td>'+r('Ausgabe')+'</td><td>'+r('Abschluss')+'</td><td class="num">'+b.tasks.length+'</td></tr>'}))}
  <h3 id="zusage">Das zugesagte Datum</h3>
  <p>Oft steht der Tag der Schlusspräsentation fest, bevor der Terminplan entsteht. Beim Anlegen fragt das Office danach und passt die Dauern an: Das Muster rechnet mit acht Wochen, kürzer als sechs geht es nicht. Reicht die Zeit nicht, sagt das Office, wann die Schlusspräsentation frühestens möglich ist. Bleibt Zeit übrig, liegt sie als Puffer vor der Schlusspräsentation.</p>
  <p>Der Plan ist zuerst ein Arbeitsmittel des Büros. Der Auftraggeber bekommt daraus die zwei Termine, an denen er gebraucht wird, und die Fristen für seine Entscheidungen.</p>
  <h3 id="meilensteine">Meilensteine</h3>
  ${tab(['Meilenstein','Im Muster','Was er bedeutet'],ms.map(v=>'<tr><td><strong>'+v.ms+'</strong></td><td class="num">'+tag(v.end)+'</td><td>'+esc(v.name.replace(/^M\d+A? · /,''))+'<small>'+esc(MS[v.ms]||'')+'</small></td></tr>'))}
  <h3 id="hoai">Grundleistungen und ihre Karten</h3>
  <p>Die HOAI (Anlage 10) beschreibt, was zu den Leistungsphasen gehört, hier kurz gefasst. Jede Grundleistung hat mindestens eine Karte.</p>
  ${tab(['','Grundleistung','Karten'],Object.entries(HOAI).map(([g,t])=>'<tr id="hoai-'+g+'"><td><strong>LPH '+g[0]+' '+g[1]+')</strong></td><td>'+esc(t)+'</td><td>'+karten.filter(k=>k.hoai.includes(g)).map(k=>link(k.id)).join(' ')+'</td></tr>'))}
  <h3 id="bausteine">Bausteine</h3>
  <p>Manche Prüfpunkte wiederholen sich in jeder Abgabe. Sie heißen Bausteine.</p>
  ${tab(['Baustein','Inhalt'],Object.entries(BAUSTEINE).map(([k,t])=>'<tr id="baustein-'+k.toLowerCase()+'"><td><strong>'+k+'</strong></td><td>'+esc(t)+'</td></tr>'))}
</section>
<div id="karten"></div>
${bib.buckets.map(bucket).join('\n')}
<section class="kap" id="nachschlagen">
  <p class="kicker">Teil III · Nachschlagen</p>
  <h2>Codes, Parameter und Quellen</h2>
  <h3 id="alle-codes">Alle Codes</h3>
  <p>Ein Code nennt das Ergebnis und seinen Stand: <strong>L2.GRU.1</strong> sind die Grundrisse im Stand Vorentwurf. L1 steht für die Grundlagenermittlung, L2 für die Vorplanung. Prüfpunkte tragen zwei weitere Ziffern (L2.GRU.1-03).</p>
  ${'<div class="a-tab-wrap"><table class="a-tab pl-codes"><thead><tr><th>Code</th><th>Bedeutung</th><th>Stände</th></tr></thead><tbody>'+objekte.join('')+'</tbody></table></div>'}
  <h3 id="parameter">Parameter</h3>
  ${tab(['Parameter','Werte','Wirkung'],PARAMETER.map(p=>'<tr><td><strong>'+p[0]+'</strong><br>'+esc(p[1])+'</td><td>'+esc(p[2])+'</td><td>'+esc(p[3])+'</td></tr>'))}
  <h3 id="quellen">Quellen</h3>
  <ul>
    <li>Honorarordnung für Architekten und Ingenieure (HOAI), § 34 und Anlage 10; Baugesetzbuch §§ 30, 34, 35; Baunutzungsverordnung; Landesbauordnungen. Nur mit ihrem Namen genannt, ihr Wortlaut gilt.</li>
    <li>DIN 276 (Kosten im Bauwesen), DIN 277 (Grundflächen und Rauminhalte), DIN 18205 (Bedarfsplanung), Wohnflächenverordnung: nur mit ihrem Namen genannt.</li>
    <li>Leistungsumfang der LPH 1 und 2 in den Verträgen des Büros.</li>
    <li>Im Office: <a href="./terminplan-hilfe.html">Anleitung zum Terminplan</a> · <a href="./planner-lph3-hilfe.html">Anleitung zum Planner LPH 3</a></li>
  </ul>
  <p class="meta">Keine Rechtsberatung. Gesetzestexte gelten in ihrer aktuellen Fassung; im Zweifel den Wortlaut nachlesen.</p>
</section>
<footer class="a-fuss">TBA Office · Internes Arbeitsmittel · Aufgabenbibliothek LPH 1 und 2 v${VERSION.replace('-draft','')} (Entwurf) · Muster-Terminplan LPH 1 und 2 v${TERMINPLAN} · Stand ${STAND.split('-').reverse().join('.')}</footer>
</main>
${druckAuf}</body>
</html>
`;
}
// Bedeutung und Anker jedes Codes, wie shared/codes-lph5.js.
export function codes({vorlage}){
  const bib=bibliothek({vorlage}),karten=bib.buckets.flatMap(b=>b.tasks);
  const E=Object.fromEntries(bib.results.map(r=>[r.code,[r.name,r.states]])),K=Object.fromEntries(karten.map(k=>[k.id,[k.title,k.checks.length]])),A=Object.fromEntries(bib.buckets.map(b=>[b.id,b.title]));
  return `// TBA Office · Codes der Aufgabenbibliothek LPH 1 und 2 v${VERSION.replace('-draft','')}: Bedeutung und Anker in der Anleitung.
// Gebaut von scripts/lph2/anleitung.mjs – nicht von Hand ändern (der Test prüft, dass die Datei aktuell ist).
(function(g){'use strict';
const ERGEBNISSE=${JSON.stringify(E)};
const KARTEN=${JSON.stringify(K)};
const ABGABEN=${JSON.stringify(A)};
const SCHRITTE=${JSON.stringify(bib.steps)};
// L1.<Objekt>[.<Zustand>][-NN] und L2.…: Objekt drei Buchstaben oder A1 … A4; Zustand 1–3 oder PRF, AUS, ABS; NN der Prüfpunkt.
const TEIL=/^(L[12])\\.([A-Z]{3}|A[1-4])(?:\\.([1-3]|PRF|AUS|ABS))?(?:-(\\d{2}))?$/;
const MUSTER=/\\bL[12]\\.(?:[A-Z]{3}|A[1-4])(?:\\.(?:[1-3]|PRF|AUS|ABS))?(?:-\\d{2})?(?![A-Za-z0-9]|[.-][A-Za-z0-9])/g;
function bedeutung(code){
  const m=TEIL.exec(String(code||''));if(!m)return '';
  const [,l,o,z,p]=m,k=z&&KARTEN[l+'.'+o+'.'+z];
  let t=k?'Karte «'+k[0]+'»':/^A\\d$/.test(o)?(ABGABEN[o]?'Abgabe '+o+' · '+ABGABEN[o]+(z?' · '+(SCHRITTE[z]||z):''):'')
    :ERGEBNISSE[o]?ERGEBNISSE[o][0]+(z&&ERGEBNISSE[o][1][z]?' · '+ERGEBNISSE[o][1][z]:''):'';
  if(!t)return '';
  if(p)t=k&&Number(p)<=k[1]?'Prüfpunkt '+p+' der '+t:'';
  return t;
}
function anker(code){
  const m=TEIL.exec(String(code||''));if(!m)return 'alle-codes';
  const k=m[1]+'.'+m[2]+'.'+m[3];
  if(m[3]&&KARTEN[k])return m[4]&&Number(m[4])<=KARTEN[k][1]?code:k;
  return /^A\\d$/.test(m[2])?m[2]:'code-'+m[2];
}
const attr=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function finde(text){return [...new Set(String(text||'').match(MUSTER)||[])].filter(bedeutung)}
// Nur für maskierten Text ohne Tags: jeder bekannte Code wird ein Link (neuer Tab) mit seiner Bedeutung als Titel.
function verlinke(html,basis='./'){
  return String(html??'').replace(MUSTER,c=>{const b=bedeutung(c);return b?'<a class="lph5-code" href="'+basis+'planner-lph2-hilfe.html#'+anker(c)+
    '" target="_blank" rel="noopener" title="'+attr(c+': '+b)+'">'+c+'</a>':c});
}
const api=Object.freeze({version:"${VERSION.replace('-draft','')}",ERGEBNISSE,KARTEN,ABGABEN,bedeutung,anker,finde,verlinke});
g.TBA_LPH2_CODES=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
`;
}
export function daten(){
  const vorlage=JSON.parse(lies('supabase/seed/terminplan-templates.json')).find(x=>x.phase==='LPH2'&&x.version===TERMINPLAN);
  // Gestaltung der Karten: die der Anleitung LPH 5, damit beide gleich aussehen.
  const stil=/<style>([\s\S]*?)<\/style>/.exec(lies('planner-lph5-hilfe.html'))[1];
  return {vorlage,stil};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const d=daten();fs.writeFileSync(path.join(REPO,ZIEL),seite(d));fs.writeFileSync(path.join(REPO,CODES_ZIEL),codes(d));
  console.log('geschrieben:',ZIEL,CODES_ZIEL);
}
