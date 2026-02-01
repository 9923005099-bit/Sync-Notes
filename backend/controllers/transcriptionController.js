import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { transcribeAudioFile } from '../utils/sttService.js';
import { isSttConfigured } from '../utils/sttService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadAndTranscribe = async (req, res) => {
  const file = req?.files?.media?.[0] || req?.files?.audio?.[0] || req.file;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: 'Media file is required (field name: media or audio).',
    });
  }

  try {
    const transcript = await transcribeAudioFile({
      filePath: file.path,
      mimetype: file.mimetype,
    });

    return res.status(200).json({
      success: true,
      transcript,
    });
  } catch (err) {
    const status = err?.status || 500;
    return res.status(status).json({
      success: false,
      message: err?.message || 'Transcription failed.',
    });
  } finally {
    // Best-effort cleanup of the uploaded file
    try {
      await fs.unlink(file.path);
    } catch {
      // ignore
    }
  }
};

export const transcriptionStatus = async (req, res) => {
  return res.status(200).json({
    success: true,
    configured: isSttConfigured(),
    message: isSttConfigured()
      ? 'Audio transcription is configured.'
      : 'Audio transcription endpoint is available, but STT_PROVIDER is not configured yet.',
  });
};
