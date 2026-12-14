// VRIENDEN (0.223.0)
// Karel (14 dec 2026): "You should be able to add friends and see when they are online and stuff".
// - Vinden op profielnaam of met de vriendcode van 6 tekens (staat bij je in het tabblad Friends). Karel koos
//   ook zoeken op naam; "Let others find me by name" uit = alleen nog met de code te vinden.
//   Je ziet alleen profielnaam en banier, nooit Google-naam of e-mail.
// - Verzoek aannemen of weigeren; vriend verwijderen of je verzoek intrekken kan altijd.
// - Online-status: zolang het spel open is gaat er elke minuut een seintje naar de server (rpc vriend_ben_er).
//   Online = seintje in de laatste 150 s. "Show when I'm online" uit: je vrienden zien niets.
// - Uitnodigen: je maakt een duelkamer (gewone kamercode) en je vriend krijgt in het hoofdmenu een melding met Join.
// - Alleen voor ingelogde spelers. Server: tools/vrienden.sql (tabellen achter RLS, alles via vriend_* functies).
import { ingelogd, rpc, loginGoogle, inAppBrowser, opVerandering } from './account.js';
import { banierSvg, STANDAARD_BANIER } from './profiel.js';
import { geluid } from './geluid.js';

const SEINTJE_MS = 60000;     // "ik ben er"
const KIJK_MS = 20000;        // uitnodigingen en (open) lijst verversen
const ONLINE_S = 150;

let bron = { bezig: () => '', opTitel: () => true, nodigUit: async () => 'dicht', doeMee: () => {}, magOnline: () => true };
export function koppel(b) { bron = { ...bron, ...b }; }

const st = { zoek: null /* { q, rijen, fout } */, mij: null, lijst: null, uitn: [], fout: '', melding: '', laadt: false, tijd: 0, weg: '' /* code die wacht op 2e tik */, wegTot: 0 };
const luisteraars = new Set();
const meld = () => { for (const f of luisteraars) { try { f(); } catch { /* verder */ } } };
export const opVerandering2 = (f) => { luisteraars.add(f); return () => luisteraars.delete(f); };

// Aantal dingen die op je wachten: inkomende verzoeken + uitnodigingen.
export const wachtend = () => (st.lijst ? st.lijst.filter((v) => v.soort === 'inkomend').length : 0) + st.uitn.length;

export async function ververs() {
  if (!ingelogd() || st.laadt) return;
  st.laadt = true;
  try {
    const [mij, lijst] = await Promise.all([st.mij ? Promise.resolve(st.mij) : rpc('vriend_mij'), rpc('vriend_lijst')]);
    st.mij = mij && typeof mij === 'object' ? mij : null;
    const ORDE = { inkomend: 0, vriend: 1, uitgaand: 2 };   // verzoeken bovenaan, dan vrienden (online eerst)
    st.lijst = (Array.isArray(lijst) ? lijst : []).sort((a, b) => (ORDE[a.soort] ?? 3) - (ORDE[b.soort] ?? 3) || (b.online === true) - (a.online === true) || String(a.naam).localeCompare(String(b.naam)));
    st.fout = '';
    st.tijd = Date.now();
  } catch {
    st.fout = 'Could not reach the server. Check your internet and try again.';
  } finally {
    st.laadt = false;
    meld();
  }
}

async function seintje() {
  if (!ingelogd() || document.visibilityState === 'hidden') return;
  try { await rpc('vriend_ben_er', { wat: bron.bezig() || '' }); } catch { /* volgende keer */ }
}
async function kijkUitnodigingen() {
  if (!ingelogd() || document.visibilityState === 'hidden') return;
  try {
    const u = await rpc('vriend_uitnodigingen');
    st.uitn = Array.isArray(u) ? u : [];
  } catch { return; }
  toonUitnodiging();
  meld();
}

