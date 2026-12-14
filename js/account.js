// ACCOUNT EN CLOUDSAVE (0.206.0)
// Karel (11 dec 2026): het icoon van het beginscherm weghalen wiste alles. Nu log je in met Google (of als
// reserve met een code per mail) en staat je hele stand ook op de server (Supabase, project aldervale).
// Plan: claude Doc "Plan: accounts met Google en voortgang in de cloud".
//
// - Inloggen gaat zonder bibliotheek, met de gewone Supabase Auth-adressen (fetch).
//   Google: "implicit flow". Na Google komt de speler terug met de sleutels achter # in het adres.
//   Zo is er geen code die twee keer ingewisseld kan worden (bekende oorzaak van hangen op iPhone).
// - De save is een kopie van alle localStorage-sleutels van de game (zie hoortErbij), in de tabel
//   public.spelerstand: een rij per speler, alleen je eigen rij is te lezen en te schrijven (RLS).
// - Bijhouden: wat de game schrijft maakt de stand "vuil"; na een korte pauze, bij het wegzetten van de app
//   en bij het openen gaat hij naar de server. Een upload mag alleen als de server nog dezelfde stand heeft
//   als bij de vorige keer (bijgewerkt=eq.<tijd>). Zo overschrijft een tweede telefoon niets stil.
// - Twee verschillende standen: een lege kant neemt de andere over, anders kiest de speler (keuzescherm).
//   De stand die het niet wordt, blijft als reserve op de server.
// - Tests (navigator.webdriver) merken hier niets van, behalve met localStorage 'aldervale.accountTest'.
import { CONFIG } from './config.js';

const SESSIE = 'aldervale.account';          // { access_token, refresh_token, expires_at, user: { id, email, naam } }
const MERK = 'aldervale.accountSync';        // { user, cloudTijd, hash }: hoe de stand was bij de laatste gelijke stand
const GAST = 'aldervale.gast';               // '1': speler koos "Play as guest"
const TEST = 'aldervale.accountTest';
const MELDING = 'aldervale.geschenkMelding'; // { soort, goud, diamanten, alles }: moet nog getoond worden in het hoofdmenu
const MARKER = 'burcht-banier.geschenk.server'; // e-mailadres (klein) waarvoor het servergeschenk al in deze stand zit; gaat mee met de save
const NIET_MEE = new Set([SESSIE, 'aldervale.loginStart', MERK, GAST, TEST, MELDING, 'burcht-banier.onlineUrl', 'burcht-banier.zoekWeer', 'burcht-banier.toonBeeld', 'burcht-banier.geenTitel']);
const PAUZE_MS = 15000;                      // zo lang na de laatste wijziging gaat de stand naar de server

export const hoortErbij = (k) => typeof k === 'string' && !NIET_MEE.has(k) && (k.startsWith('burcht-banier.') || k.startsWith('aldervale.') || k === 'tipGesloten');

const opslag = (() => { try { return window.localStorage; } catch { return null; } })();
const lees = (k) => { try { return JSON.parse(opslag.getItem(k) || 'null'); } catch { return null; } };
const schrijfRuw = (k, v) => { try { opslag.setItem(k, JSON.stringify(v)); } catch { /* vol of geblokkeerd */ } };
const wisRuw = (k) => { try { opslag.removeItem(k); } catch { /* niet erg */ } };

const testModus = (() => { try { return !!navigator.webdriver && !opslag.getItem(TEST); } catch { return true; } })();
const aan = !testModus && !!opslag;
const server = () => { try { return (opslag.getItem('burcht-banier.onlineUrl') || CONFIG.online.url).replace(/\/$/, ''); } catch { return CONFIG.online.url; } };
const sleutel = CONFIG.online.sleutel;
const mailcodeAan = () => !!(CONFIG.account && CONFIG.account.mailcode) || (() => { try { return !!opslag.getItem(TEST); } catch { return false; } })();

// Browsers binnen apps: daar weigert Google het inloggen (403 disallowed_useragent). Zelfde lijst als install.html.
export const inAppBrowser = () => /FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|Messenger|Snapchat|TikTok|musical_ly|Bytedance|LinkedInApp|Line\/|Twitter|Pinterest|GSA\/|; wv\)/i.test(navigator.userAgent || '');

