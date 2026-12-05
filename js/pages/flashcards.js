/**
 * StudyGenius AI — 3D Flashcards Page
 * Reads the active generated material's flashcards when present, otherwise sample flashcards.
 */

import {
  state,
  getAllMaterials,
  getActiveMaterial,
  isGeneratedMaterial,
  setActiveMaterial,
  setCardStatus,
  resetDeckProgress,
  escapeHtml,
  renderStudyBanner
} from '../state.js';
import { SAMPLE_MATERIALS } from '../data/materials.js';
import { SAMPLE_FLASHCARDS } from '../data/flashcards.js';
import { showToast } from '../components/toast.js';
import { fetchMaterialProgress, saveMaterialProgressDebounced, ensureFullMaterialLoaded, loadCloudMaterialProgress } from '../db.js';

const deckUi = {
  filter: 'all', // 'all' | 'review'
  orderIds: [],
  currentIndex: 0,
  flipped: false,
  finished: false,
  lastMatId: null
};

let activeKeyHandler = null;

function getAllCardsForMaterial(mat) {
  if (isGeneratedMaterial(mat)) {
    if (mat.options?.flashcards === false) return [];
    return mat.flashcards || [];
  }
  return SAMPLE_FLASHCARDS[mat.id] || SAMPLE_FLASHCARDS[SAMPLE_MATERIALS[0].id] || [];
}

function getDeckCards(mat) {
  const base = getAllCardsForMaterial(mat);
  if (deckUi.lastMatId !== mat.id || deckUi.orderIds.length !== base.length) {
    deckUi.lastMatId = mat.id;
    deckUi.orderIds = base.map((c) => c.id);
    deckUi.currentIndex = 0;
    deckUi.flipped = false;
    deckUi.finished = false;
  }

  const ordered = deckUi.orderIds
    .map((id) => base.find((c) => c.id === id))
    .filter(Boolean);

  if (deckUi.filter === 'review') {
    return ordered.filter((c) => state.flashcardProgress[c.id] === 'review');
  }
  return ordered;
}

