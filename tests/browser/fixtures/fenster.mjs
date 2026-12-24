// Beantwortet die Fenster des Office (shared/fenster.js) mit Ja, wie früher page.on('dialog',d=>d.accept()) die Kästen des Browsers.
// Vor page.goto rufen. antworten: was der Reihe nach in die Eingabefelder kommt. Was gefragt wurde, steht in fragen(page).
export const fensterJa=(page,{antworten=[]}={})=>page.addInitScript(antworten=>{
  window.__fragen=[];
  const auf=()=>{
    const d=document.querySelector('.tf-fenster[open]');if(!d||d.dataset.beantwortet)return;d.dataset.beantwortet='1';
    window.__fragen.push([d.querySelector('h2'),...d.querySelectorAll('p:not([hidden])')].map(e=>e.innerText.trim()).filter(Boolean).join('\n\n'));
    const f=d.querySelector('input[name=wert]');if(f&&antworten.length)f.value=antworten.shift();
    setTimeout(()=>d.querySelector('[data-ja]').click(),0);
  };
  new MutationObserver(auf).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
},antworten);
export const fragen=page=>page.evaluate(()=>window.__fragen||[]);
