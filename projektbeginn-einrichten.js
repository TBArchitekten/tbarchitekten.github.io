/* TBA Office · Projekt einrichten (22.12.2026, Claude; Edgar Martínez: ein Projekt beginnt vollständig). Aus den Angaben
   zum Projekt (projektangaben-kern.js) entstehen Team, Ordner, Terminplan, Karten im Planner, Planliste und Ausgaben, die
   offenen Fragen und der erste Satz der Leitidee. berechne() rechnet nur (für die Vorschau); einrichten() schreibt, Schritt
   für Schritt, und lässt stehen, was es schon gibt: noch einmal ausgeführt, ergänzt es nur, was fehlt.
   Ohne DOM; im Browser window.TBA_PROJEKTBEGINN, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),ISO=/^\d{4}-\d{2}-\d{2}$/;
const PHASE_NAME={LPH2:'LPH 1 und 2',LPH3:'LPH 3',LPH4:'LPH 4',LPH5:'LPH 5',LPH6:'LPH 6 und 7',LPH8:'LPH 8'};
const wahr=(n,ein,mehr)=>n+' '+(n===1?ein:mehr),netz=()=>root.TBA_NETZ||null;
// Weihnachtspause des Büros für die Jahre, die der Plan berührt.
function ferienFuer(start){
  const y=Number(s(start).slice(0,4));if(!y)return '';
  const out=[];for(let j=s(start).slice(5)<='01-06'?y-1:y;j<=y+1;j++)out.push('24.12.'+j+'–06.01.'+(j+1));
  return out.join(', ');
}
// Der erste Arbeitstag ab einem Tag, mit bayerischen Feiertagen und den freien Tagen des Büros.
function ersterArbeitstag(tag,core,frei=[]){
  const y=Number(s(tag).slice(0,4)),zu=new Set(core.projectHolidayDates(y,y+2,frei));
  const x=core.parseDate(tag);for(let i=0;i<400;i++){const k=core.iso(x);if(!core.isWeekend(x)&&!zu.has(k))return k;x.setDate(x.getDate()+1)}
  return tag;
}
const ohneCode=n=>s(n).replace(/^M\d{2}[A-Z]?\s*·\s*/,'');
const codeVon=n=>(/^(M\d{2}[A-Z]?)(?![A-Za-z0-9])/.exec(s(n))||[])[1]||'';

/* angaben: {schluessel:{wert,…}}; vorlagen: Zeilen aus office_terminplan_templates; bib: Aufgabenbibliothek der Phase (oder null).
   m: {core,A,K,B,V} die Module. → alles, was entstehen würde, ohne etwas zu schreiben. */