export function renderFlashcardsPage() {
  const materials = getAllMaterials();
  const mat = getActiveMaterial();
  const isGen = isGeneratedMaterial(mat);
  const allCards = getAllCardsForMaterial(mat);
  const cards = getDeckCards(mat);

  const bannerHtml = renderStudyBanner({
    isGenerated: isGen,
    detail: isGen
      ? `Flashcards for "${mat.title}". Progress saved locally.`
      : 'Flashcards are sample content. Your Know It / Review status is saved locally.'
  });

  const headerHtml = `
    <div class="page-header">
      <div>
        <h1 class="page-title">3D Active Recall Flashcards</h1>
        <p class="page-subtitle">Flip cards, rate your recall, and focus on cards marked for review.</p>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <label for="fc-mat-select" class="sr-only">Select study deck</label>
        <select id="fc-mat-select" class="select" style="width: auto; min-width: 220px;">
          ${materials
            .map(
              (m) =>
                `<option value="${m.id}" ${m.id === mat.id ? 'selected' : ''}>${
                  m.isGenerated ? '★ ' : ''
                }${escapeHtml(m.title)}</option>`
            )
            .join('')}
        </select>
        <a href="#/quiz" class="btn btn-soft btn-sm">Take Quiz →</a>
      </div>
    </div>
  `;

  if (mat?.isSavedCloud && mat?.isSummaryOnly) {
    return `
      ${bannerHtml}
      ${headerHtml}
      <div class="card card-padding" style="max-width: 680px; margin: var(--space-5) auto; text-align: center; padding: var(--space-8);">
        <p class="text-secondary">Loading saved flashcards...</p>
      </div>
    `;
  }

  if (allCards.length === 0) {
    return `
      ${bannerHtml}
      ${headerHtml}
      <div class="empty-state" style="max-width: 680px; margin: var(--space-5) auto;">
        <div class="empty-state-icon">
          <i data-lucide="layers" class="icon-xl" aria-hidden="true"></i>
        </div>
        <h3>No Flashcards Generated for This Pack</h3>
        <p>The "Flashcards" option was unchecked (or returned empty) for <strong>${escapeHtml(mat.title)}</strong>.</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
          <a href="#/upload" class="btn btn-primary">Generate with Flashcards</a>
          <a href="#/notes" class="btn btn-secondary">Read Notes</a>
        </div>
      </div>
    `;
  }

  const knownCount = allCards.filter((c) => state.flashcardProgress[c.id] === 'known').length;
  const reviewCount = allCards.filter((c) => state.flashcardProgress[c.id] === 'review').length;

  if (deckUi.currentIndex >= cards.length && cards.length > 0) {
    deckUi.currentIndex = cards.length - 1;
  }

  const currentCard = cards[deckUi.currentIndex];
  const progressPct = cards.length > 0 ? Math.round(((deckUi.currentIndex + 1) / cards.length) * 100) : 0;

  return `
    ${bannerHtml}
    ${headerHtml}

    <!-- Deck Controls & Counters -->
    <div class="card card-padding" style="max-width: 680px; margin: 0 auto;">
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-3);">
        <div class="tabs-bar" role="group" aria-label="Deck filter">
          <button type="button" class="tab-btn" aria-selected="${deckUi.filter === 'all'}" data-fc-filter="all">
            All (${allCards.length})
          </button>
          <button type="button" class="tab-btn" aria-selected="${deckUi.filter === 'review'}" data-fc-filter="review">
            Review (${reviewCount})
          </button>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <span class="badge badge-success">Known: ${knownCount}</span>
          <span class="badge badge-warning">Review: ${reviewCount}</span>
          <button type="button" class="btn btn-secondary btn-sm" id="fc-shuffle-btn">
            <i data-lucide="shuffle" class="icon-sm" aria-hidden="true"></i>
            <span>Shuffle</span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="fc-reset-btn">
            <i data-lucide="rotate-ccw" class="icon-sm" aria-hidden="true"></i>
            <span>Reset</span>
          </button>
        </div>
      </div>

      ${
        cards.length > 0 && !deckUi.finished
          ? `
            <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); margin-bottom: 6px;">
              <span class="text-secondary">Card ${deckUi.currentIndex + 1} of ${cards.length}</span>
              <span class="text-muted">${progressPct}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${progressPct}%;"></div>
            </div>
          `
          : ''
      }
    </div>

    ${
      cards.length === 0
        ? `
          <div class="empty-state" style="max-width: 680px; margin: var(--space-5) auto;">
            <div class="empty-state-icon">
              <i data-lucide="check-circle-2" class="icon-xl" aria-hidden="true"></i>
            </div>
            <h3>No Cards Marked for Review</h3>
            <p>All cards in this deck are either known or unrated. Switch back to "All" to review the full deck.</p>
            <button type="button" class="btn btn-primary" data-fc-filter="all">Show All Cards</button>
          </div>
        `
        : deckUi.finished
        ? `
          <div class="card card-padding" style="max-width: 680px; margin: var(--space-5) auto; text-align: center;">
            <div class="empty-state-icon" style="margin: 0 auto var(--space-4);">
              <i data-lucide="award" class="icon-xl" aria-hidden="true"></i>
            </div>
            <h2 style="margin-bottom: 8px;">Deck Session Complete!</h2>
            <p class="text-secondary" style="margin-bottom: var(--space-5);">
              You reviewed ${cards.length} cards in <strong>${escapeHtml(mat.title)}</strong>.
            </p>
            <div style="display: flex; justify-content: center; gap: var(--space-4); margin-bottom: var(--space-5); flex-wrap: wrap;">
              <div class="card card-padding" style="min-width: 130px;">
                <div style="font-size: var(--text-2xl); font-weight: 800; color: var(--color-success);">${knownCount}</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Known</div>
              </div>
              <div class="card card-padding" style="min-width: 130px;">
                <div style="font-size: var(--text-2xl); font-weight: 800; color: var(--color-warning);">${reviewCount}</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Review Again</div>
              </div>
            </div>
            <div style="display: flex; justify-content: center; gap: var(--space-3); flex-wrap: wrap;">
              ${
                reviewCount > 0
                  ? `<button type="button" class="btn btn-primary" id="fc-review-missed-btn">Review Missed (${reviewCount})</button>`
                  : ''
              }
              <button type="button" class="btn btn-secondary" id="fc-restart-btn">Restart Deck</button>
              <a href="#/quiz" class="btn btn-soft">Test with MCQ Quiz →</a>
            </div>
          </div>
        `
        : `
          <!-- 3D Flip Stage -->
          <div class="flashcard-stage">
            <div
              class="flashcard-3d ${deckUi.flipped ? 'is-flipped' : ''}"
              id="flashcard-3d"
              role="button"
              tabindex="0"
              aria-pressed="${deckUi.flipped}"
              aria-label="Flashcard. Press Space or Enter to flip."
            >
              <div class="flashcard-face">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                  <span class="badge badge-primary">${escapeHtml(currentCard.tag)}</span>
                  <span class="text-muted" style="font-size: var(--text-xs);">Front • Question</span>
                </div>
                <div class="flashcard-content">
                  <h2 style="font-size: clamp(1.15rem, 2.2vw, 1.5rem); line-height: 1.4;">${escapeHtml(currentCard.front)}</h2>
                  <p class="text-muted" style="font-size: var(--text-xs); margin-top: var(--space-4);">
                    Hint: ${escapeHtml(currentCard.hint || 'Click or press Space to reveal')}
                  </p>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: var(--text-xs);" class="text-muted">
                  <span>Click or press Space to flip</span>
                  ${
                    state.flashcardProgress[currentCard.id] === 'known'
                      ? '<span class="badge badge-success">Known</span>'
                      : state.flashcardProgress[currentCard.id] === 'review'
                      ? '<span class="badge badge-warning">Review</span>'
                      : ''
                  }
                </div>
              </div>

              <div class="flashcard-face flashcard-face-back">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                  <span class="badge badge-purple">${escapeHtml(currentCard.tag)}</span>
                  <span class="text-muted" style="font-size: var(--text-xs);">Back • Answer</span>
                </div>
                <div class="flashcard-content">
                  <p style="font-size: clamp(1rem, 1.8vw, 1.2rem); line-height: 1.6; font-weight: 500;">
                    ${escapeHtml(currentCard.back)}
                  </p>
                </div>
                <div style="display: flex; justify-content: center; font-size: var(--text-xs);" class="text-muted">
                  <span>Mark "Know it" or "Review again" below</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Controls -->
          <div class="flashcard-controls">
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn btn-secondary" id="fc-prev-btn" ${deckUi.currentIndex === 0 ? 'disabled' : ''}>
                <i data-lucide="arrow-left" class="icon-sm" aria-hidden="true"></i>
                <span>Previous</span>
              </button>
              <button type="button" class="btn btn-secondary" id="fc-next-btn">
                <span>${deckUi.currentIndex === cards.length - 1 ? 'Finish' : 'Next'}</span>
                <i data-lucide="arrow-right" class="icon-sm" aria-hidden="true"></i>
              </button>
            </div>

            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn btn-secondary" id="fc-mark-review-btn" style="border-color: var(--color-warning-border); color: var(--color-warning);">
                <i data-lucide="refresh-cw" class="icon-sm" aria-hidden="true"></i>
                <span>Review again</span>
              </button>
              <button type="button" class="btn btn-primary" id="fc-mark-known-btn">
                <i data-lucide="check" class="icon-sm" aria-hidden="true"></i>
                <span>Know it</span>
              </button>
            </div>
          </div>

          <div style="max-width: 680px; margin: var(--space-4) auto 0; text-align: center; font-size: var(--text-xs);" class="text-muted">
            Shortcuts: <span class="kbd">Space</span> / <span class="kbd">Enter</span> Flip •
            <span class="kbd">←</span> <span class="kbd">→</span> Navigate •
            <span class="kbd">K</span> Know it •
            <span class="kbd">R</span> Review again
          </div>
        `
    }
  `;
}

