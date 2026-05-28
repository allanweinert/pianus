// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Editor: inserção, deleção e seleção de notas
// ══════════════════════════════════════════════════════════════════════════════

// ── Clave e compasso ──────────────────────────────────────────────────────────
function setClef(clef, btn) {
  currentClef = clef;
  document.querySelectorAll('#btn-treble,#btn-bass').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function setTimeSig(n, d, btn) {
  timeSig = { n, d };
  document.querySelectorAll('.ts-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  drawScore();
}

// ── Figura rítmica ────────────────────────────────────────────────────────────
function setDuration(dur) {
  currentDuration = dur;
  document.querySelectorAll('[id^="dur-"]').forEach(b => b.classList.remove('on'));
  const btn = document.getElementById('dur-' + dur);
  if (btn) btn.classList.add('on');
  closeAllMenus();
}

// ── Inserção ──────────────────────────────────────────────────────────────────
function insertRest() {
  (currentClef === 'treble' ? trebleScore : bassScore).push(
    { id: ++entryId, type: 'rest', duration: currentDuration }
  );
  clearLit();
  clearSelection();
  drawScore();
  autoSave();
}

function clearAll() {
  trebleScore = [];
  bassScore   = [];
  clearLit();
  clearSelection();
  drawScore();
}

// ── Seleção ───────────────────────────────────────────────────────────────────
function selectNote(clef, idx, entry) {
  selectedEntry = { clef, idx };
  const accG  = entry.acc === '#' ? '♯' : entry.acc === 'b' ? '♭' : '';
  const label = entry.type === 'rest' ? '𝄽 Pausa' : (PT_DISPLAY[entry.letter] + accG + ' ' + entry.octave);
  document.getElementById('sel-info').textContent = label;
  document.getElementById('sel-bar').style.display = 'flex';
  drawScore();
}

function clearSelection() {
  if (!selectedEntry) return;
  selectedEntry = null;
  document.getElementById('sel-bar').style.display = 'none';
  drawScore();
}

function deleteSelected() {
  if (!selectedEntry) return;
  (selectedEntry.clef === 'treble' ? trebleScore : bassScore).splice(selectedEntry.idx, 1);
  selectedEntry = null;
  document.getElementById('sel-bar').style.display = 'none';
  drawScore();
  autoSave();
}

// ── Anotações na nota selecionada ─────────────────────────────────────────────
function applyAnnotation(type) {
  if (!selectedEntry) return;
  const arr   = selectedEntry.clef === 'treble' ? trebleScore : bassScore;
  const entry = arr[selectedEntry.idx];
  if (!entry) return;

  if (type.startsWith('f') && '12345'.includes(type[1])) {
    const n = parseInt(type[1]);
    entry.fingering = entry.fingering === n ? null : n;
  } else if (['md', 'ms', 'rh', 'lh'].includes(type)) {
    entry.hand = entry.hand === type ? null : type;
  } else if (['8va', '8vb', '15ma'].includes(type)) {
    entry.octaveSign = entry.octaveSign === type ? null : type;
  } else if (['ped', 'ped-stop', 'una-corda', 'tre-corde', 'sost'].includes(type)) {
    entry.pedal = entry.pedal === type ? null : type;
  } else if (type === 'tremolo') {
    entry.tremolo = entry.tremolo ? null : 3;
  } else if (type === 'arpeggio') {
    entry.arpeggio = entry.arpeggio ? null : true;
  } else if (type === 'glissando') {
    entry.glissando = entry.glissando ? null : true;
  } else if (type === 'slur') {
    entry.slur = entry.slur ? null : true;
  }

  // Atualiza estado visual dos botões do menu
  document.querySelectorAll('.menu-opt').forEach(btn => {
    const t = btn.getAttribute('onclick')?.match(/applyAnnotation\('(.+?)'\)/)?.[1];
    if (!t) return;
    const isOn =
      (t.startsWith('f') && entry.fingering === parseInt(t[1])) ||
      (['md','ms','rh','lh'].includes(t) && entry.hand === t) ||
      (['8va','8vb','15ma'].includes(t)  && entry.octaveSign === t) ||
      (['ped','ped-stop','una-corda','tre-corde','sost'].includes(t) && entry.pedal === t) ||
      (t === 'tremolo'   && entry.tremolo)  ||
      (t === 'arpeggio'  && entry.arpeggio) ||
      (t === 'glissando' && entry.glissando);
    btn.classList.toggle('on', !!isOn);
  });

  drawScore();
}
