// Bilder aus der Zwischenablage (01.12.2026, Gari: «hago el recorte […] en el textbox solo uso ctrl + v y se pega»).
// Ein Ausschnitt aus dem Snipping Tool, ein kopiertes Bild aus dem Browser: Strg+V im Eingabefeld legt es als Anhang
// bereit, wie die Büroklammer. Kopierter Text geht vor: Wer aus Excel oder Word kopiert, bekommt dort Text und dazu ein
// Bild davon; eingefügt wird dann der Text. Gilt im Chat mit dem Assistenten, in den Nachrichten und in den Threads.
(function(){
  'use strict';
  const zwei=n=>String(n).padStart(2,'0');
  const stempel=d=>`${d.getFullYear()}-${zwei(d.getMonth()+1)}-${zwei(d.getDate())} ${zwei(d.getHours())}.${zwei(d.getMinutes())}.${zwei(d.getSeconds())}`;
  const istBild=f=>!!f&&/^image\//i.test(String(f.type||''));
  // Das Snipping Tool und der Browser nennen jedes Bild «image.png»; ein Bildschirmfoto bekommt Datum und Uhrzeit.
  const allgemein=name=>!name||/^(image|bild|unbenannt|untitled|clipboard)(\s*\(\d+\))?\.(png|jpe?g|gif|webp|bmp)$/i.test(String(name));

  function bilder(event,{jetzt=new Date()}={}){
    const daten=event?.clipboardData;
    if(!daten)return [];
    let text='';try{text=String(daten.getData?.('text/plain')||'')}catch{}
    if(text.trim())return [];
    const ausItems=[...(daten.items||[])].filter(i=>i&&i.kind==='file'&&/^image\//i.test(String(i.type||''))).map(i=>i.getAsFile?.()).filter(istBild);
    const liste=ausItems.length?ausItems:[...(daten.files||[])].filter(istBild);
    return liste.slice(0,10).map((f,i)=>{
      if(!allgemein(f.name))return f;
      const endung=(String(f.type).split('/')[1]||'png').toLowerCase().replace('jpeg','jpg').replace(/[^a-z0-9]/g,'')||'png';
      const name=`Bildschirmfoto ${stempel(jetzt)}${liste.length>1?' ('+(i+1)+')':''}.${endung}`;
      try{return new File([f],name,{type:f.type,lastModified:jetzt.getTime()})}catch{return f}
    });
  }

  window.TBA_ZWISCHENABLAGE={bilder,istBild};
})();
