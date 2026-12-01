// TBA Office · Anleitung zum Planner LPH 3 (Muster-Planner, Aufgabenbibliothek).
// Aufruf aus dem Repo:  node scripts/muster-lph3/build_anleitung.mjs
//   schreibt planner-lph3-hilfe.html aus app/data/muster-planner-lph3-v0.3.json (Karten, Prüfpunkte),
//   supabase/seed/terminplan-templates.json (Vorgänge, Mustertermine) und den Erklärungen in
//   scripts/muster-lph3/anleitung/de.mjs. Karten- und Prüfpunkttexte kommen immer aus der Bibliothek;
//   die Anleitung erklärt sie nur. Ändert sich die Bibliothek, die Seite neu bauen (der Test prüft das).
// Andere Sprache (z. B. eine spanische Kopie als PDF):
//   node scripts/muster-lph3/build_anleitung.mjs --texte=/pfad/es.mjs --out=/pfad/datei.html
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const lies=p=>JSON.parse(fs.readFileSync(path.join(REPO,p),'utf8'));
export const ZIEL='planner-lph3-hilfe.html';
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const datum=(iso,j=false)=>{if(!iso)return '';const [y,m,d]=iso.split('-');return d+'.'+m+'.'+(j?y:'')};

export function daten(){
  const bib=lies('app/data/muster-planner-lph3-v0.3.json');
  const tpl=lies('supabase/seed/terminplan-templates.json').find(x=>x.phase==='LPH3');
  const wbs=new Map(tpl.state.groups.map(g=>[g.id,g.wbs])),n={},vorgang=new Map();
  for(const t of tpl.state.tasks){n[t.group]=(n[t.group]||0)+1;
    vorgang.set(t.id,{...t,psp:wbs.get(t.group)+'.'+String(n[t.group]).padStart(2,'0'),ms:(/^(M\d+A?) · /.exec(t.name)||[])[1]||null})}
  return {bib,tpl,vorgang};
}

