import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import officeparser from 'officeparser';
import { AppError } from '../utils/errors.js';

export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.pptx']);

export const ALLOWED_MIMETYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream' // Some browsers/tools send generic octet-stream; extension check guards type
]);

export function validateFileMeta(originalname, mimetype) {
  const ext = path.extname(originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new AppError(
      400,
      'UNSUPPORTED_FILE_TYPE',
      `Unsupported file format "${ext || 'unknown'}". Please upload a PDF, DOCX, or PPTX file.`
    );
  }
  if (mimetype && !ALLOWED_MIMETYPES.has(mimetype)) {
    throw new AppError(
      400,
      'UNSUPPORTED_FILE_TYPE',
      `Unsupported MIME type "${mimetype}". Allowed formats: PDF, DOCX, PPTX.`
    );
  }
  return ext;
}

function normalizeText(raw) {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractTextFromTempFile(file) {
  if (!file || !file.path) {
    throw new AppError(400, 'FILE_REQUIRED', 'Please upload a PDF, DOCX, or PPTX file.');
  }

  try {
    const ext = validateFileMeta(file.originalname, file.mimetype);
    let rawText = '';

    if (ext === '.pdf') {
      const buffer = await fs.readFile(file.path);
      const parsed = await pdfParse(buffer);
      rawText = parsed?.text || '';
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ path: file.path });
      rawText = result?.value || '';
    } else if (ext === '.pptx') {
      const result = await officeparser.parseOfficeAsync(file.path);
      rawText = typeof result === 'string' ? result : String(result || '');
    }

    const text = normalizeText(rawText);
    if (!text) {
      throw new AppError(
        422,
        'EMPTY_DOCUMENT',
        'No readable text could be extracted from this file. Image-only or empty documents are not supported.'
      );
    }

    const wordCount = text.split(/\s+/).filter(Boolean).length;
    return { text, wordCount };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      422,
      'FILE_EXTRACTION_FAILED',
      'Could not extract text from the uploaded file. Please ensure the file is not corrupted or password-protected.'
    );
  } finally {
    // Always delete temporary uploaded file; never persist user files on disk
    await fs.unlink(file.path).catch(() => {});
  }
}

