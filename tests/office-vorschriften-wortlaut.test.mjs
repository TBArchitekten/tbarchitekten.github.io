// Der Wortlaut in vorschriften-texte/ und die LBO von Baden-Württemberg (27.12.2026): Er kommt aus PDFs. Hier steht, was beim Lesen schiefgehen kann und niemandem auffällt, der nur die Zahl der
// Paragrafen prüft: getrennte Wörter, zwei Spalten in einer Zeile, Kopfzeilen im Satz, Brüche als Buchstabenreihe, eine Tabelle im Kopf der nächsten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DATEI,jetzt,ohneGrund} from '../scripts/vorschriften/lesungen.mjs';
import {createRequire} from 'node:module';
import {ausAblage} from '../supabase/functions/office-vorschriften/lesen.mjs';
const require=createRequire(import.meta.url),wo=p=>new URL('../'+p,import.meta.url),K=require('../vorschriften-kern.js');
const texte=fs.readdirSync(wo('vorschriften-texte')).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),JSON.parse(fs.readFileSync(wo('vorschriften-texte/'+f),'utf8'))]);
// Die LBO von Baden-Württemberg liegt bei der Funktion; auch sie kommt aus einem Blatt.
texte.push(['bw-lbo',{teile:JSON.parse(fs.readFileSync(wo('supabase/functions/office-vorschriften/bw-lbo.json'),'utf8'))}]);
const teileVon=d=>[...d.teile,...(d.kuenftig||[]).flatMap(k=>k.teile)];
// Jede Zeichenkette mit ihrer Art: Titel, Absatz, Fußnote, Zelle, Beschreibung einer Zeichnung
function* stuecke(n,art=''){
  if(typeof n==='string'){yield [art,n];return}
  if(!Array.isArray(n))return;
  const a=typeof n[0]==='string'&&'aplbtf'.includes(n[0])&&n[0].length===1?n[0]:art;
  for(const [i,x] of n.entries())if(!(i===0&&a===x))yield* stuecke(x,a);
}
function* tabellen(n){if(!Array.isArray(n))return;if(n[0]==='t'&&Array.isArray(n[1]))yield n;else for(const x of n)yield* tabellen(x)}
const alle=function*(){for(const [id,d] of texte)for(const t of teileVon(d)){yield [id,t.schluessel,'T',t.titel];for(const [a,x] of stuecke(t.inhalt))yield [id,t.schluessel,a,x]}};
const funde=(muster,arten='',ausser=()=>false)=>{const r=[];for(const [id,s,a,x] of alle()){if(arten&&!arten.includes(a))continue;const m=muster.exec(x);if(m&&!ausser(id,s,x,m))r.push(id+' '+s+': '+x.slice(Math.max(0,m.index-25),m.index+45).replace(/\n/g,'⏎'))}return r};
const BLEIBT='(?:und|oder|bzw|beziehungsweise|sowie|bis|als|noch|auch|aber|nicht|wie|statt|anstatt|u)(?![a-zäöüß])';

test('Kein Wort ist zerrissen: nicht am Ende einer schmalen Spalte, nicht am Ende eines Absatzes, nicht an einer Seitengrenze',()=>{
  assert.deepEqual(funde(new RegExp('[A-Za-zäöüß]-[ \\n](?!'+BLEIBT+')[a-zäöüß]'),'Tptf',(id,s,x)=>x.includes('Umwandlung von Miet- in Eigentumswohnungen')),[]);
  assert.deepEqual(funde(/[a-zäöüß]-$/,'pf'),[]);
  // «feuer-hemmend»: der Trennstrich einer alten Ausgabe, mitten im Wort stehen geblieben
  assert.deepEqual(funde(/\b(?:feuer-hemmend|Rettungs-wegen|Fuß-boden|Feuer-widerstands|Lüftungs-anlage|Planungs-grundsätze|An-wendbarkeit|Mindest-druckfestigkeit|Holz-werkstoffplatte)/),[]);
});

