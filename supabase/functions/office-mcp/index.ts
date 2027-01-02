// TBA Office connector: a remote MCP server that lets Claude work inside TBA Office with the
// employee's own login (decision of Gari, 07.11.2026: Office gets the Claude connector, like Window,
// and it may read everything the employee can read, documents included).
// Auth: OAuth 2.1 through Supabase Auth's OAuth server of the TBA Office project. The access token
// is a Supabase JWT of the employee, so every query runs under the office's Row Level Security.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "npm:@supabase/supabase-js@2.57.0";
import {createMcpHandler,McpServer} from "npm:@modelcontextprotocol/server@2.2.0";
import * as z from "npm:zod@4.6.5";
import {extractText as pdfText,getDocumentProxy} from "npm:unpdf@1.8.1";
import mammoth from "npm:mammoth@1.12.3";
import * as XLSX from "npm:xlsx@0.18.5";
import {Buffer} from "node:buffer";
import {createOfficeTools,ToolError} from "./office-tools.mjs";
import {createOfficeAkteTools} from "./office-akte.mjs";
import {createOfficeWissenTools} from "./office-wissen.mjs";
import {createOfficeProdukteTools,DOKUMENTARTEN,EINHEITEN,KATEGORIEN,PREISARTEN} from "./office-produkte.mjs";
import {createOfficeNotizbuchTools,TEXTARTEN} from "./office-notizbuch.mjs";
import "../_office/vorschriften-themen.js";
import "../_office/vorschriften-verweis.js";
import "../_office/vorschriften-laender.js";
import "../_office/vorschriften-kern.js";
import "../_office/vorschriften-werte.js";
import "../_office/vorschriften-pruefen.js";
import "../_office/baurecht-kern.js";
import {vorschriftenLesen} from "../_office/vorschriften-lesen.mjs";
import {nachfragen} from "../_office/urteile.mjs";
import {werFragt} from "../_office/konnektor.mjs";

const SUPABASE_URL=(Deno.env.get("SUPABASE_URL")||"").replace(/\/$/,"");
// The public URL pasted into Claude; the protected-resource metadata must repeat it exactly.
const RESOURCE=SUPABASE_URL+"/functions/v1/office-mcp";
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
// A 401 with a resource_metadata pointer is what starts Claude's sign-in flow.
function unauthorized(error="invalid_token",description="Bitte im TBA Office anmelden."){
  return json({error,error_description:description},401,{"WWW-Authenticate":`Bearer resource_metadata="${METADATA_URL}", error="${error}"`});
}
export function protectedResourceMetadata(){
  return {resource:RESOURCE,authorization_servers:[SUPABASE_URL+"/auth/v1"],bearer_methods_supported:["header"],
    resource_name:"TBA Office",resource_documentation:"https://tbarchitekten.github.io/"};
}

// Text from PDF, Word and Excel files on the project desktops (read on demand, nothing is stored).
async function extractText(bytes:Uint8Array,mime:string,name:string):Promise<{text:string,note?:string,pages?:number}>{
  const lower=name.toLowerCase();
  try{
    if(mime==="application/pdf"||lower.endsWith(".pdf")){
      const pdf=await getDocumentProxy(bytes);
      const {totalPages,text}=await pdfText(pdf,{mergePages:true});
      const t=String(text||"").trim();
      return t?{text:t,pages:totalPages}:{text:"",pages:totalPages,note:"Das PDF ("+totalPages+" Seiten) enthält keinen lesbaren Text, vermutlich ein Scan oder Plan."};
    }
    if(mime.includes("wordprocessingml")||lower.endsWith(".docx")){
      const r=await mammoth.extractRawText({buffer:Buffer.from(bytes)});
      return {text:String(r.value||"").trim()};
    }
    if(mime.includes("spreadsheetml")||mime.includes("ms-excel")||/\.(xlsx|xlsm|xls)$/.test(lower)){
      const wb=XLSX.read(bytes,{type:"array"});
      const parts=wb.SheetNames.slice(0,20).map((sheet:string)=>"## "+sheet+"\n"+XLSX.utils.sheet_to_csv(wb.Sheets[sheet]));
      return {text:parts.join("\n\n").trim()};
    }
  }catch(e){
    console.error("office_extract_failed",e instanceof Error?e.message:String(e));
    return {text:"",note:"Der Text dieser Datei konnte nicht gelesen werden."};
  }
  return {text:"",note:"Aus diesem Dateityp liest der Connector keinen Text ("+(mime||lower.split(".").pop()||"unbekannt")+")."};
}

