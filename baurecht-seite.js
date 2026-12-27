/* TBA Office · Was das Baurecht für dieses Haus heißt (26.12.2026, Claude, auf Wunsch von Edgar Martínez). Das Office hat jede Regel schon gelesen und
   eingeordnet (office_baurecht, siehe _office/baurecht-pruefen.mjs); hier steht das Ergebnis, in der Reihenfolge, in der man es braucht: was jetzt zu klären
   ist, die eine Frage, an der am meisten hängt, was das Haus einhält oder einhalten muss, was später kommt und, zugeklappt, was es nicht betrifft. Der
   Wortlaut und der Beleg aus den Unterlagen sind einen Tipp entfernt. Fehlt ein Bereich oder stimmt er nicht mehr, liest ihn die Funktion
   office-baurecht-ai, während die Seite offen ist, drei zugleich.
   window.TBA_BAURECHT_SEITE(o): o kommt aus vorschriften-projekt.js; zusammengefasst wird in baurecht-kern.js. */
window.TBA_BAURECHT_SEITE=function(o){
'use strict';
const {h,st,sb,P,root,esc,s,fest,wortlaut,ort,hole,melde}=o,B=window.TBA_BAURECHT,$=q=>root.querySelector(q);
const leer=()=>({pid:'',haus:null,zeilen:new Map(),vorab:null,gesamt:null,entscheide:new Map(),aufgaben:new Map(),auf:new Set(),spaeter:new Set(),wort:new Set(),alle:false,da:false,prueft:false,fertig:0,offen:0,erst:false,fehler:''});
let b=leer(),ich='';
const hausName=()=>h.quelle?.haeuser.length>1?s(h.quelle.name).slice(0,80):'';
const zahl=(n,e,m)=>n.toLocaleString('de-DE')+' '+(n===1?e:m),und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1];

// ---------- Laden ----------
const muss=r=>{if(r?.error)throw Error(r.error.message||s(r.error));return r?.data||[]};
/* Was für dieses Haus schon da ist. Wechselt das Projekt oder das Haus, beginnt es neu. */
async function lade(){
  const pid=h.pid,haus=hausName();if(!pid||!B)return;if(b.pid!==pid||b.haus!==haus){b=leer();b.pid=pid;b.haus=haus}const hier=b;
  try{
    const [z,e,a]=await Promise.all([sb.from('office_baurecht').select('paket,ergebnis,geprueft_am,fehler').eq('project_id',pid).eq('haus',haus),sb.from('office_baurecht_entscheide').select('regel,stand,bei').eq('project_id',pid).eq('haus',haus).limit(1000),
      sb.from('isabella_tasks').select('id,completed_at,archived_at,metadata').eq('project_id',pid).eq('metadata->>source','baurecht').limit(300)]);
    if(b!==hier)return;for(const x of muss(z))if(x.paket==='vorab')b.vorab=x.ergebnis?.pakete?.length?x.ergebnis:null;else if(x.paket==='gesamt')b.gesamt=x.geprueft_am?x.ergebnis:null;else if(x.geprueft_am)b.zeilen.set(x.paket,x);
    b.entscheide=new Map(muss(e).map(x=>[x.regel,x]));if(!a.error)for(const t of a.data||[])if(!t.archived_at)for(const r of t.metadata?.baurecht?.regeln||[])b.aufgaben.set(r,{id:t.id,fertig:!!t.completed_at});b.da=true;
  }catch(f){console.warn('Baurecht laden',f?.message);b.fehler='Das Ergebnis ist gerade nicht erreichbar.'}
}
const pakete=()=>(b.vorab?.pakete||[]).flatMap(p=>{const z=b.zeilen.get(p.id);return z?[{paket:p.id,ergebnis:z.ergebnis,am:z.geprueft_am}]:[]});
const ansicht=()=>B&&b.pid===h.pid&&b.haus===hausName()&&pakete().length?B.ansicht({pakete:pakete(),gesamt:b.gesamt,entscheide:b.entscheide,phase:h.phase||'LPH3',vorab:(b.vorab.nicht||[]).map(x=>({grund:x.g,refs:x.r})),anzahl:b.vorab.anzahl||0}):null;

