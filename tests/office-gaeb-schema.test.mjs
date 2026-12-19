// GAEB DA XML 3.3: zweite Prüfung der Dateien des Office (19.12.2026, Gari: «haz todos los pendientes que faltan del
// LPH6-7»). Unabhängig von den Rundweg-Tests in office-lv.test.mjs: je Austauschphase die erlaubten Elemente, ihre
// Reihenfolge (xs:sequence) und die Pflichtelemente, übertragen aus den Phasen-Profilen der freien Bibliothek pyGAEB
// 1.21.0 (MIT, pygaeb/writer/phase_profiles.py und gaeb_writer.py; gelesen, nicht ausgeführt). Geprüft werden X81, X83,
// X84 und X86 aus den Muster-LVs und den Muster-Angeboten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const L=require('../lv-kern.js'),P=require('../preisspiegel-kern.js'),D=require('../vergabe-dokumente.js');
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const MUSTER=JSON.parse(read('app/data/lv-muster-v0.1.json'));
const INDEX=JSON.parse(read('app/data/lv-muster-angebote/index.json'));

// ---------- Profile (aus pyGAEB übertragen) ----------
const GAEB_INFO=['Version','VersDate','Date','Time','ProgSystem','ProgName'];
const AWARD_INFO_LIB=['BoQID','Cat','Cur','CurLbl','OpenDate','OpenTime','EvalEnd','SubmLoc','CnstStart','CnstEnd','ContrNo','ContrDate','AcceptType','WarrDur','WarrUnit'];
const PRJ_INFO_LIB=['NamePrj','PrjID','LblPrj','Descrip','Cur','CurLbl','BidCommPerm','AlterBidPerm','UPFracDig','CtlgAssign'];
const BOQ_INFO_LIB=['Name','LblBoQ','Date','OutlCompl','BoQBkdn','NoUPComps','LblUPComp','LblTime','CtlgAssign','Totals','Ctlg'];
const BOQ_INFO_PFLICHT=['Name','LblBoQ','OutlCompl','BoQBkdn'];
// TypeMarker steht für die Art der Position (Provis, LumpSumItem, GlobItem …), immer zuerst.
const MARKER=['Provis','LumpSumItem','GlobItem','FreeQty','NotAppl','HourIt','KeyIt','ApprItem'];
const ITEM_LIB=['TypeMarker','UPBkdn','CONo','COStatus','QtyTBD','Qty','QtySplit','QU','CtlgAssign','UP','UPComp','DiscountPcnt','IT','VAT','Description','CostApproach'];
const ADRESSE=['Name1','Name2','Name3','Name4','Street','PCode','City','Country','ILN','Contact','Phone','Fax','Email','VATID'];
const ADRESSE_PFLICHT=['Name1','Street','PCode','City'];
const LIB={award:['DP','AwardInfo','OWN','CTR','CnstSite','BoQ'],awardPflicht:[],awardInfo:AWARD_INFO_LIB,prjInfo:PRJ_INFO_LIB,prjPflicht:[],
  boqInfo:BOQ_INFO_LIB,boqInfoPflicht:BOQ_INFO_PFLICHT,ctgy:['LblTx','CtlgAssign','BoQBody','Totals'],ctgyPflicht:['LblTx'],
  item:ITEM_LIB,itemPflicht:[],adressePflicht:false};
const PROFILE={
  X81:LIB,
  X83:{...LIB,award:['DP','AwardInfo','OWN','CnstSite','BoQ'],boqInfo:BOQ_INFO_LIB.filter(x=>x!=='Totals'),ctgy:['LblTx','CtlgAssign','BoQBody'],
    item:['TypeMarker','UPBkdn','CONo','COStatus','QtyTBD','Qty','QtySplit','QU','CtlgAssign','VAT','Description'],itemPflicht:['QU']},
  X84:{award:['DP','AwardInfo','CTR','BoQ'],awardPflicht:['CTR','BoQ'],awardInfo:['BoQID','Cur','CurLbl'],prjInfo:['NamePrj','PrjID','LblPrj'],prjPflicht:['NamePrj'],
    boqInfo:['Name','BoQBkdn','Totals'],boqInfoPflicht:['Name','BoQBkdn'],ctgy:['BoQBody','Totals'],ctgyPflicht:['Totals'],
    item:['Qty','UP','UPComp','DiscountPcnt','IT','VAT','Description'],itemPflicht:[],adressePflicht:true},
  X86:{...LIB,awardPflicht:['OWN','CTR'],awardInfo:['Cur','CurLbl','CnstStart','CnstEnd','ContrNo','ContrDate','AcceptType','WarrDur','WarrUnit'],
    ctgyPflicht:['LblTx','Totals'],adressePflicht:true}
};

