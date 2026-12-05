/**
 * StudyGenius AI — Supabase Authentication & Auth Modal UI
 * Falls back cleanly to Guest Mode when Supabase placeholders are unconfigured.
 */

import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  SUPABASE_CDN_URL,
  isSupabaseConfigured
} from './supabaseConfig.js';
import { state, escapeHtml } from './state.js';
import { openModal, closeModal } from './components/modal.js';
import { showToast } from './components/toast.js';

let supabaseClient = null;
let authSubscription = null;
let authInitPromise = null;

export function getSupabaseClient() {
  return supabaseClient;
}

export function mapAuthError(err) {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Incorrect email or password.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email address via the link we sent before logging in.';
  }
  if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('user_already_exists')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (msg.includes('password') && msg.includes('at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (msg.includes('valid email') || msg.includes('invalid format')) {
    return 'Please enter a valid email address.';
  }
  if (msg.includes('rate limit') || msg.includes('too many')) {
    return 'Too many authentication attempts. Please wait a moment and try again.';
  }
  if (msg.includes('fetch') || msg.includes('network') || err?.name === 'TypeError') {
    return 'Network error while reaching authentication service. Check your connection and try again.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

async function loadCreateClient() {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    return window.supabase.createClient;
  }

  if (/(\+esm|\.mjs)(\?|$)/i.test(SUPABASE_CDN_URL)) {
    const mod = await import(SUPABASE_CDN_URL);
    return mod.createClient;
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-supabase-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.supabase?.createClient) resolve(window.supabase.createClient);
        else reject(new Error('Supabase SDK did not initialize.'));
      });
      existing.addEventListener('error', () => reject(new Error('Failed to load Supabase SDK.')));
      return;
    }

    const script = document.createElement('script');
    script.src = SUPABASE_CDN_URL;
    script.async = true;
    script.dataset.supabaseSdk = 'true';
    const timer = setTimeout(() => reject(new Error('Supabase SDK timed out.')), 25000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        resolve(window.supabase.createClient);
      } else {
        reject(new Error('Supabase SDK did not expose createClient.'));
      }
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Failed to load Supabase SDK.'));
    };
    document.head.appendChild(script);
  });
}

export async function initAuth(onAuthChange) {
  if (authInitPromise) return authInitPromise;

  authInitPromise = (async () => {
    state.supabaseConfigured = isSupabaseConfigured();
    state.supabaseOffline = false;
    if (!state.supabaseConfigured) {
      state.authReady = true;
      state.user = null;
      return null;
    }

    try {
      const createClient = await loadCreateClient();
      supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });

      const { data, error } = await supabaseClient.auth.getSession();
      if (error) {
        throw error;
      }
      state.user = data?.session?.user || null;

      if (authSubscription) {
        authSubscription.unsubscribe();
      }
      const { data: subData } = supabaseClient.auth.onAuthStateChange((event, session) => {
        const nextUser = session?.user || null;
        const prevUserId = state.user?.id || null;
        state.user = nextUser;
        if (typeof onAuthChange === 'function') {
          onAuthChange(event, nextUser, prevUserId);
        }
      });
      authSubscription = subData?.subscription || null;
    } catch {
      state.user = null;
      state.supabaseOffline = true;
      showToast({
        title: 'Accounts temporarily unreachable',
        message: 'Continuing in Guest Mode with local browser storage.',
        type: 'info',
        duration: 4000
      });
    } finally {
      state.authReady = true;
    }

    return state.user;
  })();

  return authInitPromise;
}

export async function signUpWithEmail(email, password) {
  if (!supabaseClient) {
    throw new Error('Accounts are not configured.');
  }
  const { data, error } = await supabaseClient.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
  if (error) throw error;
  return {
    user: data?.user || null,
    session: data?.session || null,
    needsEmailConfirmation: Boolean(data?.user && !data?.session)
  };
}

export async function signInWithEmail(email, password) {
  if (!supabaseClient) {
    throw new Error('Accounts are not configured.');
  }
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: email.trim(),
    password
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.auth.signOut();
  if (error) throw error;
}