// ---------- Prüfen, was fehlt ----------
/* Zuerst sagt die Funktion ohne KI, welche Bereiche es gibt und welche nicht mehr stimmen; dann liest sie diese, drei zugleich. Was gerade im Hintergrund
   gelesen wird, holt die Seite nach. */
const RUHE=5*60000;
async function pruefe({beimOeffnen=false}={}){
  const hier=b,pid=h.pid,haus=hausName();if(!B||!pid||!st.landFest||!o.kann()||beimOeffnen&&Date.now()-(b.stand||0)<RUHE)return;if(b.prueft){b.nochmal=true;return}
  const ruf=async body=>{const {data,error}=await sb.functions.invoke('office-baurecht-ai',{body:{project_id:pid,haus,...body}});if(error)throw error;return data};b.prueft=true;b.fehler='';let warten=false;
  try{
    const x=await ruf({action:'stand'});if(b!==hier)return;b.stand=Date.now();if(x?.fehlt||!x?.vorab)return;b.vorab=x.vorab;
    const l=(x.offen||[]).filter(p=>!p.ruht).map(p=>p.id);b.offen=l.length;b.fertig=0;b.erst=!pakete().length;if(l.length||b.erst)o.zeichne();
    const arbeite=async()=>{for(let id;(id=l.shift())&&b===hier;){
      try{const r=await ruf({action:'pruefen',paket:id});if(b!==hier)return;if(r?.zeile)b.zeilen.set(id,{paket:id,ergebnis:r.zeile.ergebnis,geprueft_am:r.zeile.geprueft_am});else if(r?.status==='laeuft')warten=true;else if(r?.status==='ohne_ki')b.fehler='Das Prüfen der Regeln ist noch nicht eingerichtet.'}
      catch(f){console.warn('Baurecht prüfen',id,f?.message);b.fehler='Ein Teil der Regeln ließ sich gerade nicht prüfen. Das Office versucht es später noch einmal.'}
      if(b!==hier)return;b.fertig++;o.zeichne()}};
    await Promise.all([arbeite(),arbeite(),arbeite()]);if(b!==hier)return;
    // Zuletzt der Blick über alles: Er fasst zusammen, was in mehreren Bereichen steht, und sagt, was das Wichtigste ist.
    if(!warten&&(b.offen||x.gesamt&&x.gesamt.status!=='aktuell'&&!x.gesamt.ruht)&&b.fertig===b.offen){const r=await ruf({action:'pruefen',paket:'gesamt'}).catch(f=>{console.warn('Baurecht zusammenfassen',f?.message);return null});if(b!==hier)return;if(r?.zeile){b.gesamt=r.zeile.ergebnis;if(!b.offen)o.zeichne()}}
  }catch(f){console.warn('Baurecht',f?.message);if(b===hier)b.fehler='Die Regeln ließen sich gerade nicht prüfen.'}
  finally{hier.prueft=false;if(b===hier){b.offen=0;if($('[data-br-lauf]')||b.fehler)o.zeichne();if(b.nochmal){b.nochmal=false;void pruefe()}else if(warten&&(b.runden=(b.runden||0)+1)<9)setTimeout(async()=>{if(b!==hier)return;await lade();o.zeichne();void pruefe()},20000)}}
}

