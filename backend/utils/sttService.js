import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import axios from 'axios';
import FormData from 'form-data';

export class SttNotConfiguredError extends Error {
  constructor(message = 'Speech-to-text provider is not configured.') {
    super(message);
    this.name = 'SttNotConfiguredError';
    this.status = 501;
  }
}

export class SttProviderError extends Error {
  constructor(message = 'Speech-to-text failed.', status = 500) {
    super(message);
    this.name = 'SttProviderError';
    this.status = status;
  }
}

const getEnv = (key, fallback = undefined) => {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
};

export const isSttConfigured = () => {
  const provider = getEnv('STT_PROVIDER');
  return Boolean(provider && provider !== 'none');
};

const execFfmpegExtract = async ({ inputPath, outputPath }) => {
  return await new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-i',
      inputPath,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      // Compress to keep size small for API uploads.
      '-c:a',
      'libmp3lame',
      '-b:a',
      '48k',
      '-f',
      'mp3',
      outputPath,
    ];

    const ff = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    let stderr = '';
    ff.stderr.on('data', (d) => {
      stderr += String(d);
    });

    ff.on('error', (err) => {
      reject(
        new SttProviderError(
          `ffmpeg is required to extract audio from video. Install ffmpeg and retry (or upload an audio file). Details: ${err.message}`,
          400
        )
      );
    });

    ff.on('close', (code) => {
      if (code === 0) return resolve();
      reject(new SttProviderError(`ffmpeg failed to extract audio. ${stderr}`.slice(0, 1500), 400));
    });
  });
};

const shouldExtractAudio = ({ mimetype, filePath }) => {
  if (mimetype && mimetype.startsWith('video/')) return true;
  const ext = path.extname(filePath || '').toLowerCase();
  return ['.mp4', '.mov', '.mkv', '.webm', '.avi'].includes(ext);
};

const transcribeWithOpenAi = async ({ filePath }) => {
  const apiKey = getEnv('OPENAI_API_KEY');
  if (!apiKey) {
    throw new SttNotConfiguredError(
      'STT_PROVIDER is set to openai, but OPENAI_API_KEY is missing.'
    );
  }

  const baseUrl = getEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1');
  const model = getEnv('OPENAI_STT_MODEL', 'whisper-1');

  const form = new FormData();
  form.append('model', model);
  form.append('response_format', 'json');
  form.append('file', fsSync.createReadStream(filePath));

  try {
    const resp = await axios.post(`${baseUrl.replace(/\/$/, '')}/audio/transcriptions`, form, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...form.getHeaders(),
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 120000,
    });

    const text = resp?.data?.text;
    if (!text || typeof text !== 'string') {
      throw new SttProviderError('OpenAI transcription returned no text.', 502);
    }
    return text;
  } catch (err) {
    const status = err?.response?.status || 500;
    const detail = err?.response?.data ? JSON.stringify(err.response.data).slice(0, 800) : err?.message;
    throw new SttProviderError(`OpenAI transcription failed. ${detail}`, status);
  }
};

/**
 * Transcribe an uploaded audio file.
 *
 * NOTE: This is intentionally a scaffold. Without a configured STT provider,
 * it throws a 501-style error with a clear message.
 */
export const transcribeAudioFile = async ({ filePath, mimetype }) => {
  const provider = getEnv('STT_PROVIDER', 'none');

  // Ensure file exists (helps produce nicer errors)
  await fs.stat(filePath);

  if (!provider || provider === 'none') {
    throw new SttNotConfiguredError(
      'STT_PROVIDER is not configured. To enable transcription, set STT_PROVIDER=openai and provide OPENAI_API_KEY (or integrate another provider).'
    );
  }

  let workingPath = filePath;
  let extractedPath = null;
  try {
    if (shouldExtractAudio({ mimetype, filePath })) {
      extractedPath = path.join(
        os.tmpdir(),
        `syncnotes-audio-${Date.now()}-${Math.random().toString(16).slice(2)}.mp3`
      );
      await execFfmpegExtract({ inputPath: filePath, outputPath: extractedPath });
      workingPath = extractedPath;
    }

    if (provider === 'openai') {
      return await transcribeWithOpenAi({ filePath: workingPath });
    }

    throw new SttNotConfiguredError(
      `STT_PROVIDER="${provider}" is not implemented yet. Supported: openai.`
    );
  } finally {
    if (extractedPath) {
      try {
        await fs.unlink(extractedPath);
      } catch {
        // ignore
      }
    }
  }
};
