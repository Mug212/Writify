import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAppStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (userData, authToken = 'demo-token') =>
        set({
          user: userData,
          token: authToken,
        }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'writify-auth',
    }
  )
);
