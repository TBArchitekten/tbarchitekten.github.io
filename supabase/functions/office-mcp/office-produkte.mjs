// TBA Office connector · Produktbibliothek (30.12.2026, Claude; Auftrag von Gari am 30.12.2026). Wer in einem Chat Produkte recherchiert
// oder ein ganzes Paket bekommt (Tabelle, Datenblätter, Fotos), gibt es hier ab, statt es abzutippen:
//   search_products    was es schon gibt;
//   add_products       legt Produkte und Hersteller an oder ergänzt sie und nennt je Datei eine Adresse zum Hochladen;
//   add_product_files  trägt ein, was dort angekommen ist. Was erwartet wird, merkt sich das Office (office_produkt_ablage), nicht der Chat.
// Die Regeln der Seite gelten auch hier: Alles kommt als «Entwurf», geprüft wird von einem Menschen. Was in der Bibliothek steht, bleibt;
// ergänzt wird nur, was fehlt. Zweimal dasselbe ergibt nichts doppelt, auch nicht nach einem Abbruch. Preise sind netto und nennen ihre
// Quelle. Geschrieben wird mit den Rechten der Person; die Dateien gehen am Werkzeug vorbei direkt in die Ablage (Adresse zwei Stunden gültig).
import '../_office/produktbibliothek-import.js';
import {alle} from '../_office/alle.mjs';
import {ToolError,must,isDay} from './office-tools.mjs';

const IMP=globalThis.TBA_PRODUKT_IMPORT;
export const BUCKET='office-produkte',MAX_PRODUKTE=20,MAX_DATEIEN=12;
export const KATEGORIEN=Object.freeze(['bodenbelag','wandbelag','decke','fassade','fenster_tueren','sanitaer','spiegel','heizkoerper','kamine','licht','schalter','beschlaege','sonstiges']);
export const EINHEITEN=Object.freeze(['m²','m','m³','St','psch','kg','t','h']);
export const DOKUMENTARTEN=Object.freeze(['datenblatt','preisliste','verlegeanleitung','pflegeanleitung','leistungserklaerung','epd','zertifikat','angebot','sicherheitsdatenblatt','bild','sonstiges']);
export const PREISARTEN=Object.freeze(['listenpreis_material','angebot_material','angebot_eingebaut']);
const ENDUNG=Object.freeze({'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'});
const MAX_BYTES=25*1024*1024,MAX_MERKMALE=40;
const FIRMA=Object.freeze({website:300,adresse:300,telefon:300,email:300,ansprechpartner:600,notiz:2000});
const SEITE='https://tbarchitekten.github.io/produktbibliothek.html?id=';
// «m2» geschrieben, m² gemeint: Nicht jeder Chat zeigt die Hochzahl.
const HOCHZAHL=Object.freeze({m2:'m²',m3:'m³'});
const rein=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
const gleicheFirma=(a,b)=>!!a&&!!b&&(IMP.falten(a)===IMP.falten(b)||IMP.gleicheFirma(a,b));
const dasselbe=(p,e)=>IMP.falten(p.name)===IMP.falten(e.name)&&(p.hersteller&&e.hersteller?gleicheFirma(p.hersteller,e.hersteller):!p.hersteller&&!e.hersteller);

