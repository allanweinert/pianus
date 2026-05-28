// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Renderização VexFlow (partitura)
// ══════════════════════════════════════════════════════════════════════════════

// ── Helpers de tempo ──────────────────────────────────────────────────────────

/** Retorna a duração de um compasso em semínimas (ex: 4/4→4, 3/4→3, 6/8→3) */
function measureQuarters() {
  return timeSig.n * 4 / timeSig.d;
}

/**
 * Converte um array de entries em compassos [{beats, entries[]}].
 * Auto-flow: fecha o compasso antes de uma nota que ultrapassaria o limite.
 */
function toMeasures(score) {
  const mq       = measureQuarters();
  const measures = [];
  let cur = { beats: 0, entries: [] };

  score.forEach(e => {
    const b = DURATION_BEATS[e.duration || 'q'] ?? 1;

    if (cur.entries.length > 0 && cur.beats + b > mq + 0.001) {
      measures.push(cur);
      cur = { beats: 0, entries: [] };
    }
    cur.entries.push(e);
    cur.beats += b;

    if (Math.abs(cur.beats % mq) < 0.001 && cur.beats > 0) {
      measures.push(cur);
      cur = { beats: 0, entries: [] };
    }
  });

  if (cur.entries.length) measures.push(cur);
  return measures;
}

