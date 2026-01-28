'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import Cookies from 'js-cookie';
import { authApi, superadminApi, profileApi } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  fullName: string;
  status: string;
  avatar?: string;
  phone?: string;
  location?: string;
  bio?: string;
  skills?: string[];
  joinedAt?: string;
  emailDealUpdate?: boolean;
  emailActivityReminder?: boolean;
  emailMarketing?: boolean;
  pushDealUpdate?: boolean;
  pushActivityReminder?: boolean;
}

interface Superadmin {
  id: string;
  email: string;
  fullName: string;
  status: string;
  phone?: string;
}

interface TeamRole {
  id: string;
  name: string;
  permissions: Record<string, Record<string, boolean>>;
}

interface Team {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  role?: TeamRole;
  isDefault?: boolean;
  isOwner?: boolean;
}

interface AuthContextType {
  user: User | null;
  teams: Team[];
  currentTeam: Team | null;
  superadmin: Superadmin | null;
  isSuperadmin: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginAsSuperadmin: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string }) => Promise<void>;
  logout: () => void;
  logoutSuperadmin: () => void;
  updateUser: (user: User) => void;
  setCurrentTeam: (team: Team | null) => void;
  switchTeam: (teamId: string) => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [currentTeam, setCurrentTeamState] = useState<Team | null>(null);
  const [superadmin, setSuperadmin] = useState<Superadmin | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Fetch user data from API
  const fetchUserData = useCallback(async () => {
    try {
      const response = await profileApi.get();
      const data = response.data.data;
      
      setUser(data);
      setTeams(data.teams || []);
      
      // Set current team from API response or find default
      const teamToSet = data.currentTeam || data.teams?.[0] || null;
      setCurrentTeamState(teamToSet);
      
      return data;
    } catch (error) {
      console.error('Error fetching user data:', error);
      // If fetch fails, clear auth state
      setUser(null);
      setTeams([]);
      setCurrentTeamState(null);
      throw error;
    }
  }, []);

  // Check auth status on mount
  useEffect(() => {
    const initAuth = async () => {
      const accessToken = Cookies.get('accessToken');
      const superadminToken = Cookies.get('superadminAccessToken');
      
      if (accessToken) {
        try {
          await fetchUserData();
        } catch (error) {
          // Token invalid, clear it
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
        }
      }
      
      if (superadminToken) {
        checkSuperadminAuth();
      }
      
      setIsLoading(false);
    };
    
    initAuth();
  }, [fetchUserData]);

  // Listen for focus events to refresh data
  useEffect(() => {
    const handleFocus = () => {
      const accessToken = Cookies.get('accessToken');
      if (accessToken && user) {
        fetchUserData().catch(console.error);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchUserData, user]);

  const checkSuperadminAuth = () => {
    const accessToken = Cookies.get('superadminAccessToken');
    const superadminData = Cookies.get('superadminUser');
    
    if (accessToken && superadminData) {
      try {
        setSuperadmin(JSON.parse(superadminData));
      } catch {
        Cookies.remove('superadminAccessToken');
        Cookies.remove('superadminRefreshToken');
        Cookies.remove('superadminUser');
      }
    }
  };

  type CookieOptions = {
    domain?: string;
    sameSite: 'lax' | 'strict' | 'none' | undefined;
    secure: boolean;
  };

  const getCookieOptions = (): CookieOptions => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      const parts = hostname.split('.');
      if (parts.length > 2) {
        return {
          domain: parts.slice(-2).join('.'),
          sameSite: 'lax',
          secure: window.location.protocol === 'https:'
        };
      }
    }
    return { sameSite: 'lax', secure: true };
  };

  const refreshUserData = async () => {
    await fetchUserData();
  };

  const login = async (email: string, password: string) => {
    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('superadminAccessToken', cookieOptions);
    Cookies.remove('superadminRefreshToken', cookieOptions);
    Cookies.remove('superadminUser', cookieOptions);
    // Also try removing without domain option
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    Cookies.remove('superadminAccessToken');
    Cookies.remove('superadminRefreshToken');
    Cookies.remove('superadminUser');
    
    const response = await authApi.signIn(email, password);
    const { accessToken, refreshToken } = response.data.data;
    
    Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('refreshToken', refreshToken, { expires: 7, ...cookieOptions });
    
    // Fetch user data after login
    await fetchUserData();
    
    // Trigger team context reload
    window.dispatchEvent(new Event('teamsUpdated'));
    
    // Redirect to dashboard
    router.push('/dashboard');
  };

  const register = async (data: { email: string; password: string; fullName: string }) => {
    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('superadminAccessToken', cookieOptions);
    Cookies.remove('superadminRefreshToken', cookieOptions);
    Cookies.remove('superadminUser', cookieOptions);
    // Also try removing without domain option
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    Cookies.remove('superadminAccessToken');
    Cookies.remove('superadminRefreshToken');
    Cookies.remove('superadminUser');
    
    const response = await authApi.signUp(data);
    const { accessToken, refreshToken } = response.data.data;
    
    Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('refreshToken', refreshToken, { expires: 7, ...cookieOptions });
    
    // Fetch user data after registration
    await fetchUserData();
    
    // Trigger team context reload
    window.dispatchEvent(new Event('teamsUpdated'));
    
    // Redirect to dashboard
    router.push('/dashboard');
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Remove cookies
      const cookieOptions = getCookieOptions();
      Cookies.remove('accessToken', cookieOptions);
      Cookies.remove('refreshToken', cookieOptions);
      // Also try removing without domain option
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      
      // Clear state
      setUser(null);
      setTeams([]);
      setCurrentTeamState(null);
      
      router.push('/login');
    }
  };

  const updateUser = (userData: User) => {
    setUser(userData);
  };

  const setCurrentTeam = useCallback((team: Team | null) => {
    setCurrentTeamState(team);
  }, []);

  const switchTeam = useCallback(async (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setCurrentTeamState(team);
      
      // Set this team as default on the server
      try {
        const { teamsApi } = await import('@/lib/api');
        await teamsApi.setDefaultTeam(teamId);
      } catch (error) {
        console.error('Error setting default team:', error);
      }

      // Trigger a page reload to refresh data with new team context
      window.location.reload();
    }
  }, [teams]);

  const loginAsSuperadmin = async (email: string, password: string) => {
    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('superadminAccessToken', cookieOptions);
    Cookies.remove('superadminRefreshToken', cookieOptions);
    Cookies.remove('superadminUser', cookieOptions);
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('superadminAccessToken');
    Cookies.remove('superadminRefreshToken');
    Cookies.remove('superadminUser');
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    
    const response = await superadminApi.signIn(email, password);
    const { user: superadminData, accessToken, refreshToken } = response.data.data;
    
    Cookies.set('superadminAccessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('superadminRefreshToken', refreshToken, { expires: 7, ...cookieOptions });
    Cookies.set('superadminUser', JSON.stringify(superadminData), { expires: 7, ...cookieOptions });
    
    setSuperadmin(superadminData);
    
    // Redirect to admin dashboard
    router.push('/admin');
  };

  const logoutSuperadmin = async () => {
    try {
      await superadminApi.logout();
    } catch (error) {
      console.error('Superadmin logout error:', error);
    } finally {
      // Remove superadmin cookies
      const cookieOptions = getCookieOptions();
      Cookies.remove('superadminAccessToken', cookieOptions);
      Cookies.remove('superadminRefreshToken', cookieOptions);
      Cookies.remove('superadminUser', cookieOptions);
      Cookies.remove('superadminAccessToken');
      Cookies.remove('superadminRefreshToken');
      Cookies.remove('superadminUser');
      setSuperadmin(null);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        teams,
        currentTeam,
        superadmin,
        isSuperadmin: !!superadmin,
        isLoading,
        isAuthenticated: !!user || !!superadmin,
        login,
        loginAsSuperadmin,
        register,
        logout,
        logoutSuperadmin,
        updateUser,
        setCurrentTeam,
        switchTeam,
        refreshUserData,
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
