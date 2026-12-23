// Mensen en dieren. Een figuur is een lijst keuzes (lijf, hoofd, wapen ...); de houding komt uit fase en actie.
// Voorkant = z+, de wapenhand zit op x+.
import { THREE, M, staal, goud, GOUD, LEER, HOUT, HOUTD, IJZER, groep, mesh, draai, zet, maat, doos, cil, kegel, bol, ring, staaf, plaat, klomp, vlag, kist, toeval } from './basis.js';

const HUID = 0xe0a97e;
const V = (a) => new THREE.Vector3(...a);

// ---- hoofd ----
function gezicht(o) {
  const huid = M(o.huid || HUID), haar = o.haar === undefined ? 0x6b4528 : o.haar, h = groep(bol(0.21, huid), bol(0.043, M(o.neus || 0xd3946a), 0, -0.02, 0.212));
  for (const x of [-0.08, 0.08]) { h.add(bol(0.027, o.ogen || 0x1b1512, x, 0.03, 0.194)); h.add(doos(0.085, 0.022, 0.03, o.brauw || (haar ?? 0x5a4030), x, 0.085, 0.193, 0.008)); }
  if (o.baard) {
    const k = M(o.baard, { ruw: 0.95 }), lang = o.baardLang || 0;
    h.add(maat(bol(0.185, k, 0, -0.115, 0.055), 1, 0.8, 0.95), doos(0.16, 0.035, 0.05, k, 0, -0.07, 0.205, 0.012));
    if (lang) h.add(draai(kegel(0.15, 0.25 + lang, k, 0, -0.2 - lang / 2, 0.12, 10), Math.PI - 0.15, 0, 0));
  }
  if (o.bril) for (const x of [-0.08, 0.08]) h.add(mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 14), 0x2a2a2e, x, 0.03, 0.215));
  if (o.lapje) h.add(doos(0.4, 0.075, 0.14, 0x1d1a18, 0, 0.035, 0.155, 0.02));
  if (o.masker) h.add(maat(bol(0.2, M(o.masker), 0, -0.07, 0.03), 1.02, 0.7, 1.03));
  return h;
}
const haarkap = (k, laag = 0.5) => groep(mesh(new THREE.SphereGeometry(0.232, 18, 12, 0, Math.PI * 2, 0, Math.PI * laag), M(k, { ruw: 0.95 }), 0, 0.045, -0.025), bol(0.213, M(k, { ruw: 0.95 }), 0, -0.01, -0.05));
const langHaar = (k, l = 0.42) => groep(haarkap(k), maat(cil(0.19, 0.23, l, M(k, { ruw: 0.95 }), 0, -l / 2, -0.085), 1.1, 1, 0.75));
const kapDoek = (k, punt = 0.12) => { const m = M(k, { ruw: 0.9, dubbel: true }); return groep(mesh(new THREE.SphereGeometry(0.262, 18, 14, Math.PI * 0.72, Math.PI * 1.56), m, 0, 0.01, -0.01), punt ? draai(kegel(0.17, 0.2 + punt, m, 0, 0.16 + punt / 2, -0.13, 12), -0.75, 0, 0) : null, mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.2, 16, 1, true), m, 0, -0.22, 0)); };
const horens = (k = 0xeadfc4, l = 1) => { const g = groep(); for (const s of [-1, 1]) { g.add(staaf([0.2 * s, 0.12, 0], [0.36 * s * l, 0.17, 0], 0.052, k, 0.04), staaf([0.36 * s * l, 0.17, 0], [0.42 * s * l, 0.38 * l, 0], 0.04, k, 0.006)); } return g; };
const helmBol = (k) => groep(mesh(new THREE.SphereGeometry(0.245, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), k, 0, 0.03, 0));
const vizier = (k = 0x0e1014) => groep(doos(0.36, 0.075, 0.12, k, 0, 0.02, 0.195, 0.02), doos(0.055, 0.19, 0.1, k, 0, -0.09, 0.21, 0.02));
export const kroon = (k, r = 0.236, y = 0.11, n = 7) => { const g = groep(cil(r, r - 0.004, 0.06, k, 0, y, -0.02, 20)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.add(kegel(0.035, 0.1, k, Math.sin(a) * (r - 0.014), y + 0.07, Math.cos(a) * (r - 0.014) - 0.02, 4)); } return g; };

