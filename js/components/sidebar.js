/**
 * StudyGenius AI — Collapsible App Sidebar Component
 */

import { state, setSidebarCollapsed } from '../state.js';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { route: '#/dashboard', icon: 'layout-dashboard', label: 'Dashboard' },
      { route: '#/upload', icon: 'plus-circle', label: 'Create / Upload' },
      { route: '#/library', icon: 'folder-kanban', label: 'Library' },
      { route: '#/planner', icon: 'calendar-check', label: 'Study Planner' }
    ]
  },
  {
    label: 'Study Studio',
    items: [
      { route: '#/notes', icon: 'file-text', label: 'AI Notes' },
      { route: '#/flashcards', icon: 'layers', label: 'Flashcards' },
      { route: '#/quiz', icon: 'help-circle', label: 'MCQ Quiz' },
      { route: '#/chat', icon: 'message-square-text', label: 'AI Study Chat' }
    ]
  },
  {
    label: 'Account',
    items: [
      { route: '#/settings', icon: 'settings', label: 'Profile & Settings' },
      { route: '#/landing', icon: 'home', label: 'Landing Page' }
    ]
  }
];

export function renderSidebar(currentRoute) {
  const navHtml = NAV_GROUPS.map(
    (group) => `
      <div class="sidebar-section-label">${group.label}</div>
      ${group.items
        .map((item) => {
          const isActive = currentRoute === item.route;
          return `
            <a
              href="${item.route}"
              class="nav-item ${isActive ? 'active' : ''}"
              title="${item.label}"
              ${isActive ? 'aria-current="page"' : ''}
            >
              <i data-lucide="${item.icon}" class="icon" aria-hidden="true"></i>
              <span class="nav-label">${item.label}</span>
            </a>
          `;
        })
        .join('')}
    `
  ).join('');

  return `
    <aside class="sidebar" aria-label="Primary navigation">
      <div class="sidebar-brand">
        <a href="#/dashboard" class="brand-link">
          <img src="assets/logo.svg" alt="" class="brand-logo" />
          <span class="brand-text">StudyGenius AI</span>
        </a>
        <button
          type="button"
          class="btn btn-ghost btn-icon-sm sidebar-collapse-btn"
          data-action="toggle-sidebar-collapse"
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
        >
          <i data-lucide="panel-left-close" class="icon" aria-hidden="true"></i>
        </button>
      </div>

      <nav class="sidebar-nav">
        ${navHtml}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-demo-pill" title="Frontend Demo Mode">
          <i data-lucide="flask-conical" class="icon-sm" style="color: var(--color-warning);" aria-hidden="true"></i>
          <span class="sidebar-demo-text">Demo Mode • Local UI</span>
        </div>
      </div>
    </aside>
  `;
}

export function bindSidebarEvents(shellEl) {
  const collapseBtn = shellEl.querySelector('[data-action="toggle-sidebar-collapse"]');
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      const next = !state.sidebarCollapsed;
      setSidebarCollapsed(next);
      shellEl.classList.toggle('sidebar-collapsed', next);
    });
  }

  const backdrop = shellEl.querySelector('[data-action="close-mobile-drawer"]');
  if (backdrop) {
    backdrop.addEventListener('click', () => {
      state.mobileSidebarOpen = false;
      shellEl.classList.remove('sidebar-mobile-open');
    });
  }

  shellEl.querySelectorAll('.sidebar .nav-item').forEach((link) => {
    link.addEventListener('click', () => {
      if (state.mobileSidebarOpen) {
        state.mobileSidebarOpen = false;
        shellEl.classList.remove('sidebar-mobile-open');
      }
    });
  });
}

