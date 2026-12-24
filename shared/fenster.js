/* TBA Office · Fragen, Eingaben und Hinweise als eigenes Fenster statt der Kästen des Browsers.
   Die Kästen des Browsers nennen die Adresse der Seite, sehen auf jedem Gerät anders aus und bleiben in manchen Apps stumm.
     await TBA_FENSTER.ja('Diese Datei löschen?',{text:'…',knopf:'Löschen',gefahr:true})      → true oder false
     await TBA_FENSTER.eingabe('Neuer Name',{wert,label,knopf,hinweis,max,art,pruefe})        → Text oder null (pruefe(text) gibt einen Satz zurück, wenn etwas nicht geht)
     await TBA_FENSTER.hinweis('Drucken geht hier nicht.',{text})                             → nach «OK»
     await TBA_FENSTER.waehle('Wohin?',[{id,name,tiefe,aus,dazu}],{gewaehlt,knopf,suche})     → {id} oder null
   Esc, ein Tippen daneben und «Abbrechen» bedeuten Nein. Stil in fenster.css, nur mit den Farben aus minds-design-tokens.css.
   Dazu gilt für jedes Fenster der Seite (<dialog>): Es beginnt oben, auch wenn sein erster Knopf ganz unten steht. */
(function(root){
'use strict';
const doc=root.document,s=v=>v===null||v===undefined?'':String(v),esc=v=>s(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Beim Öffnen wählt der Browser das Erste, was sich bedienen lässt, und rollt dorthin. Steht das am Ende eines langen Textes, fehlt der Anfang;
   Safari rollt erst einen Augenblick später. Dann ist die Überschrift gewählt, und alles steht oben. */
const P=root.HTMLDialogElement?.prototype,auf=P?.showModal;
if(auf)P.showModal=function(){
  auf.call(this);
  const a=doc.activeElement;if(!a||a===this||!this.contains(a)||a.autofocus)return;
  const roller=[];for(let n=a.parentElement;n;n=n.parentElement){if(n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(root.getComputedStyle(n).overflowY))roller.push(n);if(n===this)break}
  const unten=a.getBoundingClientRect().bottom;if(!roller.some(n=>n.scrollTop>0||unten>n.getBoundingClientRect().bottom+1))return;
  const t=this.querySelector('h1,h2,h3')||this;if(!t.hasAttribute('tabindex'))t.tabIndex=-1;t.style.outline='none';t.focus({preventScroll:true});for(const n of roller)n.scrollTop=0;
};
let nr=0;
// Mehrere Fragen kommen nacheinander, nie übereinander.
let reihe=Promise.resolve();
const nacheinander=tu=>{const p=reihe.then(tu,tu);reihe=p.catch(()=>{});return p};

function fenster(titel,innen,{breit=false,zu,beim,gezeigt}){
  return new Promise(ok=>{
    const id='tf-'+(++nr),d=doc.createElement('dialog');d.className='tf-fenster'+(breit?' breit':'');d.setAttribute('aria-labelledby',id);
    d.innerHTML='<form method="dialog" novalidate><h2 id="'+id+'">'+esc(titel)+'</h2>'+innen+'</form>';
    let ergebnis=zu,fertig=false;const schliesse=r=>{if(fertig)return;ergebnis=r;fertig=true;d.close()};
    d.addEventListener('close',()=>{fertig=true;ok(ergebnis);setTimeout(()=>d.remove(),0)});
    // Daneben: nur, wenn auch das Drücken daneben war (sonst schließt es sich beim Markieren eines Textes).
    let daneben=false;const aussen=e=>{if(e.target!==d)return false;const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
    d.addEventListener('pointerdown',e=>{daneben=aussen(e)});d.addEventListener('click',e=>{if(daneben&&aussen(e))schliesse(zu)});
    d.querySelector('[data-nein]')?.addEventListener('click',()=>schliesse(zu));
    // Was hier getippt wird, gehört nicht den Tastenkürzeln der Seite darunter.
    for(const art of ['keydown','keyup','keypress'])d.addEventListener(art,e=>e.stopPropagation());
    // Wer Enter noch gedrückt hält, wenn die Frage erscheint, hat sie nicht beantwortet.
    d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()},true);
    doc.body.append(d);beim(d,schliesse);d.showModal();d.querySelector('[autofocus],[data-zuerst]')?.focus();gezeigt?.(d);
  });
}
// Ein langer Text rollt für sich; die Knöpfe bleiben stehen.
const absatz=t=>s(t).trim()?'<div class="tf-text">'+s(t).trim().split(/\n{2,}/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('')+'</div>':'';
const knoepfe=(ja,{nein='Abbrechen',gefahr=false,zuerst=''}={})=>'<div class="tf-knoepfe">'+(nein?'<button type="button" class="tf-knopf" data-nein'+(zuerst==='nein'?' data-zuerst':'')+'>'+esc(nein)+'</button>':'')+'<button type="submit" class="tf-knopf '+(gefahr?'gefahr':'ja')+'" data-ja'+(zuerst==='ja'?' data-zuerst':'')+'>'+esc(ja)+'</button></div>';

const ja=(frage,{text='',knopf='OK',nein='Abbrechen',gefahr=false}={})=>nacheinander(()=>fenster(frage,absatz(text)+knoepfe(knopf,{nein,gefahr,zuerst:gefahr?'nein':'ja'}),{zu:false,beim(d,schliesse){d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();schliesse(true)})}}));
const hinweis=(satz,{text='',knopf='OK'}={})=>nacheinander(()=>fenster(satz,absatz(text)+knoepfe(knopf,{nein:'',zuerst:'ja'}),{zu:undefined,beim(d,schliesse){d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();schliesse()})}}));

