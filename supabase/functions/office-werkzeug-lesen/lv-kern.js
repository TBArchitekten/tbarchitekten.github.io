/*
 * TBA Office · Leistungsverzeichnis (LPH 6 b bis f): Kern des LV-Werkzeugs (19.12.2026, Claude; Gari: «Empieza a
 * construir todo lo que propones para el LPH6 y LPH7. Como Tools»).
 *  - Modell (Schema tba.office.lv.v1): Titel (bereiche, bis zwei Ebenen) mit Positionen: Ordnungszahl (OZ), Kurztext,
 *    Langtext, Menge, Einheit, Art (normal; bedarf = Bedarfsposition ohne Gesamtbetrag; pauschal), Einheitspreis des
 *    Büros (bepreistes LV) mit Herkunft und Kostengruppe nach DIN 276 für die Kostenkontrolle.
 *  - pruefen: OZ, Mengen, Einheiten, Texte; nummerieren: OZ in Zehnerschritten.
 *  - rechne: Gesamtbeträge je Position, Titel und LV in Cent (BigInt); Gesamtbetrag = Menge × Einheitspreis,
 *    kaufmännisch auf Cent gerundet; Bedarfspositionen zählen nicht zur Summe.
 *  - Grund- und Wahlpositionen (23.12.2026): p.wahl={g,n} sind die Gruppe und die Nummer der Ausführung, 0 die Grundposition (GAEB:
 *    Zuordnungszahl, ALNGroupNo und ALNSerNo). Zur Summe zählt je Gruppe eine: die Grundposition, bis lv.wahl[g] eine andere nennt.
 *  - kostenkontrolle: das bepreiste LV je Kostengruppe gegen die Vorgaben der Kostenberechnung.
 *  - GAEB DA XML 3.3 (Namensraum …/DA8x/3.3): schreiben als X81 (Leistungsbeschreibung), X83 (Angebotsaufforderung,
 *    ohne Preise), X84 (Angebot; für Prüfungen und Beispiele) und X86 (Auftragserteilung: LV mit Texten und den Preisen
 *    des Auftrags, Auftraggeber und Auftragnehmer) und lesen (X81 bis X86): Titel, Positionen, Mengen,
 *    Einheitspreise, Gesamtbeträge, Summen (auch ein Nachlass im Angebot) und Bieter. Eigener kleiner XML-Leser, damit
 *    Browser und Tests gleich lesen; eine DOCTYPE-Deklaration wird abgelehnt.
 * Rein und deterministisch, ohne Netz und ohne DOM.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TBA_LV=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
  'use strict';
  const SCHEMA='tba.office.lv.v1';
  const ARTEN=Object.freeze(['normal','bedarf','pauschal']);
  const EINHEITEN=Object.freeze(['St','m','m²','m³','kg','t','psch','h']);
  const GRENZEN=Object.freeze({bereiche:200,positionen:3000,kurztext:70,langtext:20000});
  const clone=x=>JSON.parse(JSON.stringify(x));

  // ---------- Zahlen ----------
  // Wie kosten-rechnen.js: kanonischer Text mit Punkt («1234.56»); ein Komma heißt deutsche Schreibweise.
  function dezimal(wert){
    if(wert===null||wert===undefined)return null;
    if(typeof wert==='number')return Number.isFinite(wert)?kanonisch(String(wert)):undefined;
    let s=String(wert).replace(/[\s\u00a0\u202f€]/g,'');
    if(s==='')return null;
    if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
    else if((s.match(/\./g)||[]).length>1)s=s.replace(/\./g,'');
    if(/^-?\./.test(s))s=s.replace('.','0.');
    if(!/^-?\d+(\.\d+)?$/.test(s))return undefined;
    return kanonisch(s);
  }
  function kanonisch(s){
    const neg=s.startsWith('-');if(neg)s=s.slice(1);
    let [ganz,teil='']=s.split('.');
    ganz=ganz.replace(/^0+(?=\d)/,'');teil=teil.replace(/0+$/,'');
    const out=teil?ganz+'.'+teil:ganz;
    return neg&&out!=='0'?'-'+out:out;
  }
  // Kanonischer Text → BigInt mit «stellen» Nachkommastellen, kaufmännisch gerundet.
  function skaliert(text,stellen){
    if(text===null||text===undefined)return null;
    const s=String(text),neg=s.startsWith('-'),t=neg?s.slice(1):s;
    const [ganz,teil='']=t.split('.');
    const z=(teil+'0'.repeat(stellen+1)).slice(0,stellen+1);
    let v=BigInt(ganz||'0')*10n**BigInt(stellen)+BigInt(z.slice(0,stellen)||'0');
    if(Number(z[stellen])>=5)v+=1n;
    return neg?-v:v;
  }
  function teile(a,b){const neg=(a<0n)!==(b<0n),x=a<0n?-a:a,y=b<0n?-b:b,q=(x*2n+y)/(2n*y);return neg?-q:q}
  const mengeTausendstel=t=>skaliert(t,3),centAus=t=>skaliert(t,2);
  // Gesamtbetrag in Cent: Menge (Tausendstel) × Einheitspreis (Cent) / 1000, kaufmännisch gerundet.
  const gesamt=(mengeT,epCent)=>teile(mengeT*epCent,1000n);
  function text(betrag,stellen=2){
    if(betrag===null||betrag===undefined)return '';
    const neg=betrag<0n,x=neg?-betrag:betrag,basis=10n**BigInt(stellen);
    return (neg?'-':'')+(x/basis)+(stellen?'.'+String(x%basis).padStart(stellen,'0'):'');
  }
  function euro(cent){
    if(cent===null||cent===undefined)return '';
    const neg=cent<0n,x=neg?-cent:cent;
    const ganz=String(x/100n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
    return (neg?'−':'')+ganz+','+String(x%100n).padStart(2,'0')+' €';
  }

  // ---------- Struktur ----------
  function* alleBereiche(bereiche,pfad=[]){
    for(const b of bereiche||[]){const p=[...pfad,b];yield {bereich:b,pfad:p};yield* alleBereiche(b.bereiche,p)}
  }
  function* allePositionen(state){
    for(const {bereich,pfad} of alleBereiche(state?.bereiche))
      for(const p of bereich.positionen||[])yield {position:p,bereich,pfad,oz:[...pfad.map(b=>b.oz),p.oz].join('.')};
  }
  const stufen=state=>{const s=state?.gliederung?.stufen;return Array.isArray(s)&&s.length?s:[2]};
  const positionsStellen=state=>Number(state?.gliederung?.position)||4;

  // ---------- Grund- und Wahlpositionen ----------
  const wahlVon=p=>{const g=p?.wahl?.g,n=p?.wahl?.n;return Number.isInteger(g)&&g>=0&&g<=999&&Number.isInteger(n)&&n>=0&&n<=9?{g,n}:null};
  // → Map Gruppe → {g, gewaehlt (Nummer der Ausführung, die zählt), varianten:[{n,id,oz,position}] nach Nummer}
  function wahlgruppen(state){
    const m=new Map();
    for(const {position:p,oz} of allePositionen(state)){const w=wahlVon(p);if(!w)continue;if(!m.has(w.g))m.set(w.g,{g:w.g,gewaehlt:0,varianten:[]});m.get(w.g).varianten.push({n:w.n,id:p.id,oz,position:p})}
    for(const x of m.values()){x.varianten.sort((a,b)=>a.n-b.n);const n=Number(state?.wahl?.[x.g]??0);x.gewaehlt=x.varianten.some(v=>v.n===n)?n:x.varianten[0].n}
    return m;
  }
  // Ob eine Position zur Summe zählt: keine Bedarfsposition und, wenn sie Grund- oder Wahlposition ist, die gewählte ihrer Gruppe.
  function zaehlt(state){const g=wahlgruppen(state);return p=>{if((p?.art||'normal')==='bedarf')return false;const w=wahlVon(p);return !w||g.get(w.g)?.gewaehlt===w.n}}

  function leer({titel='Leistungsverzeichnis',ve='',gewerke=[]}={}){
    return {schema:SCHEMA,titel,ve,gewerke,stand:'',waehrung:'EUR',ustProzent:'19',gliederung:{stufen:[2],position:4},
      vorbemerkungen:'',bereiche:[]};
  }

  // OZ in Zehnerschritten (Positionen) und fortlaufend (Titel), mit führenden Nullen nach der Gliederung.
  function nummerieren(state,{schritt=10}={}){
    const st=clone(state),s=stufen(st),ps=positionsStellen(st);
    const geh=(liste,tiefe)=>{
      (liste||[]).forEach((b,i)=>{
        b.oz=String(i+1).padStart(s[Math.min(tiefe,s.length-1)],'0');
        (b.positionen||[]).forEach((p,j)=>{p.oz=String((j+1)*schritt).padStart(ps,'0')});
        geh(b.bereiche,tiefe+1);
      });
    };
    geh(st.bereiche,0);
    return st;
  }

  function pruefen(state){
    const out=[];
    const fehler=(art,text,id='')=>out.push({art,schwere:'fehler',text,id});
    const hinweis=(art,text,id='')=>out.push({art,schwere:'hinweis',text,id});
    if(state?.schema!==SCHEMA)fehler('schema','Unbekanntes Format des Leistungsverzeichnisses.');
    const s=stufen(state),ps=positionsStellen(state);
    let nb=0,np=0;const ozs=new Set(),ids=new Set();
    for(const {bereich,pfad} of alleBereiche(state?.bereiche)){
      nb++;
      if(pfad.length>s.length)fehler('gliederung','Titel «'+(bereich.titel||'')+'» ist tiefer gegliedert als vorgesehen.',bereich.id);
      const laenge=s[Math.min(pfad.length-1,s.length-1)];
      if(!new RegExp('^\\d{'+laenge+'}$').test(String(bereich.oz||'')))fehler('oz','Titel «'+(bereich.titel||'')+'»: OZ «'+(bereich.oz||'')+'» hat nicht '+laenge+' Ziffern.',bereich.id);
      if(!String(bereich.titel||'').trim())fehler('titel','Ein Titel hat keine Bezeichnung.',bereich.id);
      if((bereich.positionen||[]).length&&(bereich.bereiche||[]).length)fehler('gliederung','Titel «'+bereich.titel+'» hat zugleich Untertitel und Positionen.',bereich.id);
    }
    for(const {position:p,oz} of allePositionen(state)){
      np++;
      const name='Position '+oz+(p.kurztext?' «'+p.kurztext+'»':'');
      if(ids.has(p.id))fehler('id',name+': doppelte Kennung.',p.id);ids.add(p.id);
      if(!new RegExp('^\\d{'+ps+'}$').test(String(p.oz||'')))fehler('oz',name+': OZ hat nicht '+ps+' Ziffern.',p.id);
      if(ozs.has(oz))fehler('oz','OZ '+oz+' kommt doppelt vor.',p.id);ozs.add(oz);
      if(!String(p.kurztext||'').trim())fehler('text',name+': Kurztext fehlt.',p.id);
      else if(String(p.kurztext).length>GRENZEN.kurztext)hinweis('text',name+': Kurztext länger als '+GRENZEN.kurztext+' Zeichen; manche Programme kürzen ihn.',p.id);
      if(String(p.langtext||'').length>GRENZEN.langtext)fehler('text',name+': Langtext zu lang.',p.id);
      if(!ARTEN.includes(p.art||'normal'))fehler('art',name+': unbekannte Art «'+p.art+'».',p.id);
      const m=dezimal(p.menge);
      if(m===undefined||m===null)fehler('menge',name+': Menge fehlt oder ist ungültig.',p.id);
      else if(m.startsWith('-')||m==='0')fehler('menge',name+': Menge muss größer als null sein.',p.id);
      else if((m.split('.')[1]||'').length>3)hinweis('menge',name+': Menge hat mehr als drei Nachkommastellen; gerechnet wird mit drei.',p.id);
      if(!String(p.einheit||'').trim())fehler('einheit',name+': Einheit fehlt.',p.id);
      else if(String(p.einheit).length>4)fehler('einheit',name+': Einheit «'+p.einheit+'» ist länger als vier Zeichen (GAEB).',p.id);
      if(p.art==='pauschal'&&String(p.einheit)!=='psch')hinweis('einheit',name+': Pauschalposition mit Einheit «'+p.einheit+'» statt «psch».',p.id);
      if(p.ep!==undefined&&p.ep!==null&&p.ep!==''){
        const e=dezimal(p.ep);
        if(e===undefined)fehler('preis',name+': Einheitspreis ungültig.',p.id);
        else if(e.startsWith('-'))hinweis('preis',name+': negativer Einheitspreis.',p.id);
      }
      if(p.wahl&&!wahlVon(p))fehler('wahl',name+': Grund- oder Wahlposition ohne gültige Gruppe.',p.id);
      if(p.kg&&!/^[1-8]\d\d$/.test(String(p.kg)))fehler('kg',name+': Kostengruppe «'+p.kg+'» ist keine DIN-276-Gruppe.',p.id);
    }
    for(const x of wahlgruppen(state).values()){
      const v=x.varianten,erste=v[0];
      if(new Set(v.map(q=>q.n)).size<v.length)fehler('wahl','Position '+erste.oz+': zwei Ausführungen mit derselben Nummer in einer Gruppe.',erste.id);
      if(erste.n!==0)hinweis('wahl','Position '+erste.oz+': Wahlposition ohne Grundposition.',erste.id);
      else if(v.length===1)hinweis('wahl','Position '+erste.oz+': Grundposition ohne Wahlposition.',erste.id);
    }
    if(nb>GRENZEN.bereiche)fehler('grenze','Mehr als '+GRENZEN.bereiche+' Titel.');
    if(np>GRENZEN.positionen)fehler('grenze','Mehr als '+GRENZEN.positionen+' Positionen.');
    if(!np)hinweis('leer','Das Leistungsverzeichnis hat noch keine Position.');
    return out;
  }

  // ---------- Rechnen ----------
  function rechne(state){
    const positionen=new Map(),bereiche=new Map(),bereicheBedarf=new Map();
    let netto=0n,bedarf=0n,ohnePreis=0;
    const ust=Number(dezimal(state?.ustProzent??'19')||0),zaehltHier=zaehlt(state);
    const summe=(b)=>{
      let s=0n,sb=0n;
      for(const p of b.positionen||[]){
        const m=mengeTausendstel(dezimal(p.menge)),e=p.ep===undefined||p.ep===null||p.ep===''?null:centAus(dezimal(p.ep));
        const gp=m!==null&&m!==undefined&&e!==null&&e!==undefined?gesamt(m,e):null;
        const inSumme=zaehltHier(p);
        if(gp===null)ohnePreis++;
        else if(inSumme)s+=gp;else{if(p.art==='bedarf')bedarf+=gp;sb+=gp}
        positionen.set(p.id,{gpCent:gp,inSumme});
      }
      for(const u of b.bereiche||[]){s+=summe(u);sb+=bereicheBedarf.get(u.id)||0n}
      bereiche.set(b.id,s);bereicheBedarf.set(b.id,sb);return s;
    };
    for(const b of state?.bereiche||[])netto+=summe(b);
    const ustCent=teile(netto*BigInt(Math.round(ust*100)),10000n);
    return {positionen,bereiche,bereicheBedarf,nettoCent:netto,ustCent,bruttoCent:netto+ustCent,bedarfCent:bedarf,ohnePreis};
  }

  // vorgaben: {kg: Betrag in Cent (BigInt) oder kanonischer Text in Euro}. Positionen ohne KG unter «ohne».
  function kostenkontrolle(state,vorgaben={}){
    const r=rechne(state),je=new Map();
    for(const {position:p} of allePositionen(state)){
      const x=r.positionen.get(p.id);if(!x||!x.inSumme||x.gpCent===null)continue;
      const kg=p.kg||'ohne';je.set(kg,(je.get(kg)||0n)+x.gpCent);
    }
    const kgs=[...new Set([...je.keys(),...Object.keys(vorgaben||{})])].sort();
    return kgs.map(kg=>{
      const v=vorgaben[kg],vorgabe=v===undefined||v===null?null:typeof v==='bigint'?v:centAus(dezimal(v));
      const lv=je.get(kg)||0n,ab=vorgabe===null?null:lv-vorgabe;
      return {kg,lvCent:lv,vorgabeCent:vorgabe,abweichungCent:ab,
        prozent:vorgabe&&vorgabe!==0n?Number(teile(ab*10000n,vorgabe))/100:null};
    });
  }

  // ---------- GAEB DA XML 3.3 schreiben ----------
  const PHASEN=Object.freeze({X81:'81',X83:'83',X84:'84',X86:'86'});
  const adresse=a=>'<Address><Name1>'+esc(a?.name||'')+'</Name1><Street>'+esc(a?.strasse||'')+'</Street><PCode>'+esc(a?.plz||'')+'</PCode><City>'+esc(a?.ort||'')+'</City></Address>';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&apos;'}[c]));
  const absaetze=t=>String(t??'').split(/\r?\n/).map(z=>z.trim()).filter(Boolean);
  const mlText=(tag,t,einzug)=>{
    const ps=absaetze(t);
    return einzug+'<'+tag+'>'+(ps.length?ps.map(p=>'<p><span>'+esc(p)+'</span></p>').join(''):'')+'</'+tag+'>';
  };
  // X86 (Auftragserteilung, 19.12.2026): das LV mit Texten und den Preisen des Auftrags, Auftraggeber (OWN) und
  // Auftragnehmer (CTR) mit Adresse, Summen je Titel und LV, Datum des Auftrags (ContrDate).
  function gaebSchreiben(state,{phase='X83',datum='',projekt=null,bieter=null,auftraggeber=null,auftragsdatum='',programm='TBA Office'}={}){
    const dp=PHASEN[phase];if(!dp)throw Error('Phase '+phase+' wird nicht geschrieben (X81, X83, X84 oder X86).');
    const probleme=pruefen(state).filter(p=>p.schwere==='fehler');
    if(probleme.length)throw Error('Das LV hat Fehler: '+probleme.slice(0,3).map(p=>p.text).join(' '));
    if(!/^\d{4}-\d{2}-\d{2}$/.test(datum))throw Error('Datum fehlt.');
    const x84=phase==='X84',x86=phase==='X86',mitPreis=x84||x86,r=mitPreis?rechne(state):null,gruppen=wahlgruppen(state);
    if(mitPreis&&r.ohnePreis)throw Error('Für '+(x84?'ein Angebot (X84)':'einen Auftrag (X86)')+' braucht jede Position einen Einheitspreis.');
    if(x86&&!(bieter?.name&&auftraggeber?.name))throw Error('Für einen Auftrag (X86) braucht es Auftraggeber und Auftragnehmer.');
    if(auftragsdatum&&!/^\d{4}-\d{2}-\d{2}$/.test(auftragsdatum))throw Error('Datum des Auftrags ungültig.');
    const z=[];let ids=0;const id=p=>p+'_'+(++ids);
    z.push('<?xml version="1.0" encoding="UTF-8"?>');
    z.push('<GAEB xmlns="http://www.gaeb.de/GAEB_DA_XML/DA'+dp+'/3.3">');
    z.push(' <GAEBInfo><Version>3.3</Version><VersDate>2021-05</VersDate><Date>'+datum+'</Date><ProgSystem>'+esc(programm).slice(0,60)+
      '</ProgSystem><ProgName>'+esc(programm+' · Leistungsverzeichnis').slice(0,60)+'</ProgName></GAEBInfo>');
    const p=projekt||state.projekt||{};
    if(x84)z.push(' <PrjInfo><NamePrj>'+esc(p.name||state.titel||'Projekt')+'</NamePrj>'+(p.nummer?'<LblPrj>'+esc(p.nummer)+'</LblPrj>':'')+'</PrjInfo>');
    else z.push(' <PrjInfo><NamePrj>'+esc(p.name||state.titel||'Projekt')+'</NamePrj>'+(p.nummer?'<LblPrj>'+esc(p.nummer)+'</LblPrj>':'')+
      '<Cur>'+esc(state.waehrung||'EUR')+'</Cur><CurLbl>Euro</CurLbl></PrjInfo>');
    z.push(' <Award>');
    z.push('  <DP>'+dp+'</DP>');
    z.push('  <AwardInfo><Cur>'+esc(state.waehrung||'EUR')+'</Cur><CurLbl>Euro</CurLbl>'+(x86&&auftragsdatum?'<ContrDate>'+auftragsdatum+'</ContrDate>':'')+'</AwardInfo>');
    if(x86)z.push('  <OWN>'+adresse(auftraggeber)+'</OWN>');
    if(x84||x86)z.push('  <CTR>'+adresse({...(bieter||{}),name:bieter?.name||'Bieter'})+'</CTR>');
    z.push('  <BoQ ID="'+id('BoQ')+'">');
    const s=stufen(state),ps=positionsStellen(state);
    const name=String(state.ve?'VE '+state.ve:state.titel||'LV').slice(0,20);
    const bkdn=s.map(l=>'<BoQBkdn><Type>BoQLevel</Type><Length>'+l+'</Length><Num>Yes</Num></BoQBkdn>').join('')+
      '<BoQBkdn><Type>Item</Type><Length>'+ps+'</Length><Num>Yes</Num></BoQBkdn>';
    if(x84)z.push('   <BoQInfo><Name>'+esc(name)+'</Name>'+bkdn+'<Totals><Total>'+text(r.nettoCent)+'</Total></Totals></BoQInfo>');
    else z.push('   <BoQInfo><Name>'+esc(name)+'</Name><LblBoQ>'+esc(state.titel||name)+'</LblBoQ><Date>'+datum+'</Date><OutlCompl>AllTxt</OutlCompl>'+bkdn+
      (x86?'<Totals><Total>'+text(r.nettoCent)+'</Total></Totals>':'')+'</BoQInfo>');
    const posten=(b,e)=>{
      const out=[];
      for(const q of b.positionen||[]){
        const m=text(mengeTausendstel(dezimal(q.menge)),3);
        const teile_=[],w=x84?null:wahlVon(q);
        // Zuordnungszahl, und im Auftrag, welche Ausführung beauftragt ist: Reihenfolge nach dem Schema 3.3 (tgItem).
        if(w){
          teile_.push('<ALNGroupNo>'+w.g+'</ALNGroupNo><ALNSerNo>'+w.n+'</ALNSerNo>');const n=gruppen.get(w.g).gewaehlt;
          if(x86&&n!==0&&(w.n===0||w.n===n))teile_.push('<Accepted>'+(w.n===0?'BasReject':'AltAccept')+'</Accepted>');
        }
        if(!x84&&q.art==='bedarf')teile_.push('<Provis>WithoutTotal</Provis>');
        if(!x84&&q.art==='pauschal')teile_.push('<LumpSumItem>Yes</LumpSumItem>');
        teile_.push('<Qty>'+m+'</Qty>');
        if(!x84)teile_.push('<QU>'+esc(q.einheit)+'</QU>');
        if(mitPreis){
          const x=r.positionen.get(q.id);
          teile_.push('<UP>'+text(centAus(dezimal(q.ep)))+'</UP>');
          teile_.push('<IT>'+text(x.gpCent)+'</IT>');
        }
        if(!x84){
          const lang=absaetze(q.langtext);
          teile_.push('<Description>'+(lang.length?'<CompleteText><DetailTxt>'+mlText('Text',q.langtext,'')+'</DetailTxt>'+
            '<OutlineText><OutlTxt>'+mlText('TextOutlTxt',q.kurztext,'')+'</OutlTxt></OutlineText></CompleteText>':
            '<OutlineText><OutlTxt>'+mlText('TextOutlTxt',q.kurztext,'')+'</OutlTxt></OutlineText>')+'</Description>');
        }
        out.push(e+'<Item ID="'+id('I')+'" RNoPart="'+esc(q.oz)+'">'+teile_.join('')+'</Item>');
      }
      return out;
    };
    const koerper=(liste,e)=>{
      const out=[e+'<BoQBody>'];
      for(const b of liste||[]){
        out.push(e+' <BoQCtgy ID="'+id('C')+'" RNoPart="'+esc(b.oz)+'">');
        if(!x84)out.push(mlText('LblTx',b.titel,e+'  '));
        if((b.bereiche||[]).length)out.push(...koerper(b.bereiche,e+'  '));
        else out.push(e+'  <BoQBody>',e+'   <Itemlist>',...posten(b,e+'    '),e+'   </Itemlist>',e+'  </BoQBody>');
        if(mitPreis)out.push(e+'  <Totals><Total>'+text(r.bereiche.get(b.id)||0n)+'</Total></Totals>');
        out.push(e+' </BoQCtgy>');
      }
      out.push(e+'</BoQBody>');
      return out;
    };
    z.push(...koerper(state.bereiche,'   '));
    z.push('  </BoQ>',' </Award>','</GAEB>');
    return z.join('\n')+'\n';
  }

  // ---------- XML lesen ----------
  const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:'\''};
  const dekodiere=s=>s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g,(m,e)=>e[0]==='#'?
    String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):parseInt(e.slice(1),10)):(ENT[e]??m));
  const lokal=n=>n.includes(':')?n.slice(n.indexOf(':')+1):n;
  function xmlLesen(quelle){
    const t=String(quelle||'').replace(/^\uFEFF/,'');
    if(/<!DOCTYPE/i.test(t))throw Error('XML mit DOCTYPE wird nicht gelesen.');
    if(t.length>40*1024*1024)throw Error('Datei zu groß.');
    const wurzel={name:'#dokument',attrs:{},kinder:[],text:''};
    const stapel=[wurzel];let i=0;
    while(i<t.length){
      const lt=t.indexOf('<',i);
      if(lt<0){stapel.at(-1).text+=dekodiere(t.slice(i));break}
      if(lt>i)stapel.at(-1).text+=dekodiere(t.slice(i,lt));
      if(t.startsWith('<!--',lt)){const e=t.indexOf('-->',lt+4);if(e<0)throw Error('Kommentar ohne Ende.');i=e+3;continue}
      if(t.startsWith('<![CDATA[',lt)){const e=t.indexOf(']]>',lt+9);if(e<0)throw Error('CDATA ohne Ende.');stapel.at(-1).text+=t.slice(lt+9,e);i=e+3;continue}
      if(t.startsWith('<?',lt)){const e=t.indexOf('?>',lt+2);if(e<0)throw Error('Verarbeitungsanweisung ohne Ende.');i=e+2;continue}
      const gt=(()=>{let q=null;for(let k=lt+1;k<t.length;k++){const c=t[k];if(q){if(c===q)q=null}else if(c==='"'||c==='\'')q=c;else if(c==='>')return k}return -1})();
      if(gt<0)throw Error('Element ohne Ende.');
      const inhalt=t.slice(lt+1,gt);
      if(inhalt.startsWith('/')){
        const n=lokal(inhalt.slice(1).trim());
        const offen=stapel.pop();
        if(!offen||offen.name!==n)throw Error('Unerwartetes Ende von <'+n+'>.');
        i=gt+1;continue;
      }
      const selbst=inhalt.endsWith('/');
      const roh=selbst?inhalt.slice(0,-1):inhalt;
      const m=roh.match(/^\s*([^\s/>]+)/);if(!m)throw Error('Element ohne Namen.');
      const el={name:lokal(m[1]),attrs:{},kinder:[],text:''};
      for(const a of roh.slice(m[0].length).matchAll(/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g))el.attrs[lokal(a[1])]=dekodiere(a[3]??a[4]??'');
      if(m[1]==='GAEB'||m[1].endsWith(':GAEB'))el.attrs.__ns=(roh.match(/xmlns(?::\w+)?\s*=\s*"([^"]*)"/)||[])[1]||'';
      stapel.at(-1).kinder.push(el);
      if(!selbst)stapel.push(el);
      i=gt+1;
    }
    if(stapel.length!==1)throw Error('XML unvollständig: <'+stapel.at(-1).name+'> ohne Ende.');
    return wurzel;
  }
  const kind=(el,n)=>el?.kinder.find(k=>k.name===n)||null;
  const kinder=(el,n)=>(el?.kinder||[]).filter(k=>k.name===n);
  const pfad=(el,...ns)=>ns.reduce((e,n)=>kind(e,n),el);
  const inhalt=el=>el?(el.text+el.kinder.map(inhalt).join('')):'';
  // Formatierter Text (p/span/br): ein Absatz je <p>, Zeilenumbruch bei <br>.
  function fliesstext(el){
    if(!el)return '';
    const ps=[];
    const geh=e=>{
      if(e.name==='p'){ps.push(zeile(e));return}
      e.kinder.forEach(geh);
    };
    const zeile=e=>e.text+e.kinder.map(k=>k.name==='br'?'\n':zeile(k)).join('');
    geh(el);
    if(!ps.length)return inhalt(el).replace(/\s+/g,' ').trim();
    return ps.map(p=>p.replace(/[ \t]+/g,' ').trim()).filter(Boolean).join('\n');
  }

  // ---------- GAEB lesen ----------
  function gaebLesen(quelle){
    const doc=xmlLesen(quelle),g=kind(doc,'GAEB');
    if(!g)throw Error('Keine GAEB-DA-XML-Datei (Element GAEB fehlt).');
    const ns=g.attrs.__ns||'',warnungen=[];
    const ausNs=ns.match(/DA(\d{2})\/(\d\.\d)$/);
    const award=kind(g,'Award');
    const dp=(inhalt(kind(award,'DP'))||'').trim()||(ausNs?ausNs[1]:'');
    const version=(inhalt(pfad(g,'GAEBInfo','Version'))||'').trim()||(ausNs?ausNs[2]:'');
    if(!/^8[0-9]$/.test(dp))warnungen.push('Austauschphase unbekannt ('+(dp||'leer')+').');
    if(version&&!/^3\./.test(version))warnungen.push('GAEB DA XML '+version+': gelesen wie 3.x, bitte Ergebnis prüfen.');
    const boq=kind(award,'BoQ');if(!boq)throw Error('Die Datei enthält kein Leistungsverzeichnis (BoQ).');
    const info=kind(boq,'BoQInfo');
    const bkdn=kinder(info,'BoQBkdn').map(b=>({typ:inhalt(kind(b,'Type')).trim(),laenge:Number(inhalt(kind(b,'Length')))||0}));
    const stufenL=bkdn.filter(b=>b.typ==='BoQLevel'||b.typ==='Lot').map(b=>b.laenge);
    const posL=(bkdn.find(b=>b.typ==='Item')||{}).laenge||null;
    let n=0;const gewaehlt={};
    const zahl=el=>{const v=el?dezimal(inhalt(el).trim()):null;return v===undefined?null:v};
    const bereich=(c)=>{
      const b={id:'b'+(++n),oz:c.attrs.RNoPart||'',titel:fliesstext(kind(c,'LblTx'))||'',positionen:[],bereiche:[]};
      const body=kind(c,'BoQBody');
      for(const u of kinder(body,'BoQCtgy'))b.bereiche.push(bereich(u));
      for(const liste of kinder(body,'Itemlist'))for(const it of liste.kinder){
        if(it.name!=='Item'){if(it.name==='MarkupItem')warnungen.push('Zuschlagsposition in Titel '+b.oz+' nicht übernommen.');continue}
        const desc=kind(it,'Description'),ct=kind(desc,'CompleteText');
        const kurz=fliesstext(pfad(ct,'OutlineText','OutlTxt','TextOutlTxt'))||fliesstext(pfad(desc,'OutlineText','OutlTxt','TextOutlTxt'));
        const lang=fliesstext(kind(kind(ct,'DetailTxt'),'Text'))||fliesstext(kind(ct,'DetailTxt'));
        const provis=inhalt(kind(it,'Provis')).trim(),pausch=inhalt(kind(it,'LumpSumItem')).trim();
        const p={id:'p'+(++n),oz:it.attrs.RNoPart||'',kurztext:kurz,langtext:lang&&lang!==kurz?lang:'',
          menge:zahl(kind(it,'Qty')),einheit:inhalt(kind(it,'QU')).trim(),
          art:provis?'bedarf':pausch==='Yes'?'pauschal':'normal'};
        if(provis==='WithTotal')warnungen.push('Position '+p.oz+': Bedarfsposition mit Gesamtbetrag, gelesen als Bedarfsposition.');
        const up=zahl(kind(it,'UP')),itv=zahl(kind(it,'IT'));
        if(up!==null)p.ep=up;
        if(itv!==null)p.gp=itv;
        // Nicht angeboten (nur X84): Ein eingetragener Preis von null ist dann keiner.
        if(inhalt(kind(it,'NotOffered')).trim()==='Yes'){p.nichtAngeboten=true;delete p.ep;delete p.gp}
        const ag=zahl(kind(it,'ALNGroupNo')),an=zahl(kind(it,'ALNSerNo')),aw=ag===null||an===null?null:wahlVon({wahl:{g:Number(ag),n:Number(an)}});
        if(aw){p.wahl=aw;if(inhalt(kind(it,'Accepted')).trim()==='AltAccept')gewaehlt[aw.g]=aw.n}
        b.positionen.push(p);
      }
      const tot=zahl(pfad(c,'Totals','Total'));if(tot!==null)b.summe=tot;
      return b;
    };
    const bereiche=kinder(kind(boq,'BoQBody'),'BoQCtgy').map(bereich);
    const lose=kinder(kind(boq,'BoQBody'),'Itemlist');
    if(lose.length)warnungen.push('Positionen ohne Titel auf oberster Ebene nicht übernommen.');
    const anschrift=adr=>adr?{name:inhalt(kind(adr,'Name1')).trim(),strasse:inhalt(kind(adr,'Street')).trim(),
      plz:inhalt(kind(adr,'PCode')).trim(),ort:inhalt(kind(adr,'City')).trim()}:null;
    const bieter=anschrift(pfad(award,'CTR','Address')),auftraggeber=anschrift(pfad(award,'OWN','Address'));
    const prj=kind(g,'PrjInfo');
    const lv={schema:SCHEMA,titel:inhalt(kind(info,'LblBoQ')).trim()||inhalt(kind(info,'Name')).trim()||'Leistungsverzeichnis',
      ve:'',gewerke:[],stand:inhalt(kind(info,'Date')).trim(),waehrung:inhalt(pfad(award,'AwardInfo','Cur')).trim()||inhalt(kind(prj,'Cur')).trim()||'EUR',
      ustProzent:'19',gliederung:{stufen:stufenL.length?stufenL:[2],position:posL||4},vorbemerkungen:'',bereiche,...(Object.keys(gewaehlt).length?{wahl:gewaehlt}:{})};
    // Summen des Angebots (BoQInfo/Totals): Gesamtbetrag, ein Nachlass (Prozent oder Betrag) mit dem Betrag danach, netto, brutto.
    const tot=pfad(info,'Totals');
    const summen=tot?{total:zahl(kind(tot,'Total')),nachlassProzent:zahl(kind(tot,'DiscountPcnt')),nachlassBetrag:zahl(kind(tot,'DiscountAmt')),
      nachNachlass:zahl(kind(tot,'TotAfterDisc')),netto:zahl(kind(tot,'TotalNet')),brutto:zahl(kind(tot,'TotalGross'))}:null;
    return {phase:/^8\d$/.test(dp)?'X'+dp:'',version,datum:inhalt(pfad(g,'GAEBInfo','Date')).trim(),projekt:{name:inhalt(kind(prj,'NamePrj')).trim(),nummer:inhalt(kind(prj,'LblPrj')).trim()},
      bieter,auftraggeber,auftragsdatum:inhalt(pfad(award,'AwardInfo','ContrDate')).trim(),summe:zahl(pfad(info,'Totals','Total')),summen,lv,warnungen};
  }

  return Object.freeze({SCHEMA,ARTEN,EINHEITEN,GRENZEN,dezimal,skaliert,text,euro,leer,nummerieren,pruefen,rechne,kostenkontrolle,
    allePositionen,wahlVon,wahlgruppen,zaehlt,gaebSchreiben,gaebLesen,xmlLesen});
});
