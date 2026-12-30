// TBA Office · Pages, die Tür (17.12.2026, Claude; Gari, 17.12.2026: «hazlo como tú propones» zum Konzept «eine Tür»).
// Die Inhalte von Pages liegen im Office. Diese Funktion ist der einzige Weg für Bauherrschaft und Fachplanung: sie
// prüft die Anmeldung (Konto des Office fürs Büro, Konto von Pages für Externe), liest mit der Service-Rolle, gibt nur
// Freigegebenes aus (Regeln in logik.mjs) und signierte Adressen der Dateien. Abrufe von Konten von Pages kommen in den
// Zugangsnachweis; Abrufe aus dem Büro nicht (keine Kontrolle unter Kolleginnen und Kollegen).
// verify_jwt = false: Konten von Pages sind keine Konten dieses Projekts; die Funktion prüft jede Anfrage selbst.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {DISZIPLIN,ENTSCHEIDUNG_SICHTEN,FRAGEN_SICHTEN,PAGES_KEY,PAGES_URL,PLANLAUF_ART,PLANLAUF_SICHTEN,SICHT_AUS_AUDIENZ,angekommen,beitragTitel,bereichAn,dateienPruefen,dateiFreigegeben,disziplinAus,planlaufAus,tagAus,downloadName,entscheidungenAus,filtern,frageFehler,fragenAus,startbilderAus,
  kleinPfad,terminplanAus,termineAus,wahlEintrag,wahlPruefen} from "./logik.mjs";
// Die Kerne des Reiters «Modell», in dieser Reihenfolge: Der Verbund rechnet mit den ersten beiden.
import "../office-kosten-ai/kosten-rechnen.js";
import "../office-projekt-check/kosten-entscheidungen.js";
import "../_office/modell-verbund.js";
import "../_office/modell-belaege.js";
import {hausWo} from "./haus.mjs";
import {connectedApp} from "../_shared/connected-app.mjs";

const URSPRUENGE=new Set(["https://tbarchitekten.github.io"]);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BUCKET="minds-work";

function kopf(req:Request){
  const o=req.headers.get("origin")||"";
  return {"Access-Control-Allow-Origin":URSPRUENGE.has(o)?o:"https://tbarchitekten.github.io",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS",
    "Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};
}

const heuteInBerlin=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin"}).format(new Date());

const apiUrl=Deno.env.get("SUPABASE_URL")||"";
const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const db=createClient(apiUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});

// Konten von Pages: je Projekt die Sicht und der Name aus dem Zugang (für «Bauherr wählt B am …»).
type Konto={art:"office",id:string,wer:string,admin:boolean}|{art:"pages",id:string,wer:string,projekte:Map<string,string>,namen:Map<string,string>};

async function kontoAus(token:string):Promise<Konto|null>{
  // Pages öffnet eine Person, nie eine verbundene App.
  if(!token||connectedApp(token))return null;
  const {data}=await db.auth.getUser(token);
  if(data?.user){
    const {data:m}=await db.from("office_members").select("email,display_name,role,is_active").eq("user_id",data.user.id).maybeSingle();
    if(!m?.is_active)return null;
    return {art:"office",id:data.user.id,wer:m.display_name||m.email||"Büro",admin:m.role==="admin"};
  }
  const h={apikey:PAGES_KEY,Authorization:`Bearer ${token}`};
  const r=await fetch(`${PAGES_URL}/auth/v1/user`,{headers:h});
  if(!r.ok)return null;
  const u=await r.json().catch(()=>null);
  if(!u?.id||!UUID.test(u.id))return null;
  const q=new URL(`${PAGES_URL}/rest/v1/project_members`);
  q.searchParams.set("select","audience,name,display_name,projects(office_project_id,status)");
  q.searchParams.set("user_id",`eq.${u.id}`);
  q.searchParams.set("entfernt_am","is.null");
  const mr=await fetch(q,{headers:h});
  if(!mr.ok)return null;
  const projekte=new Map<string,string>(),namen=new Map<string,string>();
  for(const z of await mr.json().catch(()=>[])){
    const p=z?.projects;
    if(!p?.office_project_id||p.status==="archiviert")continue;
    projekte.set(p.office_project_id,SICHT_AUS_AUDIENZ[z.audience as keyof typeof SICHT_AUS_AUDIENZ]||"bauherr");
    const n=String(z?.name||z?.display_name||"").trim();
    if(n)namen.set(p.office_project_id,n.slice(0,200));
  }
  return {art:"pages",id:u.id,wer:String(u.email||"Pages"),projekte,namen};
}

