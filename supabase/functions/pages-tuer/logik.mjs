// TBA Office · Pages, die Tür: was wer sieht, prüfbar ohne Netz (17.12.2026, Claude; Konzept «eine Tür», Gari 17.12.2026).
// Das Büro (Konto des Office, Projektteam oder Projektleitung) sieht alles mit den Schaltern; Bauherrschaft und
// Fachplanung (Konten von Pages) sehen nur, was veröffentlicht und für sie freigegeben ist, in den eingeschalteten
// Bereichen. Kosten nur als freigegebener Stand und nur, wenn der Bereich «kosten» ausdrücklich eingeschaltet ist.

export const PAGES_URL="https://mmrteayudgywutghpdev.supabase.co";
export const PAGES_KEY="sb_publishable_P4lOIuijwNF7oleGDoeAuQ_7OLJOaGV";
export const SICHT_AUS_AUDIENZ={bauherren:"bauherr",fachplaner:"fachplanung",tba:"buero_lesen"};
export const BEREICHE=["plaene","modell","termine","kosten","verlauf","dokumente","bilder","kontakt"];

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
  // Kosten nur, wenn ausdrücklich eingeschaltet (Gari, 17.12.2026); alles andere, solange es nicht ausgeschaltet ist.
  if(bereich==="kosten")return seite?.bereiche?.kosten===true;
  return seite?.bereiche?.[bereich]!==false;
}
// Kleines Vorschaubild neben dem großen: gleicher Pfad mit «_k» vor der Endung.
export function kleinPfad(p){return typeof p==="string"&&p.endsWith(".jpg")?p.slice(0,-4)+"_k.jpg":null}
const zeit=d=>d?Date.parse(d):0;
const nachSort=(a,b)=>(a.sortierung||0)-(b.sortierung||0)||String(a.titel||"").localeCompare(String(b.titel||""),"de");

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
