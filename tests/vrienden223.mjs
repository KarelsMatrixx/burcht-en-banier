// 0.223.0: vrienden (js/vrienden.js, tab Friends in js/profiel.js, rpc's in tools/vrienden.sql).
// Nagebootste Supabase met de vriend_* functies in het geheugen (zelfde antwoorden als de SQL).
// - Gast: tab Friends vraagt om in te loggen, geen serververkeer.
// - Ingelogd: knop Friends, eigen vriendcode, zoeken op naam (en code), verzoek sturen, inkomend verzoek met teller,
//   accepteren, online-status, privacy-vinkjes, uitnodiging in het hoofdmenu met Join, en zelf uitnodigen voor een duel.
// - Nooit de Google-naam in beeld.
// Gebruik: node tests/vrienden223.mjs [map van het spel] [voorvoegsel screenshots]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import http from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const naam = process.argv[3] || 'vrienden223';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });

let goed = 0, fout = 0;
const check = (n, ok, extra = '') => { if (ok) goed++; else fout++; console.log(`${ok ? 'OK ' : 'FOUT'} ${n} ${extra}`); };

// ---------- Nagebootste server ----------
const poort = 8600 + Math.floor(Math.random() * 50);
const basis = `http://localhost:${poort}`;
const IK = 'u-ik';
const SPELERS = {
  [IK]: { code: 'KAREL2', naam: 'King Karel', banier: { vorm: 'punt', kleur1: 'blauw' }, vindbaar: true, verberg: false, gezien: null, bezig: '' },
  'u-brandt': { code: 'BRANDT', naam: 'Sir Brandt', banier: { vorm: 'schild', kleur1: 'groen', teken: 'leeuw' }, vindbaar: true, verberg: false, gezien: Date.now() - 3 * 3600e3, bezig: '' },
  'u-aleid': { code: 'ALEID7', naam: 'Lady Aleid', banier: { vorm: 'zwaluw', kleur1: 'paars', kleur2: 'goud' }, vindbaar: true, verberg: false, gezien: Date.now(), bezig: 'duel' },
  'u-brammie': { code: 'BRAMM3', naam: 'Brammie', banier: null, vindbaar: false, verberg: false, gezien: null, bezig: '' },
};
let vriendschap = [];   // { van, naar, ok }
let uitnodigingen = []; // { id, van, naar, kamer, duel, t }
const rpcLog = [];
const idVan = (code) => Object.keys(SPELERS).find((k) => SPELERS[k].code === String(code || '').toUpperCase());
const relatie = (a, b) => vriendschap.find((v) => (v.van === a && v.naar === b) || (v.van === b && v.naar === a));
const RPC = {
  vriend_mij: () => ({ code: SPELERS[IK].code, verberg: SPELERS[IK].verberg, vindbaar: SPELERS[IK].vindbaar }),
  vriend_ben_er: ({ wat }) => { SPELERS[IK].gezien = Date.now(); SPELERS[IK].bezig = wat; return null; },
  vriend_verberg: ({ aan }) => { SPELERS[IK].verberg = !!aan; return null; },
  vriend_vindbaar: ({ aan }) => { SPELERS[IK].vindbaar = !!aan; return null; },
  vriend_zoek: ({ zoek }) => Object.entries(SPELERS).filter(([id, s]) => id !== IK && (s.code === zoek.toUpperCase() || (s.vindbaar && s.naam.toLowerCase().includes(zoek.toLowerCase())))).slice(0, 10)
    .map(([id, s]) => { const v = relatie(IK, id); return { code: s.code, naam: s.naam, banier: s.banier, relatie: !v ? '' : v.ok ? 'vriend' : v.van === IK ? 'uitgaand' : 'inkomend' }; }),
  vriend_toevoegen: ({ code }) => {
    const hij = idVan(code);
    if (!hij) return 'onbekend';
    if (hij === IK) return 'zelf';
    const v = relatie(IK, hij);
    if (v) { if (v.ok) return 'al_vrienden'; if (v.van === IK) return 'al_verzocht'; v.ok = true; return 'vrienden'; }
    vriendschap.push({ van: IK, naar: hij, ok: false });
    return 'verzocht';
  },
  vriend_antwoord: ({ code, ja }) => { const hij = idVan(code); const v = vriendschap.find((x) => x.van === hij && x.naar === IK); if (v) { if (ja) v.ok = true; else vriendschap = vriendschap.filter((x) => x !== v); } return null; },
  vriend_verwijder: ({ code }) => { const hij = idVan(code); vriendschap = vriendschap.filter((x) => x !== relatie(IK, hij)); return null; },
  vriend_lijst: () => vriendschap.filter((v) => v.van === IK || v.naar === IK).map((v) => {
    const id = v.van === IK ? v.naar : v.van; const s = SPELERS[id];
    const zie = v.ok && !s.verberg; const online = zie && s.gezien && Date.now() - s.gezien < 150e3;
    return { code: s.code, naam: s.naam, banier: s.banier, soort: v.ok ? 'vriend' : v.naar === IK ? 'inkomend' : 'uitgaand', online: !!online, bezig: online ? s.bezig : '', gezien: zie && s.gezien ? new Date(s.gezien).toISOString() : null };
  }),   // ongesorteerd: het spel sorteert zelf
  vriend_nodig_uit: ({ code, kamer, duel }) => { const hij = idVan(code); const v = relatie(IK, hij); if (!v || !v.ok) return false; uitnodigingen.push({ id: uitnodigingen.length + 100, van: IK, naar: hij, kamer, duel }); return true; },
  vriend_uitnodigingen: () => uitnodigingen.filter((u) => u.naar === IK).map((u) => ({ id: u.id, code: SPELERS[u.van].code, naam: SPELERS[u.van].naam, banier: SPELERS[u.van].banier, kamer: u.kamer, duel: u.duel, gemaakt: new Date().toISOString() })),
  vriend_uitnodiging_weg: ({ id }) => { uitnodigingen = uitnodigingen.filter((u) => u.id !== id); return null; },
};

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const GEBRUIKER = { id: IK, email: 'speler@example.com', user_metadata: { full_name: 'Echte Naam' } };
let tik = 0;
const tijd = () => new Date(Date.UTC(2026, 11, 14, 10, 0, 0) + (++tik) * 1000).toISOString();
const sessie = () => ({ access_token: 'tok' + tik, refresh_token: 'ref' + tik, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: GEBRUIKER });
let ik = null;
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
    if (!metToken) return j(401, { message: 'JWT' });
    const b = body ? JSON.parse(body) : {};
    const rpc = u.pathname.match(/^\/rest\/v1\/rpc\/(vriend_\w+)$/);
    if (rpc) { rpcLog.push({ naam: rpc[1], body: b }); return RPC[rpc[1]] ? j(200, RPC[rpc[1]](b)) : j(404, { message: 'onbekend' }); }
    if (u.pathname === '/rest/v1/rpc/haal_geschenk') return j(200, { nieuw: false, soort: 'welkom', goud: 0, diamanten: 0, alles_gehaald: false });
    if (req.method === 'GET') return j(200, ik && ik.stand ? [ik] : []);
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
const lijst = (p) => p.evaluate(() => [...document.querySelectorAll('.vriend-rij')].map((r) => ({ code: r.dataset.code, t: r.innerText.replace(/\s+/g, ' ').trim(), klas: r.className, banier: !!r.querySelector('svg') })));
const rij = (code) => `.vriend-rij[data-code="${code}"]`;

