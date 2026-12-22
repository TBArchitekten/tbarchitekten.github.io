// Erfundene Post (22.12.2026): eine Outlook-Nachricht (.msg) als Verbunddatei, eine .eml und ein ZIP, gebaut, nicht mitgeschnitten. Die
// gebaute .msg ist einmal mit einem fremden Leser gegengeprüft (extract-msg). Namen und Adressen sind erfunden.
const zlib=require('zlib');
const u16=t=>Buffer.from(t,'utf16le'),filetime=iso=>{const n=(BigInt(Date.parse(iso))+11644473600000n)*10000n,b=Buffer.alloc(8);b.writeBigUInt64LE(n);return b};
// Verbunddatei aus einem Baum {name,kinder|daten}: Ketten in 512er-Sektoren, Kleines in der Mini-Kette, Geschwister als Liste nach rechts.
function verbund(baum){
  const ein=[],lauf=(k,n)=>{const i=ein.length;ein.push({...n,kind:-1,rechts:-1});let vor=-1;for(const x of n.kinder||[]){const j=lauf(i,x);if(vor<0)ein[i].kind=j;else ein[vor].rechts=j;vor=j}return i};lauf(-1,{name:'Root Entry',wurzel:true,kinder:baum});
  const S=512,sekt=[],fat=[],kette=b=>{if(!b.length)return -2;const erst=sekt.length;for(let o=0;o<b.length;o+=S){const x=Buffer.alloc(S);b.copy(x,0,o,Math.min(b.length,o+S));sekt.push(x);fat.push(o+S<b.length?sekt.length:-2)}return erst};
  const mini=[],mfat=[];for(const e of ein)if(e.daten){e.laenge=e.daten.length;if(e.laenge<4096){e.start=e.laenge?mini.length:-2;for(let o=0;o<e.laenge;o+=64){const x=Buffer.alloc(64);e.daten.copy(x,0,o,Math.min(e.laenge,o+64));mini.push(x);mfat.push(o+64<e.laenge?mini.length:-2)}}else e.start=kette(e.daten)}
  const i32=l=>{const b=Buffer.alloc(Math.ceil(l.length/128)*512,255);l.forEach((v,i)=>b.writeInt32LE(v,i*4));return b},mb=Buffer.concat(mini);ein[0].start=mb.length?kette(mb):-2;ein[0].laenge=mb.length;const mf=mfat.length?kette(i32(mfat)):-2,mfn=Math.ceil(mfat.length/128);
  const dir=Buffer.alloc(Math.ceil(ein.length/4)*512);ein.forEach((e,i)=>{const o=i*128,n=u16(e.name);n.copy(dir,o);dir.writeUInt16LE(n.length+2,o+64);dir[o+66]=e.wurzel?5:e.daten?2:1;dir[o+67]=1;dir.writeInt32LE(-1,o+68);dir.writeInt32LE(e.rechts,o+72);dir.writeInt32LE(e.kind,o+76);dir.writeInt32LE(e.wurzel||e.daten?e.start:0,o+116);dir.writeUInt32LE(e.laenge||0,o+120)});for(let i=ein.length;i<dir.length/128;i++)for(const k of [68,72,76])dir.writeInt32LE(-1,i*128+k);
  const ds=kette(dir);let nf=1;while(Math.ceil((sekt.length+nf)/128)>nf)nf++;const fs0=sekt.length;for(let i=0;i<nf;i++)fat.push(-3);const fb=i32(fat);
  const k=Buffer.alloc(512,0);Buffer.from([0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1]).copy(k);k.writeUInt16LE(0x3e,24);k.writeUInt16LE(3,26);k.writeUInt16LE(0xfffe,28);k.writeUInt16LE(9,30);k.writeUInt16LE(6,32);k.writeUInt32LE(nf,44);k.writeInt32LE(ds,48);k.writeUInt32LE(4096,56);k.writeInt32LE(mf,60);k.writeUInt32LE(mfn,64);k.writeInt32LE(-2,68);for(let i=0;i<109;i++)k.writeInt32LE(i<nf?fs0+i:-1,76+i*4);
  return Buffer.concat([k,...sekt,fb]);
}
const feld=(id,typ,daten)=>({name:'__substg1.0_'+id+typ,daten}),text=(id,t)=>feld(id,'001F',u16(t));
const eigenschaften=(kopf,l)=>({name:'__properties_version1.0',daten:Buffer.concat([Buffer.alloc(kopf),...l.map(([id,typ,wert])=>{const b=Buffer.alloc(16);b.writeUInt16LE(typ,0);b.writeUInt16LE(id,2);b.writeUInt32LE(6,4);wert.copy(b,8);return b})])});
/* {von,email,datum (ISO),betreff,text,html,anhaenge:[{name,daten,inline}|{nachricht:{…}}]} → Bytes einer .msg */
function msg(m){
  const innen=(m,kopf)=>[eigenschaften(kopf,[0x0e06,0x0039].map(k=>[k,0x40,filetime(m.datum||'2027-02-02T08:15:00+01:00')])),text('001A','IPM.Note'),text('0037',m.betreff||''),...(m.text!==undefined?[text('1000',m.text)]:[]),...(m.html?[feld('1013','0102',Buffer.from(m.html,'utf8'))]:[]),text('0C1A',m.von||''),text('0C1F','/O=BEISPIEL/OU=X/CN=RECIPIENTS/CN=UTE'),text('5D01',m.email||''),
    ...(m.anhaenge||[]).map((a,i)=>({name:'__attach_version1.0_#'+String(i).padStart(8,'0'),kinder:a.nachricht?[eigenschaften(8,[[0x3705,3,Buffer.from([5,0,0,0])]]),{name:'__substg1.0_3701000D',kinder:innen(a.nachricht,24)}]:[eigenschaften(8,[[0x3705,3,Buffer.from([1,0,0,0])],...(a.inline?[[0x7ffe,11,Buffer.from([1,0,0,0])]]:[])]),text('3707',a.name),...(a.inline?[text('3712','bild@beispiel'),text('370E','image/png')]:[]),feld('3701','0102',a.daten)]}))];
  return verbund([{name:'__nameid_version1.0',kinder:[feld('0002','0102',Buffer.alloc(16)),feld('0003','0102',Buffer.alloc(8)),feld('0004','0102',Buffer.alloc(4))]},...innen(m,32)]);
}
const crc=b=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0};
// Dateien als ZIP, gepackt; name als Bytes, damit auch alte Schreibweisen (Codepage 437) gehen
function zip(l){
  const t=[],v=[];let o=0;for(const {name,daten,utf8=true} of l){const n=Buffer.isBuffer(name)?name:Buffer.from(name),g=zlib.deflateRawSync(daten),k=Buffer.alloc(30);k.writeUInt32LE(0x04034b50,0);k.writeUInt16LE(20,4);k.writeUInt16LE(utf8?0x800:0,6);k.writeUInt16LE(8,8);k.writeUInt32LE(crc(daten),14);k.writeUInt32LE(g.length,18);k.writeUInt32LE(daten.length,22);k.writeUInt16LE(n.length,26);t.push(k,n,g);const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);k.copy(c,6,4,30);c.writeUInt32LE(o,42);v.push(c,n);o+=30+n.length+g.length}
  const z=Buffer.concat(v),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(l.length,8);e.writeUInt16LE(l.length,10);e.writeUInt32LE(z.length,12);e.writeUInt32LE(o,16);return Buffer.concat([...t,z,e]);
}
module.exports={msg,zip,verbund};
