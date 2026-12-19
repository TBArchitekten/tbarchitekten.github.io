/* TBA Office · Leistungsverzeichnis (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones para el LPH6
   y LPH7. Como Tools … solo Muster Tools»). v0.1:
   - Muster-LVs der Muster-Villa (app/data/lv-muster-v0.1.json, aus scripts/lv-muster/muster.mjs): Titel, Positionen mit
     Langtext, bepreist; Kostenkontrolle gegen die Vorgaben; Prüfung des LV.
   - Export als GAEB DA XML 3.3: X83 (Angebotsaufforderung, ohne Preise) und X81 (Leistungsbeschreibung); Druck mit oder
     ohne Preise.
   - Jede GAEB-DA-XML-Datei (X81 bis X86) öffnen und lesen, auch Angebote (X84): Bieter, Einheitspreise, Gesamtbeträge
     und die rechnerische Prüfung (Gesamtbetrag gegen Menge × Einheitspreis).
   Rechnen und GAEB: lv-kern.js. Nichts wird gespeichert; eine geöffnete Datei bleibt in diesem Browserfenster. */
(()=>{
'use strict';
const L=window.TBA_LV,OFFICE=window.TBA_OFFICE_CONFIG;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
const root=document.getElementById('lv'),datei=document.getElementById('lvDatei');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MUSTER_URL='./app/data/lv-muster-v0.1.json?v=1';
const heute=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});
const deDatum=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'';
const zahlDe=(t,stellen)=>{const v=L.dezimal(t);if(v===null||v===undefined)return '';
  return new Intl.NumberFormat('de-DE',{minimumFractionDigits:stellen===3?0:2,maximumFractionDigits:stellen}).format(Number(v))};
const euro=c=>c===null||c===undefined?'–':L.euro(c);

let muster=null,aktuell=null,ohnePreise=false;
const offen=new Set();

async function start(){
  if(!L){root.innerHTML='<div class="kb-wrap"><p class="meta">Das Modul des LV fehlt.</p></div>';return}
  try{
    const s=sb?(await sb.auth.getSession()).data?.session:null;
    if(!s){root.innerHTML='<div class="kb-wrap"><p class="meta">Bitte zuerst im <a href="./">Office anmelden</a>.</p></div>';return}
    const r=await fetch(MUSTER_URL,{cache:'no-store'});
    if(!r.ok)throw Error('Die Muster-LVs konnten nicht geladen werden.');
    muster=await r.json();
    if(!Array.isArray(muster?.lvs))throw Error('Die Muster-LVs sind fehlerhaft.');
  }catch(e){root.innerHTML='<div class="kb-wrap"><p class="meta">'+esc(e.message||'Fehler beim Laden.')+'</p></div>';return}
  const ve=new URLSearchParams(location.search).get('muster');
  const lv=ve&&muster.lvs.find(x=>x.ve===ve);
  if(lv)zeigeMuster(lv);else liste();
}

// ---------- Übersicht ----------
function liste(){
  aktuell=null;
  const karten=muster.lvs.map(lv=>{
    const r=L.rechne(lv),n=[...L.allePositionen(lv)].length;
    return '<article class="card"><span class="nr">Muster · VE '+esc(lv.ve)+'</span><h2>'+esc(lv.titel)+'</h2>'+
      '<p class="meta">'+n+' Positionen · bepreist '+esc(euro(r.nettoCent))+' netto</p>'+
      '<div class="acts"><a class="btn btn-primary" href="./lv.html?muster='+encodeURIComponent(lv.ve)+'" data-muster="'+esc(lv.ve)+'">Öffnen</a></div></article>';
  }).join('');
  root.innerHTML='<div class="kb-wrap">'+(IM_REITER?'':'<a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a>')+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">Office · Vergabe LPH 6 und 7</p><h1>Leistungsverzeichnisse</h1>'+
    '<p class="kb-intro">Muster-LVs der Muster-Villa mit Langtexten und Richtpreisen, Kostenkontrolle, Export als GAEB-Datei und Druck. '+
    'Jede GAEB-Datei lässt sich öffnen, auch Angebote der Bieter (X84).</p></div>'+
    '<div class="kb-actions"><button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button></div></header>'+
    '<h2 class="lib">Muster-LVs · v'+esc(muster.version)+'</h2><div class="liste">'+karten+'</div>'+
    '<p class="meta" style="margin-top:14px">'+esc(muster.hinweis||'')+'</p></div>';
}

