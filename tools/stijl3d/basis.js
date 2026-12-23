// Bouwstenen voor de 3D-modellen (stijl noord).
// Maat: 1 eenheid = 1 tegel. Wereld x loopt naar rechtsonder in beeld, z naar linksonder, y omhoog.
//
// SLEUTELKLEUREN: een vlak met kleur 'K' (of 'K:0.7' voor donkerder) krijgt in het spel de kleur van het onderdeel
// (leger, steen, blad). 'B' is de tweede sleutel: de banierkleur op een kasteel. render.html tekent die
// vlakken als magenta en groen; js/stijl.js zet er de echte kleur voor in de plaats.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { THREE };

export function toeval(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const SLEUTELS = { K: 1, B: 2 };
export function sleutelVan(kleur) {
  if (typeof kleur !== 'string' || !SLEUTELS[kleur[0]]) return null;
  return { key: SLEUTELS[kleur[0]], licht: kleur[1] === ':' ? Number(kleur.slice(2)) : 1 };
}
const grijs = (l) => new THREE.Color().setRGB(l, l, l, THREE.SRGBColorSpace);

// Een materiaal. o: ruw, metaal, gloed (0..1), vlak (hoekig), map, dubbel (twee kanten)
export function M(kleur, o = {}) {
  if (kleur && kleur.isMaterial) return kleur;
  const s = sleutelVan(kleur);
  const m = new THREE.MeshStandardMaterial({
    color: s ? grijs(s.licht) : kleur, roughness: o.ruw ?? 0.8, metalness: s ? 0 : o.metaal ?? 0, flatShading: !!o.vlak,
    side: o.dubbel ? THREE.DoubleSide : THREE.FrontSide, map: o.map || null,
  });
  if (o.gloed && !s) { m.emissive = new THREE.Color(kleur); m.emissiveIntensity = o.gloed; }
  if (s) m.userData.key = s.key;
  return m;
}
export const staal = (k = 0xaab5c4) => M(k, { metaal: 0.45, ruw: 0.38 });
export const GOUD = 0xe6bb48, LEER = 0x3d2a1a, HOUT = 0x7a5230, HOUTD = 0x5a3b22, HOUTL = 0xa87b4a, IJZER = 0x4a4e57;
export const goud = () => M(GOUD, { metaal: 0.35, ruw: 0.4 });

export const groep = (...delen) => { const g = new THREE.Group(); for (const d of delen) if (d) g.add(d); return g; };
export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, M(mat)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
export const draai = (o, rx = 0, ry = 0, rz = 0) => { o.rotation.set(rx, ry, rz); return o; };
export const zet = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
export const maat = (o, x, y = x, z = x) => { o.scale.set(x, y, z); return o; };
export const doos = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z);
export const cil = (rb, ro, h, mat, x = 0, y = 0, z = 0, n = 14) => mesh(new THREE.CylinderGeometry(rb, ro, h, n), mat, x, y, z);
export const kegel = (r, h, mat, x = 0, y = 0, z = 0, n = 14) => mesh(new THREE.ConeGeometry(r, h, n), mat, x, y, z);
export const bol = (r, mat, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z);
export const ring = (r, d, mat, x = 0, y = 0, z = 0) => { const m = mesh(new THREE.TorusGeometry(r, d, 7, 26), mat, x, y, z); m.rotation.x = Math.PI / 2; return m; };
// een balk of staaf van a naar b
export function staaf(a, b, r, mat, r2 = r, n = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = mesh(new THREE.CylinderGeometry(r2, r, l, n), mat); m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
export function balk(a, b, dik, mat) { const m = staaf(a, b, dik * 0.7, mat, dik * 0.7, 4); m.geometry.rotateY(Math.PI / 4); return m; }
// een vlakke vorm met dikte
export function plaat(punten, diepte, mat, afgerond = 0) {
  const s = new THREE.Shape(); punten.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  return mesh(new THREE.ExtrudeGeometry(s, { depth: diepte, bevelEnabled: afgerond > 0, bevelSize: afgerond, bevelThickness: afgerond, bevelSegments: 2 }), mat);
}
export function boogVorm(b, h) {
  const s = new THREE.Shape(), r = b / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s;
}
export const boogPlaat = (b, h, d, mat, x, y, z) => mesh(new THREE.ExtrudeGeometry(boogVorm(b, h), { depth: d, bevelEnabled: false, curveSegments: 10 }), mat, x, y, z);

// ---- texturen ----
function doek(b, h, teken, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = b; c.height = h; teken(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t;
}
const rgb = (hex) => { const c = new THREE.Color(hex); const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return [o.r * 255, o.g * 255, o.b * 255]; };
const verschil = ([r, g, b], j) => `rgb(${Math.round(r + j)},${Math.round(g + j)},${Math.round(b + j * 0.9)})`;
// Voor een sleutelkleur is de textuur grijs; het spel kleurt haar in.
function basisKleur(kleur) { const s = sleutelVan(kleur); return s ? [235 * s.licht, 235 * s.licht, 235 * s.licht] : rgb(kleur); }
function metMap(kleur, map, o = {}) {
  const s = sleutelVan(kleur); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: o.ruw ?? 0.88, side: o.dubbel ? THREE.DoubleSide : THREE.FrontSide });
  if (s) m.userData.key = s.key; return m;
}
// metselwerk: rijen stenen, halfsteens
export function steen(kleur, { rijen = 5, kolommen = 4, rx = 1, ry = 1, zaad = 3, speling = 34 } = {}) {
  const r = toeval(zaad), k = basisKleur(kleur), voeg = k.map((v) => v * 0.5);
  return metMap(kleur, doek(256, 256, (g) => {
    g.fillStyle = verschil(voeg, 0); g.fillRect(0, 0, 256, 256);
    const h = 256 / rijen, b = 256 / kolommen;
    for (let i = 0; i < rijen; i++) for (let j = -1; j < kolommen; j++) {
      const x = (j + (i % 2) * 0.5) * b, t = (r() - 0.55) * speling;
      for (const dx of [0, 256]) { if (j >= 0 && dx) continue; g.fillStyle = verschil(k, t); g.beginPath(); g.roundRect(x + dx + 2, i * h + 2, b - 4, h - 4, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x + dx + 6, i * h + 3, b - 12, 4); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + dx + 5, i * h + h - 8, b - 10, 4); }
    }
  }, rx, ry));
}
export function pannen(kleur, { rijen = 7, kolommen = 8, rx = 1, ry = 1, zaad = 5 } = {}) {
  const r = toeval(zaad), k = basisKleur(kleur);
  return metMap(kleur, doek(256, 256, (g) => {
    g.fillStyle = verschil(k.map((v) => v * 0.45), 0); g.fillRect(0, 0, 256, 256);
    const h = 256 / rijen, b = 256 / kolommen;
    for (let i = 0; i < rijen; i++) for (let j = -1; j <= kolommen; j++) { g.fillStyle = verschil(k, (r() - 0.5) * 34); g.beginPath(); g.roundRect((j + (i % 2) * 0.5) * b + 1.5, i * h + 1, b - 3, h - 2, [2, 2, 12, 12]); g.fill(); }
  }, rx, ry), { ruw: 0.7 });
}
export function planken(kleur = 0x7a5230, { n = 6, rx = 1, ry = 1, zaad = 7, liggend = false } = {}) {
  const r = toeval(zaad), k = basisKleur(kleur);
  return metMap(kleur, doek(256, 256, (g) => {
    if (liggend) { g.translate(256, 0); g.rotate(Math.PI / 2); }
    const b = 256 / n;
    for (let i = 0; i < n; i++) { g.fillStyle = verschil(k, (r() - 0.5) * 34); g.fillRect(i * b, 0, b, 256); g.fillStyle = 'rgba(20,10,0,0.5)'; g.fillRect(i * b, 0, 4, 256); g.fillStyle = 'rgba(0,0,0,0.10)'; for (let q = 0; q < 3; q++) g.fillRect(i * b + 6 + r() * (b - 12), r() * 200, 3, 60); }
  }, rx, ry));
}
export function riet(kleur = 0xcaa552, { rx = 1, ry = 1, zaad = 9 } = {}) {
  const r = toeval(zaad), k = basisKleur(kleur);
  return metMap(kleur, doek(256, 256, (g) => {
    g.fillStyle = verschil(k, -10); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 500; i++) { g.fillStyle = verschil(k, (r() - 0.5) * 90); g.fillRect(r() * 256, r() * 256, 3, 24 + r() * 30); }
    for (let y = 60; y < 256; y += 64) { g.fillStyle = 'rgba(60,35,5,0.3)'; g.fillRect(0, y, 256, 7); }
  }, rx, ry), { ruw: 0.95 });
}

