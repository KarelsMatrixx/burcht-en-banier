// Welke plaatjes er zijn: per naam de beelden, de scherpte (z), de doekpixels per eenheid (ppu) en de kijkhoek.
import { groep, zet, draai, staaf } from './basis.js';
import { mens, ruiter, paard, hond } from './mensen.js';
import * as K from './kasteel.js';
import * as G from './gebouwen.js';
import * as MA from './machines.js';
import { BUIT } from './schat.js';
import * as N from './natuur.js';
import { SOLDATEN, LADDERDRAGER, RUITERS, WERKERS, KONINGEN, HEREN, DIRK } from './troepen.js';

export const SPRITES = {};
const LOOP = [0, 1, 2, 3].map((fase) => ({ fase })), sla = (n = 2, actie = 'sla') => Array.from({ length: n }, (_, f) => ({ actie, f }));
// Volgorde van de beelden: 4 lopen en dan per houding (h) een reeks.
function figuur(naam, maak, { z = 3, maat = 18, hoek = 55, houdingen = [['sla', 2]], ...rest } = {}) {
  const h = {}; let n = 4; const rij = [...LOOP]; for (const [soort, k] of houdingen) { h[soort] = n; n += k; rij.push(...sla(k, soort)); }
  SPRITES[naam] = { z, ppu: z * maat, hoek, spiegel: true, onder: 4, wijd: 3.6, hoog: 2.6, beelden: rij.map((s) => () => (s.actie === 'schiet' ? groep(draai(maak(s), 0, 0.5, 0)) : maak(s))), extra: { hd: h } };
  Object.assign(SPRITES[naam], rest);
}
for (const [n, o] of Object.entries(SOLDATEN)) figuur('e_' + n, (s) => mens(o, s), { houdingen: n === 'speerwerper' ? [['schiet', 2], ['sla', 2]] : o.boog || o.kruisboog || ['windzanger', 'vlammenwever', 'slinger', 'ijsmaagd', 'doornheks'].includes(n) ? [['schiet', 2]] : [['sla', 2]] });
for (const [n, o] of Object.entries(RUITERS)) figuur('e_' + n, (s) => ruiter(o, s), { maat: 16, hoek: 90, houdingen: n === 'boogruiter' ? [['schiet', 2]] : [['sla', 2]] });
figuur('e_paard', (s) => paard({}, s), { maat: 16, hoek: 90 });
figuur('e_hond', (s) => hond({}, s), { maat: 16, hoek: 80 });
figuur('e_ladderdrager', (s) => { const g = groep(mens({ ...LADDERDRAGER, wapen: null }, s)); const l = groep(...[-0.14, 0.14].map((x) => staaf([x, 0, -1.0], [x, 0, 1.0], 0.032, 0xa87b4a))); for (let i = -4; i <= 4; i++) l.add(staaf([-0.14, 0, i * 0.22], [0.14, 0, i * 0.22], 0.022, 0xc79a62)); g.add(draai(zet(l, 0.36, s.actie ? 1.15 : 1.28, s.actie ? 0.3 : 0.05), s.actie ? (s.f ? -1.15 : -1.4) : 0.08)); return g; }, { hoek: 70 });
for (const [n, o] of Object.entries(WERKERS)) figuur('w_' + n, (s) => mens(o, s), { houdingen: [['last', 4], ['hak', 4]] });
// last lopen: de benen bewegen mee
for (const n of Object.keys(WERKERS)) { const s = SPRITES['w_' + n], o = WERKERS[n]; s.beelden = s.beelden.map((b, i) => (i >= 4 && i < 8 ? () => mens(o, { fase: i - 4, actie: 'last', f: i - 4 }) : b)); }
for (const [n, o] of Object.entries(KONINGEN)) figuur('h_' + n, (s) => mens(o, s), { maat: 21, hoek: 58 });
for (const [n, o] of Object.entries(HEREN)) figuur('h_' + n, (s) => mens(o, s), { maat: ['dorp1', 'dorp2', 'dorp3', 'dorp4', 'kind', 'priester', 'wessel', 'bartholt'].includes(n) ? 18 : 20.5, hoek: 57, houdingen: n === 'ravenmagier' ? [['sla', 2], ['schiet', 2]] : [['sla', 2]] });
figuur('h_dirk', (s) => ruiter(DIRK, s), { maat: 17, hoek: 90 });
figuur('h_leeuw', (s) => hond({ leeuw: true, vacht: 0xd89a44, schaal: 1.35 }, s), { maat: 17, hoek: 80 });

