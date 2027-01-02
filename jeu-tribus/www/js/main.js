import { UNITS, SPELLS, BUILDINGS, BASE_UNIT, TROOPS, HEROES, CLASSES, RARITY, UNIT_BUFFS, HERO_BUFFS, GLOBAL_BUFFS, PERKS, ARENAS, CHESTS, LEAGUES, QUESTS, EMOTES, RANKED_LEVEL, VERSION, levelMult, RULES } from './data.js';
import { Battle, TICK } from './sim.js';
import { Bot } from './ai.js';
import { Store, arenaOf, cleanName, easyWin, LEARN } from './save.js';
import { powers, mix, dominant, advice, fearOf, fr, speedName, rangeName, CLS_ICON, PLURAL } from './infos.js';
import { Stage } from './scene.js';
import { TEAM } from './models.js';
import { Sound } from './audio.js';
import { h, icon, bar } from './ui.js';

const $ = id => document.getElementById(id), ui = $('ui'), canvas = $('c');
const nf = new Intl.NumberFormat('fr-FR'), num = n => nf.format(Math.round(n));
let storage; try { storage = window.localStorage; } catch { storage = null; }
const store = new Store(storage || { getItem: () => null, setItem() { throw 0; }, removeItem() {} }), S = () => store.s;
const sound = new Sound(S().opt); let stage, IMG = {}, tab = 'combat', game = null, modal = null;
const img = (id, alt = '') => h('img', { src: IMG[id] || '', alt, draggable: false });
const nameOf = id => (UNITS[id] || SPELLS[id]).name, clsOf = id => SPELLS[id] ? 'spell' : UNITS[id].bld === 'heros' ? 'heros' : UNITS[id].cls;
const tap = f => e => { sound.wake(); sound.play('tap'); f(e); };
addEventListener('pointerdown', () => sound.wake(), { passive: true });

// Titre en lettres de guingois
const logo = () => h('div.logo', { role: 'img', 'aria-label': 'Tribus en pagaille' }, ['Tribus', 'en pagaille'].map((l, n) => h('span.line', { 'aria-hidden': 'true' }, [...l].map((c, i) => c === ' ' ? '\u00a0' : h('i', { style: { '--r': ((i * 7 + n * 3) % 5 - 2) * 3 + 'deg', '--y': ((i * 5 + n) % 4 - 1.5) * 0.045 + 'em', '--d': (i + n * 6) * 0.05 + 's' } }, c)))));

// ==== Fenêtres ===================================================================
function open(node, { close = true, onclose } = {}) { shut(); const back = document.activeElement; const w = h('div.win', { role: 'dialog', 'aria-modal': 'true', tabIndex: -1 }, close && h('button.x', { 'aria-label': 'Fermer', onclick: tap(() => shut()) }, icon('croix')), node); const v = h('div.veil', { onclick: e => { if (close && e.target === v) shut(); } }, w); modal = { v, onclose, back, close }; document.body.append(v); w.focus({ preventScroll: true }); return w; }
function shut() { if (!modal) return; const m = modal; modal = null; m.v.remove(); m.back?.isConnected && m.back.focus?.({ preventScroll: true }); m.onclose?.(); }

// ==== Accueil ======================================================================
function topbar() { const c = store.chief(); return h('div.top', {}, h('button.chip.who', { onclick: tap(settings), 'aria-label': 'Profil et réglages' }, h('b.lvl', { title: 'Niveau de chef' }, String(c.lvl)), h('div', {}, h('span', {}, S().name), bar(c.p))), h('div.chip', { title: 'Trophées' }, icon('trophee'), num(S().trophies)), h('div.chip', { title: 'Pièces' }, icon('or'), num(S().coins)), h('button.ico', { 'aria-label': 'Réglages', onclick: tap(settings) }, icon('roue'))); }
function nav() { const q = S().quest.list.filter(x => !x.got && x.p >= QUESTS[x.id].n).length + (store.freeReady() ? 1 : 0), up = [...TROOPS, ...HEROES, ...Object.keys(SPELLS)].filter(id => store.owned(id) && store.upInfo(id).ok).length; return h('nav', { 'aria-label': 'Menu' }, [['armee', 'Armée', 'cogneur', up], ['combat', 'Combat', 'massues', 0], ['ligue', 'Ligue', 'coupe', 0], ['quetes', 'Quêtes', 'parchemin', q], ['carnet', 'Carnet', 'oracle', 0]].map(([id, t, i, n]) => h('button', { 'aria-current': tab === id ? 'page' : undefined, onclick: tap(() => { tab = id; menu(); }) }, img(i), h('span', {}, t), n > 0 && h('span.dot', {}, String(n))))); }
function showHome() { game = null; sound.mood = 'home'; stage.home([S().heroes[0], ...['bagarre', 'tir', 'menagerie', 'mystique'].map(b => S().deck.find(d => UNITS[d].bld === b && store.owned(d)) || BASE_UNIT[b])], ARENAS[store.arena()].biome); menu(); if (store.weekResult) { const r = store.weekResult; store.weekResult = null; weekEnd(r); } }
function menu() { const y = ui.querySelector('.page')?.scrollTop, same = ui.dataset.tab === tab; ui.dataset.tab = tab; ui.replaceChildren(topbar(), { combat: pageFight, armee: pageArmy, ligue: pageLeague, quetes: pageQuests, carnet: pageBook }[tab](), nav()); if (same && y) ui.querySelector('.page').scrollTop = y; }