// Gast
{
  const p = await nieuwePagina();
  await p.goto(basis + '/'); await wachtSpel(p);
  await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await p.click('#account .acc-gast');
  await p.click('#account .acc-rij button >> nth=1');
  await p.waitForSelector('#titel-profiel', { state: 'visible', timeout: 30000 });
  const voor = rpcLog.length;
  await p.click('#titel-profiel'); await p.click('.winkel-tab[data-tab=vrienden]');
  await p.waitForSelector('#profiel:not([hidden]) .vriend-mij');
  const t = await p.evaluate(() => document.querySelector('.vriend-mij').innerText);
  check('gast: Friends vraagt om in te loggen', t.includes('signed in') && t.includes('Sign in with Google'), t);
  check('gast: tab heet Friends', (await p.evaluate(() => document.querySelector('.winkel-titel').innerText)) === 'Friends');
  await p.waitForTimeout(500);
  check('gast: geen vriend-rpc', rpcLog.length === voor, String(rpcLog.length - voor));
  await p.screenshot({ path: `${map}/${naam}-gast.png` });
  await p.context().close();
}

// Ingelogd
{
  const p = await nieuwePagina();
  await p.goto(basis + '/'); await wachtSpel(p);
  await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await p.evaluate(() => {
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4] }));
    localStorage.setItem('burcht-banier.profiel', JSON.stringify({ naam: 'King Karel', banier: { vorm: 'punt', kleur1: 'blauw', kleur2: 'goud', teken: 'toren', tekenKleur: 'goud', rand: 'goud' } }));
  });
  await p.click('#account .acc-google');
  await p.waitForFunction(() => window.aldervaleAccount && window.aldervaleAccount.ingelogd(), null, { timeout: 30000 });
  await p.waitForSelector('#titel-profiel', { state: 'visible', timeout: 30000 });
  await p.waitForFunction(() => window.aldervaleVrienden && window.aldervaleVrienden.staat().mij, null, { timeout: 10000 });
  await p.waitForTimeout(2000);
  check('seintje "ik ben er" verstuurd', rpcLog.some((r) => r.naam === 'vriend_ben_er' && r.body.wat === ''), JSON.stringify(rpcLog.map((r) => r.naam)));
  await p.click('#titel-profiel'); await p.click('.winkel-tab[data-tab=vrienden]');
  await p.waitForSelector('#profiel:not([hidden]) .vriend-code');
  await p.waitForFunction(() => document.querySelector('.vriend-code').innerText === 'KAREL2', null, { timeout: 5000 });
  check('eigen vriendcode staat er', true);
  check('lege lijst met uitleg', (await p.evaluate(() => document.querySelector('.vriend-rijen').innerText)).includes('No friends yet'));

  // Zoeken op naam
  await p.fill('.vriend-invoer-rij input', 'bra');
  await p.click('.vriend-invoer-rij button');
  await p.waitForSelector('.vriend-kop');
  await p.waitForFunction(() => !/Searching/.test(document.querySelector('.vriend-rijen').innerText));
  let r = await lijst(p);
  check('zoeken "bra": alleen Sir Brandt (Brammie is niet vindbaar)', r.length === 1 && r[0].code === 'BRANDT' && /Sir Brandt Add friend/.test(r[0].t), JSON.stringify(r));
  await p.screenshot({ path: `${map}/${naam}-zoeken.png` });
  await p.click(`${rij('BRANDT')} button`);
  await p.waitForFunction(() => /Request sent/.test(document.querySelector('.vriend-mij').innerText));
  check('verzoek naar Brandt op de server', vriendschap.some((v) => v.van === IK && v.naar === 'u-brandt' && !v.ok));
  // Zoeken op code vindt ook wie niet vindbaar is
  await p.fill('.vriend-invoer-rij input', 'bramm3');
  await p.click('.vriend-invoer-rij button');
  await p.waitForFunction(() => document.querySelector('.vriend-rij[data-code="BRAMM3"]'));
  check('zoeken op code vindt Brammie', true);
  await p.click('.vriend-kop button');
  await p.waitForSelector('.vriend-rij[data-code="BRANDT"]');
  r = await lijst(p);
  check('lijst: Brandt met "Request sent" en Cancel', /Request sent Cancel/.test(r.find((x) => x.code === 'BRANDT').t), JSON.stringify(r));

  // Inkomend verzoek van Aleid + teller op de knop
  vriendschap.push({ van: 'u-aleid', naar: IK, ok: false });
  await p.evaluate(() => window.aldervaleVrienden.ververs());
  await p.waitForSelector(rij('ALEID7'));
  r = await lijst(p);
  check('inkomend verzoek bovenaan met Accept/Decline', r[0].code === 'ALEID7' && /Wants to be your friend Accept Decline/.test(r[0].t) && r[0].klas.includes('verzoek'), JSON.stringify(r));
  check('teller op de Profile-knop = 1', (await p.evaluate(() => document.querySelector('#titel-profiel .vriend-teller')?.innerText)) === '1');
  await p.screenshot({ path: `${map}/${naam}-verzoek.png` });
  await p.click(`${rij('ALEID7')} .vriend-ja`);
  await p.waitForFunction(() => /Online, in a battle/.test(document.querySelector('.vriend-rij[data-code="ALEID7"]')?.innerText || ''));
  check('na Accept: Aleid is vriend en online in een gevecht', vriendschap.find((v) => v.van === 'u-aleid').ok);
  // Brandt neemt aan: laatst gezien 3 uur geleden
  vriendschap.find((v) => v.naar === 'u-brandt').ok = true;
  await p.evaluate(() => window.aldervaleVrienden.ververs());
  await p.waitForFunction(() => /Last seen 3 h ago/.test(document.querySelector('.vriend-rij[data-code="BRANDT"]')?.innerText || ''));
  check('Brandt: "Last seen 3 h ago" en Invite to duel', /Invite to duel/.test((await lijst(p)).find((x) => x.code === 'BRANDT').t));
  check('Google-naam nergens in beeld', !(await p.evaluate(() => document.body.innerText)).includes('Echte Naam'));
  r = await lijst(p);
  check('elke rij een banier', r.every((x) => x.banier));
  await p.screenshot({ path: `${map}/${naam}-lijst.png` });

  // Privacy-vinkjes
  await p.click('.vriend-zicht >> nth=0');
  await p.click('.vriend-zicht >> nth=1');
  await p.waitForTimeout(300);
  check('online verbergen en niet vindbaar naar de server', SPELERS[IK].verberg === true && SPELERS[IK].vindbaar === false, JSON.stringify(SPELERS[IK]));

  // Verwijderen met twee tikken
  await p.click(`${rij('BRANDT')} .vriend-weg`);
  check('eerste tik: "Tap again", nog vrienden', /Tap again/.test((await lijst(p)).find((x) => x.code === 'BRANDT').t) && !!relatie(IK, 'u-brandt'));
  await p.click(`${rij('BRANDT')} .vriend-weg`);
  await p.waitForFunction(() => !document.querySelector('.vriend-rij[data-code="BRANDT"]'));
  check('tweede tik: Brandt weg', !relatie(IK, 'u-brandt'));

  // Uitnodiging van Aleid in het hoofdmenu
  await p.click('#profiel .winkel-terug');
  uitnodigingen.push({ id: 7, van: 'u-aleid', naar: IK, kamer: 'K7M2P', duel: true });
  await p.evaluate(() => window.aldervaleVrienden.kijkUitnodigingen());
  await p.waitForSelector('#vriend-uitnodiging:not([hidden])', { timeout: 5000 });
  const kaartTekst = await p.evaluate(() => document.querySelector('#vriend-uitnodiging').innerText.replace(/\s+/g, ' '));
  check('uitnodiging: naam, duel, Join', /Lady Aleid challenges you to a duel! Join Not now/.test(kaartTekst), kaartTekst);
  check('teller: 1 (de uitnodiging)', (await p.evaluate(() => document.querySelector('#titel-profiel .vriend-teller')?.innerText)) === '1');
  await p.screenshot({ path: `${map}/${naam}-uitnodiging.png` });
  await p.click('#vriend-uitnodiging .vriend-ja');
  await p.waitForFunction(() => { try { const m = JSON.parse(localStorage.getItem('burcht-banier.modus')); return m && m.online && m.online.kamer === 'K7M2P'; } catch { return false; } }, null, { timeout: 15000 });
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.modus')));
  check('Join: duel als gast in kamer K7M2P met wachtruimte', m.duel === true && m.online.rol === 'gast' && m.online.wacht === true, JSON.stringify(m));
  check('uitnodiging weg op de server', !uitnodigingen.some((u) => u.id === 7));
  await p.context().close();
}

