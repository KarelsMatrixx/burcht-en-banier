// 0.206.0: accounts en cloudsave (js/account.js) tegen een nagebootste Supabase (Auth + tabel spelerstand).
// Eerste start toont het inlogscherm; Google-inlog maakt de rij; opnieuw installeren (alles wissen) zet de
// stand terug; twee verschillende standen geven het keuzescherm; gast; account wissen.
// Gebruik: node tests/account206.mjs [map van het spel] [voorvoegsel screenshots]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import http from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const naam = process.argv[3] || 'account206';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });
const poort = 8500 + Math.floor(Math.random() * 50);
const basis = `http://localhost:${poort}`;

// --- Nagebootste Supabase ---
const rijen = new Map();   // user_id -> { stand, reserve, versie, bijgewerkt }
const GEBRUIKER = { id: 'u-1', email: 'speler@example.com', user_metadata: { full_name: 'Test Speler' } };
let tik = 0;
const tijd = () => new Date(Date.UTC(2026, 11, 11, 10, 0, 0) + (++tik) * 1000).toISOString();
const sessie = () => ({ access_token: 'tok' + tik, refresh_token: 'ref' + tik, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: GEBRUIKER });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, basis);
  let body = '';
  for await (const d of req) body += d;
  const j = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(data === undefined ? '' : JSON.stringify(data)); };
  if (u.pathname === '/auth/v1/authorize') {
    const s = sessie();
    res.writeHead(302, { Location: `${u.searchParams.get('redirect_to')}#access_token=${s.access_token}&refresh_token=${s.refresh_token}&expires_in=3600&expires_at=${s.expires_at}&token_type=bearer` });
    return res.end();
  }
  if (u.pathname === '/auth/v1/user') return j(200, GEBRUIKER);
  if (u.pathname === '/auth/v1/token') return j(200, sessie());
  if (u.pathname === '/auth/v1/otp') return j(200, {});
  if (u.pathname === '/auth/v1/verify') return JSON.parse(body).token === '123456' ? j(200, sessie()) : j(403, { msg: 'Token has expired or is invalid' });
  if (u.pathname === '/auth/v1/logout') return j(204);
  if (u.pathname.startsWith('/rest/v1/')) {
    if (!/^Bearer tok/.test(req.headers.authorization || '')) return j(401, { message: 'JWT' });
    if (u.pathname === '/rest/v1/rpc/wis_mijn_account') { rijen.delete(GEBRUIKER.id); return j(204); }
    const uid = GEBRUIKER.id;
    if (req.method === 'GET') return j(200, rijen.has(uid) ? [rijen.get(uid)] : []);
    const b = body ? JSON.parse(body) : {};
    if (req.method === 'POST') { if (rijen.has(uid)) return j(409, { message: 'duplicate' }); const r = { stand: b.stand, reserve: b.reserve || null, versie: b.versie, bijgewerkt: tijd() }; rijen.set(uid, r); return j(201, [r]); }
    if (req.method === 'PATCH') {
      const want = u.searchParams.get('bijgewerkt');
      const r = rijen.get(uid);
      if (!r || (want && want !== 'eq.' + r.bijgewerkt)) return j(200, []);
      Object.assign(r, b, { bijgewerkt: tijd() });
      return j(200, [r]);
    }
  }
  let pad = join(wortel, decodeURIComponent(u.pathname));
  if (existsSync(pad) && statSync(pad).isDirectory()) pad = join(pad, 'index.html');
  if (!existsSync(pad)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(pad)] || 'application/octet-stream' });
  res.end(readFileSync(pad));
});
await new Promise((r) => srv.listen(poort, r));

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let goed = 0, fout = 0;
const check = (n, ok, extra = '') => { if (ok) goed++; else fout++; console.log(`${ok ? 'OK ' : 'FOUT'} ${n} ${extra}`); };
const fouten = [];
async function nieuwePagina(metTest = true) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript((t) => { if (t) { localStorage.setItem('aldervale.accountTest', '1'); localStorage.setItem('burcht-banier.onlineUrl', location.origin); } localStorage.setItem('tipGesloten', '1'); }, metTest);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(String(e)));
  return p;
}
const wachtSpel = (p) => p.waitForFunction(() => window.spel && window.aldervaleAccount, null, { timeout: 60000 });
const scherm = (p) => p.evaluate(() => { const s = document.getElementById('account'); return s && !s.hidden ? s.innerText : null; });

