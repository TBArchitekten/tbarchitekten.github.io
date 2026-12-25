/* TBA Office · Machbarkeit, der Übergang ins Projekt (22.12.2026, Claude; Edgar Martínez: auch für die Leistungsphasen 1 und 2 weiter
   gehen als andere). Was die Studie schon belegt, was die Angaben zum Projekt ihr entgegenhalten, was die Gemeinde klären muss und welche
   Fachplaner dieses Haus braucht. Gesagt wird nur, was aus Studie und Angaben folgt; was ein Mensch tun muss, steht als offen da.
   Ohne DOM und ohne Netz: window.TBA_MB_PROJEKT, in Node module.exports (Tests). */
(function(root){
'use strict';
const K=root.TBA_MACHBARKEIT||(typeof require!=='undefined'?require('./machbarkeit-kern.js'):null);
const s=v=>v===null||v===undefined?'':String(v),de=(n,k=0)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}),ca=n=>'ca. '+de(n>=1000?Math.round(n/10)*10:Math.round(n/5)*5);
const wahr=(n,ein,mehr)=>n===1?ein:de(n)+' '+mehr,und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' und '+l.at(-1),mio=n=>n>=1e6?de(n/1e6,2)+' Mio. €':de(Math.round(n/1e3)*1e3)+' €',von_bis=x=>x.von>=1e6&&x.bis>=1e6?de(x.von/1e6,2)+' bis '+de(x.bis/1e6,2)+' Mio. €':mio(x.von)+' bis '+mio(x.bis),ohnePunkt=t=>s(t).replace(/[.\s]+$/,'');

// Der Baugrund in einem Halbsatz: Einheit und Gefahren, wenn die Karte sie nennt, sonst ihr erster Satz.
const boden1=p=>{const w=new Map(p.werte||[]),e=s(w.get('Geologische Einheit')).trim(),g=s(w.get('Gefahren laut Karte')).trim();if(e)return e+(g?', Gefahren laut Karte: '+g:'');const t=ohnePunkt(s(p.satz).split(/\.\s/)[0]);return t.length<=160?t:t.slice(0,160).replace(/[\s,;]+\S*$/,'')+' …'};

/* Die Gebäudeklasse jedes Hauses (K.hausklasse), über dem Gelände im Mittel, und die höchste von allen. */
function gebaeudeklasse(haeuser,r,feld){
  const je=(haeuser||[]).map(h=>{
    const ecken=K.ecken(h),boden=ecken.reduce((a,c)=>a+K.gelaendeAn(feld.gelaende,c[0],c[1]),0)/ecken.length,frei=!haeuser.some(q=>q!==h&&K.gemeinsam(K.ecken(q).map(c=>[h.x+(c[0]-h.x)*.995,h.y+(c[1]-h.y)*.995]),ecken)>.01),k=K.hausklasse(h,r,{bf:(feld.baufenster||[]).find(b=>b.id===h.bf),boden,frei});
    return k&&{name:s(h.name),klasse:k.klasse,hoehe:k.hoehe,we:k.we,flaeche:k.flaeche,frei,geschosse:k.geschosse,geschoss:Math.max(...K.ebenen(h,r).map(x=>x.flaeche)),oben:K.first(h)-boden};
  }).filter(Boolean);
  if(!je.length)return null;const m=je.reduce((a,x)=>x.klasse>a.klasse?x:a);return {...m,je,satz:'Oberster Fußboden '+de(m.hoehe,1)+' m über dem Gelände, '+wahr(m.we,'eine Wohnung','Wohnungen')+'.'};
}

/* Was das Werkzeug «Vorschriften» zum Prüfen braucht (vorschriften-pruefen.js, Angaben), je Haus. Es steht mit im Stand der Studie (state.masse): Von dort
   lesen es die Seite «Vorschriften» und die Assistenten. Die größte Wohnung kennt die Studie nicht, nur die mittlere; plan bleibt leer, wenn kein
   Bebauungsplan mit Baufenster, Art und Maß gelesen ist oder einer fehlt. */