async function sichtFuer(k:Konto,pid:string){
  const {data:p}=await db.from("office_projects").select("id,number,name,status,projektleiter_id").eq("id",pid).maybeSingle();
  if(!p||p.status!=="aktiv")return null;
  const projekt={id:p.id,nummer:p.number,name:p.name};
  if(k.art==="office"){
    if(k.admin||p.projektleiter_id===k.id)return {sicht:"buero",bearbeiten:true,projekt};
    const {data:m}=await db.from("office_project_members").select("user_id").eq("project_id",pid).eq("user_id",k.id).maybeSingle();
    return m?{sicht:"buero",bearbeiten:false,projekt}:null;
  }
  const s=k.projekte.get(pid);
  return s?{sicht:s,bearbeiten:false,projekt}:null;
}

async function signiere(pfade:string[],ort=BUCKET){
  const liste=[...new Set(pfade.filter(Boolean))];
  const out=new Map<string,string>();
  if(!liste.length)return out;
  const {data}=await db.storage.from(ort).createSignedUrls(liste,3600);
  for(const x of data||[])if(x.signedUrl&&x.path)out.set(x.path,x.signedUrl);
  return out;
}

// Fotos und Farben der Produkte, die in vorgelegten Varianten stehen: das Foto der Karte in der Produktbibliothek, wie im Reiter «Modell».
const PRODUKTBILDER="office-produkte";
type Varianten=Record<string,any>[];
const produktIds=(zeilen:Varianten)=>[...new Set(zeilen.flatMap(z=>(Array.isArray(z.daten?.optionen)?z.daten.optionen:[]).map((o:Record<string,unknown>)=>String(o?.produkt_id||""))).filter((x:string)=>UUID.test(x)))] as string[];
async function produktFotos(zeilen:Varianten){
  const ids=produktIds(zeilen),out=new Map<string,{bild:string|null,farbe:string|null}>();
  if(!ids.length)return out;
  const [p,b]=await Promise.all([db.from("office_produkte").select("id,farbe").in("id",ids),db.from("office_produkt_dokumente").select("produkt_id,storage_path,created_at").eq("art","bild").in("produkt_id",ids).order("vorn_seit",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false}).limit(1000)]);
  const erstes=new Map<string,string>();for(const x of b.data||[])if(x.storage_path&&!erstes.has(x.produkt_id))erstes.set(x.produkt_id,x.storage_path);
  const url=await signiere([...erstes.values()],PRODUKTBILDER);
  for(const x of p.data||[])out.set(x.id,{bild:url.get(erstes.get(x.id)||"")||null,farbe:x.farbe||null});
  return out;
}

async function protokoll(k:Konto,pid:string,objekt_art:string,objekt_id:string|null,aktion:string){
  if(k.art!=="pages")return;
  await db.from("office_pages_zugriffe").insert({project_id:pid,konto:"pages",wer:k.wer.slice(0,200),objekt_art,objekt_id,aktion});
}

async function projekte(k:Konto){
  let ids:string[]=[];
  if(k.art==="pages")ids=[...k.projekte.keys()];
  else{
    const {data:alle}=await db.from("office_pages_seiten").select("project_id");
    for(const z of alle||[])if(await sichtFuer(k,z.project_id))ids.push(z.project_id);
  }
  if(!ids.length)return {liste:[],ohneSeite:0};
  const {data:seiten}=await db.from("office_pages_seiten").select("project_id,titel,ort,phase").in("project_id",ids);
  const {data:pr}=await db.from("office_projects").select("id,number,name,status").in("id",ids);
  const proj=new Map((pr||[]).filter(p=>p.status==="aktiv").map(p=>[p.id,p]));
  const liste=(seiten||[]).filter(s=>proj.has(s.project_id)).map(s=>({id:s.project_id,nummer:proj.get(s.project_id)!.number,
    name:proj.get(s.project_id)!.name,titel:s.titel,ort:s.ort,phase:s.phase})).sort((a,b)=>String(a.titel).localeCompare(String(b.titel),"de"));
  return {liste,ohneSeite:Math.max(0,ids.length-liste.length)};
}

