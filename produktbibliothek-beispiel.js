/* TBA Office · Beispielbilder der Produktbibliothek (02.01.2027, Claude): Eine Leistung wie «Zementestrich» oder «Doppelboden» hat kein Produkt
   und deshalb kein Foto. Statt einer grauen Fläche zeigt ihre Karte, was gemeint ist. Die Bilder sind eigene, gerechnete Ansichten (keine
   Produkte, keine Projekte) und liegen in produkt-beispiele/. Ein Foto, das jemand hochlädt, geht vor.
     TBA_PRODUKT_BEISPIEL(eintrag) → './produkt-beispiele/parkett.jpg' oder ''
   Nur für Leistungen: Bei einem Produkt sähe ein Beispiel wie das Produkt aus. Die Regeln lesen Name und Familie, die erste passende gilt. */
(function(root){
'use strict';
const REGELN=Object.freeze({
  bodenbelag:[[/sauna/,'saunaboden'],[/abdicht/,'abdichtung'],[/imprägn|fleckschutz/,'impraegnierung'],[/bodenaufbau/,'bodenaufbau'],[/schüttung/,'schuettung'],[/dämmung/,'daemmung'],
    [/leitfähig/,'ableitfaehig'],[/doppelboden|hohlboden|hohlraumboden/,'doppelboden'],[/holzdeck|terrassendiele/,'holzdeck'],[/salzbeständig/,'salzbestaendig'],
    [/\bos[- ]?beschichtung|oberflächenschutz/,'os-beschichtung'],[/beschichtung|epoxid/,'epoxid'],[/terrazzo.*ergänz/,'terrazzo-ergaenzen'],[/terrazzo.*(schleif|ausbesser|aufarbeit)/,'terrazzo-schleifen'],
    [/terrazzo/,'terrazzo'],[/naturstein|kalkstein|granit|marmor|schiefer|travertin/,'naturstein'],[/parkett|dielen|holzboden/,'parkett'],[/teppich|textil|nadelvlies|velours/,'textil'],
    [/fliese|feinstein|keramik|mosaik/,'fliesen'],[/estrich/,'estrich']],
  wandbelag:[[/sauna/,'saunaverkleidung'],[/glaswand|ganzglas/,'glaswand'],[/naturstein|kalkstein|granit|marmor|schiefer|travertin/,'naturstein-wand'],[/fliese|feinstein|keramik|mosaik/,'wandfliesen']],
  decke:[[/streckmetall/,'streckmetalldecke'],[/rasterdecke/,'rasterdecke'],[/akustik|gelocht/,'akustikdecke']],
  fassade:[[/lamelle/,'lamellen'],[/hinterlüftet.*putz/,'putz-hinterlueftet'],[/holzfaser/,'putz-holzfaser'],[/putz/,'aussenputz'],[/metallbekleidung|bronze/,'baubronze'],[/fassadenbekleidung/,'fassadenbekleidung']]
});
function beispiel(e){
  if(e?.typ!=='leistung')return '';
  const t=[e.name,e.familie].filter(Boolean).join(' · ').toLocaleLowerCase('de'),r=(REGELN[e.kategorie]||[]).find(([muster])=>muster.test(t));
  return r?'./produkt-beispiele/'+r[1]+'.jpg':'';
}
root.TBA_PRODUKT_BEISPIEL=Object.freeze(Object.assign(beispiel,{dateien:Object.freeze([...new Set(Object.values(REGELN).flat().map(([,d])=>d+'.jpg'))])}));
if(typeof module!=='undefined'&&module.exports)module.exports=root.TBA_PRODUKT_BEISPIEL;
})(typeof window!=='undefined'?window:globalThis);