const rund=(n,k=2)=>Math.round(n*10**k)/10**k;
function masse(d){
  const g=d.gk,st=d.st,r=d.regeln||{};if(!g)return null;
  const plan=(st.festsetzungen||[]).filter(f=>f.stand!=='verworfen'&&!['umgebung','person'].includes(f.von)),hat=(...a)=>plan.some(f=>a.includes(f.art)),voll=hat('nutzung')&&hat('grz','gfz','th','gh','vollgeschosse')&&(st.flaechen||[]).some(f=>f.art==='baufenster'&&f.von!=='gerechnet');
  return {name:s(d.titel),land:s(st.ort?.land||r.land),plan:voll?K.befreiungen(d.p||[]).length||(d.p||[]).some(x=>x.hinweis&&/zugelassen werden/.test(s(x.text)))?'befreiung':'ja':K.planFehlt(st)?'':(st.festsetzungen||[]).some(f=>f.von==='umgebung'&&f.stand!=='verworfen')&&!plan.length?'nein':'',gebiet:s(r.nutzung),gross:r.gross===true,
    haeuser:g.je.map(h=>({name:h.name,klasse:h.klasse,hoehe:rund(Math.max(0,h.hoehe)),geschosse:h.geschosse,wohnungen:h.we,groesste:Math.round(h.flaeche/Math.max(1,h.we)),summe:Math.round(h.flaeche),geschoss:Math.round(h.geschoss),bauhoehe:rund(h.oben),frei:h.frei}))};
}

/* Fachplaner, die dieses Haus braucht, mit dem Grund aus der Studie. Kürzel wie in der Liste «Fachplanerbedarf» des Projekts. */
function fachplaner(d){
  const out=[],neu=(kuerzel,name,noetig,grund)=>out.push({kuerzel,name,noetig,grund}),u=new Map((d.st.umgebung?.punkte||[]).map(p=>[p.key,p])),gk=d.gk,we=d.we||0,boden=u.get('boden'),laerm=u.get('laerm'),gruen=geltend(d).filter(f=>['gruen','wasser'].includes(f.art)&&['pflicht','grenze'].includes(K.wirkungVon(f))).length;
  neu('VER','Vermessung','ja','Lage- und Höhenplan als Grundlage. Kataster und Geländemodell genügen nur für die Studie.');
  neu('GEO','Baugrund','ja',boden&&boden.stand!=='fehlt'?boden1(boden)+'. Die Karte ersetzt kein Gutachten.':'Gründung, Grundwasser und Versickerung sind nicht bekannt.');
  neu('TWP','Tragwerk','ja','Neubau'+(gk?', Gebäudeklasse '+gk.klasse:'')+'.');
  neu('HLS','Heizung, Lüftung, Sanitär','ja','Neubau'+(we>1?' mit '+we+' Wohnungen':'')+'; Platz für Technikraum und Schächte früh klären.');
  neu('ELT','Elektro','ja',we>1?'Zählerplätze und Zuleitung für '+we+' Wohnungen, Photovoltaik, Ladepunkte.':'Zuleitung, Photovoltaik, Ladepunkt.');
  neu('BPH','Bauphysik','ja','Energienachweis'+(we>1?', Schallschutz zwischen den Wohnungen':'')+(laerm&&['achtung','info'].includes(laerm.stand)?', Außenlärm':'')+'.');
  neu('BRS','Brandschutz',gk&&gk.klasse>=5?'ja':'prüfen',!gk?'Hängt von der Gebäudeklasse ab.':gk.klasse>=5?'Gebäudeklasse 5: Der Nachweis wird geprüft oder bescheinigt.':'Gebäudeklasse '+gk.klasse+'. Klären, ob die Objektplanung den Nachweis selbst führt.');
  neu('FRA','Freianlagen',gruen>=2?'ja':'prüfen',gruen>=2?'Bebauungsplan und Vorschriften verlangen Pflanzungen, Beläge und Regenwasser ('+gruen+' Punkte).':'Wenn die Außenanlagen gestaltet werden.');
  return out;
}