function pageFight() {
  const a = store.arena(), A = ARENAS[a], N = ARENAS[a + 1], ro = store.rankedOpen();
  return h('div.mid', {}, h('div.home-title', {}, logo()),
    h('div.arena', {}, h('small.ver', {}, 'v' + VERSION), h('h2', {}, A.name), bar(N ? (S().trophies - A.at) / (N.at - A.at) : 1, N ? `${num(S().trophies)} / ${num(N.at)} trophées` : 'Dernière arène atteinte'), store.learning() > 0 && h('p.learn', {}, `Apprentissage : match ${store.learning()} sur ${LEARN}, voisins calmes`)),
    h('div.chests', {}, Object.entries(CHESTS).map(([k, c]) => { const n = S().chests[k]; return h('button.chest', { class: n ? 'on' : 'none', disabled: !n, 'aria-label': `${c.name}, ${n} à ouvrir`, onclick: tap(() => openChest(k)) }, img('coffre-' + k), h('span', {}, n ? 'Ouvrir !' : c.name), n > 0 && h('span.dot', {}, String(n))); })),
    h('div.go', {}, h('button.btn.cream', { onclick: tap(training) }, 'Essai', h('small', {}, 'sans enjeu')), h('button.btn.big', { id: 'play', onclick: tap(() => start('normal')) }, h('span', {}, 'Combat !')), h('button.btn.blue', { onclick: tap(ro ? rankedIntro : () => open([h('h2', {}, 'Mode classé'), h('p', {}, `Il s’ouvre au niveau de chef ${RANKED_LEVEL}. Améliore tes cartes pour monter de niveau.`)])) }, 'Classé', h('small', {}, ro ? `${num(S().ranked)} pts` : `niveau ${RANKED_LEVEL}`))));
}
function tile(id, extra = {}) { const own = store.owned(id), u = store.upInfo(id), sel = S().deck.includes(id) || S().heroes.includes(id) || S().spells.includes(id) || Object.values(BASE_UNIT).includes(id); return h('button.tile', { class: clsOf(id) + (own ? sel ? ' sel' : '' : ' lock'), 'aria-label': `${nameOf(id)}, ${own ? 'niveau ' + u.lvl : 'verrouillé'}`, onclick: tap(() => cardInfo(id)), ...extra }, img(id), own && h('em', {}, String(u.lvl)), own && u.ok && h('i.up', {}, icon('plus')), h('span', {}, nameOf(id)), own ? bar(u.max ? 1 : u.have / u.need, u.max ? 'MAX' : `${u.have}/${u.need}`) : h('small', {}, `Arène ${arenaOf(id) + 1}`)); }
function pageArmy() {
  return h('div.page', {}, h('h2', {}, 'Ta tribu'), h('p.soft', {}, 'Les cartes encadrées de jaune partent au combat. Touche une carte pour l’améliorer ou la choisir.'),
    Object.entries(BUILDINGS).map(([b, B]) => [h('h3', {}, B.name, h('small', {}, '1 fixe + 2 au choix')), h('div.grid', {}, TROOPS.filter(u => UNITS[u].bld === b).map(u => tile(u)))]),
    h('h3', {}, 'Héros', h('small', {}, '2 au choix, 1 par combat')), h('div.grid', {}, HEROES.map(u => tile(u))), h('h3', {}, 'Sorts', h('small', {}, '2 au choix')), h('div.grid', {}, Object.keys(SPELLS).map(u => tile(u))));
}
function cardInfo(id) {
  const u = UNITS[id], sp = SPELLS[id], own = store.owned(id), i = store.upInfo(id), m = levelMult(i.lvl), m2 = levelMult(i.lvl + 1), base = Object.values(BASE_UNIT).includes(id), sel = base || S().deck.includes(id) || S().heroes.includes(id) || S().spells.includes(id);
  const st = (a, b) => h('div', {}, h('b', {}, b), a), nxt = (v, k = 1) => i.max ? num(v * m * k) : `${num(v * m * k)} (+${num(v * (m2 - m) * k)})`;
  open([h('div.hero-img', {}, h('img.hero-img', { src: IMG[id], alt: '' })), h('h2', {}, nameOf(id)),
    h('span.tag', { class: clsOf(id) }, sp ? 'Sort' : `${RARITY[u.rarity]} · ${CLASSES[u.cls].name}`), h('p', {}, (u || sp).desc),
    u ? [h('div.stats', {}, st('Vie', nxt(u.hp)), st(u.heal ? 'Soin' : 'Dégâts', nxt(u.dmg)), st('Cadence', `${fr(u.cd)} s`), st('Portée', rangeName(u.range)), st('Vitesse', speedName(u.speed)), st('Entraînement', `${fr(u.train)} s`)), duel(u.cls), powers(id).length > 0 && h('ul.pow', {}, powers(id).map(t => h('li', {}, t)))] : h('div.stats', {}, st('Recharge', `${sp.cd} s`), st('Rayon', String(sp.r).replace('.', ',')), st(sp.dmg ? 'Dégâts' : sp.dot ? 'Dégâts par s' : sp.hot ? 'Soin par s' : 'Durée', sp.dmg || sp.dot || sp.hot ? num((sp.dmg || sp.dot || sp.hot) * levelMult(store.hallLevel())) : `${sp.dur} s`)),
    sp && own && h('p.soft', {}, 'La force des sorts suit le niveau de ton Grand Hall. Améliorer la carte fait monter ton niveau de chef.'),
    own ? h('div.duo', {}, !base && h('button.btn', { class: sel ? 'cream' : 'blue', disabled: sel, onclick: tap(() => { store.equip(id); shut(); menu(); sound.play('card'); }) }, sel ? 'Choisie' : 'Choisir'), h('button.btn.green', { disabled: !i.ok, onclick: () => { if (store.upgrade(id)) { sound.play('chest'); sound.play('voice', id); menu(); cardInfo(id); } } }, i.max ? 'Niveau max' : ['Améliorer', h('span', {}, icon('or'), ' ', num(i.cost))])) : h('p.soft', {}, `À découvrir dans l’arène ${arenaOf(id) + 1} : ${ARENAS[arenaOf(id)].name}.`),
    own && !i.max && !i.ok && h('p.soft', {}, i.have < i.need ? `Il manque ${i.need - i.have} carte${i.need - i.have > 1 ? 's' : ''} : ouvre des coffres.` : `Il manque ${num(i.cost - S().coins)} pièces.`)]); sound.play('voice', id);
}
const clsTag = (c, t = CLASSES[c].name) => h('span.ct', { class: c }, icon(CLS_ICON[c]), t);
const duel = c => h('div.duel', {}, h('div', {}, h('small', {}, `Fort contre × ${fr(RULES.strong)}`), clsTag(CLASSES[c].beats)), h('div', {}, h('small', {}, `Faible contre × ${fr(RULES.weak)}`), clsTag(fearOf(c))));
// ---- Carnet : règles, fiches de toutes les troupes, comportement des voisins ----
let book = 'bases', filter = null;
function pageBook() {
  const go = f => tap(() => { f(); ui.querySelector('.page').scrollTop = 0; menu(); });
  return h('div.page', {}, h('h2', {}, 'Carnet d’Oracle'), h('div.seg', { role: 'group', 'aria-label': 'Chapitres' }, [['bases', 'Règles'], ['troupes', 'Troupes'], ['voisins', 'Voisins']].map(([k, t]) => h('button', { 'aria-pressed': String(book === k), onclick: go(() => { book = k; }) }, t))), { bases: bookRules, troupes: bookUnits, voisins: bookFoes }[book](go));
}
const fact = (pic, t, ...d) => h('div.row.fact', {}, img(pic), h('div', {}, h('b', {}, t), h('p.soft', {}, ...d)));
function bookRules() {
  const C = RULES; return [h('h3', {}, 'Qui bat qui ?'), h('div.tri', {}, Object.keys(CLASSES).map(c => h('div', {}, clsTag(c), h('small', {}, 'bat'), clsTag(CLASSES[c].beats)))), h('p.soft', {}, `L’avantage donne × ${fr(C.strong)} de dégâts. Le désavantage réduit à × ${fr(C.weak)}.`),
    h('h3', {}, 'Ton camp'), fact('bat-hall', 'Grand Hall', `${num(C.hallHp)} de vie au niveau 1. S’il tombe, tu perds. À la fin du temps, le Hall le moins abîmé gagne.`),
    fact('mineur', 'Mineurs', `${C.startMiners} au départ, ${C.maxMiners} au plus. Chaque trajet rapporte ${C.minerCarry} pièces d’or.`),
    Object.entries(BUILDINGS).map(([b, B]) => fact('bat-' + b, B.name, `${B.desc}. Produit sans arrêt, avec les troupes choisies dans l’armée.`)),
    fact('bat-tower', 'Tour de guet', `${num(C.towerHp)} de vie, ${C.towerDmg} de dégâts par tir, portée ${fr(C.towerRange)}. Elle touche un petit groupe et gagne ${Math.round(C.towerGrow * 100)} % de force par minute de match. Une troisième carte répare et renforce.`),
    h('h3', {}, 'Tes sorts'), Object.entries(SPELLS).map(([id, x]) => fact(id, x.name, `${x.desc} Recharge : ${x.cd} s.`))];
}
function bookUnits(go) {
  const list = [...TROOPS, ...HEROES].filter(id => !filter || UNITS[id].cls === filter);
  return [h('div.seg.cls', { role: 'group', 'aria-label': 'Classe' }, [[null, 'Toutes'], ...Object.keys(CLASSES).map(c => [c, CLASSES[c].name])].map(([c, t]) => h('button', { class: c || 'all', 'aria-pressed': String(filter === c), onclick: go(() => { filter = c; }) }, c && icon(CLS_ICON[c]), t))), h('p.soft', {}, 'Valeurs à ton niveau actuel. Touche une ligne pour la fiche complète.'),
    list.map(id => { const u = UNITS[id], m = levelMult(store.level(id)), v = (a, b) => h('span', {}, h('small', {}, a), h('b', {}, b)); return h('button.row.unit', { class: u.cls, 'aria-label': `Fiche de ${u.name}`, onclick: tap(() => cardInfo(id)) }, h('div.face', {}, img(id), h('i', {}, icon(CLS_ICON[u.cls]))), h('div', {}, h('b.nm', {}, u.name, !store.owned(id) && h('small', {}, `Arène ${arenaOf(id) + 1}`)), h('div.vals', {}, v('Vie', num(u.hp * m)), v(u.heal ? 'Soin' : 'Dégâts', num(u.dmg * m)), v('Portée', rangeName(u.range)), v('Vitesse', fr(u.speed))), h('p.soft', {}, powers(id)[0] || 'Sans pouvoir particulier'))); })];
}
function bookFoes() {
  const k = store.nextSkill(), g = (k + 8) / 9, n = k < -5 ? 'Endormi' : k < -3.5 ? 'Distrait' : k < -2 ? 'Correct' : k < -0.5 ? 'Malin' : 'Redoutable', L = store.learning(), rule = (a, b) => h('div.row.slim', {}, h('div', {}, a), h('b.f', {}, b));
  return [h('h3', {}, 'Ton prochain voisin'), h('div.row', {}, h('div', {}, h('b.nm', {}, n), bar(g, `Habileté ${Math.round(g * 100)} sur 100`), h('p.soft', {}, 'Il devient plus malin quand tu gagnes, plus tendre quand tu perds.', L ? ` Pendant tes ${LEARN} premiers matchs, une défaite coûte 10 trophées au plus et ses cartes ne dépassent jamais les tiennes.` : ''))),
    h('p.soft', {}, 'Il joue avec les mêmes règles, le même or et les mêmes cartes que toi. Moins il est habile, plus il hésite et se trompe de carte.'),
    h('h3', {}, 'Ses priorités'), rule('Bâtiment, surtout au début', 'Très haute'), rule('Réparer son Hall sous 55 % de vie', 'Très haute'), rule('Héros, après une minute', 'Haute'), rule('Tour, si tes troupes approchent', 'Haute'), rule('Troupe d’une classe qui bat les tiennes', 'Haute'), rule('Mineur, en début de match', 'Moyenne'), rule('Bonus pour ses troupes nombreuses', 'Moyenne'),
    h('h3', {}, 'Ses sorts'), h('p.soft', {}, 'Il vise les groupes serrés, tes mineurs, puis ton Hall quand il passe sous 25 % de vie. Écarte tes troupes en variant les bâtiments.')];
}
function pageLeague() {
  const l = S().league, rows = store.table(), me = rows.findIndex(r => r.me) + 1;
  return h('div.page', {}, h('h2', {}, `Ligue ${LEAGUES[l.tier]}`), h('p.soft', {}, `Tu es ${me === 1 ? '1er' : me + 'e'} sur 20. Les 5 premiers montent, les 5 derniers descendent. Nouveau départ chaque lundi.`),
    h('div', { style: { 'margin-top': '10px' } }, rows.map((r, i) => h('div.row.slim', { class: (r.me ? 'me ' : '') + (i < 5 ? 'up3' : '') }, h('span.n', {}, String(i + 1)), h('div', {}, r.name), h('b.f', {}, num(r.pts))))),
    h('p.soft', { style: { 'margin-top': '12px' } }, 'Les 19 autres tribus sont simulées par le jeu : rien ne passe par internet. Récompenses : 1er, coffre géant. 2e, deux coffres dorés. 3e, un coffre doré. Jusqu’au 10e, un coffre en bois. Plus tu es haut, plus tu gagnes de pièces.'));
}
function weekEnd(r) { sound.play('win'); open([h('h2', {}, 'Fin de semaine !'), h('p', {}, `Tu termines ${r.rank === 1 ? '1er' : r.rank + 'e'} de la ligue ${LEAGUES[r.from]}.`), r.to !== r.from && h('p', {}, r.to > r.from ? `Tu montes en ligue ${LEAGUES[r.to]}.` : `Tu descends en ligue ${LEAGUES[r.to]}.`), h('div.gain', {}, h('span', {}, icon('or'), num(r.coins)), r.chest && h('span', {}, CHESTS[r.chest].name)), h('button.btn.green', { onclick: tap(() => shut()) }, 'Merci !')]); }
function pageQuests() {
  store.daily(); const st = S().stats;
  return h('div.page', {}, h('h2', {}, 'Quêtes du jour'), h('p.soft', {}, 'Trois quêtes par jour. Termine les trois pour gagner un coffre doré.'),
    S().quest.list.map((q, i) => { const Q = QUESTS[q.id], ok = q.p >= Q.n; return h('div.row', {}, h('div', {}, Q.text.replace('{n}', Q.n), bar(q.p / Q.n, `${q.p} / ${Q.n}`)), h('button.btn', { class: q.got ? 'cream' : 'green', disabled: !ok || q.got, onclick: () => { if (store.claim(i)) { sound.play('chest'); menu(); } } }, q.got ? 'Reçu' : [icon('or'), String(Q.coins)])); }),
    h('h3', {}, 'Coffre du jour'), h('div.row', {}, h('div', {}, store.freeReady() ? 'Un coffre doré t’attend, sans condition.' : 'Déjà ouvert. Le prochain arrive demain.'), h('button.btn.green', { disabled: !store.freeReady(), onclick: tap(() => { if (store.takeFree()) openChest('or'); }) }, 'Ouvrir')),
    h('h3', {}, 'Tes exploits'), h('div.stats', {}, [['Combats', st.play], ['Victoires', st.win], ['Réussite', st.play ? Math.round(100 * st.win / st.play) + ' %' : '0 %'], ['Série en cours', st.streak], ['Meilleure série', st.bestStreak], ['Record de trophées', S().best]].map(([a, b]) => h('div', {}, h('b', {}, String(b)), a))));
}
function openChest(k, then) {
  const o = store.open(k); if (!o) return then?.(); sound.play('chest');
  open([h('img.hero-img', { src: IMG['coffre-' + k], alt: '' }), h('h2', {}, CHESTS[k].name), h('div.gain', {}, h('span', {}, icon('or'), '+' + num(o.coins))), h('div.loot', {}, o.cards.map((c, i) => h('div.tile', { class: clsOf(c.id), style: { 'animation-delay': 0.15 + i * 0.12 + 's' } }, img(c.id), h('em', {}, '×' + c.n), h('span', {}, nameOf(c.id)), c.isNew && h('small', {}, 'Nouveau !')))),
    h('button.btn.green', { onclick: tap(() => shut()) }, S().chests[k] && !then ? 'Continuer' : 'Super !')], { close: false, onclose: () => { then ? then() : !game && showHome(); } });
}
function settings() {
  const o = S().opt, sw = (k, t) => h('button.sw', { role: 'switch', 'aria-checked': String(o[k]), onclick: e => { o[k] = !o[k]; e.currentTarget.setAttribute('aria-checked', String(o[k])); store.save(); sound.wake(); sound.play('tap'); } }, t, h('i'));
  const name = h('input', { id: 'nom', value: S().name, maxLength: 14, autocomplete: 'off', onchange: e => { S().name = e.target.value = cleanName(e.target.value); store.save(); if (!game) menu(); } }), q = h('select', { id: 'qualite', onchange: e => { o.quality = e.target.value; store.save(); stage.setQuality(o.quality); } }, [['auto', 'Automatique'], ['haute', 'Haute'], ['basse', 'Économe (téléphone ancien)']].map(([v, t]) => h('option', { value: v, selected: o.quality === v }, t)));
  const code = h('textarea', { id: 'code', 'aria-label': 'Code de sauvegarde', placeholder: 'Colle ici un code de sauvegarde', spellcheck: false }), msg = h('p.soft', { role: 'status' }); let sure = 0;
  open([h('h2', {}, 'Réglages'), h('label.field', {}, 'Ton nom de chef', name), sw('music', 'Musique'), sw('sfx', 'Bruitages et charabia'), sw('shake', 'Secousses de caméra'), h('label.field', {}, 'Qualité d’image', q),
    h('div.field', {}, 'Sauvegarde', code, h('div.duo', {}, h('button.btn.cream', { onclick: tap(async () => { code.value = store.export(); code.select(); try { await navigator.clipboard.writeText(code.value); msg.textContent = 'Code copié. Garde-le au chaud.'; } catch { msg.textContent = 'Code affiché : copie-le à la main.'; } }) }, 'Exporter'), h('button.btn.blue', { onclick: tap(() => { if (store.import(code.value)) { Object.assign(o, S().opt); S().opt = o; store.save(); shut(); showHome(); } else msg.textContent = 'Ce code est incomplet ou abîmé. Rien n’a changé.'; }) }, 'Importer')), msg),
    h('button.btn.red', { onclick: e => { if (!sure++) { e.currentTarget.textContent = 'Tout effacer, vraiment ?'; return; } store.reset(); Object.assign(o, S().opt); S().opt = o; shut(); tab = 'combat'; showHome(); } }, 'Effacer ma partie'),
    !store.persistent && h('p.soft', {}, 'Le stockage de cet appareil est bloqué : ta partie ne sera pas conservée. Exporte un code avant de quitter.'),
    h('p.soft', {}, `Version ${VERSION}. Aucune publicité, aucun achat, aucune donnée envoyée. Ta partie reste sur cet appareil.`)]);
}
function training() { open([h('h2', {}, 'Entraînement'), h('p', {}, 'Ni trophée perdu, ni ligue. Choisis ton voisin.'), [['facile', 'Un voisin endormi', 'green'], ['moyen', 'Un voisin correct', 'blue'], ['difficile', 'Un voisin vexé', 'red']].map(([k, t, c]) => h('button.btn', { class: c, onclick: tap(() => { shut(); start('training', { level: k }); }) }, t))]); }
function rankedIntro() {
  const ids = Object.keys(PERKS).sort(() => Math.random() - 0.5).slice(0, 4), sel = new Set(), go = h('button.btn.green', { disabled: true, onclick: tap(() => { shut(); start('ranked', { perks: [...sel] }); }) }, 'Au combat !');
  open([h('h2', {}, 'Mode classé'), h('p', {}, `${num(S().ranked)} points. Choisis 2 bonus de départ. Ton adversaire en a deux aussi.`), ids.map(id => h('button.perk', { 'aria-pressed': 'false', onclick: e => { sound.play('tap'); const b = e.currentTarget; if (sel.delete(id)) b.classList.remove('sel'); else if (sel.size < 2) { sel.add(id); b.classList.add('sel'); } b.setAttribute('aria-pressed', String(sel.has(id))); go.disabled = sel.size !== 2; } }, PERKS[id].name, h('small', {}, PERKS[id].text))), go]);
}

