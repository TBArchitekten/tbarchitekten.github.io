/* TBA Office · Skizzenbuch, der Tisch (23.12.2026, Claude): eine offene Skizze und was darum herum liegt: Stifte, Farben, Transparentpapier,
   Unterlagen, Maßstab, Auswahl. Zeichnen: skizzen-tafel.js; Sichern: skizzen-speicher.js; Unterlagen: skizzen-unterlage.js und
   skizzen-auswahl.js; Bild, PDF, Teilen: skizzen-ausgabe.js. window.TBA_SKIZZE_TISCH.oeffne({ort,sb,ich,name,skizze,projekt,zurueck}). */
(()=>{
'use strict';
const K=window.TBA_SKIZZE_KERN,M=window.TBA_SKIZZE_MALEN,L=window.TBA_SKIZZE_LEISTE,S=window.TBA_SKIZZE_SCHABLONEN,U=window.TBA_SKIZZE_UNTERLAGE,V=window.TBA_SKIZZE_SPEICHER,TF=window.TBA_SKIZZE_TAFEL,R=window.TBA_SKIZZE_RAUM,GR=window.TBA_SKIZZE_GRUNDRISS,SC=window.TBA_SKIZZE_SCHRIFT,H=window.TBA_SKIZZE_HILFEN,SP=window.TBA_SKIZZE_SPIEGEL;
const s=v=>v===undefined||v===null?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
const merker={lies(k,sonst){try{const v=JSON.parse(localStorage.getItem('tba-skizze-'+k));return v??sonst}catch{return sonst}},schreib(k,v){try{localStorage.setItem('tba-skizze-'+k,JSON.stringify(v))}catch{}}};
const svg=p=>'<svg viewBox="0 0 24 24" class="sz-i" aria-hidden="true" focusable="false">'+p+'</svg>';
const I={
  zurueck:svg('<path d="M15 5l-7 7 7 7"/>'),mikro:svg('<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>'),senden:svg('<path d="M12 19V5.5M6 11.5l6-6 6 6"/>'),undo:svg('<path d="M8.5 13.5L4 9l4.5-4.5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),redo:svg('<path d="M15.5 13.5L20 9l-4.5-4.5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
  bild:svg('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3.5 16.5l5-5 4.5 4.5 2.5-2.5 5 5"/><circle cx="15.5" cy="9" r="1.4"/>'),blaetter:svg('<path d="M12 3.5l9 4.8-9 4.8-9-4.8z"/><path d="M3 12.2l9 4.8 9-4.8"/><path d="M3 16l9 4.8 9-4.8"/>'),
  massstab:svg('<path d="M2.5 8h19v8h-19z"/><path d="M6.5 8v3M10.2 8v4.5M13.9 8v3M17.6 8v4.5"/>'),mehr:svg('<circle cx="5" cy="12" r="1.5" class="voll"/><circle cx="12" cy="12" r="1.5" class="voll"/><circle cx="19" cy="12" r="1.5" class="voll"/>'),
  lasso:svg('<ellipse cx="12.5" cy="9.5" rx="8.5" ry="6" stroke-dasharray="3.4 2.7"/><path d="M6.3 13.8c-2 1.4-1.7 3.7.4 4 1.7.2 2.6 1.2 2 2.9"/>'),form:svg('<rect x="3" y="11.5" width="9.5" height="9.5" rx=".8"/><circle cx="15.8" cy="8" r="5"/>'),
  text:svg('<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>'),bau:svg('<path d="M4 8.200l8-4.500 8 4.500v8.600l-8 4.500-8-4.500z"/><path d="M4 8.200l8 4.500 8-4.500M12 12.700v8.600"/>'),marke:svg('<path d="M12 20.5c-1.2-3.6-6-6.4-6-10.8a6 6 0 0 1 12 0c0 4.400-4.800 7.200-6 10.800z"/><circle cx="12" cy="9.700" r="2"/>'),schablone:svg('<path d="M4.500 20V5.500"/><path d="M4.500 5.500A14.500 14.500 0 0 1 19 20"/><path d="M2.500 20h4M17 20h4.500"/>'),radierer:svg('<path d="M9 19.500l-4.700-4.700a1.600 1.600 0 0 1 0-2.200l8.300-8.300a1.600 1.600 0 0 1 2.200 0l5 5a1.600 1.600 0 0 1 0 2.200L11.500 19.500z"/><path d="M8.300 8.700l7 7M9 19.500h11"/>'),links:svg('<path d="M14.500 6l-6 6 6 6"/>'),rechts:svg('<path d="M9.500 6l6 6-6 6"/>'),pipette:svg('<path d="M4 20l1-3.500 8.500-8.500 2.500 2.500L7.500 19z"/><path d="M12.500 7l4.500 4.500M15 9.500l3.200-3.200a1.800 1.800 0 0 0-2.500-2.500L12.500 7"/>'),kahl:svg('<path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/>'),
  brief:svg('<path d="M20.5 4L3.500 10.500l6.500 3 3 6.500z"/><path d="M20.5 4L10 13.500"/>'),linie:svg('<path d="M4.5 19.5l15-15"/>'),pfeil:svg('<path d="M4.5 19.5l15-15M10.5 4.5h9v9"/>'),mass:svg('<path d="M2 12h20M5 7.5v9M19 7.5v9M3 14l4-4M17 14l4-4"/>'),rechteck:svg('<rect x="3.5" y="6" width="17" height="12" rx=".6"/>'),kreis:svg('<circle cx="12" cy="12" r="8"/>'),flaeche:svg('<path d="M4 8l9-4 7.5 7-4 9H5.5z"/><path d="M8 19.5L15.5 6.5M13 19.7l5.6-9.7M4.7 14l4.5-8"/>'),fuellen:svg('<path d="M4 20.500V4h16v16.500z"/><path d="M4 11l7-7M4 18L18 4M8 20.500L20 8.500M15 20.500l5-5"/>'),spiegeln:svg('<path d="M12 3.500v2.500M12 9v2.500M12 14.500V17M12 20v1"/><path d="M9 7v11H3.500zM15 7v11h5.500z"/>'),
  auge:svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),zu:svg('<path d="M4 4l16 16M9.5 5.9A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.8 3.5M6.2 7.5A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9"/>'),
  schloss:svg('<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),offen:svg('<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>'),
  plus:svg('<path d="M12 5v14M5 12h14"/>'),suche:svg('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),weg:svg('<path d="M4 6.5h16M9.5 6V4h5v2M6.5 6.5l1 14h9l1-14M10.2 10.5v6M13.8 10.5v6"/>'),kopie:svg('<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>'),
  vorn:svg('<rect x="8" y="8" width="8" height="8" rx="1.2" class="voll"/><path d="M4 13V5a1 1 0 0 1 1-1h8M20 11v8a1 1 0 0 1-1 1h-8"/>'),hinten:svg('<rect x="8" y="8" width="8" height="8" rx="1.2"/><path d="M4 12V5a1 1 0 0 1 1-1h7v4M20 12v7a1 1 0 0 1-1 1h-7v-4" class="voll"/>'),dreh:svg('<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4.5V11h-6.5"/>'),
  auf:svg('<path d="M6 15l6-6 6 6"/>'),ab:svg('<path d="M6 9l6 6 6-6"/>'),stift:svg('<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/>'),haken:svg('<path d="M5 12.5l4.5 4.5L19 7"/>'),farbe:svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/>')
};
const FARBEN=['tinte','graphit','grau4','grau3','grau2','weiss','rot','orange','gelb','sand','braun','oliv','gruen','himmel','blau','violett','rosa','grau1'];
const FARBNAME={tinte:'Tinte',graphit:'Graphit',grau1:'Grau 1',grau2:'Grau 2',grau3:'Grau 3',grau4:'Grau 4',weiss:'Weiß',rot:'Rot',orange:'Orange',gelb:'Gelb',sand:'Sand',braun:'Braun',oliv:'Oliv',gruen:'Grün',himmel:'Himmelblau',blau:'Blau',violett:'Violett',rosa:'Rosa'};
const PAPIERE=[['blanko','Blanko'],['punkte','Punkte'],['karo','Karo'],['linien','Linien'],['milli','Millimeter'],['iso','Isometrie'],['flucht','Perspektive']],TOENE=[['weiss','Weiß'],['creme','Creme'],['grau','Grau'],['pause','Transparent'],['schwarz','Schwarz']];
const MASSSTAEBE=[1,5,10,20,50,100,200,500,1000,2000,5000],FORMEN=[['linie','Linie'],['pfeil','Pfeil'],['mass','Maß'],['rechteck','Rechteck'],['kreis','Kreis'],['flaeche','Fläche'],['fuellen','Füllen']];
const WERKZEUGE=[['lasso','Auswählen'],['form','Linien und Formen'],['bau','Bauen'],['text','Text'],['schablone','Schablonen'],['marke','Marke']];
const VORGABE={werkzeug:'feder',fest:false,finger:null,form:'linie',radierer:{g:9,ganz:false},schnell:['tinte','grau3','rot','blau','oliv','sand'],stifte:{form:{c:'tinte',g:.5},text:{c:'tinte',g:4},schablone:{c:'tinte',g:.25}},bau:{g:0,dach:'auto'}};
const dual=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2}),mz=K.massstabText; // Maßstäbe schreibt man ohne Tausenderpunkt: 1:1000
const uhrzeit=t=>new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});