// ---------- De stand ----------
export function verzamel() {
  const uit = {};
  if (!opslag) return uit;
  for (let i = 0; i < opslag.length; i++) { const k = opslag.key(i); if (hoortErbij(k)) uit[k] = opslag.getItem(k); }
  return uit;
}
export function hash(stand) {
  const tekst = Object.keys(stand || {}).sort().map((k) => `${k}\u0001${stand[k]}`).join('\u0002');
  let h = 0x811c9dc5;
  for (let i = 0; i < tekst.length; i++) { h ^= tekst.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${(h >>> 0).toString(16)}-${tekst.length}`;
}
const json = (s, k) => { try { return JSON.parse((s || {})[k] || 'null'); } catch { return null; } };
// Wat telt voor de speler: levels, Store-spullen, munten. Voor het keuzescherm en "is deze kant leeg?".
export function samenvatting(stand) {
  const camp = json(stand, 'burcht-banier.campagne');
  const schat = json(stand, 'burcht-banier.schatkist') || {};
  const velden = json(stand, 'burcht-banier.veldenGewonnen');
  const levels = camp && Array.isArray(camp.klaar) ? camp.klaar.length : 0;
  const items = Array.isArray(schat.bezit) ? schat.bezit.length : 0;
  const proloog = !!json(stand, 'burcht-banier.proloog');
  return { levels, items, goud: Math.floor(schat.goud || 0), diamanten: Math.floor(schat.diamanten || 0), velden: Array.isArray(velden) ? velden.length : 0, proloog };
}
// Leeg: nog niets gewonnen of gekocht (munten tellen niet mee: een nieuwe opslag krijgt een welkomstgeschenk).
export const isLeeg = (stand) => { const s = samenvatting(stand); return !s.levels && !s.items && !s.velden && !s.proloog; };
// Welke van de twee heeft meer voortgang? 'a' of 'b'.
export function meesteVoortgang(a, b) {
  const x = samenvatting(a), y = samenvatting(b);
  for (const k of ['levels', 'items', 'velden']) if (x[k] !== y[k]) return x[k] > y[k] ? 'a' : 'b';
  return x.diamanten + x.goud / 100 >= y.diamanten + y.goud / 100 ? 'a' : 'b';
}

// ---------- Sessie en server ----------
let sessie = aan ? lees(SESSIE) : null;
let status = 'rust';         // rust | bezig | fout | offline
let laatsteSync = null;      // Date van de laatste geslaagde upload of download
const luisteraars = new Set();
const meld = () => { for (const f of luisteraars) { try { f(); } catch { /* volgende */ } } };
export const opVerandering = (f) => { luisteraars.add(f); return () => luisteraars.delete(f); };
export const ingelogd = () => !!(sessie && sessie.user);
export const gebruiker = () => (sessie && sessie.user) || null;
export const isGast = () => !ingelogd() && (() => { try { return opslag.getItem(GAST) === '1'; } catch { return false; } })();
export const syncStatus = () => ({ status, laatsteSync });

function zetSessie(s) {
  sessie = s;
  if (s) schrijfRuw(SESSIE, s); else wisRuw(SESSIE);
  meld();
}
function sessieUit(antw) {
  const u = antw.user || {};
  const meta = u.user_metadata || {};
  return {
    access_token: antw.access_token,
    refresh_token: antw.refresh_token,
    expires_at: Number(antw.expires_at) || Math.floor(Date.now() / 1000) + Number(antw.expires_in || 3600),
    user: u.id ? { id: u.id, email: u.email || '', naam: meta.full_name || meta.name || '' } : (sessie && sessie.user) || null,
  };
}

async function auth(pad, body, token) {
  const r = await fetch(`${server()}/auth/v1/${pad}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { apikey: sleutel, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const tekst = await r.text();
  let data = null; try { data = tekst ? JSON.parse(tekst) : null; } catch { data = null; }
  if (!r.ok) { const f = new Error((data && (data.msg || data.error_description || data.message || data.error)) || `HTTP ${r.status}`); f.status = r.status; f.code = data && (data.error_code || data.code); throw f; }
  return data;
}

// Geeft een geldig toegangsbewijs, of null als de sessie echt verlopen is (dan ben je uitgelogd).
// 0.210.0: je blijft ingelogd tot de server het vernieuwsleutel zelf afwijst. Eerder wiste elke 4xx (ook "te druk",
// of een tweede gelijktijdige vernieuwing) de sessie, en moest je na het sluiten van de app opnieuw inloggen.
// - Een vernieuwing tegelijk (singleflight): twee aanvragen met hetzelfde vernieuwsleutel maken er een ongeldig.
// - Alleen wissen bij 400/401/403 en alleen als er intussen geen nieuwere sessie is opgeslagen.
// - Niet vernieuwen als de app naar de achtergrond gaat: iOS kan het antwoord dan afkappen, en het oude
//   vernieuwsleutel is na de vernieuwing ongeldig.
let verversLoopt = null;
const ONGELDIG = new Set([400, 401, 403]);
function ververs() {
  if (verversLoopt) return verversLoopt;
  verversLoopt = (async () => {
    const gebruikt = sessie.refresh_token;
    try {
      const antw = await auth('token?grant_type=refresh_token', { refresh_token: gebruikt });
      zetSessie(sessieUit(antw));
      return sessie.access_token;
    } catch (f) {
      const opgeslagen = lees(SESSIE);
      if (opgeslagen && opgeslagen.refresh_token && opgeslagen.refresh_token !== gebruikt) { sessie = opgeslagen; return sessie.access_token; }   // een ander venster was ons voor
      if (ONGELDIG.has(f.status)) { zetSessie(null); return null; }   // ingetrokken of verlopen
      throw f;   // geen net, te druk of serverfout: sessie houden en later opnieuw
    }
  })().finally(() => { verversLoopt = null; });
  return verversLoopt;
}
async function token() {
  if (!sessie) return null;
  if (sessie.expires_at - 60 > Date.now() / 1000) return sessie.access_token;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') throw Object.assign(new Error('app in background'), { status: 0 });
  return ververs();
}

async function rest(pad, { methode = 'GET', body, prefer, keepalive = false } = {}) {
  const t = await token();
  if (!t) throw Object.assign(new Error('not signed in'), { status: 401 });
  const r = await fetch(`${server()}/rest/v1/${pad}`, {
    method: methode,
    keepalive,
    headers: { apikey: sleutel, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const tekst = await r.text();
  let data = null; try { data = tekst ? JSON.parse(tekst) : null; } catch { data = null; }
  if (!r.ok) throw Object.assign(new Error((data && data.message) || `HTTP ${r.status}`), { status: r.status });
  return data;
}

// 0.223.0: een functie op de server aanroepen als ingelogde speler (vrienden, js/vrienden.js).
export const rpc = (naam, body = {}) => rest(`rpc/${naam}`, { methode: 'POST', body });

const haalRij = async () => { const rijen = await rest(`spelerstand?select=stand,reserve,bijgewerkt,versie&user_id=eq.${sessie.user.id}`); return rijen && rijen[0] ? rijen[0] : null; };
const zetMerk = (cloudTijd, h) => schrijfRuw(MERK, { user: sessie.user.id, cloudTijd, hash: h });
const merk = () => { const m = lees(MERK); return m && sessie && m.user === sessie.user.id ? m : null; };

// Nieuwe rij (er is nog niets op de server).
async function maakRij(stand, reserve = null) {
  const rij = await rest('spelerstand', { methode: 'POST', prefer: 'return=representation', body: { user_id: sessie.user.id, stand, reserve, versie: CONFIG.versie, bijgewerkt: new Date().toISOString() } });
  const r = rij && rij[0];
  zetMerk(r ? r.bijgewerkt : null, hash(stand));
  laatsteSync = new Date();
}
// Rij bijwerken, alleen als de server nog op `vorigeTijd` staat. Geeft false bij een botsing.
async function werkBij(stand, vorigeTijd, extra = {}, keepalive = false) {
  const filter = `user_id=eq.${sessie.user.id}&bijgewerkt=eq.${encodeURIComponent(vorigeTijd)}`;
  const rij = await rest(`spelerstand?${filter}`, { methode: 'PATCH', prefer: 'return=representation', keepalive, body: { stand, versie: CONFIG.versie, bijgewerkt: new Date().toISOString(), ...extra } });
  if (!rij || !rij[0]) return false;
  zetMerk(rij[0].bijgewerkt, hash(stand));
  laatsteSync = new Date();
  return true;
}

// Zet een stand van de server op deze telefoon en start de game opnieuw.
let herlaadt = false;
function zetTerug(stand, cloudTijd) {
  vuil = false;
  herlaadt = true;
  const weg = [];
  for (let i = 0; i < opslag.length; i++) { const k = opslag.key(i); if (hoortErbij(k)) weg.push(k); }
  for (const k of weg) echtWis.call(opslag, k);
  for (const [k, v] of Object.entries(stand || {})) if (hoortErbij(k) && typeof v === 'string') { try { echtZet.call(opslag, k, v); } catch { /* vol */ } }
  zetMerk(cloudTijd, hash(stand));
  laatsteSync = new Date();
  toonBezig('Loading your kingdom...');
  setTimeout(() => window.location.reload(), 300);
}

// De hoofdafspraak tussen telefoon en server. Zie de uitleg bovenaan.
let syncLoopt = null;
export function synchroniseer() {
  if (!aan || !ingelogd()) return Promise.resolve();
  if (!syncLoopt) syncLoopt = doeSync().finally(() => { syncLoopt = null; });
  return syncLoopt;
}
async function doeSync() {
  status = 'bezig'; meld();
  try {
    const rij = await haalRij();
    const lokaal = verzamel();
    const h = hash(lokaal);
    const m = merk();
    if (!rij) { await maakRij(lokaal); vuil = false; status = 'rust'; meld(); return; }
    const cloudH = hash(rij.stand);
    if (cloudH === h) { zetMerk(rij.bijgewerkt, h); vuil = false; laatsteSync = new Date(); status = 'rust'; meld(); return; }
    const cloudNieuw = !m || m.cloudTijd !== rij.bijgewerkt;
    const lokaalNieuw = !m || m.hash !== h;
    if (!cloudNieuw && lokaalNieuw) {
      const ok = await werkBij(lokaal, rij.bijgewerkt);
      vuil = !ok;
      if (!ok) { status = 'rust'; meld(); return doeSync(); }
    } else if (cloudNieuw && !lokaalNieuw) {
      zetTerug(rij.stand, rij.bijgewerkt); return;
    } else if (isLeeg(lokaal)) {
      zetTerug(rij.stand, rij.bijgewerkt); return;
    } else if (isLeeg(rij.stand)) {
      const ok = await werkBij(lokaal, rij.bijgewerkt, { reserve: rij.stand });
      vuil = !ok;
    } else {
      const keuze = await vraagKeuze(lokaal, rij);
      if (keuze === 'telefoon') {
        const ok = await werkBij(lokaal, rij.bijgewerkt, { reserve: rij.stand });
        vuil = !ok;
        if (!ok) { status = 'rust'; meld(); return doeSync(); }
      } else {
        // De stand van deze telefoon blijft als reserve op de server.
        const ok = await werkBij(rij.stand, rij.bijgewerkt, { reserve: lokaal });
        const nieuw = ok ? merk() : null;
        zetTerug(rij.stand, nieuw ? nieuw.cloudTijd : rij.bijgewerkt); return;
      }
    }
    status = 'rust'; meld();
  } catch (f) {
    status = f && f.status === 401 ? 'rust' : (navigator.onLine === false ? 'offline' : 'fout');
    meld();
  }
}

// Upload na een wijziging (of bij het wegzetten van de app). Botst het, dan de hele afspraak.
async function bewaarNu(keepalive = false) {
  if (!aan || !ingelogd() || !vuil || syncLoopt) return;
  const m = merk();
  if (!m || !m.cloudTijd) { synchroniseer(); return; }
  const lokaal = verzamel();
  const h = hash(lokaal);
  if (h === m.hash) { vuil = false; return; }
  vuil = false;
  try {
    const groot = JSON.stringify(lokaal).length > 60000;   // keepalive mag maar 64 kB meenemen
    const ok = await werkBij(lokaal, m.cloudTijd, {}, keepalive && !groot);
    if (!ok) synchroniseer();
    status = 'rust'; meld();
  } catch { vuil = true; status = navigator.onLine === false ? 'offline' : 'fout'; meld(); }
}

// ---------- Geschenk van de ontwikkelaar (0.206.0) ----------
// De SERVER bepaalt wat je krijgt en dat het maar een keer gebeurt: de functie haal_geschenk() in Supabase kijkt naar
// het door Google bevestigde e-mailadres van de ingelogde speler. Nieuwe speler: welkomstgeschenk. Een adres in de
// servertabel `ontwikkelaars` (staat niet in de code of in de repo): groot geschenk en alle levels gehaald.
// De telefoon voert het alleen uit. Het teken MARKER staat in de save zelf, zodat een nieuwe installatie of een
// tweede telefoon het niet nog eens krijgt; raakt een geschenk door een mislukte upload kwijt, dan stuurt de server
// hetzelfde bedrag nog eens (het staat per e-mailadres vast in geschenk_gekregen, ook na het wissen van het account).
const LEVEL_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];   // proloog en level 1 t/m 10 (data/campagne.json)
async function haalGeschenk() {
  if (!aan || !ingelogd() || herlaadt) return;
  const uid = String(sessie.user.email || sessie.user.id).toLowerCase();
  try { if (opslag.getItem(MARKER) === uid) return; } catch { return; }
  let g;
  try { g = await rest('rpc/haal_geschenk', { methode: 'POST', body: {} }); } catch { return; }   // geen net: bij de volgende start
  if (!g || typeof g !== 'object' || herlaadt) return;
  const goud = Math.max(0, Math.floor(Number(g.goud) || 0)), diamanten = Math.max(0, Math.floor(Number(g.diamanten) || 0));
  const alles = g.alles_gehaald === true;
  if (goud || diamanten || alles) {
    const schat = lees('burcht-banier.schatkist') || {};
    const eerste = Array.isArray(schat.eerste) ? schat.eerste : [];
    schrijfRuw('burcht-banier.schatkist', {
      ...schat,
      goud: (Number(schat.goud) || 0) + goud,
      diamanten: (Number(schat.diamanten) || 0) + diamanten,
      ...(alles ? { eerste: [...new Set([...eerste, ...LEVEL_IDS])] } : {}),
    });
    if (alles) {
      const v = lees('burcht-banier.campagne');
      const klaar = v && Array.isArray(v.klaar) ? v.klaar : [];
      schrijfRuw('burcht-banier.campagne', { klaar: [...new Set([...klaar, ...LEVEL_IDS])] });
    }
    schrijfRuw(MELDING, { soort: g.soort, goud, diamanten, alles });
  }
  try { echtZet.call(opslag, MARKER, uid); } catch { /* vol: dan volgende keer */ }
  vuil = true;
  await bewaarNu();
  if (goud || diamanten || alles) { toonBezig('Setting up your kingdom...'); herlaadt = true; setTimeout(() => window.location.reload(), 300); }
}

// De melding in het hoofdmenu: pas als het beginscherm er staat, en maar een keer.
let meldingKlok = null;
function wachtOpMelding() {
  if (!aan || meldingKlok || !lees(MELDING)) return;
  meldingKlok = setInterval(() => {
    const m = lees(MELDING);
    if (!m) { clearInterval(meldingKlok); meldingKlok = null; return; }
    const t = document.getElementById('titelscherm'), v = document.getElementById('titel-voorpagina');
    if (!t || t.hidden || !v || v.hidden) return;
    clearInterval(meldingKlok); meldingKlok = null;
    toonGeschenk(m);
  }, 700);
}
const getalNl = (n) => Number(n || 0).toLocaleString('en-US');
function toonGeschenk(m) {
  const kaart = maak('div', '');
  kaart.id = 'account-geschenk';
  kaart.setAttribute('role', 'dialog');
  kaart.append(maak('strong', '', m.soort === 'ontwikkelaar' ? 'A gift from the game developer' : 'Welcome to Aldervale!'));
  kaart.append(maak('p', '', `The game developer gives you ${getalNl(m.goud)} Crowns and ${getalNl(m.diamanten)} diamonds.${m.alles ? ' All levels are unlocked and won.' : ''}`));
  kaart.append(knop('Thank you!', 'acc-tweede', () => { wisRuw(MELDING); kaart.remove(); }));
  document.body.append(kaart);
}

// ---------- Wijzigingen opmerken ----------
let vuil = false;
let klok = null;
const echtZet = Storage.prototype.setItem;
const echtWis = Storage.prototype.removeItem;
function gewijzigd(k) {
  if (!hoortErbij(k) || !ingelogd()) return;
  vuil = true;
  clearTimeout(klok);
  klok = setTimeout(() => bewaarNu(), PAUZE_MS);
}
if (aan) {
  Storage.prototype.setItem = function (k, v) { const r = echtZet.call(this, k, v); if (this === opslag) gewijzigd(k); return r; };
  Storage.prototype.removeItem = function (k) { const r = echtWis.call(this, k); if (this === opslag) gewijzigd(k); return r; };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { clearTimeout(klok); bewaarNu(true); }
    else if (ingelogd()) synchroniseer();   // terug in de app: misschien op een ander toestel verder gespeeld
  });
  window.addEventListener('pagehide', () => { clearTimeout(klok); bewaarNu(true); });
  window.addEventListener('online', () => { if (ingelogd()) synchroniseer(); });
  setInterval(() => { if (vuil && document.visibilityState === 'visible') bewaarNu(); }, 60000);
}

// ---------- Inloggen ----------
const terugAdres = () => `${location.origin}${location.pathname}`;
const START = 'aldervale.loginStart';   // gezet net voor we naar Google gaan; ontbreekt het bij terugkomst, dan is dit een ander venster dan de app
export function loginGoogle() {
  try { echtZet.call(opslag, START, String(Date.now())); } catch { /* niet erg */ }
  window.location.href = `${server()}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(terugAdres())}`;
}
export async function vraagCode(email) {
  await auth('otp', { email, create_user: true });
}
export async function controleerCode(email, code) {
  const antw = await auth('verify', { type: 'email', email, token: String(code).replace(/\s/g, '') });
  await naInloggen(sessieUit(antw));
}
async function naInloggen(s) {
  if (!s.user) {
    try { const u = await auth('user', undefined, s.access_token); s.user = { id: u.id, email: u.email || '', naam: (u.user_metadata || {}).full_name || (u.user_metadata || {}).name || '' }; } catch { /* zonder gebruiker geen sessie */ }
  }
  if (!s.user) throw new Error('Could not read your account.');
  wisRuw(GAST);
  zetSessie(s);
  sluitScherm();
  toonBezig('Loading your kingdom...');
  await synchroniseer();
  await haalGeschenk();
  if (!herlaadt) verbergBezig();
  wachtOpMelding();
}
export async function uitloggen() {
  await bewaarNu();
  const t = sessie && sessie.access_token;
  zetSessie(null);
  wisRuw(MERK);
  try { echtZet.call(opslag, GAST, '1'); } catch { /* niet erg */ }
  if (t) { try { await auth('logout', {}, t); } catch { /* dan verloopt hij vanzelf */ } }
  meld();
}
export async function wisAccount() {
  await rest('rpc/wis_mijn_account', { methode: 'POST', body: {} });
  zetSessie(null);
  wisRuw(MERK);
  try { echtZet.call(opslag, GAST, '1'); } catch { /* niet erg */ }
  meld();
}

// Terug van Google: de sleutels staan achter # in het adres.
async function verwerkTerugkeer() {
  const h = location.hash.startsWith('#') ? new URLSearchParams(location.hash.slice(1)) : null;
  const q = new URLSearchParams(location.search);
  const fout = (h && (h.get('error_description') || h.get('error'))) || q.get('error_description') || q.get('error');
  if (h && h.get('access_token')) {
    history.replaceState(null, '', terugAdres());
    let anderVenster = false;
    try { anderVenster = !opslag.getItem(START); opslag.removeItem(START); } catch { /* niet erg */ }
    try {
      await naInloggen(sessieUit({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_at: h.get('expires_at'), expires_in: h.get('expires_in') }));
      if (anderVenster) console.warn('[account] sign-in finished in a different window than where it started: storage is not shared with the app');
    } catch (f) { verbergBezig(); toonScherm(`Signing in did not work: ${f.message}`); }
    return true;
  }
  if (fout) {
    history.replaceState(null, '', terugAdres());
    toonScherm(`Signing in did not work: ${fout}`);
    return true;
  }
  return false;
}

// ---------- Schermen ----------
const maak = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; };
const knop = (tekst, klas, f) => { const b = maak('button', klas, tekst); b.type = 'button'; b.addEventListener('click', f); return b; };
let scherm = null;
function basis() {
  if (scherm) return scherm;
  scherm = maak('div', '');
  scherm.id = 'account';
  scherm.setAttribute('role', 'dialog');
  scherm.setAttribute('aria-modal', 'true');
  scherm.hidden = true;
  document.body.append(scherm);
  return scherm;
}
const GOOGLE_G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';

function knoppenGoogle(vak) {
  if (inAppBrowser()) {
    vak.append(maak('p', 'acc-let', 'Google sign-in does not work inside WhatsApp, Instagram or other apps. Open Aldervale in Safari or Chrome to sign in.'));
    return;
  }
  const g = knop('', 'acc-google', () => loginGoogle());
  g.innerHTML = `${GOOGLE_G}<span>Sign in with Google</span>`;
  vak.append(g);
}

export function toonScherm(fout = '') {
  if (!aan) return;
  const s = basis();
  s.replaceChildren();
  const vak = maak('div', 'acc-vak');
  vak.append(maak('h2', 'acc-kop', 'Keep your kingdom safe'));
  vak.append(maak('p', 'acc-tekst', 'Sign in and your campaign, Crowns, diamonds, heroes and Store items are saved online. Lose your phone or remove the app, and everything comes back when you sign in again.'));
  if (fout) vak.append(maak('p', 'acc-fout', fout));
  knoppenGoogle(vak);
  if (mailcodeAan()) vak.append(knop('Sign in with an email code', 'acc-tweede', () => toonMail()));
  vak.append(knop('Play as guest', 'acc-gast', () => toonGast()));
  vak.append(maak('p', 'acc-klein', 'We keep only your name, your email address and your game progress. You can delete your account at any time in your Profile.'));
  s.append(vak);
  s.hidden = false;
}
function toonGast() {
  const s = basis();
  s.replaceChildren();
  const vak = maak('div', 'acc-vak');
  vak.append(maak('h2', 'acc-kop', 'Play as guest?'));
  vak.append(maak('p', 'acc-tekst', 'As a guest your progress lives only on this phone. If you remove Aldervale from your home screen or clear your browser, it is gone for good.'));
  vak.append(maak('p', 'acc-tekst', 'You can still sign in later from your Profile. Your guest progress then comes along.'));
  const rij = maak('div', 'acc-rij');
  rij.append(knop('Back', 'acc-tweede', () => toonScherm()), knop('Play as guest', 'acc-tweede', () => { try { echtZet.call(opslag, GAST, '1'); } catch { /* niet erg */ } sluitScherm(); meld(); }));
  vak.append(rij);
  s.append(vak);
  s.hidden = false;
}
function toonMail(fout = '', email = '') {
  const s = basis();
  s.replaceChildren();
  const vak = maak('div', 'acc-vak');
  vak.append(maak('h2', 'acc-kop', 'Sign in with an email code'));
  vak.append(maak('p', 'acc-tekst', 'We send a 6-digit code to your email. No password needed.'));
  if (fout) vak.append(maak('p', 'acc-fout', fout));
  const invoer = maak('input', 'acc-invoer');
  Object.assign(invoer, { type: 'email', placeholder: 'you@example.com', autocomplete: 'email', value: email });
  invoer.setAttribute('autocapitalize', 'none');
  const rij = maak('div', 'acc-rij');
  const stuur = knop('Send code', 'acc-tweede', async () => {
    const e = invoer.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(e)) { toonMail('That does not look like an email address.', e); return; }
    stuur.disabled = true;
    try { await vraagCode(e); toonCode(e); } catch (f) { toonMail(f.status === 429 ? 'Too many codes asked. Try again in a while.' : `Could not send the code: ${f.message}`, e); }
  });
  rij.append(knop('Back', 'acc-tweede', () => toonScherm()), stuur);
  vak.append(invoer, rij);
  s.append(vak);
  s.hidden = false;
}
function toonCode(email, fout = '') {
  const s = basis();
  s.replaceChildren();
  const vak = maak('div', 'acc-vak');
  vak.append(maak('h2', 'acc-kop', 'Enter your code'));
  vak.append(maak('p', 'acc-tekst', `We sent a code to ${email}. It can take a minute. Check your spam folder too.`));
  if (fout) vak.append(maak('p', 'acc-fout', fout));
  const invoer = maak('input', 'acc-invoer acc-code');
  Object.assign(invoer, { type: 'text', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 10, placeholder: '123456' });
  const rij = maak('div', 'acc-rij');
  const ga = knop('Sign in', 'acc-tweede', async () => {
    ga.disabled = true;
    try { await controleerCode(email, invoer.value); } catch (f) { verbergBezig(); toonCode(email, 'That code is not right or has expired. Try again, or ask a new code.'); void f; }
  });
  rij.append(knop('Back', 'acc-tweede', () => toonMail('', email)), ga);
  vak.append(invoer, rij);
  s.append(vak);
  s.hidden = false;
}
export function sluitScherm() { if (scherm) scherm.hidden = true; }

