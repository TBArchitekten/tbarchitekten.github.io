// TBA Office · Notizbuch: mit Sofia über einen Text und das eigene Buch sprechen, ein Bild ansehen, das Buch ordnen, einen Text übersetzen, eine Lektüre schreiben
// lassen (02.01.2027, Claude, auf Wunsch von Gari). Hier der Rahmen: Anmeldung, Prüfung der Anfrage, der Strom zurück. Was Sofia weiß und wie sie spricht: core.mjs, der
// Weg einer Frage: gespraech.mjs, was sie im Buch tun kann: handgriffe.mjs; sehen.mjs beschreibt ein Bild, ordnen.mjs findet die Themen; fassung.mjs übersetzt Absatz für
// Absatz; lektuere.mjs liest und schreibt.
// Alles mit der Sitzung der Person: RLS gibt nur ihre eigenen Markierungen, Gedanken und Gespräche heraus; der Dienst hat auf diese Tabellen keine Rechte und
// schreibt nur den Verbrauch auf, ohne Person und ohne Inhalt. Die Antwort kommt Wort für Wort und steht danach im Gespräch, auch wenn jemand das Telefon weglegt.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {connectedApp} from "../_shared/connected-app.mjs";
import {dienstFuer,verbrauchSchreiben} from "../_office/ki-verbrauch.mjs";
import {GRENZE,MODEL,VERSION,pruefe,uuid} from "./core.mjs";
import {frage} from "./gespraech.mjs";
import {leitung} from "./anfrage.mjs";
import {uebersetze} from "./fassung.mjs";
import {pruefeWunsch,schreibeLektuere} from "./lektuere.mjs";
import {sieh} from "./sehen.mjs";
import {ordne} from "./ordnen.mjs";

const ORIGIN="https://tbarchitekten.github.io";
const grund={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store"};
const headers={...grund,"Content-Type":"application/json; charset=utf-8"};
const respond=(status:number,payload:unknown)=>new Response(JSON.stringify(payload),{status,headers});

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(origin&&origin!==ORIGIN)return respond(403,{error:"origin_forbidden"});
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  if(connectedApp(req))return respond(403,{error:"connected_app_not_allowed"});
  const authHeader=req.headers.get("authorization")||"",token=/^Bearer\s+(\S+)$/i.exec(authHeader)?.[1];
  if(!token)return respond(401,{error:"authentication_required"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"",publicKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  if(!apiUrl||!publicKey)return respond(503,{error:"office_auth_unavailable"});
  const sb=createClient(apiUrl,publicKey,{global:{headers:{Authorization:authHeader}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await sb.auth.getUser(token);
  if(authError||!auth.user)return respond(401,{error:"invalid_session"});
  // deno-lint-ignore no-explicit-any
  let input:any;
  try{const raw=await req.text();if(raw.length>GRENZE.anfrage)return respond(413,{error:"request_too_large"});input=JSON.parse(raw)}catch{return respond(400,{error:"invalid_json"})}
  if(!["status","frage","fassung","lektuere","bild","ordnen"].includes(input?.action))return respond(400,{error:"invalid_request"});
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active").eq("user_id",auth.user.id).eq("is_active",true).maybeSingle();
  if(memberError||!member)return respond(403,{error:"not_an_office_member"});
  const secret=Deno.env.get("TBA_OFFICE_OPENAI_API_KEY")||"";
  if(input.action==="status")return respond(200,{ready:!!secret,version:VERSION,model:MODEL});
  if(!secret)return respond(503,{error:"ai_not_configured"});
  const ich=auth.user.id,verbrauch=(x:unknown)=>verbrauchSchreiben(dienstFuer(createClient),x as Parameters<typeof verbrauchSchreiben>[1]);
  // Gearbeitet wird zu Ende, auch wenn die Seite zu ist.
  // deno-lint-ignore no-explicit-any
  const weiter=(p:Promise<unknown>)=>{(globalThis as any).EdgeRuntime?.waitUntil?.(p)};
  const strom=(s:ReadableStream)=>new Response(s,{headers:{...grund,"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-cache, no-transform","X-Accel-Buffering":"no"}});
  if(input.action==="bild"||input.action==="ordnen"){
    const sprache=["de","es","en"].includes(input.sprache)?input.sprache:"de",ding=uuid(input.ding),thema=input.thema_id?uuid(input.thema_id):null;
    if(input.action==="bild"?!ding||!["bild","skizze"].includes(input.art):input.thema_id&&!thema)return respond(400,{error:"invalid_request"});
    const arbeit=input.action==="bild"?sieh({sb,ich,d:{art:input.art,id:ding!},sprache,secret,verbrauch}):ordne({sb,ich,sprache,thema,secret,verbrauch});
    weiter(arbeit);const a=await arbeit;if("fehler" in a)return respond(a.fehler!.status,{error:a.fehler!.error});return respond(200,a);
  }
  if(input.action==="fassung"){
    const text=uuid(input.text_id);if(!text||!["de","es","en"].includes(input.sprache))return respond(400,{error:"invalid_request"});
    const l=leitung(),a=await uebersetze({sb,ich,f:{text,sprache:input.sprache},secret,verbrauch,melde:(x:unknown)=>{void l.sende(x)}});
    if("fehler" in a)return respond(a.fehler!.status,{error:a.fehler!.error});if("schon" in a)return respond(200,{schon:true});
    weiter(a.arbeit!.then(()=>l.schliesse()));return strom(l.strom);
  }
  if(input.action==="lektuere"){
    let w:ReturnType<typeof pruefeWunsch>;
    try{w=pruefeWunsch(input)}catch(e){return respond(400,{error:String((e as Error)?.message||"invalid_request")})}
    const a=await schreibeLektuere({sb,ich,f:w,secret,verbrauch});if("fehler" in a)return respond(a.fehler!.status,{error:a.fehler!.error});
    weiter(a.arbeit!);return respond(202,{id:w.id});
  }
  let f:ReturnType<typeof pruefe>;
  try{f=pruefe(input)}catch(e){return respond(400,{error:String((e as Error)?.message||"invalid_request")})}
  const a=await frage({sb,ich,f,secret,verbrauch});
  if("fehler" in a)return respond(a.fehler!.status,{error:a.fehler!.error});
  weiter(a.arbeit!);return strom(a.strom!);
});
