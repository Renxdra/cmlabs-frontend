'use client';

import { useEffect, useState } from 'react';
import { superadminApi } from '@/lib/api';
import { Users, Building2, Target, DollarSign, CreditCard } from 'lucide-react';

interface DashboardStats {
  users: { total: number; active: number };
  teams: { total: number };
  leads: { total: number };
  subscriptions: { active: number };
  revenue: { thisMonth: number; currency: string };
  recentPayments: Array<{
    id: string;
    amount: number;
    invoiceNumber: string;
    paidAt: string;
    user: { fullName: string; email: string };
  }>;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await superadminApi.getDashboardStats();
      setStats(response.data.data);
    } catch (err: unknown) {
      console.error('Failed to load dashboard stats:', err);
      
      // Check if it's a network error
      if (err && typeof err === 'object' && 'code' in err) {
        const axiosError = err as { code?: string; message?: string };
        if (axiosError.code === 'ERR_NETWORK' || axiosError.message?.includes('Network Error')) {
          setError('Network error: Unable to connect to the server. Please check your internet connection and ensure the backend server is running.');
          return;
        }
      }
      
      // Check if API_URL is configured
      if (!process.env.NEXT_PUBLIC_API_URL) {
        setError('Configuration error: API URL is not set. Please check your environment variables.');
        return;
      }
      
      // Generic error
      setError('Failed to load dashboard stats. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
        <p className="mb-2">{error}</p>
        <button
          onClick={fetchStats}
          className="text-sm font-medium text-red-700 hover:text-red-900 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">Welcome to the admin panel</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Users */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Users</p>
              <p className="text-2xl font-bold text-gray-800">{stats?.users.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-primary" />
            </div>
          </div>
          <p className="text-sm text-green-600 mt-2">
            {stats?.users.active || 0} active
          </p>
        </div>

        {/* Teams */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Teams</p>
              <p className="text-2xl font-bold text-gray-800">{stats?.teams.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        {/* Leads */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Leads</p>
              <p className="text-2xl font-bold text-gray-800">{stats?.leads.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
              <Target className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Revenue This Month</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatCurrency(stats?.revenue.thisMonth || 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Subscriptions & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Subscriptions */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Active Subscriptions</h2>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <p className="text-4xl font-bold text-primary">{stats?.subscriptions.active || 0}</p>
              <p className="text-gray-500 mt-1">Active Subscriptions</p>
            </div>
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Payments</h2>
          {stats?.recentPayments && stats.recentPayments.length > 0 ? (
            <div className="space-y-3">
              {stats.recentPayments.slice(0, 5).map((payment) => (
                <div key={payment.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-800">{payment.invoiceNumber}</p>
                    <p className="text-sm text-gray-500">{payment.user.fullName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">{formatCurrency(payment.amount)}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(payment.paidAt).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No recent payments</p>
          )}
        </div>
      </div>
    </div>
  );
}
