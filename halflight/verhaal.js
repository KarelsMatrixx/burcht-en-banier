// Halflight: het verhaal. Regels per hoofdstuk: eerst het begin, daarna per tussenpoort.
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('halflicht.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('halflicht.' + k, JSON.stringify(v)); } catch { } } };
// e Ember, d Dew, w de walvis, s de schaduw, t de tijdwachter
const WIE = { e: ['Ember', '#ffb04a'], d: ['Dew', '#7fb4ff'], w: ['Old Whale', '#7fd0dc'], s: ['The Shadow', '#6a5a9a'], t: ['The Timekeeper', '#e0b45c'] };
const VERHAAL = {
  // wereld 1: achter de dief aan
  glas: [[['w', 'Can you two hear each other?'], ['d', 'I hear a fox. I do not see one.'], ['e', 'Then you be my eyes. We have a thief to catch!']], [['e', 'I walked on nothing! Did you see that?']], [['d', 'My turn. Left, please, not your other left.']], [['e', 'Both at once? Now it gets good.']]],
  beurt: [[['d', 'Your spark opens flowers under my feet.'], ['e', 'And your thread lifts stones under mine.']], [['d', 'You kept me up the whole way.']], [['d', 'It is gathering broken light in a jar.'], ['e', 'Because it stole it!']]],
  bel: [[['w', 'The Bell Tree remembers the old song. It plays it in two halves.'], ['e', 'I am great at music.'], ['d', 'You are loud at music.']]],
  walvis: [[['w', 'Climb on. Your thief went through the clouds.'], ['e', 'I am driving first!']], [['d', 'These things do not attack. They just come closer.']], [['w', 'Strange. I know that cold.']]],
  nu: [[['e', 'Say when, and I jump.'], ['d', 'When.']], [['d', 'It is right behind us. Run!']]],
  schaduw: [[['e', 'There it is! Give back our light!'], ['d', 'It is huge. And it looks tired.']], [['s', 'So bright... both of you...']], [['d', 'Ember, it is not hitting back.']]],
  // wereld 2: het is bang
  rif: [[['d', 'It went down here.'], ['e', 'I hate swimming. My tail gets heavy.']], [['d', 'Look, something hides behind the coral.']], [['e', 'It peeks at us. Thieves do not peek.']]],
  trein: [[['e', 'Who puts a train under water?'], ['d', 'It fell when the light broke. Lean with me!']], [['d', 'One seat is still warm.']], [['e', 'If this tips, I am blaming you.']]],
  doolhof: [[['e', 'I cannot see my own paws.'], ['d', 'Then for once you have to listen.']], [['e', 'Keep talking when it gets dark, okay?'], ['d', 'Always.']]],
  parel: [[['w', 'A pearl only rolls home when both sides give a little.'], ['e', 'That sounds like a lesson.'], ['d', 'It is definitely a lesson.']]],
  lied: [[['d', 'When I sing, the hidden road answers.'], ['e', 'And my bubbles carry you. We are wizards.']], [['d', 'Listen. Somebody sings along, far below.']], [['e', 'It knows our song.'], ['d', 'Only the quiet half.']]],
  kraken: [[['e', 'The thief is in there!'], ['d', 'No. The kraken is protecting it.']], [['s', 'Please... no more light...']]],
  // wereld 3: het helpt jullie
  slee: [[['e', 'Snow! A sled! Best day ever!'], ['d', 'We are following footprints, remember?']], [['d', 'They run right next to ours.']], [['e', 'Race you to the bottom!']]],
  kanon: [[['e', 'You want me to climb into a cannon.'], ['d', 'I want to aim you. There is a difference.']], [['d', 'It never ran away. It walked beside us.']], [['e', 'Best landing yet.'], ['d', 'I landed on my face.']]],
  lawine: [[['d', 'That sound is a mountain falling. RUN!']], [['e', 'It held back the snow!'], ['d', 'It saved us, Ember.']], [['e', 'Why would a thief do that?']]],
  dans: [[['e', 'They have a dance floor at the North Pole?'], ['d', 'They were waiting for someone to dance with.']], [['d', 'You are stepping on the beat!'], ['e', 'I am stepping on your foot, but thanks.']]],
  theater: [[['d', 'A stage, and our shadows on the wall.'], ['e', 'Count again. There are three.']], [['s', 'I was always standing between you.']], [['d', 'Between us? We never saw it.']]],
  koning: [[['e', 'The King froze everything to keep the shadow out.'], ['d', 'Like us. He never asked what it wanted.']], [['d', 'So what did it actually do?']]],
  // wereld 4: terug naar die avond
  zandloper: [[['e', 'Back in time? I did not pack for that.'], ['d', 'When I sink, you rise. Trust me on this one.']], [['d', 'You stood still for me. That is new.'], ['e', 'I am growing. Do not tell anyone.']], [['e', 'I can hear the clock breathing.']]],
  gisteren: [[['w', 'The clock saw that evening. Turn it back.'], ['e', 'I push time forward, you pull it back.']], [['d', 'Yesterday this station was full. One small shape waited at the end.']], [['e', 'It had a ticket. Nobody let it on.']], [['d', 'We were on that train, Ember.']]],
  echo: [[['d', 'That is you. From six seconds ago.'], ['e', 'Wow. I am handsome.']], [['e', 'I just helped myself. I never do that.']], [['d', 'It is strange to see where you were and not be able to stop you.']]],
  seconde: [[['t', 'Nobody moves in my house.'], ['d', 'As long as one of us stands still, time does too.']], [['e', 'Standing still is the hardest thing I ever did.']]],
  toren: [[['d', 'Up there is the hour when the light broke.'], ['e', 'Then we climb the clock.']], [['e', 'I can see the crack in the sky.']], [['d', 'I am a little afraid of what we will see.']]],
  tijdwachter: [[['t', 'You want to know who broke the light? You will not like it.'], ['e', 'Show us!']], [['t', 'It was no thief.']], [['t', 'Strike together once more, and look.']]],
  // wereld 5: elkaar kwijt, en het goedmaken
  straat: [[['d', 'Ember? Why are you on my ceiling?'], ['e', 'You are on MY ceiling.'], ['d', 'So close. And a whole world apart.']], [['e', 'I keep looking up at you.'], ['d', 'I keep looking up at you too.']], [['d', 'This is how it must feel. Every day.']]],
  lift: [[['e', 'If I go up, you go down.'], ['d', 'Towards me or away from me?'], ['e', 'Yes.']], [['d', 'If you miss it, I will just sink again. As often as you need.'], ['e', 'That is the nicest thing you have ever said.']]],
  daken: [[['e', 'What is chasing us?'], ['d', 'A rumour. Everything we ever said about the shadow.']], [['e', 'Then we should have said less. Jump!']], [['d', 'For a moment I stood next to you.']]],
  spiegels: [[['d', 'Every step I take pushes you the other way.'], ['e', 'So this is what you have been complaining about.']], [['e', 'If you lead and I give in a little...'], ['d', '...then it works. Who knew.']]],
  verf: [[['d', 'They painted the city grey to forget the shadow.'], ['e', 'Colour only sticks when we stay close.']], [['e', 'It drew us. All three.']], [['d', 'It still thinks we are friends.']]],
  evenbeeld: [[['d', 'That angry thing is how the world sees me.'], ['e', 'Lead your copy into my light!']], [['e', 'I never want to fight you again.'], ['d', 'Likewise.']]],
  // wereld 6: ruimte maken
  naad: [[['w', 'This is the Seam. Here day and night still touch.'], ['d', 'Give me some night.'], ['e', 'Give me some day.']], [['e', 'I can make room for you.']], [['d', 'And I for you.']], [['s', 'Is there... room... for me?']]],
  naast: [[['w', 'This is too big for one window. Lay your phones side by side.'], ['w', 'Ember left, Dew right.']], [['e', 'Dew! You are right next to me!'], ['d', 'Finally.']], [['w', 'No edge. No seam. Only the two of you.']]],
  vergeten: [[['s', 'Go on. Shine. Make me disappear. Everyone does.'], ['d', 'No.'], ['e', 'We brought back everything you left us.']], [['s', 'My jar! I tried to put it back together.']], [['s', 'You heard me singing?']], [['s', 'You saw that I walked with you?']], [['s', 'I held it as long as I could.']], [['e', 'This time there is a seat for you.'], ['d', 'We are sorry it took so long.']], [['s', 'Is this what it feels like? To be seen?'], ['d', 'Come here, you.']]]
};
const KOP = { w: '<svg viewBox="0 0 100 100"><path fill="#3aa0c8" d="M6 54C10 24 52 14 78 34C94 46 96 66 84 74C60 88 14 86 6 54Z"/><path fill="#d9f3ee" d="M10 62C26 80 62 84 84 72C70 90 20 88 10 62Z"/><circle cx="70" cy="52" r="6" fill="#120c28"/><circle cx="72" cy="50" r="2" fill="#fff"/></svg>', s: '<svg viewBox="0 0 100 100"><path fill="#2a1f52" d="M50 8C76 8 88 34 86 60C85 80 78 92 70 84C62 96 54 86 50 92C44 86 36 96 30 84C20 92 14 78 14 58C14 32 26 8 50 8Z"/><ellipse cx="37" cy="48" rx="7" ry="10" fill="#e8dcff"/><ellipse cx="63" cy="48" rx="7" ry="10" fill="#e8dcff"/></svg>', t: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#e0b45c"/><circle cx="50" cy="50" r="33" fill="#fff6e0"/><path stroke="#5a3c1c" stroke-width="6" stroke-linecap="round" d="M50 50V26M50 50L66 58"/><circle cx="36" cy="44" r="4" fill="#5a3c1c"/><circle cx="64" cy="40" r="4" fill="#5a3c1c"/></svg>' };
const Verhaal = {
  q: [], t: 0, nu: null,
  kop(k) { return KOP[k] || document.querySelector(`#kies-${k === 'e' ? 'd' : 'n'} svg`)?.outerHTML || ''; },
  zeg(l) { this.q.push(...l); },
  start(n, rs) { this.q.length = 0; this.weg(); this.t = .8; const L = VERHAAL[CH[n].id]; if (L && !(rs && rs.ct > 20)) this.zeg(L[0]); if (CH[n].id === 'glas' && !solo && !store.get('brief', '') && !store.get('briefnee', 0) && !window.AUTO) setTimeout(() => Brief.vraag(), 1500); },
  poort(k) { const L = VERHAAL[CH[ch].id]; if (L && L[k]) { if (this.q.length > 2) this.q.length = 0; this.zeg(L[k]); this.t = Math.max(this.t, 1.9); } },
  weg() { this.nu = null; if (trans) Snd.stil(); if (me) me.s.spr = pal.s.spr = 0; $('praat').hidden = true; document.body.dataset.praat = ''; },
  stap(dt) { if (!this.nu && !Regie.vrij()) { this.t = Math.max(this.t, .7); return; } this.t -= dt; if (this.t > 0 || trans) return; if (this.nu) { this.weg(); this.t = .35; return; } const l = this.q.shift(); if (!l) return; this.nu = l; const [k, x] = l, e = $('praat'); e.innerHTML = `<div class="kop" style="background:${WIE[k][1]}">${this.kop(k)}</div><div><b>${WIE[k][0]}</b><p>${esc(x).replace(/&#\d+;|./g, c => `<s>${c}</s>`)}</p></div>`; e.querySelectorAll('s').forEach((q, i) => { q.style.animationDelay = i * 26 + 'ms'; }); e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; document.body.dataset.praat = 1; document.body.style.setProperty('--ph', e.offsetHeight + 'px'); this.t = 1.7 + x.length * .047; const duur = Snd.babbel(k, x) || 0; if (duur) this.t = Math.max(this.t, duur + .45); const wr = WK[k]; if (me) { me.s.spr = me.role === wr ? 1 : 0; pal.s.spr = pal.role === wr ? 1 : 0; const em = leesEmo(x); if (wr && em) voel(wr, em, 1.8); else if (k === 's' || k === 't') for (const q of ['d', 'n']) voel(q, k === 's' ? 'verdriet' : 'schrik', 1.3); setTimeout(() => { if (me) me.s.spr = pal.s.spr = 0; }, duur ? duur * 1000 : x.length * 30 + 200); } }
};
// de geheime brief: blijft op je eigen telefoon tot de finale en gaat dan versleuteld naar de ander
const Brief = {
  sl: null, pk: '', ct: '', van: '',
  vraag() { if (stage !== 'spel' || solo || !$('brief').hidden) return; $('btekst').textContent = `Write one line to ${nm(other(role))}'s player. It stays on this phone. It only opens when you finish the story together.`; $('brief').hidden = false; },
  async begin() { if (this.sl || !crypto.subtle) return; this.sl = 1; try { const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']); this.sl = k; this.pk = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)))); } catch { } },
  async sleutel(pk) { const r = Uint8Array.from(atob(pk), c => c.charCodeAt(0)), p = await crypto.subtle.importKey('raw', r, { name: 'ECDH', namedCurve: 'P-256' }, false, []); return crypto.subtle.deriveKey({ name: 'ECDH', public: p }, this.sl.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
  async ruil(p) { if (!p?.pk || !this.sl?.privateKey || this.bz) return; this.bz = 1; try { if (this.voor !== p.pk) { this.k = await this.sleutel(p.pk); this.voor = p.pk; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.k, new TextEncoder().encode(store.get('brief', '') || ' '))); this.ct = btoa(String.fromCharCode(...iv, ...c)); } if (p.br && p.br !== this.gz) { const b = Uint8Array.from(atob(p.br), c => c.charCodeAt(0)); this.van = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.k, b.slice(12))).trim(); this.gz = p.br; } } catch { } this.bz = 0; },
  toon() { const mij = store.get('brief', ''), a = solo ? 'Thank you for playing. Now do it again with someone you love.' : this.van; $('buit').innerHTML = `<small>${solo ? 'From us, to you' : `From ${nm(other(role))}'s player, to you`}</small><blockquote>${esc(a || 'They did not write a letter. Ask them to say it out loud.')}</blockquote>${mij && !solo ? `<small>You wrote</small><blockquote>${esc(mij)}</blockquote>` : ''}`; $('briefuit').hidden = false; }
};
$('bklaar').onclick = () => { const v = $('bveld').value.trim(); if (!v) { $('bveld').focus(); return; } store.set('brief', v.slice(0, 160)); $('brief').hidden = true; $('bveld').blur(); Snd.init(); Snd.play('solve'); };
$('blater').onclick = () => { store.set('briefnee', 1); $('brief').hidden = true; $('bveld').blur(); }; $('bdicht').onclick = () => { $('briefuit').hidden = true; };
