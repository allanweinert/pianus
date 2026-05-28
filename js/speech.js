// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Reconhecimento de voz (pt-BR)
// ══════════════════════════════════════════════════════════════════════════════

// ── Parser de notas faladas ───────────────────────────────────────────────────
function stripDiacritics(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function parseRepeat(t) {
  const m = t.match(REPEAT_RE);
  if (!m) return { repeat: 1, cleaned: t };
  return {
    repeat:  REPEAT_WORDS[m[1]] ?? 1,
    cleaned: t.replace(m[0], '').replace(/\s{2,}/g, ' ').trim()
  };
}

function parseVoice(raw) {
  const full = stripDiacritics(raw);

  if (/\bpausa\b/.test(full)) {
    const { repeat } = parseRepeat(full);
    return { isRest: true, repeat };
  }

  const { repeat, cleaned } = parseRepeat(full);

  // Encontra o nome da nota (ordem decrescente de comprimento para evitar ambiguidade)
  const noteEntries = Object.entries(PT_NOTE).sort((a, b) => b[0].length - a[0].length);
  let letter = null;
  for (const [k, v] of noteEntries) {
    if (new RegExp('(?:^|\\s)' + stripDiacritics(k) + '(?:\\s|$)').test(cleaned)) {
      letter = v;
      break;
    }
  }
  if (!letter) return null;

  const isSharp = /sustenido|sosten/.test(cleaned);
  const isFlat  = /bemol/.test(cleaned);
  const acc = (isSharp && letter !== 'E' && letter !== 'B') ? '#'
            : (isFlat  && letter !== 'C' && letter !== 'F') ? 'b'
            : null;

  let octave = null;
  for (const [k, v] of Object.entries(PT_OCT)) {
    if (new RegExp('(?:^|\\s)' + stripDiacritics(k) + '(?:\\s|$)').test(cleaned)) {
      octave = v;
      break;
    }
  }
  if (!octave) {
    const m = cleaned.match(/\b([2-6])\b/);
    if (m) octave = parseInt(m[1]);
  }
  if (!octave || octave < 2 || octave > 6) return null;

  return { isRest: false, letter, octave, acc, repeat };
}

function applyParsed(parsed) {
  const times = Math.max(1, Math.min(parsed.repeat ?? 1, 8));

  if (parsed.isRest) {
    for (let i = 0; i < times; i++) insertRest();
    return;
  }

  const { letter, octave, acc } = parsed;
  const arr = currentClef === 'treble' ? trebleScore : bassScore;
  for (let i = 0; i < times; i++) {
    arr.push({ id: ++entryId, type: 'note', letter, octave, acc, duration: currentDuration });
  }

  const keyId = acc === 'b'
    ? (FLAT_ENH[letter] ? FLAT_ENH[letter] + octave : null)
    : (letter + (acc === '#' ? 's' : '') + octave);
  if (keyId) lightKey(keyId, currentClef);
  playNote(letter, octave, acc);

  clearSelection();
  drawScore();
  autoSave();
}

// ── Controle do microfone ─────────────────────────────────────────────────────
function toggleMic() {
  isListening ? stopMic() : startMic();
}

function startMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert('Reconhecimento de voz não suportado.\nUse Google Chrome ou Edge.');
    return;
  }
  getAudioCtx();

  recognition = new SR();
  recognition.lang              = 'pt-BR';
  recognition.continuous        = true;
  recognition.interimResults    = false;
  recognition.maxAlternatives   = 5;

  recognition.onstart = () => {
    isListening = true;
    document.getElementById('mic-btn').classList.add('listening');
    document.getElementById('mic-status').textContent = 'Ouvindo…';
  };

  recognition.onend   = () => { if (isListening) recognition.start(); };
  recognition.onerror = e => {
    if (e.error !== 'no-speech')
      document.getElementById('mic-status').textContent = 'Erro: ' + e.error;
  };

  recognition.onresult = e => {
    const set = e.results[e.results.length - 1];
    for (let i = 0; i < set.length; i++) {
      const parsed = parseVoice(set[i].transcript);
      if (parsed) { applyParsed(parsed); return; }
    }
  };

  recognition.start();
}

function stopMic() {
  isListening = false;
  if (recognition) { recognition.stop(); recognition = null; }
  document.getElementById('mic-btn').classList.remove('listening');
  document.getElementById('mic-status').textContent = 'Parado';
}
