// Toutes les données du jeu. Aucune logique ici : sim.js lit ces tables.
export const VERSION = '1.1.0';

// ---- Règles du match -------------------------------------------------------
export const RULES = {
  duration: 300, startGold: 110, hallHp: 7000, homeZ: 13, halfWidth: 6,
  minerHp: 100, minerCarry: 11, minerSpeed: 2.3, mineTime: 1.5, minerRespawn: 7, startMiners: 3, maxMiners: 8,
  buildTime: 4, maxTowers: 2,
  // Tours : elles se renforcent avec la durée du match, touchent un petit groupe et montent jusqu'au niveau 3.
  towerBuild: 2, towerHp: 1700, towerDmg: 60, towerRange: 6.8, towerCd: 1, towerSplash: 1.5, towerGrow: 0.3, towerLvl: 0.5, towerMax: 3,
  armyCap: 32, strong: 1.45, weak: 0.75, vsBuilding: 0.2, home: 0.7, homeR: 6, heroTrain: 30, heroFirst: 10,
};
export const COST = { building: 100, tower: 100, miner: 70, minerStep: 25, hero: 200, global: 95, snack: 60,
  unit: { commun: 75, rare: 85, epique: 95 }, buff: 80, heroBuff: 110 };

// Pierre-feuille-ciseaux : chaque classe bat la suivante.
export const CLASSES = {
  tir:   { name: 'Tireur', beats: 'melee', color: '#2f9e6e' },
  melee: { name: 'Mêlée', beats: 'tank', color: '#e2572b' },
  tank:  { name: 'Costaud', beats: 'tir', color: '#3a6fd8' },
};
export const RARITY = { commun: 'Commun', rare: 'Rare', epique: 'Épique', heros: 'Héros' };

export const BUILDINGS = {
  bagarre:   { name: 'Hutte à bagarre', desc: 'Entraîne la mêlée' },
  tir:       { name: 'Stand de tir', desc: 'Entraîne les tireurs' },
  menagerie: { name: 'Ménagerie', desc: 'Entraîne les grosses bêtes' },
  mystique:  { name: 'Cabane mystique', desc: 'Entraîne les bizarres' },
};

const U = (id, name, bld, cls, rarity, arena, s, desc) => ({ id, name, bld, cls, rarity, arena, desc,
  hp: 500, dmg: 40, cd: 1, range: 0.5, speed: 1.5, train: 5, count: 1, r: 0.42, ...s });

