// TEKENLAAG: tekent de kaart en alles wat erop staat. Deze module
// verandert niets aan het spel, hij laat alleen zien wat er is.
//
// Het tekenen gaat in twee rondes:
//   1. Alle grond. Grond is plat en kan nooit iets verbergen.
//   2. Alles wat rechtop staat (bomen, rotsen, muren, soldaten), van
//      achter naar voren. Zo loopt een soldaat achter een toren langs
//      als hij erachter staat, en ervoor als hij ervoor staat.
//
// Tussen die twee rondes komen de slagschaduwen van muren en huizen.
//
// "Diepte" is x + y in rastermaat: hoe groter, hoe verder naar voren.

import { CONFIG } from './config.js';
import { GROND_ASSET, OBJECT_ASSET, STIJL_ASSET, OBJECT, GROND, aansluiting, dijkSleutel } from './kaart.js';
import { maakNabewerking } from './nabewerking.js';
import { maakSfeer, tekenSchaduw, ZON_X, ZON_Y } from './sfeer.js';
import { maakLandschap } from './landschap.js';
import { stijlLos, aantalLos } from './stijl.js';
import { wereldNaarRaster, HALVE_BREEDTE, HALVE_HOOGTE, TEGEL_HOOGTE } from './iso.js';
import { tekenLadderOp } from './kunst.js';
import { SOORT } from './eenheden.js';

