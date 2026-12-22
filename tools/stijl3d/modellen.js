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

export function burcht(team = 0x2f5fc4, dakk = 0x3f5f9a) {
  const g = new THREE.Group();
  const wand = mapMat(steenTex('#c4b494', 5, 40, 4), 1.3, 1.0);
  g.add(doos(3, 2.2, 3, wand, 0, 1.1, 0, 0.05));
  // sokkel
  g.add(doos(3.12, 0.22, 3.12, M(0x8f846c), 0, 0.11, 0, 0.04));
  // kantelen langs de bovenrand: grote blokken
  const kr = M(0xc2b494);
  for (let i = -2; i <= 2; i++) for (const [x, z] of [[i * 0.62, 1.42], [i * 0.62, -1.42], [1.42, i * 0.62], [-1.42, i * 0.62]]) g.add(doos(0.34, 0.36, 0.34, kr, x, 2.38, z, 0.035));
  const toren = (x, z, r, h) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 20), mapMat(steenTex('#c0b090', 5, 40, 9), 2, 1.1)); t.position.set(x, h / 2, z); t.castShadow = t.receiveShadow = true; g.add(t);
    const dak = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, r * 2.0, 20), M(dakk, { ruw: 0.55 })); dak.position.set(x, h + r * 1.0, z); dak.castShadow = true; g.add(dak);
    const kr2 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, 0.09, 8, 24), M(0x9a8d72)); kr2.rotation.x = Math.PI / 2; kr2.position.set(x, h - 0.06, z); g.add(kr2);
    const fl = doos(0.12, 0.32, 0.1, M(0xffc860, { gloed: 0.9 }), x + (x > 0 ? 0.28 : -0.28), h * 0.62, z + (z > 0 ? 0.42 : -0.42), 0.04); fl.rotation.y = Math.atan2(x, z) * 0.7; g.add(fl); };
  for (const [x, z] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) toren(x, z, 0.52, 2.9);
  // donjon met puntdak
  g.add(doos(1.5, 1.5, 1.5, mapMat(steenTex('#c8b898', 5, 40, 6), 0.8, 0.8), 0, 2.95, 0, 0.04));
  const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.35, 4), M(dakk, { ruw: 0.55 })); pyr.rotation.y = Math.PI / 4; pyr.position.set(0, 4.38, 0); pyr.castShadow = true; g.add(pyr);
  // poort: stenen kader, donkere opening, houten deur, alles op één lijn
  const boog = (w, h) => { const sh = new THREE.Shape(); const r = w / 2; sh.moveTo(-r, 0); sh.lineTo(-r, h - r); sh.absarc(0, h - r, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.closePath(); return sh; };
  const kader = new THREE.Mesh(new THREE.ExtrudeGeometry(boog(1.15, 1.5), { depth: 0.12, bevelEnabled: false }), M(0xd8cdb0)); kader.position.set(0, 0.2, 1.5); kader.castShadow = true; g.add(kader);
  const gat = new THREE.Mesh(new THREE.ExtrudeGeometry(boog(0.9, 1.35), { depth: 0.14, bevelEnabled: false }), M(0x1b1410)); gat.position.set(0, 0.2, 1.54); g.add(gat);
  const deur = new THREE.Mesh(new THREE.ExtrudeGeometry(boog(0.84, 1.28), { depth: 0.08, bevelEnabled: false }), mapMat(planken(), 1, 1)); deur.position.set(0, 0.2, 1.58); g.add(deur);
  for (const y of [0.55, 1.0]) g.add(doos(0.84, 0.06, 0.04, M(0x2a2420, { metaal: 0.5 }), 0, y, 1.68, 0.01));
  // ramen
  const gloed = M(0xffc860, { gloed: 0.9 });
  for (const x of [-1.0, 1.0]) { g.add(doos(0.34, 0.6, 0.1, M(0xd8cdb0), x, 1.5, 1.51, 0.03)); g.add(doos(0.2, 0.46, 0.12, gloed, x, 1.5, 1.53, 0.03)); }
  for (const z of [-0.9, 0, 0.9]) { g.add(doos(0.1, 0.6, 0.34, M(0xd8cdb0), 1.51, 1.5, z, 0.03)); g.add(doos(0.12, 0.46, 0.2, gloed, 1.53, 1.5, z, 0.03)); }
  // banier
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7), M(0x4a3320), 0, 5.6, 0));
  g.add(mesh(new THREE.BoxGeometry(1.0, 0.6, 0.03), M(team, { ruw: 0.6 }), 0.52, 6.15, 0));
  return g;
}
function planken() { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#6b4524' : '#5d3c1f'; g.fillRect(i * 21.4, 0, 21, 128); g.fillStyle = '#2a1a0c'; g.fillRect(i * 21.4, 0, 1.6, 128); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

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


function gevarieerd(geo, kleur, sterkte, seed, onder = 0.55) {
  const p = geo.attributes.position, n = geo.attributes.normal; let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const k = []; const c = new THREE.Color(kleur); geo = geo.toNonIndexed(); const p2 = geo.attributes.position; const n2 = geo.attributes.normal;
  for (let i = 0; i < p2.count; i += 3) { const j = (rnd() - 0.5) * 0.25; for (let v = 0; v < 3; v++) { const ny = n2.getY(i + v); const f = onder + (1 - onder) * Math.min(1, Math.max(0, (ny + 0.6) / 1.4)); k.push(c.r * f * (1 + j), c.g * f * (1 + j), c.b * f * (1 + j)); } }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); geo.computeVertexNormals(); return geo;
}
function lof(r, kleur, seed) {
  let geo = new THREE.IcosahedronGeometry(r, 1);
  const p = geo.attributes.position; let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const map = new Map();
  for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); if (!map.has(key)) map.set(key, 1 + (rnd() - 0.5) * 0.35); const f = map.get(key); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.9, p.getZ(i) * f); }
  geo.computeVertexNormals(); return gevarieerd(geo, kleur, 0.2, seed);
}
const vm = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
export function berk() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.13, 0.22, 2.1, 10), M(0xeae6d8), 0, 1.05, 0));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), M(0x2b2620), 0, 0.3 + i * 0.32, 0));
  let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const ks = [0xb6cf62, 0xa0bd4c, 0xc8dc78, 0x8fb040];
  g.add(mesh(lof(0.75, ks[0], 3), vm(), 0, 2.4, 0));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(), d = 0.55 + rnd() * 0.3; g.add(mesh(lof(0.45 + rnd() * 0.2, ks[i % 4], 10 + i), vm(), Math.cos(a) * d, 1.75 + rnd() * 1.1, Math.sin(a) * d)); }
  return g;
}
function tak(len, r, diep, rnd) {
  const g = new THREE.Group();
  const c = mesh(new THREE.CylinderGeometry(r * 0.62, r, len, 7), M(0x5d4630, { ruw: 0.95 }), 0, len / 2, 0); g.add(c);
  if (diep > 0) for (const sgn of [-1, 1]) { const k = tak(len * 0.72, r * 0.68, diep - 1, rnd); k.position.y = len * (0.82 + rnd() * 0.15); k.rotation.z = sgn * (0.5 + rnd() * 0.4); k.rotation.y = rnd() * 6.28; g.add(k); }
  if (diep > 0) { const top = tak(len * 0.7, r * 0.66, diep - 1, rnd); top.position.y = len; top.rotation.z = (rnd() - 0.5) * 0.3; g.add(top); }
  return g;
}
export function dor() {
  const g = new THREE.Group(); let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const t = tak(1.35, 0.2, 3, rnd); g.add(t);
  return g;
}
export function struik() {
  const g = new THREE.Group(); const ks = [0xa39648, 0x8e8340, 0xb2a45a];
  for (let i = 0; i < 6; i++) g.add(mesh(lof(0.34 + (i % 2) * 0.1, ks[i % 3], 30 + i), vm(), (i - 2.5) * 0.24, 0.3 + (i % 2) * 0.14, (i % 3 - 1) * 0.22));
  return g;
}
export function boom() { return berk(); }

