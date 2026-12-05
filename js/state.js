/**
 * StudyGenius AI — Client State & localStorage Preferences
 * Stores UI preferences, local progress, and the latest generated study pack for this browser session.
 * Keeps js/data/*.js as fallback demo data when backend is offline or no material has been generated.
 */

import {
  SAMPLE_MATERIALS,
  INITIAL_NOTIFICATIONS,
  DEFAULT_PLANNER_TASKS
} from './data/materials.js';

const STORAGE_KEYS = {
  theme: 'sg_theme_pref',
  language: 'sg_lang_pref',
  sidebarCollapsed: 'sg_sidebar_collapsed',
  activeMaterial: 'sg_active_material',
  generatedMaterial: 'sg_generated_material',
  flashcards: 'sg_flashcard_progress',
  lastQuiz: 'sg_last_quiz_score',
  plannerTasks: 'sg_planner_tasks',
  profile: 'sg_profile',
  notifications: 'sg_notifications',
  demoSourceNotice: 'sg_demo_source_notice'
};

const DEFAULT_PROFILE = {
  name: 'Aarav Sharma',
  email: 'aarav.student@example.edu',
  major: 'Computer Science & Pre-Med',
  bio: 'Visual learner preparing for semester finals using structured notes and active recall.',
  avatarColor: 'linear-gradient(135deg, #2563EB 0%, #8B5CF6 100%)',
  dailyGoalMinutes: 45,
  weeklyCardTarget: 60,
  reminders: {
    daily: true,
    flashcards: true,
    weekly: false
  }
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const storedGenerated = readJSON(STORAGE_KEYS.generatedMaterial, null);
const storedActiveId = localStorage.getItem(STORAGE_KEYS.activeMaterial);

export const state = {
  themePref: localStorage.getItem(STORAGE_KEYS.theme) || 'system',
  language: localStorage.getItem(STORAGE_KEYS.language) || 'en',
  sidebarCollapsed: localStorage.getItem(STORAGE_KEYS.sidebarCollapsed) === 'true',
  mobileSidebarOpen: false,
  supabaseConfigured: false,
  supabaseOffline: false,
  authReady: false,
  user: null,
  cloudMaterials: [],
  cloudMaterialsLoading: false,
  cloudMaterialsLoaded: false,
  cloudPlannerTasks: [],
  cloudPlannerLoaded: false,
  cloudProgressLoadedIds: new Set(),
  materialQuizScores: {},
  generatedMaterial: storedGenerated,
  activeMaterialId:
    storedActiveId &&
    (storedActiveId === storedGenerated?.id || SAMPLE_MATERIALS.some((m) => m.id === storedActiveId))
      ? storedActiveId
      : storedGenerated?.id || SAMPLE_MATERIALS[0].id,
  backendOffline: false,
  flashcardProgress: readJSON(STORAGE_KEYS.flashcards, {}),
  lastQuizScore: readJSON(STORAGE_KEYS.lastQuiz, null),
  plannerTasks: readJSON(STORAGE_KEYS.plannerTasks, DEFAULT_PLANNER_TASKS),
  profile: { ...DEFAULT_PROFILE, ...readJSON(STORAGE_KEYS.profile, {}) },
  notifications: readJSON(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS),
  demoSourceNotice: readJSON(STORAGE_KEYS.demoSourceNotice, null),
  chatHistory: {}
};

export function getAllMaterials() {
  const list = [];
  const seen = new Set();
  const pushUnique = (m) => {
    if (m && m.id && !seen.has(m.id)) {
      seen.add(m.id);
      list.push(m);
    }
  };
  if (state.user && state.cloudMaterials.length) {
    state.cloudMaterials.forEach(pushUnique);
  }
  if (state.generatedMaterial) {
    pushUnique(state.generatedMaterial);
  }
  SAMPLE_MATERIALS.forEach(pushUnique);
  return list;
}

export function getActiveMaterial() {
  if (state.user && state.cloudMaterials.length) {
    const foundCloud = state.cloudMaterials.find((m) => m.id === state.activeMaterialId);
    if (foundCloud) return foundCloud;
  }
  if (state.generatedMaterial && state.activeMaterialId === state.generatedMaterial.id) {
    return state.generatedMaterial;
  }
  const foundSample = SAMPLE_MATERIALS.find((m) => m.id === state.activeMaterialId);
  if (foundSample) return foundSample;
  if (state.user && state.cloudMaterials.length) return state.cloudMaterials[0];
  return state.generatedMaterial || SAMPLE_MATERIALS[0];
}

export function isGeneratedMaterial(mat = getActiveMaterial()) {
  if (!mat) return false;
  if (mat.isGenerated || mat.isSavedCloud) return true;
  return Boolean(state.generatedMaterial && mat.id === state.generatedMaterial.id);
}

export function setActiveMaterial(id) {
  const isCloud = state.user && state.cloudMaterials.some((m) => m.id === id);
  const isGen = state.generatedMaterial && state.generatedMaterial.id === id;
  const isSample = SAMPLE_MATERIALS.some((m) => m.id === id);
  state.activeMaterialId = isCloud || isGen || isSample ? id : SAMPLE_MATERIALS[0].id;
  try {
    localStorage.setItem(STORAGE_KEYS.activeMaterial, state.activeMaterialId);
  } catch {
    // ignore
  }
}

export function getActivePlannerTasks() {
  if (state.user && state.cloudPlannerLoaded) {
    return state.cloudPlannerTasks;
  }
  return state.plannerTasks;
}

export function clearCloudSessionState() {
  state.cloudMaterials = [];
  state.cloudMaterialsLoading = false;
  state.cloudMaterialsLoaded = false;
  state.cloudPlannerTasks = [];
  state.cloudPlannerLoaded = false;
  state.cloudProgressLoadedIds = new Set();
  state.materialQuizScores = {};
}

export function saveGeneratedMaterialLocal(pack) {
  const sourceTextFull = String(pack.sourceText || '');
  const candidate = {
    ...pack,
    isGenerated: true,
    sourceText: sourceTextFull.slice(0, 16000)
  };

  // Safely fall back with shorter sourceText if localStorage quota is tight
  let saved = writeJSON(STORAGE_KEYS.generatedMaterial, candidate);
  if (!saved) {
    candidate.sourceText = sourceTextFull.slice(0, 4000);
    saved = writeJSON(STORAGE_KEYS.generatedMaterial, candidate);
  }
  if (!saved) {
    candidate.sourceText = '';
    writeJSON(STORAGE_KEYS.generatedMaterial, candidate);
  }

  // Keep full sourceText in memory for this session even if localStorage trimmed it
  state.generatedMaterial = { ...candidate, sourceText: sourceTextFull.slice(0, 60000) };
  state.activeMaterialId = candidate.id;
  state.backendOffline = false;
  try {
    localStorage.setItem(STORAGE_KEYS.activeMaterial, candidate.id);
  } catch {
    // ignore
  }
}

export function setBackendOffline(offline) {
  state.backendOffline = Boolean(offline);
}

export function setDemoSourceNotice(notice) {
  state.demoSourceNotice = notice;
  writeJSON(STORAGE_KEYS.demoSourceNotice, notice);
}

export function resolveTheme(pref) {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return pref === 'dark' ? 'dark' : 'light';
}

export function applyTheme(pref) {
  state.themePref = pref;
  try {
    localStorage.setItem(STORAGE_KEYS.theme, pref);
  } catch {
    // ignore
  }
  const resolved = resolveTheme(pref);
  document.documentElement.setAttribute('data-theme', resolved);
  return resolved;
}

export function toggleThemeQuick() {
  const currentResolved = resolveTheme(state.themePref);
  return applyTheme(currentResolved === 'dark' ? 'light' : 'dark');
}

export function setLanguage(lang) {
  if (!['en', 'hi', 'mr'].includes(lang)) return;
  state.language = lang;
  try {
    localStorage.setItem(STORAGE_KEYS.language, lang);
  } catch {
    // ignore
  }
}

export function setSidebarCollapsed(collapsed) {
  state.sidebarCollapsed = Boolean(collapsed);
  try {
    localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, String(state.sidebarCollapsed));
  } catch {
    // ignore
  }
}

