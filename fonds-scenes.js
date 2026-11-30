/* =========================================================
   HTV Flash : décors dessinés par l'appli (scènes complètes)
   Chaque scène fournit un mur (3:2) et un sol (3:4, le haut côté mur).
   ========================================================= */
const BG_SCENES = {
  noel: [{ key: 'salon', name: 'Salon de Noël' }],
};
// vraies photos de pièces, en « décor complet » (licence Unsplash : usage commercial autorisé)
const BG_PHOTOS = {
  noel: [
    { kind: 'wall', key: 'cheminee-sapin', name: 'Cheminée, sapin et cadeaux', src: 'fonds/noel/mur-cheminee-sapin.jpg', credit: 'Mike Cox, Unsplash' },
    { kind: 'wall', key: 'sapin-blanc', name: 'Sapin et cheminée blanche', src: 'fonds/noel/mur-sapin-cheminee-blanche.jpg', credit: 'Kyle Head, Unsplash' },
    { kind: 'wall', key: 'cheminee-guirlande', name: 'Cheminée et guirlande', src: 'fonds/noel/mur-cheminee-guirlande.jpg', credit: 'Tanya Barrow, Unsplash' },
    { kind: 'floor', key: 'chevron', name: 'Parquet en chevrons', src: 'fonds/noel/sol-parquet-chevron.jpg', credit: 'Alex Cooper, Unsplash' },
    { kind: 'floor', key: 'planches', name: 'Plancher ancien', src: 'fonds/noel/sol-planches.jpg', credit: 'Dulcey Lima, Unsplash' },
    { kind: 'floor', key: 'chene', name: 'Chêne clair', src: 'fonds/noel/sol-chene-clair.jpg', credit: 'simon, Unsplash' },
    { kind: 'floor', key: 'laine', name: 'Tapis en laine', src: 'fonds/noel/sol-tapis-laine.jpg', credit: 'engin akyurt, Unsplash' },
  ],
};

function bgSceneDraw(theme, key, kind) {
  if (theme === 'noel' && key === 'salon') return kind === 'wall' ? sceneNoelSalonWall() : sceneNoelSalonFloor();
  return null;
}

function sceneGlow(x, cx, cy, r, color, alpha = 1) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.save(); x.globalAlpha = alpha; x.globalCompositeOperation = 'lighter';
  x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
}
function sceneBulb(x, cx, cy, color, r = 7) {
  sceneGlow(x, cx, cy, r * 5, color, 0.55);
  x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, 7); x.fill();
}
function sceneBall(x, cx, cy, r, color) {
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,.85)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.fillStyle = '#c9a54a'; x.fillRect(cx - r * 0.25, cy - r - 6, r * 0.5, 8);
}

