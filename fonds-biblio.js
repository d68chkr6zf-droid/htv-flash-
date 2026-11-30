/* =========================================================
   HTV Flash : bibliothèque d'images (fonds verts)
   Un dossier choisi dans les Réglages, avec un sous-dossier par thème,
   et dans chacun « Murs » et « Sols ». Le photographe y dépose ses images à la main.
   ========================================================= */
const LIB_THEME_DIRS = {
  classique: 'HTV Flash', clair: 'Clair', hiver: 'Hiver', printemps: 'Printemps', ete: 'Été', automne: 'Automne',
  halloween: 'Halloween', noel: 'Noël', 'nouvel-an': 'Nouvel An', 'saint-valentin': 'Saint-Valentin', paques: 'Pâques', mariage: 'Mariage',
};
const LIB_KIND_DIRS = { wall: 'Murs', floor: 'Sols' };
let libHandle = null;
let libItems = []; // { id, theme, kind, name, fh }
let libScanned = false;
const libNorm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function libLoad() {
  try { libHandle = (await db.get('bglib')) || null; } catch { libHandle = null; }
  renderLibName();
  if (!libHandle) return;
  if (await libPerm(false)) { await libRefresh(); return; }
  // Chrome n'accorde l'accès qu'après un geste : on le redemande au premier toucher, n'importe où dans l'appli
  const onTap = async () => {
    document.removeEventListener('click', onTap, true);
    if (await libPerm(true)) await libRefresh();
  };
  document.addEventListener('click', onTap, true);
}
// actualise la bibliothèque et l'étape 2 si elle est affichée
async function libRefresh() {
  await libScan();
  if (typeof renderBgBar === 'function' && $('#bg-bar') && !$('#bg-bar').closest('[hidden]')) {
    try { await renderBgBar(); bgRefreshTiles(); } catch (e) { console.warn('bibliothèque', e); }
  }
}
// au retour sur l'appli (après avoir déposé des images), on relit la bibliothèque
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && libHandle && (await libPerm(false))) libRefresh();
});
async function libPerm(ask) {
  if (!libHandle) return false;
  try {
    if ((await libHandle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    return ask && (await libHandle.requestPermission({ mode: 'readwrite' })) === 'granted';
  } catch { return false; }
}
function renderLibName() {
  $$('.lib-name').forEach((el) => { el.textContent = libHandle ? `📚 ${libHandle.name}` : 'Aucune bibliothèque choisie'; });
  const n = $('#lib-count');
  if (n) n.textContent = libHandle ? (libScanned ? `${libItems.filter((i) => i.kind === 'wall').length} mur(s) et ${libItems.filter((i) => i.kind === 'floor').length} sol(s) trouvés.` : '') : '';
  ['#btn-lib-create', '#btn-lib-scan'].forEach((s) => { const b = $(s); if (b) b.hidden = !libHandle; });
}
async function libChoose() {
  if (!hasFS) { toast('Utilisez Chrome pour choisir un dossier.'); return; }
  try {
    libHandle = await window.showDirectoryPicker({ id: 'bglib', mode: 'readwrite', startIn: 'pictures' });
    await db.set('bglib', libHandle);
    toast(`Bibliothèque « ${libHandle.name} » enregistrée`);
    await libCreateFolders(true);
    await libScan();
  } catch (e) { if (e.name !== 'AbortError') toast('Impossible de choisir ce dossier.'); }
}
// crée « Thème/Murs » et « Thème/Sols » pour chaque thème (et y range les fonds fournis par l'appli)
async function libCreateFolders(quiet = false) {
  if (!(await libPerm(true))) { toast("Autorisez l'accès au dossier de la bibliothèque."); return; }
  busy(true, 'Création des dossiers des thèmes…');
  try {
    for (const [theme, dirName] of Object.entries(LIB_THEME_DIRS)) {
      const td = await libHandle.getDirectoryHandle(dirName, { create: true });
      for (const [kind, kd] of Object.entries(LIB_KIND_DIRS)) {
        const d = await td.getDirectoryHandle(kd, { create: true });
        for (const p of (BG_PHOTOS[theme] || []).filter((x) => x.kind === kind)) {
          const name = p.src.split('/').pop();
          try { await d.getFileHandle(name); continue; } catch { /* à copier */ }
          try {
            const blob = await (await fetch(p.src)).blob();
            const w = await (await d.getFileHandle(name, { create: true })).createWritable();
            await w.write(blob); await w.close();
          } catch (e) { console.warn('copie fond', e); }
        }
      }
    }
    if (!quiet) toast('Dossiers des thèmes prêts ✅ : déposez vos images dans « Murs » et « Sols ».', 5000);
  } finally { busy(false); }
}
async function libScan() {
  if (!(await libPerm(false))) return;
  const items = [];
  try {
    for await (const [dirName, td] of libHandle.entries()) {
      if (td.kind !== 'directory') continue;
      const theme = Object.keys(LIB_THEME_DIRS).find((t) => libNorm(LIB_THEME_DIRS[t]) === libNorm(dirName) || libNorm(t) === libNorm(dirName));
      if (!theme) continue;
      for await (const [sub, kd] of td.entries()) {
        if (kd.kind !== 'directory') continue;
        const kind = libNorm(sub).startsWith('mur') ? 'wall' : libNorm(sub).startsWith('sol') ? 'floor' : '';
        if (!kind) continue;
        for await (const [name, fh] of kd.entries()) {
          if (fh.kind !== 'file' || !/\.(png|jpe?g|webp)$/i.test(name)) continue;
          items.push({ id: `lib:${theme}:${kind}:${name}`, theme, kind, name: stem(name), fh, lib: true });
        }
      }
    }
  } catch (e) { console.warn('bibliothèque', e); }
  items.sort((a, b) => a.name.localeCompare(b.name));
  libItems = items;
  libScanned = true;
  [...bgImgCache.keys()].filter((k) => k.startsWith('lib:')).forEach((k) => bgImgCache.delete(k));
  renderLibName();
}
async function libImage(id) {
  const it = libItems.find((x) => x.id === id);
  if (!it) return null;
  return createImageBitmap(await it.fh.getFile());
}
function bindLib() {
  $('#btn-lib-choose').addEventListener('click', libChoose);
  $('#btn-lib-create').addEventListener('click', () => libCreateFolders(false));
  $('#btn-lib-scan').addEventListener('click', async () => {
    if (!(await libPerm(true))) { toast("Autorisez l'accès au dossier de la bibliothèque."); return; }
    await libScan();
    toast(`Bibliothèque actualisée : ${libItems.length} image(s) ✅`);
    if (typeof renderBgSettings === 'function') renderBgSettings();
  });
}