const HOED = {
  geen: () => null,
  haar: (o) => haarkap(o.haar ?? 0x6b4528),
  langhaar: (o) => langHaar(o.haar),
  vlecht: (o) => groep(haarkap(o.haar), ...[0, 1, 2, 3, 4].map((i) => bol(0.06 - i * 0.005, M(o.haar, { ruw: 0.95 }), -0.19 + i * 0.006, -0.12 - i * 0.085, 0.09))),
  vlechten: (o) => groep(haarkap(o.haar), ...[-0.2, -0.13, 0.13, 0.2].flatMap((x) => [0, 1, 2, 3, 4].map((i) => bol(0.042, M(o.haar), x, -0.1 - i * 0.07, 0.04 - Math.abs(x) * 0.4)))),
  knot: (o) => groep(haarkap(o.haar), bol(0.1, M(o.haar), 0, 0.06, -0.25)),
  helm: (o) => { const s = staal(o.staal); return groep(bol(0.25, s), vizier(o.vizier), draai(doos(0.07, 0.22, 0.5, M(o.kam || 'K'), 0, 0.24, -0.02, 0.03), -0.15), ring(0.25, 0.024, goud(), 0, 0.09, 0)); },
  pothelm: (o) => { const s = staal(o.staal); return groep(cil(0.215, 0.235, 0.4, s, 0, 0, 0, 18), mesh(new THREE.SphereGeometry(0.215, 18, 8, 0, 6.3, 0, 1.6), s, 0, 0.19, 0), vizier(), ring(0.222, 0.018, M(IJZER), 0, 0.17, 0), kegel(0.05, 0.2, M('K'), 0, 0.47, 0, 8)); },
  openhelm: (o) => groep(helmBol(staal(o.staal)), ring(0.246, 0.022, staal(0x7f8a9a), 0, 0.03, 0), doos(0.045, 0.16, 0.04, staal(0x7f8a9a), 0, -0.01, 0.235, 0.01), o.kam ? draai(doos(0.06, 0.12, 0.4, M(o.kam), 0, 0.27, -0.02, 0.03), -0.1) : null),
  vleugelhelm: (o) => { const g = groep(helmBol(staal(o.staal)), kegel(0.1, 0.32, staal(o.staal), 0, 0.34, -0.02, 12), ring(0.246, 0.022, goud(), 0, 0.03, 0)); return g; },
  ketelhoed: (o) => groep(maat(helmBol(staal(o.staal)), 0.95), cil(0.27, 0.44, 0.07, staal(o.staal), 0, 0.075, 0, 24)),
  kap: (o) => kapDoek(o.kap || 'K', o.kapPunt),
  strohoed: (o) => { const s = M(0xe3c063, { ruw: 0.95 }); return groep(haarkap(o.haar ?? 0x6b4528), draai(cil(0.39, 0.42, 0.045, s, 0, 0.13, -0.02, 22), -0.08), cil(0.17, 0.225, 0.2, s, 0, 0.24, -0.03, 18), cil(0.222, 0.232, 0.06, M(o.lint || 'K'), 0, 0.18, -0.03, 18)); },
  muts: (o) => groep(haarkap(o.haar ?? 0x6b4528), mesh(new THREE.SphereGeometry(0.245, 18, 10, 0, 6.3, 0, 1.5), M(o.muts || 'K'), 0, 0.07, -0.02), ring(0.235, 0.035, M(o.mutsRand || o.muts || 'K:0.8'), 0, 0.09, -0.02), o.pompon === false ? null : bol(0.055, M(o.muts || 'K:0.8'), 0, 0.33, -0.02)),
  baret: (o) => groep(haarkap(o.haar ?? 0x6b4528), draai(maat(bol(0.27, M(o.muts || 'K'), 0.03, 0.17, -0.02), 1, 0.45, 1), 0, 0, -0.2), o.veer ? draai(maat(bol(0.2, M(o.veer), -0.2, 0.34, -0.08), 0.22, 1, 0.35), -0.3, 0, 0.5) : null),
  koksmuts: () => groep(haarkap(0x4a3524), cil(0.2, 0.215, 0.18, 0xf6f2e8, 0, 0.17, -0.02, 18), maat(bol(0.25, 0xfaf7ee, 0, 0.33, -0.02), 1, 0.7, 1), cil(0.218, 0.222, 0.045, M('K'), 0, 0.12, -0.02, 18)),
  mijnhelm: (o) => groep(haarkap(0x4a3524), maat(helmBol(M(o.muts || 'K')), 1.02), cil(0.25, 0.29, 0.035, M(o.muts ? 0x4a4038 : 'K:0.7'), 0, 0.055, 0.02, 20), cil(0.05, 0.05, 0.05, IJZER, 0, 0.17, 0.225), bol(0.045, M(0xffdc7a, { gloed: 1 }), 0, 0.17, 0.25)),
  kaarshelm: () => groep(haarkap(0x5a3a22), maat(helmBol(staal(0x6a5a48)), 1.03), ring(0.25, 0.02, M(0x4a3c2e), 0, 0.04, 0), cil(0.045, 0.05, 0.13, 0xf2e8c8, 0, 0.34, 0), kegel(0.035, 0.11, M(0xffb63c, { gloed: 1 }), 0, 0.46, 0, 8)),
  bandana: (o) => groep(haarkap(o.haar ?? 0x6b4528), mesh(new THREE.SphereGeometry(0.242, 18, 10, 0, 6.3, 0, 1.25), M(o.muts || 'K'), 0, 0.07, -0.02), draai(kegel(0.09, 0.28, M(o.muts || 'K:0.8'), -0.08, 0, -0.29, 8), 2.6, 0, 0)),
  hoofdband: (o) => groep(o.lang ? langHaar(o.haar, 0.3) : haarkap(o.haar ?? 0x6b4528), ring(0.233, 0.03, M(o.muts || 'K'), 0, 0.09, -0.015)),
  band: (o) => groep(haarkap(o.haar), ring(0.237, 0.024, goud(), 0, 0.11, -0.015)),
  punthoed: (o) => groep(haarkap(o.haar ?? 0xe8e4da), cil(0.36, 0.38, 0.035, M(o.muts || 'K'), 0, 0.12, -0.02, 22), draai(kegel(0.24, 0.62, M(o.muts || 'K'), 0, 0.42, -0.06, 16), -0.14), cil(0.232, 0.24, 0.05, goud(), 0, 0.165, -0.025, 18)),
  veerhoed: (o) => groep(haarkap(o.haar ?? 0x2e2118), draai(cil(0.38, 0.4, 0.04, 0x241c1c, 0, 0.13, -0.02, 22), 0, 0, -0.14), cil(0.19, 0.22, 0.17, 0x241c1c, 0, 0.22, -0.03, 18), cil(0.222, 0.226, 0.045, M('K'), 0, 0.17, -0.03, 18), draai(maat(bol(0.24, 0xf5f0e4, -0.24, 0.32, -0.14), 0.25, 0.42, 1), 0.5, 0.5, 0)),
  sluier: (o) => { const k = M(o.sluier || 0xf0e8d4, { dubbel: true, ruw: 0.95 }); return groep(mesh(new THREE.SphereGeometry(0.25, 18, 14, Math.PI * 0.75, Math.PI * 1.5), k, 0, 0.02, -0.01), mesh(new THREE.CylinderGeometry(0.23, 0.35, 0.4, 16, 1, true, Math.PI * 0.35, Math.PI * 1.3), k, 0, -0.23, -0.03)); },
  doek: (o) => groep(haarkap(o.haar ?? 0x8a5a2a), mesh(new THREE.SphereGeometry(0.247, 18, 12, 0, 6.3, 0, 1.7), M(o.muts || 0xf0ece0), 0, 0.03, -0.04)),
  viking: (o) => groep(helmBol(staal(0x8d949e)), ring(0.247, 0.026, M(0x8a6a3a), 0, 0.03, 0), doos(0.05, 0.17, 0.05, 0x8a6a3a, 0, -0.01, 0.235, 0.01), horens()),
  beulskap: () => { const m = M(0x17171b, { ruw: 0.95 }); return groep(bol(0.245, m), cil(0.2, 0.34, 0.2, m, 0, -0.22, 0), ...[-0.08, 0.08].map((x) => bol(0.035, M(0xf4e6c0, { gloed: 0.4 }), x, 0.03, 0.225))); },
  schimkap: (o) => groep(bol(0.215, 0x07080b), kapDoek(o.kap, 0.1), ...[-0.075, 0.075].map((x) => bol(0.036, M(o.ogen, { gloed: 1.2 }), x, 0.03, 0.2))),
  poppenkop: () => groep(bol(0.235, 0xcaa678), ...[0, 1, 2, 3, 4].map((i) => draai(kegel(0.03, 0.19, 0xa83a2c, (i - 2) * 0.08, 0.28 - Math.abs(i - 2) * 0.03, 0, 6), 0, 0, -(i - 2) * 0.22)), ...[-0.085, 0.085].map((x) => cil(0.045, 0.045, 0.03, 0x15120f, x, 0.03, 0.215)).map((m) => draai(m, Math.PI / 2)), doos(0.2, 0.02, 0.03, 0x3a2418, 0, -0.09, 0.215)),
  steenkop: () => groep(doos(0.36, 0.36, 0.34, M(0x9aa0a4, { vlak: true }), 0, 0.02, 0, 0.04), ...[-0.08, 0.08].map((x) => doos(0.08, 0.05, 0.03, M(0x8fe6ff, { gloed: 1.2 }), x, 0.05, 0.175, 0.01))),
  // helmen van de uitrustingen van de koning
  hoornhelm: (o) => groep(bol(0.25, staal(o.staal)), doos(0.34, 0.055, 0.1, M(0xff4a26, { gloed: 1.2 }), 0, 0.03, 0.205, 0.015), horens(0xd8ccb0, 1.12)),
  gevleugeld: (o) => { const g = groep(helmBol(staal(o.staal)), ring(0.247, 0.03, goud(), 0, 0.03, 0)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(draai(maat(bol(0.2, 0xfffdf4, s * (0.27 + i * 0.05), 0.2 + i * 0.05, -0.05 - i * 0.03), 0.18, 1 - i * 0.18, 0.4), -0.3, 0, -s * (0.35 + i * 0.3))); return g; },
  wolfskop: () => { const m = M(0x7a746e, { ruw: 1 }); return groep(haarkap(0x4a2f1e), maat(bol(0.27, m, 0, 0.12, -0.05), 1, 0.8, 1), draai(cil(0.07, 0.13, 0.24, m, 0, 0.17, 0.22), 1.45), bol(0.045, 0x1a1614, 0, 0.18, 0.35), ...[-0.14, 0.14].flatMap((x) => [kegel(0.075, 0.19, m, x, 0.36, -0.06, 5), bol(0.028, M(0xffd45a, { gloed: 0.9 }), x * 0.6, 0.23, 0.17), draai(cil(0.06, 0.09, 0.3, m, x * 1.6, -0.14, 0.02), 0, 0, x)])); },
  zweefkroon: (o) => groep(haarkap(0x4a2f1e), zet(kroon(M(0xaee2ff, { gloed: 0.8 }), 0.2, 0, 6), 0, 0.42, 0)),
  draak: () => { const m = M(0x9a2e22, { ruw: 0.5 }); return groep(bol(0.255, m), draai(cil(0.1, 0.17, 0.24, m, 0, 0.0, 0.2), 1.5), horens(0x2a1512, 1.15), ...[0, 1, 2, 3].map((i) => kegel(0.05, 0.14, 0xe8b040, 0, 0.3 - i * 0.06, 0.02 - i * 0.1, 5)), ...[-0.09, 0.09].map((x) => bol(0.036, M(0xffc83a, { gloed: 1.2 }), x, 0.08, 0.215))); },
  zon: () => { const g = groep(haarkap(0x4a2f1e), kroon(goud())); const z = M(0xffcf4a, { gloed: 0.55 }); const d = zet(groep(mesh(new THREE.TorusGeometry(0.36, 0.025, 6, 28), z)), 0, 0.1, -0.2); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; d.add(draai(kegel(0.035, 0.17, z, Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0, 4), 0, 0, -a)); } g.add(d); return g; },
  lava: () => { const m = M(0x2c2624, { vlak: true, ruw: 0.95 }); return groep(klomp(0.27, 0x3a322e, 77, { ruw: 0.25 }), doos(0.32, 0.055, 0.1, M(0xff7a20, { gloed: 1.3 }), 0, 0.03, 0.215, 0.01), ...[-0.14, 0.14].map((x) => kegel(0.07, 0.24, m, x, 0.3, 0, 5)), doos(0.025, 0.2, 0.03, M(0xff7a20, { gloed: 1.2 }), 0.09, 0.17, 0.2)); },
  sterrenkroon: () => { const g = groep(haarkap(0x4a2f1e)), m = M(0xffffff, { gloed: 0.9 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.add(maat(mesh(new THREE.OctahedronGeometry(0.06), m, Math.sin(a) * 0.23, 0.27, Math.cos(a) * 0.23), 0.8, 1.4, 0.8)); } return g; },
};
HOED.kroon = (o) => groep(haarkap(o.haar), kroon(goud()));

// ---- wapens en gereedschap: de greep zit op 0,0,0 en het ding wijst omhoog ----
const kling = (l, b, k = 0xf4f7fb, gl = 0) => { const m = M(k, { metaal: gl ? 0 : 0.25, ruw: 0.3, gloed: gl }); const g = groep(doos(b, l, 0.04, m, 0, l / 2, 0, 0.015)); const p = kegel(b * 0.7, b * 1.4, m, 0, l + b * 0.6, 0, 4); p.rotation.y = Math.PI / 4; p.scale.z = 0.3; g.add(p); return g; };
const steel = (l, onder, k = HOUT, r = 0.03) => cil(r, r * 1.1, l, k, 0, l / 2 - onder, 0, 8);
const speerpunt = (y, k = 0xdfe6ee) => { const p = kegel(0.075, 0.26, staal(k), 0, y + 0.13, 0, 4); p.scale.z = 0.45; return groep(p, cil(0.035, 0.04, 0.08, IJZER, 0, y, 0, 8)); };
const bijlblad = (y, s = 1, dubbel) => { const v = [[0, -0.09], [0.13, -0.17], [0.27, -0.2], [0.31, 0], [0.27, 0.2], [0.13, 0.13], [0, 0.09]].map(([a, b]) => [a * s, b * s]), g = groep(zet(plaat(v, 0.045, staal(0xd9e0ea), 0.008), 0, y, -0.02)); if (dubbel) g.add(zet(plaat(v.map(([a, b]) => [-a, b]).reverse(), 0.045, staal(0xd9e0ea), 0.008), 0, y, -0.02)); return g; };
export const WAPEN = {
  zwaard: (o) => groep(zet(kling(0.72, 0.11, o.kling), 0, 0.1, 0), doos(0.3, 0.06, 0.07, goud(), 0, 0.1, 0), cil(0.03, 0.03, 0.2, LEER, 0, 0, 0, 8), bol(0.045, goud(), 0, -0.11, 0)),
  grootzwaard: (o) => groep(zet(kling(1.12, 0.14, o.kling, o.klingGloed), 0, 0.18, 0), doos(0.03, 0.95, 0.052, M(o.klingGloed ? 0xffffff : 0xaab4c2, { gloed: o.klingGloed }), 0, 0.68, 0, 0.01), doos(0.46, 0.07, 0.08, M(o.gevest || GOUD, { metaal: 0.35, ruw: 0.4 }), 0, 0.18, 0), cil(0.035, 0.035, 0.36, LEER, 0, 0, 0, 8), bol(0.06, M(o.gevest || GOUD), 0, -0.2, 0)),
  degen: () => groep(cil(0.012, 0.022, 0.85, staal(0xeef2f6), 0, 0.5, 0, 6), draai(mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 16), goud(), 0, 0.07, 0), Math.PI / 2), cil(0.027, 0.027, 0.16, LEER, 0, 0, 0, 8)),
  kromzwaard: () => { const s = new THREE.Shape(); s.moveTo(-0.03, 0.08); s.quadraticCurveTo(0, 0.5, 0.26, 0.85); s.quadraticCurveTo(0.2, 0.4, 0.08, 0.08); s.closePath(); return groep(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }), staal(0xf0f3f7), 0, 0, -0.017), doos(0.24, 0.05, 0.07, goud(), 0, 0.08, 0), cil(0.03, 0.03, 0.18, LEER, 0, 0, 0, 8)); },
  dolk: () => groep(zet(kling(0.32, 0.075), 0, 0.07, 0), doos(0.17, 0.04, 0.05, 0x8b8f98, 0, 0.07, 0), cil(0.025, 0.025, 0.14, LEER, 0, 0, 0, 8)),
  bijl: (o) => groep(steel(0.85, 0.2), bijlblad(0.56, 0.85, o.dubbel)),
  strijdbijl: (o) => groep(steel(1.25, 0.35), bijlblad(0.78, 1.15, o.dubbel), kegel(0.04, 0.14, staal(), 0, 0.96, 0, 6)),
  hamer: () => groep(steel(0.75, 0.2), draai(cil(0.085, 0.085, 0.3, staal(0x9aa2ae), 0, 0.52, 0, 8), 0, 0, Math.PI / 2)),
  moker: (o) => groep(steel(1.2, 0.35, HOUT, 0.035), doos(0.46, 0.27, 0.27, o.mokerKleur || 0x9a6a3c, 0, 0.84, 0, 0.03), ...[-0.15, 0.15].map((x) => doos(0.05, 0.29, 0.29, IJZER, x, 0.84, 0, 0.02))),
  oorlogshamer: () => groep(steel(1.25, 0.35), doos(0.3, 0.2, 0.2, staal(0x8f98a4), -0.08, 0.86, 0, 0.03), draai(kegel(0.1, 0.24, staal(0x8f98a4), 0.18, 0.86, 0, 4), 0, 0, -Math.PI / 2)),
  speer: (o) => groep(steel(o.lengte || 1.7, 0.7), speerpunt((o.lengte || 1.7) - 0.7)),
  lans: (o) => groep(steel(2.1, 0.7, HOUTD), speerpunt(1.4), zet(plaat([[0, 0], [-0.4, -0.11], [0, -0.22]], 0.02, M('K')), 0, 1.36, 0)),
  hellebaard: () => groep(steel(1.75, 0.65, HOUTD), zet(bijlblad(0, 0.95), 0, 0.9, 0), speerpunt(1.1), draai(kegel(0.05, 0.2, staal(), -0.12, 0.9, 0, 4), 0, 0, Math.PI / 2)),
  staf: (o) => groep(steel(1.6, 0.75, o.stafHout || 0x5e4128, 0.032), o.stafKop ? zet(o.stafKop(), 0, 0.85, 0) : bol(0.07, goud(), 0, 0.86, 0)),
  scepter: () => groep(steel(1.45, 0.65, 0x24222a, 0.032), maat(mesh(new THREE.OctahedronGeometry(0.13), staal(0x5c606c), 0, 0.9, 0), 0.8, 1.3, 0.8), ring(0.055, 0.02, staal(), 0, 0.72, 0)),
  haak: () => groep(steel(1.55, 0.7), mesh(new THREE.TorusGeometry(0.11, 0.028, 7, 14, Math.PI * 1.25), staal(), 0.11, 0.87, 0), cil(0.045, 0.045, 0.2, 0xb8322a, 0, 0.66, 0)),
  hooivork: () => { const y = staal(0xc3cbd6); return groep(steel(1.5, 0.75), doos(0.26, 0.045, 0.045, y, 0, 0.77, 0), ...[-0.11, 0, 0.11].map((x) => kegel(0.026, 0.3, y, x, 0.93, 0, 6))); },
  zeis: () => groep(steel(0.62, 0.16), mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16, Math.PI * 1.1), staal(0xe0e6ee), 0.18, 0.5, 0)),
  houweel: (o) => groep(steel(0.95, 0.25), ...[-1, 1].map((s) => staaf([0, 0.68, 0], [0.32 * s, 0.56, 0], 0.045, staal(0xb8c0cc), 0.008))),
  zaag: () => { const p = [[0, 0], [0.7, -0.03]]; for (let i = 0; i < 10; i++) p.push([0.7 - i * 0.07, 0.16 + (i % 2) * 0.04]); p.push([0, 0.22]); return groep(draai(zet(plaat(p, 0.02, staal(0xdfe5ec)), 0.1, 0.12, 0), 0, 0, Math.PI / 2), doos(0.2, 0.2, 0.05, HOUT, 0, 0.02, 0)); },
  schop: () => groep(steel(1.2, 0.45), zet(plaat([[-0.11, 0], [0.11, 0], [0.12, 0.2], [0, 0.32], [-0.12, 0.2]], 0.03, staal(0xb8c0cc), 0.006), 0, 0.72, -0.015)),
  mes: () => groep(kling(0.2, 0.07), cil(0.025, 0.025, 0.12, LEER, 0, -0.05, 0, 8)),
  fakkel: () => groep(steel(0.5, 0.15, HOUTD), kegel(0.075, 0.22, M(0xff8a20, { gloed: 1.2 }), 0, 0.44, 0, 7), bol(0.05, M(0xffd45a, { gloed: 1.2 }), 0, 0.37, 0)),
  lantaarn: () => groep(staaf([0, 0, 0], [0, -0.12, 0], 0.012, IJZER), doos(0.15, 0.18, 0.15, M(0xffd884, { gloed: 0.9 }), 0, -0.23, 0), kegel(0.12, 0.09, 0x7a5a2a, 0, -0.1, 0, 4), doos(0.17, 0.03, 0.17, 0x7a5a2a, 0, -0.33, 0)),
  slinger: () => groep(staaf([0, 0, 0], [0.05, 0.4, -0.12], 0.012, 0xc7ab7a), bol(0.075, 0x8d8a84, 0.05, 0.42, -0.12)),
  spiegel: () => groep(cil(0.025, 0.025, 0.2, goud(), 0, 0, 0), draai(cil(0.13, 0.13, 0.03, goud(), 0, 0.22, 0, 20), Math.PI / 2), draai(cil(0.105, 0.105, 0.05, M(0xc8ecff, { gloed: 0.7 }), 0, 0.22, 0, 20), Math.PI / 2)),
  banier: () => groep(steel(2.05, 0.75, HOUTD), bol(0.05, goud(), 0, 1.33, 0), zet(plaat([[0, 0], [-0.62, 0], [-0.5, -0.22], [-0.62, -0.46], [0, -0.46]], 0.025, M('K')), 0, 1.26, 0), draai(cil(0.09, 0.09, 0.04, 0xf4ecd0, -0.26, 1.03, 0.012, 16), Math.PI / 2)),
  knuppel: () => groep(cil(0.07, 0.035, 0.55, HOUTD, 0, 0.22, 0, 9)),
  koevoet: () => groep(cil(0.02, 0.02, 0.6, IJZER, 0, 0.2, 0, 6)),
};
// stafkoppen
const lamp = (k) => () => groep(mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 16, Math.PI * 1.2), 0x5e4128, 0.12, 0.05, 0), doos(0.13, 0.17, 0.13, M(k, { gloed: 1 }), 0.24, -0.06, 0), kegel(0.11, 0.08, 0x4a3a28, 0.24, 0.07, 0, 4));
export const KOP = {
  vuur: () => groep(bol(0.13, M(0xff9a2a, { gloed: 1.1 }), 0, 0.1, 0), kegel(0.1, 0.28, M(0xffc84a, { gloed: 1.2 }), 0, 0.28, 0, 8), ring(0.1, 0.025, M(IJZER), 0, 0.02, 0)),
  lichtlamp: lamp(0xffd884), blauwlamp: lamp(0x8fe0ff), schimlamp: lamp(0x8ff4e0),
  maan: () => groep(draai(mesh(new THREE.TorusGeometry(0.11, 0.032, 7, 16, Math.PI * 1.35), M(0xf4f8ff, { gloed: 0.8 }), 0, 0.12, 0), 0, 0, 0.4)),
  raaf: () => groep(bol(0.12, M(0x7f7af0, { gloed: 1.1 }), 0, 0.12, 0), ...[-1, 1].map((s) => staaf([0.02 * s, 0, 0], [0.13 * s, 0.16, 0], 0.025, 0x1c1a24, 0.01))),
  ijs: () => groep(maat(mesh(new THREE.OctahedronGeometry(0.13), M(0xc4f0ff, { gloed: 0.5 }), 0, 0.17, 0), 0.7, 1.7, 0.7)),
  tak: () => groep(staaf([0, 0, 0], [0.15, 0.24, 0], 0.03, 0x5e4128, 0.015), staaf([0, 0, 0], [-0.13, 0.2, 0.03], 0.028, 0x5e4128, 0.015), ...[[0.15, 0.25], [-0.13, 0.22], [0.08, 0.1]].map(([x, y]) => maat(klomp(0.08, 0x7fae3e, 5 + x * 9), 1)).map((m, i) => zet(m, [0.16, -0.14, 0.06][i], [0.26, 0.22, 0.12][i], 0))),
};

