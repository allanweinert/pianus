// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Estado global da aplicação
// ══════════════════════════════════════════════════════════════════════════════

// ── Partitura ─────────────────────────────────────────────────────────────────
let trebleScore = [];   // array de entries da clave de sol
let bassScore   = [];   // array de entries da clave de fá

// ── Entrada ───────────────────────────────────────────────────────────────────
let currentClef     = 'treble';  // clave ativa para inserção
let currentDuration = 'q';       // figura rítmica ativa: w h q 8 16 32 hd qd 8d
let timeSig         = { n: 4, d: 4 };
let entryId         = 0;         // contador para IDs únicos de entrada

// ── Seleção ───────────────────────────────────────────────────────────────────
let selectedEntry = null;        // { clef, idx } ou null

// ── Teclado virtual ───────────────────────────────────────────────────────────
let pianoScale     = 1.0;
let userZoomFactor = 1.0;
let labelZoom      = 1.0;
let pianoVisible   = true;
let pianoOctMin    = 2;          // oitava mais baixa (C2 por padrão)
let pianoOctMax    = 5;          // oitava mais alta  (C6 = tecla terminal)
let litKeys        = { treble: null, bass: null };

// ── Auto-scroll ───────────────────────────────────────────────────────────────
let autoScrollActive = false;
let autoScrollSpeed  = 50;       // px/s
let autoScrollRAF    = null;
let autoScrollPrev   = null;

// ── Reprodução ────────────────────────────────────────────────────────────────
let playback = { active: false, timeout: null, bpm: 72 };

// ── Reconhecimento de voz ─────────────────────────────────────────────────────
let isListening = false;
let recognition = null;

// ── Arquivo / localStorage ────────────────────────────────────────────────────
let currentSongId   = null;
let currentSongName = 'Nova partitura';
let _autoSaveTimer  = null;
let _lastSavedJSON  = '';
