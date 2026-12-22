/* TBA Office · Machbarkeit, die Blätter (22.12.2026, Claude): A3 quer, in der Art der eigenen Studien des Büros. Grundstück und Baurecht,
   Varianten im Vergleich, Empfehlung, Zeit und Kosten. Alles aus dem Stand der Studie, nichts wird hier eingetragen; keine offenen
   Punkte, denn das Blatt geht zum Bauherrn. Dazu Zeit aus den Mustern des Büros und Kennwerte aus eigenen Kostenberechnungen. */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null),B=root.TBA_MB_BILD||(typeof require!=='undefined'?require('./machbarkeit-bild.js'):null),esc=B.esc;
const s=v=>v===null||v===undefined?'':String(v),de=(n,k=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),ca=n=>'ca. '+de(n>=1000?Math.round(n/10)*10:Math.round(n/5)*5),tag=i=>i.slice(8,10)+'.'+i.slice(5,7)+'.'+i.slice(0,4);
const WERT={bgf:k=>ca(k.bgf)+' m²',blick:k=>'ca. '+de(Math.round(k.blick))+' m',verbauung:k=>Math.round(k.verbauung)+'°',sonnig:k=>Math.round(k.sonnig*100)+' %',frei:k=>ca(k.frei)+' m²',av:k=>de(k.av,2)},NAME={blick:'Fenster zum Blick',verbauung:'Verbauung zwischen den Häusern',sonnig:'Wände mit 4 h Sonne',frei:'Freifläche',av:'A/V-Verhältnis'};
const beschreibe=h=>(h.name||'Haus')+' '+de(Math.max(h.l,h.b),1)+' × '+de(Math.min(h.l,h.b),1)+' m, '+K.DACH[h.dach.form]+(h.dach.form==='flach'?'':' '+de(h.dach.neigung,h.dach.neigung%1?1:0)+'°')+(h.anbau?', mit Vorbau':'');
/* Warum diese: in Zahlen gegenüber der größten, ohne Adjektive. */
function begruendung(liste,nr,an,anteil){
  const v=liste[nr];if(!v)return '';const g=liste.reduce((a,x)=>x.k.bgf>a.k.bgf?x:a),t=['Nr. '+(nr+1)+' hat '+ca(v.k.bgf)+' m² BGF'+(anteil?', '+Math.round(anteil*100)+' % der größten Fläche':'')+'.'];
  if(g!==v){const x=K.schritt(g,v,an),gut=x.teile.filter(y=>y.gut).map(satz),schlecht=x.teile.filter(y=>!y.gut).map(satz);if(gut.length)t.push('Gegenüber Nr. '+(liste.indexOf(g)+1)+' kostet das '+ca(-x.flaeche)+' m² und bringt '+und(gut)+(schlecht.length?', bei '+und(schlecht):'')+'.')}
  const we=v.k.haeuser.reduce((a,h)=>a+h.wohnungen,0);if(we>1)t.push(we+' Wohnungen, im Mittel '+ca(v.k.wohnen/we)+' m² Wohnfläche.');return t.join(' ');
}
const satz=y=>{const m=/^([+−])?(\d[\d.,]*)\s*(.*)$/.exec(y.text)||[],n=m[2]||'';return y.key==='verbauung'?n+'° '+(y.gut?'flachere':'steilere')+' Verbauung zwischen den Häusern':y.key==='blick'?n+' m '+(y.gut?'mehr':'weniger')+' Fenster zum Blick':y.key==='sonnig'?n+' Prozentpunkte '+(y.gut?'mehr':'weniger')+' Wand mit vier Stunden Sonne':y.key==='frei'?n+' m² '+(y.gut?'mehr':'weniger')+' Garten':'ein '+(y.gut?'kleineres':'größeres')+' A/V-Verhältnis'};
const und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l.at(-1);

