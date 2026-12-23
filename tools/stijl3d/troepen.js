// Alle soldaten, werkers en helden: per figuur de keuzes voor mensen.js. 'K' is de kleur van het leger.
import { THREE, M, groep, zet, draai, maat, doos, cil, bol, kegel, staaf, ring, plaat, mesh, goud, staal, GOUD, LEER, HOUT, HOUTD, IJZER, klomp } from './basis.js';
import { kroon, KOP } from './mensen.js';

const eikenblad = (k = GOUD) => () => plaat([[0, -0.13], [0.05, -0.05], [0.1, -0.06], [0.07, 0], [0.12, 0.03], [0.06, 0.06], [0.05, 0.11], [0, 0.15], [-0.05, 0.11], [-0.06, 0.06], [-0.12, 0.03], [-0.07, 0], [-0.1, -0.06], [-0.05, -0.05]], 0.02, M(k, { metaal: 0.2 }));
const HARNAS = { lijf: 'harnas', schouders: true, mouw: 0x9aa6b6, hand: 0x5a6475, broek: 0x8b96a6, laars: 0x4a3a2c };

export const SOLDATEN = {
  ridder: { ...HARNAS, hoofd: 'helm', wapen: 'zwaard', schild: 'wapen', mantel: 'K:0.75', mantelLang: 0.8, mantelWijd: 0.38 },
  bijlridder: { ...HARNAS, hoofd: 'openhelm', kam: 'K', tabberd: null, banden: true, sjerp: 'K', baard: 0x6b3f22, baardLang: 0.12, wapen: 'strijdbijl', broek: 0x4a3a2c },
  zwaardvechter: { ...HARNAS, hoofd: 'openhelm', kam: 'K', tabberd: 0x7d828c, sjerp: 'K', wapen: 'zwaard', schild: 'rond' },
  banierdrager: { ...HARNAS, hoofd: 'openhelm', kruis: 0xf4efdc, wapen: 'banier' },
  heler: { lijf: 'gewaad', kleur: 0xf1ead8, hoofd: 'kap', kap: 0xf1ead8, kapPunt: 0, kruis: 'K', riem: 'K:0.85', wapen: 'staf', stafKop: KOP.lichtlamp, haar: 0x8a6a4a },
  steenwachter: { lijf: 'harnas', staal: 0x8f9598, staal2: 0x74797c, tabberd: null, sjerp: null, schouders: 'mos', hoofd: 'steenkop', mouw: 0x8f9598, hand: 0x74797c, broek: 0x74797c, laars: 0x666b6e, breed: 1.3, armDik: 0.13, beenDik: 0.15, riem: 'K', schaal: 1.12, kopY: 1.42, embleem: () => groep(...[-0.1, 0, 0.1].map((x) => doos(0.03, 0.2 - Math.abs(x), 0.03, M(0x8fe6ff, { gloed: 1 }), x, 0.02, 0))) },
  windzanger: { lijf: 'gewaad', kleur: 0x4f8074, hoofd: 'kap', kap: 'K', haar: 0xd8dce0, sjerp: 'K', links: 'wind', wapen: null, zoom: 0xd8f0e8 },
  saboteur: { kleur: 0x34322f, mouw: 0x2a2826, broek: 0x26241f, hoofd: 'kap', kap: 0x26241f, sjerp: 'K', rug: 'zak', wapen: 'fakkel', halsdoek: 'K' },
  ziener: { lijf: 'gewaad', kleur: 0xcfc8b6, hoofd: 'kap', kap: 'K', baard: 0xeae6dc, baardLang: 0.2, lapje: true, riem: 'K', wapen: 'staf', stafKop: KOP.blauwlamp },
  ingenieur: { kleur: 0xb39a6b, schort: 0x6a4526, hoofd: 'ketelhoed', staal: 0x8b8f98, haar: 0x6b4528, baard: 0x6b4528, wapen: 'moker', wapenMaat: 0.8, halsdoek: 'K', broek: 0x4a3a2c, kopExtra: () => ring(0.25, 0.035, M('K'), 0, 0.11, 0) },
  hellebaardier: { ...HARNAS, hoofd: 'pothelm', tabberd: null, banden: true, sjerp: 'K', wapen: 'hellebaard' },
  vuurboogschutter: { kleur: 0x8a5a34, vest: 0xc8682a, mouw: 'K:0.85', hoofd: 'kap', kap: 'K', boog: 1, vuurpijl: true, rug: 'koker', veer: 0xff8a20 },
  boogschutter: { kleur: 0x9a7446, mouw: 'K:0.85', hoofd: 'kap', kap: 'K', boog: 1, rug: 'koker', halsdoek: 'K' },
  langboog: { kleur: 0x3f6b3a, hoofd: 'baret', muts: 0x2f5530, veer: 0xf4efe0, sjerp: 'K', mouw: 0x4f7c46, boog: 1.4, rug: 'koker', halsdoek: 'K' },
  kruisboogschutter: { kleur: 'K', mouw: 0x9aa6b6, hoofd: 'ketelhoed', haar: 0x4a3524, kruisboog: true, rug: 'koker', schouders: true, broek: 0x4a4a54, sjerp: LEER },
  sluipmoordenaar: { kleur: 0x26262e, mouw: 0x1e1e25, broek: 0x1a1a20, laars: 0x121216, hoofd: 'kap', kap: 0x1e1e26, kapPunt: 0.05, masker: 0x15151a, halsdoek: 'K', riem: 'K', wapen: 'dolk', links: 'dolk', mantel: 0x1a1a22, mantelLang: 0.75, mantelWijd: 0.38 },
  vlammenwever: { lijf: 'gewaad', kleur: 0xb43a24, vlammen: true, hoofd: 'punthoed', haar: 0xeae6dc, baard: 0xeae6dc, baardLang: 0.22, sjerp: 'K', wapen: 'staf', stafKop: KOP.vuur },
  berserker: { lijf: 'bloot', breed: 1.18, armDik: 0.105, mouw: 0xe0a97e, rok: 'K', broek: 0x4a3524, hoofd: 'hoofdband', haar: 0x9a4a1e, baard: 0x9a4a1e, baardLang: 0.15, wapen: 'hamer', links: 'bijl' },
  pavese: { kleur: 0x8a6f4a, mouw: 0x9aa6b6, hoofd: 'ketelhoed', baard: 0x5a3a22, haar: 0x5a3a22, schild: 'pavese', wapen: 'zwaard', halsdoek: 'K' },
  trommelaar: { kleur: 'K', mouw: 0xf0e8d8, broek: 0xece4d2, hoofd: 'baret', veer: 0xf6f2e6, sjerp: 0xf0e8d0, extra: ({ actie, f }) => zet(draai(groep(cil(0.22, 0.22, 0.24, 0xb8382c, 0, 0, 0, 20), ring(0.22, 0.025, goud(), 0, 0.12, 0), ring(0.22, 0.025, goud(), 0, -0.12, 0), cil(0.205, 0.205, 0.26, 0xf4ecd8, 0, 0, 0, 20), ...[-0.1, 0.1].map((x, i) => staaf([x * 1.5, 0.34 - (actie && f === i ? 0.17 : 0), 0.1], [x * 0.6, 0.15 + (actie && f === i ? 0 : 0.16), -0.02], 0.016, HOUTD))), 0.3), 0, 0.84, 0.44) },
  huurling: { lijf: 'bloot', broek: 0x3a2c22, rok: 0x4a3424, vest: 0x6a4a2e, kleur: 0xe0a97e, mouw: 0xd49a70, hoofd: 'bandana', haar: 0x2a1c12, baard: 0x2a1c12, wapen: 'kromzwaard', sjerp: LEER },
  slinger: { kleur: 0xb8a67e, sjerp: 'K', hoofd: 'haar', haar: 0x7a4a28, wapen: 'slinger', links: 'zandzak', riem: LEER },
  speerwerper: { kleur: 0x9a7a4c, halsdoek: 'K', hoofd: 'hoofdband', haar: 0x5a3a22, wapen: 'speer', lengte: 1.4, rug: 'speren', vest: 'K' },
  hondenmeester: { kleur: 0xb08a5a, vest: 0x8a6238, hoofd: 'haar', haar: 0x5a3820, baard: 0x5a3820, wapen: 'knuppel', links: 'hoorn', halsdoek: 'K', bont: 0x9a7850 },
  ijsmaagd: { lijf: 'gewaad', kleur: 0xb8e2f4, baan: 0xf6fcff, zoom: 0xf6fcff, hoofd: 'kap', kap: 'K', haar: 0xeef6fa, kraag: 0xffffff, wapen: 'staf', stafHout: 0xd8eef8, stafKop: KOP.ijs, huid: 0xf0d8cc },
  duelist: { kleur: 'K', mouw: 'K:0.8', broek: 0x2b2530, laars: 0x1c1614, hoofd: 'veerhoed', kraag: 0xf6f0e2, wapen: 'degen', haar: 0x3a281c },
  gifpop: { kleur: 'K', broek: 0xcaa678, mouw: 0xcaa678, hand: 0xcaa678, hoofd: 'poppenkop', links: 'gifles', wapen: null, schaal: 0.8, kopMaat: 1.15, laars: 0x9a7a50, riem: 0x9a8a5a },
  illusionist: { lijf: 'gewaad', kleur: 0x2a3166, hoofd: 'punthoed', muts: 0x2a3166, haar: 0x2a2430, mantel: 'K', wapen: 'spiegel', stand: 'tover', extra: () => groep(...Array.from({ length: 12 }, (_, i) => bol(0.022, M(0xffe89a, { gloed: 0.8 }), Math.sin(i * 2.4) * (0.27 + (11 - i) * 0.0125), 0.15 + i * 0.075, Math.cos(i * 2.4) * (0.27 + (11 - i) * 0.0125)))) },
  doornheks: { lijf: 'gewaad', kleur: 0x4c6b30, hoofd: 'kap', kap: 'K', huid: 0xb6bf86, haar: 0x3c4a28, wapen: 'staf', stafKop: KOP.tak, extra: () => groep(...Array.from({ length: 9 }, (_, i) => maat(zet(klomp(0.06, 0x86b24a, i + 3), Math.sin(i * 2.2) * 0.34, 0.2 + i * 0.07, Math.cos(i * 2.2) * 0.32), 1))) },
  schildweefster: { lijf: 'gewaad', kleur: 0xf0f2f6, zoom: 0xbfe2f6, sjerp: 'K', hoofd: 'vlecht', haar: 0xe2b04a, links: 'licht', wapen: null },
  geestroeper: { lijf: 'gewaad', kleur: 0x4a4a54, baan: 'K', hoofd: 'kap', kap: 0x3c3c46, baard: 0xd8dade, baardLang: 0.15, wapen: 'staf', stafKop: KOP.schimlamp, links: 'geest' },
  grachtgraver: { kleur: 0xb39468, vest: 'K:0.8', hoofd: 'muts', haar: 0x5a3820, baard: 0x5a3820, wapen: 'schop', broek: 0x5e4a32 },
};
export const LADDERDRAGER = { kleur: 'K', mouw: 0x8a7a5a, hoofd: 'openhelm', staal: 0x9a8468, broek: 0x4a3a2c, ladder: true };
export const RUITERS = {
  ruiter: { ...HARNAS, hoofd: 'helm', wapen: 'zwaard', schild: 'wapen', mantel: 'K:0.75', mantelLang: 0.6 },
  boogruiter: { kleur: 0x8a6238, mouw: 0x9a7446, hoofd: 'kap', kap: 'K', boog: 0.9, rug: 'koker', paard: {} },
  zwarelansier: { ...HARNAS, hoofd: 'helm', wapen: 'lans', paard: { vacht: 0x4a3830, manen: 0x1c1412, barding: 0x9aa6b6 } },
  verkenner: { kleur: 0x7a5a38, hoofd: 'baret', veer: 0xe8c04a, wapen: 'speer', lengte: 1.9, mantel: 'K', mantelLang: 0.6, paard: { vacht: 0xd0a468, manen: 0xf0e2bc } },
  schaduwruiter: { kleur: 0x1c1e2a, mouw: 0x1c1e2a, hoofd: 'schimkap', kap: 0x1a1c28, ogen: 0x8fd8ff, wapen: 'zwaard', mantel: 0x181a26, mantelLang: 0.75, sjerp: 'K', broek: 0x14161e, paard: { vacht: 0x262a3a, manen: 0x5560a8, gloed: 0x8fd8ff } },
};

