// Rendert de 3D-modellen naar assets/stijl3d/*.webp (zonder verlies: de sleutelkleuren moeten precies blijven) en schrijft de maten naar js/stijl3d-maten.js.
//   npm install three@0.188 (in deze map, niet meegecommit); node tools/stijl3d/bouw.mjs [deel van de naam ...]
import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(process.env.PLAYWRIGHT_MAP || '/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const hier = path.dirname(fileURLToPath(import.meta.url)), wortel = path.join(hier, '../..'), UIT = path.join(wortel, 'assets/stijl3d'), MATEN = path.join(wortel, 'js/stijl3d-maten.js');
fs.mkdirSync(UIT, { recursive: true });
const poort = 8900 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: hier, stdio: 'ignore' });
await new Promise((ok) => setTimeout(ok, 700));
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => { const p = await b.newPage(); p.on('pageerror', (e) => console.log('FOUT', e.message)); await p.goto(`http://localhost:${poort}/render.html`); await p.waitForFunction(() => window.klaar, null, { timeout: 30000 }); return p; };
const filter = process.argv.slice(2), eerste = await open(), alle = await eerste.evaluate(() => window.namen);
const rij = alle.filter((n) => !filter.length || filter.some((f) => n.includes(f)));
const oud = fs.existsSync(MATEN) ? JSON.parse(fs.readFileSync(MATEN, 'utf8').match(/\{[\s\S]*\}/)[0]) : {};
const werk = async (p) => { for (let n; (n = rij.shift());) { try { const r = await p.evaluate((x) => window.maak(x), n); fs.writeFileSync(path.join(UIT, n + '.webp'), Buffer.from(r.url.split(',')[1], 'base64')); oud[n] = r.maat; if (r.rand) console.log('raakt de rand:', n); } catch (e) { console.log('MISLUKT', n, e.message.split('\n')[0]); } } };
await Promise.all([werk(eerste), ...(rij.length > 6 ? [open().then(werk), open().then(werk)] : [])]);
for (const n of Object.keys(oud)) if (!alle.includes(n)) { delete oud[n]; fs.rmSync(path.join(UIT, n + '.webp'), { force: true }); }
fs.writeFileSync(MATEN, '// Gemaakt door tools/stijl3d/bouw.mjs, niet met de hand wijzigen. Per plaatje: scherpte z, maat b x h, ankerpunt ax, ay, aantal beelden n, kolommen kol.\nexport const MATEN = {\n' + Object.keys(oud).sort().map((n) => `  ${JSON.stringify(n)}: ${JSON.stringify(oud[n])},`).join('\n').replace(/,$/, '') + '\n};\n');
await b.close(); srv.kill();
