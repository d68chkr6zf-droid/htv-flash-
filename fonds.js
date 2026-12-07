/* =========================================================
   HTV Flash : fonds verts (incrustation)
   Le studio a un mur vert (3 m × 2 m) et un sol vert (3 m × 4 m).
   Le vert du mur est remplacé par une image de mur, le vert du sol par une image de sol
   posée en perspective. Chaque thème a ses fonds (fournis par l'appli + ceux ajoutés dans les Réglages).
   ========================================================= */

const BG_DIR = 'Fonds HTV';
const bgState = { wall: '', floor: '', scene: '' }; // choix de la séance en cours (id de fond, '' = sans)
let bgCustom = null; // [{ id, theme, kind: 'wall'|'floor', name, blob }]
const bgImgCache = new Map();

const bgPairs = () => (settings.bgPair && typeof settings.bgPair === 'object' ? settings.bgPair : {}); // mur -> sol associé
const bgHidden = () => (Array.isArray(settings.bgHidden) ? settings.bgHidden : []); // fonds décochés dans les Réglages
const bgSeam = () => Math.min(100, Math.max(0, Number(settings.bgSeam ?? 52))); // hauteur de la jonction mur/sol, en % de la hauteur de la photo
const bgTol = () => Number(settings.bgTol ?? 50); // force du détourage (0 à 100)
const bgActive = () => Boolean(bgState.wall || bgState.floor || bgState.scene);
const bgKey = () => `${bgState.scene}|${bgState.wall}|${bgState.floor}|${bgSeam()}|${bgTol()}`;
// fond d'une photo : le sien (choisi dans la vue en grand) ou, à défaut, celui de toute la séance
// la jonction suit le curseur général, sauf si on l'a réglée pour cette photo (ownSeam, dans la vue en grand)
// correction automatique du vert : pour toutes les photos (settings.bgAuto) ou réglée pour une photo (bg.auto)
const bgAutoAll = () => Boolean(settings.bgAuto);
const bgFor = (p) => (p && p.bg
  ? { ...p.bg, seam: p.bg.ownSeam ?? bgSeam(), auto: p.bg.auto ?? bgAutoAll(), wLum: p.bg.ownWLum ?? (bgState.wLum || 0), fLum: p.bg.ownFLum ?? (bgState.fLum || 0) }
  : { wall: bgState.wall, floor: bgState.floor, scene: bgState.scene, seam: bgSeam(), auto: bgAutoAll(), wLum: bgState.wLum || 0, fLum: bgState.fLum || 0 });
const bgAnyBoth = () => (bgState.wall && bgState.floor) || session.photos.some((p) => p.bg && p.bg.wall && p.bg.floor);
const bgActiveFor = (p) => { const s = bgFor(p); return Boolean(s.wall || s.floor || s.scene || s.auto); };
const bgKeyFor = (p) => { const s = bgFor(p); return `${s.scene}|${s.wall}|${s.floor}|${s.seam}|${bgTol()}|${JSON.stringify(s.move || '')}|${s.auto ? 'A' : ''}|${s.wLum || 0}|${s.fLum || 0}`; };
// déplacement des personnes sur le décor : { x, y } en fraction de la photo, s = échelle
const bgMoved = (m) => Boolean(m && (m.x || m.y || (m.s && m.s !== 1)));
const BG_SUB = { wall: 'murs', floor: 'sols', scene: 'decors' };
const BG_LABEL = { wall: 'mur(s)', floor: 'sol(s)', scene: 'décor(s) complet(s)' };

async function bgLoadCustom() {
  if (bgCustom) return bgCustom;
  try { bgCustom = (await db.get('bgs')) || []; } catch { bgCustom = []; }
  return bgCustom;
}
async function bgSaveCustom() { try { await db.set('bgs', bgCustom); } catch (e) { console.warn(e); } }

