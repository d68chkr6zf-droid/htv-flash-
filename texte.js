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
const TXT_SIZES = { S: 0.06, M: 0.085, L: 0.12 };
const txtState = { text: '', font: '', color: 'blanc', pos: 'bas', size: 'M' };
const txtActive = () => Boolean(txtState.text.trim());
const txtFont = () => TXT_FONTS.find((f) => f.id === (txtState.font || TXT_THEME_FONT[currentThemeId()])) || TXT_FONTS[0];
const txtKey = () => `${txtState.text}|${txtFont().id}|${txtState.color}|${txtState.pos}|${txtState.size}`;
function txtReset() { Object.assign(txtState, { text: '', font: '', color: 'blanc', pos: 'bas', size: 'M' }); }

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
function txtDraw(ctx, W, H) {
  if (!txtActive()) return;
  const f = txtFont();
  const col = TXT_COLORS.find((c) => c.id === txtState.color) || TXT_COLORS[0];
  const base = Math.min(W, H * 1.5);
  let size = base * (TXT_SIZES[txtState.size] || TXT_SIZES.M);
  const text = txtState.text.trim().replace(/\{an\}/g, new Date().getFullYear());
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
  let y = txtState.pos === 'haut' ? margin : txtState.pos === 'milieu' ? (H - block) / 2 : H - margin - block;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  for (const l of lines) {
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = size * 0.18;
    ctx.shadowOffsetY = size * 0.04;
    ctx.lineWidth = Math.max(1, size * 0.07);
    ctx.strokeStyle = col.stroke;
    ctx.strokeText(l, W / 2, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = col.c;
    ctx.fillText(l, W / 2, y);
    y += lh;
  }
  ctx.restore();
}

// photo finale en grand : fond vert puis texte (pour l'enregistrement et l'impression)
async function finalCanvas(photo, maxSide = 4500) {
  const src = await bgPhotoCanvas(photo, maxSide);
  const out = bgActiveFor(photo) ? await bgComposite(src, src.width, src.height, bgFor(photo)) : src;
  if (txtActive()) { await txtLoadFonts(); txtDraw(out.getContext('2d'), out.width, out.height); }
  return out;
}

/* ---------- Étape 3 ---------- */
function renderTextStep() {
  txtLoadFonts().then(() => { renderTextFonts(); txtPreview(); });
  const theme = currentThemeId();
  const th = THEMES.find((t) => t.id === theme);
  $('#txt-theme').textContent = th ? `${th.emoji} ${th.name}` : '';
  const ta = $('#txt-input');
  if (ta.value !== txtState.text) ta.value = txtState.text;
  const year = new Date().getFullYear();
  $('#txt-suggest').innerHTML = (TXT_SUGGEST[theme] || ['HTV Flash · {date}'])
    .map((s) => s.replace('{an1}', year + (new Date().getMonth() === 11 ? 1 : 0)).replace('{an}', year).replace('{date}', new Date().toLocaleDateString('fr-FR')))
    .map((s) => `<button type="button" class="chip" data-txt-sug="${esc(s)}">${esc(s)}</button>`).join('');
  renderTextFonts();
  $('#txt-colors').innerHTML = TXT_COLORS.map((c) => `<button type="button" class="txt-color${txtState.color === c.id ? ' on' : ''}" data-txt-color="${c.id}" style="background:${c.c}" aria-label="${c.id}"></button>`).join('');
  $$('[data-txt-pos]').forEach((b) => b.classList.toggle('on', b.dataset.txtPos === txtState.pos));
  $$('[data-txt-size]').forEach((b) => b.classList.toggle('on', b.dataset.txtSize === txtState.size));
  txtPreview();
}
function renderTextFonts() {
  const themeFont = TXT_THEME_FONT[currentThemeId()];
  const list = [...TXT_FONTS].sort((a, b) => (b.id === themeFont) - (a.id === themeFont));
  const cur = txtFont().id;
  $('#txt-fonts').innerHTML = list.map((f) => `<button type="button" class="txt-font${cur === f.id ? ' on' : ''}" data-txt-font="${f.id}" style="font-family:'${f.name}';font-weight:${f.weight}">${esc(txtState.text.trim().slice(0, 14) || f.label)}${f.id === themeFont ? '<small>⭐ thème</small>' : ''}</button>`).join('');
}
let txtPrevTimer = null;
let txtPrevRun = 0;
function txtPreview() {
  clearTimeout(txtPrevTimer);
  txtPrevTimer = setTimeout(async () => {
    const run = ++txtPrevRun;
    const sel = session.photos.filter((p) => p.selected);
    const grid = $('#txt-preview');
    if (grid.children.length !== sel.length) grid.innerHTML = sel.map(() => '<canvas class="txt-prev"></canvas>').join('');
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
      txtDraw(ctx, c.width, c.height);
    }
  }, 120);
}
function bindText() {
  $('#txt-input').addEventListener('input', (e) => { txtState.text = e.target.value.slice(0, 80); renderTextFonts(); txtPreview(); });
  $('#txt-clear').addEventListener('click', () => { txtState.text = ''; $('#txt-input').value = ''; renderTextFonts(); txtPreview(); });
  $('#txt-suggest').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-sug]'); if (!b) return;
    txtState.text = b.dataset.txtSug; $('#txt-input').value = txtState.text; renderTextFonts(); txtPreview();
  });
  $('#txt-fonts').addEventListener('click', (e) => { const b = e.target.closest('[data-txt-font]'); if (!b) return; txtState.font = b.dataset.txtFont; renderTextFonts(); txtPreview(); });
  $('#txt-colors').addEventListener('click', (e) => {
    const b = e.target.closest('[data-txt-color]'); if (!b) return;
    txtState.color = b.dataset.txtColor; $$('[data-txt-color]').forEach((x) => x.classList.toggle('on', x === b)); txtPreview();
  });
  $$('[data-txt-pos]').forEach((b) => b.addEventListener('click', () => { txtState.pos = b.dataset.txtPos; $$('[data-txt-pos]').forEach((x) => x.classList.toggle('on', x === b)); txtPreview(); }));
  $$('[data-txt-size]').forEach((b) => b.addEventListener('click', () => { txtState.size = b.dataset.txtSize; $$('[data-txt-size]').forEach((x) => x.classList.toggle('on', x === b)); txtPreview(); }));
}

// vignette de la photo finale (fond vert + texte), mise en cache tant que rien ne change
async function finalThumbUrl(p) {
  const base = (bgActiveFor(p) ? await bgThumbFor(p) : '') || p.thumb;
  if (!base || !txtActive()) return base || '';
  const key = `${base}|${txtKey()}`;
  if (p.finalThumb && p.finalThumb.key === key) return p.finalThumb.url;
  await txtLoadFonts();
  const img = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = base; });
  if (!img) return base;
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  txtDraw(ctx, c.width, c.height);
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