// ==== Combat =========================================================================
function start(mode, o = {}) {
  const foe = store.opponent(mode, o.level), me = store.army(), face = foe.army.heroes[0] || 'cogneur'; me.perks = o.perks || []; if (mode === 'ranked') foe.army.perks = Object.keys(PERKS).sort(() => Math.random() - 0.5).slice(0, 2);
  const vs = h('div.vs', {}, h('section', {}, img('foe-' + face), h('h2', {}, foe.name), h('span.f', {}, `${mode === 'training' ? 'Entraînement' : num(foe.trophies) + ' trophées'} · Hall niveau ${foe.army.hallLevel}`)), h('section', {}, img(S().heroes[0]), h('h2', {}, S().name), h('span.f', {}, `${num(S().trophies)} trophées · Hall niveau ${me.hallLevel}`)), h('b', {}, 'VS'));
  document.body.append(vs); ui.replaceChildren(); sound.play('rage'); sound.play('voice', face);
  setTimeout(() => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0], b = new Battle({ seed, sides: [me, foe.army] }), field = stage.battle(b, ARENAS[store.arena()].biome); field.noShake = !S().opt.shake; sound.mood = 'fight';
    game = { mode, o, foe, b, field, bot: new Bot(b, 1, foe.skill, seed ^ 99), acc: 0, paused: false, speed: S().opt.speed, aim: -1, tuto: !S().tuto ? 1 : 0, handKey: '', endAt: 0 }; hud(); if (game.tuto) tuto();
    vs.style.transition = 'opacity .3s'; vs.style.opacity = '0'; setTimeout(() => vs.remove(), 320);
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 900 : 1700);
}
function hud() {
  const g = game, side = (c, n) => { const hp = bar(1, '100 %'), a = h('b.hl', { title: 'Niveau du Grand Hall' }); return { el: h('div.side', { class: c }, h('div.medal', {}, img(c === 'a' ? S().heroes[0] : 'foe-' + (g.foe.army.heroes[0] || 'barbak')), a), h('div', {}, h('p', {}, n), hp)), i: hp.children[0], b: hp.children[1], a }; };
  g.ui = { a: side('a', S().name), b: side('b', g.foe.name), clock: h('div.clock', { role: 'timer' }), air: h('div.air'), gold: h('b'), tray: h('div.tray') };
  g.seen = { melee: 0, tir: 0, tank: 0 }; g.ui.mix = Object.fromEntries(Object.keys(CLASSES).map(c => [c, h('b', {}, '0')])); g.ui.mixBox = h('div.mix', { 'aria-label': 'Troupes ennemies par classe' }, h('small', {}, 'En face'), h('div', {}, Object.entries(g.ui.mix).map(([c, e]) => h('span.ct', { class: c, title: CLASSES[c].name }, icon(CLS_ICON[c]), e))));
  g.ui.time = h('span'); g.ui.army = h('small'); g.ui.clock.append(g.ui.time, g.ui.army);
  g.ui.sp = g.b.sides[0].spells.map((s, i) => { const u = h('u'), t = h('b'), e = h('button.sp', { 'aria-label': SPELLS[s.id].name, style: { '--k': SPELLS[s.id].color } }, img(s.id), u, t); e.addEventListener('pointerdown', ev => grabSpell(ev, i)); e.addEventListener('click', ev => { if (ev.detail === 0) toggleAim(i); }); return { e, u, t }; });
  const spd = h('button.ico.f', { 'aria-label': 'Vitesse de jeu', onclick: tap(() => { g.speed = g.speed === 2 ? 1 : 2; S().opt.speed = g.speed; store.save(); spd.textContent = '×' + g.speed; }) }, '×' + g.speed);
  ui.replaceChildren(h('div.hud', {}, g.ui.a.el, g.ui.clock, g.ui.b.el), h('div.tools', {}, h('button.ico', { 'aria-label': 'Pause', onclick: tap(pause) }, icon('pause')), g.ui.mixBox, h('div', {}, h('button.ico', { 'aria-label': 'Message', onclick: tap(emotes) }, icon('bulle')), spd)), g.ui.air, h('div.dock', {}, h('div.gold', { title: 'Or' }, icon('or'), g.ui.gold), h('div.spells', {}, g.ui.sp.map(s => s.e))), g.ui.tray); refresh(true);
}
function cardView(c) { // textes calculés depuis les données : la carte dit exactement ce qu'elle fait
  if (c.kind === 'building') return { cls: 'build', pic: 'bat-' + c.ref, name: BUILDINGS[c.ref].name, minis: [BASE_UNIT[c.ref], ...game.b.sides[0].cfg.deck.filter(d => UNITS[d].bld === c.ref)] };
  if (c.kind === 'unit') return { cls: UNITS[c.ref].cls, pic: c.ref, name: UNITS[c.ref].name, txt: `Nouvelle troupe, ${CLASSES[UNITS[c.ref].cls].name.toLowerCase()}`, fresh: 'Recrue', cl: UNITS[c.ref].cls };
  if (c.kind === 'hero') return { cls: 'heros', pic: c.ref, name: UNITS[c.ref].name, txt: powers(c.ref).at(-1), fresh: 'Héros', cl: UNITS[c.ref].cls };
  if (c.kind === 'buff') { const d = (c.hero ? HERO_BUFFS : UNIT_BUFFS)[c.buff]; return { cls: c.hero ? 'heros' : UNITS[c.ref].cls, pic: c.ref, name: d.name, txt: d.text, who: UNITS[c.ref].name, badge: { dmg: 'epees', hp: 'coeur', haste: 'eclair', skill: 'etoile' }[c.buff] || 'plus' }; }
  if (c.kind === 'global') return { cls: 'eco', pic: { ghp: 'tisane', gdmg: 'moustachu', gtrain: 'cochon', gspell: 'grenouille', ghall: 'bat-hall' }[c.ref], name: GLOBAL_BUFFS[c.ref].name, txt: GLOBAL_BUFFS[c.ref].text };
  if (c.kind === 'miner') return { cls: 'eco', pic: 'mineur', name: 'Mineur', txt: '+1 mineur, plus d’or' }; if (c.kind === 'tower') return { cls: 'build', pic: 'bat-tower', ...(game.b.sides[0].towers.filter(t => t.hp > 0).length < RULES.maxTowers ? { name: 'Tour de guet', txt: 'Garde l’entrée du camp' } : { name: 'Renfort de tour', txt: 'Répare et renforce une tour', badge: 'plus' }) };
  return { cls: 'eco', pic: 'bat-hall', name: 'Petit bricolage', txt: 'Le Hall récupère 8 % de vie' };
}
function refresh(force) {
  const g = game, b = g.b, me = b.sides[0], fo = b.sides[1], U = g.ui;
  [[U.a, me], [U.b, fo]].forEach(([x, s]) => { const k = s.hall.hp / s.hall.maxHp, t = Math.ceil(k * 100) + ' %'; if (x.b.textContent !== t) { x.b.textContent = t; x.i.style.width = k * 100 + '%'; } if (!x.a.textContent) x.a.textContent = s.cfg.hallLevel; });
  const left = Math.max(0, Math.ceil(b.duration - b.t)), t = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (U.time.textContent !== t) { U.time.textContent = t; if (left <= 10 && left > 0 && !b.over) sound.play('tick'); } U.clock.classList.toggle('hot', left <= 30); if (left <= 60) sound.mood = 'rush';
  const ar = `${b.army(0)} contre ${b.army(1)}`; if (U.army.textContent !== ar) U.army.textContent = ar; U.gold.textContent = Math.floor(me.gold);
  me.spells.forEach((s, i) => { const x = U.sp[i], cd = SPELLS[s.id].cd; x.u.style.setProperty('--p', s.left / cd * 100 + '%'); const n = s.left > 0 ? String(Math.ceil(s.left)) : ''; if (x.t.textContent !== n) { x.t.textContent = n; } const ok = s.left <= 0; if (ok !== x.ok) { x.ok = ok; x.e.classList.toggle('ok', ok); if (ok) sound.play('gel'); } x.e.classList.toggle('aim', g.aim === i); });
  const key = me.hand.map(c => c.key + c.cost).join() + me.stats.picks; if (force || key !== g.handKey) { g.handKey = key; U.cards = me.hand.map((c, i) => { const v = cardView(c), fill = h('i.wait'); const e = h('button.card', { class: v.cls, 'aria-label': `${v.name}${v.who ? ' pour ' + v.who : ''}, ${c.cost} or. ${v.txt || 'Construit un bâtiment'}`, onclick: () => pick(i) }, h('div.art', {}, img(v.pic), v.badge && h('b.badge', {}, icon(v.badge)), v.cl && h('b.cl', { class: v.cl }, icon(CLS_ICON[v.cl])), v.who && h('small', {}, v.who), v.fresh && h('small.fresh', {}, v.fresh)), h('span.nm', {}, v.name), v.minis ? h('div.minis', {}, v.minis.map(m => img(m))) : h('p', {}, v.txt), h('span.cost', {}, icon('or'), String(c.cost)), fill); const x = { e, c, fill, v, tag: e.querySelector('.fresh') }; hold(e, () => cardHelp(c, v)); return x; }); U.tray.replaceChildren(...U.cards.map(x => x.e)); if (g.tuto === 1) U.cards.forEach(x => x.c.kind === 'building' && x.e.classList.add('point')); }
  const fm = mix(b.units, 1), dom = dominant(fm); for (const c in fm) { const t = String(fm[c]); if (U.mix[c].textContent !== t) U.mix[c].textContent = t; }
  for (const x of U.cards) if (x.v.cl && x.tag) { const good = !!dom && CLASSES[x.v.cl].beats === dom; if (good !== x.good) { x.good = good; x.tag.textContent = good ? 'Bon choix' : x.v.fresh; x.tag.classList.toggle('good', good); } }
  U.air.classList.toggle('rush', left <= 30 && !b.over);
  for (const x of U.cards) { const poor = me.gold < x.c.cost || !b.cardUsable(me, x.c); if (poor !== x.poor) { x.poor = poor; x.e.classList.toggle('poor', poor); } x.fill.style.transform = `scaleY(${Math.max(0, 1 - me.gold / x.c.cost)})`; }
}
function pick(i) {
  const g = game; if (!g || g.paused && !g.tuto || g.b.over) return; sound.wake(); const c = g.b.sides[0].hand[i];
  if (g.tuto === 1 && c.kind !== 'building') { nope(i); return; }
  if (g.b.pick(0, i)) { sound.play('card'); if (c.ref && UNITS[c.ref]) sound.play('voice', c.ref); if (g.tuto === 1) { g.tuto = 2; tuto(); } refresh(); } else { nope(i); if (!g.b.cardUsable(g.b.sides[0], c)) toast('Tes tours sont au maximum'); }
}
// Appui long sur une carte : la fiche s'ouvre et le match attend.
function hold(e, f) {
  let t = 0, t0 = 0; const off = () => { clearTimeout(t); t0 = 0; }, show = () => { off(); if (!game || game.tuto || game.b.over || modal) return; e.held = true; f(); };
  e.addEventListener('pointerdown', ev => { off(); e.held = false; t0 = ev.timeStamp; t = setTimeout(show, 420); });
  e.addEventListener('pointerup', ev => { if (t0 && ev.timeStamp - t0 > 420) show(); else off(); }); // image lente : la durée réelle décide, pas le minuteur
  for (const k of ['pointerleave', 'pointercancel']) e.addEventListener(k, off);
  e.addEventListener('click', ev => { if (e.held) { e.held = false; ev.stopImmediatePropagation(); } }, true);
}
function wait(body) { const g = game; g.paused = true; open(body, { onclose: () => { if (game === g) g.paused = g.tuto === 1; } }); }
function unitHelp(id) { const u = UNITS[id], m = levelMult(store.level(id)), st = (a, b) => h('div', {}, h('b', {}, b), a); return [h('img.hero-img', { src: IMG[id], alt: '' }), h('h2', {}, u.name), clsTag(u.cls), h('div.stats', {}, st('Vie', num(u.hp * m)), st(u.heal ? 'Soin' : 'Dégâts', num(u.dmg * m)), st('Portée', rangeName(u.range))), duel(u.cls), powers(id).length > 0 && h('ul.pow', {}, powers(id).map(t => h('li', {}, t)))]; }
function cardHelp(c, v) { const back = h('button.btn.green', { onclick: tap(() => shut()) }, 'Reprendre'); wait([c.kind === 'buff' && h('div.note', {}, h('b', {}, v.name), ` : ${v.txt}`), UNITS[c.ref] ? unitHelp(c.ref) : [h('img.hero-img', { src: IMG[v.pic], alt: '' }), h('h2', {}, v.name), h('p', {}, c.kind === 'building' ? `${BUILDINGS[c.ref].desc}. Troupes : ${v.minis.map(m => UNITS[m].name).join(', ')}.` : c.kind === 'tower' ? `Portée ${fr(RULES.towerRange)}, touche un petit groupe. Elle se pose du côté menacé et gagne en force avec le temps.` : v.txt + '.')], back]); }
// Toucher une troupe sur le terrain : sa carte d'identité, sans arrêter le match.
function peek(x, y) {
  const g = game, p = g.field.ground(x, y + 14); let best = null, bd = 1.5; for (const u of g.b.units) { const d = Math.hypot(u.x - p.x, u.z - p.z); if (u.hp > 0 && d < bd) { bd = d; best = u; } } g.ui.air.querySelectorAll('.peek').forEach(e => e.remove()); if (!best) return;
  const u = UNITS[best.type], e = h('div.peek', { class: best.side ? 'foe' : '', role: 'status' }, IMG[best.type] && img(best.type), h('div', {}, h('b', {}, u.name), h('p', {}, `${best.side ? 'Ennemi' : 'À toi'} · ${num(best.hp)} de vie sur ${num(best.maxHp)}`), h('p', {}, 'Craint les ', clsTag(fearOf(u.cls), PLURAL[fearOf(u.cls)])))); g.ui.air.append(e); setTimeout(() => e.remove(), 3600);
}
function nope(i) { const e = game.ui.cards[i].e; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); sound.play('no'); }
function toast(t) { const a = game?.ui?.air; if (!a) return; a.querySelectorAll('.toast').forEach(x => x.remove()); const e = h('div.toast', { role: 'status' }, t); a.append(e); setTimeout(() => e.remove(), 1900); }

