import 'dotenv/config';

const rawOrigins = process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:5500,http://localhost:5500';

const rawFallbacks =
  process.env.GEMINI_FALLBACK_MODELS !== undefined
    ? process.env.GEMINI_FALLBACK_MODELS
    : 'gemini-3.5-flash,gemini-3.5-flash-lite';

export const config = {
  port: Number(process.env.PORT) || 3000,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim(),
  geminiFallbackModels: rawFallbacks
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean),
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

