// ══════════════════════════════════════════════════════════════════════════════
// Pianus — Constantes (imutáveis em runtime)
// ══════════════════════════════════════════════════════════════════════════════

// ── Duração em semínimas ──────────────────────────────────────────────────────
const DURATION_BEATS = {
  w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125,
  hd: 3, qd: 1.5, '8d': 0.75
};

const DURATION_LABEL = {
  w:  '𝅜 Semibreve',       h:  '𝅗𝅥 Mínima',         q:  '♩ Semínima',
  '8':'♪ Colcheia',        '16':'♬ Semicolcheia',    '32':'♫ Fusa',
  hd: '𝅗𝅥. Mínima pont.',  qd: '♩. Semínima pont.', '8d':'♪. Colcheia pont.'
};

// ── Dicionários de voz (pt-BR) ────────────────────────────────────────────────
const PT_NOTE = {
  'do':'C', 'dó':'C', 're':'D', 'ré':'D', 'mi':'E',
  'fa':'F', 'fá':'F', 'sol':'G', 'la':'A', 'lá':'A', 'si':'B'
};
const PT_OCT = {
  'um':1, 'uma':1, 'dois':2, 'duas':2,
  'tres':3, 'três':3, 'quatro':4, 'cinco':5, 'seis':6
};
const PT_DISPLAY = { C:'Dó', D:'Ré', E:'Mi', F:'Fá', G:'Sol', A:'Lá', B:'Si' };

// Enarmônicos para teclas pretas (bemol → nome da tecla física)
const FLAT_ENH = { D:'Cs', E:'Ds', G:'Fs', A:'Gs', B:'As' };

// ── Reconhecimento de voz: repetições ────────────────────────────────────────
const REPEAT_WORDS = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6, sete:7, oito:8 };
const REPEAT_RE    = /\b(uma?|dois|duas|tres|quatro|cinco|seis|sete|oito)\s+vez(?:es)?\b/;

// ── Teclado de piano ──────────────────────────────────────────────────────────
const WW = 34, WH = 160, BW = 19, BH = 98;

const OCT_W = [
  { n:'C', wi:0 }, { n:'D', wi:1 }, { n:'E', wi:2 },
  { n:'F', wi:3 }, { n:'G', wi:4 }, { n:'A', wi:5 }, { n:'B', wi:6 }
];
const OCT_B = [
  { n:'Cs', lw:0 }, { n:'Ds', lw:1 },
  { n:'Fs', lw:3 }, { n:'Gs', lw:4 }, { n:'As', lw:5 }
];
const WHITE_LABEL = { C:'Dó', D:'Ré', E:'Mi', F:'Fá', G:'Sol', A:'Lá', B:'Si' };
const BLACK_LABEL = { Cs:'Dó', Ds:'Ré', Fs:'Fá', Gs:'Sol', As:'Lá' };

// ── VexFlow: posicionamento de sistemas ───────────────────────────────────────
const TREBLE_Y_BASE = 38;
const BASS_Y_BASE   = 155;
const SYSTEM_H      = 280;

// ── localStorage ─────────────────────────────────────────────────────────────
const LS_KEY = 'pianus_songs';
