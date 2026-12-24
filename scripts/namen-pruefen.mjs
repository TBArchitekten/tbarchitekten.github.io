// Ruft irgendwo ein Skript etwas, das es nicht gibt? So ein Fehler zeigt sich sonst erst, wenn jemand genau diesen Weg geht:
// Mal öffnet sich eine Seite nicht mehr, mal tut ein Knopf einfach nichts.
//   node scripts/namen-pruefen.mjs [Ordner des Repos]
//   PRUEF_MODULE=<Ordner mit node_modules> node scripts/namen-pruefen.mjs     wenn typescript nicht im Repo liegt
// Drei Prüfungen:
//   ungenutzt()  Funktionen und feste Werte der obersten Ebene, die von nirgendwo zu erreichen sind; auch Gruppen, die nur einander rufen
//   unbekannt()  Namen, die in keinem Zusammenhang erklärt sind (Skripte der Seiten, Skripte in den Seiten, Funktionen auf dem Server)
//   glieder()    was eines unserer Module (window.TBA_…, window.ISABELLA_APP …) nicht anbietet und trotzdem gerufen wird, auch mit «?.»
// Der Test tests/office-namen.test.mjs lässt sie über das ganze Repo laufen.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const REPO=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

// Der Übersetzer von TypeScript liest die Skripte; er liegt nicht im Repo. Fehlt er, kommt null zurück.
export function uebersetzer(){
  for(const ort of [process.env.PRUEF_MODULE&&path.join(path.resolve(process.env.PRUEF_MODULE),'x.js'),import.meta.url].filter(Boolean))try{return createRequire(ort)('typescript')}catch{}
  return null;
}

// Was eine Seite oder der Server mitbringt, ohne dass es im selben Skript steht.
const UMGEBUNG='declare const supabase:any,PDFLib:any,launchQueue:any,process:any,module:any,require:any,Buffer:any,Deno:any,EdgeRuntime:any,clients:any,registration:any,skipWaiting:any,importScripts:any,WorkerGlobalScope:any;';
// Fremde Bündel prüfen wir nicht.
const FREMD=/(?:^|\/)office-avatar-3d\.js$|\.min\.js$|\.d\.ts$/;

export function quellen(repo=REPO){
  const l=[],nimm=(ordner,endung,tief=false)=>{
    const d=path.join(repo,ordner);if(!fs.existsSync(d))return;
    for(const e of fs.readdirSync(d,{withFileTypes:true})){
      const p=path.posix.join(ordner,e.name);
      if(e.isDirectory()){if(tief&&e.name!=='node_modules')nimm(p,endung,true)}else if(endung.test(e.name)&&!FREMD.test(p))l.push(p);
    }};
  for(const o of ['.','app','app/live','pages','shared'])nimm(o,/\.(js|mjs|html)$/);
  nimm('supabase/functions',/\.(ts|js|mjs)$/,true);
  return l.map(p=>({p,text:nurSkripte(p,fs.readFileSync(path.join(repo,p),'utf8')),server:p.startsWith('supabase')})).filter(q=>q.text.trim());
}
// Von einer Seite bleiben nur die Skripte; alles andere wird zu leeren Zeilen, damit die Zeile im Bericht stimmt.
export function nurSkripte(p,text){
  if(!p.endsWith('.html'))return text;
  let neu='',ab=0;const leer=t=>t.replace(/[^\n]/g,' ');
  for(const m of text.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?:application\/(?:ld\+)?json|importmap|text\/template)")[^>]*>([\s\S]*?)<\/script>/g)){
    const i=m.index+m[0].indexOf('>')+1;neu+=leer(text.slice(ab,i))+m[1];ab=i+m[1].length;
  }
  return neu+leer(text.slice(ab));
}

