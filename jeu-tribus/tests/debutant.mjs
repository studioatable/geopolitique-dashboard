// Carrière d'un débutant simulé, depuis une partie neuve. node tests/debutant.mjs [carrières] [matchs] [graine]
// Il touche une carte au hasard toutes les 2,5 s (un bâtiment s'il en voit un), lance peu de sorts et ouvre ses coffres.
import { Battle, TICK, rng } from '../www/js/sim.js'; import { Bot } from '../www/js/ai.js'; import { Store, CARD_IDS, easyWin } from '../www/js/save.js';
const [C = 20, M = 15, G = 1] = process.argv.slice(2).map(Number), win = Array(M).fill(0), tr = Array(M).fill(0), sk = Array(M).fill(0); let dry = 0, time = 0, kept = 0;
for (let c = 0; c < C; c++) {
  const m = new Map(), s = new Store({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }), r = rng(G * 1000 + c); s.rand = r; let row = 0, worst = 0;
  for (let g = 0; g < M; g++) {
    const o = s.opponent('normal'), b = new Battle({ seed: Math.floor(r() * 1e9), sides: [s.army(), o.army] }), bot = new Bot(b, 1, o.skill, c * 97 + g); let n = 0; sk[g] += o.skill;
    while (!b.over) { bot.step(TICK); b.step(); b.drain(); if (++n % 50) continue; const me = b.sides[0], u = [0, 1, 2].filter(k => b.cardUsable(me, me.hand[k])), k = u.find(k => me.hand[k].kind === 'building') ?? u[Math.floor(r() * u.length)]; if (k !== undefined && me.gold >= me.hand[k].cost) b.pick(0, k); if (r() < 0.1) { const t = b.units.find(x => x.side); if (t) b.cast(0, Math.floor(r() * 2), t.x, t.z); } }
    const w = b.over.winner === 0; win[g] += w; time += b.t; row = w ? 0 : row + 1; worst = Math.max(worst, row); s.finish('normal', w ? 1 : b.over.winner === 1 ? 0 : -1, b.sides[0].stats, easyWin(b)); tr[g] += s.s.trophies;
    for (const k in s.s.chests) while (s.s.chests[k]) s.open(k); for (const id of CARD_IDS) while (s.owned(id) && s.upgrade(id));
  }
  dry += worst >= 3; kept += worst;
}
console.log(JSON.stringify({ C, win: win.map(x => Math.round(100 * x / C)), moyenne: Math.round(100 * win.reduce((a, b) => a + b) / C / M), trophees: tr.map(x => Math.round(x / C)), habilete: sk.map(x => +(x / C).toFixed(1)), 'trois défaites de suite %': Math.round(100 * dry / C), duree: Math.round(time / C / M) }));