function ridderFiguur(kleur, zit = false, fase = null, slag = null) {
  const g = new THREE.Group();
  const staal = M(0x9aa6b6, { metaal: 0.65, ruw: 0.38 });
  const donker = M(0x5a6475, { metaal: 0.6, ruw: 0.45 });
  const team = M(kleur, { ruw: 0.6 });
  const leer = M(0x3d2a1a);
  const goud = M(0xd8b24a, { metaal: 0.6, ruw: 0.35 });
  const y0 = zit ? 0 : 0.55;
  if (!zit) [-0.15, 0.15].forEach((x, i) => { const p = new THREE.Group(); p.position.set(x, 0.55, 0); p.rotation.x = fase === null ? 0 : Math.sin(fase * Math.PI / 2) * 0.55 * (i ? 1 : -1);
    p.add(mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.5, 10), staal, 0, -0.27, 0)); p.add(doos(0.26, 0.14, 0.36, leer, 0, -0.52, 0.05, 0.05)); p.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), donker, 0, -0.3, 0.08)); g.add(p); });
  // romp: borstpantser met tabberd in teamkleur
  g.add(doos(0.56, 0.52, 0.34, staal, 0, y0 + 0.28, 0, 0.1));
  const tab = doos(0.44, 0.56, 0.38, team, 0, y0 + 0.22, 0, 0.05); g.add(tab);
  g.add(doos(0.46, 0.06, 0.4, M(0x3a2a18), 0, y0 + 0.17, 0, 0.02));
  // mantel
  const mantel = doos(0.5, 0.62, 0.05, team, 0, y0 + 0.36, -0.22, 0.02); mantel.rotation.x = 0.12; g.add(mantel);
  // schouders: stalen schouderstukken
  for (const x of [-0.36, 0.36]) { g.add(mesh(new THREE.SphereGeometry(0.17, 14, 10), donker, x, y0 + 0.5, 0)); g.add(mesh(new THREE.SphereGeometry(0.12, 10, 8), staal, x, y0 + 0.58, 0)); }
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), donker, 0, y0 + 0.6, 0));
  // helm met vizier en kam
  g.add(mesh(new THREE.SphereGeometry(0.25, 18, 14), staal, 0, y0 + 0.86, 0));
  g.add(doos(0.36, 0.08, 0.12, M(0x0e1014), 0, y0 + 0.86, 0.2, 0.02));
  g.add(doos(0.06, 0.2, 0.1, M(0x0e1014), 0, y0 + 0.75, 0.22, 0.02));
  const kam = doos(0.07, 0.22, 0.5, team, 0, y0 + 1.1, -0.02, 0.03); kam.rotation.x = -0.15; g.add(kam);
  { const band = mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 20), goud, 0, y0 + 0.95, 0); band.rotation.x = Math.PI / 2; g.add(band); }
  // schild: groot en zichtbaar, aan de linkerarm
  const sh = new THREE.Shape(); sh.moveTo(-0.26, 0.34); sh.lineTo(0.26, 0.34); sh.lineTo(0.26, 0.04); sh.quadraticCurveTo(0.2, -0.3, 0, -0.42); sh.quadraticCurveTo(-0.2, -0.3, -0.26, 0.04); sh.closePath();
  const schild = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), team); schild.position.set(-0.5, y0 + 0.28, 0.14); schild.rotation.y = 0.5; g.add(schild);
  const rand = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), goud); rand.scale.set(1.06, 1.06, 1); rand.position.set(-0.5, y0 + 0.28, 0.13); rand.rotation.y = 0.5; g.add(rand);
  const kruis = M(0xf4efdc); const a = doos(0.07, 0.46, 0.04, kruis, -0.46, y0 + 0.28, 0.27, 0.01); a.rotation.y = 0.5; g.add(a); const b2 = doos(0.3, 0.07, 0.04, kruis, -0.46, y0 + 0.36, 0.27, 0.01); b2.rotation.y = 0.5; g.add(b2);
  // zwaardarm met lang breed zwaard, schuin omhoog
  const arm = new THREE.Group(); arm.position.set(0.36, y0 + 0.48, 0.04); arm.rotation.set(slag === 0 ? -2.6 : slag === 1 ? -1.5 : -0.9, 0, -0.25); g.add(arm);
  arm.add(mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.42, 9), staal, 0, -0.2, 0));
  const zwaard = new THREE.Group(); zwaard.position.set(0, -0.44, 0); zwaard.rotation.x = slag === 0 ? 2.0 : slag === 1 ? 2.9 : 0.9; arm.add(zwaard);
  zwaard.add(mesh(new THREE.SphereGeometry(0.085, 10, 8), donker, 0, 0, 0));
  zwaard.add(doos(0.13, 0.95, 0.04, M(0xf4f7fb, { metaal: 0.25, ruw: 0.35 }), 0, 0.55, 0, 0.01));
  zwaard.add(doos(0.3, 0.06, 0.07, goud, 0, 0.1, 0, 0.02));
  zwaard.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), leer, 0, -0.04, 0));
  return g;
}
export function ridder(kleur = 0x2f5fc4, fase = null, slag = null) { const g = ridderFiguur(kleur, false, fase, slag); g.scale.set(1.12, 1.0, 1.12); if (fase !== null) g.position.y = Math.abs(Math.sin(fase * Math.PI / 2)) * 0.04; return g; }

