// STIJL (proef 0.234.0): ?stijl=olie (geschilderd) of ?stijl=zacht (zacht 3D) tekent vijf onderdelen opnieuw
// (burcht, huis, boom, ridder, ruiter). Zonder parameter gebeurt er niets. Zie js/stijlkunst.js.
import { STIJL, burchtTegel, huis, boom, ridder, ruiter } from './stijlkunst.js';

const NAAR = { olie: 'a', zacht: 'b' };
export function gekozenStijl() {
  try { const n = new URLSearchParams(location.search).get('stijl'); return NAAR[n] ? STIJL[NAAR[n]] : null; } catch (e) { return null; }
}

export function stijlPas(naam, asset, def = {}) {
  const P = gekozenStijl();
  if (!P) return asset;
  try {
    if (def.vorm === 'burcht' && !def.stijl && asset.varianten) {
      asset.varianten.forEach((v, masker) => burchtTegel(v.beeld, v.b, def, masker, P, naam));
    }
    if (def.vorm === 'huis' && asset.varianten) asset.varianten.forEach((v, i) => { const r = huis(v.beeld, v.b, def, i, P, naam); if (r.rook && v.rook) v.rook = r.rook; });
    if (def.vorm === 'boom' && asset.varianten) asset.varianten.forEach((v, i) => boom(v.beeld, v.b, Array.isArray(def.stijl) ? def.stijl[i] : 'loof', def, i, P, naam));
    if (def.vorm === 'ridder') ridder(asset, def, P, naam);
    if (def.vorm === 'ruiter') ruiter(asset, def, P, naam);
  } catch (e) { console.warn('stijl', naam, e); }
  return asset;
}