function boog(s, trek, o = {}) {   // staat in het vlak y/z, pijl naar z+
  const h = 0.62 * s, m = M(o.boogKleur || 0x8a5a30), g = groep(); const pt = (t) => [0, Math.sin(t) * h, Math.cos(t) * 0.3 - 0.3 + 0.0];
  for (let i = -4; i < 4; i++) g.add(staaf(pt(i / 4 * 1.35), pt((i + 1) / 4 * 1.35), 0.03 - Math.abs(i + 0.5) * 0.004, m, 0.03 - Math.abs(i + 0.5) * 0.004));
  const top = pt(1.35), bod = pt(-1.35), mid = [0, 0, trek ? -0.52 : top[2]], koord = 0xf2ead4;
  g.add(staaf(top, mid, 0.009, koord), staaf(bod, mid, 0.009, koord));
  if (trek) g.add(staaf([0, 0, -0.52], [0, 0, 0.16], 0.013, 0xd8c49a), draai(kegel(0.035, 0.11, o.vuurpijl ? M(0xff8a20, { gloed: 1.2 }) : staal(), 0, 0, 0.21, 5), Math.PI / 2), ...(o.vuurpijl ? [bol(0.06, M(0xffc84a, { gloed: 1.2 }), 0, 0, 0.17)] : []));
  return g;
}
const kruisboog = (span) => groep(doos(0.08, 0.09, 0.72, HOUT, 0, 0, 0.12), staaf([0, 0.03, 0.42], [0.32, 0.03, 0.27], 0.03, IJZER, 0.015), staaf([0, 0.03, 0.42], [-0.32, 0.03, 0.27], 0.03, IJZER, 0.015), staaf([0.32, 0.03, 0.27], [0, 0.05, span ? 0 : 0.27], 0.009, 0xf2ead4), staaf([-0.32, 0.03, 0.27], [0, 0.05, span ? 0 : 0.27], 0.009, 0xf2ead4), span ? staaf([0, 0.07, 0], [0, 0.07, 0.5], 0.014, 0xd8c49a) : null);

