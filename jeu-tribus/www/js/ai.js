// Adversaire artificiel. Il joue avec les mêmes règles, le même or et les mêmes cartes que le joueur.
import { UNITS, SPELLS, CLASSES, RULES as R } from './data.js';
import { rng } from './sim.js';

export class Bot {
  // skill : -3 (premier match, très distrait), 0 (débutant), 1 (redoutable)
  constructor(battle, side, skill, seed = 7) { Object.assign(this, { b: battle, side, skill, rand: rng(seed), wait: 1 + (1 - skill) * 3, spellWait: 2, choice: null }); }
  step(dt) {
    if (this.b.over) return;
    this.wait -= dt; this.spellWait -= dt;
    if (this.wait <= 0) { this.#cards(); this.wait = 0.4 + (1 - this.skill) * 3.4 * this.rand(); }
    if (this.spellWait <= 0) { this.#spells(); this.spellWait = 0.5 + (1 - this.skill) * 4 * this.rand(); }
  }
  score(c) { return this.#base(c) + (this.bias?.[c.kind] || 0); }
  #base(c) {
    const b = this.b, me = b.sides[this.side], foe = b.sides[1 - this.side], t = b.t, left = b.duration - t;
    const mine = type => b.units.filter(u => u.side === this.side && u.type === type).length;
    const foes = { melee: 0, tir: 0, tank: 0 }; for (const u of b.units) if (u.side !== this.side) foes[UNITS[u.type].cls]++;
    const counter = cls => foes[CLASSES[cls].beats] * 3;
    switch (c.kind) {
      case 'building': return 100 - me.buildings.length * 6 - t * 0.12 + (c.ref === 'bagarre' && !me.buildings.length ? 12 : 0) + (left < 25 ? -90 : 0);
      case 'unit': return 52 + counter(UNITS[c.ref].cls) + b.level(me, c.ref) * 2 + (left < 30 ? -40 : 0);
      case 'hero': return t > 60 ? 75 : 30;
      case 'buff': return c.buff === 'count' ? 62 : (c.hero ? 50 : 32 + Math.min(8, mine(c.ref)) * 6);
      case 'global': return c.ref === 'ghall' ? (me.hall.hp / me.hall.maxHp < 0.55 ? 88 : 2) : 40 + b.army(this.side) * 1.2;
      case 'miner': return (left > 120 && me.buildings.length ? 58 : 5) - me.bought * 9 - foe.stats.miners * 2;
      case 'tower': { const close = b.units.filter(u => u.side !== this.side && Math.hypot(u.x - me.hall.x, u.z - me.hall.z) < 11).length, up = me.towers.filter(o => o.hp > 0).length; return 22 + Math.min(6, close) * 9 + (b.army(this.side) < b.army(1 - this.side) - 4 ? 20 : 0) - up * 10; }
      default: return me.hall.hp / me.hall.maxHp < 0.7 ? 35 : 3;
    }
  }
  #cards() {
    const s = this.b.sides[this.side];
    if (!this.choice || !s.hand.includes(this.choice)) {
      const r = s.hand.filter(c => this.b.cardUsable(s, c)).map(c => [this.score(c) + this.rand() * (1 - this.skill) * 90, c]).sort((x, y) => y[0] - x[0]);
      this.choice = r[0]?.[1] || null;
    }
    const i = s.hand.indexOf(this.choice);
    if (i >= 0 && s.gold >= this.choice.cost && this.b.pick(this.side, i)) this.choice = null;
  }
  #cluster(list, r, w = () => 1) {
    let best = null, n = 0;
    for (const a of list) { let k = 0, x = 0, z = 0, c = 0; for (const o of list) if (Math.hypot(a.x - o.x, a.z - o.z) < r) { k += w(o); x += o.x; z += o.z; c++; } if (k > n) { n = k; best = { x: x / c, z: z / c, n: k }; } }
    return best;
  }
  #spells() {
    const b = this.b, me = b.sides[this.side], foe = b.sides[1 - this.side], left = b.duration - b.t;
    const foes = b.units.filter(u => u.side !== this.side), own = b.units.filter(u => u.side === this.side && u.target && Math.hypot(u.target.x - u.x, u.target.z - u.z) < 7);
    const miners = foe.miners.filter(m => !m.dead), err = (1 - this.skill) * 1.6, j = () => (this.rand() - 0.5) * 2 * err;
    me.spells.forEach((sp, i) => {
      if (sp.left > 0) return;
      const d = SPELLS[sp.id]; let at = null;
      if (sp.id === 'meteore' || sp.id === 'pluie') {
        const m = this.#cluster(miners, d.r), u = this.#cluster(foes, d.r, o => UNITS[o.type].cls === 'tir' ? 1.6 : 0.8);
        const late = left < 20, weak = foe.hall.hp / foe.hall.maxHp < 0.25;
        if (weak) at = foe.hall; else if (!late && this.rand() < 0.35 + this.skill * 0.5 && m && m.n >= Math.min(2, miners.length)) at = m; else if (u && u.n >= 2.4) at = u;
      } else if (sp.id === 'gel') { const u = this.#cluster(foes, d.r); if (u && u.n >= 3) at = u; }
      else if (sp.id === 'rage') { const u = this.#cluster(own, d.r); if (u && u.n >= 3) at = u; }
      else if (sp.id === 'calin') { const u = this.#cluster(own.filter(o => o.hp < o.maxHp * 0.7), d.r); if (u && u.n >= 2) at = u; }
      if (at) b.cast(this.side, i, at.x + j(), at.z + j());
    });
  }
}