// Baut die Seite. texte: Erklärungen und Oberflächentexte einer Sprache; anhang: optionale Änderungsliste (HTML).
export function baue(texte,{bib,tpl,vorgang}=daten(),anhang=''){
  const L=texte.ui,karten=bib.buckets.flatMap(b=>b.tasks.map(t=>({...t,bucket:b})));
  const karteVon=new Map(karten.map(k=>[k.id,k]));
  const erzeuger=new Map();for(const k of karten)for(const e of k.produces)erzeuger.set(e,k);
  const erg=new Map(bib.results.map(r=>[r.code,r]));
  const ergName=e=>{const [c,s]=e.split('.');const r=erg.get(c);return r?(r.name+(r.states&&r.states[s]&&Object.keys(r.states).length>1?' · '+r.states[s]:'')):e};
  const kartenLink=id=>'<a href="#'+esc(id)+'">'+esc(id)+'</a>';
  const vg=id=>{const v=vorgang.get(id);return v?(v.ms?'<strong>'+esc(v.ms)+'</strong> ':'')+esc(v.ms?v.name.replace(/^M\d+A? · /,''):v.name)+' <span class="pl-meta">('+esc(v.psp)+', '+L.muster+' '+(v.type==='milestone'?datum(v.end):datum(v.start)+'–'+datum(v.end))+')</span>':esc(id)};
  const schritt=s=>L.schritte[s]||s;
  const erkl=(code,wert)=>{
    if(wert==null)return '';
    if(typeof wert==='string'&&wert.startsWith('=')){const key=wert.slice(1);const g=texte.themenpaket.schritte[key];
      if(!g)throw new Error('Themenpaket-Schritt fehlt: '+key+' ('+code+')');
      return '<p class="pl-erkl">'+L.wieJedesPaket+' <a href="#themenpaket">'+esc(g.titel)+'</a>.</p>'}
    const [e,b]=Array.isArray(wert)?wert:[wert];
    return '<p class="pl-erkl">'+e+'</p>'+(b?'<p class="pl-bsp"><span>'+L.beispiel+'</span> '+b+'</p>':'');
  };
  const fehlend=[];
  const karteHtml=k=>{
    const t=texte.karten[k.id]||{};if(!texte.karten[k.id])fehlend.push(k.id);
    const eintraege=k.checks.map((text,i)=>{
      const code=k.checkCodes[i],nr=code.slice(-2),block=k.checkBlocks[i],w=(t.pp||{})[nr];
      if(w==null&&!block)fehlend.push(code);
      const chip=block?' <a class="pl-chip" href="#baustein-'+block.toLowerCase()+'">'+L.baustein+' '+esc(block)+'</a>':'';
      return {code,html:'<li id="'+esc(code)+'"><span class="pl-nr">'+nr+'</span><div><p class="pl-pp" lang="de">'+esc(text)+chip+'</p>'+
        (w!=null?erkl(code,w):'<p class="pl-erkl">'+(texte.bausteine[block]?.kurz||'')+'</p>')+'</div></li>'};
    });
    // Gestrichene Prüfpunkte bleiben mit ihrer Nummer sichtbar (Codes werden nie neu vergeben).
    for(const [c,g] of Object.entries(bib.retired.pruefpunkte||{}).filter(([c])=>c.startsWith(k.id+'-'))){
      const nr=c.slice(-2);
      eintraege.push({code:c,html:'<li id="'+esc(c)+'" class="pl-weg"><span class="pl-nr">'+nr+'</span><div><p class="pl-pp">'+L.gestrichen+'</p><p class="pl-erkl">'+((t.gestrichen||{})[nr]||esc(g))+'</p></div></li>'});
    }
    const pp=eintraege.sort((a,b)=>a.code.localeCompare(b.code)).map(x=>x.html);
    const s=k.schedule,wann=[];
    if(s.executes.length)wann.push(L.fuehrtAus+': '+s.executes.map(vg).join('; '));
    if(s.anchor)wann.push(L.faelligMit+' '+vg(s.anchor.taskId));
    if(s.waitsFor.length)wann.push(L.wartetAuf+': '+s.waitsFor.map(vg).join('; '));
    const braucht=k.requires.map(e=>{const p=erzeuger.get(e);return esc(ergName(e))+' <span class="pl-meta">('+(p?kartenLink(p.id):esc(e))+')</span>'});
    const bedingt=/^Bedingt/.test(k.scope)||(k.condition&&!/^P-DIS/.test(k.condition));
    const kopf=[esc(k.id),esc(schritt(k.step))].concat(k.labels.includes('Abgabe')?['<span class="pl-tag">'+L.abgabe+'</span>']:[])
      .concat(bedingt?['<span class="pl-tag pl-tag-b">'+L.bedingt+'</span>']:[]);
    return '<article class="pl-karte" id="'+esc(k.id)+'">'+
      '<p class="pl-kopf">'+kopf.join(' · ')+'</p><h3 lang="de">'+esc(k.title)+'</h3>'+
      (t.zweck?'<p class="pl-zweck">'+t.zweck+'</p>':'')+(t.beispiel?'<p class="pl-bsp"><span>'+L.beispiel+'</span> '+t.beispiel+'</p>':'')+
      '<dl class="pl-daten">'+
        '<dt>'+L.ergebnis+'</dt><dd lang="de">'+esc(k.result)+'</dd>'+
        '<dt>'+L.wer+'</dt><dd lang="de">'+esc(k.owner)+(k.review&&k.review!=='–'?' · '+L.pruefung+': '+esc(k.review):'')+(k.participants&&k.participants!=='–'?' · '+L.beteiligte+': '+esc(k.participants):'')+'</dd>'+
        '<dt>'+L.anwendbar+'</dt><dd lang="de">'+esc(k.scope)+(k.condition?' <span class="pl-meta">('+esc(k.condition)+')</span>':'')+'</dd>'+
        (wann.length?'<dt>'+L.wann+'</dt><dd>'+wann.join('<br>')+'</dd>':'')+
        (braucht.length?'<dt>'+L.braucht+'</dt><dd>'+braucht.join(' · ')+'</dd>':'')+
        '<dt>'+L.fertig+'</dt><dd lang="de">'+esc(k.doneWhen)+'</dd>'+
        '<dt>'+L.grundlage+'</dt><dd lang="de" class="pl-meta">'+esc(k.basis)+'</dd>'+
      '</dl><ol class="pl-liste">'+pp.join('')+'</ol></article>';
  };
  const bucketHtml=b=>{
    const t=texte.buckets?.[b.id]||{};
    const refs=b.scheduleReferences.map(r=>'<tr><td>'+esc(L.rollen[r.role]||r.role)+'</td><td>'+vg(r.taskId)+'</td></tr>').join('');
    return '<section class="kap" id="'+esc(b.id)+'"><p class="kicker">'+L.abgabe+' '+esc(b.id)+' · '+L.an+' '+esc(L.empfaenger[b.recipient]||b.recipient)+'</p>'+
      '<h2 lang="de">'+esc(b.title)+'</h2><p lang="de">'+esc(b.summary)+'</p>'+(t.einleitung||'')+
      '<div class="a-tab-wrap"><table class="a-tab"><tbody>'+refs+'</tbody></table></div>'+
      b.tasks.map(k=>karteHtml(karteVon.get(k.id))).join('')+(t.nachwort||'')+'</section>';
  };
  // Tabellen für Teil I aus Bibliothek und Muster-Terminplan
  const tabAbgaben='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.abgabe+'</th><th>'+L.spalten.an+'</th><th>'+L.spalten.ausgabe+'</th><th>'+L.spalten.abschluss+'</th><th class="num">'+L.spalten.karten+'</th></tr></thead><tbody>'+
    bib.buckets.map(b=>{const r=role=>b.scheduleReferences.find(x=>x.role===role);const kurz=x=>{const v=vorgang.get(x.taskId);return esc(v.ms||v.psp)+' <span class="pl-meta">'+datum(v.end)+'</span>'};
      return '<tr><td><a href="#'+b.id+'">'+esc(b.id)+'</a> · <span lang="de">'+esc(b.title)+'</span></td><td>'+esc(L.empfaenger[b.recipient]||b.recipient)+'</td><td>'+kurz(r('Ausgabe'))+'</td><td>'+kurz(r('Abschluss'))+'</td><td class="num">'+b.tasks.length+'</td></tr>'}).join('')+
    '</tbody></table></div>';
  const tabParameter='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.parameter+'</th><th>'+L.spalten.werte+'</th><th>'+L.spalten.wirkung+'</th></tr></thead><tbody>'+
    bib.parameters.map(p=>'<tr><td><strong>'+esc(p.code)+'</strong><br><span lang="de">'+esc(p.name)+'</span></td><td lang="de">'+esc(p.values)+'</td><td>'+(texte.parameter?.[p.code]||'<span lang="de">'+esc(p.effect)+'</span>')+'</td></tr>').join('')+'</tbody></table></div>';
  const ms=[...vorgang.values()].filter(v=>v.ms).sort((a,b)=>a.end.localeCompare(b.end)||a.ms.localeCompare(b.ms));
  const kartenZu=id=>karten.filter(k=>k.schedule.executes.includes(id)||k.schedule.anchor?.taskId===id||k.schedule.waitsFor.includes(id)).map(k=>kartenLink(k.id));
  const tabMeilensteine='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.ms+'</th><th>'+L.spalten.muster+'</th><th>'+L.spalten.bedeutung+'</th><th>'+L.spalten.karten+'</th></tr></thead><tbody>'+
    ms.map(v=>'<tr><td><strong>'+esc(v.ms)+'</strong></td><td class="num">'+datum(v.end,true)+'</td><td lang="de">'+esc(v.name.replace(/^M\d+A? · /,''))+(texte.meilensteine?.[v.ms]?'<small>'+texte.meilensteine[v.ms]+'</small>':'')+'</td><td>'+kartenZu(v.id).join(' ')+'</td></tr>').join('')+'</tbody></table></div>';
  const bausteine='<div class="a-tab-wrap"><table class="a-tab"><tbody>'+Object.entries(texte.bausteine).map(([k,v])=>
    '<tr id="baustein-'+k.toLowerCase()+'"><td><strong>'+esc(k)+'</strong></td><td><strong>'+v.titel+'</strong><br>'+v.text+'</td></tr>').join('')+'</tbody></table></div>';
  const ersetzen=html=>html.replace(/\{\{(\w+)\}\}/g,(_,k)=>({ABGABEN:tabAbgaben,PARAMETER:tabParameter,MEILENSTEINE:tabMeilensteine,BAUSTEINE:bausteine,
    VERSION:esc(bib.version.replace(/-draft$/,'')),KARTEN:String(karten.length),PRUEFPUNKTE:String(karten.reduce((s,k)=>s+k.checks.length,0)),
    TERMINPLAN:esc(tpl.version),STAND:esc(texte.stand)}[k]??'{{'+k+'}}'));
  const sprung='<nav class="a-sprung" aria-label="'+L.abgaben+'">'+bib.buckets.map(b=>'<a href="#'+b.id+'">'+b.id+' · <span lang="de">'+esc(b.title)+'</span></a>').join('')+'</nav>';
  const html='<!doctype html>\n<html lang="'+texte.sprache+'">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+
    '<title>'+esc(texte.titel)+'</title>\n<meta name="description" content="'+esc(texte.beschreibung)+'">\n'+
    '<link rel="stylesheet" href="./shared/minds-design-tokens.css?v=4">\n<link rel="stylesheet" href="./anleitung.css?v=office8">\n<style>'+STIL+'</style>\n</head>\n<body>\n'+
    '<header class="a-top"><div class="a-top-in"><span class="a-brand">'+esc(L.marke)+'</span><a class="a-back" href="./muster-planner.html">'+esc(L.zurueck)+'</a></div></header>\n<main class="a-wrap">\n'+
    ersetzen(texte.einleitung)+'\n'+ersetzen(texte.teil1)+'\n'+
    '<section class="kap" id="karten"><p class="kicker">'+L.teil2kicker+'</p><h2>'+L.teil2titel+'</h2>'+ersetzen(texte.teil2)+sprung+'</section>\n'+
    bib.buckets.map(bucketHtml).join('\n')+'\n'+ersetzen(texte.teil3)+'\n'+(anhang||'')+'\n'+
    '<footer class="a-fuss">'+ersetzen(texte.fuss)+'</footer>\n</main>\n</body>\n</html>\n';
  if(fehlend.length)throw new Error('Erklärung fehlt für: '+fehlend.join(', '));
  return html;
}

