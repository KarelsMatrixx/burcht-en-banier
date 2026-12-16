// GELUID: de geluidseffecten (stap 46).
//
// Eén geluidsmotor voor het hele spel, met Web Audio. De lijst met geluiden
// en hun volume staat in data/geluiden.json, de bestanden in geluid/.
//
// Gebruik: geluid.speel('sword_hit') voor een geluid zonder plek (knoppen),
// of geluid.speel('sword_hit', { x, y }) met een plek op de kaart (tegels):
// dan klinkt het zachter naarmate het verder buiten beeld is.
//
// iPhone: geluid mag pas na de eerste tik van de speler. Daarom maken we de
// audio pas aan bij de eerste aanraking (ontgrendel). Daarvoor is alles stil.
//
// De speler kan geluid aan of uit zetten en het volume kiezen (instellingen,
// achter het tandwiel). Dat bewaren we in localStorage.
//
// MUZIEK (0.144.0): drie nummers in muziek/ (data/geluiden.json, muziek):
// soundtrack (beginscherm, levelkaart, verhaalbeeld), rust (tijdens het spelen)
// en strijd (zodra er ergens gevochten wordt). Elk nummer is een <audio> in een
// lus, via Web Audio naar een eigen volume. Geen AudioBuffer: een nummer van
// twee minuten zou ontcijferd zo'n 50 MB geheugen kosten (iPhone). Muziek staat
// los van de effecten: eigen knop en schuif.

const OPSLAG = 'aldervale.geluid';