test('Kein Satz trägt, was am Rand der Seite steht: Kopfzeile, Seitenzahl, Ausgabetag',()=>{
  assert.deepEqual(funde(/\d{2,4} (?:Gesetz- und Verordnungsblatt|Amtsblatt|Ministerialblatt) für [A-ZÄÖÜ][^.;]{3,40} \d{4} Nr\. \d+|Tag der Ausgabe: |Seite \d+ von \d+|^(?:Seite )?[-–] ?\d{1,3} ?[-–]$/,'pf'),[]);
  // An einer Seitengrenze waren in Mecklenburg-Vorpommern dreizehn Zeilen verloren.
  const wotg=JSON.stringify(texte.find(([id])=>id==='mv-wotg')[1].teile);
  for(const satz of ['Besondere Wohnformen für Menschen mit Behinderungen sind Räumlichkeiten nach § 42a Absatz 2 Satz 1 Nummer 2','Beschäftigten und anderen Personen entgegen. Sie kann mit der Verbraucherzentrale, den Pflegestützpunkten','Es ist Benehmen mit den sonstigen Vertragsparteien herzustellen','gegen die ein Beschäftigungsverbot gemäß § 12 Absatz 1 ausgesprochen wurde'])assert.ok(wotg.includes(satz),satz);
});

