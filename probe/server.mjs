// Dient die Proben aus und wartet, bis die Seite ihr Ergebnis selbst schickt: So braucht es keinen Treiber.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const P='node_modules/pdfjs-dist',P4='node_modules/pdfjs4';const typ={'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.pdf':'application/pdf','.html':'text/html'};
let fertig;export const ergebnis=()=>new Promise(r=>{fertig=r});
export const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  if(q.method==='POST'){let b='';q.on('data',x=>b+=x).on('end',()=>{r.end('gut');if(u==='/zeile')console.log('  · '+b);else fertig?.(b)});return}
  const f=u.startsWith('/pdfjs/')?path.join(P,u.slice(7)):u.startsWith('/pdfjs4/')?path.join(P4,u.slice(8)):path.join('probe',path.basename(u)||'seite.html');if(!fs.existsSync(f)){r.statusCode=404;r.end();return}
  r.setHeader('content-type',typ[path.extname(f)]||'application/octet-stream');r.setHeader('cache-control','no-store');r.end(fs.readFileSync(f))}).listen(8123);