export function unbekannt(ts,liste){
  const V='/pruefung/',dateien=new Map(liste.map(q=>[V+q.p.replace(/\.html$/,'.html.js'),{...q,text:q.text+'\nexport {};\n'}]));
  dateien.set(V+'umgebung.d.ts',{text:UMGEBUNG});
  const host=ts.createCompilerHost({}),lies=host.getSourceFile.bind(host),da=host.fileExists.bind(host),roh=host.readFile.bind(host);
  host.fileExists=f=>dateien.has(f)||da(f);host.readFile=f=>dateien.get(f)?.text??roh(f);
  host.getSourceFile=(f,ziel,...r)=>dateien.has(f)?ts.createSourceFile(f,dateien.get(f).text,ziel,true):lies(f,ziel,...r);
  host.writeFile=()=>{};host.getCurrentDirectory=()=>V;
  const programm=ts.createProgram([...dateien.keys()],{allowJs:true,checkJs:true,noEmit:true,noResolve:true,skipLibCheck:true,types:[],moduleDetection:ts.ModuleDetectionKind.Force,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ESNext,lib:['lib.esnext.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts','lib.dom.asynciterable.d.ts']},host),funde=[];
  for(const f of programm.getSourceFiles()){
    const q=dateien.get(f.fileName);if(!q?.p)continue;
    const zeile=n=>f.getLineAndCharacterOfPosition(n).line+1,geprueft=new Set();
    // «typeof x» fragt gerade, ob es den Namen gibt; was danach kommt, ist damit gesichert.
    (function geh(n){if(ts.isTypeOfExpression(n)&&ts.isIdentifier(n.expression))geprueft.add(n.expression.text);ts.forEachChild(n,geh)})(f);
    for(const x of programm.getSyntacticDiagnostics(f))funde.push({datei:q.p,zeile:zeile(x.start),name:'Satzbau: '+ts.flattenDiagnosticMessageText(x.messageText,' ')});
    for(const x of programm.getSemanticDiagnostics(f)){
      const name=/^Cannot find name '([A-Za-z_$][\w$]*)'/.exec(ts.flattenDiagnosticMessageText(x.messageText,' '))?.[1];
      if(name&&!geprueft.has(name))funde.push({datei:q.p,zeile:zeile(x.start),name});
    }
  }
  return funde;
}

