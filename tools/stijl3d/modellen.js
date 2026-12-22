import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const M = (kleur, o = {}) => new THREE.MeshStandardMaterial({ color: kleur, roughness: o.ruw ?? 0.75, metalness: o.metaal ?? 0, flatShading: o.vlak ?? false, emissive: o.gloed ? kleur : 0x000000, emissiveIntensity: o.gloed ?? 0 });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const doos = (w, h, d, mat, x, y, z, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z);

// steentextuur: bakstenen op een canvas
function steenTex(basis = '#b9ab8c', rij = 8, breed = 22, seed = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#5a5040'; g.fillRect(0, 0, 256, 256);
  const [r0, g0, b0] = [parseInt(basis.slice(1, 3), 16), parseInt(basis.slice(3, 5), 16), parseInt(basis.slice(5, 7), 16)];
  for (let y = 0, r = 0; y < 256; y += 256 / rij, r++) { for (let x = -(r % 2) * breed / 2; x < 256; x += 256 / (256 / breed)) {
    const j = (rnd() - 0.5) * 36; g.fillStyle = `rgb(${r0 + j},${g0 + j},${b0 + j * 0.8})`; g.beginPath(); g.roundRect(x + 1.2, y + 1.2, 256 / (256 / breed) - 2.4, 256 / rij - 2.4, 3); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function dakTex(basis = '#4f6fa8', seed = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#2b2a35'; g.fillRect(0, 0, 256, 256);
  const [r0, g0, b0] = [parseInt(basis.slice(1, 3), 16), parseInt(basis.slice(3, 5), 16), parseInt(basis.slice(5, 7), 16)];
  for (let y = 0, r = 0; y < 256; y += 32, r++) for (let x = -(r % 2) * 16; x < 256; x += 32) { const j = (rnd() - 0.5) * 30; g.fillStyle = `rgb(${r0 + j},${g0 + j},${b0 + j})`; g.beginPath(); g.roundRect(x + 1.5, y + 1, 29, 30, [2, 2, 12, 12]); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mapMat = (tex, rx, ry, o = {}) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, ...o }); };

export function burcht() {
  const g = new THREE.Group();
  const steen = steenTex('#c0b090', 8, 22, 4);
  const wand = mapMat(steen, 3, 2.2);
  const wandD = mapMat(steen, 1.2, 2.2);
  g.add(doos(3, 2.2, 3, wand, 0, 1.1, 0, 0.05));
  // kantelen langs de bovenrand
  const kr = M(0xb8a888);
  for (let i = -3; i <= 3; i++) for (const [x, z] of [[i * 0.45, 1.4], [i * 0.45, -1.4], [1.4, i * 0.45], [-1.4, i * 0.45]]) g.add(doos(0.26, 0.3, 0.26, kr, x, 2.35, z, 0.03));
  // hoektorens
  const toren = (x, z, r, h) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 20), mapMat(steenTex('#bdae8e', 8, 22, 9), 4, 2.4)); t.position.set(x, h / 2, z); t.castShadow = t.receiveShadow = true; g.add(t);
    const dak = new THREE.Mesh(new THREE.ConeGeometry(r * 1.25, r * 1.9, 20), M(0x3f5f9a, { ruw: 0.55 })); dak.position.set(x, h + r * 0.95, z); dak.castShadow = true; g.add(dak);
    const kr2 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.07, 8, 24), M(0x8f8268)); kr2.rotation.x = Math.PI / 2; kr2.position.set(x, h - 0.05, z); g.add(kr2); };
  for (const [x, z] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) toren(x, z, 0.5, 2.9);
  // donjon met puntdak
  g.add(doos(1.5, 1.5, 1.5, mapMat(steenTex('#c4b494', 8, 22, 6), 1.6, 1.6), 0, 2.95, 0, 0.04));
  const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.3, 4), M(0x3f5f9a, { ruw: 0.55 })); pyr.rotation.y = Math.PI / 4; pyr.position.set(0, 4.35, 0); pyr.castShadow = true; g.add(pyr);
  // poort en ramen
  const gloed = M(0xffc860, { gloed: 0.9 });
  const poort = doos(0.9, 1.25, 0.2, M(0x5a3b22), 0, 0.62, 1.52, 0.1); g.add(poort);
  const boog = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 16, 1, false, 0, Math.PI), M(0x5a3b22)); boog.rotation.set(Math.PI / 2, 0, Math.PI / 2); boog.position.set(0, 1.25, 1.52); g.add(boog);
  for (const x of [-1.0, 1.0]) g.add(doos(0.22, 0.5, 0.1, gloed, x, 1.35, 1.52, 0.1));
  for (const z of [-0.9, 0.9, 0]) g.add(doos(0.1, 0.5, 0.22, gloed, 1.52, 1.35, z, 0.1));
  // banier
  const paal = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6), M(0x4a3320), 0, 5.6, 0); g.add(paal);
  const vlag = mesh(new THREE.BoxGeometry(0.9, 0.55, 0.03), M(0x2f5fc4, { ruw: 0.6 }), 0.47, 6.15, 0); g.add(vlag);
  return g;
}

