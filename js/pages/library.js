/**
 * StudyGenius AI — Study Library Page
 * Lists user's saved cloud materials when signed in (with loading skeletons, open, delete, search, filter, sort),
 * or sample materials (+ local guest generated material) when in Guest Mode.
 */

import {
  state,
  setActiveMaterial,
  getSourceVisual,
  escapeHtml
} from '../state.js';
import { SAMPLE_MATERIALS } from '../data/materials.js';
import {
  deleteMaterialFromCloud,
  ensureFullMaterialLoaded,
  loadCloudMaterialProgress
} from '../db.js';
import { openAuthModal } from '../auth.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const libraryUi = {
  view: 'grid', // 'grid' | 'list'
  sourceFilter: 'All',
  sortBy: 'recent',
  search: ''
};

function getLibraryPool() {
  if (state.user) {
    return state.cloudMaterials;
  }
  return state.generatedMaterial
    ? [state.generatedMaterial, ...SAMPLE_MATERIALS]
    : [...SAMPLE_MATERIALS];
}

export function renderLibraryPage() {
  const isSignedIn = Boolean(state.user);
  const q = libraryUi.search.trim().toLowerCase();
  const basePool = getLibraryPool();

  let items = basePool.filter((m) => {
    const matchesSource = libraryUi.sourceFilter === 'All' || m.sourceType === libraryUi.sourceFilter;
    const matchesQuery =
      !q ||
      m.title.toLowerCase().includes(q) ||
      (m.subject || '').toLowerCase().includes(q) ||
      (m.description || '').toLowerCase().includes(q) ||
      (m.tags || []).some((t) => t.toLowerCase().includes(q));
    return matchesSource && matchesQuery;
  });

  if (libraryUi.sortBy === 'title') {
    items = [...items].sort((a, b) => a.title.localeCompare(b.title));
  } else if (libraryUi.sortBy === 'mastery') {
    items = [...items].sort((a, b) => (b.mastery || 0) - (a.mastery || 0));
  } else {
    items = [...items].sort(
      (a, b) => (b.isGenerated ? 1 : 0) - (a.isGenerated ? 1 : 0) || b.createdAt.localeCompare(a.createdAt)
    );
  }

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${isSignedIn ? 'Your Saved Library' : 'Study Library (Guest Mode)'}</h1>
        <p class="page-subtitle">
          ${
            isSignedIn
              ? `Saved study packs for ${escapeHtml(state.user.email || 'your account')}.`
              : 'Browsing sample study packs (and any local pack generated in this browser).'
          }
        </p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${
          !isSignedIn && state.supabaseConfigured
            ? `<button type="button" class="btn btn-secondary" id="lib-login-btn">Log in to Sync</button>`
            : ''
        }
        <a href="#/upload" class="btn btn-primary">
          <i data-lucide="plus" class="icon-sm" aria-hidden="true"></i>
          <span>Add New Material</span>
        </a>
      </div>
    </div>

    <!-- Filter & View Bar -->
    <div class="card card-padding" style="margin-bottom: var(--space-5);">
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3);">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
          ${['All', 'YouTube', 'PDF', 'PPTX', 'DOCX', 'Text']
            .map(
              (src) => `
              <button
                type="button"
                class="chip ${libraryUi.sourceFilter === src ? 'active' : ''}"
                data-lib-source="${src}"
              >${src}</button>
            `
            )
            .join('')}
        </div>

        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; flex: 1; justify-content: flex-end; min-width: 240px;">
          <input
            type="search"
            id="lib-search-input"
            class="input"
            style="max-width: 240px;"
            placeholder="Filter library..."
            aria-label="Filter library materials"
            value="${escapeHtml(libraryUi.search)}"
          />

          <label for="lib-sort-select" class="sr-only">Sort materials</label>
          <select id="lib-sort-select" class="select" style="width: auto;">
            <option value="recent" ${libraryUi.sortBy === 'recent' ? 'selected' : ''}>Most Recent</option>
            <option value="title" ${libraryUi.sortBy === 'title' ? 'selected' : ''}>Title A–Z</option>
            <option value="mastery" ${libraryUi.sortBy === 'mastery' ? 'selected' : ''}>Highest Mastery</option>
          </select>

          <div class="tabs-bar" role="group" aria-label="View layout">
            <button
              type="button"
              class="tab-btn"
              style="padding: 6px 10px;"
              aria-selected="${libraryUi.view === 'grid'}"
              aria-label="Grid view"
              data-lib-view="grid"
            >
              <i data-lucide="layout-grid" class="icon-sm" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              class="tab-btn"
              style="padding: 6px 10px;"
              aria-selected="${libraryUi.view === 'list'}"
              aria-label="List view"
              data-lib-view="list"
            >
              <i data-lucide="list" class="icon-sm" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    ${
      isSignedIn && state.cloudMaterialsLoading
        ? `
          <div class="grid grid-2" aria-label="Loading saved materials">
            ${[1, 2, 3, 4]
              .map(
                () => `
                <div class="card card-padding">
                  <div class="skeleton skeleton-title"></div>
                  <div class="skeleton skeleton-line" style="width: 90%;"></div>
                  <div class="skeleton skeleton-line" style="width: 70%;"></div>
                </div>
              `
              )
              .join('')}
          </div>
        `
        : items.length === 0
        ? `
          <div class="empty-state">
            <div class="empty-state-icon">
              <i data-lucide="${basePool.length === 0 ? 'folder-open' : 'search-x'}" class="icon-xl" aria-hidden="true"></i>
            </div>
            <h3>${basePool.length === 0 ? 'No saved study materials yet' : 'No matching study materials'}</h3>
            <p>${
              basePool.length === 0
                ? 'Create your first study pack from a PDF, DOCX, PPTX, YouTube lecture, or pasted text to save it here.'
                : 'No items match your current filter or search query.'
            }</p>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
              ${
                basePool.length > 0
                  ? `<button type="button" class="btn btn-secondary" id="lib-clear-filters">Clear Filters</button>`
                  : ''
              }
              <a href="#/upload" class="btn btn-primary">Create Material</a>
            </div>
          </div>
        `
        : libraryUi.view === 'grid'
        ? `
          <div class="grid grid-2">
            ${items
              .map((mat) => {
                const vis = getSourceVisual(mat.sourceType);
                return `
                  <article class="card card-padding card-interactive" style="display: flex; flex-direction: column; justify-content: space-between; gap: var(--space-4);">
                    <div>
                      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-3); margin-bottom: var(--space-3);">
                        <div class="source-icon-pill" style="background: ${vis.bg}; color: ${vis.color};">
                          <i data-lucide="${vis.icon}" class="icon" aria-hidden="true"></i>
                        </div>
                        <span class="badge ${vis.badge}">${escapeHtml(mat.sourceType)} • ${escapeHtml(mat.durationOrSize)}</span>
                      </div>
                      <h2 style="font-size: var(--text-lg); margin-bottom: 4px;">${escapeHtml(mat.title)}</h2>
                      <div class="text-muted" style="font-size: var(--text-xs); margin-bottom: var(--space-2);">
                        ${escapeHtml(mat.subject)} • Added ${escapeHtml(mat.createdAt)}
                      </div>
                      <p class="text-secondary" style="font-size: var(--text-sm); line-height: 1.55; margin-bottom: var(--space-3);">
                        ${escapeHtml(mat.description)}
                      </p>
                      <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                        ${(mat.tags || []).map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}
                      </div>
                    </div>

                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding-top: var(--space-3); border-top: 1px solid var(--color-border);">
                      <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                        <button type="button" class="btn btn-soft btn-sm" data-lib-open="${mat.id}" data-route="#/notes">Open</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/flashcards">Flashcards</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/quiz">Quiz</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/chat">Chat</button>
                      </div>
                      ${
                        mat.isSavedCloud
                          ? `<button type="button" class="btn btn-ghost btn-icon-sm" data-lib-delete="${mat.id}" aria-label="Delete ${escapeHtml(mat.title)}">
                               <i data-lucide="trash-2" class="icon-sm" style="color: var(--color-danger);" aria-hidden="true"></i>
                             </button>`
                          : ''
                      }
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div style="display: grid; gap: var(--space-3);">
            ${items
              .map((mat) => {
                const vis = getSourceVisual(mat.sourceType);
                return `
                  <article class="card card-padding" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-4);">
                    <div style="display: flex; align-items: center; gap: var(--space-3); min-width: 0; flex: 1;">
                      <div class="source-icon-pill" style="background: ${vis.bg}; color: ${vis.color};">
                        <i data-lucide="${vis.icon}" class="icon" aria-hidden="true"></i>
                      </div>
                      <div style="min-width: 0;">
                        <div style="font-weight: 700; font-size: var(--text-base);">${
                          mat.isSavedCloud
                            ? '<span class="badge badge-primary" style="margin-right: 6px; font-size: 10px;">Saved</span>'
                            : mat.isGenerated
                            ? '<span class="badge badge-primary" style="margin-right: 6px; font-size: 10px;">Local</span>'
                            : ''
                        }${escapeHtml(mat.title)}</div>
                        <div class="text-muted" style="font-size: var(--text-xs);">
                          ${escapeHtml(mat.subject)} • ${escapeHtml(mat.sourceType)} • ${mat.flashcards?.length ?? mat.flashcardCount ?? 0} cards • ${mat.quiz?.length ?? mat.quizCount ?? 0} questions
                        </div>
                      </div>
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
                      <button type="button" class="btn btn-soft btn-sm" data-lib-open="${mat.id}" data-route="#/notes">Open</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/flashcards">Cards</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/quiz">Quiz</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-lib-open="${mat.id}" data-route="#/chat">Chat</button>
                      ${
                        mat.isSavedCloud
                          ? `<button type="button" class="btn btn-ghost btn-icon-sm" data-lib-delete="${mat.id}" aria-label="Delete ${escapeHtml(mat.title)}">
                               <i data-lucide="trash-2" class="icon-sm" style="color: var(--color-danger);" aria-hidden="true"></i>
                             </button>`
                          : ''
                      }
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
    }
  `;
}

export function bindLibraryEvents(container, navigate, rerender) {
  const loginBtn = container.querySelector('#lib-login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', () => openAuthModal('login'));
  }

  container.querySelectorAll('[data-lib-source]').forEach((btn) => {
    btn.addEventListener('click', () => {
      libraryUi.sourceFilter = btn.getAttribute('data-lib-source');
      rerender();
    });
  });

  container.querySelectorAll('[data-lib-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      libraryUi.view = btn.getAttribute('data-lib-view');
      rerender();
    });
  });

  const sortSel = container.querySelector('#lib-sort-select');
  if (sortSel) {
    sortSel.addEventListener('change', () => {
      libraryUi.sortBy = sortSel.value;
      rerender();
    });
  }

  const searchInput = container.querySelector('#lib-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      libraryUi.search = searchInput.value;
      rerender();
      const el = document.querySelector('#lib-search-input');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  const clearBtn = container.querySelector('#lib-clear-filters');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      libraryUi.sourceFilter = 'All';
      libraryUi.search = '';
      rerender();
    });
  }

  container.querySelectorAll('[data-lib-open]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const matId = btn.getAttribute('data-lib-open');
      const targetRoute = btn.getAttribute('data-route');
      btn.disabled = true;
      setActiveMaterial(matId);

      const mat = state.cloudMaterials.find((m) => m.id === matId);
      if (state.user && mat) {
        try {
          await Promise.all([
            ensureFullMaterialLoaded(matId),
            loadCloudMaterialProgress(matId)
          ]);
        } catch (err) {
          btn.disabled = false;
          showToast({
            title: 'Could not open saved material',
            message: err?.message || 'Please check your connection and try again.',
            type: 'error'
          });
          return;
        }
      }

      navigate(targetRoute);
    });
  });

  container.querySelectorAll('[data-lib-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-lib-delete');
      const target = state.cloudMaterials.find((m) => m.id === id);
      if (!target) return;

      openModal({
        title: 'Delete saved material?',
        bodyHtml: `<p class="text-secondary">Permanently delete <strong>${escapeHtml(
          target.title
        )}</strong> and its synced progress from your library?</p>`,
        confirmText: 'Delete',
        confirmVariant: 'btn-danger',
        onConfirm: async () => {
          try {
            await deleteMaterialFromCloud(id);
            state.cloudMaterials = state.cloudMaterials.filter((m) => m.id !== id);
            if (state.generatedMaterial?.id === id) {
              state.generatedMaterial = null;
            }
            if (state.activeMaterialId === id) {
              setActiveMaterial(state.cloudMaterials[0]?.id || SAMPLE_MATERIALS[0].id);
            }
            showToast({ title: 'Deleted from library', type: 'info' });
            rerender();
          } catch (err) {
            showToast({
              title: 'Delete failed',
              message: err?.message || 'Could not delete material.',
              type: 'error'
            });
          }
        }
      });
    });
  });
}
