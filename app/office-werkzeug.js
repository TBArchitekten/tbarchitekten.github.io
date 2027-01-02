// Werkzeuge mit Seitenleiste (01.12.2026, Gari: «cuando entro a los tools (a la que sea) desaparece la barra lateral,
// estaría bien que siempre esté»). Eine Werkzeugseite (Terminplan, Kostenberechnung, Kostenvergleich, Controlling,
// Produktbibliothek, Herstellerkatalog, Projektstart, Mustermappe und die Anleitungen) öffnet sich in der App im Rahmen
// «tba-werkzeug»; die Seitenleiste bleibt. Am Namen des Rahmens erkennt die Seite, dass sie kein Reiter von Work ist, und
// zeigt sich wie allein, mit ihrem eigenen «‹ Werkzeuge». Links aus dem Rahmen zurück in die App zeigt die App selbst;
// die App und die Startseite laden nie im Rahmen (sie geben an verlassen() ab). Bevor eine andere Seite lädt, speichert
// die alte, was noch aussteht (TBA_OFFICE_TOOL, wie bei den Reitern in Work). In der iPhone-App (eigene Tableiste) und
// ohne Rahmen bleibt es beim Seitenwechsel wie bisher.
(function(){
  'use strict';
  const SEITEN=new Set(['terminplan.html','kostenberechnung.html','kostenvergleich.html','kostenverfolgung.html','controlling.html','produktbibliothek.html',
    'herstellerkatalog.html','projektdokumente.html','projektstart.html','terminplan-hilfe.html','kostenberechnung-hilfe.html','planner-lph3-hilfe.html','bauablauf.html',
    'projekt-hub.html','lv.html','vergabe-hilfe.html','planner-lph5-hilfe.html','planner-lph2-hilfe.html','projektbeginn.html','leitidee.html','wochen.html','machbarkeit.html','austausch.html','anleitung.html','skizzenbuch.html','notizbuch.html','vorschriften.html','modell.html']);
  const WURZEL=new URL('../',location.href).pathname;
  const APP=new URL('./',location.href).pathname;
  let rahmen=null,aktuell='';

  const hashParams=h=>new URLSearchParams(String(h||'').replace(/^#/,''));
  const adresseFuer=z=>'#section=werkzeug&seite='+encodeURIComponent(z);
  // Nur eigene Werkzeugseiten im Wurzelverzeichnis, mit ihrer Abfrage und Sprungmarke; alles andere ist kein Werkzeug.
  function ziel(href){
    try{
      const u=new URL(href,location.href);
      if(u.origin!==location.origin||!u.pathname.startsWith(WURZEL))return null;
      const datei=u.pathname.slice(WURZEL.length);
      return SEITEN.has(datei)?datei+u.search+u.hash:null;
    }catch{return null}
  }
  const istApp=u=>u.origin===location.origin&&(u.pathname===APP||u.pathname===APP+'index.html');
  const ohneRahmen=()=>document.body.classList.contains('window-app-shell');
  function holeRahmen(){
    if(rahmen)return rahmen;
    rahmen=document.getElementById('officeWerkzeugRahmen');
    if(rahmen){rahmen.name='tba-werkzeug';rahmen.addEventListener('load',geladen)}
    return rahmen;
  }
  async function speichern(){
    try{const api=rahmen?.contentWindow?.TBA_OFFICE_TOOL;if(api?.pending?.())await Promise.race([api.flush(),new Promise(r=>setTimeout(r,6000))])}catch{}
  }
  // Ersetzen statt neu: der Wechsel der Seite ist ein Schritt im Verlauf (die Adresse der App), nicht zwei. Bis die neue
  // Seite steht, zeigt der Rahmen nichts (nie kurz die vorige Seite).
  let warten=0;
  function laden(z){
    aktuell=z;
    rahmen.classList.add('laedt');clearTimeout(warten);warten=setTimeout(()=>rahmen?.classList.remove('laedt'),8000);
    try{rahmen.contentWindow.location.replace(WURZEL+z)}catch{rahmen.src=WURZEL+z}
  }
  // Aus der App geöffnet (Karte, Link) lädt die Seite frisch, wie bisher; Zurück und Vorwärts zeigen sie, wie sie war.
  async function oeffnen(href){
    const z=ziel(href),f=holeRahmen();
    if(!z||!f||ohneRahmen()){location.href=new URL(href,location.href).href;return}
    await speichern();laden(z);
    const h=adresseFuer(z);
    if(location.hash!==h)history.pushState(null,'',h);
    window.ISABELLA_APP?.show?.('werkzeug');
  }
  // Beim Zeigen des Bereichs (Neuladen, Zurück, Vorwärts): die Seite aus der Adresse; eine fremde Adresse oder gar
  // keine Seite zeigt die Liste der Werkzeuge; ohne Seite in der Adresse bleibt die offene und die Adresse nennt sie.
  function zeigen(){
    const f=holeRahmen();if(!f)return;
    const seite=hashParams(location.hash).get('seite');
    const z=seite?ziel(WURZEL+seite):null;
    if(z){if(z!==aktuell)void speichern().then(()=>laden(z));return}
    if(seite||!aktuell){window.ISABELLA_APP?.show?.('tools');history.replaceState(null,'','#section=tools');return}
    history.replaceState(null,'',adresseFuer(aktuell));
  }
  // Ein Link zurück in die App zeigt ihren Bereich, als neuer Schritt im Verlauf (wie bisher der Sprung in die App).
  function appZeigen(u){
    const h=u.hash&&u.hash!=='#'?u.hash:'#section=tools';
    if(location.hash!==h)history.pushState(null,'',h);
    window.ISABELLA_APP?.show?.(hashParams(h).get('section')||'tools');
  }
  // Die Seite im Rahmen will woandershin, das kein Werkzeug ist (die App, die Anmeldung): das ganze Fenster geht dorthin.
  function verlassen(href){
    let u;try{u=new URL(href,location.href)}catch{return}
    aktuell='';
    try{rahmen?.contentWindow?.location.replace('about:blank')}catch{}
    if(istApp(u)){appZeigen(u);return}
    location.href=u.href;
  }
  function geladen(){
    rahmen.classList.remove('laedt');clearTimeout(warten);
    let u=null;try{u=new URL(rahmen.contentWindow.location.href)}catch{return}
    if(u.protocol==='about:')return;
    const z=ziel(u.href);
    if(!z){verlassen(u.href);return}
    aktuell=z;
    if(document.body.dataset.section==='werkzeug'){const h=adresseFuer(z);if(location.hash!==h)history.replaceState(null,'',h)}
    let doc=null;try{doc=rahmen.contentDocument}catch{}
    if(!doc)return;
    rahmen.title=doc.title||'Werkzeug';
    doc.addEventListener('click',klickImRahmen);
  }
  function klickImRahmen(ev){
    const a=ev.target.closest?.('a[href]');
    if(!a||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    if(a.hasAttribute('download'))return;
    let u;try{u=new URL(a.href)}catch{return}
    if(!/^https?:$/.test(u.protocol))return;
    const target=String(a.target||'').toLowerCase();
    if(target==='_blank')return;
    // Fremde Seiten öffnen in einem neuen Tab, nicht im Rahmen (vorher verließen sie das Office ganz).
    if(u.origin!==location.origin){ev.preventDefault();window.open(u.href,'_blank','noopener');return}
    if(istApp(u)){ev.preventDefault();appZeigen(u);return}
    // Ein Werkzeuglink, der das Fenster verlassen würde, bleibt im Rahmen.
    if(target==='_top'||target==='_parent'){
      const z=ziel(u.href);if(!z)return;
      ev.preventDefault();
      void speichern().then(()=>{laden(z);if(document.body.dataset.section==='werkzeug')history.pushState(null,'',adresseFuer(z))});
    }
  }
  // Links der App auf eine Werkzeugseite (Projekte, Terminpläne …) öffnen im Rahmen. Work öffnet seine Reiter selbst
  // (data-work-open-tool); ein neuer Tab, ein Download oder eine Taste dazu bleiben, wie sie sind.
  document.addEventListener('click',ev=>{
    const a=ev.target.closest?.('a[href]');
    if(!a||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    if((a.target&&a.target!=='_self')||a.hasAttribute('download')||a.hasAttribute('data-work-open-tool'))return;
    if(!ziel(a.href)||ohneRahmen())return;
    ev.preventDefault();
    // Aus einem Dialog oder dem Menü «Mehr»: die schließen, wie früher beim Seitenwechsel.
    if(a.closest('#modal'))window.ISABELLA_APP?.closeModal?.();
    if(a.closest('#drawer'))document.getElementById('closeDrawer')?.click();
    void oeffnen(a.href);
  });
  // Über die Seitenleiste weg: die Adresse nennt den neuen Bereich, nicht mehr das Werkzeug (sonst öffnete es das
  // Neuladen wieder, und Zurück aus dem nächsten Werkzeug führte nirgendwohin).
  window.addEventListener('isabella:before-screen-change',ev=>{
    const next=String(ev.detail?.next||'');
    if(!next||next==='werkzeug')return;
    if(hashParams(location.hash).get('section')==='werkzeug')history.replaceState(null,'','#section='+encodeURIComponent(next));
  });
  window.TBA_OFFICE_WERKZEUG=Object.freeze({oeffnen,zeigen,ziel,verlassen});
})();
