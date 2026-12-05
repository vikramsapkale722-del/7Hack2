/**
 * StudyGenius AI — Top App Header (Search, Notifications, Theme Toggle, Profile)
 */

import {
  state,
  getAllMaterials,
  resolveTheme,
  toggleThemeQuick,
  setActiveMaterial,
  saveNotifications,
  escapeHtml,
  getInitials,
  refreshIcons
} from '../state.js';
import { isSupabaseConfigured } from '../supabaseConfig.js';
import { openAuthModal, signOut } from '../auth.js';
import { ensureFullMaterialLoaded, loadCloudMaterialProgress } from '../db.js';
import { SAMPLE_NOTES } from '../data/notes.js';
import { SAMPLE_FLASHCARDS } from '../data/flashcards.js';
import { showToast } from './toast.js';

function searchSampleContent(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const allMaterials = getAllMaterials();
  const materials = allMaterials.filter(
    (m) =>
      m.title.toLowerCase().includes(q) ||
      (m.subject || '').toLowerCase().includes(q) ||
      (m.sourceType || '').toLowerCase().includes(q) ||
      (m.tags || []).some((t) => t.toLowerCase().includes(q))
  );

  const headings = [];
  const generatedPool = [];
  if (state.user && state.cloudMaterials.length) {
    generatedPool.push(...state.cloudMaterials);
  }
  if (state.generatedMaterial && !generatedPool.some((m) => m.id === state.generatedMaterial.id)) {
    generatedPool.push(state.generatedMaterial);
  }

  generatedPool.forEach((gm) => {
    if (gm.title.toLowerCase().includes(q)) {
      headings.push({ matId: gm.id, label: gm.title, kind: gm.isSavedCloud ? 'Saved Library Notes' : 'AI Generated Notes' });
    }
    (gm.notes?.keyConcepts || []).forEach((c) => {
      if (c.term.toLowerCase().includes(q) || c.detail.toLowerCase().includes(q)) {
        headings.push({ matId: gm.id, label: c.term, kind: gm.title });
      }
    });
  });

  Object.entries(SAMPLE_NOTES).forEach(([matId, noteObj]) => {
    const en = noteObj.translations.en;
    if (en.title.toLowerCase().includes(q) || en.subtitle.toLowerCase().includes(q)) {
      headings.push({ matId, label: en.title, kind: 'Notes Title' });
    }
    en.keyConcepts.forEach((c) => {
      if (c.term.toLowerCase().includes(q)) {
        headings.push({ matId, label: c.term, kind: en.title });
      }
    });
  });

  const flashcards = [];
  generatedPool.forEach((gm) => {
    (gm.flashcards || []).forEach((card) => {
      if (
        card.front.toLowerCase().includes(q) ||
        card.back.toLowerCase().includes(q) ||
        (card.tag || '').toLowerCase().includes(q)
      ) {
        flashcards.push({ matId: gm.id, label: card.front, tag: card.tag || 'Generated' });
      }
    });
  });

  Object.entries(SAMPLE_FLASHCARDS).forEach(([matId, cards]) => {
    cards.forEach((card) => {
      if (
        card.front.toLowerCase().includes(q) ||
        card.back.toLowerCase().includes(q) ||
        card.tag.toLowerCase().includes(q)
      ) {
        flashcards.push({ matId, label: card.front, tag: card.tag });
      }
    });
  });

  return {
    materials: materials.slice(0, 4),
    headings: headings.slice(0, 4),
    flashcards: flashcards.slice(0, 4)
  };
}

