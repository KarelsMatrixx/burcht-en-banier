// Halflicht: alle modellen worden in code opgebouwd
const G = (() => {
  // voeg geometrieën samen met kleur per hoekpunt
  function merge(list) {
    const P = [], N = [], K = [];
    for (let [g, col, m] of list) {
      g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, q = new THREE.Color(col ?? 0xffffff);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (c) K.push(c.getX(i), c.getY(i), c.getZ(i)); else K.push(q.r, q.g, q.b); }
    }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return r;
  }
  const M = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const grey = v => new THREE.Color(v, v, v);
  // blob met lichte bovenkant, voor gebladerte en wolken
  function blob(r, seed, rough = .18, lo = .62, hi = 1.12, det = 3) {
    const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + noise3(x / r * 1.9 + seed, y / r * 1.9, z / r * 1.9) * rough; p.setXYZ(i, x * k, y * k, z * k); const s = lerp(lo, hi, smooth(y / r * .5 + .5)); c.push(s, s, s); }
    // vloeiende normalen: per hoekpunt middelen
    const map = new Map(); g.computeVertexNormals(); const n = g.attributes.normal, key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), a = map.get(k) || new V3(); a.x += n.getX(i); a.y += n.getY(i); a.z += n.getZ(i); map.set(k, a); }
    for (let i = 0; i < p.count; i++) { const a = map.get(key(i)), l = a.length() || 1; n.setXYZ(i, a.x / l, a.y / l, a.z / l); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  }
  function island(r, depth, seed) {
    const S = 56, edge = a => 1 + noise3(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, seed) * .07;
    const top = { p: [], c: [], i: [] }, R = [0, .35, .7, .93, 1.0, 1.035, 1.02], Y = [0, 0, 0, 0, -.05, -.22, -.5];
    R.forEach((q, j) => { for (let i = 0; i <= S; i++) { const a = i / S * TAU, e = lerp(1, edge(a), q); const rr = r * q * e; top.p.push(Math.cos(a) * rr, Y[j] - (j > 5 ? (Math.sin(i * 2.3) * .5 + .5) * .35 : 0), Math.sin(a) * rr); const v = (j > 4 ? .72 : .95) + noise3(Math.cos(a) * rr * .4 + seed, 0, Math.sin(a) * rr * .4) * .16; top.c.push(v, v, v); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; top.i.push(a, a + 1, b, b, a + 1, b + 1); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top.p, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(top.c, 3)); tg.setIndex(top.i); tg.computeVertexNormals();
    const rock = { p: [], c: [], i: [] }, L = 10, s2 = 30;
    for (let j = 0; j <= L; j++) { const t = j / L; for (let i = 0; i <= s2; i++) { const a = (i % s2) / s2 * TAU; const n = noise3(Math.cos(a) * 2.2 + seed, t * 4, Math.sin(a) * 2.2 + seed); let q = r * Math.pow(1 - t, .62) * (.97 + n * .26 * (j ? 1 : .0)) * edge(a) + (j === L ? .02 : 0); const step = (j % 2 ? 1.05 : .95); if (j) q *= step; rock.p.push(Math.cos(a) * q, -.2 - depth * t * (1 + n * .1), Math.sin(a) * q); const v = lerp(1.02, .5, t) * (j % 3 === 1 ? .84 : 1.04); rock.c.push(v, v * .98, v); } }
    for (let j = 0; j < L; j++) for (let i = 0; i < s2; i++) { const a = j * (s2 + 1) + i, b = a + s2 + 1; rock.i.push(a, a + 1, b, b, a + 1, b + 1); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rock.p, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rock.c, 3)); rg.setIndex(rock.i); rg.computeVertexNormals();
    return [tg, rg];
  }
  const cache = {}; const once = (k, f) => cache[k] ||= f();
  const cyl = (a, b, h, s = 7) => new THREE.CylinderGeometry(a, b, h, s, 3);
  const tree = (v, far) => once('tree' + v + (far ? 'f' : ''), () => { const det = far ? 1 : 3;
    const h = 2.2 + v * .5, bend = [.3, -.35, .15][v], bits = [], t = cyl(.13, .3, h, 8), p = t.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + .5; p.setX(i, p.getX(i) + bend * y * y); } t.computeVertexNormals(); bits.push([t, 0xffffff, M(0, h / 2, 0)]);
    const r = rng(40 + v), leaves = [[blob(1.35, v + 1, .18, .62, 1.12, det), 0, M(bend, h + .75, 0, 1, .86, 1)]]; const n = 5;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + v, q = .72 + r() * .34; leaves.push([blob(q, i + v * 9, .2, .55 + r() * .1, 1.12, det), 0, M(bend + Math.cos(a) * 1.12, h + .35 + r() * .75, Math.sin(a) * 1.12, 1, .85, 1)]); }
    return [merge(bits), merge(leaves)];
  });
  // koraal, dennen en ander decor voor de nieuwe werelden
  const coral = (v, far) => once('coral' + v + (far ? 'f' : ''), () => {
    const st = [], lv = [], r = rng(70 + v), seg = far ? 5 : 9;
    if (v === 0) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * .4, L = 1.2 + r() * 1.4, tl = .25 + r() * .5; const m = new THREE.Matrix4().makeRotationY(a).multiply(M(0, 0, 0, 1, 1, 1, tl)); st.push([new THREE.CapsuleGeometry(.13 + r() * .05, L, 3, seg), 0xffffff, m.clone().multiply(M(0, L / 2, 0))]); for (let j = 0; j < 2; j++) lv.push([blob(.2 + r() * .08, i + j, .1, .8, 1.25, 1), 0, m.clone().multiply(M((r() - .5) * .4, L + .1 - j * .5, (r() - .5) * .4))]); } }
    if (v === 1) { for (let i = 0; i < 4; i++) { const h = .7 + i * .62, R = 1.25 - i * .2; st.push([cyl(.12, .2, h, seg), 0xffffff, M((r() - .5) * .5, h / 2, (r() - .5) * .5)]); const g = new THREE.CylinderGeometry(R, R * .55, .2, far ? 10 : 22); lv.push([g, new THREE.Color(1.05, 1.05, 1.05), M((r() - .5) * .9, h, (r() - .5) * .9, 1, 1, 1, .12, 0, .1)]); } }
    if (v === 2) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, L = 2.2 + r() * 2; const g = new THREE.PlaneGeometry(.34, L, 1, far ? 3 : 9); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) + L / 2; p.setY(k, y); p.setZ(k, Math.sin(y * 2 + i) * .16); p.setX(k, p.getX(k) * (1.1 - y / L * .8) + Math.sin(y * 1.3 + i) * .15); } g.computeVertexNormals(); lv.push([g, new THREE.Color(.95, .95, .95), M(Math.cos(a) * .35, 0, Math.sin(a) * .35, 1, 1, 1, 0, a)], [g, new THREE.Color(.8, .8, .8), M(Math.cos(a) * .35, 0, Math.sin(a) * .35, 1, 1, 1, 0, a + Math.PI)]); } st.push([blob(.4, 3, .2, .7, 1, 1), 0, M(0, .1, 0, 1, .5, 1)]); }
    return [merge(st), merge(lv)];
  });
  const pine = (v, far) => once('pine' + v + (far ? 'f' : ''), () => {
    const h = 2.6 + v * .7, n = 4, lv = [], sn = [], s = far ? 7 : 14; for (let i = 0; i < n; i++) { const y = .75 + i * h / n * .82, R = 1.25 - i * .25, H = h / n * 1.5; const c = new THREE.ConeGeometry(R, H, s, 1); const p = c.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, p.getY(k) + Math.sin(k * 2.4 + v) * .07); c.computeVertexNormals(); const g = .75 + i * .1; lv.push([c, new THREE.Color(g, g, g), M(0, y + H / 2, 0)]); sn.push([new THREE.ConeGeometry(R * .74, H * .72, s, 1), 0xffffff, M(0, y + H * .67, 0)]); }
    return [merge([[cyl(.13, .24, 1.2, 8), 0xffffff, M(0, .5, 0)]]), merge(lv), merge(sn)];
  });
  const fish = () => once('fish', () => merge([[new THREE.SphereGeometry(.3, 10, 8), 0xffffff, M(0, 0, 0, .45, .75, 1.25)], [new THREE.ConeGeometry(.24, .34, 4), new THREE.Color(.8, .8, .8), M(0, 0, .5, .3, 1, 1, -Math.PI / 2)], [new THREE.SphereGeometry(.05, 6, 5), 0x101020, M(.1, .06, -.2)], [new THREE.SphereGeometry(.05, 6, 5), 0x101020, M(-.1, .06, -.2)]]));
  const bush = () => once('bush', () => merge([[blob(.55, 3), 0, M(0, .35, 0, 1, .8, 1)], [blob(.4, 7), 0, M(.5, .25, .1, 1, .8, 1)], [blob(.36, 9), 0, M(-.42, .22, .2, 1, .8, 1)]]));
  const cloud = () => once('cloud', () => merge([[blob(2.4, 1, .12, .8, 1.05, 2), 0, M(0, 0, 0, 1.2, .62, 1)], [blob(1.7, 4, .12, .8, 1.05, 2), 0, M(2.4, -.2, .3, 1.1, .6, 1)], [blob(1.5, 6, .12, .8, 1.05, 2), 0, M(-2.4, -.25, -.2, 1.2, .6, 1)], [blob(1.2, 8, .12, .8, 1.05, 2), 0, M(.9, .75, .1, 1, .8, 1)]]));
  const blade = () => once('blade', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.055, 0, 0, .055, 0, 0, -.04, .5, .02, .04, .5, .02, 0, 1, .09], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.computeVertexNormals(); return g; });
  const flower = () => once('flower', () => { const b = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.push([new THREE.SphereGeometry(.09, 6, 4), 0xffffff, M(Math.cos(a) * .11, .5, Math.sin(a) * .11, 1, .35, 1)]); } b.push([new THREE.SphereGeometry(.07, 6, 5), 0xffc940, M(0, .53, 0)], [cyl(.018, .025, .5, 4), 0x9adf7a, M(0, .25, 0)]); return merge(b); });
  const shroomCap = () => once('scap', () => { const g = new THREE.SphereGeometry(.34, 14, 8, 0, TAU, 0, Math.PI * .56); return merge([[g, 0xffffff, M(0, .4, 0, 1, .8, 1)], [new THREE.SphereGeometry(.055, 6, 5), 0xffffff, M(.16, .62, .12)], [new THREE.SphereGeometry(.045, 6, 5), 0xffffff, M(-.14, .63, .1)]]); });
  const shroomStem = () => once('sstem', () => merge([[cyl(.09, .13, .45, 8), 0xffffff, M(0, .22, 0)]]));
  const pebble = () => once('peb', () => blob(.3, 2, .3, .75, 1.05, 1));
  function slab(w, h, d, r = .28) {
    return once(`slab${w},${h},${d},${r}`, () => { const s = new THREE.Shape(), a = w / 2 - .06, b = d / 2 - .06; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: h - .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 4 }); g.rotateX(Math.PI / 2); g.translate(0, -.06, 0); if (Math.min(w, d) > .7 && w * d > 1.5) { const n = g.attributes.position.count, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = w / 2; q[i * 3 + 1] = h; q[i * 3 + 2] = d / 2; } g.setAttribute('aSl', new THREE.BufferAttribute(q, 3)); } return g; });
  }
  return { coral, pine, fish, merge, M, blob, island, tree, bush, cloud, blade, flower, shroomCap, shroomStem, pebble, slab, cyl, once };
})();