const W = { broek: 0x6a5438 };
export const WERKERS = {
  boer: { ...W, kleur: 0xb88e5e, hoofd: 'strohoed', halsdoek: 'K', wapen: 'hooivork', last: 'hooi' },
  paardenboer: { ...W, kleur: 0xa08a5a, hoofd: 'baret', haar: 0x5a3820, links: 'mand', halsdoek: 'K', wapen: 'hooivork', last: 'hooi', schort: 0x7a5a38 },
  houthakker: { ...W, kleur: 0xb39a6b, hoofd: 'muts', haar: 0x5a3820, baard: 0x5a3820, halsdoek: 'K', wapen: 'bijl', last: 'hout' },
  steenhouwer: { ...W, kleur: 0x8d8678, hoofd: 'baret', haar: 0x3a2a1c, halsdoek: 'K', schort: 0x5e4a36, wapen: 'houweel', last: 'steen' },
  fruitteler: { ...W, kleur: 0x8a9a62, hoofd: 'strohoed', halsdoek: 'K', links: 'mand', wapen: null, last: 'appels' },
  zager: { ...W, kleur: 0xc49a5e, hoofd: 'baret', halsdoek: 'K', schort: 0x7a5432, wapen: 'zaag', last: 'planken' },
  tarweboer: { ...W, kleur: 0xc8b06a, hoofd: 'strohoed', halsdoek: 'K', wapen: 'zeis', last: 'tarwe' },
  hopboer: { ...W, kleur: 0x7f9450, hoofd: 'muts', haar: 0x8a5a2a, baard: 0x8a5a2a, links: 'mand', halsdoek: 'K', wapen: 'zeis', last: 'hop' },
  waard: { ...W, kleur: 0x7a4a34, hoofd: 'haar', haar: 0x4a3020, baard: 0x4a3020, schort: 0xf0e8d6, halsdoek: 'K', breed: 1.15, wapen: null, last: 'kroes' },
  visser: { ...W, kleur: 0x5f7a8a, hoofd: 'muts', muts: 0xc8a04a, haar: 0x8a8a8a, baard: 0x9a9a9a, halsdoek: 'K', wapen: 'haak', wapenMaat: 0.85, last: 'vis', laars: 0x3a3a34 },
  bakker: { ...W, kleur: 0xf0e8d8, hoofd: 'koksmuts', schort: 0xfaf6ec, halsdoek: 'K', wapen: null, last: 'brood' },
  mijnwerker: { ...W, kleur: 0x6f6152, hoofd: 'mijnhelm', baard: 0x4a3524, haar: 0x4a3524, halsdoek: 'K', wapen: 'houweel', last: 'koper' },
};

