'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { superadminApi } from '@/lib/api';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  displayName: string;
  description?: string;
  maxUsers: number;
  maxTeams: number;
  maxLeads: number;
  priceMonthly: number;
  priceYearly?: number;
  features: string[] | null;
  isActive: boolean;
  sortOrder: number;
  xenditProductId?: string;
}

export default function EditPlanPage() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<Plan>({
    id: '',
    name: '',
    displayName: '',
    description: '',
    maxUsers: 1,
    maxTeams: 1,
    maxLeads: 10,
    priceMonthly: 0,
    priceYearly: 0,
    features: null,
    isActive: true,
    sortOrder: 0,
    xenditProductId: '',
  });

  useEffect(() => {
    if (params.id) {
      fetchPlan(params.id as string);
    }
  }, [params.id]);

  const fetchPlan = async (id: string) => {
    try {
      const response = await superadminApi.getPlans();
      const plans = response.data.data;
      const plan = plans.find((p: Plan) => p.id === id);

      if (plan) {
        setFormData({
          ...plan,
          features: plan.features || [],
        });
      }
    } catch (err) {
      console.error('Failed to fetch plan:', err);
      setError('Failed to load plan');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const featuresArray = formData.features
        ? (formData.features as string[]).filter((f: string) => f.trim())
        : [];

      await superadminApi.updatePlan(formData.id, {
        name: formData.name,
        displayName: formData.displayName,
        description: formData.description,
        maxUsers: Number(formData.maxUsers),
        maxTeams: Number(formData.maxTeams),
        maxLeads: Number(formData.maxLeads),
        priceMonthly: Number(formData.priceMonthly),
        priceYearly: formData.priceYearly ? Number(formData.priceYearly) : undefined,
        features: featuresArray,
        sortOrder: Number(formData.sortOrder),
        isActive: formData.isActive,
        xenditProductId: formData.xenditProductId || undefined,
      });

      router.push('/admin/plans');
    } catch (err: unknown) {
      console.error('Failed to update plan:', err);
      const axiosError = err as { response?: { data?: { message?: string } } };
      setError(axiosError.response?.data?.message || 'Failed to update plan');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
          Back to Plans
        </button>
        <h1 className="text-2xl font-bold text-gray-800">Edit Plan</h1>
        <p className="text-gray-500">Update subscription plan</p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plan Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g., pro, business"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Display Name *
              </label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                required
                placeholder="e.g., Pro Plan"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description || ''}
                onChange={handleChange}
                rows={3}
                placeholder="Describe the plan..."
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
            </div>
          </div>

          {/* Limits */}
          <div>
            <h3 className="text-lg font-medium text-gray-800 mb-4">Limits</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Users
                </label>
                <input
                  type="number"
                  name="maxUsers"
                  value={formData.maxUsers}
                  onChange={handleChange}
                  min={1}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Teams
                </label>
                <input
                  type="number"
                  name="maxTeams"
                  value={formData.maxTeams}
                  onChange={handleChange}
                  min={1}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Leads
                </label>
                <input
                  type="number"
                  name="maxLeads"
                  value={formData.maxLeads}
                  onChange={handleChange}
                  min={1}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
                />
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <h3 className="text-lg font-medium text-gray-800 mb-4">Pricing (IDR)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monthly Price
                </label>
                <input
                  type="number"
                  name="priceMonthly"
                  value={formData.priceMonthly}
                  onChange={handleChange}
                  min={0}
                  placeholder="0"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Yearly Price (optional)
                </label>
                <input
                  type="number"
                  name="priceYearly"
                  value={formData.priceYearly || ''}
                  onChange={handleChange}
                  min={0}
                  placeholder="0"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
                />
              </div>
            </div>
          </div>

          {/* Features */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Features (comma-separated)
            </label>
            <textarea
              name="features"
              value={formData.features ? (formData.features as string[]).join(', ') : ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                features: e.target.value.split(',').map(f => f.trim()).filter(f => f),
              }))}
              rows={3}
              placeholder="e.g., Custom branding, API Access, Priority Support"
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
            />
          </div>

          {/* Additional Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort Order
              </label>
              <input
                type="number"
                name="sortOrder"
                value={formData.sortOrder}
                onChange={handleChange}
                min={0}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Xendit Product ID (optional)
              </label>
              <input
                type="text"
                name="xenditProductId"
                value={formData.xenditProductId || ''}
                onChange={handleChange}
                placeholder="For payment integration"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
            </div>

            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/20"
                />
                <span className="text-sm font-medium text-gray-700">Active</span>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