test('Formeln stehen als Zeichen da: kein LaTeX, keine Formelschrift, kein Bruch als Buchstabenreihe',()=>{
  assert.deepEqual(funde(/\\(?:frac|left|right|text|mathrm|cdot)|rightarrow|\$|\(cid:\d|[\u{1d400}-\u{1d7ff}\ue000-\uf8ff]/u,'Tptf'),[]);
  assert.deepEqual(funde(/\^(?!\((?:[^()\s]|\([^()\s]*\)){1,60}\))/,'Tptf'),[]); // ein Dach nur vor einer Klammer: «f_ck^(2/3)», «10^(0,1·(L_r−L_V))»
  const steht=(id,s,x)=>JSON.stringify(texte.find(([i])=>i===id)[1].teile.find(t=>t.schluessel===s)?.inhalt||'').includes(x);
  for(const id of ['bund-mvvtb','bund-mvvtb26','be-vvtb','he-vvtb','by-baytb','sh-vvtb','bw-vwvtb','ni-vvtb'])assert.ok(steht(id,'anlage-b-2-2-1-2','V_Rk,red = V_Rk · d / (d'),id+' B 2.2.1/2');
  for(const id of ['be-vvtb','he-vvtb','by-baytb','sh-vvtb','bw-vwvtb'])for(const x of ['Ω_i = M_pl,Verb,i / M_sdi','k_e = k + a_g · γ_I · S / g'])assert.ok(steht(id,'anlage-a-1-2-9-1',x),id+' '+x);
  for(const id of ['be-vvtb','he-vvtb','sh-vvtb'])assert.ok(steht(id,'anhang-11-2-1','R_d = (R_Fläche · n_Fläche + R_Fuge · n_Fuge) / γ_M,S'),id+' R_d');
  assert.ok(steht('by-baytb','anhang-11-2-1','R_d = (R_Fläche × n_Fläche × R_Fuge × n_Fuge) / γ_M,S')); // so steht es im Bayerischen Ministerialblatt
  for(const [id,s] of [['bund-mindbaurl','7-4'],['bw-indbaurl','7-4'],['rp-indbaurl','7-4'],['he-vvtb','anhang-he-13-7']])assert.ok(steht(id,s,'zul A_bew > A_G · F_H1 · F_A1 + Σ (i = 2 … n) A_Ei · F_Hi · F_Ai'),id+' Summe');
  assert.ok(steht('bund-talaerm','a-1-2','L_G = 10 · lg (10^(0,1·L_V) + 10^(0,1·L_Z)) (G1)')&&steht('bund-talaerm','a-1-4','Σ (j = 1 … N) T_j · 10^(0,1·(L_Aeq,j−C_met+K_T,j+K_I,j+K_R,j))'),'TA Lärm');
});

test('Ein Text der Ablage ändert sich nur mit Grund: ein neuer Tag für neues Recht, eine höhere Lesung für eine Berichtigung',()=>{
  const alt=JSON.parse(fs.readFileSync(new URL('../'+DATEI,import.meta.url),'utf8')),neu=jetzt();
  assert.deepEqual(ohneGrund(alt,neu),[],'Neues Recht: giltAb oder stand; besser gelesen: lesung höher. Danach: node scripts/vorschriften/lesungen.mjs');
  assert.deepEqual(Object.keys(neu).filter(id=>JSON.stringify(alt[id])!==JSON.stringify(neu[id])),[],'node scripts/vorschriften/lesungen.mjs');
  const x={ab:'2026-01-01',stand:'vom 1. Januar 2026',lesung:1,summe:'a'};assert.deepEqual([{...x},{...x,summe:'b'},{...x,summe:'b',lesung:2},{...x,summe:'b',ab:'2026-02-01'},{...x,summe:'b',stand:'geändert'}].map(n=>ohneGrund({t:x},{t:n}).length),[0,1,0,0,0]);
});

test('Kein Wort klebt an einer Zahl: «Satz 1durch», «Satz 2 oder 3zulässig», «zutreffend1»',()=>{
  // Amtlich zusammen stehen nur ein Vielfaches («10facher Luftwechsel») und der Name eines Stoffs.
  assert.deepEqual(funde(/(?<![\w\/.-])\d{1,4}(?!facher|pentandiol)[a-zäöüß]{4,}|[a-zäöüß]{4,}\d{1,3}(?!\w)/,'pt'),[]);
});

test('Zeichen, die gleich aussehen, sind dieselben: kein großes i für ein l, kein kyrillischer Buchstabe, keine Fußnote am Wort',()=>{
  assert.deepEqual(funde(/[\u0400-\u04ff]|KIassen|UmmanteIungen|\bEl (?:30|60|90|120)\b|Dícke|[´ʺ˚º∆]/),[]);
  assert.deepEqual(funde(/\b(?:MBO|LBO|BauO|HBO)[a-k]\b|\bIa ≤|Anforderungb\b|elemente[ab]\b/),[]);
});

test('Tabellen: Der Kopf ist ihr eigener, und was oben auf der nächsten Seite noch einmal stand, steht nicht mitten darin',()=>{
  const r=[];
  for(const [id,d] of texte)for(const t of teileVon(d))for(const [,kopf,zeilen] of tabellen(t.inhalt)){
    const zelle=z=>z.map(c=>c[0]).join('¦'),oben=new Set(kopf.filter(z=>z.filter(c=>c[0]).length>1).map(zelle));
    if(kopf.some(z=>/^[A-D] ?\d+(?:\.\d+)+\s+\S/.test(z[0]?.[0]||'')))r.push(id+' '+t.schluessel+': Kopf '+kopf[0][0][0].slice(0,50));
    if(zeilen.some(z=>oben.has(zelle(z))))r.push(id+' '+t.schluessel+': Kopf im Körper');
    if(zeilen.some(z=>!z.some(c=>c[0])))r.push(id+' '+t.schluessel+': leere Zeile');
  }
  assert.deepEqual(r.filter(x=>x.endsWith('Kopf im Körper')||x.includes(': Kopf ')),[]);
  // Die Tabellen der Holzbaurichtlinie sind Text, nicht Bild: Der Abstand der Klammern steht bei seiner Platte.
  for(const id of ['bund-mholzbaurl','bw-holzbaurl','ni-holzbaurl']){
    const t=[...tabellen(texte.find(([i])=>i===id)[1].teile.find(x=>x.schluessel==='4-2').inhalt)][0],gf=t[2].find(z=>/Gipsfaserplatte/.test(z[0][0]));
    assert.equal(gf.length,6,id);assert.match(gf[1][0],/≥ Ø 1,5 mm x 35 mm x 11,25 mm\na ≤ 300 mm/);assert.equal(gf[5][0],'≥ 15 mm');
    const a=[...tabellen(texte.find(([i])=>i===id)[1].teile.find(x=>x.schluessel==='a-1-4').inhalt)][1];
    assert.deepEqual(a[2].slice(0,4).map(z=>z.slice(0,3).map(c=>c[0].replace('–','-'))),[['-','120ᵇ','60'],['-','180ᵇ','90'],['18','90','60'],['18','130','90']]);
  }
});

test('In den Listen der Länder endet ein Absatz, wo er im Muster endet, und jede Zeichnung des Musters ist da',()=>{
  const by=texte.find(([id])=>id==='by-baytb')[1].teile.find(t=>t.schluessel==='anlage-b-2-2-1-4').inhalt[0][2];
  assert.equal(by[0][1],'Standsicherheit');
  const bilder=function*(n){if(!Array.isArray(n))return;if(n[0]==='b')yield n;else for(const x of n)yield* bilder(x)},muster=texte.find(([id])=>id==='bund-mvvtb')[1].teile;
  for(const id of ['be-vvtb','he-vvtb','by-baytb','sh-vvtb','bw-vwvtb','ni-vvtb'])for(const m of muster){
    const soll=[...bilder(m.inhalt)].length,t=texte.find(([i])=>i===id)[1].teile.find(x=>x.schluessel===m.schluessel);
    if(soll&&t)assert.ok([...bilder(t.inhalt)].length>=soll,id+' '+m.schluessel);
  }
});

test('Gezeigt werden Formelzeichen hoch und tief; Dateinamen und Adressen bleiben',()=>{
  assert.equal(K.zeichen('Q_max,f,k ≤ q_k · h_c/d_c'),'Q<sub>max,f,k</sub> ≤ q<sub>k</sub> · h<sub>c</sub>/d<sub>c</sub>');
  assert.equal(K.zeichen('0,21 · f_ck^(2/3), A2_fl–s1, SK_b3'),'0,21 · f<sub>ck</sub><sup>2/3</sup>, A2<sub>fl</sub>–s1, SK<sub>b3</sub>');
  for(const x of ['01_Bauantrag_20210527_V1','https://fm.rlp.de/Baurecht_und_Bautechnik/VV_TB_RP_25.pdf','Anlagen ________ mit'])assert.equal(K.zeichen(x),x);
  assert.equal(K.html([['p','⟨2⟩Es gilt t_ch ≥ 60 min.']],{}),'<p><sup class="vs-satz">2</sup>Es gilt t<sub>ch</sub> ≥ 60 min.</p>');
});

test('Eine Fußnote steht in dem Teil, in dem ihr Zeichen steht; ein Satz trägt keine halb hochgestellte Zahl',()=>{
  // In den Listen beginnt die Zählung in jeder Anlage neu, und mehrere Anlagen stehen auf einer Seite. Ohne Zeichen bleiben Fußnoten, deren Zeichen auch im Druck fehlt.
  const ohne=[];let da=0;
  for(const [id,d] of texte)for(const t of teileVon(d)){
    const s=[...stuecke(t.inhalt)],rest=[t.titel,...(t.gliederung||[]),...s.filter(([a])=>a!=='f').map(([,x])=>x)].join(' ');
    for(const [a,x] of s){const m=a==='f'&&/^([⁰¹²³⁴-⁹]+⁾?|[ᵃ-ᶻᴬ]⁾?|\*+\)?|[a-z]\))\s/.exec(x);if(!m)continue;if(rest.includes(m[1].replace(/[⁾)]+$/,'')))da++;else ohne.push(id+' '+t.schluessel+' '+x.slice(0,30))}
  }
  assert.ok(da>=1890,String(da));assert.ok(ohne.length<=29,ohne.join(' ¦ '));
  assert.deepEqual(funde(/(?<![\w.,])\d[⁰¹²³⁴-⁹] [A-ZÄÖÜ][a-zäöü]+ /,'pf',(id,s,x,m)=>/\d[⁰¹²³⁴-⁹] (?:und|oder|bis)/.test(m[0])),[]);
});

