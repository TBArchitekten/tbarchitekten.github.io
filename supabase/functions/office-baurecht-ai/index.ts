// TBA Office · «Baurecht» kennt das Haus (26.12.2026, Claude, auf Wunsch von Edgar Martínez). Beim Öffnen des Reiters sieht die Funktion nach, ob sich an den
// Unterlagen des Projekts etwas geändert hat; nur dann liest die KI sie neu (../_office/haus-lesen.mjs) und das Ergebnis steht in den Angaben zum Projekt
// («haus_gelesen»). Wie die anderen Assistenten: Anmeldung und Mitgliedschaft prüfen, alles mit der Sitzung der Person lesen und schreiben (RLS: Wer nicht im
// Projektteam ist, bekommt nichts und schreibt nichts), jede Anfrage vor dem bezahlten Aufruf zählen.
//   lesen    das Haus aus den Unterlagen             stand    welche Pakete des Baurechts es für dieses Haus gibt und welche nicht mehr stimmen (ohne KI)
//   pruefen  ein Paket: jede seiner Regeln am Haus einordnen (../_office/baurecht-pruefen.mjs); «gesamt»: zuletzt alle zusammen ordnen. Meist ist das im Hintergrund schon geschehen
//            (office-projekt-check); hier geschieht es, wenn jemand die Seite öffnet und etwas noch fehlt.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import "../_office/vorschriften-themen.js";
import "../_office/vorschriften-verweis.js";
import "../_office/vorschriften-kern.js";
import "../_office/vorschriften-laender.js";
import "../_office/vorschriften-werte.js";
import "../_office/vorschriften-pruefen.js";
import "../_office/baurecht-kern.js";
import {MODELL,SCHLUESSEL,VERSION,hausLesen,speichern} from "../_office/haus-lesen.mjs";
import {rufeModell} from "../_office/haus-modell.mjs";
import {gesamtPruefen,paketPruefen,stand} from "../_office/baurecht-pruefen.mjs";
import {dienstFuer,verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";

const ORIGIN="https://tbarchitekten.github.io";
const headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};
const respond=(status:number,payload:unknown)=>new Response(JSON.stringify(payload),{status,headers});

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(origin&&origin!==ORIGIN)return respond(403,{error:"origin_forbidden"});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  if(!apiUrl||!publicKey)return respond(503,{error:"office_auth_unavailable"});
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any;
  try{const raw=await req.text();if(raw.length>4000)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  if(!["status","lesen","stand","pruefen"].includes(input?.action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(input.action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODELL});
  const pid=String(input.project_id||"");
  if(!/^[0-9a-f-]{36}$/i.test(pid))return respond(400,{error:"invalid_project"});
  const [{data:projekt},{data:da,error:altFehler}]=await Promise.all([sb.from("office_projects").select("id,number,name").eq("id",pid).maybeSingle(),sb.from("office_projekt_angaben").select("wert").eq("project_id",pid).eq("schluessel",SCHLUESSEL).maybeSingle()]);
  if(!projekt)return respond(403,{error:"no_access"});
  if(altFehler)return respond(503,{error:"project_unavailable"});
  // deno-lint-ignore no-explicit-any
  const g=globalThis as any;
  // deno-lint-ignore no-explicit-any
  const rufe=async(a:any)=>{
    if(!secret)return null;
    const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
    if(quotaError)throw new Error("office_ai_quota_unavailable");
    if(allowed!==true)throw new Error("ai_request_not_allowed");
    return await rufeModell(a,{schluessel:secret,modell:MODELL,verbrauch:(payload:unknown)=>verbrauchSchreiben(dienstFuer(createClient),{funktion:"baurecht",modell:MODELL,payload,projectId:pid,details:{aufgabe:String(a.aufgabe)}})});
  };
  const module={B:g.TBA_BAURECHT,K:g.TBA_VORSCHRIFTEN,L:g.TBA_VORSCHRIFTEN_LAENDER,P:g.TBA_VORSCHRIFTEN_PRUEFEN},haus=String(input.haus||"").slice(0,80);
  try{
    if(input.action==="stand"){
      const r=await stand(sb,projekt,module,{haus,offen:true});
      return respond(200,{version:module.B.VERSION,authority:"none",fehlt:r.fehlt,haus:r.haus,vorab:r.vorab||null,offen:r.pakete.filter((p:{status:string})=>p.status!=="aktuell").map((p:{id:string,status:string,ruht:boolean})=>({id:p.id,status:p.status,ruht:p.ruht})),gesamt:r.gesamt?{status:r.gesamt.status,ruht:r.gesamt.ruht}:null});
    }
    if(input.action==="pruefen"){
      const paket=String(input.paket||"");if(!/^[a-z]{3,20}(-[2-9])?$/.test(paket))return respond(400,{error:"invalid_request"});
      const r=paket==="gesamt"?await gesamtPruefen(sb,projekt,module,{haus,rufe}):await paketPruefen(sb,projekt,module,{paket,haus,rufe});
      return respond(200,{version:module.B.VERSION,authority:"none",status:r.status,zeile:r.zeile||null});
    }
    const r=await hausLesen(sb,projekt,{rufe,alt:da?.wert||null,neu:input.neu===true,heute:new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Berlin"}),P:g.TBA_VORSCHRIFTEN_PRUEFEN,landAus:g.TBA_VORSCHRIFTEN_LAENDER?.landAus});
    let gespeichert=true;
    // Gelesen ist gelesen: Scheitert nur das Speichern, sieht die Person das Ergebnis trotzdem.
    if(["gelesen","nichts"].includes(r.status))await speichern(sb,pid,r.gelesen).catch(()=>{gespeichert=false;console.error("Office building law reading not stored")});
    return respond(200,{version:VERSION,authority:"none",status:r.status,stellen:r.stellen,gespeichert,gelesen:r.gelesen});
  }catch(e){
    const grund=String((e as Error)?.message||"failed");console.error("Office building law reading failed",grund.slice(0,80));
    return grund==="ai_request_not_allowed"?respond(403,{error:grund}):/^modell_/.test(grund)?respond(502,{error:"ai_provider_unavailable"}):respond(503,{error:"reading_failed"});
  }
});
