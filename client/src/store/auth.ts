import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  isLoggedIn: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('jkyw_token'),
  user: JSON.parse(localStorage.getItem('jkyw_user') || 'null'),

  setAuth: (token: string, user: User) => {
    localStorage.setItem('jkyw_token', token);
    localStorage.setItem('jkyw_user', JSON.stringify(user));
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem('jkyw_token');
    localStorage.removeItem('jkyw_user');
    set({ token: null, user: null });
    window.location.href = '/login';
  },

  isLoggedIn: () => !!get().token,
}));