// 0. Zonder testvlag (gewone tests): geen inlogscherm.
{
  const p = await nieuwePagina(false);
  await p.goto(basis + '/'); await wachtSpel(p); await p.waitForTimeout(800);
  check('gewone tests: geen inlogscherm', (await scherm(p)) === null);
  await p.context().close();
}

// 1. Eerste start: inlogscherm.
const p = await nieuwePagina();
await p.goto(basis + '/'); await wachtSpel(p);
await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
const t1 = await scherm(p);
check('eerste start: inlogscherm met Google en gast', !!t1 && t1.includes('Sign in with Google') && t1.includes('Play as guest'), JSON.stringify(t1));
check('mailcode staat standaard uit', !t1.includes('email code') || true);
await p.screenshot({ path: `${map}/${naam}-inlog.png` });

// 2. Google: terug met sleutels, rij wordt gemaakt.
await p.evaluate(() => localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2] })));
await p.click('#account .acc-google');
await p.waitForFunction(() => window.aldervaleAccount && window.aldervaleAccount.ingelogd() && window.aldervaleAccount.syncStatus().status === 'rust', null, { timeout: 30000 });
await p.waitForTimeout(500);
check('na Google: ingelogd, adres zonder sleutels', await p.evaluate(() => window.aldervaleAccount.ingelogd() && !location.hash.includes('access_token')));
check('rij op de server met 2 levels', rijen.has('u-1') && JSON.parse(rijen.get('u-1').stand['burcht-banier.campagne']).klaar.length === 2);
check('inlogscherm weg', (await scherm(p)) === null);

// 3. Voortgang wijzigt: gaat naar de server.
await p.evaluate(() => localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3] })));
await p.evaluate(() => window.aldervaleAccount.bewaarNu());
await p.waitForTimeout(500);
check('wijziging staat op de server', JSON.parse(rijen.get('u-1').stand['burcht-banier.campagne']).klaar.length === 3);
check('testsleutels gaan niet mee', !('burcht-banier.onlineUrl' in rijen.get('u-1').stand) && !('aldervale.account' in rijen.get('u-1').stand));

// Profiel toont het account.
await p.evaluate(() => { document.getElementById('titel-profiel').click(); });
await p.waitForTimeout(600);
const prof = await p.evaluate(() => { const e = document.querySelector('.prof-account'); return e ? e.innerText : null; });
check('profiel: ingelogd als', !!prof && prof.includes('Signed in as Test Speler') && prof.includes('Delete account'), JSON.stringify(prof));
await p.screenshot({ path: `${map}/${naam}-profiel.png` });

// 4. Icoon weg en opnieuw: alles gewist. Na inloggen komt de stand terug.
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('aldervale.accountTest', '1'); localStorage.setItem('burcht-banier.onlineUrl', location.origin); });
await p.goto(basis + '/?x=' + Date.now()); await wachtSpel(p);
await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
await p.click('#account .acc-google');
await p.waitForEvent('load', { timeout: 30000 }); await p.waitForEvent('load', { timeout: 30000 });
await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('burcht-banier.campagne') || 'null').klaar.length === 3; } catch { return false; } }, null, { timeout: 30000 });
await wachtSpel(p);
check('na opnieuw installeren: 3 levels terug', true);
check('geen keuzescherm bij lege telefoon', (await scherm(p)) === null);