const NAME=/^(?:TBA|MINDS|ISABELLA|OFFICE)[A-Z0-9_a-z]*$/,WELT=/^(?:window|root|self|globalThis|global|w)$/;
export function glieder(ts,liste){
  const S=ts.SyntaxKind,nackt=e=>{while(e&&ts.isParenthesizedExpression(e))e=e.expression;return e};
  const baum=liste.filter(q=>!q.server).map(q=>({q,f:ts.createSourceFile(q.p+'.js',q.text,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS)}));
  const jeder=(f,tu)=>(function geh(n){tu(n);ts.forEachChild(n,geh)})(f),oder=e=>ts.isBinaryExpression(e)&&[S.BarBarToken,S.QuestionQuestionToken].includes(e.operatorToken.kind);
  const setzt=n=>ts.isBinaryExpression(n)&&[S.EqualsToken,S.BarBarEqualsToken,S.QuestionQuestionEqualsToken].includes(n.operatorToken.kind);
  const modulVon=e=>{e=nackt(e);return e&&ts.isPropertyAccessExpression(e)&&ts.isIdentifier(e.expression)&&WELT.test(e.expression.text)&&NAME.test(e.name.text)?e.name.text:''};
  // Kurznamen: const K=window.TBA_X und const k=()=>window.TBA_X. Was im selben Skript noch etwas anderes heißt, zählt nicht.
  for(const b of baum){
    const kurz=new Map(),mal=new Map();
    jeder(b.f,n=>{
      if((ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isBindingElement(n))&&ts.isIdentifier(n.name))mal.set(n.name.text,(mal.get(n.name.text)||0)+1);
      if(!ts.isVariableDeclaration(n)||!ts.isIdentifier(n.name)||!n.initializer)return;
      let e=nackt(n.initializer),ruf='';if(ts.isArrowFunction(e)&&!e.parameters.length&&!ts.isBlock(e.body)){e=nackt(e.body);ruf='()'}
      if(oder(e))e=nackt(e.left);const m=modulVon(e);if(m)kurz.set(n.name.text+ruf,m);
    });
    b.modul=e=>{
      e=nackt(e);const m=modulVon(e);if(m||!e)return m;
      if(ts.isIdentifier(e))return mal.get(e.text)===1&&kurz.get(e.text)||(!mal.has(e.text)&&NAME.test(e.text)?e.text:'');
      return ts.isCallExpression(e)&&!e.arguments.length&&ts.isIdentifier(e.expression)&&mal.get(e.expression.text)===1&&kurz.get(e.expression.text+'()')||'';
    };
    b.mal=mal;
  }
  // Woher ein Name kommt: eine Erklärung im selben Skript oder der Parameter einer Funktion, die an Ort und Stelle gerufen wird.
  const woher=(id,von)=>{
    for(let n=von.parent;n;n=n.parent){
      if(ts.isFunctionLike(n)){const i=n.parameters?.findIndex(p=>ts.isIdentifier(p.name)&&p.name.text===id);if(i>=0){let r=n;while(ts.isParenthesizedExpression(r.parent))r=r.parent;return ts.isCallExpression(r.parent)&&nackt(r.parent.expression)===n?r.parent.arguments[i]:null}}
      for(const s of n.statements||[]){
        if(ts.isFunctionDeclaration(s)&&s.name?.text===id)return s;
        if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.name.text===id)return d.initializer||null;
      }
    }
    return null;
  };
  const kehrt=f=>{if(!f.body)return [];if(!ts.isBlock(f.body))return [f.body];const l=[];(function geh(n){if(ts.isReturnStatement(n)){if(n.expression)l.push(n.expression);return}if(!ts.isFunctionLike(n))ts.forEachChild(n,geh)})(f.body);return l};
  const nichts=()=>({kann:new Set(),offen:false}),unklar=()=>({kann:new Set(),offen:true}),dazu=(a,b)=>{for(const x of b.kann)a.kann.add(x);a.offen=a.offen||b.offen;return a};
  // Welche Namen ein Ausdruck anbietet. «offen» heißt: nicht genau zu sagen, dann schweigt die Prüfung.
  function bietet(e,tiefe=0){
    e=nackt(e);if(!e||tiefe>12)return unklar();const weiter=x=>bietet(x,tiefe+1);
    if(ts.isObjectLiteralExpression(e)){const o=nichts();for(const p of e.properties){if(ts.isSpreadAssignment(p))dazu(o,weiter(p.expression));else if(p.name&&(ts.isIdentifier(p.name)||ts.isStringLiteral(p.name)))o.kann.add(p.name.text);else o.offen=true}return o}
    if(ts.isIdentifier(e)){
      const h=woher(e.text,e);if(!h||h===e)return unklar();const o=weiter(h);
      jeder(e.getSourceFile(),n=>{if(!setzt(n))return;const l=nackt(n.left);if(ts.isPropertyAccessExpression(l)&&ts.isIdentifier(l.expression)&&l.expression.text===e.text)o.kann.add(l.name.text);else if(ts.isElementAccessExpression(l)&&ts.isIdentifier(l.expression)&&l.expression.text===e.text)o.offen=true});
      return o;
    }
    if(oder(e))return modulVon(e.left)?weiter(e.right):unklar();
    if(setzt(e))return weiter(e.right);
    if(ts.isCallExpression(e)){
      const c=nackt(e.expression),ruft=c.getText();
      if(ruft==='Object.freeze'||ruft==='Object.seal')return weiter(e.arguments[0]);
      if(ruft==='Object.assign')return e.arguments.reduce((o,a)=>dazu(o,weiter(a)),nichts());
      const f=ts.isIdentifier(c)?nackt(woher(c.text,c)):c;
      if(f&&ts.isFunctionLike(f)){const l=kehrt(f);return l.length?l.reduce((o,x)=>dazu(o,weiter(x)),nichts()):unklar()}
    }
    return unklar();
  }
  const module=new Map(),M=n=>{if(!module.has(n))module.set(n,{...nichts(),da:false});return module.get(n)};
  for(const {f,modul} of baum)jeder(f,n=>{
    if(setzt(n)){
      const m=modulVon(n.left),l=nackt(n.left);
      if(m){M(m).da=true;dazu(M(m),bietet(n.right))}
      else if(ts.isPropertyAccessExpression(l)&&modul(l.expression))M(modul(l.expression)).kann.add(l.name.text);
      else if(ts.isElementAccessExpression(l)&&modul(l.expression))M(modul(l.expression)).offen=true;
    }else if(ts.isCallExpression(n)&&n.expression.getText()==='Object.assign'&&modul(n.arguments[0]))for(const a of n.arguments.slice(1))dazu(M(modul(n.arguments[0])),bietet(a));
  });
  const funde=[];
  for(const {q,f,modul} of baum)jeder(f,n=>{
    if(!ts.isPropertyAccessExpression(n))return;const name=modul(n.expression),m=name&&module.get(name);
    if(m?.da&&!m.offen&&!m.kann.has(n.name.text))funde.push({datei:q.p,zeile:f.getLineAndCharacterOfPosition(n.name.getStart()).line+1,name:name+'.'+n.name.text});
  });
  return {funde,module:[...module.values()].filter(m=>m.da).length,genau:[...module.values()].filter(m=>m.da&&!m.offen).length};
}

