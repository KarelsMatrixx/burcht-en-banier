// 0.182.0 stap D, 0.187.0 vernieuwd: menu Battle (online). Standard of Endless, dan Play a friend (slagveld, kamer),
// Join a friend (code) of Random player. Met een code kom je in de wachtruimte: banier en naam van wie er is,
// de host tikt op Start game en dan beginnen beide tegelijk. De gast krijgt het slagveld van de host.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8183'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
const relay = startRelay({ poort: 8184 });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const UIT = process.env.UIT;
const zicht = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, id);
async function nieuw(naam = '', banier = null) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: UIT ? 2 : 1 })).newPage();
  await autoVerder(p); p.fouten = []; p.on('pageerror', (e) => p.fouten.push(String(e)));
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  await p.goto('http://localhost:8183/?x=' + Date.now()); await p.waitForFunction(() => window.spel && window.spel.strijd);
  await p.evaluate(({ naam, banier }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.onlineUrl', 'http://localhost:8184'); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('burcht-banier.veldenGewonnen', JSON.stringify(['midlands', 'meadows']));
    if (naam) { const sl = 'burcht-banier.profiel'; const pr = JSON.parse(localStorage.getItem(sl) || '{}'); pr.naam = naam; if (banier) pr.banier = banier; localStorage.setItem(sl, JSON.stringify(pr)); } }, { naam, banier });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd);
  return p;
}
const vulCode = async (p, c) => { await p.waitForSelector('#online-invoer:not([hidden])'); await p.fill('#online-invoer', c); await p.tap('#online-ga'); };
const naarBattle = async (p, soort) => { await p.tap('#titel-battle'); await p.waitForTimeout(200); if (soort) { await p.tap(`.keuze-kaart[data-id="${soort}"]`); await p.waitForTimeout(200); } };
// Wachten tot het spel (opnieuw) geladen is met een netwerk; een herlaad tussendoor mag.
const wachtSpel = async (p, voorwaarde = () => true, arg = null) => {
  for (let i = 0; i < 600; i++) {
    const kijk = () => p.evaluate(({ v, arg }) => !!(window.spel && window.spel.strijd && window.spel.netwerk) && new Function('arg', `return (${v})(arg)`)(arg), { v: voorwaarde.toString(), arg });
    try { if (await kijk()) { await new Promise((r) => setTimeout(r, 400)); if (await kijk()) return true; } } catch (e) { /* herladen */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
};
const klaar = (p) => p.evaluate(() => window.spel.netwerk.sessie.isKlaar());
const tekst = (p, id) => p.evaluate((id) => document.getElementById(id).textContent, id);

// Menu
const h = await nieuw('Karel');
await naarBattle(h);
check('Battle toont Standard en Endless', (await h.$$('.keuze-kaart')).length === 2 && !!(await h.$('.keuze-kaart[data-id="standard"]')) && !!(await h.$('.keuze-kaart[data-id="endless"]')));
if (UIT) await h.screenshot({ path: `${UIT}/battle_menu.png` });
await h.tap('.keuze-kaart[data-id="endless"]'); await h.waitForTimeout(200);
check('Endless: Play a friend, Join a friend, Random player', JSON.stringify(await h.$$eval('.keuze-kaart', (l) => l.map((k) => k.dataset.id))) === '["vriend","doe","zoek"]');
if (UIT) await h.screenshot({ path: `${UIT}/battle_soort.png` });
await h.tap('.keuze-kaart[data-id="vriend"]'); await h.waitForTimeout(300);
check('Play a friend: slagveld kiezen, knop Create room', (await h.$$('.slag-tegel')).length > 5 && (await tekst(h, 'slag-start')) === 'Create room');
await h.tap('.slag-tegel[data-veld="twolakes"]');
await h.tap('#slag-start');
if (!(await wachtSpel(h))) console.log('DEBUG', await h.evaluate(() => ({ m: localStorage.getItem('burcht-banier.modus'), mod: window.spel.modus, net: !!window.spel.netwerk })), h.fouten);
const info = await h.evaluate(() => ({ rol: window.spel.netwerk.sessie.rol, code: window.spel.netwerk.kamer, veld: window.spel.modus.slagveld, bewaard: localStorage.getItem('burcht-banier.endlessModus') }));
check('host in kamer met geldige code op Pale Meadows', info.rol === 'host' && /^[A-HJ-NP-Z2-9]{5}$/.test(info.code) && info.veld === "twolakes", JSON.stringify(info));
check('bewaarde Endless blijft onaangeroerd', info.bewaard === null, info.bewaard);
await h.waitForTimeout(500);
check('wachtruimte host: titel, code, Start game nog uit, een lege plek', (await tekst(h, 'online-titel')) === 'Waiting room' && (await tekst(h, 'online-code')).trim() === info.code
  && await zicht(h, 'online-begin') && await h.evaluate(() => document.getElementById('online-begin').disabled) && (await h.$$('#online-spelers .speler')).length === 2 && (await h.$$('#online-spelers .speler.leeg')).length === 1);
if (UIT) await h.screenshot({ path: `${UIT}/wachtruimte_leeg.png` });

// gast via Join a friend; heeft eerst het standaardveld en laadt opnieuw met dat van de host
const g = await nieuw('Hugo', { kleur1: 'groen', kleur2: 'goud', verdeling: 'effen' });
await naarBattle(g, 'endless');
await g.tap('.keuze-kaart[data-id="doe"]');
check('eigen invoerscherm: Join a friend', (await tekst(g, 'online-titel')) === 'Join a friend' && await zicht(g, 'online-invoer'));
await vulCode(g, info.code.toLowerCase());
check('gast laadt het slagveld van de host', await wachtSpel(g, () => window.spel.modus.slagveld === "twolakes"));
for (let i = 0; i < 100 && (await h.$$('#online-spelers .speler.leeg')).length; i++) await h.waitForTimeout(100);
await h.waitForTimeout(800);
check('nog niet begonnen voor Start game', !(await klaar(h)) && !(await klaar(g)));
check('host ziet beide spelers, met naam, en Start game aan', (await h.$$('#online-spelers .speler.leeg')).length === 0 && /Hugo/.test(await tekst(h, 'online-spelers')) && /Karel/.test(await tekst(h, 'online-spelers'))
  && !(await h.evaluate(() => document.getElementById('online-begin').disabled)), await tekst(h, 'online-spelers'));
check('banieren getekend', (await h.$$('#online-spelers .speler img')).length === 2 && (await g.$$('#online-spelers .speler img')).length === 2);
check('gast wacht op de host, zonder Start game', /Waiting for the host to start/.test(await tekst(g, 'online-tekst')) && !(await zicht(g, 'online-begin')), await tekst(g, 'online-tekst'));
if (UIT) { await g.waitForTimeout(3000); await h.screenshot({ path: `${UIT}/wachtruimte_host.png` }); await g.screenshot({ path: `${UIT}/wachtruimte_gast.png` }); }
await h.tap('#online-begin');
for (let i = 0; i < 200; i++) { if (await klaar(h) && await klaar(g)) break; await h.waitForTimeout(50); }
check('na Start game: beide tegelijk begonnen', await klaar(h) && await klaar(g));
await h.waitForTimeout(300);
check('paneel weg als het begint', !(await zicht(h, 'online-paneel')) && !(await zicht(g, 'online-paneel')));
for (let i = 0; i < 60 && !(await g.evaluate(() => !!window.spel.duelStijl)); i++) await g.waitForTimeout(50);
{ const stijl = await Promise.all([h, g].map((p) => p.evaluate(() => ({ st: window.spel.duelStijl, bond: window.spel.assets.heeft('eenheid.ridder_bond') }))));
  check('samen: bondgenoot in eigen kleur op beide telefoons', stijl.every((x) => x.st && x.st.hostKleur !== x.st.gastKleur && x.bond), JSON.stringify(stijl)); }
check('gast bestuurt eigenaar 3', (await g.evaluate(() => window.spel.mijnEigenaar)) === 3 && (await h.evaluate(() => window.spel.mijnEigenaar)) === 1);

// Leave: een kamer zonder gast; terug naar gewoon Endless, geen online meer
const l = await nieuw();
await naarBattle(l, 'endless'); await l.tap('.keuze-kaart[data-id="vriend"]'); await l.waitForTimeout(200); await l.tap('#slag-start'); await wachtSpel(l);
await l.tap('#online-weg'); await l.waitForTimeout(500);
await l.waitForFunction(() => window.spel && window.spel.strijd);
check('Leave: geen netwerk meer', !(await l.evaluate(() => !!window.spel.netwerk)));

// Duel via het menu: host maakt een Standard-kamer, gast doet mee met de code en is eigenaar 2
const dh = await nieuw();
await naarBattle(dh, 'standard'); await dh.tap('.keuze-kaart[data-id="vriend"]'); await dh.waitForTimeout(200); await dh.tap('#slag-start'); await wachtSpel(dh);
const dcode = await dh.evaluate(() => window.spel.netwerk.kamer);
check('duel: wachtruimte', (await tekst(dh, 'online-titel')) === 'Waiting room' && /Standard/.test(await tekst(dh, 'online-sub')));
const dg = await nieuw();
await naarBattle(dg, 'standard'); await dg.tap('.keuze-kaart[data-id="doe"]');
await vulCode(dg, dcode); await wachtSpel(dg);
for (let i = 0; i < 100 && await dh.evaluate(() => document.getElementById('online-begin').disabled); i++) await dh.waitForTimeout(100);
await dh.tap('#online-begin');
for (let i = 0; i < 200; i++) { if (await klaar(dh) && await klaar(dg)) break; await dh.waitForTimeout(50); }
check('duel via menu: verbonden, gast is eigenaar 2', await dg.evaluate(() => window.spel.netwerk.sessie.isKlaar() && window.spel.mijnEigenaar === 2) && await dh.evaluate(() => window.spel.mijnEigenaar === 1));
// een Endless-gast met een duelcode: andere soort spel
const dh2 = await nieuw();
await naarBattle(dh2, 'standard'); await dh2.tap('.keuze-kaart[data-id="vriend"]'); await dh2.waitForTimeout(200); await dh2.tap('#slag-start'); await wachtSpel(dh2);
const dcode2 = await dh2.evaluate(() => window.spel.netwerk.kamer);
const verkeerd = await nieuw();
await naarBattle(verkeerd, 'endless'); await verkeerd.tap('.keuze-kaart[data-id="doe"]'); await vulCode(verkeerd, dcode2); await wachtSpel(verkeerd);
let fv = null; for (let i = 0; i < 200 && !fv; i++) { try { fv = await verkeerd.evaluate(() => window.spel.netwerk.fout() && window.spel.netwerk.fout().titel); } catch (e) { /* herladen */ } if (!fv) await verkeerd.waitForTimeout(50); }
check('verkeerde soort kamer: melding Different game', fv === 'Different game', fv);

// slechte code bij Join
const s = await nieuw();
await naarBattle(s, 'standard'); await s.tap('.keuze-kaart[data-id="doe"]'); await vulCode(s, 'abc'); await s.waitForTimeout(300);
check('slechte code wordt afgewezen', !(await s.evaluate(() => !!window.spel.netwerk)) && /room code/i.test(await tekst(s, 'online-tekst')) && !(await s.evaluate(() => document.getElementById('online-paneel').hidden)));
await s.tap('#online-weg'); await s.waitForTimeout(200);
check('Cancel sluit het invoerscherm', await s.evaluate(() => document.getElementById('online-paneel').hidden && !window.spel.netwerk));

// Modes is offline: geen Online-kaart meer, geen kasteelaanval
for (let i = 0; i < 3 && !(await zicht(s, 'titel-modes')); i++) { await s.tap('#keuze-terug'); await s.waitForTimeout(200); }
await s.tap('#titel-modes'); await s.waitForTimeout(200);
check('Modes: alleen Standard en Endless (offline)', JSON.stringify(await s.$$eval('.keuze-kaart', (l) => l.map((k) => k.dataset.id))) === '["standard","endless"]', JSON.stringify(await s.$$eval('.keuze-kaart', (l) => l.map((k) => k.dataset.id))));

check('geen paginafouten', [h, g, l, s, dh, dg].every((p) => p.fouten.length === 0), JSON.stringify([h, g, l, s, dh, dg].map((p) => p.fouten)));
console.log(`online183: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); if (relay && relay.sluit) relay.sluit(); process.exit(fout ? 1 : 0);