export function huis(dakKleur = '#4f6fa8') {
  const g = new THREE.Group();
  const pleister = M(0xe2d6b8, { ruw: 0.9 });
  g.add(doos(2.0, 1.1, 1.5, pleister, 0, 0.55, 0, 0.06));
  const hout = M(0x5a3b22);
  for (const x of [-0.99, 0.99]) for (const z of [-0.74, 0.74]) g.add(doos(0.1, 1.1, 0.1, hout, x, 0.55, z, 0.02));
  for (const x of [-0.35, 0.35]) g.add(doos(0.08, 1.1, 0.08, hout, x, 0.55, 0.75, 0.02));
  g.add(doos(0.08, 1.1, 0.08, hout, 1.0, 0.55, 0, 0.02));
  g.add(doos(2.05, 0.09, 0.09, hout, 0, 1.08, 0.75, 0.02)); g.add(doos(2.05, 0.09, 0.09, hout, 0, 0.04, 0.75, 0.02)); g.add(doos(0.09, 0.09, 1.56, hout, 1.0, 1.08, 0, 0.02)); g.add(doos(0.09, 0.09, 1.56, hout, 1.0, 0.04, 0, 0.02));
  for (const z of [-0.74, 0.74]) { g.add(doos(2.05, 0.09, 0.09, hout, 0, 0.55, z, 0.02)); }
  // dak: prisma met pannen
  const shape = new THREE.Shape(); shape.moveTo(-0.95, 0); shape.lineTo(0.95, 0); shape.lineTo(0, 0.95); shape.closePath();
  const tex = dakTex(dakKleur); tex.repeat.set(2.2, 2);
  const dakM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const dak = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), dakM);
  dak.rotation.y = Math.PI / 2; dak.position.set(-0.95, 1.1, 0); dak.scale.set(1.2, 1, 1);
  dak.geometry.translate(0, 0, 0); dak.castShadow = dak.receiveShadow = true; g.add(dak);
  g.add(doos(0.25, 0.7, 0.25, M(0x8f8678), 0.55, 1.8, 0.2, 0.03));
  g.add(doos(0.38, 0.62, 0.08, M(0x6a4526), 0.35, 0.32, 0.77, 0.04));
  const gl = M(0xffc860, { gloed: 0.8 });
  for (const x of [-0.55, 0.9]) { g.add(doos(0.3, 0.3, 0.06, hout, x, 0.62, 0.77, 0.02)); g.add(doos(0.22, 0.22, 0.07, gl, x, 0.62, 0.78, 0.02)); }
  g.add(doos(0.06, 0.35, 0.3, gl, 1.02, 0.62, 0, 0.02));
  return g;
}

