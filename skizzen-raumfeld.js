/* TBA Office · Skizzenbuch, das Modell neben der Skizze (23.12.2026, Claude; Edgar Martínez: «como en Archicad que puedo dibujar … y se ve
   inmediatamente en 3D»). Was auf dem Blatt an Baukörpern steht, steht hier im Raum: auf dem Gelände der Studie, zwischen den Nachbarn, und die
   Skizze liegt darunter auf dem Boden. Daneben Fläche, Ausnutzung und Kosten und die Regeln des Bebauungsplans, die an dieser Stelle gelten. Es
   geht in beide Richtungen: Wer im Modell zieht, verschiebt die Zeichnung. Jedes Transparentpapier ist eine Variante; mit Wänden ist es ein
   Geschoss, und das Modell ist offen bis zu dem, an dem gerade gezeichnet wird.
   Rechnen: machbarkeit-kern.js und machbarkeit-kosten.js, Zeigen: machbarkeit-3d.js; geladen erst, wenn jemand baut. Ohne Studie gibt es Meter und
   Flächen, aber kein Baurecht. Die Kosten sind ein Rahmen zum Vergleichen; gerechnet wird in der Kostenberechnung. window.TBA_SKIZZE_RAUMFELD. */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,R=window.TBA_SKIZZE_RAUM,G=window.TBA_SKIZZE_GRUNDRISS,A=window.TBA_AUFBAUTEN_KERN,B=window.TBA_SKIZZE_BAUTEILE,TR=window.TBA_SKIZZE_TREPPEN,DA=window.TBA_SKIZZE_DACH,s=v=>v===undefined||v===null?'':String(v);
const RECHNEN=['machbarkeit-quer.js?v=1','machbarkeit-kern.js?v=16','machbarkeit-kosten.js?v=2','kosten-rechnen.js?v=office10'],ZEIGEN=['machbarkeit-bild.js?v=6','machbarkeit-3d.js?v=9'],STIL='machbarkeit-3d.css?v=2';
const de=(n,k=0)=>n.toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),zahl=t=>Number(s(t).replace(/\./g,'').replace(',','.')),flaeche=R.flaeche;
const da=n=>document.querySelector('script[src*="/'+n.split('?')[0]+'?"],link[href*="/'+n.split('?')[0]+'?"]');
const lade=n=>da(n)?Promise.resolve():new Promise((ok,nein)=>{const css=/\.css\?/.test(n),e=document.createElement(css?'link':'script');e.onload=()=>ok();e.onerror=()=>{e.remove();nein(Error('Das Modell lässt sich gerade nicht laden. Bitte mit Netz noch einmal.'))};if(css){e.rel='stylesheet';e.href='./'+n}else{e.async=false;e.src='./'+n}document.head.append(e)});

