// Progression du joueur. Tout reste sur l'appareil. Chaque valeur relue est validée avant usage.
import { ARENAS, UNITS, TROOPS, HEROES, SPELLS, BUILDINGS, BASE_UNIT, CHESTS, RARITY_WEIGHT, MAX_LEVEL, UP_CARDS, UP_COINS, LEAGUES, QUESTS, BOT_NAMES, RANKED_LEVEL } from './data.js';
import { rng } from './sim.js';

const KEY = 'tribus-en-pagaille.v1', BASES = new Set(Object.values(BASE_UNIT));
export const CARD_IDS = [...TROOPS, ...HEROES, ...Object.keys(SPELLS)];
const DAY = 864e5;
// Difficulté : « form » est l'habileté du prochain voisin. Elle monte après une victoire et descend après une défaite.
// Le rapport perte / (gain + perte) fixe le taux de victoire visé : 80 % pendant l'apprentissage, 59 % ensuite. Une victoire écrasante compte triple.
export const LEARN = 10, START_FORM = -5.4, MIN_FORM = -8;
const FORM = { learn: { up: 0.3, down: 1.2 }, play: { up: 0.35, down: 0.5 } };
export const formFloor = trophies => Math.min(-1, MIN_FORM + trophies / 300); // un pays lointain garde un minimum de mordant
const int = (v, min, max, d) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const arenaOf = id => (UNITS[id] || SPELLS[id]).arena;
export const rarityOf = id => UNITS[id] ? UNITS[id].rarity : 'rare';
const localDay = t => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 6e4) / DAY); };
export const weekOf = t => Math.floor((localDay(t) + 3) / 7); // change le lundi
export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '’\-]/gu, '').trim().slice(0, 14) || 'Chef';

export function fresh() {
  return { v: 1, name: 'Chef', coins: 150, trophies: 0, best: 0, cards: {}, deck: defaultDeck(), heroes: ['barbak'], spells: ['meteore', 'rage'], chests: { bois: 1, or: 0, geant: 0 },
    freeDay: 0, quest: { day: 0, list: [] }, league: { week: 0, tier: 0, pts: 0 }, ranked: 0, stats: { play: 0, win: 0, streak: 0, bestStreak: 0 }, form: START_FORM, crowns: 0,
    opt: { music: true, sfx: true, shake: true, speed: 1, quality: 'auto' }, tuto: false };
}
function defaultDeck() { return Object.keys(BUILDINGS).flatMap(b => TROOPS.filter(u => UNITS[u].bld === b && !BASES.has(u)).slice(0, 2)); }

// Reconstruit une sauvegarde saine à partir de n'importe quelle donnée, même trafiquée.
export function sanitize(raw) {
  const r = obj(raw), s = fresh();
  s.name = cleanName(r.name ?? s.name); s.coins = int(r.coins, 0, 1e7, s.coins);
  s.trophies = int(r.trophies, 0, 99999, 0); s.best = Math.max(s.trophies, int(r.best, 0, 99999, 0));
  const c = obj(r.cards); for (const id of CARD_IDS) if (Object.hasOwn(c, id)) { const q = obj(c[id]); s.cards[id] = { lvl: int(q.lvl, 0, MAX_LEVEL, 0), n: int(q.n, 0, 99999, 0) }; }
  const has = id => unlocked(s, id);
  if (Array.isArray(r.deck)) for (const b of Object.keys(BUILDINGS)) {
    const want = [...new Set(r.deck.filter(u => typeof u === 'string' && Object.hasOwn(UNITS, u) && UNITS[u].bld === b && !BASES.has(u)))].slice(0, 2);
    const rest = TROOPS.filter(u => UNITS[u].bld === b && !BASES.has(u) && !want.includes(u));
    while (want.length < 2) want.push(rest.shift());
    s.deck = s.deck.filter(u => UNITS[u].bld !== b).concat(want);
  }
  const list = (v, pool, n, d) => { const k = Array.isArray(v) ? [...new Set(v.filter(x => pool.includes(x) && has(x)))].slice(0, n) : []; return k.length ? k : d; };
  s.heroes = list(r.heroes, HEROES, 2, ['barbak']); s.spells = list(r.spells, Object.keys(SPELLS), 2, ['meteore', 'rage']);
  if (s.spells.length < 2) s.spells.push(s.spells[0] === 'rage' ? 'meteore' : 'rage');
  for (const k of Object.keys(CHESTS)) s.chests[k] = int(obj(r.chests)[k], 0, 999, 0);
  s.freeDay = int(r.freeDay, 0, 1e6, 0);
  const q = obj(r.quest); s.quest.day = int(q.day, 0, 1e6, 0);
  s.quest.list = (Array.isArray(q.list) ? q.list : []).slice(0, 3).filter(x => Object.hasOwn(QUESTS, obj(x).id)).map(x => ({ id: x.id, p: int(x.p, 0, QUESTS[x.id].n, 0), got: x.got === true }));
  const l = obj(r.league); s.league = { week: int(l.week, 0, 1e6, 0), tier: int(l.tier, 0, LEAGUES.length - 1, 0), pts: int(l.pts, 0, 99999, 0) };
  s.ranked = int(r.ranked, 0, 99999, 0); s.crowns = int(r.crowns, 0, 2, 0);
  for (const k of Object.keys(s.stats)) s.stats[k] = int(obj(r.stats)[k], 0, 1e7, 0);
  s.form = Number.isFinite(r.form) ? Math.min(1, Math.max(MIN_FORM, r.form)) : s.stats.play ? Math.min(0, Math.max(START_FORM, -4.5 + s.trophies / 500)) : START_FORM; // partie d'une ancienne version
  const o = obj(r.opt); for (const k of ['music', 'sfx', 'shake']) if (typeof o[k] === 'boolean') s.opt[k] = o[k];
  s.opt.speed = o.speed === 2 ? 2 : 1; if (['auto', 'haute', 'basse'].includes(o.quality)) s.opt.quality = o.quality;
  s.tuto = r.tuto === true; return s;
}