// range : distance entre les bords des deux unités. cd : secondes entre deux coups.
export const UNITS = Object.fromEntries([
  U('cogneur', 'Cogneur', 'bagarre', 'melee', 'commun', 0, { hp: 560, dmg: 46, cd: 0.9 }, 'Tape d’abord, réfléchit le lendemain.'),
  U('poele', 'Porte-poêle', 'bagarre', 'melee', 'commun', 0, { hp: 950, dmg: 38, cd: 1, speed: 1.3, train: 5.5, shield: 0.5 }, 'Sa poêle arrête la moitié des dégâts des tireurs. Elle sent encore l’omelette.'),
  U('mamie', 'Mamie gourdin', 'bagarre', 'melee', 'rare', 2, { hp: 760, dmg: 47, cd: 0.95, speed: 1.7, train: 5, fury: 0.08 }, 'Chaque coup la met un peu plus en colère : elle frappe de plus en plus vite.'),
  U('moustachu', 'Moustachu toupie', 'bagarre', 'melee', 'epique', 5, { hp: 1150, dmg: 66, cd: 1.15, train: 6.5, whirl: 1.5, r: 0.5 }, 'Tourne sur lui-même et touche tout autour. A souvent mal au cœur.'),

  U('caillou', 'Lance-cailloux', 'tir', 'tir', 'commun', 0, { hp: 200, dmg: 44, cd: 1, range: 5, proj: 'pierre' }, 'Ne vise pas très bien, mais vise beaucoup.'),
  U('sarbacane', 'Sarbacane', 'tir', 'tir', 'commun', 1, { hp: 230, dmg: 46, cd: 1.1, range: 5.2, train: 5, proj: 'dard', slow: 2 }, 'Ses fléchettes ralentissent la cible de 40 % pendant 2 s.'),
  U('piment', 'Jeteuse de piments', 'tir', 'tir', 'rare', 3, { hp: 260, dmg: 58, cd: 1.6, range: 4.6, train: 6, proj: 'piment', splash: 1.4 }, 'Ses bocaux explosent en zone. Cuisine non recommandée.'),
  U('harpon', 'Harponneur', 'tir', 'tir', 'epique', 6, { hp: 300, dmg: 170, cd: 2, range: 6.5, train: 6.5, proj: 'harpon', antiair: 1.6 }, 'Tire de très loin et adore les cibles volantes : 60 % de dégâts en plus.'),

  U('cochon', 'Pilote de cochon', 'menagerie', 'tank', 'commun', 0, { hp: 760, dmg: 48, cd: 1.1, speed: 2.5, train: 6, charge: 2.5, r: 0.5 }, 'Premier coup lancé à pleine vitesse : dégâts multipliés par 2,5. Le cochon n’a pas le permis.'),
  U('tortue', 'Tortue bélier', 'menagerie', 'tank', 'commun', 1, { hp: 1750, dmg: 130, cd: 1.5, speed: 1.05, train: 7.5, siege: 2, onlyBld: true, r: 0.62 }, 'Ignore les troupes, fonce sur les bâtiments et y fait double dégâts. Enfin, fonce…'),
  U('ptero', 'Ptéro-livreur', 'menagerie', 'tir', 'rare', 4, { hp: 580, dmg: 66, cd: 1.2, range: 4, speed: 1.9, train: 6.5, fly: true, proj: 'colis', r: 0.45 }, 'Vole : la mêlée et les costauds ne l’attrapent pas. Livre ses colis sur les têtes.'),
  U('mammouth', 'Mammouth enrhumé', 'menagerie', 'tank', 'epique', 7, { hp: 2700, dmg: 125, cd: 1.8, speed: 1, train: 10, whirl: 1.7, knock: 1.2, r: 0.85 }, 'Ses éternuements touchent en zone et font reculer tout le monde.'),

  U('chamane', 'Chamane statique', 'mystique', 'tir', 'commun', 0, { hp: 260, dmg: 42, cd: 1.5, range: 4.6, train: 6.5, chain: 3 }, 'Son éclair rebondit sur trois ennemis. Ses cheveux aussi.'),
  U('tisane', 'Docteur Tisane', 'mystique', 'tir', 'commun', 2, { hp: 320, dmg: 60, cd: 1.1, range: 4.5, train: 6, heal: true }, 'Soigne l’allié le plus abîmé. Recette familiale, goût chaussette.'),
  U('pasteque', 'Catapulte à pastèques', 'mystique', 'tank', 'rare', 4, { hp: 620, dmg: 112, cd: 3, range: 7.5, speed: 1, train: 9, proj: 'pasteque', splash: 1.6, siege: 1.8, r: 0.65 }, 'Très longue portée, dégâts de zone, 80 % de plus sur les bâtiments.'),
  U('grenouille', 'Sorcière aux grenouilles', 'mystique', 'tir', 'epique', 8, { hp: 420, dmg: 48, cd: 1.3, range: 4.8, train: 8, proj: 'bulle', summon: 'tetard', summonN: 2, summonCd: 8 }, 'Invoque deux grenouilles de combat toutes les 8 s. Coa ?'),

  U('barbak', 'Chef Barbak', 'heros', 'melee', 'heros', 0, { hp: 4800, dmg: 150, cd: 1, speed: 1.5, train: 30, r: 0.7, skill: 'spin', skillCd: 7 }, 'Toutes les 7 s, tournoie pendant 3 s et fauche la foule.'),
  U('oracle', 'Oracle Lunette', 'heros', 'tir', 'heros', 1, { hp: 1900, dmg: 105, cd: 1.3, range: 5.5, speed: 1.3, train: 30, r: 0.55, proj: 'etoile', splash: 1.2, skill: 'loups', skillCd: 11, summon: 'louveteau' }, 'Reste à l’arrière et appelle deux louveteaux toutes les 11 s.'),
  U('sieste', 'Maître Sieste', 'heros', 'tank', 'heros', 3, { hp: 6200, dmg: 105, cd: 1.5, speed: 1.15, train: 30, r: 0.85, skill: 'baillement', skillCd: 8 }, 'Un paresseux géant. Son bâillement endort les ennemis proches pendant 1,6 s.'),
  U('abeille', 'Reine Bzz', 'heros', 'tir', 'heros', 6, { hp: 2100, dmg: 85, cd: 0.9, range: 4.2, speed: 1.9, train: 30, r: 0.55, fly: true, proj: 'miel', slow: 1.5, skill: 'essaim', skillCd: 9 }, 'Vole, englue ses cibles et lâche un essaim qui pique cinq ennemis.'),
  U('osselet', 'Comte Osselet', 'heros', 'tir', 'heros', 8, { hp: 2600, dmg: 95, cd: 1.3, range: 5, speed: 1.3, train: 30, r: 0.55, proj: 'os', skill: 'releve', skillCd: 9, summon: 'squelette' }, 'Relève trois squelettes toutes les 9 s. Très poli, zéro muscle.'),

  // Invocations : jamais dans les cartes.
  U('tetard', 'Grenouille de combat', null, 'melee', 'commun', 0, { hp: 230, dmg: 26, cd: 0.8, speed: 2, r: 0.3, token: 14 }, ''),
  U('louveteau', 'Louveteau', null, 'melee', 'commun', 0, { hp: 420, dmg: 42, cd: 0.8, speed: 2.5, r: 0.36, token: 18 }, ''),
  U('squelette', 'Squelette', null, 'melee', 'commun', 0, { hp: 300, dmg: 36, cd: 0.9, speed: 1.6, r: 0.36, token: 16 }, ''),
].map(u => [u.id, u]));

