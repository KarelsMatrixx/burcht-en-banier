// 0.212.0: geheugen met veel Store-spullen en helden in Endless (golf 26, 40, 60, 80). Gebaseerd op geheugen173.
// 0.173.1: zwarte vlakken in Endless. Heren en helden pas tekenen als ze nodig zijn, minder scherpe
// grondstukken bewaren, en bij vol canvasgeheugen (geen tekenvlak) geen kapot beeld.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8398'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 3, serviceWorkers: 'block' });
await c.addInitScript(() => {
  const alle = []; const o = Document.prototype.createElement;
  Document.prototype.createElement = function (n, ...r) { const e = o.call(this, n, ...r); if (String(n).toLowerCase() === 'canvas') { e.__waar = (new Error().stack.split('\n')[2] || '').replace(/.*\/js\//, '').replace(/:\d+\)?$/, '').replace(/:\d+$/, ''); alle.push(e); } return e; };
  window.__meet = () => { const t = {}; let s = 0; for (const x of [...alle, ...document.querySelectorAll('canvas')].filter((v, i, a) => a.indexOf(v) === i)) { const mb = x.width * x.height * 4 / 1048576; const k = (x.__waar || 'html:' + x.id).split(':')[0]; t[k] = (t[k] || 0) + mb; s += mb; } for (const k in t) t[k] = Math.round(t[k]); return { totaal: Math.round(s), ...t }; };
});
const p = await c.newPage(); await autoVerder(p);
const f = []; p.on('pageerror', (e) => f.push(String(e)));
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto('http://localhost:8398/'); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.introGezien', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3] })); });
await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="endless"]'); await p.tap('.slag-tegel[data-veld="midlands"]'); await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 40000 });
await p.waitForTimeout(1500);
console.log('start', await p.evaluate(() => window.__meet()));
const schuif = async (zoom) => { for (let i = 0; i < 50; i++) { await p.evaluate(([i, z]) => { const s = window.spel, m = s.kaart; s.camera.zetZoom(z); const h = i / 25 * Math.PI * 2, r = i < 25 ? .38 : .18; const x = m.breedte * (.5 + Math.cos(h) * r), y = m.hoogte * (.5 + Math.sin(h) * r); s.camera.kijkNaar((x - y) * 32, (x + y) * 16); }, [i, zoom]); await p.waitForTimeout(110); } };
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const start = await p.evaluate(() => window.__meet());

const golf = async (n) => p.evaluate((n) => { const d = window.spel.doel, st = window.spel.strijd; while (d.stand().golven < n - 1) { d.zetTijd(0); d.stap(0.6); for (const e of st.alleVijanden()) { e.leven = 0; e.dood = true; } st.stap(0.05); st.stap(0.05); d.stap(0.6); } d.zetTijd(0); d.stap(0.6); return st.alleVijanden().filter((e) => !e.dood).length; }, n);
for (const n of [26, 40, 60, 80]) {
  const aantal = await golf(n);
  await p.waitForTimeout(800);
  await schuif(0.6);
  const m = await p.evaluate(() => window.__meet());
  console.log('golf', n, 'vijanden', aantal, 'MB', m.totaal);
  if (n === 40) await p.screenshot({ path: '/home/claude/shots/212-geheugen-golf40.png' });
  check(`golf ${n}: geheugen onder 200 MB (173: zwaar scenario 158)`, m.totaal < 200, m.totaal);
}
const held = await p.evaluate(() => { for (const n of ['eenheid.koning_blauw', 'eenheid.rutger_blauw', 'eenheid.amara_blauw', 'eenheid.leeuw_blauw']) { const a = window.spel.assets.haal(n); if (!a.rechts || !a.rechts[0].width) return n; } return ''; });
check('koning en helden worden alsnog getekend', !held, held);
await p.screenshot({ path: '/home/claude/shots/endless-start.png' });
// Vol geheugen nabootsen: nieuwe doeken krijgen geen tekenvlak meer.
await p.evaluate(() => { const o = HTMLCanvasElement.prototype.getContext; window.__herstel = () => { HTMLCanvasElement.prototype.getContext = o; }; HTMLCanvasElement.prototype.getContext = function (...a) { return this.isConnected || this.__had ? o.apply(this, a) : null; }; });
for (let i = 0; i < 30; i++) { await p.evaluate((i) => { const s = window.spel, m = s.kaart; s.camera.zetZoom(1); const x = m.breedte * (.2 + .02 * i), y = m.hoogte * (.8 - .02 * i); s.camera.kijkNaar((x - y) * 32, (x + y) * 16); }, i); await p.waitForTimeout(80); }
await p.screenshot({ path: '/home/claude/shots/endless-vol.png' });
check('vol geheugen: geen fouten bij schuiven', f.length === 0, f.slice(0, 2).join(' | '));
console.log(`geheugen173: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