export class Store {
  constructor(storage, now = () => Date.now(), rand = Math.random) {
    this.now = now; this.rand = rand; this.storage = storage; let raw = null; this.persistent = true;
    try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* donnée illisible : on repart propre */ }
    try { storage.setItem(KEY + '.t', '1'); storage.removeItem(KEY + '.t'); } catch { this.persistent = false; }
    this.s = sanitize(raw); this.daily(); this.save();
  }
  save() { try { this.storage.setItem(KEY, JSON.stringify(this.s)); } catch { this.persistent = false; } }
  reset() { this.s = fresh(); this.daily(); this.save(); }
  // Code de transfert : base64 + somme de contrôle contre les erreurs de copie.
  export() { const b = new TextEncoder().encode(JSON.stringify(this.s)); let t = ''; for (const x of b) t += String.fromCharCode(x); return 'TEP1.' + hash(t) + '.' + btoa(t); }
  import(code) {
    const m = /^TEP1\.([0-9a-f]{8})\.([A-Za-z0-9+/=]{20,40000})$/.exec(String(code).replace(/\s+/g, '')); if (!m) return false;
    try { const t = atob(m[2]); if (hash(t) !== m[1]) return false; this.s = sanitize(JSON.parse(new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0))))); this.daily(); this.save(); return true; } catch { return false; }
  }

  // ---- Lecture ----
  arena() { let i = 0; ARENAS.forEach((a, k) => { if (this.s.trophies >= a.at) i = k; }); return i; }
  bestArena() { let i = 0; ARENAS.forEach((a, k) => { if (this.s.best >= a.at) i = k; }); return i; }
  level(id) { return Math.max(1, this.s.cards[id]?.lvl || 1); }
  owned(id) { return unlocked(this.s, id); }
  chief() { let x = 0; for (const id of CARD_IDS) for (let l = 1; l < this.level(id); l++) x += 1 + l * 0.5; let n = 1; while (x >= n * 2.2) { x -= n * 2.2; n++; } return { lvl: n, p: x / (n * 2.2) }; }
  upInfo(id) { const l = this.level(id), q = this.s.cards[id]?.n || 0; if (l >= MAX_LEVEL) return { max: true, lvl: l, have: q }; const need = Math.max(1, Math.round(UP_CARDS[l - 1] * (RARITY_WEIGHT[rarityOf(id)] ** 0.5))), cost = UP_COINS[l - 1]; return { lvl: l, have: q, need, cost, ok: q >= need && this.s.coins >= cost }; }
  army() { const levels = {}; for (const id of CARD_IDS) levels[id] = this.level(id); return { levels, deck: this.s.deck.filter(d => this.owned(d)), heroes: this.s.heroes.slice(), spells: this.s.spells.slice(), hallLevel: this.hallLevel(), perks: [] }; }
  hallLevel() { return Math.min(MAX_LEVEL, 1 + Math.floor((this.chief().lvl - 1) / 2)); }
  learning() { return this.s.stats.play < LEARN ? this.s.stats.play + 1 : 0; }
  nextSkill() { return Math.min(1, Math.max(this.s.form, formFloor(this.s.trophies))); }
  rankedOpen() { return this.chief().lvl >= RANKED_LEVEL; }

  // ---- Actions ----
  upgrade(id) { const u = this.upInfo(id); if (!u.ok || !this.owned(id)) return false; const c = (this.s.cards[id] ||= { lvl: 1, n: 0 }); this.s.coins -= u.cost; c.n -= u.need; c.lvl = u.lvl + 1; this.progress('up'); this.save(); return true; }
  equip(id) {
    if (!this.owned(id) || BASES.has(id)) return false; const s = this.s;
    const put = (list, n) => { if (list.includes(id)) return list; const l = list.slice(); if (l.length >= n) l.shift(); l.push(id); return l; };
    if (SPELLS[id]) s.spells = put(s.spells, 2); else if (HEROES.includes(id)) s.heroes = put(s.heroes, 2);
    else { const b = UNITS[id].bld; s.deck = s.deck.filter(u => UNITS[u].bld !== b).concat(put(s.deck.filter(u => UNITS[u].bld === b), 2)); }
    this.save(); return true;
  }
  open(kind) {
    if (!Object.hasOwn(CHESTS, kind) || this.s.chests[kind] < 1) return null;
    this.s.chests[kind]--; const d = CHESTS[kind], a = this.bestArena(), r = this.rand;
    const pool = CARD_IDS.filter(id => arenaOf(id) <= a), got = {}; let left = d.cards;
    for (let k = 0; k < d.kinds && pool.length; k++) {
      let tot = 0; for (const id of pool) tot += RARITY_WEIGHT[rarityOf(id)]; let x = r() * tot, i = 0; while (i < pool.length - 1 && (x -= RARITY_WEIGHT[rarityOf(pool[i])]) > 0) i++;
      const id = pool.splice(i, 1)[0], share = k === d.kinds - 1 || !pool.length ? left : Math.max(1, Math.round(left / (d.kinds - k) * (0.7 + r() * 0.6))), n = Math.max(1, Math.min(left, Math.ceil(share * (RARITY_WEIGHT[rarityOf(id)] ** 0.5))));
      got[id] = n; left = Math.max(0, left - share);
    }
    const coins = Math.round(d.coins[0] + r() * (d.coins[1] - d.coins[0])); this.s.coins += coins;
    const cards = Object.entries(got).map(([id, n]) => { const c = this.s.cards[id], isNew = !c; if (c) c.n += n; else this.s.cards[id] = { lvl: 1, n }; return { id, n, isNew }; });
    this.save(); return { kind, coins, cards };
  }
  freeReady() { return localDay(this.now()) > this.s.freeDay; }
  takeFree() { if (!this.freeReady()) return false; this.s.freeDay = localDay(this.now()); this.s.chests.or++; this.save(); return true; }
  daily() {
    const d = localDay(this.now()), s = this.s;
    if (d > s.quest.day) { const r = rng(d * 7919), ids = Object.keys(QUESTS); s.quest = { day: d, list: [0, 1, 2].map(() => ({ id: ids.splice(Math.floor(r() * ids.length), 1)[0], p: 0, got: false })) }; }
    return this.week();
  }
  progress(id, n = 1) { for (const q of this.s.quest.list) if (q.id === id) q.p = Math.min(QUESTS[id].n, q.p + n); }
  claim(i) { const q = this.s.quest.list[i]; if (!q || q.got || q.p < QUESTS[q.id].n) return 0; q.got = true; const c = QUESTS[q.id].coins; this.s.coins += c; if (this.s.quest.list.every(x => x.got)) this.s.chests.or++; this.save(); return c; }

  // ---- Ligue de la semaine : 19 tribus simulées + le joueur ----
  table() {
    const { week, tier, pts } = this.s.league, r = rng(week * 131 + tier * 17 + 5), t = this.now();
    const start = week * 7 - 3, frac = Math.min(1, Math.max(0, (localDay(t) - start + (t % DAY) / DAY) / 7)), names = BOT_NAMES.slice();
    const rows = Array.from({ length: 19 }, () => { const name = names.splice(Math.floor(r() * names.length), 1)[0], goal = (60 + tier * 55) * (0.15 + r() * 1.85), pace = 0.7 + r() * 0.8; return { name, pts: Math.round(goal * frac ** pace / 5) * 5 }; });
    rows.push({ name: this.s.name, pts, me: true }); return rows.sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1));
  }
  week() { // clôture la semaine passée, renvoie les récompenses éventuelles
    const w = weekOf(this.now()), l = this.s.league; if (!l.week) { l.week = w; return null; } if (w <= l.week) return null;
    let res = null;
    if (l.pts > 0) {
      const real = this.now; this.now = () => (l.week * 7 + 4) * DAY; const rank = this.table().findIndex(x => x.me) + 1; this.now = real;
      const coins = Math.round((21 - rank) * 12 * (1 + l.tier * 0.4)); this.s.coins += coins;
      const chest = rank === 1 ? 'geant' : rank <= 3 ? 'or' : rank <= 10 ? 'bois' : null; if (chest) this.s.chests[chest] += rank === 2 ? 2 : 1;
      const tier = l.tier + (rank <= 5 && l.tier < LEAGUES.length - 1 ? 1 : rank > 15 && l.tier > 0 ? -1 : 0); res = { rank, coins, chest, from: l.tier, to: tier }; l.tier = tier;
    }
    l.week = w; l.pts = 0; this.save(); return this.weekResult = res;
  }

  // ---- Adversaire et résultat ----
  opponent(mode, level = 'moyen') {
    const r = this.rand, a = this.arena(), me = this.army(), ids = CARD_IDS.filter(id => arenaOf(id) <= Math.max(a, mode === 'ranked' ? 4 : 0));
    const used = [...Object.values(BASE_UNIT), ...this.s.deck, ...this.s.heroes, ...this.s.spells], avg = used.reduce((n, id) => n + this.level(id), 0) / used.length;
    const levels = {}; for (const id of CARD_IDS) levels[id] = Math.max(1, Math.min(MAX_LEVEL, Math.round(avg + (r() - 0.5) * 1.6)));
    const deck = Object.keys(BUILDINGS).flatMap(b => ids.filter(u => UNITS[u]?.bld === b && !BASES.has(u)).sort(() => r() - 0.5).slice(0, 2));
    const take = (pool, n) => { const p = pool.filter(x => ids.includes(x)).sort(() => r() - 0.5); return p.slice(0, n); };
    const skill = mode === 'training' ? { facile: -6, moyen: -2.5, difficile: 0.6 }[level] ?? -2.5 : Math.min(1, this.nextSkill() + (mode === 'ranked' ? 0.5 : 0));
    if (this.s.stats.play < LEARN && mode !== 'training') for (const k in levels) levels[k] = Math.min(levels[k], this.level(k)); // jamais mieux équipé que l'élève
    return { name: BOT_NAMES[Math.floor(r() * BOT_NAMES.length)], skill, trophies: Math.max(0, this.s.trophies + Math.round((r() - 0.5) * 40)), army: { levels, deck, heroes: take(HEROES, 2), spells: take(Object.keys(SPELLS), 2), hallLevel: me.hallLevel, perks: [] } };
  }
  finish(mode, win, st, easy = false) { // win : 1 victoire, 0 défaite, -1 égalité
    const s = this.s, res = { mode, win, trophies: 0, coins: 0, chest: null, arenaUp: null, league: 0, ranked: 0 }, before = this.bestArena();
    s.stats.play++; this.progress('play'); this.progress('miners', st.miners); this.progress('kills', st.kills); this.progress('build', st.built); this.progress('spell', st.spells); this.progress('hero', st.heroes);
    if (win === 1) { s.stats.win++; s.stats.streak++; s.stats.bestStreak = Math.max(s.stats.bestStreak, s.stats.streak); this.progress('win'); } else if (win === 0) s.stats.streak = 0;
    if (mode !== 'training') {
      const f = s.stats.play <= LEARN ? FORM.learn : FORM.play; if (win >= 0) s.form = Math.min(1, Math.max(MIN_FORM, Math.max(s.form, formFloor(s.trophies)) + (win ? f.up * (easy ? 3 : 1) : -f.down)));
      res.coins = win === 1 ? 45 + 6 * this.arena() : 15; res.league = win === 1 ? 10 + Math.min(10, (s.stats.streak - 1) * 2) : win === 0 ? 2 : 5; s.league.pts += res.league;
      if (mode === 'ranked') { res.ranked = win === 1 ? 20 : win === 0 ? -Math.min(12, s.ranked) : 0; s.ranked += res.ranked; if (win === 1) res.coins += 30; }
      else if (win === 1) res.trophies = 30; else if (win === 0) res.trophies = -Math.min(s.stats.play <= LEARN ? 10 : 20, s.trophies - ARENAS[this.arena()].at);
      s.trophies += res.trophies; s.best = Math.max(s.best, s.trophies);
      if (win === 1) { s.crowns++; res.chest = s.crowns >= 3 ? 'or' : 'bois'; if (s.crowns >= 3) s.crowns = 0; }
      if (this.bestArena() > before) { res.arenaUp = this.bestArena(); s.chests.geant++; }
    } else res.coins = win === 1 ? 10 : 5;
    if (res.chest) s.chests[res.chest]++; s.coins += res.coins; this.daily(); this.save(); return res;
  }
}
export function unlocked(s, id) { let a = 0; ARENAS.forEach((x, k) => { if (s.best >= x.at) a = k; }); return arenaOf(id) <= a || (s.cards[id]?.lvl || 0) > 0; }
function hash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); }
// Victoire écrasante : Hall presque intact et KO en moins de 110 s.
export const easyWin = b => b.over?.winner === 0 && b.over.ko && b.over.hall[0] > 0.9 && b.over.t < 110;