// ---------- symbolen ----------
const SYM = (() => {
  const pol = (n, r1, r2) => { let s = ''; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, r = i % 2 ? r2 : r1; s += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); } return s + 'Z'; };
  const L = [
    ['star', pol(5, 45, 20)], ['heart', 'M50 90C6 58 6 32 22 20C36 11 48 22 50 33C52 22 64 11 78 20C94 32 94 58 50 90Z'], ['moon', 'M60 8A43 43 0 1 0 92 66A35 35 0 1 1 60 8Z'], ['leaf', 'M50 6C90 34 86 74 50 95C14 74 10 34 50 6Z'],
    ['drop', 'M50 5C70 36 83 50 83 65A33 31 0 0 1 17 65C17 50 30 36 50 5Z'], ['sun', pol(9, 46, 30)],
    ['a', 'M16 78C16 26 70 14 72 48C72 74 40 72 45 50M72 48C74 86 90 80 90 60', 1], ['b', 'M16 28H62V72H34V50H86M74 12V34', 1], ['c', 'M50 92V52C16 52 16 10 50 10C84 10 84 52 50 52M22 70H78M34 86H66', 1], ['d', 'M12 62L32 22L50 62L68 22L88 62M28 84H30M70 84H72', 1]
  ];
  const cols = ['#ffd257', '#ff7d9c', '#b7a6ff', '#8fe388', '#6fd6ff', '#ffa94d', '#ff9c6b', '#7fe0d0', '#d49bff', '#ffe27a'];
  const svg = i => `<svg viewBox="0 0 100 100"><path d="${L[i][1]}" ${L[i][2] ? `fill="none" stroke="${cols[i]}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"` : `fill="${cols[i]}"`}/></svg>`;
  const tex = {};
  const texture = i => { if (tex[i]) return tex[i]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.scale(1.28, 1.28); const p = new Path2D(L[i][1]); if (L[i][2]) { x.lineWidth = 10; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.stroke(p); } else { x.fillStyle = '#fff'; x.fill(p); } return tex[i] = new THREE.CanvasTexture(c); };
  const plane = (i, s = 1, k = 1.7) => { const m = new THREE.Mesh(G.once('symplane', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: texture(i), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.material.color.set(cols[i]).multiplyScalar(k); m.scale.setScalar(s); return m; };
  return { L, cols, svg, plane, name: i => L[i][0] };
})();

