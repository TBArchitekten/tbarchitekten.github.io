// Chromium: das Buch im Notizbuch (02.01.2027). Bilder, Seiten aus Papier, Gedanken, Links und Skizzen nach Tagen, die Themen, die sich von selbst füllen, die Seite
// eines Dings und Sofia, die das Buch kennt und darin ordnet. Auf zwei Geräten derselben Person und bei einer Kollegin. Der Stand liegt in Node
// (fixtures/notizbuch-server.mjs), die KI ist nachgebaut, Bilder und Personen sind erfunden, kein Netz. FOTOS=<Ordner> für Bilder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {neuerServer,KLIENT} from './fixtures/notizbuch-server.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),SAFARI=process.env.SAFARI,FOTOS=process.env.FOTOS,types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'};
const web=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);return res.end()}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const ORT='http://127.0.0.1:'+web.address().port+'/',browser=await chromium.launch({headless:true});test.after(async()=>{await browser.close();web.close()});
const ICH='11111111-1111-4111-8111-111111111111',BRUNO='22222222-2222-4222-8222-222222222222',P='office_notizbuch_',id=n=>'cccccccc-cccc-4ccc-8ccc-'+String(n).padStart(12,'0'),TELEFON={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
const TEXT={id:id(1),titel:'Die Schwelle',autor:'Clara Vorbild',jahr:'1911',inhalt:'Eine Tür ist nie nur ein Loch in der Wand.\n\nEine dünne Wand trennt, eine tiefe Wand verbindet.\n\n'+Array.from({length:30},(_,i)=>'Absatz '+(i+3)+': Über Wände, Licht und Maß lässt sich lange schreiben, und dieser Satz tut es noch einmal.').join('\n\n')};
const warte=ms=>new Promise(ok=>setTimeout(ok,ms)),foto=(p,n,o)=>FOTOS?p.screenshot({path:path.join(FOTOS,'buch-'+n+'.png'),...o}):null;
// Ein Bild aus zwei Farben, als PNG
function png(w,h,[r,g,b],name){
  const zeile=y=>{const z=Buffer.alloc(1+w*3);for(let x=0;x<w;x++){const k=x>w*.3&&x<w*.7&&y>h*.25&&y<h*.8?.55:1;z[1+x*3]=r*k;z[2+x*3]=g*k;z[3+x*3]=b*k}return z},crc=t=>{let c=~0;for(const x of t){c^=x;for(let k=0;k<8;k++)c=c&1?c>>>1^0xedb88320:c>>>1}return ~c>>>0},stueck=(t,d)=>{const k=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(k));return Buffer.concat([l,k,c])},kopf=Buffer.alloc(13);
  kopf.writeUInt32BE(w);kopf.writeUInt32BE(h,4);kopf[8]=8;kopf[9]=2;return {name,mimeType:'image/png',buffer:Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),stueck('IHDR',kopf),stueck('IDAT',zlib.deflateSync(Buffer.concat(Array.from({length:h},(_,y)=>zeile(y))))),stueck('IEND',Buffer.alloc(0))])};
}
const FENSTER=png(2400,1600,[200,190,175],'fenster.png'),TREPPE=png(300,450,[90,84,80],'treppe.png'),ZIEGEL=png(400,400,[170,112,88],'ziegel.png'),HEFT=png(300,420,[246,240,224],'heft.png');
const SAH={'fenster.png':['foto','Fenster in tiefer Wand','Ein Fenster sitzt ganz außen in einer dicken Wand.','','fenster ventana window laibung jamba reveal'],'treppe.png':['foto','Treppe zwischen Mauern','Eine gerade Treppe aus hellem Stein.','','treppe escalera stair stein piedra stone'],'ziegel.png':['foto','Ziegel im Verband','Rote Ziegel mit engen Fugen.','','ziegel ladrillo brick fuge'],'heft.png':['seite','Notizen zur Tür','Eine linierte Seite mit blauer Tinte.','Banco en la jamba: 45 cm','laibung jamba bank banco']};
/* Die KI: sieht, ordnet und antwortet, wie es der Test vorgibt. Was sie tut, steht wie beim Server in der Datenbank der Person. themen(namen→id) → [[Name, Satz, [ids]]] */
function ki(server,{themen=()=>[],antwort=()=>({t:'Gut.'}),sieht=true}={}){
  const fragen=[],DB=server.DB,nach=n=>DB[P+'eintraege'].find(e=>e.daten?.name===n)?.id,art=d=>DB[P+'marken'].some(m=>m.id===d)?'marke_id':DB.office_skizzen.some(z=>z.id===d)?'skizze_id':'eintrag_id';
  return {fragen,nach,von:a=>fragen.filter(f=>f.action===a),auf:async(page,g)=>{
    await page.route(/cdn\.jsdelivr\.net/,r=>r.request().url().includes('@supabase')?r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:KLIENT}):r.abort());await page.route(/supabase\.co/,r=>r.abort());
    await page.route(/functions\/v1\/office-notizbuch-ai/,async r=>{
      const kopf={'access-control-allow-origin':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{...kopf,'access-control-allow-headers':'*'}});if(g.ab)return r.abort();const f=JSON.parse(r.request().postData());fragen.push(f);
      const j=(x,status=200)=>r.fulfill({status,headers:kopf,contentType:'application/json',body:JSON.stringify(x)}),sql=(t,wert,opt)=>server.bediene({t,op:'upsert',wert,opt,f:[],ordnung:[],von:null},g.ich);
      if(f.action==='bild'){if(!sieht)return j({error:'ai_timeout_or_network'},504);const e=DB[P+'eintraege'].find(x=>x.id===f.ding),[was,titel,beschreibung,lesetext,worte]=SAH[e?.daten.name]||['skizze','Grundriss mit Hof','Drei Räume um einen Hof.','','hof patio courtyard'],z={ding:f.ding,[f.art==='skizze'?'skizze_id':'eintrag_id']:f.ding,was,titel,beschreibung,lesetext,worte};sql(P+'gesehen',z);return j({gesehen:z})}
      if(f.action==='ordnen'){let neu=0,dazu=0;for(const [name,satz,l] of themen(nach,f)){let t=DB[P+'themen'].find(x=>x.person===g.ich&&x.name===name);if(!t){sql(P+'themen',{name,satz,von:'ki'});t=DB[P+'themen'].at(-1);neu++}for(const d of l.filter(Boolean)){sql(P+'zuordnung',{thema_id:t.id,ding:d,[art(d)]:d,von:'ki'},{ignoreDuplicates:true});dazu++}}sql(P+'ordnung',{bis:new Date().toISOString()});return j({neu,dazu})}
      if(f.action==='frage'){const a=antwort(f,nach);sql(P+'gespraeche',{id:f.gespraech_id,text_id:f.text_id,ding:f.ding,thema_id:f.thema_id,titel:f.frage},{ignoreDuplicates:true});for(const [wer,inhalt,dazu] of [['ich',f.frage,null],['sofia',a.t,a.getan?{getan:a.getan}:null]])sql(P+'nachrichten',{gespraech_id:f.gespraech_id,kennung:f.kennung,wer,inhalt,dazu},{ignoreDuplicates:true});
        return r.fulfill({status:200,headers:{...kopf,'content-type':'text/event-stream'},body:[...a.t.match(/[\s\S]{1,20}/g).map(t=>({t})),...(a.getan||[]).map(getan=>({getan})),{ende:{quellen:[],ganz:true}}].map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')})}
      return j({error:'x'},400);
    });
  }};
}
const neu=(mehr={})=>neuerServer({texte:[TEXT],mitglieder:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true},{user_id:BRUNO,display_name:'Bruno Muster',role:'admin',is_active:true}],...mehr}),sql=(s,t,wert,ich=ICH)=>{const r=s.bediene({t,op:'insert',wert,f:[],ordnung:[],von:null},ich);assert.equal(r.error,null,JSON.stringify(r.error))};
const auf=(s,k,{ich=ICH,wie={},adresse='notizbuch.html?ansicht=buch',vorher}={})=>s.geraet(browser,{ich,root:ORT,adresse,wie,vorher:async(p,g)=>{await k.auf(p,g);await vorher?.(p,g)}});
const lege=(p,...l)=>p.locator('[data-gedanke] input[type=file]').setInputFiles(l),notiere=async(p,t)=>{await p.locator('[data-gedanke] textarea').fill(t);await p.getByRole('button',{name:'Notieren'}).click()},bilder=p=>p.locator('.nb-tag [data-bild] img.da'),ruhig=g=>assert.deepEqual(g.fehler,[]),breit=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);

