// Halflight: polijst. Iconen op de knoppen, een rustige start en een camera die om de knoppen heen kijkt.
const IC = {
  Jump: 'M12 19V6M6.5 11L12 5.5 17.5 11', Swim: 'M12 15V5M7.5 9L12 4.5 16.5 9M3 19c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0',
  Bloom: 'M12 12m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M12 9.4C9 7 10 3 12 3s3 4 0 6.4M14.500 12c2.400-3 6.500-2 6.500 0s-4 3-6.500 0M12 14.600c3 2.400 2 6.400 0 6.400s-3-4 0-6.400M9.500 12c-2.400 3-6.500 2-6.500 0s4-3 6.500 0',
  Pull: 'M5 5c9 0 14 4 14 11M19 16l-3.500-3.500M19 16l3-4M5 5v6M5 5h6', Help: 'M7 12.500V7a1.500 1.500 0 0 1 3 0v4V5.500a1.500 1.500 0 0 1 3 0V11V6.500a1.500 1.500 0 0 1 3 0V13c0 5-2 7-5.500 7S6 18 4.500 14.500C4 13 5.500 12 7 12.500Z',
  Light: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.4M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400',
  Flash: 'M13 3L6 13h5l-1 8 8-11h-5l0-7Z', Zap: 'M13 3L6 13h5l-1 8 8-11h-5l0-7Z', Burn: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2 .5-3-.5-6 2-9Z',
  Fire: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v5M12 17v5M2 12h5M17 12h5', Boost: 'M5 6l6 6-6 6M12 6l6 6-6 6', Throw: 'M15 9m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M10 14l-6 6M8 10l-4 4M14 16l-3 4',
  Swing: 'M5 19L15 9M13 5l6 6-3 3-6-6 3-3ZM3 9c0-3 2-5 5-5', Strike: 'M12 3v6M12 21v-4M4 8l4 3M20 8l-4 3M5 17l4-2M19 17l-4-2', Bump: 'M3 12h7M21 12h-7M7 8l4 4-4 4M17 8l-4 4 4 4',
  Bubble: 'M10 13m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M18.500 6m-2.500 0a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0M7 12c0-1.500 1-2.500 2.500-3', Sing: 'M9 18m-3 0a3 2.500 0 1 0 6 0a3 2.500 0 1 0-6 0M12 18V5l7-2v4l-7 2',
  Heavy: 'M6 9h12l2 11H4L6 9ZM12 9m-3-3a3 3 0 1 1 6 0c0 1.500-1 2-1 3M10 9C10 8 9 7.500 9 6', Forward: 'M4 6l7 6-7 6V6ZM13 6l7 6-7 6V6Z', Back: 'M20 6l-7 6 7 6V6ZM11 6l-7 6 7 6V6Z', Time: 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 7v5l3.500 2',
  Turn: 'M19 12a7 7 0 1 1-2.500-5.4M17 3v4.500h-4.500', Press: 'M12 4v11M7 10.500L12 15.500l5-5M5 20h14', Give: 'M4 5v14M8 12h12M15 7l5 5-5 5', Hug: 'M12 20C4 14 3.500 9.500 6 7c2-2 5-1 6 1.500C13 6 16 5 18 7c2.500 2.500 2 7-6 13Z', Hold: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', Flip: 'M4 9h13M13 5l4 4-4 4M20 15H7M11 11l-4 4 4 4'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || IC.Hold}"/></svg>`;
// de knop krijgt een icoon; het woord blijft eronder staan tot je de knop kent
const kent = store.get('kent', {});
function zetKnop(e, n) { if (e.dataset.naam === n) return; e.dataset.naam = n; e.setAttribute('aria-label', n); e.innerHTML = ic(n); e.classList.toggle('kent', (kent[n] | 0) >= 12); }
function knopTik(e) { const n = e.dataset.naam; e.classList.remove('golf'); void e.offsetWidth; e.classList.add('golf'); if (!n || (kent[n] | 0) >= 12) return; kent[n] = (kent[n] | 0) + 1; if (kent[n] >= 12) { e.classList.add('kent'); store.set('kent', kent); } else if (kent[n] % 4 === 0) store.set('kent', kent); }
for (const id of ['spring', 'kracht', 'hartje']) $(id).addEventListener('pointerdown', () => knopTik($(id)));

// ---------- een ding tegelijk: eerst de titel, dan de knoppen, dan pas het gesprek ----------
const Regie = { k: '', vrij() { return !(cardT > 0) && !(Aankomst.t > 0) && !(Groot.t > 0) && !trans; },
  tik() { const k = CH[ch]?.film ? '' : Aankomst.t > .1 || Groot.t > .1 ? 'aankomst' : cardT > .3 ? 'titel' : ''; if (k !== this.k) { this.k = k; document.body.dataset.regie = k; } const v = $('vraagknop'), s = Hint.t > 9 || Hint.v > 0; if (this.v !== s) { this.v = s; v.classList.toggle('aan', s); } },
  bewaard() { const e = $('opslag'); e.classList.remove('aan'); void e.offsetWidth; e.classList.add('aan'); } };

// ---------- camera: jouw figuur blijft uit de buurt van de knoppen en de randen ----------
const Kader = { x: 0, y: 0, P: new V3(), R: new V3(), O: new V3(), M: new THREE.Matrix4(), Q: new THREE.Quaternion(),
  duw(dt) {
    const c = CH[ch]; if (stage !== 'spel' || !me || !c || c.fly || c.ride || c.film || c.lens || c.duel || c.fin || c.out || dusk > 0 || me.dead > 0 || Aankomst.t > 0) { this.x = damp(this.x, 0, 4, dt); this.y = damp(this.y, 0, 4, dt); } else {
      camera.updateMatrixWorld(); const d = this.P.set(me.s.x, me.s.y + .75, me.s.z).distanceTo(camera.position), h = Math.tan(camera.fov * Math.PI / 360), w = h * camera.aspect; this.P.project(camera); if (this.P.z > 1) return;
      const nx = this.P.x, ny = this.P.y, por = innerWidth < innerHeight, ox = por ? .62 : .8, oy = por ? (nx > .05 ? -.34 : -.52) : -.6, tx = clamp(nx, -ox, por && ny < -.3 ? .3 : ox), ty = clamp(ny, oy, .5);
      this.x = damp(this.x, (nx - tx) * d * w, 5, dt); this.y = damp(this.y, (ny - ty) * d * h, 5, dt);
    }
    if (Math.abs(this.x) + Math.abs(this.y) > .002) { this.R.set(1, 0, 0).applyQuaternion(camera.quaternion); this.O.set(0, 1, 0).applyQuaternion(camera.quaternion); camera.position.addScaledVector(this.R, this.x).addScaledVector(this.O, this.y); }
  } };

// ---------- gewicht: stofringen, opstuiven, een lens die meebeweegt en vloeren die inveren ----------
const Zwaar = { R: [], v: 0, f: 0, fk: 0, dips: new Set(), lg: true, ls: 0,
  ring(x, y, z, s = 1, c = 0xffffff) { let r = this.R.find(q => q.t >= 1); if (!r) { if (this.R.length > 9) return; r = { t: 1, m: new THREE.Mesh(G.once('stofring', () => new THREE.RingGeometry(.72, 1, 36).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })) }; scene.add(r.m); this.R.push(r); } r.t = 0; r.s = s; r.m.material.color.set(c); r.m.position.set(x, y + .06, z); r.m.visible = true; },
  land(p, t, v) { const s = p.s, k = clamp(v / 18); this.ring(s.x, t.cy, s.z, .7 + k * 1.1); if (p === me) this.fk = Math.max(this.fk, k * 3.2); if (t.mesh && !t.r) { t.dipv = (t.dipv || 0) - .9 - k * 1.7; this.dips.add(t); } },
  // de veerbeweging staat los van wat het hoofdstuk zelf met de vloer doet
  voor() { for (const p of this.dips) if (p.dipo) { p.mesh.position.y -= p.dipo; p.dipo = 0; } },
  na(dt) { const d = Math.min(dt, .03); for (const p of this.dips) { p.dip = p.dip || 0; p.dipv += (-p.dip * 260 - p.dipv * 13) * d; p.dip = clamp(p.dip + p.dipv * d, -.16, .08); if (Math.abs(p.dip) < .002 && Math.abs(p.dipv) < .03) { p.dip = p.dipv = 0; this.dips.delete(p); } else { p.dipo = p.dip; p.mesh.position.y += p.dipo; } } },
  tik(dt) {
    for (const r of this.R) if (r.t < 1) { r.t += dt * 2.9; const k = 1 - Math.pow(1 - clamp(r.t), 3); r.m.scale.setScalar(r.s * (.35 + k)); r.m.material.opacity = (1 - clamp(r.t)) * .6; if (r.t >= 1) r.m.visible = false; }
    if (stage !== 'spel' || !me) return; const s = me.s, v = Math.hypot(s.vx, s.vz); if (s.gr && !(me.dead > 0) && !CH[ch].ride && !CH[ch].fly) { if (v > 4.5 && this.ls < 1.5) { for (let i = 0; i < 6; i++) FX.emit(s.x, s.y + .1, s.z, -s.vx * .25 + (Math.random() - .5) * 2, .8 + Math.random(), -s.vz * .25 + (Math.random() - .5) * 2, 0xffffff, .16, .4, 1); this.ls = v; } if (v < 1) this.ls = 0; }
    // lens: iets wijder bij vaart en bij een harde landing
    const c = CH[ch], w = c.ride || c.fly ? clamp((Math.abs(s.vz || 0) - 12) / 20) * 7 : clamp((-s.vy - 10) / 12) * 5; this.fk = damp(this.fk, 0, 9, dt); this.f = damp(this.f, w, 4, dt); const f = (innerWidth < innerHeight ? 66 : 50) + this.f - this.fk; if (Math.abs(camera.fov - f) > .03) { camera.fov = f; camera.updateProjectionMatrix(); }
  } };

