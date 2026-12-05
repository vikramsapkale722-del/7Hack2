/**
 * StudyGenius AI — MCQ Quiz Page
 * Reads generated quiz questions when the active material is generated, otherwise sample quiz items.
 */

import {
  state,
  getAllMaterials,
  getActiveMaterial,
  isGeneratedMaterial,
  setActiveMaterial,
  saveQuizScore,
  escapeHtml,
  renderStudyBanner
} from '../state.js';
import { SAMPLE_MATERIALS } from '../data/materials.js';
import { SAMPLE_QUIZZES } from '../data/quiz.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { saveMaterialProgressDebounced, ensureFullMaterialLoaded, loadCloudMaterialProgress } from '../db.js';

const quizSession = {
  lastMatId: null,
  phase: 'setup', // 'setup' | 'active' | 'results'
  difficulty: 'All',
  count: 6,
  timerEnabled: false,
  questions: [],
  answers: {}, // { [questionId]: optionIndex }
  currentIndex: 0,
  secondsLeft: 0,
  elapsedSeconds: 0,
  wrongOnlyFilter: false
};

let timerInterval = null;

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getQuizPool(mat) {
  if (isGeneratedMaterial(mat)) {
    if (mat.options?.quiz === false) return [];
    return mat.quiz || [];
  }
  return SAMPLE_QUIZZES[mat.id] || SAMPLE_QUIZZES[SAMPLE_MATERIALS[0].id] || [];
}

