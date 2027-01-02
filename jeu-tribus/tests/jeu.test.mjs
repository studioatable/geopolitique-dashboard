import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { powers, advice, dominant, fearOf } from '../www/js/infos.js'; import { LEARN, START_FORM, MIN_FORM, easyWin } from '../www/js/save.js';
import { SLOTS, TOWERS } from '../www/js/sim.js';
import { Battle, TICK } from '../www/js/sim.js'; import { Bot } from '../www/js/ai.js'; import { Store, sanitize, cleanName, CARD_IDS } from '../www/js/save.js';
import { RULES as R, UNITS, ARENAS, UNIT_BUFFS, SPELLS, HEROES, TROOPS } from '../www/js/data.js';
const cfg = o => ({ levels: {}, deck: ['poele', 'mamie', 'sarbacane', 'piment', 'tortue', 'ptero', 'tisane', 'pasteque'], heroes: ['barbak', 'oracle'], spells: ['meteore', 'gel'], hallLevel: 1, ...o });
const mk = (o = {}, p = {}) => new Battle({ seed: 3, sides: [cfg(o), cfg(o)], ...p });
const run = (b, s) => { for (let t = 0; t < s && !b.over; t += TICK) b.step(); };
const give = (b, key) => { const s = b.sides[0]; s.gold = 1e4; s.hand[0] = s.pool.find(c => c.key === key); assert.ok(s.hand[0], key + ' absent de la pioche'); assert.ok(b.pick(0, 0)); };
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };

test('pioche de départ : 6 cartes dont 4 bâtiments, 3 proposées', () => { const s = mk().sides[0]; assert.equal(s.pool.length, 6); assert.equal(s.pool.filter(c => c.kind === 'building').length, 4); assert.equal(s.hand.length, 3); });
test('un bâtiment ajoute ses unités et les bonus de son unité de base', () => { const b = mk(); give(b, 'b:bagarre'); const k = b.sides[0].pool.map(c => c.key); assert.ok(k.includes('u:poele') && k.includes('u:mamie') && k.includes('f:cogneur:dmg')); assert.ok(!k.includes('f:poele:dmg')); give(b, 'u:poele'); assert.ok(b.sides[0].pool.some(c => c.key === 'f:poele:dmg')); });
test('pas assez d’or : carte refusée', () => { const b = mk(); b.sides[0].gold = 0; assert.equal(b.pick(0, 0), false); });
test('les mineurs rapportent de l’or', () => { const b = mk(); const g = b.sides[0].gold; run(b, 20); assert.ok(b.sides[0].gold > g + 60); });
test('météore : indisponible avant 30 s, écrase les mineurs groupés', () => { const b = mk(); assert.equal(b.cast(0, 0, 0, 0), false); run(b, 30.1); const m = b.sides[1].miners; m.forEach(x => { x.x = -3; x.z = -13; }); assert.ok(b.cast(0, 0, -3, -13)); run(b, 1.1); assert.equal(m.filter(x => x.dead).length, 3); assert.equal(b.sides[0].stats.miners, 3); assert.equal(b.cast(0, 0, 0, 0), false); });
test('le héros arrive, et met 30 s à revenir', () => { const b = mk(); give(b, 'b:bagarre'); give(b, 'b:tir'); give(b, 'h:barbak'); run(b, R.heroFirst + 0.5); const h = b.units.find(u => u.type === 'barbak'); assert.ok(h); assert.ok(!b.sides[0].pool.some(c => c.kind === 'hero')); h.hp = 0; run(b, 29); assert.ok(!b.units.some(u => u.type === 'barbak')); run(b, 1.5); assert.ok(b.units.some(u => u.type === 'barbak')); });
test('pierre-feuille-ciseaux : bonus et malus', () => { const b = mk(); const hit = (x, y) => { const a = b.spawn(0, x, 0, 0, 1), t = b.spawn(1, y, 0, 0, 1); const h = t.hp; b.strike(a, t, 100, false); return Math.round(h - t.hp); }; assert.equal(hit('caillou', 'cogneur'), 145); assert.equal(hit('cogneur', 'caillou'), 75); assert.equal(hit('cogneur', 'cochon'), 145); assert.equal(hit('cochon', 'caillou'), 145); });
test('la mêlée ne touche pas les volants', () => { const b = mk(); assert.equal(b.canHit(UNITS.cogneur, { type: 'ptero' }), false); assert.equal(b.canHit(UNITS.caillou, { type: 'ptero' }), true); });
test('chaque bonus fait exactement l’effet annoncé', () => {
  const b = mk(); give(b, 'b:bagarre'); const u = b.spawn(0, 'cogneur', 0, 5, 1), d0 = b.dmgOf(u), h0 = u.maxHp;
  give(b, 'f:cogneur:dmg'); assert.ok(Math.abs(b.dmgOf(u) / d0 - 1.6) < 1e-9); give(b, 'f:cogneur:hp'); assert.ok(Math.abs(u.maxHp / h0 - 1.5) < 1e-9);
  give(b, 'f:cogneur:count'); b.sides[0].buildings[0].build = 0; b.sides[0].buildings[0].prog = 0.999; const n = b.army(0); run(b, 0.1); assert.equal(b.army(0) - n, 2); assert.match(UNIT_BUFFS.dmg.text, /60/);
});
test('gel : la troupe ne bouge plus', () => { const b = mk(); run(b, 36); const u = b.spawn(1, 'cogneur', 0, 0, 1); b.cast(0, 1, 0, 0); run(b, 0.5); const z = u.z; run(b, 2); assert.equal(u.z, z); });
test('fin au temps : le Hall le moins abîmé gagne', () => { const b = mk({}, { duration: 2 }); b.sides[1].hall.hp -= 500; run(b, 5); assert.equal(b.over.winner, 0); assert.equal(b.over.ko, false); });
test('sort hors limites ou NaN', () => { const b = mk(); run(b, 31); assert.equal(b.cast(0, 0, NaN, 0), false); assert.equal(b.cast(0, 7, 0, 0), false); assert.ok(b.cast(0, 0, 999, -999)); assert.ok(Math.abs(b.zones[0].x) <= 6); });
test('60 matchs complets : aucun NaN, toujours une fin, plafond d’armée tenu', () => {
  for (let i = 0; i < 60; i++) { const c = () => cfg({ deck: TROOPS.filter((_, k) => (k + i) % 2), heroes: [HEROES[i % 5]], spells: [Object.keys(SPELLS)[i % 5], 'meteore'] }); const b = new Battle({ seed: i, sides: [c(), c()] }), bots = [new Bot(b, 0, (i % 4) / 3, i), new Bot(b, 1, 1, i + 1)];
    while (!b.over) { bots.forEach(x => x.step(TICK)); b.step(); b.drain(); assert.ok(b.units.length < 110); for (const u of b.units) assert.ok(Number.isFinite(u.x + u.z + u.hp)); } assert.ok(b.t <= 300.1); } });