// Zelf uitnodigen
{
  const p = await nieuwePagina();
  await p.goto(basis + '/'); await wachtSpel(p);
  await p.waitForSelector('#account:not([hidden])', { timeout: 10000 });
  await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); });
  await p.click('#account .acc-google');
  await p.waitForFunction(() => window.aldervaleAccount && window.aldervaleAccount.ingelogd(), null, { timeout: 30000 });
  await p.waitForFunction(() => window.aldervaleAccount.syncStatus().status === 'rust', null, { timeout: 30000 }).catch(() => {});
  // Eventuele keuze tussen twee standen: neem de server.
  if (await p.$('#account:not([hidden]) .acc-kaart')) await p.click('#account .acc-kaart >> nth=0');
  await p.waitForSelector('#titel-profiel', { state: 'visible', timeout: 30000 });
  await p.click('#titel-profiel'); await p.click('.winkel-tab[data-tab=vrienden]');
  await p.waitForSelector(rij('ALEID7'), { timeout: 10000 });
  await p.click(`${rij('ALEID7')} .vriend-ja`);
  await p.waitForFunction(() => { try { const m = JSON.parse(localStorage.getItem('burcht-banier.modus')); return m && m.online && m.online.rol === 'host'; } catch { return false; } }, null, { timeout: 15000 });
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.modus')));
  const u = uitnodigingen.find((x) => x.van === IK);
  check('Invite to duel: uitnodiging met dezelfde kamercode als de host-kamer', !!u && u.naar === 'u-aleid' && u.kamer === m.online.kamer && m.duel === true && m.online.wacht === true, JSON.stringify({ u, m }));
  await p.context().close();
}

check('geen JavaScript-fouten', fouten.length === 0, fouten.join(' | '));
await b.close();
srv.close();
console.log(`\n${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
