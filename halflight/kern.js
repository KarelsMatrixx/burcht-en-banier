// Halflight: gedeelde bouwstenen voor de nieuwe hoofdstukken
const IDS = ['', 'glas', 'beurt', 'bel', 'walvis', 'nu', 'schaduw', 'rif', 'doolhof', 'parel', 'kraken', 'slee', 'kanon', 'dans', 'koning'];
CH.forEach((c, i) => { if (c) { c.id = IDS[i]; c.oud = i; } });
const KID = id => CH.find(c => c && c.id === id);
const SPH = () => G.once('sph', () => new THREE.SphereGeometry(1, 24, 18)), BOXG = () => G.once('box1', () => new THREE.BoxGeometry(1, 1, 1));
// decor voor The Clockwork en The Mirror City
const tandwiel = (r, n, h = .3) => G.once(`tand${r},${n},${h}`, () => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, q = i % 4 < 2 ? r : r * .8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const o = new THREE.Path(); o.absarc(0, 0, r * .28, 0, TAU, true); s.holes.push(o); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -h / 2); return g; });
const kleurG = (g, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const v = f(p.getX(i), p.getY(i), p.getZ(i)); c.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
G.tandboom = (v) => G.once('tandboom' + v, () => { const h = 2.3 + v * .6, L = []; const q = [[0, h, 0, 1.25, 10], [.95, h + .75, .25, .8, 8], [-.85, h + .55, -.2, .9, 9], [.1, h + 1.5, .1, .62, 7]]; q.slice(0, 3 + v % 2).forEach(([x, y, z, r, n], i) => L.push([tandwiel(r, n, .34).clone(), 0xffffff, G.M(x, y, z, 1, 1, 1, .3 * (i - 1), .5 * i, i)])); L.forEach(l => l[0] = kleurG(l[0], (x, y) => .82 + y * .2)); return [G.merge([[G.cyl(.12, .2, h, 8), 0xffffff, G.M(0, h / 2, 0)], [G.cyl(.3, .36, .3, 10), 0xffffff, G.M(0, .15, 0)]]), G.merge(L)]; });
G.huis = (v) => G.once('huis' + v, () => { const h = [3.2, 4.6, 2.5][v], w = [1.5, 1.15, 1.8][v], L = [[new THREE.BoxGeometry(w, h, w), 0xffffff, G.M(0, h / 2, 0)]], R = []; if (v === 1) R.push([new THREE.ConeGeometry(w * .8, 1.1, 4), 0xffffff, G.M(0, h + .5, 0, 1, 1, 1, 0, Math.PI / 4)]); else R.push([new THREE.BoxGeometry(w * 1.14, .2, w * 1.14), 0xffffff, G.M(0, h, 0)], [new THREE.CylinderGeometry(w * .3, w * .3, .7, 10), 0xffffff, G.M(w * .15, h + .4, 0)]); const g = G.merge(L), wi = []; for (let y = .7; y < h - .4; y += .75) for (let k = 0; k < 4; k++) for (const x of [-.28, .28]) { const a = k * Math.PI / 2; wi.push([BOXG(), (y * 7 + x * 9 + k | 0) % 3 ? 0xffffff : 0x555577, G.M(Math.cos(a) * w * .51 - Math.sin(a) * x * w, y, Math.sin(a) * w * .51 + Math.cos(a) * x * w, .04, .36, .24, 0, -a)]); } return [g, G.merge(R), G.merge(wi)]; });
// de speler (echt of bot) naar een doel sturen; springt vanzelf als er geen grond meer voor hem ligt
function stuurNaar(pl, p, dt) {
  const s = pl.s, c = CH[ch], I = { x: 0, z: 0, jump: 0 }; pl.sj = (pl.sj || 0) - dt; if (!p || pl.dead > 0) return I; if (p.mx !== undefined) { I.x = p.mx; I.z = p.mz || 0; if (p.spring && pl.sj <= 0) { I.jump = 1; pl.sj = .4; } return I; }
  if (p.x === undefined) return I; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d > (p.dicht || .12)) { const k = Math.min(1, d / (s.gr ? .7 : 1.1)) * (p.v || 1); I.x = dx / d * k; I.z = dz / d * k; }
  if (p.spring && s.gr && pl.sj <= 0) { I.jump = 1; pl.sj = .4; } else if (!p.vlak && d > .3 && pl.sj <= 0) { const ax = s.x + dx / d * .75, az = s.z + dz / d * .75; if (s.gr && !topAt(ax, az, s.y + .5, pl.role)) { I.jump = 1; pl.sj = .35; } else if (!s.gr && s.vy < -2 && pl.dj && d > 1.1 && !topAt(s.x + dx / d * .5, s.z + dz / d * .5, s.y, pl.role)) { I.jump = 1; pl.sj = .35; } }
  return I;
}
function botEcht(c, dt) {
  const p = c.plan(pal.role) || {}, I = stuurNaar(pal, p, dt), s = pal.s; pal.in.x = I.x; pal.in.z = I.z; if (I.jump) pal.in.jump = 1; s.pw = p.pw ? 1 : 0; pal.tk = (pal.tk || 0) - dt; if (p.tik && pal.tk <= 0 && !(pal.dead > 0)) { s.fl = (s.fl | 0) + 1; pal.tk = .35; } c.invoer?.(pal, dt); pal.slow = 1;
  let r = dt; while (r > 0) { const q = Math.min(r, .017); pal.physics(q); r -= q; } if (pal.dead > 0) s.done = 0; else if (W.goal && near(s, W.goal, 1.9) && !W.goal.lock?.()) s.done = 1;
}
// automatische testspeler voor dezelfde hoofdstukken
function autoEcht(dt) { const c = CH[ch], p = c.plan(me.role) || {}, I = stuurNaar(me, p, dt); if (I.jump) me.in.jump = 1; if (c.pw === 'hold') power(!!p.pw); else if (c.pw === 'tap' && c.out) power(!!p.pw); else if (c.pw === 'tap') { me.tk = (me.tk || 0) - dt; if (p.tik && me.tk <= 0) { power(true); power(false); me.tk = .35; } } return [I.x, I.z]; }
const mijn = () => solo ? ['d', 'n'] : [me.role], dood = r => (r === me.role ? me.dead : pal.dead) > 0, PLR = r => r === me.role ? me : pal;
const doelPunt = r => ({ x: W.goal.x + (r === 'd' ? -.7 : .7), z: W.goal.z + .6 });
// geraakt worden, ook voor de bot
function raak(r, dx, dz, up = 5) { if (Reso.t > 0) return; const p = PLR(r); if (p.inv > 0 || p.dead > 0) return; if (r === me.role) return ouch(dx, dz, up); if (!solo) return; const s = p.s, l = Math.hypot(dx, dz) || 1; p.inv = 1.4; p.stun = .6; s.vx = dx / l * 8; s.vz = dz / l * 8; s.vy = up; s.gr = false; p.plat = null; }
const invTik = dt => { for (const r of mijn()) { const p = PLR(r); p.inv = Math.max(0, (p.inv || 0) - dt); } };
// drukken op de knop: geeft voor elke speler die hier bestuurd wordt door dat hij net tikte
function tikken(c, f) { c._fl ||= {}; for (const r of mijn()) { const v = RS(r).fl | 0; if (c._fl[r] === undefined || v < c._fl[r]) c._fl[r] = v; if (v !== c._fl[r]) { c._fl[r] = v; f(r); } } }

