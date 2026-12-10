// NETWERK (0.182.0): twee telefoons spelen hetzelfde potje. Alleen bevelen gaan over het net.
//
// Twee lagen in dit bestand:
//
// 1. maakKanaal: een kamer op Supabase Realtime (Broadcast). Zonder bibliotheek: het Phoenix-protocol
//    over een gewone WebSocket. Berichten die de ene telefoon in de kamer zet, krijgt de andere.
//    Supabase doet hier niets met de inhoud: er is geen tabel, geen opslag en geen inlog nodig.
//
// 2. maakOnline: lockstep bovenop zo'n kanaal. Zie het plan: plan-live-1v1-coop.md.
//    - Elke telefoon rekent elke stap zelf. Een stap mag pas als van BEIDE spelers het "beurtbericht"
//      voor die stap er is. Een beurtbericht is de lijst bevelen van een speler voor een stap (vaak leeg).
//    - Een bevel van jou gaat in het beurtbericht voor stap nu + vertraging, zodat de ander het op tijd heeft.
//    - Ontbreekt het bericht van de ander, dan wacht het spel (opWachten) en vragen we het opnieuw.
//    - Om de zoveel stappen sturen we een vingerafdruk van de stand. Klopt die niet, dan melden we een
//      desync en stoppen. Dat is beter dan stil doorspelen in twee verschillende potjes.
//
// Rollen: 'host' is eigenaar 1 (jouw kant van de kaart), 'gast' is eigenaar 3 (de bondgenoot).

const KAMER_TEKENS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // geen I, O, 0 en 1: te veel verwarring in WhatsApp

export function maakKamerCode(lengte = 5) {
  const b = new Uint32Array(lengte);
  (globalThis.crypto || window.crypto).getRandomValues(b);
  let uit = '';
  for (let i = 0; i < lengte; i++) uit += KAMER_TEKENS[b[i] % KAMER_TEKENS.length];
  return uit;
}

export const kamerCodeOk = (c) => typeof c === 'string' && c.length === 5 && [...c].every((x) => KAMER_TEKENS.includes(x));

// --- 1. Het kanaal ---------------------------------------------------------------------------------
//
// url: bijvoorbeeld https://<project>.supabase.co (of ws://localhost:8199 voor de testserver)
// sleutel: de publishable (anon) key van het project; die mag in de app staan.
// Geeft { zend(event, payload), sluit(), status() } terug. opBericht(event, payload) voor alles wat de ander stuurt.
export function maakKanaal({ url, sleutel, kamer, opBericht, opStatus = () => {}, WS = globalThis.WebSocket, hartslagMs = 25000 }) {
  const wsUrl = `${url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(sleutel)}&vsn=1.0.0`;
  const topic = `realtime:aldervale-${kamer}`;
  let ws = null;
  let ref = 0;
  let toestand = 'sluit';      // 'sluit' | 'verbinden' | 'open' (joined)
  let gesloten = false;
  let hart = null;
  let poging = 0;
  const wacht = [];            // berichten die wachten tot het kanaal open is

  const stuurRuw = (obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };
  const zet = (t) => { if (t !== toestand) { toestand = t; opStatus(t); } };

  function verbind() {
    if (gesloten) return;
    zet('verbinden');
    ws = new WS(wsUrl);
    ws.onopen = () => {
      stuurRuw({ topic, event: 'phx_join', ref: String(++ref), join_ref: '1', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: sleutel } });
      hart = setInterval(() => stuurRuw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), hartslagMs);
    };
    ws.onmessage = (m) => {
      let b; try { b = JSON.parse(m.data); } catch (e) { return; }
      if (b.event === 'phx_reply' && b.topic === topic && b.payload && b.payload.status === 'ok' && toestand !== 'open') {
        zet('open'); poging = 0;
        while (wacht.length) stuurRuw(wacht.shift());
      } else if (b.event === 'phx_reply' && b.topic === topic && b.payload && b.payload.status === 'error') {
        zet('fout');
      } else if (b.event === 'broadcast' && b.topic === topic && b.payload && b.payload.event) {
        opBericht(b.payload.event, b.payload.payload);
      }
    };
    const weg = () => {
      clearInterval(hart);
      if (gesloten) return;
      if (toestand !== 'fout') zet('sluit');
      setTimeout(verbind, Math.min(8000, 400 * 2 ** Math.min(poging++, 5)));   // opnieuw proberen, steeds iets langer wachten
    };
    ws.onclose = weg;
    ws.onerror = () => {};
  }
  verbind();

  return {
    zend(event, payload) {
      const m = { topic, event: 'broadcast', ref: String(++ref), payload: { type: 'broadcast', event, payload } };
      if (toestand === 'open') stuurRuw(m); else wacht.push(m);
    },
    sluit() { gesloten = true; clearInterval(hart); if (ws) try { ws.close(); } catch (e) { /* al dicht */ } },
    status: () => toestand,
  };
}

