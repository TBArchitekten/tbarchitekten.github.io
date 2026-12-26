/* TBA Office · Vorschriften, die Ansichten «Prüfen» und «Zahlen» (25.12.2026, Claude). Prüfen: links die Angaben zum Haus, rechts, was daraus folgt, jede
   Aussage mit ihrer Fundstelle; darunter einzelne Maße und Fristen. In einem Projekt steht dort zuerst, was das Office über das Haus schon weiß
   (vorschriften-projekt.js); mit genannten Maßen (?pruefen=hoehe:…) bleibt es das Formular zum Durchspielen. Zahlen: dieselben Regeln in allen Ländern, deren
   Bauordnung das Office im Wortlaut hat. Gerechnet wird in vorschriften-pruefen.js, die Zahlen stehen in vorschriften-werte.js.
     ?pruefen=1 | neu | hoehe:9.8,wohnungen:8,plan:ja     &zu=aufzug  springt zu einem Thema     ?laender=zahlen */
window.TBA_VORSCHRIFTEN_HAUS=function(o){
'use strict';
const {st,sb,K,L,P,root,esc,s,hole,heute,merk,merke,NAMEN,wortlaut,wahr}=o,$=q=>root.querySelector(q);
const EINHEIT={hoehe:'m',bruestung:'m',bauhoehe:'m',weit:'m',groesste:'m² BGF',summe:'m² BGF',geschoss:'m² BGF',garage:'m²',gastraum:'m²',saal:'m²'};
/* [Schlüssel, Frage, Art, Hilfe]. Was immer dasteht, was dazukommt, sobald das Ergebnis davon abhängt, und was selten zählt. */
const IMMER=[['nutzung','Nutzung','wahl'],['hoehe','Oberster Fußboden über dem Gelände','zahl','Das höchste Geschoss, in dem ein Aufenthaltsraum möglich ist; das Gelände im Mittel.'],['geschosse','Oberirdische Geschosse','zahl'],['wohnungen','Wohnungen','zahl'],['einheiten','Nutzungseinheiten','zahl'],['groesste','Größte Einheit','zahl','Ohne Keller.'],['plan','Bebauungsplan eingehalten','wahl']];
const BEDARF=[['summe','Alle Einheiten zusammen','zahl','Ohne Keller.'],['frei','Steht frei','jn'],['menge','','zahl'],['gastraum','Gasträume zusammen','zahl'],['saal','Größter Raum für Veranstaltungen','zahl','Auch ein Ausstellungsraum oder ein Café, wenn dort Veranstaltungen sind.'],['bruestung','Oberste Brüstung über dem Gelände','zahl','Das Fenster im obersten Geschoss, an das die Feuerwehr eine Leiter stellt.'],['geschoss','Größtes Geschoss','zahl']];
const SELTEN=[['dazu','Außerdem im Haus','wahl'],['geschoss','Größtes Geschoss','zahl'],['garage','Garage, Nutzfläche','zahl'],['weit','Entferntester Teil des Hauses zur Straße','zahl'],['gebiet','Baugebiet','wahl'],['gross','Gemeinde über 250 000 Einwohner','jn'],['bauhoehe','Höhe der ganzen Anlage','zahl'],['tag','Tag des Bauantrags','tag']];
const NAMEN_FELD=new Map([...IMMER,...BEDARF,...SELTEN].map(f=>[f[0],f]));
const WAHL={nutzung:P.NUTZUNG,plan:[['','noch offen'],...P.PLAN],dazu:[['','nichts weiter'],...P.NUTZUNG.filter(([k])=>P.MENGE[k]&&k!=='versammlung')],gebiet:P.GEBIETE};
const h={pid:null,werte:{},studie:null,eigen:{},gelesen:null,quelle:null,wahl:null,haus:0,mess:{},frist:{},auf:new Set(),unklar:[],mehr:{},phase:'',gemeint:''};

// ---------- Woher die Angaben kommen ----------
const sauber=w=>{const a={};for(const [k] of P.FELDER){const v=w?.[k];if(v===undefined||v===null||v==='')continue;a[k]=v}if(/^\d{4}-\d{2}-\d{2}$/.test(s(w?.tag)))a.tag=w.tag;for(const k of ['nutzungen','mengen','unten'])if(w?.[k])a[k]=w[k];return a};
const studienName=()=>{const n=s(h.studie?.masse?.name).trim();return !n?'Machbarkeit':/^machbarkeit/i.test(n)?n:'Machbarkeit «'+n+'»'};
const gleich=(a,b)=>{const x=P.angaben(a||{}),y=P.angaben(b||{});return P.FELDER.every(([k])=>x[k]===y[k])};
const ausStudie=i=>h.studie?sauber(P.ausStudie(h.studie.masse,i)):{};
/* angabe: die Zeile «haus» des Projekts (was jemand eingetragen hat); studie: {id, titel, masse} der jüngsten Machbarkeit; mehr: {gelesen, ort, aufgabe, baurecht,
   phase} aus den anderen Angaben und dem Terminplan. Wie sie zusammenkommen, steht in P.vomProjekt. Ohne Projekt zählt, was dieses Gerät sich gemerkt hat. */
function nimm(pid,angabe,studie,mehr={}){
  Object.assign(h,{mehr:mehr||{},modell:mehr?.modell||null,phase:s(mehr?.phase),pid:pid||null,studie:studie?.masse?.haeuser?.length?studie:null,eigen:angabe?.wert||{},gelesen:mehr?.gelesen||null,wahl:null,quelle:null,haus:P.strengstes(studie?.masse),mess:{},frist:{},unklar:[]});h.auf.clear();zeilen.clear();
  if(!pid){h.werte=sauber(merk().haus||{});return}
  // Welches von mehreren Häusern dieses Gerät zuletzt gezeigt hat
  const name=s(merk().je?.[pid]?.gewaehlt);wieder();if(name){const i=h.quelle.haeuser.findIndex(x=>x.name===name);if(i>=0&&i!==h.quelle.i){h.wahl=i;wieder()}}
}
const wieder=()=>{h.quelle=P.vomProjekt({haus:h.eigen,modell:h.modell,gelesen:h.gelesen,studie:h.studie,aufgabe:h.mehr.aufgabe,baurecht:h.mehr.baurecht},h.wahl);h.haus=h.quelle.i;h.werte={...h.quelle.werte}};
const merkeHier=()=>{if(!h.pid)merke({haus:h.werte})};
const lage=()=>({land:st.land,tag:h.werte.tag||heute(),heute:heute(),teile:st.teile,koepfe:st.kopf,angaben:h.werte});
const kann=()=>P.LAENDER.includes(st.land)&&st.kopf.has(K.BAUORDNUNG[st.land]);
/* Die Gebäudeklasse, wenn sie nach den Angaben feststeht */
function klasse(){if(!kann())return 0;const k=P.klasse(P.angaben(h.werte),P.buch({land:st.land,tag:heute()}));return k&&k.von===k.bis&&P.angaben(h.werte).hoehe!==null?k.von:0}

// ---------- Prüfen ----------
const ort=z=>{const v=st.kopf.get(z.v),x=st.teile.get(z.v+' '+z.s);return v?K.kurz(v,x||{nr:(v.einheit==='Art.'?'Art. ':v.einheit==='Nr.'?'Nr. ':'§ ')+z.s},z.a)+' '+v.kuerzel:''};
// Dieselbe Stelle nur einmal, mit allen Ankern: Sie sind im Wortlaut markiert.
const vereint=l=>{const m=new Map();for(const z of l){const k=[z.v,z.s,z.a].join('|');if(!st.kopf.has(z.v))continue;if(m.has(k))m.get(k).anker=[...new Set([...m.get(k).anker,...z.anker])];else m.set(k,{...z,anker:[...z.anker]})}return [...m]};
const STAND={gut:['ist-gut','eingehalten'],schlecht:['ist-schlecht','nicht eingehalten'],offen:['ist-offen','offen'],nein:['ist-nein',''],ja:['ist-ja',''],ist:['ist-fest','']};
/* Eine Zeile: was, das Ergebnis mit seinem Grund, die Fundstellen. Eine Fundstelle öffnet den Wortlaut darunter. zeilen: wie eine einzelne neu gezeichnet wird */
const zeilen=new Map();
// Zahl und Einheit bleiben in einer Zeile
const fest=x=>esc(x).replace(/(\d) (?=\d{3}(?!\d))/g,'$1\u00a0').replace(/(\d) (?=(?:m²|m|cm|%|H|°)(?![A-Za-zÄÖÜäöüß]))/g,'$1\u00a0');
function zeile(e,id){
  zeilen.set(id,()=>zeile(e,id));const l=vereint(e.z),auf=k=>h.auf.has(id+'|'+k);
  return '<li class="'+STAND[e.stand][0]+(h.gemeint&&h.gemeint===id?' ist-gemeint':'')+'" data-erg="'+esc(id)+'">'+(e.name?'<span class="vs-was">'+esc(e.name)+'</span>':'')+(e.wert||e.satz?'<div class="vs-ist">'+(e.wert?'<b>'+fest(e.wert)+'</b>':'')+(STAND[e.stand][1]&&e.wert!==STAND[e.stand][1]?'<i class="vs-zeichen">'+STAND[e.stand][1]+'</i>':'')+(e.satz?'<p>'+fest(e.satz)+'</p>':'')+(e.notiz||'')+'</div>':'')+
    '<span class="vs-wo">'+l.map(([k,z])=>'<button type="button" class="vs-link" data-beleg="'+esc(k)+'" aria-expanded="'+auf(k)+'">'+esc(ort(z))+'</button>').join('')+'</span>'+l.filter(([k])=>auf(k)).map(([,z])=>'<div class="vs-beleg">'+wortlaut(z)+'</div>').join('')+'</li>';
}

/* Welche Felder stehen: die festen, die das Ergebnis gerade braucht, und die schon einen Wert haben. */
function felder(r){
  const w=h.werte,a=P.angaben(w),braucht=new Set((r?.ergebnisse||[]).flatMap(e=>e.fehlt)),wohnen=a.nutzung==='wohnen',nurWohnen=wohnen&&!a.dazu,g=P.buch(lage())('klasse')?.zahlen||{klein:7,mittel:13};
  const da=k=>w[k]!==undefined&&w[k]!=='',l=IMMER.filter(([k])=>k==='wohnungen'?wohnen||da(k):k==='einheiten'?!nurWohnen:true);
  const zahl=P.zaehlt(a.dazu||a.nutzung,P.buch(lage()));if(zahl)l.splice(1,0,['menge',zahl[0],'zahl']);
  const mehr=BEDARF.filter(([k])=>k!=='menge'&&(k==='geschoss'?wohnen&&braucht.has(k):braucht.has(k)||da(k))&&!(k==='summe'&&a.hoehe>g.klein&&nurWohnen)&&!(k==='frei'&&a.hoehe>g.klein));
  const selten=SELTEN.filter(([k])=>k==='gross'?st.land==='BY':k==='geschoss'?!wohnen:k==='dazu'?wohnen:true);
  return {vorn:[...l.slice(0,-1),...mehr,l[l.length-1]],selten,offen:selten.some(([k])=>da(k)&&!['gebiet','gross','bauhoehe'].includes(k)&&!(k==='geschoss'&&wohnen))};
}
const feld=([k,name,art,hilfe])=>{
  const v=h.werte[k],id='vsH-'+k,wert=v===undefined||v===null?'':typeof v==='number'?s(v).replace('.',','):s(v),e=k==='menge'?P.MENGE[h.werte.dazu||h.werte.nutzung]?.[1]:EINHEIT[k];
  const ein=art==='wahl'?'<select id="'+id+'" data-haus="'+k+'">'+WAHL[k].map(([x,n])=>'<option value="'+x+'"'+(x===(wert||(k==='nutzung'?'wohnen':''))?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>':
    art==='jn'?'<select id="'+id+'" data-haus="'+k+'">'+[['','noch offen'],['ja','ja'],['nein','nein']].map(([x,n])=>'<option value="'+x+'"'+(x===(v===true?'ja':v===false?'nein':wert)?' selected':'')+'>'+n+'</option>').join('')+'</select>':
    art==='tag'?'<input id="'+id+'" type="date" data-haus="'+k+'" value="'+esc(wert)+'">':'<span class="vs-mass"><input id="'+id+'" data-haus="'+k+'" inputmode="decimal" autocomplete="off" value="'+esc(wert)+'"'+(hilfe?' aria-describedby="'+id+'-h"':'')+'>'+(e?'<i>'+e+'</i>':'')+'</span>';
  return '<div class="vs-feld" data-feld="'+k+'"><label for="'+id+'">'+esc(name)+'</label>'+ein+(hilfe?'<small id="'+id+'-h">'+esc(hilfe)+'</small>':'')+'</div>';
};
/* Oben, woher die Maße kommen, wenn das Projekt eine Machbarkeit hat; unten, was mit ihnen geschieht. */
function studie(){
  const l=h.studie?.masse?.haeuser||[];if(!l.length)return '';const da=gleich(h.werte,ausStudie(h.haus)),name=(x,i)=>esc(s(x.name)||'Haus '+(i+1));
  return '<label class="vs-studie" data-feld="studie"><span>Maße aus: '+esc(studienName())+'</span>'+(l.length===1&&da?'<b>'+name(l[0],0)+'</b>':'<select data-studie>'+(da?'':'<option value="">Maße übernehmen …</option>')+l.map((x,i)=>'<option value="'+i+'"'+(da&&i===h.haus?' selected':'')+'>'+name(x,i)+'</option>').join('')+'</select>')+'</label>';
}
function ende(){
  const weg=Object.keys(h.werte).length?'<button type="button" class="vs-link" data-leeren>Angaben löschen</button>':'';if(!h.pid)return weg?'<div class="vs-ende" data-feld="ende">'+weg+'</div>':'';
  return '<div class="vs-ende" data-feld="ende"><p class="meta">Das ändert am Projekt nichts.</p>'+(abweichend().length?'<button type="button" class="btn btn-secondary" data-ins-projekt>Ins Projekt übernehmen</button>':'')+'<button type="button" class="vs-link" data-pruefen="1">Zurück zum Haus</button>'+weg+'</div>';
}
/* Was hier anders steht als im Projekt */
const abweichend=()=>{const a=P.angaben(h.werte),b=P.angaben(h.quelle?.werte||{});return [...P.FELDER.map(([k])=>k),'tag'].filter(k=>h.werte[k]!==undefined&&h.werte[k]!==''&&(k==='tag'?h.werte.tag!==h.quelle?.werte.tag:a[k]!==b[k]))};
/* Dasselbe in Worten, geschrieben oder diktiert. Darunter steht beim Tippen, was erkannt ist; mit der Eingabetaste kommt es in die Felder.
   Das Feld bleibt immer stehen: Verschwände es, rutschten die anderen unter dem Klick weg. */
const WORTE='Geschrieben oder diktiert, zum Beispiel: 4 Geschosse, 8 Wohnungen, oberster Fußboden 9,60 m.',erkannt=r=>Object.keys(r.werte).length?(P.inWorten(r.werte)||'Wohnen')+'.'+(r.unklar.length?' '+r.unklar.join(' '):''):r.unklar.join(' ');
const worte=()=>'<div class="vs-worte" data-feld="worte"><label for="vsH-worte">In Worten</label><input id="vsH-worte" data-worte autocomplete="off" enterkeyhint="done" aria-describedby="vsH-worte-h"><small id="vsH-worte-h" aria-live="polite">'+esc(h.unklar.join(' ')||WORTE)+'</small></div>';
function ausWorten(t){
  const r=P.ausWorten(t.value);if(!Object.keys(r.werte).length&&!r.hinweise.some(x=>x.startsWith('«')))return o.melde('Darin steht kein Maß, das zum Haus gehört.');
  // Eine andere Nutzung bringt ihre eigene Menge mit; was zur alten gehörte, gilt nicht mehr.
  const w={...h.werte},n=r.werte;if(n.nutzung&&n.nutzung!=='wohnen'){delete w.dazu;delete w.wohnungen;delete w.menge}else if(n.dazu||n.nutzung&&(w.nutzung||'wohnen')!=='wohnen')delete w.menge;
  h.werte=sauber({...w,...n});h.unklar=h.werte.plan?r.hinweise.filter(x=>!ERLEDIGT.plan.test(x)):r.hinweise;t.value='';t.blur();neu();
  if(P.angaben(h.werte).hoehe===null)return $('#vsH-hoehe')?.focus();const e=$('[data-ergebnisse] h2');if(e.getBoundingClientRect().top>innerHeight*.6)e.scrollIntoView({block:'start',behavior:'smooth'});
}
const formular=r=>{const f=felder(r);return studie()+worte()+f.vorn.map(feld).join('')+'<details class="vs-selten" data-feld="selten"'+(f.offen?' open':'')+'><summary>Weitere Angaben</summary>'+f.selten.map(feld).join('')+'</details>'+ende()};
/* Die Überschrift ist die Antwort: Gebäudeklasse, Sonderbau, Verfahren und was am meisten kostet. */
function fazit(r){
  const e=Object.fromEntries(r.ergebnisse.map(x=>[x.id,x])),l=[];
  if(e.sonderbau?.stand==='ja')l.push('Sonderbau');else if(e.sonderbau?.stand==='nein')l.push('Kein Sonderbau');
  if(e.verfahren&&e.verfahren.wert!=='offen')l.push(e.verfahren.wert);
  if(e.vstaettv?.stand==='ja')l.push('Die '+e.vstaettv.name+' gilt');
  if(e.leiter?.stand==='ja')l.push('Zweiter Rettungsweg: '+e.leiter.wert);
  if(e.aufzug?.stand==='ja')l.push('Aufzug '+e.aufzug.wert);else if(e.aufzug?.stand==='nein')l.push('Kein Aufzug nötig');
  return l.length?l.join('. ')+'.':'';
}
/* Was noch fehlt: jede Angabe, wofür sie gebraucht wird und wo sie steht. Vor der Höhe sind es die, mit denen es beginnt, danach nur, wovon ein Ergebnis abhängt. */
const STEHT={hoehe:'im Schnitt',geschosse:'im Schnitt',wohnungen:'in den Grundrissen',einheiten:'in den Grundrissen',groesste:'in den Grundrissen',summe:'in der Flächenberechnung',geschoss:'in der Flächenberechnung',frei:'im Lageplan',menge:'in den Grundrissen',gastraum:'in den Grundrissen',saal:'in den Grundrissen',bruestung:'in den Ansichten'};
const WOFUER={hoehe:['Gebäudeklasse','Rettungswege','Aufzug'],geschosse:['Treppenraum','Aufzug'],wohnungen:['Barrierefreiheit','Stellplätze'],einheiten:['Gebäudeklasse'],groesste:['Gebäudeklasse'],menge:['Sonderbau'],plan:['Verfahren']};
const feldName=k=>k==='menge'?P.zaehlt(h.werte.dazu||h.werte.nutzung||'wohnen',P.buch(lage()))?.[0]||'Zahl zur Nutzung':NAMEN_FELD.get(k)?.[1]||k;
function fehlend(r){
  const a=r.angaben,leer=k=>h.werte[k]===undefined||h.werte[k]==='',vorHoehe=a.hoehe===null;
  const l=vorHoehe?['hoehe','geschosse',a.nutzung==='wohnen'?'wohnungen':'einheiten',...(FRAGT_MENGE(a)?['menge']:[]),'groesste','plan'].filter(leer):[...new Set(r.ergebnisse.flatMap(e=>e.fehlt))];
  return l.map(k=>({k,name:feldName(k),fuer:vorHoehe?WOFUER[k]:[...new Set(r.ergebnisse.filter(e=>e.fehlt.includes(k)).map(e=>e.name))],steht:STEHT[k]||''}));
}
const FRAGT_MENGE=a=>!!P.zaehlt(a.dazu||a.nutzung,P.buch(lage())),ZAHL=['','Eine','Zwei','Drei','Vier','Fünf','Sechs'],undListe=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l[l.length-1];
const fehlt=r=>{const l=fehlend(r);return !l.length?'':'<section class="vs-fehlt"><h3>'+(ZAHL[l.length]||l.length)+(l.length===1?' Angabe fehlt':' Angaben fehlen')+(r.angaben.hoehe===null?'':' noch')+'</h3><ul>'+l.map(x=>'<li><button type="button" class="vs-link" data-feld-hin="'+x.k+'">'+esc(x.name)+'</button><span>'+esc('für '+undListe(x.fuer.slice(0,3))+(x.steht?'; steht '+x.steht:''))+'</span></li>').join('')+'</ul></section>'};
/* Die Themen der Leistungsphase, die oben nicht schon als Ergebnis stehen: Der Wortlaut dazu ist einen Klick entfernt. */
function phasenTeil(r){
  if(!h.pid)return '';const p=K.PHASEN.find(([k])=>k===h.phase)||K.PHASEN[1],da=new Set((r?.ergebnisse||[]).map(e=>e.thema)),l=p[2].split(' ').map(id=>K.THEMA.get(id)).filter(t=>t&&!da.has(t.id)&&o.betrifft(t));
  return '<section class="vs-phase"><h3><label for="vsH-phase">In dieser Phase außerdem</label><select id="vsH-phase" data-phase>'+K.PHASEN.map(([k,n])=>'<option value="'+k+'"'+(k===p[0]?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></h3>'+
    (l.length?'<ul>'+l.map(t=>'<li><button type="button" data-thema="'+t.id+'">'+esc(t.name)+'</button></li>').join('')+'</ul>':'<p class="vs-dazu">Alles steht schon oben.</p>')+'</section>';
}
/* Was am Rand steht: ein anderes Ergebnis im Projektstartvermerk, eine spätere Fassung, ein geänderter Wortlaut */
function hinweise(r,x=lage(),dann=P.bald(h.werte,x,r)){
  return (st.gkProjekt&&r.klasse&&r.klasse.von===r.klasse.bis&&st.gkProjekt!==r.klasse.von?'<p class="vs-wechsel">Im Projektstartvermerk steht Gebäudeklasse '+st.gkProjekt+'.</p>':'')+
      (x.tag!==x.heute?'<p class="vs-wechsel"><b>Bauantrag am '+K.datum(x.tag)+':</b> Gerechnet wird mit der Fassung, die dann gilt. <button type="button" class="vs-link" data-haus-tag="">Für heute rechnen</button></p>':'')+
      (dann?'<p class="vs-wechsel"><b>Ab '+K.datum(dann.ab)+' anders:</b> '+dann.anders.map(e=>esc(e.name)+': '+fest(e.wert)).join('; ')+'. <button type="button" class="vs-link" data-haus-tag="'+dann.ab+'">Damit rechnen</button></p>':'')+
      (r.geaendert.length?'<p class="vs-wechsel"><b>Geändert:</b> '+esc(r.geaendert.join(', '))+'. Der Wortlaut ist neu; damit rechnet das Office erst wieder, wenn die Zahl geprüft ist.</p>':'');
}
const liste=r=>P.GRUPPEN.map(([g,n])=>{const l=r.ergebnisse.filter(e=>e.gruppe===g);return l.length?'<section class="vs-erg"><h3>'+esc(n)+'</h3><ul>'+l.map(e=>zeile(e,e.id)).join('')+'</ul></section>':''}).join('');
function ergebnisse(){
  const x=lage(),r=P.pruefen(h.werte,x),a=r.angaben,dann=a.hoehe===null?null:P.bald(h.werte,x,r);let t='';
  if(a.hoehe===null)t='<h2>Am Haus prüfen</h2><p class="vs-fazit">Mit der Höhe des obersten Fußbodens beginnt es. Aus ihr, den Wohnungen und dem Bebauungsplan folgen Gebäudeklasse, Verfahren, Nachweise, Rettungswege, Aufzug und Barrierefreiheit.</p>'+fehlt(r);
  else{
    t='<h2>Gebäudeklasse '+P.klassenText(r.klasse)+'</h2><p class="vs-fazit">'+esc(fazit(r))+'</p><p class="vs-nurdruck">'+esc(NAMEN[st.land]+'. '+P.inWorten(h.werte))+'.</p>'+hinweise(r,x,dann)+
      fehlt(r)+liste(r);
  }
  return {r,html:t+phasenTeil(r)};
}
// Eine Messung oder Frist: zugeklappt steht die Regel da, aufgeklappt rechnet sie.
function messung(d){
  const x=lage(),regel=P.regelVon(d,x);if(!regel)return '';const w=h.mess[d.id]||{},erg=P.messen(d.id,w,x);
  return '<details class="vs-mess" data-mess="'+d.id+'"'+(h.mess[d.id]?' open':'')+'><summary><b>'+esc(d.name)+'</b><span>'+fest(regel.satz)+'</span></summary><div class="vs-mess-felder">'+d.felder.map(([k,n,art])=>{const id='vsM-'+d.id+'-'+k;return art==='ja'?'<label class="vs-haken"><input type="checkbox" data-m="'+k+'"'+(w[k]==='ja'?' checked':'')+'> '+esc(n)+'</label>':'<label for="'+id+'"><span>'+esc(n)+'</span><span class="vs-mass"><input id="'+id+'" data-m="'+k+'" inputmode="decimal" autocomplete="off" value="'+esc(s(w[k]))+'">'+(/^[m°]/.test(art)?'<i>'+art+'</i>':'')+'</span></label>'}).join('')+'</div><ul class="vs-mess-erg" aria-live="polite">'+messErgebnis(d,erg,regel)+'</ul>'+(d.id==='zufahrt'?rolle('bund-mrflfw'):'')+'</details>';
}
const messErgebnis=(d,erg,regel)=>erg.length?erg.map((e,i)=>zeile({...e,name:''},'m-'+d.id+'-'+i)).join(''):zeile({stand:'ist',name:'',wert:'',satz:'',z:regel.z},'r-'+d.id);
const rolle=v=>{const r=L.rolleHtml(L.rolle(v,st.land,st.kopf),st.kopf);return r?'<p class="vs-gilt">'+r+'</p>':''};
function frist(d){
  const x=lage(),w=h.frist[d.id]||{},erg=P.fristen(d.id,w,x);
  return '<details class="vs-mess" data-frist="'+d.id+'"'+(h.frist[d.id]?' open':'')+'><summary><b>'+esc(d.name)+'</b><span>'+esc(s(d.regel(P.buch(x),x)))+'</span></summary><div class="vs-mess-felder"><label><span>'+esc(d.felder[0][1])+'</span><input type="date" data-m="tag" value="'+esc(s(w.tag))+'"></label></div><ul class="vs-mess-erg" aria-live="polite">'+fristErgebnis(d,erg)+'</ul></details>';
}
const WOCHE=['So','Mo','Di','Mi','Do','Fr','Sa'];
const fristErgebnis=(d,erg)=>erg.map((e,i)=>zeile({stand:'ist',name:'',wert:WOCHE[new Date(e.tag+'T12:00:00Z').getUTCDay()]+' '+K.datum(e.tag)+' · '+e.wert,satz:e.satz,z:e.z},'f-'+d.id+'-'+i)).join('');
function unten(){
  const m=P.MESSEN.map(messung).join(''),f=P.FRISTEN.map(frist).join('');
  return (m?'<section class="vs-messen"><h3>Nachmessen</h3>'+m+'</section>':'')+'<section class="vs-messen"><h3>Fristen</h3>'+f+'<p class="vs-dazu">Fällt das Ende auf ein Wochenende oder einen Feiertag, zählt der nächste Werktag. Feiertage, die nur in einem Teil des Landes gelten, rechnet das Office nicht mit.</p></section>';
}
async function seite(x){
  h.gemeint='';if(h.pid&&projekt&&(!x.wert||x.wert==='1')){wieder();return projekt.seite()}
  if(x.wert&&x.wert!=='1'){const w=P.angabenRoh(P.ausText(x.wert)),r=Object.keys(w).length?{werte:w,hinweise:[]}:P.ausWorten(x.wert);if(Object.keys(r.werte).length){h.werte=sauber(r.werte);h.unklar=r.hinweise}}
  if(!kann())return '<article class="vs-pruef"><h2>Am Haus prüfen</h2><p class="vs-fazit">'+esc(K.ohneZahlen(L.wen(st.land),st.kopf.has(K.BAUORDNUNG[st.land])))+'</p><p class="vs-dazu">Gerechnet wird in '+esc(P.LAENDER.map(l=>NAMEN[l]).join(', '))+'.'+(h.pid?'':' Das Land lässt sich oben wählen.')+'</p></article>';
  await hole(P.gebraucht([st.land]));const {r,html}=ergebnisse(),v=st.kopf.get(K.BAUORDNUNG[st.land]);
  return '<article class="vs-pruef"><form class="vs-angaben" data-angaben autocomplete="off">'+formular(r)+'</form><div class="vs-folgt"><div data-ergebnisse data-stand="'+esc(stand())+'" aria-live="polite">'+html+'</div><div data-unten>'+unten()+'</div><p class="vs-dazu vs-druckfuss">'+esc(String(K.fassungLang(v)).replace(/\.$/,''))+'. Für den Entwurf; verbindlich ist der Wortlaut. Bebauungsplan und Satzungen der Gemeinde stehen hier nicht. <button type="button" class="vs-link" data-drucken>Drucken</button></p></div></article>';
}
/* Nach einer Eingabe: rechts neu, links nur, was sich ändert. Felder bleiben dieselben Elemente: Wer mit der Tabulatortaste weitergeht, landet im nächsten. */
function abgleich(alt,neu){
  let stelle=alt.firstElementChild;const da=new Map([...alt.children].map(x=>[x.dataset.feld,x])),bleibt=new Set();
  for(const n of [...neu.children]){
    let x=da.get(n.dataset.feld);const a=document.activeElement,drin=x?.contains(a)&&a.matches('input,select');
    // Ein Feld bleibt stehen, solange es dasselbe fragt; dann bekommt es nur den neuen Wert.
    if(!x)x=n;else if(x.classList.contains('vs-feld')&&x.textContent===n.textContent){const f=x.querySelector('[data-haus]'),w=n.querySelector('[data-haus]');if(f!==document.activeElement&&f.value!==w.value)f.value=w.value}
    else if(x.classList.contains('vs-selten')){if(n.open)x.open=true;abgleich(x,n)}else if(!drin&&x.outerHTML!==n.outerHTML){x.replaceWith(n);if(stelle===x)stelle=n;x=n}
    bleibt.add(x);if(x===stelle)stelle=stelle.nextElementSibling;else alt.insertBefore(x,stelle);
  }
  for(const x of [...alt.children])if(!bleibt.has(x))x.remove();
}
const stand=()=>JSON.stringify([st.land,h.werte,h.phase,[...h.auf].sort()]);
function neu({form=true}={}){
  const wo=$('[data-ergebnisse]');if(!wo)return;if(!$('[data-angaben]'))return void projekt?.zeichne();const {r,html}=ergebnisse(),k=stand(),gleich=wo.dataset.stand===k;merkeHier();
  // Steht rechts schon, was gilt, bleibt es stehen: Sonst ginge der Klick verloren, mit dem jemand das Feld verlässt.
  if(!gleich){wo.innerHTML=html;wo.dataset.stand=k}const un=$('[data-unten]');if(!gleich&&!un.contains(document.activeElement)){const auf=new Set([...un.querySelectorAll('details[open]')].map(d=>d.dataset.mess||d.dataset.frist));un.innerHTML=unten();for(const d of un.querySelectorAll('details'))if(auf.has(d.dataset.mess||d.dataset.frist))d.open=true}
  if(form){const x=document.createElement('form');x.innerHTML=formular(r);abgleich($('[data-angaben]'),x)}
  if(!h.pid)o.klasse(klasse());history.replaceState(null,'',location.pathname+o.adresse({pruefen:P.alsText(h.werte)||(h.pid?'neu':'1')}));
}
// Welcher Hinweis aus «In Worten» sich erledigt, sobald jemand das Feld ausfüllt
const FLAECHE=/Welche Fläche|Fläche des größten|Brutto-Grundfläche/,ERLEDIGT={hoehe:/Fußboden/,geschosse:/Geschosse, auch|zählt als Geschoss|Es zählt mit/,wohnungen:/Zahl aller Wohnungen/,plan:/Befreiung/,groesste:FLAECHE,summe:FLAECHE,geschoss:FLAECHE,garage:/Garage/,menge:/Betten|Verkaufsfläche/};
function setze(k,v){
  if(v!==''&&ERLEDIGT[k])h.unklar=h.unklar.filter(x=>!ERLEDIGT[k].test(x));
  const w={...h.werte};if(v==='')delete w[k];else w[k]=v;if(k==='nutzung'){delete w.menge;delete w.gastraum;delete w.saal;if(v!=='wohnen'){delete w.dazu;delete w.wohnungen}}if(k==='dazu'){delete w.menge;delete w.gastraum;delete w.saal}
  // Zahlen als Zahl, ja und nein als Wahrheit: so stehen sie auch im Projekt.
  const art=NAMEN_FELD.get(k)?.[2];if(art==='zahl'){const n=P.zahl(v);if(v===''||n===null)delete w[k];else w[k]=n}else if(art==='jn'&&v)w[k]=v==='ja';h.werte=w;
}
// Was gerade getippt wird, zählt nach einer kurzen Pause, spätestens mit der nächsten Eingabe in einem anderen Feld.
let uhr=0,wartet=null;const einloesen=()=>{clearTimeout(uhr);const f=wartet;wartet=null;f?.()};
function eingabe(e){
  const t=e.target;
  if(t.dataset.worte!==undefined){$('#vsH-worte-h').textContent=t.value.trim()?erkannt(P.ausWorten(t.value))||'Noch kein Maß erkannt.':WORTE;return true}
  if(t.dataset.haus&&t.tagName==='INPUT'){clearTimeout(uhr);wartet=()=>{setze(t.dataset.haus,t.value.trim());neu({form:false})};uhr=setTimeout(einloesen,180);return true}
  if(t.dataset.m){const d=t.closest('[data-mess],[data-frist]'),art=d.dataset.mess?'mess':'frist',id=d.dataset[art],w=h[art][id]||={};w[t.dataset.m]=t.type==='checkbox'?t.checked?'ja':'':t.value.trim();
    const def=(art==='mess'?P.MESSEN:P.FRISTEN).find(x=>x.id===id),ul=d.querySelector('.vs-mess-erg');ul.innerHTML=art==='mess'?messErgebnis(def,P.messen(id,w,lage()),P.regelVon(def,lage())):fristErgebnis(def,P.fristen(id,w,lage()));return true}
  return false;
}
async function geaendert(e){
  const t=e.target;if(projekt?.geaendert(t))return true;
  if(t.dataset.worte!==undefined){if(t.value.trim())ausWorten(t);return true}
  if(t.dataset.haus){einloesen();setze(t.dataset.haus,t.value.trim());neu();return true}
  if(t.dataset.phase!==undefined){h.phase=t.value;neu({form:false});$('[data-phase]')?.focus();return true}
  if(t.dataset.studie!==undefined){if(t.value!==''){h.haus=Number(t.value);h.werte=ausStudie(h.haus);neu()}return true}
  return t.dataset.m!==undefined;
}
async function klick(b){
  const d=b.dataset;if(d.vp||d.br)return void await projekt?.klick(b);
  if(d.beleg){const li=b.closest('[data-erg]'),id=li.dataset.erg,k=id+'|'+d.beleg;h.auf.has(k)?h.auf.delete(k):h.auf.add(k);li.outerHTML=zeilen.get(id)();{const wo=$('[data-ergebnisse]');if(wo)wo.dataset.stand=stand()}[...root.querySelectorAll('[data-erg="'+CSS.escape(id)+'"] [data-beleg]')].find(x=>x.dataset.beleg===d.beleg)?.focus();return true}
  if(d.feldHin){const f=$('#vsH-'+d.feldHin),zu=f?.closest('details');if(zu)zu.open=true;f?.focus({preventScroll:true});f?.scrollIntoView({block:'center',behavior:'smooth'});return true}
  if(d.leeren!==undefined){h.werte={};h.unklar=[];h.mess={};h.frist={};neu();$('#vsH-hoehe')?.focus();return true}
  if(d.hausTag!==undefined){h.werte=sauber({...h.werte,tag:d.hausTag});neu();$('[data-ergebnisse] h2')?.scrollIntoView({block:'nearest'});return true}
  if(d.drucken!==undefined){window.print();return true}
  if(d.insProjekt!==undefined){await speichere(b);return true}
  return false;
}
/* Was beim Durchspielen anders eingetragen ist als im Projekt, kommt dorthin; alles andere bleibt, woher es ist. */
async function speichere(b){
  const l=abweichend(),w=h.werte;if(!l.length||!projekt)return;b.disabled=true;await projekt.uebernehmen(Object.fromEntries(l.map(k=>[k,w[k]])));
}
/* Zu einem Thema: was an diesem Haus dazu gilt, sonst die Messung oder Frist, aufgeklappt */
function springe(thema){
  if(!thema)return;const m=P.MESSEN.find(d=>d.thema===thema)||P.FRISTEN.find(d=>d.thema===thema),r=P.angaben(h.werte).hoehe!==null?P.pruefen(h.werte,lage()).ergebnisse.find(e=>e.thema===thema):null;
  const e=r&&$('[data-erg="'+r.id+'"]')||h.pid&&projekt?.zeige(thema)||m&&$('[data-mess="'+m.id+'"],[data-frist="'+m.id+'"]');if(!e)return;
  for(let d=e.closest('details');d;d=d.parentElement?.closest('details')){d.open=true;if(d.dataset.brAuf)projekt?.auf(d.dataset.brAuf)}
  h.gemeint=e.dataset.erg||e.dataset.brPunkt||'';e.classList.add('ist-gemeint');requestAnimationFrame(()=>e.scrollIntoView({block:'center'}));
}
const THEMEN=new Set([...P.MESSEN,...P.FRISTEN].map(d=>d.thema).concat('gebaeudeklasse sonderbau rettungsweg treppe treppenraum flur tragwerk aufzug barrierefrei wohnung aufenthalt gruen stellplatz garage verfahren nachweise'.split(' ')));

/* Über den Sätzen eines Themas: was davon an diesem Haus gilt, wenn seine Maße bekannt sind. laden: vorher, damit gerechnet werden kann. */
const hatMasse=()=>kann()&&P.angaben(h.werte).hoehe!==null,laden=async()=>{if(hatMasse())await hole(P.gebraucht([st.land]))};
function zumThema(thema){
  const r=hatMasse()?P.pruefen(h.werte,lage()):null,l=(r?.ergebnisse||[]).filter(e=>e.thema===thema),fest=h.pid?projekt?.zuThema(thema,r)||'':'';if(!l.length&&!fest)return '';
  return '<section class="vs-amhaus"><header><h3>'+(h.pid?'An diesem Haus':'Mit Ihren Maßen')+'</h3><button type="button" class="vs-link" data-pruefen-zu="'+esc(thema)+'">'+(h.pid?'Das ganze Haus':'Alles prüfen')+'</button></header>'+(l.length?'<ul>'+l.map(e=>zeile(e,'t-'+thema+'-'+e.id)).join('')+'</ul>':'')+(fest?'<div class="vs-fest">'+fest+'</div>':'')+'</section>';
}

// ---------- Zahlen: dieselbe Regel in allen Ländern ----------
async function zahlen(){
  const laender=P.LAENDER.filter(l=>st.kopf.has(K.BAUORDNUNG[l])),zuerst=[...laender].sort((a,b)=>(b===st.land)-(a===st.land));if(!laender.length)return '<p class="meta">Der Wortlaut ist noch nicht da.</p>';
  await hole(P.gebraucht(laender));const g=P.vergleich({tag:heute(),teile:st.teile,koepfe:st.kopf,laender:zuerst});
  /* Länder mit demselben Satz stehen in einer Zeile, jedes immer an derselben Stelle: Wer abweicht, fällt aus der Reihe. Das eigene Land kommt zuerst. */
  const satzZeile=(satz,l,id,ab='')=>{
    zeilen.set(id,()=>satzZeile(satz,l,id,ab));const auf=z=>h.auf.has(id+'|'+[z.v,z.s,z.a].join('|')),knopf=([k,c])=>{const z=c.z;return '<button type="button" class="vs-link" style="grid-column:'+(laender.indexOf(k)+1)+'" data-beleg="'+esc([z.v,z.s,z.a].join('|'))+'" aria-expanded="'+auf(z)+'" title="'+esc(ort(z))+'" aria-label="'+esc(NAMEN[k]+', '+ort(z))+'">'+k+'</button>'};
    return '<li data-erg="'+esc(id)+'"'+(ab?' class="ist-bald"':l.some(([k])=>k===st.land)?' class="ist-hier"':'')+'><span class="satz">'+(ab?'<b>Ab '+K.datum(ab)+':</b> ':'')+(satz?fest(satz):'hat sich geändert, bitte nachlesen')+'</span><span class="laender">'+l.map(knopf).join('')+'</span>'+l.filter(([,c])=>auf(c.z)).map(([k,c])=>'<div class="vs-beleg"><b>'+esc(NAMEN[k]+', '+ort(c.z))+'</b>'+wortlaut(c.z)+'</div>').join('')+'</li>';
  };
  const reihe=z=>{
    const je=new Map();for(const l of zuerst){const c=z.je[l];if(!c)continue;const k=c.stand==='weg'||c.stand==='fehlt'?'':c.satz;if(!je.has(k))je.set(k,[]);je.get(k).push([l,c])}
    const bald=new Map();for(const l of zuerst){const d=z.je[l]?.dann||z.kommt[l];if(!d)continue;const k=d.ab+d.satz;if(!bald.has(k))bald.set(k,[d,[]]);bald.get(k)[1].push([l,d])}
    const ohne=zuerst.filter(l=>!z.je[l]&&z.fehlt[l]);
    return '<section class="vs-zahl" data-zahl="'+z.id+'"><h4>'+esc(z.name)+'</h4><ul>'+[...je].map(([satz,l],i)=>satzZeile(satz,l,'z-'+z.id+'-'+i)).join('')+[...bald.values()].map(([d,l],i)=>satzZeile(d.satz,l,'b-'+z.id+'-'+i,d.ab)).join('')+(ohne.length?'<li class="ohne"><span class="satz">nicht im Office: '+esc(ohne.map(l=>z.fehlt[l]).join(', '))+'</span><span class="laender">'+ohne.map(l=>'<span style="grid-column:'+(laender.indexOf(l)+1)+'">'+l+'</span>').join('')+'</span></li>':'')+'</ul></section>';
  };
  return '<p class="vs-dazu">'+wahr(P.anzahl,'Zahl','Zahlen')+' aus Bauordnungen und Verordnungen, jede Nacht mit dem Wortlaut verglichen. Ein Kürzel öffnet die Stelle: '+laender.map(l=>'<b>'+l+'</b>\u00a0'+esc(NAMEN[l]).replace(/ /g,'\u00a0')).join(', ')+'.'+(laender.includes(st.land)?'':' '+esc(NAMEN[st.land])+(st.kopf.has(K.BAUORDNUNG[st.land])?' ist nicht dabei: Die Zahlen dieser Bauordnung fehlen noch, ihr Wortlaut ist da.':' ist nicht dabei: Diese Bauordnung hat das Office nicht im Wortlaut.'))+'</p><nav class="vs-arten vs-sprung" aria-label="Gruppen">'+g.map(x=>'<button type="button" data-sprung="'+x.gruppe+'">'+esc(x.name)+'</button>').join('')+'</nav>'+g.map(x=>'<section class="vs-zahlen" id="z-'+x.gruppe+'"><h3>'+esc(x.name)+'</h3>'+x.zeilen.map(reihe).join('')+'</section>').join('');
}
const projekt=window.TBA_VORSCHRIFTEN_PROJEKT?.({...o,h,wieder,zeile,ort,fest,lage,unten,hinweise,kann,stand,klasse:()=>o.klasse(klasse()),durchspielen:()=>o.geh({pruefen:P.alsText(h.werte)||'neu'})})||null;
return {nimm,kann,seite,zahlen,laden,zumThema,eingabe,geaendert,klick,springe,klasse,THEMEN,absenden:f=>projekt?.absenden(f),werte:()=>h.werte,text:()=>h.pid&&projekt?'':P.alsText(h.werte)};
};
