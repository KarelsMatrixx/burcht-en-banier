// Bomen, struiken, rotsen en velden. Blad heeft sleutel 'K': de bladkleur van het landschap.
import { THREE, M, HOUT, HOUTD, groep, mesh, draai, zet, maat, doos, cil, kegel, bol, staaf, klomp, toeval, mos } from './basis.js';
import { mens } from './mensen.js';

const SNEEUW = 0xf6f9ff;
const stamK = 0x6b4a2e;
function kroon(zaad, { y = 1.15, r = 0.36, n = 7, wijd = 0.26, hoog = 0.34, plat = 0.9 } = {}) {
  const t = toeval(zaad), g = groep(maat(zet(klomp(r, 'K:0.95', zaad), 0, y, 0), 1, plat, 1)), ks = ['K:0.8', 'K:1', 'K:0.7', 'K:0.9'];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t(); g.add(zet(klomp(r * (0.55 + t() * 0.25), ks[i % 4], zaad + i + 1), Math.cos(a) * wijd * (0.85 + t() * 0.4), y + (t() - 0.55) * hoog, Math.sin(a) * wijd * (0.85 + t() * 0.4))); }
  return g;
}
const stam = (h, r, k = stamK) => cil(r * 0.7, r * 1.15, h, M(k, { ruw: 0.95 }), 0, h / 2, 0, 9);
function tak(l, r, diep, rnd, k) {
  const g = groep(cil(r * 0.62, r, l, M(k, { ruw: 0.95 }), 0, l / 2, 0, 7));
  if (diep > 0) { for (const s of [-1, 1]) g.add(draai(zet(tak(l * 0.72, r * 0.68, diep - 1, rnd, k), 0, l * (0.82 + rnd() * 0.15), 0), 0, rnd() * 6.28, s * (0.5 + rnd() * 0.4))); g.add(draai(zet(tak(l * 0.7, r * 0.66, diep - 1, rnd, k), 0, l, 0), 0, 0, (rnd() - 0.5) * 0.3)); }
  return g;
}
function naald(zaad, { lagen = 4, r = 0.4, h = 1.5, voet = 0.25, scheef = 0, sneeuw = false, licht = 1 } = {}) {
  const g = groep(stam(voet + 0.3, 0.075)), t = toeval(zaad);
  for (let i = 0; i < lagen; i++) {
    const f = 1 - i / lagen * 0.72, y = voet + (h / lagen) * (i + 0.55), k = mesh(new THREE.ConeGeometry(r * f, h / lagen * 1.65, 8), M(`K:${(licht * (0.7 + i * 0.09)).toFixed(2)}`, { vlak: true }), scheef * i * 0.09, y, 0); k.rotation.set(0, t() * 3, -scheef * 0.12); g.add(k);
    if (sneeuw) { const s = mesh(new THREE.ConeGeometry(r * f * 0.74, h / lagen * 1.2, 8), M(SNEEUW, { vlak: true }), 0, y + h / lagen * 0.25, 0); s.rotation.y = k.rotation.y; g.add(s); }
  }
  return g;
}
function hangboom(zaad, knot) {
  const t = toeval(zaad), h = knot ? 0.62 : 0.85, g = groep(stam(h, knot ? 0.15 : 0.11, 0x5e4a34));
  if (knot) { g.add(zet(klomp(0.21, 0x5e4a34, zaad), 0, h, 0)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 0.18 + t() * 0.18; g.add(staaf([Math.cos(a) * 0.08, h, Math.sin(a) * 0.08], [Math.cos(a) * r, h + 0.5 + t() * 0.25, Math.sin(a) * r], 0.02, 0x7d6a42, 0.01), maat(zet(klomp(0.12, i % 2 ? 'K:1' : 'K:0.8', zaad + i), Math.cos(a) * r, h + 0.5 + t() * 0.2, Math.sin(a) * r), 0.8, 1.5, 0.8)); } return g; }
  g.add(zet(klomp(0.42, 'K:0.95', zaad, { plat: 0.65 }), 0, h + 0.42, 0));
  for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, r = 0.36 + t() * 0.1, l = 0.45 + t() * 0.3; g.add(maat(zet(klomp(0.13, ['K:1', 'K:0.8', 'K:0.9'][i % 3], zaad + i), Math.cos(a) * r, h + 0.36 - l * 0.4, Math.sin(a) * r), 0.75, l * 3.4, 0.75)); }
  return g;
}
const struikje = (soort) => {
  const g = groep(), p = [[-0.2, 0.1, 0.05], [0, 0.14, -0.05], [0.19, 0.1, 0.03], [0.05, 0.1, 0.17], [-0.07, 0.17, 0.02]];
  p.forEach(([x, y, z], i) => g.add(zet(klomp(0.14 + (i % 2) * 0.03, soort === 'struikdor' ? [0x9c8a48, 0x877642, 0xb09a5a][i % 3] : ['K:0.85', 'K:1', 'K:0.75'][i % 3], 30 + i), x, y, z)));
  if (soort === 'struikdor') for (const [x, z] of [[-0.12, 0], [0.14, 0.05], [0.02, -0.1]]) g.add(staaf([x, 0.1, z], [x * 1.6, 0.42, z], 0.014, 0x5a4632, 0.006));
  if (soort === 'struiksneeuw') p.forEach(([x, y, z], i) => g.add(maat(zet(klomp(0.13, SNEEUW, 60 + i), x, y + 0.08, z), 1, 0.45, 1)));
  return g;
};
export const BOMEN = {
  loof: [21, 34, 55].map((z) => () => groep(stam(0.95, 0.09), kroon(z, { y: 1.12 }))),
  den: [3, 8].map((z) => () => naald(z, { lagen: 4, r: 0.38, h: 1.5 })),
  spar: [5, 12].map((z) => () => naald(z, { lagen: 6, r: 0.36, h: 1.8, voet: 0.15 })),
  sneeuwden: [4, 9].map((z) => () => naald(z, { lagen: 4, r: 0.4, h: 1.55, sneeuw: true })),
  windden: [1, 1.5].map((s) => () => naald(6, { lagen: 4, r: 0.34, h: 1.25, voet: 0.35, scheef: s })),
  berk: [13, 27].map((z) => () => { const g = groep(cil(0.055, 0.085, 1.1, 0xeeeadc, 0, 0.55, 0, 9)); for (let i = 0; i < 6; i++) g.add(doos(0.12, 0.028, 0.12, 0x2b2620, 0, 0.14 + i * 0.15, 0, 0.005)); g.add(kroon(z, { y: 1.22, r: 0.32, wijd: 0.24, hoog: 0.55 })); return g; }),
  els: [44, 61].map((z) => () => groep(stam(0.85, 0.075), kroon(z, { y: 1.15, r: 0.3, wijd: 0.17, hoog: 0.75, n: 8 }))),
  eik: [17, 72].map((z) => () => groep(stam(0.75, 0.15, 0x54402c), staaf([0, 0.5, 0], [-0.25, 0.85, 0.1], 0.06, 0x54402c, 0.04), staaf([0, 0.5, 0], [0.25, 0.85, -0.1], 0.06, 0x54402c, 0.04), kroon(z, { y: 1.1, r: 0.4, wijd: 0.38, hoog: 0.25, n: 9, plat: 0.8 }))),
  wilg: [19, 38].map((z) => () => hangboom(z, false)), knotwilg: [23, 47].map((z) => () => hangboom(z, true)),
  dor: [5, 14].map((s) => () => tak(0.55, 0.085, 3, toeval(s), 0x6b5236)), kaal: [23, 31].map((s) => () => tak(0.6, 0.08, 3, toeval(s), 0x7a6a56)), dood: [41, 58].map((s) => () => tak(0.6, 0.1, 2, toeval(s), 0x3a3230)),
  struik: [() => struikje('struik')], struikdor: [() => struikje('struikdor')], struiksneeuw: [() => struikje('struiksneeuw')],
};
export function rots({ sneeuw = false, erts = false, v = 0 } = {}) {
  // drie vormen, zodat een veld rotsen geen patroon wordt
  const z = v * 11, [a, b, c] = [[[-0.08, 0.33, -0.04], [0.26, 0.2, 0.1], [-0.22, 0.14, 0.27]], [[0.1, 0.3, 0.02], [-0.26, 0.24, -0.08], [0.02, 0.15, 0.32]], [[-0.02, 0.27, -0.14], [0.2, 0.25, 0.16], [-0.27, 0.19, 0.12]]][v];
  const g = groep(zet(klomp(a[1], 'K:0.95', 3 + z, { ruw: 0.5, plat: 1.05 + v * 0.12 }), a[0], a[1] * 0.62, a[2]), zet(klomp(b[1], 'K:0.85', 8 + z, { ruw: 0.5 }), b[0], b[1] * 0.5, b[2]), zet(klomp(c[1], 'K:1', 14 + z, { ruw: 0.5 }), c[0], c[1] * 0.5, c[2]), zet(klomp(0.09, 'K:0.9', 19 + z), v === 1 ? -0.24 : 0.1, 0.05, 0.33));
  if (sneeuw) g.add(maat(zet(klomp(a[1] * 0.76, SNEEUW, 4 + z, { ruw: 0.4 }), a[0], a[1] * 1.35, a[2]), 1.05, 0.5, 1.05), maat(zet(klomp(b[1] * 0.75, SNEEUW, 7 + z), b[0], b[1] * 1.2, b[2]), 1, 0.45, 1));
  if (!sneeuw && !erts && v !== 2) g.add(mos([-0.34, 0.02, 0.2, 0.08], [0.36, 0.02, 0.25, 0.07]));
  if (erts) [[-0.02, 0.44, 0.1], [0.12, 0.3, 0.2], [-0.2, 0.32, 0.22], [-0.05, 0.16, 0.3], [0.3, 0.24, 0.2], [0.22, 0.4, -0.05]].forEach(([x, y, z], i) => g.add(zet(klomp(0.065, i % 3 === 2 ? 0x5fb09a : 0xe8813a, 20 + i), x, y, z)));
  return g;
}
export function graf(v) {
  const g = groep(), s = 0x9a978f, R = [[['steen', -0.3, -0.05], ['kruis', 0.12, -0.28], ['heuvel', 0.2, 0.25]], [['kruis', -0.25, -0.15], ['steen', 0.28, -0.1], ['hout', -0.05, 0.3]], [['steen', -0.2, -0.25], ['steen', 0.28, 0.08], ['heuvel', -0.25, 0.25]], [['hout', 0.25, -0.2], ['kruis', -0.28, 0.02], ['steen', 0.08, 0.3]]][v];
  for (const [soort, x, z] of R) {
    const p = zet(groep(maat(zet(klomp(0.17, 0x6b5238, x * 90 + 40), 0, 0, 0.12), 0.9, 0.35, 1.4)), x, 0, z);
    if (soort === 'steen') p.add(draai(zet(groep(doos(0.22, 0.22, 0.07, s, 0, 0.11, 0), draai(cil(0.11, 0.11, 0.07, s, 0, 0.22, 0, 18), Math.PI / 2), doos(0.1, 0.015, 0.01, 0x55524c, 0, 0.2, 0.04), doos(0.1, 0.015, 0.01, 0x55524c, 0, 0.15, 0.04))), -0.08, 0.5, 0.05));
    if (soort === 'kruis') p.add(draai(groep(doos(0.07, 0.42, 0.06, s, 0, 0.21, 0), doos(0.24, 0.07, 0.06, s, 0, 0.3, 0), doos(0.18, 0.07, 0.12, 0x85827a, 0, 0.03, 0)), 0, 0.5, 0));
    if (soort === 'hout') p.add(draai(groep(doos(0.045, 0.34, 0.04, HOUTD, 0, 0.17, 0), doos(0.2, 0.045, 0.04, HOUTD, 0, 0.25, 0)), 0, 0.5, 0.12)); else if (soort === 'heuvel') p.add(cil(0.025, 0.03, 0.09, 0xf2e8c8, 0.1, 0.05, 0.22, 7), kegel(0.018, 0.05, M(0xffc84a, { gloed: 1.2 }), 0.1, 0.12, 0.22, 6));
    g.add(p);
  }
  return g;
}

