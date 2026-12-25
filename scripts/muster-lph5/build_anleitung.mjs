// TBA Office · Anleitung zum Planner LPH 5 (Muster-Planner, Aufgabenbibliothek), 20.12.2026.
// Aufruf aus dem Repo:  node scripts/muster-lph5/build_anleitung.mjs
//   schreibt planner-lph5-hilfe.html aus app/data/muster-planner-lph5-v0.1.json (Karten, Prüfpunkte),
//   supabase/seed/terminplan-templates.json (Vorgänge, Mustertermine) und den Erklärungen in
//   scripts/muster-lph5/anleitung/de.mjs, dazu shared/codes-lph5.js (Bedeutung und Anker jedes Codes L5.…).
//   Karten- und Prüfpunkttexte kommen immer aus der Bibliothek; die Anleitung erklärt sie nur. Ändert sich die
//   Bibliothek, die Seite neu bauen (der Test prüft das). Aufbau wie die Anleitung LPH 3 (scripts/muster-lph3).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {wochenAbschnitt,wochenMenue,druckAuf,recht} from '../wochen-anleitung.mjs';
import {womit,traegt} from '../womit-anleitung.mjs';

const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const lies=p=>JSON.parse(fs.readFileSync(path.join(REPO,p),'utf8'));
export const ZIEL='planner-lph5-hilfe.html';
export const CODES_ZIEL='shared/codes-lph5.js';
export const BIBLIOTHEK='app/data/muster-planner-lph5-v0.1.json';
// Kürzel der Listen (Disziplinen, Zuständigkeit, Planarten) stehen in projektdokumente-kern.js: von dort gelesen, nicht kopiert.
const KERN=createRequire(import.meta.url)(path.join(REPO,'projektdokumente-kern.js'));
// Codes der LPH 3 in den Erklärungen führen in die Anleitung LPH 3 (Bedeutung und Anker aus shared/codes-lph3.js).
const LPH3=createRequire(import.meta.url)(path.join(REPO,'shared/codes-lph3.js'));
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const datum=(iso,j=false)=>{if(!iso)return '';const [y,m,d]=iso.split('-');return d+'.'+m+'.'+(j?y:'')};

export function daten(){
  const bib=lies(BIBLIOTHEK);
  const tpl=lies('supabase/seed/terminplan-templates.json').find(x=>x.phase==='LPH5');
  const wbs=new Map(tpl.state.groups.map(g=>[g.id,g.wbs])),n={},vorgang=new Map();
  for(const t of tpl.state.tasks){n[t.group]=(n[t.group]||0)+1;
    vorgang.set(t.id,{...t,psp:wbs.get(t.group)+'.'+String(n[t.group]).padStart(2,'0'),ms:(/^(M\d+A?) · /.exec(t.name)||[])[1]||null})}
  return {bib,tpl,vorgang};
}

// Codes im Text der Anleitung (Erklärungen) werden Links: L5 auf diese Seite, L3 auf die Anleitung LPH 3.
const L5=/\bL5\.(?:[A-Z]{3}|A[1-7])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9])/g;