test('Ein Foto vom Telefon liegt verkleinert im eigenen Bereich, steht gleich darauf am Rechner, und Sofia hat es sich angesehen; eine Kollegin sieht nichts davon',async()=>{
  const s=neu(),k=ki(s),tel=await auf(s,k,{wie:TELEFON}),pc=await auf(s,k),b=await auf(s,k,{ich:BRUNO}),p=tel.page;
  await p.getByText('Noch leer. Legen Sie etwas hinein').waitFor();await lege(p,FENSTER,TREPPE,ZIEGEL);await bilder(p).nth(2).waitFor();assert.equal(await p.locator('.nb-wartend').count(),0);
  const e=s.DB[P+'eintraege'];assert.deepEqual(e.map(x=>[x.person,x.art,x.daten.name]).sort(),[[ICH,'bild','fenster.png'],[ICH,'bild','treppe.png'],[ICH,'bild','ziegel.png']]);
  // 2400 × 1600 wird 2000 × 1333; die kleine Fassung für die Übersicht kommt dazu. Beide nur im eigenen Bereich.
  const f=e.find(x=>x.daten.name==='fenster.png').daten;assert.deepEqual([f.b,f.h,f.pfad,f.klein.endsWith('-klein.jpg'),/^#[0-9a-f]{6}$/.test(f.farbe)],[2000,1333,ICH+'/personal/notizbuch/'+k.nach('fenster.png')+'.jpg',true,true]);assert.equal(s.lager.size,6);assert.ok([...s.lager].every(([n,v])=>n.startsWith(ICH+'/personal/')&&v.startsWith('data:image/jpeg')));
  await bilder(pc.page).nth(2).waitFor();await assert.doesNotReject(async()=>{for(let i=0;i<40&&k.von('bild').length<3;i++)await warte(100);assert.deepEqual(k.von('bild').map(x=>x.art),['bild','bild','bild'],'einmal je Bild')});
  await p.locator('.nb-bild').first().click();await p.getByText('Was Sofia sieht').waitFor();assert.equal(await breit(p),0);await foto(p,'telefon-bild');
  assert.equal(await b.page.locator('.nb-bild').count(),0);assert.match(await b.page.locator('[data-seiten]').innerText(),/Noch leer/);for(const g of [tel,pc,b]){ruhig(g);await g.zu()}
});

test('Ein Bild kommt aus dem Teilen-Blatt, während das Buch am Rechner offen ist: Erst wartet die Seite, ob das andere Gerät es ansehen lässt, dann bittet sie selbst darum, einmal',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k,{vorher:p=>p.clock.install()}),p=g.page;await p.getByText('Noch leer.').waitFor();await p.clock.runFor(3000);
  sql(s,P+'eintraege',{id:id(90),art:'bild',inhalt:'',daten:{pfad:ICH+'/personal/notizbuch/'+id(90)+'.jpg',klein:ICH+'/personal/notizbuch/'+id(90)+'-klein.jpg',b:400,h:300,farbe:'#c8bea8',name:'ziegel.png'}});await p.locator('.nb-tag [data-bild]').waitFor();
  await p.clock.runFor(12000);await warte(300);assert.equal(k.von('bild').length,0,'noch nicht');await p.clock.runFor(62000);for(let i=0;i<50&&!k.von('bild').length;i++)await warte(100);await p.clock.runFor(70000);await warte(300);assert.equal(k.von('bild').length,1);ruhig(g);await g.zu();
});