const INSTRUCTIONS=`TBA Office is the shared workspace of Titus Bernhard Architekten: projects with their team, Planner tasks, Terminpläne (their milestones are the Fristen), project desktops with documents, and each employee's personal tasks and calendar.
Language: answer in the language the person writes in (in the office, normally German). Everything written into the Office must be German.
Visibility: project tasks, Terminpläne and project documents are shared among active members; personal tasks, the calendar and «Mein Notizbuch» (what the person reads, marks and thinks) are private to the signed-in person: nothing from them goes into a project, a task, a page or a message unless the person asks.
How to work:
- Start: overview (today, overdue, Fristen) or project_context for one project. For Projektakte open_project or open_topic requires explicit project-team membership.
- Before stating anything about documents: search_files, then read_file. Cite file names. Never invent files, dates or decisions.
- Building law: never from memory. search_vorschriften gives the rules of a topic for the project's Land and Gebäudeklasse, read_vorschrift the official wording; cite article, paragraph and version (Art. 33 Abs. 2 BayBO, Fassung ab 01.05.2026; Nr. 4.1.3 M-LAR). Guidelines and Technische Baubestimmungen are there too: say what the field «gilt» says about the Land; a Muster applies in no Land. Bebauungsplan and Satzungen are project files (search_files); of DIN standards only the name. Court decisions: search_rechtsprechung (Bavarian administrative courts, BVerwG, BGH, live from the official databases); cite court, date and file number with the link, never one from memory.
- create_task / update_task change real tasks: do it when asked; otherwise propose. A task with a project is visible to the project team.
Projektwissen (the shared knowledge pool of each project; the whole project team reads it in Work → Wissen; you write and maintain it, nobody in the team has to organise anything):
- When the person says "pásalo al Office", "Ins Office übernehmen", "guárdalo en el proyecto" or similar (any time, also several times in one chat): (1) open_project to see the pages, open contributions and decisions; (2) share_knowledge with the knowledge of the chat in German: findings, figures with units, products, prices, sources, decisions, open questions; complete enough for a colleague who was not in the chat, not a summary of the conversation; if this chat was already shared, share only what is new or changed since then (title it as a continuation, same quelle), never the whole chat again; (3) integrate it: read_page for each affected page, then write_page with the whole page rewritten as the current state (keep what still holds, replace what is outdated, name unresolved contradictions, cite origins, link related pages with [[Titel]]), passing quellen:[beitrag_id] and basis:stand; a new page only if nothing fits; merge pages that belong together (zusammenfuehren); (4) decisions bind the project (what is planned or built, scope, costs, dates, the client's specifications), never the team's working rules (how we deal with manufacturers, how e-mails or documents are worded: those belong on the page). What the client (Bauherrschaft) decides is decided in one place, the Entscheidungsliste: propose it there with propose_decision (thema, frage, optionen, fundstelle such as «Projektwissen · Seite „Bäder“»), never with record_decision, even when a source says the client already decided (then say so in warum; the project lead enters the decision in the list); record_decision only for what the project lead decides about the office's own planning, beschlossen only if the lead decided it explicitly; (5) tell the person in 3–5 lines which pages were created or changed, which decisions were proposed (and where) and any contradictions.
- Follow the office rules returned as regeln (German, the office guideline "Was darf ins TBA Office?"): never salaries or other personnel data, ID or bank data, health data, passwords, full texts of standards (DIN), or anything a client wants kept on paper. Leave such things out and say so.
- Open contributions (offene_beitraege: notes and corrections from colleagues) are integrated the same way whenever you work on the project; mention them to the person.
- On request ("pflege el conocimiento", "Wissen pflegen"): read the pages, merge duplicates, update stale statements, resolve or name contradictions, integrate open contributions; then report what changed.
- Nothing is deleted: every earlier version of a page stays in its history; a decision is replaced by a newer one, never removed.
- Decisions are made in the Entscheidungsliste. What is «entschieden» there is in the decisions as beschlossen by itself (aus: «Entscheidungsliste …»); cite it on pages as (Entscheidungsliste E-03), never record it again and never replace it.
Produktbibliothek (products, data sheets, prices and makers of the whole office):
- When the person hands over products to keep (a package with a table, data sheets and photos, or what was researched in the chat): read every data sheet yourself, then add_products, PUT the files to the addresses it returns, then add_product_files. Everything enters as «Entwurf»: a person checks it in the Office; never call it checked.
- Only what the sources say, in German, each Merkmal with its page. Prices are net euros with their source and date: convert a gross German price (divide by 1.19) and say so in kommentar; a price in another currency, or one that names neither net nor gross, is no price: say it in fehlend. A shop is not the maker: its price is a «Händlerpreis» (kommentar), its contact goes into the maker's ansprechpartner as «Vertrieb in Deutschland: …». If a source names only the brand and the model is your choice, say so in the maker's notiz, with the link to the source.
- Heizkörper use these Merkmale names, so the Office can compute the output for a heat pump: «Wärmeleistung 75/65/20 °C», «Wärmeleistung 55/45/20 °C», «Heizkörperexponent»; the size stands in the value («587 W (1800 × 500 mm)»).
- Diagnostics are private to the signed-in account and omit message contents. Never infer colleague access from an admin role.\n- Keep tool calls lean: read_file is paged (next_offset).`;