const eingabe=(titel,{wert='',label='',knopf='Speichern',hinweis:dazu='',max=200,art='text',platz='',pruefe=null,leer='Bitte etwas eingeben.'}={})=>nacheinander(()=>fenster(titel,
  '<label class="tf-feld">'+(label?'<span>'+esc(label)+'</span>':'')+'<input type="'+(art==='url'?'url':'text')+'" name="wert" value="'+esc(wert)+'" maxlength="'+max+'" placeholder="'+esc(platz)+'" autocomplete="off"'+(art==='url'?' inputmode="url" autocapitalize="none" spellcheck="false"':'')+(label?'':' aria-label="'+esc(titel)+'"')+' data-zuerst></label>'+(dazu?'<p class="tf-dazu">'+esc(dazu)+'</p>':'')+'<p class="tf-fehler" role="alert" hidden></p>'+knoepfe(knopf),{zu:null,beim(d,schliesse){
    const f=d.querySelector('input'),fehler=d.querySelector('.tf-fehler'),sage=t=>{fehler.textContent=t;fehler.hidden=!t;f.setAttribute('aria-invalid',String(!!t))};
    f.addEventListener('input',()=>sage(''));
    d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const t=f.value.trim(),x=!t&&leer||pruefe?.(t)||'';if(x){sage(x);f.focus();return}schliesse(t)});
  },gezeigt(d){
    // Der Name ohne Endung ist gewählt: So bleibt «.pdf» stehen, wenn man gleich tippt. Erst jetzt, weil Safari die Wahl beim Öffnen wieder aufhebt.
    const f=d.querySelector('input'),p=/\.[a-z0-9]{2,5}$/i.exec(f.value);try{f.setSelectionRange(0,p&&p.index>0?p.index:f.value.length)}catch{}
  }}));

/* Eine Liste zum Wählen, auch als Baum (tiefe). aus: der Grund, warum etwas nicht geht; es bleibt sichtbar, lässt sich aber nicht wählen. */
const waehle=(titel,liste,{gewaehlt,knopf='Wählen',text='',suche=liste.length>10,platz='Suchen'}={})=>nacheinander(()=>fenster(titel,absatz(text)+
  (suche?'<label class="tf-feld"><input type="search" placeholder="'+esc(platz)+'" aria-label="'+esc(platz)+'" autocomplete="off"></label>':'')+
  '<div class="tf-liste" role="radiogroup" aria-label="'+esc(titel)+'">'+liste.map((x,i)=>'<label class="tf-zeile" style="--tiefe:'+Math.min(8,x.tiefe||0)+'"'+(x.aus?' data-aus':'')+'><input type="radio" name="wahl" value="'+i+'"'+(x.aus?' disabled':'')+(x.id===gewaehlt&&!x.aus?' checked':'')+'><span>'+esc(x.name)+(x.aus||x.dazu?'<small>'+esc(x.aus||x.dazu)+'</small>':'')+'</span></label>').join('')+'<p class="tf-dazu" data-nichts hidden>Nichts gefunden.</p></div>'+knoepfe(knopf),{breit:true,zu:null,beim(d,schliesse){
    const zeilen=[...d.querySelectorAll('.tf-zeile')],knopfJa=d.querySelector('[data-ja]'),wahl=()=>d.querySelector('input[name=wahl]:checked'),stand=()=>{knopfJa.disabled=!wahl()};stand();
    d.querySelector('.tf-liste').addEventListener('change',stand);d.querySelector('.tf-liste').addEventListener('dblclick',e=>{if(e.target.closest('.tf-zeile')&&wahl())d.querySelector('form').requestSubmit(knopfJa)});
    const q=d.querySelector('input[type=search]');q?.addEventListener('input',()=>{const w=q.value.trim().toLocaleLowerCase('de');let n=0;zeilen.forEach((z,i)=>{const da=!w||s(liste[i].name+' '+(liste[i].pfad||'')).toLocaleLowerCase('de').includes(w);z.hidden=!da;if(da)n++});d.querySelector('[data-nichts]').hidden=n>0});
    q?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const z=zeilen.find(x=>!x.hidden&&!x.hasAttribute('data-aus'));if(z){z.querySelector('input').checked=true;stand();knopfJa.focus()}}});
    d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const x=wahl();if(x)schliesse({id:liste[Number(x.value)].id})});
    (q||wahl()||zeilen.find(z=>!z.hasAttribute('data-aus'))?.querySelector('input'))?.setAttribute('data-zuerst','');setTimeout(()=>wahl()?.closest('.tf-zeile')?.scrollIntoView({block:'nearest'}),0);
  }}));

root.TBA_FENSTER=Object.freeze({ja,eingabe,hinweis,waehle});
})(window);