test('Dreißig Bilder kamen ohne diese Seite ins Buch: Sofia sieht sich alle an, jedes einmal, und ordnet danach; ist die KI nicht da, bleibt es bei einem Versuch',async()=>{
  const fuelle=s=>{for(let i=0;i<30;i++)sql(s,P+'eintraege',{id:id(100+i),art:'bild',inhalt:'',am:new Date(Date.now()-864e5-i*6e4).toISOString(),daten:{pfad:ICH+'/personal/notizbuch/'+id(100+i)+'.jpg',klein:ICH+'/personal/notizbuch/'+id(100+i)+'-klein.jpg',b:400,h:300,farbe:'#c8bea8',name:'ziegel.png'}});for(const e of s.DB[P+'eintraege'])e.updated_at=e.am};
  const s=neu(),k=ki(s);fuelle(s);sql(s,P+'ordnung',{person:ICH,bis:new Date().toISOString()});const g=await auf(s,k);await g.page.locator('.nb-tag').first().waitFor();for(let i=0;i<150&&k.von('ordnen').length<1;i++)await warte(100);
  assert.equal(k.von('bild').length,30);assert.equal(new Set(k.von('bild').map(x=>x.ding)).size,30);assert.equal(k.von('ordnen').length,1,'neu, weil angesehen');assert.ok(k.fragen.findIndex(f=>f.action==='ordnen')>k.fragen.findLastIndex(f=>f.action==='bild'),'erst ansehen, dann ordnen');ruhig(g);await g.zu();
  const s2=neu(),aus=ki(s2,{sieht:false});fuelle(s2);const h=await auf(s2,aus);await h.page.locator('.nb-tag').first().waitFor();await warte(4500);assert.equal(aus.von('bild').length,12);await h.zu();
});

test('Das Notizbuch geht bei dem Reiter auf, den man zuletzt hatte; ein Link führt trotzdem dorthin, wohin er zeigt',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k,{adresse:'notizbuch.html'}),p=g.page,an=()=>p.locator('.nb-reiter [aria-selected=true]').innerText();await p.locator('.nb-text').first().waitFor();assert.equal(await an(),'Lesen');await p.getByRole('tab',{name:'Buch'}).click();await p.getByText('Noch leer.').waitFor();
  await p.goto(ORT+'notizbuch.html');await p.getByText('Noch leer.').waitFor();assert.equal(await an(),'Buch');await p.goto(ORT+'notizbuch.html?text='+id(1));await p.locator('.nb-inhalt').waitFor();await p.goto(ORT+'notizbuch.html');await p.getByRole('tab',{name:'Lesen'}).click();await p.locator('.nb-text').first().waitFor();await p.goBack();await p.getByText('Noch leer.').waitFor();await p.goto(ORT+'notizbuch.html');await p.locator('.nb-text').first().waitFor();assert.equal(await an(),'Lesen');ruhig(g);await g.zu();
});