// ---------- Ein Punkt ----------
const STAND={widerspricht:['ist-schlecht','Widerspruch'],offen:['ist-offen','Offen'],eingehalten:['ist-gut','Eingehalten'],beachten:['','']};
/* Die Stellen im Gesetz: dieselbe nur einmal, mit allen Belegen */
function vereint(l){
  const m=new Map();for(const z of l){if(!z||!st.kopf.has(z.v))continue;const k=[z.v,z.s,z.a].join('|');if(m.has(k))m.get(k).anker=[...new Set([...m.get(k).anker,...z.anker])];else m.set(k,{...z,anker:[...z.anker]})}
  return [...m];
}
/* e: Der Punkt kommt aus der Rechnung; dann stehen ihre Fundstellen dabei und was das Projekt dazu festhält. */
const stellen=x=>vereint([...x.r.map(r=>B.regelVon(r,st.land)),...(x.e?b.erg?.get(x.e)?.z||[]:[])]);
const nachlesen=(l,k0)=>(l.length?'<p class="br-wo">'+l.slice(0,12).map(([k,z])=>'<button type="button" class="vs-link" data-br="wort" data-k="'+esc(k0+'|'+k)+'" aria-expanded="'+b.wort.has(k0+'|'+k)+'">'+esc(ort(z))+'</button>').join('')+'</p>':'')+l.filter(([k])=>b.wort.has(k0+'|'+k)).map(([,z])=>'<div class="vs-beleg">'+wortlaut(z)+'</div>').join('');
const neuerdings=x=>pakete().some(p=>(p.ergebnis.anders||[]).some(a=>x.r.includes(a.r)&&Date.now()-Date.parse(a.am)<7*864e5&&a.nach===x.st));
const beleg=y=>{const q=y.q;return '<div class="vs-beleg-zitat"><p>«'+esc(y.z)+'»</p>'+(q?'<span class="vs-quelle">'+esc(P.herkunft(q))+(q.art==='dokument'&&q.id?' <button type="button" class="vs-link" data-vp="datei" data-wert="'+esc(q.id)+'" data-seite="'+esc(s(q.stelle).replace(/\D+/g,''))+'">öffnen</button>':'')+'</span>':'')+'</div>'};
function innen(x){
  const k0=x.r[0],t=x.r.map(r=>b.aufgaben.get(r)).find(Boolean);
  return '<div class="br-innen">'+(x.w?'<p>'+fest(x.w.replace(/[.]?$/,'.'))+'</p>':'')+(x.e?b.erg?.get(x.e)?.notiz||'':'')+(x.belege||[]).map(beleg).join('')+
    nachlesen(stellen(x),k0)+
    '<p class="br-tun">'+(x.entschieden?'<button type="button" class="btn btn-secondary" data-br="stand" data-wert="offen" data-k="'+esc(k0)+'">Wieder öffnen</button>':'<button type="button" class="btn btn-secondary" data-br="stand" data-wert="erledigt" data-k="'+esc(k0)+'">Erledigt</button><button type="button" class="btn btn-secondary" data-br="stand" data-wert="nicht" data-k="'+esc(k0)+'">Trifft nicht zu</button>')+
      (t?'<button type="button" class="vs-link" data-br="karte" data-wert="'+esc(t.id)+'">'+(t.fertig?'Aufgabe erledigt':'Aufgabe im Planner öffnen')+'</button>':x.entschieden?'':'<button type="button" class="vs-link" data-br="aufgabe" data-k="'+esc(k0)+'">Als Aufgabe in den Planner</button>')+'</p></div>';
}
function punkt(x,{jetzt=false}={}){
  const k=x.r[0],auf=b.auf.has('p:'+k),[klasse,wort]=STAND[x.st]||STAND.beachten,wer=x.wer&&x.wer!=='buero'?B.WER[x.wer]:'',zeichen=x.entschieden==='nicht'?'Trifft nicht zu':x.entschieden?'Erledigt':wort;
  return '<li class="br-punkt '+(x.entschieden?'':klasse)+(h.gemeint===k?' ist-gemeint':'')+'" data-br-punkt="'+esc(k)+'"><button type="button" class="br-kopf" data-br="auf" data-k="'+esc(k)+'" aria-expanded="'+auf+'"><b>'+fest(x.t)+'</b>'+(zeichen?' <i class="vs-zeichen">'+zeichen+'</i>':'')+(neuerdings(x)?' <i class="vs-zeichen">neu</i>':'')+'<span>'+fest(x.h)+'</span>'+(jetzt&&x.sch?'<em>Nächster Schritt'+(wer?', '+esc(wer):'')+': '+fest(x.sch.replace(/[.]?$/,'.'))+'</em>':'')+'</button>'+(auf?innen(x):'')+'</li>';
}
/* Was ohne KI gerechnet ist (vorschriften-pruefen.js), in derselben Form wie die übrigen Punkte; aufgeklappt, was das Projekt dazu festhält, und die Stelle */
const AUS={gut:'eingehalten',schlecht:'widerspricht',offen:'offen'};
function ergebnis(e){
  const k='e:'+e.id,auf=b.auf.has('p:'+k),[klasse,wort]=STAND[AUS[e.stand]||'beachten'];
  return '<li class="br-punkt '+klasse+(h.gemeint===e.id?' ist-gemeint':'')+'" data-br-punkt="'+esc(k)+'" data-erg="'+esc(e.id)+'"><button type="button" class="br-kopf" data-br="auf" data-k="'+esc(k)+'" aria-expanded="'+auf+'"><b>'+esc(e.name)+(e.wert&&e.wert!=='offen'?': '+fest(e.wert):'')+'</b>'+(wort&&e.wert!==wort.toLowerCase()?' <i class="vs-zeichen">'+wort+'</i>':'')+(e.satz?'<span>'+fest(e.satz)+'</span>':'')+'</button>'+(auf||e.notiz?'<div class="br-innen">'+(e.notiz||'')+(auf?nachlesen(vereint(e.z),k):'')+'</div>':'')+'</li>';
}
const zeichneNeu=(li,k)=>{const e=k.startsWith('e:')?b.erg?.get(k.slice(2)):null,x=e?null:finde(k);if(!li?.isConnected||!e&&!x)return;li.outerHTML=e?ergebnis(e):punkt(x,{jetzt:!!li.closest('.br-jetzt')})};
const finde=k=>{const a=ansicht();return a&&[...a.jetzt,...a.gruppen.flatMap(g=>g.punkte),...a.spaeter.flatMap(g=>g.punkte),...a.bedingt,...a.erledigt].find(x=>x.r[0]===k)};

