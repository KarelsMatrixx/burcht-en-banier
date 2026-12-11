// 0.194.0: installatiepagina (install.html). Per apparaat het juiste blok, geen fouten, geen verzoeken naar buiten.
// Gebruik: node tests/install194.mjs [map van het spel]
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
const zaken = [
  ['iPhone Safari', iph, '', 'blok-ios', 'Op je iPhone zetten'],
  ['iPhone Engels', iph, '?lang=en', 'blok-ios', 'Put it on your iPhone'],
  ['iPhone Chrome', { ...iph, userAgent: iph.userAgent.replace('Version/', 'CriOS/120.0 Version/') }, '', 'blok-ios-ander', 'Safari'],
  ['iPhone Instagram', { ...iph, userAgent: iph.userAgent + ' Instagram 300.0' }, '', 'blok-inapp', 'WhatsApp'],
  ['Android Chrome', pix, '', 'blok-android', 'Installeer Aldervale'],
  ['Android WhatsApp', { ...pix, userAgent: pix.userAgent.replace(')', '; wv)') + ' WhatsApp/2.24' }, '', 'blok-inapp', 'Open in Chrome'],
  ['Computer', { viewport: { width: 1100, height: 900 } }, '', 'blok-computer', 'QR'],
];
for (const [naam, dev, q, blok, tekst] of zaken) {
  const ctx = await b.newContext({ ...dev, locale: 'nl-NL' });
  const p = await ctx.newPage();
  const fouten = [], buiten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('request', (r) => { if (!r.url().startsWith(`http://localhost:${poort}/`)) buiten.push(r.url()); });
  await p.goto(`http://localhost:${poort}/install.html${q}`);
  await p.waitForTimeout(4000);
  const r = await p.evaluate((id) => ({
    zicht: [...document.querySelectorAll('section.blok')].filter((s) => !s.hidden).map((s) => s.id),
    tekst: document.getElementById(id).innerText,
  }), blok);
  check(`${naam}: blok ${blok}`, r.zicht.includes(blok) && r.zicht.length === 2, r.zicht.join(','));
  check(`${naam}: tekst`, r.tekst.includes(tekst), r.tekst.slice(0, 80));
  check(`${naam}: geen fouten`, fouten.length === 0, fouten.join('; '));
  check(`${naam}: niets naar buiten`, buiten.length === 0, buiten.join(', '));
  if (naam === 'Android Chrome') {
    // Zonder installeervraag van de browser: na een paar seconden de stappen met de hand.
    check(`${naam}: handstappen`, await p.isVisible('#android-hand'));
  }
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
