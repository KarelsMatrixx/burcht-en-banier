// Maakt de app-iconen (telefoonscherm, tabblad) van Aldervale.
//   node tools/iconen.mjs                 standaard: kasteel, variant "goud"
//   node tools/iconen.mjs schild          andere variant (goud | schild | avond)
//   node tools/iconen.mjs pad/naar.png    eigen plaat (bv. uit Gemini, vierkant, 1024x1024)
//   node tools/iconen.mjs --proef map/    alle varianten naast elkaar in map/ (geen wijziging in icons/)
// Schrijft icons/icon-180.png (iPhone), icon-192.png, icon-512.png en icon-maskable-512.png (Android).
// Na een nieuw icoon: versie ophogen (config.js, sw.js), anders houden telefoons het oude.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright: eerst gewoon, dan de vaste plekken die de tests ook gebruiken.
async function laadChromium() {
  for (const p of ['playwright', '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.mjs']) {
    try { return (await import(p)).chromium; } catch { /* volgende */ }
  }
  throw new Error('Playwright niet gevonden');
}
const HIER = dirname(fileURLToPath(import.meta.url));
const ICONS = resolve(HIER, '..', 'icons');

// ---------- het kasteel (viewBox 512) ----------
function kanteel(x1, x2, top, h = 22, n) {
  // rij kantelen op een muur van x1 tot x2, bovenrand top
  const w = x2 - x1; n = n || Math.max(3, Math.round(w / 34)) | 1;
  const stap = w / n; let d = '';
  for (let i = 0; i < n; i += 2) d += `M${x1 + i * stap},${top} h${stap} v${h} h${-stap} Z `;
  return d;
}
function kasteelVorm() {
  const grond = 404;
  const delen = [
    // muur
    `M138,${grond} V278 H374 V${grond} Z`, kanteel(138, 374, 256, 22, 11),
    // zijtorens
    `M100,${grond} V206 H172 V${grond} Z`, kanteel(94, 178, 182, 24, 5), `M94,206 H178 V216 H94 Z`,
    `M340,${grond} V206 H412 V${grond} Z`, kanteel(334, 418, 182, 24, 5), `M334,206 H418 V216 H334 Z`,
    // donjon
    `M204,${grond} V146 H308 V${grond} Z`, kanteel(196, 316, 120, 26, 5), `M196,146 H316 V158 H196 Z`,
    // voet
    `M84,${grond} H428 V422 H84 Z`,
  ];
  return delen.join(' ');
}
const GATEN = [
  // poort (boog) en vensters, worden uit het kasteel gesneden
  'M226,404 V350 A30,30 0 0 1 286,350 V404 Z',
  'M248,196 h16 v38 h-16 Z', 'M248,262 h16 v30 h-16 Z',
  'M129,246 h14 v34 h-14 Z', 'M369,246 h14 v34 h-14 Z',
  'M129,316 h14 v30 h-14 Z', 'M369,316 h14 v30 h-14 Z',
];

function kasteelSVG({ goud = true, schaal = 1, dy = 0, vlag = '#2f56b8', rand = '#2a0f0a', gat = '#0b1226', silhouet = null, licht = null }) {
  const t = `translate(256 ${256 + dy}) scale(${schaal}) translate(-256 -256)`;
  const vorm = kasteelVorm();
  const vul = silhouet || 'url(#goud)';
  const gatVul = licht || gat;
  return `
  <g transform="${t}">
    <g filter="url(#schaduw)">
      <!-- vlaggenstok en banier op de donjon -->
      <path d="M254,122 V48" stroke="${rand}" stroke-width="13" stroke-linecap="round"/>
      <path d="M260,52 H330 L314,70 L330,88 H260 Z" fill="${rand}" stroke="${rand}" stroke-width="12" stroke-linejoin="round"/>
      <path d="${vorm}" fill="${rand}" stroke="${rand}" stroke-width="14" stroke-linejoin="round"/>
    </g>
    <path d="M254,122 V48" stroke="${silhouet || '#d9b45a'}" stroke-width="6" stroke-linecap="round"/>
    <path d="M260,52 H330 L314,70 L330,88 H260 Z" fill="${vlag}" stroke="${silhouet ? 'none' : '#e9c873'}" stroke-width="3" stroke-linejoin="round"/>
    <path d="${vorm}" fill="${vul}"/>
    ${goud ? `<path d="${vorm}" fill="url(#glans)"/>` : ''}
    ${goud ? `<path d="M204,146 V404" stroke="#fff3c4" stroke-opacity=".35" stroke-width="4"/><path d="M100,206 V404" stroke="#fff3c4" stroke-opacity=".3" stroke-width="4"/><path d="M340,206 V404" stroke="#fff3c4" stroke-opacity=".3" stroke-width="4"/>` : ''}
    ${GATEN.map((g) => `<path d="${g}" fill="${gatVul}" stroke="${rand}" stroke-width="3"/>`).join('')}
    ${goud ? '<path d="M240,404 V362 M256,404 V352 M272,404 V362" stroke="#5a3a14" stroke-width="3"/>' : ''}
  </g>`;
}

