import { api } from './api';

export const chatService = {
  send: async (message) => {
    const { data } = await api.post('/chat/send', { message });
    return data;
  },
  history: async () => {
    const { data } = await api.get('/chat/history');
    return data;
  },
};
