// TBA Office · Seiten ansehen, die keinen Text haben (23.12.2026, Claude). Wie office-besprechung-ai: Anmeldung und Mitgliedschaft prüfen,
// die Datei unter RLS lesen (wer nicht im Projektteam ist, bekommt sie nicht), jede Anfrage vor dem bezahlten Aufruf zählen, die Antwort
// nach festem Schema prüfen. Die Funktion schreibt nichts; die Bilder kommen mit der Anfrage und werden hier nicht gespeichert.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {MODEL,VERSION,GRENZE,SCHEMA,anweisungen,seitenAus,inhalt,pruefe} from "./core.mjs";
import {dienstFuer,verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";
import {auftragUndInhalt} from "../_office/ki-anfrage.mjs";

const ORIGIN="https://tbarchitekten.github.io";
const headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};
const respond=(status:number,payload:unknown)=>new Response(JSON.stringify(payload),{status,headers});
// deno-lint-ignore no-explicit-any
function outputText(payload:any){
  if(payload?.status!=="completed")return null;
  const result:string[]=[];
  for(const item of payload.output||[]){if(item.type!=="message")continue;for(const c of item.content||[])if(c.type==="output_text"&&typeof c.text==="string")result.push(c.text)}
  return result.join("").trim()||null;
}

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(origin&&origin!==ORIGIN)return respond(403,{error:"origin_forbidden"});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  if(!apiUrl||!publicKey)return respond(503,{error:"office_auth_unavailable"});
  // Alles mit der Sitzung der Person: RLS entscheidet, was sie lesen darf.
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any;
  try{const raw=await req.text();if(raw.length>GRENZE.anfrage)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  if(!["status","seiten"].includes(input?.action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(input.action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODEL});
  if(!secret)return respond(503,{error:"ai_not_configured"});
  const id=String(input.file_id||""),seiten=seitenAus(input.seiten);
  if(!/^[0-9a-f-]{36}$/i.test(id))return respond(400,{error:"invalid_file"});
  if(!seiten)return respond(400,{error:"invalid_pages"});
  const {data:datei,error}=await sb.from("minds_work_files").select("id,name,project_id").eq("id",id).maybeSingle();
  if(error)return respond(503,{error:"file_unavailable"});
  if(!datei?.project_id)return respond(403,{error:"no_access"});

  // Jede Anfrage wird vor dem bezahlten Modellaufruf gezählt; ein Tageslimit gibt es nicht.
  const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
  if(quotaError)return respond(503,{error:"office_ai_quota_unavailable"});
  if(allowed!==true)return respond(403,{error:"ai_request_not_allowed"});
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),120000);
  // deno-lint-ignore no-explicit-any
  let provider:any;
  try{
    const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",signal:controller.signal,headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},
      body:JSON.stringify({model:MODEL,store:false,max_output_tokens:16000,reasoning:{effort:"low"},...auftragUndInhalt(anweisungen(),inhalt(datei.name,seiten)),
        text:{format:{type:"json_schema",name:"office_datei_lesen_v1",strict:true,schema:SCHEMA}}})});
    if(!response.ok){console.error("Office file reading AI provider failed",response.status);return respond(502,{error:"ai_provider_unavailable"})}
    provider=await response.json();
    await verbrauchSchreiben(dienstFuer(createClient),{funktion:"datei_lesen",modell:MODEL,payload:provider,projectId:datei.project_id,details:{seiten:seiten.length}});
  }catch(e){console.error("Office file reading AI request did not complete",String((e as Error)?.name||"request_failed"));return respond(504,{error:"ai_timeout_or_network"})}
  finally{clearTimeout(timeout)}
  const ausgabe=outputText(provider);
  if(!ausgabe)return respond(502,{error:"ai_incomplete"});
  try{return respond(200,{version:VERSION,authority:"none",model:MODEL,seiten:pruefe(JSON.parse(ausgabe),seiten)})}
  catch{return respond(502,{error:"ai_invalid_response"})}
});
