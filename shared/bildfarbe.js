/* TBA Office · Welche Farbe ein Foto hat (29.12.2026, Claude): der Mittelwert aus seiner Mitte. Für Produkte, die in der Bibliothek ein Foto haben und keine Farbe: So nehmen
   Bauteile im Modell und Räume im Belagsplan den Ton ihres Materials an.
     await TBA_BILDFARBE(adresse) → '#rrggbb' oder '' (Bild nicht lesbar) */
(function(root){
'use strict';
root.TBA_BILDFARBE=async u=>{
  if(!u)return '';
  try{
    const b=new Image();b.crossOrigin='anonymous';await new Promise((ja,nein)=>{b.onload=ja;b.onerror=nein;b.src=u});
    const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d',{willReadFrequently:true}),q=Math.min(b.naturalWidth,b.naturalHeight)*.6;x.drawImage(b,(b.naturalWidth-q)/2,(b.naturalHeight-q)/2,q,q,0,0,8,8);
    // Was durchsichtig ist, hat keine Farbe: ein freigestelltes Muster zählt nur mit seinem Material.
    const d=x.getImageData(0,0,8,8).data,m=[0,0,0];let deckt=0;for(let i=0;i<d.length;i+=4){deckt+=d[i+3];for(let k=0;k<3;k++)m[k]+=d[i+k]*d[i+3]}if(deckt<255)return '';return '#'+m.map(v=>Math.round(v/deckt).toString(16).padStart(2,'0')).join('');
  }catch{return ''}
};
})(window);