export function bindFlashcardsEvents(container, rerender) {
  const mat = getActiveMaterial();
  const allCards = getAllCardsForMaterial(mat);
  const cards = getDeckCards(mat);
  const currentCard = cards[deckUi.currentIndex];

  if (state.user && mat?.isSavedCloud && (mat.isSummaryOnly || !state.cloudProgressLoadedIds.has(mat.id))) {
    Promise.all([
      mat.isSummaryOnly ? ensureFullMaterialLoaded(mat.id) : Promise.resolve(mat),
      loadCloudMaterialProgress(mat.id)
    ])
      .then(() => {
        if (container.isConnected) {
          rerender();
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }

  const syncFlashcardProgress = () => {
    if (!state.user || !mat?.isSavedCloud) return;
    const flashcardStatus = {};
    allCards.forEach((c) => {
      if (state.flashcardProgress[c.id]) {
        flashcardStatus[c.id] = state.flashcardProgress[c.id];
      }
    });
    saveMaterialProgressDebounced(
      mat.id,
      {
        flashcardStatus,
        quizScores: state.materialQuizScores[mat.id] || []
      },
      {
        onSynced: () => {
          showToast({ title: 'Progress synced', type: 'success', duration: 1600 });
        },
        onError: () => {
          showToast({ title: 'Could not sync progress', message: 'Saved locally in this browser.', type: 'warning', duration: 2400 });
        }
      }
    );
  };

  const advanceCard = () => {
    deckUi.flipped = false;
    if (deckUi.currentIndex >= cards.length - 1) {
      deckUi.finished = true;
    } else {
      deckUi.currentIndex += 1;
    }
    rerender();
  };

  const prevCard = () => {
    if (deckUi.currentIndex > 0) {
      deckUi.flipped = false;
      deckUi.currentIndex -= 1;
      rerender();
    }
  };

  const matSelect = container.querySelector('#fc-mat-select');
  if (matSelect) {
    matSelect.addEventListener('change', () => {
      setActiveMaterial(matSelect.value);
      deckUi.filter = 'all';
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      rerender();
    });
  }

  if (allCards.length === 0) return;

  container.querySelectorAll('[data-fc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deckUi.filter = btn.getAttribute('data-fc-filter');
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      rerender();
    });
  });

  const shuffleBtn = container.querySelector('#fc-shuffle-btn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      const ids = [...deckUi.orderIds];
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      deckUi.orderIds = ids;
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      showToast({ title: 'Deck shuffled', type: 'info', duration: 1800 });
      rerender();
    });
  }

  const resetBtn = container.querySelector('#fc-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetDeckProgress(allCards.map((c) => c.id));
      syncFlashcardProgress();
      deckUi.filter = 'all';
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      showToast({ title: 'Deck progress reset', type: 'info', duration: 2000 });
      rerender();
    });
  }

  const cardEl = container.querySelector('#flashcard-3d');
  if (cardEl) {
    cardEl.addEventListener('click', () => {
      deckUi.flipped = !deckUi.flipped;
      cardEl.classList.toggle('is-flipped', deckUi.flipped);
      cardEl.setAttribute('aria-pressed', String(deckUi.flipped));
    });
  }

  const prevBtn = container.querySelector('#fc-prev-btn');
  if (prevBtn) prevBtn.addEventListener('click', prevCard);

  const nextBtn = container.querySelector('#fc-next-btn');
  if (nextBtn) nextBtn.addEventListener('click', advanceCard);

  const knownBtn = container.querySelector('#fc-mark-known-btn');
  if (knownBtn && currentCard) {
    knownBtn.addEventListener('click', () => {
      setCardStatus(currentCard.id, 'known');
      syncFlashcardProgress();
      advanceCard();
    });
  }

  const reviewBtn = container.querySelector('#fc-mark-review-btn');
  if (reviewBtn && currentCard) {
    reviewBtn.addEventListener('click', () => {
      setCardStatus(currentCard.id, 'review');
      syncFlashcardProgress();
      advanceCard();
    });
  }

  const restartBtn = container.querySelector('#fc-restart-btn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      rerender();
    });
  }

  const reviewMissedBtn = container.querySelector('#fc-review-missed-btn');
  if (reviewMissedBtn) {
    reviewMissedBtn.addEventListener('click', () => {
      deckUi.filter = 'review';
      deckUi.currentIndex = 0;
      deckUi.flipped = false;
      deckUi.finished = false;
      rerender();
    });
  }

  // Keyboard shortcuts
  if (activeKeyHandler) {
    document.removeEventListener('keydown', activeKeyHandler);
  }
  activeKeyHandler = (e) => {
    if (!document.getElementById('flashcard-3d')) return;
    if (document.getElementById('modal-root')?.children.length) return;
    const tag = document.activeElement?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

    if (e.code === 'Space' || (e.key === 'Enter' && document.activeElement === document.getElementById('flashcard-3d'))) {
      e.preventDefault();
      deckUi.flipped = !deckUi.flipped;
      const el = document.getElementById('flashcard-3d');
      if (el) {
        el.classList.toggle('is-flipped', deckUi.flipped);
        el.setAttribute('aria-pressed', String(deckUi.flipped));
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      advanceCard();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevCard();
    } else if ((e.key === 'k' || e.key === 'K') && currentCard) {
      e.preventDefault();
      setCardStatus(currentCard.id, 'known');
      syncFlashcardProgress();
      advanceCard();
    } else if ((e.key === 'r' || e.key === 'R') && currentCard) {
      e.preventDefault();
      setCardStatus(currentCard.id, 'review');
      syncFlashcardProgress();
      advanceCard();
    }
  };
  document.addEventListener('keydown', activeKeyHandler);

  return () => {
    if (activeKeyHandler) {
      document.removeEventListener('keydown', activeKeyHandler);
      activeKeyHandler = null;
    }
  };
}