/* ---------- Fonds fournis par l'appli, dessinés pour chaque thème ---------- */
const BG_ART = {
  classique: { wall: ['#2a2214', '#0a0a0a'], dots: ['#d4af37', '#f5e6b3', '#fff'], floor: 'marble', fc: ['#141414', '#262019'], fs: ['#d4af37'] },
  clair: { wall: ['#ffffff', '#e7e2d8'], dots: ['#ffffff', '#f0e6d2'], floor: 'planks', fc: ['#e9dcc5', '#d6c3a3'] },
  hiver: { wall: ['#3e6a96', '#0d1f33'], dots: ['#ffffff', '#cfeaff', '#8fd3ff'], floor: 'snow', fc: ['#f4f9ff', '#d5e6f5'] },
  printemps: { wall: ['#fde9f0', '#cfeccc'], dots: ['#ec6f9e', '#ffffff', '#ffd1e3'], floor: 'grass', fc: ['#79b863', '#4f8f3e'], fs: ['#ffffff', '#ffd84d', '#ec6f9e'] },
  ete: { wall: ['#7fdcf0', '#ffe8b8'], dots: ['#ffffff', '#fff3c4'], floor: 'sand', fc: ['#f1d9a6', '#dcbc80'], fs: ['#ffffff'] },
  automne: { wall: ['#9a4a16', '#2a1608'], dots: ['#ff9a2e', '#ffd28a', '#c8451c'], floor: 'leaves', fc: ['#5a3a1c', '#3d2611'], fs: ['#ff9a2e', '#c8451c', '#e8b04b', '#8a3b12'] },
  halloween: { wall: ['#4a2468', '#0e0a12'], dots: ['#ff7b00', '#8f3fd1', '#ffb35c'], floor: 'tiles', fc: ['#2a2430', '#16121a'], fs: ['#ff7b00'] },
  noel: { wall: ['#8e1a28', '#0f2a1a'], dots: ['#e8b04b', '#fff4d6', '#ff5d5d', '#7fe08a'], floor: 'snow', fc: ['#fbfdff', '#dfe9f2'], fs: ['#e8b04b'] },
  'nouvel-an': { wall: ['#262b66', '#05060f'], dots: ['#e9c46a', '#ffffff', '#b8c0ff'], floor: 'marble', fc: ['#0b0c16', '#1a1c33'], fs: ['#e9c46a', '#ffffff', '#b8c0ff'] },
  'saint-valentin': { wall: ['#d63a74', '#3b0a1e'], dots: ['#ff8fb8', '#ffffff', '#ffd1e0'], floor: 'planks', fc: ['#f4d6de', '#e2b5c2'], fs: ['#c2185b', '#ff5d8f'] },
  paques: { wall: ['#efe7ff', '#fff3c9'], dots: ['#8b6fe0', '#ffc94a', '#ffffff'], floor: 'grass', fc: ['#9ad07f', '#6aa955'], fs: ['#ffc94a', '#ffffff', '#c7b4ff'] },
  mariage: { wall: ['#ffffff', '#efe3d3'], dots: ['#ffffff', '#f3e3c8', '#d8b4a0'], floor: 'marble', fc: ['#fbf8f3', '#e9e0d2'], fs: ['#d8b4a0', '#ffffff'] },
};
function bgRand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function bgDrawWall(theme, W = 1500, H = 1000) {
  const a = BG_ART[theme] || BG_ART.classique;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.5, W * 0.75);
  g.addColorStop(0, a.wall[0]); g.addColorStop(1, a.wall[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = bgRand(theme.length * 977 + 13);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) { // bokeh
    const px = r() * W, py = r() * H * 0.9, rad = 12 + r() * 60;
    const col = a.dots[i % a.dots.length];
    const rg = x.createRadialGradient(px, py, 0, px, py, rad);
    rg.addColorStop(0, col); rg.addColorStop(0.65, col); rg.addColorStop(1, 'transparent');
    x.globalAlpha = 0.08 + r() * 0.22;
    x.fillStyle = rg; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
  }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  const v = x.createLinearGradient(0, 0, 0, H); // léger assombrissement en bas, vers le sol
  v.addColorStop(0.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  return c;
}
function bgDrawFloor(theme, W = 1200, H = 1600) {
  const a = BG_ART[theme] || BG_ART.classique;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d');
  const r = bgRand(theme.length * 131 + 7);
  const lg = x.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, a.fc[1]); lg.addColorStop(1, a.fc[0]);
  x.fillStyle = lg; x.fillRect(0, 0, W, H);
  const noise = (n, col, size, alpha) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.globalAlpha = r() * alpha; x.fillRect(r() * W, r() * H, size * (0.5 + r()), size * (0.5 + r())); } x.globalAlpha = 1; };
  if (a.floor === 'planks') {
    const pw = W / 8;
    for (let i = 0; i < 8; i++) {
      for (let y = -r() * 400; y < H; y += 380 + r() * 200) {
        x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.06})`;
        x.fillRect(i * pw, y, pw, 400);
        x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i * pw, y, pw, 3);
      }
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i * pw, 0, 3, H);
    }
    x.strokeStyle = 'rgba(0,0,0,.06)';
    for (let i = 0; i < 260; i++) { const px = r() * W; x.beginPath(); x.moveTo(px, r() * H); x.lineTo(px + (r() - 0.5) * 6, r() * H); x.stroke(); }
  } else if (a.floor === 'tiles' || a.floor === 'marble') {
    const n = a.floor === 'tiles' ? 6 : 4, tw = W / n, th = tw;
    for (let i = 0; i < n; i++) for (let j = 0; j * th < H; j++) {
      x.fillStyle = (i + j) % 2 ? a.fc[0] : a.fc[1]; x.fillRect(i * tw, j * th, tw, th);
      if (a.floor === 'marble') { x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2; x.beginPath(); x.moveTo(i * tw + r() * tw, j * th); x.bezierCurveTo(i * tw + r() * tw, j * th + th / 3, i * tw + r() * tw, j * th + th / 2, i * tw + r() * tw, j * th + th); x.stroke(); }
    }
    x.strokeStyle = a.fs ? a.fs[0] : 'rgba(0,0,0,.4)'; x.globalAlpha = 0.5; x.lineWidth = 3;
    for (let i = 1; i < n; i++) { x.beginPath(); x.moveTo(i * tw, 0); x.lineTo(i * tw, H); x.stroke(); }
    for (let j = 1; j * th < H; j++) { x.beginPath(); x.moveTo(0, j * th); x.lineTo(W, j * th); x.stroke(); }
    x.globalAlpha = 1;
  } else if (a.floor === 'snow') {
    noise(5000, '#ffffff', 6, 0.9); noise(1500, '#b8cde0', 5, 0.35);
    for (let i = 0; i < 40; i++) { const rg = x.createRadialGradient(r() * W, r() * H, 0, r() * W, r() * H, 200); rg.addColorStop(0, 'rgba(255,255,255,.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H); }
  } else if (a.floor === 'grass') {
    for (let i = 0; i < 9000; i++) { x.strokeStyle = r() < 0.5 ? a.fc[0] : a.fc[1]; x.globalAlpha = 0.6; const px = r() * W, py = r() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 8, py - 10 - r() * 14); x.stroke(); }
    x.globalAlpha = 1;
  } else if (a.floor === 'sand') {
    noise(9000, '#fff4d6', 3, 0.6); noise(5000, '#b8935a', 3, 0.35);
  } else if (a.floor === 'leaves') {
    noise(3000, '#2a1608', 5, 0.5);
  }
  if (a.fs) { // éléments éparpillés (pétales, feuilles, confettis…)
    const count = a.floor === 'leaves' ? 420 : a.floor === 'grass' ? 160 : 120;
    for (let i = 0; i < count; i++) {
      x.save(); x.translate(r() * W, r() * H); x.rotate(r() * 7);
      x.fillStyle = a.fs[i % a.fs.length]; x.globalAlpha = 0.75 + r() * 0.25;
      const s = a.floor === 'leaves' ? 14 + r() * 16 : 4 + r() * 6;
      x.beginPath(); x.ellipse(0, 0, s, s * 0.55, 0, 0, 7); x.fill(); x.restore();
    }
  }
  return c;
}
async function bgList(theme = currentThemeId(), kind = 'wall') {
  if (kind === 'scene') {
    return (await bgLoadCustom()).filter((b) => b.theme === theme && b.kind === 'scene');
  }
  const photos = (BG_PHOTOS[theme] || []).filter((s) => s.kind === kind).map((s) => ({ id: `photo:${theme}:${s.key}`, theme, kind, name: s.name, credit: s.credit, builtin: true }));
  const list = (BG_SCENES[theme] || []).map((s) => ({ id: `app:${theme}:${kind}:${s.key}`, theme, kind, name: s.name, builtin: true }));
  list.push({ id: `app:${theme}:${kind}`, theme, kind, name: 'Fond HTV Flash', builtin: true });
  if (photos.length) list.length = 0; // les vraies photos remplacent les fonds dessinés
  list.unshift(...photos);
  // bibliothèque d'images : si le dossier du thème contient des images, ce sont elles qui sont proposées
  const lib = libItems.filter((i) => i.theme === theme && i.kind === kind);
  if (lib.length) list.splice(0, list.length, ...lib);
  (await bgLoadCustom()).filter((b) => b.theme === theme && b.kind === kind).forEach((b) => list.push(b));
  return list;
}
async function bgImage(id) {
  if (!id) return null;
  if (bgImgCache.has(id)) return bgImgCache.get(id);
  let img;
  if (id.startsWith('lib:')) {
    img = await libImage(id);
    if (!img) return null;
  } else if (id.startsWith('photo:')) {
    const [, theme, key] = id.split(':');
    const s = (BG_PHOTOS[theme] || []).find((x) => x.key === key);
    if (!s) return null;
    img = await createImageBitmap(await (await fetch(s.src)).blob());
  } else if (id.startsWith('app:')) {
    const [, theme, kind, scene] = id.split(':');
    img = (scene && bgSceneDraw(theme, scene, kind)) || (kind === 'wall' ? bgDrawWall(theme) : bgDrawFloor(theme));
  } else {
    const b = (await bgLoadCustom()).find((x) => x.id === id);
    if (!b) return null;
    img = await createImageBitmap(b.blob);
  }
  bgImgCache.set(id, img);
  return img;
}
async function bgPreviewUrl(id) {
  const img = await bgImage(id);
  if (!img) return '';
  const w = 240, h = Math.round((img.height / img.width) * w);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.8);
}

/* ---------- Incrustation ---------- */
// image du mur ou du sol éclaircie / assombrie (lum de -50 à +50), gardée en mémoire
const bgLumCache = new WeakMap();
function bgLumImage(img, lum) {
  if (!img || !lum) return img;
  let m = bgLumCache.get(img);
  if (!m) { m = new Map(); bgLumCache.set(img, m); }
  if (m.has(lum)) return m.get(lum);
  const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
  const x = c.getContext('2d');
  x.filter = `brightness(${1 + lum / 100})`;
  x.drawImage(img, 0, 0);
  m.set(lum, c);
  return c;
}
function bgDrawScene(ctx, W, H, wall, floor, seam = bgSeam(), wLum = 0, fLum = 0) {
  wall = bgLumImage(wall, wLum);
  floor = bgLumImage(floor, fLum);
  // un seul fond choisi : il remplace tout le vert ; les deux : la jonction les partage
  const pct = wall && floor ? seam : wall ? 100 : 0;
  const seamY = Math.round((H * pct) / 100);
  if (wall && seamY > 0) { // mur : couvre la zone au-dessus de la jonction, calé en bas
    // l'image garde toute sa largeur (rien n'est coupé sur les côtés) et une taille fixe :
    // la jonction la fait glisser sans la zoomer
    const s = W / wall.width;
    const dh = wall.height * s;
    if (seamY - dh > 0) { // image moins haute que la photo : le haut est complété par un flou de la même image
      const cs = Math.max(W / wall.width, seamY / wall.height) * 1.1;
      const cw = wall.width * cs, ch = wall.height * cs;
      ctx.save();
      ctx.filter = `blur(${Math.round(W / 60)}px)`;
      ctx.drawImage(wall, (W - cw) / 2, seamY - ch, cw, ch);
      ctx.restore();
    }
    ctx.drawImage(wall, 0, seamY - dh, W, dh);
  }
  if (floor && seamY < H) { // sol 3 m × 4 m : le haut de l'image touche le mur, le bas vient vers l'appareil
    // taille fixe aussi : le sol est calculé pour toute la hauteur et glisse vers le bas avec la jonction
    const rows = H - seamY, far = 2.4;
    for (let y = 0; y < rows; y++) {
      const t = (y + 0.5) / H;
      const z = 1 / (1 / far + t * (1 - 1 / far));
      const v = (far - z) / (far - 1);
      const rowW = W * (far / z) / 1; // largeur du mur à la jonction, plus large vers l'avant
      ctx.drawImage(floor, 0, Math.min(floor.height - 1, v * floor.height), floor.width, 1, (W - rowW) / 2, seamY + y, rowW, 1.6);
    }
  }
  return seamY;
}
// couleur du fond vert mesurée sur la photo (bords haut, gauche et droite) : chromaticité moyenne et dispersion
function bgScreenStats(pd, W, H) {
  const p = pd.data;
  const step = Math.max(1, Math.round(Math.sqrt((W * H) / 60000)));
  const pts = [];
  const take = (x, y) => {
    const i = (y * W + x) * 4, r = p[i], g = p[i + 1], b = p[i + 2];
    if (g < 30 || g <= r * 1.05 || g <= b * 1.05) return; // pas vert
    const s = r + g + b;
    pts.push([r / s, g / s, r, g, b]);
  };
  const bandY = Math.round(H * 0.18), bandX = Math.round(W * 0.1);
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (y < bandY || x < bandX || x >= W - bandX) take(x, y);
  if (pts.length < 50) return null;
  // moyenne robuste : médiane de chaque composante
  const med = (k) => { const a = pts.map((q) => q[k]).sort((u, v) => u - v); return a[a.length >> 1]; };
  const mr = med(0), mg = med(1);
  const d = pts.map((q) => Math.hypot(q[0] - mr, q[1] - mg)).sort((u, v) => u - v);
  const t1 = Math.max(0.02, d[Math.floor(d.length * 0.97)]); // teinte du fond, tolérance serrée
  // luminosité du fond (vert clair) : un vert nettement plus sombre (pull, sapin…) n'est pas du fond
  const L = pts.map((q) => q[2] + q[3] + q[4]).sort((u, v) => u - v);
  const lMed = L[L.length >> 1];
  // vert « propre » : la couleur médiane du fond, partout la même (sans plis ni ombres)
  return { mr, mg, t1, t2: t1 + Math.max(0.035, t1 * 0.6), lMed, lFull: lMed * 0.8, lKeep: lMed * 0.68, lDark: lMed * 0.22, clean: [med(2), med(3), med(4)] };
}
// détourage « correction auto » : distance à la couleur du fond, sans tenir compte de la luminosité (plis, ombres)
function bgKeyAuto(photo, scene, W, H, y0, y1, st, alpha) {
  const p = photo.data, s = scene ? scene.data : null;
  const { mr, mg, t1, t2, lMed } = st;
  const spill = t2 * 1.4;
  const k = Math.max(1, Math.floor(Math.max(W, H) / 1200));
  const w = Math.ceil(W / k), h = Math.ceil(H / k);
  // 0) luminosité du fond vert, zone par zone (le fond est souvent plus sombre dans les coins ou au sol)
  const bs = Math.max(8, Math.ceil(Math.max(W, H) / 40));
  const gw = Math.ceil(W / bs), gh = Math.ceil(H / bs);
  let Ref = new Float32Array(gw * gh);
  {
    const hist = new Uint32Array(gw * gh * 64), cnt = new Uint32Array(gw * gh);
    const sp = Math.max(1, Math.floor(bs / 10));
    for (let y = y0; y < y1; y += sp) for (let xx = 0; xx < W; xx += sp) {
      const i = (y * W + xx) * 4, r = p[i], g = p[i + 1], b = p[i + 2];
      if (g <= r || g <= b) continue;
      const sum = r + g + b;
      if (Math.hypot(r / sum - mr, g / sum - mg) > t1) continue;
      const c = ((y / bs) | 0) * gw + ((xx / bs) | 0);
      hist[c * 64 + Math.min(63, (sum / 12) | 0)]++; cnt[c]++;
    }
    const minN = Math.max(6, ((bs / sp) ** 2) * 0.08);
    for (let c = 0; c < gw * gh; c++) {
      if (cnt[c] < minN) continue;
      let acc = 0; const lim = cnt[c] * 0.9;
      for (let bn = 0; bn < 64; bn++) { acc += hist[c * 64 + bn]; if (acc >= lim) { Ref[c] = bn * 12 + 6; break; } }
    }
    // un vêtement vert peut remplir une zone entière : on garde la zone la plus claire des environs (≈ 15 % de l'image)
    const M = new Float32Array(gw * gh), RR = 6;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      let m = 0;
      for (let yy = Math.max(0, y - RR); yy <= Math.min(gh - 1, y + RR); yy++) for (let xx = Math.max(0, x - RR); xx <= Math.min(gw - 1, x + RR); xx++) if (Ref[yy * gw + xx] > m) m = Ref[yy * gw + xx];
      M[y * gw + x] = m;
    }
    // zones sans fond visible : valeur des voisines (sinon la valeur générale)
    for (let it = 0; it < gw + gh; it++) {
      let todo = 0;
      for (let c = 0; c < gw * gh; c++) {
        if (M[c]) continue;
        const x = c % gw; let s = 0, n = 0;
        for (const nb of [x > 0 ? c - 1 : -1, x < gw - 1 ? c + 1 : -1, c - gw, c + gw]) if (nb >= 0 && nb < gw * gh && M[nb] > 0) { s += M[nb]; n++; }
        if (n) M[c] = -s / n; else todo++;
      }
      for (let c = 0; c < gw * gh; c++) if (M[c] < 0) M[c] = -M[c];
      if (!todo) break;
    }
    for (let c = 0; c < gw * gh; c++) if (!M[c]) M[c] = lMed;
    // adoucissement
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      let s = 0, n = 0;
      for (let yy = Math.max(0, y - 1); yy <= Math.min(gh - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(gw - 1, x + 1); xx++) { s += M[yy * gw + xx]; n++; }
      Ref[y * gw + x] = s / n;
    }
  }
  const refAt = (x, y) => { // lecture lissée
    const fx = Math.min(gw - 1, Math.max(0, x / bs - 0.5)), fy = Math.min(gh - 1, Math.max(0, y / bs - 0.5));
    const x0 = fx | 0, yb = fy | 0, x1 = Math.min(gw - 1, x0 + 1), yb1 = Math.min(gh - 1, yb + 1), tx = fx - x0, ty = fy - yb;
    return (Ref[yb * gw + x0] * (1 - tx) + Ref[yb * gw + x1] * tx) * (1 - ty) + (Ref[yb1 * gw + x0] * (1 - tx) + Ref[yb1 * gw + x1] * tx) * ty;
  };
  const RefL = new Float32Array(w * h); // référence par case de la copie réduite
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) RefL[y * w + x] = refAt((x + 0.5) * k, (y + 0.5) * k);
  // 1) transparence de chaque pixel (1 = fond vert)
  //    A = sûr : le vert clair du fond ; B = possible : même teinte mais plus sombre (pli, ombre… ou pull vert)
  const A = new Float32Array(W * H), B = new Uint8Array(W * H);
  const Ls = new Float32Array(w * h), Ln = new Float32Array(w * h); // luminosité moyenne par case (copie réduite)
  for (let y = y0; y < y1; y++) {
    let i = y * W * 4, j = y * W;
    const ry = ((y / k) | 0) * w;
    for (let xx = 0; xx < W; xx++, i += 4, j++) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const sum = r + g + b;
      const c = ry + ((xx / k) | 0);
      Ls[c] += sum; Ln[c]++;
      const lr = RefL[c], lFull = lr * 0.8, lKeep = lr * 0.68, lDark = lr * 0.22;
      const m = r > b ? r : b;
      if (g <= m) continue;
      const d = Math.hypot(r / sum - mr, g / sum - mg);
      if (d >= spill) continue; // vert d'un vêtement, loin du vert du fond : on n'y touche pas
      const ac = d <= t1 ? 1 : d >= t2 ? 0 : (t2 - d) / (t2 - t1);
      if (sum > lDark && ac > 0) B[j] = Math.round(255 * ac * Math.min(1, (sum - lDark) / (lDark * 0.6)));
      // plus sombre que le vert clair du fond : décidé à l'étape 2 (pli/ombre du fond ou vêtement vert)
      const lf = sum >= lFull ? 1 : sum <= lKeep ? 0 : (sum - lKeep) / (lFull - lKeep);
      if (lf <= 0) continue;
      const a = ac * lf;
      A[j] = a;
      p[i + 1] = g - (g - m) * (d < t2 ? 0.9 : 0.55) * lf; // enlève le reflet vert sur les bords des personnes
    }
  }
  // 2) plis et ombres du fond : on part du vert clair sûr et on s'étend dans le vert plus sombre de même teinte,
  //    tant que la luminosité change en douceur (ombre, pli large, coin plus sombre). Un vêtement vert a un bord net
  //    avec le fond : l'extension s'arrête là. Les plis fins sont ensuite bouchés (fermeture).
  {
    const sureF = new Float32Array(w * h), posF = new Float32Array(w * h);
    for (let y = y0; y < y1; y++) for (let xx = 0; xx < W; xx++) {
      const j = y * W + xx, c = ((y / k) | 0) * w + ((xx / k) | 0);
      sureF[c] += A[j]; posF[c] += B[j] / 255;
    }
    const L = new Float32Array(w * h), state = new Uint8Array(w * h); // 0 rien, 1 possible, 2 fond
    for (let c = 0; c < w * h; c++) {
      if (!Ln[c]) continue;
      L[c] = Ls[c] / Ln[c];
      if (sureF[c] / Ln[c] > 0.85) state[c] = 2; else if (posF[c] / Ln[c] > 0.6) state[c] = 1;
    }
    // luminosité adoucie (flou) : un bord net (vêtement) reste une forte marche, une ombre reste une pente douce
    const rb = Math.max(1, Math.round(Math.max(w, h) / 400));
    const blur = (src, dst, horiz) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let t = -rb; t <= rb; t++) {
          const xx = horiz ? x + t : x, yy = horiz ? y : y + t;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const c = yy * w + xx; if (!Ln[c]) continue; s += src[c]; n++;
        }
        dst[y * w + x] = n ? s / n : src[y * w + x];
      }
    };
    const Lt = new Float32Array(w * h);
    blur(L, Lt, true); blur(Lt, L, false);
    const delta = lMed * 0.02; // variation de luminosité admise d'une case à la voisine
    // points de départ : vert clair sûr, assez lumineux, et pas un point isolé (un pull peut avoir quelques pixels clairs)
    {
      const seed = new Uint8Array(w * h);
      for (let c = 0; c < w * h; c++) if (state[c] === 2 && L[c] >= RefL[c] * 0.8) seed[c] = 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const c = y * w + x;
        if (state[c] !== 2) continue;
        let ok = seed[c];
        for (let t = 1; ok && t <= 2; t++) ok = (x < t || seed[c - t]) && (x + t >= w || seed[c + t]) && (y < t || seed[c - t * w]) && (y + t >= h || seed[c + t * w]);
        if (!ok) state[c] = 1;
      }
    }
    const q = new Int32Array(w * h); let qh = 0, qt = 0;
    for (let c = 0; c < w * h; c++) if (state[c] === 2) q[qt++] = c;
    while (qh < qt) {
      const c = q[qh++], x = c % w;
      const nb = [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c >= w ? c - w : -1, c + w < w * h ? c + w : -1];
      for (const n of nb) if (n >= 0 && state[n] === 1 && Math.abs(L[n] - L[c]) <= delta * RefL[c] / lMed) { state[n] = 2; q[qt++] = n; }
    }
    // fermeture : bouche les plis fins (moins de ~2,5 % de la largeur) au milieu du fond
    const R = Math.max(2, Math.round(Math.max(w, h) * 0.012));
    let G = new Uint8Array(w * h), T2 = new Uint8Array(w * h);
    for (let c = 0; c < w * h; c++) G[c] = state[c] === 2 ? 1 : 0;
    const morph = (dil) => {
      for (let r = 0; r < R; r++) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = y * w + x, a1 = x > 0 ? G[c - 1] : G[c], a2 = x < w - 1 ? G[c + 1] : G[c]; T2[c] = dil ? (G[c] | a1 | a2) : (G[c] & a1 & a2); }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = y * w + x, a1 = y > 0 ? T2[c - w] : T2[c], a2 = y < h - 1 ? T2[c + w] : T2[c]; G[c] = dil ? (T2[c] | a1 | a2) : (T2[c] & a1 & a2); }
      }
    };
    morph(true); morph(false);
    for (let c = 0; c < w * h; c++) if (state[c] === 1 && G[c]) state[c] = 2;
    // les pixels « possibles » des cases reconnues comme fond passent en fond
    for (let y = y0; y < y1; y++) {
      let i = y * W * 4, j = y * W;
      const ry = ((y / k) | 0) * w;
      for (let xx = 0; xx < W; xx++, i += 4, j++) {
        const sc = state[ry + ((xx / k) | 0)];
        if (sc === 1 && A[j] > 0) { A[j] = 0; continue; } // vert plus sombre, pas relié au fond : vêtement, on n'y touche pas
        if (!B[j] || sc !== 2) continue;
        const a = B[j] / 255;
        if (a <= A[j]) continue;
        A[j] = a;
        const r = p[i], b = p[i + 2], m = r > b ? r : b;
        if (p[i + 1] > m) p[i + 1] = m + (p[i + 1] - m) * 0.1;
      }
    }
  }
  // 3) nettoyage : les traits fins restés opaques (plis, coutures du tissu) disparaissent, les personnes restent
  //    (fait sur une copie réduite de la transparence, pour rester rapide sur les grandes photos)
  const O = new Float32Array(w * h), T = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0, n = 0;
    for (let yy = y * k; yy < Math.min(H, y * k + k); yy++) for (let xx = x * k; xx < Math.min(W, x * k + k); xx++) { sum += 1 - A[yy * W + xx]; n++; }
    O[y * w + x] = sum / n;
  }
  const pass = (src, dst, horiz, useMin) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = src[i];
      const a1 = horiz ? (x > 0 ? src[i - 1] : v) : (y > 0 ? src[i - w] : v);
      const a2 = horiz ? (x < w - 1 ? src[i + 1] : v) : (y < h - 1 ? src[i + w] : v);
      if (useMin) { if (a1 < v) v = a1; if (a2 < v) v = a2; } else { if (a1 > v) v = a1; if (a2 > v) v = a2; }
      dst[i] = v;
    }
  };
  for (let n = 0; n < 2; n++) { pass(O, T, true, true); pass(T, O, false, true); } // érosion
  for (let n = 0; n < 2; n++) { pass(O, T, true, false); pass(T, O, false, false); } // dilatation
  const opac = (x, y) => { // lecture lissée de la copie réduite
    const fx = Math.min(w - 1, Math.max(0, (x + 0.5) / k - 0.5)), fy = Math.min(h - 1, Math.max(0, (y + 0.5) / k - 0.5));
    const x0 = fx | 0, y0b = fy | 0, x1 = Math.min(w - 1, x0 + 1), y1b = Math.min(h - 1, y0b + 1), tx = fx - x0, ty = fy - y0b;
    const top = O[y0b * w + x0] * (1 - tx) + O[y0b * w + x1] * tx, bot = O[y1b * w + x0] * (1 - tx) + O[y1b * w + x1] * tx;
    return top * (1 - ty) + bot * ty;
  };
  // 4) pose du décor
  for (let y = y0; y < y1; y++) {
    let i = y * W * 4, j = y * W;
    for (let xx = 0; xx < W; xx++, i += 4, j++) {
      const o = opac(xx, y);
      const a = o > 0.97 ? A[j] : Math.max(A[j], 1 - o);
      if (a <= 0) continue;
      if (alpha) { p[i + 3] = Math.round(255 * (1 - a)); continue; }
      const ia = 1 - a;
      p[i] = p[i] * ia + s[i] * a;
      p[i + 1] = p[i + 1] * ia + s[i + 1] * a;
      p[i + 2] = p[i + 2] * ia + s[i + 2] * a;
    }
  }
}
function bgKeyPixels(photo, scene, W, H, seamY, hasWall, hasFloor, alpha = false, auto = null) {
  if (auto) return bgKeyAuto(photo, scene, W, H, hasWall ? 0 : seamY, hasFloor ? H : seamY, auto, alpha);
  const p = photo.data, s = scene ? scene.data : null;
  const tol = bgTol() / 100;
  const lo = 0.26 - tol * 0.2, hi = lo + 0.16;
  const y0 = hasWall ? 0 : seamY, y1 = hasFloor ? H : seamY;
  for (let y = y0; y < y1; y++) {
    let i = y * W * 4;
    for (let xx = 0; xx < W; xx++, i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      const m = r > b ? r : b;
      if (g <= m) continue;
      const k = (g - m) / g;
      let a = (k - lo) / (hi - lo);
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      const bright = (g - 25) / 35; // pas de détourage dans le noir (cheveux, ombres profondes)
      if (bright < 1) a *= bright < 0 ? 0 : bright;
      if (k > lo * 0.5) p[i + 1] = m + (g - m) * 0.15; // retire le reflet vert sur les bords
      if (alpha) { if (a > 0) p[i + 3] = Math.round(255 * (1 - a)); continue; } // personnes seules (fond transparent)
      if (a > 0) {
        const ia = 1 - a;
        p[i] = p[i] * ia + s[i] * a;
        p[i + 1] = p[i + 1] * ia + s[i + 1] * a;
        p[i + 2] = b * ia + s[i + 2] * a;
      }
    }
  }
}
// dessine la photo (canvas, image…) avec les fonds choisis ; renvoie un canvas
async function bgComposite(src, W, H, st = bgFor(null)) {
  const [wall, floor, scene] = await Promise.all([bgImage(st.wall), bgImage(st.floor), bgImage(st.scene)]);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, W, H);
  if (scene) { // décor complet : une seule photo remplace tout le vert (mur et sol), calée en bas
    const sc = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const sctx = sc.getContext('2d');
    const s = Math.max(W / scene.width, H / scene.height);
    const dw = scene.width * s, dh = scene.height * s;
    sctx.drawImage(scene, (W - dw) / 2, H - dh, dw, dh);
    const pd = ctx.getImageData(0, 0, W, H);
    bgKeyPixels(pd, sctx.getImageData(0, 0, W, H), W, H, 0, true, true, false, st.auto ? bgScreenStats(pd, W, H) : null);
    ctx.putImageData(pd, 0, 0);
    return c;
  }
  if (!wall && !floor) {
    if (!st.auto) return c;
    // aucun décor : la correction nettoie le vert lui-même (un vert uni, sans plis ni ombres, sans reflets)
    const pd0 = ctx.getImageData(0, 0, W, H);
    const stats = bgScreenStats(pd0, W, H);
    if (!stats) return c;
    const gc = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const gctx = gc.getContext('2d');
    gctx.fillStyle = `rgb(${stats.clean.join(',')})`;
    gctx.fillRect(0, 0, W, H);
    bgKeyPixels(pd0, gctx.getImageData(0, 0, W, H), W, H, 0, true, true, false, stats);
    ctx.putImageData(pd0, 0, 0);
    return c;
  }
  const sc = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const sctx = sc.getContext('2d');
  const seamY = bgDrawScene(sctx, W, H, wall, floor, st.seam, st.wLum || 0, st.fLum || 0);
  const pd = ctx.getImageData(0, 0, W, H);
  const auto = st.auto ? bgScreenStats(pd, W, H) : null;
  if (bgMoved(st.move)) { // personnes déplacées / agrandies : détourées puis posées sur le décor
    bgKeyPixels(pd, null, W, H, seamY, Boolean(wall), Boolean(floor), true, auto);
    const subj = Object.assign(document.createElement('canvas'), { width: W, height: H });
    subj.getContext('2d').putImageData(pd, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(sc, 0, 0);
    const s = st.move.s || 1, dw = W * s, dh = H * s;
    ctx.drawImage(subj, (W - dw) / 2 + (st.move.x || 0) * W, H - dh + (st.move.y || 0) * H, dw, dh);
    return c;
  }
  bgKeyPixels(pd, sctx.getImageData(0, 0, W, H), W, H, seamY, Boolean(wall), Boolean(floor), false, auto);
  ctx.putImageData(pd, 0, 0);
  return c;
}
// photo en grand (JPEG ou aperçu du RAW), redressée, limitée à maxSide pixels
async function bgPhotoCanvas(photo, maxSide = 4500) {
  const { blob, orientation } = await displaySource(photo);
  const probe = await createImageBitmap(blob, photo.rawOnly ? { imageOrientation: 'none' } : {});
  const s = Math.min(1, maxSide / Math.max(probe.width, probe.height));
  const bw = Math.round(probe.width * s), bh = Math.round(probe.height * s);
  const rot = orientation === 6 || orientation === 8;
  const c = Object.assign(document.createElement('canvas'), { width: rot ? bh : bw, height: rot ? bw : bh });
  const ctx = c.getContext('2d');
  if (photo.rawOnly) {
    if (orientation === 6) { ctx.translate(c.width, 0); ctx.rotate(Math.PI / 2); }
    else if (orientation === 8) { ctx.translate(0, c.height); ctx.rotate(-Math.PI / 2); }
    else if (orientation === 3) { ctx.translate(c.width, c.height); ctx.rotate(Math.PI); }
  }
  ctx.drawImage(probe, 0, 0, bw, bh);
  probe.close && probe.close();
  return c;
}
// fichier JPEG « …_fond.jpg » à copier dans le dossier du client
async function bgRenderFile(photo) {
  const out = await finalCanvas(photo); // fond vert puis texte (texte.js)
  const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92));
  return new File([blob], `${stem(photo.name)}_${bgActiveFor(photo) ? 'fond' : 'texte'}.jpg`, { type: 'image/jpeg' });
}

/* ---------- Aperçu sur les vignettes de l'étape 2 ---------- */
const bgThumbJobs = new Map();
async function bgThumbFor(photo) {
  if (!bgActiveFor(photo) || !photo.thumb) return photo.thumb || '';
  const key = bgKeyFor(photo);
  if (photo.bgThumb && photo.bgThumb.key === key) return photo.bgThumb.url;
  const job = `${photo.id}|${key}`;
  if (bgThumbJobs.has(job)) return bgThumbJobs.get(job);
  const pr = (async () => {
    const img = new Image();
    img.src = photo.thumb;
    await img.decode();
    const c = await bgComposite(img, img.naturalWidth, img.naturalHeight, bgFor(photo));
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    if (photo.bgThumb) URL.revokeObjectURL(photo.bgThumb.url);
    photo.bgThumb = { key, url: URL.createObjectURL(blob) };
    return photo.bgThumb.url;
  })().finally(() => bgThumbJobs.delete(job));
  bgThumbJobs.set(job, pr);
  return pr;
}
async function bgRefreshTiles() {
  const imgs = $$('#form-grid img[data-pid]');
  for (const img of imgs) {
    const photo = session.photos.find((p) => p.id === img.dataset.pid);
    if (!photo || !photo.thumb) continue;
    try { const url = await bgThumbFor(photo); if (url) img.src = url; } catch (e) { console.warn(e); }
  }
}

/* ---------- Barre de choix des fonds (étape 2) ---------- */
async function renderBgBar() {
  bgChoiceCache = null;
  const bar = $('#bg-bar');
  if (!bar) return;
  const theme = currentThemeId();
  const th = THEMES.find((t) => t.id === theme);
  if (libHandle && !libScanned && (await libPerm(false))) await libScan();
  $('#bg-lib-ask').hidden = !(libHandle && !libScanned);
  // seuls les fonds cochés dans les Réglages sont proposés aux clients
  const shown = (l) => l.filter((b) => !bgHidden().includes(b.id));
  const [walls, floors, scenes] = (await Promise.all([bgList(theme, 'wall'), bgList(theme, 'floor'), bgList(theme, 'scene')])).map(shown);
  if (bgState.scene && !scenes.some((b) => b.id === bgState.scene)) bgState.scene = '';
  if (bgState.wall && !walls.some((b) => b.id === bgState.wall)) bgState.wall = '';
  if (bgState.floor && !floors.some((b) => b.id === bgState.floor)) bgState.floor = '';
  $('#bg-theme').textContent = th ? `${th.emoji} ${th.name}` : '';
  const row = async (list, kind) => {
    const cur = bgState[kind];
    // une image illisible dans la bibliothèque est simplement ignorée
    const items = await Promise.all(list.map(async (b) => {
      let url;
      try { url = await bgPreviewUrl(b.id); } catch (e) { console.warn('fond illisible', b.name, e); return ''; }
      return url ? `<button type="button" class="bg-opt${cur === b.id ? ' on' : ''}" data-bg-kind="${kind}" data-bg-id="${b.id}" title="${esc(b.name)}"><img src="${url}" alt=""></button>` : '';
    }));
    return `<button type="button" class="bg-opt bg-none${cur ? '' : ' on'}" data-bg-kind="${kind}" data-bg-id="">Vert<br>d'origine</button>${items.join('')}`;
  };
  $('#bg-scenes').innerHTML = scenes.length ? await row(scenes, 'scene') : '';
  $('#bg-scenes-row').hidden = !scenes.length;
  $('#bg-walls').innerHTML = await row(walls, 'wall');
  $('#bg-floors').innerHTML = await row(floors, 'floor');
  $('#bg-seam').value = bgSeam();
  bgAutoRender();
  bgLumLabels();
  $('#bg-lum-wall-row').hidden = !walls.length; $('#bg-lum-floor-row').hidden = !floors.length;
  $('#bg-fine').hidden = !bgAnyBoth();
}
function bindBgBar() {
  $('#bg-lib-ask').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (await libPerm(true)) { await libScan(); await renderBgBar(); bgRefreshTiles(); }
  });
  $('#bg-bar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bg-kind]');
    if (!b) return;
    const kind = b.dataset.bgKind;
    bgState[kind] = b.dataset.bgId;
    // décor complet et mur/sol séparés ne se combinent pas
    if (kind === 'scene' && b.dataset.bgId) { bgState.wall = ''; bgState.floor = ''; }
    if (kind !== 'scene' && b.dataset.bgId) bgState.scene = '';
    // mur choisi : on choisit aussi le sol qui lui est associé dans les Réglages
    const pf = kind === 'wall' && b.dataset.bgId && bgPairs()[b.dataset.bgId];
    if (pf && $(`#bg-floors [data-bg-id="${CSS.escape(pf)}"]`)) bgState.floor = pf;
    $$('#bg-bar [data-bg-kind]').forEach((x) => x.classList.toggle('on', bgState[x.dataset.bgKind] === x.dataset.bgId));
    $('#bg-fine').hidden = !bgAnyBoth();
    bgRefreshTiles();
  });
  let t;
  $('#bg-auto').addEventListener('click', () => {
    settings.bgAuto = !bgAutoAll(); saveSettings();
    bgAutoRender();
    bgRefreshTiles();
  });
  let tl;
  $$('[data-bg-lum]').forEach((el) => el.addEventListener('input', (e) => {
    bgState[e.target.dataset.bgLum] = Number(e.target.value);
    bgLumLabels();
    clearTimeout(tl); tl = setTimeout(bgRefreshTiles, 150);
  }));
  $('#bg-seam').addEventListener('input', (e) => {
    settings.bgSeam = Number(e.target.value); saveSettings();
    clearTimeout(t); t = setTimeout(bgRefreshTiles, 120);
  });
}