export function renderHeader() {
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const resolvedTheme = resolveTheme(state.themePref);
  const themeIcon = resolvedTheme === 'dark' ? 'sun' : 'moon';
  const initials = getInitials(state.profile.name);

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button
          type="button"
          class="btn btn-ghost btn-icon mobile-menu-btn"
          data-action="open-mobile-drawer"
          aria-label="Open navigation menu"
        >
          <i data-lucide="menu" class="icon" aria-hidden="true"></i>
        </button>

        <button
          type="button"
          class="btn btn-ghost btn-icon desktop-expand-btn"
          data-action="expand-sidebar"
          aria-label="Expand sidebar"
          title="Expand sidebar"
        >
          <i data-lucide="panel-left-open" class="icon" aria-hidden="true"></i>
        </button>

        <div class="topbar-search" data-search-wrapper>
          <i data-lucide="search" class="icon-sm topbar-search-icon" aria-hidden="true"></i>
          <input
            type="search"
            class="topbar-search-input"
            placeholder="Search materials, notes, flashcards..."
            aria-label="Search sample study content"
            data-global-search
          />
          <button
            type="button"
            class="topbar-search-clear"
            data-search-clear
            aria-label="Clear search"
            hidden
          >
            <i data-lucide="x" class="icon-sm" aria-hidden="true"></i>
          </button>
          <div class="search-results-popover" data-search-results hidden role="region" aria-label="Search results"></div>
        </div>
      </div>

      <div class="topbar-actions">
        <button
          type="button"
          class="btn btn-ghost btn-icon"
          data-action="toggle-theme"
          aria-label="Toggle color theme"
          title="Switch theme"
        >
          <i data-lucide="${themeIcon}" class="icon" aria-hidden="true"></i>
        </button>

        <div class="dropdown" data-dropdown="notifications">
          <button
            type="button"
            class="btn btn-ghost btn-icon"
            data-dropdown-trigger="notifications"
            aria-label="Open notifications (${unreadCount} unread)"
            aria-expanded="false"
            style="position: relative;"
          >
            <i data-lucide="bell" class="icon" aria-hidden="true"></i>
            ${unreadCount > 0 ? '<span class="notif-dot" aria-hidden="true"></span>' : ''}
          </button>
          <div class="dropdown-menu" data-dropdown-menu="notifications" hidden>
            <div class="dropdown-header">
              <strong style="font-size: var(--text-sm);">Notifications</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-action="mark-all-read">Mark all read</button>
            </div>
            <div data-notif-list>
              ${renderNotificationItems()}
            </div>
          </div>
        </div>

        <div class="dropdown" data-dropdown="profile">
          <button
            type="button"
            class="avatar-btn"
            data-dropdown-trigger="profile"
            aria-label="Open profile menu"
            aria-expanded="false"
          >
            <span class="avatar-circle" style="background: ${escapeHtml(state.profile.avatarColor)}">${escapeHtml(
              state.user ? getInitials(state.user.email || 'User') : initials
            )}</span>
            <span class="avatar-name" style="font-size: var(--text-xs); font-weight: 600;">${escapeHtml(
              state.user ? (state.user.email || 'Account').split('@')[0] : state.profile.name.split(' ')[0]
            )}</span>
            <i data-lucide="chevron-down" class="icon-sm text-muted" aria-hidden="true"></i>
          </button>
          <div class="dropdown-menu" data-dropdown-menu="profile" hidden>
            <div style="padding: 8px 12px;">
              ${
                state.user
                  ? `<div style="font-weight: 600; font-size: var(--text-sm);">Signed in</div>
                     <div class="text-muted truncate" style="font-size: var(--text-xs);">${escapeHtml(state.user.email || '')}</div>`
                  : `<div style="font-weight: 600; font-size: var(--text-sm);">${escapeHtml(state.profile.name)} (Guest)</div>
                     <div class="text-muted" style="font-size: var(--text-xs);">${
                       !isSupabaseConfigured()
                         ? 'Accounts are not configured'
                         : state.supabaseOffline
                         ? 'Accounts unreachable — Guest Mode'
                         : 'Not signed in — local storage only'
                     }</div>`
              }
            </div>
            <div class="dropdown-divider"></div>
            ${
              isSupabaseConfigured()
                ? state.user
                  ? `<button type="button" class="dropdown-item" data-action="header-logout">
                       <i data-lucide="log-out" class="icon-sm" aria-hidden="true"></i> Log out
                     </button>
                     <div class="dropdown-divider"></div>`
                  : `<button type="button" class="dropdown-item" data-action="header-login" style="color: var(--color-primary); font-weight: 600;">
                       <i data-lucide="log-in" class="icon-sm" aria-hidden="true"></i> Log in / Sign up
                     </button>
                     <div class="dropdown-divider"></div>`
                : ''
            }
            <a href="#/settings" class="dropdown-item">
              <i data-lucide="user" class="icon-sm" aria-hidden="true"></i> Profile & Settings
            </a>
            <a href="#/library" class="dropdown-item">
              <i data-lucide="folder-kanban" class="icon-sm" aria-hidden="true"></i> Study Library
            </a>
            <a href="#/landing" class="dropdown-item">
              <i data-lucide="sparkles" class="icon-sm" aria-hidden="true"></i> Landing Page
            </a>
          </div>
        </div>
        ${
          isSupabaseConfigured() && !state.user
            ? `<button type="button" class="btn btn-primary btn-sm" data-action="header-login">Log in</button>`
            : ''
        }
      </div>
    </header>
  `;
}

function renderNotificationItems() {
  if (!state.notifications.length) {
    return '<div class="text-muted" style="padding: 16px; text-align: center; font-size: var(--text-xs);">No notifications</div>';
  }
  return state.notifications
    .map(
      (n) => `
      <a href="${escapeHtml(n.route || '#/dashboard')}" class="dropdown-item" data-notif-id="${escapeHtml(n.id)}" style="align-items: flex-start; flex-direction: column; gap: 2px; ${n.read ? 'opacity: 0.72;' : ''}">
        <div style="display: flex; justify-content: space-between; width: 100%; align-items: center; gap: 8px;">
          <strong style="font-size: var(--text-xs); color: var(--color-text);">${escapeHtml(n.title)}</strong>
          <span class="text-muted" style="font-size: 11px;">${escapeHtml(n.time)}</span>
        </div>
        <span class="text-secondary" style="font-size: var(--text-xs); white-space: normal;">${escapeHtml(n.message)}</span>
      </a>
    `
    )
    .join('');
}

let activeDocClickHandler = null;

export function bindHeaderEvents(shellEl, navigate, rerender) {
  const mobileBtn = shellEl.querySelector('[data-action="open-mobile-drawer"]');
  if (mobileBtn) {
    mobileBtn.addEventListener('click', () => {
      state.mobileSidebarOpen = true;
      shellEl.classList.add('sidebar-mobile-open');
    });
  }

  const expandBtn = shellEl.querySelector('[data-action="expand-sidebar"]');
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      state.sidebarCollapsed = false;
      localStorage.setItem('sg_sidebar_collapsed', 'false');
      shellEl.classList.remove('sidebar-collapsed');
    });
  }

  const themeBtn = shellEl.querySelector('[data-action="toggle-theme"]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = toggleThemeQuick();
      themeBtn.innerHTML = `<i data-lucide="${next === 'dark' ? 'sun' : 'moon'}" class="icon" aria-hidden="true"></i>`;
      refreshIcons();
      showToast({ title: `Theme: ${next === 'dark' ? 'Dark' : 'Light'} mode`, type: 'info', duration: 2000 });
    });
  }

  // Dropdown toggles
  const closeAllDropdowns = () => {
    shellEl.querySelectorAll('[data-dropdown-menu]').forEach((m) => (m.hidden = true));
    shellEl.querySelectorAll('[data-dropdown-trigger]').forEach((t) => t.setAttribute('aria-expanded', 'false'));
  };

  shellEl.querySelectorAll('[data-dropdown-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = trigger.getAttribute('data-dropdown-trigger');
      const menu = shellEl.querySelector(`[data-dropdown-menu="${key}"]`);
      const wasHidden = menu.hidden;
      closeAllDropdowns();
      menu.hidden = !wasHidden;
      trigger.setAttribute('aria-expanded', String(wasHidden));
    });
  });

  shellEl.querySelectorAll('[data-action="header-login"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAllDropdowns();
      openAuthModal('login');
    });
  });

  const logoutBtn = shellEl.querySelector('[data-action="header-logout"]');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      closeAllDropdowns();
      try {
        await signOut();
        showToast({ title: 'Logged out', type: 'info', duration: 2200 });
        if (typeof rerender === 'function') rerender();
      } catch (err) {
        showToast({ title: 'Logout failed', message: err?.message || '', type: 'error' });
      }
    });
  }

  const markAllBtn = shellEl.querySelector('[data-action="mark-all-read"]');
  if (markAllBtn) {
    markAllBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const updated = state.notifications.map((n) => ({ ...n, read: true }));
      saveNotifications(updated);
      const list = shellEl.querySelector('[data-notif-list]');
      if (list) list.innerHTML = renderNotificationItems();
      const dot = shellEl.querySelector('.notif-dot');
      if (dot) dot.remove();
      showToast({ title: 'All notifications marked as read', type: 'success', duration: 2000 });
    });
  }

  // Global Search
  const searchInput = shellEl.querySelector('[data-global-search]');
  const clearBtn = shellEl.querySelector('[data-search-clear]');
  const resultsBox = shellEl.querySelector('[data-search-results]');

  const renderResults = (query) => {
    const res = searchSampleContent(query);
    if (!res) {
      resultsBox.hidden = true;
      return;
    }
    const total = res.materials.length + res.headings.length + res.flashcards.length;
    if (total === 0) {
      resultsBox.innerHTML = `
        <div style="padding: 18px 12px; text-align: center;">
          <div style="font-weight: 600; font-size: var(--text-sm);">No matching sample results</div>
          <div class="text-muted" style="font-size: var(--text-xs); margin-top: 4px;">Try "Neural", "ATP", "Inflation", or "Article 32".</div>
        </div>
      `;
      resultsBox.hidden = false;
      return;
    }

    let html = '';
    if (res.materials.length) {
      html += `<div class="search-group-title">Study Materials</div>`;
      html += res.materials
        .map(
          (m) => `
          <button type="button" class="search-result-item" data-jump-route="#/notes" data-jump-mat="${m.id}">
            <i data-lucide="book-open" class="icon-sm" style="margin-top: 2px; color: var(--color-primary);" aria-hidden="true"></i>
            <div style="min-width: 0;">
              <div style="font-size: var(--text-sm); font-weight: 600;">${escapeHtml(m.title)}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">${escapeHtml(m.subject)} • ${escapeHtml(m.sourceType)}</div>
            </div>
          </button>
        `
        )
        .join('');
    }
    if (res.headings.length) {
      html += `<div class="search-group-title">Notes Headings</div>`;
      html += res.headings
        .map(
          (h) => `
          <button type="button" class="search-result-item" data-jump-route="#/notes" data-jump-mat="${h.matId}">
            <i data-lucide="file-text" class="icon-sm" style="margin-top: 2px; color: var(--color-purple);" aria-hidden="true"></i>
            <div style="min-width: 0;">
              <div style="font-size: var(--text-sm); font-weight: 500;">${escapeHtml(h.label)}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">${escapeHtml(h.kind)}</div>
            </div>
          </button>
        `
        )
        .join('');
    }
    if (res.flashcards.length) {
      html += `<div class="search-group-title">Flashcards</div>`;
      html += res.flashcards
        .map(
          (f) => `
          <button type="button" class="search-result-item" data-jump-route="#/flashcards" data-jump-mat="${f.matId}">
            <i data-lucide="layers" class="icon-sm" style="margin-top: 2px; color: var(--color-success);" aria-hidden="true"></i>
            <div style="min-width: 0;">
              <div style="font-size: var(--text-sm); font-weight: 500;">${escapeHtml(f.label)}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Tag: ${escapeHtml(f.tag)}</div>
            </div>
          </button>
        `
        )
        .join('');
    }

    resultsBox.innerHTML = html;
    resultsBox.hidden = false;
    refreshIcons();

    resultsBox.querySelectorAll('[data-jump-route]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const matId = btn.getAttribute('data-jump-mat');
        const route = btn.getAttribute('data-jump-route');
        setActiveMaterial(matId);
        resultsBox.hidden = true;
        searchInput.value = '';
        clearBtn.hidden = true;
        if (state.user && state.cloudMaterials.some((m) => m.id === matId)) {
          try {
            await Promise.all([
              ensureFullMaterialLoaded(matId),
              loadCloudMaterialProgress(matId)
            ]);
          } catch {
            // Destination page also handles retry/loading
          }
        }
        navigate(route);
      });
    });
  };

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const val = searchInput.value;
      clearBtn.hidden = !val;
      renderResults(val);
    });
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) renderResults(searchInput.value);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.hidden = true;
      resultsBox.hidden = true;
      searchInput.focus();
    });
  }

  const onDocClick = (e) => {
    if (!shellEl.contains(e.target)) return;
    if (!e.target.closest('[data-dropdown]')) {
      closeAllDropdowns();
    }
    if (!e.target.closest('[data-search-wrapper]') && resultsBox) {
      resultsBox.hidden = true;
    }
  };

  if (activeDocClickHandler) {
    document.removeEventListener('click', activeDocClickHandler);
  }
  activeDocClickHandler = onDocClick;
  document.addEventListener('click', activeDocClickHandler);
}
