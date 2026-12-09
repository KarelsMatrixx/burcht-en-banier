// 0.182.0: eenheidstest van js/netwerk.js zonder browser: twee sessies met een kanaal in het geheugen.
import { maakOnline, maakKamerCode, kamerCodeOk } from '../js/netwerk.js';
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

// roomcodes
const codes = new Set(Array.from({ length: 200 }, () => maakKamerCode()));
check('roomcode: 5 tekens uit de toegestane set', [...codes].every(kamerCodeOk));
check('roomcode: geen I, O, 0, 1', [...codes].every((c) => !/[IO01]/.test(c)));
check('roomcode: bijna altijd anders', codes.size > 190, codes.size);
check('kamerCodeOk wijst rommel af', !kamerCodeOk('abcde') && !kamerCodeOk('ABCD') && !kamerCodeOk('ABCD0') && !kamerCodeOk(null));

function paar(opties = {}) {
  const kant = {}; const gebeurtenissen = { a: [], b: [] };
  const maakKanaal = (naar) => ({ zend: (e, p) => setTimeout(() => kant[naar].opBericht(e, JSON.parse(JSON.stringify(p))), 0) });
  const A = maakOnline({ kanaal: maakKanaal('b'), rol: 'host', versie: opties.vA ?? '1', hash: () => opties.hA ?? 'x', hashElke: 5, opDesync: (...x) => gebeurtenissen.a.push(['desync', ...x]), opVersie: (v) => gebeurtenissen.a.push(['versie', v]), opKlaar: () => gebeurtenissen.a.push(['klaar']) });
  const B = maakOnline({ kanaal: maakKanaal('a'), rol: 'gast', versie: opties.vB ?? '1', hash: () => opties.hB ?? 'x', hashElke: 5, opDesync: (...x) => gebeurtenissen.b.push(['desync', ...x]), opVersie: (v) => gebeurtenissen.b.push(['versie', v]), opKlaar: () => gebeurtenissen.b.push(['klaar']) });
  kant.a = A; kant.b = B;
  return { A, B, g: gebeurtenissen };
}
const tik = () => new Promise((r) => setTimeout(r, 5));

// handdruk: de host start eerst, de gast later
{
  const { A, B, g } = paar();
  A.start(); await tik();
  check('handdruk: host alleen is nog niet klaar', !A.isKlaar() && !A.stap(0).ok);
  B.start(); await tik();
  check('handdruk: beide klaar na de start van de gast', A.isKlaar() && B.isKlaar() && g.a.some((e) => e[0] === 'klaar') && g.b.some((e) => e[0] === 'klaar'));
  A.sluit(); B.sluit();
}
// verschillende versie
{
  const { A, B, g } = paar({ vA: '1.0', vB: '2.0' });
  A.start(); B.start(); await tik(); await tik();
  check('versie: beide kanten krijgen de melding', g.a.some((e) => e[0] === 'versie' && e[1] === '2.0') && g.b.some((e) => e[0] === 'versie' && e[1] === '1.0'), JSON.stringify(g));
  check('versie: nooit klaar', !A.isKlaar() && !B.isKlaar());
  A.sluit(); B.sluit();
}
// stappen en volgorde: host (eigenaar 1) vóór gast (eigenaar 3), bevelen komen 3 stappen later
{
  const { A, B } = paar();
  A.start(); B.start(); await tik();
  A.plak({ soort: 'x', n: 'a1' }); B.plak({ soort: 'x', n: 'b1' });
  const uitA = [], uitB = [];
  for (let s = 0; s < 8; s++) {
    for (let probeer = 0; probeer < 5; probeer++) {
      const ra = A.stap(s), rb = B.stap(s);
      if (ra.ok && rb.ok) { uitA.push(ra.bevelen.map((b) => `${b.eigenaar}${b.n}`).join()); uitB.push(rb.bevelen.map((b) => `${b.eigenaar}${b.n}`).join()); A.naStap(s); B.naStap(s); break; }
      await tik();
    }
  }
  check('stappen: beide rekenen alle 8 stappen', uitA.length === 8 && uitB.length === 8, `${uitA.length} ${uitB.length}`);
  check('stappen: gelijk en host eerst', JSON.stringify(uitA) === JSON.stringify(uitB) && uitA[3] === '1a1,3b1', JSON.stringify(uitA));
  A.sluit(); B.sluit();
}
// vingerafdruk
{
  const { A, B, g } = paar({ hA: 'aaa', hB: 'bbb' });
  A.start(); B.start(); await tik();
  for (let s = 0; s < 6; s++) { for (let p = 0; p < 5; p++) { const ra = A.stap(s), rb = B.stap(s); if (ra.ok && rb.ok) { A.naStap(s); B.naStap(s); break; } await tik(); } }
  await tik();
  check('vingerafdruk: verschil gemeld op stap 4 (om de 5 stappen)', g.a.some((e) => e[0] === 'desync' && e[1] === 4) && g.b.some((e) => e[0] === 'desync' && e[1] === 4), JSON.stringify(g));
  check('vingerafdruk: daarna geen stappen meer', !A.stap(6).ok && !B.stap(6).ok && A.isKapot());
  A.sluit(); B.sluit();
}
console.log(`netwerk182_unit: ${ok} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
