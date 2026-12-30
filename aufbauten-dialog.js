/* TBA Office · Aufbauten eines Projekts bearbeiten (23.12.2026, Claude): laden, sichern und der Dialog, in dem ein Aufbau aus Schichten entsteht,
   jede mit Dicke und auf Wunsch einem Produkt aus der Produktbibliothek. Wer hier ändert, ändert den Typ im ganzen Projekt; gesichert wird mit
   Revision, frühere Fassungen hält die Datenbank (office_aufbauten). Was ein Aufbau ist, steht in aufbauten-kern.js. window.TBA_AUFBAUTEN. */
(()=>{
'use strict';
const A=window.TBA_AUFBAUTEN_KERN,esc=A.esc,s=v=>v===undefined||v===null?'':String(v),el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstElementChild};
const FELDER='id,art,kuerzel,name,schichten,stand,notiz,archiviert,server_revision',zahl=t=>{const n=Number(s(t).replace(/\s|mm/g,'').replace(',','.'));return s(t).trim()&&Number.isFinite(n)?n:NaN},de=n=>Number.isFinite(n)?n.toLocaleString('de-DE',{maximumFractionDigits:1,useGrouping:false}):'';
const I=p=>'<svg class="ab-i" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>',PLUS=I('<path d="M12 5v14M5 12h14"/>'),HOCH=I('<path d="M12 19V5M6 11l6-6 6 6"/>'),WEG=I('<path d="M6 6l12 12M18 6 6 18"/>'),ZURUECK=I('<path d="M15 5l-7 7 7 7"/>'),SUCHE=I('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>');
const ordne=l=>[...l].sort((a,b)=>Object.keys(A.ARTEN).indexOf(a.art)-Object.keys(A.ARTEN).indexOf(b.art)||s(a.kuerzel).localeCompare(s(b.kuerzel),'de',{numeric:true}));

const veraltet=()=>Object.assign(Error('Diesen Aufbau hat inzwischen jemand geändert.'),{veraltet:true});
async function laden(sb,projekt){const {data,error}=await sb.from('office_aufbauten').select(FELDER).eq('project_id',projekt).order('kuerzel');if(error)throw Error(error.message);return ordne((data||[]).map(A.ausZeile))}
async function sichern(sb,projekt,t){
  const zeile={art:t.art,kuerzel:s(t.kuerzel).trim().replace(/^([A-ZÄÖÜ]+) ?(\d)/,'$1 $2'),name:s(t.name).trim(),stand:t.stand||'annahme',notiz:s(t.notiz).trim(),schichten:t.schichten.map(x=>({n:s(x.n).trim(),d:Number(x.d),...(x.produkt?{produkt:x.produkt,pn:s(x.pn).slice(0,200)}:{})}))};
  const sag=e=>{if(e.code==='23505')throw Error(zeile.kuerzel+' gibt es in diesem Projekt schon.');throw Error(e.message)};
  if(!t.eigen){const {data,error}=await sb.from('office_aufbauten').insert({...zeile,project_id:projekt}).select(FELDER).single();if(error)sag(error);return A.ausZeile(data)}
  const {data,error}=await sb.from('office_aufbauten').update(zeile).eq('id',t.id).eq('server_revision',t.rev).select(FELDER);if(error)sag(error);if(!data?.length){throw veraltet()}return A.ausZeile(data[0]);
}
async function archivieren(sb,t){const {data,error}=await sb.from('office_aufbauten').update({archiviert:true}).eq('id',t.id).eq('server_revision',t.rev).select(FELDER);if(error)throw Error(error.message);if(!data?.length)throw veraltet();return A.ausZeile(data[0])}

// Produkte: einmal geladen, solange die Seite offen ist
let produkte=null;const holeProdukte=sb=>produkte||(produkte=sb.from('office_produkte').select('id,name,hersteller,serie,kategorie,merkmale,farbe').eq('archiviert',false).order('name').limit(1000).then(({data,error})=>{if(error){produkte=null;throw Error(error.message)}return data||[]}));
const KAT={bodenbelag:'Bodenbelag',wandbelag:'Wandbelag',decke:'Decke',fassade:'Fassade',fenster_tueren:'Fenster und Türen',sanitaer:'Sanitär',spiegel:'Spiegel',heizkoerper:'Heizkörper',kamine:'Kamine und Öfen',beschlaege:'Beschläge',sonstiges:'Sonstiges'};

/* Suchen und wählen in der Produktbibliothek, in ein Element e. ab: die Abteilung, die oben steht; nimm(produkt) */
async function auswahl(e,{sb,ab='',wahl=null,nimm}){
  let suche='';e.innerHTML='<label class="ab-suche">'+SUCHE+'<input class="pb-input" data-suche type="search" placeholder="In der Produktbibliothek suchen" autocomplete="off"></label><div class="ab-produkte" data-liste><p class="ab-hinweis">Die Produkte werden geladen …</p></div>';const feld=e.querySelector('[data-suche]'),liste=e.querySelector('[data-liste]');let l=[];
  const zeig=()=>{const w=suche.toLocaleLowerCase('de').split(/\s+/).filter(Boolean),treffer=l.filter(p=>{const h=[p.name,p.hersteller,p.serie,KAT[p.kategorie]].join(' ').toLocaleLowerCase('de');return w.every(z=>h.includes(z))}).sort((a,b)=>(b.kategorie===ab)-(a.kategorie===ab)||s(a.name).localeCompare(s(b.name),'de')).slice(0,60);
    liste.innerHTML=treffer.length?treffer.map(p=>{const d=A.produktDicke(p);return '<button type="button" data-p="'+esc(p.id)+'"'+(p.id===wahl?' aria-current="true"':'')+'><b>'+esc(p.name)+'</b><small>'+[p.hersteller,KAT[p.kategorie],d?de(d)+' mm':''].filter(Boolean).map(esc).join(' · ')+'</small></button>'}).join(''):'<p class="ab-hinweis">'+(l.length?'Dazu gibt es in der Produktbibliothek nichts.':'Die Produktbibliothek ist noch leer.')+'</p>'};
  try{l=await holeProdukte(sb);if(!e.isConnected)return;zeig();feld.oninput=()=>{suche=feld.value;zeig()};if(matchMedia('(pointer:fine)').matches)feld.focus();liste.onclick=x=>{const b=x.target.closest('[data-p]');if(b)nimm(l.find(y=>y.id===b.dataset.p))}}
  catch(x){console.warn('Produkte',x);if(e.isConnected)liste.innerHTML='<p class="ab-hinweis">Die Produkte lassen sich gerade nicht laden.</p>'}
}
/* Ein Produkt für ein Bauteil oder einen Raum. o: {sb,titel,ab,wahl} → {id,n}, {ohne:true} oder null */
function produkt(o){
  const q=el('<dialog class="ab-dialog" aria-label="Produkt wählen"><header><h2>'+esc(o.titel)+'</h2><button type="button" class="ab-knopf" data-zu aria-label="Schließen">'+WEG+'</button></header>'+(o.wahl?'<button type="button" class="ab-neu" data-ohne>'+WEG+'Ohne Produkt</button>':'')+'<div data-auswahl></div></dialog>');let w=null;
  q.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('zu' in b.dataset)q.close();if('ohne' in b.dataset){w={ohne:true};q.close()}});document.body.append(q);q.showModal();void auswahl(q.querySelector('[data-auswahl]'),{...o,nimm:p=>{w={id:p.id,n:A.produktName(p),f:p.farbe||''};q.close()}});
  return new Promise(ok=>q.addEventListener('close',()=>{q.remove();ok(w)}));
}
/* Was in einer Skizze an Produkten steckt, als Vorschlag in das Projekt. Nur die Auswahl: Mengen und Räume stehen in der Kostenberechnung, hier nur
   als Hinweis in der Notiz. Was im Projekt schon steht, bleibt, wie es ist, auch wenn es verworfen wurde.
   l: [{id,n,menge,einheit,wo:[…]}] → {neu,da,verworfen} */