function berechne({angaben,vorlagen=[],bib=null,nummer='',name='',heute,vorhandeneKarten=[],plan=null},m){
  const {core,A,K,B,V}=m,out={phase:'',terminplan:null,karten:null,listen:null,fragen:A.fragenZeilen(angaben),ordner:A.ORDNER.length};
  const t=A.terminplanAus(angaben,{heute});if(!t){return out}
  out.phase=t.phase;
  if(t.grund){out.terminplan={phase:t.phase,grund:t.grund};return out}
  const vorlage=vorlagen.filter(v=>v.phase===t.phase&&v.state).sort((a,b)=>s(b.version).localeCompare(s(a.version),'de',{numeric:true}))[0]||null;
  if(plan)out.terminplan={phase:t.phase,vorhanden:true,state:plan.state,id:plan.id};
  else if(!vorlage)out.terminplan={phase:t.phase,grund:'Das Muster für '+PHASE_NAME[t.phase]+' ist im Office noch nicht freigegeben.'};
  else{
    const ferien=t.ferien||ferienFuer(t.start),frei=core.parseNonWorkingDates(ferien);
    if(frei.invalid.length)out.terminplan={phase:t.phase,fehler:'Arbeitsfreie Tage nicht erkannt: '+frei.invalid.join(', ')+'.'};
    else try{
      const start=ersterArbeitstag(t.start,core,frei.dates);
      const state=core.cloneStateForProject(vorlage.state,{start,number:nummer||'0000',name:name||'Projekt',phase:t.phase,version:vorlage.version,today:heute,
        fachplanerAlreadyCommissioned:t.fachplanerAlreadyCommissioned,arbeitsmodell:t.arbeitsmodell,zieltermin:t.zieltermin,extraNonWorkingDates:frei.dates});
      out.terminplan={phase:t.phase,vorlage,state,start,verschoben:start!==t.start?t.start:'',ziel:state.project.zieltermin||null};
    }catch(e){out.terminplan={phase:t.phase,fehler:e?.message||'Der Terminplan lässt sich so nicht rechnen.'}}
  }
  const state=out.terminplan.state;
  if(state){
    out.terminplan.meilensteine=(state.tasks||[]).filter(x=>x.type==='milestone').map(x=>({id:x.id,code:codeVon(x.name),name:ohneCode(x.name),datum:x.start,ziel:x.id===state.project.zielMeilensteinId}))
      .sort((a,b)=>a.datum.localeCompare(b.datum));
    out.terminplan.ende=(state.tasks||[]).reduce((e,x)=>x.end>e?x.end:e,'');
    if(bib&&B){
      const muster=vorlage?.state||state,erg=B.pruefen({bib,muster,plan:{id:out.terminplan.id||'neu',state},vorhanden:vorhandeneKarten,heute});
      const wahl=new Map(erg.karten.filter(k=>k.bedingt).map(k=>[k.code,{weg:true}])),da=erg.karten.filter(k=>!wahl.has(k.code));
      out.karten={ergebnis:erg,wahl,zahl:da.length,mitTermin:da.filter(k=>k.gruppe==='sicher').length,punkte:da.reduce((n,k)=>n+k.punkte,0),bedingt:erg.karten.length-da.length,schon:erg.schon.length,
        abgaben:new Set(da.map(k=>k.bucket)).size};
    }
    if(K){
      const lph=t.phase.slice(3);
      K.setzePlanschluessel({kuerzel:nummer,lph});
      K.setzeTerminplan((state.tasks||[]).filter(x=>x.type==='milestone'&&ISO.test(s(x.start))).map(x=>({id:x.id,name:x.name,datum:x.start,phase:t.phase,ist:'',abgeschlossen:false})));
      const plaene=K.vorlageFuer('planliste',V||{},lph).map(d=>({...d})),ausgaben=K.ausgabenAusTerminplan(t.phase,lph==='3'?(V?.ausgaben||[]):[]).map(d=>({...d}));
      out.listen={planliste:plaene,ausgaben:ausgaben.some(a=>a.termin)?ausgaben:[],beispiel:plaene.length?K.plannummerAus(plaene.find(p=>p.planart==='GR'&&p.geschoss==='EG')||plaene[0]):''};
    }
  }
  return out;
}

const safeName=n=>s(n||'file').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,150)||'file';
function sourceKind(f){const n=s(f?.name).toLowerCase(),m=s(f?.type);return n.endsWith('.eml')||n.endsWith('.msg')||m==='message/rfc822'?'email':m.startsWith('image/')?'image':/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i.test(n)?'document':'file'}

/* sb: Supabase-Client; ich: eigene Nutzer-ID; projekt: {id?,nummer,name}; leitung: Nutzer-ID oder null; team: Nutzer-IDs;
   dateien: [{file,ordner}]; stand(schritte): Fortschritt. → {projekt,schritte}. Jeder Schritt für sich: scheitert einer,
   laufen die übrigen weiter; ein zweiter Aufruf mit der Projekt-ID ergänzt nur, was fehlt. */
