// 0.226.0: Standard tegen de Beul: de rode koning IS de Beul, geen tweede koning of held ernaast.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8226'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
let fout = 0; const check = (n, w, x = '') => { if (!w) { fout++; console.log('FOUT:', n, x); } };
for (const [tegen, fig] of [['beul', 'beul'], ['ravenmagier', 'ravenmagier'], ['mechteld', 'mechteld']]) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
  await p.goto('http://localhost:8226/?x=' + Date.now());
  await p.evaluate((t) => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: t })); }, tegen);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { const s = window.spel; const o = []; for (const e of s.strijd.alleVijanden()) if (!e.dood && e.krijg && e.krijg.def && (e.krijg.def.held || e.krijg.def.koning)) o.push(e.krijg.def.sleutel || e.krijg.def.naam); return { koningen: o, figuur: s.assets.haal ? null : null }; });
  console.log(tegen, JSON.stringify(r));
  check(tegen + ': precies één koning/held bij de rode burcht', r.koningen.length === 1, JSON.stringify(r));
  if (tegen !== 'mechteld') {
    const f = await p.evaluate(() => window.spel.tekenaar.figuurVan(window.spel.strijd.koning(1).nr));
    check(tegen + ': koning krijgt een figuur', !!f);
  }
  await p.screenshot({ path: `/home/user/scratch/${tegen}.png` });
  await p.close();
}
await b.close(); srv.kill();
console.log(fout ? 'FOUTEN ' + fout : 'ALLES GOED');