const geltend=d=>(d.st.festsetzungen||[]).filter(f=>f.stand!=='verworfen'&&f.gilt!=='?'&&!K.fremd(d.st,f)),wert=(d,k)=>d.angaben?.[k]?.wert||null;
// Wie viele Wohnungen zulässig wären, wenn auch die Baufenster mitrechneten, die diese Studie frei lässt (etwa weil sie auf anderen Flurstücken liegen); 0: keine frei oder für eines keine Zahl.
function mitAllen(st){const fl=st?.flaechen||[];if(!fl.some(f=>f.art==='baufenster'&&f.aus))return 0;const l=K.feldAus({...st,flaechen:fl.map(f=>f.art==='baufenster'?{...f,aus:false}:f)}).feld.baufenster;return l.every(b=>b.we>0)?l.reduce((a,b)=>a+b.we,0):0}
/* Was der Auftraggeber will, gegen das, was hier geht: Fläche, Wohnungen, Geld. Ohne Angabe kein Vergleich. */
function ziele(d){
  const out=[],auf=wert(d,'aufgabe')||{},geld=wert(d,'kostenvorgabe')||{},gross=Math.max(Number(d.groesste)||0,d.k?.bgf||0),will=Number(auf.bgf)||0,we=Number(auf.einheiten)||0,eigen=d.angaben?.aufgabe?.stand==='angenommen'&&/^Machbarkeit/.test(s(d.angaben?.aufgabe?.fundstelle));
  if(will>0&&gross>0&&!eigen)out.push(will>gross*1.03?{art:'flaeche',stand:'konflikt',satz:'Gewünscht sind rund '+de(will)+' m² BGF, hier gehen höchstens '+ca(gross)+' m².'}:{art:'flaeche',stand:'passt',satz:'Die gewünschten '+de(will)+' m² BGF passen; möglich sind bis '+ca(gross)+' m².'});
  const bf=d.feld?.baufenster||[],hoechstens=bf.length&&bf.every(b=>b.we>0)?bf.reduce((a,b)=>a+b.we,0):0;
  if(we>0&&!eigen)if(hoechstens&&we>hoechstens){const alle=mitAllen(d.st);out.push({art:'wohnungen',stand:'konflikt',satz:'Gewünscht sind '+we+' Wohnungen, zulässig '+(hoechstens===1?'ist eine':'sind '+hoechstens)+'.'+(alle>hoechstens?' Mit den übrigen Baufenstern des Plans wären es '+alle+'.':'')})}else if(d.we>0)out.push({art:'wohnungen',stand:'passt',satz:'Gewünscht '+(we===1?'ist eine Wohnung':'sind '+we+' Wohnungen')+'; der Entwurf hat '+(d.we===1?'eine':d.we)+(hoechstens?', zulässig '+(hoechstens===1?'ist eine':'sind '+hoechstens):'')+'.'});
  const b=Number(geld.betrag)||0;if(b>0&&d.kosten){
    // Gleiches mit Gleichem: Umfang und Steuer der Vorgabe; ist die Steuer offen, gilt sie als brutto, und das steht dabei.
    const netto=geld.basis==='netto',nur=geld.umfang==='300_400',q=nur?d.kosten.zeilen.filter(z=>['300','400'].includes(z.kg)).reduce((a,z)=>({von:a.von+z.von,mitte:a.mitte+z.mitte,bis:a.bis+z.bis}),{von:0,mitte:0,bis:0}):d.kosten.netto,f=netto?1:1.19,x={von:q.von*f,mitte:q.mitte*f,bis:q.bis*f},was=(nur?'KG 300 und 400':'KG 200 bis 700')+(netto?', netto':', brutto')+(geld.umfang==='gesamt'?', ohne das Grundstück, das die Vorgabe enthält':'')+(geld.basis?'':', die Vorgabe als brutto gelesen');
    out.push(b<x.von?{art:'kosten',stand:'konflikt',satz:'Die Vorgabe von '+mio(b)+' reicht nicht: Der Entwurf liegt bei '+von_bis(x)+' ('+was+').'}:b<x.mitte?{art:'kosten',stand:'knapp',satz:'Die Vorgabe von '+mio(b)+' ist knapp: Der Entwurf liegt bei '+von_bis(x)+' ('+was+').'}:{art:'kosten',stand:'passt',satz:'Die Vorgabe von '+mio(b)+' trägt den Entwurf: '+von_bis(x)+' ('+was+').'});
  }
  return out;
}

