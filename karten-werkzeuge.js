/* TBA Office · Jede Karte ist der Arbeitsplatz ihrer Aufgabe (23.12.2026, Claude). Womit eine Aufgabe erledigt wird, wie weit das Werkzeug schon ist,
   was das Office an einem Prüfpunkt selbst belegen kann und wer ihn trägt: das Office, das Office mit der Person zusammen oder die Person allein.
   Welche Karte was braucht, steht in karten-zuordnung.js (vorher laden). Aus derselben Zuordnung entsteht die Ansicht «Leistungen» (je Grundleistung der HOAI) und auf jeder Liste und jedem Werkzeug der Weg zurück
   zu den Aufgaben. Rein und ohne DOM (Browser: window.TBA_KARTEN_WERKZEUGE, Node: module.exports). Lesen und Zeigen: app/karten-platz.js.

   Grad eines Prüfpunkts: o  das Office tut es, die Person bestätigt
                          v  das Office bereitet vor, die Person entscheidet
                          s  Arbeit der Person; ein Werkzeug dabei ist nur der Ort, an dem man sie tut
   Ein Beleg sagt nur, was in den Daten steht. voll: Der ganze Satz des Prüfpunkts ist belegt; sonst steht der Beleg da, und der Haken bleibt offen. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./karten-zuordnung.js'));else root.TBA_KARTEN_WERKZEUGE=factory(root.TBA_KARTEN_ZUORDNUNG)})(typeof globalThis!=='undefined'?globalThis:this,function(Z){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}/,voll=v=>!!s(v).trim(),ja=v=>s(v).trim()==='ja';
const tag=i=>ISO.test(s(i))?s(i).slice(8,10)+'.'+s(i).slice(5,7)+'.'+s(i).slice(0,4):'';
const wahr=(n,e,m)=>n+' '+(n===1?e:m),liste=x=>Array.isArray(x)?x:[];
const auf=(l,n=4)=>{l=l.filter(Boolean);const r=l.length-n;return r>0?l.slice(0,n).join(', ')+' und '+r+' weitere':l.length>1?l.slice(0,-1).join(', ')+' und '+l.at(-1):l[0]||''};

// ---------- Die Werkzeuge ----------
// liste: eine Liste des Projekts (projektdokumente.html); seite: eine eigene Seite; sonst ein Reiter in Work. braucht: was app/karten-platz.js dafür liest.
const WERKZEUGE={
  vermerk:{name:'Projektstartvermerk',liste:'projektstartvermerk',braucht:['listen']},
  kickoff:{name:'Kick-off Fachplanung',liste:'kickoff',braucht:['listen']},
  planliste:{name:'Planliste',liste:'planliste',braucht:['listen']},
  verteiler:{name:'Verteiler',liste:'verteiler',braucht:['listen']},
  formate:{name:'Austauschformate',liste:'austausch',braucht:['listen']},
  bedarf:{name:'Fachplanerbedarf',liste:'fachplanerbedarf',braucht:['listen']},
  schnittstellen:{name:'Schnittstellen',liste:'schnittstellen',braucht:['listen']},
  fragen:{name:'Fragenliste',liste:'fragenliste',braucht:['listen']},
  beitraege:{name:'Eingang der Fachplanung',liste:'eingang',braucht:['listen']},
  klaerung:{name:'Klärungsliste',liste:'klaerungsliste',braucht:['listen']},
  entscheidungen:{name:'Entscheidungsliste',liste:'entscheidungsliste',braucht:['listen']},
  vorlagen:{name:'Entscheidungsvorlagen',liste:'entscheidungsvorlagen',braucht:['listen']},
  dokumente:{name:'Dokumente der Phase',liste:'dokumente',braucht:['listen']},
  wechsel:{name:'Phasenwechsel',reiter:'listen',ablauf:'phasenwechsel',braucht:[]},
  ausgabe:{name:'Ausgabe',reiter:'austausch',braucht:['ausgaben']},
  eingang:{name:'Eingang',reiter:'austausch',braucht:['eingaenge']},
  gespraech:{name:'Gespräch',reiter:'austausch',braucht:['gespraeche']},
  terminplan:{name:'Terminplan',reiter:'terminplan',braucht:['terminplan']},
  kosten:{name:'Kostenberechnung',reiter:'kosten',braucht:['kosten']},
  mappe:{name:'Mustermappe',reiter:'mustermappe',braucht:['listen']},
  produkte:{name:'Produkte',reiter:'produkte',braucht:['produkte']},
  hersteller:{name:'Hersteller',reiter:'hersteller',braucht:[]},
  leitidee:{name:'Leitidee',reiter:'leitidee',braucht:['leitidee']},
  machbarkeit:{name:'Machbarkeit',reiter:'machbarkeit',braucht:['machbarkeit']},
  desktop:{name:'Desktop',reiter:'desktop',braucht:['desktop']},
  wissen:{name:'Wissen',reiter:'knowledge',braucht:[]},
  controlling:{name:'Controlling',reiter:'controlling',braucht:[]},
  angaben:{name:'Angaben zum Projekt',seite:'projektbeginn.html',braucht:['angaben']},
  vergabe:{name:'Vergabe',reiter:'vergabe',braucht:['vergaben']},
  kostenvergleich:{name:'Kostenvergleich',reiter:'kostenvergleich',braucht:['kostenvergleiche']},
  verfolgung:{name:'Kostenverfolgung',reiter:'kostenverfolgung',braucht:['vergaben','auftraege']},
  pages:{name:'Pages',reiter:'hub',braucht:['pages']}
};

// ---------- Die Karten: karten-zuordnung.js ----------
/* w: [[Werkzeug, was man dort tut]]; p: Nummer → «Grad Werkzeug Beleg:Angabe», am Ende «teil», wenn der Beleg nur einen Teil des Satzes trägt; g und a:
   woran Gespräch und Ausgabe der Karte zu erkennen sind; paket: Themenpaket der Mustermappe. LEISTUNGEN: die Grundleistungen je Phase. */
const {KARTEN,VERGABE,LEISTUNGEN}=Z;
const GRAD={o:['Office','Das Office tut es, Sie bestätigen.'],v:['vorbereitet','Das Office bereitet vor, Sie entscheiden.'],s:['Sie','Ihre Arbeit.']};

/* Je Vergabe steht im Planner eine Karte je Schritt («VE03.S2»). Sie bündelt die Karten der Bibliothek, und ihre Prüfpunkte behalten deren Nummern;
   die drei Grundlagen («VE00.S1» bis «VE00.S3») gibt es einmal. → {w, teile:[Karten der Bibliothek], ve} */
const VE=/^VE(\d{2})\.S(\d)$/,gebuendelt=new Map();
function buendel(c){
  const m=VE.exec(c);if(!m)return null;if(!gebuendelt.has(c)){const teile=m[1]==='00'?[VERGABE.grund[Number(m[2])-1]].filter(Boolean):VERGABE.schritte['S'+m[2]]||[],w=[];
    for(const x of teile)for(const q of KARTEN[x].w)if(!w.some(y=>y[0]===q[0]))w.push(q);gebuendelt.set(c,teile.length?{w,p:{},teile,ve:Number(m[1])}:null)}
  return gebuendelt.get(c);
}
const karte=code=>KARTEN[s(code)]||buendel(s(code));
const teileVon=code=>karte(code)?.teile||(KARTEN[s(code)]?[s(code)]:[]);
/* Die Vorschriften einer Karte: [{id, name}]. Nur Karten, bei denen ein Gesetz entscheidet, haben welche; bei einer gebündelten Karte die ihrer Teile. */
const vorschriften=code=>[...new Set(teileVon(code).flatMap(c=>s(KARTEN[c]?.v).split(' ').filter(Boolean)))].map(id=>({id,name:Z.VORSCHRIFTEN[id]}));
const zerlege=t=>{const m=/^([ovs])(?: ([a-z]+))?(?: ([a-z]+)(?::(.*?))?)??( teil)?$/.exec(s(t));return m?{grad:m[1],werkzeug:m[2]||'',regel:m[3]||'',angabe:m[4]||'',teil:!!m[5]}:null};
// Die Phase einer Karte, wie der Terminplan sie nennt; die Karten der LPH 1 stehen im Plan der LPH 2, die der LPH 7 in dem der LPH 6.
const phaseVon=code=>{const c=s(code),m=/^L(\d)\./.exec(c);return VE.test(c)||m&&(m[1]==='6'||m[1]==='7')?'LPH6':m?m[1]==='1'?'LPH2':'LPH'+m[1]:''};
// Prüfpunkt «L3.PLI.1-02» → {grad,werkzeug,regel,angabe}, null, wenn die Karte oder der Punkt nicht bekannt ist (selbst hinzugefügte Schritte)
function punkt(id){const m=/^(.+)-(\d{2})$/.exec(s(id)),k=m&&karte(m[1]);return k&&k.p[m[2]]?zerlege(k.p[m[2]]):null}
const codeVon=t=>s(t?.metadata?.office_planner?.task_code);
// Zu welchen Aufgaben ein Werkzeug oder eine Liste gehört → [{code,tun}]
function aufgabenVon(schluessel){return Object.entries(KARTEN).flatMap(([code,k])=>{const w=k.w.find(x=>x[0]===schluessel);return w?[{code,tun:w[1]}]:[]})}
const werkzeugDerListe=art=>Object.keys(WERKZEUGE).find(k=>WERKZEUGE[k].liste===s(art))||'';
// Was für eine Karte zu lesen ist: ihre Werkzeuge und die ihrer Belege
function braucht(codes){const aus=new Set(['terminplan']),listen=new Set();for(const c of codes.flatMap(teileVon)){const k=KARTEN[c];for(const w of new Set([...k.w.map(x=>x[0]),...Object.values(k.p).map(t=>zerlege(t).werkzeug)])){const x=WERKZEUGE[w];if(!x)continue;x.braucht.forEach(b=>aus.add(b));if(x.liste)listen.add(x.liste);if(w==='mappe')['entscheidungsvorlagen','entscheidungsliste'].forEach(a=>listen.add(a))}
    if(k.g)aus.add('gespraeche');if(k.a)aus.add('ausgaben');if(/entscheidung:uebernommen/.test(JSON.stringify(k.p)))['klaerungsliste','entscheidungsliste'].forEach(a=>listen.add(a))}
  return {daten:[...aus],listen:[...listen]}}