async function insProjekt(sb,projekt,l,titel){
  const da=await sb.from('office_produkt_verwendungen').select('id,produkt_id,status').eq('projekt_id',projekt).limit(2000);if(da.error)throw Error(da.error.message);const r={neu:0,da:0,verworfen:0},gesehen=new Set();
  for(const p of l){if(gesehen.has(p.id))continue;gesehen.add(p.id);const z=(da.data||[]).filter(x=>x.produkt_id===p.id);if(z.length){r[z.every(x=>x.status==='verworfen')?'verworfen':'da']++;continue}
    const notiz=('Aus der Skizze «'+titel+'»: '+p.wo.join(', ')+', rund '+(p.einheit==='St'?p.menge+' Stück':Math.round(p.menge).toLocaleString('de-DE')+' m²')+'.').slice(0,1000),q=await sb.from('office_produkt_verwendungen').insert({produkt_id:p.id,projekt_id:projekt,notiz}).select('id');if(q.error)throw Error(q.error.message);r.neu++}
  return r;
}

/* o: {sb, projekt (Kennung), von (ein Aufbau des Projekts oder eine Vorlage) oder art, liste (die Aufbauten des Projekts), bestand (Text: wo er schon steht)}
   → der gesicherte Aufbau, der archivierte, oder null */
