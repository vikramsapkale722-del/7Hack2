/**
 * StudyGenius AI — Supabase Database Sync Helpers
 * Handles saved materials, debounced per-material study progress, and planner tasks.
 * All queries rely on Supabase RLS (user_id = auth.uid()).
 */

import { getSupabaseClient } from './auth.js';
import { state } from './state.js';

const SOURCE_TYPE_DISPLAY = {
  pdf: 'PDF',
  docx: 'DOCX',
  pptx: 'PPTX',
  youtube: 'YouTube',
  text: 'Text'
};

export function toDbSourceType(sourceType) {
  const lower = String(sourceType || 'text').trim().toLowerCase();
  return ['pdf', 'docx', 'pptx', 'youtube', 'text'].includes(lower) ? lower : 'text';
}

export function fromDbSourceType(dbType) {
  return SOURCE_TYPE_DISPLAY[String(dbType || 'text').toLowerCase()] || 'Text';
}

export function normalizeCloudMaterial(row, { summaryOnly = false } = {}) {
  const id = row.id;
  const sourceType = fromDbSourceType(row.source_type);
  const notes = row.notes || {
    summary: '',
    keyConcepts: [],
    definitions: [],
    examPoints: [],
    quickRevision: []
  };

  const flashcards = (Array.isArray(row.flashcards) ? row.flashcards : []).map((c, idx) => ({
    id: c.id || `${id}-fc-${idx}`,
    tag: c.tag || 'Concept',
    front: c.front,
    back: c.back,
    hint: c.hint || 'Click to reveal answer'
  }));

  const quiz = (Array.isArray(row.quiz) ? row.quiz : []).map((q, idx) => ({
    id: q.id || `${id}-q-${idx}`,
    difficulty: q.difficulty || 'Medium',
    question: q.question,
    options: q.options || [],
    correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : 0,
    explanation: q.explanation || ''
  }));

  const createdAt = row.created_at ? String(row.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10);

  return {
    id,
    title: row.title,
    subject: sourceType === 'YouTube' ? 'YouTube Lecture' : `${sourceType} Study Pack`,
    sourceType,
    sourceLabel: row.source_label || sourceType,
    language: row.language || 'en',
    options: row.options || { notes: true, flashcards: true, quiz: true, chat: true },
    createdAt,
    durationOrSize: row.source_label || sourceType,
    tags: [sourceType, row.options?.detailLevel || 'Standard', String(row.language || 'en').toUpperCase()],
    description:
      notes.summary?.slice(0, 160) ||
      `${sourceType} study pack (${row.source_label || row.title}).`,
    notes,
    flashcards,
    quiz,
    sourceText: row.source_text || '',
    isGenerated: true,
    isSavedCloud: true,
    isSummaryOnly: Boolean(summaryOnly)
  };
}

/* --------------------------------------------------------------------------
   Materials CRUD (lightweight list projection + on-demand full pack load)
   -------------------------------------------------------------------------- */