// ---------- Was in den Daten steht ----------
/* d: {heute, listen:{art:[{id,nr,daten}]} (fehlt eine Liste, ist sie nicht angelegt), ausgaben, eingaenge, gespraeche, terminplan:[{id,phase,state,updated_at}],
   kosten:{…}|null, produkte:Zahl, leitidee:{satz,saetze,notizen,pruefung}, machbarkeit:{…,belege}|null, desktop:{ordner:[Name],dateien},
   angaben:{Frage:{text,stand}}, vergaben:[{id,ve,titel,…}], vergabeplan:{einheiten,hinweise}|null, kostenvergleiche:Zahl, auftraege:[{vergabe,netto,am}], pages:{…}|null} */
const zeilen=(d,art)=>liste(d?.listen?.[art]).map(z=>z.daten||{}),angelegt=(d,art)=>Array.isArray(d?.listen?.[art]);
const WEG=new Set(['ersetzt','entfällt']),plaene=(d,art='')=>zeilen(d,'planliste').filter(p=>voll(p.titel||p.plannummer)&&!WEG.has(p.status)&&(!art||s(p.planart)===art));
const block=(d,art,b)=>zeilen(d,art).filter(z=>z.block===b);
const offenK=x=>!['gelöst','entfällt'].includes(x.status),offenE=x=>!['entschieden','entfällt'].includes(x.status),spaet=(i,h)=>ISO.test(s(i))&&s(i).slice(0,10)<s(h);
const mappen=d=>zeilen(d,'entscheidungsvorlagen').filter(v=>v.form==='mustermappe'),punkteDer=(d,m)=>{const je=new Map(liste(d?.listen?.entscheidungsliste).map(z=>[z.id,z.daten||{}]));return liste(m.punkte).map(i=>je.get(i)).filter(Boolean)};
const varianten=x=>liste(x.optionen).filter(o=>o&&(voll(o.text)||voll(o.produkt_id)||voll(o.muster_name)));
const eigentlich=d=>zeilen(d,'entscheidungsliste').filter(x=>voll(x.thema)||voll(x.frage));
/* Wann die Phase einer Karte im Terminplan beginnt: Was davor liegt, gehört zu einer früheren Phase und belegt hier nichts. Steht die Phase in keinem
   Plan, wird ab der LPH 5 nur gezeigt, was da ist, und nichts als erledigt vorgeschlagen (ungewiss). */
const beginn=(d,phase)=>phase?liste(d?.terminplan).filter(p=>p.phase===phase&&p.state?.project?.entwurf!==true).flatMap(p=>liste(p.state?.tasks)).map(t=>s(t?.start).slice(0,10)).filter(i=>ISO.test(i)).sort()[0]||'':'';
const lageDer=(code,d)=>{const von=beginn(d,phaseVon(code));return {code,von,alt:i=>!!von&&ISO.test(s(i))&&s(i).slice(0,10)<von,ungewiss:!von&&/^L[567]/.test(code)}};
const euro=n=>Number.isFinite(n)?n>=1e6?(n/1e6).toFixed(2).replace('.',',')+' Mio. €':Math.round(n/1000)+' T€':'';

// Gespräch, Ausgabe und Vorgang einer Karte: zuerst über den Terminplan, sonst über den Namen
const vorgaenge=k=>{const t=k?.metadata?.office_planner?.terminplan;return new Set([...liste(t?.executes),t?.anchor?.id].filter(Boolean))};
// Was nur am Namen zu erkennen ist, zählt erst ab dem Beginn der Phase: «Projektstart» gibt es in jeder.
const mit=(k,was)=>{const c=teileVon(codeVon(k));return c.find(x=>KARTEN[x][was])||c[0]||''};
function gespraecheZu(k,d,code=mit(k,'g')){const g=KARTEN[code]?.g,x=lageDer(code,d),v=vorgaenge(k);return liste(d.gespraeche).filter(b=>b.vorgang?.vorgang&&v.has(b.vorgang.vorgang)||g&&!x.ungewiss&&!x.alt(b.datum)&&g.test(s(b.titel))).sort((a,b)=>(b.status==='festgehalten')-(a.status==='festgehalten')||s(b.datum).localeCompare(s(a.datum)))}
function ausgabenZu(k,d,code=mit(k,'a')){const m=KARTEN[code]?.a,x=lageDer(code,d);return m&&!x.ungewiss?liste(d.ausgaben).filter(a=>!x.alt(a.datum)&&m.test(s(a.titel))).sort((a,b)=>(b.status==='ausgegeben')-(a.status==='ausgegeben')||s(b.datum).localeCompare(s(a.datum))):[]}
// Die Mappe des Themenpakets; bei «weitere Entscheidungsfelder» jede, die in keinem der festen Pakete steht
const FESTE=/b[aä]d|sanit|trepp|fassad|licht|leucht|b[oö]den|belag/i,MUSTER={'bäder':/b[aä]d|sanit/i,treppen:/trepp/i,fassade:/fassad/i,licht:/licht|leucht/i,boden:/b[oö]den|belag/i};
/* Die Vergabe einer Karte: «VE03.S2» gehört zur Vergabeeinheit 03. */
const vergabeZu=(k,d)=>{const n=karte(codeVon(k))?.ve;return n?liste(d?.vergaben).find(v=>v.ve===n)||null:null};
// Ihr Auftrag, wie er in der Kostenverfolgung steht
const auftragZu=(k,d)=>{const v=vergabeZu(k,d);return v?liste(d?.auftraege).find(a=>a.vergabe===v.id)||null:null};
function mappenZu(k,d){const m=karte(codeVon(k)),alle=mappen(d),name=v=>s(v.themenpaket)+' '+s(v.titel);return m?.paket===undefined?alle:m.paket?alle.filter(v=>MUSTER[m.paket].test(name(v))):alle.filter(v=>!FESTE.test(name(v)))}

