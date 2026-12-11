// 0.211.0: elke bot in Standard heeft zijn eigen Store-spullen (tegenstanders.json uitrusting): troepen, muren, vesting, wonderen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8211'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd);
const start = async (profiel, tegen) => {
  await p.evaluate(([pr, t]) => { localStorage.clear(); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: pr, slagveld: 'midlands', tegenstander: t })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [profiel, tegen]);
  await p.reload(); await wacht();
};
const minuten = (n) => p.evaluate((n) => { const s = window.spel; for (let i = 0; i < n * 600; i++) s.strijd.stap(); }, n);
const info = () => p.evaluate(async () => { const { OBJECT } = await import('/js/kaart.js'); const s = window.spel, k = s.kaart; const o = { stijl: 0, op: 0, val: 0, wonder: 0, plain: 0 };
  for (let i = 0; i < k.object.length; i++) { if (k.eigenaar[i] === 2) { if (k.stijl[i]) o.stijl++; if (k.object[i] >= OBJECT.HAARDHAL && k.object[i] <= OBJECT.VERZAMELHAL) o.wonder++; } if (k.opbouwVan[i] === 2 && k.opbouw[i]) o.op++; if (k.valVan[i] === 2 && k.val[i]) o.val++; }
  const h = s.strijd.stand().heer; o.reserve = h.reserve; o.voorraad = h.voorraad; o.bot = h.bot; return o; });
const legerSoorten = () => p.evaluate(() => { const s = window.spel; const t = {}; for (const e of s.strijd.alleVijanden()) if (!e.dood) { const k = e.soldaat || e.soort || e.sleutel; t[k] = (t[k] || 0) + 1; } return t; });
await p.goto('http://localhost:8211/'); await wacht();
await start('zwaar', 'wesseljong');
await minuten(20);
let i = await info();
console.log(JSON.stringify(i));
check('Wessel (Hard): Store-muren, torens en poort staan', i.stijl >= 8, JSON.stringify(i));
check('Wessel (Hard): onderdelen en vallen staan', i.op >= 2 && i.val >= 3, JSON.stringify(i));
check('Wessel (Hard): minstens een wonder', i.wonder >= 1, JSON.stringify(i));
const res = Object.keys(i.reserve);
console.log('reserve', JSON.stringify(i.reserve), JSON.stringify(await legerSoorten()));
await start('rustig', 'wesseljong');
await minuten(20);
const e = await info();
check('Easy: geen Store-muren en minder dan Hard', e.stijl === 0 && e.op + e.val + e.wonder < i.op + i.val + i.wonder, JSON.stringify(e));
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`botwinkel211: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
