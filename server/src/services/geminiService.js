import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { z } from 'zod';
import { config, isGeminiConfigured } from '../config.js';
import { AppError } from '../utils/errors.js';

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  mr: 'Marathi (Devanagari script)'
};

const StudyPackSchema = z.object({
  title: z.string().min(1),
  notes: z.object({
    summary: z.string(),
    keyConcepts: z.array(
      z.object({
        term: z.string().min(1),
        detail: z.string().min(1)
      })
    ),
    definitions: z.array(
      z.object({
        term: z.string().min(1),
        definition: z.string().min(1)
      })
    ),
    examPoints: z.array(z.string().min(1)),
    quickRevision: z.array(z.string().min(1))
  }),
  flashcards: z.array(
    z.object({
      front: z.string().min(1),
      back: z.string().min(1),
      tag: z.string().optional().default('Concept')
    })
  ),
  quiz: z.array(
    z.object({
      question: z.string().min(1),
      options: z.array(z.string().min(1)).length(4),
      correctIndex: z.number().int().min(0).max(3),
      explanation: z.string().min(1),
      difficulty: z.string().optional().default('Medium')
    })
  )
});

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Concise study topic title derived from the material.'
    },
    notes: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING, description: 'Clear overview paragraph.' },
        keyConcepts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              detail: { type: Type.STRING }
            },
            required: ['term', 'detail']
          }
        },
        definitions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING }
            },
            required: ['term', 'definition']
          }
        },
        examPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        },
        quickRevision: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
      required: ['summary', 'keyConcepts', 'definitions', 'examPoints', 'quickRevision']
    },
    flashcards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          front: { type: Type.STRING },
          back: { type: Type.STRING },
          tag: { type: Type.STRING }
        },
        required: ['front', 'back']
      }
    },
    quiz: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
          difficulty: { type: Type.STRING }
        },
        required: ['question', 'options', 'correctIndex', 'explanation']
      }
    }
  },
  required: ['title', 'notes', 'flashcards', 'quiz']
};

function getClient() {
  if (!isGeminiConfigured()) {
    throw new AppError(
      503,
      'GEMINI_NOT_CONFIGURED',
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in server/.env.'
    );
  }
  // Omit httpOptions.retryOptions so @google/genai@1.52.0 performs a single fetch attempt
  // and preserves exact HTTP status codes (401/403/404/429/503) for fallback & error mapping.
  return new GoogleGenAI({
    apiKey: config.geminiApiKey,
    httpOptions: {
      timeout: config.geminiTimeoutMs
    }
  });
}

function mapGeminiError(err, modelName = config.geminiModel) {
  if (err instanceof AppError) return err;
  const status = err?.status || err?.statusCode || 0;
  const msg = String(err?.message || '').toLowerCase();
  const name = String(err?.name || '').toLowerCase();

  if (name === 'aborterror' || name === 'timeouterror' || msg.includes('abort') || msg.includes('timeout')) {
    return new AppError(
      504,
      'GEMINI_TIMEOUT',
      'The AI service took too long to respond. Please try again.'
    );
  }
  if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('permission') || msg.includes('unauthenticated')) {
    return new AppError(
      401,
      'GEMINI_AUTH_ERROR',
      'Gemini API authentication failed. Please verify GEMINI_API_KEY in server/.env.'
    );
  }
  if (status === 503 || msg.includes('unavailable') || msg.includes('high demand') || msg.includes('overloaded')) {
    return new AppError(
      503,
      'GEMINI_BUSY',
      'The AI model is currently experiencing high demand. Please try again shortly.'
    );
  }
  if (status === 429 || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted')) {
    return new AppError(
      429,
      'GEMINI_RATE_LIMITED',
      'Gemini API rate limit or quota reached. Please wait a moment and try again.'
    );
  }
  if (status === 404 || msg.includes('not found') || msg.includes('is not supported')) {
    return new AppError(
      502,
      'GEMINI_MODEL_ERROR',
      `Configured Gemini model "${modelName}" is unavailable. Check GEMINI_MODEL in server/.env.`
    );
  }
  return new AppError(
    502,
    'GEMINI_REQUEST_FAILED',
    'The AI service encountered an error while processing your request. Please try again.'
  );
}

const FALLBACK_ELIGIBLE_CODES = new Set([
  'GEMINI_BUSY',
  'GEMINI_RATE_LIMITED',
  'GEMINI_TIMEOUT',
  'GEMINI_MODEL_ERROR'
]);

function getCandidateModels(preferredPrimary = config.geminiModel) {
  const seen = new Set();
  const list = [];
  for (const m of [preferredPrimary, config.geminiModel, ...config.geminiFallbackModels]) {
    if (m && !seen.has(m)) {
      seen.add(m);
      list.push(m);
    }
  }
  return list;
}