test('même graine, même match', () => { const f = () => { const b = mk(), x = [new Bot(b, 0, 0.5, 1), new Bot(b, 1, 0.5, 2)]; while (!b.over) { x.forEach(y => y.step(TICK)); b.step(); b.drain(); } return JSON.stringify(b.over); }; assert.equal(f(), f()); });

test('sauvegarde : données hostiles neutralisées', () => {
  for (const bad of [null, 1, 'x', [], { coins: 'NaN', trophies: -5, cards: { __proto__: { lvl: 9 }, cogneur: { lvl: 999, n: -3 }, pirate: { lvl: 3 } }, deck: ['<img>', 'cogneur', 'mammouth', 5], heroes: ['toString'], spells: [{}], opt: { speed: 1e9 }, quest: { list: [{ id: 'constructor' }] }, league: { tier: 1e9 } }]) {
    const s = sanitize(bad); assert.equal(s.deck.length, 8); assert.ok(s.heroes.length >= 1 && s.spells.length === 2); assert.ok(s.coins >= 0 && s.trophies >= 0); if (s.cards.cogneur) assert.ok(s.cards.cogneur.lvl <= 15 && s.cards.cogneur.n === 0); assert.ok(!('pirate' in s.cards)); assert.ok(s.opt.speed <= 2); assert.equal(s.quest.list.length, 0); assert.ok(s.league.tier <= 5); }
  assert.equal(cleanName('<script>alert(1)</script>'), 'scriptalert1sc'); assert.equal({}.lvl, undefined);
});
test('export puis import identiques, code abîmé refusé', () => { const a = new Store(mem()); a.s.coins = 777; a.s.name = 'Éloïse'; const c = a.export(), b = new Store(mem()); assert.ok(b.import(c)); assert.equal(b.s.coins, 777); assert.equal(b.s.name, 'Éloïse'); assert.equal(b.import(c.slice(0, -6) + 'AAAA=='), false); assert.equal(b.import('n’importe quoi'), false); });
test('stockage bloqué : le jeu démarre quand même', () => { const no = () => { throw new Error('refusé'); }; const a = new Store({ getItem: no, setItem: no, removeItem: no }); assert.equal(a.persistent, false); assert.ok(a.opponent('normal').army); });
test('progression : victoire, coffre, amélioration, arène', () => {
  const a = new Store(mem()); const st = { miners: 2, kills: 9, built: 3, spells: 2, heroes: 1 }; let r; for (let i = 0; i < 4; i++) r = a.finish('normal', 1, st); assert.equal(a.s.trophies, 120); assert.equal(r.arenaUp, 1); assert.ok(a.owned('tortue') && !a.owned('mammouth'));
  for (const k of ['bois', 'or', 'geant']) while (a.s.chests[k]) { const o = a.open(k); assert.ok(o.cards.length); for (const c of o.cards) assert.ok(CARD_IDS.includes(c.id) && c.n > 0); } assert.equal(a.open('bois'), null); assert.equal(a.open('toString'), null);
  a.s.cards.cogneur = { lvl: 1, n: 10 }; a.s.coins = 1000; const c0 = a.s.coins; assert.ok(a.upgrade('cogneur')); assert.equal(a.level('cogneur'), 2); assert.equal(a.s.coins, c0 - 40); a.finish('normal', 0, st); assert.ok(a.s.trophies >= ARENAS[1].at);
});
test('ligue : clôture hebdomadaire et classement', () => { let t = Date.UTC(2027, 0, 6); const a = new Store(mem(), () => t); a.s.league.pts = 9999; assert.equal(a.table().length, 20); assert.ok(a.table()[0].me); t += 7 * 864e5; const r = a.daily(); assert.equal(r.rank, 1); assert.equal(a.s.league.tier, 1); assert.equal(a.s.chests.geant, 1); assert.equal(a.daily(), null); });
test('coffre quotidien : un seul par jour, même si l’horloge recule', () => { let t = Date.UTC(2027, 0, 6, 12); const a = new Store(mem(), () => t); assert.ok(a.takeFree()); assert.ok(!a.takeFree()); t -= 3 * 864e5; assert.ok(!a.takeFree()); t += 4 * 864e5; assert.ok(a.takeFree()); });
test('aucune publicité, aucun achat, aucun appel réseau dans le code', () => {
  const dir = new URL('../www/', import.meta.url); const files = fs.readdirSync(new URL('js/', dir)).map(f => 'js/' + f).concat('index.html', 'css/style.css');
  for (const f of files) { const t = fs.readFileSync(new URL(f, dir), 'utf8'); assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org)|XMLHttpRequest|WebSocket|sendBeacon|EventSource|admob|adsense|applovin|unityads|doubleclick|analytics|\beval\(|new Function|document\.write/i, f); }
});