/** Das Paket: als Felder oder als Text (dasselbe Objekt als JSON, etwa aus einer vorbereiteten Datei). */
export function paketAus(a){
  if(!a?.text)return a||{};
  try{const o=JSON.parse(a.text);if(o&&typeof o==='object'&&!Array.isArray(o))return o}catch{}
  throw new ToolError('text ist kein lesbares JSON-Objekt.');
}
/** Prüft ein ganzes Paket, bevor irgendetwas geschrieben wird, und sagt alles auf einmal, was nicht passt. */
export function pruefePaket(a){
  const fehler=[],sag=(wo,was)=>{if(fehler.length<40)fehler.push(wo+': '+was)};
  const text=(o,k,max,wo,pflicht=false)=>{const v=rein(o?.[k]);if(!v){if(pflicht)sag(wo,k+' fehlt');return null}if(v.length>max){sag(wo,k+' hat '+v.length+' Zeichen, möglich sind '+max);return null}return v};
  const link=(o,k,max,wo)=>{const v=text(o,k,max,wo);if(v&&!/^https:\/\/\S+$/.test(v)){sag(wo,k+' muss mit https:// beginnen');return null}return v};
  const liste=(v,max,wo,was)=>{const l=Array.isArray(v)?v:v==null?[]:null;if(!l){sag(wo,was+' ist keine Liste');return []}if(l.length>max)sag(wo,was+': höchstens '+max);return l.slice(0,max)};
  const seite=(v,wo)=>{if(v==null||v==='')return null;const n=Number(v);if(Number.isInteger(n)&&n>=1&&n<=2000)return n;sag(wo,'seite muss eine ganze Zahl sein');return null};
  const hersteller=liste(a.hersteller,40,'Paket','hersteller').map((h,i)=>{
    const wo='Hersteller '+(i+1)+(h?.firma?' («'+rein(h.firma).slice(0,40)+'»)':''),o={firma:text(h,'firma',200,wo,true)};
    for(const [k,max] of Object.entries(FIRMA))o[k]=k==='website'?link(h,k,max,wo):text(h,k,max,wo);
    return o;
  });
  const produkte=liste(a.produkte,MAX_PRODUKTE,'Paket','produkte').map((p,i)=>{
    const wo='Produkt '+(i+1)+(p?.name?' («'+rein(p.name).slice(0,40)+'»)':'');
    const o={name:text(p,'name',200,wo,true),hersteller:text(p,'hersteller',160,wo),kategorie:rein(p?.kategorie),serie:text(p,'serie',160,wo),familie:text(p,'familie',160,wo),
      beschreibung:text(p,'beschreibung',4000,wo),farbe:text(p,'farbe',7,wo),quelle_url:link(p,'quelle_url',600,wo)};
    if(!KATEGORIEN.includes(o.kategorie))sag(wo,'kategorie ist eine von '+KATEGORIEN.join(', '));
    if(o.farbe&&!/^#[0-9a-f]{6}$/i.test(o.farbe))sag(wo,'farbe als Hex-Farbe, etwa #d8cfbd');
    o.dateien=liste(p?.dateien,MAX_DATEIEN,wo,'dateien').map((d,j)=>{
      const da=wo+', Datei '+(j+1),x={name:text(d,'name',200,da,true),art:rein(d?.art)||'sonstiges',mime:rein(d?.mime),bytes:Number(d?.bytes),seiten:seite(d?.seiten,da),gelesen:d?.gelesen===true};
      if(!DOKUMENTARTEN.includes(x.art))sag(da,'art ist eine von '+DOKUMENTARTEN.join(', '));
      if(!ENDUNG[x.mime])sag(da,'mime ist PDF, JPEG, PNG oder WebP');
      if(!Number.isInteger(x.bytes)||x.bytes<1||x.bytes>MAX_BYTES)sag(da,'bytes: die Größe der Datei, höchstens 25 MB');
      return x;
    });
    const namen=o.dateien.map(d=>d.name);if(new Set(namen).size!==namen.length)sag(wo,'zwei Dateien heißen gleich');
    const datei=(x,da)=>{const n=text(x,'datei',200,da);if(n&&!namen.includes(n)){sag(da,'die Datei «'+n.slice(0,60)+'» steht nicht unter dateien');return null}return n};
    o.merkmale=liste(p?.merkmale,MAX_MERKMALE,wo,'merkmale').map((m,j)=>{const da=wo+', Merkmal '+(j+1);return {feld:text(m,'feld',60,da,true),wert:text(m,'wert',200,da,true),seite:seite(m?.seite,da),datei:datei(m,da)}});
    const felder=o.merkmale.map(m=>IMP.falten(m.feld));if(new Set(felder).size!==felder.length)sag(wo,'ein Merkmal steht doppelt');
    o.fehlend=liste(p?.fehlend,20,wo,'fehlend').map(f=>rein(f).slice(0,120)).filter(Boolean);
    o.preise=liste(p?.preise,10,wo,'preise').map((x,j)=>{
      const da=wo+', Preis '+(j+1),b=Math.round(Number(x?.betrag)*100)/100,y={art:rein(x?.art)||'listenpreis_material',betrag:b,einheit:HOCHZAHL[rein(x?.einheit)]||rein(x?.einheit),stand:text(x,'stand',10,da),kommentar:text(x,'kommentar',1000,da),seite:seite(x?.seite,da),datei:datei(x,da)};
      y.quelle=y.datei||text(x,'quelle',300,da,true);
      if(!PREISARTEN.includes(y.art))sag(da,'art ist eine von '+PREISARTEN.join(', '));
      if(!Number.isFinite(b)||b<=0)sag(da,'betrag ist eine Zahl über 0, netto in Euro');
      if(!EINHEITEN.includes(y.einheit))sag(da,'einheit ist eine von '+EINHEITEN.join(', '));
      if(y.stand&&!isDay(y.stand))sag(da,'stand als JJJJ-MM-TT');
      return y;
    });
    return o;
  });
  produkte.forEach((p,i)=>{if(p.name&&produkte.findIndex(q=>q.name&&dasselbe(p,q))<i)sag('Produkt '+(i+1),'«'+p.name.slice(0,60)+'» steht zweimal im Paket')});
  if(!produkte.length&&!hersteller.length)sag('Paket','es ist leer');
  if(fehler.length)throw new ToolError('Noch nichts geschrieben. Bitte ändern:\n- '+fehler.join('\n- '));
  return {hersteller,produkte};
}

/** @param {{sb:any,userId:string,uuid?:()=>string}} o */
export function createOfficeProdukteTools({sb,userId,uuid=()=>crypto.randomUUID()}){
  if(!sb||!userId)throw new TypeError('office_produkte_context_required');
  const mitArchiv=async()=>must(await alle(()=>sb.from('office_produkte').select('id,typ,kategorie,name,hersteller,hersteller_id,serie,familie,beschreibung,farbe,merkmale,fehlend,quelle_url,status,archiviert').order('id')),'Produkte');
  const bibliothek=async()=>(await mitArchiv()).filter(e=>!e.archiviert);
  const katalog=async()=>must(await alle(()=>sb.from('office_hersteller').select('id,firma,kategorien,website,adresse,telefon,email,ansprechpartner,notiz').eq('archiviert',false).order('id')),'Hersteller');
  // Trägt ein, was in der Ablage angekommen ist, und nennt, was noch fehlt (Migration 20261230120000).
  const eintragen=async()=>must(await sb.rpc('office_produkt_dateien_eintragen'),'Dateien');
  const kurz=(e,seite)=>{const klaeren=IMP.lieferbarkeit(e.merkmale)||IMP.linkWeg(seite,e.quelle_url);return {id:e.id,name:e.name,hersteller:e.hersteller||null,kategorie:e.kategorie,stand:e.status==='geprueft'?'geprüft':'Entwurf',...(klaeren?{lieferbarkeit:klaeren}:{}),link:SEITE+e.id}};
  // Wo der Link zum Hersteller nicht mehr zum Produkt führt (office-produkt-seiten, nachts).
  const linksWeg=async()=>new Map(must(await alle(()=>sb.from('office_produkt_seiten').select('produkt_id,url,stand,weg_male,weg_seit,stimmt_am').eq('stand','weg').order('produkt_id')),'Links').map(s=>[s.produkt_id,s]));

  // Das Foto, das auf der Karte steht (das zuletzt nach vorn geholte, sonst das neueste), mit einer Adresse, die eine Stunde gilt.
  async function mitBild(produkte){
    const ids=produkte.map(p=>p.id);if(!ids.length)return produkte;
    const doks=must(await alle(()=>sb.from('office_produkt_dokumente').select('id,produkt_id,storage_path').eq('art','bild').in('produkt_id',ids).order('vorn_seit',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false}).order('id',{ascending:false})),'Fotos');
    const vorn=new Map();for(const d of doks)if(!vorn.has(d.produkt_id))vorn.set(d.produkt_id,d.storage_path);
    const r=vorn.size?await sb.storage.from(BUCKET).createSignedUrls([...vorn.values()],3600):{data:[]};if(r.error)throw new Error('Ablage: '+r.error.message);
    const adresse=new Map((r.data||[]).filter(x=>x.signedUrl).map(x=>[x.path,x.signedUrl]));
    return produkte.map(p=>({...p,bild:adresse.get(vorn.get(p.id))||null}));
  }
  async function searchProducts({query='',kategorie='',limit=12,bilder=false}={}){
    if(kategorie&&!KATEGORIEN.includes(kategorie))throw new ToolError('kategorie ist eine von '+KATEGORIEN.join(', ')+'.');
    const worte=IMP.falten(query).split(' ').filter(Boolean),max=Math.min(Math.max(Number(limit)||12,1),50);
    const treffer=(await bibliothek()).filter(e=>{
      if(e.typ!=='produkt'||(kategorie&&e.kategorie!==kategorie))return false;
      const t=IMP.falten([e.name,e.hersteller,e.serie,e.familie,e.beschreibung,...(e.merkmale||[]).map(m=>m.feld+' '+m.wert)].filter(Boolean).join(' '));return worte.every(w=>t.includes(w));
    }).sort((a,b)=>String(a.name).localeCompare(String(b.name),'de'));
    const fertig=async l=>bilder===true||bilder==='true'?mitBild(l):l,ids=treffer.map(e=>e.id);
    if(!ids.length)return {anzahl:0,produkte:[],hinweis:'Nichts Passendes in der Bibliothek.'};
    const weg=await linksWeg(),knapp=e=>kurz(e,weg.get(e.id));
    if(treffer.length>3)return {anzahl:treffer.length,produkte:await fertig(treffer.slice(0,max).map(knapp))};
    const [preise,dokumente]=await Promise.all([
      sb.from('office_produkt_preise').select('produkt_id,art,betrag,einheit,stand,quelle,kommentar').in('produkt_id',ids).in('art',['listenpreis_material','angebot_material']).order('created_at',{ascending:false}).limit(60).then(r=>must(r,'Preise')),
      sb.from('office_produkt_dokumente').select('produkt_id,art,name,seiten').in('produkt_id',ids).order('created_at',{ascending:false}).limit(120).then(r=>must(r,'Dokumente'))]);
    return {anzahl:treffer.length,produkte:await fertig(treffer.map(e=>({...knapp(e),serie:e.serie,familie:e.familie,beschreibung:e.beschreibung,seite_des_herstellers:e.quelle_url,
      merkmale:(e.merkmale||[]).map(m=>({feld:m.feld,wert:m.wert,seite:m.seite||null})),
      fehlt_noch:IMP.nochOffen(e.fehlend,{preis:preise.some(x=>x.produkt_id===e.id),datenblatt:dokumente.some(x=>x.produkt_id===e.id&&x.art==='datenblatt'),merkmale:e.merkmale}),
      preise_netto:preise.filter(x=>x.produkt_id===e.id).map(({produkt_id:_,...x})=>x),dokumente:dokumente.filter(x=>x.produkt_id===e.id).map(({produkt_id:_,...x})=>x)})))};
  }

  async function firmenAblegen(paket,liste,bestand){
    const raus=[];
    for(const h of paket.hersteller){
      const kategorien=[...new Set(paket.produkte.filter(p=>IMP.firmaZu(paket.hersteller,p.hersteller)===h).map(p=>p.kategorie))],alt=IMP.firmaZu(liste,h.firma,h.website);
      const felder=Object.fromEntries(Object.keys(FIRMA).filter(k=>h[k]&&!alt?.[k]).map(k=>[k,h[k]]));
      if(!alt){
        const neu=must(await sb.from('office_hersteller').insert({firma:h.firma,typ:'hersteller',kategorien,...felder}).select('id,firma,kategorien,website,adresse,telefon,email,ansprechpartner,notiz').single(),'Hersteller');
        // Steht schon ein Produkt dieser Firma in der Bibliothek, hängt es ab jetzt an ihr: Kontakt und Notiz stehen dann auch dort.
        const ohne=bestand.filter(e=>!e.hersteller_id&&IMP.firmaZu([...liste,neu],e.hersteller)===neu).map(e=>e.id);
        if(ohne.length)must(await sb.from('office_produkte').update({hersteller_id:neu.id}).in('id',ohne).select('id'),'Produkte');
        liste.push(neu);raus.push({firma:neu.firma,stand:'neu im Katalog',...(ohne.length?{verknuepft:ohne.length}:{})});continue;
      }
      const dazu=kategorien.filter(k=>!(alt.kategorien||[]).includes(k));if(dazu.length)felder.kategorien=[...(alt.kategorien||[]),...dazu];
      if(Object.keys(felder).length)Object.assign(alt,must(await sb.from('office_hersteller').update(felder).eq('id',alt.id).select('id,firma,kategorien,website,adresse,telefon,email,ansprechpartner,notiz').single(),'Hersteller'));
      raus.push({firma:alt.firma,stand:Object.keys(felder).length?'ergänzt':'unverändert',...(Object.keys(felder).length?{ergaenzt:Object.keys(felder)}:{})});
    }
    return raus;
  }

  // Ein Produkt mit seinen Preisen; die Dateien bekommen hier schon ihre Nummer, damit jede Angabe auf ihr Dokument zeigt.
  async function produktAblegen(p,bestand,firmen,archiv,seiten){
    // Was jemand im Büro weggelegt hat, kommt nicht als neuer Eintrag wieder.
    const weg=bestand.some(e=>e.typ==='produkt'&&dasselbe(p,e))?null:IMP.imArchiv(p,archiv);
    if(weg)return {eintrag:{name:weg.name,hersteller:weg.hersteller,id:weg.id,link:SEITE+weg.id,stand:'im Archiv',preise:0,dateien:0},laden:[]};
    const alt=bestand.find(e=>e.typ==='produkt'&&dasselbe(p,e)),id=alt?.id||uuid(),firma=IMP.firmaZu(firmen,p.hersteller,seiten.get(IMP.falten(p.hersteller)));
    const da=alt?must(await sb.from('office_produkt_dokumente').select('id,name,size_bytes').eq('produkt_id',id).limit(200),'Dokumente'):[];
    // Was beim letzten Mal nicht angekommen ist, behält Kennung und Platz: Die Angaben zeigen schon darauf.
    const wartend=alt?must(await sb.from('office_produkt_ablage').select('dokument_id,name,storage_path').eq('produkt_id',id).limit(200),'Dateien'):[];
    const dateien=p.dateien.map((d,reihe)=>{const liegt=da.find(x=>x.name===d.name&&Number(x.size_bytes)===d.bytes),wartet=wartend.find(x=>x.name===d.name);return {...d,reihe,liegt:!!liegt,wartet,dokument_id:liegt?.id||wartet?.dokument_id||uuid()}});
    const merkmale=p.merkmale.map(m=>({feld:m.feld,wert:m.wert,seite:m.seite,dokument_id:m.datei?dateien.find(d=>d.name===m.datei).dokument_id:null}));
    const offen=(liste,hat)=>{const f=new Set(hat.map(m=>IMP.falten(m.feld)));return [...new Set(liste)].filter(x=>!f.has(IMP.falten(x))).slice(0,20)};
    let ergaenzt=[];
    if(!alt){
      const {dateien:_d,merkmale:_m,preise:_p,fehlend,...felder}=p;
      must(await sb.from('office_produkte').insert({id,typ:'produkt',...felder,hersteller_id:firma?.id||null,merkmale,fehlend:offen(fehlend,merkmale),status:'entwurf'}).select('id').single(),'Produkt');
    }else{
      const hat=new Set((alt.merkmale||[]).map(m=>IMP.falten(m.feld))),neu=merkmale.filter(m=>!hat.has(IMP.falten(m.feld))),gesamt=[...(alt.merkmale||[]),...neu].slice(0,MAX_MERKMALE);
      const felder=Object.fromEntries(['serie','familie','beschreibung','farbe','quelle_url'].filter(k=>p[k]&&!alt[k]).map(k=>[k,p[k]])),fehlend=offen([...(alt.fehlend||[]),...p.fehlend],gesamt);
      if(neu.length)felder.merkmale=gesamt;
      if(firma&&!alt.hersteller_id)felder.hersteller_id=firma.id;
      if(JSON.stringify(fehlend)!==JSON.stringify(alt.fehlend||[]))felder.fehlend=fehlend;
      ergaenzt=[...neu.map(m=>m.feld),...Object.keys(felder).filter(k=>!['merkmale','fehlend','hersteller_id'].includes(k))];
      if(Object.keys(felder).length)must(await sb.from('office_produkte').update(felder).eq('id',id).select('id').single(),'Produkt');
    }
    const zuLaden=dateien.filter(d=>!d.liegt).map(d=>({...d,pfad:d.wartet?.storage_path||[userId,id,uuid()+'.'+ENDUNG[d.mime]].join('/')}));
    const erwartet=zuLaden.filter(d=>!d.wartet).map(d=>({dokument_id:d.dokument_id,produkt_id:id,art:d.art,name:d.name,storage_path:d.pfad,seiten:d.seiten,gelesen:d.gelesen,reihe:d.reihe}));
    if(erwartet.length)must(await sb.from('office_produkt_ablage').insert(erwartet).select('dokument_id'),'Dateien');
    const preise=alt?must(await sb.from('office_produkt_preise').select('art,betrag,einheit,stand').eq('produkt_id',id).limit(200),'Preise'):[];
    const neuePreise=p.preise.filter(x=>!preise.some(y=>y.art===x.art&&Number(y.betrag)===x.betrag&&y.einheit===x.einheit&&(y.stand||null)===(x.stand||null)));
    // Das Dokument eines Preises gibt es erst, wenn die Datei da ist: Das Eintragen hängt beides zusammen (über den Namen in quelle).
    if(neuePreise.length)must(await sb.from('office_produkt_preise').insert(neuePreise.map(({datei:_,...x})=>({produkt_id:id,...x}))).select('id'),'Preise');
    const laden=await Promise.all(zuLaden.map(async d=>{
      const r=await sb.storage.from(BUCKET).createSignedUploadUrl(d.pfad);if(r.error||!r.data?.signedUrl)throw new Error('Ablage: '+(r.error?.message||'keine Adresse'));
      return {produkt:alt?.name||p.name,name:d.name,mime:d.mime,url:r.data.signedUrl};
    }));
    const aehnlich=alt?[]:IMP.kandidaten([p],bestand.filter(e=>e.typ==='produkt'),{schwelle:0.75,max:3}).map(e=>({name:e.name,hersteller:e.hersteller,link:SEITE+e.id}));
    if(!alt)bestand.push({id,typ:'produkt',...p,merkmale});
    return {eintrag:{name:alt?.name||p.name,hersteller:alt?.hersteller||p.hersteller,id,link:SEITE+id,stand:alt?(ergaenzt.length||neuePreise.length?'ergänzt':'schon da'):'neu',
      ...(ergaenzt.length?{ergaenzt}:{}),preise:neuePreise.length,dateien:laden.length,...(aehnlich.length?{aehnlich}:{})},laden};
  }

  async function addProducts(a={}){
    const paket=pruefePaket(paketAus(a));
    await eintragen();
    const stand=await mitArchiv(),bestand=stand.filter(e=>!e.archiviert),archiv=stand.filter(e=>e.archiviert),firmen=await katalog();
    const hersteller=await firmenAblegen(paket,firmen,bestand),seiten=new Map(paket.hersteller.map(h=>[IMP.falten(h.firma),h.website])),produkte=[],dateien=[],nicht=[];
    for(const p of paket.produkte){
      try{const r=await produktAblegen(p,bestand,firmen,archiv,seiten);produkte.push(r.eintrag);dateien.push(...r.laden)}
      catch(e){console.error('office_produkt_nicht_abgelegt',e instanceof Error?e.message:String(e));nicht.push(p.name)}
    }
    const weg=produkte.filter(p=>p.stand==='im Archiv').map(p=>'«'+p.name+'»');
    return {hersteller,produkte,...(weg.length?{im_archiv:'Im Büro archiviert und deshalb nicht noch einmal angelegt: '+weg.join(', ')+'. Zurück in die Bibliothek holt man das im Office, unter «Archiv».'}:{}),...(nicht.length?{nicht_abgelegt:nicht,noch_einmal:'Derselbe Aufruf macht dort weiter, ohne etwas zu verdoppeln.'}:{}),dateien,
      weiter:dateien.length?'Jede Datei mit PUT an ihre url schicken (Inhalt = die Datei, Content-Type = mime; zwei Stunden gültig). Danach einmal add_product_files, ohne Angaben.':'Alle Dateien liegen schon in der Bibliothek.'};
  }

  async function addProductFiles(){
    const {gespeichert=0,fehlt=[],produkte=[]}=await eintragen()||{};
    if(!gespeichert&&!fehlt.length)return {gespeichert,hinweis:'Es wartet keine Datei: Was angekommen ist, steht schon bei seinem Produkt.'};
    return {gespeichert,...(fehlt.length?{nicht_angekommen:fehlt,noch_einmal:'Diese Dateien noch einmal an ihre Adresse schicken und den Aufruf wiederholen. Eine neue Adresse gibt derselbe Aufruf von add_products.'}:{}),produkte:produkte.map(id=>SEITE+id)};
  }
  return {searchProducts,addProducts,addProductFiles};
}
