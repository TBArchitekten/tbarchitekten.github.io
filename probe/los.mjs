// los.mjs <mac|ios> [Gerät]: öffnet die Probe im echten Safari und wartet auf ihr Ergebnis.
import {execFileSync,execSync} from 'node:child_process';import {server,ergebnis} from './server.mjs';
const [,,wo,geraet]=process.argv,url='http://localhost:8123/seite.html?'+Date.now();const e=ergebnis();
if(wo==='mac')execFileSync('open',['-a','Safari',url]);
else{let id=geraet;console.log('Simulator',id);execFileSync('xcrun',['simctl','bootstatus',id,'-b'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,20000));for(let i=0;i<4;i++)try{execFileSync('xcrun',['simctl','openurl',id,url],{stdio:'inherit'});break}catch{await new Promise(r=>setTimeout(r,10000))}}
const f=await Promise.race([e,new Promise(r=>setTimeout(()=>r('KEINE ANTWORT'),240000))]);console.log(wo,f);
try{if(wo==='mac')execSync('screencapture -x bild-mac.png');else execFileSync('xcrun',['simctl','io',geraet,'screenshot','bild-'+geraet+'.png'],{stdio:'ignore'})}catch{}
server.close();process.exit(f==='fertig'?0:1);
