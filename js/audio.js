// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Web Audio API
// ══════════════════════════════════════════════════════════════════════════════

let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch (e) { return null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function noteToFreq(letter, octave, acc) {
  const semitones = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
  let midi = (octave + 1) * 12 + semitones[letter];
  if (acc === '#') midi++;
  if (acc === 'b') midi--;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Toca uma nota imediatamente (clique no teclado) */
function playNote(letter, octave, acc) {
  const ac = getAudioCtx();
  if (!ac) return;

  const freq = noteToFreq(letter, octave, acc);
  const now  = ac.currentTime;

  const env = ac.createGain();
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(0.55, now + 0.007);
  env.gain.exponentialRampToValueAtTime(0.28, now + 0.18);
  env.gain.exponentialRampToValueAtTime(0.001, now + 2.2);

  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(freq * 9, 9000), now);
  lp.frequency.exponentialRampToValueAtTime(Math.max(freq * 2, 200), now + 2.2);
  lp.Q.value = 0.6;
  env.connect(lp);
  lp.connect(ac.destination);

  [[1, 1.0, 'triangle'], [2, 0.32, 'sine'], [3, 0.13, 'sine'], [4.02, 0.05, 'sine']]
    .forEach(([ratio, gain, type]) => {
      const osc = ac.createOscillator();
      const gn  = ac.createGain();
      osc.type           = type;
      osc.frequency.value = freq * ratio;
      gn.gain.value       = gain;
      osc.connect(gn);
      gn.connect(env);
      osc.start(now);
      osc.stop(now + 2.3);
    });
}

/** Agenda uma nota para reprodução diferida (playback da partitura) */
function scheduleNoteAt(letter, octave, acc, t) {
  const ac = getAudioCtx();
  if (!ac) return;

  const freq = noteToFreq(letter, octave, acc);

  const env = ac.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.5,  t + 0.007);
  env.gain.exponentialRampToValueAtTime(0.25, t + 0.18);
  env.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(freq * 9, 9000), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(freq * 2, 200), t + 1.8);
  lp.Q.value = 0.6;
  env.connect(lp);
  lp.connect(ac.destination);

  [[1, 1.0, 'triangle'], [2, 0.32, 'sine'], [3, 0.13, 'sine'], [4.02, 0.05, 'sine']]
    .forEach(([ratio, gain, type]) => {
      const osc = ac.createOscillator();
      const gn  = ac.createGain();
      osc.type            = type;
      osc.frequency.value  = freq * ratio;
      gn.gain.value        = gain;
      osc.connect(gn);
      gn.connect(env);
      osc.start(t);
      osc.stop(t + 2.0);
    });
}