test('Ein Tag ist eine Seite: Bilder in gleich hohen Zeilen, Gedanken, ein Link, Markiertes unter seinem Text; zurück geht es dorthin, wo man war',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k),p=g.page;sql(s,P+'marken',{id:id(21),text_id:id(1),stellen:[{a:1,v:24,b:50}],zitat:'eine tiefe Wand verbindet.',kommentar:'Für den Eingang.',geteilt:false,created_at:'2026-12-20T10:00:00Z'});
  await lege(p,FENSTER,TREPPE,ZIEGEL);await bilder(p).nth(2).waitFor();await notiere(p,'Der Eingang als dicke Wand.');await notiere(p,'Bänke in Fenstern https://bilder.example/baenke');
  const h=await p.locator('.nb-reihe .nb-bild').evaluateAll(l=>l.map(x=>x.getBoundingClientRect())).then(l=>l.map(x=>[Math.round(x.top),Math.round(x.height)]));assert.equal(new Set(h.map(String)).size,1,'drei nebeneinander, gleich hoch: '+JSON.stringify(h));
  const l=s.DB[P+'eintraege'].find(x=>x.art==='link');assert.deepEqual([l.inhalt,l.daten.url],['Bänke in Fenstern','https://bilder.example/baenke']);assert.equal(await p.locator('.nb-weblink').getAttribute('href'),'https://bilder.example/baenke');assert.match(await p.locator('.nb-weblink').innerText(),/bilder\.example/);
  // Die Seite von vor zwei Wochen, mit dem Zitat unter dem Titel seines Textes
  await p.reload();const q=p.getByRole('link',{name:/eine tiefe Wand verbindet/});await q.waitFor();assert.match(await p.locator('.nb-aus').innerText(),/Clara Vorbild, Die Schwelle\s+eine tiefe Wand verbindet\.\s+Für den Eingang\./);
  for(let i=0;i<14;i++)sql(s,P+'eintraege',{id:id(40+i),art:'text',inhalt:'Gedanke '+i,am:'2026-12-'+String(5+i).padStart(2,'0')+'T10:00:00Z'});await p.reload();const ziel=p.getByText('Gedanke 2',{exact:true});await ziel.scrollIntoViewIfNeeded();const y=await p.evaluate(()=>scrollY);assert.ok(y>200);await ziel.click();await p.getByRole('button',{name:'‹ Zurück'}).click();await ziel.waitFor();assert.ok(Math.abs(await p.evaluate(()=>scrollY)-y)<4,'dieselbe Höhe wie vorher');
  await q.scrollIntoViewIfNeeded();await q.click();await p.locator('.nb-inhalt .nb-marke').first().waitFor();assert.match(p.url(),/text=.*marke=/);ruhig(g);await g.zu();
});

test('Was zusammengehört, legt Sofia zu Themen; was die Person daran ändert, gilt: umbenennen, herausnehmen, zusammenlegen, auflösen',async()=>{
  const s=neu(),k=ki(s,{themen:n=>[['Bewohnbare Wände','Wo eine Wand so dick ist, dass man in ihr sitzt.',[n('fenster.png'),n('heft.png'),id(21)]],['Stein auf Stein','Wände, denen man ansieht, wie sie gemauert sind.',[n('ziegel.png'),n('treppe.png')]]]}),g=await auf(s,k),p=g.page,Z=()=>s.DB[P+'zuordnung'],T=()=>s.DB[P+'themen'];
  sql(s,P+'marken',{id:id(21),text_id:id(1),stellen:[{a:1,v:24,b:50}],zitat:'eine tiefe Wand verbindet.',kommentar:'',geteilt:false});await lege(p,FENSTER,HEFT,TREPPE,ZIEGEL);await bilder(p).nth(3).waitFor();await p.getByRole('tab',{name:'Themen'}).click();
  const th=n=>p.locator('.nb-thema',{hasText:n});await th('Bewohnbare Wände').waitFor();assert.match(await th('Bewohnbare Wände').innerText(),/Wo eine Wand so dick ist[\s\S]*3 Dinge/);await p.locator('.nb-decke img.da').nth(3).waitFor();await foto(p,'themen');
  await th('Bewohnbare Wände').click();await p.locator('.nb-mosaik img.da').nth(1).waitFor();assert.match(p.url(),/ansicht=themen&thema=/);await foto(p,'thema');const mehr=async n=>{await p.getByRole('button',{name:'Mehr',exact:true}).click();await p.getByRole('menuitem',{name:n}).click()};
  await mehr('Umbenennen');await p.getByLabel('Name').fill('Wände zum Sitzen');await p.getByRole('button',{name:'Speichern'}).click();await p.getByRole('heading',{name:'Wände zum Sitzen'}).waitFor();assert.deepEqual(T().map(t=>[t.name,t.fest]),[['Wände zum Sitzen',true],['Stein auf Stein',false]]);
  // Herausgenommen bleibt herausgenommen: Die Zeile sagt es der KI, und «Rückgängig» holt es zurück.
  await mehr('Dinge herausnehmen');await p.getByRole('button',{name:/Aus dem Thema nehmen: Notizen zur Tür/}).click();await p.getByText('Nicht mehr in diesem Thema.').waitFor();const heft=()=>Z().find(z=>z.ding===k.nach('heft.png'));assert.deepEqual([heft().raus,heft().von],[true,'ich']);await p.getByRole('button',{name:'Rückgängig'}).click();await p.getByRole('button',{name:/Aus dem Thema nehmen: Notizen zur Tür/}).waitFor();assert.equal(heft().raus,false);await p.getByRole('button',{name:'Fertig'}).click();
  await mehr('Mit einem anderen zusammenlegen');await p.locator('dialog [data-mit]',{hasText:'Stein auf Stein'}).click();await p.getByRole('heading',{name:'Stein auf Stein'}).waitFor();await p.locator('.nb-mosaik .nb-zettel, .nb-mosaik .nb-bild').nth(4).waitFor();
  // Von der KI angelegt und von der Person aufgelöst: Die Zeile bleibt, damit es nicht wiederkommt; zu sehen ist sie nicht mehr.
  assert.deepEqual(T().map(t=>[t.name,t.aufgeloest]),[['Wände zum Sitzen',true],['Stein auf Stein',false]]);await mehr('Thema auflösen');await p.getByText('Sofia legt dieses Thema nicht wieder an.').waitFor();await p.getByRole('button',{name:'Auflösen'}).click();await p.getByText('Noch kein Thema.').waitFor();assert.equal(Z().length,0);assert.equal(s.DB[P+'eintraege'].length,4,'die Bilder bleiben');ruhig(g);await g.zu();
});