export function berk() {
  const g = new THREE.Group();
  const stam = mesh(new THREE.CylinderGeometry(0.1, 0.17, 2.0, 10), M(0xeae6d8), 0, 1.0, 0); g.add(stam);
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), M(0x2b2620), 0, 0.3 + i * 0.3, 0.0));
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const ks = [0xb6cf62, 0xa3c150, 0xc8dc78, 0x93b445];
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = 0.2 + rnd() * 0.55; const m = mesh(new THREE.IcosahedronGeometry(0.42 + rnd() * 0.25, 2), M(ks[i % 4], { ruw: 0.9 }), Math.cos(a) * d, 1.7 + rnd() * 1.0, Math.sin(a) * d); g.add(m); }
  return g;
}
export function dor() {
  const g = new THREE.Group(); const bruin = M(0x5d4630, { ruw: 0.95 });
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.3, 9), bruin, 0, 0.65, 0));
  const tak = (x, y, z, rx, rz, len, r, diep) => { const t = mesh(new THREE.CylinderGeometry(r * 0.6, r, len, 7), bruin, x, y, z); t.rotation.set(rx, 0, rz); g.add(t);
    if (diep > 0) { const ex = x + Math.sin(-rz) * len * 0.5 * 2, ey = y + Math.cos(rz) * Math.cos(rx) * len; tak(x + (-Math.sin(rz)) * len * 0.9, y + Math.cos(rz) * len * 0.9, z + Math.sin(rx) * len * 0.4, rx + 0.5, rz + 0.55, len * 0.7, r * 0.7, diep - 1); tak(x + (-Math.sin(rz)) * len * 0.9, y + Math.cos(rz) * len * 0.9, z, rx - 0.4, rz - 0.6, len * 0.65, r * 0.7, diep - 1); } };
  tak(0, 1.35, 0, 0, 0.5, 0.9, 0.08, 2); tak(0, 1.35, 0, 0.3, -0.5, 0.85, 0.08, 2); tak(0, 1.3, 0, -0.4, 0.05, 0.8, 0.07, 2);
  return g;
}
export function struik() {
  const g = new THREE.Group(); const ks = [0x9a8e4e, 0x8a7f42, 0xa89a58];
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.IcosahedronGeometry(0.3 + (i % 2) * 0.08, 2), M(ks[i % 3], { ruw: 0.95 }), (i - 2) * 0.22, 0.3 + (i % 2) * 0.12, (i % 3 - 1) * 0.2));
  return g;
}
export function boom(soort = 'loof') {
  const g = new THREE.Group();
  const stam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.5, 10), M(soort === 'berk' ? 0xe8e4d6 : 0x6b4a2c)); stam.position.y = 0.75; stam.castShadow = true; g.add(stam);
  const kleuren = soort === 'berk' ? [0xa7c25a, 0x93b04b, 0xbcd36a] : [0x4f8f3a, 0x5aa044, 0x3f7f32];
  const blob = (x, y, z, r, k) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), M(k, { ruw: 0.9, vlak: false })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  blob(0, 2.0, 0, 0.95, kleuren[0]);
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, d = 0.5 + rnd() * 0.5; blob(Math.cos(a) * d, 1.6 + rnd() * 1.0, Math.sin(a) * d, 0.5 + rnd() * 0.3, kleuren[i % 3]); }
  return g;
}

