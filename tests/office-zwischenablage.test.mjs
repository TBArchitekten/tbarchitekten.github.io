// Gari (01.12.2026): «yo normalmente utilizo para los screenshot la herramienta de "snipping tool" […] en el textbox solo
// uso ctrl + v y se pega». Ein Bild aus der Zwischenablage wird im Chat mit dem Assistenten, in den Nachrichten und in den
// Threads ein Anhang wie über die Büroklammer; kopierter Text geht vor. Außerdem: das Thread-Feld wächst mit dem Text, und
// jedes Eingabefeld hat ein Fokuszeichen statt zwei.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const window={};
runInNewContext(read('app/zwischenablage.js'),{window,File});
const {istBild}=window.TBA_ZWISCHENABLAGE;
const bilder=(...a)=>[...window.TBA_ZWISCHENABLAGE.bilder(...a)]; // Liste aus dem vm in diese Welt holen
const png=(name='image.png',type='image/png')=>new File([new Uint8Array([137,80,78,71])],name,{type});
const ablage=({text='',items=[],files=[]})=>({clipboardData:{getData:t=>t==='text/plain'?text:'',items:items.map(f=>({kind:'file',type:f.type,getAsFile:()=>f})),files}});
const jetzt=new Date(2026,11,1,15,40,12);

test('ein Ausschnitt aus dem Snipping Tool wird ein Bildschirmfoto mit Datum und Uhrzeit',()=>{
  const bild=png();
  const [f]=bilder(ablage({items:[bild],files:[bild]}),{jetzt});
  assert.equal(f.name,'Bildschirmfoto 2026-12-01 15.40.12.png');
  assert.equal(f.type,'image/png');
  assert.equal(bilder(ablage({items:[bild],files:[bild]}),{jetzt}).length,1,'derselbe Ausschnitt nicht doppelt (items und files)');
  const zwei=bilder(ablage({items:[png(),png('image.jpeg','image/jpeg')]}),{jetzt});
  assert.deepEqual(zwei.map(x=>x.name),['Bildschirmfoto 2026-12-01 15.40.12 (1).png','Bildschirmfoto 2026-12-01 15.40.12 (2).jpg']);
  assert.equal(bilder(ablage({files:[png('Grundriss EG.png')]}),{jetzt})[0].name,'Grundriss EG.png','ein eigener Name bleibt');
});

test('kopierter Text geht vor; ohne Bild und ohne Zwischenablage nichts',()=>{
  assert.deepEqual(bilder(ablage({text:'A1\tB1',items:[png()]}),{jetzt}),[],'aus Excel: Text und ein Bild davon → Text');
  assert.deepEqual(bilder(ablage({items:[new File(['x'],'notiz.txt',{type:'text/plain'})]}),{jetzt}),[]);
  assert.deepEqual(bilder({}),[]);
  assert.equal(istBild(png()),true);assert.equal(istBild(new File(['x'],'a.pdf',{type:'application/pdf'})),false);
});

test('Chat mit dem Assistenten: Strg+V legt das Bild bereit wie die Büroklammer',()=>{
  const app=read('app/app.js');
  assert.match(app,/i\.addEventListener\('paste',e=>\{\n   const bilder=window\.TBA_ZWISCHENABLAGE\?\.bilder\?\.\(e\)\|\|\[\];\n   if\(!bilder\.length\)return;\n   e\.preventDefault\(\);/);
  assert.match(app,/pendingChatFiles=\[\.\.\.pendingChatFiles,\.\.\.bilder\]\.slice\(0,3\);renderPendingChatFiles\(\);/);
  assert.match(app,/chatUploads:\{supported:chatUploadSupported,upload:uploadChatFiles,remember:persistOfficeAttachments,bucket:chatUploadBucket\},/);
  const html=read('app/index.html');
  assert.ok(html.indexOf('<script src="./zwischenablage.js?v=1"></script>')>0);
  assert.ok(html.indexOf('./zwischenablage.js')<html.indexOf('./app.js?v=office103'),'vor app.js');
});

test('Threads: Feld wächst mit, Büroklammer und Strg+V, Anhänge reisen mit der Frage und bleiben an ihr',()=>{
  const work=read('app/work.js');
  assert.match(work,/\$\('#workThreadInput'\)\?\.addEventListener\('input',e=>threadFeldHoehe\(e\.target\)\);/);
  assert.match(work,/\$\('#workThreadInput'\)\?\.addEventListener\('paste',e=>\{/);
  assert.match(work,/<button type="button" class="work-thread-anhang" id="workThreadAttach" aria-label="Bild oder Datei anhängen"/);
  assert.match(work,/attachments=await window\.ISABELLA_APP\.chatUploads\.upload\(files\)/);
  assert.match(work,/durableRequestId:requestId,attachments,/);
  assert.equal(work.match(/await window\.ISABELLA_APP\.chatUploads\.remember\?\.\(requestId,attachments\);/g).length,2,'nach der Antwort und nach einem Abbruch');
  assert.match(work,/const max=Math\.max\(120,Math\.min\(Math\.round\(\(window\.innerHeight\|\|800\)\*\.4\),320\)\);/);
  assert.match(work,/data-thread-upload="\$\{esc\(pfad\)\}"/);
  const css=read('app/design-system.css');
  assert.match(css,/\.app \.work-thread-composer textarea\{max-height:min\(40vh,320px\)\}/);
  assert.match(css,/\.app \.work-thread-composer textarea:focus-visible\{outline:none;border-color:var\(--m-blue\);box-shadow:0 0 0 3px var\(--m-blue-ring\)\}/);
  assert.match(css,/\.app \.work-thread-anhaenge\[hidden\]\{display:none\}/);
});

test('Nachrichten: Anhänge warten bis «Senden», in jedem Chat; ein Fokuszeichen',()=>{
  const nn=read('app/office-nachrichten.js');
  assert.match(nn,/h\.addEventListener\('paste',e=>\{/);
  // Seit dem 01.12.2026 auch in Direktnachrichten (office-chat-dateien): kein Hinweis mehr, die Dateien warten wie im Projekt.
  assert.match(nn,/if\(!dateien\.length\|\|!chatVon\(aktiv\)\)return;/);
  assert.doesNotMatch(nn,/In Direktnachrichten lassen sich noch keine/);
  assert.match(nn,/void absenden\(form\.dataset\.nnEingabe\);/);
  assert.match(nn,/e\.preventDefault\(\);void absenden\(form\.dataset\.nnEingabe\)\}/);
  assert.doesNotMatch(nn,/await senden\(wo,\{dateien:hoch\}\)\}\n\s+catch\(err\)\{meldung\(err\?\.message\|\|'Das Hochladen hat nicht geklappt\.'\)\}\n\s+\}/,'die Büroklammer schickt nicht mehr sofort');
  assert.match(read('app/office-nachrichten.css'),/\.nn \.nn-eingabe textarea:focus,\.nn \.nn-eingabe textarea:focus-visible\{outline:none\}/);
  // Nur Farben aus den Tokens in den neuen Regeln.
  for(const css of [read('app/office-nachrichten.css').split('/* Ein Fokuszeichen (01.12.2026)')[1].split('.nn-eingabe textarea{flex:1;')[0],
    read('app/design-system.css').split('/* Threads in Work (01.12.2026, Gari)')[1].split('/* UX A.4.7')[0]])
    assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(/i);
});