function resolveThinkingConfig(level) {
  if (!level || !ThinkingLevel[level]) return undefined;
  return { thinkingLevel: ThinkingLevel[level] };
}

async function callWithModelFallback(ai, buildRequest, actionLabel, preferredPrimary = config.geminiModel) {
  const models = getCandidateModels(preferredPrimary);
  let lastError = null;

  for (let i = 0; i < models.length; i++) {
    const modelName = models[i];
    const req = buildRequest(modelName);
    const reqConfig = {
      ...(req.config || {}),
      abortSignal: AbortSignal.timeout(config.geminiTimeoutMs)
    };

    try {
      const response = await ai.models.generateContent({
        ...req,
        model: modelName,
        config: reqConfig
      });
      console.log(`[gemini] ${actionLabel} served by model=${modelName}`);
      return response;
    } catch (err) {
      // If a fallback/older model rejects thinkingConfig (400), retry once without thinkingConfig
      const rawMsg = String(err?.message || '').toLowerCase();
      if (
        (err?.status === 400 || rawMsg.includes('invalid_argument')) &&
        reqConfig.thinkingConfig &&
        rawMsg.includes('thinking')
      ) {
        try {
          const { thinkingConfig: _drop, ...fallbackConfig } = reqConfig;
          const retryResp = await ai.models.generateContent({
            ...req,
            model: modelName,
            config: {
              ...fallbackConfig,
              abortSignal: AbortSignal.timeout(config.geminiTimeoutMs)
            }
          });
          console.log(`[gemini] ${actionLabel} served by model=${modelName} (without thinkingConfig)`);
          return retryResp;
        } catch (innerErr) {
          err = innerErr;
        }
      }

      const mapped = mapGeminiError(err, modelName);
      lastError = mapped;
      const hasNext = i < models.length - 1;
      if (hasNext && FALLBACK_ELIGIBLE_CODES.has(mapped.code)) {
        console.warn(`[gemini] ${actionLabel} model=${modelName} failed (${mapped.code}); trying fallback`);
        continue;
      }
      throw mapped;
    }
  }

  throw lastError;
}

export function splitIntoChunks(text, chunkSize = config.chunkSizeChars) {
  if (text.length <= chunkSize) return [text];

  const chunks = [];
  let cursor = 0;
  while (cursor < text.length) {
    let end = Math.min(cursor + chunkSize, text.length);
    if (end < text.length) {
      const lastBreak = Math.max(
        text.lastIndexOf('\n\n', end),
        text.lastIndexOf('. ', end)
      );
      if (lastBreak > cursor + chunkSize * 0.5) {
        end = lastBreak + 1;
      }
    }
    chunks.push(text.slice(cursor, end).trim());
    cursor = end;
  }
  return chunks.filter(Boolean);
}

async function summarizeChunks(ai, chunks, languageName) {
  const digests = [];
  for (let i = 0; i < chunks.length; i++) {
    const response = await callWithModelFallback(
      ai,
      () => ({
        contents: [
          `Extract a dense, accurate study digest in ${languageName} preserving all key concepts, definitions, formulas, dates, and facts from Part ${i + 1}/${chunks.length} of the study material.`,
          'Do not invent outside facts.',
          '',
          chunks[i]
        ].join('\n'),
        config: {
          temperature: 0.2
        }
      }),
      `chunk-${i + 1}/${chunks.length}`
    );
    if (response?.text) {
      digests.push(`--- Section ${i + 1} ---\n${response.text.trim()}`);
    }
  }
  return digests.join('\n\n');
}

