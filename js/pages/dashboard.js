/**
 * StudyGenius AI — Dashboard Page
 */

import {
  state,
  getAllMaterials,
  setActiveMaterial,
  getSourceVisual,
  escapeHtml,
  renderStudyBanner
} from '../state.js';
import { SAMPLE_MATERIALS, WEEKLY_ACTIVITY_SAMPLE } from '../data/materials.js';
import { SAMPLE_FLASHCARDS } from '../data/flashcards.js';

export function renderDashboardPage() {
  const materials = getAllMaterials();
  const firstName = state.profile.name.split(' ')[0] || 'Student';
  const genCards = state.generatedMaterial?.flashcards?.length || 0;
  const totalCards = Object.values(SAMPLE_FLASHCARDS).reduce((acc, list) => acc + list.length, 0) + genCards;
  const knownCards = Object.values(state.flashcardProgress).filter((v) => v === 'known').length;
  const completedTasks = state.plannerTasks.filter((t) => t.completed).length;
  const maxMinutes = Math.max(...WEEKLY_ACTIVITY_SAMPLE.map((d) => d.minutes));

  const lastQuizLabel = state.lastQuizScore
    ? `${state.lastQuizScore.percentage}% (${state.lastQuizScore.score}/${state.lastQuizScore.total})`
    : '4 sample quizzes';

  return `
    ${renderStudyBanner({
      isGenerated: Boolean(state.generatedMaterial),
      detail: state.generatedMaterial
        ? 'Your latest AI-generated study pack is ready in Recent Study Materials.'
        : 'Overview stats & weekly chart combine sample study datasets with your local browser progress.'
    })}

    <div class="page-header">
      <div>
        <h1 class="page-title">Welcome back, ${escapeHtml(firstName)}</h1>
        <p class="page-subtitle">Pick up where you left off or turn new material into notes, flashcards, and quizzes.</p>
      </div>
      <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
        <a href="#/upload" class="btn btn-primary">
          <i data-lucide="plus" class="icon-sm" aria-hidden="true"></i>
          <span>New Study Material</span>
        </a>
        <a href="#/planner" class="btn btn-secondary">
          <i data-lucide="calendar-check" class="icon-sm" aria-hidden="true"></i>
          <span>Planner (${completedTasks}/${state.plannerTasks.length})</span>
        </a>
      </div>
    </div>

    <!-- Overview KPI Cards -->
    <section class="grid grid-4" aria-label="Study overview">
      <div class="card kpi-card">
        <div>
          <span class="text-muted" style="font-size: var(--text-xs); font-weight: 600;">Sample Materials</span>
          <div class="kpi-value">${SAMPLE_MATERIALS.length}</div>
          <span class="text-secondary" style="font-size: var(--text-xs);">PDF, DOCX, PPTX, YouTube</span>
        </div>
        <div class="kpi-icon" style="background: var(--color-info-bg); color: var(--color-primary);">
          <i data-lucide="book-open" class="icon" aria-hidden="true"></i>
        </div>
      </div>

      <div class="card kpi-card">
        <div>
          <span class="text-muted" style="font-size: var(--text-xs); font-weight: 600;">Flashcards Known</span>
          <div class="kpi-value">${knownCards} / ${totalCards}</div>
          <span class="text-secondary" style="font-size: var(--text-xs);">Saved in this browser</span>
        </div>
        <div class="kpi-icon" style="background: var(--color-purple-bg); color: var(--color-purple-text);">
          <i data-lucide="layers" class="icon" aria-hidden="true"></i>
        </div>
      </div>

      <div class="card kpi-card">
        <div>
          <span class="text-muted" style="font-size: var(--text-xs); font-weight: 600;">Last Quiz Score</span>
          <div class="kpi-value" style="font-size: ${state.lastQuizScore ? 'var(--text-xl)' : 'var(--text-lg)'};">${escapeHtml(lastQuizLabel)}</div>
          <span class="text-secondary" style="font-size: var(--text-xs);">${state.lastQuizScore ? escapeHtml(state.lastQuizScore.title) : 'Try an MCQ quiz'}</span>
        </div>
        <div class="kpi-icon" style="background: var(--color-success-bg); color: var(--color-success);">
          <i data-lucide="award" class="icon" aria-hidden="true"></i>
        </div>
      </div>

      <div class="card kpi-card">
        <div>
          <span class="text-muted" style="font-size: var(--text-xs); font-weight: 600;">Sample Study Streak</span>
          <div class="kpi-value">7 Days</div>
          <span class="text-secondary" style="font-size: var(--text-xs);">Goal: ${state.profile.dailyGoalMinutes} min/day</span>
        </div>
        <div class="kpi-icon" style="background: var(--color-warning-bg); color: var(--color-warning);">
          <i data-lucide="flame" class="icon" aria-hidden="true"></i>
        </div>
      </div>
    </section>

    <!-- Quick Action Cards -->
    <section style="margin-top: var(--space-5);" aria-label="Quick actions">
      <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-3);">Quick Actions</h2>
      <div class="grid grid-4">
        <a href="#/upload" class="card card-padding card-interactive" style="display: flex; align-items: center; gap: var(--space-3); color: inherit;">
          <div class="source-icon-pill" style="background: var(--color-info-bg); color: var(--color-primary);">
            <i data-lucide="upload-cloud" class="icon" aria-hidden="true"></i>
          </div>
          <div>
            <div style="font-weight: 600; font-size: var(--text-sm);">Upload Document</div>
            <div class="text-muted" style="font-size: var(--text-xs);">PDF, DOCX, PPTX</div>
          </div>
        </a>

        <a href="#/upload?tab=youtube" class="card card-padding card-interactive" style="display: flex; align-items: center; gap: var(--space-3); color: inherit;">
          <div class="source-icon-pill" style="background: var(--color-danger-bg); color: var(--color-danger);">
            <i data-lucide="video" class="icon" aria-hidden="true"></i>
          </div>
          <div>
            <div style="font-weight: 600; font-size: var(--text-sm);">YouTube Lecture</div>
            <div class="text-muted" style="font-size: var(--text-xs);">Paste video URL</div>
          </div>
        </a>

        <a href="#/flashcards" class="card card-padding card-interactive" style="display: flex; align-items: center; gap: var(--space-3); color: inherit;">
          <div class="source-icon-pill" style="background: var(--color-purple-bg); color: var(--color-purple-text);">
            <i data-lucide="layers" class="icon" aria-hidden="true"></i>
          </div>
          <div>
            <div style="font-weight: 600; font-size: var(--text-sm);">Practice Flashcards</div>
            <div class="text-muted" style="font-size: var(--text-xs);">3D flip & recall</div>
          </div>
        </a>

        <a href="#/quiz" class="card card-padding card-interactive" style="display: flex; align-items: center; gap: var(--space-3); color: inherit;">
          <div class="source-icon-pill" style="background: var(--color-success-bg); color: var(--color-success);">
            <i data-lucide="help-circle" class="icon" aria-hidden="true"></i>
          </div>
          <div>
            <div style="font-weight: 600; font-size: var(--text-sm);">Start MCQ Quiz</div>
            <div class="text-muted" style="font-size: var(--text-xs);">Timed or untimed</div>
          </div>
        </a>
      </div>
    </section>

    <!-- Recent Materials & Weekly Chart -->
    <div class="dashboard-split">
      <section class="card">
        <div class="card-header">
          <div>
            <h2 style="font-size: var(--text-lg);">Recent Study Materials</h2>
            <p class="text-muted" style="font-size: var(--text-xs);">Select any item to open its notes, flashcards, quiz, or chat.</p>
          </div>
          <a href="#/library" class="btn btn-ghost btn-sm">View all →</a>
        </div>
        <div class="card-body" style="display: flex; flex-direction: column; gap: var(--space-3);">
          ${materials.map((mat) => {
            const vis = getSourceVisual(mat.sourceType);
            return `
              <div class="material-row">
                <div style="display: flex; align-items: center; gap: var(--space-3); min-width: 0;">
                  <div class="source-icon-pill" style="background: ${vis.bg}; color: ${vis.color};">
                    <i data-lucide="${vis.icon}" class="icon" aria-hidden="true"></i>
                  </div>
                  <div style="min-width: 0;">
                    <div class="truncate" style="font-weight: 600; font-size: var(--text-sm);">
                      ${mat.isGenerated ? '<span class="badge badge-primary" style="margin-right: 6px; font-size: 10px;">Generated</span>' : ''}${escapeHtml(mat.title)}
                    </div>
                    <div class="text-muted" style="font-size: var(--text-xs);">
                      ${escapeHtml(mat.subject)} • ${escapeHtml(mat.sourceType)} • ${escapeHtml(mat.durationOrSize)}
                    </div>
                  </div>
                </div>
                <div style="display: flex; gap: 6px; flex-shrink: 0;">
                  <button type="button" class="btn btn-soft btn-sm" data-open-mat="${mat.id}" data-target="#/notes">Notes</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-open-mat="${mat.id}" data-target="#/quiz">Quiz</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <div style="display: flex; flex-direction: column; gap: var(--space-4);">
        <!-- Weekly Activity SVG/CSS Chart -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 style="font-size: var(--text-lg);">Weekly Study Activity</h2>
              <p class="text-muted" style="font-size: var(--text-xs);">Sample minutes studied (Mon–Sun)</p>
            </div>
            <span class="badge badge-neutral">Sample</span>
          </div>
          <div class="card-body">
            <div class="chart-wrapper">
              <div class="chart-bars" role="img" aria-label="Weekly study minutes bar chart">
                ${WEEKLY_ACTIVITY_SAMPLE.map((d) => {
                  const pct = Math.round((d.minutes / maxMinutes) * 100);
                  return `
                    <div class="chart-col" title="${d.day}: ${d.minutes} mins, ${d.cards} cards (sample)">
                      <span style="font-size: 11px; color: var(--color-text-secondary); font-weight: 600;">${d.minutes}m</span>
                      <div class="chart-bar-track">
                        <div class="chart-bar-fill" style="height: ${pct}%;"></div>
                      </div>
                      <span class="chart-day-label">${d.day}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </section>

        <!-- Learning Progress -->
        <section class="card">
          <div class="card-header">
            <h2 style="font-size: var(--text-lg);">Learning Progress (Sample)</h2>
          </div>
          <div class="card-body" style="display: flex; flex-direction: column; gap: var(--space-3);">
            ${SAMPLE_MATERIALS.map((mat) => `
              <div>
                <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); margin-bottom: 6px;">
                  <span style="font-weight: 600;">${escapeHtml(mat.subject)}</span>
                  <span class="text-muted">${mat.mastery}%</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width: ${mat.mastery}%;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    </div>
  `;
}

export function bindDashboardEvents(container, navigate) {
  container.querySelectorAll('[data-open-mat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const matId = btn.getAttribute('data-open-mat');
      const target = btn.getAttribute('data-target');
      setActiveMaterial(matId);
      navigate(target);
    });
  });
}

