// Ein erfundener Bebauungsplan als Bildpunkte (22.12.2026), für die Tests des Erkennens: farbiges Baugebiet, blaue Baugrenzen, eine
// Punktlinie, Bäume auf der Grenze, graue Nachbarhäuser, Flurstückslinien. Kein echtes Grundstück.
export function plan({w=1700,h=1560,pxm=11.8,mm=5.9,dreh=31,maler=null}={}){
  const data=new Uint8ClampedArray(w*h*4).fill(255),R=dreh*Math.PI/180,c=Math.cos(R),s=Math.sin(R);
  // Plan in Metern um die Mitte des Bildes, y nach unten, gedreht.
  const px=([x,y])=>[w/2+(x*c-y*s)*pxm,h/2+(x*s+y*c)*pxm],setze=(X,Y,f)=>{if(X>=0&&Y>=0&&X<w&&Y<h){const i=(Y*w+X)*4;data[i]=f[0];data[i+1]=f[1];data[i+2]=f[2]}};
  const innen=(p,x,y)=>{let d=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])d=!d;return d};
  const fuelle=(p,f)=>{const q=p.map(px),x0=Math.floor(Math.min(...q.map(a=>a[0]))),x1=Math.ceil(Math.max(...q.map(a=>a[0]))),y0=Math.floor(Math.min(...q.map(a=>a[1]))),y1=Math.ceil(Math.max(...q.map(a=>a[1])));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(innen(q,x+.5,y+.5))setze(x,y,f)};
  const linie=(p,breite,f,zu=true)=>{const q=p.map(px),r=breite/2;for(let i=0;i<q.length-(zu?0:1);i++){const a=q[i],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<=l;t+=.4){const X=a[0]+(b[0]-a[0])*t/l,Y=a[1]+(b[1]-a[1])*t/l;for(let y=Math.floor(Y-r);y<=Y+r;y++)for(let x=Math.floor(X-r);x<=X+r;x++)if((x+.5-X)**2+(y+.5-Y)**2<=r*r)setze(x,y,f)}}};
  const kreis=(p,r,f)=>{const [X,Y]=px(p);for(let y=Math.floor(Y-r);y<=Y+r;y++)for(let x=Math.floor(X-r);x<=X+r;x++)if((x+.5-X)**2+(y+.5-Y)**2<=r*r)setze(x,y,f)};
  const rechteck=(x,y,l,b)=>[[x,y],[x+l,y],[x+l,y+b],[x,y+b]];
  // Die Baugrenze ist der äußere Rand der blauen Linie.
  const grenze=(x,y,l,b)=>{const d=.65*mm/pxm;linie(rechteck(x+d,y+d,l-2*d,b-2*d),1.3*mm,[38,104,166])};
  const G=[[-38,-18],[38,-18],[38,19],[-38,19]];
  fuelle(G,[235,138,106]);fuelle([[38,-18],[52,-18],[52,19],[38,19]],[180,203,86]);fuelle(rechteck(52,-18,5,37),[255,204,51]);
  linie(G,1,[20,20,20]);linie([[-60,-18],[60,-18]],1,[20,20,20],false);linie([[-60,-29],[60,-29]],1,[20,20,20],false);linie([[-60,-29],[-60,-18]],1,[20,20,20],false);linie([[60,-29],[60,-18]],1,[20,20,20],false);
  linie([[-38,19],[-38,40],[-12,40],[-12,19]],1,[20,20,20],false);kreis([-38,40],5,[20,20,20]);kreis([-38,40],3.4,[255,255,255]);
  grenze(-31,-12,17,21);grenze(6,-13,22.5,16);
  for(let i=0;i<6;i++)kreis([-31+.9+i*3.05,1.5],1.05*mm,[25,25,25]);
  fuelle(rechteck(-56,-6,12,14),[196,198,197]);linie(rechteck(-56,-6,12,14),1,[20,20,20]);fuelle([[-8,24],[6,24],[6,30],[0,30],[0,36],[-8,36]],[190,192,191]);
  kreis([-37,-17],3.6*pxm,[52,158,84]);kreis([-6,-16],3.4*pxm,[52,158,84]);
  // Schrift als kurze Striche
  for(let i=0;i<7;i++)linie([[-28+i*1.6,-8],[-27.4+i*1.6,-6.2]],2,[60,30,25],false);
  maler?.({fuelle,linie,kreis,px});
  return {data,width:w,height:h,m:1/pxm,mm,punkt:([x,y])=>px([x,y])};
}
export const textSeite=({w=600,h=850}={})=>{const data=new Uint8ClampedArray(w*h*4).fill(255);for(let y=60;y<h-60;y+=14)for(let x=50;x<w-50;x++)if((x*7+y*3)%11<5)for(let k=0;k<6;k++){const i=((y+k)*w+x)*4;data[i]=data[i+1]=data[i+2]=40}return {data,width:w,height:h}};
export const fotoSeite=({w=600,h=400}={})=>{const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;data[i]=90+(x*13+y*7)%80;data[i+1]=110+(x*5+y*11)%70;data[i+2]=70+(x*3+y*17)%60;data[i+3]=255}return {data,width:w,height:h}};
