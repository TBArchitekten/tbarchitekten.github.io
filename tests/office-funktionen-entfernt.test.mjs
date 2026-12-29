// Entfernte Edge Functions (08.12.2026; Gari zu office-assistant: «si, retíralo»). Der Workflow nimmt aus Supabase nur,
// was in supabase/retired-functions.txt steht und hier keinen Ordner mehr hat; niemand ruft sie noch auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';

const wurzel=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,wurzel),'utf8');
const liste=read('supabase/retired-functions.txt').split('\n').map(z=>z.trim()).filter(z=>z&&!z.startsWith('#'));

test('Die Liste: nur einfache Namen, ohne Ordner und ohne Eintrag in config.toml',()=>{
  assert.deepEqual(liste,['office-assistant','office-romy-mission-runner','office-messung','isabella-chat-runner']);
  const cfg=read('supabase/config.toml');
  for(const f of liste){
    assert.match(f,/^[a-z0-9-]+$/);
    assert.equal(existsSync(new URL('supabase/functions/'+f,wurzel)),false,f+' hat noch einen Ordner');
    assert.ok(!cfg.includes('[functions.'+f+']'),f+' steht noch in config.toml');
  }
});

test('Der Workflow: von Hand, nur auf main, prüft die Liste und danach, dass nichts mehr läuft',()=>{
  const wf=read('.github/workflows/retire-functions.yml');
  assert.match(wf,/on:\n  workflow_dispatch:\n/);
  assert.match(wf,/github\.ref == 'refs\/heads\/main'/);
  assert.match(wf,/environment: supabase/);
  assert.match(wf,/PROJECT_REF: ynzsbemisjvfgbqcqliq/);
  assert.match(wf,/if \[ -e "supabase\/functions\/\$f" \]; then echo "::error::\$f still has a folder in supabase\/functions"; exit 1; fi/);
  assert.match(wf,/supabase functions delete "\$f" --project-ref "\$PROJECT_REF" --yes/);
  assert.match(wf,/name: Check they are gone[\s\S]*supabase functions list --project-ref "\$PROJECT_REF" > after\.txt[\s\S]*exit \$left/);
  assert.match(read('.github/workflows/deploy-functions.yml'),/default: 'isabella-chat'/);
});

test('Niemand ruft eine entfernte Funktion noch auf (Seiten, Skripte, Funktionen)',()=>{
  const dateien=[];
  const sammle=(ordner)=>{
    for(const name of readdirSync(new URL(ordner,wurzel))){
      if(['node_modules','.git','tests','docs','migrations'].includes(name))continue;
      const pfad=ordner+name;
      if(statSync(new URL(pfad,wurzel)).isDirectory())sammle(pfad+'/');
      else if(/\.(js|mjs|ts|html)$/.test(name))dateien.push(pfad);
    }
  };
  sammle('');
  assert.ok(dateien.length>100);
  const treffer=[];
  for(const datei of dateien){
    const code=read(datei);
    for(const f of liste)
      if(code.includes('/functions/v1/'+f+"'")||code.includes('/functions/v1/'+f+'"')||code.includes("invoke('"+f+"'")||code.includes('invoke("'+f+'"'))
        treffer.push(datei+' → '+f);
  }
  assert.deepEqual(treffer,[]);
});
