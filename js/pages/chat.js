/**
 * StudyGenius AI — AI Study Chat Page
 * Calls POST /api/chat for generated materials (with automatic materialText fallback retry if server restarted).
 * Uses sample Q&A fallback for sample materials or when backend is offline.
 */

import {
  state,
  getAllMaterials,
  getActiveMaterial,
  isGeneratedMaterial,
  setActiveMaterial,
  setBackendOffline,
  escapeHtml,
  renderStudyBanner
} from '../state.js';
import { SAMPLE_MATERIALS } from '../data/materials.js';
import { SAMPLE_CHAT_DATA } from '../data/chat.js';
import { sendChatQuestion, getFriendlyErrorMessage } from '../api.js';
import { ensureFullMaterialLoaded, loadCloudMaterialProgress } from '../db.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const chatUi = {
  isTyping: false,
  showSlowHint: false,
  mobileSourceOpen: false,
  draftInput: '',
  lastError: '',
  lastFailedPrompt: ''
};

let slowHintTimer = null;
function clearSlowHintTimer() {
  if (slowHintTimer) {
    clearTimeout(slowHintTimer);
    slowHintTimer = null;
  }
}

function getMessages(mat, isGen) {
  if (!state.chatHistory[mat.id]) {
    state.chatHistory[mat.id] = [
      {
        id: 'msg-welcome-' + mat.id,
        role: 'bot',
        mode: isGen ? 'ai' : 'demo',
        text: isGen
          ? `Ask any question about "${mat.title}". Answers are generated from your uploaded/extracted material.`
          : `Hi! I'm running in Demo Mode on "${mat.title}". Click a suggested question below or ask about a concept from the source panel.`,
        time: 'Now'
      }
    ];
  }
  return state.chatHistory[mat.id];
}

function generateDemoReply(matId, matTitle, userPrompt) {
  const data = SAMPLE_CHAT_DATA[matId];
  const lower = userPrompt.toLowerCase();

  if (data && data.qaPairs) {
    const matched = data.qaPairs.find((pair) =>
      pair.keywords.some((kw) => lower.includes(kw))
    );
    if (matched) return matched.answer;
  }

  return `Based on the sample excerpts for "${matTitle}", this Demo response uses pre-built sample Q&A. Try one of the suggested questions below or generate your own material on the Upload page.`;
}

function getSourcePanelContext(mat, isGen) {
  if (isGen) {
    const concepts = (mat.notes?.keyConcepts || [])
      .slice(0, 3)
      .map((c) => `${c.term}: ${c.detail}`);
    const snippet = mat.sourceText
      ? mat.sourceText.slice(0, 280) + (mat.sourceText.length > 280 ? '...' : '')
      : '';

    return {
      excerpts: concepts.length ? concepts : snippet ? [snippet] : [mat.description],
      suggestedQuestions: [
        `Summarize the main ideas in "${mat.title}"`,
        'What are the most important exam points here?',
        'Explain the hardest concept in simple terms'
      ]
    };
  }

  return SAMPLE_CHAT_DATA[mat.id] || SAMPLE_CHAT_DATA[SAMPLE_MATERIALS[0].id];
}

