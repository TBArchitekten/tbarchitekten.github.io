/* TBA Office · Produktbibliothek (23.11.2026, Claude; Entwurf von Gari am 23.11.2026 freigegeben).
   Gari wünschte eine Bibliothek wie bei Programa, aber für Materialien, zuerst Bodenbeläge: einmal erfassen, in jedem
   Projekt verwenden. Ansichten nach dem Entwurf: Bibliothek (Karten mit Preis und Herkunft), Produktblatt (Merkmale mit
   Seite im Datenblatt, Dokumente, Preise, Verwendung in Projekten), Datenblatt prüfen und übernehmen (die KI liest, die
   Person prüft; gespeichert wird erst dann) und von Hand anlegen. Jeder Preis trägt Art, Stand und Quelle; ein Ansatz,
   der in mehreren alten Kostenberechnungen gleich steht, zählt als eine Quelle. Daten: office_produkte und Nachbarn
   (Migration 20261123180000), Dateien im privaten Bucket «office-produkte», Leser: Edge Function office-produkt-ai.
   Seit 24.11.2026 hängt ein Produkt an seiner Firma im Herstellerkatalog (hersteller_id): Karte und Produktblatt zeigen
   deren Kontakt, ?hersteller=<id> zeigt die Produkte einer Firma.
   Reiter «Produkte» eines Projekts in Work (25.11.2026, Gari): ?projekt=<id> zeigt nur, was für dieses Projekt ausgewählt
   ist (ausgewählt wird in der Bibliothek mit «Zu Projekt»); jeder Link zwischen Bibliothek und Herstellerkatalog behält
   das Projekt, und im Rahmen springt die Seite nie in die App oder zur Startseite. */
(()=>{
'use strict';
const OFFICE=window.TBA_OFFICE_CONFIG;
const sb=window.MINDS_SUPABASE||(window.supabase&&OFFICE?window.supabase.createClient(OFFICE.url,OFFICE.key,
  {auth:{storageKey:OFFICE.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null);
const inApp=!!window.WINDOW_NATIVE?.available;
const BUCKET='office-produkte',FUNKTION='office-produkt-ai',LESER_VERSION='office-produkt-ai-v1';
const MAX_LESEN=8*1024*1024,MAX_DATEI=25*1024*1024;
const params=new URLSearchParams(location.search);
const ID=params.get('id'),NEU=params.get('neu'),BEARBEITEN=params.get('bearbeiten'),HERSTELLER=params.get('hersteller');
const root=document.getElementById('pb'),dialog=document.getElementById('pbDialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KATEGORIEN=[['bodenbelag','Bodenbeläge','Bodenbelag','BO'],['wandbelag','Wandbeläge','Wandbelag','WA'],['decke','Decken','Decke','DE'],
  ['fassade','Fassade','Fassade','FA'],['fenster_tueren','Fenster und Türen','Fenster und Türen','FE'],['sanitaer','Sanitär','Sanitär','SA'],
  ['spiegel','Spiegel','Spiegel','SP'],['heizkoerper','Heizkörper','Heizkörper','HK'],['kamine','Kamine und Öfen','Kamin oder Ofen','KA'],['licht','Licht','Licht','LI'],
  ['schalter','Schalter und Steckdosen','Schalter','SC'],['beschlaege','Beschläge','Beschlag','BE'],['sonstiges','Sonstiges','Sonstiges','SO']];
const KAT=new Map(KATEGORIEN.map(([k,mehr,eins,kurz])=>[k,{mehr,eins,kurz}]));
const PREISARTEN={listenpreis_material:'Listenpreis Material',angebot_material:'Angebot Material',angebot_eingebaut:'Angebot eingebaut',
  ansatz_kobe:'Ansatz Kostenberechnung',abrechnung:'Abrechnung'};
const EINGEBAUT=new Set(['angebot_eingebaut','abrechnung','ansatz_kobe']);
const MARKT=new Set(['angebot_eingebaut','abrechnung','angebot_material']);
const DOKARTEN={datenblatt:'Datenblatt',preisliste:'Preisliste',verlegeanleitung:'Verlege- oder Montageanleitung',pflegeanleitung:'Pflegeanleitung',
  leistungserklaerung:'Leistungserklärung',epd:'Umweltdeklaration (EPD)',zertifikat:'Zertifikat',angebot:'Angebot',sicherheitsdatenblatt:'Sicherheitsdatenblatt',bild:'Bild',sonstiges:'Sonstiges'};
const STATI=['vorgeschlagen','bemustert','freigegeben','ausgeschrieben','beauftragt','verworfen'];
const EINHEITEN=['m²','m','m³','St','psch','kg','t','h'];
const MIMES=['application/pdf','image/jpeg','image/png','image/webp'];
const FEHLER={not_an_office_member:'Kein Zugriff auf TBA Office.',ai_not_configured:'Der Leser ist noch nicht eingerichtet.',
  invalid_attachments:'Die Datei kann der Leser nicht lesen (PDF, JPG, PNG oder WebP bis 8 MB).',one_document_required:'Bitte genau ein Dokument wählen.',
  request_too_large:'Die Datei ist zu groß für den Leser (bis 8 MB).',ai_timeout_or_network:'Der Leser hat nicht rechtzeitig geantwortet.',
  ai_provider_unavailable:'Der Leser ist gerade nicht erreichbar.',ai_incomplete:'Der Leser hat keine vollständige Antwort geliefert.',
  ai_invalid_response:'Die Antwort des Lesers war nicht prüfbar.',office_ai_quota_unavailable:'Der Leser ist gerade nicht erreichbar.',
  ai_request_not_allowed:'Kein Zugriff auf den Leser.',library_unavailable:'Die Bibliothek ist gerade nicht erreichbar.'};
const zahlFmt=new Intl.NumberFormat('de-DE',{maximumFractionDigits:2});
const zahl=n=>zahlFmt.format(Number(n));
// Ein Preis: ganze Euro ohne Komma, sonst immer zwei Stellen (149,40 statt 149,4).
const geld=n=>Number.isInteger(Number(n))?zahl(n):Number(n).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
// Auf der Karte vergleicht man: ab 100 € ohne Cent. Genau steht der Preis auf dem Produktblatt.
const geldKarte=n=>Number(n)>=100?zahl(Math.round(Number(n))):geld(n);
const datum=iso=>{if(!iso)return '';const d=new Date(iso.length===10?iso+'T12:00:00':iso);return Number.isFinite(d.getTime())?d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'}):''};
const jahr=iso=>iso?String(iso).slice(0,4):'';
const katName=k=>KAT.get(k)?.mehr||'Sonstiges';
const katEins=k=>KAT.get(k)?.eins||'Sonstiges';
// Kostengruppe der Bodenbeläge nach DIN 276:2018-12: auf der Bodenplatte 324, auf Decken 353 (Muster der Kostenberechnung).
const KG_HINWEIS={bodenbelag:'auf der Bodenplatte KG 324, auf Decken KG 353',
  fenster_tueren:'Außenfenster und Außentüren KG 334, Innentüren KG 344, Dachfenster und Lichtkuppeln KG 362',heizkoerper:'KG 423',kamine:'KG 420; ein eigener Schornstein zählt extra',
  schalter:'KG 440',spiegel:'fest eingebaut KG 380, sonst KG 600'};

let nutzer=null,mitglied=null;
const daten={produkte:[],preise:[],dokumente:[],verwendungen:[],projekte:[],team:new Set(),hersteller:[],seiten:new Map()};
const ui={kategorie:'bodenbelag',familie:'',suche:'',herkunft:'alle',projekt:'alle',sort:'zuletzt',archiv:false,hersteller:null,klaeren:false,davor:null};
// ?kategorie=heizkoerper öffnet gleich diese Kategorie; die gewählte steht in der Adresse, damit «Zurück» und ein Link dorthin führen.
if(KAT.has(params.get('kategorie'))||params.get('kategorie')==='alle')ui.kategorie=params.get('kategorie');
// ?familie=Badewanne: darin nur diese Gruppe.
if(params.get('familie')&&KAT.has(ui.kategorie))ui.familie=params.get('familie').slice(0,80);
// Aus der Kostenberechnung (Datenpool): ?suche=… sucht in allen Kategorien.
if(params.get('suche')){ui.suche=params.get('suche').slice(0,80);ui.kategorie='alle'}
// Aus dem Herstellerkatalog: ?hersteller=<id> zeigt die Produkte dieser Firma in allen Kategorien.
if(HERSTELLER&&/^[0-9a-f-]{36}$/i.test(HERSTELLER)){ui.hersteller=HERSTELLER;ui.kategorie='alle'}
// Aus Work: ?projekt=<id> zeigt die Auswahl dieses Projekts in allen Kategorien.
const PROJEKT=UUID.test(params.get('projekt')||'')?params.get('projekt'):null;
const IM_REITER=window.self!==window.top&&window.name!=='tba-werkzeug';
if(PROJEKT){ui.projekt=PROJEKT;ui.kategorie='alle'}
function mitProjekt(href){
  if(!PROJEKT)return href;
  try{
    const u=new URL(href,location.href);
    if(u.origin!==location.origin||!/\/(produktbibliothek|herstellerkatalog)\.html$/.test(u.pathname)||u.searchParams.has('projekt'))return href;
    u.searchParams.set('projekt',PROJEKT);return u.href;
  }catch{return href}
}
// Links ohne eigenes Ziel bleiben im Projekt (Produktblatt, Bearbeiten, Firma im Herstellerkatalog …).
if(PROJEKT)document.addEventListener('click',ev=>{
  const a=ev.target.closest?.('a[href]');if(!a||a.target)return;
  const ziel=mitProjekt(a.getAttribute('href'));if(ziel!==a.getAttribute('href'))a.setAttribute('href',ziel);
},true);
let bilder=new Map();

// ---------- Die Stelle in der Liste ----------
// Vom Produktblatt zurück steht die Liste wieder dort, wo man war, mit derselben Suche. Gemerkt wird nur in diesem Fenster, eine Stunde lang.
const ORT='tba_pb_ort',WEG='tba_pb_archiviert';
const merke=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify({...v,zeit:Date.now()}));return true}catch{return false}};
const nimm=(k,behalten=false)=>{try{const o=JSON.parse(sessionStorage.getItem(k)||'null');if(!behalten)sessionStorage.removeItem(k);return o&&Date.now()-o.zeit<3600000?o:null}catch{return null}};
// Woher man kommt: 'liste', 'blatt' oder etwas anderes.
const herkunft=()=>{try{const u=new URL(document.referrer);if(u.origin!==location.origin||!/\/produktbibliothek\.html$/.test(u.pathname))return '';return u.searchParams.has('id')?'blatt':['neu','bearbeiten'].some(k=>u.searchParams.has(k))?'':'liste'}catch{return ''}};
const listenAdresse=e=>{const o=herkunft()==='liste'?nimm(ORT,true):null;return mitProjekt('./produktbibliothek.html'+(o?o.adresse:PROJEKT?'':'?kategorie='+encodeURIComponent(e.kategorie)))};
function zurStelle(){
  if(herkunft()!=='blatt'&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return null;
  const o=nimm(ORT,true);if(!o||o.adresse!==location.search)return null;
  for(const k of ['suche','herkunft','sort','projekt','archiv','klaeren'])if(typeof o.ui?.[k]===typeof ui[k])ui[k]=o.ui[k];
  if(Array.isArray(o.ui?.davor))ui.davor=o.ui.davor;
  return o;
}
addEventListener('pagehide',()=>{if(root.querySelector('[data-ergebnis]'))merke(ORT,{adresse:location.search,y:Math.round(scrollY),ui:{...ui}})});
// Zurück aus dem Zwischenspeicher des Browsers steht die Liste noch da wie vorher: Was inzwischen archiviert oder geändert wurde, kommt nach.
addEventListener('pageshow',async ev=>{
  if(!ev.persisted||!mitglied||!root.querySelector('[data-ergebnis]'))return;
  try{await ladeAlles();await ladeBilder(daten.produkte.filter(e=>ui.archiv===!!e.archiviert));renderErgebnis()}catch(e){console.error('Produktbibliothek',e)}
});

function fehler(text){root.innerHTML='<div class="pb-wrap"><a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a><div class="pb-banner warn">'+esc(text)+'</div></div>'}
function meldung(text,art='info'){const el=root.querySelector('[data-meldung]');if(el){el.className='pb-banner '+art;el.textContent=text;el.hidden=!text}}

// ---------- Start ----------
async function start(){
  if(!sb){fehler('Office-Verbindung nicht verfügbar.');return}
  const {data,error}=await sb.auth.getSession();
  const session=data?.session;
  if(error||!session){if(inApp){void window.WINDOW_NATIVE.call('session.signIn');fehler('Bitte in der App anmelden.');return}
    if(IM_REITER){fehler('Bitte in TBA Office neu anmelden.');return}
    location.href='./';return}
  nutzer=session.user;
  const {data:m,error:me}=await sb.from('office_members').select('role,display_name,is_active,must_change_password')
    .eq('user_id',nutzer.id).eq('is_active',true).maybeSingle();
  if(me||!m){fehler('Kein Zugriff auf TBA Office.');return}
  if(m.must_change_password){if(inApp||IM_REITER){fehler('Bitte zuerst im Browser auf tbarchitekten.github.io das Startpasswort ändern.');return}location.href='./';return}
  mitglied=m;
  try{
    await ladeAlles();
    if(ID)await zeigeProdukt(ID);
    else if(BEARBEITEN){const e=UUID.test(BEARBEITEN)&&daten.produkte.find(p=>p.id===BEARBEITEN);if(e)zeigeFormular(e);else fehler('Diesen Eintrag gibt es nicht (mehr) in der Bibliothek.')}
    else if(NEU==='datenblatt')zeigeLeser();
    else if(NEU==='unterlagen')zeigeImport();
    else if(NEU==='hand')zeigeFormular(null);
    else{const ort=zurStelle();await zeigeListe();if(ort)scrollTo(0,ort.y);const weg=nimm(WEG);if(weg)sagArchiv(weg)}
  }catch(e){console.error('Produktbibliothek',e);fehler(e?.message||'Produktbibliothek nicht erreichbar.')}
}
const SEITE_FELDER='produkt_id,url,stand,weg_male,weg_seit,stimmt_am';
async function ladeAlles(){
  // Die Datenbank gibt höchstens 1.000 Zeilen auf einmal; bei vielen Produkten sind es mehr Dokumente (shared/netz.js).
  const alle=(tabelle,spalte,wie)=>window.TBA_NETZ.alle(()=>sb.from(tabelle).select('*').order(spalte,wie).order('id'));
  const [pr,pe,dok,ver,proj,team,herst,seiten]=await Promise.all([
    alle('office_produkte','updated_at',{ascending:false}),
    alle('office_produkt_preise','stand',{ascending:false,nullsFirst:false}),
    alle('office_produkt_dokumente','created_at',{ascending:false}),
    alle('office_produkt_verwendungen','updated_at',{ascending:false}),
    sb.from('office_projects').select('id,number,name,status,projektleiter_id').order('number').limit(500),
    sb.from('office_project_members').select('project_id').eq('user_id',nutzer.id).limit(500),
    window.TBA_NETZ.alle(()=>sb.from('office_hersteller').select('id,firma,typ,kategorien,adresse,telefon,email,website,ansprechpartner,notiz,archiviert').order('firma').order('id')),
    window.TBA_NETZ.alle(()=>sb.from('office_produkt_seiten').select(SEITE_FELDER).eq('stand','weg').order('produkt_id'))
  ]);
  const err=pr.error||pe.error||dok.error||ver.error||proj.error||team.error;if(err)throw err;
  // Ohne Katalog (Tabelle noch nicht da oder kein Zugriff) bleibt die Bibliothek wie bisher.
  daten.hersteller=herst.error?[]:(herst.data||[]);
  // Wo der Link zum Hersteller nicht mehr zum Produkt führt: Das sieht office-produkt-seiten nachts nach.
  daten.seiten=new Map((seiten.error?[]:seiten.data||[]).map(x=>[x.produkt_id,x]));
  daten.produkte=pr.data||[];daten.preise=pe.data||[];daten.dokumente=dok.data||[];daten.verwendungen=ver.data||[];
  daten.projekte=proj.data||[];daten.team=new Set((team.data||[]).map(x=>x.project_id));
}
const projekt=id=>daten.projekte.find(p=>p.id===id)||null;
const projektName=p=>p?[p.number,p.name].filter(Boolean).join(' · '):'';
// Die Verwendung im Projekt ändern Projektteam und Projektleitung (wie die Policy in der Datenbank); Admins auch.
const darfProjekt=p=>!!p&&p.status==='aktiv'&&(mitglied?.role==='admin'||p.projektleiter_id===nutzer?.id||daten.team.has(p.id));
const eigeneProjekte=()=>daten.projekte.filter(darfProjekt);

// ---------- Vor der Auswahl zu klären ----------
// Was der Hersteller vielleicht nicht mehr führt: nach der Angabe «Lieferbarkeit» oder weil sein Link nicht mehr zum Produkt führt.
const linkWeg=e=>IMP.linkWeg(daten.seiten.get(e.id),e.quelle_url),zuKlaeren=e=>!!(IMP.lieferbarkeit(e.merkmale)||linkWeg(e));
function klaerHinweis(e,knoepfe=false){
  const angabe=IMP.lieferbarkeit(e.merkmale),link=linkWeg(e);
  return (angabe?'<p class="pb-warn">Lieferbarkeit: '+esc(angabe)+'</p>':'')+(link?'<p class="pb-warn">'+esc(link)+(knoepfe?' <span class="pb-warn-tun"><a href="./produktbibliothek.html?bearbeiten='+esc(e.id)+'">Link ändern</a><button type="button" data-link-stimmt>Der Link stimmt</button></span>':'')+'</p>':'');
}

// ---------- Hersteller aus dem Katalog ----------
const firmaVon=e=>e?.hersteller_id?daten.hersteller.find(h=>h.id===e.hersteller_id)||null:null;
// Firma zum Herstellernamen: erst gleich geschrieben, sonst eindeutig am ersten eigenen Wort (z. B. «Geberit» → «Geberit Vertriebs GmbH»).
const herstellerIdFuer=(name,website)=>IMP.firmaZu(daten.hersteller,name,website)?.id||null;
// Beim Bearbeiten bleibt die Verknüpfung, solange der Name gleich bleibt, auch wenn keine Firma eindeutig passt.
const herstellerIdBeim=(name,e)=>herstellerIdFuer(name)||(e&&String(name||'').trim()===String(e.hersteller||'').trim()?e.hersteller_id||null:null);
// «+49 (0)821 …»: Die Null in der Klammer wählt man nur im Inland.
const telVon=t=>{const nr=(String(t||'').match(/\+?[\d\s/().-]{6,}/)||[''])[0].replace(/^(\s*(?:\+|00).*?)\(0\)/,'$1').replace(/[^\d+]/g,'');return nr.length>=6?'tel:'+nr:''};
// Ein Kontakt im Text, etwa «Vertrieb in Deutschland: Firma, Tel. +49 …, E-Mail»: E-Mail und Telefon zum Antippen.
const kontaktLinks=t=>esc(t).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,m=>'<a href="mailto:'+m+'">'+m+'</a>').replace(/\+\d[\d\s/().-]{6,}\d/g,m=>'<a href="'+telVon(m)+'">'+m+'</a>');
// Eine Notiz mit ihren Links: angezeigt ohne https:// und ohne die Zeichen, die nach der Adresse zum Satz gehören.
const notizLinks=t=>esc(t).replace(/https:\/\/[^\s<]+[^\s<.,;:)«»]/g,m=>'<a href="'+m+'" target="_blank" rel="noopener noreferrer">'+m.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,'')+'</a>');
const ersteMail=t=>(String(t||'').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)||[''])[0];
// Auf der Karte ohne Rechtsform: «Muster Vertriebs GmbH» heißt dort «Muster». Der volle Name steht auf dem Produktblatt.
const firmaKurz=n=>{const voll=String(n||'').trim();return voll.replace(/\s+(?:Vertriebs[\s-]*)?(?:GmbH(?:\s*&\s*Co\.?\s*KG)?|AG|SE|KG|S\.p\.A\.|SpA|S\.r\.l\.|Srl|srl|B\.V\.|A\/S|Ltd\.?|Inc\.?)(?=[\s,(]|$)/g,'').replace(/^(\S+ .*\S)\s*\([^)]*\)$/,'$1').replace(/\s+/g,' ').trim()||voll};
// Telefon und E-Mail für die Karte, beide von derselben Stelle: zuerst, wer in Deutschland sitzt.
function kontaktVon(e){
  const h=firmaVon(e);if(!h)return {};
  const eigen={nummer:telVon(h.telefon)?String(h.telefon).split(/[;\n]/)[0].replace(/\s*\((?!0\)).*$/,'').trim():'',mail:ersteMail(h.email)},
    vertrieb={nummer:/\+\d[\d\s/().-]{6,}\d/.exec(h.ansprechpartner||'')?.[0]||'',mail:ersteMail(h.ansprechpartner)},
    ganz=x=>!!(x.nummer&&x.mail),hier=x=>/^tel:(\+49|0049|0[1-9])/.test(telVon(x.nummer)),
    nimmVertrieb=ganz(vertrieb)&&(!ganz(eigen)||hier(vertrieb)&&!hier(eigen)),
    {nummer,mail}=nimmVertrieb?vertrieb:{nummer:eigen.nummer||vertrieb.nummer,mail:eigen.mail||vertrieb.mail};
  return {nummer,tel:telVon(nummer),mail};
}
function herstellerBox(e){
  const h=firmaVon(e);
  if(!h)return e.typ==='produkt'?'<section class="card pb-box"><h2 class="pb-h2">Hersteller</h2><p class="meta">'+esc(e.hersteller||'Hersteller offen')+
    ' · nicht im <a href="./herstellerkatalog.html'+(e.hersteller?'?suche='+encodeURIComponent(e.hersteller):'')+'">Herstellerkatalog</a> verknüpft.</p></section>':'';
  const zeilen=[];
  if(h.adresse)zeilen.push(['Adresse',esc(h.adresse)]);
  if(h.telefon){const t=telVon(h.telefon);zeilen.push(['Telefon',t?'<a href="'+esc(t)+'">'+esc(h.telefon)+'</a>':esc(h.telefon)])}
  if(h.email)zeilen.push(['E-Mail',esc(h.email).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,m=>'<a href="mailto:'+m+'">'+m+'</a>')]);
  if(h.website)zeilen.push(['Website','<a href="'+esc(h.website)+'" target="_blank" rel="noopener noreferrer">'+esc(String(h.website).replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,''))+'</a>']);
  if(h.ansprechpartner)zeilen.push(['Ansprechpartner',kontaktLinks(h.ansprechpartner)]);
  if(h.notiz)zeilen.push(['Notiz',notizLinks(h.notiz)]);
  return '<section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Hersteller</h2><a class="meta" href="./herstellerkatalog.html?id='+esc(h.id)+'">im Herstellerkatalog</a></div>'+
    '<p><b>'+esc(h.firma)+'</b></p>'+(zeilen.length?'<dl class="pb-merkmale">'+zeilen.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>':'')+'</section>';
}

// ---------- Preise mit Herkunft ----------
function quelleVon(x){return x.projekt_id?projektName(projekt(x.projekt_id)):(x.projekt_bezeichnung||'')}
function preiseVon(e){return daten.preise.filter(x=>x.produkt_id===e.id)}
function familienPreise(e){
  if(!e.familie)return [];
  const ids=new Set(daten.produkte.filter(p=>p.id!==e.id&&!p.archiviert&&p.familie===e.familie).map(p=>p.id));
  return daten.preise.filter(x=>ids.has(x.produkt_id));
}
// Gleicher Betrag in mehreren Kostenberechnungen: vermutlich übernommen, nicht neu ermittelt; zählt als eine Quelle.
function uebernommen(liste){
  const gruppen=new Map();
  for(const x of liste.filter(x=>x.art==='ansatz_kobe')){
    const k=Number(x.betrag).toFixed(2)+'|'+x.einheit;
    if(!gruppen.has(k))gruppen.set(k,[]);gruppen.get(k).push(x);
  }
  const raus=[];
  for(const g of gruppen.values()){
    const herkunft=new Set(g.map(quelleVon).filter(Boolean));
    if(g.length>=2&&herkunft.size>=2){
      const jahre=g.map(x=>jahr(x.stand)).filter(Boolean).sort();
      raus.push({betrag:Number(g[0].betrag),einheit:g[0].einheit,anzahl:g.length,von:jahre[0]||'',bis:jahre[jahre.length-1]||''});
    }
  }
  return raus;
}
// Unabhängige Quellen: Ansätze aus Kostenberechnungen zählen je Betrag einmal (derselbe Betrag in mehreren
// Kostenberechnungen gilt als übernommen, mehrere Positionen einer Kostenberechnung mit demselben Betrag sind ein
// Ansatz); Angebote, Abrechnungen und Listenpreise zählen einzeln.
function quellenZahl(liste){
  const ansaetze=liste.filter(x=>x.art==='ansatz_kobe');
  return new Set(ansaetze.map(x=>Number(x.betrag).toFixed(2)+'|'+x.einheit)).size+liste.length-ansaetze.length;
}
// Ohne eigenen Preis zeigt die Karte, was das Büro für die Familie angesetzt oder bezahlt hat. Der Listenpreis eines anderen Produkts
// sagt über dieses nichts (30.12.2026: Neun Armaturen ohne Preis zeigten den ihrer Nachbarn).
const OHNE_EINBAU=e=>['bodenbelag','wandbelag'].includes(e.kategorie)?'ohne Verlegung':'ohne Einbau';
function preisBild(e){
  const eigene=preiseVon(e),familie=eigene.length?[]:familienPreise(e).filter(x=>EINGEBAUT.has(x.art)),liste=eigene.length?eigene:familie;
  const bild={haupt:'Preis offen',zusatz:'',meta:'',badges:[],ausFamilie:!eigene.length&&familie.length>0,liste};
  if(!liste.length)return bild;
  const eingebaut=liste.filter(x=>EINGEBAUT.has(x.art)),material=liste.filter(x=>x.art==='listenpreis_material'||x.art==='angebot_material');
  const basis=eingebaut.length?eingebaut:material;
  const einheit=haeufigste(basis.map(x=>x.einheit));
  const werte=basis.filter(x=>x.einheit===einheit).map(x=>Number(x.betrag)).sort((a,b)=>a-b);
  bild.haupt=[...new Set([werte[0],werte[werte.length-1]].map(geldKarte))].join('–')+' €/'+einheit;
  const markt=liste.filter(x=>MARKT.has(x.art)).length;
  if(eingebaut.length){
    bild.zusatz='eingebaut';
    bild.meta=markt===1?'aus 1 Angebot oder Abrechnung':markt?'aus '+markt+' Angeboten oder Abrechnungen':ansatzHerkunft(liste.filter(x=>x.art==='ansatz_kobe'));
  }else{bild.zusatz=(basis.every(x=>x.art==='angebot_material')?'Angebot':'Listenpreis')+', '+OHNE_EINBAU(e)}
  // Was andere Einträge der Familie gekostet haben, ist nicht der Preis dieses Produkts; ihre Hinweise gehören auch nicht hierher.
  if(bild.ausFamilie)bild.meta='Preis der Familie «'+e.familie+'»';else bild.badges=hinweiseFuer(liste);
  return bild;
}
// Woher ein Ansatz stammt (gezählt werden Kostenberechnungen, nicht Positionen: derselbe Belag auf Bodenplatte und Decke einer
// Kostenberechnung ist eine). Eine steht beim Namen; alle stehen auf dem Produktblatt. «Ansatz» heißt: kein Angebot.
function ansatzHerkunft(liste){
  const quellen=[...new Set(liste.map(quelleVon).filter(Boolean))],jahre=liste.map(x=>jahr(x.stand)).filter(Boolean).sort();
  const zeit=jahre.length?' ('+[...new Set([jahre[0],jahre[jahre.length-1]])].join('–')+')':'';
  return quellen.length>1?'Ansätze aus '+quellen.length+' Kostenberechnungen'+zeit:'Ansatz '+(quellen.length?'der Kostenberechnung '+quellen[0]:'einer Kostenberechnung')+zeit;
}
// Kostengruppen, in denen der Eintrag (oder seine Familie) angesetzt wurde: sie folgen aus der Verwendung,
// ein Bodenbelag steht auf der Bodenplatte in KG 324 und auf Decken in KG 353.
function kgVon(e){
  const l=preiseVon(e).length?preiseVon(e):familienPreise(e);
  return [...new Set(l.map(x=>x.kg).filter(Boolean))].sort();
}
const kgText=e=>{const k=kgVon(e);return k.length?'KG '+k.join('/'):''};
// Hinweise zu einer Liste von Preisen: übernommener Ansatz (zählt als eine Quelle), große Spanne eingebaut, nur eine Quelle.
function hinweiseFuer(liste){
  const raus=[];
  for(const k of uebernommen(liste))raus.push(['att',(k.von&&k.von!==k.bis?'seit '+k.von+' ':'')+'unverändert übernommen']);
  const eingebaut=liste.filter(x=>EINGEBAUT.has(x.art));
  if(eingebaut.length>1){
    const einheit=haeufigste(eingebaut.map(x=>x.einheit)),werte=eingebaut.filter(x=>x.einheit===einheit).map(x=>Number(x.betrag));
    const min=Math.min(...werte),max=Math.max(...werte);
    if(werte.length>1&&min>0&&max/min>=2)raus.push(['att','Spanne × '+zahl(Math.round(max/min*10)/10)+': Umfang prüfen']);
  }
  if(liste.length&&quellenZahl(liste)===1)raus.push(['mute','1 Quelle']);
  return raus;
}
const KOPIE_TEXT='Gleicher Betrag in mehreren Kostenberechnungen: vermutlich ein übernommener Ansatz, kein neu ermittelter Preis. Er zählt als eine Quelle.';
function haeufigste(liste){const z=new Map();for(const x of liste)z.set(x,(z.get(x)||0)+1);let best=liste[0]||'m²',n=0;for(const [k,v] of z)if(v>n){best=k;n=v}return best}
// In der Reihenfolge der Karte: Das Foto, das dort steht, ist das erste (shared/bildfarbe.js).
const FOTO=window.TBA_PRODUKTFOTO;
function dokumenteVon(e){return FOTO.reihe(daten.dokumente.filter(d=>d.produkt_id===e.id))}
function verwendungenVon(e){return daten.verwendungen.filter(v=>v.produkt_id===e.id)}
// Wo der Eintrag ausgewählt ist (nicht, woher der Preis stammt: das sagt die Zeile darüber); nirgends heißt: keine Zeile.
function verwendungsZeile(e){
  let v=verwendungenVon(e).filter(x=>x.status!=='verworfen');
  if(!v.length)return '';
  if(PROJEKT){
    const hier=v.find(x=>x.projekt_id===PROJEKT),andere=new Set(v.filter(x=>x.projekt_id!==PROJEKT).map(x=>x.projekt_id)).size;
    return [hier?.code,hier?.status||'nicht ausgewählt'].filter(Boolean).join(' · ')+(andere?' · auch in '+(andere===1?'einem weiteren Projekt':andere+' weiteren Projekten'):'');
  }
  if(ui.projekt!=='alle')v=[...v.filter(x=>x.projekt_id===ui.projekt),...v.filter(x=>x.projekt_id!==ui.projekt)];
  const p=projekt(v[0].projekt_id);
  return 'Ausgewählt in '+[p?.name||'einem Projekt',v[0].code,v[0].status].filter(Boolean).join(' · ')+(v.length>1?' · +'+(v.length-1):'');
}