export function ruiter(kleur = 0x2f5fc4, fase = null, slag = null) {
  const g = new THREE.Group();
  const huid = M(0x8a5230, { ruw: 0.7 }), donker = M(0x2a1d14), hoef = M(0x1e1612);
  const lijf = mesh(new THREE.SphereGeometry(0.5, 22, 16), huid, 0, 0.98, 0); lijf.scale.set(0.74, 0.66, 1.3); g.add(lijf);
  [[-0.22, 0.42, 1], [0.22, 0.42, -1], [-0.22, -0.44, -1], [0.22, -0.44, 1]].forEach(([x, z, d]) => { const p = new THREE.Group(); p.position.set(x, 0.86, z); p.rotation.x = fase === null ? 0 : Math.sin(fase * Math.PI / 2) * 0.5 * d;
    p.add(mesh(new THREE.CylinderGeometry(0.14, 0.085, 0.5, 10), huid, 0, -0.25, 0)); p.add(mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.34, 10), huid, 0, -0.62, 0)); p.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 10), hoef, 0, -0.84, 0)); g.add(p); });
  const hals = mesh(new THREE.CylinderGeometry(0.15, 0.27, 0.75, 12), huid, 0, 1.36, 0.66); hals.rotation.x = 0.55; g.add(hals);
  const kop = mesh(new THREE.SphereGeometry(0.2, 16, 12), huid, 0, 1.62, 1.04); kop.scale.set(0.85, 0.95, 1.7); kop.rotation.x = 0.55; g.add(kop);
  g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), donker, 0.09, 1.84, 0.92)); g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), donker, -0.09, 1.84, 0.92));
  const manen = mesh(new THREE.BoxGeometry(0.08, 0.62, 0.16), donker, 0, 1.52, 0.5); manen.rotation.x = 0.55; g.add(manen);
  const staart = mesh(new THREE.CapsuleGeometry(0.08, 0.55, 4, 8), donker, 0, 0.82, -0.82); staart.rotation.x = -0.35; g.add(staart);
  // paardendek in teamkleur, hangt over de flanken
  g.add(doos(0.9, 0.5, 0.78, M(kleur, { ruw: 0.65 }), 0, 1.0, 0.0, 0.05));
  g.add(doos(0.92, 0.05, 0.8, M(0xd8b24a, { metaal: 0.4 }), 0, 0.77, 0.0, 0.02));
  const r = ridderFiguur(kleur, true, null, slag); r.position.set(0, 1.18, -0.02); r.scale.set(1.0, 0.92, 1.0); g.add(r);
  // lans met wimpel
  const lans = new THREE.Group(); lans.position.set(0.42, 1.4, 0.1); lans.rotation.x = 1.05; g.add(lans);
  lans.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.0), M(0x5a3d22), 0, 0.3, 0));
  lans.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 6), M(0xe8edf4, { metaal: 0.7 }), 0, 1.4, 0));
  lans.add(doos(0.02, 0.2, 0.42, M(kleur), 0, 1.18, -0.22, 0.01));
  return g;
}