// ---- de koning en zijn uitrustingen uit de Store ----
const KAREL = { lijf: 'harnas', haar: 0x4a2f1e, baard: 0x5a3a26, hoofd: 'kroon', schouders: true, mouw: 0xaab5c4, hand: LEER, broek: 0x8f9aaa, wapen: 'grootzwaard', mantel: 'K:0.62', mantelZoom: GOUD, embleem: eikenblad(), mouwL: 0xaab5c4,
  extra: () => { const b = groep(cil(0.105, 0.105, 0.09, 0x15151a, 0, 0, 0, 12)); return draai(zet(b, -0.3, 1.02, 0.11), 0.9, 0, 0.6); } };
const uit = (o) => ({ ...KAREL, baan: 'K', embleem: null, mantelWijd: 0.58, ...o });
export const KONINGEN = {
  koning: KAREL,
  koning_zwartijzer: uit({ staal: 0x3a3c42, staal2: 0x25262b, tabberd: 0x1c1c22, mouw: 0x3a3c42, broek: 0x28282e, hoofd: 'hoornhelm', schouders: 'stekels', mantel: 0x141418, mantelZoom: 0x9a2a22, kling: 0x4a4c54, gevest: 0x9a2a22 }),
  koning_verguld: uit({ staal: 0xe8c75a, staal2: 0xb8902e, tabberd: 0xf4f1e8, mouw: 0xe8c75a, broek: 0xc8a040, hoofd: 'gevleugeld', schouders: 'groot', mantel: 0xf4f1e8, mantelZoom: 0xe3b23c, kling: 0xfff3c4, klingGloed: 0.4 }),
  koning_winterbont: uit({ staal: 0x9aa2ac, tabberd: 0x6a5038, broek: 0x5a4636, hoofd: 'wolfskop', schouders: 'bont', bont: 0xece8e0, mantel: 0x6e6a66, mantelZoom: 0xf4f0e8, kling: 0xd8f0ff, klingGloed: 0.35, gevest: 0xcfe6f4 }),
  koning_stormkroon: uit({ staal: 0x3a4354, staal2: 0x262d3a, tabberd: 0x18203a, mouw: 0x3a4354, broek: 0x273040, hoofd: 'zweefkroon', schouders: 'storm', ogen: 0x9fe0ff, mantel: 0x141a2c, mantelZoom: 0x7ec8ff, mantelGloed: 0.8, kling: 0xcdeeff, klingGloed: 0.8, gevest: 0x9fd8ff }),
  koning_drakenschub: uit({ staal: 0x9a3226, staal2: 0x5e1a16, tabberd: 0x6a1e18, mouw: 0x9a3226, broek: 0x4a221a, hoofd: 'draak', schouders: 'stekels', schouderKleur: 0xb84a30, vleugels: 0x5a1a14, mantel: null, kling: 0xffa050, klingGloed: 0.9, gevest: 0xe8b040 }),
  koning_schimkoning: uit({ staal: 0x4a5a58, staal2: 0x2e3a38, tabberd: 0x1c2626, mouw: 0x3a4846, broek: 0x222c2c, hoofd: 'schimkap', kap: 0x182222, ogen: 0x7affc8, schouders: 'storm', randKleur: 0x7affc8, mantel: 0x141e1e, mantelZoom: 0x5fd8a8, mantelGloed: 0.7, kling: 0xc8fff0, klingGloed: 0.9, gevest: 0x7affc8 }),
  koning_zonnekeizer: uit({ staal: 0xf4ecd4, staal2: 0xd4c49a, tabberd: 0xfffaf0, mouw: 0xf4ecd4, broek: 0xd4c49a, hoofd: 'zon', schouders: 'groot', mantel: 0xffe9a8, mantelZoom: 0xe8a830, kling: 0xfffbe0, klingGloed: 0.7, gevest: 0xffcc40 }),
  koning_lavaheer: uit({ staal: 0x34302e, staal2: 0x1a1716, tabberd: 0x221e1c, mouw: 0x34302e, broek: 0x262120, hoofd: 'lava', schouders: 'stekels', mantel: 0x1a1614, mantelZoom: 0xff6a10, mantelGloed: 1, kling: 0xffa040, klingGloed: 1, gevest: 0xff8a2a, extra: () => groep(...[[-0.18, 1.05, 0.3], [0.16, 0.8, 0.3], [0.1, 1.15, 0.3]].map(([x, y, z], i) => draai(doos(0.028, 0.2, 0.03, M(0xff7a20, { gloed: 1.3 }), x, y, z * 0.72), 0, 0, i - 0.8))) }),
  koning_sterrenhemel: uit({ staal: 0x2c2f66, staal2: 0x1c1e48, tabberd: 0x141640, mouw: 0x2c2f66, broek: 0x1e2050, hoofd: 'sterrenkroon', schouders: 'storm', randKleur: 0xc8ccff, ogen: 0xffffff, mantel: 0x0e1030, mantelZoom: 0xb8c0ff, mantelGloed: 0.7, kling: 0xf0f0ff, klingGloed: 0.8, gevest: 0xd8daff, extra: () => groep(...Array.from({ length: 12 }, (_, i) => bol(0.024, M(0xffffff, { gloed: 1 }), -0.3 - Math.sin(i) * 0.12, 0.25 + i * 0.07, 0.02 - Math.cos(i * 2) * 0.16))) }),
};