// Baut die Seite. texte: Erklärungen und Oberflächentexte einer Sprache.
export function baue(texte,{bib,tpl,vorgang}=daten()){
  const L=texte.ui,karten=bib.buckets.flatMap(b=>b.tasks.map(t=>({...t,bucket:b})));
  const karteVon=new Map(karten.map(k=>[k.id,k]));
  const erzeuger=new Map();for(const k of karten)for(const e of k.produces)erzeuger.set(e,k);
  const erg=new Map(bib.results.map(r=>[r.code,r]));
  const ergName=e=>{const [c,s]=e.split('.');const r=erg.get(c);
    if(!r){const k=karten.find(x=>x.id==='L5.'+e);return k?k.title:e}
    return r.name+(r.states&&r.states[s]&&Object.keys(r.states).length>1?' · '+r.states[s]:'')};
  const kartenLink=id=>'<a href="#'+esc(id)+'">'+esc(id)+'</a>';
  const vg=id=>{const v=vorgang.get(id);return v?(v.ms?'<strong>'+esc(v.ms)+'</strong> ':'')+esc(v.ms?v.name.replace(/^M\d+A? · /,''):v.name)+' <span class="pl-meta">('+esc(v.psp)+', '+L.muster+' '+(v.type==='milestone'?datum(v.end):datum(v.start)+'–'+datum(v.end))+')</span>':esc(id)};
  const schritt=s=>L.schritte[s]||s;
  const erkl=(code,wert)=>{
    if(wert==null)return '';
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
      return {code,html:'<li id="'+esc(code)+'"><span class="pl-nr">'+nr+'</span><div><p class="pl-pp" lang="de">'+esc(text)+chip+traegt(code)+'</p>'+
        (w!=null?erkl(code,w):'<p class="pl-erkl">'+(texte.bausteine[block]?.kurz||'')+'</p>')+'</div></li>'};
    });
    for(const c of Object.keys(bib.retired.pruefpunkte||{}).filter(c=>c.startsWith(k.id+'-'))){
      const nr=c.slice(-2);
      eintraege.push({code:c,html:'<li id="'+esc(c)+'" class="pl-weg"><span class="pl-nr">'+nr+'</span><div><p class="pl-pp">'+L.gestrichen+'</p></div></li>'});
    }
    const pp=eintraege.sort((a,b)=>a.code.localeCompare(b.code)).map(x=>x.html);
    const s=k.schedule,wann=[];
    if(s.executes.length)wann.push(L.fuehrtAus+': '+s.executes.map(vg).join('; '));
    if(s.anchor)wann.push(L.faelligMit+' '+vg(s.anchor.taskId));
    if(s.waitsFor.length)wann.push(L.wartetAuf+': '+s.waitsFor.map(vg).join('; '));
    const braucht=k.requires.map(e=>{const p=erzeuger.get(e);return esc(ergName(e))+' <span class="pl-meta">('+(p?kartenLink(p.id):esc(e))+')</span>'});
    const bedingt=/^Bedingt/.test(k.scope)||!!k.condition;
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
        womit(k.id)+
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
  const kurz=x=>{if(!x)return '–';const v=vorgang.get(x.taskId);return esc(v.ms||v.psp)+' <span class="pl-meta">'+datum(v.end)+'</span>'};
  const tabAbgaben='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.abgabe+'</th><th>'+L.spalten.an+'</th><th>'+L.spalten.ausgabe+'</th><th>'+L.spalten.abschluss+'</th><th class="num">'+L.spalten.karten+'</th></tr></thead><tbody>'+
    bib.buckets.map(b=>{const r=role=>b.scheduleReferences.find(x=>x.role===role);
      return '<tr><td><a href="#'+b.id+'">'+esc(b.id)+'</a> · <span lang="de">'+esc(b.title)+'</span></td><td>'+esc(L.empfaenger[b.recipient]||b.recipient)+'</td><td>'+kurz(r('Ausgabe'))+'</td><td>'+kurz(r('Abschluss'))+'</td><td class="num">'+b.tasks.length+'</td></tr>'}).join('')+
    '</tbody></table></div>';
  const tabParameter='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.parameter+'</th><th>'+L.spalten.werte+'</th><th>'+L.spalten.wirkung+'</th></tr></thead><tbody>'+
    bib.parameters.map(p=>'<tr><td><strong>'+esc(p.code)+'</strong><br><span lang="de">'+esc(p.name)+'</span></td><td lang="de">'+esc(p.values)+'</td><td>'+(texte.parameter?.[p.code]||'<span lang="de">'+esc(p.effect)+'</span>')+'</td></tr>').join('')+'</tbody></table></div>';
  const ms=[...vorgang.values()].filter(v=>v.ms).sort((a,b)=>a.end.localeCompare(b.end)||a.ms.localeCompare(b.ms));
  const kartenZu=id=>karten.filter(k=>k.schedule.executes.includes(id)||k.schedule.anchor?.taskId===id||k.schedule.waitsFor.includes(id)).map(k=>kartenLink(k.id));
  const tabMeilensteine='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th>'+L.spalten.ms+'</th><th>'+L.spalten.muster+'</th><th>'+L.spalten.bedeutung+'</th><th>'+L.spalten.karten+'</th></tr></thead><tbody>'+
    ms.map(v=>'<tr><td><strong>'+esc(v.ms)+'</strong></td><td class="num">'+datum(v.end,true)+'</td><td lang="de">'+esc(v.name.replace(/^M\d+A? · /,''))+(texte.meilensteine?.[v.ms]?'<small>'+texte.meilensteine[v.ms]+'</small>':'')+'</td><td>'+kartenZu(v.id).join(' ')+'</td></tr>').join('')+'</tbody></table></div>';
  // Grundleistungen der HOAI Anlage 10 LPH 5 mit den Karten, die sie erarbeiten (aus dem Feld hoai der Bibliothek).
  const tabHoai='<div class="a-tab-wrap"><table class="a-tab"><thead><tr><th></th><th>'+L.spalten.grundleistung+'</th><th>'+L.spalten.heisst+'</th><th>'+L.spalten.karten+'</th></tr></thead><tbody>'+
    Object.entries(texte.hoai).map(([g,[kurzfassung,heisst]])=>'<tr id="hoai-'+g+'"><td><strong>'+g+')</strong></td><td lang="de">'+esc(kurzfassung)+'</td><td>'+heisst+'</td><td>'+
      karten.filter(k=>k.hoai.includes(g)).map(k=>kartenLink(k.id)).join(' ')+'</td></tr>').join('')+'</tbody></table></div>';
  const bausteine='<div class="a-tab-wrap"><table class="a-tab"><tbody>'+Object.entries(texte.bausteine).map(([k,v])=>
    '<tr id="baustein-'+k.toLowerCase()+'"><td><strong>'+esc(k)+'</strong></td><td><strong>'+v.titel+'</strong><br>'+v.text+'</td></tr>').join('')+'</tbody></table></div>';
  // Alle Codes auf einen Blick: je Objekt eine Zeile mit Anker (code-GRU, für Abgaben ihr Kapitel), Stände und erzeugende Karte.
  const standZeile=(z,text,karte)=>'<li><strong>'+esc(z)+'</strong> '+(text?'<span lang="de">'+esc(text)+'</span> ':'')+
    (karte?'<span class="pl-meta">'+L.codes.durch+'</span> '+kartenLink(karte):'')+'</li>';
  const objekte=[...bib.results.map(r=>({code:r.code,anker:'code-'+r.code,name:r.name,
      staende:Object.keys(r.states||{}).map(z=>standZeile(z,r.states[z],r.producedBy?.[z]))})),
    ...bib.buckets.map(b=>({code:b.id,anker:b.id,name:L.abgabe+' '+b.id+' · '+b.title,
      staende:b.tasks.filter(k=>k.id.startsWith('L5.'+b.id+'.')).map(k=>standZeile(k.id.split('.')[2],schritt(bib.steps[k.id.split('.')[2]]||k.id.split('.')[2]),k.id))}))];
  const tabCodes='<div class="a-tab-wrap"><table class="a-tab pl-codes"><thead><tr><th>'+L.codes.code+'</th><th>'+L.codes.bedeutung+'</th><th>'+L.codes.staende+'</th></tr></thead><tbody>'+
    objekte.map(o=>'<tr'+(o.anker.startsWith('code-')?' id="'+esc(o.anker)+'"':'')+'><td><strong>'+(o.anker.startsWith('code-')?esc(o.code):'<a href="#'+esc(o.anker)+'">'+esc(o.code)+'</a>')+
      '</strong></td><td lang="de">'+esc(o.name)+'</td><td><ul class="pl-staende">'+o.staende.join('')+'</ul></td></tr>').join('')+'</tbody></table></div>';
  const paare=liste=>'<dl class="pl-kuerzel">'+liste.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd lang="de">'+esc(v)+'</dd></div>').join('')+'</dl>';
  const tabListen='<h4 id="kuerzel-disziplinen">'+L.codes.disziplinen+'</h4>'+paare(KERN.DISZIPLINEN)+
    '<h4 id="kuerzel-zustaendigkeit">'+L.codes.zustaendigkeit+'</h4>'+paare(KERN.LEGENDE)+
    '<h4 id="kuerzel-planarten">'+L.codes.planarten+'</h4>'+paare(KERN.PLANARTEN);
  const ersetzen=html=>html.replace(/\{\{(\w+)\}\}/g,(_,k)=>({WOCHEN_MENUE:wochenMenue,CODES:tabCodes,KUERZEL_LISTEN:tabListen,ABGABEN:tabAbgaben,PARAMETER:tabParameter,MEILENSTEINE:tabMeilensteine,BAUSTEINE:bausteine,HOAI:tabHoai,
    VERSION:esc(bib.version.replace(/-draft$/,'')),KARTEN:String(karten.length),PRUEFPUNKTE:String(karten.reduce((s,k)=>s+k.checks.length,0)),
    TERMINPLAN:esc(tpl.version),STAND:esc(texte.stand)}[k]??'{{'+k+'}}'));
  const sprung='<nav class="a-sprung" aria-label="'+L.abgaben+'">'+bib.buckets.map(b=>'<a href="#'+b.id+'">'+b.id+' · <span lang="de">'+esc(b.title)+'</span></a>').join('')+'</nav>';
  let html='<!doctype html>\n<html lang="'+texte.sprache+'">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+
    '<title>'+esc(texte.titel)+'</title>\n<meta name="description" content="'+esc(texte.beschreibung)+'">\n'+
    '<link rel="stylesheet" href="./shared/minds-design-tokens.css?v=9">\n<link rel="stylesheet" href="./anleitung.css?v=office12">\n<link rel="stylesheet" href="./shared/geraeterand.css?v=1"><script>if(window.self===window.top)document.documentElement.classList.add(\'ganz\')</script>\n<style>'+STIL+'</style>\n</head>\n<body>\n'+
    '<header class="a-top"><div class="a-top-in"><span class="a-brand">'+esc(L.marke)+'</span><a class="a-back" href="./muster-planner-lph5.html">'+esc(L.zurueck)+'</a></div></header>\n<main class="a-wrap">\n'+
    ersetzen(texte.einleitung)+'\n'+wochenAbschnitt(bib,'LPH 5')+'\n'+ersetzen(texte.teil1)+'\n'+
    '<section class="kap" id="karten"><p class="kicker">'+L.teil2kicker+'</p><h2>'+L.teil2titel+'</h2>'+ersetzen(texte.teil2)+sprung+'</section>\n'+
    bib.buckets.map(bucketHtml).join('\n')+'\n'+ersetzen(texte.teil3)+'\n'+
    '<footer class="a-fuss">'+ersetzen(texte.fuss)+'</footer>\n</main>\n'+druckAuf+recht+'</body>\n</html>\n';
  // Codes in Erklärungen, Teil I und den Parametern: nur dort, wo noch kein Link steht. L5 auf diese Seite (Karte, Prüfpunkt
  // oder Abgabe), L3 in die Anleitung LPH 3. Nicht in den Wortlauten der Bibliothek (Karten, Prüfpunkte, Tabellen).
  const ziel=m=>{
    if(m.startsWith('L3.'))return LPH3.bedeutung(m)?'./planner-lph3-hilfe.html#'+LPH3.anker(m):null;
    const k=m.replace(/-\d{2}$/,'');
    if(karteVon.has(k))return '#'+(m===k||karteVon.get(k).checkCodes.includes(m)?m:k);
    return bib.buckets.some(b=>'L5.'+b.id===m)?'#'+m.slice(3):null;
  };
  const verlinke=inhalt=>inhalt.replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|(<code>[\s\S]*?<\/code>)|\bL[35]\.(?:[A-Z]{3}|A[1-7])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9])/g,
    (m,link,code)=>link||code||(ziel(m)?'<a href="'+ziel(m)+'">'+m+'</a>':m));
  html=html.replace(/(<p class="pl-(?:erkl|bsp|zweck)">|<p>|<td>|<small>|<div class="hinweis">)([\s\S]*?)(<\/p>|<\/td>|<\/small>|<\/div>)/g,(_,a,inhalt,z)=>a+verlinke(inhalt)+z);
  if(fehlend.length)throw new Error('Erklärung fehlt für: '+fehlend.join(', '));
  return html;
}

