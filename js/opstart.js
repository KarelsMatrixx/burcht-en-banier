// Opstart (0.126.0, 0.130.0: elke start): bij het openen het logo van de studio (Carolus Black Games) met
// "Tap to begin" eronder; na de tik begint het intro (beelden/intro/intro.mp4: eerst 4 s waaiende mist
// rond het logo en een poort die dichtslaat, dan het verhaal) met Skip. Daarna het beginscherm van main.js.
// Gewoon script (geen module), zodat het logo meteen staat terwijl het spel op de achtergrond laadt.
(function () {
  var GEEN_TITEL = 'burcht-banier.geenTitel';
  var LOGO_TIJD = 2600; // ms dat het logo blijft staan (na te lezen)
  var START = 1.0; // s: hier begint het filmpje na de tik

  var dek = document.getElementById('opstart');
  if (!dek) return;
  // Niet bij een herstart midden in het spel (dan komt ook het beginscherm niet) en niet in tests.
  var overslaan = !!navigator.webdriver;
  try { if (window.sessionStorage.getItem(GEEN_TITEL) === '1') overslaan = true; } catch (fout) { /* geen geheugen */ }
  if (overslaan) { dek.remove(); return; }

  // Karel (0.130.0): het intro komt bij elke start, niet alleen de eerste keer.
  var gezien = false;

  var studio = document.getElementById('opstart-studio');
  var tik = document.getElementById('opstart-tik');
  var film = document.getElementById('opstart-film');
  var video = document.getElementById('opstart-video');
  var skip = document.getElementById('opstart-skip');
  var fase = 'studio';
  var klok = null;

  // Het logo pas hier laden: zo vraagt een overgeslagen opstart niets op. Ontbreekt het bestand, dan de naam in letters.
  var logo = document.getElementById('opstart-logo');
  var logoTekst = document.getElementById('opstart-studio-tekst');
  logo.onload = function () { logo.hidden = false; logoStaat(); };
  logo.onerror = function () { logoTekst.hidden = false; logoStaat(); };
  // Al eens gezien: het logo telt pas vanaf het moment dat het er echt staat, daarna het beginscherm.
  var geteld = false;
  function logoStaat() {
    if (geteld || !gezien || fase !== 'studio') return;
    geteld = true;
    klok = setTimeout(klaar, LOGO_TIJD);
  }
  logo.src = logo.getAttribute('data-src');

  dek.hidden = false;
  // Het logo vervaagt in (css).
  requestAnimationFrame(function () { studio.classList.add('aan'); });
  if (gezien) {
    // Vangnet: laadt het logo niet en komt er ook geen fout, dan na 6 s toch door.
    setTimeout(klaar, 6000);
  } else {
    // Eerste keer: logo met "Tap to begin" eronder. De tik is nodig voor het geluid (iOS).
    fase = 'tik';
    // 0.224.0: "Tap to begin" pas tonen als het geluid klaar staat (main.js koppelt het), anders is de tik te vroeg
    // en blijft de muziek bij het intro stil. Na 20 s toch, voor het geval het laden hapert.
    var wachtStart = Date.now();
    var toonTik = function () {
      if (fase !== 'tik') return;
      if (!window.__geluidGekoppeld && Date.now() - wachtStart < 20000) { klok = setTimeout(toonTik, 150); return; }
      tik.hidden = false;
      requestAnimationFrame(function () { tik.classList.add('aan'); });
    };
    klok = setTimeout(toonTik, 700);
    video.preload = 'auto';
    video.load(); // alvast laden terwijl de speler kijkt
  }

  function startFilm() {
    if (fase !== 'tik') return;
    fase = 'film';
    clearTimeout(klok);
    window.__opstartGetikt = true; // voor geluid.koppel(), mocht het nog niet klaar zijn
    tik.hidden = true;
    // Het filmpje begint met hetzelfde logo, nu met waaiende mist en een poort die dichtslaat.
    // Vanaf 1 s, want daarvoor komt het beeld uit het zwart en het stilstaande logo staat er al.
    try { video.currentTime = START; } catch (fout) { /* dan van het begin */ }
    video.muted = false;
    var p = video.play();
    if (p && p.catch) p.catch(function () {
      // Geluid geweigerd: dan zonder geluid; lukt ook dat niet, dan door naar het beginscherm.
      video.muted = true;
      var q = video.play();
      if (q && q.catch) q.catch(function () { klaar(); });
    });
    // Skip pas na een halve seconde, zodat dezelfde tik hem niet meteen raakt.
    setTimeout(function () { skip.hidden = false; }, 500);
  }
  // Het film-vak pas tonen als er beeld is; tot dan blijft het stilstaande logo staan (geen zwarte flits).
  video.addEventListener('playing', function () {
    if (fase !== 'film') return;
    film.hidden = false;
    studio.hidden = true;
  });

  function klaar() {
    if (fase === 'weg') return;
    fase = 'weg';
    clearTimeout(klok);
    try { video.pause(); } catch (fout) { /* niets */ }
    dek.classList.add('uit'); // niet 'weg': die klasse verbergt in stijl.css meteen (display: none)
    setTimeout(function () { dek.remove(); }, 700);
  }

  // Een tik op het logo slaat het logo over; een tik op "Tap to begin" start de film.
  dek.addEventListener('click', function (e) {
    if (e.target === skip) return;
    if (fase === 'studio') klaar();
    else if (fase === 'tik') startFilm();
  });
  skip.addEventListener('click', function (e) { e.stopPropagation(); klaar(); });
  video.addEventListener('ended', klaar);
  video.addEventListener('error', function () { if (fase === 'film') klaar(); });
  // Vangnet: blijft de film hangen, dan na 60 seconden toch weg.
  video.addEventListener('play', function () { setTimeout(klaar, 60000); }, { once: true });
})();