const getal = (n) => Number(n || 0).toLocaleString('en-US');
function kaartje(titel, stand, tijd, aanbevolen, f) {
  const s = samenvatting(stand);
  const k = knop('', `acc-kaart${aanbevolen ? ' aanbevolen' : ''}`, f);
  k.append(maak('strong', '', titel));
  if (aanbevolen) k.append(maak('span', 'acc-badge', 'Most progress'));
  const dl = maak('dl', '');
  for (const [n, w] of [['Levels won', s.levels], ['Store items', s.items], ['Crowns', getal(s.goud)], ['Diamonds', getal(s.diamanten)]]) dl.append(maak('dt', '', n), maak('dd', '', String(w)));
  k.append(dl);
  if (tijd) k.append(maak('small', '', `Saved ${new Date(tijd).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`));
  return k;
}
function vraagKeuze(lokaal, rij) {
  return new Promise((klaar) => {
    verbergBezig();
    const s = basis();
    s.replaceChildren();
    const vak = maak('div', 'acc-vak acc-breed');
    vak.append(maak('h2', 'acc-kop', 'Which progress do you want to keep?'));
    vak.append(maak('p', 'acc-tekst', 'This phone and your account have different progress. Pick one. The other is kept as a backup.'));
    const beste = meesteVoortgang(lokaal, rij.stand);
    const rijK = maak('div', 'acc-kaarten');
    const kies = (w) => { s.hidden = true; if (w === 'account') toonBezig('Loading your kingdom...'); klaar(w); };
    rijK.append(kaartje('This phone', lokaal, null, beste === 'a', () => kies('telefoon')), kaartje('Your account', rij.stand, rij.bijgewerkt, beste === 'b', () => kies('account')));
    vak.append(rijK);
    s.append(vak);
    s.hidden = false;
  });
}

