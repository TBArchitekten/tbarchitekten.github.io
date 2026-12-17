// TBA Office · Pages: Dateien einspielen, prüfbare Regeln ohne Netz (17.12.2026, Claude).
// Gari gibt Claude Unterlagen (Präsentationen, Pläne, Filme); Claude ordnet sie und legt sie in den Desktop des Projekts
// (Speicher minds-work), damit niemand sie von Hand hochladen muss. Die Funktion hat keine Anmeldung eines Mitglieds:
// es gilt nur ein einmaliger Schlüssel, dessen SHA-256 mit Ablauf, Besitzer und Projekten in
// office_pages_import_schluessel steht. Sie gibt nur Adressen zum Hochladen aus, für Pfade im Desktop dieser Projekte.

export const BUCKET="minds-work";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN=/^[A-Za-z0-9_-]{43,128}$/;
const DATEINAME=/^[A-Za-z0-9][A-Za-z0-9._-]{0,180}$/;
export const MAX_PFADE=60;

export async function sha256Hex(text){
  const bytes=new TextEncoder().encode(String(text));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
export function schluesselForm(token){return typeof token==="string"&&TOKEN.test(token)}

// Ein Pfad hat die Form des Desktops: <Besitzer>/<Projekt>/<Ordner oder «vorschau»>/<Dateiname>.
export function pfadErlaubt(pfad,{besitzer,projekte}){
  if(typeof pfad!=="string"||pfad.length>400||pfad.includes(".."))return false;
  const teile=pfad.split("/");
  if(teile.length!==4)return false;
  const [b,p,o,n]=teile;
  if(b!==besitzer||!UUID.test(p)||!(projekte||[]).includes(p))return false;
  if(o!=="vorschau"&&!UUID.test(o))return false;
  return DATEINAME.test(n);
}

export function pruefePfade(pfade,schluessel){
  if(!Array.isArray(pfade)||!pfade.length||pfade.length>MAX_PFADE)return {fehler:"invalid_paths"};
  for(const p of pfade)if(!pfadErlaubt(p,schluessel))return {fehler:"path_not_allowed"};
  return {pfade:[...new Set(pfade)]};
}
