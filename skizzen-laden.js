/* TBA Office · Das Skizzenbuch auf einer anderen Seite (23.12.2026, Claude): Die Leitidee öffnet eine Skizze, ohne wegzugehen. Geladen wird erst,
   wenn jemand zeichnet; Reihenfolge und Fassungen wie in skizzenbuch.html (tests/office-skizzen.test.mjs vergleicht beide). */
(()=>{
'use strict';
const STILE=['skizzenbuch.css?v=13','aufbauten.css?v=2'],DATEIEN=['plan-dateiname.js?v=2','plankopf-kern.js?v=2','plan-vergleich.js?v=1','austausch-dateien.js?v=6','app/datei-vorbereitung.js?v=1','skizzen-kern.js?v=8','umriss.js?v=1','skizzen-raum.js?v=5','skizzen-grundriss.js?v=4','skizzen-treppen.js?v=1','skizzen-dach.js?v=2','skizzen-masse.js?v=1','aufbauten-kern.js?v=2','aufbauten-dialog.js?v=2','skizzen-schablonen.js?v=1','skizzen-schrift.js?v=1','skizzen-malen.js?v=5','skizzen-bauteile.js?v=7',
  'skizzen-spiegel.js?v=2','skizzen-fuellen.js?v=1','skizzen-tafel.js?v=8','skizzen-unterlage.js?v=2','skizzen-speicher.js?v=2','skizzen-auswahl.js?v=3','skizzen-ausgabe.js?v=6','skizzen-fassung.js?v=1','skizzen-marken.js?v=1','skizzen-leiste.js?v=3','skizzen-waende.js?v=6','skizzen-ausbau.js?v=1','skizzen-bauen.js?v=7','skizzen-raumfeld.js?v=11','skizzen-worte.js?v=4','skizzen-sagen.js?v=4','skizzen-hilfen.js?v=1','skizzen-tisch.js?v=15'];
let lauf=null;
const lade=(e,q)=>new Promise((ok,nein)=>{e.onload=ok;e.onerror=()=>{e.remove();nein(Error('Das Skizzenbuch lässt sich gerade nicht laden. Bitte mit Netz noch einmal.'))};if(e.tagName==='LINK'){e.rel='stylesheet';e.href=q}else{e.async=false;e.src=q}document.head.append(e)});
const da=n=>document.querySelector('script[src*="/'+n.split('?')[0]+'?"],script[src*="./'+n.split('?')[0]+'?"],link[href*="'+n.split('?')[0]+'?"]');
window.TBA_SKIZZEN_LADEN=()=>lauf||(lauf=(async()=>{for(const n of STILE)if(!da(n))await lade(document.createElement('link'),'./'+n);for(const n of DATEIEN)if(!da(n))await lade(document.createElement('script'),'./'+n);return {tisch:window.TBA_SKIZZE_TISCH,speicher:window.TBA_SKIZZE_SPEICHER}})().catch(e=>{lauf=null;throw e}));
})();