// ---------- leren door te doen: een handeling tegelijk, alleen de eerste keer ----------
const Les = { d: store.get('les', {}), n: '', t: 0, weg(k) { this.d[k] = 1; store.set('les', this.d); this.n = ''; Snd.play('tile'); $('les').classList.add('goed'); },
  tik(dt) {
    const e = $('les'), K = $('kracht'), c = CH[ch], rust = Regie.vrij() && !(Groot.t > 0) && !(me.dead > 0) && !losse(c) && !window.AUTO; let n = ''; const s = me.s;
    if (rust) { if (!this.d.loop) n = 'loop'; else if (!this.d.spring && !c.ride && !c.fly && this.rand(s)) n = 'spring'; else if (!this.d.dubbel && !W.swim && !c.ride && !c.fly && this.lucht(s)) n = 'dubbel'; }
    if (!this.d.loop) { this.w = (this.w || 0) + Math.hypot(s.vx || 0, s.vz || 0) * dt; if (this.w > 3) this.weg('loop'); } if (!this.d.spring && !s.gr && s.vy > 5) this.weg('spring'); if (!this.d.dubbel && s.spin > 0 && !W.swim) this.weg('dubbel');
    if (n !== this.n) { this.n = n; if (n) { e.classList.remove('goed'); e.dataset.k = n; e.innerHTML = { loop: '<i class="duimpje"></i><b>Drag to walk</b>', spring: '<b>Tap to jump</b>', dubbel: '<b>Tap again in the air</b>' }[n]; } e.classList.toggle('aan', !!n); $('spring').classList.toggle('wijs', n === 'spring' || n === 'dubbel'); }
    const nm_ = K.dataset.naam, nw = !K.hidden && nm_ && !(kent[nm_] > 0) && rust; if (this.k !== nw) { this.k = nw; K.classList.toggle('wijs', nw); }
  },
  rand(s) { if (!s.gr) return false; const a = s.z - 1.5; return !topAt(s.x, a, s.y + .5, me.role) && !topAt(s.x + .8, a, s.y + .5, me.role) && !topAt(s.x - .8, a, s.y + .5, me.role); }, lucht(s) { return !s.gr && s.vy < 1 && me.dj > 0 && s.gy < -50; } };

