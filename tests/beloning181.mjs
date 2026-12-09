// 0.181.0: buiten de campagne (Standard, Endless, Battle) krijg je een levelbeloning pas als je dat level hebt gewonnen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8381'], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
const SL = ['beul', 'ravenmagier', 'aleid', 'wesseljong', 'gilde', 'rutger', 'mechteld', 'heldenzaal', 'stal', 'ruiter', 'kruisboog', 'ram', 'ridder', 'boogschutter', 'kazerne', 'odila'];
const start = async (modus, klaar, kist = null) => {
  await p.goto('http://localhost:8381/?x=' + Date.now()); await wacht();
  await p.evaluate(([m, k, kist]) => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify(m)); if (kist) localStorage.setItem('burcht-banier.schatkist', JSON.stringify(kist)); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('tipGesloten', '1'); }, [modus, klaar, kist]);
  await p.reload(); await wacht();
  return p.evaluate((sl) => Object.fromEntries(sl.map((s) => [s, window.spel.mag(s)])), SL);
};
const STANDARD = { soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: 'mechteld' };
const ENDLESS = { soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', endless: true };
// Campagne tot en met level 9 gewonnen (Karels stand): level 8 open, level 10 dicht
let m = await start(STANDARD, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
check('Standard t/m 9: Beul dicht', m.beul === false, JSON.stringify(m));
check('Standard t/m 9: Ravenmagier dicht', m.ravenmagier === false);
check('Standard t/m 9: Aleid en Wessel Young dicht', m.aleid === false && m.wesseljong === false);
check('Standard t/m 9: gilde dicht', m.gilde === false);
check('Standard t/m 9: Rutger, Mechteld, Hall of Heroes open', m.rutger && m.mechteld && m.heldenzaal);
check('Standard t/m 9: ridder en kazerne altijd', m.ridder && m.kazerne && m.boogschutter);
m = await start(ENDLESS, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
check('Endless t/m 9: Beul en Ravenmagier dicht, Rutger open', m.beul === false && m.ravenmagier === false && m.rutger === true, JSON.stringify(m));
// Alles gewonnen: alles open
m = await start(STANDARD, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
check('Standard alles gewonnen: alles open', SL.filter((s) => s !== 'odila').every((s) => m[s]), JSON.stringify(m));
// Nieuwe speler: alleen wat in geen beloning staat
m = await start(STANDARD, []);
check('Standard nieuw: helden, stal, kruisboog, ram dicht', !m.beul && !m.rutger && !m.heldenzaal && !m.stal && !m.ruiter && !m.kruisboog && !m.ram, JSON.stringify(m));
check('Standard nieuw: ridder, boogschutter, kazerne open', m.ridder && m.boogschutter && m.kazerne);
// Een Store-held gekocht: de Hall of Heroes gaat open, de campagnehelden niet
m = await start(STANDARD, [], { goud: 0, diamanten: 0, eerste: [], bezit: ['held:odila'], standard: [] });
check('Store-held gekocht: Hall of Heroes open, Odila open, Rutger dicht', m.heldenzaal === true && m.odila === true && m.rutger === false, JSON.stringify(m));
// Campagne ongewijzigd: in level 10 wel Rutger, niet de Beul
m = await start({ soort: 'campagne', missie: 10 }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
check('Campagne level 10: Rutger open, Beul dicht', m.rutger === true && m.beul === false, JSON.stringify(m));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`beloning181: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
