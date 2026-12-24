import {webkit} from 'playwright';import {server} from './server.mjs';import {ALLE} from './fragen.mjs';
const b=await webkit.launch();const p=await b.newPage({viewport:{width:390,height:844}});p.on('console',m=>console.log('Konsole',m.text().slice(0,200)));
for(const [u,f] of ALLE){await p.goto('http://localhost:8123'+u);console.log('== Playwright '+u+'\n'+await p.evaluate('('+f+')()'))}
await b.close();server.close();