/* Was nur die Gemeinde oder das Bauamt beantworten kann. Jede Frage nennt, woraus sie entsteht. */
function fragen(d){
  const out=[],neu=(key,frage,fundstelle='')=>{if(!out.some(x=>x.key===key))out.push({key,frage,fundstelle})},quelle=f=>[s(f?.quelle?.name).replace(/\.(pdf|jpe?g|png)$/i,'').replace(/_+/g,' '),f?.quelle?.ziffer?(/^\d/.test(f.quelle.ziffer)?'Ziffer ':'')+f.quelle.ziffer:''].filter(Boolean).join(', '),art=f=>K.ART.get(f.art);
  for(const [i,t] of K.befreiungen(d.p||[]).entries())neu('bef'+i,'Befreiung: '+ohnePunkt(t)+'. Ist dafür eine Befreiung oder Abweichung zu erwarten?','Entwurf der Machbarkeit');
  const zw=d.zweifel||new Map();for(const f of d.st.festsetzungen||[]){if(!zw.has(f.id)||f.stand==='verworfen')continue;if(f.gilt==='?')neu('zu'+f.id,'Für welches Baufenster gilt «'+art(f)+' '+s(f.wert)+'»?',quelle(f));else if(/Zwei Angaben/.test(zw.get(f.id)))neu('zwei'+f.art+f.gilt,'Welche Angabe gilt für «'+art(f)+'»? '+ohnePunkt(zw.get(f.id)).replace(/\. Gerechnet wird.*$/,'')+'.',quelle(f));else if(/Bezugshöhe/.test(zw.get(f.id)))neu('bezug','Auf welchen Punkt beziehen sich die festgesetzten Höhen?',quelle(f))}
  for(const v of d.fehlt||[])neu('fehlt'+v.art,v.name+': In welcher Fassung gilt sie, und wo ist sie zu bekommen?',[ohnePunkt(v.quelle).replace(/\.pdf$/i,'').replace(/_+/g,' '),v.seite?'Seite '+v.seite:''].filter(Boolean).join(', '));
  const umg=(d.st.festsetzungen||[]).filter(f=>f.von==='umgebung'&&f.stand!=='verworfen');const pf=K.planFehlt(d.st),am=p=>p.inkraft?', in Kraft seit '+new Date(p.inkraft+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):'';if(pf)neu('plan','Bebauungsplan «'+pf.name+'»'+am(pf)+': Wo sind Planzeichnung, Textteil und örtliche Bauvorschriften zu bekommen, und welche Änderungen gelten?',ohnePunkt(d.st.planfund.quelle));for(const [i,p] of K.plaeneDazu(d.st).slice(0,3).entries())neu('auch'+i,'Gilt hier auch «'+p.name+'»'+am(p)+'? Die Unterlagen dazu fehlen noch.',ohnePunkt(d.st.planfund.quelle));
  if(umg.length&&!pf&&!d.st.planfund?.vollstaendig)neu('obplan','Gilt für das Grundstück ein Bebauungsplan oder eine andere Satzung?',d.st.planfund?.dienst?'im Verzeichnis des Landes steht keiner':'in der Studie nicht gefunden');
  if(umg.length&&!pf){const w=a=>umg.find(f=>f.art===a),t=[w('gh')&&'First '+K.wertText(w('gh')),w('th')&&'Traufe '+K.wertText(w('th'))].filter(Boolean);neu('par34','Welche Häuser zählen zur näheren Umgebung (§ 34 BauGB)?'+(t.length?' Angenommen ist: '+und(t)+'.':''),'Nachbarhäuser, amtliches 3D-Modell')}
  const u=new Map((d.st.umgebung?.punkte||[]).map(p=>[p.key,p]));if(d.st.umgebung&&(!u.has('denkmal')||u.get('denkmal').stand==='fehlt'))neu('denkmal','Denkmalschutz: Sind das Grundstück oder seine Umgebung geschützt?','in der Studie nicht abzufragen');
  for(const [k,t] of [['hochwasser','Hochwasser: Welche Auflagen gelten für das Bauen auf diesem Grundstück?'],['schutz','Schutzgebiet: Welche Genehmigung braucht das Vorhaben?']])if(u.get(k)?.stand==='achtung')neu(k,t,ohnePunkt(u.get(k).satz));
  return out;
}

