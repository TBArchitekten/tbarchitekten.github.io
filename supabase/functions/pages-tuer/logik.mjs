// TBA Office · Pages, die Tür: was wer sieht, prüfbar ohne Netz (17.12.2026, Claude; Konzept «eine Tür», Gari 17.12.2026).
// Das Büro (Konto des Office, Projektteam oder Projektleitung) sieht alles mit den Schaltern; Bauherrschaft und
// Fachplanung (Konten von Pages) sehen nur, was veröffentlicht und für sie freigegeben ist, in den eingeschalteten
// Bereichen. Kosten nur als freigegebener Stand und nur, wenn der Bereich «kosten» ausdrücklich eingeschaltet ist.
// Entscheidungen (21.12.2026) nur für die Bauherrschaft, nur «vorgelegte» und nur, wenn «entscheidungen» eingeschaltet ist; bis wann sie
// warten können, mit eigenem Schalter («spielraum»). Fragen (23.12.2026) nur zwischen Büro und Bauherrschaft, wenn «fragen» eingeschaltet ist.

import {fassungVon,variantenDaten,FASSUNG_MUSTER} from "../_office/entscheidung-fassung.mjs";
// Netzplan des Office (kritischer Weg), dieselbe Datei wie im Terminplan; setzt globalThis.TBATerminplanPlanning.
import "../_shared/terminplan-planning.js";
// Woran eine Entscheidung im Terminplan hängt und wie lange sie warten kann (dieselbe Datei wie in den Listen).
import "../_office/entscheidung-termin-kern.js";
export {fassungVon};
export const PAGES_URL="https://mmrteayudgywutghpdev.supabase.co";
export const PAGES_KEY="sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV";
export const SICHT_AUS_AUDIENZ={bauherren:"bauherr",fachplaner:"fachplanung",tba:"buero_lesen"};
export const BEREICHE=["plaene","modell","termine","entscheidungen","fragen","planlauf","kosten","verlauf","dokumente","bilder","kontakt"];
// Ausdrücklich einzuschalten: Kosten (Gari, 17.12.2026), Entscheidungen (Gari, 21.12.2026: «el interruptor viene apagado»), ihr Spielraum und
// die Fragen (23.12.2026) und der Planlauf der Fachplanung (Gari, 17.12.2026: ab der LPH 3).
export const NUR_EINGESCHALTET=new Set(["kosten","entscheidungen","spielraum","fragen","planlauf"]);

export function sichtbar(sicht,e){
  if(sicht==="buero")return true;
  if(!e||!e.veroeffentlicht)return false;
  if(sicht==="bauherr")return !!e.fuer_bauherr;
  if(sicht==="fachplanung")return !!e.fuer_fachplanung;
  if(sicht==="buero_lesen")return !!(e.fuer_bauherr||e.fuer_fachplanung);
  return false;
}
export function bereichAn(seite,bereich,sicht){
  if(sicht==="buero")return true;
  // Kosten und Entscheidungen nur, wenn ausdrücklich eingeschaltet; alles andere, solange es nicht ausgeschaltet ist.
  if(NUR_EINGESCHALTET.has(bereich))return seite?.bereiche?.[bereich]===true;
  return seite?.bereiche?.[bereich]!==false;
}
// Kleines Vorschaubild neben dem großen: gleicher Pfad mit «_k» vor der Endung.
export function kleinPfad(p){return typeof p==="string"&&p.endsWith(".jpg")?p.slice(0,-4)+"_k.jpg":null}
const zeit=d=>d?Date.parse(d):0;
const nachSort=(a,b)=>(a.sortierung||0)-(b.sortierung||0)||String(a.titel||"").localeCompare(String(b.titel||""),"de");

