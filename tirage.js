/* =========================================================
   HTV Flash : tirage papier immédiat (imprimante photo 10 × 15, ex. Canon SELPHY CP1500)
   À l'étape 3, le client choisit « e-mail seulement » ou « e-mail + tirage papier »
   et touche la ou les photos à imprimer. Le supplément s'ajoute au paiement ;
   l'impression part dès que le paiement est validé.
   ========================================================= */
const printPrice = () => Math.max(0, Number(String(settings.printPrice ?? 2).replace(',', '.')) || 0);
const printOn = () => settings.printOn !== false && printPrice() > 0;
// version papier : toutes les photos choisies à l'étape 2 sont imprimées
const printSel = () => session.photos.filter((p) => p.selected);
// nombre d'exemplaires de chaque photo (1 par défaut, jusqu'à 10)
const printQty = (p) => Math.min(10, Math.max(1, Number(wiz.printQty?.[p.id]) || 1));
const printCountNow = () => (wiz.print === 'paper' ? printSel().reduce((n, p) => n + printQty(p), 0) : 0);
const printAmountNow = () => printCountNow() * printPrice();

function renderPrintBox() {
  const box = $('#print-box');
  if (!box) return;
  box.hidden = !printOn();
  if (box.hidden) return;
  if (!wiz.printQty) wiz.printQty = {};
  const sel = printSel();
  const n = sel.reduce((k, p) => k + printQty(p), 0);
  $('#print-paper-sub').textContent = `Tout de suite, en 10 × 15 : ${euro(printPrice())} le tirage${wiz.print === 'paper' ? ` · ${n} tirage${n > 1 ? 's' : ''} = +${euro(n * printPrice())}` : ''}`;
  $$('[data-print]').forEach((b) => b.classList.toggle('on', wiz.print === b.dataset.print));
  const pick = $('#print-pick');
  pick.hidden = wiz.print !== 'paper';
  if (!pick.hidden) {
    $('#print-photos').innerHTML = sel.map((p) => `<div class="print-item"><div class="print-ph on">${p.thumb ? `<img src="${p.thumb}" data-final-id="${p.id}" alt="">` : `<span>${esc(p.name)}</span>`}<i>×${printQty(p)}</i></div>
      <div class="qty"><button type="button" data-qty="-1" data-qid="${p.id}" ${printQty(p) <= 1 ? 'disabled' : ''} aria-label="Un de moins">−</button><b>${printQty(p)}</b><button type="button" data-qty="1" data-qid="${p.id}" ${printQty(p) >= 10 ? 'disabled' : ''} aria-label="Un de plus">+</button></div></div>`).join('');
    fillFinalThumbs($('#print-photos'));
    $('#print-total').textContent = `${n} tirage${n > 1 ? 's' : ''} × ${euro(printPrice())} = ${euro(n * printPrice())}`;
  }
}
function printProblem() {
  if (!printOn()) return '';
  if (!wiz.print) return 'Choisissez « E-mail seulement » ou « E-mail + tirage papier »';
  return '';
}
function bindPrint() {
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => {
    wiz.print = b.dataset.print;
    renderPrintBox(); updateWizNav();
  }));
  $('#print-photos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-qty]');
    if (!b || b.disabled) return;
    const p = session.photos.find((x) => x.id === b.dataset.qid);
    if (!p) return;
    wiz.printQty[p.id] = Math.min(10, Math.max(1, printQty(p) + Number(b.dataset.qty)));
    renderPrintBox();
  });
  $('#set-print-on').addEventListener('change', (e) => { settings.printOn = e.target.checked; saveSettings(); });
  $('#set-print-price').addEventListener('change', (e) => { settings.printPrice = Math.max(0, Number(String(e.target.value).replace(',', '.')) || 0); saveSettings(); renderPrintSettings(); });
  $('#btn-print-test').addEventListener('click', printTestPage);
}
function renderPrintSettings() {
  $('#set-print-on').checked = settings.printOn !== false;
  $('#set-print-price').value = String(printPrice()).replace('.', ',');
}

