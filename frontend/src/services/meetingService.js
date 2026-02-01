import { api } from './api';

export const meetingService = {
  create: async ({ title, transcript }) => {
    const { data } = await api.post('/meetings/create', { title, transcript });
    return data;
  },
  list: async () => {
    const { data } = await api.get('/meetings');
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/meetings/${id}`);
    return data;
  },
};