// ---------- spiegelstad: ieder loopt in zijn eigen ruimte, de ander hangt ondersteboven aan het plafond ----------
const Spiegel = {
  aan(H = 7.4) { this.H = H; W.SH = H; this.g = {}; this.k = 0; for (const r of ['d', 'n']) { const q = new THREE.Group(); W.g.add(q); this.g[r] = q; if (r !== me.role) { q.scale.y = -1; q.position.y = H; } } this.g[pal.role].add(pal.hero.all); W.spiegel = 1; },
  voor(r, f) { const g = W.g; W.g = this.g[r]; const a = W.plats.length, b = W.cols.length, c = W.walls.length; try { f(); } finally { W.g = g; } W.plats.slice(a).forEach(p => { const o = p.solid; p.solid = q => q === r && (!o || o(q)); }); W.cols.slice(b).forEach(p => { const R = p.r; p.van = r; Object.defineProperty(p, 'r', { get: () => R }); }); W.walls.slice(c).forEach(w => { const o = w.on; w.on = () => o() && Spiegel.nu === r; }); },
  poort(x, y, z) { for (const r of ['d', 'n']) this.voor(r, () => W.portal(x, y, z)); const M = W.goal; M.m = { uniforms: { k: { value: 0 } } }; const gs = []; W.g.traverse(o => { if (o.material?.uniforms?.k) gs.push(o.material.uniforms.k); }); W.ticks.push(() => gs.forEach(u => u.value = M.m.uniforms.k.value)); },
  eil(x, y, z, r, o) { const q = []; for (const k of ['d', 'n']) this.voor(k, () => { q.push(W.island(x, y, z, r, { bush: 0, ...o, lane: o.lane === 0 ? 0 : 4.3 })); }); return q; },
  // de stad boven je werpt geen schaduw op jouw straat
  klaar() { this.g[other(me.role)].traverse(o => { o.castShadow = false; }); },
  cam(s, v = 0) { const P = PORT(), H = this.H; return P ? [s.x * .75, H * .5 + .4, s.z + 13, s.x * .8, H * .5 - .1, s.z - 6 - v] : [s.x * .8, H * .5 + .2, s.z + 9.5, s.x * .85, H * .5 - .2, s.z - 6 - v]; }
};