// ── Renderização principal ────────────────────────────────────────────────────
function drawScore() {
  const container = document.getElementById('score-container');
  container.innerHTML = '';

  const VF       = Vex.Flow;
  const scrollEl = document.querySelector('.score-scroll');
  const SYSTEM_W = Math.max(560, (scrollEl?.clientWidth ?? 940) - 28);
  const mq       = measureQuarters();

  const tMeasures = toMeasures(trebleScore);
  const bMeasures = toMeasures(bassScore);

  const MEAS_PER_SYS  = 4;
  const MIN_SYSTEMS   = 4;
  const actualMeasures = Math.max(tMeasures.length, bMeasures.length);
  const totalMeasures  = Math.max(actualMeasures, MIN_SYSTEMS * MEAS_PER_SYS);
  const numSystems     = Math.ceil(totalMeasures / MEAS_PER_SYS);
  const measW          = Math.floor(SYSTEM_W / MEAS_PER_SYS);

  const renderer = new VF.Renderer(container, VF.Renderer.Backends.SVG);
  renderer.resize(SYSTEM_W + 50, numSystems * SYSTEM_H + 30);
  const ctx = renderer.getContext();
  ctx.setFont('Arial', 10, '');

  // Necessário para VexFlow renderizar cabeças de nota "abertas" (mínima/semibreve)
  if (typeof ctx.setBackgroundFillStyle === 'function') {
    ctx.setBackgroundFillStyle('#ffffff');
  } else {
    ctx.background_fill_style = '#ffffff';
  }

  const allTrebleVF = [], allBassVF   = [];
  const measTrebleVF = [], measBassVF = [];
  const SCT = VF.StaveConnector?.type ?? { BRACE: 3, SINGLE_LEFT: 1, SINGLE_RIGHT: 0 };

  for (let si = 0; si < numSystems; si++) {
    const isFirstSys = (si === 0);
    const sysY       = si * SYSTEM_H;
    const trebleY    = sysY + TREBLE_Y_BASE;
    const bassY      = sysY + BASS_Y_BASE;
    const sysTStaves = [], sysBStaves = [];

    // Fase 1: desenha os staves e conectores do sistema
    for (let m = 0; m < MEAS_PER_SYS; m++) {
      const firstInSys = (m === 0);
      const firstOfAll = (isFirstSys && firstInSys);
      const staveX     = 28 + m * measW;

      const tStave = new VF.Stave(staveX, trebleY, measW);
      if (firstInSys) tStave.addClef('treble');
      if (firstOfAll) tStave.addTimeSignature(`${timeSig.n}/${timeSig.d}`);
      tStave.setContext(ctx).draw();

      const bStave = new VF.Stave(staveX, bassY, measW);
      if (firstInSys) bStave.addClef('bass');
      if (firstOfAll) bStave.addTimeSignature(`${timeSig.n}/${timeSig.d}`);
      bStave.setContext(ctx).draw();

      if (firstInSys) {
        try {
          [SCT.BRACE, SCT.SINGLE_LEFT].forEach(t =>
            new VF.StaveConnector(tStave, bStave).setType(t).setContext(ctx).draw()
          );
        } catch (e) {}
      }
      try {
        new VF.StaveConnector(tStave, bStave).setType(SCT.SINGLE_RIGHT).setContext(ctx).draw();
      } catch (e) {}

      sysTStaves.push(tStave);
      sysBStaves.push(bStave);
    }

    // Fase 2: renderiza as notas de cada compasso
    for (let m = 0; m < MEAS_PER_SYS; m++) {
      const measGlobalIdx = si * MEAS_PER_SYS + m;
      const tStave        = sysTStaves[m];
      const bStave        = sysBStaves[m];

      let tAvailW = measW - 30, bAvailW = measW - 30;
      try { tAvailW = Math.max(40, tStave.getX() + tStave.getWidth() - tStave.getNoteStartX()); } catch (e) {}
      try { bAvailW = Math.max(40, bStave.getX() + bStave.getWidth() - bStave.getNoteStartX()); } catch (e) {}

      const tEntries = tMeasures[measGlobalIdx]?.entries ?? [];
      const bEntries = bMeasures[measGlobalIdx]?.entries ?? [];

      const tvf = renderVoice(ctx, tStave, tEntries, 'treble', tAvailW);
      const bvf = renderVoice(ctx, bStave, bEntries, 'bass',   bAvailW);

      measTrebleVF[measGlobalIdx] = tvf;
      measBassVF  [measGlobalIdx] = bvf;
      allTrebleVF.push(...tvf);
      allBassVF  .push(...bvf);
    }
  }

  // Fase 3: overlays e anotações SVG
  const svgEl = container.querySelector('svg');
  if (svgEl) {
    addNoteLabels   (svgEl, allTrebleVF, trebleScore);
    addNoteLabels   (svgEl, allBassVF,   bassScore);
    addAnnotationSVG(svgEl, allTrebleVF, trebleScore, 'treble');
    addAnnotationSVG(svgEl, allBassVF,   bassScore,   'bass');

    // Destaque da nota selecionada
    if (selectedEntry) {
      const vfArr = selectedEntry.clef === 'treble' ? allTrebleVF : allBassVF;
      const vfN   = vfArr[selectedEntry.idx];
      if (vfN) {
        try {
          const hx = vfN.getAbsoluteX();
          const hy = (vfN.getYs?.() ?? [])[0] ?? 0;
          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x',      hx - 11);
          rect.setAttribute('y',      hy - 10);
          rect.setAttribute('width',  22);
          rect.setAttribute('height', 20);
          rect.setAttribute('rx',     5);
          rect.setAttribute('fill',   'rgba(233,69,96,0.28)');
          rect.setAttribute('pointer-events', 'none');
          svgEl.insertBefore(rect, svgEl.firstChild);
        } catch (e) {}
      }
    }
  }

  placeOverlays(container, allTrebleVF, trebleScore, 'treble');
  placeOverlays(container, allBassVF,   bassScore,   'bass');
}