// ---------- Teile der Seite ----------
const MEHR=5;
function jetzt(a){
  if(!a?.jetzt.length)return '';const l=b.alle?a.jetzt:a.jetzt.slice(0,MEHR),rest=a.jetzt.length-l.length;
  return '<section class="br-jetzt"><h3>Jetzt klären</h3><ul class="br-liste">'+l.map(x=>punkt(x,{jetzt:true})).join('')+'</ul>'+(rest>0?'<button type="button" class="vs-link br-mehr" data-br="alle">'+zahl(rest,'weiterer Punkt','weitere Punkte')+'</button>':'')+'</section>';
}
/* Eine Frage nach der anderen: zuerst, was die Rechnung braucht, dann die, an der die meisten Regeln hängen. liste: [{k,fuer}] aus vorschriften-projekt.js */
const JA_NEIN=/^(?:Ist|Sind|Gibt|Hat|Haben|Wird|Werden|Liegt|Liegen|Steht|Stehen|Soll|Sollen|Kommt|Kommen|Bekommt|Bekommen|Führt|Führen|Bleibt|Bleiben|Grenzt|Grenzen|Darf|Dürfen|Kann|Können|Muss|Müssen|Gehört|Gehören|Gilt|Reicht|Reichen|Entsteht|Entstehen|Verläuft|Befindet|Befinden|Öffnet|Öffnen|Dient|Dienen|Nutzt|Nutzen|Erhält|Erhalten|Besteht|Bestehen)\b/u;
// Fragt das Office schon nach dem größten Raum für Veranstaltungen, wartet, was die KI zu Besuchern und Bestuhlung wissen will: Mit der Antwort liest sie den Bereich neu.
const UM_DEN_SAAL=/^(?:versammlung|technikpruefung)\//;
function fragenListe(liste){
  const da=new Set(liste.map(x=>x.k)),wartet=f=>f.a==='andere'&&da.has('saal')&&f.r.every(r=>UM_DEN_SAAL.test(r)),ki=(ansicht()?.fragen||[]).filter(f=>!da.has(f.a)&&!da.has('mengen.'+f.a)&&!wartet(f)).map(f=>f.a!=='andere'&&o.kannFragen(f.a)?{k:f.a,fuer:f.wv,wovon:true,anzahl:f.r.length}:{k:'br:'+f.k,f});
  return [...liste,...ki].filter(x=>!b.spaeter.has(x.k));
}
function eineFrage(x){
  const f=x.f,wozu=[f.wv.length?'Davon hängt ab: '+und(f.wv.slice(0,3).map(t=>t.replace(/\.$/,''))):zahl(f.r.length,'Regel hängt','Regeln hängen')+' davon ab',f.wo?'Steht '+(/^(?:im|in|am|auf|beim|bei|aus)\b/.test(f.wo)?'':'in: ')+f.wo.replace(/\.$/,''):'',f.ges?'In den Unterlagen hat das Office es nicht gefunden':''].filter(Boolean).join('. ');
  return '<li><b>'+esc(f.f)+'</b>'+(JA_NEIN.test(f.f)?'<div class="vs-wahl" role="group"><button type="button" data-br="antwort" data-k="'+esc(f.k)+'" data-wert="ja">ja</button><button type="button" data-br="antwort" data-k="'+esc(f.k)+'" data-wert="nein">nein</button></div>':'')+
    '<form class="vs-antwort br-antwort" data-vp-form="br" data-k="'+esc(f.k)+'"><input id="brAntwort" autocomplete="off" enterkeyhint="done" maxlength="280" aria-label="'+esc(f.f)+'"'+(JA_NEIN.test(f.f)?' placeholder="oder in Worten"':'')+'><button type="submit" class="btn btn-secondary">Übernehmen</button></form><small>'+esc(wozu)+'.</small></li>';
}
function fragen(liste){
  const l=fragenListe(liste);if(!l.length)return '';const x=l[0],t=x.f?eineFrage(x):o.eineFrage(x);if(!t)return '';
  return '<section class="vs-fragen br-fragen"><h3>'+(l.length===1?'Eine Frage bleibt':'Das fehlt noch: '+l.length+' Fragen, diese zuerst')+'</h3><ul>'+t+'</ul>'+(l.length>1?'<button type="button" class="vs-link" data-br="spaeter" data-k="'+esc(x.k)+'">Später, die nächste Frage</button>':'')+'</section>';
}
const klapp=(k,titel,n,inhalt,zeichen='')=>'<details class="br-gruppe" data-br-auf="'+k+'"'+(b.auf.has(k)?' open':'')+'><summary><span class="br-name"><b>'+esc(titel)+'</b> '+zeichen+'</span><span class="br-zahl">'+n+'</span></summary><div>'+inhalt+'</div></details>';
/* Je Bereich, was ohne KI gerechnet ist (mit dem, was das Projekt dazu festhält), dann die Punkte. ergebnisse: die Zeilen aus vorschriften-pruefen.js */
const BEREICH={klasse:'rettung',sonderbau:'rettung',vstaettv:'rettung',verfahren:'verfahren',statik:'verfahren',brandschutz:'verfahren'},bereichVon=e=>BEREICH[e.id]||B.PAKET_ZU.get(e.thema)||'rettung';
function gilt(a,ergebnisse){
  b.erg=new Map(ergebnisse.map(e=>[e.id,e]));  const je=new Map(B.PAKETE.map(p=>[p.id,[[],[]]]));for(const e of ergebnisse)je.get(bereichVon(e))[0].push(e);for(const g of a?.gruppen||[])je.get(g.id)[1].push(...g.punkte);
  const t=B.PAKETE.map(p=>{const [e,l]=je.get(p.id),n=e.length+l.length,offen=e.filter(x=>x.stand==='offen').length+l.filter(x=>x.st==='offen').length,nein=e.filter(x=>x.stand==='schlecht').length+l.filter(x=>x.st==='widerspricht').length;
    return n?klapp('g:'+p.id,p.name,n,'<ul class="br-liste">'+e.map(ergebnis).join('')+l.map(x=>punkt(x)).join('')+'</ul>',nein?'<i class="vs-zeichen ist-schlecht">'+zahl(nein,'Widerspruch','Widersprüche')+'</i>':offen?'<i class="vs-zeichen ist-achtung">'+offen+' offen</i>':''):''}).join('');
  return t?'<section class="br-teil"><h3>Das gilt für dieses Haus</h3>'+t+'</section>':'';
}
const PHASE={LPH3:'Bis zum Ende des Entwurfs',LPH4:'Im Bauantrag',LPH5:'In der Ausführungsplanung',LPH8:'Auf der Baustelle und danach'};
const spaeter=a=>a?.spaeter.length?'<section class="br-teil"><h3>Später</h3>'+a.spaeter.map(g=>klapp('s:'+g.phase,PHASE[g.phase]||g.phase,g.punkte.length,'<ul class="br-liste">'+g.punkte.map(x=>punkt(x)).join('')+'</ul>')).join('')+'</section>':'';
/* Was das Haus nicht betrifft: der Grund, darunter die Sätze. Ganze Paragrafen ohne eigenen Satz stehen mit ihrer Nummer da. */
function regelSatz(r){const z=B.regelVon(r,st.land);if(!z)return '';return '<li>'+(z.satz?fest(z.satz)+' ':'')+'<small>'+esc(ort(z))+'</small></li>'}
function rest(a){
  if(!a)return '';const w=a.bedingt.length?klapp('bedingt','Nur, wenn es dazu kommt',a.bedingt.length,B.PAKETE.map(p=>[p.name,a.bedingt.filter(x=>x.paket===p.id)]).filter(([,l])=>l.length).map(([name,l])=>'<h4>'+esc(name)+'</h4><ul class="br-liste">'+l.map(x=>punkt(x)).join('')+'</ul>').join('')):'',e=a.erledigt.length?klapp('erledigt','Erledigt und abgelegt',a.erledigt.length,'<ul class="br-liste">'+a.erledigt.map(x=>punkt(x)).join('')+'</ul>'):'';
  const n=a.nicht.length?klapp('nicht','Betrifft dieses Haus nicht',a.zahlen.nicht,a.nicht.map((x,i)=>'<details class="br-grund" data-br-auf="n:'+i+'"'+(b.auf.has('n:'+i)?' open':'')+'><summary><b>'+fest(x.grund.replace(/[.]?$/,'.'))+'</b><span>'+x.refs.length+'</span></summary>'+(b.auf.has('n:'+i)?'<ul>'+x.refs.map(regelSatz).join('')+'</ul>':'')+'</details>').join('')):'';
  return w+e+n;
}
const zeitpunkt=t=>{const d=new Date(t);return d.toLocaleDateString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric'})+', '+d.toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})};
/* Woran das Office gerade ist; danach, wie viel es gelesen hat */
function lauf(){
  if(!b.prueft||!b.vorab||!b.offen)return b.fehler?'<p class="vs-stand meta" role="status">'+esc(b.fehler)+'</p>':'';const n=b.vorab.pakete.length,fertig=b.erst?b.fertig:n-b.offen+b.fertig;
  return '<div class="br-lauf" data-br-lauf role="status"><p>'+(b.erst?'Das Office geht die '+b.vorab.anzahl.toLocaleString('de-DE')+' Regeln durch, die für dieses Haus gelten können. Das dauert ein paar Minuten; die Seite kann geschlossen werden.':'Das Office prüft neu, was sich geändert hat.')+' <span>'+fertig+' von '+n+' Bereichen</span></p><progress max="'+n+'" value="'+fertig+'"></progress></div>';
}
function bilanz(a){
  if(!a)return '';const z=a.zahlen,am=pakete().map(p=>s(p.am)).sort().at(-1),fehlen=(b.vorab?.pakete.length||0)-pakete().length;
  return '<p class="br-bilanz">'+zahl(z.alle,'Regel','Regeln')+(fehlen?', davon noch nicht alle gelesen':' gelesen')+': '+z.gilt.toLocaleString('de-DE')+' gelten hier'+(z.bedingt?', '+z.bedingt+' nur unter einer Bedingung':'')+(z.fraglich?', '+z.fraglich+(z.fraglich===1?' hängt':' hängen')+' an einer Antwort':'')+', '+z.nicht.toLocaleString('de-DE')+' betreffen das Haus nicht.'+(am?' Zuletzt geprüft am '+zeitpunkt(am)+'.':'')+'</p>';
}

// ---------- Eingaben ----------
async function entscheide(x,stand,bei=x.st){
  const vorher=new Map(x.r.map(r=>[r,b.entscheide.get(r)])),zeilen=x.r.map(regel=>({project_id:h.pid,haus:hausName(),regel,stand,bei})),hier=b;for(const z of zeilen)b.entscheide.set(z.regel,z);b.auf.delete('p:'+x.r[0]);o.zeichne();
  const {error}=await sb.from('office_baurecht_entscheide').upsert(zeilen,{onConflict:'project_id,haus,regel'}).select('regel');
  if(!error){
    // Was hier erledigt ist, steht auch nicht länger unter «Braucht Sie»; wieder geöffnet, trägt es das Office beim nächsten Durchgang nach.
    if(stand!=='offen'&&x.st==='widerspricht'){const f=await sb.from('office_projekt_fragen').update({status:'erledigt',antwort_quelle:'system'}).eq('project_id',h.pid).eq('schluessel',B.frageSchluessel(x)).eq('status','offen').select('id');if(f.error)console.warn('Frage',f.error.message)}
    return melde(stand==='offen'?'Wieder offen.':stand==='nicht'?'Abgelegt: trifft nicht zu.':'Erledigt.')}
  if(b!==hier)return;for(const [r,e] of vorher)e?b.entscheide.set(r,e):b.entscheide.delete(r);o.zeichne();melde('Nicht gespeichert. Das kann nur, wer im Projektteam ist.');
}
async function aufgabe(x){
  if(!ich)ich=(await sb.auth.getSession()).data?.session?.user?.id||'';const id=window.TBA_NETZ?.neueId?.()||crypto.randomUUID(),text=s(x.sch||x.t),titel=text.length>190?text.slice(0,188).replace(/\s+\S*$/,'')+' …':text;
  const {error}=await sb.from('isabella_tasks').insert({id,user_id:ich,project_id:h.pid,title:titel,notes:[x.sch?x.t+': '+x.h:x.h,'Grundlage: '+stellen(x).slice(0,6).map(([,z])=>ort(z)).join(', ')+'.','Aus: Baurecht.'].join('\n').slice(0,3900),work_status:'not_started',metadata:{source:'baurecht',baurecht:{haus:hausName(),regeln:x.r.slice(0,60)}}});
  if(error)return melde('Die Aufgabe ließ sich nicht anlegen.');for(const r of x.r)b.aufgaben.set(r,{id,fertig:false});o.zeichne();melde('Steht im Planner, noch ohne Namen und Datum.');
}
const karte=id=>{if(window.self!==window.top&&window.name!=='tba-werkzeug')window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'aufgabe',id},location.origin);else location.href='./app/#section=work&project='+encodeURIComponent(h.pid)+'&task='+encodeURIComponent(id)};
/* Eine Antwort gilt für die Regeln, die nach ihr fragen: Nur deren Bereiche liest das Office danach noch einmal. */
const merkwort=t=>{let n=5381;for(const c of s(t))n=(n*33^c.codePointAt(0))>>>0;return 'f'+n.toString(36)};
function antworte(k,text){
  const f=(ansicht()?.fragen||[]).find(x=>x.k===k),t=s(text).trim().slice(0,280);if(!f||!t)return;b.spaeter.add('br:'+k);
  return o.schreibe(x=>({...x,antworten:{...x.antworten,[merkwort(f.f)]:{frage:f.f,text:t,r:f.r.slice(0,80)}}})).then(()=>pruefe());
}
async function klick(k){
  const d=k.dataset,mit=()=>finde(d.k);
  if(d.br==='auf'){const p='p:'+d.k;b.auf.has(p)?b.auf.delete(p):b.auf.add(p);zeichneNeu(k.closest('[data-br-punkt]'),d.k);$('[data-br="auf"][data-k="'+CSS.escape(d.k)+'"]')?.focus({preventScroll:true});return}
  if(d.br==='wort'){const [p,v,x]=d.k.split('|'),li=k.closest('[data-br-punkt]');b.wort.has(d.k)?b.wort.delete(d.k):b.wort.add(d.k);await hole(new Map([[v,new Set([x])]]));zeichneNeu(li,p);$('[data-br="wort"][data-k="'+CSS.escape(d.k)+'"]')?.focus({preventScroll:true});return}
  if(d.br==='alle'){b.alle=true;return o.zeichne()}
  if(d.br==='spaeter'){b.spaeter.add(d.k);return o.zeichne()}
  if(d.br==='stand'){const x=mit();if(x)await entscheide(x,d.wert);return}
  if(d.br==='aufgabe'){const x=mit();if(x){k.disabled=true;await aufgabe(x)}return}
  if(d.br==='karte')return karte(d.wert);
  if(d.br==='antwort')return void antworte(d.k,d.wert);
}
const absenden=f=>{const t=f.querySelector('input');if(!t.value.trim())return t.focus();const w=t.value;t.blur();void antworte(f.dataset.k,w)};
/* Was aufgeklappt ist, bleibt es beim nächsten Zeichnen. Schon der Klick merkt es sich: «toggle» kommt erst danach, und zeichnet dazwischen etwas neu, wäre der Bereich wieder zu.
   Die Sätze unter einem Grund entstehen erst, wenn jemand sie sehen will. */