export function setCardStatus(cardId, status) {
  if (status === null) {
    delete state.flashcardProgress[cardId];
  } else {
    state.flashcardProgress[cardId] = status;
  }
  writeJSON(STORAGE_KEYS.flashcards, state.flashcardProgress);
}

export function resetDeckProgress(cardIds) {
  cardIds.forEach((id) => {
    delete state.flashcardProgress[id];
  });
  writeJSON(STORAGE_KEYS.flashcards, state.flashcardProgress);
}

export function saveQuizScore(result) {
  state.lastQuizScore = result;
  writeJSON(STORAGE_KEYS.lastQuiz, result);
  if (result?.materialId) {
    const existing = Array.isArray(state.materialQuizScores[result.materialId])
      ? state.materialQuizScores[result.materialId]
      : [];
    state.materialQuizScores[result.materialId] = [result, ...existing].slice(0, 20);
  }
}

export function savePlannerTasks(tasks) {
  state.plannerTasks = tasks;
  writeJSON(STORAGE_KEYS.plannerTasks, tasks);
}

export function saveProfile(updates) {
  state.profile = { ...state.profile, ...updates };
  writeJSON(STORAGE_KEYS.profile, state.profile);
}

export function saveNotifications(notifications) {
  state.notifications = notifications;
  writeJSON(STORAGE_KEYS.notifications, notifications);
}