// ---------- Bild der Karte ----------
function farbeVon(e){
  if(/^#[0-9a-f]{6}$/i.test(e.farbe||''))return e.farbe;
  let h=0;for(const c of String(e.familie||e.name))h=(h*31+c.charCodeAt(0))>>>0;
  return ['#d9d3c5','#c8c5bd','#cbd0d6','#d6cbbd','#c9cfc5','#d3cfd8'][h%6];
}
// Ohne Bild und ohne Beispiel deutet die Karte das Material an (wie im Entwurf): Holz in Dielen, Stein und Estrich gesprenkelt,
// Fliesen im Raster, Textil fein gestreift. Nur Andeutung, kein Produktfoto.
function texturVon(e){
  // Nur Name und Familie: in einer Beschreibung steckt «Eiche» auch in «vergleichen».
  const t=[e.familie,e.name].filter(Boolean).join(' ').toLowerCase();
  // «Holzfaser» und «Holzwolle» sind Dämmstoffe, kein sichtbares Holz.
  if(/parkett|diele|holz(?!faser|wolle)|eiche|esche|nussbaum|lärche|douglas|zeder|ahorn|buche/.test(t))
    return 'repeating-linear-gradient(90deg,rgba(90,60,30,.2) 0 2px,transparent 2px 58px),repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 1px,transparent 1px 7px)';
  if(/fliese|feinstein|keramik|mosaik/.test(t))
    return 'linear-gradient(90deg,rgba(255,255,255,.55) 0 2px,transparent 2px),linear-gradient(0deg,rgba(255,255,255,.55) 0 2px,transparent 2px)';
  if(/stein|kalk|marmor|granit|terrazzo|estrich|beton|zement/.test(t))
    return 'radial-gradient(circle at 20% 30%,rgba(90,80,60,.3) 0 1.5px,transparent 2.5px),radial-gradient(circle at 70% 60%,rgba(80,72,58,.25) 0 1px,transparent 2px)';
  if(/teppich|textil|velours|schlinge|sisal/.test(t))
    return 'repeating-linear-gradient(45deg,rgba(0,0,0,.05) 0 1px,transparent 1px 4px)';
  return '';
}
function texturGroesse(bild){return bild.startsWith('linear-gradient(90deg,rgba(255,255,255')?'60px 60px':bild.startsWith('radial')?'37px 41px,29px 31px':''}
async function ladeBilder(liste){
  const wahl=new Map(),welche=new Set(liste.map(e=>e.id));
  for(const d of FOTO.reihe(daten.dokumente.filter(d=>d.art==='bild'&&welche.has(d.produkt_id))))if(!wahl.has(d.produkt_id))wahl.set(d.produkt_id,d.storage_path);
  if(!wahl.size)return;
  // Zweihundert auf einmal: Die Bibliothek darf groß werden.
  const pfade=[...wahl.values()],stapel=[];for(let i=0;i<pfade.length;i+=200)stapel.push(pfade.slice(i,i+200));
  const antworten=await Promise.all(stapel.map(l=>sb.storage.from(BUCKET).createSignedUrls(l,3600)));
  const proPfad=new Map(antworten.flatMap(r=>r.error||!Array.isArray(r.data)?[]:r.data).filter(x=>x.signedUrl).map(x=>[x.path,x.signedUrl]));
  for(const [id,pfad] of wahl)if(proPfad.has(pfad))bilder.set(id,proPfad.get(pfad));
}
const beispielVon=e=>bilder.has(e.id)?'':window.TBA_PRODUKT_BEISPIEL?.(e)||'';
function swatch(e,klasse='pb-swatch'){
  const url=bilder.get(e.id);
  if(url)return '<div class="'+klasse+'" aria-hidden="true"><img src="'+esc(url)+'" alt="" crossorigin="anonymous" decoding="async"'+(klasse==='pb-swatch'?' loading="lazy"':'')+' data-bild="'+esc(e.id)+'"></div>';
  // Eine Leistung ohne Foto zeigt, was gemeint ist (produktbibliothek-beispiel.js); das Wort «Beispielbild» steht daneben.
  const beispiel=beispielVon(e);if(beispiel)return '<div class="'+klasse+'" aria-hidden="true"><img src="'+esc(beispiel)+'" alt="" decoding="async" loading="lazy"></div>';
  const bild=texturVon(e),groesse=texturGroesse(bild);
  return '<div class="'+klasse+'" aria-hidden="true" style="background-color:'+esc(farbeVon(e))+(bild?';background-image:'+bild:'')+(groesse?';background-size:'+groesse:'')+'"></div>';
}
// Ein Produkt vor glattem Grund ist in der Karte ganz zu sehen, und sein Grund läuft bis an ihren Rand weiter; ein Raum füllt sie und
// darf angeschnitten werden (30.12.2026: Von Armaturen und Heizkörpern war nur die Mitte zu sehen). Glatt heißt: Der Rand hat eine Farbe.
// Ein hohes Foto verliert beim Füllen bis zur Hälfte. Ginge der Schnitt durch das Produkt und sind die Kanten ruhig, an denen es in der
// Karte endet (eine Wand, auch mit Bodenlinie, oder ein Verlauf), ist es ebenfalls ganz zu sehen: Jede Kante läuft mit ihren Farben weiter.
// Steht dort etwas (ein Sessel, ein Tisch), zöge es Streifen: Dann füllt das Foto die Karte, und ganz steht es auf dem Produktblatt.
// Ein Belag ist eine Fläche und füllt die Karte, außer er liegt als Muster vor Weiß.
const FLAECHEN=new Set(['bodenbelag','wandbelag','decke','fassade']);
function kartenGrund(img,flaeche){
  try{
    const n=32,c=document.createElement('canvas');c.width=c.height=n;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,n,n);
    const d=x.getImageData(0,0,n,n).data,farbe=(a,b)=>[...d.slice(4*(b*n+a),4*(b*n+a)+3)],reihe=[...Array(n).keys()];
    const quer=reihe.flatMap(i=>[farbe(i,0),farbe(i,n-1)]),hoch=reihe.flatMap(i=>[farbe(0,i),farbe(n-1,i)]),rand=[...quer,...hoch];
    const mitte=l=>[0,1,2].map(k=>l.map(p=>p[k]).sort((a,b)=>a-b)[l.length>>1]),m=mitte(rand);
    // Weitergemalt wird neben dem Foto, wo es schmaler ist als die Karte, sonst darüber und darunter: Die Farbe kommt von dieser Kante.
    const f=img.parentElement,b=img.naturalWidth,h=img.naturalHeight,anteil=b/h/(f.clientWidth/f.clientHeight),schmal=anteil<1;
    // Weiß ist glatt, auch wenn das Produkt den Rand berührt. Ist der Grund nicht überall gleich hell, läuft jede Kante mit ihren Farben weiter: Eine
    // einzige Farbe daneben zeigt, wo das Foto aufhört.
    const weiss=m.every(v=>v>=248),glatt=rand.filter(p=>p.every((v,k)=>Math.abs(v-m[k])<=18)).length>=rand.length*(weiss?.6:.92),seiten=schmal?hoch:quer,eben=mitte(seiten);
    if(glatt&&(weiss||!flaeche&&seiten.every(p=>p.every((v,k)=>Math.abs(v-eben[k])<=4))))return 'rgb('+eben.join(',')+')';
    if(flaeche||!glatt&&anteil>.75&&anteil<1.33)return '';
    const nah=(p,q)=>p.every((v,k)=>Math.abs(v-q[k])<=14),spruenge=l=>l.filter((p,i)=>i&&!nah(p,l[i-1])).length,weg=Math.round(n*(1-(schmal?anteil:1/anteil))/2);
    // Berührt das Produkt die Kante, zieht es keinen Streifen: Was dort nur kurz anders ist, zählt nicht.
    const ohneKurzes=l=>{for(let i=1;i<n;i++)if(!nah(l[i],l[i-1])){const zurueck=l.findIndex((p,q)=>q>i&&q<=i+5&&nah(p,l[i-1]));for(let q=i;q<zurueck;q++)l[q]=l[i-1]}return l};
    const linien=l=>l.map(a=>reihe.map(i=>schmal?farbe(i,a):farbe(a,i))),kanten=[0,n-1].map(a=>reihe.map(i=>schmal?farbe(a,i):farbe(i,a)));
    if(!glatt&&(!linien([weg,n-1-weg]).some(l=>spruenge(l)>1)||kanten.some(l=>spruenge(l)>5||spruenge(ohneKurzes(l))>1)))return '';
    return [0,1].map(a=>{
      // Die Kante selbst, nicht der breite Streifen von eben: Sonst sieht man, wo das Foto aufhört.
      const s=schmal?b*.012:h*.012;if(schmal)x.drawImage(img,a?b-s:0,0,s,h,0,0,1,n);else x.drawImage(img,0,a?h-s:0,b,s,0,0,n,1);
      const e=x.getImageData(0,0,schmal?1:n,schmal?n:1).data,l=ohneKurzes(reihe.map(i=>[...e.slice(4*i,4*i+3)]));
      return 'linear-gradient(to '+(schmal?'bottom':'right')+','+l.map((p,i)=>'rgb('+p.join(',')+') '+((i+.5)/n*100).toFixed(1)+'%').join(',')+') '+(schmal?(a?'right':'left')+'/50.5% 100%':(a?'bottom':'top')+'/100% 50.5%')+' no-repeat';
    }).join(',');
  }catch{return ''}
}
function passeBilderEin(el){
  el.querySelectorAll('.pb-swatch img[data-bild]').forEach(img=>{
    const flaeche=FLAECHEN.has(daten.produkte.find(p=>p.id===img.dataset.bild)?.kategorie),tu=()=>{const s=img.closest('.pb-swatch'),grund=img.naturalWidth&&s?kartenGrund(img,flaeche):'';if(s){s.classList.toggle('ganz',!!grund);s.style.background=grund}};
    img.addEventListener('load',tu);if(img.complete&&img.naturalWidth)tu();
    // Die Adresse eines Bildes gilt eine Stunde: Wer später weiterblättert, bekommt eine neue.
    img.addEventListener('error',async()=>{const e=daten.produkte.find(p=>p.id===img.dataset.bild);if(!e)return;await ladeBilder([e]);const url=bilder.get(e.id);if(url&&img.isConnected){img.removeAttribute('crossorigin');img.src=url}},{once:true});
  });
}
const ICON=d=>'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const ICON_TELEFON=ICON('<path d="M7 4h2.6l1.5 3.9-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 3.9 1.5V17a3 3 0 0 1-3 3A13 13 0 0 1 4 7a3 3 0 0 1 3-3z"/>'),
  ICON_MAIL=ICON('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7.5 7.5 6 7.5-6"/>'),
  ICON_ARCHIV=ICON('<rect x="3.5" y="4.5" width="17" height="4.5" rx="1"/><path d="M5 9v9a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18V9M10 13h4"/>');
const badge=([art,text])=>'<span class="chip chip-'+art+'">'+esc(text)+'</span>';

