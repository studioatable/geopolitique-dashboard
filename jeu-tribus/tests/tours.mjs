// Une tour vaut-elle son prix, tôt comme tard ? node tests/tours.mjs [matchs] [seconde] [dossier js]
// Même match, même graine : au moment T, le camp 0 reçoit soit une tour, soit les 100 pièces d'or.
import path from 'path'; import { pathToFileURL } from 'url';
const [N = 60, T = 20, dir = new URL('../www/js', import.meta.url).pathname] = process.argv.slice(2), load = f => import(pathToFileURL(path.resolve(dir, f)));
const { Battle, TICK } = await load('sim.js'), { Bot } = await load('ai.js'), { TROOPS, HEROES, UNITS, BASE_UNIT } = await load('data.js');
const base = new Set(Object.values(BASE_UNIT)), pick = i => Object.keys(BASE_UNIT).flatMap(b => TROOPS.filter(u => UNITS[u].bld === b && !base.has(u)).slice(i % 2, i % 2 + 2)), cfg = i => ({ levels: {}, deck: pick(i), heroes: [HEROES[i % 5]], spells: ['meteore', 'rage'], hallLevel: 1, perks: [] });
const res = { tour: [0, 0, 0], or: [0, 0, 0] };
for (let i = 0; i < +N; i++) for (const mode of ['tour', 'or']) {
  const b = new Battle({ seed: i * 31 + 5, sides: [cfg(i), cfg(i + 1)] }), bots = [new Bot(b, 0, 0.8, i), new Bot(b, 1, 0.8, i + 999)]; let given = false, kills = 0;
  while (!b.over) { bots.forEach(x => x.step(TICK)); b.step(); b.drain(); if (!given && b.t >= +T) { given = true; const s = b.sides[0]; s.gold += 100; if (mode === 'tour') { const h = s.hand; s.hand = [{ key: 'tower', kind: 'tower', cost: 100 }]; const ok = b.pick(0, 0); if (!ok) kills--; s.hand = h; } } }
  const r = res[mode]; r[0] += b.over.winner === 0; r[1] += b.over.hall[0] - b.over.hall[1]; r[2]++;
}
console.log(`posée à ${T} s : victoires avec la tour ${Math.round(100 * res.tour[0] / N)} %, avec l'or ${Math.round(100 * res.or[0] / N)} %, écart de Hall ${((res.tour[1] - res.or[1]) / N * 100).toFixed(0)} points`);
