// TBA Office · Avatar des Assistenten (05.12.2026). Gari hat mit Dot die «Avatarstudio · Serie Blanca v3» entworfen
// und am 05.12.2026 freigegeben («sí lo hagas»). Fünf weiße Körper (Tetraeder, Würfel, Oktaeder, Dodekaeder,
// Ikosaeder) in fünf Oberflächen; die Farbe wählt man nicht: Körper und Zubehör weiß, nur die Augen schwarz.
// Brille (eine oder keine), Baskenmütze oder Kopfhörer (eins von beiden), dazu Ring und Clip.
// - Bild: 85 WebP-Ebenen in app/avatar/blanca-v3 (320 × 320, je Körper fest gerahmt, Zubehör schon an den Körper
//   angepasst, z. B. die angehobene Mütze auf dem Würfel). Übereinander gelegt in der Reihenfolge des Entwurfs:
//   Oberfläche, Ring, Kopf, Clip, Augen, Brille. Kein WebGL, keine fremde Bibliothek.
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
  const FORMEN=[['tetrahedron','Tetraeder'],['cube','Würfel'],['octahedron','Oktaeder'],['dodecahedron','Dodekaeder'],['icosahedron','Ikosaeder']];
  const OBERFLAECHEN=[['chalk','Gips matt'],['ceramic','Porzellan seidenmatt'],['stone','Mineral porös'],['felt','Filz'],['enamel','Emaille glänzend']];
  const BRILLEN=[['none','Keine'],['frame','Rechteckig'],['round','Rund'],['opal','Opal'],['mono','Monokel']];
  const KOPF=[['beret','Baskenmütze'],['phones','Kopfhörer']];
  const DETAILS=[['ring','Ring'],['clip','Clip']];
  const EBENEN=[...OBERFLAECHEN.map(([k])=>k),'eye0','eye1','eye2','eye3',...BRILLEN.slice(1).map(([k])=>k),...KOPF.map(([k])=>k),...DETAILS.map(([k])=>k)];
  // Wer noch nichts gewählt hat: Würfel in Porzellan, rechteckige Brille.
  const STANDARD=Object.freeze({form:'cube',oberflaeche:'ceramic',brille:'frame',kopf:'',ring:false,clip:false});
  const SCHLUESSEL='assistant_avatar',VERSION=1;
  const name=(liste,k)=>(liste.find(([x])=>x===k)||[])[1]||'';
  const hat=(liste,k)=>liste.some(([x])=>x===k);

  function normal(v){
    const o=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
    return {form:hat(FORMEN,o.form)?o.form:STANDARD.form,oberflaeche:hat(OBERFLAECHEN,o.oberflaeche)?o.oberflaeche:STANDARD.oberflaeche,
      brille:hat(BRILLEN,o.brille)?o.brille:STANDARD.brille,kopf:hat(KOPF,o.kopf)?o.kopf:'',ring:o.ring===true,clip:o.clip===true};
  }
  // Reihenfolge wie im Entwurf (layers()): Oberfläche, Ring, Kopf, Clip, Augen, Brille.
  function ebenen(s,pose=0){
    const z=normal(s);
    return [z.oberflaeche,z.ring&&'ring',z.kopf,z.clip&&'clip','eye'+(pose>=0&&pose<=3?pose:0),z.brille!=='none'&&z.brille].filter(Boolean);
  }
  const datei=(s,ebene)=>BASIS+normal(s).form+'-'+ebene+'.webp';
  // Eine Wahl im Editor; Baskenmütze und Kopfhörer schließen sich aus, Ring und Clip kommen dazu.
  function waehlen(s,gruppe,wert){
    const n={...normal(s)};
    if(gruppe==='form')n.form=wert;
    else if(gruppe==='oberflaeche')n.oberflaeche=wert;
    else if(gruppe==='brille')n.brille=wert;
    else if(gruppe==='kopf')n.kopf=n.kopf===wert?'':wert;
    else if(gruppe==='detail'&&hat(DETAILS,wert))n[wert]=!n[wert];
    return normal(n);
  }
  function beschreibung(s){
    const z=normal(s),zu=[z.brille!=='none'&&'Brille '+name(BRILLEN,z.brille).toLowerCase(),z.kopf&&name(KOPF,z.kopf),z.ring&&'Ring',z.clip&&'Clip'].filter(Boolean);
    return name(FORMEN,z.form)+' in '+name(OBERFLAECHEN,z.oberflaeche)+', weiß, Augen schwarz'+(zu.length?'; '+zu.join(', '):'');
  }
  const gleich=(a,b)=>JSON.stringify(normal(a))===JSON.stringify(normal(b));

  function starten(w){
    const d=w.document,sb=w.MINDS_SUPABASE,CACHE='minds-assistant-avatar';
    const reduziert=w.matchMedia?w.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
    let zustand=normal(STANDARD),besitzer=null,timer=null;

    const cacheLesen=()=>{try{const c=JSON.parse(w.localStorage.getItem(CACHE)||'null');return c&&typeof c==='object'?c:null}catch{return null}};
    const cacheSchreiben=(user,s)=>{try{w.localStorage.setItem(CACHE,JSON.stringify({user,value:normal(s)}))}catch{}};
    const cacheLoeschen=()=>{try{w.localStorage.removeItem(CACHE)}catch{}};

    // Ein Avatar: übereinander gelegte Bilder. Fehlt der Körper, verschwindet er; fehlt eine Ebene, nur sie.
    function zeichnen(el,s=zustand,pose=0){
      if(!el)return;
      const z=normal(s),stand=JSON.stringify(z);
      el.classList.add('assistant-avatar');
      if(el.dataset.avatarStand===stand&&el.childElementCount)return;
      el.dataset.avatarStand=stand;el.classList.remove('is-fehlt');
      el.replaceChildren(...ebenen(z,pose).map(e=>{
        const img=d.createElement('img');img.alt='';img.decoding='async';img.draggable=false;
        if(e===z.oberflaeche)img.dataset.koerper='1';if(/^eye\d$/.test(e))img.dataset.auge='1';
        img.addEventListener('error',()=>{if(img.dataset.koerper)el.classList.add('is-fehlt');else img.remove()},{once:true});
        img.src=datei(z,e);return img;
      }));
      // Die anderen Augen vorladen, damit das Blinzeln nicht flackert.
      for(const p of [1,2,3]){const v=new w.Image();v.src=datei(z,'eye'+p)}
    }
    function pose(el,p){
      const img=el.querySelector('img[data-auge]');if(!img||!el.dataset.avatarStand)return;
      try{img.src=datei(JSON.parse(el.dataset.avatarStand),'eye'+p)}catch{}
    }
    function alleFuellen(root=d){
      if(root.matches?.('[data-assistant-avatar]'))zeichnen(root);
      root.querySelectorAll?.('[data-assistant-avatar]').forEach(el=>zeichnen(el));
    }
    function anwenden(){
      alleFuellen(d);
      try{w.dispatchEvent(new w.CustomEvent('minds-assistant-avatar',{detail:{avatar:normal(zustand)}}))}catch{}
    }

    // Blinzeln: selten, alle sichtbaren Avatare zugleich, nie bei reduzierter Bewegung oder verdeckter Seite.
    function blinzeln(){
      d.querySelectorAll('.assistant-avatar[data-avatar-stand]').forEach(el=>{
        if(el.dataset.geste||!el.offsetParent)return;
        pose(el,1);setTimeout(()=>pose(el,2),62);setTimeout(()=>pose(el,1),132);setTimeout(()=>{if(!el.dataset.geste)pose(el,0)},195);
      });
    }
    function planen(){
      clearTimeout(timer);timer=null;
      if(reduziert.matches)return;
      timer=setTimeout(()=>{if(!d.hidden)blinzeln();planen()},5200+Math.random()*2800);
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
      let vorschau=normal(zustand),hinweisText='';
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
      gruppe('Oberfläche','oberflaeche',OBERFLAECHEN,'oberflaeche');
      gruppe('Brille','brille',BRILLEN);
      const zub=gruppe('Zubehör','zubehoer',[...KOPF,...DETAILS]);
      zub.querySelectorAll('button').forEach(b=>{b.dataset.gruppe=hat(KOPF,b.dataset.wert)?'kopf':'detail'});
      zub.appendChild(el('p','small office-avatar-regel','Baskenmütze oder Kopfhörer; Ring und Clip passen zu allem.'));
      const hinweis=el('p','small office-avatar-hinweis');hinweis.setAttribute('aria-live','polite');zub.appendChild(hinweis);
      const aktionen=el('div','office-avatar-aktionen');
      const geste=el('button','secondary','Geste testen');geste.type='button';
      const standard=el('button','secondary','Standard');standard.type='button';
      const sichern=el('button',null,'Speichern');sichern.type='button';
      aktionen.append(geste,standard,sichern);box.appendChild(aktionen);
      const status=el('p','small office-avatar-status');status.setAttribute('role','status');box.appendChild(status);

      function zeigen(){
        zeichnen(gross,vorschau);zeichnen(klein,vorschau);
        gross.setAttribute('aria-label','Avatar: '+beschreibung(vorschau));
        box.querySelectorAll('.office-avatar-wahl').forEach(b=>{
          const g=b.dataset.gruppe,v=b.dataset.wert;
          const an=g==='form'?vorschau.form===v:g==='oberflaeche'?vorschau.oberflaeche===v:g==='brille'?vorschau.brille===v:g==='kopf'?vorschau.kopf===v:!!vorschau[v];
          b.setAttribute('aria-pressed',an?'true':'false');
          const img=b.querySelector('img');
          // Vorschaubilder: jede Form in der gewählten Oberfläche, jede Oberfläche an der gewählten Form.
          if(img){const s=img.dataset.bild==='form'?{...vorschau,form:v}:{...vorschau,oberflaeche:v};const z=normal(s);
            const src=datei(z,z.oberflaeche);if(img.getAttribute('src')!==src){img.hidden=false;img.onerror=()=>{img.hidden=true};img.src=src}}
        });
        hinweis.textContent=hinweisText;
        status.textContent=gleich(vorschau,zustand)?'':'Noch nicht gespeichert.';
      }
      function waehle(art,wert){
        const vorher=vorschau.kopf;
        vorschau=waehlen(vorschau,art,wert);
        hinweisText=art==='kopf'&&vorher&&vorschau.kopf&&vorher!==vorschau.kopf?name(KOPF,vorschau.kopf)+' ersetzt '+(vorher==='beret'?'die Baskenmütze':'die Kopfhörer')+'.':'';
        zeigen();
      }
      geste.addEventListener('click',()=>{
        for(const a of [gross,klein]){
          if(reduziert.matches){const an=a.dataset.geste!=='1';a.dataset.geste=an?'1':'';pose(a,an?3:0);continue}
          a.dataset.geste='1';pose(a,1);
          setTimeout(()=>pose(a,3),105);setTimeout(()=>pose(a,1),1150);setTimeout(()=>{a.dataset.geste='';pose(a,0)},1260);
        }
      });
      standard.addEventListener('click',()=>{vorschau=normal(STANDARD);hinweisText='';zeigen()});
      sichern.addEventListener('click',async()=>{
        sichern.disabled=true;status.textContent='';
        try{await speichern(vorschau);status.textContent='Gespeichert.'}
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
    w.TBA_OFFICE_AVATAR=Object.freeze({editor,laden,speichern,zeichnen,zustand:()=>normal(zustand),normal,STANDARD});
    chatZeile();alleFuellen(d);planen();
    if(sb)void laden();
  }

  return {normal,ebenen,datei,waehlen,beschreibung,starten,FORMEN,OBERFLAECHEN,BRILLEN,KOPF,DETAILS,EBENEN,STANDARD,SCHLUESSEL};
});
