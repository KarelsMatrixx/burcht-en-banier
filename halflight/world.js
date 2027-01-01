// Halflicht: spelwereld, natuurkunde en de speler
let W = null;                                            // huidig hoofdstuk
class World {
  constructor(seed, kind = 1) { this.kind = kind; this.walls = []; this.tree = [0, G.tree, G.coral, G.pine, G.tandboom, G.huis, G.tree][kind]; this.g = new THREE.Group(); scene.add(this.g); this.plats = []; this.cols = []; this.sparks = []; this.ticks = []; this.roleObj = []; this.r = rng(seed); this.seed = seed; this.goal = null; this.start = [0, 0, 0]; }
  add(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); this.g.add(o); return o; }
  only(o, role) { this.roleObj.push([o, role]); return o; }        // zichtbaar voor één wereld
  inst(geo, mat, list, cast = true, recv = false) { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((l, i) => { o.position.set(l[0], l[1], l[2]); o.rotation.set(l[5] || 0, l[3], l[6] || 0); o.scale.setScalar(l[4]); if (l[7]) o.scale.y *= l[7]; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); this.g.add(m); return m; }
  island(x, y, z, r, o = {}) {
    const [a, b] = G.island(r, o.depth || r * 1.25 + 2, this.r() * 90); const t = new THREE.Mesh(a, MAT.turf), k = new THREE.Mesh(b, MAT.rock); t.receiveShadow = true; k.receiveShadow = true; k.castShadow = true; this.add(t, x, y, z); this.add(k, x, y, z);
    const p = { x, y, z, r, ck: o.ck !== false && r > 3, isl: 1 }; this.plats.push(p);
    const R = this.r, blades = [], trees = [[], [], []], bushes = [], fl = [], sh = [], pb = [], free = o.free ?? .5;
    const n = Math.round(r * r * Math.PI * (o.grass ?? [0, 15, 8, 3, 7, 0, 14][this.kind])); for (let i = 0; i < n; i++) { const q = Math.sqrt(R()) * r * .99, an = R() * TAU, X = Math.cos(an) * q, Z = Math.sin(an) * q; const d = noise3(X * .35 + x, 0, Z * .35 + z); if (o.bare && q < o.bare) continue; const e = .28 + (d * .5 + .5) * .5 * (.45 + .55 * smooth(q / r)); blades.push([x + X, y - .02, z + Z, R() * TAU, e * (.75 + R() * .5)]); }
    const gm = this.inst(G.blade(), MAT.grass, blades, false, true);
    const place = (cnt, rad, fn) => { for (let i = 0, tr = 0; i < cnt && tr < 60; tr++) { const an = R() * TAU, q = r * (free + (1 - free) * R()) - rad; const X = Math.cos(an) * q, Z = Math.sin(an) * q; if (Math.abs(X) < (o.lane ?? 2.6)) continue; if (this.cols.some(c => Math.hypot(c.x - x - X, c.z - z - Z) < c.r + rad + .5)) continue; fn(x + X, z + Z); i++; } };
    place(o.trees ?? Math.round(r * .55), .5, (X, Z) => { const v = R() * 3 | 0, s = .85 + R() * .45; trees[v].push([X, y - .05, Z, R() * TAU, s]); this.cols.push({ x: X, z: Z, y, r: .42 }); });
    place(o.bush ?? Math.round(r * .5), .5, (X, Z) => { bushes.push([X, y - .05, Z, R() * TAU, .8 + R() * .7]); });
    place(o.fl ?? Math.round(r * 5), .1, (X, Z) => fl.push([X, y, Z, R() * TAU, .7 + R() * .7])); place(o.sh ?? Math.round(r * .8), .2, (X, Z) => sh.push([X, y - .03, Z, R() * TAU, .6 + R() * 1.1])); place(Math.round(r * .6), .2, (X, Z) => pb.push([X, y, Z, R() * TAU, .5 + R()]));
    trees.forEach((l, v) => { const q = this.tree(v); this.inst(q[0], MAT.trunk, l); this.inst(q[1], (v + (x | 0)) % 2 ? MAT.leaf2 : MAT.leaf, l); if (q[2]) this.inst(q[2], MAT.turf, l, false); }); this.inst(G.bush(), MAT.leaf2, bushes); this.inst(G.flower(), MAT.flower, fl, false); this.inst(G.shroomCap(), MAT.cap, sh); this.inst(G.shroomStem(), MAT.stem, sh, false); this.inst(G.pebble(), MAT.stone, pb);
    return p;
  }
  box(x, y, z, w, d, mat, o = {}) { const m = new THREE.Mesh(G.slab(w, o.h || .45, d, o.rad), mat || MAT.stone); m.castShadow = m.receiveShadow = true; this.add(m, x, y, z); const p = { x, y, z, hw: w / 2, hd: d / 2, mesh: m, ...o }; this.plats.push(p); return p; }
  spark(x, y, z, role) { const m = new THREE.Group(), c = new THREE.Mesh(G.once('spk', () => new THREE.OctahedronGeometry(.2)), role === 'd' ? MAT.gold : MAT.silver); c.scale.y = 1.35; m.add(c); this.add(m, x, y, z); this.only(m, role); this.sparks.push({ x, y, z, role, m, ph: this.r() * 6 }); }
  portal(x, y, z) {
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(1.7, .2, 14, 48), MAT.stone); a.castShadow = true; a.position.y = 1.75; g.add(a);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, k: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float uTime,k;void main(){float r=length(v)*2.,a=atan(v.y,v.x);float s=sin(a*2.+r*7.-uTime*2.5);vec3 c=mix(vec3(1.,.58,.16),vec3(.25,.65,1.),smoothstep(-.35,.35,s));float e=smoothstep(1.,.9,r);gl_FragColor=vec4(c*(.9+k*1.6+pow(r,5.)*1.2),e*(.55+.45*k));}` });
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), m); d.position.y = 1.75; g.add(d); this.add(g, x, y, z); this.goal = { x, y, z, m };
    const lamps = [-1, 1].map(s => { const p = new THREE.Mesh(G.cyl(.07, .11, 1.5, 8), MAT.trunk); p.position.set(s * 2.5, .75, .4); p.castShadow = true; const l = new THREE.Mesh(G.once('sph', () => new THREE.SphereGeometry(1, 24, 18)), glowMat(s < 0 ? 0xffb02e : 0x6fdcff, 1)); l.scale.setScalar(.24); l.position.set(s * 2.5, 1.72, .4); g.add(p, l); return l; }); this.goal.lamps = lamps;
  }
  backdrop(z0, z1) { // verre eilanden en wolken
    const R = this.r, len = Math.abs(z1 - z0) + 70; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, r = 4 + R() * 6; const [a, b] = G.island(r, r * 1.8, R() * 50); const x = s * (24 + R() * 34), y = -9 + R() * 17, z = z0 + 5 - i / 9 * len; const t = new THREE.Mesh(a, MAT.turf), k = new THREE.Mesh(b, MAT.rock); this.add(t, x, y, z); this.add(k, x, y, z); const l = [[], []]; for (let j = 0; j < 4; j++) { const an = R() * TAU, q = R() * r * .7; l[j % 2].push([x + Math.cos(an) * q, y, z + Math.sin(an) * q, R() * 6, 1.1 + R() * .8]); } l.forEach((q, v) => { const T = this.tree(v, 1); this.inst(T[0], MAT.trunk, q, false); this.inst(T[1], i % 2 ? MAT.leaf : MAT.leaf2, q, false); if (T[2]) this.inst(T[2], MAT.turf, q, false); });
      if (i % 3 === 0 && this.kind === 1) { const f = new THREE.Mesh(G.once('wfall', () => { const p = new THREE.PlaneGeometry(1, 1, 1, 1); p.translate(0, -.5, 0); return p; }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uSeaB: U.uSeaB }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float uTime;uniform vec3 uSeaB;${NOISE}void main(){float n=n2(vec2(v.x*14.,v.y*7.+uTime*3.));float e=smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);gl_FragColor=vec4(mix(uSeaB,vec3(1.),n)*1.1,e*(.35+n*.5)*smoothstep(0.,.45,v.y));}` })); f.scale.set(1.8, 22, 1); this.add(f, x - s * r * .5, y + .02, z + r * .92); } }
    if (this.kind === 2) { this.sealife(z0, z1); return; }
    const cl = []; for (let i = 0; i < 26; i++) { const s = R() < .5 ? -1 : 1; cl.push([s * (9 + R() * 46), -13 + R() * (i % 4 ? 6 : 24), z0 + 12 - R() * (len + 30), R() * TAU, .7 + R() * 1.7]); } const m = this.inst(G.cloud(), MAT.cloud, cl, false); this.ticks.push(t => { m.position.x = Math.sin(t * .05) * 3; });
  }
  sealife(z0, z1) { // scholen vissen en lichtbundels
    const R = this.r, len = Math.abs(z1 - z0) + 40; for (let k = 0; k < 4; k++) { const n = 26, m = new THREE.InstancedMesh(G.fish(), k % 2 ? MAT.leaf2 : MAT.leaf, n), o = new THREE.Object3D(), cx = (R() - .5) * 20, cz = z0 - R() * len, cy = 3 + R() * 7, rad = 9 + R() * 9, off = Array.from({ length: n }, () => [R() * 1.4, (R() - .5) * 3, (R() - .5) * 4, .6 + R() * .8]), dir = k % 2 ? 1 : -1; m.frustumCulled = false; this.g.add(m);
      this.ticks.push(t => { for (let i = 0; i < n; i++) { const q = off[i], a = dir * t * .28 + q[0]; o.position.set(cx + Math.cos(a) * (rad + q[2]), cy + q[1] + Math.sin(t * 1.3 + i) * .3, cz + Math.sin(a) * (rad + q[2])); o.rotation.set(0, dir > 0 ? Math.PI - a : -a, Math.sin(t * 9 + i) * .08); o.scale.setScalar(q[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }); }
    const sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uSunCol: U.uSunCol, uSun: U.uSun }, vertexShader: 'varying vec2 v;varying float p;void main(){v=uv;p=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying float p;uniform float uTime,uSun;uniform vec3 uSunCol;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*pow(clamp(v.y,0.,1.),1.4)*(.6+.4*sin(uTime*.7+p));gl_FragColor=vec4(uSunCol,a*(.05+uSun*.32));}' });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(G.once('shaft', () => new THREE.PlaneGeometry(1, 1)), sm); m.scale.set(3 + R() * 5, 46, 1); this.add(m, (R() - .5) * 50, 10, z0 - 8 - R() * len); m.rotation.z = -.32; }
  }
  hopper(x, y, z, r = 1.5) { return this.island(x, y, z, r, { grass: 13, trees: 0, bush: 0, fl: 3, sh: 1, lane: .4, free: .3, ck: false, depth: 2.4 }); }
  dispose() { scene.remove(this.g); const keep = new Set(Object.values(MAT)); this.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); if (o.material && !keep.has(o.material) && !Array.isArray(o.material)) o.material.dispose(); }); }
}