// ── renderVoice ───────────────────────────────────────────────────────────────
function renderVoice(ctx, stave, entries, clef, availW) {
  const VF   = Vex.Flow;
  const SOFT = VF.Voice?.Mode?.SOFT ?? 2;
  const mq   = measureQuarters();

  // Compasso vazio → pausa inteira centralizada
  if (entries.length === 0) {
    try {
      const wr = new VF.StaveNote({ clef, keys: [clef === 'treble' ? 'b/4' : 'd/3'], duration: 'wr' });
      try { wr.setStave(stave); } catch (ex) {}
      const voice = new VF.Voice({ num_beats: Math.max(mq, 4), beat_value: 4 });
      voice.setMode(SOFT);
      voice.addTickables([wr]);
      try {
        new VF.Formatter().joinVoices([voice]).format([voice], availW);
        voice.draw(ctx, stave);
      } catch (ex) {}
    } catch (ex) {}
    return [];
  }

  const tickables = [], vfNotes = [];
  let cumBeats = 0;

  entries.forEach(e => {
    let vfN;
    try {
      vfN = makeVFNote(VF, e, clef);
    } catch (ex) {
      try {
        vfN = new VF.StaveNote({
          clef, keys: [clef === 'treble' ? 'b/4' : 'd/3'],
          duration: e.type === 'rest' ? 'qr' : 'q'
        });
      } catch (e2) { return; }
    }
    try { vfN.setStave(stave); } catch (ex) {}
    tickables.push(vfN);
    vfNotes.push(vfN);
    cumBeats += DURATION_BEATS[e.duration || 'q'] ?? 1;
  });

  // Preenche compasso parcial com pausas visuais
  const remBeats = ((mq - cumBeats % mq) % mq);
  if (remBeats > 0.001 && cumBeats < mq) {
    const FILL = [
      { b: 4, d: 'wr' }, { b: 2, d: 'hr' }, { b: 1, d: 'qr' },
      { b: 0.5, d: '8r' }, { b: 0.25, d: '16r' }, { b: 0.125, d: '32r' }
    ];
    let left = Math.round(remBeats * 1000) / 1000;
    for (const { b, d } of FILL) {
      while (left >= b - 0.001) {
        try {
          const fr = new VF.StaveNote({ clef, keys: [clef === 'treble' ? 'b/4' : 'd/3'], duration: d });
          try { fr.setStave(stave); } catch (ex) {}
          tickables.push(fr);
          left = Math.round((left - b) * 1000) / 1000;
        } catch (ex) { break; }
      }
    }
    cumBeats += remBeats;
  }

  const voice = new VF.Voice({ num_beats: Math.round(cumBeats * 1000) / 1000, beat_value: 4 });
  voice.setMode(SOFT);
  voice.addTickables(tickables);
  try {
    new VF.Formatter().joinVoices([voice]).format([voice], availW);
    voice.draw(ctx, stave);
  } catch (e) { console.error('VexFlow:', e); }

  return vfNotes;
}

// ── makeVFNote ────────────────────────────────────────────────────────────────
function makeVFNote(VF, entry, clef) {
  const dur     = entry.duration || 'q';
  const isDot   = dur.endsWith('d');
  const baseDur = isDot ? dur.slice(0, -1) : dur;

  const attachDot = note => {
    try {
      if (typeof VF.Dot?.buildAndAttach === 'function') VF.Dot.buildAndAttach([note], { all: true });
    } catch (e) {}
  };

  if (entry.type === 'rest') {
    const rn = new VF.StaveNote({ clef, keys: [clef === 'treble' ? 'b/4' : 'd/3'], duration: baseDur + 'r' });
    if (isDot) attachDot(rn);
    return rn;
  }

  const { letter, octave, acc } = entry;
  const pitch = letter.toLowerCase() + (acc || '') + '/' + octave;
  const note  = new VF.StaveNote({ clef, keys: [pitch], duration: baseDur });
  if (isDot) attachDot(note);

  if (acc === '#') note.addModifier(new VF.Accidental('#'), 0);
  if (acc === 'b') note.addModifier(new VF.Accidental('b'), 0);

  if (entry.fingering) {
    try { note.addModifier(new VF.Fingering({ number: String(entry.fingering) }), 0); } catch (e) {}
  }
  if (entry.tremolo) {
    try { note.addModifier(new VF.Tremolo(3), 0); } catch (e) {}
  }
  if (entry.arpeggio) {
    try { note.addStroke(0, new VF.Stroke(VF.Stroke.Type.ROLL_UP)); } catch (e) {}
  }

  return note;
}

// ── Labels de nota no SVG ─────────────────────────────────────────────────────
function addNoteLabels(svgEl, vfNotes, entries) {
  vfNotes.forEach((vfN, i) => {
    if (entries[i].type === 'rest') return;
    let x, ys;
    try { x = vfN.getAbsoluteX(); ys = vfN.getYs?.() ?? []; } catch (e) { return; }

    const entry = entries[i];
    const accG  = entry.acc === '#' ? '♯' : entry.acc === 'b' ? '♭' : '';
    const noteY = ys[0] !== undefined ? ys[0] : 0;

    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x',            x);
    t.setAttribute('y',            Math.max(10, noteY - 13));
    t.setAttribute('text-anchor',  'middle');
    t.setAttribute('font-size',    '9');
    t.setAttribute('font-family',  'Segoe UI,Arial,sans-serif');
    t.setAttribute('font-weight',  '700');
    t.setAttribute('fill',         '#e94560');
    t.setAttribute('pointer-events', 'none');
    t.textContent = PT_DISPLAY[entry.letter] + accG;
    svgEl.appendChild(t);
  });
}