test('Hoch- und tiefgestellte Zeichen sind da, wo sie im Druck stehen: Quadratmeter bleiben Quadratmeter',()=>{
  const satz=(id,s)=>[...stuecke(texte.find(([i])=>i===id)[1].teile.find(t=>t.schluessel===s).inhalt)].map(([,x])=>x).join(' ');
  assert.match(satz('be-vvtb','anhang-c-4'),/von mehr als 1600 m² sollen eine Feuerwehr-Umfahrt haben/);assert.match(satz('be-vvtb','anhang-c-5'),/Lagerabschnitten mit einer Fläche von mehr als 1600 m² erfolgt/);
  assert.deepEqual(funde(/\b(?:Fläche|Grundfläche|Nutzfläche|Brandabschnittsfläche|Lagerfläche)n? von (?:mehr als |höchstens |maximal |nicht mehr als |bis zu )?\d[\d .]* ?m(?![²2\wäöü^])/,'pt'),[]);
});

test('Was im Druck ohne Linien steht, ist trotzdem eine Tabelle',()=>{
  const je=(id,s)=>[...tabellen(texte.find(([i])=>i===id)[1].teile.find(t=>t.schluessel===s).inhalt)];
  assert.equal(je('ni-vvtb','anlage-a-1-2-1-4')[0][2].length,50);           // Schneelastzonen
  assert.equal(je('he-vvtb','anhang-he-10-12')[0][2].length,4);              // Toiletten in Versammlungsstätten
  assert.deepEqual(je('he-vvtb','anhang-he-13-7').map(t=>t[2].length),[2,2,9,5,11]); // Industriebau, Tabellen 3 bis 7
});

