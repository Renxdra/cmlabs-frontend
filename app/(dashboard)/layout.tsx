'use client';

import { ReactNode } from 'react';
import { useAuth } from '@/lib/auth-context';
import { SocketProvider } from '@/lib/socket-context';
import { PeriodProvider } from '@/lib/period-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import MobileWarning from '@/components/MobileWarning';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <SocketProvider>
      <PeriodProvider>
        <div className="min-h-screen bg-background">
          <MobileWarning />
          <Sidebar />
          <main className="pl-64">
            <div className="p-6">
              <Topbar />
              {children}
            </div>
          </main>
        </div>
      </PeriodProvider>
    </SocketProvider>
  );
}
