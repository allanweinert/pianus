// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Reprodução da partitura
// ══════════════════════════════════════════════════════════════════════════════

function startPlayback() {
  if (trebleScore.length === 0 && bassScore.length === 0) return;
  const ac = getAudioCtx();
  if (!ac) return;

  const spb = 60 / playback.bpm;   // segundos por semínima
  const t0  = ac.currentTime + 0.1;
  let maxT  = 0;

  // Clave de sol
  let tT = 0;
  trebleScore.forEach(e => {
    if (e.type === 'note') scheduleNoteAt(e.letter, e.octave, e.acc, t0 + tT * spb);
    tT += DURATION_BEATS[e.duration || 'q'] ?? 1;
  });
  maxT = Math.max(maxT, tT);

  // Clave de fá
  let bT = 0;
  bassScore.forEach(e => {
    if (e.type === 'note') scheduleNoteAt(e.letter, e.octave, e.acc, t0 + bT * spb);
    bT += DURATION_BEATS[e.duration || 'q'] ?? 1;
  });
  maxT = Math.max(maxT, bT);

  playback.active  = true;
  updatePlayBtn(true);
  playback.timeout = setTimeout(() => stopPlayback(), (maxT * spb + 2) * 1000);
}

function stopPlayback() {
  playback.active = false;
  if (playback.timeout) { clearTimeout(playback.timeout); playback.timeout = null; }
  updatePlayBtn(false);
}

function togglePlay() {
  playback.active ? stopPlayback() : startPlayback();
}

function updatePlayBtn(playing) {
  const btn = document.getElementById('play-btn');
  if (!btn) return;
  btn.textContent = playing ? '⏹' : '▶';
  btn.classList.toggle('playing', playing);
}
