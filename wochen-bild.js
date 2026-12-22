/* TBA Office · Bild der Wochen (22.12.2026, Claude): die Tabelle «Projekte mal Wochen» für wochen.html und die Vorschau eines
   neuen Projekts (projektbeginn.html). Je Zelle eine Säule: unten, was das Büro tut, oben, was andere tun; darüber die Abgaben
   und die Entscheidungen des Auftraggebers als Rauten. Jede Zelle nennt sich selbst (aria-label), die Tabelle ist also zugleich
   ihre eigene Liste. Rechnen: wochen-kern.js. */
(()=>{
'use strict';
const W=window.TBA_WOCHEN,esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zahl=(n,ein,mehr)=>n+' '+(n===1?ein:mehr);
const raute=(art,text='')=>'<i class="wo-raute '+art+'"'+(text?' title="'+esc(text)+'"':'')+'></i>';
function zelleText(z,w,liste,i){
  const e=w.ereignisse.filter(x=>x.art!=='stand');
  return z.nummer+' '+z.name+', KW '+liste[i].kw+': '+zahl(w.buero,'Vorgang','Vorgänge')+' im Büro'+(w.andere?', '+w.andere+' bei anderen':'')+(e.length?'; '+e.map(x=>(x.art==='abgabe'?'Abgabe ':'Entscheidung ')+x.name+' am '+W.tag(x.am)).join('; '):'');
}
const saeule=(b,a,max,klasse='')=>'<span class="wo-saeule'+klasse+'">'+(a?'<i class="andere" style="height:'+Math.max(2,Math.round(a/max*46))+'px"></i>':'')+(b?'<i class="buero" style="height:'+Math.max(2,Math.round(b/max*46))+'px"></i>':'')+'</span>';
/* o: {zeilen,liste,frei:[bool],gewaehlt:index|null,neu:id|null,klein:bool} */
function tabelle({zeilen,liste,frei=[],gewaehlt=null,neu=null,klein=false}){
  const max=Math.max(8,...zeilen.flatMap(z=>z.wochen.map(w=>w.buero+w.andere))),s=W.summe(zeilen,liste),gmax=Math.max(8,...s.map(x=>x.buero+x.andere));
  const monate=[];for(const w of liste){const l=monate.at(-1);if(l&&l.text===w.monat)l.n++;else monate.push({text:w.monat,kurz:w.monatKurz,n:1})}
  const k=i=>(i===0?' jetzt':'')+(frei[i]?' frei':'')+(gewaehlt===i?' gewaehlt':'')+(i&&liste[i].monat!==liste[i-1].monat?' neuer-monat':'');
  return '<table class="wo-tafel'+(klein?' klein':'')+'"><caption class="sr">Projekte und Kalenderwochen: Vorgänge, Abgaben und Entscheidungen</caption><thead><tr class="monate"><th scope="col" rowspan="2"><span class="sr">Projekt</span></th>'+monate.map((m,i)=>'<th scope="colgroup" colspan="'+m.n+'"'+(i?' class="neuer-monat"':'')+'>'+(m.n>1||(i===0&&!klein)?esc(m.n>2&&!klein?m.text:m.kurz):'')+'</th>').join('')+'</tr><tr class="kw">'+
    liste.map((w,i)=>'<th scope="col" class="'+k(i)+'" title="'+esc('KW '+w.kw+' · '+W.kurzTag(w.von)+' bis '+W.tag(w.freitag))+'">'+w.kw+'</th>').join('')+'</tr></thead><tbody>'+
    zeilen.map(z=>'<tr'+(neu===z.id?' class="neu"':'')+'><th scope="row"><b>'+esc(z.name)+'</b><span>'+esc(z.nummer)+'</span>'+(klein?'':z.phasen.map(p=>'<small>'+esc(p.name)+' bis '+W.tag(p.bis)+(p.entwurf?' · Entwurf':'')+'</small>').join(''))+'</th>'+
      z.wochen.map((w,i)=>{const e=w.ereignisse.filter(x=>x.art!=='stand'),t=zelleText(z,w,liste,i);return '<td class="'+k(i)+'"><button type="button" data-woche="'+i+'" data-projekt="'+esc(z.id)+'" aria-label="'+esc(t)+'" title="'+esc(t)+'"'+(klein?' tabindex="-1"':'')+'><span class="wo-rauten">'+e.slice(0,3).map(x=>raute(x.art)).join('')+'</span>'+saeule(w.buero,w.andere,max)+'</button></td>'}).join('')+'</tr>').join('')+
    (klein?'':'<tr class="summe"><th scope="row"><b>Alle zusammen</b><span>Vorgänge</span></th>'+s.map((x,i)=>'<td class="'+k(i)+'"><button type="button" data-woche="'+i+'" aria-label="KW '+liste[i].kw+', alle Projekte: '+zahl(x.buero,'Vorgang','Vorgänge')+' im Büro, '+x.andere+' bei anderen, '+zahl(x.abgaben,'Abgabe','Abgaben')+'"><span class="wo-zahl">'+(x.buero+x.andere||'')+'</span>'+saeule(x.buero,x.andere,gmax)+'</button></td>').join('')+'</tr>')+'</tbody></table>';
}
const legende=(klein=false)=>'<p class="wo-legende">'+(klein?'':'<span><i class="wo-muster buero"></i>Vorgänge im Büro</span><span><i class="wo-muster andere"></i>Vorgänge bei anderen</span>')+'<span>'+raute('abgabe')+'Abgabe</span><span>'+raute('entscheidung')+'Entscheidung des Auftraggebers</span></p>';
window.TBA_WOCHEN_BILD={tabelle,legende,raute,zahl};
})();
