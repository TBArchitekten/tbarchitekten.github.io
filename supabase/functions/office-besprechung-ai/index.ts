// TBA Office · Aus dem Erzählten werden Ergebnisse (22.12.2026, Claude). Wie office-dokumente-ai: Anmeldung und Mitgliedschaft prüfen, das
// Gespräch unter RLS lesen (wer nicht im Projektteam ist, bekommt nichts), jede Anfrage vor dem bezahlten Aufruf zählen, die Antwort nach
// festem Schema prüfen. Die Funktion schreibt nichts; die Mitschrift kommt mit der Anfrage und wird hier nicht gespeichert.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {MODEL,VERSION,GRENZE,SCHEMA,SCHEMA_AUFTAKT,SCHEMA_KICKOFF,SCHEMA_UNTERLAGEN,SUCHWORTE,anweisungen,anweisungenUnterlagen,auftrag,auszuege,pruefe,pruefeUnterlagen} from "./core.mjs";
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
  try{const raw=await req.text();if(raw.length>200000)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  if(!["status","verteilen","unterlagen"].includes(input?.action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(input.action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODEL});
  if(!secret)return respond(503,{error:"ai_not_configured"});
  // Jede Anfrage wird vor dem bezahlten Modellaufruf gezählt; ein Tageslimit gibt es nicht.
  // deno-lint-ignore no-explicit-any
  const frage=async(o:{projekt:string,aufgabe:string,name:string,schema:any,instructions:string,text:string}):Promise<{antwort?:any,fehler?:Response}>=>{
    const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
    if(quotaError)return {fehler:respond(503,{error:"office_ai_quota_unavailable"})};
    if(allowed!==true)return {fehler:respond(403,{error:"ai_request_not_allowed"})};
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),120000);
    // deno-lint-ignore no-explicit-any
    let provider:any;
    try{
      const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",signal:controller.signal,headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},
        body:JSON.stringify({model:MODEL,store:false,max_output_tokens:16000,reasoning:{effort:"medium"},...auftragUndInhalt(o.instructions,[{type:"input_text",text:o.text}]),
          text:{format:{type:"json_schema",name:o.name,strict:true,schema:o.schema}}})});
      if(!response.ok){console.error("Office meeting AI provider failed",response.status);return {fehler:respond(502,{error:"ai_provider_unavailable"})}}
      provider=await response.json();
      await verbrauchSchreiben(dienstFuer(createClient),{funktion:"besprechung",modell:MODEL,payload:provider,projectId:o.projekt,details:{aufgabe:o.aufgabe}});
    }catch(e){console.error("Office meeting AI request did not complete",String((e as Error)?.name||"request_failed"));return {fehler:respond(504,{error:"ai_timeout_or_network"})}}
    finally{clearTimeout(timeout)}
    const ausgabe=outputText(provider);
    if(!ausgabe)return {fehler:respond(502,{error:"ai_incomplete"})};
    try{return {antwort:JSON.parse(ausgabe)}}catch{return {fehler:respond(502,{error:"ai_invalid_response"})}}
  };
  // Die Namen im Projektteam, so wie sie im Office stehen
  const teamVon=async(projekt:string)=>{
    const {data:mitglieder}=await sb.from("office_project_members").select("user_id").eq("project_id",projekt);
    // deno-lint-ignore no-explicit-any
    const ids=((mitglieder||[]) as any[]).map(m=>m.user_id),{data:namen}=ids.length?await sb.from("office_members").select("display_name").in("user_id",ids):{data:[]};
    // deno-lint-ignore no-explicit-any
    return ((namen||[]) as any[]).map(n=>String(n.display_name||"").trim()).filter(Boolean);
  };

  // Der Projektstartvermerk aus den Unterlagen, die im Desktop gelesen sind; Dateien sieht nur das Projektteam (RLS).
  if(input.action==="unterlagen"){
    const projekt=String(input.project_id||"");
    if(!/^[0-9a-f-]{36}$/i.test(projekt))return respond(400,{error:"invalid_project"});
    const [{data:dateien,error:dateiFehler},{data:ordner}]=await Promise.all([sb.from("minds_work_files").select("id,name,folder_id,created_at").eq("project_id",projekt).order("created_at",{ascending:false}).limit(500),sb.from("minds_work_folders").select("id,name").eq("project_id",projekt).limit(500)]);
    if(dateiFehler)return respond(503,{error:"files_unavailable"});
    // Was jemand «privat», «persönlich» oder «vertraulich» nennt, liest hier niemand (wie die Wissenspflege).
    // deno-lint-ignore no-explicit-any
    const zu=/privat|pers(ö|oe)nlich|vertraulich/i,ordnerName=new Map(((ordner||[]) as any[]).map(o=>[o.id,String(o.name||"")])),je=new Map(((dateien||[]) as any[]).filter(d=>!zu.test(d.name)&&!zu.test(ordnerName.get(d.folder_id)||"")).map(d=>[d.id,d]));
    if(!je.size)return respond(200,{version:VERSION,authority:"none",result:{vermerk:[],dateien:0}});
    const {data:segmente,error:segmentFehler}=await sb.from("minds_work_source_segments").select("file_id,segment_no,locator,content").eq("project_id",projekt).or(SUCHWORTE.map((w:string)=>'content.ilike."*'+w+'*"').join(",")).order("created_at",{ascending:false}).limit(700);
    if(segmentFehler)return respond(503,{error:"files_unavailable"});
    // deno-lint-ignore no-explicit-any
    const l=auszuege(((segmente||[]) as any[]).filter(x=>je.has(x.file_id)).map(x=>({file_id:x.file_id,datei:je.get(x.file_id).name,seite:x.locator?.page,text:x.content,am:je.get(x.file_id).created_at})));
    if(!l.length)return respond(200,{version:VERSION,authority:"none",result:{vermerk:[],dateien:0}});
    const team=await teamVon(projekt),r=await frage({projekt,aufgabe:"vermerk",name:"office_vermerk_unterlagen_v1",schema:SCHEMA_UNTERLAGEN,instructions:anweisungenUnterlagen(),text:JSON.stringify({team,auszuege:l.map(({file_id:_,...x})=>x)})});
    if(r.fehler)return r.fehler;
    try{return respond(200,{version:VERSION,authority:"none",model:MODEL,result:{vermerk:pruefeUnterlagen(r.antwort,{auszuege:l,team}),dateien:new Set(l.map(x=>x.file_id)).size}})}
    catch{return respond(502,{error:"ai_invalid_response"})}
  }

  const id=String(input.besprechung_id||""),notizen=String(input.notizen||"").trim().slice(0,GRENZE.notizen);
  if(!/^[0-9a-f-]{36}$/i.test(id))return respond(400,{error:"invalid_meeting"});
  if(notizen.length<5)return respond(400,{error:"notes_required"});
  const {data:b,error}=await sb.from("office_besprechungen").select("id,project_id,titel,datum,status,mit,punkte").eq("id",id).maybeSingle();
  if(error)return respond(503,{error:"meeting_unavailable"});
  if(!b)return respond(403,{error:"no_access"});
  if(b.status==="festgehalten")return respond(409,{error:"already_recorded"});
  const [{data:projekt},team]=await Promise.all([sb.from("office_projects").select("name").eq("id",b.project_id).maybeSingle(),teamVon(b.project_id)]);
  // deno-lint-ignore no-explicit-any
  const punkte=(Array.isArray(b.punkte)?b.punkte:[]) as any[],runde=(Array.isArray(b.mit)?b.mit:[]).map((p:any)=>String(p?.name||"").trim()).filter(Boolean);
  // Was mit dieser Runde offen ist und nicht auf der Tagesordnung stand, nennt die Seite dazu: Wird es beantwortet, entsteht nichts doppelt.
  // deno-lint-ignore no-explicit-any
  const weitere=((Array.isArray(input.weitere)?input.weitere:[]) as any[]).filter(p=>p&&typeof p.id==="string"&&p.id&&!punkte.some(q=>q?.id===p.id)).slice(0,GRENZE.weitere);
  // Im Projektauftakt entsteht nebenbei der Projektstartvermerk, im Kick-off mit den Fachplanern sein Protokoll.
  const auftakt=punkte.some(p=>/^s:auftakt:/.test(String(p?.id||""))),kickoff=!auftakt&&punkte.some(p=>/^s:kickoff:/.test(String(p?.id||"")));
  const r=await frage({projekt:b.project_id,aufgabe:"verteilen",name:auftakt?"office_besprechung_auftakt_v1":kickoff?"office_besprechung_kickoff_v1":"office_besprechung_v1",schema:auftakt?SCHEMA_AUFTAKT:kickoff?SCHEMA_KICKOFF:SCHEMA,instructions:anweisungen({auftakt,kickoff}),text:JSON.stringify(auftrag({besprechung:b,projekt:projekt||{},team,notizen,weitere}))});
  if(r.fehler)return r.fehler;
  try{return respond(200,{version:VERSION,authority:"none",model:MODEL,result:pruefe(r.antwort,{punkte,weitere,namen:[...team,...runde],team,notizen,tag:b.datum,auftakt,kickoff})})}
  catch{return respond(502,{error:"ai_invalid_response"})}
});
