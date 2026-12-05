/**
 * StudyGenius AI — AI Notes Page
 * Reads the active generated material when selected, otherwise falls back to sample notes.
 */

import {
  state,
  getAllMaterials,
  getActiveMaterial,
  isGeneratedMaterial,
  setActiveMaterial,
  setLanguage,
  escapeHtml,
  renderStudyBanner
} from '../state.js';
import { SAMPLE_MATERIALS } from '../data/materials.js';
import { SAMPLE_NOTES } from '../data/notes.js';
import { showToast } from '../components/toast.js';
import { ensureFullMaterialLoaded, loadCloudMaterialProgress } from '../db.js';

const notesUi = {
  fontSize: 'md', // 'sm' | 'md' | 'lg'
  highlightOn: true,
  quickRevisionOpen: true,
  activeSection: 'sec-summary'
};

function applyHighlights(text, terms, enabled) {
  const safe = escapeHtml(text);
  if (!enabled || !terms || !terms.length) return safe;
  const escapedTerms = [
    ...new Set(
      terms
        .filter((t) => typeof t === 'string' && t.trim().length >= 3)
        .map((t) => t.trim())
    )
  ]
    .sort((a, b) => b.length - a.length)
    .map((t) => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!escapedTerms.length) return safe;
  return safe.replace(new RegExp(`(${escapedTerms.join('|')})`, 'gi'), '<mark class="key-term">$1</mark>');
}

function resolveNoteData(mat) {
  if (isGeneratedMaterial(mat)) {
    const n = mat.notes || {};
    const hasContent =
      Boolean(n.summary) ||
      (n.keyConcepts?.length || 0) > 0 ||
      (n.definitions?.length || 0) > 0 ||
      (n.examPoints?.length || 0) > 0;

    if (mat.options?.notes === false || !hasContent) {
      return null;
    }

    const derivedTerms = [
      ...(n.keyConcepts || []).map((c) => c.term),
      ...(n.definitions || []).map((d) => d.term)
    ].slice(0, 8);

    return {
      title: mat.title,
      subtitle: `${mat.sourceType} • ${mat.sourceLabel}`,
      summary: n.summary || '',
      keyConcepts: n.keyConcepts || [],
      definitions: n.definitions || [],
      examPoints: n.examPoints || [],
      quickRevision: n.quickRevision || [],
      highlightTerms: derivedTerms
    };
  }

  const noteBundle = SAMPLE_NOTES[mat.id] || SAMPLE_NOTES[SAMPLE_MATERIALS[0].id];
  return noteBundle.translations[state.language] || noteBundle.translations.en;
}

function buildPlainExport(note, mat, ext) {
  const originTag = isGeneratedMaterial(mat) ? 'AI-Generated Study Notes' : 'Demo Mode Sample Content';
  if (ext === 'md') {
    return [
      `# ${note.title}`,
      `> ${note.subtitle}`,
      `> Source: ${mat.sourceType} (${mat.sourceLabel}) | ${originTag}`,
      '',
      `## Summary`,
      note.summary,
      '',
      `## Key Concepts`,
      ...note.keyConcepts.map((c) => `- **${c.term}**: ${c.detail}`),
      '',
      `## Important Definitions`,
      ...note.definitions.map((d) => `- **${d.term}**: ${d.definition}`),
      '',
      `## Exam-Important Points`,
      ...note.examPoints.map((p) => `- ${p}`),
      '',
      `## Quick Revision`,
      ...note.quickRevision.map((q) => `- ${q}`)
    ].join('\n');
  }

  return [
    `${note.title.toUpperCase()}`,
    `${note.subtitle}`,
    `Source: ${mat.sourceType} (${mat.sourceLabel}) | ${originTag}`,
    '====================================================',
    '',
    'SUMMARY',
    note.summary,
    '',
    'KEY CONCEPTS',
    ...note.keyConcepts.map((c, i) => `${i + 1}. ${c.term}: ${c.detail}`),
    '',
    'IMPORTANT DEFINITIONS',
    ...note.definitions.map((d) => `* ${d.term}: ${d.definition}`),
    '',
    'EXAM-IMPORTANT POINTS',
    ...note.examPoints.map((p) => `- ${p}`),
    '',
    'QUICK REVISION',
    ...note.quickRevision.map((q) => `-> ${q}`)
  ].join('\n');
}

