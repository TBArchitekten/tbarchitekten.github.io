/* TBA Office · Anleitungen lesen (23.12.2026, Claude; Gari: «un Ordner para Anleitungen que sale en todos los Desktops … así es fácil de
   encontrarlas todas en un mismo lugar»; «hacer con todos los Anleitungen un “Buch“ de Office en donde está todo adentro»). Die Liste steht in
   anleitungen.json (dieselbe, die der Assistent liest), die Texte in docs/*.md und in den großen Anleitungen (*-hilfe.html). Hier: Kapitel
   zählen, suchen und aus Markdown Seiten machen. Rein, ohne DOM. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TBA_ANLEITUNG=api})(typeof globalThis!=='undefined'?globalThis:null,function(){
'use strict';
// Die Reihenfolge, in der man sie braucht; zuletzt, was man selten nachschlägt.
const GRUPPEN=[['anfang','Anfangen'],['termine','Termine und Aufgaben'],['phasen','Die Leistungsphasen'],['entwurf','Entwurf und Baurecht'],['austausch','Austausch und Projektwissen'],['kosten','Kosten und Vergabe'],['bemusterung','Bemusterung'],['assistent','Assistent, Claude und ChatGPT'],['muster','Hintergrund zu den Mustern']];
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const falten=t=>s(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
const name=x=>s(x?.name||x?.titel);
/* Die Kapitel des Handbuchs → [{key,nr,titel,eintraege:[{…,nr:'3.2'}]}], ohne leere. nur: gezeigt werden diese Anleitungen, gezählt werden alle.
   Was kein Kapitel nennt, steht zuletzt. */
function kapitel(liste,nur=null){
  const da=new Map([...GRUPPEN,['weitere','Weitere']].map(([key,titel])=>[key,{key,titel,eintraege:[]}]));
  for(const x of liste||[])if(x&&x.id&&x.titel&&x.pfad)(da.get(x.gruppe)||da.get('weitere')).eintraege.push(x);
  const zeigen=nur&&new Set(nur.map(x=>x.id));
  return [...da.values()].filter(g=>g.eintraege.length).map((g,i)=>({...g,nr:i+1,eintraege:g.eintraege.map((x,j)=>({...x,nr:(i+1)+'.'+(j+1)})).filter(x=>!zeigen||zeigen.has(x.id))})).filter(g=>g.eintraege.length);
}
// Was davor und was danach kommt, über die Kapitel hinweg; dazu das eigene Kapitel.
function nachbarn(liste,id){
  const l=kapitel(liste).flatMap(g=>g.eintraege.map(x=>({...x,kapitel:g}))),i=l.findIndex(x=>x.id===id);
  return i<0?null:{hier:l[i],davor:l[i-1]||null,danach:l[i+1]||null};
}
// Jedes Wort muss vorkommen: im Namen, in der Zeile darunter, im Namen des Kapitels oder in den Stichworten.
const worteIn=t=>falten(t).split(/\s+/).filter(Boolean);
function suche(liste,text){
  const w=worteIn(text);if(!w.length)return [...(liste||[])];const gruppe=new Map(GRUPPEN);
  return (liste||[]).filter(x=>{const h=falten([x.name,x.titel,x.kurz,x.worte,gruppe.get(x.gruppe)].join(' '));return w.every(y=>h.includes(y))});
}
/* Fundstellen im Text. abschnitte: [{id,name,anker,titel,text}] → dieselben mit auszug, zuerst, wo die Überschrift passt. */
function stellen(abschnitte,text,max=12){
  const w=worteIn(text).filter(x=>x.length>2);if(!w.length)return [];const out=[];
  for(const [i,a] of (abschnitte||[]).entries()){
    const t=falten(a.titel),h=t+' '+falten(a.text);if(!w.every(y=>h.includes(y)))continue;
    out.push({a,i,punkte:w.filter(y=>t.includes(y)).length*10+Math.min(5,h.split(w[0]).length-1)});
  }
  out.sort((x,y)=>y.punkte-x.punkte||x.i-y.i);
  return out.slice(0,max).map(({a})=>({...a,auszug:auszug(a.text,w)}));
}
function auszug(text,w){
  const t=s(text).replace(/\s+/g,' ').trim(),f=falten(t);let i=-1;for(const y of w){i=f.indexOf(y);if(i>=0)break}
  if(f.length!==t.length)i=Math.min(Math.max(i,0),t.length); // ß und Ä verschieben die Stelle um Zeichen: Der Auszug beginnt am nächsten Wort
  const von=Math.max(0,i-60),a=von?t.indexOf(' ',von)+1:0,b=t.length>a+170?t.lastIndexOf(' ',a+170):t.length;
  return (a?'… ':'')+t.slice(a,b)+(b<t.length?' …':'');
}
const adresse=x=>'./anleitung.html?id='+encodeURIComponent(s(x?.id));