async function seite(k:Konto,pid:string){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  const {sicht,bearbeiten,projekt}=zugang;
  const sel=(t:string)=>db.from(t).select("*").eq("project_id",pid);
  const [se,st,pl,ix,md,vl,ko]=await Promise.all([db.from("office_pages_seiten").select("*").eq("project_id",pid).maybeSingle(),
    sel("office_pages_staende"),sel("office_pages_plaene"),sel("office_pages_plan_indizes"),sel("office_pages_medien"),sel("office_pages_verlauf"),
    sel("office_pages_kosten")]);
  if(se.error||st.error||pl.error||ix.error||md.error||vl.error||ko.error)return {status:500,body:{error:"read_failed"}};
  const s=se.data;
  if(!s)return {status:404,body:{error:"no_page",projekt,sicht,bearbeiten}};
  const f=filtern({sicht,seite:s,staende:st.data||[],plaene:pl.data||[],indizes:ix.data||[],medien:md.data||[],verlauf:vl.data||[],kosten:ko.data||[]});
  const sb=startbilderAus({sicht,seite:s,medien:md.data||[],staende:st.data||[]});
  const dateiIds=new Set<string>([s.titelbild_datei_id,...f.plaene.flatMap(p=>p.indizes.map((i:{datei_id:string})=>i.datei_id)),
    ...f.medien.map((m:{datei_id:string})=>m.datei_id),...f.kosten.map((m:{datei_id:string})=>m.datei_id),
    ...sb.map((m:{datei_id:string})=>m.datei_id)].filter(Boolean));
  const {data:dateien}=dateiIds.size?await db.from("minds_work_files").select("id,name,mime_type,size_bytes,storage_path").in("id",[...dateiIds]):{data:[]};
  const datei=new Map((dateien||[]).map(d=>[d.id,d]));
  const pfade:string[]=[];
  const tb=datei.get(s.titelbild_datei_id);if(tb)pfade.push(tb.storage_path);
  const mitKlein=(v:string|null)=>{if(v){pfade.push(v);const k=kleinPfad(v);if(k)pfade.push(k)}};
  for(const p of f.plaene)for(const i of p.indizes)mitKlein(i.vorschau_pfad);
  for(const k of f.kosten)mitKlein(k.vorschau_pfad);
  for(const m of f.medien){mitKlein(m.vorschau_pfad);const d=datei.get(m.datei_id);if(d&&(m.art==="bild"&&!m.vorschau_pfad||m.art==="video"))pfade.push(d.storage_path)}
  // Startbilder in voller Größe der Vorschau (2560 px), sonst die Datei selbst.
  const startPfad=(m:Record<string,any>)=>m.vorschau_pfad||datei.get(m.datei_id)?.storage_path||null;
  for(const m of sb){const p=startPfad(m);if(p)pfade.push(p)}
  const url=await signiere(pfade);
  const klein=(v:string|null)=>{const k=kleinPfad(v);return k?url.get(k)||null:null};
  const buero=sicht==="buero";
  const info=(id:string)=>{const d=datei.get(id);return d?{name:d.name,typ:d.mime_type,groesse:d.size_bytes}:null};
  const schalter=(e:Record<string,unknown>)=>buero?{veroeffentlicht:e.veroeffentlicht,fuer_bauherr:e.fuer_bauherr,fuer_fachplanung:e.fuer_fachplanung,sortierung:e.sortierung}:{};
  let termine=null,terminplan=null;
  if(s.terminplan_id&&(buero||s.bereiche?.termine!==false)){
    const {data:tp}=await db.from("office_terminplan_instances").select("state,project_id").eq("id",s.terminplan_id).maybeSingle();
    // Ein Plan im Entwurf ist noch nicht freigegeben: nur das Büro sieht ihn (20.12.2026).
    if(tp&&tp.project_id===pid&&(buero||tp.state?.project?.entwurf!==true)){
      termine=termineAus(tp.state,sicht);
      // Derselbe Plan wie im Office, gefiltert für die Sicht (Pages zeigt terminplan.html selbst, nur lesen; 21.12.2026).
      terminplan=terminplanAus(tp.state,sicht);
    }
  }
  // Entscheidungen (21.12.2026): nur «vorgelegte» aus der Entscheidungsliste, für Büro und Bauherrschaft, mit der
  // neuesten Wahl. Ein Lesefehler nimmt nur diesen Bereich, nie die Seite.
  let entscheidungen:unknown[]=[];
  if(ENTSCHEIDUNG_SICHTEN.has(sicht)&&bereichAn(s,"entscheidungen",sicht)){
    const {data:doks}=await db.from("office_projektdokumente").select("id,project_id,art").eq("project_id",pid).eq("art","entscheidungsliste");
    const ids=(doks||[]).map((d:{id:string})=>d.id);
    if(ids.length){
      const [zl,wl]=await Promise.all([
        db.from("office_projektdokument_zeilen").select("id,dokument_id,nr,daten").in("dokument_id",ids).eq("daten->>status","vorgelegt"),
        db.from("office_pages_wahlen").select("zeile_id,variante,variante_text,wer,am,fassung").eq("project_id",pid).order("am",{ascending:false}).limit(500)]);
      // Der Tag und der Spielraum kommen aus dem Terminplan, an dem die Entscheidung hängt; ohne ihn bleibt es beim eingetragenen Tag.
      const {data:tps}=(zl.data||[]).length?await db.from("office_terminplan_instances").select("id,phase,state").eq("project_id",pid).eq("is_archived",false).limit(10):{data:[]};
      const fotos=(zl.data||[]).length?await produktFotos(zl.data||[]).catch(()=>new Map()):new Map();
      if(!zl.error)entscheidungen=entscheidungenAus({sicht,seite:s,dokumente:doks||[],zeilen:zl.data||[],wahlen:wl.error?[]:wl.data||[],plaene:tps||[],heute:heuteInBerlin(),fotos});
    }
  }
  // Fragen zwischen Büro und Bauherrschaft (23.12.2026), mit ihren Klärungen. Auch hier nimmt ein Lesefehler nur diesen Bereich.
  let fragen:{fragen:unknown[],offen:unknown[]}={fragen:[],offen:[]};
  if(FRAGEN_SICHTEN.has(sicht)&&bereichAn(s,"fragen",sicht)){
    const [fr,kl]=await Promise.all([db.from("office_pages_fragen").select("*").eq("project_id",pid).order("am",{ascending:false}).limit(300),
      buero?db.from("office_projektdokumente").select("id").eq("project_id",pid).eq("art","klaerungsliste").maybeSingle():Promise.resolve({data:null})]);
    const {data:zl}=kl.data?await db.from("office_projektdokument_zeilen").select("id,nr,daten").eq("dokument_id",(kl.data as {id:string}).id).limit(1000):{data:[]};
    if(!fr.error)fragen=fragenAus({sicht,seite:s,fragen:fr.data||[],zeilen:zl||[]});
  }
  // Planlauf der Fachplanung (23.12.2026): was sie liefern soll, was sie geschickt hat. Ein Lesefehler nimmt nur diesen Bereich.
  let planlauf:unknown=null;
  if(PLANLAUF_SICHTEN.has(sicht)&&bereichAn(s,"planlauf",sicht)){
    const mail=k.art==="pages"?k.wer:"";
    const [be,li,tps,meine]=await Promise.all([db.from("office_pages_beitraege").select("*").eq("project_id",pid).neq("status","laedt").order("am",{ascending:false}).limit(300),
      db.from("office_projektdokumente").select("id").eq("project_id",pid).eq("art","eingang").maybeSingle(),
      db.from("office_terminplan_instances").select("id,phase,state").eq("project_id",pid).eq("is_archived",false).limit(10),mail?disziplinVon(pid,mail):""]);
    const eids=[...new Set((be.data||[]).map((b:{eingang_id:string|null})=>b.eingang_id).filter(Boolean))];
    const [zl,ei]=await Promise.all([li.data?db.from("office_projektdokument_zeilen").select("id,daten").eq("dokument_id",(li.data as {id:string}).id).limit(200):Promise.resolve({data:[]}),
      eids.length?db.from("office_eingaenge").select("id,status,datum,eingetragen_am,inhalt").in("id",eids):Promise.resolve({data:[]})]);
    if(!be.error)planlauf=planlaufAus({sicht,seite:s,meine,mail,zeilen:zl.data||[],beitraege:be.data||[],eingaenge:ei.data||[],staende:st.data||[],tag:(x:unknown)=>tagAus(x,tps.data||[])});
  }
  await protokoll(k,pid,"seite",null,"besuch");
  return {status:200,body:{sicht,bearbeiten,projekt,entscheidungen,...(planlauf?{planlauf}:{}),fragen:fragen.fragen,...(buero?{fragen_offen:fragen.offen}:{}),
    seite:{titel:s.titel,ort:s.ort,phase:s.phase,bereiche:s.bereiche,kontakt:s.kontakt,links:s.links||[],titelbild:tb?url.get(tb.storage_path)||null:null,
      startbilder:sb.map((m:Record<string,any>)=>{const p=startPfad(m);return {id:m.id,titel:m.titel,bild:p?url.get(p)||null:null,
        ...(buero?{stand_id:m.stand_id,veroeffentlicht:m.veroeffentlicht,fuer_bauherr:m.fuer_bauherr,fuer_fachplanung:m.fuer_fachplanung}:{})}}),
      ...(buero?{titelbild_datei_id:s.titelbild_datei_id,hub_slug:s.hub_slug,terminplan_id:s.terminplan_id}:{})},
    staende:f.staende.map((x:Record<string,unknown>)=>({id:x.id,titel:x.titel,art:x.art,datum:x.datum,phase:x.phase,notiz:x.notiz,...schalter(x)})),
    plaene:f.plaene.map((p:Record<string,any>)=>({id:p.id,nummer:p.nummer,titel:p.titel,gruppe:p.gruppe,massstab:p.massstab,...(buero?{sortierung:p.sortierung}:{}),
      indizes:p.indizes.map((i:Record<string,any>)=>({id:i.id,stand_id:i.stand_id,index_bez:i.index_bez,aenderung:i.aenderung,
        vorschau:i.vorschau_pfad?url.get(i.vorschau_pfad)||null:null,klein:klein(i.vorschau_pfad),datei:info(i.datei_id)}))})),
    medien:f.medien.map((m:Record<string,any>)=>{const d=datei.get(m.datei_id);return {id:m.id,art:m.art,album:m.album,titel:m.titel,
      beschreibung:m.beschreibung,datum:m.datum,stand_id:m.stand_id,datei:info(m.datei_id),
      vorschau:m.vorschau_pfad?url.get(m.vorschau_pfad)||null:null,klein:klein(m.vorschau_pfad),
      url:d&&(m.art==="video"||m.art==="bild"&&!m.vorschau_pfad)?url.get(d.storage_path)||null:null,...schalter(m)}}),
    verlauf:f.verlauf.map((v:Record<string,any>)=>({id:v.id,datum:v.datum,art:v.art,titel:v.titel,text:v.text,stand_id:v.stand_id,medien:v.medien,
      ...(buero?{veroeffentlicht:v.veroeffentlicht,fuer_bauherr:v.fuer_bauherr,fuer_fachplanung:v.fuer_fachplanung}:{})})),
    kosten:f.kosten.map((x:Record<string,any>)=>({id:x.id,titel:x.titel,stufe:x.stufe,datum:x.datum,summen:x.summen,gesamt_netto:x.gesamt_netto,
      gesamt_brutto:x.gesamt_brutto,notiz:x.notiz,freigegeben_am:x.freigegeben_am,datei:x.datei_id?info(x.datei_id):null,
      vorschau:x.vorschau_pfad?url.get(x.vorschau_pfad)||null:null,klein:klein(x.vorschau_pfad),...schalter(x)})),
    termine,terminplan}};
}