function dialog(o){
  const von=o.von||null,neu=!von?.eigen,t={...(von?{id:von.id,eigen:von.eigen,rev:von.rev}:{}),art:von?.art||o.art||'aussenwand',kuerzel:neu?A.naechstes(von?.art||o.art||'aussenwand',o.liste):von.kuerzel,name:von?.name||'',stand:von?.stand||'annahme',notiz:von?.notiz||'',schichten:(von?.schichten||[{n:'',d:0}]).map(x=>({...x}))},art=A.ARTEN[t.art];
  const q=el('<dialog class="ab-dialog" aria-label="Aufbau"></dialog>');let ergebnis=null,seite='schichten',wofuer=-1,geaendert=false,laeuft=false;
  const seiten=art.seiten,datei='ab-namen-'+Math.random().toString(36).slice(2,8);
  const bild=()=>{const mm=A.dicke(t)*1000||1,liegt=t.art==='decke'||t.art==='dach';return '<span>'+seiten[0]+'</span>'+A.schnitt(t,liegt?{weit:mm,lang:Math.max(60,Math.min(190,mm*.4)),breit:520}:{weit:mm,lang:Math.max(120,Math.min(520,mm*1.05)),breit:86})+'<span>'+seiten[1]+'</span><output>'+A.cm(t)+'</output>'};
  const zeile=(x,i)=>'<li data-i="'+i+'"><div class="ab-zeile"><b>'+(i+1)+'</b><input class="pb-input" data-n list="'+datei+'" value="'+esc(x.n)+'" maxlength="160" autocomplete="off" aria-label="Schicht '+(i+1)+'" placeholder="Schicht"><label><input class="pb-input" data-d inputmode="decimal" value="'+esc(de(Number(x.d)))+'" autocomplete="off" aria-label="Dicke der Schicht '+(i+1)+' in Millimetern"><i>mm</i></label><button type="button" data-hoch aria-label="Schicht '+(i+1)+' nach vorn"'+(i?'':' disabled')+'>'+HOCH+'</button><button type="button" data-weg aria-label="Schicht '+(i+1)+' löschen">'+WEG+'</button></div>'+(x.produkt?'<p class="ab-produkt"><button type="button" data-produkt>'+esc(x.pn||'Produkt')+'</button><button type="button" data-ohne aria-label="Produkt entfernen">'+WEG+'</button></p>':'<p class="ab-produkt"><button type="button" data-produkt class="leer">Produkt wählen</button></p>')+'</li>';
  function schichtenSeite(){
    q.innerHTML='<header><h2>'+art.name+'</h2><button type="button" class="ab-knopf" data-zu aria-label="Schließen">'+WEG+'</button></header><div class="ab-kopf"><label><span>Kürzel</span><input class="pb-input" data-f="kuerzel" value="'+esc(t.kuerzel)+'" maxlength="9" autocomplete="off"></label><label><span>Name</span><input class="pb-input" data-f="name" value="'+esc(t.name)+'" maxlength="160" autocomplete="off" placeholder="Zum Beispiel Ziegel, verputzt"></label></div><figure class="ab-bild'+(t.art==='decke'||t.art==='dach'?' liegt':'')+'">'+bild()+'</figure><ol class="ab-schichten">'+t.schichten.map(zeile).join('')+'</ol><button type="button" class="ab-neu" data-neu>'+PLUS+'Schicht</button><datalist id="'+datei+'">'+A.SCHICHTEN.map(([n])=>'<option value="'+esc(n)+'">').join('')+'</datalist><fieldset class="ab-stand"><legend>Stand</legend>'+Object.entries(A.STAND).map(([k,n])=>'<label><input type="radio" name="stand" value="'+k+'" '+(t.stand===k?'checked':'')+'><span>'+n+'</span></label>').join('')+'</fieldset><p class="ab-hinweis">'+(neu?'Gilt im ganzen Projekt, sobald er gesichert ist.':'Eine Änderung gilt überall, wo '+esc(von.kuerzel)+' im Projekt gezeichnet ist'+(o.bestand?', '+esc(o.bestand):'')+'.')+' Die Aufbauten bemisst die Bauphysik.</p><p class="ab-fehler" role="alert" hidden></p><footer><button type="button" class="btn btn-primary" data-sichern>Sichern</button><button type="button" class="btn btn-quiet" data-zu>Abbrechen</button>'+(neu?'':'<button type="button" class="btn btn-quiet ab-archiv" data-archiv>Archivieren</button>')+'</footer>';
  }
  async function produktSeite(){
    const x=t.schichten[wofuer];q.innerHTML='<header><button type="button" class="ab-knopf" data-zurueck aria-label="Zurück zu den Schichten">'+ZURUECK+'</button><h2>'+esc(x.n||'Schicht '+(wofuer+1))+'</h2></header><div data-auswahl></div>';
    auswahl(q.querySelector('[data-auswahl]'),{sb:o.sb,ab:A.abteilung(x.n,t.art),wahl:x.produkt,nimm:p=>{const d=A.produktDicke(p);x.produkt=p.id;x.pn=A.produktName(p);const andere=d&&Math.abs(d-Number(x.d))>.05;if(andere)x.d=d;anders();zurueck();if(andere)sage(de(d)+' mm aus dem Produkt übernommen.',true)}});
  }
  const zurueck=()=>{seite='schichten';schichtenSeite()},sage=(m,gut=false,knopf='')=>{const e=q.querySelector('.ab-fehler');if(!e)return;e.textContent=m;if(knopf){const k=el('<button type="button" data-meine></button>');k.textContent=knopf;e.append(' ',k)}e.hidden=!m;e.classList.toggle('gut',gut)},frisch=()=>{q.querySelector('.ab-bild').innerHTML=bild()},liste=i=>{q.querySelector('.ab-schichten').innerHTML=t.schichten.map(zeile).join('');frisch();if(i!==undefined)q.querySelector('[data-i="'+i+'"] [data-n]')?.focus()};
  q.addEventListener('input',e=>{const x=e.target,li=x.closest('[data-i]');if(x.name==='stand'){t.stand=x.value;anders();return}if(x.dataset.f){t[x.dataset.f]=x.dataset.f==='kuerzel'?A.kuerzel(x.value):x.value;anders();return}if(!li)return;const y=t.schichten[+li.dataset.i];anders();
    if('n' in x.dataset){y.n=x.value;const v=A.SCHICHTEN.find(([n])=>n===x.value);if(v&&!(Number(y.d)>0)){y.d=v[1];li.querySelector('[data-d]').value=de(v[1])}frisch()}else if('d' in x.dataset){const n=zahl(x.value);y.d=Number.isFinite(n)&&n>=0?n:0;frisch()}});
  q.addEventListener('change',e=>{if(e.target.dataset.f==='kuerzel')e.target.value=t.kuerzel});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest?.('[data-i]')&&e.target.tagName==='INPUT'){e.preventDefault();const i=+e.target.closest('[data-i]').dataset.i;if(i===t.schichten.length-1&&s(t.schichten[i].n).trim()){t.schichten.push({n:'',d:0});liste(i+1)}else q.querySelector('[data-i="'+(i+1)+'"] [data-n]')?.focus()}});
  q.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||laeuft)return;const d=b.dataset,i=+b.closest('[data-i]')?.dataset.i;
    if('zu' in d)return schliesse();if('zurueck' in d)return zurueck();if('neu' in d){t.schichten.push({n:'',d:0});anders();return liste(t.schichten.length-1)}if('weg' in d){t.schichten.splice(i,1);anders();return liste()}if('hoch' in d){t.schichten.splice(i-1,0,...t.schichten.splice(i,1));anders();return liste()}
    if('ohne' in d){delete t.schichten[i].produkt;delete t.schichten[i].pn;anders();return liste()}if('produkt' in d){wofuer=i;seite='produkt';return void produktSeite()}
    if('sichern' in d){const f=A.fehlt(t,o.liste);if(f)return sage(f);laeuft=true;b.disabled=true;sage('');try{ergebnis=await sichern(o.sb,o.projekt,t);geaendert=false;q.close()}catch(x){console.warn('Aufbau',x);if(x.veraltet)await neuerStand();else sage(x.message)}finally{laeuft=false;if(b.isConnected)b.disabled=false}}
    if('archiv' in d){if(b.dataset.sicher!=='1'){b.dataset.sicher='1';b.textContent='Wirklich archivieren?';return}laeuft=true;try{ergebnis=await archivieren(o.sb,t);geaendert=false;q.close()}catch(x){console.warn('Aufbau',x);if(x.veraltet)await neuerStand();else sage(x.message)}finally{laeuft=false}}
    if('meine' in d&&meine){Object.assign(t,meine);meine=null;anders();schichtenSeite();sage('Ihre Fassung steht wieder da. «Sichern» ersetzt damit den Stand von eben.',true)}});
  // War jemand schneller, steht danach dessen Stand da; die eigene Fassung lässt sich mit einem Tippen wieder einsetzen.
  let meine=null;
  async function neuerStand(){
    ergebnis={veraltet:true};let da=null;try{const {data,error}=await o.sb.from('office_aufbauten').select(FELDER).eq('id',t.id).limit(1);if(error)throw Error(error.message);da=data?.[0]?A.ausZeile(data[0]):null}catch(x){console.warn('Aufbau',x);return sage('Diesen Aufbau hat inzwischen jemand geändert. Sein Stand lässt sich gerade nicht holen; bitte noch einmal sichern.')}
    if(!da||da.archiviert)return sage('Diesen Aufbau hat inzwischen jemand archiviert.');
    meine={kuerzel:t.kuerzel,name:t.name,stand:t.stand,notiz:t.notiz,schichten:t.schichten};Object.assign(t,{rev:da.rev,kuerzel:da.kuerzel,name:da.name,stand:da.stand,notiz:da.notiz||'',schichten:da.schichten.map(x=>({...x}))});geaendert=false;schichtenSeite();
    sage('Diesen Aufbau hat inzwischen jemand geändert. Hier steht jetzt dieser Stand.',false,'Meine Fassung wieder einsetzen');
  }
  // Ein halb fertiger Aufbau geht nicht mit einem versehentlichen Tippen verloren; nach jeder weiteren Änderung fragt es neu.
  const anders=()=>{geaendert=true;if(gefragt){gefragt=false;sage('')}};
  let gefragt=false;function schliesse(){if(geaendert&&!gefragt){gefragt=true;if(seite!=='schichten')zurueck();sage('Noch nicht gesichert. Noch einmal schließen verwirft die Änderung.');return}q.close()}
  q.addEventListener('cancel',e=>{e.preventDefault();if(seite==='produkt')zurueck();else schliesse()});
  schichtenSeite();document.body.append(q);q.showModal();return new Promise(ok=>q.addEventListener('close',()=>{q.remove();ok(ergebnis)}));
}
window.TBA_AUFBAUTEN=Object.freeze({laden,sichern,archivieren,dialog,produkt,insProjekt,ordne,vergissProdukte:()=>{produkte=null}});
})();