// ---------- twee sporen: jouw knop maakt het pad van je partner ----------
class Sporen {
  // o: X(r) plek van het spoor, T hoe lang een pad blijft, stijl {d,n}, H stijging per groep
  constructor(c, o) { Object.assign(this, { c, T: 3.4, H: .35, groep: [], mat: { d: lam(0xffc46a, { em: .35, rim: .9 }), n: lam(0x7fd4ff, { em: .35, rim: .9 }) } }, o); this.k = { d: 0, n: 0 }; this.na = { d: 0, n: 0 }; c.sp = this; }
  X(r) { return r === 'd' ? -2.3 : 2.3; }
  leg(z, y, lijst) { // lijst: aantal stenen per groep; geeft [z, y] van het eind
    for (const spec of lijst) { const n = spec.n || spec, mv = spec.mv || 0, T = spec.T || this.T, gr = { z0: z, n, T, st: { d: [], n: [] } }; for (let i = 0; i < n; i++) { z -= i ? 2.75 : 2.35; y += this.H / n * 2; for (const r of ['d', 'n']) { const maak = () => { const x = this.X(r) + (mv ? 0 : Math.sin(i * 1.7 + this.groep.length) * .35), p = W.box(x, y, z, 2.5, 2.2, this.mat[r], { h: .4, rad: .5 }); Object.assign(p, { x0: x, y0: y, mv, i, ph: i * .9 + (r === 'd' ? 0 : 2), q: 0 }); p.solid = q => q === r && (this.aan(r) || this.na[r] > 0) && p.q > .35; p.mesh.castShadow = true; gr.st[r].push(p); const gh = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 40).rotateX(-Math.PI / 2), glowMat(HERO[other(r)].glow, 1, { alpha: .4, add: 1 })); W.add(gh, x, y + .03, z); p.gh = gh; if (i === 1 || i === 4) W.spark(x, y + 1, z, r); }; this.c.spiegel ? Spiegel.voor(r, maak) : maak(); } }
      gr.z1 = z; z -= 3.1; if (!spec.uit) { const rust = () => { const b = W.box(0, y, z, this.c.spiegel ? 4.4 : 8.2, 3, this.c.mat || MAT.stone, { h: .6, rad: .6 }); b.ck = true; b.rust = 1; }; this.c.spiegel ? ['d', 'n'].forEach(r => Spiegel.voor(r, rust)) : rust(); } gr.zr = z; this.groep.push(gr); z -= 1.5; }
    return [z, y];
  }
  aan(r) { return (RS(other(r)).a3 || 0) > 0; }
  tick(t, dt) {
    tikken(this.c, r => { if (dood(r)) return; const s = RS(r), o = RS(other(r)), g = this.voor(other(r), o); if ((s.a3 || 0) > .12) { s.a3 = 0; if (r === me.role) Snd.play('wrong'); } else { s.a3 = (g || this).T * (1 + (W.hulp || 0) * .18); Snd.play('ping'); FX.burst(s.x, s.y + 1, s.z, HERO[r].glow, 26, 7, .3, .7, 1); } });
    for (const r of mijn()) { const s = RS(r); s.a3 = Math.max(0, (s.a3 || 0) - dt); }
    const over = RS(me.role).a3 || 0, g0 = this.voor(pal.role, pal.s); $('kracht').style.setProperty('--e', over > 0 ? over / (g0 || this).T : 1); $('kracht').classList.toggle('leeg', over > .12);
    for (const r of ['d', 'n']) { const a = this.aan(r); this.na[r] = a ? .22 : Math.max(0, this.na[r] - dt); const s = RS(r), rest = RS(other(r)).a3 || 0; for (const g of this.groep) { const d = g.z0 - s.z, ver = d < -34 || d > 26; for (const p of g.st[r]) { p.q = damp(p.q, a ? 1 : 0, a ? 14 - p.i : 16, dt); p.mesh.visible = !ver && p.q > .03; p.gh.visible = !ver && !a; if (p.mv) p.x = p.x0 + Math.sin(t * 1.1 + p.ph) * p.mv; const k = Math.max(.02, p.q), w = a && rest < .8 ? Math.sin(t * 40) * .05 : 0; this.vorm(r, p, k, t, w); p.gh.position.x = p.x; } } }
  }
  vorm(r, p, k, t, w) { const m = p.mesh, tr = r === 'n' ? 1 : 0; if (tr) { m.scale.set(k, k, k); m.rotation.y = (1 - k) * 2.4; m.position.set(p.x + w, p.y, p.z); } else { m.scale.setScalar(Math.min(1, k * 1.05)); m.rotation.y = 0; m.position.set(p.x + w - (1 - k) * 5, p.y - (1 - k) * 2, p.z); } }
  voor(r, s) { return this.groep.find(g => s.z > g.z1 - 1.4); }
  // wat doet een slimme speler
  plan(r) {
    const s = RS(r), o = RS(other(r)), g = this.voor(r, s), go = this.voor(other(r), o), u = {}; const ow = go && o.z < go.z0 + 5.5; if (ow && !dood(other(r)) && (s.a3 || 0) <= .02) u.tik = 1;
    if (!g) return u; if (s.z > g.z0 + 1.6) { u.x = this.X(r); u.z = g.z0 + .75; return u; } const rest = o.a3 || 0, n = g.st[r].find(p => p.z < s.z - .55);
    const aanRand = s.z > g.z0 - .2; if (aanRand) { if (rest > Math.min(g.T * .72, 1.9) && g.st[r][0].q > .6) { u.x = n.x; u.z = n.z; } else { u.x = this.X(r); u.z = g.z0 + .75; } return u; }
    if (n) { u.x = n.x; u.z = n.z; if (s.gr && !n.solid(r)) { u.x = s.x; u.z = s.z; } return u; } u.x = this.c.spiegel ? 0 : this.X(r); u.z = g.zr; return u;
  }
}

