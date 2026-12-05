import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { config, isGeminiConfigured } from './config.js';
import { AppError, formatErrorResponse } from './utils/errors.js';
import apiRouter from './routes/api.js';

const app = express();

app.use(helmet());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(
        new AppError(403, 'CORS_ORIGIN_DENIED', `Origin "${origin}" is not permitted by CORS.`)
      );
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
  })
);

app.use(express.json({ limit: '1mb' }));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json(
      formatErrorResponse('RATE_LIMITED', 'Too many requests. Please wait a moment and try again.')
    );
  }
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json(
      formatErrorResponse(
        'AI_RATE_LIMITED',
        'Too many AI generation or chat requests. Please wait a few minutes and try again.'
      )
    );
  }
});

app.use('/api', generalLimiter);
app.use('/api/generate', aiLimiter);
app.use('/api/chat', aiLimiter);
app.use('/api', apiRouter);

app.use((_req, res) => {
  res.status(404).json(formatErrorResponse('NOT_FOUND', 'The requested API endpoint does not exist.'));
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json(
        formatErrorResponse('FILE_TOO_LARGE', 'Uploaded file exceeds the 25 MB maximum size limit.')
      );
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json(
        formatErrorResponse('INVALID_UPLOAD_FIELD', 'Unexpected upload field. Use form field name "file".')
      );
    }
    return res.status(400).json(
      formatErrorResponse('UPLOAD_ERROR', 'File upload failed validation.')
    );
  }

  if (err instanceof AppError) {
    return res.status(err.status).json(formatErrorResponse(err.code, err.message));
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json(
      formatErrorResponse('INVALID_JSON', 'Request body contains malformed JSON.')
    );
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json(
      formatErrorResponse('PAYLOAD_TOO_LARGE', 'JSON request body exceeds the 1 MB size limit.')
    );
  }

  // Log only safe error code/message; never expose stack traces or secrets in HTTP responses
  console.error('[server-error]', err?.code || 'INTERNAL_ERROR', err?.message || 'Unexpected error');
  return res.status(500).json(
    formatErrorResponse('INTERNAL_ERROR', 'An unexpected server error occurred.')
  );
});

app.listen(config.port, () => {
  console.log(
    `StudyGenius AI backend listening on http://localhost:${config.port} (model=${config.geminiModel}, geminiConfigured=${isGeminiConfigured()})`
  );
});
