// TBA Office · Versand der Mitteilungen auf iPhone und Browser (27.11.2026, Claude, auf Wunsch von Gari; Browser seit dem
// 30.11.2026: «empieza por los avisos para todos»).
// pg_cron ruft die Funktion jede Minute, aber nur wenn eine Mitteilung fällig ist (office_push_v1). Sie prüft ihr
// eigenes Geheimnis (verify_jwt = false), holt die fälligen Mitteilungen und schickt jede an jedes angemeldete Gerät der
// Person:
//   iPhone   über APNs, mit dem Schlüssel des iPhones verschlüsselt. Apple sieht nur «TBA Office · Neue Mitteilung».
//            Konfiguration: APNS_KEY_P8 und APNS_KEY_ID in Supabase → Edge Functions → Secrets (die Push-Schlüsseldatei
//            von Apple, legt Gari selbst an). Team ID und Bundle ID der App sind öffentlich und stehen in
//            isabella_runtime_secrets (office_push_apns_team, office_push_apns_bundle); APNS_TEAM_ID und APNS_BUNDLE_ID
//            als Secrets gehen vor.
//   Browser  über Web Push (RFC 8291/8292): verschlüsselt für den Browser, der Push-Dienst trägt nur. Das Schlüsselpaar
//            des Office (VAPID) erzeugt die Funktion beim ersten Bedarf selbst und legt es in isabella_runtime_secrets
//            ab (office_push_web_vapid), nie im Repository oder im Chat.
// Ein angemeldeter Browser holt den öffentlichen Teil mit seiner eigenen Anmeldung ({aktion:"web_schluessel"}).
// Nie Token, Schlüssel, Adressen oder Texte ins Protokoll.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {connectedApp} from "../_shared/connected-app.mjs";
import {generateVapidKeys} from "npm:@mmmike/web-push@1.3.0/vapid";
import {sendPushNotification,WebPushError} from "npm:@mmmike/web-push@1.3.0/send";
import {anbieterToken,anfrage,ausgang,einordnen,endpunktErlaubt,geheimnisPasst,inhalt,jwtAusSpeicher,vapidAusSpeicher,
  versiegeln,VAPID_SUBJECT,webEinordnen,webInhalt,webTtl} from "./core.mjs";

const ORIGIN="https://tbarchitekten.github.io";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const antwort=(status:number,daten:unknown,extra:Record<string,string>={})=>new Response(JSON.stringify(daten),{status,
  headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...extra}});
const JWT_SCHLUESSEL="office_push_apns_jwt";
const VAPID_SCHLUESSEL="office_push_web_vapid";

// Das Schlüsselpaar für Web Push: aus dem Speicher oder, beim ersten Mal, neu erzeugt. Gleichzeitige erste Aufrufe
// schreiben nicht übereinander (on conflict do nothing); danach gilt, was gespeichert ist.
async function vapid(sb:any){
  const lesen=async()=>{
    const {data}=await sb.from("isabella_runtime_secrets").select("value").eq("key",VAPID_SCHLUESSEL).maybeSingle();
    return vapidAusSpeicher(data?.value);
  };
  const da=await lesen();
  if(da)return da;
  const neu=await generateVapidKeys();
  await sb.from("isabella_runtime_secrets").upsert({key:VAPID_SCHLUESSEL,
    value:JSON.stringify({publicKey:neu.publicKey,privateKey:neu.privateKey})},{onConflict:"key",ignoreDuplicates:true});
  const gespeichert=await lesen();
  if(!gespeichert)throw new Error("vapid_unavailable");
  return gespeichert;
}

// Ein Browser einer angemeldeten, aktiven Person holt den öffentlichen Schlüssel, um sich beim Push-Dienst anzumelden.
async function webSchluessel(req:Request,sb:any){
  const token=/^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization")||"")?.[1];
  if(!token)return antwort(401,{error:"authentication_required"},CORS);
  if(connectedApp(token))return antwort(403,{error:"app_not_allowed"},CORS);
  const {data:benutzer,error}=await sb.auth.getUser(token);
  const uid=benutzer?.user?.id;
  if(error||!uid)return antwort(401,{error:"unauthorized"},CORS);
  const {data:mitglied}=await sb.from("office_members").select("is_active").eq("user_id",uid).maybeSingle();
  if(!mitglied?.is_active)return antwort(403,{error:"not_a_member"},CORS);
  try{
    const v=await vapid(sb);
    return antwort(200,{public_key:v.publicKey},CORS);
  }catch(e){
    console.error("office_push_vapid_failed",e instanceof Error?e.message:"unknown");
    return antwort(503,{error:"web_push_unavailable"},CORS);
  }
}

