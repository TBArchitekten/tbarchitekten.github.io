// Führt die Seite eines Herstellers noch zum Produkt? Rechnet ohne Netz; das Holen steht in office-produkt-seiten/lauf.mjs.
// Dass eine Seite antwortet, genügt nicht: Manche Häuser schicken still auf ihre Startseite, manche zeigen ihre Fehlerseite wie jede andere.
// Deshalb zählt auch, ob das Produkt dort noch genannt wird. Im Zweifel meldet das Office nichts.

const zeichen = n => n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
const entziffern = s => s.replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => zeichen(parseInt(h, 16))).replace(/&#(\d{1,7});/g, (_, d) => zeichen(Number(d)))
  .replace(/&([a-z])(?:uml|acute|grave|circ|tilde|cedil|ring|slash|caron);/gi, '$1').replace(/&szlig;/gi, 'ss').replace(/&[a-z]{2,8};/gi, ' ');
const flach = s => entziffern(String(s ?? '')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();

// Wörter, die auf jeder Seite des Herstellers stehen können oder nur auf Deutsch in der Bibliothek: Sie sagen nicht, welches Produkt es ist.
const ALLGEMEIN = new Set(('abdeckplatte abdeckrahmen absaug armatur aufputz aufsatz ausziehbar badewanne beton betonwerkstein boden bodenbelag bodenplatten brause breit chrom dachfenster dekor dreiloch '
  + 'drehschalter dunkel einbau einbaustrahler einfach einhebel einsatz elektrisch email ethanolkamin farbe fenster fliese fliesen flach flachdachfenster freistehend fur fuss funkschalter garnitur glas griff gross grun handtuchwarmer '
  + 'heizkorper hell hoch horizontal innen kamin kaminofen keramik kippschalter klein knauf knebel kopfbrause kuchenarmatur kuchenmischer lang lackiert langschild leder leuchte licht listen links marmor matt messing mini mit '
  + 'modell naturstein niedrig oder ohne oval parkett pendelleuchte platte poliert profilzylinder quer rahmen rechteckig rechts regenbrause rosette rund rundum schalter schrank schuko schwarz seidenmatt select sensorarmatur '
  + 'spiegel spiegelschrank spulrandlos spultischmischer stahl standard stehend stehleuchte steckdose stein stoff stossgriff system taster tisch tischleuchte treppen tur turdrucker turgriff und universal unterputz urinal vertikal '
  + 'wand wandfliesen wandleuchte wandmodell wandspiegel warmeabzug wannenmischer waschbecken waschtisch waschtischarmatur waschtischmischer wechsel wechselschalter weiss winkelstufen wippe wippschalter zementfliese zoll '
  + 'the with and for switch light black white wall').split(' '));

/** Woran man das Produkt auf einer Seite erkennt: die Wörter seines Namens und seiner Serie, die nur zu ihm gehören. Bleibt nur Kurzes
    («PH 5», «R1», «060-100»), zählt es zusammen, wie es dasteht. */
export function merkworte({ name, serie, hersteller }) {
  const haus = new Set(flach(hersteller).split(' ')), eigen = s => flach(s).split(' ').filter(w => w && !haus.has(w) && !ALLGEMEIN.has(w));
  const lang = [...eigen(name), ...eigen(serie)].filter(w => /[a-z]/.test(w) ? w.length >= 3 : w.length >= 4);
  if (lang.length) return [...new Set(lang)];
  const kurz = eigen(name).slice(0, 2).join(' ');
  return /\d/.test(kurz) && kurz.length >= 2 ? [kurz] : [];
}

const teil = (html, re) => (re.exec(html)?.[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const FEHLERSEITE = /\b(404|page (?:not found|introuvable)|not found|(?:seite|produkt|artikel) (?:wurde )?(?:leider )?nicht gefunden|nicht (?:mehr )?(?:verfugbar|vorhanden)|pagina non trovata|no encontrad[ao]|page non trouvee|introuvable|niet gevonden|can ?t find|no longer (?:available|exists))\b/;
const ohneWww = h => h.replace(/^www\./, '');
const SPRACHE = /^[a-z]{2}(?:[-_][a-z]{2,4})?$/i, teile = pfad => pfad.split('/').filter(Boolean);
// «/», «/de», «/de-de/», «/en/int/home»: die Startseite eines Hauses oder einer Sprache.
const istStart = pfad => teile(pfad).every(x => SPRACHE.test(x) || /^(?:int|eu|global|home|start|index(?:\.\w+)?)$/i.test(x));
// Manche Häuser schicken jeden auf die Startseite seines Landes: Das sagt nichts über das Produkt.
const anderesLand = (von, nach) => { const a = teile(von)[0] || '', b = teile(nach)[0] || ''; return SPRACHE.test(a) && SPRACHE.test(b) && a.toLowerCase() !== b.toLowerCase(); };

/** antwort: {status, ziel, html}. vorher: ob die Seite das Produkt schon einmal genannt hat.
    → {stand, grund}: «da», «weg» (der Link führt nicht mehr zum Produkt) oder «offen» (nicht zu sagen). */
export function beurteilen(produkt, antwort, vorher = false) {
  const { status, ziel, html = '' } = antwort;
  if (status === 404 || status === 410) return { stand: 'weg', grund: 'nicht_gefunden' };
  if (status !== 200) return { stand: 'offen', grund: 'antwort_' + (status || 'keine') };
  const von = new URL(produkt.url), nach = new URL(ziel || produkt.url), worte = merkworte(produkt), seite = ' ' + flach(html.replace(/<style[\s\S]*?<\/style>/gi, ' ')) + ' ';
  const genannt = worte.some(w => seite.includes(' ' + w + ' ') || w.length >= 6 && seite.includes(w));
  const kopf = flach(teil(html, /<title[^>]*>([\s\S]*?)<\/title>/i) + ' ' + teil(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i));
  if (FEHLERSEITE.test(kopf) && !worte.some(w => (' ' + kopf + ' ').includes(' ' + w + ' '))) return { stand: 'weg', grund: 'fehlerseite' };
  if (istStart(nach.pathname) && !istStart(von.pathname)) return anderesLand(von.pathname, nach.pathname) ? { stand: 'offen', grund: 'anderes_land' } : { stand: 'weg', grund: 'startseite' };
  if (genannt) return { stand: 'da', grund: '' };
  if (ohneWww(nach.hostname) !== ohneWww(von.hostname)) return { stand: 'weg', grund: 'andere_seite' };
  return vorher ? { stand: 'weg', grund: 'name_fehlt' } : { stand: 'offen', grund: worte.length ? 'name_fehlt' : 'ohne_namen' };
}

const TAG = 864e5, MONAT = 28 * TAG;
/** Nur gewöhnliche Adressen im Netz: https, ein Name mit Punkt, keine Zahlenadresse, kein eigener Anschluss. → Adresse oder ''. */
export function adresse(url) {
  let u; try { u = new URL(String(url || '')); } catch { return ''; }
  const h = u.hostname;
  return u.protocol === 'https:' && !u.port && !u.username && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(h) && !/^[\d.]+$/.test(h) && !/\.(?:local|internal|localhost|home|lan|test|invalid)$/i.test(h) ? u.href : '';
}

/** Wer heute an der Reihe ist: zuerst, was gestern nicht mehr zum Produkt führte (ein zweiter Blick, bevor das Office etwas sagt), dann neue
    und geänderte Links, dann die älteste Prüfung. Eine Seite kommt etwa einmal im Monat dran. */
export function faellig(produkte, seiten, jetzt = Date.now()) {
  const da = new Map(seiten.map(s => [s.produkt_id, s])), rang = p => {
    const s = da.get(p.id); if (!s || s.url !== p.quelle_url) return [1, 0];
    const alt = jetzt - Date.parse(s.geprueft_am);
    if (s.stand === 'weg' && s.weg_male === 1 && alt > .8 * TAG) return [0, -alt];
    return alt > MONAT ? [2, -alt] : null;
  };
  const menge = Math.min(30, Math.max(4, Math.ceil(produkte.length / 25)));
  return produkte.filter(p => adresse(p.quelle_url)).map(p => [rang(p), p]).filter(([r]) => r).sort(([a], [b]) => a[0] - b[0] || a[1] - b[1]).slice(0, menge).map(([, p]) => p);
}

/** Was nach einer Prüfung in der Zeile des Produkts steht. Zählt, wie oft der Link an verschiedenen Tagen nicht mehr zum Produkt führte. */
export function zeile(produkt, urteil, alt, jetzt = new Date()) {
  const gleich = alt && alt.url === produkt.quelle_url, weg = urteil.stand === 'weg', am = jetzt.toISOString();
  return { produkt_id: produkt.id, url: produkt.quelle_url, stand: urteil.stand, grund: urteil.grund.slice(0, 80), genannt: urteil.stand === 'da' || !!(gleich && alt.genannt),
    geprueft_am: am, weg_male: weg ? (gleich ? alt.weg_male : 0) + 1 : 0, weg_seit: weg ? gleich && alt.weg_seit || am : null, stimmt_am: gleich ? alt.stimmt_am ?? null : null };
}