const text=(value:unknown)=>({content:[{type:"text" as const,text:typeof value==="string"?value:JSON.stringify(value)}]});
const READ={readOnlyHint:true,destructiveHint:false,openWorldHint:false};
const WRITE={readOnlyHint:false,destructiveHint:false,openWorldHint:false};

function buildServer(tools:ReturnType<typeof createOfficeTools>,akte:ReturnType<typeof createOfficeAkteTools>,wissen:ReturnType<typeof createOfficeWissenTools>,produkte:ReturnType<typeof createOfficeProdukteTools>,notizbuch:ReturnType<typeof createOfficeNotizbuchTools>,recht:(a:any)=>Promise<unknown>,urteile:(a:any)=>Promise<unknown>){
  const server=new McpServer({name:"TBA Office",version:"1.0.0"},{instructions:INSTRUCTIONS});
  const run=(fn:(args:any)=>Promise<unknown>)=>async(args:any)=>{
    try{return text(await fn(args||{}))}
    catch(e){
      if(e instanceof ToolError)return {...text(e.message),isError:true};
      console.error("office_tool_failed",e instanceof Error?e.message:String(e));
      return {...text("Das Office konnte das gerade nicht erledigen. Bitte gleich noch einmal versuchen."),isError:true};
    }
  };
  server.registerTool("overview",{title:"Heute",description:"Today in TBA Office for the signed-in employee: tasks due today or overdue (incl. multi-day tasks in progress; mine:true marks own or assigned ones), own events today and tomorrow, Fristen of the next 3 weeks from the Terminpläne, active projects.",
    inputSchema:z.object({}),annotations:READ},run(()=>tools.overview()));
  server.registerTool("list_projects",{title:"Projekte",description:"Active office projects (number, name, id).",inputSchema:z.object({}),annotations:READ},run(()=>tools.listProjects()));
  server.registerTool("project_context",{title:"Projekt öffnen",description:"One project: team, Planner buckets, open tasks, Fristen (Terminplan milestones, next 120 days), desktop folders and files with ids for read_file. Call this first in a project conversation.",
    inputSchema:z.object({project:z.string().describe("Project name, number or id, e.g. 'Haus am Hang' or '2701'")}),annotations:READ},run(a=>tools.projectContext(a)));
  server.registerTool("list_deadlines",{title:"Fristen",description:"Upcoming Fristen: milestones of the active Terminpläne, optionally for one project, for the next N days (default 60).",
    inputSchema:z.object({project:z.string().optional(),days:z.number().int().min(1).max(366).optional()}),annotations:READ},run(a=>tools.deadlines(a)));
  server.registerTool("search_files",{title:"Dokumente suchen",description:"Search the project desktops by file and folder name (German names are common, e.g. 'Statik', 'Protokoll', 'Bauantrag'). Returns file ids for read_file.",
    inputSchema:z.object({query:z.string(),project:z.string().optional(),limit:z.number().int().min(1).max(50).optional()}),annotations:READ},run(a=>tools.searchFiles(a)));
  server.registerTool("read_file",{title:"Dokument lesen",description:"Read the text of one desktop file (PDF, Word, Excel, e-mail, text; plans, photos, scans, large PDFs and IFC models through their stored reading). Paged: pass next_offset as offset to continue.",
    inputSchema:z.object({file_id:z.string(),offset:z.number().int().min(0).optional(),max_chars:z.number().int().min(1000).max(60000).optional()}),annotations:READ},run(a=>tools.readFile(a)));
  server.registerTool("list_tasks",{title:"Aufgaben",description:"Office tasks visible to the employee (shared project tasks and own personal tasks). range: 'today' (incl. overdue and multi-day tasks in progress), 'week', 'open', 'done_recent'. For another day such as tomorrow pass day:'YYYY-MM-DD' (also includes tasks still open from before, overdue:true). mine:true keeps only own or assigned tasks. Optional project and title filter.",
    inputSchema:z.object({range:z.enum(["today","week","open","done_recent"]).optional(),day:z.string().optional(),project:z.string().optional(),query:z.string().optional(),mine:z.boolean().optional(),limit:z.number().int().min(1).max(200).optional()}),annotations:READ},run(a=>tools.listTasks(a)));
  server.registerTool("list_events",{title:"Kalender",description:"The employee's own calendar between from and to (YYYY-MM-DD, Europe/Berlin), at most 120 days. Defaults to the next 7 days.",
    inputSchema:z.object({from:z.string().optional(),to:z.string().optional()}),annotations:READ},run(a=>tools.listEvents(a)));
  server.registerTool("create_task",{title:"Aufgabe anlegen",description:"Create a task (title in German). With a project it lands in that project's Planner for the team; without one it is a personal task. Dates YYYY-MM-DD; start_date makes it a multi-day task.",
    inputSchema:z.object({title:z.string(),project:z.string().optional(),due_date:z.string().optional(),start_date:z.string().optional(),notes:z.string().optional()}),annotations:WRITE},run(a=>tools.createTask(a)));
  server.registerTool("update_task",{title:"Aufgabe ändern",description:"Change a task's title, dates or notes, or mark it done/undone. Pass only fields to change; null clears a date. Allowed for the creator, assignees and the project team.",
    inputSchema:z.object({task_id:z.string(),title:z.string().optional(),due_date:z.string().nullable().optional(),start_date:z.string().nullable().optional(),notes:z.string().optional(),done:z.boolean().optional()}),annotations:WRITE},run(a=>tools.updateTask(a)));
  server.registerTool("open_project",{title:"Projekt öffnen (Akte und Projektwissen)",description:"Open a project assigned to the signed-in employee: the Projektakte (entries with proposed/confirmed status and sources) and the Projektwissen: its pages (titel, kurz, stand), decisions (beschlossen, vorgeschlagen with ids), open contributions waiting to be integrated, what changed recently, and the Entscheidungsliste (rows E-01 … with thema, frage, status, and open proposals). Call it first when working on a project's knowledge.",
    inputSchema:z.object({project:z.string()}),annotations:READ},run(async a=>({...await akte.openProject(a),projektwissen:await wissen.uebersicht(a)})));
  server.registerTool("open_topic",{title:"Themenblatt öffnen",description:"Read one topic from a project assigned to the signed-in employee; ambiguous matches return candidates rather than a guess.",
    inputSchema:z.object({project:z.string(),topic:z.string()}),annotations:READ},run(a=>akte.openTopic(a)));
  server.registerTool("search_akte",{title:"Projektquellen durchsuchen",description:"Read project claims and source passages with provenance and page/sheet locators; project membership mandatory.",
    inputSchema:z.object({project:z.string(),query:z.string(),limit:z.number().int().min(1).max(25).optional()}),annotations:READ},run(a=>akte.searchAkte(a)));
  server.registerTool("share_knowledge",{title:"Ins Projektwissen teilen",description:"Share what was worked out in this chat with the project (\"pásalo al Office\"): stores it unchanged as a contribution with its origin, visible to the project team. Can be used several times in one chat: after the first time, share only what is new or changed since the last share. Write German and complete: findings, figures with units, products and prices, sources, decisions, open questions. Returns beitrag_id, the current pages and the office rules (regeln); then integrate it with read_page and write_page.",
    inputSchema:z.object({project:z.string(),titel:z.string().describe("Short German title of the contribution, e.g. 'Recherche Bodenbeläge Flure'"),
      inhalt:z.string().describe("The knowledge from the chat, German Markdown"),quelle:z.string().optional().describe("Origin, e.g. the chat title and date"),
      art:z.enum(["chat","notiz","korrektur","thread"]).optional(),seite:z.string().optional().describe("Page a correction refers to")}),annotations:WRITE},run(a=>wissen.teilen(a)));
  server.registerTool("read_page",{title:"Wissensseite lesen",description:"Read one page of the Projektwissen: full Markdown text, stand (pass it as basis to write_page), sources, open notes from colleagues, pages it links to and pages linking here. Unknown titles return suggestions; merged pages lead to the page they went into.",
    inputSchema:z.object({project:z.string(),titel:z.string()}),annotations:READ},run(a=>wissen.seiteLesen(a)));
  server.registerTool("write_page",{title:"Wissensseite schreiben",description:"Create a page or rewrite it as its current state (German Markdown; first where the matter stands, then details, then open questions; cite origins; link pages with [[Titel]]; name unresolved contradictions). Pass quellen (beitrag ids integrated) and basis (stand from read_page) so nothing a colleague wrote meanwhile is overwritten; the previous version stays in the history. zusammenfuehren: titles of pages merged into this one.",
    inputSchema:z.object({project:z.string(),titel:z.string(),inhalt:z.string().describe("The whole page, German Markdown"),kurz:z.string().optional().describe("One sentence for the overview"),
      quellen:z.array(z.string()).optional(),basis:z.string().optional(),grund:z.string().optional().describe("Why it changed, e.g. 'Recherche Bodenbeläge eingearbeitet'"),
      zusammenfuehren:z.array(z.string()).optional()}),annotations:WRITE},run(a=>wissen.seiteSchreiben(a)));
  server.registerTool("record_decision",{title:"Entscheidung festhalten",description:"Record a decision of the project lead about the office's own planning: what, when (datum YYYY-MM-DD), origin. What the client (Bauherrschaft) decides or has decided never goes here: propose it in the Entscheidungsliste with propose_decision. Team working rules go on the page instead. beschlossen:true only if the project lead decided it explicitly; it becomes binding only for the project lead, otherwise it stays proposed until the lead confirms it in the office. ersetzt: id of the decision it replaces. Duplicates are not created. Decisions decided in the project's Entscheidungsliste appear by themselves as beschlossen (aus: «Entscheidungsliste E-03»): never record them again and never replace them; they change only in the list.",
    inputSchema:z.object({project:z.string(),titel:z.string(),details:z.string().optional(),datum:z.string().optional(),quelle:z.string().optional(),
      beitrag_id:z.string().optional(),seite:z.string().optional(),beschlossen:z.boolean().optional(),ersetzt:z.string().optional()}),annotations:WRITE},run(a=>wissen.entscheidung(a)));
  server.registerTool("propose_decision",{title:"Entscheidung vorschlagen (Entscheidungsliste)",description:"Propose a decision the client (Bauherrschaft) has to make, or has made according to a source, as a new row of the project's Entscheidungsliste: shown there in blue with its Fundstelle until the project lead takes it over, completes it and enters the decision in the list (decisions are made in one place). Never a decision itself. German: thema (short), frage (the question to the client), optionen (the variants, at most 8), empfehlung (letter of the recommended option, only if the office recommends one), begruendung (why that recommendation), festliegt (what is fixed afterwards), bis (YYYY-MM-DD, by when it must be decided), fundstelle (where it comes from, e.g. «Projektwissen · Seite „Bäder“» or «Protokoll Jour fixe vom 03.12.2026, TOP 4»), warum (one or two sentences for the project lead, e.g. that the protocol says the client already chose B). If the same question is already in the list, nothing new is created and the row is named. wissen_entscheidung: the id of a proposed decision of the Projektwissen that belongs to the client; it moves into the list and leaves the Wissen.",
    inputSchema:z.object({project:z.string(),thema:z.string().optional(),frage:z.string().optional(),optionen:z.array(z.string()).optional(),
      empfehlung:z.string().optional(),begruendung:z.string().optional(),festliegt:z.string().optional(),bis:z.string().optional(),anlass:z.string().optional(),
      fundstelle:z.string(),warum:z.string().optional(),quelle:z.string().optional(),wissen_entscheidung:z.string().optional()}),annotations:WRITE},run(a=>wissen.entscheidungVorschlagen(a)));
  server.registerTool("search_knowledge",{title:"Projektwissen durchsuchen",description:"Search pages, decisions and contributions of a project's Projektwissen for a word or phrase; returns passages.",
    inputSchema:z.object({project:z.string(),query:z.string(),limit:z.number().int().min(1).max(30).optional()}),annotations:READ},run(a=>wissen.suchen(a)));
  server.registerTool("read_contribution",{title:"Beitrag lesen",description:"Read one contribution of the Projektwissen unchanged (the source of pages), paged like read_file.",
    inputSchema:z.object({project:z.string(),beitrag_id:z.string(),offset:z.number().int().min(0).optional(),max_chars:z.number().int().min(1000).max(60000).optional()}),annotations:READ},run(a=>wissen.beitragLesen(a)));
  // Produktbibliothek (30.12.2026): Produkte aus einem Chat aufnehmen; alles kommt als «Entwurf», geprüft wird im Office.
  server.registerTool("search_products",{title:"Produktbibliothek durchsuchen",description:"Search the office's product library (name, maker, series, properties). Up to three hits come with properties, net prices and documents; more come as a list.",
    inputSchema:z.object({query:z.string().max(200).optional(),kategorie:z.enum(KATEGORIEN as unknown as [string,...string[]]).optional(),limit:z.number().int().min(1).max(50).optional(),
      bilder:z.union([z.boolean(),z.enum(["true","false"])]).optional().describe("true: with the address of each product's picture (valid for one hour), to look at it or compare")}),annotations:READ},run(a=>produkte.searchProducts(a)));
  server.registerTool("add_products",{title:"Produkte in die Bibliothek aufnehmen",description:"Add products and their makers to the office's product library as «Entwurf» (up to 20 products a call). An entry with the same name and maker is only completed, never overwritten; calling twice adds nothing twice. What someone in the office has archived is not added again (stand «im Archiv»): tell the person. Texts in German; prices net in euros. The first file with art 'bild' is the picture shown in the library: a photo of the product itself, never a drawing or a page of its data sheet. Pass the fields, or the same object as JSON in text. Returns the entries with links and, per file, an address: PUT the file there (Content-Type = mime), then call add_product_files once, without arguments.",
    inputSchema:z.object({
      text:z.string().max(400000).optional().describe("Instead of the fields: {\"hersteller\":[…],\"produkte\":[…]} as JSON text"),
      hersteller:z.array(z.object({firma:z.string(),website:z.string().optional().describe("https, the maker's own site"),adresse:z.string().optional(),telefon:z.string().optional(),email:z.string().optional(),
        ansprechpartner:z.string().optional().describe("Contact, e.g. 'Vertrieb in Deutschland: Firma, Adresse, Tel. +49 …, name@firma.de'"),notiz:z.string().optional()})).max(40).optional(),
      produkte:z.array(z.object({name:z.string(),hersteller:z.string().optional(),kategorie:z.enum(KATEGORIEN as unknown as [string,...string[]]),serie:z.string().optional(),
        familie:z.string().optional().describe("Kind of work in a cost estimate, e.g. 'Feinsteinzeug, Dünnbett'"),beschreibung:z.string().optional().describe("One German sentence"),farbe:z.string().optional().describe("#rrggbb"),
        quelle_url:z.string().optional().describe("https, the maker's product page"),
        merkmale:z.array(z.object({feld:z.string(),wert:z.string(),seite:z.number().int().optional(),datei:z.string().optional().describe("Name of the file it stands in")})).max(40).optional(),
        fehlend:z.array(z.string()).max(20).optional().describe("What planning needs and the sources do not say"),
        preise:z.array(z.object({betrag:z.number().describe("Net, euros"),einheit:z.enum([...EINHEITEN,"m2","m3"] as unknown as [string,...string[]]),stand:z.string().optional().describe("YYYY-MM-DD"),quelle:z.string().optional(),
          kommentar:z.string().optional(),datei:z.string().optional(),seite:z.number().int().optional(),art:z.enum(PREISARTEN as unknown as [string,...string[]]).optional()})).max(10).optional(),
        dateien:z.array(z.object({name:z.string(),art:z.enum(DOKUMENTARTEN as unknown as [string,...string[]]),mime:z.enum(["application/pdf","image/jpeg","image/png","image/webp"]),bytes:z.number().int(),
          seiten:z.number().int().optional(),gelesen:z.boolean().optional().describe("true if you read it")})).max(12).optional()})).max(20).optional()}),annotations:WRITE},run(a=>produkte.addProducts(a)));
  server.registerTool("add_product_files",{title:"Dateien der Produkte eintragen",description:"After the files of add_products have been uploaded: records everything that has arrived, so data sheets and photos appear with their products. No arguments: the Office remembers which files it expects. Names the files that have not arrived.",
    inputSchema:z.object({}),annotations:WRITE},run(()=>produkte.addProductFiles()));
  // Mein Notizbuch (02.01.2027): lesen, markieren, denken; alles außer den Texten gehört der Person allein.
  server.registerTool("search_notebook",{title:"Im eigenen Notizbuch nachschlagen",description:"The signed-in person's own «Mein Notizbuch» in TBA Office: what they marked and commented while reading (markiert), their own thoughts (gedanken), the photos, paper pages and sketches they collected, with what is to be seen and written on them (bilder), links, the themes their things are gathered in (themen; with a query also what lies in them), their conversations with Sofia, the assistant there (gespraeche), and the texts on architecture the whole office can read (im_wortlaut: passages that contain the words; texte). Without query: the newest entries, the themes and the list of texts. Use it when the person speaks about what they read, marked, collected, noted or think, or asks what there is to read; not on your own in project work. Private: nothing of it goes into a project, a task, a page or a message unless they ask. Quote exactly and give the link; marked does not mean agreed, a collected photo is not a wish to build it, zu_sehen is an AI's description and not their words, and never attribute a thought they did not write or say.",
    inputSchema:z.object({query:z.string().max(200).optional().describe("One or a few words that must appear: in any of the languages a text exists in; pictures are found in German, Spanish and English"),limit:z.number().int().min(1).max(40).optional()}),annotations:READ},run(a=>notizbuch.search(a)));
  server.registerTool("read_notebook_text",{title:"Einen Text lesen",description:"One text of «Mein Notizbuch» with numbered paragraphs, and what the person marked in it. text: id, title, or author and title. Paged: pass weiter_ab_absatz as from_paragraph. Talk about a text only from its wording, and name the paragraph ([14] is «Absatz 14»). Some texts exist in several languages (sprachen); paragraph 14 is the same one in all of them. A text with von_der_ki_geschrieben is an interpretation by AI, not the author's own words.",
    inputSchema:z.object({text:z.string().max(300),sprache:z.string().regex(/^[a-z]{2}$/).optional().describe("de, es, en …; default: the language the person reads in"),from_paragraph:z.number().int().min(1).optional(),max_chars:z.number().int().min(1000).max(60000).optional()}),annotations:READ},run(a=>notizbuch.readText(a)));
  server.registerTool("add_notebook_thought",{title:"Einen Gedanken notieren",description:"Keep a thought, a sentence, an observation or a link in the person's own Notizbuch, when they ask for it («apunta en mi libreta», «schreib das in mein Notizbuch»). Their words and their language, not summarised and not improved; a link goes in with at most a few words of theirs. Only they see it.",
    inputSchema:z.object({gedanke:z.string().max(40000)}),annotations:WRITE},run(a=>notizbuch.addThought(a)));
  server.registerTool("add_notebook_text",{title:"Einen Text zum Lesen hinzufügen",description:"Add a text to read in «Mein Notizbuch», complete and unchanged. fuer 'buero' (everyone in the office reads it) only for texts free of rights (the author has been dead for more than 70 years; a translation has an author too), written in the office, with the rights holder's permission, or an introduction in your own words; everything else is 'mich' (only this person). quelle says where the text comes from; without checking the wording against the source do not add an original. Plain text: an empty line separates paragraphs, ## a heading, > a quotation, *italic*. kurz: one German sentence on what it is about. warum: only if the person says why colleagues should read it, in their words; it appears with their name. A text that is already there is not added again; languages it lacks are. Readings in several languages: fassungen, each with exactly the same paragraphs and headings in the same order as text.",
    inputSchema:z.object({titel:z.string().max(300),autor:z.string().max(200).optional(),jahr:z.string().max(40).optional(),text:z.string().max(3000000),art:z.enum(TEXTARTEN as unknown as [string,...string[]]).optional().describe("original (default), einfuehrung (about a text or an author), eigen (written by the person or the office)"),
      fuer:z.enum(["mich","buero"]).optional().describe("Default 'mich'"),kurz:z.string().max(600).optional(),warum:z.string().max(1000).optional(),quelle:z.string().max(1000).optional().describe("Publication, year, edition used"),quelle_url:z.string().max(2000).optional(),
      sprache:z.string().regex(/^[a-z]{2}$/).optional().describe("Language of text; recognised if omitted"),von_ki:z.boolean().optional().describe("true for everything you wrote yourself, such as a reading of an author from the sources; the page says so. Then name the sources with links in a last section"),
      fassungen:z.array(z.object({sprache:z.string().regex(/^[a-z]{2}$/),titel:z.string().max(300),kurz:z.string().max(600).optional(),warum:z.string().max(1000).optional(),text:z.string().max(3000000)})).max(6).optional()}),annotations:WRITE},run(a=>notizbuch.addText(a)));
  // Vorschriften (25.12.2026): dieselben geprüften Sätze und derselbe Wortlaut wie auf der Seite, damit niemand das Baurecht aus dem Gedächtnis zitiert.
  server.registerTool("search_vorschriften",{title:"Baurecht nach Themen",description:"German building law for the design, by topic: one sentence per rule, checked against the wording in force, with its citation (Bund, Bavaria with its Technische Baubestimmungen and the guidelines on pipes, ventilation, timber, industrial buildings, high-rises and fire brigade access, Landesbauordnung of Baden-Württemberg, VOB/A, VOB/B, DSGVO; compared with the official source every night or once a week). For the other Länder it gives the paragraphs on that topic in their official wording (paragrafen), with checked figures (regeln) where there are any: the Bauordnung of most Länder, for many also garages, places of assembly, shops, neighbour law, monuments and homes; land_hinweis says what the Office does not have: answer only from them. frage: a topic or German words, e.g. 'Rettungswege', 'Abstandsflächen', 'Höhe Geländer', 'Baugenehmigung Fristen'; without frage it lists the topics; 'Was ändert sich 2027?' or 'Änderungen BayBO' gives what is decided or has just changed, old and new sentence side by side (aenderungen). With a project its Land and Gebäudeklasse apply; otherwise pass land. am_haus: what follows for this house when its measures are known (facts of the project, its feasibility study, haus, or the question itself: '5 Geschosse, 12 Wohnungen, oberster Fußboden 13,4 m: Aufzug?'; nicht_eindeutig: ask the person what is meant): Gebäudeklasse, procedure, proofs, escape routes, lift, accessibility …; frage 'Haus prüfen' or 'Was gilt für unser Haus?' gives all of it; aendert_sich in it: what is decided differently for this house from a known day on. A day in the question ('Fristen Bauantrag 11.01.2027') returns the calculated dates (termine); never calculate them yourself. vergleich:true puts Bavaria and Baden-Württemberg side by side, with the same figures in every Land whose building code is here (zahlen_der_laender). Use it before stating any rule of building law, HOAI or Bauvertrag, and cite the stelle. 'ab' means: decided, in force from that day ('beschlossen, noch nicht verkündet': the day is not known yet); 'bis': in force until that day.",
    inputSchema:z.object({frage:z.string().max(400).optional(),project:z.string().optional().describe("Project name or number"),land:z.string().optional().describe("e.g. 'Bayern', 'BW'"),gebaeudeklasse:z.number().int().min(1).max(5).optional(),vergleich:z.boolean().optional(),
      haus:z.string().max(400).optional().describe("Only for a house other than the project's, in the person's words or as a list, e.g. 'hoehe:9.8,geschosse:4,wohnungen:8,groesste:140,summe:1100,plan:ja': hoehe = floor of the top storey that can be lived in, above the mean ground, in m; groesste, summe = largest unit and all units in m² BGF without cellar; plan = Bebauungsplan complied with: ja, befreiung or nein, or 34 / 35 where there is none (§ 34 BauGB within the built-up area, § 35 outside); nutzung = wohnen, buero, gewerbe, laden, gast, beherbergung, kita, schule or versammlung, with menge")}),annotations:READ},run(a=>recht(a)));
  server.registerTool("read_vorschrift",{title:"Vorschrift im Wortlaut",description:"The official wording of one article or paragraph with its version and official link; if it has changed, also the wording before. stelle e.g. 'Art. 6 Abs. 5 BayBO', '§ 34 BauGB', '§ 5 LBO', '§ 34 BauO NRW', '§ 6 BbgBO', '§ 6 SächsBO', 'Anlage GaStellV', 'Nr. 5.2.1 M-LüAR', 'Nr. A 2.2.1 BayTB', 'Anlage A 4.2/3Bay BayTB', '§ 13 Abs. 4 VOB/B', '§ 3a EU VOB/A', 'Art. 28 DSGVO'. The services owed under HOAI, one phase at a time: 'Anlage 10 LPH 3 HOAI' (Gebäude), 'Anlage 14 LPH 3 HOAI' (Tragwerksplanung), 'Anlage 15 LPH 3 HOAI' (Technische Ausrüstung).",
    inputSchema:z.object({stelle:z.string().min(2).max(120),land:z.string().optional()}),annotations:READ},run(({stelle,land})=>recht({frage:stelle,land})));
  server.registerTool("search_rechtsprechung",{title:"Urteile zu einem Artikel",description:"Court decisions on German building law, live from the official databases: Bavarian administrative courts (BAYERN.RECHT, up to a few weeks old), Bundesverwaltungsgericht and Bundesgerichtshof. stelle: an article ('Art. 6 BayBO', '§ 34 BauGB', '§ 912 BGB'), newest first, those that name it in the title first. Or frage: German words ('Dachterrasse Rücksichtnahme'). Without either: the newest decisions on building permits. Each comes with court, date, file number, subject and link, from the federal courts also the official Leitsatz. Decisions of other Länder's courts are not included.",
    inputSchema:z.object({stelle:z.string().max(120).optional(),frage:z.string().max(120).optional()}),annotations:READ},run(a=>urteile(a)));
  server.registerTool("turn_diagnostics",{title:"Eigene Turn-Diagnose",description:"Read-only execution statuses and latencies for this signed-in member only. No message text or colleagues' diagnostics.",
    inputSchema:z.object({limit:z.number().int().min(1).max(50).optional()}),annotations:READ},run(a=>akte.turnDiagnostics(a)));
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
  const sb=createClient(SUPABASE_URL,key,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
  const person=await werFragt(sb,token,{url:SUPABASE_URL,key});
  if(!person)return unauthorized();
  // Only active office members with their own password, like the office pages.
  const {data:member,error:memberError}=await sb.from("office_members").select("is_active,must_change_password").eq("user_id",person.id).maybeSingle();
  // Eine App, die nur für die Muster freigegeben ist, bekommt hier eine klare Antwort statt «kein Zugang».
  if(memberError?.code==="PT403")return json({error:"app_not_allowed",error_description:"Für diese App ist im Office der Konnektor «TBA Office Muster» vorgesehen."},403);
  if(memberError||!member?.is_active)return json({error:"not_an_active_member",error_description:"Kein aktiver Office-Zugang."},403);
  if(member.must_change_password)return json({error:"password_change_required",error_description:"Bitte zuerst im Office das Startpasswort ändern."},403);
  const tools=createOfficeTools({sb,userId:person.id,extractText});
  const akte=createOfficeAkteTools({sb,userId:person.id,base:tools});
  // Projektwissen nur mit ausdrücklicher Mitgliedschaft im Projektteam, dieselbe Prüfung wie die Projektakte.
  const wissen=createOfficeWissenTools({sb,userId:person.id,scope:akte.scopedProject});
  const produkte=createOfficeProdukteTools({sb,userId:person.id});
  const notizbuch=createOfficeNotizbuchTools({sb,userId:person.id});
  const recht=async(a:any)=>{
    const p=a.project?await tools.resolveProject(a.project):null;
    return vorschriftenLesen(sb,a,{K:(globalThis as any).TBA_VORSCHRIFTEN,projekt:p?{id:p.id,name:[p.number,p.name].filter(Boolean).join(" · ")}:null});
  };
  const urteile=async(a:any)=>{
    const g=globalThis as any,alle=g.TBA_VORSCHRIFTEN_VERWEIS.GESETZE,q=a.stelle?g.TBA_VORSCHRIFTEN.urteilsfrage("Urteile zu "+a.stelle,alle):a.frage?{norm:"",worte:String(a.frage).slice(0,120)}:{norm:"",worte:"",neu:true};
    if(a.stelle&&!q?.norm)return {status:"stelle_unbekannt",hinweis:"Diese Vorschrift hat das Office nicht. Nur Bundesrecht und bayerisches Recht."};
    return await nachfragen(q,{url:SUPABASE_URL,key,authorization:"Bearer "+token})||{status:"nicht_verfuegbar",hinweis:"Die Datenbanken der Gerichte sind gerade nicht erreichbar. Nichts aus dem Gedächtnis ergänzen."};
  };
  const handler=createMcpHandler(()=>buildServer(tools,akte,wissen,produkte,notizbuch,recht,urteile));
  const res=await handler.fetch(req);
  const headers=new Headers(res.headers);for(const [k,v] of Object.entries(CORS))headers.set(k,v);
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
});