// ---------- Bibliothek ----------
async function zeigeListe(){
  const sichtbar=daten.produkte.filter(e=>ui.archiv?e.archiviert:!e.archiviert);
  await ladeBilder(sichtbar);
  renderListe();
}
function gefiltert(){
  const q=ui.suche.trim().toLowerCase();
  let liste=daten.produkte.filter(e=>(ui.archiv?e.archiviert:!e.archiviert)&&(ui.kategorie==='alle'||e.kategorie===ui.kategorie));
  if(ui.familie&&ui.kategorie!=='alle')liste=liste.filter(e=>gruppeVon(e)===ui.familie);
  if(ui.hersteller)liste=liste.filter(e=>e.hersteller_id===ui.hersteller);
  if(ui.klaeren)liste=liste.filter(zuKlaeren);
  if(q)liste=liste.filter(e=>[e.name,e.hersteller,e.serie,e.familie,e.beschreibung,...(e.merkmale||[]).map(m=>m.feld+' '+m.wert),
    ...kgVon(e).map(k=>'kg '+k)].filter(Boolean).join(' ').toLowerCase().includes(q));
  // Auswahl für ein Projekt: nur was dort gewählt ist, nach Code.
  if(ui.projekt!=='alle'){
    const code=e=>(verwendungenVon(e).find(v=>v.projekt_id===ui.projekt&&v.status!=='verworfen')?.code)||'';
    liste=liste.filter(e=>verwendungenVon(e).some(v=>v.projekt_id===ui.projekt&&v.status!=='verworfen'));
    if(ui.sort==='zuletzt')liste.sort((a,b)=>(code(a)||'~').localeCompare(code(b)||'~','de',{numeric:true}));
  }
  if(ui.herkunft!=='alle')liste=liste.filter(e=>{const l=preisBild(e).liste;
    if(ui.herkunft==='markt')return l.some(x=>MARKT.has(x.art));
    if(ui.herkunft==='ansatz')return l.some(x=>x.art==='ansatz_kobe');
    if(ui.herkunft==='liste')return l.some(x=>x.art==='listenpreis_material');
    return !l.length});
  const preis=e=>{const l=preisBild(e).liste.filter(x=>EINGEBAUT.has(x.art));return l.length?Math.min(...l.map(x=>Number(x.betrag))):Infinity};
  if(ui.sort==='preis')liste.sort((a,b)=>preis(a)-preis(b));
  else if(ui.sort==='projekte')liste.sort((a,b)=>verwendungenVon(b).length-verwendungenVon(a).length);
  else if(ui.sort==='name')liste.sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return liste;
}
function hinweisText(){
  const ansaetze=daten.preise.filter(x=>x.art==='ansatz_kobe'),markt=daten.preise.filter(x=>MARKT.has(x.art));
  if(!daten.preise.length)return 'Jeder Preis trägt seine Herkunft: Listenpreis aus dem Datenblatt, Angebot, Ansatz einer Kostenberechnung oder Abrechnung.';
  const teile=['Jeder Preis trägt seine Herkunft.'];
  if(ansaetze.length){
    const quellen=new Set(ansaetze.map(quelleVon).filter(Boolean)),jahre=ansaetze.map(x=>jahr(x.stand)).filter(Boolean).sort();
    const spanne=jahre.length?(jahre[0]===jahre[jahre.length-1]?jahre[0]:jahre[0]+'–'+jahre[jahre.length-1]):'';
    teile.push('Die Ansätze stammen aus '+(quellen.size<=1?'einer Kostenberechnung':quellen.size+' Kostenberechnungen')+(spanne?' ('+spanne+')':'')+': Schätzungen, keine Angebote.');
  }
  teile.push(markt.length?(markt.length===1?'1 Preis stammt':markt.length+' Preise stammen')+' aus Angeboten oder Abrechnungen.':'Erst ein Angebot oder eine Abrechnung macht daraus einen Marktpreis.');
  return teile.join(' ');
}
// Im Projekt (Reiter in Work): ausgewählt, nicht verworfen.
const imProjekt=e=>verwendungenVon(e).some(v=>v.projekt_id===PROJEKT&&v.status!=='verworfen');
function kopfListe(){
  if(!PROJEKT)return `<a class="pb-back" href="./app/#section=tools">‹ Werkzeuge</a>
    <header class="pb-head pb-liste-kopf"><div class="pb-head-text"><p class="kicker">Werkzeuge</p><h1>Produktbibliothek</h1>
      <p class="pb-intro">Einmal erfassen, in jedem Projekt verwenden: Produkte mit Herstellerdatenblatt, Preisen mit ihrer Herkunft und den Projekten, in denen sie stecken.</p></div>
      <div class="pb-actions"><a class="btn btn-primary" href="./produktbibliothek.html?neu=unterlagen">${ICON_HOCH}Unterlagen hochladen</a>
      <a class="btn" href="./produktbibliothek.html?neu=hand">Von Hand anlegen</a></div></header>`;
  // Im Reiter nennt Work Projekt und Werkzeug schon; dort führt ein Knopf in die ganze Bibliothek (ganze Seite, nicht im Rahmen).
  return (IM_REITER?'':'<a class="pb-back" href="./produktbibliothek.html">‹ Produktbibliothek</a>')+
    `<header class="pb-head pb-auswahl-kopf"><div class="pb-head-text">${IM_REITER?'':'<p class="kicker">Produktbibliothek · Auswahl für das Projekt</p><h1>'+esc(projektName(projekt(PROJEKT))||'Projekt')+'</h1>'}
      <p class="pb-intro">Was für dieses Projekt ausgewählt ist, nach Code: Stand im Projekt, Preis mit Herkunft und Datenblatt. Ausgewählt wird in der Produktbibliothek mit «Zu Projekt».</p></div>
      <div class="pb-actions"><a class="btn btn-primary" href="./produktbibliothek.html?neu=unterlagen&amp;projekt=${esc(PROJEKT)}"${IM_REITER?' target="_top"':''}>${ICON_HOCH}Unterlagen hochladen</a>
      ${IM_REITER?'<a class="btn" href="./produktbibliothek.html" target="_top">Produktbibliothek öffnen</a>':''}</div></header>`;
}
// Eine Werkzeugzeile im Reiter von Work (B2, 27.11.2026): Erklärungen stehen hinter «?».
function hilfe(saetze){
  return '<details class="pb-hilfe"><summary title="Erklärung" aria-label="Erklärung">?</summary><div class="pb-hilfe-text">'+
    saetze.filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div></details>';
}
function zaehleKategorien(){const z=new Map();for(const e of daten.produkte)if((ui.archiv?e.archiviert:!e.archiviert)&&(!PROJEKT||imProjekt(e)))z.set(e.kategorie,(z.get(e.kategorie)||0)+1);return z}
const pillenText=(k,z)=>k==='alle'?'Alle':katName(k)+(z.get(k)?' · '+z.get(k):'');
function renderListe(){
  const zaehler=zaehleKategorien();
  const chips=[...KATEGORIEN.filter(([k])=>!PROJEKT||zaehler.get(k)).map(([k])=>k),'alle'].map(k=>[k,pillenText(k,zaehler)])
    .map(([k,text])=>'<button type="button" class="pill" aria-pressed="'+(ui.kategorie===k)+'" data-kat="'+k+'">'+esc(text)+'</button>').join('');
  root.innerHTML=`<div class="pb-wrap${PROJEKT?' pb-auswahl':''}">
    ${kopfListe()}
    <div class="pb-banner" data-meldung hidden></div>
    <section class="card pb-filter" aria-label="Suchen und filtern">
      <div class="pb-filter-zeile">
        <div class="pb-gruppe pb-gruppe-suche"><label for="pbSuche" class="meta">Suchen</label>
        <input id="pbSuche" class="pb-input pb-suche" type="search" value="${esc(ui.suche)}" placeholder="Produkt, Hersteller, Eigenschaft (z. B. R10, Cfl-s1)"></div>
        <button type="button" class="btn pb-filter-knopf" data-filter aria-expanded="false" aria-controls="pbFilterMehr">Filter</button>
        <div class="pb-filter-mehr" id="pbFilterMehr">
        <div class="pb-gruppe"><label for="pbHerkunft" class="meta">Preis aus</label>
        <select id="pbHerkunft" class="pb-input">${[['alle','allen Quellen'],['markt','Angebot oder Abrechnung'],['ansatz','Kostenberechnung (Ansatz)'],['liste','Datenblatt (Listenpreis)'],['ohne','noch ohne Preis']]
          .map(([k,t])=>'<option value="'+k+'"'+(ui.herkunft===k?' selected':'')+'>'+t+'</option>').join('')}</select></div>
        ${PROJEKT?'':`<div class="pb-gruppe"><label for="pbProjekt" class="meta">Projekt</label>
        <select id="pbProjekt" class="pb-input"><option value="alle">alle Projekte</option>${daten.projekte.filter(p=>p.status==='aktiv')
          .map(p=>'<option value="'+esc(p.id)+'"'+(ui.projekt===p.id?' selected':'')+'>'+esc(projektName(p))+'</option>').join('')}</select></div>`}
        <div class="pb-gruppe"><label for="pbSort" class="meta">Sortieren</label>
        <select id="pbSort" class="pb-input">${[['zuletzt',PROJEKT?'Code im Projekt':'zuletzt geändert'],['preis','Preis eingebaut'],['projekte','Anzahl Projekte'],['name','Name']]
          .map(([k,t])=>'<option value="'+k+'"'+(ui.sort===k?' selected':'')+'>'+t+'</option>').join('')}</select></div>
        <button type="button" class="btn btn-quiet" data-archiv aria-pressed="${ui.archiv}">${ui.archiv?'Zurück zur Bibliothek':'Archiv'}</button>
        </div>
      </div>
      <div class="pb-pills" role="group" aria-label="Kategorie">${chips}</div>
      <div class="pb-pills pb-familien" role="group" aria-label="Art des Produkts" data-familien hidden></div>
    </section>
    ${IM_REITER&&PROJEKT?hilfe(['Was für dieses Projekt ausgewählt ist, nach Code: Stand im Projekt, Preis mit Herkunft und Datenblatt. Ausgewählt wird in der Produktbibliothek mit «Zu Projekt».',hinweisText()])+
      '<p class="meta pb-zahl" data-zahl aria-live="polite"></p>':`<div class="pb-zeile"><p class="meta pb-zahl" data-zahl aria-live="polite"></p><button type="button" class="pill pb-klaeren" data-klaeren aria-pressed="false" hidden></button>${hilfe([hinweisText()])}</div>`}
    <div data-ergebnis></div>
  </div>`;
  // Nur das Ergebnis neu zeichnen: das Suchfeld behält Fokus und Tastatur.
  root.querySelector('#pbSuche').addEventListener('input',ev=>{ui.suche=ev.target.value;renderErgebnis()});
  root.querySelector('#pbHerkunft').addEventListener('change',ev=>{ui.herkunft=ev.target.value;renderErgebnis()});
  root.querySelector('#pbSort').addEventListener('change',ev=>{ui.sort=ev.target.value;renderErgebnis()});
  root.querySelector('#pbProjekt')?.addEventListener('change',ev=>{ui.projekt=ev.target.value;renderErgebnis()});
  root.querySelector('[data-archiv]').addEventListener('click',()=>{ui.archiv=!ui.archiv;void zeigeListe()});
  root.querySelector('[data-filter]').addEventListener('click',ev=>{const offen=root.querySelector('.pb-filter-mehr').classList.toggle('offen');ev.currentTarget.setAttribute('aria-expanded',String(offen))});
  root.querySelector('[data-klaeren]')?.addEventListener('click',()=>{
    ui.klaeren=!ui.klaeren;
    // Über die ganze Bibliothek; danach geht es dort weiter, wo man war.
    if(ui.klaeren){ui.davor=[ui.kategorie,ui.familie];ui.kategorie='alle';ui.familie=''}else if(ui.davor){[ui.kategorie,ui.familie]=ui.davor;ui.davor=null}
    root.querySelectorAll('[data-kat]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.kat===ui.kategorie)));renderErgebnis();adresseNeu()});
  root.querySelectorAll('[data-kat]').forEach(b=>b.addEventListener('click',()=>{
    ui.kategorie=b.dataset.kat;ui.familie='';ui.davor=null;root.querySelectorAll('[data-kat]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderErgebnis();adresseNeu()}));
  // Auf dem Telefon stehen die Kategorien in einer Zeile, die man schiebt: Die gewählte ist zu sehen.
  const reihe=root.querySelector('.pb-pills'),wahl=reihe?.querySelector('[aria-pressed="true"]');if(wahl)reihe.scrollLeft=wahl.offsetLeft-reihe.offsetLeft-16;
  renderErgebnis();
}
// Kategorie und Gruppe stehen in der Adresse: Damit führen «Zurück» und ein Link dorthin.
function adresseNeu(){try{const u=new URL(location.href);u.searchParams.set('kategorie',ui.kategorie);if(ui.familie)u.searchParams.set('familie',ui.familie);else u.searchParams.delete('familie');history.replaceState(history.state,'',u)}catch{}}
// In einer großen Kategorie eine zweite Zeile: die Arten, nach denen man sucht («WC», «Badewanne»). «WC, wandhängend» und «WC, bodenstehend»
// sind eine Gruppe; was nur einmal vorkommt, steht unter «Alle». Kleine Kategorien brauchen das nicht.
const gruppeVon=e=>String(e.familie||'').split(/[,(]/)[0].trim(),AB_GRUPPEN=12;
function zeigeFamilien(){
  const el=root.querySelector('[data-familien]');if(!el)return;
  const da=PROJEKT||ui.kategorie==='alle'?[]:daten.produkte.filter(e=>(ui.archiv?e.archiviert:!e.archiviert)&&e.kategorie===ui.kategorie),zahl=new Map();
  for(const e of da){const g=gruppeVon(e);if(g)zahl.set(g,(zahl.get(g)||0)+1)}
  const gruppen=[...zahl].filter(([g,n])=>n>1||g===ui.familie).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'de')).slice(0,14);
  el.hidden=!(da.length>=AB_GRUPPEN&&gruppen.length>1);if(el.hidden){ui.familie='';el.innerHTML='';return}
  if(ui.familie&&!gruppen.some(([g])=>g===ui.familie))ui.familie='';
  el.innerHTML=[['','Alle'],...gruppen.map(([g,n])=>[g,g+' · '+n])].map(([g,text])=>'<button type="button" class="pill" aria-pressed="'+(ui.familie===g)+'" data-familie="'+esc(g)+'">'+esc(text)+'</button>').join('');
  el.querySelectorAll('[data-familie]').forEach(b=>b.addEventListener('click',()=>{ui.familie=b.dataset.familie;renderErgebnis();adresseNeu();root.querySelector('[data-familie][aria-pressed="true"]')?.focus({preventScroll:true})}));
  const wahl=el.querySelector('[aria-pressed="true"]');if(wahl)el.scrollLeft=wahl.offsetLeft-el.offsetLeft-16;
}
function renderErgebnis(){
  const el=root.querySelector('[data-ergebnis]');if(!el)return;
  zeigeFamilien();
  const liste=gefiltert(),anzahl=root.querySelector('[data-zahl]'),zaehler=zaehleKategorien();
  root.querySelectorAll('[data-kat]').forEach(b=>{b.textContent=pillenText(b.dataset.kat,zaehler)});
  const fuer=ui.projekt!=='alle'?projekt(ui.projekt):null;
  const firma=ui.hersteller?daten.hersteller.find(h=>h.id===ui.hersteller):null;
  // Im Reiter (B2) steht das Projekt schon links: kurz «38 Produkte», der volle Satz im Tooltip.
  const zahl=liste.length+' '+(liste.length===1?'Eintrag':'Einträge')+(firma?' von '+firma.firma:'')+(fuer?' ausgewählt für '+projektName(fuer):''),
    wo=(ui.kategorie!=='alle'?' · '+katName(ui.kategorie):'')+(ui.familie?' · '+ui.familie:'')+(KG_HINWEIS[ui.kategorie]?' · '+KG_HINWEIS[ui.kategorie]:''),satz=zahl+wo;
  const gesetzt=[ui.herkunft!=='alle',!PROJEKT&&ui.projekt!=='alle',ui.sort!=='zuletzt',ui.archiv].filter(Boolean).length,filter=root.querySelector('[data-filter]');
  if(filter)filter.textContent='Filter'+(gesetzt?' · '+gesetzt:'');
  const offen=ui.archiv?0:daten.produkte.filter(e=>!e.archiviert&&(!PROJEKT||imProjekt(e))&&zuKlaeren(e)).length,klaeren=root.querySelector('[data-klaeren]');
  if(klaeren){klaeren.hidden=!offen&&!ui.klaeren;klaeren.textContent='Lieferbarkeit klären · '+offen;klaeren.setAttribute('aria-pressed',String(ui.klaeren))}
  if(anzahl){anzahl.innerHTML=IM_REITER&&PROJEKT?liste.length+' '+(liste.length===1?'Eintrag':'Einträge'):esc(zahl)+(wo?'<span class="pb-zahl-wo">'+esc(wo)+'</span>':'');anzahl.title=satz}
  // Produkte zuerst, darunter die Leistungen mit ihren Preisen aus Kostenberechnungen; nach Preis oder Projekten sortiert stehen beide in einer Reihe.
  const leistungen=!PROJEKT&&['zuletzt','name'].includes(ui.sort)?liste.filter(e=>e.typ==='leistung'):[],produkte=leistungen.length?liste.filter(e=>e.typ!=='leistung'):liste;
  const raster=l=>'<div class="pb-grid">'+l.map(karte).join('')+'</div>';
  el.innerHTML=`${liste.length?(produkte.length?raster(produkte):'')+(leistungen.length?(produkte.length?'<h2 class="pb-abschnitt">Leistungen <span class="meta">mit Preisen aus den Kostenberechnungen des Büros</span></h2>':'')+raster(leistungen):''):
      (PROJEKT?'<div class="card pb-leer"><p>'+(daten.produkte.some(imProjekt)?'Nichts gefunden. Andere Kategorie oder weniger Suchbegriffe?':
        'Für dieses Projekt ist noch nichts ausgewählt.')+'</p><p class="meta">Ausgewählt wird in der Produktbibliothek: «Zu Projekt» auf der Karte eines Produkts.</p></div>':
      '<div class="card pb-leer"><p>'+(fuer?'Für dieses Projekt ist hier noch nichts ausgewählt. «Zu Projekt» auf einer Karte wählt aus.':
        daten.produkte.length?'Nichts gefunden. Andere Kategorie oder weniger Suchbegriffe?':'Die Bibliothek ist noch leer.')+'</p>'+
      '<p class="meta">Am schnellsten mit «Unterlagen hochladen»: Die KI liest Datenblätter, Preislisten und Angebote, Sie prüfen, die Bibliothek übernimmt.</p></div>')}`;
  passeBilderEin(el);
  el.querySelectorAll('[data-zu-projekt]').forEach(b=>b.addEventListener('click',()=>zuProjekt(daten.produkte.find(e=>e.id===b.dataset.zuProjekt))));
  el.querySelectorAll('[data-karte-archiv]').forEach(b=>b.addEventListener('click',()=>void ausDerListe(b)));
  // Gari (01.12.2026): ein Klick irgendwo auf die Karte öffnet das Produktblatt, nicht nur auf den Namen. Knöpfe und
  // Links in der Karte (Zu Projekt, Telefon, E-Mail, Kontakt) behalten ihre eigene Wirkung; markierter Text bleibt markiert;
  // ein neuer Tab (Strg, Cmd, Umschalt) behält im Projekt das Projekt, wie ein Klick auf den Namen.
  el.onclick=ev=>{
    if(ev.defaultPrevented||ev.button!==0||ev.target.closest('a,button,input,select,textarea,label,summary'))return;
    if(String(window.getSelection?.()||'').trim())return;
    const name=ev.target.closest('.pb-karte')?.querySelector('h2 a[href]');if(!name)return;
    if(ev.metaKey||ev.ctrlKey||ev.shiftKey){window.open(mitProjekt(name.getAttribute('href')),'_blank','noopener');return}
    name.click();
  };
}
// Die Karte zeigt zuerst das Bild, darunter wer, was und zu welchem Preis. Ein Hinweis steht nur dort, wo etwas zu tun ist; alles Weitere
// sagt das Produktblatt (02.01.2027: Vier Zeilen standen auf fast jeder Karte gleich, das Bild nahm ein Drittel ein).
function karte(e){
  const b=preisBild(e),doks=dokumenteVon(e),k=kontaktVon(e),h=firmaVon(e),wer=firmaKurz(e.hersteller),marken=b.badges.filter(([art])=>art==='att');
  const datenblatt=doks.some(d=>d.art==='datenblatt'),wo=verwendungsZeile(e);
  // Was es vielleicht nicht mehr gibt, steht zuerst da: bevor jemand es auswählt, nicht beim Bestellen.
  if(zuKlaeren(e))marken.unshift(['att','Lieferbarkeit klären']);
  if(e.typ==='produkt'&&!datenblatt)marken.push(['mute','Datenblatt fehlt']);else if(e.typ==='produkt'&&e.status==='geprueft')marken.push(['ok','geprüft']);
  if(e.bestand)marken.push(['mute','Bestand']);
  const name=e.typ==='leistung'?'Leistung':h?'<a href="./herstellerkatalog.html?id='+esc(h.id)+'" title="'+esc(h.firma)+' im Herstellerkatalog">'+esc(wer||h.firma)+'</a>':esc(wer||'Hersteller offen');
  const preis='<p class="pb-preis'+(b.liste.length?b.ausFamilie?' familie':'':' leer')+'">'+esc(b.haupt)+(b.zusatz?' <span>'+esc(b.zusatz)+'</span>':'')+'</p>'+(b.meta?'<p class="meta">'+esc(b.meta)+'</p>':'');
  const knoepfe=(k.tel?'<a class="pb-knopf" href="'+esc(k.tel)+'" title="'+esc(k.nummer)+'" aria-label="'+esc((wer||'Hersteller')+' anrufen: '+k.nummer)+'">'+ICON_TELEFON+'</a>':'')+
    (k.mail?'<a class="pb-knopf" href="mailto:'+esc(k.mail)+'" title="'+esc(k.mail)+'" aria-label="'+esc('E-Mail an '+(wer||'den Hersteller')+': '+k.mail)+'">'+ICON_MAIL+'</a>':'');
  const zu=PROJEKT||e.archiviert?'':'<button type="button" class="btn" data-zu-projekt="'+esc(e.id)+'">Zu Projekt</button>',archiv=PROJEKT?'':kartenArchiv(e);
  return `<article class="card pb-karte">
    <div class="pb-karte-bild">${swatch(e)}${beispielVon(e)?'<span class="pb-marke">Beispielbild</span>':''}</div>
    <div class="pb-karte-text">
      <h2><a href="./produktbibliothek.html?id=${esc(e.id)}" title="${esc(e.name)}">${esc(e.name)}</a></h2>
      <p class="meta pb-wer">${[name,e.familie&&e.familie!==e.name?esc(e.familie):'',kgText(e)?'<span class="num-l">'+esc(kgText(e))+'</span>':''].filter(Boolean).join(' · ')}</p>
      ${preis}
      ${marken.length?'<div class="pb-chips">'+marken.map(badge).join('')+'</div>':''}
      ${wo?'<p class="pb-verwendung">'+esc(wo)+'</p>':''}
      ${zu||archiv||knoepfe?'<div class="pb-karte-fuss">'+zu+'<span class="pb-knoepfe">'+knoepfe+archiv+'</span></div>':''}
    </div></article>`;
}

// Ein Entwurf, den noch kein Projekt verwendet, geht mit einem Tipp ins Archiv: So ist ein Paket mit vielen Vorschlägen schnell durchgesehen.
// Ohne Rückfrage, denn «Zurückholen» steht danach da. Geprüftes und Verwendetes archiviert man auf dem Produktblatt.
const kartenArchiv=e=>e.archiviert?'<button type="button" class="btn" data-karte-archiv="'+esc(e.id)+'">Zurückholen</button>':
  e.typ==='produkt'&&e.status==='entwurf'&&!verwendungenVon(e).length?'<button type="button" class="pb-knopf" data-karte-archiv="'+esc(e.id)+'" title="Archivieren" aria-label="'+esc(e.name)+' archivieren">'+ICON_ARCHIV+'</button>':'';
async function setzeArchiv(e,archiviert){
  const {data,error}=await sb.from('office_produkte').update({archiviert}).eq('id',e.id).select('*').maybeSingle();
  if(error||!data){meldung('Das hat nicht geklappt'+(error?': '+error.message:'.'),'warn');return null}
  daten.produkte=daten.produkte.map(p=>p.id===e.id?data:p);return data;
}
// Die nächste Karte rückt an dieselbe Stelle: Ein doppelter Tipp soll sie nicht mitnehmen.
let archivUhr=0,archivBis=0;
async function ausDerListe(knopf){
  const e=daten.produkte.find(p=>p.id===knopf.dataset.karteArchiv);if(!e||knopf.disabled||Date.now()<archivBis)return;
  knopf.disabled=true;archivBis=Date.now()+400;const neu=await setzeArchiv(e,!e.archiviert);if(!neu){knopf.disabled=false;return}
  archivBis=Date.now()+400;renderErgebnis();if(neu.archiviert)sagArchiv(neu);
}
function sagArchiv({id,name}){
  document.querySelector('.pb-ansage')?.remove();clearTimeout(archivUhr);
  const el=document.createElement('div');el.className='pb-ansage';el.setAttribute('role','status');
  el.innerHTML='<span>«'+esc(name)+'» ist im Archiv.</span><button type="button">Zurückholen</button>';document.body.append(el);
  archivUhr=setTimeout(()=>el.remove(),9000);
  el.querySelector('button').addEventListener('click',async()=>{const e=daten.produkte.find(p=>p.id===id);el.remove();if(!e)return;if(await setzeArchiv(e,false)){if(!bilder.has(id))await ladeBilder([e]);renderErgebnis()}});
}

// ---------- Produktblatt ----------
async function zeigeProdukt(id){
  const e=daten.produkte.find(p=>p.id===id);
  if(!e){fehler('Diesen Eintrag gibt es nicht (mehr) in der Bibliothek.');return}
  await ladeBilder([e]);
  renderProdukt(e);
}
function renderProdukt(e){
  const doks=dokumenteVon(e),eigene=preiseVon(e),familie=familienPreise(e),verw=verwendungenVon(e);
  const datenblatt=doks.find(d=>d.art==='datenblatt');
  const merkmale=(e.merkmale||[]).filter(m=>m&&m.feld);
  // Ohne Datenblatt stehen die Angaben oft in einer Preisliste oder Montageanleitung: Dann führt die Seite dorthin.
  const beleg=datenblatt||doks.find(d=>d.art!=='bild'&&merkmale.some(m=>m.dokument_id===d.id));
  const kopf=[e.typ==='leistung'?'Leistung, kein Produkt':(e.hersteller||'Hersteller offen'),e.serie?'Serie '+e.serie:'',e.familie?'Familie «'+e.familie+'»':'',kgText(e),
    e.status==='geprueft'&&e.geprueft_am?'geprüft am '+datum(e.geprueft_am):'Entwurf'].filter(Boolean).join(' · ');
  const hinweise=hinweiseFuer(eigene),offen=IMP.nochOffen(e.fehlend,{preis:!!eigene.length,datenblatt:!!datenblatt,merkmale});
  // Fotos stehen oben als Bilder; in der Liste der Dokumente klappen sie auf, damit das Datenblatt nicht zwischen ihnen verschwindet.
  const fotos=doks.filter(d=>d.art==='bild'),papiere=doks.filter(d=>d.art!=='bild');
  const dokZeile=d=>`<li><span><b>${esc(DOKARTEN[d.art]||d.art)}</b><br><span class="meta">${esc(d.name)}${d.seiten?' · '+d.seiten+' S.':''}${d.gelesen_am?' · von der KI gelesen':''}</span></span>
            <span class="pb-dok-aktionen">${d.mime_type==='application/pdf'&&!d.gelesen_am&&d.size_bytes<=MAX_LESEN?'<button type="button" class="btn btn-quiet" data-dok-lesen="'+esc(d.id)+'">Von der KI lesen lassen</button>':''}<button type="button" class="btn btn-quiet" data-oeffnen="${esc(d.id)}">Öffnen</button>${d.created_by===nutzer.id||mitglied.role==='admin'?'<button type="button" class="btn btn-quiet btn-danger" data-dok-weg="'+esc(d.id)+'">Entfernen</button>':''}</span></li>`;
  // Was das Büro für die Familie angesetzt oder bezahlt hat, steht offen da; Listenpreise anderer Produkte klappen auf.
  const familieBuero=familie.filter(x=>x.art!=='listenpreis_material'),familieListe=familie.filter(x=>x.art==='listenpreis_material'),hinweiseFamilie=hinweiseFuer(familieBuero);
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="${esc(listenAdresse(e))}">${PROJEKT?'‹ Auswahl des Projekts':'‹ Produktbibliothek'}</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">${e.typ==='leistung'?'Leistung':'Produkt'} · ${esc(katEins(e.kategorie))}${e.bestand?' · Bestand':''}${e.archiviert?' · archiviert':''}</p>
      <h1>${esc(e.name)}</h1><p class="pb-intro">${esc(kopf)}${/^https:\/\//.test(e.quelle_url||'')?' · <a href="'+esc(e.quelle_url)+'" target="_blank" rel="noopener noreferrer">Seite des Herstellers</a>':''}</p></div>
      <div class="pb-actions"><button type="button" class="btn btn-primary" data-zu-projekt>Zu Projekt</button>
        <a class="btn" href="./produktbibliothek.html?bearbeiten=${esc(e.id)}">Bearbeiten</a>
        <button type="button" class="btn" data-archivieren>${e.archiviert?'Zurückholen':'Archivieren'}</button></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    ${klaerHinweis(e,true)}
    <div class="pb-cols pb-blatt">
      <div class="pb-side">
        ${swatch(e,'pb-swatch gross')}
        ${beispielVon(e)?'<p class="meta pb-bildtext">Beispielbild: Es zeigt die Leistung, kein bestimmtes Produkt.</p>':''}
        ${doks.filter(d=>d.art==='bild').length>1?'<div class="pb-thumbs" role="group" aria-label="Fotos" data-fotos></div><button type="button" class="btn" data-foto-vorn hidden>Dieses Foto auf der Karte zeigen</button>':''}
        <label class="btn">${doks.some(d=>d.art==='bild')?'Weiteres Foto':'Foto hinzufügen'}<input type="file" class="pb-datei" accept="image/jpeg,image/png,image/webp" data-foto></label>
        ${e.beschreibung?'<section class="card pb-box pb-worum"><p>'+esc(e.beschreibung)+'</p></section>':''}
        ${herstellerBox(e)}
        <section class="card pb-box"><h2 class="pb-h2">Dokumente</h2>
          ${papiere.length?'<ul class="pb-doks">'+papiere.map(dokZeile).join('')+'</ul>':'<p class="meta">Noch kein Dokument.</p>'}
          ${fotos.length?'<details class="pb-import-teil"><summary>Fotos verwalten <span class="meta">'+fotos.length+'</span></summary><ul class="pb-doks">'+fotos.map(dokZeile).join('')+'</ul></details>':''}
          <div class="pb-dok-neu">
            <label class="meta" for="pbDokArt">Art</label>
            <select id="pbDokArt" class="pb-input">${Object.entries(DOKARTEN).map(([k,t])=>'<option value="'+k+'"'+(k===(datenblatt?'preisliste':'datenblatt')?' selected':'')+'>'+esc(t)+'</option>').join('')}</select>
            <label class="btn">Dokument hochladen<input type="file" id="pbDokDatei" class="pb-datei" accept=".pdf,.jpg,.jpeg,.png,.webp"></label>
          </div>
          <p class="meta">Ein Dokument kann die KI danach lesen; neue Angaben und Preise kommen erst nach Ihrer Prüfung dazu.</p>
        </section>
      </div>
      <div class="pb-main">
        <section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Technische Daten</h2><p class="meta">${datenblatt?'Jede Angabe nennt die Seite im Datenblatt':beleg?'Jede Angabe nennt ihre Seite':'Ohne Datenblatt: Angaben von Hand'}</p></div>
          ${merkmale.length?'<dl class="pb-merkmale">'+merkmale.map(m=>`<div><dt>${esc(m.feld)}</dt><dd><span>${esc(m.wert)}</span>${m.seite&&beleg?' <button type="button" class="pb-seite" data-seite="'+Number(m.seite)+'" data-dok="'+esc(m.dokument_id||beleg.id)+'">S. '+Number(m.seite)+'</button>':''}</dd></div>`).join('')+'</dl>':'<p class="meta">Noch keine Angaben.</p>'}
          ${offen.length?'<p class="pb-fehlt">'+(datenblatt?'Nicht im Datenblatt: ':'Noch offen: ')+esc(offen.join(' · '))+'</p>':''}
          ${e.typ==='produkt'&&e.status!=='geprueft'&&!e.archiviert&&beleg&&merkmale.length?'<button type="button" class="btn" data-geprueft>Mit '+(datenblatt?'dem Datenblatt':'der Unterlage')+' verglichen: geprüft</button>':''}
        </section>
        ${e.kategorie==='heizkoerper'?heizBox(merkmale):''}
        <section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Preise</h2><p class="meta">netto · jeder Preis mit Stand, Art und Quelle</p></div>
          ${eigene.length?preisTabelle(eigene,true):'<p class="meta">Für diesen Eintrag ist noch kein Preis eingetragen.</p>'}
          ${hinweise.length?'<div class="pb-chips">'+hinweise.map(badge).join('')+'</div>':''}
          ${uebernommen(eigene).length?'<p class="pb-warn">'+KOPIE_TEXT+'</p>':''}
          ${eigene.some(x=>x.art==='listenpreis_material')&&!eigene.some(x=>EINGEBAUT.has(x.art))?'<p class="meta">Ein Listenpreis ist kein eingebauter Preis: '+(['bodenbelag','wandbelag'].includes(e.kategorie)?'Kleber, Verlegen und Zubehör':'Montage und Zubehör')+' kommen aus dem Element der Kostenberechnung'+(e.familie?' «'+esc(e.familie)+'»':'')+'.</p>':''}
          <button type="button" class="btn" data-preis-neu>Preis eintragen</button>
          ${familieBuero.length?'<h3 class="pb-h3">Preise der Familie «'+esc(e.familie)+'»</h3><p class="meta">Aus anderen Einträgen derselben Familie, zum Vergleich.</p>'+
            (hinweiseFamilie.length?'<div class="pb-chips">'+hinweiseFamilie.map(badge).join('')+'</div>':'')+
            (uebernommen(familieBuero).length?'<p class="pb-warn">'+KOPIE_TEXT+'</p>':'')+preisTabelle(familieBuero,false,true):''}
          ${familieListe.length?'<details class="pb-import-teil"><summary>Listenpreise anderer Produkte der Familie «'+esc(e.familie)+'» <span class="meta">'+familieListe.length+'</span></summary>'+preisTabelle(familieListe,false,true)+'</details>':''}
        </section>
        ${poolZeigen(e,eigene,familie)?`<section class="card pb-box" data-pool aria-live="polite"><div class="pb-box-kopf"><h2 class="pb-h2">Kennwerte aus eigenen Projekten</h2>
          <p class="meta">aus den Kostenberechnungen und Vergaben des Büros, zum Vergleich</p></div><div data-pool-inhalt><p class="meta">werden gesucht …</p></div></section>`:''}
        <section class="card pb-box"><h2 class="pb-h2">Verwendet in</h2>
          ${verw.length?verwendungsTabelle(verw):'<p class="meta">In keinem Projekt.</p>'}
        </section>
      </div>
    </div>
  </div>`;
  root.querySelector('[data-zu-projekt]').addEventListener('click',()=>zuProjekt(e));
  root.querySelector('[data-archivieren]').addEventListener('click',()=>archivieren(e));
  root.querySelector('[data-preis-neu]').addEventListener('click',()=>preisDialog(e));
  root.querySelector('[data-link-stimmt]')?.addEventListener('click',async ev=>{
    const knopf=ev.currentTarget;knopf.disabled=true;
    const {data,error}=await sb.from('office_produkt_seiten').update({stimmt_am:new Date().toISOString()}).eq('produkt_id',e.id).select(SEITE_FELDER).maybeSingle();
    if(error||!data){knopf.disabled=false;meldung('Nicht gespeichert: '+(error?.message||'Bitte noch einmal versuchen.'),'warn');return}
    daten.seiten.set(e.id,data);renderProdukt(e);meldung('Der Link gilt. Der Hinweis kommt erst wieder, wenn sich der Link ändert.','info');
  });
  root.querySelector('[data-geprueft]')?.addEventListener('click',async ev=>{
    ev.target.disabled=true;
    const {data,error}=await sb.from('office_produkte').update({status:'geprueft'}).eq('id',e.id).select('*').single();
    if(error||!data){ev.target.disabled=false;meldung('Nicht gespeichert: '+(error?.message||'Bitte noch einmal versuchen.'),'warn');return}
    Object.assign(e,data);renderProdukt(e);meldung('Geprüft, mit heutigem Datum.','info');
  });
  root.querySelectorAll('[data-oeffnen]').forEach(b=>b.addEventListener('click',()=>oeffneDokument(b.dataset.oeffnen)));
  root.querySelectorAll('[data-seite]').forEach(b=>b.addEventListener('click',()=>oeffneDokument(b.dataset.dok,Number(b.dataset.seite))));
  root.querySelectorAll('[data-dok-weg]').forEach(b=>b.addEventListener('click',()=>dokumentEntfernen(e,b.dataset.dokWeg)));
  root.querySelectorAll('[data-preis-weg]').forEach(b=>b.addEventListener('click',()=>preisEntfernen(e,b.dataset.preisWeg)));
  root.querySelectorAll('[data-dok-lesen]').forEach(b=>b.addEventListener('click',()=>bestehendesLesen(e,b.dataset.dokLesen)));
  root.querySelectorAll('[data-status]').forEach(s=>s.addEventListener('change',()=>statusAendern(e,s.dataset.status,s.value)));
  // Liegt im Projekt ein Modell, zeigt es, wo das Produkt steckt.
  root.querySelectorAll('[data-im-modell]').forEach(b=>{b.addEventListener('click',()=>window.TBA_MODELL_VERWEIS.oeffne(b.dataset.imModell,{produkt:e.id}));void window.TBA_MODELL_VERWEIS?.hat(sb,b.dataset.imModell).then(da=>{b.hidden=!da})});
  root.querySelector('#pbDokDatei').addEventListener('change',ev=>{const f=ev.target.files?.[0];if(f)void dokumentHochladen(e,f,root.querySelector('#pbDokArt').value)});
  root.querySelector('[data-foto]').addEventListener('change',ev=>{const f=ev.target.files?.[0];if(f)void dokumentHochladen(e,f,'bild')});
  if(root.querySelector('[data-pool]'))void zeigePool(e);
  if(root.querySelector('[data-fotos]'))void zeigeFotos(e,doks.filter(d=>d.art==='bild'));
}
// Ein Heizkörper mit Wärmepumpe: was von der Normleistung bleibt, wenn das Wasser nur noch 55 oder 45 °C hat (heizleistung.js).
function heizBox(merkmale){
  const h=window.TBA_HEIZLEISTUNG?.rechne(merkmale);if(!h)return '';
  const n=zahl(h.n),woher={blatt:'mit dem Exponenten aus dem Datenblatt (n = '+n+')',zwei:'mit dem Exponenten aus den beiden Leistungen im Datenblatt (n = '+n+')',angenommen:'mit einem angenommenen Exponenten (n = '+n+'), weil das Datenblatt keinen nennt'}[h.herkunft];
  return `<section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Leistung je Vorlauftemperatur</h2><p class="meta">${esc(h.groesse?'Baugröße '+h.groesse:'Eine Wärmepumpe arbeitet mit 55 °C und weniger')}</p></div>
    <div class="pb-tabelle pb-schmal"><table><thead><tr><th scope="col">Vorlauf / Rücklauf</th>${window.TBA_HEIZLEISTUNG.RAEUME.map(l=>'<th scope="col" class="num">'+(l===20?'Raum 20 °C':'Bad 24 °C')+'</th>').join('')}</tr></thead><tbody>${
      h.zeilen.map(z=>'<tr><td>'+z.v+' / '+z.r+' °C</td>'+z.werte.map(w=>'<td class="num">'+(w.blatt?'<b>'+esc(zahl(w.watt))+' W</b>':esc(zahl(w.watt))+' W')+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
    <p class="meta">Fett steht, was das Datenblatt nennt; der Rest ist gerechnet, ${esc(woher)}. Für die Auslegung gilt die Berechnung der Fachplanung.</p></section>`;
}
// Mehrere Fotos eines Produkts: Vorn steht das der Karte, die anderen zum Antippen darunter; jedes lässt sich nach vorn holen (30.12.2026).
async function zeigeFotos(e,fotos){
  const {data}=await sb.storage.from(BUCKET).createSignedUrls(fotos.map(d=>d.storage_path),900);
  const el=root.querySelector('[data-fotos]'),gross=root.querySelector('.pb-swatch.gross img');if(!el||!gross)return;
  const url=new Map((data||[]).filter(x=>x.signedUrl).map(x=>[x.path,x.signedUrl])),da=fotos.filter(d=>url.has(d.storage_path));
  el.innerHTML=da.map((d,i)=>'<button type="button" class="pb-thumb" aria-pressed="'+!i+'" title="'+esc(d.name)+'"><img src="'+esc(url.get(d.storage_path))+'" alt="Foto '+(i+1)+'"></button>').join('');
  const vorn=root.querySelector('[data-foto-vorn]');let gewaehlt=0;
  el.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>{gewaehlt=i;if(vorn)vorn.hidden=!i;gross.src=url.get(da[i].storage_path);el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
  vorn?.addEventListener('click',()=>{const d=da[gewaehlt];if(d&&!vorn.disabled){vorn.disabled=true;void fotoNachVorn(e,d).finally(()=>{vorn.disabled=false})}});
}
// Das Foto der Karte steht auch in der Mustermappe, im Modell und in Pages, solange dort niemand ein anderes gewählt hat.
async function fotoNachVorn(e,d){
  const {data,error}=await sb.rpc('office_produkt_foto_vorn',{p_dokument:d.id});
  if(error||!data){meldung('Das Foto konnte nicht nach vorn geholt werden'+(error?.message?': '+error.message:'.'),'warn');return}
  const x=daten.dokumente.find(y=>y.id===d.id);if(x)x.vorn_seit=data;bilder.delete(e.id);await ladeBilder([e]);
  renderProdukt(e);meldung('Dieses Foto steht jetzt auf der Karte.');
}
// ---------- Kennwerte aus eigenen Projekten (Datenpool der Kostenberechnungen, 01.12.2026) ----------
// Gari fragte am 01.12.2026, ob die Preise beim Anlegen von selbst verknüpft werden. Das Produktblatt sucht in allen Kostenberechnungen
// des Büros nach der Familie (sonst dem Namen), mit der Kostengruppe der Preise: gleiche Suche wie im Inspektor der
// Kostenberechnung (kosten-pool.js). Werte wie eingetragen, mit ihrem Kostenstand; ein Vergleich, kein Preis des Produkts.
// Stehen schon Ansätze aus Kostenberechnungen beim Eintrag oder seiner Familie, zeigt die Box nichts doppelt.
const RECHNEN=window.TBA_KOSTEN_RECHNEN,POOL=window.TBA_KOSTEN_POOL,VERGABEN=window.TBA_VERGABE_PREISE;
let poolLaden=null;
const poolZeigen=(e,eigene,familie)=>!!RECHNEN&&!!POOL&&![...eigene,...familie].some(x=>x.art==='ansatz_kobe');
function ladePool(){
  if(!poolLaden)poolLaden=(async()=>{
    const [{data,error},v]=await Promise.all([sb.from('office_kosten_instances').select('id,project_number,project_name,is_archived,state').limit(300),
      VERGABEN?VERGABEN.pool(sb,RECHNEN,POOL):{eintraege:[],vergaben:0}]);
    if(error)return {fehler:'Der Datenpool ist gerade nicht erreichbar.'};
    return {eintraege:[...POOL.eintraege(data||[],RECHNEN),...v.eintraege],kostenberechnungen:(data||[]).length,vergaben:v.vergaben};
  })().catch(()=>({fehler:'Der Datenpool ist gerade nicht erreichbar.'}));
  return poolLaden;
}
function poolSuche(e){
  const kg=kgVon(e)[0]||'',l=preiseVon(e).length?preiseVon(e):familienPreise(e),einheit=l.length?haeufigste(l.map(x=>x.einheit)):'';
  return {text:e.familie||e.name,kg,verwandt:!!kg,alleKg:!kg,einheit,andereEinheiten:!einheit};
}
const centZahl=c=>zahl(Number(POOL.centText(c)));
async function zeigePool(e){
  const el=root.querySelector('[data-pool]');if(!el)return;
  const d=await ladePool(),inhalt=el.querySelector('[data-pool-inhalt]');
  if(!el.isConnected||!inhalt)return;
  if(d.fehler){inhalt.innerHTML='<p class="meta">'+esc(d.fehler)+'</p>';return}
  const o=poolSuche(e);
  let treffer=POOL.suche(d.eintraege,o);
  if(!treffer.length&&e.familie&&e.familie!==e.name)treffer=POOL.suche(d.eintraege,{...o,text:e.name});
  const gruppen=POOL.gruppiere(treffer).filter(g=>!g.nichtInSumme);
  if(!gruppen.length){inhalt.innerHTML='<p class="meta">In '+POOL.quellenText(d)+' des Büros steht dazu noch nichts'+(o.kg?' (KG '+esc(o.kg)+')':'')+'.</p>';return}
  const stat=POOL.statistik(gruppen,null,RECHNEN),eh=o.einheit||gruppen[0].einheit;
  const zeile=g=>{const u=g.ursprung;return '<li><b class="num">'+esc(centZahl(g.epCent))+' €/'+esc(g.einheit)+'</b> <span>'+esc([u.nr,u.projekt].filter(Boolean).join(' '))+
    (u.kg?' · KG '+esc(u.kg):'')+' · «'+esc(String(u.bez||u.titel).slice(0,90))+'»</span><br><span class="meta">'+
    esc([u.kostenstand?'Kostenstand '+RECHNEN.quartalText(u.kostenstand):'',POOL.HERKUNFT[u.herkunft]||'',u.vergabe?u.detail:'',g.kopie?'gleich in '+g.kostenberechnungen+' Kostenberechnungen, zählt einmal':''].filter(Boolean).join(' · '))+'</span></li>'};
  inhalt.innerHTML='<p><b>'+treffer.length+(treffer.length===1?' Wert':' Werte')+'</b> aus '+POOL.quellenText(stat)+
    (stat.n>=2?' · Spanne '+esc(centZahl(stat.minCent))+' bis '+esc(centZahl(stat.maxCent))+' €/'+esc(eh):'')+(stat.n>=3?' · Median '+esc(centZahl(stat.medianCent))+' €/'+esc(eh):'')+'</p>'+
    '<ul class="pb-pool">'+gruppen.slice(0,5).map(zeile).join('')+'</ul>'+(gruppen.length>5?'<p class="meta">… und '+(gruppen.length-5)+' weitere.</p>':'')+
    '<p class="meta">Gesucht nach «'+esc(o.text)+'»'+(o.kg?' in KG '+esc(o.kg)+(POOL.VERWANDT[o.kg]?' und '+esc(POOL.VERWANDT[o.kg].join(', ')):''):' in allen Kostengruppen')+
    '. Werte wie in der jeweiligen Kostenberechnung oder Vergabe, mit ihrem Kostenstand: ein Vergleich, kein Preis dieses Produkts. Ein Angebot zum Produkt ist die bessere Quelle.</p>';
}
function preisTabelle(liste,eigene,familie=false){
  const mitProjekt=liste.some(x=>quelleVon(x)||x.menge);
  const zeilen=liste.slice().sort((a,b)=>String(b.stand||'').localeCompare(String(a.stand||''))).map(x=>{
    const darf=eigene&&(x.created_by===nutzer.id||mitglied.role==='admin');
    const herkunft=[quelleVon(x),x.menge?zahl(x.menge)+' '+x.einheit:''].filter(Boolean).join(' · ');
    const beleg=x.dokument_id&&daten.dokumente.some(d=>d.id===x.dokument_id)?'<button type="button" class="pb-seite" data-seite="'+(Number(x.seite)||1)+'" data-dok="'+esc(x.dokument_id)+'">'+(x.seite?'S. '+Number(x.seite):'Öffnen')+'</button>':'';
    const quelle=[x.kg?'KG '+esc(x.kg):'',quelleName(x.quelle),!beleg&&x.seite?'S. '+esc(x.seite):''].filter(Boolean).join(' · ')+(beleg?' '+beleg:'');
    const eintrag=familie?daten.produkte.find(p=>p.id===x.produkt_id):null;
    return `<tr><td class="num-l p-stand">${esc(x.stand?datum(x.stand):'—')}</td>
      <td class="p-art"><span class="chip ${MARKT.has(x.art)?'chip-ok':x.art==='listenpreis_material'?'chip-src':'chip-mute'}">${esc(PREISARTEN[x.art]||x.art)}</span></td>
      <td class="num p-betrag">${esc(geld(x.betrag))}</td><td class="p-einheit">${esc(x.einheit)}</td>
      ${mitProjekt?'<td class="p-projekt">'+esc(herkunft||'—')+'</td>':''}<td class="p-quelle">${quelle||'—'}${eintrag?'<br><a class="meta" href="./produktbibliothek.html?id='+esc(eintrag.id)+'">'+esc(eintrag.name)+'</a>':''}${x.kommentar?'<br><span class="meta">'+esc(x.kommentar)+'</span>':''}</td>
      <td class="p-aktion">${darf?'<button type="button" class="btn btn-quiet btn-danger" data-preis-weg="'+esc(x.id)+'">Entfernen</button>':''}</td></tr>`}).join('');
  return `<div class="pb-tabelle pb-preise"><table><thead><tr><th scope="col">Stand</th><th scope="col">Art</th><th scope="col" class="num">€ netto</th><th scope="col">Einheit</th>
    ${mitProjekt?'<th scope="col">Projekt · Menge</th>':''}<th scope="col">Quelle</th><th scope="col"><span class="sr">Aktion</span></th></tr></thead><tbody>${zeilen}</tbody></table></div>`;
}
function verwendungsTabelle(liste){
  return `<div class="pb-tabelle"><table><thead><tr><th scope="col">Projekt</th><th scope="col">Code</th><th scope="col">Stand der Bemusterung</th><th scope="col">Notiz</th></tr></thead><tbody>${
    liste.map(v=>{const p=projekt(v.projekt_id),darf=darfProjekt(p);
      return `<tr><td>${esc(projektName(p)||'Projekt')}${v.status!=='verworfen'&&(!IM_REITER||v.projekt_id===PROJEKT)?'<button type="button" class="btn btn-quiet pb-im-modell" data-im-modell="'+esc(v.projekt_id)+'" hidden>Im Modell zeigen</button>':''}</td><td>${esc(v.code||'—')}</td>
        <td>${darf?'<label class="sr" for="st-'+esc(v.id)+'">Stand</label><select id="st-'+esc(v.id)+'" class="pb-input" data-status="'+esc(v.id)+'">'+STATI.map(s=>'<option'+(s===v.status?' selected':'')+'>'+s+'</option>').join('')+'</select>':esc(v.status)}
        </td><td>${esc(v.notiz||'—')}</td></tr>`}).join('')}</tbody></table></div>`;
}
async function oeffneDokument(id,seite){
  const d=daten.dokumente.find(x=>x.id===id);if(!d)return;
  const fenster=window.open('','_blank');
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(d.storage_path,600);
  if(error||!data?.signedUrl){fenster?.close();meldung('Das Dokument ist gerade nicht erreichbar.','warn');return}
  const url=data.signedUrl+(seite&&d.mime_type==='application/pdf'?'#page='+seite:'');
  if(fenster)fenster.location.href=url;else location.href=url;
}
async function dokumentHochladen(e,datei,art){
  if(!MIMES.includes(datei.type)){meldung('Bitte ein PDF oder Bild (JPG, PNG, WebP).','warn');return}
  if(datei.size>MAX_DATEI){meldung('Die Datei ist größer als 25 MB.','warn');return}
  meldung('Wird hochgeladen …');
  try{
    const d=await speichereDokument(e.id,datei,art,null,null);
    daten.dokumente.unshift(d);if(d.art==='bild')await ladeBilder([e]);
    renderProdukt(e);meldung('Hochgeladen: '+d.name+'.','info');
  }catch(err){console.error('Dokument',err);meldung('Das Dokument konnte nicht gespeichert werden: '+(err?.message||err),'warn')}
}
async function speichereDokument(produktId,datei,art,seiten,gelesen){
  const endung={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[datei.type]||'bin';
  const pfad=nutzer.id+'/'+produktId+'/'+crypto.randomUUID()+'.'+endung;
  const {error:upErr}=await sb.storage.from(BUCKET).upload(pfad,datei,{contentType:datei.type,upsert:false});
  if(upErr)throw upErr;
  const {data,error}=await sb.from('office_produkt_dokumente').insert({produkt_id:produktId,art,name:String(datei.name||'Dokument').slice(0,200),
    storage_path:pfad,mime_type:datei.type,size_bytes:datei.size,seiten:seiten||null,gelesen_am:gelesen?new Date().toISOString():null}).select('*').single();
  if(error){await sb.storage.from(BUCKET).remove([pfad]);throw error}
  return data;
}
// Jeder Dialog beginnt leer: ein altes «ja» in returnValue darf beim Schließen mit Esc nicht mehr zählen.
function oeffneDialog(html,beimSchliessen=null){
  dialog.onclose=null;dialog.returnValue='';dialog.innerHTML=html;dialog.onclose=beimSchliessen;dialog.showModal();
  return dialog.querySelector('form');
}
function frage(titel,text,ja,neinText='Abbrechen'){
  return new Promise(ok=>{
    oeffneDialog(`<form method="dialog" class="pb-frage"><h2>${esc(titel)}</h2><p>${esc(text)}</p>
      <div class="pb-actions"><button value="ja" class="btn btn-primary">${esc(ja)}</button><button value="nein" class="btn">${esc(neinText)}</button></div></form>`,
      ()=>ok(dialog.returnValue==='ja'));
  });
}
async function dokumentEntfernen(e,id){
  const d=daten.dokumente.find(x=>x.id===id);if(!d)return;
  if(!await frage('Dokument entfernen?','«'+d.name+'» wird aus der Bibliothek entfernt. Angaben und Preise, die daraus übernommen wurden, bleiben.','Entfernen'))return;
  const {error}=await sb.from('office_produkt_dokumente').delete().eq('id',id);
  if(error){meldung('Das Dokument konnte nicht entfernt werden: '+error.message,'warn');return}
  await sb.storage.from(BUCKET).remove([d.storage_path]);
  daten.dokumente=daten.dokumente.filter(x=>x.id!==id);
  if(d.art==='bild'){bilder.delete(e.id);await ladeBilder([e])}
  renderProdukt(e);
}
async function preisEntfernen(e,id){
  if(!await frage('Preis entfernen?','Der Preis wird aus der Bibliothek entfernt.','Entfernen'))return;
  const {error}=await sb.from('office_produkt_preise').delete().eq('id',id);
  if(error){meldung('Der Preis konnte nicht entfernt werden: '+error.message,'warn');return}
  daten.preise=daten.preise.filter(x=>x.id!==id);renderProdukt(e);
}
async function statusAendern(e,id,status){
  const {data,error}=await sb.from('office_produkt_verwendungen').update({status}).eq('id',id).select('*').maybeSingle();
  if(error||!data){meldung('Der Stand konnte nicht geändert werden'+(error?': '+error.message:'.'),'warn');renderProdukt(e);return}
  daten.verwendungen=daten.verwendungen.map(v=>v.id===id?data:v);meldung('Stand geändert: '+status+'.','info');
}
async function archivieren(e){
  const zurueck=e.archiviert;
  if(!zurueck&&!await frage('Archivieren?','«'+e.name+'» verschwindet aus der Bibliothek, bleibt aber mit Preisen und Dokumenten im Archiv.','Archivieren'))return;
  const data=await setzeArchiv(e,!zurueck);if(!data)return;
  // Archiviert: gleich zurück in die Liste, an die Stelle von vorher; dort steht «Zurückholen».
  if(zurueck||!merke(WEG,{id:data.id,name:data.name}))renderProdukt(data);else location.replace(listenAdresse(data));
}

// ---------- Preis eintragen ----------
function preisDialog(e){
  const projekte=daten.projekte.filter(p=>p.status==='aktiv');
  const form=oeffneDialog(`<form method="dialog" class="pb-form" id="pbPreisForm"><h2>Preis eintragen</h2><p class="meta">${esc(e.name)}</p>
    <div class="pb-felder">
      <label>Art<select name="art" class="pb-input">${Object.entries(PREISARTEN).map(([k,t])=>'<option value="'+k+'">'+esc(t)+'</option>').join('')}</select></label>
      <label>€ netto<input name="betrag" class="pb-input" inputmode="decimal" required placeholder="z. B. 85,50"></label>
      <label>Einheit<select name="einheit" class="pb-input">${EINHEITEN.map(x=>'<option>'+x+'</option>').join('')}</select></label>
      <label>Stand<input name="stand" type="date" class="pb-input"></label>
      <label>Projekt<select name="projekt" class="pb-input"><option value="">—</option>${projekte.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===PROJEKT?' selected':'')+'>'+esc(projektName(p))+'</option>').join('')}<option value="frei">anderes Projekt …</option></select></label>
      <label>anderes Projekt<input name="projektText" class="pb-input" maxlength="160" placeholder="Projektnummer oder Name"></label>
      <label>Menge<input name="menge" class="pb-input" inputmode="decimal"></label>
      <label>KG<input name="kg" class="pb-input" inputmode="numeric" maxlength="3" placeholder="z. B. 353"></label>
      <label class="breit">Quelle<input name="quelle" class="pb-input" maxlength="300" placeholder="z. B. Angebot Firma, Preisliste S. 4"></label>
      <label class="breit">Kommentar<input name="kommentar" class="pb-input" maxlength="1000"></label>
    </div>
    <p class="pb-banner warn" data-dialog-fehler hidden></p>
    <div class="pb-actions"><button value="speichern" class="btn btn-primary">Speichern</button><button value="abbrechen" class="btn" formnovalidate>Abbrechen</button></div></form>`);
  form.addEventListener('submit',async ev=>{
    if(ev.submitter?.value!=='speichern')return;
    ev.preventDefault();
    const f=new FormData(form),betrag=dezimal(f.get('betrag')),menge=f.get('menge')?dezimal(f.get('menge')):null,kg=String(f.get('kg')||'').trim();
    const fehlerEl=dialog.querySelector('[data-dialog-fehler]');
    if(betrag===null||(f.get('menge')&&menge===null)||(kg&&!/^[1-8]\d\d$/.test(kg))){fehlerEl.textContent='Bitte Betrag, Menge und KG als Zahl angeben.';fehlerEl.hidden=false;return}
    const projektWahl=String(f.get('projekt')||'');
    const zeile={produkt_id:e.id,art:f.get('art'),betrag,einheit:f.get('einheit'),stand:f.get('stand')||null,
      projekt_id:UUID.test(projektWahl)?projektWahl:null,projekt_bezeichnung:projektWahl==='frei'?(String(f.get('projektText')||'').trim().slice(0,160)||null):null,
      menge,kg:kg||null,quelle:String(f.get('quelle')||'').trim().slice(0,300)||null,kommentar:String(f.get('kommentar')||'').trim().slice(0,1000)||null};
    const {data,error}=await sb.from('office_produkt_preise').insert(zeile).select('*').single();
    if(error){fehlerEl.textContent='Nicht gespeichert: '+error.message;fehlerEl.hidden=false;return}
    daten.preise.unshift(data);dialog.close();renderProdukt(e);meldung('Preis eingetragen.','info');
  });
}
function dezimal(t){const v=String(t??'').trim().replace(/\s/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.');
  if(!/^\d{1,12}(\.\d{1,4})?$/.test(v))return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null}

// ---------- Zu Projekt ----------
function naechsterCode(projektId,kategorie){
  const kurz=KAT.get(kategorie)?.kurz||'SO';
  const benutzt=new Set(daten.verwendungen.filter(v=>v.projekt_id===projektId&&v.code).map(v=>v.code));
  for(let i=1;i<1000;i++){const c=kurz+'-'+String(i).padStart(2,'0');if(!benutzt.has(c))return c}
  return '';
}
function zuProjekt(e){
  if(!e)return;
  const projekte=eigeneProjekte();
  if(!projekte.length){
    oeffneDialog('<form method="dialog" class="pb-frage"><h2>Zu Projekt</h2><p>In keinem aktiven Projekt sind Sie im Team oder in der Projektleitung. Die Projektleitung kann Sie im Projekt aufnehmen.</p><div class="pb-actions"><button class="btn">Schließen</button></div></form>');
    return;
  }
  // Im Projekt (Reiter in Work) ist es schon gewählt.
  const erstes=projekte.some(p=>p.id===PROJEKT)?PROJEKT:projekte[0].id;
  const form=oeffneDialog(`<form method="dialog" class="pb-form"><h2>Zu Projekt</h2><p class="meta">${esc(e.name)}</p>${klaerHinweis(e)}
    <div class="pb-felder">
      <label class="breit">Projekt<select name="projekt" class="pb-input">${projekte.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===erstes?' selected':'')+'>'+esc(projektName(p))+'</option>').join('')}</select></label>
      <label>Code<input name="code" class="pb-input" value="${esc(naechsterCode(erstes,e.kategorie))}" maxlength="8" pattern="[A-Za-z]{1,4}-[0-9]{1,3}" title="z. B. BO-01"></label>
      <label class="breit">Notiz<input name="notiz" class="pb-input" maxlength="1000" placeholder="z. B. Variante für Wohnen, Muster bestellt"></label>
    </div>
    <p class="meta">Hier wird nur ausgewählt: welches Material in welchem Projekt, unter welchem Code (je Projekt einmal). Menge und Räume stehen in der Kostenberechnung; später verbindet der Code sie mit Archicad. Den Stand der Bemusterung ändern Sie im Produktblatt.</p>
    <p class="pb-banner warn" data-dialog-fehler hidden></p>
    <div class="pb-actions"><button value="speichern" class="btn btn-primary">Hinzufügen</button><button value="abbrechen" class="btn" formnovalidate>Abbrechen</button></div></form>`);
  form.projekt.addEventListener('change',()=>{form.code.value=naechsterCode(form.projekt.value,e.kategorie)});
  form.addEventListener('submit',async ev=>{
    if(ev.submitter?.value!=='speichern')return;
    ev.preventDefault();
    const f=new FormData(form),fehlerEl=dialog.querySelector('[data-dialog-fehler]');
    const code=String(f.get('code')||'').trim().toUpperCase();
    if(code&&!/^[A-Z]{1,4}-\d{1,3}$/.test(code)){fehlerEl.textContent='Code wie BO-01.';fehlerEl.hidden=false;return}
    const {data,error}=await sb.from('office_produkt_verwendungen').insert({produkt_id:e.id,projekt_id:f.get('projekt'),code:code||null,
      notiz:String(f.get('notiz')||'').trim()||null}).select('*').single();
    if(error){fehlerEl.textContent=error.code==='23505'?'Diesen Code gibt es im Projekt schon.':'Nicht gespeichert: '+error.message;fehlerEl.hidden=false;return}
    daten.verwendungen.unshift(data);dialog.close();
    if(ID)renderProdukt(e);else renderErgebnis();
    meldung('Zum Projekt hinzugefügt: '+[projektName(projekt(data.projekt_id)),data.code].filter(Boolean).join(' · ')+'.','info');
  });
}

// ---------- Datenblatt prüfen und übernehmen ----------
const leser={datei:null,url:'',ergebnis:null,kategorie:'bodenbelag',ziel:null,dokId:null};
function zeigeLeser(){
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="./produktbibliothek.html">‹ Produktbibliothek</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">Produktbibliothek · Datenblatt</p><h1>Herstellerdatenblatt hochladen</h1>
      <p class="pb-intro">Die KI liest das Dokument und schlägt vor, was die Bibliothek übernehmen kann. Nichts wird gespeichert, bevor Sie geprüft haben; jede Angabe nennt ihre Seite, was fehlt, steht als fehlend da.</p></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    <section class="card pb-box pb-wahl">
      <div class="pb-felder">
        <label>Kategorie<select id="pbLeserKat" class="pb-input">${KATEGORIEN.map(([k,,eins])=>'<option value="'+k+'"'+(k===leser.kategorie?' selected':'')+'>'+esc(eins)+'</option>').join('')}</select></label>
        <label class="breit">Datei (PDF oder Bild, für die KI bis 8 MB)<input type="file" id="pbLeserDatei" class="pb-input" accept=".pdf,.jpg,.jpeg,.png,.webp"></label>
      </div>
      <div class="pb-actions"><button type="button" class="btn btn-primary" data-lesen disabled>Von der KI lesen lassen</button>
        <button type="button" class="btn" data-ohne-lesen disabled>Ohne Lesen von Hand übernehmen</button></div>
    </section>
  </div>`;
  const datei=root.querySelector('#pbLeserDatei'),lesen=root.querySelector('[data-lesen]'),ohne=root.querySelector('[data-ohne-lesen]');
  root.querySelector('#pbLeserKat').addEventListener('change',ev=>{leser.kategorie=ev.target.value});
  datei.addEventListener('change',()=>{
    const f=datei.files?.[0]||null;leser.datei=f;
    if(f&&!MIMES.includes(f.type)){meldung('Bitte ein PDF oder Bild (JPG, PNG, WebP).','warn');lesen.disabled=ohne.disabled=true;return}
    if(f&&f.size>MAX_DATEI){meldung('Die Datei ist größer als 25 MB.','warn');lesen.disabled=ohne.disabled=true;return}
    meldung(f&&f.size>MAX_LESEN?'Größer als 8 MB: Die KI kann es nicht lesen, Sie können es aber von Hand übernehmen.':'',f&&f.size>MAX_LESEN?'warn':'info');
    lesen.disabled=!f||f.size>MAX_LESEN;ohne.disabled=!f;
  });
  lesen.addEventListener('click',()=>void lassLesen());
  ohne.addEventListener('click',()=>{leser.ergebnis=leeresErgebnis();renderPruefen()});
}
function leeresErgebnis(){return {erkannt:true,text:'',dokument_art:'datenblatt',seiten:null,
  produkt:{name:'',hersteller:'',serie:'',kategorie:leser.kategorie,familie:'',beschreibung:'',farbe:''},merkmale:[],fehlend:[],preise:[]}}
// Der Leser nimmt Namen bis 180 Zeichen ohne Schrägstriche und Steuerzeichen.
const dateiname=n=>String(n||'').replace(/[\\/\x00-\x1f]/g,'_').trim().slice(0,180)||'Dokument';
const alsDataUrl=f=>new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>typeof r.result==='string'?ok(r.result):bad(Error('Datei nicht lesbar'));r.onerror=()=>bad(Error('Datei nicht lesbar'));r.readAsDataURL(f)});
async function frageLeser(datei,kategorie){
  const data=await alsDataUrl(datei);
  const {data:antwort,error}=await sb.functions.invoke(FUNKTION,{body:{action:'lesen',kategorie,attachments:[{name:dateiname(datei.name),mime:datei.type,size:datei.size,data}]}});
  if(error||!antwort||antwort.error){
    let grund=antwort?.error||'';
    if(!grund&&error?.context){try{const r=error.context.clone?error.context.clone():error.context;const j=await r.json();grund=typeof j?.error==='string'?j.error:''}catch{}}
    throw Error(FEHLER[grund]||'Der Leser hat nicht geantwortet ('+(grund||'nicht erreichbar')+').');
  }
  if(antwort.version!==LESER_VERSION||antwort.authority!=='none'||!antwort.result)throw Error('Die Antwort des Lesers ist nicht prüfbar.');
  return antwort.result;
}
async function lassLesen(){
  if(!leser.datei)return;
  root.querySelectorAll('button').forEach(b=>b.disabled=true);
  meldung('Die KI liest «'+leser.datei.name+'» … das dauert meist unter einer Minute.','info');
  try{
    leser.ergebnis=await frageLeser(leser.datei,leser.kategorie);
    if(!leser.ergebnis.produkt.kategorie)leser.ergebnis.produkt.kategorie=leser.kategorie;
    renderPruefen();
  }catch(e){
    console.error('Leser',e);
    meldung((e?.message||'Der Leser hat nicht geantwortet.')+' Sie können das Dokument trotzdem von Hand übernehmen.','warn');
    root.querySelectorAll('button').forEach(b=>b.disabled=false);
  }
}
// Ein Dokument, das schon in der Bibliothek liegt, nachträglich lesen: neue Angaben und Preise kommen zum Eintrag dazu.
async function bestehendesLesen(e,dokId){
  const d=daten.dokumente.find(x=>x.id===dokId);if(!d)return;
  meldung('Die KI liest «'+d.name+'» …','info');
  try{
    const {data,error}=await sb.storage.from(BUCKET).download(d.storage_path);
    if(error||!data)throw Error('Das Dokument ist gerade nicht erreichbar.');
    if(data.size>MAX_LESEN)throw Error('Größer als 8 MB: Die KI kann es nicht lesen.');
    const datei=new File([data],d.name,{type:d.mime_type});
    leser.datei=datei;leser.kategorie=e.kategorie;leser.ziel=e;leser.dokId=d.id;
    leser.ergebnis=await frageLeser(datei,e.kategorie);
    renderPruefen();
  }catch(err){console.error('Leser',err);meldung(err?.message||'Der Leser hat nicht geantwortet.','warn')}
}
function renderPruefen(){
  const r=leser.ergebnis,ziel=leser.ziel,p=r.produkt;
  if(leser.url)URL.revokeObjectURL(leser.url);
  leser.url=leser.datei?URL.createObjectURL(leser.datei):'';
  const istPdf=leser.datei?.type==='application/pdf';
  const familien=[...new Set(daten.produkte.map(x=>x.familie).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
  const aehnlich=p.name?daten.produkte.filter(x=>!x.archiviert&&x.id!==ziel?.id&&(x.name.toLowerCase()===p.name.toLowerCase()||
    (p.hersteller&&x.hersteller&&x.hersteller.toLowerCase()===p.hersteller.toLowerCase()&&x.name.toLowerCase().includes(p.name.toLowerCase().split(' ')[0]||'#')))):[];
  const projekte=eigeneProjekte();
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="${ziel?'./produktbibliothek.html?id='+esc(ziel.id):'./produktbibliothek.html'}">‹ ${ziel?esc(ziel.name):'Produktbibliothek'}</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">Produktbibliothek · Datenblatt</p>
      <h1>${r.text?'Die KI hat das Dokument gelesen':'Dokument von Hand übernehmen'}</h1>
      <p class="pb-intro">${esc(r.text||'Trag ein, was die Bibliothek übernehmen soll. Gespeichert wird erst mit «Prüfen und übernehmen».')}</p></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    ${r.erkannt===false?'<div class="pb-banner warn">Das sieht nicht nach einem Herstellerdokument aus. Sie können es trotzdem von Hand übernehmen.</div>':''}
    <div class="pb-cols">
      <section class="card pb-box pb-vorschau" aria-label="Dokument">
        <p class="pb-dateiname">${esc(leser.datei?.name||'')}</p>
        ${leser.url?(istPdf?'<iframe title="Dokument" src="'+esc(leser.url)+'" data-vorschau></iframe>':'<img src="'+esc(leser.url)+'" alt="Hochgeladenes Dokument">'):''}
      </section>
      <form class="pb-main pb-pruefen" id="pbPruefen">
        <section class="card pb-box"><div class="pb-box-kopf"><h2 class="pb-h2">Erkannte Angaben</h2><p class="meta">Haken entfernen, was nicht stimmt; Werte lassen sich ändern</p></div>
          <div class="pb-merkmal-liste">${(r.merkmale.length?r.merkmale:[{feld:'',wert:'',seite:null}]).map((m,i)=>merkmalZeile(m,i,istPdf)).join('')}</div>
          <button type="button" class="btn btn-quiet" data-merkmal-neu>Angabe hinzufügen</button>
        </section>
        ${r.fehlend.length?'<section class="card pb-box pb-fehlt-box"><h2 class="pb-h2">Nicht im Dokument</h2><p>'+esc(r.fehlend.join(' · '))+'</p></section>':''}
        <section class="card pb-box"><h2 class="pb-h2">Preise aus dem Dokument</h2>
          ${r.preise.length?r.preise.map((x,i)=>preisZeile(x,i)).join(''):'<p class="meta">Das Dokument nennt keinen Preis.</p>'}
          <p class="meta">Ein Listenpreis ist kein eingebauter Preis: Kleber, Verlegen und Zubehör kommen aus dem Element der Kostenberechnung.</p>
        </section>
        <section class="card pb-box"><h2 class="pb-h2">${ziel?'Eintrag':'Zuordnung'}</h2>
          ${ziel?'<p>Neue Angaben und Preise kommen zu «'+esc(ziel.name)+'» dazu; vorhandene Angaben mit demselben Namen werden ersetzt.</p>':`
          <div class="pb-felder">
            <label>Typ<select name="typ" class="pb-input"><option value="produkt">Produkt</option><option value="leistung">Leistung, kein Produkt</option></select></label>
            <label>Kategorie<select name="kategorie" class="pb-input">${KATEGORIEN.map(([k,,eins])=>'<option value="'+k+'"'+(k===(p.kategorie||leser.kategorie)?' selected':'')+'>'+esc(eins)+'</option>').join('')}</select></label>
            <label class="breit">Name<input name="name" class="pb-input" required maxlength="200" value="${esc(p.name)}"></label>
            <label>Hersteller<input name="hersteller" class="pb-input" maxlength="160" list="pbFirmen" value="${esc(p.hersteller)}"></label>
            <label>Serie<input name="serie" class="pb-input" maxlength="160" value="${esc(p.serie)}"></label>
            <label class="breit">Familie (Element der Kostenberechnung)<input name="familie" class="pb-input" maxlength="160" list="pbFamilien" value="${esc(p.familie)}" placeholder="z. B. Parkett, vollflächig geklebt"></label>
            <label class="breit">Beschreibung<input name="beschreibung" class="pb-input" maxlength="600" value="${esc(p.beschreibung)}"></label>
            <label>Farbe der Karte<input name="farbe" type="color" class="pb-input pb-farbe" value="${esc(p.farbe||'#d9d3c5')}"></label>
            <label>Dokument<select name="dokart" class="pb-input">${Object.entries(DOKARTEN).filter(([k])=>k!=='bild').map(([k,t])=>'<option value="'+k+'"'+(k===r.dokument_art?' selected':'')+'>'+esc(t)+'</option>').join('')}</select></label>
          </div>
          <datalist id="pbFamilien">${familien.map(f=>'<option value="'+esc(f)+'"></option>').join('')}</datalist>
          <datalist id="pbFirmen">${daten.hersteller.filter(h=>!h.archiviert).map(h=>'<option value="'+esc(h.firma)+'"></option>').join('')}</datalist>
          ${aehnlich.length?'<p class="pb-warn">Ähnlich in der Bibliothek: '+aehnlich.map(x=>'<a href="./produktbibliothek.html?id='+esc(x.id)+'">'+esc(x.name)+'</a>').join(', ')+'. Vielleicht gehört das Dokument dorthin.</p>':'<p class="meta">In der Bibliothek gibt es dieses Produkt noch nicht.</p>'}
          ${projekte.length?`<div class="pb-felder"><label class="breit">Gleich in ein Projekt (optional)<select name="projekt" class="pb-input"><option value="">kein Projekt</option>${projekte.map(x=>'<option value="'+esc(x.id)+'">'+esc(projektName(x))+'</option>').join('')}</select></label>
            <label>Code<input name="code" class="pb-input" maxlength="8" placeholder="z. B. BO-01"></label></div>`:''}`}
        </section>
        <div class="pb-actions"><button type="submit" class="btn btn-primary">Prüfen und übernehmen</button>
          <a class="btn" href="${ziel?'./produktbibliothek.html?id='+esc(ziel.id):'./produktbibliothek.html'}">Verwerfen</a></div>
      </form>
    </div>
  </div>`;
  const form=root.querySelector('#pbPruefen');
  root.querySelector('[data-merkmal-neu]').addEventListener('click',()=>{
    const liste=root.querySelector('.pb-merkmal-liste'),i=liste.children.length;
    liste.insertAdjacentHTML('beforeend',merkmalZeile({feld:'',wert:'',seite:null},i,istPdf));
  });
  root.addEventListener('click',zeigeSeite);
  if(form.projekt)form.projekt.addEventListener('change',()=>{form.code.value=form.projekt.value?naechsterCode(form.projekt.value,form.kategorie.value):''});
  form.addEventListener('submit',ev=>{ev.preventDefault();void uebernehmen(form)});
}
// Ein Klick auf «S. 4» blättert die Vorschau auf die Seite, die der Leser genannt hat (gleiche Funktion: nur einmal gebunden).
function zeigeSeite(ev){
  const b=ev.target.closest?.('[data-zeige-seite]');if(!b)return;
  const f=root.querySelector('[data-vorschau]');if(f&&leser.url)f.src=leser.url+'#page='+Number(b.dataset.zeigeSeite);
}
function merkmalZeile(m,i,istPdf){
  return `<div class="pb-merkmal"><input type="checkbox" id="mk${i}" name="mk_an_${i}" ${m.feld||m.wert?'checked':''} aria-label="Übernehmen">
    <label class="sr" for="mf${i}">Feld</label><input id="mf${i}" name="mk_feld_${i}" class="pb-input" maxlength="60" value="${esc(m.feld)}" placeholder="Feld">
    <label class="sr" for="mw${i}">Wert</label><input id="mw${i}" name="mk_wert_${i}" class="pb-input" maxlength="200" value="${esc(m.wert)}" placeholder="Wert">
    <label class="sr" for="ms${i}">Seite</label><input id="ms${i}" name="mk_seite_${i}" class="pb-input pb-kurz" inputmode="numeric" maxlength="4" value="${m.seite||''}" placeholder="S.">
    ${m.seite&&istPdf?'<button type="button" class="pb-seite" data-zeige-seite="'+Number(m.seite)+'">S. '+Number(m.seite)+'</button>':''}</div>`;
}
function preisZeile(x,i){
  return `<div class="pb-merkmal pb-preiszeile"><input type="checkbox" id="pr${i}" name="pr_an_${i}" checked aria-label="Preis übernehmen">
    <label class="sr" for="pa${i}">Art</label><select id="pa${i}" name="pr_art_${i}" class="pb-input">${Object.entries(PREISARTEN).filter(([k])=>k!=='ansatz_kobe'&&k!=='abrechnung').map(([k,t])=>'<option value="'+k+'"'+(k===x.art?' selected':'')+'>'+esc(t)+'</option>').join('')}</select>
    <label class="sr" for="pw${i}">Betrag</label><input id="pw${i}" name="pr_betrag_${i}" class="pb-input pb-kurz" inputmode="decimal" value="${esc(String(x.betrag).replace('.',','))}">
    <label class="sr" for="pe${i}">Einheit</label><select id="pe${i}" name="pr_einheit_${i}" class="pb-input pb-kurz">${EINHEITEN.map(u=>'<option'+(u===x.einheit?' selected':'')+'>'+u+'</option>').join('')}</select>
    <label class="sr" for="ps${i}">Stand</label><input id="ps${i}" name="pr_stand_${i}" type="date" class="pb-input" value="${esc(x.stand||'')}">
    <input type="hidden" name="pr_seite_${i}" value="${x.seite||''}"><input type="hidden" name="pr_bezug_${i}" value="${esc(x.bezug||'')}">
    <span class="meta">${esc([x.seite?'S. '+x.seite:'',x.bezug].filter(Boolean).join(' · '))}</span></div>`;
}
async function uebernehmen(form){
  const f=new FormData(form),ziel=leser.ziel,r=leser.ergebnis;
  const knopf=form.querySelector('[type="submit"]');knopf.disabled=true;
  const merkmale=[],gesehen=new Set();
  for(let i=0;f.has('mk_feld_'+i);i++){
    if(!f.get('mk_an_'+i))continue;
    const feld=String(f.get('mk_feld_'+i)||'').trim().slice(0,60),wert=String(f.get('mk_wert_'+i)||'').trim().slice(0,200);
    const seite=Number(f.get('mk_seite_'+i));
    if(!feld||!wert||gesehen.has(feld.toLowerCase()))continue;
    gesehen.add(feld.toLowerCase());merkmale.push({feld,wert,seite:Number.isInteger(seite)&&seite>=1&&seite<=2000?seite:null});
  }
  const preise=[];
  for(let i=0;f.has('pr_betrag_'+i);i++){
    if(!f.get('pr_an_'+i))continue;
    const betrag=dezimal(f.get('pr_betrag_'+i));if(betrag===null)continue;
    const seite=Number(f.get('pr_seite_'+i));
    preise.push({art:f.get('pr_art_'+i),betrag,einheit:f.get('pr_einheit_'+i),stand:f.get('pr_stand_'+i)||null,
      seite:Number.isInteger(seite)&&seite>=1&&seite<=2000?seite:null,bezug:String(f.get('pr_bezug_'+i)||'').trim()});
  }
  try{
    let eintrag=ziel,dokId=leser.dokId;
    const fehlend=(r.fehlend||[]).filter(x=>!gesehen.has(String(x).toLowerCase())).slice(0,20);
    if(!eintrag){
      const name=String(f.get('name')||'').trim();
      if(!name)throw Error('Bitte einen Namen angeben.');
      const {data,error}=await sb.from('office_produkte').insert({typ:f.get('typ'),kategorie:f.get('kategorie'),name:name.slice(0,200),
        hersteller:String(f.get('hersteller')||'').trim()||null,hersteller_id:herstellerIdFuer(f.get('hersteller')),serie:String(f.get('serie')||'').trim()||null,
        familie:String(f.get('familie')||'').trim()||null,beschreibung:String(f.get('beschreibung')||'').trim()||null,
        farbe:/^#[0-9a-f]{6}$/i.test(String(f.get('farbe')||''))?String(f.get('farbe')):null,
        merkmale,fehlend,status:'geprueft'}).select('*').single();
      if(error)throw error;
      eintrag=data;
    }else{
      // Vorhandene Angaben mit demselben Feldnamen ersetzen, neue dazunehmen.
      const neu=new Map((eintrag.merkmale||[]).map(m=>[String(m.feld).toLowerCase(),m]));
      for(const m of merkmale)neu.set(m.feld.toLowerCase(),{...m,dokument_id:dokId});
      const alleFehlend=[...new Set([...(eintrag.fehlend||[]),...fehlend])].filter(x=>!neu.has(String(x).toLowerCase())).slice(0,20);
      const {data,error}=await sb.from('office_produkte').update({merkmale:[...neu.values()].slice(0,40),fehlend:alleFehlend}).eq('id',eintrag.id).select('*').single();
      if(error)throw error;
      eintrag=data;
    }
    if(leser.datei&&!dokId){
      const d=await speichereDokument(eintrag.id,leser.datei,String(f.get('dokart')||r.dokument_art||'datenblatt'),r.seiten,!!r.text);
      dokId=d.id;
      // Merkmale verweisen auf das gespeicherte Dokument.
      const mitDok=(eintrag.merkmale||[]).map(m=>({...m,dokument_id:m.seite?d.id:null}));
      const {error:dokErr}=await sb.from('office_produkte').update({merkmale:mitDok}).eq('id',eintrag.id);
      if(dokErr)console.warn('Merkmale ohne Dokumentverweis',dokErr);
    }else if(dokId){
      await sb.from('office_produkt_dokumente').update({gelesen_am:new Date().toISOString(),seiten:r.seiten||null}).eq('id',dokId);
    }
    if(preise.length){
      const {error}=await sb.from('office_produkt_preise').insert(preise.map(x=>({produkt_id:eintrag.id,art:x.art,betrag:x.betrag,einheit:x.einheit,
        stand:x.stand,seite:x.seite,dokument_id:dokId||null,quelle:String(leser.datei?.name||'Dokument').slice(0,300),
        kommentar:x.bezug?x.bezug.slice(0,1000):null})));
      if(error)throw error;
    }
    const projektId=f.get('projekt');
    if(projektId&&UUID.test(String(projektId))){
      const code=String(f.get('code')||'').trim().toUpperCase();
      const {error}=await sb.from('office_produkt_verwendungen').insert({produkt_id:eintrag.id,projekt_id:projektId,code:/^[A-Z]{1,4}-\d{1,3}$/.test(code)?code:null});
      if(error)console.warn('Verwendung',error);
    }
    location.href=mitProjekt('./produktbibliothek.html?id='+encodeURIComponent(eintrag.id));
  }catch(e){
    console.error('Übernehmen',e);knopf.disabled=false;
    meldung('Nicht übernommen: '+(e?.message||e),'warn');window.scrollTo({top:0,behavior:'smooth'});
  }
}

// ---------- Unterlagen hochladen (01.12.2026, Claude; Vorschlag von Gari am 01.12.2026 freigegeben) ----------
// Mehrere Dateien auf einmal: die KI liest jede (lesen_v2), ordnet, was zum selben Produkt gehört und was schon in der
// Bibliothek steht (ordnen), die Fotos kommen aus den PDFs (pdf.js). Alles erscheint als Karten auf einer Seite;
// gespeichert wird erst mit «übernehmen», je Karte mit der Sitzung der Person (RLS wie beim Datenblatt).
const IMP=window.TBA_PRODUKT_IMPORT;
const LESER_V2='office-produkt-ai-v2';
const PDFJS_ORDNER='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/',PDFJS=PDFJS_ORDNER+'legacy/build/';
// Gescannte Seiten legen ihre Schrift als Fax- oder JBIG2-Bild ab; ohne diese Entschlüsseler bleiben sie weiß.
const PDF_DAZU={wasmUrl:PDFJS_ORDNER+'wasm/',cMapUrl:PDFJS_ORDNER+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS_ORDNER+'standard_fonts/',iccUrl:PDFJS_ORDNER+'iccs/'};
const FOTO_SEITEN_JE_DATEI=6,FOTO_SEITEN_GESAMT=24,LANG_AB=16;
let pdfjsLaden=null;
function pdfjs(){
  if(!pdfjsLaden)pdfjsLaden=import(PDFJS+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';return m})
    .catch(e=>{pdfjsLaden=null;throw e});
  return pdfjsLaden;
}
// Ein ganzes Paket (30.12.2026): ein ZIP mit einer Tabelle, je Zeile ein Produkt (produktbibliothek-paket.js). Gelesen wird je
// Produkt sein Datenblatt; Preis, Link und Kontakt kommen aus der Tabelle, die Fotos aus dem Paket.
const PAK=window.TBA_PRODUKT_PAKET,POST=window.TBA_POST;
const TABELLE=/\.(csv|tsv)$/i,PAKET_MB=400,FOTO_KANTE=2400,FOTO_BYTES=3*1024*1024;
const imp={dateien:[],karten:[],projekt:'',text:'',warnung:'',laeuft:false,fertig:false,paket:null,zeilen:null,schlecht:[],oeffnet:false};
const mb=n=>zahl(Math.max(0.1,Math.round(n/104857.6)/10))+' MB';
function zeigeImport(){
  impAufraeumen();
  imp.projekt=eigeneProjekte().some(p=>p.id===PROJEKT)?PROJEKT:'';
  renderImportWahl();
}
function impAufraeumen(){
  for(const d of imp.dateien){try{d.pdfTask?.destroy?.()}catch{}for(const l of d.bilder?.values?.()||[])for(const b of l)URL.revokeObjectURL(b.url);if(d.fotoUrl)URL.revokeObjectURL(d.fotoUrl)}
  Object.assign(imp,{dateien:[],karten:[],text:'',warnung:'',laeuft:false,fertig:false,paket:null,zeilen:null,schlecht:[],oeffnet:false});
}
function renderImportWahl(){
  const projekte=eigeneProjekte();
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="${esc(mitProjekt('./produktbibliothek.html'))}">‹ Produktbibliothek</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">Produktbibliothek · Unterlagen</p><h1>Unterlagen hochladen</h1>
      <p class="pb-intro">Datenblätter, Prospekte, Preislisten, Angebote und Fotos, gern mehrere auf einmal. Die KI liest jede Datei, ordnet, was zum selben Produkt gehört, erkennt Einträge, die es schon gibt, und holt die Fotos aus den PDFs. Ein ganzes Paket geht auch: ein ZIP mit einer Tabelle, in der jede Zeile ein Produkt ist. Gespeichert wird erst, wenn Sie die Karten geprüft haben.</p></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    <section class="card pb-box">
      <label class="pb-drop" data-drop><input type="file" id="pbImportDateien" class="sr" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.zip,.csv,.tsv,application/pdf,image/jpeg,image/png,image/webp,application/zip,application/x-zip-compressed,text/csv">
        <span class="pb-drop-titel">Dateien hierher ziehen oder auswählen</span>
        <span class="meta">PDF, JPG, PNG oder WebP, bis ${IMP.MAX_DATEIEN} Dateien und je 25 MB; oder ein Paket als ZIP oder Ordner mit bis zu ${PAK?.MAX_PRODUKTE||40} Produkten.</span></label>
      <ul class="pb-dateiliste" data-dateiliste aria-live="polite"></ul>
      ${projekte.length?`<div class="pb-felder"><label class="breit">Für ein Projekt (optional)<select id="pbImportProjekt" class="pb-input"><option value="">kein Projekt</option>${
        projekte.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===imp.projekt?' selected':'')+'>'+esc(projektName(p))+'</option>').join('')}</select></label></div>
      <p class="meta">Mit Projekt kommen die übernommenen Produkte dort in die Auswahl («vorgeschlagen», mit dem nächsten Code).</p>`:''}
      <div class="pb-actions"><button type="button" class="btn btn-primary" data-import-start disabled>Lesen und ordnen</button>
        <a class="btn" href="${esc(mitProjekt('./produktbibliothek.html'))}">Abbrechen</a></div>
    </section>
  </div>`;
  const eingabe=root.querySelector('#pbImportDateien'),drop=root.querySelector('[data-drop]');
  eingabe.addEventListener('change',()=>{dateienDazu([...(eingabe.files||[])]);eingabe.value=''});
  drop.addEventListener('dragover',ev=>{ev.preventDefault();drop.classList.add('aktiv')});
  drop.addEventListener('dragleave',()=>drop.classList.remove('aktiv'));
  drop.addEventListener('drop',ev=>{ev.preventDefault();drop.classList.remove('aktiv');void ausAblage(ev.dataTransfer).then(dateienDazu)});
  root.querySelector('#pbImportProjekt')?.addEventListener('change',ev=>{imp.projekt=ev.target.value});
  root.querySelector('[data-import-start]').addEventListener('click',()=>void importStarten());
  root.querySelector('[data-dateiliste]').addEventListener('click',ev=>{
    const b=ev.target.closest?.('[data-datei-weg]');if(!b||imp.laeuft)return;
    imp.dateien=imp.dateien.filter(d=>d.id!==b.dataset.dateiWeg);if(imp.paket)paketOrdnen();renderDateiliste();
  });
  renderDateiliste();
}
const neueDatei=(f,ordner='')=>({id:crypto.randomUUID(),file:f,name:dateiname(f.name),ordner,plan:IMP.dateiPlan(f),status:'wartet',meldung:'',ergebnis:null,texte:[],pdf:null,seiten:null,bilder:new Map(),nr:null,dok:''});
// Im Paket: ein Dokument, kein Foto und kein Bild aus dem Beitrag.
const istPapier=d=>d.dok!=='bild'&&d.dok!=='beitrag';
const zuVieleDateien=n=>meldung(n?'Höchstens '+IMP.MAX_DATEIEN+' Dateien auf einmal; '+n+' blieben draußen.':'',n?'warn':'info');
function dateienDazu(liste){
  if(!liste.length||imp.laeuft||imp.oeffnet)return;
  // Ein ZIP, eine Tabelle, mehr als zwölf Dateien, oder etwas, das zu einem offenen Paket dazukommt.
  if(imp.paket||liste.length>IMP.MAX_DATEIEN||liste.some(f=>/\.zip$/i.test(f.name)||TABELLE.test(f.name)||/zip|csv/.test(f.type))){void paketDazu(liste);return}
  let zuviel=0;
  for(const f of liste){
    if(imp.dateien.length>=IMP.MAX_DATEIEN){zuviel++;continue}
    if(imp.dateien.some(d=>d.name===f.name&&d.file.size===f.size))continue;
    imp.dateien.push(neueDatei(f));
  }
  zuVieleDateien(zuviel);
  renderDateiliste();
}
// Was abgelegt wird, auch ganze Ordner; der Weg im Ordner bleibt an der Datei (Safari packt ein ZIP beim Laden selbst aus).
async function ausAblage(dt){
  const ein=[...(dt?.items||[])].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),flach=[...(dt?.files||[])];
  if(!ein.some(x=>x.isDirectory))return flach;
  const l=[],geh=async(x,weg)=>{
    if(l.length>400)return;
    if(x.isFile){const f=await new Promise((ok,nein)=>x.file(ok,nein)).catch(()=>null);
      if(f&&!/^(\.|Thumbs\.db$|desktop\.ini$)/i.test(f.name)){f.tbaOrdner=weg;l.push(f)}return}
    const lies=x.createReader();
    for(;;){const teil=await new Promise((ok,nein)=>lies.readEntries(ok,nein)).catch(()=>[]);if(!teil.length)break;for(const y of teil)await geh(y,[weg,x.name].filter(Boolean).join('/'))}
  };
  for(const x of ein)await geh(x,'');
  return l;
}
// ---------- Paket öffnen und ordnen ----------
async function alsJpeg(blob,{kante=FOTO_KANTE,name='Foto.jpg'}={}){
  const bild=await createImageBitmap(blob),faktor=Math.min(1,kante/Math.max(bild.width,bild.height));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bild.width*faktor));c.height=Math.max(1,Math.round(bild.height*faktor));
  // Freigestellte Fotos sind durchsichtig; ohne Weiß darunter würden sie im JPEG schwarz.
  const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(bild,0,0,c.width,c.height);bild.close?.();
  const raus=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.88));if(!raus)throw Error('Das Bild lässt sich nicht öffnen.');
  return new File([raus],name.replace(/\.[a-z0-9]+$/i,'')+'.jpg',{type:'image/jpeg'});
}
async function paketDatei(name,bytes,ordner){
  if(TABELLE.test(name)||/\.(txt|md)$/i.test(name)){
    const z=PAK.tabelle(bytes);
    if(z&&z.length>=(imp.zeilen?.length||0))imp.zeilen=z;else if(!z&&TABELLE.test(name))imp.schlecht.push({name,ordner,grund:'In der Tabelle fehlt eine Spalte «Name».'});
    return;
  }
  if(/\.xlsx?$/i.test(name)){imp.schlecht.push({name,ordner,grund:'Bitte die Tabelle als CSV speichern.'});return}
  const art=PAK.brauchbar(name,bytes);
  if(art.grund){imp.schlecht.push({name,ordner,grund:art.grund});return}
  let datei=new File([bytes],dateiname(PAK.nameZum(name,art.typ)),{type:art.typ});
  if(art.umwandeln)try{datei=await alsJpeg(datei,{name})}catch{imp.schlecht.push({name,ordner,grund:'Dieses Bildformat öffnet der Browser nicht. Bitte als JPG.'});return}
  if(imp.dateien.some(d=>d.name===datei.name&&d.ordner===ordner&&d.file.size===datei.size))return;
  imp.dateien.push(neueDatei(datei,ordner));
}
async function paketDazu(liste){
  if(!PAK||!POST){meldung('Ein Paket lässt sich gerade nicht öffnen. Bitte die Seite neu laden.','warn');return}
  if(liste.reduce((n,f)=>n+f.size,0)>PAKET_MB*1048576){meldung('Das Paket ist größer als '+PAKET_MB+' MB. Bitte in zwei Teilen hochladen.','warn');return}
  imp.oeffnet=true;meldung('Das Paket wird geöffnet …');renderDateiliste();
  try{
    for(const f of liste){
      const bytes=new Uint8Array(await f.arrayBuffer()),ordner=f.tbaOrdner||'';
      if(PAK.typVon(bytes)!=='application/zip'||/\.(xlsx|docx|pptx)$/i.test(f.name)){await paketDatei(f.name,bytes,ordner);continue}
      const aus=await POST.auspacken([{name:/\.zip$/i.test(f.name)?f.name:f.name+'.zip',bytes}]);
      for(const x of aus.fehler)imp.schlecht.push({name:x.name,ordner:'',grund:x.grund});
      for(const d of aus.dateien)await paketDatei(d.name,d.bytes,d.ordner||'');
    }
    paketOrdnen();
  }catch(e){console.error('Paket',e);meldung('Das Paket lässt sich nicht öffnen: '+(e?.message||e),'warn')}
  finally{imp.oeffnet=false;renderDateiliste()}
}
/** Welche Datei zu welcher Zeile gehört. Ohne Tabelle und ohne Nummern sind es einzelne Unterlagen, höchstens zwölf. */
function paketOrdnen(){
  const alle=[...imp.dateien,...imp.schlecht],z=PAK.zuordnen(alle.map(d=>({name:d.name,ordner:d.ordner})),imp.zeilen);
  if(!z){imp.paket=null;const mehr=imp.dateien.splice(IMP.MAX_DATEIEN).length;zuVieleDateien(mehr);return}
  alle.forEach((d,i)=>{d.nr=z.zu[i]});
  for(const d of imp.dateien)d.dok=d.file.type===PAK.PDF?PAK.dokumentArt(d.name):PAK.istBeitrag(d.name)?'beitrag':'bild';
  // Dasselbe Foto unter zwei Namen zählt einmal.
  const gesehen=new Set();imp.dateien=imp.dateien.filter(d=>{const k=d.nr+'|'+d.dok+'|'+d.file.size;if(d.dok!=='bild'||!d.nr)return true;if(gesehen.has(k))return false;gesehen.add(k);return true});
  imp.paket={zeilen:z.zeilen,firmen:[]};
  const pdf=imp.dateien.filter(d=>d.nr&&istPapier(d)).length,fotos=imp.dateien.filter(d=>d.nr&&d.dok==='bild').length,beitrag=imp.dateien.filter(d=>d.nr&&d.dok==='beitrag').length,preise=z.zeilen.filter(x=>x.preis&&!x.preis.fremd).length,firmen=new Set(z.zeilen.map(x=>IMP.falten(x.hersteller)).filter(Boolean)).size;
  const n=(x,eins,viele)=>x===1?'1 '+eins:x+' '+viele;
  meldung(n(z.zeilen.length,'Produkt','Produkte')+' im Paket: '+[n(pdf,'PDF','PDFs'),n(fotos,'Foto','Fotos'),...(beitrag?[n(beitrag,'Bild aus dem Beitrag','Bilder aus dem Beitrag')]:[]),...(imp.zeilen?[n(preise,'Preis','Preise'),n(firmen,'Hersteller','Hersteller')]:[])].join(', ')+'.'+(imp.zeilen?'':' Eine Tabelle liegt nicht bei: Preise und Kontakte fehlen.'),imp.zeilen?'info':'warn');
}
const zweistellig=n=>String(n).padStart(2,'0');
function paketListe(){
  const zeilen=imp.paket.zeilen.map(z=>{
    const l=imp.dateien.filter(d=>d.nr===z.nr),pdf=l.filter(istPapier),fotos=l.filter(d=>d.dok==='bild').length,gelesen=pdf.find(d=>d.status==='gelesen'),fehler=pdf.find(d=>d.status==='fehler');
    const chips=z.gesucht&&!pdf.length?[['att',PAK.GESUCHT]]:[pdf.some(d=>d.status==='liest')?['src','wird gelesen …']:gelesen?['ok','gelesen']:fehler?['att',fehler.meldung]:pdf.length?['mute',pdf.length===1?'Datenblatt':pdf.length+' PDFs']:['att','ohne Datenblatt'],
      ['mute',fotos===1?'1 Foto':fotos?fotos+' Fotos':'ohne Foto'],...(imp.zeilen?[['mute',z.preis?.fremd?'Preis nur in '+z.preis.fremd:z.preis?'Preis':'ohne Preis']]:[]),...(z.unsicher?[['att','Produkt unsicher']]:[])];
    const schlecht=imp.schlecht.filter(x=>x.nr===z.nr);
    return `<li><span><b>${esc(zweistellig(z.nr))} · ${esc(z.name||'Produkt')}</b>${z.hersteller?' <span class="meta">'+esc(z.hersteller)+'</span>':''}${schlecht.map(x=>'<br><span class="meta">'+esc(x.name)+': '+esc(x.grund)+'</span>').join('')}${
      schlecht.length&&z.seite?' <span class="meta"><a href="'+esc(z.seite)+'" target="_blank" rel="noopener noreferrer">Seite des Herstellers</a></span>':''}</span><span class="pb-chips">${chips.map(badge).join('')}</span></li>`});
  const lose=imp.dateien.filter(d=>!d.nr).map(d=>`<li><span><b>${esc(d.name)}</b></span><span class="chip chip-att">gehört zu keiner Zeile</span>${
    imp.laeuft||imp.fertig?'':'<button type="button" class="btn btn-quiet" data-datei-weg="'+esc(d.id)+'" aria-label="'+esc(d.name)+' entfernen">Entfernen</button>'}</li>`);
  const rest=imp.schlecht.filter(x=>!x.nr).map(x=>`<li><span><b>${esc(x.name)}</b></span><span class="chip chip-att">${esc(x.grund)}</span></li>`);
  return [...zeilen,...lose,...rest].join('');
}
function renderDateiliste(){
  const el=root.querySelector('[data-dateiliste]');if(!el)return;
  const start=root.querySelector('[data-import-start]');
  if(start){
    const n=imp.paket?.zeilen.length||0;
    start.textContent=n?(n===1?'1 Produkt lesen':n+' Produkte lesen'):'Lesen und ordnen';
    start.disabled=imp.laeuft||imp.oeffnet||!(n||imp.dateien.some(d=>d.plan.art!=='nein'));
  }
  if(imp.paket){el.innerHTML=paketListe();return}
  el.innerHTML=imp.dateien.map(d=>{
    const zustand=d.plan.art==='nein'?['att',d.plan.grund]:d.status==='liest'?['src','wird gelesen …']:d.status==='gelesen'?['ok',d.meldung]:
      d.status==='fehler'?['att',d.meldung]:['mute',d.plan.grund||'bereit'];
    return `<li><span><b>${esc(d.name)}</b> <span class="meta">${esc(mb(d.file.size))}</span></span><span class="chip chip-${zustand[0]}">${esc(zustand[1])}</span>
      ${imp.laeuft||imp.fertig?'':'<button type="button" class="btn btn-quiet" data-datei-weg="'+esc(d.id)+'" aria-label="'+esc(d.name)+' entfernen">Entfernen</button>'}</li>`}).join('')+imp.schlecht.map(x=>'<li><span><b>'+esc(x.name)+'</b></span><span class="chip chip-att">'+esc(x.grund)+'</span></li>').join('');
}
async function mitHoechstens(n,liste,fn){
  let i=0;const lauf=async()=>{while(i<liste.length){const x=liste[i++];await fn(x)}};
  await Promise.all(Array.from({length:Math.min(n,liste.length)},lauf));
}
function leserFehler(antwort,error){
  return (async()=>{
    let grund=antwort?.error||'';
    if(!grund&&error?.context){try{const r=error.context.clone?error.context.clone():error.context;const j=await r.json();grund=typeof j?.error==='string'?j.error:''}catch{}}
    return Error(FEHLER[grund]||'Die KI hat nicht geantwortet ('+(grund||'nicht erreichbar')+').');
  })();
}
async function rufeLeser(body){
  const {data:antwort,error}=await sb.functions.invoke(FUNKTION,{body});
  if(error||!antwort||antwort.error)throw await leserFehler(antwort,error);
  if(antwort.version!==LESER_V2||antwort.authority!=='none'||!antwort.result)throw Error('Die Antwort der KI ist nicht prüfbar.');
  return antwort;
}
// Ein PDF für Text und Fotos öffnen; ohne pdf.js liest die KI eine Datei bis 8 MB trotzdem, nur ohne Fotos.
async function pdfOeffnen(d){
  const lib=await pdfjs();
  d.pdfTask=lib.getDocument({data:new Uint8Array(await d.file.arrayBuffer()),...PDF_DAZU});
  d.pdf=await d.pdfTask.promise;
  d.seiten=d.pdf.numPages;
  for(let nr=1;nr<=Math.min(d.pdf.numPages,d.zeile?400:60);nr++){
    const s=await d.pdf.getPage(nr),t=await s.getTextContent();
    d.texte.push({seite:nr,text:t.items.map(x=>x.str||'').join(' ')});
  }
}
async function verkleinert(f){
  const bild=await createImageBitmap(f),faktor=Math.min(1,2400/Math.max(bild.width,bild.height));
  const c=document.createElement('canvas');c.width=Math.round(bild.width*faktor);c.height=Math.round(bild.height*faktor);
  c.getContext('2d').drawImage(bild,0,0,c.width,c.height);bild.close?.();
  const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85));
  if(!blob||blob.size>IMP.MAX_LESEN)throw Error('Das Bild ist auch verkleinert zu groß.');
  return new File([blob],f.name.replace(/\.[a-z]+$/i,'')+'.jpg',{type:'image/jpeg'});
}
async function leseDatei(d){
  d.status='liest';renderDateiliste();
  try{
    if(d.file.type==='application/pdf')try{await pdfOeffnen(d)}catch(e){console.warn('pdf.js',e);d.pdf=null}
    let body;
    // Im Paket weiß das Office, welches Produkt gemeint ist: Aus einem langen Katalog gehen nur die Seiten mit, die es nennen.
    const lang=d.zeile&&d.seiten>LANG_AB&&d.texte.some(x=>x.text.trim().length>40);
    if(d.plan.art==='text'||lang){
      const seiten=IMP.seitenText(d.zeile?PAK.seitenWahl(d.texte,d.zeile):d.texte);
      if(!seiten.length)throw Error('Der Text des PDFs ist nicht lesbar (vielleicht nur gescannt). Es lässt sich trotzdem einer Karte zuordnen.');
      body={action:'lesen_v2',dateiname:d.name,seiten:d.seiten||null,seiten_text:seiten};
    }else{
      const f=d.plan.art==='verkleinern'?await verkleinert(d.file):d.file;
      body={action:'lesen_v2',attachments:[{name:d.name,mime:f.type,size:f.size,data:await alsDataUrl(f)}]};
    }
    if(d.zeile?.name)body.gesucht={name:d.zeile.name,hersteller:d.zeile.hersteller,groesse:[d.zeile.zusatz,d.zeile.gilt].filter(Boolean).join('; ').slice(0,160)};
    d.ergebnis=(await rufeLeser(body)).result;d.status='gelesen';
    const n=d.ergebnis.produkte.length;
    d.meldung=n?(n===1?'1 Produkt':n+' Produkte'):d.ergebnis.ist_produktfoto?'Foto':'kein Produkt erkannt';
  }catch(e){console.error('Unterlage',e);d.status='fehler';d.meldung=e?.message||'nicht gelesen'}
  renderDateiliste();
}
// Zehn Datenblätter dauern ein paar Minuten: Das Telefon soll dabei nicht einschlafen, sonst bricht der Browser die Anfragen ab.
async function wach(fn){
  let sperre=null;try{sperre=await navigator.wakeLock?.request('screen')}catch{}
  try{return await fn()}finally{try{await sperre?.release()}catch{}}
}
// ---------- Paket lesen: je Produkt sein Datenblatt, dann ein Blick in die Bibliothek ----------
async function paketLesen(){
  imp.laeuft=true;renderDateiliste();
  root.querySelectorAll('.pb-drop input,#pbImportProjekt').forEach(x=>x.disabled=true);
  const {zeilen}=imp.paket,lesen=[],rang=d=>['datenblatt','leistungserklaerung','preisliste'].indexOf(d.dok)+1||9;
  for(const z of zeilen){
    const pdf=imp.dateien.filter(d=>d.nr===z.nr&&istPapier(d)&&d.plan.art!=='nein').sort((a,b)=>rang(a)-rang(b));
    for(const d of pdf.slice(0,PAK.MAX_LESEN)){d.zeile=z;lesen.push(d)}
  }
  let fertig=0;const fortschritt=()=>meldung('Die KI liest die Datenblätter: '+fertig+' von '+lesen.length+' …','info');
  if(lesen.length)fortschritt();
  await mitHoechstens(3,lesen,async d=>{await leseDatei(d);fertig++;fortschritt()});
  // Was beim ersten Mal nicht ging, meist eine Leitung oder ein voller Dienst, bekommt einen zweiten Versuch.
  await mitHoechstens(2,lesen.filter(d=>d.status==='fehler'),async d=>{d.texte=[];await leseDatei(d)});
  const gelesen=imp.dateien.map(d=>({name:d.name,ergebnis:d.status==='gelesen'?d.ergebnis:null}));
  const karten=zeilen.map(z=>{
    const nummern=passt=>imp.dateien.map((d,i)=>d.nr===z.nr&&passt(d)?i:-1).filter(i=>i>=0),fotos=nummern(d=>d.dok==='bild');
    return {...PAK.karte(z,gelesen,nummern(istPapier),{fotos}),fotoDateien:fotos.slice(0,PAK.MAX_FOTOS),beitragDateien:nummern(d=>d.dok==='beitrag').slice(0,2)};
  });
  // Ob es das Produkt schon gibt, und welche Kategorie und Familie passt: einmal für alle.
  meldung('Das Office vergleicht mit der Bibliothek …','info');imp.text='';imp.warnung='';
  const vorhandene=IMP.kandidaten(karten,daten.produkte),gleich=[],ohneModell=k=>k.paket.gesucht&&!k.name;
  if(!karten.every(ohneModell))try{
    const a=await rufeLeser({action:'ordnen',dateien:[],
      produkte:karten.flatMap((k,i)=>ohneModell(k)?[]:({ref:'D'+(i+1)+'P1',datei:[k.paket.kategorie,k.paket.seite.replace(/^https:\/\/(www\.)?/,'')].filter(Boolean).join(' · '),dokument_art:'datenblatt',
        name:k.name||'ohne Namen',hersteller:k.hersteller,serie:k.serie,kategorie:k.kategorie,familie:k.familie,merkmale:k.merkmale.slice(0,8).map(m=>m.feld+': '+m.wert),preise:[]})),
      vorhandene:vorhandene.map(e=>({id:e.id,name:e.name,hersteller:e.hersteller||'',serie:e.serie||'',familie:e.familie||'',kategorie:e.kategorie||''}))});
    for(const g of a.result.gruppen){
      const ks=g.quellen.map(q=>karten[Number(/^D(\d+)P1$/.exec(q)?.[1])-1]).filter(Boolean);
      ks.forEach((k,i)=>{k.vorhanden_id=g.vorhanden_id||null;k.grund=g.vorhanden_id?g.grund||'':'';
        for(const f of ['kategorie','familie','beschreibung','serie'])if(!k[f]&&g[f])k[f]=g[f];
        if(i)gleich.push([k,ks[0].paket.nr])});
    }
  }catch(e){
    console.warn('Ordnen',e);imp.warnung='Der Vergleich mit der Bibliothek hat nicht geklappt ('+(e?.message||'Fehler')+'). Bitte je Karte ansehen, ob es den Eintrag schon gibt.';
    for(const k of karten){const da=daten.produkte.filter(e=>!e.archiviert&&IMP.falten(e.name)===IMP.falten(k.name)&&(!k.hersteller||!e.hersteller||IMP.gleicheFirma(k.hersteller,e.hersteller)));k.vorhanden_id=da.length===1?da[0].id:null}
  }
  for(const [k,nr] of gleich)k.paket.gleichWie=nr;
  const benutzt=new Set(daten.verwendungen.filter(v=>v.projekt_id===imp.projekt&&v.code).map(v=>v.code));
  imp.karten=karten.map((k,i)=>{
    const vorhanden=k.vorhanden_id&&daten.produkte.find(e=>e.id===k.vorhanden_id&&!e.archiviert),archiv=vorhanden?null:IMP.imArchiv(k,daten.produkte),vorschlaege=IMP.kandidaten([k],daten.produkte,{max:5});
    if((vorhanden||archiv)&&!vorschlaege.includes(vorhanden||archiv))vorschlaege.unshift(vorhanden||archiv);
    // Der Preis der Tabelle bekommt seine Einheit erst jetzt endgültig: Die Kategorie sagt, ob nach Fläche oder Stück.
    const kategorie=KAT.has(k.kategorie)?k.kategorie:'',preise=k.preise.map(x=>x.einheitAngenommen?{...x,einheit:['bodenbelag','wandbelag','decke','fassade'].includes(kategorie)?'m²':'St'}:x);
    const pdf=k.dateien.filter(di=>istPapier(imp.dateien[di]));
    // Ohne Modell kommt nichts von selbst mit: Den Namen trägt ein, wer das Produkt erkennt.
    const neu={...k,id:'k'+i,an:!archiv&&!ohneModell(k),ziel:(vorhanden||archiv)?.id||'neu',vorschlaege:vorschlaege.slice(0,6),kategorie,preise,
      merkmaleAn:k.merkmale.map(()=>true),geprueft:false,dokAus:new Set(k.paket.fremde),preiseAn:preise.map(x=>x.mwst===undefined||!!x.mwst),preisArt:preise.map(x=>x.art),dokumente:pdf,
      dokArt:Object.fromEntries(pdf.map(di=>{const d=imp.dateien[di],gelesenAls=d.ergebnis?.dokument_art;return [di,gelesenAls&&gelesenAls!=='sonstiges'?gelesenAls:d.dok]})),
      fotos:[],foto:-1,fotosAus:new Set(),code:'',codeAuto:true,ergebnis:null};
    if(imp.projekt){neu.code=IMP.naechsterFreierCode(KAT.get(kategorie)?.kurz||'SO',benutzt);benutzt.add(neu.code)}
    return neu;
  });
  imp.paket.angenommen=imp.karten.length>1&&imp.karten.every(k=>k.paket.unsicher&&PAK.angenommen(k.paket));
  imp.paket.firmen=PAK.firmen(zeilen,(name,website)=>IMP.firmaZu(daten.hersteller,name,website));
  imp.ohneKarte=[];
  meldung('Die Fotos werden geholt …','info');
  await fotosSammeln();
  for(const k of imp.karten)if(k.paket.fotos||hatFoto(k))fotoVorwahl(k);
  imp.laeuft=false;imp.fertig=true;
  renderImport();window.scrollTo({top:0});
}
async function importStarten(){
  if(imp.laeuft||imp.oeffnet)return;
  if(imp.paket){
    try{await wach(paketLesen)}
    catch(e){console.error('Paket',e);imp.laeuft=false;renderDateiliste();root.querySelectorAll('.pb-drop input,#pbImportProjekt').forEach(x=>x.disabled=false);meldung('Das Paket wurde nicht gelesen: '+(e?.message||e),'warn')}
    return;
  }
  const lesbar=imp.dateien.filter(d=>d.plan.art!=='nein');if(!lesbar.length)return;
  imp.laeuft=true;renderDateiliste();
  root.querySelectorAll('.pb-drop input,#pbImportProjekt').forEach(x=>x.disabled=true);
  meldung('Die KI liest '+(lesbar.length===1?'die Datei':lesbar.length+' Dateien')+' … je Datei meist unter einer Minute.','info');
  await mitHoechstens(2,lesbar,leseDatei);
  const gelesen=imp.dateien.map(d=>({name:d.name,ergebnis:d.status==='gelesen'?d.ergebnis:null}));
  const eingabe=IMP.ordnenEingabe(gelesen,daten.produkte);
  if(!eingabe.produkte.length){
    imp.laeuft=false;renderDateiliste();
    root.querySelectorAll('.pb-drop input,#pbImportProjekt').forEach(x=>x.disabled=false);
    meldung('In den Unterlagen hat die KI kein Produkt erkannt. Sie können einen Eintrag von Hand anlegen und die Dateien dort hochladen.','warn');
    root.querySelector('.pb-box .pb-actions')?.insertAdjacentHTML('afterbegin','<a class="btn" href="./produktbibliothek.html?neu=hand">Von Hand anlegen</a>');
    return;
  }
  let gruppen=null;imp.text='';imp.warnung='';
  if(eingabe.produkte.length>1||eingabe.vorhandene.length||eingabe.dateien.length){
    meldung('Die KI ordnet, was zusammengehört …','info');
    try{const a=await rufeLeser({action:'ordnen',...eingabe});gruppen=a.result.gruppen;imp.text=a.result.text||''}
    catch(e){console.warn('Ordnen',e);imp.warnung='Die KI konnte nicht ordnen ('+(e?.message||'Fehler')+'). Die Karten folgen Hersteller und Namen; bitte die Zuordnung prüfen.'}
  }
  if(!gruppen)gruppen=IMP.gruppenOhneKi(gelesen,daten.produkte);
  const benutzt=new Set(daten.verwendungen.filter(v=>v.projekt_id===imp.projekt&&v.code).map(v=>v.code));
  imp.karten=gruppen.map(g=>IMP.karte(g,gelesen)).filter(Boolean).map((k,i)=>{
    const fotoDatei=di=>imp.dateien[di]?.ergebnis?.ist_produktfoto&&imp.dateien[di].file.type!=='application/pdf';
    const vorschlaege=IMP.kandidaten([k],daten.produkte,{max:5});
    const vorhanden=k.vorhanden_id&&daten.produkte.find(e=>e.id===k.vorhanden_id&&!e.archiviert),archiv=vorhanden?null:IMP.imArchiv(k,daten.produkte);
    if((vorhanden||archiv)&&!vorschlaege.includes(vorhanden||archiv))vorschlaege.unshift(vorhanden||archiv);
    const karteNeu={...k,id:'k'+i,an:!archiv,ziel:(vorhanden||archiv)?.id||'neu',vorschlaege:vorschlaege.slice(0,6),
      kategorie:KAT.has(k.kategorie)?k.kategorie:'',
      merkmaleAn:k.merkmale.map(()=>true),preiseAn:k.preise.map(()=>true),preisArt:k.preise.map(x=>x.art),
      dokumente:k.dateien.filter(di=>!fotoDatei(di)),fotoDateien:k.dateien.filter(fotoDatei),
      dokArt:Object.fromEntries(k.dateien.map(di=>[di,imp.dateien[di]?.ergebnis?.dokument_art||'sonstiges'])),
      fotos:[],foto:-1,code:'',codeAuto:true,ergebnis:null};
    if(imp.projekt){karteNeu.code=IMP.naechsterFreierCode(KAT.get(karteNeu.kategorie)?.kurz||'SO',benutzt);benutzt.add(karteNeu.code)}
    return karteNeu;
  });
  // Unterlagen ohne Karte (nicht gelesen, ohne Produkt oder von der KI keiner zugeordnet) kann die Person noch zuordnen.
  const zugeordnet=new Set(imp.karten.flatMap(k=>k.dateien));
  imp.ohneKarte=imp.dateien.map((d,i)=>i).filter(i=>!zugeordnet.has(i)&&imp.dateien[i].plan.art!=='nein');
  meldung('Die Fotos werden aus den PDFs geholt …','info');
  await fotosSammeln();
  imp.laeuft=false;imp.fertig=true;
  renderImport();
}
// Fotos je Karte: zuerst Bilddateien, die die KI als Produktfoto erkannt hat; dann aus den Seiten, die sie als Foto
// dieses Produkts nennt, den Seiten, auf denen der Text das Produkt nennt, und der ersten Seite.
// Von selbst nimmt die Karte nur ein Foto: Eine ganze Seite, ein Maßbild oder eine Kurve zeigt das Produkt nicht. Wählen lässt sich alles.
// Liegt im Paket nur eine Zeichnung bei, bleibt es bei ihr.
const erstesFoto=k=>{const i=k.fotos.findIndex(b=>!b.ganzeSeite&&!b.zeichnung);return i<0&&k.fotos[0]?.eigen?0:i};
async function fotosSammeln(){
  let seitenGesamt=0;
  for(const k of imp.karten){
    for(const di of k.beitragDateien||[]){const d=imp.dateien[di];if(!d.fotoUrl)d.fotoUrl=URL.createObjectURL(d.file)}
    for(const di of k.fotoDateien){const d=imp.dateien[di];if(!d.fotoUrl)d.fotoUrl=URL.createObjectURL(d.file);
      k.fotos.push({blob:d.file,url:d.fotoUrl,datei:di,seite:null,ganzeSeite:false,eigen:true})}
    // Liegen im Paket Fotos bei, bleiben die Bilder im PDF, wo sie sind.
    if(k.paket&&k.fotos.length){
      for(const b of k.fotos){try{const i=await createImageBitmap(b.blob);b.zeichnung=artVon(i,i.width,i.height)==='zeichnung';i.close?.()}catch{}if(!b.zeichnung)break}
      k.foto=erstesFoto(k);continue;
    }
    for(const di of k.dateien){
      const d=imp.dateien[di];if(!d?.pdf)continue;
      const seiten=[...(k.bildSeiten[di]||[]),...IMP.erwaehnungsSeiten(d.texte,k),1].filter((s,i,a)=>s<=d.pdf.numPages&&a.indexOf(s)===i).slice(0,3);
      for(const nr of seiten){
        if(!d.bilder.has(nr)){
          if(d.bilder.size>=FOTO_SEITEN_JE_DATEI||seitenGesamt>=FOTO_SEITEN_GESAMT)continue;
          seitenGesamt++;
          try{d.bilder.set(nr,await seitenBilder(d,nr,(k.bildSeiten[di]||[]).includes(nr)))}catch(e){console.warn('Foto',e);d.bilder.set(nr,[])}
        }
        for(const b of d.bilder.get(nr))if(!k.fotos.includes(b))k.fotos.push(b);
      }
    }
    k.foto=erstesFoto(k);
  }
}
// Foto, Zeichnung oder Zeichen: gemessen an einem kleinen Abbild auf Weiß.
function artVon(bild,breite,hoehe){
  const f=Math.min(1,160/Math.max(breite,hoehe)),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  c.width=Math.max(8,Math.round(breite*f));c.height=Math.max(8,Math.round(hoehe*f));
  x.imageSmoothingQuality='high';x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.drawImage(bild,0,0,c.width,c.height);
  return IMP.bildArt(x.getImageData(0,0,c.width,c.height));
}
async function seitenBilder(d,nr,fotoSeite){
  const lib=await pdfjs(),seite=await d.pdf.getPage(nr);
  const v1=seite.getViewport({scale:1}),vp=seite.getViewport({scale:Math.min(3,1600/Math.max(v1.width,v1.height))});
  const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  await seite.render({canvas:c,canvasContext:ctx,viewport:vp}).promise;
  const ops=await seite.getOperatorList();
  const boxen=IMP.waehleBoxen(IMP.bildBoxen(ops.fnArray,ops.argsArray,lib.OPS,vp.transform),c.width,c.height);
  // Nennt die KI die Seite als Foto des Produkts, liegt dort aber kein Bild (gezeichnet statt eingebettet): die ganze Seite.
  const notfalls={x:0,y:0,w:c.width,h:c.height,ganzeSeite:true},raus=[];
  for(const b of fotoSeite?[...boxen,notfalls]:boxen){
    if(b===notfalls&&raus.length)continue;
    // Ein kleines Bild hat im PDF oft mehr Punkte, als die Seite davon zeigt: Dann wird nur dieser Ausschnitt noch einmal größer gezeichnet.
    const k=document.createElement('canvas'),f=b.ganzeSeite?1:Math.max(1,Math.min(3,700/Math.max(b.w,b.h))),x=k.getContext('2d');
    k.width=Math.round(b.w*f);k.height=Math.round(b.h*f);
    if(f>1.3){x.fillStyle='white';x.fillRect(0,0,k.width,k.height);
      await seite.render({canvas:k,canvasContext:x,viewport:seite.getViewport({scale:vp.scale*f,offsetX:-b.x*f,offsetY:-b.y*f})}).promise;
    }else x.drawImage(c,b.x,b.y,b.w,b.h,0,0,k.width,k.height);
    const art=b.ganzeSeite?'':artVon(k,k.width,k.height);
    // Ein kleines Bild zählt nur als Foto: Logos und Prüfzeichen stehen auf fast jedem Blatt.
    if(b.klein&&art!=='foto')continue;
    const blob=await new Promise(ok=>k.toBlob(ok,'image/jpeg',.88));
    if(blob)raus.push({blob,url:URL.createObjectURL(blob),datei:imp.dateien.indexOf(d),seite:nr,ganzeSeite:b.ganzeSeite,zeichnung:art==='zeichnung',eigen:false});
  }
  seite.cleanup?.();
  return raus;
}
// Zehn gelesene Produkte sind schnell weg, wenn jemand aus Versehen zurückgeht: Dann fragt der Browser nach.
addEventListener('beforeunload',ev=>{
  if(imp.laeuft||imp.speichert||(imp.paket&&imp.fertig&&imp.karten.some(k=>k.an&&!k.ergebnis?.id))){ev.preventDefault();ev.returnValue=''}
});
// Das iPhone fragt beim Verlassen einer Seite nie selbst: Dort kostete ein Tippen daneben alles, was die KI gelesen hat.
async function importVerlassen(ev,link){
  const n=imp.karten.filter(k=>k.an&&!k.ergebnis?.id).length;if(!n||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
  ev.preventDefault();
  if(!await frage(n===1?'Eine Karte verwerfen?':n+' Karten verwerfen?','Noch steht davon nichts in der Bibliothek. Ihre Dateien bleiben, wo sie sind; die KI müsste sie neu lesen.','Verwerfen','Hier bleiben'))return;
  impAufraeumen();location.href=link.href;
}
// ---------- Karten prüfen ----------
const quelleText=(di,seite)=>[imp.dateien[di]?.name||'Datei',seite?'S. '+seite:''].filter(Boolean).join(' · ');
function renderImport(){
  const familien=[...new Set(daten.produkte.map(x=>x.familie).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
  const an=imp.karten.filter(k=>k.an&&!k.ergebnis?.id).length,fertig=imp.karten.filter(k=>k.ergebnis?.id).length;
  const p=imp.projekt?projekt(imp.projekt):null,ansehen=imp.paket?imp.karten.filter(k=>k.an&&!k.ergebnis?.id&&paketOffen(k).some(x=>x[0]==='att')).length:0;
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="${esc(mitProjekt('./produktbibliothek.html'))}">‹ Produktbibliothek</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">Produktbibliothek · Unterlagen</p>
      <h1>${imp.karten.length===1?'1 Produkt ':imp.karten.length+' Produkte '}${imp.paket?'im Paket':'erkannt'}</h1>
      <p class="pb-intro">${esc([imp.text,imp.paket?(ansehen?(ansehen===1?'Eine Karte braucht einen Blick, sie ist markiert. ':ansehen+' Karten brauchen einen Blick, sie sind markiert. '):'')+(imp.paket.angenommen?'Bei allen war nur die Marke bekannt, das Modell ist angenommen: '+(imp.karten.some(k=>k.beitragDateien?.length)?'Steht unter «Im Beitrag» ein anderes Produkt als beim Hersteller, gehört der Haken weg. ':'Die Fotos zeigen, ob es das gemeinte ist. '):'')+'Was nicht mitsoll, verliert seinen Haken. Neue Produkte kommen als «Entwurf» in die Bibliothek; gespeichert wird erst mit «übernehmen».':
        'Bitte jede Karte prüfen: Was nicht stimmt, verliert seinen Haken; Namen und Familie lassen sich ändern. Gespeichert wird erst mit «übernehmen».'].filter(Boolean).join(' '))}</p></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    ${imp.warnung?'<div class="pb-banner warn">'+esc(imp.warnung)+'</div>':''}
    ${p?'<p class="meta">Für das Projekt '+esc(projektName(p))+': übernommene Produkte kommen dort mit ihrem Code in die Auswahl («vorgeschlagen»).</p>':''}
    <datalist id="pbFamilien">${familien.map(f=>'<option value="'+esc(f)+'"></option>').join('')}</datalist>
    <datalist id="pbFirmen">${daten.hersteller.filter(h=>!h.archiviert).map(h=>'<option value="'+esc(h.firma)+'"></option>').join('')}</datalist>
    <div class="pb-import-liste">${imp.karten.map(importKarte).join('')}</div>
    ${imp.paket?importFirmen():''}
    ${imp.ohneKarte?.length?`<section class="card pb-box"><h2 class="pb-h2">Ohne Karte</h2>
      <p class="meta">Diese Unterlagen hat die KI keinem Produkt zugeordnet. Ohne Zuordnung werden sie nicht gespeichert.</p>
      ${imp.ohneKarte.map(di=>{const d=imp.dateien[di];return `<div class="pb-import-zeile"><span><b>${esc(d.name)}</b>${d.status==='fehler'?' <span class="meta">· nicht gelesen: '+esc(d.meldung)+'</span>':d.ergebnis?.text?' <span class="meta">· '+esc(d.ergebnis.text)+'</span>':''}</span>
        <label class="sr" for="pbOhne${di}">Zuordnen</label><select id="pbOhne${di}" class="pb-input" data-ohne="${di}"><option value="">nicht speichern</option>${
          imp.karten.filter(k=>!k.ergebnis?.id).map(k=>'<option value="'+esc(k.id)+'">zu «'+esc(k.name)+'»</option>').join('')}</select></div>`}).join('')}</section>`:''}
    <div class="pb-actions pb-import-aktionen">${an?`<button type="button" class="btn btn-primary" data-import-speichern>${an===1?'1 Karte übernehmen':an+' Karten übernehmen'}</button>`:''}
      ${fertig?'<a class="btn" href="'+esc(mitProjekt('./produktbibliothek.html'))+'">Zur Bibliothek</a>':''}
      <a class="btn" href="${esc(mitProjekt('./produktbibliothek.html?neu=unterlagen'))}" data-neu>Weitere Unterlagen</a>
      ${fertig?'':'<a class="btn" data-verwerfen href="'+esc(mitProjekt('./produktbibliothek.html'))+'">Verwerfen</a>'}</div>
  </div>`;
  root.querySelector('[data-import-speichern]')?.addEventListener('click',()=>void importUebernehmen());
  root.querySelector('.pb-import-liste').addEventListener('change',importAenderung);
  root.querySelector('.pb-import-liste').addEventListener('input',importAenderung);
  root.querySelector('.pb-import-liste').addEventListener('click',importKlick);
  root.querySelectorAll('[data-ohne]').forEach(s=>s.addEventListener('change',()=>{
    const di=Number(s.dataset.ohne),k=imp.karten.find(x=>x.id===s.value);
    for(const x of imp.karten){x.dokumente=x.dokumente.filter(i=>i!==di);x.dateien=x.dateien.filter(i=>i!==di)}
    if(k){k.dokumente.push(di);k.dateien.push(di);k.dokArt[di]=imp.dateien[di]?.ergebnis?.dokument_art||'sonstiges'}
    const el=root.querySelector('[data-karte="'+(k?.id||'')+'"] [data-dokumente]');if(el&&k)el.innerHTML=importDokumente(k);
  }));
  root.querySelectorAll('.pb-back,[data-neu],[data-verwerfen]').forEach(a=>a.addEventListener('click',ev=>void importVerlassen(ev,a)));
  root.querySelectorAll('[data-firma]').forEach(b=>b.addEventListener('change',()=>{imp.paket.firmen[Number(b.dataset.firma)].an=b.checked}));
}
// Die Hersteller des Pakets: was in den Herstellerkatalog kommt. Was dort steht, bleibt.
function importFirmen(){
  const l=imp.paket.firmen;if(!l.length)return '';
  const zeile=(f,i)=>{
    const neu=!f.id,etwas=neu||f.ergaenzt.length,zustand=f.fertig?['ok',f.fertig]:neu?['src','neu im Katalog']:f.ergaenzt.length?['src','wird ergänzt']:['mute','steht im Katalog'];
    return `<div class="pb-import-zeile${etwas&&!f.fertig?'':' pb-ohne-haken'}">${etwas&&!f.fertig?'<input type="checkbox" id="pbFirma'+i+'" data-firma="'+i+'"'+(f.an?' checked':'')+'>':''}
      <label for="pbFirma${i}"><b>${esc(f.imKatalog||f.firma)}</b></label>${badge(zustand)}
      <span class="meta">${esc(f.ergaenzt.map(([k,n,w])=>k==='website'?w.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,''):w).join(' · ')||(neu?'ohne Kontakt':''))}</span>
      ${f.anders.length?'<span class="meta">'+esc('Im Katalog bleibt: '+f.anders.map(([,n,alt,neuer])=>n+' '+alt+' (im Paket: '+neuer+')').join('; '))+'</span>':''}</div>`};
  const neu=l.filter(f=>!f.id&&!f.fertig).length,mehr=l.filter(f=>f.id&&!f.fertig&&f.ergaenzt.length).length,kurz=[neu?neu+' neu im Katalog':'',mehr?mehr+(mehr===1?' wird ergänzt':' werden ergänzt'):''].filter(Boolean).join(', ');
  // Zugeklappt: Hier ist nichts zu entscheiden, und am Telefon stehen die Produkte sonst erst nach zwei Bildschirmen.
  return `<details class="card pb-box pb-import-teil pb-firmen"><summary><h2 class="pb-h2">${l.length===1?'1 Hersteller':l.length+' Hersteller'}</h2>${kurz?'<span class="meta">'+esc(kurz)+'</span>':''}</summary>
    <p class="meta">Der Kontakt kommt in den Herstellerkatalog. Was dort schon steht, bleibt.</p>
    <div>${l.map(zeile).join('')}</div></details>`;
}
function zielEintrag(k){return k.ziel!=='neu'?daten.produkte.find(e=>e.id===k.ziel)||null:null}
const zielWahl=(k,e)=>'<option value="'+esc(e.id)+'"'+(e.id===k.ziel?' selected':'')+'>'+(e.archiviert?'aus dem Archiv holen: «'+esc(e.name)+'»':'zu «'+esc(e.name)+'»'+(e.hersteller?' ('+esc(e.hersteller)+')':'')+' hinzufügen')+'</option>';
// Was jemand archiviert hat, kommt nicht von selbst wieder: Der Haken ist aus. Mit Haken wird der alte Eintrag zurückgeholt, nicht ein zweiter angelegt.
const ausArchiv=ziel=>ziel?.archiviert?'<b>Liegt im Archiv.</b> Mit «Übernehmen» kommt der Eintrag zurück in die Bibliothek. ':'';
function importKarte(k){
  if(k.paket)return paketKarte(k);
  const ziel=zielEintrag(k),gemischt=ziel?IMP.merkmaleMischen(ziel.merkmale,k.merkmale.filter((m,i)=>k.merkmaleAn[i])):null;
  const ersetzt=new Map((gemischt?.ersetzt||[]).map(x=>[IMP.falten(x.feld),x.alt]));
  const firma=herstellerIdFuer(k.hersteller)?daten.hersteller.find(h=>h.id===herstellerIdFuer(k.hersteller)):null;
  const foto=k.fotos[k.foto];
  const zustand=k.ergebnis?.id?'<span class="chip chip-ok">übernommen</span> <a href="'+esc(mitProjekt('./produktbibliothek.html?id='+k.ergebnis.id))+'">'+esc(k.ergebnis.name||'Eintrag')+' ›</a>':
    k.ergebnis?.fehler?'<span class="chip chip-att">nicht gespeichert: '+esc(k.ergebnis.fehler)+'</span>':'';
  const gesperrt=k.ergebnis?.id?' disabled':'';
  return `<article class="card pb-box pb-import-karte${k.an?'':' aus'}" data-karte="${esc(k.id)}">
    <div class="pb-import-kopf">
      <label class="pb-check"><input type="checkbox" data-k="an"${k.an?' checked':''}${gesperrt}> <b>Übernehmen</b></label>
      <label class="pb-ziel"><span class="meta">Eintrag</span><select class="pb-input" data-k="ziel"${gesperrt}><option value="neu">neu anlegen</option>${
        k.vorschlaege.map(e=>zielWahl(k,e)).join('')}</select></label>
      ${zustand}
    </div>
    ${k.grund?'<p class="meta">'+esc(k.grund)+'</p>':''}
    ${ziel?'<p class="pb-warn">'+ausArchiv(ziel)+'Kommt zu <a href="./produktbibliothek.html?id='+esc(ziel.id)+'" target="_blank" rel="noopener">«'+esc(ziel.name)+'»</a> dazu: Dokumente, Preise, Foto und neue Angaben. Eine Angabe mit demselben Namen ersetzt die alte (unten markiert).</p>':''}
    <div class="pb-import-cols">
      <div class="pb-import-foto">
        <div class="pb-swatch gross">${foto?'<img src="'+esc(foto.url)+'" alt="Gewähltes Foto">':'<span class="meta pb-ohne-foto">'+(erstesFoto(k)>=0?'Kein Foto gewählt':'In den Unterlagen kein Foto gefunden')+'</span>'}</div>
        ${k.fotos.length?`<div class="pb-thumbs" role="group" aria-label="Foto wählen">${k.fotos.map((b,i)=>`<button type="button" class="pb-thumb" data-foto="${i}" aria-pressed="${i===k.foto}" title="${esc(b.eigen?imp.dateien[b.datei]?.name||'Foto':quelleText(b.datei,b.seite))}"${gesperrt}><img src="${esc(b.url)}" alt="Foto ${i+1}"></button>`).join('')}
          <button type="button" class="pb-thumb pb-thumb-ohne" data-foto="-1" aria-pressed="${k.foto===-1}"${gesperrt}>ohne</button></div>
          ${foto?'<p class="meta">'+esc(foto.eigen?'Foto: '+(imp.dateien[foto.datei]?.name||''):'Aus '+quelleText(foto.datei,foto.seite)+(foto.ganzeSeite?' (ganze Seite)':''))+'</p>':''}`:''}
      </div>
      <div class="pb-felder">
        ${ziel?`<p class="breit"><b>${esc(ziel.name)}</b><br><span class="meta">${esc([ziel.hersteller,ziel.serie?'Serie '+ziel.serie:'',ziel.familie?'Familie «'+ziel.familie+'»':''].filter(Boolean).join(' · '))}</span></p>`:`
        <label>Kategorie<select class="pb-input" data-k="kategorie"${gesperrt}>${k.kategorie?'':'<option value="">bitte wählen</option>'}${KATEGORIEN.map(([kk,,eins])=>'<option value="'+kk+'"'+(kk===k.kategorie?' selected':'')+'>'+esc(eins)+'</option>').join('')}</select></label>
        <label class="breit">Name<input class="pb-input" data-k="name" maxlength="200" value="${esc(k.name)}"${gesperrt}></label>
        <label>Hersteller<input class="pb-input" data-k="hersteller" maxlength="160" list="pbFirmen" value="${esc(k.hersteller)}"${gesperrt}>
          <span class="meta" data-k-firma>${firma?'im Herstellerkatalog: '+esc(firma.firma):k.hersteller?'nicht im Herstellerkatalog':''}</span></label>
        <label>Serie<input class="pb-input" data-k="serie" maxlength="160" value="${esc(k.serie)}"${gesperrt}></label>
        <label class="breit">Familie (Element der Kostenberechnung)<input class="pb-input" data-k="familie" maxlength="160" list="pbFamilien" value="${esc(k.familie)}" placeholder="z. B. Dachflächenfenster"${gesperrt}></label>
        <label class="breit">Beschreibung<input class="pb-input" data-k="beschreibung" maxlength="600" value="${esc(k.beschreibung)}"${gesperrt}></label>`}
        ${imp.projekt?`<label>Code im Projekt<input class="pb-input" data-k="code" maxlength="8" value="${esc(k.code)}" pattern="[A-Za-z]{1,4}-[0-9]{1,3}" title="z. B. FE-01"${gesperrt}></label>`:''}
      </div>
    </div>
    <details class="pb-import-teil" open><summary>Technische Daten · ${k.merkmale.length}</summary>
      ${k.merkmale.length?'<div class="pb-merkmal-liste">'+k.merkmale.map((m,i)=>`<label class="pb-import-zeile"><input type="checkbox" data-merkmal="${i}"${k.merkmaleAn[i]?' checked':''}${gesperrt}>
        <span><b>${esc(m.feld)}</b>: ${esc(m.wert)}</span><span class="meta">${esc(quelleText(m.datei,m.seite))}</span>${ersetzt.has(IMP.falten(m.feld))?'<span class="chip chip-att">ersetzt «'+esc(ersetzt.get(IMP.falten(m.feld)))+'»</span>':''}</label>`).join('')+'</div>':'<p class="meta">Keine technischen Angaben in den Unterlagen.</p>'}
    </details>
    <details class="pb-import-teil"${k.preise.length?' open':''}><summary>Preise · ${k.preise.length}</summary>
      ${k.preise.length?k.preise.map((x,i)=>`<div class="pb-import-zeile"><input type="checkbox" data-preis="${i}" aria-label="Preis übernehmen"${k.preiseAn[i]?' checked':''}${gesperrt}>
        <label class="sr" for="pa-${esc(k.id)}-${i}">Art</label><select id="pa-${esc(k.id)}-${i}" class="pb-input" data-preis-art="${i}"${gesperrt}>${Object.entries(PREISARTEN).filter(([a])=>a!=='ansatz_kobe'&&a!=='abrechnung')
          .map(([a,t])=>'<option value="'+a+'"'+(a===k.preisArt[i]?' selected':'')+'>'+esc(t)+'</option>').join('')}</select>
        <b class="num">${esc(geld(x.betrag))} €/${esc(x.einheit)}</b><span class="meta">${esc([x.stand?datum(x.stand):'',quelleText(x.datei,x.seite),x.bezug].filter(Boolean).join(' · '))}</span></div>`).join('')+
        '<p class="meta">Ein Listenpreis ist kein eingebauter Preis: Montage und Zubehör kommen aus dem Element der Kostenberechnung.</p>':'<p class="meta">Die Unterlagen nennen keinen Preis. Vergleichswerte aus eigenen Kostenberechnungen zeigt das Produktblatt.</p>'}
    </details>
    <div class="pb-import-doks"><h3 class="pb-h3">Dokumente</h3><div data-dokumente>${importDokumente(k)}</div></div>
    ${k.fehlend.length?'<p class="pb-fehlt">Nicht in den Unterlagen: '+esc(k.fehlend.join(' · '))+'</p>':''}
  </article>`;
}
// Eine Karte des Pakets: oben, was sie bringt und was offen ist; der Rest klappt auf. Bei zehn Produkten sieht man so alle auf einen Blick,
// und offen steht von selbst nur, wo jemand entscheiden muss.
const FRAGE_MWST='netto oder brutto?';
function paketOffen(k){
  const l=PAK.offen(k).filter(x=>!(imp.paket?.angenommen&&x[1]===PAK.ANGENOMMEN)&&!(x[1]==='ohne Foto'&&hatFoto(k)));
  if(zielEintrag(k)?.archiviert)l.push(['mute','liegt im Archiv']);
  if(k.paket.gleichWie)l.push(['att','vielleicht dasselbe wie Nr. '+k.paket.gleichWie]);
  if(k.an&&!k.kategorie&&k.ziel==='neu')l.push(['att','Kategorie wählen']);
  if(k.preise.some(x=>x.mwst===''))l.push(['att',FRAGE_MWST]);
  return l;
}
// Ein Tippen genügt, ohne die Karte aufzuklappen.
function preisFrage(k){
  const i=k.preise.findIndex(x=>x.mwst==='');if(i<0||k.ergebnis?.id)return '';
  const x=k.preise[i];return `<div class="pb-paket-frage" role="group" aria-label="Preis: netto oder brutto"><span>${esc(geld(x.betrag))} €${x.quelle?' <span class="meta">('+quelleName(x.quelle)+')</span>':''} sind</span>
    <span class="pb-paket-wahl"><button type="button" class="btn" data-mwst="netto" data-preis-nr="${i}">netto</button><button type="button" class="btn" data-mwst="brutto" data-preis-nr="${i}">brutto</button></span></div>`;
}
function paketKopf(k){
  const ziel=zielEintrag(k),i=k.preise.findIndex((x,i)=>k.preiseAn[i]),x=k.preise[i],foto=k.fotos[k.foto];
  const preis=x?geld(x.mwst===undefined?x.betrag:PAK.nettoVon(x.betrag,x.mwst))+'\u00a0€/'+x.einheit+' netto':'';
  const zustand=k.ergebnis?.id?'<span class="chip chip-ok">übernommen</span> <a href="'+esc(mitProjekt('./produktbibliothek.html?id='+k.ergebnis.id))+'">'+esc(k.ergebnis.name||'Eintrag')+' ›</a>':
    k.ergebnis?.fehler?'<span class="chip chip-att">nicht gespeichert: '+esc(k.ergebnis.fehler)+'</span>':paketOffen(k).filter(x=>x[1]!==FRAGE_MWST).map(badge).join('');
  return `<div class="pb-paket-bild">${foto?'<img src="'+esc(foto.url)+'" alt="">':''}</div>
    <div class="pb-paket-text"><b>${esc(k.paket.nr+' · '+((ziel?ziel.name:k.name)||(k.paket.gesucht?k.hersteller:'')||'ohne Namen'))}</b>
      <span class="meta">${esc([ziel?ziel.hersteller:k.name||!k.paket.gesucht?k.hersteller:'',KAT.get(ziel?.kategorie||k.kategorie)?.eins,preis,ziel&&!ziel.archiviert?'ergänzt den vorhandenen Eintrag':''].filter(Boolean).join(' · '))}</span>
      ${zustand?'<span class="pb-chips">'+zustand+'</span>':''}</div>`;
}
// Hat der vorhandene Eintrag schon ein Foto, bleibt es vorn: Die Fotos des Pakets kommen nur mit, wenn jemand eines wählt.
const hatFoto=k=>k.ziel!=='neu'&&daten.dokumente.some(d=>d.produkt_id===k.ziel&&d.art==='bild');
function fotoVorwahl(k){k.foto=hatFoto(k)?-1:erstesFoto(k)}
// Ob es das gemeinte Produkt ist, sieht man nur nebeneinander: links der Beitrag, rechts das Foto des Herstellers.
function beitragVergleich(k){
  const l=(k.beitragDateien||[]).map(di=>imp.dateien[di]?.fotoUrl).filter(Boolean);if(!l.length||k.ergebnis?.id)return '';
  const foto=k.fotos[k.foto]||k.fotos[erstesFoto(k)],bild=(url,alt,text)=>'<figure><img src="'+esc(url)+'" alt="'+alt+'"><figcaption>'+text+'</figcaption></figure>';
  return '<div class="pb-paket-vergleich">'+l.map(u=>bild(u,'Bild aus dem Beitrag','Im Beitrag')).join('')+(foto?bild(foto.url,'Foto des Herstellers','Vom Hersteller'):'')+'</div>';
}
function kopfNeu(k){const el=root.querySelector('[data-karte="'+k.id+'"] [data-paket-kopf]');if(el)el.innerHTML=paketKopf(k)}
function paketKarte(k){
  const ziel=zielEintrag(k),gemischt=ziel?IMP.merkmaleMischen(ziel.merkmale,k.merkmale.filter((m,i)=>k.merkmaleAn[i])):null,p=k.paket;
  const ersetzt=new Map((gemischt?.ersetzt||[]).map(x=>[IMP.falten(x.feld),x.alt])),fid=herstellerIdFuer(k.hersteller),firma=fid?daten.hersteller.find(h=>h.id===fid):null;
  const gesperrt=k.ergebnis?.id?' disabled':'',foto=k.fotos[k.foto],entscheiden=k.an&&!k.ergebnis?.id&&!k.kategorie&&!ziel;
  return `<article class="card pb-box pb-import-karte pb-paket${k.an?'':' aus'}" data-karte="${esc(k.id)}">
    <label class="pb-paket-kopf"><input type="checkbox" data-k="an" aria-label="${esc('Nr. '+p.nr+' übernehmen')}"${k.an?' checked':''}${gesperrt}><span class="pb-paket-zeile" data-paket-kopf>${paketKopf(k)}</span></label>
    ${beitragVergleich(k)}${preisFrage(k)}
    <details class="pb-import-teil"${entscheiden?' open':''}><summary>Ansehen und ändern</summary><div class="pb-paket-mehr">
      ${p.name?'<p class="meta">'+esc('Im Paket: '+p.name)+'</p>':''}
      ${p.hinweis?'<p class="meta">'+esc('Hinweis im Paket: '+p.hinweis)+'</p>':''}
      ${k.grund?'<p class="meta">'+esc(k.grund)+'</p>':''}
      <label class="pb-ziel"><span class="meta">Eintrag</span><select class="pb-input" data-k="ziel"${gesperrt}><option value="neu">neu anlegen</option>${
        k.vorschlaege.map(e=>zielWahl(k,e)).join('')}</select></label>
      ${ziel?'<p class="pb-warn">'+ausArchiv(ziel)+'Dokumente, Preis, Fotos und neue Angaben kommen zu <a href="./produktbibliothek.html?id='+esc(ziel.id)+'" target="_blank" rel="noopener">«'+esc(ziel.name)+'»</a> dazu. Eine Angabe mit demselben Namen ersetzt die alte (unten markiert).</p>':''}
      <div class="pb-import-cols">
        <div class="pb-import-foto">
          <div class="pb-swatch gross">${foto?'<img src="'+esc(foto.url)+'" alt="Gewähltes Foto">':'<span class="meta pb-ohne-foto">'+(hatFoto(k)?'Der Eintrag hat schon ein Foto':erstesFoto(k)>=0?'Kein Foto gewählt':'Kein Foto im Paket')+'</span>'}</div>
          ${k.fotos.length?`<div class="pb-thumbs" role="group" aria-label="Foto wählen">${k.fotos.map((b,i)=>`<button type="button" class="pb-thumb" data-foto="${i}" aria-pressed="${i===k.foto}" title="${esc(b.eigen?imp.dateien[b.datei]?.name||'Foto':quelleText(b.datei,b.seite))}"${gesperrt}><img src="${esc(b.url)}" alt="Foto ${i+1}"></button>`).join('')}
            <button type="button" class="pb-thumb pb-thumb-ohne" data-foto="-1" aria-pressed="${k.foto===-1}"${gesperrt}>ohne</button></div>
            ${foto&&p.fotos?'<label class="pb-check"><input type="checkbox" data-foto-mit="'+k.foto+'"'+(k.fotosAus.has(k.foto)?'':' checked')+gesperrt+'> Dieses Foto mitnehmen</label>':foto?'<p class="meta">'+esc('Aus '+quelleText(foto.datei,foto.seite)+(foto.ganzeSeite?' (ganze Seite)':''))+'</p>':''}`:''}
          ${p.seite?'<a href="'+esc(p.seite)+'" target="_blank" rel="noopener noreferrer">Seite des Herstellers</a>':''}
        </div>
        <div class="pb-felder">
          ${ziel?`<p class="breit"><b>${esc(ziel.name)}</b><br><span class="meta">${esc([ziel.hersteller,ziel.serie?'Serie '+ziel.serie:'',ziel.familie?'Familie «'+ziel.familie+'»':''].filter(Boolean).join(' · '))}</span></p>`:`
          <label>Kategorie<select class="pb-input" data-k="kategorie"${gesperrt}>${k.kategorie?'':'<option value="">bitte wählen</option>'}${KATEGORIEN.map(([kk,,eins])=>'<option value="'+kk+'"'+(kk===k.kategorie?' selected':'')+'>'+esc(eins)+'</option>').join('')}</select></label>
          <label>Hersteller<input class="pb-input" data-k="hersteller" maxlength="160" list="pbFirmen" value="${esc(k.hersteller)}"${gesperrt}>
            <span class="meta" data-k-firma>${firma?'im Herstellerkatalog: '+esc(firma.firma):k.hersteller?'kommt neu in den Herstellerkatalog':''}</span></label>
          <label class="breit">Name<input class="pb-input" data-k="name" maxlength="200" value="${esc(k.name)}"${gesperrt}></label>
          <label>Serie<input class="pb-input" data-k="serie" maxlength="160" value="${esc(k.serie)}"${gesperrt}></label>
          <label>Familie<input class="pb-input" data-k="familie" maxlength="160" list="pbFamilien" value="${esc(k.familie)}" placeholder="Element der Kostenberechnung"${gesperrt}></label>
          <label class="breit">Beschreibung<input class="pb-input" data-k="beschreibung" maxlength="600" value="${esc(k.beschreibung)}"${gesperrt}></label>`}
          ${imp.projekt?`<label>Code im Projekt<input class="pb-input" data-k="code" maxlength="8" value="${esc(k.code)}" pattern="[A-Za-z]{1,4}-[0-9]{1,3}" title="z. B. FE-01"${gesperrt}></label>`:''}
        </div>
      </div>
      <h3 class="pb-h3">Preis</h3>
      <div>${k.preise.length?k.preise.map((x,i)=>paketPreis(k,x,i,gesperrt)).join(''):'<p class="meta">'+(p.fremd?'Das Paket nennt den Preis nur in '+esc(p.fremd)+'.':'Das Paket nennt keinen Preis.')+'</p>'}</div>
      <details class="pb-import-teil"><summary>Technische Daten · ${k.merkmale.length}</summary>
        ${k.merkmale.length?'<div class="pb-merkmal-liste">'+k.merkmale.map((m,i)=>`<label class="pb-import-zeile"><input type="checkbox" data-merkmal="${i}"${k.merkmaleAn[i]?' checked':''}${gesperrt}>
          <span><b>${esc(m.feld)}</b>: ${esc(m.wert)}</span><span class="meta">${esc(quelleText(m.datei,m.seite))}</span>${ersetzt.has(IMP.falten(m.feld))?'<span class="chip chip-att">ersetzt «'+esc(ersetzt.get(IMP.falten(m.feld)))+'»</span>':''}</label>`).join('')+'</div>'+
          (ziel?'':'<label class="pb-check"><input type="checkbox" data-geprueft'+(k.geprueft?' checked':'')+gesperrt+'> Mit dem Datenblatt verglichen: als «geprüft» speichern</label>'):'<p class="meta">Keine technischen Angaben im Paket.</p>'}
        ${k.fehlend.length?'<p class="pb-fehlt">Nicht im Datenblatt: '+esc(k.fehlend.join(' · '))+'</p>':''}
      </details>
      <details class="pb-import-teil"${p.anderes?' open':''}><summary>Dokumente · ${k.dokumente.length}</summary><div data-dokumente>${importDokumente(k)}</div></details>
    </div></details>
  </article>`;
}
// Der Preis aus der Tabelle: Die Bibliothek führt netto; ohne Angabe entscheidet die Person, vorher hat er keinen Haken.
const quelleName=q=>{if(!/^https:\/\//.test(q||''))return esc(q||'');try{return '<a href="'+esc(q)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(q).hostname.replace(/^www\./,''))+'</a>'}catch{return esc(q)}};
function paketPreis(k,x,i,gesperrt){
  const id=esc(k.id)+'-'+i;
  // Ein Preis aus dem Datenblatt ist schon gelesen: Betrag, Einheit und Seite stehen fest.
  if(x.mwst===undefined)return `<div class="pb-import-zeile"><input type="checkbox" data-preis="${i}" aria-label="Preis übernehmen"${k.preiseAn[i]?' checked':''}${gesperrt}>
    <b class="num">${esc(geld(x.betrag))} €/${esc(x.einheit)}</b><span class="meta">${esc([x.stand?datum(x.stand):'',quelleText(x.datei,x.seite),x.bezug].filter(Boolean).join(' · '))}</span></div>`;
  return `<div class="pb-import-zeile"><input type="checkbox" data-preis="${i}" aria-label="Preis übernehmen"${k.preiseAn[i]?' checked':''}${gesperrt}>
    <b class="num">${esc(geld(x.betrag))} €</b>
    <label class="sr" for="pm-${id}">netto oder brutto</label><select id="pm-${id}" class="pb-input" data-preis-mwst="${i}"${gesperrt}>${x.mwst?'':'<option value="" selected>netto oder brutto?</option>'}
      <option value="netto"${x.mwst==='netto'?' selected':''}>netto</option><option value="brutto"${x.mwst==='brutto'?' selected':''}>brutto, ${PAK.MWST} % MwSt.</option></select>
    <label class="sr" for="pe-${id}">Einheit</label><select id="pe-${id}" class="pb-input" data-preis-einheit="${i}"${gesperrt}>${EINHEITEN.map(e=>'<option value="'+e+'"'+(e===x.einheit?' selected':'')+'>je '+e+'</option>').join('')}</select>
    ${x.mwst==='brutto'?'<span class="meta">= '+esc(geld(PAK.nettoVon(x.betrag,'brutto')))+' € netto</span>':''}
    <span class="meta">${[x.stand?esc(datum(x.stand)):'',quelleName(x.quelle),esc(x.bezug||'')].filter(Boolean).join(' · ')}</span></div>`;
}
// Eine Karte neu zeichnen, ohne dass aufgeklappte Teile zufallen oder das Feld seinen Fokus verliert.
function karteNeu(k){
  const alt=root.querySelector('[data-karte="'+k.id+'"]');if(!alt)return;
  const offen=[...alt.querySelectorAll('details')].map(d=>d.open),fokus=document.activeElement?.id;
  alt.outerHTML=importKarte(k);
  const neu=root.querySelector('[data-karte="'+k.id+'"]'),teile=[...neu.querySelectorAll('details')];
  if(teile.length===offen.length)teile.forEach((d,i)=>{d.open=offen[i]});
  if(fokus)neu.querySelector('#'+CSS.escape(fokus))?.focus();
}
function importDokumente(k){
  const gesperrt=k.ergebnis?.id?' disabled':'';
  if(!k.dokumente.length)return '<p class="meta">Keine Dokumente.</p>';
  return k.dokumente.map(di=>{const d=imp.dateien[di];return `<div class="pb-import-zeile">${k.dokAus?'<input type="checkbox" data-dok-mit="'+di+'" aria-label="Dokument mitnehmen"'+(k.dokAus.has(di)?'':' checked')+gesperrt+'>':''}<span><b>${esc(d?.name||'Datei')}</b>${d?.status==='fehler'?' <span class="meta">· nicht gelesen</span>':''}</span>
    <label class="sr" for="pd-${esc(k.id)}-${di}">Art</label><select id="pd-${esc(k.id)}-${di}" class="pb-input" data-dok-art="${di}"${gesperrt}>${Object.entries(DOKARTEN).filter(([a])=>a!=='bild')
      .map(([a,t])=>'<option value="'+a+'"'+(a===k.dokArt[di]?' selected':'')+'>'+esc(t)+'</option>').join('')}</select></div>`}).join('');
}
function importAenderung(ev){
  const el=ev.target,karteEl=el.closest?.('[data-karte]');if(!karteEl)return;
  const k=imp.karten.find(x=>x.id===karteEl.dataset.karte);if(!k||k.ergebnis?.id)return;
  if(el.dataset.geprueft!=null){k.geprueft=el.checked;return}
  if(el.dataset.dokMit!=null){const di=Number(el.dataset.dokMit);if(el.checked)k.dokAus.delete(di);else k.dokAus.add(di);return}
  if(el.dataset.k==='an'){
    k.an=el.checked;karteEl.classList.toggle('aus',!k.an);
    // Ohne Modell angehakt: Der Name fehlt noch, also gleich dorthin.
    if(k.paket){kopfNeu(k);if(k.an&&!k.name&&k.ziel==='neu'){karteEl.querySelector('details').open=true;karteEl.querySelector('[data-k="name"]').focus()}}
    aktionenNeu();return;
  }
  if(el.dataset.k==='ziel'){if(ev.type!=='change')return;k.ziel=el.value;if(k.paket)fotoVorwahl(k);karteNeu(k);return}
  if(el.dataset.k==='code'){k.code=el.value.trim().toUpperCase();k.codeAuto=false;return}
  if(el.dataset.k){
    k[el.dataset.k]=el.value;
    if(el.dataset.k==='hersteller'){const id=herstellerIdFuer(k.hersteller),f=id&&daten.hersteller.find(h=>h.id===id);
      const t=karteEl.querySelector('[data-k-firma]');if(t)t.textContent=f?'im Herstellerkatalog: '+f.firma:k.hersteller?(k.paket?'kommt neu in den Herstellerkatalog':'nicht im Herstellerkatalog'):''}
    if(el.dataset.k==='kategorie'&&imp.projekt&&k.codeAuto){
      const benutzt=new Set([...daten.verwendungen.filter(v=>v.projekt_id===imp.projekt&&v.code).map(v=>v.code),...imp.karten.filter(x=>x!==k).map(x=>x.code)]);
      k.code=IMP.naechsterFreierCode(KAT.get(k.kategorie)?.kurz||'SO',benutzt);const c=karteEl.querySelector('[data-k="code"]');if(c)c.value=k.code}
    // Nur der Kopf wird neu gezeichnet: Wer aus einem Feld ins nächste tippt, soll es noch vorfinden.
    if(k.paket)kopfNeu(k);
    return;
  }
  if(el.dataset.fotoMit!=null){const i=Number(el.dataset.fotoMit);if(el.checked)k.fotosAus.delete(i);else k.fotosAus.add(i);return}
  if(el.dataset.preisMwst!=null){if(ev.type!=='change')return;const i=Number(el.dataset.preisMwst);k.preise[i].mwst=el.value;k.preiseAn[i]=!!el.value;karteNeu(k);return}
  if(el.dataset.preisEinheit!=null){k.preise[Number(el.dataset.preisEinheit)].einheit=el.value;kopfNeu(k);return}
  if(el.dataset.merkmal!=null){k.merkmaleAn[Number(el.dataset.merkmal)]=el.checked;if(k.ziel!=='neu'&&ev.type==='change')karteNeu(k);return}
  if(el.dataset.preis!=null){k.preiseAn[Number(el.dataset.preis)]=el.checked;if(k.paket)kopfNeu(k);return}
  if(el.dataset.preisArt!=null){k.preisArt[Number(el.dataset.preisArt)]=el.value;return}
  if(el.dataset.dokArt!=null){k.dokArt[Number(el.dataset.dokArt)]=el.value}
}
function importKlick(ev){
  const b=ev.target.closest?.('[data-foto],[data-mwst]'),karteEl=b?.closest('[data-karte]');if(!b||!karteEl)return;
  const k=imp.karten.find(x=>x.id===karteEl.dataset.karte);if(!k||k.ergebnis?.id)return;
  if(b.dataset.mwst){const i=Number(b.dataset.preisNr);k.preise[i].mwst=b.dataset.mwst;k.preiseAn[i]=true;karteNeu(k);return}
  k.foto=Number(b.dataset.foto);karteNeu(k);
}
function aktionenNeu(){
  const an=imp.karten.filter(k=>k.an&&!k.ergebnis?.id).length,b=root.querySelector('[data-import-speichern]');
  if(b){b.textContent=an===1?'1 Karte übernehmen':an+' Karten übernehmen';b.disabled=!an}
}
// ---------- Übernehmen ----------
const importUebernehmen=()=>wach(karteUmKarte);
async function karteUmKarte(){
  const knopf=root.querySelector('[data-import-speichern]');if(!knopf||knopf.disabled)return;knopf.disabled=true;imp.speichert=true;
  const liste=imp.karten.filter(k=>k.an&&!k.ergebnis?.id);
  for(const k of liste){
    k.ergebnis=null;
    if(k.ziel==='neu'&&!String(k.name||'').trim()){k.ergebnis={fehler:'Bitte einen Namen angeben.'};continue}
    if(k.ziel==='neu'&&!KAT.has(k.kategorie)){k.ergebnis={fehler:'Bitte eine Kategorie wählen.'};continue}
    if(imp.projekt&&k.code&&!/^[A-Z]{1,4}-\d{1,3}$/.test(k.code)){k.ergebnis={fehler:'Code wie FE-01.'};continue}
  }
  let gut=0,i=0,firmen='';
  // Zuerst die Hersteller: Danach hängt jedes Produkt an seiner Firma und zeigt ihren Kontakt.
  if(imp.paket)firmen=await firmenSpeichern(liste.filter(k=>!k.ergebnis?.fehler));
  for(const k of liste){
    i++;if(k.ergebnis?.fehler)continue;
    meldung('Speichert '+i+' von '+liste.length+': «'+(zielEintrag(k)?.name||k.name)+'» …','info');
    try{const e=await karteSpeichern(k);k.ergebnis={id:e.id,name:e.name};gut++}
    catch(e){console.error('Übernehmen',e);k.ergebnis={fehler:e?.message||String(e)}}
  }
  imp.speichert=false;renderImport();
  const offen=imp.karten.filter(k=>k.an&&!k.ergebnis?.id).length;
  meldung(gut?(gut===1?'1 Karte übernommen.':gut+' Karten übernommen.')+firmen+(offen?' '+offen+' nicht: siehe die markierten Karten.':''):
    'Nichts übernommen: siehe die markierten Karten.',offen?'warn':'info');
  window.scrollTo({top:0,behavior:'smooth'});
}
// Neue Firmen kommen in den Herstellerkatalog, vorhandene bekommen nur, was ihnen fehlt. Klappt eine nicht, kommen die Produkte trotzdem.
async function firmenSpeichern(karten){
  let neu=0,mehr=0;const nicht=[];
  for(const f of imp.paket.firmen){
    const ihre=karten.filter(k=>k.ziel==='neu'?IMP.firmaZu(imp.paket.firmen,k.hersteller)===f:f.nrn.includes(k.paket.nr));
    if(!f.an||f.fertig||!ihre.length)continue;
    const felder=Object.fromEntries(f.ergaenzt.map(([k,,w])=>[k,w])),kategorien=[...new Set(ihre.map(k=>zielEintrag(k)?.kategorie||k.kategorie).filter(k=>KAT.has(k)))];
    const alt=f.id?daten.hersteller.find(h=>h.id===f.id):null;
    const anfrage=alt?sb.from('office_hersteller').update({...felder,kategorien:[...new Set([...(alt.kategorien||[]),...kategorien])]}).eq('id',alt.id).select('*').single():
      sb.from('office_hersteller').insert({firma:f.firma.slice(0,200),typ:'hersteller',kategorien,...felder}).select('*').single();
    const {data,error}=await anfrage;
    if(error||!data){console.warn('Hersteller',error);nicht.push(f.firma);continue}
    if(alt){Object.assign(alt,data);mehr++}else{daten.hersteller.push(data);neu++}
    f.id=data.id;f.fertig=alt?'ergänzt':'angelegt';
  }
  const n=(x,eins,viele)=>x?' '+(x===1?'1 Hersteller '+eins:x+' Hersteller '+viele)+'.':'';
  return n(neu,'neu im Katalog','neu im Katalog')+n(mehr,'ergänzt','ergänzt')+(nicht.length?' Nicht im Katalog: '+nicht.join(', ')+'.':'');
}
// Ein Foto des Pakets, wie es die Bibliothek braucht: Druckdaten mit 6 000 Punkten werden kleiner, kleine Fotos bleiben, wie sie sind.
async function paketFoto(foto){
  const d=imp.dateien[foto.datei];
  try{const b=await createImageBitmap(d.file),gross=Math.max(b.width,b.height)>FOTO_KANTE;b.close?.();return gross||d.file.size>FOTO_BYTES?await alsJpeg(d.file,{name:d.name}):d.file}
  catch{return d.file}
}
// Dieselbe Datei beim selben Eintrag: Wer ein Paket zweimal hochlädt, bekommt nichts doppelt.
const schonDa=(produktId,datei)=>daten.dokumente.find(x=>x.produkt_id===produktId&&x.size_bytes===datei.size&&x.name===String(datei.name||'').slice(0,200));
const preisDa=x=>daten.preise.some(y=>y.produkt_id===x.produkt_id&&y.art===x.art&&Number(y.betrag)===Number(x.betrag)&&y.einheit===x.einheit&&(y.stand||null)===(x.stand||null)&&(y.projekt_id||null)===(x.projekt_id||null));
async function karteSpeichern(k){
  // Bricht die Verbindung mitten in einer Karte ab, macht der zweite Versuch dort weiter: kein Eintrag und keine Datei doppelt.
  const stand=k.stand||(k.stand={eintrag:null,doks:{},preise:false,fotos:new Set()});
  let eintrag=stand.eintrag||zielEintrag(k);
  const merkmale=k.merkmale.filter((m,i)=>k.merkmaleAn[i]),wieder=!!stand.eintrag;
  const angaben=()=>({kategorie:k.kategorie,name:String(k.name).trim().slice(0,200),hersteller:String(k.hersteller||'').trim().slice(0,160)||null,hersteller_id:herstellerIdFuer(k.hersteller),
    serie:String(k.serie||'').trim().slice(0,160)||null,familie:String(k.familie||'').trim().slice(0,160)||null,beschreibung:String(k.beschreibung||'').trim().slice(0,4000)||null});
  if(!eintrag){
    const fehlend=k.fehlend.filter(f=>!merkmale.some(m=>IMP.falten(m.feld)===IMP.falten(f)));
    const {data,error}=await sb.from('office_produkte').insert({typ:'produkt',...angaben(),
      farbe:/^#[0-9a-f]{6}$/i.test(k.farbe||'')?k.farbe:null,merkmale:[],fehlend:fehlend.slice(0,20),
      ...(k.paket?.seite?{quelle_url:k.paket.seite}:{}),status:k.paket&&!k.geprueft?'entwurf':'geprueft'}).select('*').single();
    if(error)throw error;
    eintrag=stand.eintrag=data;daten.produkte.unshift(data);
  }
  // Dokumente: jede Unterlage der Karte an den Eintrag (eine Unterlage für mehrere Produkte liegt bei jedem).
  const dokId=stand.doks;
  for(const di of k.dokumente){
    const d=imp.dateien[di];if(!d||dokId[di]||k.dokAus?.has(di))continue;
    const liegt=schonDa(eintrag.id,d.file);if(liegt){dokId[di]=liegt.id;continue}
    const dok=await speichereDokument(eintrag.id,d.file,k.dokArt[di]||'sonstiges',d.ergebnis?.seiten||d.seiten||null,d.status==='gelesen');
    daten.dokumente.unshift(dok);dokId[di]=dok.id;
  }
  // Angaben mit dem Dokument, aus dem sie stammen; in einen vorhandenen Eintrag gemischt (gleicher Name ersetzt).
  const neu=merkmale.map(m=>({feld:String(m.feld).slice(0,60),wert:String(m.wert).slice(0,200),seite:m.seite||null,dokument_id:m.seite&&dokId[m.datei]?dokId[m.datei]:null}));
  const link=k.paket?.seite&&!eintrag.quelle_url?{quelle_url:k.paket.seite}:{};
  if(neu.length||wieder||zielEintrag(k)){
    const liste=zielEintrag(k)?IMP.merkmaleMischen(eintrag.merkmale,neu).liste:neu.slice(0,40);
    const felder=new Set(liste.map(m=>IMP.falten(m.feld)));
    const fehlend=[...new Set([...(eintrag.fehlend||[]),...(zielEintrag(k)?k.fehlend:[])])].filter(f=>!felder.has(IMP.falten(f))).slice(0,20);
    const {data,error}=await sb.from('office_produkte').update({merkmale:liste,fehlend,...link,...(eintrag.archiviert?{archiviert:false}:{}),...(wieder?angaben():{})}).eq('id',eintrag.id).select('*').single();
    if(error)throw error;
    eintrag=data;daten.produkte=daten.produkte.map(p=>p.id===data.id?data:p);
  }
  const preise=stand.preise?[]:k.preise.map((x,i)=>({x,i})).filter(({x,i})=>k.preiseAn[i]&&x.mwst!=='').map(({x,i})=>x.mwst!==undefined?{produkt_id:eintrag.id,art:'listenpreis_material',
    betrag:PAK.nettoVon(x.betrag,x.mwst),einheit:x.einheit,stand:x.stand||null,quelle:String(x.quelle||'Paket').slice(0,300),
    kommentar:[x.bezug,x.mwst==='brutto'?'aus '+geld(x.betrag)+' € mit '+PAK.MWST+' % MwSt. gerechnet':''].filter(Boolean).join('; ').slice(0,1000)||null}:({produkt_id:eintrag.id,art:k.preisArt[i]||x.art,betrag:x.betrag,
    einheit:x.einheit,stand:x.stand||null,seite:x.seite||null,dokument_id:dokId[x.datei]||null,quelle:String(imp.dateien[x.datei]?.name||'Unterlage').slice(0,300),
    kommentar:x.bezug?String(x.bezug).slice(0,1000):null,projekt_id:k.preisArt[i]!=='listenpreis_material'&&imp.projekt?imp.projekt:null}));
  const neuePreise=preise.filter(x=>!preisDa(x));
  if(neuePreise.length){
    const {data,error}=await sb.from('office_produkt_preise').insert(neuePreise).select('*');
    if(error)throw error;
    daten.preise.unshift(...(data||[]));
  }
  stand.preise=true;
  const foto=k.fotos[k.foto];
  if(foto&&k.paket?.fotos){
    // Das zuletzt gespeicherte Foto steht in der Bibliothek vorn: zuerst die anderen, dann das gewählte.
    const mit=k.fotos.map((_,i)=>i).filter(i=>i!==k.foto).concat(k.foto).filter(i=>!k.fotosAus.has(i)&&!stand.fotos.has(i));
    for(const i of mit){
      const datei=await paketFoto(k.fotos[i]);
      if(!schonDa(eintrag.id,datei))daten.dokumente.unshift(await speichereDokument(eintrag.id,datei,'bild',null,false));
      stand.fotos.add(i);
    }
    bilder.delete(eintrag.id);
  }else if(foto&&!stand.fotos.has(k.foto)){
    const name=foto.eigen?imp.dateien[foto.datei]?.name||'Foto.jpg':'Foto · '+String(imp.dateien[foto.datei]?.name||'Unterlage').replace(/\.pdf$/i,'')+' S. '+foto.seite+'.jpg';
    const datei=foto.eigen?foto.blob:new File([foto.blob],dateiname(name),{type:'image/jpeg'});
    const dok=await speichereDokument(eintrag.id,datei,'bild',null,false);
    daten.dokumente.unshift(dok);bilder.delete(eintrag.id);stand.fotos.add(k.foto);
  }
  if(imp.projekt&&!daten.verwendungen.some(v=>v.produkt_id===eintrag.id&&v.projekt_id===imp.projekt)){
    let code=k.code||null;
    for(let versuch=0;versuch<2;versuch++){
      const {data,error}=await sb.from('office_produkt_verwendungen').insert({produkt_id:eintrag.id,projekt_id:imp.projekt,code}).select('*').single();
      if(!error){daten.verwendungen.unshift(data);break}
      if(error.code!=='23505'||versuch)throw Error('Im Projekt nicht ausgewählt: '+(error.code==='23505'?'den Code gibt es schon.':error.message));
      const benutzt=new Set(daten.verwendungen.filter(v=>v.projekt_id===imp.projekt&&v.code).map(v=>v.code));benutzt.add(code);
      code=IMP.naechsterFreierCode(KAT.get(eintrag.kategorie)?.kurz||'SO',benutzt);
    }
  }
  return eintrag;
}

// ---------- Von Hand anlegen und bearbeiten ----------
function zeigeFormular(e){
  const familien=[...new Set(daten.produkte.map(x=>x.familie).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
  const m=(e?.merkmale||[]).filter(x=>x&&x.feld);
  root.innerHTML=`<div class="pb-wrap">
    <a class="pb-back" href="${e?'./produktbibliothek.html?id='+esc(e.id):'./produktbibliothek.html'}">‹ ${e?esc(e.name):'Produktbibliothek'}</a>
    <header class="pb-head"><div class="pb-head-text"><p class="kicker">Produktbibliothek</p><h1>${e?'Eintrag bearbeiten':'Von Hand anlegen'}</h1>
      <p class="pb-intro">${e?'Änderungen gelten für die ganze Bibliothek.':'Für ein Produkt ohne Datenblatt oder eine Leistung ohne Produkt, etwa einen Heizestrich.'}</p></div></header>
    <div class="pb-banner" data-meldung hidden></div>
    <form class="card pb-box" id="pbFormular">
      <div class="pb-felder">
        <label>Typ<select name="typ" class="pb-input"><option value="produkt"${e?.typ!=='leistung'?' selected':''}>Produkt</option><option value="leistung"${e?.typ==='leistung'?' selected':''}>Leistung, kein Produkt</option></select></label>
        <label>Kategorie<select name="kategorie" class="pb-input">${KATEGORIEN.map(([k,,eins])=>'<option value="'+k+'"'+(k===(e?.kategorie||'bodenbelag')?' selected':'')+'>'+esc(eins)+'</option>').join('')}</select></label>
        <label class="breit">Name<input name="name" class="pb-input" required maxlength="200" value="${esc(e?.name||'')}"></label>
        <label>Hersteller<input name="hersteller" class="pb-input" maxlength="160" list="pbFirmen" value="${esc(e?.hersteller||firmaVon(e)?.firma||'')}"></label>
        <label>Serie<input name="serie" class="pb-input" maxlength="160" value="${esc(e?.serie||'')}"></label>
        <label class="breit">Familie (Element der Kostenberechnung)<input name="familie" class="pb-input" maxlength="160" list="pbFamilien" value="${esc(e?.familie||'')}"></label>
        <label class="breit">Beschreibung<input name="beschreibung" class="pb-input" maxlength="4000" value="${esc(e?.beschreibung||'')}"></label>
        <label class="breit">Link zur Herstellerseite<input name="quelle_url" class="pb-input" type="url" maxlength="600" pattern="https://.*" value="${esc(e?.quelle_url||'')}" placeholder="https://…"></label>
        <label>Farbe der Karte<input name="farbe" type="color" class="pb-input pb-farbe" value="${esc(e?.farbe||'#d9d3c5')}"></label>
        <label>Status<select name="status" class="pb-input"><option value="entwurf"${e?.status!=='geprueft'?' selected':''}>Entwurf</option><option value="geprueft"${e?.status==='geprueft'?' selected':''}>geprüft</option></select></label>
        <label class="pb-check"><input type="checkbox" name="bestand"${e?.bestand?' checked':''}> Leistung im Bestand</label>
      </div>
      <datalist id="pbFamilien">${familien.map(f=>'<option value="'+esc(f)+'"></option>').join('')}</datalist>
      <datalist id="pbFirmen">${daten.hersteller.filter(h=>!h.archiviert).map(h=>'<option value="'+esc(h.firma)+'"></option>').join('')}</datalist>
      <h2 class="pb-h2">Technische Daten</h2>
      <div class="pb-merkmal-liste">${(m.length?m:[{feld:'',wert:'',seite:null}]).map((x,i)=>merkmalZeile(x,i,false)).join('')}</div>
      <button type="button" class="btn btn-quiet" data-merkmal-neu>Angabe hinzufügen</button>
      <div class="pb-actions"><button type="submit" class="btn btn-primary">Speichern</button>
        <a class="btn" href="${e?'./produktbibliothek.html?id='+esc(e.id):'./produktbibliothek.html'}">Abbrechen</a></div>
    </form>
  </div>`;
  const form=root.querySelector('#pbFormular');
  root.querySelector('[data-merkmal-neu]').addEventListener('click',()=>{const l=root.querySelector('.pb-merkmal-liste');l.insertAdjacentHTML('beforeend',merkmalZeile({feld:'',wert:'',seite:null},l.children.length,false))});
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();
    const f=new FormData(form),knopf=form.querySelector('[type="submit"]');knopf.disabled=true;
    const merkmale=[],gesehen=new Set(),alt=new Map((e?.merkmale||[]).map(x=>[String(x.feld).toLowerCase(),x]));
    for(let i=0;f.has('mk_feld_'+i);i++){
      if(!f.get('mk_an_'+i))continue;
      const feld=String(f.get('mk_feld_'+i)||'').trim().slice(0,60),wert=String(f.get('mk_wert_'+i)||'').trim().slice(0,200),seite=Number(f.get('mk_seite_'+i));
      if(!feld||!wert||gesehen.has(feld.toLowerCase()))continue;
      gesehen.add(feld.toLowerCase());
      merkmale.push({feld,wert,seite:Number.isInteger(seite)&&seite>=1&&seite<=2000?seite:null,dokument_id:alt.get(feld.toLowerCase())?.dokument_id||null});
    }
    const url=String(f.get('quelle_url')||'').trim();
    const zeile={typ:f.get('typ'),kategorie:f.get('kategorie'),name:String(f.get('name')||'').trim().slice(0,200),
      hersteller:String(f.get('hersteller')||'').trim()||null,hersteller_id:herstellerIdBeim(f.get('hersteller'),e),serie:String(f.get('serie')||'').trim()||null,familie:String(f.get('familie')||'').trim()||null,
      beschreibung:String(f.get('beschreibung')||'').trim()||null,quelle_url:/^https:\/\//.test(url)?url:null,
      farbe:/^#[0-9a-f]{6}$/i.test(String(f.get('farbe')||''))?String(f.get('farbe')):null,status:f.get('status'),bestand:!!f.get('bestand'),merkmale,
      fehlend:(e?.fehlend||[]).filter(x=>!gesehen.has(String(x).toLowerCase()))};
    const q=e?sb.from('office_produkte').update(zeile).eq('id',e.id):sb.from('office_produkte').insert(zeile);
    const {data,error}=await q.select('*').single();
    if(error){knopf.disabled=false;meldung('Nicht gespeichert: '+error.message,'warn');return}
    location.href=mitProjekt('./produktbibliothek.html?id='+encodeURIComponent(data.id));
  });
}

const ICON_HOCH='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V2.5M4.5 6 8 2.5 11.5 6M2.5 11.5v2h11v-2"/></svg>';
window.TBA_PRODUKTBIBLIOTHEK={preisBild,uebernommen,quellenZahl,dezimal,naechsterCode};
void start();
})();