// ── Anotações SVG (pedais, oitavas, ligaduras, etc.) ─────────────────────────
function svgTxt(x, y, text, size, fill, style) {
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', x);
  t.setAttribute('y', y);
  t.setAttribute('text-anchor',  'middle');
  t.setAttribute('font-size',    size);
  t.setAttribute('font-family',  'Georgia,serif');
  t.setAttribute('fill',         fill);
  if (style) t.setAttribute('font-style', style);
  t.setAttribute('pointer-events', 'none');
  t.textContent = text;
  return t;
}

function addAnnotationSVG(svgEl, vfNotes, entries, clef) {
  vfNotes.forEach((vfN, i) => {
    const e = entries[i];
    if (!e) return;
    let x, ys;
    try { x = vfN.getAbsoluteX(); ys = vfN.getYs?.() ?? []; } catch (err) { return; }
    const ny = ys[0] ?? 0;

    // Indicações de mão
    if (e.hand) {
      const lbl = { md:'m.d.', ms:'m.s.', rh:'R.H.', lh:'L.H.' }[e.hand] ?? e.hand;
      svgEl.appendChild(svgTxt(x, Math.max(10, ny - 28), lbl, 8, '#5b8dd9', 'italic'));
    }

    // Sinais de oitava
    if (e.octaveSign) {
      const above = e.octaveSign !== '8vb';
      const oy    = above ? Math.max(10, ny - 38) : ny + 48;
      svgEl.appendChild(svgTxt(x, oy, e.octaveSign, 8, '#5b8dd9', 'italic'));
      if (i + 1 < vfNotes.length) {
        try {
          const nx2 = vfNotes[i + 1].getAbsoluteX();
          const ln  = document.createElementNS('http://www.w3.org/2000/svg', 'line');
          ln.setAttribute('x1', x + 10);  ln.setAttribute('y1', oy - 3);
          ln.setAttribute('x2', nx2 - 4); ln.setAttribute('y2', oy - 3);
          ln.setAttribute('stroke', '#5b8dd9'); ln.setAttribute('stroke-width', '1');
          ln.setAttribute('stroke-dasharray', '3,2'); ln.setAttribute('pointer-events', 'none');
          svgEl.appendChild(ln);
        } catch (er) {}
      }
    }

    // Pedais
    const pedLabels = {
      ped:'Ped.', 'ped-stop':'✤', 'una-corda':'una corda', 'tre-corde':'tre corde', sost:'Sost.'
    };
    if (e.pedal && pedLabels[e.pedal]) {
      svgEl.appendChild(svgTxt(x, ny + 52, pedLabels[e.pedal], 9, '#888', 'italic'));
    }

    // Ligadura (slur) — arco até a próxima nota
    if (e.slur && i + 1 < vfNotes.length) {
      try {
        const x2  = vfNotes[i + 1].getAbsoluteX();
        const ys2 = vfNotes[i + 1].getYs?.() ?? [];
        const ny2 = ys2[0] ?? ny;
        const ay1 = ny + 8, ay2 = ny2 + 8;
        const midX = (x + x2) / 2;
        const ctrlY = Math.max(ay1, ay2) + 22;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M${x},${ay1} C${x + 14},${ctrlY} ${x2 - 14},${ctrlY} ${x2},${ay2}`);
        path.setAttribute('stroke', '#333');
        path.setAttribute('stroke-width', '1.6');
        path.setAttribute('fill', 'none');
        path.setAttribute('pointer-events', 'none');
        svgEl.appendChild(path);
      } catch (er) {}
    }

    // Glissando — linha diagonal tracejada
    if (e.glissando && i + 1 < vfNotes.length) {
      try {
        const x2  = vfNotes[i + 1].getAbsoluteX();
        const ys2 = vfNotes[i + 1].getYs?.() ?? [];
        const ny2 = ys2[0] ?? ny;
        const ln  = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        ln.setAttribute('x1', x + 8);  ln.setAttribute('y1', ny + 5);
        ln.setAttribute('x2', x2 - 8); ln.setAttribute('y2', ny2 + 5);
        ln.setAttribute('stroke', '#888'); ln.setAttribute('stroke-width', '1.5');
        ln.setAttribute('stroke-dasharray', '4,2'); ln.setAttribute('pointer-events', 'none');
        svgEl.appendChild(ln);
        svgEl.appendChild(svgTxt((x + x2) / 2, (ny + ny2) / 2 - 1, 'gliss.', 7, '#888', 'italic'));
      } catch (er) {}
    }
  });
}

// ── Helpers de beat para reprodução sincronizada ──────────────────────────────
function getEntryBeat(score, idx) {
  let b = 0;
  for (let j = 0; j < idx; j++) b += DURATION_BEATS[score[j].duration || 'q'] ?? 1;
  return b;
}

function findNoteAtBeat(score, targetBeat) {
  let b = 0;
  for (let j = 0; j < score.length; j++) {
    const dur = DURATION_BEATS[score[j].duration || 'q'] ?? 1;
    if (Math.abs(b - targetBeat) < 0.001) return { idx: j, entry: score[j] };
    b += dur;
    if (b > targetBeat + 0.001) break;
  }
  return null;
}

function playEntryKey(entry, clef) {
  if (entry.type !== 'note') return;
  const { letter, octave, acc } = entry;
  playNote(letter, octave, acc);
  const keyId = acc === 'b'
    ? (FLAT_ENH[letter] ? FLAT_ENH[letter] + octave : null)
    : (letter + (acc === '#' ? 's' : '') + octave);
  if (keyId) lightKey(keyId, clef);
}

// ── Overlays clicáveis sobre as notas ────────────────────────────────────────
function placeOverlays(container, vfNotes, entries, clef) {
  const otherClef  = clef === 'treble' ? 'bass' : 'treble';
  const otherScore = clef === 'treble' ? bassScore : trebleScore;

  vfNotes.forEach((vfN, i) => {
    let x, ys;
    try { x = vfN.getAbsoluteX(); ys = vfN.getYs?.() ?? []; } catch (e) { return; }

    const entry = entries[i];
    const noteY = ys[0] !== undefined ? ys[0] : 100;
    const ovW = 26, ovH = 24;

    const ov = document.createElement('div');
    ov.className  = 'note-overlay';
    ov.style.cssText = `left:${x - ovW / 2}px;top:${noteY - ovH / 2}px;width:${ovW}px;height:${ovH}px;`;
    ov.title = entry.type === 'note'
      ? `${PT_DISPLAY[entry.letter]}${entry.acc === '#' ? '♯' : entry.acc === 'b' ? '♭' : ''} ${entry.octave} — clique para ouvir`
      : 'Pausa';

    ov.addEventListener('click', evt => {
      evt.stopPropagation();
      playEntryKey(entry, clef);

      // Toca nota correspondente na outra clave
      const thisBeat = getEntryBeat(entries, i);
      const match    = findNoteAtBeat(otherScore, thisBeat);
      if (match) playEntryKey(match.entry, otherClef);

      // Toggle seleção
      if (selectedEntry && selectedEntry.clef === clef && selectedEntry.idx === i) {
        clearSelection();
      } else {
        selectNote(clef, i, entry);
      }
    });

    // Botão direito → excluir nota diretamente
    ov.addEventListener('contextmenu', evt => {
      evt.preventDefault();
      evt.stopPropagation();
      const arr = clef === 'treble' ? trebleScore : bassScore;
      arr.splice(i, 1);
      if (selectedEntry && selectedEntry.clef === clef && selectedEntry.idx === i) {
        selectedEntry = null;
        document.getElementById('sel-bar').style.display = 'none';
      }
      drawScore();
    });

    container.appendChild(ov);
  });
}
