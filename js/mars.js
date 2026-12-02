// MARS: level 10 (Mournkeep), "De Laatste Mars" (ontwerp van 2 december 2026, claude/level10-ontwerp.md).
//
// Je bouwt geen basis. Je begint met een leger en drie helden en neemt de Rouwburcht in drie bedrijven:
//   1. Buitenring: het kasteel slaapt. Rood ziet alleen wat vlak bij hem staat (strijd.zetSlaap).
//      Komt een van jouw mannen te dicht bij, of raakt er iemand van rood gewond, dan luiden de klokken: alarm.
//   2. Middenring: na het alarm komen de heren die je eerder versloeg je te hulp (golven met na: 'alarm').
//   3. Binnenburcht: wie de middenring bereikt, krijgt de laatste versterking (na: 'midden').
// Het doel blijft Wessel bevrijden bij de Raaftoren (js/bevrijding.js).
//
// In data/campagne.json bij het level:
//   mars: { verzamel: [x, y] (deel van de kaart), leger: { soort: aantal }, helden: [sleutels],
//           alarm: { zicht, afstand, uiterlijk (seconden), teksten: { alarm, ottger } },
//           golven: [ { na: 'alarm' | 'buiten' | 'midden', wacht, naam, portret, tekst, melding, rand: [x, y], leger: { soort: aantal } } ] }
//   buiten = een man van jou is door de buitenste ring, midden = door de middelste ring.
// De stand staat in localStorage, zodat herladen verder gaat. Start over begint alles opnieuw (wis).

const SLEUTEL = 'burcht-banier.mars.';