// ---- schilden en spullen in de andere hand ----
const SCHILDVORM = [[-0.26, 0.34], [0.26, 0.34], [0.26, 0.04], [0.2, -0.18], [0.1, -0.33], [0, -0.42], [-0.1, -0.33], [-0.2, -0.18], [-0.26, 0.04]];
const SCHILD = {
  wapen: (o) => { const g = groep(plaat(SCHILDVORM, 0.07, M(o.schildKleur || 'K'), 0.02), zet(maat(plaat(SCHILDVORM, 0.012, goud()), 1.13, 1.1, 1), 0, 0, -0.03)); const k = o.kruisKleur || 0xf4efdc; g.add(doos(0.07, 0.5, 0.03, k, 0, 0, 0.1), doos(0.36, 0.07, 0.03, k, 0, 0.1, 0.1)); return g; },
  rond: (o) => groep(draai(cil(0.33, 0.33, 0.06, 0x7a5530, 0, 0, 0.02, 24), Math.PI / 2), draai(cil(0.27, 0.27, 0.07, M(o.schildKleur || 'K'), 0, 0, 0.03, 24), Math.PI / 2), bol(0.085, goud(), 0, 0, 0.07)),
  houtrond: () => { const g = groep(draai(cil(0.34, 0.34, 0.06, 0x9a6d3e, 0, 0, 0.02, 24), Math.PI / 2), mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 24), IJZER, 0, 0, 0.02), bol(0.08, staal(), 0, 0, 0.07)); for (const x of [-0.16, 0, 0.16]) g.add(doos(0.02, 0.58 - Math.abs(x) * 0.9, 0.02, 0x4a3018, x, 0, 0.052)); return g; },
  pavese: () => groep(doos(0.62, 1.15, 0.08, M('K'), 0, -0.05, 0, 0.04), doos(0.14, 1.15, 0.1, 0xf0e8cc, 0, -0.05, 0.005), ...[-0.31, 0.31].map((x) => doos(0.05, 1.18, 0.1, HOUTD, x, -0.05, 0)), doos(0.66, 0.05, 0.1, HOUTD, 0, 0.53, 0), bol(0.09, goud(), 0, 0, 0.06)),
};
const HAND = {   // los spul in de linkerhand
  mand: () => groep(cil(0.19, 0.14, 0.18, 0xb0803e, 0, -0.05, 0.06), ring(0.19, 0.025, 0x8a5f2c, 0, 0.04, 0.06)),
  zandzak: () => maat(bol(0.14, 0xc8ab74, 0, -0.1, 0.02), 1, 1.15, 0.9),
  lantaarn: () => WAPEN.lantaarn(), dolk: () => draai(WAPEN.dolk({}), 2.3, 0, 0), bijl: () => draai(WAPEN.hamer({}), 0.2, 0, 0.35), hoorn: () => draai(kegel(0.09, 0.3, 0xeadfc4, 0, 0, 0.12, 10), -1.7), gifles: () => groep(cil(0.05, 0.07, 0.17, M(0x9be04a, { gloed: 0.6 }), 0, 0.05, 0.04), cil(0.025, 0.025, 0.07, HOUTD, 0, 0.16, 0.04)),
  zeef: () => WAPEN.koevoet({}),
  licht: () => mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 24), M(0xbfeaff, { gloed: 1 }), 0.2, 0, 0.1),
  geest: () => groep(bol(0.09, M(0xaef4ea, { gloed: 0.6 }), -0.05, 0.12, 0.05), kegel(0.075, 0.2, M(0xaef4ea, { gloed: 0.5 }), -0.05, 0.0, 0.05, 8).rotateX(Math.PI)),
  wind: () => groep(...[0, 1, 2].map((i) => draai(mesh(new THREE.TorusGeometry(0.12 + i * 0.05, 0.017, 6, 18, 4.4), M(0xe6fbf6, { gloed: 0.5 }), 0, i * 0.11 - 0.04, 0.1), Math.PI / 2 + 0.25, 0, i))),
};
const RUG = {
  koker: (o) => groep(draai(groep(cil(0.085, 0.07, 0.5, LEER), ...[-0.03, 0.03, 0].map((x, i) => staaf([x, 0.2, i * 0.02], [x * 1.4, 0.42, i * 0.02], 0.014, o.veer || 0xf0e8d0))), 0, 0, 0.35)),
  speren: () => groep(...[-0.1, 0, 0.1].map((x) => draai(groep(cil(0.018, 0.018, 1.25, HOUT, 0, 0.1, 0, 6), speerpunt(0.72)), 0, 0, 0.12 + x))),
  zak: () => maat(bol(0.25, 0x7a5a38, 0, -0.05, -0.08), 1, 1.1, 0.7),
};

