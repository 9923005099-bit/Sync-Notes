import { api } from './api';

export const transcriptionService = {
  uploadAudio: async (file) => {
    const form = new FormData();
    form.append('media', file);

    const { data } = await api.post('/transcription/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return data;
  },
};
