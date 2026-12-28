/* TBA Office · «Baurecht» in einem Projekt (26.12.2026, Claude, auf Wunsch von Edgar Martínez). Wer hineingeht, sieht, was gilt, und wird nicht gefragt, was in
   den Unterlagen steht: oben das Haus, wo es steht und in welcher Phase es ist, dann das Ergebnis, dann die eine Frage, an der am meisten hängt und die
   nirgends beantwortet ist, dann was jetzt zu klären ist und was für dieses Haus gilt (baurecht-seite.js), daneben jede Angabe mit dem Dokument, aus dem
   sie stammt. Gelesen wird in der Funktion office-baurecht-ai, sobald sich an den
   Unterlagen etwas geändert hat; gerechnet wird hier wie auf der Seite «Prüfen» (vorschriften-pruefen.js, vomProjekt). Was jemand berichtigt, steht für das
   ganze Team unter «haus» in den Angaben zum Projekt und geht jeder Lesung vor.
   window.TBA_VORSCHRIFTEN_PROJEKT(o): o kommt aus vorschriften-haus.js. */
window.TBA_VORSCHRIFTEN_PROJEKT=function(o){
'use strict';
const {h,wieder,st,sb,K,L,P,root,esc,s,hole,merk,merke,NAMEN,melde,fest,lage,unten,hinweise,kann,stand}=o,$=q=>root.querySelector(q);
const l={liest:false,fehler:'',am:0,neu:[]};
const de=(n,k=2)=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:k,useGrouping:'always'}).replace(/\.(?=\d{3}(?!\d))/g,'\u00a0'),meter=n=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' m',qm=n=>de(n)+' m²',wahl=(liste,v)=>liste.find(x=>x[0]===v)?.[1]||s(v),und=x=>x.length<2?x[0]||'':x.slice(0,-1).join(', ')+' und '+x[x.length-1];
const nutzung=k=>wahl(P.NUTZUNG,k);

// ---------- Die Angaben ----------
/* Jede Angabe: Name, wie sie dasteht, wie man danach fragt, wo man sie findet. Fehlt die Frage, ergänzt man sie nur von sich aus. */
const HOEHE='Das höchste Geschoss, in dem ein Aufenthaltsraum möglich ist; das Gelände im Mittel.';
const ANGABE={
  hoehe:{name:'Oberster Fußboden',wert:n=>meter(n)+' über dem Gelände',e:'m',frage:'Wie hoch liegt der oberste Fußboden über dem Gelände?',hilfe:HOEHE,steht:'im Schnitt'},
  geschosse:{name:'Oberirdische Geschosse',wert:n=>de(n),frage:'Wie viele oberirdische Geschosse hat das Haus?',hilfe:'Mit Dach- und Staffelgeschoss.',steht:'im Schnitt'},
  wohnungen:{name:'Wohnungen',wert:n=>de(n),frage:'Wie viele Wohnungen hat das Haus?',steht:'in den Grundrissen'},
  einheiten:{name:'Nutzungseinheiten',wert:n=>de(n),frage:'Wie viele Nutzungseinheiten hat das Haus?',hilfe:'Räume, die zusammen genutzt werden und abgeschlossen sind: eine Wohnung, eine Praxis, ein Büro.',steht:'in den Grundrissen'},
  groesste:{name:'Größte Einheit',wert:qm,e:'m²',frage:'Wie groß ist die größte Nutzungseinheit?',hilfe:'Brutto-Grundfläche, ohne Keller.',steht:'in der Flächenberechnung'},
  summe:{name:'Alle Einheiten zusammen',wert:qm,e:'m²',frage:'Wie groß sind alle Nutzungseinheiten zusammen?',hilfe:'Brutto-Grundfläche, ohne Keller.',steht:'in der Flächenberechnung'},
  geschoss:{name:'Größtes Geschoss',wert:qm,e:'m²',frage:'Wie groß ist das größte Geschoss?',hilfe:'Brutto-Grundfläche.',steht:'in der Flächenberechnung'},
  bruestung:{name:'Oberste Brüstung',wert:n=>meter(n)+' über dem Gelände',e:'m',frage:'Wie hoch liegt die oberste Brüstung über dem Gelände?',hilfe:'Das Fenster im obersten Geschoss, an das die Feuerwehr eine Leiter stellt.',steht:'in den Ansichten'},
  bauhoehe:{name:'Höhe der ganzen Anlage',wert:n=>meter(n),e:'m'},
  garage:{name:'Garage, Nutzfläche',wert:qm,e:'m²'},
  gastraum:{name:'Gasträume zusammen',wert:qm,e:'m²',frage:'Wie groß sind die Gasträume zusammen?',steht:'in den Grundrissen'},
  saal:{name:'Größter Raum für Veranstaltungen',wert:qm,e:'m²',frage:'Wie groß ist der größte Raum, in dem Veranstaltungen stattfinden?',hilfe:'Auch ein Ausstellungsraum oder ein Café, wenn dort Veranstaltungen sind.',steht:'in den Grundrissen'},
  frei:{name:'Steht frei',wert:v=>v?'ja':'nein',wahl:[['ja','ja'],['nein','nein']],frage:'Steht das Haus nach allen Seiten frei?',steht:'im Lageplan'},
  weit:{name:'Entferntester Teil zur Straße',wert:n=>meter(n),e:'m'},
  plan:{name:'Bebauungsplan',wert:v=>({ja:'eingehalten',befreiung:'eingehalten mit Befreiung oder Ausnahme',nein:'nicht eingehalten','34':'gibt es keinen; im Ort gilt § 34 BauGB','35':'gibt es keinen; Außenbereich, § 35 BauGB'})[v]||s(v),wahl:P.PLAN,frage:'Hält der Entwurf den Bebauungsplan ein, oder gibt es keinen?'},
  gebiet:{name:'Baugebiet',wert:v=>wahl(P.GEBIETE,v),wahl:P.GEBIETE.filter(x=>x[0])},
  gross:{name:'Gemeinde über 250 000 Einwohner',wert:v=>v?'ja':'nein',wahl:[['ja','ja'],['nein','nein']]},
  umgebung:{name:'Nähere Umgebung',wert:v=>v?'vor allem Gebäude der Klassen 1 bis 3':'vor allem größere Gebäude',wahl:[['ja','ja'],['nein','nein, größere']],frage:'Prägen Gebäude der Klassen 1 bis 3 die nähere Umgebung?',hilfe:'Häuser, deren oberster Fußboden höchstens 7 m über dem Gelände liegt. Dann gilt vor den Wänden 1 H statt 0,4 H.'},
  tag:{name:'Tag des Bauantrags',wert:v=>K.datum(v),tag:true}
};
const FRAGE_MENGE={buero:['Wie groß ist der größte Büroraum?','m²'],laden:['Wie groß ist die Verkaufsfläche?','m²'],gast:['Wie viele Gastplätze sind vorgesehen?',''],beherbergung:['Wie viele Betten sind vorgesehen?',''],kita:['Wie viele Kinder werden betreut?',''],versammlung:['Für wie viele Personen ist der größte Raum bestimmt?',''],ausstellung:['Für wie viele Personen ist der größte Raum gleichzeitig bestimmt?','']};
const MENGE_TEXT={buero:n=>'größter Raum '+qm(n),laden:n=>qm(n)+' Verkaufsfläche',gast:n=>de(n,0)+' Gastplätze',beherbergung:n=>de(n,0)+' Betten',kita:n=>de(n,0)+' Kinder',versammlung:n=>'bis '+de(n,0)+' Personen',ausstellung:n=>'bis '+de(n,0)+' Personen in einem Raum'};
const nutzungen=()=>{const w=h.werte;return [...new Set([w.nutzung||'',...(w.nutzungen||[]),w.dazu||''])].filter(Boolean)};
const mengeVon=k=>{const w=h.werte,n=w.mengen?.[k]??(k===(w.dazu||w.nutzung)?w.menge:undefined);return n===undefined||n===null||n===''?null:Number(n)};