test('placement : aucun chevauchement, tours devant le camp, tout reste dans le cadre', () => {
  for (const dir of [1, -1]) {
    const at = [...SLOTS.map(([x, b]) => ({ n: 'bât', x: x * dir, z: (13 + b) * dir, r: 1 })), ...TOWERS.map(([x, b]) => ({ n: 'tour', x, z: (13 + b) * dir, r: 0.8 })), { n: 'hall', x: 0, z: 13 * dir, r: 1.6 }, { n: 'mine', x: 4.7 * dir, z: 13 * dir, r: 1 }];
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) assert.ok(Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z) >= at[i].r + at[j].r, `${at[i].n} ${i} touche ${at[j].n} ${j}`);
    const front = Math.min(...at.filter(a => a.n !== 'tour').map(a => a.z * dir)); for (const a of at) { assert.ok(Math.abs(a.x) + a.r <= 6.15); if (a.n === 'tour') assert.ok(a.z * dir < front); }
  }
});
test('tours : pose du côté menacé, renfort à la troisième carte, dégâts de groupe', () => {
  const c = { levels: {}, deck: [], heroes: ['barbak'], spells: ['meteore', 'rage'], perks: [], hallLevel: 1 }, b = new Battle({ seed: 3, sides: [c, c] }), s = b.sides[0];
  const buy = () => { s.gold = 999; s.hand = [{ key: 'tower', kind: 'tower', cost: 100 }]; return b.pick(0, 0); };
  b.spawn(1, 'cogneur', 4, 5); assert.ok(buy()); assert.ok(s.towers[0].x > 0, 'la menace vient de droite'); assert.ok(buy()); assert.ok(s.towers[1].x < 0);
  for (const t of s.towers) t.hp = 10; assert.ok(buy()); assert.equal(s.towers.filter(t => t.lvl === 2).length, 1); assert.ok(s.towers.find(t => t.lvl === 2).hp > 1500);
  for (let i = 0; i < 3; i++) assert.ok(buy()); assert.ok(!buy(), 'au maximum, la carte est refusée et l’or reste'); assert.equal(s.gold, 999);
  const grp = [0, 1, 2].map(i => b.spawn(1, 'cogneur', 3 + i * 0.5, 4)); for (let i = 0; i < 60; i++) b.step(); assert.ok(grp.filter(u => u.hp < u.maxHp).length >= 2);
});