test('Ein eigenes Thema: Sofia sucht im Buch, was dazu passt, und was man auf seiner Seite hinzufügt, gehört dazu',async()=>{
  const s=neu(),k=ki(s,{themen:(n,f)=>f.thema_id?[['Treppen','',[n('treppe.png')]]]:[]}),g=await auf(s,k,{wie:TELEFON}),p=g.page;await lege(p,FENSTER,TREPPE,ZIEGEL);await bilder(p).nth(2).waitFor();
  await p.getByRole('tab',{name:'Themen'}).click();await p.getByRole('button',{name:'Neues Thema'}).click();await p.getByLabel('Name').fill('Treppen');await p.getByRole('button',{name:'Anlegen'}).click();await p.getByRole('heading',{name:'Treppen'}).waitFor();await p.locator('.nb-mosaik .nb-bild').waitFor();
  const t=s.DB[P+'themen'][0];assert.deepEqual([t.von,t.fest,k.von('ordnen').at(-1).thema_id],['ich',true,t.id]);await lege(p,HEFT);await p.locator('.nb-mosaik .nb-bild').nth(1).waitFor();const z=s.DB[P+'zuordnung'].find(x=>x.ding===k.nach('heft.png'));assert.deepEqual([z.thema_id,z.von,z.raus],[t.id,'ich',false]);
  await p.locator('[data-gedanke] textarea').fill('Stufen, auf denen man sitzen kann.');await p.getByRole('button',{name:'Notieren'}).click();await p.locator('.nb-zettel',{hasText:'sitzen kann'}).waitFor();assert.equal(await breit(p),0);assert.match(p.url(),/thema=/,'man bleibt beim Thema');ruhig(g);await g.zu();
});

test('Die Seite eines Bildes: was die Person schreibt, steht gleich auf dem anderen Gerät; Themen, Ähnliches, und weg ist erst weg, wenn niemand «Rückgängig» sagt',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k),p=g.page;await lege(p,FENSTER,HEFT,TREPPE);await bilder(p).nth(2).waitFor();for(let i=0;i<40&&k.von('bild').length<3;i++)await warte(100);const f=k.nach('fenster.png'),zwei=await auf(s,k,{adresse:'notizbuch.html?ansicht=buch&ding='+f}),q=zwei.page;
  await p.locator('[data-ding="'+f+'"]').first().click();const feld=p.getByLabel('Was Ihnen daran wichtig ist');await feld.fill('Die Laibung als Bank.');await q.waitForFunction(()=>document.querySelector('.nb-eigen')?.value==='Die Laibung als Bank.');assert.equal(s.DB[P+'eintraege'].find(x=>x.id===f).inhalt,'Die Laibung als Bank.');
  // Gemeinsame Worte genügen für «Ähnliches»: Laibung und jamba stehen auch im Heft.
  await p.locator('[data-verwandt] .nb-bild').waitFor();assert.deepEqual(await p.locator('[data-verwandt] .nb-bild').evaluateAll(l=>l.map(x=>x.dataset.ding)),[k.nach('heft.png')]);await foto(p,'ding');
  await p.getByRole('button',{name:'Thema',exact:true}).click();await p.getByLabel('Name').fill('Bänke');await p.getByRole('button',{name:'Anlegen'}).click();const wort=p.locator('.nb-seine-themen .nb-themenwort',{hasText:'Bänke'});await wort.waitFor();await p.getByRole('button',{name:'Aus «Bänke» nehmen'}).click();await wort.waitFor({state:'detached'});assert.equal(s.DB[P+'zuordnung'][0].raus,true);
  await p.locator('[data-gross]').click();await p.locator('.nb-ganzgross img').waitFor();await p.keyboard.press('Escape');
  const entferne=async()=>{await p.getByRole('button',{name:'Mehr',exact:true}).click();await p.getByRole('menuitem',{name:'Entfernen'}).click();await p.getByText('Entfernt.').waitFor()};await entferne();assert.equal(await p.locator('.nb-tag [data-ding="'+f+'"]').count(),0);assert.ok(s.DB[P+'eintraege'].some(x=>x.id===f),'acht Sekunden lang liegt es noch da');await p.getByRole('button',{name:'Rückgängig'}).click();await p.locator('.nb-tag [data-ding="'+f+'"]').first().waitFor();
  await p.locator('.nb-tag [data-ding="'+f+'"]').first().click();await entferne();const vorher=s.lager.size;for(let i=0;i<120&&(s.DB[P+'eintraege'].some(x=>x.id===f)||s.lager.size===vorher);i++)await warte(100);assert.ok(!s.DB[P+'eintraege'].some(x=>x.id===f));assert.equal(s.lager.size,vorher-2,'auch die Dateien sind weg');assert.equal(s.DB[P+'gesehen'].filter(x=>x.ding===f).length,0);await q.getByText('Das liegt nicht mehr im Buch.').waitFor();for(const x of [g,zwei]){ruhig(x);await x.zu()}
});

