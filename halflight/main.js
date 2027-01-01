// Halflicht: menu, besturing, camera en hoofdlus
if (store.get('orde', 1) < 2) { const nw = o => CH.findIndex(c => c && c.oud === o), st = store.get('sterren', {}), q = {}; for (const k in st) if (nw(+k) > 0) q[nw(+k)] = st[k]; store.set('sterren', q); for (const k of ['ver', 'ch']) { const v = store.get(k, 0); if (v) store.set(k, Math.max(1, nw(v))); } for (const k of ['plek', 'plekS']) store.set(k, null); store.set('orde', 2); }
let role = store.get('role', 'd'), claim = -Date.now(), sel = store.get('ch', 1), left = false, seed = 1, stage = 'menu', trans = null, cardT = 0, runT = 0, startCh = 1, heartN = 0, palHeart = 0, paused = false, everDone = false;
if (!CH[sel]) sel = 1; if (role !== 'n') role = 'd';
let geld = store.get('geld', 0) | 0, hoed = store.get('hoed', 0) | 0, sterren = store.get('sterren', {}), wsel = CH[sel].world, spZ = 0, f0 = 0, pf0 = 0, behaald = 0;
// voortgang: 'ver' is het verste hoofdstuk, 'plek' de plek waar jullie gebleven zijn
let ver = store.get('ver', 0) | 0; if (!ver) { ver = store.get('ch', 1) | 0; for (const k in sterren) ver = Math.max(ver, Math.min(CH.length - 1, +k + 1)); } ver = clamp(ver, 1, CH.length - 1);
const plekOk = q => q && CH[q.ch] && q.sd > 0 ? q : null, mijnPlek = s => plekOk(store.get(s ? 'plekS' : 'plek', null));
// de nieuwste plek van beide telefoons telt
const plek = () => { const a = mijnPlek(false), p = Net.pal; const b = p && p.pc > 0 && CH[p.pc] ? { ch: p.pc, sd: p.psd, t: p.pt } : null; return b && (!a || b.t > a.t + 5000) ? (a && a.ch === b.ch && a.sd === b.sd ? a : b) : a; };
const verder2 = n => { if (n > ver) { ver = n; store.set('ver', ver); } };
const HOED = [['No hat', 0], ['Party hat', 10], ['Crown', 25], ['Winter hat', 45], ['Flower crown', 70], ['Top hat', 100], ['Wizard hat', 140], ['Halo', 190], ['Unicorn', 250]]; if (!HOED[hoed] || HOED[hoed][1] > geld) hoed = 0;
const first = w => CH.findIndex(c => c?.world === w), nr = n => n - first(CH[n].world) + 1, sterS = k => '★'.repeat(k) + '☆'.repeat(3 - k);

