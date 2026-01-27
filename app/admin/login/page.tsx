'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Eye, EyeOff, Loader2, Shield } from 'lucide-react';
import { superadminApi } from '@/lib/api';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';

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

function AdminLoginForm() {
  const { loginAsSuperadmin } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Clear any existing superadmin cookies when admin login page loads
  useEffect(() => {
    const cookieOptions = getCookieOptions();
    Cookies.remove('superadminAccessToken', cookieOptions);
    Cookies.remove('superadminRefreshToken', cookieOptions);
    Cookies.remove('superadminUser', cookieOptions);
    // Also try without domain option
    Cookies.remove('superadminAccessToken');
    Cookies.remove('superadminRefreshToken');
    Cookies.remove('superadminUser');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await loginAsSuperadmin(email, password);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 shadow-lg relative">
              <div className="absolute right-2.5 bottom-2.5 w-3 h-3 rounded-full bg-purple-400 shadow-[0_0_0_4px_rgba(199,251,0,0.2)]" />
            </div>
            <div>
              <h1 className="font-bold text-xl">CRM cmlabs</h1>
              <p className="text-sm text-muted">Superadmin Portal</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-2">Superadmin Login</h2>
          <p className="text-muted mb-8">Sign in to access the admin dashboard</p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your superadmin email"
                required
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading && <Loader2 className="w-5 h-5 animate-spin" />}
              {isLoading ? 'Signing in...' : 'Sign In as Superadmin'}
            </button>
          </form>

          <div className="mt-8 p-4 bg-purple-50 rounded-xl">
            <p className="text-xs font-semibold text-purple-700 mb-2">Superadmin Credentials:</p>
            <div className="text-xs text-purple-600 space-y-1">
              <p><span className="font-medium">Email:</span> superadmin@cmlabs.co</p>
              <p><span className="font-medium">Password:</span> Superadmin123!</p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <Link href="/login" className="text-sm text-purple-600 hover:underline">
              ← Back to regular login
            </Link>
          </div>
        </div>
      </div>

      {/* Right side - Decorative */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 items-center justify-center p-12">
        <div className="max-w-lg text-white">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-12 h-12" />
            <h2 className="text-3xl font-bold">Superadmin Portal</h2>
          </div>
          <p className="text-lg text-white/80 mb-8">
            Manage users, teams, subscription plans, and monitor system performance.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-3xl font-bold">All Users</p>
              <p className="text-white/70">View and manage all users</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-3xl font-bold">Teams</p>
              <p className="text-white/70">Manage all teams</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-3xl font-bold">Plans</p>
              <p className="text-white/70">Subscription plans</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
              <p className="text-3xl font-bold">Revenue</p>
              <p className="text-white/70">Billing overview</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    }>
      <AdminLoginForm />
    </Suspense>
  );
}
