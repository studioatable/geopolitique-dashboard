// Statistiques d'équilibrage : node tests/balance.mjs
import { Battle, TICK } from '../www/js/sim.js';
import { Bot } from '../www/js/ai.js';
import { TROOPS, HEROES, SPELLS, UNITS, BASE_UNIT, RULES } from '../www/js/data.js';
const base = new Set(Object.values(BASE_UNIT));
const pickDeck = (r) => { const d = []; for (const b of Object.keys(BASE_UNIT)) { const o = TROOPS.filter(u => UNITS[u].bld === b && !base.has(u)).sort(() => r() - 0.5); d.push(o[0], o[1]); } return d; };
export function play(seed, a, b, sa = 1, sb = 1) {
  const bt = new Battle({ seed, sides: [a, b] }), bots = [new Bot(bt, 0, sa, seed + 1), new Bot(bt, 1, sb, seed + 2)];
  let peak = 0; while (!bt.over) { bots.forEach(x => x.step(TICK)); bt.step(); bt.drain(); peak = Math.max(peak, bt.units.length); } bt.peak = peak; return bt;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const N = +process.argv[2] || 300, sc = {}, add = (k, w) => { (sc[k] ||= [0, 0])[0] += w; sc[k][1]++; };
  let ko = 0, T = 0, picks = 0, peak = 0, w0 = 0; const t0 = Date.now(), hist = {};
  for (let i = 0; i < N; i++) {
    const r = () => Math.random(), mk = () => ({ levels: {}, deck: pickDeck(r), heroes: HEROES.slice().sort(() => r() - 0.5).slice(0, 2), spells: Object.keys(SPELLS).sort(() => r() - 0.5).slice(0, 2), hallLevel: 1 });
    const A = mk(), B = mk(), g = play(i * 7 + 1, A, B), w = g.over.winner;
    ko += g.over.ko; T += g.t; peak = Math.max(peak, g.peak); w0 += w === 0; const h = Math.floor(g.t / 60); hist[h] = (hist[h] || 0) + 1;
    [A, B].forEach((c, s) => { const S = g.sides[s], win = w === s ? 1 : 0; picks += S.stats.picks; for (const b of S.buildings) { add('bat ' + b.ref, win); b.types.slice(1).forEach(u => add(u, win)); } if (S.hero) add('H ' + S.hero.id, win); c.spells.forEach(x => add('S ' + x, win)); });
  }
  console.log({ ko: ko / N, duree: T / N, picks: picks / N / 2, peak, camp0: w0 / N, ms: (Date.now() - t0) / N, hist });
  console.log(Object.entries(sc).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k.padEnd(16)} ${(100 * w / n).toFixed(0)}%  n=${n}`).join('\n'));
  let up = 0, lv = 0; for (let i = 0; i < 100; i++) { const c = () => ({ levels: {}, deck: pickDeck(Math.random), heroes: HEROES.slice(0, 2), spells: ['meteore', 'rage'], hallLevel: 1 }); up += play(i, c(), c(), 1, 0.3).over.winner === 0; const L = Object.fromEntries(Object.keys(UNITS).map(u => [u, 3])); lv += play(i + 500, { ...c(), levels: L, hallLevel: 3 }, c()).over.winner === 0; }
  console.log({ 'fort contre faible (habileté)': up, 'niveau 3 contre 1': lv });
}
