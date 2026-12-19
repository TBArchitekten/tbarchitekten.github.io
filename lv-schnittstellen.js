/*
 * TBA Office · Schnittstellen der LVs eines Projekts (19.12.2026, Claude; Gari: «haz todos los pendientes que faltan del
 * LPH6-7»). HOAI Anlage 10.1, LPH 6 c: «Abstimmen und Koordinieren der Schnittstellen zu den Leistungsbeschreibungen der
 * an der Planung fachlich Beteiligten». Rein und ohne DOM; braucht lv-kern.js.
 *  - pruefe(vergaben, {plan}): vergaben = [{id, titel, ve, lv}], die LVs des Büros und der Fachplanung (lv.herkunft).
 *    Gleiche oder ähnliche Positionen in verschiedenen LVs: «doppelt?» (fast gleicher Kurztext) oder «Schnittstelle?»
 *    (gemeinsames Bauteil, etwa die Hebe-Schiebe-Tür im LV Fenster und ihr Antrieb im LV Elektro). Allgemeine Positionen,
 *    die jedes LV hat (Baustelleneinrichtung, Stundenlohn, Bemusterung, Aufmaß …), zählen nicht. Mit plan (die Einheiten
 *    des Vergabeterminplans): Vergabeeinheiten ohne LV (nach dem Versand laut Plan) und LVs ohne Einheit im Plan.
 *  Hinweise, keine Wertung: das Büro prüft und hält das Ergebnis in der Schnittstellenliste fest.
 */
(function(root,factory){
  'use strict';
  const L=root?.TBA_LV||(typeof require==='function'?require('./lv-kern.js'):null);
  const api=factory(L);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_LV_SCHNITTSTELLEN=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(L){
  'use strict';
  if(!L)throw Error('lv-kern.js fehlt.');
  const STOPP=new Set(('und mit ohne für fuer der die das des dem den ein eine einer eines einem inkl einschl einschließlich im in am an auf aus bei bis '+
    'von vom zum zur je als nach oder sowie zu über unter zwischen gem gemäß liefern montieren einbauen herstellen setzen stück st psch lfd zulage '+
    'nach art wie vor ca').split(' '));
  // Allgemeine Positionen: jedes LV hat sie für sich, sie sind keine Schnittstelle.
  const ALLGEMEIN=/^(baustelleneinrichtung|baustelle einrichten|stundenlohn|stundenlohnarbeiten|bemusterung|aufmaß|aufmass|werkplanung|montageplanung|endreinigung|reinigung|schutz bis|dokumentation|revisionsunterlagen|bestandsunterlagen|einweisung|wartung|abnahme|gerätevorhaltung|vorhalten)/i;
  const MAX=60;
  function woerter(t){
    return [...new Set(String(t||'').toLowerCase().normalize('NFC').split(/[^a-zäöüß0-9]+/).filter(w=>w.length>=3&&!STOPP.has(w)&&!/^\d+$/.test(w)))];
  }
  const herkunftText=lv=>lv?.herkunft?.art==='fachplanung'?'Fachplanung'+(lv.herkunft.disziplin?' '+lv.herkunft.disziplin:''):'Büro';
  const veNr=v=>String(v??'').trim().replace(/^0+(?=\d)/,'');
  function pruefe(vergaben,{plan=null}={}){
    const eintraege=[];
    for(const v of vergaben||[]){
      for(const {position:p,oz} of L.allePositionen(v.lv||{})){
        const text=String(p.kurztext||'').trim();
        if(!text||ALLGEMEIN.test(text))continue;
        const w=woerter(text);if(w.length<2)continue;
        eintraege.push({vergabe:v,oz,text,einheit:p.einheit||'',w:new Set(w)});
      }
    }
    const treffer=[];
    for(let i=0;i<eintraege.length;i++)for(let j=i+1;j<eintraege.length;j++){
      const a=eintraege[i],b=eintraege[j];
      if(a.vergabe.id===b.vergabe.id)continue;
      let gemeinsam=0;for(const w of a.w)if(b.w.has(w))gemeinsam++;
      if(gemeinsam<2)continue;
      const aehnlich=gemeinsam/(a.w.size+b.w.size-gemeinsam);
      const gleich=a.text.toLowerCase()===b.text.toLowerCase();
      if(!gleich&&aehnlich<0.5)continue;
      treffer.push({art:gleich||aehnlich>=0.75?'doppelt':'schnittstelle',aehnlich:Math.round(aehnlich*100)/100,
        gemeinsam:[...a.w].filter(w=>b.w.has(w)),
        a:{vergabe:a.vergabe.id,ve:a.vergabe.ve||'',titel:a.vergabe.titel||'',herkunft:herkunftText(a.vergabe.lv),oz:a.oz,text:a.text,einheit:a.einheit},
        b:{vergabe:b.vergabe.id,ve:b.vergabe.ve||'',titel:b.vergabe.titel||'',herkunft:herkunftText(b.vergabe.lv),oz:b.oz,text:b.text,einheit:b.einheit}});
    }
    treffer.sort((x,y)=>(x.art===y.art?0:x.art==='doppelt'?-1:1)||y.aehnlich-x.aehnlich||String(x.a.ve).localeCompare(String(y.a.ve),'de',{numeric:true}));
    const out={doppelt:treffer.filter(t=>t.art==='doppelt').slice(0,MAX),schnittstellen:treffer.filter(t=>t.art==='schnittstelle').slice(0,MAX),
      weitere:Math.max(0,treffer.length-MAX*2),ohneLv:[],ohnePlan:[],
      lvs:(vergaben||[]).map(v=>({id:v.id,ve:v.ve||'',titel:v.titel||'',herkunft:herkunftText(v.lv),positionen:[...L.allePositionen(v.lv||{})].length}))};
    if(Array.isArray(plan)&&plan.length){
      const imProjekt=new Set((vergaben||[]).map(v=>veNr(v.ve)).filter(Boolean));
      const imPlan=new Set(plan.map(e=>veNr(e.ve)));
      // Nach dem Versand laut Plan: was zuerst hinaus muss, steht vorn.
      out.ohneLv=plan.filter(e=>!imProjekt.has(veNr(e.ve))).map(e=>({ve:e.ve,titel:e.titel||'',gewerke:e.gewerke||[],versand:e.versand||''}))
        .sort((a,b)=>(a.versand||'9999').localeCompare(b.versand||'9999')||String(a.ve).localeCompare(String(b.ve),'de',{numeric:true}));
      out.ohnePlan=(vergaben||[]).filter(v=>!v.ve||!imPlan.has(veNr(v.ve))).map(v=>({id:v.id,ve:v.ve||'',titel:v.titel||''}));
    }
    return out;
  }
  return Object.freeze({pruefe,woerter,herkunftText,ALLGEMEIN});
});