// ---------- Prüfen ----------
const kind=(el,n)=>el?.kinder.find(k=>k.name===n)||null;
const namen=el=>(el?.kinder||[]).map(k=>MARKER.includes(k.name)?'TypeMarker':k.name);
function reihenfolge(ort,el,erlaubt,pflicht=[]){
  const n=namen(el),fehler=[];
  let vorher=-1;
  for(const x of n){
    const i=erlaubt.indexOf(x);
    if(i<0)fehler.push(ort+': <'+x+'> ist hier nicht erlaubt');
    else if(i<vorher)fehler.push(ort+': <'+x+'> steht nach einem Element, das im Schema später kommt ('+n.join(', ')+')');
    else vorher=i;
  }
  for(const p of pflicht)if(!n.includes(p))fehler.push(ort+': Pflichtelement <'+p+'> fehlt');
  return fehler;
}
function pruefeDatei(xml,phase){
  const pr=PROFILE[phase],doc=L.xmlLesen(xml),g=kind(doc,'GAEB'),f=[];
  assert.ok(g,'GAEB');
  assert.equal(g.attrs.__ns,'http://www.gaeb.de/GAEB_DA_XML/DA'+phase.slice(1)+'/3.3');
  f.push(...reihenfolge('GAEB',g,['GAEBInfo','PrjInfo','Award'],['GAEBInfo','Award']));
  f.push(...reihenfolge('GAEBInfo',kind(g,'GAEBInfo'),GAEB_INFO,['Version','Date','ProgSystem']));
  if(kind(g,'PrjInfo'))f.push(...reihenfolge('PrjInfo',kind(g,'PrjInfo'),pr.prjInfo,pr.prjPflicht));
  const award=kind(g,'Award');
  f.push(...reihenfolge('Award',award,pr.award,['DP','BoQ',...pr.awardPflicht]));
  if(kind(award,'AwardInfo'))f.push(...reihenfolge('AwardInfo',kind(award,'AwardInfo'),pr.awardInfo));
  for(const partei of ['OWN','CTR']){
    const p=kind(award,partei);if(!p)continue;
    if(pr.adressePflicht)assert.ok(kind(p,'Address'),partei+' braucht eine Adresse');
    if(kind(p,'Address'))f.push(...reihenfolge(partei+'/Address',kind(p,'Address'),ADRESSE,pr.adressePflicht?ADRESSE_PFLICHT:[]));
  }
  const boq=kind(award,'BoQ');
  f.push(...reihenfolge('BoQ',boq,['BoQInfo','BoQBody'],['BoQInfo','BoQBody']));
  const info=kind(boq,'BoQInfo');
  f.push(...reihenfolge('BoQInfo',info,pr.boqInfo,pr.boqInfoPflicht));
  for(const b of info.kinder.filter(k=>k.name==='BoQBkdn'))f.push(...reihenfolge('BoQBkdn',b,['Type','LV','Length','Num','Alignment'],['Type','Length']));
  let items=0,titel=0;
  const koerper=(body,ort)=>{
    const art=new Set(namen(body));
    if(art.has('BoQCtgy')&&art.has('Itemlist'))f.push(ort+': Titel und Positionen in derselben Ebene');
    for(const c of body.kinder){
      if(c.name==='BoQCtgy'){
        titel++;
        f.push(...reihenfolge('BoQCtgy '+c.attrs.RNoPart,c,pr.ctgy,pr.ctgyPflicht));
        if(!c.attrs.RNoPart)f.push('BoQCtgy ohne RNoPart');
        koerper(kind(c,'BoQBody'),ort+'/'+c.attrs.RNoPart);
      }else if(c.name==='Itemlist'){
        for(const it of c.kinder){
          if(it.name!=='Item'){f.push(ort+': <'+it.name+'> in der Itemlist');continue}
          items++;
          if(!it.attrs.ID||!it.attrs.RNoPart)f.push(ort+': Item ohne ID oder RNoPart');
          f.push(...reihenfolge('Item '+ort+'.'+it.attrs.RNoPart,it,pr.item,pr.itemPflicht));
          if(phase==='X84'&&kind(it,'Description')&&namen(kind(it,'Description')).some(x=>x!=='CompleteText'))f.push('X84: Beschreibung nur als CompleteText');
          // Texte (tgDescription): CompleteText nur mit DetailTxt (Langtext), danach der Kurztext; ohne Langtext der Kurztext allein.
          const desc=kind(it,'Description');
          if(desc&&phase!=='X84'){
            f.push(...reihenfolge('Description',desc,['CompleteText','OutlineText']));
            const ct=kind(desc,'CompleteText');
            if(ct){f.push(...reihenfolge('CompleteText',ct,['DetailTxt','OutlineText'],['DetailTxt']));
              f.push(...reihenfolge('DetailTxt',kind(ct,'DetailTxt'),['Style','Text','TextComplement','attachment']))}
            const ol=kind(ct,'OutlineText')||kind(desc,'OutlineText');
            if(!ol||!kind(kind(ol,'OutlTxt'),'TextOutlTxt'))f.push('Item '+it.attrs.RNoPart+': Kurztext fehlt (OutlineText/OutlTxt/TextOutlTxt)');
          }
        }
      }else f.push(ort+': <'+c.name+'> im BoQBody');
    }
  };
  koerper(kind(boq,'BoQBody'),'BoQ');
  // Die Ids (BoQ, Titel, Positionen) sind in der Datei eindeutig.
  const ids=[...xml.matchAll(/ ID="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,'Ids eindeutig');
  return {fehler:f,items,titel};
}

test('X81 und X83 der Muster-LVs: Elemente und Reihenfolge wie im Schema, Einheit in jeder Position',()=>{
  for(const lv of MUSTER.lvs)for(const phase of ['X81','X83']){
    const xml=L.gaebSchreiben(lv,{phase,datum:'2027-08-09'});
    const r=pruefeDatei(xml,phase);
    assert.deepEqual(r.fehler,[],phase+' VE '+lv.ve);
    assert.equal(r.items,[...L.allePositionen(lv)].length);
    assert.doesNotMatch(xml,/<UP>|<IT>|<Totals>|<CTR>/,phase+' ohne Preise und Bieter');
  }
});

test('X84 der Muster-Angebote: ohne Texte und Arten, mit Bieter und Summen; jede Datei nach dem Schema',()=>{
  for(const a of INDEX.angebote){
    const xml=read('app/data/lv-muster-angebote/'+a.datei);
    const r=pruefeDatei(xml,'X84');
    assert.deepEqual(r.fehler,[],a.datei);
    assert.doesNotMatch(xml,/<Provis>|<LumpSumItem>|<QU>|<LblTx>|<LblBoQ>/,a.datei+' ohne Arten, Einheiten und Titeltexte');
  }
  // Auch ein X84 direkt aus dem LV.
  const xml=L.gaebSchreiben(MUSTER.lvs[1],{phase:'X84',datum:'2028-04-25',bieter:{name:'Test',strasse:'Weg 1',plz:'00000',ort:'Ort'}});
  assert.deepEqual(pruefeDatei(xml,'X84').fehler,[]);
});

test('X86 (Auftrag) aus der Vergabe: Auftraggeber und Auftragnehmer mit Adresse, Summen je Titel, nach dem Schema',()=>{
  for(const lv of MUSTER.lvs){
    const angebote=INDEX.angebote.filter(a=>a.ve===lv.ve).map(a=>L.gaebLesen(read('app/data/lv-muster-angebote/'+a.datei)));
    const ps=P.preisspiegel(lv,angebote),j=ps.bieter.findIndex(b=>b.vollstaendig);
    const st=D.auftragsLv(lv,ps,j);
    const xml=L.gaebSchreiben(st,{phase:'X86',datum:'2027-09-16',auftragsdatum:'2027-09-16',bieter:{...angebote[j].bieter},auftraggeber:MUSTER.projektangaben.bauherrschaft});
    const r=pruefeDatei(xml,'X86');
    assert.deepEqual(r.fehler,[],'X86 VE '+lv.ve);
    assert.equal(r.items,[...L.allePositionen(lv)].length);
    assert.match(xml,/<Provis>WithoutTotal<\/Provis>/,'Bedarfspositionen behalten ihre Art');
  }
});

test('Die Prüfung selbst findet Fehler: falsche Reihenfolge, fremdes Element, fehlende Pflicht',()=>{
  const xml=L.gaebSchreiben(MUSTER.lvs[1],{phase:'X83',datum:'2028-03-31'});
  const vertauscht=xml.replace(/<Qty>([^<]*)<\/Qty><QU>([^<]*)<\/QU>/,'<QU>$2</QU><Qty>$1</Qty>');
  assert.match(pruefeDatei(vertauscht,'X83').fehler.join('\n'),/<Qty> steht nach einem Element, das im Schema später kommt/);
  const mitPreis=xml.replace(/<QU>([^<]*)<\/QU>/,'<QU>$1</QU><UP>1.00</UP>');
  assert.match(pruefeDatei(mitPreis,'X83').fehler.join('\n'),/<UP> ist hier nicht erlaubt/);
  const ohneEinheit=xml.replace(/<QU>[^<]*<\/QU>/,'');
  assert.match(pruefeDatei(ohneEinheit,'X83').fehler.join('\n'),/Pflichtelement <QU> fehlt/);
});