// ---- mensen met een gezicht ----
const HUID = 0xe0a97e;
function hoofd(y, haar, baard) {
  const h = new THREE.Group(); h.position.y = y;
  h.add(mesh(new THREE.SphereGeometry(0.21, 18, 14), M(HUID, { ruw: 0.8 }), 0, 0, 0));
  h.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), M(0xd3946a), 0, -0.02, 0.215));
  for (const x of [-0.08, 0.08]) { h.add(mesh(new THREE.SphereGeometry(0.027, 8, 6), M(0x1b1512), x, 0.03, 0.195)); h.add(doos(0.085, 0.022, 0.03, M(haar), x, 0.085, 0.195, 0.008)); }
  if (baard) { const b = mesh(new THREE.SphereGeometry(0.185, 16, 12), M(baard, { ruw: 0.95 }), 0, -0.115, 0.055); b.scale.set(1, 0.8, 0.95); h.add(b); h.add(doos(0.15, 0.035, 0.05, M(baard), 0, -0.07, 0.205, 0.012)); }
  return h;
}
function been(g, x, i, fase, hoog, stof, laars, dik = 0.12) {
  const p = new THREE.Group(); p.position.set(x, hoog, 0); p.rotation.x = fase === null ? 0 : Math.sin(fase * Math.PI / 2) * 0.55 * (i ? 1 : -1);
  p.add(mesh(new THREE.CylinderGeometry(dik, dik * 0.85, hoog - 0.1, 10), stof, 0, -(hoog - 0.1) / 2, 0));
  p.add(mesh(new THREE.CylinderGeometry(dik * 1.08, dik, 0.2, 10), laars, 0, -hoog + 0.2, 0));
  p.add(doos(dik * 2, 0.13, 0.34, laars, 0, -hoog + 0.065, 0.05, 0.05)); g.add(p);
}
// arm van schouder naar hand; geeft niets terug, tekent mouw en hand
function arm(g, van, naar, stof, hand, dik = 0.075) {
  const a = new THREE.Vector3(...van), b = new THREE.Vector3(...naar), d = b.clone().sub(a), l = d.length();
  const m = mesh(new THREE.CylinderGeometry(dik * 0.85, dik, l, 10), stof); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m);
  g.add(mesh(new THREE.SphereGeometry(dik * 1.02, 10, 8), hand, ...naar));
}
function eikenblad() { const s = new THREE.Shape(); s.moveTo(0, -0.13); for (const [x, y] of [[0.05, -0.05], [0.1, -0.06], [0.07, 0], [0.12, 0.03], [0.06, 0.06], [0.05, 0.11], [0, 0.15], [-0.05, 0.11], [-0.06, 0.06], [-0.12, 0.03], [-0.07, 0], [-0.1, -0.06], [-0.05, -0.05]]) s.lineTo(x, y); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); }

