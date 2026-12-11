// 0.210.0: ingelogd blijven na sluiten en opnieuw starten van de app (js/account.js).
// Bewaarde sessie + herladen = geen inlogscherm. Verlopen toegangsbewijs wordt vernieuwd; "te druk" (429) of geen net
// wist de sessie niet; alleen een afgewezen vernieuwsleutel (400) logt uit; gelijktijdige vernieuwing gebeurt een keer.
// Gebruik: node tests/sessie210.mjs [map van het spel]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import http from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { join, extname } from 'path';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8600 + Math.floor(Math.random() * 50);
const basis = `http://localhost:${poort}`;
const GEB = { id: 'u-1', email: 'speler@example.com', user_metadata: { full_name: 'Test Speler' } };
let refreshModus = 'ok';   // ok | 429 | 400
let refreshAantal = 0;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, basis);
  for await (const d of req) void d;
  const j = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(data === undefined ? '' : JSON.stringify(data)); };
  if (u.pathname === '/auth/v1/token') {
    refreshAantal++;
    await new Promise((r) => setTimeout(r, 300));
    if (refreshModus === '429') return j(429, { msg: 'rate limit' });
    if (refreshModus === '400') return j(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    return j(200, { access_token: 'tok-nieuw', refresh_token: 'ref-nieuw', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: GEB });
  }
  if (u.pathname.startsWith('/rest/v1/')) return j(200, []);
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
const nu = () => Math.floor(Date.now() / 1000);
const sessieOpslag = (verlooptIn) => JSON.stringify({ access_token: 'tok-oud', refresh_token: 'ref-oud', expires_at: nu() + verlooptIn, user: { id: GEB.id, email: GEB.email, naam: 'Test Speler' } });

async function start(sessie, ctx) {
  // Eerste bezoek zet de sessie; daarna sluiten we de pagina en openen we de app opnieuw in dezelfde opslag.
  const p1 = await ctx.newPage();
  await p1.goto(basis + '/');
  await p1.evaluate(([s, url]) => { localStorage.setItem('aldervale.accountTest', '1'); localStorage.setItem('burcht-banier.onlineUrl', url); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('aldervale.account', s); }, [sessie, basis]);
  await p1.close();
  const p = await ctx.newPage();
  await p.goto(basis + '/');
  await p.waitForFunction(() => window.spel && window.aldervaleAccount, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  return p;
}
const loginZichtbaar = (p) => p.evaluate(() => { const s = document.getElementById('account'); return !!s && !s.hidden; });
const bewaard = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('aldervale.account') || 'null'));

// 1. Geldige sessie, app opnieuw gestart: geen inlogscherm, geen vernieuwing nodig.
{
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  refreshAantal = 0;
  const p = await start(sessieOpslag(3000), ctx);
  check('geldige sessie: geen inlogscherm', !(await loginZichtbaar(p)) && await p.evaluate(() => window.aldervaleAccount.ingelogd()));
  check('geldige sessie: geen vernieuwing', refreshAantal === 0);
  await ctx.close();
}
// 2. Verlopen toegangsbewijs: een vernieuwing (ook bij gelijktijdige aanvragen), sessie blijft.
{
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  refreshModus = 'ok'; refreshAantal = 0;
  const p = await start(sessieOpslag(-7200), ctx);
  await p.evaluate(() => Promise.all([window.aldervaleAccount.synchroniseer(), window.aldervaleAccount.bewaarNu()]));
  await p.waitForTimeout(800);
  check('verlopen: geen inlogscherm', !(await loginZichtbaar(p)));
  check('verlopen: nieuw vernieuwsleutel bewaard', (await bewaard(p) || {}).refresh_token === 'ref-nieuw');
  check('verlopen: een vernieuwing, niet meer', refreshAantal === 1, `aantal ${refreshAantal}`);
  await ctx.close();
}
// 3. Server te druk (429): sessie blijft staan, ook na opnieuw starten.
{
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  refreshModus = '429';
  const p = await start(sessieOpslag(-7200), ctx);
  check('429: sessie nog opgeslagen', (await bewaard(p) || {}).refresh_token === 'ref-oud');
  await p.reload(); await p.waitForFunction(() => window.spel && window.aldervaleAccount, null, { timeout: 60000 }); await p.waitForTimeout(1000);
  check('429: na opnieuw starten geen inlogscherm', !(await loginZichtbaar(p)));
  await ctx.close();
}
// 4. Geen verbinding: sessie blijft staan.
{
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  const p = await start(sessieOpslag(-7200), ctx);
  await ctx.route('**/auth/v1/**', (r) => r.abort());
  await p.evaluate(() => window.aldervaleAccount.synchroniseer()); await p.waitForTimeout(500);
  check('offline: sessie nog opgeslagen', (await bewaard(p) || {}).refresh_token === 'ref-oud');
  await ctx.close();
}
// 5. Vernieuwsleutel afgewezen (400): dan pas uitgelogd.
{
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  refreshModus = '400';
  const p = await start(sessieOpslag(-7200), ctx);
  check('400: sessie gewist', (await bewaard(p)) === null);
  await ctx.close();
}
await b.close(); srv.close();
console.log(`${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
