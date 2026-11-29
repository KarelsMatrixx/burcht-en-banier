// 0.131.0: de rode heer praat in elk level (behalve de proloog en White Dike, waar Rutger al praat via golven.js).
// Zonder browser: verhaal.js met een nep-stand, versneld door het hele level heen.
// node tests/heren131.mjs
import { readFileSync } from 'fs';
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
const { maakVerhaal } = await import('../js/verhaal.js');
const campagne = JSON.parse(readFileSync(new URL('../data/campagne.json', import.meta.url)));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
for (const missie of campagne.levels) {
  if (missie.proloog || missie.id === 8) continue;
  const getoond = [];
  const v = maakVerhaal({ campagne, missie, toon: (b) => getoond.push(b) });
  v.start();
  const s = { golf: 0, vijanden: 0, burcht: 100, burchtMax: 100, rood: 100, roodMax: 100, koning: { leven: 100, levenMax: 100 }, roodKoning: { leven: 100, levenMax: 100 } };
  // 30 minuten spelen: elke 2 minuten een aanval, daarna zakken burchten en koningen
  for (let t = 0; t < 1800; t += 0.5) {
    if (t > 60 && t % 120 === 0) { s.golf++; s.vijanden = 10; }
    if (t > 1200) { const f = Math.max(10, 100 - (t - 1200) / 5); s.burcht = f; s.rood = f; s.roodKoning.leven = f; }
    v.stap(0.5, () => s);
  }
  const heer = getoond.filter((b) => b.naam === missie.heer);
  const inLijst = (missie.berichten || []).filter((b) => b.wie === 'heer');
  check(`level ${missie.id} ${missie.naam}: ${missie.heer} praat ${heer.length} keer`, heer.length >= 6 && heer.length === inLijst.length, `(${inLijst.length} in de lijst)`);
  check(`level ${missie.id}: met zijn eigen portret`, heer.every((b) => b.portret === missie.portret));
  check(`level ${missie.id}: hooguit 40 woorden per zin`, inLijst.every((b) => b.tekst.split(/\s+/).length <= 40));
}
console.log(`\n${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