// ---------- Uitnodiging in het hoofdmenu ----------
let kaart = null;
const genegeerd = new Set();   // id's waarop "Not now" is getikt
function toonUitnodiging() {
  const u = st.uitn.find((x) => !genegeerd.has(x.id));
  if (!u || !bron.opTitel()) { if (kaart) kaart.hidden = true; return; }
  if (!kaart) {
    kaart = maak('div', 'vriend-uitn');
    kaart.id = 'vriend-uitnodiging';
    kaart.setAttribute('role', 'dialog');
    document.body.append(kaart);
  }
  if (kaart.dataset.id === String(u.id) && !kaart.hidden) return;
  kaart.dataset.id = String(u.id);
  kaart.replaceChildren();
  const ban = maak('span', 'vriend-uitn-banier');
  ban.append(banierSvg({ ...STANDAARD_BANIER, ...(u.banier && typeof u.banier === 'object' ? u.banier : {}) }, { maat: 46, effect: false }));
  const tekst = maak('div', 'vriend-uitn-tekst');
  tekst.append(maak('strong', '', u.naam || 'A friend'), maak('span', '', u.duel ? 'challenges you to a duel!' : 'wants to play Endless with you!'));
  const ja = knop('Join', async () => {
    kaart.hidden = true;
    try { await rpc('vriend_uitnodiging_weg', { id: u.id }); } catch { /* verloopt vanzelf */ }
    st.uitn = st.uitn.filter((x) => x.id !== u.id);
    bron.doeMee(u.kamer, u.duel !== false);
  });
  ja.classList.add('vriend-ja');
  const nee = knop('Not now', () => {
    genegeerd.add(u.id);
    rpc('vriend_uitnodiging_weg', { id: u.id }).catch(() => {});
    st.uitn = st.uitn.filter((x) => x.id !== u.id);
    kaart.hidden = true;
    meld();
    toonUitnodiging();
  });
  const knoppen = maak('div', 'vriend-uitn-knoppen');
  knoppen.append(ja, nee);
  kaart.append(ban, tekst, knoppen);
  kaart.hidden = false;
  geluid.speel('unit_unlocked');
}

// ---------- Knop op het beginscherm ----------
export function zetOpBeginscherm(opOpen) {
  const titel = document.getElementById('titelscherm');
  if (!titel || document.getElementById('titel-vrienden')) return;
  const k = maak('button', 'winkel-open');
  k.type = 'button';
  k.id = 'titel-vrienden';
  const zet = () => {
    const n = wachtend();
    k.replaceChildren(document.createTextNode('Friends'));
    if (n) k.append(maak('b', 'vriend-teller', String(n)));
  };
  zet();
  luisteraars.add(zet);
  k.addEventListener('click', () => { geluid.speel('ui_click'); opOpen(); });
  titel.append(k);
}

// ---------- Het tabblad Friends (in het profielscherm) ----------
function status(v) {
  if (v.soort === 'inkomend') return { tekst: 'Wants to be your friend', klas: 'verzoek' };
  if (v.soort === 'uitgaand') return { tekst: 'Request sent', klas: 'wacht' };
  if (v.online) return { tekst: v.bezig === 'duel' ? 'Online, in a battle' : v.bezig === 'spel' ? 'Online, playing' : 'Online', klas: 'online' };
  if (!v.gezien) return { tekst: 'Offline', klas: 'offline' };
  const s = Math.max(0, (Date.now() - Date.parse(v.gezien)) / 1000);
  if (s < ONLINE_S) return { tekst: 'Online', klas: 'online' };
  const m = Math.round(s / 60), h = Math.round(s / 3600), d = Math.round(s / 86400);
  return { tekst: `Last seen ${m < 60 ? `${m} min` : h < 24 ? `${h} h` : `${d} ${d === 1 ? 'day' : 'days'}`} ago`, klas: 'offline' };
}

const ANTWOORD = {
  onbekend: 'Nobody has that friend code. Check the 6 letters and numbers.',
  zelf: 'That is your own friend code.',
  vol: 'You have too many open requests. Wait until some are answered.',
  al_verzocht: 'You already sent a request. Your friend has to accept it.',
  al_vrienden: 'You are already friends.',
  verzocht: 'Request sent! You are friends as soon as they accept.',
  vrienden: 'You are now friends!',
};

