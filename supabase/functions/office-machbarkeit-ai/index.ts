// TBA Office · KI der Machbarkeit (22.12.2026, Claude). Wie office-dokumente-ai: Anmeldung und Mitgliedschaft prüfen, die Studie unter
// RLS mit der Sitzung der Person lesen, dann Seiten eines Bebauungsplans lesen lassen: welche Seite was ist (seiten), was gilt
// (festsetzungen), und die Höhen ein zweites Mal (zweitlesung). Schreibt nichts; was gilt, entscheidet das Werkzeug der Person.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {ANWEISUNG_SEITEN,ANWEISUNG_ZWEIT,MODEL,VERSION,SCHEMA,SCHEMA_SEITEN,SCHEMA_ZWEIT,GRENZE,anweisungen,pruefeAntwort,pruefeBoegen,pruefeOffen,pruefeSeiten,pruefeSeitenarten,pruefeZweit,teile,teileBoegen,validId} from "./core.mjs";
import {dienstFuer,verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";
import {auftragUndInhalt} from "../_office/ki-anfrage.mjs";

const ORIGIN="https://tbarchitekten.github.io";
const headers={
  "Access-Control-Allow-Origin":ORIGIN,
  "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Vary":"Origin",
  "Cache-Control":"no-store",
  "Content-Type":"application/json; charset=utf-8"
};
const respond=(status:number,payload:unknown)=>new Response(JSON.stringify(payload),{status,headers});
// deno-lint-ignore no-explicit-any
function outputText(payload:any){
  if(payload?.status!=="completed")return null;
  const result:string[]=[];
  for(const item of payload.output||[]){
    if(item.type!=="message")continue;
    for(const content of item.content||[])if(content.type==="output_text"&&typeof content.text==="string")result.push(content.text);
  }
  return result.join("").trim()||null;
}

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(origin&&origin!==ORIGIN)return respond(403,{error:"origin_forbidden"});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  if(Number(req.headers.get("content-length")||"0")>18*1024*1024)return respond(413,{error:"request_too_large"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  if(!apiUrl||!publicKey)return respond(503,{error:"office_auth_unavailable"});
  // Alles Weitere mit der Sitzung der Person: RLS entscheidet, was sie sehen darf.
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any;
  try{const raw=await req.text();if(raw.length>18*1024*1024)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  const action=input?.action;
  if(!["status","festsetzungen","seiten","zweitlesung"].includes(action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("role").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODEL});
  if(!secret)return respond(503,{error:"ai_not_configured"});
  if(!validId(input.machbarkeit_id))return respond(400,{error:"invalid_study"});
  const {data:studie,error:studieError}=await sb.from("office_machbarkeiten").select("id,project_id").eq("id",input.machbarkeit_id).maybeSingle();
  if(studieError)return respond(503,{error:"study_unavailable"});
  if(!studie)return respond(403,{error:"no_access"});
  // deno-lint-ignore no-explicit-any
  let seiten:any[];
  const ordnen=action==="seiten",zweit=action==="zweitlesung";
  try{seiten=ordnen?pruefeBoegen(input.boegen):pruefeSeiten(input.seiten);if(zweit&&seiten.some(p=>!p.bild||!p.fenster))throw Error("invalid_pages")}catch{return respond(400,{error:"invalid_pages"})}
  const fenster=(Array.isArray(input.fenster)?input.fenster:[]).map((x:unknown)=>String(x??"").trim().slice(0,60)).filter(Boolean).slice(0,GRENZE.fenster);
  const fehlend=(Array.isArray(input.fehlend)?input.fehlend:[]).map((x:unknown)=>String(x??"").trim()).filter((x:string)=>/^\d[\w.() -]{0,19}$/.test(x)).slice(0,40),offen=ordnen||zweit?[]:pruefeOffen(input.offen);
  const {data:projekt}=await sb.from("office_projects").select("number,name").eq("id",studie.project_id).maybeSingle();
  // Jede Anfrage wird vor dem bezahlten Aufruf gezählt, ohne Person; ein Tageslimit gibt es nicht.
  const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
  if(quotaError)return respond(503,{error:"office_ai_quota_unavailable"});
  if(allowed!==true)return respond(403,{error:"ai_request_not_allowed"});
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),145000);
  // deno-lint-ignore no-explicit-any
  let provider:any;
  try{
    const response=await fetch("https://api.openai.com/v1/responses",{
      method:"POST",signal:controller.signal,headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},
      body:JSON.stringify({
        model:MODEL,store:false,max_output_tokens:ordnen||zweit?6000:16000,reasoning:{effort:ordnen||input.textteil===true?"low":"medium"},
        ...auftragUndInhalt(ordnen?ANWEISUNG_SEITEN:zweit?ANWEISUNG_ZWEIT:anweisungen(fenster,fehlend,offen.length>0),ordnen?teileBoegen(seiten):teile(seiten,[projekt?.number,projekt?.name].filter(Boolean).join(" "),offen)),
        text:{format:{type:"json_schema",name:ordnen?"office_machbarkeit_seiten_v1":zweit?"office_machbarkeit_zweitlesung_v1":"office_machbarkeit_festsetzungen_v4",strict:true,schema:ordnen?SCHEMA_SEITEN:zweit?SCHEMA_ZWEIT:SCHEMA}}
      })
    });
    if(!response.ok){console.error("Office feasibility AI provider failed",response.status);return respond(502,{error:response.status===429?"ai_quota_exhausted":"ai_provider_unavailable"})}
    provider=await response.json();
    // Verbrauch je Funktion und Projekt, ohne Person (Übersicht für Administratoren).
    await verbrauchSchreiben(dienstFuer(createClient),{funktion:"machbarkeit",modell:MODEL,payload:provider,projectId:studie.project_id,details:{schritt:action,seiten:seiten.length,bilder:seiten.filter(p=>p.bild).length}});
  }catch(error){
    console.error("Office feasibility AI request did not complete",String((error as Error)?.name||"request_failed"));
    return respond(504,{error:"ai_timeout_or_network"});
  }finally{clearTimeout(timeout)}
  const ausgabe=outputText(provider);
  if(!ausgabe)return respond(502,{error:"ai_incomplete"});
  let result;try{result=ordnen?pruefeSeitenarten(JSON.parse(ausgabe),seiten):zweit?pruefeZweit(JSON.parse(ausgabe),seiten):pruefeAntwort(JSON.parse(ausgabe),seiten,fenster)}catch{return respond(502,{error:"ai_invalid_response"})}
  return respond(200,{version:VERSION,authority:"none",model:MODEL,result});
});
