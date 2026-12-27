// Muren, torens, poorten en de burcht. 1 tegel = 1 x 1. Hoogtes in spelpixels (h), omgerekend met HP.
// Masker: welke buren aansluiten. 1 = noord (z-), 2 = oost (x+), 4 = zuid (z+), 8 = west (x-).
// Steen heeft sleutel 'K' (kleur van het materiaal), daken en vlaggen 'B' (kleur van de heer).
import { THREE, M, staal, goud, HOUT, HOUTD, IJZER, groep, mesh, draai, zet, maat, doos, cil, kegel, bol, ring, staaf, balk, plaat, boogPlaat, steen, planken, pannen, riet, klomp, vlag, vuur, toeval } from './basis.js';

export const HP = 1 / (45.2548 * Math.cos(Math.PI / 6));   // eenheden per spelpixel hoogte
const RANDEN = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]];
const kubus = (b, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(b, h, d), mat, x, y, z);
const geenMos = 0x858050;
const mosrand = (zaad, r = 0.5) => { const t = toeval(zaad * 31 + 5), g = groep(); for (let i = 0; i < 5; i++) { const kant = i % 2, d = (t() - 0.5) * 0.9; g.add(maat(zet(klomp(0.07 + t() * 0.05, geenMos, zaad + i), kant ? r : d, 0.02, kant ? d : r), 1, 0.5, 1)); } return g; };
const raam = (x, y, z, ry, warm = true, s = 1) => draai(zet(groep(boogPlaat(0.15 * s, 0.3 * s, 0.03, M('K:1'), 0, -0.14 * s, 0), boogPlaat(0.09 * s, 0.23 * s, 0.04, warm ? M(0xffc860, { gloed: 0.9 }) : 0x17120e, 0, -0.11 * s, 0)), x, y, z), 0, ry, 0);
const schiet = (x, y, z, ry) => draai(zet(groep(doos(0.04, 0.22, 0.03, 0x17120e), doos(0.12, 0.04, 0.03, 0x17120e, 0, 0.02, 0)), x, y, z), 0, ry, 0);
function kantelen(H, masker, mat, { r = 0.42, n = 3, b = 0.2, h = 0.2, d = 0.15 } = {}) {
  const g = groep();
  for (const [bit, dx, dz] of RANDEN) { if (masker & bit) continue; for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * 2 * (n > 2 ? 0.98 : 1) * 0.5; g.add(doos(dx ? d : b, h, dx ? b : d, mat, dx ? dx * r : t, H + h / 2 - 0.01, dx ? t : dz * r, 0.025)); } }
  for (const [a, c, x, z] of [[1, 8, -1, -1], [1, 2, 1, -1], [2, 4, 1, 1], [4, 8, -1, 1]]) if (!(masker & a) && !(masker & c)) g.add(doos(d + 0.05, h * 1.12, d + 0.05, mat, x * r, H + h * 0.56 - 0.01, z * r, 0.025));
  return g;
}
const vloer = (H, r = 0.5) => { const t = steen('K:0.95', { rijen: 3, kolommen: 3, speling: 16, zaad: 21 }); return kubus(r * 2, 0.03, r * 2, t, 0, H - 0.005, 0); };
const banden = (hoogtes, r = 0.51) => groep(...hoogtes.map((y) => groep(kubus(r * 2, 0.06, r * 2, M(IJZER, { metaal: 0.4, ruw: 0.5 }), 0, y, 0), ...[-0.3, 0, 0.3].flatMap((t) => [bol(0.02, staal(0xb8bec8), t, y, r), bol(0.02, staal(0xb8bec8), r, y, t)]))));
const kraag = (H, r = 0.5) => { const g = groep(); for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.2; g.add(doos(0.08, 0.12, 0.08, M('K:0.8'), t, H - 0.09, r + 0.02), doos(0.08, 0.12, 0.08, M('K:0.8'), r + 0.02, H - 0.09, t)); } g.add(kubus(r * 2 + 0.1, 0.05, r * 2 + 0.1, M('K:0.97'), 0, H - 0.02, 0)); return g; };
const spitsen = (H, masker, r = 0.42) => { const g = groep(); for (const [bit, dx, dz] of RANDEN) if (!(masker & bit)) for (const t of [-0.17, 0.17]) g.add(kegel(0.035, 0.24, staal(0xa9b0ba), dx ? dx * r : t, H + 0.26, dx ? t : dz * r, 5)); return g; };

