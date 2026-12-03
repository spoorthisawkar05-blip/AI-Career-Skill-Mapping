/* Accessible Modal Controller */

export function openModal({ title, bodyHtml, onMount }) {
  const root = document.getElementById('modalRoot');
  if (!root) return;

  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:16px">
          <h3 id="modalTitle">${title}</h3>
          <button type="button" class="icon-btn" id="closeModalBtn" aria-label="Close modal">✕</button>
        </div>
        <div id="modalBody">${bodyHtml}</div>
      </div>
    </div>
  `;

  const close = () => {
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };

  document.addEventListener('keydown', onKey);
  root.querySelector('#closeModalBtn')?.addEventListener('click', close);
  root.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) close();
  });

  const bodyEl = root.querySelector('#modalBody');
  onMount?.(bodyEl, close);
  root.querySelector('#closeModalBtn')?.focus();
}