/* Wie weit ein Werkzeug im Projekt ist, in einem Satz. → {text, art:'da'|'fehlt'|'achtung'|''} */
function stand(schluessel,d,k=null){
  const w=WERKZEUGE[schluessel];if(!w||!d)return {text:'',art:''};
  const h=s(d.heute),satz=(teile,art='da')=>({text:teile.filter(Boolean).join(' · '),art}),fehlt=(t='noch nicht angelegt')=>({text:t,art:'fehlt'});
  if(w.liste&&d.listen&&!angelegt(d,w.liste))return fehlt();
  if(w.liste&&!d.listen)return {text:'',art:''};
  const z=w.liste?zeilen(d,w.liste):[],n=f=>z.filter(f).length;
  switch(schluessel){
    case 'planliste':{const p=plaene(d),ohne=p.filter(x=>x.status&&x.status!=='in Bearbeitung'&&!voll(x.index)).length,nr=p.filter(x=>!voll(x.plannummer)&&!voll(x.lfd)).length;return satz([wahr(p.length,'Plan','Pläne'),ohne&&ohne+' ohne Index',!ohne&&nr&&nr+' ohne Nummer'],ohne?'achtung':'da')}
    case 'klaerung':{const o=z.filter(x=>offenK(x)&&voll(x.sachverhalt)),u=o.filter(x=>spaet(x.frist,h)).length;return satz([wahr(z.filter(x=>voll(x.sachverhalt)).length,'Punkt','Punkte'),o.length+' offen',u&&u+' überfällig'],u?'achtung':'da')}
    case 'entscheidungen':{const l=eigentlich(d),o=l.filter(offenE),u=o.filter(x=>spaet(x.bis,h)).length;return satz([wahr(l.length,'Entscheidung','Entscheidungen'),o.length+' offen',u&&u+' überfällig'],u?'achtung':'da')}
    case 'vorlagen':{const l=z.filter(x=>x.form!=='mustermappe');return l.length?satz([wahr(l.length,'Vorlage','Vorlagen'),l.filter(x=>x.status==='vorgelegt').length+' vorgelegt']):fehlt('noch keine')}
    case 'bedarf':{const e=n(x=>x.erforderlich==='ja'),o=n(x=>x.erforderlich==='ja'&&x.beauftragt!=='ja'),nb=n(x=>!voll(x.erforderlich));return satz([nb?nb+' noch nicht beurteilt':wahr(e,'Disziplin','Disziplinen')+' nötig',o&&o+' nicht beauftragt'],nb||o?'achtung':'da')}
    case 'schnittstellen':{const o=n(x=>!eindeutig(x));return satz([wahr(z.length,'Schnittstelle','Schnittstellen'),o?o+' zu klären':'alle zugeordnet'],o?'achtung':'da')}
    case 'fragen':{const o=n(x=>x.status==='offen');return satz([wahr(z.length,'Frage','Fragen'),o+' offen'])}
    case 'beitraege':{const e=n(x=>ISO.test(s(x.eingang01))),f=n(x=>ISO.test(s(x.eingang_end)));return satz([f?'Endstand von '+f+' von '+z.length:'Arbeitsstand von '+e+' von '+wahr(z.length,'Disziplin','Disziplinen')])}
    case 'dokumente':return satz([wahr(z.length,'Ergebnis','Ergebnisse'),n(x=>voll(x.stand))+' mit Stand']);
    case 'verteiler':return satz([wahr(z.length,'Empfänger','Empfänger')]);
    case 'formate':return satz([wahr(z.length,'Fachplanung','Fachplanungen'),n(x=>ISO.test(s(x.vereinbart_am)))+' vereinbart']);
    case 'vermerk':{const g=block(d,'projektstartvermerk','grundlagen');return satz([g.length?g.filter(x=>ja(x.bestaetigt)).length+' von '+g.length+' Grundlagen bestätigt':'angelegt'])}
    case 'kickoff':{const u=block(d,'kickoff','lieferumfang');return satz([u.some(x=>voll(x.umfang01))?'Lieferumfang für '+u.filter(x=>voll(x.umfang01)).length+' von '+u.length:'angelegt'])}
    case 'gespraech':{if(!d.gespraeche)return {text:'',art:''};const [b]=k?gespraecheZu(k,d):[];if(!b)return fehlt('noch nicht vorbereitet');return b.status==='festgehalten'?satz(['festgehalten am '+tag(b.datum)]):satz([(spaet(b.datum,h)?'war am ':'vorbereitet für ')+tag(b.datum)],spaet(b.datum,h)?'achtung':'da')}
    case 'ausgabe':{if(!d.ausgaben)return {text:'',art:''};const [a]=k?ausgabenZu(k,d):[],l=liste(d.ausgaben).filter(x=>x.status==='ausgegeben').sort((x,y)=>s(y.datum).localeCompare(s(x.datum)))[0];if(a)return satz([a.status==='ausgegeben'?'ausgegeben am '+tag(a.datum):a.status==='vorgelegt'?'liegt der Projektleitung vor':'in Vorbereitung']);return l?satz(['zuletzt am '+tag(l.datum)],''):fehlt('noch keine')}
    case 'eingang':{if(!d.eingaenge)return {text:'',art:''};const l=liste(d.eingaenge),o=l.filter(x=>x.status!=='eingegangen').length,e=l.filter(x=>x.status==='eingegangen').sort((x,y)=>s(y.datum).localeCompare(s(x.datum)))[0];return !l.length?fehlt('noch keiner'):satz([e&&'zuletzt am '+tag(e.datum),o&&o+' noch nicht eingetragen'],o?'achtung':'da')}
    case 'terminplan':{if(!d.terminplan)return {text:'',art:''};if(!d.terminplan.length)return fehlt();const o=offeneVorgaenge(planDer(k,d)),u=o.filter(t=>spaet(t.end||t.start,h)).length,m=o.filter(t=>t.type==='milestone'&&!spaet(t.start,h)).sort((x,y)=>s(x.start).localeCompare(s(y.start)))[0];return satz([m&&'nächster Termin '+tag(m.start),u&&u+' überfällig'],u?'achtung':'da')}
    case 'kosten':{if(d.kosten===undefined)return {text:'',art:''};if(!d.kosten)return fehlt();if(k&&falscheStufe(d,codeVon(k)))return satz(['noch als '+d.kosten.stufenName+' geführt; Stufe in «Quellen» wählen'],'achtung');return satz([d.kosten.netto?euro(d.kosten.netto)+' netto':'noch ohne Beträge',d.kosten.prozent!==null&&d.kosten.prozent!==undefined&&d.kosten.prozent+' % geklärt'])}
    case 'mappe':{if(!d.listen)return {text:'',art:''};const l=k?mappenZu(k,d):mappen(d);if(!l.length)return fehlt();const p=l.flatMap(m=>punkteDer(d,m));return satz([l.length>1?l.length+' Mappen':'',wahr(p.length,'Position','Positionen'),p.length&&p.filter(x=>x.status==='entschieden').length+' entschieden'])}
    case 'produkte':return d.produkte===undefined?{text:'',art:''}:d.produkte?satz([d.produkte+' ausgewählt']):fehlt('noch keine ausgewählt');
    case 'leitidee':return d.leitidee===undefined?{text:'',art:''}:voll(d.leitidee?.satz)?satz(['«'+kurz(d.leitidee.satz,70)+'»']):fehlt('noch kein Leitsatz');
    case 'machbarkeit':return d.machbarkeit===undefined?{text:'',art:''}:d.machbarkeit?satz([kurz(d.machbarkeit.titel,50)]):fehlt('noch keine Studie');
    case 'angaben':{if(!d.angaben)return {text:'',art:''};const l=Object.values(d.angaben),o=l.filter(x=>x.stand==='offen'||!voll(x.text)).length,a=l.filter(x=>x.stand==='angenommen').length;return !l.length?fehlt('noch nichts eingetragen'):satz([(l.length-o)+' Angaben',a&&a+' davon angenommen',o&&o+' offen'],a||o?'achtung':'da')}
    case 'vergabe':{if(!d.vergaben)return {text:'',art:''};const n=karte(codeVon(k))?.ve;if(n){const v=vergabeZu(k,d);return v?satz([v.angebote.zahl?wahr(v.angebote.zahl,'Angebot','Angebote'):wahr(v.positionen,'Position','Positionen')+' im LV',v.netto?euro(v.netto)+' netto':'noch ohne Preise']):fehlt()}return d.vergaben.length?satz([wahr(d.vergaben.length,'Vergabe','Vergaben')]):fehlt('noch keine')}
    case 'kostenvergleich':return d.kostenvergleiche===undefined?{text:'',art:''}:d.kostenvergleiche?satz([wahr(d.kostenvergleiche,'Kostenvergleich','Kostenvergleiche')]):fehlt('noch keiner');
    // In der Karte einer Vergabe ihr Auftrag, sonst alle zusammen
    case 'verfolgung':{if(!d.auftraege)return {text:'',art:''};const n=karte(codeVon(k))?.ve,a=n?[auftragZu(k,d)].filter(Boolean):d.auftraege,su=a.reduce((x,y)=>x+y.netto,0);return a.length?satz([n?'beauftragt'+(a[0].am?' am '+tag(a[0].am):''):wahr(a.length,'Auftrag','Aufträge'),euro(su)+' netto']):fehlt('noch kein Auftrag')}
    case 'pages':return d.pages===undefined?{text:'',art:''}:d.pages?satz([d.pages.plaene?wahr(d.pages.plaene,'Plan','Pläne')+' zu sehen':'Seite angelegt']):fehlt('noch keine Seite');
    case 'desktop':return d.desktop===undefined?{text:'',art:''}:liste(d.desktop?.ordner).length?satz([wahr(d.desktop.ordner.length,'Ordner','Ordner'),d.desktop.dateien&&wahr(d.desktop.dateien,'Datei','Dateien')]):fehlt('noch keine Ordner');
    default:return {text:'',art:''};
  }
}
/* Eine Kostenschätzung belegt keine Karte der LPH 3, und umgekehrt: Welche Stufe gilt, steht in der Kostenberechnung. */
const falscheStufe=(d,code)=>{const soll=/^L[12]\./.test(s(code))?['rahmen','schaetzung']:/^L3\./.test(s(code))?['berechnung']:null;return !!soll&&voll(d.kosten?.stufe)&&!soll.includes(d.kosten.stufe)};
const kurz=(t,n)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};
// Zu einer Karte zählt der Plan ihrer Phase; gibt es ihn nicht, zählen alle.
const planDer=(k,d,code=mit(k,'p'))=>{const l=liste(d.terminplan).filter(p=>p.phase===phaseVon(code));return code&&l.length?{...d,terminplan:l}:d};
const offeneVorgaenge=d=>liste(d.terminplan).filter(p=>p.state?.project?.entwurf!==true).flatMap(p=>liste(p.state?.tasks)).filter(t=>t&&ISO.test(s(t.start))&&t.status!=='Abgeschlossen'&&!ISO.test(s(t.actualEnd)));
// Wie in der Liste (zustaendigkeit in projektdokumente-kern.js): genau eine planende Stelle (G oder B), nichts mit «?»; «–» braucht keine.
const eindeutig=x=>{if(s(x.eindeutig).trim()==='–')return true;const w=Object.entries(x).filter(([k])=>k.startsWith('z_')).map(e=>s(e[1])).join(' ').toUpperCase();return !w.includes('?')&&(w.match(/[GB]/g)||[]).length===1};

