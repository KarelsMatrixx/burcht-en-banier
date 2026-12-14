// PUNTEN EN SCOREBORD (0.222.0)
// Wens Karel (14 dec 2026): een scorebord waarop je ziet welke speler de meeste punten heeft.
// Punten komen uit wat je al gehaald hebt (je bewaarde stand), dus ze gaan alleen omhoog:
//   - campagnelevel gewonnen (proloog 0 t/m level 10): 100 per level
//   - Standard-slagveld gewonnen: 50 per slagveld
//   - Endless: 10 per golf van je beste record, per slagveld
//   - online duel gewonnen: 30 per overwinning (telt vanaf 0.222.0)
// De server rekent precies hetzelfde uit (tools/scorebord.sql, functie punten_van), met plafonds.
// Wie dit verandert, verandert ook de SQL, anders kloppen de punten op het bord niet met die in het spel.

export const PUNTEN = { level: 100, veld: 50, golf: 10, duel: 30 };
// Plafonds tegen onzin in een (aangepaste) stand; dezelfde als in de SQL.
export const PLAFOND = { levelMax: 10, velden: 40, golfPerVeld: 300, endlessVelden: 40, duels: 1000 };

const DUEL_WINST = 'burcht-banier.duelWinst';   // { aantal }: gewonnen online duels

const json = (stand, k) => { try { return JSON.parse((stand || {})[k] || 'null'); } catch { return null; } };
const geheel = (n) => (Number.isFinite(n) ? Math.floor(n) : 0);

// stand: zoals account.verzamel() hem geeft (localStorage-sleutel -> tekst).
export function puntenVan(stand) {
  const camp = json(stand, 'burcht-banier.campagne');
  const levels = new Set((camp && Array.isArray(camp.klaar) ? camp.klaar : []).filter((i) => Number.isInteger(i) && i >= 0 && i <= PLAFOND.levelMax)).size;
  const vl = json(stand, 'burcht-banier.veldenGewonnen');
  const velden = Math.min(PLAFOND.velden, new Set((Array.isArray(vl) ? vl : []).filter((v) => typeof v === 'string')).size);
  const rec = json(stand, 'burcht-banier.endlessRecord');
  const records = rec && typeof rec === 'object' && !Array.isArray(rec)
    ? Object.values(rec).map((g) => Math.max(0, Math.min(PLAFOND.golfPerVeld, geheel(g)))).sort((a, b) => b - a).slice(0, PLAFOND.endlessVelden)
    : [];
  const golven = records.reduce((a, b) => a + b, 0);
  const dw = json(stand, DUEL_WINST);
  const duels = Math.max(0, Math.min(PLAFOND.duels, geheel(dw && dw.aantal)));
  const delen = [
    { sleutel: 'level', naam: 'Campaign levels won', aantal: levels, punten: levels * PUNTEN.level },
    { sleutel: 'veld', naam: 'Standard battlefields won', aantal: velden, punten: velden * PUNTEN.veld },
    { sleutel: 'golf', naam: 'Endless waves (best per field)', aantal: golven, punten: golven * PUNTEN.golf },
    { sleutel: 'duel', naam: 'Online duels won', aantal: duels, punten: duels * PUNTEN.duel },
  ];
  return { totaal: delen.reduce((a, d) => a + d.punten, 0), delen };
}

// De stand op deze telefoon.
export function lokaleStand() {
  const uit = {};
  try {
    for (const k of ['burcht-banier.campagne', 'burcht-banier.veldenGewonnen', 'burcht-banier.endlessRecord', DUEL_WINST]) {
      const v = localStorage.getItem(k);
      if (v !== null) uit[k] = v;
    }
  } catch { /* geen opslag */ }
  return uit;
}
export const mijnPunten = () => puntenVan(lokaleStand());

// Een online duel gewonnen: een erbij.
export function duelGewonnen() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(DUEL_WINST) || 'null'); } catch { v = null; }
  const aantal = geheel(v && v.aantal) + 1;
  try { localStorage.setItem(DUEL_WINST, JSON.stringify({ aantal })); } catch { /* vol of geblokkeerd */ }
  return aantal;
}