export function clearAllDemoData() {
  Object.values(STORAGE_KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
  state.themePref = 'system';
  state.language = 'en';
  state.sidebarCollapsed = false;
  state.generatedMaterial = null;
  state.activeMaterialId = SAMPLE_MATERIALS[0].id;
  state.backendOffline = false;
  state.flashcardProgress = {};
  state.lastQuizScore = null;
  state.plannerTasks = [...DEFAULT_PLANNER_TASKS];
  state.profile = { ...DEFAULT_PROFILE };
  state.notifications = [...INITIAL_NOTIFICATIONS];
  state.demoSourceNotice = null;
  state.chatHistory = {};
  applyTheme('system');
}

/* ==========================================================================
   Shared Safe Rendering Utilities
   ========================================================================== */

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders the appropriate honesty banner:
 * - Generated material -> AI disclaimer ("AI-generated from your material...")
 * - Sample material + backend offline -> "Backend offline: showing sample content"
 * - Sample material otherwise -> "Demo Mode: sample content, backend not connected" (or sample fallback)
 */
export function renderStudyBanner({
  isGenerated = false,
  detail = 'Showing curated sample study content.'
} = {}) {
  if (isGenerated) {
    return `
      <div class="demo-banner" role="status" style="background: var(--color-info-bg); border-color: var(--color-info-border);">
        <div class="demo-banner-main" style="color: var(--color-primary);">
          <i data-lucide="sparkles" class="icon-sm" aria-hidden="true"></i>
          <span>AI-generated from your material. May contain mistakes. Please verify important facts.</span>
        </div>
        <span class="demo-banner-detail">${escapeHtml(detail)}</span>
      </div>
    `;
  }

  if (state.backendOffline) {
    return `
      <div class="demo-banner" role="status">
        <div class="demo-banner-main">
          <i data-lucide="wifi-off" class="icon-sm" aria-hidden="true"></i>
          <span>Backend offline: showing sample content</span>
        </div>
        <span class="demo-banner-detail">${escapeHtml(detail)}</span>
      </div>
    `;
  }

  return `
    <div class="demo-banner" role="status">
      <div class="demo-banner-main">
        <i data-lucide="info" class="icon-sm" aria-hidden="true"></i>
        <span>Demo Mode: showing sample content</span>
      </div>
      <span class="demo-banner-detail">${escapeHtml(detail)}</span>
    </div>
  `;
}

export function renderDemoBanner(detail = 'Showing curated sample study content.') {
  return renderStudyBanner({ isGenerated: false, detail });
}

export function getSourceVisual(sourceType) {
  const map = {
    YouTube: { icon: 'video', badge: 'badge-danger', color: '#DC2626', bg: 'var(--color-danger-bg)' },
    PDF: { icon: 'file-text', badge: 'badge-primary', color: '#2563EB', bg: 'var(--color-info-bg)' },
    PPTX: { icon: 'presentation', badge: 'badge-warning', color: '#D97706', bg: 'var(--color-warning-bg)' },
    DOCX: { icon: 'file-type', badge: 'badge-purple', color: '#7C3AED', bg: 'var(--color-purple-bg)' },
    Text: { icon: 'align-left', badge: 'badge-success', color: '#059669', bg: 'var(--color-success-bg)' }
  };
  return map[sourceType] || map.PDF;
}

export function getInitials(name) {
  return String(name || 'SG')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'SG';
}

export function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