const topAt = (x, z, y, role) => { let b = null, by = 0; for (const p of W.plats) { if (p.solid && !p.solid(role)) continue; const dx = x - p.x, dz = z - p.z; const m = .16; if (p.r ? dx * dx + dz * dz < (p.r + m) * (p.r + m) : Math.abs(dx) < p.hw + m && Math.abs(dz) < p.hd + m) { const h = p.hgt ? p.hgt(x, z) : p.y; if (h <= y && (!b || h > by)) { b = p; by = h; } } } if (b) b.cy = by; return b; };

const DOOD = 5; // seconden wachten na een val
class Player {
  sterf() { this.falls++; this.dead = DOOD; Snd.play('fall'); }
  constructor(role) { this.hero = makeHero(role); this.role = role; this.s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, gr: true, gy: 0, pw: 0, spin: 0 }; this.in = { x: 0, z: 0, jump: 0, pw: 0 }; this.ck = [0, 0, 0]; this.coy = 0; this.buf = 0; this.dj = 0; this.falls = 0; this.sp = 0; this.stun = 0; this.dead = 0; this.held = false; this.en = 1; }
  place(x, y, z) { Object.assign(this.s, { x, y, z, vx: 0, vy: 0, vz: 0, gr: true }); this.ck = [x, y, z]; this.plat = null; }
  physics(dt) {
    const s = this.s, I = this.in; if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) { this.dead = 0; s.x = this.ck[0]; s.y = this.ck[1] + 1.6; this.stun = .45; s.z = this.ck[2]; s.vx = s.vz = s.vy = 0; Snd.play('back'); FX.burst(s.x, s.y, s.z, HERO[this.role].glow, 26, 4); } return; }
    if (this.shot) { s.vy -= this.shot.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.gr = false; s.gy = -99; s.spin = (s.spin + dt * 1.6) % 1 || .01; s.yaw = Math.atan2(-s.vx, -s.vz); FX.emit(s.x, s.y + .5, s.z, 0, 0, 0, HERO[this.role].glow, .35, .7); this.shot.f(this); if (this.shot && s.y < this.ck[1] - 12) { this.shot = null; this.sterf(); } return; }
    if (this.stun > 0) this.stun -= dt; const ctl = this.stun > 0 ? 0 : 1, sp = (W.swim ? 5.6 : 6.6) * (this.slow || 1);
    const p0 = this.plat; if (p0 && p0.px !== undefined && s.gr) { s.x += p0.x - p0.px; s.z += p0.z - p0.pz; s.y += p0.y - p0.py; }
    let ix = I.x * ctl, iz = I.z * ctl; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const acc = (s.gr ? 11 : 6) * (this.stun > 0 ? .25 : 1);
    s.vx = damp(s.vx, ix * sp, acc, dt); s.vz = damp(s.vz, iz * sp, acc, dt); if (l > .12 && ctl) { const ty = Math.atan2(-ix, -iz); let d = ((ty - s.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; s.yaw += d * (1 - Math.exp(-14 * dt)); }
    this.buf -= dt; this.coy -= dt; if (I.jump) { this.buf = .13; I.jump = 0; } if (s.gr) { this.coy = .11; this.dj = 1; }
    if (I.jump === 0 && W.noJump?.(s)) this.buf = 0; if (this.buf > 0 && ctl && W.swim) { this.buf = 0; s.vy = 5.2; s.gr = false; this.plat = null; Snd.play('swim'); for (let i = 0; i < 7; i++) FX.emit(s.x + (Math.random() - .5) * .5, s.y + .2, s.z + (Math.random() - .5) * .5, (Math.random() - .5) * 2, -1 + Math.random() * 2, (Math.random() - .5) * 2, 0xd8fbff, .22, .8, -3); }
    if (this.buf > 0 && ctl && !W.swim) { if (this.coy > 0) { s.vy = 10.2; s.gr = false; this.coy = 0; this.buf = 0; this.plat = null; Snd.play('jump'); FX.burst(s.x, s.y + .1, s.z, 0xffffff, 8, 2, .16, .4, 2); } else if (this.dj) { this.dj = 0; s.vy = 9; this.buf = 0; s.spin = .001; Snd.play('jump2'); FX.burst(s.x, s.y, s.z, HERO[this.role].glow, 14, 2.4, .2, .5, 3); } }
    if (s.spin > 0) { s.spin += dt * 2.5; if (s.spin >= 1) s.spin = 0; }
    const y0 = s.y; if (!s.gr) { s.vy -= (W.swim ? 7.5 : s.vy > 0 ? 25 : 32) * dt; s.vy = Math.max(s.vy, W.swim ? -3.4 : -22); }
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
    Spiegel.nu = this.role; for (const c of W.cols) if ((!c.van || c.van === this.role) && Math.abs(s.y - (c.y || 0)) < 3) { const dx = s.x - c.x, dz = s.z - c.z, d = Math.hypot(dx, dz), m = c.r + .36; if (d < m && d > .001) { s.x = c.x + dx / d * m; s.z = c.z + dz / d * m; } }
    for (const w of W.walls) { if (!w.on() || (!w.hoog && Math.abs(s.y - w.y) > 2.6)) continue; const dx = s.x - w.x, dz = s.z - w.z, ox = w.hw + .4 - Math.abs(dx), oz = w.hd + .4 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) s.x += Math.sign(dx) * ox; else s.z += Math.sign(dz) * oz; } }
    const t = topAt(s.x, s.z, Math.max(y0, s.y) + .42, this.role); s.gy = t ? t.cy : -99;
    if (s.vy <= 0 && t && s.y <= t.cy + (s.gr ? .3 : 0)) { if (!s.gr) { if (s.vy < -5) { Snd.play('land'); FX.burst(s.x, t.y + .1, s.z, 0xffffff, 7, 2, .15, .4, 2); } } s.y = t.cy; s.vy = 0; s.gr = true; s.spin = 0; if (this.plat !== t) { this.plat = t; t.on?.(this); } t.stay?.(this, dt); if (t.ck) { const dx = s.x - t.x, dz = s.z - t.z, d = Math.hypot(dx, dz), q = d > t.r * .5 ? t.r * .5 / d : 1; this.ck = [t.x + dx * q, t.y, t.z + dz * q]; } }
    else if (s.gr) { s.gr = false; this.plat = null; s.vy = Math.min(0, s.vy); }
    if (s.y < this.ck[1] - 13) { this.sterf(); FX.burst(s.x, s.y + 4, s.z, HERO[this.role].glow, 30, 6); }
  }
  pose(dt, t) { this.hero.all.visible = this.dead <= 0; this.hero.pose(this.s, dt, t); }
}