export function muur(h, masker, soort) {
  const H = h * HP, zaad = 3 + masker * 7, g = groep();
  if (soort === 'palissade') {
    const hout = planken(0x9a7044, { n: 6, zaad }); g.add(kubus(1, H, 1, hout, 0, H / 2, 0), kubus(1, 0.03, 1, planken(0xb08a58, { n: 5, zaad: zaad + 1 }), 0, H, 0));
    for (const [bit, dx, dz] of RANDEN) { if (masker & bit) continue; for (let i = 0; i < 6; i++) { const t = (i - 2.5) / 6; const hh = H + 0.2 + (i % 2) * 0.04, x = dx ? dx * 0.45 : t, z = dx ? t : dz * 0.45; g.add(cil(0.075, 0.08, hh, 0x8f6538, x, hh / 2, z, 8), kegel(0.075, 0.13, 0xc79a62, x, hh + 0.06, z, 8)); } g.add(doos(dx ? 0.05 : 1, 0.06, dx ? 1 : 0.05, HOUTD, dx * 0.54, H * 0.6, dz * 0.54)); }
    return g;
  }
  g.add(kubus(1, H, 1, steen('K:0.92', { rijen: 4, kolommen: 3, zaad }), 0, H / 2, 0), vloer(H), kantelen(H, masker, M('K:1')));
  if (!(masker & 4) || !(masker & 2)) g.add(mosrand(zaad));
  if (soort === 'versterkt') g.add(banden([H * 0.3, H * 0.72]));
  if (soort === 'spijkers') g.add(spitsen(H, masker));
  return g;
}
export function toren(h) {   // de ronde toren
  const H = h * HP, g = groep(mesh(new THREE.CylinderGeometry(0.44, 0.5, H - 0.2, 24, 1, true), steen('K:0.92', { rijen: 5, kolommen: 4, rx: 2, ry: 1.7, zaad: 11 }), 0, (H - 0.2) / 2, 0), mesh(new THREE.CylinderGeometry(0.56, 0.45, 0.16, 24), M('K:0.82'), 0, H - 0.2, 0), cil(0.56, 0.56, 0.14, steen('K:0.95', { rijen: 1, kolommen: 6, rx: 2 }), 0, H - 0.07, 0, 24), cil(0.5, 0.5, 0.02, steen('K:0.95', { rijen: 4, kolommen: 4, speling: 16 }), 0, H + 0.005, 0, 24));
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2; g.add(draai(doos(0.2, 0.22, 0.12, M('K:1'), Math.sin(a) * 0.5, H + 0.1, Math.cos(a) * 0.5, 0.025), 0, a, 0)); }
  g.add(raam(0.33, H * 0.62, 0.33, Math.PI / 4), schiet(0.12, H * 0.36, 0.47, 0.25), schiet(0.47, H * 0.42, 0.1, 1.35), cil(0.52, 0.54, 0.1, M('K:0.8'), 0, 0.05, 0, 24), mosrand(4, 0.36)); return g;
}
export function wachttoren(h, soort) {
  const H = h * HP;
  if (soort === 'hout') {
    const p = planken(0x94693e, { n: 6 }), g = groep(kubus(0.94, H, 0.94, p, 0, H / 2, 0), kubus(1.06, 0.06, 1.06, planken(0xb08a58, { n: 6 }), 0, H - 0.02, 0));
    for (const [x, z] of [[-0.48, 0.48], [0.48, 0.48], [0.48, -0.48], [-0.48, -0.48]]) g.add(cil(0.06, 0.07, H + 0.3, 0x6e4a2a, x, (H + 0.3) / 2, z, 8));
    for (const y of [H * 0.3, H * 0.68]) g.add(doos(0.96, 0.07, 0.04, HOUTD, 0, y, 0.49), doos(0.04, 0.07, 0.96, HOUTD, 0.49, y, 0));
    g.add(balk([-0.44, H * 0.3, 0.5], [0.44, H * 0.68, 0.5], 0.05, HOUTD), balk([0.5, H * 0.3, 0.44], [0.5, H * 0.68, -0.44], 0.05, HOUTD));
    for (const [, dx, dz] of RANDEN) for (const t of [-0.3, 0, 0.3]) g.add(doos(dx ? 0.06 : 0.2, 0.22, dx ? 0.2 : 0.06, 0xa87b4a, dx ? dx * 0.49 : t, H + 0.11, dx ? t : dz * 0.49)); g.add(schiet(0, H * 0.84, 0.49, 0), schiet(0.49, H * 0.84, 0, Math.PI / 2)); return g;
  }
  const g = groep(kubus(0.96, H, 0.96, steen('K:0.92', { rijen: 6, kolommen: 3, zaad: soort === 'bastion' ? 41 : 17, ry: 1.0 }), 0, H / 2, 0), kubus(1.04, 0.12, 1.04, M('K:0.8'), 0, 0.06, 0), kraag(H, 0.49), vloer(H, 0.5), kantelen(H, 0, M('K:1'), { r: 0.45, h: 0.22 }), raam(0, H * 0.62, 0.48, 0), raam(0.48, H * 0.62, 0, Math.PI / 2), schiet(0.18, H * 0.3, 0.48, 0), schiet(0.48, H * 0.3, 0.18, Math.PI / 2), mosrand(9, 0.51));
  if (soort === 'bastion') g.add(banden([H * 0.18, H * 0.46, H * 0.82], 0.5));
  if (soort === 'uitkijk') { for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) g.add(cil(0.04, 0.04, 0.66, HOUTD, x, H + 0.33, z, 6)); g.add(zet(draai(mesh(new THREE.ConeGeometry(0.86, 0.52, 4), pannen('B:0.95', { rx: 3, ry: 1.2 })), 0, Math.PI / 4, 0), 0, H + 0.9, 0), bol(0.05, goud(), 0, H + 1.18, 0)); }
  return g;
}
export function moordgatentoren(h) {
  const H = h * HP, g = groep(kubus(0.96, H, 0.96, steen('K:0.92', { rijen: 6, kolommen: 3, zaad: 29 }), 0, H / 2, 0), kubus(1.04, 0.12, 1.04, M('K:0.8'), 0, 0.06, 0), kubus(1.2, 0.36, 1.2, planken(0x7d5832, { n: 7 }), 0, H - 0.26, 0), vloer(H, 0.55), kantelen(H, 0, M('K:1'), { r: 0.5, h: 0.2, n: 3, b: 0.22 }), kubus(1.24, 0.05, 1.24, HOUTD, 0, H - 0.07, 0), kubus(1.24, 0.05, 1.24, HOUTD, 0, H - 0.44, 0));
  for (const t of [-0.36, 0, 0.36]) g.add(doos(0.13, 0.13, 0.03, 0x120d09, t, H - 0.25, 0.605), doos(0.03, 0.13, 0.13, 0x120d09, 0.605, H - 0.25, t), balk([t, H - 0.75, 0.48], [t, H - 0.45, 0.6], 0.05, HOUTD), balk([0.48, H - 0.75, t], [0.6, H - 0.45, t], 0.05, HOUTD));
  g.add(schiet(0, H * 0.36, 0.49, 0), schiet(0.49, H * 0.36, 0, Math.PI / 2), mosrand(13, 0.5)); return g;
}
// links = de doorgang zit in het linker vlak (z+), anders in het rechter (x+). op: 0 dicht, 1 open.
export function poort(h, links, op, soort) {
  const H = h * HP, g = groep(kubus(0.98, H, 0.98, steen('K:0.92', { rijen: 5, kolommen: 3, zaad: 23 }), 0, H / 2, 0), kraag(H, 0.49), vloer(H, 0.5), kantelen(H, 0, M('K:1'), { r: 0.45, h: 0.22 }), mosrand(6, 0.5));
  const v = groep(boogPlaat(0.8, 1.06, 0.05, M('K:1'), 0, 0, 0.485), boogPlaat(0.62, 0.95, 0.06, 0x140f0b, 0, 0, 0.485));
  if (op > 0) v.add(doos(0.6, 0.02 + 0.3 * op, 0.02, M(new THREE.Color(0x8a7048).multiplyScalar(0.35 + op * 0.45).getHex()), 0, 0.01 + 0.15 * op, 0.545));
  // het valhek: alleen wat onder de boog zichtbaar is
  const hoog = (x) => 0.64 + Math.sqrt(Math.max(0, 0.31 * 0.31 - x * x)), onder = op * 0.78;
  for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) { const t = hoog(x) - 0.01; if (t - onder > 0.03) v.add(doos(0.034, t - onder, 0.03, 0xa08458, x, (t + onder) / 2, 0.56, 0.005), kegel(0.026, 0.07, 0x7a6340, x, onder - 0.02, 0.56, 4).rotateX(Math.PI)); }
  for (const y of [0.14, 0.34, 0.54, 0.74]) { const yy = y + onder; if (yy < 0.9) { const b = yy < 0.64 ? 0.6 : 2 * Math.sqrt(Math.max(0, 0.0961 - (yy - 0.64) ** 2)); if (b > 0.1) v.add(doos(b, 0.034, 0.03, 0xa08458, 0, yy, 0.555, 0.005)); } }
  v.rotation.y = links ? 0 : Math.PI / 2; g.add(v);
  g.add(links ? raam(0.49, H * 0.55, 0, Math.PI / 2) : raam(0, H * 0.55, 0.49, 0));
  const wapen = plaat([[-0.09, 0.1], [0.09, 0.1], [0.09, -0.02], [0, -0.13], [-0.09, -0.02]], 0.03, M('B')); if (H > 1.25) { const w = groep(zet(wapen, 0, H - 0.26, 0.5)); w.rotation.y = links ? 0 : Math.PI / 2; g.add(w); }
  if (soort) g.add(banden(soort === 'poortgebouw' ? [H * 0.84] : [H * 0.84], 0.505));
  if (soort === 'poortgebouw') { g.add(spitsen(H, 0, 0.45)); g.add(zet(vlag('B', { hoog: 0.75, b: 0.36, h: 0.22 }), -0.42, H, 0.42), zet(vlag('B', { hoog: 0.75, b: 0.36, h: 0.22 }), 0.42, H, -0.42)); }
  return g;
}