// --- 2. Lockstep ------------------------------------------------------------------------------------
//
// opties:
//   kanaal      uit maakKanaal (of een ander object met zend en een opBericht-koppeling: zie koppel)
//   rol         'host' of 'gast'
//   vertraging  hoeveel stappen een bevel later ingaat (bij 10 stappen per seconde: 3 = 0,3 s)
//   hashElke    om de zoveel stappen de vingerafdruk vergelijken (100 = 10 s)
//   hash        () => tekst: vingerafdruk van de stand
//   opWachten(bool)  we wachten op de ander (of niet meer)
//   opDesync(stap, mijn, zijn)
//   versie      versie van het spel; verschilt die van de ander, dan opVersie(zijnVersie) en geen potje
//   opKlaar()   de ander is er en het potje mag beginnen
// 0.186.0, doorspelen na wegvallen:
//   soloNa      zo lang (ms) wachten op de ander; daarna rekent deze telefoon alleen verder (zijn beurten zijn leeg)
//   opSolo(aan) de ander is weg (aan) of weer helemaal terug (uit)
//   opTerug()   de ander meldt zich opnieuw terwijl het potje loopt: main.js stuurt het logboek (stuurInhaal)
//   opInhalen(stap, log)  deze telefoon komt terug in een lopend potje: main.js speelt het logboek na tot stap en roept hervat(stap)
// 0.187.0, wachtruimte:
//   wachtOpStart  het potje begint pas als de host begin() roept (Start game); de gast hoort dat via 'begin' of de groet
//   opAnder(extra) de ander is er (of zijn extra veranderde); geeft main.js false terug, dan begint deze telefoon nu niet
//   opHerlaad() deze telefoon liep achter terwijl de ander alleen verder ging: opnieuw laden en inhalen
export function maakOnline({ kanaal, rol, versie = '', opVersie = () => {}, vertraging = 3, hashElke = 100, hash = () => '', opWachten = () => {}, opDesync = () => {}, opKlaar = () => {}, nu = () => Date.now(), gastEigenaar = 3, extra = null,
  soloNa = 15000, huidigeStap = () => 0, wachtOpStart = false, opAnder = () => {}, opSolo = () => {}, opTerug = () => {}, opInhalen = () => {}, opHerlaad = () => {} }) {
  // extra: iets kleins dat met de groet meegaat (stijl: legerkleur en banier); de ander krijgt het in opKlaar(extra).
  let zijnExtra = null;
  // E2: in een duel is de gast eigenaar 2 (de kant van rood), in samen Endless eigenaar 3 (de bondgenoot).
  const ik = rol === 'host' ? 1 : gastEigenaar;
  const hij = rol === 'host' ? gastEigenaar : 1;
  const beurten = new Map();      // stap -> { 1: [...], 3: [...] }
  const verstuurd = new Map();    // stap -> mijn bevelen (voor opnieuw sturen)
  const hashes = new Map();       // stap -> { ik, hij }
  let open = vertraging;          // het eerstvolgende beurtbericht van mij dat nog niet is verstuurd
  let wachtend = [];              // mijn bevelen die in dat beurtbericht komen
  let anderKlaar = false;
  let gestart = false;
  let klaar = false;
  let kapot = false;
  let wacht = false;
  let wachtSinds = 0;
  let laatstGevraagd = 0;
  let laatsteBericht = nu();
  // 0.187.0: wachtruimte. Met wachtOpStart begint het potje pas als de host op Start game tikt (begin()).
  let begonnen = !wachtOpStart;
  let solo = false;               // de ander is weg: zijn beurten zijn leeg tot hij is ingehaald
  let pauze = false;              // de ander haalt in: niet verder rekenen tot hij er is
  let zijnBezig = -1;             // de ander zat al midden in een potje (stap): wij halen in
  const inhaal = { delen: [], tot: -1, n: 0 };

  // Elke telefoon (elke keer laden) heeft een eigen id. Wie al speelt, noemt in zijn groet met wie (kent) en op welke stap.
  const mijnId = Math.random().toString(36).slice(2, 10);
  let zijnId = null;
  const groetInhoud = () => ({ rol, versie, extra, id: mijnId, ...(begonnen ? { begon: true } : {}), ...(klaar ? { klaar: true, kent: zijnId, bezig: huidigeStap(), inhaal: pauze } : {}) });
  const beurt = (s) => { let b = beurten.get(s); if (!b) { b = {}; beurten.set(s, b); } return b; };

  function zendBeurt(s, bevelen) {
    verstuurd.set(s, bevelen);
    beurt(s)[ik] = bevelen;
    kanaal.zend('beurt', { s, van: ik, bevelen });
  }

  function opBericht(event, p) {
    laatsteBericht = nu();
    if (!p || kapot) return;
    if (event === 'hallo') {
      if (p.rol === rol) return;   // twee keer dezelfde rol: negeren
      // 0.186.0: de ander komt terug (nieuw geladen) terwijl ons potje al loopt: hij moet inhalen.
      if (klaar && p.id && zijnId && p.id !== zijnId && !p.klaar && p.versie === versie) {
        zijnId = p.id;
        const eerst = !pauze;
        pauze = true; solo = true;
        kanaal.zend('hallo', groetInhoud());
        if (eerst) opTerug();
        return;
      }
      if (klaar && pauze && p.id === zijnId) { kanaal.zend('hallo', groetInhoud()); return; }   // hij wacht nog op het logboek
      if (p.versie !== undefined && p.versie !== versie) { if (!kapot && gestart) kanaal.zend('hallo', groetInhoud()); kapot = true; opVersie(p.versie); return; }   // ook antwoorden, zodat de ander het verschil ook ziet   // twee verschillende spellen rekenen nooit gelijk
      const nieuwEr = !anderKlaar || (p.extra !== undefined && JSON.stringify(p.extra) !== JSON.stringify(zijnExtra));
      anderKlaar = true;
      if (p.extra !== undefined) zijnExtra = p.extra;
      if (p.begon && rol !== 'host') begonnen = true;
      if (p.id && !klaar) zijnId = p.id;   // voor het begin: de nieuwste telefoon van de ander (hij kan herladen, bv. voor het slagveld)
      if (nieuwEr && opAnder(zijnExtra) === false) return;   // main.js laadt opnieuw (ander slagveld): nu niet beginnen
      if (p.klaar && (p.kent !== mijnId || p.inhaal) && Number.isInteger(p.bezig) && !klaar) { zijnBezig = p.bezig; zijnId = p.id; }   // hij speelt al, met een eerdere versie van mij
      if (gestart) kanaal.zend('hallo', groetInhoud());   // bevestigen, zodat hij weet dat ik er ben (ook als ik zelf al klaar ben: zijn groet kan zoek zijn)
      controleerKlaar();
    } else if (event === 'beurt') {
      if (p.van !== hij || !Array.isArray(p.bevelen)) return;
      if (solo) { kanaal.zend('herlaad', { naar: hij }); return; }   // hij liep achter (telefoon sliep): opnieuw laden en inhalen
      if (beurt(p.s)[hij] === undefined) beurt(p.s)[hij] = p.bevelen;
    } else if (event === 'begin') {
      if (p.van === hij && rol !== 'host' && !begonnen) { begonnen = true; controleerKlaar(); }
    } else if (event === 'herlaad') {
      if (p.naar === ik && klaar && !kapot) { kapot = true; opHerlaad(); }
    } else if (event === 'inhaal') {
      if (klaar || p.van !== hij || !Array.isArray(p.log)) return;
      if (inhaal.tot !== p.tot) { inhaal.tot = p.tot; inhaal.n = p.n; inhaal.delen = []; }
      inhaal.delen[p.i] = p.log;
      if (inhaal.delen.filter(Boolean).length === inhaal.n) { const log = inhaal.delen.flat(); inhaal.delen = []; opInhalen(inhaal.tot, log); }
    } else if (event === 'ingehaald') {
      if (p.van !== hij || !pauze) return;
      const s0 = p.s;
      for (let s = s0; s < s0 + vertraging; s++) { const b = {}; b[1] = []; b[gastEigenaar] = []; beurten.set(s, b); verstuurd.set(s, []); }
      open = s0 + vertraging; wachtend = [];
      pauze = false; solo = false; wacht = false; opSolo(false);
    } else if (event === 'vraag') {
      const b = verstuurd.get(p.s);
      if (b) kanaal.zend('beurt', { s: p.s, van: ik, bevelen: b });
    } else if (event === 'hash') {
      if (p.van !== hij) return;
      const h = hashes.get(p.s) || {};
      h.hij = p.h; hashes.set(p.s, h);
      vergelijk(p.s);
    }
  }

  function controleerKlaar() {
    if (klaar || !anderKlaar || !gestart) return;
    if (zijnBezig >= 0) return;   // hij zit al in een potje: wachten op het logboek (inhaal), dan hervat()
    if (!begonnen) return;   // wachtruimte: de host heeft nog niet op Start game getikt
    klaar = true;
    // Voor de eerste stappen is er niets te bevelen: lege beurten, zodat de eerste stappen niet wachten.
    for (let s = 0; s < vertraging; s++) { zendBeurt(s, []); beurt(s)[hij] = beurt(s)[hij] || []; }
    opKlaar(zijnExtra);
  }

  function vergelijk(s) {
    const h = hashes.get(s);
    if (h && h.ik !== undefined && h.hij !== undefined) {
      if (h.ik !== h.hij) { kapot = true; opDesync(s, h.ik, h.hij); }
      hashes.delete(s);
    }
  }

  // Meld dat deze telefoon klaar staat. De groet wordt herhaald tot de ander antwoordt.
  let groetTimer = null;
  function start() {
    gestart = true;
    const groet = () => { if (klaar || kapot) { clearInterval(groetTimer); return; } kanaal.zend('hallo', groetInhoud()); };
    groet();
    groetTimer = setInterval(groet, 1000);
    controleerKlaar();
  }

  return {
    rol, eigenaar: ik, start, opBericht,
    isKlaar: () => klaar,
    isKapot: () => kapot,
    // Een bevel van mij: komt in het beurtbericht van stap (nu + vertraging).
    plak(bevel) { wachtend.push(bevel); },
    // Mag stap s worden uitgevoerd? Zo ja: de bevelen van beide spelers, in vaste volgorde (host eerst).
    // Dit is ook het moment om mijn beurtbericht voor s + vertraging te versturen.
    stap(s) {
      if (kapot || !klaar) return { ok: false, reden: kapot ? 'desync' : 'wachten op de ander' };
      if (pauze) return { ok: false, reden: 'de ander haalt in' };
      const b = beurt(s);
      if (b[hij] === undefined && !solo && wacht && nu() - wachtSinds > soloNa) { solo = true; opSolo(true); }
      if (b[hij] === undefined && solo) b[hij] = [];   // hij is weg: zijn rijk loopt door zonder bevelen
      if (b[ik] === undefined || b[hij] === undefined) {
        const t = nu();
        if (!wacht) { wacht = true; wachtSinds = t; opWachten(true); }
        if (b[hij] === undefined && t - laatstGevraagd > 700) { laatstGevraagd = t; kanaal.zend('vraag', { s }); }
        return { ok: false, reden: 'wachten op de ander' };
      }
      if (wacht) { wacht = false; opWachten(false); }
      // Mijn beurtbericht voor s + vertraging: wat er sinds het vorige is gekozen.
      if (open === s + vertraging) { zendBeurt(open, wachtend.map((x) => ({ ...x, eigenaar: ik }))); wachtend = []; open++; }
      const bevelen = [...(b[1] || []), ...(b[gastEigenaar] || [])];
      beurten.delete(s - 50);
      verstuurd.delete(s - 400);   // lang genoeg bewaard om nog opnieuw te kunnen sturen
      return { ok: true, bevelen };
    },
    // Na het uitvoeren van stap s: om de hashElke stappen mijn vingerafdruk delen en vergelijken.
    naStap(s) {
      if ((s + 1) % hashElke !== 0) return;
      const h = hash();
      const e = hashes.get(s) || {};
      e.ik = h; hashes.set(s, e);
      kanaal.zend('hash', { s, van: ik, h });
      vergelijk(s);
    },
    wachtTijd: () => (wacht ? nu() - wachtSinds : 0),
    isSolo: () => solo,
    anderEr: () => anderKlaar,
    isBegonnen: () => begonnen,
    // De host tikt op Start game: beide beginnen tegelijk (de gast hoort het via 'begin', en anders via de groet).
    begin() {
      if (rol !== 'host' || !anderKlaar || begonnen) return false;
      begonnen = true;
      for (let i = 0; i < 3; i++) setTimeout(() => kanaal.zend('begin', { van: ik }), i * 300);
      controleerKlaar();
      return true;
    },
    isPauze: () => pauze,
    haaltIn: () => zijnBezig >= 0 && !klaar,
    // De ander haalt in: het logboek van alles wat er tot nu toe is uitgevoerd, in stukken (een bericht mag niet te groot zijn).
    stuurInhaal(tot, log, perDeel = 80) {
      const delen = []; for (let i = 0; i < log.length; i += perDeel) delen.push(log.slice(i, i + perDeel));
      if (!delen.length) delen.push([]);
      delen.forEach((d, i) => kanaal.zend('inhaal', { van: ik, tot, n: delen.length, i, log: d }));
    },
    // Na het inhalen (wij kwamen terug): vanaf stap s weer samen, met lege beurten voor de eerste stappen.
    hervat(s) {
      klaar = true; zijnBezig = -1; anderKlaar = true;
      for (let t = s; t < s + vertraging; t++) { const b = {}; b[1] = []; b[gastEigenaar] = []; beurten.set(t, b); verstuurd.set(t, []); }
      open = s + vertraging; wachtend = [];
      clearInterval(groetTimer);
      kanaal.zend('ingehaald', { van: ik, s });
      opKlaar(zijnExtra);
    },
    laatsteBerichtMs: () => nu() - laatsteBericht,
    sluit() { clearInterval(groetTimer); },
  };
}