// ---- lasten van de werkers ----
export const LAST = {
  hout: () => groep(...[[0, 0], [0.13, 0], [0.065, 0.11]].map(([z, y]) => { const g = groep(staaf([-0.42, y, z], [0.42, y, z], 0.062, 0x7a5634), staaf([-0.425, y, z], [-0.42, y, z], 0.052, 0xd8b078), staaf([0.42, y, z], [0.425, y, z], 0.052, 0xd8b078)); return g; })),
  planken: () => groep(...[0, 1, 2, 3].map((i) => draai(doos(1.0, 0.045, 0.2, i % 2 ? 0xd2a468 : 0xbf8f55, 0, i * 0.05, 0), 0, i * 0.05 - 0.07))),
  steen: () => groep(doos(0.4, 0.28, 0.32, M(0xb4b0a6, { vlak: true }), 0, 0.1, 0.05, 0.03)),
  appels: () => groep(cil(0.24, 0.18, 0.2, 0xb0803e, 0, 0.04, 0.05), ...[0, 1, 2, 3, 4, 5].map((i) => bol(0.075, i % 3 ? 0xc8322a : 0xd85a30, Math.cos(i * 1.05) * 0.12 * (i ? 1 : 0), 0.17 + (i ? 0 : 0.05), 0.05 + Math.sin(i * 1.05) * 0.12 * (i ? 1 : 0)))),
  tarwe: () => groep(...[-0.12, -0.04, 0.04, 0.12, 0].map((x, i) => groep(staaf([x * 0.4, -0.2, 0], [x * 1.6, 0.36, (i % 2) * 0.06], 0.035, 0xdcb650), draai(kegel(0.055, 0.2, 0xf0cf6a, x * 1.75, 0.44, (i % 2) * 0.06, 6), 0, 0, -x * 2))), ring(0.09, 0.035, 0xa87b2e, 0, -0.02, 0)),
  hop: () => groep(cil(0.24, 0.18, 0.2, 0xb0803e, 0, 0.04, 0.05), ...[0, 1, 2, 3, 4].map((i) => zet(klomp(0.1, i % 2 ? 0x9cc24a : 0x7ea838, 12 + i), Math.cos(i * 1.4) * 0.1, 0.19, 0.05 + Math.sin(i * 1.4) * 0.1))),
  hooi: () => groep(zet(klomp(0.32, 0xe0bd55, 5, { plat: 0.7 }), 0, 0.12, 0.08), ...[0, 1, 2, 3, 4, 5].map((i) => draai(doos(0.02, 0.3, 0.02, 0xf3d984, Math.cos(i) * 0.25, 0.18, 0.08 + Math.sin(i) * 0.2), i, 0, i * 2))),
  brood: () => groep(doos(0.56, 0.05, 0.3, 0x9a6d3e, 0, 0, 0.05), ...[-0.17, 0, 0.17].map((x) => maat(bol(0.1, 0xd08a3e, x, 0.08, 0.05), 0.85, 0.75, 1.3))),
  kroes: () => groep(doos(0.5, 0.04, 0.3, 0x9a6d3e, 0, 0, 0.05), ...[-0.13, 0.1].flatMap((x) => [cil(0.075, 0.075, 0.17, 0x8a5f38, x, 0.1, 0.05), bol(0.075, 0xfaf4e4, x, 0.19, 0.05)])),
  vis: () => groep(...[-0.13, 0, 0.13].map((x) => groep(maat(bol(0.1, staal(0x9fc0cc), x, -0.05, 0.05), 0.5, 1.8, 0.9), draai(kegel(0.07, 0.12, staal(0x86aab8), x, -0.27, 0.05, 4), 0, 0.78, 0))), staaf([-0.26, 0.14, 0.05], [0.26, 0.14, 0.05], 0.02, HOUTD)),
  koper: () => groep(cil(0.24, 0.18, 0.2, 0x7a5a3a, 0, 0.04, 0.05), ...[0, 1, 2, 3].map((i) => zet(klomp(0.11, i % 2 ? 0xd0713a : 0x7d8f86, 22 + i), Math.cos(i * 1.6) * 0.1, 0.18, 0.05 + Math.sin(i * 1.6) * 0.1))),
};