function ridderFiguur(kleur, zit = false, fase = null) {
  const g = new THREE.Group();
  const staal = M(0xb4bfcc, { metaal: 0.55, ruw: 0.35 });
  const team = M(kleur, { ruw: 0.6 });
  const leer = M(0x4a3220);
  if (!zit) [-0.11, 0.11].forEach((x, i) => { const p = new THREE.Group(); p.position.set(x, 0.52, 0); p.rotation.x = Math.sin(fase * Math.PI / 2) * 0.55 * (i ? 1 : -1) * (fase === null ? 0 : 1); p.add(mesh(new THREE.CapsuleGeometry(0.115, 0.26, 6, 12), staal, 0, -0.25, 0)); p.add(mesh(new THREE.SphereGeometry(0.125, 12, 8), leer, 0, -0.47, 0.05)); g.add(p); });
  const y0 = zit ? 0 : 0.52;
  g.add(mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.42, 14), team, 0, y0 + 0.26, 0));
  { const riem = mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20), M(0x3a2a18), 0, y0 + 0.2, 0); riem.rotation.x = Math.PI / 2; g.add(riem); }
  g.add(mesh(new THREE.SphereGeometry(0.24, 16, 12), staal, 0, y0 + 0.55, 0));
  for (const x of [-0.27, 0.27]) g.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), staal, x, y0 + 0.6, 0));
  const hoofd = mesh(new THREE.SphereGeometry(0.2, 18, 14), staal, 0, y0 + 0.9, 0); g.add(hoofd);
  g.add(mesh(new THREE.BoxGeometry(0.26, 0.05, 0.1), M(0x15181e), 0, y0 + 0.9, 0.18));
  const pluim = mesh(new THREE.ConeGeometry(0.07, 0.34, 8), team, 0, y0 + 1.15, -0.03); pluim.rotation.x = -0.4; g.add(pluim);
  // schild
  const sh = new THREE.Shape(); sh.moveTo(-0.17, 0.2); sh.lineTo(0.17, 0.2); sh.lineTo(0.17, 0); sh.lineTo(0, -0.3); sh.lineTo(-0.17, 0); sh.closePath();
  const schild = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), team); schild.position.set(-0.34, y0 + 0.4, 0.1); schild.rotation.y = 0.35; g.add(schild);
  const kruis = M(0xf4efdc); const k1 = doos(0.04, 0.3, 0.02, kruis, -0.34, y0 + 0.4, 0.17, 0.01); k1.rotation.y = 0.35; g.add(k1); const k2 = doos(0.22, 0.04, 0.02, kruis, -0.34, y0 + 0.44, 0.17, 0.01); k2.rotation.y = 0.35; g.add(k2);
  // zwaard
  const zw = mesh(new THREE.BoxGeometry(0.05, 0.62, 0.015), M(0xe6ecf4, { metaal: 0.7, ruw: 0.25 }), 0.36, y0 + 0.75, 0.15); g.add(zw);
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.04, 0.05), M(0xd8b24a, { metaal: 0.5 }), 0.36, y0 + 0.45, 0.15));
  g.add(mesh(new THREE.CapsuleGeometry(0.045, 0.3, 4, 8), staal, 0.32, y0 + 0.45, 0.06));
  return g;
}
export function ridder(kleur = 0x2f5fc4, fase = null) { const g = ridderFiguur(kleur, false, fase); g.scale.set(1.28, 1.05, 1.28); if (fase !== null) g.position.y = Math.abs(Math.sin(fase * Math.PI / 2)) * 0.04; return g; }

export function ruiter(kleur = 0x2f5fc4, fase = null) {
  const g = new THREE.Group();
  const huid = M(0x8a5230, { ruw: 0.7 }), donker = M(0x2a1d14);
  const lijf = mesh(new THREE.SphereGeometry(0.5, 20, 14), huid, 0, 0.95, 0); lijf.scale.set(0.62, 0.6, 1.25); g.add(lijf);
  [[-0.17, 0.4, 1], [0.17, 0.4, -1], [-0.17, -0.42, -1], [0.17, -0.42, 1]].forEach(([x, z, d]) => { const p = new THREE.Group(); p.position.set(x, 0.82, z); p.rotation.x = fase === null ? 0 : Math.sin(fase * Math.PI / 2) * 0.5 * d; p.add(mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.78, 10), huid, 0, -0.4, 0)); p.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.1, 10), donker, 0, -0.78, 0)); g.add(p); });
  const hals = mesh(new THREE.CylinderGeometry(0.11, 0.2, 0.7, 10), huid, 0, 1.3, 0.62); hals.rotation.x = 0.5; g.add(hals);
  const kop = mesh(new THREE.SphereGeometry(0.17, 14, 10), huid, 0, 1.55, 0.95); kop.scale.set(0.8, 0.9, 1.6); kop.rotation.x = 0.5; g.add(kop);
  g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), donker, 0.08, 1.75, 0.85)); g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 6), donker, -0.08, 1.75, 0.85));
  const manen = mesh(new THREE.BoxGeometry(0.06, 0.55, 0.12), donker, 0, 1.45, 0.48); manen.rotation.x = 0.5; g.add(manen);
  const staart = mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), donker, 0, 0.85, -0.7); staart.rotation.x = -0.4; g.add(staart);
  const dek = mesh(new THREE.BoxGeometry(0.62, 0.05, 0.6), M(kleur), 0, 1.18, 0); g.add(dek);
  const r = ridderFiguur(kleur, true, null); r.position.set(0, 1.2, -0.02); r.scale.set(1.05, 0.92, 1.05); g.add(r);
  const lans = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.8), M(0x5a3d22), 0.34, 1.9, 0.5); lans.rotation.x = 1.0; g.add(lans);
  const wimpel = mesh(new THREE.BoxGeometry(0.02, 0.18, 0.3), M(kleur), 0.34, 2.58, 1.05); g.add(wimpel);
  return g;
}