// Das Haus im Browser (29.12.2026): welche vorgelegte Entscheidung wo am Haus steckt. Die Datei selbst kommt wie jede andere über «datei»; hier gehen
// nur die Nummern ihrer Netze und Räume hinaus. Was sie bedeuten, liest die Tür aus der Kostenberechnung und der Entscheidungsliste und behält es.
async function haus(k:Konto,pid:string,id:string){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  const {sicht}=zugang;
  const [{data:e},{data:se},{data:st}]=await Promise.all([db.from("office_pages_medien").select("*").eq("id",id).eq("project_id",pid).maybeSingle(),
    db.from("office_pages_seiten").select("bereiche").eq("project_id",pid).maybeSingle(),
    db.from("office_pages_staende").select("id,veroeffentlicht,fuer_bauherr,fuer_fachplanung").eq("project_id",pid)]);
  if(e?.art!=="modell"||!dateiFreigegeben({sicht,seite:se,art:"medium",eintrag:e,staende:st||[]}))return {status:404,body:{error:"not_found"}};
  const leer={status:200,body:{strategien:[],entscheidungen:{}}};
  if(!ENTSCHEIDUNG_SICHTEN.has(sicht)||!bereichAn(se,"entscheidungen",sicht))return leer;
  const [{data:d},{data:doks},{data:ko}]=await Promise.all([db.from("minds_work_files").select("ansicht:metadata->ansicht").eq("id",e.datei_id).maybeSingle(),
    db.from("office_projektdokumente").select("id").eq("project_id",pid).eq("art","entscheidungsliste"),
    db.from("office_kosten_instances").select("id,phase,state").eq("project_id",pid).eq("is_archived",false).order("updated_at",{ascending:false}).limit(1)]);
  const ids=(doks||[]).map((x:{id:string})=>x.id),ansicht=(d as {ansicht?:unknown}|null)?.ansicht;
  if(!ansicht||!ids.length)return leer;
  const {data:zeilen}=await db.from("office_projektdokument_zeilen").select("id,nr,daten").in("dokument_id",ids).order("nr").limit(1000);
  const offen=(zeilen||[]).filter((z:Record<string,any>)=>z.daten?.status==="vorgelegt").map((z:{id:string})=>z.id);
  if(!offen.length)return leer;
  const pids=produktIds(zeilen||[]),{data:produkte}=pids.length?await db.from("office_produkte").select("id,kategorie").in("id",pids.slice(0,500)):{data:[]};
  // deno-lint-ignore no-explicit-any
  const g=globalThis as any;
  return {status:200,body:hausWo({ansicht,zeilen:zeilen||[],offen,kobe:ko?.[0]||null,produkte:produkte||[]},{V:g.TBA_MODELL_VERBUND,B:g.TBA_MODELL_BELAEGE})};
}