// De ruiter van Ottger met Wessel (proloog): bruin paard, stalen harnas, rode mantel (naar Karel: niet zwart). Getekend rond (0, 0) = de grond onder het paard, kijkend naar rechts.
function tekenRuiter(ctx, galop, nu) {
  const g2 = Math.sin(nu / 70 + 1.6);
  const op = galop * 0.8;   // het lijf deint mee
  // schaduw
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath(); ctx.ellipse(1, 0.5, 15, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  // benen: twee delen met een knie, en hoeven
  const been = (hx, hy, fase, voor) => {
    const s1 = Math.sin(fase);
    const kx = hx + s1 * 3.5 + (voor ? 1 : -1);
    const ky = hy + 5.5;
    const vx = kx + Math.sin(fase - (voor ? 0.9 : -0.9)) * 3.2;
    const vy = Math.min(-0.5, ky + 5.5 - Math.max(0, Math.cos(fase)) * 2.2);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(vx, vy); ctx.stroke();
    ctx.fillStyle = '#1d1510'; ctx.fillRect(vx - 1.3, vy - 0.4, 2.8, 1.6);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#4a2c18'; ctx.lineWidth = 2.4;
  been(-8, -10 + op, nu / 70 + 3.1, false);   // achterbenen (verre kant eerst)
  been(7, -10 + op, nu / 70 + 1.2, true);
  ctx.strokeStyle = '#6e4226';
  been(-6, -10 + op, nu / 70, false);
  been(9, -10 + op, nu / 70 + 2.2, true);
  // staart, wapperend
  ctx.strokeStyle = '#21140c'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-12, -15 + op); ctx.quadraticCurveTo(-18, -14 + g2 * 2, -20, -8 + g2 * 2.5); ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-12, -14 + op); ctx.quadraticCurveTo(-17, -11 + g2, -18, -5 + g2 * 2); ctx.stroke();
  // lijf met glans
  const lijf = ctx.createLinearGradient(0, -18 + op, 0, -5 + op);
  lijf.addColorStop(0, '#b77544'); lijf.addColorStop(0.45, '#8a512c'); lijf.addColorStop(1, '#55311b');
  ctx.fillStyle = lijf;
  ctx.beginPath(); ctx.ellipse(0, -12 + op, 13, 5.8, 0, 0, Math.PI * 2); ctx.fill();
  // hals en kop
  ctx.beginPath();
  ctx.moveTo(8, -16 + op); ctx.quadraticCurveTo(12, -25 + op, 16, -27 + op);
  ctx.lineTo(21, -23 + op); ctx.lineTo(22.5, -20.5 + op); ctx.lineTo(19.5, -19.5 + op);
  ctx.quadraticCurveTo(15, -18 + op, 12, -10 + op); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4628';
  ctx.beginPath(); ctx.moveTo(15.5, -27.5 + op); ctx.lineTo(16.5, -30.5 + op); ctx.lineTo(17.8, -27 + op); ctx.closePath(); ctx.fill();   // oor
  ctx.fillStyle = '#f2ebe0'; ctx.beginPath(); ctx.moveTo(19.3, -24.5 + op); ctx.lineTo(22, -21 + op); ctx.lineTo(20.8, -20.5 + op); ctx.closePath(); ctx.fill();   // witte bles
  ctx.fillStyle = '#1a100a'; ctx.fillRect(18.2, -25 + op, 1.1, 1.1);   // oog
  // manen
  ctx.strokeStyle = '#24160d'; ctx.lineWidth = 1.2;
  for (let m = 0; m < 5; m++) {
    const mx = 9 + m * 1.6, my = -18 - m * 1.9 + op;
    ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - 3 + g2, my + 2.5); ctx.stroke();
  }
  // teugels
  ctx.strokeStyle = '#5a3820'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(20.5, -21 + op); ctx.lineTo(7, -24 + op); ctx.stroke();
  // dekkleed: diep rood met een gouden zoom
  ctx.fillStyle = '#7c1a22';
  ctx.beginPath(); ctx.moveTo(-9, -17 + op); ctx.lineTo(7, -17 + op); ctx.lineTo(9, -7 + op); ctx.lineTo(-11, -7 + op); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d0a64e'; ctx.fillRect(-11, -8 + op, 20, 1.3);
  ctx.fillStyle = '#e6c46a'; ctx.beginPath(); ctx.arc(-1, -12 + op, 1.6, 0, Math.PI * 2); ctx.fill();   // speld
  // Wessel dwars over het paard, voor het zadel: armen en benen hangen omlaag
  ctx.fillStyle = '#2f5fc4'; ctx.fillRect(2, -21.5 + op, 8, 4.2);
  ctx.fillStyle = '#244a9a'; ctx.fillRect(2, -18.2 + op, 8, 1);
  ctx.strokeStyle = '#2f5fc4'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(9.5, -18 + op); ctx.lineTo(10.5 + g2 * 0.6, -13 + op); ctx.stroke();   // arm
  ctx.strokeStyle = '#4a3a2a';
  ctx.beginPath(); ctx.moveTo(2.5, -18 + op); ctx.lineTo(1.5 - g2 * 0.6, -13.5 + op); ctx.moveTo(4, -18 + op); ctx.lineTo(3.5 - g2 * 0.5, -13 + op); ctx.stroke();   // benen
  ctx.fillStyle = '#e0b890'; ctx.beginPath(); ctx.arc(11.4, -18.6 + op, 1.9, 0, Math.PI * 2); ctx.fill();   // hoofd
  ctx.fillStyle = '#7a5530'; ctx.beginPath(); ctx.arc(11.6, -19.6 + op, 1.6, Math.PI, 0); ctx.fill();   // haar
  // de ruiter: wapperende mantel, been in de stijgbeugel, harnas, helm met pluim.
  // Hij zit in het zadel (naar Karel: hij stond erop): zijn heup (-1,5, -21,5) komt op het zadel (-16),
  // en hij is 20% kleiner dan eerst (naar Karel: te groot voor het paard).
  ctx.save();
  ctx.translate(-1.5, -16 + op);
  ctx.scale(0.8, 0.8);
  ctx.translate(1.5, 21.5 - op);
  ctx.fillStyle = '#9a2228';
  ctx.beginPath(); ctx.moveTo(-1, -33 + op); ctx.quadraticCurveTo(-10, -30 + g2 * 2, -16, -22 + g2 * 3); ctx.lineTo(-9, -19 + op); ctx.lineTo(-2, -21 + op); ctx.closePath(); ctx.fill();
  // been: bovenbeen naar voren over het zadel, onderbeen langs de flank, voet in de stijgbeugel
  ctx.strokeStyle = '#5a3e2a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-1.5, -21.5 + op); ctx.lineTo(4.5, -21.5 + op); ctx.lineTo(3.2, -14 + op); ctx.stroke();
  ctx.fillStyle = '#3a281a'; ctx.fillRect(2, -14.5 + op, 3.4, 1.7);   // laars
  ctx.fillStyle = '#a8aeb8'; ctx.fillRect(1.6, -13 + op, 4, 1);   // stijgbeugel
  const harnas = ctx.createLinearGradient(-4, -33, 3, -33);
  harnas.addColorStop(0, '#7e858f'); harnas.addColorStop(0.5, '#e2e6ec'); harnas.addColorStop(1, '#6a707a');
  ctx.fillStyle = harnas;
  ctx.beginPath(); ctx.moveTo(-4.5, -32 + op); ctx.lineTo(2.5, -32 + op); ctx.lineTo(1.5, -21 + op); ctx.lineTo(-4, -21 + op); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3820'; ctx.fillRect(-4.2, -24 + op, 6, 1.4);   // riem
  ctx.fillStyle = '#e0bb5a'; ctx.fillRect(-1.6, -24 + op, 1.4, 1.4);   // gesp
  const helm = ctx.createRadialGradient(-2, -37 + op, 0.5, -1, -35.5 + op, 3.6);
  helm.addColorStop(0, '#f2f4f7'); helm.addColorStop(1, '#8a909a');
  ctx.fillStyle = helm;
  ctx.beginPath(); ctx.arc(-1, -35.5 + op, 3.4, 0, Math.PI * 2); ctx.fill();   // helm
  ctx.fillStyle = '#2a2c30'; ctx.fillRect(-0.2, -36.3 + op, 3.4, 0.9);   // vizier
  ctx.strokeStyle = '#c42a2e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-1, -38.5 + op); ctx.quadraticCurveTo(-5, -42 + g2, -9, -40 + g2 * 1.5); ctx.stroke();   // pluim
  // arm met de teugels
  ctx.strokeStyle = '#a4aab4'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(1, -30 + op); ctx.lineTo(6, -25 + op); ctx.stroke();
  // lans met de zwarte banier (de Rouwbanier)
  ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-5, -18 + op); ctx.lineTo(-5, -52 + op); ctx.stroke();
  ctx.fillStyle = '#9aa0a8'; ctx.beginPath(); ctx.moveTo(-5.8, -52 + op); ctx.lineTo(-5, -55 + op); ctx.lineTo(-4.2, -52 + op); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#070707';
  ctx.beginPath(); ctx.moveTo(-5, -51 + op);
  ctx.quadraticCurveTo(-11, -52 + g2 * 2, -19, -50 + g2 * 2.5);
  ctx.lineTo(-17, -46 + g2); ctx.lineTo(-19, -42 + g2 * 2.5);
  ctx.quadraticCurveTo(-11, -44 + g2 * 2, -5, -43 + op); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c8ccd2'; ctx.lineWidth = 0.7; ctx.stroke();   // zilveren rand om de Rouwbanier
  // fakkel in de andere hand
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(2, -27 + op); ctx.lineTo(5, -36 + op); ctx.stroke();
  ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.ellipse(5.4, -38.5 + op, 2.2, 3.4 + g2 * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.ellipse(5.4, -37.8 + op, 1, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}

const MAX_EENHEDEN = 4096;
const RUIMTE_ONDER = 190;   // hoge dingen net onder de rand steken nog in beeld

// Vast toevalsgetal per tegel (0 tot 1), voor verschuiving en varianten.
function tegelToeval(x, y, extra) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(extra + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function maakTekenaar(canvas, kaart, camera, assets, profiel = null) {
  let assetVersie = 0;   // duel: na assets.herbouw opnieuw halen
  // Valhekken: per poorttegel hoe ver het hek omhoog is (0 dicht, 1 open). Het doel komt van main.js
  // (zetHekDoel); de stand schuift er langzaam naartoe, zo zie je het hek bewegen.
  const HEK_TEMPO = 0.45;   // deel per seconde: ruim 2 seconden van dicht naar open
  const hekNu = new Map();
  let hekDoel = () => 0;
  let hekTijd = 0;
  let hekDt = 0;
  const hekStand = (i) => {
    const doel = hekDoel(i);
    let nu = hekNu.has(i) ? hekNu.get(i) : doel;
    if (nu < doel) nu = Math.min(doel, nu + HEK_TEMPO * hekDt);
    else if (nu > doel) nu = Math.max(doel, nu - HEK_TEMPO * 1.6 * hekDt);
    hekNu.set(i, nu);
    return nu;
  };
  const ctx = canvas.getContext('2d', { alpha: false });
  // Nabewerking: standaard uit; proef met ?nabewerking=laag of ?nabewerking=hoog in de adresbalk.
  const nabewerking = maakNabewerking(new URLSearchParams(location.search).get('nabewerking') || CONFIG.beeld.nabewerking || 'uit');
  const grond = GROND_ASSET.map((naam) => assets.haal(naam));
  let objecten = OBJECT_ASSET.map((naam) => (naam ? assets.haal(naam) : null));
  // Het kasteel van rood kan in de campagne een eigen materiaal hebben (stap 33):
  // dan staan er plaatjes onder 'rood.muur', 'rood.toren', enzovoort.
  let objectenRood = OBJECT_ASSET.map((naam) => (naam && assets.heeft('rood.' + naam.split('.')[1]) ? assets.haal('rood.' + naam.split('.')[1]) : null));
  // 0.185.0: samen Endless: objecten van de bondgenoot (eigenaar 3) met een eigen plaatje, zoals zijn banier ('kasteel.banier_bond').
  const maakObjectenBond = () => OBJECT_ASSET.map((naam) => (naam && naam.endsWith('_blauw') && assets.heeft(naam.replace(/_blauw$/, '_bond')) ? assets.haal(naam.replace(/_blauw$/, '_bond')) : null));
  let objectenBond = maakObjectenBond();
  const stijlBeeld = (i) => { const n = kaart.stijl && kaart.stijl[i] && STIJL_ASSET[kaart.object[i]] && STIJL_ASSET[kaart.object[i]][kaart.stijl[i]]; return n ? assets.haal(n) : null; };   // 0.209.0 Walls & Gates
  const objectOp = (i) => (kaart.stijl && kaart.stijl[i] && stijlBeeld(i)) || (kaart.eigenaar[i] === 3 && objectenBond[kaart.object[i]]) || ((kaart.eigenaar[i] === 2 || (kaart.object[i] === OBJECT.HAVEN && !kaart.eigenaar[i])) && objectenRood[kaart.object[i]]) || objecten[kaart.object[i]];   // de rode haven is decor zonder eigenaar
  // soldaten[soort][team]. 0.138.2: pas getekend als een soort voor het eerst in beeld komt (canvasgeheugen iPhone).
  const soldaten = [
    ['eenheid.ridder_blauw', 'eenheid.ridder_rood'],
    ['eenheid.boogschutter_blauw', 'eenheid.boogschutter_rood'],
    ['eenheid.houthakker_blauw', 'eenheid.houthakker_rood'],
    ['eenheid.steenhouwer_blauw', 'eenheid.steenhouwer_rood'],
    ['eenheid.fruitteler_blauw', 'eenheid.fruitteler_rood'],
    ['eenheid.boer_blauw', 'eenheid.boer_rood'],
    ['eenheid.ram_blauw', 'eenheid.ram_rood'],
    ['eenheid.ladder_blauw', 'eenheid.ladder_rood'],
    ['eenheid.katapult_blauw', 'eenheid.katapult_rood'],
    ['eenheid.toren_blauw', 'eenheid.toren_rood'],
    ['eenheid.zager_blauw', 'eenheid.zager_rood'],
    ['eenheid.tarweboer_blauw', 'eenheid.tarweboer_rood'],
    ['eenheid.bakker_blauw', 'eenheid.bakker_rood'],
    ['eenheid.mijnwerker_blauw', 'eenheid.mijnwerker_rood'],
    ['eenheid.bijlridder_blauw', 'eenheid.bijlridder_rood'],
    ['eenheid.kruisboog_blauw', 'eenheid.kruisboog_rood'],
    ['eenheid.sluip_blauw', 'eenheid.sluip_rood'],
    ['eenheid.vlam_blauw', 'eenheid.vlam_rood'],
    ['eenheid.koning_blauw', 'eenheid.koning_rood'],
    ['eenheid.zwaard_blauw', 'eenheid.zwaard_rood'],
    ['eenheid.banier_blauw', 'eenheid.banier_rood'],
    ['eenheid.heler_blauw', 'eenheid.heler_rood'],
    ['eenheid.steen_blauw', 'eenheid.steen_rood'],
    ['eenheid.bartholt', 'eenheid.bartholt'],
    ['eenheid.wessel', 'eenheid.wessel'],
    ['eenheid.priester', 'eenheid.priester'],
    ['eenheid.dorp1', 'eenheid.dorp1'],
    ['eenheid.dorp2', 'eenheid.dorp2'],
    ['eenheid.dorp3', 'eenheid.dorp3'],
    ['eenheid.dorp4', 'eenheid.dorp4'],
    ['eenheid.kind', 'eenheid.kind'],
    ['eenheid.ruiter_blauw', 'eenheid.ruiter_rood'],
    ['eenheid.paardenboer_blauw', 'eenheid.paardenboer_rood'],
    ['eenheid.paard_blauw', 'eenheid.paard_rood'],
    ['eenheid.wind_blauw', 'eenheid.wind_rood'],
    ['eenheid.sabo_blauw', 'eenheid.sabo_rood'],
    ['eenheid.ziener_blauw', 'eenheid.ziener_rood'],
    ['eenheid.ingenieur_blauw', 'eenheid.ingenieur_rood'],
    ['eenheid.trebuchet_blauw', 'eenheid.trebuchet_rood'],
    ['eenheid.ballista_blauw', 'eenheid.ballista_rood'],
    ['eenheid.hellebaard_blauw', 'eenheid.hellebaard_rood'],
    ['eenheid.vuurboog_blauw', 'eenheid.vuurboog_rood'],
    ['eenheid.hopboer_blauw', 'eenheid.hopboer_rood'],
    ['eenheid.waard_blauw', 'eenheid.waard_rood'],
    ['eenheid.rutger_blauw', 'eenheid.rutger_rood'],
    ['eenheid.berserker_blauw', 'eenheid.berserker_rood'],
    ['eenheid.visser_blauw', 'eenheid.visser_rood'],
    ['eenheid.mechteld_blauw', 'eenheid.mechteld_rood'],
    ['eenheid.lambrecht_blauw', 'eenheid.lambrecht_rood'],
    ['eenheid.brandt_blauw', 'eenheid.brandt_rood'],
    ['eenheid.beul_blauw', 'eenheid.beul_rood'],
    ['eenheid.ravenmagier_blauw', 'eenheid.ravenmagier_rood'],
    ['eenheid.aleid_blauw', 'eenheid.aleid_rood'],
    ['eenheid.wesseljong_blauw', 'eenheid.wesseljong_rood'],
    ['eenheid.odila_blauw', 'eenheid.odila_rood'],
    ['eenheid.dirk_blauw', 'eenheid.dirk_rood'],
    ['eenheid.morwen_blauw', 'eenheid.morwen_rood'],
    ['eenheid.lysbet_blauw', 'eenheid.lysbet_rood'],
    ['eenheid.hugo_blauw', 'eenheid.hugo_rood'],
    ['eenheid.amara_blauw', 'eenheid.amara_rood'],
    ['eenheid.leeuw_blauw', 'eenheid.leeuw_rood'],
    ['eenheid.pavese_blauw', 'eenheid.pavese_rood'],
    ['eenheid.langboog_blauw', 'eenheid.langboog_rood'],
    ['eenheid.trommel_blauw', 'eenheid.trommel_rood'],
    ['eenheid.huurling_blauw', 'eenheid.huurling_rood'],
    ['eenheid.slinger_blauw', 'eenheid.slinger_rood'],
    ['eenheid.boogruiter_blauw', 'eenheid.boogruiter_rood'],
    ['eenheid.speerwerper_blauw', 'eenheid.speerwerper_rood'],
    ['eenheid.hondenmeester_blauw', 'eenheid.hondenmeester_rood'],
    ['eenheid.hond_blauw', 'eenheid.hond_rood'],
    ['eenheid.ijsmaagd_blauw', 'eenheid.ijsmaagd_rood'],
    ['eenheid.duelist_blauw', 'eenheid.duelist_rood'],
    ['eenheid.gifpop_blauw', 'eenheid.gifpop_rood'],
    ['eenheid.illusionist_blauw', 'eenheid.illusionist_rood'],
    ['eenheid.doornheks_blauw', 'eenheid.doornheks_rood'],
    ['eenheid.ward_blauw', 'eenheid.ward_rood'],
    ['eenheid.geestroeper_blauw', 'eenheid.geestroeper_rood'],
    ['eenheid.mortier_blauw', 'eenheid.mortier_rood'],
    ['eenheid.brugwagen_blauw', 'eenheid.brugwagen_rood'],
    ['eenheid.rookwagen_blauw', 'eenheid.rookwagen_rood'],
    ['eenheid.schichtwagen_blauw', 'eenheid.schichtwagen_rood'],
    ['eenheid.veldsmidse_blauw', 'eenheid.veldsmidse_rood'],
    ['eenheid.grachtgraver_blauw', 'eenheid.grachtgraver_rood'],
    ['eenheid.zwarelansier_blauw', 'eenheid.zwarelansier_rood'],
    ['eenheid.verkenner_blauw', 'eenheid.verkenner_rood'],
    ['eenheid.schaduwruiter_blauw', 'eenheid.schaduwruiter_rood'],
  ].map(([blauw, rood]) => {
    const paar = {};
    for (const [team, naam] of [[0, blauw], [1, rood]]) {
      let a = null; let v = -1;
      Object.defineProperty(paar, team, { get: () => (a && v === assetVersie ? a : (v = assetVersie, a = assets.haal(naam))), enumerable: true });
    }
    // 2 = de bondgenoot in samen Endless (eigenaar 3): zijn eigen kleur als die er is (blauw + '_bond'), anders blauw.
    const bondNaam = blauw.replace(/_blauw$/, '_bond');
    let ab = null; let vb = -1;
    Object.defineProperty(paar, 2, { get: () => (ab && vb === assetVersie ? ab : (vb = assetVersie, ab = assets.heeft(bondNaam) ? assets.haal(bondNaam) : paar[0])), enumerable: false });
    return paar;
  });
  // De grond (gras, zand, water, aarde) komt uit het doorlopende landschap.
  // Alleen akkers blijven losse tegels (die zijn bewust rechthoekig).
  const landschap = maakLandschap(kaart, profiel);
  const graan = Array.from({ length: aantalLos('l_akker') }, (_, i) => stijlLos('l_akker', i));
  // Sfeer (stap G-A/B): echte slagschaduwen, wind, rook, water, wolken en vogels.
  // Uit te zetten met CONFIG.beeld.sfeer = false, of ?sfeer=uit in de adresbalk.
  const sfeerAan = (new URLSearchParams(location.search).get('sfeer') || (CONFIG.beeld.sfeer === false ? 'uit' : 'aan')) !== 'uit';
  const sfeer = maakSfeer(kaart, landschap, profiel);
  let mistCheck = -10;   // wanneer de mist van Greyford voor het laatst is bijgewerkt
  let wimpels = false;   // windvaantjes op de torens van rood (Zevenwind, level 2)
  const basis = [1, 0, 0, 1, 0, 0];   // de cameratransformatie van dit beeld
  // Zelfbewaking: blijft het beeld langer traag (onder ongeveer 30 beelden per
  // seconde), dan gaat de wind uit. Schaduwen, rook en water blijven.
  let traagTijd = 0;
  let sfeerLicht = false;
  // Hoe sterk de wind elk soort object beweegt (scheefstand in radialen ongeveer).
  const WIEG = new Float32Array(64);
  WIEG[OBJECT.BOOM] = 0.035;
  WIEG[OBJECT.BOOMGAARD] = 0.022;
  WIEG[OBJECT.TARWEVELD] = 0.05;
  WIEG[OBJECT.VLAGGEN] = 0.045;
  let pixelRatio = 1;
  let getekend = 0;
  let inPoort = 0;   // hoeveel eenheden er dit beeld in een poort zaten

  // Per tegel vooraf uitgezocht welk plaatje erbij hoort.
  const aantalTegels = kaart.breedte * kaart.hoogte;
  const grondBeeld = new Array(aantalTegels);
  const randBeelden = new Array(aantalTegels);   // zachte randen van buren, of null
  const objectBeeld = new Array(aantalTegels);
  // Alle slagschaduwen samen, één keer vooraf getekend op een eigen doek
  // (op halve grootte: dat scheelt geheugen en maakt de rand zacht).
  const SCHADUW_SCHAAL = 0.5;
  const wereldLinks = -kaart.hoogte * HALVE_BREEDTE;
  const wereldBreed = (kaart.breedte + kaart.hoogte) * HALVE_BREEDTE;
  const wereldHoog = (kaart.breedte + kaart.hoogte) * HALVE_HOOGTE;
  const schaduwDoek = document.createElement('canvas');
  schaduwDoek.width = Math.ceil(wereldBreed * SCHADUW_SCHAAL);
  schaduwDoek.height = Math.ceil(wereldHoog * SCHADUW_SCHAAL);

  // De omtrek om een stel punten heen, voor de vorm van een slagschaduw.
  function omhulsel(punten) {
    const p = punten.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const kruis = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const onder = [];
    for (const punt of p) {
      while (onder.length >= 2 && kruis(onder[onder.length - 2], onder[onder.length - 1], punt) <= 0) onder.pop();
      onder.push(punt);
    }
    const boven = [];
    for (const punt of p.reverse()) {
      while (boven.length >= 2 && kruis(boven[boven.length - 2], boven[boven.length - 1], punt) <= 0) boven.pop();
      boven.push(punt);
    }
    return onder.slice(0, -1).concat(boven.slice(0, -1));
  }

  // Welke variant van een kasteeldeel past bij zijn buren. Bij een muur is
  // dat het masker zelf (16 varianten). Een poort heeft er twee: loopt de
  // muur van linksboven naar rechtsonder (buren op 2 en 8), dan zit de
  // doorgang in het linker zijvlak. Bij twijfel telt de kant met de
  // meeste buren, zodat de poort goed blijft staan als je ernaast sloopt.
  function variantBijBuren(asset, masker) {
    if (asset.kies !== 'poort') return masker;
    const langsX = (masker & 2 ? 1 : 0) + (masker & 8 ? 1 : 0);
    const langsY = (masker & 1 ? 1 : 0) + (masker & 4 ? 1 : 0);
    return langsX > langsY ? 1 : 0;
  }

  // Kiest per tegel de variant: bij land een willekeurige, bij muren de
  // variant die past bij de buren. Opnieuw aanroepen als de kaart verandert.
  function kiesPlaatjes() {
    const kies = (asset, x, y, extra) => {
      if (asset && asset.kies === 'dijk') { const v = asset.maak(dijkSleutel(kaart, x, y)); v.spreiding = 0; return v; }
      if (!asset || !asset.varianten) return asset;
      const nummer = asset.kies === 'toeval'
        ? Math.floor(tegelToeval(x, y, extra) * asset.varianten.length)
        : variantBijBuren(asset, aansluiting(kaart, x, y));
      const variant = asset.varianten[nummer];
      variant.spreiding = asset.spreiding;
      return variant;
    };
    // De vier buren van een tegel, in de volgorde van de randen:
    // rechtsboven, rechtsonder, linksonder, linksboven.
    const buren = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const schaduwen = new Path2D();
    for (let y = 0; y < kaart.hoogte; y++) {
      for (let x = 0; x < kaart.breedte; x++) {
        const i = y * kaart.breedte + x;
        const eigen = grond[kaart.grond[i]];
        grondBeeld[i] = kies(eigen, x, y, 3);
        objectBeeld[i] = kies(objectOp(i), x, y, 4) || null;

        // Grond met een hogere rang loopt met een zachte rand over deze tegel.
        let randen = null;
        for (let r = 0; r < 4; r++) {
          const bx = x + buren[r][0];
          const by = y + buren[r][1];
          if (bx < 0 || by < 0 || bx >= kaart.breedte || by >= kaart.hoogte) continue;
          const buurGrond = kaart.grond[by * kaart.breedte + bx];
          const buur = grond[buurGrond];
          if (buur.soort === eigen.soort || buur.rang <= eigen.rang) continue;
          // Het landschap tekent de zachte randen zelf; alleen rond akkers blijven ze nodig.
          if (buurGrond !== GROND.AKKER && kaart.grond[i] !== GROND.AKKER) continue;
          if (!randen) randen = [];
          randen.push(buur.randen[r][Math.floor(tegelToeval(x, y, 5 + r) * buur.randen[r].length)]);
        }
        // Het landschap tekent de zachte randen zelf; alleen rond akkers blijven ze nodig.
        randBeelden[i] = randen;

        // Slagschaduw: de voet van het object, opgeschoven naar linksboven.
        // (Met sfeer aan komt de schaduw uit het plaatje zelf, zie onder.)
        const hoog = !sfeerAan && objectOp(i) && objectOp(i).kies !== 'dijk' ? objectOp(i).hoogte : 0;
        if (hoog > 0) {
          const wx = (x - y) * HALVE_BREEDTE;
          const wy = (x + y) * HALVE_HOOGTE;
          const voet = [[wx, wy], [wx + HALVE_BREEDTE, wy + HALVE_HOOGTE], [wx, wy + TEGEL_HOOGTE], [wx - HALVE_BREEDTE, wy + HALVE_HOOGTE]];
          const dx = -0.62 * hoog;
          const dy = -0.14 * hoog;
          const vorm = omhulsel(voet.concat(voet.map(([px, py]) => [px + dx, py + dy])));
          vorm.forEach(([px, py], k) => (k ? schaduwen.lineTo(px, py) : schaduwen.moveTo(px, py)));
          schaduwen.closePath();
        }
      }
    }
    // Eén vorm voor alle schaduwen: waar ze overlappen wordt het niet
    // dubbel donker.
    const sctx = schaduwDoek.getContext('2d');
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, schaduwDoek.width, schaduwDoek.height);
    sctx.setTransform(SCHADUW_SCHAAL, 0, 0, SCHADUW_SCHAAL, -wereldLinks * SCHADUW_SCHAAL, 0);
    sctx.fillStyle = '#140e04';
    sctx.fill(schaduwen);
    if (!sfeerAan) return;
    // Echte slagschaduwen (0.235.0): het licht komt van linksboven, net als op de 3D-modellen, dus alles op hoogte h
    // valt ZON_X * h naar rechts. Een boom geeft een ronde of spitse schaduw, een gebouw die van zijn voet en hoogte.
    // Alles in één vorm, zodat overlappende schaduwen niet dubbel donker worden.
    const vormen = new Path2D(), HH = HALVE_HOOGTE;
    const ring = (mx, my, r, h) => Array.from({ length: 14 }, (_, k) => [mx + Math.cos(k * 0.449) * r + ZON_X * h, my + Math.sin(k * 0.449) * r * 0.5 + ZON_Y * h]);
    const vlak = (punten) => { omhulsel(punten).forEach(([px, py], k) => (k ? vormen.lineTo(px, py) : vormen.moveTo(px, py))); vormen.closePath(); };
    for (let y = 0; y < kaart.hoogte; y++) {
      for (let x = 0; x < kaart.breedte; x++) {
        const i = y * kaart.breedte + x, o = objectBeeld[i];
        if (!o || !o.beeld || o.geenSchaduw) continue;
        const mx = (x - y) * HALVE_BREEDTE + (o.spreiding ? (tegelToeval(x, y, 1) - 0.5) * 2 * o.spreiding : 0);
        const my = (x + y) * HH + HH + (o.spreiding ? (tegelToeval(x, y, 2) - 0.5) * o.spreiding : 0), s = o.schaduw;
        if (s) {
          if (s.onder) vlak([...ring(mx, my, 3, 0), ...ring(mx, my, 2.4, s.onder)]);
          vlak([...ring(mx, my, s.r, s.onder || 0), ...ring(mx, my, s.punt ? 2 : s.r * 0.7, s.h)]);
          continue;
        }
        const h = Math.min(o.ay - 24, (objectOp(i) && objectOp(i).hoogte) || o.ay - 30);
        if (h <= 0) continue;
        const muur = objectOp(i) && objectOp(i).kies === 'masker', br = HALVE_BREEDTE * (muur ? 1 : 0.84), voet = [[mx, my - br / 2], [mx + br, my], [mx, my + br / 2], [mx - br, my]];
        vlak([...voet, ...voet.map(([px, py]) => [mx + (px - mx) * (muur ? 1 : 0.7) + ZON_X * h, my + (py - my) * (muur ? 1 : 0.7) + ZON_Y * h])]);
      }
    }
    sctx.fill(vormen);
    sctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  kiesPlaatjes();
  landschap.herbouw();
  sfeer.herbouw();

  // --- Bomen vellen en wegslepen (alleen beeld) ------------------------------
  const boomAsset = objecten[OBJECT.BOOM];
  // Het plaatje van de boom die op (x, y) stond, en zijn verschuiving.
  function boomOp(x, y) {
    const o = boomAsset && boomAsset.varianten
      ? boomAsset.varianten[Math.floor(tegelToeval(x, y, 4) * boomAsset.varianten.length)]
      : boomAsset;
    const sp = boomAsset && boomAsset.spreiding ? boomAsset.spreiding : 0;
    return { o, dx: sp ? (tegelToeval(x, y, 1) - 0.5) * 2 * sp : 0, dy: sp ? (tegelToeval(x, y, 2) - 0.5) * sp : 0 };
  }
  const sleeptBoom = (e) => e.houding === 'last' && e.werk && e.werk.beroep && e.werk.beroep.ruimtOp;
  // Richting waarin de hakker loopt (op het scherm, in radialen). Staat hij
  // stil, dan houden we de laatste richting aan.
  function sleepRichting(e) {
    const mx = e.x - e.vorigeX;
    const my = e.y - e.vorigeY;
    const sx = mx - my;
    const sy = (mx + my) / 2;
    if (Math.abs(sx) + Math.abs(sy) > 1e-4) e.sleepHoek = Math.atan2(sy, sx);
    if (e.sleepHoek === undefined) e.sleepHoek = e.kijkt < 0 ? Math.PI : 0;
    return e.sleepHoek;
  }
  // De boom ligt achter de hakker: de stam in zijn hand, de kruin over de grond.
  function tekenSleepboom(e, i, px, py, hoek, nu) {
    const b = boomOp(0, 0).o;
    if (!b || !b.beeld) return;
    const draai = hoek - Math.PI / 2 + Math.sin(nu / 110 + i) * 0.05;
    ctx.translate(px - Math.cos(hoek) * 3, py - 4);
    ctx.scale(0.72, 0.72 * 0.8);
    ctx.rotate(draai);
    ctx.drawImage(b.beeld, -b.ax, -b.ay, b.b, b.h);
    ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]);
  }
  // Een gevelde boom valt om: eerst langzaam, dan steeds sneller, een kleine
  // stuit en een stofwolk. Daarna pakt de hakker hem op.
  function tekenBoomval(f, nu, l, b, r, o) {
    const wx = (f.x - f.y) * HALVE_BREEDTE;
    const wy = (f.x + f.y) * HALVE_HOOGTE;
    if (wx < l || wx > r || wy < b || wy > o + 80) return;
    const { o: boom, dx, dy } = boomOp(f.x, f.y);
    if (!boom || !boom.beeld) return;
    const leeftijd = nu - f.van;
    const VAL = 700;
    const p = Math.min(1, leeftijd / VAL);
    let hoek = (Math.PI / 2) * 0.9 * p * p;
    if (leeftijd > VAL) hoek -= 0.1 * Math.sin((leeftijd - VAL) / 45) * Math.exp(-(leeftijd - VAL) / 110);
    const voetX = wx + dx;
    const voetY = wy + TEGEL_HOOGTE + dy - 2;
    ctx.globalAlpha = Math.max(0, Math.min(1, (f.duur - leeftijd) / 150));
    ctx.translate(voetX, voetY);
    ctx.scale(1, 1 - 0.25 * p);   // liggend wordt hij platter (de grond loopt schuin weg)
    ctx.rotate(f.kant * hoek);
    ctx.drawImage(boom.beeld, -boom.ax, -boom.ay, boom.b, boom.h);
    ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]);
    // Stof bij het neerkomen
    if (leeftijd > VAL - 40) {
      const s = Math.min(1, (leeftijd - VAL + 40) / 450);
      for (let k = 0; k < 6; k++) {
        const afstand = 8 + k * 7;
        ctx.fillStyle = `rgba(214, 198, 160, ${0.5 * (1 - s)})`;
        ctx.beginPath();
        ctx.arc(voetX + f.kant * afstand, voetY - 3 - s * 6 - (k % 2) * 2, 2.5 + s * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Werkgeheugen voor de zichtbare eenheden, steeds hergebruikt.
  const zichtbaar = new Uint16Array(MAX_EENHEDEN);     // nummers van zichtbare eenheden
  const diepte = new Float32Array(MAX_EENHEDEN);       // per eenheid
  const plekX = new Float32Array(MAX_EENHEDEN);        // wereldpixels
  const plekY = new Float32Array(MAX_EENHEDEN);
  const opDiepte = (a, b) => diepte[a] - diepte[b];

  // Een gekleurde ruit op de plek van een tegel. wy is de bovenste punt.
  // Een levensbalkje: groen, geel als het minder wordt, rood als het bijna op is.
  function balk(wx, wy, breed, deel) {
    const vol = Math.max(0, Math.min(1, deel));
    ctx.fillStyle = 'rgba(12, 10, 8, 0.75)';
    ctx.fillRect(wx - breed / 2 - 1, wy - 1, breed + 2, 4.5);
    ctx.fillStyle = vol > 0.5 ? '#74d46c' : vol > 0.25 ? '#e8c14a' : '#e2604e';
    ctx.fillRect(wx - breed / 2, wy, breed * vol, 2.5);
  }

  let doorzicht = false;   // het oog: gebouwen en bomen doorzichtig (stap 35)

  function ruit(wx, wy, vulling, rand) {
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + HALVE_BREEDTE, wy + HALVE_HOOGTE);
    ctx.lineTo(wx, wy + TEGEL_HOOGTE);
    ctx.lineTo(wx - HALVE_BREEDTE, wy + HALVE_HOOGTE);
    ctx.closePath();
    ctx.fillStyle = vulling;
    ctx.fill();
    ctx.lineWidth = 1.5 / camera.zoom;
    ctx.strokeStyle = rand;
    ctx.stroke();
  }

  // Maakt de schim van wat je wilt bouwen of slopen. tegels is een lijst
  // van { x, y, ok }. Bij bouwen krijgt elke goede tegel het plaatje dat
  // past bij zijn buren, alsof het er al staat.
  function maakSchim(soort, tegels, sloop) {
    const inSchim = new Set(tegels.filter((t) => t.ok).map((t) => t.y * kaart.breedte + t.x));
    const lijst = tegels.map((t) => {
      let beeld = null;
      if (!sloop && t.ok) {
        const asset = objecten[soort];
        // Een gebouw met losse varianten (huis, hut) kiest op toeval, net als het echte gebouw; alleen
        // muren, torens en poorten kiezen op hun buren. Zonder dit gaf een huis naast een ander huis
        // een nummer buiten de lijst en dus een foutmelding bij het tekenen van de schim.
        if (asset.varianten) {
          const nummer = asset.kies === 'toeval'
            ? Math.floor(tegelToeval(t.x, t.y, 4) * asset.varianten.length)
            : variantBijBuren(asset, aansluiting(kaart, t.x, t.y, soort, (bx, by) => inSchim.has(by * kaart.breedte + bx)));
          beeld = asset.varianten[nummer] || asset.varianten[0];
        } else beeld = asset;
      }
      return { x: t.x, y: t.y, ok: t.ok, beeld };
    });
    lijst.sort((a, b) => a.x + a.y - (b.x + b.y));   // van achter naar voren
    return { sloop: !!sloop, tegels: lijst };
  }

  // Past het tekenvlak aan het scherm aan (ook na draaien van de telefoon).
  function pasGrootteAan() {
    const breedte = canvas.clientWidth || window.innerWidth;
    const hoogte = canvas.clientHeight || window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, CONFIG.beeld.maxPixelRatio);
    canvas.width = Math.round(breedte * pixelRatio);
    canvas.height = Math.round(hoogte * pixelRatio);
    camera.breedte = breedte;
    camera.hoogte = hoogte;
    camera.zetZoom(camera.zoom);   // na draaien kan de ondergrens van het uitzoomen anders zijn
    camera.begrens();
  }

  // tussenstand: 0 tot 1, hoe ver we zijn tussen twee rekenstappen.
  // Patronen voor de terrassen van level 9: sneeuw, een platgetreden pad, rots en keien van de brug.
  // Eén keer gemaakt; ze liggen vast in de wereld, dus naast elkaar lopen ze naadloos door.
  let terrasPat = null;
  function terrasPatronen() {
    if (terrasPat) return terrasPat;
    const maak = (b, h, vul) => {
      const c = document.createElement('canvas');
      c.width = b; c.height = h;
      const g = c.getContext('2d');
      vul(g, b, h);
      return ctx.createPattern(c, 'repeat');
    };
    let zaad = 7;
    const rnd = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; };
    const vlekken = (g, b, h, n, kleuren, rMin, rMax) => {
      for (let k = 0; k < n; k++) {
        g.fillStyle = kleuren[Math.floor(rnd() * kleuren.length)];
        const r = rMin + rnd() * (rMax - rMin);
        const x = rnd() * b; const y = rnd() * h;
        for (const [ox, oy] of [[0, 0], [b, 0], [-b, 0], [0, h], [0, -h]]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.55, 0, 0, Math.PI * 2); g.fill(); }
      }
    };
    // Level 10 (Mournkeep, kaart.terrasStijl 'rouw'): zwart basalt, natte as en modder in plaats van sneeuw.
    if (kaart.terrasStijl === 'rouw') {
      terrasPat = {
        sneeuw: maak(128, 64, (g, b, h) => {
          g.fillStyle = '#3f3d3c'; g.fillRect(0, 0, b, h);
          vlekken(g, b, h, 40, ['rgba(70, 66, 62, 0.45)', 'rgba(28, 27, 28, 0.4)', 'rgba(84, 88, 70, 0.25)'], 4, 14);
          vlekken(g, b, h, 60, ['rgba(18, 18, 20, 0.5)', 'rgba(110, 106, 100, 0.45)'], 0.5, 1.4);
          vlekken(g, b, h, 8, ['rgba(120, 130, 150, 0.18)'], 3, 7);   // plassen
        }),
        pad: maak(128, 64, (g, b, h) => {
          g.fillStyle = '#4b433b'; g.fillRect(0, 0, b, h);
          vlekken(g, b, h, 30, ['rgba(36, 30, 26, 0.45)', 'rgba(96, 86, 74, 0.35)'], 3, 9);
          vlekken(g, b, h, 90, ['rgba(22, 20, 18, 0.55)', 'rgba(120, 112, 100, 0.5)'], 0.6, 1.6);
          vlekken(g, b, h, 6, ['rgba(130, 140, 160, 0.22)'], 2, 5);
        }),
        rots: maak(64, 64, (g, b, h) => {
          g.fillStyle = '#1f2024'; g.fillRect(0, 0, b, h);
          for (let y = 3; y < h; y += 7 + Math.floor(rnd() * 5)) {
            g.strokeStyle = 'rgba(6, 6, 8, 0.6)'; g.lineWidth = 1.2;
            g.beginPath();
            for (let x = 0; x <= b; x += 8) g.lineTo(x, y + Math.sin((x / b) * Math.PI * 2) * 1.5);
            g.stroke();
            g.strokeStyle = 'rgba(80, 84, 96, 0.3)'; g.lineWidth = 0.8;
            g.beginPath();
            for (let x = 0; x <= b; x += 8) g.lineTo(x, y + 1.3 + Math.sin((x / b) * Math.PI * 2) * 1.5);
            g.stroke();
          }
          vlekken(g, b, h, 40, ['rgba(60, 64, 76, 0.4)', 'rgba(8, 8, 10, 0.5)', 'rgba(40, 52, 36, 0.3)'], 1, 4);
          g.strokeStyle = 'rgba(4, 4, 6, 0.7)'; g.lineWidth = 1;
          for (let k = 0; k < 5; k++) { const x = rnd() * b; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 8); g.stroke(); }
        }),
        keien: maak(32, 16, (g, b, h) => {
          g.fillStyle = '#2c2926'; g.fillRect(0, 0, b, h);
          for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
            const x = k * 8 + (r % 2) * 4; const y = r * 4;
            g.fillStyle = ['#4e4944', '#45403b', '#57524c'][Math.floor(rnd() * 3)];
            for (const ox of [0, b]) { g.beginPath(); g.ellipse(x + 3.5 - ox, y + 2, 3.4, 1.6, 0, 0, Math.PI * 2); g.fill(); }
          }
        }),
        brugWand: maak(32, 32, (g, b, h) => {
          g.fillStyle = '#26231f'; g.fillRect(0, 0, b, h);
          g.fillStyle = '#3c3833';
          for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) g.fillRect(k * 11 + (r % 2) * 5 + 1, r * 8 + 1, 9, 6);
        }),
      };
      return terrasPat;
    }
    terrasPat = {
      sneeuw: maak(128, 64, (g, b, h) => {
        g.fillStyle = '#e4e9f0'; g.fillRect(0, 0, b, h);
        vlekken(g, b, h, 40, ['rgba(200, 210, 225, 0.35)', 'rgba(255, 255, 255, 0.55)', 'rgba(185, 198, 216, 0.25)'], 4, 14);
        vlekken(g, b, h, 50, ['rgba(160, 172, 190, 0.35)', 'rgba(255, 255, 255, 0.9)'], 0.5, 1.4);
      }),
      pad: maak(128, 64, (g, b, h) => {
        g.fillStyle = '#9d958a'; g.fillRect(0, 0, b, h);
        vlekken(g, b, h, 30, ['rgba(120, 112, 102, 0.45)', 'rgba(178, 170, 160, 0.4)'], 3, 9);
        vlekken(g, b, h, 90, ['rgba(80, 74, 68, 0.55)', 'rgba(200, 194, 186, 0.6)'], 0.6, 1.6);
        vlekken(g, b, h, 6, ['rgba(232, 237, 244, 0.55)'], 2, 5);
        vlekken(g, b, h, 40, ['rgba(236, 240, 246, 0.7)'], 0.4, 1.1);
      }),
      rots: maak(64, 64, (g, b, h) => {
        g.fillStyle = '#353943'; g.fillRect(0, 0, b, h);
        // Lagen in de rots, licht golvend.
        for (let y = 3; y < h; y += 7 + Math.floor(rnd() * 5)) {
          g.strokeStyle = 'rgba(20, 22, 28, 0.55)'; g.lineWidth = 1.2;
          g.beginPath();
          for (let x = 0; x <= b; x += 8) g.lineTo(x, y + Math.sin((x / b) * Math.PI * 2) * 1.5);
          g.stroke();
          g.strokeStyle = 'rgba(110, 116, 128, 0.35)'; g.lineWidth = 0.8;
          g.beginPath();
          for (let x = 0; x <= b; x += 8) g.lineTo(x, y + 1.3 + Math.sin((x / b) * Math.PI * 2) * 1.5);
          g.stroke();
        }
        vlekken(g, b, h, 40, ['rgba(90, 96, 108, 0.45)', 'rgba(22, 24, 30, 0.45)'], 1, 4);
        g.strokeStyle = 'rgba(15, 16, 20, 0.6)'; g.lineWidth = 1;
        for (let k = 0; k < 5; k++) { const x = rnd() * b; const y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 8); g.stroke(); }
      }),
      keien: maak(32, 16, (g, b, h) => {
        g.fillStyle = '#5c5751'; g.fillRect(0, 0, b, h);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
          const x = k * 8 + (r % 2) * 4; const y = r * 4;
          g.fillStyle = ['#8a837b', '#7b746c', '#958e85'][Math.floor(rnd() * 3)];
          for (const ox of [0, b]) { g.beginPath(); g.ellipse(x + 3.5 - ox, y + 2, 3.4, 1.6, 0, 0, Math.PI * 2); g.fill(); }
        }
        vlekken(g, b, h, 3, ['rgba(236, 240, 246, 0.8)'], 1.5, 3);
      }),
      brugWand: maak(32, 32, (g, b, h) => {
        g.fillStyle = '#4a4540'; g.fillRect(0, 0, b, h);
        g.fillStyle = '#6a645d';
        for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) g.fillRect(k * 11 + (r % 2) * 5 + 1, r * 8 + 1, 9, 6);
      }),
    };
    return terrasPat;
  }

  // Sneeuwstorm: een doek zo groot als het scherm. Wit met een vleug blauw; waar je mannen staan
  // wordt een gat gesneden (zicht in tegels), bij een ziener een groot gat (zijn zienerbereik).
  let stormDoek = null;
  // De ring waar je soldaten heen stuurt (0.141.0): een donkere rand onder het geel, zodat hij ook op sneeuw te zien is.
  function doelRing(wx, wy, deel, aanval) {
    const a = Math.min(1, deel * 1.5);
    const rx = 8 + 12 * (1 - deel);
    const ry = 4 + 6 * (1 - deel);
    ctx.beginPath();
    ctx.ellipse(wx, wy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(40, 30, 10, ${0.55 * a})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${aanval ? '255, 120, 100' : '255, 222, 90'}, ${a})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function tekenStorm(sterkte, zicht, t, eenheden) {
    if (!stormDoek || stormDoek.width !== canvas.width || stormDoek.height !== canvas.height) {
      if (stormDoek) { stormDoek.width = 0; stormDoek.height = 0; }   // geheugen meteen terug (iPhone)
      stormDoek = document.createElement('canvas');
      stormDoek.width = canvas.width;
      stormDoek.height = canvas.height;
    }
    const d = stormDoek.getContext('2d');
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, stormDoek.width, stormDoek.height);
    d.fillStyle = `rgba(226, 233, 242, ${0.86 * sterkte})`;
    d.fillRect(0, 0, stormDoek.width, stormDoek.height);
    d.globalCompositeOperation = 'destination-out';
    const schaal = basis[0];
    for (const e of eenheden) {
      if (e.team !== 0 || e.dood || e.klimt) continue;
      const r = (e.soort === SOORT.ZIENER ? 10 : zicht) * HALVE_BREEDTE * schaal * 1.05;
      const wx = (e.x - e.y) * HALVE_BREEDTE;
      const wy = (e.x + e.y) * HALVE_HOOGTE - (e.hoogte || 0);
      const px = basis[0] * wx + basis[4];
      const py = basis[3] * wy + basis[5];
      if (px < -r || py < -r || px > stormDoek.width + r || py > stormDoek.height + r) continue;
      d.save();
      d.translate(px, py);
      d.scale(1, 0.55);
      const g = d.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
      g.addColorStop(0, 'rgba(0, 0, 0, 1)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      d.fillStyle = g;
      d.beginPath();
      d.arc(0, 0, r, 0, Math.PI * 2);
      d.fill();
      d.restore();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(stormDoek, 0, 0);
    // Jagende sneeuw: schuine strepen die over het scherm waaien, overal (ook in je zicht)
    const W = canvas.width;
    const H = canvas.height;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 * sterkte})`;
    ctx.lineWidth = Math.max(1, W / 900);
    ctx.beginPath();
    for (let i = 0; i < 160; i++) {
      const z = ((i * 7919) % 1000) / 1000;
      const snel = 0.35 + z * 0.65;
      const x = (((i * 3571) % W) + t * 900 * snel) % (W + 200) - 100;
      const y = (((i * 1597) % H) + t * 260 * snel + Math.sin(t * 2 + i) * 12) % H;
      const L = (18 + z * 30) * (W / 1700);
      ctx.moveTo(x, y);
      ctx.lineTo(x - L, y - L * 0.28);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 0.205.0 Fortifications: wie kijkt er (eigenaar 1, of 2 voor de gast in een duel)? Verborgen kuilen van de ander zie je niet.
  let kijker = 1;
  let landschapOud = 0;   // na nieuw water in een gracht: het landschap even later opnieuw (dan stroomt het water mooi rond)
  const vestingRuit = (wx, wy, f = 1) => {
    ctx.beginPath();
    ctx.moveTo(wx, wy + HALVE_HOOGTE * (1 - f));
    ctx.lineTo(wx + HALVE_BREEDTE * f, wy + HALVE_HOOGTE);
    ctx.lineTo(wx, wy + HALVE_HOOGTE * (1 + f));
    ctx.lineTo(wx - HALVE_BREEDTE * f, wy + HALVE_HOOGTE);
    ctx.closePath();
  };
  function tekenVesting(staat, minX, maxX, minY, maxY, zl, zr, zb, zo, t) {
    let natZonderLandschap = false;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const wx = (x - y) * HALVE_BREEDTE;
        const wy = (x + y) * HALVE_HOOGTE;
        if (wx < zl || wx > zr || wy < zb || wy > zo) continue;
        const i = y * kaart.breedte + x;
        const g = kaart.greppel ? kaart.greppel[i] : 0;
        if (g === 1 || g === 3) {
          // droge gracht: donkere aarde met een rand; een dam is lichter en vlak
          vestingRuit(wx, wy, 1);
          ctx.fillStyle = g === 3 ? '#8a6c46' : '#5b4330';
          ctx.fill();
          if (g === 1) {
            vestingRuit(wx, wy + 2, 0.72);
            ctx.fillStyle = '#3d2c1e';
            ctx.fill();
          } else {
            ctx.strokeStyle = 'rgba(255,240,200,0.25)';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(wx - HALVE_BREEDTE * 0.5, wy + HALVE_HOOGTE * 0.9); ctx.lineTo(wx + HALVE_BREEDTE * 0.5, wy + HALVE_HOOGTE * 1.1); ctx.stroke();
          }
        } else if (g === 2 && landschap.soortOp(wx, wy + HALVE_HOOGTE) !== 0) {
          // water dat het landschap nog niet kent: een vlak water met een glinstering
          natZonderLandschap = true;
          vestingRuit(wx, wy, 1);
          ctx.fillStyle = '#4a3726';
          ctx.fill();
          vestingRuit(wx, wy + 1, 0.86);
          ctx.fillStyle = '#2f6f94';
          ctx.fill();
          ctx.strokeStyle = 'rgba(220,240,255,0.45)';
          ctx.lineWidth = 0.8;
          const s = Math.sin(t * 2 + x * 0.7 + y * 0.4) * 3;
          ctx.beginPath(); ctx.moveTo(wx - 7 + s, wy + HALVE_HOOGTE); ctx.lineTo(wx + 3 + s, wy + HALVE_HOOGTE - 1.5); ctx.stroke();
        }
        const v = kaart.val ? kaart.val[i] : 0;
        if (v && (v === OBJECT.KRAAIENPOOT || kaart.valVan[i] === kijker || (kijker === 1 && kaart.valVan[i] === 3) || (kaart.valZien && kaart.valZien[i]))) {   // kraaienpoten ziet iedereen, een kuil alleen wie hem heeft
          const o = objecten[v];
          if (o && o.beeld) {
            if (kaart.valVan[i] !== kijker && !(kijker === 1 && kaart.valVan[i] === 3)) ctx.globalAlpha = 0.9;
            ctx.drawImage(o.beeld, wx - o.ax, wy + TEGEL_HOOGTE - o.ay, o.b, o.h);
            ctx.globalAlpha = 1;
          }
        }
      }
    }
    // Voorbeeld van een nieuwe gracht: groen kan, rood niet.
    if (staat.grachtLijn) {
      for (const tg of staat.grachtLijn) {
        const wx = (tg.x - tg.y) * HALVE_BREEDTE;
        const wy = (tg.x + tg.y) * HALVE_HOOGTE;
        vestingRuit(wx, wy, 0.92);
        ctx.fillStyle = tg.ok ? 'rgba(90, 200, 110, 0.28)' : 'rgba(220, 70, 60, 0.28)';
        ctx.fill();
        ctx.strokeStyle = tg.ok ? 'rgba(120, 230, 140, 0.9)' : 'rgba(240, 90, 80, 0.9)';
        ctx.setLineDash([3, 2]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (natZonderLandschap) {
      if (!landschapOud) landschapOud = performance.now();
      else if (performance.now() - landschapOud > 1500) { landschapOud = 0; landschap.herbouw(); }
    } else landschapOud = 0;
  }

  function teken(staat, tussenstand) {
    const hekNuTijd = performance.now();
    hekDt = hekTijd ? Math.min(0.1, (hekNuTijd - hekTijd) / 1000) : 0;
    hekTijd = hekNuTijd;
    const nu = performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = CONFIG.beeld.achtergrond;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Vanaf hier tekenen we in wereldpixels; de camera regelt de rest.
    const schaal = camera.zoom * pixelRatio;
    basis[0] = schaal;
    basis[3] = schaal;
    basis[4] = Math.round(canvas.width / 2 - camera.x * schaal);
    basis[5] = Math.round(canvas.height / 2 - camera.y * schaal);
    ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]);
    const t = nu / 1000;   // seconden, voor wind, rook en water
    const nachtNu = staat.nacht ? Math.min(1, staat.nacht()) : 0;
    const zon = 1 - nachtNu;   // schaduwen en wolken verdwijnen in het donker
    if (sfeerAan && !sfeerLicht && hekDt > 0) {
      traagTijd = hekDt > 0.034 ? traagTijd + hekDt : Math.max(0, traagTijd - hekDt * 2);
      if (traagTijd > 4) sfeerLicht = true;
    }
    ctx.imageSmoothingEnabled = !CONFIG.beeld.pixelArt;

    // Welk stuk van de wereld is in beeld?
    const linksBoven = camera.schermNaarWereld(0, 0);
    const rechtsOnder = camera.schermNaarWereld(camera.breedte, camera.hoogte);
    const zichtLinks = linksBoven.x - HALVE_BREEDTE - 8;
    const zichtRechts = rechtsOnder.x + HALVE_BREEDTE + 8;
    const zichtBoven = linksBoven.y - TEGEL_HOOGTE;
    const zichtOnder = rechtsOnder.y + RUIMTE_ONDER;
    const grondOnder = rechtsOnder.y + 2;

    // Welke tegels kunnen daarin liggen?
    const h1 = wereldNaarRaster(zichtLinks, zichtBoven);
    const h2 = wereldNaarRaster(zichtRechts, zichtBoven);
    const h3 = wereldNaarRaster(zichtLinks, zichtOnder);
    const h4 = wereldNaarRaster(zichtRechts, zichtOnder);
    const minX = Math.max(0, Math.floor(Math.min(h1.x, h2.x, h3.x, h4.x)));
    const maxX = Math.min(kaart.breedte - 1, Math.ceil(Math.max(h1.x, h2.x, h3.x, h4.x)));
    const minY = Math.max(0, Math.floor(Math.min(h1.y, h2.y, h3.y, h4.y)));
    const maxY = Math.min(kaart.hoogte - 1, Math.ceil(Math.max(h1.y, h2.y, h3.y, h4.y)));

    // --- Ronde 1: grond -----------------------------------------------------
    getekend = 0;
    landschap.teken(ctx, zichtLinks, zichtBoven, zichtRechts, grondOnder, camera.zoom);
    if (sfeerAan) sfeer.tekenGlinster(ctx, zichtLinks, zichtBoven, zichtRechts, grondOnder, t);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const wx = (x - y) * HALVE_BREEDTE;   // bovenste punt van de ruit
        const wy = (x + y) * HALVE_HOOGTE;
        if (wx < zichtLinks || wx > zichtRechts || wy < zichtBoven || wy > grondOnder) continue;
        const i = y * kaart.breedte + x;
        const randen = randBeelden[i];
        if (kaart.grond[i] !== GROND.AKKER && !randen) continue;
        if (kaart.grond[i] === GROND.AKKER) {
          const g = grondBeeld[i];
          ctx.drawImage(g.beeld, wx - g.ax, wy + TEGEL_HOOGTE - g.ay, g.b, g.h);
        }
        if (randen) {
          for (let k = 0; k < randen.length; k++) {
            const r = randen[k];
            ctx.drawImage(r.beeld, wx - r.ax, wy + TEGEL_HOOGTE - r.ay, r.b, r.h);
          }
        }
        // Het graan zelf (0.235.0): rijen halmen als 3D-plaatje op de akker, behalve onder een gebouw.
        if (graan.length && kaart.grond[i] === GROND.AKKER && !objectBeeld[i]) {
          const h = graan[Math.floor(tegelToeval(x, y, 7) * graan.length)];
          ctx.drawImage(h.beeld, wx - h.ax, wy + HALVE_HOOGTE - h.ay, h.b, h.h);
        }
        getekend++;
      }
    }

    // 0.205.0: grachten van de Moat Digger en de vallen van Fortifications, plat op de grond.
    if (kaart.greppel || kaart.val || staat.grachtLijn) tekenVesting(staat, minX, maxX, minY, maxY, zichtLinks, zichtRechts, zichtBoven, grondOnder, t);

    // Slagschaduwen van muren, torens en huizen: het vooraf getekende doek.
    // Alleen het stuk dat in beeld is.
    const sx = Math.max(wereldLinks, linksBoven.x);
    const sy = Math.max(0, linksBoven.y);
    const sb = Math.min(wereldLinks + wereldBreed, rechtsOnder.x) - sx;
    const sh = Math.min(wereldHoog, rechtsOnder.y) - sy;
    if (sb > 0 && sh > 0) {
      ctx.globalAlpha = sfeerAan ? 0.36 * zon : 0.3;
      ctx.drawImage(
        schaduwDoek,
        (sx - wereldLinks) * SCHADUW_SCHAAL, sy * SCHADUW_SCHAAL, sb * SCHADUW_SCHAAL, sh * SCHADUW_SCHAAL,
        sx, sy, sb, sh
      );
      ctx.globalAlpha = 1;
    }

    let doelOpMuur = null;   // een doel boven op de muur tekenen we later, over de muur heen
    let doelRingNu = null;   // de ring van dit beeld; in een sneeuwstorm komt hij nog eens boven de storm (0.141.0)
    // Waar je soldaten heen stuurt: een ring op de grond die kort oplicht.
    // Rood als je ze op een vijand afstuurt.
    if (staat.doel && nu < staat.doel.tot) {
      const wx = (staat.doel.x - staat.doel.y) * HALVE_BREEDTE;
      const wy = (staat.doel.x + staat.doel.y + 1) * HALVE_HOOGTE;
      const deel = (staat.doel.tot - nu) / staat.doel.duur;
      if (staat.doel.hoogte) {
        doelOpMuur = { wx, wy: wy - staat.doel.hoogte, deel };
        doelRingNu = { ...doelOpMuur, aanval: false };
      } else {
        doelRing(wx, wy, deel, staat.doel.aanval);
        doelRingNu = { wx, wy, deel, aanval: staat.doel.aanval };
      }
    }

    // Wie er net gevallen is: een vlek op de grond die langzaam vervaagt.
    // Verlopen effecten gaan hier meteen uit de lijst.
    const effecten = staat.effecten;
    const oliestralen = [];   // de stralen worden pas na de muren getekend, anders zitten ze achter de toren
    if (effecten && effecten.length) {
      let over = 0;
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (nu - f.van >= f.duur) continue;
        effecten[over++] = f;
        // Helden (0.133.0): wat op de grond ligt, onder de eenheden: de gouden ring, Rutgers rode gloed, de strik van Brandt
        // Hugo (0.159.0, groter in 0.178.0): een tunnelgat zo groot als een tegel, met een hoop aarde en een houten stut.
        if (f.soort === 'tunnel') {
          const t = Math.min(1, (nu - f.van) / f.duur);
          const wx0 = (f.x - f.y) * HALVE_BREEDTE;
          const wy0 = (f.x + f.y) * HALVE_HOOGTE;
          const groei = Math.min(1, (nu - f.van) / 500);   // het gat gaat open
          ctx.globalAlpha = Math.min(1, (1 - t) * 8);
          // losgewoelde aarde om het gat
          ctx.fillStyle = 'rgba(92, 64, 36, 0.75)';
          ctx.beginPath(); ctx.ellipse(wx0, wy0 + 1, 27 * groei, 13.5 * groei, 0, 0, Math.PI * 2); ctx.fill();
          // een hoop aarde aan de achterkant
          ctx.fillStyle = '#6b4a2a';
          ctx.beginPath(); ctx.ellipse(wx0 - 15, wy0 - 5, 13 * groei, 7 * groei, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8a6438';
          ctx.beginPath(); ctx.ellipse(wx0 - 17, wy0 - 7.5, 8 * groei, 3.8 * groei, 0, 0, Math.PI * 2); ctx.fill();
          // het gat zelf
          ctx.fillStyle = '#3a2616';
          ctx.beginPath(); ctx.ellipse(wx0 + 2, wy0 + 2, 19 * groei, 9.5 * groei, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0e0905';
          ctx.beginPath(); ctx.ellipse(wx0 + 2, wy0 + 3, 16 * groei, 7.6 * groei, 0, 0, Math.PI * 2); ctx.fill();
          if (groei >= 1) {
            // een houten stut over het gat
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 4.6;
            ctx.beginPath(); ctx.moveTo(wx0 - 12, wy0 + 3); ctx.lineTo(wx0 - 11, wy0 - 12); ctx.lineTo(wx0 + 15, wy0 - 12); ctx.lineTo(wx0 + 16, wy0 + 3); ctx.stroke();
            ctx.strokeStyle = '#8a5e32'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(wx0 - 12, wy0 + 3); ctx.lineTo(wx0 - 11, wy0 - 12); ctx.lineTo(wx0 + 15, wy0 - 12); ctx.lineTo(wx0 + 16, wy0 + 3); ctx.stroke();
            ctx.lineCap = 'butt';
          }
          ctx.globalAlpha = 1;
          continue;
        }
        // Een open tunnel: een stippellijn van omgewoelde aarde van gat tot gat (0.178.0).
        // Hugo die graaft: wat hij al gegraven heeft donker, wat nog komt als dunne gouden stippen.
        if (f.soort === 'tunnellijn' || f.soort === 'graaf') {
          const t = Math.min(1, (nu - f.van) / f.duur);
          const v = f.vakken;
          const px = (k) => ((v[k] % kaart.breedte) - Math.floor(v[k] / kaart.breedte)) * HALVE_BREEDTE;
          const py = (k) => ((v[k] % kaart.breedte) + Math.floor(v[k] / kaart.breedte) + 1) * HALVE_HOOGTE;
          const tot = f.soort === 'graaf' ? Math.min(v.length - 1, Math.floor(f.g.deel)) : v.length - 1;
          ctx.globalAlpha = Math.min(1, (1 - t) * 8);
          ctx.setLineDash([5, 5]);
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(70, 46, 24, 0.7)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(px(0), py(0));
          for (let k = 1; k <= tot; k++) ctx.lineTo(px(k), py(k));
          if (f.soort === 'graaf') ctx.lineTo((f.e.x - f.e.y) * HALVE_BREEDTE, (f.e.x + f.e.y) * HALVE_HOOGTE);
          ctx.stroke();
          if (f.soort === 'graaf') {
            ctx.strokeStyle = 'rgba(243, 211, 122, 0.55)';
            ctx.lineWidth = 2;
            ctx.setLineDash([2, 6]);
            ctx.beginPath();
            ctx.moveTo((f.e.x - f.e.y) * HALVE_BREEDTE, (f.e.x + f.e.y) * HALVE_HOOGTE);
            for (let k = tot + 1; k < v.length; k++) ctx.lineTo(px(k), py(k));
            ctx.stroke();
            // een bult aarde boven Hugo, die meeschuift
            const hx = (f.e.x - f.e.y) * HALVE_BREEDTE;
            const hy = (f.e.x + f.e.y) * HALVE_HOOGTE;
            const w = Math.sin(nu / 90) * 1.2;
            ctx.setLineDash([]);
            ctx.fillStyle = '#5e4024';
            ctx.beginPath(); ctx.ellipse(hx, hy, 11 + w, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8a6438';
            ctx.beginPath(); ctx.ellipse(hx - 1, hy - 1.5, 6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.setLineDash([]);
          ctx.lineCap = 'butt';
          ctx.globalAlpha = 1;
          continue;
        }
        if (f.soort === 'heldring' || f.soort === 'gloed' || f.soort === 'strik' || f.soort === 'inslag') {
          const t = Math.min(1, (nu - f.van) / f.duur);
          const fx = f.e ? f.e.x : f.x;
          const fy = f.e ? f.e.y : f.y;
          if (f.e && (f.e.dood || (f.soort === 'gloed' && !f.e.berserkActief))) continue;
          const wx0 = (fx - fy) * HALVE_BREEDTE;
          const wy0 = (fx + fy) * HALVE_HOOGTE - (f.h || 0);
          if (f.soort === 'heldring') {
            for (let k = 0; k < 2; k++) {
              const u = Math.min(1, t * 1.25 - k * 0.25);
              if (u <= 0) continue;
              const r = 6 + u * (f.straal || 3) * HALVE_BREEDTE;
              ctx.strokeStyle = `rgba(243, 211, 122, ${0.9 * (1 - u)})`;
              ctx.lineWidth = 2.4 - k;
              ctx.beginPath();
              ctx.ellipse(wx0, wy0, r, r / 2, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (f.soort === 'inslag') {
            ctx.strokeStyle = `rgba(235, 245, 255, ${0.8 * (1 - t)})`;
            ctx.fillStyle = `rgba(200, 225, 255, ${0.18 * (1 - t)})`;
            const r = (f.straal || 3) * HALVE_BREEDTE * (0.6 + 0.4 * t);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(wx0, wy0, r, r / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (f.soort === 'gloed') {
            const puls = 0.75 + 0.25 * Math.sin(nu / 120);
            const g = ctx.createRadialGradient(wx0, wy0 - 14, 2, wx0, wy0 - 14, 26);
            g.addColorStop(0, `rgba(255, 50, 25, ${0.6 * puls})`);
            g.addColorStop(1, 'rgba(255, 40, 20, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(wx0, wy0 - 14, 26, 30, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 70, 40, ${0.7 * puls})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(wx0, wy0, 13, 6.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            // De strik: een bruin touw in een lus om de voeten, met een knoop; vervaagt aan het eind
            const a = Math.min(1, (1 - t) * 6);
            ctx.strokeStyle = `rgba(120, 82, 40, ${a})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(wx0, wy0, 8, 4, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(190, 150, 90, ${a})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) { const h = k * 1.05; ctx.moveTo(wx0 + Math.cos(h) * 8, wy0 + Math.sin(h) * 4); ctx.lineTo(wx0 + Math.cos(h + 0.5) * 5, wy0 + Math.sin(h + 0.5) * 2.5); }
            ctx.stroke();
            ctx.fillStyle = `rgba(90, 60, 30, ${a})`;
            ctx.fillRect(wx0 + 6, wy0 - 1, 3, 3);
          }
          continue;
        }
        if (f.soort === 'doorn') {
          // 0.182.0 Thorn Witch: een doornhaag op een tegel, groeit op en verwelkt aan het eind.
          const t = Math.min(1, (nu - f.van) / f.duur);
          const groei = Math.min(1, t * 8) * (t > 0.9 ? (1 - t) * 10 : 1);
          const wx0 = (f.x - f.y) * HALVE_BREEDTE;
          const wy0 = (f.x + f.y) * HALVE_HOOGTE;
          ctx.fillStyle = `rgba(40, 60, 24, ${0.55 * groei})`;
          ctx.beginPath(); ctx.ellipse(wx0, wy0, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(92, 60, 30, ${groei})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 9; k++) {
            const h = k * 0.7 + (f.x * 3 + f.y) % 1;
            const r1 = 4 + (k % 3) * 3.5;
            ctx.moveTo(wx0 + Math.cos(h) * r1, wy0 + Math.sin(h) * r1 * 0.5);
            ctx.quadraticCurveTo(wx0 + Math.cos(h + 0.8) * 6, wy0 - 10 * groei, wx0 + Math.cos(h + 1.6) * r1, wy0 + Math.sin(h + 1.6) * r1 * 0.5 - 4 * groei);
          }
          ctx.stroke();
          ctx.fillStyle = `rgba(70, 130, 50, ${groei})`;
          for (let k = 0; k < 6; k++) { const h = k * 1.1; ctx.fillRect(wx0 + Math.cos(h) * 8 - 1, wy0 - 3 * groei + Math.sin(h) * 3 - 1, 2.2, 1.6); }
          continue;
        }
        if (f.soort === 'plas' || f.soort === 'lijk') {
          const wx0 = (f.x - f.y) * HALVE_BREEDTE;
          const wy0 = (f.x + f.y) * HALVE_HOOGTE;
          if (wx0 < zichtLinks || wx0 > zichtRechts || wy0 < zichtBoven || wy0 > zichtOnder) continue;
          const rest = f.duur - (nu - f.van);
          const vervaag = Math.min(1, rest / 6000);
          if (f.soort === 'plas') {
            const gr = 4 + ((f.van * 7) % 5);
            ctx.fillStyle = `rgba(110, 12, 12, ${0.55 * vervaag})`;
            ctx.beginPath();
            ctx.ellipse(wx0, wy0 + 1, gr, gr * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(150, 20, 18, ${0.4 * vervaag})`;
            ctx.beginPath();
            ctx.ellipse(wx0 + 3, wy0 + 2, gr * 0.5, gr * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.globalAlpha = vervaag;
            ctx.fillStyle = 'rgba(40, 20, 14, 0.4)';
            ctx.beginPath();
            ctx.ellipse(wx0, wy0 + 1, 8, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = f.kleur || '#8a6a4a';
            ctx.fillRect(wx0 - 5, wy0 - 3, 9, 3);
            ctx.fillStyle = '#e0b890';
            ctx.fillRect(wx0 + 4, wy0 - 3.5, 3, 3);
            ctx.fillStyle = '#7a1010';
            ctx.fillRect(wx0 - 2, wy0 - 3, 2.5, 2);
            ctx.globalAlpha = 1;
          }
          continue;
        }
        if (f.soort === 'olie') {
          // Zwarte olie stort uit de moordgaten van de toren in een dikke straal op de soldaat, spat uiteen en blijft even als plas liggen.
          const t = (nu - f.van) / f.duur;
          const wxo = (f.x - f.y) * HALVE_BREEDTE;
          const wyo = (f.x + f.y) * HALVE_HOOGTE;
          const straal = Math.min(1, t / 0.25);          // de straal valt eerst naar beneden
          const uitloop = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);
          // de straal: de olie valt recht omlaag, precies boven de soldaat (links van de toren links, rechts rechts)
          oliestralen.push(() => {
            if (uitloop <= 0) return;
            const top = wyo - 40;
            const voet = wyo - 5;
            const val = top + (voet - top) * straal;
            for (const [br, kl, al] of [[4.4, '#050403', 0.92], [1.8, '#3a3a40', 0.5]]) {
              ctx.globalAlpha = al * uitloop;
              ctx.strokeStyle = kl;
              ctx.lineWidth = br;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(wxo, top);
              ctx.lineTo(wxo, val);
              ctx.stroke();
            }
            // een schuimrandje bovenaan en druppels langs de straal
            ctx.fillStyle = '#050403';
            ctx.globalAlpha = 0.95 * uitloop;
            ctx.beginPath(); ctx.ellipse(wxo, top, 5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
            for (let k = 0; k < 8; k++) {
              const kk = ((k / 8 + t * 1.8) % 1);
              ctx.beginPath();
              ctx.arc(wxo + (k % 2 ? 3.6 : -3.6) * (0.6 + 0.4 * Math.sin(k)), top + (val - top) * kk, 1.3, 0, Math.PI * 2);
              ctx.fill();
            }
          });
          // inslag: spetters en een zwarte plas met glans
          if (straal >= 1) {
            const na = Math.min(1, (t - 0.25) / 0.3);
            ctx.globalAlpha = 0.9 * (t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25);
            ctx.fillStyle = '#050403';
            ctx.beginPath();
            ctx.ellipse(wxo, wyo + 1, 4 + 10 * na, 1.8 + 4.6 * na, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(120, 130, 150, 0.35)';
            ctx.beginPath();
            ctx.ellipse(wxo - 2 * na, wyo - 0.2, 2 + 4 * na, 0.8 + 1.4 * na, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#050403';
            for (let k = 0; k < 8; k++) {
              const hoek = k * 0.8 + 0.3;
              const afst = 4 + 11 * na;
              ctx.beginPath();
              ctx.arc(wxo + Math.cos(hoek) * afst, wyo - 2 - Math.abs(Math.sin(hoek * 2)) * 9 * (1 - na) + Math.sin(hoek) * 3, 1.6 - 0.6 * na, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
          ctx.lineCap = 'butt';
          continue;
        }
        if (f.soort === 'rook') {
          const t = (nu - f.van) / f.duur;
          const wxr = (f.x - f.y) * HALVE_BREEDTE;
          const wyr = (f.x + f.y) * HALVE_HOOGTE;
          for (let k = 0; k < 6; k++) {
            const hoek = k * 1.047 + 0.4;
            ctx.fillStyle = `rgba(245, 232, 190, ${0.6 * (1 - t)})`;
            ctx.beginPath();
            ctx.arc(wxr + Math.cos(hoek) * (4 + 14 * t), wyr - 6 - 12 * t + Math.sin(hoek) * (2 + 6 * t), 3 + 5 * t, 0, Math.PI * 2);
            ctx.fill();
          }
          continue;
        }
        if (f.soort === 'boomval') {
          tekenBoomval(f, nu, zichtLinks, zichtBoven, zichtRechts, zichtOnder);
          continue;
        }
        if (f.soort !== 'val') continue;
        const deel = 1 - (nu - f.van) / f.duur;
        const wx = (f.x - f.y) * HALVE_BREEDTE;
        const wy = (f.x + f.y) * HALVE_HOOGTE;
        ctx.fillStyle = `rgba(70, 14, 10, ${0.5 * deel})`;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 9, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = f.team ? `rgba(194, 58, 46, ${deel})` : `rgba(47, 95, 196, ${deel})`;
        ctx.fillRect(wx - 5, wy - 2.5, 10, 3);
        ctx.fillStyle = `rgba(198, 203, 211, ${deel})`;
        ctx.fillRect(wx + 3, wy - 3.5, 4, 3.5);
      }
      effecten.length = over;
    }

    // Een trebuchet plaatsen: de ring van waar hij kan schieten (groen), de dode zone erbinnen (rood) en de
    // bouwwerken van rood die hij vanaf hier raakt.
    if (staat.trebPlek) {
      const tp = staat.trebPlek;
      const cx = tp.x + 0.5;
      const cy = tp.y + 0.5;
      const ring = (r) => {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const dx = cx + Math.cos(a) * r;
          const dy = cy + Math.sin(a) * r;
          const wx = (dx - dy) * HALVE_BREEDTE;
          const wy = (dx + dy) * HALVE_HOOGTE;
          if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
        }
        ctx.closePath();
      };
      const tegel = (x, y) => {
        const wx = (x - y) * HALVE_BREEDTE;
        const wy = (x + y) * HALVE_HOOGTE;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + HALVE_BREEDTE, wy + HALVE_HOOGTE);
        ctx.lineTo(wx, wy + TEGEL_HOOGTE);
        ctx.lineTo(wx - HALVE_BREEDTE, wy + HALVE_HOOGTE);
        ctx.closePath();
      };
      const puls = 0.65 + 0.35 * Math.sin(nu / 260);
      if (tp.ok) {
        ring(tp.bereik + 0.5);
        ctx.fillStyle = 'rgba(120, 220, 120, 0.10)';
        ctx.fill();
        ctx.setLineDash([6 / camera.zoom, 4 / camera.zoom]);
        ctx.lineWidth = 2 / camera.zoom;
        ctx.strokeStyle = 'rgba(150, 240, 140, 0.95)';
        ctx.stroke();
        ctx.setLineDash([]);
        if (tp.min > 0) {
          ring(tp.min);
          ctx.fillStyle = 'rgba(230, 90, 70, 0.22)';
          ctx.fill();
          ctx.lineWidth = 1.5 / camera.zoom;
          ctx.strokeStyle = 'rgba(240, 120, 100, 0.9)';
          ctx.stroke();
        }
        for (const d of tp.doelen) {
          tegel(d.x, d.y);
          ctx.fillStyle = `rgba(255, 90, 60, ${0.25 + 0.2 * puls})`;
          ctx.fill();
          ctx.lineWidth = 2 / camera.zoom;
          ctx.strokeStyle = 'rgba(255, 140, 110, 0.95)';
          ctx.stroke();
        }
      }
      tegel(tp.x, tp.y);
      ctx.fillStyle = tp.ok ? 'rgba(130, 230, 120, 0.4)' : 'rgba(230, 90, 70, 0.45)';
      ctx.fill();
      ctx.lineWidth = 2 / camera.zoom;
      ctx.strokeStyle = tp.ok ? '#c8ffb8' : '#ffb4a8';
      ctx.stroke();
    }

    // De aangetikte tegel, op de grond en onder alles wat rechtop staat.
    if (staat.gekozen) {
      const wx = (staat.gekozen.x - staat.gekozen.y) * HALVE_BREEDTE;
      const wy = (staat.gekozen.x + staat.gekozen.y) * HALVE_HOOGTE;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + HALVE_BREEDTE, wy + HALVE_HOOGTE);
      ctx.lineTo(wx, wy + TEGEL_HOOGTE);
      ctx.lineTo(wx - HALVE_BREEDTE, wy + HALVE_HOOGTE);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 240, 180, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2 / camera.zoom;
      ctx.strokeStyle = '#fff3c4';
      ctx.stroke();
    }

    // Bouwen: een groene ruit op de grond waar het bouwwerk komt.
    const schim = staat.schim;
    if (schim && !schim.sloop) {
      for (const t of schim.tegels) {
        if (t.ok) ruit((t.x - t.y) * HALVE_BREEDTE, (t.x + t.y) * HALVE_HOOGTE, 'rgba(120, 225, 120, 0.42)', '#d2f7c8');
      }
    }

    // --- Zichtbare eenheden verzamelen en op diepte zetten ---------------------
    const eenheden = staat.eenheden;
    let aantal = 0;
    inPoort = 0;
    const totaal = Math.min(eenheden.length, MAX_EENHEDEN);
    for (let i = 0; i < totaal; i++) {
      const e = eenheden[i];
      const x = e.vorigeX + (e.x - e.vorigeX) * tussenstand;
      const y = e.vorigeY + (e.y - e.vorigeY) * tussenstand;
      const wx = (x - y) * HALVE_BREEDTE;
      const wy = (x + y) * HALVE_HOOGTE;
      if (wx < zichtLinks || wx > zichtRechts || wy < zichtBoven || wy > zichtOnder) continue;
      // Wie op de trap in een toren is, zie je niet.
      if (e.klimt) continue;
      // Wie door een poort loopt, is even niet te zien: hij is binnen.
      if (e.hoogte === 0 && kaart.object[Math.floor(y) * kaart.breedte + Math.floor(x)] === OBJECT.POORT) {
        inPoort++;
        continue;
      }
      plekX[i] = wx;
      // Terrassen (level 9): wie op een hoger stuk staat, staat hoger. Zacht bijgesteld, zodat een
      // soldaat die door een poort omhoog loopt niet verspringt.
      let til = 0;
      if (kaart.lift) {
        const doelTil = kaart.lift[Math.floor(y) * kaart.breedte + Math.floor(x)] || 0;
        e._til = e._til === undefined ? doelTil : e._til + (doelTil - e._til) * 0.25;
        til = e._til;
      }
      plekY[i] = wy - e.hoogte - (e.sprongH || 0) - til;
      // Wie op een muur staat, wordt getekend na het stuk muur waar hij
      // naartoe loopt. Anders zakt hij er tijdens het lopen even achter.
      diepte[i] = x + y + (e.hoogte > 0 ? 1 : 0);
      // Op een terras: na het blok van zijn eigen tegel, anders verdwijnt hij erin.
      if (til > 0) diepte[i] = Math.max(diepte[i], Math.floor(x) + Math.floor(y) + 1);
      zichtbaar[aantal++] = i;
    }
    const rij = zichtbaar.subarray(0, aantal);
    rij.sort(opDiepte);

    // Welk plaatje een eenheid nu laat zien (lopen, hakken, slaan).
    const kiesBeeld = (e, i, s) => {
      // Een werker die hakt of iets draagt heeft daar eigen plaatjes voor,
      // net als een soldaat die slaat of schiet. Een houthakker die een boom
      // sleept loopt gewoon (de boom tekenen we er los achter).
      const eigen = e.houding && s.houdingen && !sleeptBoom(e) ? s.houdingen[e.houding] : null;
      const set = eigen || s;
      const beelden = e.kijkt < 0 ? set.links : set.rechts;
      let beeld = 0;
      if (!eigen) beeld = e.loopt ? Math.floor(nu / 115 + i * 1.3) % beelden.length : 0;
      else if (e.houding === 'hak') beeld = Math.floor(nu / 210 + i) % beelden.length;
      else if (e.houding === 'schiet' && beelden.length >= 16) {
        // Een trebuchet met vloeiende arm (0.81.1): beelden 0..n-1 de worp, n..2n-1 het terughalen.
        // Worp 0,65 s (versnellend, dan afremmend), even nazwaaien, 0,7 s stil, dan in 4 s rustig terug.
        const n = beelden.length / 2;
        const dt = e.schotTijd ? nu - e.schotTijd : Infinity;
        const glad = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
        if (dt < 650) beeld = Math.round(glad(dt / 650) ** 1.4 * (n - 1));
        else if (dt < 1100) beeld = Math.round((1 - 0.08 * Math.sin(Math.PI * (dt - 650) / 450)) * (n - 1));
        else if (dt < 1800) beeld = n - 1;
        else if (dt < 5800) beeld = n + Math.round(glad((dt - 1800) / 4000) * (n - 1));
        else beeld = 0;
      } else if (e.houding === 'schiet' && beelden.length >= 3 && e.schotTijd) {
        // Een trebuchet (drie beelden: gespannen, arm omhoog, arm voorover): na het schot zwaait de arm door
        // en wordt daarna met de windas weer neergehaald.
        const dt = nu - e.schotTijd;
        beeld = dt < 380 ? 1 : dt < 3000 ? 2 : dt < 4000 ? 1 : 0;
      } else if (e.houding === 'sla' || e.houding === 'schiet') beeld = e.pose ? 1 : 0;
      else if (e.loopt) beeld = Math.floor(nu / 115 + i * 1.3) % beelden.length;
      return beelden[beeld];
    };

    // Schaduwen van de eenheden op de grond, onder alles wat rechtop staat.
    if (sfeerAan && zon > 0) {
      ctx.globalAlpha = 0.3 * zon;
      for (let k = 0; k < aantal; k++) {
        const i = rij[k];
        const e = eenheden[i];
        if (e.hoogte > 0 || (e.stormVerborgen && e.team !== 0) || e.onzichtbaar || e.onderGrond) continue;
        const s = e.vermomd ? soldaten[SOORT.RIDDER][1] : soldaten[e.soort][e.eigenaar === 3 ? 2 : e.team];   // Lysbet vermomd (0.159.0)
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(plekX[i] + 2, plekY[i] - 1, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        tekenSchaduw(ctx, basis, kiesBeeld(e, i, s), s.b, s.h, plekX[i] - s.ax, plekY[i] - s.ay, plekY[i]);
      }
      ctx.globalAlpha = 1;
    }

    // Schepen van de havens (0.106.0): sorteren we op diepte en tekenen we straks
    // tussen de bomen en gebouwen door (0.118.5). Anders verdwijnen hun zeilen
    // achter het land dat er in werkelijkheid achter ligt.
    const schepenRij = [];
    if (staat.schepen) {
      const blauw = assets.haal('schip.blauw').varianten;
      const roodS = assets.haal('schip.rood').varianten;
      const vikingS = assets.haal('schip.viking').varianten;
      const visS = assets.haal('schip.visboot').varianten;   // vissersbootje (0.120.0): 0/1 varen, 2/3 vissen
      for (const sch of staat.schepen()) {
        const wx = (sch.x - sch.y) * HALVE_BREEDTE;
        const wy = (sch.x + sch.y) * HALVE_HOOGTE;
        if (wx < zichtLinks - 60 || wx > zichtRechts + 60 || wy < zichtBoven - 20 || wy > zichtOnder + 100 || sch.alpha <= 0) continue;
        const v = sch.visboot ? visS[(sch.richting > 0 ? 0 : 1) + (sch.vist ? 2 : sch.vol ? 4 : 0)] : (sch.viking ? vikingS : sch.rood ? roodS : blauw)[sch.richting > 0 ? 0 : 1];
        schepenRij.push({ sch, v, wx, wy, diepte: sch.x + sch.y + 1 });
      }
      schepenRij.sort((a, b) => a.diepte - b.diepte);
    }
    let volgendSchip = 0;
    const tekenSchepenTot = (grens) => {
      while (volgendSchip < schepenRij.length && schepenRij[volgendSchip].diepte < grens) {
        const { sch, v, wx, wy } = schepenRij[volgendSchip++];
        ctx.globalAlpha = sch.alpha;
        const sc = 0.9 * (sch.schaal || 1);
        ctx.drawImage(v.beeld, wx - v.ax * sc, wy - v.ay * sc, v.b * sc, v.h * sc);
        ctx.globalAlpha = 1;
      }
    };

    // Zeeleven (0.112.0): walvissen, meeuwen, mist en de kist op het eilandje, op het water.
    if (staat.zee) staat.zee.teken(ctx, zichtLinks, zichtBoven, zichtRechts, zichtOnder);
    if (staat.ijs) staat.ijs.tekenVlak(ctx, zichtLinks, zichtBoven, zichtRechts, zichtOnder);   // wakken en scheuren (level 9)
    if (staat.sporen) staat.sporen.teken(ctx, zichtLinks, zichtBoven, zichtRechts, zichtOnder);   // sporen in de sneeuw (level 9)
    if (staat.vissers) staat.vissers.teken(ctx, zichtLinks, zichtBoven, zichtRechts, zichtOnder);   // netten en kringen van de vissersbootjes

    // --- Ronde 2: alles wat rechtop staat, van achter naar voren ---------------
    let volgende = 0;   // eerstvolgende eenheid in de rij
    const tekenEenhedenTot = (grens) => {
      while (volgende < aantal && diepte[rij[volgende]] < grens) {
        const i = rij[volgende++];
        const e = eenheden[i];
        const s = e.vermomd ? soldaten[SOORT.RIDDER][1] : soldaten[e.soort][e.eigenaar === 3 ? 2 : e.team];   // Lysbet vermomd (0.159.0)
        // Een gekozen soldaat staat in een lichte ring.
        if (e.gekozen) {
          ctx.strokeStyle = '#ffe98a';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(plekX[i], plekY[i], 11, 5.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (e.onzichtbaar || e.onderGrond || (e.stormVerborgen && e.team !== 0)) continue;   // onderGrond: in Hugo's tunnel (0.175.0); de verborgen reserve van rood en wie in de sneeuwstorm niet te zien is (level 9)
        const plaatje = kiesBeeld(e, i, s);
        // Een houthakker sleept zijn boom achter zich aan.
        const sleep = sleeptBoom(e) && !(e.werk.wacht > 0) ? sleepRichting(e) : null;
        if (sleep !== null && Math.sin(sleep) >= 0) tekenSleepboom(e, i, plekX[i], plekY[i], sleep, nu);
        // Een verborgen sluipmoordenaar: van jou half doorzichtig, van rood
        // alleen van dichtbij te zien (dat bepaalt strijd.js; hier vaag).
        if (sleep !== null && Math.sin(sleep) < 0) tekenSleepboom(e, i, plekX[i], plekY[i], sleep, nu);
        if (e.verborgen) ctx.globalAlpha = 0.5;
        if (e.schijn || e.geest) ctx.globalAlpha = e.geest ? 0.55 : 0.7;   // 0.182.0: Illusionist en Spirit Caller
        // Een klap: de soldaat springt even naar voren (de vechtanimatie)
        const stoot = e.pose > 0 && e.houding === 'sla' ? e.kijkt * 3 : 0;
        ctx.drawImage(plaatje, plekX[i] - s.ax + stoot, plekY[i] - s.ay - (stoot ? 1 : 0), s.b, s.h);
        ctx.globalAlpha = 1;
        // Wie geraakt is, heeft een balkje boven zijn hoofd.
        if (e.levenMax && e.leven < e.levenMax) balk(plekX[i], plekY[i] - (s.kop || s.ay) - 5, 14, e.leven / e.levenMax);
        // Lysbet vermomd: voor jou een klein grijs ruitje boven haar hoofd, zodat je haar terugvindt.
        if (e.vermomd && e.team === 0) {
          const my = plekY[i] - (s.kop || s.ay) + (s.kop ? -2 : 2);
          ctx.fillStyle = 'rgba(210,214,222,0.95)'; ctx.strokeStyle = '#2a2c30'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(plekX[i], my - 5); ctx.lineTo(plekX[i] + 3.5, my - 1.5); ctx.lineTo(plekX[i], my + 2); ctx.lineTo(plekX[i] - 3.5, my - 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    };

    // Ladders tegen een muur: aan de achterkant vóór de muur getekend, aan
    // de voorkant erna.
    const ladderOp = new Map();
    if (staat.ladders) for (const l of staat.ladders()) ladderOp.set(l.y * kaart.breedte + l.x, l);
    const tekenLadder = (l) => {
      const asset = objectOp(l.y * kaart.breedte + l.x);
      const muurH = (asset && asset.hoogte) || 40;
      const punt = (rx, ry, h) => [(rx - ry) * HALVE_BREEDTE, (rx + ry) * HALVE_HOOGTE - h];
      const [vx, vy] = punt(l.x + 0.5 + l.dx * 1.05, l.y + 0.5 + l.dy * 1.05, 0);
      const [tx, ty] = punt(l.x + 0.5 + l.dx * 0.4, l.y + 0.5 + l.dy * 0.4, muurH - 2);
      tekenLadderOp(ctx, vx, vy, tx, ty, l.team === 0 ? '#a07a48' : '#8a6a40', l.vast ? 5.5 : 3);
    };

    // Greyford: lakzegel op elke poort (breekt in scherven als de poort valt) en ijzeren banden op de voorkant van de laatste muur.
    if (kaart.tolMuren && kaart.tolMuren.length && kaart._zegels === undefined) {
      const B = kaart.breedte;
      kaart._zegels = new Set();
      kaart._banden = new Set();
      const laatsteMuur = kaart.tolMuren.reduce((a, w) => (w.rij < a.rij ? w : a));
      for (const w of kaart.tolMuren) {
        const voor = (w.rij + w.lagen - 1) * B;
        for (let x = 0; x < B; x++) {
          if (kaart.object[voor + x] === OBJECT.POORT) kaart._zegels.add(voor + x);
          else if (w === laatsteMuur && kaart.object[voor + x] === OBJECT.MUUR) kaart._banden.add(voor + x);
        }
      }
    }
    const tekenZegel = (wx, wy, H, heel) => {
      const cx = wx - HALVE_BREEDTE / 2;
      const cy = wy + TEGEL_HOOGTE * 0.75 - H * 0.5;
      if (heel) {
        ctx.fillStyle = '#7e1c16'; ctx.beginPath(); ctx.ellipse(cx, cy, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b8352b'; ctx.beginPath(); ctx.ellipse(cx - 0.8, cy - 0.8, 3.6, 2.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7e1c16'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(cx, cy, 1.6, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e8dfc4'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(cx + 4, cy + 2); ctx.lineTo(cx + 8, cy + 9); ctx.stroke();
      } else {
        // Scherven op de grond voor de gevallen poort
        const gx = wx;
        const gy = wy + TEGEL_HOOGTE * 0.85;
        for (let i = 0; i < 6; i++) {
          const a = i * 2.1 + 0.7;
          ctx.fillStyle = i % 2 ? '#8e2219' : '#b8352b';
          ctx.beginPath();
          ctx.moveTo(gx + Math.cos(a) * 16, gy + Math.sin(a) * 7);
          ctx.lineTo(gx + Math.cos(a + 0.5) * 21, gy + Math.sin(a + 0.5) * 9.5);
          ctx.lineTo(gx + Math.cos(a + 0.2) * 11, gy + Math.sin(a + 0.2) * 5);
          ctx.closePath(); ctx.fill();
        }
      }
    };
    const tekenBanden = (wx, wy, H) => {
      for (const f of [0.3, 0.66]) {
        const h = H * f;
        const x1 = wx - HALVE_BREEDTE;
        const y1 = wy + HALVE_HOOGTE + HALVE_HOOGTE * 0 - h;
        ctx.strokeStyle = '#26282c'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(wx, y1 + HALVE_HOOGTE); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,165,172,0.35)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x1, y1 - 1.2); ctx.lineTo(wx, y1 + HALVE_HOOGTE - 1.2); ctx.stroke();
        ctx.fillStyle = '#9a9ea6';
        for (const q of [0.25, 0.75]) { ctx.beginPath(); ctx.arc(x1 + (wx - x1) * q, y1 + HALVE_HOOGTE * q, 0.9, 0, Math.PI * 2); ctx.fill(); }
      }
    };

    // Terrassen (level 9, kaart.lift): een tegel die hoger ligt is een blok rots met een bovenvlak van
    // sneeuw (of aarde, op een pad) en een rotswand naar voren waar de buurtegel lager ligt.
    const tekenTerras = (x, y) => {
      const B = kaart.breedte;
      const i = y * B + x;
      const L = kaart.lift[i];
      if (!L) return;
      const wx = (x - y) * HALVE_BREEDTE;
      const wy = (x + y) * HALVE_HOOGTE;
      if (wx < zichtLinks || wx > zichtRechts || wy < zichtBoven - 100 || wy > zichtOnder) return;
      const pat = terrasPatronen();
      const onderL = y + 1 < kaart.hoogte ? kaart.lift[i + B] : 0;   // buur linksvoor
      const onderR = x + 1 < B ? kaart.lift[i + 1] : 0;              // buur rechtsvoor
      const brug = kaart.grond[i] === GROND.AARDE && L <= 8;
      const hout = !!(kaart.brug && kaart.brug[i]);   // houten brug over de rivier (level 10)
      const trapHier = !!(kaart.trap && kaart.trap[i]);
      const toe = tegelToeval(x, y, 11);
      const HB = HALVE_BREEDTE;
      const HH = HALVE_HOOGTE;
      // 0.186.0: een trap (level 9 en 10) met echte treden. De trap loopt over een paar tegels naar beneden;
      // trapInfo geeft per tegel de richting naar beneden en de hoogte boven en onder. u loopt van de hoge
      // rand (0) naar de lage rand (1), v dwars over de trap; v = 1 is altijd de kant naar de kijker.
      const info = trapHier && kaart.trapInfo ? kaart.trapInfo[i] : null;
      if (info) {
        const { sx, sy, boven, onder } = info;
        const ab = (u, v) => (sx > 0 ? [u, v] : sx < 0 ? [1 - u, v] : sy > 0 ? [v, u] : [v, 1 - u]);
        const P = (u, v, h) => { const [a, b] = ab(u, v); return [wx + (a - b) * HB, wy + (a + b) * HH - h]; };
        const vlak = (pts, kleur) => {
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
          ctx.closePath();
          ctx.fillStyle = kleur;
          ctx.fill();
        };
        const m = Math.max(2, Math.round((boven - onder) / 5));
        const hTrede = (j) => boven - ((boven - onder) * j) / m;   // trede j ligt op deze hoogte
        const naarKijker = sx > 0 || sy > 0;   // loopt de trap naar je toe, dan zie je de stootborden
        const volgorde = [];
        for (let j = 0; j < m; j++) volgorde.push(naarKijker ? j : m - 1 - j);
        for (const j of volgorde) {
          const u0 = j / m;
          const u1 = (j + 1) / m;
          const h = hTrede(j);
          vlak([P(u0, 0, h), P(u1, 0, h), P(u1, 1, h), P(u0, 1, h)], j % 2 ? '#a19c95' : '#aca79f');
          // Een donkere voorrand op elke trede, zodat je de treden telt.
          const [ra, rb] = naarKijker ? [P(u1, 0, h), P(u1, 1, h)] : [P(u0, 0, h), P(u0, 1, h)];
          ctx.strokeStyle = 'rgba(40, 36, 32, 0.45)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(ra[0], ra[1]);
          ctx.lineTo(rb[0], rb[1]);
          ctx.stroke();
          if (naarKijker) {
            // Het stootbord: van deze trede omlaag naar de volgende (de laatste tot de grond van de buur).
            const lager = j + 1 < m ? hTrede(j + 1) : Math.min(onder, kaart.lift[i + sy * B + sx] || 0);
            vlak([P(u1, 0, h), P(u1, 1, h), P(u1, 1, lager), P(u1, 0, lager)], sy > 0 ? '#7d7872' : '#6c6863');
          }
        }
        // De zijkant naar de kijker: een muurtje van gehouwen steen onder de treden, tot de grond ernaast.
        const zijBuur = sx ? (y + 1 < kaart.hoogte ? kaart.lift[i + B] : 0) : (x + 1 < B ? kaart.lift[i + 1] : 0);
        const zijKleur = sx ? '#625d58' : '#4f4b47';
        for (let j = 0; j < m; j++) {
          const h = hTrede(j);
          if (h <= zijBuur) continue;
          vlak([P(j / m, 1, h), P((j + 1) / m, 1, h), P((j + 1) / m, 1, zijBuur), P(j / m, 1, zijBuur)], zijKleur);
        }
        // Voegen in de zijmuur.
        ctx.strokeStyle = 'rgba(30, 28, 26, 0.35)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let h = zijBuur + 6; h < boven - 2; h += 6) {
          let u = 0;
          while (u < 1 && hTrede(Math.min(m - 1, Math.floor(u * m))) < h) u += 1 / m;
          if (u >= 1) continue;
          const a = P(u, 1, h);
          const e = P(1, 1, h);
          if (hTrede(m - 1) < h) {
            // de muur houdt op waar de treden lager liggen dan deze voeg
            let u2 = u;
            while (u2 < 1 && hTrede(Math.min(m - 1, Math.floor(u2 * m))) >= h) u2 += 1 / m;
            const e2 = P(Math.min(1, u2), 1, h);
            ctx.moveTo(a[0], a[1]); ctx.lineTo(e2[0], e2[1]);
          } else { ctx.moveTo(a[0], a[1]); ctx.lineTo(e[0], e[1]); }
        }
        ctx.stroke();
        return;
      }
      // Een wand naar voren: van de rand van het bovenvlak omlaag tot de hoogte van de buur.
      const wand = (links, Lb) => {
        const ax = links ? -HB : 0;
        const ay = links ? HH : 2 * HH;
        const bx = links ? 0 : HB;
        const by = links ? 2 * HH : HH;
        ctx.beginPath();
        ctx.moveTo(wx + ax, wy + ay - L);
        ctx.lineTo(wx + bx, wy + by - L);
        ctx.lineTo(wx + bx, wy + by - Lb);
        ctx.lineTo(wx + ax, wy + ay - Lb);
        ctx.closePath();
        ctx.fillStyle = hout ? '#5a3f26' : brug ? pat.brugWand : pat.rots;
        ctx.fill();
        if (hout) {
          // Houten palen onder de brug.
          ctx.fillStyle = '#3a2716';
          for (const f of [0.2, 0.8]) {
            const px = wx + ax + (bx - ax) * f;
            const py = wy + ay + (by - ay) * f;
            ctx.fillRect(px - 1, py - L, 2, L);
          }
        }
        if (trapHier) {
          // Een trap: treden van licht steen, elk een stukje lager.
          const n = Math.max(2, Math.round((L - Lb) / 5));
          for (let k = 0; k < n; k++) {
            const t0 = L - ((L - Lb) * k) / n;
            const t1 = L - ((L - Lb) * (k + 1)) / n;
            ctx.fillStyle = k % 2 ? '#8e8a85' : '#a7a29b';
            ctx.beginPath();
            ctx.moveTo(wx + ax, wy + ay - t0);
            ctx.lineTo(wx + bx, wy + by - t0);
            ctx.lineTo(wx + bx, wy + by - t1);
            ctx.lineTo(wx + ax, wy + ay - t1);
            ctx.closePath();
            ctx.fill();
          }
          return;
        }
        // Licht van links: de linkerwand iets lichter, de rechter donkerder; onderaan donker.
        const gr = ctx.createLinearGradient(0, wy + HH - L, 0, wy + 2 * HH - Lb);
        gr.addColorStop(0, links ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.18)');
        gr.addColorStop(1, links ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.45)');
        ctx.fillStyle = gr;
        ctx.fill();
        if (!brug) {
          // Sneeuw die over de rand hangt, met een paar druppels naar beneden (level 10: donker mos en klimop).
          const rouw = kaart.terrasStijl === 'rouw';
          ctx.fillStyle = rouw ? 'rgba(44, 52, 36, 0.92)' : 'rgba(238, 243, 248, 0.95)';
          ctx.beginPath();
          ctx.moveTo(wx + ax, wy + ay - L);
          ctx.lineTo(wx + bx, wy + by - L);
          const golf = (f) => 2 + 3 * Math.abs(Math.sin((toe * 9 + f) * 5.3));
          for (let k = 4; k >= 0; k--) {
            const f = k / 4;
            ctx.lineTo(wx + ax + (bx - ax) * f, wy + ay + (by - ay) * f - L + golf(f + (links ? 0 : 0.5)));
          }
          ctx.closePath();
          ctx.fill();
          // IJspegels hier en daar.
          if (toe > 0.55) {
            ctx.fillStyle = rouw ? 'rgba(36, 48, 30, 0.85)' : 'rgba(214, 232, 246, 0.85)';
            for (let k = 0; k < 3; k++) {
              const f = 0.2 + k * 0.28 + toe * 0.05;
              const px = wx + ax + (bx - ax) * f;
              const py = wy + ay + (by - ay) * f - L + 3;
              ctx.beginPath();
              ctx.moveTo(px - 1.2, py);
              ctx.lineTo(px + 1.2, py);
              ctx.lineTo(px, py + 4 + ((toe * 17 + k) % 1) * 6);
              ctx.fill();
            }
          }
        }
      };
      if (onderL < L) wand(true, onderL);
      if (onderR < L) wand(false, onderR);
      // Het bovenvlak.
      const g = kaart.grond[i];
      ctx.beginPath();
      ctx.moveTo(wx, wy - L);
      ctx.lineTo(wx + HB, wy + HH - L);
      ctx.lineTo(wx, wy + 2 * HH - L);
      ctx.lineTo(wx - HB, wy + HH - L);
      ctx.closePath();
      ctx.fillStyle = hout ? '#8a6238' : brug ? pat.keien : g === GROND.AARDE ? pat.pad : pat.sneeuw;
      // Het patroon schuift mee met de hoogte, zodat de stenen op het vlak blijven liggen.
      ctx.save();
      ctx.translate(0, -L);
      ctx.fill();
      ctx.restore();
      if (hout) {
        // Planken dwars over de brug: de richting volgt de brug (buren die ook brug zijn).
        const langsX = kaart.brug[i] === 1;   // je steekt over langs x: planken langs y
        ctx.strokeStyle = 'rgba(52, 34, 18, 0.75)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (let k = 1; k < 4; k++) {
          const f = k / 4;
          if (langsX) {
            ctx.moveTo(wx + HB * f, wy + HH * f - L);
            ctx.lineTo(wx - HB + HB * f, wy + HH + HH * f - L);
          } else {
            ctx.moveTo(wx - HB * f, wy + HH * f - L);
            ctx.lineTo(wx + HB - HB * f, wy + HH + HH * f - L);
          }
        }
        ctx.stroke();
      }
      // Een brug: lage borstwering aan de kant waar geen brug of land meer is.
      if (brug) {
        const naast = (nx, ny) => nx >= 0 && ny >= 0 && nx < B && ny < kaart.hoogte && (kaart.lift[ny * B + nx] > 0 || kaart.grond[ny * B + nx] !== GROND.WATER);
        const rand = (px, py, qx, qy) => {
          if (hout) {
            // Een houten leuning met palen.
            ctx.strokeStyle = '#4a321c';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(px, py - L - 6); ctx.lineTo(qx, qy - L - 6);
            for (const f of [0, 0.5, 1]) { ctx.moveTo(px + (qx - px) * f, py + (qy - py) * f - L); ctx.lineTo(px + (qx - px) * f, py + (qy - py) * f - L - 6.5); }
            ctx.stroke();
            return;
          }
          ctx.fillStyle = '#6f6962';
          ctx.beginPath(); ctx.moveTo(px, py - L); ctx.lineTo(qx, qy - L); ctx.lineTo(qx, qy - L - 5); ctx.lineTo(px, py - L - 5); ctx.fill();
          ctx.fillStyle = '#e9eef3';
          ctx.beginPath(); ctx.moveTo(px, py - L - 5); ctx.lineTo(qx, qy - L - 5); ctx.lineTo(qx, qy - L - 6.5); ctx.lineTo(px, py - L - 6.5); ctx.fill();
        };
        if (!naast(x - 1, y)) rand(wx - HB, wy + HH, wx, wy);
        if (!naast(x, y - 1)) rand(wx, wy, wx + HB, wy + HH);
        if (!naast(x + 1, y)) rand(wx + HB, wy + HH, wx, wy + 2 * HH);
        if (!naast(x, y + 1)) rand(wx, wy + 2 * HH, wx - HB, wy + HH);
      }
    };

    const scherven = [];
    // Belegeringstuig dat door het ijs zakt (level 9): tussen de rest door, op diepte.
    const zinkBeeld = (soort, team, kijkt) => {
      const s = soldaten[soort] && soldaten[soort][team];
      if (!s) return null;
      return { beeld: (kijkt < 0 ? s.links : s.rechts)[0], b: s.b, h: s.h, ax: s.ax, ay: s.ay };
    };
    const zinkers = staat.ijs && staat.ijs.begin() ? staat.ijs : null;
    if (zinkers) zinkers.tekenZinkersTot(ctx, -Infinity, zinkBeeld);
    // Een object staat midden op zijn tegel: diepte x + y + 1.
    for (let som = minX + minY; som <= maxX + maxY; som++) {
      tekenEenhedenTot(som + 1);
      tekenSchepenTot(som + 1);
      if (zinkers) zinkers.tekenZinkersTot(ctx, som + 1, zinkBeeld);
      const vanX = Math.max(minX, som - maxY);
      const totX = Math.min(maxX, som - minY);
      if (kaart.lift) for (let x = vanX; x <= totX; x++) tekenTerras(x, som - x);
      for (let x = vanX; x <= totX; x++) {
        const y = som - x;
        let o = objectBeeld[y * kaart.breedte + x];
        if (!o && kaart._zegels && kaart._zegels.has(y * kaart.breedte + x)) {
          scherven.push([(x - y) * HALVE_BREEDTE, som * HALVE_HOOGTE]);
          continue;
        }
        if (!o) continue;
        const wx = (x - y) * HALVE_BREEDTE;
        const wy = som * HALVE_HOOGTE - (kaart.lift ? kaart.lift[y * kaart.breedte + x] : 0);
        if (wx < zichtLinks || wx > zichtRechts || wy < zichtBoven || wy > zichtOnder) continue;
        const dx = o.spreiding ? (tegelToeval(x, y, 1) - 0.5) * 2 * o.spreiding : 0;
        const dy = o.spreiding ? (tegelToeval(x, y, 2) - 0.5) * o.spreiding : 0;
        const l = ladderOp.size ? ladderOp.get(y * kaart.breedte + x) : null;
        if (l && (l.dx < 0 || l.dy < 0)) tekenLadder(l);
        // Een poort: het valhek staat zo hoog als hekStand zegt (gaat langzaam open en dicht)
        if (o.hek) o = { ...o, beeld: o.hek[Math.round(hekStand(y * kaart.breedte + x) * (o.hek.length - 1))].beeld };
        if (doorzicht) {
          // Het oog staat aan: natuur en gebouwen bijna doorzichtig, met een
          // vlak op de grond zodat je ziet waar ze staan. Troepen blijven vol.
          const soort = kaart.object[y * kaart.breedte + x];
          if (soort !== OBJECT.BOOM) ruit(wx, wy, kaart.eigenaar[y * kaart.breedte + x] === 2 ? 'rgba(170, 50, 40, 0.35)' : 'rgba(40, 32, 22, 0.35)', 'rgba(241, 234, 216, 0.5)');
          ctx.globalAlpha = soort === OBJECT.BOOM ? 0.18 : 0.26;
          ctx.drawImage(o.beeld, wx - o.ax + dx, wy + TEGEL_HOOGTE - o.ay + dy, o.b, o.h);
          ctx.globalAlpha = 1;
        } else if (sfeerAan) {
          // Wind: bomen, graan en vlaggen hellen mee, vanaf de voet.
          const wieg = sfeerLicht ? 0 : WIEG[kaart.object[y * kaart.breedte + x]];
          if (wieg) {
            const k = wieg * sfeer.wind(wx, wy, t + tegelToeval(x, y, 6) * 0.6);
            const voet = wy + TEGEL_HOOGTE + dy;
            ctx.setTransform(basis[0], 0, basis[0] * k, basis[3], basis[4] - basis[0] * k * voet, basis[5]);
            ctx.drawImage(o.beeld, wx - o.ax + dx, wy + TEGEL_HOOGTE - o.ay + dy, o.b, o.h);
            ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]);
          } else ctx.drawImage(o.beeld, wx - o.ax + dx, wy + TEGEL_HOOGTE - o.ay + dy, o.b, o.h);
          if (o.rook) sfeer.tekenRook(ctx, wx + dx + o.rook[0], wy + TEGEL_HOOGTE + dy + o.rook[1], t, tegelToeval(x, y, 7), kaart.object[y * kaart.breedte + x] === OBJECT.MIJNGANG);
          else if (kaart.object[y * kaart.breedte + x] === OBJECT.STEENHOUWER && !sfeerLicht) sfeer.tekenHamer(ctx, wx + dx, wy + TEGEL_HOOGTE / 2 + dy, t, tegelToeval(x, y, 5));
        } else ctx.drawImage(o.beeld, wx - o.ax + dx, wy + TEGEL_HOOGTE - o.ay + dy, o.b, o.h);
        // 0.209.0: een onderdeel op deze muur, poort of toren (Hoarding, Drawbridge, Portcullis, Sally Port, Beacon Fire)
        if (kaart.opbouw && kaart.opbouw[y * kaart.breedte + x] && !doorzicht) {
          const op = objecten[kaart.opbouw[y * kaart.breedte + x]];
          if (op && op.beeld) ctx.drawImage(op.beeld, wx - op.ax + dx, wy + TEGEL_HOOGTE - op.ay + dy, op.b, op.h);
        }
        if (!doorzicht && kaart._zegels) {
          const ti = y * kaart.breedte + x;
          if (kaart._zegels.has(ti) && kaart.object[ti] === OBJECT.POORT) tekenZegel(wx + dx, wy + dy, o.hoogte || 50, true);
          else if (kaart._banden.has(ti)) tekenBanden(wx + dx, wy + dy, o.hoogte || 50);
        }
        if (wimpels && sfeerAan && !sfeerLicht && !doorzicht && kaart.object[y * kaart.breedte + x] === OBJECT.TOREN && kaart.eigenaar[y * kaart.breedte + x] === 2) sfeer.tekenWimpel(ctx, wx + dx, wy + TEGEL_HOOGTE / 2 + dy - (o.hoogte || 60) + 2, t, tegelToeval(x, y, 8));
        if (l && !(l.dx < 0 || l.dy < 0)) tekenLadder(l);
      }
    }
    tekenEenhedenTot(Infinity);
    tekenSchepenTot(Infinity);
    if (zinkers) zinkers.tekenZinkersTot(ctx, Infinity, zinkBeeld);
    for (const [sx, sy] of scherven) tekenZegel(sx, sy, 0, false);
    for (const teken of oliestralen) teken();

    // Vogels boven het land.
    if (sfeerAan) sfeer.tekenVogels(ctx, zichtLinks, zichtBoven, zichtRechts, zichtOnder, t, zon);

    // --- De schim, bovenop alles ------------------------------------------------
    // Groen: het bouwwerk, half doorzichtig. Rood: hier kan het niet, of
    // dit ga je slopen.
    if (schim) {
      for (const t of schim.tegels) {
        const wx = (t.x - t.y) * HALVE_BREEDTE;
        const wy = (t.x + t.y) * HALVE_HOOGTE;
        if (schim.sloop) {
          const staand = objectOp(t.y * kaart.breedte + t.x);
          const hoog = t.ok && staand ? staand.hoogte : 0;
          ruit(wx, wy - hoog, t.ok ? 'rgba(235, 70, 50, 0.6)' : 'rgba(150, 150, 150, 0.45)', '#ffd6cf');
        } else if (t.ok && t.beeld) {
          ctx.globalAlpha = 0.62;
          ctx.drawImage(t.beeld.beeld, wx - t.beeld.ax, wy + TEGEL_HOOGTE - t.beeld.ay, t.beeld.b, t.beeld.h);
          ctx.globalAlpha = 1;
        } else {
          ruit(wx, wy, 'rgba(235, 70, 50, 0.55)', '#ffd6cf');
        }
      }
    }

    // Stuur je soldaten de muur op, dan licht de ring boven op de muur op.
    if (doelOpMuur) {
      const d = doelOpMuur;
      doelRing(d.wx, d.wy, d.deel, false);
    }

    // Het leven van beschadigde bouwwerken en van je burcht.
    const balken = staat.balken;
    if (balken && balken.length) {
      for (let i = 0; i < balken.length; i++) {
        const b = balken[i];
        const asset = objectOp(b.y * kaart.breedte + b.x);
        const hoog = asset && asset.hoogte ? asset.hoogte : 24;
        const wx = (b.x - b.y) * HALVE_BREEDTE;
        const wy = (b.x + b.y) * HALVE_HOOGTE + HALVE_HOOGTE - hoog - (b.groot ? 18 : 12);
        balk(wx, wy, b.groot ? 46 : 24, b.deel);
      }
    }

    // Wervelslag van de Beul (level 10): twee lichte bijlbogen draaien rond hem heen, boven op de eenheden.
    if (effecten && effecten.length) {
      ctx.lineCap = 'round';
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'wervel' || !f.e || f.e.dood) continue;
        const t = (nu - f.van) / f.duur;
        if (t < 0 || t > 1) continue;
        const wx = (f.e.x - f.e.y) * HALVE_BREEDTE;
        const wy = (f.e.x + f.e.y) * HALVE_HOOGTE - (f.e.hoogte || 0);
        const R = (f.straal || 2.5) * HALVE_BREEDTE * 0.8;
        const vervaag = Math.min(1, (1 - t) * 4);
        const draai = nu / 85;
        ctx.fillStyle = `rgba(20, 10, 10, ${0.18 * vervaag})`;
        ctx.beginPath();
        ctx.ellipse(wx, wy, R, R / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 2; k++) {
          for (const [breed, kleur] of [[6, `rgba(210, 215, 235, ${0.25 * vervaag})`], [2.4, `rgba(245, 247, 255, ${0.9 * vervaag})`]]) {
            ctx.strokeStyle = kleur;
            ctx.lineWidth = breed;
            ctx.beginPath();
            ctx.ellipse(wx, wy - 14, R, R / 2, 0, draai + k * Math.PI, draai + k * Math.PI + 1.7);
            ctx.stroke();
          }
        }
      }
    }

    // Bliksem van de ravenmagiër (level 10): een violetwitte zigzag van de staf naar het doelwit.
    if (effecten && effecten.length) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'bliksem') continue;
        const t = (nu - f.van - (f.wacht || 0)) / (f.duur - (f.wacht || 0));
        if (t < 0 || t > 1) continue;
        const ax = (f.x1 - f.y1) * HALVE_BREEDTE;
        const ay = (f.x1 + f.y1) * HALVE_HOOGTE - f.h1;
        const bx = (f.x2 - f.y2) * HALVE_BREEDTE;
        const by = (f.x2 + f.y2) * HALVE_HOOGTE - f.h2;
        const zaad = Math.floor(nu / 50) + i * 7;   // de zigzag springt een paar keer van vorm
        const punten = [[ax, ay]];
        const n = 6;
        const lengte = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / lengte;
        const ny = (bx - ax) / lengte;
        for (let k = 1; k < n; k++) {
          const u = k / n;
          const uit = (Math.sin(zaad * 12.9898 + k * 78.233) * 43758.5453 % 1) * Math.min(14, lengte * 0.18);
          punten.push([ax + (bx - ax) * u + nx * uit, ay + (by - ay) * u + ny * uit]);
        }
        punten.push([bx, by]);
        const a = 1 - t;
        for (const [breed, kleur] of [[5, `rgba(150, 90, 255, ${0.35 * a})`], [2.2, `rgba(205, 170, 255, ${0.85 * a})`], [0.9, `rgba(255, 255, 255, ${a})`]]) {
          ctx.strokeStyle = kleur;
          ctx.lineWidth = breed;
          ctx.beginPath();
          punten.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(220, 190, 255, ${0.5 * a})`;
        ctx.beginPath();
        ctx.ellipse(bx, by + f.h2 * 0.2, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineJoin = 'miter';
    }
    // Pijlen in de lucht: een streepje dat in een boog naar zijn doel vliegt.
    if (effecten && effecten.length) {
      ctx.lineCap = 'round';
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'pijl') continue;
        const t = Math.min(1, Math.max(0, (nu - f.van) / f.duur));
        const boog = f.groot ? 18 + 5 * Math.hypot(f.x2 - f.x1, f.y2 - f.y1) : 6 + 1.6 * Math.hypot(f.x2 - f.x1, f.y2 - f.y1);
        const punt = (deel) => {
          const x = f.x1 + (f.x2 - f.x1) * deel;
          const y = f.y1 + (f.y2 - f.y1) * deel;
          const h = f.h1 + (f.h2 - f.h1) * deel + Math.sin(Math.PI * deel) * boog;
          return [(x - y) * HALVE_BREEDTE, (x + y) * HALVE_HOOGTE - h];
        };
        const kop = punt(t);
        const staart = punt(Math.max(0, t - 0.16));
        if (f.wind) {
          // Een windvlaag (de windzanger): drie witte krullen die meedraaien
          ctx.strokeStyle = 'rgba(240, 250, 255, 0.85)';
          ctx.lineWidth = 1.3;
          for (let s = 0; s < 3; s++) {
            const q = punt(Math.max(0, t - s * 0.07));
            const r = 3.2 - s * 0.7;
            const draai = t * 14 + s * 2;
            ctx.beginPath();
            ctx.arc(q[0], q[1] - s * 1.5, r, draai, draai + Math.PI * 1.4);
            ctx.stroke();
          }
          continue;
        }
        if (f.vuur) {
          // Een vuurbal met een gloeiende staart
          for (let s = 4; s >= 1; s--) {
            const q = punt(Math.max(0, t - s * 0.04));
            ctx.fillStyle = `rgba(255, ${120 + s * 20}, 40, ${0.15 * (5 - s)})`;
            ctx.beginPath();
            ctx.arc(q[0], q[1], 1.5 + (4 - s) * 0.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffd36a';
          ctx.beginPath();
          ctx.arc(kop[0], kop[1], 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ff7a2a';
          ctx.beginPath();
          ctx.arc(kop[0] + 0.6, kop[1] + 0.6, 2, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        if (f.steen && f.groot) {
          // Een steen van een trebuchet: groot, met een staart en een schaduw die over de grond vliegt
          const gx = f.x1 + (f.x2 - f.x1) * t;
          const gy = f.y1 + (f.y2 - f.y1) * t;
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath();
          ctx.ellipse((gx - gy) * HALVE_BREEDTE, (gx + gy) * HALVE_HOOGTE, 4, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          for (let s = 4; s >= 1; s--) {
            const q = punt(Math.max(0, t - s * 0.025));
            ctx.fillStyle = `rgba(200,195,185,${0.07 * (5 - s)})`;
            ctx.beginPath();
            ctx.arc(q[0], q[1], 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#6b6a66';
          ctx.beginPath();
          ctx.arc(kop[0], kop[1], 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.fillRect(kop[0] - 2, kop[1] - 2.2, 2, 2);
          continue;
        }
        if (f.steen) {
          ctx.fillStyle = '#6b6a66';
          ctx.beginPath();
          ctx.arc(kop[0], kop[1], 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.fillRect(kop[0] - 1.4, kop[1] - 1.6, 1.4, 1.4);
          continue;
        }
        ctx.strokeStyle = '#2e2114';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(staart[0], staart[1]);
        ctx.lineTo(kop[0], kop[1]);
        ctx.stroke();
        ctx.fillStyle = '#f1ead8';
        ctx.fillRect(kop[0] - 0.9, kop[1] - 0.9, 1.8, 1.8);
      }
      ctx.lineCap = 'butt';
      // Bloed en klappen: rode spettertjes die wegvliegen en vallen, en een lichtflits bij een klap
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'bloed' && f.soort !== 'klap') continue;
        const t = Math.min(1, Math.max(0, (nu - f.van) / f.duur));
        const wx = (f.x - f.y) * HALVE_BREEDTE;
        const wy = (f.x + f.y) * HALVE_HOOGTE - (f.h || 0);
        if (f.soort === 'klap') {
          ctx.strokeStyle = `rgba(255, 245, 200, ${1 - t})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const hoek = k * 1.57 + 0.5;
            ctx.moveTo(wx + Math.cos(hoek) * 2, wy + Math.sin(hoek) * 2);
            ctx.lineTo(wx + Math.cos(hoek) * (4 + t * 6), wy + Math.sin(hoek) * (4 + t * 6));
          }
          ctx.stroke();
          continue;
        }
        const n = f.groot ? 14 : 6;
        const sec = t * f.duur / 1000;
        for (let j = 0; j < n; j++) {
          const toeval = Math.sin(f.van * 0.013 + j * 12.9898) * 43758.5453;
          const r1 = toeval - Math.floor(toeval);
          const r2 = (toeval * 7.31) - Math.floor(toeval * 7.31);
          const hoek = r1 * Math.PI * 2;
          const snel = 18 + r2 * (f.groot ? 46 : 30);
          const px = wx + Math.cos(hoek) * snel * sec;
          const py = wy + Math.sin(hoek) * snel * 0.5 * sec - 14 * sec + 70 * sec * sec;
          ctx.fillStyle = `rgba(${170 + Math.floor(r2 * 50)}, 14, 14, ${1 - t * t})`;
          const gr = f.groot ? 2.1 : 1.6;
          ctx.fillRect(px - gr / 2, py - gr / 2, gr, gr);
        }
      }
      // Hugo graaft (0.178.0): een gouden pijl wijst naar waar hij onder de grond zit, met een balkje voor hoe ver hij is.
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'graaf' || nu - f.van >= f.duur || !f.e || f.e.dood) continue;
        const wx = (f.e.x - f.e.y) * HALVE_BREEDTE;
        const wy = (f.e.x + f.e.y) * HALVE_HOOGTE - 22 + Math.sin(nu / 180) * 3;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(wx, wy + 12);
        ctx.lineTo(wx - 10, wy);
        ctx.lineTo(wx - 4, wy);
        ctx.lineTo(wx - 4, wy - 11);
        ctx.lineTo(wx + 4, wy - 11);
        ctx.lineTo(wx + 4, wy);
        ctx.lineTo(wx + 10, wy);
        ctx.closePath();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(30, 18, 6, 0.9)';
        ctx.stroke();
        ctx.fillStyle = '#f3d37a';
        ctx.fill();
        ctx.lineJoin = 'miter';
        const deel = f.vakken.length > 1 ? Math.min(1, f.g.deel / (f.vakken.length - 1)) : 1;
        ctx.fillStyle = 'rgba(20, 12, 6, 0.85)';
        ctx.fillRect(wx - 15, wy - 19, 30, 5);
        ctx.fillStyle = '#c8954a';
        ctx.fillRect(wx - 14, wy - 18, 28 * deel, 3);
      }
      // Helden (0.133.0): de naam van de ability boven de held, en gouden vonken boven herstelde bouwwerken
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'heldtekst' && f.soort !== 'vonken') continue;
        const t = Math.min(1, Math.max(0, (nu - f.van) / f.duur));
        const fx = f.e ? f.e.x : f.x;
        const fy = f.e ? f.e.y : f.y;
        const wx = (fx - fy) * HALVE_BREEDTE;
        const wy = (fx + fy) * HALVE_HOOGTE - (f.h || 0);
        if (f.soort === 'heldtekst') {
          const op = t < 0.15 ? t / 0.15 : 1;
          ctx.globalAlpha = op * Math.min(1, (1 - t) * 3);
          ctx.font = 'bold 9px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(20, 12, 6, 0.9)';
          const y = wy - 38 - t * 10;
          ctx.strokeText(f.tekst, wx, y);
          ctx.fillStyle = f.kleur || '#f3d37a';
          ctx.fillText(f.tekst, wx, y);
          ctx.globalAlpha = 1;
          ctx.textAlign = 'start';
          continue;
        }
        for (let j = 0; j < 12; j++) {
          const toeval = Math.sin(f.van * 0.017 + j * 9.17) * 43758.5453;
          const r1 = toeval - Math.floor(toeval);
          const r2 = (toeval * 5.13) - Math.floor(toeval * 5.13);
          const px = wx + (r1 - 0.5) * 30;
          const py = wy - 10 - r2 * 16 - t * 22;
          const fl = 0.5 + 0.5 * Math.sin(nu / 60 + j);
          ctx.fillStyle = `rgba(255, ${200 + Math.floor(fl * 50)}, 110, ${(1 - t) * (0.5 + 0.5 * fl)})`;
          ctx.fillRect(px - 1, py - 1, 2, 2);
        }
      }
      // De ruiter van de Rouwbanier met Wessel over zijn zadel (proloog)
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'ruiter') continue;
        const t = Math.min(1, Math.max(0, (nu - f.van) / f.duur));
        // Positie langs de route (gelijke stukken per deel)
        const r = f.route;
        const deel = t * (r.length - 1);
        const k = Math.min(r.length - 2, Math.floor(deel));
        const u = deel - k;
        const x = r[k][0] + (r[k + 1][0] - r[k][0]) * u;
        const y = r[k][1] + (r[k + 1][1] - r[k][1]) * u;
        // In de poortdoorgang (en net erachter, achter de muur) is hij even niet te zien, net als gewone eenheden:
        // anders lijkt hij over de muur te rijden (effecten worden boven alles getekend).
        // Vervagen: hoe dichter bij het midden van een poort, hoe doorzichtiger (in de boog helemaal weg).
        const tx = Math.floor(x), ty = Math.floor(y), Bk = kaart.breedte;
        let dPoort = 9;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const vx = tx + dx, vy = ty + dy;
          if (vx < 0 || vy < 0 || vx >= Bk || kaart.object[vy * Bk + vx] !== OBJECT.POORT) continue;
          dPoort = Math.min(dPoort, Math.hypot(vx + 0.5 - x, vy + 0.5 - y));
        }
        const zicht = Math.max(0, Math.min(1, (dPoort - 0.35) / 1.1));
        if (zicht <= 0) continue;
        const wx = (x - y) * HALVE_BREEDTE;
        const wy = (x + y) * HALVE_HOOGTE;
        const dxs = (r[k + 1][0] - r[k][0]) - (r[k + 1][1] - r[k][1]);
        const kant = dxs >= 0 ? 1 : -1;
        const galop = Math.sin(nu / 70);
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(kant * 1.5, 1.5);
        // Een fakkelgloed, zodat je hem in het donker ziet
        ctx.globalAlpha = zicht;
        const gloed = ctx.createRadialGradient(4, -26, 2, 4, -26, 30);
        gloed.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
        gloed.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.fillStyle = gloed;
        ctx.beginPath(); ctx.arc(4, -26, 30, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = (t > 0.92 ? (1 - t) / 0.08 : 1) * zicht;
        tekenRuiter(ctx, galop, nu);
        ctx.restore();
      }
      // Genezen: een gouden gloed die opstijgt bij wie de heler geneest
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'heel') continue;
        const t = Math.min(1, Math.max(0, (nu - f.van) / f.duur));
        const wx = (f.x - f.y) * HALVE_BREEDTE;
        const wy = (f.x + f.y) * HALVE_HOOGTE - (f.h || 0) - 10 - t * 10;
        ctx.fillStyle = `rgba(${f.kleur || '255, 224, 120'}, ${0.55 * (1 - t)})`;   // 0.182.0: ook ijs (blauw), gif (groen), schild
        ctx.beginPath();
        ctx.arc(wx, wy, 5 + t * 3, 0, Math.PI * 2);
        ctx.fill();
        if (f.kleur) continue;
        ctx.fillStyle = `rgba(255, 255, 220, ${0.9 * (1 - t)})`;
        ctx.fillRect(wx - 0.6, wy - 3, 1.2, 6);
        ctx.fillRect(wx - 3, wy - 0.6, 6, 1.2);
      }
      // Smoke Wagon (0.182.0): een grijze rookwolk die opzwelt, blijft hangen en aan het eind optrekt.
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'rookwolk') continue;
        const t = Math.min(1, (nu - f.van) / f.duur);
        const dicht = Math.min(1, t * 6) * (t > 0.85 ? (1 - t) / 0.15 : 1);
        const wx = (f.x - f.y) * HALVE_BREEDTE;
        const wy = (f.x + f.y) * HALVE_HOOGTE;
        const r = (f.straal || 2) * HALVE_BREEDTE;
        for (let k = 0; k < 14; k++) {
          const h = k * 2.39996 + (nu / 4000) * (k % 2 ? 1 : -1);
          const af = (0.25 + ((k * 37) % 10) / 14) * r;
          const px = wx + Math.cos(h) * af;
          const py = wy + Math.sin(h) * af * 0.5 - 10 - (k % 3) * 6;
          const pr = r * (0.28 + (k % 4) * 0.06);
          ctx.fillStyle = `rgba(${150 + (k % 3) * 15}, ${150 + (k % 3) * 15}, ${155 + (k % 3) * 15}, ${0.42 * dicht})`;
          ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Ontploffingen van vuur en brandend hout
      for (let i = 0; i < effecten.length; i++) {
        const f = effecten[i];
        if (f.soort !== 'vuur' && f.soort !== 'brand') continue;
        const wx = (f.x - f.y) * HALVE_BREEDTE;
        const wy = (f.x + f.y) * HALVE_HOOGTE;
        if (f.soort === 'vuur') {
          const t = (nu - f.van - (f.wacht || 0)) / (f.duur - (f.wacht || 0));
          if (t < 0 || t > 1) continue;
          const r = 6 + t * 26;
          ctx.fillStyle = `rgba(255, 140, 40, ${0.45 * (1 - t)})`;
          ctx.beginPath();
          ctx.ellipse(wx, wy, r, r * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 220, 110, ${0.8 * (1 - t)})`;
          ctx.beginPath();
          ctx.arc(wx, wy - 6 - t * 8, 5 * (1 - t) + 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Een paar flakkerende vlammetjes
          for (let j = 0; j < 4; j++) {
            const fl = Math.sin(nu / 90 + j * 1.7 + f.x * 3) * 0.5 + 0.5;
            const fx = wx - 9 + j * 6;
            const fy = wy - 10 - (j % 2) * 6;
            ctx.fillStyle = `rgba(255, ${110 + fl * 90}, 30, 0.85)`;
            ctx.beginPath();
            ctx.moveTo(fx - 3, fy + 4);
            ctx.quadraticCurveTo(fx - 2, fy - 4 - fl * 5, fx, fy - 9 - fl * 5);
            ctx.quadraticCurveTo(fx + 2, fy - 4 - fl * 5, fx + 3, fy + 4);
            ctx.fill();
          }
        }
      }
    }

    if (staat.valken) staat.valken.teken(ctx, t);   // de valken van Falconer, boven alles uit (level 9)

    nabewerking.toepassen(ctx, canvas);

    // De sneeuwstorm (level 9): een witte wand over alles, met heldere plekken rond je eigen mannen.
    if (staat.storm && staat.storm.sterkte() > 0) {
      tekenStorm(staat.storm.sterkte(), staat.storm.zicht(), t, staat.eenheden);
      // Je eigen bevel zie je door de storm heen.
      if (doelRingNu) {
        ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]);
        doelRing(doelRingNu.wx, doelRingNu.wy, doelRingNu.deel, doelRingNu.aanval);
        ctx.setTransform(1, 0, 0, 1, 0, 0);   // zoals tekenStorm hem achterlaat
      }
    }

    // Rutgers schreeuw boven alles (zeeleven).
    if (staat.zee) { ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]); staat.zee.tekenBoven(ctx); }
    if (staat.heerRoep) { ctx.setTransform(basis[0], 0, 0, basis[3], basis[4], basis[5]); staat.heerRoep.tekenBoven(ctx); }

    // Weer en waas van het landschap van dit level. Het weer hangt in de wereld
    // (beweegt niet mee met de camera); de waas ligt over het hele scherm.
    if (sfeerAan && profiel) {
      if (!sfeerLicht && profiel.deeltjes !== 'geen') {
        // 0.149.0: ver uitgezoomd tekenen we het weer niet kleiner dan bij zoom 0,45: anders is de regen
        // onzichtbaar en kost een hele kaart vol druppels veel te veel.
        const wz = Math.max(camera.zoom, CONFIG.camera.zoomMin) * pixelRatio;
        const hb = canvas.width / 2 / wz;
        const hh = canvas.height / 2 / wz;
        ctx.setTransform(wz, 0, 0, wz, Math.round(canvas.width / 2 - camera.x * wz), Math.round(canvas.height / 2 - camera.y * wz));
        sfeer.tekenWeer(ctx, camera.x - hb - HALVE_BREEDTE - 8, camera.y - hh - TEGEL_HOOGTE, camera.x + hb + HALVE_BREEDTE + 8, camera.y + hh + RUIMTE_ONDER, t);
      }
      // Greyford: elke gevallen muur (beide poorten weg) laat de mist een stuk optrekken. Eens per seconde bekeken.
      if (kaart.tolMuren && kaart.tolMuren.length && t - mistCheck > 1) {
        mistCheck = t;
        const mx = kaart.start[0].x;
        const gevallen = kaart.tolMuren.filter((w) => kaart.object[w.rij * kaart.breedte + mx] !== OBJECT.POORT && kaart.object[(w.rij + w.lagen - 1) * kaart.breedte + mx] !== OBJECT.POORT).length;
        sfeer.zetWaasFactor(1 - gevallen * 0.3);
      }
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      sfeer.tekenWaas(ctx, canvas.width / pixelRatio, canvas.height / pixelRatio, t);
    }

    // De nacht (proloog): een donkerblauwe waas over de wereld, 0 tot 1.
    const nacht = staat.nacht ? staat.nacht() : 0;
    if (nacht > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(10, 16, 46, ${0.5 * Math.min(1, nacht)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Het kader waarmee je soldaten kiest, in schermmaat over alles heen.
    if (staat.kader) {
      const k = staat.kader;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.fillStyle = 'rgba(255, 233, 138, 0.12)';
      ctx.strokeStyle = '#ffe98a';
      ctx.lineWidth = 1.5;
      ctx.fillRect(k.x1, k.y1, k.x2 - k.x1, k.y2 - k.y1);
      ctx.strokeRect(k.x1, k.y1, k.x2 - k.x1, k.y2 - k.y1);
    }
  }

  // Voor het testen: welke variant van een plaatje er op een tegel staat.
  const variantOp = (x, y) => {
    const i = y * kaart.breedte + x;
    const asset = objectOp(i);
    return asset && asset.varianten ? asset.varianten.indexOf(objectBeeld[i]) : -1;
  };

  // Het poppetje van een soldaat (blauw, naar rechts) voor de kaartjes in de kazerne (0.134.0).
  const figuurVan = (nr) => {
    const a = soldaten[nr] && soldaten[nr][0];
    if (!a) return null;
    return (a.rechts && a.rechts[0]) || a.beeld || (a.varianten && a.varianten[0]) || null;
  };
  return { assetsVernieuwd: () => { assetVersie++; objecten = OBJECT_ASSET.map((naam) => (naam ? assets.haal(naam) : null)); objectenRood = OBJECT_ASSET.map((naam) => (naam && assets.heeft('rood.' + naam.split('.')[1]) ? assets.haal('rood.' + naam.split('.')[1]) : null)); objectenBond = maakObjectenBond(); }, zetZon: (aan) => sfeer.zetZon(aan), figuurVan, zetWimpels: (aan) => { wimpels = !!aan; }, zetHekDoel: (f) => { hekDoel = f; }, zetKijker: (e) => { kijker = e; }, pasGrootteAan, maakOverzichtKlaar: () => landschap.maakOverzichtKlaar(), teken, kiesPlaatjes, maakSchim, variantOp, zetDoorzicht: (aan) => { doorzicht = !!aan; }, doorzicht: () => doorzicht, aantalGetekend: () => getekend, aantalInPoort: () => inPoort, sfeerLicht: () => sfeerLicht };
}