// Visée : toucher le sort puis le terrain, ou glisser directement du sort au terrain.
function setAim(i) { const g = game; g.aim = i; g.field.setAim(null); if (i >= 0) { g.field.setAim(g.b.sides[0].spells[i].id, null); toast(`${SPELLS[g.b.sides[0].spells[i].id].name} : touche le terrain`); } refresh(); }
function toggleAim(i) { const g = game; if (!g || g.paused || g.b.over) return; if (g.b.sides[0].spells[i].left > 0) { sound.play('no'); return; } setAim(g.aim === i ? -1 : i); }
function fire(i, x, y) { const g = game, p = g.field.ground(x, y); if (g.b.cast(0, i, p.x, p.z)) { setAim(-1); g.ui.air.querySelectorAll('.toast').forEach(e => e.remove()); if (g.tuto === 4) { g.tuto = 0; S().tuto = true; store.save(); tip(null); toast('Appui long sur une carte : sa fiche'); } return true; } return false; }
function grabSpell(ev, i) {
  ev.preventDefault(); sound.wake(); const g = game; if (!g || g.paused || g.b.over) return; if (g.b.sides[0].spells[i].left > 0) { sound.play('no'); return; }
  const sx = ev.clientX, sy = ev.clientY, el = ev.currentTarget; let drag = false; try { el.setPointerCapture(ev.pointerId); } catch { /* sans gravité */ }
  const mv = e => { if (!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 22) { drag = true; setAim(i); } if (drag) g.field.setAim(g.b.sides[0].spells[i].id, g.field.ground(e.clientX, e.clientY - 46)); };
  const end = e => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); if (game !== g) return; if (!drag) { if (e.type === 'pointerup') toggleAim(i); return; } const top = g.ui.tray.getBoundingClientRect().top; if (e.type === 'pointerup' && e.clientY - 46 < top - 30) fire(i, e.clientX, e.clientY - 46); else setAim(-1); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
