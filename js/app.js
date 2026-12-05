/**
 * StudyGenius AI — Application Entry & Hash Router
 */

import {
  state,
  applyTheme,
  clearCloudSessionState,
  saveGeneratedMaterialLocal,
  setActiveMaterial,
  setBackendOffline,
  escapeHtml,
  refreshIcons
} from './state.js';
import { checkHealth } from './api.js';
import { isSupabaseConfigured } from './supabaseConfig.js';
import { initAuth } from './auth.js';
import {
  fetchUserMaterials,
  fetchPlannerTasksCloud,
  insertMaterialToCloud
} from './db.js';
import { renderSidebar, bindSidebarEvents } from './components/sidebar.js';
import { renderHeader, bindHeaderEvents } from './components/header.js';
import { openModal, closeModal } from './components/modal.js';
import { showToast } from './components/toast.js';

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

function renderFatalLoadError() {
  const appRoot = document.getElementById('app');
  if (!appRoot || appRoot.innerHTML.trim()) return;
  appRoot.innerHTML = `
    <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px;">
      <div class="card card-padding" style="max-width: 440px; width: 100%; text-align: center; border: 1px solid var(--color-border, #334155); border-radius: 12px; padding: 24px;">
        <h1 style="font-size: 1.25rem; margin-bottom: 8px;">Something failed to load, please refresh</h1>
        <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: 16px;">
          An unexpected startup error occurred. Refresh the page to continue in Guest Mode.
        </p>
        <button type="button" class="btn btn-primary" onclick="window.location.reload()">Refresh</button>
      </div>
    </div>
  `;
}

window.addEventListener('error', (event) => {
  console.error('StudyGenius runtime error:', event?.error || event?.message || event);
  renderFatalLoadError();
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('StudyGenius unhandled rejection:', event?.reason || event);
  renderFatalLoadError();
});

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
    bindHeaderEvents(shell, navigate, rerenderCurrent);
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

let promptedUnsavedId = null;

async function syncCloudForUser(offerUnsavedPrompt = false) {
  if (!state.user) return;
  state.cloudMaterialsLoading = true;
  renderRoute(true);

  try {
    const [materials, tasks] = await Promise.all([
      fetchUserMaterials(),
      fetchPlannerTasksCloud()
    ]);
    state.cloudMaterials = materials;
    state.cloudMaterialsLoaded = true;
    state.cloudPlannerTasks = tasks;
    state.cloudPlannerLoaded = true;
  } catch (err) {
    showToast({
      title: 'Could not load cloud library',
      message: err?.message || 'Showing local materials for now.',
      type: 'warning',
      duration: 4000
    });
  } finally {
    state.cloudMaterialsLoading = false;
    renderRoute(true);
  }

  // Offer to save guest's unsaved generated material when they log in
  const unsaved = state.generatedMaterial;
  if (
    offerUnsavedPrompt &&
    unsaved &&
    !unsaved.isSavedCloud &&
    promptedUnsavedId !== unsaved.id
  ) {
    promptedUnsavedId = unsaved.id;
    openModal({
      title: 'Save this material to your library?',
      bodyHtml: `<p class="text-secondary">You generated <strong>${escapeHtml(
        unsaved.title
      )}</strong> while browsing as a guest. Would you like to save it to your account library?</p>`,
      confirmText: 'Save to Library',
      cancelText: 'Keep Local Only',
      onConfirm: async () => {
        try {
          const savedCloud = await insertMaterialToCloud(unsaved);
          state.cloudMaterials = [savedCloud, ...state.cloudMaterials];
          saveGeneratedMaterialLocal(savedCloud);
          setActiveMaterial(savedCloud.id);
          showToast({ title: 'Saved to your library', type: 'success' });
          renderRoute(true);
        } catch (err) {
          showToast({
            title: 'Save failed',
            message: err?.message || 'Kept your local copy in browser storage.',
            type: 'error'
          });
        }
      }
    });
  }
}

async function initApp() {
  try {
    state.supabaseConfigured = isSupabaseConfigured();
    applyTheme(state.themePref);
    renderRoute(false);
    window.__SG_BOOTED__ = true;

    // Non-blocking backend reachability check so offline banner works on production too
    checkHealth()
      .then(() => {
        if (state.backendOffline) {
          setBackendOffline(false);
          if (!document.getElementById('modal-root')?.children.length) {
            renderRoute(true);
          }
        }
      })
      .catch(() => {
        if (!state.backendOffline) {
          setBackendOffline(true);
          if (!document.getElementById('modal-root')?.children.length) {
            renderRoute(true);
          }
        }
      });

    const user = await initAuth(async (event, nextUser, prevUserId) => {
      if (nextUser && nextUser.id !== prevUserId) {
        await syncCloudForUser(event === 'SIGNED_IN');
      } else if (!nextUser) {
        clearCloudSessionState();
        renderRoute(true);
      }
    });

    if (user) {
      await syncCloudForUser(false);
    } else if (state.supabaseOffline && !document.getElementById('modal-root')?.children.length) {
      renderRoute(true);
    }
  } catch (err) {
    console.error('StudyGenius startup failed:', err);
    renderFatalLoadError();
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

