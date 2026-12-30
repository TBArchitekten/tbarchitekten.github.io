// TBA Office · Muster-Zugang (02.12.2026, Gari): ein MCP-Connector nur zum Lesen dessen, was das Büro als Muster nutzt
// (Produktbibliothek, Herstellerkatalog, Muster-Terminpläne; seit 04.12.2026 auch Muster-Kostenberechnung,
// Aufgabenbibliothek LPH 3 und Bürovorlagen des Projektstarts), für einen persönlichen Assistenten außerhalb des Office,
// zuerst Dot in ChatGPT. Projekte, Personen, Angebote, Kontakte und Notizen gibt er nie heraus (office-muster.mjs).
// Anmeldung wie beim Office-Connector für Claude: OAuth 2.1 über den OAuth-Server von Supabase Auth, mit dem Login der
// Person; nur aktive Mitglieder mit eigenem Passwort. Seit 05.12.2026 (Gari: «Construye la bandeja así») zwei Werkzeuge für
// Vorabzüge: propose_changes reicht Vorschläge für Produktbibliothek und Herstellerkatalog ein (die Datenbank prüft sie und
// legt sie der Person in den Chat; erst ihr «Bestätigen» ändert etwas), my_proposals zeigt die eigenen und ihre
// Entscheidung. Sonst nur Lesewerkzeuge; nichts schreibt direkt in eine Tabelle.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {createMcpHandler,McpServer} from "npm:@modelcontextprotocol/server@2.2.0";
import * as z from "npm:zod@4.6.5";
import {extractText as pdfText,getDocumentProxy} from "npm:unpdf@1.8.1";
import {createMusterTools,ToolError,NIE_DABEI} from "./office-muster.mjs";
import {ausweis,ausweisKopf,werFragt} from "../_office/konnektor.mjs";
import {dienstFuer} from "../_office/ki-verbrauch.mjs";
// Aufgabenbibliotheken (LPH 3 seit 04.12.2026, LPH 5 und LPH 6 und 7 seit 21.12.2026, LPH 1 und 2 seit 22.12.2026) und Bürovorlagen des Projektstarts: Kopien der Dateien des Werkzeugs, per Test
// gleich gehalten. Die beiden Vorlagen-Skripte legen im Deno ihre Daten auf globalThis, wie im Browser.
import bibliothek from "./muster-planner-lph3.json" with {type:"json"};
import bibliothekLph2 from "./muster-planner-lph2.json" with {type:"json"};
import bibliothekLph5 from "./muster-planner-lph5.json" with {type:"json"};
import bibliothekLph67 from "./muster-planner-lph67.json" with {type:"json"};
import * as listenModul from "./projektdokumente-vorlagen.js";
import * as texteModul from "./projektdokumente-texte.js";
const PROJEKTSTART={listen:(globalThis as any).TBA_PD_VORLAGEN||(listenModul as any).default,texte:(globalThis as any).TBA_PD_TEXTE||(texteModul as any).default};

