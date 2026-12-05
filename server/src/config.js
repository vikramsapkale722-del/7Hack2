import 'dotenv/config';

const rawOrigins = process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:5500,http://localhost:5500';

const rawFallbacks =
  process.env.GEMINI_FALLBACK_MODELS !== undefined
    ? process.env.GEMINI_FALLBACK_MODELS
    : 'gemini-3.5-flash,gemini-3.5-flash-lite';

const VALID_THINKING_LEVELS = new Set(['MINIMAL', 'LOW', 'MEDIUM', 'HIGH']);
function normalizeThinkingLevel(val, fallback) {
  const upper = String(val || '').trim().toUpperCase();
  if (upper === 'OFF' || upper === 'NONE') return null;
  return VALID_THINKING_LEVELS.has(upper) ? upper : fallback;
}

const primaryModel = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();

export const config = {
  port: Number(process.env.PORT) || 3000,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: primaryModel,
  geminiChatModel: (process.env.GEMINI_CHAT_MODEL || '').trim() || primaryModel,
  geminiFallbackModels: rawFallbacks
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean),
  geminiGenerateThinkingLevel: normalizeThinkingLevel(process.env.GEMINI_GENERATE_THINKING_LEVEL, 'LOW'),
  geminiChatThinkingLevel: normalizeThinkingLevel(process.env.GEMINI_CHAT_THINKING_LEVEL, 'MINIMAL'),
  geminiTimeoutMs: Math.max(5000, Number(process.env.GEMINI_TIMEOUT_MS) || 60000),
  allowedOrigins: rawOrigins
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  maxInputChars: Number(process.env.MAX_INPUT_CHARS) || 120000,
  chunkSizeChars: 24000,
  maxFileBytes: 25 * 1024 * 1024
};

export function isGeminiConfigured() {
  return (
    Boolean(config.geminiApiKey) &&
    config.geminiApiKey !== 'your_gemini_api_key_here'
  );
}

