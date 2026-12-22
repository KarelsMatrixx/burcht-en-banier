// STIJL (proef 0.234.0): ?stijl=olie, ?stijl=zacht of ?stijl=noord.
//  olie en zacht tekenen burcht, huis, boom, ridder en ruiter opnieuw in code (js/stijlkunst.js).
//  noord zet voorgerenderde 3D-plaatjes (assets/stijl3d/, een gestileerde look zoals Northgard) in de plaats.
// Zonder parameter gebeurt er niets.
import { STIJL, burchtTegel, huis, boom, ridder, ruiter } from './stijlkunst.js';

const NAAR = { olie: 'a', zacht: 'b' };
function param() { try { return new URLSearchParams(location.search).get('stijl'); } catch (e) { return null; } }
export function gekozenStijl() { const n = param(); return NAAR[n] ? STIJL[NAAR[n]] : null; }
const noord = () => param() === 'noord';

const BEELDEN = {};
export async function stijlVoorladen() {
  if (!noord()) return;
  const namen = ['berk', 'dor', 'struik', 'burcht', 'huis0', 'huis1', 'huis2', ...[0, 1, 2, 3].flatMap((f) => [`ridder${f}`, `ruiter${f}`])];
  await Promise.all(namen.map(async (n) => { const i = new Image(); i.src = `assets/stijl3d/${n}.png`; try { await i.decode(); BEELDEN[n] = i; } catch (e) { console.warn('stijl3d mist', n); } }));
}

function zet(c, img, spiegel = false) {
  const ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
  if (spiegel) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, 0, 0, c.width, c.height);
}

function noordPas(naam, asset, def) {
  const v = def.vorm;
  if (v === 'huis' && asset.varianten) asset.varianten.forEach((x, i) => BEELDEN['huis' + (i % 3)] && zet(x.beeld, BEELDEN['huis' + (i % 3)]));
  if (v === 'boom' && asset.varianten) asset.varianten.forEach((x, i) => {
    const soort = Array.isArray(def.stijl) ? def.stijl[i] : 'loof';
    const n = soort === 'dor' || soort === 'kaal' ? 'dor' : soort === 'struikdor' || soort === 'struik' || soort === 'struiksneeuw' ? 'struik' : 'berk';
    if (BEELDEN[n]) zet(x.beeld, BEELDEN[n]);
  });
  if ((v === 'ridder' || v === 'ruiter') && asset.rechts) {
    const pak = (rij, spiegel) => (rij || []).forEach((c, f) => { const img = BEELDEN[v + (f % 4)]; if (img) zet(c, img, spiegel); });
    pak(asset.rechts, false); pak(asset.links, true);
    for (const hd of Object.values(asset.houdingen || {})) { pak(hd.rechts, false); pak(hd.links, true); }
  }
  if (v === 'burcht' && !def.stijl && asset.varianten && BEELDEN.burcht) {
    const W = 1100, H = 900, oy = 640;
    if (def.banier) {
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(BEELDEN.burcht, 0, 0);
      asset.varianten.forEach((x) => { x.beeld = c; x.b = W / 2; x.h = H / 2; x.ax = W / 4; x.ay = oy / 2 + 16; });
    } else asset.varianten.forEach((x) => { const cx = x.beeld.getContext('2d'); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, x.beeld.width, x.beeld.height); });
  }
}

export function stijlPas(naam, asset, def = {}) {
  try {
    if (noord()) { noordPas(naam, asset, def); return asset; }
    const P = gekozenStijl();
    if (!P) return asset;
    if (def.vorm === 'burcht' && !def.stijl && asset.varianten) asset.varianten.forEach((v, masker) => burchtTegel(v.beeld, v.b, def, masker, P, naam));
    if (def.vorm === 'huis' && asset.varianten) asset.varianten.forEach((v, i) => { const r = huis(v.beeld, v.b, def, i, P, naam); if (r.rook && v.rook) v.rook = r.rook; });
    if (def.vorm === 'boom' && asset.varianten) asset.varianten.forEach((v, i) => boom(v.beeld, v.b, Array.isArray(def.stijl) ? def.stijl[i] : 'loof', def, i, P, naam));
    if (def.vorm === 'ridder') ridder(asset, def, P, naam);
    if (def.vorm === 'ruiter') ruiter(asset, def, P, naam);
  } catch (e) { console.warn('stijl', naam, e); }
  return asset;
}
