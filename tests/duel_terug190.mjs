// 0.186.0: doorspelen na wegvallen in een online duel.
// 1) De gast sluit de app: de host rekent alleen verder (solo). De gast opent opnieuw: hij haalt in met het logboek en speelt mee.
// 2) De telefoon van de gast slaapt (rekent niet): de host gaat solo; de gast wordt wakker, laadt opnieuw en haalt in.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8209'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

async function pagina(rol, kamer, poort, ctx = null) {
  const context = ctx || await b.newContext({ viewport: { width: 844, height: 390 } }); const p = await context.newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; globalThis.alleenTestSoloNa = 5000; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8209/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', duel: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten, context };
}

// Rekent tot stap n of tot er niets meer gebeurt; geeft de stand terug.
async function tot(p, n, max = 6000) {
  return p.evaluate(async ({ n, max }) => { const s = window.spel; let wacht = 0;
    for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
    while (s.bevelen.stap() < n && !(s.netwerk.fout && s.netwerk.fout()) && wacht < max) { const i = s.bevelen.stap(); s.stapVoorTest(1); if (s.bevelen.stap() === i) { wacht++; await new Promise((r) => setTimeout(r, 2)); } else { wacht = 0; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); } }
    return { stap: s.bevelen.stap(), h: s.vingerafdruk(), solo: s.netwerk.sessie.isSolo(), pauze: s.netwerk.sessie.isPauze(), klaar: s.netwerk.sessie.isKlaar(), fout: s.netwerk.fout() && s.netwerk.fout().titel,
      gast: s.bond.leger.soldaten().filter((e) => !e.dood).length, host: s.legerS.soldaten().filter((e) => !e.dood).length, log: s.ui.logboek().map((m) => m.tekst).slice(-6) }; }, { n, max });
}
const registreer = (p) => p.evaluate(() => { const s = window.spel;
  s.bevelen.registreer('proefLeger', (bv) => { const s = window.spel; const l = bv.eigenaar === 1 ? s.legerS : s.bond.leger; const st = s.kaart.start[bv.eigenaar === 1 ? 0 : 1]; for (let i = 0; i < 5; i++) l.geef('ridder', st.y * s.kaart.breedte + st.x + 3, 3); return true; }); });
const geef = (p) => p.evaluate(() => window.spel.bevelen.voer({ soort: 'proefLeger' }));
const wachtOp = async (p, f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await p.evaluate(f).catch(() => null); if (r) return r; await new Promise((x) => setTimeout(x, 200)); } return null; };

const relay = await startRelay({ poort: 8210 });
let A = await pagina('host', 'TERUG', 8210); let G = await pagina('gast', 'TERUG', 8210);
await Promise.all([registreer(A.p), registreer(G.p)]);
await Promise.all([tot(A.p, 10), tot(G.p, 10)]);
await geef(A.p); await geef(G.p);
const [a1, g1] = await Promise.all([tot(A.p, 120), tot(G.p, 120)]);
check('start: gelijk, beide legers', a1.h === g1.h && a1.gast >= 5 && a1.host >= 5, JSON.stringify([a1, g1]));

// --- 1. de gast sluit de app ---
const gctx = G.context; await G.p.close();
const a2 = await tot(A.p, 260);
check('host rekent alleen verder na wegvallen', a2.solo && a2.stap >= 260, JSON.stringify(a2));
check('host hoort dat de gast weg is', a2.log.some((t) => /lost the connection/.test(t)), JSON.stringify(a2.log));
// De gast opent de app opnieuw (zelfde opslag: het potje staat nog in de modus).
const G2 = { p: await gctx.newPage(), fouten: [] }; G2.p.on('pageerror', (e) => G2.fouten.push(String(e)));
await autoVerder(G2.p);
await G2.p.addInitScript(() => { globalThis.alleenTestStappen = true; globalThis.alleenTestSoloNa = 5000; });
await G2.p.goto('http://localhost:8209/'); await G2.p.waitForFunction(() => window.spel && window.spel.strijd && window.spel.netwerk, null, { timeout: 60000 });
await registreer(G2.p);
// De host blijft stappen proberen (hij staat stil tot de gast is ingehaald).
const hostDoor = tot(A.p, 400, 20000);
const terug = await wachtOp(G2.p, () => window.spel.netwerk.sessie.isKlaar() && !window.spel.netwerk.sessie.haaltIn() ? window.spel.bevelen.stap() : null);
check('gast haalt in tot waar de host was', terug !== null && terug >= 260, String(terug));
const doel3 = Math.max(terug || 0, 400) + 60;   // de host rekende alleen door terwijl de gast laadde (in het echt ook zo)
const [a3, g3] = await Promise.all([hostDoor.then(() => tot(A.p, doel3, 20000)), tot(G2.p, doel3, 20000)]);
check('na inhalen: weer samen en gelijk', a3.stap === doel3 && g3.stap === doel3 && a3.h === g3.h && !a3.solo && !a3.fout && !g3.fout, JSON.stringify([a3, g3]));
check('host hoort dat de gast terug is', a3.log.some((t) => /back in the battle/.test(t)), JSON.stringify(a3.log));
check('de soldaten van de gast zijn er nog', g3.gast >= 5, JSON.stringify(g3));
await geef(G2.p);
const [a4, g4] = await Promise.all([tot(A.p, doel3 + 100), tot(G2.p, doel3 + 100)]);
check('bevelen werken weer aan beide kanten', a4.h === g4.h && a4.gast >= g3.gast + 3, JSON.stringify([a4.gast, g3.gast, a4.h, g4.h]));

// --- 2. de telefoon van de gast slaapt (rekent niet), de host gaat solo ---
const a5 = await tot(A.p, doel3 + 300);
check('slapende gast: host gaat solo', a5.solo && a5.stap >= doel3 + 300, JSON.stringify(a5));
// De gast wordt wakker en rekent weer: hij merkt dat hij achterloopt, laadt opnieuw en haalt in.
const wakker = G2.p.evaluate(async () => { const s = window.spel; for (let i = 0; i < 200; i++) { s.stapVoorTest(1); await new Promise((r) => setTimeout(r, 20)); } }).catch(() => 'herladen');
const hostDoor2 = tot(A.p, doel3 + 450, 30000);
await wakker;
await G2.p.waitForFunction(() => window.spel && window.spel.netwerk, null, { timeout: 60000 }).catch(() => {});
await registreer(G2.p).catch(() => {});
const terug2 = await wachtOp(G2.p, () => window.spel && window.spel.netwerk && window.spel.netwerk.sessie.isKlaar() && !window.spel.netwerk.sessie.haaltIn() && window.spel.bevelen.stap() >= 400 && !window.spel.netwerk.sessie.isSolo() ? window.spel.bevelen.stap() : null);
check('wakker geworden gast laadt opnieuw en haalt in', terug2 !== null, String(terug2));
const doel6 = Math.max(terug2 || 0, doel3 + 450) + 60;
const [a6, g6] = await Promise.all([hostDoor2.then(() => tot(A.p, doel6, 30000)), tot(G2.p, doel6, 30000)]);
check('na de tweede keer: weer gelijk', a6.stap === doel6 && g6.stap === doel6 && a6.h === g6.h && !a6.solo, JSON.stringify([a6, g6]));
check('geen paginafouten', !A.fouten.length && !G2.fouten.length, [...A.fouten, ...G2.fouten].join(' | ').slice(0, 500));
console.log(`duel_terug190: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
