'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { superadminApi } from '@/lib/api';
import { Plus, MoreVertical, Check, AlertTriangle, Edit, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

interface Plan {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  maxUsers: number;
  maxTeams: number;
  maxLeads: number;
  priceMonthly: number;
  features: string[] | null;
  isActive: boolean;
  sortOrder: number;
  _count?: {
    subscriptions: number;
  };
}

export default function AdminPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await superadminApi.getPlans();
      setPlans(response.data.data);
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleDeletePlan = async () => {
    if (!selectedPlan) return;

    setDeleteLoading(true);
    try {
      await superadminApi.deletePlan(selectedPlan.id);
      setShowDeleteModal(false);
      setSelectedPlan(null);
      fetchPlans();
    } catch (error: unknown) {
      console.error('Failed to delete plan:', error);
      const err = error as { response?: { data?: { message?: string } } };
      if (err.response?.data?.message) {
        alert(err.response.data.message);
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const openDeleteModal = (plan: Plan) => {
    setSelectedPlan(plan);
    setShowDeleteModal(true);
    setActiveDropdown(null);
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Subscription Plans</h1>
          <p className="text-gray-500">Manage subscription plans</p>
        </div>
        <button
          onClick={() => router.push('/admin/plans/new')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Add Plan
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : plans.length === 0 ? (
          <p className="text-gray-500">No plans found</p>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-lg border border-gray-200 p-6 relative">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{plan.displayName}</h3>
                  <p className="text-sm text-gray-500">{plan.name}</p>
                </div>
                <div className="flex items-center gap-2 relative">
                  {!plan.isActive && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full">
                      Inactive
                    </span>
                  )}
                  <button
                    onClick={() => setActiveDropdown(activeDropdown === plan.id ? null : plan.id)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <MoreVertical className="w-4 h-4 text-gray-400" />
                  </button>

                  {activeDropdown === plan.id && (
                    <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      <button
                        onClick={() => router.push(`/admin/plans/${plan.id}`)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Edit className="w-4 h-4" />
                        Edit Plan
                      </button>
                      <hr className="my-1" />
                      <button
                        onClick={() => openDeleteModal(plan)}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Plan
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <p className="text-3xl font-bold text-gray-800">
                  {formatCurrency(plan.priceMonthly)}
                  <span className="text-sm font-normal text-gray-500">/month</span>
                </p>
              </div>

              {plan.description && (
                <p className="text-sm text-gray-600 mb-4">{plan.description}</p>
              )}

              {/* Limits */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Users</span>
                  <span className="font-medium">{plan.maxUsers}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Teams</span>
                  <span className="font-medium">{plan.maxTeams}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Leads</span>
                  <span className="font-medium">{plan.maxLeads}</span>
                </div>
              </div>

              {/* Features */}
              {plan.features && plan.features.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Features</p>
                  <ul className="space-y-1">
                    {plan.features.slice(0, 3).map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm text-gray-600">
                        <Check className="w-4 h-4 text-green-500" />
                        {feature}
                      </li>
                    ))}
                    {plan.features.length > 3 && (
                      <li className="text-sm text-gray-500">
                        +{plan.features.length - 3} more features
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Subscription count */}
              {plan._count && plan._count.subscriptions > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm text-gray-500">
                    {plan._count.subscriptions} active subscription{plan._count.subscriptions !== 1 ? 's' : ''}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Delete Plan Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDeletePlan}
        title="Delete Plan"
        message={`Are you sure you want to delete "${selectedPlan?.displayName}"? This action cannot be undone.`}
        confirmText="Delete Plan"
        variant="danger"
        isLoading={deleteLoading}
      />
    </div>
  );
}