/* ---------- Réglages : fonds personnels (PNG/JPG) par thème ---------- */
let bgSetTheme = '';
async function renderBgSettings() {
  const sel = $('#set-bg-theme');
  if (!sel) return;
  if (!bgSetTheme) bgSetTheme = currentThemeId();
  sel.innerHTML = THEMES.filter((t) => t.id !== 'auto').map((t) => `<option value="${t.id}"${t.id === bgSetTheme ? ' selected' : ''}>${t.emoji} ${esc(t.name)}</option>`).join('');
  const floorUrls = {};
  for (const f of await bgList(bgSetTheme, 'floor')) { try { floorUrls[f.id] = await bgPreviewUrl(f.id); } catch { /* illisible */ } }
  bgSetFloorUrls = floorUrls;
  const box = async (kind) => {
    const list = await bgList(bgSetTheme, kind);
    const items = await Promise.all(list.map(async (b) => {
      let url; try { url = await bgPreviewUrl(b.id); } catch { return ''; }
      const on = !bgHidden().includes(b.id);
      return `<div class="bg-set-item${on ? ' on' : ''}" data-bg-pick="${esc(b.id)}" title="${esc(b.name)}"><img src="${url}" alt=""><span class="bg-check">${on ? '✓' : ''}</span>${kind === 'wall' ? bgPairBadge(b.id) : ''}${b.builtin || b.lib ? '' : `<button type="button" class="bg-del" data-bg-del="${b.id}" aria-label="Supprimer">🗑️</button>`}</div>`;
    }));
    return items.join('') || '<p class="muted small">Aucune image pour ce thème.</p>';
  };
  $('#set-bg-scenes').innerHTML = await box('scene');
  $('#set-bg-walls').innerHTML = await box('wall');
  $('#set-bg-floors').innerHTML = await box('floor');
  $('#set-bg-tol').value = bgTol();
}
let bgSetFloorUrls = {};
// pastille en bas à droite d'un mur : le sol associé (ou « + Sol » s'il n'y en a pas)
function bgPairBadge(wallId) {
  const fid = bgPairs()[wallId];
  const url = fid && bgSetFloorUrls[fid];
  return `<button type="button" class="bg-pair${url ? ' set' : ''}" data-bg-pair="${esc(wallId)}" aria-label="Sol associé">${url ? `<img src="${url}" alt="">` : '+ Sol'}</button>`;
}
function bgOpenPairPicker(wallId) {
  const cur = bgPairs()[wallId] || '';
  const box = document.createElement('div');
  box.className = 'pin';
  box.innerHTML = `<div class="pin-box pair-box"><h2>Sol associé à ce mur</h2>
    <p class="muted">Quand ce mur est choisi à l'étape 2, ce sol est choisi avec lui (le client peut toujours le changer).</p>
    <div class="pair-grid"><button type="button" class="pair-opt none${cur ? '' : ' on'}" data-pair-floor="">Aucun</button>${Object.entries(bgSetFloorUrls).map(([id, url]) => `<button type="button" class="pair-opt${cur === id ? ' on' : ''}" data-pair-floor="${esc(id)}"><img src="${url}" alt=""></button>`).join('')}</div>
    <button type="button" class="btn btn-ghost" data-pair-close style="margin-top:14px">Fermer</button></div>`;
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-pair-close]') || e.target === box) { box.remove(); return; }
    const o = e.target.closest('[data-pair-floor]');
    if (!o) return;
    const pairs = { ...bgPairs() };
    if (o.dataset.pairFloor) pairs[wallId] = o.dataset.pairFloor; else delete pairs[wallId];
    settings.bgPair = pairs;
    saveSettings();
    box.remove();
    const badge = document.querySelector(`[data-bg-pair="${CSS.escape(wallId)}"]`);
    if (badge) badge.outerHTML = bgPairBadge(wallId);
  });
}
async function bgAddFiles(files, kind) {
  await bgLoadCustom();
  let n = 0;
  for (const f of files) {
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) continue;
    const blob = new Blob([await f.arrayBuffer()], { type: f.type });
    bgCustom.push({ id: `c${Date.now()}${n}`, theme: bgSetTheme, kind, name: stem(f.name), blob, file: f.name });
    n++;
  }
  await bgSaveCustom();
  renderBgSettings();
  toast(n ? `${n} ${BG_LABEL[kind]} ajouté(s) au thème ✅` : 'Choisissez des images PNG ou JPG.');
  if (n) bgBackupToFolder();
}
async function bgDelete(id) {
  await bgLoadCustom();
  const b = bgCustom.find((x) => x.id === id);
  if (!b || !(await confirmBox('Supprimer ce fond ?', `« ${b.name} » ne sera plus proposé pour ce thème.`, 'Oui, supprimer'))) return;
  bgCustom = bgCustom.filter((x) => x.id !== id);
  bgImgCache.delete(id);
  await bgSaveCustom();
  renderBgSettings();
  try { // retire aussi la copie du dossier des clients
    if (rootHandle && (await rootHandle.queryPermission({ mode: 'readwrite' })) === 'granted') {
      const d = await (await (await rootHandle.getDirectoryHandle(BG_DIR)).getDirectoryHandle(b.theme)).getDirectoryHandle(BG_SUB[b.kind]);
      await d.removeEntry(b.file || `${b.name}.png`);
    }
  } catch { /* pas de copie */ }
}
// copie des fonds personnels dans le dossier des clients : ils reviennent après une réinstallation
async function bgBackupToFolder() {
  try {
    if (!rootHandle || (await rootHandle.queryPermission({ mode: 'readwrite' })) !== 'granted') return;
    const top = await rootHandle.getDirectoryHandle(BG_DIR, { create: true });
    for (const b of await bgLoadCustom()) {
      const d = await (await top.getDirectoryHandle(b.theme, { create: true })).getDirectoryHandle(BG_SUB[b.kind], { create: true });
      const name = b.file || `${b.name}.${b.blob.type === 'image/jpeg' ? 'jpg' : 'png'}`;
      try { await d.getFileHandle(name); continue; } catch { /* à copier */ }
      const w = await (await d.getFileHandle(name, { create: true })).createWritable();
      await w.write(b.blob); await w.close();
    }
  } catch (e) { console.warn('sauvegarde des fonds', e); }
}
async function bgRestoreFromFolder() {
  try {
    const top = await rootHandle.getDirectoryHandle(BG_DIR);
    await bgLoadCustom();
    let n = 0;
    for await (const [theme, td] of top.entries()) {
      if (td.kind !== 'directory') continue;
      for (const [kind, sub] of Object.entries(BG_SUB)) {
        let d; try { d = await td.getDirectoryHandle(sub); } catch { continue; }
        for await (const [name, fh] of d.entries()) {
          if (fh.kind !== 'file' || !/\.(png|jpe?g|webp)$/i.test(name)) continue;
          if (bgCustom.some((b) => b.theme === theme && b.kind === kind && b.file === name)) continue;
          const f = await fh.getFile();
          bgCustom.push({ id: `c${Date.now()}${n}`, theme, kind, name: stem(name), file: name, blob: new Blob([await f.arrayBuffer()], { type: f.type || 'image/png' }) });
          n++;
        }
      }
    }
    if (n) { await bgSaveCustom(); toast(`${n} fond(s) vert(s) récupéré(s) depuis le dossier ✅`, 4000); }
  } catch { /* pas de dossier de fonds */ }
}
function bindBgSettings() {
  $('#set-bg-theme').addEventListener('change', (e) => { bgSetTheme = e.target.value; renderBgSettings(); });
  $('#set-bg-add-wall').addEventListener('click', () => $('#input-bg-wall').click());
  $('#set-bg-add-floor').addEventListener('click', () => $('#input-bg-floor').click());
  $('#set-bg-add-scene').addEventListener('click', () => $('#input-bg-scene').click());
  $('#input-bg-scene').addEventListener('change', (e) => { bgAddFiles([...e.target.files], 'scene'); e.target.value = ''; });
  $('#input-bg-wall').addEventListener('change', (e) => { bgAddFiles([...e.target.files], 'wall'); e.target.value = ''; });
  $('#input-bg-floor').addEventListener('change', (e) => { bgAddFiles([...e.target.files], 'floor'); e.target.value = ''; });
  $('#set-bg-lists').addEventListener('click', (e) => {
    const pb = e.target.closest('[data-bg-pair]');
    if (pb) { bgOpenPairPicker(pb.dataset.bgPair); return; }
    const d = e.target.closest('[data-bg-del]');
    if (d) { bgDelete(d.dataset.bgDel); return; }
    const it = e.target.closest('[data-bg-pick]');
    if (!it) return;
    // cocher / décocher : l'image reste dans la bibliothèque, mais n'est proposée aux clients que si elle est cochée
    const id = it.dataset.bgPick;
    const h = new Set(bgHidden());
    if (h.has(id)) h.delete(id); else h.add(id);
    settings.bgHidden = [...h];
    saveSettings();
    const on = !h.has(id);
    it.classList.toggle('on', on);
    it.querySelector('.bg-check').textContent = on ? '✓' : '';
  });
  $('#set-bg-tol').addEventListener('change', (e) => { settings.bgTol = Number(e.target.value); saveSettings(); });
}