const DEFS = `
  <defs>
    <linearGradient id="goud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fbe7a1"/><stop offset=".35" stop-color="#e2bd62"/>
      <stop offset=".7" stop-color="#c9a24a"/><stop offset="1" stop-color="#8d6524"/>
    </linearGradient>
    <linearGradient id="glans" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
    </linearGradient>
    <radialGradient id="nacht" cx=".5" cy=".42" r=".75">
      <stop offset="0" stop-color="#2b3a63"/><stop offset=".55" stop-color="#18213d"/><stop offset="1" stop-color="#0a0e1c"/>
    </radialGradient>
    <linearGradient id="eik" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5a3a22"/><stop offset=".5" stop-color="#3d2616"/><stop offset="1" stop-color="#24160c"/>
    </linearGradient>
    <linearGradient id="blauw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2f56b8"/><stop offset="1" stop-color="#162c6e"/>
    </linearGradient>
    <linearGradient id="lucht" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a2440"/><stop offset=".45" stop-color="#8a4a3a"/>
      <stop offset=".75" stop-color="#e09a4c"/><stop offset="1" stop-color="#f3cf7a"/>
    </linearGradient>
    <radialGradient id="zon" cx=".5" cy=".78" r=".45">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gloed"><stop offset="0" stop-color="#e2bd62" stop-opacity=".28"/><stop offset="1" stop-color="#e2bd62" stop-opacity="0"/></radialGradient>
    <filter id="schaduw" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity=".55"/>
    </filter>
  </defs>`;

// ---------- de varianten ----------
// veilig = true: alles binnen de cirkel van 80% (Android 'maskable')
export const VARIANTEN = {
  goud: (veilig) => `<rect width="512" height="512" fill="url(#nacht)"/>
    <ellipse cx="256" cy="300" rx="240" ry="190" fill="url(#gloed)"/>
    ${kasteelSVG({ schaal: veilig ? 0.74 : 0.92, dy: veilig ? 4 : 8 })}`,
  schild: (veilig) => {
    const s = veilig ? 0.8 : 1;
    let nerf = '';
    for (let i = 0; i < 14; i++) nerf += `<path d="M0,${18 + i * 37} C140,${8 + i * 37} 300,${34 + i * 37} 512,${20 + i * 37}" stroke="#1c0f07" stroke-opacity=".35" stroke-width="2" fill="none"/>`;
    return `<rect width="512" height="512" fill="url(#eik)"/>${nerf}
    <g transform="translate(256 262) scale(${s}) translate(-256 -262)">
      <path d="M96,70 H416 V250 C416,360 340,430 256,468 C172,430 96,360 96,250 Z" fill="#2a0f0a" filter="url(#schaduw)"/>
      <path d="M96,70 H416 V250 C416,360 340,430 256,468 C172,430 96,360 96,250 Z" fill="url(#goud)"/>
      <path d="M114,88 H398 V250 C398,348 330,410 256,446 C182,410 114,348 114,250 Z" fill="url(#blauw)"/>
      ${kasteelSVG({ schaal: 0.66, dy: 2, vlag: '#b3262c' })}
    </g>`;
  },
  avond: (veilig) => `<rect width="512" height="512" fill="url(#lucht)"/>
    <rect width="512" height="512" fill="url(#zon)"/>
    <path d="M0,430 C120,400 200,418 300,404 C380,394 450,408 512,398 V512 H0 Z" fill="#1a1210"/>
    ${kasteelSVG({ schaal: veilig ? 0.74 : 0.92, dy: veilig ? 6 : 12, goud: false, silhouet: '#1f1612', rand: '#140d0a', licht: '#f7c65a', vlag: '#b3262c' })}`,
};

export function svgVoor(naam, veilig = false, maat = 512) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${maat}" height="${maat}" viewBox="0 0 512 512">${DEFS}${VARIANTEN[naam](veilig)}</svg>`;
}

async function render(pagina, html, maat, uit) {
  await pagina.setViewportSize({ width: maat, height: maat });
  await pagina.setContent(`<html><body style="margin:0;background:#000">${html}</body></html>`);
  await pagina.screenshot({ path: uit, clip: { x: 0, y: 0, width: maat, height: maat } });
}

async function hoofd() {
  const arg = process.argv.slice(2);
  const browser = await (await laadChromium()).launch();
  const pagina = await browser.newPage();
  if (arg[0] === '--proef') {
    const map = resolve(arg[1] || '/tmp/iconen'); mkdirSync(map, { recursive: true });
    for (const n of Object.keys(VARIANTEN)) {
      await render(pagina, svgVoor(n, false, 512), 512, join(map, `${n}.png`));
      await render(pagina, svgVoor(n, true, 512), 512, join(map, `${n}-maskable.png`));
      writeFileSync(join(map, `${n}.svg`), svgVoor(n, false, 512));
    }
    console.log('proef in', map);
  } else {
    const keuze = arg[0] || 'goud';
    let gewoon, veilig;
    if (VARIANTEN[keuze]) {
      gewoon = (m) => svgVoor(keuze, false, m);
      veilig = (m) => svgVoor(keuze, true, m);
    } else if (existsSync(keuze)) {
      // eigen plaat: vierkant vullen; maskable = verkleind op 80% met de randkleur eromheen
      const b64 = readFileSync(keuze).toString('base64');
      const src = `data:image/png;base64,${b64}`;
      gewoon = (m) => `<img src="${src}" style="display:block;width:${m}px;height:${m}px;object-fit:cover">`;
      veilig = (m) => `<div style="width:${m}px;height:${m}px;background:url(${src}) center/cover;position:relative"><div style="position:absolute;inset:0;backdrop-filter:blur(30px) brightness(.6)"></div><img src="${src}" style="position:absolute;left:10%;top:10%;width:80%;height:80%;object-fit:cover"></div>`;
    } else { console.error('onbekende variant of bestand:', keuze); process.exit(1); }
    for (const m of [180, 192, 512]) await render(pagina, gewoon(m), m, join(ICONS, `icon-${m}.png`));
    await render(pagina, veilig(512), 512, join(ICONS, 'icon-maskable-512.png'));
    console.log('iconen geschreven in', ICONS, 'variant', keuze);
  }
  await browser.close();
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) hoofd();
