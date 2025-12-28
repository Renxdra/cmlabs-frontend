'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import { Loader2 } from 'lucide-react';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'PROJECT_MANAGER' | 'SALES' | 'VIEWER';
  status: string;
}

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

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');
    const isNewUser = searchParams.get('isNewUser') === 'true';

    if (!accessToken || !refreshToken) {
      setError('Invalid callback parameters. Please try again.');
      return;
    }

    // Clear any existing cookies first
    const cookieOptions = getCookieOptions();
    Cookies.remove('accessToken', cookieOptions);
    Cookies.remove('refreshToken', cookieOptions);
    Cookies.remove('user', cookieOptions);
    // Also try without domain option
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    Cookies.remove('user');

    // Set cookies with proper options
    Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
    Cookies.set('refreshToken', refreshToken, { expires: 7, ...cookieOptions });
    
    // For new users, we need to get the user data
    // Since we don't have user data in the callback, we'll fetch it
    const fetchUserData = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }

        const data = await response.json();
        const userData = data.data;

        Cookies.set('user', JSON.stringify(userData), { expires: 7, ...cookieOptions });

        // Trigger custom cookie change event to notify AuthContext
        window.dispatchEvent(new Event('cookieChange'));
        
        // Force a small delay to ensure cookies are properly set and context updated
        await new Promise(resolve => setTimeout(resolve, 200));

        // Redirect based on user status
        if (isNewUser || userData.status === 'ONBOARDING') {
          router.push('/dashboard');
        } else {
          router.push('/dashboard');
        }
      } catch (err) {
        console.error('Error fetching user data:', err);
        setError('Failed to complete authentication. Please try again.');
      }
    };

    fetchUserData();
  }, [router, searchParams]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Authentication Failed</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => router.push('/login')}
              className="w-full py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Completing Sign In...</h2>
        <p className="text-gray-600">Please wait while we set up your account.</p>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Loading...</h2>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AuthCallbackContent />
    </Suspense>
  );
}
