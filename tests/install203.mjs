// 0.194.0/0.203.0: installatiepagina (install.html). Zelf Android of iPhone kiezen, vooraf ingevuld;
// browser maakt niet uit, geen fouten, geen verzoeken naar buiten.
// Gebruik: node tests/install203.mjs [map van het spel]
import { chromium, devices } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import { existsSync } from 'fs';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8500 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const chrome = '/usr/bin/google-chrome';
const b = await chromium.launch(existsSync(chrome) ? { executablePath: chrome, args: ['--no-sandbox'] } : {});
let fout = 0;
const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const pix = devices['Pixel 7'], iph = devices['iPhone 15'];
// [naam, apparaat, query, verwachte keuze, zichtbaar stappenblok, tekst in dat blok, tip in-app?]
const zaken = [
  ['iPhone Safari', iph, '', 'ios', 'blok-ios', 'Op je iPhone zetten', false],
  ['iPhone Engels', iph, '?lang=en', 'ios', 'blok-ios', 'Put it on your iPhone', false],
  ['iPhone Chrome', { ...iph, userAgent: iph.userAgent.replace('Version/', 'CriOS/120.0 Version/') }, '', 'ios', 'blok-ios', 'Chrome', false],
  ['iPhone Instagram', { ...iph, userAgent: iph.userAgent + ' Instagram 300.0' }, '', 'ios', 'blok-ios', 'Zet op beginscherm', true],
  ['Android Chrome', pix, '', 'android', 'blok-android', 'App installeren', false],
  ['Android WhatsApp', { ...pix, userAgent: pix.userAgent.replace(')', '; wv)') + ' WhatsApp/2.24' }, '', 'android', 'blok-android', 'App installeren', true],
  ['Computer', { viewport: { width: 1100, height: 900 } }, '', null, 'blok-computer', 'QR', false],
];
for (const [naam, dev, q, keuze, blok, tekst, tip] of zaken) {
  const ctx = await b.newContext({ ...dev, locale: 'nl-NL' });
  const p = await ctx.newPage();
  const fouten = [], buiten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('request', (r) => { if (!r.url().startsWith(`http://localhost:${poort}/`)) buiten.push(r.url()); });
  await p.goto(`http://localhost:${poort}/install.html${q}`);
  await p.waitForTimeout(1500);
  const lees = () => p.evaluate(() => ({
    zicht: [...document.querySelectorAll('section.blok')].filter((s) => !s.hidden).map((s) => s.id),
    keuze: [...document.querySelectorAll('[data-kies][aria-pressed="true"]')].map((k) => k.dataset.kies)[0] || null,
    tip: !document.getElementById('tip-inapp').hidden,
    alles: document.body.innerText,
  }));
  const r = await lees();
  const tekstVan = await p.innerText('#' + blok);
  check(`${naam}: keuze ${keuze}`, r.keuze === keuze, String(r.keuze));
  check(`${naam}: blok ${blok}`, r.zicht.join(',') === ['blok-kies', blok, 'blok-delen'].join(','), r.zicht.join(','));
  check(`${naam}: tekst`, tekstVan.includes(tekst), tekstVan.slice(0, 80));
  check(`${naam}: in-app tip ${tip}`, r.tip === tip);
  check(`${naam}: nergens 'plak in Safari'`, !/plak|paste|Open in Safari|Open deze pagina in Safari/i.test(r.alles));
  check(`${naam}: geen fouten`, fouten.length === 0, fouten.join('; '));
  check(`${naam}: niets naar buiten`, buiten.length === 0, buiten.join(', '));
  // Zelf wisselen werkt altijd, ook terug.
  await p.click('[data-kies="android"]');
  const a = await lees();
  check(`${naam}: kies Android`, a.zicht.includes('blok-android') && !a.zicht.includes('blok-ios') && !a.zicht.includes('blok-computer'), a.zicht.join(','));
  check(`${naam}: Android-stappen zichtbaar`, await p.isVisible('#android-hand'));
  await p.click('[data-kies="ios"]');
  const i = await lees();
  check(`${naam}: kies iPhone`, i.zicht.includes('blok-ios') && !i.zicht.includes('blok-android'), i.zicht.join(','));
  await ctx.close();
}
// Geopend vanaf het beginscherm: "staat er al".
const ctx = await b.newContext({ ...iph });
await ctx.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); });
const p = await ctx.newPage();
await p.goto(`http://localhost:${poort}/install.html`);
check('al geïnstalleerd', await p.isVisible('#blok-al') && !(await p.isVisible('#blok-ios')));
await b.close();
srv.kill();
console.log(fout ? `${fout} FOUT` : 'alles goed');
process.exit(fout ? 1 : 0);
