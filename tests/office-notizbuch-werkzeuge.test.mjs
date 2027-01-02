// Das eigene Notizbuch für die Assistenten (02.01.2027, Claude): was der eigene Assistent (office-werkzeug-lesen) und der Konnektor darin finden, lesen und
// hineinlegen, und dass nie etwas von anderen mitkommt. Mit echter Datenbank und echten Rechten läuft es in tests/local/office-notizbuch-konnektor.local.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {neuerServer,sitzung} from './browser/fixtures/notizbuch-server.mjs';
import {nachschlagen,textLesen,notizbuchLesen,weg} from '../supabase/functions/_office/notizbuch-werkzeug.mjs';
import {createOfficeNotizbuchTools,pruefeText} from '../supabase/functions/office-mcp/office-notizbuch.mjs';
import {ToolError} from '../supabase/functions/office-mcp/office-tools.mjs';
import {notizbuchAnfrage} from '../supabase/functions/_shared/office-tools.mjs';
const lies=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const A='a1000000-0000-4000-8000-0000000000a1',B='b2000000-0000-4000-8000-0000000000b2',SEITE='https://tbarchitekten.github.io/notizbuch.html';
const T1='11000000-0000-4000-8000-000000000001',T2='11000000-0000-4000-8000-000000000002',T3='11000000-0000-4000-8000-000000000003',T4='11000000-0000-4000-8000-000000000004';
const TEXTE=[
  {id:T1,titel:'Die Schwelle',autor:'Ada Beispiel',jahr:'1911',art:'original',kurz:'Über das Hineingehen.',quelle:'Hefte, 1911',warum:'Kurz und gut.',inhalt:'## Hinein\n\nEine Schwelle ist kein Hindernis.\n\n> Wer eintritt, lässt etwas zurück.\n\nDie Tür spricht, die Wand schweigt.',woerter:20,created_at:'2027-01-02T08:03:00Z'},
  {id:T2,titel:'Vom Dach',autor:'Ben Muster',jahr:'1908',kurz:'Regen und Schnee.',inhalt:'Ein Dach denkt an Regen.\n\nAuch hier eine Schwelle, aber aus Blech.',woerter:12,created_at:'2027-01-02T08:02:00Z'},
  {id:T3,titel:'Nur für mich',autor:'',inhalt:'Ein geschützter Aufsatz über die Schwelle.',eigen:B,created_by:B,woerter:6,created_at:'2027-01-02T08:01:00Z'},
  {id:T4,titel:'Vom Dach',autor:'Cora Probe',jahr:'1920',inhalt:'Ein anderes Dach.',woerter:3,created_at:'2027-01-02T08:00:00Z'}];
const ES={text_id:T1,sprache:'es',titel:'El umbral',kurz:'Sobre el entrar.',inhalt:'## Hacia dentro\n\nUn umbral no es un obstáculo.\n\n> Quien entra deja algo atrás.\n\nLa puerta habla, la pared calla.'};
const neu=(fassungen=[])=>{const s=neuerServer({uhr:'2027-01-02T09:00:00Z',texte:TEXTE,fassungen,mitglieder:[{user_id:A,display_name:'Ada',is_active:true},{user_id:B,display_name:'Ben',is_active:true}]});return {s,a:sitzung(s,A),b:sitzung(s,B)}};
const marke=(id,text_id,stellen,zitat,mehr={})=>({id:'22000000-0000-4000-8000-00000000000'+id,text_id,stellen,zitat,kommentar:'',geteilt:false,...mehr});
async function gefuellt(fassungen=[]){
  const w=neu(fassungen),{a,b}=w;for(const r of [await a.from('office_notizbuch_marken').insert(marke(1,T1,[{a:3,v:0,b:15}],'Die Tür spricht',{kommentar:'Für den Eingang am Hang.'})),await a.from('office_notizbuch_marken').insert(marke(2,T2,[{a:0,v:4,b:8}],'Dach')),
    await b.from('office_notizbuch_marken').insert(marke(3,T1,[{a:1,v:5,b:13}],'Schwelle',{geteilt:true,kommentar:'Gezeigt von Ben.'})),
    await a.from('office_notizbuch_eintraege').insert({id:'33000000-0000-4000-8000-000000000001',art:'text',inhalt:'Ein Haus fängt an der Schwelle an.',am:'2027-01-02T07:30:00Z'}),await b.from('office_notizbuch_eintraege').insert({id:'33000000-0000-4000-8000-000000000002',art:'text',inhalt:'Bens Schwelle.',am:'2027-01-02T07:40:00Z'}),
    await a.from('office_notizbuch_gespraeche').insert({id:'44000000-0000-4000-8000-000000000001',text_id:T1,titel:'Was heißt das für eine Haustür?'}),
    await a.from('office_notizbuch_nachrichten').insert({gespraech_id:'44000000-0000-4000-8000-000000000001',kennung:'55000000-0000-4000-8000-000000000001',wer:'sofia',inhalt:'Die Schwelle hält den Gast einen Moment auf [[2]].'}),
    await a.from('office_notizbuch_stand').upsert({text_id:T1,absatz:2,anteil:.4})])assert.equal(r.error,null,JSON.stringify(r.error));
  return w;
}