// ---- de burcht: 3 x 3 tegels. Hoektorentjes en een donjon met dak; de rest van het dak is plat om op te staan ----
const torentje = (H, x, z, stijl) => {
  const hoog = stijl ? 1.15 : 0.52, r = stijl ? 0.25 : 0.235, g = groep(cil(r, r * 1.04, H + hoog, steen('K:0.97', { rijen: 5, kolommen: 3, rx: 1.4, ry: 2.4, zaad: 31 }), 0, (H + hoog) / 2, 0, 18), cil(r * 1.18, r * 1.0, 0.09, M('K:0.85'), 0, H + hoog - 0.04, 0, 18), kegel(r * 1.42, stijl ? 0.72 : 0.6, M('B:0.92', { ruw: 0.6 }), 0, H + hoog + (stijl ? 0.36 : 0.3), 0, 18), bol(0.035, goud(), 0, H + hoog + (stijl ? 0.74 : 0.62), 0));
  g.add(raam(r * 0.72, H + hoog * 0.45, r * 0.72, Math.PI / 4, true, 0.75)); return zet(g, x, 0, z);
};
export function burcht(h, masker, midden, stijl) {
  const H = h * HP, zaad = 5 + masker * 3, g = groep(kubus(1, H, 1, steen('K:0.95', { rijen: 6, kolommen: 3, zaad, ry: 1 }), 0, H / 2, 0), vloer(H));
  for (const [bit, dx, dz] of RANDEN) if (!(masker & bit)) { g.add(kubus(dx ? 0.06 : 1, 0.16, dx ? 1 : 0.06, M('K:0.78'), dx * 0.51, 0.08, dz * 0.51), kubus(dx ? 0.05 : 1, 0.06, dx ? 1 : 0.05, M('K:1'), dx * 0.51, H - 0.22, dz * 0.51)); }
  g.add(kantelen(H, masker, M('K:1'), { h: 0.22 }));
  if (!(masker & 4)) for (const y of [0.36, 0.7]) g.add(raam(0, H * y, 0.5, 0));
  if (!(masker & 2) && masker !== 13) for (const y of [0.36, 0.7]) g.add(raam(0.5, H * y, 0, Math.PI / 2));
  if (masker === 13) { const p = groep(boogPlaat(0.68, 0.98, 0.07, M('K:1'), 0, 0, 0.49), boogPlaat(0.52, 0.86, 0.09, planken(0x7a5230, { n: 3 }), 0, 0, 0.49), ...[0.25, 0.55].map((y) => doos(0.52, 0.04, 0.03, IJZER, 0, y, 0.59)), bol(0.03, goud(), 0.12, 0.4, 0.6), raam(0, H * 0.74, 0.5, 0)); p.rotation.y = Math.PI / 2; g.add(p); }
  // op de hoeken een torentje, tegen de buitenkant
  const hoek = { 9: [1, 1], 3: [-1, 1], 12: [1, -1], 6: [-1, -1] }[masker]; if (hoek && !midden) g.add(torentje(H, hoek[0] * 0.38, hoek[1] * 0.38, stijl));
  if (midden) {
    const k = stijl ? 1.9 : 0.86, b = stijl ? 0.8 : 0.84;
    g.add(kubus(b, k, b, steen('K:1', { rijen: stijl ? 8 : 4, kolommen: 3, zaad: 37 }), 0, H + k / 2, 0), kubus(b + 0.1, 0.08, b + 0.1, M('K:0.85'), 0, H + k - 0.02, 0));
    for (const y of stijl ? [0.35, 0.72] : [0.5]) g.add(raam(0, H + k * y, b / 2, 0), raam(b / 2, H + k * y, 0, Math.PI / 2));
    const d = stijl ? 1.25 : 0.86; g.add(zet(draai(mesh(new THREE.ConeGeometry((b + 0.2) * 0.707, d, 4), pannen('B:0.95', { rx: 4, ry: 2 })), 0, Math.PI / 4, 0), 0, H + k + d / 2, 0), bol(0.05, goud(), 0, H + k + d, 0));
  }
  return g;
}
export const burchtTop = (h, stijl) => h + ((stijl ? 1.9 + 1.25 : 0.86 + 0.86) / HP);   // spelpixels boven de voet: hier begint de vlaggenmast