// ---- heren en helden ----
const brons = 0xb0803a;
export const HEREN = {
  reinout: { kleur: 0x9a7a4c, vest: 0x7a5a34, halsdoek: 'K', haar: 0x6b4a2b, wapen: 'speer', schild: 'houtrond', mantel: 'K:0.7', mantelLang: 0.75, mantelWijd: 0.4 },
  mechteld: { kleur: 0x3f6b3a, mouw: 0x4f7c46, hoofd: 'vlecht', haar: 0xa8a8a8, mantel: 0x2f5530, mantelZoom: 'K', boog: 1.15, rug: 'koker', halsdoek: 'K', broek: 0x4a3a2c },
  hademar: { lijf: 'harnas', staal: 0x7f8894, tabberd: null, schort: 0x4a3626, schouders: 'groot', mouw: 0x7f8894, hand: 0x5a6270, broek: 0x5a6270, hoofd: 'haar', haar: 0x8a8a8a, baard: 0x9a9a9a, wapen: 'oorlogshamer', breed: 1.15, armDik: 0.1, mantel: 'K', mantelLang: 0.8 },
  brandt: { kleur: 0x4a3c2c, bont: 0x5e4c3a, hoofd: 'kap', kap: 0x2f5a30, haar: 0x3a2e24, wapen: 'speer', mantel: 0x2f4a2a, mantelZoom: 'K', riem: 'K', kopExtra: () => groep(...[-1, 1].flatMap((k) => [staaf([k * 0.12, 0.2, 0], [k * 0.34, 0.42, 0], 0.026, 0xd8c8a4), staaf([k * 0.34, 0.42, 0], [k * 0.36, 0.66, 0], 0.022, 0xd8c8a4), staaf([k * 0.25, 0.33, 0], [k * 0.2, 0.52, 0], 0.02, 0xd8c8a4), staaf([k * 0.35, 0.5, 0], [k * 0.48, 0.6, 0], 0.018, 0xd8c8a4)])) },
  aleid: { ...HARNAS, hoofd: 'vleugelhelm', tabberd: 0xf2ece0, kruis: 'K', schildKleur: 0xf2ece0, kruisKleur: 'K', wapen: 'zwaard', schild: 'wapen', haar: 0x3a2e24, mantel: 'K', mantelLang: 0.9 },
  lambrecht: { kleur: 0x7a6040, mouw: 0xc8785a, hand: 0xc8785a, schort: 0x5e4228, hoofd: 'hoofdband', haar: 0x7b7468, baard: 0x8d8d88, wapen: 'moker', breed: 1.15, armDik: 0.1, riem: 'K' },
  everhard: { lijf: 'gewaad', kleur: 0x85868a, hoofd: 'haar', haar: 0xb0b0b0, bril: true, kraag: 0x707278, mantel: 'K', wapen: 'hellebaard', embleem: () => groep(draai(cil(0.075, 0.075, 0.04, 0xb8281e, 0, 0.05, 0.05), Math.PI / 2), ...[0, 1, 2].map((i) => doos(0.03, 0.13, 0.02, goud(), -0.14 + i * 0.045, -0.2, 0.1))) },
  rutger: { lijf: 'bloot', breed: 1.25, armDik: 0.11, huid: 0xdca078, mouw: 0xdca078, bont: 0x5e4630, rok: 0x4a3626, hoofd: 'viking', haar: 0x9a5a2a, baard: 0x9a5a2a, baardLang: 0.25, wapen: 'strijdbijl', dubbel: true, mantel: 'K', mantelLang: 0.8, riem: 'K' },
  valkenier: { ...HARNAS, staal: 0x34363e, staal2: 0x24252b, tabberd: null, sjerp: 'K', mouw: 0x34363e, hand: 0x24252b, broek: 0x24252b, laars: 0x18181c, hoofd: 'haar', haar: 0x9a9aa0, wapen: 'zwaard', mantel: 0x1a1a20, mantelLang: 0.9 },
  ottger: { lijf: 'gewaad', kleur: 0x1c1c24, zoom: 0xc0c4cc, hoofd: 'langhaar', haar: 0xececec, baard: 0xf2f2f2, baardLang: 0.4, mantel: 'K', mantelWijd: 0.6, wapen: 'scepter', baan: 0x34343e, schouders: 'stekels', schouderKleur: 0x3a3c44, schaal: 1.1, kopExtra: () => maat(kroon(staal(0x4a4d58), 0.25, 0.11, 8), 1, 1.5, 1) },
  beul: { lijf: 'bloot', breed: 1.32, armDik: 0.12, huid: 0xd49a78, mouw: 0xd49a78, rok: 0x2a211c, broek: 0x241c18, hoofd: 'beulskap', sjerp: 'K', wapen: 'strijdbijl', wapenMaat: 1.15, schaal: 1.12 },
  ravenmagier: { lijf: 'gewaad', kleur: 0x23233f, zoom: 'K', hoofd: 'schimkap', kap: 0x1c1c34, ogen: 0xa8a4ff, wapen: 'staf', stafHout: 0x1c1a24, stafKop: KOP.raaf, mantel: 0x181828, mantelWijd: 0.55, bont: 0x20203a, schaal: 1.08 },
  odila: { lijf: 'gewaad', kleur: 0xf0e2c0, hoofd: 'sluier', sluier: 0xf4ead0, sjerp: 'K', wapen: 'lantaarn', haar: 0xb08a5a },
  morwen: { lijf: 'gewaad', kleur: 0x24305e, hoofd: 'langhaar', haar: 0xeef0f6, riem: 'K', mantel: 'K', mantelWijd: 0.5, wapen: 'staf', stafHout: 0xd8d4cc, stafKop: KOP.maan, huid: 0xf0d6c6, extra: () => groep(...Array.from({ length: 10 }, (_, i) => bol(0.026, M(0xe8eeff, { gloed: 0.7 }), Math.sin(i * 2.4) * 0.35, 0.12 + i * 0.05, Math.cos(i * 2.4) * 0.35))) },
  lysbet: { kleur: 0x55585e, mouw: 0x55585e, sjerp: 'K', hoofd: 'knot', haar: 0xb8b4aa, wapen: 'dolk', links: 'dolk', broek: 0x3a3434, mantel: 0x7a2a26, mantelLang: 0.75, mantelWijd: 0.38 },
  hugo: { kleur: 0x7a5432, mouw: 0x8a6238, hand: 0x5a4026, breed: 1.25, beenHoog: 0.4, hoofd: 'kaarshelm', haar: 0x5a3a22, baard: 0x5a3a22, baardLang: 0.28, wapen: 'houweel', wapenMaat: 1.15, halsdoek: 'K', riem: 'K' },
  amara: { kleur: brons, vest: 0xc89a3e, huid: 0x6e4128, neus: 0x5e3520, mouw: 0x6e4128, broek: 0x4a3524, hoofd: 'vlechten', haar: 0x1c1310, wapen: 'speer', sjerp: 'K', mantel: 0xd0962e, mantelLang: 0.85, kopExtra: () => ring(0.237, 0.022, goud(), 0, 0.1, -0.015) },
  karelrood: { ...KAREL, embleem: null },
  // hoofdpersonen en dorpelingen
  bartholt: { lijf: 'gewaad', kleur: 0x2c4478, hoofd: 'haar', haar: 0xdcdce0, baard: 0xe4e4e6, wapen: 'staf', kraag: 0x24386a, riem: 0x8a6a3a, embleem: () => mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 16), goud(), 0, 0.04, 0.05) },
  wessel: { kleur: 'K', hoofd: 'band', haar: 0x5a3a22, embleem: eikenblad(), schaal: 0.78, kopMaat: 1.1, broek: 0x5a4632 },
  priester: { lijf: 'gewaad', kleur: 0x54402f, hoofd: 'kap', kapPunt: 0, kap: 0x54402f, haar: 0x8a8a8e, kraag: 0xe8e4d8, riem: 0xd0b060, embleem: () => groep(doos(0.03, 0.18, 0.02, goud(), 0, -0.08, 0.05), doos(0.11, 0.03, 0.02, goud(), 0, -0.04, 0.05)) },
  dorp1: { kleur: 0x5f8240, hoofd: 'muts', muts: 0x8a5a3a, pompon: false, haar: 0x6b4a2b, broek: 0x6b5236 },
  dorp2: { kleur: 0xb0503e, hoofd: 'strohoed', lint: 0x8a3a2c, haar: 0x3a2a1c, links: 'mand' },
  dorp3: { lijf: 'gewaad', kleur: 0xb85f36, wijd: 0.92, schort: 0xf2ecdc, hoofd: 'doek', haar: 0x8a5a2a },
  dorp4: { lijf: 'gewaad', kleur: 0x54589a, wijd: 0.92, hoofd: 'vlecht', haar: 0xd2923e, riem: 0xd8c690 },
  kind: { kleur: 0xd0a634, hoofd: 'haar', haar: 0xd2923e, schaal: 0.7, kopMaat: 1.15, broek: 0x6b5236 },
};
export const DIRK = { ...HARNAS, staal: 0x8a7a6c, tabberd: 'K', hoofd: 'haar', haar: 0xd0682a, baard: 0xd0682a, wapen: 'lans', mantel: 0x7d8288, mantelLang: 0.6, paard: { vacht: 0xb4bac0, manen: 0xeef0f2 } };
