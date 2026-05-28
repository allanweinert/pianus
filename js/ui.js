// ══════════════════════════════════════════════════════════════════════════════
// Pianus — UI: menus, modal, toast
// ══════════════════════════════════════════════════════════════════════════════

// ── Menus dropdown ────────────────────────────────────────────────────────────
function closeAllMenus() {
  document.querySelectorAll('.menu-item.open').forEach(m => m.classList.remove('open'));
}

function toggleMenu(id) {
  const item    = document.getElementById(id);
  const wasOpen = item.classList.contains('open');
  closeAllMenus();
  if (!wasOpen) item.classList.add('open');
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function showModal(html) {
  const box = document.getElementById('modal-box');
  const ov  = document.getElementById('modal-overlay');
  box.innerHTML = html;
  ov.classList.add('open');
  const inp = box.querySelector('input');
  if (inp) { inp.focus(); inp.select(); }
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

function handleOverlayClick(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
}

function showConfirm(msg, onYes, onNo) {
  showModal(`
    <div class="modal-title">⚠️ Confirmar</div>
    <p style="font-size:.85rem;color:var(--muted);margin-bottom:4px;">${msg}</p>
    <div class="modal-btn-row">
      <button class="modal-btn secondary" id="_mc_no">Cancelar</button>
      <button class="modal-btn danger"    id="_mc_yes">Confirmar</button>
    </div>
  `);
  document.getElementById('_mc_yes').onclick = () => { closeModal(); onYes && onYes(); };
  document.getElementById('_mc_no' ).onclick = () => { closeModal(); onNo  && onNo();  };
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let _toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('pianus-toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
