// Das echte Safari über seinen eigenen Treiber (W3C WebDriver), am Mac oder im Simulator.
import {spawn} from 'node:child_process';import {server} from './server.mjs';import {ALLE} from './fragen.mjs';
const ios=process.argv[2]==='ios',P=4455,t=spawn('safaridriver',['-p',String(P)],{stdio:'inherit'});await new Promise(r=>setTimeout(r,2500));
const ruf=async(m,w,k)=>{const r=await fetch('http://localhost:'+P+w,{method:m,headers:{'content-type':'application/json'},body:k?JSON.stringify(k):undefined}),j=await r.json();if(j.value?.error)throw Error(j.value.error+': '+j.value.message);return j.value};
const s=await ruf('POST','/session',{capabilities:{alwaysMatch:ios?{browserName:'Safari',platformName:'iOS','safari:useSimulator':true,'safari:deviceType':'iPhone'}:{browserName:'Safari'}}});console.log('== Safari',JSON.stringify({v:s.capabilities.browserVersion,p:s.capabilities.platformName,o:s.capabilities['safari:platformVersion'],d:s.capabilities['safari:deviceName']}));
const S='/session/'+s.sessionId;await ruf('POST',S+'/timeouts',{script:120000,pageLoad:60000});
for(const [u,f] of ALLE){try{await ruf('POST',S+'/url',{url:'http://localhost:8123'+u});console.log('== Safari '+u+'\n'+await ruf('POST',S+'/execute/async',{script:'const fertig=arguments[arguments.length-1];('+f+')().then(fertig,e=>fertig("Fehler: "+e.message))',args:[]}))}catch(e){console.log('== Safari '+u+' geht nicht: '+e.message)}}
await ruf('DELETE',S).catch(()=>{});t.kill();server.close();setTimeout(()=>process.exit(0),500);