// ---------- Markdown → HTML; nur, was die Anleitungen brauchen ----------
const marke=t=>falten(t).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'abschnitt';
/* zeile: Verweise nur auf das Office und ins Netz. Nennt der Text eine Anleitung («docs/AUSTAUSCH.md»), wird daraus ihr Titel mit Verweis. */
function zeile(text,liste=[]){
  const nach=new Map((liste||[]).flatMap(x=>[[x.pfad,x],[x.pfad.split('/').pop(),x]])),halt=[],behalte=h=>'\u0000'+(halt.push(h)-1)+'\u0000';
  let t=s(text).replace(/`([^`]+)`/g,(m,c)=>{const [p,a]=c.split('#'),x=nach.get(p);return behalte(x?'<a href="'+esc(adresse(x)+(a?'#'+a:''))+'">'+esc(name(x))+'</a>':'<code>'+esc(c)+'</code>')});
  t=t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,n,u)=>{const [p,a]=u.split('#'),x=nach.get(p.replace(/^\.\//,''));
    const ziel=x?adresse(x)+(a?'#'+a:''):/^https:\/\//.test(u)?u:/^(\.\/)?[A-Za-z0-9_-]+\.html(#[\w-]+)?$/.test(u)?'./'+u.replace(/^\.\//,''):/^#[\w-]+$/.test(u)?u:'';
    return ziel?behalte('<a href="'+esc(ziel)+'"'+(/^https/.test(ziel)?' target="_blank" rel="noopener noreferrer"':'')+'>')+n+behalte('</a>'):n});
  t=t.replace(/(^|[\s(])(https:\/\/[^\s)<>]+[^\s)<>.,;:])/g,(m,v,u)=>v+behalte('<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(u.replace(/^https:\/\//,''))+'</a>'));
  t=esc(t).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g,'$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g,(m,i)=>halt[Number(i)]);
}
function bloecke(zeilen,liste){
  const out=[],leer=z=>!z.trim(),punkt=/^(\s*)([-*]|\d+[.)])\s+(.*)$/,tab=z=>/^\s*\|.*\|\s*$/.test(z);let i=0;
  const listeLesen=tiefe=>{ // eine Liste mit allem, was tiefer steht
    const m0=punkt.exec(zeilen[i]),geordnet=/\d/.test(m0[2]);let h=geordnet?'<ol>':'<ul>';
    while(i<zeilen.length){
      const m=punkt.exec(zeilen[i]);if(!m||m[1].length<tiefe)break;
      if(m[1].length>tiefe){h=h.replace(/<\/li>$/,'')+listeLesen(m[1].length)+'</li>';continue}
      let t=m[3];i++;while(i<zeilen.length&&!leer(zeilen[i])&&!punkt.test(zeilen[i])&&/^\s+\S/.test(zeilen[i]))t+=' '+zeilen[i++].trim();
      h+='<li>'+zeile(t,liste)+'</li>';
      let j=i;while(j<zeilen.length&&leer(zeilen[j]))j++;if(j>i&&j<zeilen.length&&punkt.test(zeilen[j])&&punkt.exec(zeilen[j])[1].length>=tiefe)i=j;
    }
    return h+(geordnet?'</ol>':'</ul>');
  };
  while(i<zeilen.length){
    const z=zeilen[i];
    if(leer(z)||/^\s*<!--.*-->\s*$/.test(z)){i++;continue}
    if(/^```/.test(z)){const b=[];i++;while(i<zeilen.length&&!/^```/.test(zeilen[i]))b.push(zeilen[i++]);i++;out.push('<pre><code>'+esc(b.join('\n'))+'</code></pre>');continue}
    const k=/^(#{3,6})\s+(.*)$/.exec(z);if(k){out.push('<h3 id="'+marke(k[2])+'">'+zeile(k[2],liste)+'</h3>');i++;continue}
    if(/^\s*(---+|\*\*\*+)\s*$/.test(z)){i++;continue}
    if(tab(z)&&/^\s*\|[\s:|-]+\|\s*$/.test(zeilen[i+1]||'')){
      const zellen=x=>x.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>zeile(c.trim().replace(/\\\|/g,'|'),liste));
      let h='<div class="a-tab-wrap"><table class="a-tab"><thead><tr>'+zellen(z).map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>';i+=2;
      while(i<zeilen.length&&tab(zeilen[i]))h+='<tr>'+zellen(zeilen[i++]).map(c=>'<td>'+c+'</td>').join('')+'</tr>';out.push(h+'</tbody></table></div>');continue;
    }
    if(/^\s*>/.test(z)){const b=[];while(i<zeilen.length&&/^\s*>/.test(zeilen[i]))b.push(zeilen[i++].replace(/^\s*>\s?/,''));out.push('<div class="hinweis">'+bloecke(b,liste)+'</div>');continue}
    if(punkt.test(z)){out.push(listeLesen(punkt.exec(z)[1].length).replace(/^<(ul|ol)>/,'<$1 class="a-liste">'));continue}
    const b=[];while(i<zeilen.length&&!leer(zeilen[i])&&!punkt.test(zeilen[i])&&!/^(#{1,6}\s|```|\s*>)/.test(zeilen[i])&&!tab(zeilen[i]))b.push(zeilen[i++].trim());
    if(b.length)out.push('<p>'+zeile(b.join(' '),liste)+'</p>');else i++;
  }
  return out.join('\n');
}
/* Eine Anleitung aus Markdown: der Titel, was davor steht, die Abschnitte. Abschnitte «Technik» (und alles nach der Zeile <!-- Technik -->)
   sind für die, die das Office bauen; die Seite klappt sie zu. */
