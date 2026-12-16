// 0.222.0: punten en scorebord (js/punten.js, tab Scoreboard in js/profiel.js, rpc scorebord in tools/scorebord.sql).
// - Puntenberekening: levels 100, Standard-velden 50, Endless 10 per golf (beste per veld), duels 30, met plafonds.
// - Optioneel: dezelfde standen door de echte SQL (punten_van) als PG_SCOREBORD een psql-verbinding geeft
//   (bijv. "-h /tmp/pg -p 5544 -U postgres -d postgres" met tools/tabel-spelerstand.sql en tools/scorebord.sql geladen).
// - In het spel: knop Scoreboard op het beginscherm, eigen punten, bord van de (nagebootste) server, jouw rij gemarkeerd,
//   gast ziet het bord met de uitnodiging om in te loggen, serverfout geeft een nette melding.
// Gebruik: node tests/scorebord222.mjs [map van het spel] [voorvoegsel screenshots]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import http from 'http';
import { execFileSync } from 'child_process';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
import { pathToFileURL } from 'url';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const naam = process.argv[3] || 'scorebord222';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });
const { puntenVan } = await import(pathToFileURL(join(wortel, 'js/punten.js')).href);

let goed = 0, fout = 0;
const check = (n, ok, extra = '') => { if (ok) goed++; else fout++; console.log(`${ok ? 'OK ' : 'FOUT'} ${n} ${extra}`); };

