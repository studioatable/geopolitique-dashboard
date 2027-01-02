// Fiches et conseils. Tout est calculé depuis les données du jeu : une fiche ne peut pas contredire le combat.
import { UNITS, CLASSES, RULES as R } from './data.js';
export const fr = (n, d = 2) => String(+n.toFixed(d)).replace('.', ',');
export const CLS_ICON = { melee: 'epees', tir: 'cible', tank: 'bouclier' };
export const PLURAL = { melee: 'troupes de mêlée', tir: 'tireurs', tank: 'costauds' };
export const fearOf = cls => Object.keys(CLASSES).find(k => CLASSES[k].beats === cls);
const pct = k => Math.round(k * 100) + ' %';
export const speedName = v => v >= 2.3 ? 'Très rapide' : v >= 1.7 ? 'Rapide' : v >= 1.4 ? 'Normale' : 'Lente';
export const rangeName = r => r < 2 ? 'Contact' : fr(r);

export function powers(id) {
  const u = UNITS[id], p = [], n = UNITS[u.summon]?.name.toLowerCase();
  if (u.fly) p.push('Vole : hors de portée des coups de contact');
  if (u.shield) p.push(`Encaisse ${pct(1 - u.shield)} de dégâts en moins à distance`);
  if (u.fury) p.push(`Chaque coup accélère les suivants, jusqu’à +80 %`);
  if (u.whirl) p.push('Frappe tous les ennemis autour');
  if (u.knock) p.push('Repousse les troupes touchées');
  if (u.splash) p.push('Touche un groupe');
  if (u.chain) p.push(`Son éclair rebondit sur ${u.chain} cibles`);
  if (u.slow) p.push(`Ralentit sa cible pendant ${fr(u.slow)} s`);
  if (u.antiair) p.push(`+${pct(u.antiair - 1)} de dégâts contre les volants`);
  if (u.charge) p.push(`Premier coup × ${fr(u.charge)}`);
  if (u.onlyBld) p.push('Ignore les troupes, fonce sur les tours et le Hall');
  if (u.siege) p.push(`Dégâts × ${fr(u.siege)} contre tours et Hall`);
  if (u.heal) p.push('Soigne les alliés, n’attaque pas');
  if (u.summonCd) p.push(`Appelle ${u.summonN} renforts toutes les ${u.summonCd} s : ${n}`);
  const s = { spin: 'Tourbillon de 3 s', loups: 'Appelle 2 louveteaux', baillement: 'Endort les ennemis proches 1,6 s', essaim: 'Pique 5 ennemis', releve: 'Relève 3 squelettes' }[u.skill];
  if (s) p.push(`${s}, toutes les ${u.skillCd} s`);
  return p;
}
// Composition d'une armée par classe, et classe dominante (au moins 3 troupes et 45 % du total).
export function mix(units, side) { const c = { melee: 0, tir: 0, tank: 0 }; for (const u of units) if (u.side === side && u.hp > 0) c[UNITS[u.type].cls]++; return c; }
export function dominant(c) { const n = c.melee + c.tir + c.tank, k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return c[k] >= 3 && c[k] / n >= 0.45 ? k : null; }

// Un seul conseil après une défaite : la cause la plus coûteuse d'abord.
export function advice(b, seen) {
  const me = b.sides[0], foe = b.sides[1], d = dominant(seen);
  if (me.buildings.length < 3) return `Tu as fini avec ${me.buildings.length} bâtiment${me.buildings.length > 1 ? 's' : ''}. Vises-en 3 ou 4 : ils entraînent tes troupes sans arrêt.`;
  if (me.stats.gold < foe.stats.gold * 0.75) return 'Ton voisin a récolté bien plus d’or. Prends un mineur tôt et protège les tiens.';
  if (d) return `Ton voisin a surtout envoyé des ${PLURAL[d]}. Réponds avec des ${PLURAL[fearOf(d)]}.`;
  if (me.stats.spells < 3) return `Tu as lancé ${me.stats.spells} sort${me.stats.spells > 1 ? 's' : ''}. Lance-les dès qu’ils brillent : ils sont gratuits.`;
  if (!me.stats.heroes) return 'Ton héros n’est jamais venu. Garde 200 pièces d’or pour lui après ton deuxième bâtiment.';
  return 'Garde une tour pour les moments où l’ennemi approche de ton camp : elle touche un groupe entier.';
}
