import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../utils/storage';
import { setAuthToken } from '../services/api';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(storage.getUser());
  const [token, setToken] = useState(storage.getToken());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const isAuthed = Boolean(token);

  const login = async ({ email, password }) => {
    setLoading(true);
    try {
      const data = await authService.login({ email, password });
      storage.setToken(data.token);
      storage.setUser(data.user);
      setToken(data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const signup = async ({ name, email, password }) => {
    setLoading(true);
    try {
      const data = await authService.signup({ name, email, password });
      storage.setToken(data.token);
      storage.setUser(data.user);
      setToken(data.token);
      setUser(data.user);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    storage.clearAll();
    setToken(null);
    setUser(null);
    setAuthToken(null);
  };

  const forgotPassword = async ({ email }) => {
    setLoading(true);
    try {
      return await authService.forgotPassword({ email });
    } finally {
      setLoading(false);
    }
  };

  const value = useMemo(
    () => ({ user, token, isAuthed, loading, login, signup, logout, forgotPassword }),
    [user, token, isAuthed, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
