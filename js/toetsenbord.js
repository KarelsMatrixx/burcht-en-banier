// Eigen toetsenbord voor staande telefoons (0.207.0). Staat de telefoon rechtop, dan draait het spel
// zelf 90 graden en kan het toetsenbord van iOS niet mee: het blijft staand en bedekt het spel.
// Daarom tonen we dan een toetsenbord in het spel, dat meedraait. Liggend blijft het gewone toetsenbord.
const TEKST = /^(text|email|search|tel|url|number|password)$/;
const RIJEN = {
  abc: ['qwertyuiop', 'asdfghjkl', '^zxcvbnm<'],
  num: ['1234567890', '-_@.,!?:/', '#+=()&*<'],
};
let vak = null, voorbeeld = null, toetsen = null, actief = null, laag = 'abc', hoofd = false;

const gedraaid = () => !!(window.__scherm && window.__scherm.gedraaid);
const isTekst = (e) => e && e.tagName === 'INPUT' && TEKST.test(e.type) && !e.readOnly && !e.disabled;

function maakVak() {
  vak = document.createElement('div');
  vak.id = 'toetsenbord';
  vak.hidden = true;
  voorbeeld = document.createElement('div');
  voorbeeld.className = 'tb-voorbeeld';
  toetsen = document.createElement('div');
  toetsen.className = 'tb-toetsen';
  vak.append(voorbeeld, toetsen);
  // Een toets mag de focus van het invoerveld nooit afpakken.
  vak.addEventListener('pointerdown', (e) => e.preventDefault());
  vak.addEventListener('mousedown', (e) => e.preventDefault());
  document.body.append(vak);
}

function toets(tekst, klasse, actie) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tb-toets' + (klasse ? ' ' + klasse : '');
  b.textContent = tekst;
  b.addEventListener('click', actie);
  return b;
}

function sla(nieuw) {
  if (!actief) return;
  actief.dispatchEvent(new Event('input', { bubbles: true }));
  voorbeeld.textContent = (actief.type === 'password' ? '•'.repeat(actief.value.length) : actief.value) || actief.placeholder || '';
  voorbeeld.classList.toggle('leeg', !actief.value);
  void nieuw;
}

function typ(t) {
  if (!actief) return;
  const max = actief.maxLength > 0 ? actief.maxLength : 1e9;
  if (actief.value.length >= max) return;
  actief.value = actief.value + (hoofd ? t.toUpperCase() : t);
  if (hoofd && laag === 'abc') hoofd = false;
  sla(); teken();
}

function klaar() {
  const e = actief;
  if (!e) return;
  actief = null;
  vak.hidden = true;
  e.dispatchEvent(new Event('change', { bubbles: true }));
  e.blur();
}

function teken() {
  toetsen.replaceChildren();
  RIJEN[laag].forEach((rij) => {
    const r = document.createElement('div');
    r.className = 'tb-rij';
    for (const c of rij) {
      if (c === '^') r.append(toets('⇧', 'tb-breed' + (hoofd ? ' aan' : ''), () => { hoofd = !hoofd; teken(); }));
      else if (c === '<') r.append(toets('⌫', 'tb-breed', () => { if (actief) { actief.value = actief.value.slice(0, -1); sla(); } }));
      else r.append(toets(hoofd && laag === 'abc' ? c.toUpperCase() : c, '', () => typ(c)));
    }
    toetsen.append(r);
  });
  const onder = document.createElement('div');
  onder.className = 'tb-rij';
  onder.append(
    toets(laag === 'abc' ? '123' : 'abc', 'tb-breed', () => { laag = laag === 'abc' ? 'num' : 'abc'; teken(); }),
    toets('@', '', () => typ('@')),
    toets('space', 'tb-spatie', () => typ(' ')),
    toets('.', '', () => typ('.')),
    toets('Done', 'tb-klaar', klaar),
  );
  toetsen.append(onder);
}

function open(e) {
  if (!vak) maakVak();
  actief = e;
  hoofd = false;
  laag = (e.inputMode === 'numeric' || e.type === 'number' || e.inputMode === 'tel') ? 'num' : 'abc';
  teken(); sla();
  vak.hidden = false;
}

// Op een staande telefoon zetten we het systeemtoetsenbord uit voor tekstvelden.
function stilleer(e) {
  if (!gedraaid() || !isTekst(e) || e.dataset.tbOrigineel !== undefined) return false;
  e.dataset.tbOrigineel = e.getAttribute('inputmode') || '';
  e.setAttribute('inputmode', 'none');
  return true;
}

export function startToetsenbord() {
  document.addEventListener('pointerdown', (e) => { if (isTekst(e.target)) stilleer(e.target); }, true);
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (!isTekst(t) || !gedraaid()) return;
    if (stilleer(t)) { t.blur(); t.focus(); return; }   // opnieuw focussen: dan blijft het systeemtoetsenbord weg
    open(t);
  });
  document.addEventListener('focusout', (e) => {
    if (e.target === actief) { actief = null; if (vak) vak.hidden = true; }
  });
  window.addEventListener('resize', () => {
    if (!gedraaid() && actief) { actief = null; vak.hidden = true; }
    if (!gedraaid()) {
      document.querySelectorAll('input[data-tb-origineel]').forEach((e) => {
        const o = e.dataset.tbOrigineel;
        if (o) e.setAttribute('inputmode', o); else e.removeAttribute('inputmode');
        delete e.dataset.tbOrigineel;
      });
    }
  });
}
startToetsenbord();
