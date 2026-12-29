/* TBA Office · Kostenverfolgung (29.12.2026, Claude, Auftrag Gari): was das Haus am Ende kostet, und warum es mehr oder weniger ist als das Budget.
   Das Budget ist ein abgegebener Stand der Kostenberechnung. Für jede Vergabeeinheit gilt die jüngste Auskunft: die Kostenberechnung, wie sie heute steht, das bepreiste
   LV, das beste Angebot, der Vergabevorschlag, der Auftrag mit seinen Nachträgen, zuletzt die geprüfte Schlussrechnung.
     ausVergabe, ausKostenvergleich   was eine Vergabe und ein Kostenvergleich dazu sagen (ohne die Namen der Bieter)
     bilde                            alles zusammen → {einheiten, summe, ursachen, gruppen, zuTun, hinweise}
     reihe                            die Rechnungen einer Einheit nacheinander: jede nennt die Leistung bis heute, bezahlt wird nur, was dazukam
     zahlung                          was von einer Rechnung zu zahlen ist: Umsatzsteuer, Sicherheitseinbehalt, Skonto
     fristen                          bis wann: mit Skonto, fällig, in Verzug
   Zwei Sichten, eine Summe: Jede Position der Kostenberechnung gehört zu genau einer Einheit, und jeder Cent des Unterschieds steht unter genau einer Ursache.
   Rein, ohne DOM und Netz (Browser: window.TBA_KOSTENVERFOLGUNG, Node: module.exports). Beträge netto in Cent (BigInt). Dieselbe Datei liegt in _office/. */