test('Sofia sieht dasselbe Bild, zeigt auf anderes im Buch und ordnet, wenn man sie bittet; das Gespräch bleibt beim Bild',async()=>{
  let thema='';const s=neu(),k=ki(s,{antwort:(f,n)=>/Leg/.test(f.frage)?{t:'Erledigt: Beides liegt jetzt zusammen.',getan:(()=>{s.bediene({t:P+'themen',op:'insert',wert:{name:'Tiefe Laibungen'},f:[],ordnung:[],von:null},ICH);const t=s.DB[P+'themen'].at(-1);thema=t.id;for(const x of ['fenster.png','heft.png'])s.bediene({t:P+'zuordnung',op:'insert',wert:{thema_id:t.id,ding:n(x),eintrag_id:n(x)},f:[],ordnung:[],von:null},ICH);return [{art:'thema',id:t.id,name:'Tiefe Laibungen',neu:true,dazu:2,raus:0,dinge:2}]})()}:{t:'Das Maß dazu steht in deinem Heft: «45 cm» {{'+n('heft.png').slice(0,8)+'}}. Und {{ffffffff}} gibt es nicht.'}}),g=await auf(s,k),p=g.page;
  await lege(p,FENSTER,HEFT);await bilder(p).nth(1).waitFor();for(let i=0;i<40&&k.von('bild').length<2;i++)await warte(100);const f=k.nach('fenster.png');await p.locator('[data-ding="'+f+'"]').first().click();await p.getByRole('button',{name:'Sofia fragen'}).click();const sofia=p.locator('#nbSofia');
  await sofia.getByText('Zu «Fenster in tiefer Wand»').waitFor();await sofia.getByRole('button',{name:'Was in meinem Buch gehört dazu?'}).click();const bezug=sofia.locator('.nb-dingbezug');await bezug.waitFor();const a=k.von('frage')[0];assert.deepEqual([a.ding,a.text_id,a.thema_id],[f,null,null]);
  assert.match(await sofia.locator('.ns-sie').innerText(),/«45 cm»\. Und gibt es nicht\.\s+Notizen zur Tür$/,'das Kürzel steht nicht im Satz, was es nicht gibt, fällt weg');await bezug.locator('img').waitFor();await foto(p,'sofia');
  await sofia.getByLabel('Nachricht an Sofia').fill('Leg die beiden zusammen');await sofia.getByLabel('Nachricht an Sofia').press('Enter');const t=sofia.locator('[data-zu-thema]');await t.waitFor();assert.match(await t.innerText(),/Neues Thema «Tiefe Laibungen»\s+2 Dinge/);assert.equal(k.von('frage')[1].gespraech_id,a.gespraech_id);
  await p.locator('.nb-seine-themen',{hasText:'Tiefe Laibungen'}).waitFor();await t.click();await p.getByRole('heading',{name:'Tiefe Laibungen'}).waitFor();await sofia.getByText('Zu «Tiefe Laibungen»').waitFor();assert.equal(await sofia.locator('.ns-ich').count(),0,'zum Thema beginnt ein eigenes Gespräch');
  await sofia.getByRole('button',{name:'Was haben diese Dinge gemeinsam?'}).click();await bezug.waitFor();assert.deepEqual([k.von('frage')[2].thema_id,k.von('frage')[2].ding],[thema,null]);await bezug.click();await p.getByText('Banco en la jamba: 45 cm').waitFor();assert.match(p.url(),new RegExp('ding='+k.nach('heft.png')));
  await p.goto(ORT+'notizbuch.html?ansicht=gespraeche');const z=p.locator('.nb-text',{hasText:'Fenster in tiefer Wand'});await z.waitFor();assert.match(await p.locator('[data-inhalt]').innerText(),/Thema «Tiefe Laibungen»/);await z.getByRole('link').click();await sofia.getByText('Leg die beiden zusammen').waitFor();assert.match(p.url(),new RegExp('ding='+f));ruhig(g);await g.zu();
});

