/* Dieselben Browsertests mit WebKit, der Technik von Safari, iPhone und iPad:
     NODE_OPTIONS="--import $PWD/tests/browser/fixtures/safari.mjs" SAFARI=1 node --test tests/browser/<datei>
   chromium.launch() startet dann WebKit. Was es dort nicht gibt (PDF drucken, DevTools, ein erfundenes Mikrofon, Rechte auf die Zwischenablage),
   überspringt der einzelne Test und nennt den Grund: skip:SAFARI&&'…'.  SAFARI_PLAYWRIGHT: Ordner einer anderen Playwright-Fassung. */
import {createRequire} from 'node:module';
import playwright from 'playwright';
const {webkit}=process.env.SAFARI_PLAYWRIGHT?createRequire(process.env.SAFARI_PLAYWRIGHT+'/')('playwright'):playwright;
if(process.env.SAFARI)playwright.chromium.launch=async({headless=true}={})=>{
  const b=await webkit.launch({headless}),neu=b.newContext.bind(b);b.newContext=({permissions,...o}={})=>neu(o);return b;
};