canvas.addEventListener('pointerdown', e => { sound.wake(); if (!game) { const t = stage?.mode?.poke?.(e.clientX / innerWidth - 0.5); if (t && tab === 'combat') sound.play('voice', t); return; } if (game.aim < 0 && !game.paused && !game.tuto && !game.b.over) peek(e.clientX, e.clientY); if (game.aim >= 0 && !game.paused) { canvas.setPointerCapture?.(e.pointerId); game.press = true; game.field.setAim(game.b.sides[0].spells[game.aim].id, game.field.ground(e.clientX, e.clientY)); } });
canvas.addEventListener('pointermove', e => { const g = game; if (g && g.aim >= 0 && (g.press || e.pointerType === 'mouse')) g.field.setAim(g.b.sides[0].spells[g.aim].id, g.field.ground(e.clientX, e.clientY)); });
canvas.addEventListener('pointerup', e => { const g = game; if (g && g.press) { g.press = false; if (g.aim >= 0 && !g.paused) fire(g.aim, e.clientX, e.clientY); } });
canvas.addEventListener('pointercancel', () => { if (game) { game.press = false; game.aim >= 0 && game.field.setAim(game.b.sides[0].spells[game.aim].id, null); } });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (game) game.paused = true; });
canvas.addEventListener('webglcontextrestored', () => { if (game) pause(); });

