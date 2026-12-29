/* TBA Office · Modell: der Bauzeitenplan am Haus (29.12.2026, Claude, Auftrag Gari). Jedes Bauteil findet den Vorgang, in dem es entsteht, und die, die danach an ihm
   arbeiten: über sein Gewerk (gewerke.js, wie in der Kostenberechnung), seine Art und sein Geschoss. Verknüpft wird nichts von Hand. Innerhalb eines Vorgangs wächst das
   Haus von unten nach oben, im Verhältnis der Mengen. Was keinen Vorgang findet, wird genannt, nie geschätzt.
     gewerke    welche Gewerke an einem Bauteil arbeiten → [{code, kg, titel, sicher}]
     ablauf     der ganze Plan am Haus → {von, bis, teile: Map(id → [{von, bis, v, eigen}]), vorgaenge, meilensteine, ohneTeil, ohneTermin}
     hinten     was hinter dem Plan liegt
     stand      ein Bauteil an einem Tag: 'kommt', 'jetzt' oder 'da'
     zeitraum   dasselbe für einen Bauteiltyp, wenn die Bauteile selbst nicht da sind (der Assistent liest nur die Mengen)
     vergaben   wie weit jedes Gewerk vergeben ist → Map(code → {stufe, dann: [Schritt, Tag], spaet, auftrag, versand, bieter}); satz sagt es in Worten
     jeGewerk   was jedes Gewerk am Haus kostet und an welchen Bauteilen es arbeitet
   Rein, ohne DOM und Netz (Browser: window.TBA_MODELL_ABLAUF, Node: module.exports). Tage sind ganze Zahlen seit dem 1.1.1970. */