// Seitenspezifische Gestaltung (wie die Anleitung LPH 3); Farben nur aus shared/minds-design-tokens.css.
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
.pl-codes td{vertical-align:top}
.pl-codes tr:target td{background:var(--m-blue-wash)}
.pl-codes tr{scroll-margin-top:70px}
.pl-staende{list-style:none;margin:0;padding:0}
.pl-staende li{margin:0 0 3px}
.pl-kuerzel{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 18px;margin:6px 0 16px;max-width:1000px}
.pl-kuerzel div{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;padding:5px 0;border-bottom:1px solid var(--m-border-soft)}
.pl-kuerzel dt{font-weight:700}
.pl-kuerzel dd{margin:0}
.pl-kette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0 26px;max-width:1000px}
.pl-kette div{background:var(--m-paper);border:1px solid var(--m-border);border-radius:14px;padding:14px 16px;font-size:14px;position:relative}
.pl-kette div strong{display:block;font-size:16px;margin-bottom:2px}
.pl-kette div code{font-size:12px;color:var(--m-blue)}
.pl-kette div:not(:last-child)::after{content:"›";position:absolute;right:-9px;top:50%;transform:translateY(-50%);color:var(--m-ink-faint);font-size:18px}
@media(max-width:760px){.pl-daten{grid-template-columns:minmax(0,1fr)}.pl-daten dt{margin-top:6px}.pl-kette{grid-template-columns:minmax(0,1fr)}.pl-kette div::after{display:none}}
@media print{.pl-karte{break-inside:auto;border-color:var(--m-border-soft)}.pl-liste li{break-inside:avoid}.a-sprung{display:none}}
`;

// shared/codes-lph5.js: Bedeutung und Anker jedes Codes, für Karten (app/task-detail.js). Nur Daten aus der Bibliothek.
export function codesModul({bib}=daten()){
  const karten=bib.buckets.flatMap(b=>b.tasks);
  const pp=k=>Math.max(0,...k.checkCodes.map(c=>Number(c.slice(-2))),...Object.keys(bib.retired.pruefpunkte||{}).filter(c=>c.startsWith(k.id+'-')).map(c=>Number(c.slice(-2))));
  const json=o=>JSON.stringify(o);
  const ERGEBNISSE=Object.fromEntries(bib.results.map(r=>[r.code,[r.name,r.states||{}]]));
  const KARTEN=Object.fromEntries(karten.map(k=>[k.id,[k.title,pp(k)]]));
  const ABGABEN=Object.fromEntries(bib.buckets.map(b=>[b.id,b.title]));
  const SCHRITTE=Object.fromEntries(Object.entries(bib.steps).filter(([k])=>k!=='E'));
  return String.raw`// TBA Office · Codes der Aufgabenbibliothek LPH 5 v${bib.version.replace(/-draft$/,'')}: Bedeutung und Anker in der Anleitung.
