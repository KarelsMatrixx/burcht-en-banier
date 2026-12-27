// LANDSCHAP: tekent de grond (gras, zand, water, aarde) als één doorlopend
// beeld in plaats van als losse ruitvormige tegels.
//
// Waarom: met losse tegels zie je overal de ruitranden, en meren en stranden
// zien eruit als trapjes. Hier wordt de grond per pixel berekend uit een
// vloeiend "veld" dat uit de kaart komt:
//   - de kust is een zachte, onregelmatige lijn (de tegelgrens wordt
//     verschoven met ruis, dus nooit meer een rechte rand);
//   - water wordt dieper naarmate het verder van de kust ligt, met schuim;
//   - waar gras aan water grenst, ligt vanzelf een smal strand;
//   - lichte en donkere graskleuren lopen vloeiend in elkaar;
//   - het land ligt hoger dan het water en het gras hoger dan het pad: langs de randen
//     staat een wal met schaduw (0.235.0, licht van linksboven zoals op de 3D-modellen);
//   - kleine details (pollen gras, bloemen, keien, riet) zijn 3D-plaatjes van tools/stijl3d. Ze komen
//     van een vast toevalsraster, zodat ze op elke plek hetzelfde blijven.
//
// Het spel verandert hierdoor niet: wat water, zand of land is staat nog
// steeds in kaart.grond. Dit is alleen het plaatje. Akkers blijven
// gewone tegels (die zijn bewust rechthoekig) en worden door de tekenlaag
// zelf getekend.
//
// De grond wordt in stukken van 256 bij 128 wereldpixels getekend, pas als
// ze in beeld komen, en daarna bewaard. In rustige momenten maakt het spel
// de stukken eromheen alvast klaar.

import { GROND } from './kaart.js';
import { HALVE_BREEDTE as HB, HALVE_HOOGTE as HH } from './iso.js';
import { stijlLos, aantalLos } from './stijl.js';

const R = 8;                 // roosterpunten per tegel in het veld
const CB = 256;              // breedte van een stuk in wereldpixels
const CH = 128;              // hoogte van een stuk
const S = 2;                 // pixels per wereldpixel (scherpte van de afgewerkte stukken)
const S_GROF = 0.5;          // snelle voorlopige versie, tot het scherpe stuk klaar is
const OVERZICHT = 0.4;       // 0.149.0: onder deze zoom zijn de voorlopige (lichte) stukken scherp genoeg
const BUDGET_MS = 14;        // zoveel tijd per beeld voor het verscherpen van stukken
const OVERLAP = 2;           // stukken overlappen, zodat er geen naden zijn
const MAX_STUKKEN = 56;      // zoveel stukken bewaren we (ca. 0,5 MB per stuk)
const MARGE_STUKKEN = 12;    // ver uitgezoomd: zoveel boven wat in beeld is (0.138.2)

// iPhone (0.138.2): een weggegooid doek houdt zijn geheugen vast tot de opruimer langskomt.
// Bij veel schuiven en uitzoomen liep het canvasgeheugen vol en kwamen er zwarte vlakken.
// Breedte en hoogte op 0 geeft het geheugen meteen terug.
function vrijgeven(s) {
  if (s && s.doek) { s.doek.width = 0; s.doek.height = 0; }
}
const TEX = 512;             // maat van de vlektextuur (herhaalt na 256 wereldpixels)

// Kleuren (r, g, b). Dit is het gewone groene landschap; een level kan via
// data/landschappen.json een eigen profiel meegeven (versie 0.71.0).
const STANDAARD = {
  gras: [[112, 150, 72], [90, 126, 58]],
  zand: [[208, 190, 138], [168, 150, 104]],
  aarde: [140, 117, 84],
  water: [[86, 150, 166], [42, 88, 124]],
  schuim: [246, 250, 250],
  rimpels: true,
  vlek: null,
  spriet: ['rgba(238,246,170,0.34)', 'rgba(10,45,5,0.30)'],
  bloemen: ['rgba(255,255,255,0.9)', 'rgba(250,222,90,0.95)'],
  bloemKans: 0.045,
  steenKans: 0.025,
  riet: 0,
  pollen: 1,
};
const WAL = 5;               // hoogte van de wal langs het water, in wereldpixels