Deno.serve(async req=>{
  const origin=req.headers.get("origin");
  if(req.method==="OPTIONS")return new Response(null,{status:!origin||origin===ORIGIN?204:403,headers:CORS});
  if(req.method!=="POST")return antwort(405,{error:"method_not_allowed"});
  let body:any={};
  try{body=await req.json()}catch{return antwort(400,{error:"invalid_json"})}
  const url=Deno.env.get("SUPABASE_URL")||"";
  const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!service)return antwort(401,{error:"unauthorized"});
  const sb=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  // Ein Browser fragt mit seiner Anmeldung, nicht mit dem Geheimnis des Versands, und nur von der Seite des Office.
  if(body?.aktion==="web_schluessel"){
    if(origin&&origin!==ORIGIN)return antwort(403,{error:"origin_forbidden"},CORS);
    return webSchluessel(req,sb);
  }
  // Das Geheimnis des Versands und die zwei öffentlichen Angaben (Team und App) stehen in der Datenbank, nie im Repo.
  const {data:werte}=await sb.from("isabella_runtime_secrets").select("key,value")
    .in("key",["office_push","office_push_apns_team","office_push_apns_bundle"]);
  const wert=(k:string)=>String((werte||[]).find((w:any)=>w.key===k)?.value||"").trim();
  if(!wert("office_push")||!geheimnisPasst(String(body?.secret||""),wert("office_push")))return antwort(401,{error:"unauthorized"});

  // iPhones: nur wenn Apple eingerichtet ist. Ohne APNs gehen die Mitteilungen trotzdem an die Browser; ein iPhone
  // wartet dann wie bei einer Störung, bis die Mitteilung abläuft.
  const p8=Deno.env.get("APNS_KEY_P8")||"",keyId=(Deno.env.get("APNS_KEY_ID")||"").trim();
  const teamId=(Deno.env.get("APNS_TEAM_ID")||"").trim()||wert("office_push_apns_team");
  const bundle=(Deno.env.get("APNS_BUNDLE_ID")||"").trim()||wert("office_push_apns_bundle");
  const apnsEingerichtet=!!(p8&&keyId&&teamId&&bundle);

  // Ein Anbieter-Token für alle Mitteilungen dieses Laufs, aus dem Speicher, solange es jung genug ist.
  let jwt="";
  if(apnsEingerichtet){
    try{
      const {data:gespeichert}=await sb.from("isabella_runtime_secrets").select("value").eq("key",JWT_SCHLUESSEL).maybeSingle();
      const alt=jwtAusSpeicher(gespeichert?.value,keyId,teamId);
      if(alt)jwt=alt;
      else{
        const neu=await anbieterToken({p8,keyId,teamId});
        jwt=neu.token;
        await sb.from("isabella_runtime_secrets").upsert({key:JWT_SCHLUESSEL,
          value:JSON.stringify({kid:keyId,iss:teamId,iat:neu.iat,token:neu.token})},{onConflict:"key"});
      }
    }catch(e){
      console.error("office_push_jwt_failed",e instanceof Error?e.message:"unknown");
      jwt="";
    }
  }
  // Das Schlüsselpaar für die Browser; fehlt es, warten die Browser wie bei einer Störung.
  let web:{publicKey:string,privateKey:string}|null=null;
  try{web=await vapid(sb)}catch(e){console.error("office_push_vapid_failed",e instanceof Error?e.message:"unknown")}

  const {data:faellig,error:holFehler}=await sb.rpc("office_push_holen",{p_limit:20});
  if(holFehler)return antwort(500,{error:"claim_failed"});
  const zaehler={verarbeitet:0,gesendet:0,wartet:0,ohne_geraet:0,abgelaufen:0,fehlgeschlagen:0};
  let tokenErneuern=false;

  for(const n of (faellig||[]) as any[]){
    zaehler.verarbeitet++;
    const ergebnisse:any[]=[];
    // iPhones (APNs)
    const {data:geraete,error:gFehler}=await sb.from("office_push_geraete")
      .select("id,apns_token,umgebung,bundle_id,schluessel").eq("user_id",n.user_id).eq("aktiv",true)
      .order("last_seen_at",{ascending:false}).limit(5);
    if(gFehler){
      ergebnisse.push({was:"spaeter",status:0,grund:"Geräte nicht lesbar"});
    }else{
      for(const g of (geraete||[]) as any[]){
        if(!apnsEingerichtet||!jwt){
          ergebnisse.push({geraet:g.id,was:"spaeter",status:0,grund:apnsEingerichtet?"Anbieter-Token":"APNs nicht eingerichtet"});
          continue;
        }
        if(g.bundle_id!==bundle){
          // Nur die eigene App bekommt Mitteilungen; ein fremdes Ziel wird abgemeldet.
          ergebnisse.push({geraet:g.id,was:"geraet_weg",status:0,grund:"FremdeApp"});
          await sb.from("office_push_geraete").update({aktiv:false,updated_at:new Date().toISOString()}).eq("id",g.id);
          continue;
        }
        try{
          const versiegelt=await versiegeln(g.schluessel,inhalt(n));
          const r=anfrage({geraet:g,jwt,nachricht:n,versiegelt});
          const res=await fetch(r.url,{method:"POST",headers:r.headers,body:r.body,signal:AbortSignal.timeout(15000)});
          let grund="";
          if(res.status!==200){try{grund=String((await res.json())?.reason||"")}catch{grund=""}}
          else await res.body?.cancel();
          const was=einordnen(res.status,grund);
          ergebnisse.push({geraet:g.id,was,status:res.status,grund:grund||undefined,apns_id:res.headers.get("apns-id")||undefined});
          if(was==="geraet_weg")
            await sb.from("office_push_geraete").update({aktiv:false,updated_at:new Date().toISOString()}).eq("id",g.id);
          if(was==="token_neu")tokenErneuern=true;
        }catch(e){
          const name=e instanceof Error?e.name:"";
          const nachricht=e instanceof Error?e.message:"";
          // Ein kaputter Schlüssel oder ein ungültiges Token ist ein Gerätefehler, das Netz ein späterer Versuch.
          const geraetFehler=nachricht==="device_key_invalid"||nachricht==="device_token_invalid"||nachricht==="unknown_environment";
          ergebnisse.push({geraet:g.id,was:geraetFehler?"fehler":"spaeter",status:0,
            grund:geraetFehler?nachricht:name==="TimeoutError"?"Zeitüberschreitung":"Netzwerk"});
        }
      }
    }
    // Browser (Web Push)
    const {data:browser,error:bFehler}=await sb.from("office_push_browser")
      .select("id,endpoint,p256dh,auth_key").eq("user_id",n.user_id).eq("aktiv",true)
      .order("last_seen_at",{ascending:false}).limit(10);
    if(bFehler){
      ergebnisse.push({was:"spaeter",status:0,grund:"Browser nicht lesbar"});
    }else{
      for(const b of (browser||[]) as any[]){
        if(!endpunktErlaubt(b.endpoint)){
          // Nur Push-Dienste der Browser; eine andere Adresse wird abgemeldet, nie angefragt.
          ergebnisse.push({browser:b.id,was:"geraet_weg",status:0,grund:"Adresse"});
          await sb.from("office_push_browser").update({aktiv:false,updated_at:new Date().toISOString()}).eq("id",b.id);
          continue;
        }
        if(!web){ergebnisse.push({browser:b.id,was:"spaeter",status:0,grund:"Schlüssel"});continue}
        try{
          const angenommen=await sendPushNotification({endpoint:String(b.endpoint),keys:{p256dh:String(b.p256dh),auth:String(b.auth_key)}},
            webInhalt(n),{publicKey:web.publicKey,privateKey:web.privateKey,subject:VAPID_SUBJECT},
            {ttl:webTtl(n.gueltig_bis),urgency:"normal",timeoutMs:15000});
          ergebnisse.push({browser:b.id,was:angenommen?"zugestellt":"geraet_weg",status:angenommen?201:410});
          if(!angenommen)
            await sb.from("office_push_browser").update({aktiv:false,updated_at:new Date().toISOString()}).eq("id",b.id);
        }catch(e){
          const status=e instanceof WebPushError?Number(e.statusCode||0):0;
          const was=webEinordnen(status);
          ergebnisse.push({browser:b.id,was,status,grund:status?undefined:"Netzwerk"});
          if(was==="geraet_weg")
            await sb.from("office_push_browser").update({aktiv:false,updated_at:new Date().toISOString()}).eq("id",b.id);
        }
      }
    }
    const a=ausgang({ergebnisse,versuche:Number(n.versuche)||1,gueltigBis:n.gueltig_bis});
    zaehler[a.status as keyof typeof zaehler]++;
    await sb.from("office_push_nachrichten").update({
      status:a.status,lease_bis:null,ergebnis:ergebnisse,
      naechster_versuch:a.naechster_versuch||n.naechster_versuch,
      gesendet_am:a.status==="gesendet"?new Date().toISOString():null
    }).eq("id",n.id).eq("status","wird_gesendet");
  }

  // Apple hat das Anbieter-Token abgelehnt: beim nächsten Versuch ein neues.
  if(tokenErneuern)await sb.from("isabella_runtime_secrets").update({value:""}).eq("key",JWT_SCHLUESSEL);
  return antwort(200,{ok:true,...zaehler});
});
