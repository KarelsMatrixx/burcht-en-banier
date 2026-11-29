import { vak, spelBreedte, spelHoogte } from './scherm.js';
// GIDS: stap voor stap begeleiding in de proloog (naar Karel: een nieuwkomer
// mag niet te snel door de knoppen heen).
//
// Eén ding tegelijk: een pulserende ring om de knop die nu aan de beurt is,
// met één korte zin erbij. De gids kijkt alleen naar wat er in beeld staat
// (welke knoppen open zijn), en gaat pas verder als de speler echt iets doet.
// Doet de speler 20 seconden niets, dan klopt de ring harder en komt de zin terug.
// Verder een kaartje met een knop ("Next lesson ›") zodat er geen klok loopt.

const IDLE = 20;      // seconden zonder tik, dan een duwtje
const el = (id) => document.getElementById(id);
const zichtbaar = (e) => !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]');

export function maakGids({ plekNaarScherm = null, tegelMaat = { breedte: 64, hoogte: 32 } } = {}) {
  let doel = null;        // { sleutel, soort } of null
  let laatsteTik = 0;
  let nu = 0;
  let vorigeTekst = '';

  const ring = document.createElement('div');
  ring.id = 'gids-ring';
  ring.hidden = true;
  const zin = document.createElement('div');
  zin.id = 'gids-zin';
  zin.className = 'plaat';
  zin.hidden = true;
  const kaart = document.createElement('div');
  kaart.id = 'gids-kaart';
  kaart.className = 'plaat';
  kaart.hidden = true;
  // De plek op de kaart waar het bouwwerk moet komen: een gouden ruit die klopt, met een pijl aan de rand als hij uit beeld is.
  const plek = document.createElement('div');
  plek.id = 'gids-plek';
  plek.hidden = true;
  plek.innerHTML = '<svg viewBox="-34 -18 68 36" aria-hidden="true"><polygon points="0,-16 32,0 0,16 -32,0"/></svg><span><img src="beelden/portretten/bartholt.jpg" alt=""><b></b></span>';
  const plekPijl = plek.querySelector('span');
  const plekTekstEl = plek.querySelector('b');
  document.body.append(ring, zin, kaart, plek);

  document.addEventListener('pointerdown', () => { laatsteTik = nu; ring.classList.remove('luid'); }, true);
  // Heeft de speler een stand van de belasting gekozen, of het volkspaneel geopend?
  let belastingTik = false;
  let paneelGezien = false;
  let belastingDoel = null;   // belastingles: de stand die de speler moet aantikken
  // Na de belastingles: de belastingknoppen weer open
  const belastingOpen = () => { for (const k of document.querySelectorAll('#volk-belasting button')) k.classList.remove('tut-dicht'); };
  document.addEventListener('click', (ev) => {
    // Alleen de omcirkelde stand telt (naar Karel: een andere knop liet de les toch doorgaan)
    const knop = ev.target.closest && ev.target.closest('#volk-belasting button');
    if (knop && doel && doel.soort === 'belasting' && belastingDoel !== null && knop.dataset.stand === belastingDoel) belastingTik = true;
  }, true);

  // Wat is nu de eerstvolgende knop? Per soort taak.
  function volgende() {
    if (!doel) return null;
    if (doel.soort === 'eigen') return doel.eigen();   // de heldenles (0.125.0): de les zegt zelf wat er aan de beurt is
    const hamer = el('knop-hamer');
    if (doel.soort === 'bouw') {
      if (doel.eigen) { const r = doel.eigen(); if (r) return r; }   // de bouwles: eigen zin bij de muur en het slopen
      if (hamer.classList.contains('plaats')) return { e: hamer, tekst: 'Now tap the glowing hammer to build it.' };
      const knoppen = el('bouw-knoppen');
      const bouwt = knoppen && knoppen.querySelector('.actief');
      // Staat een ander bouwwerk aan? Dan eerst het juiste kiezen.
      if (bouwt && bouwt.dataset.sleutel !== doel.sleutel && zichtbaar(knoppen.querySelector(`[data-sleutel="${doel.sleutel}"]`))) {
        return { e: knoppen.querySelector(`[data-sleutel="${doel.sleutel}"]`), tekst: `Tap ${knoppen.querySelector(`[data-sleutel="${doel.sleutel}"]`).firstChild.textContent.trim()}.` };
      }
      if (bouwt && bouwt.dataset.sleutel !== doel.sleutel) { const terug = el('knop-terug'); if (zichtbaar(terug)) return { e: terug, tekst: 'Not this one. Go back.' }; }
      if (bouwt) return { e: null, tekst: doel.plek ? 'Tap the golden spot on the map. A green outline means it fits.' : 'Tap the ground where it should stand. A green outline means it fits.' };
      if (zichtbaar(knoppen)) {
        const knop = knoppen.querySelector(`[data-sleutel="${doel.sleutel}"]`);
        if (zichtbaar(knop)) {
          // Valt de knop buiten de rij (de groep Work is lang sinds de vissershut), dan schuift de rij hem in beeld.
          const r = vak(knop);
          const rij = vak(knoppen);
          if (r.left < rij.left - 1 || r.right > rij.right + 1) knop.scrollIntoView({ block: 'nearest', inline: 'center' });
          return { e: knop, tekst: `Tap ${knop.firstChild.textContent.trim()}.` };
        }
        const groep = knop && knop.dataset.groep;
        const groepKnop = groep && knoppen.querySelector(`[data-open="${groep}"]`);
        if (zichtbaar(groepKnop)) return { e: groepKnop, tekst: `Open ${groepKnop.textContent.trim()}.` };
        const terug = el('knop-terug');
        if (zichtbaar(terug)) return { e: terug, tekst: 'Not here. Go back.' };
      }
      return { e: hamer, tekst: 'Tap the hammer to open the building menu.' };
    }
    if (doel.soort === 'haven') {
      // De havenles (js/havenles.js): de haven aantikken, dan hout kopen.
      const paneel = el('havenpaneel');
      if (zichtbaar(paneel)) {
        const bord = (sl) => paneel.querySelector(`[data-haven="${sl}"]`);
        const koop = bord('modus:koop');
        if (koop && !koop.classList.contains('gekozen')) return { e: koop, tekst: 'Tap Buy.' };
        const hout = bord('goed:hout');
        if (hout && !hout.classList.contains('gekozen')) return { e: hout, tekst: 'Tap Wood. You choose first, nothing is ordered yet.' };
        const ok = bord('bevestig');
        if (ok) return { e: ok, tekst: 'Now tap the gold button to order it. You pay now, the ship brings the wood later.' };
      }
      return { e: null, tekst: 'Tap your port on the map (the golden spot).' };
    }
    if (doel.soort === 'voorraad') {
      // De handelles (js/handelles.js): de voorraadkamer aantikken, dan hout verkopen.
      const paneel = el('handelpaneel');
      if (zichtbaar(paneel) && !paneel.classList.contains('haven')) {
        const knop = el('handel-knoppen').querySelector('[data-verkoop="hout"]');
        if (knop) return { e: knop, tekst: 'Tap Wood to sell ten wood for gold.' };
      }
      return { e: null, tekst: 'Tap your storehouse on the map (the golden spot).' };
    }
    if (doel.soort === 'kijk') return { e: null, tekst: doel.tekst || '' };   // de visles: kijken, niets aantikken
    if (doel.soort === 'opleiden') {
      const paneel = el('legerpaneel');
      if (zichtbaar(paneel)) {
        // 0.134.0: kaartjes; de knop Train leidt de gekozen soldaat op. Kan die niet, wijs dan een kaartje aan dat wel kan.
        const train = el('leger-koop');
        if (train && !train.classList.contains('kanniet')) return { e: train, tekst: 'Tap Train to train a soldier.' };
        const knop = el('leger-opleiden').querySelector('[data-soldaat]:not(.kanniet)') || el('leger-opleiden').querySelector('[data-soldaat]');
        if (knop) return { e: knop, tekst: 'Pick a soldier you can pay for, then Train to train a soldier.' };
      }
      // Soldaten leid je op bij de kazerne: tik het gebouw zelf aan (het zwaard opent alleen de selectiebalk).
      return { e: null, tekst: 'Tap your barracks on the map (the golden spot) to train soldiers.' };
    }
    if (doel.soort === 'volk') {
      if (zichtbaar(el('volkpaneel'))) return { e: el('volk-sluit'), tekst: 'This is your people. Read it, then close it.' };
      return { e: el('knop-buidel'), tekst: 'Tap the purse to see your people.' };
    }
    if (doel.soort === 'belasting') {
      if (!zichtbaar(el('volkpaneel'))) return { e: el('knop-buidel'), tekst: 'Tap the purse to open your people.' };
      const balk = el('volk-belasting');
      // Eén vaste stand om te kiezen: de eerste die nog niet aanstaat. De andere knoppen zijn dicht.
      if (belastingDoel === null) { const k = balk.querySelector('button:not(.actief)'); belastingDoel = k ? k.dataset.stand : null; }
      for (const k of balk.querySelectorAll('button')) k.classList.toggle('tut-dicht', belastingTik || k.dataset.stand !== belastingDoel);
      if (belastingTik) return { e: el('volk-sluit'), tekst: 'Good. Now close the panel.' };
      const knop = balk.querySelector(`button[data-stand="${belastingDoel}"]`);
      const naam = knop && knop.firstChild ? knop.firstChild.textContent : 'the golden one';
      return { e: knop, tekst: `Tap ${naam}, the tax level in the golden ring.` };
    }
    if (doel.soort === 'kies') {
      const groepen = el('leger-groepen');
      if (!zichtbaar(groepen)) return { e: el('knop-zwaard'), tekst: 'Tap the sword to open your army.' };
      const knop = [...groepen.querySelectorAll('button')].find((b) => b.textContent.startsWith(doel.groep));
      if (knop && zichtbaar(knop)) {
        // Valt de knop (deels) buiten de rij, dan eerst de rij verschuiven (naar Karel: Knight stond buiten beeld)
        const r = vak(knop);
        const rij = vak(groepen);
        if (r.left < rij.left - 1 || r.right > rij.right + 1) return { e: groepen, tekst: `Swipe the row of groups sideways to find ${doel.groep}, then tap it.` };
        return { e: knop, tekst: doel.tekst || `Tap ${doel.groep}.` };
      }
      // Legerles: in laag 2 (Back): eerst terug
      const terug = [...groepen.querySelectorAll('button')].find((b) => b.textContent.startsWith('‹'));
      if (terug && zichtbaar(terug)) return { e: terug, tekst: 'Go back first.' };
      // Twee lagen (0.104.0): de soort (Archer, Knight) zit onder zijn groep (Ranged, Melee). Eerst de groep.
      if (doel.via) {
        const via = [...groepen.querySelectorAll('button')].find((b) => b.textContent.startsWith(doel.via));
        if (via && zichtbaar(via)) {
          const r = vak(via); const rij = vak(groepen);
          if (r.left < rij.left - 1 || r.right > rij.right + 1) return { e: groepen, tekst: `Swipe the row of groups sideways to find ${doel.via}, then tap it.` };
          return { e: via, tekst: doel.viaTekst || `Tap ${doel.via}.` };
        }
      }
      if (doel.anders) return { e: el('knop-kader'), tekst: doel.anders };
      return { e: el('knop-alle'), tekst: 'Tap All to choose your soldiers.' };
    }
    if (doel.soort === 'kader') {
      // De legerles (js/legerles.js): het zwaard, Box, dan een kader om de mannen trekken.
      const box = el('knop-kader');
      if (!zichtbaar(box)) return { e: el('knop-zwaard'), tekst: 'Tap the sword to open your army.' };
      if (!doel.kaderAan()) return { e: box, tekst: doel.fout && doel.fout() ? 'Not all eight are in it. Tap Box again and draw a bigger box.' : 'Tap Box.' };
      return { e: null, tekst: 'Now drag one finger across the men on the golden spot, from one corner to the other, so the box holds all eight.' };
    }
    if (doel.soort === 'formatie' || doel.soort === 'houd') {
      // De legerles: de formatieknop tot hij de goede vorm zegt, of Hold.
      const knop = el(doel.soort === 'formatie' ? 'knop-formatie' : 'knop-houd');
      if (doel.heeftKeuze && !doel.heeftKeuze()) {
        const groepen = el('leger-groepen');
        const g = zichtbaar(groepen) && [...groepen.querySelectorAll('button')].find((b) => b.textContent.startsWith('Group'));
        return g ? { e: g, tekst: 'Your men are no longer chosen. Tap Group.' } : { e: el('knop-zwaard'), tekst: 'Open your army and choose your men again.' };
      }
      if (!zichtbaar(knop)) return { e: el('knop-zwaard'), tekst: 'Tap the sword to open your army.' };
      return { e: knop, tekst: doel.soort === 'formatie' ? `Tap the formation button until it says ${doel.naam}.` : 'Tap Hold.' };
    }
    if (doel.soort === 'stuur') {
      // Na het bevel: ze zijn onderweg (naar Karel: duidelijk melden, en niet meer om een tik vragen)
      if (doel.onderweg && doel.onderweg()) return { e: null, tekst: doel.onderwegTekst || 'Your soldiers are on their way. Wait until they reach the golden spot.' };
      if (doel.heeftKeuze && !doel.heeftKeuze()) return { e: el('knop-zwaard'), tekst: 'Your soldiers are no longer chosen. Open the army and choose them again.' };
      return { e: null, tekst: 'Tap the golden spot on the map.' };
    }
    if (doel.soort === 'poort') {
      if (doel.heeftKeuze && doel.heeftKeuze()) {
        const niets = el('knop-niets');
        return { e: niets && zichtbaar(niets) ? niets : null, tekst: 'First tap None, so no soldiers are chosen. Then tap the gate.' };
      }
      return { e: null, tekst: 'Tap the golden gate to close it.' };
    }
    if (doel.soort === 'logboek') {
      if (zichtbaar(el('logboek'))) logboekOpen = true;
      return { e: el('adviseur'), tekst: logboekOpen ? 'Tap the portrait again to close the messages.' : 'Tap Bartholt\'s portrait to read your messages.' };
    }
    if (doel.soort === 'sturen' || doel.soort === 'muur') {
      // Grondles: 1. het oog, 2. de soldaat die je net trainde aantikken, 3. de gouden plek.
      // Muurles: 1. de soldaat, 2. het stuk muur.
      const oog = el('knop-oog');
      if (oog && oog.getAttribute('aria-pressed') === 'true') oogGezien = true;
      if (doel.soort === 'sturen' && !oogGezien && oog) return { e: oog, tekst: 'The spot lies behind a wall. First tap the eye: walls turn see-through.' };
      if (wijsSoldaat()) return { e: null, tekst: 'Tap your new soldier (the golden spot) to choose him.' };
      return { e: null, tekst: doel.soort === 'muur' ? 'Now tap the golden piece of wall.' : 'Now tap the golden spot on the ground.' };
    }
    return null;
  }

  // Zet de ruit op de plek van de les (alleen bij bouwlessen).
  let logboekOpen = false;   // de logboekles: het logboek is open geweest
  let oogGezien = false;   // het oog is al een keer aangezet (de les over bevelen op de grond)
  // Nog niemand gekozen in een les met een bevel: de gouden plek staat op een nieuwe soldaat
  const wijsSoldaat = () => (doel && doel.soldaat && doel.heeftKeuze && !doel.heeftKeuze() ? doel.soldaat() : null);
  function zetPlek() {
    // Grondles: eerst alleen het oog; de gouden plek (op de soldaat of de grond) pas daarna
    if (doel && doel.soort === 'sturen' && !oogGezien) { plek.hidden = true; return; }
    const sol = wijsSoldaat();
    const p = sol ? { x: Math.floor(sol.x), y: Math.floor(sol.y) } : doel && (doel.volg ? doel.volg() : doel.plek);   // volg: een bewegend doel (het vissersbootje)
    if (!p || !plekNaarScherm) { plek.hidden = true; return; }
    if (doel.soort === 'opleiden' && zichtbaar(el('legerpaneel'))) { plek.hidden = true; return; }
    if ((doel.soort === 'haven' || doel.soort === 'voorraad') && zichtbaar(el('handelpaneel'))) { plek.hidden = true; return; }   // het kazernepaneel staat al open
    // Een plek op de muur: de ruit op de bovenkant, waar de tik de soldaat de muur op stuurt
    const sc = plekNaarScherm(p.x, p.y, !sol && !!doel && (doel.soort === 'muur' || !!doel.opMuur));
    const z = sc.zoom;
    const breed = tegelMaat.breedte * z * 1.1;
    const hoog = tegelMaat.hoogte * z * 1.1;
    const veilig = 34;
    const buiten = sc.x < veilig || sc.y < veilig || sc.x > spelBreedte() - veilig || sc.y > spelHoogte() - veilig;
    plek.hidden = false;
    plek.classList.toggle('buiten', buiten);
    plek.classList.toggle('volg', !!(doel && doel.volg && !sol));   // een bewegend doel (het bootje): geen ruit eroverheen, alleen het label
    if (!buiten) {
      plek.style.width = `${breed}px`;
      plek.style.height = `${hoog}px`;
      plek.style.left = `${sc.x - breed / 2}px`;
      plek.style.top = `${sc.y - hoog / 2}px`;
      plek.style.transform = '';
      plekTekstEl.textContent = sol ? 'Tap this soldier' : doel.plekTekst || 'Build here';
      plekPijl.hidden = false;
    } else {
      // Een pijl aan de rand van het scherm, in de richting van de plek.
      // De straal van het midden naar de plek wordt afgekapt op de rand van een
      // veilig vak (onder de bovenbalk, boven de knoppen): zo staat de pijl op de
      // lijn naar de plek en niet in een hoek.
      const mx = spelBreedte() / 2;
      const my = spelHoogte() / 2;
      const dx = sc.x - mx;
      const dy = sc.y - my;
      const hoek = Math.atan2(dy, dx);
      const links = veilig;
      const rechts = spelBreedte() - veilig;
      const boven = veilig + 40;
      const onder = spelHoogte() - veilig - 20;
      const tx = dx > 0 ? (rechts - mx) / dx : dx < 0 ? (links - mx) / dx : Infinity;
      const ty = dy > 0 ? (onder - my) / dy : dy < 0 ? (boven - my) / dy : Infinity;
      const t = Math.min(tx, ty);
      const x = mx + dx * t;
      const y = my + dy * t;
      plek.style.width = '44px';
      plek.style.height = '44px';
      plek.style.left = `${x - 22}px`;
      plek.style.top = `${y - 22}px`;
      // De draaiing gaat via een variabele: de pulsanimatie zet zelf een transform en
      // overschreef de draaiing, waardoor de pijl altijd naar rechts wees.
      plek.style.transform = '';
      plek.style.setProperty('--hoek', `${hoek}rad`);
      plekPijl.hidden = true;
    }
  }

  function zet(r) {
    const tekst = r ? r.tekst : '';
    if (!r) {
      ring.hidden = true;
      zin.hidden = true;
      return;
    }
    zin.textContent = tekst;
    zin.hidden = false;
    if (r.e && zichtbaar(r.e)) {
      const b = vak(r.e);
      const pad = 6;
      ring.style.left = `${b.left - pad}px`;
      ring.style.top = `${b.top - pad}px`;
      ring.style.width = `${b.width + 2 * pad}px`;
      ring.style.height = `${b.height + 2 * pad}px`;
      ring.hidden = false;
      // De zin boven of onder de knop, binnen het scherm
      const vrijOnder = spelHoogte() - b.bottom;
      zin.style.top = vrijOnder > 70 ? `${b.bottom + 10}px` : '';
      zin.style.bottom = vrijOnder > 70 ? '' : `${spelHoogte() - b.top + 10}px`;
      const midden = b.left + b.width / 2;
      // Staat de knop aan de rechterrand, dan staat de zin links ervan (niet over de andere knoppen)
      if (b.left > spelBreedte() - 130) {
        zin.style.top = `${Math.max(8, Math.min(spelHoogte() - 70, b.top + b.height / 2 - 24))}px`;
        zin.style.bottom = '';
        zin.style.left = `${Math.max(8, b.left - 276)}px`;
      } else zin.style.left = `${Math.max(8, Math.min(spelBreedte() - 268, midden - 130))}px`;
    } else {
      ring.hidden = true;
      zin.style.top = '';
      zin.style.bottom = '90px';
      zin.style.left = `${Math.max(8, spelBreedte() / 2 - 130)}px`;
    }
    // Niet over de hint van het leger linksonder: dan erboven
    const hint = el('legerhint');
    if (hint && zichtbaar(hint)) {
      const h = vak(hint);
      const z = vak(zin);
      if (z.left < h.right && z.right > h.left && z.top < h.bottom && z.bottom > h.top) {
        zin.style.top = '';
        zin.style.bottom = `${spelHoogte() - h.top + 8}px`;
      }
    }
    // Niet over het taaklabel rechtsboven: valt de zin erover, dan schuift hij eronder
    const taak = el('taak');
    if (taak && zichtbaar(taak) && taak.textContent.trim()) {
      const t = vak(taak);
      const z = vak(zin);
      if (z.left < t.right && z.right > t.left && z.top < t.bottom && z.bottom > t.top) {
        zin.style.bottom = '';
        zin.style.top = `${t.bottom + 8}px`;
      }
    }
    if (tekst !== vorigeTekst) { vorigeTekst = tekst; laatsteTik = nu; }
  }

  // Ligt er een beeldvullend scherm over het spel (titel, menu, verhaal, uitslag), dan verdwijnt de gids helemaal.
  // Een eigen klokje, want de spellus staat dan stil.
  const BEDEKKERS = ['titelscherm', 'menu', 'verhaalbeeld', 'missie', 'uitslag', 'einde', 'scene', 'logboek', 'verhaal', 'instellingen'];
  // In de logboekles hoort het open logboek bij de les: de gids blijft dan staan en wijst het portret om het te sluiten.
  const bedektNu = () => BEDEKKERS.some((id) => { if (id === 'logboek' && doel && doel.soort === 'logboek') return false; const e = document.getElementById(id); return e && !e.hidden; });
  setInterval(() => {
    const bedekt = bedektNu();
    document.body.classList.toggle('gids-bedekt', bedekt);
  }, 150);

  return {
    // Richt de gids op een taak: soort 'bouw' (met sleutel), 'opleiden', 'sturen', 'muur'.
    // Logboekles: open geweest en weer dicht
    logboekGelezen: () => { if (!el('logboek').hidden) logboekOpen = true; return logboekOpen && el('logboek').hidden; },
    // Een nieuwe grondles vraagt altijd naar het oog, ook als het eerder al eens aan is geweest
    richt(taak) { if (taak && taak.soort === 'sturen' && (!doel || doel.soort !== 'sturen')) oogGezien = false; doel = taak; laatsteTik = nu; vorigeTekst = ''; belastingTik = false; paneelGezien = false; belastingDoel = null; belastingOpen(); },
    belastingGekozen: () => belastingTik,
    // Grondles: is het oog in deze les aangezet?
    oogGezien: () => oogGezien,
    // Is het volkspaneel in deze les geopend geweest?
    volkGezien: () => paneelGezien,
    volkGesloten: () => paneelGezien && !zichtbaar(el('volkpaneel')),
    // De ruit op de kaart verplaatsen (als de plek bezet raakt)
    zetPlek(p) { if (doel) doel.plek = p; },
    stop() { doel = null; plek.hidden = true; zet(null); belastingOpen(); },
    // Elke halve seconde of sneller.
    stap(dt) {
      nu += dt;
      if (!doel) return;
      zetPlek();
      if (zichtbaar(el('volkpaneel'))) paneelGezien = true;
      zet(volgende());
      if (nu - laatsteTik > IDLE) ring.classList.add('luid');
    },
    // Een kaartje midden onderin met een knop. Geen klok: de speler bepaalt het tempo.
    kaart({ naam, tekst, knop, portret }, opKlik) {
      kaart.replaceChildren();
      kaart.classList.toggle('met-portret', !!portret);
      if (portret) { const i = document.createElement('img'); i.className = 'portret'; i.alt = ''; i.src = `beelden/portretten/${portret}.jpg`; kaart.appendChild(i); }
      if (naam) { const n = document.createElement('strong'); n.textContent = naam; kaart.appendChild(n); }
      const p = document.createElement('p');
      p.textContent = tekst;
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = knop;
      b.addEventListener('click', () => { kaart.hidden = true; opKlik(); });
      kaart.append(p, b);
      kaart.hidden = false;
      zet(null);
    },
    kaartOpen: () => !kaart.hidden,
    verbergKaart() { kaart.hidden = true; },
    doel: () => doel,
  };
}
