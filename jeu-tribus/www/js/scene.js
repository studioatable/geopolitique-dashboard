// Rendu 3D : champ de bataille, scène d'accueil et portraits. Ne modifie jamais l'état du combat.
import * as T from '../vendor/three.module.min.js';
import { MODEL, PROP, BIOME, RIVER, TEAM, bake, clay } from './models.js';
import { UNITS, SPELLS, RULES as R } from './data.js';
import { rng } from './sim.js';

const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), LOW = 0.6, LEAN = 0.34; // LEAN : tout ce qui est debout penche vers le fond, les visages restent visibles d'en haut
const M = () => new T.Matrix4(), tmpM = M(), rootM = M(), headM = M(), q0 = new T.Quaternion(), e0 = new T.Euler(), v0 = V(0, 0, 0), s0 = V(1, 1, 1), c0 = new T.Color();
const smooth = (k, dt) => 1 - Math.exp(-k * dt);

// ---- Animation commune : calcule la matrice de chaque partie ------------------------------
// st = { t, walk, atk (1 vers 0), blink, mood, spin }
function pose(model, st, emit) {
  const w = st.walk, ph = st.t * (model.kind === 'beast' ? 11 : 10) * (st.pace || 1), sw = Math.sin(ph) * 0.75 * w, a = st.atk, idle = Math.sin(st.t * 2.6) * 0.04;
  const hit = a > 0 ? Math.sin((1 - a) * Math.PI) : 0, wind = a > 0.7 ? (a - 0.7) / 0.3 : 0;
  for (const [n, p] of Object.entries(model.parts)) {
    let rx = 0, ry = 0, rz = 0, sy = 1, sx = 1, y = 0, z = 0;
    switch (n) {
      case 'head': rx = -idle + hit * 0.25 - wind * 0.3 + (st.sleep ? 0.5 : 0); rz = Math.sin(ph * 0.5) * 0.08 * w + Math.sin(st.t * 1.3) * 0.05; y = Math.abs(Math.cos(ph)) * 0.03 * w + idle * 0.4; ry = st.look || 0; break;
      case 'eyes': sy = st.sleep ? 0.12 : st.blink; break;
      case 'body': rx = hit * 0.18 + w * 0.06; sx = 1 + idle * 0.5; sy = 1 - idle * 0.5; if (model.kind === 'beast') z = hit * 0.12; break;
      case 'armL': rx = -sw + (p.rest || 0) - hit * 0.5 + (st.cheer ? -2.6 + Math.sin(st.t * 9) * 0.3 : 0); rz = 0.28; break;
      case 'armR': if (model.kind === 'cart') { rx = p.rest + hit * 1.9 + wind * -0.2; } else { rx = sw * 0.6 + (p.rest || 0) - wind * 1.9 - hit * 1.1 + (st.cheer ? -2.1 + Math.sin(st.t * 9 + 1) * 0.3 : 0); rz = -0.28; } break;
      case 'legL': case 'legR2': rx = p.wheel ? ph * 0.5 * w : sw; break;
      case 'legR': case 'legL2': rx = p.wheel ? ph * 0.5 * w : -sw; break;
      case 'wingL': rz = Math.sin(st.t * 16) * 0.65 + 0.1; break;
      case 'wingR': rz = -Math.sin(st.t * 16) * 0.65 - 0.1; break;
    }
    tmpM.compose(v0.set(p.piv[0], p.piv[1] + y, p.piv[2] + z), q0.setFromEuler(e0.set(rx, ry, rz)), s0.set(sx, sy, sx));
    if (p.parent) tmpM.premultiply(headM); if (n === 'head') headM.copy(tmpM);
    emit(n, tmpM);
  }
}
// Une marionnette simple, pour l'accueil et les portraits.
class Puppet extends T.Group {
  constructor(type, team, mat) {
    super(); this.model = MODEL[type](TEAM[team]); this.type = type; this.mesh = {}; this.seed = Math.random() * 9; this.s = this.model.scale;
    for (const [n, p] of Object.entries(this.model.parts)) { const m = this.mesh[n] = new T.Mesh(bake(p.items), mat); m.matrixAutoUpdate = false; m.castShadow = n !== 'eyes'; m.receiveShadow = true; this.add(m); }
    this.pose({});
  }
  pose(o) { const t = (o.t ?? 0) + this.seed * (o.t === undefined ? 0 : 1); pose(this.model, { t, walk: 0, atk: 0, blink: (t % 3.7) < 0.12 && o.t !== undefined ? 0.1 : 1, ...o, ...(o.t === undefined ? {} : { t }) }, (n, m) => this.mesh[n].matrix.copy(m)); }
}

