/**
 * StudyGenius AI — Polished 404 / Unknown Route Fallback
 */

import { escapeHtml } from '../state.js';

export function renderNotFoundPage(unknownHash) {
  return `
    <div style="min-height: 70vh; display: flex; align-items: center; justify-content: center; padding: var(--space-5);">
      <div class="empty-state" style="max-width: 520px; width: 100%;">
        <div class="empty-state-icon">
          <i data-lucide="compass" class="icon-xl" aria-hidden="true"></i>
        </div>
        <span class="badge badge-purple" style="margin-bottom: var(--space-2);">404 • Route Not Found</span>
        <h1 style="font-size: var(--text-2xl); margin-bottom: var(--space-2);">We couldn’t find that study page</h1>
        <p>
          The requested path <code>${escapeHtml(unknownHash)}</code> does not exist in StudyGenius AI.
          Jump back to your Dashboard or explore the Study Library.
        </p>
        <div style="display: flex; gap: var(--space-3); flex-wrap: wrap; justify-content: center;">
          <a href="#/dashboard" class="btn btn-primary">Go to Dashboard</a>
          <a href="#/library" class="btn btn-secondary">Browse Library</a>
          <a href="#/landing" class="btn btn-ghost">Landing Page</a>
        </div>
      </div>
    </div>
  `;
}