// ---------- de helden ----------
const HERO = { d: { name: 'Ember', c: 0xff8a3c, belly: 0xfff0d6, dark: 0xb34a22, glow: 0xffb53d, scarf: 0x2fa7a0 }, n: { name: 'Dew', c: 0x5b7bff, belly: 0xe2ecff, dark: 0x3340a8, glow: 0x63e6ff, scarf: 0xff6fa3 } };
function makeHero(role) {
  const H = HERO[role], root = new THREE.Group(), body = new THREE.Group(), day = role === 'd'; root.add(body);
  const mc = lam(H.c, { em: .3, rim: .8 }), mb = lam(H.belly, { em: .2, rim: .3 }), md = lam(H.dark, { em: .16 }), mk = new THREE.MeshBasicMaterial({ color: 0x17102a }), mw = new THREE.MeshBasicMaterial({ color: 0xffffff }), mg = glowMat(H.glow, role === 'd' ? 1.15 : 1.6);
  const add = (g, m, x, y, z, sx = 1, sy = sx, sz = sx, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = m !== mg; p.add(o); return o; };
  const sph = G.once('sph', () => new THREE.SphereGeometry(1, 24, 18));
  const B = !window.OUD, mv = lam(0xffffff, { em: .27, vc: 1, ev: 1, rim: .7 }), bg = k => blendGeo(role, k);
  if (B) add(bg('lijf'), mv, 0, 0, 0); else { add(sph, mc, 0, .52, 0, .43, .46, .4); add(sph, mb, 0, .46, -.13, .32, .36, .3); }
  const head = new THREE.Group(); head.position.set(0, 1.02, -.02); body.add(head);
  if (B) { add(bg('hoofd'), mv, 0, 0, 0, 1, 1, 1, head); add(bg('neus'), mv, 0, -.06, day ? -.545 : -.515, 1, 1, 1, head); add(bg('mond'), mv, 0, 0, 0, 1, 1, 1, head); }
  else { add(sph, mc, 0, 0, 0, .47, .42, .43, head); add(sph, mb, 0, -.12, -.2, .3, .23, .27, head); add(sph, mk, 0, -.06, -.47, .055, .042, .04, head); }
  if (!B) for (const s of [-1, 1]) add(sph, new THREE.MeshBasicMaterial({ color: day ? 0xff6a55 : 0xff8fc0, transparent: true, opacity: .6 }), s * .3, -.1, -.33, .075, .045, .03, head);
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .18, .05, -.385); head.add(e); add(sph, mk, 0, 0, 0, .082, .115, .05, e); add(sph, mw, -.025, .045, -.042, .028, .033, .014, e); add(sph, mw, .03, -.035, -.042, .014, .016, .01, e); eyes.push(e); }
  const gap = add(sph, new THREE.MeshBasicMaterial({ color: 0x5a1a2a }), 0, -.185, day ? -.47 : -.44, .075, .001, .05, head); const brw = [-1, 1].map(s => { const o = add(sph, md, s * .18, .215, -.385, .085, .02, .03, head); o.visible = false; return o; });
  const ears = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .27, .28, .02); head.add(e);
    if (B) { add(bg('oor'), mv, 0, 0, 0, 1, 1, 1, e); e.rotation.z = -s * (day ? .28 : .22); }
    else if (day) { const g = G.once('ear', () => { const q = new THREE.ConeGeometry(.2, .55, 12, 4); q.translate(0, .24, 0); return q; }); add(g, mc, 0, 0, 0, 1, 1, .55, e); add(g, mb, 0, .02, -.05, .62, .72, .4, e); add(sph, md, 0, .47, 0, .055, .075, .045, e); e.rotation.z = -s * .28; }
    else { add(sph, mc, 0, .38, 0, .125, .46, .08, e); add(sph, lam(0xffa8cf, { em: .3 }), 0, .37, -.05, .07, .34, .05, e); e.rotation.z = -s * .22; }
    ears.push(e);
  }
  const tail = new THREE.Group(); tail.position.set(0, .4, .34); body.add(tail); let tip;
  if (B) add(bg('staart'), mv, 0, 0, 0, 1, 1, 1, tail);
  if (B && day) { const g = G.once('punt', () => { const q = bg('punt').clone(); q.translate(0, -.5, -.63); return q; }); tip = add(g, mg, 0, .5, .63, 1, 1, 1, tail); }
  else if (day) { add(sph, mc, 0, .1, .2, .16, .18, .3, tail); add(sph, mc, 0, .3, .42, .19, .26, .22, tail); tip = add(sph, mg, 0, .56, .46, .15, .22, .15, tail); }
  else { if (!B) add(sph, mb, 0, .08, .1, .19, .19, .19, tail); const an = new THREE.Group(); an.position.set(0, .38, 0); head.add(an); add(G.cyl(.014, .02, .3, 5), md, 0, .14, 0, 1, 1, 1, an); tip = add(sph, mg, 0, .33, 0, .085, .1, .085, an); }
  let nek; const feet = [], arms = []; for (const s of [-1, 1]) { feet.push(B ? add(bg('voet'), mv, s * .19, .09, -.04, 1, 1, 1, root) : add(sph, md, s * .19, .09, -.04, .14, .1, .19, root)); arms.push(B ? add(bg('arm'), mv, s * .42, .56, -.05, s, 1, 1) : add(sph, mc, s * .42, .56, -.05, .1, .17, .1)); }
  if (B) nek = add(bg('sjaal'), mv, 0, .76, 0); else add(G.once('neck', () => new THREE.TorusGeometry(.33, .085, 8, 24).rotateX(Math.PI / 2)), lam(H.scarf, { em: .2 }), 0, .74, 0, 1, 1, .95);
  const hat = new THREE.Group(); hat.position.set(0, .36, .02); head.add(hat); const setHat = i => { hat.clear(); const A = (g, m, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); o.castShadow = true; hat.add(o); return o; }, L = (c, e = .3) => lam(c, { em: e, rim: .6 }), cone = G.once('hc', () => new THREE.ConeGeometry(1, 1, 24)), cy = G.once('hy', () => new THREE.CylinderGeometry(1, 1, 1, 28)), to = G.once('ht', () => new THREE.TorusGeometry(1, .16, 10, 32).rotateX(Math.PI / 2));
    if (i === 1) { A(cone, L(0xff5a8c), 0, .3, 0, .2, .56, .2); for (let k = 0; k < 3; k++) A(to, L(0xffe27a), 0, .1 + k * .16, 0, .17 - k * .05, .1, .17 - k * .05); A(sph, L(0xffffff), 0, .6, 0, .08); }
    if (i === 2) { A(cy, L(0xffc83a, .5), 0, .1, 0, .25, .14, .25); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; A(cone, L(0xffc83a, .5), Math.cos(a) * .22, .24, Math.sin(a) * .22, .07, .2, .07); A(sph, L([0xff4f7a, 0x4fd0ff][k % 2], .8), Math.cos(a) * .24, .11, Math.sin(a) * .24, .035); } }
    if (i === 3) { A(sph, L(0xe8445a), 0, .02, 0, .36, .3, .36); A(to, L(0xffffff), 0, .02, 0, .35, .5, .35); A(sph, L(0xffffff), 0, .36, 0, .1); }
    if (i === 4) { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; A(sph, L([0xff9ac0, 0xffe27a, 0xffffff][k % 3], .4), Math.cos(a) * .3, .04, Math.sin(a) * .28, .1, .08, .1); A(sph, L(0x6fcf6a), Math.cos(a + .4) * .31, .01, Math.sin(a + .4) * .29, .06); } }
    if (i === 5) { A(cy, L(0x2a2450), 0, .02, 0, .4, .04, .4); A(cy, L(0x2a2450), 0, .24, 0, .24, .42, .24); A(cy, L(0xff5a8c), 0, .1, 0, .25, .08, .25); }
    if (i === 6) { A(cy, L(0x5a3a9a), 0, 0, 0, .46, .04, .46); A(cone, L(0x5a3a9a), .03, .34, .04, .28, .7, .28, .12, -.12); A(sph, glowMat(0xffe27a, 1.5), .12, .3, -.18, .05); A(sph, glowMat(0x9ff0ff, 1.5), -.1, .16, -.24, .04); }
    if (i === 7) { const o = A(to, glowMat(0xffe08a, 2.2), 0, .5, 0, .27, .3, .27); o.castShadow = false; }
    if (i === 8) { A(cone, L(0xf2efff, .6), 0, .28, -.18, .09, .6, .09, -.35); for (let k = 0; k < 5; k++) A(sph, L([0xff7da8, 0xffc65c, 0x8fe388, 0x6fd6ff, 0xb7a6ff][k], .5), 0, .1 - k * .1, .22 + k * .05, .12); } };
  // wapperende sjaal
  const SN = 9, pts = [], sg = new THREE.BufferGeometry(), sp = new Float32Array(SN * 6), ix = []; for (let i = 0; i < SN; i++) { pts.push({ p: new V3(), o: new V3() }); if (i < SN - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setIndex(ix); const scarf = new THREE.Mesh(sg, lam(H.scarf, { em: .25, side: THREE.DoubleSide, rim: .3 })); scarf.frustumCulled = false; scarf.castShadow = true;
  // grondschaduw en ring
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a0f33, transparent: true, opacity: .34, depthWrite: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .64, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); ring.material.color.set(H.glow); shadow.add(ring); ring.position.y = .01;
  const all = new THREE.Group(); all.add(root, scarf, shadow); scene.add(all);
  let ph = 0, sq = 0, sqv = 0, wasGr = true, bl = 2, first = true, air = 0; const t1 = new V3(), side = new V3();
  let hkY = 0, hkP = 0, lean = 0, ly = 0, lf = 0;
  return { all, root, role, setHat, setSjaal(c) { const m = lam(c || H.scarf, { em: .25, side: THREE.DoubleSide, rim: .3 }); scarf.material = m; if (nek) nek.material = c ? m : mv; },
    pose(s, dt, t) {
      const sp2 = Math.hypot(s.vx, s.vz); ph += sp2 * dt * 2.1;
      if (s.gr && !wasGr) { sqv -= 3 + 5.5 * (s.imp || .5); s.imp = 0; } if (!s.gr && wasGr) sqv += 4; wasGr = s.gr; sqv += (-sq * 190 - sqv * 14) * dt; sq = clamp(sq + sqv * dt, -.35, .4);
      const run = clamp(sp2 / 6), idle = Math.sin(t * 2.6) * .018 * (1 - run); air = damp(air, s.gr ? 0 : 1, 14, dt);
      root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw; const st = sq + clamp(s.vy * .012, -.12, .14) * air + idle; body.scale.set(1 - st * .55, 1 + st, 1 - st * .55);
      body.position.y = Math.abs(Math.sin(ph)) * .09 * run * (1 - air) + .06; body.rotation.x = -run * .2 * (1 - air) + (s.sit ? 0 : clamp(s.vy * .02, -.2, .2) * air); body.rotation.z = Math.sin(ph) * .05 * run;
      const E = s.et > 0 ? s.emo : '', still = 1 - run; if (s.et > 0) s.et -= dt; { const dy = hk(s.yaw - ly) / Math.max(dt, .004); ly = s.yaw; lean = damp(lean, clamp(dy * .035, -.32, .32) * run, 9, dt); body.rotation.z += lean; const f = Math.floor(ph / Math.PI); if (f !== lf) { lf = f; if (run > .35 && s.gr && stage === 'spel' && !s.sit) { Snd.play('stap', [W.plats ? (s.gy > -50 ? W.kind : 0) : 0, this.role === role && me && me.hero === this ? 1 : .35]); if (run > .8) for (let i = 0; i < 2; i++) FX.emit(s.x + Math.sin(s.yaw) * .25, s.y + .08, s.z + Math.cos(s.yaw) * .25, (Math.random() - .5), .6, (Math.random() - .5), 0xffffff, .11, .34, 1); } } }
      if (E === 'blij') { body.position.y += Math.abs(Math.sin(t * 9)) * .16 * still; body.scale.y *= 1 + Math.sin(t * 18) * .04; } if (E === 'lach') { body.rotation.x += (.12 + Math.sin(t * 26) * .05) * still; body.position.y += Math.abs(Math.sin(t * 13)) * .04; } if (E === 'schrik') { body.scale.y *= 1.07; body.rotation.x += .14; } if (E === 'verdriet') { body.scale.y *= .95; body.rotation.x -= .09; } if (E === 'dans') { body.rotation.y = Math.sin(t * 6) * .7 * still; body.position.y += Math.abs(Math.sin(t * 12)) * .14 * still; body.rotation.z += Math.sin(t * 6) * .16 * still; } else if (E === 'staart' && still > .5) { body.rotation.y = (body.rotation.y + dt * 11) % TAU; body.position.y += Math.abs(Math.sin(t * 14)) * .1; body.rotation.z += .14; } else { if (body.rotation.y > Math.PI) body.rotation.y -= TAU; body.rotation.y = damp(body.rotation.y, 0, 9, dt); } if (E === 'luister') { body.scale.y *= 1.03; } if (s.slaap) { body.rotation.x = -.5; body.position.y -= .08; }
      if (s.spin > 0) body.rotation.x -= (1 - Math.pow(1 - s.spin, 2)) * TAU;
      head.rotation.x = -body.rotation.x * .6 * (s.spin > 0 ? 0 : 1) + Math.sin(t * 1.3) * .03; { let wy = Math.sin(t * .7) * .12 * still, wp = 0; if (s.kijk) { const a = hk(Math.atan2(-(s.kijk.x - s.x), -(s.kijk.z - s.z)) - s.yaw); if (Math.abs(a) < 2.3) { wy = clamp(a, -1.05, 1.05) * (1 - run * .55); wp = clamp((s.kijk.y - s.y) * .11, -.35, .6); } } hkY = damp(hkY, wy, 7, dt); hkP = damp(hkP, wp, 7, dt); head.rotation.y = hkY; head.rotation.x += hkP + (s.spr ? Math.sin(t * 10) * .05 : 0) - (E === 'verdriet' ? .3 : 0) + (E === 'schrik' ? .12 : 0) + (E === 'lach' ? .22 : 0); head.rotation.z = E === 'dans' ? Math.sin(t * 12) * .16 : E === 'luister' ? Math.sin(t * 1.7) * .34 : s.spr ? Math.sin(t * 4.3) * .07 : damp(head.rotation.z, 0, 8, dt); const op = E === 'lach' ? .05 : E === 'schrik' ? .062 : s.spr ? .014 + Math.abs(Math.sin(t * 15) * Math.sin(t * 6.1)) * .042 : .001; gap.scale.y = damp(gap.scale.y, op, 26, dt); gap.visible = gap.scale.y > .006; brw.forEach((o, i) => { const sd = i ? 1 : -1; o.visible = E === 'boos' || E === 'verdriet' || E === 'schrik'; o.rotation.z = sd * (E === 'boos' ? .5 : E === 'verdriet' ? -.45 : -.15); o.position.y = E === 'schrik' ? .27 : .215; }); }
      feet.forEach((f, i) => { const a = ph + i * Math.PI; f.position.z = -.04 - Math.cos(a) * .24 * run * (1 - air) + air * (i ? .12 : -.1); f.position.y = .09 + Math.max(0, Math.sin(a)) * .2 * run * (1 - air) + air * .06; });
      const pw = s.pw ? 1 : 0; arms.forEach((a, i) => { a.position.y = .56 + air * .16 + pw * .34; a.position.x = (i ? 1 : -1) * (.42 + air * .07 - pw * .06); a.position.z = -.05 - Math.cos(ph + i * Math.PI + Math.PI) * .17 * run * (1 - air) - pw * .16; const sd = i ? 1 : -1; let rx = 0, rz = 0; if (still > .4) { if (E === 'zwaai' && i) { rz = 2.3 + Math.sin(t * 13) * .45; a.position.y += .22; a.position.x += .08; } if (E === 'wijs' && i) { rx = 1.5; a.position.y += .12; a.position.z -= .18; } if (E === 'blij' || E === 'dans') { rz = sd * (2 + Math.sin(t * 12 + i * 3) * .4); a.position.y += .18; } if (E === 'schrik') { rx = 1.2; rz = sd * -.5; a.position.y += .16; a.position.z -= .1; } if (E === 'lach') { rx = .7; rz = sd * -.5; } if (s.spr && !E) { rx = .4 + Math.sin(t * 7 + i * 2) * .4; } } a.rotation.x = damp(a.rotation.x, rx, 12, dt); a.rotation.z = damp(a.rotation.z, rz, 12, dt); });
      ears.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.x = clamp(-s.vy * .05, -.6, .7) * (day ? .5 : 1.2) + run * (day ? .25 : .55) + Math.sin(t * 2 + i) * .04; e.rotation.z = -sd * (day ? .28 : .22) - sd * air * (day ? .1 : .35) * (s.vy < 0 ? 1 : -.3); if (E === 'verdriet') e.rotation.x += day ? .55 : 1.1; if (E === 'luister') { e.rotation.x -= .3; e.rotation.z += Math.sin(t * 5 + i * 2) * .22; } if (E === 'schrik') { e.rotation.x -= .25; e.rotation.z *= .4; } if (E === 'blij' || E === 'lach') e.rotation.z += Math.sin(t * 18 + i) * .08; });
      tail.rotation.y = Math.sin(t * 5 + ph) * (.2 + run * .2); tail.rotation.x = -run * .3; const k = 1 + Math.sin(t * 9) * .08 + pw * .7; if (B && day) tip.scale.setScalar(1 + (k - 1) * .5); else tip.scale.set(day ? .15 * k : .085 * k, day ? .22 * k : .1 * k, day ? .15 * k : .085 * k);
      bl -= dt; if (bl < 0) bl = 1.5 + Math.random() * 3.5; const ey = s.slaap ? .07 : s.happy || E === 'blij' ? .25 : E === 'lach' ? .16 : E === 'schrik' ? 1.32 : bl < .12 ? .1 : 1; eyes.forEach(e => e.scale.y = damp(e.scale.y, ey, 40, dt));
      // sjaal
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw); t1.set(s.x + sn * .32, s.y + .78, s.z + c * .32); if (first || pts[0].p.distanceTo(t1) > 4) { pts.forEach((q, i) => { q.p.set(t1.x + sn * i * .14, t1.y - i * .06, t1.z + c * i * .14); q.o.copy(q.p); }); first = false; }
      pts[0].p.copy(t1); const d2 = Math.min(dt, .033) ** 2;
      for (let i = 1; i < SN; i++) { const q = pts[i], vx = (q.p.x - q.o.x) * .93, vy = (q.p.y - q.o.y) * .93, vz = (q.p.z - q.o.z) * .93; q.o.copy(q.p); q.p.x += vx + (Math.sin(t * 3 + i * .7) * 5 + sn * 5) * d2; q.p.y += vy - 7 * d2 + Math.sin(t * 5 + i) * 3 * d2; q.p.z += vz + c * 5 * d2; }
      for (let k2 = 0; k2 < 3; k2++) for (let i = 1; i < SN; i++) { const a = pts[i - 1].p, b = pts[i].p; t1.subVectors(b, a); const l = t1.length() || .001; if (l > .15) b.copy(a).addScaledVector(t1, .15 / l); if (b.y < s.gy + .08 && s.y >= s.gy - .1) b.y = s.gy + .08; }
      side.set(c, 0, -sn); for (let i = 0; i < SN; i++) { const w = .085 + i * .006, q = pts[i].p; sp.set([q.x - side.x * w, q.y + .02, q.z - side.z * w, q.x + side.x * w, q.y - .02, q.z + side.z * w], i * 6); } sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
      const h = s.y - s.gy; shadow.visible = s.gy > -50 && h > -.2 && !s.sit; shadow.position.set(s.x, s.gy + .04, s.z); const q = clamp(1.15 - h * .09, .5, 1.1); shadow.scale.set(q, 1, q); ring.visible = h > .4;
    },
    tail(o) { tip.getWorldPosition(o); return o; }, remove() { all.removeFromParent(); } };
}