// Gebaut von scripts/muster-lph5/build_anleitung.mjs aus app/data/muster-planner-lph5-v0.1.json – nicht von Hand ändern
// (der Test prüft, dass die Datei aktuell ist). Karten (app/task-detail.js) verlinken so jeden Code auf seine Erklärung in
// planner-lph5-hilfe.html; die Tabelle «Alle Codes» dort ist die eine Stelle für alles.
(function(g){'use strict';
const ERGEBNISSE=${json(ERGEBNISSE)};
const KARTEN=${json(KARTEN)};
const ABGABEN=${json(ABGABEN)};
const SCHRITTE=${json(SCHRITTE)};
// L5.<Objekt>[.<Zustand>][-NN]: Objekt drei Buchstaben oder A1 … A7; Zustand 1–3 oder PRF, AUS, ABS; NN der Prüfpunkt.
const TEIL=/^L5\.([A-Z]{3}|A[1-7])(?:\.([1-3]|PRF|AUS|ABS))?(?:-(\d{2}))?$/;
const MUSTER=/\bL5\.(?:[A-Z]{3}|A[1-7])(?:\.(?:[1-3]|PRF|AUS|ABS))?(?:-\d{2})?(?![A-Za-z0-9]|[.-][A-Za-z0-9])/g;
function bedeutung(code){
  const m=TEIL.exec(String(code||''));if(!m)return '';
  const [,o,z,p]=m,k=z&&KARTEN['L5.'+o+'.'+z];
  let t=k?'Karte «'+k[0]+'»':/^A\d$/.test(o)?(ABGABEN[o]?'Abgabe '+o+' · '+ABGABEN[o]+(z?' · '+(SCHRITTE[z]||z):''):'')
    :ERGEBNISSE[o]?ERGEBNISSE[o][0]+(z&&ERGEBNISSE[o][1][z]?' · '+ERGEBNISSE[o][1][z]:''):'';
  if(!t)return '';
  if(p)t=k&&Number(p)<=k[1]?'Prüfpunkt '+p+' der '+t:'';
  return t;
}
// Karte und Prüfpunkt haben einen eigenen Anker, eine Abgabe ihr Kapitel, ein Ergebnis seine Zeile in «Alle Codes».
function anker(code){
  const m=TEIL.exec(String(code||''));if(!m)return 'alle-codes';
  const k='L5.'+m[1]+'.'+m[2];
  if(m[2]&&KARTEN[k])return m[3]&&Number(m[3])<=KARTEN[k][1]?code:k;
  return /^A\d$/.test(m[1])?m[1]:'code-'+m[1];
}
const attr=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function finde(text){return [...new Set(String(text||'').match(MUSTER)||[])].filter(bedeutung)}
// Nur für maskierten Text ohne Tags: jeder bekannte Code wird ein Link (neuer Tab) mit seiner Bedeutung als Titel.
function verlinke(html,basis='./'){
  return String(html??'').replace(MUSTER,c=>{const b=bedeutung(c);return b?'<a class="lph5-code" href="'+basis+'planner-lph5-hilfe.html#'+anker(c)+
    '" target="_blank" rel="noopener" title="'+attr(c+': '+b)+'">'+c+'</a>':c});
}
const api=Object.freeze({version:${json(bib.version.replace(/-draft$/,''))},ERGEBNISSE,KARTEN,ABGABEN,bedeutung,anker,finde,verlinke});
g.TBA_LPH5_CODES=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
`;
}

const istHaupt=process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url;
if(istHaupt){
  const arg=k=>(process.argv.find(a=>a.startsWith('--'+k+'='))||'').slice(k.length+3)||null;
  const textePfad=arg('texte')||path.join(REPO,'scripts/muster-lph5/anleitung/de.mjs');
  const texte=(await import(pathToFileURL(path.resolve(textePfad)).href)).default;
  const out=arg('out')||path.join(REPO,ZIEL);
  fs.writeFileSync(out,baue(texte,daten()));
  console.log('geschrieben:',path.relative(process.cwd(),out));
  if(!arg('out')){fs.writeFileSync(path.join(REPO,CODES_ZIEL),codesModul());console.log('geschrieben:',CODES_ZIEL)}
}
