'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { superadminApi } from '@/lib/api';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, CheckCircle, XCircle, AlertTriangle, Ban, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

interface UserDetail {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  bio?: string;
  status: string;
  joinedAt: string;
  subscription?: {
    status: string;
    currentPeriodEnd: string;
    plan: {
      name: string;
      displayName: string;
      priceMonthly: number;
    };
    payments: Array<{
      id: string;
      amount: number;
      status: string;
      paidAt: string;
      invoiceNumber: string;
    }>;
  };
  ownedTeams: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  teamMemberships: Array<{
    team: {
      id: string;
      name: string;
    };
    role: {
      name: string;
    };
  }>;
}

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-700' },
  { value: 'INACTIVE', label: 'Inactive', color: 'bg-gray-100 text-gray-700' },
  { value: 'ONBOARDING', label: 'Onboarding', color: 'bg-blue-100 text-blue-700' },
  { value: 'ON_LEAVE', label: 'On Leave', color: 'bg-yellow-100 text-yellow-700' },
];

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchUser(params.id as string);
    }
  }, [params.id]);

  const fetchUser = async (id: string) => {
    try {
      const response = await superadminApi.getUserById(id);
      setUser(response.data.data);
      setNewStatus(response.data.data.status);
    } catch (error) {
      console.error('Failed to fetch user:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    const option = STATUS_OPTIONS.find(o => o.value === status);
    return option?.color || 'bg-gray-100 text-gray-700';
  };

  const handleStatusChange = async () => {
    if (!user || !newStatus) return;

    setActionLoading(true);
    try {
      await superadminApi.updateUserStatus(user.id, newStatus);
      setShowStatusModal(false);
      fetchUser(user.id);
    } catch (error) {
      console.error('Failed to update user status:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspendUser = async () => {
    if (!user) return;

    setActionLoading(true);
    try {
      await superadminApi.suspendUser(user.id);
      setShowSuspendModal(false);
      fetchUser(user.id);
    } catch (error) {
      console.error('Failed to suspend user:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!user) return;

    setActionLoading(true);
    try {
      await superadminApi.deleteUser(user.id);
      router.push('/admin/users');
    } catch (error) {
      console.error('Failed to delete user:', error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">User not found</p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Users
        </button>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary text-2xl font-bold">
                {user.fullName.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{user.fullName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadge(user.status)}`}>
                  {user.status}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowStatusModal(true)}
              className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              Change Status
            </button>
            <button
              onClick={() => setShowSuspendModal(true)}
              className="px-4 py-2 border border-yellow-200 text-yellow-700 rounded-lg hover:bg-yellow-50"
            >
              Suspend
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Info */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Contact Information</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">{user.phone}</span>
                </div>
              )}
              {user.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">{user.location}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span className="text-gray-600">Joined {formatDate(user.joinedAt)}</span>
              </div>
            </div>
          </div>

          {/* Subscription */}
          {user.subscription && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Subscription</h2>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-medium text-gray-800">{user.subscription.plan.displayName}</p>
                  <p className="text-sm text-gray-500">
                    {formatCurrency(user.subscription.plan.priceMonthly)}/month
                  </p>
                </div>
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                  user.subscription.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                  user.subscription.status === 'TRIALING' ? 'bg-blue-100 text-blue-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {user.subscription.status}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                Current period ends: {formatDate(user.subscription.currentPeriodEnd)}
              </p>
            </div>
          )}

          {/* Recent Payments */}
          {user.subscription?.payments && user.subscription.payments.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Payments</h2>
              <div className="space-y-3">
                {user.subscription.payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="font-medium text-gray-800">{payment.invoiceNumber}</p>
                      <p className="text-sm text-gray-500">{formatDate(payment.paidAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-800">{formatCurrency(payment.amount)}</p>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        payment.status === 'PAID' ? 'bg-green-100 text-green-700' :
                        payment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {payment.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Teams Owned */}
          {user.ownedTeams && user.ownedTeams.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Teams Owned</h2>
              <div className="space-y-2">
                {user.ownedTeams.map((team) => (
                  <div key={team.id} className="flex items-center justify-between py-2">
                    <span className="text-gray-600">{team.name}</span>
                    <span className="text-xs text-gray-400">{team.slug}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Memberships */}
          {user.teamMemberships && user.teamMemberships.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Team Memberships</h2>
              <div className="space-y-2">
                {user.teamMemberships.map((membership, index) => (
                  <div key={index} className="flex items-center justify-between py-2">
                    <span className="text-gray-600">{membership.team.name}</span>
                    <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                      {membership.role.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Modal */}
      <ConfirmModal
        isOpen={showStatusModal}
        onCancel={() => setShowStatusModal(false)}
        onConfirm={handleStatusChange}
        title="Change User Status"
        message={`Change status for ${user.fullName}?`}
        confirmText="Update Status"
        isLoading={actionLoading}
      />

      {/* Suspend Modal */}
      <ConfirmModal
        isOpen={showSuspendModal}
        onCancel={() => setShowSuspendModal(false)}
        onConfirm={handleSuspendUser}
        title="Suspend User"
        message={`Are you sure you want to suspend ${user.fullName}? They will not be able to access the system.`}
        confirmText="Suspend User"
        variant="warning"
        isLoading={actionLoading}
      />

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteUser}
        title="Delete User"
        message={`Are you sure you want to delete ${user.fullName}? This action cannot be undone and all their data will be permanently removed.`}
        confirmText="Delete User"
        variant="danger"
        isLoading={actionLoading}
      />
    </div>
  );
}