// Die Bauherrschaft meldet ihre Wahl zu einer vorgelegten Entscheidung. Nur Konten von Pages mit der Sicht
// «Bauherrschaft»; die Entscheidungsliste selbst bleibt unverändert («entschieden» trägt die Projektleitung ein).
// Die Wahl gilt der Fassung der Variante, die die Seite gezeigt hat; hat das Büro sie seitdem geändert, wird nichts
// gespeichert (409 «fassung_geaendert»). Dieselbe Variante in derselben Fassung noch einmal ist keine neue Wahl.
async function waehlen(k:Konto,pid:string,zeileId:string,variante:string,fassung:string){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  if(k.art!=="pages")return {status:403,body:{error:"not_allowed"}};
  const [{data:se},{data:z}]=await Promise.all([db.from("office_pages_seiten").select("bereiche").eq("project_id",pid).maybeSingle(),
    db.from("office_projektdokument_zeilen").select("id,dokument_id,daten").eq("id",zeileId).maybeSingle()]);
  const {data:d}=z?await db.from("office_projektdokumente").select("id,project_id,art").eq("id",z.dokument_id).maybeSingle():{data:null};
  const fehler=wahlPruefen({sicht:zugang.sicht,seite:se,dokument:d,zeile:z,projekt:pid,variante,fassung});
  if(fehler)return {status:fehler==="not_allowed"?403:fehler==="not_found"?404:409,body:{error:fehler}};
  const eintrag=wahlEintrag({zeile:z,variante,wer:k.namen.get(pid)||k.wer});
  const {data:letzte}=await db.from("office_pages_wahlen").select("variante,fassung").eq("zeile_id",zeileId).order("am",{ascending:false}).limit(1).maybeSingle();
  if(letzte?.variante!==eintrag.variante||letzte?.fassung!==eintrag.fassung){
    const {error}=await db.from("office_pages_wahlen").insert({project_id:pid,zeile_id:zeileId,...eintrag});
    if(error)return {status:500,body:{error:"write_failed"}};
  }
  return {status:200,body:{ok:true,variante:eintrag.variante}};
}

