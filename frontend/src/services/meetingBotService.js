import { api } from './api';
import { storage } from '../utils/storage';

export const meetingBotService = {
  start: async (meetingLinkOrPayload) => {
    const payload =
      typeof meetingLinkOrPayload === 'string'
        ? { meetingLink: meetingLinkOrPayload }
        : (meetingLinkOrPayload || {});
    const { data } = await api.post('/meeting/start', payload);
    return data;
  },
  addSegment: async (meetingId, payload) => {
    const { data } = await api.post(`/meeting/${meetingId}/segment`, payload);
    return data;
  },
  uploadRecording: async ({ file, title }) => {
    const form = new FormData();
    form.append('media', file);
    if (title) form.append('title', title);

    const { data } = await api.post('/meeting/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    });
    return data;
  },
  stop: async (meetingId) => {
    const { data } = await api.post('/meeting/stop', { meetingId });
    return data;
  },
  notes: async (meetingId) => {
    const { data } = await api.get(`/meeting/${meetingId}/notes`);
    return data;
  },
  pdfUrl: (meetingId) => {
    const base = api.defaults.baseURL?.replace(/\/$/, '') || '';
    const token = storage.getToken();
    return token
      ? `${base}/meeting/${meetingId}/pdf?token=${encodeURIComponent(token)}`
      : `${base}/meeting/${meetingId}/pdf`;
  },
};