// De losse plaatjes van dit landschap (gras, bloemen, keien, riet), in de kleuren van het profiel.
function maakDecor(P) {
  const hex = (k) => '#' + k.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const uitTekst = (t) => (String(t).match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  const klaar = [];
  const rij = (naam, kleuren) => kleuren.flatMap((k) => Array.from({ length: aantalLos('l_' + naam) }, (_, i) => { const v = stijlLos('l_' + naam, i, i % 2 === 1, hex(k)); klaar.push(v.beeld.klaar); return v; }));
  const [licht, donker] = P.gras, maal = (k, f) => k.map((v) => v * f), paars = P.vlek && P.vlek.kleur[2] > P.vlek.kleur[1] + 6 && licht[1] > 110;
  const D = {
    gras: rij('gras', [maal(licht, 1.02), maal(donker, 1.02)]),
    bloem: P.bloemen.length ? rij('bloem', P.bloemen.map(uitTekst)) : [],
    kei: rij('kei', [P.rotsKleur ? uitTekst(String(P.rotsKleur).replace('#', '').match(/../g).map((x) => parseInt(x, 16)).join(',')) : [158, 154, 144]]),
    varen: rij('varen', [maal(donker, 0.96)]),
    riet: P.riet > 0 ? rij('riet', [[128, 148, 68]]) : [],
    tak: rij('tak', [[107, 82, 54]]),
    hei: paars ? rij('hei', [maal(P.vlek.kleur, 1.35)]) : [],
  };
  D.klaar = Promise.all(klaar);
  return D;
}

// --- Ruis --------------------------------------------------------------------

function hasj(ix, iy, z) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(z, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Vloeiende ruis tussen 0 en 1.
function ruis(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let u = x - ix;
  let v = y - iy;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hasj(ix, iy, z);
  const b = hasj(ix + 1, iy, z);
  const c = hasj(ix, iy + 1, z);
  const d = hasj(ix + 1, iy + 1, z);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Drie lagen ruis op elkaar, ongeveer tussen -0,5 en 0,5.
function ruis3(x, y, z) {
  return ruis(x, y, z) * 0.55 + ruis(x * 2.1 + 7.3, y * 2.1 + 1.7, z + 1) * 0.3 + ruis(x * 4.3 + 3.1, y * 4.3 + 9.4, z + 2) * 0.15 - 0.5;
}

// Ruis die na 'periode' cellen herhaalt, voor de textuur.
function ruisHerhaal(x, y, periode, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let u = x - ix;
  let v = y - iy;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const m = (n) => ((n % periode) + periode) % periode;
  const a = hasj(m(ix), m(iy), z);
  const b = hasj(m(ix + 1), m(iy), z);
  const c = hasj(m(ix), m(iy + 1), z);
  const d = hasj(m(ix + 1), m(iy + 1), z);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Een textuur met zachte vlekken van ca. 20 pixels die naadloos herhaalt. Waarden van -127 tot 127.
let VLEK = null;
function maakTexturen() {
  if (VLEK) return;
  VLEK = new Int8Array(TEX * TEX);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const g = ruisHerhaal(x / 64, y / 64, TEX / 64, 11) * 0.55 + ruisHerhaal(x / 32, y / 32, TEX / 32, 12) * 0.3 + ruisHerhaal(x / 16, y / 16, TEX / 16, 13) * 0.15 - 0.5;
      VLEK[y * TEX + x] = Math.round(Math.max(-1, Math.min(1, g * 2.4)) * 127);
    }
  }
}

const klem = (a, lo, hi) => (a < lo ? lo : a > hi ? hi : a);
const stap = (a, b, x) => {
  const t = klem((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// --- Het veld ------------------------------------------------------------------
// Uit de tegels van de kaart rekenen we een vloeiend veld uit op een fijn
// rooster. Elk kanaal loopt van 0 tot 1 (land ook iets daarbuiten door de ruis).

function vervaag(bron, b, h, straal, keer) {
  let van = Float32Array.from(bron);
  let naar = new Float32Array(van.length);
  for (let k = 0; k < keer; k++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < b; x++) {
        let som = 0;
        let n = 0;
        for (let dy = -straal; dy <= straal; dy++) {
          for (let dx = -straal; dx <= straal; dx++) {
            const xx = klem(x + dx, 0, b - 1);
            const yy = klem(y + dy, 0, h - 1);
            som += van[yy * b + xx];
            n++;
          }
        }
        naar[y * b + x] = som / n;
      }
    }
    [van, naar] = [naar, van];
  }
  return van;
}

function bouwVeld(kaart, zaad) {
  const N = kaart.breedte;
  const M = kaart.hoogte;
  const LB = N * R + 2;
  const LH = M * R + 2;
  const water = new Float32Array(N * M);
  const zand = new Float32Array(N * M);
  const aarde = new Float32Array(N * M);
  const donker = new Float32Array(N * M);
  for (let i = 0; i < N * M; i++) {
    const g = kaart.grond[i];
    water[i] = g === GROND.WATER ? 1 : 0;
    zand[i] = g === GROND.ZAND ? 1 : 0;
    aarde[i] = g === GROND.AARDE ? 1 : 0;
    donker[i] = g === GROND.GRAS_DONKER ? 1 : 0.35;
  }
  const diepTegel = vervaag(water, N, M, 2, 3);
  const veld = {
    N, M, LB, LH,
    land: new Float32Array(LB * LH),
    zand: new Float32Array(LB * LH),
    aarde: new Float32Array(LB * LH),
    donker: new Float32Array(LB * LH),
    helling: new Float32Array(LB * LH),
    diep: new Float32Array(LB * LH),
    vlek: new Float32Array(LB * LH),
  };
  // Waarde van een tegelkanaal op een plek in tegelmaat (vloeiend tussen de middens)
  const bij = (kanaal, gx, gy) => {
    const px = gx - 0.5;
    const py = gy - 0.5;
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const u = px - x0;
    const v = py - y0;
    const lees = (x, y) => kanaal[klem(y, 0, M - 1) * N + klem(x, 0, N - 1)];
    return lees(x0, y0) * (1 - u) * (1 - v) + lees(x0 + 1, y0) * u * (1 - v) + lees(x0, y0 + 1) * (1 - u) * v + lees(x0 + 1, y0 + 1) * u * v;
  };
  for (let j = 0; j < LH; j++) {
    for (let i = 0; i < LB; i++) {
      const gx = i / R;
      const gy = j / R;
      const k = j * LB + i;
      veld.land[k] = 1 - bij(water, gx, gy) + ruis3(gx * 1.15, gy * 1.15, zaad) * 0.5;
      veld.zand[k] = bij(zand, gx, gy) + ruis3(gx * 1.3 + 40, gy * 1.3 + 40, zaad + 3) * 0.5;
      veld.aarde[k] = bij(aarde, gx, gy) + ruis3(gx * 1.4 + 80, gy * 1.4 + 20, zaad + 6) * 0.5;
      veld.donker[k] = klem(bij(donker, gx, gy) * 0.8 + ruis3(gx * 0.35 + 5, gy * 0.35 + 9, zaad + 9) * 1.1 - 0.1, 0, 1);
      veld.diep[k] = bij(diepTegel, gx, gy);
      // Grote vlekken van een tweede grondkleur (heide, rots, sneeuw): los van de tegels.
      veld.vlek[k] = ruis3(gx * 0.42 + 21, gy * 0.42 + 63, zaad + 12) + ruis3(gx * 1.6 + 5, gy * 1.6 + 2, zaad + 15) * 0.35 + 0.5;
    }
  }
  // Glooiing: verloopt 'donker' naar rechtsonder, dan ligt deze kant in het licht (ruim een halve tegel verderop).
  const { helling, donker: dv } = veld;
  for (let j = 0; j < LH; j++) for (let i = 0; i < LB; i++) helling[j * LB + i] = klem((dv[j * LB + i] - dv[Math.min(LH - 1, j + 1) * LB + Math.min(LB - 1, i + 4)]) * 0.5, -0.11, 0.13);
  return veld;
}

// --- Het landschap --------------------------------------------------------------

export function maakLandschap(kaart, profiel = null) {
  maakTexturen();
  const P = { ...STANDAARD, ...(profiel || {}) };
  const [GRAS_LICHT, GRAS_DONKER] = P.gras;
  const [ZAND, ZAND_NAT] = P.zand;
  const AARDE = P.aarde;
  const [WATER_ONDIEP, WATER_DIEP] = P.water;
  const SCHUIM = P.schuim;
  const VLEK_KLEUR = P.vlek ? P.vlek.kleur : null;
  // Drempel in het vlekkenveld: hoger aandeel = lagere drempel = meer vlekken.
  const VLEK_DREMPEL = P.vlek ? 1 - klem(P.vlek.aandeel, 0, 1) : 2;
  // Afgeleide kleuren: helder ondiep water, de wal langs het water, de plaggenrand en het pad.
  const meng = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ONDIEP = P.rimpels ? meng(WATER_ONDIEP, [WATER_ONDIEP[0] * 1.05, Math.min(255, WATER_ONDIEP[1] * 1.22), Math.min(255, WATER_ONDIEP[2] * 1.16)], 0.8) : WATER_ONDIEP;
  const WALKLEUR = meng(ZAND_NAT, AARDE, 0.6);
  const PLAG = meng(AARDE, GRAS_DONKER, 0.35).map((v) => v * 0.62);
  const PAD = AARDE.map((v) => Math.min(255, v * 1.1));
  const zaad = (kaart.zaad | 0) % 1000;
  const DECOR = maakDecor(P);
  let veld = null;
  let handtekening = '';
  const stukken = new Map();   // scherpe stukken: sleutel -> { doek, gebruikt }
  const grof = new Map();      // voorlopige stukken (klein, blijven bewaard)
  let teller = 0;
  let timer = 0;
  let grens = MAX_STUKKEN;   // groeit mee als er meer stukken tegelijk in beeld zijn

  function kaartHandtekening() {
    let h = kaart.breedte * 31 + kaart.hoogte;
    for (let i = 0; i < kaart.grond.length; i++) h = (Math.imul(h, 31) + kaart.grond[i] + 1) | 0;
    return h + ':' + kaart.zaad;
  }

  // Opnieuw uitrekenen als de grond van de kaart anders is geworden.
  function herbouw() {
    const nieuw = kaartHandtekening();
    if (veld && nieuw === handtekening) return;
    handtekening = nieuw;
    veld = bouwVeld(kaart, zaad);
    for (const s of stukken.values()) vrijgeven(s);
    for (const s of grof.values()) vrijgeven(s);
    stukken.clear();
    grof.clear();
  }
  herbouw();
  // Zijn de losse plaatjes er pas na het eerste stuk, dan wordt dat stuk opnieuw getekend.
  DECOR.klaar.then(() => { for (const s of stukken.values()) vrijgeven(s); stukken.clear(); });

  // Waarden van het veld op een wereldplek (voor de kleine details).
  function veldOp(wx, wy, uit) {
    const gx = (wx / HB + wy / HH) * 0.5;
    const gy = (wy / HH - wx / HB) * 0.5;
    if (gx < 0 || gy < 0 || gx >= veld.N || gy >= veld.M) return false;
    const fx = gx * R;
    const fy = gy * R;
    const i = fx | 0;
    const j = fy | 0;
    const u = fx - i;
    const v = fy - j;
    const k = j * veld.LB + i;
    const L = veld.LB;
    const w00 = (1 - u) * (1 - v);
    const w10 = u * (1 - v);
    const w01 = (1 - u) * v;
    const w11 = u * v;
    const mix = (a) => a[k] * w00 + a[k + 1] * w10 + a[k + L] * w01 + a[k + L + 1] * w11;
    uit.land = mix(veld.land);
    uit.zand = mix(veld.zand);
    uit.aarde = mix(veld.aarde);
    return true;
  }
  const monster = { land: 0, zand: 0, aarde: 0 };
  // 0 water, 1 zand, 2 aarde, 3 gras, -1 buiten de kaart
  function soortOp(wx, wy) {
    if (!veldOp(wx, wy, monster)) return -1;
    if (monster.land < 0.5) return 0;
    if (monster.land < 0.56 && monster.zand < 0.5) return 1;   // strand langs het water
    if (monster.zand > 0.5) return 1;
    if (monster.aarde > 0.5) return 2;
    return 3;
  }

  // Een stuk van 256 bij 128 wereldpixels tekenen, met schaal S (scherp)
  // of S_GROF (voorlopig, zonder kleine details).
  function maakStuk(cx, cy, S) {
    const x0 = cx * CB;
    const y0 = cy * CH;
    const bw = Math.ceil((CB + OVERLAP) * S);
    const bh = Math.ceil((CH + OVERLAP) * S);
    const doek = document.createElement('canvas');
    doek.width = bw;
    doek.height = bh;
    // 0.173.1: is het canvasgeheugen vol (iPhone), dan geeft Safari geen tekenvlak. Dan geen stuk, in plaats
    // van een fout halverwege het beeld (dat gaf een zwart scherm met losse vlakken).
    let c = null;
    let beeld = null;
    try { c = doek.getContext('2d'); beeld = c.createImageData(bw, bh); } catch (fout) { vrijgeven({ doek }); return null; }
    const px32 = new Uint32Array(beeld.data.buffer);
    const { N, M, LB } = veld;
    const vLand = veld.land;
    const vZand = veld.zand;
    const vAarde = veld.aarde;
    const vDonker = veld.donker;
    const vHelling = veld.helling;
    const vDiep = veld.diep;
    const vVlek = veld.vlek;
    const W = 0.016;   // zachtheid van de randen
    // Een kanaal op een andere plek dan de pixel zelf (gx, gy in tegels), voor hoogte en schaduw langs randen.
    const lees = (a, gx, gy) => {
      const fx = klem(gx * R, 0, N * R), fy = klem(gy * R, 0, M * R), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * LB + i;
      return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + LB] * (1 - u) + a[k + LB + 1] * u) * v;
    };
    // Verschuivingen op het scherm, omgerekend naar tegels.
    const naarG = (dx, dy) => [(dx / HB + dy / HH) * 0.5, (dy / HH - dx / HB) * 0.5];
    const [wal1, wal2] = naarG(0, -WAL), [sch1, sch2] = naarG(-3.2, -4.6), [ond1, ond2] = naarG(1, 2.6);
    for (let py = 0; py < bh; py++) {
      const wy = y0 + (py + 0.5) / S;
      for (let pxl = 0; pxl < bw; pxl++) {
        const wx = x0 + (pxl + 0.5) / S;
        const gx = (wx / HB + wy / HH) * 0.5;
        const gy = (wy / HH - wx / HB) * 0.5;
        if (gx < 0 || gy < 0 || gx >= N || gy >= M) continue;
        const fx = gx * R;
        const fy = gy * R;
        const i = fx | 0;
        const j = fy | 0;
        const u = fx - i;
        const v = fy - j;
        const k = j * LB + i;
        const w00 = (1 - u) * (1 - v);
        const w10 = u * (1 - v);
        const w01 = (1 - u) * v;
        const w11 = u * v;
        const ti = (Math.floor(wy * 2) & (TEX - 1)) * TEX + (Math.floor(wx * 2) & (TEX - 1));
        const vlek = VLEK[ti] / 127;
        const fl = vLand[k] * w00 + vLand[k + 1] * w10 + vLand[k + LB] * w01 + vLand[k + LB + 1] * w11 + vlek * 0.02;

        let r = 0;
        let g = 0;
        let b = 0;
        if (fl < 0.5 + W) {
          // Boven dit punt land? Dan zien we hier de wal onder de waterkant, met daaronder het water.
          const boven = fl < 0.22 ? fl : lees(vLand, gx + wal1, gy + wal2) + vlek * 0.02;
          const nat = Math.max(fl, boven);
          const diep = vDiep[k] * w00 + vDiep[k + 1] * w10 + vDiep[k + LB] * w01 + vDiep[k + LB + 1] * w11;
          const kust = klem((0.5 - nat) / 0.34, 0, 1);
          // Drie zachte trappen van ondiep naar diep, zoals geschilderd water.
          const t = klem(0.55 * stap(0.1, 0.42, kust + vlek * 0.05) + 0.2 * stap(0.6, 0.95, kust + vlek * 0.08) + diep * 0.38, 0, 1);
          const lum = 1 + vlek * 0.035;
          r = (ONDIEP[0] + (WATER_DIEP[0] - ONDIEP[0]) * t) * lum;
          g = (ONDIEP[1] + (WATER_DIEP[1] - ONDIEP[1]) * t) * lum;
          b = (ONDIEP[2] + (WATER_DIEP[2] - ONDIEP[2]) * t) * lum;
          // Schuim: een heldere rand tegen de kant en een dunne gebroken lijn verderop.
          const d = 0.5 - nat;
          const schuim = Math.max(stap(0.05 + vlek * 0.02, 0.028 + vlek * 0.02, d) * 0.8, stap(0.018, 0.006, Math.abs(d - 0.115 - vlek * 0.03)) * stap(-0.25, 0.2, vlek) * 0.36);
          r += (SCHUIM[0] - r) * schuim;
          g += (SCHUIM[1] - g) * schuim;
          b += (SCHUIM[2] - b) * schuim;
          if (boven > 0.5 - W) {
            // De wal: boven licht, onder donker en nat.
            const hoogte = klem((0.5 - fl) / Math.max(0.02, boven - fl), 0, 1), l = 0.98 - hoogte * 0.42, mw = stap(0.5 - W, 0.5 + W, boven);
            r += (WALKLEUR[0] * l - r) * mw;
            g += (WALKLEUR[1] * l - g) * mw;
            b += (WALKLEUR[2] * l - b) * mw;
          }
        }
        if (fl > 0.5 - W) {
          // Land
          const zand = vZand[k] * w00 + vZand[k + 1] * w10 + vZand[k + LB] * w01 + vZand[k + LB + 1] * w11 + vlek * 0.03;
          const aarde = vAarde[k] * w00 + vAarde[k + 1] * w10 + vAarde[k + LB] * w01 + vAarde[k + LB + 1] * w11 + vlek * 0.03;
          const donker = vDonker[k] * w00 + vDonker[k + 1] * w10 + vDonker[k + LB] * w01 + vDonker[k + LB + 1] * w11;
          const helling = vHelling[k] * w00 + vHelling[k + 1] * w10 + vHelling[k + LB] * w01 + vHelling[k + LB + 1] * w11;
          const sz = stap(0.5 - W, 0.5 + W, zand);
          const sa = stap(0.5 - W, 0.5 + W, aarde);
          const strook = 1 - stap(0.545, 0.57, fl + vlek * 0.02);   // smalle kale rand langs het water
          // Gras in twee zachte tonen met losse lichtere en donkerdere toetsen.
          const dk = klem(donker * 0.75 + 0.12, 0, 1);
          const toets = 0.05 * stap(0.22, 0.42, vlek) - 0.05 * stap(-0.2, -0.45, vlek);
          const lumG = 1.03 + helling + toets;
          let lr = (GRAS_LICHT[0] + (GRAS_DONKER[0] - GRAS_LICHT[0]) * dk) * (lumG + toets * 0.4);
          let lg = (GRAS_LICHT[1] + (GRAS_DONKER[1] - GRAS_LICHT[1]) * dk) * lumG;
          let lb = (GRAS_LICHT[2] + (GRAS_DONKER[2] - GRAS_LICHT[2]) * dk) * (lumG - toets * 0.6);
          if (VLEK_KLEUR) {
            const vl = vVlek[k] * w00 + vVlek[k + 1] * w10 + vVlek[k + LB] * w01 + vVlek[k + LB + 1] * w11;
            const mv = stap(VLEK_DREMPEL - 0.05, VLEK_DREMPEL + 0.05, vl + vlek * 0.05) * 0.88;
            lr += (VLEK_KLEUR[0] * lumG - lr) * mv;
            lg += (VLEK_KLEUR[1] * lumG - lg) * mv;
            lb += (VLEK_KLEUR[2] * lumG - lb) * mv;
          }
          // Hoeveel hier open grond is (pad, zand of oever); het gras ligt daar een plagge boven.
          const kaal = Math.max(sa, sz, strook);
          const dichtbij = Math.max(aarde, zand);
          if (kaal < 1) {
            if (dichtbij > 0.3 || fl < 0.66) {
              // Onderrand van de plagge: donkere aarde, en net daarboven een lichte grasrand.
              const onder = Math.max(lees(vAarde, gx + ond1, gy + ond2), lees(vZand, gx + ond1, gy + ond2)) + vlek * 0.03;
              const rand = stap(0.485, 0.515, onder), licht = stap(0.4, 0.485, onder) * (1 - rand) * 0.1;
              lr = lr * (1 + licht) * (1 - rand) + PLAG[0] * rand; lg = lg * (1 + licht) * (1 - rand) + PLAG[1] * rand; lb = lb * (1 + licht) * (1 - rand) + PLAG[2] * rand;
            }
          }
          if (kaal > 0) {
            // Schaduw van de plagge op het pad: alleen waar linksboven gras staat.
            const hogerop = dichtbij > 0.85 ? 1 : Math.max(lees(vAarde, gx + sch1, gy + sch2), lees(vZand, gx + sch1, gy + sch2)) + vlek * 0.03;
            const schaduw = 1 - 0.3 * stap(0.53, 0.47, hogerop) * Math.max(sa, sz);
            const lumA = (1 + 0.05 * stap(0.1, 0.4, vlek) - 0.045 * stap(-0.1, -0.4, vlek) + helling * 0.5 + stap(0.6, 0.95, aarde) * 0.05) * schaduw;
            const ma = sa * (1 - sz);
            lr += (PAD[0] * lumA - lr) * ma;
            lg += (PAD[1] * lumA - lg) * ma;
            lb += (PAD[2] * lumA - lb) * ma;
            const mz = Math.max(sz, strook * (1 - sa));
            const nat = (1 - stap(0.5, 0.58, fl)) * 0.7;
            const lumZ = (1.02 + 0.04 * stap(0.1, 0.4, vlek) - 0.04 * stap(-0.1, -0.4, vlek) + helling * 0.4) * (sz > 0.5 ? schaduw : 1);
            lr += ((ZAND[0] + (ZAND_NAT[0] - ZAND[0]) * nat) * lumZ - lr) * mz;
            lg += ((ZAND[1] + (ZAND_NAT[1] - ZAND[1]) * nat) * lumZ - lg) * mz;
            lb += ((ZAND[2] + (ZAND_NAT[2] - ZAND[2]) * nat) * lumZ - lb) * mz;
          }
          // Kustlijn: van water naar land
          const a = stap(0.5 - W, 0.5 + W, fl);
          r += (lr - r) * a;
          g += (lg - g) * a;
          b += (lb - b) * a;
        }
        px32[py * bw + pxl] = (255 << 24) | ((b > 255 ? 255 : b < 0 ? 0 : b) << 16) | ((g > 255 ? 255 : g < 0 ? 0 : g) << 8) | (r > 255 ? 255 : r < 0 ? 0 : r);
      }
    }
    c.putImageData(beeld, 0, 0);
    if (S < 1) return { doek, x0, y0, b: bw / S, h: bh / S };

    // Kleine details op een vast raster van 12 bij 12 pixels, zodat
    // aangrenzende stukken dezelfde details tekenen.
    c.setTransform(S, 0, 0, S, -x0 * S, -y0 * S);
    c.lineCap = 'round';
    c.imageSmoothingQuality = 'high';
    const CEL = 12;
    const cMin = Math.floor((x0 - 26) / CEL);
    const cMax = Math.floor((x0 + CB + OVERLAP + 26) / CEL);
    const rMin = Math.floor((y0 - 8) / CEL);
    const rMax = Math.floor((y0 + CH + OVERLAP + 30) / CEL);
    // Eén plaatje met een zachte schaduw rechtsonder; w = keuze 0..1, s = schaal.
    const plaats = (rij, w, x, y, s, breed = 0) => {
      if (!rij || !rij.length) return;
      const v = rij[Math.floor(w * rij.length) % rij.length];
      if (breed) { c.fillStyle = 'rgba(18,28,14,0.2)'; c.beginPath(); c.ellipse(x + breed * 0.35 * s, y + 0.4, breed * s, breed * 0.42 * s, 0, 0, Math.PI * 2); c.fill(); }
      c.drawImage(v.beeld, x - v.ax * s, y - v.ay * s, v.b * s, v.h * s);
    };
    for (let ry = rMin; ry <= rMax; ry++) {
      for (let rx = cMin; rx <= cMax; rx++) {
        const h = (n) => hasj(rx, ry, zaad * 7 + n);
        const x = (rx + h(1)) * CEL;
        const y = (ry + h(2)) * CEL;
        const soort = soortOp(x, y);
        if (soort < 0) continue;
        const { land, zand, aarde } = monster, z = h(60), w = h(61), s = 0.75 + h(62) * 0.5;
        if (soort === 3) {
          // Gras staat in groepjes en langs de randen van paden en water; ertussen blijft het rustig.
          const groep = ruis(x / 58, y / 34, zaad + 31), rand = Math.max(aarde, zand) > 0.36 || land < 0.68;
          if (P.riet > 0 && land < 0.69 && h(80) < P.riet) plaats(DECOR.riet, w, x, y, s, 5);
          else if (z < P.bloemKans * (groep > 0.55 ? 1.5 : 0.25)) plaats(DECOR.bloem, w, x, y, s, 3.5);
          else if (z > 1 - P.steenKans * 0.8) plaats(DECOR.kei, w, x, y, s, 4.5);
          else if (DECOR.hei.length && groep > 0.52 && z < 0.3) plaats(DECOR.hei, w, x, y, s, 5);
          else if (z > 0.955 && groep > 0.5 && P.gras[0][1] > P.gras[0][0]) plaats(DECOR.varen, w, x, y, s, 6);
          else if (z < P.pollen * (rand ? 0.5 : groep > 0.55 ? 0.62 : 0.1)) plaats(DECOR.gras, w, x, y, s, 4);
          else if (z > 0.952 && z < 0.954) plaats(DECOR.tak, w, x, y, s, 4);
        } else if (soort === 1) {
          if (z > 0.955) plaats(DECOR.kei, w, x, y, s * 0.8, 4);
          else if (P.riet > 0 && land < 0.62 && h(80) < P.riet * 0.5) plaats(DECOR.riet, w, x, y, s, 5);
        } else if (soort === 2) {
          if (z > 0.95) plaats(DECOR.kei, w, x, y, s * 0.62, 4);
          else if (aarde < 0.6 && z < P.pollen * 0.2) plaats(DECOR.gras, w, x, y, s * 0.7, 3);
        } else if (P.rimpels && land < 0.3 && h(3) < 0.13) {
          // Water: een enkele lange rimpel, licht met een donkere onderkant
          const lang = 6 + h(4) * 9;
          for (const [dy, k] of [[0.9, 'rgba(10,40,70,0.14)'], [0, 'rgba(255,255,255,0.3)']]) {
            c.strokeStyle = k; c.lineWidth = 1.1;
            c.beginPath(); c.moveTo(x, y + dy); c.quadraticCurveTo(x + lang / 2, y + dy - 2, x + lang, y + dy); c.stroke();
          }
        }
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    return { doek, x0, y0, b: bw / S, h: bh / S };
  }

  const sleutelVan = (cx, cy) => cy * 4096 + (cx + 2048);

  // Het scherpe stuk, als het er al is.
  function scherp(cx, cy) {
    const s = stukken.get(sleutelVan(cx, cy));
    if (s) s.gebruikt = ++teller;
    return s;
  }

  // Het scherpe stuk nu maken.
  function maakScherp(cx, cy) {
    const s = maakStuk(cx, cy, S);
    if (!s) { ruimOp(Math.floor(stukken.size / 2)); return null; }
    s.gebruikt = ++teller;
    stukken.set(sleutelVan(cx, cy), s);
    ruimOp(grens);
    return s;
  }

  // Gooit de stukken weg die het langst niet gebruikt zijn, tot er hoogstens zoveel over zijn.
  function ruimOp(over) {
    while (stukken.size > over) {
      let oudste = null;
      let oudsteTeller = Infinity;
      for (const [sl, st] of stukken) {
        if (st.gebruikt < oudsteTeller) { oudsteTeller = st.gebruikt; oudste = sl; }
      }
      vrijgeven(stukken.get(oudste));
      stukken.delete(oudste);
    }
  }

  // Het voorlopige stuk: snel, en altijd meteen beschikbaar.
  function voorlopig(cx, cy) {
    const sl = sleutelVan(cx, cy);
    let s = grof.get(sl);
    if (!s) {
      s = maakStuk(cx, cy, S_GROF);
      if (!s) { ruimOp(Math.floor(stukken.size / 2)); return null; }
      grof.set(sl, s);
    }
    return s;
  }

  // Ligt dit stuk (deels) boven de kaart? Zo niet, dan hoeft het niet.
  function opKaart(cx, cy) {
    const hoeken = [[cx * CB, cy * CH], [(cx + 1) * CB, cy * CH], [cx * CB, (cy + 1) * CH], [(cx + 1) * CB, (cy + 1) * CH]];
    let allesLinks = true, allesRechts = true, allesBoven = true, allesOnder = true;
    for (const [wx, wy] of hoeken) {
      const gx = (wx / HB + wy / HH) * 0.5;
      const gy = (wy / HH - wx / HB) * 0.5;
      if (gx >= 0) allesLinks = false;
      if (gx < kaart.breedte) allesRechts = false;
      if (gy >= 0) allesBoven = false;
      if (gy < kaart.hoogte) allesOnder = false;
    }
    return !(allesLinks || allesRechts || allesBoven || allesOnder);
  }

  // Tekent alle stukken die in beeld zijn. Ontbreekt het scherpe stuk nog,
  // dan staat er eerst een vlugge voorlopige versie. Elk beeld verscherpen
  // we binnen een vaste tijd een paar stukken, zodat het spel nooit hapert.
  // 0.149.0: ver uitgezoomd (overzicht van de hele kaart) tekenen we alleen de lichte stukken.
  // Honderden scherpe stukken zouden het canvasgeheugen van de iPhone laten vollopen.
  function tekenOverzicht(ctx, c0, c1, r0, r1) {
    for (let cy = r0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        if (!opKaart(cx, cy)) continue;
        const s = voorlopig(cx, cy);
        if (s) ctx.drawImage(s.doek, s.x0, s.y0, s.b, s.h);
      }
    }
  }

  // Alle lichte stukken van de hele kaart alvast maken (tijdens het laadscherm), in porties,
  // zodat het laadscherm blijft bewegen.
  async function maakOverzichtKlaar() {
    const c0 = Math.floor((-kaart.hoogte * HB) / CB);
    const c1 = Math.floor((kaart.breedte * HB) / CB);
    const r1 = Math.floor(((kaart.breedte + kaart.hoogte) * HH) / CH);
    let start = performance.now();
    for (let cy = 0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        if (!opKaart(cx, cy)) continue;
        voorlopig(cx, cy);
        if (performance.now() - start > 30) {
          await new Promise((ok) => setTimeout(ok, 0));
          start = performance.now();
        }
      }
    }
  }

  function teken(ctx, links, boven, rechts, onder, zoom = 1) {
    const c0 = Math.floor(links / CB);
    const c1 = Math.floor(rechts / CB);
    const r0 = Math.floor(boven / CH);
    const r1 = Math.floor(onder / CH);
    if (zoom < OVERZICHT) { tekenOverzicht(ctx, c0, c1, r0, r1); return; }
    const middenX = (c0 + c1) / 2;
    const middenY = (r0 + r1) / 2;
    const nodig = [];
    let inBeeld = 0;
    for (let cy = r0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        if (!opKaart(cx, cy)) continue;
        inBeeld++;
        let s = scherp(cx, cy);
        if (!s) {
          s = voorlopig(cx, cy);
          nodig.push([cx, cy, (cx - middenX) * (cx - middenX) + (cy - middenY) * (cy - middenY) * 4]);
        }
        if (s) ctx.drawImage(s.doek, s.x0, s.y0, s.b, s.h);
      }
    }
    // Nooit minder bewaren dan er in beeld zijn: anders gooien we elk beeld weg wat we net maakten.
    grens = Math.max(MAX_STUKKEN, inBeeld + MARGE_STUKKEN);
    if (nodig.length) {
      nodig.sort((a, b) => a[2] - b[2]);
      const start = performance.now();
      for (const [cx, cy] of nodig) {
        if (!maakScherp(cx, cy) || performance.now() - start > BUDGET_MS) break;
      }
    } else {
      voorbereiden(Math.floor(middenX), Math.floor(middenY));
    }
  }

  // In rustige momenten: de stukken rond het beeld alvast maken, één per keer.
  function voorbereiden(midX, midY) {
    if (stukken.size >= grens - 8 || timer) return;
    let beste = null;
    let afstand = Infinity;
    for (let cy = midY - 4; cy <= midY + 4; cy++) {
      for (let cx = midX - 5; cx <= midX + 5; cx++) {
        if (cy < 0 || stukken.has(sleutelVan(cx, cy)) || !opKaart(cx, cy)) continue;
        const d = (cx - midX) * (cx - midX) + (cy - midY) * (cy - midY) * 4;
        if (d < afstand) { afstand = d; beste = [cx, cy]; }
      }
    }
    if (!beste) return;
    timer = setTimeout(() => {
      timer = 0;
      if (!stukken.has(sleutelVan(beste[0], beste[1]))) maakScherp(beste[0], beste[1]);
    }, 40);
  }

  return { teken, maakOverzichtKlaar, herbouw, aantalStukken: () => stukken.size, soortOp };
}
