'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import Cookies from 'js-cookie';
import { authApi } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'PROJECT_MANAGER' | 'SALES' | 'VIEWER';
  status: string;
  avatar?: string;
  department?: string;
}

interface Team {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  role?: {
    id: string;
    name: string;
    permissions: Record<string, Record<string, boolean>>;
  };
  isDefault?: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string }) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
    const handleFocus = () => {
      checkAuth();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'accessToken' || e.key === 'user' || e.key === 'refreshToken') {
        checkAuth();
      }
    };
    const handleCookieChange = () => {
      checkAuth();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('cookieChange', handleCookieChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('cookieChange', handleCookieChange);
    };
  }, []);

  type CookieOptions = {
    domain?: string;
    sameSite: 'lax' | 'strict' | 'none' | undefined;
    secure: boolean;
  };

  const getCookieOptions = (): CookieOptions => {
    // Get current hostname for cookie domain
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      // Extract main domain (e.g., "arxan.app" from "crm.arxan.app")
      const parts = hostname.split('.');
      if (parts.length > 2) {
        // For subdomains like crm.arxan.app, use .arxan.app
        return {
          domain: parts.slice(-2).join('.'),
          sameSite: 'lax',
          secure: window.location.protocol === 'https:'
        };
      }
    }
    return { sameSite: 'lax', secure: true };
  };

  const checkAuth = () => {
    const accessToken = Cookies.get('accessToken');
    const userData = Cookies.get('user');
    
    if (accessToken && userData) {
      try {
        setUser(JSON.parse(userData));
      } catch {
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        Cookies.remove('user');
      }
    }
    setIsLoading(false);
  };

  const login = async (email: string, password: string) => {
    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('user', cookieOptions);
    Cookies.remove('teams', cookieOptions);
    Cookies.remove('currentTeam', cookieOptions);
    // Also try removing without domain option (for cookies set incorrectly)
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    Cookies.remove('user');
    Cookies.remove('teams');
    Cookies.remove('currentTeam');
    
    const response = await authApi.signIn(email, password);
    const { user: userData, accessToken, refreshToken, teams, currentTeam } = response.data.data;
    
    Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('refreshToken', refreshToken, { expires: 7, ...cookieOptions });
    Cookies.set('user', JSON.stringify(userData), { expires: 7, ...cookieOptions });
    
    // Store teams data
    if (teams && teams.length > 0) {
      Cookies.set('teams', JSON.stringify(teams), { expires: 7, ...cookieOptions });
      
      // If user has only one team, use it directly; otherwise use default/first team
      const teamToUse = teams.length === 1 ? teams[0] : (currentTeam || teams[0]);
      if (teamToUse) {
        Cookies.set('currentTeam', JSON.stringify(teamToUse), { expires: 7, ...cookieOptions });
      }
    }
    
    setUser(userData);
    
    // Trigger team context reload
    window.dispatchEvent(new Event('teamsUpdated'));
    
    router.push('/dashboard');
  };

  const register = async (data: { email: string; password: string; fullName: string }) => {
    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('user', cookieOptions);
    Cookies.remove('teams', cookieOptions);
    Cookies.remove('currentTeam', cookieOptions);
    // Also try removing without domain option (for cookies set incorrectly)
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    Cookies.remove('user');
    Cookies.remove('teams');
    Cookies.remove('currentTeam');
    
    const response = await authApi.signUp(data);
    const { user: userData, accessToken, refreshToken, teams, currentTeam } = response.data.data;
    
    Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('refreshToken', refreshToken, { expires: 7, ...cookieOptions });
    Cookies.set('user', JSON.stringify(userData), { expires: 7, ...cookieOptions });
    
    // Store teams data if available
    if (teams && teams.length > 0) {
      Cookies.set('teams', JSON.stringify(teams), { expires: 7, ...cookieOptions });
      const teamToUse = currentTeam || teams[0];
      if (teamToUse) {
        Cookies.set('currentTeam', JSON.stringify(teamToUse), { expires: 7, ...cookieOptions });
      }
    }
    
    setUser(userData);
    
    // Trigger team context reload
    window.dispatchEvent(new Event('teamsUpdated'));
    
    router.push('/dashboard');
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Remove cookies with domain option
      const cookieOptions = getCookieOptions();
      Cookies.remove('accessToken', cookieOptions);
      Cookies.remove('refreshToken', cookieOptions);
      Cookies.remove('user', cookieOptions);
      Cookies.remove('teams', cookieOptions);
      Cookies.remove('currentTeam', cookieOptions);
      // Also try removing without domain option (for cookies set incorrectly)
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      Cookies.remove('user');
      Cookies.remove('teams');
      Cookies.remove('currentTeam');
      setUser(null);
      router.push('/login');
    }
  };

  const updateUser = (userData: User) => {
    setUser(userData);
    const cookieOptions = getCookieOptions();
    Cookies.set('user', JSON.stringify(userData), { expires: 7, ...cookieOptions });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