export async function generateStudyPack({ sourceType, content, options = {}, titleHint = '' }) {
  const cleanText = String(content || '').trim();
  if (cleanText.length < 30) {
    throw new AppError(
      400,
      'CONTENT_TOO_SHORT',
      'Please provide at least 30 characters of study content to generate materials.'
    );
  }
  if (cleanText.length > config.maxInputChars) {
    throw new AppError(
      413,
      'CONTENT_TOO_LONG',
      `Input exceeds the ${config.maxInputChars.toLocaleString()} character limit (${cleanText.length.toLocaleString()} characters provided). Please split your material into smaller sections.`
    );
  }

  const ai = getClient();
  const langCode = ['en', 'hi', 'mr'].includes(options.language) ? options.language : 'en';
  const languageName = LANGUAGE_NAMES[langCode];
  const detailLevel = ['Brief', 'Standard', 'Detailed'].includes(options.detailLevel)
    ? options.detailLevel
    : 'Standard';
  const quizDifficulty = ['Easy', 'Medium', 'Hard'].includes(options.quizDifficulty)
    ? options.quizDifficulty
    : 'Medium';
  const requestedCount = Math.max(1, Math.min(15, Number(options.questionCount) || 6));

  const includeNotes = options.notes !== false;
  const includeFlashcards = options.flashcards !== false;
  const includeQuiz = options.quiz !== false;

  const chunks = splitIntoChunks(cleanText);
  const materialForSynthesis =
    chunks.length > 1
      ? await summarizeChunks(ai, chunks, languageName)
      : cleanText;

  const conceptCount = detailLevel === 'Brief' ? 3 : detailLevel === 'Detailed' ? 6 : 4;
  const flashcardTarget = includeFlashcards ? Math.min(10, Math.max(4, requestedCount)) : 0;
  const quizTarget = includeQuiz ? requestedCount : 0;

  const prompt = [
    'You are StudyGenius AI, an expert academic study assistant.',
    `Generate a structured study pack STRICTLY grounded in the provided ${sourceType || 'study'} material.`,
    `Output Language: Write ALL text (title, summary, concepts, definitions, exam points, quick revision, flashcards, quiz questions, options, explanations) in ${languageName}.`,
    titleHint ? `Suggested source title: ${titleHint}` : '',
    '',
    'Requirements:',
    includeNotes
      ? `- Notes (${detailLevel} depth): Include a concise summary, ${conceptCount} keyConcepts ({term, detail}), 3-5 definitions ({term, definition}), 4-6 examPoints, and 3-5 quickRevision bullets.`
      : '- Notes disabled by user: return empty summary "" and empty arrays for notes fields.',
    includeFlashcards
      ? `- Flashcards: Generate ${flashcardTarget} active-recall flashcards ({front, back, tag}).`
      : '- Flashcards disabled by user: return flashcards as an empty array [].',
    includeQuiz
      ? `- Quiz: Generate exactly ${quizTarget} multiple-choice questions at ${quizDifficulty} difficulty. Each question MUST have exactly 4 distinct options, a valid correctIndex (0, 1, 2, or 3), and a clear explanation grounded in the material.`
      : '- Quiz disabled by user: return quiz as an empty array [].',
    '- Do NOT invent facts outside the provided material.',
    '',
    'STUDY MATERIAL:',
    materialForSynthesis
  ]
    .filter(Boolean)
    .join('\n');

  for (let attempt = 0; attempt < 2; attempt++) {
    const thinkingConfig = resolveThinkingConfig(config.geminiGenerateThinkingLevel);
    const response = await callWithModelFallback(
      ai,
      () => ({
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: attempt === 0 ? 0.25 : 0.1,
          ...(thinkingConfig ? { thinkingConfig } : {})
        }
      }),
      `generate(attempt=${attempt + 1})`
    );

    try {
      const rawText = response?.text || '';
      const parsedJson = JSON.parse(rawText);
      return StudyPackSchema.parse(parsedJson);
    } catch {
      // Retry once if JSON/schema validation fails
    }
  }

  throw new AppError(
    502,
    'INVALID_AI_RESPONSE',
    'The AI returned an invalid study pack format after retry. Please try again.'
  );
}

export async function answerFromMaterial({ materialText, materialTitle = 'Study Material', history = [], question }) {
  const cleanQuestion = String(question || '').trim();
  if (!cleanQuestion) {
    throw new AppError(400, 'QUESTION_REQUIRED', 'Please enter a question.');
  }

  const cleanMaterial = String(materialText || '').trim();
  if (!cleanMaterial) {
    throw new AppError(400, 'MATERIAL_REQUIRED', 'No study material text was provided for chat.');
  }

  const ai = getClient();
  const boundedMaterial =
    cleanMaterial.length > config.maxInputChars
      ? cleanMaterial.slice(0, config.maxInputChars)
      : cleanMaterial;

  const recentHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${String(m.text || '').slice(0, 800)}`)
        .join('\n')
    : '';

  const prompt = [
    `You are StudyGenius AI. Answer the student's question STRICTLY and ONLY using the provided study material ("${materialTitle}").`,
    'Rules:',
    '1. Do not use outside knowledge or extrapolate facts not present in the material.',
    '2. If the answer is not stated or supported in the provided study material, clearly reply: "I could not find that information in the provided study material."',
    '3. Keep explanations clear, concise, and helpful for studying.',
    '',
    'STUDY MATERIAL:',
    boundedMaterial,
    '',
    recentHistory ? `CONVERSATION HISTORY:\n${recentHistory}\n` : '',
    `STUDENT QUESTION: ${cleanQuestion}`
  ]
    .filter(Boolean)
    .join('\n');

  const chatThinkingConfig = resolveThinkingConfig(config.geminiChatThinkingLevel);
  const response = await callWithModelFallback(
    ai,
    () => ({
      contents: prompt,
      config: {
        temperature: 0.2,
        ...(chatThinkingConfig ? { thinkingConfig: chatThinkingConfig } : {})
      }
    }),
    'chat',
    config.geminiChatModel
  );

  const answer = (response?.text || '').trim();
  if (!answer) {
    throw new AppError(502, 'EMPTY_AI_RESPONSE', 'The AI returned an empty response. Please try again.');
  }
  return answer;
}