// De ijsvisser en de zeehond op en rond het ijs van level 9 (js/ijs.js): per beeld een stand.
const LOS = (beelden) => ({ z: 3, ppu: 54, spiegel: true, onder: 4, wijd: 3.6, hoog: 2.6, hoek: 80, beelden });
SPRITES.n_ijsvisser = LOS([0, 0.12].map((op) => () => N.ijsvisser(op))); SPRITES.n_zeehond = LOS([0, 0.1].map((op) => () => N.zeehond(op)));

// ---- wat op een tegel staat: 1 eenheid = 1 tegel, scherpte 2 ----
const TEGEL = 45.2548;
export function tegel(naam, beelden, o = {}) { SPRITES[naam] = { z: 2, ppu: 2 * TEGEL, wijd: 2.2, hoog: 3, onder: 17, straal: 2, beelden: [].concat(beelden), ...o }; }
const zestien = (maak) => Array.from({ length: 16 }, (_, m) => () => maak(m));
// Muren en torens: ook 1,25 keer zo hoog, voor kastelen met "hoog" in data/kastelen.json.
for (const [achter, f] of [['', 1], ['_hoog', 1.25]]) {
  const h = (x) => Math.round(x * f);
  tegel('k_muur' + achter, zestien((m) => K.muur(h(40), m))); tegel('k_toren' + achter, () => K.toren(h(78)), { hoog: 3.6 }); tegel('k_wachttoren' + achter, () => K.wachttoren(h(62))); tegel('k_moordgatentoren' + achter, () => K.moordgatentoren(h(68)));
  tegel('k_poort' + achter, [false, true].flatMap((l) => Array.from({ length: 9 }, (_, i) => () => K.poort(h(58), l, i / 8))));
}
for (const [s, h] of [['palissade', 34], ['spijkers', 42], ['versterkt', 46]]) tegel('k_muur_' + s, zestien((m) => K.muur(h, m, s)));
for (const [s, h] of [['hout', 56], ['uitkijk', 80], ['bastion', 52]]) tegel('k_wachttoren_' + s, () => K.wachttoren(h, s), { hoog: 4 });
for (const [s, h] of [['versterkt', 60], ['poortgebouw', 68]]) tegel('k_poort_' + s, [false, true].flatMap((l) => Array.from({ length: 9 }, (_, i) => () => K.poort(h, l, i / 8, s))), { hoog: 3.6 });
for (const [n, stijl] of [['', null], ['_a', 'a']]) { tegel('k_burcht' + n, zestien((m) => K.burcht(74, m, false, stijl)), { hoog: 5 }); tegel('k_banier' + n, () => K.burcht(74, 15, true, stijl), { hoog: 6.4, straal: 4, extra: { top: Math.round(K.burchtTop(74, stijl)) } }); }
tegel('k_kampvloer', () => K.kampvloer(7)); tegel('k_kampburcht', () => K.commandotent(), { wijd: 3.4, hoog: 4 });
for (const [n, hout] of [['wit', false], ['hout', true]]) { tegel('d_' + n, Array.from({ length: 9 }, (_, i) => () => K.dijkstuk(i, hout))); tegel('d_poort' + n, Array.from({ length: 8 }, (_, i) => () => K.dijkpoort(i, hout))); }
for (const [n, maak] of Object.entries(K.OPBOUW)) tegel('v_' + n, maak, { hoog: 3.6, wijd: 3 });
for (const [n, rij] of Object.entries(N.BOMEN)) tegel('n_' + n, rij, { hoog: 3.4 });
tegel('n_steen', [0, 1, 2].map((v) => () => N.rots({ v }))); tegel('n_steen_sneeuw', [0, 1, 2].map((v) => () => N.rots({ sneeuw: true, v }))); tegel('n_ijzer', () => N.rots({ erts: true }));
for (const [n, rij] of Object.entries(N.KLEIN)) tegel('l_' + n, rij, { wijd: n === 'akker' ? 1.6 : 1.2, hoog: 1, straal: n === 'akker' ? 1.6 : 1 });   // klein spul op de grond
tegel('n_graf', [0, 1, 2, 3].map((v) => () => N.graf(v)));