export function tekenVrienden(inhoud, herteken) {
  const links = maak('div', 'vriend-mij');
  const rechts = maak('div', 'vriend-bord');
  inhoud.append(links, rechts);
  if (!ingelogd()) {
    links.append(maak('p', 'score-let', 'Friends are for players who are signed in. Sign in to add friends and see when they are online.'));
    if (inAppBrowser()) links.append(maak('p', 'score-let', 'Open Aldervale in Safari or Chrome to sign in.'));
    else links.append(knop('Sign in with Google', () => loginGoogle()));
    rechts.append(maak('p', 'score-leeg', 'No friends yet.'));
    return;
  }
  // Links: je code, iemand toevoegen, online zichtbaar.
  links.append(maak('small', '', 'Your friend code'));
  const code = maak('strong', 'vriend-code', st.mij ? st.mij.code : '......');
  links.append(code);
  if (st.mij) {
    links.append(knop(navigator.share ? 'Share code' : 'Copy code', async () => {
      const tekst = `Add me as a friend in Aldervale! Open Friends, then search for my friend code: ${st.mij.code}`;
      try {
        if (navigator.share) await navigator.share({ text: tekst });
        else { await navigator.clipboard.writeText(st.mij.code); st.melding = 'Code copied.'; herteken(); }
      } catch { /* geannuleerd */ }
    }));
  }
  const label = maak('label', 'vriend-toevoegen');
  label.append(maak('small', '', 'Find a friend'));
  const rij = maak('div', 'vriend-invoer-rij');
  const invoer = maak('input');
  invoer.type = 'search';
  invoer.maxLength = 18;
  invoer.placeholder = 'Name or code';
  invoer.autocomplete = 'off';
  invoer.spellcheck = false;
  invoer.value = st.zoek ? st.zoek.q : '';
  const zoek = async () => {
    const q = invoer.value.replace(/\s+/g, ' ').trim();
    if (q.length < 2) { geluid.speel('ui_denied'); st.melding = 'Type at least 2 letters of a name, or a friend code.'; herteken(); return; }
    st.melding = '';
    st.zoek = { q, rijen: null };
    herteken();
    try { const r = await rpc('vriend_zoek', { zoek: q }); st.zoek = { q, rijen: Array.isArray(r) ? r : [] }; } catch { st.zoek = { q, rijen: [], fout: true }; }
    herteken();
  };
  invoer.addEventListener('keydown', (e) => { if (e.key === 'Enter') zoek(); });
  rij.append(invoer, knop('Search', zoek));
  label.append(rij);
  links.append(label);
  if (st.melding) links.append(maak('p', 'score-let vriend-melding', st.melding));
  const zicht = maak('label', 'vriend-zicht');
  const vink = maak('input');
  vink.type = 'checkbox';
  vink.checked = !(st.mij && st.mij.verberg);
  vink.disabled = !st.mij;
  vink.addEventListener('change', async () => {
    const verberg = !vink.checked;
    try { await rpc('vriend_verberg', { aan: verberg }); if (st.mij) st.mij.verberg = verberg; } catch { vink.checked = !vink.checked; }
  });
  zicht.append(vink, maak('span', '', 'Show friends when I am online'));
  links.append(zicht);
  const vind = maak('label', 'vriend-zicht');
  const vink2 = maak('input');
  vink2.type = 'checkbox';
  vink2.checked = !(st.mij && st.mij.vindbaar === false);
  vink2.disabled = !st.mij;
  vink2.addEventListener('change', async () => {
    const aan = vink2.checked;
    try { await rpc('vriend_vindbaar', { aan }); if (st.mij) st.mij.vindbaar = aan; } catch { vink2.checked = !vink2.checked; }
  });
  vind.append(vink2, maak('span', '', 'Let others find me by name'));
  links.append(vind);

  // Rechts: zoekresultaten, of de lijst.
  const rijen = maak('ol', 'vriend-rijen');
  if (st.zoek) {
    const kop = maak('div', 'vriend-kop');
    kop.append(maak('span', '', `Search: "${st.zoek.q}"`), knop('Back to friends', () => { st.zoek = null; herteken(); }));
    rechts.append(kop);
    if (!st.zoek.rijen) rijen.append(maak('li', 'score-leeg', 'Searching...'));
    else if (st.zoek.fout) rijen.append(maak('li', 'score-leeg score-fout', 'Could not reach the server. Check your internet and try again.'));
    else if (!st.zoek.rijen.length) rijen.append(maak('li', 'score-leeg', 'Nobody found with that name or code.'));
    else for (const v of st.zoek.rijen) rijen.append(zoekRij(v, herteken));
    rechts.append(rijen);
    return;
  }
  if (st.lijst) {
    for (const v of st.lijst) rijen.append(vriendRij(v, herteken));
    if (!st.lijst.length) rijen.append(maak('li', 'score-leeg', 'No friends yet. Share your friend code, or enter the code of a friend.'));
  } else if (!st.fout) rijen.append(maak('li', 'score-leeg', 'Loading your friends...'));
  if (st.fout) rijen.append(maak('li', 'score-leeg score-fout', st.fout));
  rechts.append(rijen);
  if (!st.lijst || Date.now() - st.tijd > KIJK_MS) ververs();
}