test('Ohne Frage: das Neueste der Person und die Texte, mit Lesestand und Link; nichts von anderen, auch nicht, was sie zeigen',async()=>{
  const {a,b}=await gefuellt(),r=await nachschlagen(a,A);
  assert.deepEqual([r.status,r.markiert_gesamt,r.gedanken_gesamt],['ok',2,1]);assert.ok(!/Ben\.|Bens|Gezeigt/.test(JSON.stringify(r)),'nichts von Ben');
  const m=r.markiert.find(x=>x.zitat==='Die Tür spricht');assert.deepEqual([m.dazu_geschrieben,m.text,m.absatz,m.link],['Für den Eingang am Hang.','Ada Beispiel, Die Schwelle',4,SEITE+'?text='+T1+'&marke=22000000-0000-4000-8000-000000000001']);
  assert.deepEqual(r.texte.map(t=>[t.titel,t.stand]),[['Die Schwelle','angefangen, 40 %'],['Vom Dach',undefined],['Vom Dach',undefined]],'Bens eigener Text gehört nicht dazu');
  assert.ok((await nachschlagen(b,B)).texte.some(t=>t.id===T3&&t.nur_fuer_die_person));assert.equal(r.link,SEITE+'?ansicht=buch');
});

test('Mit Worten: Markierungen, Gedanken, Gespräche und der Wortlaut der Texte, jede Stelle mit ihrem Absatz',async()=>{
  const {a}=await gefuellt(),r=await nachschlagen(a,A,{suche:' SCHWELLE '});
  assert.deepEqual([r.suche,r.gedanken[0].gedanke,r.gespraeche.length,r.gespraeche[0].gesagt_von,r.gespraeche[0].text],['schwelle','Ein Haus fängt an der Schwelle an.',1,'Sofia','Ada Beispiel, Die Schwelle']);
  assert.match(r.gespraeche[0].link,/\?text=11000000-0000-4000-8000-000000000001&gespraech=44000000/);
  assert.deepEqual(r.im_wortlaut.map(x=>[x.text,x.absatz,x.link.split('absatz=')[1]]),[['Ada Beispiel, Die Schwelle',2,'1'],['Ben Muster, Vom Dach',2,'1']],'gezählt wird ab eins, der Link zählt wie die Seite');
  assert.deepEqual(r.texte.map(t=>t.titel),['Die Schwelle']);
  // Titel und Autor zählen mit: «Dach» trifft die Markierung und beide Texte.
  const d=await nachschlagen(a,A,{suche:'dach'});assert.deepEqual([d.markiert.map(m=>m.zitat),d.texte.length],[['Dach'],2]);
});

test('Nichts enthält alle Worte: Dann steht da, was eines davon enthält, und es wird gesagt. Gar nichts: auch das',async()=>{
  const {a}=await gefuellt(),r=await nachschlagen(a,A,{suche:'Schwelle Zeppelin'});assert.match(r.hinweis,/jeweils eines davon/);assert.ok(r.gedanken.length&&r.im_wortlaut.length);
  const n=await nachschlagen(a,A,{suche:'Zeppelin, (Luftschiff) 100%'});assert.deepEqual([n.markiert.length,n.gedanken.length,n.im_wortlaut.length,n.texte.length],[0,0,0,0]);assert.match(n.hinweis,/steht nichts im Notizbuch/);
});

