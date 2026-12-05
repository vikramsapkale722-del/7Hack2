/**
 * StudyGenius AI — Create / Upload Page
 * Integrates with /api/extract/file, /api/extract/youtube, and /api/generate.
 * Keeps sample library fallback when backend is unreachable.
 */

import {
  state,
  setLanguage,
  setBackendOffline,
  saveGeneratedMaterialLocal,
  escapeHtml,
  renderStudyBanner,
  refreshIcons
} from '../state.js';
import {
  checkHealth,
  extractFile,
  extractYouTube,
  generateStudyMaterial,
  getFriendlyErrorMessage
} from '../api.js';
import { insertMaterialToCloud } from '../db.js';
import { showToast } from '../components/toast.js';

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_EXTS = ['pdf', 'docx', 'pptx'];

const uploadDraft = {
  tab: 'document', // 'document' | 'youtube' | 'text'
  file: null,      // { name, size, type, ext }
  rawFile: null,   // actual File object for FormData upload
  fileError: '',
  youtubeUrl: '',
  youtubeId: '',
  youtubeError: '',
  pastedText: '',
  textError: '',
  outputs: { notes: true, flashcards: true, quiz: true, chat: true },
  detailLevel: 'Standard',
  quizDifficulty: 'Medium',
  quizCount: '6',
  isGenerating: false,
  genStep: -1, // 0: Extracting, 1: Generating, 2: Validating/Saving, 3: Done
  elapsedSeconds: 0,
  youtubeHint: null, // { url, title } shown on Paste Text tab after "Paste transcript instead"
  requestError: '',
  requestErrorCode: '',
  pendingCloudSavePack: null,
  cloudSaveError: '',
  abortController: null,
  healthChecked: false
};

let elapsedTimer = null;

function stopElapsedTimer() {
  if (elapsedTimer) {
    clearInterval(elapsedTimer);
    elapsedTimer = null;
  }
}

