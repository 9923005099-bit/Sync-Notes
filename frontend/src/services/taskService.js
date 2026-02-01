import { api } from './api';

export const taskService = {
  create: async (payload) => {
    const { data } = await api.post('/tasks/create', payload);
    return data;
  },
  list: async (params) => {
    const { data } = await api.get('/tasks', { params });
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.patch(`/tasks/${id}/status`, { status });
    return data;
  },
};