export function maakMars({ missie, kaart, strijd, leger, wegvinder, toonVerhaal, toonMelding, kijkNaar, geluid, ringen = [] }) {
  const m = missie.mars || {};
  const A = m.alarm || {};
  const golven = Array.isArray(m.golven) ? m.golven : [];
  const geheugen = SLEUTEL + missie.id;
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const rood = kaart.start[1];
  const maten = ringen.map((r) => r.maat).sort((a, b) => b - a);   // van buiten naar binnen
  const nieuw = () => ({ gestart: false, alarm: false, tijd: 0, alarmTijd: -1, buiten: -1, midden: -1, gekomen: golven.map(() => 0) });
  let s = { ...nieuw(), ...(lees() || {}) };
  if (!Array.isArray(s.gekomen) || s.gekomen.length !== golven.length) s.gekomen = golven.map(() => 0);
  let loopt = false;
  let kijk = 0;
  let batch = 0;

  function lees() { try { return JSON.parse(localStorage.getItem(geheugen) || 'null'); } catch (e) { return null; } }
  function bewaar() { try { localStorage.setItem(geheugen, JSON.stringify(s)); } catch (e) { /* niet erg */ } }

  const vak = ([fx, fy]) => Math.round(fy * (H - 1)) * B + Math.round(fx * (B - 1));
  const afstandRood = (e) => Math.max(Math.abs(Math.floor(e.x) - rood.x), Math.abs(Math.floor(e.y) - rood.y));
  const verzamel = () => {
    const v = vak(m.verzamel || [0.3, 0.7]);
    return { x: v % B, y: Math.floor(v / B) };
  };

  // Een man loopt naar de verzamelplek (of zo dicht mogelijk erbij). leger.wandel telt niet als bevel van jou.
  function naarVerzamel(e, doel) {
    for (let r = 0; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (leger.wandel && leger.wandel(e, doel.x + dx, doel.y + dy)) return true;
        }
      }
    }
    return false;
  }

  // Het startleger staat al klaar op de verzamelplek, met de helden voorop.
  function zetStartLeger() {
    const g = verzamel();
    const plek = g.y * B + g.x;
    for (const sleutel of m.helden || []) leger.geef(sleutel, plek, 12);
    for (const [sleutel, aantal] of Object.entries(m.leger || {})) {
      for (let i = 0; i < aantal; i++) if (!leger.geef(sleutel, plek, 22)) break;
    }
    if (leger.vergeetHeld) leger.vergeetHeld();   // drie helden tegelijk: wie valt, komt niet terug (er is geen heldenzaal)
  }

  function slaAlarm(waarom) {
    if (s.alarm) return;
    s.alarm = true;
    s.alarmTijd = s.tijd;
    strijd.zetSlaap(0);
    strijd.alarmAlles(45);
    if (geluid) { geluid.speel('church_bell'); geluid.speel('horn_attack', { wacht: 900 }); }
    toonMelding((A.teksten && A.teksten.alarm) || 'The bells of Mournkeep are ringing! The whole keep is awake.');
    if (A.teksten && A.teksten.ottger) toonVerhaal({ naam: missie.heer, portret: 'ottger_boos', tekst: A.teksten.ottger });
    bewaar();
    return waarom;
  }

  function kijkAlarm() {
    if (s.alarm) return;
    if (A.uiterlijk && s.tijd >= A.uiterlijk) { slaAlarm('tijd'); return; }
    const afstand = A.afstand || 2.5;
    const mijn = leger.lijst.filter((e) => !e.dood);
    for (const r of strijd.alleVijanden()) {
      if (r.dood || r.onzichtbaar || r.reserveWacht) continue;
      if (r.leven < r.levenMax) { slaAlarm('gewond'); return; }
      for (const e of mijn) {
        if (Math.abs(e.x - r.x) > afstand || Math.abs(e.y - r.y) > afstand) continue;
        if (Math.hypot(e.x - r.x, e.y - r.y) <= afstand && !!e.opMuur === !!r.opMuur) { slaAlarm('gezien'); return; }
      }
    }
  }

  // Hoe ver je bent: buiten = een man van jou staat binnen de buitenste ring, midden = binnen de middelste.
  function kijkVoortgang() {
    if (maten.length < 2) return;
    let dichtst = Infinity;
    for (const e of leger.lijst) if (!e.dood) dichtst = Math.min(dichtst, afstandRood(e));
    if (s.buiten < 0 && dichtst < maten[0]) s.buiten = s.tijd;
    if (s.midden < 0 && dichtst < maten[1]) s.midden = s.tijd;
  }

  const golfStart = (g) => {
    const t = g.na === 'midden' ? s.midden : g.na === 'buiten' ? s.buiten : s.alarmTijd;
    return t < 0 ? Infinity : t + (g.wacht || 0);
  };
  const totaal = (g) => Object.values(g.leger || {}).reduce((a, b) => a + b, 0);

  // Een golf komt in groepjes binnen aan de rand van de kaart en loopt naar de verzamelplek.
  function golfStap(dt) {
    batch -= dt;
    if (batch > 0) return;
    batch = 1.2;
    golven.forEach((g, i) => {
      if (s.tijd < golfStart(g) || s.gekomen[i] >= totaal(g)) return;
      if (s.gekomen[i] === 0) {
        if (g.tekst) toonVerhaal({ naam: g.naam, portret: g.portret, tekst: g.tekst });
        toonMelding(g.melding || `${g.naam} has come to help you!`);
        if (geluid) geluid.speel('horn_attack');
      }
      const lijst = [];
      for (const [sleutel, aantal] of Object.entries(g.leger || {})) for (let k = 0; k < aantal; k++) lijst.push(sleutel);
      const rand = vak(g.rand || [0.02, 0.9]);
      const doel = verzamel();
      let gelukt = 0;
      for (let k = s.gekomen[i]; k < lijst.length && gelukt < 6; k++) {
        const e = leger.geef(lijst[k], rand, 16);
        s.gekomen[i]++;
        if (!e) continue;
        gelukt++;
        naarVerzamel(e, doel);
      }
      bewaar();
    });
  }

  return {
    start() {
      loopt = true;
      if (!s.gestart) {
        s.gestart = true;
        zetStartLeger();
        const g = verzamel();
        if (kijkNaar) kijkNaar(g.x, g.y);
        bewaar();
      }
      strijd.zetSlaap(s.alarm ? 0 : A.zicht || 3);
    },
    stap(dt) {
      if (!loopt || strijd.uitslag()) return;
      s.tijd += dt;
      golfStap(dt);
      kijk += dt;
      if (kijk < 0.5) return;
      kijk = 0;
      kijkAlarm();
      kijkVoortgang();
    },
    wis() {
      s = nieuw();
      bewaar();
      strijd.zetSlaap(A.zicht || 3);
      if (loopt) { loopt = false; this.start(); }
    },
    // Voor de tests
    stand: () => ({ ...s, slaapt: strijd.slaapt() }),
    slaAlarm,
  };
}
