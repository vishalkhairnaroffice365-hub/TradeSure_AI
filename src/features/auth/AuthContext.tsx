import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { hasPermission, type PermissionAction } from '@/constants/roles';
import { tradeSureRepo } from '@/services/repositories';
import type { User } from '@/types/domain';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  loginAsDemoUser: (userId: string) => Promise<User>;
  logout: () => Promise<void>;
  can: (action: PermissionAction) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    tradeSureRepo
      .getCurrentUser()
      .then((current) => setUser(current))
      .finally(() => setIsLoading(false));
  }, []);

  const loginAsDemoUser = useCallback(
    async (userId: string) => {
      const loggedIn = await tradeSureRepo.loginDemoUser(userId);
      setUser(loggedIn);
      queryClient.invalidateQueries();
      return loggedIn;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await tradeSureRepo.logout();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const can = useCallback(
    (action: PermissionAction) => hasPermission(user?.role, action),
    [user?.role],
  );

  return (
    <AuthContext.Provider value={{ user, isLoading, loginAsDemoUser, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