test('Gesucht wird auch in dem, was auf Bildern zu sehen ist und auf Papier steht, in drei Sprachen',async()=>{
  const s=neu(),k=ki(s,{themen:n=>[['Bänke und Laibungen','Wo man im Fenster sitzt.',[n('fenster.png'),n('heft.png'),n('treppe.png')]]]}),g=await auf(s,k,{wie:TELEFON}),p=g.page;await lege(p,FENSTER,HEFT,TREPPE,ZIEGEL);await bilder(p).nth(3).waitFor();for(let i=0;i<5;i++)await notiere(p,'Gedanke '+i);for(let i=0;i<40&&k.von('bild').length<4;i++)await warte(100);
  const suche=async w=>{await p.getByLabel('Im Buch suchen').fill(w);await p.waitForFunction(()=>!document.querySelector('.nb-tag'));return (await p.locator('.nb-mosaik [data-bild]').evaluateAll(l=>l.map(x=>x.dataset.bild))).map(x=>s.DB[P+'eintraege'].find(e=>e.id===x).daten.name).sort()};
  assert.deepEqual(await suche('ladrillo'),['ziegel.png']);assert.deepEqual(await suche('45 cm'),['heft.png']);assert.deepEqual(await suche('stone'),['treppe.png']);assert.deepEqual(await suche('zeppelin'),[]);await p.getByText('Nichts gefunden.').waitFor();
  await p.getByLabel('Im Buch suchen').fill('');await p.getByRole('tab',{name:'Themen'}).click();await p.locator('.nb-thema',{hasText:'Bänke und Laibungen'}).waitFor();await p.getByRole('tab',{name:'Buch'}).click();assert.deepEqual(await suche('bänke'),['fenster.png','heft.png','treppe.png'],'ein Thema findet, was darin liegt');await p.locator('.nb-fundthemen [data-thema]').click();await p.getByRole('heading',{name:'Bänke und Laibungen'}).waitFor();ruhig(g);await g.zu();
});

test('Einfügen und ablegen: ein kopiertes Bild, ein Link, ein Satz kommen von überall auf der Seite ins Buch; in ein Feld eingefügt bleibt Text dort',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k),p=g.page;await p.getByText('Noch leer.').waitFor();
  const wirf=(art,x,ziel='body')=>p.evaluate(({art,x,ziel})=>{const d=new DataTransfer();if(x.datei)d.items.add(new File([Uint8Array.from(atob(x.datei),c=>c.charCodeAt(0))],x.name,{type:'image/png'}));for(const [t,v] of Object.entries(x.text||{}))d.setData(t,v);const e=new Event(art,{bubbles:true,cancelable:true});Object.defineProperty(e,art==='paste'?'clipboardData':'dataTransfer',{value:d});document.querySelector(ziel).dispatchEvent(e);return e.defaultPrevented},{art,x,ziel});
  assert.equal(await wirf('paste',{datei:ZIEGEL.buffer.toString('base64'),name:'image.png'}),true);await bilder(p).first().waitFor();
  await wirf('dragenter',{text:{'text/uri-list':'https://bilder.example/haus'}});await p.getByText('Ins Buch legen').waitFor();await wirf('drop',{datei:TREPPE.buffer.toString('base64'),name:'treppe.png',text:{'text/uri-list':'https://bilder.example/haus'}});await bilder(p).nth(1).waitFor();assert.equal(await p.locator('.nb-ablage').count(),0);for(let i=0;i<40&&s.DB[P+'eintraege'].length<2;i++)await warte(50);
  assert.equal(s.DB[P+'eintraege'].find(x=>x.daten?.name==='treppe.png').daten.url,'https://bilder.example/haus','woher es kommt, bleibt dabei');await wirf('paste',{text:{'text/plain':'https://bilder.example/pin'}});await p.locator('.nb-weblink').waitFor();for(let i=0;i<40&&s.DB[P+'eintraege'].length<3;i++)await warte(50);
  assert.equal(await wirf('paste',{text:{'text/plain':'nur ein Satz'}},'[data-gedanke] textarea'),false,'in das Feld eingefügt geht es seinen gewohnten Weg');assert.equal(s.DB[P+'eintraege'].length,3);ruhig(g);await g.zu();
});

test('Ohne Netz: Der Gedanke liegt auf dem Gerät und geht später hinaus; ein Bild sagt, dass es noch nicht gesichert ist, und kommt beim zweiten Versuch an',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k,{wie:TELEFON}),p=g.page;await p.getByText('Noch leer.').waitFor();g.ab=true;await notiere(p,'Im Zug gedacht.');await lege(p,ZIEGEL);await p.getByText('Das Bild kam nicht an.').waitFor();await p.getByText('Im Zug gedacht.').waitFor();assert.equal(s.DB[P+'eintraege'].length,0);assert.equal(await p.evaluate(()=>window.TBA_OFFICE_TOOL.pending()),true);
  g.ab=false;await p.getByRole('button',{name:'Noch einmal'}).click();await bilder(p).first().waitFor();for(let i=0;i<100&&s.DB[P+'eintraege'].length<2;i++)await warte(100);assert.deepEqual(s.DB[P+'eintraege'].map(x=>x.art).sort(),['bild','text']);assert.equal(s.lager.size,2);ruhig(g);await g.zu();
});

