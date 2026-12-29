/* TBA Office · Modell: der Reiter «Räume» (26.12.2026; mit den Belägen seit 29.12.2026, Claude, Auftrag Gari). Der Grundriss in den Farben seiner Nutzung oder der Beläge,
   die die Muster der Entscheidungsliste vorsehen, je Strategie. Daneben die Fläche jedes Belags, wie das Modell sie misst, gegen die der Liste. Ein Raum bekommt einen
   anderen Belag, indem man ihn hier wählt; Zonen und Flächen gehen auf Wunsch in die Liste. Zugeordnet wird in modell-belaege.js.
   window.TBA_MODELL_RAEUME.einrichten({sb, stand, bild, geschoss, schnitt, ton, kennung, daten, farben, farbe, darf, team, tabelle, melde, oeffne}) → Reiter */
(function(root){
'use strict';
const B=root.TBA_MODELL_BELAEGE,FE=root.TBA_FENSTER,ZEILEN='office_projektdokument_zeilen',FELDER='id,nr,daten,server_revision';
const s=v=>v===null||v===undefined?'':String(v),esc=t=>s(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const de=(n,k=1)=>Number(n).toLocaleString('de-DE',{minimumFractionDigits:k,maximumFractionDigits:k}).replace(/^-/,'−'),viele=(n,e,p)=>n.toLocaleString('de-DE')+' '+(n===1?e:p),qm=l=>l.reduce((n,r)=>n+(r.flaeche||0),0);
// Ein Belag ohne Farbe und ohne Foto bekommt den Ton seines Materials; ist der vergeben oder das Material unbekannt, den nächsten freien
const MATERIAL=[[/eiche|esche|holz|parkett|diele|kork/i,'--m-stift-sand'],[/terrazzo|kalkstein|travertin/i,'--m-stift-grau1'],[/estrich|beton|zement/i,'--m-stift-grau2'],[/feinstein|fliese|naturstein|granit|schiefer/i,'--m-stift-grau3'],[/teppich|velours/i,'--m-stift-himmel'],[/lino|kautschuk|vinyl/i,'--m-stift-oliv'],[/beschichtung|epoxid/i,'--m-stift-rosa']],
  TOENE=['--m-stift-sand','--m-stift-himmel','--m-stift-oliv','--m-stift-rosa','--m-stift-grau2','--m-stift-gelb','--m-stift-grau3','--m-stift-violett','--m-stift-grau1','--m-stift-braun'];
function toene(l){const da=new Set(),out=new Map();for(const m of l){const w=MATERIAL.find(([q])=>q.test(m.name))?.[1],t=w&&!da.has(w)?w:TOENE.find(x=>!da.has(x)&&x!==w)||w||TOENE[0];da.add(t);out.set(m.id,t)}return out}
const rund=x=>{const k=x<1000?10:x<20000?100:x<200000?500:1000;return (Math.round(x/k)*k).toLocaleString('de-DE')},vonBis=k=>rund(k[0])===rund(k[1])?'rund '+rund(k[0])+' €':rund(k[0])+' bis '+rund(k[1])+' €';

function einrichten(o){
  const {sb,ton}=o,wartet=new Map();let frage='nutzung',nur='',reihe=Promise.resolve();
  const name=r=>[r.nr,r.name].filter((q,i,z)=>q&&z.indexOf(q)===i).join(' ')||'Raum ohne Namen';
  function raeume(){const m=o.stand();return m.raeumeMitZonen=m.raeumeMitZonen||m.e.haus.raeume.map(r=>({...r,key:o.kennung(r.id),zonen:m.e.modell.raeume.find(x=>x.id===r.id)?.zonen||[]}))}
  const muster=()=>{const d=o.daten();return d?B.belaege(d.entscheidungen,d.produkte):[]},st=()=>frage==='A'||frage==='B'?frage:'',belag=()=>frage!=='nutzung';
  const farbe=(m,l)=>o.farbe(m.produkt)||ton(toene(l.filter(x=>!o.farbe(x.produkt))).get(m.id)),nutzung=r=>ton(r.aussen?'--m-success-soft':r.aufenthalt?'--m-attention-soft':'--m-fill');

  /* ---------- Die Seite ---------- */
  function seite(){
    const l=raeume();if(!l.length)return '<h2>Keine Räume</h2><p>Das Modell enthält keine Räume. In Archicad sind es die Raumflächen; der Übersetzer muss sie mitgeben.</p><p class="mo-wege"><a href="./kostenberechnung-hilfe.html#ac-flaechen" target="_blank" rel="noopener">Regel des Büros</a></p>';
    const mu=muster(),innen=l.filter(r=>!r.aussen),aussen=l.filter(r=>r.aussen),strat=B.strategien(mu);if(belag()&&!mu.length)frage='nutzung';if(belag()&&!strat.includes(st()))frage=strat[0]||'belag';
    const b=belag()?B.bilanz(l,mu,st()):null;
    return '<div data-ra>'+(mu.length?'<div class="bt-fragen ra-fragen" role="group" aria-label="Den Grundriss färben nach">'+[['nutzung','Nutzung'],...strat.map(x=>[x||'belag',x?'Beläge '+x:'Beläge'])].map(([k,n])=>'<button type="button" data-mo="ra-frage" data-wert="'+k+'" aria-pressed="'+(k===frage)+'">'+n+'</button>').join('')+'</div>':'')+
      (b?kopf(b,mu,l,strat):'<p class="mo-summe"><b>'+de(qm(innen))+' m²</b> in '+viele(innen.length,'Raum','Räumen')+(aussen.length?', dazu '+de(qm(aussen))+' m² außen':'')+'</p>')+tafeln(l,b,mu)+
      '<p class="mo-los">'+(b&&o.darf()&&B.abweichend(l,mu).length?'<button type="button" class="btn" data-mo="ra-liste">Flächen in die Liste</button>':'')+'<button type="button" class="btn" data-mo="raum-excel">Als Excel</button></p></div>';
  }
  const kosten=z=>z.filter(x=>x.kosten).reduce((a,x)=>[a[0]+x.kosten[0],a[1]+x.kosten[1]],[0,0]),produkt=m=>{const p=o.daten().produkte.find(x=>x.id===m.produkt);return p?[p.name,p.hersteller].filter(Boolean).join(', '):''};
  function kopf(b,mu,l,strat){
    const z=b.zeilen.filter(x=>x.flaeche||x.dazu||x.liste),k=kosten(z),andere=strat.filter(x=>x&&x!==st()).map(x=>[x,kosten(B.bilanz(l,mu,x).zeilen)]).filter(x=>x[1][1]);
    const knopf=(wert,farbe,titel,flaeche,mehr)=>'<li><button type="button" data-mo="ra-nur" data-wert="'+esc(wert)+'" aria-pressed="'+(nur===wert)+'"><i class="bt-farbe"'+(farbe?' style="background:'+esc(farbe)+'"':'')+' aria-hidden="true"></i><span>'+titel+'</span><em>'+de(flaeche)+' m²</em>'+(mehr.length?'<small>'+mehr.join(' · ')+'</small>':'')+'</button>';
    return '<p class="mo-summe"><b>'+de(z.reduce((a,x)=>a+x.flaeche,0))+' m²</b> Beläge'+(k[1]?', '+vonBis(k):'')+'</p>'+(andere.length&&k[1]?'<p class="meta ra-andere">'+andere.map(([x,v])=>'Beläge '+x+': '+vonBis(v)).join(' · ')+'</p>':'')+'<ul class="ra-belaege">'+z.map(x=>
      knopf(x.m.id,farbe(x.m,mu),'<b>'+esc(x.m.code)+'</b> '+esc(x.m.name),x.flaeche,[x.kosten&&x.flaeche?esc(vonBis(x.kosten)):'',x.dazu?'dazu '+de(x.dazu)+' m²':'',x.anders?'<span class="achtung">in der Liste '+de(x.liste,x.liste%1?1:0)+' m²</span>':''].filter(Boolean))+
        (nur===x.m.id?'<p>'+[esc(produkt(x.m)),'<button type="button" class="mo-link" data-mo="bt-entscheidung" data-wert="'+esc(x.m.id)+'">Nr. '+esc(x.m.nr)+' in der Liste</button>'].filter(Boolean).join('<br>')+'</p>':'')+'</li>').join('')+
      (b.ohne.length?knopf('ohne','','ohne Belag',qm(b.ohne),[viele(b.ohne.length,'Raum','Räume')])+'</li>':'')+(b.doppelt.length?knopf('doppelt','','<span class="achtung">zweimal in der Liste</span>',qm(b.doppelt),[viele(b.doppelt.length,'Raum','Räume')])+'</li>':'')+'</ul>';
  }
  const gemeint=(r,b)=>!nur||!b||(nur==='ohne'?b.ohne.includes(r):nur==='doppelt'?b.doppelt.includes(r):b.wo.get(r.key)?.m.id===nur);
  function tafeln(l,b,mu){
    const reihe=o.stand().e.modell.geschosse.map(g=>g.name),je=new Map();for(const r of l){if(!gemeint(r,b))continue;if(!je.has(r.geschoss))je.set(r.geschoss,[]);je.get(r.geschoss).push(r)}if(!je.size)return '<p class="meta">Kein Raum im Modell.</p>';
    const wahl=b?mu.filter(m=>!st()||!m.strategien.length||m.strategien.includes(st())):[],darf=o.darf();
    const hoehe=r=>r.hoehe?(r.schraeg?'<span title="Schräge Decke, im Mittel">~ </span>':'')+de(r.hoehe,2)+' m':'';
    const mit=r=>{const x=b.wo.get(r.key),jetzt=wartet.get(st()+'|'+r.key)??x?.m.id;return (darf?'<select data-ra-belag="'+esc(r.key)+'" aria-label="Belag '+esc(name(r))+'"><option value="">ohne</option>'+wahl.map(m=>'<option value="'+esc(m.id)+'"'+(jetzt===m.id?' selected':'')+'>'+esc(m.code+' '+m.name)+'</option>').join('')+'</select>':esc(x?x.m.code+' '+x.m.name:''))+(x?.andere.length?'<small class="achtung">auch '+esc(x.andere.map(m=>m.code).join(', '))+'</small>':'')};
    return [...je].sort((a,c)=>reihe.indexOf(a[0])-reihe.indexOf(c[0])).map(([g,x])=>'<table class="mo-tafel'+(b?' ra-tafel':'')+'"><caption>'+esc(g||'ohne Geschoss')+'<span>'+de(qm(x.filter(r=>!r.aussen)))+' m²</span></caption><thead class="mo-vh"><tr><th>Raum</th><th>Fläche</th><th>'+(b?'Belag':'Lichte Höhe')+'</th></tr></thead><tbody>'+
      x.sort((a,c)=>a.nr.localeCompare(c.nr,'de',{numeric:true})||a.name.localeCompare(c.name,'de')).map(r=>'<tr><th scope="row"><button type="button" class="mo-link" data-mo="raum" data-wert="'+r.id+'">'+esc(name(r))+'</button></th><td>'+(r.flaeche?de(r.flaeche)+' m²':'')+'</td><td>'+(b?mit(r):hoehe(r))+'</td></tr>').join('')+'</tbody></table>').join('');
  }

  /* ---------- Der Grundriss ---------- */
  const etagen=()=>{const m=o.stand();return m.e.modell.geschosse.filter(x=>m.e.modell.raeume.some(r=>r.geschoss===x.id))};
  function zeige(){
    const bild=o.bild();if(!bild)return;const m=o.stand(),g=etagen().find(x=>String(x.id)===s(o.geschoss()));
    if(!g){const l=etagen(),erstes=l.find(x=>/^(?:erdgeschoss|eg)(?![a-z])/i.test(x.name))||l[0];if(erstes)o.schnitt(erstes.id);return}
    const mu=muster(),b=belag()?B.bilanz(raeume(),mu,st()):null,kurz=x=>x.length>18?x.slice(0,17)+'…':x;
    bild.raeume(raeume().filter(r=>m.e.modell.raeume.find(x=>x.id===r.id)?.geschoss===g.id).map(r=>{const x=b?.wo.get(r.key);return {id:r.id,farbe:!b?nutzung(r):x&&gemeint(r,b)?farbe(x.m,mu):ton(r.aussen?'--m-success-soft':'--m-paper'),name:kurz(r.name||r.nr),mass:[x?.m.code,r.flaeche?de(r.flaeche)+' m²':''].filter(Boolean).join(' · ')}}));
    if(b)void o.farben().then(neu=>{if(neu)frisch()});
  }
  function frisch(){const e=document.querySelector('[data-ra]');if(!e)return;const a=document.activeElement,w=a?.dataset?.raBelag,k=e.contains(a)&&a.dataset.mo;e.outerHTML=seite();zeige();const wieder=w?'[data-ra-belag="'+CSS.escape(w)+'"]':k?'[data-ra] [data-mo="'+k+'"]'+(a.dataset.wert?'[data-wert="'+CSS.escape(a.dataset.wert)+'"]':''):'';if(wieder)document.querySelector(wieder)?.focus({preventScroll:true})}
  /* Der Weg aus der Entscheidungsliste und der Produktbibliothek: nur die Räume, um die es dort geht. false, wenn es keine sind. */
  function hin(z){
    if(!z.entscheidung&&!z.produkt)return false;const l=raeume(),mu=muster(),m=mu.find(x=>z.entscheidung?x.id===z.entscheidung:x.produkt===z.produkt);if(!m)return false;
    for(const x of B.strategien(mu)){const r=B.bilanz(l,mu,x).zeilen.find(q=>q.m===m)?.raeume||[];if(!r.length)continue;frage=x||'belag';nur=m.id;const wo=etagen().map(g=>[g,qm(r.filter(q=>q.geschoss===g.name))]).sort((a,b)=>b[1]-a[1])[0]?.[0];return {geschoss:wo?.id??''}}return false;
  }

  /* ---------- In die Liste ---------- */
  // Eines nach dem anderen. Vor dem Schreiben zählt, was jetzt in der Liste steht; hat jemand inzwischen dieselbe Zeile geändert, wird einmal neu gerechnet.
  async function holeNeu(){const d=o.daten(),r=await sb.from(ZEILEN).select(FELDER).in('id',muster().map(m=>m.id)).limit(1000);if(r.error)throw Error(r.error.message);for(const z of r.data||[])setzeZeile(z,d)}
  const setzeZeile=(z,d=o.daten())=>{const i=d.entscheidungen.findIndex(x=>x.id===z.id);if(i>=0)d.entscheidungen[i]=z;const m=o.stand();if(m)m.verbund=null};
  const schreibe=(was,gut)=>reihe=reihe.then(async()=>{
    if(!await o.team()){wartet.clear();frisch();return}
    try{
      for(let mal=1;;mal++){
        await holeNeu();let alle=true;for(const {id,patch} of was()){const z=o.daten().entscheidungen.find(x=>x.id===id),r=await sb.from(ZEILEN).update({daten:{...z.daten,muster:{...(z.daten?.muster||{}),...patch}}}).eq('id',id).eq('server_revision',z.server_revision).select(FELDER);if(r.error)throw Error(r.error.message);if(!r.data?.length){alle=false;break}setzeZeile(r.data[0])}
        if(alle)break;if(mal===2)throw Error('geändert');
      }
      o.melde(gut);
    }catch(e){wartet.clear();console.warn('Beläge',e?.message);o.melde(e?.message==='geändert'?'Nicht gespeichert: Gerade ändert jemand anderes diese Entscheidung.':'Nicht gespeichert. Bitte noch einmal versuchen.',true)}frisch();
  });
  function waehle(e){const t=e.target;if(!t.matches?.('[data-ra-belag]'))return false;const key=t.dataset.raBelag,wert=t.value,welche=st(),k=welche+'|'+key;wartet.set(k,wert);void schreibe(()=>{const l=B.setze(raeume(),muster(),welche,key,wert);if(wartet.get(k)===wert)wartet.delete(k);return l.map(x=>({id:x.id,patch:{raeume:x.raeume}}))},'Gespeichert, für das ganze Team.');return true}
  const standText=()=>{const x=/^(\d{4})-(\d\d)-(\d\d)/.exec(s(o.stand().e.modell.datei.erstellt));return x?x[3]+'.'+x[2]+'.'+x[1]:''},abweichend=()=>B.abweichend(raeume(),muster(),{stand:standText()});
  async function inListe(){
    const l=abweichend();if(!l.length)return;const ids=l.map(x=>x.m.id);
    if(!await FE.ja('Zonen und Flächen nach dem Modell?',{text:l.map(({m,neu})=>m.code+' '+m.name+'\nbisher: '+([m.zonenText,m.flaecheText].filter(Boolean).join(', ')||'nichts')+'\nneu: '+neu.zonen+', '+neu.flaeche+(neu.fehlt.length?'\nim Modell nicht gefunden: '+neu.fehlt.join(', '):'')).join('\n\n'),knopf:'In die Liste'}))return;
    await schreibe(()=>abweichend().filter(x=>ids.includes(x.m.id)).map(({m,neu})=>({id:m.id,patch:{zonen:neu.zonen,flaeche:neu.flaeche}})),'Steht in der Entscheidungsliste.');
  }

  function excel(){
    const l=raeume(),mu=muster(),strat=mu.length?B.strategien(mu):[],wo=strat.map(x=>B.ordne(l,mu,x));
    o.tabelle('Räume',{titel:'Räume aus dem Modell',koepfe:['Geschoss','Nr.','Raum','Kategorie','Fläche m²','Lichte Höhe m','Fenster m²',...strat.map(x=>x?'Belag '+x:'Belag')],breiten:[20,10,30,20,12,14,12,...strat.map(()=>26)],
      zeilen:l.map(r=>[r.geschoss,r.nr,r.name,r.kategorie,r.flaeche?de(r.flaeche,2):'',r.hoehe?de(r.hoehe,2):'',r.fenster?de(r.fenster,2):'',...wo.map(w=>{const x=w.get(r.key);return x?x.m.code+' '+x.m.name:''})])});
  }
  const TUN={'ra-frage':k=>{frage=k.dataset.wert;nur='';frisch()},'ra-nur':k=>{nur=nur===k.dataset.wert?'':k.dataset.wert;frisch()},'ra-liste':()=>void inListe(),'raum-excel':excel};
  return Object.freeze({seite,zeige,waehle,hin,TUN});
}
root.TBA_MODELL_RAEUME=Object.freeze({einrichten});
})(window);
