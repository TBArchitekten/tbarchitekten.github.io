// Die Assistenten im Office reagieren wie ein Kollege (07.12.2026). Gari: «acerca a los asistentes a que reaccionen como tú
// lo harías, do not give up. Súbelos de OpenAI Terra medio a alto.» Annahmen nennen und vorschlagen statt ablehnen,
// Rückfrage nur mit Varianten; im Gespräch der Listen fachlich ausarbeiten, Fakten nie erfinden; Denktiefe «high».
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
import {anweisungen as kostenAnweisungen} from '../supabase/functions/office-kosten-ai/core.mjs';
import {anweisungen as vergleichAnweisungen} from '../supabase/functions/office-kostenvergleich-ai/core.mjs';
import {anweisungen as listenAnweisungen} from '../supabase/functions/office-dokumente-ai/core.mjs';

const KOLLEGE='Ist etwas offen, triff eine fachlich begründete Annahme, nenne sie und mach trotzdem einen brauchbaren Vorschlag, statt abzulehnen oder nur nachzufragen.';

test('Kostenberechnung und Kostenvergleich: Annahmen statt Ablehnung, Rückfrage nur mit Varianten, Denktiefe hoch',()=>{
  for(const [name,a,edge] of [['Kostenberechnung',kostenAnweisungen(),read('supabase/functions/office-kosten-ai/index.ts')],
    ['Kostenvergleich',vergleichAnweisungen(),read('supabase/functions/office-kostenvergleich-ai/index.ts')]]){
    assert.ok(a.includes('Arbeite wie ein erfahrener Kollege im Büro, nicht wie ein Formular'),name);
    assert.ok(a.includes(KOLLEGE),name);
    assert.ok(a.includes('dann mit zwei bis drei konkreten Varianten, zwischen denen die Person nur wählen muss.'),name);
    assert.ok(!a.includes('Ist der Auftrag unklar, frag nach'),name+': nicht mehr bei jeder Unklarheit nachfragen');
    assert.match(edge,/reasoning:\{effort:gross\?"low":"high"\}/,name+': große Importe bleiben schnell, das Gespräch denkt tief');
  }
});

test('Listen: im Gespräch fachlich ausarbeiten («Vorschlag KI»), Fakten nie erfinden; beim Auslesen weiter «Rate nie»',()=>{
  const g=listenAnweisungen('gespraech','entscheidungsliste');
  assert.ok(g.includes('arbeite es fachlich aus deinem Wissen aus und schreib in begruendung «Vorschlag KI: …»'));
  assert.ok(g.includes('Fakten (Termine, Beschlüsse, Zahlen, wer was gesagt oder entschieden hat) erfindest du nie'));
  assert.ok(g.includes('Eine Entscheidung des Auftraggebers trägst du nie ein'),'Entscheidungen trägt weiter nur das Team ein');
  assert.ok(!g.includes('Rate nie'),'im Gespräch hilft er beim Ausarbeiten');
  assert.ok(listenAnweisungen('vorschlaege','klaerungsliste').includes('Rate nie. Was nicht im Material steht, bleibt leer.'),'Auslesen bleibt streng');
  assert.match(read('supabase/functions/office-dokumente-ai/index.ts'),/reasoning:\{effort:action==="vorschlaege"\|\|action==="gespraech"\?"high":"low"\}/);
});

test('Terminplan: Planer und Gespräch auf «high», mit Zeit dafür; Secret kann es ohne Deploy ändern',()=>{
  const edge=read('supabase/functions/office-terminplan-ai/index.ts');
  assert.match(edge,/\?Deno\.env\.get\("OFFICE_TERMINPLAN_EFFORT"\):"high";/);
  assert.match(edge,/\["rebuild","transform"\]\.includes\(effectiveAction\)\?135000:\(allParts\.length\?125000:110000\)/);
});