// ---------- Belege ----------
const B=(v,text)=>({voll:!!v,text}),alle=(l,f)=>l.length>0&&l.every(f);
const REGELN={
  vermerk(d,k,a){
    if(!angelegt(d,'projektstartvermerk'))return null;const g=block(d,'projektstartvermerk','grundlagen');
    if(/^\d\.\d$/.test(a)){const x=g.find(z=>s(z.code)===a);if(!x)return null;return ja(x.bestaetigt)?B(true,'Im Startvermerk bestätigt'+(voll(x.stand)?': '+kurz(x.stand,160):'')+'.'):voll(x.stand)?B(false,'Im Startvermerk eingetragen, noch nicht bestätigt: '+kurz(x.stand,160)+'.'):null}
    if(a==='grundlagen'){const l=g.filter(z=>/^1\.[4-8]$/.test(s(z.code))),o=l.filter(z=>!ja(z.bestaetigt));return !l.length||o.length===l.length?null:B(!o.length,o.length?'Im Startvermerk bestätigt: '+(l.length-o.length)+' von '+l.length+' Grundlagen; offen '+auf(o.map(z=>kurz(s(z.thema).split(':')[0],40)),3)+'.':'Im Startvermerk sind alle '+l.length+' Grundlagen bestätigt.')}
    if(a==='leistungen'){const l=block(d,'projektstartvermerk','grundleistungen'),b=l.filter(z=>voll(z.beauftragt)),n=b.filter(z=>s(z.beauftragt)==='nein');return !b.length?null:B(b.length===l.length,'Im Startvermerk beurteilt: '+b.length+' von '+l.length+' Grundleistungen'+(n.length?', nicht beauftragt '+n.map(z=>s(z.code)).join(' '):'')+'.')}
    if(a==='fachplaner'){const l=block(d,'projektstartvermerk','fachplaner'),b=l.filter(z=>voll(z.beauftragt));return !b.length?null:B(b.length===l.length,'Im Startvermerk erfasst: '+b.length+' von '+wahr(l.length,'Disziplin','Disziplinen')+', beauftragt '+b.filter(z=>ja(z.beauftragt)).length+'.')}
    if(a==='parameter'){const l=block(d,'projektstartvermerk','parameter'),b=l.filter(z=>voll(z.festlegung));return !b.length?null:B(b.length===l.length,'Im Startvermerk festgelegt: '+b.length+' von '+l.length+' Projektparametern.')}
    if(a==='rollen'){const l=block(d,'projektstartvermerk','rollen'),b=l.filter(z=>voll(z.person));return !b.length?null:B(b.length===l.length,'Im Startvermerk benannt: '+b.length+' von '+l.length+' Rollen.')}
    if(a==='bemusterung'){const x=block(d,'projektstartvermerk','weitere').find(z=>/bemusterung/i.test(s(z.thema)));return x&&voll(x.vereinbart)?B(false,'Im Startvermerk: Bemusterung '+(ja(x.vereinbart)?'vereinbart':'nicht vereinbart')+'.'):null}
    return null;
  },
  gespraech(d,k,a,x){
    const [b]=gespraecheZu(k,d,x.code);if(!b)return null;const f=b.status==='festgehalten',name='«'+kurz(b.titel,80)+'»';
    if(a==='geplant')return B(!!(f||b.optionen?.einladung?.am||b.optionen?.eingeladen_am),name+(f?' hat am '+tag(b.datum)+' stattgefunden.':' ist für den '+tag(b.datum)+' vorbereitet, mit '+wahr(liste(b.punkte).length,'Punkt','Punkten')+' auf der Tagesordnung.'));
    if(!f)return B(false,name+(spaet(b.datum,d.heute)?' war am '+tag(b.datum)+' angesetzt und ist noch nicht festgehalten.':' ist für den '+tag(b.datum)+' vorbereitet.'));
    const e=liste(b.punkte).filter(p=>p.erg?.status==='entschieden').length;return B(true,name+' vom '+tag(b.datum)+' ist festgehalten'+(e?', '+wahr(e,'Entscheidung','Entscheidungen'):'')+'; das Protokoll liegt im Desktop.');
  },
  planliste(d,k,a,q){
    if(!angelegt(d,'planliste'))return null;const p=plaene(d),NAME={LP:['Lageplan','Lagepläne','Lageplänen'],GR:['Grundriss','Grundrisse','Grundrissen'],SC:['Schnitt','Schnitte','Schnitten'],AN:['Ansicht','Ansichten','Ansichten'],DT:['Detail','Details','Details'],TH:['Themenplan','Themenpläne','Themenplänen']},[was,art='']=/^(index|zahl)/.test(a)?a.split(' '):[a];
    if(!p.length)return null;
    if(was==='arten'){const je=(/^L5/.test(q.code)?['GR','SC','AN','DT']:['LP','GR','SC','AN']).map(c=>[plaene(d,c).length,NAME[c]]),f=je.filter(x=>!x[0]);return B(!f.length,'In der Planliste: '+wahr(p.length,'Plan','Pläne')+', davon '+auf(je.filter(x=>x[0]).map(x=>wahr(x[0],x[1][0],x[1][1])))+(f.length?'; es fehlt '+auf(f.map(x=>x[1][0])):'')+'.')}
    if(was==='nummern'){const n=p.filter(x=>voll(x.lfd)||voll(x.plannummer)),m=p.filter(x=>voll(x.massstab));return B(n.length===p.length&&m.length===p.length,'In der Planliste: Nummer bei '+n.length+', Maßstab bei '+m.length+' von '+wahr(p.length,'Plan','Plänen')+(/^L5/.test(q.code)?'; die Stände der LPH 5 (Vorabzug, zur Abstimmung, zur Ausführung) und die Reihenfolge der Indizes gibt sie vor':'')+'.')}
    // Was «zur Ausführung» steht, braucht einen gültigen Index; ob es geprüft ist, weiß nur, wer es geprüft hat.
    if(was==='ausfuehrung'){const l=p.filter(x=>x.status==='zur Ausführung'),o=l.filter(x=>!voll(x.index)||/^VA/i.test(s(x.index)));return l.length?B(false,'In der Planliste stehen '+l.length+' von '+wahr(p.length,'Plan','Plänen')+' auf «zur Ausführung»'+(o.length?'; ohne gültigen Index: '+auf(o.map(x=>s(x.titel)+(voll(x.index)?' ('+s(x.index)+')':'')),4):', alle mit gültigem Index')+'.'):null}
    if(was==='zahl'){const n=plaene(d,art).length;return n?B(false,'In der Planliste: '+wahr(n,NAME[art][0],NAME[art][1])+'.'):null}
    if(was==='index'){const l=art?plaene(d,art):p,i=l.filter(x=>voll(x.index)&&voll(x.indexdatum)&&!q.alt(x.indexdatum));return !l.length?null:i.length?B(i.length===l.length&&!q.ungewiss,'In der Planliste: Index und Datum'+(q.von&&q.code[1]>'3'?' aus dieser Phase':'')+' bei '+i.length+' von '+wahr(l.length,art?NAME[art][0]:'Plan',art?NAME[art][2]:'Plänen')+'.'):null}
    const l=p.filter(x=>x.status===was);return l.length?B(l.length===p.length,'In der Planliste stehen '+l.length+' von '+wahr(p.length,'Plan','Plänen')+' auf «'+was+'».'):null;
  },
  ordner(d){const o=liste(d.desktop?.ordner);return o.length>2?B(true,'Im Desktop liegen '+o.length+' Ordner: '+auf(o,4)+'.'):null},
  verteiler(d){const z=zeilen(d,'verteiler').filter(x=>Object.entries(x).some(([k,v])=>/^a\d+$/.test(k)&&voll(v)&&v!=='–'));return z.length?B(false,'Im Verteiler ist für '+wahr(z.length,'Empfänger','Empfänger')+' festgelegt, was in welchem Format hinausgeht.'):null},
  formate(d,k,a){const z=zeilen(d,'austausch'),f=z.filter(x=>voll(x.dateiformat)),v=z.filter(x=>ISO.test(s(x.vereinbart_am)));if(a==='vereinbart')return v.length?B(v.length===z.length,'Austauschformat vereinbart mit '+v.length+' von '+wahr(z.length,'Fachplanung','Fachplanungen')+'.'):null;return f.length?B(f.length===z.length,'Austauschformate für '+f.length+' von '+wahr(z.length,'Fachplanung','Fachplanungen')+' vorgeschlagen'+(v.length?', '+v.length+' vereinbart':'')+'.'):null},
  bedarf(d,k,a){
    const z=zeilen(d,'fachplanerbedarf');if(!z.length)return null;const n=z.filter(x=>x.erforderlich==='ja');
    if(a==='beurteilt'){const b=z.filter(x=>voll(x.erforderlich)&&x.erforderlich!=='prüfen');return b.length?B(b.length===z.length,'Im Fachplanerbedarf beurteilt: '+b.length+' von '+wahr(z.length,'Disziplin','Disziplinen')+', nötig '+n.length+'.'):null}
    if(!n.length)return null;
    if(a==='empfohlen'){const b=n.filter(x=>x.beauftragt==='ja'||['empfohlen','beauftragt'].includes(x.status)),j=n.filter(x=>x.beauftragt==='ja').length;return b.length?B(b.length===n.length,'Empfohlen oder beauftragt: '+b.length+' von '+n.length+' nötigen Disziplinen, beauftragt '+j+'.'):null}
    const W={angebot_am:'Ein Angebot liegt vor bei ',abgrenzung:'Die Abgrenzung steht bei ',bewertung:'Bewertet ist ',bis:'Eine Frist für die Beauftragung steht bei '},b=n.filter(x=>voll(x[a])||x.beauftragt==='ja');return b.length?B(false,W[a]+b.length+' von '+n.length+' nötigen Disziplinen.'):null;
  },
  schnittstellen(d,k,a){
    const z=zeilen(d,'schnittstellen').filter(x=>voll(x.thema));if(!z.length)return null;const o=z.filter(x=>!eindeutig(x));
    if(a==='da')return B(false,'In der Matrix stehen '+wahr(z.length,'Schnittstelle','Schnittstellen')+' aus der Bürovorlage.');
    if(a==='eindeutig')return B(!o.length,o.length?'Zuständigkeit eindeutig bei '+(z.length-o.length)+' von '+z.length+' Schnittstellen; zu klären: '+auf(o.map(x=>kurz(x.thema,40)),3)+'.':'Bei allen '+z.length+' Schnittstellen ist die Zuständigkeit eindeutig.');
    if(a==='offen'){const m=z.filter(x=>x.status==='offen – Kick-off');return m.length?B(o.every(x=>x.status==='offen – Kick-off'),wahr(m.length,'Punkt ist','Punkte sind')+' für das Kick-off vorgemerkt.'):null}
    const f=z.filter(x=>a==='liefert'?voll(x.liefert):voll(x.lieferung1)||voll(x.lieferung2));return f.length?B(f.length===z.length,(a==='liefert'?'Was geliefert wird, steht bei ':'Ein Liefertermin steht bei ')+f.length+' von '+z.length+' Schnittstellen.'):null;
  },
  fragen(d,k,a){
    const z=zeilen(d,'fragenliste').filter(x=>voll(x.frage)&&x.status!=='entfällt'),f=a==='alle'||a==='beantwortet'?z:z.filter(x=>a.split(' ').includes(s(x.disziplin)));if(!f.length)return null;
    const o=f.filter(x=>x.status==='offen').length,wer=a==='alle'?' in '+wahr(new Set(f.map(x=>s(x.disziplin))).size,'Disziplin','Disziplinen'):a==='beantwortet'?'':' an '+a.split(' ').join(' und ');
    return a==='beantwortet'?B(!o,o?(f.length-o)+' von '+f.length+' Fragen beantwortet oder mit Termin; '+o+' offen.':'Alle '+f.length+' Fragen sind beantwortet oder haben einen Termin.'):B(false,'In der Fragenliste: '+wahr(f.length,'Frage','Fragen')+wer+', '+(o?o+' offen':'alle beantwortet')+'.');
  },
  kickoff(d,k,a){
    if(!angelegt(d,'kickoff'))return null;
    if(a==='rhythmus'){const x=block(d,'kickoff','rhythmus')[0]||{},f=['runden','kommunikation','planstaende'].filter(i=>voll(x[i])),y=block(d,'kickoff','austausch')[0]||{};return f.length?B(f.length===3&&voll(y.dateiformat),'Im Kick-off festgelegt: '+auf([voll(x.runden)&&'Koordinationsrunden',voll(x.kommunikation)&&'Kommunikationsweg',voll(x.planstaende)&&'Planstände',voll(y.dateiformat)&&'Austauschformat'])+'.'):null}
    const l=block(d,'kickoff',a),f=l.filter(x=>a==='lieferumfang'?voll(x.umfang01)&&voll(x.umfang_end):voll(x.kostengruppen)&&voll(x.tiefe));return f.length?B(f.length===l.length,(a==='lieferumfang'?'Lieferumfang':'Kostenbeitrag')+' vereinbart für '+f.length+' von '+wahr(l.length,'Disziplin','Disziplinen')+': '+auf(f.map(x=>s(x.disziplin)),6)+'.'):null;
  },
  ausgabe(d,k,a,q){
    const [x]=ausgabenZu(k,d,q.code);if(!x)return null;const aus=x.status==='ausgegeben',pl=liste(x.inhalt?.plaene),un=liste(x.inhalt?.unterlagen),an=liste(x.empfaenger).map(e=>s(e?.name)).filter(Boolean),text=s(x.nachricht?.text),name='«'+kurz(x.titel,80)+'»',am=tag(x.datum);
    if(a==='versand'||a==='fachplaner'){if(!aus)return B(false,name+(x.status==='vorgelegt'?' liegt der Projektleitung vor.':' ist in Vorbereitung.'));const fp=liste(x.empfaenger).filter(e=>e?.rolle==='fachplaner').length;return a==='fachplaner'?fp?B(false,'Ausgegeben am '+am+' an '+wahr(fp,'Fachplaner','Fachplaner')+': '+auf(an,5)+'.'):null:B(pl.every(p=>voll(p.index)),'Ausgegeben am '+am+' an '+auf(an,5)+(pl.length?', '+wahr(pl.length,'Plan','Pläne')+(pl.every(p=>voll(p.index))?' mit Index':', '+pl.filter(p=>!voll(p.index)).length+' ohne Index'):'')+'.')}
    if(a==='paket'){const f=liste(x.inhalt?.fehlt).map(e=>s(e?.titel));return B(false,'In der Ausgabe '+name+': '+auf([pl.length&&wahr(pl.length,'Plan','Pläne'),...un.map(u=>kurz(u.titel||u.name,50))],5)+(f.length?'; noch nicht dabei '+auf(f,4):'')+'.')}
    if(a==='kopf'){if(!pl.length)return null;const i=pl.filter(p=>voll(p.index)).length,g=pl.filter(p=>p.kopf?.woher?.index==='plankopf').length;return B(false,'Index bei '+i+' von '+wahr(pl.length,'Plan','Plänen')+(g?', '+g+' davon aus dem Plankopf gelesen':'')+'.')}
    if(a==='freigabe')return x.status==='vorgelegt'?B(false,name+' liegt der Projektleitung zur Freigabe vor.'):aus?B(false,'Am '+am+' von der Projektleitung ausgegeben; die gestalterische Freigabe steht nicht im Office.'):null;
    if(a==='terminplan'){const t=un.some(u=>/terminplan/i.test(s(u.titel||u.name))),e=un.some(u=>/entscheidungsliste/i.test(s(u.titel||u.name)));return t||e?B(aus&&t&&e,(t&&e?'Terminplan und Entscheidungsliste liegen':t?'Der Terminplan liegt':'Die Entscheidungsliste liegt')+' bei.'):null}
    if(!text)return null;
    if(a==='keinefreigabe')return /keine freigabe|nicht die freigabe/i.test(text)?B(aus,(aus?'Steht in der Nachricht vom '+am:'Steht im Entwurf der Nachricht')+'.'):null;
    if(a==='aenderungen')return /neu gegenüber|geändert|änderung/i.test(text)?B(false,'Die Änderungen stehen in der Nachricht'+(aus?' vom '+am:'')+'.'):null;
    if(a==='frist'){const t=[...new Set(text.match(/\b\d{1,2}\.\d{1,2}\.(?:20\d\d)?/g)||[])].filter(q=>q!==am);return t.length?B(false,'In der Nachricht genannt: '+auf(t,3)+'.'):null}
    return null;
  },
  eingang(d,k,a,x){
    const l=liste(d.eingaenge).filter(e=>e.status==='eingegangen'&&!x.alt(e.datum)).sort((x,y)=>s(y.datum).localeCompare(s(x.datum))),FACH={HLS:['HLS','ELT']},von=k?.start_date||'';
    if(a==='stand'){const p=l.filter(e=>e.stand==='endstand').flatMap(e=>liste(e.inhalt?.plaene)),u=p.filter(x=>x.grund?.stand==='ueberholt').length;return p.length?B(!u,u?wahr(u,'Plan ist','Pläne sind')+' auf einem überholten Stand gezeichnet.':'Kein Plan der Endbeiträge ist auf einem überholten Stand gezeichnet.'):null}
    if(x.ungewiss)return null;
    if(a==='ALLE'||a==='stand01'){const f=l.filter(e=>!['AG','BEH',''].includes(s(e.disziplin))),wer=[...new Set(f.map(e=>s(e.disziplin)))];if(!f.length)return null;const p=f.flatMap(e=>liste(e.inhalt?.plaene)),u=p.filter(y=>y.grund?.stand==='ueberholt').length;
      return a==='ALLE'?B(false,'Seit Beginn der Phase eingetragen: '+auf(wer.map(w=>w+' am '+tag(f.find(e=>e.disziplin===w).datum)),6)+'.'):p.length?B(false,'Die Beiträge enthalten '+wahr(p.length,'Plan','Pläne')+(u?', '+u+' davon auf überholtem Stand gezeichnet':', keiner auf überholtem Stand gezeichnet')+'.'):null}
    const e=l.filter(x=>(FACH[a]||[a]).includes(x.disziplin)&&(a!=='AG'||!von||s(x.datum)>=s(von)));if(!e.length)return null;
    if(a==='AG')return B(false,'Eingetragen am '+tag(e[0].datum)+': «'+kurz(e[0].titel,90)+'».');
    const p=e.flatMap(x=>liste(x.inhalt?.plaene)),u=p.filter(x=>x.grund?.stand==='ueberholt').length;return B(false,'Beitrag vom '+tag(e[0].datum)+' ('+[...new Set(e.map(x=>x.disziplin))].join(', ')+')'+(p.length?': '+wahr(p.length,'Plan','Pläne'):'')+(u?', '+u+' auf überholtem Stand gezeichnet':'')+'.');
  },
  beitraege(d,k,a,q){
    const z=zeilen(d,'eingang').filter(x=>voll(x.disziplin));if(!z.length)return null;
    if(a==='rueckmeldung'){const r=z.filter(x=>voll(x.rueckmeldung)&&x.rueckmeldung!=='ausstehend');return r.length?B(r.length===z.length,'Rückmeldung von '+r.length+' von '+wahr(z.length,'Disziplin','Disziplinen')+': '+auf([r.filter(x=>x.rueckmeldung==='stimmt überein').length+' ohne Einwand',r.filter(x=>x.rueckmeldung==='Vorbehalt').length&&r.filter(x=>x.rueckmeldung==='Vorbehalt').length+' mit Vorbehalt'])+'.'):null}
    const f=a==='01'?'eingang01':'eingang_end',e=z.filter(x=>ISO.test(s(x[f]))&&!q.alt(x[f])),un=a==='01'?e.filter(x=>x.vollstaendig!=='ja'):[],o=z.filter(x=>!e.includes(x));
    return e.length?B(!o.length&&!un.length,(a==='01'?'Arbeitsstand 01':'Endstand')+' eingegangen von '+auf(e.map(x=>s(x.disziplin)+' am '+tag(x[f])),5)+(o.length?'; es fehlt '+auf(o.map(x=>s(x.disziplin)),5):'')+(un.length?'; Umfang noch nicht bestätigt bei '+auf(un.map(x=>s(x.disziplin)),4):'')+'.'):null;
  },
  klaerung(d,k,a){
    const z=zeilen(d,'klaerungsliste').filter(x=>voll(x.sachverhalt)&&x.status!=='entfällt');if(!z.length)return null;const o=z.filter(offenK);
    if(a==='vollstaendig'){const l=z.filter(x=>!voll(x.verantwortlich)||!ISO.test(s(x.frist))||!voll(x.ort)&&!voll(x.plan));return B(!l.length,l.length?wahr(z.length,'Punkt','Punkte')+' erfasst, bei '+l.length+' fehlt Ort, Verantwortlicher oder Frist.':'Alle '+z.length+' Punkte haben Ort, Verantwortlichen und Frist.')}
    if(a==='zugewiesen'){const l=o.filter(x=>!voll(x.verantwortlich));return o.length?B(!l.length,l.length?l.length+' von '+o.length+' offenen Punkten haben noch niemanden.':'Alle '+o.length+' offenen Punkte sind zugewiesen.'):null}
    if(a==='ag'){const l=z.filter(x=>x.ag==='ja'||x.status==='Entscheidungspunkt');return B(false,l.length?wahr(l.length,'Punkt','Punkte')+' für den Auftraggeber markiert.':'Kein Punkt ist für den Auftraggeber markiert.')}
    if(a==='geloest'){const g=z.length-o.length;return g?B(!o.length,g+' von '+z.length+' Punkten gelöst.'):null}
    if(a==='geschlossen'){const l=o.filter(x=>x.status!=='Vorbehalt');return B(!l.length,l.length?l.length+' von '+z.length+' Punkten sind noch offen.':'Alle '+z.length+' Punkte sind gelöst oder als Vorbehalt geführt.')}
    if(a==='vorbehalt'){const v=z.filter(x=>x.status==='Vorbehalt').length,r=o.length-v;return B(!r,r?wahr(r,'Konflikt ist','Konflikte sind')+' weder gelöst noch als Vorbehalt geführt.':'Jeder Konflikt ist gelöst oder als Vorbehalt geführt'+(v?' ('+v+')':'')+'.')}
    if(a==='offen')return o.length?B(false,wahr(o.length,'offener Punkt','offene Punkte')+' in der Klärungsliste.'):B(false,'In der Klärungsliste ist nichts mehr offen.');
    const l=z.filter(x=>liste(x.disziplinen).includes(a)||x.verantwortlich===a);return l.length?B(false,wahr(l.length,'Punkt','Punkte')+' mit '+a+' in der Klärungsliste, '+l.filter(offenK).length+' offen.'):null;
  },
  entscheidung(d,k,a){
    const l=eigentlich(d).filter(x=>x.status!=='entfällt'),o=l.filter(offenE),e=l.filter(x=>x.status==='entschieden');
    if(a==='uebernommen'){if(!angelegt(d,'klaerungsliste'))return null;const E=liste(d.listen.entscheidungsliste),ids=new Set(E.map(z=>z.id)),aus=new Set(E.map(z=>z.daten?.herkunft_ref?.zeile_id)),p=liste(d.listen.klaerungsliste).filter(z=>offenK(z.daten||{})&&(z.daten?.ag==='ja'||z.daten?.status==='Entscheidungspunkt')),q=p.filter(z=>!ids.has(z.daten.entscheidung_id)&&!aus.has(z.id));return p.length?B(!q.length,q.length?q.length+' von '+wahr(p.length,'Entscheidungspunkt','Entscheidungspunkten')+' der Klärungsliste stehen noch nicht in der Entscheidungsliste.':'Alle '+p.length+' Entscheidungspunkte der Klärungsliste stehen in der Entscheidungsliste.'):null}
    if(!l.length)return null;
    if(a==='offen')return B(false,o.length?wahr(o.length,'Entscheidung ist','Entscheidungen sind')+' offen: '+auf(o.map(x=>kurz(x.thema||x.frage,50)),3)+'.':'Keine Entscheidung ist mehr offen.');
    if(a==='entschieden'){if(!e.length)return null;const f=e.filter(x=>!ISO.test(s(x.entschieden_am))||!voll(x.entscheider));return B(!o.length&&!f.length,wahr(e.length,'Entscheidung','Entscheidungen')+' getroffen'+(f.length?', bei '+f.length+' fehlt Datum oder Entscheider':', mit Datum und Entscheider')+(o.length?'; '+o.length+' offen':'')+'.')}
    if(a==='bestaetigt'){if(!e.length)return null;const f=e.filter(x=>!ISO.test(s(x.bestaetigt_am)));return B(!f.length,f.length?f.length+' von '+wahr(e.length,'Entscheidung','Entscheidungen')+' sind noch nicht in Textform bestätigt.':'Alle '+e.length+' Entscheidungen sind in Textform bestätigt.')}
    if(a==='kostenentscheidung'){const x=e.find(y=>/kosten|budget/i.test(s(y.thema)+' '+s(y.frage)));return x?B(ISO.test(s(x.bestaetigt_am)),'Entschieden am '+tag(x.entschieden_am)+': «'+kurz(x.thema||x.frage,80)+'»'+(ISO.test(s(x.bestaetigt_am))?', bestätigt am '+tag(x.bestaetigt_am):', noch nicht in Textform bestätigt')+'.'):null}
    if(!o.length)return null;
    const F={optionen:[x=>varianten(x).length>1,'Zwei oder mehr Optionen stehen bei '],kosten:[x=>varianten(x).length>1&&varianten(x).every(y=>voll(y.betrag)||voll(y.kosten)||voll(y.kennwert)),'Kosten je Option stehen bei '],folgen:[x=>varianten(x).some(y=>voll(y.termine)||voll(y.genehmigung)),'Folgen für Termine oder Genehmigung stehen bei '],
      empfehlung:[x=>voll(x.empfehlung),'Eine Empfehlung steht bei '],bis:[x=>voll(x.bis)||voll(x.termin),'Eine Frist steht bei '],annahme:[x=>voll(x.annahme)&&(voll(x.bis)||voll(x.termin)),'Frist und Annahme für die Weiterplanung stehen bei ']}[a];
    if(!F)return null;const f=o.filter(F[0]);return f.length?B(f.length===o.length&&a!=='folgen',F[1]+(f.length===o.length?(o.length===1?'der offenen Entscheidung':'allen '+o.length+' offenen Entscheidungen'):f.length+' von '+o.length+' offenen Entscheidungen')+'.'):null;
  },
  vorlagen(d){const l=zeilen(d,'entscheidungsvorlagen').filter(x=>x.form!=='mustermappe'),v=l.filter(x=>x.status==='vorgelegt');return v.length?B(false,'«'+kurz(v[0].titel,80)+'» ist'+(ISO.test(s(v[0].vorgelegt_am))?' seit dem '+tag(v[0].vorgelegt_am):'')+' vorgelegt.'):null},
  mappe(d,k,a){
    const m=mappenZu(k,d);if(!m.length)return null;const p=m.flatMap(x=>punkteDer(d,x)),n=p.length,wie=m.length===1?'In der Mappe «'+kurz(m[0].themenpaket||m[0].titel,60)+'»':'In '+m.length+' Mustermappen',von=f=>p.filter(f).length;
    if(a==='pakete')return B(false,wahr(m.length,'Themenpaket','Themenpakete')+' angelegt: '+auf(m.map(x=>kurz(x.themenpaket||x.titel,40)),6)+'.');
    if(a==='da'||a==='positionen')return B(false,wie+' '+(n===1?'steht 1 Position':'stehen '+n+' Positionen')+'.');
    if(!n)return null;const W=(f,t,ganz=true)=>{const x=von(f);return x?B(ganz&&x===n,wie+' '+t+' '+x+' von '+wahr(n,'Position','Positionen')+'.'):null};
    if(a==='codes')return W(x=>voll(x.muster?.code),'haben einen Referenzcode');
    if(a==='zonen')return W(x=>voll(x.muster?.zonen),'nennen ihre Räume oder Zonen',false);
    if(a==='varianten')return W(x=>varianten(x).length>1,'haben mindestens zwei Varianten',false);
    if(a==='empfehlung')return W(x=>voll(x.empfehlung),'haben eine Empfehlung',false);
    if(a==='fotos')return W(x=>varianten(x).some(y=>liste(y.muster_fotos).length),'haben Fotos der Muster',false);
    if(a==='kosten')return W(x=>voll(x.muster?.kosten)||varianten(x).some(y=>voll(y.kennwert)||voll(y.betrag)),'nennen Kosten',false);
    if(a==='entschieden')return W(x=>x.status==='entschieden','sind entschieden');
    if(a==='uebernommen')return W(x=>!!x.kobe_uebernahme,'sind in die Kostenberechnung übernommen',false);
    if(a==='offen'){const o=n-von(x=>x.status==='entschieden');return B(!o,o?wie+' sind '+o+' von '+wahr(n,'Position','Positionen')+' offen.':'Alle '+n+' Positionen sind entschieden.')}
    if(a==='vorgelegt'){const v=m.filter(x=>x.status==='vorgelegt'||ISO.test(s(x.vorgelegt_am)));return v.length?B(v.length===m.length,'Die Mappe ist'+(ISO.test(s(v[0].vorgelegt_am))?' seit dem '+tag(v[0].vorgelegt_am):'')+' vorgelegt.'):null}
    return null;
  },
  dokumente(d){const z=zeilen(d,'dokumente').filter(x=>voll(x.ergebnis)),m=z.filter(x=>voll(x.stand));return m.length?B(false,'Im Register haben '+m.length+' von '+wahr(z.length,'Ergebnis','Ergebnissen')+' einen Stand.'):null},
  termin(d,k,a,x){const t=offeneVorgaenge(planDer(k,d,x.code)).filter(x=>new RegExp(a,'i').test(s(x.name))).sort((x,y)=>s(x.start).localeCompare(s(y.start)))[0];return t?B(false,'Im Terminplan: «'+kurz(t.name,80)+'» am '+tag(t.start)+'.'):null},
  bezug(d,k,a,x){const b=d.kosten?.bezug;if(!b||falscheStufe(d,x.code))return null;const l=a.split(' '),f=l.filter(x=>voll(b[x])),e={BGF:' m²',BRI:' m³',NUF:' m²'};return f.length?B(f.length===l.length&&x.code==='L3.MEN.1','In der '+(d.kosten.stufenName||'Kostenberechnung')+': '+auf(f.map(x=>x+' '+Number(b[x]).toLocaleString('de-DE',{maximumFractionDigits:0})+e[x]))+(f.length<l.length?'; es fehlt '+auf(l.filter(x=>!f.includes(x))):'')+'.'):null},
  kosten(d,k,a,q){
    const x=d.kosten;if(!x||falscheStufe(d,q.code))return null;const n=x.positionen||0;
    if(a==='mengen')return x.ausModell?B(false,x.ausModell+' von '+wahr(n,'Position','Positionen')+' haben ihre Menge aus dem Modell oder einer Auswertung.'):n?B(false,wahr(n,'Position','Positionen')+' mit Menge, keine davon aus dem Modell.'):null;
    if(a==='zugeordnet')return n?B(!x.ohneKg,x.ohneKg?wahr(x.ohneKg,'Position hat','Positionen haben')+' keine Kostengruppe.':'Alle '+n+' Positionen haben eine Kostengruppe.'):null;
    if(a==='kopf'){const f=[x.norm&&'Norm '+x.norm,x.kostenstand&&'Kostenstand '+x.kostenstand,x.ust&&'Umsatzsteuer '+x.ust].filter(Boolean);return f.length?B(f.length===3,'Auf dem Deckblatt: '+auf(f)+'.'):null}
    if(a==='vollstaendig')return x.prozent===null||x.prozent===undefined?null:B(x.prozent===100,x.prozent+' % der Kostengruppen sind geklärt'+(x.offen?'; '+wahr(x.offen,'Position ist','Positionen sind')+' offen':'')+'.');
    if(a==='offen')return B(false,x.offen?wahr(x.offen,'Position ist','Positionen sind')+' noch offen.':'Keine Position ist offen.');
    if(a==='quellen')return n?B(x.mitQuelle===n,'Eine Quelle steht bei '+x.mitQuelle+' von '+wahr(n,'Position','Positionen')+'.'):null;
    if(a==='vergleich')return x.vergleich?B(q.code==='L3.KOB.1'&&!x.ohneUrsache,'In der Kostenberechnung steht der Vergleich mit der Kostenschätzung'+(x.abweichungen?'; eine Ursache steht bei '+(x.abweichungen-x.ohneUrsache)+' von '+wahr(x.abweichungen,'Abweichung','Abweichungen'):'')+'.'):null;
    if(a==='vorgabe')return x.vorgabe?B(!(x.ueberVorgabe>0),'Kostenvorgabe '+euro(x.vorgabe)+(x.ueberVorgabe>0?', darüber um '+euro(x.ueberVorgabe):', eingehalten')+'.'):null;
    if(a==='staende')return x.staende?B(false,wahr(x.staende,'Stand ist','Stände sind')+' festgehalten; der Vergleich zeigt, was sich geändert hat.'):null;
    if(a==='abgegeben')return x.abgegeben?B(true,'Abgegeben am '+tag(x.abgegeben.am)+(x.abgegeben.an?' an '+x.abgegeben.an:'')+': «'+kurz(x.abgegeben.label,80)+'».'):null;
    return null;
  },
  gebaeudeklasse(d){const g=d.machbarkeit?.gk||block(d,'projektstartvermerk','parameter').find(z=>z.code==='P-GKL'&&voll(z.festlegung))?.festlegung;return g?B(false,(d.machbarkeit?.gk?'Aus der Machbarkeit: Gebäudeklasse '+g:'Im Startvermerk: '+kurz(g,80))+'.'):null},
  baurecht(d){const m=d.machbarkeit;return m&&(m.grz||m.gfz||m.festsetzungen)?B(false,'In der Machbarkeit: '+auf([m.festsetzungen&&wahr(m.festsetzungen,'Festsetzung','Festsetzungen')+' gelesen',m.grz&&'GRZ '+m.grz,m.gfz&&'GFZ '+m.gfz])+'.'):null},
  grundstueck(d){const m=d.machbarkeit;return m?.flurstuecke?B(false,'In der Machbarkeit: Flurstück '+kurz(m.flurstuecke,80)+' mit den Grenzen aus dem Kataster.'):null},
  abstand(d){const m=d.machbarkeit;return m?.haeuser?B(false,'Die Machbarkeit hält die Abstandsflächen ihrer Variante ein; für den Entwurf bitte nachrechnen.'):null},
  stellplaetze(d){const m=d.machbarkeit;return m?.stellplaetze?B(false,'In der Machbarkeit festgesetzt: '+kurz(m.stellplaetze,120)+'.'):null},
  umgebung(d){const l=liste(d.machbarkeit?.umgebung);return l.length?B(false,'In der Umgebung fällt auf: '+auf(l.map(x=>kurz(x,50)),4)+'.'):null},
  // Was die Machbarkeitsstudie selbst als Beleg für diesen Prüfpunkt festgehalten hat (machbarkeit-projekt.js, belege); a: ein anderer Prüfpunkt
  studie(d,k,a,x){const b=liste(d.machbarkeit?.belege).find(z=>z?.code===(a||x.id));return b&&voll(b.satz)?B(b.voll===true,'Machbarkeit: '+s(b.satz)):null},
  varianten(d,k,a){const m=d.machbarkeit;if(!m?.varianten)return null;return B(false,'In der Machbarkeit '+(m.varianten===1?'steht eine Variante':'stehen '+m.varianten+' Varianten')+(a==='vergleich'?', im Bericht nebeneinander mit Flächen, Kostenrahmen und Baurecht':', jede mit denselben Blättern')+'.')},
  angabe(d,k,a){const x=d.angaben?.[a];return x&&voll(x.text)&&x.stand!=='offen'?B(['angegeben','belegt'].includes(x.stand),'In den Angaben zum Projekt'+(x.stand==='angenommen'?', angenommen':'')+': '+kurz(x.text,200)+'.'):null},
  leitidee(d,k,a){
    const l=d.leitidee;if(!l)return null;
    if(a==='satz')return voll(l.satz)?B(true,'Der Leitsatz steht: «'+kurz(l.satz,200)+'»'):null;
    if(a==='saetze')return l.saetze?B(l.saetze>=3&&l.saetze<=5,l.saetze===1?'In der Leitidee steht 1 Satz.':'In der Leitidee stehen '+l.saetze+' Sätze.'):null;
    if(a==='notizen')return l.notizen?B(l.ohneText===0,'Im Notizbuch der Leitidee: '+wahr(l.notizen,'Eintrag','Einträge')+(l.ohneText?', '+l.ohneText+' ohne einen Satz dazu':'')+'.'):null;
    return l.pruefung?B(false,'Zuletzt geprüft am '+tag(l.pruefung.am)+' («'+kurz(l.pruefung.anlass,60)+'»): '+l.pruefung.da+' von '+wahr(l.pruefung.alle,'Satz','Sätzen')+' noch da.'):null;
  },
  fortgeschrieben(d,k,a,x){const p=liste(d.terminplan).filter(q=>q.phase===phaseVon(x.code)&&q.state?.project?.entwurf!==true)[0];return p?B(false,(voll(p.state?.project?.standDate)?'Der Terminplan hat den Stand '+tag(p.state.project.standDate)+' und ist':'Der Terminplan ist')+' zuletzt am '+tag(p.updated_at)+' geändert.'):null},
  plan(d,k,a){const p=liste(d.terminplan).filter(q=>q.phase===a),f=p.find(q=>q.state?.project?.entwurf!==true)||p[0];return f?B(!f.state?.project?.entwurf,(a==='LPH8'?'Der Bauzeitenplan':'Der Terminplan der LPH '+a.slice(3))+' ist angelegt'+(f.state?.project?.entwurf?', noch als Entwurf':'')+'.'):null},
  vergabeplan(d,k,a){
    const v=d.vergabeplan,l=liste(v?.einheiten);if(!l.length)return null;const n=l.length,h=art=>liste(v.hinweise).filter(x=>x.art===art).length,von=f=>l.filter(f).length,je=wahr(n,'Vergabeeinheit','Vergabeeinheiten');
    if(a==='einheiten'){const m=von(x=>ISO.test(s(x.auftrag)));return B(m===n,'Im Vergabeterminplan stehen '+je+', mit Auftragstermin '+m+'.')}
    if(a==='entscheidungen'){const m=von(x=>liste(x.entscheidungen).length);return m?B(false,'Eine Entscheidung der Bauherrschaft ist eingeplant bei '+m+' von '+je+'.'):null}
    if(a==='fristen'){const m=von(x=>x.angebotsfristKT!==null&&x.angebotsfristKT>=10),f=h('feiertage');return B(m===n&&!f,'Mindestens zehn Kalendertage Angebotsfrist bei '+m+' von '+n+' Einheiten'+(f?'; '+wahr(f,'Frist liegt','Fristen liegen')+' über Feiertagen oder im August':'')+'.')}
    if(a==='auftrag'){const b=h('bindefrist'),z=h('bedarf'),p=l.map(x=>x.pufferAT).filter(Number.isFinite);return B(!b&&!z&&p.length===n&&p.every(x=>x>0),[p.length?'Puffer zwischen Auftrag und Bedarf: '+Math.min(...p)+' bis '+Math.max(...p)+' Arbeitstage':'Der Bedarf laut Bauzeitenplan fehlt',b&&wahr(b,'Bindefrist ist','Bindefristen sind')+' länger als 30 Kalendertage',z&&wahr(z,'Auftrag kommt','Aufträge kommen')+' später, als der Bauzeitenplan ihn braucht'].filter(Boolean).join('; ')+'.')}
    if(a==='lv'){const m=h('lv-spitze');return B(!m,m?kurz(liste(v.hinweise).find(x=>x.art==='lv-spitze').text,300):'In keiner Woche laufen mehr als drei Leistungsverzeichnisse des Büros gleichzeitig.')}
    return null;
  },
  vergaben(d){const l=liste(d.vergaben);return l.length?B(false,'Im Projekt: '+wahr(l.length,'Vergabe','Vergaben')+', mit Vergabevorschlag '+l.filter(v=>v.vorschlag).length+'.'):null},
  /* Eine Vergabe: was im LV, in den Terminen und in den Angeboten steht. Namen von Firmen bleiben in der Vergabe. */
  vergabe(d,k,a){
    const v=vergabeZu(k,d);if(!v)return null;const n=v.positionen,g=v.angebote,alle=wahr(n,'Position','Positionen');
    if(a==='fachplanung')return v.fachplanung?B(false,'Das LV kommt von der Fachplanung '+v.fachplanung+(n?', mit '+alle:'')+'.'):null;
    if(['versand','frist','aufforderung','auftrag'].includes(a)){
      const t=v.termine||{};if(a==='versand')return t.versand?B(false,(t.versand<=s(d.heute)?'Als Versand steht der ':'Der Versand ist vorgesehen am ')+tag(t.versand)+(t.angebotsfrist?', Angebotsabgabe am '+tag(t.angebotsfrist):'')+'.'):null;
      if(a==='auftrag')return t.auftrag||t.ausfuehrungVon?B(false,'In der Vergabe steht: '+auf([t.auftrag&&'Auftrag am '+tag(t.auftrag),t.ausfuehrungVon&&'Ausführung ab '+tag(t.ausfuehrungVon)+(t.ausfuehrungBis?' bis '+tag(t.ausfuehrungBis):'')])+'.'):null;
      if(a==='aufforderung')return t.angebotsfrist||t.bindefrist?B(!!t.angebotsfrist&&!!t.bindefrist,'In der Aufforderung: '+auf([t.angebotsfrist&&'Angebotsabgabe am '+tag(t.angebotsfrist)+', '+s(t.uhrzeit||'12:00')+' Uhr',t.bindefrist&&'Bindefrist bis '+tag(t.bindefrist)])+(t.angebotsfrist&&t.bindefrist?'':'; es fehlt '+(t.angebotsfrist?'die Bindefrist':'der Termin der Abgabe'))+'.'):null;
      if(!t.versand||!t.angebotsfrist)return null;const kt=Math.round((Date.parse(t.angebotsfrist)-Date.parse(t.versand))/864e5),heikel=/-08-/.test(t.versand+t.angebotsfrist)||t.versand.slice(5)>='12-10'||t.angebotsfrist.slice(5)<='01-15';return B(kt>=10&&!heikel,'Vom Versand bis zur Abgabe sind es '+kt+' Kalendertage'+(heikel?'; Feiertage oder August liegen darin':'')+'.');
    }
    if(a==='entscheidung'){const e=liste(d.listen?.entscheidungsliste).find(z=>z.id===v.entscheidung)?.daten;return e?B(e.status==='entschieden'&&ISO.test(s(e.bestaetigt_am)),'Die Vergabe steht in der Entscheidungsliste: '+(e.status==='entschieden'?'entschieden am '+tag(e.entschieden_am)+(ISO.test(s(e.bestaetigt_am))?', bestätigt am '+tag(e.bestaetigt_am):', noch nicht in Textform bestätigt'):'noch offen')+'.'):null}
    if(['angebote','gerechnet','preisspiegel','vorschlag'].includes(a)){
      if(a==='vorschlag')return v.vorschlag?B(g.zahl>1&&v.begruendung,'Ein Vergabevorschlag steht'+(v.begruendung?', mit Begründung':', noch ohne Begründung')+(g.zahl?', aus '+wahr(g.zahl,'Angebot','Angeboten'):'')+'.'):null;
      if(!g.zahl)return null;if(a==='angebote')return B(false,'Eingelesen: '+wahr(g.zahl,'Angebot','Angebote')+(g.unvollstaendig?', '+g.unvollstaendig+' unvollständig':'')+'.');
      if(!g.geprueft)return null;if(a==='gerechnet')return B(true,'Nachgerechnet: '+wahr(g.zahl,'Angebot','Angebote')+(g.abweichend?'; bei '+g.abweichend+' weicht die Summe ab':'; jede Summe stimmt')+'.');
      return B(g.zahl>1,'Der Preisspiegel stellt '+wahr(g.zahl,'Angebot','Angebote')+' nebeneinander, je Position'+(v.netto?', mit dem bepreisten LV als Bezug':'')+(g.auffaellig?'; '+g.auffaellig+' auffällige Preise':'')+'.');
    }
    if(!n)return null;
    if(a==='positionen')return B(v.mitMenge===n,'Im LV stehen '+alle+' in '+wahr(v.titelZahl,'Titel','Titeln')+(v.mitMenge<n?'; Menge oder Einheit fehlt bei '+(n-v.mitMenge):', jede mit Menge und Einheit')+'.');
    if(a==='mengen')return B(false,'Eine Menge steht bei '+v.mitMenge+' von '+alle+(v.mitHerkunft?', eine Herkunft bei '+v.mitHerkunft:'')+'.');
    if(a==='vorbemerkungen')return v.vorbemerkungen?B(false,'Vorbemerkungen stehen im LV.'):null;
    if(a==='herkunft')return v.mitPreis?B(v.mitHerkunft>=v.mitPreis&&v.mitPreis===n,'Bepreist sind '+v.mitPreis+' von '+n+' Positionen; woher der Preis kommt, steht bei '+v.mitHerkunft+'.'):null;
    if(a==='preise')return v.netto?B(v.ohnePreis===0,'Das LV ist bepreist: '+euro(v.netto)+' netto'+(v.ohnePreis?'; ohne Preis '+wahr(v.ohnePreis,'Position','Positionen'):'')+'.'):null;
    if(a==='kontrolle')return v.kontrolle?.vorgabe?B(v.kontrolle.ohneVorgabe===0,'LV '+euro(v.kontrolle.lv)+' gegen '+euro(v.kontrolle.vorgabe)+' in der Kostenberechnung'+(v.kontrolle.ueber?'; darüber liegt '+auf(v.kontrolle.ueber.map(x=>'KG '+x),4):'; keine Kostengruppe liegt darüber')+'.'):null;
    return null;
  },
  /* Der Auftrag einer Vergabe in der Kostenverfolgung: Von dort zählt er im Kostenstand, auf die Kostengruppen verteilt. */
  auftrag(d,k){const a=auftragZu(k,d);return a?B(true,'In der Kostenverfolgung steht der Auftrag'+(a.am?' vom '+tag(a.am):'')+' mit '+euro(a.netto)+' netto, auf die Kostengruppen verteilt.'):null},
  pages(d){const p=d.pages;return p?B(false,'In Pages'+(p.plaene?' sind '+wahr(p.plaene,'Plan','Pläne')+' zu sehen'+(p.am?', zuletzt vom '+tag(p.am):''):' gibt es eine Seite zum Projekt')+'.'):null}
};
/* Was das Office an einem Prüfpunkt sieht. karte: Zeile aus isabella_tasks; → {voll,text}|null. Ein Fehler in den Daten einer Liste nimmt nur
   diesen einen Beleg weg, nie die Karte. */