/* Welche Prüfpunkte der Karten LPH 1 und 2 die Studie belegt. voll: erfüllt, so weit die Studie reicht; sonst sagt der Satz, was fehlt. */
function belege(d){
  const out=[],st=d.st,b=(code,voll,satz)=>out.push({code,voll:!!voll,satz}),fl=st.flaechen||[],g=geltend(d),gelesen=g.filter(f=>f.von!=='umgebung'&&f.von!=='person'),umg=g.some(f=>f.von==='umgebung'),plan=gelesen.length>0,offen=(d.zweifel?.size)||0,u=(st.umgebung?.punkte||[]).filter(p=>p.stand!=='fehlt'),hat=k=>u.some(p=>p.key===k),eigen=fl.filter(f=>f.art==='grundstueck'),L=K.LAND[st.grundlage?.land]||K.LAND.andere;
  if(eigen.length&&st.ort?.flst?.length)b('L1.GDL.1-01',false,(st.ort.flst.length===1?'Flurstück ':'Flurstücke ')+(st.ort.flst.map(f=>f.nr).filter(Boolean).join(', ')||'aus der amtlichen Karte')+', '+de(Math.round(eigen.reduce((a,f)=>a+(Number(f.buch)||K.flaeche(f.p)),0)))+' m² laut Kataster. Es fehlt der amtliche Lageplan oder Auszug.');
  const boden=u.find(p=>p.key==='boden');if(boden)b('L1.GDL.1-05',false,boden1(boden)+'. Es fehlen Gutachten, Altlasten, Kampfmittel und Grundwasser.');
  if(d.nachbarn>0)b('L1.ORT.1-03',false,wahr(d.nachbarn,'Ein Nachbarhaus','Nachbarhäuser')+' mit Traufe und First aus dem amtlichen 3D-Modell. Vor Ort zu prüfen: Fenster zum Grundstück.');
  const pf=K.planFehlt(st),pl=(st.planfund?.plaene||[]).find(p=>p.stand==='inkraft'),seit=p=>p.inkraft?', in Kraft seit '+new Date(p.inkraft+'T12:00:00').toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
  if(plan)b('L1.BAU.1-01',true,'Bebauungsplan'+(pl?' «'+pl.name+'»'+seit(pl):'')+', § 30 BauGB.');else if(pf)b('L1.BAU.1-01',false,'Hier gilt der Bebauungsplan «'+pf.name+'»'+seit(pf)+'. Die Unterlage fehlt noch.');else if(umg)b('L1.BAU.1-01',false,(st.planfund?.vollstaendig?'Laut Verzeichnis gilt kein Bebauungsplan':'Kein Bebauungsplan gefunden')+'; als Innenbereich gerechnet, § 34 BauGB. Zu bestätigen: '+(st.planfund?.vollstaendig?'':'dass keiner gilt und ')+'dass es nicht Außenbereich ist.');
  if(plan){
    const da=a=>gelesen.some(f=>a.includes(f.art)),fehlt=[!da(['nutzung'])&&'Nutzung',!da(['grz','gfz','vollgeschosse'])&&'Maß der Nutzung',!da(['th','gh'])&&'Höhen',!fl.some(f=>f.art==='baufenster'&&f.von!=='gerechnet')&&'Baugrenzen',!da(['bauweise','haustyp'])&&'Bauweise'].filter(Boolean),ohne=gelesen.filter(f=>!f.quelle?.seite).length;
    b('L1.BAU.1-02',!fehlt.length&&!offen&&!ohne,wahr(gelesen.length,'Eine Festsetzung','Festsetzungen')+' mit Fundstelle'+(fehlt.length?'; nicht gefunden: '+und(fehlt):'')+(offen?'; '+wahr(offen,'eine Zeile','Zeilen')+' unter «Bitte ansehen»':'')+'.');
    const oebv=(st.gesehen||[]).includes('oebv')||(st.unterlagen||[]).some(x=>x.gelesen&&K.verweisArt(x.name)?.[0]==='oebv'),n=gelesen.filter(f=>['gestaltung','dachform','neigung','firstrichtung'].includes(f.art)).length;
    if(oebv||n>4)b('L1.BAU.1-03',oebv&&!(d.fehlt||[]).some(v=>v.art==='oebv'),n+' Vorschriften zu Dach und Gestaltung gelesen.');else if((d.fehlt||[]).some(v=>v.art==='oebv'))b('L1.BAU.1-03',false,'Der Bebauungsplan verweist auf örtliche Bauvorschriften; sie fehlen noch.');
    b('L1.BAU.1-04',true,'Entfällt: Es gibt einen Bebauungsplan.');
  }else if(umg&&!pf)b('L1.BAU.1-04',true,'Höhen, Tiefe und Dichte der Nachbarhäuser als Maß übernommen.');
  if(d.k)b('L1.BAU.1-05',!L.muster,'Gerechnet nach '+ohnePunkt(L.quelle)+(L.muster?'; die Bauordnung des Landes ist noch zu prüfen':'')+(d.p?.some(x=>/Abstandsfl/.test(x.text)&&!x.gut)?'; sie reichen über die Grenze.':'; sie liegen auf dem Grundstück.'));
  if(u.length){const ja=[['denkmal','Denkmal'],['schutz','Naturschutz und Wasserschutz'],['hochwasser','Überschwemmungsgebiet'],['laerm','Lärm']].filter(([k])=>hat(k)).map(x=>x[1]),nein=[!hat('denkmal')&&'Denkmal','geschützte Bäume'].filter(Boolean);if(ja.length)b('L1.BAU.1-06',false,'Geprüft: '+und(ja)+'. Offen: '+und(nein)+'.')}
  if(d.k&&plan){const n=K.befreiungen(d.p||[]).length;b('L1.BAU.1-07',false,(n?wahr(n,'Eine Befreiung wäre','Befreiungen wären')+' nötig':'Der Entwurf hält alle Festsetzungen ein')+(d.gk?', Gebäudeklasse '+d.gk.klasse:'')+'. Das Verfahren wählt das Büro.')}
  if(d.st.umgebung)b('L1.BAU.1-08',false,wahr((d.fragen||[]).length,'Eine Frage','Fragen')+' an die Gemeinde vorbereitet.');
  if(d.fachplaner?.length)b('L1.BED.1-01',true,'Aus der Studie: '+d.fachplaner.filter(f=>f.noetig==='ja').map(f=>f.name).join(', ')+'.');
  if(st.ort?.gelaende&&d.haeuser?.length)b('L2.MOD.1-01',true,'Gelände aus dem amtlichen Höhenmodell; ±0,00 bei '+de(d.haeuser[0].eg,2)+' m ü. NN.');
  if(d.nachbarn>0)b('L2.MOD.1-02',true,wahr(d.nachbarn,'Ein Nachbarhaus','Nachbarhäuser')+' mit Traufe und First, auch in der IFC.');
  if(d.k&&fl.some(f=>f.art==='baufenster'))b('L2.MOD.1-03',true,'Erlaubter Raum und Abstandsflächen im Modell.');
  if(st.ort&&d.k)b('L2.MOD.1-04',true,'Lage und Norden amtlich; Sonne zu jeder Stunde.');
  if(st.ort?.gelaende)b('L2.MOD.1-06',false,'Höhenmodell mit 5 m Raster: vorläufig, bis der Lage- und Höhenplan da ist.');
  const v=(st.ergebnis?.vorschlaege||[]),n=st.varianten?.length||0;
  if(n>1||v.length>1){const l=[...(n>1?[]:v.map(x=>x.k?.bgf)),d.k?.bgf].filter(x=>x>0);b('L2.VAR.1-01',n>1,n>1?n+' eigene Varianten in der Studie.':v.length+' Vorschläge von '+ca(Math.min(...l))+' bis '+ca(Math.max(...l))+' m² BGF. Welche weitergehen, entscheidet das Büro.');b('L2.VAR.1-05',true,'Blick, Sonne und Verbauung je Vorschlag gerechnet.')}
  if(d.k){b('L2.VAR.2-01',true,'Jede Variante gegen alle Festsetzungen gerechnet; Befreiungen stehen dabei.');b('L2.VAR.2-02',true,'BGF, Rauminhalt und Nutzfläche je Variante.')}
  if(d.kosten){const z=ziele(d).find(x=>x.art==='kosten');b('L2.VAR.2-03',!!z,'Kostenrahmen '+von_bis(d.kosten.brutto)+', brutto'+(z?'; mit der Vorgabe verglichen.':'. Es fehlt die Kostenvorgabe des Auftraggebers.'))}
  if(d.zeit){b('L2.TER.1-01',true,'Rahmen bis zur Übergabe am '+d.zeit.teile.at(-1).bis.split('-').reverse().join('.')+'.');b('L2.TER.1-02',false,'Dauern aus den Mustern des Büros; die Genehmigung ist mit zwölf Wochen angenommen.')}
  return out;
}