function triggerDownload(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function renderNotesPage() {
  const materials = getAllMaterials();
  const mat = getActiveMaterial();
  const isGen = isGeneratedMaterial(mat);
  const note = resolveNoteData(mat);

  const bannerHtml = renderStudyBanner({
    isGenerated: isGen,
    detail: isGen
      ? `Source: ${mat.sourceLabel}`
      : 'Showing prepared sample structured notes.'
  });

  const headerHtml = `
    <div class="page-header no-print">
      <div>
        <h1 class="page-title">AI Structured Notes</h1>
        <p class="page-subtitle">Read, highlight, export, or jump directly into flashcards, quiz, and chat.</p>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <label for="notes-material-select" class="sr-only">Select study material</label>
        <select id="notes-material-select" class="select" style="width: auto; min-width: 220px;">
          ${materials
            .map(
              (m) =>
                `<option value="${m.id}" ${m.id === mat.id ? 'selected' : ''}>${
                  m.isGenerated ? '★ ' : ''
                }${escapeHtml(m.title)} (${escapeHtml(m.sourceType)})</option>`
            )
            .join('')}
        </select>
        <a href="#/flashcards" class="btn btn-soft btn-sm">Flashcards →</a>
        <a href="#/quiz" class="btn btn-secondary btn-sm">Quiz →</a>
      </div>
    </div>
  `;

  if (mat?.isSavedCloud && mat?.isSummaryOnly) {
    return `
      ${bannerHtml}
      ${headerHtml}
      <div class="card card-padding" style="text-align: center; padding: var(--space-8);">
        <p class="text-secondary">Loading saved study notes...</p>
      </div>
    `;
  }

  if (!note) {
    return `
      ${bannerHtml}
      ${headerHtml}
      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="file-x" class="icon-xl" aria-hidden="true"></i>
        </div>
        <h3>Notes Were Not Generated for This Pack</h3>
        <p>The "AI Notes" option was unchecked when generating <strong>${escapeHtml(mat.title)}</strong>.</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
          <a href="#/upload" class="btn btn-primary">Create New Pack with Notes</a>
          <a href="#/flashcards" class="btn btn-secondary">Open Flashcards</a>
        </div>
      </div>
    `;
  }

  const terms = note.highlightTerms || [];

  return `
    ${bannerHtml}
    ${headerHtml}

    <!-- Notes Toolbar -->
    <div class="notes-toolbar no-print" role="toolbar" aria-label="Notes actions">
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="btn btn-secondary btn-sm" id="notes-copy-btn">
          <i data-lucide="copy" class="icon-sm" aria-hidden="true"></i>
          <span>Copy</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="notes-dl-md-btn">
          <i data-lucide="download" class="icon-sm" aria-hidden="true"></i>
          <span>Download .md</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="notes-dl-txt-btn">
          <i data-lucide="file-down" class="icon-sm" aria-hidden="true"></i>
          <span>.txt</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="notes-print-btn">
          <i data-lucide="printer" class="icon-sm" aria-hidden="true"></i>
          <span>Print</span>
        </button>
      </div>

      <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
        ${
          isGen
            ? `<span class="badge badge-primary">Language: ${escapeHtml((mat.language || 'en').toUpperCase())}</span>`
            : `<div style="display: flex; align-items: center; gap: 6px;">
                 <label for="notes-lang-select" class="text-muted" style="font-size: var(--text-xs); font-weight: 600;">Language:</label>
                 <select id="notes-lang-select" class="select" style="width: auto; padding: 6px 10px; font-size: var(--text-xs);">
                   <option value="en" ${state.language === 'en' ? 'selected' : ''}>English</option>
                   <option value="hi" ${state.language === 'hi' ? 'selected' : ''}>Hindi (Sample)</option>
                   <option value="mr" ${state.language === 'mr' ? 'selected' : ''}>Marathi (Sample)</option>
                 </select>
               </div>`
        }

        <div class="tabs-bar" role="group" aria-label="Font size">
          ${['sm', 'md', 'lg']
            .map(
              (sz) => `
              <button
                type="button"
                class="tab-btn"
                style="padding: 4px 10px; font-size: var(--text-xs);"
                aria-pressed="${notesUi.fontSize === sz}"
                aria-selected="${notesUi.fontSize === sz}"
                data-font-size="${sz}"
              >${sz.toUpperCase()}</button>
            `
            )
            .join('')}
        </div>

        <button
          type="button"
          class="chip ${notesUi.highlightOn ? 'active' : ''}"
          id="notes-highlight-btn"
          aria-pressed="${notesUi.highlightOn}"
        >
          <i data-lucide="highlighter" class="icon-sm" aria-hidden="true"></i>
          <span>Highlights</span>
        </button>
      </div>
    </div>

    <div class="notes-layout">
      <!-- Table of Contents Rail -->
      <aside class="card notes-toc-rail no-print" aria-label="Table of contents">
        <div style="font-size: var(--text-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-muted); margin-bottom: var(--space-3);">
          On This Page
        </div>
        <nav style="display: flex; flex-direction: column; gap: 2px;">
          ${[
            ['sec-summary', 'Summary'],
            ['sec-concepts', 'Key Concepts'],
            ['sec-definitions', 'Important Definitions'],
            ['sec-exam', 'Exam-Important Points'],
            ['sec-revision', 'Quick Revision']
          ]
            .map(
              ([id, label]) => `
              <button type="button" class="toc-link ${notesUi.activeSection === id ? 'active' : ''}" data-toc-target="${id}">
                ${label}
              </button>
            `
            )
            .join('')}
        </nav>
      </aside>

      <!-- Editor Document -->
      <article class="card notes-editor font-${notesUi.fontSize} ${notesUi.highlightOn ? 'notes-highlight-active' : ''}">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: var(--space-3);">
          <span class="badge badge-primary">${escapeHtml(mat.subject)}</span>
          <span class="badge badge-neutral">
            <i data-lucide="paperclip" class="icon-sm" aria-hidden="true"></i>
            ${escapeHtml(mat.sourceType)}: ${escapeHtml(mat.sourceLabel)}
          </span>
          ${
            !isGen && state.language !== 'en'
              ? '<span class="badge badge-purple">Prepared Sample Translation Only</span>'
              : ''
          }
        </div>

        <h2 style="font-size: clamp(1.35rem, 2.5vw, 1.85rem); margin-bottom: 6px;">${escapeHtml(note.title)}</h2>
        <p class="text-secondary" style="margin-bottom: var(--space-4);">${escapeHtml(note.subtitle)}</p>

        <section id="sec-summary" class="notes-section" style="border-top: none; padding-top: 0; margin-top: 0;">
          <h2><i data-lucide="align-left" class="icon" style="color: var(--color-primary);" aria-hidden="true"></i> Summary</h2>
          <p style="line-height: 1.75; color: var(--color-text-secondary);">
            ${applyHighlights(note.summary, terms, notesUi.highlightOn)}
          </p>
        </section>

        <section id="sec-concepts" class="notes-section">
          <h2><i data-lucide="lightbulb" class="icon" style="color: var(--color-warning);" aria-hidden="true"></i> Key Concepts</h2>
          <div style="display: grid; gap: var(--space-3);">
            ${note.keyConcepts
              .map(
                (c) => `
                <div style="padding: var(--space-4); background: var(--color-surface-subtle); border-radius: var(--radius-md); border: 1px solid var(--color-border);">
                  <h3 style="font-size: var(--text-base); margin-bottom: 6px;">${escapeHtml(c.term)}</h3>
                  <p class="text-secondary" style="line-height: 1.65;">
                    ${applyHighlights(c.detail, terms, notesUi.highlightOn)}
                  </p>
                </div>
              `
              )
              .join('')}
          </div>
        </section>

        <section id="sec-definitions" class="notes-section">
          <h2><i data-lucide="book-marked" class="icon" style="color: var(--color-purple);" aria-hidden="true"></i> Important Definitions</h2>
          <dl style="display: grid; gap: var(--space-3);">
            ${note.definitions
              .map(
                (d) => `
                <div style="padding-left: var(--space-4); border-left: 3px solid var(--color-primary);">
                  <dt style="font-weight: 700; margin-bottom: 3px;">${escapeHtml(d.term)}</dt>
                  <dd class="text-secondary" style="margin: 0; line-height: 1.6;">
                    ${applyHighlights(d.definition, terms, notesUi.highlightOn)}
                  </dd>
                </div>
              `
              )
              .join('')}
          </dl>
        </section>

        <section id="sec-exam" class="notes-section">
          <h2><i data-lucide="star" class="icon" style="color: var(--color-success);" aria-hidden="true"></i> Exam-Important Points</h2>
          <ul style="display: grid; gap: 10px;">
            ${note.examPoints
              .map(
                (pt) => `
                <li style="display: flex; align-items: flex-start; gap: 10px;">
                  <i data-lucide="check-circle-2" class="icon-sm" style="color: var(--color-success); margin-top: 4px;" aria-hidden="true"></i>
                  <span style="line-height: 1.65;">${applyHighlights(pt, terms, notesUi.highlightOn)}</span>
                </li>
              `
              )
              .join('')}
          </ul>
        </section>

        <section id="sec-revision" class="quick-revision-box">
          <button
            type="button"
            id="quick-revision-toggle"
            aria-expanded="${notesUi.quickRevisionOpen}"
            style="width: 100%; display: flex; align-items: center; justify-content: space-between; padding: var(--space-4); font-family: var(--font-heading); font-weight: 700; color: var(--color-purple-text);"
          >
            <span style="display: flex; align-items: center; gap: 8px;">
              <i data-lucide="zap" class="icon" aria-hidden="true"></i>
              Quick Revision Cheat Sheet
            </span>
            <i data-lucide="${notesUi.quickRevisionOpen ? 'chevron-up' : 'chevron-down'}" class="icon" aria-hidden="true"></i>
          </button>
          <div id="quick-revision-body" ${notesUi.quickRevisionOpen ? '' : 'hidden'} style="padding: 0 var(--space-4) var(--space-4);">
            <ul style="display: grid; gap: 8px;">
              ${note.quickRevision
                .map(
                  (item) => `
                  <li style="font-size: var(--text-sm); display: flex; gap: 8px;">
                    <strong style="color: var(--color-purple-text);">•</strong>
                    <span>${escapeHtml(item)}</span>
                  </li>
                `
                )
                .join('')}
            </ul>
          </div>
        </section>
      </article>
    </div>
  `;
}

export function bindNotesEvents(container, rerender) {
  const mat = getActiveMaterial();
  const note = resolveNoteData(mat);

  if (state.user && mat?.isSavedCloud && mat?.isSummaryOnly) {
    Promise.all([ensureFullMaterialLoaded(mat.id), loadCloudMaterialProgress(mat.id)])
      .then(() => {
        if (container.isConnected) rerender();
      })
      .catch(() => {
        showToast({ title: 'Could not load saved notes', type: 'error' });
      });
  }

  const matSelect = container.querySelector('#notes-material-select');
  if (matSelect) {
    matSelect.addEventListener('change', () => {
      setActiveMaterial(matSelect.value);
      rerender();
    });
  }

  if (!note) return;

  const langSelect = container.querySelector('#notes-lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', () => {
      setLanguage(langSelect.value);
      showToast({
        title: 'Sample language switched',
        message: 'Showing prepared sample translation text.',
        type: 'info',
        duration: 2400
      });
      rerender();
    });
  }

  container.querySelectorAll('[data-font-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      notesUi.fontSize = btn.getAttribute('data-font-size');
      rerender();
    });
  });

  const hlBtn = container.querySelector('#notes-highlight-btn');
  if (hlBtn) {
    hlBtn.addEventListener('click', () => {
      notesUi.highlightOn = !notesUi.highlightOn;
      rerender();
    });
  }

  const revToggle = container.querySelector('#quick-revision-toggle');
  if (revToggle) {
    revToggle.addEventListener('click', () => {
      notesUi.quickRevisionOpen = !notesUi.quickRevisionOpen;
      rerender();
    });
  }

  container.querySelectorAll('[data-toc-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toc-target');
      notesUi.activeSection = id;
      container.querySelectorAll('[data-toc-target]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const sec = document.getElementById(id);
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    });
  });

  const copyBtn = container.querySelector('#notes-copy-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = buildPlainExport(note, mat, 'txt');
      try {
        await navigator.clipboard.writeText(text);
        showToast({ title: 'Notes copied to clipboard', type: 'success' });
      } catch {
        showToast({ title: 'Copy failed', message: 'Browser blocked clipboard access.', type: 'warning' });
      }
    });
  }

  const dlMdBtn = container.querySelector('#notes-dl-md-btn');
  if (dlMdBtn) {
    dlMdBtn.addEventListener('click', () => {
      triggerDownload(`${mat.id}-notes.md`, buildPlainExport(note, mat, 'md'));
      showToast({ title: 'Downloaded Markdown (.md)', type: 'success' });
    });
  }

  const dlTxtBtn = container.querySelector('#notes-dl-txt-btn');
  if (dlTxtBtn) {
    dlTxtBtn.addEventListener('click', () => {
      triggerDownload(`${mat.id}-notes.txt`, buildPlainExport(note, mat, 'txt'));
      showToast({ title: 'Downloaded Text (.txt)', type: 'success' });
    });
  }

  const printBtn = container.querySelector('#notes-print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }
}