function beleg(id,karteZeile,d){const p=punkt(id);if(!p||!p.regel||!d)return null;const x={...lageDer(s(id).replace(/-\d{2}$/,''),d),id:s(id)};try{const b=REGELN[p.regel]?.(d,karteZeile,p.angabe,x);return b&&b.text?{voll:b.voll===true&&!p.teil,text:b.text.slice(0,400)}:null}catch{return null}}
// Alle Belege einer Karte: {id: {voll,text}}
function belege(karteZeile,d){const aus={};for(const c of liste(karteZeile?.checklist)){const b=beleg(c.id,karteZeile,d);if(b)aus[c.id]=b}return aus}

// ---------- Leistungen: je Grundleistung, was getan ist, was fehlt und wer dran ist ----------
/* bib: die Bibliothek der Phase; tasks: Karten des Projekts. → {titel,gruppen:[{buchstabe,kurz,text,karten:[{code,titel,task,punkte,erledigt,grad:{o,v,s}}],zahlen}],zahlen,fehlen}
   Eine Karte, die zwei Leistungen dient, steht unter beiden und zählt im Ganzen einmal. In der Vergabe steht jede Karte der Bibliothek je Vergabeeinheit da,
   mit den Prüfpunkten, die zu ihr gehören; angetippt öffnet sich die Karte des Schritts. */