export async function openAuthModal(initialTab = 'login', { onAuthenticated } = {}) {
  if (!isSupabaseConfigured()) {
    showToast({
      title: 'Accounts are not configured',
      message: 'Add your Supabase URL and anon key in js/supabaseConfig.js to enable accounts.',
      type: 'info',
      duration: 4000
    });
    return;
  }

  if (!supabaseClient && authInitPromise) {
    showToast({
      title: 'Connecting to account service...',
      type: 'info',
      duration: 2000
    });
    await authInitPromise;
  }

  if (!supabaseClient) {
    showToast({
      title: 'Accounts temporarily unreachable',
      message: 'Unable to load authentication service right now. You can continue in Guest Mode.',
      type: 'warning',
      duration: 4000
    });
    return;
  }

  let activeTab = initialTab === 'signup' ? 'signup' : 'login';

  const buildBody = () => `
    <div>
      <div class="tabs-bar" role="tablist" aria-label="Authentication mode" style="width: 100%; margin-bottom: var(--space-4);">
        <button type="button" role="tab" class="tab-btn" style="flex: 1;" data-auth-tab="login" aria-selected="${activeTab === 'login'}">
          Log in
        </button>
        <button type="button" role="tab" class="tab-btn" style="flex: 1;" data-auth-tab="signup" aria-selected="${activeTab === 'signup'}">
          Sign up
        </button>
      </div>

      <form id="auth-modal-form" style="display: grid; gap: var(--space-3);" novalidate>
        <div class="form-group">
          <label for="auth-email" class="form-label">Email address</label>
          <input type="email" id="auth-email" class="input" autocomplete="email" required placeholder="student@example.edu" />
        </div>

        <div class="form-group">
          <label for="auth-password" class="form-label">Password</label>
          <input type="password" id="auth-password" class="input" autocomplete="${activeTab === 'login' ? 'current-password' : 'new-password'}" required placeholder="At least 6 characters" />
        </div>

        <div class="form-group" id="auth-confirm-group" ${activeTab === 'signup' ? '' : 'hidden'}>
          <label for="auth-password-confirm" class="form-label">Confirm Password</label>
          <input type="password" id="auth-password-confirm" class="input" autocomplete="new-password" placeholder="Re-enter password" />
        </div>

        <div id="auth-error-box" class="form-error" role="alert" hidden></div>
        <div id="auth-info-box" style="padding: 10px 12px; border-radius: var(--radius-sm); background: var(--color-success-bg); border: 1px solid var(--color-success-border); color: var(--color-success); font-size: var(--text-xs); font-weight: 600;" role="status" hidden></div>

        <button type="submit" class="btn btn-primary" id="auth-submit-btn" style="margin-top: var(--space-2);">
          ${activeTab === 'login' ? 'Log in to StudyGenius' : 'Create Account'}
        </button>
      </form>
    </div>
  `;

  openModal({
    title: activeTab === 'login' ? 'Log in to your Study Library' : 'Create a StudyGenius Account',
    bodyHtml: buildBody(),
    footerHtml: `
      <span class="text-muted" style="font-size: var(--text-xs); margin-right: auto;">Guest Mode remains available without an account.</span>
      <button type="button" class="btn btn-secondary btn-sm" data-modal-close>Close</button>
    `,
    onMount: (dialog) => {
      const bindModalBody = () => {
        const titleEl = dialog.querySelector('.modal-title');
        if (titleEl) {
          titleEl.textContent =
            activeTab === 'login' ? 'Log in to your Study Library' : 'Create a StudyGenius Account';
        }

        const emailInput = dialog.querySelector('#auth-email');
        const passInput = dialog.querySelector('#auth-password');
        const confirmInput = dialog.querySelector('#auth-password-confirm');
        const errBox = dialog.querySelector('#auth-error-box');
        const infoBox = dialog.querySelector('#auth-info-box');
        const submitBtn = dialog.querySelector('#auth-submit-btn');
        const form = dialog.querySelector('#auth-modal-form');

        dialog.querySelectorAll('[data-auth-tab]').forEach((tabBtn) => {
          tabBtn.addEventListener('click', () => {
            const next = tabBtn.getAttribute('data-auth-tab');
            if (next === activeTab) return;
            const prevEmail = emailInput?.value || '';
            activeTab = next;
            dialog.querySelector('.modal-body').innerHTML = buildBody();
            const newEmail = dialog.querySelector('#auth-email');
            if (newEmail) newEmail.value = prevEmail;
            bindModalBody();
          });
        });

        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          errBox.hidden = true;
          infoBox.hidden = true;

          const email = emailInput.value.trim();
          const password = passInput.value;

          if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errBox.textContent = 'Please enter a valid email address.';
            errBox.hidden = false;
            emailInput.focus();
            return;
          }
          if (!password || password.length < 6) {
            errBox.textContent = 'Password must be at least 6 characters.';
            errBox.hidden = false;
            passInput.focus();
            return;
          }
          if (activeTab === 'signup' && password !== confirmInput.value) {
            errBox.textContent = 'Passwords do not match.';
            errBox.hidden = false;
            confirmInput.focus();
            return;
          }

          submitBtn.disabled = true;
          submitBtn.textContent = activeTab === 'login' ? 'Signing in...' : 'Creating account...';

          try {
            if (activeTab === 'login') {
              const data = await signInWithEmail(email, password);
              closeModal();
              showToast({
                title: 'Signed in',
                message: `Welcome, ${escapeHtml(data.user?.email || email)}`,
                type: 'success'
              });
              if (typeof onAuthenticated === 'function') {
                onAuthenticated(data.user);
              }
            } else {
              const res = await signUpWithEmail(email, password);
              if (res.needsEmailConfirmation) {
                infoBox.textContent =
                  'Account created! Please check your email and click the confirmation link before logging in.';
                infoBox.hidden = false;
                submitBtn.disabled = false;
                submitBtn.textContent = 'Create Account';
              } else {
                closeModal();
                showToast({
                  title: 'Account created & signed in',
                  message: `Welcome, ${escapeHtml(res.user?.email || email)}`,
                  type: 'success'
                });
                if (typeof onAuthenticated === 'function') {
                  onAuthenticated(res.user);
                }
              }
            }
          } catch (err) {
            errBox.textContent = mapAuthError(err);
            errBox.hidden = false;
            submitBtn.disabled = false;
            submitBtn.textContent =
              activeTab === 'login' ? 'Log in to StudyGenius' : 'Create Account';
          }
        });

        emailInput?.focus();
      };

      bindModalBody();
    }
  });
}