// Koning Karel: kort donker haar, gouden band, baard, stalen kraag, blauwe tabberd met gouden eikenblad, mantel, rouwband, tweehandig zwaard.
export function koning(kleur = 0x2f5fc4, fase = null, slag = null) {
  const g = new THREE.Group(); const f = new THREE.Group(); g.add(f);
  const staal = M(0xaab5c4, { metaal: 0.45, ruw: 0.38 }), team = M(kleur, { ruw: 0.7 }), goud = M(0xe6bb48, { metaal: 0.35, ruw: 0.4 }), leer = M(0x3d2a1a);
  const mantelK = new THREE.MeshStandardMaterial({ color: new THREE.Color(kleur).multiplyScalar(0.6), roughness: 0.85, side: THREE.DoubleSide });
  [-0.14, 0.14].forEach((x, i) => been(f, x, i, fase, 0.6, staal, leer));
  // mantel: wijd uitlopend achter het lijf
  const mantel = mesh(new THREE.CylinderGeometry(0.3, 0.5, 1.05, 18, 1, true, Math.PI * 0.5, Math.PI), mantelK, 0, 0.72, -0.05); f.add(mantel);
  const zoom = mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 20, Math.PI), goud, 0, 0.2, -0.05); zoom.rotation.x = -Math.PI / 2; f.add(zoom);
  f.add(doos(0.58, 0.55, 0.36, staal, 0, 0.95, 0, 0.12));
  f.add(doos(0.42, 0.5, 0.41, team, 0, 0.95, 0, 0.06));
  const rok = mesh(new THREE.CylinderGeometry(0.27, 0.36, 0.42, 16), team, 0, 0.56, 0); rok.scale.z = 0.8; f.add(rok);
  const rz = mesh(new THREE.TorusGeometry(0.36, 0.024, 6, 24), goud, 0, 0.36, 0); rz.rotation.x = Math.PI / 2; rz.scale.y = 0.8; f.add(rz);
  f.add(doos(0.6, 0.075, 0.44, leer, 0, 0.76, 0, 0.03)); f.add(doos(0.11, 0.1, 0.04, goud, 0, 0.76, 0.225, 0.02));
  const blad = mesh(eikenblad(), goud, 0, 0.99, 0.205); f.add(blad);
  const kraag = mesh(new THREE.CylinderGeometry(0.16, 0.29, 0.16, 16), staal, 0, 1.24, 0); f.add(kraag);
  for (const x of [-0.35, 0.35]) { const s = mesh(new THREE.SphereGeometry(0.165, 14, 10), staal, x, 1.14, 0); s.scale.y = 0.85; f.add(s); }
  // hoofd
  const h = hoofd(1.5, 0x4a2f1e, 0x5a3a26);
  const haar = mesh(new THREE.SphereGeometry(0.232, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M(0x4a2f1e, { ruw: 0.95 }), 0, 0.055, -0.03); h.add(haar);
  const achter = mesh(new THREE.SphereGeometry(0.215, 14, 10), M(0x4a2f1e, { ruw: 0.95 }), 0, -0.01, -0.05); h.add(achter);
  const kroon = mesh(new THREE.CylinderGeometry(0.238, 0.232, 0.06, 20, 1, false), goud, 0, 0.12, -0.02); h.add(kroon);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const p = mesh(new THREE.ConeGeometry(0.035, 0.1, 4), goud, Math.sin(a) * 0.222, 0.19, Math.cos(a) * 0.222 - 0.02); h.add(p); }
  f.add(h);
  // tweehandig zwaard, beide handen aan het gevest
  const zw = new THREE.Group(); const stand = slag === 0 ? [[0.12, 1.42, 0.3], -0.75, -0.1] : slag === 1 ? [[0.12, 0.98, 0.45], 1.35, 0] : [[0.24, 0.86, 0.36], 0.12, -0.24];
  zw.position.set(...stand[0]); zw.rotation.set(stand[1], 0, stand[2]);
  zw.add(doos(0.14, 1.15, 0.04, M(0xf4f7fb, { metaal: 0.25, ruw: 0.3 }), 0, 0.78, 0, 0.015)); const punt = mesh(new THREE.ConeGeometry(0.098, 0.18, 4), M(0xf4f7fb, { metaal: 0.25, ruw: 0.3 }), 0, 1.43, 0); punt.rotation.y = Math.PI / 4; punt.scale.z = 0.3; zw.add(punt);
  zw.add(doos(0.035, 1.0, 0.05, M(0xaab4c2), 0, 0.72, 0, 0.01));
  zw.add(doos(0.46, 0.07, 0.08, goud, 0, 0.18, 0, 0.025)); zw.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), leer, 0, 0, 0)); zw.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), goud, 0, -0.2, 0));
  zw.updateMatrix(); f.add(zw);
  const h1 = new THREE.Vector3(0, 0.08, 0).applyMatrix4(zw.matrix).toArray(), h2 = new THREE.Vector3(0, -0.09, 0).applyMatrix4(zw.matrix).toArray();
  arm(f, [0.36, 1.1, 0.02], h1, staal, leer, 0.088); arm(f, [-0.36, 1.1, 0.02], h2, staal, leer, 0.088);
  // zwarte rouwband om de linkerarm
  const a0 = new THREE.Vector3(-0.36, 1.1, 0.02), dir = new THREE.Vector3(...h2).sub(a0); const rb = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 12), M(0x15151a)); rb.position.copy(a0).addScaledVector(dir, 0.33); rb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); f.add(rb);
  if (fase !== null) g.position.y = Math.abs(Math.sin(fase * Math.PI / 2)) * 0.04;
  return g;
}