/** @param {{sicht:string,seite:any,staende?:any[],plaene?:any[],indizes?:any[],medien?:any[],verlauf?:any[],kosten?:any[]}} a */
export function filtern({sicht,seite,staende=[],plaene=[],indizes=[],medien=[],verlauf=[],kosten=[]}){
  const st=bereichAn(seite,"plaene",sicht)?staende.filter(s=>sichtbar(sicht,s)):[];
  const standDatum=new Map(st.map(s=>[s.id,zeit(s.datum)]));
  const pl=plaene.map(p=>({...p,indizes:indizes.filter(i=>i.plan_id===p.id&&standDatum.has(i.stand_id))
      .sort((a,b)=>standDatum.get(a.stand_id)-standDatum.get(b.stand_id))}))
    .filter(p=>p.indizes.length).sort(nachSort);
  const bereichVon=m=>m.art==="dokument"?"dokumente":m.art==="modell"?"modell":"bilder";
  const md=medien.filter(m=>sichtbar(sicht,m)&&bereichAn(seite,bereichVon(m),sicht)
      &&(sicht==="buero"||!m.stand_id||standDatum.has(m.stand_id))).sort(nachSort);
  const vl=bereichAn(seite,"verlauf",sicht)?verlauf.filter(v=>sichtbar(sicht,v)).sort((a,b)=>zeit(b.datum)-zeit(a.datum)):[];
  const ko=bereichAn(seite,"kosten",sicht)?kosten.filter(k=>sichtbar(sicht,k)).sort((a,b)=>zeit(b.datum)-zeit(a.datum)):[];
  return {staende:st.sort((a,b)=>zeit(b.datum)-zeit(a.datum)||(a.sortierung||0)-(b.sortierung||0)),plaene:pl,medien:md,verlauf:vl,kosten:ko};
}

// Startbilder (Gari, 17.12.2026: «da la opción de escoger cuál de las imágenes va en el landing page … que vayan rotando»):
// die gewählten Bilder in ihrer Reihenfolge, höchstens zwölf. Bauherrschaft und Fachplanung sehen nur, was für sie
// veröffentlicht ist und nicht an einem unveröffentlichten Planstand hängt; der Bereich «Bilder» spielt keine Rolle,
// weil der Start immer zu sehen ist.
/** @param {{sicht:string,seite:any,medien?:any[],staende?:any[]}} a */
export function startbilderAus({sicht,seite,medien=[],staende=[]}){
  const ids=Array.isArray(seite?.startbilder)?seite.startbilder:[];
  const nachId=new Map(medien.map(m=>[m.id,m])),stand=new Map(staende.map(x=>[x.id,x]));
  const aus=[],gesehen=new Set();
  for(const id of ids){
    const m=nachId.get(id);
    if(!m||m.art!=="bild"||gesehen.has(id))continue;
    if(sicht!=="buero"&&(!sichtbar(sicht,m)||(m.stand_id&&!sichtbar(sicht,stand.get(m.stand_id)))))continue;
    gesehen.add(id);aus.push(m);
    if(aus.length>=12)break;
  }
  return aus;
}

// Aus einem Terminplan nur, was die Person braucht; Notizen, Verantwortliche und Fortschritt bleiben im Office.
const KATEGORIEN={bauherr:["ag","bau"],fachplanung:["fach","arch","ag","bau"],buero_lesen:["ag","bau","fach","arch"]};
export function termineAus(state,sicht){
  if(!state||!Array.isArray(state.tasks))return null;
  const erlaubt=sicht==="buero"?null:new Set(KATEGORIEN[sicht]||[]);
  const vorgaenge=state.tasks.filter(t=>t&&t.start&&t.end&&(t.type==="milestone"||!erlaubt||erlaubt.has(t.category)))
    .map(t=>({id:String(t.id),name:String(t.name||""),start:t.start,end:t.end,typ:t.type==="milestone"?"meilenstein":"vorgang",
      kategorie:t.category||"",gruppe:t.group||"",kritisch:!!t.critical}))
    .sort((a,b)=>a.start.localeCompare(b.start));
  const gruppenIds=new Set(vorgaenge.map(v=>v.gruppe));
  const gruppen=(state.groups||[]).filter(g=>gruppenIds.has(g.id)).map(g=>({id:g.id,name:String(g.name||"")}));
  const p=state.project||{};
  return {name:String(p.name||p.projectName||""),phase:String(p.phase||""),start:p.start||"",ende:p.end||"",gruppen,vorgaenge};
}