// het tentenkamp: een houten podium en de commandotent
export function kampvloer(h) { const H = h * HP; return groep(kubus(1, H, 1, planken(0x8f6d47, { n: 4 }), 0, H / 2, 0), kubus(1, 0.03, 1, planken(0xb08a58, { n: 6, zaad: 5 }), 0, H, 0)); }
export function commandotent() {
  const g = groep(), n = 12, r = 0.92; const wand = 0.7;
  for (let i = 0; i < n; i++) { const k = i % 2 ? 0xf0e6cb : 'B:0.85'; g.add(mesh(new THREE.CylinderGeometry(r, r * 1.05, wand, 1, 1, true, i / n * 6.2832, 6.2832 / n), M(k, { dubbel: true, vlak: true, ruw: 0.95 }), 0, 0.18 + wand / 2, 0), mesh(new THREE.CylinderGeometry(0.06, r * 1.14, 1.0, 1, 1, true, i / n * 6.2832, 6.2832 / n), M(k, { dubbel: true, vlak: true, ruw: 0.95 }), 0, 0.18 + wand + 0.5, 0)); }
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; g.add(draai(zet(plaat([[-0.24, 0], [0.24, 0], [0, -0.2]], 0.02, M('B')), Math.sin(a) * r * 1.09, 0.18 + wand + 0.01, Math.cos(a) * r * 1.09), 0, a, 0)); }
  const a = Math.PI / 4; g.add(draai(zet(groep(plaat([[-0.24, 0], [0.24, 0], [0.12, 0.62], [-0.12, 0.62]], 0.03, 0x241a12), plaat([[-0.4, 0], [-0.24, 0], [-0.12, 0.62]], 0.06, 0xf7efd8), plaat([[0.4, 0], [0.24, 0], [0.12, 0.62]], 0.06, 0xf7efd8)), Math.sin(a) * 0.95, 0.18, Math.cos(a) * 0.95), 0, a, 0));
  g.add(zet(vlag('B', { hoog: 0.85, b: 0.5, h: 0.3, punt: false }), 0, 1.86, 0)); return g;
}

