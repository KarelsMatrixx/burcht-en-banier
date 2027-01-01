// Halflight: de volgorde van alle hoofdstukken. Wat hier niet in staat, zit niet in het verhaal (de duels).
const ORDE = ['glas', 'beurt', 'bel', 'walvis', 'nu', 'schaduw', 'rif', 'trein', 'doolhof', 'parel', 'lied', 'kraken', 'slee', 'kanon', 'lawine', 'dans', 'theater', 'koning', 'zandloper', 'gisteren', 'echo', 'seconde', 'toren', 'tijdwachter', 'straat', 'lift', 'daken', 'spiegels', 'verf', 'evenbeeld', 'naad', 'naast', 'vergeten'];
{ const alle = Object.fromEntries(CH.filter(Boolean).map(c => [c.id, c])); CH.length = 1; for (const id of ORDE) if (alle[id]) CH.push(alle[id]); window.DUELS = Object.values(alle).filter(c => c.duel); DUELS.forEach((c, i) => { c.nr = .5 + i / 10; CH[c.nr] = c; c.nodes ||= () => []; }); }
for (const id of ['glas', 'beurt', 'bel', 'nu', 'rif', 'doolhof', 'kanon']) { const c = KID(id); if (c) c.gaand = 1; }
CH.forEach(c => { if (!c) return; if (c.echt && !c.vast && !c.prog) c.gaand = 1; c.nodes ||= () => []; if (['schaduw', 'kraken', 'koning'].includes(c.id)) c.hart = 1; });
{ const S = { walvis: 320, slee: 300, parel: 3, dans: 7, kraken: 6, koning: 3, schaduw: 1 }; for (const k in S) { const c = KID(k); if (c) c.stap = S[k]; } }