function getButtonProgressLabel() {
  const sec = uploadDraft.elapsedSeconds;
  if (uploadDraft.genStep === 0) return `Extracting... ${sec}s`;
  if (uploadDraft.genStep === 2) return `Validating... ${sec}s`;
  return `Generating... ${sec}s`;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function parseYouTubeId(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname === '/watch') {
        id = url.searchParams.get('v') || '';
      } else if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/')) {
        id = url.pathname.split('/')[2] || '';
      }
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function renderUploadPage(queryParams) {
  if (queryParams?.get('tab') && ['document', 'youtube', 'text'].includes(queryParams.get('tab'))) {
    uploadDraft.tab = queryParams.get('tab');
  }

  return `
    ${
      state.backendOffline
        ? renderStudyBanner({
            isGenerated: false,
            detail: 'Start the Express server on port 3000 to generate live AI study packs, or browse sample materials in the Library.'
          })
        : ''
    }

    <div class="page-header">
      <div>
        <h1 class="page-title">Create Study Material</h1>
        <p class="page-subtitle">Upload a PDF/DOCX/PPTX, paste a captioned YouTube URL, or enter study text to generate notes, flashcards, quiz, and chat.</p>
      </div>
      <a href="#/library" class="btn btn-secondary">
        <i data-lucide="folder-kanban" class="icon-sm" aria-hidden="true"></i>
        <span>Browse Sample Library</span>
      </a>
    </div>

    <div class="upload-layout">
      <!-- Left: Source Input Card -->
      <section class="card card-padding">
        <div class="tabs-bar" role="tablist" aria-label="Study source type" style="margin-bottom: var(--space-5);">
          <button
            type="button"
            role="tab"
            class="tab-btn"
            id="tab-document"
            aria-selected="${uploadDraft.tab === 'document'}"
            aria-controls="panel-document"
            data-upload-tab="document"
            ${uploadDraft.isGenerating ? 'disabled' : ''}
          >
            <i data-lucide="file-up" class="icon-sm" aria-hidden="true"></i>
            <span>Upload Document</span>
          </button>
          <button
            type="button"
            role="tab"
            class="tab-btn"
            id="tab-youtube"
            aria-selected="${uploadDraft.tab === 'youtube'}"
            aria-controls="panel-youtube"
            data-upload-tab="youtube"
            ${uploadDraft.isGenerating ? 'disabled' : ''}
          >
            <i data-lucide="video" class="icon-sm" aria-hidden="true"></i>
            <span>YouTube Link</span>
          </button>
          <button
            type="button"
            role="tab"
            class="tab-btn"
            id="tab-text"
            aria-selected="${uploadDraft.tab === 'text'}"
            aria-controls="panel-text"
            data-upload-tab="text"
            ${uploadDraft.isGenerating ? 'disabled' : ''}
          >
            <i data-lucide="align-left" class="icon-sm" aria-hidden="true"></i>
            <span>Paste Text</span>
          </button>
        </div>

        <!-- Tab 1: Document -->
        <div id="panel-document" role="tabpanel" aria-labelledby="tab-document" ${uploadDraft.tab !== 'document' ? 'hidden' : ''}>
          <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: var(--space-4);">
            <span class="chip"><i data-lucide="file-text" class="icon-sm" aria-hidden="true"></i> PDF</span>
            <span class="chip"><i data-lucide="file-type" class="icon-sm" aria-hidden="true"></i> DOCX</span>
            <span class="chip"><i data-lucide="presentation" class="icon-sm" aria-hidden="true"></i> PPTX</span>
            <span class="badge badge-neutral">Max 25 MB</span>
          </div>

          <div
            class="dropzone"
            id="upload-dropzone"
            tabindex="0"
            role="button"
            aria-label="Drop a PDF, DOCX, or PPTX file here or press Enter to browse"
          >
            <input
              type="file"
              id="doc-file-input"
              accept=".pdf,.docx,.pptx"
              hidden
            />
            <div class="dropzone-icon">
              <i data-lucide="upload-cloud" class="icon-lg" aria-hidden="true"></i>
            </div>
            <h3 style="font-size: var(--text-base); margin-bottom: 6px;">Drag & drop your study file here</h3>
            <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
              Supported formats: PDF, DOCX, PPTX (up to 25 MB)
            </p>
            <button type="button" class="btn btn-secondary btn-sm" id="browse-file-btn">
              <i data-lucide="folder-open" class="icon-sm" aria-hidden="true"></i>
              <span>Browse Files</span>
            </button>
          </div>

          ${
            uploadDraft.fileError
              ? `<div class="form-error" style="margin-top: var(--space-3);" role="alert">
                   <i data-lucide="alert-circle" class="icon-sm" aria-hidden="true"></i>
                   <span>${escapeHtml(uploadDraft.fileError)}</span>
                 </div>`
              : ''
          }

          ${
            uploadDraft.file
              ? `
                <div class="file-preview-card">
                  <div style="display: flex; align-items: center; gap: var(--space-3); min-width: 0;">
                    <div class="source-icon-pill" style="background: var(--color-info-bg); color: var(--color-primary);">
                      <i data-lucide="file-check-2" class="icon" aria-hidden="true"></i>
                    </div>
                    <div style="min-width: 0;">
                      <div class="truncate" style="font-weight: 600; font-size: var(--text-sm);">${escapeHtml(uploadDraft.file.name)}</div>
                      <div class="text-muted" style="font-size: var(--text-xs);">
                        ${escapeHtml(uploadDraft.file.ext.toUpperCase())} • ${escapeHtml(formatFileSize(uploadDraft.file.size))}
                      </div>
                      <div class="text-muted" style="font-size: 11px; margin-top: 2px;">
                        Ready to upload to /api/extract/file (deleted immediately after extraction).
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-ghost btn-icon-sm" id="remove-file-btn" aria-label="Remove selected file" ${uploadDraft.isGenerating ? 'disabled' : ''}>
                    <i data-lucide="trash-2" class="icon-sm" style="color: var(--color-danger);" aria-hidden="true"></i>
                  </button>
                </div>
              `
              : ''
          }
        </div>

        <!-- Tab 2: YouTube -->
        <div id="panel-youtube" role="tabpanel" aria-labelledby="tab-youtube" ${uploadDraft.tab !== 'youtube' ? 'hidden' : ''}>
          <div class="form-group">
            <label for="yt-url-input" class="form-label">YouTube Video URL</label>
            <input
              type="url"
              id="yt-url-input"
              class="input ${uploadDraft.youtubeError ? 'is-invalid' : ''}"
              placeholder="https://www.youtube.com/watch?v=aircAruvnKk"
              value="${escapeHtml(uploadDraft.youtubeUrl)}"
            />
            <span class="form-hint">Supports youtube.com/watch?v=..., youtu.be/..., and shorts URLs with captions enabled.</span>
            ${
              uploadDraft.youtubeError
                ? `<div class="form-error" role="alert">
                     <i data-lucide="alert-circle" class="icon-sm" aria-hidden="true"></i>
                     <span>${escapeHtml(uploadDraft.youtubeError)}</span>
                   </div>`
                : ''
            }
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: var(--space-3); align-items: center;">
            <span class="text-muted" style="font-size: var(--text-xs);">Try sample URL:</span>
            <button type="button" class="chip" data-sample-yt="https://www.youtube.com/watch?v=aircAruvnKk">
              3Blue1Brown: Neural Networks
            </button>
            <button type="button" class="chip" data-sample-yt="https://youtu.be/eJ9Zjc-jdys">
              Cellular Respiration Lecture
            </button>
          </div>

          ${
            uploadDraft.youtubeId
              ? `
                <div class="yt-preview-card">
                  <div class="yt-thumb-box">
                    <img
                      src="https://img.youtube.com/vi/${escapeHtml(uploadDraft.youtubeId)}/hqdefault.jpg"
                      alt="YouTube video thumbnail preview"
                      id="yt-thumb-img"
                    />
                    <div id="yt-thumb-fallback" hidden style="width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: var(--color-text-muted); font-size: 11px; padding: 8px; text-align: center;">
                      <i data-lucide="video" class="icon-lg" style="color: var(--color-danger);" aria-hidden="true"></i>
                      <span>Thumbnail offline fallback</span>
                    </div>
                  </div>
                  <div style="min-width: 0;">
                    <span class="badge badge-success" style="margin-bottom: 6px;">Valid YouTube URL</span>
                    <div style="font-weight: 600; font-size: var(--text-sm);">Parsed Video ID: <code>${escapeHtml(uploadDraft.youtubeId)}</code></div>
                    <p class="text-muted" style="font-size: var(--text-xs); margin-top: 4px;">
                      Transcript will be fetched via /api/extract/youtube when you generate.
                    </p>
                  </div>
                </div>
              `
              : ''
          }
        </div>

        <!-- Tab 3: Paste Text -->
        <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" ${uploadDraft.tab !== 'text' ? 'hidden' : ''}>
          ${
            uploadDraft.youtubeHint
              ? `
                <div style="padding: 10px 12px; margin-bottom: var(--space-3); border-radius: var(--radius-md); background: var(--color-info-bg); border: 1px solid var(--color-info-border); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                  <div style="font-size: var(--text-xs); color: var(--color-text-secondary); min-width: 0;">
                    <strong style="color: var(--color-primary);">YouTube source:</strong>
                    <span class="truncate">${escapeHtml(uploadDraft.youtubeHint.title || uploadDraft.youtubeHint.url)}</span>
                  </div>
                  <button type="button" class="btn btn-ghost btn-sm" id="clear-yt-hint-btn" style="font-size: 11px; padding: 2px 8px;">Dismiss</button>
                </div>
              `
              : ''
          }
          <div class="form-group">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
              <label for="paste-text-input" class="form-label">Paste Study Material or Lecture Notes</label>
              <button type="button" class="btn btn-ghost btn-sm" id="load-sample-text-btn">
                <i data-lucide="sparkles" class="icon-sm" aria-hidden="true"></i>
                <span>Load sample text</span>
              </button>
            </div>
            <textarea
              id="paste-text-input"
              class="textarea ${uploadDraft.textError ? 'is-invalid' : ''}"
              rows="8"
              placeholder="Paste at least 30 characters of textbook notes, lecture transcript, or key definitions..."
            >${escapeHtml(uploadDraft.pastedText)}</textarea>
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;" class="form-hint">
              <span id="text-length-hint">Minimum 30 characters required for AI generation.</span>
              <span id="text-counter">0 words • 0 characters</span>
            </div>
            ${
              uploadDraft.textError
                ? `<div class="form-error" role="alert">
                     <i data-lucide="alert-circle" class="icon-sm" aria-hidden="true"></i>
                     <span>${escapeHtml(uploadDraft.textError)}</span>
                   </div>`
                : ''
            }
          </div>
        </div>
      </section>

      <!-- Right: Output Configuration & Generate -->
      <aside class="card card-padding">
        <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-4);">Output Settings</h2>

        <div class="form-group" style="margin-bottom: var(--space-4);">
          <span class="form-label">Generate Formats</span>
          <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;">
            ${[
              ['notes', 'AI Notes'],
              ['flashcards', 'Flashcards'],
              ['quiz', 'MCQ Quiz'],
              ['chat', 'AI Chat']
            ]
              .map(
                ([key, label]) => `
                <label style="display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font-size: var(--text-sm); cursor: pointer;">
                  <input type="checkbox" data-output-opt="${key}" ${uploadDraft.outputs[key] ? 'checked' : ''} ${uploadDraft.isGenerating ? 'disabled' : ''} />
                  <span>${label}</span>
                </label>
              `
              )
              .join('')}
          </div>
        </div>

        <div class="grid grid-2" style="gap: var(--space-3); margin-bottom: var(--space-4);">
          <div class="form-group">
            <label for="opt-language" class="form-label">Language</label>
            <select id="opt-language" class="select" ${uploadDraft.isGenerating ? 'disabled' : ''}>
              <option value="en" ${state.language === 'en' ? 'selected' : ''}>English</option>
              <option value="hi" ${state.language === 'hi' ? 'selected' : ''}>Hindi</option>
              <option value="mr" ${state.language === 'mr' ? 'selected' : ''}>Marathi</option>
            </select>
          </div>

          <div class="form-group">
            <label for="opt-detail" class="form-label">Detail Level</label>
            <select id="opt-detail" class="select" ${uploadDraft.isGenerating ? 'disabled' : ''}>
              <option value="Brief" ${uploadDraft.detailLevel === 'Brief' ? 'selected' : ''}>Brief</option>
              <option value="Standard" ${uploadDraft.detailLevel === 'Standard' ? 'selected' : ''}>Standard</option>
              <option value="Detailed" ${uploadDraft.detailLevel === 'Detailed' ? 'selected' : ''}>Detailed</option>
            </select>
          </div>
        </div>

        <div class="grid grid-2" style="gap: var(--space-3); margin-bottom: var(--space-5);">
          <div class="form-group">
            <label for="opt-difficulty" class="form-label">Quiz Difficulty</label>
            <select id="opt-difficulty" class="select" ${uploadDraft.isGenerating ? 'disabled' : ''}>
              <option value="Easy" ${uploadDraft.quizDifficulty === 'Easy' ? 'selected' : ''}>Easy</option>
              <option value="Medium" ${uploadDraft.quizDifficulty === 'Medium' ? 'selected' : ''}>Medium</option>
              <option value="Hard" ${uploadDraft.quizDifficulty === 'Hard' ? 'selected' : ''}>Hard</option>
            </select>
          </div>

          <div class="form-group">
            <label for="opt-qcount" class="form-label">Question Count</label>
            <select id="opt-qcount" class="select" ${uploadDraft.isGenerating ? 'disabled' : ''}>
              <option value="5" ${uploadDraft.quizCount === '5' ? 'selected' : ''}>5 Questions</option>
              <option value="6" ${uploadDraft.quizCount === '6' ? 'selected' : ''}>6 Questions</option>
              <option value="10" ${uploadDraft.quizCount === '10' ? 'selected' : ''}>10 Questions</option>
            </select>
          </div>
        </div>

        <div style="display: flex; gap: var(--space-2); align-items: center;">
          <button
            type="button"
            class="btn btn-primary btn-lg"
            style="flex: 1;"
            id="generate-study-btn"
            ${uploadDraft.isGenerating ? 'disabled' : ''}
          >
            <i data-lucide="sparkles" class="icon" aria-hidden="true"></i>
            <span id="gen-btn-label">${uploadDraft.isGenerating ? escapeHtml(getButtonProgressLabel()) : 'Generate Study Material'}</span>
          </button>

          ${
            uploadDraft.isGenerating
              ? `<button type="button" class="btn btn-secondary btn-lg" id="cancel-generate-btn">Cancel</button>`
              : ''
          }
        </div>

        ${
          uploadDraft.pendingCloudSavePack
            ? `
              <div style="margin-top: var(--space-4); padding: var(--space-3); border-radius: var(--radius-md); background: var(--color-warning-bg, var(--color-danger-bg)); border: 1px solid var(--color-warning, var(--color-danger-border));" role="alert">
                <div style="display: flex; align-items: flex-start; gap: 8px; font-size: var(--text-sm); font-weight: 600;">
                  <i data-lucide="cloud-off" class="icon-sm" style="margin-top: 2px;" aria-hidden="true"></i>
                  <span>Could not save "${escapeHtml(uploadDraft.pendingCloudSavePack.title)}" to your cloud library${
                    uploadDraft.cloudSaveError ? `: ${escapeHtml(uploadDraft.cloudSaveError)}` : '.'
                  } Your local copy is safe in this browser.</span>
                </div>
                <div style="display: flex; gap: 8px; margin-top: var(--space-3); flex-wrap: wrap;">
                  <button type="button" class="btn btn-primary btn-sm" id="retry-cloud-save-btn">
                    <i data-lucide="rotate-cw" class="icon-sm" aria-hidden="true"></i>
                    <span>Retry Cloud Save</span>
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" id="open-local-pack-btn">Open Local Copy</button>
                </div>
              </div>
            `
            : ''
        }

        ${
          uploadDraft.requestError
            ? `
              <div style="margin-top: var(--space-4); padding: var(--space-3); border-radius: var(--radius-md); background: var(--color-danger-bg); border: 1px solid var(--color-danger-border);" role="alert">
                <div style="display: flex; align-items: flex-start; gap: 8px; color: var(--color-danger); font-size: var(--text-sm); font-weight: 600;">
                  <i data-lucide="alert-triangle" class="icon-sm" style="margin-top: 2px;" aria-hidden="true"></i>
                  <span>${escapeHtml(uploadDraft.requestError)}</span>
                </div>
                <div style="display: flex; gap: 8px; margin-top: var(--space-3); flex-wrap: wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" id="retry-generate-btn">
                    <i data-lucide="rotate-cw" class="icon-sm" aria-hidden="true"></i>
                    <span>Retry</span>
                  </button>
                  ${
                    uploadDraft.requestErrorCode === 'NO_CAPTIONS' || uploadDraft.requestErrorCode === 'YOUTUBE_FETCH_FAILED'
                      ? `<button type="button" class="btn btn-primary btn-sm" id="paste-transcript-instead-btn">
                           <i data-lucide="align-left" class="icon-sm" aria-hidden="true"></i>
                           <span>Paste transcript instead</span>
                         </button>`
                      : ''
                  }
                  <a href="#/library" class="btn btn-ghost btn-sm">Use Sample Library</a>
                </div>
              </div>
            `
            : ''
        }

        <div id="gen-progress-box" ${uploadDraft.isGenerating ? '' : 'hidden'}>
          <div class="gen-stepper">
            ${[
              uploadDraft.tab === 'text' ? 'Preparing study text' : 'Extracting text from source',
              'Generating structured study pack with Gemini',
              'Validating & saving to session'
            ]
              .map((label, idx) => {
                const cls =
                  uploadDraft.genStep > idx
                    ? 'is-done'
                    : uploadDraft.genStep === idx
                    ? 'is-active'
                    : '';
                const icon = uploadDraft.genStep > idx ? 'check-circle-2' : 'loader';
                return `
                  <div class="gen-step ${cls}">
                    <i data-lucide="${icon}" class="icon-sm" aria-hidden="true"></i>
                    <span>${label}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div style="margin-top: var(--space-4); padding: var(--space-3); border: 1px solid var(--color-border); border-radius: var(--radius-md);" aria-label="Loading preview skeleton">
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-line" style="width: 92%;"></div>
            <div class="skeleton skeleton-line" style="width: 78%; margin-bottom: 0;"></div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

export function bindUploadEvents(container, navigate, rerender) {
  // Check backend health once on mount to keep offline notice accurate
  if (!uploadDraft.healthChecked) {
    uploadDraft.healthChecked = true;
    checkHealth()
      .then(() => {
        if (state.backendOffline) {
          setBackendOffline(false);
          rerender();
        }
      })
      .catch(() => {
        if (!state.backendOffline) {
          setBackendOffline(true);
          rerender();
        }
      });
  }

  // Tab switching + keyboard arrow support
  const tabButtons = Array.from(container.querySelectorAll('[data-upload-tab]'));
  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (uploadDraft.isGenerating) return;
      uploadDraft.tab = btn.getAttribute('data-upload-tab');
      uploadDraft.requestError = '';
      rerender();
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        if (uploadDraft.isGenerating) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % tabButtons.length
            : (idx - 1 + tabButtons.length) % tabButtons.length;
        uploadDraft.tab = tabButtons[nextIdx].getAttribute('data-upload-tab');
        uploadDraft.requestError = '';
        rerender();
        const nextBtn = document.querySelector(`[data-upload-tab="${uploadDraft.tab}"]`);
        if (nextBtn) nextBtn.focus();
      }
    });
  });

  // Document handling
  const dropzone = container.querySelector('#upload-dropzone');
  const fileInput = container.querySelector('#doc-file-input');
  const browseBtn = container.querySelector('#browse-file-btn');

  const handleSelectedFile = (file) => {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      uploadDraft.file = null;
      uploadDraft.rawFile = null;
      uploadDraft.fileError = `Unsupported file type ".${ext}". Please choose a PDF, DOCX, or PPTX file.`;
      rerender();
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      uploadDraft.file = null;
      uploadDraft.rawFile = null;
      uploadDraft.fileError = `File exceeds the 25 MB limit (${formatFileSize(file.size)}).`;
      rerender();
      return;
    }
    uploadDraft.fileError = '';
    uploadDraft.requestError = '';
    uploadDraft.rawFile = file;
    uploadDraft.file = { name: file.name, size: file.size, type: file.type || ext.toUpperCase(), ext };
    rerender();
  };

  if (browseBtn && fileInput) {
    browseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!uploadDraft.isGenerating) fileInput.click();
    });
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => {
      if (!uploadDraft.isGenerating) fileInput.click();
    });
    dropzone.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !uploadDraft.isGenerating) {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('is-dragover');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      if (uploadDraft.isGenerating) return;
      const dropped = e.dataTransfer?.files?.[0];
      handleSelectedFile(dropped);
    });
    fileInput.addEventListener('change', () => {
      handleSelectedFile(fileInput.files?.[0]);
    });
  }

  const removeFileBtn = container.querySelector('#remove-file-btn');
  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', () => {
      uploadDraft.file = null;
      uploadDraft.rawFile = null;
      uploadDraft.fileError = '';
      rerender();
    });
  }

  // YouTube handling
  const ytInput = container.querySelector('#yt-url-input');
  if (ytInput) {
    ytInput.addEventListener('input', () => {
      uploadDraft.youtubeUrl = ytInput.value;
      uploadDraft.requestError = '';
      const trimmed = ytInput.value.trim();
      if (!trimmed) {
        uploadDraft.youtubeId = '';
        uploadDraft.youtubeError = '';
      } else {
        const parsed = parseYouTubeId(trimmed);
        if (parsed) {
          uploadDraft.youtubeId = parsed;
          uploadDraft.youtubeError = '';
          rerender();
          const el = document.querySelector('#yt-url-input');
          if (el) {
            el.focus();
            el.setSelectionRange(el.value.length, el.value.length);
          }
        } else {
          uploadDraft.youtubeId = '';
          uploadDraft.youtubeError = 'Please enter a valid youtube.com/watch?v=... or youtu.be/... link.';
        }
      }
    });

    ytInput.addEventListener('blur', () => {
      if (uploadDraft.youtubeUrl.trim() && !uploadDraft.youtubeId) {
        rerender();
      }
    });
  }

  container.querySelectorAll('[data-sample-yt]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const sampleUrl = chip.getAttribute('data-sample-yt');
      uploadDraft.youtubeUrl = sampleUrl;
      uploadDraft.youtubeId = parseYouTubeId(sampleUrl) || '';
      uploadDraft.youtubeError = '';
      uploadDraft.requestError = '';
      rerender();
    });
  });

  const ytImg = container.querySelector('#yt-thumb-img');
  const ytFallback = container.querySelector('#yt-thumb-fallback');
  if (ytImg && ytFallback) {
    ytImg.addEventListener('error', () => {
      ytImg.hidden = true;
      ytFallback.hidden = false;
      refreshIcons();
    });
  }

  // Paste Text handling
  const textArea = container.querySelector('#paste-text-input');
  const textCounter = container.querySelector('#text-counter');
  const updateTextStats = (val) => {
    const trimmed = val.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = val.length;
    if (textCounter) {
      textCounter.textContent = `${words} words • ${chars} characters`;
    }
  };

  if (textArea) {
    updateTextStats(textArea.value);
    textArea.addEventListener('input', () => {
      uploadDraft.pastedText = textArea.value;
      uploadDraft.requestError = '';
      if (textArea.value.trim().length >= 30) {
        uploadDraft.textError = '';
      }
      updateTextStats(textArea.value);
    });
  }

  const loadSampleBtn = container.querySelector('#load-sample-text-btn');
  if (loadSampleBtn) {
    loadSampleBtn.addEventListener('click', () => {
      uploadDraft.pastedText =
        'Cellular respiration converts biochemical energy from glucose into ATP across three major stages: Glycolysis in the cytosol produces 2 net ATP and 2 NADH, the Krebs cycle in the mitochondrial matrix generates NADH and FADH2 while releasing CO2, and oxidative phosphorylation along the inner mitochondrial membrane uses ATP synthase and oxygen as the final electron acceptor to yield roughly 30 to 32 ATP total.';
      uploadDraft.textError = '';
      uploadDraft.requestError = '';
      rerender();
    });
  }

  // Output options
  container.querySelectorAll('[data-output-opt]').forEach((cb) => {
    cb.addEventListener('change', () => {
      uploadDraft.outputs[cb.getAttribute('data-output-opt')] = cb.checked;
    });
  });

  const langSel = container.querySelector('#opt-language');
  if (langSel) langSel.addEventListener('change', () => setLanguage(langSel.value));

  const detailSel = container.querySelector('#opt-detail');
  if (detailSel) detailSel.addEventListener('change', () => (uploadDraft.detailLevel = detailSel.value));

  const diffSel = container.querySelector('#opt-difficulty');
  if (diffSel) diffSel.addEventListener('change', () => (uploadDraft.quizDifficulty = diffSel.value));

  const countSel = container.querySelector('#opt-qcount');
  if (countSel) countSel.addEventListener('change', () => (uploadDraft.quizCount = countSel.value));

  // Real Backend Extraction + Generation Runner
  const runGeneration = async () => {
    if (uploadDraft.isGenerating) return;

    if (
      !uploadDraft.outputs.notes &&
      !uploadDraft.outputs.flashcards &&
      !uploadDraft.outputs.quiz &&
      !uploadDraft.outputs.chat
    ) {
      uploadDraft.requestError = 'Please select at least one output format to generate.';
      rerender();
      return;
    }

    let sourceType = 'Text';
    let sourceLabel = 'Pasted Study Text';
    let titleHint = '';
    let contentText = '';

    if (uploadDraft.tab === 'document') {
      if (!uploadDraft.rawFile || !uploadDraft.file) {
        uploadDraft.fileError = 'Please select a PDF, DOCX, or PPTX file first.';
        rerender();
        return;
      }
      sourceType = uploadDraft.file.ext.toUpperCase();
      sourceLabel = uploadDraft.file.name;
      titleHint = uploadDraft.file.name.replace(/\.[^.]+$/, '');
    } else if (uploadDraft.tab === 'youtube') {
      const parsed = parseYouTubeId(uploadDraft.youtubeUrl);
      if (!parsed) {
        uploadDraft.youtubeError = 'Please enter a valid YouTube link first.';
        rerender();
        return;
      }
      uploadDraft.youtubeId = parsed;
      sourceType = 'YouTube';
      sourceLabel = `YouTube (${parsed})`;
    } else {
      const trimmed = uploadDraft.pastedText.trim();
      if (trimmed.length < 30) {
        uploadDraft.textError = 'Please paste at least 30 characters (or click "Load sample text").';
        rerender();
        return;
      }
      sourceType = 'Text';
      sourceLabel = `Pasted Text (${trimmed.split(/\s+/).length} words)`;
      contentText = trimmed;
    }

    const controller = new AbortController();
    uploadDraft.abortController = controller;
    uploadDraft.isGenerating = true;
    uploadDraft.genStep = 0;
    uploadDraft.elapsedSeconds = 0;
    uploadDraft.requestError = '';
    uploadDraft.requestErrorCode = '';
    rerender();

    stopElapsedTimer();
    elapsedTimer = setInterval(() => {
      if (!uploadDraft.isGenerating) {
        stopElapsedTimer();
        return;
      }
      uploadDraft.elapsedSeconds += 1;
      const lbl = document.getElementById('gen-btn-label');
      if (lbl) lbl.textContent = getButtonProgressLabel();
    }, 1000);

    try {
      // Step 1: Extract (for File or YouTube)
      if (uploadDraft.tab === 'document') {
        const extracted = await extractFile(uploadDraft.rawFile, { signal: controller.signal });
        contentText = extracted.text;
        sourceLabel = `${uploadDraft.file.name} (${extracted.wordCount.toLocaleString()} words)`;
      } else if (uploadDraft.tab === 'youtube') {
        const extracted = await extractYouTube(uploadDraft.youtubeUrl.trim(), { signal: controller.signal });
        contentText = extracted.text;
        titleHint = extracted.title || '';
        sourceLabel = extracted.title
          ? `${extracted.title} (YouTube)`
          : `YouTube (${extracted.videoId})`;
      } else if (uploadDraft.youtubeHint?.title && !titleHint) {
        titleHint = uploadDraft.youtubeHint.title;
      }

      // Step 2: Generate via Gemini API
      uploadDraft.genStep = 1;
      rerender();

      const selectedLang = state.language;
      const generated = await generateStudyMaterial(
        {
          sourceType,
          content: contentText,
          titleHint,
          options: {
            notes: uploadDraft.outputs.notes,
            flashcards: uploadDraft.outputs.flashcards,
            quiz: uploadDraft.outputs.quiz,
            chat: uploadDraft.outputs.chat,
            language: selectedLang,
            detailLevel: uploadDraft.detailLevel,
            quizDifficulty: uploadDraft.quizDifficulty,
            questionCount: Number(uploadDraft.quizCount)
          }
        },
        { signal: controller.signal }
      );

      // Step 3: Validate & Save to session
      uploadDraft.genStep = 2;
      rerender();

      const normalizedPack = {
        id: generated.id,
        title: generated.title || titleHint || 'Generated Study Material',
        subject: sourceType === 'YouTube' ? 'YouTube Lecture' : `${sourceType} Study Pack`,
        sourceType,
        sourceLabel,
        language: selectedLang,
        options: { ...uploadDraft.outputs },
        createdAt: new Date().toISOString().slice(0, 10),
        durationOrSize: sourceLabel,
        tags: [sourceType, uploadDraft.detailLevel, selectedLang.toUpperCase()],
        description:
          generated.notes?.summary?.slice(0, 160) ||
          `AI-generated study pack from ${sourceLabel}.`,
        notes: generated.notes || {
          summary: '',
          keyConcepts: [],
          definitions: [],
          examPoints: [],
          quickRevision: []
        },
        flashcards: (generated.flashcards || []).map((c, idx) => ({
          id: `${generated.id}-fc-${idx}`,
          tag: c.tag || 'Concept',
          front: c.front,
          back: c.back,
          hint: 'Click to reveal answer'
        })),
        quiz: (generated.quiz || []).map((q, idx) => ({
          id: `${generated.id}-q-${idx}`,
          difficulty: q.difficulty || uploadDraft.quizDifficulty,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation
        })),
        sourceText: contentText
      };

      let finalPack = normalizedPack;
      let savedToCloud = false;
      uploadDraft.pendingCloudSavePack = null;
      uploadDraft.cloudSaveError = '';

      if (state.user) {
        try {
          const cloudPack = await insertMaterialToCloud(normalizedPack);
          state.cloudMaterials = [cloudPack, ...state.cloudMaterials];
          state.cloudMaterialsLoaded = true;
          finalPack = cloudPack;
          savedToCloud = true;
        } catch (cloudErr) {
          uploadDraft.pendingCloudSavePack = normalizedPack;
          uploadDraft.cloudSaveError = cloudErr?.message || 'Cloud sync unavailable.';
        }
      }

      saveGeneratedMaterialLocal(finalPack);
      stopElapsedTimer();
      uploadDraft.genStep = 3;
      uploadDraft.isGenerating = false;
      uploadDraft.abortController = null;

      if (savedToCloud) {
        showToast({
          title: 'Saved to your library',
          message: `"${finalPack.title}" is saved to your account.`,
          type: 'success',
          duration: 3500
        });
      } else if (state.user) {
        showToast({
          title: 'Could not save to library',
          message: `"${finalPack.title}" was kept locally. Use Retry Cloud Save below.`,
          type: 'warning',
          duration: 5000
        });
        rerender();
        return;
      } else {
        showToast({
          title: 'Study pack generated',
          message: `"${finalPack.title}" is ready.`,
          type: 'success',
          duration: 3500
        });
      }

      // Navigate to appropriate page (Notes by default, or first enabled output)
      if (uploadDraft.outputs.notes) navigate('#/notes');
      else if (uploadDraft.outputs.flashcards) navigate('#/flashcards');
      else if (uploadDraft.outputs.quiz) navigate('#/quiz');
      else navigate('#/chat');
    } catch (err) {
      stopElapsedTimer();
      uploadDraft.isGenerating = false;
      uploadDraft.genStep = -1;
      uploadDraft.abortController = null;

      if (err?.isAborted) {
        uploadDraft.requestError = '';
        showToast({ title: 'Generation cancelled', type: 'info', duration: 2200 });
      } else {
        if (err?.isNetworkError) {
          setBackendOffline(true);
        }
        uploadDraft.requestErrorCode = err?.code || '';
        uploadDraft.requestError = getFriendlyErrorMessage(err);
        showToast({
          title: 'Generation failed',
          message: uploadDraft.requestError,
          type: 'error',
          duration: 4500
        });
      }
      rerender();
    }
  };

  const genBtn = container.querySelector('#generate-study-btn');
  if (genBtn) genBtn.addEventListener('click', runGeneration);

  const retryBtn = container.querySelector('#retry-generate-btn');
  if (retryBtn) retryBtn.addEventListener('click', runGeneration);

  const retryCloudBtn = container.querySelector('#retry-cloud-save-btn');
  if (retryCloudBtn && uploadDraft.pendingCloudSavePack) {
    retryCloudBtn.addEventListener('click', async () => {
      retryCloudBtn.disabled = true;
      retryCloudBtn.textContent = 'Saving...';
      try {
        const cloudPack = await insertMaterialToCloud(uploadDraft.pendingCloudSavePack);
        state.cloudMaterials = [cloudPack, ...state.cloudMaterials];
        state.cloudMaterialsLoaded = true;
        saveGeneratedMaterialLocal(cloudPack);
        uploadDraft.pendingCloudSavePack = null;
        uploadDraft.cloudSaveError = '';
        showToast({
          title: 'Saved to your library',
          message: `"${cloudPack.title}" is saved to your account.`,
          type: 'success',
          duration: 3500
        });
        if (cloudPack.options?.notes !== false) navigate('#/notes');
        else if (cloudPack.options?.flashcards !== false) navigate('#/flashcards');
        else if (cloudPack.options?.quiz !== false) navigate('#/quiz');
        else navigate('#/chat');
      } catch (err) {
        uploadDraft.cloudSaveError = err?.message || 'Cloud sync unavailable.';
        showToast({
          title: 'Could not save to library',
          message: uploadDraft.cloudSaveError,
          type: 'error'
        });
        rerender();
      }
    });
  }

  const openLocalPackBtn = container.querySelector('#open-local-pack-btn');
  if (openLocalPackBtn) {
    openLocalPackBtn.addEventListener('click', () => {
      const pack = uploadDraft.pendingCloudSavePack;
      uploadDraft.pendingCloudSavePack = null;
      uploadDraft.cloudSaveError = '';
      if (pack?.options?.notes !== false) navigate('#/notes');
      else if (pack?.options?.flashcards !== false) navigate('#/flashcards');
      else if (pack?.options?.quiz !== false) navigate('#/quiz');
      else navigate('#/chat');
    });
  }

  const pasteInsteadBtn = container.querySelector('#paste-transcript-instead-btn');
  if (pasteInsteadBtn) {
    pasteInsteadBtn.addEventListener('click', () => {
      uploadDraft.youtubeHint = {
        url: uploadDraft.youtubeUrl.trim(),
        title: uploadDraft.youtubeId ? `YouTube video (${uploadDraft.youtubeId}) — ${uploadDraft.youtubeUrl.trim()}` : uploadDraft.youtubeUrl.trim()
      };
      uploadDraft.tab = 'text';
      uploadDraft.requestError = '';
      uploadDraft.requestErrorCode = '';
      rerender();
      const ta = document.getElementById('paste-text-input');
      if (ta) ta.focus();
    });
  }

  const clearHintBtn = container.querySelector('#clear-yt-hint-btn');
  if (clearHintBtn) {
    clearHintBtn.addEventListener('click', () => {
      uploadDraft.youtubeHint = null;
      rerender();
    });
  }

  const cancelBtn = container.querySelector('#cancel-generate-btn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      if (uploadDraft.abortController) {
        uploadDraft.abortController.abort();
      }
    });
  }

  return () => stopElapsedTimer();
}