test('Ein Text mit seinen Nummern: nach Titel, nach Autor und Titel, nach Kennung; in Teilen; mit den eigenen Markierungen',async()=>{
  const {a}=await gefuellt(),r=await textLesen(a,A,{text:'die schwelle'});
  assert.equal(r.absaetze,'[1] ## Hinein\n[2] Eine Schwelle ist kein Hindernis.\n[3] > Wer eintritt, lässt etwas zurück.\n[4] Die Tür spricht, die Wand schweigt.');
  assert.deepEqual([r.absaetze_gesamt,r.weiter_ab_absatz,r.quelle,r.zum_text,r.markiert_von_der_person.map(m=>[m.absatz,m.zitat])],[4,undefined,'Hefte, 1911','Kurz und gut.',[[4,'Die Tür spricht']]]);
  const doppelt=await textLesen(a,A,{text:'Vom Dach'});assert.deepEqual([doppelt.status,doppelt.kandidaten.map(k=>k.text)],['mehrere_texte',['Ben Muster, Vom Dach (1908)','Cora Probe, Vom Dach (1920)']]);
  assert.equal((await textLesen(a,A,{text:'Cora Dach'})).id,T4);assert.equal((await textLesen(a,A,{text:T2})).titel,'Vom Dach');
  const nein=await textLesen(a,A,{text:'Nur für mich'});assert.equal(nein.status,'text_nicht_gefunden','der eigene Text einer Kollegin bleibt unsichtbar');assert.ok(!nein.texte.includes('Nur für mich'));
  const lang=neu();lang.s.DB.office_notizbuch_texte[0].inhalt=Array.from({length:30},(_,i)=>'Satz '+(i+1)+' '+'x'.repeat(200)).join('\n\n');const t=await textLesen(lang.a,A,{text:T1,zeichen:1000});
  assert.deepEqual([t.absaetze.split('\n').length,t.weiter_ab_absatz],[4,5]);assert.match((await textLesen(lang.a,A,{text:T1,ab_absatz:5,zeichen:1000})).absaetze,/^\[5\] Satz 5 /);assert.equal((await textLesen(lang.a,A,{text:T1,ab_absatz:999})).weiter_ab_absatz,undefined);
});

test('In mehreren Sprachen: gesucht wird in allen, gelesen in der, die die Person gewählt hat, und Absatz 4 ist überall derselbe',async()=>{
  const {a,s}=await gefuellt([ES]),r=await nachschlagen(a,A,{suche:'umbral'});
  assert.deepEqual(r.im_wortlaut.map(x=>[x.text,x.absatz,x.stelle,x.link]),[['Ada Beispiel, Die Schwelle',2,'Un umbral no es un obstáculo.',SEITE+'?text='+T1+'&absatz=1']]);assert.deepEqual(r.texte.map(t=>[t.titel,t.sprachen]),[['Die Schwelle',['de','es']]]);
  // Ohne Wahl deutsch; gewählt ist gewählt, auch für die Assistenten; und wer eine andere will, sagt es.
  assert.deepEqual([(await textLesen(a,A,{text:'El umbral'})).titel,(await textLesen(a,A,{text:'El umbral',sprache:'es'})).titel],['Die Schwelle','El umbral']);
  await a.from('office_einstellungen').insert({user_id:A,schluessel:'notizbuch',wert:{sprache:'es'}});const t=await textLesen(a,A,{text:'Die Schwelle'});
  assert.deepEqual([t.titel,t.sprache,t.kurz,t.absaetze.split('\n')[3],t.markiert_von_der_person.map(m=>[m.absatz,m.zitat])],['El umbral','es','Sobre el entrar.','[4] La puerta habla, la pared calla.',[[4,'Die Tür spricht']]],'die deutsche Markierung steht beim selben Absatz');
  assert.equal((await textLesen(a,A,{text:T1,sprache:'de'})).absaetze.split('\n')[3],'[4] Die Tür spricht, die Wand schweigt.');assert.equal((await textLesen(a,A,{text:T1,sprache:'it'})).sprache,'de','gibt es die Sprache nicht, gilt die eigene');
  // Was die KI gerade erst schreibt, ist noch kein Text; und was sie geschrieben hat, trägt ihren Namen.
  Object.assign(s.DB.office_notizbuch_texte[1],{entsteht:{seit:'2027-01-02T10:00:00Z'}});Object.assign(s.DB.office_notizbuch_texte[3],{ki:true});const alle=await nachschlagen(a,A);assert.deepEqual(alle.texte.map(t=>[t.titel,t.von_der_ki_geschrieben]),[['El umbral',undefined],['Vom Dach',true]]);
  assert.match((await textLesen(a,A,{text:'gibt es nicht'})).texte.join(' | '),/Vom Dach \(Lektüre der KI über Cora Probe\)/);
});