// ---- level 9: visser op een krukje bij zijn wak, en een zeehond op een schots. op: hoever de hengel of kop omhoog is ----
export function ijsvisser(op = 0) {
  const g = groep(cil(0.2, 0.2, 0.07, 0x7a5230, 0, 0.3, -0.08, 14)); for (const x of [-0.12, 0.12]) for (const z of [-0.2, 0.04]) g.add(staaf([x, 0, z], [x * 0.8, 0.3, z], 0.025, 0x5a3d24));
  g.add(zet(mens({ kleur: 0x6b4a2e, mouw: 0x7a5636, halsdoek: 0xb04a36, hoofd: 'muts', muts: 0xe8e0d0, haar: 0x8a8a8a, baard: 0xb8b4ac, broek: 0x4a3a2c, wapen: null, schaal: 0.92 }, { fase: null, zit: true }), 0, 0.34, -0.06));
  g.add(staaf([0.37, 0.56, 0.12], [0.3, 1.35 + op, 1.2], 0.035, 0x4a3320), staaf([0.3, 1.35 + op, 1.2], [0.3, 0.02, 1.2], 0.012, 0xe8e8e8)); return g;
}
export function zeehond(op = 0) {
  const v = M(0x7d848c, { ruw: 0.5 }), g = groep(maat(bol(0.3, v, 0, 0.24, 0), 1, 0.8, 2), maat(bol(0.2, v, 0, 0.42 + op, 0.55), 1, 0.95, 1.1), maat(bol(0.1, M(0xb4b9be), 0, 0.37 + op, 0.73), 1.1, 0.8, 0.9), bol(0.032, 0x16181a, 0, 0.4 + op, 0.82));
  for (const k of [-1, 1]) g.add(bol(0.03, 0x16181a, k * 0.09, 0.48 + op, 0.72), maat(bol(0.14, v, k * 0.32, 0.08, 0.25), 1.3, 0.3, 0.8), draai(maat(bol(0.15, v, k * 0.1, 0.16, -0.72), 0.7, 0.25, 1.5), 0, -k * 0.4, 0));
  return g;
}
