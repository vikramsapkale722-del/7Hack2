/**
 * StudyGenius AI — Toast Notification Component
 */

import { escapeHtml, refreshIcons } from '../state.js';

const ICON_MAP = {
  success: 'check-circle-2',
  info: 'info',
  warning: 'alert-triangle',
  error: 'x-circle'
};

export function showToast({ title, message = '', type = 'info', duration = 3500 }) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');

  const iconName = ICON_MAP[type] || 'info';
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="icon" aria-hidden="true" style="margin-top: 2px;"></i>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
    </div>
    <button type="button" class="btn-icon-sm btn-ghost" aria-label="Dismiss notification">
      <i data-lucide="x" class="icon-sm" aria-hidden="true"></i>
    </button>
  `;

  const closeBtn = toast.querySelector('button');
  const removeToast = () => {
    if (!toast.parentNode) return;
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(12px)';
    toast.style.transition = 'opacity 150ms ease, transform 150ms ease';
    setTimeout(() => toast.remove(), 160);
  };

  closeBtn.addEventListener('click', removeToast);
  root.appendChild(toast);
  refreshIcons();

  if (duration > 0) {
    setTimeout(removeToast, duration);
  }
}