test('difficulté : le voisin suit les résultats, sans sortir des bornes', () => {
  const st = { kills: 0, miners: 0, built: 0, spells: 0, heroes: 0 }, s = new Store(mem()); assert.equal(s.nextSkill(), START_FORM); assert.equal(s.learning(), 1);
  const k = s.nextSkill(); s.finish('normal', 1, st); assert.ok(s.nextSkill() > k); const w = s.nextSkill(); s.finish('normal', 0, st); assert.ok(s.nextSkill() < w); assert.equal(s.s.trophies, 20, 'une défaite coûte 10 trophées pendant l’apprentissage');
  for (let i = 0; i < 40; i++) s.finish('normal', 0, st); assert.ok(s.nextSkill() >= MIN_FORM); assert.equal(s.learning(), 0); for (let i = 0; i < 80; i++) s.finish('normal', 1, st); assert.equal(s.nextSkill(), 1);
  const t = s.s.form; s.finish('training', 0, st); assert.equal(s.s.form, t, 'un essai ne change rien');
  const e = new Store(mem()), f = new Store(mem()); e.finish('normal', 1, st, true); f.finish('normal', 1, st); assert.ok(e.nextSkill() > f.nextSkill()); assert.ok(!easyWin({ over: null }));
});
test('difficulté : élève jamais moins bien équipé, ancienne partie reprise, valeur trafiquée bornée', () => {
  const s = new Store(mem()); for (let i = 0; i < 30; i++) { const o = s.opponent('normal'); for (const id in o.army.levels) assert.ok(o.army.levels[id] <= s.level(id)); }
  const old = sanitize({ trophies: 300, stats: { play: 25, win: 8 } }); assert.ok(old.form >= START_FORM && old.form < -3); for (const v of [1e9, -1e9, NaN, 'x', null]) { const x = sanitize({ form: v }).form; assert.ok(x >= MIN_FORM && x <= 1); } assert.equal(sanitize({ form: -2.35 }).form, -2.35);
});
test('fiches : chaque capacité du moteur est expliquée, les conseils tiennent debout', () => {
  const keys = ['shield', 'fury', 'whirl', 'knock', 'splash', 'chain', 'slow', 'antiair', 'charge', 'onlyBld', 'siege', 'heal', 'summonCd', 'skill', 'fly'];
  for (const u of Object.values(UNITS)) if (u.bld) { const p = powers(u.id); assert.equal(p.length, keys.filter(k => u[k]).length, u.id); for (const t of p) assert.ok(!/undefined|NaN|ce qu/.test(t), t); }
  assert.equal(fearOf('melee'), 'tir'); assert.equal(dominant({ melee: 5, tir: 1, tank: 1 }), 'melee'); assert.equal(dominant({ melee: 1, tir: 0, tank: 0 }), null);
  const b = mk(); assert.match(advice(b, { melee: 9, tir: 0, tank: 0 }), /0 bâtiment\./); for (const k of ['b:bagarre', 'b:tir', 'b:menagerie']) give(b, k); b.sides[0].stats.gold = b.sides[1].stats.gold = 500; assert.match(advice(b, { melee: 9, tir: 0, tank: 0 }), /mêlée.*tireurs/);
});
