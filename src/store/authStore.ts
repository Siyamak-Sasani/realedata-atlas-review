import { create } from 'zustand';
import { apiService } from '../services/api';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  login: (password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: !!localStorage.getItem('token'),
  token: localStorage.getItem('token'),

  login: async (password: string) => {
    const { access_token } = await apiService.login(password);
    localStorage.setItem('token', access_token);
    set({ isAuthenticated: true, token: access_token });
  },

  logout: () => {
    localStorage.removeItem('token');
    set({ isAuthenticated: false, token: null });
  },

  checkAuth: () => {
    const token = localStorage.getItem('token');
    set({ isAuthenticated: !!token, token });
  },
}));