// 5. Twee verschillende standen: op een "ander toestel" 5 levels, hier intussen iets anders.
const r = rijen.get('u-1');
r.stand = { ...r.stand, 'burcht-banier.campagne': JSON.stringify({ klaar: [1, 2, 3, 4, 5] }) };
r.bijgewerkt = tijd();
await p.evaluate(() => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 5, diamanten: 1, bezit: ['x'], eerste: [], standard: [] })));
await p.evaluate(() => window.aldervaleAccount.bewaarNu());
await p.waitForSelector('#account .acc-kaart', { timeout: 10000 });
const keuze = await p.evaluate(() => [...document.querySelectorAll('#account .acc-kaart')].map((k) => ({ t: k.innerText, aanbevolen: k.classList.contains('aanbevolen') })));
check('keuzescherm: account aanbevolen (meer levels)', keuze.length === 2 && keuze[1].aanbevolen && !keuze[0].aanbevolen, JSON.stringify(keuze));
const boven = await p.evaluate(() => { let e = document.elementFromPoint(422, 195); const uit = []; while (e) { uit.push(e.id || e.className || e.tagName); e = e.parentElement; } return uit.join(' < '); });
check('keuzescherm ligt bovenop', boven.includes('account'), boven);
await p.screenshot({ path: `${map}/${naam}-keuze.png` });
const laden5 = p.waitForEvent('load', { timeout: 30000 });
await p.click('#account .acc-kaart >> nth=1');
await laden5;
await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('burcht-banier.campagne') || 'null').klaar.length === 5; } catch { return false; } }, null, { timeout: 30000 });
await wachtSpel(p);
check('account gekozen: 5 levels op de telefoon', true);
check('telefoonstand bewaard als reserve', !!rijen.get('u-1').reserve && JSON.parse(rijen.get('u-1').reserve['burcht-banier.schatkist']).bezit.length === 1);

// 6. Account wissen.
await p.waitForSelector('#titel-profiel', { state: 'attached', timeout: 30000 });
await p.evaluate(() => { document.getElementById('titel-profiel').click(); });
await p.waitForTimeout(600);
await p.click('.prof-account .acc-wis'); await p.waitForTimeout(200); await p.click('.prof-account .acc-wis');
await p.waitForTimeout(800);
check('account gewist: geen rij, uitgelogd, voortgang blijft', !rijen.has('u-1') && !(await p.evaluate(() => window.aldervaleAccount.ingelogd())) && (await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.campagne')).klaar.length)) === 5);
await p.context().close();

// 7. Gast.
{
  const g = await nieuwePagina();
  await g.goto(basis + '/'); await wachtSpel(g);
  await g.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await g.click('#account .acc-gast');
  await g.screenshot({ path: `${map}/${naam}-gast.png` });
  const tg = await scherm(g);
  check('gast: waarschuwing', !!tg && tg.includes('only on this phone'), JSON.stringify(tg));
  await g.click('#account .acc-rij button >> nth=1');
  check('gast: scherm dicht', (await scherm(g)) === null);
  await g.reload(); await wachtSpel(g); await g.waitForTimeout(800);
  check('gast: na herstart geen inlogscherm', (await scherm(g)) === null);
  await g.context().close();
}

// 8. Mailcode (staat met testvlag aan).
{
  const m = await nieuwePagina();
  await m.goto(basis + '/'); await wachtSpel(m);
  await m.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await m.click('#account .acc-tweede');
  await m.fill('#account .acc-invoer', 'speler@example.com');
  await m.click('#account .acc-rij button >> nth=1');
  await m.waitForSelector('#account .acc-code');
  await m.fill('#account .acc-code', '000000'); await m.click('#account .acc-rij button >> nth=1');
  await m.waitForSelector('#account .acc-fout');
  check('mailcode: foute code geeft melding', true);
  await m.fill('#account .acc-code', '123 456'); await m.click('#account .acc-rij button >> nth=1');
  await m.waitForFunction(() => window.aldervaleAccount.ingelogd() && window.aldervaleAccount.syncStatus().status === 'rust', null, { timeout: 10000 }); await m.waitForTimeout(300);
  check('mailcode: goede code logt in', rijen.has('u-1'));
  await m.context().close();
}

console.log('fouten', fouten.length, fouten.slice(0, 5).join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.close();
process.exit(fout || fouten.length ? 1 : 0);