// ---------- interface ----------
const UI = {
  last: {},
  text(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; $(id).classList.toggle('leeg', !v); } },
  bells(list) { const b = $('klokken'); b.hidden = !list; $('reeks').hidden = true; document.body.classList.toggle('speelt', !!list); if (list) { b.innerHTML = list.map(([i, s]) => `<button data-i="${i}" aria-label="Bell ${esc(SYM.name(s))}">${SYM.svg(s)}</button>`).join(''); b.querySelectorAll('button').forEach(k => k.onpointerdown = e => { e.preventDefault(); k.classList.remove('tik'); void k.offsetWidth; k.classList.add('tik'); CH[ch].press(+k.dataset.i); }); } },
  seq(i, n, done) { const r = $('reeks'); r.hidden = false; const key = i + '|' + n + '|' + done; if (this.last.seq === key) return; this.last.seq = key; r.innerHTML = Array.from({ length: n }, (_, k) => `<i class="${i === -2 ? (k < done ? 'aan' : '') : k === i ? 'aan' : ''}"></i>`).join(''); },
  flash(ok) { const b = $('klokken'); b.classList.remove('goed', 'fout'); void b.offsetWidth; b.classList.add(ok ? 'goed' : 'fout'); },
  tint(s) { if (this.last.tint !== s) { this.last.tint = s; $('kracht').dataset.kleur = s ? 'n' : 'd'; } },
  pop(s) { const e = $('pop'); e.textContent = s; e.classList.remove('aan'); void e.offsetWidth; e.classList.add('aan'); },
  boss(p, c) { const b = $('baas'); b.hidden = p >= 4; const k = p + '|' + c.toFixed(2); if (this.last.boss === k) return; this.last.boss = k; b.querySelectorAll('i').forEach((e, i) => e.style.setProperty('--v', i < p ? 1 : i === p ? c : 0)); }
};
function menuState() {
  const p = Net.pal, q = plek(), sp = mijnPlek(true); document.body.dataset.rol = role; for (const r of ['d', 'n']) { const b = $('kies-' + r); b.setAttribute('aria-pressed', role === r); const x = !!p && p.r === r && role !== r; b.classList.toggle('bezet', x); b.querySelector('small').textContent = x ? 'your partner' : r === 'd' ? 'sees the day' : 'sees the night'; }
  $('status').textContent = p ? "You're connected" : { zoek: 'Connecting…', room: 'Open this game on the second phone too', geen: 'Playing together needs a Claude login on both phones', code: Net.net === false ? 'No connection. Trying again…' : 'Waiting for your partner' }[Net.mode]; $('status').dataset.aan = p ? 1 : '';
  const run = p && p.ch > 0, B = $('hoofd'); let a, b = ''; if (!p) { a = 'Invite your partner'; b = 'Send a link, no login needed'; } else if (run) { a = 'Rejoin'; b = CH[p.ch]?.name || ''; } else if (q) { a = 'Continue together'; b = `${WORLD[CH[q.ch].world].name}, ${CH[q.ch].name}`; } else { a = 'Start the adventure'; b = CH[1].name; } B.innerHTML = `${esc(a)}<small>${esc(b)}</small>`; B.disabled = !p && Net.mode !== 'code'; $('alleen').textContent = sp ? 'Continue solo' : 'Play solo';
  const vl = HOED.find(h => h[1] > geld); $('hoed').innerHTML = `<i></i>${geld}<span>${esc(HOED[hoed][0])}</span>`; $('hoed').title = vl ? `${vl[1] - geld} more sparks for ${vl[0]}` : 'Everything unlocked';
  // kaart
  const n = Kaart.sel, c = CH[n], op = n <= ver, k = p ? q : sp, hier = !!(k && k.ch === n), t = Object.values(sterren).reduce((x, y) => x + y, 0); $('lkkop').innerHTML = `<b>${esc(WORLD[c.world].name)}</b><span>★ ${t} of ${(CH.length - 1) * 3}</span>`;
  $('lknaam').innerHTML = `<small>Chapter ${nr(n)}${p && p.ks === n && Net.pal.km ? `, ${nm(other(role))} is here too` : ''}</small><h2>${esc(c.name)}</h2><p>${esc(c.sub)}</p><em>${sterS(sterren[n] | 0)}</em>`; $('speel').textContent = `${hier ? 'Continue' : op ? 'Play' : 'Jump ahead'} ${p ? 'together' : 'solo'}`; $('overnieuw').hidden = !hier; $('vorig').disabled = n < 2; $('volg').disabled = n >= CH.length - 1; $('lkw').querySelectorAll('button').forEach((e, i) => e.setAttribute('aria-pressed', c.world === i + 1)); Kaart.labels();
}
Net.onchange = e => { if (stage === 'menu') menuState(); };
const zaad = () => 1 + (Math.random() * 99999 | 0);
// start een hoofdstuk, op de bewaarde plek als die er is
function speel(n, s, nieuw) { const p = Net.pal; Snd.init(); left = false; if (!s && p?.ch > 0) return begin(p.ch, p.sd, false); const k = s ? mijnPlek(true) : plek(); if (!nieuw && k && k.ch === n) begin(n, k.sd, s, k); else begin(n, zaad(), s); }
const setRole = (r, mine) => { role = r; if (mine) claim = Date.now(); store.set('role', r); if (stage === 'menu') { Snd.parts(1, 1); menuState(); } };
$('hoed').onclick = () => { Snd.init(); Snd.play('tap'); do hoed = (hoed + 1) % HOED.length; while (HOED[hoed][1] > geld); store.set('hoed', hoed); menuState(); };
for (const r of ['d', 'n']) $('kies-' + r).onclick = () => { Snd.init(); Snd.play('tap'); setRole(r, true); };
$('hoofd').onclick = () => { if (!Net.pal) return deel(); const q = plek(); speel(q ? q.ch : 1, false); };
$('alleen').onclick = () => { const q = mijnPlek(true); speel(q ? q.ch : Kaart.sel, true); };
const kaartAan = aan => { Snd.init(); Snd.play(aan ? 'portal' : 'tap'); document.body.dataset.kaart = aan ? 1 : ''; if (aan) { const k = Net.pal ? plek() : mijnPlek(true) || plek(); Kaart.a = wrap(Kaart.a); Kaart.zet(k ? k.ch : Math.min(ver, CH.length - 1), true); if (Math.abs(Kaart.a - Kaart.doel()) > .9) Kaart.a = Kaart.doel() - .9; } Kaart.mode = aan ? 'map' : 'home'; menuState(); };
$('kaartknop').onclick = () => kaartAan(true); $('lkterug').onclick = () => kaartAan(false); const kies = n => { if (n < 1 || n >= CH.length || n === Kaart.sel) return; if (GR[n] === Kaart.gr && Math.abs(n - Kaart.sel) > 2) Kaart.a = HK[n] + Math.sign(Kaart.sel - n) * .8; Kaart.zet(n, true); Snd.play('step', nr(n)); menuState(); }; $('vorig').onclick = () => kies(Kaart.sel - 1); $('volg').onclick = () => kies(Kaart.sel + 1); $('speel').onclick = () => speel(Kaart.sel, !Net.pal); $('overnieuw').onclick = () => speel(Kaart.sel, !Net.pal, true);
$('lkw').innerHTML = WORLD.slice(1).map((w, i) => `<button data-w="${i + 1}">${esc(w.name.replace('The ', ''))}</button>`).join(''); $('lkw').querySelectorAll('button').forEach(b => b.onclick = () => kies(first(+b.dataset.w)));
{ const v = $('sleep'); let id = null, y0 = 0, a0 = 0, x0 = 0, mv = 0; v.addEventListener('pointerdown', e => { if (id !== null) return; Snd.init(); id = e.pointerId; y0 = e.clientY; x0 = e.clientX; a0 = Kaart.a; mv = 0; try { v.setPointerCapture(id); } catch { } }); v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = e.clientY - y0; mv = Math.max(mv, Math.abs(d)); if (mv > 7) { Kaart.sleep = 1; Kaart.a = clamp(a0 + d * .0042, -.15, HK[LAATST(Kaart.gr)] + .15); let b = Kaart.sel; for (let n = 1; n < CH.length; n++) if (GR[n] === Kaart.gr && Math.abs(HK[n] - Kaart.a) < Math.abs(HK[b] - Kaart.a)) b = n; if (b !== Kaart.sel) { Kaart.zet(b, true); Snd.play('tap'); menuState(); } } }); const op = e => { if (e.pointerId !== id) return; id = null; Kaart.sleep = 0; if (mv <= 7) { const n = Kaart.tikOp(e.clientX, e.clientY); if (n) n === Kaart.sel ? 0 : kies(n); } }; v.addEventListener('pointerup', op); v.addEventListener('pointercancel', op); }
const deel = async () => { Snd.init(); const url = Net.url; try { if (navigator.share) { await navigator.share({ title: 'Halflight', text: 'Play Halflight with me', url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); $('deel').textContent = 'Link copied'; setTimeout(() => $('deel').textContent = 'Send the link', 2500); } catch { $('status').textContent = url; } };
$('geluid').onclick = () => { Snd.init(); const o = Snd.toggle(); $('geluid').textContent = o ? 'Sound on' : 'Sound off'; };
$('pauze').onclick = () => { paused = true; $('pz').hidden = false; }; $('verder').onclick = () => { paused = false; $('pz').hidden = true; }; $('terug').onclick = $('opnieuw').onclick = () => { left = true; toMenu(); }; $('volgende').onclick = () => { if (CH[ch]?.duel) { opnieuw(her + 1); return; } if (!trans && CH[ch + 1]) reis(ch + 1); }; $('reis').onclick = () => { if (Kaart.reisT > .6) Kaart.klaar(); }; $('reset').onclick = () => { paused = false; $('pz').hidden = true; if (!CH[ch].fly && !CH[ch].ride && me) { me.place(...me.ck); } };

// ---------- duels ----------
const duelStand = () => { const q = store.get('duel', { d: 0, n: 0 }); return q.d + q.n ? `${nm('d')} ${q.d}, ${nm('n')} ${q.n}` : 'No winner yet'; };
$('duelknop').onclick = () => { Snd.init(); Snd.play('tap'); $('duelstand').textContent = duelStand(); $('duellijst').innerHTML = DUELS.map((c, i) => `<button data-i="${i}"><b>${esc(c.name)}</b><span>${esc(c.sub)}</span></button>`).join(''); $('duellijst').querySelectorAll('button').forEach(b => b.onclick = () => { $('duel').hidden = true; left = false; begin(DUELS[+b.dataset.i].nr, zaad(), !Net.pal); }); $('duel').hidden = false; }; $('duelweg').onclick = () => { $('duel').hidden = true; };
function duelEind(w) { const c = CH[ch]; setTimeout(() => { if (stage !== 'spel' || CH[ch] !== c || !c.fin) return; $('uitslag').innerHTML = `<h2>${nm(w)} wins</h2><p>${w === role ? 'That was you. Be a graceful winner.' : 'Not you this time. Ask for a rematch.'}</p><strong>${esc(duelStand())}</strong>`; $('volgende').hidden = false; $('volgende').textContent = 'Rematch'; $('eind').hidden = false; $('hud').hidden = true; }, 2200); }

// ---------- volledig scherm en beginscherm ----------
const FS = () => document.fullscreenElement || document.webkitFullscreenElement, kanVol = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), alsApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const naarVol = () => { const e = document.documentElement; Promise.resolve((e.requestFullscreen || e.webkitRequestFullscreen).call(e)).catch(() => uitleg()); };
function uitleg() {
  Snd.init(); Snd.play('tap'); const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), and = /Android/.test(navigator.userAgent), chr = /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent), ic = '<svg class="deelicoon" viewBox="0 0 24 24"><path d="M12 15V3M8 6.5L12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';
  $('utekst').textContent = ios ? 'Put Halflight on your Home Screen. It opens without browser bars and remembers your room.' : and ? 'Add Halflight to your Home screen for one tap access.' : 'On a phone, add this page to your Home Screen to play it like an app.';
  $('ustap').innerHTML = (ios ? [chr ? `Tap the share button ${ic} in the address bar` : `Tap the share button ${ic} in Safari. Can't see it? Tap the three dots first`, 'Scroll down and choose Add to Home Screen', 'Tap Add, then open Halflight from your Home Screen'] : and ? ['Open the browser menu with the three dots', 'Choose Add to Home screen', 'Open Halflight from your Home screen'] : []).map(x => `<li><span>${x}</span></li>`).join(''); $('nuvol').hidden = !kanVol; $('uitleg').hidden = false;
}
$('vol').onclick = $('vol2').onclick = () => { if (FS()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else uitleg(); };
$('nuvol').onclick = () => { $('uitleg').hidden = true; naarVol(); }; $('dicht').onclick = () => { $('uitleg').hidden = true; }; if (/iPhone|iPad|iPod/.test(navigator.userAgent)) $('volt').textContent = 'Add to Home Screen'; if (alsApp) $('vol').hidden = $('vol2').hidden = true;
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { $('vol2').textContent = FS() ? 'Leave full screen' : 'Full screen'; setTimeout(() => { maat = true; }, 200); });

