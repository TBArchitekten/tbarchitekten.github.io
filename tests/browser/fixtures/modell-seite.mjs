// Die Seite «Modell» im Browser, für die Tests rund um das Modell (29.12.2026, vorher in office-modell.chromium.mjs): ein erfundenes Haus als IFC-Datei, gelesen mit dem
// echten web-ifc, gezeigt mit dem echten three.js aus node_modules; Supabase im Speicher nachgebaut. Kein Netz, keine Produktion. FOTOS=<Ordner> für Bilder.
import {after} from 'node:test';
import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {haus} from '../../fixtures/ifc-haus.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const paket=n=>{for(const o of [path.join(root,'node_modules'),...(process.env.NODE_PATH||'').split(path.delimiter)])if(o&&fs.existsSync(path.join(o,n)))return path.join(o,n);throw Error('fehlt: '+n)};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root)){res.writeHead(403);res.end();return}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b)})}).listen(0);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
after(async()=>{await browser.close();server.close()});
const FOTOS=process.env.FOTOS;
export const ICH='11111111-1111-4111-8111-111111111111',P='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',TEXTE=JSON.parse(fs.readFileSync(new URL('./vorschriften-zahlen.json',import.meta.url),'utf8')),glatt=t=>t.replace(/\s+/g,' ').trim();
export const ORT={project_id:P,schluessel:'ort',wert:{adresse:'Seestraße 12, 82319 Starnberg'}};
export const grund=(angaben=[ORT],mehr={})=>({office_members:[{user_id:ICH,display_name:'Anna Beispiel',role:'member',is_active:true}],office_projects:[{id:P,number:'2701',name:'Haus am Hang',status:'aktiv'}],office_project_members:[{project_id:P,user_id:ICH}],office_projekt_angaben:angaben,minds_work_files:[],minds_work_folders:[],office_projektdokumente:[],office_projektdokument_zeilen:[],office_machbarkeiten:[],office_terminplan_instances:[],
  office_vorschriften:TEXTE.map(({teile,...v})=>({...v,angekuendigt:[],fassungen:[],teile_anzahl:teile.length,geprueft_am:'2026-12-28T04:10:00Z',fehler:null})),office_vorschrift_teile:TEXTE.flatMap(v=>v.teile.map((t,i)=>({vorschrift_id:v.id,...t,reihenfolge:i+1,gilt_ab:null,gilt_bis:null}))),...mehr});
export const GUT=haus({}).ifc,SCHLECHT=haus({fehler:true}).ifc,ZWEI=haus({stand:2}).ifc,datei=(ifc,name='Haus am Hang.ifc')=>({name,mimeType:'application/octet-stream',buffer:Buffer.from(ifc)});
// Ein Stand, der schon im Projekt liegt; mit seite(…, {ablage:{'m/1':GUT}})
export const MODELLDATEI={id:'cccccccc-cccc-4ccc-8ccc-000000000001',project_id:P,name:'Haus am Hang.ifc',storage_path:'m/1',size_bytes:GUT.length,created_at:'2026-12-21T08:00:00Z',metadata:{modell:true,geschrieben:'2026-12-20T16:20:00',bauteile:31}};
/* ablage: Dateien, die schon im Projekt liegen: {Pfad: IFC-Text} */
export async function seite(db,{viewport={width:1360,height:860},adresse='modell.html?projekt='+P,ablage={},ohneNetz=false}={}){
  const ctx=await browser.newContext({viewport,hasTouch:viewport.width<500,timezoneId:'Europe/Berlin',acceptDownloads:true}),page=await ctx.newPage(),fehler=[];page.on('pageerror',e=>fehler.push(e.message));await page.clock.install({time:new Date('2026-12-28T09:00:00+01:00')});await page.clock.resume();
  await ctx.route(/cdn\.jsdelivr\.net/,r=>{const u=new URL(r.request().url()).pathname;if(u.includes('@supabase'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./fake-supabase-db.js',import.meta.url),'utf8')});const m=/\/npm\/(three|web-ifc)@[\d.]+\/(.*)$/.exec(u);if(!m||ohneNetz)return r.abort();
    return r.fulfill({contentType:m[2].endsWith('.wasm')?'application/wasm':'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(path.join(paket(m[1]),m[2]))})});
  await ctx.route(/supabase\.co|fonts\.(googleapis|gstatic)/,r=>r.abort());await page.addInitScript(([d,a])=>{window.__db0=d;window.__namen=[];const klick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__namen.push(this.download);return klick.call(this)};window.__blobs=Object.fromEntries(Object.entries(a).map(([k,t])=>[k,new Blob([t])]))},[db,ablage]);
  await page.goto('http://localhost:'+server.address().port+'/'+adresse);
  // Wie viel vom Bild in einer Farbe leuchtet: ein Bauteil in Rot, Orange, Grün oder Blau, oder genau [r, g, b]
  const farbe=n=>page.evaluate(async n=>{const c=document.querySelector('.mo-3d'),h=document.createElement('canvas'),b=await createImageBitmap(c);h.width=b.width;h.height=b.height;const x=h.getContext('2d');x.drawImage(b,0,0);const d=x.getImageData(0,0,h.width,h.height).data;let z=0;for(let i=0;i<d.length;i+=16){const [r,g,q]=[d[i],d[i+1],d[i+2]];if(Array.isArray(n)?Math.abs(r-n[0])<9&&Math.abs(g-n[1])<9&&Math.abs(q-n[2])<9:n==='rot'?r>g+60&&r>q+45:n==='orange'?r>q+90&&g>q+25&&r>g+50:n==='blau'?q>r+90&&q>g+30:g>r+50&&g>q+25)z++}return z/(d.length/16)},n);
  return {ctx,page,fehler,namen:()=>page.evaluate(()=>window.__namen),db:t=>page.evaluate(t=>window.__db[t],t),angabe:async k=>(await page.evaluate(()=>window.__db.office_projekt_angaben)).find(a=>a.schluessel===k)?.wert,waehle:async(ifc,name)=>{await page.locator('.mo').evaluate(e=>e.setAttribute('data-alt',''));await page.setInputFiles('[data-mo-datei]',datei(ifc,name));await page.locator('.mo:not([data-alt]) .mo-reiter button').first().waitFor();await page.locator('.mo-3d, .mo-kein').waitFor()},
    reiter:n=>page.locator('.mo-reiter button',{hasText:n}).click(),befund:t=>page.locator('.mo-befund',{hasText:t}),melde:t=>page.locator('[data-melde]',{hasText:t}).waitFor(),farbe,bis:async(n,f)=>{for(let i=0;i<60;i++){if(f(await farbe(n)))return true;await page.waitForTimeout(80)}return false},foto:n=>FOTOS?page.screenshot({path:path.join(FOTOS,n+'.png')}):null};
}
