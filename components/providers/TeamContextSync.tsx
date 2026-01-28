'use client';

import { useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { setApiTeamContext } from '@/lib/api';

/**
 * This component syncs the current team from AuthContext to the API layer.
 * It ensures that API requests include the correct X-Team-Id header.
 */
export function TeamContextSync() {
  const { currentTeam } = useAuth();

  useEffect(() => {
    // Sync current team to API layer for header injection
    setApiTeamContext(currentTeam?.id || null);
  }, [currentTeam]);

  return null;
}
