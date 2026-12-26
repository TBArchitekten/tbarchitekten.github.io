/* TBA Office · Modell: die Befunde zurück nach Archicad (26.12.2026, Claude). BCF 2.1 ist das offene Format, in dem Prüfprogramme ihre Stellen weitergeben: je Befund
   ein Titel, ein Text, die Bauteile und der Blick darauf. Archicad erkennt die Bauteile an ihrer IFC-Kennung und zeigt sie im eigenen Modell.
   Rein, ohne DOM (Browser: window.TBA_MODELL_BCF, Node: module.exports). Das Verpacken macht projektdokumente-export.js (zip). */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TBA_MODELL_BCF=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const x=t=>String(t??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),KOPF='<?xml version="1.0" encoding="UTF-8"?>\n',NS=' xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"',IFC=/^[0-3][0-9A-Za-z_$]{21}$/;
// Dieselbe Sache, dieselbe Kennung: Wird ein Befund ein zweites Mal übergeben, ist es für Archicad derselbe.
function uuid(text){let o='';for(let n=0;n<4;n++){let h=2166136261^(n*2654435761);for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);h^=h>>>16;o+=(h>>>0).toString(16).padStart(8,'0')}return o.slice(0,8)+'-'+o.slice(8,12)+'-8'+o.slice(13,16)+'-'+((parseInt(o[16],16)&3)|8).toString(16)+o.slice(17,20)+'-'+o.slice(20,32)}
const STUFE=Object.freeze({fehler:['Fehler','Hoch'],pruefen:['Prüfen','Mittel'],hinweis:['Hinweis','Niedrig']}),WINKEL=45,rund=n=>String(Math.round(n*1e4)/1e4),punkt=(name,p)=>'<'+name+'><X>'+rund(p[0])+'</X><Y>'+rund(p[1])+'</Y><Z>'+rund(p[2])+'</Z></'+name+'>';
/* dateien({projekt, datei, geschrieben, ifcProjekt, autor, jetzt, befunde:[{id, titel, satz, stufe, gruppe, je:[{text}], teile:[IFC-Kennung], kamera:{punkt, richtung, hoch, winkel, weit}, bild: Uint8Array}]}) → [{name, daten}] */
function dateien({projekt='',datei='',geschrieben='',ifcProjekt='',autor='',jetzt=new Date(),befunde=[]}){
  const wann=jetzt.toISOString().replace(/\.\d+Z$/,'Z'),out=[{name:'bcf.version',daten:KOPF+'<Version VersionId="2.1"'+NS+'><DetailedVersion>2.1</DetailedVersion></Version>'},
    {name:'project.bcfp',daten:KOPF+'<ProjectExtension'+NS+'><Project ProjectId="'+uuid('projekt '+projekt)+'"><Name>'+x(projekt)+'</Name></Project><ExtensionSchema></ExtensionSchema></ProjectExtension>'}];
  befunde.forEach((b,i)=>{
    const id=uuid(projekt+' '+b.id),blick=uuid(id+' Blick'),[art,rang]=STUFE[b.stufe]||STUFE.pruefen,teile=[...new Set(b.teile||[])].filter(t=>IFC.test(t)).slice(0,500),text=[b.satz,...(b.je||[]).slice(0,30).map(q=>'· '+q.text)].filter(Boolean).join('\n'),komp=l=>l.map(t=>'<Component IfcGuid="'+t+'"/>').join('');
    out.push({name:id+'/markup.bcf',daten:KOPF+'<Markup'+NS+'><Header><File'+(IFC.test(ifcProjekt)?' IfcProject="'+ifcProjekt+'"':'')+' isExternal="true"><Filename>'+x(datei)+'</Filename>'+(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(geschrieben)?'<Date>'+x(geschrieben)+'</Date>':'')+'</File></Header><Topic Guid="'+id+'" TopicType="'+art+'" TopicStatus="Offen"><Title>'+x(b.titel)+'</Title><Priority>'+rang+'</Priority><Index>'+(i+1)+'</Index><Labels>'+x(b.gruppe)+'</Labels><CreationDate>'+wann+'</CreationDate><CreationAuthor>'+x(autor)+'</CreationAuthor><Description>'+x(text)+'</Description></Topic>'+(b.kamera?'<Viewpoints Guid="'+blick+'"><Viewpoint>viewpoint.bcfv</Viewpoint>'+(b.bild?'<Snapshot>snapshot.png</Snapshot>':'')+'</Viewpoints>':'')+'</Markup>'});
    if(!b.kamera)return;
    // BCF 2.1 lässt nur Blickwinkel von 45 bis 60 Grad zu: Die Kamera rückt so weit heran, dass am Ziel dasselbe zu sehen ist.
    const k=b.kamera,heran=k.weit*(1-Math.tan(k.winkel*Math.PI/360)/Math.tan(WINKEL*Math.PI/360)),p=k.punkt.map((v,j)=>v+k.richtung[j]*heran);
    out.push({name:id+'/viewpoint.bcfv',daten:KOPF+'<VisualizationInfo Guid="'+blick+'"'+NS+'><Components><ViewSetupHints SpacesVisible="false" SpaceBoundariesVisible="false" OpeningsVisible="false"/>'+(teile.length?'<Selection>'+komp(teile)+'</Selection>':'')+'<Visibility DefaultVisibility="true"/></Components><PerspectiveCamera>'+punkt('CameraViewPoint',p)+punkt('CameraDirection',k.richtung)+punkt('CameraUpVector',k.hoch)+'<FieldOfView>'+WINKEL+'</FieldOfView></PerspectiveCamera></VisualizationInfo>'});
    if(b.bild)out.push({name:id+'/snapshot.png',daten:b.bild});
  });
  return out;
}
return Object.freeze({dateien,uuid});
});
