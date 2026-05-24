import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/api/auth';
import { getSocket, disconnectSocket } from '@/lib/socket';

export function useAuth() {
  return useAuthStore((s) => ({
    user: s.user,
    token: s.token,
    isAuthenticated: Boolean(s.user && s.token),
    isHydrating: s.isHydrating,
  }));
}

export function useHydrateAuth() {
  const { token, setUser, setHydrating, clearAuth } = useAuthStore((s) => ({
    token: s.token,
    setUser: s.setUser,
    setHydrating: s.setHydrating,
    clearAuth: s.clearAuth,
  }));

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      if (!token) {
        setHydrating(false);
        disconnectSocket();
        return;
      }
      try {
        const res = await authApi.me();
        if (cancelled) return;
        setUser(res.data.data.user);
        getSocket(); // open the long-lived socket once we know we're authenticated
      } catch {
        if (!cancelled) clearAuth();
      } finally {
        if (!cancelled) setHydrating(false);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
}
