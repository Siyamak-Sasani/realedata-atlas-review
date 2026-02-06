import { create } from 'zustand';
import { apiService } from '../services/api';
import { getToken, setToken, removeToken, hasToken } from '../utils/auth';

interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  login: (password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: hasToken(),
  token: getToken(),

  login: async (password: string) => {
    const { access_token } = await apiService.login(password);
    setToken(access_token);
    set({ isAuthenticated: true, token: access_token });
  },

  logout: () => {
    removeToken();
    set({ isAuthenticated: false, token: null });
  },

  checkAuth: () => {
    const token = getToken();
    set({ isAuthenticated: !!token, token });
  },
}));