// Boer: strohoed met band in teamkleur, kiel, halsdoek, hooivork.
export function boer(kleur = 0x2f5fc4, fase = null) {
  const g = new THREE.Group(); const kiel = M(0xb88e5e, { ruw: 0.95 }), broek = M(0x6a5438, { ruw: 0.95 }), leer = M(0x3d2a1a), stro = M(0xe3c063, { ruw: 0.95 }), team = M(kleur), hout = M(0x6e4a2a), huid = M(HUID);
  [-0.12, 0.12].forEach((x, i) => been(g, x, i, fase, 0.55, broek, leer, 0.11));
  const lijf = mesh(new THREE.CylinderGeometry(0.23, 0.31, 0.68, 14), kiel, 0, 0.8, 0); lijf.scale.z = 0.82; g.add(lijf);
  g.add(mesh(new THREE.SphereGeometry(0.235, 14, 10), kiel, 0, 1.1, 0)).children.at(-1).scale.set(1.15, 0.6, 0.85);
  const riem = mesh(new THREE.CylinderGeometry(0.285, 0.29, 0.07, 14), leer, 0, 0.74, 0); riem.scale.z = 0.84; g.add(riem);
  const doek = mesh(new THREE.TorusGeometry(0.15, 0.06, 8, 16), team, 0, 1.2, 0.01); doek.rotation.x = Math.PI / 2; g.add(doek);
  const slip = mesh(new THREE.ConeGeometry(0.12, 0.2, 3), team, 0, 1.09, 0.19); slip.rotation.set(Math.PI, 0, 0); slip.scale.z = 0.3; g.add(slip);
  const h = hoofd(1.42, 0x6b4528, null);
  h.add(mesh(new THREE.SphereGeometry(0.212, 14, 10), M(0x6b4528), 0, 0.01, -0.03));
  const rand = mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.045, 20), stro, 0, 0.13, -0.02); rand.rotation.x = -0.08; h.add(rand);
  h.add(mesh(new THREE.CylinderGeometry(0.17, 0.225, 0.2, 16), stro, 0, 0.24, -0.03)); h.add(mesh(new THREE.CylinderGeometry(0.222, 0.232, 0.06, 16), team, 0, 0.18, -0.03)); g.add(h);
  const vork = new THREE.Group(); vork.position.set(0.42, 0, 0.16); vork.rotation.z = -0.06; g.add(vork);
  vork.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), hout, 0, 0.8, 0)); const ijzer = M(0xc3cbd6, { metaal: 0.3 });
  vork.add(doos(0.26, 0.045, 0.045, ijzer, 0, 1.55, 0, 0.01)); for (const x of [-0.11, 0, 0.11]) vork.add(mesh(new THREE.ConeGeometry(0.026, 0.3, 6), ijzer, x, 1.71, 0));
  arm(g, [0.26, 1.1, 0.02], [0.41, 0.9, 0.18], kiel, huid); arm(g, [-0.26, 1.1, 0.02], [-0.34, 0.72, 0.08], kiel, huid);
  if (fase !== null) g.position.y = Math.abs(Math.sin(fase * Math.PI / 2)) * 0.04;
  return g;
}

