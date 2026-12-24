import {webkit} from 'playwright';import {server,ergebnis} from './server.mjs';
const b=await webkit.launch();const p=await b.newPage({viewport:{width:390,height:844}}),e=ergebnis();p.on('pageerror',x=>console.log('Fehler',x.message));await p.goto('http://localhost:8123/seite.html');await e;await b.close();server.close();
