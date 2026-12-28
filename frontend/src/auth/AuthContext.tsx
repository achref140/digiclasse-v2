import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore, User } from '../api/client';

interface AuthResult {
  token: string;
  user: User;
}
interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  role: 'TEACHER' | 'PARENT';
}
interface AuthState {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) return;
    api<User>('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, [logout]);

  const accept = (r: AuthResult) => {
    tokenStore.set(r.token);
    setUser(r.user);
    return r.user;
  };

  const login = async (identifier: string, password: string) =>
    accept(await api<AuthResult>('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }));

  const register = async (input: RegisterInput) =>
    accept(await api<AuthResult>('/auth/register', { method: 'POST', body: JSON.stringify(input) }));

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth hors AuthProvider');
  return v;
}

export const homeFor = (role: User['role']) =>
  role === 'TEACHER' ? '/teacher' : role === 'PARENT' ? '/parent' : '/student';
