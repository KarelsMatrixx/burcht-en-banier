// STORM (level 9, de Rouwpoort): af en toe trekt een sneeuwstorm van de bergen over het meer.
// Tijdens de storm zie je de mannen van rood alleen vlak bij je eigen soldaten (zicht, in tegels);
// je zieners kijken erdoorheen (hun zienerbereik). Wat je niet ziet, kun je niet beschieten.
// Falconer ziet wel: zijn valken vliegen boven de storm uit.
//
// Instellingen in campagne.json, level 9: storm = { eerste, elke, duur, waarschuw, zicht, teksten }.
// Alle tijden in seconden; de standaardwaarden zijn een schatting van Claude.
export function maakStorm(instelling = {}, { opMelding = () => {} } = {}) {
  const r = {
    eerste: instelling.eerste ?? 150,     // de eerste storm na zoveel seconden
    elke: instelling.elke ?? 170,         // daarna steeds na zoveel seconden (van begin tot begin)
    duur: instelling.duur ?? 45,          // zo lang duurt hij op volle kracht
    waarschuw: instelling.waarschuw ?? 12, // zoveel seconden van tevoren zegt Bartholt het
    aanloop: 6,                           // in zoveel seconden komt hij op en trekt hij weg
    zicht: instelling.zicht ?? 3,
  };
  const teksten = {
    komt: 'Snow is coming down from the mountains, Sire. Soon we are blind. Keep your seers close and alive.',
    begint: 'The snowstorm is here. You see only what stands near your men, and what your seers see.',
    weg: 'The storm passes. You can see the lake again.',
    ...(instelling.teksten || {}),
  };
  let klok = 0;
  let volgende = r.eerste;   // begin van de volgende storm
  let gewaarschuwd = false;
  let begonnen = false;
  let sterkte = 0;

  function stap(dt) {
    klok += dt;
    const tot = volgende - klok;
    if (!gewaarschuwd && tot <= r.waarschuw) { gewaarschuwd = true; opMelding(teksten.komt, 'bartholt'); }
    const t = klok - volgende;   // hoe lang hij al bezig is
    if (t < 0) sterkte = 0;
    else if (t < r.aanloop) sterkte = t / r.aanloop;
    else if (t < r.aanloop + r.duur) sterkte = 1;
    else if (t < r.aanloop * 2 + r.duur) sterkte = 1 - (t - r.aanloop - r.duur) / r.aanloop;
    else {
      sterkte = 0;
      volgende += r.elke;
      gewaarschuwd = false;
      begonnen = false;
      opMelding(teksten.weg);
      return;
    }
    if (!begonnen && sterkte >= 0.5) { begonnen = true; opMelding(teksten.begint); }
  }

  return {
    stap,
    sterkte: () => sterkte,
    // Blind: vanaf halverwege de opkomst tot halverwege het wegtrekken.
    blind: () => sterkte >= 0.5,
    zicht: () => r.zicht,
    // Voor tests: de storm nu laten beginnen (over s seconden).
    zetVolgende(s) { volgende = klok + s; gewaarschuwd = false; begonnen = false; },
    stand: () => ({ klok, volgende, sterkte }),
    // Start over: de klok weer op nul, de eerste storm komt weer na `eerste` seconden.
    wis() { klok = 0; volgende = r.eerste; gewaarschuwd = false; begonnen = false; sterkte = 0; },
    herstel(stand) { if (stand && Number.isFinite(stand.klok)) { klok = stand.klok; volgende = stand.volgende; } },
  };
}