(function(root,factory){
  const node=typeof module==='object'&&module.exports,api=factory(node?require('./gewerke.js'):root.TBA_GEWERKE);if(node)module.exports=api;else root.TBA_KOSTENVERFOLGUNG=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim(),schlicht=t=>s(t).toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu,''),ISO=/^\d{4}-\d\d-\d\d$/,KG=/^[1-8]\d\d$/;
const cent=v=>{if(typeof v==='bigint')return v;if(v===null||v===undefined||v==='')return null;const n=Number(v);return Number.isFinite(n)?BigInt(Math.round(n)):null};
const abs=c=>c<0n?-c:c,max=(a,b)=>a>b?a:b,min=(a,b)=>a<b?a:b,summe=l=>l.reduce((a,b)=>a+b,0n);
// a/b, kaufmännisch gerundet
const teile=(a,b)=>{const neg=(a<0n)!==(b<0n),x=abs(a),y=abs(b),q=(x*2n+y)/(2n*y);return neg?-q:q};
// Prozent mit höchstens drei Nachkommastellen: «5», 2.5, '3,00' → Tausendstel
const tausendstel=p=>{const n=Number(s(p).replace(',','.'));return Number.isFinite(n)&&n>0?BigInt(Math.round(n*1000)):0n};
const prozentVon=(c,p)=>teile(c*tausendstel(p),100000n);
const inProzent=(teil,ganz)=>ganz?Number(teile(teil*1000n,ganz))/10:null;
/* Einen Betrag nach Gewichten verteilen, sodass die Teile auf den Cent das Ganze ergeben. gewichte: Map(Schlüssel → Cent) */
function verteile(betrag,gewichte){
  const l=[...gewichte].filter(([,g])=>g>0n),ganz=summe(l.map(x=>x[1])),out=new Map();if(!l.length)return out;
  const b=abs(betrag),teil=l.map(([k,g])=>({k,c:b*g/ganz,rest:b*g%ganz}));let fehlt=b-summe(teil.map(t=>t.c));
  for(const t of [...teil].sort((x,y)=>x.rest===y.rest?0:x.rest>y.rest?-1:1)){if(!fehlt)break;t.c++;fehlt--}
  for(const t of teil)out.set(t.k,betrag<0n?-t.c:t.c);return out;
}
// Ganze Euro, die zusammen die gerundete Summe ergeben (oder ziel): In einer Aufstellung soll niemand nachrechnen und einen Euro suchen.
function ganzeEuro(liste,ziel=teile(summe(liste),100n)){
  const l=liste.map((c,i)=>{const e=c>=0n?c/100n:-((-c+99n)/100n);return {i,e,rest:c-e*100n}});let fehlt=ziel-summe(l.map(x=>x.e));
  for(const x of [...l].sort((a,b)=>a.rest===b.rest?a.i-b.i:a.rest>b.rest?-1:1)){if(fehlt<=0n)break;x.e++;fehlt--}
  return l.map(x=>x.e);
}
const tage=(iso,n)=>ISO.test(s(iso))?new Date(Date.parse(iso+'T00:00:00Z')+n*864e5).toISOString().slice(0,10):'';
// Liegt eine Kostengruppe unter einer anderen: 334 unter 330 und 300, nicht umgekehrt
const unter=(kg,g)=>kg===g||(g.endsWith('00')?kg[0]===g[0]:g.endsWith('0')&&kg.slice(0,2)===g.slice(0,2));

/* ---------- Was die Vergaben sagen ---------- */
/* zeile: aus office_vergaben {id, titel, ve, state}. L: lv-kern.js, P: preisspiegel-kern.js, D: vergabe-dokumente.js.
   → {id, nr, titel, gewerke, kgs, lv: {cent, je} | null, ohnePreis, angebote, angebot, vorschlag: {cent, je, firma}, auftragAm, vergleichId} */
function ausVergabe(zeile,{L,P,D}){
  const st=zeile?.state||{},lv=st.lv||{},v=st.vergabe||{},r=L.rechne(lv),angebote=Array.isArray(st.angebote)?st.angebote:[],kgs=new Set(Object.keys(lv.kostenvorgaben||{}).filter(k=>KG.test(k)));let zahl=0,frei=0;
  for(const {position:p} of L.allePositionen(lv)){const x=r.positionen.get(p.id);if(KG.test(s(p.kg)))kgs.add(s(p.kg));if(x?.inSumme){zahl++;if(x.gpCent===null)frei++}}
  const out={id:s(zeile.id),nr:s(zeile.ve||lv.ve),titel:s(zeile.titel)||s(lv.titel)||'Vergabe',gewerke:(Array.isArray(lv.gewerke)?lv.gewerke:[]).map(s).filter(Boolean),kgs:[...kgs],lv:null,ohnePreis:frei,angebote:angebote.length,angebot:null,vorschlag:null,
    auftragAm:ISO.test(s(v.termine?.auftrag))?v.termine.auftrag:'',stand:ISO.test(s(lv.stand))?lv.stand:'',vergleichId:s(v.kostenvergleich)};
  const je=q=>{const m=new Map();for(const [kg,c] of q)if(c)m.set(kg,(m.get(kg)||0n)+c);return m};
  // Ein LV, in dem noch Preise fehlen, sagt nichts über die Kosten.
  if(zahl&&!frei&&r.nettoCent>0n)out.lv={cent:r.nettoCent,je:je(L.kostenkontrolle(lv).map(k=>[k.kg,k.lvCent]))};
  if(angebote.length){
    let ps=null;try{ps=P.preisspiegel(lv,angebote.map(a=>a.gaeb))}catch{/* noch ohne Positionen */}
    if(ps){
      const w=P.wertung(ps),nimm=j=>{const x=D.auftragssumme(ps,j),k=D.kostenstand(lv,ps,j);return {cent:x.nettoCent,je:je((k?.zeilen||[]).map(z=>[z.kg,z.auftragCent??0n])),datei:s(angebote[j]?.datei)}};
      const erster=[...w.rang].find(([,x])=>x===1);if(erster)out.angebot=nimm(erster[0]);
      const j=angebote.findIndex(a=>s(a.datei)&&s(a.datei)===s(v.vorschlagDatei));if(j>=0&&ps.bieter[j]?.vollstaendig)out.vorschlag={...nimm(j),firma:s(ps.bieter[j].name)};
    }
  }
  return out;
}
/* zeile: aus office_kostenvergleiche {id, titel, state}. K: kostenvergleich-kern.js, R: kosten-rechnen.js, kobe: Stand der Kostenberechnung. */
function ausKostenvergleich(zeile,{K,R,kobe=null}){
  const st=K.normalisiere(zeile?.state||{}),r=K.rechne(st,{R,kobe}),mit=st.zeilen.filter(z=>z.gruppe==='vergleichbar'),out={id:s(zeile.id),nr:'',titel:s(zeile.titel)||s(st.titel)||'Kostenvergleich',gewerke:[],
    positionen:[...new Set(mit.flatMap(z=>[...z.kobe.positionen.flatMap(id=>kobe?K.gemeint(kobe,z.kobe,id,R):[id]),z.uebernommen?.position]).filter(Boolean))],kgs:[...new Set(mit.flatMap(z=>z.kobe.kgs))],ohneKobe:[],stand:[st.stand,...st.bieter.map(b=>b.angebot)].map(s).filter(t=>ISO.test(t)).sort().at(-1)||'',angebote:st.bieter.length,angebot:null,vorschlag:null};
  const erster=st.bieter.find(b=>r.rang[b.id]?.netto===1),nimm=b=>({cent:r.bieter[b.id].wertung.netto,je:new Map()});if(erster)out.angebot=nimm(erster);
  const b=st.bieter.find(x=>x.id===st.vergabe.bieter);if(b&&r.bieter[b.id].wertung.netto>0n)out.vorschlag={...nimm(b),firma:s(b.name),vollstaendig:r.bieter[b.id].vollstaendig};
  // Was angeboten ist und wozu in der Kostenberechnung nichts steht: Steht es dort an anderer Stelle, zählte es doppelt.
  const wer=out.vorschlag?b:erster;if(kobe&&wer)out.ohneKobe=r.zeilen.filter(z=>z.gruppe==='vergleichbar'&&z.werte[wer.id]?.nutzbar&&(z.kobe.quelle!=='verknuepft'||!z.kobe.wert)).map(z=>{const c=z.werte[wer.id].wert.netto;return {titel:s(mit.find(q=>q.id===z.id)?.titel)||'ohne Titel',cent:c-prozentVon(c,wer.nachlass)}});
  return out;
}

/* ---------- Rechnungen ---------- */
const ZAEHLT=new Set(['offen','geprueft','bezahlt']),STAND_RECHNUNG=Object.freeze({offen:'zu prüfen',geprueft:'geprüft',bezahlt:'bezahlt',zurueck:'zurückgegeben'});
/* Jede Rechnung am Bau nennt die Leistung bis heute. Was diese Rechnung bringt, ist der Unterschied zur letzten, die zählt; eine zurückgegebene zählt nicht.
   → {zeilen: [{r, leistung, vor, diese, geprueft}], abgerechnet, schluss: Rechnung | null, bezahlt} */
function reihe(rechnungen){
  const l=[...(rechnungen||[])].sort((a,b)=>Number(a.art==='schluss')-Number(b.art==='schluss')||(Number(a.nr)||0)-(Number(b.nr)||0)||s(a.eingegangen_am).localeCompare(s(b.eingegangen_am))),zeilen=[];let vor=0n,letzte=null,bezahlt=0n;
  for(const r of l){
    const da=ZAEHLT.has(r.stand),leistung=cent(r.geprueft_cent)??cent(r.gefordert_cent)??0n;zeilen.push({r,leistung,vor,diese:leistung-vor,geprueft:cent(r.geprueft_cent)!==null,zaehlt:da});
    if(da){vor=leistung;letzte=r}bezahlt+=cent(r.bezahlt_cent)??0n;
  }
  return {zeilen,abgerechnet:vor,schluss:letzte?.art==='schluss'?letzte:null,bezahlt};
}
// VOB/B § 16: Abschläge 21 Tage nach Zugang (Abs. 1 Nr. 3), die Schlusszahlung spätestens nach 30 (Abs. 3 Nr. 1), Verzug spätestens nach 30 Tagen (Abs. 5 Nr. 3).
const FRIST=Object.freeze({abschlag:21,schluss:30,verzug:30});
/* bedingungen, wie sie im Vertrag stehen: {einbehalt %, einbehalt_bis % der Auftragssumme, einbehalt_schluss %, skonto %, skonto_tage, ust %, frist_abschlag, frist_schluss} */
function bedingungen(b){
  const z=(k,vorgabe,h)=>{const n=Number(b?.[k]);return b?.[k]===null||b?.[k]===undefined||b?.[k]===''||!Number.isFinite(n)?vorgabe:Math.min(h,Math.max(0,n))};
  return {einbehalt:z('einbehalt',0,10),einbehalt_bis:z('einbehalt_bis',0,100),einbehalt_schluss:z('einbehalt_schluss',0,10),skonto:z('skonto',0,10),skonto_tage:Math.round(z('skonto_tage',0,90)),ust:z('ust',19,25),
    frist_abschlag:Math.round(z('frist_abschlag',FRIST.abschlag,90)),frist_schluss:Math.round(z('frist_schluss',FRIST.schluss,90))};
}
function fristen(r,b){
  const x=bedingungen(b),ein=s(r?.eingegangen_am),frist=r?.art==='schluss'?x.frist_schluss:x.frist_abschlag;
  return {skonto:x.skonto&&x.skonto_tage?tage(ein,x.skonto_tage):'',faellig:tage(ein,frist),verzug:tage(ein,Math.max(frist,FRIST.verzug))};
}
/* Was zu zahlen ist. leistung, vor: geprüfte Leistung bis heute und bis zur letzten Rechnung, netto; auftrag: Auftragssumme mit beauftragten Nachträgen, netto;
   einbehalten: was bisher als Sicherheit zurückgehalten wurde (brutto). Der Einbehalt kürzt die Zahlung samt Umsatzsteuer (VOB/B § 17 Abs. 6 Nr. 1), höchstens um zehn
   Prozent und nur, bis die vereinbarte Summe erreicht ist. Mit der Schlussrechnung wird er frei, soweit nicht einer für Mängelansprüche vereinbart ist.
   fest: {einbehalt, skonto} in Cent, wenn jemand sie von Hand setzt. → {netto, ust, brutto, frei, einbehalt, zwischen, skonto, zahlen, sicherheit} */
function zahlung({leistung,vor=0n,art='abschlag',bedingungen:b={},auftrag=null,einbehalten=0n,fest={}}){
  const x=bedingungen(b),netto=leistung-vor,ust=prozentVon(netto,x.ust),brutto=netto+ust,ganz=leistung+prozentVon(leistung,x.ust);let einbehalt=0n,frei=0n;
  if(art==='schluss'){frei=einbehalten;einbehalt=x.einbehalt_schluss?prozentVon(ganz,x.einbehalt_schluss):0n}
  else if(x.einbehalt&&brutto>0n){
    einbehalt=prozentVon(brutto,x.einbehalt);
    if(x.einbehalt_bis&&auftrag!==null)einbehalt=max(0n,min(einbehalt,prozentVon(auftrag+prozentVon(auftrag,x.ust),x.einbehalt_bis)-einbehalten));
  }
  if(cent(fest?.einbehalt)!==null)einbehalt=cent(fest.einbehalt);
  const zwischen=brutto+frei-einbehalt,skonto=cent(fest?.skonto)??(x.skonto&&x.skonto_tage&&zwischen>0n?prozentVon(zwischen,x.skonto):0n);
  return {netto,ust,brutto,frei,einbehalt,zwischen,skonto,zahlen:zwischen-skonto,sicherheit:(art==='schluss'?0n:einbehalten)+einbehalt};
}

/* ---------- Budget und Einheiten ---------- */
// Vergaben und Kostenvergleiche, die gelten: alle, die nicht abgelegt sind, und die, auf denen ein Auftrag beruht. feld: vergabe_id oder kostenvergleich_id
const geltende=(zeilen,auftraege,feld)=>(zeilen||[]).filter(z=>!z.is_archived||(auftraege||[]).some(a=>!a.is_archived&&a[feld]&&a[feld]===z.id));
/* Welche Kostenberechnung zählt, die erste zuerst: die gewählte, sonst eine mit Positionen, die der spätesten Phase, die zuletzt geänderte. kosten: Zeilen aus
   office_kosten_instances mit state; wahl: die Angabe «kostenverfolgung» des Projekts {kosten, stand} */
function welcheKosten(kosten,wahl={}){
  const n=k=>Array.isArray(k.state?.positionen)&&k.state.positionen.length?1:0,phase=k=>Number(/^LPH(\d)$/.exec(s(k.phase))?.[1]||0),l=[...(kosten||[])].sort((a,b)=>n(b)-n(a)||phase(b)-phase(a)||s(b.updated_at).localeCompare(s(a.updated_at))),g=l.find(k=>k.id===wahl?.kosten);
  return g?[g,...l.filter(k=>k!==g)]:l;
}
/* Welcher Stand das Budget ist: der gewählte, sonst die zuletzt abgegebene Kostenberechnung, sonst der letzte abgegebene Stand. null: Es gilt die Kostenberechnung von heute.
   staende: Zeilen aus office_kosten_versions {id, abgegeben_am, stufe}. */
function welchesBudget(staende,wahl={}){
  if(wahl?.stand==='heute')return null;const ab=(staende||[]).filter(v=>v.abgegeben_am).sort((a,b)=>s(b.abgegeben_am).localeCompare(s(a.abgegeben_am)));
  return (staende||[]).find(v=>v.id===wahl?.stand)||ab.find(v=>!v.stufe||v.stufe==='berechnung')||ab[0]||null;
}
const GRUND=Object.freeze({bauherrschaft:'Bauherrschaft',planung:'Planung',baugrund:'Baugrund',menge:'Mengen',behoerde:'Behörde',firma:'Firma',sonstiges:'Sonstiges'}),STAND_NACHTRAG=Object.freeze({erwartet:'erwartet',offen:'zu entscheiden',beauftragt:'beauftragt',abgelehnt:'abgelehnt'});
const URSACHEN=Object.freeze([['entscheidung','Entscheidungen der Bauherrschaft'],['nachtrag','Nachträge'],['luecke','Im Budget nicht vorgesehen'],['preis','Preise der Firmen'],['planung','Änderungen der Planung'],['abrechnung','Mengen und Abrechnung']]);
// Die Positionen eines Standes mit dem, was sie zählen
function positionen(state,R){
  const out=new Map();if(!state)return out;const e=R.berechne(state),p=new Map((state.positionen||[]).map(x=>[x.id,x])),el=new Map((state.elemente||[]).map(x=>[x?.id,s(x?.titel)]));
  for(const r of e.positionen){if(!KG.test(r.kg))continue;const weg=r.ausgeschlossen||r.status==='entfaellt',q=p.get(r.id);out.set(r.id,{id:r.id,kg:r.kg,cent:weg?0n:r.betragCent??0n,ohne:!weg&&r.betragCent===null,weg,p:q,element:el.get(q?.element)||''})}
  return out;
}
const AUS_LISTE=/^Entscheidungsliste (E-\d+)[^:]*:\s*([^·]+)/,fund=x=>s(x?.p?.kennwert?.fundstelle),name=x=>s(x?.p?.titel)||s(x?.p?.bauteiltyp)||(x?'KG '+x.kg:'');
/* Warum eine Position heute etwas anderes kostet: weil die Bauherrschaft es so entschieden hat, weil ein Angebot sie ersetzt, oder weil sich die Planung geändert hat */
function anlass(b,c,entschieden){
  if(c&&entschieden.has(c.id)||AUS_LISTE.test(fund(c))&&fund(c)!==fund(b))return 'entscheidung';
  if(c?.p?.kennwert?.art==='angebot'&&(b?.p?.kennwert?.art!=='angebot'||fund(c)!==fund(b))||c?.weg&&/^Ersetzt durch (?:Richtpreisangebot|Angebot)\b/.test(s(c.p?.notiz)))return 'preis';
  return 'planung';
}
/* daten: {budget: Stand der Kostenberechnung | null, heute: Stand | null, auftraege, nachtraege, rechnungen: Zeilen der Tabellen, vergaben: aus ausVergabe, vergleiche: aus
   ausKostenvergleich, entscheidungen: aus kosten-entscheidungen.js faelle, katalog: gewerke.js index, tag: heute} */
function bilde({budget=null,heute=null,auftraege=[],nachtraege=[],rechnungen=[],vergaben=[],vergleiche=[],entscheidungen=[],katalog=G.index(null),tag='',R}){
  const B=positionen(budget||heute,R),C=positionen(heute||budget,R),alle=new Map(),hinweise=[];
  const code=x=>{const w=G.wirksam(x.p||{},{element:x.element,katalog});return katalog.eintrag(w.code)?.basis||w.code};
  for(const id of new Set([...B.keys(),...C.keys()])){const b=B.get(id)||null,c=C.get(id)||null,x=c||b;alle.set(id,{id,b,c,kg:x.kg,code:code(x),von:b?.cent??0n,nach:c?.cent??0n})}

  // Welche Einheiten es gibt
  const einheiten=[],vn=new Map(vergaben.map(v=>[v.id,v])),kn=new Map(vergleiche.map(v=>[v.id,v])),hatPreis=e=>cent(e.auftrag?.auftrag_cent)!==null||!!(e.vergabe&&(e.vergabe.lv||e.vergabe.angebot||e.vergabe.vorschlag));
  const neu=(id,x)=>{const e={id,auftrag:null,vergabe:null,vergleich:null,positionen:[],...x},q=e.auftrag,v=e.vergabe||e.vergleich;e.nr=s(q?.nr)||s(v?.nr);e.titel=s(q?.titel)||s(v?.titel);
    const c=(q?.gewerke?.length?q.gewerke:v?.gewerke?.length?v.gewerke:[G.ausTitel(e.titel)]).map(k=>katalog.aufloesen(k)).filter(Boolean);e.codes=new Set(c.map(k=>katalog.eintrag(k)?.basis||k));e.kgs=q?.gewerke?.length?[]:e.vergabe?.kgs||[];e.ohne=new Set((q?.positionen_weg||[]).map(s));einheiten.push(e);return e};
  const passt=(e,x,streng)=>e.codes.has(x.code)&&!e.ohne.has(x.id)&&(!e.kgs.length||e.kgs.some(g=>unter(x.kg,g)||!streng&&unter(g,x.kg)));
  // Was ein Kostenvergleich ersetzt: die verknüpften Positionen und Kostengruppen, gleich zu welchem Gewerk sie gehören
  const sinn=new Map(vergleiche.map(k=>[k,[...alle.values()].filter(x=>k.positionen.includes(x.id)||k.kgs.some(g=>unter(x.kg,g)))])),wert=l=>summe(l.map(x=>max(0n,max(x.von,x.nach)))),deckt=(l,m)=>wert(l.filter(x=>m.includes(x)));
  for(const a of auftraege)if(!a.is_archived)neu(s(a.id),{auftrag:a,vergabe:vn.get(s(a.vergabe_id))||null,vergleich:kn.get(s(a.kostenvergleich_id))||null});
  for(const v of vergaben)if(!einheiten.some(e=>e.vergabe===v))neu('v:'+v.id,{vergabe:v});
  // Zuerst, wer sagt, was er ersetzt; einer ohne Verknüpfung nimmt sonst, was anderen gehört.
  for(const k of [...vergleiche].sort((a,b)=>Number(!sinn.get(a).length)-Number(!sinn.get(b).length))){
    if(einheiten.some(e=>e.vergleich===k))continue;const l=sinn.get(k);
    // Ein Kostenvergleich und die Vergabe derselben Leistung sind eine Einheit: Sie heißen gleich oder meinen dasselbe. Weiß die Vergabe Jüngeres (Auftrag, Angebote, ein
    // LV, das nach ihm bepreist wurde), ist er überholt.
    const vergeben=einheiten.filter(e=>(e.vergabe||e.auftrag)&&!e.vergleich),heisst=e=>schlicht(e.titel)===schlicht(k.titel),weiter=e=>cent(e.auftrag?.auftrag_cent)!==null||!!(e.vergabe?.angebot||e.vergabe?.vorschlag)||!!e.vergabe?.lv&&!(k.stand&&e.vergabe.stand&&k.stand>e.vergabe.stand);
    const folgt=e=>{const q=[...alle.values()].filter(x=>passt(e,x,true)),w=deckt(l,q);return w>0n&&w*2n>=wert(l)&&w*10n>=wert(q)*9n};
    const zu=einheiten.find(e=>e.vergabe&&e.vergabe.vergleichId===k.id&&!e.vergleich)||vergeben.find(e=>!weiter(e)&&(heisst(e)||folgt(e)));if(zu){zu.vergleich=k;continue}if(vergeben.some(heisst))continue;
    // Derselbe Kostenvergleich noch einmal, oder einer zu einer Vergabe, die es schon gibt: Er sagt etwas zu ihr, ist aber keine zweite Leistung.
    const c=katalog.aufloesen(G.ausTitel(k.titel)),da=einheiten.find(e=>e.codes.has(c));if(da&&!l.length){da.vergleich??=k;continue}neu('k:'+k.id,{vergleich:k});
  }
  // Jede Position gehört zu genau einer Einheit: wie es jemand gesagt hat, sonst über die Verknüpfung des Kostenvergleichs, sonst über Gewerk und Kostengruppe.
  const frei=new Set(alle.keys()),nimm=(e,id)=>{if(frei.delete(id))e.positionen.push(alle.get(id))},rang=[...einheiten].sort((a,b)=>Number(!!b.auftrag)-Number(!!a.auftrag)||a.nr.localeCompare(b.nr,'de',{numeric:true}));
  // genau: Der Kostenvergleich nennt die Stellen, die er ersetzt. Dann gehören nur sie dazu, nicht das ganze Gewerk.
  for(const e of einheiten){e.meint=e.vergleich&&!e.auftrag?.gewerke?.length?sinn.get(e.vergleich)||[]:[];e.genau=e.meint.length>0&&!e.vergabe?.kgs.length;e.statt=null}
  const regel=(l,streng)=>{for(const x of alle.values())if(frei.has(x.id)){const e=l.find(e=>passt(e,x,streng));if(e)nimm(e,x.id)}};
  for(const e of rang)for(const id of e.auftrag?.positionen_dazu||[])if(alle.has(s(id)))nimm(e,s(id));
  regel(rang.filter(e=>!e.genau&&hatPreis(e)),true);
  // Ist beauftragt oder ausgeschrieben, was ein früherer Kostenvergleich meint, gilt die Vergabe; meinen zwei dasselbe, gilt der jüngere.
  rang.forEach((e,i)=>{
    if(!e.meint.length||e.vergabe||e.auftrag)return;const w=wert(e.meint);if(w>0n&&wert(e.meint.filter(x=>!frei.has(x.id)))*2n>=w){e.statt=true;return}
    const f=rang.slice(0,i).find(f=>{if(!f.meint.length||f.statt)return false;const b=deckt(e.meint,f.meint);return b>0n&&b*2n>=w&&b*2n>=wert(f.meint)});if(f)e.statt=f.auftrag||f.vergabe?true:f;
  });
  // Nennen zwei verschiedene dieselbe Stelle, gehört sie der, die weniger nennt: der Kamin zum Kamin, nicht zum Holzbau.
  const eng=rang.filter(e=>e.meint.length&&!e.statt).sort((a,b)=>a.meint.length-b.meint.length);
  for(const e of eng)for(const x of e.meint)if(!e.ohne.has(x.id))nimm(e,x.id);
  const offen=rang.filter(e=>!e.genau&&!e.statt);regel(offen,true);regel(offen,false);
  // Was übrig bleibt, steht je Gewerk als noch offen da; ohne Gewerk (Baunebenkosten, Grundstück) je Kostengruppe.
  const rest=new Map();for(const id of frei){const x=alle.get(id),k=x.code?'g:'+x.code:'kg:'+x.kg[0]+'00';if(!rest.has(k))rest.set(k,{id:k,rest:true,auftrag:null,vergabe:null,vergleich:null,nr:'',code:x.code,kg:x.code?'':x.kg[0]+'00',titel:x.code?katalog.name(x.code)||x.code:'',positionen:[],codes:new Set(x.code?[x.code]:[]),kgs:[]});rest.get(k).positionen.push(x)}
  for(const e of rest.values())if(e.positionen.some(x=>x.von||x.nach||x.c?.ohne)){e.uebrig=einheiten.some(u=>u.codes.has(e.code));einheiten.push(e)}

  // Was entschieden ist, trägt seinen Namen.
  const entschieden=new Set(entscheidungen.filter(x=>x.wie==='uebernommen'&&x.position).map(x=>s(x.position))),namen=new Map(entscheidungen.filter(x=>x.position).map(x=>[s(x.position),s(x.thema)||s(x.text)]));
  const jeAuftrag=(l,a)=>a?l.filter(x=>s(x.auftrag_id)===s(a.id)):[];
  for(const e of einheiten){
    e.budget=summe(e.positionen.map(x=>x.von));e.heute=summe(e.positionen.map(x=>x.nach));e.aenderung={entscheidung:0n,preis:0n,planung:0n};e.entschieden=[];e.ohneBetrag=e.positionen.filter(x=>x.c?.ohne).length;
    const grund=new Map(e.positionen.filter(x=>x.nach!==x.von).map(x=>[x,anlass(x.b,x.c,entschieden)]));
    // Kommt durch eine Entscheidung eine Position dazu und fällt in derselben Kostengruppe eine weg, gehört beides zusammen.
    for(const [x,g] of grund)if(g==='entscheidung'&&!x.von)for(const [y,h] of grund)if(h==='planung'&&!y.nach&&y.kg===x.kg)grund.set(y,'entscheidung');
    for(const [x,g] of grund){e.aenderung[g]+=x.nach-x.von;if(g==='entscheidung'&&x.nach){const t=namen.get(x.id)||s(AUS_LISTE.exec(fund(x.c))?.[2])||name(x.c);if(t&&!e.entschieden.includes(t))e.entschieden.push(t)}}
    const a=e.auftrag,v=e.vergabe,k=e.vergleich,au=cent(a?.auftrag_cent),satz=(art,q,n=0)=>({art,cent:q.cent,je:q.je||new Map(),n});
    e.basis=au!==null?{art:'auftrag',cent:au,je:v?.vorschlag?.je||v?.angebot?.je||new Map(),n:0}:v?.vorschlag?satz('vorschlag',v.vorschlag,v.angebote):k?.vorschlag?satz('vorschlag',k.vorschlag,k.angebote):v?.angebot?satz('angebot',v.angebot,v.angebote):k?.angebot?satz('angebot',k.angebot,k.angebote):v?.lv?satz('lv',v.lv):{art:'kosten',cent:e.heute,je:new Map(),n:0};
    e.lv=v?.lv?.cent??null;
    e.nachtraege=jeAuftrag(nachtraege,a).map(n=>{const c=cent(n.cent)??cent(n.angebot_cent);return {n,cent:c??0n,ohneBetrag:c===null,zaehlt:n.stand!=='abgelehnt'}}).sort((x,y)=>(Number(x.n.nr)||0)-(Number(y.n.nr)||0));
    const nt=f=>summe(e.nachtraege.filter(x=>x.zaehlt&&f(x.n)).map(x=>x.cent));e.beauftragt=nt(n=>n.stand==='beauftragt');e.offen=nt(n=>n.stand!=='beauftragt');e.nachtrag=e.beauftragt+e.offen;
    Object.assign(e,{rechnungen:reihe(jeAuftrag(rechnungen,a))});e.abgerechnet=e.rechnungen.abgerechnet;
    const fertig=e.rechnungen.schluss&&e.rechnungen.schluss.stand!=='offen';e.fertig=!!fertig;
    // Abschläge ändern nichts, solange sie unter dem Auftrag bleiben; die geprüfte Schlussrechnung ersetzt ihn.
    e.prognose=fertig?e.abgerechnet:max(e.basis.cent+e.nachtrag,e.abgerechnet);e.delta=e.prognose-e.budget;
    // Mehr oder weniger, als nach den Nachträgen und Entscheidungen zu erwarten war
    const bauherr=nt(n=>n.grund==='bauherrschaft'),markt=e.basis.art!=='kosten';
    // Angeboten oder beauftragt, aber im Budget steht dazu nichts: teurer nicht wegen der Preise, sondern weil es fehlt. Es sei denn, es steht dort an anderer Stelle.
    e.luecke=markt&&e.genau&&!a?.positionen_dazu?.length?k.ohneKobe||[]:[];const fehlt=markt&&!e.positionen.length?e.basis.cent:summe(e.luecke.map(l=>l.cent));
    e.ursachen={entscheidung:e.aenderung.entscheidung+bauherr,nachtrag:e.nachtrag-bauherr,luecke:fehlt,preis:markt?e.basis.cent-e.budget-e.aenderung.entscheidung-e.aenderung.planung-fehlt:e.aenderung.preis,planung:e.aenderung.planung,abrechnung:e.prognose-e.basis.cent-e.nachtrag};
    e.stufe=fertig?'fertig':e.basis.art;e.auftragNetto=au===null?null:au+e.beauftragt;
  }
  // Ein LV oder Angebot, zu dem im Budget nichts steht, zählt erst, wenn jemand sagt, was es ersetzt; ein Auftrag zählt immer.
  const zaehlen=einheiten.filter(e=>e.auftrag&&(cent(e.auftrag.auftrag_cent)!==null||e.abgerechnet||e.nachtrag)||e.positionen.length),neben=einheiten.filter(e=>!zaehlen.includes(e));
  const ordnung=e=>e.rest?1:0,block=e=>{const i=katalog.liste().findIndex(x=>e.codes.has(x.code));return i<0?999:i};
  zaehlen.sort((a,b)=>ordnung(a)-ordnung(b)||(a.nr&&b.nr?a.nr.localeCompare(b.nr,'de',{numeric:true}):Number(!a.nr)-Number(!b.nr))||block(a)-block(b)||a.titel.localeCompare(b.titel,'de'));
  const von=f=>summe(zaehlen.map(f)),su={budget:von(e=>e.budget),prognose:von(e=>e.prognose),abgerechnet:von(e=>e.abgerechnet),beauftragt:von(e=>e.auftragNetto===null||e.fertig?0n:max(0n,e.auftragNetto-e.abgerechnet)),bezahlt:von(e=>e.rechnungen.bezahlt)};
  su.delta=su.prognose-su.budget;su.offen=su.prognose-su.abgerechnet-su.beauftragt;
  const wort=(n,ein,mehr)=>['null','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][n]===undefined||n===0?n+' '+mehr:n===1?ein:['','','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][n]+' '+mehr;
  const kurz=(l,trenner=', ')=>l.length>3?l.slice(0,2).join(trenner)+' und '+(l.length-2)+' weitere':l.join(trenner),arten=a=>zaehlen.filter(e=>e.basis.art===a).length;
  const text={
    entscheidung:kurz([...new Set([...zaehlen.flatMap(e=>e.entschieden),...zaehlen.flatMap(e=>e.nachtraege.filter(x=>x.zaehlt&&x.cent&&x.n.grund==='bauherrschaft').map(x=>s(x.n.titel)))])]),
    luecke:kurz(zaehlen.flatMap(e=>e.ursachen.luecke?e.positionen.length?e.luecke.map(l=>l.titel):[e.titel]:[]),'; '),
    nachtrag:kurz(zaehlen.flatMap(e=>e.nachtraege.filter(x=>x.zaehlt&&x.cent&&x.n.grund!=='bauherrschaft').map(x=>s(x.n.titel)))),
    preis:[arten('auftrag')&&wort(arten('auftrag'),'ein Auftrag','Aufträge'),arten('vorschlag')&&wort(arten('vorschlag'),'ein Vergabevorschlag','Vergabevorschläge'),arten('angebot')&&wort(arten('angebot'),'ein Angebot','Angebote'),arten('lv')&&wort(arten('lv'),'ein LV','LVs')].filter(Boolean).join(', '),
    planung:'Kostenberechnung seit dem Budget fortgeschrieben',abrechnung:zaehlen.filter(e=>e.ursachen.abrechnung).map(e=>e.titel).slice(0,3).join(', ')};
  const ursachen=URSACHEN.map(([key,titel])=>({key,titel,cent:von(e=>e.ursachen[key]),text:text[key]})).filter(u=>u.cent!==0n);
  // bei: wo die Positionen stehen, die auch diese Einheit meint
  for(const e of neben){
    if(e.statt===true)continue;const l=(e.meint.length?e.meint:[...alle.values()].filter(x=>passt(e,x,false))).filter(x=>x.von||x.nach),bei=[...new Set(l.map(x=>zaehlen.find(u=>u.positionen.includes(x))).filter(u=>u&&!u.rest))];
    hinweise.push({art:'ohne_budget',einheit:e.id,titel:e.titel,cent:e.basis.cent,...(bei.length?{bei:bei.slice(0,3).map(u=>u.titel)}:{})});
  }
  for(const e of zaehlen)if(e.luecke.length)hinweise.push({art:'luecke',einheit:e.id,titel:e.titel,zeilen:e.luecke});
  const ohneBetrag=von(e=>BigInt(e.ohneBetrag));if(ohneBetrag)hinweise.push({art:'ohne_betrag',zahl:Number(ohneBetrag)});
  for(const x of entscheidungen)if(!x.wie&&x.cent!==null)hinweise.push({art:'entscheidung',nr:x.nr,titel:s(x.thema),cent:x.mehr?.cent??null});
  return {einheiten:zaehlen,neben,summe:su,ursachen,gruppen:nachKostengruppe(zaehlen),zuTun:zuTun(zaehlen,tag),hinweise};
}

/* ---------- Nach Kostengruppe ---------- */
/* Dieselben Summen, anders geordnet. Ein offener Betrag steht, wo die Kostenberechnung ihn hat; ein LV oder Auftrag verteilt sich, wie seine Positionen es sagen, sonst wie
   das Budget seiner Einheit. → Map(Kostengruppe → {budget, prognose, abgerechnet}), auch für die Ebenen darüber; '' ohne Kostengruppe */
function nachKostengruppe(einheiten){
  const je=new Map(),dazu=(kg,feld,c)=>{if(!c)return;const kette=KG.test(kg)?[...new Set([kg[0]+'00',kg.slice(0,2)+'0',kg])]:[''];for(const k of kette){if(!je.has(k))je.set(k,{kg:k,budget:0n,prognose:0n,abgerechnet:0n});je.get(k)[feld]+=c}};
  const gewicht=(l,f)=>{const m=new Map();for(const x of l)if(f(x)>0n)m.set(x.kg,(m.get(x.kg)||0n)+f(x));return m};
  for(const e of einheiten){
    for(const x of e.positionen)dazu(x.kg,'budget',x.von);
    let g=e.basis.art==='kosten'?null:new Map([...e.basis.je].filter(([k,c])=>KG.test(k)&&c>0n));if(!g?.size)g=gewicht(e.positionen,x=>x.nach);if(!g.size)g=gewicht(e.positionen,x=>x.von);
    let rest=e.prognose;if(e.basis.art==='kosten'){for(const x of e.positionen)dazu(x.kg,'prognose',x.nach);rest-=e.heute}
    // Was abgerechnet ist, weiß die geprüfte Rechnung selbst, wenn sich ihre Positionen im Auftrag wiederfinden.
    const r=Object.entries(e.rechnungen.zeilen.filter(z=>z.zaehlt).at(-1)?.r.pruefung?.kg||{}).map(([k,c])=>[k,cent(c)]).filter(([k,c])=>KG.test(k)&&c!==null&&c>0n);
    for(const [feld,c,w] of [['prognose',rest,g],['abgerechnet',e.abgerechnet,r.length?new Map(r):g]]){if(!c)continue;if(!w.size)dazu('',feld,c);else for(const [k,t] of verteile(c,w))dazu(k,feld,t)}
  }
  return new Map([...je].sort((a,b)=>a[0].localeCompare(b[0])));
}

/* ---------- Was zu tun ist ---------- */
/* Rechnungen, die jemand prüfen muss, die mit der nächsten Frist zuerst; geprüfte, die noch nicht bezahlt sind (zahlen: was die Bauherrschaft überweist, brutto); Nachträge,
   über die zu entscheiden ist */
function zuTun(einheiten,tag=''){
  const out=[];
  for(const e of einheiten){
    for(const z of e.rechnungen.zeilen){
      if(!['offen','geprueft'].includes(z.r.stand))continue;const f=fristen(z.r,e.auftrag?.bedingungen),skonto=f.skonto&&(!tag||f.skonto>=tag)?f.skonto:'';
      out.push({art:z.r.stand==='offen'?'pruefen':'zahlen',einheit:e,rechnung:z.r,cent:z.diese,zahlen:z.r.stand==='geprueft'?cent(z.r.zahlbar_cent):null,bis:skonto||f.faellig,skonto,faellig:f.faellig,spaet:!!tag&&f.faellig<tag});
    }
    for(const x of e.nachtraege)if(x.n.stand==='offen')out.push({art:'nachtrag',einheit:e,nachtrag:x.n,cent:x.cent,bis:'',spaet:false});
  }
  const rang={pruefen:0,zahlen:1,nachtrag:2};return out.sort((a,b)=>rang[a.art]-rang[b.art]||(a.bis||'9').localeCompare(b.bis||'9'));
}

/* ---------- In Worten ---------- */
const deTag=t=>ISO.test(s(t))?t.slice(8,10)+'.'+t.slice(5,7)+'.'+t.slice(0,4):'',rechnungName=r=>r.art==='schluss'?'Schlussrechnung':(Number(r.nr)||1)+'. Abschlag';
// Wie weit eine Einheit ist und welche Zahl gilt; ohne Namen von Firmen
function satz(e){
  const n=e.nachtraege.filter(x=>x.zaehlt).length,nt=n?n+(n===1?' Nachtrag':' Nachträge'):'',an=e.basis.n+(e.basis.n===1?' Angebot':' Angebote');
  if(e.fertig)return 'abgerechnet';if(e.basis.art==='auftrag')return ['beauftragt',nt].filter(Boolean).join(', ');if(e.basis.art==='vorschlag')return an+' da, es zählt der Vergabevorschlag';
  if(e.basis.art==='angebot')return an+' da, '+(e.basis.n===1?'es zählt':'das günstigste zählt');if(e.basis.art==='lv')return 'LV bepreist, es zählt das LV';
  if(e.vergabe&&e.vergabe.ohnePreis&&!e.entschieden.length)return 'LV noch ohne alle Preise, es zählt die Kostenberechnung';
  return e.entschieden.length?'entschieden: '+e.entschieden.slice(0,2).join(', '):e.uebrig?'übrige Positionen, es zählt die Kostenberechnung':e.heute===e.budget?'noch offen, es zählt das Budget':'noch offen, es zählt die Kostenberechnung von heute';
}
return Object.freeze({GRUND,STAND_NACHTRAG,STAND_RECHNUNG,URSACHEN,FRIST,cent,teile,prozentVon,inProzent,verteile,ganzeEuro,unter,tage,deTag,ausVergabe,ausKostenvergleich,geltende,reihe,bedingungen,fristen,zahlung,welcheKosten,welchesBudget,positionen,bilde,nachKostengruppe,zuTun,satz,rechnungName});
});