// ---------- Zeit aus den Mustern ----------
const PLANUNG=[['LPH2','LPH 1 und 2',9],['LPH3','LPH 3',21],['LPH4','LPH 4, Bauantrag',16],['LPH5','LPH 5',23]];
/* vorlagen: aktive Muster des Büros. Die Planung läuft nacheinander, wie im Muster; für die LPH 4 gibt es keines: vier Wochen Antrag, zwölf
   Wochen Behörde, bei einer Befreiung vier mehr. Die Vergabe beginnt zur Hälfte der LPH 5 und läuft in Paketen neben dem Bau weiter; der
   Rohbau startet vierzehn Wochen nach ihrem Beginn, nicht vor dem Ende der LPH 5. Die Bauzeit des Musters gilt für 600 m² BGF; doppelt so
   viel Fläche braucht gut ein Zehntel länger. */
function zeit(vorlagen,start,{bgf=0,befreiung=false}={}){
  const wochen=p=>{const v=(vorlagen||[]).filter(x=>x.phase===p).at(-1),t=(v?.state?.tasks||[]).filter(x=>/^\d{4}-/.test(s(x.start))&&/^\d{4}-/.test(s(x.end)));if(!t.length)return null;return Math.max(1,Math.round((Date.parse(t.reduce((e,x)=>x.end>e?x.end:e,''))-Date.parse(t.reduce((e,x)=>x.start<e?x.start:e,'9')))/6048e5))};
  const out=[];let w=0;for(const [p,name,sonst] of PLANUNG){const n=p==='LPH4'?null:wochen(p),d=(n??sonst)+(p==='LPH4'&&befreiung?4:0);out.push({phase:p,name,von:w,wochen:d,annahme:n===null});w+=d}
  const l5=out.at(-1),muster=wochen('LPH8'),dauer=Math.round((muster||60)*Math.min(1.6,Math.max(.8,((bgf>0?bgf:600)/600)**.15))),vergabe=l5.von+Math.round(l5.wochen/2),bau=Math.max(w,vergabe+14);
  out.push({phase:'LPH6',name:'Vergabe, in Paketen',von:vergabe,wochen:bau-vergabe+Math.round(dauer*.55),annahme:!wochen('LPH6')},{phase:'LPH8',name:'Bau',von:bau,wochen:dauer,annahme:!muster});w=bau+dauer;
  const t0=Date.parse((start||new Date().toISOString().slice(0,10))+'T12:00:00Z');return {teile:out.map(x=>({...x,ab:new Date(t0+x.von*6048e5).toISOString().slice(0,10),bis:new Date(t0+(x.von+x.wochen)*6048e5).toISOString().slice(0,10)})),wochen:w};
}
/* Kennwerte aus eigenen Kostenberechnungen: KG 300 und 400 je m² BGF, netto. liste: [{nummer,name,archiviert,state}], R: kosten-rechnen.js */
function kennwerte(liste,R){
  const out=[];for(const x of liste||[]){try{const c=R.berechne(x.state),bgf=Number(R.dezimal(x.state?.bezug?.BGF)),b=Number(c.kennzahlen?.bauwerkCent||0n)/100;if(!(bgf>0)||!(b>0))continue;const w=b/bgf;if(w<300||w>20000)continue;out.push({nummer:s(x.nummer),name:s(x.name),bgf,wert:w,stand:s(x.state?.kostenstand||x.state?.bezug?.kostenstand),archiviert:!!x.archiviert})}catch{/* eine Kostenberechnung ohne Bezug zählt nicht */}}
  const je=new Map();for(const x of out)if(!je.has(x.nummer)||je.get(x.nummer).archiviert&&!x.archiviert)je.set(x.nummer,x);return [...je.values()].sort((a,b)=>a.wert-b.wert);
}
const mio=n=>de(n/1e6,n<1e7?2:1)+' Mio. €';

