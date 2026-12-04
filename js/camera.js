// CAMERA: welk stuk van de wereld je ziet. De camera onthoudt het punt in
// de wereld dat midden op het scherm staat en hoe ver je bent ingezoomd.

import { CONFIG } from './config.js';

export function maakCamera(grenzen) {
  const cam = {
    x: 0,
    y: 0,
    zoom: CONFIG.camera.zoomStart,
    breedte: 1,   // schermmaat in gewone (css) pixels, gezet door de tekenlaag
    hoogte: 1,
  };

  const klem = (waarde, min, max) => Math.max(min, Math.min(max, waarde));

  // 0.149.0: helemaal uitgezoomd zie je altijd de hele kaart, hoe groot die ook is. Boven de
  // kaart houden we wat lucht voor torens, rondom wat ruimte voor de knoppen.
  const LUCHT = 80;
  cam.zoomMin = () => Math.min(CONFIG.camera.zoomMin,
    cam.breedte / (grenzen.rechts - grenzen.links),
    (cam.hoogte * 0.9) / (grenzen.onder - grenzen.boven + LUCHT));

  // Houdt het midden van het scherm binnen de kaart. Tussen de gewone ondergrens en het
  // overzicht schuift het midden vloeiend naar het midden van de kaart.
  cam.begrens = () => {
    const min = cam.zoomMin();
    const vrij = min >= CONFIG.camera.zoomMin ? 1 : klem((cam.zoom - min) / (CONFIG.camera.zoomMin - min), 0, 1);
    const mx = (grenzen.links + grenzen.rechts) / 2;
    const my = (grenzen.boven - LUCHT + grenzen.onder) / 2;
    cam.x = klem(cam.x, mx + (grenzen.links - mx) * vrij, mx + (grenzen.rechts - mx) * vrij);
    cam.y = klem(cam.y, my + (grenzen.boven - my) * vrij, my + (grenzen.onder - my) * vrij);
  };

  cam.schermNaarWereld = (sx, sy) => ({
    x: cam.x + (sx - cam.breedte / 2) / cam.zoom,
    y: cam.y + (sy - cam.hoogte / 2) / cam.zoom,
  });

  cam.wereldNaarScherm = (wx, wy) => ({
    x: (wx - cam.x) * cam.zoom + cam.breedte / 2,
    y: (wy - cam.y) * cam.zoom + cam.hoogte / 2,
  });

  // Schuiven: de kaart beweegt mee met je vinger.
  cam.schuif = (dx, dy) => {
    cam.x -= dx / cam.zoom;
    cam.y -= dy / cam.zoom;
    cam.begrens();
  };

  // Zoomen rond een punt op het scherm: wat onder je vingers ligt, blijft
  // onder je vingers.
  cam.zoomRond = (sx, sy, factor) => {
    const voor = cam.schermNaarWereld(sx, sy);
    cam.zoom = klem(cam.zoom * factor, cam.zoomMin(), CONFIG.camera.zoomMax);
    const na = cam.schermNaarWereld(sx, sy);
    cam.x += voor.x - na.x;
    cam.y += voor.y - na.y;
    cam.begrens();
  };

  cam.zetZoom = (zoom) => {
    cam.zoom = klem(zoom, cam.zoomMin(), CONFIG.camera.zoomMax);
  };

  let glij = 0;   // het nummer van een lopende glijbeweging (glijNaar)
  cam.kijkNaar = (wx, wy) => {
    glij++;   // een lopende glijbeweging stopt
    cam.x = wx;
    cam.y = wy;
    cam.begrens();
  };
  // Rustig naar een punt bewegen (naar Karel: niet in één keer), met een zachte start en landing.
  cam.glijNaar = (wx, wy, duur = 2500) => {
    const nr = ++glij;
    const vanX = cam.x;
    const vanY = cam.y;
    const begin = performance.now();
    const stap = (nu) => {
      if (nr !== glij) return;
      const t = Math.min(1, (nu - begin) / duur);
      const z = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      cam.x = vanX + (wx - vanX) * z;
      cam.y = vanY + (wy - vanY) * z;
      cam.begrens();
      if (t < 1) requestAnimationFrame(stap);
    };
    requestAnimationFrame(stap);
  };

  return cam;
}