function sceneNoelSalonWall(W = 2400, H = 1600) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d');
  const r = bgRand(2512);
  const rail = 1080; // cimaise : boiseries en dessous

  // papier peint rouge à motifs
  const wp = x.createLinearGradient(0, 0, 0, rail);
  wp.addColorStop(0, '#5e0f18'); wp.addColorStop(1, '#8a1b27');
  x.fillStyle = wp; x.fillRect(0, 0, W, rail);
  x.fillStyle = 'rgba(232,176,75,.10)';
  for (let yy = 40; yy < rail; yy += 120) for (let xx = (yy / 120) % 2 ? 60 : 0; xx < W; xx += 120) {
    x.save(); x.translate(xx, yy); x.rotate(Math.PI / 4); x.fillRect(-14, -14, 28, 28); x.restore();
    x.beginPath(); x.arc(xx, yy + 60, 5, 0, 7); x.fill();
  }
  // boiseries
  const wd = x.createLinearGradient(0, rail, 0, H);
  wd.addColorStop(0, '#4a2a16'); wd.addColorStop(1, '#2e180b');
  x.fillStyle = wd; x.fillRect(0, rail, W, H - rail);
  x.fillStyle = '#6b4022'; x.fillRect(0, rail - 14, W, 28);
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, rail - 14, W, 4);
  for (let px = 40; px < W - 100; px += 260) {
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 6; x.strokeRect(px, rail + 70, 210, H - rail - 150);
    x.strokeStyle = 'rgba(255,220,180,.10)'; x.lineWidth = 2; x.strokeRect(px + 6, rail + 76, 198, H - rail - 162);
  }

  // fenêtre enneigée à gauche
  const wx = 170, wy = 170, ww = 560, wh = 760;
  const sky = x.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, '#0b1a3a'); sky.addColorStop(1, '#30507e');
  x.fillStyle = sky; x.fillRect(wx, wy, ww, wh);
  x.fillStyle = '#e8f1fb';
  x.beginPath(); x.moveTo(wx, wy + wh - 120);
  for (let i = 0; i <= 10; i++) x.quadraticCurveTo(wx + i * ww / 10 - ww / 20, wy + wh - 170 + r() * 60, wx + i * ww / 10, wy + wh - 120 + r() * 30);
  x.lineTo(wx + ww, wy + wh); x.lineTo(wx, wy + wh); x.fill();
  for (let i = 0; i < 6; i++) { // sapins dehors
    const tx = wx + 40 + r() * (ww - 80), ty = wy + wh - 150 - r() * 40, s = 40 + r() * 50;
    x.fillStyle = '#0e2a22'; x.beginPath(); x.moveTo(tx, ty - s * 2); x.lineTo(tx + s * 0.7, ty); x.lineTo(tx - s * 0.7, ty); x.fill();
    x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.moveTo(tx, ty - s * 2); x.lineTo(tx + s * 0.25, ty - s * 1.3); x.lineTo(tx - s * 0.25, ty - s * 1.3); x.fill();
  }
  x.fillStyle = '#fff';
  for (let i = 0; i < 160; i++) { x.globalAlpha = 0.4 + r() * 0.6; x.beginPath(); x.arc(wx + r() * ww, wy + r() * wh, 1.5 + r() * 3.5, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  sceneGlow(x, wx + ww * 0.75, wy + 120, 80, '#fffbe0', 0.5); // lune
  x.fillStyle = '#fdf8ea'; x.beginPath(); x.arc(wx + ww * 0.75, wy + 120, 34, 0, 7); x.fill();
  x.strokeStyle = '#f2ead8'; x.lineWidth = 26; x.strokeRect(wx, wy, ww, wh);
  x.lineWidth = 14; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh * 0.42); x.lineTo(wx + ww, wy + wh * 0.42); x.stroke();
  x.fillStyle = '#e5dcc6'; x.fillRect(wx - 40, wy + wh + 6, ww + 80, 30); // appui
  // rideaux
  for (const side of [-1, 1]) {
    const cx0 = side < 0 ? wx - 90 : wx + ww + 10;
    const cg = x.createLinearGradient(cx0, 0, cx0 + 80, 0);
    cg.addColorStop(0, '#5a0c14'); cg.addColorStop(0.5, '#a3202f'); cg.addColorStop(1, '#5a0c14');
    x.fillStyle = cg;
    x.beginPath(); x.moveTo(cx0, wy - 70); x.lineTo(cx0 + 80, wy - 70); x.quadraticCurveTo(cx0 + 40 - side * 30, wy + wh * 0.5, cx0 + 90, wy + wh + 60); x.lineTo(cx0 - 10, wy + wh + 60); x.quadraticCurveTo(cx0 + 40 - side * 10, wy + wh * 0.5, cx0, wy - 70); x.fill();
    x.fillStyle = '#d4af37'; x.fillRect(cx0 + 5, wy + wh * 0.45, 70, 14);
  }
  x.fillStyle = '#c9a54a'; x.fillRect(wx - 130, wy - 86, ww + 260, 14);
  // couronne de sapin sur la fenêtre
  const wreath = (cx, cy, R) => {
    for (let i = 0; i < 70; i++) { const a = (i / 70) * Math.PI * 2; x.fillStyle = i % 3 ? '#1d5a2c' : '#2f7a3c'; x.beginPath(); x.ellipse(cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * 0.32, R * 0.16, a + 1, 0, 7); x.fill(); }
    for (let i = 0; i < 14; i++) { const a = r() * 7; x.fillStyle = '#d42a3a'; x.beginPath(); x.arc(cx + Math.cos(a) * R * (0.8 + r() * 0.4), cy + Math.sin(a) * R * (0.8 + r() * 0.4), R * 0.07, 0, 7); x.fill(); }
    x.fillStyle = '#c4152a'; x.beginPath(); x.moveTo(cx, cy + R); x.lineTo(cx - R * 0.5, cy + R * 0.7); x.lineTo(cx - R * 0.45, cy + R * 1.25); x.closePath(); x.moveTo(cx, cy + R); x.lineTo(cx + R * 0.5, cy + R * 0.7); x.lineTo(cx + R * 0.45, cy + R * 1.25); x.closePath(); x.fill();
  };

  // cheminée au centre
  const fx = 900, fw = 760, mt = 700; // haut du manteau
  sceneGlow(x, fx + fw / 2, H - 260, 900, '#ff9a3a', 0.35);
  const st = x.createLinearGradient(0, mt, 0, H);
  st.addColorStop(0, '#efe4cc'); st.addColorStop(1, '#cbbd9e');
  x.fillStyle = st; x.fillRect(fx, mt + 40, fw, H - mt - 40);
  x.fillStyle = '#f7efdc'; x.fillRect(fx - 60, mt, fw + 120, 50); // tablette
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(fx - 60, mt + 50, fw + 120, 12);
  // foyer
  const ox = fx + 150, ow = fw - 300, oy = mt + 260;
  x.fillStyle = '#140805'; x.beginPath(); x.moveTo(ox, H); x.lineTo(ox, oy + 100); x.quadraticCurveTo(ox + ow / 2, oy - 60, ox + ow, oy + 100); x.lineTo(ox + ow, H); x.fill();
  sceneGlow(x, ox + ow / 2, H - 120, 260, '#ff7a1a', 0.9);
  for (let i = 0; i < 9; i++) { // flammes
    const cx = ox + 70 + (i / 8) * (ow - 140), h = 140 + r() * 160, wdt = 40 + r() * 30;
    const fg = x.createLinearGradient(0, H - 90 - h, 0, H - 90);
    fg.addColorStop(0, 'rgba(255,220,120,0)'); fg.addColorStop(0.35, '#ffb43a'); fg.addColorStop(1, '#ff5a10');
    x.fillStyle = fg; x.beginPath(); x.moveTo(cx - wdt, H - 90); x.quadraticCurveTo(cx - wdt * 0.6, H - 90 - h * 0.6, cx + (r() - 0.5) * 30, H - 90 - h); x.quadraticCurveTo(cx + wdt * 0.6, H - 90 - h * 0.6, cx + wdt, H - 90); x.fill();
  }
  x.fillStyle = '#4a2a14'; x.beginPath(); x.roundRect(ox + 40, H - 100, ow - 80, 36, 18); x.fill(); // bûches
  x.fillStyle = '#5c3519'; x.beginPath(); x.roundRect(ox + 90, H - 70, ow - 180, 34, 17); x.fill();
  // guirlande de sapin sur la tablette, avec lumières
  for (let i = 0; i < 90; i++) { const gx = fx - 70 + (i / 89) * (fw + 140), gy = mt + 6 + Math.sin(i / 6) * 10; x.fillStyle = i % 2 ? '#1d5a2c' : '#2e7a3d'; x.beginPath(); x.ellipse(gx, gy, 26, 14, (r() - 0.5), 0, 7); x.fill(); }
  const cols = ['#ffd36b', '#ff5d5d', '#7fe08a', '#8fd3ff', '#ffd36b'];
  for (let i = 0; i < 16; i++) sceneBulb(x, fx - 50 + i * (fw + 100) / 15, mt + 4 + Math.sin(i) * 8, cols[i % cols.length], 6);
  // chaussettes
  for (let i = 0; i < 3; i++) {
    const sx = fx + 150 + i * 220, sy = mt + 50;
    x.fillStyle = i === 1 ? '#1d6b35' : '#b3172a';
    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 80, sy); x.lineTo(sx + 80, sy + 150); x.quadraticCurveTo(sx + 80, sy + 210, sx + 20, sy + 210); x.lineTo(sx - 40, sy + 210); x.quadraticCurveTo(sx - 70, sy + 180, sx - 30, sy + 150); x.lineTo(sx, sy + 150); x.fill();
    x.fillStyle = '#f7f3ea'; x.beginPath(); x.roundRect(sx - 8, sy, 96, 44, 12); x.fill();
  }
  // bougies
  for (const bx of [fx - 20, fx + fw + 0]) {
    x.fillStyle = '#f6eedb'; x.fillRect(bx, mt - 120, 36, 120);
    sceneGlow(x, bx + 18, mt - 140, 70, '#ffcf6b', 0.8);
    x.fillStyle = '#ffd36b'; x.beginPath(); x.ellipse(bx + 18, mt - 138, 7, 16, 0, 0, 7); x.fill();
  }
  // tableau / couronne au-dessus de la cheminée
  wreath(fx + fw / 2, 380, 150);

  // sapin à droite
  const tx = 2020, base = H - 120, top = 230;
  x.fillStyle = '#3a2412'; x.fillRect(tx - 30, base - 20, 60, 100);
  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    const t0 = top + (i * (base - top)) / tiers - 30, t1 = top + ((i + 1.4) * (base - top)) / tiers;
    const half = 70 + (i + 1) * 58;
    const tg = x.createLinearGradient(tx - half, 0, tx + half, 0);
    tg.addColorStop(0, '#0b3a1f'); tg.addColorStop(0.5, '#1f6a35'); tg.addColorStop(1, '#0a3019');
    x.fillStyle = tg; x.beginPath(); x.moveTo(tx, t0); x.lineTo(tx + half, t1); x.quadraticCurveTo(tx, t1 + 40, tx - half, t1); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(120,200,120,.18)'; x.lineWidth = 3;
    for (let k = 0; k < 50; k++) { const px = tx + (r() - 0.5) * half * 1.6, py = t0 + 40 + r() * (t1 - t0 - 40); x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 30, py + 18); x.stroke(); }
  }
  for (let i = 0; i < 4; i++) { // guirlande dorée
    const y0 = top + 220 + i * 250, half = 120 + i * 90;
    x.strokeStyle = '#e8c45a'; x.lineWidth = 6; x.beginPath(); x.moveTo(tx - half, y0); x.quadraticCurveTo(tx, y0 + 90, tx + half, y0 - 30); x.stroke();
  }
  for (let i = 0; i < 70; i++) { const yy = top + 120 + r() * (base - top - 200), span = 60 + ((yy - top) / (base - top)) * 330; sceneBulb(x, tx + (r() - 0.5) * span * 1.6, yy, ['#ffd36b', '#fff2c4', '#ffb35c'][i % 3], 5); }
  const ballCols = ['#c4152a', '#d4af37', '#c0c6d0', '#c4152a', '#1f6fd1'];
  for (let i = 0; i < 26; i++) { const yy = top + 200 + r() * (base - top - 300), span = 60 + ((yy - top) / (base - top)) * 320; sceneBall(x, tx + (r() - 0.5) * span * 1.5, yy, 16 + r() * 10, ballCols[i % ballCols.length]); }
  // étoile
  sceneGlow(x, tx, top - 20, 140, '#ffe08a', 0.9);
  x.fillStyle = '#ffd34d'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, R = i % 2 ? 26 : 62; x.lineTo(tx + Math.cos(a) * R, top - 20 + Math.sin(a) * R); }
  x.fill();
  // cadeaux au pied du sapin
  const gift = (gx, gy, w, h, col, rib) => {
    x.fillStyle = col; x.fillRect(gx, gy - h, w, h);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(gx + w * 0.75, gy - h, w * 0.25, h);
    x.fillStyle = rib; x.fillRect(gx + w / 2 - 8, gy - h, 16, h); x.fillRect(gx, gy - h * 0.55, w, 14);
    x.beginPath(); x.ellipse(gx + w / 2 - 22, gy - h - 12, 24, 14, -0.4, 0, 7); x.ellipse(gx + w / 2 + 22, gy - h - 12, 24, 14, 0.4, 0, 7); x.fill();
  };
  gift(tx - 330, H, 200, 160, '#b3172a', '#e8c45a');
  gift(tx - 120, H, 150, 220, '#f2ead8', '#c4152a');
  gift(tx + 60, H, 230, 130, '#1d6b35', '#e8c45a');
  gift(tx + 250, H, 130, 190, '#d4af37', '#7d1220');

  // guirlande lumineuse en haut
  x.strokeStyle = 'rgba(30,20,10,.8)'; x.lineWidth = 3;
  for (let s = 0; s < 4; s++) {
    const a = s * 600, b = a + 600;
    x.beginPath(); x.moveTo(a, 30); x.quadraticCurveTo((a + b) / 2, 150, b, 30); x.stroke();
    for (let i = 1; i < 9; i++) { const t = i / 9, px = a + t * 600, py = (1 - t) * (1 - t) * 30 + 2 * (1 - t) * t * 150 + t * t * 30; sceneBulb(x, px, py + 10, cols[(i + s) % cols.length], 8); }
  }
  // ambiance chaude et vignettage
  const vg = x.createRadialGradient(W / 2, H * 0.6, H * 0.3, W / 2, H * 0.55, W * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return c;
}