export class Stage {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.04; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.mat = clay(); this.cam = new T.PerspectiveCamera(30, 1, 1, 160); this.quality = 'haute'; this.env = this.#env(); this.time = 0; this.slow = 0; this.auto = true;
    this.geo = new Map(); this.mode = null; this.size();
  }
  #env() {
    const s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new T.Color('#fff8ea'), b = new T.Color('#8ecbf0'), d = new T.Color('#b98e62'), k = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; k.copy(a).lerp(y > 0 ? b : d, Math.min(1, Math.abs(y) * 1.5)).toArray(c, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const l = new T.Mesh(new T.SphereGeometry(3, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(9, 8, 6.5) })); l.position.set(8, 13, 8); s.add(l);
    const pm = new T.PMREMGenerator(this.r), t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
  }
  size() {
    const c = this.r.domElement, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight; this.w = w; this.h = h;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.quality === 'haute' ? 2 : 1.15)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.mode?.fit?.();
  }
  setQuality(q) { this.auto = q === 'auto'; this.quality = q === 'basse' ? 'basse' : 'haute'; this.slow = 0; this.#apply(); }
  #apply() { const on = this.quality === 'haute'; if (this.r.shadowMap.enabled !== on) { this.r.shadowMap.enabled = on; this.mat.needsUpdate = true; this.mode?.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } this.size(); }
  baseScene(biome) {
    const b = BIOME[biome], s = new T.Scene(); s.environment = this.env; s.fog = new T.Fog(b.sky[1], 55, 120);
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, b.sky[0]); g.addColorStop(0.6, b.sky[1]); x.fillStyle = g; x.fillRect(0, 0, 4, 256); s.background = new T.CanvasTexture(cv); s.background.colorSpace = T.SRGBColorSpace;
    s.add(new T.HemisphereLight(b.sky[0], b.ground, 0.8)); const sun = new T.DirectionalLight('#ffdca6', 2.75); sun.position.set(-14, 19, 10); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3; s.add(sun, sun.target); s.sun = sun; return s;
  }
  shadowBox(s, w, h, f = 60) { const c = s.sun.shadow.camera; c.left = -w; c.right = w; c.top = h; c.bottom = -h; c.near = 1; c.far = f; c.updateProjectionMatrix(); }
  prop(name, arg, detail = LOW) { const k = name + (arg?.main || arg?.leaf || arg || '') + detail; if (!this.geo.has(k)) this.geo.set(k, bake(PROP[name](arg), detail)); return this.geo.get(k); }
  mesh(name, arg, detail) { const m = new T.Mesh(this.prop(name, arg, detail), this.mat); m.castShadow = m.receiveShadow = true; return m; }
  clear() { this.mode?.dispose(); this.mode = null; }
  frame(dt) {
    this.time += dt; if (!this.mode) return; this.mode.update(dt); this.r.render(this.mode.scene, this.cam);
    if (this.auto && this.quality === 'haute') { this.slow = dt > 0.03 ? this.slow + dt : Math.max(0, this.slow - dt * 2); if (this.slow > 4) { this.quality = 'basse'; this.#apply(); } }
  }
  // Portraits des cartes, rendus une fois au chargement.
  async portraits(list, onStep, S = 208) {
    const cam = new T.PerspectiveCamera(24, 1, 0.1, 50), s = new T.Scene(), out = {}; s.environment = this.env;
    s.add(new T.HemisphereLight('#dff3ff', '#b9774a', 0.75)); const k = new T.DirectionalLight('#ffe9c4', 2.5); k.position.set(-3, 5, 6); s.add(k); const rim = new T.DirectionalLight('#9fdcff', 2.2); rim.position.set(4, 3, -5); s.add(rim);
    const rt = new T.WebGLRenderTarget(S, S, { samples: 4, colorSpace: T.SRGBColorSpace }), px = new Uint8Array(S * S * 4), cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    const sh = this.r.shadowMap.enabled; let i = 0;
    for (const [id, kind, arg, model = id] of list) {
      const o = kind === 'unit' ? new Puppet(model, arg ?? 0, this.mat) : new T.Mesh(bake(PROP[kind](arg)), this.mat); if (kind === 'unit') { o.pose({}); o.scale.setScalar(1); }
      o.rotation.y = kind === 'unit' ? 0.42 : 0.35; s.add(o); o.updateMatrixWorld(true);
      const bx = new T.Box3().setFromObject(o), c = bx.getCenter(V(0, 0, 0)), z = bx.getSize(V(0, 0, 0)); let f = Math.max(z.y, z.x * 0.92);
      if (kind === 'unit' && o.model.kind === 'biped') { c.set(0, 0.84, 0); f = 1.62; }
      cam.position.set(c.x, c.y + f * 0.35, c.z + f * 2.75); cam.lookAt(c); this.r.shadowMap.enabled = false;
      this.r.setRenderTarget(rt); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(s, cam); this.r.readRenderTargetPixels(rt, 0, 0, S, S, px); this.r.setRenderTarget(null);
      const im = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let w = 0; w < S; w++) { const a = ((S - 1 - y) * S + w) * 4, b = (y * S + w) * 4, al = px[a + 3]; if (!al) continue; for (let n = 0; n < 3; n++) im.data[b + n] = Math.min(255, px[a + n] * 255 / al); im.data[b + 3] = al; }
      x.putImageData(im, 0, 0); out[id] = cv.toDataURL('image/png'); s.remove(o); o.traverse(m => m.geometry?.dispose());
      if (++i % 3 === 0) { onStep?.(i / list.length); await new Promise(r => setTimeout(r)); }
    }
    this.r.shadowMap.enabled = sh; rt.dispose(); return out;
  }
  home(team, biome) { this.clear(); this.mode = new Home(this, team, biome); }
  battle(b, biome) { this.clear(); this.mode = new Field(this, b, biome); return this.mode; }
}