// ---------- Einfamilienhaus, Geschosse und Gelände ----------
/* Eine Villa hat eine Wohnung im Sinn der Bauordnung; so heißt sie hier nicht. */
const villa=()=>P.eineWohnung(P.angaben(h.werte)),name=(k,eine=false)=>k==='wohnungen'&&villa()?'Art des Hauses':['groesste','summe'].includes(k)&&villa()?'Brutto-Grundfläche ohne Keller':k==='groesste'&&eine?'Fläche':k==='garage'&&h.werte.tief?'Tiefgarage, Nutzfläche':ANGABE[k].name;
const wertText=(k,v,eine=false)=>k==='wohnungen'&&villa()?'Einfamilienhaus':k==='hoehe'&&h.werte.hoehe===v?P.hoeheText(P.angaben(h.werte)):ANGABE[k].wert(v)+(k==='groesste'&&eine&&!villa()?', eine Nutzungseinheit':'');
const kote=n=>(Math.abs(n)<.005?'±':n>0?'+':'−')+Math.abs(n).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
/* Was das Office in den Plänen an Höhen gefunden hat: die Geschosse von oben nach unten und das Gelände, aus dem die Höhe des Hauses folgt */
function hoehen(k){
  const x=h.quelle.hoehen;if(!x)return '';const zeile=(a,b)=>'<li><span>'+esc(a)+'</span><b>'+fest(b)+'</b></li>';
  if(k==='geschosse')return x.geschosse?.length>1?'<ul class="vs-hoehen">'+[...x.geschosse].reverse().map(g=>zeile(g.n+(g.k?', Kellergeschoss':g.h?', auf einer Seite auf Höhe des Gartens':''),g.b!==undefined?kote(g.b)+' m':g.l!==undefined?'lichte Höhe '+meter(g.l):'')).join('')+'</ul>'+(x.grenze?'<small>'+fest(x.grenze.n+': Seine Decke liegt '+meter(x.grenze.u)+' über dem Gelände. Ab mehr als 1,40 m ist es kein Kellergeschoss, sondern ein oberirdisches Geschoss')+'.</small>':''):'';
  if(k!=='hoehe')return '';
  if(x.wider)return '<ul class="vs-hoehen">'+zeile('±0,00 laut Plan',meter(x.wider.null)+' ü. NHN')+zeile('Gelände laut Vermessung',meter(x.wider.gelaende)+' ü. NHN')+'</ul>';
  const g=x.gelaende;return g?'<ul class="vs-hoehen">'+zeile('Gelände im Mittel',kote(g.m)+' m')+g.k.map(([n,wo],i)=>zeile(wo||'Höhe '+(i+1),kote(n)+' m')).join('')+'</ul>'+quelleKurz(h.gelesen?.stellen?.[g.s]?{aus:'gelesen',...h.gelesen.stellen[g.s]}:null):'';
}

// ---------- Woher ----------
const herkunft=P.herkunft,ohneEndung=n=>s(n).replace(/\.[a-z]{3,6}$/i,'');
// Wie dieselbe Angabe im Reiter «Modell» heißt
const MASS={einheiten:'wohnungen',groesste:'oberirdisch'},IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const oeffneModell=mass=>{if(IM_REITER)window.parent.postMessage({tbaOfficeTool:'oeffnen',kind:'modell',mass},location.origin);else location.href='./modell.html?'+new URLSearchParams({projekt:h.pid,mass})};
/* Das Zitat und der Weg zum Dokument */
const beleg=(b,k='')=>!b||b.aus==='person'||b.aus==='studie'||!b.zitat&&!b.rechnung?'':'<div class="vs-beleg-zitat">'+(b.zitat?'<p>«'+esc(b.zitat)+'»</p>':'')+(b.rechnung?'<p>'+fest(b.rechnung)+'</p>':'')+(b.mindestens&&ANGABE[k]?.wert===qm?'<p>Aus Nettoflächen: Die Brutto-Grundfläche ist größer.</p>':'')+(b.art==='dokument'&&b.id?'<button type="button" class="vs-link" data-vp="datei" data-wert="'+esc(b.id)+'" data-seite="'+esc(s(b.stelle).replace(/\D+/g,''))+'">'+esc(ohneEndung(b.name))+' öffnen</button>':'')+(b.aus==='modell'?'<button type="button" class="vs-link" data-vp="modell" data-wert="'+esc(MASS[k]||k)+'">Im Modell ansehen</button>':'')+'</div>';