export function renderChatPage() {
  const materials = getAllMaterials();
  const mat = getActiveMaterial();
  const isGen = isGeneratedMaterial(mat);
  const bannerHtml = renderStudyBanner({
    isGenerated: isGen,
    detail: isGen
      ? `Chat grounded in "${mat.title}" (${mat.sourceType}).`
      : 'Simulated study chat. Every demo reply is labelled "Demo response".'
  });

  if (mat?.isSavedCloud && mat?.isSummaryOnly) {
    return `
      ${bannerHtml}
      <div class="card card-padding" style="text-align: center; padding: var(--space-8);">
        <p class="text-secondary">Loading saved study material context for AI Chat...</p>
      </div>
    `;
  }

  if (isGen && mat.options?.chat === false) {
    return `
      ${bannerHtml}
      <div class="page-header">
        <div>
          <h1 class="page-title">AI Study Chat</h1>
          <p class="page-subtitle">Ask questions grounded in your selected study material.</p>
        </div>
        <select id="chat-mat-select" class="select" style="width: auto; min-width: 220px;" aria-label="Switch material context">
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

      <div class="empty-state">
        <div class="empty-state-icon">
          <i data-lucide="message-square-off" class="icon-xl" aria-hidden="true"></i>
        </div>
        <h3>AI Chat Was Not Enabled for This Pack</h3>
        <p>The "AI Chat" option was unchecked when generating <strong>${escapeHtml(mat.title)}</strong>.</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
          <a href="#/upload" class="btn btn-primary">Generate with AI Chat</a>
          <a href="#/notes" class="btn btn-secondary">Read Notes</a>
        </div>
      </div>
    `;
  }

  const chatData = getSourcePanelContext(mat, isGen);
  const messages = getMessages(mat, isGen);

  return `
    ${bannerHtml}

    <div class="page-header">
      <div>
        <h1 class="page-title">AI Study Chat</h1>
        <p class="page-subtitle">Ask questions grounded in your selected study material.</p>
      </div>
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="btn btn-secondary btn-sm" id="toggle-source-drawer-btn">
          <i data-lucide="panel-right" class="icon-sm" aria-hidden="true"></i>
          <span>Source Panel</span>
        </button>
        <button type="button" class="btn btn-ghost btn-sm" id="clear-chat-btn">
          <i data-lucide="trash-2" class="icon-sm" aria-hidden="true"></i>
          <span>Clear Chat</span>
        </button>
      </div>
    </div>

    <div class="chat-layout">
      <!-- Chat Stream -->
      <section class="card chat-panel" aria-label="Study chat conversation">
        <div class="chat-messages" id="chat-messages-list">
          ${messages
            .map((m) => {
              const isAiReply = m.mode === 'ai';
              const badgeCls = isAiReply ? 'badge-primary' : 'badge-warning';
              const badgeLabel = isAiReply
                ? 'AI response (based on your material)'
                : 'Demo response';
              return `
                <div class="chat-bubble-row ${m.role === 'user' ? 'is-user' : 'is-bot'}">
                  <div class="avatar-circle" style="width: 32px; height: 32px; font-size: 11px; ${
                    m.role === 'user'
                      ? `background: ${escapeHtml(state.profile.avatarColor)};`
                      : 'background: var(--color-surface-subtle); color: var(--color-primary); border: 1px solid var(--color-border);'
                  }">
                    ${m.role === 'user' ? 'YOU' : 'AI'}
                  </div>
                  <div style="min-width: 0;">
                    <div class="chat-bubble">
                      ${
                        m.role === 'bot'
                          ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
                               <span class="badge ${badgeCls}" style="font-size: 10px; padding: 1px 7px;">${badgeLabel}</span>
                               <span class="text-muted" style="font-size: 11px;">${escapeHtml(m.time)}</span>
                             </div>`
                          : ''
                      }
                      <div style="white-space: pre-wrap;">${escapeHtml(m.text)}</div>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}

          ${
            chatUi.isTyping
              ? `
                <div class="chat-bubble-row is-bot">
                  <div class="avatar-circle" style="width: 32px; height: 32px; font-size: 11px; background: var(--color-surface-subtle); color: var(--color-primary); border: 1px solid var(--color-border);">AI</div>
                  <div class="chat-bubble" aria-label="StudyGenius AI is typing">
                    <div class="typing-dots"><span></span><span></span><span></span></div>
                    <div id="chat-slow-hint" class="text-muted" style="font-size: 11px; margin-top: 4px;" ${chatUi.showSlowHint ? '' : 'hidden'}>
                      This can take 20 to 40 seconds
                    </div>
                  </div>
                </div>
              `
              : ''
          }
        </div>

        ${
          chatUi.lastError
            ? `
              <div style="padding: 8px var(--space-4); background: var(--color-danger-bg); border-top: 1px solid var(--color-danger-border); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;" role="alert">
                <span style="font-size: var(--text-xs); color: var(--color-danger); font-weight: 600;">${escapeHtml(chatUi.lastError)}</span>
                <button type="button" class="btn btn-secondary btn-sm" id="retry-chat-btn">Retry</button>
              </div>
            `
            : ''
        }

        <!-- Suggested Question Chips -->
        <div style="padding: 8px var(--space-4); border-top: 1px solid var(--color-border); display: flex; flex-wrap: wrap; gap: 6px; background: var(--color-surface-subtle);">
          ${chatData.suggestedQuestions
            .map(
              (q) => `
              <button type="button" class="chip" data-suggested-q="${escapeHtml(q)}" ${chatUi.isTyping ? 'disabled' : ''}>
                <i data-lucide="sparkles" class="icon-sm" style="color: var(--color-primary);" aria-hidden="true"></i>
                <span>${escapeHtml(q)}</span>
              </button>
            `
            )
            .join('')}
        </div>

        <!-- Input Bar -->
        <form class="chat-input-bar" id="chat-form">
          <div style="display: flex; gap: var(--space-2); align-items: flex-end;">
            <label for="chat-input" class="sr-only">Ask a question about ${escapeHtml(mat.title)}</label>
            <textarea
              id="chat-input"
              class="textarea"
              rows="2"
              style="min-height: 46px; max-height: 130px; padding: 10px 14px;"
              placeholder="Ask a question about ${escapeHtml(mat.title)}... (Enter to send, Shift+Enter for newline)"
            >${escapeHtml(chatUi.draftInput)}</textarea>
            <button type="submit" class="btn btn-primary" style="height: 46px; padding: 0 18px;" ${chatUi.isTyping ? 'disabled' : ''}>
              <i data-lucide="send" class="icon-sm" aria-hidden="true"></i>
              <span>Send</span>
            </button>
          </div>
        </form>
      </section>

      <!-- Source Material Side Panel -->
      <aside class="card chat-source-panel ${chatUi.mobileSourceOpen ? 'is-mobile-open' : ''}" aria-label="Source material context">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-3);">
          <h2 style="font-size: var(--text-base);">Based On Material</h2>
          <span class="badge badge-primary">${escapeHtml(mat.sourceType)}</span>
        </div>

        <div class="form-group" style="margin-bottom: var(--space-4);">
          <label for="chat-mat-select" class="sr-only">Switch material context</label>
          <select id="chat-mat-select" class="select">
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

        <div style="padding: var(--space-3); border-radius: var(--radius-md); background: var(--color-surface-subtle); border: 1px solid var(--color-border); margin-bottom: var(--space-4);">
          <div style="font-weight: 600; font-size: var(--text-sm); margin-bottom: 4px;">${escapeHtml(mat.title)}</div>
          <div class="text-muted" style="font-size: var(--text-xs); margin-bottom: 8px;">${escapeHtml(mat.sourceLabel)}</div>
          <p class="text-secondary" style="font-size: var(--text-xs); line-height: 1.5;">${escapeHtml(mat.description)}</p>
        </div>

        <div style="font-size: var(--text-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-muted); margin-bottom: var(--space-2);">
          ${isGen ? 'Key Context Excerpts' : 'Sample Grounding Excerpts'}
        </div>
        <ul style="display: grid; gap: 8px;">
          ${chatData.excerpts
            .map(
              (ex) => `
              <li style="padding: 9px 11px; border-radius: var(--radius-sm); background: var(--color-bg); border: 1px solid var(--color-border); font-size: var(--text-xs); color: var(--color-text-secondary); line-height: 1.5;">
                ${escapeHtml(ex)}
              </li>
            `
            )
            .join('')}
        </ul>
      </aside>
    </div>
  `;
}

