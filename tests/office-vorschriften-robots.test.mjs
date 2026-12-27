// robots.txt, bevor das Office nachts eine amtliche Seite holt (27.12.2026). Erfundene Häuser, nichts ruft ein Netz auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {darf,grundDagegen,lesen} from '../supabase/functions/office-vorschriften/robots.mjs';
import {blatt,links} from '../supabase/functions/office-vorschriften/aus-pdf.mjs';
const A='https://amt.example';

test('Die Gruppe mit unserem Namen geht vor; die längste passende Regel gilt, bei gleicher Länge die, die erlaubt',()=>{
  const alle=lesen('User-agent: *\nDisallow: /suche\nAllow: /suche/hilfe\nDisallow: /*.pdf$\nCrawl-delay: 10\n\nUser-agent: AndererBot\nDisallow: /\n');
  assert.equal(alle.pause,10);assert.deepEqual(['/gesetze/','/suche?q=x','/suche/hilfe','/a/b.pdf','/a/b.pdf?x=1'].map(p=>darf(alle,A+p)),[true,false,true,false,true]);
  const wir=lesen('User-agent: *\nDisallow: /\n\nUser-agent: TBA-Office\nUser-agent: Zweiter\nDisallow: /intern/\n');assert.deepEqual(['/','/intern/x'].map(p=>darf(wir,A+p)),[true,false]);
  assert.equal(darf(lesen('User-agent: *\nDisallow:\n'),A+'/x'),true,'ein leeres Verbot verbietet nichts');assert.equal(darf(lesen(''),A+'/x'),true);assert.equal(darf(lesen('User-agent: *\nDisallow: /a\nAllow: /a\n'),A+'/a'),true);
  assert.equal(darf(lesen('User-agent: *\nDisallow: /übersicht/\n'),A+'/%C3%BCbersicht/1'),false,'Umlaute zählen gleich, wie immer sie geschrieben sind');
});

test('Ohne lesbare robots.txt wird nichts geholt; nur wo es keine gibt, ist alles offen; je Haus wird einmal gefragt',async()=>{
  const mit=(status,text='')=>grundDagegen(A+'/liste.pdf',async()=>({status,text}));
  assert.deepEqual([await mit(404),await mit(410),await mit(200,'User-agent: *\nDisallow: /geheim/'),await mit(200,'<!DOCTYPE html><html></html>')],['','','','']);
  assert.deepEqual([await mit(403),await mit(429),await mit(503),await mit(200,'User-agent: *\nDisallow: /')],['robots_403','robots_429','robots_503','robots_verbietet']);
  assert.match(await grundDagegen(A+'/x',async()=>{throw new Error('timeout')}),/^robots_unerreichbar: timeout$/);
  let n=0;const merk=new Map(),hole=async()=>{n++;return {status:200,text:'User-agent: *\nDisallow: /b'}};assert.deepEqual([await grundDagegen(A+'/a',hole,merk),await grundDagegen(A+'/b',hole,merk),n],['','robots_verbietet',1]);
});

test('Die Verweise einer Seite: ganze Adressen, jede einmal, mit ihren Worten; ein Blatt sagt, was wo steht',async()=>{
  const seite='<!-- <a href="/alt.pdf">alt</a> --><a class="x" href="/mm/liste.pdf?a=1&amp;b=2#seite=3"><span>Liste der</span>\n Baubestimmungen</a><a href=\'liste.pdf\' title="G&uuml;ltige Fassung"><img></a><a href="mailto:a@b.example">Post</a><a name="hier">Anker</a><a href="/mm/liste.pdf?a=1&b=2">noch einmal</a>';
  assert.deepEqual(links(seite,A+'/bau/index.html'),[[A+'/mm/liste.pdf?a=1&b=2','Liste der Baubestimmungen'],[A+'/bau/liste.pdf','Gültige Fassung']]);assert.deepEqual(links('',A),[]);
  const pdf={getPage:async()=>({view:[0,0,595.3,841.9],getTextContent:async()=>({items:[{str:'§ 1',transform:[1,0,0,1,70.04,800],height:9.96,width:14.31},{str:' ',transform:[1,0,0,1,0,0],height:0,width:0}]})})};
  assert.deepEqual(await blatt(pdf,1),{n:1,breit:595.3,hoch:841.9,stuecke:[[70,41.9,10,14.3,'§ 1']]});
});
