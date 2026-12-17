import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { authService, type User } from '@/services/auth';
import { ROUTES } from '@/constants';
import { AuthContext } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearAuth = useCallback(() => {
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const res = await authService.me();
      if (res.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        const res = await authService.me();
        if (!active) return;
        if (res.data?.user) {
          setUser(res.data.user);
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback((newUser: User) => {
    setUser(newUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network/session errors on logout
    } finally {
      setUser(null);
      window.location.href = ROUTES.LOGIN;
    }
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      clearAuth();
      if (window.location.pathname.startsWith('/admin')) {
        window.location.href = ROUTES.LOGIN;
      }
    };

    window.addEventListener('bentang-session-expired', handleSessionExpired);
    return () => window.removeEventListener('bentang-session-expired', handleSessionExpired);
  }, [clearAuth]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, clearAuth, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