const gemerkt=(d,offen)=>{const k=s(d?.dataset?.brAuf);if(k&&!d.dataset.druck)offen?b.auf.add(k):b.auf.delete(k);return k};
root.addEventListener('click',e=>{const z=e.target.closest?.('summary');if(z)gemerkt(z.parentElement,!z.parentElement.open)});
root.addEventListener('toggle',e=>{const k=gemerkt(e.target,e.target.open);if(k.startsWith('n:')&&e.target.open&&!e.target.querySelector('ul')){const x=ansicht()?.nicht[Number(k.slice(2))];if(x)e.target.insertAdjacentHTML('beforeend','<ul>'+x.refs.map(regelSatz).join('')+'</ul>')}},true);
// Gedruckt stehen die Bereiche offen da; was das Haus nicht betrifft, bleibt eine Zeile.
addEventListener('beforeprint',()=>{for(const d of root.querySelectorAll('.br-teil .br-gruppe:not([open])')){d.dataset.druck='1';d.open=true}});
addEventListener('afterprint',()=>{for(const d of root.querySelectorAll('[data-druck]')){d.open=false;setTimeout(()=>delete d.dataset.druck,0)}});
/* Der erste Punkt zu einem Thema, wo immer er gerade steht. → das Element oder null */
function zeige(thema){
  const a=ansicht();if(!a)return null;const x=[...a.jetzt,...a.gruppen.flatMap(g=>g.punkte),...a.spaeter.flatMap(g=>g.punkte)].find(p=>p.r.some(r=>r.startsWith(thema+'/')));
  if(x&&a.jetzt.indexOf(x)>=MEHR&&!b.alle){b.alle=true;o.zeichne()}return x&&$('[data-br-punkt="'+CSS.escape(x.r[0])+'"]')||null;
}
const auf=k=>{b.auf.add(k)};
const satz=()=>{const t=ansicht()?.satz;return t?'<p class="br-satz">'+fest(t)+'</p>':''};
return {lade,pruefe,ansicht,satz,jetzt,fragen,gilt,spaeter,rest,klapp,lauf,bilanz,klick,absenden,zeige,auf,hat:()=>!!pakete().length};
};