// Was niemand mehr braucht: bis zum 24.12.2026 trug die App rund 200.000 Zeichen aus Window mit, die im Office nie liefen.
export function ungenutzt(ts,liste){
  const funde=[];
  for(const q of liste){
    if(q.server||q.p.endsWith('.html'))continue;
    const f=ts.createSourceFile(q.p,q.text,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS),jeEbene=new Map();
    (function geh(n){if(ts.isFunctionDeclaration(n)&&n.name)jeEbene.set(n.parent,(jeEbene.get(n.parent)||0)+1);ts.forEachChild(n,geh)})(f);
    const ebene=[...jeEbene].sort((a,b)=>b[1]-a[1])[0]?.[0];if(!ebene?.statements)continue;
    // Erklärungen ohne Wirkung beim Laden; alles andere, auch ein Aufruf in einem festen Wert, ist eine Wurzel.
    const was=new Map(),still=i=>!i||ts.isArrowFunction(i)||ts.isFunctionExpression(i)||/^(?:[\d'"`[{(!-]|new (?:Map|Set|WeakMap|WeakSet)\b|Object\.freeze\b|false\b|true\b|null\b|\/)/.test(i.getText());
    for(const s of ebene.statements){
      if(ts.isFunctionDeclaration(s)&&s.name)was.set(s.name.text,s);
      else if(ts.isVariableStatement(s)&&!s.modifiers)for(const d of s.declarationList.declarations)if(ts.isIdentifier(d.name)&&still(d.initializer))was.set(d.name.text,d);
    }
    const knoten=new Map([...was].map(([k,n])=>[n,k])),ruft=new Map([...was.keys()].map(k=>[k,new Set()])),wurzel=new Set();
    (function geh(n,von){
      von=knoten.get(n)||von;
      if(ts.isIdentifier(n)){const p=n.parent;if(!((ts.isPropertyAccessExpression(p)||ts.isPropertyAssignment(p)||ts.isFunctionDeclaration(p)||ts.isVariableDeclaration(p)||ts.isMethodDeclaration(p))&&p.name===n))(von?ruft.get(von):wurzel).add(n.text)}
      ts.forEachChild(n,x=>geh(x,von));
    })(f,null);
    const da=new Set(),offen=[...wurzel];while(offen.length){const k=offen.pop();if(!was.has(k)||da.has(k))continue;da.add(k);offen.push(...ruft.get(k))}
    for(const [k,n] of was)if(!da.has(k))funde.push({datei:q.p,zeile:f.getLineAndCharacterOfPosition(n.getStart()).line+1,name:k});
  }
  return funde;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const ts=uebersetzer();if(!ts){console.error('Das Paket typescript fehlt: npm install --no-save typescript@5.9.3');process.exit(2)}
  const liste=quellen(process.argv[2]?path.resolve(process.argv[2]):REPO),a=unbekannt(ts,liste),b=glieder(ts,liste),c=ungenutzt(ts,liste);
  for(const f of c)console.log('· '+f.datei+':'+f.zeile+'  '+f.name+' (ungenutzt)');
  for(const f of [...a,...b.funde])console.log('✗ '+f.datei+':'+f.zeile+'  '+f.name);
  console.log(liste.length+' Skripte und '+b.genau+' von '+b.module+' Modulen geprüft, '+(a.length+b.funde.length)+' unbekannte Namen');
  process.exit(a.length+b.funde.length?1:0);
}
