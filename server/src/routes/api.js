import crypto from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { config, isGeminiConfigured } from '../config.js';
import { AppError } from '../utils/errors.js';
import { saveGeneratedMaterial, getGeneratedMaterial } from '../store/memoryStore.js';
import { extractTextFromTempFile, validateFileMeta } from '../services/extractFileService.js';
import { extractYouTubeTranscript } from '../services/youtubeService.js';
import { generateStudyPack, answerFromMaterial } from '../services/geminiService.js';

const router = express.Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, os.tmpdir());
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `sg-${Date.now()}-${crypto.randomUUID()}${ext}`);
    }
  }),
  limits: {
    fileSize: config.maxFileBytes,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    try {
      validateFileMeta(file.originalname, file.mimetype);
      cb(null, true);
    } catch (err) {
      cb(err);
    }
  }
});

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'healthy',
    model: config.geminiModel,
    geminiConfigured: isGeminiConfigured()
  });
});

router.post('/extract/file', upload.single('file'), async (req, res, next) => {
  const tempPath = req.file?.path;
  try {
    const result = await extractTextFromTempFile(req.file);
    res.json(result);
  } catch (err) {
    next(err);
  } finally {
    if (tempPath) {
      await fs.unlink(tempPath).catch(() => {});
    }
  }
});

router.post('/extract/youtube', async (req, res, next) => {
  try {
    const url = req.body?.url;
    if (!url || typeof url !== 'string') {
      throw new AppError(400, 'YOUTUBE_URL_REQUIRED', 'Please provide a YouTube URL in the request body.');
    }
    const result = await extractYouTubeTranscript(url);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { sourceType = 'Text', content, options = {}, titleHint = '' } = req.body || {};
    if (!content || typeof content !== 'string') {
      throw new AppError(400, 'CONTENT_REQUIRED', 'Please provide study content text to generate materials.');
    }

    const pack = await generateStudyPack({
      sourceType: String(sourceType),
      content,
      options: typeof options === 'object' && options !== null ? options : {},
      titleHint: typeof titleHint === 'string' ? titleHint : ''
    });

    const id = `mat-${crypto.randomUUID()}`;
    saveGeneratedMaterial({
      id,
      title: pack.title,
      sourceType: String(sourceType),
      rawText: content.trim().slice(0, config.maxInputChars),
      createdAt: new Date().toISOString(),
      ...pack
    });

    res.json({
      id,
      ...pack
    });
  } catch (err) {
    next(err);
  }
});

router.post('/chat', async (req, res, next) => {
  try {
    const {
      materialId,
      materialText,
      materialTitle,
      history = [],
      question
    } = req.body || {};

    let resolvedText = typeof materialText === 'string' ? materialText : '';
    let resolvedTitle = typeof materialTitle === 'string' && materialTitle.trim()
      ? materialTitle.trim()
      : 'Study Material';

    if (materialId && typeof materialId === 'string') {
      const stored = getGeneratedMaterial(materialId);
      if (stored) {
        resolvedText = stored.rawText;
        resolvedTitle = stored.title;
      } else if (!resolvedText.trim()) {
        throw new AppError(
          404,
          'MATERIAL_NOT_FOUND',
          'That generated material is no longer in server memory. Please regenerate or include the material text.'
        );
      }
    }

    const answer = await answerFromMaterial({
      materialText: resolvedText,
      materialTitle: resolvedTitle,
      history,
      question
    });

    res.json({ answer });
  } catch (err) {
    next(err);
  }
});

export default router;