// ---- de witte dijk: losse stukken naar elk van de acht buren; js/stijl.js legt ze op elkaar ----
export const DIJK_RICHTING = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
export function dijkstuk(i, hout) {
  const g = groep(), H = 9 * HP + 0.02;
  if (i === 8) { if (hout) g.add(cil(0.2, 0.3, 0.12, 0x7d6040, 0, 0.06, 0, 12)); else g.add(cil(0.2, 0.36, H, steen(0xe8e4d8, { rijen: 3, kolommen: 4, rx: 2 }), 0, H / 2, 0, 14), cil(0.19, 0.2, 0.03, 0xf6f3ea, 0, H, 0, 14)); return g; }
  const [dx, dz] = DIJK_RICHTING[i], l = Math.hypot(dx, dz) * 0.52, a = Math.atan2(dx, dz), s = groep(); s.rotation.y = a; g.add(s);
  if (hout) {
    s.add(maat(draai(cil(0.22, 0.22, l, 0x7d6040, 0, 0, l / 2, 10), Math.PI / 2), 1, 1, 0.45)); const n = Math.round(l / 0.1);
    for (let k = 0; k <= n; k++) { const h = 0.56 + ((k * 7 + i) % 3) * 0.04; s.add(cil(0.05, 0.055, h, k % 2 ? 0x8a6238 : 0x7a5530, 0, h / 2, k / n * l, 7), kegel(0.05, 0.1, 0xb8905a, 0, h + 0.05, k / n * l, 7)); }
    for (const y of [0.18, 0.42]) s.add(doos(0.14, 0.045, l, 0x4e361e, 0, y, l / 2)); return g;
  }
  const p = plaat([[-0.36, 0], [0.36, 0], [0.2, H], [-0.2, H]], l, steen(0xe8e4d8, { rijen: 3, kolommen: 3, rx: 1.4, ry: 3 })); s.add(p, doos(0.36, 0.035, l, 0xf6f3ea, 0, H, l / 2, 0.01));
  return g;
}
export function dijkpoort(i, hout) {
  const [dx, dz] = DIJK_RICHTING[i], y = hout ? 0 : 9 * HP, g = groep(), k = hout ? planken(0x7a5530, { n: 3 }) : steen(0xeeeadf, { rijen: 4, kolommen: 2 });
  g.add(kubus(0.26, 0.72, 0.26, k, 0, y + 0.36, 0), zet(draai(kegel(0.27, 0.3, M('B'), 0, 0, 0, 4), 0, Math.PI / 4, 0), 0, y + 0.86, 0), zet(vlag('B', { hoog: 0.4, b: 0.24, h: 0.14 }), 0, y + 0.96, 0));
  const d = groep(doos(0.05, 0.44, 0.4, planken(0x8a6038, { n: 4 }), 0, 0.22 + y * 0.3, 0.36), ...[0.12, 0.34].map((h) => doos(0.07, 0.04, 0.4, IJZER, 0, h + y * 0.3, 0.36))); d.rotation.y = Math.atan2(dx, dz); g.add(d); return g;
}