/* Zum Zeichnen gehört das ganze Fenster: Liegt die Seite in der App, wächst ihr Rahmen über Seitenleiste und Kopf und danach wieder zurück. */
const ganz={vorher:null,setz(ja){
  if(window.self===window.top)return;let f=null;try{f=window.frameElement}catch{}if(!f)return;
  if(ja){if(this.vorher!==null)return;this.vorher=f.getAttribute('style')||'';f.style.cssText+=';position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147483000!important;background:var(--m-paper)';
    try{const D=f.ownerDocument,p=D.createElement('div');p.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';D.body.append(p);const c=D.defaultView.getComputedStyle(p),e=document.documentElement.style;for(const [a,b] of [['oben','Top'],['rechts','Right'],['unten','Bottom'],['links','Left']])e.setProperty('--rand-'+a,c['padding'+b]);p.remove()}catch{}
  }else if(this.vorher!==null){f.setAttribute('style',this.vorher);this.vorher=null;for(const a of ['oben','rechts','unten','links'])document.documentElement.style.removeProperty('--rand-'+a)}
}};
/* mitBild: beim Schließen entsteht das Bild der Skizze (für die Leitidee). marke, stelle: wohin es beim Öffnen geht. zurueck({skizze,leer,geaendert,
   stand,schrift,bild}); schrift: fertig, wenn auch die Handschrift gelesen ist. */
async function oeffne({ort,sb,ich,name='',skizze,projekt=null,zurueck=()=>{},neu=null,mitBild=false,marke='',stelle=null}){
  ganz.setz(true);document.documentElement.classList.add('sz-offen');
  const h=el(`<section class="sz-tisch" aria-label="Skizze">
    <div class="sz-flaeche" data-flaeche></div>
    <header class="sz-oben">
      <div class="sz-gruppe"><button type="button" data-zurueck aria-label="Zurück zum Skizzenbuch">${I.zurueck}</button><button type="button" class="sz-titel" data-titel title="Umbenennen"></button><span class="sz-stand" data-stand role="status"></span></div>
      <div class="sz-gruppe sz-dabei" data-dabei hidden></div>
      <div class="sz-gruppe sz-schritte"><button type="button" data-undo aria-label="Rückgängig" disabled>${I.undo}</button><button type="button" data-redo aria-label="Wiederholen" disabled>${I.redo}</button></div>
      <div class="sz-gruppe"><button type="button" data-unterlage aria-label="Unterlage: Foto, Bild oder Plan" aria-expanded="false">${I.bild}</button><button type="button" data-blaetter aria-label="Blätter und Unterlagen" aria-expanded="false">${I.blaetter}<b data-blattzahl hidden></b></button><button type="button" class="sz-mass" data-massstab aria-label="Maßstab" aria-expanded="false">${I.massstab}<span data-masszahl></span></button><button type="button" class="sz-drei" data-raum aria-label="Im Raum zeigen" title="Im Raum zeigen" aria-pressed="false" hidden>3D</button><button type="button" data-mehr aria-label="Mehr" aria-expanded="false">${I.mehr}</button></div>
    </header>
    <div class="sz-auswahl" data-auswahl role="toolbar" aria-label="Auswahl" hidden></div>
    <div class="sz-dock" role="toolbar" aria-label="Stifte und Werkzeuge" data-rollt><div class="sz-stifte" data-stifte></div>
      <div class="sz-hand">${[['radierer','Radierer'],...WERKZEUGE].map(([k,n])=>`<button type="button" data-stift="${k}" aria-label="${n}" title="${n}" aria-pressed="false">${I[k]}</button>`).join('')}<button type="button" class="sz-weitere" data-weitere aria-label="Weitere Werkzeuge" aria-expanded="false">${I.plus}</button></div>
      <div class="sz-farben" data-farben></div></div>
    <button type="button" class="sz-zurueckholen" data-kahl aria-label="Werkzeuge zeigen">${I.auf}</button>
    <div class="sz-lupe" data-rollt><button type="button" data-kleiner aria-label="Kleiner">−</button><button type="button" data-zoom aria-label="Alles zeigen"></button><button type="button" data-groesser aria-label="Größer">+</button></div>
    <div class="sz-meldung" data-meldung role="status" hidden></div>
    <div class="sz-fassung" data-fassung role="status" hidden></div>
    <input type="file" data-datei accept="image/*,.heic,.heif,application/pdf,.pdf" multiple hidden>
  </section>`);
  ort.append(h);
  const $=q=>h.querySelector(q),$$=q=>[...h.querySelectorAll(q)],flaeche=$('[data-flaeche]');
  const z=(()=>{const g=merker.lies('stifte',{});return {...VORGABE,...g,bau:{...VORGABE.bau,...g.bau},radierer:{...VORGABE.radierer,...g.radierer},stifte:{...JSON.parse(JSON.stringify(g.stifte||{})),...Object.fromEntries(Object.entries(VORGABE.stifte).map(([k,v])=>[k,{...v,...g.stifte?.[k]}]))},schnell:Array.isArray(g.schnell)&&g.schnell.length===6?g.schnell:[...VORGABE.schnell]}})();L.ordne(z);
  /* Der Satz Stifte gehört zur Person und liegt deshalb auch im Office (office_einstellungen): Was am iPad eingestellt ist, liegt am Rechner bereit.
     'satz' auf dem Gerät: {stand: Zeit der Datenbank, die hier bekannt ist; offen: noch nicht im Office; zeit}. */
  const SATZ='skizzen_stifte',GRUNDSATZ=JSON.stringify(L.satz(L.ordne(JSON.parse(JSON.stringify(VORGABE)))));let satzDa=JSON.stringify(L.satz(z)),satzUhr=0,satzBereit=false;
  function sichere(){merker.schreib('stifte',z);const j=JSON.stringify(L.satz(z));if(j===satzDa)return;satzDa=j;merker.schreib('satz',{...merker.lies('satz',null),offen:true,zeit:Date.now()});clearTimeout(satzUhr);satzUhr=setTimeout(()=>void sendeSatz(),2500)}
  async function sendeSatz(){clearTimeout(satzUhr);if(!satzBereit||!merker.lies('satz',null)?.offen)return;const j=satzDa;try{const r=await V.merkeEinstellung(sb,ich,SATZ,JSON.parse(j));merker.schreib('satz',{stand:r.updated_at,offen:j!==satzDa,zeit:Date.now()})}catch(e){console.warn('Stifte sichern',e)}}
  async function holeSatz(){
    const da=satzDa,m=merker.lies('satz',null);let f;try{f=await V.einstellung(sb,ich,SATZ)}catch(e){console.warn('Stifte holen',e);return}satzBereit=true;
    if(!f){if(satzDa!==GRUNDSATZ){merker.schreib('satz',{offen:true,zeit:Date.now()});await sendeSatz()}return}
    if(m?.stand===f.updated_at||m?.offen&&m.zeit>Date.parse(f.updated_at)&&satzDa===da)return void sendeSatz();
    // Wer in der Zwischenzeit schon an einem Stift gedreht hat, behält genau das.
    const eigene=JSON.parse(da),jetzt=L.satz(z),anders=(a,b)=>JSON.stringify(a)!==JSON.stringify(b),hier=satzDa!==da,w={...f.wert,stifte:{...f.wert?.stifte}};for(const [k,x] of Object.entries(jetzt.stifte))if(anders(x,eigene.stifte[k]))w.stifte[k]=x;for(const k of Object.keys(jetzt))if(k!=='stifte'&&anders(jetzt[k],eigene[k]))w[k]=jetzt[k];
    if(!L.nimm(z,w))return;zuletzt=stift=L.istStift(z,z.werkzeug)?z.werkzeug:z.reihe[0];satzDa=JSON.stringify(L.satz(z));merker.schreib('satz',{stand:f.updated_at,offen:hier,zeit:Date.now()});if(!zuGemacht)setzeGeraet();if(hier)void sendeSatz();
    // Dieses Gerät hatte schon seinen eigenen Satz und kennt den gemeinsamen noch nicht: Er lässt sich mit einem Tippen zurückholen und gilt dann überall.
    if(!m&&!hier&&da!==GRUNDSATZ&&da!==satzDa)return ()=>melde('Hier liegen jetzt die Stifte von Ihrem anderen Gerät.',{rueck:()=>{L.nimm(z,eigene);setzeGeraet()},ms:9000});
  }
  const grob=matchMedia('(pointer:coarse)').matches,grundzoom=grob?5.2:4;let zuletzt=L.istStift(z,z.werkzeug)?z.werkzeug:z.reihe[0],stift=zuletzt,dicht=false; // zuletzt: Stift oder Radierer; stift: der letzte Stift

  // ---------- Zeichnung, Sicherung, Unterlagen ----------
  let fertigGeladen=false,geaendert=false;const undo=[],redo=[];
  const sitz=V.sitzung({sb,ich,name,skizze,melde:(art,x)=>{if(art==='zustand')zeigeStand(x);else if(art==='fremd'){tafel.fremd(x);nachAenderung();if(fertigGeladen)marken.gekommen()}else if(art==='dabei')zeigeDabei(x);else if(art==='datei')dateiDa(x);else if(art==='geht')void merkeStand()}});
  const lager=U.lager({holen:async x=>{if(x.lokal&&!x.datei&&!x.pfad)throw Error('Diese Unterlage ist noch nicht übertragen.');return V.holDatei(sb,x)},neu:x=>{if(tafel.dok.dinge.has(x.i)){tafel.plane(K.ausmass(x));schaerfeBald()}}});
  const tafel=TF.neu(flaeche,{grundzoom,bilder:x=>lager.bilder(x),melde:(art,x)=>{
    if(art==='schritte'){merkeSchritt(x);nachAenderung()}
    else if(art==='zurueck')zurueckNehmen();else if(art==='wieder')wiederholen();
    else if(art==='wahl')zeigeAuswahl();else if(art==='rahmen')setzeAuswahl(x);
    else if(art==='sicht'){fundRahmen();zeigeZoom();setzeText();lager.ruhe();sichtBald();bauen.stelle();hilfen.lege()}else if(art==='groesse'){setzeText();bauen.stelle();hilfen.lege()}else if(art==='blatt'){if(fertigGeladen){bauen.waehle('');raum.frisch()}}else if(art==='gemalt'||art==='ruht')schaerfeBald();
    else if(art==='beruehrt'){lager.ruhe();textZu()}else if(art==='stift')stiftDa();else if(art==='strecke')eiche(x);
    else if(art==='tippen')tippe(x.art,x.p);
    // Zeichnet der Stift, setzt ein kurzer Tipp mit dem Finger trotzdem Marke, Text und Schablone, und eine Marke öffnet er immer.
    else if(art==='fingertipp'){const m=tafel.getroffen(x.p,['m']);if(m)marken.zeige(m.i);else if(z.werkzeug==='bau')bauen.tippe(x.p,tafel.sicht.z);else if(!x.nurZu)tippe({marke:'m',text:'t',schablone:'k',form:z.form==='fuellen'?'a':''}[z.werkzeug],x.p)}
    else if(art==='leer'&&ablage)zeigeEinfuegen(x.schirm);
    else if(art==='pipette'){const war=z.werkzeug==='pipette';if(x.ende&&war)z.werkzeug=fuerFarbe();leiste.pipette(x);if(x.ende&&war)setzeGeraet()}else if(art==='kahl')kahl();
  }});
  function tippe(art,p){if(art==='a')return hilfen.fuelle(p);if(art==='t'){const t=tafel.getroffen(p,['t']);schreibe(t?[t.x,t.y]:p,t)}else if(art==='k')setzeSchablone(p);else if(art==='m'){const m=tafel.getroffen(p,['m']);if(m)marken.zeige(m.i);else marken.setze(p)}}
  const d=()=>tafel.dok,tu=ops=>tafel.tu(ops);
  function merkeSchritt({ops,zurueck:weg}){undo.push({ops,weg});if(undo.length>400)undo.shift();redo.length=0;geaendert=true;sitz.dazu(ops);zeigeSchritte()}
  function zurueckNehmen(){textZu();const e=undo.pop();if(!e)return melde('Nichts rückgängig zu machen.');tafel.tu(e.weg,{still:true});sitz.dazu(e.weg);redo.push(e);zeigeSchritte();nachAenderung()}
  function wiederholen(){const e=redo.pop();if(!e)return;tafel.tu(e.ops,{still:true});sitz.dazu(e.ops);undo.push(e);zeigeSchritte();nachAenderung()}
  function zeigeSchritte(){$('[data-undo]').disabled=!undo.length;$('[data-redo]').disabled=!redo.length}
  // ohne eigenen Schritt im Verlauf: gesichert, aber «Rückgängig» überspringt es
  const leise=ops=>{tafel.tu(ops,{still:true});sitz.dazu(ops);nachAenderung()};
  let schaerfeUhr=0;function schaerfeBald(){clearTimeout(schaerfeUhr);schaerfeUhr=setTimeout(()=>{if(dicht||tafel.zeichnet)return schaerfeBald();const v=tafel.sicht,f=tafel.sichtbar();lager.schaerfe([...d().dinge.values()].filter(x=>x.a==='u'&&x.art==='pdf'&&K.blattVon(d(),x.b)?.da!==0&&K.schneidet(K.ausmass(x),f)),{z:v.z,dpr:tafel.dpr,feld:f})},260)}
  let sichtUhr=0;function sichtBald(){clearTimeout(sichtUhr);sichtUhr=setTimeout(()=>{const v=tafel.sicht;merker.schreib('sicht-'+skizze.id,{z:K.rund(v.z,4),m:tafel.welt(tafel.breite/2,tafel.hoehe/2).map(n=>K.rund(n,2)),b:tafel.blatt})},600)}

  // ---------- Meldungen und Stand ----------
  let meldeUhr=0;
  function melde(text,{rueck=null,ms=3200,knopf=null}={}){const m=$('[data-meldung]');clearTimeout(meldeUhr);m.textContent=text;m.hidden=!text;if(rueck){const b=el('<button type="button">Rückgängig</button>');b.onclick=()=>{m.hidden=true;rueck()};m.append(b)}if(knopf){const b=el('<button type="button">'+esc(knopf[0])+'</button>');b.onclick=()=>{m.hidden=true;knopf[1]()};m.append(b)}meldungFrei(true);if(text){requestAnimationFrame(()=>meldungFrei());meldeUhr=setTimeout(()=>{m.hidden=true},rueck?Math.max(7000,ms):ms)}}
  // Steht die kleine Leiste der Auswahl oder des Hauses dort, wo die Meldung ist, geht die Meldung nach oben und bleibt dort.
  function meldungFrei(neu){const m=$('[data-meldung]');if(m.hidden)return;if(neu===true)m.classList.remove('oben');if(m.classList.contains('oben'))return;const a=m.getBoundingClientRect();if(['.sz-auswahl','.sz-bau'].some(q=>{const e=$(q);if(!e||e.hidden)return false;const b=e.getBoundingClientRect();return b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom}))m.classList.add('oben')}
  let standUhr=0;function zeigeStand({art,text}){const e=$('[data-stand]');clearTimeout(standUhr);e.className='sz-stand '+art;e.textContent=art==='gesichert'?'gesichert':art==='sichert'?'':art==='offline'?'auf dem Gerät':'nicht gesichert';e.title=text||'';if(art==='gesichert')standUhr=setTimeout(()=>{e.textContent=''},1800);if(art==='gesperrt'||art==='offline')melde(text,{ms:6000})}
  function zeigeDabei(l){const e=$('[data-dabei]');e.hidden=!l.length;e.innerHTML=l.slice(0,4).map(n=>'<span title="'+esc(n)+' zeichnet mit">'+esc(n.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())+'</span>').join('')}
  const titel=()=>s(skizze.titel).trim()||'Ohne Titel';const zeigeTitel=()=>{const e=$('[data-titel]');e.textContent=titel();e.classList.toggle('leer',!s(skizze.titel).trim())};
  function zeigeZoom(){const e=$('[data-zoom]');e.textContent=tafel.prozent()}
  function zeigeMass(){const m=d().seite.massstab,e=$('[data-masszahl]');e.textContent=m?'1:'+mz(m):'';e.parentElement.classList.toggle('an',!!m)}
  function zeigeBlattzahl(){const n=d().blaetter.length,e=$('[data-blattzahl]');e.hidden=n<2;e.textContent=n}
  function nachAenderung(){if(!fertigGeladen)return;zeigeMass();zeigeBlattzahl();vorschauBald();liesBald();if(blase?.neu)blase.neu();bauen.leiste();if(z.werkzeug==='bau')tafel.nass();raum.frisch();zeigeRaumknopf()}
  // «3D» steht da, sobald es etwas zu zeigen gibt: einen Lageplan oder einen Baukörper.
  function zeigeRaumknopf(){const b=$('[data-raum]');b.hidden=!(R.grund(d())?.art==='lage'||R.bauten(d()).length||R.hatWaende(d()));b.setAttribute('aria-pressed',raum.auf);if(b.hidden&&raum.auf)raum.schliesse({merken:false})}

  // ---------- Stifte und Farben ----------
  const wert=w=>z.stifte[w]||z.stifte[zuletzt]||z.stifte[z.reihe[0]],farbeVon=w=>M.farbe(wert(w).c)||wert(w).c;
  function setzeGeraet(){
    const w=z.werkzeug,x=wert(w);
    tafel.setzeGeraet(w==='radierer'?{art:'r',g:z.radierer.g,ganz:z.radierer.ganz}:w==='lasso'?{art:'l'}:w==='hand'?{art:'h'}:w==='pipette'?{art:'p'}:w==='strecke'?{art:'g',form:'strecke',c:M.farbe('blau'),g:.35}:w==='text'?{art:'t'}:w==='schablone'?{art:'k'}:w==='marke'?{art:'m'}:w==='bau'?{art:'e',hand:bauen.hand}:w==='form'?z.form==='fuellen'?{art:'a'}:z.form==='flaeche'?{art:'f',c:farbeVon('form'),o:z.fuell==='voll'?1:.28,fuell:zoom=>H.ohneLeer(H.fuellung(z.fuell||'ton',zoom))}:{art:'g',form:z.form,c:farbeVon('form'),g:x.g,...(x.o?{o:x.o}:{}),papier:z.fest}:{art:'s',w:x.w,c:farbeVon(w),g:x.g,...(x.o?{o:x.o}:{}),...(z.ruhe!=null?{ruhe:z.ruhe/100*.85}:{}),papier:z.fest});
    if(L.istStift(z,w))zuletzt=stift=w;else if(w==='radierer')zuletzt=w;leiste.zeige();const da=WERKZEUGE.some(x=>x[0]===w)||w==='strecke',mehr=$('[data-weitere]');mehr.innerHTML=da?I[w==='strecke'?'form':w]:I.plus;mehr.classList.toggle('an',da);$$('[data-stift]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stift===w||w==='strecke'&&b.dataset.stift==='form'));zeigeFarben();
    if(w==='bau')void raum.vorbereiten().catch(()=>{});bauen.leiste();sagen.zeig();tafel.nass();
    if(!['strecke','hand','pipette'].includes(w))sichere();
  }
  function waehleStift(w){textZu();if(z.werkzeug!==w){z.werkzeug=w;zu();setzeGeraet();return false}return true}
  const fuerFarbe=()=>z.stifte[z.werkzeug]?z.werkzeug:L.istStift(z,stift)?stift:z.reihe[0];
  function zeigeFarben(){
    const jetzt=wert(fuerFarbe()).c;$('[data-farben]').innerHTML=`<button type="button" class="sz-farbe sz-jetzt" data-palette style="--tinte:${M.farbe(jetzt)}" aria-label="Farbe: ${esc(FARBNAME[jetzt]||'eigene')}. Alle Farben" aria-expanded="false"></button>`+z.schnell.map(c=>`<button type="button" class="sz-farbe" data-farbe="${esc(c)}" style="--tinte:${M.farbe(c)}" aria-label="${esc(FARBNAME[c]||c)}" title="${esc(FARBNAME[c]||c)}" aria-pressed="${c===jetzt}"></button>`).join('');
  }
  let farbzeit=0;const benutzt=new Map();
  function setzeFarbe(c,{schnell=true}={}){
    const ausgewaehlt=tafel.gewaehlt().filter(x=>x.c);if(ausgewaehlt.length&&z.werkzeug==='lasso'){tu(ausgewaehlt.map(x=>['~',x.i,{c:M.farbe(c)}]))}
    const w=fuerFarbe();if(z.werkzeug==='radierer')z.werkzeug=w;z.stifte[w].c=c;benutzt.set(c,++farbzeit);
    // Eine Farbe aus der Palette rückt an die Stelle derjenigen, die am längsten niemand gebraucht hat.
    if(schnell&&!z.schnell.includes(c)){const i=z.schnell.reduce((a,q,j)=>(benutzt.get(q)||0)<(benutzt.get(z.schnell[a])||0)?j:a,0);z.schnell[i]=c}setzeGeraet();
  }
  const palette=jetzt=>`<div class="sz-raster18">${FARBEN.map(c=>`<button type="button" class="sz-farbe" data-farbe="${c}" style="--tinte:${M.farbe(c)}" aria-label="${FARBNAME[c]}" title="${FARBNAME[c]}" aria-pressed="${c===jetzt}"></button>`).join('')}</div><div class="sz-eigen"><label><input type="color" value="${esc(/^#/.test(M.farbe(jetzt))?M.farbe(jetzt):'#1b1c1e')}" data-eigen><span>Eigene Farbe</span></label><button type="button" data-pipette>${I.pipette}<span>Aus der Skizze</span></button></div>`;
  function radiererBlase(anker){
    const b=auf(anker,`<div class="sz-kopf"><strong>Radierer</strong></div><div class="sz-wahlreihe" role="radiogroup" aria-label="Größe">${[[4,'Klein'],[9,'Mittel'],[20,'Groß'],[44,'Sehr groß']].map(([g,n])=>`<button type="button" role="radio" aria-checked="${z.radierer.g===g}" data-rg="${g}"><i style="width:${Math.min(30,6+g*.55)}px;height:${Math.min(30,6+g*.55)}px"></i>${n}</button>`).join('')}</div><label class="sz-schalter"><input type="checkbox" data-ganz ${z.radierer.ganz?'checked':''}><span>Ganze Striche entfernen<small>Sonst nimmt er nur weg, was er berührt.</small></span></label><button type="button" class="sz-zeile" data-leeren>${I.weg}<span>Dieses Blatt leeren</span></button>`);if(!b)return;
    b.onclick=e=>{const g=e.target.closest('[data-rg]');if(g){z.radierer.g=+g.dataset.rg;b.querySelectorAll('[data-rg]').forEach(q=>q.setAttribute('aria-checked',q===g));setzeGeraet()}if(e.target.closest('[data-leeren]')){const a=aktiv(),l=K.reihe(d(),a.id).filter(x=>x.a!=='u');zu();if(l.length){tu(l.map(x=>['-',x.i]));melde('Das Blatt ist leer.',{rueck:zurueckNehmen})}else melde('Auf diesem Blatt ist nichts gezeichnet.')}};b.querySelector('[data-ganz]').onchange=e=>{z.radierer.ganz=e.target.checked;setzeGeraet()};
  }
  function formBlase(anker){
    const b=auf(anker,`<div class="sz-formen">${FORMEN.map(([k,n])=>`<button type="button" data-form="${k}" aria-pressed="${z.form===k}">${I[k]}<span>${n}</span></button>`).join('')}</div><div class="sz-fuellung" role="group" aria-label="Füllung"><span>Füllung</span>${H.FUELLUNGEN.map(([k,n])=>`<button type="button" data-fuell="${k}" aria-label="${n}" title="${n}" aria-pressed="${(z.fuell||'ton')===k}"><i class="${k}"></i></button>`).join('')}</div><p class="sz-hilfe">${d().seite.massstab?'Maße und Flächen rechnet die Skizze in 1:'+mz(d().seite.massstab)+'.':'Mit einem Maßstab nennt die Skizze Meter und Quadratmeter.'} Freihand geht es auch: am Ende des Strichs kurz still halten, dann wird eine Form daraus.</p>${palette(z.stifte.form.c)}`);if(!b)return;
    b.farbe=c=>{setzeFarbe(c);b.querySelectorAll('[data-farbe]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.farbe===c))};b.addEventListener('click',e=>{const f=e.target.closest('[data-form]'),q=e.target.closest('[data-fuell]');if(q){z.fuell=q.dataset.fuell;if(!['flaeche','fuellen'].includes(z.form))z.form='fuellen';z.werkzeug='form';setzeGeraet();zu();fuellHinweis();return}if(!f)return;z.form=f.dataset.form;z.werkzeug='form';setzeGeraet();zu();if(z.form==='fuellen')fuellHinweis();else if(['mass','flaeche'].includes(z.form)&&!d().seite.massstab)melde('Für Meter braucht die Skizze einen Maßstab.')});
  }
  const fuellHinweis=()=>{if(z.form==='fuellen')melde('In eine umrandete Fläche tippen.')};
  function schablonenBlase(anker){
    const m=d().seite.massstab,b=auf(anker,`<div class="sz-kopf"><strong>Schablonen</strong><span>${m?'1:'+mz(m):'wie bei 1:100'}</span></div>${S.GRUPPEN.map(g=>`<h3>${esc(g)}</h3><div class="sz-schablonen">${S.liste.filter(x=>x.gruppe===g).map(x=>`<button type="button" data-schablone="${x.id}" title="${esc(x.name)}" aria-label="${esc(x.name)}">${S.svg(x.id)}</button>`).join('')}</div>`).join('')}`,{klasse:'sz-schabwahl'});if(!b)return;
    b.onclick=e=>{const x=e.target.closest('[data-schablone]');if(x){zu();schablone=x.dataset.schablone;setzeSchablone(tafel.welt(tafel.breite/2,tafel.hoehe/2))}};
  }
  let schablone='mensch';
  function setzeSchablone(p){const [w,v]=S.groesse(schablone,d().seite.massstab),i=K.kennung();tu([['+',{i,a:'k',b:aktiv().id,k:schablone,x:K.rund(p[0]-w/2),y:K.rund(p[1]-v/2),w:K.rund(w),v:K.rund(v),c:farbeVon('schablone'),g:.22}]]);z.werkzeug='lasso';setzeGeraet();tafel.waehle([i])}

  // ---------- Blasen ----------
  let blase=null;
  function zu(){if(!blase)return;const b=blase;blase=null;b.schliesst?.();b.anker?.setAttribute?.('aria-expanded','false');if(b.anker?.matches?.('.sz-anker'))b.anker.remove();b.remove()}
  // Eine Blase an einer Stelle der Zeichnung
  function blaseBei(p,klasse){zu();const v=tafel.sicht,a=el('<i class="sz-anker" aria-hidden="true"></i>');a.style.left=p[0]*v.z+v.x+'px';a.style.top=p[1]*v.z+v.y+'px';h.append(a);const b=auf(a,'',{klasse});if(b)b.stelle=p;else a.remove();return b}
  // Am Telefon liegt die Blase unten: Die Stelle, um die es geht, bleibt darüber zu sehen.
  function halteSichtbar(b){if(!b.stelle||!b.classList.contains('unten'))return;const v=tafel.sicht,y=b.stelle[1]*v.z+v.y,oben=b.getBoundingClientRect().top-h.getBoundingClientRect().top;if(y>oben-26)tafel.bewege(v.z,v.x,v.y-(y-Math.max(90,oben-70)),{ruhig:true})}
  function auf(anker,html,{klasse='',meide=null}={}){const war=blase?.anker===anker;zu();if(war)return null;melde('');const b=el('<div class="sz-blase '+klasse+'" data-rollt></div>');b.innerHTML=html;b.anker=anker;b.meide=meide;anker.setAttribute('aria-expanded','true');h.append(b);blase=b;platziere(b,anker);return b}
  function platziere(b,anker){
    // Liegt sie schon richtig, bleibt sie liegen: Unter dem Stift wandert nichts.
    const m0=b.meide?.(),l0=b.offsetLeft,t0=b.offsetTop;if(m0&&b.liegt&&(l0>=m0[2]+4||l0+b.offsetWidth<=m0[0]-4||t0>=m0[3]+4||t0+b.offsetHeight<=m0[1]-4))return;
    const r=h.getBoundingClientRect(),a=anker.getBoundingClientRect();b.style.cssText='';if(r.width<560){b.classList.add('unten');return}
    const w=b.offsetWidth,hh=b.offsetHeight,m=b.meide?.();
    if(m){const x=m[2]+16+w<=tafel.breite-12?m[2]+16:m[0]-16-w>=12?m[0]-16-w:null,platz=r.height-leisten()-74;if(x!==null&&hh<=platz){b.style.left=Math.round(x)+'px';b.style.top=Math.round(K.klemme((m[1]+m[3])/2-hh/2,62,62+platz-hh))+'px';b.liegt=true;return}}
    const x=K.klemme(a.left-r.left+a.width/2-w/2,12,r.width-w-12),oben=a.top-r.top<r.height/2;b.style.left=x+'px';if(oben)b.style.top=a.bottom-r.top+10+'px';else b.style.bottom=r.height-(a.top-r.top)+12+'px';b.style.maxHeight=(oben?r.height-(a.bottom-r.top)-24:a.top-r.top-24)+'px';
  }
  h.addEventListener('pointerdown',e=>{if(blase&&!blase.contains(e.target)&&!e.target.closest('[aria-expanded="true"]')){zu();if(flaeche.contains(e.target))tafel.schlucke()}},true);
  h.addEventListener('click',e=>{const f=e.target.closest('[data-farbe]');if(f){if(blase?.farbe)blase.farbe(f.dataset.farbe);else setzeFarbe(f.dataset.farbe)}});
  h.addEventListener('input',e=>{if(e.target.matches('[data-eigen]')){const c=e.target.value;if(blase?.farbe)blase.farbe(c);else setzeFarbe(c)}});

  // ---------- Die Leiste (skizzen-leiste.js), am Telefon mit den weiteren Werkzeugen in einem Blatt ----------
  const leiste=L.neu({h,z,esc,el,I,tafel,grundzoom,auf,zu,platziere,melde,setzeGeraet,setzeFarbe,palette,farbname:c=>FARBNAME[c]});
  function weitereBlase(anker){
    const b=auf(anker,'<div class="sz-kopf"><strong>Werkzeuge</strong></div><div class="sz-weitereliste">'+WERKZEUGE.map(([k,n])=>'<button type="button" data-w="'+k+'" aria-pressed="'+(z.werkzeug===k)+'">'+I[k]+'<span>'+n+'</span></button>').join('')+'</div>');if(!b)return;
    b.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w)return;zu();const schon=waehleStift(w);if(w==='form')formBlase(anker);else if(w==='schablone')schablonenBlase(anker);else if(w==='bau'&&schon&&bauen.modus()==='haus')bauen.vorgabe(anker);else if(w==='marke'&&schon)marken.liste(anker)};
  }
  // Nur die Zeichnung: vier Finger tippen, die Tabulatortaste oder «Mehr»
  function kahl(ja=!h.classList.contains('kahl')){textZu();zu();h.classList.toggle('kahl',ja);if(ja)melde(grob?'Nur die Zeichnung. Mit vier Fingern tippen holt die Werkzeuge zurück.':'Nur die Zeichnung. Die Tabulatortaste holt die Werkzeuge zurück.',{ms:2600})}
  $('[data-kahl]').onclick=()=>kahl(false);
  function pipetteAn(){zu();if(z.werkzeug!=='pipette'){z.werkzeug='pipette';setzeGeraet()}melde(grob?'Auf eine Farbe tippen.':'Auf eine Farbe klicken.',{ms:2600})}
  h.addEventListener('click',e=>{if(e.target.closest('[data-pipette]'))pipetteAn()});

  // ---------- Marken: eine Stelle, aus der eine Aufgabe oder ein Klärungspunkt werden kann (skizzen-marken.js) ----------
  const marken=window.TBA_SKIZZE_MARKEN.neu({sb,ich,skizze,projekt,esc,merker,lager,d,tu,leise:ops=>leise(ops),aktiv:()=>aktiv(),zu,auf,melde,blaseBei,hinZu,platziere:b=>{if(b.isConnected&&b.anker){platziere(b,b.anker);halteSichtbar(b)}},sicht:()=>tafel.sichtbar(),
    hin:ref=>{const liste=window.TBA_SKIZZE_MARKEN.ARTEN[ref.art]?.liste;return fort(ref.art==='aufgabe'?{kind:'aufgabe',id:ref.id}:{kind:'listen',liste,id:ref.id},ref.art==='aufgabe'?'./app/#section=work&project='+encodeURIComponent(skizze.project_id):'./projektdokumente.html?'+new URLSearchParams({projekt:skizze.project_id,liste,zeile:ref.id}))}});
  // Karte, Liste und Austausch liegen in der App unter der Skizze: erst sichern und schließen, dann öffnen.
  async function fort(nachricht,adresse){await schliesse();if(window.self!==window.top&&window.name!=='tba-werkzeug')window.parent.postMessage({tbaOfficeTool:'oeffnen',...nachricht},location.origin);else location.href=adresse}
  function hinZu(i){const x=d().dinge.get(i);if(!x)return;const auf_=K.blattVon(d(),x.b);if(auf_?.da===0)tu([['b',{id:auf_.id,da:1}]]);const q=Math.max(tafel.sicht.z,grundzoom*.7);tafel.bewege(q,tafel.breite/2-x.x*q,tafel.hoehe*.36-x.y*q,{ruhig:true})}
  const wach=()=>{if(document.visibilityState==='visible')void marken.frisch()};document.addEventListener('visibilitychange',wach);

  // ---------- Handschrift lesen und in der Skizze suchen (skizzen-schrift.js) ----------
  /* gelesen: Zeichen der Striche → Text. Gelesen wird in einer Pause, beim Schließen und beim Öffnen, wenn noch etwas offen ist; nur, was neu ist. */
  const gelesen=SC.kennt(skizze);let liest=null,leseUhr=0;
  const liesBald=(ms=40000)=>{clearTimeout(leseUhr);if(z.schrift!==false&&fertigGeladen)leseUhr=setTimeout(()=>{if(tafel.zeichnet)return liesBald(8000);void liesSchrift()},ms)};
  function liesSchrift(dok=d()){
    clearTimeout(leseUhr);if(z.schrift===false||navigator.onLine===false)return Promise.resolve(false);
    return liest||(liest=(async()=>{const neu=await SC.lies(sb,skizze.id,dok,gelesen);if(neu)await sichereText(dok);return neu})().catch(e=>{console.warn('Handschrift',e);return false}).finally(()=>{liest=null}));
  }
  async function sichereText(dok){const {lesetext,...orte}=SC.packe(dok,gelesen),{stellen:_a,ohne:_b,...rest}=skizze.merkmale||{},merkmale={...rest,...orte};await V.aendere(sb,skizze.id,{merkmale,lesetext});Object.assign(skizze,{merkmale,lesetext})}
  // Eine Stelle zeigen: so nah, dass sie sich lesen lässt, kurz umrandet
  let fund=null;const fundRahmen=()=>{if(!fund)return;const v=tafel.sicht,k=fund.k;fund.e.style.cssText='left:'+((k[0])*v.z+v.x)+'px;top:'+((k[1])*v.z+v.y)+'px;width:'+(k[2]-k[0])*v.z+'px;height:'+(k[3]-k[1])*v.z+'px'};
  function zeigeStelle(o){
    const b=K.blattVon(d(),o.b);if(b&&M.verdeckt(b,{geschoss:Number.isInteger(aktiv().ge)?aktiv().ge:undefined})){if(b.da===0)tu([['b',{id:b.id,da:1}]]);if(Number.isInteger(b.ge))tafel.blatt=b.id}
    const w=Math.max(o.w,o.h,.5),k=[o.x-w*.05,o.y-w*.05,o.x+Math.max(o.w,.5)+w*.05,o.y+Math.max(o.h,.5)+w*.05];tafel.passe(K.weiter(k,w*1.1),{rand:20,oben:70,unten:$('.sz-dock').offsetHeight+10,sanft:false,hoechstens:Math.max(grundzoom*1.4,36/Math.max(o.h,.5))});
    fund?.e.remove();clearTimeout(fund?.uhr);fund={k,e:el('<div class="sz-fund" aria-hidden="true"></div>')};flaeche.after(fund.e);fundRahmen();fund.uhr=setTimeout(()=>{fund?.e.remove();fund=null},4200);
  }
  function suchBlase(anker){
    const b=auf(anker,`<div class="sz-kopf"><strong>Suchen</strong><span data-liest></span></div><input class="pb-input" type="search" data-q placeholder="Text, auch von Hand geschrieben" aria-label="In dieser Skizze suchen" autocomplete="off"><div class="sz-fundliste" data-fundliste role="list"></div><label class="sz-schalter"><input type="checkbox" data-schrift ${z.schrift===false?'':'checked'}><span>Handschrift lesen<small>Die KI liest, was geschrieben ist, damit die Suche es findet.</small></span></label>`,{klasse:'sz-suche'});if(!b)return;
    const q=b.querySelector('[data-q]'),l=b.querySelector('[data-fundliste]'),sagt=b.querySelector('[data-liest]');let da=[];
    const zeig=()=>{da=SC.finde(SC.stellen(d(),gelesen),q.value).slice(0,60);l.innerHTML=da.length?da.map((x,i)=>`<button type="button" class="sz-zeile" role="listitem" data-i="${i}">${x.m?I.stift:I.text}<span>${esc(kurzText(x.t,90))}${d().blaetter.length>1?'<small>'+esc(blattname(K.blattVon(d(),x.b)||aktiv()))+'</small>':''}</span></button>`).join(''):'<p class="sz-hilfe">'+(q.value.trim()?'Nichts gefunden.':'Auf den Blättern steht noch kein Text.')+'</p>';platziere(b,anker)};
    const frisch=()=>{if(z.schrift===false)return;sagt.textContent='liest …';void liesSchrift().then(()=>{if(!b.isConnected)return;sagt.textContent='';zeig()})};
    q.oninput=zeig;q.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&da.length){e.preventDefault();l.querySelector('button').click()}else if(e.key==='Escape')zu()};b.querySelector('[data-schrift]').onchange=e=>{if(e.target.checked)delete z.schrift;else z.schrift=false;sichere();frisch()};
    l.onclick=e=>{const i=e.target.closest('[data-i]')?.dataset.i;if(i===undefined)return;const x=da[i];if(b.classList.contains('unten'))zu();zeigeStelle({b:x.b,x:x.k[0],y:x.k[1],w:x.k[2],h:x.k[3]})};
    zeig();if(!grob)q.focus();if(SC.gruppen(d()).some(g=>!gelesen.has(g.m)))frisch();
  }

  // ---------- Ein neuer Index liegt vor (skizzen-fassung.js) ----------
  async function pruefeFassung(){
    if(!skizze.project_id||![...d().dinge.values()].some(x=>x.a==='u'&&x.art==='pdf'&&x.nummer&&x.datei))return;
    try{const {plaene}=await window.TBA_SKIZZE_AUSWAHL.lade(sb,skizze.project_id),l=window.TBA_SKIZZE_FASSUNG.neuere(d(),plaene).filter(f=>!merker.lies('fassung-'+f.nummer+'-'+f.neu.index,false));if(l.length&&!zuGemacht)zeigeFassung(l)}catch(x){console.warn('Neue Fassung',x)}
  }
  function zeigeFassung(l){
    const f=l[0],k=$('[data-fassung]'),am=/^\d{4}-/.test(s(f.neu.datum))?' vom '+f.neu.datum.slice(8,10)+'.'+f.neu.datum.slice(5,7)+'.':'';
    k.innerHTML=`<p><b>${esc(f.titel)}</b>: Index ${esc(f.neu.index)}${am} ist da. Darunter liegt noch ${esc(f.alt)}.</p><div><button type="button" data-f="ja">Austauschen</button><button type="button" data-f="nein">So lassen</button></div>`;k.hidden=false;
    k.onclick=async x=>{const w=x.target.closest('[data-f]')?.dataset.f;if(!w)return;k.hidden=true;if(w==='nein')merker.schreib('fassung-'+f.nummer+'-'+f.neu.index,true);else await tauscheFassung(f);const rest=l.slice(1);if(rest.length&&!zuGemacht)zeigeFassung(rest)};
  }
  /* Der neue Plan legt sich genau an die Stelle des alten; ein Blatt darüber zeigt gelb, was sich geändert hat. Beides lässt sich zurücknehmen. */
  async function tauscheFassung(f){
    const D=window.TBA_AUSTAUSCH_DATEIEN,F=window.TBA_SKIZZE_FASSUNG;const offen=[];melde('Der neue Plan wird geholt …',{ms:30000});
    try{
      const pdf=async i=>{const x=await D.laden(sb,i);return {blob:x.blob,u:await U.lies(new File([x.blob],x.name,{type:'application/pdf'}))}},alt=await pdf(d().dinge.get(f.dinge[0]).datei).catch(x=>{console.warn('Alte Fassung',x);return null}),neu=await pdf(f.neu.datei_id);offen.push(neu.u,...(alt?[alt.u]:[]));
      const g=await neu.u.groesse(1),h=alt&&await alt.u.groesse(1),kopf=await neu.u.kopf(1),t=F.tausch(d(),f,{breite:g[0],hoehe:g[1],massstab:K.massstabAus(f.neu.massstab)||kopf?.m||0,alt:h&&{breite:h[0],hoehe:h[1]}});
      if(zuGemacht)return;tu(t.ops);const jetzt='Index '+f.neu.index+' liegt darunter.';if(t.anders){melde(jetzt+' Das Blatt hat ein anderes Format oder einen anderen Maßstab: Bitte ansehen, ob die Zeichnung noch passt.',{ms:9000});return}
      melde(jetzt+' Ich vergleiche noch, was sich geändert hat …',{ms:30000});let v=null;if(alt)try{const [a,b]=[await D.lies(alt.blob,{}),await D.lies(neu.blob,{})];v=D.vergleiche({bild:a.bild,raeume:a.raeume},{bild:b.bild,raeume:b.raeume,breite:b.breite})}catch(x){console.warn('Vergleich',x)}
      if(zuGemacht)return;const blatt=v?.boxen?.length?F.blattMit(d(),f,v.boxen,{farbe:M.farbe('gelb')}):null;if(blatt)tu(blatt.ops);
      melde(blatt?jetzt+' Gelb ist, was sich geändert hat'+(v.vermerk?' ('+kurzText(v.vermerk,120)+')':'')+'. Das Blatt lässt sich ausblenden.':v?jetzt+' In der Zeichnung ist keine Änderung zu finden.':jetzt,{ms:9000});
    }catch(x){console.warn('Austauschen',x);melde('Der neue Plan lässt sich nicht holen: '+s(x?.message),{ms:7000})}finally{for(const x of offen)x.schliesse()}
  }
  const kurzText=(t,n)=>{const x=s(t).replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,n-1).replace(/\s+\S*$/,'')+' …':x};

  // ---------- Blätter: Transparentpapier ----------
  const aktiv=()=>K.blattVon(d(),tafel.blatt)||d().blaetter.at(-1),blattname=b=>s(b.name).trim()||'Blatt';
  function neuesBlatt(){
    const n=d().blaetter.length,h0=Math.max(0,...d().blaetter.map((b,i)=>b.h??i)),id=K.kennung(8);if(n>=24)return melde('Mehr als 24 Blätter übereinander sieht man nicht mehr.');
    tu([['b',{id,name:'Transparentpapier '+n,da:1,h:h0+1,schleier:.55}]]);tafel.blatt=id;melde('Neues Transparentpapier. Was darunter liegt, scheint durch.');if(['lasso','hand','radierer'].includes(z.werkzeug)){z.werkzeug=L.istStift(z,stift)?stift:z.reihe[0];setzeGeraet()}
  }
  /* Ein Geschoss hat sein eigenes Blatt: Ist es da, kommt es nach vorn; sonst liegt ein neues darüber, mit dem, was mitkommen soll. */
  function geschossBlatt(n,dinge=[],{neu=false}={}){
    const l=d().blaetter,da=neu?null:R.blattFuer(d(),n),vorn=id=>{if(K.blattVon(d(),id)?.da===0)tu([['b',{id,da:1}]]);tafel.blatt=id;raum.frisch();bauen.leiste()};
    if(da&&!dinge.length)return vorn(da.id);if(l.length>=24)return melde('Mehr als 24 Blätter übereinander sieht man nicht mehr.');
    // Nach oben kommt es über das heutige Blatt, nach unten darunter; die Blätter darüber rücken weiter. Trägt das heutige Wände, ist es ab jetzt das EG.
    const id=K.kennung(8),h0=q=>q.h??l.indexOf(q),hier=aktiv(),unter=!neu&&n<R.geschossVon(hier),name=R.geschossName(n),z0=unter?h0(hier):h0(hier)+1,gh=hier.gh;
    // Kommt ein Geschoss obendrauf, zieht das Dach mit hinauf.
    const dach=!neu&&dinge.length&&n===R.geschossVon(hier)+1?K.reihe(d(),hier.id).filter(x=>x.a==='e'&&x.e==='dach').map(x=>['~',x.i,{b:id}]):[];
    tu([...l.filter(q=>h0(q)>=z0).map(q=>['b',{id:q.id,h:h0(q)+1}]),...(!Number.isInteger(hier.ge)&&R.hatWaende(d(),hier.id)?[['b',{id:hier.id,ge:0}]]:[]),['b',{id,name,da:1,h:z0,schleier:.55,ge:n,...(gh?{gh}:{})}],...dinge.map(x=>['+',{...x,i:K.kennung(),b:id}]),...dach]);vorn(id);melde(name+' liegt auf einem eigenen Blatt'+(dach.length?', das Dach jetzt darüber.':'.'));
  }
  function blaetterBlase(anker){
    const b=auf(anker,'',{klasse:'sz-blattwahl'});if(!b)return;const bilder=new Map();let offen='';
    const zeig=()=>{
      const l=[...d().blaetter].reverse(),un=[...d().dinge.values()].filter(x=>x.a==='u');
      b.innerHTML=`<div class="sz-kopf"><strong>Blätter</strong><button type="button" class="sz-knopf" data-neu>${I.plus}Transparentpapier</button></div><ul class="sz-blattliste">${l.map((q,i)=>`<li class="${q.id===aktiv().id?'an':''}${q.da===0?' weg':''}"><button type="button" class="sz-auge" data-sicht="${q.id}" aria-label="${q.da===0?'Zeigen':'Ausblenden'}: ${esc(blattname(q))}" aria-pressed="${q.da!==0}">${q.da===0?I.zu:I.auge}</button><button type="button" class="sz-blattname" data-aktiv="${q.id}" aria-current="${q.id===aktiv().id}"><img alt="" data-mini="${q.id}" src="${bilder.get(q.id)||'data:image/gif;base64,R0lGODlhAQABAAAAACw='}"><span>${esc(blattname(q))}<small>${q.id===aktiv().id?'Hier zeichnen Sie':q.fest?'gesperrt':''}</small></span></button><button type="button" data-mehrblatt="${q.id}" aria-label="Mehr zu ${esc(blattname(q))}" aria-expanded="${offen===q.id}">${I.mehr}</button>${offen===q.id?`<div class="sz-blattmehr"><label class="sz-regler sz-deck"><span>Schleier</span><input type="range" min="0" max="95" value="${Math.round((q.schleier||0)*100)}" data-schleier="${q.id}"></label><div class="sz-knoepfe"><button type="button" data-name="${q.id}">Umbenennen</button><button type="button" data-allein="${q.id}">Nur dieses zeigen</button><button type="button" data-fest="${q.id}">${q.fest?'Entsperren':'Sperren'}</button><button type="button" data-doppelt="${q.id}">Duplizieren</button><button type="button" data-hoch="${q.id}" ${i===0?'disabled':''}>Nach oben</button><button type="button" data-tief="${q.id}" ${i===l.length-1?'disabled':''}>Nach unten</button><button type="button" class="rot" data-wegblatt="${q.id}" ${l.length<2?'disabled':''}>Löschen</button></div></div>`:''}</li>`).join('')}</ul>${window.TBA_SKIZZE_AUSGABE.varianten(d()).length>1?`<button type="button" class="sz-zeile" data-schau>${I.auge}<span>Varianten zeigen<small>Nacheinander über demselben Plan, auf dem ganzen Bildschirm</small></span></button>`:''}${un.length?`<div class="sz-kopf"><strong>Unterlagen</strong></div><ul class="sz-unterlagen">${un.map(x=>`<li><span>${esc(x.name||'Bild')}${x.index?' · Index '+esc(x.index):''}${lager.bilder(x).fehler?'<small class="rot">'+esc(lager.bilder(x).fehler)+' <button type="button" data-nochmal="'+x.i+'">Noch einmal</button></small>':''}</span><input type="range" min="8" max="100" value="${Math.round((x.o??1)*100)}" data-kraft="${x.i}" aria-label="Deckkraft"><button type="button" data-loesen="${x.i}" aria-label="${x.fest?'Verschieben erlauben':'Festlegen'}">${x.fest?I.schloss:I.offen}</button><button type="button" data-wegunterlage="${x.i}" aria-label="Unterlage entfernen">${I.weg}</button></li>`).join('')}</ul>`:''}`;
      platziere(b,anker);
    };
    const malen=()=>{for(const q of d().blaetter)if(!bilder.has(q.id)||true){const k=K.inhalt(d()),f=K.istLeer(k)?[0,0,120,90]:k;bilder.set(q.id,M.bild(d(),{lang:112,nur:q.id,feld:quadratisch(f,4/3),bilder:x=>lager.bilder(x),ohneRaster:true,ohneMarken:true}).bild.toDataURL())}b.querySelectorAll('[data-mini]').forEach(i=>{i.src=bilder.get(i.dataset.mini)})};
    zeig();setTimeout(malen,30);let uhr=0;b.neu=()=>{clearTimeout(uhr);uhr=setTimeout(()=>{if(blase===b&&!b.zieht){zeig();malen()}},250)};
    // Beim Ziehen ändert sich nur das Bild; ein Schritt wird es, wenn der Regler steht.
    b.oninput=e=>{const t=e.target,blatt=t.dataset.schleier,i=t.dataset.kraft,x=blatt?K.blattVon(d(),blatt):null;b.zieht=true;if(i)K.vorschau(d(),['~',i,{o:+t.value/100}]);else if(!x)return;else{b.alt??={wert:x.schleier};x.schleier=+t.value/100}b.vorher={blatt,i};tafel.neu()};
    b.onchange=e=>{const w=+e.target.value/100,v=b.vorher,alt=b.alt;b.zieht=false;b.vorher=b.alt=null;if(!v)return;if(!v.blatt)return tu([['~',v.i,{o:w}]]);const x=K.blattVon(d(),v.blatt);if(!x)return;if(alt.wert===undefined)delete x.schleier;else x.schleier=alt.wert;tu([['b',{id:v.blatt,schleier:w}]])};
    b.onclick=e=>{
      const t=e.target.closest('button');if(!t)return;const x=t.dataset;
      if('neu' in x){neuesBlatt();return}
      if('schau' in x){zu();window.TBA_SKIZZE_AUSGABE.zeige({d:d(),h,lager,el,esc,name:blattname,feld:tafel.sichtbar()});return}
      if(x.sicht){const q=K.blattVon(d(),x.sicht);tu([['b',{id:q.id,da:q.da===0?1:0}]]);return}
      if(x.aktiv){tafel.blatt=x.aktiv;const q=aktiv();if(q.da===0)tu([['b',{id:q.id,da:1}]]);sichtBald();zeig();return}
      if(x.mehrblatt){offen=offen===x.mehrblatt?'':x.mehrblatt;zeig();return}
      if(x.name){const q=K.blattVon(d(),x.name);void frage({titel:'Blatt umbenennen',wert:blattname(q),knopf:'Umbenennen'}).then(n=>{if(n)tu([['b',{id:q.id,name:n.slice(0,60)}]])});return}
      if(x.allein){tu(d().blaetter.filter(q=>(q.da!==0)!==(q.id===x.allein)).map(q=>['b',{id:q.id,da:q.id===x.allein?1:0}]));tafel.blatt=x.allein;return}
      if(x.fest){const q=K.blattVon(d(),x.fest);tu([['b',{id:q.id,fest:q.fest?null:1}]]);return}
      if(x.doppelt){const q=K.blattVon(d(),x.doppelt),id=K.kennung(8),h0=q.h??d().blaetter.indexOf(q),{nr,...rest}=q,l=d().blaetter;tu([...l.filter(r=>(r.h??l.indexOf(r))>h0).map(r=>['b',{id:r.id,h:(r.h??l.indexOf(r))+1}]),['b',{...rest,id,name:blattname(q)+' (Kopie)',h:h0+1}],...kopien(K.reihe(d(),q.id),{b:id}).map(y=>['+',y.k])]);tafel.blatt=id;return}
      if(x.hoch||x.tief){const l=d().blaetter,i=l.findIndex(q=>q.id===(x.hoch||x.tief)),j=i+(x.hoch?1:-1);if(l[j]){const o=[...l];[o[i],o[j]]=[o[j],o[i]];tu(o.map((q,k)=>['b',{id:q.id,h:k}]).filter(([,q])=>K.blattVon(d(),q.id).h!==q.h))}return}
      if(x.wegblatt){const q=K.blattVon(d(),x.wegblatt),l=K.reihe(d(),q.id);offen='';tu([...l.map(y=>['-',y.i]),['x',q.id]]);if(tafel.blatt===q.id)tafel.blatt=d().blaetter.at(-1).id;melde('«'+blattname(q)+'» gelöscht.',{rueck:zurueckNehmen});return}
      if(x.nochmal){lager.nochmal(d().dinge.get(x.nochmal));b.neu();return}
      if(x.loesen){const y=d().dinge.get(x.loesen);if(y.fest){zu();tu([['~',y.i,{fest:null}]]);z.werkzeug='lasso';setzeGeraet();tafel.waehle([y.i])}else leise([['~',y.i,{fest:1}]]);return}
      if(x.wegunterlage){tu([['-',x.wegunterlage]]);melde('Unterlage entfernt.',{rueck:zurueckNehmen})}
    };
  }
  // Ein Haus im Blick, mit etwas Rand; am Rand unten bleiben die Leisten frei.
  const mitteDerTafel=()=>tafel.welt(tafel.breite/2,tafel.hoehe/2);let gezeigt=null;
  const zeigeBau=k=>{tafel.passe(K.weiter(k,(innerWidth<700?1.2:3)*R.mmJeMeter(R.grund(d()))),{rand:14,oben:64,unten:leisten()+28,hoechstens:grundzoom*14});gezeigt={k,z:tafel.sicht.z,m:mitteDerTafel()}};
  // Steht das Haus noch so da, wie zeigeBau es hingelegt hat? Dann passt es sich auch der neuen Breite an. → sein Kasten oder null
  const nochGezeigt=()=>{if(!gezeigt)return null;const m=mitteDerTafel();return Math.abs(tafel.sicht.z/gezeigt.z-1)<1e-6&&Math.hypot(m[0]-gezeigt.m[0],m[1]-gezeigt.m[1])*gezeigt.z<2?gezeigt.k:null};
  // Liegt ein Haus zum Teil unter den Leisten, rückt das Blatt; ist es dafür zu groß, wird es kleiner.
  function legeFrei(x){
    if(!x||x.a!=='e')return;const k=K.ausmass(x),a=tafel.schirm([k[0],k[1]]),c=tafel.schirm([k[2],k[3]]),f=[16,76,tafel.breite-16,tafel.hoehe-leisten()-28];if(c[0]-a[0]>f[2]-f[0]||c[1]-a[1]>f[3]-f[1])return zeigeBau(k);
    const um=(u,o,von,bis)=>u<von?von-u:o>bis?bis-o:0,dx=um(a[0],c[0],f[0],f[2]),dy=um(a[1],c[1],f[1],f[3]),v=tafel.sicht;if(dx||dy)tafel.bewege(v.z,v.x+dx,v.y+dy,{ruhig:true});
  }
  // So hoch stehen unten die Leisten: Stifte, Bauteile und die Zeile zum Sagen
  const leisten=()=>[$('.sz-dock'),h.querySelector('.sz-bauwahl:not([hidden])'),h.querySelector('.sz-sagen:not([hidden])')].reduce((n,e)=>n+(e?.offsetHeight||0),12);
  // ---------- Aufbauten des Projekts (aufbauten-kern.js, aufbauten-dialog.js) ----------
  let typen=[];const AU=window.TBA_AUFBAUTEN,AK=window.TBA_AUFBAUTEN_KERN;
  async function aufbautenLaden(){if(!skizze.project_id)return;try{typen=await AU.laden(sb,skizze.project_id);if(zuGemacht)return;angleichen();aufbautenZeigen()}catch(e){console.warn('Aufbauten',e)}}
  function aufbautenZeigen(){window.TBA_SKIZZE_BAUTEILE.setzeTypen(typen);bauen.leiste();tafel.neu();raum.frisch()}
  // Ein geänderter Aufbau gibt allen Wänden und Decken, die aus ihm sind, seine Dicke. → wie viele es waren
  function angleichen(){const x=R.grund(d());if(!x)return 0;const k=R.mmJeMeter(x),ops=[];for(const e of d().dinge.values()){const t=e.a==='e'&&e.typ&&typen.find(q=>q.id===e.typ);if(!t)continue;const n=K.rund(AK.dicke(t)*k,3);if(Math.abs(n-e.s)>.005)ops.push(['~',e.i,{s:n}])}if(ops.length)leise(GR.mitDecken(d(),ops));return ops.length}
  async function produkteInsProjekt(l){if(!l.length)return;try{const r=await AU.insProjekt(sb,skizze.project_id,l,titel());melde([r.neu?r.neu+(r.neu===1?' Produkt':' Produkte')+' für das Projekt vorgeschlagen':'',r.da?r.da+(r.da===1?' steht':' stehen')+' schon im Projekt':'',r.verworfen?r.verworfen+(r.verworfen===1?' wurde':' wurden')+' im Projekt schon verworfen':''].filter(Boolean).join(', ')+'.',{ms:5200})}catch(e){console.warn('Produkte',e);melde('Nicht übernommen: '+s(e?.message),{ms:6000})}}
  async function aufbau({von=null,art=null}){
    const n=von?.eigen?[...d().dinge.values()].filter(e=>e.typ===von.id).length:0,t=await AU.dialog({sb,projekt:skizze.project_id,von,art,liste:typen,bestand:n?'in dieser Skizze an '+n+(n===1?' Stelle':' Stellen'):''});if(!t||zuGemacht)return null;if(t.veraltet){await aufbautenLaden();return null}
    typen=AU.ordne([...typen.filter(q=>q.id!==t.id),t]);const m=angleichen();aufbautenZeigen();melde(t.archiviert?AK.titel(t)+' ist archiviert. Gezeichnetes bleibt, wie es ist.':AK.titel(t)+' ist gesichert'+(m?' und gilt für '+m+(m===1?' Bauteil':' Bauteile')+' auf diesem Blatt':'')+'.',{ms:4600});return t;
  }

  // ---------- Bauen und das Modell daneben (skizzen-bauen.js, skizzen-raumfeld.js) ----------
  const bauen=window.TBA_SKIZZE_BAUEN.neu({d,frei:()=>meldungFrei(),tu:ops=>{const neu=ops.some(o=>o[0]==='+'),erst=neu&&!R.bauten(d()).length&&!R.hatWaende(d());tu(beidseits(GR.mitDecken(d(),ops)));if(neu)melde('');if(erst&&merker.lies('raum',true)!==false)void raum.oeffne()},still:ops=>{tafel.vorschau([]);if(ops.length)tafel.vorschau(GR.mitDecken(d(),ops));raum.frisch()},blatt:()=>aktiv().id,nass:()=>tafel.nass(),hinweis:(t,p)=>tafel.hinweis(t,p),melde:(t,q={})=>melde(t,{...q,...(q.rueck?{rueck:zurueckNehmen}:{})}),h,schirm:p=>tafel.schirm(p),rahmen:()=>({b:tafel.breite,h:tafel.hoehe,oben:62}),dock:()=>leisten(),sagen:()=>{zu();sagen.oeffne()},blaseBei:(p,k)=>{const b=blaseBei(p,k);if(b)b.neuOrt=()=>{platziere(b,b.anker);halteSichtbar(b)};return b},typen:()=>typen,aufbau:skizze.project_id?aufbau:null,produkt:x=>AU.produkt({sb,...x}),geschossBlatt,zeige:k=>zeigeBau(k),
    an:()=>z.werkzeug==='bau',massstab:m=>tu([['s',{massstab:m}]]),umfeld:()=>raum.umfeld(),vorgabe:z.bau,sichere,auf,zu,platziere,I,el,esc,gewaehlt:()=>raum.frisch(),gewechselt:()=>raum.frisch()});
  // Symmetrieachse, Lineal und Füllen (skizzen-hilfen.js)
  const hilfen=H.neu({h,tafel,el,tu,aktiv,melde,bilder:x=>lager.bilder(x),farbe:()=>farbeVon('form'),art:()=>z.fuell||'ton',leisten:()=>leisten(),zurueck:zurueckNehmen,geaendert:()=>$('[data-massstab]').classList.toggle('hilft',hilfen.hatLineal||hilfen.hatAchse)});
  // Dasselbe mit Worten (skizzen-sagen.js)
  const sagen=window.TBA_SKIZZE_SAGEN.neu({h,el,esc,I,sb,skizze,d,tu:ops=>{const erst=!R.bauten(d()).length&&!R.hatWaende(d());tu(GR.mitDecken(d(),ops));if(erst&&merker.lies('raum',true)!==false)void raum.oeffne()},blatt:()=>aktiv().id,wahl:()=>bauen.wahl,waehle:i=>bauen.waehle(i),umfeld:()=>raum.umfeld(),baukoerper:x=>bauen.ausWorten(x),grundriss:i=>bauen.grundriss(i),modus:m=>{const da=bauen.modus();if(m==='dach'||m==='treppe'?da!==m:m==='haus'?da!=='haus':da==='haus')bauen.setzeModus(m)},massstab:m=>tu([['s',{massstab:m}]]),mitte:()=>tafel.welt(tafel.breite/2,tafel.hoehe*.44),richtung:()=>raum.umfeld()?.netz?.richtungen?.[0]||0,womit:()=>bauen.wand.womit(),typen:()=>typen,
    aussenwaende:()=>bauen.wand.aussenwaende(),geschossBlatt,zeige:k=>zeigeBau(k),melde,zurueck:zurueckNehmen,an:()=>z.werkzeug==='bau',gewechselt:()=>{bauen.leiste();bauen.stelle()}});
  const raum=window.TBA_SKIZZE_RAUMFELD.neu({h,sb,projekt,skizze,tafel,bauen,d,blatt:()=>aktiv().id,melde,merker,el,esc,I,blattname,lageAlt,typen:()=>typen,insProjekt:skizze.project_id?produkteInsProjekt:null,fort:(n,a)=>fort(n,a),
    // Wird der Tisch schmaler oder breiter, bleibt zu sehen, was zu sehen war: das Grundstück ganz, sonst derselbe Ausschnitt; ein gewähltes Haus, das ganz zu sehen war, bleibt es.
    beiWechsel:()=>{const vor=tafel.sichtbar(),g=grundstueck(),ganz=g&&vor[0]<=g[0]&&vor[1]<=g[1]&&vor[2]>=g[2]&&vor[3]>=g[3],b=tafel.breite,w=d().dinge.get(bauen.wahl),k=w&&K.ausmass(w),frei=k&&vor[0]<=k[0]&&vor[1]<=k[1]&&vor[2]>=k[2]&&vor[3]>=k[3];zeigeRaumknopf();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(tafel.zeichnet||zuGemacht)return;const haus=nochGezeigt();if(haus)zeigeBau(haus);else if(ganz)zeigeGrundstueck();else if(Math.abs(tafel.breite/b-1)>.02)tafel.zoomeUm(tafel.breite/2,tafel.hoehe/2,tafel.breite/b,{ruhig:true});if(!haus&&frei)legeFrei(d().dinge.get(bauen.wahl))}))},
    // Eine Variante ansehen: ihr Blatt vorn, die anderen Varianten ausgeblendet
    wechsle:id=>{const l=d().blaetter.filter(b=>b.id!==d().blaetter[0].id&&R.bauten(d(),b.id).length&&(b.da!==0)!==(b.id===id)).map(b=>['b',{id:b.id,da:b.id===id?1:0}]);if(l.length)tu(l);tafel.blatt=id;raum.frisch()}});
  // Die Studie hat sich geändert, seit ihr Lageplan auf das Blatt kam: fragen, nicht von selbst tauschen.
  function lageAlt(studie){
    const k=$('[data-fassung]');if(!k.hidden)return;k.innerHTML='<p>Die Studie hat sich geändert. Darunter liegt noch der frühere <b>Lageplan</b>.</p><div><button type="button" data-f="ja">Aktualisieren</button><button type="button" data-f="nein">So lassen</button></div>';k.hidden=false;
    k.onclick=e=>{const w=e.target.closest('[data-f]')?.dataset.f;if(!w)return;k.hidden=true;if(w==='ja')void lageplanHolen(studie)};
  }
  $('[data-raum]').onclick=()=>{if(raum.auf)raum.schliesse();else void raum.oeffne()};
  /* Der Lageplan der Machbarkeit unter der Skizze: Grundstück, Baugrenzen, Nachbarn, Straßen, im Maßstab. Ist er schon da, kommt er auf den Stand der Studie. */
  async function lageplanHolen(studie=null){
    if(!skizze.project_id)return melde('Den Lageplan gibt es im Skizzenbuch eines Projekts.');melde('Der Lageplan wird geholt …',{ms:20000});
    try{
      const {data,error}=await sb.from('office_machbarkeiten').select('id,titel,state,updated_at').eq('project_id',skizze.project_id).eq('archiviert',false).order('updated_at',{ascending:false}).limit(12);if(error)throw Error(error.message);
      const l=(data||[]).map(x=>({x,u:R.lageAus({id:x.id,titel:x.titel,state:x.state})})).filter(q=>q.u&&(!studie||q.x.id===studie));if(!l.length){melde('Dazu braucht es eine Studie mit Grundstück oder Baufenster. Sie entsteht im Reiter «Machbarkeit».',{ms:7000});return false}
      let w=l[0];if(l.length>1){melde('');const q=dialog('<h2>Welcher Lageplan?</h2><div class="sz-studien">'+l.map((y,i)=>'<button type="button" class="sz-zeile" data-i="'+i+'">'+I.blaetter+'<span>'+esc(y.x.titel)+'<small>Stand '+uhrzeit(y.x.updated_at)+'</small></span></button>').join('')+'</div><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button></div>');w=await new Promise(ok=>{q.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){q.wert=l[+b.dataset.i];q.close()}});q.addEventListener('close',()=>ok(q.wert||null))});if(!w)return false}
      const u=w.u,leer=!d().dinge.size,da=d().seite.massstab,f=da?u.massstab/da:1,alt=R.grund(d()),ops=[],i=K.kennung(),neu={...u,w:K.rund(u.w*f),v:K.rund(u.v*f),massstab:da||u.massstab,d:0};if(!da)ops.push(['s',{massstab:u.massstab}]);if(leer&&d().seite.papier!=='blanko')ops.push(['s',{papier:'blanko'}]);
      if(alt?.art==='lage'){const k=alt.w/alt.geo[2],p=R.zuPapier({...alt,d:0},[u.geo[0],u.geo[1]]),{a,art,fest,...rest}=neu;ops.push(['~',alt.i,{...rest,x:K.rund(p[0]),y:K.rund(p[1]),w:K.rund(u.geo[2]*k),v:K.rund(u.geo[3]*k),massstab:alt.massstab,d:alt.d||0}])}
      else{const s0=tafel.sichtbar();ops.push(['+',{i,b:d().blaetter[0].id,...neu,x:leer?0:K.rund((s0[0]+s0[2]-neu.w)/2),y:leer?0:K.rund((s0[1]+s0[3]-neu.v)/2)}])}
      tu(ops);if(alt?.art!=='lage')zeigeGrundstueck();if(!s(skizze.titel).trim()&&leer)void benenne('Baukörper auf dem Lageplan');z.werkzeug='bau';setzeGeraet();zeigeRaumknopf();if(alt?.art==='lage')void raum.vorbereiten(true).catch(()=>{});
      melde(alt?.art==='lage'?'Der Lageplan ist auf dem Stand der Studie.':grob?'Zeichnen Sie ein Haus: den Umriss, zwei Seiten oder nur die Diagonale.':'Zeichnen Sie ein Haus: den Umriss, zwei Seiten oder nur die Diagonale. Noch einmal auf das Werkzeug tippen stellt Geschosse und Dach ein.',{ms:7000});return true;
    }catch(e){console.warn('Lageplan',e);melde('Der Lageplan lässt sich nicht holen: '+s(e?.message),{ms:7000});return false}
  }
  // Der Blick auf das Grundstück mit etwas Umgebung, nicht auf den ganzen Lageplan
  function grundstueck(){const x=R.grund(d());if(x?.art!=='lage')return null;let k=K.leer();for(const [art,,,p] of x.f)if(art==='grundstueck'||art==='baufenster')for(let i=0;i<p.length;i+=2){const q=[x.x+p[i]/100/x.geo[2]*x.w,x.y+p[i+1]/100/x.geo[3]*x.v];k=K.vereint(k,[...q,...q])}return K.istLeer(k)?null:k}
  function zeigeGrundstueck(){const k=grundstueck(),x=R.grund(d());if(k)tafel.passe(K.weiter(k,(innerWidth<700?3:8)*R.mmJeMeter(x)),{rand:14,oben:64,unten:$('.sz-dock').offsetHeight+10,hoechstens:grundzoom*2.4})}
  const quadratisch=(k,f)=>{let w=k[2]-k[0],hh=k[3]-k[1];const mx=(k[0]+k[2])/2,my=(k[1]+k[3])/2;if(w/hh<f)w=hh*f;else hh=w/f;w*=1.06;hh*=1.06;return [mx-w/2,my-hh/2,mx+w/2,my+hh/2]};

  // ---------- Unterlagen ----------
  async function unterlage({datei=null,datei_id=null,plan=null},{leer=!d().dinge.size,versatz=0}={}){
    let u=null;melde('Die Unterlage wird geladen …',{ms:60000});
    try{
      if(!datei){const b=await V.holDatei(sb,{datei:datei_id});datei=new File([b],plan?.name||b.name||'Unterlage',{type:b.type||''})}
      u=await U.lies(datei);let seiten=[1];if(u.seiten>1){melde('');seiten=await seitenWahl(u);if(!seiten?.length)return false}
      const pdf=u.art==='pdf',kopf=pdf?await u.kopf(seiten[0]):null,m=K.massstabAus(plan?.massstab)||kopf?.m||0,da=d().seite.massstab,f=m&&da&&m!==da?m/da:1,sicht=tafel.sichtbar(),sw=sicht[2]-sicht[0],sh=sicht[3]-sicht[1];
      let x=leer?0:(sicht[0]+sicht[2])/2,y=leer?0:(sicht[1]+sicht[3])/2;const ops=[],ids=[],lokal=datei_id?null:'l'+K.kennung(12);
      if(m&&!da)ops.push(['s',{massstab:m}]);if(leer&&pdf&&d().seite.papier!=='blanko')ops.push(['s',{papier:'blanko'}]);
      for(const [n,seite] of seiten.entries()){
        const g=await u.groesse(seite);let w,v;if(pdf){w=g[0]*f;v=g[1]*f}else{w=leer?200:Math.min(200,sw*.6,sh*.6*g[0]/g[1]);v=w*g[1]/g[0]}
        const px=leer?x:x-(n?0:w/2)+versatz,py=leer?y:y-v/2+versatz,i=K.kennung();ids.push(i);
        ops.push(['+',{i,a:'u',b:pdf?d().blaetter[0].id:aktiv().id,x:K.rund(px),y:K.rund(py),w:K.rund(w),v:K.rund(v),d:0,art:u.art,...(seite>1?{seite}:{}),name:s(plan?.titel||u.datei.name).slice(0,120),...(datei_id?{datei:datei_id}:{lokal}),...(pdf?{plan:1}:{}),...(leer||pdf?{fest:1}:{}),...(m?{mass:m}:{}),...(plan?.nummer||kopf?.nummer?{nummer:s(plan?.nummer||kopf.nummer).slice(0,60)}:{}),...(plan?.index||kopf?.index?{index:s(plan?.index||kopf.index).slice(0,12)}:{})}]);x=px+w+10;
      }
      for(const o of ops)if(o[0]==='+')lager.gib(o[1],u.datei);tu(ops);
      if(lokal)sitz.datei({lokal,blob:u.datei,name:u.datei.name||'Unterlage',ding:ids[0]});
      if(leer||pdf)zeigeUnterlage(ids);else{z.werkzeug='lasso';setzeGeraet();tafel.waehle(ids)}
      if(!s(skizze.titel).trim()&&leer&&pdf)void benenne([plan?.nummer||kopf?.nummer,plan?.titel||kopf?.titel].filter(Boolean).join(' · ')||u.datei.name.replace(/\.[^.]+$/,''));
      melde(f!==1?'Der Plan ist in 1:'+mz(m)+' gezeichnet und liegt jetzt in 1:'+mz(da)+', passend zur Skizze.':m&&!da?'Maßstab aus dem Plan übernommen: 1:'+mz(m)+'.':pdf&&!da&&!m?'Im Plan steht kein Maßstab. Über das Lineal oben lässt er sich an einer Strecke einstellen.':'',{ms:5200});return true;
    }catch(e){console.warn('Unterlage',e);melde(e?.message||'Die Unterlage lässt sich nicht laden.',{ms:7000});return false}finally{u?.schliesse()}
  }
  function zeigeUnterlage(ids){let k=K.leer();for(const i of ids)k=K.vereint(k,K.ausmass(d().dinge.get(i)));const dock=$('.sz-dock').offsetHeight;tafel.passe(k,{rand:18,oben:64,unten:dock+10,sanft:false,hoechstens:grundzoom*2.4})}
  function dateiDa({lokal,datei,pfad}){
    const l=[...d().dinge.values()].filter(x=>x.lokal===lokal),neuer={lokal:null,...(datei?{datei}:{pfad})};if(l[0]){const x={...l[0],...neuer};delete x.lokal;lager.umbenannt(lokal,x)}
    // auch in «Rückgängig» und «Wiederholen» steht ab jetzt die gesicherte Datei
    for(const e of [...undo,...redo])for(const liste of [e.ops,e.weg])for(const o of liste)if(o[0]==='+'&&o[1].lokal===lokal){delete o[1].lokal;Object.assign(o[1],datei?{datei}:{pfad})}
    if(l.length)leise(l.map(x=>['~',x.i,neuer]));void merkeStand();
  }
  async function seitenWahl(u){
    const n=Math.min(u.seiten,60),dlg=dialog(`<h2>Welches Blatt?</h2><p>Das PDF hat ${u.seiten} Seiten.</p><div class="sz-seiten">${Array.from({length:n},(_,i)=>`<button type="button" data-seite="${i+1}"><span class="sz-seitenbild"></span>${i+1}</button>`).join('')}</div><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="button" class="btn" data-alle>${u.seiten>12?'Die ersten 12 nebeneinander':'Alle nebeneinander'}</button></div>`,{breit:true});
    let zuEnde=false;void (async()=>{for(let k=1;k<=n&&!zuEnde;k++)try{const c=await u.bild(k,260);if(!zuEnde)dlg.querySelector('[data-seite="'+k+'"] span').replaceChildren(c)}catch{}})();
    return new Promise(ok=>{dlg.onclick=e=>{const t=e.target.closest('[data-seite]');if(t){dlg.wert=[+t.dataset.seite];dlg.close()}if(e.target.closest('[data-alle]')){dlg.wert=Array.from({length:Math.min(12,u.seiten)},(_,i)=>i+1);dlg.close()}};dlg.addEventListener('close',()=>{zuEnde=true;ok(dlg.wert||null)})});
  }
  async function unterlageHolen(){
    zu();const w=await window.TBA_SKIZZE_AUSWAHL.waehle({sb,projekt,ich,dialog});if(!w)return;
    if(w.lageplan)return lageplanHolen();if(w.dateien)return mehrere(w.dateien);await unterlage(w);
  }
  async function mehrere(l){const leer=!d().dinge.size;for(const [i,f] of [...l].slice(0,12).entries())await unterlage({datei:f},{leer:leer&&i===0,versatz:i*8})}

  // ---------- Maßstab ----------
  function massstabBlase(anker){
    const m=d().seite.massstab,b=auf(anker,`<div class="sz-zweier"><button type="button" data-lineal aria-pressed="${hilfen.hatLineal}">${I.massstab}<span>Lineal</span></button><button type="button" data-achse aria-pressed="${hilfen.hatAchse}">${I.spiegeln}<span>Symmetrie</span></button></div><div class="sz-kopf"><strong>Maßstab</strong>${m?'<span>1:'+mz(m)+'</span>':''}</div><p class="sz-hilfe">${m?'Ein Zentimeter auf dem Papier sind '+K.meter(10,m)+'. Maße, Flächen und Schablonen richten sich danach.':'Mit einem Maßstab misst der Stift in Metern, und Möbel und Menschen kommen in ihrer wirklichen Größe.'}</p><div class="sz-massliste">${MASSSTAEBE.map(x=>`<button type="button" data-m="${x}" aria-pressed="${m===x}">1:${mz(x)}</button>`).join('')}</div><form class="sz-massfrei"><span>1 :</span><input inputmode="decimal" name="m" aria-label="Eigener Maßstab" placeholder="z. B. 250" autocomplete="off"><button type="submit">Setzen</button></form><button type="button" class="sz-zeile" data-eichen>${I.mass}<span>An einer bekannten Strecke einstellen<small>Für Fotos und Scans: eine Strecke nachziehen und ihre Länge nennen.</small></span></button>${m?`<button type="button" class="sz-zeile" data-ohne>${I.weg}<span>Ohne Maßstab</span></button>`:''}`);if(!b)return;
    const setz=x=>{zu();if(x!==d().seite.massstab)tu([['s',{massstab:x}]]);melde(x?'Die Skizze ist jetzt in 1:'+mz(x)+'.':'Die Skizze hat keinen Maßstab mehr.')};
    b.onclick=e=>{const t=e.target.closest('button');if(!t)return;if('lineal' in t.dataset){zu();hilfen.lineal(!hilfen.hatLineal);return}if('achse' in t.dataset){zu();hilfen.achse(!hilfen.hatAchse);if(hilfen.hatAchse)melde('Was Sie jetzt zeichnen, entsteht auf beiden Seiten.');return}if(t.dataset.m)setz(+t.dataset.m);if('ohne' in t.dataset)setz(0);if('eichen' in t.dataset){zu();z.werkzeug='strecke';setzeGeraet();melde('Ziehen Sie eine Strecke nach, deren Länge Sie kennen: eine Tür, eine Maßkette, eine Hauskante.',{ms:9000})}};
    b.querySelector('form').onsubmit=e=>{e.preventDefault();const x=Number(s(e.target.m.value).replace(/^\s*1\s*:/,'').replace(/\./g,'').replace(',','.'));if(x>0&&x<=200000)setz(K.rund(x,2));else e.target.m.focus()};
  }
  async function eiche({a,b}){
    const mm=K.abstand(a,b),t=await frage({titel:'Wie lang ist diese Strecke in Wirklichkeit?',hinweis:'In Metern, zum Beispiel 0,90 für eine Tür. Auch «90 cm» geht.',wert:'',knopf:'Maßstab setzen',platz:'z. B. 4,25',zahl:true});z.werkzeug=zuletzt;setzeGeraet();if(!t)return;
    const l=K.meterAus(t);if(!l)return melde('Die Länge ließ sich nicht lesen. Bitte noch einmal, zum Beispiel «4,25».');const m=K.eichen(mm,l);tu([['s',{massstab:m}]]);melde('Maßstab 1:'+mz(m)+'. '+K.meter(mm,m)+' stimmen jetzt.',{rueck:zurueckNehmen});
  }

  // ---------- Text ----------
  let feld=null;
  function schreibe(p,x=null){
    textZu();const g=x?x.g:K.rund(z.stifte.text.g*grundzoom/tafel.sicht.z,3),t=el('<textarea class="sz-text" rows="1" spellcheck="true" lang="de" aria-label="Text"></textarea>');t.value=x?x.t:'';t.style.color=x?x.c:farbeVon('text');feld={t,p:[p[0],x?p[1]:p[1]-g*.6],g,x};h.append(t);
    // Rechts am Bildschirm bricht die Zeile um; beginnt der Text knapp vor dem Rand, rückt das Blatt vorher zur Seite.
    const links=()=>tafel.schirm(feld.p)[0],fehlt=Math.min(300,tafel.breite*.62)-(tafel.breite-14-links());if(!x&&fehlt>0){const v=tafel.sicht;tafel.bewege(v.z,v.x-fehlt,v.y,{ruhig:true})}
    const wachse=()=>{t.style.whiteSpace='pre';t.style.width=t.style.height='1px';const w=t.scrollWidth+8,frei=tafel.breite-14-links();feld.frei=frei>=120&&w>frei?frei:0;if(feld.frei)t.style.whiteSpace='pre-wrap';t.style.width=Math.max(60,feld.frei||w)+'px';t.style.height=t.scrollHeight+'px'};
    feld.wachse=wachse;t.addEventListener('input',wachse);setzeText();if(x){K.beiseite(d(),x.i);tafel.neu(K.ausmass(x))}t.focus();
    t.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();textZu()}e.stopPropagation()});t.addEventListener('blur',()=>setTimeout(()=>{if(feld?.t===t)textZu()},120));
  }
  function setzeText(){if(!feld)return;const q=tafel.schirm(feld.p),r=flaeche.getBoundingClientRect(),o=h.getBoundingClientRect();feld.t.style.left=q[0]+r.left-o.left+'px';feld.t.style.top=q[1]+r.top-o.top+'px';feld.t.style.fontSize=feld.g*tafel.sicht.z+'px';feld.wachse?.()}
  function textZu(){
    if(!feld)return;const {t,p,g,x,frei}=feld,roh=t.value.replace(/\s+$/,'');feld=null;
    // Die Zeilen bleiben, wie sie beim Schreiben standen.
    const c=frei?document.createElement('canvas').getContext('2d'):null;if(c)c.font=getComputedStyle(t).font;const inhalt=c?K.umbrochen(roh,frei,w=>c.measureText(w).width):roh;t.remove();
    if(x){
      const da=K.legeZurueck(d(),x.i);tafel.neu(K.ausmass(da||x));if(inhalt===x.t)return;
      // Hat ihn jemand in der Zeit gelöscht, geht das Geschriebene nicht verloren: Es kommt als neuer Text.
      if(!da){const {_z,_l,z:_h,...alt}=x;if(inhalt)tu([['+',{...alt,i:K.kennung(),t:inhalt}]]);return}
      tu(inhalt?[['~',x.i,{t:inhalt}]]:[['-',x.i]]);return;
    }
    if(inhalt.trim())tu([['+',{i:K.kennung(),a:'t',b:aktiv().id,x:K.rund(p[0]),y:K.rund(p[1]),t:inhalt.slice(0,4000),g,c:farbeVon('text')}]]);
  }

  // ---------- Auswahl ----------
  const kopieVon=(x,mehr={})=>{const {_z,_l,_war,z:_h,...y}=x;return {...y,...mehr,i:K.kennung()}};
  const kopien=(l,mehr={})=>{const neu=l.map(x=>({x,k:kopieVon(x,mehr)})),id=new Map(neu.map(q=>[q.x.i,q.k.i])),gr=new Map();for(const {k} of neu){if(k.an&&id.has(k.an))k.an=id.get(k.an);if(k.gr){if(!gr.has(k.gr))gr.set(k.gr,K.kennung(6));k.gr=gr.get(k.gr)}}return neu};
  let ablage=merker.lies('ablage',null);
  function zeigeAuswahl(){
    const l=tafel.gewaehlt(),e=$('[data-auswahl]');for(const x of d().dinge.values())if(x.a==='u'&&!x.fest&&x._war&&!tafel.wahl.includes(x.i)){delete x._war;leise([['~',x.i,{fest:1}]])}
    if(!l.length){e.hidden=true;return}for(const x of l)if(x.a==='u')x._war=true;
    const ein=l.length===1?l[0]:null,mehrere=d().blaetter.length>1,farbig=l.some(x=>x.c);
    e.innerHTML=(ein?.a==='t'?`<button type="button" data-bearbeiten>${I.stift}<span>Bearbeiten</span></button>`:'')+(ein?.a==='m'?`<button type="button" data-marke>${I.marke}<span>Öffnen</span></button>`:'')+(ein?.a==='u'?`<button type="button" data-festlegen>${I.haken}<span>Festlegen</span></button>`:'')+(farbig?`<button type="button" data-umfaerben aria-label="Farbe" aria-expanded="false"><i class="sz-punkt" style="--tinte:${esc(l.find(x=>x.c).c)}"></i></button>`:'')+`<button type="button" data-kopieren aria-label="Duplizieren" title="Duplizieren">${I.kopie}</button>`+(l.some(x=>x.a!=='u')?`<button type="button" data-spiegeln aria-label="Spiegeln" title="Spiegeln" aria-expanded="false">${I.spiegeln}</button>`:'')+(l.every(x=>x.a==='f')?`<button type="button" data-fuellung aria-label="Füllung" title="Füllung" aria-expanded="false">${I.fuellen}</button>`:'')+(l.some(x=>['s','g','f'].includes(x.a))&&R.grund(d())?`<button type="button" data-alsbau aria-label="Als Baukörper" title="Als Baukörper">${I.bau}</button>`:'')+(l.length<200&&l.every(x=>['k','u','e'].includes(x.a))?`<button type="button" data-vierteln aria-label="Um 90 Grad drehen" title="Um 90 Grad drehen">${I.dreh}</button>`:'')+(mehrere?`<button type="button" data-aufblatt aria-label="Auf ein anderes Blatt" title="Auf ein anderes Blatt" aria-expanded="false">${I.blaetter}</button>`:'')+`<button type="button" data-vorn aria-label="Nach vorn" title="Nach vorn">${I.vorn}</button><button type="button" data-loeschen aria-label="Löschen" title="Löschen">${I.weg}</button>`;e.hidden=false;
  }
  function setzeAuswahl({a,c,schwebt}){const e=$('[data-auswahl]');if(e.hidden)return;e.classList.toggle('schwebt',schwebt);const r=h.getBoundingClientRect(),w=e.offsetWidth,hh=e.offsetHeight,x=K.klemme((a[0]+c[0])/2-w/2,10,Math.max(10,r.width-w-10));let y=a[1]-hh-52;if(y<60)y=Math.min(c[1]+20,r.height-hh-$('.sz-dock').offsetHeight-14);e.style.transform='translate('+Math.round(x)+'px,'+Math.round(Math.max(60,y))+'px)';if(!schwebt)meldungFrei()}
  // Wie nah an der Achse als «auf ihr» gilt: sechs Zentimeter, ohne Maßstab ein guter halber Millimeter
  const nahAchse=()=>{const x=R.grund(d());return x?.06*R.mmJeMeter(x):.6};
  function spiegele(art){
    const l=tafel.gewaehlt();if(!l.length)return;let k=K.leer();for(const x of l)k=K.vereint(k,K.ausmass(x));const m=[(k[0]+k[2])/2,(k[1]+k[3])/2],waende=l.filter(x=>x.e==='wand').flatMap(x=>[x.ax[0],x.ax[2]]);
    // Daneben: Bei Wänden liegt die Achse in der letzten Wand, die beide Hälften dann teilen.
    const kopie=art==='kopie'||art==='neben',achse=art==='achse'||art==='kopie'?tafel.achse:{p:art==='neben'?[waende.length?Math.max(...waende):k[2]+2,m[1]]:m,w:art==='ou'?0:Math.PI/2};if(!achse)return;
    const r=SP.schritte(l,achse,{kopie,alle:K.reihe(d(),l[0].b),nah:nahAchse()});if(r.ops.length)tu(r.ops);if(r.neu.length)tafel.waehle(r.neu);else zeigeAuswahl();if(!r.ops.length)melde('Das ist auf beiden Seiten schon gleich.');else if(r.ohne)melde(r.ohne===1?'Eines davon lässt sich nicht spiegeln.':r.ohne+' davon lassen sich nicht spiegeln.');
  }
  // Symmetrie beim Bauen: Wände, Öffnungen, Decken, Treppen und Dächer entstehen auf beiden Seiten.
  const beidseits=ops=>{if(!tafel.achse)return ops;const neu=ops.filter(o=>o[0]==='+'&&o[1].a==='e'&&o[1].e!=='haus'&&o[1].e!=='raum').map(o=>o[1]);return neu.length?[...ops,...SP.schritte(neu,tafel.achse,{kopie:true,alle:[...K.reihe(d(),neu[0].b),...neu],nah:nahAchse()}).ops]:ops};
  function duplizieren(dx=5){const l=tafel.gewaehlt();if(!l.length)return;const neu=kopien(K.reihe(d()).filter(x=>l.includes(x)));tu(neu.map(({x,k})=>['+',{...k,fest:undefined,...K.versetzt(x,[1,0,0,1,dx,dx])}].map(o=>o&&typeof o==='object'?JSON.parse(JSON.stringify(o)):o)));tafel.waehle(neu.map(q=>q.k.i))}
  function kopieren(){const l=tafel.gewaehlt();if(!l.length)return false;ablage={von:skizze.id,projekt:skizze.project_id||'',dinge:K.reihe(d()).filter(x=>l.includes(x)).map(({_z,_l,_war,z:_h,...x})=>x)};merker.schreib('ablage',ablage);melde(l.length===1?'Kopiert.':l.length+' Dinge kopiert.');return true}
  function einfuegen(p=null){
    if(!ablage?.dinge?.length)return false;const fremd=ablage.projekt!==(skizze.project_id||''),l=ablage.dinge.filter(x=>x.a!=='u'||!fremd&&!x.lokal);if(!l.length){melde('Unterlagen lassen sich nicht in ein anderes Buch kopieren.');return true}let k=K.leer();for(const x of l)k=K.vereint(k,K.ausmass(x));const m=p||tafel.welt(tafel.breite/2,tafel.hoehe/2),dx=m[0]-(k[0]+k[2])/2,dy=m[1]-(k[1]+k[3])/2,ids=[];
    tu(kopien(l,{b:aktiv().id}).map(({x,k:y})=>{ids.push(y.i);delete y.fest;return ['+',{...y,...K.versetzt(x,[1,0,0,1,dx,dy])}]}));z.werkzeug='lasso';setzeGeraet();tafel.waehle(ids);return true;
  }
  function zeigeEinfuegen(q){const e=$('[data-auswahl]'),p=tafel.welt(...q);e.innerHTML='<button type="button" data-einfuegen>'+I.kopie+'<span>Einfügen</span></button>';e.hidden=false;e.style.transform='translate('+Math.round(K.klemme(q[0]-50,10,tafel.breite-120))+'px,'+Math.round(Math.max(60,q[1]-58))+'px)';e.querySelector('button').onclick=()=>{e.hidden=true;einfuegen(p)};setTimeout(()=>{if(!tafel.wahl.length)e.hidden=true},3500)}
  const loeschen=()=>{const l=tafel.gewaehlt();if(!l.length)return;tu(l.map(x=>['-',x.i]));melde(l.length===1?'Gelöscht.':l.length+' Dinge gelöscht.',{rueck:zurueckNehmen})};
  $('[data-auswahl]').addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;const l=tafel.gewaehlt(),x=t.dataset;if(!l.length)return;
    if('bearbeiten' in x){const y=l[0];tafel.waehle([]);schreibe([y.x,y.y],y)}
    if('marke' in x){const m=l[0].i;tafel.waehle([]);marken.zeige(m);return}
    if('alsbau' in x){const vor=[...l];tafel.waehle([]);if(bauen.ausStrichen(vor)){z.werkzeug='bau';setzeGeraet()}return}
    if('festlegen' in x)tafel.waehle([]);if('kopieren' in x)duplizieren();if('loeschen' in x)loeschen();
    if('spiegeln' in x){const b=auf(t,'<div class="sz-kopf"><strong>Spiegeln</strong></div>'+[['lr','Links und rechts'],['ou','Oben und unten'],...(tafel.achse?[['achse','An der Symmetrieachse'],['kopie','Kopie auf die andere Seite','An der Symmetrieachse; was sie berührt, wird eins']]:[['neben','Kopie daneben','Rechts angesetzt, wie die Nachbarwohnung']])].map(([k,n,u])=>`<button type="button" class="sz-zeile" data-sp="${k}">${I.spiegeln}<span>${n}${u?'<small>'+u+'</small>':''}</span></button>`).join(''));if(b)b.onclick=f=>{const q=f.target.closest('[data-sp]');if(q){zu();spiegele(q.dataset.sp)}};return}
    if('fuellung' in x){const e=l[0],jetzt=e.mu||(e.o>.9?'voll':'ton'),b=auf(t,'<div class="sz-fuellung" role="group" aria-label="Füllung"><span>Füllung</span>'+H.FUELLUNGEN.map(([k,n])=>`<button type="button" data-fuell="${k}" aria-label="${n}" title="${n}" aria-pressed="${jetzt===k}"><i class="${k}"></i></button>`).join('')+'</div>'+(e.mu?'<div class="sz-fuellung" role="group" aria-label="Schraffur"><span>Schraffur</span><button type="button" data-ab="0.75" title="Enger">Enger</button><button type="button" data-ab="1.3334" title="Weiter">Weiter</button><button type="button" data-mw aria-label="Richtung wechseln" title="Richtung wechseln">'+I.dreh+'</button></div>':''));if(b)b.onclick=f=>{const q=f.target.closest('button');if(!q)return;const s0=q.dataset,w=tafel.gewaehlt().filter(y=>y.a==='f');if(s0.fuell){zu();tu(w.map(y=>['~',y.i,{...H.fuellung(s0.fuell,tafel.sicht.z),...(y.mu&&H.fuellung(s0.fuell,1).mu?{ab:y.ab,g:y.g}:{})}]));zeigeAuswahl()}else if(s0.ab)tu(w.filter(y=>y.mu).map(y=>['~',y.i,{ab:K.rund(y.ab*s0.ab,4)}]));else if('mw' in s0)tu(w.filter(y=>y.mu).map(y=>['~',y.i,{mw:(y.mw??45)===45?135:null}]))};return}
    if('vierteln' in x){const k=tafel.wahlKasten(),m=K.um((k[0]+k[2])/2,(k[1]+k[3])/2,1,Math.PI/2);tu(l.map(y=>['~',y.i,K.versetzt(y,m)]))}
    if('vorn' in x)tu(K.reihe(d()).filter(y=>l.includes(y)).map((y,i)=>['~',y.i,{z:d().hoch+1+i}]))
    if('umfaerben' in x){const b=auf(t,palette(''));if(b)b.farbe=c=>{tu(tafel.gewaehlt().filter(y=>y.c).map(y=>['~',y.i,{c:M.farbe(c)}]));t.querySelector('i').style.setProperty('--tinte',M.farbe(c))}}
    if('aufblatt' in x){const b=auf(t,'<div class="sz-kopf"><strong>Auf welches Blatt?</strong></div>'+[...d().blaetter].reverse().map(q=>`<button type="button" class="sz-zeile" data-ziel="${q.id}">${I.blaetter}<span>${esc(blattname(q))}</span></button>`).join(''));if(b)b.onclick=f=>{const q=f.target.closest('[data-ziel]');if(!q)return;zu();tu(tafel.gewaehlt().map(y=>['~',y.i,{b:q.dataset.ziel}]));tafel.blatt=q.dataset.ziel;tafel.waehle([])}}
  });

  // ---------- Mehr ----------
  function mehrBlase(anker){
    const A=window.TBA_SKIZZE_AUSGABE,b=auf(anker,`<button type="button" class="sz-zeile" data-papier>${I.farbe}<span>Papier</span></button><button type="button" class="sz-zeile" data-mass>${I.massstab}<span>Maßstab</span></button><hr><button type="button" class="sz-zeile" data-aus="teilen">${I.pfeil}<span>Teilen oder herunterladen<small>Als Bild oder PDF, auch auf dem Plan</small></span></button>${projekt?`<button type="button" class="sz-zeile" data-aus="desktop">${I.bild}<span>In den Desktop legen<small>Als PDF im Ordner «Skizzen»</small></span></button><button type="button" class="sz-zeile" data-aus="verschicken">${I.brief}<span>Verschicken<small>Als PDF, mit Empfängern und Nachricht im Austausch</small></span></button>`:''}<button type="button" class="sz-zeile" data-aus="ablage">${I.kopie}<span>Als Bild kopieren</span></button><hr><button type="button" class="sz-zeile" data-suchen>${I.suche}<span>In der Skizze suchen<small>Auch, was von Hand geschrieben ist</small></span></button><button type="button" class="sz-zeile" data-entstehung>${I.redo}<span>Entstehung ansehen<small>Strich für Strich, wie die Skizze gewachsen ist</small></span></button><button type="button" class="sz-zeile" data-name>${I.stift}<span>Umbenennen</span></button><label class="sz-schalter"><input type="checkbox" data-finger ${tafel.fingerZeichnet||!tafel.nurStift?'checked':''}><span>Mit dem Finger zeichnen<small>Aus: Finger schieben und zoomen, der Stift zeichnet.</small></span></label><div class="sz-deck sz-randwahl"><span>Regler am Rand</span><div class="sz-segmente">${[['links','Links'],['rechts','Rechts'],['aus','Aus']].map(([k,n])=>`<button type="button" data-rand="${k}" aria-pressed="${(z.rand===false?'aus':z.rand||'links')===k}">${n}</button>`).join('')}</div></div><button type="button" class="sz-zeile" data-nur>${I.kahl}<span>Nur die Zeichnung zeigen</span></button><button type="button" class="sz-zeile" data-hilfe>${I.text}<span>Gesten und Tasten</span></button>`);if(!b)return;
    b.querySelector('[data-finger]').onchange=e=>{z.finger=e.target.checked;fingerRegel();sichere()};
    b.onclick=e=>{const t=e.target.closest('button');if(!t)return;const x=t.dataset;if('papier' in x){zu();papierBlase(anker)}if('mass' in x){zu();massstabBlase(anker)}if('name' in x){zu();void umbenennen()}if('suchen' in x){zu();suchBlase(anker)}if('hilfe' in x){zu();hilfe()}if('nur' in x)kahl(true);if(x.rand){z.rand=x.rand==='aus'?false:x.rand;setzeGeraet();b.querySelectorAll('[data-rand]').forEach(q=>q.setAttribute('aria-pressed',q===t))}if('entstehung' in x){zu();void A.entstehung({sb,skizze,h,lager,el,I})}
      if(x.aus){zu();void A.oeffne(x.aus,{sb,ich,projekt,skizze,d:d(),lager,dialog,melde,titel:titel(),feld:null,geschoss:Number.isInteger(aktiv().ge)?aktiv().ge:undefined,dateiName:dateiName(),marken:marken.fuerListe,fort})}};
  }
  // Ein Name, den jedes System annimmt: Sonderzeichen werden zu Leerzeichen, der Tag ist der hiesige.
  const dateiName=()=>[projekt?.number,titel()==='Ohne Titel'?'Skizze':titel()].filter(Boolean).map(t=>s(t).normalize('NFC').replace(/[^\p{L}\p{N}._-]+/gu,' ').replace(/^[ .-]+|[ .-]+$/g,'').slice(0,90).trim()).filter(Boolean).concat(new Date().toLocaleDateString('sv-SE')).join('_');
  function papierBlase(anker){
    const b=auf(anker,'',{klasse:'sz-papierwahl'});if(!b)return;
    const zeig=()=>{const e=d().seite,muster=p=>{const q=K.dokument();q.seite={...e,papier:p,weite:0,flucht:[[24,14]]};return M.bild(q,{lang:120,feld:[0,0,48,34]}).bild.toDataURL()};b.innerHTML=`<div class="sz-kopf"><strong>Papier</strong></div><div class="sz-papiere">${PAPIERE.map(([k,n])=>`<button type="button" data-p="${k}" aria-pressed="${(e.papier||'blanko')===k}"><img alt="" src="${muster(k)}"><span>${n}</span></button>`).join('')}</div><div class="sz-toene">${TOENE.map(([k,n])=>`<button type="button" data-ton="${k}" aria-pressed="${(e.ton||'weiss')===k}" style="--tinte:${M.farbe(k)}"><i></i>${n}</button>`).join('')}</div>${['karo','punkte','linien','iso'].includes(e.papier)?`<label class="sz-regler sz-deck"><span>Weite ${dual(e.weite||(e.papier==='linien'?8:5))} mm</span><input type="range" min="2" max="20" step="1" value="${e.weite||(e.papier==='linien'?8:5)}" data-weite></label>`:''}${e.papier==='flucht'?`<div class="sz-knoepfe"><button type="button" data-flucht="1">Ein Fluchtpunkt</button><button type="button" data-flucht="2">Zwei Fluchtpunkte</button></div><p class="sz-hilfe">Linien mit «Formen» oder nach kurzem Stillhalten laufen genau auf die Fluchtpunkte zu.</p>`:''}`;platziere(b,anker)};
    const fluchten=n=>{const f=tafel.sichtbar(),y=f[1]+(f[3]-f[1])*.42,w=f[2]-f[0],m=(f[0]+f[2])/2;return n===1?[[K.rund(m,1),K.rund(y,1)]]:[[K.rund(m-w*.75,1),K.rund(y,1)],[K.rund(m+w*.75,1),K.rund(y,1)]]};zeig();
    b.onclick=e=>{const t=e.target.closest('button');if(!t)return;const x=t.dataset;if(x.p)tu([['s',{papier:x.p,weite:x.p==='linien'?8:5,...(x.p==='flucht'&&!d().seite.flucht?.length?{flucht:fluchten(2)}:{})}]]);if(x.ton)tu([['s',{ton:x.ton}]]);if(x.flucht)tu([['s',{flucht:fluchten(+x.flucht)}]]);setzeGeraet();zeig()};b.onchange=e=>{if(e.target.dataset.weite!==undefined){tu([['s',{weite:+e.target.value}]]);zeig()}};
  }
  function hilfe(){dialog(`<h2>Gesten und Tasten</h2><div class="sz-hilfeliste"><h3>Mit Stift und Finger</h3><dl><dt>Stift</dt><dd>zeichnet, der Handballen zählt nicht</dd><dt>Zwei Finger</dt><dd>schieben und zoomen</dd><dt>Zwei Finger tippen</dt><dd>rückgängig, drei Finger: wiederholen, vier: nur die Zeichnung</dd><dt>Still halten am Ende eines Strichs</dt><dd>macht daraus eine Linie, einen Kreis, ein Rechteck; danach lässt sich die Form noch ziehen</dd><dt>Finger liegen lassen</dt><dd>nimmt die Farbe dieser Stelle auf</dd><dt>Bleistift flach halten</dt><dd>schattiert</dd></dl><h3>Baukörper</h3><dl><dt>Zeichnen</dt><dd>den Umriss, zwei Seiten oder nur die Diagonale; es wird ein gerades Haus</dd><dt>Im Haus ziehen</dt><dd>verschieben; an den Punkten der Wände: größer oder kleiner; am abgesetzten Punkt: drehen</dd><dt>Umschalttaste</dt><dd>ohne Einrasten</dd></dl><h3>In der Leiste</h3><dl><dt>Auf einem Stift nach oben oder unten ziehen</dt><dd>Stärke, ebenso mit dem Regler am Rand; seitlich weggezogen stellt er feiner</dd><dt>Den gewählten Stift noch einmal antippen</dt><dd>Art, Farbe, Deckkraft und ruhige Hand; «Weiterer Stift» legt einen zweiten mit eigener Farbe und Stärke daneben</dd></dl><h3>Am Rechner</h3><dl><dt>1 bis 9, E</dt><dd>Stifte der Leiste, Radierer</dd><dt>Komma, Punkt</dt><dd>dünner, stärker</dd><dt>I, Alt und Klick</dt><dd>Farbe aus der Skizze</dd><dt>Tabulator</dt><dd>nur die Zeichnung</dd><dt>L, F, B, T, P</dt><dd>Auswählen, Formen, Bauen, Text, Marke</dd><dt>G, R, S</dt><dd>Fläche füllen, Lineal, Symmetrie</dd><dt>Umschalttaste</dt><dd>gerade Linien</dd><dt>Leertaste, mittlere Maustaste</dt><dd>Papier schieben</dd><dt>Mausrad</dt><dd>zoomen; 0 zeigt alles</dd><dt>Strg Z, Strg Umschalt Z</dt><dd>rückgängig, wiederholen</dd><dt>Strg C, V, D</dt><dd>kopieren, einfügen (auch Bilder), duplizieren</dd><dt>N</dt><dd>neues Transparentpapier</dd></dl></div><div class="sz-knopfreihe"><button type="button" class="btn btn-primary" data-nein>Schließen</button></div>`,{breit:true})}

  // ---------- Dialoge ----------
  function dialog(html,{breit=false}={}){const q=el('<dialog class="sz-dialog'+(breit?' breit':'')+'"></dialog>');q.innerHTML=html;document.body.append(q);q.addEventListener('close',()=>setTimeout(()=>q.remove(),0));q.addEventListener('click',e=>{if(e.target.closest('[data-nein]')||e.target===q)q.close()});q.addEventListener('keydown',e=>e.stopPropagation());q.showModal();return q}
  function frage({titel:t,wert:w='',knopf='Speichern',platz='',hinweis='',zahl=false}){const q=dialog(`<form method="dialog"><h2>${esc(t)}</h2>${hinweis?'<p>'+esc(hinweis)+'</p>':''}<input class="pb-input" name="w" value="${esc(w)}" placeholder="${esc(platz)}" autocomplete="off" maxlength="200" ${zahl?'inputmode="decimal"':''}><div class="sz-knopfreihe"><button type="button" class="btn" data-nein>Abbrechen</button><button type="submit" class="btn btn-primary">${esc(knopf)}</button></div></form>`);const i=q.querySelector('input');i.focus();i.select();return new Promise(ok=>{q.querySelector('form').onsubmit=()=>{q.wert=i.value.trim()};q.addEventListener('close',()=>ok(q.wert||''))})}
  async function benenne(t){skizze.titel=t.slice(0,200);zeigeTitel();try{await V.aendere(sb,skizze.id,{titel:skizze.titel})}catch{melde('Der Name ist noch nicht gesichert.')}}
  async function umbenennen(){const t=await frage({titel:'Skizze benennen',wert:s(skizze.titel),knopf:'Speichern',platz:'z. B. Treppe, Variante 2'});if(t&&t!==skizze.titel)await benenne(t)}

  // ---------- Stift erkannt, Finger ----------
  function fingerRegel(){tafel.nurStift=!!merker.lies('stift',false);tafel.fingerZeichnet=z.finger===true;if(z.finger===true)tafel.nurStift=false}
  function stiftDa(){if(!merker.lies('stift',false)&&z.finger!==true)melde('Ihr Stift ist da. Ab jetzt schieben die Finger das Papier.',{ms:4200});merker.schreib('stift',true);if(z.finger!==true)tafel.nurStift=true}

  // ---------- Vorschau für die Übersicht ----------
  let vorschauUhr=0,vorschauOffen=false;
  function vorschauBald(){vorschauOffen=true;clearTimeout(vorschauUhr);vorschauUhr=setTimeout(()=>void merkeStand(),6000)}
  function vorschaubild(){
    const k=K.inhalt(d());if(K.istLeer(k))return null;const w=k[2]-k[0],hh=k[3]-k[1];let f=K.weiter(k,Math.max(w,hh)*.04+2);if(hh/w>1.6)f=[f[0],f[1],f[2],f[1]+(f[2]-f[0])*1.1];f=quadratisch(f,4/3);
    for(const [lang,q] of [[720,.82],[560,.72],[420,.6]]){const t=M.bild(d(),{lang,feld:f,bilder:x=>lager.bilder(x)}).bild.toDataURL('image/jpeg',q);if(t.length<158000)return t}return null;
  }
  async function merkeStand(){
    clearTimeout(vorschauUhr);if(!fertigGeladen||!vorschauOffen)return;if(lager.laedt()&&!dicht){vorschauBald();return}vorschauOffen=false;const l=[...d().dinge.values()],un=l.filter(x=>x.a==='u'),v=vorschaubild();
    const mk=l.filter(x=>x.a==='m'),merkmale={...(mk.length?{marken:mk.length,erledigt:mk.filter(x=>x.erledigt).length}:{}),striche:l.filter(x=>x.a==='s').length,blaetter:d().blaetter.length,...(d().seite.massstab?{massstab:d().seite.massstab}:{}),...(un.length?{unterlagen:un.length,dateien:[...new Set(un.map(x=>x.datei).filter(Boolean))].slice(0,60),plaene:[...new Set(un.map(x=>[x.nummer,x.index].filter(Boolean).join(' · ')).filter(Boolean))].slice(0,20)}:{})};
    const {lesetext,...orte}=SC.packe(d(),gelesen);Object.assign(merkmale,orte);
    try{await V.aendere(sb,skizze.id,{merkmale,lesetext,vorschau:v});Object.assign(skizze,{merkmale,lesetext,vorschau:v})}catch(e){vorschauOffen=true;console.warn('Vorschau',e)}
  }

  // ---------- Knöpfe, Tasten, Ablage ----------
  $('.sz-dock').addEventListener('click',e=>{
    if(leiste.gezogen())return;const t=e.target.closest('[data-stift]'),p=e.target.closest('[data-palette]'),m=e.target.closest('[data-weitere]');if(m)return weitereBlase(m);if(p){const b=auf(p,palette(wert(fuerFarbe()).c));if(b)b.farbe=c=>{setzeFarbe(c);b.querySelectorAll('[data-farbe]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.farbe===c))};return}
    if(!t)return;const w=t.dataset.stift,schon=waehleStift(w);if(w==='form')return formBlase(t);if(w==='schablone')return schablonenBlase(t);if(w==='marke'){if(schon)marken.liste(t);return}if(!schon)return;if(w==='bau'){if(bauen.modus()==='haus')bauen.vorgabe(t);return}if(w==='radierer')radiererBlase(t);else if(L.istStift(z,w))leiste.blase(t,w);
  });
  $('[data-zurueck]').onclick=()=>void schliesse();$('[data-titel]').onclick=()=>void umbenennen();$('[data-undo]').onclick=zurueckNehmen;$('[data-redo]').onclick=wiederholen;
  $('[data-unterlage]').onclick=()=>void unterlageHolen();$('[data-blaetter]').onclick=e=>blaetterBlase(e.currentTarget);$('[data-massstab]').onclick=e=>massstabBlase(e.currentTarget);$('[data-mehr]').onclick=e=>mehrBlase(e.currentTarget);
  $('[data-zoom]').onclick=()=>zeigeAlles();$('[data-groesser]').onclick=()=>tafel.zoomeUm(tafel.breite/2,tafel.hoehe/2,1.35);$('[data-kleiner]').onclick=()=>tafel.zoomeUm(tafel.breite/2,tafel.hoehe/2,1/1.35);
  function zeigeAlles(sanft=true){const k=K.inhalt(d());if(K.istLeer(k))tafel.hundert();else tafel.passe(k,{rand:28,oben:60,unten:$('.sz-dock').offsetHeight,sanft,hoechstens:grundzoom*2})}
  const taste=e=>{
    if(e.target.closest?.('input,textarea,select,[contenteditable],dialog')||document.querySelector('dialog[open]'))return;const m=e.metaKey||e.ctrlKey,k=e.key.toLowerCase();
    if(m&&k==='f'){e.preventDefault();suchBlase($('[data-mehr]'));return}if(m&&k==='z'){e.preventDefault();e.shiftKey?wiederholen():zurueckNehmen();return}if(m&&k==='y'){e.preventDefault();wiederholen();return}if(m&&k==='d'){e.preventDefault();duplizieren();return}
    if(m&&k==='a'){e.preventDefault();z.werkzeug='lasso';setzeGeraet();tafel.waehle(K.reihe(d(),aktiv().id).filter(x=>!(x.a==='u'&&x.fest)).map(x=>x.i));return}if(m||e.altKey)return;
    if(k===','||k==='.'){leiste.staerker(k==='.'?1:-1);return}if(k==='tab'){e.preventDefault();kahl();return}if(k==='i'){pipetteAn();return}
    const w=/^[1-9]$/.test(k)?z.reihe[k-1]:{e:'radierer',l:'lasso',v:'lasso',f:'form',t:'text',p:'marke',b:'bau',h:'hand'}[k];if(w){zu();z.werkzeug=w;setzeGeraet();return}
    if(k==='m'){z.form='mass';z.werkzeug='form';setzeGeraet()}else if(k==='g'){z.form='fuellen';z.werkzeug='form';setzeGeraet();fuellHinweis()}else if(k==='r')hilfen.lineal(!hilfen.hatLineal);else if(k==='s')hilfen.achse(!hilfen.hatAchse);else if(k==='n')neuesBlatt();else if(k==='0')zeigeAlles();else if(k==='+'||k==='=')tafel.zoomeUm(tafel.breite/2,tafel.hoehe/2,1.35);else if(k==='-')tafel.zoomeUm(tafel.breite/2,tafel.hoehe/2,1/1.35);
    else if(k==='delete'||k==='backspace'){if(tafel.wahl.length){e.preventDefault();loeschen()}else if(z.werkzeug==='bau'&&bauen.loesche())e.preventDefault()}else if(k==='escape'){if(blase)zu();else if(z.werkzeug==='bau'&&bauen.wahl)bauen.waehle('');else if(tafel.wahl.length)tafel.waehle([]);else if(h.classList.contains('kahl'))kahl(false);else if(['strecke','hand','pipette'].includes(z.werkzeug)){z.werkzeug=zuletzt;setzeGeraet()}}
    else if(k.startsWith('arrow')&&tafel.wahl.length){e.preventDefault();const n=e.shiftKey?10:1,o={arrowleft:[-n,0],arrowright:[n,0],arrowup:[0,-n],arrowdown:[0,n]}[k];tu(tafel.gewaehlt().map(x=>['~',x.i,K.versetzt(x,[1,0,0,1,...o])]))}
  };
  const kopiert=e=>{if(e.target.closest?.('input,textarea,dialog'))return;if(kopieren()){e.preventDefault();if(e.type==='cut')loeschen()}};
  const eingefuegt=e=>{if(e.target.closest?.('input,textarea,dialog'))return;const f=[...e.clipboardData?.files||[]].filter(x=>U.istBild(x)||U.istPdf(x));if(f.length){e.preventDefault();void mehrere(f);return}const t=s(e.clipboardData?.getData('text/plain')).trim();if(einfuegen()){e.preventDefault();return}if(t){e.preventDefault();const g=K.rund(z.stifte.text.g*grundzoom/tafel.sicht.z,3),m=tafel.welt(tafel.breite/2-120,tafel.hoehe/3);tu([['+',{i:K.kennung(),a:'t',b:aktiv().id,x:K.rund(m[0]),y:K.rund(m[1]),t:t.slice(0,4000),g,c:farbeVon('text')}]])}};
  document.addEventListener('keydown',taste);document.addEventListener('copy',kopiert);document.addEventListener('cut',kopiert);document.addEventListener('paste',eingefuegt);
  h.addEventListener('dragover',e=>{if([...e.dataTransfer?.types||[]].includes('Files')){e.preventDefault();h.classList.add('nimmt')}});h.addEventListener('dragleave',e=>{if(!h.contains(e.relatedTarget))h.classList.remove('nimmt')});h.addEventListener('drop',e=>{const f=[...e.dataTransfer?.files||[]];h.classList.remove('nimmt');if(f.length){e.preventDefault();void mehrere(f)}});
  const druck=el('<img class="sz-druck" alt="">');const vorDruck=()=>{druck.src=M.bild(d(),{lang:3200,bilder:x=>lager.bilder(x),ohneRaster:d().seite.papier!=='linien',ohneMarken:false}).bild.toDataURL('image/jpeg',.92);document.body.append(druck)},nachDruck=()=>druck.remove();addEventListener('beforeprint',vorDruck);addEventListener('afterprint',nachDruck);

  // ---------- Los ----------
  zeigeTitel();fingerRegel();setzeGeraet();zeigeZoom();let zuGemacht=false;
  async function schliesse({ohneZurueck=false}={}){
    if(zuGemacht)return;zuGemacht=true;textZu();zu();bauen.waehle('');raum.schliesse({merken:false});await marken.fertig();dicht=true;clearTimeout(schaerfeUhr);clearTimeout(sichtUhr);clearTimeout(leseUhr);tafel.waehle([]);
    const v=tafel.sicht;merker.schreib('sicht-'+skizze.id,{z:K.rund(v.z,4),m:tafel.welt(tafel.breite/2,tafel.hoehe/2).map(n=>K.rund(n,2)),b:tafel.blatt});
    const leer=!d().dinge.size&&d().blaetter.length===1,bild=mitBild&&!leer?window.TBA_SKIZZE_AUSGABE.png(d(),{lager,lang:2400,raster:false}).catch(()=>null):null;sitz.stapel();const dok=d(),stand=merkeStand(),schrift=stand.then(()=>liesSchrift(dok));void sendeSatz();
    document.removeEventListener('visibilitychange',wach);document.removeEventListener('keydown',taste);document.removeEventListener('copy',kopiert);document.removeEventListener('cut',kopiert);document.removeEventListener('paste',eingefuegt);removeEventListener('beforeprint',vorDruck);removeEventListener('afterprint',nachDruck);
    h.classList.add('geht');sitz.schliesse();ganz.setz(false);document.documentElement.classList.remove('sz-offen');if(!ohneZurueck)void zurueck({skizze,leer,geaendert,stand,schrift,bild});await Promise.all([stand,bild]);setTimeout(()=>{h.remove();sagen.zerstoere();raum.zerstoere();bauen.zerstoere();tafel.zerstoere();lager.zerstoere()},ohneZurueck?0:240);
  }
  try{
    // Die Stifte kommen mit den Strichen; lässt das Netz auf sich warten, liegen die von diesem Gerät bereit.
    const satz=holeSatz(),satzRecht=Promise.race([satz,new Promise(ok=>setTimeout(ok,900))]);await Promise.all([sitz.lade(),satzRecht]);if(zuGemacht)return null;tafel.setzeDok(sitz.dok);fertigGeladen=true;window.TBA_SKIZZE_BAUTEILE.setzeTypen([]);void aufbautenLaden();for(const f of sitz.dateien())for(const x of d().dinge.values())if(x.lokal===f.id)lager.gib(x,f.blob);sitz.uebertrageAlle();
    const v=merker.lies('sicht-'+skizze.id,null);tafel.blatt=v?.b&&K.blattVon(d(),v.b)?v.b:d().blaetter.at(-1).id;if(v?.m)tafel.bewege(v.z,tafel.breite/2-v.m[0]*v.z,tafel.hoehe/2-v.m[1]*v.z,{ruhig:true});else if(d().dinge.size)zeigeAlles(false);else tafel.bewege(grundzoom,24,76,{ruhig:true});
    zeigeMass();zeigeBlattzahl();zeigeZoom();setzeGeraet();sitz.verbinde();h.classList.add('da');
    zeigeRaumknopf();if(R.grund(d())?.art==='lage'){void raum.vorbereiten().catch(()=>{});if(!neu&&R.bauten(d()).length&&merker.lies('raum',true)!==false&&innerWidth>=900)void raum.oeffne()}
    void marken.frisch();if(!neu)void pruefeFassung();if(marke&&d().dinge.has(marke)){hinZu(marke);marken.zeige(marke)}else if(stelle)zeigeStelle(stelle);liesBald(4000);
    if(neu)await neu({unterlage,unterlageHolen,lageplanHolen,mehrere,tu,benenne,papier:()=>papierBlase($('[data-mehr]'))});
    if(!merker.lies('gezeigt',false)){merker.schreib('gezeigt',true);melde(grob?'Zwei Finger schieben und zoomen, zwei Finger tippen macht rückgängig. Am Ende eines Strichs still halten: Es wird eine Form.':'Mausrad zoomt, Leertaste schiebt. Am Ende eines Strichs still halten: Es wird eine Form.',{ms:9000})}
    void satz.then(sag=>{if(!zuGemacht)sag?.()});
  }catch(e){console.error('Skizze',e);melde('Die Skizze lässt sich nicht laden: '+(e?.message||'keine Verbindung'),{ms:20000})}
  return {schliesse,sitz,tafel,lager,unterlage,merkeStand,get offen(){return sitz.offen>0||vorschauOffen},async flush(){sitz.stapel();await Promise.all([sitz.ende(),merkeStand()])},el:h};
}
window.TBA_SKIZZE_TISCH=Object.freeze({oeffne,I,el,esc,uhrzeit,FARBNAME});
})();