// ---------- 1. Rekenen ----------
const S = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`burcht-banier.${k}`, typeof v === 'string' ? v : JSON.stringify(v)]));
const STANDEN = [
  { naam: 'leeg', stand: {}, punten: 0 },
  { naam: 'proloog', stand: S({ campagne: { klaar: [0] } }), punten: 100 },
  { naam: 'alles door elkaar', stand: S({ campagne: { klaar: [0, 1, 2, 3, 2, 99, -1, 'x'] }, veldenGewonnen: ['midlands', 'meadows', 'midlands', 5], endlessRecord: { midlands: 12, frost: 5000, x: 'bla' }, duelWinst: { aantal: 3 } }), punten: 400 + 100 + (12 + 300) * 10 + 90 },
  { naam: 'kapotte tekst', stand: S({ campagne: 'kapot{', endlessRecord: '[1,2]', duelWinst: { aantal: -4 } }), punten: 0 },
  { naam: 'alle levels', stand: S({ campagne: { klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] } }), punten: 1100 },
  { naam: 'halve golven', stand: S({ endlessRecord: { a: 7.9, b: 3 } }), punten: 100 },
];
for (const t of STANDEN) { const p = puntenVan(t.stand); check(`punten: ${t.naam}`, p.totaal === t.punten, `${p.totaal} (verwacht ${t.punten})`); }
if (process.env.PG_SCOREBORD) {
  for (const t of STANDEN) {
    const lit = JSON.stringify(t.stand).replace(/'/g, "''");
    const uit = execFileSync('psql', [...process.env.PG_SCOREBORD.split(' '), '-XAtqc', `select public.punten_van('${lit}'::jsonb)`]).toString().trim();
    check(`SQL gelijk aan spel: ${t.naam}`, Number(uit) === t.punten, uit);
  }
} else console.log('(SQL overgeslagen: zet PG_SCOREBORD om punten_van te vergelijken)');

// ---------- 2. In het spel ----------
const poort = 8550 + Math.floor(Math.random() * 50);
const basis = `http://localhost:${poort}`;
const ANDEREN = [
  { naam: 'Sir Brandt', banier: { vorm: 'schild', kleur1: 'groen', teken: 'leeuw' }, stand: S({ campagne: { klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, endlessRecord: { midlands: 40 } }) },
  { naam: 'Lady Aleid', banier: { vorm: 'zwaluw', kleur1: 'paars', kleur2: 'goud', verdeling: 'kruis' }, stand: S({ campagne: { klaar: [0, 1, 2, 3, 4, 5] }, veldenGewonnen: ['midlands', 'meadows'] }) },
  { naam: '', banier: null, stand: S({ campagne: { klaar: [0, 1] } }) },
];
let ik = null;            // { stand } van de ingelogde speler
let serverStuk = false;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const GEBRUIKER = { id: 'u-1', email: 'speler@example.com', user_metadata: { full_name: 'Echte Naam' } };
let tik = 0;
const tijd = () => new Date(Date.UTC(2026, 11, 14, 10, 0, 0) + (++tik) * 1000).toISOString();
const sessie = () => ({ access_token: 'tok' + tik, refresh_token: 'ref' + tik, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: GEBRUIKER });
const vragen = [];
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
  if (u.pathname.startsWith('/rest/v1/')) {
    const metToken = /^Bearer tok/.test(req.headers.authorization || '');
    if (u.pathname === '/rest/v1/rpc/scorebord') {
      vragen.push({ metToken, apikey: !!req.headers.apikey });
      if (serverStuk) return j(500, { message: 'stuk' });
      // Zoals de SQL: punten uit de stand, naam en banier uit het profiel, plaats op punten.
      const alle = [...ANDEREN.map((a) => ({ ...a, stand: { ...a.stand, 'burcht-banier.profiel': JSON.stringify({ naam: a.naam, banier: a.banier }) }, mij: false }))];
      if (ik && ik.stand) { let pr = null; try { pr = JSON.parse(ik.stand['burcht-banier.profiel'] || 'null'); } catch { pr = null; } alle.push({ naam: (pr && pr.naam) || '', banier: pr && pr.banier, stand: ik.stand, mij: metToken }); }
      const r = alle.map((a) => ({ naam: a.naam || 'Nameless knight', banier: a.banier || null, punten: puntenVan(a.stand).totaal, ik: a.mij })).filter((a) => a.punten > 0).sort((a, b) => b.punten - a.punten);
      r.forEach((a, i) => { a.plaats = i > 0 && r[i - 1].punten === a.punten ? r[i - 1].plaats : i + 1; });
      return j(200, r);
    }
    if (!metToken) return j(401, { message: 'JWT' });
    if (u.pathname === '/rest/v1/rpc/haal_geschenk') return j(200, { nieuw: false, soort: 'welkom', goud: 0, diamanten: 0, alles_gehaald: false });
    if (u.pathname.startsWith('/rest/v1/rpc/')) return j(404, { message: 'onbekende functie' });   // 0.223.0: o.a. vriend_* (vrienden), geen save
    if (req.method === 'GET') return j(200, ik && ik.stand ? [ik] : []);
    const b = body ? JSON.parse(body) : {};
    if (req.method === 'POST') { ik = { stand: b.stand, reserve: null, versie: b.versie, bijgewerkt: tijd() }; return j(201, [ik]); }
    if (req.method === 'PATCH') { const want = u.searchParams.get('bijgewerkt'); if (!ik || (want && want !== 'eq.' + ik.bijgewerkt)) return j(200, []); Object.assign(ik, b, { bijgewerkt: tijd() }); return j(200, [ik]); }
  }
  let pad = join(wortel, decodeURIComponent(u.pathname));
  if (existsSync(pad) && statSync(pad).isDirectory()) pad = join(pad, 'index.html');
  if (!existsSync(pad)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(pad)] || 'application/octet-stream' });
  res.end(readFileSync(pad));
});
await new Promise((r) => srv.listen(poort, r));

const b = await chromium.launch({ executablePath: existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined, args: ['--no-sandbox'] });
const fouten = [];
async function nieuwePagina() {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('aldervale.accountTest', '1'); localStorage.setItem('burcht-banier.onlineUrl', location.origin); localStorage.setItem('tipGesloten', '1'); });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(String(e)));
  return p;
}
const wachtSpel = (p) => p.waitForFunction(() => window.spel && window.aldervaleAccount, null, { timeout: 60000 });
const bordTekst = (p) => p.evaluate(() => [...document.querySelectorAll('.score-rij')].map((r) => ({ t: r.innerText.replace(/\s+/g, ' ').trim(), ik: r.classList.contains('ik'), banier: !!r.querySelector('svg.banier') })));
const openBord = async (p) => {
  await p.waitForSelector('#titel-profiel', { state: 'visible', timeout: 30000 });
  await p.click('#titel-profiel'); await p.click('.winkel-tab[data-tab=scorebord]');
  await p.waitForSelector('#profiel:not([hidden]) .score-bord');
  await p.waitForFunction(() => document.querySelector('.score-rij, .score-fout, .score-leeg:not(:only-child)') && !/Loading/.test(document.querySelector('.score-rijen').innerText), null, { timeout: 10000 });
};