// ---------- Eintragen ----------
/* aendere: aus den Angaben dieses Hauses die neuen. Zuerst steht es auf der Seite, dann im Projekt; vorher sieht das Office nach, ob inzwischen jemand anderes etwas eingetragen hat. */
async function schreibe(aendere,ok='Gespeichert, für das ganze Team.'){
  const pid=h.pid,q=h.quelle,mehrere=q.haeuser.length>1,alt=h.eigen,einsetzen=roh=>{
    const w=structuredClone(roh||{}),name=q.name,flach=!mehrere||q.i===q.vorgabe&&!w.je?.[name],ziel=flach?w:{...(w.je?.[name]||{})},neu=aendere({...ziel});
    if(flach)return mehrere||!w.je?neu:{...neu,je:w.je};
    // Was für alle Häuser gilt, steht oben, nicht beim einzelnen.
    const oben={...w};for(const k of P.GEMEINSAM){delete oben[k];if(neu[k]!==undefined){oben[k]=neu[k];delete neu[k]}else if(w[k]!==undefined&&!(k in ziel))oben[k]=w[k]}return {...oben,je:{...w.je,[name]:neu}};
  };
  h.eigen=einsetzen(alt);wieder();zeichne();
  try{
    const da=await sb.from('office_projekt_angaben').select('wert').eq('project_id',pid).eq('schluessel','haus').maybeSingle();if(da.error)throw da.error;
    const wert=einsetzen(da.data?.wert),r=await sb.from('office_projekt_angaben').upsert([{project_id:pid,schluessel:'haus',wert,stand:'angegeben',quelle:'person',fundstelle:null}],{onConflict:'project_id,schluessel'}).select('wert');
    if(r.error||!r.data?.length)throw r.error||Error('keine Zeile');if(h.pid!==pid)return;h.eigen=r.data[0].wert||wert;wieder();o.klasse();melde(ok);baldPruefen();
  }catch(e){console.warn('Haus',e?.message);if(h.pid!==pid)return;h.eigen=alt;wieder();zeichne();melde('Nicht gespeichert. Das kann nur, wer im Projektteam ist.')}
}
// Trägt jemand mehreres nacheinander ein, prüft das Office einmal, nicht jedes Mal.
let uhr=0;const baldPruefen=()=>{clearTimeout(uhr);uhr=setTimeout(()=>void recht?.pruefe(),2500)};
const wertAus=(k,v)=>{const a=ANGABE[k];if(['frei','gross','umgebung'].includes(k))return v===''?null:v==='ja';if(a?.wahl||a?.tag)return v===''?null:v;const n=P.zahl(v);return n===null||P.angaben({[k]:n})[k]===null?undefined:n};
function trage(k,v){
  const w=k.startsWith('mengen.')?(v===''?null:P.zahl(v)):wertAus(k,s(v).trim());if(w===undefined||k.startsWith('mengen.')&&v!==''&&(w===null||w<0))return melde('Das ist keine Zahl, mit der sich rechnen lässt.');
  return schreibe(x=>{
    if(k.startsWith('mengen.')){const a=k.slice(7),m={...x.mengen};if(w===null)delete m[a];else m[a]=w;const y={...x,mengen:m};if(!Object.keys(m).length)delete y.mengen;return y}
    const y={...x};if(w===null)delete y[k];else y[k]=w;return y});
}
const setzeNutzung=(erste,weitere)=>schreibe(x=>({...x,nutzung:erste,nutzungen:weitere.filter(k=>k!==erste)}));
async function setzeLand(land){
  const pid=h.pid;st.land=land;st.landFest=true;await hole(P.gebraucht([land]));zeichne();o.klasse();
  const da=await sb.from('office_projekt_angaben').select('wert').eq('project_id',pid).eq('schluessel','ort').maybeSingle(),r=da.error?da:await sb.from('office_projekt_angaben').upsert([{project_id:pid,schluessel:'ort',wert:{...(da.data?.wert||{}),land},stand:'angegeben',quelle:'person'}],{onConflict:'project_id,schluessel'}).select('wert');
  melde(r.error||!r.data?'Nicht gespeichert. Das kann nur, wer im Projektteam ist.':'Gespeichert, für das ganze Team.');
}

// ---------- Oben: das Haus und das Ergebnis ----------
const MASSNAHME={neubau:'Neubau',umbau:'Umbau',erweiterung:'Erweiterung',aufstockung:'Aufstockung',sanierung:'Sanierung',bestand:'Bauen im Bestand'};
function kopf(){
  const q=h.quelle,adresse=s(h.mehr.ort?.adresse||h.gelesen?.ort?.adresse).trim(),ph=K.PHASEN.find(([k])=>k===h.phase),u=nutzungen(),was=q.kurz||(u.length?und(u.map(nutzung)):'')||st.projekt?.name||'Dieses Haus';
  const art=MASSNAHME[q.massnahme||h.mehr.aufgabe?.massnahme]||'',wo=[adresse,st.landFest?NAMEN[st.land]:''].filter(Boolean).join(', ');
  return '<header class="vs-das-haus">'+(q.haeuser.length>1?'<nav class="vs-haeuser" aria-label="Häuser">'+q.haeuser.map((x,i)=>'<button type="button" data-vp="haus" data-wert="'+i+'" aria-pressed="'+(i===q.i)+'">'+esc(x.name)+'</button>').join('')+'</nav>':'')+
    '<h2>'+esc(was)+'</h2><p>'+[art,wo].filter(Boolean).map(esc).join(' · ')+(ph?(art||wo?'<br>':'')+esc(ph[1]):'')+'</p></header>';
}
/* Die Überschrift ist die Antwort; darunter nur, was den Weg bestimmt: das Verfahren und welche Verordnung dazukommt. Alles andere steht in seinem Bereich. */
function antwort(r){
  const e=Object.fromEntries(r.ergebnisse.map(x=>[x.id,x])),so=e.sonderbau,vs=e.vstaettv,t=[],a=r.angaben,ohne=a.hoehe===null,x=h.quelle.hoehen;
  if(ohne)return '<h3 class="vs-klasse">Gebäudeklasse '+P.klassenText(r.klasse)+'</h3><p class="vs-fazit">Sie folgt aus der Höhe des obersten Fußbodens, und die steht in keinem Plan. Rettungswege, Bauteile und Treppen liest das Office, sobald sie feststeht; alles andere steht schon hier.</p>'+hinweise(r);
  // Warum es diese Klasse ist: Das überrascht bei einem Einfamilienhaus am meisten.
  if(villa()&&r.klasse?.von===r.klasse?.bis&&r.klasse.von>=3)t.push('Ein Einfamilienhaus, aber '+(a.hoehe>7?'der oberste Fußboden liegt '+P.hoeheText(a)+(a.summe>400&&r.klasse.von===5?', und es hat mehr als 400 m²':''):'es hat mehr als 400 m²')+'; deshalb gelten strengere Regeln');
  if(e.klasse?.knapp)t.push(s(e.klasse.knapp).replace(/\.$/,''));
  if(x?.wider)t.push('Der Höhenbezug passt noch nicht: ±0,00 liegt laut Plan auf '+meter(x.wider.null)+', das Gelände laut Vermessung auf '+meter(x.wider.gelaende));
  if(x?.grenze&&Math.abs(x.grenze.u-1.4)<=.1)t.push(x.grenze.n+' ragt '+meter(x.grenze.u)+' aus dem Gelände; ab mehr als 1,40 m zählt es als oberirdisches Geschoss');
  if(so?.stand==='nein')t.push('Kein Sonderbau');else if(so&&so.stand!=='ja')t.push('Ob es ein Sonderbau ist, steht noch nicht fest');
  if(e.verfahren&&e.verfahren.wert!=='offen')t.push(e.verfahren.wert);if(e.brandschutz?.stand==='ja')t.push('Der Brandschutznachweis '+e.brandschutz.wert);
  if(vs?.stand==='ja')t.push('Die '+vs.name+' gilt');else if(vs?.stand==='offen')t.push('Ob die '+vs.name+' gilt, steht noch nicht fest');
  return '<h3 class="vs-klasse">Gebäudeklasse '+P.klassenText(r.klasse)+(so?.stand==='ja'?', Sonderbau':'')+'</h3><p class="vs-fazit">'+fest(t.join('. '))+'.</p>'+hinweise(r)+hebel(r);
}
/* Was eine niedrigere Klasse ändern würde: nur, wenn das Haus nicht weit darüber liegt (P.hebel) */
function hebel(r){
  const l=P.hebel(h.werte,lage(),r);if(!l.length)return '';
  return '<details class="vs-hebel"><summary>Was eine niedrigere Klasse ändern würde</summary>'+l.map(x=>'<p><b>Klasse '+x.klasse+'</b>'+(x.frei?' (steht es frei: 1)':'')+', wenn '+fest(x.wenn)+(x.um?', also '+fest(x.um):'')+'.</p>'+(x.anders.length?'<ul>'+x.anders.map(y=>'<li>'+esc(y.name)+': <b>'+fest(y.nach)+'</b> statt '+fest(y.von)+'</li>').join('')+'</ul>':'')).join('')+'</details>';
}
const liestText=()=>h.gelesen?.am?'Das Office vergleicht gerade mit neuen Unterlagen …':'Das Office liest gerade die Unterlagen dieses Projekts. Das dauert etwa eine halbe Minute.';

