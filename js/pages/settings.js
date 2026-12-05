/**
 * StudyGenius AI — Profile & Settings Page
 * UI-only profile form, avatar color selector, theme/language preferences,
 * notification toggles, study goals, and "Clear demo data" with confirmation modal.
 */

import {
  state,
  applyTheme,
  setLanguage,
  saveProfile,
  clearAllDemoData,
  clearCloudSessionState,
  getAllMaterials,
  setActiveMaterial,
  escapeHtml,
  getInitials
} from '../state.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { isSupabaseConfigured } from '../supabaseConfig.js';
import { openAuthModal, signOut } from '../auth.js';
import { deleteAllUserMaterials } from '../db.js';

const AVATAR_SWATCHES = [
  'linear-gradient(135deg, #2563EB 0%, #8B5CF6 100%)',
  'linear-gradient(135deg, #059669 0%, #0EA5E9 100%)',
  'linear-gradient(135deg, #D97706 0%, #EF4444 100%)',
  'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)'
];

export function renderSettingsPage() {
  const initials = getInitials(state.profile.name);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Profile & Settings</h1>
        <p class="page-subtitle">Manage your local display profile, theme, language, and study goals (stored in browser localStorage only).</p>
      </div>
    </div>

    <div class="grid grid-2" style="align-items: start;">
      <!-- Profile Form -->
      <section class="card card-padding">
        <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-4);">Student Profile (UI-Only)</h2>

        <div style="display: flex; align-items: center; gap: var(--space-4); margin-bottom: var(--space-5); flex-wrap: wrap;">
          <div class="avatar-circle" style="width: 64px; height: 64px; font-size: var(--text-xl); background: ${escapeHtml(state.profile.avatarColor)};">
            ${escapeHtml(initials)}
          </div>
          <div>
            <div style="font-size: var(--text-xs); font-weight: 600; margin-bottom: 6px;">Avatar Accent</div>
            <div style="display: flex; gap: 8px;">
              ${AVATAR_SWATCHES.map(
                (swatch, idx) => `
                <button
                  type="button"
                  data-avatar-swatch="${escapeHtml(swatch)}"
                  aria-label="Select avatar color ${idx + 1}"
                  style="width: 26px; height: 26px; border-radius: 50%; background: ${swatch}; border: 2px solid ${
                    state.profile.avatarColor === swatch ? 'var(--color-text)' : 'transparent'
                  };"
                ></button>
              `
              ).join('')}
            </div>
          </div>
        </div>

        <form id="settings-profile-form" style="display: grid; gap: var(--space-4);">
          <div class="form-group">
            <label for="prof-name" class="form-label">Full Name</label>
            <input type="text" id="prof-name" class="input" required value="${escapeHtml(state.profile.name)}" />
          </div>

          <div class="form-group">
            <label for="prof-email" class="form-label">Email (Display Only)</label>
            <input type="email" id="prof-email" class="input" required value="${escapeHtml(state.profile.email)}" />
          </div>

          <div class="form-group">
            <label for="prof-major" class="form-label">Field of Study / Exam Target</label>
            <input type="text" id="prof-major" class="input" value="${escapeHtml(state.profile.major)}" />
          </div>

          <div class="form-group">
            <label for="prof-bio" class="form-label">Study Bio</label>
            <textarea id="prof-bio" class="textarea" rows="3">${escapeHtml(state.profile.bio)}</textarea>
          </div>

          <button type="submit" class="btn btn-primary">
            <i data-lucide="save" class="icon-sm" aria-hidden="true"></i>
            <span>Save Profile Locally</span>
          </button>
        </form>
      </section>

      <!-- Preferences & Demo Data Controls -->
      <div style="display: grid; gap: var(--space-4);">
        <section class="card card-padding">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; margin-bottom: var(--space-2);">
            <h2 style="font-size: var(--text-lg);">Account & Cloud Sync</h2>
            ${
              state.user
                ? '<span class="badge badge-success">Signed in</span>'
                : !isSupabaseConfigured()
                ? '<span class="badge badge-neutral">Not configured</span>'
                : state.supabaseOffline
                ? '<span class="badge badge-warning">Offline (Guest)</span>'
                : '<span class="badge badge-neutral">Guest mode</span>'
            }
          </div>
          ${
            state.user
              ? `
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
                  Signed in as <strong>${escapeHtml(state.user.email || '')}</strong>. Generated study packs, progress, and planner tasks sync to your library.
                </p>
                <button type="button" class="btn btn-secondary btn-sm" id="settings-logout-btn">
                  <i data-lucide="log-out" class="icon-sm" aria-hidden="true"></i>
                  <span>Log out</span>
                </button>
              `
              : !isSupabaseConfigured()
              ? `
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 0;">
                  Accounts are not configured. You are using Guest Mode with local browser storage.
                </p>
              `
              : state.supabaseOffline
              ? `
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 0;">
                  Accounts are temporarily unreachable. You can continue using all StudyGenius AI features in Guest Mode.
                </p>
              `
              : `
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
                  Sign in or create an account to save your generated study packs, flashcard/quiz progress, and planner tasks across devices.
                </p>
                <button type="button" class="btn btn-primary btn-sm" id="settings-login-btn">
                  <i data-lucide="log-in" class="icon-sm" aria-hidden="true"></i>
                  <span>Log in / Sign up</span>
                </button>
              `
          }
        </section>

        <section class="card card-padding">
          <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-4);">Appearance & Language</h2>

          <div class="form-group" style="margin-bottom: var(--space-4);">
            <span class="form-label">Theme Preference</span>
            <div class="tabs-bar" role="group" aria-label="Theme preference">
              ${[
                ['light', 'Light', 'sun'],
                ['dark', 'Dark', 'moon'],
                ['system', 'System', 'monitor']
              ]
                .map(
                  ([val, label, icon]) => `
                  <button
                    type="button"
                    class="tab-btn"
                    aria-selected="${state.themePref === val}"
                    data-set-theme="${val}"
                  >
                    <i data-lucide="${icon}" class="icon-sm" aria-hidden="true"></i>
                    <span>${label}</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="form-group">
            <label for="settings-lang" class="form-label">Default Notes Language</label>
            <select id="settings-lang" class="select">
              <option value="en" ${state.language === 'en' ? 'selected' : ''}>English</option>
              <option value="hi" ${state.language === 'hi' ? 'selected' : ''}>Hindi (Sample)</option>
              <option value="mr" ${state.language === 'mr' ? 'selected' : ''}>Marathi (Sample)</option>
            </select>
          </div>
        </section>

        <section class="card card-padding">
          <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-4);">Study Goals & Notification Toggles</h2>

          <div class="grid grid-2" style="gap: var(--space-3); margin-bottom: var(--space-4);">
            <div class="form-group">
              <label for="goal-minutes" class="form-label">Daily Study Goal (mins)</label>
              <input type="number" id="goal-minutes" class="input" min="10" max="360" value="${state.profile.dailyGoalMinutes}" />
            </div>
            <div class="form-group">
              <label for="goal-cards" class="form-label">Weekly Flashcards Target</label>
              <input type="number" id="goal-cards" class="input" min="10" max="500" value="${state.profile.weeklyCardTarget}" />
            </div>
          </div>

          <div style="display: grid; gap: var(--space-3);">
            ${[
              ['daily', 'Daily study reminder (UI preference)'],
              ['flashcards', 'Flashcard review nudge (UI preference)'],
              ['weekly', 'Weekly progress digest (UI preference)']
            ]
              .map(
                ([key, label]) => `
                <label style="display: flex; align-items: center; justify-content: space-between; gap: 12px; cursor: pointer;">
                  <span style="font-size: var(--text-sm);">${label}</span>
                  <span class="toggle-switch">
                    <input type="checkbox" data-rem-toggle="${key}" ${state.profile.reminders[key] ? 'checked' : ''} />
                    <span class="toggle-slider"></span>
                  </span>
                </label>
              `
              )
              .join('')}
          </div>
        </section>

        <section class="card card-padding" style="border-color: var(--color-danger-border);">
          <h2 style="font-size: var(--text-lg); color: var(--color-danger); margin-bottom: 6px;">Demo & Session Data Reset</h2>
          <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
            Reset all local preferences, guest study material, flashcard progress, quiz scores, and local planner tasks stored in this browser. Does not delete cloud library items.
          </p>
          <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
            <button type="button" class="btn btn-danger" id="clear-demo-data-btn">
              <i data-lucide="rotate-ccw" class="icon-sm" aria-hidden="true"></i>
              <span>Clear demo data</span>
            </button>
            ${
              state.user
                ? `
                  <button type="button" class="btn btn-danger" id="delete-cloud-materials-btn">
                    <i data-lucide="trash-2" class="icon-sm" aria-hidden="true"></i>
                    <span>Delete my saved materials</span>
                  </button>
                `
                : ''
            }
          </div>
        </section>
      </div>
    </div>
  `;
}

export function bindSettingsEvents(container, rerender) {
  container.querySelectorAll('[data-avatar-swatch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveProfile({ avatarColor: btn.getAttribute('data-avatar-swatch') });
      rerender();
    });
  });

  const profForm = container.querySelector('#settings-profile-form');
  if (profForm) {
    profForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveProfile({
        name: container.querySelector('#prof-name').value.trim() || 'Student',
        email: container.querySelector('#prof-email').value.trim(),
        major: container.querySelector('#prof-major').value.trim(),
        bio: container.querySelector('#prof-bio').value.trim()
      });
      showToast({
        title: 'Profile preferences saved locally',
        message: 'Stored in browser localStorage (no backend connected).',
        type: 'success'
      });
      rerender();
    });
  }

  container.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pref = btn.getAttribute('data-set-theme');
      applyTheme(pref);
      showToast({ title: `Theme set to ${pref}`, type: 'info', duration: 2000 });
      rerender();
    });
  });

  const langSel = container.querySelector('#settings-lang');
  if (langSel) {
    langSel.addEventListener('change', () => {
      setLanguage(langSel.value);
      showToast({ title: 'Language preference updated', type: 'info', duration: 2000 });
    });
  }

  const goalMins = container.querySelector('#goal-minutes');
  if (goalMins) {
    goalMins.addEventListener('change', () => {
      const val = Math.max(10, Math.min(360, Number(goalMins.value) || 45));
      saveProfile({ dailyGoalMinutes: val });
      showToast({ title: `Daily goal set to ${val} mins`, type: 'success', duration: 2000 });
    });
  }

  const goalCards = container.querySelector('#goal-cards');
  if (goalCards) {
    goalCards.addEventListener('change', () => {
      const val = Math.max(10, Math.min(500, Number(goalCards.value) || 60));
      saveProfile({ weeklyCardTarget: val });
      showToast({ title: `Weekly target set to ${val} cards`, type: 'success', duration: 2000 });
    });
  }

  container.querySelectorAll('[data-rem-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const key = cb.getAttribute('data-rem-toggle');
      saveProfile({
        reminders: { ...state.profile.reminders, [key]: cb.checked }
      });
      showToast({ title: 'Notification preference updated', type: 'info', duration: 1800 });
    });
  });

  const loginBtn = container.querySelector('#settings-login-btn');
  if (loginBtn) {
    loginBtn.addEventListener('click', () => {
      openAuthModal('login');
    });
  }

  const logoutBtn = container.querySelector('#settings-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await signOut();
        clearCloudSessionState();
        showToast({ title: 'Logged out', type: 'info', duration: 2000 });
        rerender();
      } catch (err) {
        showToast({ title: 'Log out failed', message: err?.message || 'Try again.', type: 'error' });
      }
    });
  }

  const clearBtn = container.querySelector('#clear-demo-data-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      openModal({
        title: 'Clear all local demo data?',
        bodyHtml:
          '<p class="text-secondary">This resets your local theme, language, planner tasks, flashcard progress, quiz score, and profile edits back to defaults. Cloud-saved materials stay untouched.</p>',
        confirmText: 'Clear Demo Data',
        confirmVariant: 'btn-danger',
        onConfirm: () => {
          clearAllDemoData();
          showToast({ title: 'Local demo data cleared', type: 'info' });
          rerender();
        }
      });
    });
  }

  const deleteCloudBtn = container.querySelector('#delete-cloud-materials-btn');
  if (deleteCloudBtn) {
    deleteCloudBtn.addEventListener('click', () => {
      openModal({
        title: 'Delete all saved cloud materials?',
        bodyHtml:
          '<p class="text-secondary">This permanently deletes all saved study packs and synced progress in your account. This action cannot be undone.</p>',
        confirmText: 'Delete All Saved Materials',
        confirmVariant: 'btn-danger',
        onConfirm: async () => {
          try {
            await deleteAllUserMaterials();
            state.cloudMaterials = [];
            state.cloudProgressLoadedIds.clear();
            state.materialQuizScores = {};
            const fallback = getAllMaterials()[0];
            if (fallback) setActiveMaterial(fallback.id);
            showToast({ title: 'Saved library deleted', type: 'info' });
            rerender();
          } catch (err) {
            showToast({ title: 'Could not delete saved materials', message: err?.message || 'Try again.', type: 'error' });
          }
        }
      });
    });
  }
}

