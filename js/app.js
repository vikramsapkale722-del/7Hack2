/**
 * StudyGenius AI — Application Entry & Hash Router
 */

import { state, applyTheme, refreshIcons } from './state.js';
import { renderSidebar, bindSidebarEvents } from './components/sidebar.js';
import { renderHeader, bindHeaderEvents } from './components/header.js';
import { closeModal } from './components/modal.js';

import { renderLandingPage, bindLandingEvents } from './pages/landing.js';
import { renderDashboardPage, bindDashboardEvents } from './pages/dashboard.js';
import { renderUploadPage, bindUploadEvents } from './pages/upload.js';
import { renderNotesPage, bindNotesEvents } from './pages/notes.js';
import { renderFlashcardsPage, bindFlashcardsEvents } from './pages/flashcards.js';
import { renderQuizPage, bindQuizEvents } from './pages/quiz.js';
import { renderChatPage, bindChatEvents } from './pages/chat.js';
import { renderPlannerPage, bindPlannerEvents } from './pages/planner.js';
import { renderLibraryPage, bindLibraryEvents } from './pages/library.js';
import { renderSettingsPage, bindSettingsEvents } from './pages/settings.js';
import { renderNotFoundPage } from './pages/notfound.js';

let activePageCleanup = null;

function parseHash() {
  const raw = window.location.hash || '#/';
  const [pathPart, queryPart] = raw.split('?');
  const normalized = pathPart === '#/' || pathPart === '#' || pathPart === '' ? '#/landing' : pathPart;
  return {
    route: normalized,
    rawHash: raw,
    query: new URLSearchParams(queryPart || '')
  };
}

export function navigate(hashRoute) {
  if (window.location.hash === hashRoute) {
    renderRoute();
  } else {
    window.location.hash = hashRoute;
  }
}

const ROUTES = {
  '#/landing': {
    title: 'StudyGenius AI — Learn Smarter. Understand Faster. Remember Longer.',
    shell: false,
    render: () => renderLandingPage(),
    bind: (el) => bindLandingEvents(el)
  },
  '#/dashboard': {
    title: 'Dashboard — StudyGenius AI',
    shell: true,
    render: () => renderDashboardPage(),
    bind: (el) => bindDashboardEvents(el, navigate)
  },
  '#/upload': {
    title: 'Create / Upload — StudyGenius AI',
    shell: true,
    render: (q) => renderUploadPage(q),
    bind: (el, rerender) => bindUploadEvents(el, navigate, rerender)
  },
  '#/notes': {
    title: 'AI Notes — StudyGenius AI',
    shell: true,
    render: () => renderNotesPage(),
    bind: (el, rerender) => bindNotesEvents(el, rerender)
  },
  '#/flashcards': {
    title: 'Flashcards — StudyGenius AI',
    shell: true,
    render: () => renderFlashcardsPage(),
    bind: (el, rerender) => bindFlashcardsEvents(el, rerender)
  },
  '#/quiz': {
    title: 'MCQ Quiz — StudyGenius AI',
    shell: true,
    render: () => renderQuizPage(),
    bind: (el, rerender) => bindQuizEvents(el, rerender)
  },
  '#/chat': {
    title: 'AI Study Chat — StudyGenius AI',
    shell: true,
    render: () => renderChatPage(),
    bind: (el, rerender) => bindChatEvents(el, rerender)
  },
  '#/planner': {
    title: 'Study Planner — StudyGenius AI',
    shell: true,
    render: () => renderPlannerPage(),
    bind: (el, rerender) => bindPlannerEvents(el, rerender)
  },
  '#/library': {
    title: 'Library — StudyGenius AI',
    shell: true,
    render: () => renderLibraryPage(),
    bind: (el, rerender) => bindLibraryEvents(el, navigate, rerender)
  },
  '#/settings': {
    title: 'Profile & Settings — StudyGenius AI',
    shell: true,
    render: () => renderSettingsPage(),
    bind: (el, rerender) => bindSettingsEvents(el, rerender)
  }
};

function renderRoute(preserveScroll = false) {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  if (typeof activePageCleanup === 'function') {
    activePageCleanup();
    activePageCleanup = null;
  }
  closeModal();

  const { route, rawHash, query } = parseHash();
  const routeDef = ROUTES[route];
  const scrollY = preserveScroll ? window.scrollY : 0;

  if (!routeDef) {
    document.title = 'Page Not Found — StudyGenius AI';
    appRoot.innerHTML = `
      <div class="app-shell ${state.sidebarCollapsed ? 'sidebar-collapsed' : ''}">
        ${renderSidebar('')}
        <div class="drawer-backdrop" data-action="close-mobile-drawer"></div>
        <div class="main-wrapper">
          ${renderHeader()}
          <main id="main-content" class="main-content">
            ${renderNotFoundPage(rawHash)}
          </main>
        </div>
      </div>
    `;
    const shell = appRoot.querySelector('.app-shell');
    bindSidebarEvents(shell);
    bindHeaderEvents(shell, navigate);
    refreshIcons();
    window.scrollTo(0, 0);
    return;
  }

  document.title = routeDef.title;

  const rerenderCurrent = () => renderRoute(true);

  if (!routeDef.shell) {
    appRoot.innerHTML = routeDef.render(query);
    if (routeDef.bind) {
      activePageCleanup = routeDef.bind(appRoot, rerenderCurrent) || null;
    }
  } else {
    appRoot.innerHTML = `
      <div class="app-shell ${state.sidebarCollapsed ? 'sidebar-collapsed' : ''} ${
      state.mobileSidebarOpen ? 'sidebar-mobile-open' : ''
    }">
        ${renderSidebar(route)}
        <div class="drawer-backdrop" data-action="close-mobile-drawer"></div>
        <div class="main-wrapper">
          ${renderHeader()}
          <main id="main-content" class="main-content">
            ${routeDef.render(query)}
          </main>
        </div>
      </div>
    `;
    const shell = appRoot.querySelector('.app-shell');
    const mainEl = appRoot.querySelector('#main-content');
    bindSidebarEvents(shell);
    bindHeaderEvents(shell, navigate);
    if (routeDef.bind) {
      activePageCleanup = routeDef.bind(mainEl, rerenderCurrent) || null;
    }
  }

  refreshIcons();

  if (!preserveScroll) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, scrollY);
  }
}

// Listen for system color-scheme changes when themePref === 'system'
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
  mediaQuery.addEventListener('change', () => {
    if (state.themePref === 'system') {
      applyTheme('system');
      renderRoute(true);
    }
  });
}

window.addEventListener('hashchange', () => {
  state.mobileSidebarOpen = false;
  renderRoute(false);
});

function initApp() {
  applyTheme(state.themePref);
  renderRoute(false);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

