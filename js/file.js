// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Gerenciamento de arquivos (localStorage + export/import JSON)
// ══════════════════════════════════════════════════════════════════════════════

// ── localStorage CRUD ─────────────────────────────────────────────────────────
function getSongs() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch (e) { return []; }
}

function persistSongs(arr) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(arr)); } catch (e) {}
}

// ── Utilitários ───────────────────────────────────────────────────────────────
function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' ' +
           d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return iso; }
}

// ── Snapshot da partitura ─────────────────────────────────────────────────────
function scoreSnapshot() {
  return {
    treble:  JSON.parse(JSON.stringify(trebleScore)),
    bass:    JSON.parse(JSON.stringify(bassScore)),
    timeSig: { n: timeSig.n, d: timeSig.d }
  };
}

function applySnapshot(data) {
  trebleScore = data.treble || [];
  bassScore   = data.bass   || [];
  if (data.timeSig) {
    timeSig = { n: data.timeSig.n, d: data.timeSig.d };
    document.querySelectorAll('.ts-btn').forEach(b => {
      const [tn, td] = b.textContent.split('/').map(Number);
      b.classList.toggle('active', tn === timeSig.n && td === timeSig.d);
    });
  }
  drawScore();
}

// ── Barra de nome da partitura ────────────────────────────────────────────────
function updateFileBar() {
  const el = document.getElementById('song-name-display');
  if (el) el.textContent = currentSongName || 'Nova partitura';
}

// ── Auto-save (debounced) ─────────────────────────────────────────────────────
function autoSave() {
  if (!currentSongId) return;
  clearTimeout(_autoSaveTimer);
  _autoSaveTimer = setTimeout(() => {
    const snap = scoreSnapshot();
    const j    = JSON.stringify(snap);
    if (j === _lastSavedJSON) return;
    _doSave(currentSongName, /* silent */ true);
  }, 1400);
}

// ── Salvar (interno) ──────────────────────────────────────────────────────────
function _doSave(name, silent = false) {
  const songs = getSongs();
  const now   = new Date().toISOString();
  const snap  = scoreSnapshot();
  _lastSavedJSON = JSON.stringify(snap);

  if (currentSongId) {
    const idx = songs.findIndex(s => s.id === currentSongId);
    if (idx >= 0) {
      songs[idx].name      = name;
      songs[idx].updatedAt = now;
      songs[idx].data      = snap;
    } else {
      songs.push({ id: currentSongId, name, createdAt: now, updatedAt: now, data: snap });
    }
  } else {
    currentSongId = 'song_' + Date.now();
    songs.push({ id: currentSongId, name, createdAt: now, updatedAt: now, data: snap });
  }

  currentSongName = name;
  persistSongs(songs);
  updateFileBar();
  if (!silent) showToast('💾 Salvo: ' + name);
}

// ── Comandos do menu Arquivo ──────────────────────────────────────────────────
function cmdNew() {
  closeAllMenus();
  const doNew = () => {
    trebleScore     = [];
    bassScore       = [];
    currentSongId   = null;
    currentSongName = 'Nova partitura';
    _lastSavedJSON  = '';
    updateFileBar();
    drawScore();
    showToast('✦ Nova partitura criada');
  };
  if (trebleScore.length || bassScore.length) {
    showConfirm('Descartar partitura atual e criar uma nova?', doNew);
  } else {
    doNew();
  }
}

function cmdSave(cb) {
  closeAllMenus();
  const doSave = name => { _doSave(name); if (cb) cb(); };

  if (!currentSongId && trebleScore.length === 0 && bassScore.length === 0) {
    showToast('Partitura vazia — adicione notas primeiro');
    return;
  }

  showModal(`
    <div class="modal-title">💾 Salvar partitura</div>
    <input class="modal-input" id="_save_name" type="text"
      placeholder="Nome da partitura"
      value="${escHtml(currentSongName)}" maxlength="80">
    <div class="modal-btn-row">
      <button class="modal-btn secondary" onclick="closeModal()">Cancelar</button>
      <button class="modal-btn primary"   id="_save_ok">Salvar</button>
    </div>
  `);
  const inp = document.getElementById('_save_name');
  document.getElementById('_save_ok').onclick = () => {
    const nm = inp.value.trim() || 'Nova partitura';
    closeModal();
    doSave(nm);
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('_save_ok').click(); });
}

