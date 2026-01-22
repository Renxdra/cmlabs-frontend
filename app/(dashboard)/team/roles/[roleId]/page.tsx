'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useTeam } from '@/lib/team-context';

export default function EditRolePage({ params }: { params: Promise<{ roleId: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { currentTeam } = useTeam();

  // Redirect to team page with role edit
  if (currentTeam) {
    router.replace(`/team?tab=roles&editRole=${resolvedParams.roleId}`);
  } else {
    router.replace('/team');
  }

  return null;
}
