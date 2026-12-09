// 0.176.0: de rivier langs jouw burcht in level 10, met drie houten bruggen.
// node tests/rivier176.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });
const poort = 8460 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { ok ? goed++ : fout++; console.log(ok ? 'OK  ' : 'FOUT', naam, extra); };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto(`http://localhost:${poort}/?x=` + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(1500);

const info = await p.evaluate(() => {
  const k = window.spel.kaart; const B = k.breedte; const j = k.start[0];
  let brug = 0, water = 0, brugWater = 0;
  for (let i = 0; i < k.grond.length; i++) { if (k.brug && k.brug[i]) { brug++; if (k.grond[i] === 3) brugWater++; } }
  // water op de middellijn ten oosten van je burcht (dx 13, dy -6..-3 en 4..9)
  for (const dy of [-1, 6, 7, 8, 10, 20]) if (k.grond[(j.y + dy) * B + j.x + 16] === 3) water++;
  // een pad over land van je burcht naar die van rood (alleen bruggen over de rivier)
  const vrij = (i) => k.grond[i] !== 3 && (k.object[i] === 0 || k.object[i] === 1);
  const van = (j.y) * B + j.x + 7; const r = k.start[1];
  const gezien = new Uint8Array(k.grond.length); const rij = [van]; gezien[van] = 1; let bereikt = false; let viaBrug = false;
  while (rij.length) { const i = rij.pop(); const x = i % B, y = (i - x) / B; if (Math.hypot(x - r.x, y - r.y) < 30) { bereikt = true; break; }
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= B || ny >= k.hoogte) continue; const q = ny * B + nx; if (gezien[q] || !vrij(q)) continue; gezien[q] = 1; rij.push(q); } }
  const bouw = window.spel.bouwer.waaromNiet;
  let brugVak = -1; for (let i = 0; i < k.grond.length; i++) if (k.brug && k.brug[i]) { const x = i % B, y = (i - x) / B; if (Math.max(Math.abs(x - j.x), Math.abs(y - j.y)) <= 14) { brugVak = i; break; } }
  const bx = brugVak % B, by = (brugVak - bx) / B;
  return { brug, water, brugWater, bereikt, start: k.start, brugReden: brugVak >= 0 ? bouw(bx, by, window.spel.bouwwerken.haven) : 'geen brug', verbonden: k.verbonden };
});
console.log(JSON.stringify(info));
check('rivier ten oosten van je burcht', info.water === 6, String(info.water));
check('bruggen (8)', info.brug >= 80 && info.brug <= 200, String(info.brug));
check('brugtegels zijn geen water', info.brugWater === 0);
check('weg over land naar rood (over een brug)', info.bereikt);
check('niet bouwen op een brug', /bridge/.test(info.brugReden), info.brugReden);

// Een haven op de oever binnen je bouwstraal; het schip vaart over de rivier.
const haven = await p.evaluate(() => {
  const s = window.spel; const k = s.kaart; const B = k.breedte; const j = k.start[0];
  s.economie.voorraad.goud = 9999; s.economie.voorraad.hout = 999; s.economie.voorraad.steen = 999; if ('planken' in s.economie.voorraad) s.economie.voorraad.planken = 999;
  for (let dy = -4; dy <= 8; dy++) for (let dx = 11; dx <= 14; dx++) {
    const x = j.x + dx, y = j.y + dy; const reden = s.bouwer.waaromNiet(x, y, s.bouwwerken.haven);
    if (!reden) { s.bouwer.plaats(s.bouwwerken.haven, [{ x, y }]); return { x, y }; }
  }
  return null;
});
check('haven op de oever te bouwen', !!haven, JSON.stringify(haven));
await p.waitForTimeout(800);
const route = await p.evaluate(() => { const h = window.spel.haven.havens().find((h) => !h.rood); return h ? h.route.length : 0; });
check('schip heeft een route over de rivier', route >= 10, String(route));

// Beelden
const zie = async (x, y, zoom, bestand) => {
  await p.evaluate(() => { const v = document.getElementById('verhaal'); if (v) v.hidden = true; });
  await p.evaluate(async ([x, y, z]) => { const s = window.spel; const iso = await import('/js/iso.js'); s.camera.zetZoom(z); const w = iso.rasterNaarWereld(x + 0.5, y + 0.5); s.camera.kijkNaar(w.x, w.y); }, [x, y, zoom]);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${map}/${bestand}.png` });
};
const j = info.start[0];
await zie(j.x + 4, j.y - 2, 0.32, 'rivier10_overzicht');
 await zie(j.x + 45, j.y - 40, 0.22, 'rivier10_midden');
 await zie(j.x + 60, j.y - 55, 0.5, 'rivier10_gracht');
await zie(j.x + 16, j.y + 2, 0.8, 'rivier10_brug_oost');
await zie(j.x - 2, j.y - 14, 0.8, 'rivier10_brug_noord');
if (haven) await zie(haven.x, haven.y, 0.8, 'rivier10_haven');
// Kaartje van bovenaf
const png = await p.evaluate(() => {
  const k = window.spel.kaart; const B = k.breedte, H = k.hoogte; const c = document.createElement('canvas'); c.width = B * 4; c.height = H * 4; const g = c.getContext('2d');
  const kl = ['#5f8a3c', '#4c7330', '#d8c48a', '#3a6ea8', '#8a6a48', '#b8a050'];
  for (let i = 0; i < B * H; i++) { const x = i % B, y = (i - x) / B; g.fillStyle = k.brug && k.brug[i] ? '#c08040' : k.eigenaar[i] === 1 ? '#3050ff' : k.eigenaar[i] === 2 ? '#d02020' : k.object[i] === 1 ? '#2a4a1a' : k.object[i] === 2 ? '#888' : kl[k.grond[i]] || '#000'; g.fillRect(x * 4, y * 4, 4, 4); }
  return c.toDataURL();
});
const { writeFileSync } = await import('fs');
writeFileSync(`${map}/k10_rivier.png`, Buffer.from(png.split(',')[1], 'base64'));
check('geen fouten op de pagina', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`${goed} van ${goed + fout} goed`);
srv.kill(); await b.close();
process.exit(fout ? 1 : 0);
