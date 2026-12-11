// INSTELLINGEN: alle getallen op één plek.
// Een getal hier aanpassen verandert het spel, zonder dat je in de rest
// van de code hoeft te zijn.

export const CONFIG = {
  versie: '0.208.0',
  stap: 46,
  verhaalbeeldSeconden: 10,   // zo lang staat het verhaalbeeld voor een level in beeld, daarna komt de knop "Continue to level"

  // Het speelveld. Hetzelfde zaad geeft altijd dezelfde kaart.
  kaart: { breedte: 64, hoogte: 64, zaad: 20261110 },

  // Maat van één ruitvormige tegel in pixels (verhouding 2:1).
  tegel: { breedte: 64, hoogte: 32 },

  // Hoe ver je mag uitzoomen en inzoomen, en waar je begint.
  camera: { zoomMin: 0.45, zoomMax: 2.5, zoomStart: 1.2 },

  beeld: {
    maxPixelRatio: 2,        // lager = sneller, hoger = scherper
    achtergrond: '#14130f',
    sfeer: true,             // schaduwen in de vorm van het plaatje, wind, rook, water, wolken, vogels
    nabewerking: 'uit',      // 'uit', 'laag' of 'hoog': kleurgrading, gloed, scherptediepte
    pixelArt: false,         // true = harde pixels, voor pixel art sprites
  },

  invoer: {
    tikDrempel: 10,          // verder bewegen dan dit aantal pixels telt als slepen
    tikTijd: 400,            // langer vasthouden dan dit (ms) telt niet als tik
    dubbelTijd: 380,         // twee tikken binnen deze tijd (ms) zijn een dubbeltik
    dubbelAfstand: 28,       // en binnen deze afstand (pixels)
  },

  // Hoe vaak per seconde het spel rekent. Tekenen gaat vaker en vloeit
  // tussen de rekenstappen door.
  spel: { stappenPerSeconde: 10 },
  // Online spelen (js/netwerk.js): Supabase-project 'aldervale'. De publishable key is bedoeld voor in de app; er staat niets achter
  // wat een bezoeker kan lezen of wijzigen, het project gebruikt alleen Realtime Broadcast.
  // 0.207.0: accounts (js/account.js). mailcode: inloggen met een code per mail. Pas aanzetten als er eigen SMTP
  // in Supabase staat: de ingebouwde mail van Supabase stuurt alleen naar leden van het Supabase-team.
  account: { mailcode: false },
  online: { url: 'https://knafqdpauvxssnzjyrst.supabase.co', sleutel: 'sb_publishable_iYlT37ZBCanXPBV5rDhQRg_gN_xEzEy', vertraging: 3, hashElke: 100 },
  // Helden (0.127.0): een gesneuvelde held komt na zoveel seconden terug bij de heldenzaal (of de burcht).
  // Herstel (0.137.2): per seconde dit deel van zijn leven terug; in een gevecht minder. Rust = rustNa
  // seconden geen klap gehad. Zo is een held die uit het gevecht stapt na ongeveer 40 s weer heel.
  held: { terugNa: 180, herstel: 0.025, herstelInGevecht: 0.006, rustNa: 5 },

  // Bouwen: hoe lang één stuk muur in één keer mag zijn (in tegels).
  bouw: { langsteLijn: 40 },

  // De prestatietest van stap 2 en de wachters op de muur.
  proef: {
    aantallen: [0, 150, 300, 600],   // de knop "Figuren" loopt deze rij af; de eerste is het begin
    aantalMeting: 150,               // met minstens zoveel figuren wordt er gemeten
    snelheid: 2.2,                   // tegels per seconde
    snelheidWachter: 0.7,            // wachters op de muur lopen rustig
    routesPerStap: 8,                // hooguit zoveel routes zoeken per rekenstap
  },
};