let bezig = null;
function toonBezig(tekst) {
  if (!document.body) return;
  if (!bezig) { bezig = maak('div', ''); bezig.id = 'account-bezig'; document.body.append(bezig); }
  bezig.textContent = tekst;
  bezig.hidden = false;
}
function verbergBezig() { if (bezig) bezig.hidden = true; }

// Het blok in het profiel: wie je bent, laatst bewaard, uitloggen, account wissen.
export function profielBlok() {
  const vak = maak('div', 'prof-account');
  let wisVraag = 0;
  const teken = () => {
    vak.replaceChildren();
    if (!aan) { vak.append(maak('p', '', 'Saved on this phone only.')); return; }
    if (ingelogd()) {
      const u = gebruiker();
      vak.append(maak('p', '', `Signed in as ${u.naam ? `${u.naam} (${u.email})` : u.email}.`));
      const st = syncStatus();
      const wanneer = st.laatsteSync ? `Saved online at ${st.laatsteSync.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.` : 'Saved online.';
      vak.append(maak('p', 'acc-status', st.status === 'bezig' ? 'Saving...' : st.status === 'offline' ? 'No internet: saved on this phone, goes online later.' : st.status === 'fout' ? 'Could not reach the server. We try again later.' : wanneer));
      const rij = maak('div', 'acc-rij');
      rij.append(knop('Sign out', 'prof-bewerk', async () => { await uitloggen(); teken(); }));
      rij.append(knop(wisVraag > Date.now() ? 'Tap again to delete' : 'Delete account', 'prof-bewerk acc-wis', async () => {
        if (wisVraag < Date.now()) { wisVraag = Date.now() + 4000; teken(); return; }
        try { await wisAccount(); vak.replaceChildren(maak('p', '', 'Your account and online save are deleted. Your progress is still on this phone.')); setTimeout(teken, 4000); } catch { vak.append(maak('p', 'acc-fout', 'Could not delete your account. Check your internet and try again.')); }
      }));
      vak.append(rij);
    } else {
      vak.append(maak('p', '', 'Guest: saved on this phone only. Sign in to keep your progress safe.'));
      const rij = maak('div', 'acc-rij');
      if (inAppBrowser()) rij.append(maak('p', 'acc-let', 'Open Aldervale in Safari or Chrome to sign in.'));
      else rij.append(knop('Sign in with Google', 'prof-bewerk', () => loginGoogle()));
      if (mailcodeAan()) rij.append(knop('Email code', 'prof-bewerk', () => toonMail()));
      vak.append(rij);
    }
  };
  teken();
  const weg = opVerandering(() => { if (!vak.isConnected) { weg(); return; } teken(); });
  return vak;
}