async function einrichten({sb,ich,projekt,leitung=null,team=[],angaben,vorlagen,bib,dateien=[],heute,stand=()=>{},karten=true},m){
  const {A,P}=m,schritte=[],ok=r=>{if(r?.error)throw r.error;return r?.data};
  let p={...projekt};
  const schritt=async(key,titel,fn)=>{
    const x={key,titel,stand:'läuft',text:''};schritte.push(x);stand(schritte);
    // Reißt die Verbindung ab, versucht es der Schritt noch zweimal: Er ergänzt ohnehin nur, was fehlt.
    for(let n=0;;n++)try{const r=await fn();x.stand=r?.uebersprungen?'da':'fertig';x.text=r?.text||'';x.href=r?.href||'';x.wert=r?.wert;break}
    catch(e){if(n<2&&netz()?.riss({error:e})){x.text='keine Verbindung, neuer Versuch …';stand(schritte);await netz().pause([1500,4000][n]);continue}x.stand='fehler';x.text=/23505|duplicate/i.test(s(e?.code)+s(e?.message))&&key==='projekt'?'Diese Projektnummer ist bereits vergeben.':s(e?.message||e);x.fehler=e;break}
    stand(schritte);return x;
  };
  if(!p.id){
    // Die Kennung steht vorher fest: Kam das Projekt an und nur die Antwort nicht zurück, ist es beim zweiten Mal dasselbe und keine vergebene Nummer.
    p.neu=p.neu||netz()?.neueId()||'';
    const x=await schritt('projekt','Projekt',async()=>{
      const r=await sb.from('office_projects').insert({...(p.neu?{id:p.neu}:{}),number:p.nummer,name:p.name,projektleiter_id:leitung||null}).select('id').single();
      const schon=r.error&&p.neu?(await sb.from('office_projects').select('id').eq('id',p.neu).maybeSingle()).data:null,d=schon||ok(r);
      p.id=d.id;return {text:p.nummer+' · '+p.name+(leitung?'':' · Projektleitung noch offen')};
    });
    if(!p.id)return {projekt:p,schritte,abbruch:x.text};
  }
  const dabei=await schritt('team','Team',async()=>{
    const da=new Set((ok(await sb.from('office_project_members').select('user_id').eq('project_id',p.id))||[]).map(x=>x.user_id));
    const neu=[...new Set([...(projekt.id?[]:[ich]),...(leitung?[leitung]:[]),...team])].filter(id=>id&&!da.has(id));
    if(neu.length)ok(await sb.from('office_project_members').insert(neu.map(user_id=>({project_id:p.id,user_id,added_by:ich}))));
    return {uebersprungen:!neu.length,text:wahr(da.size+neu.length,'Person','Personen')};
  });
  // Ohne Team lässt die Datenbank nichts Weiteres zu: Dann erst das Team, «Noch einmal» macht hier weiter.
  if(dabei.stand==='fehler')return {projekt:p,schritte,plan:null};
  await schritt('angaben','Angaben zum Projekt',async()=>{
    const da=new Map((ok(await sb.from('office_projekt_angaben').select('schluessel,wert,updated_at').eq('project_id',p.id))||[]).map(x=>[x.schluessel,x]));
    const zeilen=Object.entries(A.mitAbgeleitet(angaben)).filter(([k,a])=>A.text(k,a?.wert)).map(([schluessel,a])=>({project_id:p.id,schluessel,wert:a.wert,stand:a.stand||'angegeben',quelle:a.quelle||'person',fundstelle:a.fundstelle||null}));
    const neu=zeilen.filter(z=>!da.has(z.schluessel));
    if(neu.length)ok(await sb.from('office_projekt_angaben').insert(neu));
    return {uebersprungen:!neu.length,text:wahr(da.size+neu.length,'Antwort','Antworten')};
  });
  const ordner=new Map();
  await schritt('ordner','Ordner auf dem Desktop',async()=>{
    const da=ok(await sb.from('minds_work_folders').select('id,name,parent_id').eq('project_id',p.id).is('parent_id',null))||[];
    for(const [k,n] of A.ORDNER){const x=da.find(f=>f.name===n);if(x)ordner.set(k,x.id)}
    const neu=A.ORDNER.filter(([k])=>!ordner.has(k));
    if(neu.length){
      const r=ok(await sb.from('minds_work_folders').insert(neu.map(([,n])=>({project_id:p.id,parent_id:null,name:n,sort_order:10*(1+A.ORDNER.findIndex(o=>o[1]===n))}))).select('id,name'))||[];
      for(const x of r){const o=A.ORDNER.find(o=>o[1]===x.name);if(o)ordner.set(o[0],x.id)}
    }
    return {uebersprungen:!neu.length,text:wahr(A.ORDNER.length,'Ordner','Ordner')};
  });
  if(dateien.length)await schritt('dateien','Unterlagen',async()=>{
    const fehlt=[];let gut=0;
    // Beim zweiten Mal: Was doch angekommen ist, wird nicht noch einmal hochgeladen.
    const pfade=dateien.filter(d=>!d.fertig&&d.pfad).map(d=>d.pfad);if(pfade.length){const da=new Set((ok(await sb.from('minds_work_files').select('storage_path').in('storage_path',pfade))||[]).map(x=>x.storage_path));for(const d of dateien)if(da.has(d.pfad))d.fertig=true}
    for(const d of dateien){
      if(d.fertig){gut++;continue}
      if(d.ordner&&!ordner.get(d.ordner)){fehlt.push(d.file.name);continue}   // erst der Ordner, sonst läge sie lose auf dem Desktop
      const prep=await Promise.resolve(m.VOR?.vorbereiten?.(d.file)).catch(()=>null)||{file:d.file,metadata:{}},file=prep.file||d.file,ordnerId=ordner.get(d.ordner)||null;
      const pfad=ich+'/'+p.id+'/'+(ordnerId||'root')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName(file.name);d.pfad=pfad;
      try{
        ok(await sb.storage.from('minds-work').upload(pfad,file,{contentType:file.type||'application/octet-stream',upsert:false}));
        const r=await sb.from('minds_work_files').insert({project_id:p.id,folder_id:ordnerId,name:file.name,mime_type:file.type||'application/octet-stream',size_bytes:file.size,storage_path:pfad,source_kind:sourceKind(file),metadata:{last_modified:file.lastModified||null,...(prep.metadata||{})}});
        if(r.error){try{await sb.storage.from('minds-work').remove([pfad])}catch{}throw r.error}
        d.fertig=true;gut++;
      }catch(e){fehlt.push(file.name)}
    }
    if(fehlt.length)throw Error(wahr(gut,'Datei','Dateien')+' gespeichert, nicht gespeichert: '+fehlt.join(', ')+'.');
    return {text:wahr(gut,'Datei','Dateien')+' in die Ordner einsortiert'};
  });
  // Terminplan: aus dem Muster der Phase, wenn das Projekt für sie noch keinen hat.
  const phase=A.terminplanAus(angaben,{heute})?.phase||'';
  let plan=null,vor=null;
  if(phase)await schritt('terminplan','Terminplan',async()=>{
    const da=ok(await sb.from('office_terminplan_instances').select('id,phase,state,updated_at').eq('project_id',p.id).eq('is_archived',false).limit(20))||[];
    plan=da.find(x=>x.phase===phase)||null;
    vor=berechne({angaben,vorlagen,bib,nummer:p.nummer,name:p.name,heute,plan},m);
    if(plan)return {uebersprungen:true,text:PHASE_NAME[phase]+' gibt es schon',href:'./terminplan.html?id='+plan.id};
    const t=vor.terminplan;if(t.grund)return {uebersprungen:true,text:t.grund};if(t.fehler)throw Error(t.fehler);
    // Erst der Reiter, dann der Plan: So gibt es nie einen Terminplan, den in Work niemand sieht.
    const r=await sb.from('office_project_abschnitte').insert({project_id:p.id,abschnitt:'terminplan',created_by:ich});
    if(r.error&&!/23505|duplicate/i.test(s(r.error.code)+s(r.error.message)))throw r.error;
    const d=ok(await sb.from('office_terminplan_instances').insert({project_id:p.id,template_id:t.vorlage.id,template_version:t.vorlage.version,project_number:p.nummer,project_name:p.name,phase,owner_id:ich,state:t.state,source:'template'}).select('id,phase,state,updated_at').single());
    plan=d;
    const ziel=t.meilensteine.find(x=>x.ziel);
    return {text:PHASE_NAME[phase]+', '+wahr(t.state.tasks.length,'Vorgang','Vorgänge')+(ziel?', Schlusspräsentation '+m.core.formatDate(ziel.datum):''),href:'./terminplan.html?id='+plan.id};
  });
  if(phase&&bib&&karten&&P)await schritt('planner','Karten im Planner',async()=>{
    const x=await P.daten({id:p.id}),erg=berechne({angaben,vorlagen,bib,nummer:p.nummer,name:p.name,heute,plan:plan||undefined,vorhandeneKarten:x.karten},m).karten;
    if(!erg||!erg.zahl)return {uebersprungen:true,text:erg?.schon?wahr(erg.schon,'Karte gibt','Karten gibt')+' es schon':'keine neuen'};
    const r=await P.schreiben({projekt:{id:p.id},phase,bib,plan,ergebnis:erg.ergebnis,wahl:erg.wahl,buckets:x.buckets,verbinden:false,leitung:x.leitung});
    return {text:wahr(r.zahl,'Karte','Karten')+' in '+wahr(erg.abgaben,'Abgabe','Abgaben')+', '+erg.mitTermin+' mit Termin'+(r.ohne?', bei '+r.ohne+' fehlt noch, wer zuständig ist':'')};
  });
  if(phase&&m.K)await schritt('listen','Planliste und Ausgaben',async()=>{
    const l=(vor||berechne({angaben,vorlagen,bib,nummer:p.nummer,name:p.name,heute,plan},m)).listen;
    if(!l||!l.planliste.length)return {uebersprungen:true,text:'für diese Phase keine Vorlage'};
    const docs=ok(await sb.from('office_projektdokumente').select('id,art').eq('project_id',p.id))||[],text=[];
    for(const [art,reihen,wort] of [['planliste',l.planliste,['Plan','Pläne']],['ausgaben',l.ausgaben,['Ausgabe','Ausgaben']]]){
      if(!reihen.length)continue;
      let dok=docs.find(d=>d.art===art);
      if(!dok)dok=ok(await sb.from('office_projektdokumente').insert({project_id:p.id,art,owner_id:ich,meta:{}}).select('id,art').single());
      const da=ok(await sb.from('office_projektdokument_zeilen').select('id').eq('dokument_id',dok.id).limit(1))||[];
      if(da.length)continue;
      ok(await sb.from('office_projektdokument_zeilen').insert(reihen.map(daten=>({dokument_id:dok.id,daten}))));
      text.push(wahr(reihen.length,...wort));
    }
    return {uebersprungen:!text.length,text:text.join(', ')||'gibt es schon',href:'./projektdokumente.html?projekt='+p.id+'&liste=planliste'};
  });
  await schritt('fragen','Offene Fragen',async()=>{
    const da=new Set((ok(await sb.from('office_projekt_fragen').select('schluessel').eq('project_id',p.id))||[]).map(x=>x.schluessel));
    const alle=[...(plan?[{schluessel:'beginn:terminplan:'+plan.id,art:'frage',titel:'Terminplan '+PHASE_NAME[phase]+' prüfen und festlegen',text:'Der Terminplan steht als Vorschlag. Passt er, stimmt die Projektleitung ihn mit den Fachplanern ab und legt ihn fest; danach bleibt er.',warum:'Alle Karten, Fristen und Hinweise folgen dem Terminplan.',gewicht:98,bezug:{terminplan:plan.id}}]:[]),...A.fragenZeilen(angaben)];
    const neu=alle.filter(f=>!da.has(f.schluessel));
    if(neu.length)ok(await sb.from('office_projekt_fragen').insert(neu.map(f=>({...f,project_id:p.id}))));
    return {uebersprungen:!neu.length,text:neu.length?wahr(neu.length,'Frage steht','Fragen stehen')+' unter «Braucht Sie»':'keine neuen'};
  });
  const satz=s(A.wertVon(angaben,'leitidee')?.satz).trim();
  if(satz)await schritt('leitidee','Leitidee',async()=>{
    const da=ok(await sb.from('office_leitideen').select('project_id').eq('project_id',p.id).maybeSingle());
    if(da)return {uebersprungen:true,text:'gibt es schon'};
    ok(await sb.from('office_leitideen').insert({project_id:p.id,satz:satz.slice(0,600)}));return {text:'erster Satz notiert'};
  });
  return {projekt:p,schritte,plan};
}
const api={PHASE_NAME,ferienFuer,ersterArbeitstag,berechne,einrichten,codeVon,ohneCode};
root.TBA_PROJEKTBEGINN=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
