// Fabrique de DOM. Tout texte passe par textContent : aucun HTML n'est jamais interprété.
export function h(tag, props = {}, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' '); if (t === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') for (const [a, b] of Object.entries(v)) e.style.setProperty(a, b); else if (k === 'class') e.className += ' ' + v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false).map(x => typeof x === 'string' ? x.replace(/ ([:;!?%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : x)); return e;
}
const PATHS = {
  or: [['circle', { cx: 12, cy: 12, r: 10, fill: '#ffc43a', stroke: '#8a5200', 'stroke-width': 2 }], ['circle', { cx: 12, cy: 12, r: 6, fill: '#ffe07a', stroke: '#d98f00', 'stroke-width': 1.5 }]],
  trophee: [['path', { d: 'M6 3h12v6a6 6 0 0 1-12 0zM6 5H2v2a4 4 0 0 0 4 4M18 5h4v2a4 4 0 0 1-4 4', fill: '#ffc43a', stroke: '#8a5200', 'stroke-width': 2 }], ['path', { d: 'M10 15h4l1 4h-6zM7 19h10v3H7z', fill: '#c97b1c' }]],
  epees: [['path', { d: 'M4 3l12 12M20 3L8 15M3 16l5 5M21 16l-5 5M6 18l-3 3M18 18l3 3', fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }]],
  cartes: [['rect', { x: 3, y: 5, width: 11, height: 15, rx: 2.5, fill: 'currentColor', transform: 'rotate(-10 8 12)' }], ['rect', { x: 10, y: 4, width: 11, height: 15, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, transform: 'rotate(9 15 12)' }]],
  liste: [['path', { d: 'M4 6l2 2 3-4M4 13l2 2 3-4M4 20l2 2 3-4M12 6h9M12 13h9M12 20h9', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
  roue: [['path', { d: 'M12 1.5l2 3.2 3.700-.8.8 3.700 3.200 2-2 2.400 2 2.400-3.200 2-.8 3.700-3.700-.8-2 3.200-2-3.200-3.700.8-.8-3.700-3.200-2 2-2.400-2-2.400 3.200-2 .8-3.700 3.700.8z', fill: 'currentColor' }], ['circle', { cx: 12, cy: 12, r: 3.6, fill: '#4a2413' }]],
  pause: [['path', { d: 'M8 5v14M16 5v14', stroke: 'currentColor', 'stroke-width': 4.5, 'stroke-linecap': 'round' }]],
  bulle: [['path', { d: 'M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', fill: 'currentColor' }], ['path', { d: 'M8 10.500h.01M12 10.500h.01M16 10.500h.01', stroke: '#4a2413', 'stroke-width': 3, 'stroke-linecap': 'round' }]],
  croix: [['path', { d: 'M6 6l12 12M18 6L6 18', stroke: 'currentColor', 'stroke-width': 4, 'stroke-linecap': 'round' }]],
  coeur: [['path', { d: 'M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z', fill: 'currentColor' }]],
  eclair: [['path', { d: 'M14 1L4 14h6l-2 9 11-14h-7z', fill: 'currentColor' }]],
  etoile: [['path', { d: 'M12 1.500l3.200 6.800 7.300.9-5.400 5 1.500 7.300-6.600-3.700-6.600 3.700 1.500-7.300-5.400-5 7.300-.9z', fill: 'currentColor' }]],
  plus: [['path', { d: 'M12 20V6M6 11l6-6 6 6', fill: 'none', stroke: 'currentColor', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]],
  cible: [['circle', { cx: 12, cy: 12, r: 9, fill: 'none', stroke: 'currentColor', 'stroke-width': 3 }], ['circle', { cx: 12, cy: 12, r: 3.4, fill: 'currentColor' }]],
  bouclier: [['path', { d: 'M12 2l9 3v6c0 6-4 9.500-9 11.500C7 20.500 3 17 3 11V5z', fill: 'currentColor' }]],
  info: [['path', { d: 'M12 10.500v8.500M12 4.800v.1', fill: 'none', stroke: 'currentColor', 'stroke-width': 4.6, 'stroke-linecap': 'round' }]],
  cadenas: [['path', { d: 'M7 11V8a5 5 0 0 1 10 0v3', fill: 'none', stroke: 'currentColor', 'stroke-width': 3 }], ['rect', { x: 4, y: 10, width: 16, height: 11, rx: 3, fill: 'currentColor' }]],
};
export function icon(n) { const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const [t, a] of PATHS[n]) { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); s.append(e); } return s; }
export const bar = (k, label) => h('div.bar', {}, h('i', { style: { width: Math.max(0, Math.min(1, k)) * 100 + '%' } }), label !== undefined && h('b', {}, String(label)));
