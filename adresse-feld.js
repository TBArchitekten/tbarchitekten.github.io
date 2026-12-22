/* TBA Office · Adresse mit Vorschlägen und Karte (22.12.2026, Claude; Edgar Martínez: wie auf anderen Seiten eine Adresse auswählen und auf
   der Karte sehen, statt sie nur zu tippen). Wer auswählt, hat Postleitzahl, Ort, Bundesland und den Punkt auf der Karte in einem Zug; wer
   weitertippt, behält seinen Text. Vorschläge von Photon (OpenStreetMap), Karte von basemap.de, Flurstücke und Luftbild von den
   Vermessungsämtern: alles offen, ohne Schlüssel und ohne Kosten. Im Browser window.TBA_ADRESSE, in Node module.exports (Tests, ohne Netz). */
(function(root){
'use strict';
const s=v=>v===null||v===undefined?'':String(v),esc=v=>s(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LAND=Object.freeze({'Bayern':'BY','Baden-Württemberg':'BW','Berlin':'BE','Brandenburg':'BB','Bremen':'HB','Hamburg':'HH','Hessen':'HE','Mecklenburg-Vorpommern':'MV','Niedersachsen':'NI','Nordrhein-Westfalen':'NW','Rheinland-Pfalz':'RP','Saarland':'SL','Sachsen':'SN','Sachsen-Anhalt':'ST','Schleswig-Holstein':'SH','Thüringen':'TH'});
const SUCHE='https://photon.komoot.io/api/',FLST=/flurst|\bflst\b|gemarkung|fl\.?\s*-?\s*nr|\d+\s*\/\s*\d+/i;

/* Ein Treffer von Photon: Straße mit Nummer, Postleitzahl, Ort, Bundesland, Punkt. haus: die Hausnummer steht auf der Karte. */
function ausTreffer(f){
  const p=f?.properties||{},[lon,lat]=f?.geometry?.coordinates||[];if(!Number.isFinite(lat)||!Number.isFinite(lon)||p.countrycode&&p.countrycode!=='DE')return null;
  const ort=s(p.city||p.town||p.village||(['city','locality','district'].includes(p.type)?p.name:'')),strasse=s(p.street||(p.type==='street'?p.name:'')),nummer=s(p.housenumber),plz=s(p.postcode);if(!ort)return null;
  const zeile=strasse?[strasse,nummer].filter(Boolean).join(' '):p.name&&p.name!==ort?s(p.name):'',unten=[plz,ort].filter(Boolean).join(' ');
  return {text:[zeile,unten].filter(Boolean).join(', '),zeile:zeile||ort,unten:zeile?unten:s(p.state),teil:p.district&&p.district!==ort?s(p.district):'',strasse,nummer,plz,ort,bundesland:s(p.state),land:LAND[p.state]||'',lat,lon,haus:!!nummer};
}
const nummerAus=t=>(/^\D*?\p{L}[^\d,]*?\s(\d+\s?[a-z]?(?:\s?[-–/]\s?\d+\s?[a-z]?)?)(?=\s|,|$)/iu.exec(s(t).trim())||[])[1]||'';
/* Die Vorschläge zu einem Text. Kennt die Karte die Straße, aber nicht die Nummer, bleibt die getippte stehen: Das Haus gibt es vielleicht
   noch nicht. */
function vorschlaege(json,text){
  const nr=nummerAus(text),out=new Map();for(const f of Array.isArray(json?.features)?json.features:[]){
    const t=ausTreffer(f);if(!t)continue;if(nr&&t.strasse&&!t.nummer&&!/^\d{5}$/.test(nr)){t.nummer=nr;t.zeile=t.strasse+' '+nr;t.text=[t.zeile,t.unten].join(', ')}if(!out.has(t.text))out.set(t.text,t)}
  return [...out.values()].slice(0,6);
}
// ---------- Karte ----------
const R=20037508.342789244,mercator=(lat,lon)=>[lon*R/180,Math.log(Math.tan((90+lat)*Math.PI/360))/(Math.PI/180)*R/180];
const KARTEN=Object.freeze({
  karte:{name:'Karte',url:'https://sgx.geodatenzentrum.de/wms_basemapde',layer:'de_basemapde_web_raster_farbe',quelle:'© basemap.de / BKG'},
  flst:{name:'Flurstücke',nur:'BY',url:'https://geoservices.bayern.de/od/wms/alkis/v1/parzellarkarte',layer:'by_alkis_parzellarkarte_farbe',quelle:'Bayerische Vermessungsverwaltung, CC BY 4.0'},
  luft_BY:{name:'Luftbild',nur:'BY',url:'https://geoservices.bayern.de/od/wms/dop/v1/dop20',layer:'by_dop20c',jpeg:true,quelle:'Bayerische Vermessungsverwaltung, CC BY 4.0'},
  luft_BW:{name:'Luftbild',nur:'BW',url:'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C',layer:'IMAGES_DOP_20_RGB',jpeg:true,utm:true,quelle:'LGL Baden-Württemberg, dl-de/by-2-0'}
});
// Ein Bild um den Punkt: weite in Metern von links nach rechts, b und h in Bildpunkten.
function kartenUrl(art,{lat,lon},{b,h,weite}){
  const k=KARTEN[art],[x,y]=mercator(lat,lon),dx=weite/Math.cos(lat*Math.PI/180)/2,dy=dx*h/b;
  return k.url+'?service=WMS&version=1.1.1&request=GetMap&layers='+k.layer+'&styles=&srs=EPSG:3857&bbox='+[x-dx,y-dy,x+dx,y+dy].map(v=>v.toFixed(1)).join(',')+'&width='+Math.round(b)+'&height='+Math.round(h)+'&format=image/'+(k.jpeg?'jpeg':'png');
}
const arten=land=>Object.entries(KARTEN).filter(([,k])=>!k.nur||k.nur===land),WEITEN=[120,260,600,1600,5000];

/* An ein Eingabefeld binden. host: Element um das Feld; ziel: die schon verknüpfte Adresse oder null; gewaehlt(t): eine Adresse ist gewählt;
   geloest(): der Text wurde danach geändert. Gibt {ziel(), pruefe(text), schliesse()}. */
let zahl=0;
function anbinden(host,{ziel=null,gewaehlt=()=>{},geloest=()=>{}}={}){
  const feld=host.querySelector('input'),nr=++zahl,liste=document.createElement('ul'),bild=document.createElement('figure');liste.className='ad-liste';liste.id='ad-'+nr;liste.setAttribute('role','listbox');liste.setAttribute('aria-label','Vorschläge');liste.hidden=true;bild.className='ad-karte';bild.hidden=true;
  host.classList.add('ad');host.append(liste,bild);const oben=()=>host.style.setProperty('--ad-oben',(feld.getBoundingClientRect().bottom-host.getBoundingClientRect().top).toFixed(0)+'px');for(const [k,v] of Object.entries({role:'combobox','aria-autocomplete':'list','aria-expanded':'false','aria-controls':liste.id,autocomplete:'off',spellcheck:'false'}))feld.setAttribute(k,v);
  let l=[],an=-1,uhr=0,frage=null,art='karte',stufe=1;
  const zu=()=>{liste.hidden=true;an=-1;feld.setAttribute('aria-expanded','false');feld.removeAttribute('aria-activedescendant')};
  const markiere=i=>{an=i;[...liste.querySelectorAll('[role=option]')].forEach((x,j)=>x.setAttribute('aria-selected',String(j===i)));if(i>=0){feld.setAttribute('aria-activedescendant',liste.id+'-'+i);liste.children[i]?.scrollIntoView?.({block:'nearest'})}else feld.removeAttribute('aria-activedescendant')};
  const zeige=()=>{liste.innerHTML=l.map((t,i)=>'<li role="option" id="'+liste.id+'-'+i+'" aria-selected="false" data-i="'+i+'"><b>'+esc(t.zeile)+'</b><span>'+esc([t.unten,t.teil].filter(Boolean).join(', '))+'</span></li>').join('');liste.hidden=!l.length;if(l.length)oben();feld.setAttribute('aria-expanded',String(!!l.length));an=-1};
  const karte=()=>{
    bild.hidden=!ziel;if(!ziel){bild.innerHTML='';return}const da=arten(ziel.land);if(!da.some(([k])=>k===art))art='karte';const px=Math.min(1400,Math.round((bild.clientWidth||640)*Math.min(2,root.devicePixelRatio||1))),weit=art==='flst'?Math.min(WEITEN[stufe],260):WEITEN[stufe],h=Math.round(px*((root.innerWidth||1200)<=600?.62:.44)),K=KARTEN[art],o=ziel.lat.toFixed(6)+','+ziel.lon.toFixed(6);
    bild.innerHTML='<div class="ad-bild"><img alt="Karte um '+esc(ziel.text)+'" src="'+esc(kartenUrl(art,ziel,{b:px,h,weite:weit}))+'"><i class="ad-punkt" aria-hidden="true"></i><div class="ad-art" role="group" aria-label="Darstellung">'+da.map(([k,x])=>'<button type="button" data-ad-art="'+k+'" aria-pressed="'+(k===art)+'">'+x.name+'</button>').join('')+'</div><div class="ad-weite"><button type="button" data-ad-weite="-1" aria-label="Näher"'+(stufe?'':' disabled')+'>+</button><button type="button" data-ad-weite="1" aria-label="Weiter weg"'+(stufe<WEITEN.length-1&&art!=='flst'?'':' disabled')+'>−</button></div></div>'+
      '<figcaption><span><b>'+esc(ziel.text)+'</b>'+(ziel.bundesland?', '+esc(ziel.bundesland):'')+(ziel.haus===false&&ziel.nummer?'<br>Die Hausnummer kennt die Karte nicht; der Punkt zeigt die Straße.':'')+'</span><span><a href="https://maps.apple.com/?ll='+o+'&q='+encodeURIComponent(ziel.text)+'" target="_blank" rel="noopener">Apple Karten</a><a href="https://www.google.com/maps/search/?api=1&query='+o+'" target="_blank" rel="noopener">Google Maps</a></span><small>'+esc(K.quelle)+'. Adresse © OpenStreetMap-Mitwirkende</small></figcaption>';
    bild.querySelector('img').onerror=e=>{e.target.closest('.ad-bild').classList.add('fehlt')};
  };
  const nimm=t=>{ziel=t;feld.value=t.text;stufe=t.haus?1:t.strasse?2:3;art='karte';l=[];zu();karte();gewaehlt(t)};
  const hole=async text=>{frage?.abort();frage=new AbortController();const u=setTimeout(()=>frage?.abort(),6000);try{const r=await fetch(SUCHE+'?q='+encodeURIComponent(text)+'&lang=de&limit=8&lat=48.37&lon=10.9&bbox=5.8,47.2,15.1,55.1',{signal:frage.signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('Antwort '+r.status);return vorschlaege(await r.json(),text)}finally{clearTimeout(u)}};
  feld.addEventListener('input',()=>{
    if(ziel&&feld.value.trim()!==ziel.text){ziel=null;karte();geloest()}clearTimeout(uhr);const t=feld.value.trim();if(t.length<4||FLST.test(t)){l=[];zu();return}
    uhr=setTimeout(async()=>{try{const x=await hole(t);if(feld.value.trim()!==t||ziel)return;l=x;zeige()}catch{/* ohne Vorschläge geht es auch */}},280);
  });
  feld.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!liste.hidden){e.preventDefault();zu();return}if(liste.hidden||!l.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();markiere((an+(e.key==='ArrowDown'?1:-1)+l.length+(an<0&&e.key==='ArrowUp'?1:0))%l.length)}else if(e.key==='Enter'&&an>=0){e.preventDefault();e.stopPropagation();nimm(l[an])}
  });
  feld.addEventListener('blur',()=>setTimeout(()=>{if(!host.contains(document.activeElement))zu()},150));
  liste.addEventListener('pointerdown',e=>e.preventDefault());liste.addEventListener('click',e=>{const x=e.target.closest('[data-i]');if(x){e.preventDefault();nimm(l[Number(x.dataset.i)])}});
  bild.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.adArt)art=b.dataset.adArt;else stufe=Math.max(0,Math.min(WEITEN.length-1,stufe+Number(b.dataset.adWeite)));karte()});
  if(ziel){stufe=ziel.haus===false?2:1;karte()}
  return {ziel:()=>ziel,schliesse:zu,
    // Ein Text, der schon dasteht, aber nicht verknüpft ist: Findet die Karte genau ein solches Haus, ist es das.
    pruefe:async()=>{const t=feld.value.trim();if(ziel||t.length<6||FLST.test(t))return null;try{const x=await hole(t),n=nummerAus(t).replace(/\s/g,'').toLowerCase(),g=x.filter(q=>q.haus&&q.nummer.replace(/\s/g,'').toLowerCase()===n);if(!n||g.length!==1||ziel||feld.value.trim()!==t)return null;return g[0]}catch{return null}},
    nimm};
}
const api={LAND,FLST,ausTreffer,vorschlaege,nummerAus,mercator,kartenUrl,arten,anbinden};
root.TBA_ADRESSE=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