function cmdOpen() {
  closeAllMenus();
  const songs = getSongs();
  if (!songs.length) { showToast('Nenhuma partitura salva'); return; }

  const items = songs.map(s => `
    <div class="song-item" onclick="doOpen('${escHtml(s.id)}')">
      <div class="song-item-info">
        <div class="song-item-name">${escHtml(s.name)}</div>
        <div class="song-item-date">${fmtDate(s.updatedAt)}</div>
      </div>
      <button class="song-del-btn" title="Excluir"
        onclick="event.stopPropagation();_confirmDelSong('${escHtml(s.id)}','${escHtml(s.name)}',true)">🗑</button>
    </div>`).join('');

  showModal(`
    <div class="modal-title">📂 Abrir partitura</div>
    <div class="song-list">${items}</div>
    <div class="modal-btn-row">
      <button class="modal-btn secondary" onclick="closeModal()">Fechar</button>
    </div>
  `);
}

function doOpen(id) {
  const songs = getSongs();
  const s     = songs.find(x => x.id === id);
  if (!s) { showToast('Partitura não encontrada'); closeModal(); return; }
  closeModal();
  applySnapshot(s.data);
  currentSongId   = s.id;
  currentSongName = s.name;
  _lastSavedJSON  = JSON.stringify(s.data);
  updateFileBar();
  showToast('📂 ' + s.name);
}

function cmdRename() {
  closeAllMenus();
  if (!currentSongId) { showToast('Salve a partitura primeiro'); return; }

  showModal(`
    <div class="modal-title">✏️ Renomear partitura</div>
    <input class="modal-input" id="_ren_name" type="text"
      placeholder="Novo nome" value="${escHtml(currentSongName)}" maxlength="80">
    <div class="modal-btn-row">
      <button class="modal-btn secondary" onclick="closeModal()">Cancelar</button>
      <button class="modal-btn primary"   id="_ren_ok">Renomear</button>
    </div>
  `);
  const inp = document.getElementById('_ren_name');
  document.getElementById('_ren_ok').onclick = () => {
    const nm = inp.value.trim();
    if (!nm) return;
    closeModal();
    _doSave(nm);
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('_ren_ok').click(); });
}

function cmdDelete() {
  closeAllMenus();
  if (!currentSongId) { showToast('Nenhuma partitura ativa para excluir'); return; }
  _confirmDelSong(currentSongId, currentSongName, false);
}

function _confirmDelSong(id, name, reopenList) {
  closeModal();
  showConfirm(`Excluir "<strong>${escHtml(name)}</strong>"? Esta ação não pode ser desfeita.`, () => {
    const songs = getSongs().filter(s => s.id !== id);
    persistSongs(songs);
    if (id === currentSongId) {
      trebleScore     = [];
      bassScore       = [];
      currentSongId   = null;
      currentSongName = 'Nova partitura';
      _lastSavedJSON  = '';
      updateFileBar();
      drawScore();
    }
    showToast('🗑 Partitura excluída');
    if (reopenList) setTimeout(cmdOpen, 150);
  });
}

// ── Export / Import JSON ──────────────────────────────────────────────────────
function cmdExportJSON() {
  closeAllMenus();
  const payload = {
    name:       currentSongName,
    version:    1,
    exportedAt: new Date().toISOString(),
    data:       scoreSnapshot()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = (currentSongName || 'pianus').replace(/[^a-zA-Z0-9_-]/g, '_') + '.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇️ JSON exportado');
}

function cmdImportJSON() {
  closeAllMenus();
  document.getElementById('import-json-input').click();
}

function handleImportFile(ev) {
  const file = ev.target.files?.[0];
  if (!file) return;
  ev.target.value = '';

  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed     = JSON.parse(e.target.result);
      const data       = parsed.data || parsed;
      if (!data.treble && !data.bass) throw new Error('Formato inválido');
      const importName = parsed.name || file.name.replace('.json', '');

      const doImport = () => {
        applySnapshot(data);
        currentSongId   = null;
        currentSongName = importName;
        _lastSavedJSON  = '';
        updateFileBar();
        showToast('⬆️ Importado: ' + importName);
      };

      if (trebleScore.length || bassScore.length) {
        showConfirm(`Substituir partitura atual por "<strong>${escHtml(importName)}</strong>"?`, doImport);
      } else {
        doImport();
      }
    } catch (err) {
      showToast('❌ Arquivo JSON inválido');
    }
  };
  reader.readAsText(file);
}
