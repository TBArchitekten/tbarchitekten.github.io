/*
 * TBA Office · Vergabeterminplan im Terminplan (19.12.2026, Claude; Gari: «Empieza a construir todo lo que propones para
 * el LPH6 y LPH7. Como Tools»). Eine Leiste über dem Gantt, nur bei einem Vergabeterminplan (project.planArt
 * «vergabeterminplan» oder Phase LPH6):
 *  - Baubeginn laut Bauzeitenplan und Zahl der Vergabeeinheiten;
 *  - «Vergabeübersicht»: je Vergabeeinheit Versand, Angebotsabgabe, Vergabevorschlag, Auftrag und Bedarf laut
 *    Bauzeitenplan, Angebots- und Bindefrist in Kalendertagen, Puffer in Arbeitstagen (vergabe.js, uebersicht);
 *  - Hinweise (vergabe.js, pruefen): Angebotsfrist, Bindefrist, Bedarf, Feiertage, LV-Spitzen, Überfälliges; je Zeile
 *    «Zeigen» (öffnet die Vergabeeinheit im Gantt).
 * Nur lesend: geändert wird im Gantt. Im Muster ohne «überfällig» (die Termine sind die der Muster-Villa).
 */
(function(root){
  'use strict';
  const V=root.TBA_VERGABE;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  const de=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4):'—';
  const kurz=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''))?s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(2,4):'—';
  let bridge=null,host=null,offen='';
  const istVergabe=d=>!!V&&V.istVergabe(d);
  function mount(b){
    bridge=b;host=document.getElementById('vgLeiste');
    if(host)host.addEventListener('click',klick);
  }
  function tabelle(zeilen){
    const zahl=(n,e)=>n===null||n===undefined?'—':esc(String(n))+' '+e;
    const kopf=['VE','Vergabeeinheit','Versand','Angebotsabgabe','Angebotsfrist','Vorschlag','Auftrag','Bindefrist','Bedarf','Puffer',''];
    const zeile=z=>{
      const knapp=z.pufferAT!==null&&z.pufferAT<0;
      const ziel=(z.auftrag&&z.versand)?'ve'+z.ve+'_vs':'';
      return '<tr'+(knapp?' class="bz-att"':'')+'><td>'+esc(z.ve)+'</td><td>'+esc(z.titel)+'</td><td>'+kurz(z.versand)+'</td><td>'+kurz(z.angebotsabgabe)+'</td>'+
        '<td class="vg-zahl">'+zahl(z.angebotsfristKT,'KT')+'</td><td>'+kurz(z.vorschlag)+'</td><td>'+kurz(z.auftrag)+'</td>'+
        '<td class="vg-zahl">'+zahl(z.bindefristKT,'KT')+'</td><td>'+kurz(z.bedarf)+'</td><td class="vg-zahl">'+zahl(z.pufferAT,'AT')+'</td>'+
        '<td>'+(ziel?'<button type="button" class="btn btn-quiet" data-vg="zeigen" data-id="'+esc(ziel)+'">Zeigen</button>':'')+'</td></tr>';
    };
    return '<div class="vg-scroll"><table class="vg-tabelle"><caption>Vergabeübersicht: Termine je Vergabeeinheit. Angebotsfrist von Versand bis Angebotsabgabe, '+
      'Bindefrist von Angebotsabgabe bis Auftrag (Kalendertage); Puffer vom Auftrag bis zum Bedarf laut Bauzeitenplan (Arbeitstage).</caption>'+
      '<thead><tr>'+kopf.map(k=>'<th scope="col">'+esc(k)+'</th>').join('')+'</tr></thead><tbody>'+zeilen.map(zeile).join('')+'</tbody></table></div>';
  }
  function refresh(){
    if(!host||!bridge)return;
    const d=bridge.read();
    if(!istVergabe(d)){host.hidden=true;host.innerHTML='';return}
    host.hidden=false;
    let liste=[],zeilen=[];
    try{liste=V.pruefen(d,{heute:bridge.istMuster?.()?'':bridge.heute()})}catch{}
    try{zeilen=V.uebersicht(d)}catch{}
    const warn=liste.filter(h=>h.schwere==='warnung').length,p=d.project||{};
    const teile=['<strong class="bz-titel">Vergabeterminplan</strong>'];
    if(p.baubeginn)teile.push('<span class="bz-text">Baubeginn laut Bauzeitenplan '+esc(de(p.baubeginn))+'</span>');
    teile.push('<span class="bz-text">'+zeilen.length+(zeilen.length===1?' Vergabeeinheit':' Vergabeeinheiten')+'</span>');
    teile.push('<button type="button" class="btn" data-vg="uebersicht" aria-expanded="'+(offen==='uebersicht')+'">Vergabeübersicht</button>');
    teile.push('<button type="button" class="btn bz-hinweise'+(warn?' bz-att':'')+'" data-vg="hinweise" aria-expanded="'+(offen==='hinweise')+'">'+
      (liste.length?'Vergabe: '+liste.length+(liste.length===1?' Hinweis':' Hinweise'):'Vergabe ohne Hinweise')+'</button>');
    host.innerHTML='<div class="bz-zeile">'+teile.join('')+'</div>'+
      (offen==='uebersicht'&&zeilen.length?tabelle(zeilen):'')+
      (offen==='hinweise'&&liste.length?'<ul class="bz-liste">'+liste.map(h=>'<li class="'+(h.schwere==='warnung'?'bz-att':'')+'"><span>'+esc(h.text)+'</span>'+
        (h.taskId?'<button type="button" class="btn btn-quiet" data-vg="zeigen" data-id="'+esc(h.taskId)+'">Zeigen</button>':'')+'</li>').join('')+'</ul>':'');
  }
  function klick(ev){
    const b=ev.target.closest('[data-vg]');if(!b)return;
    const act=b.dataset.vg;
    if(act==='uebersicht'||act==='hinweise'){offen=offen===act?'':act;refresh();return}
    if(act==='zeigen')bridge.focus(b.dataset.id);
  }
  root.TBATerminplanVergabe=Object.freeze({mount,refresh,istVergabe});
})(typeof globalThis!=='undefined'?globalThis:window);
