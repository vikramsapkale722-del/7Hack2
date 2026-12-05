# Vercel Static Deployment Audit & Fix Report

**Project:** StudyGenius AI
**Date:** 2026-12-05
**Target Environment:** Vercel Static Hosting (`main` branch, no build step)

---

## 1. Root Cause of the Blank / Dark-Blue Screen

1. **Primary Root Cause (SyntaxError in `origin/main` commit `f1a6d6e`):**
   - In the committed `HEAD` (`f1a6d6e`) on GitHub `main`, `js/supabaseConfig.js` contained unquoted values for `SUPABASE_URL` (and `SUPABASE_ANON_KEY`), producing:
     `SyntaxError: Unexpected token ':'` at `export const SUPABASE_URL = https://cmujobgplcmbocljbunr.supabase.co;`
   - Because `index.html` loads `js/app.js` as an ES module (`type="module"`), which statically imports `js/auth.js` -> `js/supabaseConfig.js`, this parse error prevented the entire JavaScript module graph from executing.
   - CSS still painted the dark theme body background (`rgb(11, 17, 32)`), while `<div id="app"></div>` remained completely empty — producing the blank dark-blue screen.
   - *(Note: Local working tree fixes in `js/supabaseConfig.js`, `index.html`, `js/app.js`, and `js/auth.js` had not yet been committed and pushed to `origin/main`.)*

2. **Secondary Production & Startup Hazards:**
   - `js/api.js` hardcoded `API_BASE_URL = 'http://127.0.0.1:3000/api'`, which fails on HTTPS Vercel deployments and does not detect production backend unavailability at initial boot unless the user visits `#/upload` or `#/chat`.
   - `index.html` previously loaded Google Fonts stylesheets render-blockingly and `js/supabaseConfig.js` previously pointed to `jsDelivr +esm` (which triggers 25+ chained sub-module fetches).
   - `js/app.js` and `index.html` lacked a global error / module-load recovery UI if an external script or runtime error prevented `#app` from mounting.

---

## 2. Case-Sensitivity Mismatches Found and Corrected

- Audited **38** frontend files, **87** ES module `import` / `export` / dynamic `import()` statements, **14** HTML `src`/`href` attributes, **3** JS `assets/` references, and CSS `url(...)` references against exact on-disk filenames.
- **Mismatches found:** `0` (all module imports include `.js` extensions and match exact casing; all paths use relative POSIX `./` or `../` syntax with no Windows backslashes or `/`-rooted paths).

---

## 3. Missing or Incorrectly Referenced Files

- **Missing local files:** `0` (no 404s for local HTML, CSS, JS, or SVG assets).
- **Root `package-lock.json`:** An empty boilerplate `package-lock.json` (`{ "name": "hack2skill", "packages": {} }`) exists at the repository root without a root `package.json`; harmless for Vercel static hosting (left untouched).

---

## 4. Gitignore & Repository Issues

- `.gitignore` excludes `node_modules/`, `server/node_modules/`, `.env`, `server/.env`, `server/tmp/`, `*.log`, and `.DS_Store`.
- All **38** frontend files and `supabase/schema.sql` are tracked in Git (`git ls-files`).
- **Repository issue:** The fixes in `index.html`, `js/app.js`, `js/auth.js`, `js/supabaseConfig.js`, `js/api.js`, and this audit report exist in the local working tree and must be committed and pushed to `origin/main` for Vercel to redeploy them.
- **CSP:** No `Content-Security-Policy` `<meta>` tag exists in `index.html`.

---

## 5. API Configuration Changes

- Updated [js/api.js](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/js/api.js):
  - Added single `PRODUCTION_API_URL` constant (`''` by default until a hosted backend URL is configured).
  - Configured `API_BASE_URL` to use `'http://localhost:3000/api'` only when `window.location.hostname` is `'localhost'` or `'127.0.0.1'`, and `PRODUCTION_API_URL` for all other hosts.
  - Added an early check in `performFetch()` so an empty `API_BASE_URL` throws `ApiError({ code: 'BACKEND_OFFLINE', isNetworkError: true })` cleanly without issuing a failing 404 fetch against the static Vercel origin.

---

## 6. Startup Resilience Changes

- **[index.html](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/index.html):**
  - Switched Google Fonts `<link>` to non-render-blocking (`media="print" onload="this.media='all'"` + `<noscript>` fallback).
  - Pinned Lucide icons to `https://cdn.jsdelivr.net/npm/lucide@0.468.0/dist/umd/lucide.min.js` (`async`) and added `preconnect` for `https://cdn.jsdelivr.net`.
  - Added an inline pre-boot fallback (`window.__SG_SHOW_BOOT_FALLBACK__`) + `<script type="module" src="js/app.js" onerror="...">` so even a catastrophic ES module parse/load failure renders `'Something failed to load, please refresh'` instead of a blank screen.
- **[js/app.js](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/js/app.js):**
  - Added `renderFatalLoadError()` (`'Something failed to load, please refresh'` + Refresh button) triggered by `window.addEventListener('error', ...)` and `window.addEventListener('unhandledrejection', ...)` whenever `#app` fails to render, while logging full details to `console.error`.
  - Wrapped `initApp()` in `try/catch`, set `window.__SG_BOOTED__ = true` once initial route renders, and added a non-blocking startup `checkHealth()` call so `"Backend offline: showing sample content"` renders immediately when the backend is unreachable in production.