export async function fetchUserMaterials() {
  const sb = getSupabaseClient();
  if (!sb || !state.user) return [];

  // Select only list metadata columns; large jsonb/source_text load on open
  const { data, error } = await sb
    .from('materials')
    .select('id, title, source_type, source_label, language, options, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => normalizeCloudMaterial(row, { summaryOnly: true }));
}

export async function fetchMaterialById(id) {
  const sb = getSupabaseClient();
  if (!sb || !state.user || !id) return null;

  const { data, error } = await sb
    .from('materials')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return normalizeCloudMaterial(data, { summaryOnly: false });
}

const fullLoadPromises = new Map();

export async function ensureFullMaterialLoaded(materialId) {
  const existing = state.cloudMaterials.find((m) => m.id === materialId);
  if (!existing || !existing.isSummaryOnly) {
    return existing || null;
  }

  if (fullLoadPromises.has(materialId)) {
    return fullLoadPromises.get(materialId);
  }

  const promise = (async () => {
    const full = await fetchMaterialById(materialId);
    if (full) {
      state.cloudMaterials = state.cloudMaterials.map((m) => (m.id === materialId ? full : m));
    }
    return full;
  })().finally(() => {
    fullLoadPromises.delete(materialId);
  });

  fullLoadPromises.set(materialId, promise);
  return promise;
}

export async function loadCloudMaterialProgress(materialId) {
  if (!state.user || !materialId || state.cloudProgressLoadedIds.has(materialId)) {
    return;
  }
  state.cloudProgressLoadedIds.add(materialId);
  try {
    const prog = await fetchMaterialProgress(materialId);
    if (!prog) return;
    if (prog.flashcard_status && typeof prog.flashcard_status === 'object') {
      Object.assign(state.flashcardProgress, prog.flashcard_status);
    }
    if (Array.isArray(prog.quiz_scores) && prog.quiz_scores.length) {
      state.materialQuizScores[materialId] = prog.quiz_scores;
      state.lastQuizScore = prog.quiz_scores[0];
    }
  } catch {
    state.cloudProgressLoadedIds.delete(materialId);
  }
}

export async function insertMaterialToCloud(pack) {
  const sb = getSupabaseClient();
  if (!sb || !state.user) {
    throw new Error('Not signed in.');
  }

  const payload = {
    user_id: state.user.id,
    title: pack.title,
    source_type: toDbSourceType(pack.sourceType),
    source_label: pack.sourceLabel || '',
    language: pack.language || 'en',
    options: {
      ...(pack.options || {}),
      detailLevel: pack.tags?.[1] || pack.options?.detailLevel || 'Standard'
    },
    notes: pack.notes || {},
    flashcards: (pack.flashcards || []).map((c) => ({
      tag: c.tag || 'Concept',
      front: c.front,
      back: c.back
    })),
    quiz: (pack.quiz || []).map((q) => ({
      difficulty: q.difficulty || 'Medium',
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation
    })),
    source_text: String(pack.sourceText || '').slice(0, 120000)
  };

  const { data, error } = await sb
    .from('materials')
    .insert(payload)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeCloudMaterial(data);
}

export async function deleteMaterialFromCloud(id) {
  const sb = getSupabaseClient();
  if (!sb || !state.user) throw new Error('Not signed in.');

  const { error } = await sb
    .from('materials')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function deleteAllUserMaterials() {
  const sb = getSupabaseClient();
  if (!sb || !state.user) throw new Error('Not signed in.');

  const { error } = await sb
    .from('materials')
    .delete()
    .eq('user_id', state.user.id);

  if (error) throw error;
}

/* --------------------------------------------------------------------------
   Per-Material Study Progress (Debounced Sync)
   -------------------------------------------------------------------------- */

export async function fetchMaterialProgress(materialId) {
  const sb = getSupabaseClient();
  if (!sb || !state.user || !materialId) return null;

  const { data, error } = await sb
    .from('progress')
    .select('flashcard_status, quiz_scores, updated_at')
    .eq('user_id', state.user.id)
    .eq('material_id', materialId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

const progressTimers = new Map();

export function saveMaterialProgressDebounced(
  materialId,
  { flashcardStatus, quizScores },
  { delayMs = 600, onSynced, onError } = {}
) {
  const sb = getSupabaseClient();
  if (!sb || !state.user || !materialId) return;

  if (progressTimers.has(materialId)) {
    clearTimeout(progressTimers.get(materialId));
  }

  const timer = setTimeout(async () => {
    progressTimers.delete(materialId);
    try {
      const { error } = await sb
        .from('progress')
        .upsert(
          {
            user_id: state.user.id,
            material_id: materialId,
            flashcard_status: flashcardStatus || {},
            quiz_scores: Array.isArray(quizScores) ? quizScores : [],
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id,material_id' }
        );
      if (error) throw error;
      if (typeof onSynced === 'function') onSynced();
    } catch (err) {
      if (typeof onError === 'function') onError(err);
    }
  }, delayMs);

  progressTimers.set(materialId, timer);
}

/* --------------------------------------------------------------------------
   Planner Tasks Sync
   -------------------------------------------------------------------------- */

export async function fetchPlannerTasksCloud() {
  const sb = getSupabaseClient();
  if (!sb || !state.user) return [];

  const { data, error } = await sb
    .from('planner_tasks')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map((t) => ({
    id: t.id,
    title: t.title,
    subject: t.subject,
    day: t.day,
    time: t.time,
    priority: t.priority,
    completed: Boolean(t.completed),
    isCloud: true
  }));
}

export async function upsertPlannerTaskCloud(task) {
  const sb = getSupabaseClient();
  if (!sb || !state.user) throw new Error('Not signed in.');

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(task.id || '')
  );

  const row = {
    ...(isUuid ? { id: task.id } : {}),
    user_id: state.user.id,
    title: task.title,
    subject: task.subject || 'General',
    day: task.day,
    time: task.time || '09:00',
    priority: task.priority || 'Medium',
    completed: Boolean(task.completed),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await sb
    .from('planner_tasks')
    .upsert(row)
    .select('*')
    .single();

  if (error) throw error;
  return {
    id: data.id,
    title: data.title,
    subject: data.subject,
    day: data.day,
    time: data.time,
    priority: data.priority,
    completed: Boolean(data.completed),
    isCloud: true
  };
}

export async function deletePlannerTaskCloud(taskId) {
  const sb = getSupabaseClient();
  if (!sb || !state.user) throw new Error('Not signed in.');

  const { error } = await sb
    .from('planner_tasks')
    .delete()
    .eq('id', taskId);

  if (error) throw error;
}