// ---------- besturing ----------
const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }; let pwDown = false;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || stage !== 'spel') return; if ((e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (e.code === 'Space' && me) me.in.jump = 1; if (e.code === 'KeyE') power(true); if (e.code === 'KeyQ') heart(); });
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyE') power(false); });
const veld = $('veld'), knop = $('knuppel');
veld.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); if (stick.id !== null) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; knop.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; knop.classList.add('aan'); $('dop').style.transform = ''; });
addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y), m = 46; if (l > m) { stick.ox += x * (1 - m / l); stick.oy += y * (1 - m / l); x *= m / l; y *= m / l; knop.style.transform = `translate(${stick.ox}px,${stick.oy}px)`; } stick.x = x / m; stick.y = y / m; $('dop').style.transform = `translate(${x}px,${y}px)`; });
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knop.classList.remove('aan'); } }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
document.addEventListener('touchmove', e => { if (stage === 'spel') e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
$('spring').addEventListener('pointerdown', e => { e.preventDefault(); if (me) me.in.jump = 1; });
function power(d) { if (!me || pwDown === d) return; pwDown = d; $('kracht').classList.toggle('in', d); const c = CH[ch]; if (d && c?.pw === 'tap') { if (c.tapOk && !c.tapOk()) return; me.s.fl = (me.s.fl | 0) + 1; if (!c.stil) Snd.play('flip', me.s.fl & 1); c.onTap?.(); } if (d && CH[ch]?.pw === 'hold') Snd.play('power'); }
$('kracht').addEventListener('pointerdown', e => { e.preventDefault(); try { $('kracht').setPointerCapture(e.pointerId); } catch { } power(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('kracht').addEventListener(n, () => power(false));
const floats = []; const PY = (s, h) => W?.SH && s === pal?.s ? W.SH - s.y - h : s.y + h; function float(s, i) { const m = SYM.plane(i, .7, 1.5); m.position.set(s.x, PY(s, 2), s.z); scene.add(m); floats.push({ m, t: 0 }); }
function heart() { if (!me) return; heartN++; Snd.play('heart'); float(me.s, 1); } $('hartje').addEventListener('pointerdown', e => { e.preventDefault(); heart(); });

// ---------- hoofdstukken laden ----------
let menuH = [];
const NAMES = { d: 'day', n: 'night' };
function clearHeroes() { menuH.forEach(h => h.remove()); menuH = []; me?.hero.remove(); pal?.hero.remove(); me = pal = null; }
function load(n, rs, mee) {
  $('reis').hidden = true; if (mee === null) { runT = 0; startCh = n; } const prev = ch, w = CH[n].world;  if (me && prev && CH[prev].world !== w) { me.falls = me.sp = 0; runT = 0; startCh = n; } if (rs) { me = null; } $('eind').hidden = true; $('hud').hidden = false;
  W?.dispose(); dusk = 0; ch = n; const keep = mee || (me ? { falls: me.falls, sp: me.sp, miss: me.miss } : {}); clearHeroes(); floats.splice(0).forEach(f => scene.remove(f.m)); UI.bells(null); $('baas').hidden = true; pwDown = false; $('kracht').classList.remove('in');
  W = new World(seed * 7 + n, w); wereldLicht(w); me = new Player(role); Object.assign(me, keep); spZ = me.sp; onderweg = 0; palSp = -1; gems.splice(0).forEach(g => scene.remove(g.m, g.r)); f0 = me.falls; pal = new Player(other(role)); me.hero.setHat(hoed); pal.hat = -1; if (solo) pal.hero.setHat(1 + n % 4); for (const k in CH[n]) if (k === 'fin' || k === 'hugging') CH[n][k] = 0; pal.s.ch = solo ? n : 0; for (const p of [me, pal]) Object.assign(p.s, { f: 0, b: 0, fl: 0, done: 0 }); Bot.reset(); CH[n].build(); W.g.updateMatrixWorld(true); const [x, y, z] = W.start, sx = role === 'd' ? -1 : 1; me.place(x + sx, y, z); pal.place(x - sx, y, z); pal.s.ch = solo ? n : 0; Object.assign(me.s, { ch: n, f: 0, b: 0, fl: 0, done: 0 }); W.nodes = CH[n].nodes(); poortNul(rs); Verhaal.start(n, rs); cam.snap = true; me.jong = 4; verder2(n); if (rs && rs.ch === n && rs.sd === seed) herstel(rs); bewaarT = 1.5;
  Snd.energy(CH[n].energy); Snd.parts(solo || role === 'd', solo || role === 'n'); const k = $('kracht'); k.hidden = !CH[n].pw; k.dataset.soort = CH[n].pw || ''; k.dataset.kleur = role; k.dataset.naam = CH[n].knopR?.[role] || CH[n].knop || { hold: 'Hold', tap: 'Flip' }[CH[n].pw] || ''; k.style.setProperty('--e', 1); k.classList.remove('leeg'); UI.last.tint = UI.last.boss = null; $('spring').hidden = !!CH[n].fly || !!CH[n].loop || !!CH[n].grond; $('spring').textContent = W.swim ? 'Swim' : 'Jump'; document.body.dataset.vlieg = CH[n].fly || CH[n].loop ? role : ''; if (!CH[n].duel) { store.set('ch', n); sel = n; wsel = w; } $('stand').hidden = !CH[n].duel; $('terug').textContent = 'Main menu';
  $('kaart').innerHTML = `${behaald ? `<em>${sterS(behaald)}</em>` : ''}<small>${CH[n].duel ? 'Duel' : `${esc(WORLD[w].name)}, chapter ${nr(n)}`}</small><h2>${esc(CH[n].name)}</h2><p>${esc(CH[n].sub)}</p>`; $('kaart').classList.add('aan'); cardT = 3.6; behaald = 0; pf0 = pal.s.fa | 0; applyRoleVis();
}
// gem gepakt: draait om je heen omhoog en vliegt daarna naar de teller
const gems = []; let onderweg = 0, palSp = -1;
function pakGem(h, x, y, z) {
  onderweg += h === me ? 1 : 0; if (gems.length > 7) { gems[0].t = 9; } const c = h.role, m = new THREE.Mesh(G.once('spk', () => new THREE.OctahedronGeometry(.2)), c === 'd' ? MAT.gold : MAT.silver), r = dotRing(1, HERO[c].glow, 2.2); m.renderOrder = 6; scene.add(m, r); gems.push({ h, c, m, r, t: 0, a: Math.atan2(z - h.s.z, x - h.s.x), y: y - h.s.y, d: Math.hypot(x - h.s.x, z - h.s.z) });
}
function gemsStap(dt) {
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i], s = g.h.s; g.t += dt; const k = clamp(g.t / .55), e = 1 - (1 - k) * (1 - k), a = g.a + e * 8.5, d = lerp(g.d, .75, clamp(k * 3)) * (1 - Math.max(0, k - .7) / .3); g.m.position.set(s.x + Math.cos(a) * d, s.y + lerp(g.y, 2.7, e), s.z + Math.sin(a) * d); g.m.rotation.y = g.t * 16; const q = 1.1 + Math.sin(k * Math.PI) * .9; g.m.scale.set(q, q * 1.35, q); FX.emit(g.m.position.x, g.m.position.y, g.m.position.z, 0, -.4, 0, HERO[g.c].glow, .24, .5);
    g.r.position.set(s.x, s.y + .08, s.z); g.r.scale.setScalar(.3 + e * 1.9); g.r.material.opacity = (1 - k) * .85; if (k < 1) continue;
    FX.burst(g.m.position.x, g.m.position.y, g.m.position.z, [HERO[g.c].glow, 0xffffff], 16, 4.5, .24, .6, 2); if (stage === 'spel') vliegGem(g); else if (g.h.s === me?.s) onderweg = 0; scene.remove(g.m, g.r); g.r.geometry.dispose(); g.r.material.dispose(); gems.splice(i, 1);
  }
}
function vliegGem(g) {
  V.copy(g.m.position).project(camera); const T = $('teller').getBoundingClientRect(), x0 = clamp((V.x * .5 + .5) * innerWidth, 20, innerWidth - 20), y0 = clamp((-V.y * .5 + .5) * innerHeight, 20, innerHeight - 20), x1 = T.left + 11, y1 = T.top + T.height / 2, e = document.createElement('i'), mij = g.h === me; e.className = 'gem ' + g.c; $('hud').append(e);
  const klaar = () => { e.remove(); if (mij) onderweg = Math.max(0, onderweg - 1); const t = $('teller'); t.classList.remove('hop'); void t.offsetWidth; t.classList.add('hop'); Snd.play('gem'); }, mx = x0 + (x1 - x0) * .35 + 70, my = Math.min(y0, y1 + 190) + (y0 - y1) * .1, K = []; for (let i = 0; i <= 12; i++) { const k = i / 12, u = 1 - k; K.push({ transform: `translate(${u * u * x0 + 2 * u * k * mx + k * k * x1}px,${u * u * y0 + 2 * u * k * my + k * k * y1}px) rotate(${k * 360}deg) scale(${1.9 - k * 1.1})` }); }
  if (!e.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return klaar(); e.animate(K, { duration: 520, easing: 'cubic-bezier(.5,.05,.8,.6)', fill: 'both' }).onfinish = klaar; 
}
// allebei tegelijk af: het hoofdstuk begint opnieuw, op beide telefoons
let her = 0, pdT = 0;
function opnieuw(n) { if (trans || stage !== 'spel') return; const c = ch; me.dead = Math.max(me.dead, 1); Snd.play('wrong'); go(() => { if (stage !== 'spel') return; her = n; const q = poort && poort.ch === c && poort.sd === seed ? { ...poort, fa: me.falls, sp: me.sp, rt: runT } : null; const k = pkN, ct = chT; load(c, q); pkN = k; chT = ct; if (!CH[c].duel) $('kaart').querySelector('p').textContent = 'You both fell. Back to the last gate. Stay alive for each other.'; bewaar(); }); }
function doodUI(dt) {
  if (CH[ch].duel) { $('dood').hidden = true; UI.last.dood = ''; const c = CH[ch], q = r => c.stand ? c.stand(r) : RS(other(r)).b | 0, k = `<b>${nm('d')}</b><i>${q('d')}</i><i>${q('n')}</i><b>${nm('n')}</b>`; if (UI.last.stand !== k) { UI.last.stand = k; $('stand').innerHTML = k; } return; }
  const e = $('dood'), bd = solo && !CH[ch].echt ? Bot.val > 0 && Bot.val < DOOD : (solo || palHere()) && pal.dead > 0; pdT = bd ? (solo && !CH[ch].echt ? Bot.val : pdT + dt) : 0; const o = nm(other(role)); if (me.dead > 0 && bd && !CH[ch].fin) opnieuw(her + 1);
  const a = me.dead > 0, n = Math.max(1, Math.ceil(a ? me.dead : DOOD - pdT)), k = trans || !(a || bd) ? '' : a && bd ? 'x' : (a ? 'a' : 'b') + n; if (UI.last.dood === k) return; UI.last.dood = k; e.hidden = !k; if (!k) return; e.className = a ? 'ik' : 'ander'; e.innerHTML = k === 'x' ? '<p>You both fell</p>' : a ? `<b>${n}</b><p>${esc(o)} is on their own. If ${esc(o)} falls now, you both go back to the last gate</p>` : `<b>${n}</b><p>Stay alive until ${esc(o)} is back</p>`;
}
// de plek bewaren en terugzetten, ook halverwege een hoofdstuk
const LOOP = { includes: n => !!CH[n]?.gaand }; let bewaarT = 0;
function snap() { const s = me.s, q = pal.s; return { ct: chT, ch, sd: seed, r: role, f: s.f | 0, b: s.b | 0, pf: q.f | 0, pb: q.b | 0, ck: me.ck.map(rd), pg: rd(CH[ch].prog?.() ?? 0), rt: Math.round(runT), fa: me.falls, sp: me.sp, sc: startCh, t: Date.now() }; }
function bewaar() { if (stage !== 'spel' || !me || !W || CH[ch].fin || CH[ch].duel || me.s.a1 === -9) return; store.set(solo ? 'plekS' : 'plek', snap()); }
// tussenpoorten: zodra jullie samen op een veilige plek staan, begin je daar opnieuw
let poort = null, pk, pkN = 0, chT = 0;
function poortNul(rs) { poort = rs ? { ...rs } : null; pk = undefined; pkN = 0; chT = rs?.ct || 0; }
function poortStap() {
  const c = CH[ch]; if (c.fin || c.duel || me.dead > 0 || pal.dead > 0 || !palHere() || trans) return; let k, isl = 1; const a = me.plat, s = me.s, q = pal.s;
  if (c.gaand) { if (!a?.ck || !s.gr || !q.gr || Math.abs(s.z - q.z) > 6.5 || Math.abs(s.y - q.y) > 2.5 || Math.hypot(me.ck[0] - s.x, me.ck[2] - s.z) > 5) return; k = -Math.round(a.z); isl = a.isl; } else if (c.prog) k = Math.floor((c.prog() || 0) / (c.stap || 1) + .001); else return;
  if (pk !== undefined && k <= pk) return; const eerst = pk === undefined; pk = k; poort = snap(); if (eerst || !isl) return; pkN++; UI.pop('Checkpoint'); Snd.play('back'); Verhaal.poort(pkN);
}
// hartjes bij de eindbazen
function hartStap(dt) {
  const c = CH[ch], e = $('harten'); if (!c.hart || c.fin) { if (!e.hidden) e.hidden = true; return; } if (me.hp === undefined) { me.hp = 3; me.fa0 = me.falls; me.hr = 0; }
  if (me.falls > me.fa0 && !(me.dead > 0)) { me.hp--; me.hr = 0; if (me.hp <= 0) { me.hp = 3; FX.burst(me.s.x, me.s.y + .8, me.s.z, HERO[role].glow, 50, 8); me.sterf(); } } me.fa0 = me.falls; me.hr += dt; if (me.hr > 14 && me.hp < 3) { me.hp++; me.hr = 0; Snd.play('heart'); }
  const k = me.hp + '|' + (me.dead > 0); if (UI.last.hp !== k || e.hidden) { UI.last.hp = k; e.hidden = false; e.innerHTML = [1, 2, 3].map(i => `<i class="${me.dead > 0 || i > me.hp ? '' : 'vol'}"></i>`).join(''); }
}
const tijdT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function klokAf(n) { const q = store.get('tijden', {}); if (chT > 5) { q[CH[n].id] = Math.round(chT); store.set('tijden', q); } }
function zetOp(x, y, z) { const d = role === 'd' ? -.6 : .6; me.place(LOOP.includes(ch) ? x : x + d, y, z); }
function herstel(q) { const m = q.r === role, s = me.s, o = pal.s; if (q.r) { s.f = m ? q.f : q.pf; s.b = m ? q.b : q.pb; if (solo) { o.f = m ? q.pf : q.f; o.b = m ? q.pb : q.b; } if (LOOP.includes(ch) && q.ck) { zetOp(...q.ck); if (solo) { const z = q.ck[2]; pal.place(q.ck[0] + (role === 'd' ? 1.2 : -1.2), q.ck[1], z); while (W.nodes[Bot.i] && W.nodes[Bot.i].z > z + .5) Bot.i++; } } if (q.pg > 0) CH[ch].zetProg?.(q.pg); runT = q.rt | 0; me.falls = f0 = q.fa | 0; me.sp = spZ = q.sp | 0; startCh = q.sc || ch; me.had = 1; } }
// wie zonder bewaarde plek aansluit, neemt over wat de ander weet
function meeneem(p) { const s = me.s; s.f |= p.rf | 0; if ((p.rb | 0) > (s.b | 0)) s.b = p.rb | 0; if (p.pg > (CH[ch].prog?.() ?? 0) + (CH[ch].fly || CH[ch].ride ? 25 : .5)) CH[ch].zetProg?.(p.pg); if (!me.had && LOOP.includes(ch) && p.kz !== undefined && p.kz < me.ck[2] - 5) { zetOp(p.kx, p.ky, p.kz); cam.snap = true; } }
function wereldLicht(w) { U.uWater.value = w === 2 ? .5 : 0; U.uFall.value = w === 3 ? 2.4 : 0; scene.fog.near = w === 2 ? 26 : 34; scene.fog.far = w === 2 ? 110 : 150; Snd.world(w); }
// sterren: hoe minder missers samen, hoe meer sterren
function beoordeel(n) { const f = me.falls - f0 + (solo ? 0 : Math.max(0, (palF | 0) - pf0)); behaald = f <= 2 ? 3 : f <= 7 ? 2 : 1; if (behaald > (sterren[n] | 0)) { sterren[n] = behaald; store.set('sterren', sterren); } return behaald; }
let palF = 0;
function applyRoleVis() { for (const [o, r] of W.roleObj) if (!o.userData.weg) o.visible = solo || dusk > 0 || me?.role === r; }
function go(fn, sound = true) { if (trans) return; trans = { t: 0, fn, d: 0 }; if (sound) Snd.play('portal'); }
function begin(n, sd, s, rs) { if (trans) return; if (!rs && !s) { const k = mijnPlek(false); if (k && k.ch === n && k.sd === sd) rs = k; } solo = s; seed = sd || 1; startCh = n; runT = 0; go(() => { stage = 'spel'; document.body.dataset.stand = 'spel'; $('menu').hidden = true; $('eind').hidden = true; $('hud').hidden = false; document.body.dataset.kaart = ''; clearHeroes(); load(n, rs); }); }
// samen over de planeet naar het volgende hoofdstuk
function reis(n) { if (trans) return; const van = ch, kt = chT; klokAf(ch); const st = beoordeel(ch), keep = { me: { falls: me.falls, sp: me.sp, miss: me.miss } }; verder2(n); store.set(solo ? 'plekS' : 'plek', { ch: n, sd: seed, t: Date.now(), r: '' }); go(() => { stage = 'reis'; document.body.dataset.stand = 'reis'; $('hud').hidden = $('eind').hidden = true; $('kaart').classList.remove('aan'); UI.bells(null); clearHeroes(); ch = 0; buildMenu(); if (Kaart.gr !== GR[n]) { Kaart.gr = GR[n]; wereldOp(); } const va = GR[van] === GR[n] ? HK[van] : HK[n] - .32; Object.assign(Kaart, { mode: 'reis', van, naar: n, sel: n, a: va, a0: va, lit: va, reisT: 0, pl: 0, fn: () => go(() => { stage = 'spel'; document.body.dataset.stand = 'spel'; const w0 = CH[van].world; clearHeroes(); load(n, null, w0 === CH[n].world ? keep.me : null); }) }); cam.snap = true; $('reis').innerHTML = `<em>${sterS(st)}</em><p>${CH[n].world !== CH[van].world ? `A new world: ${esc(WORLD[CH[n].world].name)}` : `Your time: ${tijdT(kt)}. Next stop`}</p><h2>${esc(CH[n].name)}</h2>`; $('reis').hidden = false; }); }
function toMenu() { bewaar(); paused = false; $('pz').hidden = true; go(() => { stage = 'menu'; ch = 0; solo = false; document.body.dataset.stand = 'menu'; $('menu').hidden = false; $('hud').hidden = true; $('eind').hidden = $('reis').hidden = true; Kaart.mode = 'home'; document.body.dataset.kaart = ''; UI.bells(null); $('kaart').classList.remove('aan'); clearHeroes(); buildMenu(); menuState(); }, false); }
function finale() {
  klokAf(ch); Snd.play('solve'); everDone = true; const ks = beoordeel(ch); if (CH[ch + 1]) { verder2(ch + 1); store.set(solo ? 'plekS' : 'plek', { ch: ch + 1, sd: seed, t: Date.now(), r: '' }); } else store.set(solo ? 'plekS' : 'plek', null); const W0 = CH[ch].world, laatste = !CH[ch + 1]; const p = pal.s, f = me.falls + (solo ? 0 : p.fa | 0), sp = me.sp + (solo ? 0 : p.sp | 0), m = Math.floor(runT / 60), s = Math.floor(runT % 60), full = startCh === first(W0), bk = 'best' + (W0 > 1 ? W0 : ''); const sc = clamp(100 - f * 1.5 - Math.max(0, runT / 60 - 14) * 1.5 + sp * .4, 0, 100); const t = sc > 88 ? 'Two souls, one mind' : sc > 68 ? 'Beautifully in sync' : sc > 40 ? 'You bickered, but you made it' : 'Glorious chaos';
  if (full) { const b = store.get(bk, 0); if (!b || runT < b) store.set(bk, runT); } const best = store.get(bk, 0);
  setTimeout(() => { if (stage !== 'spel') return; $('uitslag').innerHTML = `<h2>${esc(WORLD[W0].name)}</h2><em>${sterS(ks)}</em><p>${esc(CH[ch].eind)}</p><strong>${t}</strong><dl><div><dt>Time</dt><dd>${m}:${String(s).padStart(2, '0')}</dd></div><div><dt>Sparks</dt><dd>${sp}</dd></div><div><dt>Misses</dt><dd>${f}</dd></div></dl>${full && best ? `<small>Best time on this phone: ${Math.floor(best / 60)}:${String(Math.floor(best % 60)).padStart(2, '0')}</small>` : ''}`; $('volgende').hidden = laatste; if (!laatste) $('volgende').textContent = `On to ${WORLD[W0 + 1].name}`; $('eind').hidden = false; $('hud').hidden = true; }, 5200);
}

// ---------- menuscène ----------
function wereldOp() { W?.dispose(); dusk = 0; W = new World(7, 1); wereldLicht(1); Kaart.build(); W.menu = true; }
function buildMenu() {
  menuH.forEach(h => h.remove()); menuH = ['d', 'n'].map(r => makeHero(r)); menuH.forEach(h => h.hat = -1); const nn = (clamp((Net.pal ? plek() : mijnPlek(true) || plek())?.ch || Math.min(ver, CH.length - 1), 1, CH.length - 1)); Kaart.gr = GR[nn]; wereldOp(); Kaart.zet(nn); cam.snap = true; Snd.energy(0); Snd.parts(1, 1);
}
function hoedjes() { const p = Net.pal; for (const h of menuH) { const w = h.role === role ? hoed : p && p.r === h.role ? p.h | 0 : solo ? 1 + Kaart.sel % 4 : 0; if (h.hat !== w) { h.hat = w; h.setHat(w); FX.burst(h.role === 'd' ? -.95 : .95, 1.8, 1.2, HERO[h.role].glow, 14, 2.5, .2, .6, 2); } } }

// ---------- camera ----------
const cam = { p: new V3(), l: new V3(), snap: true, y: 0 };
function camUpdate(dt, t) {
  const P = innerWidth < innerHeight; let v;
  if (stage !== 'spel') v = Kaart.cam(t);
  else { const s = me.s; v = CH[ch].cam?.(s); if (!v) { if (s.gr || s.y < cam.y) cam.y = damp(cam.y, s.y, s.gr ? 6 : 9, dt); else cam.y = damp(cam.y, s.y, 1.6, dt); if (cam.snap) cam.y = s.y; const D = P ? 11.2 : 9.2; v = [s.x * .8, cam.y + (P ? 7 : 5.3), s.z + D, s.x * .88, cam.y + .7, s.z - (P ? 4.4 : 4)]; } else cam.y = s.y; if (me.dead > 0 && !CH[ch].fly) { const o = pal.s; v = null; if (LOOP.includes(ch) && CH[ch].id !== 'doolhof' && palHere() && !pal.dead && !(Bot.val > 0) && me.dead < DOOD - .8) { cam.y = damp(cam.y, o.y, 5, dt); const D = P ? 11.2 : 9.2; v = [o.x * .8, cam.y + (P ? 7 : 5.3), o.z + D, o.x * .88, cam.y + .7, o.z - (P ? 4.4 : 4)]; } } }
  if (v) { const k = cam.snap ? 1 : 1 - Math.exp(-(CH[ch]?.ride ? 12 : CH[ch]?.fly ? 9 : 4.6) * dt); cam.p.lerp(new V3(v[0], v[1], v[2]), k); cam.l.lerp(new V3(v[3], v[4], v[5]), k); cam.snap = false; }
  shake = Math.max(0, shake - dt * 1.6); const q = shake * shake * .5; camera.position.set(cam.p.x + Math.sin(t * 71) * q, cam.p.y + Math.sin(t * 83) * q, cam.p.z); camera.lookAt(cam.l); camera.updateMatrixWorld(); U.uCam.value.copy(camera.matrixWorld);
  sky.position.copy(camera.position); sea.position.x = camera.position.x; sea.position.z = camera.position.z; sea.position.y = stage === 'spel' ? CH[ch].ride ? cam.l.y - 60 : -20 : -26; const f = stage !== 'spel' ? new V3(0, 0, -2) : new V3(me.s.x, me.s.y, me.s.z - 5); if (stage === 'spel' && CH[ch].ride) f.z -= 6; sun.target.position.copy(f); sun.position.copy(f).addScaledVector(LDIR, 42); motes.material.uniforms.uC.value.set(cam.l.x, cam.l.y + 2, cam.l.z * .5 + camera.position.z * .5);
}

// ---------- netwerk per beeld ----------
const rd = v => Math.round((v || 0) * 100) / 100; let sendT = 0;
function netSend(dt) {
  sendT -= dt; if (sendT > 0) return; sendT = stage === 'spel' ? .045 : .4; if (solo) { Net.send({ r: role, cl: claim, ch: 0, so: 1 }); return; } const o = { r: role, cl: claim, ch: stage === 'spel' ? ch : stage === 'reis' ? Kaart.naar : 0, sd: seed, em: heartN, h: hoed, n: Date.now() % 1e7 };
  if (stage === 'menu') { const q = mijnPlek(false); Object.assign(o, { km: Kaart.mode === 'map' ? 1 : 0, ks: Kaart.sel, ver, sr: CH.slice(1).map((c, i) => sterren[i + 1] | 0).join('') }); if (q) Object.assign(o, { pc: q.ch, psd: q.sd, pt: q.t }); }
  if (stage === 'reis') o.rs = 1;
  if (stage === 'spel' && me) { const s = me.s; Object.assign(o, { rf: pal.s.f | 0, rb: pal.s.b | 0, pg: rd(CH[ch].prog?.() ?? 0), kx: rd(me.ck[0]), ky: rd(me.ck[1]), kz: rd(me.ck[2]) }); Object.assign(o, { x: rd(s.x), y: rd(s.y), z: rd(s.z), vx: rd(s.vx), vy: rd(s.vy), vz: rd(s.vz), yaw: rd(s.yaw), gr: s.gr ? 1 : 0, gy: rd(s.gy), pw: s.pw ? 1 : 0, sn: s.spin > 0 ? 1 : 0, dd: me.dead > 0 ? 1 : 0, he: her, f: s.f | 0, b: s.b | 0, fl: s.fl | 0, done: s.done ? 1 : 0, fa: me.falls, sp: me.sp }); if (CH[ch].id === 'vergeten') { Brief.begin(); if (Brief.pk) o.pk = Brief.pk; if (Brief.ct) o.br = Brief.ct; Brief.ruil(Net.pal); } for (const k of ['a1', 'a2', 'a3', 'a4', 'a5', 'a6']) if (s[k] !== undefined) o[k] = rd(s[k]); if (CH[ch].id === 'schaduw' && role === 'd') Object.assign(o, { bp: s.bp | 0, bc: rd(s.bc), bt: rd(s.bt) }); } Net.send(o);
}
function netApply(dt) {
  const p = Net.pal; if (p && p.r === role && (p.cl ?? 0) > claim && !solo && stage === 'menu') setRole(other(role), false);
  if (stage === 'menu') { if (p && p.ch > 0 && !left && !trans && p.r && p.r !== role) begin(p.ch, p.sd, false); if (p && !p.ch) left = false; if (p) { if (p.ver > ver && p.ver < CH.length) { verder2(p.ver | 0); menuState(); } if (typeof p.sr === 'string' && p.sr !== Net.sr) { Net.sr = p.sr; let w = 0; [...p.sr].forEach((c, i) => { const v = clamp(+c || 0, 0, 3); if (CH[i + 1] && v > (sterren[i + 1] | 0)) { sterren[i + 1] = v; w = 1; } }); if (w) store.set('sterren', sterren); menuState(); } const kk = p.ks + '|' + p.km + '|' + p.pc + '|' + p.ch; if (kk !== Net.kk) { Net.kk = kk; menuState(); } } return; }
  if (stage === 'reis') return;
  if (solo) return; const s = pal.s, k = $('weg'); if (!p || !p.ch) { k.hidden = false; k.textContent = `${nm(other(role))} dropped out. You'll continue once you're reconnected`; s.ch = 0; pal.hero.all.visible = false; return; }
  k.hidden = p.ch === ch && !p.rs; if (p.ch === ch) { if (p.rs) k.textContent = `${nm(other(role))} is on the way`; } else { k.textContent = p.ch > ch ? `${nm(other(role))} is already ahead` : `${nm(other(role))} is on the way`; if (CH[ch].duel || CH[p.ch]?.duel) { if (CH[ch].duel && p.ch >= 1 && !trans) begin(p.ch, p.sd, false); } else if (p.ch > ch + 1 && !trans) reis(p.ch); }
  if (p.ch === ch && !p.rs && p.he !== undefined && p.he !== her) { if (p.he > her) { if (!s.ch) her = p.he; else opnieuw(p.he); } if (p.he !== her) return; }
  if (pal.hat !== (p.h | 0)) { pal.hat = p.h | 0; pal.hero.setHat(pal.hat); } if (p.ch === ch) { if (pf0 > (p.fa | 0) || !s.ch) pf0 = p.fa | 0; palF = p.fa | 0; }
  if (p.em !== palHeart) { if (palHeart !== undefined && p.em > palHeart) { float(s, 1); Snd.play('heart'); } palHeart = p.em; }
  const fst = s.ch !== p.ch || p.rs; if (p.rs) { s.ch = 0; pal.hero.all.visible = false; if (p.ch > ch) s.ch = p.ch; return; } for (const q of ['ch', 'f', 'b', 'fl', 'done', 'pw', 'fa', 'sp', 'wx', 'wy', 'wz', 'got', 'bp', 'bc', 'bt', 'gy', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6']) if (p[q] !== undefined) s[q] = p[q]; if (p.ch !== ch || p.rs) return; if (me.jong > 0) { me.jong -= dt; if (p.sd === seed) meeneem(p); } if (CH[ch].fly || p.x === undefined) return;
  if (p.sn && !(s.spin > 0)) s.spin = .001; if (s.spin > 0) { s.spin += dt * 2.5; if (s.spin >= 1 && !p.sn) s.spin = 0; else s.spin = Math.min(s.spin, .999); } const age = Math.min(.22, (performance.now() - Net.palAt) / 1000 + .05); const tx = p.x + p.vx * age, tz = p.z + p.vz * age, ty = p.y + (p.gr ? 0 : p.vy * age * .8); const far = fst || Math.hypot(tx - s.x, ty - s.y, tz - s.z) > 7; const kk = far ? 1 : 1 - Math.exp(-15 * dt); s.x = lerp(s.x, tx, kk); s.y = lerp(s.y, ty, kk); s.z = lerp(s.z, tz, kk); s.vx = p.vx; s.vy = p.vy; s.vz = p.vz; s.gr = !!p.gr; const d = ((p.yaw - s.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; s.yaw += d * kk; pal.dead = p.dd ? 1 : 0;
}

// ---------- hoofdlus ----------
const V = new V3();
function step(dt) {
  const t = now() % 100000; U.uTime.value = t % 3600; netApply(dt);
  if (trans) { trans.t += dt; const T = trans; if (!T.d && T.t > .5) { T.d = 1; T.fn(); } if (T.t > 1.15) trans = null; }
  if (stage === 'spel' && me && !(paused && solo)) {
    if (!CH[ch].fin) runT += dt; const I = me.in; let x = stick.x, y = stick.y; if (keys.KeyA || keys.ArrowLeft) x = -1; if (keys.KeyD || keys.ArrowRight) x = 1; if (keys.KeyW || keys.ArrowUp) y = -1; if (keys.KeyS || keys.ArrowDown) y = 1; if (paused) x = y = 0; const l = Math.hypot(x, y); if (l < .14) x = y = 0;
    if (window.AUTO) { const a = window.AUTO(dt); if (a) { x = a[0]; y = a[1]; } }
    if (CH[ch].fly || CH[ch].ride) { I.x = x; I.z = y; if (CH[ch].fly) I.jump = 0; } else { camera.getWorldDirection(V); const a = window.AUTO ? 0 : Math.atan2(-V.x, -V.z), c = Math.cos(a), s = Math.sin(a); I.x = x * c + y * s; I.z = -x * s + y * c; }
    const D = CH[ch].drain; if (CH[ch].pw === 'hold') { if (D && me.s.pw) me.en -= dt / D; else me.en = Math.min(1, me.en + dt / 2.2); if (me.en <= 0) me.tired = 1; if (me.en >= 1) me.tired = 0; me.s.pw = pwDown && !me.tired && !(me.stun > 0) ? 1 : 0; $('kracht').style.setProperty('--e', D ? me.en : 1); $('kracht').classList.toggle('leeg', !!me.tired); } else me.s.pw = pwDown ? 1 : 0; me.slow = me.s.pw && CH[ch].pw === 'hold' ? .45 : 1;
    for (const p of W.plats) { p.px = p.x; p.py = p.y; p.pz = p.z; } for (const f of W.ticks) f(t, dt); if (!CH[ch].fly && !CH[ch].ride) { let r = dt; while (r > 0) { const q = Math.min(r, .017); me.physics(q); r -= q; } }
    if (solo) { const c = CH[ch]; if (c.bot) c.bot(dt); else if (c.echt) botEcht(c, dt); else if (!c.fly) { c.botFlip?.(dt); Bot.follow(W.nodes, dt); if (W.goal && near(pal.s, W.goal, 1.9) && Bot.i >= W.nodes.length) pal.s.done = 1; } }
    for (const s of W.sparks) { if (s.got || (W.spiegel && s.role !== me.role)) continue; s.m.rotation.y = t * 2 + s.ph; s.m.position.y = s.y + Math.sin(t * 2.4 + s.ph) * .12; if (s.role === me.role && Math.hypot(s.x - me.s.x, s.y - me.s.y - .6, s.z - me.s.z) < (W.sparkR || 1.15)) { s.got = 1; s.m.visible = false; s.m.userData.weg = 1; me.sp++; s.pk = 1; pakGem(me, s.x, s.y, s.z); Snd.play('spark'); FX.burst(s.x, s.y, s.z, [HERO[role].glow, 0xffffff], 26, 5.5, .3, .8, 2); } }
    if (me.sp > spZ) { geld += me.sp - spZ; store.set('geld', geld); for (let i = W.sparks.filter(q => q.pk === 1).length; i < Math.min(3, me.sp - spZ); i++) pakGem(me, me.s.x, me.s.y + 1, me.s.z - 1); for (const q of W.sparks) if (q.pk === 1) q.pk = 2; } spZ = me.sp; if (!solo && palHere()) { const q = pal.s.sp | 0; if (palSp >= 0 && q === palSp + 1) pakGem(pal, pal.s.x, pal.s.y + 1, pal.s.z); palSp = q; } const g = W.goal; if (g && !g.free) { const lk = g.lock?.(); const inn = !lk && near(me.s, g, 1.9) && !me.dead; if (inn && !me.s.done) Snd.play('tile'); me.s.done = inn ? 1 : 0; const pd = palHere() ? pal.s.done : pal.s.ch > ch ? 1 : 0; g.m.uniforms.k.value = damp(g.m.uniforms.k.value, lk ? -.6 : (me.s.done + pd) / 2, 6, dt); const dn = role === 'd' ? [me.s.done, pd] : [pd, me.s.done]; g.lamps.forEach((o, i) => o.scale.setScalar(damp(o.scale.x, dn[i] ? .42 : .2, 10, dt))); }
    if (me.s.done && !trans && CH[ch + 1] && ((!CH[ch].slot && palHere() && pal.s.done) || pal.s.ch === ch + 1)) reis(ch + 1); bewaarT -= dt; if (bewaarT < 0) { bewaarT = 1.5; bewaar(); }
    me.pose(dt, t); if (solo || palHere()) pal.pose(dt, t); if (solo && !CH[ch].echt) pal.hero.all.visible = !(Bot.val > (CH[ch].id === 'doolhof' ? 0 : 1.2)); U.uP.value.set(me.s.x, me.s.y, me.s.z); U.uQ.value.set(pal.s.x, pal.s.y, pal.s.z); applyRoleVis();
    for (const h of [me, pal]) if (h.hero.all.visible && Math.random() < dt * (h.role === 'd' ? 22 : 14)) { h.hero.tail(V); FX.emit(V.x, V.y, V.z, (Math.random() - .5) * .5, h.role === 'd' ? 1.2 : -.3, (Math.random() - .5) * .5, HERO[h.role].glow, .2, .7); }
    cardT -= dt; if (cardT < 0) $('kaart').classList.remove('aan'); UI.text('hint', cardT > .4 || trans ? '' : (me.dead > 0 ? '' : solo && !CH[ch].echt && CH[ch].id !== 'doolhof' && Bot.val > 0 ? `${nm(pal.role)} fell! Flip while your partner is in the air` : solo || palHere() ? CH[ch].hint() : '')); UI.text('teller', String(Math.max(0, me.sp - onderweg) + (solo ? 0 : pal.s.sp | 0))); const tl = CH[ch].tell ? CH[ch].tell() : -1; if (UI.last.tell !== tl) { UI.last.tell = tl; const e = $('zeg'); e.hidden = tl < 0; if (tl >= 0) e.innerHTML = `Send ${nm(other(role))} to ${SYM.svg(tl)}`; }
    chT += dt; arrow(); doodUI(dt); hartStap(dt); poortStap(); Verhaal.stap(dt);
  } else if (stage !== 'spel') { hoedjes(); for (const f of W.ticks) f(t, dt); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.m.position.y += dt * 1.4; f.m.quaternion.copy(camera.quaternion); f.m.scale.setScalar(.7 * Math.min(1, f.t * 6) * (1 + Math.sin(f.t * 9) * .08)); f.m.material.opacity = clamp(1.8 - f.t); if (f.t > 1.8) { scene.remove(f.m); floats.splice(i, 1); } }
  if (!me) { onderweg = 0; palSp = -1; } gemsStap(dt); FX.update(dt); camUpdate(dt, t); flash = Math.max(0, flash - dt * 1.5); netSend(dt);
}
function arrow() { const e = $('pijl'); if (!pal || !pal.hero.all.visible || CH[ch].fly || (CH[ch].cam && CH[ch].top?.(me.s))) { e.hidden = true; return; } V.set(pal.s.x, PY(pal.s, .8), pal.s.z).project(camera); const b = V.z > 1, x = b ? -V.x : V.x, y = b ? -1 : V.y; const off = b || Math.abs(x) > .96 || Math.abs(y) > .96; e.hidden = !off; if (off) { const k = Math.max(Math.abs(x), Math.abs(y)) || 1, px = (x / k * .86 * .5 + .5) * innerWidth, py = (-y / k * .6 * .5 + .5) * innerHeight; e.style.transform = `translate(${px}px,${py}px) rotate(${Math.atan2(-y, x)}rad)`; } }
// in de finale vormen twee telefoons naast elkaar een groot scherm
let lensK = ''; function lens() { const c = stage === 'spel' && !solo && CH[ch].lens && !CH[ch].fin, w = innerWidth, h = innerHeight, gap = Math.round(w * .07), k = c ? `${w},${h},${role}` : ''; if (k === lensK) return; lensK = k; if (c) { camera.aspect = (2 * w + gap) / h; camera.setViewOffset(2 * w + gap, h, role === 'd' ? 0 : w + gap, 0, w, h); } else { camera.clearViewOffset(); camera.aspect = w / h; } camera.updateProjectionMatrix(); }
function draw() {
  lens();
  const T = trans; Post.fin.iris.value = T ? (T.t < .5 ? 1.3 * (1 - smooth(T.t / .5)) : 1.3 * smooth((T.t - .55) / .6)) + .001 : 3; if (T && innerWidth > innerHeight) Post.fin.iris.value *= innerWidth / innerHeight; Post.fin.fl.value = Math.min(flash, 1) * .22;
  if (stage !== 'spel') Post.render(Kaart.thema('d'), Kaart.thema('n'), 1, innerWidth > innerHeight && Kaart.mode !== 'reis' ? .27 : .5); else if (!CH[ch].beeld?.()) { const Q = WORLD[W.kind], mine = Q[role]; if (dusk > 0 && dusk < 1) Post.render(THEMES[mine], THEMES[Q.u], 2, smooth(dusk) * 1.5 * Math.max(1, innerWidth / innerHeight)); else Post.render(dusk >= 1 ? THEMES[Q.u] : THEMES[mine], null, 0, 0); }
}
let fpsAan = store.get('fps', 0); $('fps').hidden = !fpsAan; $('fpsknop').onclick = () => { fpsAan = fpsAan ? 0 : 1; store.set('fps', fpsAan); $('fps').hidden = !fpsAan; $('fps').textContent = 'Measuring…'; };
$('tijdknop').onclick = () => { const q = store.get('tijden', {}), e = $('tijden'), L = CH.slice(1).filter(c => q[c.id]); e.hidden = !e.hidden; e.innerHTML = L.length ? L.map(c => `<div><span>${esc(c.name)}</span><b>${tijdT(q[c.id])}</b></div>`).join('') + `<div><span>Together</span><b>${tijdT(L.reduce((a, c) => a + q[c.id], 0))}</b></div>` : 'Finish a chapter first'; };
let lt = 0, acc = 0, fr = 0; function frame(ts) { requestAnimationFrame(frame); if (window.HAND) return; const dt = Math.min(.05, (ts - lt) / 1000 || .016); const raw = ts - lt; lt = ts; if (maat) { maat = false; resize(); lensK = ''; } step(dt); draw(); if (raw < 200 && !trans) { acc += raw; fr++; if (fr >= 90) { const ms = acc / fr; if (fpsAan) $('fps').textContent = `${Math.round(1000 / ms)} fps, quality ${Math.round(quality * 100)}%`; if (ms > 23 && quality > .5) { quality = Math.max(.5, quality * .85); maat = true; } acc = 0; fr = 0; } } }
addEventListener('pagehide', bewaar); document.addEventListener('visibilitychange', () => { if (document.hidden) bewaar(); }); document.fonts?.ready.then(() => { if (stage === 'menu') Kaart.labels(); });
resize(); buildMenu(); menuState(); setRole(role, false); $('laad').remove(); Net.start(); requestAnimationFrame(frame);