// ---------- Was noch fehlt ----------
/* Welche Abstandsflächen gelten, ändert den Entwurf mehr als die Höhe einer Brüstung. */
const nachWirkung=l=>{const i=l.indexOf('umgebung'),j=l.indexOf('bruestung');if(j>=0&&i>j){l.splice(i,1);l.splice(j,0,'umgebung')}return l};
function fragen(r){
  const a=r?.angaben,liste=[];if(!st.landFest)liste.push({k:'land'});
  if(r){
    if(a.hoehe===null){
      if(!nutzungen().length)liste.push({k:'nutzung'});
      for(const k of ['hoehe','geschosse',...((h.werte.nutzung||'wohnen')==='wohnen'?['wohnungen']:[]),'plan'])if(h.werte[k]===undefined)liste.push({k,...(k==='hoehe'?{fuer:['Gebäudeklasse','Rettungswege','Bauteile']}:{})});
    }else for(const k of nachWirkung([...new Set(r.ergebnisse.flatMap(e=>e.fehlt))]))liste.push({k:k==='menge'?'mengen.'+(h.werte.dazu||h.werte.nutzung||''):k.replace(/^menge\./,'mengen.'),fuer:[...new Set(r.ergebnisse.filter(e=>e.fehlt.includes(k)).map(e=>e.name))]});
  }
  return liste;
}
const eingabe=(k,wert,titel)=>{
  const a=k.startsWith('mengen.')?{e:P.MENGE[k.slice(7)]?.[1]||FRAGE_MENGE[k.slice(7)]?.[1]||''}:ANGABE[k],id='vsP-'+k.replace('.','-');
  if(a.tag)return '<input id="'+id+'" type="date" data-vp-feld="'+k+'" value="'+esc(s(wert))+'" aria-label="'+esc(titel)+'">';
  return '<span class="vs-mass"><input id="'+id+'" data-vp-feld="'+k+'" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="'+esc(wert===null||wert===undefined?'':s(wert).replace('.',','))+'" aria-label="'+esc(titel)+'">'+(a.e?'<i>'+a.e+'</i>':'')+'</span>';
};
const knoepfe=(k,liste,jetzt='')=>'<div class="vs-wahl" role="group">'+liste.map(([x,n])=>'<button type="button" data-vp="wert" data-feld="'+k+'" data-wert="'+esc(x)+'"'+(jetzt!==''?' aria-pressed="'+(x===jetzt)+'"':'')+'>'+esc(n)+'</button>').join('')+'</div>';
/* Fragt das Office nach einem Raum, stehen die Räume da, die es aus den Plänen kennt: Ein Tipp genügt. */
const KEIN_SAAL=/ausgabe|küche|vorbereitung|lager|technik|büro|office|kasse|ticket|shop|laden|wc|toilette|garderobe|umkleide|dusche|flur|personal|putz|treppe|aufzug|garage|abstell|archiv|depot|anlieferung/i;
const RAUM={saal:r=>!KEIN_SAAL.test(r.name),gastraum:r=>/gast|caf[eé]|restaurant|bistro|kantine|bar(?!\p{L})/iu.test(r.name),'mengen.buero':r=>/büro|office/i.test(r.name)};
const raumWahl=k=>{const l=(h.quelle.raeume||[]).filter(r=>r.flaeche>0&&RAUM[k]?.(r)).sort((a,b)=>b.flaeche-a.flaeche).slice(0,6);return l.length?knoepfe(k,l.map(r=>[s(r.flaeche).replace('.',','),r.name+(r.geschoss&&!r.name.includes(r.geschoss)?', '+r.geschoss:'')+' · '+qm(r.flaeche)])):''};
function eineFrage({k,fuer=[]}){
  if(k==='land')return '<li><b>In welchem Land steht das Haus?</b><div class="vs-feld"><select data-vp-land aria-label="Land"><option value="">Land wählen …</option>'+Object.entries(NAMEN).map(([x,n])=>'<option value="'+x+'">'+esc(n)+'</option>').join('')+'</select></div></li>';
  if(k==='nutzung')return '<li><b>Was wird gebaut?</b>'+knoepfe('nutzung',P.NUTZUNG.map(([x,n])=>[x,n]))+'</li>';
  const m=k.startsWith('mengen.')?FRAGE_MENGE[k.slice(7)]:null,a=m?{frage:m[0],steht:'in den Grundrissen'}:ANGABE[k];if(!a?.frage)return '';
  const wozu=[fuer.length?'Davon hängt ab: '+und(fuer.slice(0,3)):'',a.hilfe?a.hilfe.replace(/\.$/,''):'',a.steht&&!a.wahl?'Steht '+a.steht:''].filter(Boolean).join('. ');
  return '<li><b>'+esc(a.frage)+'</b>'+(a.wahl?knoepfe(k,a.wahl):raumWahl(k)+'<form class="vs-antwort" data-vp-form="'+k+'">'+eingabe(k,null,a.frage)+'<button type="submit" class="btn btn-secondary">Übernehmen</button></form>')+(wozu?'<small>'+esc(wozu)+'.</small>':'')+'</li>';
}
/* Vor der Höhe die Angaben, mit denen es beginnt, zusammen; danach eine Frage nach der anderen, auch die, die sich erst beim Lesen der Regeln stellt. */
function fragenTeil(r){
  const x=fragen(r);if(r&&(r.angaben.hoehe!==null||recht?.hat())&&recht)return recht.fragen(x);const t=x.map(eineFrage).filter(Boolean);if(!t.length)return '';
  return '<section class="vs-fragen"><h3>'+(h.gelesen?.am?'Das steht in keiner Unterlage':'Damit beginnt es')+'</h3><ul>'+t.join('')+'</ul></section>';
}