// ---- houdingen: plek van de greep en stand van het wapen ----
const STAND = {
  kort: { loop: [[0.42, 0.82, 0.3], [0.45, 0, -0.2]], sla: [[[0.3, 1.42, 0.02], [-0.95, 0, -0.15]], [[0.24, 0.95, 0.5], [1.55, 0, 0.1]]] },
  lang: { loop: [[0.44, 0.9, 0.22], [0.04, 0, -0.05]], sla: [[[0.42, 1.2, -0.05], [0.75, 0, -0.05]], [[0.3, 1.0, 0.5], [1.4, 0, 0.05]]] },
  groot: { loop: [[0.3, 0.86, 0.34], [0.05, 0, -0.42]], sla: [[[0.14, 1.42, 0.2], [-0.85, 0, -0.12]], [[0.12, 0.92, 0.45], [1.3, 0, 0]]], twee: true },
  tover: { loop: [[0.44, 0.9, 0.22], [0.04, 0, -0.05]], sla: [[[0.42, 1.25, 0.2], [-0.15, 0, -0.1]], [[0.34, 1.05, 0.42], [0.5, 0, 0]]] },
  hang: { loop: [[0.45, 0.72, 0.2], [0, 0, 0]], sla: [[[0.45, 1.3, 0.25], [0, 0, 0]], [[0.4, 1.1, 0.45], [0, 0, 0]]] },
};
const SOORT = { speer: 'lang', lans: 'lang', hellebaard: 'lang', haak: 'lang', hooivork: 'lang', schop: 'lang', scepter: 'tover', staf: 'tover', banier: 'tover', grootzwaard: 'groot', strijdbijl: 'groot', moker: 'groot', oorlogshamer: 'groot', lantaarn: 'hang' };
const HAK = [[-0.85, 1.42, 0.05], [0.1, 1.2, 0.35], [1.25, 0.86, 0.46], [0.5, 1.1, 0.4]];

function arm(g, van, naar, mouw, hand, dik = 0.08) {
  const a = V(van), b = V(naar), d = b.clone().sub(a), l = Math.min(d.length(), 0.62); d.normalize();
  const eind = a.clone().addScaledVector(d, l);
  g.add(staaf(van, eind.toArray(), dik, M(mouw), dik * 0.85, 10), bol(dik * 1.05, M(hand), ...naar)); if (d && a.distanceTo(b) > 0.62) g.add(staaf(eind.toArray(), naar, dik * 0.85, M(mouw), dik * 0.8, 10));
}
function been(g, x, i, hoek, hoog, stof, laars, dik) {
  const p = zet(new THREE.Group(), x, hoog, 0); p.rotation.x = hoek * (i ? 1 : -1);
  p.add(cil(dik, dik * 0.85, hoog - 0.1, M(stof), 0, -(hoog - 0.1) / 2, 0, 10), cil(dik * 1.08, dik, 0.2, M(laars), 0, -hoog + 0.2, 0, 10), doos(dik * 2, 0.13, 0.34, M(laars), 0, -hoog + 0.065, 0.05, 0.05)); g.add(p);
}