// Fragen: Die Bauherrschaft fragt das Büro, oder sie beantwortet, was das Büro gefragt hat. Geschrieben wird über die Funktionen der Datenbank
// (Klärungsliste und «Braucht Sie» in einem Zug); die Kennung der Seite verhindert, dass eine Frage nach einem Abriss doppelt ankommt.
async function bauherr(k:Konto,pid:string,f:{kennung?:string,frage?:string,id?:string,antwort?:string}){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  if(k.art!=="pages"||zugang.sicht!=="bauherr")return {status:403,body:{error:"not_allowed"}};
  const wer=k.namen.get(pid)||k.wer;
  const {error}=f.id?await db.rpc("office_pages_bauherr_antwortet",{p_projekt:pid,p_frage:f.id,p_antwort:f.antwort,p_wer:wer}):await db.rpc("office_pages_bauherr_fragt",{p_projekt:pid,p_kennung:f.kennung,p_frage:f.frage,p_wer:wer});
  if(error){const [status,code]=frageFehler(error);return {status:Number(status),body:{error:code}}}
  return {status:200,body:{ok:true}};
}

// Welche Disziplin ein Zugang hat, sagt das Büro (disziplinAus in logik.mjs): was es von dieser Adresse übernommen oder eingetragen hat.
async function disziplinVon(pid:string,mail:string){
  const [b,e]=await Promise.all([db.from("office_pages_beitraege").select("disziplin,status,eingang_id,am").eq("project_id",pid).eq("mail",mail).eq("status","uebernommen").order("am",{ascending:false}).limit(20),
    db.from("office_eingaenge").select("id,disziplin,status,datum").eq("project_id",pid).ilike("von->>email",mail.replace(/[\\%_]/g,"\\$&")).order("datum",{ascending:false}).limit(60)]);
  return disziplinAus(b.data||[],e.data||[]);
}
const ordnerVon=(pid:string,id:string)=>`pages-eingang/${pid}/${id}`;
// Alles, was für einen Beitrag oben liegt, auch was ein abgebrochener Versuch übrig ließ.
async function ordnerLeeren(pid:string,id:string){
  const o=ordnerVon(pid,id),{data,error}=await db.storage.from(BUCKET).list(o,{limit:200});
  if(error)return false;
  return !data?.length||!(await db.storage.from(BUCKET).remove(data.map((x:{name:string})=>o+"/"+x.name))).error;
}
// Begonnenes, das nach einer Woche nicht fertig geschickt ist: Seine Dateien liegen nicht länger herum.
async function liegengeblieben(pid:string){
  const {data}=await db.from("office_pages_beitraege").select("id").eq("project_id",pid).eq("status","laedt").lt("am",new Date(Date.now()-7*864e5).toISOString()).neq("dateien","[]").limit(5);
  for(const b of data||[])if(await ordnerLeeren(pid,b.id))await db.from("office_pages_beitraege").update({dateien:[]}).eq("id",b.id);
}

/* Die Fachplanung schickt etwas: erst die Ankündigung (Namen und Größen; zurück kommen die Adressen zum Hochladen), dann «alles oben». Die Tür
   vergleicht, was wirklich im Speicher liegt. Bis das Büro es im Austausch übernimmt, liest die Dateien niemand sonst, auch keine KI. */
