import { createContext, type Context } from 'react';
import type { User } from '@/services/auth';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
  clearAuth: () => void;
  refreshUser: () => Promise<User | null>;
}

const AUTH_CONTEXT_KEY = '__BENTANG_AUTH_CONTEXT__';

function getOrCreateAuthContext(): Context<AuthContextType | undefined> {
  const g = globalThis as Record<string, unknown>;
  if (!g[AUTH_CONTEXT_KEY]) {
    g[AUTH_CONTEXT_KEY] = createContext<AuthContextType | undefined>(undefined);
  }
  return g[AUTH_CONTEXT_KEY] as Context<AuthContextType | undefined>;
}

export const AuthContext = getOrCreateAuthContext();
