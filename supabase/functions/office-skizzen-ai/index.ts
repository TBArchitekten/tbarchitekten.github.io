// TBA Office · KI des Skizzenbuchs (23.12.2026, Claude): aus einem Satz und dem Stand eines Blatts werden feste Anweisungen für die Zeichnung
// (bauen); aus einem Bogen mit den geschriebenen Stellen wird ihr Text, damit die Suche die Handschrift findet (lesen, 24.12.2026).
// Wie office-machbarkeit-ai: Anmeldung und Mitgliedschaft prüfen, die Skizze unter RLS mit der Sitzung der Person lesen, dann fragen.
// Schreibt nichts; gezeichnet und gesichert wird im Browser.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {ANWEISUNG,GRENZE,LESEN_ANWEISUNG,LESEN_SCHEMA,LESEN_VERTRAG,MODEL,SCHEMA,VERSION,VERTRAG,eingabe,pruefeAntwort,pruefeAnzahl,pruefeBild,pruefeLesen,pruefeStand,pruefeWorte,validId} from "./core.mjs";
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
  if(Number(req.headers.get("content-length")||"0")>GRENZE.bild+2000)return respond(413,{error:"request_too_large"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  if(!apiUrl||!publicKey)return respond(503,{error:"office_auth_unavailable"});
  // Alles Weitere mit der Sitzung der Person: RLS entscheidet, was sie sehen darf.
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any,laenge=0;
  try{const raw=await req.text();laenge=raw.length;if(laenge>GRENZE.bild+2000)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  const action=input?.action;
  if(!["status","bauen","lesen"].includes(action))return respond(400,{error:"invalid_request"});
  if(action!=="lesen"&&laenge>GRENZE.stand*4)return respond(413,{error:"request_too_large"});
  const {data:member,error:memberError}=await sb.from("office_members").select("role").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODEL});
  if(!secret)return respond(503,{error:"ai_not_configured"});
  if(!validId(input.skizze_id))return respond(400,{error:"invalid_sketch"});
  // Zwei Aufträge, ein Weg: was gefragt wird, in welcher Form die Antwort kommt und wer sie prüft
  // deno-lint-ignore no-explicit-any
  let auftrag:{name:string,schema:any,anweisung:string,vertrag:string,inhalt:any[],pruefe:(v:any)=>any,details:Record<string,unknown>};
  try{
    if(action==="lesen"){
      const bild=pruefeBild(input.bild),anzahl=pruefeAnzahl(input.anzahl);
      auftrag={name:"office_skizzen_lesen_v1",schema:LESEN_SCHEMA,anweisung:LESEN_ANWEISUNG,vertrag:LESEN_VERTRAG,inhalt:[{type:"input_text",text:"Felder auf dem Bogen: 1 bis "+anzahl},{type:"input_image",image_url:bild,detail:"high"}],pruefe:v=>pruefeLesen(v,anzahl),details:{art:"lesen",stellen:anzahl}};
    }else{
      const worte=pruefeWorte(input.worte),stand=pruefeStand(input.stand);
      auftrag={name:"office_skizzen_bauen_v1",schema:SCHEMA,anweisung:ANWEISUNG,vertrag:VERTRAG,inhalt:eingabe(worte,stand),pruefe:pruefeAntwort,details:{art:"bauen",zeichen:worte.length}};
    }
  }catch(error){return respond(400,{error:String((error as Error)?.message||"invalid_request")})}
  const {data:skizze,error:skizzeError}=await sb.from("office_skizzen").select("id,project_id").eq("id",input.skizze_id).maybeSingle();
  if(skizzeError)return respond(503,{error:"sketch_unavailable"});
  if(!skizze)return respond(403,{error:"no_access"});
  // Jede Anfrage wird vor dem bezahlten Aufruf gezählt, ohne Person; ein Tageslimit gibt es nicht.
  const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
  if(quotaError)return respond(503,{error:"office_ai_quota_unavailable"});
  if(allowed!==true)return respond(403,{error:"ai_request_not_allowed"});
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
  // Erst mit dem Schema; nimmt der Anbieter es nicht an, dasselbe in einfachem JSON. Geprüft wird die Antwort in beiden Fällen.
  const frage=(streng:boolean)=>fetch("https://api.openai.com/v1/responses",{
    method:"POST",signal:controller.signal,headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},
    body:JSON.stringify({
      model:MODEL,store:false,max_output_tokens:8000,reasoning:{effort:"low"},...auftragUndInhalt(streng?auftrag.anweisung:auftrag.anweisung+"\n\n"+auftrag.vertrag,auftrag.inhalt),
      text:{format:streng?{type:"json_schema",name:auftrag.name,strict:true,schema:auftrag.schema}:{type:"json_object"}}
    })
  });
  // deno-lint-ignore no-explicit-any
  let provider:any,streng=true;
  try{
    let response=await frage(true);
    if(response.status===400){console.error("Office sketch AI schema not accepted",(await response.text()).slice(0,300));streng=false;response=await frage(false)}
    if(!response.ok){console.error("Office sketch AI provider failed",response.status);return respond(502,{error:response.status===429?"ai_quota_exhausted":"ai_provider_unavailable"})}
    provider=await response.json();
    // Verbrauch je Funktion und Projekt, ohne Person (Übersicht für Administratoren).
    await verbrauchSchreiben(dienstFuer(createClient),{funktion:"skizzen",modell:MODEL,payload:provider,projectId:skizze.project_id,details:{...auftrag.details,schema:streng}});
  }catch(error){
    console.error("Office sketch AI request did not complete",String((error as Error)?.name||"request_failed"));
    return respond(504,{error:"ai_timeout_or_network"});
  }finally{clearTimeout(timeout)}
  const ausgabe=outputText(provider);
  if(!ausgabe)return respond(502,{error:"ai_incomplete"});
  let result;try{result=auftrag.pruefe(JSON.parse(ausgabe))}catch{return respond(502,{error:"ai_invalid_response"})}
  return respond(200,{version:VERSION,authority:"none",model:MODEL,result});
});