async function beitrag(k:Konto,pid:string,id:string,b:Record<string,unknown>){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  if(k.art!=="pages"||zugang.sicht!=="fachplanung")return {status:403,body:{error:"not_allowed"}};
  const art=String(b.art||""),disziplin=String(b.disziplin||""),ergebnis=art==="rueckmeldung"?String(b.ergebnis||""):"",stand=art==="rueckmeldung"?String(b.stand||""):"",ordner=ordnerVon(pid,id);
  const pr=dateienPruefen(b.dateien,ordner);
  if(pr.fehler)return {status:400,body:{error:pr.fehler}};
  const dateien=pr.dateien||[],nachricht=String(b.nachricht||"");
  if(!PLANLAUF_ART.has(art)||!(disziplin in DISZIPLIN)||nachricht.length>6000||(art==="rueckmeldung"?!["stimmt","vorbehalt"].includes(ergebnis)||!UUID.test(stand)||ergebnis==="vorbehalt"&&!nachricht.trim()&&!dateien.length:!dateien.length))return {status:400,body:{error:"eingabe"}};
  const {data,error}=await db.rpc("office_pages_beitrag_beginnt",{p_projekt:pid,p_id:id,p:{disziplin,art,ergebnis,stand,nachricht:nachricht.slice(0,4000),von:k.namen.get(pid)||k.wer,mail:k.wer,dateien}});
  if(error){const m=String(error.message||"");return {status:m.includes("zu_viele")?429:m.includes("bereich_aus")?409:400,body:{error:m.includes("zu_viele")?"zu_viele":m.includes("bereich_aus")?"bereich_aus":"eingabe"}}}
  if(data!=="laedt")return {status:200,body:{ok:true,schon:true,dateien:[]}};
  await liegengeblieben(pid);
  const out=[];
  for(const d of dateien){
    const r=await db.storage.from(BUCKET).createSignedUploadUrl(d.pfad,{upsert:true});
    if(r.error||!r.data?.signedUrl)return {status:502,body:{error:"sign_failed"}};
    out.push({name:d.name,url:r.data.signedUrl});
  }
  return {status:200,body:{ok:true,dateien:out}};
}
async function beitragDa(k:Konto,pid:string,id:string){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  if(k.art!=="pages"||zugang.sicht!=="fachplanung")return {status:403,body:{error:"not_allowed"}};
  const {data:b}=await db.from("office_pages_beitraege").select("*").eq("id",id).eq("project_id",pid).eq("mail",k.wer).maybeSingle();
  if(!b)return {status:404,body:{error:"not_found"}};
  if(b.status!=="laedt")return {status:200,body:{ok:true}};
  if((b.dateien||[]).length){
    const {data:da,error}=await db.storage.from(BUCKET).list(ordnerVon(pid,id),{limit:200});
    if(error)return {status:502,body:{error:"list_failed"}};
    const fehlt=angekommen(b.dateien,da||[]);if(fehlt.length)return {status:409,body:{error:"unvollstaendig",fehlt}};
  }
  const {data:st}=b.stand_id?await db.from("office_pages_staende").select("titel").eq("id",b.stand_id).maybeSingle():{data:null};
  const {error}=await db.rpc("office_pages_beitrag_da",{p_projekt:pid,p_id:id,p_dateien:b.dateien,p_titel:beitragTitel(b,st?.titel||"")});
  return error?{status:500,body:{error:"write_failed"}}:{status:200,body:{ok:true}};
}
// Für das Projektteam im Austausch: die Dateien eines wartenden Beitrags (Adressen, eine Stunde) und, wenn sie übernommen oder verworfen sind,
// das Aufräumen. Wer den Beitrag übernehmen darf, prüft die Datenbank; hier zählt die Mitgliedschaft im Projekt.
async function beitragDateien(k:Konto,pid:string,id:string,weg:boolean){
  const zugang=await sichtFuer(k,pid);
  if(!zugang||k.art!=="office")return {status:403,body:{error:"no_access"}};
  const {data:b}=await db.from("office_pages_beitraege").select("id,status,dateien").eq("id",id).eq("project_id",pid).maybeSingle();
  if(!b||b.status==="laedt")return {status:404,body:{error:"not_found"}};
  const pfade=(b.dateien||[]).map((d:{pfad?:string})=>d.pfad).filter(Boolean);
  if(!weg){const url=await signiere(pfade);return {status:200,body:{dateien:(b.dateien||[]).map((d:{name:string,pfad?:string})=>({name:d.name,url:d.pfad?url.get(d.pfad)||null:null}))}}}
  if(!["uebernommen","verworfen"].includes(b.status))return {status:409,body:{error:"offen"}};
  if(!await ordnerLeeren(pid,id))return {status:502,body:{error:"remove_failed"}};
  if(pfade.length)await db.rpc("office_pages_beitrag_geleert",{p_id:id});
  return {status:200,body:{ok:true}};
}

