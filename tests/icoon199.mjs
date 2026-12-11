// 0.199.0: app-icoon is een kasteel. Controleert dat manifest, index.html en install.html naar bestaande iconen
// van de juiste maat wijzen, dat er een aparte maskable-versie is en dat sw.js ze bewaart.
// Gebruik: node tests/icoon199.mjs [map van het spel]
import { readFileSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const MAP = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..'));
let fout = 0;
const check = (n, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FOUT'} ${n} ${extra}`); if (!ok) fout++; };
const pngMaat = (p) => { const b = readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const m = JSON.parse(readFileSync(join(MAP, 'manifest.webmanifest'), 'utf8'));
for (const ic of m.icons) {
  const p = join(MAP, ic.src);
  check(`bestaat ${ic.src}`, existsSync(p));
  if (existsSync(p)) { const [w, h] = pngMaat(p); check(`maat ${ic.src}`, `${w}x${h}` === ic.sizes, `${w}x${h}`); }
}
check('aparte maskable', m.icons.some((i) => i.purpose === 'maskable' && /maskable/.test(i.src)));
check('apple-touch 180', pngMaat(join(MAP, 'icons/icon-180.png')).join('x') === '180x180');
const sw = readFileSync(join(MAP, 'sw.js'), 'utf8');
for (const ic of m.icons) check(`sw bewaart ${ic.src}`, sw.includes(`./${ic.src}`));
for (const f of ['index.html', 'install.html']) check(`${f} apple-touch-icon`, /rel="apple-touch-icon" href="icons\/icon-180.png"/.test(readFileSync(join(MAP, f), 'utf8')));
console.log(fout ? `${fout} FOUT` : 'alles goed'); process.exit(fout ? 1 : 0);