function leistungen(bib,tasks=[]){
  const L=LEISTUNGEN[s(bib?.phase)];if(!L)return null;
  const je=new Map(tasks.filter(t=>codeVon(t)).map(t=>[codeVon(t),t])),ves=[...new Set([...je.keys()].map(c=>VE.exec(c)?.[1]).filter(Boolean))].sort(),mitVe=s(bib.phase)==='LPH6'&&ves.length>0;
  const zeile=(t,b,task,teil=false,o={})=>{
    const alle=task?liste(task.checklist):[],c=teil?alle.filter(x=>s(x.id).startsWith(t.id+'-')):alle,grad={o:0,v:0,s:0};for(const id of liste(t.checkCodes)){const p=punkt(id);if(p)grad[p.grad]++}
    return {code:t.id,titel:t.title,abgabe:b.id,abgabeName:s(b.title),hoai:liste(t.hoai),rolle:s(t.owner),task,punkte:c.length||liste(t.checks).length,getan:c.filter(x=>x.done).length,erledigt:!!task?.completed_at||teil&&c.length>0&&c.every(x=>x.done),grad,...o};
  };
  const karten=!mitVe?liste(bib.buckets).flatMap(b=>liste(b.tasks).map(t=>zeile(t,b,je.get(t.id)||null))):ves.flatMap(v=>liste(bib.buckets).filter(b=>(b.id==='S1')===(v==='00')).flatMap(b=>liste(b.tasks).map((t,i)=>{
    const task=je.get(v==='00'?'VE00.S'+(i+1):'VE'+v+'.'+b.id);return task&&liste(task.checklist).some(x=>s(x.id).startsWith(t.id+'-'))?zeile(t,b,task,true,{ve:v,abgabe:v==='00'?'Grundlagen':'VE '+v,abgabeName:v==='00'?'':s(task.title).split(' · ').slice(1).join(' · ')}):null}).filter(Boolean)));
  const zahlen=l=>{const da=l.filter(k=>k.task);return {karten:l.length,da:da.length,erledigt:da.filter(k=>k.erledigt).length,punkte:da.reduce((n,k)=>n+k.punkte,0),getan:da.reduce((n,k)=>n+(k.erledigt?k.punkte:k.getan),0),grad:l.reduce((g,k)=>({o:g.o+k.grad.o,v:g.v+k.grad.v,s:g.s+k.grad.s}),{o:0,v:0,s:0})}};
  return {titel:L.titel,gruppen:L.liste.map(([buchstabe,name,text])=>{const l=karten.filter(k=>buchstabe?k.hoai.includes(buchstabe):!k.hoai.length);return {buchstabe,kurz:name,text,karten:l,zahlen:zahlen(l)}}).filter(g=>g.karten.length),zahlen:zahlen(karten),fehlen:karten.filter(k=>!k.task).length};
}

return Object.freeze({WERKZEUGE,KARTEN,VERGABE,LEISTUNGEN,GRAD,REGELN:Object.freeze(Object.keys(REGELN)),karte,teileVon,vorschriften,phaseVon,beginn,punkt,zerlege,codeVon,aufgabenVon,werkzeugDerListe,braucht,stand,beleg,belege,leistungen,gespraecheZu,ausgabenZu,mappenZu,vergabeZu,tag,auf,wahr});
});