async function dateiUrl(k:Konto,pid:string,art:string,id:string,zweck:string){
  const zugang=await sichtFuer(k,pid);
  if(!zugang)return {status:403,body:{error:"no_access"}};
  const tabelle=art==="plan"?"office_pages_plan_indizes":art==="medium"?"office_pages_medien":art==="kosten"?"office_pages_kosten":"";
  if(!tabelle)return {status:400,body:{error:"invalid_kind"}};
  const [{data:e},{data:se},{data:st}]=await Promise.all([db.from(tabelle).select("*").eq("id",id).eq("project_id",pid).maybeSingle(),
    db.from("office_pages_seiten").select("bereiche").eq("project_id",pid).maybeSingle(),
    db.from("office_pages_staende").select("id,veroeffentlicht,fuer_bauherr,fuer_fachplanung").eq("project_id",pid)]);
  if(!dateiFreigegeben({sicht:zugang.sicht,seite:se,art,eintrag:e,staende:st||[]}))return {status:404,body:{error:"not_found"}};
  if(!e?.datei_id)return {status:404,body:{error:"not_found"}};
  const {data:d}=await db.from("minds_work_files").select("name,storage_path").eq("id",e.datei_id).maybeSingle();
  if(!d)return {status:404,body:{error:"not_found"}};
  const laden=zweck==="laden";
  const {data:s,error}=await db.storage.from(BUCKET).createSignedUrl(d.storage_path,600,laden?{download:downloadName(d.name)}:undefined);
  if(error||!s?.signedUrl)return {status:502,body:{error:"sign_failed"}};
  await protokoll(k,pid,art==="kosten"?"medium":art,id,laden?"laden":"oeffnen");
  return {status:200,body:{url:s.signedUrl,name:d.name}};
}

Deno.serve(async req=>{
  const h=kopf(req);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});
  if(req.method!=="POST")return new Response(JSON.stringify({error:"method_not_allowed"}),{status:405,headers:h});
  const token=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"").trim();
  const k=await kontoAus(token).catch(()=>null);
  if(!k)return new Response(JSON.stringify({error:"not_signed_in"}),{status:401,headers:h});
  let body:Record<string,unknown>={};
  try{body=await req.json()}catch{return new Response(JSON.stringify({error:"invalid_json"}),{status:400,headers:h})}
  const aktion=String(body.aktion||"");
  const pid=String(body.projekt||"");
  try{
    if(aktion==="projekte"){const p=await projekte(k);return new Response(JSON.stringify({konto:k.art,wer:k.wer,projekte:p.liste,ohne_seite:p.ohneSeite}),{status:200,headers:h})}
    if(!UUID.test(pid))return new Response(JSON.stringify({error:"invalid_project"}),{status:400,headers:h});
    if(aktion==="seite"){const r=await seite(k,pid);return new Response(JSON.stringify(r.body),{status:r.status,headers:h})}
    if(aktion==="datei"){
      const id=String(body.id||"");
      if(!UUID.test(id))return new Response(JSON.stringify({error:"invalid_id"}),{status:400,headers:h});
      const r=await dateiUrl(k,pid,String(body.art||""),id,String(body.zweck||"oeffnen"));
      return new Response(JSON.stringify(r.body),{status:r.status,headers:h});
    }
    if(aktion==="haus"){
      const id=String(body.id||"");
      if(!UUID.test(id))return new Response(JSON.stringify({error:"invalid_id"}),{status:400,headers:h});
      const r=await haus(k,pid,id);
      return new Response(JSON.stringify(r.body),{status:r.status,headers:h});
    }
    if(aktion==="waehlen"){
      const id=String(body.zeile||""),v=String(body.variante||"").trim(),f=String(body.fassung||"");
      if(!UUID.test(id)||!v||v.length>20||!/^[0-9a-f]{16}$/.test(f))return new Response(JSON.stringify({error:"invalid_input"}),{status:400,headers:h});
      const r=await waehlen(k,pid,id,v,f);
      return new Response(JSON.stringify(r.body),{status:r.status,headers:h});
    }
    if(aktion==="fragen"||aktion==="antworten"){
      const id=String(aktion==="fragen"?body.kennung:body.id||""),t=String(aktion==="fragen"?body.frage||"":body.antwort||"");
      if(!UUID.test(id)||!t.trim()||t.length>6000)return new Response(JSON.stringify({error:"invalid_input"}),{status:400,headers:h});
      const r=await bauherr(k,pid,aktion==="fragen"?{kennung:id,frage:t}:{id,antwort:t});
      return new Response(JSON.stringify(r.body),{status:r.status,headers:h});
    }
    if(["beitrag","beitrag_da","beitrag_dateien","beitrag_weg"].includes(aktion)){
      const id=String(body.id||"");
      if(!UUID.test(id))return new Response(JSON.stringify({error:"invalid_id"}),{status:400,headers:h});
      const r=aktion==="beitrag"?await beitrag(k,pid,id,body):aktion==="beitrag_da"?await beitragDa(k,pid,id):await beitragDateien(k,pid,id,aktion==="beitrag_weg");
      return new Response(JSON.stringify(r.body),{status:r.status,headers:h});
    }
    return new Response(JSON.stringify({error:"unknown_action"}),{status:400,headers:h});
  }catch(_e){
    return new Response(JSON.stringify({error:"failed"}),{status:500,headers:h});
  }
});