/* o: {h (der Tisch), sb, projekt, skizze, tafel, bauen, d(), blatt(), melde, merker, el, esc, I, wechsle(blatt), fort(nachricht,adresse), blattname} */
function neu(o){
  const {el,esc}=o;let feld=null,modell=null,r=null,netz=null,studie=null,eigene=null,ort=null,uhr=0,bodenUhr=0,tot=false,blick='suedwest',auf=false;
  const grund=()=>R.grund(o.d()),MB=()=>window.TBA_MACHBARKEIT;
  // Ohne Studie: ebenes Gelände, keine Vorschriften
  const frei=()=>{const B=MB(),f=B.feldAus(B.normal({}));return {M:B,feld:f.feld,regeln:{...f.regeln,wohnung:95},vorgaben:{hoehe:3,je:{}},frei:true}};
  let rFrei=null;const recht=()=>{const x=grund();return x?.art==='lage'&&r?r:MB()?(rFrei||(rFrei=frei())):null};

  // ---------- Studie und Kennwerte ----------
  /* Beim Öffnen einer Skizze mit Lageplan und beim Griff zum Werkzeug: Rechnen kann man dann schon, das Modell kommt erst mit dem Feld.
     neu: die Studie noch einmal holen, nachdem ihr Lageplan auf den neuen Stand gekommen ist. */
  let rechnen=null,lauf=null,fuer='';
  const rechenwerk=()=>rechnen||(rechnen=(async()=>{for(const n of RECHNEN)await lade(n);void kennwerte()})().catch(e=>{rechnen=null;throw e}));
  async function vorbereiten(neu=false){
    try{
      await rechenwerk();const x=grund(),id=x?.art==='lage'?s(x.studie):'';
      if(neu||id!==fuer){fuer=id;if(!neu){studie=r=netz=null}lauf=id?holeStudie(id):null}
      if(lauf)await lauf;zeigeWerte();if(auf)zeichne();o.bauen.leiste();
    }catch(e){fuer='';lauf=null;console.warn('Raum',e);throw e}
  }
  async function holeStudie(id){
    const {data,error}=await o.sb.from('office_machbarkeiten').select('id,titel,state').eq('id',id).maybeSingle();if(error)throw Error(error.message);if(tot||id!==fuer)return;
    if(!data)return void o.melde('Die Studie zu diesem Lageplan gibt es nicht mehr. Gemessen wird weiter, geprüft nicht.',{ms:6000});
    const st=MB().normal(data.state),f=MB().feldAus(st),x=grund(),jetzt=R.lageAus({id:data.id,titel:data.titel,state:data.state});studie=data;r={M:MB(),feld:f.feld,regeln:{...f.regeln,wohnung:Number(st.vorgaben.wohnung)||95},vorgaben:MB().vorgabenAus(st,f.feld,f.regeln),st};netz=R.netzAus(f.feld);ort=null;
    if(jetzt&&x&&JSON.stringify([jetzt.f,jetzt.geo])!==JSON.stringify([x.f,x.geo]))o.lageAlt?.(data.id);
  }
  async function kennwerte(){try{const {data,error}=await o.sb.from('office_kosten_instances').select('project_number,project_name,is_archived,state').order('is_archived').limit(60);if(error)throw Error(error.message);eigene=window.TBA_MB_KOSTEN.eigene((data||[]).map(x=>({nummer:x.project_number,name:x.project_name,archiviert:x.is_archived,state:x.state})),window.TBA_KOSTEN_RECHNEN);zeigeWerte()}catch(e){console.warn('Kennwerte',e.message);eigene=[]}}
  const umfeld=()=>{const x=grund();return x?.art==='lage'&&r?{r,netz}:null};

  // ---------- Rechnen ----------
  function kosten(bgf){const C=window.TBA_MB_KOSTEN;if(!C||!eigene?.length||!(bgf>0))return null;const a={standard:'buero',kennwert:null,boden:null,stellplaetze:0,tg:35000,unvorhergesehen:0,anteil:{},...(r?.st?.annahmen||{})},gf=(r?.feld.grundstuecke||[]).reduce((x,g)=>x+flaeche(g),0);const k=C.rahmen(eigene,{bgf,grund:gf,standard:a.standard,kennwert:a.kennwert,boden:a.boden,stellplaetze:a.stellplaetze,tg:a.tg,unvorhergesehen:a.unvorhergesehen,anteil:a.anteil});return k?k.brutto:null}
  function stand(blatt){const x=grund(),q=recht();if(!x||!q)return null;const hs=R.haeuser(o.d(),x,q,blatt);if(!hs.length)return {hs,leer:true,frei:!!q.frei};const e=R.rechne(hs,q);return {hs,...e,frei:!!q.frei,kosten:kosten(e.k.bgf),wert:art=>e.p.filter(p=>p.art===art)}}
  /* Was gezeichnet ist, Geschoss für Geschoss: offen bis zu dem, an dem gerade gezeichnet wird. fuss: der Fußboden im Erdgeschoss in m ü. NN, aus dem
     Haus, in dem die Wände stehen, sonst aus dem Gelände darunter */
  function gebaut(hs=[],alle=false){
    const d=o.d(),b=o.blatt(),l=R.gebaut(d,b,{bis:!alle&&R.hatWaende(d,b)?R.geschossVon(K.blattVon(d,b)):Infinity});if(!l.length)return null;const p=l.flatMap(g=>[...g.waende.flatMap(w=>[w.a,w.b]),...g.decken.flatMap(q=>q.p),...g.treppen.map(q=>q.m)]);if(!p.length)return null;
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),mitte=[(x0+x1)/2,(y0+y1)/2],q=recht(),um=hs.filter(h=>q?.M.innen(mitte,q.M.ecken(h))),boden=q?.M.gelaendeAn(q.feld.gelaende,...mitte)||0,fuss=um.length?um[0].eg:boden+.15;
    return {l,mitte,weit:Math.max(26,Math.hypot(x1-x0,y1-y0)*2.7),fuss,huelle:new Set(hs.filter(h=>p.some(w=>q?.M.innen(w,q.M.ecken(h)))).map(h=>h.id))};
  }
  const mio=k=>{const C=window.TBA_MB_KOSTEN,f=n=>C.sagen(n);return k.von>=1e6||k.bis>=1e6?de(k.von/1e6,2)+' bis '+de(k.bis/1e6,2)+' Mio. €':de(f(k.von))+' bis '+de(f(k.bis))+' €'};
  const satz=p=>(p.wer&&!p.text.includes(p.wer)?p.wer+': ':'')+p.text;

  // ---------- Das Feld ----------
  function rahmen(){
    feld=el('<aside class="sz-raum" aria-label="Im Raum" data-rollt><div class="sz-raum-bild" data-modell><p class="sz-raum-wartet" data-wartet>Das Modell wird aufgestellt …</p></div><div class="sz-raum-blick" role="group" aria-label="Blick">'+[['suedwest','Modell'],['strasse','Straße'],['oben','Oben']].map(([k,n])=>'<button type="button" data-blick="'+k+'" aria-pressed="'+(k===blick)+'">'+n+'</button>').join('')+'<button type="button" data-dachan aria-pressed="false" title="Dach zeigen oder abnehmen" hidden>Dach</button></div><button type="button" class="sz-raum-zu" data-raumzu aria-label="Modell schließen">'+o.I.plus+'</button><div class="sz-raum-text" data-werte></div></aside>');
    o.h.after(feld);
    feld.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const q=b.dataset;if('raumzu' in q)return schliesse();if(q.blick){blick=q.blick;modell?.blick(blick);feld.querySelectorAll('[data-blick]').forEach(x=>x.setAttribute('aria-pressed',x===b))}if('dachan' in q){dachAn=!zeigtDach();zeichne()}if(q.blatt)o.wechsle(q.blatt);if('uebernehmen' in q)void uebernehmen(b);if('produkte' in q){b.disabled=true;void o.insProjekt(alleProdukte()).finally(()=>{if(b.isConnected)b.disabled=false})}if('studie' in q)o.fort({kind:'machbarkeit'},'./machbarkeit.html?projekt='+encodeURIComponent(o.projekt.id))});
  }
  function zeigeWerte(){
    if(!feld||tot)return;const x=grund(),v=stand(o.blatt());if(!v)return schreib('<p class="sz-hilfe">'+(x?'Einen Augenblick …':'Ein Baukörper braucht einen Maßstab oder einen Lageplan.')+'</p>');
    const gr=grundrisse();if(v.leer&&gr)return schreib(gr+varianten());if(v.leer)return schreib('<p class="sz-raum-leer">Auf diesem Blatt steht noch nichts.</p><p class="sz-hilfe">Unten wählen, was entsteht, zum Beispiel Baukörper, Wand oder Fenster. Dann zeichnen.</p>'+varianten());
    const n=Math.max(...v.hs.map(h=>h.gg?0:Math.round((h.traufe-h.eg)/h.hoehe))),eins=(t,w,k='')=>'<div class="'+k+'"><dt>'+t+'</dt><dd>'+w+'</dd></div>',nutz=art=>{const p=v.wert(art).map(y=>y.wert);return p.length?de(Math.max(...p),2):''},hoechst=art=>r&&!v.frei&&r.regeln[art]?'<small>von '+de(r.regeln[art],2)+'</small>':'';
    const schlecht=v.schlecht,gut=v.p.filter(p=>p.gut&&!p.offen),grz=nutz('grz'),gfz=nutz('gfz');
    schreib('<dl class="sz-raum-zahlen">'+eins('BGF',de(v.k.bgf)+' m²')+(grz?eins('GRZ',grz+hoechst('grz'),!v.wert('grz').every(p=>p.gut)?'schlecht':'')+eins('GFZ',gfz+hoechst('gfz'),!v.wert('gfz').every(p=>p.gut)?'schlecht':''):eins('Grundfläche',de(v.k.grund)+' m²')+eins('Geschosse',s(n)))+(v.kosten?eins('Kostenrahmen, brutto',mio(v.kosten),'breit'):'')+'</dl>'+
      (v.frei?'':schlecht.length?'<ul class="sz-raum-regeln schlecht">'+schlecht.map(p=>'<li>'+esc(satz(p))+(p.befreiung?' <small>Befreiung nötig</small>':'')+'</li>').join('')+'</ul>':'<p class="sz-raum-gut">'+o.I.haken+'<span>Hält ein, was der Bebauungsplan hier verlangt.</span></p>')+
      gr+varianten()+(v.frei?'':'<details class="sz-raum-alle"><summary>Geprüft: '+gut.length+' von '+(gut.length+schlecht.length)+' eingehalten</summary><ul>'+gut.map(p=>'<li>'+esc(satz(p))+'</li>').join('')+'</ul></details><div class="sz-raum-knoepfe"><button type="button" class="btn" data-uebernehmen>In die Studie übernehmen</button><button type="button" class="btn btn-quiet" data-studie>Studie öffnen</button></div>')+
      (v.kosten?'<p class="sz-raum-fuss">Kostenrahmen aus den eigenen Häusern je m² BGF, ohne Grundstück; zum Vergleichen, nicht als Kostenberechnung.</p>':''));
  }
  // Räume mit Namen, Belägen und Wandfläche, für die Produkte
  const raeumeMit=(g,m)=>m.raeume.map(r=>{const n=g.namen.find(x=>G.imRaum(x.ort,r));return {name:n?.t||'',flaeche:r.flaeche,bb:n?.bb||null,wb:n?.wb||null,wand:n?.wb?G.wandflaeche(r,g,g.hoehe-g.decke):0}});
  // Alle Geschosse zusammen: was als Vorschlag in die Produkte des Projekts geht
  const alleProdukte=()=>{const je=new Map();for(const g of gebaut([],true)?.l||[]){const m=G.mengen(g);for(const p of A.produkte({typen:m.typen,decken:m.decken,oeffnungen:g.oeffnungen,raeume:raeumeMit(g,m)},o.typen())){const e=je.get(p.id+p.einheit);if(e){e.menge+=p.menge;for(const w of p.wo)if(!e.wo.includes(w))e.wo.push(w)}else je.set(p.id+p.einheit,p)}}return [...je.values()]};
  // Räume, Flächen und Mengen des Geschosses, an dem gezeichnet wird; darunter das ganze Haus, wenn es mehrere sind
  function grundrisse(){
    const x=gebaut();if(!x)return '';const jetzt=x.l.at(-1),haus=gebaut([],true).l.map(g=>G.mengen(g)),zeile=(n,w,k='')=>'<tr'+(k?' class="'+k+'"':'')+'><td>'+n+'</td><td>'+w+'</td></tr>',m2=n=>de(n,n<10?2:1)+' m²',m=G.mengen(jetzt),typen=(l,was)=>l.map(t=>{const q=A.finde(t.typ,o.typen());return {n:q?A.ARTEN[q.art].name:was,k:q?A.titel(q)+' · '+A.cm(q):'eigene Dicke',f:t.flaeche}}).sort((a,b)=>b.f-a.f),summe=f=>haus.reduce((a,q)=>a+f(q),0),decken=[...m.decken.reduce((a,q)=>a.set(q.typ,(a.get(q.typ)||0)+q.flaeche),new Map())].map(([typ,flaeche])=>({typ,flaeche}));
    const prod=A.produkte({typen:m.typen,decken,oeffnungen:jetzt.oeffnungen,raeume:raeumeMit(jetzt,m)},o.typen()),menge=p=>p.einheit==='St'?p.menge+' St':m2(p.menge);
    const k=!R.bauten(o.d()).length&&m.bgf>0?kosten(summe(q=>q.bgf)):null;
    return '<h3 class="sz-raum-titel">'+esc(jetzt.name)+'</h3>'+(m.bgf>0?'<dl class="sz-raum-zahlen"><div><dt>BGF</dt><dd>'+m2(m.bgf)+'</dd></div><div><dt>Raumfläche</dt><dd>'+m2(m.nrf)+'</dd></div><div><dt>Räume</dt><dd>'+m.raeume.length+'</dd></div>'+(k?'<div class="breit"><dt>Kostenrahmen, brutto</dt><dd>'+mio(k)+'</dd></div>':'')+'</dl>':'<p class="sz-hilfe">Schließen sich die Wände, stehen hier Räume und Flächen.</p>')+'<table class="sz-raum-mengen"><tbody>'+[...typen(m.typen,'Wand'),...typen(decken,'Decke')].map(t=>zeile(esc(t.n)+'<small>'+esc(t.k)+'</small>',m2(t.f))).join('')+(m.fensterzahl?zeile(m.fensterzahl+(m.fensterzahl===1?' Fenster':' Fenster'),m2(m.fenster)):'')+(m.tueren?zeile(m.tueren+(m.tueren===1?' Tür':' Türen'),''):'')+m.treppen.map(t=>zeile('Treppe<small>'+esc(TR.FORMEN.find(f=>f[0]===t.form)[1]+' · '+TR.beschrieben(t))+'</small>',de(t.b,2)+' m')).join('')+m.daecher.map(r=>zeile('Dach<small>'+esc(DA.FORMEN.find(f=>f[0]===r.form)[1]+(r.n?' '+Math.round(r.n)+'°, geneigt gemessen':''))+'</small>',m2(r.flaeche))).join('')+(haus.length>1?zeile('Alle '+haus.length+' Geschosse, BGF',m2(summe(q=>q.bgf)),'summe'):'')+'</tbody></table>'+(prod.length?'<h3 class="sz-raum-titel">Produkte</h3><table class="sz-raum-mengen"><tbody>'+prod.map(p=>zeile(esc(p.n)+'<small>'+esc(p.wo.join(', '))+'</small>',menge(p))).join('')+'</tbody></table>'+(o.insProjekt?'<div class="sz-raum-knoepfe"><button type="button" class="btn" data-produkte>In die Produkte des Projekts</button></div>':''):'');
  }
  // Neu geschrieben wird nur, was sich geändert hat: Ein Knopf unter dem Finger bleibt derselbe Knopf, und was aufgeklappt ist, bleibt offen.
  let steht='';function schreib(html){const e=feld.querySelector('[data-werte]');if(html===steht&&e.childElementCount)return;const offen=e.querySelector('details')?.open;steht=html;e.innerHTML=html;if(offen){const q=e.querySelector('details');if(q)q.open=true}}
  // Jedes Transparentpapier mit Häusern ist eine Variante.
  function varianten(){
    const l=o.d().blaetter.filter(b=>R.bauten(o.d(),b.id).length);if(l.length<2)return '';const jetzt=o.blatt();
    return '<table class="sz-raum-varianten"><thead><tr><th>Variante</th><th>BGF</th><th>'+(eigene?.length?'Kosten':'GRZ')+'</th><th></th></tr></thead><tbody>'+l.map(b=>{const v=stand(b.id);if(!v||v.leer)return '';const g=v.wert('grz').map(p=>p.wert);return '<tr'+(b.id===jetzt?' aria-current="true"':'')+'><td><button type="button" data-blatt="'+esc(b.id)+'">'+esc(o.blattname(b))+'</button></td><td>'+de(v.k.bgf)+' m²</td><td>'+(v.kosten?'ca. '+(v.kosten.mitte>=1e6?de(v.kosten.mitte/1e6,1)+' Mio. €':de(window.TBA_MB_KOSTEN.sagen(v.kosten.mitte))+' €'):g.length?de(Math.max(...g),2):'')+'</td><td class="'+(v.frei?'':v.schlecht.length?'schlecht':'gut')+'">'+(v.frei?'':v.schlecht.length?v.schlecht.length+(v.schlecht.length===1?' Punkt':' Punkte'):'passt')+'</td></tr>'}).join('')+'</tbody></table>';
  }

  // ---------- Das Modell ----------
  // Wo es steht: am Grundstück der Studie; ohne Studie um das Gezeichnete herum
  function platz(){
    const x=grund();if(!x)return null;if(x.art==='lage'){const g=(r?.feld.grundstuecke||[]).flat(),p=g.length?g:[[x.geo[0],x.geo[1]-x.geo[3]],[x.geo[0]+x.geo[2],x.geo[1]]],xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);return {mitte:[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2],radius:Math.max(34,Math.min(Math.hypot(x.geo[2],x.geo[3])/2,Math.hypot(w,h)*1.05)),weit:Math.max(60,Math.hypot(w,h)*2.1)}}
    let k=K.leer();for(const e of o.d().dinge.values())if(e.a==='e')k=K.vereint(k,K.ausmass(e));if(K.istLeer(k))k=K.inhalt(o.d());if(K.istLeer(k))k=[0,0,100,80];const a=R.zuPlan(x,[k[0],k[3]]),b=R.zuPlan(x,[k[2],k[1]]),d=Math.hypot(b[0]-a[0],b[1]-a[1]);return {mitte:[(a[0]+b[0])/2,(a[1]+b[1])/2],radius:Math.max(26,d*1.3),weit:Math.max(62,d*3.1)};
  }
  // Die Skizze selbst liegt auf dem Boden: Bäume, Wege, Notizen, alles außer Plan und Häusern.
  function aufBoden(p){
    const x=grund(),k=R.mmJeMeter(x),m=R.zuPapier(x,p.mitte),h=p.radius*k,feld1=[m[0]-h,m[1]-h,m[0]+h,m[1]+h],d=o.d();if(x.d||![...d.dinge.values()].some(q=>['s','g','f','k','t'].includes(q.a)&&K.blattVon(d,q.b)?.da!==0))return null;
    const t=M.bild(d,{lang:1500,feld:feld1,ohnePapier:true,ohneRaster:true,ohneUnterlagen:true,ohneBauteile:true,ohneMarken:true,ohneSchleier:true});return {bild:t.bild,m:2*p.radius/t.bild.width,x:p.mitte[0]-p.radius,y:p.mitte[1]+p.radius,dreh:0,dicht:.92};
  }
  function ortDaten(p){const f=r?.st?.flaechen||[],q=recht();return {mitte:p.mitte,radius:p.radius,boden:(x,y)=>q.M.gelaendeAn(q.feld.gelaende,x,y),flaechen:grund()?.art==='lage'?f:[],flurstuecke:grund()?.art==='lage'?f.filter(a=>a.art==='grundstueck').map(a=>({p:a.p})):[],gebaeude:[],umrisse:grund()?.art==='lage'?(r?.feld.nachbarn||[]).filter(n=>n.h>0).map(n=>({p:n.p,h:n.h})):[],breite:r?.st?.grundlage.breite||48,nord:r?.st?.grundlage.nord||0,ueber:aufBoden(p),fein:2048}}
  async function aufstellen(){
    if(modell||!feld)return;await vorbereiten();await lade(STIL);for(const n of ZEIGEN)await lade(n);if(!feld||tot)return;
    try{modell=await window.TBA_MB_3D.einrichten(feld.querySelector('[data-modell]'),{darf:()=>true,haus:id=>o.bauen.waehle(id===o.bauen.wahl?'':id),ziehen:(id,d,vor)=>o.bauen.imRaum('schieben',id,d,vor),strecken:(id,seite,d,vor)=>o.bauen.imRaum('wand',id,[seite,d],vor),hoehe:(id,d,vor)=>o.bauen.imRaum('hoch',id,d,vor),losgelassen:()=>o.bauen.imRaum('fertig'),verloren:()=>{modell?.schliesse();modell=null;ort=null;setTimeout(()=>void aufstellen().then(zeichne),500)}})}
    catch(e){const w=feld?.querySelector('[data-wartet]');if(w)w.textContent=/3D/.test(s(e?.message))?e.message:'Das Modell lässt sich hier nicht zeigen. Die Zahlen stimmen trotzdem.';throw e}
    feld?.querySelector('[data-wartet]')?.remove();
  }
  function zeichne(){
    if(!modell||!feld||tot)return;const p=platz(),q=recht();if(!p||!q)return;const v=stand(o.blatt()),neuer=!ort||Math.hypot(p.mitte[0]-ort.mitte[0],p.mitte[1]-ort.mitte[1])>ort.radius*.35||p.radius>ort.radius*1.35;
    if(neuer){const erst=!ort;ort=p;modell.ort(ortDaten(p));modell.zeigeAuf(p.mitte,p.weit);if(erst)modell.blick(blick)}
    // Beginnt der Grundriss, kommt der Blick näher.
    const gb=gebaut(v?.hs);if(gb&&!nah){nah=true;modell.zeigeAuf(gb.mitte,gb.weit)}else if(!gb)nah=false;
    const knopf=feld.querySelector('[data-dachan]'),mitDach=!!gb&&zeigtDach();knopf.hidden=!gb?.l.some(g=>g.daecher.length);knopf.setAttribute('aria-pressed',mitDach);
    const vonUnten=(l,i)=>i&&l[i-1].n===l[i].n-1?l[i-1].treppen.map(q=>G.treppenloch(q,l[i-1].hoehe)):[];
    const bauteile=gb?{teile:gb.l.flatMap((g,i)=>G.koerper({...g,darueber:i<gb.l.length-1,loecher:vonUnten(gb.l,i),mitDach})),hoehe:gb.fuss,raeume:raumnamen(gb.l.at(-1)),boeden:gb.l.flatMap(g=>boeden(g))}:null;
    modell.vorhaben({bauteile,durchsichtig:gb?.huelle,flaechen:grund()?.art==='lage'?(r?.st?.flaechen||[]):[],feld:q.feld,regeln:q.regeln,haeuser:v?.hs||[],auswahl:o.bauen.wahl,raum:!q.frei&&!gb,abstand:!q.frei&&!gb,schlecht:new Set((v?.schlecht||[]).map(y=>y.haus).filter(Boolean)),namen:false});
  }
  let nah=false;
  /* Mit Dach ist das Haus fertig, ohne schaut man hinein: Es liegt auf, solange man am Dach arbeitet; wer es anders will, tippt auf «Dach», bis zum
     nächsten Werkzeug. */
  let dachAn=null,dachFuer='';const zeigtDach=()=>{const mo=o.bauen.modus();if(mo!==dachFuer){dachFuer=mo;dachAn=null}return dachAn??mo==='dach'};
  // Der Boden eines Raums in der Farbe seines Produkts
  const boeden=g=>{const l=g.namen.filter(n=>n.bb?.f);if(!l.length)return [];return G.raeume(g.waende).raeume.flatMap(r=>{const n=l.find(x=>G.imRaum(x.ort,r));return n?[{f:n.bb.f,tri:G.dreiecke(r.p,r.loecher).flat().map(p=>[...p,g.z0+.012])}]:[]})};
  function raumnamen(g){const x=grund();return K.reihe(o.d(),g.b.id).filter(e=>e.a==='e'&&e.e==='raum'&&e.t).map(e=>({text:e.t,p:[...R.zuPlan(x,[e.x,e.y]),g.z0+g.hoehe-g.decke]}))}
  // Während man zeichnet, folgt das Modell sofort; die Skizze auf dem Boden folgt, sobald die Hand ruht.
  function frisch(){if(!auf)return;if(!uhr)uhr=requestAnimationFrame(()=>{uhr=0;zeichne();zeigeWerte()});clearTimeout(bodenUhr);bodenUhr=setTimeout(()=>{if(modell&&ort&&auf)modell.karte(ortDaten(ort))},650)}

  // ---------- Auf und zu ----------
  async function oeffne(){
    if(auf||tot)return;auf=true;o.merker.schreib('raum',true);if(!feld)rahmen();feld.hidden=false;o.h.classList.add('mit-raum');o.beiWechsel?.(true);zeigeWerte();
    try{await vorbereiten();zeigeWerte();await aufstellen();zeichne()}catch(e){console.warn('Modell',e);if(!modell)o.melde(e?.message||'Das Modell lässt sich gerade nicht zeigen.',{ms:5000})}
  }
  function schliesse({merken=true}={}){if(!auf)return;auf=false;if(merken)o.merker.schreib('raum',false);o.h.classList.remove('mit-raum');feld.hidden=true;o.beiWechsel?.(false)}

  // ---------- In die Studie ----------
  async function uebernehmen(knopf){
    const v=stand(o.blatt());if(!v||v.leer||!studie)return;knopf.disabled=true;const name=('Skizze: '+(s(o.skizze.titel).trim()||o.blattname(o.d().blaetter.find(b=>b.id===o.blatt())||{}))).slice(0,60),haeuser=v.hs.map((h,i)=>{const {gruppe,...x}=h;return {...x,id:'h'+(i+1)}});
    try{
      for(let n=0;n<3;n++){const {data,error}=await o.sb.from('office_machbarkeiten').select('state,server_revision').eq('id',studie.id).single();if(error)throw Error(error.message);const st=data.state,l=Array.isArray(st.varianten)?st.varianten:[],id='s'+s(o.skizze.id).slice(0,8)+o.blatt();
        const neuL=[...l.filter(x=>x.id!==id),{id,name,haeuser,skizze:o.skizze.id}];if(neuL.length>40)throw Error('Die Studie hat schon 40 Varianten.');const u=await o.sb.from('office_machbarkeiten').update({state:{...st,varianten:neuL}}).eq('id',studie.id).eq('server_revision',data.server_revision).select('server_revision');if(u.error)throw Error(u.error.message);
        if(u.data?.length){o.melde('«'+name+'» steht jetzt bei den Varianten der Studie.',{ms:5200});return}}
      throw Error('Die Studie wird gerade geändert. Bitte noch einmal.');
    }catch(e){console.warn('Übernehmen',e);o.melde('Nicht übernommen: '+s(e?.message),{ms:6000})}finally{if(knopf.isConnected)knopf.disabled=false}
  }
  function zerstoere(){tot=true;clearTimeout(bodenUhr);cancelAnimationFrame(uhr);modell?.schliesse();modell=null;feld?.remove();feld=null}
  return {vorbereiten,umfeld,oeffne,schliesse,frisch,zerstoere,stand,get auf(){return auf},get modell(){return modell},get studie(){return studie}};
}
window.TBA_SKIZZE_RAUMFELD=Object.freeze({neu});
})();
