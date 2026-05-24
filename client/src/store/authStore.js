import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isHydrating: true,

      setAuth: ({ user, token }) => set({ user, token, isHydrating: false }),
      setUser: (user) => set({ user }),
      setHydrating: (isHydrating) => set({ isHydrating }),
      clearAuth: () => set({ user: null, token: null, isHydrating: false }),
    }),
    {
      name: 'collabai-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