// ---- Décor partagé -----------------------------------------------------------------------------
function decor(stage, scene, biome, place, grass = 150) { // place(rand) renvoie [x, z] ou null
  const b = BIOME[biome], r = rng(biome.length * 97 + biome.charCodeAt(0)), list = [];
  for (const [n, count, s] of [[b.tree, 46, 1], ['rocher', 20, 0.8], ['fleur', 70, 1.1], ['touffe', grass, 1.25]]) {
    const im = new T.InstancedMesh(stage.prop(n, b), stage.mat, count); im.castShadow = n !== 'fleur' && n !== 'touffe'; im.receiveShadow = true; let k = 0;
    for (let i = 0; i < count; i++) { const p = place(r, n); if (!p) continue; const z = s * (0.75 + r() * 0.6); tmpM.compose(v0.set(p[0], 0, p[1]), q0.setFromAxisAngle(UP, r() * 6.3), s0.setScalar(z)); im.setMatrixAt(k++, tmpM); } im.count = k; im.frustumCulled = false; scene.add(im); list.push(im);
  }
  return list;
}
const mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
// Sol peint à la main : taches, brins, chemin de terre bordé de cailloux, berges.
function groundTex(biome, w, h, lane) {
  const b = BIOME[biome], c = document.createElement('canvas'), K = lane ? 44 : 30; c.width = w * K; c.height = h * K; const x = c.getContext('2d'), r = rng(42), W = c.width, H = c.height;
  const lo = mix(b.ground, '#3a2a50', 0.16), hi = mix(b.ground, '#fff6c8', 0.32); x.fillStyle = b.ground; x.fillRect(0, 0, W, H);
  const blob = (col, a, n, lo, hi) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.globalAlpha = a * (0.4 + r() * 0.6); x.beginPath(); x.ellipse(r() * W, r() * H, (lo + r() * hi) * K, (lo + r() * hi) * K * 0.6, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
  blob(lo, 0.2, 80, 0.8, 2.6); blob(hi, 0.3, 60, 0.5, 1.9); blob(b.side, 0.25, 70, 0.3, 1.2);
  x.lineCap = 'round'; for (let i = 0; i < w * h * 5; i++) { const px = r() * W, py = r() * H, l = (0.08 + r() * 0.12) * K; x.strokeStyle = i % 3 ? lo : hi; x.globalAlpha = 0.35; x.lineWidth = K * 0.045; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * l, py - l); x.stroke(); }
  if (lane) {
    for (const d of [0, 1]) { const g = x.createLinearGradient(d ? W : 0, 0, d ? W - 3.4 * K : 3.4 * K, 0); g.addColorStop(0, lo); g.addColorStop(1, lo + '00'); x.globalAlpha = 0.85; x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const at = k => [(w / 2 + Math.sin(k * 9.4) * 0.8) * K, (h / 2 - 13 + k * 26) * K]; x.lineJoin = 'round';
    const line = (col, lw, dy = 0) => { x.strokeStyle = col; x.lineWidth = lw * K; x.beginPath(); for (let i = 0; i <= 60; i++) { const [px, py] = at(i / 60); i ? x.lineTo(px, py + dy * K) : x.moveTo(px, py + dy * K); } for (const d of [-1, 1]) { x.moveTo(w / 2 * K, (h / 2 + 13 * d + dy) * K); x.lineTo((w / 2 + 4.7 * d) * K, (h / 2 + 13.2 * d + dy) * K); } x.stroke(); };
    const earth = mix(b.path, '#8a4a22', 0.3); x.globalAlpha = 0.35; line(lo, 5); x.globalAlpha = 1; line(earth, 4.35); line(b.path, 4.1, 0.1); x.globalAlpha = 0.45; line(mix(b.path, '#ffffff', 0.4), 2.3); x.globalAlpha = 0.3; line(b.path, 1.7);
    for (let i = 0; i < 240; i++) { const [cx, cy] = at(r()), side = r() < 0.6, px = cx + (side ? (r() < 0.5 ? -1 : 1) * (1.95 + r() * 0.3) : (r() - 0.5) * 3.4) * K, q = K * (side ? 0.1 + r() * 0.1 : 0.04 + r() * 0.05); x.globalAlpha = side ? 1 : 0.5; x.fillStyle = mix(b.rock, '#3a2a30', 0.4); x.beginPath(); x.ellipse(px, cy + q * 0.35, q, q * 0.75, 0, 0, 7); x.fill(); x.fillStyle = i % 2 ? b.rock : mix(b.rock, '#ffffff', 0.3); x.beginPath(); x.ellipse(px, cy, q, q * 0.7, 0, 0, 7); x.fill(); }
    x.globalAlpha = 1; for (const [col, hh] of [[lo, 2.7], [mix(b.path, '#8a4a22', 0.18), 2.35]]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * W, (h / 2 - hh / 2 + Math.sin(i * 0.9) * 0.12) * K); for (let i = 40; i >= 0; i--) x.lineTo(i / 40 * W, (h / 2 + hh / 2 + Math.sin(i * 1.1) * 0.12) * K); x.fill(); }
  }
  x.globalAlpha = 1; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function waterTex(col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'), r = rng(7); x.fillStyle = col; x.fillRect(0, 0, 512, 64); x.fillStyle = mix(col, '#102040', 0.16); x.fillRect(0, 0, 512, 9); x.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const px = r() * 512, py = 8 + r() * 50, l = 14 + r() * 34; x.strokeStyle = i % 3 ? mix(col, '#ffffff', 0.4) : '#ffffff'; x.globalAlpha = 0.3 + r() * 0.5; x.lineWidth = 2 + r() * 2.5; for (const o of [-512, 0, 512]) { x.beginPath(); x.moveTo(px + o, py); x.quadraticCurveTo(px + l / 2 + o, py - 5, px + l + o, py); x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.x = 1.4; return t;
}

// ---- Accueil : une troupe vivante sur sa butte -------------------------------------------------
class Home {
  constructor(st, team, biome) {
    this.st = st; const s = this.scene = st.baseScene(biome), b = BIOME[biome]; this.t = 0; st.shadowBox(s, 9, 9, 50);
    this.tex = groundTex(biome, 24, 24, false); const g = new T.Mesh(new T.SphereGeometry(40, 48, 24, 0, 6.3, 0, 0.6), new T.MeshStandardMaterial({ map: this.tex, roughness: 1 })); this.tex.wrapS = this.tex.wrapT = T.RepeatWrapping; this.tex.repeat.set(12, 4); g.position.y = -40; g.receiveShadow = true; s.add(g); this.ground = g;
    const y = (x, z) => Math.sqrt(1600 - x * x - z * z) - 40; this.owned = decor(st, s, biome, r => { const x = (r() - 0.5) * 26, z = -3 - r() * 15; return Math.abs(x) < 3.6 && z > -9 ? null : [x, z]; }, 120);
    // Collines de fond, soleil à lunettes, papillons
    this.hills = [[-9, -25, 9, 5.5, b.leaf2], [8, -27, 11, 6.8, b.leaf], [0, -31, 14, 8, mix(b.leaf2, b.sky[1], 0.45)]].map(([x, z, w, h, c]) => { const m = st.mesh('colline', c, 1); m.castShadow = false; m.position.set(x, -5.5, z); m.scale.set(w, h + 2, 5); s.add(m); return m; });
    this.sun = st.mesh('soleil', null, 1); this.sun.castShadow = false; this.sun.position.set(-3.7, 4.4, -17); this.sun.scale.setScalar(0.8); s.add(this.sun);
    this.flies = [0, 1, 2, 3, 4].map(i => { const g = new T.Group(), c = ['#ff7fae', '#ffd84a', '#8fd6ff'][i % 3]; for (const d of [-1, 1]) { const w = st.mesh('colline', c); w.castShadow = false; w.scale.set(0.085, 0.012, 0.065); w.position.x = d * 0.07; const q = new T.Group(); q.add(w); g.add(q); } s.add(g); return g; }); this.gag = 3;
    const hall = st.mesh('hall', TEAM[0], 1); hall.position.set(0, y(0, -6.5), -6.5); hall.scale.setScalar(1.25); s.add(hall); this.hall = hall;
    this.clouds = [0, 1, 2, 3].map(i => { const c = st.mesh('nuage', null); c.castShadow = false; c.position.set(-9 + i * 6, 6.5 + (i % 2) * 1.6, -14 - i); c.scale.setScalar(1.1 + (i % 3) * 0.3); s.add(c); return c; });
    const at = [[0, 0.2, 1.08], [-1.62, -0.5, 1], [1.62, -0.5, 1], [-1.12, 1.75, 0.86], [1.15, 1.8, 0.86]];
    this.p = team.slice(0, 5).map((id, i) => { const p = new Puppet(id, 0, st.mat), [x, z, k] = at[i]; p.position.set(x, y(x, z) + (UNITS[id].fly ? 0.35 : 0), z); p.scale.setScalar(k * (i ? Math.min(p.s, 1.1) : Math.min(1.35, p.s))); p.rotation.y = -x * 0.16; p.hop = 0; s.add(p); return p; }); this.fit();
  }
  fit() { const c = this.st.cam, a = this.st.w / this.st.h; c.fov = 30; c.updateProjectionMatrix(); const d = Math.max(11.5, 7.9 / Math.min(1.1, a)); c.position.set(0, 2.2 + d * 0.06, d); c.lookAt(0, a > 1 ? 0.9 : 0.15, 0); this.base = c.position.clone(); }
  poke(nx) { const p = this.p[Math.floor(Math.random() * this.p.length)]; if (p) { p.hop = 1; p.spinIt = nx > 0 ? 1 : -1; } return p?.type; }
  update(dt) {
    this.t += dt; this.p.forEach((p, i) => { const beat = Math.abs(Math.sin(this.t * 2.6 + i)); p.hop = Math.max(0, p.hop - dt * 1.4); p.y0 ??= p.position.y; p.position.y = p.y0 + beat * 0.05 + Math.sin(p.hop * Math.PI) * 0.9; p.rotation.y = -p.position.x * 0.16 + (p.spinIt || 0) * p.hop * 6.28; p.pose({ t: this.t, look: Math.sin(this.t * 0.7 + i * 2) * 0.35, cheer: p.hop > 0 }); });
    this.clouds.forEach((c, i) => { c.position.x += dt * (0.15 + i * 0.05); if (c.position.x > 15) c.position.x = -15; }); this.hall.scale.y = 1.25 + Math.sin(this.t * 1.8) * 0.014; this.sun.rotation.z = Math.sin(this.t * 0.8) * 0.12; this.sun.position.y = 4.4 + Math.sin(this.t * 1.1) * 0.12;
    if ((this.gag -= dt) < 0) { this.gag = 3.5 + Math.random() * 4; this.poke(Math.random() - 0.5); } // quelqu'un finit toujours par sauter tout seul
    this.flies.forEach((g, i) => { const t = this.t * 0.55 + i * 2.1; g.position.set((i % 2 ? 1 : -1) * (1.5 + Math.sin(t) * 0.7), 1.9 + Math.sin(t * 2.3) * 0.4 + i * 0.12, -1.5 + Math.cos(t * 1.3)); g.rotation.set(0.7, t * 2, 0); const f = Math.sin(this.t * 17 + i) * 0.95; g.children[0].rotation.z = -f; g.children[1].rotation.z = f; });
  }
  dispose() { this.p.forEach(p => p.traverse(m => m.geometry?.dispose())); this.owned.forEach(o => o.dispose()); this.tex.dispose(); this.ground.geometry.dispose(); this.scene.background.dispose(); this.scene.sun.shadow.dispose?.(); }
}

// ---- Foule : une InstancedMesh par partie de personnage -----------------------------------------
class Crowd {
  constructor(st, scene) { this.st = st; this.scene = scene; this.sets = new Map(); }
  set(type, side) {
    const k = type + side; let s = this.sets.get(k); if (s) return s;
    const model = MODEL[type](TEAM[side]), cap = UNITS[type]?.bld === 'heros' ? 2 : 48; s = { model, cap, n: 0, parts: {} };
    for (const [n, p] of Object.entries(model.parts)) { const im = new T.InstancedMesh(this.st.geoOf(type + side + n, () => bake(p.items, LOW)), this.st.mat, cap); im.setColorAt(0, c0.set(1, 1, 1)); im.castShadow = n !== 'eyes'; im.receiveShadow = false; im.frustumCulled = false; im.count = 0; this.scene.add(im); s.parts[n] = im; }
    this.sets.set(k, s); return s;
  }
  begin() { for (const s of this.sets.values()) s.n = 0; }
  add(type, side, root, st, color) { const s = this.set(type, side); if (s.n >= s.cap) return; const i = s.n++; pose(s.model, st, (n, m) => { s.parts[n].setMatrixAt(i, m.premultiply(root)); s.parts[n].setColorAt(i, color); }); }
  end() { for (const s of this.sets.values()) for (const im of Object.values(s.parts)) { im.count = s.n; im.visible = s.n > 0; if (s.n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } } }
  dispose() { for (const s of this.sets.values()) for (const im of Object.values(s.parts)) im.dispose(); }
}
Stage.prototype.geoOf = function (k, f) { if (!this.geo.has(k)) this.geo.set(k, f()); return this.geo.get(k); };

// ---- Champ de bataille -----------------------------------------------------------------------------
class Field {
  constructor(st, battle, biome) {
    this.st = st; this.b = battle; this.biome = biome; const s = this.scene = st.baseScene(biome), B = BIOME[biome]; st.shadowBox(s, 12, 21, 62); this.views = new Map(); this.dying = []; this.shake = 0; this.drops = []; this.t = 0;
    this.tex = groundTex(biome, 17, 36, true); const gm = new T.MeshStandardMaterial({ map: this.tex, roughness: 1 }), sm = new T.MeshStandardMaterial({ color: B.ground, roughness: 1 }); this.ownMat = [gm, sm];
    const top = new T.Mesh(new T.PlaneGeometry(17, 36), gm); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; s.add(top);
    this.up = new T.Group(); this.up.matrixAutoUpdate = false; this.up.matrix.elements[6] = -LEAN; s.add(this.up); // z = z - LEAN * y
    const rest = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshBasicMaterial({ color: B.sky[0] })); rest.rotation.x = -Math.PI / 2; rest.position.y = -9; s.add(rest); this.ownMat.push(rest.material);
    const slab = new T.Mesh(new T.BoxGeometry(17, 2.4, 36), new T.MeshStandardMaterial({ color: new T.Color(B.ground).multiplyScalar(0.72), roughness: 1 })); slab.position.y = -1.22; s.add(slab); this.ownMat.push(slab.material); this.ownGeo = [top.geometry, rest.geometry, slab.geometry];
    this.deco = decor(st, this.up, biome, (r, n) => { const big = n !== 'fleur' && n !== 'touffe', x = (r() < 0.5 ? -1 : 1) * (big ? 7.2 + r() * 1 : n === 'touffe' ? 2.9 + r() * 5 : 5.4 + r() * 2.4), z = (r() - 0.5) * 34; return Math.abs(z) < (big ? 1.9 : 1.5) || (n === 'touffe' && Math.abs(z) > 11 && Math.abs(x) < 6) ? null : [x, z]; }, 230);
    this.water = waterTex(RIVER[biome]); const wm = new T.MeshStandardMaterial({ map: this.water, roughness: 0.35, envMapIntensity: 0.6 }); if (biome === 'volcan') { wm.emissive.set('#ff5a10'); wm.emissiveIntensity = 0.45; } const wg = new T.PlaneGeometry(17, 1.9, 40, 1), wp = wg.attributes.position; for (let i = 0; i < wp.count; i++) wp.setY(i, wp.getY(i) + Math.sin(wp.getX(i) * 1.7) * 0.1); const river = new T.Mesh(wg, wm); river.rotation.x = -Math.PI / 2; river.position.y = 0.02; river.receiveShadow = true; s.add(river); this.ownMat.push(wm); this.ownGeo.push(wg);
    const bridge = st.mesh('pont', null); bridge.position.x = -0.8; s.add(bridge);
    const rim = new T.InstancedMesh(st.prop('falaise', B), st.mat, 96), rr = rng(5); let n = 0; for (let i = 0; i < 96; i++) { const k = i / 96 * 106, [x, z] = k < 36 ? [-8.5, k - 18] : k < 53 ? [k - 44.5, 18] : k < 89 ? [8.5, 71 - k] : [97.500 - k, -18]; tmpM.compose(v0.set(x, 0, z), q0.setFromAxisAngle(UP, rr() * 6), s0.setScalar(0.75 + rr() * 0.4)); rim.setMatrixAt(n++, tmpM); } rim.frustumCulled = false; rim.receiveShadow = true; s.add(rim); this.deco.push(rim);
    this.clouds = Array.from({ length: 12 }, (_, i) => { const c = st.mesh('nuage', null); c.castShadow = c.receiveShadow = false; c.position.set((i % 2 ? 1 : -1) * (10.5 + rr() * 3), -4 - rr() * 2, -21 + i * 3.6); c.scale.setScalar(1.3 + rr()); s.add(c); return c; });
    this.crowd = new Crowd(st, this.up); this.sides = battle.sides.map((S, i) => this.#base(S, i));
    // Réserves d'instances
    const inst = (g, m, n) => { const im = new T.InstancedMesh(g, m, n); im.frustumCulled = false; im.count = 0; im.setColorAt(0, c0.set(1, 1, 1)); (m === this.barMat || m === this.footMat ? s : this.up).add(im); return im; };
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const fx = fc.getContext('2d'), fg = fx.createRadialGradient(32, 32, 4, 32, 32, 31); fg.addColorStop(0, '#000000cc'); fg.addColorStop(0.6, '#00000066'); fg.addColorStop(0.68, '#ffffffdd'); fg.addColorStop(0.84, '#ffffffcc'); fg.addColorStop(1, '#ffffff00'); fx.fillStyle = fg; fx.fillRect(0, 0, 64, 64); this.footTex = new T.CanvasTexture(fc); this.footMat = new T.MeshBasicMaterial({ map: this.footTex, transparent: true, depthWrite: false, toneMapped: false }); this.ownMat.push(this.footMat);
    this.feet = inst(st.geoOf('pied', () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), this.footMat, 130); this.feet.renderOrder = 1;
    this.puffMat = clay({ roughness: 0.9 }); this.glow = new T.MeshBasicMaterial({ transparent: true, opacity: 0.9 }); this.ownMat.push(this.puffMat, this.glow);
    this.puffs = inst(st.geoOf('puff', () => bake([{ f: 's', col: '#ffffff', pos: [0, 0, 0], s: [0.3, 0.3, 0.3], rot: [0, 0, 0], gloss: 0 }], LOW)), this.puffMat, 340); this.parts = [];
    this.bolts = inst(st.geoOf('bolt', () => new T.CylinderGeometry(0.05, 0.05, 1, 5)), this.glow, 60); this.lines = [];
    const quad = st.geoOf('quad', () => new T.PlaneGeometry(1, 1)); this.barMat = new T.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false, fog: false }); this.ownMat.push(this.barMat); this.bars = inst(quad, this.barMat, 260); this.bars.renderOrder = 9;
    const ring = st.geoOf('ring', () => new T.RingGeometry(0.9, 1, 48)), disc = st.geoOf('disc', () => new T.CircleGeometry(1, 48)); this.rings = [];
    this.mkRing = col => { const g = new T.Group(); for (const [ge, op] of [[disc, 0.3], [ring, 0.95]]) { const m = new T.Mesh(ge, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; g.add(m); } g.position.y = 0.06; s.add(g); return g; };
    this.aim = null; this.proj = new Map(); this.fit();
  }
  #base(S, i) {
    const s = this.scene, o = { hall: this.st.mesh('hall', TEAM[i]), mine: this.st.mesh('mine', null), builds: new Map(), towers: new Map(), hurt: 0, seen: S.hall.hp };
    o.hall.position.set(S.hall.x, 0, S.hall.z); o.hall.rotation.y = i ? 0 : Math.PI; o.mine.position.set(S.mine.x, 0, S.mine.z); o.mine.rotation.y = i ? 1.2 : -2; o.mine.scale.setScalar(1.05); if (i === 0) { o.hall.rotation.y = 0.0; o.mine.rotation.y = -0.6; } this.up.add(o.hall, o.mine); return o; // tous les visages regardent la caméra
  }
  fit() { // cadre tout le terrain entre le bandeau du haut et les cartes
    const c = this.st.cam, { w, h } = this.st, top = 1 - 2 * Math.min(0.16, 108 / h), bot = -1 + 2 * Math.min(0.34, 232 / h); c.fov = 30; c.aspect = w / h; c.updateProjectionMatrix(); const dir = V(0, 0.84, 0.64).normalize(), p = V(0, 0, 0); let ok = false;
    for (let d = 26; d < 130 && !ok; d += 0.8) for (let tz = -6; tz < 16; tz += 0.4) { c.position.copy(dir).multiplyScalar(d); c.position.z += tz; c.lookAt(0, 0, tz); c.updateMatrixWorld(); if ([[-6.1, 0, 14.6], [6.1, 0, 14.6], [-6.1, 0, -14], [6.1, 0, -14], [0, 3.3, -14.8]].every(a => { p.set(...a).project(c); return Math.abs(p.x) < 1 && p.y < top && p.y > bot; })) { ok = true; break; } }
    const d = c.position.length(); this.scene.fog.near = d + 18; this.scene.fog.far = d + 75; this.camBase = c.position.clone();
  }
  ground(px, py) { const p = V(px / this.st.w * 2 - 1, 1 - py / this.st.h * 2, 0.5).unproject(this.st.cam), c = this.st.cam.position, k = -c.y / (p.y - c.y); return { x: c.x + (p.x - c.x) * k, z: c.z + (p.z - c.z) * k }; }
  screen(x, y, z) { const p = V(x, y, z).project(this.st.cam); return { x: (p.x + 1) / 2 * this.st.w, y: (1 - p.y) / 2 * this.st.h }; }
  setAim(spell, at) { if (!spell) { if (this.aim) { this.scene.remove(this.aim); this.#free(this.aim); this.aim = null; } return; } const d = SPELLS[spell]; if (!this.aim) this.aim = this.mkRing(d.color); this.aim.visible = !!at; if (at) { this.aim.position.set(at.x, 0.07, at.z); this.aim.scale.setScalar(d.r); } }
  #free(g) { g.children.forEach(m => m.material.dispose()); }
  puff(x, y, z, n, col, o = {}) { for (let i = 0; i < n && this.parts.length < 340; i++) { const a = Math.random() * 6.3, v = (o.v || 2) * (0.4 + Math.random()); this.parts.push({ x: x + (Math.random() - 0.5) * (o.w || 0.3), y, z: z + (Math.random() - 0.5) * (o.w || 0.3), vx: Math.cos(a) * v, vy: (o.up ?? 2) * (0.5 + Math.random()), vz: Math.sin(a) * v, s: (o.s || 0.6) * (0.6 + Math.random() * 0.7), l: 1, d: 1 / ((o.life || 0.6) * (0.7 + Math.random() * 0.6)), g: o.g ?? 6, col: new T.Color(Array.isArray(col) ? col[i % col.length] : col) }); } }
  event(e) {
    const E = this;
    switch (e.t) {
      case 'spawn': E.puff(e.x, 0.3, e.z, 5, '#fff6e0', { s: 0.5 }); break;
      case 'poof': E.puff(e.x, 0.5, e.z, 7, '#ffffff', { s: 0.6 }); break;
      case 'built': E.puff(e.x, 0.4, e.z, 14, ['#fff6e0', '#e9d3a5'], { s: 0.9, v: 3 }); break;
      case 'attack': { const v = E.views.get(e.id); if (v) v.atk = 1; break; }
      case 'hit': E.puff(e.x, 0.8, e.z, 2, ['#ffffff', '#ffd84a'], { s: 0.28, v: 3, life: 0.3 }); break;
      case 'crash': E.puff(e.x, 0.6, e.z, 10, ['#ffd84a', '#ffffff'], { s: 0.5, v: 4, life: 0.4 }); break;
      case 'whirl': E.puff(e.x, 0.5, e.z, 8, e.unit === 'mammouth' ? '#bdf0a0' : '#fff3c9', { s: 0.5, v: 4.5, up: 0.8, life: 0.35 }); break;
      case 'impact': { const big = e.kind === 'pasteque' || e.kind === 'piment'; E.puff(e.x, 0.6, e.z, big ? 14 : 3, { pasteque: ['#ff4f5e', '#3f9b45', '#ff7a86'], piment: ['#ff5a2a', '#ffb02e'], miel: '#ffb31a', bulle: '#9be26a', etoile: '#ffe98a' }[e.kind] || '#fff3df', { s: big ? 0.7 : 0.28, v: big ? 4 : 2, life: big ? 0.55 : 0.3 }); break; }
      case 'bolt': for (let i = 1; i < e.pts.length; i++) E.#zap(e.pts[i - 1], e.pts[i]); break;
      case 'heal': E.puff(e.x, 1, e.z, 4, ['#7ee05a', '#ffffff'], { s: 0.3, v: 0.5, up: 2, g: -1 }); break;
      case 'sting': E.puff(e.x, 1, e.z, 4, ['#ffc62e', '#3b2415'], { s: 0.25, v: 3 }); break;
      case 'skill': E.puff(e.x, 1, e.z, 12, e.unit === 'sieste' ? '#a9c8ff' : e.unit === 'osselet' ? '#7dffb0' : '#ffe98a', { s: 0.5, v: 4, life: 0.5 }); break;
      case 'death': { const v = E.views.get(e.id); if (v) { E.views.delete(e.id); v.k = 0; v.vx = (Math.random() - 0.5) * 3; v.dir = e.side ? -1 : 1; E.dying.push(v); } E.puff(e.x, 0.5, e.z, 5, '#ffffff', { s: 0.5 }); break; }
      case 'minerDead': E.puff(e.x, 0.5, e.z, 10, ['#ffc43a', '#ffffff'], { s: 0.45, v: 3.5 }); break;
      case 'gold': if (!e.side) E.puff(e.x, 1.1, e.z, 3, '#ffc43a', { s: 0.28, v: 0.8, up: 3.2 }); break;
      case 'cast': { const d = SPELLS[e.spell], g = E.mkRing(d.color); g.position.set(e.x, 0.06, e.z); g.scale.setScalar(d.r); E.rings.push({ g, l: d.delay + (d.dur || 0.25), spell: e.spell, r: d.r, wait: d.delay, x: e.x, z: e.z }); if (e.spell === 'meteore') { const m = E.st.mesh('canard', null); m.position.set(e.x + 5, 22, e.z - 4); m.scale.setScalar(0.95); E.up.add(m); E.drops.push({ m, t: 0, d: d.delay, x: e.x, z: e.z }); } break; }
      case 'boom': if (e.spell === 'meteore') { E.shake = 1; E.puff(e.x, 0.4, e.z, 46, ['#ffffff', '#8fe3ff', '#ffcf24', '#dff6ff'], { s: 1.2, v: 7.5, up: 4, life: 0.8 }); } else if (e.spell === 'gel') E.puff(e.x, 0.4, e.z, 34, ['#ffffff', '#a8e6ff'], { s: 0.6, v: 5, life: 0.8, w: 3 }); break;
      case 'ruin': { const b = E.sides[e.side], col = ['#fff6e0', TEAM[e.side].main, '#ffc43a', WOODY]; E.shake = e.kind === 'hall' ? 2 : 0.7; E.puff(e.x, 1.2, e.z, e.kind === 'hall' ? 120 : 30, col, { s: 1.3, v: e.kind === 'hall' ? 9 : 5, up: e.kind === 'hall' ? 9 : 5, life: 1.3, w: 2 }); if (e.kind === 'hall') { b.hall.geometry = E.st.prop('ruine'); b.hall.scale.setScalar(1.3); b.hall.rotation.set(0, 0, 0); b.ruined = true; } break; }
    }
  }
  #zap(a, b) { let px = a.x, py = 1.3, pz = a.z; const n = 5; for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? 0.35 : 0, x = a.x + (b.x - a.x) * k + (Math.random() - 0.5) * j * 2, y = 1.3 - 0.5 * k + (Math.random() - 0.5) * j * 2, z = a.z + (b.z - a.z) * k + (Math.random() - 0.5) * j; if (this.lines.length < 60) this.lines.push({ a: [px, py, pz], b: [x, y, z], l: 0.16 }); px = x; py = y; pz = z; } this.puff(b.x, 0.9, b.z, 3, '#b8f4ff', { s: 0.25, v: 3, life: 0.25 }); }
  #view(u, type) { let v = this.views.get(u.id); if (!v) { v = { id: u.id, type, side: u.side, x: u.x, z: u.z, face: u.face || 0, atk: 0, walk: 0, hp: u.hp, flash: 0, born: 0, seed: Math.random() * 10 }; this.views.set(u.id, v); } v.seen = this.t; return v; }
  #draw(v, type, scale, st, y, color, tilt = 0, sq = 1, spin = 0) { rootM.compose(v0.set(v.x, y, v.z), q0.setFromEuler(e0.set(tilt, v.face + spin, 0, 'YXZ')), s0.set(scale / Math.sqrt(sq), scale * sq, scale / Math.sqrt(sq))); this.crowd.add(type, v.side, rootM, st, color); }
  update(dt) {
    this.t += dt; const b = this.b, col = new T.Color(), cam = this.st.cam; this.nb = 0; this.nf = 0; this.crowd.begin(); const S = 1.32;
    for (const u of b.units) {
      const v = this.#view(u, u.type), m = this.crowd.set(u.type, u.side).model, d = UNITS[u.type], fz = u.freeze > 0, sl = u.stun > 0; v.x += (u.x - v.x) * smooth(16, dt); v.z += (u.z - v.z) * smooth(16, dt);
      let df = (u.face - v.face) % 6.2832; if (df > Math.PI) df -= 6.2832; if (df < -Math.PI) df += 6.2832; v.face += df * smooth(10, dt); v.born = Math.min(1, v.born + dt * 3.2); if (!fz) { v.atk = Math.max(0, v.atk - dt * 3.4); v.time = (v.time || v.seed) + dt * (u.rage > 0 ? 1.7 : 1); } v.walk += ((u.moving && !fz ? 1 : 0) - v.walk) * smooth(12, dt);
      if (u.hp < v.hp - 1) v.flash = 1; v.hp = u.hp; v.flash = Math.max(0, v.flash - dt * 6);
      const t = v.time, k = v.born, pop = k < 1 ? Math.sin(k * 2.2) * 1.12 / Math.sin(2.2) * (1 - (1 - k) * 0.3) : 1, hop = m.kind === 'hopper' ? Math.abs(Math.sin(t * 6)) * 0.5 * v.walk : Math.abs(Math.sin(t * 10)) * 0.07 * v.walk, y = (d.fly ? 1.5 + Math.sin(t * 2.4) * 0.15 : hop);
      if (fz) col.setRGB(0.75, 1.25, 1.9); else if (u.rage > 0) col.setRGB(1.55, 0.95, 1.05); else if (u.slow > 0) col.setRGB(0.85, 1.25, 0.8); else col.setRGB(1, 1, 1); if (v.flash) col.lerp(c0.setRGB(2.6, 2.4, 2.2), v.flash * 0.7);
      const sq = pop * (1 + Math.sin(t * 10) * 0.035 * v.walk) * (1 - v.flash * 0.08); this.#draw(v, u.type, m.scale * S * (u.rage > 0 ? 1.1 : 1) * Math.min(1, 0.4 + k), { t, walk: v.walk, atk: v.atk, blink: (t % 3.3) < 0.12 ? 0.1 : 1, sleep: sl, pace: 0.7 + d.speed * 0.25 }, y, col, 0, Math.max(0.2, sq), u.spin > 0 ? this.t * 17 : 0);
      this.#foot(v.x, v.z, m.scale * S * (d.bld === 'heros' ? 1.45 : 1.02), d.bld === 'heros' ? '#ffd23f' : TEAM[u.side].main);
      if (u.hp < u.maxHp * 0.995 || d.bld === 'heros') this.#bar(v.x, y + m.scale * S * 1.72 + 0.15, v.z, d.bld === 'heros' ? 1.9 : 0.95, u.hp / u.maxHp, u.side ? '#ff5a48' : '#37c0ff', d.bld === 'heros' ? 0.24 : 0.15);
      if (sl && Math.random() < dt * 4) this.puff(v.x, y + 1.9, v.z, 1, '#a9c8ff', { s: 0.25, v: 0.3, up: 1, g: -1 }); if (u.rage > 0 && Math.random() < dt * 5) this.puff(v.x, 1, v.z, 1, '#ff3d7f', { s: 0.25, v: 0.6, up: 2, g: -1 });
    }
    for (const s of b.sides) for (const m of s.miners) { if (m.dead) { this.views.delete(m.id); continue; } const v = this.#view(m, 'mineur'); v.x = m.x; v.z = m.z; const mo = this.crowd.set('mineur', m.side).model, w = m.wait > 0 ? 0 : 1, tr = this.t + v.seed; v.face = w ? m.face || 0 : Math.atan2(s.mine.x - m.x, s.mine.z - m.z) * (m.carry ? 1 : 0) + v.face * (m.carry ? 0 : 1); m.freeze > 0 ? col.setRGB(0.75, 1.25, 1.9) : col.setRGB(1, 1, 1); this.#draw(v, 'mineur', mo.scale * 1.15, { t: tr, walk: w, atk: m.carry && !w ? 1 - (tr * 2.2 % 1) : 0, blink: 1 }, w * Math.abs(Math.sin(tr * 10)) * 0.06, col); if (m.carry && w) this.carry(v.x, 1.45, v.z); }
    for (const v of this.dying) { v.k += dt * 1.35; v.x += v.vx * dt; v.z += v.dir * dt * 3.5; const m = this.crowd.set(v.type, v.side).model; col.setRGB(1, 1, 1); this.#draw(v, v.type, m.scale * S * Math.max(0.01, 1 - v.k ** 3), { t: this.t, walk: 1, atk: 0, blink: 0.15, pace: 2 }, Math.sin(Math.min(1, v.k) * Math.PI) * 2.6 + (UNITS[v.type].fly ? 1.3 * (1 - v.k) : 0), col, -v.k * 9); if (v.k >= 1) this.puff(v.x, 0.4, v.z, 5, ['#ffd84a', '#ffffff'], { s: 0.35 }); } this.dying = this.dying.filter(v => v.k < 1);
    for (const [id, v] of this.views) if (v.seen !== this.t) this.views.delete(id); this.crowd.end();
    b.sides.forEach((s, i) => this.#bases(s, this.sides[i], dt)); this.#fx(dt);
    this.feet.count = this.nf; this.feet.visible = this.nf > 0; this.feet.instanceMatrix.needsUpdate = true; this.feet.instanceColor.needsUpdate = true; this.water.offset.x = this.t * 0.035; this.clouds.forEach((c, i) => { c.position.z += dt * (0.12 + i % 3 * 0.06); if (c.position.z > 24) c.position.z = -24; });
    this.bars.count = this.nb; this.bars.instanceMatrix.needsUpdate = true; this.bars.instanceColor.needsUpdate = true; this.bars.visible = this.nb > 0;
    this.shake = Math.max(0, this.shake - dt * 2.2); cam.position.copy(this.camBase); if (this.shake && !this.noShake) { const k = Math.min(1, this.shake) * 0.35; cam.position.x += Math.sin(this.t * 61) * k; cam.position.y += Math.sin(this.t * 47) * k; }
  }
  carry(x, y, z) { if (this.parts.length < 330) this.parts.push({ x, y, z, vx: 0, vy: 0, vz: 0, s: 0.55, l: 0.99, d: 999, g: 0, col: c0.clone().set('#ffc43a') }); }
  #foot(x, z, s, c) { if (this.nf > 129) return; tmpM.compose(v0.set(x, 0.075, z), q0.identity(), s0.set(s, 1, s * 0.85)); this.feet.setMatrixAt(this.nf, tmpM); this.feet.setColorAt(this.nf++, c0.set(c)); }
  #bar(x, y, z, w, k, col, h = 0.15) { if (this.nb > 255) return; z -= LEAN * y; const q = this.st.cam.quaternion, put = (dx, ww, hh, c) => { v0.set(dx, 0, 0).applyQuaternion(q); tmpM.compose(v0.add(s0.set(x, y, z)), q, s0.set(ww, hh, 1)); this.bars.setMatrixAt(this.nb, tmpM); this.bars.setColorAt(this.nb++, c0.set(c)); }; put(0, w + 0.1, h + 0.1, '#2b1a14'); k = Math.max(0, Math.min(1, k)); if (k > 0) put(-(1 - k) * w / 2, w * k, h, col); }
  #bases(s, o, dt) {
    const g = (map, x, make) => { if (!map.has(x.id)) { const m = make(); m.born = 0; map.set(x.id, m); this.up.add(m); } return map.get(x.id); }, el = (m, dt) => { m.born = Math.min(1, m.born + dt * 2); const k = m.born; return k >= 1 ? 1 : 1 + Math.sin(k * 9) * (1 - k) * 0.35 - (1 - k) ** 3; };
    if (s.hall.hp < o.seen - 1) o.hurt = 1; o.seen = s.hall.hp; o.hurt = Math.max(0, o.hurt - dt * 3); if (!o.ruined) { const k = s.hall.hp / s.hall.maxHp; o.hall.scale.set(1 + o.hurt * 0.04, 1 - o.hurt * 0.05 + Math.sin(this.t * 2 + s.i) * 0.012, 1 + o.hurt * 0.04); o.hall.rotation.z = Math.sin(this.t * 40) * 0.025 * o.hurt + (k < 0.35 ? 0.06 : 0); if (k < 0.5 && Math.random() < dt * (k < 0.25 ? 9 : 4)) this.puff(s.hall.x + 0.5, 2.8, s.hall.z, 1, '#77706a', { s: 0.8, v: 0.4, up: 2.4, g: -1, life: 1.2 }); }
    for (const b of s.buildings) { const wip = b.build > 0, m = g(o.builds, b, () => { const x = this.st.mesh('chantier', null); x.position.set(b.x, 0, b.z); x.rotation.y = -b.x * 0.04; x.wip = true; return x; }); if (!wip && m.wip) { m.geometry = this.st.prop(b.ref, TEAM[s.i]); m.wip = false; m.born = 0; } const k = el(m, dt), near = b.prog > 0.85 ? (b.prog - 0.85) * 1.2 : 0; m.scale.set(1.12 * k * (1 + near), 1.12 * k * (1 - near), 1.12 * k * (1 + near)); this.#bar(b.x, wip ? 2 : 2.75, b.z, 1.2, wip ? 1 - b.build / R.buildTime : b.prog, wip ? '#ffffff' : '#ffc43a', 0.12); }
    const live = new Set(); for (const t of s.towers) { if (t.hp <= 0) continue; live.add(t.id); const m = g(o.towers, t, () => { const x = this.st.mesh('tower', TEAM[s.i]); x.position.set(t.x, 0, t.z); return x; }); m.scale.setScalar(el(m, dt) * (t.build > 0 ? 1 - t.build / R.towerBuild * 0.5 : 1) * (1.05 + (t.lvl - 1) * 0.16)); for (let j = 0; j < t.lvl - 1; j++) this.#bar(t.x + (j - (t.lvl - 2) / 2) * 0.5, 3.95, t.z, 0.24, 1, '#ffc43a', 0.24); if (t.hp < t.maxHp) this.#bar(t.x, 3.2, t.z, 1.4, t.hp / t.maxHp, s.i ? '#ff5a48' : '#37c0ff'); } for (const [id, m] of o.towers) if (!live.has(id)) { this.up.remove(m); o.towers.delete(id); }
  }
  #fx(dt) {
    let n = 0; for (const p of this.parts) { p.l -= p.d * dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt; const carry = p.d === 999; if (n < 340 && (p.l > 0 || carry)) { tmpM.compose(v0.set(p.x, p.y, p.z), q0.identity(), s0.setScalar(p.s * (carry ? 1 : Math.sin(Math.min(1, p.l * 1.4) * 1.57)))); this.puffs.setMatrixAt(n, tmpM); this.puffs.setColorAt(n++, p.col); } } this.parts = this.parts.filter(p => p.l > 0); this.puffs.count = n; this.puffs.visible = n > 0; this.puffs.instanceMatrix.needsUpdate = true; this.puffs.instanceColor.needsUpdate = true;
    n = 0; for (const l of this.lines) { l.l -= dt; if (l.l <= 0) continue; const a = V(...l.a), b = V(...l.b), d = b.clone().sub(a), len = d.length() || 0.01; tmpM.compose(a.add(b).multiplyScalar(0.5), q0.setFromUnitVectors(UP, d.normalize()), s0.set(1.3, len, 1.3)); this.bolts.setMatrixAt(n, tmpM); this.bolts.setColorAt(n++, c0.set(l.l > 0.08 ? '#ffffff' : '#7fe9ff')); } this.lines = this.lines.filter(l => l.l > 0); this.bolts.count = n; this.bolts.visible = n > 0; this.bolts.instanceMatrix.needsUpdate = true; this.bolts.instanceColor.needsUpdate = true;
    const live = new Set(); for (const p of this.b.projs) { if (p.x === undefined) continue; live.add(p.id); let m = this.proj.get(p.id); if (!m) { m = this.st.mesh(p.kind, null); m.receiveShadow = false; m.scale.setScalar(1.35); m.position.set(p.sx, p.sy, p.sz); this.proj.set(p.id, m); this.up.add(m); } v0.set(p.x, p.y, p.z); if (v0.distanceToSquared(m.position) > 1e-4) { m.lookAt(v0); } m.position.lerp(v0, smooth(26, dt)); if (['pasteque', 'os', 'colis'].includes(p.kind)) m.rotateX(this.t * 12); } for (const [id, m] of this.proj) if (!live.has(id)) { this.up.remove(m); this.proj.delete(id); }
    for (const d of this.drops) { d.t += dt; const k = Math.min(1, d.t / d.d), e = k * k; d.m.position.set(d.x + 5 * (1 - e), 22 * (1 - e) - 0.3, d.z - 4 * (1 - e)); d.m.rotation.set(0, k < 1 ? d.t * 7 : 0.4, k < 1 ? 0.3 : 0); if (k < 1) this.puff(d.m.position.x, d.m.position.y + 1, d.m.position.z, 2, ['#ffb02e', '#ffffff'], { s: 0.8, v: 0.5, up: 0, g: 0, life: 0.35 }); else { const a = d.t - d.d; d.m.scale.set(0.95 + Math.sin(a * 18) * 0.25 * Math.max(0, 0.5 - a), 0.95 - Math.sin(a * 18) * 0.35 * Math.max(0, 0.5 - a), 0.95); if (a > 0.7) d.m.scale.multiplyScalar(Math.max(0.01, 1 - (a - 0.7) * 3)); } } for (const d of this.drops) if (d.t > d.d + 1.03) this.up.remove(d.m); this.drops = this.drops.filter(d => d.t <= d.d + 1.03);
    for (const r of this.rings) { r.l -= dt; r.wait -= dt; r.g.children[1].scale.setScalar(1 + Math.sin(this.t * 9) * 0.03); if (r.wait <= 0 && r.spell !== 'meteore') { const a = Math.random() * 6.3, q = Math.sqrt(Math.random()) * r.r, x = r.x + Math.cos(a) * q, z = r.z + Math.sin(a) * q; if (r.spell === 'pluie' && Math.random() < dt * 40) { this.parts.push({ x, y: 6, z, vx: 0, vy: -9, vz: 0, s: 0.5, l: 1, d: 1.6, g: 8, col: new T.Color('#ff4a1f') }); this.puff(x, 0.2, z, 1, '#ffb02e', { s: 0.5, v: 0.5, up: 2, g: -1 }); } else if (r.spell === 'gel' && Math.random() < dt * 20) this.puff(x, 0.2, z, 1, '#d9f5ff', { s: 0.35, v: 0.3, up: 0.9, g: 0, life: 0.9 }); else if (r.spell === 'calin' && Math.random() < dt * 24) this.puff(x, 0.3, z, 1, ['#7ee05a', '#ff8fb5'], { s: 0.35, v: 0.3, up: 2, g: -1, life: 0.8 }); else if (r.spell === 'rage' && Math.random() < dt * 24) this.puff(x, 0.3, z, 1, ['#ff3d7f', '#ffb02e'], { s: 0.35, v: 0.5, up: 3, g: -1 }); } if (r.l <= 0) { this.scene.remove(r.g); this.#free(r.g); } } this.rings = this.rings.filter(r => r.l > 0);
  }
  dispose() { this.crowd.dispose(); this.deco.forEach(d => d.dispose()); this.tex.dispose(); this.water.dispose(); this.footTex.dispose(); this.feet.dispose(); this.ownMat.forEach(m => m.dispose()); this.ownGeo.forEach(g => g.dispose()); this.rings.forEach(r => this.#free(r.g)); if (this.aim) this.#free(this.aim); [this.puffs, this.bolts, this.bars].forEach(i => i.dispose()); this.scene.background.dispose(); this.scene.sun.shadow.dispose?.(); }
}
const WOODY = '#9a6238';