function zoekRij(v, herteken) {
  const li = maak('li', 'vriend-rij');
  li.dataset.code = v.code;
  const ban = maak('span', 'score-banier');
  ban.append(banierSvg({ ...STANDAARD_BANIER, ...(v.banier && typeof v.banier === 'object' ? v.banier : {}) }, { maat: 30, effect: false }));
  const wie = maak('span', 'vriend-wie');
  wie.append(maak('span', 'score-naam', v.naam || 'Nameless knight'));
  const acties = maak('span', 'vriend-acties');
  if (v.relatie === 'vriend') acties.append(maak('small', 'vriend-status', 'Friends'));
  else if (v.relatie === 'uitgaand') acties.append(maak('small', 'vriend-status', 'Request sent'));
  else {
    const voeg = knop(v.relatie === 'inkomend' ? 'Accept' : 'Add friend', async () => {
      voeg.disabled = true;
      try {
        const a = await rpc('vriend_toevoegen', { code: v.code });
        st.melding = ANTWOORD[a] || 'Done.';
        if (a === 'verzocht' || a === 'vrienden') { geluid.speel('unit_unlocked'); v.relatie = a === 'vrienden' ? 'vriend' : 'uitgaand'; } else geluid.speel('ui_denied');
      } catch { st.melding = 'Could not reach the server. Check your internet and try again.'; }
      await ververs();
      herteken();
    });
    voeg.classList.add('vriend-ja');
    acties.append(voeg);
  }
  li.append(ban, wie, acties);
  return li;
}

function vriendRij(v, herteken) {
  const s = status(v);
  const li = maak('li', `vriend-rij ${s.klas}`);
  li.dataset.code = v.code;
  const ban = maak('span', 'score-banier');
  ban.append(banierSvg({ ...STANDAARD_BANIER, ...(v.banier && typeof v.banier === 'object' ? v.banier : {}) }, { maat: 30, effect: false }));
  const wie = maak('span', 'vriend-wie');
  wie.append(maak('span', 'score-naam', v.naam || 'Nameless knight'), maak('small', 'vriend-status', s.tekst));
  const acties = maak('span', 'vriend-acties');
  const opnieuw = async (f) => { try { await f(); } catch { st.melding = 'Could not reach the server. Check your internet and try again.'; } await ververs(); herteken(); };
  if (v.soort === 'inkomend') {
    const ja = knop('Accept', () => opnieuw(() => rpc('vriend_antwoord', { code: v.code, ja: true })));
    ja.classList.add('vriend-ja');
    acties.append(ja, knop('Decline', () => opnieuw(() => rpc('vriend_antwoord', { code: v.code, ja: false }))));
  } else if (v.soort === 'uitgaand') {
    acties.append(knop('Cancel', () => opnieuw(() => rpc('vriend_verwijder', { code: v.code }))));
  } else {
    const nodig = knop('Invite to duel', async () => {
      if (!bron.magOnline()) { geluid.speel('ui_denied'); st.melding = 'Win the first three levels of The Search for Wessel to unlock Multiplayer.'; herteken(); return; }
      nodig.disabled = true;
      const a = await bron.nodigUit(v.code).catch(() => 'fout');
      if (a !== 'ok') { nodig.disabled = false; st.melding = a === 'dicht' ? 'Win the first three levels of The Search for Wessel to unlock Multiplayer.' : 'Could not send the invite. Check your internet and try again.'; herteken(); }
    });
    nodig.classList.add('vriend-ja');
    const vraag = st.weg === v.code && st.wegTot > Date.now();
    const weg = knop(vraag ? 'Tap again' : 'Remove', () => {
      if (!vraag) { st.weg = v.code; st.wegTot = Date.now() + 4000; herteken(); return; }
      st.weg = '';
      opnieuw(() => rpc('vriend_verwijder', { code: v.code }));
    });
    weg.classList.add('vriend-weg');
    acties.append(nodig, weg);
  }
  li.append(ban, wie, acties);
  return li;
}

// ---------- Hulpjes ----------
function maak(tag, klas, tekst) { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; }
function knop(tekst, f) {
  const k = maak('button', 'prof-bewerk', tekst);
  k.type = 'button';
  k.addEventListener('click', () => { geluid.speel('ui_click'); f(); });
  return k;
}

// ---------- Start ----------
let klok = null;
function start() {
  if (klok) return;
  let n = 0;
  const tik = () => {
    if (!ingelogd()) return;
    if (n % Math.round(SEINTJE_MS / KIJK_MS) === 0) { seintje(); if (document.visibilityState !== 'hidden') ververs(); }
    n++;
    kijkUitnodigingen();
  };
  klok = setInterval(tik, KIJK_MS);
  setTimeout(tik, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { n = 0; tik(); } });
  opVerandering(() => { if (!ingelogd()) { st.mij = null; st.lijst = null; st.uitn = []; meld(); } else if (!st.lijst) { ververs(); tik(); } });
  ververs();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

// Voor tests: na een wissel van scherm de uitnodiging opnieuw bekijken.
export const kijkNu = () => { toonUitnodiging(); };
window.aldervaleVrienden = { ververs, kijkUitnodigingen, seintje, staat: () => st, kijkNu };
