import {
  fetchTranscript,
  YoutubeTranscriptDisabledError,
  YoutubeTranscriptNotAvailableError,
  YoutubeTranscriptNotAvailableLanguageError,
  YoutubeTranscriptVideoUnavailableError,
  YoutubeTranscriptInvalidVideoIdError
} from 'youtube-transcript-plus';
import { AppError } from '../utils/errors.js';

export function parseYouTubeId(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';

    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname === '/watch') {
        id = url.searchParams.get('v') || '';
      } else if (url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/')) {
        id = url.pathname.split('/')[2] || '';
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/&nbsp;/g, ' ');
}

async function fetchVideoTitle(videoId) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.title === 'string' && data.title.trim() ? data.title.trim() : null;
  } catch {
    return null;
  }
}

export async function extractYouTubeTranscript(rawUrl) {
  const videoId = parseYouTubeId(rawUrl);
  if (!videoId) {
    throw new AppError(
      400,
      'INVALID_YOUTUBE_URL',
      'Please provide a valid YouTube URL (youtube.com/watch?v=..., youtu.be/..., or shorts).'
    );
  }

  let segments = null;
  const titlePromise = fetchVideoTitle(videoId);

  try {
    try {
      segments = await fetchTranscript(videoId, { lang: 'en' });
    } catch (err) {
      if (err instanceof YoutubeTranscriptNotAvailableLanguageError) {
        // Retry without language constraint when English captions aren't present
        segments = await fetchTranscript(videoId);
      } else {
        throw err;
      }
    }
  } catch (err) {
    if (err instanceof YoutubeTranscriptInvalidVideoIdError) {
      throw new AppError(
        400,
        'INVALID_YOUTUBE_URL',
        'Please provide a valid YouTube video URL or 11-character video ID.'
      );
    }
    if (
      err instanceof YoutubeTranscriptDisabledError ||
      err instanceof YoutubeTranscriptNotAvailableError ||
      err instanceof YoutubeTranscriptNotAvailableLanguageError
    ) {
      throw new AppError(
        422,
        'NO_CAPTIONS',
        'No captions or transcript are available for this YouTube video. Try pasting the transcript text directly on the Paste Text tab.'
      );
    }
    if (err instanceof YoutubeTranscriptVideoUnavailableError) {
      throw new AppError(
        502,
        'YOUTUBE_FETCH_FAILED',
        'This YouTube video is unavailable or private. Try pasting the transcript text directly on the Paste Text tab.'
      );
    }
    throw new AppError(
      502,
      'YOUTUBE_FETCH_FAILED',
      'Could not fetch the YouTube transcript right now. Try pasting the transcript text directly on the Paste Text tab.'
    );
  }

  const text = (segments || [])
    .map((s) => decodeHtmlEntities(s?.text || '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) {
    throw new AppError(
      422,
      'NO_CAPTIONS',
      'No captions or transcript are available for this YouTube video. Try pasting the transcript text directly on the Paste Text tab.'
    );
  }

  const title = (await titlePromise) || `YouTube Video (${videoId})`;
  return { videoId, title, text };
}
