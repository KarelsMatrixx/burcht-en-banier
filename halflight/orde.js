// Halflight: de volgorde van het verhaal. Wat bij BONUS staat is los te spelen als zijverhaal.
const ORDE2 = ['glas', 'beurt', 'bel', 'walvis', 'nu', 'schaduw', 'rif', 'trein', 'doolhof', 'parel', 'lied', 'kraken', 'slee', 'kanon', 'lawine', 'dans', 'theater', 'koning', 'zandloper', 'gisteren', 'echo', 'seconde', 'toren', 'tijdwachter', 'straat', 'lift', 'daken', 'spiegels', 'verf', 'evenbeeld', 'naad', 'naast', 'vergeten'];
const BONUS = ['bel', 'parel', 'dans', 'zandloper', 'echo', 'lift', 'spiegels'], ORDE = ORDE2.filter(id => !BONUS.includes(id));
const ALLE = Object.fromEntries(CH.filter(Boolean).map(c => [c.id, c]));
CH.length = 1; for (const id of ORDE) if (ALLE[id]) CH.push(ALLE[id]); const DUELS = Object.values(ALLE).filter(c => c.duel); DUELS.forEach((c, i) => { c.nr = .5 + i / 10; CH[c.nr] = c; c.nodes ||= () => []; });
const EXTRA = BONUS.map((id, i) => { const c = ALLE[id]; c.bonus = 1; c.nr = .81 + i / 100; return CH[c.nr] = c; });
for (const id of ['glas', 'beurt', 'bel', 'nu', 'rif', 'doolhof', 'kanon']) ALLE[id].gaand = 1;
[...CH, ...EXTRA].forEach(c => { if (!c) return; if (c.echt && !c.vast && !c.prog) c.gaand = 1; c.nodes ||= () => []; if (['schaduw', 'kraken', 'koning'].includes(c.id)) c.hart = 1; });
{ const S = { walvis: 320, slee: 300, parel: 3, dans: 7, kraken: 6, koning: 3, schaduw: 1 }; for (const k in S) ALLE[k].stap = S[k]; }
