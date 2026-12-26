// Ein erfundenes Haus als IFC4-Datei, wie sie Archicad schreibt: 10 × 8 m, zwei Geschosse, Flachdach, geneigtes Gelände. Dazu dieselben Körper als Dreiecke, für die
// Tests ohne web-ifc. Mit {fehler:true} steckt darin, was beim Modellieren schiefgeht; mit {stand:2} ist es der nächste Stand desselben Hauses.
const zeichen='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
export const guid=n=>{let o='';for(let i=0;i<21;i++){o=zeichen[(n*(i*7+3)+i*i*5+n%61)%64]+o}return String(n%4)+o};
export const kennung=n=>'7E3B4C2A-1D5F-4A60-9B00-'+String(n).padStart(12,'0');
const viereck=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d];
/* Ein Körper über einem Rechteck, mit rechteckigen Löchern quer zur Länge (Fenster und Türen in einer Wand): geschlossen, Flächen nach außen */
export function koerper([x0,y0,z0,x1,y1,z1],loecher=[]){
  const laengs=x1-x0>=y1-y0,[u0,u1,v0,v1]=laengs?[x0,x1,y0,y1]:[y0,y1,x0,x1],p=(u,v,z)=>laengs?[u,v,z]:[v,u,z],d=[],reihe=(...l)=>[...new Set(l.map(x=>Math.round(x*1e4)/1e4))].sort((a,b)=>a-b),us=reihe(u0,u1,...loecher.flatMap(l=>[l[0],l[1]])),zs=reihe(z0,z1,...loecher.flatMap(l=>[l[2],l[3]]));
  const voll=(i,j)=>i>=0&&j>=0&&i<us.length-1&&j<zs.length-1&&!loecher.some(l=>us[i]>=l[0]-1e-6&&us[i+1]<=l[1]+1e-6&&zs[j]>=l[2]-1e-6&&zs[j+1]<=l[3]+1e-6),q=(a,b,c,e)=>d.push(...(laengs?viereck(a,b,c,e):viereck(a,e,c,b)));
  for(let i=0;i<us.length-1;i++)for(let j=0;j<zs.length-1;j++){if(!voll(i,j))continue;const [a,b,k,o]=[us[i],us[i+1],zs[j],zs[j+1]];
    q(p(a,v0,k),p(b,v0,k),p(b,v0,o),p(a,v0,o));q(p(b,v1,k),p(a,v1,k),p(a,v1,o),p(b,v1,o));if(!voll(i-1,j))q(p(a,v1,k),p(a,v0,k),p(a,v0,o),p(a,v1,o));if(!voll(i+1,j))q(p(b,v0,k),p(b,v1,k),p(b,v1,o),p(b,v0,o));
    if(!voll(i,j-1))q(p(a,v1,k),p(b,v1,k),p(b,v0,k),p(a,v0,k));if(!voll(i,j+1))q(p(a,v0,o),p(b,v0,o),p(b,v1,o),p(a,v1,o))}
  return Float32Array.from(d);
}
const gelaende=y=>-.15-.03*y;
export function haus({fehler=false,stand=1,mengen=false}={}){
  const zeilen=[],netze=new Map(),nach={},neu=(t,...a)=>{zeilen.push('#'+(zeilen.length+1)+'= '+t+'('+a.join(',')+');');return zeilen.length},r=i=>'#'+i,t=x=>"'"+String(x).replace(/'/g,"''").replace(/[^\x20-\x7e]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')+'\\X0\\')+"'",l=x=>'('+x.map(r).join(',')+')',mm=x=>(Math.round(x*1e4)/10).toFixed(1).replace(/\.0$/,'.'),oh=()=>r(wer);
  let nr=0;const id=()=>t(guid(++nr));
  const punkt=(...p)=>neu('IFCCARTESIANPOINT','('+p.map(mm).join(',')+')'),person=neu('IFCPERSON','$',t('Muster'),'$','$','$','$','$','$'),org=neu('IFCORGANIZATION','$',t('Büro'),'$','$','$'),po=neu('IFCPERSONANDORGANIZATION',r(person),r(org),'$'),her=neu('IFCORGANIZATION',t('GS'),t('Graphisoft'),'$','$','$'),app=neu('IFCAPPLICATION',r(her),t('26.0.0'),t('Archicad'),t('Archicad')),wer=neu('IFCOWNERHISTORY',r(po),r(app),'$','.NOCHANGE.','$','$','$','1766243000');
  const einheit=neu('IFCUNITASSIGNMENT',l([neu('IFCSIUNIT','*','.LENGTHUNIT.','.MILLI.','.METRE.'),neu('IFCSIUNIT','*','.AREAUNIT.','$','.SQUARE_METRE.'),neu('IFCSIUNIT','*','.VOLUMEUNIT.','$','.CUBIC_METRE.')])),null3=punkt(0,0,0),hoch=neu('IFCDIRECTION','(0.,0.,1.)'),lage=neu('IFCAXIS2PLACEMENT3D',r(null3),'$','$'),raum=neu('IFCGEOMETRICREPRESENTATIONCONTEXT','$',t('Model'),'3','1.E-5',r(lage),'$'),ort=neu('IFCLOCALPLACEMENT','$',r(lage));
  const projekt=neu('IFCPROJECT',id(),oh(),t('2701'),'$','$',t('Haus am Hang'),'$',l([raum]),r(einheit));
  const gestalt=(koerper,art)=>r(neu('IFCPRODUCTDEFINITIONSHAPE','$','$',l([neu('IFCSHAPEREPRESENTATION',r(raum),t('Body'),t(art),l([koerper]))])));
  const kiste=([x0,y0,z0,x1,y1,z1])=>neu('IFCEXTRUDEDAREASOLID',r(neu('IFCRECTANGLEPROFILEDEF','.AREA.','$',r(neu('IFCAXIS2PLACEMENT2D',r(neu('IFCCARTESIANPOINT','(0.,0.)')),'$')),mm(x1-x0),mm(y1-y0))),r(neu('IFCAXIS2PLACEMENT3D',r(punkt((x0+x1)/2,(y0+y1)/2,z0)),'$','$')),r(hoch),mm(z1-z0));
  // Das Gelände: eine geneigte Scheibe, nach hinten 3 % tiefer
  const [gx0,gx1,gy0,gy1]=[-8,18,-10,18],ecken=[[gx0,gy0],[gx1,gy0],[gx1,gy1],[gx0,gy1]],unten=ecken.map(([x,y])=>[x,y,-3]),oben=ecken.map(([x,y])=>[x,y,gelaende(y)]),flaechen=[[...unten].reverse(),oben,...[0,1,2,3].map(i=>[unten[i],unten[(i+1)%4],oben[(i+1)%4],oben[i]])];
  const brep=neu('IFCFACETEDBREP',r(neu('IFCCLOSEDSHELL',l(flaechen.map(f=>neu('IFCFACE',l([neu('IFCFACEOUTERBOUND',r(neu('IFCPOLYLOOP',l(f.map(p=>punkt(...p))))),'.T.')])))))));
  const grund=neu('IFCSITE',id(),oh(),t('Grundstück'),'$','$',r(ort),gestalt(brep,'Brep'),'$','.ELEMENT.','(48,0,0)','(11,20,0)','0.','$','$');netze.set(grund,Float32Array.from(flaechen.flatMap(f=>viereck(...f))));
  const bau=neu('IFCBUILDING',id(),oh(),t('Haus'),'$','$',r(ort),'$','$','.ELEMENT.','$','$','$'),eg=neu('IFCBUILDINGSTOREY',id(),oh(),t('Erdgeschoss'),'$','$',r(ort),'$','$','.ELEMENT.','0.'),og=neu('IFCBUILDINGSTOREY',id(),oh(),t('1. Obergeschoss'),'$','$',r(ort),'$','$','.ELEMENT.','3000.'),dg=neu('IFCBUILDINGSTOREY',id(),oh(),t('Dach'),'$','$',r(ort),'$','$','.ELEMENT.','6000.');
  neu('IFCRELAGGREGATES',id(),oh(),'$','$',r(projekt),l([grund]));neu('IFCRELAGGREGATES',id(),oh(),'$','$',r(grund),l([bau]));neu('IFCRELAGGREGATES',id(),oh(),'$','$',r(bau),l([eg,og,dg]));
  const din=neu('IFCCLASSIFICATION',t('TBA'),t('1'),'$',t('DIN 276:2018-12 (TBA)'),'$','$','$'),drin=new Map([[eg,[]],[og,[]],[dg,[]]]),raeume=new Map([[eg,[]],[og,[]]]),kg=new Map(),aufbau=new Map(),stoffe=new Map(),dazu=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
  const satz=(o,name,werte)=>neu('IFCRELDEFINESBYPROPERTIES',id(),oh(),'$','$',l([o]),r(neu('IFCPROPERTYSET',id(),oh(),t(name),'$',l(Object.entries(werte).map(([k,v])=>neu('IFCPROPERTYSINGLEVALUE',t(k),'$',typeof v==='boolean'?'IFCBOOLEAN('+(v?'.T.':'.F.')+')':'IFCLABEL('+t(v)+')','$'))))));
  /* Ein Bauteil. was: IFC-Art, dazu Zusätze hinter dem Tag; n: laufende Nummer, die auch im nächsten Stand gilt */
  function teil(name,was,geschoss,box,{n,gruppe='',typ='',schichten=null,aussen=null,tragend=null,loecher=[],vor='$',umbau='Neubau'}){
    const o=neu(was,t(guid(5000+n)),oh(),t(name),'$','$',r(ort),gestalt(kiste(box),'SweptSolid'),t(kennung(n)),...(was==='IFCWINDOW'||was==='IFCDOOR'?[mm(box[5]-box[2]),mm(Math.max(box[3]-box[0],box[4]-box[1])),'$','$','$']:[vor]));
    netze.set(o,koerper(box,loecher));nach[name]=o;if(geschoss)drin.get(geschoss).push(o);if(gruppe)dazu(kg,gruppe,o);if(schichten)dazu(aufbau,schichten,o);
    satz(o,'Bauteil',{...(typ?{Bauteiltyp:typ}:{}),'Renovation Status':umbau});if(aussen!==null)satz(o,was==='IFCWALL'?'Pset_WallCommon':'Pset_SlabCommon',{IsExternal:aussen,...(tragend===null?{}:{LoadBearing:tragend})});return o;
  }
  function oeffnung(wand,geschoss,name,art,box,{n,gruppe}){
    const o=neu('IFCOPENINGELEMENT',id(),oh(),t(name+' Öffnung'),'$','$',r(ort),gestalt(kiste(box),'SweptSolid'),'$','$');neu('IFCRELVOIDSELEMENT',id(),oh(),'$','$',r(wand),r(o));
    const dick=box[3]-box[0]<box[4]-box[1]?0:1,mitte=(box[dick]+box[dick+3])/2,b=[...box];b[dick]=mitte-.04;b[dick+3]=mitte+.04;const f=teil(name,art,geschoss,b,{n,gruppe});neu('IFCRELFILLSELEMENT',id(),oh(),'$','$',r(o),r(f));return f;
  }
  const AW='Ziegel 36,5|Außenputz:.02;Ziegel:.365;Innenputz:.015',IW='Ziegel 17,5|Innenputz:.015;Ziegel:.175;Innenputz:.015',TW='Trockenbau 11,5|Gipskarton:.025;Dämmung:.065;Gipskarton:.025',FB='Bodenaufbau|Parkett:.015;Heizestrich:.065;Trittschalldämmung:.04',STB='Stahlbeton|Stahlbeton:.25';
  // Je Geschoss vier Außenwände auf der Rohdecke, bis unter die nächste
  const wand=.4;const geschoss=(g,z0,z1,n,name,ohneKg='',kurz=0)=>{
    const f=(u,b,h=1.4,br=.9)=>[u,u+b,z0+.12+br,z0+.12+br+h],aussen=(k,box,loecher,m)=>{const o=teil('AW '+name+' '+k,'IFCWALL',g,box,{n:n+m,gruppe:k===ohneKg?'':'331',typ:'AW-01',schichten:AW,aussen:true,tragend:true,loecher});loecher.forEach((q,i)=>{const tuer=q[3]-q[2]>2,b=k==='Süd'||k==='Nord'?[q[0],box[1],q[2],q[1],box[4],q[3]]:[box[0],q[0],q[2],box[3],q[1],q[3]];oeffnung(o,g,(tuer?'Haustür ':'Fenster ')+name+' '+k+' '+(i+1),tuer?'IFCDOOR':'IFCWINDOW',b,{n:n+m*10+i,gruppe:'334'})});return o};
    aussen('Süd',[0,0,z0,10,wand,z1-kurz],[f(1.2,2.4),f(6.4,fehler&&name==='OG'?.6:1.6)],1);aussen('Nord',[0,8-wand,z0,10,8,z1],name==='EG'?[f(1.5,1.6),[7,8.01,z0+.12,z0+.12+2.135]]:[f(1.5,1.6),...(fehler?[f(7,.5,.6,1.4)]:[f(7,1.6)])],2);aussen('West',[0,wand,z0,wand,8-wand,z1],[],3);aussen('Ost',[10-wand,wand,z0,10,8-wand,z1],[f(1.4,stand===2&&name==='EG'?2:1.4)],4);
  };
  geschoss(eg,-.12,2.63,100,'EG');geschoss(og,2.88,5.63,300,'OG',fehler?'West':'',fehler?.03:0);
  const mitte=stand===2?5.2:5,innen=(g,z0,z1,n,name)=>{const w=teil('IW '+name,'IFCWALL',g,[mitte,wand,z0,mitte+.175,8-wand,z1],{n,gruppe:'341',typ:'IW-01',schichten:IW,aussen:false,tragend:true,loecher:[[6,6.885,z0+.12,z0+.12+2.135]]});oeffnung(w,g,'Tür '+name,'IFCDOOR',[mitte,6,z0+.12,mitte+.175,6.885,z0+.12+2.135],{n:n+1,gruppe:'344'});return w};
  innen(eg,-.12,2.63,200,'EG');innen(og,2.88,5.63,400,'OG');teil('TW EG','IFCWALL',eg,[mitte+.175,3.8,-.12,10-wand,3.915,2.63],{n:210,gruppe:fehler?'331':'342',typ:'TW-01',schichten:fehler?'Trockenbau 11,5|Gipskarton:.025;Dämmung:.065;Gipskarton:.025':TW,aussen:false,tragend:false});
  teil('Bodenplatte','IFCSLAB',eg,[0,0,-.37,10,8,-.12],{n:500,gruppe:'322',typ:'BP-01',schichten:STB,vor:'.BASESLAB.',aussen:true});teil('Decke EG','IFCSLAB',og,[0,0,2.63,10,8,2.88],{n:501,gruppe:'351',typ:'DE-01',schichten:STB,vor:'.FLOOR.',aussen:false});teil('Decke OG','IFCSLAB',dg,[0,0,5.63,10,8,5.88],{n:502,gruppe:'361',typ:'DA-01',schichten:STB,vor:'.ROOF.',aussen:true});
  teil('Dachaufbau','IFCSLAB',dg,[0,0,5.88,10,8,6.12],{n:503,gruppe:'363',typ:'DB-01',schichten:'Dachaufbau|Kies:.05;Abdichtung:.01;Dämmung:.18',vor:'.ROOF.',aussen:true});
  const boden=(g,z,n,name,x0,x1)=>teil('Fußboden '+name,'IFCSLAB',g,[x0,wand,z-.12,x1,8-wand,z],{n,gruppe:g===eg?'324':'353',typ:'FB-01',schichten:FB,vor:'.FLOOR.',aussen:false});boden(eg,0,510,'EG West',wand,mitte);boden(eg,0,511,'EG Ost',mitte+.175,10-wand);boden(og,3,512,'OG West',wand,mitte);boden(og,3,513,'OG Ost',mitte+.175,10-wand);
  if(fehler){
    teil('IW OG','IFCWALL',og,[mitte,wand,2.88,mitte+.175,8-wand,5.63],{n:401+50,gruppe:'341',typ:'IW-01',schichten:IW,aussen:false,tragend:true,loecher:[]});teil('IW OG Kopie','IFCWALL',og,[mitte,wand,2.88,mitte+.175,8-wand,5.63],{n:402+50,gruppe:'341',typ:'IW-01',schichten:IW,aussen:false,tragend:true});
    teil('Stütze','IFCCOLUMN',eg,[90,60,0,90.3,60.3,2.6],{n:600,gruppe:'343',schichten:STB});teil('Attika','IFCWALL',dg,[0,0,6.12,10,.2,6.5],{n:601,gruppe:'331',typ:'AW-01',schichten:'Stahlbeton 20|Stahlbeton:.2',aussen:true,tragend:false});
  }
  // Räume auf dem fertigen Fußboden, bis unter die Rohdecke
  const zimmer=(g,z,nummer,name,box,n)=>{const [x0,y0,x1,y1]=box,b=[x0,y0,z,x1,y1,z+2.63],o=neu('IFCSPACE',t(guid(8000+n)),oh(),t(nummer),'$','$',r(ort),gestalt(kiste(b),'SweptSolid'),t(name),'.ELEMENT.','.INTERNAL.','$');netze.set(o,koerper(b));raeume.get(g).push(o);nach[nummer+' '+name]=o;satz(o,'Raum',{'Eindeutige ID':kennung(8000+n)});if(mengen)neu('IFCRELDEFINESBYPROPERTIES',id(),oh(),'$','$',l([o]),r(neu('IFCELEMENTQUANTITY',id(),oh(),t('BaseQuantities'),'$','$',l([neu('IFCQUANTITYAREA',t('NetFloorArea'),'$','$',String((x1-x0)*(y1-y0)),'$')]))));return o};
  const x=mitte+.175,wohnung=[zimmer(eg,0,'0.01',stand===2?'Wohnen und Essen':'Wohnen',[wand,wand,mitte,8-wand],1),zimmer(eg,0,'0.02','Küche',[x,wand,10-wand,3.8],2),zimmer(eg,0,fehler?'0.02':'0.03','Flur',[x,3.915,10-wand,8-wand],3),zimmer(og,3,'1.01','Schlafen',[wand,wand,mitte,8-wand],4),zimmer(og,3,'1.02','Kind',[x,wand,10-wand,8-wand],5)];
  neu('IFCRELASSIGNSTOGROUP',id(),oh(),'$','$',l(wohnung),'$',r(neu('IFCZONE',id(),oh(),t('Wohnung 1'),'$','$','$')));
  for(const [g,o] of drin)neu('IFCRELCONTAINEDINSPATIALSTRUCTURE',id(),oh(),'$','$',l(o),r(g));for(const [g,o] of raeume)neu('IFCRELAGGREGATES',id(),oh(),'$','$',r(g),l(o));
  for(const [k,o] of kg)neu('IFCRELASSOCIATESCLASSIFICATION',id(),oh(),'$','$',l(o),r(neu('IFCCLASSIFICATIONREFERENCE','$',t(k),'$',r(din),'$','$')));
  for(const [a,o] of aufbau){const [name,rest]=a.split('|'),schicht=rest.split(';').map(q=>{const [n,d]=q.split(':');if(!stoffe.has(n))stoffe.set(n,neu('IFCMATERIAL',t(n),'$','$'));return neu('IFCMATERIALLAYER',r(stoffe.get(n)),mm(Number(d)),'$','$','$','$','$')});neu('IFCRELASSOCIATESMATERIAL',id(),oh(),'$','$',l(o),r(neu('IFCMATERIALLAYERSETUSAGE',r(neu('IFCMATERIALLAYERSET',l(schicht),t(name),'$')),'.AXIS2.','.POSITIVE.','0.','$')))}
  const kopf="ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');\nFILE_NAME('C:\\\\Modell\\\\Haus am Hang.ifc','"+(stand===2?'2027-01-15T11:05:00':'2026-12-20T16:20:00')+"',('Muster'),('TBA'),'The EXPRESS Data Manager','IFC4 - GER',' ');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n";
  return {ifc:kopf+zeilen.join('\n')+'\nENDSEC;\nEND-ISO-10303-21;\n',netze,nach};
}