export const BASE_UNIT = { bagarre: 'cogneur', tir: 'caillou', menagerie: 'cochon', mystique: 'chamane' };
export const TROOPS = Object.values(UNITS).filter(u => u.bld && u.bld !== 'heros').map(u => u.id);
export const HEROES = Object.values(UNITS).filter(u => u.bld === 'heros').map(u => u.id);

export const SPELLS = {
  meteore: { name: 'Canard céleste', arena: 0, cd: 30, r: 2, delay: 0.9, dmg: 340, color: '#ffc21a', desc: 'Un canard de bain géant tombe du ciel. Gros dégâts immédiats. Idéal sur les mineurs.' },
  pluie:   { name: 'Pluie de piments', arena: 1, cd: 35, r: 2.6, delay: 0.5, dot: 66, dur: 5, color: '#ff5a2a', desc: 'Brûle la zone pendant 5 s. Parfait contre un groupe qui ne bouge pas.' },
  rage:    { name: 'Coup de sang', arena: 0, cd: 30, r: 3.2, delay: 0.2, dur: 7, ally: true, color: '#ff3d7f', desc: 'Tes troupes frappent 50 % plus fort et 40 % plus vite pendant 7 s.' },
  gel:     { name: 'Coup de froid', arena: 2, cd: 35, r: 2.8, delay: 0.2, dur: 5, color: '#58c8ff', desc: 'Gèle troupes, mineurs et tours ennemis pendant 5 s.' },
  calin:   { name: 'Câlin collectif', arena: 3, cd: 32, r: 3.2, delay: 0.2, dur: 5, hot: 260, ally: true, color: '#7ee05a', desc: 'Soigne tes troupes dans la zone pendant 5 s.' },
};

export const UNIT_BUFFS = {
  dmg:   { name: 'Gros bras', stat: 'dmg', val: 0.6, text: '+60 % de dégâts' },
  hp:    { name: 'Triple goûter', stat: 'hp', val: 0.5, text: '+50 % de vie' },
  haste: { name: 'Café serré', stat: 'haste', val: 0.35, text: 'Frappe 35 % plus vite' },
  count: { name: 'Copain bonus', stat: 'count', val: 1, text: '+1 unité par fournée' },
};
export const HERO_BUFFS = {
  dmg:   { name: 'Gros bras', stat: 'dmg', val: 0.6, text: '+60 % de dégâts' },
  hp:    { name: 'Triple goûter', stat: 'hp', val: 0.5, text: '+50 % de vie' },
  skill: { name: 'Toujours en forme', stat: 'skill', val: 0.4, text: 'Pouvoir 40 % plus fréquent' },
};
export const GLOBAL_BUFFS = {
  ghp:    { name: 'Soupe de mamie', text: 'Armée : +20 % de vie' },
  gdmg:   { name: 'Cri de ralliement', text: 'Armée : +15 % de dégâts' },
  gtrain: { name: 'Coach sportif', text: 'Entraînement : +20 %' },
  gspell: { name: 'Livre de sorts', text: 'Sorts rechargés 20 % plus vite' },
  ghall:  { name: 'Ravalement', text: 'Le Grand Hall récupère 20 % de sa vie' },
};
// Bonus de départ du mode classé.
export const PERKS = {
  mineurs: { name: 'Coup de pioche', text: 'Commence avec 2 mineurs de plus' },
  or:      { name: 'Tirelire', text: 'Commence avec 120 or de plus' },
  hall:    { name: 'Murs épais', text: 'Grand Hall : +20 % de vie' },
  sorts:   { name: 'Sorts tièdes', text: 'Les sorts démarrent à moitié chargés' },
  gard:    { name: 'Voisin vigilant', text: 'Commence avec une tour de guet' },
  melee:   { name: 'Club de bagarre', text: 'Mêlée : +20 % de vie' },
  tir:     { name: 'Nouvelles lunettes', text: 'Tireurs : +15 % de dégâts' },
  tank:    { name: 'Double ration', text: 'Costauds : +20 % de vie' },
  hero:    { name: 'Héros matinal', text: 'Héros entraînés 35 % plus vite' },
};