// ---------- de hemelwalvis ----------
// uit Blender: zelfde maten en scharnierpunten als het oude model
function walvisB() {
  const g = new THREE.Group(), skin = lam(0xffffff, { vc: 1, ev: 1, em: .12, rim: .8 }), M = (k, x, y, z, s = 1, p = g) => { const o = new THREE.Mesh(blendGeo('w', k), skin); o.position.set(x, y, z); o.scale.x = s; o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const body = M('lijf', 0, 0, 0), tail = new THREE.Group(); tail.position.set(0, .95, 5.2); g.add(tail); M('stok', 0, 0, 0, 1, tail); const fk = new THREE.Group(); fk.position.set(0, .05, 2.1); tail.add(fk); const fl = [];
  for (const s of [-1, 1]) { M('fluke', 0, 0, 0, s, fk); const q = new THREE.Group(); q.position.set(s * 2.1, -.7, -1.6); M('vin', 0, 0, 0, s, q); g.add(q); fl.push(q); }
  const sph = G.once('sph', () => new THREE.SphereGeometry(1, 24, 18)), zw = new THREE.MeshBasicMaterial({ color: 0x120c28 }), wt = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const s of [-1, 1]) { const e = new THREE.Mesh(sph, zw); e.position.set(s * 2.24, -.1, -3.3); e.scale.set(.2, .27, .27); g.add(e); for (const [y, z, r] of [[.02, -3.4, .085], [-.2, -3.22, .045]]) { const h = new THREE.Mesh(sph, wt); h.position.set(s * 2.41, y, z); h.scale.setScalar(r); g.add(h); } }
  const turf = G.island(1.75, .6, 3), top = new THREE.Group(); top.position.set(0, 1.92, -.9); top.add(new THREE.Mesh(turf[0], MAT.turf), new THREE.Mesh(turf[1], MAT.rock)); const tr = W?.kind === 2 ? G.coral(0) : W?.kind === 3 ? G.pine(0) : G.tree(1), t1 = new THREE.Mesh(tr[0], MAT.trunk), t2 = new THREE.Mesh(tr[1], MAT.leaf); t1.scale.setScalar(.3); t2.scale.setScalar(.3); t1.position.set(1.15, 0, -.7); t2.position.copy(t1.position); t2.castShadow = true; top.add(t1, t2); g.add(top);
  const r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * 5 - 3, d = new THREE.Mesh(sph, MAT.silver), q = a / 6, w = 2.72 * Math.sqrt(1 - q * q) * (q > 0 ? 1 - .58 * smooth(q) : 1), h = r() * .5 - .06; d.position.set((r() < .5 ? -1 : 1) * w * Math.sqrt(1 - h * h), h * 1.88 * w / 2.72 + (q > 0 ? q * q * .9 : 0), a); d.scale.setScalar(.035 + r() * .06); g.add(d); }
  return { g, seat: top, anim(t) { const q = Math.sin(t * 1.5); tail.rotation.x = q * .2; fk.rotation.x = Math.sin(t * 1.5 - .7) * .28; body.rotation.x = Math.sin(t * 1.5 + 1) * .012; fl.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (Math.sin(t * 1.5 + .8) * .3 - .12); }); } };
}
function makeWhale() {
  if (!window.OUD) return walvisB();
  const g = new THREE.Group(), skin = lam(0x46a5c4, { vc: 1, rim: .8, em: .12 }), b = new THREE.SphereGeometry(1, 48, 32), p = b.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = z; const w = t > 0 ? Math.pow(1 - t * .93, .75) + .06 : 1; const gr = y < -.12 && t < .3 ? Math.sin(x * 34) * .018 : 0; const top = y > 0 ? .78 : 1.0; p.setXYZ(i, x * 2.7 * w, (y * top + gr) * 2.35 * w + (t > 0 ? t * t * .9 : 0), z * 6); const bel = smooth((-y + .05) * 2.4); const v = lerp(.72, 1.75, bel); c.push(v, v, v * 1.02); }
  b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.computeVertexNormals(); const body = new THREE.Mesh(b, skin); body.castShadow = body.receiveShadow = true; g.add(body);
  const tail = new THREE.Group(); tail.position.set(0, .95, 5.2); g.add(tail);
  const fin = (w, d) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * .4, d * .15, w * .9, d * .3, w, d); s.bezierCurveTo(w * .7, d * .75, w * .3, d * .7, 0, d * .55); const e = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 3, curveSegments: 14 }); e.rotateX(Math.PI / 2); const n = e.attributes.position.count; e.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(.75), 3)); return e; };
  const tb = new THREE.SphereGeometry(1, 16, 12); tb.setAttribute('color', new THREE.Float32BufferAttribute(new Array(tb.attributes.position.count * 3).fill(.75), 3)); const tm = new THREE.Mesh(tb, skin); tm.scale.set(.34, .3, 1.9); tm.position.z = 1.2; tail.add(tm);
  const fl = []; for (const s of [-1, 1]) { const f = new THREE.Mesh(fin(2.5, 1.9), skin); f.scale.x = s; f.position.set(0, .05, 2.1); f.material = skin; tail.add(f); const q = new THREE.Group(); q.position.set(s * 2.1, -.7, -1.6); const m = new THREE.Mesh(fin(3.6, 2.3), skin); m.scale.x = s; q.add(m); g.add(q); fl.push(q); m.castShadow = true; }
  skin.side = THREE.DoubleSide;
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), new THREE.MeshBasicMaterial({ color: 0x120c28 })); e.position.set(s * 2.22, -.1, -3.3); g.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); h.position.set(s * 2.4, .03, -3.38); g.add(h); }
  // tuintje op de rug
  const turf = G.island(1.75, .6, 3); const top = new THREE.Group(); top.position.set(0, 1.92, -.9); top.add(new THREE.Mesh(turf[0], MAT.turf), new THREE.Mesh(turf[1], MAT.rock)); const tr = W?.kind === 2 ? G.coral(0) : W?.kind === 3 ? G.pine(0) : G.tree(1); const t1 = new THREE.Mesh(tr[0], MAT.trunk), t2 = new THREE.Mesh(tr[1], MAT.leaf); t1.scale.setScalar(.3); t2.scale.setScalar(.3); t1.position.set(1.15, 0, -.7); t2.position.copy(t1.position); t2.castShadow = true; top.add(t1, t2); g.add(top);
  const dots = []; const r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * 5 - 3, s = r() < .5 ? -1 : 1; const d = new THREE.Mesh(G.once('sph', () => new THREE.SphereGeometry(1, 24, 18)), MAT.silver); const zz = a / 6, xw = 2.66 * Math.sqrt(1 - zz * zz) * (zz > 0 ? Math.pow(1 - zz * .93, .75) + .06 : 1); const h = r() * .5 - .1; d.position.set(s * xw * Math.sqrt(1 - h * h), h * 1.9, a); d.scale.setScalar(.035 + r() * .06); g.add(d); dots.push(d); }
  return { g, seat: top, anim(t) { tail.rotation.x = Math.sin(t * 1.5) * .22; body.rotation.x = Math.sin(t * 1.5 + 1) * .015; fl.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * (Math.sin(t * 1.5 + .8) * .32 - .12); }); } };
}