test('Der Erlass, der eine Liste einführt, und die Bezugsquellen gehören dazu; ein Inhaltsverzeichnis nicht',()=>{
  const teile=id=>texte.find(([i])=>i===id)[1].teile.map(t=>t.schluessel);
  for(const id of ['be-vvtb','he-vvtb'])assert.equal(teile(id)[0],'erlass',id);
  for(const id of ['be-vvtb','he-vvtb','by-baytb','sh-vvtb'])assert.ok(teile(id).includes('bezugsquellennachweis'),id);
  assert.deepEqual(funde(/^(?:INHALT|Inhalt|Inhaltsverzeichnis|Inhaltsübersicht):?(?:$|Klicken)/,'pT'),[]);
  // Hessens Richtlinien haben ihre Abschnitte: die für Hochhäuser, für den Industriebau und die anderen des Anhangs HE
  const he=new Set(teile('he-vvtb'));for(const x of ['anhang-he-12-3-1','anhang-he-13-1','anhang-he-13-anhang-1','anhang-he-9-10','anhang-he-8-3','anhang-he-5-4'])assert.ok(he.has(x),x);
});

test('Jede Zeile füllt ihre Tabelle, und der Kopf schließt mit seiner letzten Zeile',()=>{
  // Reicht eine Zelle von oben zu weit herunter, rückt die nächste Zeile im Browser zur Seite; reicht eine Kopfzelle in den Körper, steht «reduziert» unter «Merkmal».
  const r=[];
  for(const [id,d] of texte)for(const t of teileVon(d))for(const [,kopf,zeilen] of tabellen(t.inhalt)){
    const alle=[...kopf,...zeilen],breite=i=>alle.reduce((n,z,j)=>n+(j<=i?z.filter(c=>j+c[2]>i).reduce((m,c)=>m+c[1],0):0),0),b=alle.map((_,i)=>breite(i));
    if(new Set(b).size>1)r.push(id+' '+t.schluessel+': '+b.join(' '));
    if(zeilen.length&&kopf.some((z,i)=>z.some(c=>i+c[2]>kopf.length)))r.push(id+' '+t.schluessel+': Kopfzelle über den Kopf hinaus');
  }
  assert.deepEqual(r,[]);
});

test('Ein Bindestrich am Ende der Zeile bleibt, wo er zum Wort gehört: in einer Adresse, hinter einem Kürzel, zwischen zwei Eigenschaftswörtern',()=>{
  assert.deepEqual(funde(/isargebau\.de|\/wirbieten\/|-undbauarten|informationsportalbau|vontechnischen|\/mrichtlinie/),[]);
  assert.deepEqual(funde(/\bPCPbelast|\)belasteter|\w(?:lich|isch|iell)(?:rechtlich|naturwissenschaftlich|technisch(?!e[nr]? Regel))\w*|\bquasistatisch/),[]);
});

