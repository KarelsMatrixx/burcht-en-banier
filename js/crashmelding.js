// CRASHMELDING (0.227.0): vangt onverwachte fouten op en toont een scherm met uitleg,
// technische gegevens en een knop om de melding door te sturen (deelmenu van het toestel,
// anders kopieren). Klassiek script (geen module) in de head van index.html, zodat het ook
// werkt als een module van het spel zelf niet laadt.
//
// Wat telt als crash: een echte fout in onze eigen code of een niet afgevangen belofte.
// Genegeerd (wel in het logje onderaan de melding): ResizeObserver-meldingen, fouten uit
// extensies of andere sites, netwerkfouten, geluid dat niet mag starten, bestanden die
// niet laden bij het intro-logo. Een zelfde fout verschijnt maar een keer, en na
// "Verder spelen" hoogstens drie schermen per bezoek.
// Geen persoonsgegevens: geen naam, mail, kamercode of opslag; wel versie, plek, modus, toestel.
(function () {
  'use strict';
  var MAX_SCHERMEN = 3;
  var gezien = {};          // zelfde fout niet twee keer tonen
  var aantalGetoond = 0;
  var genegeerd = [];       // laatste genegeerde fouten, voor in de melding
  var open = false;
  var huidige = null;

  function kort(t, n) { t = String(t == null ? '' : t); return t.length > n ? t.slice(0, n) + '...' : t; }
  // Query-strings en kamercodes uit adressen halen.
  function schoon(t) { return String(t || '').replace(/\?[^\s)'"]*/g, '').replace(/#[^\s)'"]*/g, ''); }
  function bestand(url) { return String(url || '').split('?')[0].split('/').pop(); }

  function eigenBron(url) {
    if (!url) return false;
    try { return new URL(url, location.href).origin === location.origin; } catch (e) { return false; }
  }

  var RUIS = /ResizeObserver loop|^Script error\.?$|NetworkError|Failed to fetch|Load failed|network error|AbortError|NotAllowedError|The play\(\) request|play\(\) failed|The operation was aborted|Importing a module script failed.*(supabase|esm\.sh)|WebSocket/i;

  function wegschrijven(soort, tekst) {
    genegeerd.push(new Date().toISOString().slice(11, 19) + ' ' + soort + ': ' + kort(tekst, 160));
    if (genegeerd.length > 5) genegeerd.shift();
  }

  function versie() {
    try { return window.spel && window.spel.CONFIG && window.spel.CONFIG.versie; } catch (e) { /* niet geladen */ }
    return null;
  }

  function spelStand() {
    var r = [];
    try {
      var s = window.spel;
      if (!s) { r.push('spel: nog niet gestart'); return r; }
      var m = s.modus || {};
      var d = [];
      ['soort', 'missie', 'slagveld', 'profiel', 'tegenstander'].forEach(function (k) { if (m[k] != null) d.push(k + '=' + m[k]); });
      ['endless', 'samen', 'duel'].forEach(function (k) { if (m[k]) d.push(k); });
      if (m.online) d.push('online=' + (m.online.rol || 'ja'));
      r.push('modus: ' + (d.join(', ') || 'onbekend'));
      try { r.push('spelstap: ' + s.strijd.stapNr()); } catch (e) { /* geen strijd */ }
    } catch (e) { r.push('spel: onleesbaar'); }
    return r;
  }

  function maakTekst(f) {
    var nu = new Date();
    var v = versie();
    var regels = [
      'MELDING ALDERVALE (Burcht en Banier)',
      'spelversie: ' + (v || window.__versieHint || 'onbekend'),
      'tijd: ' + nu.toISOString() + ' (lokaal ' + nu.toString().replace(/\s*\(.*\)$/, '') + ')',
      'fout: ' + kort(f.bericht, 400),
      'plek: ' + f.plek
    ];
    if (f.stack) regels.push('stack:\n' + kort(schoon(f.stack), 1200));
    regels = regels.concat(spelStand());
    var vensterMaat = window.innerWidth + 'x' + window.innerHeight;
    var schermMaat = (window.screen ? window.screen.width + 'x' + window.screen.height : '?');
    regels.push('toestel: ' + navigator.userAgent);
    regels.push('venster: ' + vensterMaat + ', scherm: ' + schermMaat + ', pixelratio: ' + (window.devicePixelRatio || 1));
    regels.push('online: ' + (navigator.onLine ? 'ja' : 'nee') + ', taal: ' + (navigator.language || '?'));
    try { regels.push('app: ' + ((window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)) ? 'ja (beginscherm)' : 'nee (browser)')); } catch (e) { /* niet erg */ }
    if (f.aantal > 1) regels.push('zelfde fout: ' + f.aantal + ' keer');
    if (genegeerd.length) regels.push('eerder genegeerd:\n  ' + genegeerd.join('\n  '));
    return regels.join('\n');
  }

  function el(tag, attrs, tekst) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (tekst != null) e.textContent = tekst;
    return e;
  }

  function kopieer(tekst) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(tekst);
    }
    return new Promise(function (ok, mis) {
      try {
        var ta = el('textarea'); ta.value = tekst; ta.style.cssText = 'position:fixed;left:-999px;top:0';
        document.body.appendChild(ta); ta.select();
        var gelukt = document.execCommand('copy'); ta.remove();
        gelukt ? ok() : mis(new Error('kopieren mislukt'));
      } catch (e) { mis(e); }
    });
  }

  function stuurDoor(tekst, status, knopTekst) {
    var data = { title: 'Melding Aldervale', text: tekst };
    var klaar = function (m) { status.textContent = m; };
    if (navigator.share) {
      navigator.share(data).then(function () { klaar('Bedankt, de melding is gedeeld.'); }, function (e) {
        if (e && e.name === 'AbortError') { klaar('Delen geannuleerd. Je kunt het opnieuw proberen of de tekst kopieren.'); return; }
        kopieer(tekst).then(function () { klaar('Delen lukte niet; de tekst is gekopieerd. Plak hem in een bericht aan Karel.'); },
          function () { klaar('Delen en kopieren lukten niet. Maak een schermafbeelding en stuur die naar Karel.'); });
      });
    } else {
      kopieer(tekst).then(function () { klaar('De tekst is gekopieerd. Plak hem in een bericht aan Karel.'); },
        function () { klaar('Kopieren lukte niet. Maak een schermafbeelding en stuur die naar Karel.'); });
    }
  }

  function sluit() {
    var d = document.getElementById('crash');
    if (d) d.remove();
    open = false;
  }

  function toonScherm(f) {
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { toonScherm(f); }); return; }
    var oud = document.getElementById('crash');
    if (oud) oud.remove();
    var tekst = maakTekst(f);
    var doos = el('div', { id: 'crash', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'crash-titel' });
    var kaart = el('div', { id: 'crash-kaart' });
    kaart.appendChild(el('h2', { id: 'crash-titel' }, 'Er ging iets mis in het spel'));
    kaart.appendChild(el('p', { id: 'crash-uitleg' }, 'Het spel is op een onverwachte fout gestopt of loopt vast. Wil je helpen? Stuur de melding door naar Karel, dan kan hij de fout vinden en herstellen. Er staan geen persoonsgegevens in.'));
    var pre = el('pre', { id: 'crash-tekst' }, tekst);
    kaart.appendChild(pre);
    var status = el('p', { id: 'crash-status', 'aria-live': 'polite' }, '');
    var rij = el('div', { id: 'crash-knoppen' });
    var b1 = el('button', { type: 'button', id: 'crash-stuur' }, 'Stuur melding door');
    var b2 = el('button', { type: 'button', id: 'crash-herstart' }, 'Herstart het spel');
    var b3 = el('button', { type: 'button', id: 'crash-verder' }, 'Verder spelen');
    b1.addEventListener('click', function () { stuurDoor(maakTekst(huidige), status); });
    b2.addEventListener('click', function () { window.location.reload(); });
    b3.addEventListener('click', sluit);
    rij.appendChild(b1); rij.appendChild(b2); rij.appendChild(b3);
    kaart.appendChild(rij);
    kaart.appendChild(status);
    doos.appendChild(kaart);
    document.body.appendChild(doos);
    open = true;
    aantalGetoond++;
  }

  function verwerk(bericht, plek, stack, soort) {
    var tekst = String(bericht || '');
    var sleutel = tekst + '|' + plek;
    if (RUIS.test(tekst)) { wegschrijven(soort, tekst); return; }
    if (gezien[sleutel]) {
      gezien[sleutel].aantal++;
      if (open && huidige === gezien[sleutel]) { var p = document.getElementById('crash-tekst'); if (p) p.textContent = maakTekst(huidige); }
      return;
    }
    var f = { bericht: tekst, plek: plek, stack: stack, aantal: 1 };
    gezien[sleutel] = f;
    if (open) { wegschrijven('tweede fout', tekst); return; }
    if (aantalGetoond >= MAX_SCHERMEN) { wegschrijven('niet getoond', tekst); return; }
    huidige = f;
    toonScherm(f);
  }

  window.addEventListener('error', function (e) {
    try {
      if (e.message) {
        // Alleen eigen code: fouten uit extensies of andere sites zijn niet van ons.
        if (e.filename && !eigenBron(e.filename)) { wegschrijven('vreemde bron', e.message); return; }
        verwerk(e.message, (bestand(e.filename) || 'onbekend') + ':' + e.lineno + ':' + e.colno, e.error && e.error.stack, 'error');
      } else if (e.target && e.target.id === 'opstart-logo') {
        // Ontbreekt het logo van de studio, dan toont js/opstart.js de naam in letters.
      } else if (e.target && e.target.tagName === 'SCRIPT' && eigenBron(e.target.src)) {
        verwerk('Bestand niet geladen: ' + bestand(e.target.src), 'script', null, 'laden');
      } else if (e.target && (e.target.src || e.target.href)) {
        wegschrijven('laden', bestand(e.target.src || e.target.href));
      }
    } catch (x) { /* de melding mag zelf nooit crashen */ }
  }, true);

  window.addEventListener('unhandledrejection', function (e) {
    try {
      var r = e.reason;
      var tekst = (r && (r.message || r.name)) || String(r);
      var stack = r && r.stack;
      verwerk('Belofte niet afgevangen: ' + tekst, stack ? bestand((stack.match(/(https?:[^\s)]+)/) || [])[1]) : 'onbekend', stack, 'belofte');
    } catch (x) { /* niet erg */ }
  });

  // Voor tests en voor het spel zelf: een eigen fout melden.
  window.crashMelding = { meld: function (e) { verwerk((e && e.message) || String(e), 'gemeld', e && e.stack, 'gemeld'); }, sluit: sluit };
})();