// Der Terminplan wie im Office (Gari, 21.12.2026: «es más difícil hacer que aparezca algo diferente a reproducir el mismo que
// ya tenemos en Office»): Pages zeigt terminplan.html selbst, nur lesen. Dafür der Stand im Format des Office, aber nur mit
// dem, was die Sicht sehen darf (Vorgänge wie termineAus, Meilensteine immer), nie Verantwortliche, Notizen, Fortschritt,
// Verweise auf andere Pläne oder die Kostenberechnung. Abhängigkeiten nur zwischen sichtbaren Vorgängen.
const PROJEKT_FELDER=["name","projectName","projectNumber","phase","planArt","start","end","standDate","standLabel"];
const datumOk=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d);
export function terminplanAus(state,sicht){
  if(!state||!Array.isArray(state.tasks)||!state.project)return null;
  const erlaubt=sicht==="buero"?null:new Set(KATEGORIEN[sicht]||[]);
  const tasks=state.tasks.filter(t=>t&&datumOk(t.start)&&datumOk(t.end)&&(t.type==="milestone"||!erlaubt||erlaubt.has(t.category)));
  const ids=new Set(tasks.map(t=>String(t.id)));
  const abh=t=>(Array.isArray(t.dependencies)?t.dependencies:[]).filter(d=>d&&ids.has(String(d.pred)))
    .map(d=>({pred:d.pred,rel:["EA","AA","EE","AE"].includes(d.rel)?d.rel:"EA",lagDays:Number.isFinite(Number(d.lagDays))?Number(d.lagDays):0}));
  // Kritischer Weg wie im Office: auf dem ganzen Plan gerechnet, mit allem, was die Sicht nicht sieht (Fristen, Vorgänge
  // anderer Beteiligter). Auf dem Ausschnitt gerechnet wäre er ein anderer (21.12.2026). Puffer gehen nicht hinaus.
  let netz=null;try{netz=globalThis.TBATerminplanPlanning?.analyze(state)||null}catch{netz=null}
  const kritisch=id=>!!(netz?.valid&&netz.byId?.[id]?.critical);
  const aus=tasks.map(t=>({id:t.id,name:String(t.name||""),start:t.start,end:t.end,type:t.type==="milestone"?"milestone":"task",
    category:String(t.category||""),group:t.group??"",dependencies:abh(t),...(t.critical?{critical:true}:{}),...(t.gewerk?{gewerk:String(t.gewerk)}:{}),
    ...(kritisch(t.id)?{netzKritisch:true}:{})}));
  const gruppen=new Set(aus.map(t=>t.group));
  // Die Art der Gruppe färbt ihren Sammelbalken wie im Office.
  const groups=(state.groups||[]).filter(g=>g&&gruppen.has(g.id)).map(g=>({id:g.id,wbs:String(g.wbs??""),name:String(g.name||""),
    ...(g.category?{category:String(g.category)}:{}),collapsed:false}));
  const p=state.project,project={};
  for(const k of PROJEKT_FELDER)if(p[k]!==undefined&&p[k]!==null)project[k]=typeof p[k]==="string"?p[k]:String(p[k]);
  const frei=p.calendar?.nonWorkingDates;
  if(Array.isArray(frei))project.calendar={nonWorkingDates:frei.filter(datumOk)};
  return {project,groups,tasks:aus};
}

// Darf diese Datei für diese Sicht ausgeliefert werden? (für die Aktion «datei»)
export function dateiFreigegeben({sicht,seite,art,eintrag,staende}){
  if(!eintrag)return false;
  if(sicht==="buero")return true;
  if(art==="plan"){
    if(!bereichAn(seite,"plaene",sicht))return false;
    const s=(staende||[]).find(x=>x.id===eintrag.stand_id);
    return sichtbar(sicht,s);
  }
  if(art==="medium"){
    const bereich=eintrag.art==="dokument"?"dokumente":eintrag.art==="modell"?"modell":"bilder";
    if(!bereichAn(seite,bereich,sicht)||!sichtbar(sicht,eintrag))return false;
    if(!eintrag.stand_id)return true;
    return sichtbar(sicht,(staende||[]).find(x=>x.id===eintrag.stand_id));
  }
  if(art==="kosten")return bereichAn(seite,"kosten",sicht)&&sichtbar(sicht,eintrag);
  return false;
}