function sceneNoelSalonFloor(W = 1500, H = 2000) {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d');
  const r = bgRand(771);
  // parquet chêne miel, lames dans la profondeur
  const n = 10, pw = W / n;
  for (let i = 0; i < n; i++) {
    let y = -r() * 500;
    while (y < H) {
      const len = 420 + r() * 380;
      const base = [138 + r() * 30, 88 + r() * 22, 46 + r() * 14].map(Math.round);
      const g = x.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
      g.addColorStop(0, `rgb(${base[0] - 12},${base[1] - 10},${base[2] - 6})`);
      g.addColorStop(0.5, `rgb(${base[0]},${base[1]},${base[2]})`);
      g.addColorStop(1, `rgb(${base[0] - 16},${base[1] - 12},${base[2] - 8})`);
      x.fillStyle = g; x.fillRect(i * pw, y, pw, len);
      x.strokeStyle = 'rgba(60,30,10,.25)'; x.lineWidth = 2;
      for (let k = 0; k < 7; k++) { const gx = i * pw + 10 + r() * (pw - 20); x.beginPath(); x.moveTo(gx, y); x.bezierCurveTo(gx + (r() - 0.5) * 20, y + len / 3, gx + (r() - 0.5) * 20, y + len * 0.66, gx, y + len); x.stroke(); }
      x.fillStyle = 'rgba(30,14,4,.6)'; x.fillRect(i * pw, y, pw, 4);
      y += len;
    }
    x.fillStyle = 'rgba(30,14,4,.55)'; x.fillRect(i * pw, 0, 4, H);
  }
  // reflet chaud de la cheminée au fond
  const gl = x.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.7);
  gl.addColorStop(0, 'rgba(255,150,60,.45)'); gl.addColorStop(1, 'rgba(255,150,60,0)');
  x.fillStyle = gl; x.fillRect(0, 0, W, H);
  // tapis rouge et crème au centre
  const cx = W / 2, cy = H * 0.52, rx = W * 0.36, ry = H * 0.3;
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(cx, cy + 10, rx + 10, ry + 10, 0, 0, 7); x.fill();
  const rings = ['#7d1220', '#f2ead8', '#a3202f', '#d4af37', '#7d1220', '#f2ead8', '#a3202f'];
  rings.forEach((col, k) => { const f = 1 - k * 0.12; x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx * f, ry * f, 0, 0, 7); x.fill(); });
  x.fillStyle = 'rgba(255,255,255,.06)';
  for (let i = 0; i < 2500; i++) x.fillRect(cx + (r() - 0.5) * rx * 2, cy + (r() - 0.5) * ry * 2, 2, 2);
  // flocons de star sur le tapis
  x.strokeStyle = 'rgba(242,234,216,.8)'; x.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, px = cx + Math.cos(a) * rx * 0.62, py = cy + Math.sin(a) * ry * 0.62; for (let k = 0; k < 3; k++) { const b = (k * Math.PI) / 3; x.beginPath(); x.moveTo(px - Math.cos(b) * 26, py - Math.sin(b) * 26); x.lineTo(px + Math.cos(b) * 26, py + Math.sin(b) * 26); x.stroke(); } }
  // assombrissement vers l'avant
  const vg = x.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0.5, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return c;
}
