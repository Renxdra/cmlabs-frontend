'use client';

import { useEffect, useState } from 'react';
import { adminApi, SubscriptionPlanData } from '@/lib/api';
import { Button, Input } from '@/components/ui';
import { useRouter } from 'next/navigation';

interface Plan extends SubscriptionPlanData {
  _count?: { subscriptions: number };
}

export default function AdminPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    description: '',
    maxUsers: 1,
    maxTeams: 1,
    maxLeads: 10,
    priceMonthly: 0,
    features: '',
    isActive: true,
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await adminApi.getPlans();
      setPlans(response.data.data);
    } catch (err: unknown) {
      setError('Failed to load plans');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (plan?: Plan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        name: plan.name,
        displayName: plan.displayName,
        description: plan.description || '',
        maxUsers: plan.maxUsers,
        maxTeams: plan.maxTeams,
        maxLeads: plan.maxLeads,
        priceMonthly: plan.priceMonthly,
        features: (plan.features || []).join(', '),
        isActive: plan.isActive,
      });
    } else {
      setEditingPlan(null);
      setFormData({
        name: '',
        displayName: '',
        description: '',
        maxUsers: 1,
        maxTeams: 1,
        maxLeads: 10,
        priceMonthly: 0,
        features: '',
        isActive: true,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingPlan(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      ...formData,
      features: formData.features.split(',').map((f) => f.trim()).filter(Boolean),
    };

    try {
      if (editingPlan) {
        await adminApi.updatePlan(editingPlan.id, data);
      } else {
        await adminApi.createPlan(data);
      }
      handleCloseModal();
      fetchPlans();
    } catch (err: unknown) {
      alert('Failed to save plan');
      console.error(err);
    }
  };

  const handleDeletePlan = async (planId: string, planName: string) => {
    if (!confirm(`Are you sure you want to delete "${planName}"?`)) return;

    try {
      await adminApi.deletePlan(planId);
      fetchPlans();
    } catch (err: unknown) {
      alert('Failed to delete plan');
      console.error(err);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Subscription Plans</h1>
          <p className="text-gray-500">Manage subscription plans</p>
        </div>
        <Button variant="primary" onClick={() => handleOpenModal()}>
          Add Plan
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-white rounded-lg border ${
              plan.isActive ? 'border-gray-200' : 'border-gray-200 opacity-60'
            } overflow-hidden`}
          >
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800">{plan.displayName}</h3>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    plan.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {plan.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">{plan.name}</p>
            </div>

            <div className="p-5">
              <div className="mb-4">
                <p className="text-3xl font-bold text-gray-800">
                  {formatCurrency(plan.priceMonthly)}
                </p>
                <p className="text-sm text-gray-500">per month</p>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Max Users</span>
                  <span className="font-medium">{plan.maxUsers}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Max Teams</span>
                  <span className="font-medium">{plan.maxTeams}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Max Leads</span>
                  <span className="font-medium">
                    {plan.maxLeads.toLocaleString()}
                  </span>
                </div>
              </div>

              {plan.features && plan.features.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Features</p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {plan.features.slice(0, 3).map((feature, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <span className="text-green-500">✓</span>
                        {feature}
                      </li>
                    ))}
                    {plan.features.length > 3 && (
                      <li className="text-gray-400">
                        +{plan.features.length - 3} more features
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {plan._count && (
                <p className="text-sm text-gray-500 mb-4">
                  {plan._count.subscriptions} active subscriptions
                </p>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleOpenModal(plan)}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => handleDeletePlan(plan.id, plan.displayName)}
                  disabled={plan._count ? plan._count.subscriptions > 0 : false}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingPlan ? 'Edit Plan' : 'Create Plan'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <Input
                label="Internal Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., free, pro, business"
                required
              />

              <Input
                label="Display Name"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                placeholder="e.g., Free, Pro, Business"
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <Input
                  label="Max Users"
                  type="number"
                  value={formData.maxUsers}
                  onChange={(e) =>
                    setFormData({ ...formData, maxUsers: parseInt(e.target.value) || 0 })
                  }
                  min={1}
                  required
                />
                <Input
                  label="Max Teams"
                  type="number"
                  value={formData.maxTeams}
                  onChange={(e) =>
                    setFormData({ ...formData, maxTeams: parseInt(e.target.value) || 0 })
                  }
                  min={1}
                  required
                />
                <Input
                  label="Max Leads"
                  type="number"
                  value={formData.maxLeads}
                  onChange={(e) =>
                    setFormData({ ...formData, maxLeads: parseInt(e.target.value) || 0 })
                  }
                  min={1}
                  required
                />
              </div>

              <Input
                label="Price (IDR)"
                type="number"
                value={formData.priceMonthly}
                onChange={(e) =>
                  setFormData({ ...formData, priceMonthly: parseInt(e.target.value) || 0 })
                }
                min={0}
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Features (comma separated)
                </label>
                <textarea
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Feature 1, Feature 2, Feature 3"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="isActive" className="text-sm text-gray-700">
                  Plan is active
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleCloseModal}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1">
                  {editingPlan ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
