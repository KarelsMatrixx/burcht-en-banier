// 0.129.0: level 9, het ijsmeer links van je burcht met een haven, geen kopermijn, geen startakkers.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8371;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
  localStorage.setItem('burcht-banier.introGezien', '1');
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
const start = await p.evaluate(() => ({ hout: window.spel.economie.voorraad.hout, steen: window.spel.economie.voorraad.steen }));
check('begint met 100 hout en 50 steen', start.hout === 100 && start.steen === 50, JSON.stringify(start));
const r = await p.evaluate(() => {
  const s = window.spel, K = s.kaart, B = K.breedte, st = K.start[0];
  let akker = 0, erts = 0, water = 0, links = 0;
  for (let i = 0; i < K.grond.length; i++) {
    const x = i % B, y = (i - x) / B;
    if (K.grond[i] === 5 && Math.abs(x - st.x) < 20 && Math.abs(y - st.y) < 20) akker++;
    if (K.object[i] === 3) erts++;
    if (K.grond[i] === 3 && Math.hypot(x - (st.x - 8), y - (st.y + 6)) < 3) water++;
  }
  // Een havenplek aan het meer
  let plek = null;
  for (let y = st.y - 2; y <= st.y + 14 && !plek; y++) for (let x = st.x - 14; x <= st.x + 2 && !plek; x++) if (!s.bouwer.waaromNiet(x, y, s.bouwwerken.haven)) plek = { x, y };
  return { akker, erts, water, plek, meren: K.ijsMeren.length };
});
check('geen akkers bij je burcht', r.akker === 0, r.akker);
check('geen kopererts op de kaart', r.erts === 0, r.erts);
check('open water links van je burcht', r.water > 20, r.water);
check('een ijsmeer', r.meren === 1, r.meren);
check('haven bouwbaar aan het meer', !!r.plek, JSON.stringify(r.plek));
await p.tap('#knop-hamer').catch(() => {});
await p.waitForTimeout(400);
check('haven in het bouwmenu', await p.evaluate(() => !!document.querySelector('#bouw-knoppen [data-sleutel="haven"]')));
// 0.137.2: de kopermijn staat wel in het bouwmenu, maar je kunt hem nergens kwijt (geen koper op de kaart)
const mijn = await p.evaluate(() => { const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0], w = s.bouwwerken.kopermijn;
  let mag = 0; const redenen = new Set();
  for (let y = st.y - 28; y <= st.y + 28; y++) for (let x = st.x - 28; x <= st.x + 28; x++) { if (x < 0 || y < 0 || x >= B || y >= k.hoogte) continue; const r = s.bouwer.waaromNiet(x, y, w); if (!r) mag++; else redenen.add(r); }
  return { inMenu: !!document.querySelector('#bouw-knoppen [data-sleutel="kopermijn"]'), mag, erts: k.object.includes(3), redenen: [...redenen] }; });
check('kopermijn staat in het bouwmenu', mijn.inMenu, JSON.stringify(mijn));
check('kopermijn kan nergens staan', mijn.mag === 0 && !mijn.erts, JSON.stringify(mijn));
check('reden: geen koper, koop het bij de haven', mijn.redenen.some((r) => /no copper ore anywhere/.test(r)), JSON.stringify(mijn.redenen));
await p.tap('#knop-hamer').catch(() => {});
const h = await p.evaluate(({ x, y }) => {
  const s = window.spel; s.economie.voorraad.goud = 500; s.economie.voorraad.hout = 200; s.economie.voorraad.planken = 200; s.economie.voorraad.steen = 200;
  const res = s.bouwer.plaats(s.bouwwerken.haven, [{ x, y }]);
  const B = s.kaart.breedte; s.kaart.object[y * B + x] = 52; s.kaart.eigenaar[y * B + x] = 1;   // meteen af
  s.haven.zoek();
  const eigen = s.haven.havens().find((q) => !q.rood);
  if (!eigen) return { eigen: false, res, obj: s.kaart.object[y * B + x] };
  const info = s.haven.info(eigen.vak);
  const fout = s.haven.bestel(eigen.vak, 'koop', 'koper', 1);
  const o = s.haven.info(eigen.vak).order;
  const route = eigen.route ? eigen.route.length : 0; const eind = eigen.route && eigen.route[eigen.route.length - 1];
  return { eigen: true, route, eind, fout, order: o && o.naam, rood: s.haven.havens().filter((q) => q.rood).length };
}, r.plek);
check('jouw haven staat', h.eigen, JSON.stringify(h));
check('schip heeft een vaarroute', h.route > 5, h.route);
check('koper te koop via het schip', !h.fout && h.order === 'koper', JSON.stringify(h));
check('rood krijgt hier geen haven', h.rood === 0, h.rood);
await p.evaluate(() => window.spel.haven.stap(121));
check('koper komt binnen', await p.evaluate(() => window.spel.economie.voorraad.koper >= 10), await p.evaluate(() => window.spel.economie.voorraad.koper));
await p.evaluate(() => { const s = window.spel, st = s.kaart.start[0], x = st.x - 4, y = st.y + 5; s.camera.kijkNaar((x - y) * 32, (x + y) * 16); });
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.evaluate(() => { const s = window.spel, st = s.kaart.start[0], x = st.x - 4, y = st.y + 5; s.camera.kijkNaar((x - y) * 32, (x + y) * 16); });
await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
await p.waitForTimeout(6000);
await p.evaluate(() => { const s = window.spel, st = s.kaart.start[0], x = st.x - 7, y = st.y + 6; s.camera.zetZoom(0.01); s.camera.kijkNaar((x - y) * 32, (x + y) * 16); });
await p.waitForTimeout(800);
await p.screenshot({ path: '/home/claude/werk/ijsmeer.png' });
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
// 0.137.2: de zwemmende zeehonden zijn weg; de zeehonden op de schotsen blijven
const zw = await p.evaluate(() => ({ zwemmers: window.spel.staat.ijs.zwemmers, opSchotsen: (window.spel.staat.ijs.zeehonden || []).length }));
check('geen zwemmende zeehonden meer', zw.zwemmers === undefined, JSON.stringify(zw));
check('zeehonden op de schotsen blijven', zw.opSchotsen > 0, JSON.stringify(zw));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`ijsmeer129: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
