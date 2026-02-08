'use client';

import { useEffect, useState } from 'react';
import { superadminApi } from '@/lib/api';
import { DollarSign, TrendingUp, Calendar, Check, Clock, Loader2, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

interface BillingOverview {
  totalRevenue: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  totalPayments: number;
  pendingPayments: number;
  paidPayments: number;
  processingPayments: number;
  failedPayments: number;
  expiredPayments: number;
  revenueGrowth: number;
  recentPayments: Array<{
    id: string;
    amount: number;
    status: string;
    invoiceNumber: string;
    paidAt: string;
    createdAt: string;
    user: {
      fullName: string;
      email: string;
    };
    plan: {
      displayName: string;
    };
  }>;
}

type PaymentStatus = 'ALL' | 'PAID' | 'PENDING' | 'PROCESSING' | 'FAILED' | 'EXPIRED';

const statusOptions: { value: PaymentStatus; label: string; color: string }[] = [
  { value: 'ALL', label: 'All Status', color: 'bg-gray-100 text-gray-700' },
  { value: 'PAID', label: 'Paid', color: 'bg-green-100 text-green-700' },
  { value: 'PENDING', label: 'Pending', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'PROCESSING', label: 'Processing', color: 'bg-blue-100 text-blue-700' },
  { value: 'FAILED', label: 'Failed', color: 'bg-red-100 text-red-700' },
  { value: 'EXPIRED', label: 'Expired', color: 'bg-gray-100 text-gray-700' },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'PAID':
      return 'bg-green-100 text-green-700';
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-700';
    case 'PROCESSING':
      return 'bg-blue-100 text-blue-700';
    case 'FAILED':
      return 'bg-red-100 text-red-700';
    case 'EXPIRED':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'PAID':
      return <Check className="w-5 h-5 text-green-600" />;
    case 'PENDING':
      return <Clock className="w-5 h-5 text-yellow-600" />;
    case 'PROCESSING':
      return <Loader2 className="w-5 h-5 text-blue-600" />;
    case 'FAILED':
      return <XCircle className="w-5 h-5 text-red-600" />;
    case 'EXPIRED':
      return <AlertCircle className="w-5 h-5 text-gray-600" />;
    default:
      return null;
  }
};

export default function AdminRevenuePage() {
  const [data, setData] = useState<BillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus>('ALL');

  useEffect(() => {
    fetchRevenue();
  }, [statusFilter]);

  const fetchRevenue = async () => {
    try {
      setLoading(true);
      const response = await superadminApi.getBillingOverview({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setData(response.data.data);
    } catch (error) {
      console.error('Failed to fetch revenue:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchRevenue();
  };

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setStatusFilter('ALL');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Revenue</h1>
        <p className="text-gray-500">Track revenue and billing analytics</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        {/* Date Filter */}
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PaymentStatus)}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 bg-white"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleApplyFilter}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          Apply Filter
        </button>

        {(startDate || endDate || statusFilter !== 'ALL') && (
          <button
            onClick={handleClearFilter}
            className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Clear
          </button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatCurrency(data?.totalRevenue || 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">This Month</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatCurrency(data?.thisMonthRevenue || 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          {data && (
            <p className={`text-sm mt-2 ${data.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {data.revenueGrowth >= 0 ? '↑' : '↓'} {Math.abs(data.revenueGrowth)}% from last month
            </p>
          )}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Paid Payments</p>
              <p className="text-2xl font-bold text-green-600">{data?.paidPayments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <Check className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Payments</p>
              <p className="text-2xl font-bold text-yellow-600">{data?.pendingPayments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Processing</p>
              <p className="text-2xl font-bold text-blue-600">{data?.processingPayments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Failed</p>
              <p className="text-2xl font-bold text-red-600">{data?.failedPayments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Expired</p>
              <p className="text-2xl font-bold text-gray-600">{data?.expiredPayments || 0}</p>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-gray-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">
            {statusFilter === 'ALL' ? 'All Payments' : `${statusFilter} Payments`}
          </h2>
          <span className="text-sm text-gray-500">
            {data?.recentPayments?.length || 0} records
          </span>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Invoice</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">User</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Plan</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Amount</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Status</th>
              <th className="px-5 py-3 text-left text-sm font-medium text-gray-500">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Loading...
                  </div>
                </td>
              </tr>
            ) : !data?.recentPayments || data.recentPayments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-gray-500">
                  No payments found
                </td>
              </tr>
            ) : (
              data.recentPayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-800">{payment.invoiceNumber}</p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-sm text-gray-800">{payment.user.fullName}</p>
                    <p className="text-sm text-gray-500">{payment.user.email}</p>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-600">
                    {payment.plan?.displayName || '-'}
                  </td>
                  <td className="px-5 py-3 font-medium text-gray-800">
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(payment.status)}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-600">
                    {payment.status === 'PAID' ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
