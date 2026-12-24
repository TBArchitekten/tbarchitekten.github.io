/*
 * TBA Office · Preise aus Vergaben für den Datenpool (23.12.2026, Claude; Gari: «Empieza con todo lo que puedas hacer tú»).
 * Was die Firmen wirklich anbieten, ist die beste Quelle für die nächste Kostenberechnung. Jede Position eines LV, zu der
 * Angebote vorliegen, wird ein Eintrag wie die Positionen der Kostenberechnungen (kosten-pool.js):
 *  - der Einheitspreis netto des gewählten Angebots (Vergabevorschlag), sonst der Median der Angebote; ein Nachlass in Prozent ist
 *    abgezogen, wie in der Wertung (preisspiegel-kern.js);
 *  - eine Position zählt einmal, gleich wie viele Firmen angeboten haben; die Spanne der Angebote steht dabei;
 *  - ohne Firmennamen: Der Kennwert geht mit seiner Fundstelle in die Kostenberechnung eines anderen Projekts;
 *  - Kostenstand ist das Quartal der Angebote.
 * Pauschalen, Stundenlohn und Zulagen sind keine Kennwerte: Eine Zulage nennt nur den Unterschied zu einer anderen Position, nicht den Preis
 * eines Bauteils. Es wird nur gelesen, nichts kopiert.
 *  - eintraege(vergaben, R, P, {L, S, PS}): rein und ohne DOM.
 *  - laden(sb): beim ersten Bedarf die Vergaben mit Angeboten und die Rechenkerne dazu; gibt es keine, wird nichts nachgeladen.
 */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_VERGABE_PREISE=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(root){
'use strict';
const KERNE=Object.freeze([['TBA_LV','./lv-kern.js?v=4'],['TBA_PREISSPIEGEL','./preisspiegel-kern.js?v=2'],['TBA_VERGABE_STAND','./vergabe-stand.js?v=6']]);

const quartal=d=>/^\d{4}-(0[1-9]|1[0-2])/.test(String(d||''))?String(d).slice(0,4)+'-Q'+Math.ceil(Number(String(d).slice(5,7))/3):'';
// Einheitspreis in Tausendstel Euro, abzüglich eines Nachlasses in Hundertstel Prozent, in Cent.
const cent=(epM,nachlass)=>(epM*(10000n-nachlass)+50000n)/100000n;
const ZULAGE=/^\s*(als\s+)?(zulagen?|zul\.|zuschlag|zuschläge|aufschlag|aufpreis|mehrpreis|minderpreis|mehraufwand)(?!\p{L})/iu;
const prozentText=s=>String(Number(s)/100).replace('.',',')+' %';

function eintraege(vergaben,R,P,{L,S,PS}){
  const out=[];
  for(const v of vergaben||[]){
    let st,ps;
    try{st=S.normalisiere(v?.state);if(!st.angebote.length)continue;ps=PS.preisspiegel(st.lv,st.angebote.map(S.angebotZumLesen))}catch{continue}
    const nachlass=ps.bieter.map(b=>PS.nachlassSkaliert(b)||0n),tage=st.angebote.map(a=>a.gaeb.datum||''),
      gewaehlt=st.vergabe?.vorschlagDatei?st.angebote.findIndex(a=>a.datei===st.vergabe.vorschlagDatei):-1,
      ersatz=st.vergabe?.termine?.angebotsfrist||String(v.updated_at||'').slice(0,10),
      ve=String(v.ve||st.lv.ve||'').trim(),name=[ve?'VE '+ve:'',String(v.titel||st.lv.titel||'').trim()].filter(Boolean).join(' '),kgVon=new Map([...L.allePositionen(st.lv)].map(x=>[x.position.id,x.position.kg||'']));
    let titel='';
    for(const z of ps.zeilen){
      if(z.typ==='titel'){titel=z.titel;continue}
      if(z.art==='pauschal'||z.einheit==='psch'||!R.EINHEITEN.includes(z.einheit)||ZULAGE.test(z.kurztext||''))continue;
      const preise=z.werte.flatMap((w,j)=>w.epM!==null&&w.epM>0n?[{j,cent:cent(w.epM,nachlass[j])}]:[]).filter(x=>x.cent>0n);
      if(!preise.length)continue;
      const wahl=preise.find(x=>x.j===gewaehlt),werte=preise.map(x=>x.cent),min=werte.reduce((a,b)=>a<b?a:b),max=werte.reduce((a,b)=>a>b?a:b),n=preise.length,
        ep=wahl?wahl.cent:P.medianCent(werte),tag=wahl?tage[wahl.j]:preise.map(x=>tage[x.j]).sort().pop(),
        spanne=n>1?', '+P.euroText(min)+' bis '+P.euroText(max):'',mit=wahl?nachlass[wahl.j]:0n;
      out.push(P.eintrag({instanz:String(v.id),vergabe:String(v.vergabe||v.id),position:z.id,nr:String(v.project_number||''),projekt:String(v.project_name||''),archiv:false,
        kg:kgVon.get(z.id)||'',titel:z.kurztext,element:titel,kommentar:'',einheit:z.einheit,epCent:ep,menge:R.dezimal(z.menge),kostenstand:quartal(tag||ersatz),
        herkunft:'angebot',quelle:name+', Pos. '+z.oz,fundstelle:'',quellwert:'',nichtInSumme:false,abgerechnet:false,reifegrad:'vergabe',
        detail:(wahl?(n>1?'gewählt unter '+n+' Angeboten':'gewähltes Angebot'):n>1?(n>2?'Median':'Mittel')+' aus '+n+' Angeboten':'ein Angebot')+spanne+(mit>0n?', nach '+prozentText(mit)+' Nachlass':'')+
          (z.art==='bedarf'?', Bedarfsposition':z.wahl&&!z.zaehlt?', nicht gewählte Ausführung':''),
        dokument:'',stand:tag||'',massnahme:'',gebaeude:'',bez:z.kurztext}));
    }
  }
  return out;
}

// ---------- Laden ----------
let geladen=null;
function skript(global,src){
  if(root[global])return Promise.resolve();
  return new Promise((ja,nein)=>{const s=root.document.createElement('script');s.src=src;s.onload=()=>ja();s.onerror=()=>nein(Error(src));root.document.head.append(s)});
}
function laden(sb){
  if(!geladen)geladen=(async()=>{
    const {data,error}=await sb.from('office_vergaben').select('id,titel,ve,updated_at,state,projekt:office_projects(number,name)').eq('is_archived',false)
      .not('state->angebote->0','is',null).order('updated_at',{ascending:false}).limit(200);
    if(error)throw error;
    const zeilen=(data||[]).map(v=>({id:'vergabe:'+v.id,vergabe:v.id,titel:v.titel,ve:v.ve,updated_at:v.updated_at,state:v.state,project_number:v.projekt?.number||'',project_name:v.projekt?.name||''}));
    if(zeilen.length)for(const [g,src] of KERNE)await skript(g,src);
    return {zeilen,kerne:zeilen.length?{L:root.TBA_LV,S:root.TBA_VERGABE_STAND,PS:root.TBA_PREISSPIEGEL}:null,fehler:''};
  })().catch(e=>{console.error('Preise aus Vergaben',e);geladen=null;return {zeilen:[],kerne:null,fehler:'Die Preise aus Vergaben sind gerade nicht erreichbar.'}});
  return geladen;
}
// Für eine Seite: die Einträge der anderen Projekte und wie viele Vergaben es sind.
async function pool(sb,R,P,doc=null){
  const d=await laden(sb),zeilen=doc?P.andereProjekte(d.zeilen,doc):d.zeilen;
  return {eintraege:zeilen.length?eintraege(zeilen,R,P,d.kerne):[],vergaben:zeilen.length,fehler:d.fehler};
}

return Object.freeze({KERNE,eintraege,laden,pool});
});