// ---------- per wereld een groot moment ----------
const kern_ = (k, a = .16) => smooth(clamp(Math.min(k, 1 - k) / a));
const Groot = { t: 0, T: 0, m: null, ruil: 0, rol: 0, gezien: '',
  L: {
    // wereld 1: achter jullie brokkelt de weg af terwijl het uit de wolken omhoogkomt
    nu: { k: 1, T: 7, ok: () => me.s.z > CH[ch].mid.z - 6, start(m) { m.b = makeBoss(); m.h = new THREE.Group(); m.h.add(m.b.g); W.g.add(m.h); const zz = Math.max(me.s.z, pal.s.z); m.P = W.plats.filter(p => p.z - (p.r || p.hd || 1) > zz + .8).sort((a, b) => b.z - a.z); W.plats = W.plats.filter(p => !m.P.includes(p)); m.P.forEach((p, i) => { p.v = 0; p.w = 1.3 + i / m.P.length * 3.1; }); Snd.play('whale'); },
      tik(m, t, dt, T) { const y = m.y + lerp(-26, 3.5, smooth(clamp(T / 2.2))) - smooth(clamp((T - 5.6) / 1.4)) * 30; m.h.position.set(Math.sin(t * .7) * 3, y - 4, m.z + 27); m.h.rotation.y = Math.PI; m.b.anim(t, dt, { x: 0, z: 20 }, 2.1); if (T < 2.4) shake = Math.max(shake, .25); for (const q of W.sparks) if (q.z > m.z + 7 && !q.got) { q.got = 1; q.m.visible = false; q.m.userData.weg = 1; } for (const p of m.P) { if (T < p.w) continue; if (!p.v) { Snd.play(p.r ? 'boom' : 'hit'); shake = Math.max(shake, .4); FX.burst(p.x, p.y, p.z, [0xffffff, 0xe0c0a0, 0xffb04a], 26, 7, .5, 1.1, 9); } p.v += 22 * dt; const d = p.v * dt; p.val = (p.val || 0) + d; if (p.mesh) { p.y -= d; p.mesh.position.y = p.y; p.mesh.rotation.z += dt * .8; p.mesh.rotation.x += dt * .5; } for (const o of p.kids || []) o.position.y -= d; } },
      cam: m => [m.x + .6, m.y + 4.6, m.z - 7.8, m.x * .5, m.y + 3.4, m.z + 14], einde(m) { W.g.remove(m.h); for (const p of m.P) { if (p.mesh) p.mesh.visible = false; for (const o of p.kids || []) o.visible = false; } } },
    // wereld 2: de oudste walvis van de zee zwemt onder jullie door en even valt het licht samen
    lied: { k: 1, T: 8, start(m) { m.w = makeWhale(); m.w.g.scale.setScalar(4.6); W.g.add(m.w.g); Snd.play('whale'); },
      tik(m, t, dt, T) { const k = T / 8, x = lerp(-62, 58, k); m.w.g.position.set(m.x + x, m.y - 13 + Math.sin(k * Math.PI) * 15, m.z - 24 - Math.sin(k * 3.1) * 6); m.w.g.rotation.set(0, -Math.PI / 2, Math.cos(k * Math.PI) * .32); m.w.anim(t * .6, dt); dusk = kern_(k, .2); if (T > 3.2 && !m.g) { m.g = 1; Snd.play('whale'); Snd.play('portal'); } for (let i = 0; i < 3; i++) if (Math.random() < dt * 50) FX.emit(m.x + x + (Math.random() - .5) * 26, m.y - 6 + Math.random() * 12, m.z - 15 - Math.random() * 12, -2, 2 + Math.random() * 3, 0, i ? 0xbff6ff : 0xffe0a0, .4 + Math.random() * .5, 1.8, -1); },
      cam: (m, T) => [m.x, m.y + 2.6, m.z + 9.5, m.x + clamp(lerp(-16, 16, T / 8), -11, 11), m.y + 3.6, m.z - 20], einde(m) { dusk = 0; W.g.remove(m.w.g); } },
    // wereld 3: iemand houdt de lawine tegen
    lawine: { k: 1, T: 7, start(m) { const c = CH[ch]; m.s = maakSchim(); W.g.add(m.s.g); m.a = c.av; m.za = Math.max(c.av, m.z + 11); c.av = m.za; },
      tik(m, t, dt, T) { const c = CH[ch], q = smooth(clamp((T - .5) / .9)) * smooth(clamp((6.6 - T) / .8)), druk = Math.sin(t * 30) * .12 * (T > 1.4 && T < 5.4 ? 1 : 0); c.av = m.za + smooth(clamp((T - 5) / 1.5)) * 13; c.L.position.z = c.av + 1.5; m.s.g.position.set(m.x * .3 + druk, m.y, m.z + 7.6 - smooth(clamp((T - 4.4) / 1)) * -1.2); m.s.g.rotation.y = T < 4.6 ? Math.PI : Math.PI * (1 - smooth(clamp((T - 4.6) / .8))) ; m.s.g.scale.setScalar(Math.max(.001, q * 3.1)); m.s.tik(t, dt); m.s.ar.forEach((a, i) => { if (T > 1 && T < 4.9) a.rotation.z = (i ? 1 : -1) * 2; }); if (T > 1.2 && T < 5) { shake = Math.max(shake, .3); if (!m.g) { m.g = 1; Snd.play('boom'); flash = .25; } for (let i = 0; i < 3; i++) FX.emit((Math.random() - .5) * 14, m.y + Math.random() * 7, m.z + 9.5, (Math.random() - .5) * 9, 3 + Math.random() * 5, 2, i ? 0xffffff : 0xa890ff, .55, .9, 8); } if (T > 5 && !m.h) { m.h = 1; Snd.play('solve'); } },
      cam: m => [m.x * .4, m.y + 3.6, m.z - 8.5, m.x * .3, m.y + 2.6, m.z + 8], einde(m) { W.g.remove(m.s.g); } },
    // wereld 4: de grote klok slaat en elke slag verwisselt jullie werelden
    toren: { k: 1, T: 7.4, start(m) { const b = new Bouw(); b.ring(0, 0, 0, 15, .07, 0xffd070, 0).ring(0, 0, 0, 12.4, .016, 0xffe8b0, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.blok(Math.cos(a) * 11, Math.sin(a) * 11, 0, i % 3 ? 1 : 2.2, i % 3 ? .35 : .6, .3, 0xffe8b0, 0, 0, a); } const g = m.g = new THREE.Group(), f = new THREE.Mesh(G.merge(b.L), lam(0xffffff, { vc: 1, em: .5, ev: 1, rim: 1 })), pl = new THREE.Mesh(new THREE.CircleGeometry(14.6, 64), new THREE.MeshBasicMaterial({ color: 0x2c3a78, transparent: true, opacity: .55, fog: false, depthWrite: false })); pl.position.z = -.4; g.add(pl, f); m.w = [[.55, 7], [.32, 10.4]].map(([w, h]) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h, .4).translate(0, h / 2 - .8, 0), glowMat(0xfff0c8, 1.1)); g.add(o); return o; }); W.g.add(g); g.position.set(0, m.y + 15, m.z - 44); m.n = 0; },
      tik(m, t, dt, T) { const q = kern_(T / 7.4, .12); m.g.scale.setScalar(Math.max(.001, q)); const n = clamp(Math.floor((T - 1.1) / 1.15), 0, 4); m.w[1].rotation.z = -(n + smooth(clamp(((T - 1.1) / 1.15 % 1) * 3)) * (T > 1.1 && n < 4 ? 1 : 0)) * TAU; m.w[0].rotation.z = m.w[1].rotation.z / 12; if (n !== m.n) { m.n = n; this_.ruil = n % 2; Snd.play('bell', 0); Snd.play('boom'); shake = .7; flash = .6; FX.burst(0, m.y + 15, m.z - 42, [0xffe08a, 0x9fe8ff, 0xffffff], 120, 26, 1.3, 1.5, 2); } },
      cam: m => [m.x * .4, m.y + 2.2, m.z + 9.5, m.x * .2, m.y + 7.6, m.z - 18], einde(m) { this_.ruil = 0; W.g.remove(m.g); } },
    // wereld 5: de hele stad draait om en je staat even in de straat van de ander
    daken: { k: 2, T: 6.6, start() { Snd.play('ring'); }, tik(m, t, dt, T) { const k = T / 6.6, r = k < .42 ? smooth(k / .42) * .5 : k < .58 ? .5 : .5 + smooth((k - .58) / .42) * .5; this_.rol = r * TAU; if (k > .4 && !m.g) { m.g = 1; Snd.play('solve'); for (const r of ['d', 'n']) voel(r, 'zwaai', 1.6); } for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) FX.emit(m.x + (Math.random() - .5) * 24, Math.random() * 9, m.z - 4 - Math.random() * 26, 0, 0, 0, [0xff8fd0, 0x8fe8ff, 0xffe08a][Math.random() * 3 | 0], .45, 1.4, 0); }, cam: null, einde() { this_.rol = 0; } },
    // wereld 6: de walvis springt dwars door de naad
    naad: { k: 4, T: 7, start(m) { m.w = makeWhale(); m.w.g.scale.setScalar(2.5); W.g.add(m.w.g); Snd.play('whale'); },
      tik(m, t, dt, T) { const k = clamp((T - .6) / 5.4), x = lerp(-34, 34, k), h = Math.sin(k * Math.PI); m.w.g.position.set(x, m.y - 17 + h * 28, m.z - 19); m.w.g.rotation.set(0, -Math.PI / 2, 0); m.w.g.rotation.z = 0; m.w.g.rotateX(-Math.cos(k * Math.PI) * .85); m.w.anim(t, dt); if (k > .46 && !m.g) { m.g = 1; flash = .9; shake = .7; Snd.play('glass'); Snd.play('solve'); for (let i = 0; i < 6; i++) FX.burst((i - 2.5) * 5, m.y + 9 + Math.random() * 5, m.z - 17, [0xffb53d, 0x63e6ff, 0xff9ac8, 0xffffff], 70, 13, .7, 1.9, 4); } if (Math.random() < dt * 60) FX.emit(x - 4, m.w.g.position.y, m.z - 18, -3, -2, 0, x < 0 ? 0xffb53d : 0x63e6ff, .6, 1.3, 2); },
      cam: m => [0, m.y + 2.4, m.z + 10, 0, m.y + 7, m.z - 15], einde(m) { W.g.remove(m.w.g); } }
  },
  van(k) { const i = CH[ch].id; return [this.L[i], this.H?.[i]].find(d => d && d.k === k); },
  poort(k) { const d = this.van(k); if (!d || (d.ok && !d.ok()) || this.gezien.includes(ch + '|' + seed + '|' + k + ';')) return; this.wk = k; },
  begin(k) { const d = this.van(k), s = me.s; this.wk = 0; this.gk = k; this.gezien += ch + '|' + seed + '|' + k + ';'; this.d = d; this.t = this.T = d.T; this.m = { x: (s.x + pal.s.x) / 2, y: s.y, z: (s.z + pal.s.z) / 2 }; document.body.classList.add('film'); pwDown = false; for (const r of ['d', 'n']) voel(r, ['nu', 'toren', 'lawine'].includes(CH[ch].id) ? 'schrik' : 'blij', d.T * .8); d.start(this.m); },
  tik(t, dt) { if (this.wk && !(this.t > 0)) { const s = me.s, q = pal.s; if (pkN > this.wk || trans || CH[ch].fin) this.wk = 0; else if (s.gr && me.plat && !me.plat.licht && (q.gr || solo) && !(me.dead > 0) && !(pal.dead > 0) && palHere() && Math.abs(s.z - q.z) < 11) this.begin(this.wk); } if (!(this.t > 0)) return; if (stage !== 'spel') return this.stop(); this.t -= dt; this.d.tik(this.m, t, dt, this.T - this.t); if (this.t <= 0) this.stop(); },
  stop() { const d = this.d; this.t = this.wk = 0; if (d) { this.d = null; if (stage === 'spel') d.einde(this.m); else { dusk = 0; } this.ruil = this.rol = 0; document.body.classList.remove('film'); } },
  cam(v) { if (!(this.t > 0) || !this.d.cam) return v; const A = this.d.cam(this.m, this.T - this.t); if (!A) return v; const k = kern_(1 - this.t / this.T, .17), P = innerWidth < innerHeight ? 1 : .82; A[2] = A[5] + (A[2] - A[5]) * P; return v.map((q, i) => lerp(q, A[i], k)); } };
const this_ = Groot;

// ---------- zijverhalen: los te spelen, buiten het grote verhaal ----------
function bonusEind() { const c = CH[ch]; if (c.klaarB) return; c.klaarB = 1; const q = store.get('bonus', {}); q[c.id] = Math.min(q[c.id] || 1e9, Math.round(chT)); store.set('bonus', q); geld += 5; store.set('geld', geld); Snd.play('solve'); W.juich?.(); for (const r of ['d', 'n']) { voel(r, 'dans', 5); const s = RS(r); FX.burst(s.x, s.y + 1.2, s.z, [0xffc65c, 0x8fe9ff, 0xff9ac8], 70, 8, .4, 1.3, 4); } setTimeout(() => { if (stage !== 'spel' || CH[ch] !== c) return; $('uitslag').innerHTML = `<h2>Well done</h2><p>${esc(c.name)} is complete. Five bonus sparks for your hat collection.</p><strong>${tijdT(chT)}</strong>`; $('volgende').hidden = true; $('eind').hidden = false; $('hud').hidden = true; }, 2400); }