test('Der eigene Assistent fragt über dieselbe Funktion wie bei den Werkzeugen; die Anfrage des Motors passt dazu',async()=>{
  const {a}=await gefuellt();assert.equal((await notizbuchLesen(a,A,notizbuchAnfrage({text:'Die Schwelle',ab_absatz:3}))).absaetze.split('\n')[0],'[3] > Wer eintritt, lässt etwas zurück.');
  assert.equal((await notizbuchLesen(a,A,notizbuchAnfrage({suche:'Tür'}))).markiert.length,1);assert.equal((await notizbuchLesen(a,A,notizbuchAnfrage({}))).markiert_gesamt,2);
  const f=lies('supabase/functions/office-werkzeug-lesen/index.ts');assert.match(f,/if \(body\?\.werkzeug === "notizbuch"\) return antwort\(200, \{version: VERSION, werkzeug: "notizbuch", \.\.\.begrenzen\(await notizbuchLesen\(sb, auth\.user\.id, body\)\)\}\);/);
  // Der Link führt dorthin, wo die Seite hinsieht.
  const seite=lies('notizbuch.js');for(const k of ['text','marke','absatz','gespraech'])assert.ok(seite.includes("p.get('"+k+"')"),k);assert.equal(weg({}),SEITE);
});

test('Ein Gedanke kommt in den Worten der Person ins Buch, einmal',async()=>{
  const {s,a}=neu(),t=createOfficeNotizbuchTools({sb:a,userId:A});
  assert.equal((await t.addThought({gedanke:'  La puerta habla.\r\nEl muro calla. '})).stand,'notiert');assert.equal((await t.addThought({gedanke:'La puerta habla.\nEl muro calla.'})).stand,'steht schon da');
  assert.deepEqual(s.DB.office_notizbuch_eintraege.map(e=>[e.person,e.art,e.inhalt]),[[A,'text','La puerta habla.\nEl muro calla.']]);await assert.rejects(()=>t.addThought({gedanke:' '}),ToolError);
});

test('Ein Text: nur für die Person, wenn nichts anderes gesagt ist; für das Büro mit Quelle; derselbe nicht zweimal',async()=>{
  const {s,a}=neu(),t=createOfficeNotizbuchTools({sb:a,userId:A}),eigen=await t.addText({titel:'Ein Aufsatz',autor:'Dora Muster',text:'Erster Absatz.\n\nZweiter Absatz.'});
  assert.deepEqual([eigen.stand,eigen.fuer,eigen.absaetze],['neu','nur für die Person',2]);assert.equal(s.DB.office_notizbuch_texte.at(-1).eigen,A);
  const buero=await t.addText({titel:'Das Fenster',autor:'Emil Probe',jahr:'1905',text:'Hinaussehen.',fuer:'buero',quelle:'Zeitschrift, 1905'});assert.equal(buero.fuer,'für das Büro');assert.equal(s.DB.office_notizbuch_texte.at(-1).eigen??null,null);
  const noch=await t.addText({titel:'«Das Fenster»',autor:'Emil Probe',text:'Anders.',fuer:'buero',quelle:'x'});assert.deepEqual([noch.stand,noch.id],['schon da',buero.id]);assert.equal(s.DB.office_notizbuch_texte.length,6);
  const meldung=x=>{try{pruefeText(x)}catch(e){assert.ok(e instanceof ToolError);return e.message}return ''};
  for(const m of ['Noch nichts geschrieben','titel fehlt','text fehlt','art ist original, einfuehrung oder eigen','fuer ist mich oder buero','quelle_url muss mit https:// beginnen'])assert.ok(meldung({art:'roman',fuer:'alle',quelle_url:'www.x'}).includes(m),m);
  assert.match(meldung({titel:'a',text:'b',fuer:'buero'}),/quelle fehlt/);assert.equal(meldung({titel:'a',text:'b',fuer:'buero',art:'eigen'}),'');assert.match(meldung({titel:'a'.repeat(301),text:'b'}),/titel hat 301 Zeichen/);
});