- **[js/auth.js](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/js/auth.js) & [js/supabaseConfig.js](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/js/supabaseConfig.js):**
  - Fixed unquoted string literals in `js/supabaseConfig.js` without altering or exposing secrets.
  - Switched `SUPABASE_CDN_URL` to the pinned single-file build (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js`) with a 25s load timeout and clean Guest Mode fallback (`state.supabaseOffline = true`) if unreachable.

---

## 7. Routing and Vercel Configuration

- Hash routing (`#/...`) keeps all requests at `/` or `/index.html`, working both at the root URL and on hard browser refreshes.
- `vercel.json` was **not** added because no server-side rewrites are needed for hash routing, and adding a catch-all rewrite would risk masking missing static assets.
- No build step was added.

---

## 8. Files Changed and Why

| File | Reason for Change |
|---|---|
| `js/supabaseConfig.js` | Quoted `SUPABASE_URL` & `SUPABASE_ANON_KEY` to fix ES module `SyntaxError`; switched `SUPABASE_CDN_URL` to single-file pinned jsDelivr UMD build (`2.119.2`). |
| `index.html` | Non-render-blocking Google Fonts, pinned Lucide (`0.468.0`), `cdn.jsdelivr.net` preconnect, and pre-boot module fallback UI. |
| `js/auth.js` | Single-file SDK loader with timeout, `authInitPromise` lock so login waits for initialization, and Guest Mode fallback without exposing tokens. |
| `js/app.js` | Global `error`/`unhandledrejection` handlers, `'Something failed to load, please refresh'` fallback, startup `checkHealth()` for production offline banner, and removal of modal-closing rerender race. |
| `js/api.js` | Environment-aware `API_BASE_URL` (`http://localhost:3000/api` on `localhost`/`127.0.0.1`, single `PRODUCTION_API_URL` constant elsewhere) + clean `BACKEND_OFFLINE` guard when unconfigured. |
| `DEPLOYMENT_AUDIT.md` | Deployment root-cause audit and verification report. |

---

## 9. VERIFIED Tests and Results

1. **Frontend & Server Syntax Verification (`node --check`)**:
   - Passed across all **34** `.js` files in `js/` and `server/src/` (`Failed: 0`).
   - Confirmed committed `HEAD` (`f1a6d6e:js/supabaseConfig.js`) failed syntax check with `SyntaxError: Unexpected token ':'`, while working tree passes.
2. **Static Import & Case-Sensitivity Audit (`audit_project.mjs`)**:
   - Verified **38** frontend files, **87** ES module imports, **14** HTML refs, and **3** JS asset refs: `0` missing extensions, `0` case mismatches, `0` top-level awaits, `0` CSP issues.
3. **Linux-Style Case-Sensitive Vercel Simulation (Headless Chrome CDP + Strict Case-Sensitive Node HTTP Server at `http://app.vercel.test:5588/`)**:
   - Confirmed `window.location.hostname === 'app.vercel.test'` resolved `API_BASE_URL` to `PRODUCTION_API_URL` (`""`), set `state.backendOffline = true`, and set `window.__SG_BOOTED__ = true`.
   - All **10** hash routes (`#/landing`, `#/dashboard`, `#/upload`, `#/notes`, `#/flashcards`, `#/quiz`, `#/chat`, `#/planner`, `#/library`, `#/settings`) rendered cleanly with `overflow: false`.
   - `"Backend offline: showing sample content"` banner verified visible across `#/dashboard`, `#/upload`, `#/notes`, `#/flashcards`, `#/quiz`, and `#/chat`.
   - Hard reload (`Page.reload({ ignoreCache: true })`) on `#/notes` rendered `"AI Structured Notes"` cleanly.
   - Guest Mode `#/chat` verified returning `"Demo response"` without backend connectivity.
   - `notFoundPaths: []`, `localHttpErrors: []`, `consoleErrors: []`, `uncaughtExceptions: []`.

---

## 10. NOT TESTED Checks and Reasons

- **Live Vercel CDN Edge Deployment URL**: Not tested because local changes have not yet been committed and pushed to `origin/main` (per user review requirement).
- **Live Hosted Production Express Backend (`PRODUCTION_API_URL`)**: Not tested because `server/` is currently local-only and `PRODUCTION_API_URL` is `''`.
- **Authenticated Supabase Flows on Live Vercel Origin**: Live login/signup/cloud-library writes from a deployed `https://*.vercel.app` URL require pushing to `main` and adding that Vercel URL to Supabase **Authentication → URL Configuration → Redirect URLs**.
- **`npx serve` CLI**: Not invoked directly because on Windows NTFS `npx serve` is case-insensitive; replaced with a strictly case-sensitive Node static server simulating Linux path matching.

---

## 11. Remaining Deployment Risks

1. **Must Push Changes to `origin/main`**: Until the fixed files are committed and pushed, Vercel continues serving `f1a6d6e` (which contains the broken `js/supabaseConfig.js`).
2. **Supabase Redirect URLs**: After Vercel deploys, add the production `https://<your-app>.vercel.app` domain to Supabase **Authentication → URL Configuration → Redirect URLs** (and ensure `Confirm email` / Site URL match your desired auth flow).
3. **Live AI Generation in Production**: `PRODUCTION_API_URL` in [js/api.js](file:///c:/Users/VIKRAM/OneDrive/Desktop/hack2skill/js/api.js) is `''` until you deploy `server/` to a Node host (e.g., Render/Railway/Fly.io), add your Vercel domain to `server/.env` `ALLOWED_ORIGINS`, and set `PRODUCTION_API_URL`. Until then, Vercel cleanly stays in Guest / Demo Mode with the `"Backend offline: showing sample content"` notice.
