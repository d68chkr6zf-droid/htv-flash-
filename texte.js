/* =========================================================
   HTV Flash : texte apposé sur les photos (étape 3)
   Polices libres (licence SIL OFL / Apache, usage commercial autorisé), stockées dans polices/
   pour fonctionner hors ligne. Chaque thème propose sa police en premier.
   ========================================================= */
const TXT_FONTS = [
  { id: 'noel', name: 'Mountains of Christmas', file: 'mountains-of-christmas', weight: 700, label: 'Noël' },
  { id: 'hiver', name: 'Snowburst One', file: 'snowburst-one', weight: 400, label: 'Flocons' },
  { id: 'halloween', name: 'Creepster', file: 'creepster', weight: 400, label: 'Halloween' },
  { id: 'vibes', name: 'Great Vibes', file: 'great-vibes', weight: 400, label: 'Élégante' },
  { id: 'paris', name: 'Parisienne', file: 'parisienne', weight: 400, label: 'Mariage' },
  { id: 'pacifico', name: 'Pacifico', file: 'pacifico', weight: 400, label: 'Été' },
  { id: 'dancing', name: 'Dancing Script', file: 'dancing-script', weight: 700, label: 'Manuscrite' },
  { id: 'amatic', name: 'Amatic SC', file: 'amatic-sc', weight: 700, label: 'Craie' },
  { id: 'monoton', name: 'Monoton', file: 'monoton', weight: 400, label: 'Néon' },
  { id: 'chewy', name: 'Chewy', file: 'chewy', weight: 400, label: 'Bonbon' },
  { id: 'playfair', name: 'Playfair Display', file: 'playfair-display', weight: 700, label: 'Classique' },
  { id: 'lobster', name: 'Lobster', file: 'lobster', weight: 400, label: 'Rétro' },
];
const TXT_THEME_FONT = {
  classique: 'playfair', clair: 'playfair', hiver: 'hiver', printemps: 'dancing', ete: 'pacifico', automne: 'amatic',
  halloween: 'halloween', noel: 'noel', 'nouvel-an': 'monoton', 'saint-valentin': 'vibes', paques: 'chewy', mariage: 'paris',
};
const TXT_SUGGEST = {
  noel: ['Joyeux Noël', 'Joyeux Noël {an}', 'Noël {an}'],
  hiver: ['Hiver {an}', 'Souvenir d\'hiver'],
  halloween: ['Joyeux Halloween', 'Halloween {an}'],
  'nouvel-an': ['Bonne année {an1}', 'Meilleurs vœux'],
  'saint-valentin': ['Je t\'aime', 'Saint-Valentin {an}'],
  paques: ['Joyeuses Pâques', 'Pâques {an}'],
  mariage: ['Vive les mariés', 'Mariage · {date}'],
  ete: ['Été {an}', 'Souvenir d\'été'],
  printemps: ['Printemps {an}'],
  automne: ['Automne {an}'],
};
const TXT_COLORS = [
  { id: 'blanc', c: '#ffffff', stroke: 'rgba(0,0,0,.55)' },
  { id: 'or', c: '#e8c45a', stroke: 'rgba(40,25,0,.7)' },
  { id: 'rouge', c: '#d7263d', stroke: 'rgba(255,255,255,.85)' },
  { id: 'vert', c: '#1f8a4c', stroke: 'rgba(255,255,255,.85)' },
  { id: 'noir', c: '#151515', stroke: 'rgba(255,255,255,.85)' },
];
// couleur du texte qui va avec chaque thème (choisie par défaut, ⭐ dans la palette)
const TXT_THEME_COLOR = {
  classique: '#e8c45a', clair: '#ffffff', hiver: '#dff1ff', printemps: '#ec6f9e', ete: '#ffb300', automne: '#e87b2a',
  halloween: '#ff8c1a', noel: '#d7263d', 'nouvel-an': '#e6c878', 'saint-valentin': '#e91e63', paques: '#8e6bd6', mariage: '#b8925a',
};
function txtThemeColor() {
  const c = TXT_THEME_COLOR[currentThemeId()] || '#ffffff';
  const n = parseInt(c.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return { id: 'theme', c, stroke: lum > 0.6 ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.85)' };
}
const txtColor = (id) => (id === 'theme' ? txtThemeColor() : TXT_COLORS.find((c) => c.id === id) || txtThemeColor());
const TXT_SIZES = { S: 0.06, M: 0.085, L: 0.12 };
// position : pos = haut / milieu / bas, h = g (gauche) / c (centre) / d (droite), dx / dy = réglage fin (part de la photo)
const txtState = { text: '', font: '', color: 'theme', pos: 'bas', h: 'c', dx: 0, dy: 0, size: 'M' };
const TXT_STEP = 0.02; // une flèche = 2 % de la photo
const txtPosLabel = (s) => `${s.pos === 'milieu' ? 'au milieu' : `en ${s.pos}`}${s.h === 'g' ? ' à gauche' : s.h === 'd' ? ' à droite' : ''}${s.dx || s.dy ? ' (ajusté)' : ''}`;
const txtActive = (s = txtState) => Boolean(s.text.trim());
const txtFont = (s = txtState) => TXT_FONTS.find((f) => f.id === (s.font || TXT_THEME_FONT[currentThemeId()])) || TXT_FONTS[0];
const txtKey = (s = txtState) => `${s.text}|${txtFont(s).id}|${s.color}|${s.pos}|${s.h || 'c'}|${s.dx || 0}|${s.dy || 0}|${s.size}`;
// texte d'une photo : le sien (choisi en touchant la photo à l'étape 3) ou celui de toutes les photos
const txtFor = (p) => (p && p.txt) || txtState;
const txtActiveFor = (p) => txtActive(txtFor(p));
let txtEdit = null; // id de la photo dont on modifie le texte (null = toutes les photos)
const txtEditPhoto = () => (txtEdit && session.photos.find((p) => p.id === txtEdit)) || null;
const txtCur = () => txtFor(txtEditPhoto()); // réglages affichés dans les outils
const txtW = () => { const p = txtEditPhoto(); if (!p) return txtState; if (!p.txt) p.txt = { ...txtState }; return p.txt; }; // réglages à modifier
function txtReset() { Object.assign(txtState, { text: '', font: '', color: 'theme', pos: 'bas', h: 'c', dx: 0, dy: 0, size: 'M' }); txtEdit = null; session.photos.forEach((p) => { delete p.txt; }); }

let txtFontsReady = null;
function txtLoadFonts() {
  if (!txtFontsReady) {
    txtFontsReady = Promise.all(TXT_FONTS.map(async (f) => {
      try {
        const ff = new FontFace(f.name, `url(polices/${f.file}.woff2)`, { weight: String(f.weight) });
        document.fonts.add(await ff.load());
      } catch (e) { console.warn('police', f.name, e); }
    }));
  }
  return txtFontsReady;
}

// coupe le texte en lignes qui tiennent dans maxW
function txtLines(ctx, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (line && ctx.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}
// dessine le texte sur un canvas de taille W × H (même rendu quelle que soit la résolution)
function txtDraw(ctx, W, H, s = txtState) {
  if (!txtActive(s)) return;
  const f = txtFont(s);
  const col = txtColor(s.color);
  const base = Math.min(W, H * 1.5);
  let size = base * (TXT_SIZES[s.size] || TXT_SIZES.M);
  const text = s.text.trim().replace(/\{an\}/g, new Date().getFullYear());
  ctx.save();
  let lines;
  for (let i = 0; i < 6; i++) { // réduit la taille si le texte ne tient pas en 3 lignes
    ctx.font = `${f.weight} ${size}px "${f.name}"`;
    lines = txtLines(ctx, text, W * 0.9);
    if (lines.length <= 3) break;
    size *= 0.85;
  }
  const lh = size * 1.18;
  const block = lh * lines.length;
  const margin = H * 0.06;
  let y = s.pos === 'haut' ? margin : s.pos === 'milieu' ? (H - block) / 2 : H - margin - block;
  const mx = W * 0.05;
  let x = s.h === 'g' ? mx : s.h === 'd' ? W - mx : W / 2;
  y += (s.dy || 0) * H;
  x += (s.dx || 0) * W;
  ctx.textAlign = s.h === 'g' ? 'left' : s.h === 'd' ? 'right' : 'center';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  for (const l of lines) {
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = size * 0.18;
    ctx.shadowOffsetY = size * 0.04;
    ctx.lineWidth = Math.max(1, size * 0.07);
    ctx.strokeStyle = col.stroke;
    ctx.strokeText(l, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = col.c;
    ctx.fillText(l, x, y);
    y += lh;
  }
  ctx.restore();
}

// photo finale en grand : fond vert puis texte (pour l'enregistrement et l'impression)
async function finalCanvas(photo, maxSide = 4500) {
  const src = await bgPhotoCanvas(photo, maxSide);
  const out = bgActiveFor(photo) ? await bgComposite(src, src.width, src.height, bgFor(photo)) : src;
  if (txtActiveFor(photo)) { await txtLoadFonts(); txtDraw(out.getContext('2d'), out.width, out.height, txtFor(photo)); }
  return out;
}

/* ---------- Étape 3 ---------- */
function renderTextStep() {
  txtLoadFonts().then(() => { renderTextFonts(); txtPreview(); });
  if (txtEdit && !session.photos.some((p) => p.id === txtEdit && p.selected)) txtEdit = null;
  const theme = currentThemeId();
  const th = THEMES.find((t) => t.id === theme);
  $('#txt-theme').textContent = th ? `${th.emoji} ${th.name}` : '';
  const year = new Date().getFullYear();
  $('#txt-suggest').innerHTML = (TXT_SUGGEST[theme] || ['HTV Flash · {date}'])
    .map((s) => s.replace('{an1}', year + (new Date().getMonth() === 11 ? 1 : 0)).replace('{an}', year).replace('{date}', new Date().toLocaleDateString('fr-FR')))
    .map((s) => `<button type="button" class="chip" data-txt-sug="${esc(s)}">${esc(s)}</button>`).join('');
  renderTextTools();
  txtPreview();
}
// outils (texte, police, couleur…) : montrent les réglages de la photo en cours ou de toutes les photos
function renderTextTools() {
  const s = txtCur();
  const ep = txtEditPhoto();
  const sel = session.photos.filter((p) => p.selected);
  $('#txt-target').innerHTML = ep
    ? `<span>✏️ Texte de la <b>photo ${sel.indexOf(ep) + 1}</b> seulement</span><span class="txt-target-btns">${ep.txt ? '<button type="button" class="chip" id="txt-same">↺ Comme les autres</button>' : ''}<button type="button" class="chip" id="txt-all">Toutes les photos</button></span>`
    : `<span>📝 Texte de <b>toutes les photos</b></span>${sel.length > 1 ? '<span class="muted small">Touchez une photo de l\'aperçu pour lui mettre un texte différent</span>' : ''}`;
  $('#txt-target').classList.toggle('one', Boolean(ep));
  const ta = $('#txt-input');
  if (ta.value !== s.text) ta.value = s.text;
  renderTextFonts();
  $('#txt-colors').innerHTML = [txtThemeColor(), ...TXT_COLORS].map((c) => `<button type="button" class="txt-color${s.color === c.id ? ' on' : ''}${c.id === 'theme' ? ' theme' : ''}" data-txt-color="${c.id}" style="background:${c.c}" aria-label="${c.id === 'theme' ? 'Couleur du thème' : c.id}">${c.id === 'theme' ? '⭐' : ''}</button>`).join('');
  $$('[data-txt-cell]').forEach((b) => b.classList.toggle('on', b.dataset.txtCell === `${s.pos}-${s.h || 'c'}`));
  $('#txt-fine-reset').disabled = !(s.dx || s.dy);
  $$('[data-txt-size]').forEach((b) => b.classList.toggle('on', b.dataset.txtSize === s.size));
}
function renderTextFonts() {
  const s = txtCur();
  const themeFont = TXT_THEME_FONT[currentThemeId()];
  const list = [...TXT_FONTS].sort((a, b) => (b.id === themeFont) - (a.id === themeFont));
  const cur = txtFont(s).id;
  $('#txt-fonts').innerHTML = list.map((f) => `<button type="button" class="txt-font${cur === f.id ? ' on' : ''}" data-txt-font="${f.id}" style="font-family:'${f.name}';font-weight:${f.weight}">${esc(s.text.trim().slice(0, 14) || f.label)}${f.id === themeFont ? '<small>⭐ thème</small>' : ''}</button>`).join('');
}
let txtPrevTimer = null;
let txtPrevRun = 0;
function txtPreview() {
  clearTimeout(txtPrevTimer);
  txtPrevTimer = setTimeout(async () => {
    const run = ++txtPrevRun;
    const sel = session.photos.filter((p) => p.selected);
    const grid = $('#txt-preview');
    if (grid.children.length !== sel.length) grid.innerHTML = sel.map((p, i) => `<div class="txt-prev-item" data-txt-pid="${p.id}"><canvas class="txt-prev"></canvas><span class="txt-prev-num">${i + 1}</span><span class="txt-own">✏️</span></div>`).join('');
    $$('.txt-prev-item', grid).forEach((el, i) => {
      el.dataset.txtPid = sel[i].id;
      el.classList.toggle('on', sel[i].id === txtEdit);
      el.classList.toggle('own', Boolean(sel[i].txt));
    });
    await txtLoadFonts();
    const canvases = $$('canvas', grid);
    for (let i = 0; i < sel.length; i++) {
      if (run !== txtPrevRun) return;
      const p = sel[i];
      const url = await bgThumbFor(p) || p.thumb;
      if (!url) continue;
      const img = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = url; });
      if (!img || run !== txtPrevRun) continue;
      const c = canvases[i];
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      txtDraw(ctx, c.width, c.height, txtFor(p));
    }
  }, 120);
}
function bindText() {
  const changed = () => { renderTextFonts(); txtPreview(); if (txtEdit && !$('#txt-same')) renderTextTools(); };
  $('#txt-input').addEventListener('input', (e) => { txtW().text = e.target.value.slice(0, 80); changed(); });
  $('#txt-clear').addEventListener('click', () => { txtW().text = ''; $('#txt-input').value = ''; changed(); });
  $('#txt-suggest').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-sug]'); if (!b) return;
    txtW().text = b.dataset.txtSug; $('#txt-input').value = b.dataset.txtSug; changed();
  });
  $('#txt-fonts').addEventListener('click', (e) => { const b = e.target.closest('[data-txt-font]'); if (!b) return; txtW().font = b.dataset.txtFont; changed(); });
  $('#txt-colors').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-color]'); if (!b) return;
    txtW().color = b.dataset.txtColor; $$('[data-txt-color]').forEach((x) => x.classList.toggle('on', x === b)); changed();
  });
  // grille 3 × 3 : on touche l'endroit voulu (le réglage fin repart de zéro)
  $('#txt-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-cell]'); if (!b) return;
    const [pos, h] = b.dataset.txtCell.split('-');
    Object.assign(txtW(), { pos, h, dx: 0, dy: 0 });
    renderTextTools(); changed();
  });
  // flèches : réglage fin
  $('#txt-fine').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-mv]');
    if (e.target.closest('#txt-fine-reset')) { Object.assign(txtW(), { dx: 0, dy: 0 }); renderTextTools(); changed(); return; }
    if (!b) return;
    const s = txtW(), [ax, ay] = b.dataset.txtMv.split(',').map(Number);
    const cl = (v) => Math.round(Math.max(-0.45, Math.min(0.45, v)) * 100) / 100;
    s.dx = cl((s.dx || 0) + ax * TXT_STEP); s.dy = cl((s.dy || 0) + ay * TXT_STEP);
    renderTextTools(); changed();
  });
  $$('[data-txt-size]').forEach((b) => b.addEventListener('click', () => { txtW().size = b.dataset.txtSize; $$('[data-txt-size]').forEach((x) => x.classList.toggle('on', x === b)); changed(); }));
  // toucher une photo de l'aperçu : on modifie son texte à elle ; la retoucher : retour à toutes les photos
  $('#txt-preview').addEventListener('click', (e) => {
    const it = e.target.closest('[data-txt-pid]'); if (!it) return;
    txtEdit = txtEdit === it.dataset.txtPid ? null : it.dataset.txtPid;
    renderTextTools(); txtPreview();
  });
  $('#txt-target').addEventListener('click', (e) => {
    if (e.target.closest('#txt-all')) txtEdit = null;
    else if (e.target.closest('#txt-same')) { const p = txtEditPhoto(); if (p) delete p.txt; }
    else return;
    renderTextTools(); txtPreview();
  });
}
// résumé des textes personnalisés (récap, fiche client)
function txtCustomList(photos) {
  return photos.filter((p) => p.txt).map((p) => ({ photo: p.name, text: p.txt.text.trim(), font: txtFont(p.txt).name, color: p.txt.color, pos: p.txt.pos, h: p.txt.h || 'c', dx: p.txt.dx || 0, dy: p.txt.dy || 0, size: p.txt.size }));
}

// vignette de la photo finale (fond vert + texte), mise en cache tant que rien ne change
async function finalThumbUrl(p) {
  const base = (bgActiveFor(p) ? await bgThumbFor(p) : '') || p.thumb;
  if (!base || !txtActiveFor(p)) return base || '';
  const key = `${base}|${txtKey(txtFor(p))}`;
  if (p.finalThumb && p.finalThumb.key === key) return p.finalThumb.url;
  await txtLoadFonts();
  const img = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = base; });
  if (!img) return base;
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  txtDraw(ctx, c.width, c.height, txtFor(p));
  const url = c.toDataURL('image/jpeg', 0.85);
  p.finalThumb = { key, url };
  return url;
}
// remplace les vignettes [data-final-id] par la photo finale
async function fillFinalThumbs(root) {
  for (const im of $$('img[data-final-id]', root)) {
    const p = session.photos.find((x) => x.id === im.dataset.finalId);
    if (p) { try { const u = await finalThumbUrl(p); if (u) im.src = u; } catch (e) { console.warn(e); } }
  }
}