// Dateiname zum Herunterladen: ohne Pfad, ohne Zeichen, die Browser stören.
export function downloadName(name,fallback="Datei"){
  const n=String(name||"").split("/").pop().replace(/[\\/:*?"<>|\u0000-\u001f]+/g,"_").trim();
  return n||fallback;
}

// Entscheidungen (Gari, 21.12.2026, 06:04: «la Bauherrschaft ve solo las decisiones «vorgelegt», con la pregunta, las
// variantes con sus Belege, la recomendación y el plazo; el interruptor viene apagado; el cliente puede marcar lo que
// prefiere («Bauherr wählt B am …»), pero «entschieden» siempre lo pone la Projektleitung»). Aus der Entscheidungsliste
// nur Zeilen mit Status «vorgelegt»; je Variante Beschreibung, Produkt, Kennwert, Menge, Betrag, Folgen und Beleg. Nie
// Fundstellen (sie nennen andere Projekte und Zeilen), Verweise auf Kostenberechnung oder Produkte, Herkunft, Annahmen,
// Entscheidung oder interne Felder. Die Fachplanung sieht keine Entscheidungen.
export const ENTSCHEIDUNG_SICHTEN=new Set(["buero","bauherr","buero_lesen"]);
const txt=v=>v===null||v===undefined?"":String(v);
const kurz=(v,n)=>txt(v).trim().slice(0,n);
const isoTag=v=>/^\d{4}-\d{2}-\d{2}$/.test(txt(v))?txt(v):"";
// Beleg der Zahlen einer Variante, wie belegText in projektdokumente-kern.js (der Test prüft, dass beide gleich sind).
export function belegText(o){
  return [txt(o?.kennwert_beleg).trim()&&"Kennwert: "+txt(o.kennwert_beleg).trim(),txt(o?.menge_beleg).trim()&&"Menge: "+txt(o.menge_beleg).trim(),
    txt(o?.quelle).trim()].filter(Boolean).join("; ");
}
export const nummerText=nr=>"E-"+String(Number(nr)||0).padStart(2,"0");
const variantenVon=d=>(Array.isArray(d?.optionen)?d.optionen:[]).filter(o=>o&&typeof o==="object"&&kurz(o.id,20)&&(kurz(o.text,1)||kurz(o.produkt,1)));
// «Entscheidung bis» ist der eingetragene Tag oder der des Vorgangs, an dem die Entscheidung hängt, dieser nur aus einem freigegebenen
// Terminplan. Der Spielraum steht in Worten da, wenn «spielraum» eingeschaltet ist (Edgar Martínez, 21.12.2026); wie viele Tage es sind, geht
// nicht hinaus. Das Büro sieht den Satz immer, dazu, ob er draußen steht.
// Zu einer Variante mit einem Produkt der Bibliothek kommen sein Foto (Adresse für eine Stunde) und seine Farbe dazu (29.12.2026), nie das Produkt selbst.
/** @param {{sicht:string,seite:any,dokumente?:any[],zeilen?:any[],wahlen?:any[],plaene?:any[],heute?:string,fotos?:Map<string,{bild?:string|null,farbe?:string|null}>}} a */
export function entscheidungenAus({sicht,seite,dokumente=[],zeilen=[],wahlen=[],plaene=[],heute="",fotos=new Map()}){
  if(!ENTSCHEIDUNG_SICHTEN.has(sicht)||!bereichAn(seite,"entscheidungen",sicht))return [];
  const listen=new Set(dokumente.filter(d=>d&&d.art==="entscheidungsliste").map(d=>d.id));
  const T=globalThis.TBA_ENTSCHEIDUNG_TERMIN,P=globalThis.TBATerminplanPlanning,frei=plaene.filter(p=>p?.state?.project?.entwurf!==true);
  const raum=d=>{if(sicht!=="buero"&&!bereichAn(seite,"spielraum",sicht))return "";try{return T.satz(T.raum(d,frei,P),heute)}catch{return ""}};
  const foto=o=>{const p=fotos.get(txt(o.produkt_id));return {...(p?.bild?{bild:p.bild}:{}),...(/^#[0-9a-f]{6}$/i.test(txt(p?.farbe))?{farbe:p.farbe}:{})}};
  const letzte=new Map();
  for(const w of [...wahlen].filter(Boolean).sort((a,b)=>zeit(b.am)-zeit(a.am)))if(!letzte.has(w.zeile_id))letzte.set(w.zeile_id,w);
  return zeilen.filter(z=>z&&listen.has(z.dokument_id)&&z.daten?.status==="vorgelegt").map(z=>{
    const d=z.daten||{},w=letzte.get(z.id);
    return {id:z.id,nr:nummerText(z.nr),thema:kurz(d.thema,200),frage:kurz(d.frage,1500),
      optionen:variantenVon(d).map(o=>({id:kurz(o.id,20),text:kurz(o.text,800),produkt:kurz(o.produkt,200),kennwert:kurz(o.kennwert,60),
        menge:kurz(o.menge,60),betrag:kurz(o.betrag,60),kosten:kurz(o.kosten,400),termine:kurz(o.termine,400),qualitaet:kurz(o.qualitaet,400),
        genehmigung:kurz(o.genehmigung,400),beleg:belegText(o).slice(0,500),fassung:fassungVon(o),...foto(o)})),
      empfehlung:kurz(d.empfehlung,200),begruendung:kurz(d.begruendung,1500),festliegt:kurz(d.festliegt,1500),bis:T.bis(d,frei),spielraum:raum(d),vorgelegt_am:isoTag(d.vorgelegt_am),
      wahl:w?{variante:kurz(w.variante,20),text:kurz(w.variante_text,500),wer:kurz(w.wer,200),am:w.am||null,aktuell:wahlAktuell(d,w)}:null};
  }).sort((a,b)=>(a.bis||"9999").localeCompare(b.bis||"9999")||a.nr.localeCompare(b.nr));
}
// Gilt eine Wahl noch? Nur, wenn die gewählte Variante noch genau so vorliegt wie beim Wählen (gleiche Fassung).
// Ändert das Büro Produkt, Preis, Beschreibung oder Folgen, ist die Wahl eine frühere Rückmeldung; ohne Änderung bleibt
// sie erhalten. Wahlen ohne Fassung gelten nie als aktuell.
/** @param {any} daten @param {any} w */
export function wahlAktuell(daten,w){
  const f=txt(w?.fassung);if(!FASSUNG_MUSTER.test(f))return false;
  const o=variantenVon(daten).find(x=>kurz(x.id,20)===kurz(w?.variante,20));
  return !!o&&fassungVon(o)===f;
}
// Darf diese Person diese Variante wählen? null = ja, sonst der Grund (für die Aktion «waehlen»). Die Seite schickt die
// Fassung mit, die sie gezeigt hat: hat das Büro die Variante seitdem geändert, wird nichts gespeichert
// («fassung_geaendert»), auch nicht bei einer Seite, die vor der Änderung geöffnet wurde.
/** @param {{sicht:string,seite:any,dokument:any,zeile:any,projekt:string,variante:string,fassung?:string}} a */
export function wahlPruefen({sicht,seite,dokument,zeile,projekt,variante,fassung}){
  if(sicht!=="bauherr")return "not_allowed";
  if(!bereichAn(seite,"entscheidungen",sicht))return "not_found";
  if(!zeile||!dokument||dokument.id!==zeile.dokument_id||dokument.project_id!==projekt||dokument.art!=="entscheidungsliste")return "not_found";
  if(zeile.daten?.status!=="vorgelegt")return "not_open";
  const v=kurz(variante,21);
  const o=v&&v.length<=20?variantenVon(zeile.daten).find(x=>kurz(x.id,20)===v):null;
  if(!o)return "invalid_option";
  return fassungVon(o)===txt(fassung)?null:"fassung_geaendert";
}
// Was von einer Wahl gespeichert wird: die Variante, ihr Text und ihre Fassung in diesem Moment, was genau vorgelegt war
// (Nachweis), und wer gewählt hat.
/** @param {{zeile:any,variante:string,wer:string}} a */
export function wahlEintrag({zeile,variante,wer}){
  const v=kurz(variante,20),o=variantenVon(zeile?.daten).find(x=>kurz(x.id,20)===v);
  const text=[kurz(o?.text,500),kurz(o?.produkt,200)].filter(Boolean).join(" · ").slice(0,500);
  return {variante:v,variante_text:text||null,wer:kurz(wer,200)||"Bauherrschaft",fassung:o?fassungVon(o):null,variante_daten:o?variantenDaten(o):null};
}

// Fragen zwischen Büro und Bauherrschaft (23.12.2026). Die Bauherrschaft sieht ihre eigenen Fragen mit der Antwort des Büros und die Fragen,
// die das Büro ihr gestellt hat, solange es sie nicht zurücknimmt. Das Büro sieht dazu, wie es um die Klärung steht, und welche offenen
// Klärungen an der Bauherrschaft hängen, aber noch nicht gestellt sind. Die Fachplanung sieht keine; sie hat ihre Fragenliste.
export const FRAGEN_SICHTEN=new Set(["buero","bauherr","buero_lesen"]);
/** @param {{sicht:string,seite:any,fragen?:any[],zeilen?:any[]}} a */
export function fragenAus({sicht,seite,fragen=[],zeilen=[]}){
  if(!FRAGEN_SICHTEN.has(sicht)||!bereichAn(seite,"fragen",sicht))return {fragen:[],offen:[]};
  const je=new Map(zeilen.filter(Boolean).map(z=>[z.id,z])),buero=sicht==="buero";
  const l=fragen.filter(f=>f&&(buero||!f.zurueck_am)).sort((a,b)=>zeit(b.am)-zeit(a.am)).map(f=>{const z=je.get(f.zeile_id);return {id:f.id,an:f.an,frage:kurz(f.frage,2000),von:kurz(f.von,200),am:f.am||null,
    bis:isoTag(f.bis),antwort:kurz(f.antwort,4000),antwort_von:kurz(f.antwort_von,200),antwort_am:f.antwort_am||null,...(buero?{zeile_id:z?z.id:null,nr:z?Number(z.nr)||null:null,status:kurz(z?.daten?.status,40),zurueck_am:f.zurueck_am||null,...(f.an==="buero"&&!f.antwort&&kurz(z?.daten?.loesung,1)?{loesung:kurz(z.daten.loesung,4000)}:{})}:{})}});
  if(!buero)return {fragen:l,offen:[]};
  const gestellt=new Set(fragen.filter(f=>f&&f.an==="bauherr"&&!f.zurueck_am).map(f=>f.zeile_id));
  const offen=zeilen.filter(z=>z&&z.daten?.verantwortlich==="AG"&&["offen","in Klärung"].includes(z.daten?.status)&&kurz(z.daten?.sachverhalt,1)&&!gestellt.has(z.id))
    .map(z=>({zeile:z.id,nr:Number(z.nr)||null,frage:kurz(z.daten.sachverhalt,2000),bis:isoTag(z.daten.frist)})).sort((a,b)=>(a.bis||"9999").localeCompare(b.bis||"9999")||(a.nr||0)-(b.nr||0));
  return {fragen:l,offen};
}
// Was die Datenbank einer Frage oder Antwort der Bauherrschaft entgegnet → [Status, Kennung für die Seite]
export function frageFehler(e){
  const m=txt(e?.message);for(const [w,s] of [["zu_viele",429],["bereich_aus",404],["frage_fehlt",404],["schon_beantwortet",409],["frage_laenge",400],["antwort_laenge",400]])if(m.includes(w))return [s,w];
  return [500,"write_failed"];
}

// ---------- Planlauf der Fachplanung (23.12.2026; Edgar Martínez, 17.12.2026: ab der LPH 3) ----------
/* Was die Fachplanung liefern soll (Liste «Eingang»), welche Planstände sie noch nicht beurteilt hat und was sie schon geschickt hat. Sie sieht
   nur ihre eigene Disziplin, und welche das ist, sagt das Büro (disziplinAus). Bis dahin wählt sie sie selbst und sieht nur, was sie selbst geschickt hat. Nie, was das Büro in die Liste schreibt
   («fehlt · angemahnt am», Vorbehalte anderer), nur den vereinbarten Umfang, die Tage und was laut Eingang noch fehlt. */
export const PLANLAUF_SICHTEN=new Set(["buero","fachplanung"]);
/** Ein Tag oder der Code eines Meilensteins («M03»), wie er in der Liste steht. @param {any} x @param {any[]} plaene */
export const tagAus=(x,plaene=[])=>globalThis.TBA_ENTSCHEIDUNG_TERMIN.bis({bis:txt(x).trim()},plaene);
// Kürzel und Namen wie im Austausch (eingang-kern.js); ein Test vergleicht sie.
export const DISZIPLIN={TWP:"Tragwerk",HLS:"Haustechnik",ELT:"Elektro",BPH:"Bauphysik",BRS:"Brandschutz",GEO:"Baugrund",VER:"Vermessung",FRA:"Freianlagen",AUF:"Aufzug"};
const ANDERS={BGR:"GEO",TGA:"HLS",HLSK:"HLS"};
export const disziplinCode=x=>{const c=kurz(x,40).toUpperCase(),k=ANDERS[c]||c;return k in DISZIPLIN?k:Object.keys(DISZIPLIN).find(d=>DISZIPLIN[d].toUpperCase()===k)||""};
/** Die Disziplin eines Zugangs: was das Büro zuletzt von dieser Adresse übernommen oder eingetragen hat. Was noch wartet, zählt nicht; hat das Büro die
 * Disziplin beim Eintragen berichtigt, gilt seine. @param {any[]} beitraege @param {any[]} eingaenge beide von dieser Adresse */
export function disziplinAus(beitraege=[],eingaenge=[]){
  const je=new Map(eingaenge.filter(Boolean).map(e=>[e.id,e]));
  return [...beitraege.filter(b=>b?.status==="uebernommen").map(b=>({c:disziplinCode(je.get(b.eingang_id)?.disziplin)||disziplinCode(b.disziplin),am:zeit(b.am)})),
    ...eingaenge.filter(e=>e?.status==="eingegangen").map(e=>({c:disziplinCode(e.disziplin),am:zeit(e.datum)}))].filter(x=>x.c).sort((a,b)=>b.am-a.am)[0]?.c||"";
}
export const PLANLAUF_ART=new Set(["arbeitsstand","endstand","zwischenstand","rueckmeldung"]);
const ENDUNGEN=new Set("pdf dwg dxf dgn ifc ifczip ifcxml bcf bcfzip zip rvt pln pla skp 3dm stp step xlsx xls csv docx doc txt rtf jpg jpeg png tif tiff heic".split(" "));
export const MAX_DATEI=49e6,MAX_DATEIEN=40,MAX_SUMME=300e6;
/** Name wie geschickt, ohne Pfad und Steuerzeichen; der Pfad im Speicher nur aus unverfänglichen Zeichen.
 * @param {any} l @param {string} ordner @returns {{fehler?:string,dateien?:{name:string,groesse:number,pfad:string}[]}} */
export function dateienPruefen(l,ordner){
  if(!Array.isArray(l))return {fehler:"eingabe"};if(l.length>MAX_DATEIEN)return {fehler:"zu_viele_dateien"};
  const out=[],da=new Set();let summe=0;
  for(const [i,d] of l.entries()){
    let name=String(d?.name||"").normalize("NFC").replace(/[\u0000-\u001f\u007f]/g,"").split(/[\\/]/).pop().trim().slice(0,180),groesse=Number(d?.groesse),endung=(/\.([a-z0-9]{1,8})$/i.exec(name)?.[1]||"").toLowerCase();
    if(!name||!Number.isInteger(groesse)||groesse<1)return {fehler:"eingabe"};if(!ENDUNGEN.has(endung))return {fehler:"dateiart"};if(groesse>MAX_DATEI)return {fehler:"zu_gross"};
    // Zwei gleichnamige aus verschiedenen Ordnern: Im Büro ersetzt sonst die zweite die erste.
    for(let n=2,alt=name;da.has(name.toLowerCase());n++)name=alt.replace(/(\.[^.]+)$/,` (${n})$1`);da.add(name.toLowerCase());
    summe+=groesse;out.push({name,groesse,pfad:ordner+"/"+(i+1)+"-"+name.normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g,"_").slice(-80)});
  }
  return summe>MAX_SUMME?{fehler:"zu_gross"}:{dateien:out};
}
/** Was angekündigt war, gegen das, was im Speicher liegt. @param {any[]} dateien @param {any[]} da */
export function angekommen(dateien,da){
  const je=new Map((da||[]).map(x=>[String(x?.name),Number(x?.metadata?.size)]));
  return (dateien||[]).filter(d=>je.get(String(d.pfad).split("/").pop())!==Number(d.groesse)).map(d=>d.name);
}
const BEITRAG={arbeitsstand:"Arbeitsstand 01",endstand:"Endstand",zwischenstand:"Zwischenstand"};
/** «Tragwerk: Arbeitsstand 01», «Haustechnik: VA01 stimmt überein». @param {any} b @param {string} [stand] */
export const beitragTitel=(b,stand="")=>(DISZIPLIN[b.disziplin]||b.disziplin)+": "+(b.art==="rueckmeldung"?(b.ergebnis==="vorbehalt"?"Vorbehalt zu "+(stand||"unserem Planstand"):(stand||"unser Planstand")+" stimmt überein"):BEITRAG[b.art]||"Unterlagen");
/** @param {{sicht:string,seite:any,meine?:string,mail?:string,zeilen?:any[],beitraege?:any[],eingaenge?:any[],staende?:any[],tag?:(x:any)=>string}} a */
export function planlaufAus({sicht,seite,meine="",mail="",zeilen=[],beitraege=[],eingaenge=[],staende=[],tag=x=>isoTag(x)}){
  if(!PLANLAUF_SICHTEN.has(sicht)||!bereichAn(seite,"planlauf",sicht))return null;
  const buero=sicht==="buero",ein=new Map(eingaenge.filter(Boolean).map(e=>[e.id,e])),st=new Map(staende.filter(Boolean).map(x=>[x.id,x]));
  const eigene=x=>buero||x&&(meine?x===meine:false);
  const l=beitraege.filter(b=>b&&b.status!=="laedt"&&(eigene(b.disziplin)||!buero&&mail&&b.mail===mail)).sort((a,b)=>zeit(b.am)-zeit(a.am));
  const offen=[];
  for(const z of zeilen){
    const d=z?.daten||{},c=disziplinCode(d.disziplin);if(!c||!eigene(c))continue;
    for(const [art,umfang,bis,da] of [["arbeitsstand","umfang01","erwartet01","eingang01"],["endstand","umfang_end","erwartet_end","eingang_end"]]){
      const u=kurz(d[umfang],2000),t=tag(d[bis]),e=isoTag(d[da]);if(!u&&!t)continue;
      // Der Endstand steht erst da, wenn der Arbeitsstand da ist oder sein eigener Umfang vereinbart ist.
      offen.push({disziplin:c,art,umfang:u,bis:t,da:e,geschickt:!e&&l.some(b=>b.disziplin===c&&b.art===art&&(b.status==="da"||b.status==="uebernommen"&&ein.has(b.eingang_id)&&ein.get(b.eingang_id).status!=="eingegangen"))});
    }
  }
  offen.sort((a,b)=>(a.da?1:0)-(b.da?1:0)||(a.bis||"9999").localeCompare(b.bis||"9999"));
  const beurteilt=new Set(l.filter(b=>b.art==="rueckmeldung"&&b.status!=="verworfen").map(b=>b.disziplin+"/"+b.stand_id)),neueste=[...staende].filter(x=>x&&x.art!=="praesentation"&&sichtbar("fachplanung",x)).sort((a,b)=>String(b.datum||"").localeCompare(String(a.datum||"")))[0];
  // Wer sich zu diesem Stand schon geäußert hat, wird nicht noch einmal gefragt, auch bevor das Büro es übernommen hat.
  const schon=!!neueste&&(!!meine&&beurteilt.has(meine+"/"+neueste.id)||!!mail&&l.some(b=>b.mail===mail&&b.art==="rueckmeldung"&&b.status!=="verworfen"&&b.stand_id===neueste.id));
  return {meine,disziplinen:Object.entries(DISZIPLIN).map(([code,name])=>({code,name})),offen,
    pruefen:!buero&&neueste&&!schon?{stand_id:neueste.id,titel:kurz(neueste.titel,200),datum:isoTag(neueste.datum)}:null,
    beitraege:l.slice(0,60).map(b=>{const e=ein.get(b.eingang_id),fertig=e?.status==="eingegangen";return {id:b.id,disziplin:b.disziplin,art:b.art,ergebnis:b.ergebnis,stand:kurz(st.get(b.stand_id)?.titel,200),nachricht:kurz(b.nachricht,4000),am:b.am||null,von:kurz(b.von,200),
      dateien:(b.dateien||[]).map(d=>kurz(d?.name,180)).filter(Boolean),
      // Hat das Büro den Eingang wieder herausgenommen, ist der Beitrag nicht übernommen.
      status:b.status==="uebernommen"&&b.art!=="rueckmeldung"&&!e?"verworfen":b.status,eingetragen:fertig?isoTag(String(e.eingetragen_am||e.datum||"").slice(0,10)):"",fehlt:fertig?(e.inhalt?.fehlt||[]).map(x=>kurz(x,160)).filter(Boolean).slice(0,30):[],...(buero?{eingang_id:b.eingang_id||null}:{})}})};
}