// ---- Méta-jeu ----------------------------------------------------------------
export const ARENAS = [
  { name: 'Prairie des premiers bobos', at: 0, biome: 'prairie' },
  { name: 'Plage aux coquillages', at: 120, biome: 'plage' },
  { name: 'Forêt des champignons', at: 260, biome: 'foret' },
  { name: 'Désert du mirage', at: 420, biome: 'desert' },
  { name: 'Banquise glissante', at: 600, biome: 'neige' },
  { name: 'Canyon des échos', at: 800, biome: 'canyon' },
  { name: 'Marais qui gargouille', at: 1020, biome: 'marais' },
  { name: 'Volcan de bonne humeur', at: 1260, biome: 'volcan' },
  { name: 'Vallée des bonbons', at: 1520, biome: 'bonbon' },
  { name: 'Lune de fromage', at: 1800, biome: 'lune' },
];
export const MAX_LEVEL = 15;
export const LEVEL_STEP = 0.08; // +8 % de vie et de dégâts par niveau
export const levelMult = l => 1 + LEVEL_STEP * (l - 1);
// Cartes et pièces pour passer du niveau i+1 au niveau i+2
export const UP_CARDS = [2, 4, 6, 10, 15, 22, 30, 40, 55, 70, 90, 115, 145, 180];
export const UP_COINS = [40, 80, 140, 220, 320, 450, 620, 850, 1100, 1400, 1800, 2300, 2900, 3600];
export const RARITY_WEIGHT = { commun: 1, rare: 0.6, epique: 0.35, heros: 0.25 };
export const CHESTS = {
  bois:  { name: 'Coffre en bois', cards: 8, kinds: 3, coins: [60, 90] },
  or:    { name: 'Coffre doré', cards: 18, kinds: 4, coins: [130, 190] },
  geant: { name: 'Coffre géant', cards: 42, kinds: 6, coins: [320, 450] },
};
export const LEAGUES = ['Bois', 'Bronze', 'Argent', 'Or', 'Cristal', 'Légende'];
export const RANKED_LEVEL = 6; // niveau de chef requis pour le mode classé
export const EMOTES = ['Salut voisin !', 'Oups…', 'Même pas mal !', 'Bien joué !', 'Grrrr !', 'C’est l’heure de la sieste'];
export const BOT_NAMES = ['Gronk', 'Bidule', 'Tata Roche', 'Zigoto', 'Pépin', 'Croquette', 'Boulon', 'Moumoute', 'Patatras', 'Grelot', 'Fripouille', 'Tonton Silex', 'Biscotte', 'Ronchon', 'Pistache', 'Zouzou', 'Caboche', 'Mirabelle', 'Ouragan', 'Chaussette', 'Rutabaga', 'Galipette', 'Dédé Massue', 'Truffe', 'Cornichon', 'Babouche', 'Flocon', 'Turlututu', 'Ragoût', 'Pompon'];
export const QUESTS = {
  win:    { text: 'Gagner {n} combats', n: 2, coins: 120 },
  play:   { text: 'Jouer {n} combats', n: 3, coins: 80 },
  miners: { text: 'Écraser {n} mineurs avec des sorts', n: 8, coins: 120 },
  kills:  { text: 'Vaincre {n} troupes', n: 60, coins: 100 },
  build:  { text: 'Construire {n} bâtiments', n: 6, coins: 90 },
  hero:   { text: 'Appeler {n} héros', n: 3, coins: 110 },
  spell:  { text: 'Lancer {n} sorts', n: 12, coins: 90 },
  up:     { text: 'Améliorer {n} cartes', n: 2, coins: 100 },
};
