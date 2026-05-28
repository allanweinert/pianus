// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Teclado virtual
// ══════════════════════════════════════════════════════════════════════════════

// ── Visibilidade e zoom ───────────────────────────────────────────────────────
function togglePiano() {
  pianoVisible = !pianoVisible;
  const wrap = document.getElementById('piano-wrap-div');
  const zl   = document.getElementById('zoom-labels-float');
  const zp   = document.getElementById('zoom-piano-float');
  const btn  = document.getElementById('piano-toggle-btn');
  if (wrap) wrap.style.display = pianoVisible ? '' : 'none';
  if (zl)   zl.style.display   = pianoVisible ? '' : 'none';
  if (zp)   zp.style.display   = pianoVisible ? '' : 'none';
  if (btn)  btn.textContent    = pianoVisible ? '▼ Esconder teclado' : '▲ Mostrar teclado';
  _adjustMainPadding();
}

function fitPiano() {
  if (!pianoVisible) return;
  const wrap = document.querySelector('.piano-wrap');
  if (!wrap) return;
  const numWhiteKeys = (pianoOctMax - pianoOctMin + 1) * 7 + 1;
  const naturalW     = numWhiteKeys * WW;
  const availW       = wrap.clientWidth || window.innerWidth;
  const autoScale    = availW / naturalW;
  pianoScale = Math.max(0.4, Math.min(3.0, autoScale * userZoomFactor));
  buildPiano();
}

function zoomPiano(delta) {
  userZoomFactor = Math.max(0.3, Math.min(3.0, Math.round((userZoomFactor + delta) * 10) / 10));
  fitPiano();
}

function zoomLabels(delta) {
  labelZoom = Math.max(0.3, Math.min(4.0, Math.round((labelZoom + delta) * 10) / 10));
  document.documentElement.style.setProperty('--lz', labelZoom);
}

// ── Expandir / encolher extensão do teclado ───────────────────────────────────
function expandPianoUp()   { if (pianoOctMax < 8)              { pianoOctMax++; fitPiano(); } }
function expandPianoDown() { if (pianoOctMin > 0)              { pianoOctMin--; fitPiano(); } }
function shrinkPianoUp()   { if (pianoOctMax > pianoOctMin + 1){ pianoOctMax--; fitPiano(); } }
function shrinkPianoDown() { if (pianoOctMin < pianoOctMax - 1){ pianoOctMin++; fitPiano(); } }

// ── Construção do teclado ─────────────────────────────────────────────────────
function buildPiano() {
  const el = document.getElementById('piano');
  el.innerHTML = '';

  const s  = pianoScale;
  const ww = Math.round(WW * s), wh = Math.round(WH * s);
  const bw = Math.round(BW * s), bh = Math.round(BH * s);
  let wc = 0;
  const whites = [], blacks = [];

  for (let oct = pianoOctMin; oct <= pianoOctMax; oct++) {
    const base = wc;
    OCT_W.forEach(({ n, wi }) => whites.push({ id: n + oct, n, oct, left: (base + wi) * ww }));
    OCT_B.forEach(({ n, lw }) => blacks.push({ id: n + oct, n, oct, left: (base + lw + 1) * ww - Math.round(bw / 2) }));
    wc += 7;
  }

  // Tecla C terminal (uma oitava acima do limite superior)
  const termOct = pianoOctMax + 1;
  whites.push({ id: 'C' + termOct, n: 'C', oct: termOct, left: wc * ww });
  wc++;

  el.style.width  = wc * ww + 'px';
  el.style.height = wh + 'px';

  whites.forEach(k => {
    const d  = document.createElement('div');
    d.id     = k.id;
    d.className = 'key white';
    d.style.cssText = `left:${k.left}px;width:${ww - 1}px;height:${wh}px`;
    const lb = document.createElement('span');
    lb.className = 'key-label';
    if (k.n === 'C') lb.classList.add('do-label');
    lb.textContent = k.n === 'C' ? 'Dó' + k.oct : WHITE_LABEL[k.n];
    d.appendChild(lb);
    d.addEventListener('click', () => onKeyClick(k.n, k.oct, k.id));
    el.appendChild(d);
  });

  blacks.forEach(k => {
    const d  = document.createElement('div');
    d.id     = k.id;
    d.className = 'key black';
    d.style.cssText = `left:${k.left}px;width:${bw}px;height:${bh}px`;
    const lb = document.createElement('span');
    lb.className = 'key-label';
    lb.textContent = BLACK_LABEL[k.n] ?? '';
    d.appendChild(lb);
    d.addEventListener('click', () => onKeyClick(k.n, k.oct, k.id));
    el.appendChild(d);
  });

  _adjustMainPadding();
}

// ── Clique numa tecla ─────────────────────────────────────────────────────────
function onKeyClick(keyName, oct, keyId) {
  const isSharp = keyName.length > 1;
  const letter  = keyName[0];
  const acc     = isSharp ? '#' : null;

  getAudioCtx();
  lightKey(keyId, currentClef);
  playNote(letter, oct, acc);

  (currentClef === 'treble' ? trebleScore : bassScore).push(
    { id: ++entryId, type: 'note', letter, octave: oct, acc, duration: currentDuration }
  );
  clearSelection();
  drawScore();
  autoSave();
}

// ── Iluminação de tecla ───────────────────────────────────────────────────────
function lightKey(id, clef) {
  const cls  = clef === 'bass' ? 'lit-bass' : 'lit-treble';
  const prev = litKeys[clef];
  if (prev) {
    const p = document.getElementById(prev);
    if (p) p.classList.remove('lit-treble', 'lit-bass');
  }
  const el = document.getElementById(id);
  if (el) {
    el.classList.add(cls);
    litKeys[clef] = id;
    el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function clearLit() {
  ['treble', 'bass'].forEach(c => {
    const prev = litKeys[c];
    if (prev) {
      const p = document.getElementById(prev);
      if (p) p.classList.remove('lit-treble', 'lit-bass');
      litKeys[c] = null;
    }
  });
}

// ── Auto-scroll da partitura ──────────────────────────────────────────────────
function startAutoScroll() {
  if (autoScrollActive) return;
  autoScrollActive = true;
  autoScrollPrev   = performance.now();
  updateAutoScrollBtn();

  function tick(now) {
    if (!autoScrollActive) { autoScrollRAF = null; return; }
    const dt = (now - autoScrollPrev) / 1000;
    autoScrollPrev = now;
    const ss = document.querySelector('.score-scroll');
    if (ss) ss.scrollTop += autoScrollSpeed * dt;
    autoScrollRAF = requestAnimationFrame(tick);
  }
  autoScrollRAF = requestAnimationFrame(tick);
}

function stopAutoScroll() {
  autoScrollActive = false;
  if (autoScrollRAF) { cancelAnimationFrame(autoScrollRAF); autoScrollRAF = null; }
  updateAutoScrollBtn();
}

function toggleAutoScroll() {
  autoScrollActive ? stopAutoScroll() : startAutoScroll();
}

function updateAutoScrollBtn() {
  const btn = document.getElementById('autoscroll-btn');
  if (!btn) return;
  btn.textContent = autoScrollActive ? '⏹ Parar' : '⏩ Rolar';
  btn.classList.toggle('active', autoScrollActive);
}

// ── Utilitário interno ────────────────────────────────────────────────────────
function _adjustMainPadding() {
  requestAnimationFrame(() => {
    const footer = document.querySelector('.piano-footer');
    const mainEl = document.querySelector('main');
    if (footer && mainEl) mainEl.style.paddingBottom = (footer.offsetHeight + 10) + 'px';
  });
}
