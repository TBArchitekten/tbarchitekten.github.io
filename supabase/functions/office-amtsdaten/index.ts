// TBA Office · Amtsdaten für die Machbarkeit (22.12.2026, Claude). Anmeldung und Mitgliedschaft prüfen, dann fragen, was die Länder offen
// anbieten: Flurstücke (flurstuecke), Bebauungspläne an einem Ort (plaene), eine Unterlage daraus (dokument) und, wo der Dienst nur den
// Namen kennt, die Suche auf den Seiten der Gemeinde (suche). Hochwasser und Schutzgebiete kommen von den Diensten des Bundes (umgebung). Speichert nichts. An die Dienste geht der Ort, an die Suche Gemeinde, Straße
// und Name des Plans, sonst nichts aus dem Projekt.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {LAENDER,PLAENE,SUCHE_ANWEISUNG,SUCHE_SCHEMA,VERSION,beleg,bundAnfrage,erlaubt,flurstueckeAus,gleich,jahr,ladeUnterlage,lies,nutzungAus,ordnePlaene,pruefeFund,pruefeOrt,pruefeSuche,pruefeUmgebung,suchText,wfsAnfrage} from "./core.mjs";
import {MODEL} from "../office-machbarkeit-ai/core.mjs";
import {dienstFuer,verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";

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
const text=async(url:string,ms:number)=>{const r=await fetch(url,{signal:AbortSignal.timeout(ms),headers:{"User-Agent":"TBA-Office/1.0 (Machbarkeit)"}});if(!r.ok)throw Error("service_"+r.status);return await r.text()};
// deno-lint-ignore no-explicit-any
function ausgabe(payload:any){
  if(payload?.status!=="completed")return "";
  // deno-lint-ignore no-explicit-any
  return (payload.output||[]).filter((x:any)=>x.type==="message").flatMap((x:any)=>x.content||[]).filter((c:any)=>c.type==="output_text"&&typeof c.text==="string").map((c:any)=>c.text).join("").trim();
}

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(origin&&origin!==ORIGIN)return respond(403,{error:"origin_forbidden"});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"",geheim=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!apiUrl||!publicKey||!geheim)return respond(503,{error:"office_auth_unavailable"});
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any;
  try{const raw=await req.text();if(raw.length>20000)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  const action=input?.action;
  if(!["status","flurstuecke","plaene","dokument","suche","umgebung"].includes(action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("role").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  if(action==="status")return respond(200,{ready:true,version:VERSION,kataster:Object.entries(LAENDER).filter(([,l])=>(l as {url?:string}).url).map(([k])=>k),plaene:Object.keys(PLAENE)});

  if(action==="flurstuecke"){
    // deno-lint-ignore no-explicit-any
    let o:any;try{o=pruefeOrt(input);if(!o.mitte)throw Error("invalid_place")}catch(e){return respond(400,{error:(e as Error).message})}
    if(!o.L.url)return respond(200,{result:{dienst:false,flurstuecke:[],nutzung:[]}});
    try{
      const [f,n]=await Promise.all([text(wfsAnfrage(o.L,o.L.typ,o.mitte,o.radius),16000),o.L.nutzung?text(wfsAnfrage(o.L,o.L.nutzung,o.mitte,o.radius),14000).catch(()=>""):Promise.resolve("")]);
      let nutzung:unknown[]=[];try{if(n)nutzung=nutzungAus(lies(n,o.L.nutzung))}catch{/* ohne Straßen geht es auch */}
      return respond(200,{result:{dienst:true,zone:o.L.zone,flurstuecke:flurstueckeAus(lies(f,o.L.typ)),nutzung,quelle:"Kataster: "+jahr(o.L.quelle)}});
    }catch(e){console.error("Office cadastre service failed",o.land,String((e as Error)?.message||"").slice(0,80));return respond(502,{error:"service_unavailable"})}
  }

  if(action==="umgebung"){
    // deno-lint-ignore no-explicit-any
    let o:any;try{o=pruefeUmgebung(input)}catch(e){return respond(400,{error:(e as Error).message})}
    try{
      const l=await Promise.all(o.punkte.map(async(q:[number,number])=>{const t=await text(bundAnfrage(o.was,q),15000);if(t.length>400000)throw Error("answer_too_large");return t}));
      return respond(200,{result:{antworten:l}});
    }catch(e){console.error("Office federal map service failed",o.was,String((e as Error)?.message||"").slice(0,80));return respond(502,{error:"service_unavailable"})}
  }

  if(action==="plaene"){
    // deno-lint-ignore no-explicit-any
    let o:any;try{o=pruefeOrt(input);if(o.lat===undefined)throw Error("invalid_place")}catch(e){return respond(400,{error:(e as Error).message})}
    const P=(PLAENE as Record<string,any>)[o.land];   // deno-lint-ignore-line no-explicit-any
    if(!P)return respond(200,{result:{dienst:false,plaene:[],vollstaendig:false,quelle:"",hinweis:"Für "+o.L.name+" fragt das Office kein Verzeichnis der Bebauungspläne ab."}});
    // deno-lint-ignore no-explicit-any
    let fragen:any[];try{fragen=P.fragen(o,o.L)}catch{return respond(400,{error:"invalid_place"})}
    const r=await Promise.allSettled(fragen.map(async q=>P.lies(await text(q.url,22000),o,q)));
    if(r.every(x=>x.status==="rejected")){console.error("Office plan service failed",o.land,String((r[0] as PromiseRejectedResult).reason?.message||"").slice(0,80));return respond(502,{error:"service_unavailable"})}
    // deno-lint-ignore no-explicit-any
    const plaene=ordnePlaene(r.flatMap(x=>x.status==="fulfilled"?x.value:[])) as any[];
    for(const p of plaene)p.dokumente=(await Promise.all(p.dokumente.map(async (d:{art:string,url:string})=>{const u=erlaubt(d.url);return u?{art:d.art,url:u.href,beleg:await beleg(u.href,geheim)}:null}))).filter(Boolean);
    return respond(200,{result:{dienst:true,plaene,vollstaendig:P.vollstaendig,quelle:P.quelle,hinweis:P.hinweis}});
  }

  if(action==="dokument"){
    const u=erlaubt(input.url);if(!u||!gleich(input.beleg,await beleg(u.href,geheim)))return respond(403,{error:"address_not_allowed"});
    try{
      const d=await ladeUnterlage(u.href,fetch,{signal:AbortSignal.timeout(90000)});if(!d.art)return respond(415,{error:"not_a_document"});
      return new Response(d.bytes,{status:200,headers:{...headers,"Content-Type":"application/octet-stream"}});
    }catch(e){const c=String((e as Error)?.message||"");return respond(c==="document_too_large"?413:502,{error:/^[a-z_]+$/.test(c)?c:"document_unavailable"})}
  }

  // Die Suche kostet: erst zählen, dann fragen, danach den Verbrauch schreiben, ohne Person.
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";if(!secret)return respond(503,{error:"ai_not_configured"});
  // deno-lint-ignore no-explicit-any
  let q:any;try{q=pruefeSuche(input)}catch{return respond(400,{error:"invalid_search"})}
  const {data:studie,error:studieError}=/^[0-9a-f-]{36}$/i.test(String(input.machbarkeit_id||""))?await sb.from("office_machbarkeiten").select("id,project_id").eq("id",input.machbarkeit_id).maybeSingle():{data:null,error:null};
  if(studieError)return respond(503,{error:"study_unavailable"});if(!studie)return respond(403,{error:"no_access"});
  const {data:allowed,error:quotaError}=await sb.rpc("office_projektdokument_ai_consume_request");
  if(quotaError)return respond(503,{error:"office_ai_quota_unavailable"});if(allowed!==true)return respond(403,{error:"ai_request_not_allowed"});
  // deno-lint-ignore no-explicit-any
  let provider:any;
  try{
    const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",signal:AbortSignal.timeout(100000),headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({
      model:MODEL,store:false,max_output_tokens:6000,reasoning:{effort:"low"},instructions:SUCHE_ANWEISUNG,input:[{role:"user",content:[{type:"input_text",text:suchText(q)}]}],
      tools:[{type:"web_search",search_context_size:"medium",user_location:{type:"approximate",country:"DE"}}],text:{format:{type:"json_schema",name:"office_plansuche_v1",strict:true,schema:SUCHE_SCHEMA}}})});
    if(!r.ok){console.error("Office plan search provider failed",r.status);return respond(502,{error:r.status===429?"ai_quota_exhausted":"ai_provider_unavailable"})}
    provider=await r.json();
    await verbrauchSchreiben(dienstFuer(createClient),{funktion:"machbarkeit",modell:MODEL,payload:provider,projectId:studie.project_id,details:{schritt:"plansuche"}});
  }catch(e){console.error("Office plan search did not complete",String((e as Error)?.name||"request_failed"));return respond(504,{error:"ai_timeout_or_network"})}
  // deno-lint-ignore no-explicit-any
  let fund:any;try{fund=pruefeFund(JSON.parse(ausgabe(provider)))}catch{return respond(502,{error:"ai_invalid_response"})}
  // Gibt es die Adresse wirklich, und ist es eine Datei? Was nicht antwortet, fällt weg.
  // deno-lint-ignore no-explicit-any
  fund.gefunden=(await Promise.all(fund.gefunden.map(async (x:any)=>{try{const d=await ladeUnterlage(x.url,fetch,{signal:AbortSignal.timeout(12000),nurAnfang:true}),u=erlaubt(d.url);return u?{...x,url:u.href,datei:d.art,bytes:d.art?d.laenge:0,art:d.art?x.art==="seite"?"plan":x.art:"seite",beleg:d.art?await beleg(u.href,geheim):""}:null}catch{return null}}))).filter(Boolean);
  return respond(200,{result:fund});
});