function pause() { const g = game; if (!g || g.b.over || modal) return; g.paused = true; open([h('h2', {}, 'Pause goûter'), h('button.btn.green', { onclick: tap(() => shut()) }, 'Reprendre'), h('button.btn.cream', { onclick: tap(() => { shut(); g.paused = true; settings(); modal.onclose = () => { g.paused = false; g.field.noShake = !S().opt.shake; }; }) }, 'Réglages'), h('button.btn.red', { onclick: tap(() => { modal.onclose = null; shut(); g.b.sides[0].hall.hp = 0; g.paused = false; g.quit = true; }) }, g.mode === 'training' ? 'Quitter' : 'Abandonner (compte comme une défaite)')], { onclose: () => { g.paused = g.tuto === 1; } }); }
function emotes() { const g = game; if (modal) return; open([h('h2', {}, 'Dis-le avec la bouche'), EMOTES.map(t => h('button.btn.cream', { onclick: () => { shut(); say('a', t); if (Math.random() < 0.6) setTimeout(() => game === g && say('b', EMOTES[Math.floor(Math.random() * EMOTES.length)]), 900 + Math.random() * 1500); } }, t))]); }
function say(c, t) { const a = game?.ui?.air; if (!a) return; a.querySelectorAll('.bub.' + c).forEach(x => x.remove()); const e = h('div.bub', { class: c }, t); a.append(e); sound.last.voice = 0; sound.play('voice', c === 'a' ? S().heroes[0] : game.foe.army.heroes[0]); setTimeout(() => e.remove(), 2600); }

