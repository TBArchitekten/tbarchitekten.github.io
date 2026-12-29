/*
 * TBA Office · Rechnen im Feld (29.12.2026, Claude; Gari, 29.12.2026, zur Kostenberechnung: «démosle una pasada a la herramienta»).
 * Was die Kostenberechnung und das Leistungsverzeichnis dafür gemeinsam haben; gerechnet wird mit kosten-rechnen.js (rechne, rechenweg).
 *  - setze(position, feld, zeilen): Rechenweg eines Feldes ablegen (rechenweg[Feld] = [{text, formel}]) oder wegnehmen. Eine Zeile ohne Bezeichnung
 *    ist die Rechnung im Feld selbst, mehrere sind die Mengenermittlung.
 *  - aendere, tun, einfuegen: ein Feld einer Zeile, ein Knopf, mehrere Zeilen aus der Zwischenablage; geben neue Zeilen zurück, ohne etwas abzulegen.
 *  - liste(zeilen, …): die Zeilen zum Bearbeiten oder Lesen: Bezeichnung, Rechnung, Ergebnis, Summe.
 *  - binde(root): Im Feld steht die Zahl, mit dem Cursor darin ihre Rechnung, wie in Excel (data-formel). Auf Telefon und Tablet liegen unter dem Feld
 *    die Rechenzeichen, die ihrer Zifferntastatur fehlen (data-rechnet).
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.TBA_RECHENWEG=api;
})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FELD='inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" data-rechnet',ZEILEN_MAX=300;
const PLUS='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
const von=(p,feld)=>Array.isArray(p?.rechenweg?.[feld])?p.rechenweg[feld]:[];
const hatRechnung=z=>!!String(z?.formel||'').trim();
const eine=weg=>weg.length===1&&!String(weg[0].text||'').trim()?String(weg[0].formel||''):'';
const zahlDerZeilen=weg=>{const n=weg.filter(hatRechnung).length;return n?n+(n===1?' Zeile':' Zeilen'):'ohne Rechnung'};
function setze(p,feld,zeilen){
  const {[feld]:_,...rest}=p.rechenweg||{};if(zeilen?.length)rest[feld]=zeilen.slice(0,ZEILEN_MAX).map(z=>({text:String(z.text||'').slice(0,200),formel:String(z.formel||'').slice(0,400)}));
  if(Object.keys(rest).length)p.rechenweg=rest;else delete p.rechenweg;
}
const kopie=weg=>weg.map(z=>({...z}));
// → {weg} oder {fehler}: Eine Rechnung, die nicht aufgeht, ändert nichts.
function aendere(weg,i,spalte,wert,{R,stellen=3}={}){
  const neu=kopie(weg),z=neu[i],w=String(wert??'').trim();if(!z)return {weg};
  if(spalte==='text'){
    z.text=w.slice(0,200);
    // «Nordwand: 12,50 x 2,75» in der Bezeichnung: Die Rechnung kommt in ihr Feld.
    const x=hatRechnung(z)?null:R.rechne(w,stellen);if(x&&!x.fehler&&!x.nurZahl){z.text=x.text;z.formel=x.formel}
    return {weg:neu};
  }
  if(!w){z.formel='';return {weg:neu}}
  const x=R.rechne(w,stellen);if(!x||x.fehler)return {fehler:x?.fehler||'Das ist keine Rechnung.'};
  z.formel=x.formel;if(x.text&&!String(z.text||'').trim())z.text=x.text;return {weg:neu};
}
// neu: eine Mengenermittlung beginnen, was schon dasteht (wert), wird ihre erste Zeile · zeile · weg · loesen. → {weg, fokus: Zeile oder -1}
function tun(art,weg,{i=-1,wert=null,R,stellen=3}={}){
  let neu=kopie(weg);
  if(art==='neu'){if(!neu.length&&R.dezimal(wert))neu.push({text:'',formel:R.zahl(wert,stellen)});neu.push({text:'',formel:''});return {weg:neu,fokus:neu.length-1}}
  if(art==='zeile'){neu.push({text:'',formel:''});return {weg:neu,fokus:neu.length-1}}
  if(art==='weg')neu.splice(i,1);else if(art==='loesen')neu=[];
  return {weg:neu,fokus:-1};
}
// Mehrere Zeilen einfügen, auch aus Excel. → null, wenn es nur eine ist (dann fügt der Browser ein), sonst {weg, meldung}
function einfuegen(weg,i,text,{R,stellen=3,leer=false}={}){
  if(!/\n|\t/.test(String(text||'').trim()))return null;
  const {zeilen,ungelesen:u}=R.zeilenAus(text,stellen),n=zeilen.length;if(!n)return null;
  const neu=kopie(weg),statt=leer&&neu[i]&&!neu[i].text&&!neu[i].formel;neu.splice(statt?i:i+1,statt?1:0,...zeilen);
  return {weg:neu.slice(0,ZEILEN_MAX),meldung:n+(n===1?' Zeile':' Zeilen')+' eingefügt'+(u?'; '+u+(u===1?' ließ':' ließen')+' sich nicht als Rechnung lesen und '+(u===1?'steht':'stehen')+' als Text da':'')+'.'};
}
/* opt: {R, stellen, einheit, name, darf, feld(i,'text'|'formel') und knopf('zeile'|'weg'|'loesen'|'gilt', i): die Attribute, an denen die Seite Eingaben und
   Klicks erkennt; entwurf(i) → {wert, fehler} einer Rechnung, die noch nicht aufgeht; passt:false, wenn eine andere Zahl eingetragen ist; loesen: Text des Knopfs} */
