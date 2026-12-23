// Ein PDF mit mehreren Seiten für Tests, ohne Bibliothek: Text in Helvetica, auf Wunsch eine Zeichnung aus Strichen (wie ein Scan ohne
// Text) und Ballast, damit die Datei so groß wird wie eine Präsentation mit Fotos. seiten: [{breite,hoehe,text:[[x,y,größe,'…']],striche}]
'use strict';
const lat=t=>Buffer.from(String(t).replace(/([\\()])/g,'\\$1').replace(/€/g,'\u0080').replace(/–/g,'\u0096'),'latin1');
exports.seitenPdf=function(seiten,{ballast=0}={}){
  const teile=[Buffer.from('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n','latin1')],stellen=[];let laenge=teile[0].length;
  const obj=(n,b)=>{const x=Buffer.concat([Buffer.from(n+' 0 obj\n'),Buffer.isBuffer(b)?b:Buffer.from(b,'latin1'),Buffer.from('\nendobj\n')]);stellen[n]=laenge;laenge+=x.length;teile.push(x)};
  const strom=(b,zusatz='')=>Buffer.concat([Buffer.from('<< /Length '+b.length+zusatz+' >>\nstream\n'),b,Buffer.from('\nendstream')]);
  const nr=i=>4+i*2;
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+seiten.length+' /Kids ['+seiten.map((_,i)=>nr(i)+' 0 R').join(' ')+'] >>');
  obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  seiten.forEach((s,i)=>{
    const z=[];if(s.striche)for(let k=0;k<40;k++){const y=s.hoehe*(.1+.02*k);z.push(Buffer.from('4 w '+s.breite*.1+' '+y+' m '+s.breite*.9+' '+(y+s.hoehe*.01*(k%7))+' l S\n'))}
    for(const [x,y,g,t] of s.text||[])z.push(Buffer.from('BT /F1 '+g+' Tf '+x+' '+y+' Td ('),lat(t),Buffer.from(') Tj ET\n'));
    obj(nr(i),'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+s.breite+' '+s.hoehe+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(nr(i)+1)+' 0 R >>');obj(nr(i)+1,strom(Buffer.concat(z)));
  });
  let n=nr(seiten.length);if(ballast)obj(n++,strom(Buffer.alloc(ballast,0x41)));
  const xref=laenge;teile.push(Buffer.from('xref\n0 '+n+'\n0000000000 65535 f \n'+Array.from({length:n-1},(_,i)=>String(stellen[i+1]).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n'));
  return Buffer.concat(teile);
};
// Ein ZIP ohne Kompression, für erfundene Word- und PowerPoint-Dateien: [[name,text]]
exports.zip=function(dateien){
  const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},lokal=[],zentral=[];let ab=0;
  for(const [name,text] of dateien){const b=Buffer.from(text,'utf8'),n=Buffer.from(name),k=Buffer.alloc(30),z=Buffer.alloc(46),c=crc(b);
    k.writeUInt32LE(0x04034b50,0);k.writeUInt16LE(20,4);k.writeUInt32LE(c,14);k.writeUInt32LE(b.length,18);k.writeUInt32LE(b.length,22);k.writeUInt16LE(n.length,26);
    z.writeUInt32LE(0x02014b50,0);z.writeUInt16LE(20,4);z.writeUInt16LE(20,6);z.writeUInt32LE(c,16);z.writeUInt32LE(b.length,20);z.writeUInt32LE(b.length,24);z.writeUInt16LE(n.length,28);z.writeUInt32LE(ab,42);
    lokal.push(k,n,b);zentral.push(z,n);ab+=k.length+n.length+b.length}
  const m=Buffer.concat(zentral),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(dateien.length,8);e.writeUInt16LE(dateien.length,10);e.writeUInt32LE(m.length,12);e.writeUInt32LE(ab,16);return Buffer.concat([...lokal,m,e]);
};