/* ---------- Impression ---------- */
// une page 10 × 15 en paysage par photo ; les photos en portrait sont tournées pour remplir la feuille
async function printCanvases(canvases) {
  const area = $('#print-area');
  const urls = canvases.map((c) => {
    let src = c;
    if (c.height > c.width) {
      src = Object.assign(document.createElement('canvas'), { width: c.height, height: c.width });
      const x = src.getContext('2d');
      x.translate(src.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0);
    }
    return src.toDataURL('image/jpeg', 0.93);
  });
  area.innerHTML = urls.map((u) => `<div class="print-page"><img src="${u}" alt=""></div>`).join('');
  await Promise.all($$('img', area).map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
  window.print(); // bloque jusqu'à la fermeture de la fenêtre d'impression
  area.innerHTML = '';
}
async function printPhotos(photos, copies = {}) {
  if (!photos.length) return false;
  busy(true, 'Préparation du tirage papier…');
  try {
    const canvases = [];
    for (const p of photos) {
      const c = await finalCanvas(p, 2400); // 10 × 15 à 400 dpi environ, avec fond et texte
      for (let k = 0; k < (Number(copies[p.name]) || 1); k++) canvases.push(c);
    }
    busy(false);
    await printCanvases(canvases);
    return true;
  } catch (e) {
    console.error(e);
    busy(false);
    toast(`Impression impossible : ${e.message || e}`, 5000);
    return false;
  }
}
async function printTestPage() {
  const c = Object.assign(document.createElement('canvas'), { width: 1800, height: 1200 });
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1800, 1200);
  g.addColorStop(0, '#1b2a4a'); g.addColorStop(1, '#c9a227');
  x.fillStyle = g; x.fillRect(0, 0, 1800, 1200);
  x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(30, 30, 1740, 1140);
  x.fillStyle = '#fff'; x.textAlign = 'center';
  x.font = 'bold 150px sans-serif'; x.fillText('HTV Flash', 900, 520);
  x.font = '64px sans-serif'; x.fillText('Page de test · tirage 10 × 15', 900, 650);
  x.font = '44px sans-serif'; x.fillText('Le cadre blanc doit être presque entièrement visible', 900, 760);
  await printCanvases([c]);
}
// appelé quand le paiement est validé : imprime les photos commandées par ce client
async function printAfterPayment(clientId) {
  if (!clientId || current !== 'wizard') return;
  const c = await db.client(clientId);
  if (!c || !c.printCount || c.printedAt) return;
  const photos = session.photos.filter((p) => (c.printNames || []).includes(p.name));
  if (!photos.length) return;
  if (await printPhotos(photos, c.printQty || {})) {
    c.printedAt = new Date().toISOString();
    await db.putClient(c);
    syncClientFile(c);
  }
}

// depuis la fiche d'un client : réimprimer ses photos (si l'impression a échoué pendant le parcours)
async function reprintClient() {
  const c = await db.client(detailId);
  const photos = detailPhotos.filter((p) => !p.rawOnly);
  if (!c || !photos.length) return;
  // nombre d'exemplaires : celui commandé (par photo d'origine), sinon 1
  const qty = c.printQty || {};
  const copiesOf = (p) => {
    const base = stem(p.name.replace(/^✨ /, '')).replace(/_(fond|texte)$/i, '').toLowerCase();
    const k = Object.keys(qty).find((n) => stem(n).toLowerCase() === base);
    return k ? Number(qty[k]) || 1 : 1;
  };
  // choix des photos et du nombre de tirages (par défaut : la commande)
  const urls = photos.map((p) => URL.createObjectURL(p.file));
  const pick = await pickPrints(photos.map((p, i) => ({ key: p.id, url: urls[i], name: p.name, qty: copiesOf(p) })),
    `${c.prenom} ${c.nom}${c.printCount ? ` · commande : ${c.printCount} tirage(s)` : ''}`);
  urls.forEach((u) => URL.revokeObjectURL(u));
  if (!pick) return;
  busy(true, 'Préparation du tirage papier…');
  try {
    const canvases = [];
    for (const p of photos) {
      if (!pick[p.id]) continue;
      const bmp = await createImageBitmap(p.file);
      const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      for (let k = 0; k < pick[p.id]; k++) canvases.push(cv);
    }
    busy(false);
    await printCanvases(canvases);
    c.printedAt = new Date().toISOString();
    await db.putClient(c);
    syncClientFile(c);
  } catch (e) { console.error(e); busy(false); toast(`Impression impossible : ${e.message || e}`, 5000); }
}

// fenêtre : quelles photos imprimer et combien de chaque (0 = pas imprimée) ; renvoie { clé: nombre } ou null
function pickPrints(items, subtitle = '') {
  return new Promise((resolve) => {
    const q = Object.fromEntries(items.map((it) => [it.key, it.qty]));
    const box = $('#pp-modal');
    $('#pp-sub').textContent = subtitle;
    const render = () => {
      $('#pp-grid').innerHTML = items.map((it) => `<div class="pp-item${q[it.key] ? '' : ' off'}"><img src="${it.url}" alt=""><span class="pp-name">${esc(it.name.replace(/^✨ /, ''))}</span>
        <div class="qty"><button type="button" data-pp="-1" data-pk="${esc(it.key)}" ${q[it.key] <= 0 ? 'disabled' : ''} aria-label="Un de moins">−</button><b>${q[it.key]}</b><button type="button" data-pp="1" data-pk="${esc(it.key)}" ${q[it.key] >= 10 ? 'disabled' : ''} aria-label="Un de plus">+</button></div></div>`).join('');
      const n = Object.values(q).reduce((a, b) => a + b, 0);
      $('#pp-ok').textContent = `🖨️ Imprimer ${n} tirage${n > 1 ? 's' : ''}`;
      $('#pp-ok').disabled = !n;
    };
    const done = (v) => { box.hidden = true; box.onclick = null; resolve(v); };
    box.onclick = (e) => {
      const b = e.target.closest('[data-pp]');
      if (b) { q[b.dataset.pk] = Math.min(10, Math.max(0, q[b.dataset.pk] + Number(b.dataset.pp))); render(); return; }
      if (e.target.closest('#pp-none')) { Object.keys(q).forEach((k) => { q[k] = 0; }); render(); return; }
      if (e.target.closest('#pp-one')) { Object.keys(q).forEach((k) => { q[k] = 1; }); render(); return; }
      if (e.target.closest('#pp-cancel')) return done(null);
      if (e.target.closest('#pp-ok')) return done({ ...q });
    };
    render();
    box.hidden = false;
  });
}