function liste(weg,{R,stellen=3,einheit='',name='Mengenermittlung',darf=true,feld=()=>'',knopf=()=>'',entwurf=()=>null,passt=true,loesen='Nur die Zahl behalten'}={}){
  const e=R.rechenweg(weg,stellen),zahl=w=>w===null?'':R.zahl(w,stellen).replace(/^-/,'−');
  const zeile=(z,i)=>{
    if(!darf)return z.text||z.formel?'<li class="rw-zeile lesen'+(z.formel?'':' titel')+'"><span>'+esc(z.text)+'</span><span class="rw-formel">'+esc(z.formel)+'</span><span class="num rw-ergebnis">'+esc(zahl(z.wert))+'</span></li>':'';
    const ef=entwurf(i),fehler=ef?ef.fehler:z.fehler;
    return '<li class="rw-zeile'+(z.formel||ef?'':' titel')+(fehler?' falsch':'')+'"><input class="rw-text" '+feld(i,'text')+' value="'+esc(z.text)+'" maxlength="200" placeholder="Bezeichnung, z. B. Nordwand" aria-label="Bezeichnung, Zeile '+(i+1)+'" autocomplete="off">'+
      '<textarea class="rw-rechnung" rows="1" '+feld(i,'formel')+' maxlength="400" placeholder="z. B. 2 × 12,50 × 2,75" aria-label="Rechnung, Zeile '+(i+1)+'"'+(ef?' aria-invalid="true"':'')+' '+FELD+'>'+esc(ef?ef.wert:z.formel)+'</textarea>'+
      '<span class="num rw-ergebnis">'+esc(zahl(z.wert))+'</span><button type="button" class="rw-weg" '+knopf('weg',i)+' aria-label="Zeile '+(i+1)+' entfernen">×</button>'+(fehler?'<small class="att" role="alert">'+esc(fehler)+'</small>':'')+'</li>';
  };
  return '<div class="rw" role="group" aria-label="'+esc(name)+'"><p class="sec">'+esc(name)+'</p><ul class="rw-liste">'+e.zeilen.map(zeile).join('')+'</ul>'+
    '<div class="rw-fuss">'+(darf?'<button type="button" class="btn btn-quiet" '+knopf('zeile')+'>'+PLUS+'Zeile</button>':'<span></span>')+'<span class="num"><strong>'+esc(e.wert===null?'–':zahl(e.wert))+'</strong> '+esc(einheit)+'</span></div>'+
    (passt?'':'<p class="meta att">Eingetragen ist ein anderer Wert als der, den die Zeilen ergeben.'+(darf?' <button type="button" class="link" '+knopf('gilt')+'>Ergebnis übernehmen</button>':'')+'</p>')+
    (darf?'<p class="rw-loesen"><button type="button" class="link" '+knopf('loesen')+'>'+esc(loesen)+'</button></p>':'')+'</div>';
}
// Eine lange Rechnung steht ganz da: Das Feld wächst mit. Nach jedem Zeichnen und beim Tippen.
function hoehen(wo){const l=wo.matches?.('.rw-rechnung')?[wo]:[...wo.querySelectorAll('.rw-rechnung')];for(const t of l)t.style.height='auto';const h=l.map(t=>t.scrollHeight);l.forEach((t,i)=>{t.style.height=Math.max(36,h[i]+2)+'px'})}
const TASTEN=Object.freeze({'×':'mal','+':'plus','−':'minus','÷':'geteilt durch','(':'Klammer auf',')':'Klammer zu'});
function binde(root){
  root.addEventListener('focusin',ev=>{const el=ev.target;if(el.dataset?.formel===undefined||el.value!==el.defaultValue||el.dataset.zahl!==undefined)return;
    // Wer mit Tab kommt, hat die Zahl markiert, und Tippen ersetzt sie: Dann gilt die Markierung der ganzen Rechnung, und zwar sofort. Sonst hängt sich die
    // neue Zahl an die alte Rechnung an oder ersetzt nur ihren Anfang. Chrome markiert vor diesem Ereignis, bei einem Fokus aus dem Programm und in Safari
    // erst danach; darum zweimal nachgesehen.
    const laenge=el.value.length,alles=()=>laenge>0&&el.selectionStart===0&&el.selectionEnd===laenge,sofort=alles();
    el.dataset.zahl=el.value;el.value=el.defaultValue=el.dataset.formel;if(sofort){el.select();return}
    const nachher=ganz=>{if(document.activeElement===el&&el.value===el.dataset.formel&&ganz())el.select()};
    Promise.resolve().then(()=>nachher(alles));setTimeout(()=>nachher(()=>el.selectionStart===0&&el.selectionEnd>0),0)});
  root.addEventListener('focusout',ev=>{const el=ev.target;if(el.dataset?.zahl===undefined)return;const gleich=el.value.trim()===el.dataset.formel;el.defaultValue=el.dataset.zahl;if(gleich)el.value=el.dataset.zahl;delete el.dataset.zahl});
  root.addEventListener('input',ev=>{if(ev.target.matches?.('.rw-rechnung'))hoehen(ev.target)});
  const weg=()=>root.querySelector('.rw-tasten')?.remove();
  root.addEventListener('focusin',ev=>{
    const el=ev.target;if(!el.matches?.('[data-rechnet]')||el.readOnly||!window.matchMedia('(pointer:coarse)').matches)return;weg();
    const leiste=document.createElement('span');leiste.className='rw-tasten';leiste.setAttribute('role','toolbar');leiste.setAttribute('aria-label','Rechenzeichen');
    leiste.innerHTML=Object.entries(TASTEN).map(([z,t])=>'<button type="button" tabindex="-1" aria-label="'+t+'">'+z+'</button>').join('');
    // Der Finger auf der Taste nimmt dem Feld den Cursor nicht. Geschrieben wird beim Loslassen: Safari meldet nach dem unterdrückten Antippen keinen Klick;
    // ein Klick ohne Finger (VoiceOver) zählt auch.
    let zuletzt=0;
    const schreibe=z=>{
      const a=el.selectionStart??el.value.length,b=el.selectionEnd??a,n=a+z.length;
      el.value=el.value.slice(0,a)+z+el.value.slice(b);el.focus({preventScroll:true});try{el.setSelectionRange(n,n)}catch{}el.dataset.offen='';el.dispatchEvent(new Event('input',{bubbles:true}));
    };
    for(const art of ['pointerdown','mousedown'])leiste.addEventListener(art,e=>e.preventDefault());
    leiste.addEventListener('pointerup',e=>{
      const t=e.target.closest('button'),r=t?.getBoundingClientRect();if(!t||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
      e.preventDefault();zuletzt=Date.now();schreibe(t.textContent);
    });
    leiste.addEventListener('click',e=>{const t=e.target.closest('button');e.preventDefault();e.stopPropagation();if(t&&Date.now()-zuletzt>700)schreibe(t.textContent)});
    el.insertAdjacentElement('afterend',leiste);
  });
  root.addEventListener('focusout',ev=>{if(ev.target.matches?.('[data-rechnet]'))setTimeout(()=>{if(!document.activeElement?.matches?.('[data-rechnet]'))weg()},0)});
}
return Object.freeze({FELD,von,eine,zahlDerZeilen,setze,aendere,tun,einfuegen,liste,hoehen,binde});
});