// Gebouwen. kv = welk veld van assets.json de sleutelkleur K geeft, bv = dat voor B.
const KV = { tent: 'accent', houthakker: 'daken', boomgaard: 'appel', steengroeve: 'kleur', kazerne: 'kleur', heldenzaal: 'kleur', stal: 'kleur', sluis: 'accent', haven: 'vlag', vissershut: 'vlag', kroeg: 'daken', bakkerij: 'daken' };
const HOOG = { raaftoren: 6.4, valkentoren: 6.4, archieftoren: 5, kraan: 3.4 };
const ROOK = { huis: [0.02, 1.15, -0.2], woning: [0.02, 1.15, -0.2], bakkerij: [0, 1.25, -0.2], mijngang: [-0.2, 1.42, -0.12], smederij: [-0.12, 1.42, -0.22], kampvuur: [0, 0.6, 0], kroeg: [-0.02, 1.15, -0.24], haardhal: [0.14, 1.5, -0.16], magiertoren: [-0.2, 0.4, 0.46] };
for (const [n, rij] of Object.entries(G.HUIZEN)) tegel('g_' + n, rij, { extra: { kv: 'daken', ...(ROOK[n] ? { rook: G.plek(...ROOK[n]) } : {}) } });
for (const [n, maak] of Object.entries({ ...G.GEBOUWEN, ...G.WONDEREN })) tegel('g_' + n, maak, { hoog: HOOG[n] || 3.8, wijd: 2.8, straal: 3, extra: { ...(KV[n] ? { kv: KV[n] } : {}), ...(ROOK[n] ? { rook: G.plek(...ROOK[n]) } : {}) } });
tegel('g_jarlshal', G.jarlshal, { wijd: 4.6, hoog: 3.4 }); tegel('g_erf', G.erf);

// Belegeringswapens: rijden 4 beelden, dan de houding. Schepen: varianten naar rechts; links is het spiegelbeeld.
for (const [n, [maak, houding, k, m]] of Object.entries(MA.MACHINES)) SPRITES['m_' + n] = { z: 3, ppu: 3 * m, hoek: 112, spiegel: true, onder: 4, wijd: n === 'trebuchet' ? 6.2 : 4.4, hoog: n === 'trebuchet' ? 5.2 : n === 'belegeringstoren' ? 5 : 3.4, straal: 3.6, beelden: [...[0, 1, 2, 3].map((fase) => () => maak({ fase: n === 'trebuchet' || n === 'ballista' ? 0 : fase })), ...sla(k, houding).map((s) => () => maak(s))], extra: { hd: { [houding]: 4 } } };
const BOOT = { z: 2, hoek: 118, spiegel: true, onder: 6, wijd: 4, hoog: 3.4, straal: 2.4 };
SPRITES.s_schip = { ...BOOT, ppu: 2 * 37, beelden: [() => MA.schip()], extra: { kv: 'zeil' } };
SPRITES.s_viking = { ...BOOT, ppu: 2 * 37, beelden: [() => MA.schip({ draak: true, kleur: 0x7a5030, banen: ['K', 0xf4efe0, 'K', 0xf4efe0, 'K'] })], extra: { kv: 'zeil' } };
SPRITES.s_visboot = { ...BOOT, ppu: 2 * 40, beelden: [0, 1, 2].map((i) => () => MA.visboot(i)) };
tegel('x_buit', BUIT, { z: 3, ppu: 3 * 62, wijd: 2.4, hoog: 1.8 });   // de Treasury in de Store
