import { api } from './api';

export const authService = {
  signup: async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  forgotPassword: async (payload) => {
    const { data } = await api.post('/auth/forgot-password', payload);
    return data;
  },
};
