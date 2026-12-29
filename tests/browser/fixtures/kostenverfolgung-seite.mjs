// Die Kostenverfolgung im Browser (29.12.2026): ein erfundenes Haus auf der Baustelle, Supabase im Speicher nachgebaut, das PDF der Firma mit dem echten pdf.js aus
// node_modules gezeigt. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import {after} from 'node:test';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as F from '../../fixtures/kostenverfolgung.mjs';
const require=createRequire(import.meta.url),PB=require('../../../pdf-blatt.js'),root=fileURLToPath(new URL('../../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const paket=n=>{for(const o of [path.join(root,'node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)])if(o&&fs.existsSync(path.join(o,n)))return path.join(o,n);throw Error('fehlt: '+n)};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(req.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const file=path.join(root,p);if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({headless:true});after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS;
export const ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',glatt=t=>t.replace(/\s+/g,' ').trim(),hier=l=>l.map(z=>({...z,project_id:P}));
export const LEER={office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true},{user_id:'22222222-2222-4222-8222-222222222222',display_name:'Ben Muster',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv',projektleiter_id:ICH}],office_project_members:[{project_id:P,user_id:ICH}],
  office_projekt_angaben:[{project_id:P,schluessel:'ort',wert:{adresse:'Seestraße 12, 82319 Starnberg'}}],office_gewerke:[],office_kosten_instances:[],office_kosten_versions:[],office_vergaben:[],office_kostenvergleiche:[],office_auftraege:[],office_nachtraege:[],office_rechnungen:[],office_projektdokumente:[],office_projektdokument_zeilen:[],minds_work_files:[],minds_work_folders:[],office_vorschriften:[],office_vorschrift_teile:[]};
export const BAUSTELLE=()=>({...LEER,office_kosten_instances:[{id:F.KB,project_id:P,phase:'LPH3',is_archived:false,updated_at:'2027-01-10T10:00:00Z',state:F.heute()}],
  office_kosten_versions:[{id:F.STAND,instance_id:F.KB,label:'Kostenberechnung',created_at:'2026-12-18T10:00:00Z',abgegeben_am:'2026-12-18',abgegeben_an:'Familie Beispiel',state:F.budget()}],
  office_vergaben:hier(F.VERGABEN).map(v=>({...v,is_archived:false})),office_auftraege:hier(F.AUFTRAEGE),office_nachtraege:hier(F.NACHTRAEGE),office_rechnungen:hier(F.RECHNUNGEN).map(r=>({skonto_cent:0,zahlbar_cent:r.stand==='bezahlt'?r.bezahlt_cent:null,geprueft_am:r.stand==='bezahlt'?r.eingegangen_am+'T10:00:00Z':null,geprueft_von:r.stand==='bezahlt'?ICH:null,zeitraum:'',...r})),
  office_projektdokumente:[{id:'d-ent',project_id:P,art:'entscheidungsliste',meta:{}}],office_projektdokument_zeilen:F.ENTSCHEIDUNGEN.map(z=>({...z,dokument_id:'d-ent'}))});
// Die Rechnung der Firma als PDF, mit demselben Text wie blattText()
export const rechnungPdf=()=>Buffer.from(PB.pdf([{breite:595.28,hoehe:841.89,teile:F.blattText().map(t=>({art:'text',x:t.x,y:t.y,s:t.s,g:9.5,fett:/^3\. Abschlag|^Rechnungsbetrag/.test(t.s)}))}],{titel:'Rechnung'}));
const netz=async ctx=>{
  await ctx.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname,js=b=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:b});if(u.includes('@supabase'))return js(fs.readFileSync(new URL('./fake-supabase-db.js',import.meta.url),'utf8'));const m=/\/npm\/pdfjs-dist@[\d.]+\/(.*)$/.exec(u);return m&&fs.existsSync(path.join(paket('pdfjs-dist'),m[1]))?js(fs.readFileSync(path.join(paket('pdfjs-dist'),m[1]))):r.abort()});
  await ctx.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());
};
// Dieselbe Baustelle in der App: Work mit seinen Reitern, jedes Werkzeug in seinem Rahmen. Jeder Rahmen hat seinen eigenen Nachbau der Datenbank.
export async function inWork({db=BAUSTELLE(),abschnitte=['kosten','vergabe'],ansicht='overview',viewport={width:1360,height:1000}}={}){
  const ctx=await browser.newContext({viewport,locale:'de-DE',timezoneId:'Europe/Berlin'}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date('2027-05-04T09:00:00+02:00'));await netz(ctx);
  const d={...db,office_members:db.office_members.map((m,i)=>({...m,email:'p'+i+'@fixture.invalid',must_change_password:false})),isabella_people:db.office_members.map(m=>({id:m.user_id,name:m.display_name})),isabella_projects:db.office_projects.map(q=>({id:q.id,client_key:q.id,name:q.name,number:q.number,archived:false})),office_project_abschnitte:abschnitte.map(a=>({project_id:P,abschnitt:a})),isabella_tasks:[],minds_work_buckets:[]};
  await page.addInitScript(([d,p,a])=>{window.__db0=d;localStorage.setItem('minds-work-project',p);if(!localStorage.getItem('minds-work-view'))localStorage.setItem('minds-work-view',a)},[d,P,ansicht]);
  await page.goto('http://127.0.0.1:'+server.address().port+'/app/#section=work&project='+P);await page.locator('[data-work-view=desktop]').first().waitFor({state:'attached',timeout:15000});await page.waitForFunction(()=>[...document.querySelectorAll('[data-work-view]')].some(b=>!b.hidden&&b.dataset.workView==='planner'));
  return {ctx,page,fehler,reiter:k=>page.locator('.work-tabs [data-work-view="'+k+'"]'),rahmen:k=>page.frameLocator('#workToolHost [data-work-tool-pane="'+k+'"] iframe'),oeffne:k=>page.evaluate(([k,p])=>window.MINDS_WORK.oeffneWerkzeug(p,k),[k,P])};
}
export async function seite(db=BAUSTELLE(),{viewport={width:1280,height:1000},frage='',hash='',zeit='2027-05-04T09:00:00+02:00',blobs={},gelesen=null}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin',acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.setFixedTime(new Date(zeit));
  await netz(ctx);
  await page.addInitScript(([d,b,g])=>{window.__db0=d;window.__blobs=Object.fromEntries(Object.entries(b).map(([k,v])=>[k,new Blob([Uint8Array.from(atob(v),c=>c.charCodeAt(0))])]));window.__fakeFn={'office-rechnung-ai':async()=>g?{data:{lesung:g},error:null}:{data:null,error:{message:'aus'}}};window.__namen=[];const klick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__namen.push(this.download);return klick.call(this)}},
    [db,Object.fromEntries(Object.entries(blobs).map(([k,v])=>[k,Buffer.from(v).toString('base64')])),gelesen]);
  await page.goto('http://127.0.0.1:'+server.address().port+'/kostenverfolgung.html?projekt='+P+frage+hash);await page.locator('#kv h1,#kv .pb-banner').first().waitFor();
  return {ctx,page,fehler,db:n=>page.evaluate(n=>window.__db[n]||[],n),rpc:()=>page.evaluate(()=>window.__rpc),namen:()=>page.evaluate(()=>window.__namen),text:async(q='#kv')=>glatt(await page.locator(q).first().innerText()),foto:(n,o={})=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png'),fullPage:true,...o}):null,
    knopf:n=>page.getByRole('button',{name:n,exact:true}).first(),melde:t=>page.locator('[data-melde]',{hasText:t}).waitFor(),fuelle:async w=>{for(const [k,v] of Object.entries(w)){const f=page.locator('.kv-form [name="'+k+'"]').first();if(await f.evaluate(e=>e.tagName)==='SELECT')await f.selectOption(v);else await f.fill(v)}},ja:()=>page.locator('dialog[open] [type=submit]').click()};
}
