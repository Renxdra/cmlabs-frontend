'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { teamsApi } from '@/lib/api';
import { useAuth } from './auth-context';

export interface TeamRole {
  id: string;
  name: string;
  permissions: Record<string, Record<string, boolean>>;
}

export interface Team {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  role?: TeamRole;
  isDefault?: boolean;
  isOwner?: boolean;
}

interface TeamContextType {
  teams: Team[];
  currentTeam: Team | null;
  isLoading: boolean;
  setTeams: (teams: Team[]) => void;
  setCurrentTeam: (team: Team | null) => void;
  switchTeam: (teamId: string) => Promise<void>;
  refreshTeams: () => Promise<void>;
  hasPermission: (resource: string, action: string) => boolean;
}

const TeamContext = createContext<TeamContextType | undefined>(undefined);

export function TeamProvider({ children }: { children: ReactNode }) {
  const { teams: authTeams, currentTeam: authCurrentTeam, setCurrentTeam: setAuthCurrentTeam, refreshUserData } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // Sync with AuthContext
  const teams = authTeams;
  const currentTeam = authCurrentTeam;

  const setTeams = useCallback((newTeams: Team[]) => {
    // Teams are now managed by AuthContext, this is just a pass-through
    // In the future, we might want to sync this back to AuthContext
    console.warn('setTeams is deprecated, teams are now managed by AuthContext');
  }, []);

  const setCurrentTeam = useCallback((team: Team | null) => {
    setAuthCurrentTeam(team);
  }, [setAuthCurrentTeam]);

  const switchTeam = useCallback(async (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setAuthCurrentTeam(team);
      
      // Set this team as default on the server
      try {
        await teamsApi.setDefaultTeam(teamId);
        // Refresh user data to get updated default team
        await refreshUserData();
      } catch (error) {
        console.error('Error setting default team:', error);
      }

      // Trigger a page reload to refresh data with new team context
      window.location.reload();
    }
  }, [teams, setAuthCurrentTeam, refreshUserData]);

  const refreshTeams = useCallback(async () => {
    try {
      setIsLoading(true);
      await refreshUserData();
    } catch (error) {
      console.error('Error refreshing teams:', error);
    } finally {
      setIsLoading(false);
    }
  }, [refreshUserData]);

  const hasPermission = useCallback((resource: string, action: string): boolean => {
    if (!currentTeam) return false;
    
    // Team owners have all permissions
    if (currentTeam.isOwner) return true;

    // Check role permissions
    const permissions = currentTeam.role?.permissions || {};
    return permissions[resource]?.[action] === true;
  }, [currentTeam]);

  return (
    <TeamContext.Provider
      value={{
        teams,
        currentTeam,
        isLoading,
        setTeams,
        setCurrentTeam,
        switchTeam,
        refreshTeams,
        hasPermission,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const context = useContext(TeamContext);
  if (context === undefined) {
    throw new Error('useTeam must be used within a TeamProvider');
  }
  return context;
}

// Helper hook for checking permissions
export function useTeamPermission(resource: string, action: string): boolean {
  const { hasPermission } = useTeam();
  return hasPermission(resource, action);
}