test('Ein Text mit Fassungen: Jeder Absatz braucht seine Entsprechung; fehlt einem Text später eine Sprache, kommt nur sie dazu',async()=>{
  const {s,a}=neu(),t=createOfficeNotizbuchTools({sb:a,userId:A}),text='## Das Fenster\n\nEs rahmt, was draußen ist.\n\nUnd es lässt den Raum atmen.',es={sprache:'es',titel:'La ventana',text:'## La ventana\n\nEncuadra lo que hay fuera.\n\nY deja respirar al cuarto.'},en={sprache:'en',titel:'The Window',text:'## The window\n\nIt frames what is outside.\n\nAnd it lets the room breathe.'};
  const r=await t.addText({titel:'Das Fenster',autor:'Emil Probe',text,art:'einfuehrung',von_ki:true,fuer:'buero',quelle:'Zeitschrift, 1905',fassungen:[es]}),z=s.DB.office_notizbuch_texte.at(-1);assert.deepEqual([r.stand,r.sprachen,z.ki,z.sprache],['neu',['de','es'],true,'de']);
  assert.deepEqual(s.DB.office_notizbuch_fassungen.map(f=>[f.text_id,f.sprache,f.titel,f.created_by]),[[r.id,'es','La ventana',A]]);
  const noch=await t.addText({titel:'Das Fenster',text,quelle:'x',fuer:'buero',fassungen:[es,en]});assert.deepEqual([noch.stand,noch.sprachen_neu,s.DB.office_notizbuch_fassungen.length],['schon da',['en'],2]);
  const meldung=x=>{try{pruefeText({titel:'a',text,...x})}catch(e){return e.message}return ''};assert.match(meldung({fassungen:[{...es,text:'Nur einer.'}]}),/fassungen\[0\] es: 1 Absätze statt 3/);assert.match(meldung({fassungen:[{...es,sprache:'de'}]}),/Diese Sprache gibt es schon/);assert.match(meldung({sprache:'Spanisch'}),/sprache sind zwei Buchstaben/);
  await assert.rejects(()=>t.addText({titel:'Die Schwelle',autor:'Ada Beispiel',text,fassungen:[es]}),/Der Text im Notizbuch hat 4 Absätze, dieser hier 3/);assert.equal(pruefeText({titel:'a',text:'La ventana no es un agujero en la pared, es un lugar.'}).sprache,'es');
});

test('Im Konnektor: vier Werkzeuge, zwei davon lesen nur, und die Anleitung für Claude nennt das Notizbuch privat',()=>{
  const q=lies('supabase/functions/office-mcp/index.ts');
  for(const [n,a] of [['search_notebook','READ'],['read_notebook_text','READ'],['add_notebook_thought','WRITE'],['add_notebook_text','WRITE']])assert.match(q,new RegExp('registerTool\\("'+n+'"[\\s\\S]{0,3800}?annotations:'+a+'\\}'),n);
  assert.match(q,/«Mein Notizbuch» \(what the person reads, marks and thinks\) are private to the signed-in person/);assert.match(q,/marked does not mean agreed/);assert.match(q,/dead for more than 70 years; a translation has an author too/);
});
