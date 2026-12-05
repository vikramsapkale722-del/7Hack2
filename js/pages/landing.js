/**
 * StudyGenius AI — Landing Page
 */

import { resolveTheme, state, toggleThemeQuick, refreshIcons } from '../state.js';

const FAQ_ITEMS = [
  {
    q: 'What study sources can I bring into StudyGenius AI?',
    a: 'You can import YouTube lecture URLs, upload PDF, DOCX, or PPT/PPTX documents, or paste raw study text. In this frontend-only preview, uploads and links validate client-side and display curated sample outputs.'
  },
  {
    q: 'Is real AI generation or cloud saving active right now?',
    a: 'No. This phase is a pure frontend showcase. All notes, flashcards, quizzes, and chat replies come from replaceable sample JS modules, and your preferences/progress are stored locally in your browser via localStorage.'
  },
  {
    q: 'Which languages are supported in the AI Notes preview?',
    a: 'You can switch between English, Hindi, and Marathi sample note translations directly in the AI Notes toolbar.'
  },
  {
    q: 'Can I use keyboard shortcuts for flashcards and modals?',
    a: 'Yes! Press Space or Enter to flip a flashcard, Left/Right arrows to move through the deck, K/R to mark Know It or Review Again, and Esc to close any modal dialog.'
  }
];

