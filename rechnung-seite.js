/* TBA Office · Kostenverfolgung, eine Rechnung prüfen (29.12.2026, Claude, Auftrag Gari). Links das Blatt der Firma, darauf markiert, was gelesen wurde; rechts, was stimmt
   und was zu klären ist, darunter, was zu zahlen ist. Eine E-Rechnung wird genau übernommen, der Text eines PDF auf dem eigenen Rechner geholt und von der Funktion
   office-rechnung-ai geordnet; geprüft wird in rechnung-kern.js, gerechnet in kostenverfolgung-kern.js. Freigeben kann nur ein Mensch. Was jemand ändert, steht als Korrektur
   neben der Rechnung, nie statt ihr. */
(()=>{
'use strict';
const KV=window.TBA_KOSTENVERFOLGUNG,RE=window.TBA_RECHNUNG,L=window.TBA_LV,P=window.TBA_PREISSPIEGEL,V=window.TBA_VERGABE_DOKUMENTE,R=window.TBA_KOSTEN_RECHNEN,D=window.TBA_AUSTAUSCH_DATEIEN,BL=window.TBA_KOSTENVERFOLGUNG_BLATT,FE=window.TBA_FENSTER;
const FUNKTION='office-rechnung-ai',SEITEN_TEXT=30,SEITEN_BILD=10,LESBAR=/\.(?:pdf|xml|png|jpe?g|webp)$/i,OHNE_LESUNG='Die Rechnung ließ sich nicht lesen. Bitte die Angaben von Hand eintragen.';
function einrichten(o){
  const {sb,root,esc,s,deTag,melde,tu,muss}=o,$=q=>root.querySelector(q);let r=null,e=null,lesung=null,pr={},l=[],blatt=0,uhr=0,offen=false,liest=0,laeuft=Promise.resolve();
  const euro=c=>L.euro(BigInt(c)),big=c=>BigInt(c??0),name=x=>x.art==='schluss'?'Schlussrechnung':(x.nr||1)+'. Abschlagsrechnung',ordnerName=u=>o.einheitName(u).replace(/[/\\:]+/g,' ').slice(0,80),insTeam=()=>window.TBA_PROJEKTTEAM.sicher({sb,projekt:o.projekt(),ich:o.ich()});
  const weg=()=>{blatt++;r=null;e=null},frei=()=>!!r&&r.stand==='offen'&&o.darf();

  /* ---------- Lesen ---------- */
  const alsBild=c=>c.toDataURL('image/jpeg',.82);
  async function bilder(datei){
    const u=URL.createObjectURL(datei);try{const b=new Image();await new Promise((ok,nein)=>{b.onload=ok;b.onerror=()=>nein(Error('Bild'));b.src=u});const f=Math.min(1,2200/Math.max(b.naturalWidth,b.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(b.naturalWidth*f);c.height=Math.round(b.naturalHeight*f);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);return [c]}finally{URL.revokeObjectURL(u)}
  }
  async function frage(auftrag,inhalt){
    const {data,error}=await sb.functions.invoke(FUNKTION,{body:{action:'lesen',auftrag_id:auftrag,...inhalt}});if(error||!data?.lesung){let w='';try{w=(await error?.context?.json?.())?.error||''}catch{/* ohne Grund */}throw Error(w||'nicht gelesen')}return data.lesung;
  }
  const zeilenVon=async pdf=>{const z=[];for(let k=1;k<=Math.min(pdf.seiten,SEITEN_TEXT);k++)z.push(...RE.zeilen((await pdf.texte(k)).texte,k));return z};
  /* datei: PDF, Bild oder XML einer E-Rechnung → Lesung aus rechnung-kern.js */
  async function lies(datei,auftrag){
    const n=s(datei.name).toLowerCase();if(/\.xml$/.test(n)){const x=RE.ausXml(await datei.text());if(!x)throw Error('keine E-Rechnung');return RE.normal(x,[],{quelle:'xml'})}
    if(!/\.pdf$/.test(n))return RE.normal(await frage(auftrag,{bilder:(await bilder(datei)).map(alsBild)}),[],{quelle:'bild'});
    const pdf=await D.oeffne(datei);
    try{
      // Steckt eine E-Rechnung im PDF (ZUGFeRD), gilt sie: Dann muss niemand etwas deuten.
      for(const a of await pdf.anhaenge()){if(!/\.xml$/i.test(a.name))continue;const x=RE.ausXml(new TextDecoder().decode(a.bytes));if(x?.positionen.length)return RE.normal(x,[],{quelle:'xml'})}
      const z=await zeilenVon(pdf);if(z.reduce((n,q)=>n+q.text.length,0)>160)return RE.normal(await frage(auftrag,{text:RE.fuerKI(z)}),z,{quelle:'ki'});
      const b=[];for(let k=1;k<=Math.min(pdf.seiten,SEITEN_BILD);k++)b.push(alsBild(await pdf.bild(k,2000)));return RE.normal(await frage(auftrag,{bilder:b}),[],{quelle:'bild'});
    }finally{pdf.schliesse()}
  }

  /* ---------- Eine neue Rechnung ---------- */
  async function neu(u,datei=null){
    if(!await insTeam())return;let id=null;
    if(!datei){const w=await waehle();if(!w)return;if(w.ohne)return vonHand(u,{});if(w.id){id=w.id;try{const f=await D.laden(sb,id);datei=new File([f.blob],f.name,{type:f.mime_type})}catch(x){return melde(x?.message||'Die Datei lässt sich nicht laden.',true)}}else datei=w.datei}
    if(!LESBAR.test(datei.name))return melde('Bitte ein PDF, ein Bild oder eine E-Rechnung (XML).',true);if(datei.size>40*1048576)return melde('Die Datei ist größer als 40 MB.',true);
    liest++;melde('«'+datei.name+'» wird gelesen …');const teil=laeuft=laeuft.then(async()=>{
      const auftrag=await o.zeileFuer(u);let x=null;try{x=await lies(datei,auftrag)}catch(f){console.warn('Rechnung',f?.message)}
      if(!id){const ordner=await D.ordner(sb,o.PROJEKT,['Rechnungen',ordnerName(u)]);id=(await D.ablegen({sb,ich:o.ich(),projekt:o.PROJEKT,ordnerId:ordner,blob:datei,name:datei.name,meta:{rechnung:true}})).id}
      const bis=x&&RE.bisHeute(x,Number(u.rechnungen.abgerechnet));if(x===null||bis===null)return vonHand(u,{datei_id:id,lesung:x},OHNE_LESUNG);
      await ablegen(u,auftrag,{art:x.art==='schluss'?'schluss':'abschlag',nr:naechste(u,x),nummer:x.nummer.slice(0,60),datum:x.datum||null,eingegangen_am:o.heute(),zeitraum:x.zeitraum.slice(0,80),gefordert_cent:bis,datei_id:id,lesung:x});
    }).catch(f=>{console.warn('Rechnung',f?.message);melde(o.grund(f),true)}).finally(()=>{liest--});await teil;
  }
  const naechste=(u,x)=>{if(x?.art==='schluss')return 1;const da=new Set(u.rechnungen.zeilen.filter(z=>z.r.stand!=='zurueck'&&z.r.art==='abschlag').map(z=>z.r.nr));return x?.nr&&!da.has(x.nr)?x.nr:Math.max(0,...da)+1};
  async function ablegen(u,auftrag,zeile){
    const n=muss(await sb.from('office_rechnungen').insert({project_id:o.PROJEKT,auftrag_id:auftrag,created_by:o.ich(),...mitnehmen(u),...zeile}).select('id').single());await o.frisch();o.gehe({rechnung:n.id});melde('');
  }
  // Eine Datei wählen: vom Gerät oder aus dem Desktop des Projekts, wo die Post der Firma schon liegt
  function waehle(){
    return new Promise(ok=>{
      const q=document.createElement('dialog');let w=null;q.className='tf-fenster breit kv-form';q.setAttribute('aria-labelledby','kv-datei');
      q.innerHTML='<form method="dialog"><h2 id="kv-datei">Rechnung</h2><div class="kv-felder"><div class="kv-wurf"><p><button type="button" class="btn btn-primary" data-datei>Datei wählen</button></p><p>PDF, Foto oder E-Rechnung, auch hierher gezogen</p></div><div data-desktop hidden><h3>Aus dem Desktop des Projekts</h3><div class="tf-liste" style="max-height:230px"></div></div></div><input type="file" accept=".pdf,.xml,.png,.jpg,.jpeg,.webp,application/pdf,image/*" hidden>'+
        '<div class="tf-knoepfe"><button type="button" class="tf-knopf" data-ohne style="margin-right:auto">Ohne Datei</button><button type="button" class="tf-knopf" data-nein>Abbrechen</button></div></form>';
      const fertig=x=>{w=x;q.close()},i=q.querySelector('input[type=file]'),wurf=q.querySelector('.kv-wurf');q.querySelector('[data-datei]').onclick=()=>i.click();i.onchange=()=>{if(i.files[0])fertig({datei:i.files[0]})};q.querySelector('[data-nein]').onclick=()=>q.close();q.querySelector('[data-ohne]').onclick=()=>fertig({ohne:true});
      for(const a of ['dragover','dragleave','drop'])wurf.addEventListener(a,x=>{x.preventDefault();x.stopPropagation();wurf.classList.toggle('drueber',a==='dragover');if(a==='drop'&&x.dataTransfer.files[0])fertig({datei:x.dataTransfer.files[0]})});
      q.addEventListener('close',()=>{ok(w);setTimeout(()=>q.remove(),0)});document.body.append(q);q.showModal();q.querySelector('[data-datei]').focus();
      void sb.from('minds_work_files').select('id,name,created_at').eq('project_id',o.PROJEKT).order('created_at',{ascending:false}).limit(120).then(({data})=>{
        const da=new Set(o.rechnungen().flatMap(z=>[z.datei_id,z.vermerk_id])),f=(data||[]).filter(z=>/\.(?:pdf|xml)$/i.test(z.name)&&!da.has(z.id)),re=/rechnung|abschlag|\bRE?[-_ ]?\d/i,k=[...f.filter(z=>re.test(z.name)),...f.filter(z=>!re.test(z.name))].slice(0,20);if(!k.length||!q.isConnected)return;
        const t=q.querySelector('[data-desktop]');t.hidden=false;t.querySelector('.tf-liste').innerHTML=k.map(z=>'<button type="button" class="tf-zeile" style="width:100%;border:0;background:none;text-align:left" data-id="'+z.id+'"><span>'+esc(z.name)+'<small>'+deTag(z.created_at)+'</small></span></button>').join('');t.addEventListener('click',x=>{const b=x.target.closest('[data-id]');if(b)fertig({id:b.dataset.id})});
      });
    });
  }
  // «1.430» → Cent, «0,5 %» → Prozent
  const abzugAus=t=>{const p=/^(.*?)\s*%$/.exec(s(t)),w=R.rechne(p?p[1]:t,p?3:2);if(!w||w.fehler)return null;const n=Number(w.wert);return !(n>0)||p&&n>100?null:p?{prozent:n}:{cent:Math.round(n*100)}};
  // Was zuletzt abgezogen wurde, geht auch von der nächsten Leistung bis heute ab. Einen Nachlass prüft jede Rechnung neu.
  const mitnehmen=u=>{const l=(u.rechnungen.zeilen.filter(z=>z.zaehlt).at(-1)?.r.pruefung?.korrektur?.abzuege||[]).filter(a=>a.art!=='nachlass');return l.length?{pruefung:{korrektur:{abzuege:l},ok:{}}}:{}};
  const FELDER=(z,vorher)=>[{k:'art',name:'Art',art:'wahl',wert:z.art||'abschlag',liste:[['abschlag','Abschlagsrechnung'],['schluss','Schlussrechnung']],breite:'halb'},{k:'nr',name:'Nummer des Abschlags',art:'zahl',wert:z.nr||1,breite:'halb eng',pflicht:true},{k:'nummer',name:'Rechnungsnummer der Firma',wert:z.nummer||'',max:60,breite:'halb'},{k:'datum',name:'Rechnung vom',art:'tag',wert:z.datum||'',breite:'halb eng'},
    {k:'gefordert',name:'Leistung bis heute, netto',art:'geld',wert:z.gefordert_cent??null,breite:'halb',pflicht:true,dazu:vorher?'mit allem, was schon abgerechnet ist ('+euro(vorher)+')':'so, wie die Firma sie abrechnet'},{k:'eingegangen',name:'Eingegangen am',art:'tag',wert:z.eingegangen_am||o.heute(),breite:'halb',pflicht:true,dazu:'Daran hängen die Fristen.'},{k:'zeitraum',name:'Leistungszeitraum',wert:z.zeitraum||'',max:80}];
  const PRUEFE=w=>!Number.isInteger(w.nr)||w.nr<1||w.nr>999?['Die Nummer ist eine Zahl von 1 bis 999.','nr']:w.eingegangen>o.heute()?['Der Eingang liegt in der Zukunft.','eingegangen']:null,ausFeldern=w=>({art:w.art,nr:w.nr,nummer:w.nummer,datum:w.datum||null,eingegangen_am:w.eingegangen,zeitraum:w.zeitraum,gefordert_cent:Number(w.gefordert)});
  async function vonHand(u,mehr,satz=''){
    const x=mehr.lesung;if(satz)melde(satz,true);const w=await o.formular('Rechnung eintragen',FELDER({art:x?.art==='schluss'?'schluss':'abschlag',nr:naechste(u,x),nummer:x?.nummer,datum:x?.datum,zeitraum:x?.zeitraum},Number(u.rechnungen.abgerechnet)||0),{knopf:'Eintragen',pruefe:PRUEFE});
    if(!w)return;await tu(async()=>ablegen(u,await o.zeileFuer(u),{...ausFeldern(w),datei_id:mehr.datei_id||null,lesung:x||null}));
  }

  /* ---------- Zeigen ---------- */
  async function zeige(zeile,einheit){
    const wechsel=r?.id!==zeile.id;r=zeile;e=einheit;
    if(wechsel){
      const mein=++blatt;lesung=null;l=[];pr=JSON.parse(JSON.stringify(zeile.pruefung||{}));pr.korrektur??={};pr.ok??={};
      root.innerHTML='<div class="kv-seite kv-eine">'+o.zurueck(o.einheitName(e),{einheit:e.id})+'<h1 tabindex="-1"></h1><div class="kv-pruefen"><div class="kv-blatt" data-blatt aria-label="Die Rechnung der Firma"><p class="kv-leise" style="padding:18px">Die Rechnung wird geholt …</p></div><div data-pruefung></div></div></div>';seite();
      const {data}=await sb.from('office_rechnungen').select('lesung').eq('id',r.id).maybeSingle();if(mein!==blatt)return;lesung=data?.lesung||null;seite();await zeigeBlatt(mein);
    }else{if(!offen){pr=JSON.parse(JSON.stringify(zeile.pruefung||{}));pr.korrektur??={};pr.ok??={}}seite();marken()}
  }
  async function zeigeBlatt(mein){
    const wo=$('[data-blatt]');if(!wo)return;if(!r.datei_id)return keinBlatt(wo,'Zu dieser Rechnung liegt keine Datei.');
    let f;try{f=await D.laden(sb,r.datei_id)}catch(x){return mein===blatt&&keinBlatt(wo,/liegt nicht mehr/.test(x?.message)?'Die Datei liegt nicht mehr im Desktop.':'Die Datei ließ sich nicht laden.')}if(mein!==blatt)return;
    if(/\.xml$/i.test(f.name))return keinBlatt(wo,'Eine E-Rechnung ohne Blatt. Übernommen ist, was die Firma schreibt.');
    try{
      if(!/\.pdf$/i.test(f.name)){const [c]=await bilder(f.blob);if(mein!==blatt)return;wo.replaceChildren(figur(c,1));return}
      const pdf=await D.oeffne(f.blob);
      try{for(let k=1;k<=Math.min(pdf.seiten,SEITEN_TEXT);k++){const t=await pdf.texte(k),c=await pdf.bild(k,1700);if(mein!==blatt)return;l.push(...RE.zeilen(t.texte,k));const g=figur(c,k);g.dataset.b=t.breite;g.dataset.h=t.hoehe;if(k===1)wo.replaceChildren(g);else wo.append(g);marken()}
        if(pdf.seiten>SEITEN_TEXT)wo.insertAdjacentHTML('beforeend','<p class="kv-leise" style="padding:14px">und '+(pdf.seiten-SEITEN_TEXT)+' weitere Seiten in der Datei</p>')}finally{pdf.schliesse()}
    }catch(x){console.warn('Blatt',x?.message);if(mein===blatt)keinBlatt(wo,'Die Datei ließ sich nicht darstellen.')}
  }
  const figur=(c,k)=>{const f=document.createElement('figure');f.dataset.seite=k;c.setAttribute('role','img');c.setAttribute('aria-label','Seite '+k+' der Rechnung');f.append(c);return f};
  // Ohne Blatt: die gelesenen Positionen, damit sich trotzdem etwas vergleichen lässt
  function keinBlatt(wo,satz){
    wo.innerHTML='<div style="padding:18px 20px"><p class="kv-leise" style="margin:0">'+esc(satz)+'</p>'+(lesung?.positionen.length?'<table class="kv-tabelle" style="margin-top:12px"><thead><tr><th>Leistung</th><th>Menge</th><th>Betrag</th></tr></thead><tbody>'+lesung.positionen.map(p=>'<tr><td>'+esc([p.oz,p.text].filter(Boolean).join(' '))+'</td><td>'+esc(p.menge?RE.deZahl(p.menge)+' '+p.einheit:'')+'</td><td>'+(p.betrag===null?'':esc(euro(p.betrag)))+'</td></tr>').join('')+'</tbody></table>':'')+'</div>';
  }
  function marken(){
    root.querySelectorAll('.kv-marke').forEach(m=>m.remove());if(!lesung||!l.length)return;
    for(const m of RE.marken(lesung,l,befunde().filter(b=>!pr.ok[b.text]&&!korrigiert(b)))){const f=$('[data-blatt] figure[data-seite="'+m.s+'"]');if(!f?.dataset.b)continue;const b=Number(f.dataset.b),h=Number(f.dataset.h),q=document.createElement('span');q.className='kv-marke'+(m.art==='frage'?' frage':'');if(m.position!==undefined)q.dataset.position=m.position;
      q.style.cssText='left:'+(m.x/b*100-.5)+'%;top:'+(m.y/h*100)+'%;width:'+(m.b/b*100+1)+'%;height:'+(m.h/h*100)+'%';f.append(q)}
  }

  /* ---------- Was die Prüfung sagt ---------- */
  const vorige=()=>{const z=e.rechnungen.zeilen,i=z.findIndex(q=>q.r.id===r.id);return z.slice(0,i).filter(q=>q.zaehlt)};
  // Das LV mit den Preisen der Firma und der Nachlass, der dazu vereinbart ist
  const auftragsLv=()=>{const leer={positionen:[],nachlass:null},v=e.vergabe&&o.vergabe(e.vergabe.id)?.state;if(!v?.lv)return leer;try{const an=(v.angebote||[]).map(a=>a.gaeb),ps=an.length?P.preisspiegel(v.lv,an):null,j=ps?(v.angebote||[]).findIndex(a=>s(a.datei)&&a.datei===v.vergabe?.vorschlagDatei):-1;if(!ps||j<0||!ps.bieter[j].vollstaendig)return leer;
    const x=V.auftragssumme(ps,j);return {positionen:RE.vertragAus(V.auftragsLv(v.lv,ps,j)),nachlass:x.abzugCent>0n?{prozent:x.prozent,cent:Number(x.abzugCent)}:null}}catch(x){console.warn('Auftrag',x?.message);return leer}};
  // Was das Office zur Menge weiß: dieselbe Leistung in der Kostenberechnung, am liebsten aus dem Modell
  function menge(p){
    const w=t=>s(t).toLocaleLowerCase('de').replace(/[^a-zäöüß0-9]+/g,' ').trim().split(' ').filter(q=>q.length>3),a=w(p.text);let best=null;
    for(const q of e.positionen){const k=q.c?.p;if(!k||k.modus==='betrag'||s(k.einheit||'m²')!==p.einheit||p.kg&&q.kg!==p.kg)continue;const b=w(s(k.titel)+' '+s(k.bauteiltyp)),n=a.filter(x=>b.some(y=>y.startsWith(x.slice(0,6))||x.startsWith(y.slice(0,6)))).length;if(n&&(!best||n>best.n))best={n,k,q}}
    const m=best&&R.dezimal(best.k.menge);if(!m)return null;const aus=best.k.mengenquelle?.art==='archicad';return {menge:m,einheit:p.einheit,wo:aus?'Im Modell':'In der Kostenberechnung',position:aus&&o.modell()?best.q.id:''};
  }
  let gemerkt=null;
  function befunde(){
    const v=vorige(),vor=v.length?Number(v.at(-1).leistung):0,schluessel=[r.id,r.art,r.stand,r.gefordert_cent,vor,e.auftragNetto,!!lesung,lesung?.kumuliert,o.nachtraege().length,e.auftrag?.server_revision,JSON.stringify(pr.korrektur)].join('|');if(gemerkt?.schluessel===schluessel)return gemerkt.l;
    const p=o.projekt(),lv=lesung?auftragsLv():null,bed=KV.bedingungen(e.auftrag?.bedingungen),bez=v.reduce((n,z)=>n+Number(z.r.bezahlt_cent??z.r.zahlbar_cent??0),0),out=lesung?RE.pruefe({lesung,auftrag:{firma:s(e.auftrag?.firma),titel:e.titel,cent:e.auftragNetto===null?null:Number(e.auftragNetto),nachlass:lv.nachlass,ust:bed.ust,skonto:bed.skonto},projekt:{name:p.name,nummer:p.number,adresse:p.adresse},vertrag:lv.positionen,
      nachtraege:e.nachtraege.map(n=>({nr:n.n.nr,titel:n.n.titel,stand:n.n.stand,cent:n.ohneBetrag?null:Number(n.cent)})),vor,gezahlt:bez||null,andere:e.rechnungen.zeilen.filter(z=>z.r.id!==r.id&&z.r.stand!=='zurueck').map(z=>s(z.r.nummer)).filter(Boolean),menge}):[];
    if(!lesung&&e.auftragNetto!==null&&Number(r.gefordert_cent)>Number(e.auftragNetto))out.push({key:'auftrag',art:'frage',text:'Bis heute '+euro(r.gefordert_cent)+' abgerechnet, beauftragt sind '+L.euro(e.auftragNetto)});
    const u=v.find(z=>z.r.stand==='offen');if(u)out.unshift({key:'reihe',art:'frage',fest:true,text:name(u.r)+' ist noch nicht geprüft',dazu:'Diese Rechnung baut auf ihr auf. Bitte zuerst dort weitermachen.'});
    if(v.length&&Number(r.gefordert_cent)<vor&&!out.some(b=>b.neu))out.push({key:'weniger',art:'frage',neu:true,text:'Bis heute sind '+euro(r.gefordert_cent)+' abgerechnet, geprüft waren schon '+euro(vor)});
    if(lesung?.art==='einzel'&&r.art==='abschlag'&&!v.length)out.push({key:'einzel',art:'hinweis',text:'Eine einzelne Rechnung, kein Abschlag'});
    const vk=v.at(-1)?.r.pruefung?.kuerzungen;if(vk?.length)out.push({key:'vorher',art:'hinweis',text:'Beim '+KV.rechnungName(v.at(-1).r)+' hat das Büro gekürzt',dazu:vk.map(q=>q.text+': '+q.wie).join('; ')+'. Bitte sehen, ob es hier wieder dabei ist.'});
    const f=gefordert(),z=f===null||r.stand!=='offen'?null:rechne();
    if(z&&z.zwischen-BigInt(f)>2n){const ei=lesung.abzuege.filter(a=>a.art==='einbehalt').reduce((n,a)=>n+(a.brutto??a.netto??0),0),nimm=ei>0&&!z.einbehalt;
      out.push({key:'fordert',art:'frage',text:'Die Firma fordert '+euro(f)+', hier wären '+L.euro(z.zwischen)+' zu zahlen',dazu:nimm?'Sie zieht '+euro(ei)+' als Sicherheit ab; im Auftrag steht kein Einbehalt.':'Vielleicht fehlt hier ein Abzug, der auf der Rechnung steht.',vorschlag:nimm?{einbehalt:ei}:null})}
    gemerkt={schluessel,l:out};return out;
  }
  // Was die Firma am Ende verlangt, brutto. Nennt sie nur den Betrag mit ihrem Skonto, gilt der davor.
  const gefordert=()=>{if(!lesung)return null;const f=lesung.zahlbetrag??lesung.brutto,b=lesung.brutto;return f!==null&&b!==null&&lesung.skonto_prozent&&Math.abs(Math.round(b*(1-Number(lesung.skonto_prozent)/100))-f)<=2?b:f};
  const korrigiert=b=>b.key==='nachlass'?pr.korrektur.abzuege?.find(a=>a.art==='nachlass'):b.position!==undefined&&pr.korrektur.positionen?.[b.position];
  /* Was zu zahlen ist, mit den Korrekturen von hier; ist die Rechnung geprüft, steht es fest. */
  function rechne(){
    const v=vorige(),vor=v.length?v.at(-1).leistung:0n,ko=RE.korrekturen(lesung,pr.korrektur,Number(r.gefordert_cent)),b=KV.bedingungen(e.auftrag?.bedingungen),f=KV.fristen(r,b),fertig=r.stand!=='offen'&&r.stand!=='zurueck',leistung=fertig?big(r.geprueft_cent):pr.korrektur.leistung!==undefined&&pr.korrektur.leistung!==null?big(pr.korrektur.leistung):big(r.gefordert_cent)+BigInt(ko.cent);
    const zu=v.filter(z=>z.r.art==='abschlag').reduce((n,z)=>n+big(z.r.einbehalt_cent),0n),skontoWeg=!!f.skonto&&f.skonto<o.heute()&&!fertig,z=KV.zahlung({leistung,vor,art:r.art,bedingungen:b,auftrag:e.auftragNetto,einbehalten:zu,fest:fertig?{einbehalt:r.einbehalt_cent,skonto:r.skonto_cent}:{einbehalt:pr.korrektur.einbehalt,skonto:pr.korrektur.skonto??(skontoWeg?0:null)}});
    return {...z,leistung,vor,ko,b,f,fertig,skontoWeg};
  }
  const minus=c=>(c>0n?'−':'')+L.euro(c<0n?-c:c).replace(/ €$/,'');
  function tabelle(z){
    const zeile=(t,w,k='',klein='')=>'<tr'+(k?' class="'+k+'"':'')+'><td>'+t+(klein?' <small>'+klein+'</small>':'')+'</td><td>'+w+'</td></tr>',p=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:2}),aendern=(was,t)=>frei()?' <button type="button" class="kv-link" data-kr="'+was+'">'+t+'</button>':'';
    const laut=big(r.gefordert_cent),k=z.leistung-laut,ab=z.ko.abzuege,an=k+BigInt(ab.reduce((n,a)=>n+a.cent,0)),brutto=L.euro(z.brutto).replace(/ €$/,'');
    return '<table class="kv-rechnung"><tbody>'+zeile('Leistung bis heute',L.euro(laut).replace(/ €$/,''),'','laut Rechnung')+(an?zeile(ab.length?'Mengen und Preise':'Korrekturen',(an>0n?'+':'')+L.euro(an).replace(/ €$/,'')):'')+
      ab.map((a,i)=>zeile(esc(a.text),minus(BigInt(a.cent)),'',(a.prozent?p(a.prozent)+' %':'')+(frei()?' <button type="button" class="kv-link" data-kr="abzug-weg" data-n="'+i+'" aria-label="'+esc(a.text)+' nicht abziehen">weg</button>':''))).join('')+(z.vor?zeile('schon geprüft',minus(z.vor)):'')+(k||z.vor?zeile('Diese Rechnung, netto',L.euro(z.netto).replace(/ €$/,''),'zwischen'):'')+
      zeile('Umsatzsteuer '+p(z.b.ust)+' %',L.euro(z.ust).replace(/ €$/,''))+(z.einbehalt||z.frei||z.skonto?zeile('Rechnungsbetrag',brutto,'zwischen'):'')+(z.frei?zeile('bisheriger Einbehalt wird frei','+'+L.euro(z.frei).replace(/ €$/,'')):'')+
      (z.einbehalt||z.b.einbehalt||z.b.einbehalt_schluss&&r.art==='schluss'?zeile(r.art==='schluss'?'Einbehalt für Mängelansprüche':'Sicherheitseinbehalt',minus(z.einbehalt),'',(n=>n&&(pr.korrektur.einbehalt??null)===null?p(n)+' %':'')(r.art==='schluss'?z.b.einbehalt_schluss:z.b.einbehalt)+aendern('einbehalt','ändern')):'')+
      (z.skonto?zeile('Zahlbar bis '+deTag(z.f.faellig),L.euro(z.zwischen).replace(/ €$/,''),'zwischen')+zeile('Skonto '+p(z.b.skonto)+' %',minus(z.skonto),'','bis '+deTag(z.f.skonto)):z.skontoWeg?zeile('Skonto','–','','die Frist war am '+deTag(z.f.skonto)):'')+
      zeile('Zu zahlen',L.euro(z.zahlen),'zahlen')+'</tbody></table>';
  }
  const haken={gut:'✓',frage:'!',hinweis:'i'};
  function zeileBefund(b,i){
    const k=korrigiert(b),ok=pr.ok[b.text],p=b.position!==undefined?lesung?.positionen[b.position]:null,v=b.vorschlag,unter=[];
    if(k&&b.key==='nachlass')unter.push('<small>Abgezogen, −'+euro(k.cent)+'.</small>'+(frei()?'<p><button type="button" class="kv-link" data-kr="korrektur-weg" data-i="'+i+'">Zurücknehmen</button></p>':''));
    else if(k){const c=RE.korrekturen(lesung,{positionen:{[b.position]:k}}).cent;unter.push('<small>Korrigiert'+(k.menge?' auf '+RE.deZahl(k.menge)+' '+esc(p.einheit):k.ep?' auf '+RE.deZahl(k.ep)+' €':k.betrag===0?': wird nicht bezahlt':'')+', '+(c>0?'+':'−')+euro(Math.abs(c))+'.</small>'+(frei()?'<p><button type="button" class="kv-link" data-kr="korrektur-weg" data-i="'+i+'">Zurücknehmen</button></p>':''))}
    else if(ok)unter.push('<small>'+esc('So in Ordnung'+(ok.grund?': '+ok.grund:'')+(ok.von?' · '+(o.namen(ok.von)||'')+', '+deTag(ok.am):''))+'</small>'+(frei()?'<p><button type="button" class="kv-link" data-kr="ok-weg" data-i="'+i+'">Wieder öffnen</button></p>':''));
    else{
      if(b.dazu)unter.push('<small>'+esc(b.dazu)+'</small>');
      if(b.art==='frage'&&frei()&&!b.fest){const w=[];if(p&&v?.menge)w.push(['nimm',RE.deZahl(v.menge)+' '+esc(p.einheit)+' nehmen']);else if(p&&v?.ep)w.push(['nimm','Preis des Auftrags nehmen']);else if(p&&v?.betrag===0)w.push(['nimm','Nicht bezahlen']);else if(p&&Number.isSafeInteger(v?.betrag))w.push(['nimm',euro(v.betrag)+' nehmen']);else if(v?.nachlass)w.push(['nimm','Abziehen']);else if(v?.einbehalt)w.push(['nimm','Auch einbehalten']);else if(b.neu)w.push(['neu','Nur die neue Leistung']);if(p&&p.menge!=='')w.push(['menge','Andere Menge']);w.push(['ok','Passt so']);if(b.ziel)w.push(['haus','Am Haus zeigen']);
        unter.push('<p>'+w.map(([q,t])=>'<button type="button" class="kv-link" data-kr="'+q+'" data-i="'+i+'">'+t+'</button>').join('')+'</p>')}
    }
    if(b.key==='einzel'&&frei())unter.push('<p><button type="button" class="kv-link" data-kr="schluss">Damit ist alles abgerechnet</button></p>');
    const art=k||ok?'gut':b.art;return '<li class="'+art+'"'+(b.position!==undefined?' data-position="'+b.position+'"':'')+'><i aria-hidden="true">'+haken[art]+'</i><div>'+(art==='frage'?'<span class="kv-vh">Zu klären: </span>':'')+esc(b.text)+unter.join('')+'</div></li>';
  }
  const klaeren=()=>befunde().filter(b=>b.art==='frage'&&!pr.ok[b.text]&&!korrigiert(b));
  function seite(){
    const wo=$('[data-pruefung]');if(!wo||!r)return;const z=rechne(),st=r.stand,h=$('h1');h.textContent=name(r)+(st==='offen'?' prüfen':'');const fristen=st==='offen'||st==='geprueft'?[z.f.skonto&&z.f.skonto>=o.heute()?'mit Skonto bis '+deTag(z.f.skonto):'',(z.f.faellig<o.heute()?'war fällig am ':'fällig am ')+deTag(z.f.faellig)].filter(Boolean).join(', '):'';
    const l=befunde(),angaben=[['Rechnung',[r.nummer&&'Nr. '+r.nummer,r.datum&&'vom '+deTag(r.datum)].filter(Boolean).join(' ')||'ohne Nummer'],['Eingegangen',deTag(r.eingegangen_am)+(fristen?', '+fristen:'')],r.zeitraum?['Leistungszeitraum',r.zeitraum]:null].filter(Boolean),fordert=gefordert();
    const text=st==='geprueft'||st==='bezahlt'?'Geprüft am '+deTag(r.geprueft_am)+(r.geprueft_von?' von '+(o.namen(r.geprueft_von)||'einem früheren Mitglied'):'')+'.'+(st==='bezahlt'?' Bezahlt am '+deTag(r.bezahlt_am)+': '+euro(r.bezahlt_cent)+'.':''):st==='zurueck'?'An die Firma zurückgegeben'+(pr.zurueck?': '+pr.zurueck.replace(/[.\s]+$/,''):'')+'. Sie zählt nicht mit.':'';
    wo.innerHTML='<dl class="kv-angaben">'+angaben.map(([k,w])=>'<dt>'+k+'</dt><dd>'+esc(w)+'</dd>').join('')+'</dl>'+(frei()?'<p style="margin:-10px 0 18px;font-size:14.5px"><button type="button" class="kv-link" data-kr="angaben">Angaben ändern</button></p>':'')+(text?'<p style="margin:0 0 18px;font-weight:600">'+esc(text)+'</p>':'')+
      (l.length?'<ul class="kv-befunde">'+l.map(zeileBefund).join('')+'</ul>':!lesung?'<p class="kv-leise" style="margin:0">'+(r.datei_id&&frei()?'Diese Rechnung ist noch nicht gelesen. <button type="button" class="kv-link" data-kr="lesen">Jetzt lesen</button>':'Von Hand eingetragen.')+'</p>':'')+(st==='zurueck'?'':tabelle(z))+
      (frei()?'<p class="kv-leise klein" style="margin:8px 0 0">'+(fordert!==null&&BigInt(fordert)!==z.zahlen?'Die Firma fordert '+euro(fordert)+'. ':'')+'<button type="button" class="kv-link" data-kr="abzug">Abzug eintragen</button></p>':'')+
      (frei()?'<label class="tf-feld" style="margin-top:20px"><span>Vermerk für die Bauherrschaft</span><textarea class="pb-input" data-vermerk rows="2" maxlength="1200" style="width:100%">'+esc(pr.vermerk||'')+'</textarea></label>':pr.vermerk?'<p style="margin:16px 0 0"><small class="kv-leise">Vermerk: '+esc(pr.vermerk)+'</small></p>':'')+
      (o.darf()?'<div class="kv-knoepfe">'+(st==='offen'?'<button type="button" class="btn btn-primary" data-kr="freigeben">Geprüft, an die Bauherrschaft</button><button type="button" class="btn" data-kr="zurueck">Zurück an die Firma</button><button type="button" class="kv-link" data-kr="loeschen" style="justify-self:center">Rechnung löschen</button>':
        st==='geprueft'?'<button type="button" class="btn btn-primary" data-kr="senden">An die Bauherrschaft senden</button><button type="button" class="btn" data-kr="bezahlt">Bezahlt</button><button type="button" class="btn btn-quiet" data-kr="pdf">Prüfvermerk als PDF</button><button type="button" class="kv-link" data-kr="oeffnen" style="justify-self:center">Prüfung zurücknehmen</button>':
        st==='bezahlt'?'<button type="button" class="btn" data-kr="pdf">Prüfvermerk als PDF</button><button type="button" class="kv-link" data-kr="nicht-bezahlt" style="justify-self:center">Zahlung zurücknehmen</button>':'<button type="button" class="btn" data-kr="oeffnen">Doch prüfen</button><button type="button" class="kv-link" data-kr="loeschen" style="justify-self:center">Rechnung löschen</button>')+'</div>':'');
    void window.TBA_VORSCHRIFTEN_BLATT?.verlinke?.(wo);
  }

  /* ---------- Ändern ---------- */
  // Korrekturen und Vermerk werden gleich gespeichert; nacheinander, damit jede auf der vorigen aufbaut.
  function merke(){offen=true;clearTimeout(uhr);uhr=setTimeout(()=>void sichern(),700)}
  let wartet=Promise.resolve();
  const sichern=()=>{clearTimeout(uhr);if(!offen)return wartet;const id=r?.id,neu=JSON.parse(JSON.stringify(pr)),mein=r;return wartet=wartet.then(async()=>{if(!mein||mein.id!==id)return;offen=false;const q=await tu(()=>o.schreibe('office_rechnungen',mein,{pruefung:neu}));if(q)Object.assign(mein,{server_revision:q.server_revision,pruefung:neu})})};
  const geaendert=()=>{merke();seite();marken()};
  // «Braucht Sie» nennt eine Rechnung, solange sie wartet (projekt-check-kern.js, rechnungenWarten); mit einem neuen Stand ist die Karte erledigt.
  const frageZu=id=>sb.from('office_projekt_fragen').update({status:'erledigt',antwort_quelle:'system'}).eq('project_id',o.PROJEKT).like('schluessel','rechnung:'+id+':%').eq('status','offen').then(()=>{},()=>{});
  async function stand(neu){await sichern();return tu(async()=>{const id=r.id,q=await o.schreibe('office_rechnungen',r,neu);if(!q)return null;void frageZu(id);await o.frisch();return q})}
  // Was an Mengen und Preisen geändert ist, in Worten: für den Prüfvermerk und für die nächste Rechnung
  const kuerzungen=()=>[...RE.korrekturen(lesung,pr.korrektur).je].filter(([,c])=>c).map(([i,c])=>{const q=lesung.positionen[i],k=pr.korrektur.positionen[i];return {text:[q.oz,q.text].filter(Boolean).join(' '),wie:k.menge?RE.deZahl(k.menge)+' '+q.einheit+' statt '+RE.deZahl(q.menge)+' '+q.einheit:k.ep?RE.deZahl(k.ep)+' € statt '+RE.deZahl(q.ep)+' € je Einheit':k.betrag===0?'nicht anerkannt':euro(k.betrag)+' statt '+euro(q.betrag),cent:c}});
  async function vermerk(){
    const z=rechne(),p=o.projekt(),bytes=BL.vermerk({projekt:p,einheit:o.einheitName(e),firma:s(e.auftrag?.firma),rechnung:r,name:name(r),zahlung:z,korrekturen:r.pruefung?.kuerzungen?.length||z.ko.abzuege.length?[...(r.pruefung?.kuerzungen||[]),...z.ko.abzuege.map(a=>({text:a.text,wie:a.prozent?RE.deZahl(a.prozent)+' %':'',cent:-a.cent}))]:[],vermerk:s(pr.vermerk),wer:o.namen(r.geprueft_von),am:s(r.geprueft_am).slice(0,10)});
    return new File([bytes],'Prüfvermerk '+[e.nr,e.titel,name(r)].filter(Boolean).join(' ').replace(/[/\\:]+/g,' ')+'.pdf',{type:'application/pdf'});
  }
  async function vermerkAblegen(){
    const f=await vermerk(),ordner=await D.ordner(sb,o.PROJEKT,['Rechnungen',ordnerName(e)]),q=await D.erzeugtes({sb,ich:o.ich(),projekt:o.PROJEKT,ordnerId:ordner,blob:f,name:f.name,meta:{pruefvermerk:r.id}});const w=await o.schreibe('office_rechnungen',r,{vermerk_id:q.id});if(w)Object.assign(r,{vermerk_id:q.id,server_revision:w.server_revision});return q.id;
  }
  async function senden(){
    if(!await insTeam())return;const id=r.vermerk_id||await tu(vermerkAblegen);if(!id)return;const dateien=[id,r.datei_id].filter(Boolean),titel='Rechnungsprüfung '+o.einheitName(e)+', '+name(r);o.hin('austausch','./austausch.html?'+new URLSearchParams({projekt:o.PROJEKT,dateien:dateien.join(','),titel}),{dateien,titel});
  }
  async function freigeben(){
    const f=klaeren(),z=rechne();if(f.some(b=>b.fest))return melde(f.find(b=>b.fest).text+'.',true);
    if(!await FE.ja(z.zahlen<0n?'Prüfung festhalten?':euro(z.zahlen)+' zur Zahlung freigeben?',{text:(f.length?(f.length===1?'Noch zu klären: ':f.length+' Punkte sind noch zu klären: ')+f.map(b=>b.text).join('; ')+'.\n\n':'')+'Mit Ihrem Namen und dem Tag von heute. Danach entsteht der Prüfvermerk für die Bauherrschaft.',knopf:f.length?'Trotzdem freigeben':'Geprüft'}))return;
    const kg=RE.jeKostengruppe(lesung,pr.korrektur,auftragsLv().positionen),ku=kuerzungen();if(kg)pr.kg=kg;else delete pr.kg;if(ku.length)pr.kuerzungen=ku;else delete pr.kuerzungen;offen=true;
    if(!await stand({stand:'geprueft',geprueft_cent:Number(z.leistung),einbehalt_cent:Number(z.einbehalt),skonto_cent:Number(z.skonto),zahlbar_cent:Number(z.zahlen)}))return;
    if(await insTeam())await tu(vermerkAblegen);seite();melde('Geprüft. Der Prüfvermerk liegt im Desktop unter «Rechnungen».');
  }
  async function bezahlt(){
    const w=await o.formular('Bezahlt',[{k:'am',name:'Bezahlt am',art:'tag',wert:o.heute(),breite:'halb',pflicht:true},{k:'cent',name:'Betrag, brutto',art:'geld',wert:r.zahlbar_cent,breite:'halb',pflicht:true}],{pruefe:w=>w.am>o.heute()?['Dieser Tag kommt erst noch.','am']:null});if(w&&await stand({stand:'bezahlt',bezahlt_am:w.am,bezahlt_cent:Number(w.cent)}))melde('Als bezahlt eingetragen.');
  }
  root.addEventListener('input',q=>{if(q.target.matches('[data-vermerk]')&&r){pr.vermerk=q.target.value;merke()}});
  root.addEventListener('focusin',q=>zeigMir(q.target));root.addEventListener('pointerover',q=>zeigMir(q.target));
  function zeigMir(t){const p=t.closest?.('.kv-befunde [data-position]')?.dataset.position;root.querySelectorAll('.kv-marke.hier').forEach(m=>{if(m.dataset.position!==p)m.classList.remove('hier')});if(p!==undefined)$('.kv-marke[data-position="'+p+'"]')?.classList.add('hier')}
  root.addEventListener('click',async q=>{
    const b=q.target.closest('[data-kr]');if(!b||!r)return;const f=b.dataset.i!==undefined?befunde()[Number(b.dataset.i)]:null,p=f?.position!==undefined?lesung?.positionen[f.position]:null,setze=k=>{pr.korrektur.positionen={...pr.korrektur.positionen,[f.position]:k};geaendert()};
    switch(b.dataset.kr){
      case 'nimm':if(f.vorschlag.nachlass){pr.korrektur.abzuege=[...(pr.korrektur.abzuege||[]),{art:'nachlass',text:f.vorschlag.text,cent:f.vorschlag.nachlass}];return geaendert()}if(f.vorschlag.einbehalt){pr.korrektur.einbehalt=f.vorschlag.einbehalt;return geaendert()}return setze(f.vorschlag.menge?{menge:s(f.vorschlag.menge)}:f.vorschlag.ep?{ep:s(f.vorschlag.ep)}:{betrag:f.vorschlag.betrag});
      case 'menge':{const t=await FE.eingabe('Geprüfte Menge',{label:s(p.text||p.oz)+', auf der Rechnung '+RE.deZahl(p.menge)+' '+p.einheit,wert:f.vorschlag?.menge?RE.deZahl(f.vorschlag.menge):RE.deZahl(p.menge),knopf:'Übernehmen',pruefe:t=>{const w=R.rechne(t,3);return !w||w.fehler?'Das ist keine Menge.':''}});if(t)setze({menge:R.rechne(t,3).wert});return}
      case 'korrektur-weg':if(f.key==='nachlass')pr.korrektur.abzuege=pr.korrektur.abzuege.filter(a=>a.art!=='nachlass');else delete pr.korrektur.positionen[f.position];return geaendert();case 'ok-weg':delete pr.ok[f.text];return geaendert();
      case 'ok':{const t=await FE.eingabe('Warum passt es?',{label:f.text,leer:'',max:300,knopf:'Passt so',platz:'zum Beispiel: Aufmaß vom 26.04. liegt vor'});if(t!==null){pr.ok={...pr.ok,[f.text]:{von:o.ich(),am:o.heute(),grund:t}};geaendert()}return}
      case 'abzug':{const w=await o.formular('Abzug',[{k:'text',name:'Wofür',max:120,pflicht:true,dazu:'zum Beispiel: Baustrom und Bauwasser'},{k:'wert',name:'Betrag netto, oder in Prozent der Leistung',max:40,pflicht:true,dazu:'Er gilt auch für die nächsten Rechnungen, denn jede nennt die Leistung bis heute.'}],{knopf:'Abziehen',pruefe:w=>abzugAus(w.wert)?null:['Bitte einen Betrag oder Prozent, zum Beispiel 1.430 oder 0,5 %.','wert']});
        if(w){pr.korrektur.abzuege=[...(pr.korrektur.abzuege||[]),{text:w.text,...abzugAus(w.wert)}];geaendert()}return}
      case 'abzug-weg':pr.korrektur.abzuege=pr.korrektur.abzuege.filter((_,i)=>i!==Number(b.dataset.n));return geaendert();
      case 'neu':await stand({gefordert_cent:Number(vorige().at(-1)?.leistung||0)+Number(r.gefordert_cent),...(lesung?{lesung:lesung={...lesung,kumuliert:false}}:{})});return;
      case 'schluss':await stand({art:'schluss',nr:1});return;
      case 'haus':return o.hin('modell','./modell.html?projekt='+encodeURIComponent(o.PROJEKT)+'#position='+encodeURIComponent(f.ziel),{position:f.ziel});
      case 'einbehalt':{const w=await o.formular('Sicherheitseinbehalt',[{k:'cent',name:'Betrag, brutto',art:'geld',wert:rechne().einbehalt,dazu:'leer: wie im Vertrag'}]);if(w){if(w.cent===null)delete pr.korrektur.einbehalt;else pr.korrektur.einbehalt=Number(w.cent);geaendert()}return}
      case 'angaben':{const w=await o.formular('Angaben zur Rechnung',FELDER(r,Number(vorige().at(-1)?.leistung||0)),{pruefe:PRUEFE});if(w)await stand(ausFeldern(w));return}
      case 'lesen':return void lesenNoch();case 'freigeben':return void freigeben();case 'senden':return void senden();case 'bezahlt':return void bezahlt();case 'pdf':return void tu(async()=>{const d=await vermerk();D.herunter(d,d.name)});
      case 'zurueck':{const t=await FE.eingabe('Zurück an die Firma?',{label:'Was fehlt oder nicht stimmt',leer:'',max:400,knopf:'Zurückgeben',platz:'zum Beispiel: Das Aufmaß fehlt.'});if(t===null)return;pr.zurueck=t;offen=true;if(await stand({stand:'zurueck'}))melde('Zurückgegeben. Die berichtigte Rechnung kommt als neue dazu.');return}
      case 'oeffnen':if(await stand({stand:'offen'}))melde('Wieder offen.');return;case 'nicht-bezahlt':await stand({stand:'geprueft'});return;
      case 'loeschen':if(!await FE.ja('Diese Rechnung löschen?',{text:'Die Datei bleibt im Desktop des Projekts.',knopf:'Löschen',gefahr:true}))return;{const u=e.id;await tu(async()=>{clearTimeout(uhr);offen=false;muss(await sb.from('office_rechnungen').delete().eq('id',r.id));void frageZu(r.id);weg();await o.frisch();o.gehe({einheit:u},{statt:true})})}
    }
  });
  async function lesenNoch(){
    liest++;melde('Die Rechnung wird gelesen …');try{const f=await D.laden(sb,r.datei_id),x=await lies(new File([f.blob],f.name,{type:f.mime_type}),r.auftrag_id);if(await o.schreibe('office_rechnungen',r,{lesung:x})){blatt++;const id=r.id;r=null;await o.frisch();o.gehe({rechnung:id},{statt:true});melde('')}}catch(x){console.warn('Rechnung',x?.message);melde(OHNE_LESUNG,true)}finally{liest--}
  }
  return {zeige,weg,neu,ausstehend:()=>offen,sichern,arbeitet:()=>liest>0,zuEnde:async()=>{while(liest)await new Promise(f=>setTimeout(f,300));await sichern()}};
}
window.TBA_RECHNUNG_SEITE=Object.freeze({einrichten});
})();
