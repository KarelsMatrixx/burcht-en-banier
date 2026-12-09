// 0.171.0: lockstepproef. Hetzelfde potje (Standard, zelfde kaart en tegenstander) twee keer 10 minuten
// rekenen, in twee losse pagina's. Gelijk = de spelkern is herhaalbaar. Telt ook Math.random en de klok in de spelstap.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8171'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const STAPPEN = Number(process.argv[2]) || 6000;
const tegen = process.argv[3] || 'mechteld';
async function speel() {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p); await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8171/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate((tegen) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: tegen }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, tegen);
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return p.evaluate((n) => {
    const s = window.spel;
    // De echte spellus moet stilstaan: we rekenen zelf. Daarom pauzeren we via het menu-vlag niet, maar tellen
    // alleen in onze eigen stappen. Math.random en de klok tellen tijdens onze stappen.
    const echtR = Math.random, echtP = performance.now.bind(performance), echtD = Date.now;
    let r = 0, k = 0; const waar = new Map();
    const noteer = (soort) => { const st = (new Error().stack || '').split('\n')[3] || ''; const sleutel = soort + ' ' + st.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+/, '').slice(0, 90); waar.set(sleutel, (waar.get(sleutel) || 0) + 1); };
    const hash = () => {
      let h = 2166136261;
      const meng = (v) => { const t = String(v); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } };
      for (const e of s.eenheden.lijst) { meng(Math.round(e.x * 1e4)); meng(Math.round(e.y * 1e4)); meng(e.leven); meng(e.dood ? 1 : 0); }
      for (const v of s.kaart.object) meng(v);
      meng(JSON.stringify(s.economie.voorraad));
      return { h: (h >>> 0).toString(16), eenheden: s.eenheden.lijst.length, levend: s.eenheden.lijst.filter((e) => !e.dood).length, roodAanvallen: s.strijd.stand().heer.aanvallen, uitslag: s.strijd.uitslag() || null };
    };
    Math.random = () => { r++; noteer('random'); return echtR(); };
    performance.now = () => { k++; noteer('klok'); return echtP(); };
    Date.now = () => { k++; noteer('klok'); return echtD(); };
    // Jouw kant: een leger bij je burcht, en elke 100 s nog wat (altijd op dezelfde stap: dat zijn de "bevelen").
    const B = s.kaart.breedte; let burcht = -1;
    for (let i = 0; i < s.kaart.object.length; i++) if (s.kaart.object[i] === 8) { burcht = i; break; }
    const versterk = () => { s.leger.geef('ridder', burcht + 4 * B, 8); s.leger.geef('boogschutter', burcht + 4 * B + 2, 6); s.leger.geef('zwaardvechter', burcht + 3 * B - 3, 4); };
    const tussen = [];
    try { for (let i = 0; i < n; i++) { if (i % 1000 === 0) versterk(); s.stapVoorTest(1); if (i % 1000 === 999) tussen.push(hash().h); } }
    finally { Math.random = echtR; performance.now = echtP; Date.now = echtD; }
    return { ...hash(), tussen, random: r, klok: k, waar: [...waar.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12) };
  }, STAPPEN).then((u) => { u.fouten = fouten; return u; });
}
const a = await speel();
const c = await speel();
console.log('A', JSON.stringify({ h: a.h, eenheden: a.eenheden, levend: a.levend, aanvallen: a.roodAanvallen, uitslag: a.uitslag, tussen: a.tussen }));
console.log('B', JSON.stringify({ h: c.h, eenheden: c.eenheden, levend: c.levend, aanvallen: c.roodAanvallen, uitslag: c.uitslag, tussen: c.tussen }));
console.log('Math.random in de spelstap:', a.random, ' klok:', a.klok);
for (const [w, n] of a.waar) console.log('  ', n, w);
check('er gebeurt iets (rood valt aan)', a.roodAanvallen > 0, a.roodAanvallen);
check('zelfde eindtoestand in beide pagina\'s', a.h === c.h, `${a.h} vs ${c.h}`);
check('geen Math.random in de spelstap', a.random === 0, a.random);
check('geen fouten', !a.fouten.length && !c.fouten.length, [...a.fouten, ...c.fouten].join(' | '));
console.log(`lockstep171: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
