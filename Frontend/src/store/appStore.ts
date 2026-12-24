import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  name: string;
  email: string;
}

interface AppState {
  user: User | null;
  token: string | null;
  /** Shown once on the login page, for example after the session expires */
  notice: string;
  setAuth: (user: User, token: string) => void;
  logout: (notice?: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      notice: '',
      setAuth: (user, token) => set({ user, token, notice: '' }),
      logout: (notice = '') => set({ user: null, token: null, notice }),
    }),
    {
      name: 'writify-auth',
      partialize: ({ user, token }) => ({ user, token }),
    }
  )
);