// fase: 0..3 loopbeeld, null = stil. actie: null, 'sla', 'schiet', 'hak', 'last'; f = het beeld daarin.
export function mens(o, { fase = null, actie = null, f = 0, zit = false } = {}) {
  const buiten = new THREE.Group(), g = new THREE.Group(); buiten.add(g);
  const hoog = zit ? 0 : o.beenHoog ?? 0.56, y = hoog - 0.56, br = o.breed || 1;
  const huid = o.huid || HUID, stof = o.kleur ?? 0x8a7a5a, mouw = o.mouw ?? stof, hand = o.hand ?? huid;
  const zwaai = fase === null ? (actie ? 0.28 : 0) : Math.sin(fase * Math.PI / 2 + 0.0001) * 0.55;
  const lijf = o.lijf || 'tuniek', gewaad = lijf === 'gewaad';
  if (!zit) { if (!gewaad) [-0.14 * br, 0.14 * br].forEach((x, i) => been(g, x, i, zwaai, hoog, o.broek ?? 0x5a4a36, o.laars ?? LEER, o.beenDik || 0.115)); }
  else for (const s of [-1, 1]) { g.add(staaf([0.16 * s, 0.05, 0], [0.36 * s, -0.22, 0.2], 0.11, M(o.broek ?? 0x5a4a36), 0.1), staaf([0.36 * s, -0.22, 0.2], [0.38 * s, -0.55, 0.1], 0.095, M(o.laars ?? LEER), 0.085), doos(0.14, 0.1, 0.27, M(o.laars ?? LEER), 0.38 * s, -0.6, 0.15, 0.04)); }

  // --- romp ---
  const R = groep(); R.position.y = y; g.add(R);
  if (lijf === 'harnas') {
    const s = staal(o.staal); R.add(doos(0.56 * br, 0.58, 0.36, s, 0, 0.94, 0, 0.12), doos(0.5 * br, 0.16, 0.34, staal(o.staal2 || 0x7f8a9a), 0, 0.62, 0, 0.05));
    if (o.tabberd !== null) R.add(doos(0.42 * br, 0.5, 0.4, M(o.tabberd ?? 'K'), 0, 0.93, 0, 0.05), maat(cil(0.25 * br, 0.33 * br, 0.34, M(o.tabberd ?? 'K'), 0, 0.57, 0, 16), 1, 1, 0.8));
    if (o.banden) for (const h of [0.82, 0.95, 1.08]) R.add(doos(0.58 * br, 0.03, 0.385, staal(0x6a7484), 0, h, 0, 0.01));
  } else if (gewaad) {
    const m = M(stof, { ruw: 0.92 }); R.add(cil(0.2, 0.44 * (o.wijd || 1), 1.12 + y, m, 0, 0.56 - y / 2 + 0.02, 0, 20), maat(bol(0.25, m, 0, 1.08, 0), 1.18 * br, 0.7, 0.9));
    if (o.zoom) { const z = ring(0.435 * (o.wijd || 1), 0.03, M(o.zoom), 0, 0.05, 0); R.add(z); }
    if (o.vlammen) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; R.add(kegel(0.13, 0.36, M(i % 2 ? 0xf2a23a : 0xe8742a), Math.sin(a) * 0.35, 0.22, Math.cos(a) * 0.35, 4)); }
    if (!zit && fase !== null) for (const [x, s] of [[-0.13, 1], [0.13, -1]]) R.add(doos(0.17, 0.09, 0.28, M(o.laars ?? LEER), x, 0.045, 0.24 + zwaai * 0.22 * s, 0.03));
  } else if (lijf === 'bloot') {
    const m = M(huid); R.add(maat(bol(0.3, m, 0, 0.98, 0), 1.08 * br, 0.98, 0.72), maat(cil(0.25, 0.25, 0.3, m, 0, 0.74, 0), 1.05 * br, 1, 0.76)); for (const s of [-1, 1]) R.add(maat(bol(0.13, m, 0.12 * s * br, 1.06, 0.15), 1.05, 0.75, 0.55));
    R.add(maat(cil(0.27, 0.34, 0.26, M(o.rok ?? o.broek ?? 0x4a3524), 0, 0.57, 0), br, 1, 0.82));
  } else {
    const m = M(stof, { ruw: 0.92 }); R.add(maat(cil(0.23, 0.29, 0.52, m, 0, 0.88, 0, 16), br, 1, 0.8), maat(cil(0.28, 0.35, 0.26, m, 0, 0.56, 0, 16), br, 1, 0.8), maat(bol(0.235, m, 0, 1.1, 0), 1.17 * br, 0.62, 0.86));
  }
  if (o.vest) R.add(maat(cil(0.25, 0.305, 0.5, M(o.vest), 0, 0.89, 0, 16), br, 1, 0.83), maat(cil(0.1, 0.1, 0.52, M(stof), 0, 0.885, 0.19), 0.9, 1, 0.7));
  if (o.schort) R.add(gewaad ? draai(doos(0.36, 0.72, 0.05, M(o.schort), 0, 0.62, 0.325, 0.03), -0.21) : doos(0.36, 0.62, 0.05, M(o.schort), 0, 0.74, 0.265, 0.03));
  if (o.riem !== null) R.add(maat(cil(0.3, 0.305, 0.075, M(o.riem ?? LEER), 0, 0.735, 0, 18), br * (lijf === 'harnas' ? 1.02 : 1), 1, 0.84), doos(0.09, 0.09, 0.04, goud(), 0, 0.735, 0.255));
  if (o.sjerp) { const s = draai(doos(0.13, 0.78, 0.44, M(o.sjerp), 0, 0.93, 0, 0.04), 0, 0, 0.72); R.add(s); }
  if (o.kruis) R.add(doos(0.06, 0.4, 0.03, M(o.kruis), 0, 0.92, 0.215), doos(0.26, 0.06, 0.03, M(o.kruis), 0, 0.99, 0.215));
  if (o.baan && gewaad) R.add(draai(doos(0.13, 0.95, 0.03, M(o.baan), 0, 0.58, 0.335), -0.21));
  if (o.baan && !gewaad) R.add(draai(doos(0.14, 0.36, 0.03, M(o.baan), 0, 0.57, 0.262), -0.2), doos(0.14, 0.42, 0.03, M(o.baan), 0, 0.98, 0.2));
  if (o.kraag) R.add(maat(mesh(new THREE.TorusGeometry(0.17, 0.075, 8, 18), M(o.kraag, { ruw: 0.95 }), 0, 1.22, 0.005).rotateX(Math.PI / 2), 1.1));
  if (o.halsdoek) { R.add(ring(0.15, 0.06, M(o.halsdoek), 0, 1.2, 0.01)); const p = draai(kegel(0.12, 0.2, M(o.halsdoek), 0, 1.09, 0.2, 3), Math.PI); p.scale.z = 0.3; R.add(p); }
  if (o.bont) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; R.add(zet(klomp(0.15, o.bont, 60 + i, { ruw: 0.6 }), Math.sin(a) * 0.29, 1.15 - Math.abs(Math.cos(a)) * 0.03, Math.cos(a) * 0.2)); }
  if (o.embleem) R.add(zet(o.embleem(), 0, 0.98, 0.21));
  if (o.schouders) for (const s of [-1, 1]) {
    const x = 0.36 * s * br, m = staal(o.schouderKleur || o.staal); R.add(maat(bol(0.17 * (o.schouders === 'groot' ? 1.2 : 1), o.schouders === 'bont' ? M(o.bont || 0xece8e0, { ruw: 1 }) : m, x, 1.13, 0), 1, 0.85, 1));
    if (o.schouders === 'stekels') for (const [a, l] of [[0.2, 0.2], [0.75, 0.17]]) R.add(draai(kegel(0.045, l, m, x + s * Math.sin(a) * 0.17, 1.13 + Math.cos(a) * 0.17 + l * 0.3, 0, 6), 0, 0, -s * a));
    if (o.schouders === 'storm') R.add(draai(kegel(0.06, 0.32, M(o.randKleur || 0x7ec8ff, { gloed: 0.8 }), x + s * 0.12, 1.32, -0.02, 5), 0, 0, -s * 0.6));
    if (o.schouders === 'mos') R.add(zet(maat(klomp(0.15, 0x7fa544, 9), 1, 0.5, 1), x, 1.26, 0));
  }
  if (o.mantel) {
    const lang = o.mantelLang ?? 1.02, m = M(o.mantel, { ruw: 0.9, dubbel: true }), wijd = o.mantelWijd ?? 0.5;
    const k = mesh(new THREE.CylinderGeometry(0.28 * br, wijd, lang, 18, 1, true, Math.PI * 0.5, Math.PI), m, 0, 1.23 - lang / 2, -0.05); if (zit) k.scale.z = 0.8; R.add(k);
    if (o.mantelZoom) { const z = mesh(new THREE.TorusGeometry(wijd, 0.028, 6, 20, Math.PI), M(o.mantelZoom, { gloed: o.mantelGloed }), 0, 1.23 - lang, -0.05); z.rotation.x = -Math.PI / 2; R.add(z); }
  }
  if (o.vleugels) for (const s of [-1, 1]) R.add(zet(draai(plaat([[0, 0], [0.5 * s, 0.38], [0.62 * s, -0.1], [0.42 * s, -0.05], [0.4 * s, -0.42], [0.2 * s, -0.25], [0.05 * s, -0.5]], 0.03, M(o.vleugels, { dubbel: true })), 0, -s * 0.35, 0), 0.1 * s, 0.95, -0.24));
  if (o.rug) for (const r of [].concat(o.rug)) R.add(zet(RUG[r](o), -0.08, 1.05, -0.27));

  // --- hoofd ---
  const kop = groep(o.hoofd === 'steenkop' || o.hoofd === 'poppenkop' || o.hoofd === 'schimkap' || o.hoofd === 'beulskap' ? null : gezicht(o)); kop.position.set(0, (o.kopY ?? 1.44) + y, 0.01);
  const hd = (HOED[o.hoofd || 'haar'] || HOED.haar)(o); if (hd) kop.add(hd); if (o.kopExtra) kop.add(o.kopExtra()); if (o.kopMaat) kop.scale.setScalar(o.kopMaat); g.add(kop);

  // --- armen en wat ze vasthouden ---
  const S = [0.35 * br, 1.1 + y, 0.01], L = [-0.35 * br, 1.1 + y, 0.01], dik = o.armDik || 0.08;
  const slaat = actie === 'sla' || (actie === 'schiet' && !o.boog && !o.kruisboog);
  if (actie === 'last') {
    const p = [0, 0.9 + y, 0.36]; if (o.last) g.add(zet(LAST[o.last](), ...p)); arm(g, S, [0.24, 0.9 + y, 0.32], mouw, hand, dik); arm(g, L, [-0.24, 0.9 + y, 0.32], mouw, hand, dik);
  } else if (o.boog) {
    const mik = actie === 'schiet'; const p = mik ? [0.12, 1.12 + y, 0.56] : [0.46, 0.84 + y, 0.26];
    const b = zet(boog(o.boog === true ? 1 : o.boog, mik && f === 0, o), ...p); if (!mik) b.rotation.set(0.15, 0, 0); g.add(b); arm(g, S, p, mouw, hand, dik);
    arm(g, L, mik ? (f === 0 ? [0.1, 1.12 + y, 0.06] : [-0.16, 1.15 + y, 0.02]) : [-0.42, 0.72 + y, 0.1], mouw, hand, dik);
  } else if (o.kruisboog) {
    const mik = actie === 'schiet', k = kruisboog(!mik || f === 0); zet(k, 0.1, (mik ? 1.14 : 0.92) + y, 0.36); if (!mik) k.rotation.set(0.35, 0.35, 0); g.add(k);
    arm(g, S, [0.12, (mik ? 1.1 : 0.88) + y, 0.24], mouw, hand, dik); arm(g, L, [0.06, (mik ? 1.1 : 0.84) + y, 0.5], mouw, hand, dik);
  } else {
    let hr = [0.42 * br, 0.74 + y, 0.1], hl = [-0.42 * br, 0.74 + y, 0.12], stand = null;
    if (o.wapen) {
      stand = STAND[o.stand || SOORT[o.wapen] || 'kort']; let [p, r] = slaat ? stand.sla[f % 2] : stand.loop;
      if (actie === 'hak') { const [h, hy, hz] = HAK[f % 4]; p = [0.18, hy, hz]; r = [h, 0, -0.08]; }
      const w = groep(WAPEN[o.wapen](o)); w.position.set(p[0] * (br > 1 ? br : 1), p[1] + y, p[2]); w.rotation.set(...r); if (o.wapenMaat) w.scale.setScalar(o.wapenMaat); g.add(w); w.updateMatrix(); hr = w.position.toArray();
      if (stand.twee || actie === 'hak') hl = V([0, -0.17, 0]).applyMatrix4(w.matrix).toArray();
    } else if (slaat || actie === 'hak') { hr = [0.24, 1.05 + y + (f % 2 ? -0.1 : 0.1), 0.45]; hl = [-0.24, 1.0 + y + (f % 2 ? 0.08 : -0.08), 0.45]; }
    const twee = o.wapen && (stand.twee || actie === 'hak');
    if (o.schild && !twee) { const s = SCHILD[o.schild](o); const p = o.schild === 'pavese' ? [-0.36, 0.78, 0.3] : [-0.47, 0.86, 0.22]; zet(s, p[0], p[1] + y, p[2]); s.rotation.y = o.schild === 'pavese' ? 0.15 : -0.35; if (slaat && f % 2) s.position.z += 0.1; g.add(s); hl = [-0.4, 0.86 + y, 0.16]; }
    if (o.links && !twee) { if (slaat && f % 2) hl = [-0.32, 1.02 + y, 0.4]; else hl = [-0.44, 0.8 + y, 0.2]; g.add(zet(HAND[o.links](o), ...hl)); }
    arm(g, S, hr, mouw, hand, dik); arm(g, L, hl, o.mouwL ?? mouw, hand, dik);
  }
  if (o.extra) g.add(o.extra({ fase, actie, f }));
  if (fase !== null && !zit) g.position.y = Math.abs(Math.sin(fase * Math.PI / 2)) * 0.04;
  if (o.schaal) buiten.scale.setScalar(o.schaal);
  return buiten;
}

