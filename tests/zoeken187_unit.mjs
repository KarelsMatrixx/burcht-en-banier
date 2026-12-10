// Stap F: eenheidstest van de matchmaking (js/zoeken.js), zonder browser en zonder echte klok.
// Een gedeelde "lobby" in het geheugen bezorgt berichten met een vertraging; soms raakt er een zoek.
import { maakZoeker } from '../js/zoeken.js';
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

function wereld({ verlies = 0, zaad = 7, vertraging = 120 } = {}) {
  let t = 0; let a = zaad >>> 0;
  const toeval = () => { a = (a + 0x6d2b79f5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const rij = []; const zoekers = []; let codes = 0;
  const maak = (id, niveau = 0) => {
    const z = { id, gevonden: null };
    z.z = maakZoeker({ id, niveau, nu: () => t, maakKamer: () => 'K' + (++codes),
      kanaal: { zend: (e, p) => { for (const o of zoekers) if (o !== z && !(verlies && toeval() < verlies)) rij.push({ t: t + vertraging + Math.floor(toeval() * 80), naar: o, e, p: JSON.parse(JSON.stringify(p)) }); } },
      opGevonden: (g) => { z.gevonden = g; } });
    zoekers.push(z); return z;
  };
  const loop = (ms) => {
    const eind = t + ms;
    while (t < eind) {
      t += 50;
      rij.sort((x, y) => x.t - y.t);
      while (rij.length && rij[0].t <= t) { const m = rij.shift(); m.naar.z.opBericht(m.e, m.p); }
      for (const z of zoekers) z.z.tik();
    }
  };
  return { maak, loop, zoekers, tijd: () => t };
}
const paren = (zs) => {
  const fouten = []; const half = []; const gevonden = zs.filter((z) => z.gevonden);
  for (const z of gevonden) {
    const ander = zs.find((o) => o.id === z.gevonden.tegen);
    if (z.gevonden.rol === 'host' && !(ander && ander.gevonden && ander.gevonden.tegen === z.id)) { half.push(z.id); continue; }   // bevestig kwam niet aan: de host ziet in de kamer niemand
    if (!ander || !ander.gevonden || ander.gevonden.tegen !== z.id || ander.gevonden.kamer !== z.gevonden.kamer || ander.gevonden.rol === z.gevonden.rol) fouten.push(z.id);
  }
  return { n: gevonden.length - half.length, fouten, half: half.length };
};

{ // twee spelers
  const w = wereld(); const a = w.maak('aaa'); const b = w.maak('bbb');
  w.loop(5000);
  check('twee: allebei gevonden', a.gevonden && b.gevonden, JSON.stringify([a.gevonden, b.gevonden]));
  check('twee: zelfde kamer, de een host, de ander gast', a.gevonden && b.gevonden && a.gevonden.kamer === b.gevonden.kamer && a.gevonden.rol === 'host' && b.gevonden.rol === 'gast');
}
{ // vijf spelers tegelijk
  const w = wereld({ zaad: 3 }); for (const id of ['e1', 'c2', 'a3', 'd4', 'b5']) w.maak(id);
  w.loop(15000);
  const r = paren(w.zoekers);
  check('vijf: twee paren, een blijft zoeken', r.n === 4, r.n);
  check('vijf: elk paar klopt (wederzijds, zelfde kamer, host en gast)', !r.fouten.length, r.fouten.join());
}
{ // niveau ver uit elkaar: eerst niet, na 30 s wel
  const w = wereld(); const a = w.maak('aaa', 2); const b = w.maak('bbb', 10);
  w.loop(10000);
  check('niveau: na 10 s nog geen koppeling (8 levels verschil)', !a.gevonden && !b.gevonden);
  w.loop(25000);
  check('niveau: na 35 s wel (het bereik groeit)', a.gevonden && b.gevonden && a.gevonden.kamer === b.gevonden.kamer);
}
{ // berichten die zoekraken: nooit een half paar
  let totaal = 0; let slecht = 0; let half = 0;
  for (let zaad = 1; zaad <= 40; zaad++) {
    const w = wereld({ verlies: 0.25, zaad }); for (let i = 0; i < 6; i++) w.maak('p' + ((i * 7 + zaad) % 10) + i);
    w.loop(30000);
    const r = paren(w.zoekers); totaal += r.n; slecht += r.fouten.length; half += r.half;
  }
  check('verlies 25%: geen enkel fout paar (een gast hoort altijd bij een host die hem ook koos)', slecht === 0, slecht);
  check('verlies 25%: hooguit een paar keer een host zonder gast (alle drie de bevestigingen weg)', half <= 3, half);
  check('verlies 25%: toch de meeste spelers gekoppeld', totaal >= 40 * 4, totaal);
}
{ // stop: wie stopt, wordt niet meer gekoppeld
  const w = wereld(); const a = w.maak('aaa'); const b = w.maak('bbb'); b.z.stop();
  w.loop(5000);
  check('stop: niemand gekoppeld met wie stopte', !a.gevonden && !b.gevonden);
}
console.log(`zoeken187_unit: ${ok} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
