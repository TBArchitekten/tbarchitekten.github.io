/* TBA Office · Nachrichten, der reine Kern (30.11.2026, Claude, auf Wunsch von Gari: «El chat que funcione como Slack o
   Teams, como tú prefieras»). Ohne DOM und ohne Netz, im Browser und in Node prüfbar: Tage und Uhrzeiten, Gruppen
   aufeinanderfolgender Nachrichten (wie Slack), Text mit Links und @Erwähnungen (immer erst maskiert), wen eine Nachricht
   erwähnt, die Vorschau in der Liste, Initialen und Dateigrößen.
   Wie ein Chat (07.12.2026, Gari: «que funcione más como un chat … poner emojis, responder, copiar»): Reaktionen (je
   Person ein Emoji) zusammengezählt mit den Namen, und der kurze Text eines Zitats. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.TBA_OFFICE_NACHRICHTEN_KERN=api;
})(typeof self!=='undefined'?self:this,function(){
'use strict';

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ZONE='Europe/Berlin';
const WOCHENTAGE=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MONATE=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];

// Datum in Berlin als {j, m, t, w} (Monat 1–12, Wochentag 0 = Sonntag).
function teile(iso){
  const d=new Date(iso);
  if(Number.isNaN(d.getTime()))return null;
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short'});
  const p=Object.fromEntries(f.formatToParts(d).map(x=>[x.type,x.value]));
  return {j:Number(p.year),m:Number(p.month),t:Number(p.day),w:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday)};
}
const tagSchluessel=iso=>{const p=teile(iso);return p?`${p.j}-${String(p.m).padStart(2,'0')}-${String(p.t).padStart(2,'0')}`:''};

// «Heute», «Gestern», «Montag, 30. November» (mit Jahr, wenn es nicht dieses ist).
function tagLabel(iso,jetzt=new Date()){
  const p=teile(iso),h=teile(jetzt);
  if(!p||!h)return '';
  const k=tagSchluessel(iso);
  if(k===tagSchluessel(jetzt))return 'Heute';
  const gestern=new Date(new Date(jetzt).getTime()-86400000);
  if(k===tagSchluessel(gestern))return 'Gestern';
  return `${WOCHENTAGE[p.w]}, ${p.t}. ${MONATE[p.m-1]}${p.j!==h.j?' '+p.j:''}`;
}

function uhrzeit(iso){
  const d=new Date(iso);
  if(Number.isNaN(d.getTime()))return '';
  return new Intl.DateTimeFormat('de-DE',{timeZone:ZONE,hour:'2-digit',minute:'2-digit'}).format(d);
}

// Aufeinanderfolgende Nachrichten derselben Person innerhalb von fünf Minuten an einem Tag sind eine Gruppe; dazwischen
// stehen die Tage. Erwartet die Nachrichten aufsteigend nach Zeit.
function gruppieren(nachrichten,jetzt=new Date()){
  const aus=[];let tag='',gruppe=null;
  for(const n of nachrichten||[]){
    const k=tagSchluessel(n.created_at);
    if(k!==tag){tag=k;gruppe=null;aus.push({typ:'tag',label:tagLabel(n.created_at,jetzt),schluessel:k})}
    const zuletzt=gruppe?gruppe.nachrichten[gruppe.nachrichten.length-1]:null;
    const nah=zuletzt&&new Date(n.created_at)-new Date(zuletzt.created_at)<=5*60000;
    if(gruppe&&gruppe.user_id===n.user_id&&nah){gruppe.nachrichten.push(n);continue}
    gruppe={typ:'gruppe',user_id:n.user_id,start:n.created_at,nachrichten:[n]};
    aus.push(gruppe);
  }
  return aus;
}

// Namen für Erwähnungen: der volle Name und, wenn eindeutig, der Vorname. Längere zuerst, damit «@Anna Maria» vor «@Anna» greift.
function namenListe(mitglieder){
  const liste=[];const vornamen=new Map();
  for(const m of mitglieder||[]){
    const name=String(m.name||'').trim();if(!name)continue;
    liste.push({user_id:m.user_id,name});
    const vor=name.split(/\s+/)[0];
    if(vor!==name)vornamen.set(vor,vornamen.has(vor)?null:m.user_id);
  }
  for(const [vor,uid] of vornamen)if(uid&&!liste.some(x=>x.name===vor))liste.push({user_id:uid,name:vor});
  return liste.sort((a,b)=>b.name.length-a.name.length);
}
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// Wen erwähnt ein Text: «@Name» an einer Wortgrenze, für Personen aus dem Chat.
function erwaehnungenAus(text,mitglieder){
  const t=String(text||''),ids=new Set();
  for(const {user_id,name} of namenListe(mitglieder)){
    const re=new RegExp('(^|[\\s(])@'+reEsc(name)+'(?=$|[\\s.,;:!?)])','u');
    if(re.test(t))ids.add(user_id);
  }
  return [...ids];
}

// Text → HTML: erst maskieren, dann Links (nur http und https) und Erwähnungen; Zeilenumbrüche bleiben.
function textHtml(text,mitglieder,ich=null){
  let h=esc(String(text||''));
  h=h.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  for(const {user_id,name} of namenListe(mitglieder)){
    const re=new RegExp('(^|[\\s(])@'+reEsc(esc(name))+'(?=$|[\\s.,;:!?)<])','gu');
    h=h.replace(re,(_,vor)=>`${vor}<span class="nn-erwaehnung${user_id===ich?' nn-ich':''}">@${esc(name)}</span>`);
  }
  return h.replace(/\n/g,'<br>');
}

// Tippt jemand gerade eine Erwähnung? Liefert den Anfang und das Gesuchte, sonst null.
function erwaehnungImGange(text,cursor){
  const vor=String(text||'').slice(0,cursor);
  const m=/(^|[\s(])@([\p{L}\p{N}._-]{0,30})$/u.exec(vor);
  return m?{start:vor.length-m[2].length-1,suche:m[2]}:null;
}
function vorschlaege(mitglieder,suche,ich){
  const s=String(suche||'').toLowerCase();
  return (mitglieder||[]).filter(m=>{
    const name=String(m.name||'').toLowerCase();
    return m.user_id!==ich&&!!name&&(name.startsWith(s)||name.split(/\s+/).some(w=>w.startsWith(s)));
  }).slice(0,6);
}

function initialen(name){
  const w=String(name||'').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0]||'?')+(w.length>1?w[w.length-1][0]:'')).toUpperCase();
}

// Die Vorschau in der Liste: «Du: …», «Antonia: …», «Gelöscht», «Datei».
function vorschau(letzte,ich,namen){
  if(!letzte)return 'Noch keine Nachricht';
  const wer=letzte.user_id===ich?'Du':(String(namen?.[letzte.user_id]||'').split(/\s+/)[0]||'Jemand');
  if(letzte.geloescht)return `${wer}: Nachricht gelöscht`;
  const text=String(letzte.text||'').replace(/\s+/g,' ').trim();
  return `${wer}: ${text||(letzte.dateien?'Datei':'…')}`.slice(0,120);
}

function groesse(bytes){
  const b=Number(bytes)||0;
  if(b<1024)return b+' B';
  if(b<1048576)return Math.round(b/1024)+' KB';
  return (b/1048576).toFixed(1).replace('.',',')+' MB';
}

// Nachrichten zusammenführen (nach Kennung), aufsteigend nach Zeit; Neueres ersetzt Älteres.
function zusammen(alt,neu){
  const map=new Map((alt||[]).map(n=>[n.id,n]));
  for(const n of neu||[])map.set(n.id,{...map.get(n.id),...n});
  return [...map.values()].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)||String(a.id).localeCompare(String(b.id)));
}

// Reaktionen: dieselben schnellen wie im Chat mit dem Assistenten, dazu eine kleine Auswahl für «+».
const REAKTIONEN_SCHNELL=Object.freeze(['💗','👍','👎','😂','‼️','✅']);
const REAKTIONEN_MEHR=Object.freeze(['❤️','🙏','👏','🔥','🎉','💯','👀','🤝','💪','🙌','😊','😅','🙈','🤔','😮','😢','👌','✌️',
  '☕','💡','📌','📐','✏️','📎','⏰','✔️','❌','⚠️','🏗️','🏠']);
// {user_id: emoji} → [{emoji, anzahl, ich, namen}], die häufigsten zuerst; «Du» steht vorn.
function reaktionenListe(reaktionen,ich,namen){
  const aus=new Map();
  for(const [uid,emoji] of Object.entries(reaktionen&&typeof reaktionen==='object'&&!Array.isArray(reaktionen)?reaktionen:{})){
    if(typeof emoji!=='string'||!emoji.trim())continue;
    const e=aus.get(emoji)||{emoji,anzahl:0,ich:false,namen:[]};
    e.anzahl++;
    if(uid===ich){e.ich=true;e.namen.unshift('Du')}
    else e.namen.push(String(namen?.[uid]||'Ehemaliges Mitglied').trim().split(/\s+/)[0]);
    aus.set(emoji,e);
  }
  return [...aus.values()].sort((a,b)=>b.anzahl-a.anzahl);
}
// Der kurze Text eines Zitats: der Anfang der Nachricht, sonst ihre erste Datei; gelöscht heißt gelöscht.
function zitatKurz(n,max=140){
  if(!n)return '';
  if(n.geloescht_am)return 'Nachricht gelöscht';
  const t=String(n.text||'').replace(/\s+/g,' ').trim();
  if(t)return t.length>max?t.slice(0,max-1).trimEnd()+' …':t;
  const d=Array.isArray(n.dateien)?n.dateien[0]:null;
  return d?'Datei: '+(d.name||'Datei'):'';
}

const sicherDateiname=name=>String(name||'datei').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,150)||'datei';

return Object.freeze({esc,tagLabel,uhrzeit,gruppieren,namenListe,erwaehnungenAus,textHtml,erwaehnungImGange,vorschlaege,
  initialen,vorschau,groesse,zusammen,sicherDateiname,tagSchluessel,REAKTIONEN_SCHNELL,REAKTIONEN_MEHR,reaktionenListe,zitatKurz});
});
