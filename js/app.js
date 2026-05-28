// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Bootstrap e event listeners globais
// ══════════════════════════════════════════════════════════════════════════════

// ── Carrega a última partitura salva ──────────────────────────────────────────
(function loadLastSong() {
  const songs = getSongs();
  if (songs.length) {
    const last = songs[songs.length - 1];
    try {
      const d     = last.data;
      trebleScore = d.treble || [];
      bassScore   = d.bass   || [];
      if (d.timeSig) timeSig = { n: d.timeSig.n, d: d.timeSig.d };
      currentSongId   = last.id;
      currentSongName = last.name;
      _lastSavedJSON  = JSON.stringify(d);
    } catch (e) { /* ignora dados corrompidos */ }
  }
  updateFileBar();
})();

// ── Inicialização ─────────────────────────────────────────────────────────────
fitPiano();
drawScore();
setDuration('q');

// ── Listeners globais ─────────────────────────────────────────────────────────
window.addEventListener('resize', fitPiano);

// Fecha menus ao clicar fora; limpa seleção ao clicar em área neutra
document.addEventListener('click', e => {
  if (!e.target.closest('.menu-item'))
    document.querySelectorAll('.menu-item.open').forEach(m => m.classList.remove('open'));

  if (!e.target.closest('.menu-bar') &&
      !e.target.closest('.score-actions') &&
      !e.target.closest('#sel-bar') &&
      !e.target.closest('.note-overlay') &&
      selectedEntry)
    clearSelection();
});

// Atalhos de teclado
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    cmdSave();
  }
  if (e.key === 'Escape') closeModal();
});

// ── PWA: registro do service worker ──────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