// ---- Première partie guidée ----
function tip(t) { const a = game.ui.air; a.querySelectorAll('.tip').forEach(x => x.remove()); if (t) a.append(h('div.tip', { role: 'status' }, img('mamie'), h('div', {}, t, h('br'), h('button', { onclick: tap(() => { const g = game; g.tuto = 0; g.paused = false; S().tuto = true; store.save(); tip(null); refresh(true); }) }, 'Je connais, passer')))); }
function tuto() {
  const g = game; if (g.tuto === 1) { g.paused = true; tip('Bienvenue, petit chef ! Touche une carte de bâtiment qui brille. Elle entraînera des troupes toute seule.'); }
  if (g.tuto === 2) { g.paused = false; g.tt = 0; tip('Parfait. Tes mineurs rapportent l’or. Dès que tu en as assez, prends une autre carte : les bâtiments d’abord !'); }
  if (g.tuto === 3) tip('Les tireurs battent la mêlée, la mêlée bat les costauds, les costauds battent les tireurs. Mélange tes troupes.');
  if (g.tuto === 4) { tip('Ton canard céleste est prêt ! Glisse-le sur les mineurs d’en face, en haut à gauche : plus d’or pour eux.'); g.ui.sp[0].e.classList.add('point'); }
}

const BARKS = { bagarre: 'Hutte à bagarre ouverte !', tir: 'Stand de tir ouvert !', menagerie: 'Ménagerie ouverte !', mystique: 'Cabane mystique ouverte !' };
function onEvent(e) {
  const g = game; g.field.event(e); switch (e.t) {
    case 'hit': case 'crash': case 'whirl': sound.play('hit'); break; case 'shot': sound.play('shot'); break; case 'bolt': sound.play('bolt'); break; case 'death': sound.play('death'); break; case 'gold': if (!e.side) sound.play('gold'); break; case 'spawn': if (e.side) g.seen[UNITS[e.unit].cls]++; if (!e.side) { sound.play('spawn'); if (Math.random() < 0.25) sound.play('voice', e.unit); } break; case 'built': if (!e.side) sound.play('built'); break;
    case 'cast': if (e.spell === 'meteore') sound.play('meteore'); if (e.side) toast(`${g.foe.name} : ${SPELLS[e.spell].name} !`); break; case 'boom': sound.play(e.spell === 'meteore' ? 'duck' : e.spell); break;
    case 'hero': toast(e.side ? `Héros adverse : ${UNITS[e.unit].name}` : `${UNITS[e.unit].name} arrive !`); sound.last.voice = 0; sound.play('voice', e.unit); break; case 'ruin': sound.play('ruin'); break;
  }
}
function tick(dt) {
  const g = game; if (!g) return; if (g.paused) return; if (!g.b.over) {
    g.acc += Math.min(dt, 0.1) * g.speed; let n = 0; while (g.acc >= TICK && n++ < 8 && !g.b.over) { g.acc -= TICK; if (!g.quit) g.bot.step(TICK); g.b.step(); g.b.drain().forEach(onEvent); } refresh();
    if (g.tuto === 2 && (g.tt += dt * g.speed) > 13) { g.tuto = 3; tuto(); g.tt = 0; } if (g.tuto === 3 && g.b.sides[0].spells[0].left <= 0) { g.tuto = 4; tuto(); }
  } else if (!g.endAt) { g.endAt = 1.9; g.aim >= 0 && setAim(-1); tip(null); const w = g.b.over.winner; if (w === 1) { sound.play('ruin'); } } else if ((g.endAt -= dt) < 0 && !g.done) { g.done = true; result(); }
}
function result() {
  const g = game, o = g.b.over, win = o.winner === 0 ? 1 : o.winner === 1 ? 0 : -1, st = g.b.sides[0].stats; S().tuto = true; const k0 = store.nextSkill(), r = store.finish(g.mode, win, st, easyWin(g.b)), softer = g.mode === 'normal' && store.nextSkill() < k0; sound.play(win === 1 ? 'win' : 'lose'); sound.mood = 'home';
  const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n)), why = g.quit ? 'Tu as rendu les armes. Et la poêle.' : o.ko ? win === 1 ? 'Le Grand Hall adverse est en miettes.' : 'Ton Grand Hall a besoin d’un sérieux coup de peinture.' : win === -1 ? 'Égalité parfaite. Personne ne fait la vaisselle.' : win === 1 ? 'Temps écoulé : ton Hall tient mieux debout.' : 'Temps écoulé : ton Hall a pris plus de coups.';
  const leave = again => { const m = modal; m.onclose = null; shut(); const next = () => { if (again) start(g.mode === 'ranked' ? 'normal' : g.mode, g.o); else showHome(); }; if (r.arenaUp) arenaUp(r.arenaUp, next); else next(); };
  open([h('div.ban', { class: win === 1 ? 'w' : 'l' }, win === 1 ? 'Victoire !' : win === 0 ? 'Aïe aïe aïe…' : 'Match nul'), h('img.hero-img', { src: IMG[win === 1 ? S().heroes[0] : 'foe-' + (g.foe.army.heroes[0] || 'cogneur')], alt: '' }), h('p', {}, why),
    h('div.gain', {}, r.trophies !== 0 && h('span', {}, icon('trophee'), sg(r.trophies)), r.ranked !== 0 && h('span', {}, 'Classé ' + sg(r.ranked)), h('span', {}, icon('or'), '+' + r.coins), r.league > 0 && h('span', {}, `Ligue +${r.league}`), r.chest && h('span', {}, CHESTS[r.chest].name)),
    win !== 1 && !g.quit && h('div.note', {}, h('b', {}, 'Conseil : '), advice(g.b, g.seen), softer && ' Le prochain voisin sera plus tendre.'),
    h('div.stats', {}, [['Troupes vaincues', st.kills], ['Mineurs écrasés', st.miners], ['Or récolté', num(st.gold)]].map(([a, b]) => h('div', {}, h('b', {}, String(b)), a))), h('div.duo', {}, h('button.btn.cream', { onclick: tap(() => leave(false)) }, 'Accueil'), h('button.btn.green', { onclick: tap(() => leave(true)) }, g.mode === 'ranked' ? 'Combat' : 'Rejouer'))], { close: false });
}
function arenaUp(a, next) { sound.play('win'); const news = [...TROOPS, ...HEROES, ...Object.keys(SPELLS)].filter(id => arenaOf(id) === a); open([h('h2', {}, 'Nouvelle arène !'), h('p', {}, ARENAS[a].name), h('div.loot', {}, news.map(id => h('div.tile', { class: clsOf(id) }, img(id), h('span', {}, nameOf(id))))), h('p.soft', {}, 'Un coffre géant t’attend à l’accueil. Passe par l’armée pour choisir tes nouvelles cartes.'), h('button.btn.green', { onclick: tap(() => shut()) }, 'En avant !')], { close: false, onclose: next }); }

