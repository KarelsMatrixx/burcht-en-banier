// Bomen, struiken, rotsen en velden. Blad heeft sleutel 'K': de bladkleur van het landschap.
import { THREE, M, HOUT, HOUTD, groep, mesh, draai, zet, maat, doos, cil, kegel, bol, staaf, klomp, toeval, mos } from './basis.js';
import { mens } from './mensen.js';

const SNEEUW = 0xf6f9ff;
const stamK = 0x6b4a2e;
const klem1 = (v) => Math.min(1, Math.max(0, v));
// Bladerdek: heel veel losse blaadjes op een of meer bollen. De belichting volgt de bol en niet het blaadje: zo krijgt
// de kroon een zachte, geschilderde overgang van licht naar donker met een levendige rand.
// bollen: [x, y, z, straal, platheid]; o: n per bol, blad (maat), rek (hoe lang het blad is), val (hoe ver het blad hangt), kleur
export function bladerdek(zaad, bollen, { n = 150, blad = 0.085, rek = 1.5, val = 0.35, kleur = 'K', donker = 0.42, licht = 1.06, kern = true } = {}) {
  const t = toeval(zaad + 101), pos = [], nor = [], kl = [], v = (x, y, z) => new THREE.Vector3(x, y, z), ys = bollen.flatMap(([, y, , r]) => [y - r, y + r]), laag = Math.min(...ys), hoog = Math.max(...ys);
  const vast = typeof kleur === 'string' ? null : new THREE.Color(kleur), zon = v(-0.52, 0.74, 0.42).normalize(), g = groep();
  const zet3 = (p, q, nn, c) => { pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); kl.push(c.r, c.g, c.b); };
  const midden = bollen.reduce((m, [x, y, z]) => m.add(v(x, y, z).multiplyScalar(1 / bollen.length)), v(0, 0, 0));
  for (const [bx, by, bz, r, plat = 0.9] of bollen) {
    for (let i = 0; i < n; i++) {
      const u = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + t() * 0.9, w = Math.sqrt(1 - u * u), d = v(Math.cos(a) * w + (t() - 0.5) * 0.18, u + (t() - 0.5) * 0.12, Math.sin(a) * w + (t() - 0.5) * 0.18).normalize(), p = v(bx, by, bz).add(d.clone().multiply(v(r, r * plat, r)).multiplyScalar(0.9 + t() * 0.2));
      const nn = d.clone().multiplyScalar(0.55).add(p.clone().sub(midden).normalize().multiplyScalar(0.6)).normalize();
      // het blad ligt op de bol, met de punt naar buiten en iets omlaag
      const punt = v(d.x + (d.y > 0.7 ? 0.5 : 0), d.y * 0.4 - val * (d.y > 0.7 ? 0.2 : 1), d.z + (d.y > 0.7 ? 0.6 : 0)).add(v(t() - 0.5, t() - 0.5, t() - 0.5).multiplyScalar(0.9)).normalize(), zij = punt.clone().cross(d).normalize(), m = blad * (0.75 + t() * 0.6);
      const L = p.clone().addScaledVector(punt, m * rek), K1 = p.clone().addScaledVector(zij, m * 0.55), K2 = p.clone().addScaledVector(zij, -m * 0.55), A = p.clone().addScaledVector(punt, -m * 0.6);
      const hoogte = (p.y - laag) / (hoog - laag), l = donker + (licht - donker) * klem1(0.42 * hoogte + 0.5 * klem1(nn.dot(zon) * 0.6 + 0.45) + (t() - 0.5) * 0.26);
      const c = vast ? vast.clone().multiplyScalar(l) : new THREE.Color().setRGB(l, l, l, THREE.SRGBColorSpace);
      for (const [p1, p2, p3] of [[A, K1, L], [A, L, K2], [A, L, K1], [A, K2, L]]) { zet3(p1, 0, nn, c); zet3(p2, 0, nn, c); zet3(p3, 0, nn, c); }
    }
    if (kern) { const kk = mesh(new THREE.SphereGeometry(r * 0.88, 14, 10), M(vast ? vast.clone().multiplyScalar(donker).getHex() : `K:${(donker * 1.3).toFixed(2)}`), bx, by, bz); kk.scale.y = plat; g.add(kk); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); if (!vast) mat.userData.key = 1;
  const m = mesh(geo, mat); m.receiveShadow = false; g.add(m); return g;
}
// Een losse kroon: een grote bol met kleinere eromheen.
function kroon(zaad, { y = 1.05, r = 0.34, n = 6, wijd = 0.27, hoog = 0.3, plat = 0.88, ...o } = {}) {
  const t = toeval(zaad), b = [[0, y + 0.05, 0, r, plat]];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t() * 0.8, d = wijd * (0.8 + t() * 0.45); b.push([Math.cos(a) * d, y + (t() - 0.6) * hoog, Math.sin(a) * d, r * (0.5 + t() * 0.25), plat]); }
  return bladerdek(zaad, b, { n: 125, ...o });
}
// Stam met wortels die in de grond grijpen; takken lopen de kroon in.
function stam(h, r, k = stamK, { wortels = 4, bocht = 0, takken = true } = {}) {
  const g = groep(staaf([0, 0, 0], [bocht * 0.5, h * 0.5, 0], r * 1.15, M(k, { ruw: 0.95 }), r * 0.85, 8), staaf([bocht * 0.5, h * 0.48, 0], [bocht, h, 0], r * 0.86, M(k, { ruw: 0.95 }), r * 0.62, 8));
  for (let i = 0; i < wortels; i++) { const a = i / wortels * 6.283 + 0.5; g.add(staaf([0, r * 1.5, 0], [Math.cos(a) * r * 1.9, 0.0, Math.sin(a) * r * 1.9], r * 0.55, M(k, { ruw: 0.95 }), r * 0.2, 6)); }
  if (takken) for (const a of [0.6, 2.7, 4.6]) g.add(staaf([bocht * 0.8, h * 0.72, 0], [bocht + Math.cos(a) * 0.2, h * 1.12, Math.sin(a) * 0.2], r * 0.4, M(k, { ruw: 0.95 }), r * 0.2, 6));
  return g;
}
function tak(l, r, diep, rnd, k) {
  const g = groep(cil(r * 0.62, r, l, M(k, { ruw: 0.95 }), 0, l / 2, 0, 7));
  if (diep > 0) { for (const s of [-1, 1]) g.add(draai(zet(tak(l * 0.72, r * 0.68, diep - 1, rnd, k), 0, l * (0.82 + rnd() * 0.15), 0), 0, rnd() * 6.28, s * (0.5 + rnd() * 0.4))); g.add(draai(zet(tak(l * 0.7, r * 0.66, diep - 1, rnd, k), 0, l, 0), 0, 0, (rnd() - 0.5) * 0.3)); }
  return g;
}
// Naaldboom: kransen van hangende takken, elk met een lichte bovenkant en een donkere punt eronder.
function naald(zaad, { lagen = 6, r = 0.42, h = 1.6, voet = 0.22, scheef = 0, sneeuw = false, licht = 1 } = {}) {
  const t = toeval(zaad + 5), g = groep(stam(voet + 0.35, 0.075, 0x5e4430, { takken: false })), pos = [[], []], nor = [[], []], kl = [[], []], v = (x, y, z) => new THREE.Vector3(x, y, z), zon = v(-0.62, 0.5, 0.5).normalize();
  const vlak = (i, a, b, c, n, l) => { for (const p of [a, b, c, a, c, b]) { pos[i].push(p.x, p.y, p.z); nor[i].push(n.x, n.y, n.z); const q = new THREE.Color().setRGB(l, l, l * (i ? 1.03 : 1), THREE.SRGBColorSpace); kl[i].push(q.r, q.g, q.b); } };
  for (let q = 0; q < lagen; q++) {
    const f = q / (lagen - 1), rr = r * (1 - f * 0.8) * (0.94 + t() * 0.12), y = voet + (h - voet - 0.12) * f, dik = (h / lagen) * 1.45, n = Math.round(15 - f * 7), dx = scheef * f * 0.34, draaiing = t() * 6;
    const k = mesh(new THREE.ConeGeometry(rr * 0.78, dik * 0.95, 12), M('K:0.4'), dx, y + dik * 0.42, 0); g.add(k);
    for (let i = 0; i < n; i++) {
      const a = draaiing + i / n * 6.283 + (t() - 0.5) * 0.2, d = v(Math.cos(a), 0, Math.sin(a)), z = v(-Math.sin(a), 0, Math.cos(a)), R = rr * (0.86 + t() * 0.28) * (1 + scheef * 0.22 * d.x), b = rr * 0.3 + 0.03;
      const top = v(dx + d.x * 0.02, y + dik * 0.95, d.z * 0.02), mid = v(dx + d.x * R * 0.62, y + dik * 0.3, d.z * R * 0.62), punt = v(dx + d.x * R, y - dik * 0.06 + t() * 0.03, d.z * R), nn = d.clone().multiplyScalar(0.75).add(v(0, 0.65, 0)).normalize();
      const l = licht * (0.36 + 0.68 * klem1(nn.dot(zon) * 0.85 + 0.3) + f * 0.12 + (t() - 0.5) * 0.12), A = mid.clone().addScaledVector(z, b), B = mid.clone().addScaledVector(z, -b);
      vlak(0, top, A, B, nn, l); vlak(0, A, punt, B, nn, l * 0.86);
      // kleine zijpuntjes maken de rand gekarteld
      vlak(0, A, A.clone().addScaledVector(d, R * 0.26).addScaledVector(z, b * 0.3).add(v(0, -dik * 0.2, 0)), mid, nn, l * 0.78); vlak(0, B, B.clone().addScaledVector(d, R * 0.26).addScaledVector(z, -b * 0.3).add(v(0, -dik * 0.2, 0)), mid, nn, l * 0.8);
      if (sneeuw && t() > 0.12) { const op = v(0, 0.022, 0), s = 0.5 + t() * 0.32, C = mid.clone().addScaledVector(z, b * s).add(op), D = mid.clone().addScaledVector(z, -b * s).add(op), T = top.clone().add(op), P = mid.clone().lerp(punt, s * 0.75).add(op), ls = 0.88 + t() * 0.12; vlak(1, T, C, D, nn, ls); vlak(1, C, P, D, nn, ls); }
    }
  }
  pos.forEach((p, i) => { if (!p.length) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor[i], 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(kl[i], 3)); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); if (!i) mat.userData.key = 1; const m = mesh(geo, mat); m.receiveShadow = false; g.add(m); });
  if (sneeuw) g.add(maat(zet(klomp(0.26, SNEEUW, zaad), 0, 0, 0.02), 1.1, 0.22, 1));
  return g;
}
function hangboom(zaad, knot) {
  const t = toeval(zaad), h = knot ? 0.62 : 0.8, k = 0x5e4a34, g = groep(stam(h, knot ? 0.14 : 0.11, k, { bocht: knot ? 0.03 : 0.07 }));
  if (knot) { g.add(zet(klomp(0.2, k, zaad), 0, h, 0)); const b = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, r = 0.16 + t() * 0.2, y = h + 0.42 + t() * 0.3; g.add(staaf([Math.cos(a) * 0.08, h, Math.sin(a) * 0.08], [Math.cos(a) * r, y, Math.sin(a) * r], 0.02, 0x7d6a42, 0.01)); b.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.12, 1.5]); } g.add(bladerdek(zaad, b, { n: 34, blad: 0.06, rek: 2, val: -0.5, kern: false, donker: 0.55 })); return g; }
  g.add(bladerdek(zaad, [[0, h + 0.38, 0, 0.36, 0.66], [0.2, h + 0.34, 0.1, 0.24, 0.7], [-0.2, h + 0.36, -0.05, 0.25, 0.7]], { n: 110 }));
  // slierten blad tot vlak boven de grond
  const b = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, r = 0.36 + t() * 0.13, l = 0.42 + t() * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r; for (let j = 0; j < 4; j++) b.push([x * (1 + j * 0.05), h + 0.36 - l * j / 3.2, z * (1 + j * 0.05), 0.075 - j * 0.008, 1.6]); }
  g.add(bladerdek(zaad + 3, b, { n: 14, blad: 0.05, rek: 2.4, val: 1.6, kern: false, donker: 0.42, licht: 1 })); return g;
}
const struikje = (soort, zaad = 30) => {
  const g = groep(), t = toeval(zaad), p = [[-0.2, 0.11, 0.05, 0.15], [0, 0.17, -0.05, 0.19], [0.2, 0.1, 0.03, 0.14], [0.05, 0.1, 0.17, 0.14], [-0.09, 0.1, 0.16, 0.12]].map(([x, y, z, r]) => [x * (0.85 + t() * 0.35), y, z, r * (0.9 + t() * 0.25), 0.85]);
  if (soort === 'struikdor') { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; g.add(staaf([0, 0, 0], [Math.cos(a) * (0.16 + t() * 0.14), 0.24 + t() * 0.18, Math.sin(a) * (0.16 + t() * 0.14)], 0.014, 0x5a4632, 0.005)); } g.add(bladerdek(zaad, p, { n: 26, blad: 0.055, kleur: 0xb09a5a, kern: false, donker: 0.6 })); return g; }
  g.add(bladerdek(zaad, p, { n: 60, blad: 0.065 }));
  if (soort === 'struiksneeuw') p.forEach(([x, y, z, r], i) => g.add(maat(zet(klomp(r * 0.85, SNEEUW, 60 + i, { ruw: 0.2 }), x, y + r * 0.55, z), 1, 0.42, 1)));
  else if (zaad % 2) for (let i = 0; i < 7; i++) { const a = t() * 6.283, r = 0.2 + t() * 0.08; g.add(bol(0.022, 0xd8483a, Math.cos(a) * r, 0.14 + t() * 0.14, Math.sin(a) * r)); }
  return g;
};
const m3 = (lijst, maak) => lijst.map(([z, s]) => () => maat(maak(z), s));
export const BOMEN = {
  loof: m3([[21, 1], [34, 0.9], [55, 1.1], [71, 0.96]], (z) => groep(stam(0.86, 0.085, stamK, { bocht: (z % 3 - 1) * 0.05 }), kroon(z, { y: 1.08 }))),
  den: m3([[3, 1], [8, 0.86], [15, 1.12]], (z) => naald(z)),
  spar: m3([[5, 1], [12, 0.88], [18, 1.08]], (z) => naald(z, { lagen: 8, r: 0.38, h: 1.95, voet: 0.14 })),
  sneeuwden: m3([[4, 1], [9, 0.85], [16, 1.12]], (z) => naald(z, { sneeuw: true })),
  windden: m3([[6, 1], [11, 0.88]], (z) => naald(z, { lagen: 5, r: 0.38, h: 1.4, voet: 0.34, scheef: z === 6 ? 1 : 1.5 })),
  berk: m3([[13, 1], [27, 0.9], [36, 1.08]], (z) => { const g = groep(staaf([0, 0, 0], [0.05, 1.15, 0], 0.075, 0xf0ece0, 0.045, 9)); for (let i = 0; i < 7; i++) g.add(doos(0.05 + (i * 7 % 5) * 0.012, 0.02, 0.1, 0x2b2620, 0.01 + i * 0.006 + (i % 2 ? 0.02 : -0.02), 0.12 + i * 0.12, 0.012, 0.005)); for (const a of [0.5, 2.6, 4.4]) g.add(staaf([0.03, 0.75, 0], [Math.cos(a) * 0.2, 1.1, Math.sin(a) * 0.2], 0.022, 0xe4dfd2, 0.012, 6)); g.add(kroon(z, { y: 1.2, r: 0.28, wijd: 0.22, hoog: 0.55, n: 7, blad: 0.065, donker: 0.52 })); return g; }),
  els: m3([[44, 1], [61, 0.9]], (z) => groep(stam(0.8, 0.075), kroon(z, { y: 1.1, r: 0.28, wijd: 0.17, hoog: 0.72, n: 8 }))),
  eik: m3([[17, 1], [72, 1.1]], (z) => groep(stam(0.7, 0.14, 0x54402c, { wortels: 5 }), staaf([0, 0.45, 0], [-0.27, 0.85, 0.1], 0.06, 0x54402c, 0.04), staaf([0, 0.45, 0], [0.27, 0.85, -0.1], 0.06, 0x54402c, 0.04), kroon(z, { y: 1.02, r: 0.38, wijd: 0.4, hoog: 0.24, n: 9, plat: 0.8 }))),
  wilg: m3([[19, 1], [38, 0.92]], (z) => hangboom(z, false)), knotwilg: m3([[23, 1], [47, 0.92]], (z) => hangboom(z, true)),
  dor: m3([[5, 1], [14, 0.9]], (s) => groep(tak(0.52, 0.085, 4, toeval(s), 0x6b5236), stam(0.2, 0.085, 0x6b5236, { takken: false }))), kaal: m3([[23, 1], [31, 0.9]], (s) => groep(tak(0.55, 0.08, 4, toeval(s), 0x7a6a56), stam(0.2, 0.08, 0x7a6a56, { takken: false }))), dood: m3([[41, 1], [58, 0.9]], (s) => groep(tak(0.56, 0.1, 3, toeval(s), 0x3a3230), stam(0.2, 0.1, 0x3a3230, { takken: false }))),
  struik: [30, 47].map((z) => () => struikje('struik', z)), struikdor: [30, 52].map((z) => () => struikje('struikdor', z)), struiksneeuw: [() => struikje('struiksneeuw')],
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

// ---- klein spul op de grond (js/landschap.js strooit het): pollen gras, bloemen, keien, varens, riet, takken ----
// Sprieten in een waaier. K = kleur van het gras; de voet is donker, de punt licht.
function sprieten(zaad, n, { h = 0.17, wijd = 0.1, breed = 0.022, kleur = 'K', plooi = 0.5, voet = 0.5 } = {}) {
  const t = toeval(zaad + 11), pos = [], nor = [], kl = [], c0 = typeof kleur === 'string' ? null : new THREE.Color(kleur), c = (l) => (c0 ? c0.clone().multiplyScalar(l) : new THREE.Color().setRGB(l, l, l, THREE.SRGBColorSpace));
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + t(), d = wijd * Math.sqrt(t()), x = Math.cos(a) * d, z = Math.sin(a) * d, hh = h * (0.6 + t() * 0.6), uit = plooi * hh * (0.3 + d / wijd), ex = Math.cos(a) * uit, ez = Math.sin(a) * uit, b = breed * (0.8 + t() * 0.5), l = 0.82 + t() * 0.26;
    // breedte dwars op de kijkrichting, zodat elke spriet te zien is
    const A = [x - b, 0, z + b, voet], B = [x + b, 0, z - b, voet], C = [x + ex * 0.4 - b * 0.8, hh * 0.6, z + ez * 0.4 + b * 0.8, 0.8], D = [x + ex * 0.4 + b * 0.8, hh * 0.6, z + ez * 0.4 - b * 0.8, 0.8], E = [x + ex, hh, z + ez, 1.05];
    for (const dr of [[A, B, C], [B, D, C], [C, D, E]]) for (const q of [...dr, dr[0], dr[2], dr[1]]) { pos.push(q[0], q[1], q[2]); nor.push(-0.3, 0.9, 0.3); const k = c(Math.min(1.1, q[3] * l)); kl.push(k.r, k.g, k.b); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); if (!c0) mat.userData.key = 1; const m = mesh(geo, mat); m.receiveShadow = false; return m;
}
const bloem = (x, y, z, r, k) => { const g = groep(bol(r * 0.45, 0xf0c040, 0, r * 0.25, 0)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add(maat(bol(r * 0.5, k, Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62), 1, 0.5, 1)); } return zet(g, x, y, z); };
export const KLEIN = {
  gras: [1, 2, 3, 4, 5].map((z) => () => sprieten(z, 7 + z * 2, { h: 0.11 + (z % 3) * 0.035, wijd: 0.05 + z * 0.013 })),
  bloem: [1, 2, 3].map((z) => () => { const t = toeval(z + 60), g = groep(sprieten(z + 20, 8, { h: 0.1, wijd: 0.08, kleur: 0x6f9a3e })); for (let i = 0; i < 2 + z; i++) { const a = t() * 6.283, d = 0.05 + t() * 0.1, x = Math.cos(a) * d, y = 0.1 + t() * 0.07, q = Math.sin(a) * d; g.add(staaf([x, 0, q], [x, y, q], 0.008, 0x5c8436), bloem(x, y, q, 0.036, M('K'))); } return g; }),
  kei: [1, 2, 3, 4].map((z) => () => { const t = toeval(z + 80), g = groep(); for (let i = 0; i < [1, 2, 3, 1][z - 1]; i++) { const r = [0.075, 0.06, 0.045, 0.11][z - 1] * (1 - i * 0.22); g.add(zet(klomp(r, 'K:0.95', z * 7 + i, { plat: 0.75, ruw: 0.4 }), i * 0.1 - 0.04 + t() * 0.03, r * 0.3, (i % 2) * 0.1 - 0.04)); } return g; }),
  varen: [1, 2].map((z) => () => groep(sprieten(z + 40, 15, { h: 0.17, wijd: 0.07, breed: 0.034, plooi: 1.15, voet: 0.42 }))),
  riet: [1, 2, 3].map((z) => () => { const t = toeval(z + 50), g = groep(sprieten(z + 50, 14, { h: 0.42, wijd: 0.1, breed: 0.016, plooi: 0.22, kleur: 0x7f9444 })); for (let i = 0; i < 3; i++) { const x = (t() - 0.5) * 0.16, q = (t() - 0.5) * 0.16, h = 0.36 + t() * 0.14; g.add(staaf([x, 0, q], [x * 1.3, h, q * 1.3], 0.008, 0x8a9a50), cil(0.02, 0.02, 0.09, 0x6b4526, x * 1.3, h + 0.03, q * 1.3, 8)); } return g; }),
  tak: [1, 2].map((z) => () => groep(staaf([-0.13, 0.025, 0.05], [0.13, 0.03, -0.04], 0.022, 0x6b5236, 0.012, 6), staaf([0.02, 0.03, 0], [0.07 * (z === 1 ? 1 : -1), 0.07, 0.1], 0.012, 0x6b5236, 0.006, 6))),
  hei: [1, 2, 3].map((z) => () => { const t = toeval(z + 90), g = groep(sprieten(z + 70, 16, { h: 0.13, wijd: 0.1, kleur: 0x6d7a48 })); for (let i = 0; i < 22; i++) { const a = t() * 6.283, d = Math.sqrt(t()) * 0.12; g.add(maat(bol(0.014, M('K'), Math.cos(a) * d * 1.2, 0.07 + t() * 0.09, Math.sin(a) * d * 1.2), 1, 1.9, 1)); } return g; }),
  // Een tegel tarwe: vier rijen halmen op een ruggetje aarde, aansluitend op de tegel ernaast.
  akker: [1, 2, 3].map((z) => () => { const t = toeval(z + 120), g = groep(); for (let r = 0; r < 4; r++) { const q = -0.375 + r * 0.25; g.add(maat(zet(doos(1, 0.05, 0.13, 0x9a7238, 0, 0, 0, 0.02), 0, 0.005, q), 1, 1, 1)); for (let i = 0; i < 9; i++) g.add(zet(sprieten(z * 40 + r * 9 + i, 6, { h: 0.17 + t() * 0.05, wijd: 0.045, breed: 0.017, plooi: 0.4, kleur: (i + r + z) % 3 ? 0xf0c552 : 0xdca83c, voet: 0.62 }), -0.45 + i * 0.112 + (t() - 0.5) * 0.04, 0.03, q + (t() - 0.5) * 0.03)); } return g; }),
};