/* ---------- Vue en grand : un fond différent pour cette photo (étape 2 et fiche client) ---------- */
const bgLumTxt = (v) => (v > 0 ? `+${v}` : `${v}`);
function bgLumLabels() {
  $$('[data-bg-lum]').forEach((el) => { el.value = bgState[el.dataset.bgLum] || 0; const o = el.parentElement.querySelector('output'); if (o) o.textContent = bgLumTxt(Number(el.value)); });
}
function bgAutoRender() {
  const b = $('#bg-auto'); if (!b) return;
  b.classList.toggle('on', bgAutoAll());
  b.textContent = bgAutoAll() ? '✨ Correction auto du vert : oui (toutes les photos)' : '✨ Correction auto du vert (toutes les photos)';
}
let bgChoiceCache = null;
let bgMoveTimer = null;
async function bgChoices() {
  const theme = currentThemeId();
  if (bgChoiceCache && bgChoiceCache.theme === theme) return bgChoiceCache;
  if (libHandle && !libScanned && (await libPerm(false))) await libScan();
  const out = { theme };
  for (const kind of ['wall', 'floor']) {
    const list = (await bgList(theme, kind)).filter((b) => !bgHidden().includes(b.id));
    out[kind] = (await Promise.all(list.map(async (b) => {
      try { const url = await bgPreviewUrl(b.id); return url ? { id: b.id, url } : null; } catch { return null; }
    }))).filter(Boolean);
  }
  bgChoiceCache = out;
  return out;
}
// fiche client : la photo d'origine sur fond vert, avec le fond et le texte en cours de modification
function detailProxy(p) {
  return { id: `${p.id}-e`, name: p.src.name, file: p.src.file, rawOnly: Boolean(p.src.rawOnly), bg: p.edit.bg, txt: p.edit.txt };
}
const viewerInClient = (p) => Boolean(p && p.src && viewer.list === detailPhotos);
async function renderViewerBg(p) {
  const box = $('#viewer-bg');
  const hide = () => { box.hidden = true; $('#viewer').classList.remove('with-bg', 'with-edit', 'img-front'); };
  const inWizard = viewer.selectable && current === 'wizard' && wiz.step === 2;
  const inClient = viewerInClient(p);
  if (!inWizard && !inClient) return hide();
  const ch = await bgChoices();
  if (viewer.list[viewer.idx] !== p || $('#viewer').hidden) return;
  if (inWizard && !ch.wall.length && !ch.floor.length) return hide();
  box.hidden = false;
  $('#viewer').classList.add('with-bg');
  $('#viewer').classList.toggle('with-edit', inClient);
  const st = inClient ? p.edit.bg : bgFor(p);
  const opts = (kind) => `<button type="button" class="vbg-opt${st[kind] ? '' : ' on'}" data-vbg-kind="${kind}" data-vbg-id="">Vert</button>`
    + ch[kind].map((b) => `<button type="button" class="vbg-opt${st[kind] === b.id ? ' on' : ''}" data-vbg-kind="${kind}" data-vbg-id="${esc(b.id)}"><img src="${b.url}" alt=""></button>`).join('');
  $('#vbg-walls').innerHTML = opts('wall');
  $('#vbg-floors').innerHTML = opts('floor');
  $('#vbg-title').textContent = inClient ? 'Changer le fond et le texte de cette photo' : 'Fond de cette photo';
  $('#vbg-same').hidden = inClient || !p.bg;
  $('#vbg-move').hidden = !(st.wall || st.floor);
  $('#vbg-seam-row').hidden = !(st.wall && st.floor);
  const lumOf = (k) => (inClient ? (p.edit.bg[k === 'w' ? 'ownWLum' : 'ownFLum'] ?? 0) : bgFor(p)[k === 'w' ? 'wLum' : 'fLum']) || 0;
  $('#vbg-lum-w').value = lumOf('w'); $('#vbg-lum-w-out').textContent = bgLumTxt(lumOf('w'));
  $('#vbg-lum-f').value = lumOf('f'); $('#vbg-lum-f-out').textContent = bgLumTxt(lumOf('f'));
  $('#vbg-lum-w-row').hidden = !st.wall; $('#vbg-lum-f-row').hidden = !st.floor;
  const au = inClient ? (p.edit.bg.auto ?? bgAutoAll()) : bgFor(p).auto;
  $('#vbg-auto').classList.toggle('on', Boolean(au));
  $('#vbg-auto').textContent = au ? '✨ Correction auto du vert : oui' : '✨ Correction auto du vert';
  $('#vbg-auto').hidden = false;
  $('#vbg-seam').value = inClient ? (p.edit.bg.ownSeam ?? bgSeam()) : st.seam;
  const own = inClient ? p.edit.bg.ownSeam != null : Boolean(p.bg && p.bg.ownSeam != null);
  $('#vbg-seam-reset').hidden = inClient || !own;
  $('#vbg-move-reset').hidden = !bgMoved(st.move);
  $('#vbg-client').hidden = !inClient;
  if (inClient) {
    if ($('#vbg-text').value !== p.edit.txt.text) $('#vbg-text').value = p.edit.txt.text;
    const t = p.edit.txt;
    $('#vbg-colors').innerHTML = [txtThemeColor(), ...TXT_COLORS].map((c) => `<button type="button" class="txt-color${t.color === c.id ? ' on' : ''}${c.id === 'theme' ? ' theme' : ''}" data-vcolor="${c.id}" style="background:${c.c}" aria-label="${c.id === 'theme' ? 'Couleur du thème' : c.id}">${c.id === 'theme' ? '⭐' : ''}</button>`).join('');
    $$('[data-vcell]').forEach((b) => b.classList.toggle('on', b.dataset.vcell === `${t.pos}-${t.h || 'c'}`));
    $('#vbg-tfine-reset').disabled = !(t.dx || t.dy);
    $('#vbg-save').disabled = !p.edit.dirty;
  }
}
function bindViewerBg() {
  $('#viewer-bg').addEventListener('click', async (e) => {
    const p = viewer.list[viewer.idx];
    if (!p) return;
    const inClient = viewerInClient(p);
    if (e.target.closest('#vbg-save')) { if (inClient) await saveDetailEdit(p); return; }
    // fiche client : couleur et position du texte
    const vc = e.target.closest('[data-vcolor]'), vcell = e.target.closest('[data-vcell]'), vmv = e.target.closest('[data-vtmv]');
    if (inClient && (vc || vcell || vmv || e.target.closest('#vbg-tfine-reset'))) {
      const t = p.edit.txt;
      if (vc) t.color = vc.dataset.vcolor;
      else if (vcell) { const [pos, h] = vcell.dataset.vcell.split('-'); Object.assign(t, { pos, h, dx: 0, dy: 0 }); }
      else if (vmv) {
        const [ax, ay] = vmv.dataset.vtmv.split(',').map(Number);
        const cl = (v) => Math.round(Math.max(-0.45, Math.min(0.45, v)) * 100) / 100;
        t.dx = cl((t.dx || 0) + ax * TXT_STEP); t.dy = cl((t.dy || 0) + ay * TXT_STEP);
      } else Object.assign(t, { dx: 0, dy: 0 });
      p.edit.dirty = true;
      showViewer();
      return;
    }
    const mv = e.target.closest('[data-mv]');
    if (e.target.closest('#vbg-auto')) {
      if (inClient) { p.edit.bg.auto = !(p.edit.bg.auto ?? bgAutoAll()); p.edit.dirty = true; $('#vbg-save').disabled = false; }
      else { const cur = bgFor(p).auto; p.bg = { ...bgFor(p), auto: !cur }; }
      showViewer();
      if (!inClient) {
        bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((el) => { el.src = u; }); }).catch(() => {});
        $$(`#form-grid .ph[data-pid="${p.id}"]`).forEach((t) => t.classList.add('own-bg'));
      }
      return;
    }
    if (e.target.closest('#vbg-same')) delete p.bg;
    else if (mv) {
      const st = { ...(inClient ? p.edit.bg : bgFor(p)) };
      const m = { x: 0, y: 0, s: 1, ...(st.move || {}) };
      const k = mv.dataset.mv, step = 0.03;
      if (k === 'l') m.x -= step; else if (k === 'r') m.x += step;
      else if (k === 'u') m.y -= step; else if (k === 'd') m.y += step;
      else if (k === 'in') m.s = Math.min(1.6, m.s + 0.05); else if (k === 'out') m.s = Math.max(0.5, m.s - 0.05);
      else if (k === 'reset') { m.x = 0; m.y = 0; m.s = 1; }
      m.x = Math.max(-0.6, Math.min(0.6, Math.round(m.x * 1000) / 1000));
      m.y = Math.max(-0.5, Math.min(0.5, Math.round(m.y * 1000) / 1000));
      m.s = Math.round(m.s * 100) / 100;
      st.move = m;
      if (inClient) { p.edit.bg = st; p.edit.dirty = true; } else p.bg = st;
      $('#vbg-move-reset').hidden = !bgMoved(m);
      if (inClient) $('#vbg-save').disabled = false;
      clearTimeout(bgMoveTimer);
      bgMoveTimer = setTimeout(() => { // plusieurs touches rapides : un seul nouveau calcul
        showViewer();
        if (!inClient) {
          bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((el) => { el.src = u; }); }).catch(() => {});
          $$(`#form-grid .ph[data-pid="${p.id}"]`).forEach((t) => t.classList.add('own-bg'));
        }
      }, 350);
      return;
    } else {
      const o = e.target.closest('[data-vbg-kind]');
      if (!o) return;
      const st = { ...(inClient ? p.edit.bg : bgFor(p)), scene: '' };
      st[o.dataset.vbgKind] = o.dataset.vbgId;
      const pf = o.dataset.vbgKind === 'wall' && o.dataset.vbgId && bgPairs()[o.dataset.vbgId];
      if (pf && bgChoiceCache && bgChoiceCache.floor.some((b) => b.id === pf)) st.floor = pf;
      if (inClient) { p.edit.bg = st; p.edit.dirty = true; } else p.bg = st;
    }
    showViewer(); // image en grand et choix mis à jour
    if (inClient) return;
    bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((el) => { el.src = u; }); }).catch(() => {});
    $$(`#form-grid .ph[data-pid="${p.id}"]`).forEach((t) => t.classList.toggle('own-bg', Boolean(p.bg)));
  });
  let tlm = null;
  $$('[data-vbg-lum]').forEach((el) => el.addEventListener('input', (e) => {
    const p = viewer.list[viewer.idx];
    if (!p) return;
    const v = Number(e.target.value), key = e.target.dataset.vbgLum; // ownWLum / ownFLum
    $(`#${e.target.id}-out`).textContent = bgLumTxt(v);
    if (viewerInClient(p)) { p.edit.bg[key] = v; p.edit.dirty = true; $('#vbg-save').disabled = false; }
    else p.bg = { ...bgFor(p), [key]: v };
    clearTimeout(tlm);
    tlm = setTimeout(() => {
      showViewer();
      if (!viewerInClient(p)) {
        bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((im) => { im.src = u; }); }).catch(() => {});
        $$(`#form-grid .ph[data-pid="${p.id}"]`).forEach((t) => t.classList.add('own-bg'));
      }
    }, 300);
  }));
  let ts = null;
  $('#vbg-seam').addEventListener('input', (e) => {
    const p = viewer.list[viewer.idx];
    if (!p) return;
    const v = Number(e.target.value);
    if (viewerInClient(p)) { p.edit.bg.ownSeam = v; p.edit.dirty = true; $('#vbg-save').disabled = false; }
    else { p.bg = { ...bgFor(p), ownSeam: v }; $('#vbg-seam-reset').hidden = false; }
    clearTimeout(ts);
    ts = setTimeout(() => {
      showViewer();
      if (!viewerInClient(p)) {
        bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((el) => { el.src = u; }); }).catch(() => {});
        $$(`#form-grid .ph[data-pid="${p.id}"]`).forEach((t) => t.classList.add('own-bg'));
        $('#bg-fine').hidden = !bgAnyBoth();
      }
    }, 250);
  });
  $('#vbg-seam-reset').addEventListener('click', () => {
    const p = viewer.list[viewer.idx];
    if (!p || !p.bg) return;
    delete p.bg.ownSeam;
    showViewer();
    bgThumbFor(p).then((u) => { $$(`#form-grid img[data-pid="${p.id}"]`).forEach((el) => { el.src = u; }); }).catch(() => {});
  });
  let tm = null;
  $('#vbg-text').addEventListener('input', (e) => {
    const p = viewer.list[viewer.idx];
    if (!viewerInClient(p)) return;
    p.edit.txt.text = e.target.value.slice(0, 80);
    p.edit.dirty = true;
    $('#vbg-save').disabled = false;
    clearTimeout(tm); tm = setTimeout(showViewer, 600);
  });
}
// fiche client : texte et fond enregistrés pour une photo
function txtFromClient(c, name) {
  const t = (c.texteParPhoto || []).find((x) => x.photo === name) || c.texte;
  const f = t && TXT_FONTS.find((x) => x.name === t.font);
  return { text: (t && t.text) || '', font: f ? f.id : '', color: (t && t.color) || 'theme', pos: (t && t.pos) || 'bas', h: (t && t.h) || 'c', dx: (t && t.dx) || 0, dy: (t && t.dy) || 0, size: (t && t.size) || 'M' };
}
// fiche client : refait la photo finale dans le dossier à partir de l'original sur fond vert
async function saveDetailEdit(p) {
  const c = await db.client(detailId);
  if (!c) return;
  busy(true, 'Nouvelle photo finale…');
  try {
    const proxy = detailProxy(p);
    const hasBg = bgActiveFor(proxy), hasTxt = txtActiveFor(proxy);
    let name = null;
    if (hasBg || hasTxt) {
      const out = await finalCanvas(proxy);
      const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92));
      name = `${stem(p.src.name)}_${hasBg ? 'fond' : 'texte'}.jpg`;
      const w = await (await p.dir.getFileHandle(name, { create: true })).createWritable();
      await w.write(blob);
      await w.close();
    }
    if (p.finalName && p.finalName !== name) { try { await p.dir.removeEntry(p.finalName); } catch (e) { console.warn(e); } }
    c.fondParPhoto = { ...(c.fondParPhoto || {}), [p.src.name]: p.edit.bg };
    const t = p.edit.txt;
    c.texteParPhoto = [...(c.texteParPhoto || []).filter((x) => x.photo !== p.src.name),
      { photo: p.src.name, text: t.text.trim(), font: txtFont(t).name, color: t.color, pos: t.pos, h: t.h || 'c', dx: t.dx || 0, dy: t.dy || 0, size: t.size }];
    c.thumbFinal = false;
    await db.putClient(c);
    syncClientFile(c);
    busy(false);
    closeViewer();
    toast('Nouvelle photo finale enregistrée dans le dossier ✓');
    await loadDetailPhotos(c);
  } catch (e) { console.error(e); busy(false); toast(`Enregistrement impossible : ${e.message || e}`, 5000); }
}
