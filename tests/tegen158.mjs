// 0.158.0: Standard: kies je tegenstander (de helden), elk met een eigen stijl.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8158'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8158/'); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); }); await p.reload(); await wacht();   // 0.158.0: Modes pas na level 3
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]');
check('veertien helden, geen Red Lord; alleen Mechteld open', (await p.$$('.slag-held')).length === 14 && (await p.$$('.slag-held.dicht')).length === 13 && !(await p.$('.slag-held[data-tegen="rood"]')) && await p.evaluate(() => document.querySelector('.slag-held.gekozen').dataset.tegen === 'mechteld'));
await p.tap('.slag-held[data-tegen="rutger"]');
check('dichte held zegt welk level', /White Dike/.test(await p.evaluate(() => document.getElementById('keuze-tekst').textContent)), await p.evaluate(() => document.getElementById('keuze-tekst').textContent));
await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] })); sessionStorage.clear(); }); await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]');
check('na de campagne: alleen de zes winkelhelden nog dicht (Store)', (await p.$$('.slag-held.dicht')).length === 6);
await p.tap('.slag-held[data-tegen="mechteld"]');
check('stijl van Mechteld zichtbaar', /arrows/.test(await p.evaluate(() => document.querySelector('.slag-stijl').textContent)));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${map}/13-tegenstander.png` });
await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
check('gestart tegen Mechteld', await p.evaluate(() => window.spel.modus.tegenstander === 'mechteld'));
// elke tegenstander: laadt, eigen stijl, held naast de burcht, en zijn soldaten
const lijst = await p.evaluate(() => window.spel.missies.tegenstanders.map((t) => ({ id: t.id, held: t.held, plan: t.plan, kiest: t.kiestHelden && t.kiestHelden[0], helden: t.kiestHelden || [], extra: (t.bouwstijl && t.bouwstijl.extra) || [], hoek: t.bouwstijl && t.bouwstijl.hoektoren, leger: Object.keys((t.rood && t.rood.leger) || {}) })));
for (const t of lijst) {
  const voor = fouten.length;
  await p.evaluate((id) => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: id })); localStorage.removeItem('burcht-banier.standard'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, t.id);
  await p.reload(); await wacht();
  const r = await p.evaluate((t) => { const s = window.spel; const gekocht = new Set(); let heldGezien = false;
    // 14 minuten; jouw kant doet niets, dus om de 30 s vallen zijn aanvallers om (anders komt er geen nieuwe aanval)
    for (let i = 0; i < 8400; i++) { s.strijd.stap(); if (i % 300 === 0) for (const k of Object.keys(s.strijd.stand().heer.reserve)) gekocht.add(k);
      for (const e of s.strijd.alleVijanden()) { if (!e.lijfwacht && !e.koning && !e.garnizoen && e.vijand) { gekocht.add(e.vijand); if (e.vijand === t.kiest) heldGezien = true; } }
      if (i % 300 === 299) for (const e of s.strijd.alleVijanden()) if (!e.lijfwacht && !e.koning && !e.garnizoen) e.dood = true; }
    const st = s.strijd.stand(); const { OBJECT } = window.spel.kaartModule || {};
    const rood = new Map(); for (let i = 0; i < s.kaart.eigenaar.length; i++) if (s.kaart.eigenaar[i] === 2 && s.kaart.object[i]) rood.set(s.kaart.object[i], (rood.get(s.kaart.object[i]) || 0) + 1);
    return { tegen: s.modus.tegenstander, koning: !!s.strijd.koning(1), held: s.strijd.alleVijanden().filter((e) => e.garnizoen && !e.dood).map((e) => e.vijand), gekocht: [...gekocht], bot: st.heer.bot, leger: Object.keys(s.regels.heer.leger), heldGezien, soorten: [...rood.keys()] }; }, t);
  const OBJ = await p.evaluate(async () => (await import('/js/kaart.js')).OBJECT);
  check(`${t.id}: bouwt in zijn eigen stijl`, t.extra.every((n) => r.soorten.includes(OBJ[n])) && (!t.hoek || r.soorten.includes(OBJ[t.hoek])), JSON.stringify({ extra: t.extra, soorten: r.soorten, bot: r.bot }));
  if (t.kiest) check(`${t.id}: zijn held uit de heldenzaal (${t.kiest}) gaat mee`, r.heldGezien && r.soorten.includes(OBJ.HELDENZAAL), JSON.stringify({ gezien: r.heldGezien, zaal: r.soorten.includes(OBJ.HELDENZAAL) }));
  check(`${t.id}: laadt zonder fouten`, r.tegen === t.id && r.koning && fouten.length === voor, JSON.stringify(r) + fouten.slice(voor).join('|'));
  if (t.leger.length) check(`${t.id}: zijn eigen leger`, t.leger.every((k) => r.leger.includes(k)) && r.leger.length === t.leger.length, JSON.stringify(r.leger));
  if (t.held) check(`${t.id}: held bij de burcht`, r.held.includes(t.held), JSON.stringify(r.held));
  check(`${t.id}: kocht soldaten van zijn soort`, r.gekocht.length > 0 && r.gekocht.every((k) => r.leger.includes(k) || t.helden.includes(k) || ['ram', 'ladder', 'katapult', 'toren'].includes(k)), JSON.stringify(r.gekocht));
}
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`tegen158: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
