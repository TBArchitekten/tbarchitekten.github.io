// TBA Office · Avatar des Assistenten (05.12.2026). Gari hat mit Dot die «Avatarstudio · Serie Blanca v3» entworfen
// und am 05.12.2026 freigegeben («sí lo hagas»). Fünf weiße Körper (Tetraeder, Würfel, Oktaeder, Dodekaeder,
// Ikosaeder) in fünf Oberflächen, Augen schwarz. Seit 05.12.2026 (Gari: «Agrega los colores de Dots y después vemos si
// los ajustamos») auch in den Farben der dots; Weiß bleibt der Standard. Seit 05.12.2026 als sechster Körper die Kugel
// (Gari: «me gustaría que hicieras la esfera»), gerendert wie die anderen (scripts/avatar-3d/README.md). Brille (eine oder
// keine), Baskenmütze oder Kopfhörer (eins von beiden), dazu Ring und Clip.
// - Bild: 102 WebP-Ebenen in app/avatar/blanca-v3 (320 × 320, je Körper fest gerahmt, Zubehör schon an den Körper
//   angepasst, z. B. die angehobene Mütze auf dem Würfel). Übereinander gelegt in der Reihenfolge des Entwurfs:
//   Oberfläche, Ring, Kopf, Clip, Augen, Brille. Kein WebGL, keine fremde Bibliothek. Eine Farbe liegt als Fläche unter dem
//   weißen Körper (auf seine Form beschnitten), der sie multipliziert: Licht und Schatten bleiben, das Weiß wird zur Farbe.
// - Augen sind Ausdruck, keine Einstellung: ruhiger Blick, ab und zu ein Blinzeln; ein Lächeln nur mit «Geste
//   testen» im Editor. Im Chat hängt nichts an Zuhören oder Zuständen des Assistenten. prefers-reduced-motion: kein
//   Blinzeln, keine Bewegung.
// - Gespeichert wird pro Person in isabella_preferences (preference_key 'assistant_avatar'), getrennt von Rechten,
//   Projektdaten und Arbeitsweise; der Name bleibt der eigene des Assistenten (assistant_name, office-personal.js).
//   localStorage ist nur ein Zwischenspeicher für den ersten Blick, immer mit der Person, der er gehört.
// - Wo: jedes Element mit data-assistant-avatar bekommt den Avatar (Kopf des Chat-Panels am Desktop, 40 px; auf dem
//   Telefon schwebt er mittig über dem Chat, 64 px, mit dem Namen darunter); der Editor steht in «Mein Assistent»
//   (office-personal.js ruft editor()). Ohne graue Kachel (Gari, 05.12.2026).
// - Lädt ein Bild nicht, verschwindet der Avatar (oder nur die eine Ebene); der Chat bleibt, wie er ist.
(function(root,factory){
  const kern=factory();
  if(typeof module==='object'&&module.exports){module.exports=kern;return}
  if(root.APP_PROFILE==='office'&&root.document)kern.starten(root);
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const BASIS='./avatar/blanca-v3/';
  const FORMEN=[['tetrahedron','Tetraeder'],['cube','Würfel'],['octahedron','Oktaeder'],['dodecahedron','Dodekaeder'],['icosahedron','Ikosaeder'],['sphere','Kugel']];
  const OBERFLAECHEN=[['chalk','Gips matt'],['ceramic','Porzellan seidenmatt'],['stone','Mineral porös'],['felt','Filz'],['enamel','Emaille glänzend']];
  const BRILLEN=[['none','Keine'],['frame','Rechteckig'],['round','Rund'],['opal','Opal'],['mono','Monokel']];
  // Nur in der 3D-Ansicht (Gari, 05.12.2026: «lentes oscuros como los de Dot»). Ohne 3D zeigt das Bild die rechteckige
  // Fassung der v3 (dort ist alles Zubehör weiß); eigene Bilder gibt es dafür nicht.
  // Weitere Brillen und Augen nur in 3D (Gari, 05.12.2026: «¿te animas a probar distintos tipos de ojos? ¿Y de lentes?»).
  const BRILLEN_3D=[['sonne','Sonnenbrille'],['pilot','Pilot'],['lennon','Lennon'],['retro','Retro']];
  const BRILLE_TEXT={sonne:'Sonnenbrille',pilot:'Pilotenbrille',lennon:'runde Sonnenbrille',retro:'Retrobrille'};
  const BRILLE_BILD={sonne:'frame',pilot:'frame',lennon:'round',retro:'round'};
  const AUGEN=[['punkt','Punkte'],['gross','Groß'],['hoch','Hoch'],['klein','Klein'],['muede','Müde']];
  // In der 3D-Ansicht heißen zwei Oberflächen anders, weil das Modell sie anders zeigt als die Bilder der v3.
  // «felt» ist in 3D Kristall (Gari, 05.12.2026: Filz, Fell und Plüsch funktionierten nicht: «¿se puede un cristal?»).
  const NAMEN_3D={stone:'Marmor',felt:'Kristall'};
  // Nur in 3D (Gari, 05.12.2026: «sí prueba el pompón. Prueba el Filz también, si no funciona lo quitamos»): Filz mit kurzem
  // Flor an jeder Form, Pompón (Fell aus Blender) nur an der Kugel. Ohne 3D zeigen beide das Bild «Filz» der v3.
  const OBERFLAECHEN_3D=[['filz','Filz'],['pompon','Pompón']];
  const BILD_EBENE={filz:'felt',pompon:'felt'};
  const KOPF=[['beret','Baskenmütze'],['phones','Kopfhörer']];
  // Farben der dots (aus Garis Bildschirmfotos abgelesen), in ihrer Reihenfolge; Weiß ist die Serie Blanca.
  const FARBEN=[['weiss','Weiß','#ffffff'],['rosa','Rosa','#e977a8'],['orchidee','Orchidee','#cf70d6'],['violett','Violett','#995ef6'],
    ['blau','Blau','#5177f6'],['himmel','Himmelblau','#4eaef8'],['tuerkis','Türkis','#54b8a0'],['limette','Limette','#bbd746'],
    ['gelb','Gelb','#f6cd57'],['koralle','Koralle','#ef876e']];
  const farbwert=k=>(FARBEN.find(([x])=>x===k)||[])[2]||'';
  const DETAILS=[['ring','Ring'],['clip','Clip']];
  const EBENEN=[...OBERFLAECHEN.map(([k])=>k),'eye0','eye1','eye2','eye3',...BRILLEN.slice(1).map(([k])=>k),...KOPF.map(([k])=>k),...DETAILS.map(([k])=>k)];
  // Wer noch nichts gewählt hat: Würfel in Porzellan, rechteckige Brille.
  const STANDARD=Object.freeze({form:'cube',oberflaeche:'ceramic',farbe:'weiss',brille:'frame',kopf:'',ring:false,clip:false,augen:'punkt'});
  const SCHLUESSEL='assistant_avatar',VERSION=1;
  const name=(liste,k)=>(liste.find(([x])=>x===k)||[])[1]||'';
  const hat=(liste,k)=>liste.some(([x])=>x===k);

  function normal(v){
    const o=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
    const form=hat(FORMEN,o.form)?o.form:STANDARD.form;
    let oberflaeche=hat(OBERFLAECHEN,o.oberflaeche)||hat(OBERFLAECHEN_3D,o.oberflaeche)?o.oberflaeche:STANDARD.oberflaeche;
    if(oberflaeche==='pompon'&&form!=='sphere')oberflaeche='filz';
    return {form,oberflaeche,
      farbe:hat(FARBEN,o.farbe)?o.farbe:STANDARD.farbe,brille:hat(BRILLEN,o.brille)||hat(BRILLEN_3D,o.brille)?o.brille:STANDARD.brille,kopf:hat(KOPF,o.kopf)?o.kopf:'',ring:o.ring===true,clip:o.clip===true,augen:hat(AUGEN,o.augen)?o.augen:STANDARD.augen};
  }
  // Reihenfolge der WebP-Rückfallebene und der Editor-Miniaturen (layers()): Oberfläche, Ring, Kopf, Clip, Augen, Brille.
  function ebenen(s,pose=0){
    const z=normal(s);
    return [z.oberflaeche,z.ring&&'ring',z.kopf,z.clip&&'clip','eye'+(pose>=0&&pose<=3?pose:0),z.brille!=='none'&&(BRILLE_BILD[z.brille]||z.brille)].filter(Boolean);
  }
  const datei=(s,ebene)=>BASIS+normal(s).form+'-'+(BILD_EBENE[ebene]||ebene)+'.webp';
  // Eine Wahl im Editor; Baskenmütze und Kopfhörer schließen sich aus, Ring und Clip kommen dazu.
  function waehlen(s,gruppe,wert){
    const n={...normal(s)};
    if(gruppe==='form')n.form=wert;
    else if(gruppe==='oberflaeche')n.oberflaeche=wert;
    else if(gruppe==='farbe')n.farbe=wert;
    else if(gruppe==='brille')n.brille=wert;
    else if(gruppe==='augen')n.augen=wert;
    else if(gruppe==='kopf')n.kopf=n.kopf===wert?'':wert;
    else if(gruppe==='detail'&&hat(DETAILS,wert))n[wert]=!n[wert];
    return normal(n);
  }
  // Beschreibung mit den Namen der 3D-Ansicht (Marmor, Plüsch).
  const beschreibung3d=s=>beschreibung(s).replace(' in '+name(OBERFLAECHEN,'stone')+',',' in '+NAMEN_3D.stone+',').replace(' in '+name(OBERFLAECHEN,'felt')+',',' in '+NAMEN_3D.felt+',');
  function beschreibung(s){
    const z=normal(s),zu=[z.brille!=='none'&&(BRILLE_TEXT[z.brille]||'Brille '+name(BRILLEN,z.brille).toLowerCase()),z.kopf&&name(KOPF,z.kopf),z.ring&&'Ring',z.clip&&'Clip'].filter(Boolean);
    return name(FORMEN,z.form)+' in '+name([...OBERFLAECHEN,...OBERFLAECHEN_3D],z.oberflaeche)+', '+(z.farbe==='weiss'?'weiß':'Farbe '+name(FARBEN,z.farbe))+', Augen '+(z.augen==='punkt'?'schwarz':name(AUGEN,z.augen).toLowerCase())+(zu.length?'; '+zu.join(', '):'');
  }
  const gleich=(a,b)=>JSON.stringify(normal(a))===JSON.stringify(normal(b));

  function starten(w){
    const d=w.document,sb=w.MINDS_SUPABASE,CACHE='minds-assistant-avatar';
    const reduziert=w.matchMedia?w.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
    let zustand=normal(STANDARD),besitzer=null,timer=null;

    const cacheLesen=()=>{try{const c=JSON.parse(w.localStorage.getItem(CACHE)||'null');return c&&typeof c==='object'?c:null}catch{return null}};
    const cacheSchreiben=(user,s)=>{try{w.localStorage.setItem(CACHE,JSON.stringify({user,value:normal(s)}))}catch{}};
    const cacheLoeschen=()=>{try{w.localStorage.removeItem(CACHE)}catch{}};

    // 3D (Serie Blanca 3D von Dot, 05.12.2026): vorerst ein Test je Gerät, eingeschaltet im Editor mit «3D-Ansicht testen».
    // Ohne den Schalter bleibt alles bei den WebP-Ebenen; Modul und Modelle werden dann gar nicht geladen.
    // Mit ihm bleibt die WebP-Ansicht im DOM, bis ein echtes WebGL-Bild vorliegt, und ist der Rückfall, wenn WebGL fehlt.
    const DREI_D='minds-avatar-3d';
    const dreiD=()=>{try{return w.localStorage.getItem(DREI_D)==='1'}catch{return false}};
    let liveImport;
    const vorschauBilder=new Map();
    const liveSetzen=(el,view,z,stand)=>void view.set(z).then(ok=>{
      if(el.dataset.avatarStand!==stand||!el.isConnected)return;
      // Neu gewählte Form: Freude, sobald sie steht (wie bei den dots beim Auswählen).
      if(el.dataset.freude){delete el.dataset.freude;if(ok)view.react?.('freude')}
      if(el.classList.contains('assistant-avatar--gross')){
        el.tabIndex=ok?0:-1;
        el.closest('.office-avatar-editor')?.querySelectorAll('[data-avatar3d-control]').forEach(b=>b.hidden=!ok);
        if(ok)el.setAttribute('aria-description','Mit den Pfeiltasten drehen.');
      }
      if(!ok&&!el.querySelector('img[data-koerper]')?.naturalWidth&&el.querySelector('img[data-koerper]')?.complete)el.classList.add('is-fehlt');
    });
    // Blick (Gari, 05.12.2026, Vorschlag «Mirada viva», «pruébalas»): beim Schreiben schaut der Avatar zur Eingabe
    // hinunter, während der Assistent arbeitet nach oben zur Seite, mit der Antwort kurz zu dir; sonst schaut er von
    // selbst ab und zu umher (im Modul). Nur mit 3D; bei reduzierter Bewegung bleiben die Augen ruhig (im Modul).
    let tippenBis=0,blickJetzt='',blickUhr=null,blickZurueck=null;
    const arbeitet=()=>!!d.getElementById('isabellaChatActivity')||!!d.querySelector('#sendButton.is-working');
    const blicken=(x,y)=>{for(const el of d.querySelectorAll('.assistant-avatar'))el.__tba3d?.look?.(x,y)};
    // Reaktionen (Gari, 05.12.2026: «agrega las dos reacciones al estilo dots»): «nicken», wenn die Antwort da ist;
    // «freude» beim Wählen einer Form, beim Speichern und mit «Geste testen». Das Modul lässt sie bei reduzierter
    // Bewegung und in ruhenden Ansichten aus.
    const reagieren=art=>{for(const el of d.querySelectorAll('.assistant-avatar'))el.__tba3d?.react?.(art)};
    function blickSetzen(){
      if(!dreiD()||d.hidden)return;
      const jetzt=arbeitet()?'denken':Date.now()<tippenBis?'tippen':'';
      if(jetzt===blickJetzt)return;
      const vorher=blickJetzt;blickJetzt=jetzt;clearTimeout(blickZurueck);
      if(jetzt==='denken')blicken(.55,.75);
      else if(jetzt==='tippen')blicken(-.1,-.85);
      else if(vorher==='denken'){blicken(0,0);reagieren('nicken');blickZurueck=setTimeout(()=>blicken(null),1600)}
      else blicken(null);
    }
    d.addEventListener('input',e=>{if(e.target?.id==='chatInput'&&dreiD()){tippenBis=Date.now()+1400;blickSetzen()}},true);
    const blickStarten=()=>{blickUhr??=setInterval(blickSetzen,350)};
    const liveModule=(el,z)=>{
      if(!dreiD())return;
      blickStarten();
      const stand=el.dataset.avatarStand;
      if(el.__tba3d)return;
      const mount=()=>{
        if(el.dataset.avatarPending===stand)delete el.dataset.avatarPending;
        if(!dreiD()||!el.isConnected||el.dataset.avatarStand!==stand||el.__tba3d||!w.TBA_AVATAR_3D)return;
        const gross=el.classList.contains('assistant-avatar--gross');
        const view=w.TBA_AVATAR_3D.create(el,{animated:!el.matches('.office-avatar-chatzeile .assistant-avatar'),interactive:gross});
        if(view)liveSetzen(el,view,z,stand);
      };
      if(w.TBA_AVATAR_3D){mount();return;}
      if(el.dataset.avatarPending===stand)return;
      el.dataset.avatarPending=stand;
      liveImport??=import('./office-avatar-3d.js?v=10').catch(()=>null);
      void liveImport.then(mount);
    };
    function zeichnen(el,s=zustand,pose=0){
      if(!el)return;
      const z=normal(s),stand=JSON.stringify(z);
      el.classList.add('assistant-avatar');
      if(el.dataset.avatarStand===stand&&el.childElementCount){liveModule(el,z);return;}
      const bilder=()=>{
        const liste=ebenen(z,pose).map(e=>{
          const img=d.createElement('img');img.alt='';img.decoding='async';img.draggable=false;
          if(e===z.oberflaeche)img.dataset.koerper='1';if(/^eye\d$/.test(e))img.dataset.auge='1';
          img.addEventListener('error',()=>{if(img.dataset.koerper){if(!el.__tba3d)el.classList.add('is-fehlt');}else img.remove()},{once:true});
          img.src=datei(z,e);return img;
        });
        // Farbe: eine Fläche in der Farbe, auf den Körper beschnitten, unter dem weißen Körper, der sie multipliziert.
        if(z.farbe!=='weiss'){
          const f=d.createElement('span');f.className='assistant-avatar-farbe';f.dataset.farbe=z.farbe;
          const maske='url("'+datei(z,z.oberflaeche)+'")';f.style.backgroundColor=farbwert(z.farbe);
          f.style.webkitMaskImage=maske;f.style.maskImage=maske;liste[0].dataset.gefaerbt='1';liste.unshift(f);
        }
        return liste;
      };
      // Steht schon ein 3D-Bild: es bleibt, bis das neue fertig ist; die Bilder darunter (Rückfall) werden still getauscht.
      // Sonst blitzten beim Wechseln im Editor die alten Renderings auf (Gari, 05.12.2026).
      if(el.__tba3d&&dreiD()&&el.dataset.avatar3d==='ready'){
        el.dataset.avatarStand=stand;
        el.querySelectorAll(':scope > img, :scope > .assistant-avatar-farbe').forEach(i=>i.remove());
        el.prepend(...bilder().map(img=>{img.style.visibility='hidden';return img}));
        liveSetzen(el,el.__tba3d,z,stand);
        return;
      }
      el.__tba3d?.destroy();
      el.dataset.avatarStand=stand;el.classList.remove('is-fehlt');
      el.replaceChildren(...bilder());
      liveModule(el,z);
      // Die anderen Augen vorladen, damit das Blinzeln nicht flackert.
      for(const p of [1,2,3]){const v=new w.Image();v.src=datei(z,'eye'+p)}
    }
    function pose(el,p){
      el.__tba3d?.setPose(p);
      const img=el.querySelector('img[data-auge]');if(!img||!el.dataset.avatarStand)return;
      try{img.src=datei(JSON.parse(el.dataset.avatarStand),'eye'+p)}catch{}
    }
    function dreiDSetzen(an){
      try{if(an)w.localStorage.setItem(DREI_D,'1');else w.localStorage.removeItem(DREI_D)}catch{}
      if(!an)d.querySelectorAll('.assistant-avatar').forEach(el=>el.__tba3d?.destroy());
      alleFuellen(d);
    }
    function alleFuellen(root=d){
      if(root.matches?.('[data-assistant-avatar]'))zeichnen(root);
      root.querySelectorAll?.('[data-assistant-avatar]').forEach(el=>zeichnen(el));
    }
    function anwenden(){
      alleFuellen(d);
      // Akzent der Chat-Eingabe in der Farbe des Avatars (Gari, 05.12.2026); die Töne stehen in den Design-Tokens.
      const farbe=normal(zustand).farbe;
      if(farbe&&farbe!=='weiss')d.documentElement.dataset.avatarFarbe=farbe;else delete d.documentElement.dataset.avatarFarbe;
      try{w.dispatchEvent(new w.CustomEvent('minds-assistant-avatar',{detail:{avatar:normal(zustand)}}))}catch{}
    }

    // Blinzeln wie bei den dots: etwa alle drei bis vier Sekunden, manchmal zweimal kurz hintereinander; alle sichtbaren
    // Avatare zugleich, nie bei reduzierter Bewegung oder verdeckter Seite.
    function blinzeln(){
      d.querySelectorAll('.assistant-avatar[data-avatar-stand]').forEach(el=>{
        if(el.dataset.geste||!el.offsetParent)return;
        pose(el,1);setTimeout(()=>pose(el,2),62);setTimeout(()=>pose(el,1),132);setTimeout(()=>{if(!el.dataset.geste)pose(el,0)},195);
      });
    }
    function planen(){
      clearTimeout(timer);timer=null;
      if(reduziert.matches)return;
      timer=setTimeout(()=>{if(!d.hidden){blinzeln();if(Math.random()<.3)setTimeout(()=>{if(!d.hidden)blinzeln()},330)}planen()},2800+Math.random()*1400);
    }
    reduziert.addEventListener?.('change',planen);

    async function nutzer(){try{const {data}=await sb.auth.getSession();return data?.session?.user?.id||null}catch{return null}}
    async function laden(){
      const id=await nutzer();besitzer=id;
      if(!id){zustand=normal(STANDARD);anwenden();return zustand}
      const c=cacheLesen();
      // Nur der eigene Zwischenspeicher: wer sich auf demselben Gerät anmeldet, sieht nie den Avatar der anderen Person.
      if(c&&c.user===id){zustand=normal(c.value);anwenden()}else if(c){cacheLoeschen();zustand=normal(STANDARD);anwenden()}
      const {data,error}=await sb.from('isabella_preferences').select('value').eq('user_id',id).eq('preference_key',SCHLUESSEL).maybeSingle();
      if(error||besitzer!==id)return zustand;
      zustand=data?.value?normal(data.value):normal(STANDARD);cacheSchreiben(id,zustand);anwenden();
      return zustand;
    }
    async function speichern(next){
      const id=await nutzer();if(!id)throw new Error('Bitte im Office anmelden.');
      const value={v:VERSION,...normal(next)};
      const {error}=await sb.from('isabella_preferences').upsert({user_id:id,preference_key:SCHLUESSEL,value,
        status:'confirmed',confidence:1,evidence:[{source:'explicit_user_setting',kind:SCHLUESSEL}],updated_at:new Date().toISOString()},
        {onConflict:'user_id,preference_key'});
      if(error)throw error;
      besitzer=id;zustand=normal(value);cacheSchreiben(id,zustand);anwenden();
      return zustand;
    }

    // Auf dem Telefon (ohne Panel-Kopf) steht der Avatar mit dem Namen über dem Chat.
    function chatZeile(){
      const scroll=d.querySelector('#assistantScreen .assistant-scroll');
      if(!scroll||scroll.querySelector('.assistant-identity'))return;
      const zeile=d.createElement('div');zeile.className='assistant-identity';
      zeile.innerHTML='<span class="assistant-avatar" data-assistant-avatar aria-hidden="true"></span><span class="assistant-identity-name" data-assistant-name></span>';
      zeile.querySelector('[data-assistant-name]').textContent=(w.MINDS_ASSISTANT_NAME?.()||'KI-Assistent');
      scroll.insertBefore(zeile,scroll.firstChild);
      zeichnen(zeile.firstChild);
    }

    // Editor in «Mein Assistent». Die Vorschau ändert sich sofort; gespeichert wird mit «Speichern».
    function editor(box){
      if(!box)return;
      let vorschau=normal(zustand),hinweisText='',wartetAufModul=false,modulFehlt=false;
      const el=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
      box.replaceChildren();box.classList.add('office-avatar-editor');
      box.appendChild(el('h3',null,'Aussehen'));
      const buehne=el('div','office-avatar-buehne');
      const gross=el('span','assistant-avatar assistant-avatar--gross');gross.setAttribute('role','img');gross.dataset.avatarVorschau='';
      const chat=el('div','office-avatar-chatzeile');
      const klein=el('span','assistant-avatar');klein.setAttribute('aria-hidden','true');klein.dataset.avatarVorschau='';
      const chatName=el('span','office-avatar-chatname',w.MINDS_ASSISTANT_NAME?.()||'KI-Assistent');
      const chatText=el('span','office-avatar-chattext');chatText.append(chatName,el('small',null,'So im Chat'));
      chat.append(klein,chatText);buehne.append(gross,chat);box.appendChild(buehne);
      const gruppen=[];
      const gruppe=(titel,art,liste,bild)=>{
        const fs=el('fieldset','office-avatar-gruppe office-avatar-gruppe--'+art);fs.appendChild(el('legend',null,titel));
        const reihe=el('div','office-avatar-reihe');
        for(const [wert,label] of liste){
          const b=el('button','office-avatar-wahl');b.type='button';b.dataset.gruppe=art;b.dataset.wert=wert;
          if(bild){const img=el('img');img.alt='';img.decoding='async';img.dataset.bild=bild;img.dataset.wert=wert;b.appendChild(img)}
          b.appendChild(el('span',null,label));
          // Die Gruppe beim Tippen lesen: im Zubehör ist sie «kopf» (eins von beiden) oder «detail» (dazu).
          b.addEventListener('click',()=>waehle(b.dataset.gruppe,wert));reihe.appendChild(b);
        }
        fs.appendChild(reihe);box.appendChild(fs);gruppen.push(fs);return fs;
      };
      gruppe('Form','form',FORMEN,'form');
      // Farben als runde Felder wie bei den dots; der Name steht für Vorlesen und Tooltip am Feld.
      const farben=gruppe('Farbe','farbe',FARBEN.map(([k,n])=>[k,n]));
      farben.querySelectorAll('.office-avatar-wahl').forEach(b=>{
        b.classList.add('office-avatar-farbfeld');b.title=b.textContent;b.setAttribute('aria-label',b.textContent);
        const tupfer=el('i');tupfer.style.backgroundColor=farbwert(b.dataset.wert);b.prepend(tupfer);
      });
      gruppe('Oberfläche','oberflaeche',[...OBERFLAECHEN,...OBERFLAECHEN_3D],'oberflaeche');
      for(const [k] of OBERFLAECHEN_3D)box.querySelector('.office-avatar-wahl[data-gruppe="oberflaeche"][data-wert="'+k+'"]').dataset.nur3d='';
      box.querySelector('.office-avatar-wahl[data-gruppe="oberflaeche"][data-wert="pompon"]').dataset.nurKugel='';
      gruppe('Augen','augen',AUGEN);
      for(const [k] of AUGEN.slice(1))box.querySelector('.office-avatar-wahl[data-gruppe="augen"][data-wert="'+k+'"]').dataset.nur3d='';
      gruppe('Brille','brille',[...BRILLEN,...BRILLEN_3D]);
      for(const [k] of BRILLEN_3D)box.querySelector('.office-avatar-wahl[data-gruppe="brille"][data-wert="'+k+'"]').dataset.nur3d='';
      const zub=gruppe('Zubehör','zubehoer',[...KOPF,...DETAILS]);
      zub.querySelectorAll('button').forEach(b=>{b.dataset.gruppe=hat(KOPF,b.dataset.wert)?'kopf':'detail'});
      zub.appendChild(el('p','small office-avatar-regel','Baskenmütze oder Kopfhörer; Ring und Clip passen zu allem.'));
      const hinweis=el('p','small office-avatar-hinweis');hinweis.setAttribute('aria-live','polite');zub.appendChild(hinweis);
      const aktionen=el('div','office-avatar-aktionen');
      const geste=el('button','secondary','Geste testen');geste.type='button';
      const standard=el('button','secondary','Standard');standard.type='button';
      const sichern=el('button',null,'Speichern');sichern.type='button';
      const dreher=el('button','secondary','Drehen');dreher.type='button';
      dreher.setAttribute('aria-label','Avatar nach rechts drehen');
      const frontal=el('button','secondary','Blick zurücksetzen');frontal.type='button';
      dreher.dataset.avatar3dControl=frontal.dataset.avatar3dControl='';
      dreher.hidden=frontal.hidden=true;
      dreher.addEventListener('click',()=>gross.__tba3d?.turn(.35));
      frontal.addEventListener('click',()=>gross.__tba3d?.reset());
      gross.addEventListener('keydown',e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          if(!gross.__tba3d)return;e.preventDefault();gross.__tba3d.turn(e.key==='ArrowLeft'?-.22:.22);
        }
      });
      aktionen.append(geste,dreher,frontal,standard,sichern);box.appendChild(aktionen);
      const status=el('p','small office-avatar-status');status.setAttribute('role','status');box.appendChild(status);
      const schalter=el('label','settings-check office-avatar-3d-schalter');
      const dreiDKnopf=el('input');dreiDKnopf.type='checkbox';dreiDKnopf.checked=dreiD();
      const dreiDText=el('span',null,'3D-Ansicht testen');dreiDText.appendChild(el('small',null,' · nur auf diesem Gerät; aus bringt die bisherige Ansicht zurück'));
      schalter.append(dreiDKnopf,dreiDText);box.appendChild(schalter);
      dreiDKnopf.addEventListener('change',()=>{dreiDSetzen(dreiDKnopf.checked);zeigen()});

      function vorschau3d(img,z){
        // In der Farbe des Avatars (Gari, 05.12.2026, Bildschirmfoto: weiße Formen auf weißen Knöpfen sah man kaum).
        const key=z.form+'|'+z.oberflaeche+'|'+z.farbe;
        if(img.dataset.bild3d===key)return;
        img.dataset.bild3d=key;img.hidden=false;
        if(vorschauBilder.has(key)){img.style.visibility='';img.src=vorschauBilder.get(key);return}
        if(!w.TBA_AVATAR_3D?.bild&&modulFehlt){img.style.visibility='';img.src=datei(z,z.oberflaeche);return}
        img.style.visibility='hidden';
        if(!w.TBA_AVATAR_3D?.bild){
          // Einmal laden; kommt das Modul nicht (offline, blockiert), zeigen die Knöpfe die bisherigen Bilder.
          if(!wartetAufModul){wartetAufModul=true;liveImport??=import('./office-avatar-3d.js?v=10').catch(()=>null);
            void liveImport.then(()=>{wartetAufModul=false;modulFehlt=!w.TBA_AVATAR_3D?.bild;
              if(box.isConnected){box.querySelectorAll('img[data-bild3d]').forEach(i=>delete i.dataset.bild3d);zeigen()}})}
          return;
        }
        void w.TBA_AVATAR_3D.bild({form:z.form,oberflaeche:z.oberflaeche,farbe:z.farbe},96,{nurKoerper:true}).then(url=>{
          if(!url){if(img.dataset.bild3d===key){img.style.visibility='';img.src=datei(z,z.oberflaeche)}return}
          vorschauBilder.set(key,url);
          if(img.dataset.bild3d===key){img.src=url;img.style.visibility=''}
        },()=>{if(img.dataset.bild3d===key){img.style.visibility='';img.src=datei(z,z.oberflaeche)}});
      }
      function zeigen(){
        zeichnen(gross,vorschau);zeichnen(klein,vorschau);
        const drei=dreiD();
        // In 3D ist «stone» Marmor und «felt» Kristall (Gari, 05.12.2026); die Bilder der v3 zeigen Mineral und Filz.
        gross.setAttribute('aria-label','Avatar: '+(drei?beschreibung3d(vorschau):beschreibung(vorschau)));
        for(const [k,n3] of Object.entries(NAMEN_3D)){
          const sp=box.querySelector('.office-avatar-wahl[data-gruppe="oberflaeche"][data-wert="'+k+'"] span');
          if(sp)sp.textContent=drei?n3:name(OBERFLAECHEN,k);
        }
        // Die Sonnenbrille gibt es nur in 3D; gewählt bleibt sie sichtbar, damit man sie wieder abwählen kann.
        box.querySelectorAll('[data-nur3d]').forEach(b=>{const gewaehlt=vorschau[b.dataset.gruppe==='oberflaeche'?'oberflaeche':b.dataset.gruppe==='augen'?'augen':'brille']===b.dataset.wert;
          b.hidden=(!drei&&!gewaehlt)||(b.dataset.nurKugel!==undefined&&vorschau.form!=='sphere')});
        gross.tabIndex=gross.__tba3d?0:-1;
        dreher.hidden=frontal.hidden=!gross.__tba3d;
        if(gross.__tba3d)gross.setAttribute('aria-description','Mit den Pfeiltasten drehen.');
        else gross.removeAttribute('aria-description');
        box.querySelectorAll('.office-avatar-wahl').forEach(b=>{
          const g=b.dataset.gruppe,v=b.dataset.wert;
          const an=g==='form'?vorschau.form===v:g==='oberflaeche'?vorschau.oberflaeche===v:g==='farbe'?vorschau.farbe===v:g==='brille'?vorschau.brille===v:g==='augen'?vorschau.augen===v:g==='kopf'?vorschau.kopf===v:!!vorschau[v];
          b.setAttribute('aria-pressed',an?'true':'false');
          const img=b.querySelector('img');
          // Vorschaubilder: jede Form in der gewählten Oberfläche, jede Oberfläche an der gewählten Form.
          if(img){const s=img.dataset.bild==='form'?{...vorschau,form:v}:{...vorschau,oberflaeche:v};const z=normal(s);
            if(drei){vorschau3d(img,z);return}
            delete img.dataset.bild3d;img.style.visibility='';
            const src=datei(z,z.oberflaeche);if(img.getAttribute('src')!==src){img.hidden=false;img.onerror=()=>{img.hidden=true};img.src=src}}
        });
        hinweis.textContent=hinweisText;
        status.textContent=gleich(vorschau,zustand)?'':'Noch nicht gespeichert.';
      }
      function waehle(art,wert){
        const vorher=vorschau.kopf,formVorher=vorschau.form;
        vorschau=waehlen(vorschau,art,wert);
        if(art==='form'&&vorschau.form!==formVorher&&gross.__tba3d)gross.dataset.freude='1';
        hinweisText=art==='kopf'&&vorher&&vorschau.kopf&&vorher!==vorschau.kopf?name(KOPF,vorschau.kopf)+' ersetzt '+(vorher==='beret'?'die Baskenmütze':'die Kopfhörer')+'.':'';
        zeigen();
      }
      geste.addEventListener('click',()=>{
        for(const a of [gross,klein]){
          if(reduziert.matches){const an=a.dataset.geste!=='1';a.dataset.geste=an?'1':'';pose(a,an?3:0);continue}
          a.dataset.geste='1';pose(a,1);a.__tba3d?.react?.('freude');
          setTimeout(()=>pose(a,3),105);setTimeout(()=>pose(a,1),1150);setTimeout(()=>{a.dataset.geste='';pose(a,0)},1260);
        }
      });
      standard.addEventListener('click',()=>{vorschau=normal(STANDARD);hinweisText='';zeigen()});
      sichern.addEventListener('click',async()=>{
        sichern.disabled=true;status.textContent='';
        try{await speichern(vorschau);status.textContent='Gespeichert.';gross.__tba3d?.react?.('freude')}
        catch(e){status.textContent='Nicht gespeichert: '+String(e?.message||e)}
        finally{sichern.disabled=false}
      });
      const umbenannt=ev=>{if(!box.isConnected){w.removeEventListener('minds-assistant-name',umbenannt);return}chatName.textContent=ev.detail?.name||chatName.textContent};
      w.addEventListener('minds-assistant-name',umbenannt);
      zeigen();
    }

    // Neue Stellen (der Panel-Kopf wird neu gebaut) bekommen den Avatar ohne Umweg.
    try{
      new w.MutationObserver(liste=>{for(const m of liste)for(const n of m.addedNodes)if(n.nodeType===1)alleFuellen(n)})
        .observe(d.body,{childList:true,subtree:true});
    }catch{}
    sb?.auth?.onAuthStateChange?.((_e,session)=>{
      const id=session?.user?.id||null;
      if(id===besitzer)return;
      if(!id){cacheLoeschen();besitzer=null;zustand=normal(STANDARD);anwenden();return}
      void laden();
    });
    w.TBA_OFFICE_AVATAR=Object.freeze({editor,laden,speichern,zeichnen,zustand:()=>normal(zustand),normal,STANDARD,dreiD,dreiDSetzen});
    chatZeile();alleFuellen(d);planen();
    if(sb)void laden();
  }

  return {normal,ebenen,datei,waehlen,beschreibung,beschreibung3d,starten,FORMEN,OBERFLAECHEN,OBERFLAECHEN_3D,FARBEN,BRILLEN,BRILLEN_3D,AUGEN,NAMEN_3D,KOPF,DETAILS,EBENEN,STANDARD,SCHLUESSEL};
});