// Seitenspezifische Gestaltung; Farben nur aus shared/minds-design-tokens.css.
const STIL=`
.pl-karte{background:var(--m-paper);border:1px solid var(--m-border);border-radius:17px;padding:20px 22px 8px;margin:18px 0;max-width:1000px;scroll-margin-top:70px}
.pl-karte h3{margin:2px 0 8px}
.pl-kopf{font-size:12px;letter-spacing:.06em;color:var(--m-ink-faint);font-weight:700;margin:0;font-variant-numeric:tabular-nums}
.pl-tag{display:inline-block;font-size:11px;letter-spacing:0;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--m-blue-wash);color:var(--m-blue)}
.pl-tag-b{background:var(--m-attention-soft);color:var(--m-attention)}
.pl-zweck{font-size:16px;max-width:820px}
.pl-daten{display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 16px;margin:6px 0 14px;font-size:14px;max-width:920px}
.pl-daten dt{color:var(--m-ink-soft);font-weight:600}
.pl-daten dd{margin:0}
.pl-meta{color:var(--m-ink-soft);font-size:13px}
.pl-liste{list-style:none;margin:0;padding:0;border-top:1px solid var(--m-border-soft)}
.pl-liste li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px;padding:14px 0;border-bottom:1px solid var(--m-border-soft);scroll-margin-top:70px}
.pl-liste li:last-child{border-bottom:0}
.pl-liste li:target{background:var(--m-blue-wash);border-radius:10px}
.pl-nr{font-weight:700;font-variant-numeric:tabular-nums;color:var(--m-ink-soft);font-size:14px;padding-top:2px}
.pl-pp{font-weight:600;margin:0 0 6px;max-width:860px;line-height:1.45}
.pl-erkl{margin:0 0 6px;max-width:860px;font-size:15px}
.pl-bsp{margin:0 0 6px;max-width:860px;font-size:14px;color:var(--m-ink-soft)}
.pl-bsp span{font-weight:700;color:var(--m-ink)}
.pl-chip{display:inline-block;margin-left:8px;font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--m-fill);color:var(--m-ink-soft);vertical-align:1px}
.pl-weg .pl-pp,.pl-weg .pl-nr{color:var(--m-ink-faint);font-weight:600}
.pl-kette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0 26px;max-width:1000px}
.pl-kette div{background:var(--m-paper);border:1px solid var(--m-border);border-radius:14px;padding:14px 16px;font-size:14px;position:relative}
.pl-kette div strong{display:block;font-size:16px;margin-bottom:2px}
.pl-kette div code{font-size:12px;color:var(--m-blue)}
.pl-kette div:not(:last-child)::after{content:"›";position:absolute;right:-9px;top:50%;transform:translateY(-50%);color:var(--m-ink-faint);font-size:18px}
@media(max-width:760px){.pl-daten{grid-template-columns:minmax(0,1fr)}.pl-daten dt{margin-top:6px}.pl-kette{grid-template-columns:minmax(0,1fr)}.pl-kette div::after{display:none}}
@media print{.pl-karte{break-inside:auto;border-color:var(--m-border-soft)}.pl-liste li{break-inside:avoid}.a-sprung{display:none}}
`;

const istHaupt=process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url;
if(istHaupt){
  const arg=k=>(process.argv.find(a=>a.startsWith('--'+k+'='))||'').slice(k.length+3)||null;
  const textePfad=arg('texte')||path.join(REPO,'scripts/muster-lph3/anleitung/de.mjs');
  const texte=(await import(pathToFileURL(path.resolve(textePfad)).href)).default;
  const anhangPfad=arg('anhang');
  const anhang=anhangPfad?fs.readFileSync(anhangPfad,'utf8'):'';
  const out=arg('out')||path.join(REPO,ZIEL);
  fs.writeFileSync(out,baue(texte,daten(),anhang));
  console.log('geschrieben:',path.relative(process.cwd(),out));
}
