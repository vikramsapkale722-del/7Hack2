/**
 * StudyGenius AI — Accessible Modal Component
 * Supports Esc to close, backdrop click, focus trapping, and focus restoration.
 */

import { escapeHtml, refreshIcons } from '../state.js';

let activeCleanup = null;

export function closeModal() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
}

export function openModal({
  title,
  bodyHtml,
  footerHtml = '',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'btn-primary',
  onConfirm = null,
  onMount = null
}) {
  closeModal();

  const root = document.getElementById('modal-root');
  if (!root) return;

  const previousFocus = document.activeElement;
  const titleId = 'modal-title-' + Date.now();

  const defaultFooter =
    footerHtml ||
    `
      <button type="button" class="btn btn-secondary" data-modal-close>${escapeHtml(cancelText)}</button>
      ${
        onConfirm
          ? `<button type="button" class="btn ${confirmVariant}" data-modal-confirm>${escapeHtml(confirmText)}</button>`
          : ''
      }
    `;

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
        <div class="modal-header">
          <h2 class="modal-title" id="${titleId}">${escapeHtml(title)}</h2>
          <button type="button" class="btn btn-ghost btn-icon-sm" data-modal-close aria-label="Close dialog">
            <i data-lucide="x" class="icon" aria-hidden="true"></i>
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-footer">${defaultFooter}</div>
      </div>
    </div>
  `;

  refreshIcons();

  const backdrop = root.querySelector('[data-modal-backdrop]');
  const dialog = root.querySelector('.modal');

  const getFocusable = () =>
    Array.from(
      dialog.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusable();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const cleanup = () => {
    document.removeEventListener('keydown', handleKeyDown);
    root.innerHTML = '';
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
  };

  activeCleanup = cleanup;
  document.addEventListener('keydown', handleKeyDown);

  root.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  const confirmBtn = root.querySelector('[data-modal-confirm]');
  if (confirmBtn && onConfirm) {
    confirmBtn.addEventListener('click', () => {
      const keepOpen = onConfirm(dialog) === false;
      if (!keepOpen) closeModal();
    });
  }

  if (typeof onMount === 'function') {
    onMount(dialog, closeModal);
  }

  const focusables = getFocusable();
  if (focusables.length > 0) {
    focusables[0].focus();
  }
}