// ---- onderdelen op muren en poorten (Fortifications); h = hoogte van wat eronder staat in spelpixels ----
export const OPBOUW = {
  dak: () => { const H = 40 * HP, g = groep(); for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) g.add(cil(0.035, 0.035, 0.5, HOUTD, x, H + 0.25, z, 6)); g.add(zet(draai(mesh(new THREE.ConeGeometry(0.86, 0.42, 4), planken(0x9a6a3c, { n: 10, rx: 3 })), 0, Math.PI / 4, 0), 0, H + 0.7, 0)); return g; },
  baken: () => { const H = 58 * HP; return groep(cil(0.2, 0.12, 0.2, M(IJZER, { metaal: 0.4 }), 0, H + 0.32, 0), cil(0.05, 0.12, 0.24, M(IJZER), 0, H + 0.12, 0), zet(vuur(1.35), 0, H + 0.42, 0)); },
  ophaalbrug: () => { const g = groep(kubus(0.62, 0.07, 0.6, planken(0x8a5f38, { n: 5, liggend: true }), 0.0, 0.05, 0)); g.position.set(0.86, 0, 0); g.rotation.y = Math.PI / 2; const u = groep(g); for (const z of [-0.26, 0.26]) u.add(staaf([0.52, 1.15, z], [1.1, 0.1, z], 0.02, M(0xa9adb6, { metaal: 0.3 }), 0.02), bol(0.045, IJZER, 0.52, 1.15, z)); return u; },
  valhek: () => { const g = groep(); for (let i = -3; i <= 3; i++) g.add(doos(0.03, 0.8, 0.035, M(0x5e6470, { metaal: 0.4 }), 0.56, 0.44, i * 0.095, 0.005)); for (const y of [0.16, 0.36, 0.56, 0.78]) g.add(doos(0.03, 0.045, 0.64, M(0x5e6470, { metaal: 0.4 }), 0.565, y, 0, 0.005)); return g; },
  uitval: () => { const p = groep(boogPlaat(0.36, 0.6, 0.04, 0x9c9484, 0, 0, 0.505), boogPlaat(0.27, 0.52, 0.06, planken(0x7a5230, { n: 3 }), 0, 0, 0.505), bol(0.025, goud(), 0.07, 0.26, 0.575)); return p; },
};