// ---------- Scorebord (0.222.0) ----------
// De server rekent de punten uit ieders bewaarde stand (tools/scorebord.sql). Ingelogd: met je eigen token, dan
// staat jouw rij erbij (ik = true), ook als je buiten de top valt. Gast: alleen met de openbare sleutel.
// Eerst je stand bewaren, anders loopt het bord achter op wat je net gewonnen hebt.
export async function haalScorebord(aantal = 50) {
  if (ingelogd()) {
    if (vuil) { try { await bewaarNu(); } catch { /* dan de vorige stand */ } }
    return rest('rpc/scorebord', { methode: 'POST', body: { aantal } });
  }
  const r = await fetch(`${server()}/rest/v1/rpc/scorebord`, { method: 'POST', headers: { apikey: sleutel, 'Content-Type': 'application/json' }, body: JSON.stringify({ aantal }) });
  const tekst = await r.text();
  let data = null; try { data = tekst ? JSON.parse(tekst) : null; } catch { data = null; }
  if (!r.ok) throw Object.assign(new Error((data && data.message) || `HTTP ${r.status}`), { status: r.status });
  return data;
}

// ---------- Start ----------
async function start() {
  if (!aan) return;
  if (await verwerkTerugkeer()) return;
  if (ingelogd()) { wachtOpMelding(); synchroniseer().then(haalGeschenk); return; }
  if (!isGast()) toonScherm();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

// Voor tests en foutzoeken.
window.aldervaleAccount = { bewaarNu: () => { vuil = true; return bewaarNu(); }, verzamel, hash, samenvatting, isLeeg, synchroniseer, ingelogd, gebruiker, isGast, syncStatus, toonScherm, aan };
