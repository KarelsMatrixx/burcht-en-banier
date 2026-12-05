// 0.173.0: de rode bot neemt meer helden mee (Easy 1, Normal 2, Hard 3).
// node tests/roodhelden173.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8374'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto('http://localhost:8374/'); await wacht();
for (const [profiel, max] of [['rustig', 1], ['normaal', 2], ['zwaar', 3]]) {
  await p.evaluate((pr) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: pr, slagveld: 'midlands', tegenstander: 'rutger' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, profiel);
  await p.reload(); await wacht();
  const r = await p.evaluate(() => {
    const s = window.spel; const keuze = s.missies.tegenstanders.find((t) => t.id === 'rutger').kiestHelden;
    const gezien = new Set(); const perAanval = []; let tegelijk = 0;
    // 20 minuten; om de 30 s vallen zijn aanvallers om, zodat er nieuwe aanvallen komen
    let vorige = new Set();
    for (let i = 0; i < 12000; i++) {
      s.strijd.stap();
      if (i % 10 === 0) {
        const nu = s.strijd.alleVijanden().filter((e) => !e.dood && !e.garnizoen && keuze.includes(e.vijand));
        tegelijk = Math.max(tegelijk, nu.length);
        const nieuw = nu.filter((e) => !vorige.has(e)); if (nieuw.length) perAanval.push(nieuw.map((e) => e.vijand));
        for (const e of nu) gezien.add(e.vijand); vorige = new Set(nu);
      }
      if (i % 300 === 299) for (const e of s.strijd.alleVijanden()) if (!e.lijfwacht && !e.koning && !e.garnizoen) e.dood = true;
    }
    return { gezien: [...gezien], perAanval, tegelijk, dubbel: perAanval.some((a) => new Set(a).size !== a.length) };
  });
  check(`${profiel}: hoogstens en uiteindelijk ${max} helden tegelijk`, r.tegelijk === max, JSON.stringify(r));
  check(`${profiel}: eerste keer met een held`, r.perAanval.length > 0 && r.perAanval[0].length === 1, JSON.stringify(r.perAanval));
  check(`${profiel}: nooit twee keer dezelfde`, !r.dubbel, JSON.stringify(r.perAanval));
  console.log(profiel, JSON.stringify(r.perAanval));
}
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`roodhelden173: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