// ---- dieren ----
export function paard(o = {}, { fase = null } = {}) {
  const g = new THREE.Group(), huid = M(o.vacht ?? 0x8a5230, { ruw: 0.7 }), donker = M(o.manen ?? 0x2a1d14), hoef = M(o.sok ?? 0x1e1612);
  g.add(maat(bol(0.5, huid, 0, 0.98, 0), 0.74, 0.66, 1.3));
  for (const [x, z, d] of [[-0.22, 0.42, 1], [0.22, 0.42, -1], [-0.22, -0.44, -1], [0.22, -0.44, 1]]) {
    const h = fase === null ? 0 : Math.sin(fase * Math.PI / 2 + 0.0001) * 0.5 * d, p = draai(zet(groep(cil(0.14, 0.085, 0.5, huid, 0, -0.25, 0, 10), draai(zet(groep(cil(0.085, 0.065, 0.34, huid, 0, -0.17, 0, 10), cil(0.075, 0.1, 0.12, hoef, 0, -0.36, 0, 10)), 0, -0.47, 0), Math.max(0, -h) * 1.3)), x, 0.88, z), -h); g.add(p);
  }
  g.add(draai(cil(0.15, 0.27, 0.75, huid, 0, 1.36, 0.66, 12), 0.55), draai(maat(bol(0.2, huid, 0, 1.62, 1.04), 0.85, 0.95, 1.7), 0.55), bol(0.03, 0x14100c, 0.15, 1.7, 1.02), bol(0.03, 0x14100c, -0.15, 1.7, 1.02));
  for (const x of [-0.09, 0.09]) g.add(kegel(0.06, 0.16, donker, x, 1.84, 0.92, 6));
  g.add(draai(doos(0.09, 0.64, 0.18, donker, 0, 1.53, 0.49), 0.55), draai(mesh(new THREE.CapsuleGeometry(0.085, 0.55, 4, 8), donker, 0, 0.82, -0.82), -0.35 + (fase ? 0.15 * Math.sin(fase * 1.57) : 0)));
  // hoofdstel en dek
  g.add(draai(ring(0.17, 0.022, M('K'), 0, 1.6, 1.08), 0.55 + Math.PI / 2, 0, 0));
  if (o.dek !== null) g.add(doos(0.9, 0.5, 0.78, M(o.dek ?? 'K', { ruw: 0.7 }), 0, 1.0, 0, 0.05), doos(0.92, 0.05, 0.8, goud(), 0, 0.77, 0));
  if (o.barding) g.add(maat(bol(0.5, staal(o.barding), 0, 1.0, 0.36), 0.8, 0.62, 0.72), draai(doos(0.2, 0.34, 0.07, staal(o.barding), 0, 1.74, 1.18, 0.03), -0.95));
  if (o.gloed) for (const x of [-0.155, 0.155]) g.add(bol(0.042, M(o.gloed, { gloed: 1.2 }), x, 1.7, 1.03));
  return g;
}
export function ruiter(o, houding = {}) {
  const g = groep(paard(o.paard, houding)); const m = mens({ schaal: 0.98, ...o }, { ...houding, fase: null, zit: true }); zet(m, 0, 1.28 + (houding.fase % 2 ? 0.03 : 0), -0.04); g.add(m); return g;
}
export function hond(o = {}, { fase = null, actie = null, f = 0 } = {}) {
  const g = new THREE.Group(), v = M(o.vacht ?? 0x7a6450, { ruw: 0.95 }), s = o.leeuw, zw = fase === null ? 0 : Math.sin(fase * Math.PI / 2 + 0.0001) * 0.6, hap = actie ? (f ? 0.16 : -0.08) : 0;
  g.add(maat(bol(0.26, v, 0, 0.5, 0), 0.82, 0.8, 1.65), maat(bol(0.2, v, 0, 0.54, 0.26), 1, 1.1, 1));
  for (const [x, z, d] of [[-0.12, 0.28, 1], [0.12, 0.28, -1], [-0.12, -0.3, -1], [0.12, -0.3, 1]]) g.add(draai(zet(groep(cil(0.075, 0.05, 0.42, v, 0, -0.2, 0, 8), doos(0.12, 0.07, 0.16, v, 0, -0.42, 0.03)), x, 0.46, z), -zw * d));
  const k = zet(groep(bol(0.17, v), draai(cil(0.065, 0.1, 0.2, v, 0, -0.04, 0.2, 10), Math.PI / 2), bol(0.04, 0x15110e, 0, -0.02, 0.31), bol(0.026, 0x15110e, 0.08, 0.05, 0.14), bol(0.026, 0x15110e, -0.08, 0.05, 0.14)), 0, 0.82, 0.5 + hap);
  if (s) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.add(zet(klomp(0.12, i % 2 ? 0xa8571e : 0x8f4516, 30 + i), Math.sin(a) * 0.2, Math.cos(a) * 0.2, -0.05)); k.add(zet(klomp(0.12, 0x7c3a12, 50 + i), Math.sin(a) * 0.15, Math.cos(a) * 0.15 - 0.03, -0.18)); } k.scale.setScalar(1.05); } else for (const x of [-0.1, 0.1]) k.add(kegel(0.055, 0.15, v, x, 0.19, -0.03, 5));
  g.add(k, draai(ring(0.15, 0.03, M('K'), 0, 0.7, 0.4), Math.PI / 2 - 0.7), staaf([0, 0.58, -0.4], [0, 0.82, -0.68], 0.04, v, 0.025)); if (s) g.add(zet(klomp(0.09, 0x8f4516, 8), 0, 0.85, -0.7), maat(bol(0.27, M('K', { ruw: 0.9 }), 0, 0.51, -0.06), 0.86, 0.84, 0.85));   // dekkleed in de legerkleur
  if (o.schaal) g.scale.setScalar(o.schaal); return g;
}