// ==== Clavier, retour Android, cycle de vie =====================================================
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea,select')) return; const k = e.key.toLowerCase(); if (k === 'escape') { back(); return; } if (!game || modal) return; if ('123'.includes(k) && k) pick(+k - 1); else if (k === 'a' || k === 'q') toggleAim(0); else if (k === 'z' || k === 'w') toggleAim(1); });
function back() { if (modal) { if (modal.close) shut(); return true; } if (game) { if (game.aim >= 0) setAim(-1); else pause(); return true; } if (tab !== 'combat') { tab = 'combat'; menu(); return true; } return false; }
window.tepBack = back; // appelé par le bouton retour de l'application Android
document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.sleep(); store.save(); if (game && !game.b.over && !game.tuto) pause(); } else if (S().opt.music || S().opt.sfx) sound.wake(); });
addEventListener('contextmenu', e => e.preventDefault());
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => stage?.size(), 60); });

// ==== Démarrage ==============================================================================
(async () => {
  try { stage = new Stage(canvas); } catch { $('msg').textContent = 'Ce téléphone ne sait pas afficher la 3D (WebGL). Mets à jour « Android System WebView » ou le navigateur.'; return; }
  const list = [...Object.keys(UNITS).filter(u => UNITS[u].bld), 'mineur'].map(id => [id, 'unit']);
  for (const b of ['hall', ...Object.keys(BUILDINGS), 'tower']) list.push(['bat-' + b, b, TEAM[0]]); list.push(['massues', 'icMassues'], ['coupe', 'icTrophee'], ['parchemin', 'icParchemin'], ['meteore', 'canard'], ['pluie', 'icPluie'], ['rage', 'icRage'], ['gel', 'icGel'], ['calin', 'icCalin']); for (const [k, c] of [['bois', '#a9a49b'], ['or', '#ffc43a'], ['geant', '#37b2f5']]) list.push(['coffre-' + k, 'coffrePlein', c]);
  IMG = await stage.portraits(list, k => { $('bar').style.width = k * 88 + '%'; }); Object.assign(IMG, await stage.portraits(HEROES.map(id => ['foe-' + id, 'unit', 1, id])));
  stage.setQuality(S().opt.quality); await document.fonts?.ready; $('bar').style.width = '100%'; showHome(); $('load').classList.add('out'); setTimeout(() => $('load').remove(), 500);
  let last = performance.now(); const loop = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; requestAnimationFrame(loop); if (document.hidden) return; tick(dt); stage.frame(game?.paused ? 0 : dt * (game && !game.b.over ? Math.sqrt(game.speed) : 1)); }; requestAnimationFrame(loop);
  window.__tep = { get game() { return game; }, store, stage }; // lecture pour les tests
})();