// Gast
{
  const p = await nieuwePagina();
  await p.goto(basis + '/'); await wachtSpel(p);
  await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await p.click('#account .acc-gast');
  await p.click('#account .acc-rij button >> nth=1');
  await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2] })); localStorage.setItem('burcht-banier.endlessRecord', JSON.stringify({ midlands: 4 })); });
  await openBord(p);
  const mijn = await p.evaluate(() => document.querySelector('.score-totaal').innerText);
  check('gast: eigen punten 340', mijn === '340', mijn);
  const rijen = await bordTekst(p);
  check('gast: bord met 3 spelers, geen rij als "you"', rijen.length === 3 && !rijen.some((r) => r.ik), JSON.stringify(rijen));
  check('gast: volgorde op punten', /^1 Sir Brandt 1,500$/.test(rijen[0].t) && /^2 Lady Aleid 700$/.test(rijen[1].t) && /^3 Nameless knight 200$/.test(rijen[2].t), JSON.stringify(rijen.map((r) => r.t)));
  check('gast: banier bij elke rij', rijen.every((r) => r.banier));
  check('gast: uitnodiging om in te loggen', (await p.evaluate(() => document.querySelector('.score-mijn').innerText)).includes('Guests are not on the scoreboard'));
  check('gast: vraag zonder token, met apikey', vragen.length > 0 && !vragen.at(-1).metToken && vragen.at(-1).apikey, JSON.stringify(vragen.at(-1)));
  await p.screenshot({ path: `${map}/${naam}-gast.png` });
  await p.context().close();
}

// Ingelogd, met eigen naam en banier
{
  const p = await nieuwePagina();
  await p.goto(basis + '/'); await wachtSpel(p);
  await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await p.evaluate(() => {
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7] }));
    localStorage.setItem('burcht-banier.veldenGewonnen', JSON.stringify(['midlands']));
    localStorage.setItem('burcht-banier.profiel', JSON.stringify({ naam: 'King Karel', banier: { vorm: 'punt', kleur1: 'blauw', kleur2: 'goud', teken: 'toren', tekenKleur: 'goud', rand: 'goud' } }));
  });
  await p.click('#account .acc-google');
  await p.waitForFunction(() => window.aldervaleAccount && window.aldervaleAccount.ingelogd() && window.aldervaleAccount.syncStatus().status === 'rust', null, { timeout: 30000 });
  // Een duel gewonnen na het inloggen: moet eerst naar de server, dan pas het bord.
  await p.evaluate(async () => { const m = await import('./js/punten.js'); m.duelGewonnen(); m.duelGewonnen(); });
  await p.waitForTimeout(300);
  await openBord(p);
  const mijn = await p.evaluate(() => document.querySelector('.score-totaal').innerText);
  check('ingelogd: eigen punten 800+50+60 = 910', mijn === '910', mijn);
  const rijen = await bordTekst(p);
  const mij = rijen.find((r) => r.ik);
  check('ingelogd: eigen rij gemarkeerd, met profielnaam', !!mij && /^2 King Karel \(you\) 910$/.test(mij.t), JSON.stringify(rijen.map((r) => r.t)));
  check('ingelogd: Google-naam nergens op het bord', !(await p.evaluate(() => document.querySelector('.score-bord').innerText)).includes('Echte Naam'));
  check('ingelogd: duels staan op de server voor het bord laadde', JSON.parse(ik.stand['burcht-banier.duelWinst']).aantal === 2);
  check('ingelogd: vraag met token', vragen.at(-1).metToken);
  await p.screenshot({ path: `${map}/${naam}-ingelogd.png` });
  // Serverfout
  serverStuk = true;
  await p.click('.score-ververs');
  await p.waitForSelector('.score-fout', { timeout: 10000 });
  check('serverfout: nette melding, bord blijft staan', (await p.evaluate(() => document.querySelector('.score-fout').innerText)).includes('Could not reach') && (await bordTekst(p)).length === 4);
  serverStuk = false;
  await p.context().close();
}

check('geen JavaScript-fouten', fouten.length === 0, fouten.join(' | '));
await b.close();
srv.close();
console.log(`\n${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