// ---------- wip: de een gaat omhoog als de ander omlaag gaat ----------
class Wip {
  constructor(c, o) { Object.assign(this, { c, sch: [], R: 3.2 }, o); c.wip = this; }
  X(r) { return this.c.spiegel ? 0 : r === 'd' ? -2.3 : 2.3; }
  schacht(z, y, o = {}) { const S = { z, y, R: o.R || this.R, w: {}, o: 0, sl: o.sl || 0, i: this.sch.length }; for (const r of ['d', 'n']) { const maak = () => { const p = W.box(this.X(r), y, z, 3.9, 3.9, this.c.mat2 || MAT.stone, { h: .6, rad: .5 }); p.S = S; S.w[r] = p; const t = new THREE.Mesh(tandwiel(1.5, 12, .3), r === 'd' ? MAT.goud : MAT.zilver); t.rotation.x = Math.PI / 2; t.position.y = -.6; p.mesh.add(t); p.tw = t; if (S.sl) { const sl = new THREE.Group(), st = new THREE.Mesh(G.cyl(.08, .08, 7, 8), MAT.trunk), b = new THREE.Mesh(SPH(), lam(0xb8404a, { em: .35, rim: 1.2 })); st.position.y = -3.5; b.position.y = -7; b.scale.setScalar(.75); b.castShadow = true; sl.add(st, b); W.add(sl, this.X(r), y + 8.6, z); p.sl = sl; } }; this.c.spiegel ? Spiegel.voor(r, maak) : maak(); } this.sch.push(S); return S; }
  cur(r) { const s = RS(r); return this.sch.find(S => s.z > S.z - 2.2); }
  tick(t, dt) {
    const D = RS('d'), N = RS('n'), auth = solo || me.role === 'd'; for (const S of this.sch) { const hier = [D, N].filter(s => Math.abs(s.z - S.z) < 16).length; if (!hier) continue; const wil = (N.pw ? 1 : 0) - (D.pw ? 1 : 0); if (auth) { S.o = clamp(S.o + (wil ? wil * .75 : -Math.sign(S.o) * Math.min(Math.abs(S.o), .25 * dt) / dt) * dt, -1, 1); if (S === this.nu()) me.role === 'd' ? me.s.a4 = S.o : pal.s.a4 = S.o; } else if (S === this.nu() && D.a4 !== undefined) S.o = damp(S.o, D.a4, 12, dt);
      for (const r of ['d', 'n']) { const p = S.w[r], k = (r === 'd' ? S.o : -S.o), y = S.y + (k > 0 ? k * S.R : k * 1.1); p.y = y; p.mesh.position.y = y; p.tw.rotation.z += wil * dt * 2; if (p.sl) { const a = Math.sin(t * 1.5 + S.i + (r === 'd' ? 0 : 1.6)) * 1.0; p.sl.rotation.z = a; p.sl.visible = !(S.z > me.s.z + 4.5 && S.z < me.s.z + 17); const s = RS(r), bx = p.x + Math.sin(a) * 7, by = S.y + 8.6 - Math.cos(a) * 7; if (mijn().includes(r) && Math.abs(s.z - S.z) < 1.3 && Math.hypot(s.x - bx, s.y + .7 - by) < 1.15) raak(r, Math.sign(Math.cos(t * 1.5)) * .2, 1, 5); } } }
  }
  nu() { return this.sch.find(S => RS('d').z > S.z - 2.2 || RS('n').z > S.z - 2.2); }
  plan(r, eind) {
    const s = RS(r), o = RS(other(r)), S = this.cur(r), So = this.cur(other(r)), u = {}; if (So && (!S || S.i > So.i || (S.i === So.i && r === 'n'))) { if (Math.abs(o.z - So.z) < 2.3) u.pw = 1; } // de ander eerst omhoog
    if (!S) return Object.assign(u, eind); const p = S.w[r], op = Math.abs(s.z - S.z) < 2.0 && Math.abs(s.x - p.x) < 2.1; if (!op) { if (s.z > S.z + 2.6 && Math.abs(p.y - S.y) > .5) return Object.assign(u, { x: p.x, z: S.z + 3 }); if (s.z > S.z + 2) return Object.assign(u, { x: p.x, z: s.z > S.z + 3.2 ? S.z + 3 : S.z }); }
    if (p.y > S.y + S.R - .35) return Object.assign(u, { x: p.x, z: S.z - 3.4 }); return Object.assign(u, { x: p.x, z: S.z });
  }
}