export function renderQuizPage() {
  const materials = getAllMaterials();
  const mat = getActiveMaterial();
  const isGen = isGeneratedMaterial(mat);
  const pool = getQuizPool(mat);

  if (quizSession.lastMatId !== mat.id) {
    stopTimer();
    quizSession.lastMatId = mat.id;
    quizSession.phase = 'setup';
    quizSession.difficulty = 'All';
    quizSession.count = pool.length || 6;
    quizSession.answers = {};
    quizSession.currentIndex = 0;
  }

  const bannerHtml = renderStudyBanner({
    isGenerated: isGen,
    detail: isGen
      ? `AI-generated quiz for "${mat.title}". Score saved locally.`
      : 'Quiz questions & explanations are sample study items. Last quiz score is stored locally.'
  });

  if (mat?.isSavedCloud && mat?.isSummaryOnly) {
    return `
      ${bannerHtml}
      <div class="card card-padding quiz-shell" style="text-align: center; padding: var(--space-8);">
        <p class="text-secondary">Loading saved quiz...</p>
      </div>
    `;
  }

  if (pool.length === 0) {
    return `
      ${bannerHtml}
      <div class="page-header">
        <div>
          <h1 class="page-title">MCQ Practice Quiz</h1>
          <p class="page-subtitle">Test your understanding with multiple-choice questions.</p>
        </div>
        <select id="quiz-mat-select" class="select" style="width: auto; min-width: 220px;" aria-label="Select study material">
          ${materials
            .map(
              (m) =>
                `<option value="${m.id}" ${m.id === mat.id ? 'selected' : ''}>${
                  m.isGenerated ? '★ ' : ''
                }${escapeHtml(m.title)}</option>`
            )
            .join('')}
        </select>
      </div>

      <div class="empty-state quiz-shell">
        <div class="empty-state-icon">
          <i data-lucide="help-circle" class="icon-xl" aria-hidden="true"></i>
        </div>
        <h3>No Quiz Generated for This Pack</h3>
        <p>The "MCQ Quiz" option was unchecked (or returned empty) for <strong>${escapeHtml(mat.title)}</strong>.</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
          <a href="#/upload" class="btn btn-primary">Generate with Quiz</a>
          <a href="#/notes" class="btn btn-secondary">Read Notes</a>
        </div>
      </div>
    `;
  }

  if (quizSession.phase === 'setup') {
    const filtered =
      quizSession.difficulty === 'All'
        ? pool
        : pool.filter((q) => (q.difficulty || 'Medium').toLowerCase() === quizSession.difficulty.toLowerCase());
    const availableCount = filtered.length;
    const countChoices = Array.from(new Set([3, 5, 6, 10, pool.length].filter((n) => n >= 1 && n <= pool.length))).sort((a, b) => a - b);
    if (!countChoices.includes(Number(quizSession.count))) {
      quizSession.count = countChoices[countChoices.length - 1] || availableCount;
    }

    return `
      ${bannerHtml}

      <div class="page-header">
        <div>
          <h1 class="page-title">MCQ Practice Quiz</h1>
          <p class="page-subtitle">Configure your practice test and get instant explanations.</p>
        </div>
      </div>

      <div class="card card-padding quiz-shell">
        <h2 style="font-size: var(--text-xl); margin-bottom: var(--space-4);">Quiz Setup</h2>

        <div class="grid grid-2" style="gap: var(--space-4); margin-bottom: var(--space-5);">
          <div class="form-group">
            <label for="quiz-mat-select" class="form-label">Study Material</label>
            <select id="quiz-mat-select" class="select">
              ${materials
                .map(
                  (m) =>
                    `<option value="${m.id}" ${m.id === mat.id ? 'selected' : ''}>${
                      m.isGenerated ? '★ ' : ''
                    }${escapeHtml(m.title)}</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label for="quiz-diff-select" class="form-label">Difficulty Filter</label>
            <select id="quiz-diff-select" class="select">
              ${['All', 'Easy', 'Medium', 'Hard']
                .map((d) => `<option value="${d}" ${quizSession.difficulty === d ? 'selected' : ''}>${d}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label for="quiz-count-select" class="form-label">Question Count</label>
            <select id="quiz-count-select" class="select">
              ${countChoices
                .map(
                  (c) =>
                    `<option value="${c}" ${Number(quizSession.count) === c ? 'selected' : ''}>${c} Question${c > 1 ? 's' : ''}</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="form-group" style="justify-content: center;">
            <label style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding: 10px 14px; border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: pointer;">
              <div>
                <div style="font-weight: 600; font-size: var(--text-sm);">Optional Countdown Timer</div>
                <div class="text-muted" style="font-size: var(--text-xs);">45 seconds per question</div>
              </div>
              <span class="toggle-switch">
                <input type="checkbox" id="quiz-timer-toggle" ${quizSession.timerEnabled ? 'checked' : ''} />
                <span class="toggle-slider"></span>
              </span>
            </label>
          </div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); padding-top: var(--space-4); border-top: 1px solid var(--color-border);">
          <span class="text-secondary" style="font-size: var(--text-sm);">
            Available matching questions: <strong>${availableCount}</strong>
          </span>
          <button type="button" class="btn btn-primary btn-lg" id="start-quiz-btn" ${availableCount === 0 ? 'disabled' : ''}>
            <i data-lucide="play" class="icon-sm" aria-hidden="true"></i>
            <span>Start Quiz</span>
          </button>
        </div>
      </div>
    `;
  }

  if (quizSession.phase === 'active') {
    const q = quizSession.questions[quizSession.currentIndex];
    const total = quizSession.questions.length;
    const answeredCount = Object.keys(quizSession.answers).length;
    const pct = Math.round(((quizSession.currentIndex + 1) / total) * 100);
    const selected = quizSession.answers[q.id];
    const letters = ['A', 'B', 'C', 'D'];

    return `
      ${bannerHtml}

      <div class="quiz-shell">
        <div class="card card-padding" style="margin-bottom: var(--space-4);">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-3);">
            <div>
              <span class="badge badge-primary">${escapeHtml(q.difficulty || 'Medium')}</span>
              <span class="text-muted" style="font-size: var(--text-xs); margin-left: 8px;">
                Question ${quizSession.currentIndex + 1} of ${total} (${answeredCount} answered)
              </span>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
              ${
                quizSession.timerEnabled
                  ? `<span class="badge ${quizSession.secondsLeft <= 20 ? 'badge-danger' : 'badge-neutral'}" id="quiz-timer-badge">
                       <i data-lucide="clock" class="icon-sm" aria-hidden="true"></i>
                       <span>${formatTimer(quizSession.secondsLeft)}</span>
                     </span>`
                  : ''
              }
              <button type="button" class="btn btn-ghost btn-sm" id="quiz-exit-btn">Exit</button>
            </div>
          </div>

          <div class="progress-track" style="margin-bottom: var(--space-4);">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>

          <div class="quiz-nav-dots" aria-label="Question navigator">
            ${quizSession.questions
              .map((item, idx) => {
                const isCur = idx === quizSession.currentIndex;
                const isAns = quizSession.answers[item.id] !== undefined;
                return `
                  <button
                    type="button"
                    class="quiz-dot ${isCur ? 'is-current' : ''} ${isAns ? 'is-answered' : ''}"
                    data-jump-q="${idx}"
                    aria-label="Go to question ${idx + 1}${isAns ? ' (answered)' : ''}"
                  >${idx + 1}</button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="card card-padding">
          <h2 style="font-size: var(--text-xl); line-height: 1.45; margin-bottom: var(--space-5);">
            ${escapeHtml(q.question)}
          </h2>

          <div style="display: grid; gap: var(--space-3); margin-bottom: var(--space-6);" role="radiogroup" aria-label="Answer options">
            ${q.options
              .map((opt, idx) => {
                const isSelected = selected === idx;
                return `
                  <button
                    type="button"
                    class="quiz-option ${isSelected ? 'is-selected' : ''}"
                    data-select-opt="${idx}"
                    role="radio"
                    aria-checked="${isSelected}"
                  >
                    <span class="quiz-option-letter">${letters[idx]}</span>
                    <span style="font-size: var(--text-sm); font-weight: 500;">${escapeHtml(opt)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3);">
            <button type="button" class="btn btn-secondary" id="quiz-prev-btn" ${quizSession.currentIndex === 0 ? 'disabled' : ''}>
              <i data-lucide="arrow-left" class="icon-sm" aria-hidden="true"></i>
              <span>Previous</span>
            </button>

            <div style="display: flex; gap: var(--space-2);">
              ${
                quizSession.currentIndex < total - 1
                  ? `<button type="button" class="btn btn-secondary" id="quiz-next-btn">
                       <span>Next</span>
                       <i data-lucide="arrow-right" class="icon-sm" aria-hidden="true"></i>
                     </button>`
                  : ''
              }
              <button type="button" class="btn btn-primary" id="quiz-submit-btn">
                <i data-lucide="check-circle-2" class="icon-sm" aria-hidden="true"></i>
                <span>Submit Quiz</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Results Phase
  const total = quizSession.questions.length;
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  quizSession.questions.forEach((q) => {
    const ans = quizSession.answers[q.id];
    if (ans === undefined) unanswered += 1;
    else if (ans === q.correctIndex) correct += 1;
    else wrong += 1;
  });

  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  const reviewQuestions = quizSession.wrongOnlyFilter
    ? quizSession.questions.filter((q) => quizSession.answers[q.id] !== q.correctIndex)
    : quizSession.questions;

  const letters = ['A', 'B', 'C', 'D'];

  return `
    ${bannerHtml}

    <div class="quiz-shell">
      <div class="card card-padding" style="margin-bottom: var(--space-5);">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-5);">
          <div style="display: flex; align-items: center; gap: var(--space-5); flex-wrap: wrap;">
            <svg width="116" height="116" viewBox="0 0 116 116" aria-label="Quiz score ${percentage}%">
              <circle cx="58" cy="58" r="${radius}" fill="none" stroke="var(--color-border)" stroke-width="10" />
              <circle
                cx="58" cy="58" r="${radius}"
                fill="none"
                stroke="${percentage >= 70 ? 'var(--color-success)' : percentage >= 40 ? 'var(--color-primary)' : 'var(--color-warning)'}"
                stroke-width="10"
                stroke-linecap="round"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${offset}"
                transform="rotate(-90 58 58)"
              />
              <text x="58" y="63" text-anchor="middle" font-family="var(--font-heading)" font-size="22" font-weight="800" fill="var(--color-text)">
                ${percentage}%
              </text>
            </svg>

            <div>
              <h1 class="page-title" style="margin-bottom: 6px;">Quiz Complete</h1>
              <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
                ${escapeHtml(mat.title)} • Completed in ${formatTimer(quizSession.elapsedSeconds)}
              </p>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <span class="badge badge-success">Correct: ${correct}</span>
                <span class="badge badge-danger">Wrong: ${wrong}</span>
                ${unanswered > 0 ? `<span class="badge badge-neutral">Unanswered: ${unanswered}</span>` : ''}
              </div>
            </div>
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-secondary" id="quiz-retry-btn">
              <i data-lucide="rotate-ccw" class="icon-sm" aria-hidden="true"></i>
              <span>Retry Quiz</span>
            </button>
            ${
              wrong + unanswered > 0
                ? `<button type="button" class="btn btn-primary" id="quiz-review-wrong-btn">
                     ${quizSession.wrongOnlyFilter ? 'Show All Answers' : `Review Wrong (${wrong + unanswered})`}
                   </button>`
                : ''
            }
          </div>
        </div>
      </div>

      <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-3);">
        ${quizSession.wrongOnlyFilter ? 'Missed Questions Review' : 'Detailed Answer Review'}
      </h2>

      <div style="display: grid; gap: var(--space-4);">
        ${reviewQuestions
          .map((q) => {
            const userAns = quizSession.answers[q.id];
            const isCorrect = userAns === q.correctIndex;
            return `
              <article class="card card-padding">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: var(--space-3);">
                  <h3 style="font-size: var(--text-base); line-height: 1.45;">${escapeHtml(q.question)}</h3>
                  <span class="badge ${isCorrect ? 'badge-success' : 'badge-danger'}">
                    ${isCorrect ? 'Correct' : userAns === undefined ? 'Unanswered' : 'Incorrect'}
                  </span>
                </div>

                <div style="display: grid; gap: 6px; margin-bottom: var(--space-3);">
                  ${q.options
                    .map((opt, idx) => {
                      const isRightOpt = idx === q.correctIndex;
                      const isUserWrong = idx === userAns && !isCorrect;
                      let style = 'padding: 9px 12px; border-radius: var(--radius-sm); font-size: var(--text-sm); border: 1px solid var(--color-border);';
                      if (isRightOpt) {
                        style = 'padding: 9px 12px; border-radius: var(--radius-sm); font-size: var(--text-sm); border: 1px solid var(--color-success-border); background: var(--color-success-bg); font-weight: 600;';
                      } else if (isUserWrong) {
                        style = 'padding: 9px 12px; border-radius: var(--radius-sm); font-size: var(--text-sm); border: 1px solid var(--color-danger-border); background: var(--color-danger-bg);';
                      }
                      return `
                        <div style="${style}">
                          <strong>${letters[idx]}.</strong> ${escapeHtml(opt)}
                          ${isRightOpt ? ' <span class="badge badge-success" style="margin-left: 6px;">Correct Answer</span>' : ''}
                          ${isUserWrong ? ' <span class="badge badge-danger" style="margin-left: 6px;">Your Choice</span>' : ''}
                        </div>
                      `;
                    })
                    .join('')}
                </div>

                <div style="padding: 10px 12px; background: var(--color-surface-subtle); border-radius: var(--radius-sm); font-size: var(--text-xs); color: var(--color-text-secondary);">
                  <strong>Explanation:</strong> ${escapeHtml(q.explanation)}
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

export function bindQuizEvents(container, rerender) {
  const mat = getActiveMaterial();
  const pool = getQuizPool(mat);

  if (state.user && mat?.isSavedCloud && (mat.isSummaryOnly || !state.cloudProgressLoadedIds.has(mat.id))) {
    Promise.all([
      mat.isSummaryOnly ? ensureFullMaterialLoaded(mat.id) : Promise.resolve(mat),
      loadCloudMaterialProgress(mat.id)
    ])
      .then(() => {
        if (container.isConnected && quizSession.phase === 'setup') {
          rerender();
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }

  const matSel = container.querySelector('#quiz-mat-select');
  if (matSel) {
    matSel.addEventListener('change', () => {
      setActiveMaterial(matSel.value);
      quizSession.phase = 'setup';
      rerender();
    });
  }

  if (pool.length === 0) return;

  const finishQuiz = () => {
    stopTimer();
    let correct = 0;
    quizSession.questions.forEach((q) => {
      if (quizSession.answers[q.id] === q.correctIndex) correct += 1;
    });
    const total = quizSession.questions.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    saveQuizScore({
      materialId: mat.id,
      title: mat.title,
      score: correct,
      total,
      percentage,
      date: new Date().toISOString()
    });
    if (state.user && mat?.isSavedCloud) {
      const flashcardStatus = {};
      (mat.flashcards || []).forEach((c) => {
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
          delayMs: 250,
          onSynced: () => {
            showToast({ title: 'Quiz score synced', type: 'success', duration: 1800 });
          },
          onError: () => {
            showToast({ title: 'Could not sync quiz score', message: 'Score kept in this session.', type: 'warning', duration: 2400 });
          }
        }
      );
    }
    quizSession.phase = 'results';
    quizSession.wrongOnlyFilter = false;
    rerender();
  };

  if (quizSession.phase === 'setup') {
    const diffSel = container.querySelector('#quiz-diff-select');
    if (diffSel) {
      diffSel.addEventListener('change', () => {
        quizSession.difficulty = diffSel.value;
        rerender();
      });
    }

    const countSel = container.querySelector('#quiz-count-select');
    if (countSel) {
      countSel.addEventListener('change', () => {
        quizSession.count = Number(countSel.value);
      });
    }

    const timerToggle = container.querySelector('#quiz-timer-toggle');
    if (timerToggle) {
      timerToggle.addEventListener('change', () => {
        quizSession.timerEnabled = timerToggle.checked;
      });
    }

    const startBtn = container.querySelector('#start-quiz-btn');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        const filtered =
          quizSession.difficulty === 'All'
            ? pool
            : pool.filter((q) => (q.difficulty || 'Medium').toLowerCase() === quizSession.difficulty.toLowerCase());
        const chosen = filtered.slice(0, quizSession.count);
        if (chosen.length === 0) return;

        quizSession.questions = chosen;
        quizSession.answers = {};
        quizSession.currentIndex = 0;
        quizSession.elapsedSeconds = 0;
        quizSession.secondsLeft = chosen.length * 45;
        quizSession.phase = 'active';
        rerender();

        stopTimer();
        timerInterval = setInterval(() => {
          quizSession.elapsedSeconds += 1;
          if (quizSession.timerEnabled) {
            quizSession.secondsLeft = Math.max(0, quizSession.secondsLeft - 1);
            const badge = document.getElementById('quiz-timer-badge');
            if (badge) {
              const span = badge.querySelector('span');
              if (span) span.textContent = formatTimer(quizSession.secondsLeft);
              if (quizSession.secondsLeft <= 20) {
                badge.classList.remove('badge-neutral');
                badge.classList.add('badge-danger');
              }
            }
            if (quizSession.secondsLeft === 0) {
              showToast({ title: 'Time is up!', message: 'Submitting your quiz automatically.', type: 'warning' });
              finishQuiz();
            }
          }
        }, 1000);
      });
    }
  } else if (quizSession.phase === 'active') {
    const q = quizSession.questions[quizSession.currentIndex];

    container.querySelectorAll('[data-select-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizSession.answers[q.id] = Number(btn.getAttribute('data-select-opt'));
        rerender();
      });
    });

    container.querySelectorAll('[data-jump-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizSession.currentIndex = Number(btn.getAttribute('data-jump-q'));
        rerender();
      });
    });

    const prevBtn = container.querySelector('#quiz-prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (quizSession.currentIndex > 0) {
          quizSession.currentIndex -= 1;
          rerender();
        }
      });
    }

    const nextBtn = container.querySelector('#quiz-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (quizSession.currentIndex < quizSession.questions.length - 1) {
          quizSession.currentIndex += 1;
          rerender();
        }
      });
    }

    const exitBtn = container.querySelector('#quiz-exit-btn');
    if (exitBtn) {
      exitBtn.addEventListener('click', () => {
        stopTimer();
        quizSession.phase = 'setup';
        rerender();
      });
    }

    const submitBtn = container.querySelector('#quiz-submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        const unanswered = quizSession.questions.length - Object.keys(quizSession.answers).length;
        if (unanswered > 0) {
          openModal({
            title: 'Submit with unanswered questions?',
            bodyHtml: `<p class="text-secondary">You still have <strong>${unanswered}</strong> unanswered question${
              unanswered > 1 ? 's' : ''
            }. Unanswered questions will be marked incorrect. Continue?</p>`,
            confirmText: 'Submit Anyway',
            cancelText: 'Keep Reviewing',
            onConfirm: () => finishQuiz()
          });
        } else {
          finishQuiz();
        }
      });
    }
  } else {
    const retryBtn = container.querySelector('#quiz-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        quizSession.phase = 'setup';
        rerender();
      });
    }

    const reviewWrongBtn = container.querySelector('#quiz-review-wrong-btn');
    if (reviewWrongBtn) {
      reviewWrongBtn.addEventListener('click', () => {
        quizSession.wrongOnlyFilter = !quizSession.wrongOnlyFilter;
        rerender();
      });
    }
  }

  return () => stopTimer();
}