// ---- hoekig blad en rots ----
export function klomp(r, kleur, zaad, { onder = 0.55, plat = 0.9, ruw = 0.35, detail = 1 } = {}) {
  const geo0 = new THREE.IcosahedronGeometry(r, detail), p = geo0.attributes.position, rnd = toeval(zaad + 7), bekend = new Map();
  for (let i = 0; i < p.count; i++) {
    const n = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
    if (!bekend.has(n)) bekend.set(n, 1 + (rnd() - 0.5) * ruw);
    const f = bekend.get(n); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * plat, p.getZ(i) * f);
  }
  const geo = geo0.index ? geo0.toNonIndexed() : geo0; geo.computeVertexNormals();
  const n = geo.attributes.normal, k = [], s = sleutelVan(kleur), c = s ? grijs(s.licht) : new THREE.Color(kleur);
  for (let i = 0; i < n.count; i += 3) { const j = 1 + (rnd() - 0.5) * 0.25; for (let v = 0; v < 3; v++) { const f = (onder + (1 - onder) * Math.min(1, Math.max(0, (n.getY(i + v) + 0.6) / 1.4))) * j; k.push(c.r * f, c.g * f, c.b * f); } }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(k, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }); if (s) m.userData.key = s.key;
  return mesh(geo, m);
}

