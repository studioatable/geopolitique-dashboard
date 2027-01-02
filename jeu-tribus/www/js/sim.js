// Moteur de combat pur : aucune dépendance au navigateur, déterministe à graine égale.
// Le camp 0 (joueur) habite en z = +13, le camp 1 (adversaire) en z = -13.
import { RULES as R, COST, UNITS, CLASSES, BUILDINGS, BASE_UNIT, SPELLS, UNIT_BUFFS, HERO_BUFFS, GLOBAL_BUFFS, levelMult } from './data.js';

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const TICK = 1 / 20;
// Emplacements, [x, recul par rapport au Hall]. Les bâtiments forment un éventail devant le Hall, les tours gardent l'entrée du camp.
export const SLOTS = [[-3.1, 0.2], [-5, -1.1], [-3.3, -2.8], [5, -2.6]];
export const TOWERS = [[-2.3, -5.2], [3.6, -5.2]]; // de part et d'autre du chemin
const HALL_R = 1.6, MINE_X = 4.7;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Battle {
  // sides[i] = { levels:{id:n}, deck:[ids hors unités de base], heroes:[ids], spells:[ids], perks:[ids], hallLevel }
  constructor({ seed = 1, sides, duration = R.duration }) {
    this.rand = rng(seed); this.t = 0; this.duration = duration; this.over = null; this.nid = 1;
    this.units = []; this.projs = []; this.zones = []; this.events = []; this.later = [];
    this.sides = sides.map((cfg, i) => this.#side(cfg, i));
    for (const s of this.sides) this.#deal(s);
  }
  #side(cfg, i) {
    const dir = i === 0 ? 1 : -1, perks = new Set(cfg.perks || []);
    const s = { i, dir, cfg, perks, gold: R.startGold + (perks.has('or') ? 120 : 0), miners: [], buildings: [], towers: [],
      pool: [], hand: [], buffs: {}, g: { ghp: 0, gdmg: 0, gtrain: 0, gspell: 0 }, hero: null, bought: 0, nextMiner: 0,
      stats: { kills: 0, miners: 0, built: 0, spells: 0, heroes: 0, picks: 0, gold: 0 } };
    const hp = Math.round(R.hallHp * levelMult(cfg.hallLevel || 1) * (perks.has('hall') ? 1.2 : 1));
    s.hall = { id: this.nid++, kind: 'hall', side: i, x: 0, z: R.homeZ * dir, r: HALL_R, hp, maxHp: hp };
    s.mine = { x: MINE_X * dir, z: R.homeZ * dir };
    s.spells = cfg.spells.map(id => ({ id, left: SPELLS[id].cd * (perks.has('sorts') ? 0.5 : 1) }));
    for (let k = 0; k < R.startMiners + (perks.has('mineurs') ? 2 : 0); k++) this.#addMiner(s, k * 0.8);
    if (perks.has('gard')) this.#addTower(s, true);
    // La pioche de départ : 6 cartes, dont 4 bâtiments.
    for (const b of Object.keys(BUILDINGS)) s.pool.push({ key: 'b:' + b, kind: 'building', ref: b, cost: COST.building });
    s.pool.push({ key: 'miner', kind: 'miner', cost: COST.miner }, { key: 'tower', kind: 'tower', cost: COST.tower });
    return s;
  }
  level(s, id) { return s.cfg.levels?.[id] || 1; }
  emit(t, o = {}) { this.events.push({ t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }

  // ---- Cartes ----------------------------------------------------------------
  #deal(s) {
    const weight = c => c.kind === 'snack' ? 0.5 : 1, bag = s.pool.slice(); s.hand = [];
    while (s.hand.length < 3 && bag.length) {
      let total = 0; for (const c of bag) total += weight(c);
      let x = this.rand() * total, k = 0; while (k < bag.length - 1 && (x -= weight(bag[k])) > 0) k++;
      s.hand.push(bag.splice(k, 1)[0]);
    }
    while (s.hand.length < 3) s.hand.push({ key: 'snack' + s.hand.length, kind: 'snack', cost: COST.snack });
  }
  cardUsable(s, c) {
    if (c.kind === 'tower') { const up = s.towers.filter(t => t.hp > 0); return up.length < R.maxTowers || up.some(t => t.lvl < R.towerMax); }
    return true;
  }
  pick(side, idx) {
    const s = this.sides[side], c = s.hand[idx];
    if (this.over || !c || s.gold < c.cost || !this.cardUsable(s, c)) return false;
    s.gold -= c.cost; s.stats.picks++;
    s.pool = s.pool.filter(p => p !== c);
    const add = (...cards) => s.pool.push(...cards);
    if (c.kind === 'building') {
      const [x, back] = SLOTS[s.buildings.length], base = BASE_UNIT[c.ref];
      const b = { id: this.nid++, side, ref: c.ref, x: x * s.dir, z: s.hall.z + back * s.dir, build: R.buildTime, types: [base], turn: 0, prog: 0 };
      s.buildings.push(b); s.stats.built++;
      this.#unlockBuffs(s, base);
      for (const id of s.cfg.deck) if (UNITS[id].bld === c.ref) add({ key: 'u:' + id, kind: 'unit', ref: id, cost: COST.unit[UNITS[id].rarity] });
      if (s.buildings.length === 2) {
        for (const id of s.cfg.heroes) add({ key: 'h:' + id, kind: 'hero', ref: id, cost: COST.hero });
        for (const g of Object.keys(GLOBAL_BUFFS)) add({ key: 'g:' + g, kind: 'global', ref: g, cost: COST.global, n: g === 'ghall' ? 9 : 2 });
      }
    } else if (c.kind === 'unit') {
      // L'unité rejoint la rotation du bâtiment, et un premier exemplaire arrive tout de suite.
      const b = s.buildings.find(o => o.ref === UNITS[c.ref].bld); b.types.push(c.ref); this.#unlockBuffs(s, c.ref);
      this.spawn(side, c.ref, b.x, b.z - 1.2 * s.dir);
    } else if (c.kind === 'hero') {
      // Un seul héros par camp : les autres cartes de héros quittent la pioche.
      s.pool = s.pool.filter(p => p.kind !== 'hero');
      s.hero = { id: c.ref, left: R.heroFirst, unit: null };
      for (const k of Object.keys(HERO_BUFFS)) s.pool.push({ key: `f:${c.ref}:${k}`, kind: 'buff', ref: c.ref, buff: k, hero: true, cost: COST.heroBuff, n: 2 });
    } else if (c.kind === 'buff') {
      const b = (s.buffs[c.ref] ||= { dmg: 0, hp: 0, haste: 0, count: 0, skill: 0 }), def = (c.hero ? HERO_BUFFS : UNIT_BUFFS)[c.buff];
      const before = this.hpMult(s, c.ref); b[c.buff] += def.val; this.#rescale(s, c.ref, this.hpMult(s, c.ref) / before);
      if (c.n > 1) s.pool.push({ ...c, n: c.n - 1 });
    } else if (c.kind === 'global') {
      if (c.ref === 'ghall') s.hall.hp = Math.min(s.hall.maxHp, s.hall.hp + s.hall.maxHp * 0.2);
      else if (c.ref === 'ghp') { const k = (1 + 0.2 * (s.g.ghp + 1)) / (1 + 0.2 * s.g.ghp); s.g.ghp++; this.#rescale(s, null, k); }
      else s.g[c.ref]++;
      if (c.n > 1) s.pool.push({ ...c, n: c.n - 1 });
    } else if (c.kind === 'miner') {
      this.#addMiner(s, 0); s.bought++;
      if (s.miners.length < R.maxMiners) add({ key: 'miner', kind: 'miner', cost: COST.miner + COST.minerStep * s.bought });
    } else if (c.kind === 'tower') {
      this.#addTower(s, false); add({ key: 'tower', kind: 'tower', cost: COST.tower });
    } else if (c.kind === 'snack') s.hall.hp = Math.min(s.hall.maxHp, s.hall.hp + s.hall.maxHp * 0.08);
    this.emit('pick', { side, card: c }); this.#deal(s); return true;
  }
  #unlockBuffs(s, id) {
    for (const k of Object.keys(UNIT_BUFFS)) s.pool.push({ key: `f:${id}:${k}`, kind: 'buff', ref: id, buff: k, cost: COST.buff, n: k === 'count' ? 1 : 2 });
  }
  #rescale(s, type, k) { for (const u of this.units) if (u.side === s.i && u.hp > 0 && (!type || u.type === type)) { u.hp *= k; u.maxHp *= k; } }

  // ---- Statistiques ------------------------------------------------------------
  hpMult(s, id) {
    const c = UNITS[id].cls;
    return (1 + (s.buffs[id]?.hp || 0)) * (1 + 0.2 * s.g.ghp) * ((c === 'melee' && s.perks.has('melee')) || (c === 'tank' && s.perks.has('tank')) ? 1.2 : 1);
  }
  dmgOf(u) {
    const s = this.sides[u.side], d = UNITS[u.type];
    return d.dmg * levelMult(u.lvl) * (1 + (s.buffs[u.type]?.dmg || 0)) * (1 + 0.15 * s.g.gdmg) * (d.cls === 'tir' && s.perks.has('tir') ? 1.15 : 1) * (u.rage > 0 ? 1.5 : 1);
  }
  spellMult(s) { return levelMult(s.cfg.hallLevel || 1); }

  // ---- Création -----------------------------------------------------------------
  #addMiner(s, delay) {
    s.miners.push({ id: this.nid++, side: s.i, x: 1.2 * s.dir, z: s.hall.z, hp: R.minerHp, state: 'go', wait: delay, lane: (s.miners.length % 4) * 0.45 - 0.7, carry: false, freeze: 0, dead: 0 });
  }
  #towerHp(s, lvl) { return R.towerHp * this.spellMult(s) * (1 + R.towerGrow * this.t / 60) * (1 + R.towerLvl * (lvl - 1)); }
  #towerDmg(t) { return R.towerDmg * this.spellMult(this.sides[t.side]) * (1 + R.towerGrow * this.t / 60) * (1 + R.towerLvl * (t.lvl - 1)); }
  #addTower(s, instant) {
    const free = TOWERS.map((_, j) => j).filter(j => !s.towers.some(t => t.slot === j && t.hp > 0));
    if (!free.length) { // deux tours debout : la carte répare et renforce la plus faible
      const t = s.towers.filter(o => o.hp > 0 && o.lvl < R.towerMax).sort((a, b) => a.lvl - b.lvl || a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (t) { t.lvl++; t.hp = t.maxHp = this.#towerHp(s, t.lvl); this.emit('built', { side: s.i, x: t.x, z: t.z }); } return;
    }
    // La tour se pose du côté où la menace est la plus proche.
    const near = this.units.reduce((m, u) => u.side !== s.i && u.hp > 0 && (!m || u.z * s.dir > m.z * s.dir) ? u : m, null);
    const k = near ? free.sort((a, b) => Math.abs(TOWERS[a][0] - near.x) - Math.abs(TOWERS[b][0] - near.x))[0] : free[0], hp = this.#towerHp(s, 1);
    s.towers = s.towers.filter(t => t.hp > 0);
    s.towers.push({ id: this.nid++, kind: 'tower', slot: k, side: s.i, x: TOWERS[k][0], z: s.hall.z + TOWERS[k][1] * s.dir, r: 0.8, hp, maxHp: hp, cd: 0, freeze: 0, lvl: 1, build: instant ? 0 : R.towerBuild });
    s.stats.built++;
  }
  spawn(side, type, x, z, lvl) {
    const s = this.sides[side], d = UNITS[type];
    lvl ??= this.level(s, type);
    const hp = d.hp * levelMult(lvl) * this.hpMult(s, type);
    const u = { id: this.nid++, side, type, lvl, x, z, r: d.r, hp, maxHp: hp, cd: 0.3, think: this.rand() * 0.3, target: null, freeze: 0, rage: 0, slow: 0, stun: 0, hot: 0, fury: 0, spin: 0,
      skill: d.skill ? d.skillCd * 0.5 : d.summonCd ? 2 : 0, charge: !!d.charge, life: d.token || 0, face: side === 0 ? Math.PI : 0, moving: false };
    this.units.push(u); this.emit('spawn', { id: u.id, side, unit: type, x, z }); return u;
  }
  army(side) { let n = 0; for (const u of this.units) if (u.side === side && u.hp > 0) n++; return n; }

  // ---- Sorts ----------------------------------------------------------------------
  cast(side, idx, x, z) {
    const s = this.sides[side], sp = s.spells[idx];
    if (this.over || !sp || sp.left > 0 || !Number.isFinite(x) || !Number.isFinite(z)) return false;
    const d = SPELLS[sp.id];
    x = Math.max(-R.halfWidth, Math.min(R.halfWidth, x)); z = Math.max(-15, Math.min(15, z));
    sp.left = d.cd / (1 + 0.2 * s.g.gspell); s.stats.spells++;
    this.emit('cast', { side, spell: sp.id, x, z, delay: d.delay });
    this.zones.push({ side, spell: sp.id, x, z, wait: d.delay, left: d.dur || 0, r: d.r, mult: this.spellMult(s) });
    return true;
  }
  #zone(z, dt) {
    const d = SPELLS[z.spell], foe = this.sides[1 - z.side];
    if (z.wait > 0) {
      z.wait -= dt; if (z.wait > 0) return true;
      this.emit('boom', { spell: z.spell, x: z.x, z: z.z });
      if (z.spell === 'meteore') { this.#blast(z, d.dmg * z.mult, 1000); return false; }
      if (z.spell === 'gel') {
        for (const u of this.units) if (u.side !== z.side && dist(u, z) < z.r + u.r) u.freeze = d.dur;
        for (const m of foe.miners) if (dist(m, z) < z.r) m.freeze = d.dur;
        for (const t of foe.towers) if (dist(t, z) < z.r + t.r) t.freeze = d.dur;
      }
    }
    z.left -= dt;
    if (z.spell === 'pluie') this.#blast(z, d.dot * z.mult * dt, 26 * dt);
    else if (z.spell === 'rage') { for (const u of this.units) if (u.side === z.side && dist(u, z) < z.r) u.rage = Math.max(u.rage, 0.3); }
    else if (z.spell === 'calin') { for (const u of this.units) if (u.side === z.side && dist(u, z) < z.r) u.hp = Math.min(u.maxHp, u.hp + d.hot * z.mult * dt); }
    return z.left > 0;
  }
  #blast(z, dmg, minerDmg) {
    const foe = this.sides[1 - z.side];
    for (const u of this.units) if (u.side !== z.side && u.hp > 0 && dist(u, z) < z.r + u.r * 0.5) this.hurt(u, dmg, z.side);
    for (const m of foe.miners) if (!m.dead && dist(m, z) < z.r + 0.3) { m.hp -= minerDmg; if (m.hp <= 0) this.#killMiner(m, z.side); }
    for (const b of [foe.hall, ...foe.towers]) if (b.hp > 0 && dist(b, z) < z.r + b.r * 0.6) this.hurt(b, dmg, z.side);
  }
  #killMiner(m, by) { m.dead = R.minerRespawn * (1 + 0.25 * this.sides[m.side].miners.filter(o => o.dead).length); m.hp = 0; m.carry = false; this.sides[by].stats.miners++; this.emit('minerDead', { side: m.side, id: m.id, x: m.x, z: m.z }); }

  // ---- Dégâts ------------------------------------------------------------------------
  hurt(t, dmg, by) {
    if (t.hp <= 0) return;
    t.hp -= dmg;
    if (t.hp > 0) return;
    t.hp = 0;
    if (t.kind) { this.emit('ruin', { kind: t.kind, side: t.side, x: t.x, z: t.z }); return; }
    this.sides[by].stats.kills++;
    this.emit('death', { id: t.id, side: t.side, unit: t.type, x: t.x, z: t.z });
  }
  strike(u, t, dmg, ranged) { // applique classes, bouclier, siège
    const d = UNITS[u.type];
    if (t.kind) return this.hurt(t, dmg * (d.siege || 1) * R.vsBuilding, u.side);
    const td = UNITS[t.type];
    if (CLASSES[d.cls].beats === td.cls) dmg *= R.strong; else if (CLASSES[td.cls].beats === d.cls) dmg *= R.weak;
    if (ranged && td.shield) dmg *= td.shield;
    if (td.fly && d.antiair) dmg *= d.antiair;
    if (dist(t, this.sides[t.side].hall) < R.homeR) dmg *= R.home; // à domicile, on encaisse mieux
    if (d.slow) t.slow = Math.max(t.slow, d.slow);
    this.hurt(t, dmg, u.side);
  }
  canHit(d, t) { return t.kind ? true : !(UNITS[t.type].fly && d.range < 2); }

  // ---- Boucle -----------------------------------------------------------------------------
  step(dt = TICK) {
    if (this.over) return;
    this.t += dt;
    for (const s of this.sides) this.#economy(s, dt);
    for (const u of this.units) if (u.hp > 0) this.#unit(u, dt);
    this.#separate();
    for (const s of this.sides) for (const t of s.towers) if (t.hp > 0) this.#tower(t, dt);
    this.projs = this.projs.filter(p => this.#proj(p, dt));
    this.zones = this.zones.filter(z => this.#zone(z, dt));
    if (this.units.some(u => u.hp <= 0)) this.units = this.units.filter(u => u.hp > 0);
    this.#end();
  }
  #end() {
    const [a, b] = this.sides.map(s => s.hall.hp / s.hall.maxHp);
    if (a > 0 && b > 0 && this.t < this.duration) return;
    let winner;
    const eps = 0.001;
    if (Math.abs(a - b) > eps) winner = a > b ? 0 : 1;
    else { // égalité : la plus grosse armée debout l'emporte
      const p = [0, 1].map(i => this.units.reduce((n, u) => n + (u.side === i ? u.hp : 0), 0));
      winner = Math.abs(p[0] - p[1]) < 1 ? -1 : p[0] > p[1] ? 0 : 1;
    }
    this.over = { winner, ko: a <= 0 || b <= 0, hall: [a, b], t: this.t }; this.emit('over', this.over);
  }
  #economy(s, dt) {
    for (const sp of s.spells) if (sp.left > 0) sp.left = Math.max(0, sp.left - dt);
    for (const m of s.miners) {
      if (m.dead) { m.dead = Math.max(0, m.dead - dt); if (!m.dead) { m.hp = R.minerHp; m.x = 1.2 * s.dir; m.z = s.hall.z; m.state = 'go'; } continue; }
      if (m.freeze > 0) { m.freeze -= dt; continue; }
      if (m.wait > 0) { m.wait -= dt; continue; }
      const goal = m.state === 'go' ? { x: s.mine.x - 0.9 * s.dir, z: s.mine.z + m.lane } : { x: 1.55 * s.dir, z: s.hall.z + m.lane * 0.6 };
      const dx = goal.x - m.x, dz = goal.z - m.z, l = Math.hypot(dx, dz), st = R.minerSpeed * dt;
      if (l <= st) {
        m.x = goal.x; m.z = goal.z;
        if (m.state === 'go') { m.state = 'back'; m.wait = R.mineTime; m.carry = true; }
        else { m.state = 'go'; m.carry = false; s.gold += R.minerCarry; s.stats.gold += R.minerCarry; this.emit('gold', { side: s.i, x: m.x, z: m.z, n: R.minerCarry }); }
      } else { m.x += dx / l * st; m.z += dz / l * st; m.face = Math.atan2(dx, dz); }
    }
    const k = 1 + 0.2 * s.g.gtrain;
    for (const b of s.buildings) {
      if (b.build > 0) { b.build -= dt; if (b.build <= 0) this.emit('built', { side: s.i, x: b.x, z: b.z }); continue; }
      const type = b.types[b.turn % b.types.length], d = UNITS[type];
      b.prog = Math.min(1, b.prog + dt * k / d.train);
      if (b.prog >= 1 && this.army(s.i) < R.armyCap) {
        b.prog = 0; b.turn++;
        const n = d.count + (s.buffs[type]?.count || 0);
        for (let j = 0; j < n; j++) this.spawn(s.i, type, b.x + (j - (n - 1) / 2) * 0.7, b.z - 1.2 * s.dir);
      }
    }
    const h = s.hero;
    if (h && (!h.unit || h.unit.hp <= 0)) {
      if (h.unit) { h.unit = null; h.left = R.heroTrain; }
      h.left -= dt * (s.perks.has('hero') ? 1.35 : 1);
      if (h.left <= 0) { h.unit = this.spawn(s.i, h.id, 0, s.hall.z - 2.4 * s.dir); s.stats.heroes++; this.emit('hero', { side: s.i, unit: h.id }); }
    }
  }
  #tower(t, dt) {
    if (t.build > 0) { t.build -= dt; return; }
    if (t.freeze > 0) { t.freeze -= dt; return; }
    t.cd -= dt; if (t.cd > 0) return;
    let best = null, bd = R.towerRange;
    for (const u of this.units) if (u.side !== t.side && u.hp > 0) { const d = dist(u, t) - u.r; if (d < bd) { bd = d; best = u; } }
    if (!best) return;
    t.cd = R.towerCd;
    this.projs.push({ id: this.nid++, kind: 'pierre', side: t.side, x: t.x, y: 2.6, z: t.z, sy: 2.6, sx: t.x, sz: t.z, t: 0, dur: 0.3, target: best, flat: this.#towerDmg(t) });
    this.emit('shot', { kind: 'pierre', x: t.x, z: t.z });
  }
  #acquire(u, d) {
    let best = null, bs = Infinity;
    const foe = this.sides[1 - u.side];
    if (d.heal) {
      for (const a of this.units) if (a !== u && a.side === u.side && a.hp > 0 && a.hp < a.maxHp * 0.98 && dist(a, u) < 9) { const sc = a.hp / a.maxHp + dist(a, u) * 0.03; if (sc < bs) { bs = sc; best = a; } }
      return best;
    }
    if (!d.onlyBld) for (const e of this.units) if (e.side !== u.side && e.hp > 0 && this.canHit(d, e)) {
      const q = dist(e, u) - e.r; if (q < Math.max(6, d.range + 1.5) && q < bs) { bs = q; best = e; }
    }
    for (const b of foe.towers) if (b.hp > 0) { const q = dist(b, u) - b.r; if (q < (d.onlyBld ? 30 : 5) && q < bs) { bs = q; best = b; } }
    if (!best || (!d.onlyBld && dist(foe.hall, u) - foe.hall.r - d.range - u.r < Math.min(bs - u.r - d.range, 0.01))) best = foe.hall;
    return best;
  }
  #unit(u, dt) {
    const d = UNITS[u.type], s = this.sides[u.side]; u.moving = false;
    if (u.life) { u.life -= dt; if (u.life <= 0) { u.hp = 0; this.emit('poof', { x: u.x, z: u.z }); return; } }
    u.rage = Math.max(0, u.rage - dt); u.slow = Math.max(0, u.slow - dt);
    if (u.freeze > 0) { u.freeze -= dt; return; }
    if (u.stun > 0) { u.stun -= dt; return; }
    const hasteBase = (1 + (s.buffs[u.type]?.haste || 0)) * (u.rage > 0 ? 1.4 : 1) * (1 + u.fury);
    u.cd -= dt * hasteBase; u.think -= dt;
    if (u.think <= 0 || (u.target && u.target.hp <= 0)) { u.target = this.#acquire(u, d); u.think = 0.3; }
    if (d.skill || d.summonCd) this.#skill(u, d, s, dt);
    const t = u.target;
    if (u.spin > 0) { u.spin -= dt; for (const e of this.units) if (e.side !== u.side && e.hp > 0 && !UNITS[e.type].fly && dist(e, u) < 1.9 + e.r) this.strike(u, e, this.dmgOf(u) * 1.1 * dt, false); }
    if (!t) { // soigneur sans patient : suit l'armée
      const lead = this.units.reduce((m, a) => a.side === u.side && a !== u && !UNITS[a.type].heal && (!m || a.z * s.dir < m.z * s.dir) ? a : m, null);
      if (lead && dist(lead, u) > 3.5) this.#move(u, lead, d, dt); return;
    }
    const gap = dist(t, u) - t.r - u.r;
    if (gap > d.range) { this.#move(u, t, d, dt); return; }
    u.face = Math.atan2(t.x - u.x, t.z - u.z); u.charging = 0;
    if (u.cd > 0) return;
    u.cd = d.cd; this.emit('attack', { id: u.id, unit: u.type });
    let dmg = this.dmgOf(u);
    if (d.fury) u.fury = Math.min(0.8, u.fury + d.fury);
    if (d.heal) { t.hp = Math.min(t.maxHp, t.hp + dmg); this.emit('heal', { x: t.x, z: t.z, from: { x: u.x, z: u.z } }); return; }
    if (u.charge) { u.charge = false; dmg *= d.charge; this.emit('crash', { x: t.x, z: t.z }); }
    if (d.chain) {
      const pts = [{ x: u.x, z: u.z }, { x: t.x, z: t.z }]; this.strike(u, t, dmg, true);
      let last = t; const hit = new Set([t]);
      for (let k = 1; k < d.chain; k++) {
        let n = null, nd = 2.6; for (const e of this.units) if (e.side !== u.side && e.hp > 0 && !hit.has(e)) { const q = dist(e, last); if (q < nd) { nd = q; n = e; } }
        if (!n) break; hit.add(n); this.strike(u, n, dmg * 0.75 ** k, true); pts.push({ x: n.x, z: n.z }); last = n;
      }
      this.emit('bolt', { pts }); return;
    }
    if (d.whirl) {
      for (const e of this.units) if (e.side !== u.side && e.hp > 0 && !UNITS[e.type].fly && dist(e, u) < u.r + d.whirl + e.r) { this.strike(u, e, dmg, false); if (d.knock && UNITS[e.type].bld !== 'heros') { const q = dist(e, u) || 1; e.x += (e.x - u.x) / q * d.knock; e.z += (e.z - u.z) / q * d.knock; } }
      if (t.kind) this.strike(u, t, dmg, false);
      this.emit('whirl', { x: u.x, z: u.z, r: d.whirl, unit: u.type }); return;
    }
    if (d.proj) {
      const q = dist(t, u), y = d.fly ? 2.6 : 1;
      this.projs.push({ id: this.nid++, kind: d.proj, side: u.side, x: u.x, y, z: u.z, sx: u.x, sy: y, sz: u.z, t: 0, dur: Math.max(0.15, q / (d.proj === 'pasteque' ? 6 : 13)), target: t, by: u, dmg, arc: d.proj === 'pasteque' ? 3.5 : d.splash ? 1.6 : 0.5 });
      this.emit('shot', { kind: d.proj, x: u.x, z: u.z }); return;
    }
    this.strike(u, t, dmg, false); this.emit('hit', { x: (t.x + u.x) / 2, z: (t.z + u.z) / 2, id: t.id });
  }
  #skill(u, d, s, dt) {
    u.skill -= dt * (1 + (s.buffs[u.type]?.skill || 0)); if (u.skill > 0) return;
    const near = this.units.filter(e => e.side !== u.side && e.hp > 0 && dist(e, u) < 8);
    if (!near.length && !(u.target && dist(u.target, u) < 9)) return;
    const call = (type, n) => { for (let k = 0; k < n; k++) this.spawn(u.side, type, u.x + (k - (n - 1) / 2) * 0.9, u.z - 0.9 * s.dir, u.lvl); };
    const go = () => { u.skill = d.skillCd || d.summonCd; this.emit('skill', { id: u.id, unit: u.type, side: u.side, x: u.x, z: u.z }); };
    if (d.summonCd) { call(d.summon, d.summonN); go(); }
    else if (d.skill === 'spin') { if (near.some(e => dist(e, u) < 3)) { u.spin = 3; go(); } }
    else if (d.skill === 'loups') { call('louveteau', 2); go(); }
    else if (d.skill === 'releve') { call('squelette', 3); go(); }
    else if (d.skill === 'baillement') { const c = near.filter(e => dist(e, u) < 3.4); if (c.length) { for (const e of c) e.stun = Math.max(e.stun, 1.6); go(); } }
    else if (d.skill === 'essaim') { const c = near.sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 5); if (c.length) { for (const e of c) { this.strike(u, e, this.dmgOf(u) * 1.6, true); this.emit('sting', { x: e.x, z: e.z }); } go(); } }
  }
  #move(u, t, d, dt) {
    const v = d.speed * (u.slow > 0 ? 0.6 : 1) * (u.rage > 0 ? 1.3 : 1) * dt, dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1;
    u.x += dx / l * v; u.z += dz / l * v; u.face = Math.atan2(dx, dz); u.moving = true;
  }
  #separate() {
    const a = this.units, n = a.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = a[i], q = a[j]; if (!!UNITS[p.type].fly !== !!UNITS[q.type].fly) continue;
      let dx = q.x - p.x, dz = q.z - p.z; const m = (p.r + q.r) * 0.92, d2 = dx * dx + dz * dz;
      if (d2 >= m * m) continue;
      let l = Math.sqrt(d2); if (l < 1e-4) { dx = 0.01 * (i % 2 ? 1 : -1); dz = 0.007; l = 0.0122; }
      const push = (m - l) * 0.35, wp = q.r / (p.r + q.r);
      p.x -= dx / l * push * wp; p.z -= dz / l * push * wp; q.x += dx / l * push * (1 - wp); q.z += dz / l * push * (1 - wp);
    }
    for (const u of a) {
      if (!UNITS[u.type].fly) for (const s of this.sides) for (const b of [s.hall, ...s.towers]) if (b.hp > 0) {
        const dx = u.x - b.x, dz = u.z - b.z, l = Math.hypot(dx, dz) || 0.01, m = b.r + u.r;
        if (l < m) { u.x = b.x + dx / l * m; u.z = b.z + dz / l * m; if (u.side === b.side) u.x += (dx >= 0 ? 1 : -1) * 0.03; }
      }
      u.x = Math.max(-R.halfWidth, Math.min(R.halfWidth, u.x)); u.z = Math.max(-15, Math.min(15, u.z));
    }
  }
  #proj(p, dt) {
    p.t += dt; const k = Math.min(1, p.t / p.dur), t = p.target;
    if (t.hp > 0) { p.tx = t.x; p.tz = t.z; }
    p.tx ??= t.x; p.tz ??= t.z;
    p.x = p.sx + (p.tx - p.sx) * k; p.z = p.sz + (p.tz - p.sz) * k; p.y = p.sy + (0.7 - p.sy) * k + Math.sin(k * Math.PI) * (p.arc || 0.2);
    if (k < 1) return true;
    this.emit('impact', { kind: p.kind, x: p.tx, z: p.tz });
    if (p.flat) { for (const e of this.units) if (e.side !== p.side && e.hp > 0) { if (e === t) this.hurt(e, p.flat, p.side); else if (Math.hypot(e.x - p.tx, e.z - p.tz) < R.towerSplash) this.hurt(e, p.flat * 0.6, p.side); } return false; }
    const d = UNITS[p.by.type];
    if (d.splash) {
      for (const e of this.units) if (e.side !== p.side && e.hp > 0 && Math.hypot(e.x - p.tx, e.z - p.tz) < d.splash + e.r * 0.5) this.strike(p.by, e, p.dmg, true);
      if (t.kind && t.hp > 0) this.strike(p.by, t, p.dmg, true);
    } else if (t.hp > 0) this.strike(p.by, t, p.dmg, true);
    return false;
  }
}