export function renderLandingPage() {
  const isDark = resolveTheme(state.themePref) === 'dark';

  return `
    <div class="landing-page">
      <header class="landing-nav">
        <div class="landing-container landing-nav-inner">
          <a href="#/landing" class="brand-link">
            <img src="assets/logo.svg" alt="" class="brand-logo" />
            <span>StudyGenius AI</span>
          </a>

          <nav class="landing-links" aria-label="Landing navigation">
            <button type="button" class="btn btn-ghost btn-sm" data-scroll-target="sources">Sources</button>
            <button type="button" class="btn btn-ghost btn-sm" data-scroll-target="features">Features</button>
            <button type="button" class="btn btn-ghost btn-sm" data-scroll-target="how-it-works">How It Works</button>
            <button type="button" class="btn btn-ghost btn-sm" data-scroll-target="faq">FAQ</button>
          </nav>

          <div class="landing-nav-actions">
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              data-action="landing-theme-toggle"
              aria-label="Toggle color theme"
            >
              <i data-lucide="${isDark ? 'sun' : 'moon'}" class="icon" aria-hidden="true"></i>
            </button>
            <a href="#/dashboard" class="btn btn-secondary btn-sm">Dashboard</a>
            <a href="#/upload" class="btn btn-primary btn-sm">Get Started</a>
          </div>
        </div>
      </header>

      <main id="main-content">
        <!-- Hero Section -->
        <section class="hero-section">
          <div class="landing-container hero-grid">
            <div>
              <div class="hero-eyebrow">
                <i data-lucide="sparkles" class="icon-sm" aria-hidden="true"></i>
                <span>Frontend Preview • Interactive Sample Workspace</span>
              </div>
              <h1 class="hero-title">
                Learn Smarter. Understand Faster. <span class="text-gradient">Remember Longer.</span>
              </h1>
              <p class="hero-subtitle">
                Turn any YouTube lecture, PDF/PPTX/DOCX file, or pasted study notes into structured summaries, active-recall flashcards, MCQ quizzes with explanations, and an interactive study chat.
              </p>
              <div class="hero-ctas">
                <a href="#/upload" class="btn btn-primary btn-lg">
                  <span>Get Started</span>
                  <i data-lucide="arrow-right" class="icon" aria-hidden="true"></i>
                </a>
                <button type="button" class="btn btn-secondary btn-lg" data-scroll-target="features">
                  <i data-lucide="compass" class="icon" aria-hidden="true"></i>
                  <span>Explore Features</span>
                </button>
              </div>
              <div class="hero-trust">
                <span class="hero-trust-item">
                  <i data-lucide="check-circle-2" class="icon-sm" style="color: var(--color-success);" aria-hidden="true"></i>
                  No sign-up required to explore
                </span>
                <span class="hero-trust-item">
                  <i data-lucide="languages" class="icon-sm" style="color: var(--color-primary);" aria-hidden="true"></i>
                  English, Hindi & Marathi sample notes
                </span>
                <span class="hero-trust-item">
                  <i data-lucide="flask-conical" class="icon-sm" style="color: var(--color-warning);" aria-hidden="true"></i>
                  Demo mode with realistic sample data
                </span>
              </div>
            </div>

            <!-- Pure CSS/SVG Product Mockup -->
            <div class="hero-mockup" aria-label="StudyGenius AI workspace preview">
              <div class="mockup-chrome">
                <div class="mockup-dots" aria-hidden="true">
                  <span></span><span></span><span></span>
                </div>
                <span class="badge badge-primary">StudyGenius Workspace</span>
                <span class="badge badge-warning">Sample Preview</span>
              </div>
              <div class="mockup-body">
                <div class="mockup-source-bar">
                  <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                    <i data-lucide="video" class="icon-sm" style="color: var(--color-danger);" aria-hidden="true"></i>
                    <strong class="truncate">Neural Networks & Backpropagation (18:42)</strong>
                  </div>
                  <span class="badge badge-success">4 Outputs Ready</span>
                </div>

                <div class="mockup-panels">
                  <div class="mockup-card">
                    <div class="mockup-card-title">
                      <i data-lucide="file-text" class="icon-sm" style="color: var(--color-primary);" aria-hidden="true"></i>
                      Structured AI Notes
                    </div>
                    <div class="mockup-line" style="width: 92%;"></div>
                    <div class="mockup-line" style="width: 78%;"></div>
                    <div class="mockup-line" style="width: 85%;"></div>
                    <div style="display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap;">
                      <span class="badge badge-neutral">Key Concepts</span>
                      <span class="badge badge-purple">Quick Revision</span>
                    </div>
                  </div>

                  <div class="mockup-flashcard">
                    <div style="display: flex; justify-content: space-between; align-items: center; opacity: 0.9; margin-bottom: 8px;">
                      <span style="font-weight: 700;">Flashcard 2/6</span>
                      <i data-lucide="rotate-3d" class="icon-sm" aria-hidden="true"></i>
                    </div>
                    <p style="font-weight: 600; line-height: 1.4;">
                      What exact role does Backpropagation play in training?
                    </p>
                  </div>
                </div>

                <div class="mockup-card" style="display: flex; align-items: center; justify-content: space-between; gap: 10px;">
                  <div style="display: flex; align-items: center; gap: 8px; font-size: var(--text-xs);">
                    <i data-lucide="message-square-text" class="icon-sm" style="color: var(--color-purple);" aria-hidden="true"></i>
                    <span>"Explain the chain rule simply" → <strong>Demo response ready</strong></span>
                  </div>
                  <a href="#/notes" class="btn btn-soft btn-sm">Open Studio</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Input Sources -->
        <section id="sources" class="landing-section">
          <div class="landing-container">
            <div class="section-heading">
              <span class="section-eyebrow">Flexible Inputs</span>
              <h2>Bring Any Study Source Into One Workspace</h2>
              <p>Start from lecture videos, course slides, textbook chapters, or your own rough notes.</p>
            </div>

            <div class="grid grid-3">
              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-danger-bg); color: var(--color-danger);">
                  <i data-lucide="video" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">YouTube Lectures</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Paste a <code>youtube.com</code> or <code>youtu.be</code> URL with instant client-side validation and thumbnail preview.
                </p>
              </article>

              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-info-bg); color: var(--color-primary);">
                  <i data-lucide="file-up" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">PDF, PPTX & DOCX</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Drag-and-drop documents up to 25 MB with file-type validation, metadata preview, and output customization.
                </p>
              </article>

              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-success-bg); color: var(--color-success);">
                  <i data-lucide="align-left" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">Pasted Study Text</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Drop in class transcripts, textbook excerpts, or revision outlines with live word and character counts.
                </p>
              </article>
            </div>
          </div>
        </section>

        <!-- Core Features -->
        <section id="features" class="landing-section landing-section-alt">
          <div class="landing-container">
            <div class="section-heading">
              <span class="section-eyebrow">Four Study Modes</span>
              <h2>Everything You Need to Master Difficult Topics</h2>
              <p>Switch seamlessly between reading, recalling, testing, and asking follow-up questions.</p>
            </div>

            <div class="grid grid-4">
              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-info-bg); color: var(--color-primary);">
                  <i data-lucide="file-text" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">Structured Notes</h3>
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 14px;">
                  TOC rail, key concepts, definitions, exam points, highlight mode, print & .md/.txt download.
                </p>
                <a href="#/notes" class="btn btn-ghost btn-sm" style="padding-left: 0;">Explore Notes →</a>
              </article>

              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-purple-bg); color: var(--color-purple-text);">
                  <i data-lucide="layers" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">3D Flashcards</h3>
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 14px;">
                  Interactive 3D flip cards with Know It / Review tracking, shuffle, keyboard shortcuts, and summary.
                </p>
                <a href="#/flashcards" class="btn btn-ghost btn-sm" style="padding-left: 0;">Practice Cards →</a>
              </article>

              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-warning-bg); color: var(--color-warning);">
                  <i data-lucide="check-square" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">MCQ Quizzes</h3>
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 14px;">
                  Difficulty filters, optional timer, navigator dots, score ring, and per-question explanations.
                </p>
                <a href="#/quiz" class="btn btn-ghost btn-sm" style="padding-left: 0;">Take a Quiz →</a>
              </article>

              <article class="card card-padding card-interactive">
                <div class="feature-icon-box" style="background: var(--color-success-bg); color: var(--color-success);">
                  <i data-lucide="message-square-text" class="icon-lg" aria-hidden="true"></i>
                </div>
                <h3 style="margin-bottom: 8px;">AI Study Chat</h3>
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: 14px;">
                  Ask targeted questions grounded in a source material drawer with suggested starter prompts.
                </p>
                <a href="#/chat" class="btn btn-ghost btn-sm" style="padding-left: 0;">Open Chat →</a>
              </article>
            </div>
          </div>
        </section>

        <!-- How It Works -->
        <section id="how-it-works" class="landing-section">
          <div class="landing-container">
            <div class="section-heading">
              <span class="section-eyebrow">Workflow</span>
              <h2>From Raw Material to Exam-Ready in 4 Steps</h2>
              <p>A clean, distraction-free study loop designed for speed and long-term retention.</p>
            </div>

            <div class="grid grid-4">
              <div class="card card-padding">
                <div class="step-number">1</div>
                <h3 style="margin-bottom: 6px;">Add Your Source</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Choose a document, YouTube lecture link, or paste study text directly into the workspace.
                </p>
              </div>
              <div class="card card-padding">
                <div class="step-number">2</div>
                <h3 style="margin-bottom: 6px;">Configure Outputs</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Select notes detail level, output language, quiz difficulty, and question count.
                </p>
              </div>
              <div class="card card-padding">
                <div class="step-number">3</div>
                <h3 style="margin-bottom: 6px;">Review & Recall</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Read structured notes with Quick Revision boxes, then flip 3D flashcards to lock in concepts.
                </p>
              </div>
              <div class="card card-padding">
                <div class="step-number">4</div>
                <h3 style="margin-bottom: 6px;">Test & Plan</h3>
                <p class="text-secondary" style="font-size: var(--text-sm);">
                  Verify mastery with timed MCQ quizzes and schedule follow-up blocks in your Study Planner.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- Illustrative Statistics & Sample Testimonials -->
        <section class="landing-section landing-section-alt">
          <div class="landing-container">
            <div class="section-heading">
              <span class="section-eyebrow">Illustrative / Sample Metrics</span>
              <h2>Built for Active Recall & Faster Revision</h2>
              <p>Note: Figures below are illustrative design targets / sample data for this frontend preview.</p>
            </div>

            <div class="grid grid-4" style="margin-bottom: var(--space-7);">
              <div class="card stat-card">
                <div class="stat-value text-gradient">4-in-1</div>
                <div class="text-secondary" style="font-size: var(--text-sm); margin-top: 4px;">Notes, Cards, Quiz & Chat</div>
              </div>
              <div class="card stat-card">
                <div class="stat-value text-gradient">3x</div>
                <div class="text-secondary" style="font-size: var(--text-sm); margin-top: 4px;">Faster Revision Setup (Sample)</div>
              </div>
              <div class="card stat-card">
                <div class="stat-value text-gradient">3</div>
                <div class="text-secondary" style="font-size: var(--text-sm); margin-top: 4px;">Sample Note Languages</div>
              </div>
              <div class="card stat-card">
                <div class="stat-value text-gradient">100%</div>
                <div class="text-secondary" style="font-size: var(--text-sm); margin-top: 4px;">Keyboard & Mobile Ready</div>
              </div>
            </div>

            <div style="text-align: center; margin-bottom: var(--space-4);">
              <span class="badge badge-neutral">Sample Student Stories (Illustrative)</span>
            </div>
            <div class="grid grid-3">
              <article class="card card-padding">
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
                  “Having the Quick Revision box right beside the Table of Contents cuts my pre-exam review time dramatically.”
                </p>
                <div style="font-weight: 600; font-size: var(--text-sm);">Riya Deshmukh</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Sample Profile • B.Tech CS Student</div>
              </article>
              <article class="card card-padding">
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
                  “Switching between 3D flashcards with Space/Arrows and immediately jumping into a 6-question quiz keeps me focused.”
                </p>
                <div style="font-weight: 600; font-size: var(--text-sm);">Kabir Nair</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Sample Profile • Biology Undergrad</div>
              </article>
              <article class="card card-padding">
                <p class="text-secondary" style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
                  “The weekly study planner and clean dark mode make late-night economics revision effortless on my laptop and phone.”
                </p>
                <div style="font-weight: 600; font-size: var(--text-sm);">Meera Kulkarni</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Sample Profile • Law & Economics</div>
              </article>
            </div>
          </div>
        </section>

        <!-- FAQ Accordion -->
        <section id="faq" class="landing-section">
          <div class="landing-container">
            <div class="section-heading">
              <span class="section-eyebrow">FAQ</span>
              <h2>Frequently Asked Questions</h2>
              <p>Clear answers about how this frontend works and what is simulated in Demo Mode.</p>
            </div>

            <div class="faq-list">
              ${FAQ_ITEMS.map(
                (item, idx) => `
                <div class="faq-item">
                  <button
                    type="button"
                    class="faq-trigger"
                    aria-expanded="${idx === 0 ? 'true' : 'false'}"
                    aria-controls="faq-panel-${idx}"
                    data-faq-btn="${idx}"
                  >
                    <span>${item.q}</span>
                    <i data-lucide="chevron-down" class="icon" aria-hidden="true"></i>
                  </button>
                  <div id="faq-panel-${idx}" class="faq-answer" ${idx === 0 ? '' : 'hidden'}>
                    ${item.a}
                  </div>
                </div>
              `
              ).join('')}
            </div>
          </div>
        </section>

        <!-- Final CTA -->
        <section class="landing-section" style="padding-top: 0;">
          <div class="landing-container">
            <div class="cta-banner">
              <h2 style="font-size: clamp(1.5rem, 3vw, 2.15rem); margin-bottom: var(--space-3);">
                Ready to Try the StudyGenius AI Workspace?
              </h2>
              <p style="max-width: 560px; margin: 0 auto var(--space-5); opacity: 0.92;">
                Explore the interactive Upload studio, structured AI Notes, 3D Flashcards, MCQ Quizzes, Study Chat, and Planner right in your browser.
              </p>
              <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: var(--space-3);">
                <a href="#/dashboard" class="btn btn-lg" style="background: #FFFFFF; color: #1E40AF;">
                  Launch Dashboard
                </a>
                <a href="#/upload" class="btn btn-lg" style="background: rgba(255,255,255,0.16); color: #FFFFFF; border-color: rgba(255,255,255,0.35);">
                  Try Create / Upload
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer class="landing-footer">
        <div class="landing-container">
          <div class="footer-grid">
            <div>
              <a href="#/landing" class="brand-link" style="margin-bottom: var(--space-3);">
                <img src="assets/logo.svg" alt="" class="brand-logo" />
                <span>StudyGenius AI</span>
              </a>
              <p class="text-secondary" style="font-size: var(--text-sm); max-width: 280px;">
                Learn Smarter. Understand Faster. Remember Longer. Frontend demo with curated sample study datasets.
              </p>
            </div>
            <div class="footer-col">
              <h4>Workspace</h4>
              <ul>
                <li><a href="#/dashboard">Dashboard</a></li>
                <li><a href="#/upload">Create / Upload</a></li>
                <li><a href="#/library">Library</a></li>
                <li><a href="#/planner">Study Planner</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Study Modes</h4>
              <ul>
                <li><a href="#/notes">AI Notes</a></li>
                <li><a href="#/flashcards">Flashcards</a></li>
                <li><a href="#/quiz">MCQ Quiz</a></li>
                <li><a href="#/chat">AI Study Chat</a></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Preferences</h4>
              <ul>
                <li><a href="#/settings">Profile & Settings</a></li>
                <li><button type="button" class="btn btn-ghost btn-sm" style="padding: 0;" data-scroll-target="faq">FAQ & Demo Scope</button></li>
              </ul>
            </div>
          </div>
          <div style="border-top: 1px solid var(--color-border); padding-top: var(--space-4); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: var(--text-xs); color: var(--color-text-muted);">
            <span>StudyGenius AI — Frontend-Only Interactive Demo</span>
            <span>No backend connected • Sample data only</span>
          </div>
        </div>
      </footer>
    </div>
  `;
}

export function bindLandingEvents(container) {
  const themeBtn = container.querySelector('[data-action="landing-theme-toggle"]');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = toggleThemeQuick();
      themeBtn.innerHTML = `<i data-lucide="${next === 'dark' ? 'sun' : 'moon'}" class="icon" aria-hidden="true"></i>`;
      refreshIcons();
    });
  }

  container.querySelectorAll('[data-scroll-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-scroll-target');
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  container.querySelectorAll('[data-faq-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = btn.getAttribute('data-faq-btn');
      const panel = container.querySelector(`#faq-panel-${idx}`);
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });
}

