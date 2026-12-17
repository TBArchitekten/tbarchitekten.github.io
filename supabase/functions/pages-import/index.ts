// TBA Office · Pages: Dateien einspielen (17.12.2026, Claude). Regeln in core.mjs.
// Ohne Anmeldung eines Mitglieds (verify_jwt = false): nur ein einmaliger Schlüssel im Kopf «x-import-token», dessen
// SHA-256 mit Ablauf in office_pages_import_schluessel steht. Die Antwort sind signierte Adressen zum Hochladen in den
// Desktop der freigegebenen Projekte; die Einträge in den Tabellen legt Claude danach selbst an. Nie Schlüssel ins Protokoll.
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {BUCKET,pruefePfade,schluesselForm,sha256Hex} from "./core.mjs";

const respond=(status:number,payload:unknown)=>new Response(JSON.stringify(payload),{status,
  headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});

Deno.serve(async req=>{
  if(req.method!=="POST")return respond(405,{error:"method_not_allowed"});
  const token=req.headers.get("x-import-token")||"";
  if(!schluesselForm(token))return respond(401,{error:"import_closed"});
  const apiUrl=Deno.env.get("SUPABASE_URL")||"";
  const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!apiUrl||!serviceKey)return respond(401,{error:"import_closed"});
  const admin=createClient(apiUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});

  const {data:schluessel,error:se}=await admin.from("office_pages_import_schluessel").select("besitzer,projekte")
    .eq("schluessel_hash",await sha256Hex(token)).gt("gueltig_bis",new Date().toISOString()).maybeSingle();
  if(se||!schluessel)return respond(401,{error:"import_closed"});

  let body:{pfade?:unknown}={};
  try{body=await req.json()}catch{return respond(400,{error:"invalid_json"})}
  const geprueft=pruefePfade(body.pfade,schluessel);
  if(geprueft.fehler)return respond(400,{error:geprueft.fehler});

  const urls=[];
  for(const pfad of geprueft.pfade){
    const {data,error}=await admin.storage.from(BUCKET).createSignedUploadUrl(pfad);
    if(error||!data?.signedUrl)return respond(502,{error:"sign_failed"});
    urls.push({pfad,url:data.signedUrl});
  }
  return respond(200,{urls});
});