// ---------- de klok: Ember duwt de tijd vooruit, Dew draait hem terug, samen staat hij stil ----------
class Klok {
  constructor(c, basis = 1) { this.c = c; this.basis = basis; this.tau = 0; this.v = 0; c.kl = this; }
  tick(dt, v) { const D = RS('d'), N = RS('n'), a = D.pw, b = N.pw; const w = v ?? (a && b ? 0 : a ? this.basis * 2.3 + .6 : b ? -this.basis * 1.3 - .4 : this.basis); this.v = damp(this.v, w, 8, dt); if (solo || me.role === 'd') { this.tau += this.v * dt; RS('d').a4 = this.tau; } else { this.tau += this.v * dt; if (D.a4 !== undefined) this.tau = Math.abs(D.a4 - this.tau) > 2 ? D.a4 : damp(this.tau, D.a4 + this.v * .06, 5, dt); } }
}
// twee figuurtjes van zes seconden geleden
class Nabeeld { constructor(D = 6) { this.D = D; this.b = { d: [], n: [] }; this.h = {}; for (const r of ['d', 'n']) { const g = new THREE.Group(), m = glowMat(HERO[r].glow, .9, { alpha: .42, add: 1 }), a = new THREE.Mesh(SPH(), m), b = new THREE.Mesh(SPH(), m); a.scale.set(.42, .46, .4); a.position.y = .5; b.scale.set(.46, .42, .43); b.position.y = 1.15; g.add(a, b); for (const s of [-1, 1]) { const e = new THREE.Mesh(SPH(), m); e.scale.set(.1, r === 'd' ? .26 : .42, .07); e.position.set(s * .26, r === 'd' ? 1.6 : 1.75, 0); g.add(e); } W.add(g); g.visible = false; this.h[r] = g; } }
  tick(t) { for (const r of ['d', 'n']) { const s = RS(r), B = this.b[r]; if (s.z > -900 && !dood(r)) B.push([t, s.x, s.y, s.z]); while (B.length > 1 && B[1][0] < t - this.D) B.shift(); const q = B[0], ok = q && q[0] <= t - this.D + .1 && t - q[0] < this.D + 1; this.h[r].visible = !!ok; if (ok) this.h[r].position.set(q[1], q[2] + Math.sin(t * 4) * .05, q[3]); } }
  op(r, x, z, d) { const h = this.h[r]; return h.visible && Math.hypot(h.position.x - x, h.position.z - z) < d; } }
const bordje = (i, x, y, z, s = 1.2) => { const m = SYM.plane(i, s, 1.6); W.add(m, x, y, z); return m; };
const IJSP = () => G.once('ijspil', () => new THREE.ConeGeometry(.95, 2.7, 6));

// tekst als lichtend bordje
const cijfer = (x, s = 1.4, kl = '#ffffff', gl = 1.5) => { const t = G['cf' + x] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.font = '900 88px Fraunces,Georgia,serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(x, 64, 70); const T = new THREE.CanvasTexture(c); T.anisotropy = 4; return T; })(); return new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(kl).multiplyScalar(gl), transparent: true, depthWrite: false, side: THREE.DoubleSide })); };
// hoek tussen -pi en pi
const hk = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const rondje = (s, cx, cz, t) => ({ mx: Math.cos(t * 4) + (cx - s.x) * .35, mz: Math.sin(t * 4) + (cz - s.z) * .35 });
