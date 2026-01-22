'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useTeam } from '@/lib/team-context';
import { teamsApi } from '@/lib/api';
import {
  Users,
  Check,
  X,
  Loader2,
  AlertCircle,
  LogIn,
} from 'lucide-react';

export default function AcceptInvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { refreshTeams } = useTeam();
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'needLogin'>('loading');
  const [message, setMessage] = useState('');
  const [teamInfo, setTeamInfo] = useState<{ teamId: string; teamName: string } | null>(null);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        setStatus('needLogin');
        setMessage('Please log in to accept this invitation');
      } else {
        acceptInvitation();
      }
    }
  }, [authLoading, isAuthenticated, resolvedParams.token]);

  const acceptInvitation = async () => {
    try {
      const response = await teamsApi.acceptInvitation(resolvedParams.token);
      setTeamInfo(response.data.data);
      setStatus('success');
      setMessage(response.data.message);
      
      // Refresh teams to include the new one
      await refreshTeams();
    } catch (error: any) {
      setStatus('error');
      setMessage(error.response?.data?.message || 'Failed to accept invitation');
    }
  };

  const handleLogin = () => {
    // Store the invitation token in session storage to use after login
    sessionStorage.setItem('pendingInvitation', resolvedParams.token);
    router.push('/login');
  };

  const handleGoToDashboard = () => {
    router.push('/dashboard');
  };

  const handleGoToTeam = () => {
    if (teamInfo) {
      router.push('/team');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-secondary/5 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 max-w-md w-full p-8">
        {status === 'loading' && (
          <div className="text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Accepting Invitation</h2>
            <p className="text-gray-500 mt-2">Please wait while we process your invitation...</p>
          </div>
        )}

        {status === 'needLogin' && (
          <div className="text-center">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <LogIn className="w-8 h-8 text-yellow-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Login Required</h2>
            <p className="text-gray-500 mt-2 mb-6">{message}</p>
            <button
              onClick={handleLogin}
              className="w-full px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Log In to Continue
            </button>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Welcome to the Team!</h2>
            <p className="text-gray-500 mt-2 mb-6">{message}</p>
            <div className="space-y-3">
              <button
                onClick={handleGoToTeam}
                className="w-full px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center justify-center gap-2"
              >
                <Users className="w-4 h-4" />
                Go to Team Settings
              </button>
              <button
                onClick={handleGoToDashboard}
                className="w-full px-6 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Invitation Failed</h2>
            <p className="text-gray-500 mt-2 mb-6">{message}</p>
            <button
              onClick={handleGoToDashboard}
              className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
