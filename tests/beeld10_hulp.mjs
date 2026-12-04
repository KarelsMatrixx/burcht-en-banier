// Screenshots voor Karel: startgebied, de grote aanval, de hulp van de drie helden. Geen controles; schrijft /home/claude/shots/hulp10_*.png.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8450 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto(`http://localhost:${poort}/?x=` + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(1500);
const kijk = (x, y, zoom) => p.evaluate(async ([x, y, zoom]) => { const s = window.spel; const iso = await import('/js/iso.js'); s.camera.zetZoom(zoom); const w = iso.rasterNaarWereld(x + 0.5, y + 0.5); const k = s.kaart; const L = k.lift ? k.lift[Math.floor(y) * k.breedte + Math.floor(x)] || 0 : 0; s.camera.kijkNaar(w.x, w.y - L); }, [x, y, zoom]);
const ssh = async (n) => { await p.evaluate(() => { for (const id of ['verhaal', 'melding', 'doel']) { const v = document.getElementById(id); if (v) v.hidden = true; } }); await p.waitForTimeout(500); await p.screenshot({ path: `/home/claude/shots/hulp10_${n}.png` }); };
const st = await p.evaluate(() => window.spel.kaart.start[0]);
await kijk(st.x, st.y, 1.0); await ssh('1_start');
await kijk(st.x, st.y, 0.55); await ssh('2_start_ver');
// de grote aanval: stuur 'm en kijk waar de kop is
const info = await p.evaluate(() => { const s = window.spel; s.hulp.lanceer(); for (let i = 0; i < 60; i++) s.strijd.stap(); const A = s.strijd.alleVijanden().filter((e) => !e.dood && e.aanvalGestuurd); const x = A.reduce((a, e) => a + e.x, 0) / A.length, y = A.reduce((a, e) => a + e.y, 0) / A.length; return { n: A.length, x, y }; });
console.log('aanval', JSON.stringify(info));
await kijk(info.x, info.y, 0.6); await ssh('3_aanval');
// hulp komt
await p.evaluate(() => { const s = window.spel; s.hulp.roepHulp(); for (let i = 0; i < 30; i++) s.strijd.stap(); });
const h = await p.evaluate(() => { const L = window.spel.leger.lijst.filter((e) => !e.dood && e.gast); return { n: L.length, x: L.reduce((a, e) => a + e.x, 0) / (L.length || 1), y: L.reduce((a, e) => a + e.y, 0) / (L.length || 1) }; });
console.log('helden', JSON.stringify(h));
await kijk(h.x, h.y, 1.5); await ssh('4_helden');
await b.close(); srv.kill();