// ---- veelgebruikte onderdelen ----
export function vlag(kleur = 'K', { hoog = 1, b = 0.4, h = 0.24, punt = true, paal = HOUTD } = {}) {
  const g = groep(cil(0.018, 0.022, hoog, paal, 0, hoog / 2, 0, 6), bol(0.035, goud(), 0, hoog + 0.01, 0));
  const p = punt ? [[0, 0], [b, -h * 0.38], [0, -h]] : [[0, 0], [b, -0.03], [b * 0.8, -h / 2], [b, -h], [0, -h]];
  const v = plaat(p, 0.02, M(kleur, { ruw: 0.7 })); zet(v, 0.015, hoog - 0.03, 0); v.rotation.y = Math.PI / 4; g.add(v); return g;
}
export const vuur = (s = 1) => groep(kegel(0.13 * s, 0.4 * s, M(0xff7a1c, { gloed: 1 }), 0, 0.2 * s, 0, 7), kegel(0.08 * s, 0.28 * s, M(0xffc23c, { gloed: 1 }), 0.05 * s, 0.15 * s, 0.06 * s, 7), kegel(0.07 * s, 0.26 * s, M(0xffa028, { gloed: 1 }), -0.08 * s, 0.13 * s, 0.03 * s, 7));
export function vat(x, y, z, s = 1, kleur = 0x9a683a) {
  const pts = [[0.12, 0], [0.155, 0.08], [0.165, 0.16], [0.155, 0.24], [0.12, 0.32]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const g = groep(mesh(new THREE.LatheGeometry(pts, 16), kleur), cil(0.118 * s, 0.118 * s, 0.02 * s, 0xb8854e, 0, 0.31 * s, 0), ring(0.155 * s, 0.012 * s, 0x3a3430, 0, 0.07 * s, 0), ring(0.155 * s, 0.012 * s, 0x3a3430, 0, 0.25 * s, 0));
  return zet(g, x, y, z);
}
export function kist(x, y, z, s = 0.24, ry = 0.3) { const g = groep(doos(s, s, s, 0xc79a62, 0, s / 2, 0)); for (const e of [0.06, 0.94]) g.add(doos(s * 1.07, s * 0.13, s * 1.07, 0x8a5f38, 0, s * e, 0)); return draai(zet(g, x, y, z), 0, ry, 0); }
export function wiel(r = 0.2, d = 0.06) {   // as langs x
  const g = groep(draai(mesh(new THREE.TorusGeometry(r, d * 0.55, 8, 22), HOUTD), 0, Math.PI / 2, 0), draai(cil(r * 0.26, r * 0.26, d * 1.7, IJZER), 0, 0, Math.PI / 2));
  for (let i = 0; i < 4; i++) g.add(draai(doos(d * 0.6, r * 1.95, d * 0.8, HOUT), i * Math.PI / 4, 0, 0)); return g;
}
export function stam(a, b, r = 0.055) { const g = groep(staaf(a, b, r, 0x7a5634)); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(); for (const [p, s] of [[A, -1], [B, 1]]) { const e = p.clone().addScaledVector(d, 0.004 * s), f = p.clone().addScaledVector(d, -0.01 * s); g.add(staaf(f.toArray(), e.toArray(), r * 0.86, 0xd8b078)); } return g; }
export const mos = (...plekken) => groep(...plekken.map(([x, y, z, r = 0.1], i) => maat(zet(klomp(r, 0x6f8a42, 40 + i), x, y, z), 1, 0.45, 1)));