// ---------- Worauf es beruht ----------
const FOLGE=['hoehe','geschosse','wohnungen','einheiten','groesste','summe','geschoss','bruestung','bauhoehe','garage','gastraum','saal','frei','weit','plan','gebiet','gross','umgebung','tag'];
/* vorn: «mehr als» bei Flächen aus Nettomaßen, «mindestens» bei allem anderen, was nur als Untergrenze dasteht */
function fakt(k,name,wert,b,innen,vorn=b?.mindestens?'mehr als ':''){
  return '<details class="vs-fakt" data-fakt="'+k+'"><summary><span class="vs-was">'+esc(name)+'</span><b>'+vorn+fest(wert)+'</b><small>'+esc([herkunft(b),b?.hinweis?b.hinweis.replace(/\.$/,'')+'.':''].filter(Boolean).join('. '))+'</small></summary><div>'+innen+'</div></details>';
}
const zurueck=(k,b)=>b?.aus==='person'?'<button type="button" class="vs-link" data-vp="zurueck" data-feld="'+k+'">Eintrag entfernen</button>':'';
function nutzungsFakt(){
  const u=nutzungen(),q=h.quelle,B=q.belege;if(!u.length)return '';
  const eigen=k=>s(q.namen[k]),name=k=>eigen(k)||nutzung(k),text=u.map(k=>{const n=mengeVon(k);return name(k)+(n===null?'':' ('+MENGE_TEXT[k]?.(n)+')')}).join(', '),frei=P.NUTZUNG.filter(([k])=>!u.includes(k)&&(k!=='wohnen'||!u.length));
  const je=u.map((k,i)=>{const b=B['mengen.'+k]||B['nutzung.'+k]||(i===0?B.nutzung:null),m=P.MENGE[k];return '<div class="vs-nutz"><p><b>'+esc(name(k))+'</b>'+(eigen(k)&&!nutzung(k).toLowerCase().includes(eigen(k).toLowerCase())?' <span>'+esc(nutzung(k))+'</span>':'')+(u.length>1?' <button type="button" class="vs-link" data-vp="ohne" data-wert="'+k+'">Entfernen</button>':'')+'</p>'+(m?'<label class="vs-feld"><span>'+esc(m[0])+'</span>'+eingabe('mengen.'+k,mengeVon(k),name(k)+', '+m[0])+'</label>':'')+beleg(b)+'</div>'}).join('');
  return fakt('nutzung','Nutzung',text,B.nutzung||{aus:'angabe'},je+'<label class="vs-feld"><span>Weitere Nutzung</span><select data-vp-dazu><option value="">wählen …</option>'+frei.map(([k,n])=>'<option value="'+k+'">'+esc(n)+'</option>').join('')+'</select></label>'+zurueck('nutzung',B.nutzung));
}
function grund(){
  // Ein Haus mit einer einzigen Einheit hat eine Fläche, nicht drei.
  const nur=h.quelle.nur||{},w={...Object.fromEntries(Object.entries(nur).map(([k,x])=>[k,x.wert])),...h.werte},B={...Object.fromEntries(Object.entries(nur).map(([k,x])=>[k,x.beleg])),...h.quelle.belege},eine=w.einheiten===1&&w.groesste!==undefined;
  const da=FOLGE.filter(k=>w[k]!==undefined&&w[k]!==''&&!(k==='summe'&&w.groesste===w.summe)&&!(k==='einheiten'&&eine)),u=nutzungen(),passt=k=>k==='gastraum'?u.includes('gast'):k==='saal'?u.some(x=>['versammlung','ausstellung','gast','schule'].includes(x)):k==='gross'?st.land==='BY':k==='umgebung'?h.werte.gross===true:true,fehlt=FOLGE.filter(k=>!da.includes(k)&&k!=='summe'&&passt(k));
  const innen=k=>beleg(B[k],k)+hoehen(k)+(ANGABE[k].wahl?knoepfe(k,ANGABE[k].wahl,w[k]===true?'ja':w[k]===false?'nein':s(w[k])):'<label class="vs-feld"><span>Berichtigen</span>'+eingabe(k,w[k],name(k,eine))+'</label>')+(ANGABE[k].hilfe?'<small>'+esc(ANGABE[k].hilfe)+'</small>':'')+zurueck(k,B[k]);
  const zeilen=nutzungsFakt()+da.map(k=>fakt(k,name(k,eine),wertText(k,w[k],eine),B[k],innen(k),!B[k]?.mindestens?'':ANGABE[k].wert===qm?'mehr als ':'mindestens ')).join('');
  // Beim ersten Lesen steht oben schon, was gerade geschieht.
  if(!zeilen&&l.liest)return '';
  return (zeilen?'<h3>Worauf das beruht</h3>'+zeilen+antworten()+festgehalten():'')+'<label class="vs-ergaenzen"><span class="sr">Etwas ergänzen</span><select data-vp-ergaenzen><option value="">Etwas ergänzen …</option>'+(nutzungen().length?'':'<option value="nutzung">Nutzung</option>')+fehlt.map(k=>'<option value="'+k+'">'+esc(ANGABE[k].name)+'</option>').join('')+'</select></label><div data-vp-neu></div>'+standZeile();
}
/* Was das Büro auf eine Frage geantwortet hat; hier lässt es sich berichtigen. */
const eigeneAntworten=()=>{const q=h.quelle,w=h.eigen||{};return (q.haeuser.length>1&&w.je?.[q.name]?.antworten)||w.antworten||{}};
const antworten=()=>Object.entries(eigeneAntworten()).filter(([,x])=>x?.frage).map(([k,x])=>fakt('antwort:'+k,x.frage,x.text,{aus:'person'},'<form class="vs-antwort br-antwort" data-vp-form="antwort" data-k="'+esc(k)+'"><input id="vsA-'+esc(k)+'" autocomplete="off" enterkeyhint="done" maxlength="280" value="'+esc(x.text)+'" aria-label="'+esc(x.frage)+'"><button type="submit" class="btn btn-secondary">Ändern</button></form><button type="button" class="vs-link" data-vp="antwort-weg" data-wert="'+esc(k)+'">Antwort entfernen</button>')).join('');
/* Was die Unterlagen selbst zum Baurecht sagen und an keinem Ergebnis steht */
function festgehalten(){const r=rechne(),l=r&&(r.angaben.hoehe!==null||recht?.hat())?mitNotizen(r).rest:[...h.quelle.projekt];return l.length?'<details class="vs-fakt" data-fakt="fest"><summary><span class="vs-was">Im Projekt außerdem festgehalten</span><b>'+l.length+(l.length===1?' Notiz':' Notizen')+'</b></summary><div>'+l.map(x=>'<div class="vs-fest"><p class="vs-was">'+esc(P.SACHE[x.thema]?.[0]||'Außerdem')+'</p>'+notiz(x,r,true)+'</div>').join('')+'</div></details>':''}
const modellText=()=>{const m=h.modell;if(!m)return '';const am=/^\d{4}-\d\d-\d\d/.exec(s(m.geschrieben))?.[0];return h.quelle?.haeuser.length>1&&!s(m.haus)?' Welches Haus das Modell «'+ohneEndung(m.name)+'» zeigt, steht noch nicht fest.':' Die Maße kommen aus dem Modell «'+ohneEndung(m.name)+'»'+(am?', Stand '+K.datum(am):'')+'.'};
const zeitpunkt=t=>{const d=new Date(t);return d.toLocaleDateString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric'})+', '+d.toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})};
function standZeile(){
  const n=Object.keys(h.gelesen?.stellen||{}).length,t=l.liest?liestText():l.fehler?l.fehler:h.gelesen?.am?'Gelesen am '+zeitpunkt(h.gelesen.am)+(n?', belegt aus '+n+(n===1?' Stelle':' Stellen')+' der Unterlagen':'')+'.'+modellText():h.modell?modellText().trim():'In diesem Projekt liegt noch nichts, was über das Haus Auskunft gibt. Sobald Pläne oder eine Baubeschreibung in den Dateien liegen, liest das Office sie.';
  return '<p class="vs-stand meta" data-vp-stand role="status">'+esc(t)+(l.liest?'':' <button type="button" class="vs-link" data-vp="lesen">Neu lesen</button>')+'</p>';
}

// ---------- Was das Projekt selbst schon sagt ----------
const ZU={gebaeudeklasse:['klasse'],sonderbau:['sonderbau'],versammlung:['vstaettv','sonderbau'],verfahren:['verfahren'],statik:['statik'],brandschutz:['brandschutz'],rettungsweg:['leiter','weg'],aufzug:['aufzug'],barrierefrei:['oeffentlich','barriere'],stellplatz:['stellplatz']};
const STAND_WORT={entschieden:'Im Projekt entschieden',angenommen:'Im Projekt angenommen',offen:'Im Projekt offen'};
/* Entschieden hat das Projekt, was als Entscheidung oder Festlegung abgelegt ist. Was ein Bebauungsplan, eine Studie oder die Angaben sagen, ist festgehalten. */
const nurGesagt=x=>x.stand==='entschieden'&&x.beleg?.art!=='entscheidung'&&!/festlegung|entscheidung/i.test(s(x.beleg?.name));
const quelleKurz=b=>b?'<span class="vs-quelle">'+esc(herkunft(b))+(b.art==='dokument'&&b.id?' <button type="button" class="vs-link" data-vp="datei" data-wert="'+esc(b.id)+'" data-seite="'+esc(s(b.stelle).replace(/\D+/g,''))+'">öffnen</button>':'')+'</span>':'';
/* Nennt das Projekt eine andere Gebäudeklasse, als aus den Maßen folgt, oder schließt es eine Verordnung aus, die danach gelten kann, steht das daneben. */
const anders=(x,r)=>{
  if(x.thema==='versammlung')return /versammlungsst/i.test(x.satz)&&/(?<!\p{L})nicht(?!\p{L})|(?<!\p{L})keine?(?!\p{L})/iu.test(x.satz)&&['ja','offen'].includes(r?.ergebnisse?.find(e=>e.id==='vstaettv')?.stand)?'Aus den Maßen folgt das nicht.':'';
  const k=x.thema==='gebaeudeklasse'?K.klasseAus(x.satz):0;return k&&r?.klasse&&(k<r.klasse.von||k>r.klasse.bis)?'Aus den Maßen folgt etwas anderes.':'';
};
const notiz=(x,r,liste=false)=>'<p class="vs-notiz'+(x.stand==='offen'||anders(x,r)?' ist-frage':'')+'">'+(nurGesagt(x)?liste?'':'<i>Im Projekt festgehalten:</i> ':'<i>'+STAND_WORT[x.stand]+':</i> ')+esc(x.satz)+(anders(x,r)?' <b>'+anders(x,r)+'</b>':'')+quelleKurz(x.beleg)+'</p>';
function mitNotizen(r){
  const da=new Set(r.ergebnisse.map(e=>e.id)),je={},rest=[];for(const x of h.quelle.projekt){const id=(ZU[x.thema]||[]).find(k=>da.has(k));if(id)(je[id]||=[]).push(x);else rest.push(x)}
  return {je,rest};
}
// ---------- Die Seite ----------
const recht=window.TBA_BAURECHT_SEITE?.({...o,hole,eineFrage,schreibe,zeichne:()=>zeichne(),kannFragen:k=>h.werte[k]===undefined&&!!(ANGABE[k]?.frage||FRAGE_MENGE[k])})||null;
function folgt(r){
  if(!r||r.angaben.hoehe===null&&!recht?.hat()||!recht)return '';const {je}=mitNotizen(r),a=recht.ansicht();
  return recht.gilt(a,r.ergebnisse.map(e=>je[e.id]?{...e,notiz:je[e.id].map(x=>notiz(x,r)).join('')}:e))+recht.spaeter(a)+recht.rest(a);
}
function oben(r){
  const leer=!r||r.angaben.hoehe===null&&!recht?.hat();
  return (l.neu.length?'<p class="vs-wechsel"><b>Neu gelesen.</b> Geändert hat sich: '+esc(und(l.neu))+'.</p>':'')+(leer?(l.liest&&!h.gelesen?.am?'<p class="vs-fazit vs-liest">'+esc(liestText())+'</p>':'<h3 class="vs-klasse">'+(st.landFest?'Gebäudeklasse noch offen':'Was gilt, sagt das Land')+'</h3>'+(st.landFest?'<p class="vs-fazit">Sie folgt aus der Höhe des obersten Fußbodens.</p>':'')+(recht?.lauf()||'')):antwort(r)+(recht?.satz()||'')+(recht?.lauf()||''))+(l.liest&&!h.gelesen?.am?'':fragenTeil(r))+(leer?'':recht?.jetzt(recht.ansicht())||'');
}
const rechne=()=>st.landFest&&kann()?P.pruefen(h.werte,lage()):null;
const ohneLand=()=>'<p class="vs-fazit">'+esc(K.ohneWortlaut(L.wen(st.land)))+'</p>';
async function seite(){
  await Promise.all([st.landFest&&kann()?hole(P.gebraucht([st.land])):null,recht?.lade()]);const r=rechne(),v=st.kopf.get(K.BAUORDNUNG[st.land]);
  // Erst das Haus, dann seine Regeln
  setTimeout(()=>void lesen().then(()=>recht?.pruefe({beimOeffnen:true})),0);
  return '<article class="vs-pruef vs-projekt">'+kopf()+'<div class="vs-oben" data-teil="oben" aria-live="polite">'+(st.landFest&&!kann()?ohneLand():oben(r))+'</div><section class="vs-grund" data-teil="grund">'+grund()+'</section><div class="vs-folgt"><div data-ergebnisse data-stand="'+esc(stand())+'">'+folgt(r)+'</div><details class="br-gruppe br-messen"'+(r?'':' hidden')+'><summary><span class="br-name"><b>Nachmessen und Fristen</b></span></summary><div data-unten>'+(r?unten():'')+'</div></details></div>'+
    '<footer class="br-fuss"><div data-bilanz>'+(recht?.bilanz(r&&recht.ansicht())||'')+'</div><p class="vs-dazu vs-druckfuss">'+(r&&v?esc(s(K.fassungLang(v)).replace(/\.$/,''))+'. ':'')+'Für den Entwurf; verbindlich ist der Wortlaut.</p><p class="br-links"><button type="button" class="vs-link" data-start>Alle Vorschriften</button> <button type="button" class="vs-link" data-vp="durchspielen">Mit anderen Maßen durchspielen</button> <button type="button" class="vs-link" data-drucken>Drucken</button></p></footer></article>';
}
/* Solange jemand drückt, zeichnet die Seite nicht: Während das Office liest, kommt alle paar Sekunden ein Ergebnis, und der Knopf unter dem Finger wäre beim Loslassen
   ein anderer; der Tipp ginge verloren. Gezeichnet wird gleich danach, spätestens nach anderthalb Sekunden. Eine Auswahlliste meldet das Loslassen nicht, nur die Wahl. */
let druck=0,danach=0;
const frei=()=>{druck=0;if(danach){clearTimeout(danach);danach=setTimeout(zeichne,0)}};
root.addEventListener('pointerdown',()=>{druck=Date.now()},true);
for(const n of ['click','keydown','pointercancel'])addEventListener(n,frei,true);
addEventListener('change',e=>{if(e.target.matches?.('select'))frei()},true);
addEventListener('pointerup',()=>{const seit=druck;setTimeout(()=>{if(druck===seit)frei()},120)},true);
/* Nach einer Änderung: alles neu, was davon abhängt. Aufgeklapptes bleibt offen, und wer gerade tippt, behält sein Feld. */
function zeichne(){
  if(druck){danach=danach||setTimeout(()=>{druck=0;zeichne()},1500);return}
  clearTimeout(danach);danach=0;const a=$('.vs-projekt');if(!a)return;const r=rechne(),auf=new Set([...a.querySelectorAll('.vs-fakt[open]')].map(d=>d.dataset.fakt)),fokus=document.activeElement,id=a.contains(fokus)?fokus.id:'',g=a.querySelector('[data-teil=grund]'),tippt=id&&g.contains(fokus)&&fokus.matches('input')?fokus.value:null;
  a.querySelector('.vs-das-haus').outerHTML=kopf();a.querySelector('[data-teil=oben]').innerHTML=st.landFest&&!kann()?ohneLand():oben(r);g.innerHTML=grund();for(const d of g.querySelectorAll('.vs-fakt'))if(auf.has(d.dataset.fakt))d.open=true;
  const e=a.querySelector('[data-ergebnisse]');e.innerHTML=folgt(r);e.dataset.stand=stand();a.querySelector('[data-bilanz]').innerHTML=recht?.bilanz(r&&recht.ansicht())||'';a.querySelector('.br-messen').hidden=!r;const u=a.querySelector('[data-unten]');if(r&&!u.contains(document.activeElement)){const offen=new Set([...u.querySelectorAll('details[open]')].map(d=>d.dataset.mess||d.dataset.frist));u.innerHTML=unten();for(const d of u.querySelectorAll('details'))if(offen.has(d.dataset.mess||d.dataset.frist))d.open=true}
  if(id){const f=root.querySelector('#'+CSS.escape(id));if(f){if(tippt!==null)f.value=tippt;f.focus({preventScroll:true})}}
}
const nurStand=()=>{const e=$('[data-vp-stand]');if(e)e.outerHTML=standZeile()};

// ---------- Lesen ----------
const RUHE=5*60000;
async function lesen({neu=false}={}){
  const pid=h.pid;if(!pid||l.liest||!neu&&l.pid===pid&&Date.now()-l.am<RUHE)return;
  const vorher=rechne(),erst=!h.gelesen?.am;Object.assign(l,{liest:true,fehler:'',pid,neu:[]});if(erst)zeichne();else nurStand();let da=false;
  try{
    const {data,error}=await sb.functions.invoke('office-baurecht-ai',{body:{action:'lesen',project_id:pid,...(neu?{neu:true}:{})}});if(error)throw error;l.am=Date.now();if(h.pid!==pid)return;
    if(data?.gelesen&&['gelesen','nichts'].includes(data.status)){h.gelesen=data.gelesen;da=true;o.gelesen?.(data.gelesen)}else if(data?.status==='ohne_ki')l.fehler='Das Lesen der Unterlagen ist noch nicht eingerichtet.';
  }catch(e){console.warn('Baurecht lesen',e?.message);l.fehler='Die Unterlagen ließen sich gerade nicht lesen.';l.am=Date.now()}
  finally{l.liest=false}
  if(h.pid!==pid||!$('.vs-projekt'))return;
  if(da){wieder();await Promise.all([st.landFest&&kann()?hole(P.gebraucht([st.land])):null,recht?.lade()]);const r=rechne();if(!erst&&vorher&&r){const war=new Map(vorher.ergebnisse.map(e=>[e.id,e]));l.neu=r.ergebnisse.filter(e=>{const x=war.get(e.id);return !x||x.wert!==e.wert}).map(e=>e.name).slice(0,5)}o.klasse()}
  // Wer von einem Thema kommt, steht auch nach dem ersten Lesen bei seiner Zeile.
  if(da||erst){zeichne();if(erst&&h.gemeint)root.querySelector('[data-erg="'+CSS.escape(h.gemeint)+'"]')?.scrollIntoView({block:'center'})}else nurStand();
}
async function oeffne(id,seite){
  const w=window.open('','_blank'),f=(await sb.from('minds_work_files').select('name,storage_path').eq('id',id).maybeSingle()).data,u=f?.storage_path?(await sb.storage.from('minds-work').createSignedUrl(f.storage_path,600)).data?.signedUrl:'';
  if(!u){w?.close();return melde('Das Dokument lässt sich nicht öffnen.')}const z=u+(/\.pdf$/i.test(f.name)&&seite?'#page='+seite:'');if(w)w.location=z;else location.assign(z);
}

// ---------- Eingaben ----------
async function klick(b){
  const d=b.dataset;if(d.br)return void recht?.klick(b);
  if(d.vp==='wert')return void(d.feld==='nutzung'?setzeNutzung(d.wert,nutzungen()):trage(d.feld,d.wert));
  if(d.vp==='zurueck')return void schreibe(x=>{const y={...x};delete y[d.feld];if(d.feld==='nutzung')delete y.nutzungen;return y},'Eintrag entfernt.');
  if(d.vp==='ohne'){const u=nutzungen().filter(k=>k!==d.wert);return void setzeNutzung(u[0],u.slice(1))}
  if(d.vp==='haus'){h.wahl=Number(d.wert);merke({je:{...merk().je,[h.pid]:{...merk().je?.[h.pid],gewaehlt:h.quelle.haeuser[h.wahl]?.name||''}}});wieder();await recht?.lade();zeichne();o.klasse();void recht?.pruefe();return}
  if(d.vp==='antwort-weg')return void schreibe(x=>{const l={...x.antworten};delete l[d.wert];return {...x,antworten:l}},'Antwort entfernt.');
  if(d.vp==='lesen')return void lesen({neu:true}).then(()=>recht?.pruefe());
  if(d.vp==='datei')return void oeffne(d.wert,d.seite);
  if(d.vp==='modell')return void oeffneModell(d.wert);
  if(d.vp==='durchspielen')return void o.durchspielen();
}
function geaendert(t){
  if(t.dataset.vpLand!==undefined){if(t.value)void setzeLand(t.value);return true}
  if(t.dataset.vpDazu!==undefined){if(t.value){const u=nutzungen();void setzeNutzung(u[0]||t.value,[...u.slice(1),t.value])}return true}
  if(t.dataset.vpErgaenzen!==undefined){const k=t.value;t.value='';const wo=$('[data-vp-neu]');if(k&&wo){wo.innerHTML='<ul class="vs-fragen">'+(k==='nutzung'?eineFrage({k}):'<li><b>'+esc(ANGABE[k].name)+'</b>'+(ANGABE[k].wahl?knoepfe(k,ANGABE[k].wahl):ANGABE[k].tag?eingabe(k,'',ANGABE[k].name):'<form class="vs-antwort" data-vp-form="'+k+'">'+eingabe(k,null,ANGABE[k].name)+'<button type="submit" class="btn btn-secondary">Übernehmen</button></form>')+(ANGABE[k].hilfe?'<small>'+esc(ANGABE[k].hilfe)+'</small>':'')+'</li>')+'</ul>';wo.querySelector('input,button')?.focus()}return true}
  if(t.dataset.vpFeld){if(!t.closest('[data-vp-form]'))void trage(t.dataset.vpFeld,t.value);return true}
  return false;
}
const uebernehmen=async neu=>{wieder();await schreibe(x=>({...x,...neu}));o.geh({pruefen:'1'})};
function absenden(f){
  if(f.dataset.vpForm==='br')return recht?.absenden(f);const t=f.querySelector('input');
  if(f.dataset.vpForm==='antwort'){const k=f.dataset.k,w=t.value.trim();if(!w)return t.focus();t.blur();return void schreibe(x=>({...x,antworten:{...x.antworten,[k]:{...x.antworten?.[k],text:w.slice(0,280)}}}))}
  if(!t.value.trim())return t.focus();t.blur();void trage(f.dataset.vpForm,t.value)}
/* Auf der Seite eines Themas: was dieses Projekt dazu festhält */
const zuThema=(thema,r)=>(h.quelle?.projekt||[]).filter(x=>P.zurSache(x.thema,thema)).map(x=>notiz(x,r||{})).join('');
return {seite,klick,geaendert,absenden,uebernehmen,zeichne,lesen,zuThema,zeige:thema=>recht?.zeige(thema)||null,auf:k=>recht?.auf(k)};
};