/* Die vierzehn Grundleistungen der LPH 1 und 2 (HOAI Anlage 10): da, vorbereitet oder offen, je mit dem, was vorliegt und was bleibt. */
const LEISTUNGEN=Object.freeze([['1a','Aufgabenstellung klären'],['1b','Ortsbesichtigung'],['1c','Beraten zum Leistungs- und Untersuchungsbedarf'],['1d','Entscheidungshilfen für die Wahl der Fachplaner'],['1e','Ergebnisse zusammenfassen'],
  ['2a','Grundlagen analysieren'],['2b','Ziele abstimmen, Zielkonflikte benennen'],['2c','Vorplanung mit Varianten'],['2d','Zusammenhänge und Vorgaben klären'],['2e','Arbeitsergebnisse bereitstellen'],['2f','Genehmigungsfähigkeit vorverhandeln'],['2g','Kostenschätzung und Vergleich mit dem Budget'],['2h','Terminplan'],['2i','Ergebnisse zusammenfassen']]);
function leistungen(d){
  const m=new Map(),l=(key,stand,satz)=>m.set(key,{stand,satz}),A=d.text||(()=>''),auf=['aufgabe','kostenvorgabe','leitidee'].map(k=>d.angaben?.[k]?.stand==='offen'?'':A(k,wert(d,k))).filter(Boolean),g=geltend(d),u=(d.st.umgebung?.punkte||[]).filter(p=>p.stand!=='fehlt').length,z=ziele(d),v=(d.st.varianten?.length||0)>1?d.st.varianten.length:d.st.ergebnis?.vorschlaege?.length||(d.k?1:0),bef=K.befreiungen(d.p||[]).length,fr=(d.fragen||[]).length;
  l('1a',auf.length?'vorbereitet':'offen',auf.length?'In den Angaben: '+auf.join('; ').replace(/[.\s]+$/,'')+'. Das Raumprogramm bestätigt der Auftraggeber.':'In den Angaben zum Projekt steht noch nichts zu Aufgabe, Budget und Leitidee.');
  const ortDa=d.nachbarn||d.st.ort?.gelaende;l('1b',ortDa?'vorbereitet':'offen',ortDa?(d.nachbarn?wahr(d.nachbarn,'Ein Nachbarhaus','Nachbarhäuser')+', ':'')+'Gelände und Luftbild liegen vor. Die Begehung bleibt.':'Kataster und Gelände fehlen.');
  l('1c',g.length||u?'vorbereitet':'offen',[g.length?wahr(g.length,'eine Festsetzung','Festsetzungen'):'',u?u+' Punkte zur Umgebung':'',d.fachplaner?.length?d.fachplaner.filter(f=>f.noetig==='ja').length+' Fachplaner mit Grund':''].filter(Boolean).join(', ')+'.');
  if(!g.length&&!u)l('1c','offen','Es fehlen Baurecht und Umgebung.');
  l('1d',d.fachplaner?.length?'vorbereitet':'offen',d.fachplaner?.length?'Fachplaner mit Begründung, als Liste fürs Projekt.':'Welche Fachplaner nötig sind, folgt aus Grundstück und Entwurf.');
  l('1e',d.k?'da':'offen',d.k?'Bericht als PDF, A3.':'Der Bericht braucht eine Variante.');
  l('2a',g.length?'vorbereitet':'offen',g.length?'Kataster, Gelände und Baurecht ausgewertet'+(d.fehlt?.length?'; es '+(d.fehlt.length===1?'fehlt':'fehlen')+' '+und(d.fehlt.map(x=>x.name)):'')+'.':'Es fehlen Baurecht oder Umgebung.');
  l('2b',z.length?'vorbereitet':'offen',z.length?z.some(x=>x.stand==='konflikt')?wahr(z.filter(x=>x.stand==='konflikt').length,'Ein Zielkonflikt','Zielkonflikte')+' benannt.':'Verglichen: '+und(z.map(x=>({flaeche:'Fläche',wohnungen:'Wohnungen',kosten:'Kosten'})[x.art]))+'. Kein Konflikt.':'Sobald Fläche, Wohnungen oder Kostenvorgabe in den Angaben stehen, vergleicht das Office.');
  l('2c',v?'vorbereitet':'offen',v?wahr(v,'Eine Variante','Varianten')+' mit Lageplan, Ansicht und Schnitt. Die Grundrisse zeichnet das Büro.':'Noch keine Variante.');
  l('2d',d.k?'vorbereitet':'offen',d.k?(d.p||[]).filter(x=>!x.offen).length+' Regeln am Entwurf geprüft, '+(bef?wahr(bef,'eine Befreiung','Befreiungen')+' benannt':'keine Befreiung nötig')+(d.gk?', Gebäudeklasse '+d.gk.klasse:'')+'.':'Noch kein Entwurf.');
  l('2e',d.k?'da':'offen',d.k?'IFC und DXF in amtlichen Koordinaten.':'Noch kein Entwurf.');
  l('2f',fr?'vorbereitet':d.k?'vorbereitet':'offen',fr?wahr(fr,'Eine Frage','Fragen')+' für das Gespräch mit der Gemeinde. Das Gespräch führt das Büro.':'Aus dem Baurecht ist keine Frage offen. Das Gespräch führt das Büro.');
  l('2g',d.kosten?'vorbereitet':'offen',d.kosten?'Kostenrahmen '+von_bis(d.kosten.brutto)+'. Die Kostenschätzung folgt mit dem Vorentwurf.':'Es fehlt ein Kennwert.');
  l('2h',d.zeit?'da':'offen',d.zeit?'Von der Vorplanung bis zur Übergabe, nach den Mustern des Büros.':'Noch keine Fläche, aus der die Bauzeit folgt.');
  l('2i',d.k?'da':'offen',d.k?'Bericht als PDF, A3, mit Empfehlung.':'Der Bericht braucht eine Variante.');
  return LEISTUNGEN.map(([key,titel])=>({key,titel,...m.get(key)}));
}