// ---- spullen op het erf ----
export function put() {
  const g = new THREE.Group(); const hout = M(0x6e4a2a);
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.6, 20), mapMat(steenTex('#b5ac9a', 3, 32, 5), 2, 0.75), 0, 0.3, 0));
  const r = mesh(new THREE.TorusGeometry(0.56, 0.1, 8, 22), M(0xc6bda8), 0, 0.62, 0); r.rotation.x = Math.PI / 2; g.add(r);
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 20), M(0x2f5a6e, { ruw: 0.2 }), 0, 0.615, 0));
  for (const x of [-0.58, 0.58]) g.add(doos(0.11, 1.15, 0.11, hout, x, 1.1, 0));
  const as = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), hout, 0, 1.42, 0); as.rotation.z = Math.PI / 2; g.add(as);
  g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4), M(0xd8c89a), 0, 1.2, 0)); g.add(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 10), M(0x8a5f38), 0, 0.93, 0));
  const dak = mesh(new THREE.ConeGeometry(1.0, 0.6, 4), M(0x8a5a34, { vlak: true }), 0, 1.92, 0); dak.rotation.y = Math.PI / 4; g.add(dak); return g;
}
export function hooiberg() {
  const g = new THREE.Group(); let s = 9; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const b = lof(0.8, 0xe2bd55, 8); const m = mesh(b, vm(), 0, 0.62, 0); m.scale.set(1, 1.25, 1); g.add(m); g.add(mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.5, 11), new THREE.MeshStandardMaterial({ color: 0xcfa745, roughness: 0.95, flatShading: true }), 0, 0.25, 0));
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, y = rnd() * 1.4, r = y < 0.5 ? 0.84 : 0.84 * Math.sqrt(Math.max(0, 1 - ((y - 0.5) / 1.1) ** 2)); const h = mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), M(rnd() > 0.5 ? 0xf3d984 : 0xb48c34), Math.cos(a) * r, y + 0.08, Math.sin(a) * r); h.rotation.set(rnd() - 0.5, 0, rnd() - 0.5); g.add(h); }
  return g;
}
export function tent() {
  const g = new THREE.Group(); const n = 10;
  for (let i = 0; i < n; i++) { const k = mesh(new THREE.ConeGeometry(0.88, 1.75, 1, 1, false, i / n * Math.PI * 2, Math.PI * 2 / n), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf0e6cb : 0xd9cba6, roughness: 0.95, side: THREE.DoubleSide, flatShading: true }), 0, 0.88, 0); g.add(k); }
  g.add(mesh(new THREE.ConeGeometry(0.25, 0.48, 12), M(0xb23c2c), 0, 1.6, 0)); g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5), M(0x5a3d22), 0, 1.95, 0)); g.add(doos(0.3, 0.17, 0.02, M(0xb23c2c), 0.16, 2.1, 0, 0.005));
  const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0, 0.95); s.closePath(); const d = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), M(0x2c2018), 0, 0.02, 0.87); d.rotation.x = -0.465; const q = new THREE.Group(); q.add(d); q.rotation.y = Math.PI / 2 * 0.55; g.add(q); return g;
}
export function vaten() {
  const g = new THREE.Group(); const hout = M(0x9a683a), ijzer = M(0x3a3430);
  const vat = (x, z, y = 0) => { const pts = [[0, 0], [0.24, 0], [0.31, 0.32], [0.24, 0.64], [0, 0.64]].map(([a, b]) => new THREE.Vector2(a, b)); const v = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.slice(1, 4)).getPoints(8), 16), hout, x, y, z); g.add(v); g.add(mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 16), M(0xb8854e), x, y + 0.62, z)); for (const h of [0.14, 0.5]) { const t = mesh(new THREE.TorusGeometry(0.288, 0.02, 6, 18), ijzer, x, y + h, z); t.rotation.x = Math.PI / 2; g.add(t); } };
  vat(-0.4, -0.05); vat(0.1, -0.45); const k = new THREE.Group(); k.position.set(0.35, 0.22, 0.25); k.rotation.y = 0.3; k.add(doos(0.44, 0.44, 0.44, M(0xc79a62), 0, 0, 0, 0.02)); for (const e of [-0.2, 0.2]) { k.add(doos(0.47, 0.06, 0.47, M(0x8a5f38), 0, e, 0, 0.01)); } g.add(k); return g;
}