// ---------- de Schaduw ----------
function makeBoss(cA = [.05, .02, .13], cB = [.22, .07, .4], cR = [.75, .2, 1.3], klein = 0) {
  const g = new THREE.Group(), hurt = { value: 0 }, k = { value: 1 };
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, hurt, uRim: U.uRim }, vertexShader: `uniform float uTime,hurt;varying vec3 vN,vV;varying float vD;
    float w(vec3 p){return sin(p.x*3.+uTime*1.6)*sin(p.y*4.-uTime*1.3)*sin(p.z*3.4+uTime*1.1)+.5*sin(p.x*7.-uTime*2.)*sin(p.y*6.+uTime*2.4);}
    void main(){vec3 p=position;float d=w(p);vD=d;p*=1.+d*(.09+hurt*.2);vec4 v=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*(normal+.35*vec3(cos(p.x*3.+uTime),cos(p.y*4.-uTime),0.)*d));vV=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float hurt;uniform vec3 uRim;varying vec3 vN,vV;varying float vD;void main(){float r=pow(1.-clamp(dot(normalize(vN),normalize(vV)),0.,1.),2.2);vec3 c=mix(vec3(${cA.map(v => v.toFixed(3))}),vec3(${cB.map(v => v.toFixed(3))}),vD*.5+.5);c+=mix(vec3(${cR.map(v => v.toFixed(3))}),uRim*1.4,.35)*r;c+=hurt*vec3(2.5,1.8,1.2);gl_FragColor=vec4(c,1.);}` });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, klein ? 9 : 20), mat); core.position.y = 3; g.add(core);
  const eye = new THREE.Group(); eye.position.y = 3.2; g.add(eye); const w = new THREE.Mesh(new THREE.SphereGeometry(1.02, 28, 20), new THREE.MeshBasicMaterial({ color: 0xfff6e2 })); w.scale.z = .5; w.position.z = 2.35; const ir = new THREE.Mesh(new THREE.SphereGeometry(.56, 24, 16), glowMat(0xff3d7f, 1.8)); ir.scale.z = .45; ir.position.z = 2.75; const pu = new THREE.Mesh(new THREE.SphereGeometry(.27, 16, 12), new THREE.MeshBasicMaterial({ color: 0x0c0418 })); pu.scale.set(.6, 1.35, .4); pu.position.z = 2.95; const hl = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(.22, .25, 3.0); eye.add(w, ir, pu, hl);
  const arms = [], sph = new THREE.IcosahedronGeometry(1, klein ? 1 : 3); for (let i = 0; i < 7; i++) { const a = []; for (let j = 0; j < 9; j++) { const s = new THREE.Mesh(sph, mat); s.scale.setScalar(.62 - j * .058); g.add(s); a.push(s); } arms.push(a); }
  const shards = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.3), i % 2 ? MAT.gold : MAT.silver); s.scale.y = 2; g.add(s); shards.push(s); }
  let blink = 2;
  return { g, hurt, anim(t, dt, look, size) { hurt.value = damp(hurt.value, 0, 3, dt); g.scale.setScalar(size); core.position.y = 3 + Math.sin(t * 1.4) * .25; eye.position.y = core.position.y + .2; const a = Math.atan2(look.x - g.position.x, look.z - g.position.z); eye.rotation.y = a; eye.rotation.x = .18; blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3; eye.scale.y = damp(eye.scale.y, blink < .14 || hurt.value > .5 ? .08 : 1, 25, dt);
    arms.forEach((A, i) => { const b = i / 7 * TAU + Math.sin(t * .5) * .3; A.forEach((s, j) => { const r = 1.3 + j * .48, h = Math.max(.25, 2.1 - j * .42 + Math.sin(t * 2.1 + i * 1.7 - j * .55) * (.22 + j * .14)); s.position.set(Math.cos(b + Math.sin(t * 1.3 + j * .35 + i) * .16) * r, h, Math.sin(b + Math.sin(t * 1.3 + j * .35 + i) * .16) * r); }); });
    shards.forEach((s, i) => { const b = i / 10 * TAU + t * .7; s.position.set(Math.cos(b) * 2.9, 5.6 + Math.sin(t * 2 + i * 1.3) * .35, Math.sin(b) * 2.9); s.rotation.set(t + i, t * 1.4, 0); }); } };
}
