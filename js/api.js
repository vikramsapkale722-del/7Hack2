/**
 * StudyGenius AI — Backend API Client
 * Uses http://localhost:3000/api on localhost/127.0.0.1,
 * and PRODUCTION_API_URL on all other hosts.
 */

export const PRODUCTION_API_URL = '';

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = isLocalHost
  ? 'http://localhost:3000/api'
  : PRODUCTION_API_URL.replace(/\/+$/, '');

const FRIENDLY_ERROR_MESSAGES = {
  BACKEND_OFFLINE:
    'Backend server is unreachable. Continuing in Demo Mode with sample content.',
  REQUEST_TIMEOUT:
    'The AI took too long to respond. Try shorter content or retry.',
  REQUEST_ABORTED: 'Request cancelled.',
  GEMINI_NOT_CONFIGURED: 'The backend has no Gemini API key set.',
  GEMINI_AUTH_ERROR:
    'The AI service is not configured correctly. Check the server settings.',
  GEMINI_MODEL_ERROR:
    'The AI service is not configured correctly. Check the server settings.',
  GEMINI_BUSY:
    'The AI service is busy right now. Please try again in a moment.',
  GEMINI_RATE_LIMITED:
    'Too many requests. Please wait a minute and try again.',
  GEMINI_RATE_LIMIT:
    'Too many requests. Please wait a minute and try again.',
  AI_RATE_LIMITED:
    'Too many requests. Please wait a minute and try again.',
  GEMINI_TIMEOUT:
    'The AI took too long to respond. Try shorter content or retry.',
  INVALID_AI_RESPONSE:
    'The AI returned an unexpected format even after retrying. Please try again.',
  NO_CAPTIONS:
    'No captions or transcript are available for this YouTube video. You can paste the transcript instead.',
  INVALID_YOUTUBE_URL:
    'Please enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or shorts).',
  YOUTUBE_FETCH_FAILED:
    'Could not fetch the YouTube transcript right now. You can paste the transcript instead.',
  UNSUPPORTED_FILE_TYPE:
    'Unsupported file format. Please upload a PDF, DOCX, or PPTX file.',
  FILE_TOO_LARGE: 'File exceeds the 25 MB upload limit.',
  EMPTY_DOCUMENT:
    'No selectable text was found in this file. Scanned image-only PDFs are not supported.',
  FILE_EXTRACTION_FAILED:
    'Could not extract text from this file. Make sure it is not corrupted or password-protected.',
  CONTENT_TOO_SHORT:
    'Please provide at least 30 characters of study content.',
  CONTENT_TOO_LONG:
    'Input exceeds the maximum character limit. Please split it into smaller sections.',
  MATERIAL_NOT_FOUND:
    'This material is no longer in server memory (the server may have restarted).',
  RATE_LIMITED:
    'Too many requests. Please wait a minute and try again.'
};

const STRICT_FRIENDLY_CODES = new Set([
  'BACKEND_OFFLINE',
  'REQUEST_TIMEOUT',
  'REQUEST_ABORTED',
  'GEMINI_NOT_CONFIGURED',
  'GEMINI_AUTH_ERROR',
  'GEMINI_MODEL_ERROR',
  'GEMINI_BUSY',
  'GEMINI_RATE_LIMITED',
  'GEMINI_RATE_LIMIT',
  'AI_RATE_LIMITED',
  'GEMINI_TIMEOUT'
]);

export class ApiError extends Error {
  constructor({ status = 0, code = 'UNKNOWN_ERROR', message = 'Something went wrong.', isNetworkError = false, isAborted = false }) {
    super(message);
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.isAborted = isAborted;
  }
}

export function getFriendlyErrorMessage(err) {
  if (!err) return 'An unexpected error occurred.';
  if (err.code && STRICT_FRIENDLY_CODES.has(err.code)) {
    return FRIENDLY_ERROR_MESSAGES[err.code];
  }
  if (err.code && FRIENDLY_ERROR_MESSAGES[err.code]) {
    return err.message || FRIENDLY_ERROR_MESSAGES[err.code];
  }
  return err.message || 'An unexpected error occurred.';
}

async function performFetch(endpoint, options = {}, { signal = null, timeoutMs = 60000 } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError({
      code: 'BACKEND_OFFLINE',
      message: FRIENDLY_ERROR_MESSAGES.BACKEND_OFFLINE,
      isNetworkError: true
    });
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      throw new ApiError({
        code: 'REQUEST_ABORTED',
        message: FRIENDLY_ERROR_MESSAGES.REQUEST_ABORTED,
        isAborted: true
      });
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const code = data?.error?.code || `HTTP_${response.status}`;
      const message =
        STRICT_FRIENDLY_CODES.has(code)
          ? FRIENDLY_ERROR_MESSAGES[code]
          : data?.error?.message ||
            FRIENDLY_ERROR_MESSAGES[code] ||
            `Request failed with status ${response.status}.`;
      throw new ApiError({ status: response.status, code, message });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;

    if (err?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError({
          code: 'REQUEST_TIMEOUT',
          message: FRIENDLY_ERROR_MESSAGES.REQUEST_TIMEOUT
        });
      }
      throw new ApiError({
        code: 'REQUEST_ABORTED',
        message: FRIENDLY_ERROR_MESSAGES.REQUEST_ABORTED,
        isAborted: true
      });
    }

    throw new ApiError({
      code: 'BACKEND_OFFLINE',
      message: FRIENDLY_ERROR_MESSAGES.BACKEND_OFFLINE,
      isNetworkError: true
    });
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}

export async function checkHealth({ signal = null, timeoutMs = 4000 } = {}) {
  return performFetch('/health', { method: 'GET' }, { signal, timeoutMs });
}

export async function extractFile(file, { signal = null } = {}) {
  const formData = new FormData();
  formData.append('file', file);
  return performFetch('/extract/file', { method: 'POST', body: formData }, { signal, timeoutMs: 60000 });
}

export async function extractYouTube(url, { signal = null } = {}) {
  return performFetch(
    '/extract/youtube',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    },
    { signal, timeoutMs: 60000 }
  );
}

export async function generateStudyMaterial(payload, { signal = null } = {}) {
  return performFetch(
    '/generate',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    },
    { signal, timeoutMs: 150000 }
  );
}

export async function sendChatQuestion(payload, { signal = null } = {}) {
  return performFetch(
    '/chat',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    },
    { signal, timeoutMs: 150000 }
  );
}