test('Eine Fußnotenziffer ist hochgestellt, auch wenn das Blatt sie so groß setzt wie den Text; Quadratmeter tragen ihre Zwei oben',()=>{
  assert.deepEqual(funde(/:(?:19|20)\d\d[1-9]\d?(?![\d-])|: ?(?:19|20)\d\d-(?:0[1-9]|1[0-2])[1-9]\d?(?!\d)|\bISO 17025\d/,'Tptf'),[]);
  assert.deepEqual(funde(/(?:\d |\/)[cdkm]?m[23](?![\w²³])/,'Tptf'),[]);
  assert.deepEqual(funde(/[a-zäöüß]{4}[.)]?\d{1,2}(?=[ .)]|$)/,'pf',(id,s,x,m)=>/(?:Anhang|Tabelle|Zeile|Blatt|Teil)$/.test(x.slice(0,m.index+4))),[]);
});

test('Überschriften sind ganz, und keine steht am Ende des Paragrafen davor',()=>{
  const r=[];
  for(const [id,d] of texte)for(const t of teileVon(d)){
    if(/[a-zäöüß]-$|,$|(?<!\p{L})(?:und|oder|aus|der|des|für|von|mit|über)$/u.test(t.titel))r.push(id+' '+t.nr+': '+t.titel.slice(-50));
    for(const g of t.gliederung||[])if(/[a-zäöüß]-$|,$|(?<!\p{L})(?:und|oder|aus|der|des|für|von|mit|über)$/u.test(g))r.push(id+' '+t.nr+' Gliederung: '+g.slice(-50));
    for(const a of t.inhalt)for(const x of a[2]||[])if(x[0]==='p'&&/^(?:Anlagen \| Teil|Vorbemerkungen|Schlussvorschriften|[a-z] [a-z]|[a-z]|\d{1,2}|\.)$|\. \d\. [A-ZÄÖÜ][^.;,:]{12,70}$/.test(x[1]))r.push(id+' '+t.nr+': '+x[1].slice(-60));
  }
  assert.deepEqual(r,[]);
  const teil=(id,s)=>texte.find(([i])=>i===id)[1].teile.find(t=>t.schluessel===s);
  assert.equal(teil('bund-meltbauvo','8').titel,'Zusätzliche Anforderungen an elektrische Betriebsräume für Energiespeichersysteme');
  assert.deepEqual([teil('bw-nrg','22').gliederung.at(-1),teil('bw-nrg','23').gliederung.at(-1)],['1. Abstände','2. Überragende Zweige und eingedrungene Wurzeln']);
  assert.deepEqual(teil('he-hvstaettr','47').gliederung,['Teil 7 Schlussvorschriften']);
  for(const [s,x] of [['anhang-he-8','Hessische Beherbergungsstättenrichtlinie (H-BeR)ᵃ'],['anhang-he-14','Bauaufsichtliche Richtlinie über die Lüftung fensterloser Küchen, Bäder und Toilettenräume in Wohnungen¹']])assert.equal(teil('he-vvtb',s).titel,x);
});

test('Ein Text aus der Ablage kommt so ins Office, wie er in der Datei steht: Beim Lesen verschiebt sich kein Zeichen',()=>{
  let n=0;for(const [id,d] of texte){if(id==='bw-lbo')continue;const r=ausAblage(d,'2026-12-27'),da=new Map((d.kuenftig||[]).filter(k=>k.ab<='2026-12-27').flatMap(k=>k.teile).map(t=>[t.schluessel,t]));for(const t of r.teile){const q=da.get(t.schluessel)||d.teile.find(x=>x.schluessel===t.schluessel);if(!q)continue;n++;assert.deepEqual([t.titel,t.inhalt],[q.titel||'',q.inhalt],id+' '+t.nr)}}assert.ok(n>8000,String(n));
});