// ---------- Blätter ----------
// Was als Maß in die Tabelle gehört; alles andere steht bei den Auflagen.
const MASS=['nutzung','grz','gfz','vollgeschosse','th','gh','bauweise','haustyp','wohnungen','dachform','neigung','grundstueck'];
const rund=n=>{const g=n>=1e6?1e4:n>=1e5?5e3:1e3;return Math.round(n/g)*g},spanne=x=>x.bis>=1e6?de(x.von/1e6,2)+' bis '+de(x.bis/1e6,2)+' Mio. €':de(rund(x.von))+' bis '+de(rund(x.bis))+' €',monat=t=>new Date(t+'T12:00:00Z').toLocaleDateString('de-DE',{month:'long',year:'numeric'}),// Nennt die Kurzfassung kein Maß, steht es dahinter: «Balkone begrenzt: höchstens 2,50 m».
kurzText=x=>{const k=s(x.kurz),w=s(x.wert);return (k.length<=8?w:!/\d/.test(k)&&/\d/.test(w)&&w.length<=64?k+': '+w:k).slice(0,170)};
const kopf=(o,titel,marke,sub,nr,von)=>'<header><span>'+esc([o.projekt.nummer,o.projekt.name].filter(Boolean).join(' ').toUpperCase())+' | MACHBARKEIT</span><span>'+esc(o.datum)+'</span><span>TITUS BERNHARD ARCHITEKTEN BDA</span></header><p class="mbb-marke">'+esc(marke)+'</p><h2>'+esc(titel)+'</h2>'+(sub?'<p class="mbb-sub">'+esc(sub)+'</p>':'')+'<footer><span>'+nr+'/'+von+'</span><span>'+esc(titel)+'</span></footer>';
// Dateinamen zum Lesen: ohne Unterstriche, Daten mit Punkten, am Wort gekürzt.
const kurzQuelle=q=>{const t=s(q?.name).replace(/\.(pdf|jpe?g|png|webp)$/i,'').replace(/_+/g,' ').replace(/\b(\d{2}) (\d{2}) (\d{4})\b/g,'$1.$2.$3').replace(/\s+/g,' ').trim();return t.length<=64?t:t.slice(0,64).replace(/[\s,;(]+\S*$/,'')};
/* o: {projekt:{nummer,name},datum,titel,state,feld,regeln,varianten:[{haeuser,k,name}],empfehlung (Index) oder -1,text,leitsatz,an,groesste,geprueft,zulaessig,zahlen:{kosten,flaechen,we}|null,mitKosten,zeit|null,umgebung:[…],ort,bild (Modell als Bild),karte:{url,x,y,b,h}|null (Lage im Ort),kataster:[{p,nr}],gebaeude,quellen:[…]}
   Ein Bericht für Bauherrschaft und Gemeinde: keine offenen Punkte, keine Namen anderer Projekte. */
function blaetter(o){
  const seiten=[],bf=new Map((o.feld.baufenster||[]).map(b=>[b.id,b.name])),alleBf=new Set((o.state.flaechen||[]).filter(x=>x.art==='baufenster').map(x=>x.id)),fl=o.state.flaechen||[],plan=fl.filter(x=>x.art!=='hoehe'),an=(o.an||[]).filter(x=>x.key!=='bgf').slice(0,3),gf=o.feld.grundstuecke.reduce((a,g)=>a+K.flaeche(g),0),L=K.LAND[o.regeln.land]||K.LAND.andere;
  // Was für ein Baufenster gilt, auf dem hier nicht gebaut wird, steht nicht im Bericht.
  const f=(o.state.festsetzungen||[]).filter(x=>x.stand!=='verworfen'&&x.gilt!=='?'&&!(alleBf.has(x.gilt)&&!bf.has(x.gilt))&&!K.fremd(o.state,x)),quellen=[...new Set(f.map(x=>kurzQuelle(x.quelle)).filter(Boolean))],bild={flaechen:plan,feld:o.feld,regeln:o.regeln},lage={...bild,beschriftet:true,kataster:o.kataster||null,karte:o.planKarte||null},rand=o.kataster?.length||o.planKarte?15:5;
  const lageplan=x=>{const q={...lage,...x},r=B.rahmen({flaechen:plan.filter(y=>y.art==='grundstueck'||bf.has(y.id)),haeuser:q.haeuser},rand);return B.lageplan(q,r)};
  // Maße in die Tabelle, je Baufenster in einer Zeile; was verboten oder verlangt ist, zu den Auflagen.
  const istMass=x=>MASS.includes(x.art)&&(x.art!=='nutzung'||K.wirkungVon(x)!=='verboten'&&!!K.nutzungAus(x.wert)),zeilen=[],zone=new Set(fl.filter(x=>x.art==='zone').map(x=>x.id)),nn=/ m ü\. NN$/;
  for(const x of f.filter(istMass).sort((a,b)=>K.ARTEN.findIndex(q=>q[0]===a.art)-K.ARTEN.findIndex(q=>q[0]===b.art)||zone.has(a.gilt)-zone.has(b.gilt))){const w=K.wertText(x),g=zone.has(x.gilt)?'niedrige Zone':x.gilt&&x.gilt!=='alle'&&bf.size>1?bf.get(x.gilt)||'':'',da=zeilen.find(z=>z.art===x.art&&(z.ziffer===s(x.quelle?.ziffer)||z.wert===w));if(da&&g)da.wert+=' · '+g+' '+w;else if(da){if(!da.wert.split(' · ').includes(w))da.wert+=' · '+w}else zeilen.push({art:x.art,ziffer:s(x.quelle?.ziffer),wert:(g?g+' ':'')+w})}
  // Die Einheit einmal, am Ende.
  for(const z of zeilen){const t=z.wert.split(' · ');if(t.length>1&&t.every(q=>nn.test(q)))z.wert=t.map((q,i)=>i<t.length-1?q.replace(nn,''):q).join(' · ')}
  const alleAuf=K.THEMEN.map(([t,arten])=>[t,f.filter(x=>arten.includes(x.art)&&!istMass(x)&&!K.erklaert(x))]).filter(x=>x[1].length),zeilenVoll=l=>l.reduce((a,[,x])=>a+1.6+x.reduce((b,y)=>b+Math.ceil(kurzText(y).length/44)+.35,0),0);
  // So viele je Thema, wie in drei Spalten auf ein Blatt passen.
  let je=9,auf;do auf=alleAuf.map(([t,l])=>[t,K.wichtigste(l,t==='Weiteres'?Math.min(5,je):je)]);while(zeilenVoll(auf)>98&&--je>2);
  const wieViele=alleAuf.reduce((a,x)=>a+x[1].length,0),gekuerzt=wieViele>auf.reduce((a,x)=>a+x[1].length,0),vieleAuflagen=auf.reduce((a,x)=>a+x[1].length,0)>7,punkt=x=>'<li><b>'+K.WIRKUNG[K.wirkungVon(x)]+'</b><span>'+esc(kurzText(x))+(x.quelle?.ziffer?' <small>'+esc(x.quelle.ziffer)+'</small>':'')+'</span></li>';
  const vs=(o.varianten||[]).slice(0,6),e=vs[o.empfehlung],zs=o.zahlen,mitKosten=!!(zs?.kosten&&o.mitKosten!==false),flst=(o.ort?.flst||[]).map(x=>x.nr).filter(Boolean);
  if(e)seiten.push([o.ort?.text||o.projekt.name||'Machbarkeit','Machbarkeit',[gf?'Grundstück '+ca(gf)+' m²':'',flst.length?(flst.length===1?'Flurstück ':'Flurstücke ')+flst.join(', '):'',o.ort?.gemarkung?'Gemarkung '+o.ort.gemarkung:''].filter(Boolean).join(', '),
    '<div class="mbb-titel"><figure>'+(o.bild?'<img src="'+o.bild+'" alt="Modell des Ortes mit dem Entwurf">':B.ansicht({...bild,haeuser:e.haeuser,umgebung:true,gebaeude:o.gebaeude}))+'</figure><dl><div><dt>Geschossfläche</dt><dd>'+ca(e.k.bgf)+' m² BGF</dd></div><div><dt>Wohnungen</dt><dd>'+e.k.haeuser.reduce((a,h)=>a+h.wohnungen,0)+'</dd></div>'+(mitKosten?'<div><dt>Kostenrahmen, brutto</dt><dd>'+spanne(zs.kosten.brutto)+'</dd></div>':'')+(o.zeit?'<div><dt>Übergabe</dt><dd>'+monat(o.zeit.teile.at(-1).bis)+'</dd></div>':'')+'</dl></div>']);
  if(plan.length)seiten.push(['Was das Baurecht zulässt','Grundstück und Baurecht',[gf?'Grundstück '+ca(gf)+' m²':'',bf.size?(bf.size===1?'ein Baufenster':bf.size+' Baufenster'):''].filter(Boolean).join(', '),
    '<div class="mbb-zwei"><figure>'+lageplan({})+'</figure><div><table class="mbb-tabelle"><tbody>'+zeilen.slice(0,14).map(x=>'<tr><th>'+esc(K.ART.get(x.art))+'</th><td>'+esc(x.wert)+'</td><td class="mbb-ziffer">'+esc(x.ziffer)+'</td></tr>').join('')+'</tbody></table>'+(auf.length&&!vieleAuflagen?'<div class="mbb-auflagen eins">'+auf.map(([t,l])=>'<h4>'+esc(t)+'</h4><ul>'+l.map(punkt).join('')+'</ul>').join('')+'</div>':'')+'<p class="mbb-klein">Abstandsflächen: '+esc(L.quelle)+(quellen.length?'<br>Unterlagen: '+esc(quellen.slice(0,5).join(' · ')):'')+'</p></div></div>']);
  if(auf.length&&vieleAuflagen){
    seiten.push(['Was dabei zu beachten ist','Grundstück und Baurecht',gekuerzt?'Das Wichtigste aus '+wieViele+' Vorschriften. Vollständig in: '+quellen.slice(0,4).join(' · '):'','<div class="mbb-auflagen">'+auf.map(([t,l])=>'<h4>'+esc(t)+'</h4><ul>'+l.map(punkt).join('')+'</ul>').join('')+'</div>']);
  }
  if(vs.length>1){
    const wenig=vs.length<4,umg=B.ansichtsRahmen(vs.map(v=>({...bild,haeuser:v.haeuser,umgebung:false,namen:false,nah:true})));
    seiten.push([vs.length+' Varianten','Vergleich',o.geprueft?de(o.geprueft)+' geprüft, '+de(o.zulaessig)+' davon zulässig, '+vs.length+' im Vergleich':'',
      '<div class="mbb-karten n'+vs.length+(wenig?' wenig':'')+'">'+vs.map((x,i)=>'<article class="'+(i===o.empfehlung?'wahl':'')+'"><h3><b>'+(i+1)+'</b> '+ca(x.k.bgf)+' m² BGF'+(o.groesste?'<span>'+Math.round(x.k.bgf/o.groesste*100)+' % der größten Fläche</span>':'')+'</h3>'+B.ansicht({...bild,haeuser:x.haeuser,umgebung:false,nah:true,rahmen:umg,schrift:.026})+(wenig?lageplan({haeuser:x.haeuser,klein:true}):'')+'<p>'+esc(x.haeuser.map(beschreibe).join('; '))+'.</p><dl>'+an.map(a=>'<div><dt>'+NAME[a.key]+'</dt><dd>'+WERT[a.key](x.k)+'</dd></div>').join('')+'</dl></article>').join('')+(vs.length===4||vs.length===5?'<aside><h4>Zu den Zahlen</h4><p>Alle Flächen sind Näherungswerte am Massenmodell (BGF, wo '+de(o.regeln.licht,2)+' m lichte Höhe stehen), gerundet. Besonnung und Verbauung sind Abschätzungen.</p></aside>':'')+'</div>']);
  }
  if(e){
    const bef=K.befreiungen(K.pruefe(e.haeuser,o.feld,o.regeln)),st=zs?.stell,eng=B.ansichtsRahmen([{...bild,haeuser:e.haeuser,umgebung:false,namen:false,nah:true}]),bh=Math.max(eng.b*2.3,eng.h/.52*1.25),nahe={x:eng.x+eng.b/2-bh/2,y:eng.y+eng.h/2-bh*.26-eng.h*.04,b:bh,h:bh*.52};
    seiten.push(['Empfehlung: Nr. '+(o.empfehlung+1),'Empfehlung',ca(e.k.bgf)+' m² BGF, '+ca(e.k.bri)+' m³ BRI','<div class="mbb-empf"><figure class="a">'+B.ansicht({...bild,haeuser:e.haeuser,umgebung:true,gebaeude:o.gebaeude,rahmen:nahe,schrift:.014})+'</figure><div class="t"><p class="gross">'+esc(o.text)+'</p>'+(o.leitsatz?'<p class="mbb-leit">«'+esc(o.leitsatz)+'»</p>':'')+(bef.length?'<p><b>Dafür ist eine Befreiung nötig.</b> '+esc(bef.join('. '))+'.</p>':'')+
      '<table class="mbb-tabelle"><thead><tr><th></th><th>Maße</th><th>Dach</th><th>Traufe / First</th><th>BGF</th><th>Whg.</th></tr></thead><tbody>'+e.haeuser.map((h,i)=>{const x=e.k.haeuser[i];return '<tr><th>'+esc(h.name||'Haus '+(i+1))+'</th><td>'+de(Math.max(h.l,h.b),1)+' × '+de(Math.min(h.l,h.b),1)+' m</td><td>'+K.DACH[h.dach.form]+(h.dach.form==='flach'?'':' '+de(h.dach.neigung,h.dach.neigung%1?1:0)+'°')+'</td><td>'+de(h.traufe,2)+' / '+de(K.first(h),2)+'</td><td>'+ca(x.bgf)+' m²<small>'+x.ebenen.map(q=>esc(q.name)+' '+de(Math.round(q.flaeche/5)*5)).join(' · ')+'</small></td><td>'+x.wohnungen+'</td></tr>'}).join('')+'</tbody></table>'+(st||o.gk?'<p class="mbb-stell">'+[st?(st.zahl===1?'Ein Stellplatz':st.zahl+' Stellplätze')+' nach den Vorschriften, '+st.je.map(n=>de(n,n%1?1:0)).join(' und ')+' je Wohnung.':'',o.gk?'Gebäudeklasse '+o.gk.klasse+'.':''].filter(Boolean).join(' ')+'</p>':'')+'</div><figure class="s">'+B.schnitt({haeuser:e.haeuser,feld:o.feld,regeln:o.regeln,gebaeude:o.gebaeude})+'</figure><figure class="p">'+lageplan({haeuser:e.haeuser})+'</figure></div>']);
  }
  if(e&&(mitKosten||o.zeit)){
    let t='';const ust=1.19,fl0=zs?.flaechen;
    if(mitKosten){const q=zs.kosten,max=Math.max(...q.zeilen.map(x=>x.bis));t+='<div class="mbb-geld"><div><h4>Kostenrahmen nach DIN 276, brutto</h4><p class="mbb-zahl">'+spanne(q.brutto)+'</p><table class="mbb-tabelle mbb-kosten"><tbody>'+q.zeilen.map(x=>'<tr><th>'+esc(x.kg==='TG'?'':x.kg)+'</th><td>'+esc(x.name)+'</td><td><i><b style="margin-left:'+(x.von/max*100).toFixed(1)+'%;width:'+Math.max(1,(x.bis-x.von)/max*100).toFixed(1)+'%"></b></i></td><td>'+de(rund(x.von*ust))+' bis '+de(rund(x.bis*ust))+' €</td></tr>').join('')+'</tbody></table></div><div><h4>Flächen nach DIN 277</h4><table class="mbb-tabelle"><tbody>'+[['Nutzfläche',fl0.nuf],['Verkehrsfläche',fl0.vf],['Technikfläche',fl0.tf],['Konstruktionsfläche',fl0.kgf]].map(([n,w])=>'<tr><th>'+n+'</th><td>'+ca(w)+' m²</td><td>'+Math.round(w/fl0.bgf*100)+' %</td></tr>').join('')+'<tr><th>Brutto-Grundfläche</th><td>'+ca(fl0.bgf)+' m²</td><td></td></tr></tbody></table><p class="mbb-klein">'+de(Math.round(q.jeBgf/10)*10)+' € je m² BGF im Mittel. Kennwerte aus ausgeführten und geplanten Häusern des Büros, Preisstand '+esc(q.index.replace(/^(\d+)-Q(\d)$/,'$2. Quartal $1'))+'. Eine Spanne vor dem Entwurf, keine Kostenschätzung nach DIN 276; ohne Grundstück und Finanzierung.</p></div></div>'}
    if(o.zeit){const z=o.zeit,t0=Date.parse(z.teile[0].ab+'T12:00:00Z'),ganz=z.wochen*6048e5,jahre=[];for(let j=new Date(t0).getUTCFullYear()+1;Date.UTC(j,0,1)<t0+ganz;j++)jahre.push([j,(Date.UTC(j,0,1)-t0)/ganz*100]);
      t+='<div class="mbb-termine"><h4>Termine</h4><div class="mbb-zeit">'+z.teile.map(x=>'<div><span>'+esc(x.name)+'</span><i>'+jahre.map(([,p])=>'<u style="left:'+p.toFixed(2)+'%"></u>').join('')+'<b style="left:'+(x.von/z.wochen*100).toFixed(2)+'%;width:'+(x.wochen/z.wochen*100).toFixed(2)+'%"></b></i><span>'+tag(x.ab)+' bis '+tag(x.bis)+'</span></div>').join('')+(jahre.length?'<div class="jahre"><span></span><i>'+jahre.map(([j,p])=>'<em style="left:'+p.toFixed(2)+'%">'+j+'</em>').join('')+'</i><span></span></div>':'')+'</div><p class="mbb-klein">Planung nach den Terminplänen des Büros; der Bauantrag mit vier Wochen, die Behörde mit zwölf angenommen'+(z.teile.find(x=>x.phase==='LPH4')?.wochen>16?', dazu vier Wochen für die Befreiung':'')+'. Die Bauzeit folgt der Fläche.</p></div>'}
    seiten.push([mitKosten&&o.zeit?'Kosten und Termine':mitKosten?'Was es kostet':'Wie lange es dauert','Ausblick','Für Nr. '+(o.empfehlung+1)+', '+ca(e.k.bgf)+' m² BGF','<div class="mbb-ausblick'+(mitKosten&&o.zeit?'':' eins')+'">'+t+'</div>']);
  }
  const um=(o.umgebung||[]).filter(x=>x.stand!=='fehlt').slice(0,8);
  if(um.length){const c=o.karte,eigen=c?o.feld.grundstuecke.map(p=>'<path d="'+p.map((q,i)=>(i?'L':'M')+(q[0]-c.x).toFixed(1)+' '+(c.y+c.h-q[1]).toFixed(1)).join('')+'Z"/>').join(''):'';
    seiten.push(['Was um das Grundstück herum gilt','Umgebung','','<div class="mbb-umgebung'+(c?'':' ohne')+'">'+(c?'<figure><img src="'+esc(c.url)+'" alt="Lage im Ort"><svg viewBox="0 0 '+c.b+' '+c.h+'" preserveAspectRatio="none" aria-hidden="true">'+eigen+'</svg></figure>':'')+'<div class="mbb-umg">'+um.map(x=>'<article><h4>'+esc(x.titel)+'</h4><p>'+esc(x.satz)+'</p><small>'+esc(x.quelle)+'</small></article>').join('')+'</div></div>'+(o.quellen?.length?'<p class="mbb-klein">'+o.quellen.map(esc).join(' · ')+'</p>':'')]);
  }
  return seiten.map(([t,m,u,inhalt],i)=>'<section class="mb-blatt" aria-label="Blatt '+(i+1)+': '+esc(t)+'">'+kopf(o,t,m,u,i+1,seiten.length)+inhalt+'</section>').join('');
}
const api={blaetter,begruendung,beschreibe,zeit,kennwerte,WERT,NAME,ca,mio};
root.TBA_MB_BLATT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