const TECHNIK=/^(Technik|Dateien|Daten und Dateien)\b/;
function lies(markdown,liste=[]){
  const zeilen=s(markdown).replace(/\r/g,'').split('\n'),r={titel:'',vorspann:'',abschnitte:[],technik:[]},teile=[{titel:'',z:[]}];let technik=false;
  for(const z of zeilen){
    if(/^\s*<!--\s*Technik\s*-->\s*$/.test(z)){technik=true;teile.push({titel:'',z:[],technik});continue}
    const h=/^#\s+(.*)$/.exec(z);if(h&&!r.titel){r.titel=h[1].trim();continue}
    const a=/^##\s+(.*)$/.exec(z);if(a){teile.push({titel:a[1].trim(),z:[],technik:technik||TECHNIK.test(a[1].trim())});continue}
    teile[teile.length-1].z.push(z);
  }
  const ids=new Set(),id=t=>{let x=marke(t),n=2;while(ids.has(x))x=marke(t)+'-'+n++;ids.add(x);return x};
  for(const [i,t] of teile.entries()){const html=bloecke(t.z,liste);if(!i){r.vorspann=html;continue}if(!html&&!t.titel)continue;(t.technik?r.technik:r.abschnitte).push({id:t.titel?id(t.titel):'',titel:t.titel,html})}
  return r;
}
return Object.freeze({GRUPPEN,name,kapitel,nachbarn,suche,stellen,adresse,marke,zeile,lies,esc});
});
