'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTeam } from '@/lib/team-context';

export default function EditRolePage({ params }: { params: Promise<{ roleId: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { currentTeam } = useTeam();

  // Redirect to role edit page
  useEffect(() => {
    if (currentTeam) {
      router.replace(`/team/roles/new?edit=${resolvedParams.roleId}`);
    } else {
      router.replace('/team');
    }
  }, [currentTeam, resolvedParams.roleId, router]);

  return null;
}
