// Halflicht: alle muziek en geluid wordt live gesynthetiseerd.
// De dagtelefoon speelt de melodie, de nachttelefoon de begeleiding. Naast elkaar klinkt het hele lied.
const Snd = (() => {
  let ac, out, wet, mus, on = true, next = 0, parts = { day: 1, night: 1 }, energy = 0;
  const f = n => 440 * Math.pow(2, (n - 69) / 12);
  const SETS = [null, [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 59], [50, 57, 61, 66], [42, 49, 57, 61], [43, 50, 55, 59], [45, 52, 57, 64]]];
  SETS[1] = SETS[1]; SETS[2] = [[45, 52, 61, 64], [47, 54, 61, 66], [42, 49, 57, 64], [38, 45, 54, 61], [45, 52, 61, 68], [40, 47, 56, 63], [38, 45, 54, 64], [40, 47, 57, 59]]; SETS[3] = [[40, 47, 55, 59], [36, 43, 52, 59], [43, 50, 55, 59], [38, 45, 54, 57], [40, 47, 55, 62], [45, 52, 55, 60], [36, 43, 52, 55], [47, 54, 57, 63]];
  SETS[4] = [[45, 52, 60, 64], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 59, 62], [38, 45, 53, 57], [45, 52, 57, 60], [40, 47, 56, 62], [40, 47, 56, 59]]; SETS[5] = [[40, 47, 56, 66], [45, 52, 61, 64], [37, 44, 52, 59], [42, 49, 57, 64], [40, 47, 56, 63], [44, 51, 59, 63], [45, 52, 59, 61], [47, 54, 57, 64]]; SETS[6] = [[50, 57, 66, 69], [45, 57, 61, 64], [47, 54, 62, 66], [42, 54, 57, 61], [43, 50, 59, 62], [50, 54, 57, 62], [43, 50, 59, 64], [45, 52, 61, 67]];
  let CHORDS = SETS[1], wrl = 1;
  const PENTS = [null, [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86], [61, 64, 66, 69, 71, 73, 76, 78, 81, 83, 85], [59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83], [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], [59, 61, 64, 66, 68, 71, 73, 76, 78, 80, 83], [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]]; let PENTA = PENTS[1];
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination); out = ac.createGain(); out.gain.value = on ? .85 : 0; out.connect(lim);
    const cv = ac.createConvolver(), len = ac.sampleRate * 2.6, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    cv.buffer = b; wet = ac.createGain(); wet.gain.value = .32; wet.connect(cv); cv.connect(out); mus = ac.createGain(); mus.gain.value = .55; mus.connect(out); mus.connect(wet); ac.resume();
  }
  function tone(freq, t, dur, o = {}) {
    const g = ac.createGain(), s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(freq, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const v = o.v ?? .2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? .005)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let n = s; if (o.lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.lp; s.connect(q); n = q; } n.connect(g); g.connect(o.bus || out); if (o.rev !== 0 && !o.bus) g.connect(wet); s.start(t); s.stop(t + dur + .05);
  }
  function noise(t, dur, o = {}) {
    const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = o.ft || 'bandpass'; q.Q.value = o.q ?? 1; q.frequency.setValueAtTime(o.f || 1000, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(o.a ? 0 : (o.v ?? .2), t); if (o.a) g.gain.linearRampToValueAtTime(o.v ?? .2, t + o.a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(q); q.connect(g); g.connect(o.bus || out); if (!o.bus) g.connect(wet); s.start(t);
  }
  const pluck = (n, t, v, bus) => { if (bus && wrl === 4) { tone(f(n), t, .75, { v: v * .95, bus, type: 'triangle', lp: 3200 }); tone(f(n) * 4.02, t, .16, { v: v * .34, bus }); noise(t, .018, { f: 3800, v: v * .3, bus }); return; } if (bus && wrl === 5) { tone(f(n), t, 1.7, { v: v * .7, bus, a: .015 }); tone(f(n) * 1.004, t, 1.5, { v: v * .4, bus, type: 'triangle', lp: 2200 }); tone(f(n) * 2, t + STEP * 1.5, 1, { v: v * .22, bus }); return; } if (bus && wrl === 3) { tone(f(n), t, 1.6, { v: v * .8, bus }); tone(f(n) * 4, t, .5, { v: v * .3, bus }); tone(f(n) * 6.2, t, .2, { v: v * .12, bus }); return; } if (bus && wrl === 2) { tone(f(n), t, 1.9, { v: v * .95, bus, a: .03, type: 'triangle', lp: 1500 }); tone(f(n) * 2, t + .02, .7, { v: v * .2, bus }); return; } tone(f(n), t, 1.1, { v, bus }); tone(f(n) * 3.01, t, .22, { v: v * .28, bus }); tone(f(n) * 5.4, t, .07, { v: v * .16, bus }); };
  const SPB = 60 / 88, STEP = SPB / 2;    // achtste noten
  function music() {
    if (!ac || !on || ac.state !== 'running') return;
    const now = ac.currentTime, wall = Date.now() / 1000; let i = Math.ceil((wall + .02) / STEP); if (i <= next && next - i < 40) i = next + 1;
    for (; i * STEP < wall + .35; i++) {
      next = i; const t = now + i * STEP - wall; if (t < now) continue;
      const bar = Math.floor(i / 8), s = i % 8, ch = CHORDS[bar % 8], r = rng((bar % 32) * 8 + s + 11), sec = Math.floor(bar / 8) % 4; if (wrl === 4) { noise(t, .03, { f: s % 2 ? 2300 : 3400, v: s % 2 ? .1 : .14, bus: mus, q: 6 }); if (s === 0 && bar % 4 === 0) { tone(f(69), t, 2.4, { v: .07, bus: mus }); tone(f(69) * 2.76, t, 1.2, { v: .03, bus: mus }); } }
      if (parts.day) { const arp = [0, 2, 1, 3, 2, 3, 1, 2][s]; if (r() < .62 + energy * .25) pluck(ch[arp] + 12, t, .10, mus); if ((s % 2 === 0 || energy > .5) && r() < (sec === 0 ? .3 : .6)) { let n = PENTA[2 + Math.floor((Math.sin(bar * 1.3 + (wrl === 5 && s > 3 ? 7 - s : s) * .9) * .5 + .5) * 8)]; pluck(n + 12, t, .13, mus); } }
      if (parts.night) {
        if (s === 0) for (const [k, n] of ch.entries()) for (const d of [-4, 4]) { const o = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f(n + (k ? 0 : 0)); o.detune.value = d; q.type = 'lowpass'; q.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .9); g.gain.linearRampToValueAtTime(0, t + STEP * 8 + .7); o.connect(q); q.connect(g); g.connect(mus); o.start(t); o.stop(t + STEP * 8 + .8); }
        if (s === 0 || (s === 5 && energy > .2)) tone(f(ch[0] - 12), t, 1.4, { v: .3, bus: mus, a: .02 }); if (s === 3 && r() < .6) tone(f(ch[3] + 24), t, 1.8, { v: .05, bus: mus, a: .02 });
      }
      if (energy > .3) { noise(t, .05, { f: 7000, v: s % 2 ? .05 : .025, bus: mus, ft: 'highpass' }); if (s % 4 === 0) tone(110, t, .22, { to: 42, v: .4 * energy, bus: mus }); if (s % 8 === 4) noise(t, .14, { f: 1700, v: .1 * energy, bus: mus }); }
    }
  }
  let combo = 0, last = 0;
  const S = {
    jump: t => tone(300, t, .2, { to: 620, v: .13, type: 'triangle' }), jump2: t => { tone(430, t, .24, { to: 940, v: .12, type: 'triangle' }); noise(t, .2, { f: 2500, v: .05 }); }, land: t => { tone(150, t, .1, { to: 70, v: .2 }); noise(t, .07, { f: 500, v: .09 }); },
    praat: (t, k) => { const b = { e: 76, d: 71, w: 48, s: 41, t: 57 }[k] || 60; for (let i = 0; i < 4; i++) pluck(b + [0, 3, -2, 5][(i * 7 + b) % 4], t + i * .075, .07); },
    gem: t => { pluck(PENTA[Math.min(10, 4 + combo)] + 24, t, .13); tone(2600, t, .05, { to: 3400, v: .04, type: 'sine' }); },
    spark: t => { combo = t - last < 1.4 ? combo + 1 : 0; last = t; const n = PENTA[Math.min(10, 2 + combo)] + 12; pluck(n, t, .24); pluck(n + 7, t + .06, .12); }, fall: t => tone(520, t, .6, { to: 90, v: .16, type: 'triangle' }), back: t => [62, 69, 74].forEach((n, i) => pluck(n, t + i * .07, .15)),
    glass: t => { for (let i = 0; i < 9; i++) tone(1500 + Math.random() * 3800, t + Math.random() * .16, .3, { v: .06 }); noise(t, .25, { f: 5000, v: .16, ft: 'highpass' }); }, tile: t => pluck(86, t, .14), solve: t => [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => pluck(n, t + i * .08, .22)),
    bell: (t, i) => { const n = [62, 66, 69, 74][i % 4] + 12; tone(f(n), t, 2, { v: .24 }); tone(f(n) * 2.76, t, 1.1, { v: .08 }); tone(f(n) * 5.4, t, .4, { v: .04 }); }, wrong: t => { tone(180, t, .4, { to: 90, v: .22, type: 'sawtooth', lp: 700 }); tone(190, t + .02, .4, { to: 84, v: .16, type: 'square', lp: 500 }); },
    power: t => { tone(220, t, .5, { to: 440, v: .1, a: .1 }); tone(330, t, .5, { to: 660, v: .07, a: .1 }); }, flip: (t, k) => { tone(k ? 520 : 780, t, .18, { to: k ? 780 : 520, v: .16, type: 'triangle' }); noise(t, .12, { f: 3000, v: .06 }); }, ring: t => { noise(t, .8, { f: 260, to: 900, v: .22 }); tone(60, t, .7, { to: 34, v: .4 }); },
    hit: t => { noise(t, .25, { f: 500, v: .3 }); tone(200, t, .3, { to: 60, v: .3, type: 'square', lp: 900 }); }, beam: t => { noise(t, 1.4, { f: 400, to: 5000, v: .18, a: .5 }); [50, 57, 62, 69].forEach(n => tone(f(n), t, 1.6, { v: .12, a: .3, type: 'triangle' })); }, boom: t => { noise(t, 2.4, { f: 1400, to: 90, v: .55, ft: 'lowpass' }); tone(90, t, 1.6, { to: 26, v: .6 }); },
    swim: t => { noise(t, .22, { f: 500, to: 1500, v: .1 }); tone(260, t, .16, { to: 520, v: .07 }); }, ping: t => { tone(1180, t, 1.3, { to: 1150, v: .16 }); tone(1180, t + .25, .9, { to: 1150, v: .06 }); }, zap: t => { tone(900, t, .35, { to: 200, v: .16, type: 'sawtooth', lp: 2500 }); noise(t, .3, { f: 3500, v: .14 }); }, cannon: t => { noise(t, .7, { f: 900, to: 90, v: .5, ft: 'lowpass' }); tone(120, t, .6, { to: 30, v: .55 }); }, bat: t => { noise(t, .12, { f: 1800, v: .3 }); tone(420, t, .16, { to: 900, v: .22, type: 'triangle' }); }, slide: t => noise(t, .35, { f: 2600, to: 900, v: .1 }), step: (t, k) => pluck(PENTA[3 + (k || 0) % 7] + 12, t, .22),
    heart: t => { pluck(81, t, .2); pluck(85, t + .1, .2); }, tap: t => tone(700, t, .06, { v: .1 }), whale: t => { tone(150, t, 2.6, { to: 95, v: .2, a: .6 }); tone(226, t + .3, 2.4, { to: 320, v: .09, a: .7 }); }, portal: t => [50, 57, 62, 66, 69, 74].forEach((n, i) => tone(f(n + 12), t + i * .05, 1.8, { v: .09, a: .1 })), fire: t => { noise(t + .05, .9, { f: 1800, to: 200, v: .2 }); tone(140, t, .3, { to: 50, v: .3 }); }
  };
  setInterval(music, 90);
  return { init, play(n, a) { if (ac && on && ac.state === 'running') S[n](ac.currentTime + .005, a); }, parts(d, n) { parts = { day: d, night: n }; }, energy(e) { energy = e; }, world(w) { wrl = w; CHORDS = SETS[w]; PENTA = PENTS[w]; if (w === 6) parts = { day: 1, night: 1 }; }, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? .85 : 0; return on; } };
})();
