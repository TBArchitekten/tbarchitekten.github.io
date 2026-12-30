/* TBA Office · Konnektoren für verbundene Apps (30.12.2026, Claude).
   Ein Konnektor ist die Tür, durch die ein anderer Assistent ins Office schaut. Hier steht, was beide brauchen:
   - wer fragt: die Person, für die sich die App angemeldet hat;
   - der Ausweis des Konnektors für die Muster: Die Datenbank nimmt Anfragen einer verbundenen App nur an, wenn ihr Konnektor sie stellt
     (Migration 20261230093000). Der Wert entsteht in der Datenbank und verlässt den Server nicht. */
import {connectedApp} from "../_shared/connected-app.mjs";
export const KOPF="x-office-konnektor";
const ZEHN_MINUTEN=600000,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const speicher={wert:"",bis:0};
/** Der Ausweis, höchstens zehn Minuten gemerkt; "" solange es keinen gibt (dann gilt nur, was ohne Ausweis geht). */
export async function ausweis(dienst,jetzt=Date.now()){
  if(speicher.wert&&speicher.bis>jetzt)return speicher.wert;
  const {data,error}=await dienst.from("isabella_runtime_secrets").select("value").eq("key","office_muster_konnektor").maybeSingle();
  if(error)console.error("Office connector pass unavailable",error.code||error.message);
  speicher.wert=data?.value||"";speicher.bis=speicher.wert?jetzt+ZEHN_MINUTEN:0;
  return speicher.wert;
}
/** Der Kopf für die Anfragen des Konnektors. @param {string} wert @returns {Record<string,string>} */
export function ausweisKopf(wert){return wert?{[KOPF]:wert}:{}}
/**
 * Für wen die App fragt: {id} oder null. Der Anmeldedienst beantwortet das für verbundene Apps unter /oauth/userinfo; die Auskunft für
 * Personen (/user) nimmt ihre Tokens nur noch vorläufig an. Gefragt wird zuerst dort, wo es immer ging.
 */
export async function werFragt(sb,token,{url,key,holen=fetch}){
  const {data}=await sb.auth.getUser(token);
  if(data?.user?.id)return {id:data.user.id};
  if(!connectedApp(token))return null;
  try{
    const r=await holen(url+"/auth/v1/oauth/userinfo",{headers:{apikey:key,Authorization:"Bearer "+token}});
    const sub=r.ok?(await r.json())?.sub:null;
    return UUID.test(sub||"")?{id:sub}:null;
  }catch{return null}
}