function maakGeluid() {
  let ctx = null;          // AudioContext, pas na de eerste tik
  let hoofd = null;        // hoofdvolume
  let effecten = null;     // volume van de effecten
  let lijst = null;        // data/geluiden.json
  let laden = null;        // belofte: lijst geladen
  const buffers = new Map();     // bestand -> AudioBuffer (of een belofte)
  const laatst = new Map();      // naam -> tijd van de laatste keer
  let spelend = 0;               // hoeveel er nu klinken
  let stil = null;               // () => true als er geen omgevingsgeluid mag klinken (startscherm)
  let plek = null;               // (x, y) -> { sx, sy, b, h }: waar dat op het scherm is
  let stand = { aan: true, volume: 0.8, muziek: true, muziekVolume: 0.6 };
  let muziekBus = null;          // volume van de muziek (los van de effecten)
  const nummers = new Map();     // naam -> { el, v, def, gestopt, stopKlok }
  let huidig = undefined;        // het nummer dat nu klinkt (of null: stil)
  let huidigSleutel = null;      // nummer + volumefactor (intro: zachter)
  let muziekWens = null;         // () => 'soundtrack' | 'spel' | null (main.js)
  const klappen = [];            // tijden van de laatste vechtgeluiden (ook buiten beeld)
  let laatsteKlap = -1e9;
  let inStrijd = false;
  let levelId = null;            // welk level (voor een eigen nummer, zoals viking in level 8)
  let wens = null;               // het omgevingsgeluid dat moet klinken: { naam }
  let lus = null;                // het omgevingsgeluid dat nu klinkt: { naam, bron, v }
  const klokken = [];            // af en toe een geluid (kerkklok): { naam, elke, volgende }
  try { Object.assign(stand, JSON.parse(localStorage.getItem(OPSLAG) || '{}')); } catch (e) { /* geen opslag: standaard */ }

  function bewaar() {
    try { localStorage.setItem(OPSLAG, JSON.stringify(stand)); } catch (e) { /* geen opslag */ }
  }

  function laadLijst() {
    if (!laden) laden = fetch('data/geluiden.json').then((r) => r.json()).then((d) => { lijst = d; return d; }).catch(() => null);
    return laden;
  }

  // Een bestand ophalen en omzetten. Mislukt het, dan blijft dit geluid stil.
  function buffer(bestand) {
    if (buffers.has(bestand)) return buffers.get(bestand);
    const b = fetch('geluid/' + bestand)
      .then((r) => r.arrayBuffer())
      .then((a) => new Promise((ok, mis) => ctx.decodeAudioData(a, ok, mis)))
      .then((buf) => { buffers.set(bestand, buf); return buf; })
      .catch(() => { buffers.set(bestand, null); return null; });
    buffers.set(bestand, b);
    return b;
  }

  // Na de eerste tik: audio aanmaken en alle bestanden vast inladen.
  function ontgrendel() {
    try { window.sessionStorage.setItem('aldervale.geluidAan', '1'); } catch (e) { /* niet erg */ }
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        // 0.147.2: iPhone (iOS 16.4+): behandel dit als afspelen van media. Anders zwijgt Web Audio (de muziek)
        // bij de stilteschakelaar of als de film met geluid start, terwijl de stem in de film wel klinkt.
        // 0.218.0: 'ambient' i.p.v. 'playback'. Met 'playback' meldt iOS het spel als mediaspeler: het Dynamic Island
        // klapt dan open met een luidsprekericoon (en Bluetooth) en een geluidsgolfje. 'ambient' doet dat niet,
        // maar dan volgt het geluid de stilteschakelaar (op stil hoor je niets). Terug naar 'playback' als dat nodig is.
        try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* niet erg */ }
        ctx = new AC();
        ctx.onstatechange = () => { huidigSleutel = null; };
        hoofd = ctx.createGain();
        effecten = ctx.createGain();
        effecten.connect(hoofd);
        hoofd.connect(ctx.destination);
        muziekBus = ctx.createGain();
        muziekBus.connect(ctx.destination);
        zetVolume();
        laadLijst().then((d) => {
          if (!d) return;
          for (const g of Object.values(d.geluiden)) for (const f of g.bestanden) buffer(f);
          startLus();
        });
        setInterval(tik, 1000);
        setInterval(zoomOmgeving, 200);
        setInterval(volgCamera, 100);
        setInterval(kiesMuziek, 400);
      }
      if (ctx.state === 'suspended') ctx.resume();
      ontgrendelMuziek();
      // iOS: een heel kort stil geluid zet de audio echt aan.
      const stil = ctx.createBuffer(1, 1, 22050);
      const bron = ctx.createBufferSource();
      bron.buffer = stil;
      bron.connect(ctx.destination);
      bron.start(0);
    } catch (e) { /* geen geluid mogelijk: het spel gaat gewoon door */ }
  }

  function zetVolume() {
    if (!hoofd) return;
    hoofd.gain.value = stand.aan ? stand.volume : 0;
    if (muziekBus) muziekBus.gain.setTargetAtTime(stand.muziek ? stand.muziekVolume : 0, ctx.currentTime, 0.05);
  }

  // --- Muziek ---------------------------------------------------------------
  const STANDAARD_NUMMERS = { soundtrack: { bestand: 'soundtrack.mp3', volume: 0.75 }, rust: { bestand: 'rust.mp3', volume: 0.5 }, strijd: { bestand: 'strijd.mp3', volume: 0.7 } };
  const PLEK = 'aldervale.soundtrackPlek';
  function bewaarPlek() {
    const n = nummers.get('soundtrack');
    if (!n || n.el.paused) return;
    try { window.sessionStorage.setItem(PLEK, String(n.el.currentTime)); } catch (e) { /* niet erg */ }
  }
  function muziekData() { return (lijst && lijst.muziek) || { nummers: STANDAARD_NUMMERS }; }
  function nummer(naam) {
    if (nummers.has(naam)) return nummers.get(naam);
    const def = (muziekData().nummers || {})[naam];
    if (!def || !ctx) return null;
    let n = null;
    try {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.src = 'muziek/' + def.bestand;
      const bron = ctx.createMediaElementSource(el);
      const v = ctx.createGain();
      v.gain.value = 0;
      bron.connect(v);
      v.connect(muziekBus);
      n = { naam, el, v, def, gestopt: 0, stopKlok: null, ontgrendeld: false };
      // 0.145.2: de soundtrack gaat na het herladen (level kiezen) verder waar hij was.
      if (naam === 'soundtrack') {
        let plek = 0;
        try { plek = Number(window.sessionStorage.getItem(PLEK)) || 0; } catch (e) { /* begin */ }
        if (plek > 0) el.addEventListener('loadedmetadata', () => { try { el.currentTime = plek % (el.duration || 1e9); } catch (e) { /* begin */ } }, { once: true });
      }
    } catch (e) { n = null; }
    nummers.set(naam, n);
    return n;
  }
  // iPhone: een <audio> mag pas uit zichzelf spelen als hij een keer bij een tik
  // is gestart. Bij elke tik (tot het gelukt is) alle nummers even starten; het
  // volume staat op 0, dus je hoort niets. Wat niet gewenst is, gaat meteen weer uit.
  // De nummers die in dit level kunnen klinken (soundtrack, rust, strijd, of hun vervanger).
  function inGebruik() {
    return ['soundtrack', 'rust', 'strijd'].map(eigen);
  }
  function eigen(rol) {
    const l = (muziekData().levels || {})[String(levelId)];
    return (l && l[rol]) || rol;
  }
  function ontgrendelMuziek() {
    if (!ctx) return;
    for (const naam of inGebruik()) {
      const n = nummer(naam);
      if (!n || n.ontgrendeld) continue;
      try {
        const p = n.el.play();
        const na = () => { n.ontgrendeld = true; if (huidig !== naam) n.el.pause(); };
        if (p && p.then) p.then(na).catch(() => { /* volgende tik opnieuw */ });
        else na();
      } catch (e) { /* volgende tik opnieuw */ }
    }
  }
  // Een vechtgeluid (ook buiten beeld of met effecten uit) telt als gevecht.
  function klap() {
    const nu = performance.now();
    laatsteKlap = nu;
    klappen.push(nu);
    if (klappen.length > 30) klappen.shift();
  }
  // Welk nummer moet er nu klinken? Elke 0,4 s gekeken.
  function kiesMuziek() {
    if (!ctx || !muziekBus) return;
    bewaarPlek();
    const m = muziekData();
    let wil = muziekWens ? muziekWens() : 'soundtrack';
    const nu = performance.now();
    if (wil === 'spel') {
      const s = m.strijd || {};
      const binnen = (s.binnen || 4) * 1000;
      let n = 0;
      for (const t of klappen) if (nu - t <= binnen) n++;
      if (n >= (s.klappen || 3)) inStrijd = true;
      else if (inStrijd && nu - laatsteKlap > (s.uit || 12) * 1000) inStrijd = false;
      wil = inStrijd ? 'strijd' : 'rust';
    } else inStrijd = false;
    if (wil) wil = eigen(wil);
    // Intro (0.144.4): de soundtrack zachter onder de film (verteller blijft verstaanbaar).
    let factor = 1;
    // 0.144.5: tijdens de oorlogsbeelden van de film de strijdmuziek, daarna weer de soundtrack.
    if (wil === 'intro' || wil === 'introStrijd') {
      factor = m.introVolume === undefined ? 0.5 : m.introVolume;
      wil = wil === 'intro' ? 'soundtrack' : 'strijd';
    }
    // 0.147.2: iOS zet de audio soms op 'interrupted' als de film met geluid start; dan opnieuw proberen.
    if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {});
    if (!stand.muziek || document.hidden || ctx.state !== 'running') wil = null;
    const sleutel = wil + '|' + factor;
    if (sleutel === huidigSleutel) return;
    huidigSleutel = sleutel;
    huidig = wil;
    const inF = (m.inFade || 2.5) / 3;
    const uitF = m.uitFade || 4;
    for (const naam of new Set([...inGebruik(), ...nummers.keys()])) {
      const n = nummer(naam);
      if (!n) continue;
      clearTimeout(n.stopKlok);
      if (naam === wil) {
        // Het gevecht begint opnieuw na een flinke pauze; de rust gaat verder waar hij was.
        if (naam === eigen('strijd') && n.el.paused && nu - n.gestopt > 20000) { try { n.el.currentTime = 0; } catch (e) { /* begin */ } }
        try { const p = n.el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* stil */ }
        n.v.gain.setTargetAtTime((n.def.volume === undefined ? 0.6 : n.def.volume) * factor, ctx.currentTime, inF);
      } else if (!n.el.paused) {
        n.v.gain.setTargetAtTime(0, ctx.currentTime, uitF / 4);
        n.stopKlok = setTimeout(() => { if (huidig !== naam) { n.el.pause(); n.gestopt = performance.now(); } }, uitF * 1000 + 300);
      }
    }
  }

  // Hoe hard klinken geluiden uit de wereld bij deze zoom? Helemaal uitgezoomd
  // niets, vanaf zoom.vol (data/geluiden.json) alles. Daartussen loopt het op.
  function zoomSterkte(zoom) {
    if (zoom === undefined || !lijst) return 1;
    const z = lijst.zoom || { stil: 0.6, vol: 1.6 };
    return Math.max(0, Math.min(1, (zoom - z.stil) / (z.vol - z.stil)));
  }

  // 0.149.0: weer (wind, regen; "weer": true) blijft altijd klinken, ook helemaal uitgezoomd.
  function omgevingSterkte(g, zoom) { return g.weer ? 1 : zoomSterkte(zoom); }

  // Hoe hard klinkt iets op deze plek? Alleen wat je op je scherm ziet, klinkt.
  // Knoppen en meldingen (zonder plek) klinken altijd.
  function sterkteOp(x, y) {
    if (!plek || x === undefined) return 1;
    const p = plek(x, y);
    if (!p) return 1;
    // Net buiten beeld loopt het geleidelijk af tot stil (geen harde grens).
    const rand = 80;   // pixels
    const dx = p.sx < 0 ? -p.sx : p.sx > p.b ? p.sx - p.b : 0;
    const dy = p.sy < 0 ? -p.sy : p.sy > p.h ? p.sy - p.h : 0;
    const buiten = Math.max(0, 1 - Math.hypot(dx, dy) / rand);
    return buiten * zoomSterkte(p.zoom);
  }

  // Wat er nu klinkt: { prio, gevecht, bron, v, eind }. Hooguit maxTegelijk
  // tegelijk (3); vechtgeluiden mogen erbij tot maxGevecht. Is het vol, dan
  // verdringt een belangrijker geluid het minst belangrijke dat nu klinkt.
  const klinkt = new Set();
  let gestart = 0;     // voor tests: hoeveel geluiden er echt begonnen
  let maxKlonk = 0;    // voor tests: het hoogste aantal tegelijk
  function ruimOp(nu) {
    for (const k of klinkt) if (k.eind <= nu) klinkt.delete(k);
  }
  function stopZacht(k) {
    klinkt.delete(k);
    try {
      k.v.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      k.bron.stop(ctx.currentTime + 0.6);
    } catch (e) { /* al gestopt */ }
  }
  function zwaksteVan(alleenGewoon) {
    let z = null;
    for (const k of klinkt) {
      if (alleenGewoon && k.gevecht) continue;
      if (!z || k.prio < z.prio || (k.prio === z.prio && k.start < z.start)) z = k;
    }
    return z;
  }
  // Gewone geluiden: hooguit maxTegelijk (3) onder elkaar. Vechtgeluiden mogen
  // erbij, maar alles samen nooit meer dan maxGevecht (6).
  function maakRuimte(prio, gevecht) {
    const max = lijst.maxTegelijk || 3;
    const maxG = Math.max(max, lijst.maxGevecht || max);
    const gewoon = () => { let n = 0; for (const k of klinkt) if (!k.gevecht) n++; return n; };
    if (!gevecht && gewoon() >= max) {
      const z = zwaksteVan(true);
      if (!z || z.prio >= prio) return false;
      stopZacht(z);
    }
    if (klinkt.size >= maxG) {
      const z = zwaksteVan(false);
      if (!z || z.prio >= prio) return false;
      stopZacht(z);
    }
    return klinkt.size < maxG && (gevecht || gewoon() < max);
  }

  function speel(naam, opt = {}) {
    if (lijst && lijst.geluiden[naam] && lijst.geluiden[naam].gevecht) klap();
    if (!ctx || !stand.aan || !lijst || ctx.state !== 'running') return;
    // 0.149.0: weer en omgeving (opt.omgeving: donder, kerkklok) zwijgen op het beginscherm en de wachtschermen.
    if (opt.omgeving && stil && stil()) return;
    const g = lijst.geluiden[naam];
    if (!g || !g.bestanden.length) return;
    const nu = performance.now();
    if (nu - (laatst.get(naam) || -1e9) < (g.tussen || 0)) return;
    const sterkte = sterkteOp(opt.x, opt.y) * (opt.volume === undefined ? 1 : opt.volume);
    if (sterkte < 0.04) return;
    const bestand = g.bestanden[Math.floor(Math.random() * g.bestanden.length)];
    const buf = buffers.get(bestand);
    if (!buf || buf instanceof Promise) { if (!buffers.has(bestand)) buffer(bestand); return; }
    const prio = g.prio || 1;
    ruimOp(nu);
    if (!maakRuimte(prio, !!g.gevecht)) return;
    laatst.set(naam, nu);
    try {
      const bron = ctx.createBufferSource();
      bron.buffer = buf;
      // Een beetje hoger of lager, zodat hetzelfde geluid niet als een machine klinkt.
      const t = lijst.toonhoogte || 0;
      const snel = 1 + (Math.random() * 2 - 1) * t;
      bron.playbackRate.value = snel;
      const v = ctx.createGain();
      v.gain.value = (g.volume === undefined ? 1 : g.volume) * sterkte;
      bron.connect(v);
      v.connect(effecten);
      const wacht = Math.max(0, (opt.wacht || 0) / 1000);
      const basis = (g.volume === undefined ? 1 : g.volume) * (opt.volume === undefined ? 1 : opt.volume);
      // opt.duur (0.133.0): alleen een stukje van een lang geluid (de wind), met een korte uitloop.
      const lengte = opt.duur ? Math.min(buf.duration, opt.duur / 1000) : buf.duration;
      const k = { naam, omgeving: !!opt.omgeving, prio, gevecht: !!g.gevecht, bron, v, basis, x: opt.x, y: opt.y, start: nu, eind: nu + (wacht + lengte / snel) * 1000 };
      klinkt.add(k);
      gestart++;
      maxKlonk = Math.max(maxKlonk, klinkt.size);
      spelend++;
      bron.onended = () => { spelend--; klinkt.delete(k); v.disconnect(); };
      if (opt.duur) {
        const t0 = ctx.currentTime + wacht;
        v.gain.setValueAtTime(v.gain.value, t0 + Math.max(0, lengte / snel - 0.4));
        v.gain.linearRampToValueAtTime(0.0001, t0 + lengte / snel);
        bron.start(t0, 0, lengte);
      } else bron.start(ctx.currentTime + wacht);
    } catch (e) { /* een geluid minder */ }
  }

  // Wat al klinkt, volgt de camera: zoom je uit of schuif je weg, dan wordt
  // het geleidelijk zachter (en weer harder als je terugkomt).
  function volgCamera() {
    if (!ctx) return;
    for (const k of klinkt) {
      if (k.x === undefined) continue;
      try { k.v.gain.setTargetAtTime(k.basis * sterkteOp(k.x, k.y), ctx.currentTime, 0.1); } catch (e) { /* weg */ }
    }
  }

  // Het omgevingsgeluid volgt de zoom: uitgezoomd stil, ingezoomd vol.
  function zoomOmgeving() {
    // Ga je naar het menu terwijl het nog dondert, dan sterft dat zacht weg.
    if (ctx && stil && stil()) for (const k of klinkt) if (k.omgeving) stopZacht(k);
    if (!lus || !plek || !lijst) return;
    const p = plek(0, 0);
    if (!p) return;
    const g = lijst.geluiden[lus.naam] || {};
    // Op het startscherm en de levelkaart geen omgevingsgeluid.
    const doel = stil && stil() ? 0 : (g.volume === undefined ? 0.3 : g.volume) * omgevingSterkte(g, p.zoom);
    try { lus.v.gain.setTargetAtTime(doel, ctx.currentTime, 0.25); } catch (e) { /* weg */ }
  }

  // Omgevingsgeluid: een lus die blijft doorklinken (wind, bos, moeras). Zacht in en uit.
  function stopLus(over = 1.5) {
    if (!lus) return;
    const oud = lus;
    lus = null;
    try {
      oud.v.gain.setTargetAtTime(0, ctx.currentTime, over / 3);
      setTimeout(() => { try { oud.bron.stop(); oud.v.disconnect(); } catch (e) { /* al weg */ } }, over * 1000 + 200);
    } catch (e) { /* al weg */ }
  }
  function startLus() {
    if (!ctx || !lijst) return;
    const naam = wens && wens.naam;
    if (lus && lus.naam === naam) return;
    stopLus();
    const g = naam && lijst.geluiden[naam];
    if (!g || !g.bestanden.length) return;
    const bestand = g.bestanden[0];
    const buf = buffers.get(bestand);
    if (!buf || buf instanceof Promise) { buffer(bestand).then(() => startLus()); return; }
    try {
      const bron = ctx.createBufferSource();
      bron.buffer = buf;
      bron.loop = true;
      const v = ctx.createGain();
      v.gain.value = 0;
      v.gain.setTargetAtTime(stil && stil() ? 0 : (g.volume === undefined ? 0.3 : g.volume) * (plek && plek(0, 0) ? omgevingSterkte(g, plek(0, 0).zoom) : 1), ctx.currentTime, 0.8);
      bron.connect(v);
      v.connect(hoofd);
      bron.start();
      lus = { naam, bron, v };
    } catch (e) { /* geen omgeving */ }
  }
  function omgeving(naam) {
    wens = naam ? { naam } : null;
    startLus();
  }
  // Het landschap van dit level (data/geluiden.json, omgeving en afEnToe).
  function zetLandschap(sleutel) {
    laadLijst().then((d) => {
      if (!d) return;
      omgeving((d.omgeving || {})[sleutel] || (d.omgeving || {}).vrij || null);
      const a = (d.afEnToe || {})[sleutel];
      afEnToe(a ? a[0] : null, a ? a[1] : 0);
    });
  }
  // Af en toe een geluid, zoals een kerkklok in de verte. elke = gemiddeld zoveel seconden.
  function afEnToe(naam, elke) {
    klokken.length = 0;
    if (naam) klokken.push({ naam, elke, volgende: elke * (0.3 + Math.random() * 0.7) });
  }
  function tik() {
    for (const k of klokken) {
      if (--k.volgende > 0) continue;
      k.volgende = k.elke * (0.6 + Math.random() * 0.8);
      speel(k.naam, { volume: 0.7, omgeving: true });
    }
  }

  // Overal: de eerste aanraking zet het geluid aan, en elke knop tikt.
  function koppel() {
    laadLijst();
    // 0.145.2: na het herladen (level kiezen) meteen weer opstarten als het geluid al aan was, zodat de
    // soundtrack doorloopt op het verhaalbeeld. Lukt dat zonder tik niet (iPhone), dan bij de eerste tik.
    let wasAan = false;
    try { wasAan = window.sessionStorage.getItem('aldervale.geluidAan') === '1'; } catch (e) { /* nee */ }
    // 0.224.0: een tik op "Tap to begin" vóór dit moment (opstart.js) telt alsnog.
    if (wasAan || window.__opstartGetikt) setTimeout(ontgrendel, 0);
    const eerste = () => ontgrendel();
    window.addEventListener('pointerdown', eerste, { capture: true, passive: true });
    window.addEventListener('touchend', eerste, { capture: true, passive: true });
    window.addEventListener('keydown', eerste, { capture: true, passive: true });
    document.addEventListener('click', (e) => {
      const knop = e.target && e.target.closest && e.target.closest('button');
      if (!knop || knop.disabled || knop.dataset.stil !== undefined) return;
      // Sluit- en terugknoppen klinken anders dan gewone knoppen.
      const terug = /sluit|terug|verder$|close/i.test(knop.id || '') || /^(close|back|resume)$/i.test((knop.textContent || '').trim());
      speel(terug ? 'ui_back' : 'ui_click');
    }, true);
    // Het menu achter het tandwiel: geluid aan of uit en het volume.
    const knop = document.getElementById('knop-geluid');
    const schuif = document.getElementById('geluid-volume');
    const toon = () => {
      if (knop) knop.textContent = stand.aan ? 'Sound: on' : 'Sound: off';
      if (schuif) { schuif.value = Math.round(stand.volume * 100); schuif.disabled = !stand.aan; }
    };
    if (knop) knop.addEventListener('click', () => { stand.aan = !stand.aan; bewaar(); zetVolume(); toon(); if (stand.aan) speel('ui_confirm'); });
    if (schuif) {
      schuif.addEventListener('input', () => { stand.volume = Number(schuif.value) / 100; bewaar(); zetVolume(); });
      schuif.addEventListener('change', () => speel('ui_confirm'));
    }
    // Muziek: eigen knop en schuif.
    const mKnop = document.getElementById('knop-muziek');
    const mSchuif = document.getElementById('muziek-volume');
    const toonM = () => {
      if (mKnop) mKnop.textContent = stand.muziek ? 'Music: on' : 'Music: off';
      if (mSchuif) { mSchuif.value = Math.round(stand.muziekVolume * 100); mSchuif.disabled = !stand.muziek; }
    };
    if (mKnop) mKnop.addEventListener('click', () => { stand.muziek = !stand.muziek; bewaar(); zetVolume(); toonM(); kiesMuziek(); speel('ui_confirm'); });
    if (mSchuif) mSchuif.addEventListener('input', () => { stand.muziekVolume = Number(mSchuif.value) / 100; bewaar(); zetVolume(); });
    toon();
    toonM();
    // Komt de app terug uit de achtergrond, dan staat de audio soms stil.
    // In de achtergrond is het stil (ook het omgevingsgeluid).
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) { bewaarPlek(); ctx.suspend().catch(() => {}); kiesMuziek(); }
      else if (ctx.state === 'suspended') ctx.resume().then(kiesMuziek).catch(() => {});
    });
  }

  return {
    koppel,
    speel,
    ontgrendel,
    // main.js vertelt hoe een tegel op het scherm uitkomt.
    zetPlek(f) { plek = f; },
    zetStil(f) { stil = f; zoomOmgeving(); },
    // main.js: () => 'soundtrack' (beginscherm, kaart, verhaalbeeld), 'spel' (rust of strijd) of null (stil).
    bewaarPlek,
    zetMuziek(f) { muziekWens = f; },
    zetLevel(id) { levelId = id; },
    introStrijd: () => Object.assign({ van: 12.5, tot: 35 }, (muziekData().introStrijd) || {}),
    muziekAan: () => stand.muziek,
    zetMuziekAan(a) { stand.muziek = !!a; bewaar(); zetVolume(); kiesMuziek(); },
    nulMeting() { maxKlonk = 0; gestart = 0; },
    omgeving,
    afEnToe,
    zetLandschap,
    aan: () => stand.aan,
    volume: () => stand.volume,
    zetAan(a) { stand.aan = !!a; bewaar(); zetVolume(); },
    zetVolumeNiveau(v) { stand.volume = Math.max(0, Math.min(1, v)); bewaar(); zetVolume(); },
    // Voor tests
    stand: () => ({ klinktNu: [...klinkt].map((k) => k.naam), omgeving: lus ? lus.naam : null, gehoord: [...laatst.keys()], ctx: ctx ? ctx.state : 'geen', geladen: [...buffers.values()].filter((b) => b && !(b instanceof Promise)).length, spelend, klinkt: klinkt.size, volumes: [...klinkt].map((k) => Math.round(k.v.gain.value * 100) / 100), gestart, maxKlonk, zoom: plek && plek(0, 0) ? zoomSterkte(plek(0, 0).zoom) : null, lusVolume: lus ? lus.v.gain.value : null, aan: stand.aan, volume: stand.volume, muziek: huidig === undefined ? null : huidig, inStrijd, muziekAan: stand.muziek, nummers: [...nummers.values()].filter(Boolean).map((n) => ({ naam: n.naam, speelt: !n.el.paused, volume: Math.round(n.v.gain.value * 100) / 100, tijd: Math.round(n.el.currentTime) })) }),
  };
}

export const geluid = maakGeluid();