export function bindChatEvents(container, rerender) {
  const mat = getActiveMaterial();
  const isGen = isGeneratedMaterial(mat);

  if (state.user && mat?.isSavedCloud && mat?.isSummaryOnly) {
    Promise.all([ensureFullMaterialLoaded(mat.id), loadCloudMaterialProgress(mat.id)])
      .then(() => {
        if (container.isConnected) rerender();
      })
      .catch(() => {
        showToast({ title: 'Could not load saved material for chat', type: 'error' });
      });
    return;
  }

  const matSel = container.querySelector('#chat-mat-select');
  if (matSel) {
    matSel.addEventListener('change', () => {
      setActiveMaterial(matSel.value);
      chatUi.lastError = '';
      rerender();
    });
  }

  if (isGen && mat.options?.chat === false) return;

  const listEl = container.querySelector('#chat-messages-list');
  if (listEl) {
    listEl.scrollTop = listEl.scrollHeight;
  }

  const askBackendWithFallback = async (cleanPrompt, msgs) => {
    const recentHistory = msgs
      .slice(0, -1) // exclude current user message just pushed
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    const fallbackText =
      mat.sourceText ||
      [mat.notes?.summary, ...(mat.notes?.examPoints || [])].filter(Boolean).join('\n') ||
      mat.title;

    try {
      const res = await sendChatQuestion({
        materialId: mat.id,
        history: recentHistory,
        question: cleanPrompt
      });
      setBackendOffline(false);
      return res.answer;
    } catch (err) {
      // If server restarted and materialId is not in memory, retry once with stored materialText
      if (err?.code === 'MATERIAL_NOT_FOUND' || err?.status === 404) {
        const res = await sendChatQuestion({
          materialText: fallbackText,
          materialTitle: mat.title,
          history: recentHistory,
          question: cleanPrompt
        });
        setBackendOffline(false);
        return res.answer;
      }
      throw err;
    }
  };

  const sendPrompt = async (text, isRetry = false) => {
    const clean = text.trim();
    if (!clean || chatUi.isTyping) return;

    const msgs = getMessages(mat, isGen);
    if (!isRetry) {
      msgs.push({
        id: 'u-' + Date.now(),
        role: 'user',
        text: clean,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }

    chatUi.draftInput = '';
    chatUi.lastError = '';
    chatUi.lastFailedPrompt = '';
    chatUi.showSlowHint = false;
    chatUi.isTyping = true;
    clearSlowHintTimer();
    rerender();

    if (!isGen) {
      setTimeout(() => {
        const reply = generateDemoReply(mat.id, mat.title, clean);
        msgs.push({
          id: 'b-' + Date.now(),
          role: 'bot',
          mode: 'demo',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        chatUi.isTyping = false;
        chatUi.showSlowHint = false;
        rerender();
      }, 450);
      return;
    }

    slowHintTimer = setTimeout(() => {
      if (!chatUi.isTyping) return;
      chatUi.showSlowHint = true;
      const hintEl = document.getElementById('chat-slow-hint');
      if (hintEl) hintEl.hidden = false;
    }, 8000);

    try {
      const answer = await askBackendWithFallback(clean, msgs);
      msgs.push({
        id: 'b-' + Date.now(),
        role: 'bot',
        mode: 'ai',
        text: answer,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    } catch (err) {
      if (err?.isNetworkError) {
        setBackendOffline(true);
      }
      chatUi.lastError = getFriendlyErrorMessage(err);
      chatUi.lastFailedPrompt = clean;
      showToast({ title: 'Chat request failed', message: chatUi.lastError, type: 'error' });
    } finally {
      clearSlowHintTimer();
      chatUi.isTyping = false;
      chatUi.showSlowHint = false;
      rerender();
    }
  };

  const form = container.querySelector('#chat-form');
  const input = container.querySelector('#chat-input');

  if (input) {
    input.addEventListener('input', () => {
      chatUi.draftInput = input.value;
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendPrompt(input.value);
      }
    });
  }

  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      sendPrompt(input.value);
    });
  }

  const retryBtn = container.querySelector('#retry-chat-btn');
  if (retryBtn && chatUi.lastFailedPrompt) {
    retryBtn.addEventListener('click', () => {
      sendPrompt(chatUi.lastFailedPrompt, true);
    });
  }

  container.querySelectorAll('[data-suggested-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sendPrompt(btn.getAttribute('data-suggested-q'));
    });
  });

  const toggleDrawerBtn = container.querySelector('#toggle-source-drawer-btn');
  if (toggleDrawerBtn) {
    toggleDrawerBtn.addEventListener('click', () => {
      chatUi.mobileSourceOpen = !chatUi.mobileSourceOpen;
      rerender();
    });
  }

  const clearBtn = container.querySelector('#clear-chat-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      openModal({
        title: 'Clear chat history?',
        bodyHtml: `<p class="text-secondary">This removes all messages for <strong>${escapeHtml(
          mat.title
        )}</strong> in this session.</p>`,
        confirmText: 'Clear Chat',
        confirmVariant: 'btn-danger',
        onConfirm: () => {
          delete state.chatHistory[mat.id];
          chatUi.lastError = '';
          showToast({ title: 'Chat cleared', type: 'info', duration: 2000 });
          rerender();
        }
      });
    });
  }

  return () => clearSlowHintTimer();
}