// ---------- Ein LV ----------
function zeigeMuster(lv){aktuell={lv,quelle:'muster'};offen.clear();zeichne()}
function zeichne(){
  const {lv,quelle,info}=aktuell,r=L.rechne(lv),probleme=quelle==='datei'&&info?.phase==='X84'?[]:L.pruefen(lv);
  const kk=lv.kostenvorgaben?L.kostenkontrolle(lv,lv.kostenvorgaben):[];
  const kopf=quelle==='muster'?'Muster · VE '+lv.ve:'Datei · '+(info.phase||'GAEB')+(info.version?' · DA XML '+info.version:'');
  const meta=quelle==='muster'
    ?['Stand '+deDatum(lv.stand),(lv.gewerke||[]).length?'Gewerk '+lv.gewerke.join(', '):'',lv.stlb?.length?'STLB-Bau LB '+lv.stlb.join(', '):''].filter(Boolean).join(' · ')
    :[info.dateiname,info.projekt?.name,info.bieter?.name?'Bieter: '+info.bieter.name:''].filter(Boolean).join(' · ');
  const aktionen=[
    '<button type="button" class="btn" data-act="liste">Alle LVs</button>',
    '<button type="button" class="btn" data-act="datei">GAEB-Datei öffnen …</button>',
    quelle==='muster'?'<button type="button" class="btn btn-primary" data-act="x83">GAEB X83 (Angebotsaufforderung)</button>':'',
    quelle==='muster'?'<button type="button" class="btn" data-act="x81">GAEB X81</button>':'',
    '<button type="button" class="btn" data-act="preise" aria-pressed="'+ohnePreise+'">'+(ohnePreise?'Mit Preisen zeigen':'Ohne Preise zeigen')+'</button>',
    '<button type="button" class="btn" data-act="drucken">Drucken</button>'
  ].join('');
  const karten=[];
  if(quelle==='datei'&&(info.warnungen?.length||info.rechnerisch?.length))
    karten.push('<section class="card lv-no-print"><h2>Beim Lesen</h2><ul class="lv-liste">'+
      [...(info.warnungen||[]).map(w=>'<li>'+esc(w)+'</li>'),...(info.rechnerisch||[]).map(w=>'<li class="att">'+esc(w)+'</li>')].join('')+'</ul></section>');
  if(probleme.length)karten.push('<section class="card lv-no-print"><h2>Prüfung des LV</h2><ul class="lv-liste">'+
    probleme.slice(0,30).map(p=>'<li class="'+(p.schwere==='fehler'?'att':'')+'">'+esc(p.text)+'</li>').join('')+'</ul></section>');
  if(kk.length)karten.push('<section class="card lv-nur-preis"><h2>Kostenkontrolle</h2><table class="lv-mini"><thead><tr><th>KG</th><th class="z">LV bepreist</th><th class="z">Vorgabe</th><th class="z">Abweichung</th></tr></thead><tbody>'+
    kk.map(k=>'<tr><td>'+esc(k.kg)+'</td><td class="z">'+esc(euro(k.lvCent))+'</td><td class="z">'+esc(euro(k.vorgabeCent))+'</td><td class="z'+(k.prozent!==null&&Math.abs(k.prozent)>=10?' lv-abw':'')+'">'+
      esc(k.abweichungCent===null?'–':euro(k.abweichungCent)+(k.prozent!==null?' ('+String(k.prozent).replace('.',',').replace('-','−')+' %)':''))+'</td></tr>').join('')+'</tbody></table>'+
    '<p class="meta" style="margin-top:8px">Bepreistes LV (ohne Bedarfspositionen) gegen die Vorgaben der Kostenberechnung je Kostengruppe (HOAI LPH 6 e).</p></section>');
  if(lv.vorbemerkungen)karten.push('<section class="card"><h2>Vorbemerkungen</h2><p class="lv-vorbem">'+esc(lv.vorbemerkungen)+'</p></section>');
  root.classList.toggle('ohne-preise',ohnePreise);
  root.innerHTML='<div class="kb-wrap">'+(IM_REITER?'':'<a class="kb-back" href="./app/#section=tools">‹ Werkzeuge</a>')+
    '<header class="kb-head"><div class="kb-head-text"><p class="kicker">'+esc(kopf)+'</p><h1>'+esc(lv.titel||'Leistungsverzeichnis')+'</h1>'+
    '<p class="kb-intro">'+esc(meta)+'</p></div><div class="kb-actions">'+aktionen+'</div></header>'+
    (karten.length?'<div class="lv-karten">'+karten.join('')+'</div>':'')+
    '<section class="card tbl">'+tabelle(lv,r,quelle==='datei'?info:null)+'</section>'+
    '<p class="meta" style="margin-top:12px">'+(quelle==='muster'?esc(muster.hinweis||''):'Gelesen aus der Datei; nichts wird gespeichert.')+'</p></div>';
}
function tabelle(lv,r,info){
  const zeilen=[];
  const titel=(b,tiefe,pfad)=>{
    const oz=[...pfad,b.oz].join('.');
    // Ein Titel nur mit Bedarfspositionen: deren Summe in Klammern (sie zählt nicht zur Summe des LV).
    const summe=r.bereiche.get(b.id)||0n,bedarf=r.bereicheBedarf?.get(b.id)||0n;
    zeilen.push('<tr class="lv-titel'+(tiefe?' lv-unter':'')+'"><td class="c-oz">'+esc(oz)+'</td><td colspan="4">'+esc(b.titel||'')+'</td><td class="c-gp">'+
      esc(summe===0n&&bedarf>0n?'('+euro(bedarf)+')':euro(summe))+'</td></tr>');
    for(const u of b.bereiche||[])titel(u,tiefe+1,[...pfad,b.oz]);
    for(const p of b.positionen||[]){
      const x=r.positionen.get(p.id)||{},pz=oz+'.'+p.oz,art=p.art||'normal',auf=offen.has(p.id);
      const chip=art==='bedarf'?'<span class="chip chip-mute lv-art">Bedarf</span>':art==='pauschal'?'<span class="chip lv-art">Pauschal</span>':'';
      const kurz=p.kurztext||(info?.phase==='X84'?'(im Angebot ohne Text)':'');
      const lang=p.langtext?'<button type="button" class="lv-kurz" data-lang="'+esc(p.id)+'" aria-expanded="'+auf+'">'+esc(kurz)+'</button>':esc(kurz);
      const gp=x.gpCent===null||x.gpCent===undefined?'–':(art==='bedarf'?'('+euro(x.gpCent)+')':euro(x.gpCent));
      zeilen.push('<tr class="lv-pos'+(art==='bedarf'?' lv-bedarf':'')+'" data-id="'+esc(p.id)+'"><td class="c-oz">'+esc(pz)+'</td><td class="c-text">'+lang+chip+'</td>'+
        '<td class="c-menge">'+esc(zahlDe(p.menge,3))+'</td><td class="c-eh">'+esc(p.einheit||'')+'</td><td class="c-ep">'+esc(p.ep===undefined||p.ep===null||p.ep===''?'–':zahlDe(p.ep,2)+' €')+'</td><td class="c-gp">'+esc(gp)+'</td></tr>');
      if(auf&&p.langtext)zeilen.push('<tr class="lv-lang"><td></td><td colspan="5">'+esc(p.langtext)+'</td></tr>');
    }
  };
  for(const b of lv.bereiche||[])titel(b,0,[]);
  const ust=String(lv.ustProzent||'19').replace('.',',');
  const fuss='<tfoot class="lv-nur-preis"><tr><td></td><td colspan="4">Summe netto</td><td class="c-gp">'+esc(euro(r.nettoCent))+'</td></tr>'+
    '<tr class="lv-fuss-leise"><td></td><td colspan="4">Umsatzsteuer '+esc(ust)+' %</td><td class="c-gp">'+esc(euro(r.ustCent))+'</td></tr>'+
    '<tr><td></td><td colspan="4">Summe brutto</td><td class="c-gp">'+esc(euro(r.bruttoCent))+'</td></tr>'+
    (r.bedarfCent?'<tr class="lv-fuss-leise"><td></td><td colspan="4">Bedarfspositionen, nicht in der Summe (netto)</td><td class="c-gp">'+esc(euro(r.bedarfCent))+'</td></tr>':'')+
    (r.ohnePreis?'<tr class="lv-fuss-leise"><td></td><td colspan="5">'+r.ohnePreis+(r.ohnePreis===1?' Position':' Positionen')+' ohne Einheitspreis</td></tr>':'')+'</tfoot>';
  return '<table class="lv-tab"><thead><tr><th class="c-oz">OZ</th><th>Leistung</th><th class="c-menge">Menge</th><th class="c-eh">Einheit</th>'+
    '<th class="c-ep">EP netto</th><th class="c-gp">GP netto</th></tr></thead><tbody>'+zeilen.join('')+'</tbody>'+fuss+'</table>';
}

