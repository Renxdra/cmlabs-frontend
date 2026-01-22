'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import Cookies from 'js-cookie';
import { teamsApi } from '@/lib/api';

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
  const [teams, setTeamsState] = useState<Team[]>([]);
  const [currentTeam, setCurrentTeamState] = useState<Team | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load teams from cookies on mount and when storage changes
  useEffect(() => {
    loadTeamsFromStorage();
    
    // Listen for storage changes (e.g., after login)
    const handleStorageChange = () => {
      loadTeamsFromStorage();
    };
    
    window.addEventListener('storage', handleStorageChange);
    // Custom event for same-tab updates
    window.addEventListener('teamsUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('teamsUpdated', handleStorageChange);
    };
  }, []);

  const loadTeamsFromStorage = () => {
    try {
      const teamsData = Cookies.get('teams');
      const currentTeamData = Cookies.get('currentTeam');

      if (teamsData) {
        const parsedTeams = JSON.parse(teamsData);
        setTeamsState(parsedTeams);
      }

      if (currentTeamData) {
        const parsedCurrentTeam = JSON.parse(currentTeamData);
        setCurrentTeamState(parsedCurrentTeam);
      }
    } catch (error) {
      console.error('Error loading teams from storage:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTeams = useCallback((newTeams: Team[]) => {
    setTeamsState(newTeams);
    Cookies.set('teams', JSON.stringify(newTeams), { expires: 7 });
  }, []);

  const setCurrentTeam = useCallback((team: Team | null) => {
    setCurrentTeamState(team);
    if (team) {
      Cookies.set('currentTeam', JSON.stringify(team), { expires: 7 });
    } else {
      Cookies.remove('currentTeam');
    }
  }, []);

  const switchTeam = useCallback(async (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setCurrentTeam(team);
      
      // Set this team as default on the server
      try {
        await teamsApi.setDefaultTeam(teamId);
      } catch (error) {
        console.error('Error setting default team:', error);
      }

      // Trigger a page reload to refresh data with new team context
      window.location.reload();
    }
  }, [teams, setCurrentTeam]);

  const refreshTeams = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await teamsApi.getUserTeams();
      const fetchedTeams = response.data.data || [];
      setTeams(fetchedTeams);

      // Update current team with fresh data from server
      if (currentTeam) {
        const updatedCurrentTeam = fetchedTeams.find((t: Team) => t.id === currentTeam.id);
        if (updatedCurrentTeam) {
          setCurrentTeam(updatedCurrentTeam);
        } else {
          // Team not found, set to default or first team
          const defaultTeam = fetchedTeams.find((t: Team) => t.isDefault) || fetchedTeams[0] || null;
          setCurrentTeam(defaultTeam);
        }
      } else if (fetchedTeams.length > 0) {
        const defaultTeam = fetchedTeams.find((t: Team) => t.isDefault) || fetchedTeams[0];
        setCurrentTeam(defaultTeam);
      }
    } catch (error) {
      console.error('Error refreshing teams:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentTeam, setTeams, setCurrentTeam]);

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
