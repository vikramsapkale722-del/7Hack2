/**
 * StudyGenius AI — Backend API Client
 * Single configurable API base URL for local development and future deployment.
 */

export const API_BASE_URL = 'http://127.0.0.1:3000/api';

const FRIENDLY_ERROR_MESSAGES = {
  BACKEND_OFFLINE:
    'Backend server is unreachable. Start the server on port 3000 or continue in Demo Mode with sample content.',
  REQUEST_TIMEOUT:
    'The request timed out. Please try again with shorter content or check the backend server.',
  REQUEST_ABORTED: 'Request cancelled.',
  GEMINI_NOT_CONFIGURED:
    'Gemini API key is not configured in server/.env. Add GEMINI_API_KEY on the server and restart it.',
  GEMINI_AUTH_ERROR:
    'Gemini API key was rejected. Check GEMINI_API_KEY in server/.env.',
  GEMINI_RATE_LIMIT:
    'Gemini API rate limit reached. Please wait a moment and try again.',
  GEMINI_MODEL_ERROR:
    'Configured Gemini model could not be reached. Verify GEMINI_MODEL in server/.env.',
  INVALID_AI_RESPONSE:
    'The AI returned an unexpected format even after retrying. Please try again.',
  NO_CAPTIONS:
    'No captions or transcript are available for this YouTube video. Try another captioned video or paste the text directly.',
  INVALID_YOUTUBE_URL:
    'Please enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., or shorts).',
  YOUTUBE_FETCH_FAILED:
    'Could not reach YouTube for this video. Check that the video is public and try again.',
  UNSUPPORTED_FILE_TYPE:
    'Unsupported file format. Please upload a PDF, DOCX, or PPTX file.',
  FILE_TOO_LARGE:
    'File exceeds the 25 MB upload limit.',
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
    'Too many requests sent to the backend. Please wait a moment before retrying.',
  AI_RATE_LIMITED:
    'Too many AI requests. Please wait a few minutes before trying again.'
};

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
  if (err.code && FRIENDLY_ERROR_MESSAGES[err.code]) {
    return err.message && !['BACKEND_OFFLINE', 'REQUEST_TIMEOUT', 'REQUEST_ABORTED'].includes(err.code)
      ? err.message
      : FRIENDLY_ERROR_MESSAGES[err.code];
  }
  return err.message || 'An unexpected error occurred.';
}

async function performFetch(endpoint, options = {}, { signal = null, timeoutMs = 60000 } = {}) {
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
        data?.error?.message ||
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
    { signal, timeoutMs: 45000 }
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
    { signal, timeoutMs: 120000 }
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
    { signal, timeoutMs: 45000 }
  );
}
