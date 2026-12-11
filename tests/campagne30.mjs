import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8166'], { cwd: '/home/claude/spel', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd);
await p.goto('http://localhost:8166/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await wacht();
await p.tap('#titel-campagne');
await p.waitForTimeout(500);
const pt = await p.$$eval('#kaart-doek .punt', (g) => g.map((x) => x.getAttribute('class').replace('punt ', '')));
console.log(pt.join(' | '));
check('elf punten', pt.length === 11);
check('proloog open, 1 tot 6 dicht (level 1 pas na de proloog), 7+ later', pt[0] === 'open' && [1, 2, 3, 4, 5, 6].every((i) => pt[i] === 'dicht') && pt.slice(7).every((x) => x === 'later'), pt.join());
const img = await p.$$eval('#kaart-doek image', (x) => x.length);
check('portretten op de kaart', img === 11, img);
await p.waitForTimeout(800);
const geladen = await p.evaluate(() => Promise.all([...document.querySelectorAll('#kaart-doek image')].map((im) => fetch(im.getAttribute('href')).then((r) => r.ok))));
check('alle portretten te laden', geladen.every(Boolean));
await p.screenshot({ path: '/home/claude/stap30-kaart.png' });
const bx = async (i) => { const r = await (await p.$$('#kaart-doek .punt .tikvlak'))[i].boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
let [x, y] = await bx(7); await p.touchscreen.tap(x, y);
await p.waitForTimeout(300); check('level 7: coming later', /coming later|first/.test(await p.textContent('#li-lore')), await p.textContent('#li-lore')); await p.tap('#li-terug');
[x, y] = await bx(2); await p.touchscreen.tap(x, y);
await p.waitForTimeout(300); check('level 2: win level 1 first', /Win level 1 first/.test(await p.textContent('#li-lore'))); await p.tap('#li-terug');
[x, y] = await bx(1); await p.touchscreen.tap(x, y);
await p.waitForTimeout(300); check('level 1: finish the prologue first', /Finish the prologue first/.test(await p.textContent('#li-lore')), await p.textContent('#li-lore')); await p.tap('#li-terug');
await p.evaluate(() => localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0] }))); await p.reload(); await wacht(); await p.tap('#titel-campagne'); await p.waitForTimeout(500);
check('na de proloog is level 1 open', (await p.$$eval('#kaart-doek .punt', (g) => g.map((x) => x.getAttribute('class'))))[1].includes('open'));
[x, y] = await bx(1);
await p.touchscreen.tap(x, y);
await p.waitForTimeout(300); await p.tap('#li-speel');   // 0.197.0: Play op het informatiescherm
await p.waitForFunction(() => !document.getElementById('missie').hidden, null, { timeout: 40000 });   // 0.145.4: eerst beeld en briefing, dan pas herladen
await Promise.all([p.waitForNavigation(), p.tap('#missie-begin')]); await wacht();
const m = await p.evaluate(() => window.spel.modus);
check('level 1 gestart', m.soort === 'campagne' && m.missie === 1, JSON.stringify(m));
check('kaart Green Vale', (await p.evaluate(() => window.spel.kaart.breedte)) === 56);
const bouw = await p.$$eval('#bouw-knoppen button', (k) => k.map((x) => x.textContent));
check('level 1: geen magiertoren en geen kopermijn', !bouw.some((t) => /Mystic Lodge|Copper Mine/.test(t)), bouw.join('|'));
check('level 1: wel kazerne', bouw.some((t) => /Barracks/.test(t)));
check('level 1 intro: nieuw stormram', /New for you: Battering Ram, Ladder Bearer/.test(await p.textContent('#missie-extra')), await p.textContent('#missie-extra'));
// kazerne: alleen ridder, boog, ram, ladder
const kaz = await p.evaluate(() => { const s = window.spel; const mag = Object.values(s.leger.soorten); return null; });
await p.evaluate(() => { const s = window.spel; const v = s.economie.voorraad; v.planken = 99; v.steen = 99; v.goud = 99; });
const plek = await p.evaluate(() => { const s = window.spel; const k = s.kaart; const st = k.start[0]; for (let r = 4; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = st.x + dx, y = st.y + dy; let g = true; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (!s.wegvinder.isVrij(x + a, y + c, 0) || k.object[(y + c) * k.breedte + x + a] !== 0) g = false; if (g) return [x, y]; } return null; });
await p.evaluate(async (pl) => { window.__iso = await import('/js/iso.js'); const s = window.spel; s.bouwer.plaats(s.bouwwerken.kazerne, [{ x: pl[0], y: pl[1] }]); document.getElementById('missie').hidden = true; }, plek);
const sp = await p.evaluate(([x, y]) => { const s = window.spel; const w = window.__iso.rasterNaarWereld(x + 0.5, y + 0.5); s.camera.x = w.x; s.camera.y = w.y; s.camera.zetZoom(1); return s.camera.wereldNaarScherm(w.x, w.y + 4); }, plek);
await p.touchscreen.tap(sp.x, sp.y); await p.waitForTimeout(300);
const kn = await p.$$eval('#leger-opleiden [data-soldaat]', (k) => k.map((x) => x.dataset.soldaat));
check('kazerne level 1: ridder, boog, ladder (de ram staat in de siege-barak)', kn.sort().join() === 'boogschutter,ladder,ridder', kn.join());
// level 2 na winst 1: kopermijn erbij (beloning Reinout), nog geen kruisboog
const zet = async (klaar, missie) => { await p.evaluate(([k, m]) => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('burcht-banier.paneel', 'bouw'); }, [klaar, missie]); await p.reload(); await wacht(); };
const knoppen = () => p.$$eval('#bouw-knoppen button', (k) => k.map((x) => x.textContent));
await zet([1], 2);
const b2 = await knoppen();
check('level 2: kopermijn wel, magiertoren niet', b2.some((t) => /Copper Mine/.test(t)) && !b2.some((t) => /Mystic Lodge/.test(t)), b2.join('|'));
check('level 2 intro: nieuw kopermijn', /New for you: Siege Tower, Copper Mine/.test(await p.textContent('#missie-extra')), await p.textContent('#missie-extra'));
// level 2 winnen: het eindscherm noemt de kruisboog
await p.evaluate(() => { document.getElementById('missie').hidden = true; window.spel.strijd.koning(1).dood = true; });
await p.waitForTimeout(1500);
const eind = await p.textContent('#einde-erbij');
check('winst level 2: Unlocked: Catapult, Crossbowman', /Unlocked: Catapult, Crossbowman/.test(eind), eind);
check('wintitel Engels', /Victory at Sevenwinds!/.test(await p.textContent('#einde-titel')), await p.textContent('#einde-titel'));
// level 3: kruisboog erbij; bijlridder, katapult en toren nog niet
await zet([1, 2], 3);
const b3 = await knoppen();
check('level 3: kopermijn wel, magiertoren niet', b3.some((t) => /Copper Mine/.test(t)) && !b3.some((t) => /Mystic Lodge/.test(t)), b3.join('|'));
const mod = await p.evaluate(async () => { const m = await import('/js/modus.js'); const c = window.spel.missies.campagne; const f = m.ontgrendeld(c, 3); return ['kruisboog', 'bijlridder', 'katapult', 'toren', 'ram', 'ridder', 'sluipmoordenaar'].map((k) => k + ':' + f(k)).join(); });
check('level 3 soldaten', mod === 'kruisboog:true,bijlridder:false,katapult:true,toren:true,ram:true,ridder:true,sluipmoordenaar:false', mod);
const mod4 = await p.evaluate(async () => { const m = await import('/js/modus.js'); const f = m.ontgrendeld(window.spel.missies.campagne, 4); return ['bijlridder', 'katapult', 'toren', 'magiertoren'].map((k) => k + ':' + f(k)).join(); });
check('level 4 soldaten', mod4 === 'bijlridder:true,katapult:true,toren:true,magiertoren:false', mod4);
// vrij spel: alles
await p.evaluate(() => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('burcht-banier.paneel', 'bouw'); });
await p.reload(); await wacht();
const bv = await p.$$eval('#bouw-knoppen button', (k) => k.map((x) => x.textContent));
check('vrij spel: magiertoren en kopermijn', bv.some((t) => /Mystic Lodge/.test(t)) && bv.some((t) => /Copper Mine/.test(t)));
// oude moduswaarde naar een niet-speelbaar level valt terug op vrij spel
await p.evaluate(() => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 7 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('burcht-banier.paneel', 'bouw'); });
await p.reload(); await wacht();
check('niet-speelbaar level valt terug', (await p.evaluate(() => window.spel.modus.soort)) === 'vrij');
console.log('fouten', fouten, 'ok', ok, 'fout', fout);
await b.close(); srv.kill();
