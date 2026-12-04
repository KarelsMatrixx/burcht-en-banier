// Voorbeeldblad van het gilde en de tien wonderen: schrijft /home/claude/shots/wonderen.png
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const poort = 8500 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
await p.goto(`http://localhost:${poort}/blank.html`).catch(() => {});
await p.setContent('<body style="margin:0;background:#4a5a3a"><canvas id="c" width="1000" height="600"></canvas></body>');
const r = await p.evaluate(async (poort) => {
  const m = await import(`http://localhost:${poort}/js/assets.js`);
  const a = await m.laadAssets();
  const namen = ['dorp.gilde', 'wonder.haardhal', 'wonder.houtkathedraal', 'wonder.steencolossus', 'wonder.korenschuur', 'wonder.beurs', 'wonder.valkenspits', 'wonder.heldenbanier', 'wonder.schildobelisk', 'wonder.genezingstempel', 'wonder.verzamelhal'];
  const NAMEN = ['Architect Guild', 'Hearth Hall', 'Timber Cathedral', "Mason's Colossus", 'Golden Granary', "Merchant's Exchange", 'Falcon Spire', 'Banner of Valor', 'Bulwark Obelisk', 'Sanctuary of Mercy', 'Muster Hall'];
  const ctx = document.getElementById('c').getContext('2d');
  namen.forEach((n, i) => { const x = a.haal(n); const col = i % 6, rij = Math.floor(i / 6); ctx.drawImage(x.beeld, 8 + col * 164, 10 + rij * 290, x.beeld.width * 0.95, x.beeld.height * 0.95); ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(NAMEN[i], 20 + col * 164, 285 + rij * 290); });
  return 'ok';
}, poort).catch((e) => String(e));
console.log(r, fouten.join('|'));
await p.screenshot({ path: '/home/claude/shots/wonderen.png' });
await b.close(); srv.kill();