(function(root,factory){
  const node=typeof module==='object'&&module.exports,api=factory(node?require('./gewerke.js'):root.TBA_GEWERKE);if(node)module.exports=api;else root.TBA_MODELL_ABLAUF=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
const s=v=>v===null||v===undefined?'':String(v).trim(),ISO=/^\d{4}-\d\d-\d\d$/,nr=t=>ISO.test(s(t))?Math.round(Date.parse(t+'T00:00:00Z')/864e5):null,tag=n=>new Date(n*864e5).toISOString().slice(0,10);

/* ---------- Welche Gewerke ---------- */
/* e: ein Bauteil aus modell-verbund.js, g: seine Gruppe, stoffe: was die Schichten im Modell sind. Zuerst zählt, was die Kostenberechnung sagt; ohne Position die Regel des
   Büros für seine Kostengruppe. Ein Fußboden ist im Modell ein Stück und auf der Baustelle mehrere Gewerke: Sie stehen in seinen Schichten. */
function gewerke(e,g,{katalog=G.index(null),stoffe=[]}={}){
  const out=[],lagen=[...(g.aufbau?.schichten||[]).map(x=>s(x?.n)),...stoffe].filter(Boolean),nimm=(code,kg,titel,sicher)=>{if(code&&!out.some(x=>x.code===code&&x.kg===s(kg)))out.push({code,kg:s(kg),titel:s(titel),sicher})};
  for(const q of g.positionen||[]){if(q.teile&&!q.teile.includes(e))continue;const w=G.wirksam(q.pos.p,{element:q.pos.titel,katalog});nimm(w.code,q.pos.p.kg,q.pos.titel,w.sicher)}
  if(/^(?:324|353)$/.test(e.kg)){const l=lagen.map(n=>[n,G.vorschlag({kg:e.kg,titel:n})]).filter(([,v])=>v.sicher&&v.code);if(l.length){for(let i=out.length-1;i>=0;i--)if(out[i].kg===e.kg&&!out[i].sicher)out.splice(i,1);for(const [n,v] of l)nimm(katalog.aufloesen(v.code),e.kg,n,true)}}
  if(!out.some(x=>x.kg===e.kg)){const v=G.vorschlag({kg:e.kg,titel:[e.aufbau,g.aufbau?.name,...lagen,e.name].filter(Boolean).join(' '),bauteiltyp:e.code});nimm(katalog.aufloesen(v.code),e.kg,'',v.sicher)}
  return out;
}

/* ---------- Welcher Vorgang ---------- */
// Auf der Baustelle, aber an keinem Bauteil: Gerüst, Reinigung, Prüfungen
const NIE=/gerüst|baustelleneinricht|vermess|verfüll|reinigung|mängel|abnahme|inbetrieb|einreguli|belegreif|trocknen|hausanschl/i;
const istFertig=t=>Number(t.progress)>=100||/^(?:erledigt|abgeschlossen)$/i.test(s(t.status))||nr(t.actualEnd)!==null;
const istBau=t=>t?.category==='bau'&&!t.lieferzeit&&!t.wartezeit&&t.type!=='milestone'&&t.group!=='g00'&&nr(t.start)!==null&&nr(t.end)!==null&&!NIE.test(s(t.name));
// Geschosse, die ein Text nennt: «Erd- und Obergeschoss» → ['eg', 'og']
const etagen=t=>{const x=s(t).toLocaleLowerCase('de'),o=[];if(/untergeschoss|\bug\b|keller/.test(x))o.push('ug');if(/erdgeschoss|\beg\b|\berd-/.test(x))o.push('eg');const n=[...x.matchAll(/(\d)\.\s*(?:og\b|obergeschoss)/g)].map(m=>m[1]+'og');if(n.length)o.push(...n);else if(/obergeschoss|\bog\b/.test(x))o.push('og');if(/dachgeschoss|\bdg\b|^dach$/.test(x))o.push('dg');return o};
const imGeschoss=(liste,wo)=>liste.some(x=>x===wo||x==='og'&&(/^\dog$/.test(wo)||wo==='dg')||wo==='og'&&/^\dog$/.test(x)||x==='ug'&&/^\dug$/.test(wo));
/* Welches Geschoss des Hauses gemeint ist: sein Name sagt es, sonst seine Höhe über dem Erdgeschoss. geschosse: von unten nach oben → [ug | eg | 1og … | dg] */
function rollen(geschosse){
  const n=geschosse.map(g=>etagen(g.name)[0]||''),nah=[...geschosse].sort((a,b)=>Math.abs(a.hoehe)-Math.abs(b.hoehe))[0],eg=(geschosse[n.indexOf('eg')]||nah)?.hoehe||0;let k=0,zuletzt=eg;
  return geschosse.map((g,i)=>{if(g.hoehe>zuletzt+1.8){k++;zuletzt=g.hoehe}return n[i]||(g.hoehe<eg-1.2?'ug':k?k+'og':'eg')});
}
const KERN='rohbau|holzbau|massive',TEIL=Object.freeze({Wand:'w[äa]nd|mauer|'+KERN,'Stütze':'stützen|'+KERN,'Träger':'träger|unterz[uü]g|stützen|'+KERN,Decke:'decke|'+KERN,Bodenplatte:'bodenplatte|fundament|gründung',Fundament:'fundament|gründung|bodenplatte',Pfahl:'pfahl|pfähle|gründung|fundament',Dach:'dach',Treppe:'treppe|'+KERN,Treppenlauf:'treppe|'+KERN,'Geländer':'geländer|brüstung',Fenster:'fenster','Tür':'tür',Fassade:'fassade|fenster',Bekleidung:'bekleidung|fassade|schalung',Aufzug:'aufzug',Kamin:'kamin','Möbel':'möbel|einbau|küche'});
const WORT=Object.fromEntries(Object.entries(TEIL).map(([k,w])=>[k,new RegExp(w,'i')])),IRGENDEIN=new RegExp(Object.values(TEIL).join('|'),'i');
// Innen oder außen, Wand oder Decke: Das sagt bei Putz, Trockenbau und Maler die Kostengruppe der Position.
const AUSSEN=/außen|aussen|fassade/i,INNEN=/innen/i,seite=kg=>/^33[5789]$/.test(kg)?'aussen':/^(?:336|34\d|35[345]|364)$/.test(kg)?'innen':'';
/* Wie gut ein Vorgang zu einem Bauteil und einem Gewerk passt; unter −3 passt er nicht. */
function passt(v,e,w){
  let p=0;const n=v.name,art=e.art,wo=e.etage,ueber=/über\s+(?:dem\s+)?(\S+)/i.exec(n)?.[1],eigen=w.kg===e.kg||!w.kg;
  if((v.group==='g05')!==/^5/.test(w.kg||e.kg))p-=6;
  if(eigen){const re=art==='Dach'&&w.code==='BM'?/dach|decke|rohbau/i:WORT[art];if(re?.test(n))p+=4;else if(IRGENDEIN.test(n))p-=4;if(/bodenplatte|fundament/i.test(n)&&!/^(?:Bodenplatte|Fundament|Pfahl)$/.test(art))p-=4}
  else{const da=seite(w.kg);if(da&&(da==='aussen'?AUSSEN:INNEN).test(n))p+=4;if(da&&(da==='aussen'?INNEN:AUSSEN).test(n))p-=6;if(/^3[56]4$/.test(w.kg)&&/decke/i.test(n))p+=3}
  if(/^4/.test(e.kg))p+=/endmontage/i.test(n)===/^(?:Leuchte|Sanitärobjekt)$/.test(art)?2:-2;
  // Ein anderes Geschoss ist ein anderer Vorgang; ohne Geschoss am Bauteil entscheidet es nichts.
  if(!wo)return p;const orte=etagen(n);if(ueber&&art==='Decke')return p+(imGeschoss(etagen(ueber),e.unter)?6:-9);if(ueber&&!/decke/i.test(ueber))p-=2;
  if(orte.length)p+=imGeschoss(orte,wo)?3:-9;return p;
}
// Hat das Gewerk im Plan keinen Vorgang, baut es ein verwandtes: ein Dach aus Beton der Rohbau, eine Abdichtung der Dachdecker.
const AUCH=Object.freeze({BM:['ZI','SB'],ZI:['BM','SB'],SB:['BM','ZI'],DA:['DAB','SP'],DAB:['DA','SP'],SP:['DA','DAB'],PU:['FA'],FA:['PU','ZI'],TB:['BM'],ES:['BO'],BO:['FL','NS','ES'],FL:['NS','BO'],NS:['FL','BO'],IT:['BT'],BT:['IT'],SL:['BT','GL'],GL:['SL'],HLS:['ELT'],MM:['ELT']});

/* ---------- Der Plan am Haus ---------- */
const alleTage=plan=>(plan?.tasks||[]).filter(t=>t&&nr(t.start)!==null&&nr(t.end)!==null);
/* Die Vorgänge am Haus, und dieselben je Gewerk. Was wirklich begonnen oder geendet hat, geht dem Plan vor. */
function amHaus(plan,katalog){
  const vorgaenge=alleTage(plan).filter(istBau).map(t=>{const von=nr(t.actualStart)??nr(t.start);return {id:s(t.id),name:s(t.name),gewerk:katalog.aufloesen(t.gewerk)||G.ausTitel(t.name),group:s(t.group),von,bis:Math.max(von,nr(t.actualEnd)??nr(t.end)),fertig:istFertig(t),stand:Number(t.progress)||0,teile:[]}}),je=new Map();
  for(const v of vorgaenge){const c=katalog.eintrag(v.gewerk)?.basis||v.gewerk;if(!je.has(c))je.set(c,[]);je.get(c).push(v)}return {vorgaenge,je};
}
/* verbund: modell-verbund.js; plan: Stand eines Bauzeitenplans; geschosse: [{name, hoehe}]; koerper: Map(id → [x0, y0, z0, x1, y1, z1]) */
function ablauf({verbund,plan,geschosse=[],koerper=new Map(),stoffe=()=>[],katalog=G.index(null)}={}){
  const etage=[...geschosse].sort((a,b)=>a.hoehe-b.hoehe),ort=rollen(etage),wo=new Map(etage.map((g,i)=>[g.name,{i,ort:ort[i],hoehe:g.hoehe}])),alle=alleTage(plan),{vorgaenge,je}=amHaus(plan,katalog);
  const suche=(l,e,w,ab=-3)=>{let best=null,mal=ab-1e-9;for(const v of l||[]){const p=passt(v,e,w);if(p>mal||p===mal&&best&&v.von<best.von){best=v;mal=p}}return best};
  const teile=new Map(),ohneTermin=[],arbeit=new Map();
  for(const g of verbund?.gruppen||[])for(const x of g.teile){
    const q=wo.get(x.geschoss)||{i:0,ort:'',hoehe:0},b=koerper.get(x.id),e={...x,etage:q.ort,unter:''};
    // Eine Decke ist der Boden des Geschosses auf ihrer Oberkante; «über» heißt sie nach dem darunter.
    if(x.art==='Decke'){const oben=b?b[5]:q.hoehe,i=etage.findIndex(h=>Math.abs(h.hoehe-oben)<.8);e.unter=ort[(i<0?q.i:i)-1]||''}
    const l=[],w=gewerke(x,g,{katalog,stoffe:stoffe(x.id)}).map(y=>({...y,code:katalog.eintrag(y.code)?.basis||y.code})),eigen=new Set(),nimm=(v,y)=>{if(!v)return;if(!l.includes(v))l.push(v);if(y.kg===e.kg)eigen.add(v)};for(const y of w)nimm(suche(je.get(y.code),e,y),y);
    if(!l.length)for(const y of w.filter(y=>y.kg===e.kg))for(const c of AUCH[y.code]||[]){const v=suche(je.get(c),e,{...y,code:c},0);if(v){nimm(v,y);break}}
    if(!l.length){ohneTermin.push(x.id);continue}for(const v of l){if(!arbeit.has(v))arbeit.set(v,[]);arbeit.get(v).push({id:x.id,eigen:eigen.has(v),z:b?b[2]:q.i*3,quer:b?b[0]+b[1]:0,w:Math.max(.05,x.v||(x.f||0)*.1||(x.l||0)*.05||.2)})}
  }
  // In einem Vorgang nacheinander: von unten nach oben, in einer Höhe von einer Ecke zur anderen, jedes so lange wie sein Anteil
  for(const [v,l] of arbeit){
    l.sort((a,b)=>Math.round(a.z*5)-Math.round(b.z*5)||a.quer-b.quer||a.id-b.id);const ganz=l.reduce((n,x)=>n+x.w,0),tage=v.bis-v.von+1;let bis=0;
    for(const x of l){const von=Math.floor(bis/ganz*tage+1e-9);bis+=x.w;const e={von:v.von+Math.min(von,tage-1),bis:v.von+Math.min(tage-1,Math.max(von,Math.ceil(bis/ganz*tage-1e-9)-1)),v,eigen:x.eigen};if(!teile.has(x.id))teile.set(x.id,[]);teile.get(x.id).push(e);v.teile.push(x.id)}
  }
  for(const l of teile.values())l.sort((a,b)=>a.von-b.von);
  const meilensteine=alle.filter(t=>t.type==='milestone'&&t.group!=='g00'&&!/^entscheidung/i.test(s(t.name))).map(t=>({name:s(t.name),tag:nr(t.start)})).sort((a,b)=>a.tag-b.tag),tage=[...vorgaenge.flatMap(v=>[v.von,v.bis]),...meilensteine.map(m=>m.tag)];
  vorgaenge.sort((a,b)=>a.von-b.von||a.bis-b.bis);
  return {von:tage.length?Math.min(...tage):0,bis:tage.length?Math.max(...tage):0,teile,vorgaenge,meilensteine,ohneTeil:vorgaenge.filter(v=>!v.teile.length),ohneTermin,gefuehrt:vorgaenge.some(v=>v.fertig||v.stand>0)};
}
/* Von wann bis wann die Gewerke, die einen Bauteiltyp herstellen, daran bauen → {von, bis, namen} oder null. Nennt der Plan Geschosse, zählen alle zusammen. */
function zeitraum({gruppe:g,plan,katalog=G.index(null)}){
  const e={...g.teile[0],etage:'',unter:''},{je}=amHaus(plan,katalog),da=new Set(),w=gewerke(g.teile[0],g,{katalog}).filter(y=>y.kg===e.kg).map(y=>({...y,code:katalog.eintrag(y.code)?.basis||y.code}));
  const nimm=(l,y,ab)=>{const p=(l||[]).map(v=>[v,passt(v,e,y)]),best=Math.max(ab,...p.map(x=>x[1]));for(const [v,x] of p)if(x===best)da.add(v)};
  for(const y of w)nimm(je.get(y.code),y,-3);if(!da.size)for(const y of w)for(const c of AUCH[y.code]||[]){nimm(je.get(c),{...y,code:c},0);if(da.size)break}
  if(!da.size)return null;const l=[...da].sort((a,b)=>a.von-b.von);return {von:l[0].von,bis:Math.max(...l.map(v=>v.bis)),namen:l.map(v=>v.name)};
}
/* Hinter dem Plan: Vorgänge, die heute fertig sein sollten und es nicht sind. Das weiß nur ein Plan, in dem jemand den Fortschritt einträgt. */
const hinten=(x,heute)=>{const h=nr(heute);return x.gefuehrt&&h!==null?x.vorgaenge.filter(v=>!v.fertig&&v.bis<h):[]};
const stand=(l,n)=>!l?.length?'ohne':l[0].von>n?'kommt':l.some(x=>x.von<=n&&x.bis>=n)?'jetzt':'da';

/* ---------- Wie weit vergeben ---------- */
const STUFEN=Object.freeze([['auftrag','beauftragt'],['angebote','Angebote da'],['laeuft','ausgeschrieben'],['geplant','geplant'],['offen','noch offen']]),RANG=Object.fromEntries(STUFEN.map(([k],i)=>[k,i]));
/* plaene: Terminpläne [{phase, state}], lvs: [{id, ve, titel, gewerke, termine, angebot}], vergleiche: [{titel, bieter}], auftraege: aus der Kostenverfolgung [{vergabe_id, titel,
   gewerke, auftrag_cent, auftrag_am}]; je Gewerk zählt die weiteste Auskunft.
   Beauftragt oder ausgeschrieben ist, was jemand als erledigt eingetragen hat. Ein Datum allein ist ein Plan: Ist es vorbei, heißt das «zu spät», nicht «getan». */
function vergaben({plaene=[],lvs=[],vergleiche=[],auftraege=[],heute='',katalog=G.index(null)}={}){
  const je=new Map(),h=nr(heute)??Infinity,setze=(code,x)=>{const c=katalog.aufloesen(code);if(!c)return;const da=je.get(c);je.set(c,!da||RANG[x.stufe]<RANG[da.stufe]?{...da,...x}:{...x,...da})},am=t=>t.actualEnd||t.end;
  // Ein Auftrag aus der Kostenverfolgung steht fest: Sein Tag geht jedem Plan vor.
  for(const a of auftraege){if(a?.auftrag_cent===null||a?.auftrag_cent===undefined)continue;const v=lvs.find(v=>v?.id&&v.id===a.vergabe_id),l=a.gewerke?.length?a.gewerke:v?.gewerke?.length?v.gewerke:[G.ausTitel(a.titel||v?.titel)];for(const c of l)setze(c,{stufe:'auftrag',...(nr(a.auftrag_am)!==null?{auftrag:a.auftrag_am}:{})})}
  for(const p of plaene){
    const ve=new Map();
    for(const t of p?.state?.tasks||[]){
      if(nr(t?.end)===null)continue;if(t.schritt){const k=s(t.ve)||s(t.group);if(!ve.has(k))ve.set(k,{});ve.get(k)[t.schritt]??=t;continue}
      // Im Bauzeitenplan heißt der Vorgang «Vergabe …» und endet mit dem Auftrag.
      if(t.type!=='milestone'&&t.group==='g00'&&/^vergabe\b/i.test(s(t.name)))for(const c of Array.isArray(t.fuer)&&t.fuer.length?t.fuer:[t.gewerk])setze(c,istFertig(t)?{stufe:'auftrag',auftrag:am(t)}:{stufe:'geplant',auftrag:t.end});
    }
    for(const x of ve.values()){
      const a=x.auftrag,v=x.versand,codes=Array.isArray(a?.fuer)&&a.fuer.length?a.fuer:[(a||v||x.lv||{}).gewerk],da=t=>!!t&&istFertig(t),stufe=da(a)?'auftrag':da(x.angebotsabgabe)?'angebote':da(v)?'laeuft':'geplant';
      for(const c of codes)setze(c,{stufe,...(a?{auftrag:da(a)?am(a):a.end}:{}),...(v?{versand:da(v)?am(v):v.end}:{})});
    }
  }
  for(const v of vergleiche){const c=G.ausTitel(v?.titel),n=(Array.isArray(v?.bieter)?v.bieter:[]).filter(b=>s(b?.name)).length;if(c&&n)setze(c,{stufe:'angebote',bieter:n})}
  for(const v of lvs){const t=v?.termine||{};for(const c of Array.isArray(v?.gewerke)&&v.gewerke.length?v.gewerke:[G.ausTitel(v?.titel)])setze(c,{stufe:v?.angebot?'angebote':'geplant',ve:s(v?.ve),...(nr(t.auftrag)!==null?{auftrag:t.auftrag}:{}),...(nr(t.versand)!==null?{versand:t.versand}:{})})}
  // Der nächste Schritt und sein Tag
  for(const x of je.values()){x.dann=x.stufe==='auftrag'?null:x.stufe==='geplant'&&x.versand?['Versand',x.versand]:x.auftrag?['Auftrag',x.auftrag]:null;x.spaet=!!x.dann&&nr(x.dann[1])<h}
  return je;
}
/* Firmen werden hier nie genannt. da: Es gibt überhaupt Auskünfte zur Vergabe; ohne sie sagt «noch offen» nichts. */
const deTag=t=>t.slice(8,10)+'.'+t.slice(5,7)+'.'+t.slice(0,4);
function satz(v,da=true){
  if(!v)return da?'noch offen':'';if(v.stufe==='auftrag')return 'beauftragt'+(v.auftrag?' am '+deTag(v.auftrag):'');
  return [v.stufe==='angebote'?(v.bieter?v.bieter+(v.bieter===1?' Angebot':' Angebote')+' da':'Angebote da'):v.stufe==='laeuft'?'ausgeschrieben'+(v.versand?' am '+deTag(v.versand):''):'',v.dann&&v.dann[0]+(v.spaet?' war für den '+deTag(v.dann[1])+' geplant':' geplant am '+deTag(v.dann[1]))].filter(Boolean).join(', ')||'in Vorbereitung';
}
/* Je Gewerk die Summe seiner Positionen an den Bauteilen. gruppen: aus modell-verbund.js; wer(g): seine Gewerke, das erste stellt es her. */
function jeGewerk(gruppen,wer,katalog=G.index(null)){
  const je=new Map(),zu=c=>{if(!je.has(c))je.set(c,{code:c,cent:0n,gruppen:new Set(),baut:0});return je.get(c)};
  for(const g of gruppen){
    for(const q of g.positionen||[])if(q.cent!==null)zu(G.wirksam(q.pos.p,{element:q.pos.titel,katalog}).code||'').cent+=q.cent;
    wer(g).forEach((c,i)=>{const e=zu(c||'');e.gruppen.add(g);if(!i)e.baut+=g.n});
  }
  return [...je.values()].sort((a,b)=>a.cent===b.cent?b.baut-a.baut:a.cent<b.cent?1:-1);
}
return Object.freeze({gewerke,ablauf,zeitraum,hinten,stand,vergaben,satz,jeGewerk,STUFEN,nr,tag,etagen,rollen,istBau});
});
