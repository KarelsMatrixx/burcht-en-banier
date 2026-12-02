// Close-up van de nieuwe figuren van level 10 (Beul en Ravenmagiër als held, met een koning en ridder ter vergelijking), groot en naast elkaar.
// Geen controles: schrijft /home/claude/shots/figuren10.png.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const poort = 8500 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1200, height: 560 }, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
await p.goto(`http://localhost:${poort}/?x=` + Date.now());
await p.waitForFunction(() => window.spel && window.spel.assets, null, { timeout: 60000 });
await p.evaluate(() => {
  const a = window.spel.assets;
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 560;
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#3b3a36';
  document.body.appendChild(c);
  const g = c.getContext('2d');
  g.fillStyle = '#4a4843'; g.fillRect(0, 0, 1200, 560);
  g.imageSmoothingEnabled = true;
  const rijen = [
    ['eenheid.beul_rood', 'eenheid.beul_blauw'],
    ['eenheid.ravenmagier_rood', 'eenheid.ravenmagier_blauw'],
    ['eenheid.koning_rood', 'eenheid.ridder_rood'],
  ];
  let y = 10;
    for (const rij of rijen) {
    let x = 10;
    for (const naam of rij) {
      const pk = a.haal(naam);
      const beelden = [...pk.rechts.slice(0, 2)];
      for (const h of Object.values(pk.houdingen || {})) beelden.push(...h.rechts);
      for (const im of beelden) {
        const k = (pk.b > 60 ? 1 : 2 / 3) * 0.95;   // heren op 2x, soldaten op 3x: gelijke maat in de wereld   // soldaten op 3x, heren op 2x: gelijke maat in de wereld
        const w = im.width * k;
        const h = im.height * k;
        g.drawImage(im, x, y, w, h);
        x += w * 0.5;
      }
      x += 20;
    }
    y += 150;
  }
});
await p.waitForTimeout(300);
await p.screenshot({ path: '/home/claude/shots/figuren10.png' });
console.log('fouten', fouten.length, fouten.slice(0, 3).join(' | '));
srv.kill(); await b.close();