test('Ein angefangener Satz bleibt, auch beim Wechsel des Reiters und nach dem Neuladen; mit der Tastatur geht es hinein und weiter',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k),p=g.page,feld=p.getByLabel('Ins Buch schreiben');await feld.fill('Eine Bank in der Wand, die');await p.getByRole('tab',{name:'Themen'}).click();await p.getByText('Noch keine Themen.').waitFor();assert.equal(await feld.inputValue(),'Eine Bank in der Wand, die');await p.reload();await feld.waitFor();assert.equal(await feld.inputValue(),'Eine Bank in der Wand, die');
  await p.getByRole('tab',{name:'Buch'}).click();await feld.fill('Eine Bank in der Wand.');await feld.press('Control+Enter');await p.locator('.nb-eintrag').waitFor();assert.equal(await feld.inputValue(),'');await notiere(p,'Zweiter.');await p.reload();await p.locator('.nb-eintrag').nth(1).waitFor();assert.equal(await feld.inputValue(),'');
  await p.locator('.nb-eintrag').first().focus();await p.keyboard.press('Enter');const eigen=p.getByLabel('Gedanke',{exact:true});await eigen.waitFor();assert.equal(await eigen.inputValue(),'Zweiter.');await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>document.querySelector('.nb-eigen')?.value==='Eine Bank in der Wand.');await p.keyboard.press('ArrowLeft');await p.waitForFunction(()=>document.querySelector('.nb-eigen')?.value==='Zweiter.');await p.goBack();await p.locator('.nb-eintrag').first().waitFor();ruhig(g);await g.zu();
});

test('Kann die KI gerade nicht, bleibt das Buch ganz: Bilder, Worte und eigene Themen gehen ohne sie',async()=>{
  const s=neu(),k=ki(s,{sieht:false}),g=await auf(s,k),p=g.page;await lege(p,FENSTER,TREPPE,ZIEGEL);await bilder(p).nth(2).waitFor();await p.locator('.nb-bild').first().click();await p.getByLabel('Was Ihnen daran wichtig ist').fill('Ohne Sofia geht es auch.');await p.getByRole('button',{name:'Thema',exact:true}).click();await p.getByLabel('Name').fill('Eigenes');await p.getByRole('button',{name:'Anlegen'}).click();await p.locator('.nb-themenwort',{hasText:'Eigenes'}).waitFor();
  await p.getByRole('button',{name:'‹ Zurück'}).click();await p.getByText('Ohne Sofia geht es auch.').waitFor();assert.ok(s.DB[P+'eintraege'].some(x=>x.inhalt==='Ohne Sofia geht es auch.'));ruhig(g);await g.zu();
});

test('Gezeichnet wird im Skizzenbuch, ohne wegzugehen; die Skizze steht danach im Buch, und eine leere bleibt nicht liegen',async()=>{
  const s=neu(),k=ki(s),g=await auf(s,k,{vorher:async p=>{p.setDefaultTimeout(20000)}}),p=g.page;await p.getByText('Noch leer.').waitFor();const tisch=p.locator('.sz-tisch'),zu=async()=>{await tisch.locator('[data-zurueck]').click();await tisch.waitFor({state:'detached'})};
  await p.getByRole('button',{name:'Skizze zeichnen'}).click();await tisch.waitFor();await zu();assert.equal(s.DB.office_skizzen.length,0);
  await p.getByRole('button',{name:'Skizze zeichnen'}).click();await tisch.waitFor();await p.locator('[data-stift="stift"], [data-stifte] button').first().click().catch(()=>{});await p.mouse.move(500,400);await p.mouse.down();for(let i=0;i<20;i++)await p.mouse.move(500+i*14,400+Math.sin(i/2)*60);await p.mouse.up();await warte(300);await zu();
  await p.locator('.nb-bild.skizze img.da').waitFor();const z=s.DB.office_skizzen[0];assert.deepEqual([z.eigen,z.archiviert,/^data:image\/jpeg/.test(z.vorschau)],[ICH,false,true]);for(let i=0;i<40&&!k.von('bild').length;i++)await warte(100);assert.deepEqual([k.von('bild')[0].ding,k.von('bild')[0].art],[z.id,'skizze']);await foto(p,'skizze');
  await p.locator('.nb-bild.skizze').click();await p.getByRole('button',{name:'Weiterzeichnen'}).last().click();await tisch.waitFor();const vorher=await p.locator('[data-gross] img').getAttribute('src');await p.mouse.move(520,560);await p.mouse.down();for(let i=0;i<20;i++)await p.mouse.move(520+i*12,560+i*6);await p.mouse.up();await warte(300);await zu();await p.getByText('Drei Räume um einen Hof.').waitFor();
  await p.waitForFunction(v=>{const i=document.querySelector('[data-gross] img');return i?.classList.contains('da')&&i.getAttribute('src')!==v},vorher);
  // «Ins Archiv» heißt: ins Archiv des Skizzenbuchs, und zurück geht es auch.
  await p.getByRole('button',{name:'Mehr',exact:true}).click();await p.getByRole('menuitem',{name:'Ins Archiv legen'}).click();await p.getByText('Liegt im Archiv des Skizzenbuchs.').waitFor();for(let i=0;i<30&&!z.archiviert;i++)await warte(50);assert.equal(z.archiviert,true);await p.getByRole('button',{name:'Rückgängig'}).click();await p.locator('.nb-bild.skizze').waitFor();for(let i=0;i<30&&z.archiviert;i++)await warte(50);assert.equal(z.archiviert,false);ruhig(g);await g.zu();
});
