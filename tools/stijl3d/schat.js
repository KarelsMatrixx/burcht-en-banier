// De Treasury van de Store: stapels Crowns en diamanten, van een handvol tot een volle schatkist.
import { THREE, M, goud, groep, mesh, draai, zet, maat, doos, cil, bol, ring, kegel, planken, toeval } from './basis.js';

const MUNTGOUD = () => M(0xf2c23e, { metaal: 0.35, ruw: 0.32 });
const munt = (x, y, z, a = 0, b = 0, r = 0.085) => draai(zet(groep(cil(r, r, 0.03, MUNTGOUD(), 0, 0, 0, 20), cil(r * 0.72, r * 0.72, 0.036, 0xd99a22, 0, 0, 0, 18), cil(r * 0.3, r * 0.3, 0.042, 0xffe07a, 0, 0, 0, 5)), x, y, z), a, 0, b);
const steentje = (x, y, z, r, zaad) => { const t = toeval(zaad), g = groep(mesh(new THREE.CylinderGeometry(r * 0.55, r, r * 0.45, 8), M([0x7fd0f6, 0x58b4ea, 0xa8e4fb][zaad % 3], { ruw: 0.12, metaal: 0.1 }), 0, r * 0.22, 0), mesh(new THREE.ConeGeometry(r, r * 1.15, 8), M([0x3f9ade, 0x3488cf, 0x62b8ec][zaad % 3], { ruw: 0.12, metaal: 0.1 }), 0, -r * 0.57, 0)); g.children[1].rotation.x = Math.PI; g.traverse((m) => { if (m.material) m.material.flatShading = true; }); return draai(zet(g, x, y, z), (t() - 0.5) * 1.6, t() * 6, (t() - 0.5) * 1.6); };
// Een hoop: een bult met losse stukken eroverheen.
function hoop(n, r, h, zaad, soort) {
  const t = toeval(zaad), g = groep();
  if (h > 0.08) g.add(maat(bol(r * 0.8, soort === 'munt' ? 0xc98a1e : 0x2f78b8, 0, 0, 0), 1, h / r * 0.9, 1));
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + t() * 0.4, d = Math.sqrt((i + 0.5) / n), x = Math.cos(a) * d * r, z = Math.sin(a) * d * r, y = h * Math.sqrt(Math.max(0, 1 - d * d * 0.98)) + 0.02; g.add(soort === 'munt' ? munt(x, y, z, (t() - 0.5) * 0.9 + z / r * 0.6 * (h > 0.1), (t() - 0.5) * 0.9 - x / r * 0.6 * (h > 0.1)) : steentje(x, y + 0.03, z, 0.07 + t() * 0.035, i + zaad)); }
  return g;
}
function kroon(s = 1) {
  const g = groep(cil(0.2, 0.21, 0.1, goud(), 0, 0.05, 0, 28), ring(0.21, 0.018, 0xffdf7a, 0, 0.01, 0), ring(0.21, 0.014, 0xffdf7a, 0, 0.1, 0), cil(0.17, 0.17, 0.05, 0x9c2230, 0, 0.12, 0, 20));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2, h = i % 2 ? 0.11 : 0.17; g.add(kegel(0.055, h, goud(), x, 0.1 + h / 2, z, 4), bol(0.028, i % 2 ? 0xfff0c0 : 0xd22f3c, x, 0.11 + h, z), bol(0.026, i % 2 ? 0x3f8fe0 : 0xd22f3c, Math.cos(a) * 0.21, 0.055, Math.sin(a) * 0.21)); }
  return maat(g, s);
}
function zak(kleur, soort, s = 1) {
  const pts = [[0.02, 0], [0.24, 0.02], [0.32, 0.14], [0.31, 0.28], [0.22, 0.4], [0.13, 0.47], [0.2, 0.56], [0.17, 0.57]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = groep(mesh(new THREE.LatheGeometry(pts, 22), M(kleur, { ruw: 0.9 })), ring(0.135, 0.022, goud(), 0, 0.465, 0), bol(0.035, goud(), 0.13, 0.45, 0.1));
  const m = soort === 'munt' ? munt(0.23, 0.22, 0.23, 1.15, -0.55, 0.1) : zet(steentje(0, 0, 0, 0.09, 4), 0.25, 0.22, 0.25); g.add(m);
  g.add(maat(zet(hoop(10, 0.15, 0.05, 5, soort), 0, 0.53, 0), 1)); return maat(g, s);
}
function schatkist(soort, s = 1) {
  const hout = planken(soort === 'munt' ? 0x9a6236 : 0x4c5f8c, { n: 4, liggend: true }), b = 0.86, d = 0.56, h = 0.34, g = groep(doos(b, h, d, hout, 0, h / 2, 0, 0.02));
  for (const x of [-b / 2 + 0.05, b / 2 - 0.05, -0.14, 0.14]) g.add(doos(0.06, h + 0.02, d + 0.03, goud(), x, h / 2, 0, 0.01));
  g.add(doos(b + 0.03, 0.05, d + 0.03, goud(), 0, h, 0, 0.01), doos(0.13, 0.15, 0.03, 0xffdc70, 0, h - 0.05, d / 2 + 0.02, 0.02), bol(0.022, 0x3a2614, 0, h - 0.05, d / 2 + 0.036));
  const deksel = groep(); const boog = mesh(new THREE.CylinderGeometry(d / 2, d / 2, b, 20, 1, false, 0, Math.PI), hout); boog.rotation.z = Math.PI / 2; boog.rotation.y = 0; deksel.add(boog);
  for (const x of [-b / 2 + 0.05, b / 2 - 0.05, 0]) { const r = mesh(new THREE.CylinderGeometry(d / 2 + 0.015, d / 2 + 0.015, 0.06, 20, 1, false, 0, Math.PI), goud(), x, 0, 0); r.rotation.z = Math.PI / 2; deksel.add(r); }
  deksel.traverse((m) => { if (m.material) m.material.side = THREE.DoubleSide; });
  const sch = groep(zet(deksel, 0, 0, d / 2)); sch.position.set(0, h + 0.02, -d / 2); sch.rotation.x = -1.25; g.add(sch);
  g.add(maat(zet(hoop(soort === 'munt' ? 34 : 40, 0.4, 0.17, 9, soort), 0, h - 0.02, 0), 0.98, 1, 0.62)); return maat(g, s);
}
const om = (g) => groep(maat(draai(g, 0, 0.36, 0), 1.0));
export const BUIT = [
  () => om(groep(hoop(16, 0.34, 0.07, 3, 'munt'), draai(zet(kroon(1.1), 0, 0.12, 0), 0.12, 0, -0.1))),
  () => om(groep(zak(0x9c3a34, 'munt', 1.05), zet(hoop(12, 0.26, 0.03, 6, 'munt'), 0.3, 0, 0.32))),
  () => om(groep(schatkist('munt', 0.95), zet(hoop(11, 0.24, 0.03, 8, 'munt'), 0.2, 0, 0.5))),
  () => om(groep(zak(0x35589c, 'munt', 1.05), zet(hoop(16, 0.3, 0.06, 6, 'munt'), 0.28, 0, 0.3))),
  () => om(groep(schatkist('munt', 1.05), zet(hoop(20, 0.34, 0.06, 8, 'munt'), 0.18, 0, 0.54), draai(zet(kroon(0.75), 0.02, 0.56, 0.05), 0.2, 0, -0.15))),
  () => om(groep(hoop(190, 0.78, 0.34, 11, 'munt'), draai(zet(schatkist('munt', 0.85), 0, 0.2, -0.12), 0.05, 0, 0.06), draai(zet(kroon(1.0), -0.42, 0.24, 0.38), 0.3, 0, 0.2), zet(zak(0x9c3a34, 'munt', 0.62), 0.5, 0.12, 0.26))),
  () => om(hoop(13, 0.28, 0.1, 13, 'steen')),
  () => om(groep(zak(0x4a3a7a, 'steen', 1.05), zet(hoop(11, 0.24, 0.03, 16, 'steen'), 0.3, 0, 0.32))),
  () => om(groep(schatkist('steen', 1.0), zet(hoop(14, 0.28, 0.03, 18, 'steen'), 0.2, 0, 0.54))),
];