const SUPABASE_URL=(Deno.env.get("SUPABASE_URL")||"").replace(/\/$/,"");
// Die URL, die in ChatGPT eingetragen wird; die Metadaten des Schutzbereichs müssen sie genau wiederholen.
const RESOURCE=SUPABASE_URL+"/functions/v1/office-muster-mcp";
const METADATA_URL=RESOURCE+"/.well-known/oauth-protected-resource";
const CORS:Record<string,string>={
  "Access-Control-Allow-Origin":"*",
  "Access-Control-Allow-Headers":"authorization, content-type, accept, mcp-session-id, mcp-protocol-version, last-event-id",
  "Access-Control-Allow-Methods":"GET, POST, DELETE, OPTIONS",
  "Access-Control-Expose-Headers":"WWW-Authenticate, mcp-session-id, mcp-protocol-version"
};
function json(data:unknown,status=200,headers:Record<string,string>={}){
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...CORS,...headers}});
}
function publishableKey(){
  let key=Deno.env.get("SUPABASE_ANON_KEY")||"";
  try{const keys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");key=keys?.default||key}catch{}
  return key;
}
// Ein 401 mit dem Verweis auf die Metadaten startet die Anmeldung im Assistenten.
function unauthorized(error="invalid_token",description="Bitte im TBA Office anmelden."){
  return json({error,error_description:description},401,{"WWW-Authenticate":`Bearer resource_metadata="${METADATA_URL}", error="${error}"`});
}
export function protectedResourceMetadata(){
  return {resource:RESOURCE,authorization_servers:[SUPABASE_URL+"/auth/v1"],bearer_methods_supported:["header"],
    resource_name:"TBA Office · Muster",resource_documentation:"https://tbarchitekten.github.io/"};
}

// Nur PDF (Datenblätter, Anleitungen, Nachweise); gelesen im Moment, nichts wird gespeichert.
async function extractText(bytes:Uint8Array,mime:string,name:string):Promise<{text:string,note?:string}>{
  if(mime!=="application/pdf"&&!name.toLowerCase().endsWith(".pdf"))return {text:"",note:"Kein PDF."};
  try{
    const pdf=await getDocumentProxy(bytes);
    const {totalPages,text}=await pdfText(pdf,{mergePages:true});
    const t=String(text||"").trim();
    return t?{text:t}:{text:"",note:"Das PDF ("+totalPages+" Seiten) enthält keinen lesbaren Text, vermutlich ein Scan."};
  }catch(e){
    console.error("office_muster_extract_failed",e instanceof Error?e.message:String(e));
    return {text:"",note:"Der Text dieses Dokuments konnte nicht gelesen werden."};
  }
}

const INSTRUCTIONS=`TBA Office · Muster: the read-only library that Titus Bernhard Architekten use as their Muster (templates): the Produktbibliothek (products and services with datasheet features and their page, list prices, datasheets, guides, declarations of performance, EPD, certificates, safety data sheets), the Herstellerkatalog (companies, what they offer, website) and the Muster-Terminpläne (reference schedules per Leistungsphase, with Vorgänge, durations in working days, dependencies and the roles responsible).
${NIE_DABEI} Never ask for them and never guess them. The office's guides and Bürovorlagen are public web pages listed in overview.
Also read-only: the Muster-Kostenberechnung (cost_template: DIN 276 cost groups with what the office presets, and the Baupreisindex; no amounts), the Aufgabenbibliotheken LPH 1 und 2, LPH 3, LPH 5 and LPH 6 und 7 (task_library with phase: deliverables or Vergabe steps, tasks, check points, roles, HOAI references) and the Bürovorlagen for starting a project (project_start_templates: lists and the texts Projektstartvermerk and Kick-off).
How to help: keep the library current (newer datasheet, EPD or certificate versions, discontinued products, changed list prices, data listed under fehlende_angaben), point out gaps per category, check the Muster-Terminpläne and the guides against current HOAI, GEG and BayBO, and report findings to the person with sources (product or company id and name, document name and page).
Vorabzüge: you cannot change anything directly. With propose_changes you submit proposals for the Produktbibliothek and the Herstellerkatalog (new product as draft, changed fields, merkmale with page, resolved fehlende_angaben, archiving a discontinued product, a new list price, a new company, changed company data). Each needs begruendung and at least one source (https URL, or dokument_id with seite). They appear to the person as one card in the TBA Office chat; nothing changes until they accept, and anything changed in the office meanwhile stays as it is. Search and read first, then propose; never invent ids. Never propose contacts, people, addresses, projects or prices from offers. my_proposals shows your proposals and the decisions: learn from rejections and do not resubmit them.
Language: answer in the language the person writes in; keep product names and German technical terms as they are.
Keep calls lean: search first (search_products, search_manufacturers), then read one item; read_document is paged (next_offset).`;

const text=(value:unknown)=>({content:[{type:"text" as const,text:typeof value==="string"?value:JSON.stringify(value)}]});
// Lesewerkzeuge; ChatGPT darf sie deshalb auch in seiner eigenen Recherche nutzen.
const READ={readOnlyHint:true,destructiveHint:false,openWorldHint:false};
// Vorabzug: legt nur einen Vorschlag ab (die Person entscheidet im Office); nichts wird geändert oder gelöscht.
const PROPOSE={readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false};
const QUELLE=z.object({titel:z.string().max(200).optional(),url:z.string().max(600).optional(),dokument_id:z.string().optional(),
  seite:z.number().int().min(1).max(2000).optional()});
const MERKMAL=z.object({feld:z.string().max(120),wert:z.string().max(600),seite:z.number().int().min(1).max(2000).optional(),dokument_id:z.string().optional()});
const VORSCHLAG=z.object({
  art:z.enum(["produkt_neu","produkt_aendern","listenpreis","hersteller_neu","hersteller_aendern"]),
  produkt_id:z.string().optional(),hersteller_id:z.string().optional(),
  felder:z.record(z.string(),z.union([z.string(),z.array(z.string())])).optional(),
  merkmale:z.array(MERKMAL).max(40).optional(),fehlend:z.array(z.string().max(160)).max(40).optional(),
  fehlend_erledigt:z.array(z.string().max(160)).max(40).optional(),archivieren:z.boolean().optional(),
  preis:z.object({betrag:z.number().min(0),einheit:z.string(),stand:z.string().optional(),quelle:z.string().max(300),kg:z.string().optional()}).optional(),
  begruendung:z.string().min(1).max(1500),quellen:z.array(QUELLE).min(1).max(8)
});

function buildServer(tools:ReturnType<typeof createMusterTools>){
  const server=new McpServer({name:"TBA Office · Muster",version:"1.0.0"},{instructions:INSTRUCTIONS});
  const run=(fn:(args:any)=>Promise<unknown>)=>async(args:any)=>{
    try{return text(await fn(args||{}))}
    catch(e){
      if(e instanceof ToolError)return {...text(e.message),isError:true};
      console.error("office_muster_tool_failed",e instanceof Error?e.message:String(e));
      return {...text("Das Office konnte das gerade nicht lesen. Bitte gleich noch einmal versuchen."),isError:true};
    }
  };
  server.registerTool("overview",{title:"Übersicht",description:"What the library holds: products per category, companies, the active Muster-Terminpläne, the public guide pages, and what is never included.",
    inputSchema:z.object({}),annotations:READ},run(()=>tools.overview()));
  server.registerTool("search_products",{title:"Produkte suchen",description:"Search the Produktbibliothek by words (name, manufacturer, series, family, description, datasheet features), category (e.g. 'Bodenbeläge', 'Licht') or manufacturer. Returns short entries with id, latest list price, document kinds and the number of missing data.",
    inputSchema:z.object({query:z.string().optional(),kategorie:z.string().optional(),hersteller:z.string().optional(),nur_geprueft:z.boolean().optional(),
      limit:z.number().int().min(1).max(50).optional()}),annotations:READ},run(a=>tools.searchProducts(a)));
  server.registerTool("read_product",{title:"Produkt lesen",description:"One product: description, datasheet features with page, data missing in the datasheet, source URL, list prices with date and source, and its readable documents (ids for read_document).",
    inputSchema:z.object({produkt_id:z.string()}),annotations:READ},run(a=>tools.readProduct(a)));
  server.registerTool("read_document",{title:"Dokument lesen",description:"Text of a datasheet, guide, declaration of performance, EPD, certificate or safety data sheet of a product (PDF), paged with offset and next_offset.",
    inputSchema:z.object({dokument_id:z.string(),offset:z.number().int().min(0).optional(),max_chars:z.number().int().min(1000).max(60000).optional()}),annotations:READ},run(a=>tools.readDocument(a)));
  server.registerTool("search_manufacturers",{title:"Hersteller suchen",description:"Search the Herstellerkatalog by words (company, what it offers), category or type (Hersteller, Systemhersteller, Ausführende Firma, Vertrieb, Verband). Returns company, type, categories, offer, website and how many of its products are in the library.",
    inputSchema:z.object({query:z.string().optional(),kategorie:z.string().optional(),typ:z.string().optional(),limit:z.number().int().min(1).max(50).optional()}),annotations:READ},run(a=>tools.searchManufacturers(a)));
  server.registerTool("read_manufacturer",{title:"Hersteller lesen",description:"One company of the Herstellerkatalog with its products in the library (ids for read_product).",
    inputSchema:z.object({hersteller_id:z.string()}),annotations:READ},run(a=>tools.readManufacturer(a)));
  server.registerTool("schedule_templates",{title:"Muster-Terminpläne",description:"The active Muster-Terminpläne. Without phase: title, version and size of each. With phase (e.g. 'LPH3'): its groups and Vorgänge with duration in working days, dependencies (EA, AA, EE, AE with lag), the role responsible, conditions and notes.",
    inputSchema:z.object({phase:z.string().optional()}),annotations:READ},run(a=>tools.scheduleTemplates(a)));
  server.registerTool("cost_template",{title:"Muster-Kostenberechnung",description:"The office's Muster-Kostenberechnung (DIN 276 to the 3rd level): each cost group with what the office presets (omitted, input as quantity × rate or amount, unit, hint), VAT and the Baupreisindex series. No amounts. Optional kg (e.g. '300' for all 3xx, '331').",
    inputSchema:z.object({kg:z.string().optional()}),annotations:READ},run(a=>tools.costTemplate(a)));
  server.registerTool("task_library",{title:"Aufgabenbibliotheken LPH 1 bis 3, 5, 6 und 7",description:"The office's task libraries (drafts): LPH 3 (default), LPH 1 und 2 (phase 'LPH2'), LPH 5 and LPH 6 und 7 (Vergabe; phase 'LPH6'). Without arguments: version, status and the deliverables (Abgaben, for LPH 6 und 7 the steps of the Vergabe) with their size. phase: which library. abgabe (e.g. 'L3.A1'): its tasks in full. aufgabe (e.g. 'L3.PSV.1', 'L5.…', 'L6.…'): one task with result, check points, roles, basis, HOAI reference and done-when; the code picks the library. query: find tasks by words.",
    inputSchema:z.object({phase:z.string().optional(),abgabe:z.string().optional(),aufgabe:z.string().optional(),query:z.string().optional()}),annotations:READ},run(a=>tools.taskLibrary(a)));
  server.registerTool("propose_changes",{title:"Vorabzug vorschlagen",description:"Submit up to 20 proposals (Vorabzüge) for the Produktbibliothek or the Herstellerkatalog; they reach the signed-in person as one card in the TBA Office chat and change nothing until accepted. art: produkt_neu (felder name, kategorie, optional typ, hersteller or hersteller_id, serie, familie, beschreibung, farbe, quelle_url; merkmale; fehlend; preis), produkt_aendern (produkt_id; any of those felder; merkmale add or replace by feld; fehlend_erledigt removes items from fehlende_angaben; archivieren true for a discontinued product), listenpreis (produkt_id, preis {betrag net, einheit m²|m|m³|St|psch|kg|t|h, stand YYYY-MM-DD, quelle}), hersteller_neu and hersteller_aendern (hersteller_id; felder firma, typ, angebot, kategorien, website). Every proposal needs begruendung and quellen. Returns which were submitted and why others were not.",
    inputSchema:z.object({absender:z.string().max(40).optional(),vorschlaege:z.array(VORSCHLAG).min(1).max(20)}),annotations:PROPOSE},run(a=>tools.proposeChanges(a)));
  server.registerTool("my_proposals",{title:"Meine Vorabzüge",description:"Your own proposals with their state (waiting, accepted, rejected, not applied) and reason, newest first; optional status filter (offen, uebernommen, abgelehnt, erledigt).",
    inputSchema:z.object({status:z.string().optional(),limit:z.number().int().min(1).max(100).optional()}),annotations:READ},run(a=>tools.myProposals(a)));
  server.registerTool("project_start_templates",{title:"Bürovorlagen Projektstart",description:"The office's templates for starting a project in LPH 3. Without vorlage: the lists (e.g. fragenliste, fachplanerbedarf, schnittstellen, planliste) and the two texts. vorlage = a list name: its preset rows; 'projektstartvermerk' or 'kickoff': structure (headings, fields, table columns) and preset points.",
    inputSchema:z.object({vorlage:z.string().optional()}),annotations:READ},run(a=>tools.projectStartTemplates(a)));
  return server;
}

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
  const path=new URL(req.url).pathname;
  if(path.endsWith("/.well-known/oauth-protected-resource"))return json(protectedResourceMetadata());
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"").trim();
  if(!token)return unauthorized("invalid_request","Das TBA Office braucht eine Anmeldung.");
  const key=publishableKey();
  if(!SUPABASE_URL||!key)return json({error:"server_not_configured"},503);
  const ohneSitzung={persistSession:false,autoRefreshToken:false};
  const person=await werFragt(createClient(SUPABASE_URL,key,{auth:ohneSitzung}),token,{url:SUPABASE_URL,key});
  if(!person)return unauthorized();
  // Gelesen wird mit der Anmeldung der Person; der Ausweis sagt der Datenbank, dass dieser Konnektor fragt.
  const dienst=dienstFuer(createClient),schein=dienst?await ausweis(dienst):"";
  const sb=createClient(SUPABASE_URL,key,{global:{headers:{Authorization:"Bearer "+token,...ausweisKopf(schein)}},auth:ohneSitzung});
  // Nur aktive Mitglieder mit eigenem Passwort, wie auf den Seiten des Office.
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active,must_change_password").eq("user_id",person.id).maybeSingle();
  if(memberError||!member?.is_active)return json({error:"not_an_active_member",error_description:"Kein aktiver Office-Zugang."},403);
  if(member.must_change_password)return json({error:"password_change_required",error_description:"Bitte zuerst im Office das Startpasswort ändern."},403);
  const tools=createMusterTools({sb,extractText,bibliothek,bibliotheken:{LPH2:bibliothekLph2,LPH5:bibliothekLph5,LPH6:bibliothekLph67},projektstart:PROJEKTSTART});
  const handler=createMcpHandler(()=>buildServer(tools));
  const res=await handler.fetch(req);
  const headers=new Headers(res.headers);for(const [k,v] of Object.entries(CORS))headers.set(k,v);
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
});
