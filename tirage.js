/* =========================================================
   HTV Flash : tirage papier immédiat (imprimante photo 10 × 15, ex. Canon SELPHY CP1500)
   À l'étape 3, le client choisit « e-mail seulement » ou « e-mail + tirage papier »
   et touche la ou les photos à imprimer. Le supplément s'ajoute au paiement ;
   l'impression part dès que le paiement est validé.
   ========================================================= */
const printPrice = () => Math.max(0, Number(String(settings.printPrice ?? 2).replace(',', '.')) || 0);
const printOn = () => settings.printOn !== false && printPrice() > 0;
const printSel = () => session.photos.filter((p) => p.selected && wiz.printIds.has(p.id));
const printAmountNow = () => (wiz.print === 'paper' ? printSel().length * printPrice() : 0);

function renderPrintBox() {
  const box = $('#print-box');
  if (!box) return;
  box.hidden = !printOn();
  if (box.hidden) return;
  const sel = session.photos.filter((p) => p.selected);
  // on ne garde que les photos encore choisies ; une seule photo : elle est prise d'office
  wiz.printIds = new Set([...wiz.printIds].filter((id) => sel.some((p) => p.id === id)));
  if (wiz.print === 'paper' && sel.length === 1) wiz.printIds = new Set([sel[0].id]);
  $('#print-price').textContent = euro(printPrice());
  $$('[data-print]').forEach((b) => b.classList.toggle('on', wiz.print === b.dataset.print));
  const pick = $('#print-pick');
  pick.hidden = wiz.print !== 'paper';
  if (!pick.hidden) {
    $('#print-photos').innerHTML = sel.map((p) => `<button type="button" class="print-ph${wiz.printIds.has(p.id) ? ' on' : ''}" data-print-id="${p.id}">${p.thumb ? `<img src="${p.bgThumb && bgActive() && p.bgThumb.key === bgKey() ? p.bgThumb.url : p.thumb}" alt="">` : `<span>${esc(p.name)}</span>`}<i>🖨️</i></button>`).join('');
    const n = printSel().length;
    $('#print-total').textContent = n ? `${n} tirage${n > 1 ? 's' : ''} × ${euro(printPrice())} = ${euro(n * printPrice())}` : 'Touchez la ou les photos à imprimer';
  }
}
function printProblem() {
  if (!printOn()) return '';
  if (!wiz.print) return 'Choisissez « E-mail seulement » ou « E-mail + tirage papier »';
  if (wiz.print === 'paper' && !printSel().length) return 'Touchez la ou les photos à imprimer';
  return '';
}
function bindPrint() {
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => {
    wiz.print = b.dataset.print;
    renderPrintBox(); updateWizNav();
  }));
  $('#print-photos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-print-id]');
    if (!b) return;
    const id = b.dataset.printId;
    if (wiz.printIds.has(id)) wiz.printIds.delete(id); else wiz.printIds.add(id);
    renderPrintBox(); updateWizNav();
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
async function printPhotos(photos) {
  if (!photos.length) return false;
  busy(true, 'Préparation du tirage papier…');
  try {
    const canvases = [];
    for (const p of photos) {
      const src = await bgPhotoCanvas(p, 2400); // 10 × 15 à 400 dpi environ
      canvases.push(bgActive() ? await bgComposite(src, src.width, src.height) : src);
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
  if (await printPhotos(photos)) {
    c.printedAt = new Date().toISOString();
    await db.putClient(c);
    syncClientFile(c);
  }
}