// ---------- Export und Datei ----------
function herunterladen(phase){
  const lv=aktuell?.lv;if(!lv)return;
  try{
    const xml=L.gaebSchreiben(lv,{phase,datum:heute()});
    const name=(lv.projekt?.nummer||'LV')+'_VE'+(lv.ve||'')+'_'+String(lv.titel||'LV').normalize('NFKD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'')+'.'+phase;
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));a.download=name;
    document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  }catch(e){alert(e.message||'Export nicht möglich.')}
}
// Kodierung aus der XML-Deklaration (GAEB-Dateien älterer Programme sind oft ISO-8859-1).
function dekodiere(buf){
  const kopf=new TextDecoder('latin1').decode(buf.slice(0,200));
  const enc=(kopf.match(/encoding\s*=\s*["']([\w-]+)["']/i)||[])[1]||'utf-8';
  try{return new TextDecoder(enc).decode(buf)}catch{return new TextDecoder('utf-8').decode(buf)}
}
async function oeffneDatei(f){
  if(!f)return;
  if(f.size>40*1024*1024){alert('Die Datei ist größer als 40 MB.');return}
  try{
    const g=L.gaebLesen(dekodiere(new Uint8Array(await f.arrayBuffer())));
    // Rechnerische Prüfung (L7.REP.1): Gesamtbetrag des Bieters gegen Menge × Einheitspreis.
    const r=L.rechne(g.lv),rechnerisch=[];
    for(const {position:p,oz} of L.allePositionen(g.lv)){
      if(p.gp===undefined||p.gp===null)continue;
      const x=r.positionen.get(p.id),angebot=L.skaliert(p.gp,2);
      if(x?.gpCent!==null&&x?.gpCent!==undefined&&angebot!==x.gpCent)
        rechnerisch.push('Position '+oz+': Gesamtbetrag im Angebot '+L.euro(angebot)+', gerechnet '+L.euro(x.gpCent)+'.');
    }
    if(g.summe!==null&&g.summe!==undefined&&L.skaliert(g.summe,2)!==r.nettoCent)
      rechnerisch.push('Summe im Angebot '+L.euro(L.skaliert(g.summe,2))+', gerechnet '+L.euro(r.nettoCent)+'.');
    aktuell={lv:g.lv,quelle:'datei',info:{dateiname:f.name,phase:g.phase,version:g.version,projekt:g.projekt,bieter:g.bieter,warnungen:g.warnungen,rechnerisch}};
    offen.clear();zeichne();
  }catch(e){alert('Die Datei ließ sich nicht lesen: '+(e.message||e))}
  finally{datei.value=''}
}

root.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act],[data-lang],[data-muster]');if(!b)return;
  if(b.dataset.muster){ev.preventDefault();const lv=muster.lvs.find(x=>x.ve===b.dataset.muster);if(lv){history.replaceState(null,'','./lv.html?muster='+encodeURIComponent(lv.ve));zeigeMuster(lv)}return}
  if(b.dataset.lang){const id=b.dataset.lang;if(offen.has(id))offen.delete(id);else offen.add(id);zeichne();return}
  const act=b.dataset.act;
  if(act==='liste'){history.replaceState(null,'','./lv.html');liste();return}
  if(act==='datei'){datei.click();return}
  if(act==='x83'||act==='x81'){herunterladen(act.toUpperCase());return}
  if(act==='preise'){ohnePreise=!ohnePreise;zeichne();return}
  if(act==='drucken'){window.print();return}
});
datei.addEventListener('change',()=>void oeffneDatei(datei.files?.[0]));
void start();
})();
