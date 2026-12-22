/* TBA Office · Kleine PDF ohne Bibliothek (22.12.2026, Claude): Text, Linien und Flächen, und daraus eine Liste als Blatt mit
   dem Kopf des Büros (die Planliste einer Ausgabe). Schriften Helvetica und Helvetica-Bold, Zeichensatz WinAnsi: Umlaute, ß, €,
   «», – und ² gehen, andere Zeichen werden zu «?». Maße in Punkten, Ursprung oben links.
   Ohne DOM: im Browser window.TBA_PDF_BLATT, in Node module.exports (Tests). */
(function(root){
'use strict';
const s=v=>v===undefined||v===null?'':String(v);
const BREITEN=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const MEHR={'Ä':667,'Ö':778,'Ü':722,'ä':556,'ö':556,'ü':556,'ß':611,'–':556,'—':1000,'·':278,'•':350,'«':556,'»':556,'²':333,'³':333,'€':556,'°':400,'×':584,'„':333,'“':333,'”':333,'’':222,'…':1000,'≥':549,'→':1000};
const WIN={'€':0x80,'‚':0x82,'„':0x84,'…':0x85,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'™':0x99,'œ':0x9c,'Ÿ':0x9f};
const ERSATZ={'→':'>','−':'-','≥':'>=','≤':'<=','\u00a0':' ','\u202f':' ','\u2009':' '};
function weite(t,g,fett=false){let w=0;for(const z of s(t)){const c=z.codePointAt(0);w+=c>=32&&c<127?BREITEN[c-32]:MEHR[z]??556}return w*g/1000*(fett?1.065:1)}
// Text als PDF-Zeichenkette in WinAnsi
function kette(t){
  let o='(';
  for(let z of s(t).normalize('NFC')){
    z=ERSATZ[z]??z;
    for(const y of z){const c=y.codePointAt(0),b=c<256&&!(c>=0x80&&c<0xa0)?c:WIN[y]??63;
      o+=b===40||b===41||b===92?'\\'+String.fromCharCode(b):b<32||b>126?'\\'+b.toString(8).padStart(3,'0'):String.fromCharCode(b)}
  }
  return o+')';
}
const zahl=n=>(Math.round(n*100)/100).toString();
// Hochgestellte Zwei und Drei als kleine Ziffer: nicht jede Ersatzschrift kennt das Zeichen.
const schreibe=(t,F,g)=>s(t).split(/([²³])/).filter(Boolean).map(x=>/^[²³]$/.test(x)?'/F'+F+' '+zahl(g*.6)+' Tf '+zahl(g*.36)+' Ts '+kette(x==='²'?'2':'3')+' Tj 0 Ts /F'+F+' '+zahl(g)+' Tf':kette(x)+' Tj').join(' ');
// Zeilen, die in eine Breite passen; ein zu langes Wort (eine Plannummer) wird an der Grenze geteilt.
function umbruch(t,breite,g,fett=false){
  const aus=[];
  for(const absatz of s(t).split('\n')){
    let z='';
    for(let w of absatz.split(/\s+/).filter(Boolean)){
      while(weite(w,g,fett)>breite){let n=w.length;while(n>1&&weite(w.slice(0,n),g,fett)>breite)n--;if(z){aus.push(z);z=''}aus.push(w.slice(0,n));w=w.slice(n)}
      const v=z?z+' '+w:w;if(weite(v,g,fett)<=breite)z=v;else{aus.push(z);z=w}
    }
    aus.push(z);
  }
  return aus.length?aus:[''];
}
/* seiten: [{breite,hoehe,teile:[{art:'text',x,y,s,g,fett,farbe}|{art:'linie',x1,y1,x2,y2,dick,farbe}|{art:'flaeche',x,y,b,h,farbe}]}];
   farbe 0 (schwarz) bis 1 (weiß) oder [r,g,b]; y ist die Grundlinie des Textes. → Uint8Array */
function pdf(seiten,{titel=''}={}){
  const o=[],neu=t=>{o.push(t);return o.length};
  const f=(c,fuell)=>Array.isArray(c)?c.map(zahl).join(' ')+(fuell?' rg':' RG'):zahl(c??0)+(fuell?' g':' G');
  neu('');neu('');
  const n1=neu('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'),n2=neu('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
  const nr=[];
  for(const p of seiten){
    const H=p.hoehe,c=p.teile.map(t=>t.art==='text'?'BT '+f(t.farbe,true)+' /F'+(t.fett?2:1)+' '+zahl(t.g)+' Tf '+zahl(t.x)+' '+zahl(H-t.y)+' Td '+schreibe(t.s,t.fett?2:1,t.g)+' ET':
      t.art==='linie'?f(t.farbe,false)+' '+zahl(t.dick??.5)+' w '+zahl(t.x1)+' '+zahl(H-t.y1)+' m '+zahl(t.x2)+' '+zahl(H-t.y2)+' l S':
      f(t.farbe,true)+' '+zahl(t.x)+' '+zahl(H-t.y-t.h)+' '+zahl(t.b)+' '+zahl(t.h)+' re f').join('\n');
    const inhalt=neu('<</Length '+c.length+'>>\nstream\n'+c+'\nendstream');
    nr.push(neu('<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+zahl(p.breite)+' '+zahl(H)+']/Resources<</Font<</F1 '+n1+' 0 R/F2 '+n2+' 0 R>>>>/Contents '+inhalt+' 0 R>>'));
  }
  const info=neu('<</Title '+kette(titel)+'/Producer(TBA Office)>>');
  o[0]='<</Type/Catalog/Pages 2 0 R/Lang(de-DE)>>';o[1]='<</Type/Pages/Count '+nr.length+'/Kids['+nr.map(n=>n+' 0 R').join(' ')+']>>';
  let t='%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';const stellen=[];
  o.forEach((x,i)=>{stellen.push(t.length);t+=(i+1)+' 0 obj\n'+x+'\nendobj\n'});
  const ab=t.length;t+='xref\n0 '+(o.length+1)+'\n0000000000 65535 f \n'+stellen.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size '+(o.length+1)+'/Root 1 0 R/Info '+info+' 0 R>>\nstartxref\n'+ab+'\n%%EOF\n';
  const b=new Uint8Array(t.length);for(let i=0;i<t.length;i++)b[i]=t.charCodeAt(i)&255;return b;
}
/* Eine Liste als Blatt (A4 quer): links das Büro, rechts Titel und Stand, dann das Projekt, die Tabelle, unten Seite n von m.
   spalten: [{kopf,breite (Anteil),fett}], zeilen: [{z:[Text je Spalte],leise,gruppe}] */
function liste({titel,stand='',buero='',projekt='',zusatz='',spalten,zeilen,quer=true}){
  const B=quer?841.89:595.28,H=quer?595.28:841.89,R=42,g=8.5,zh=11.2,innen=B-2*R,summe=spalten.reduce((n,x)=>n+x.breite,0),bs=spalten.map(x=>x.breite/summe*innen),xs=bs.map((_,i)=>R+bs.slice(0,i).reduce((a,b)=>a+b,0));
  const seiten=[];let p=null,y=0;
  const kopfzeile=()=>{spalten.forEach((x,i)=>p.teile.push({art:'text',x:xs[i],y,s:x.kopf,g:7.5,farbe:.42}));y+=6;p.teile.push({art:'linie',x1:R,y1:y,x2:B-R,y2:y,dick:.8,farbe:0});y+=13};
  const seite=()=>{
    p={breite:B,hoehe:H,teile:[]};seiten.push(p);y=R+6;
    p.teile.push({art:'text',x:R,y,s:buero,g:10,fett:true});
    const t=titel+(stand?' · Stand '+stand:'');p.teile.push({art:'text',x:B-R-weite(t,10),y,s:t,g:10});
    y+=14;if(projekt)p.teile.push({art:'text',x:R,y,s:projekt,g:9,farbe:.42});if(zusatz&&seiten.length===1)p.teile.push({art:'text',x:B-R-weite(zusatz,9),y,s:zusatz,g:9,farbe:.42});
    y+=26;kopfzeile();
  };
  seite();
  for(const r of zeilen){
    if(r.gruppe){if(y+34>H-R-12)seite();y+=6;p.teile.push({art:'text',x:R,y,s:r.gruppe,g,fett:true});y+=5;p.teile.push({art:'linie',x1:R,y1:y,x2:B-R,y2:y,dick:.4,farbe:.75});y+=11;continue}
    const teile=r.z.map((t,i)=>umbruch(t,bs[i]-8,g,spalten[i].fett)),hoch=Math.max(...teile.map(t=>t.length))*zh;
    if(y+hoch>H-R-12)seite();
    teile.forEach((ls,i)=>ls.forEach((t,k)=>t&&p.teile.push({art:'text',x:xs[i],y:y+k*zh,s:t,g,fett:!!spalten[i].fett&&!r.leise,farbe:r.leise?.55:0})));
    y+=hoch-zh+5;p.teile.push({art:'linie',x1:R,y1:y,x2:B-R,y2:y,dick:.3,farbe:.85});y+=zh;
  }
  seiten.forEach((q,i)=>{const t='Seite '+(i+1)+' von '+seiten.length;q.teile.push({art:'text',x:B-R-weite(t,8),y:H-R+8,s:t,g:8,farbe:.42})});
  return pdf(seiten,{titel:[titel,projekt].filter(Boolean).join(' · ')});
}
const api={pdf,liste,weite,umbruch,kette};
root.TBA_PDF_BLATT=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