/* Zeilen für die Listen des Projekts (projektdokumente-kern.js). Was schon in einer Liste steht, kommt nicht noch einmal. */
const klaerungsZeilen=(fr,{heute,titel=''}={},da=[])=>{const alt=new Set(da.map(x=>s(x?.sachverhalt).trim()));return fr.filter(f=>!alt.has(f.frage.trim())).map(f=>({runde:'01',erfasst_am:heute,disziplinen:['BEH'],ort:'',plan:'',sachverhalt:f.frage,loesung:'',verantwortlich:'ARCH',frist:'',status:'offen',ag:'nein',folgen:'',erledigt_am:'',protokoll:'',fundstelle:[f.fundstelle,titel].filter(Boolean).join(' · ').slice(0,400)}))};
// Nur leere Felder: Was jemand eingetragen hat, bleibt.
const bedarfZeile=(z,fp)=>{const f=fp.find(x=>x.kuerzel===s(z?.kuerzel).trim());if(!f)return null;const n={...z};if(!s(n.erforderlich).trim())n.erforderlich=f.noetig;if(!s(n.begruendung).trim())n.begruendung=f.grund;return n.erforderlich===z.erforderlich&&n.begruendung===z.begruendung?null:n};

/* Alles auf einmal. d: {st, feld, regeln, haeuser, k, p, we, kosten, zeit, angaben, text(key,wert), groesste, nachbarn, zweifel, fehlt} */
function auswerten(d){
  const x={...d};x.gk=d.haeuser?.length?gebaeudeklasse(d.haeuser,d.regeln,d.feld):null;x.fachplaner=d.st.ort||d.k?fachplaner(x):[];x.fragen=fragen(x);return {gk:x.gk,masse:masse(x),fachplaner:x.fachplaner,fragen:x.fragen,ziele:ziele(x),belege:belege(x),leistungen:leistungen(x)};
}
const api={auswerten,gebaeudeklasse,masse,fachplaner,ziele,fragen,belege,leistungen,LEISTUNGEN,klaerungsZeilen,bedarfZeile};
root.TBA_MB_PROJEKT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
