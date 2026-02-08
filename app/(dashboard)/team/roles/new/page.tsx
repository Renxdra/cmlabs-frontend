'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useTeam } from '@/lib/team-context';
import { teamsApi } from '@/lib/api';
import {
  ArrowLeft,
  Shield,
  Loader2,
  Check,
} from 'lucide-react';

interface Permission {
  resource: string;
  label: string;
  actions: { key: string; label: string }[];
}

const PERMISSIONS: Permission[] = [
  {
    resource: 'leads',
    label: 'Leads',
    actions: [
      { key: 'create', label: 'Create' },
      { key: 'read', label: 'View' },
      { key: 'update', label: 'Edit' },
      { key: 'delete', label: 'Delete' },
      { key: 'viewAll', label: 'View All (Ignore Hierarchy)' },
      { key: 'assignMembers', label: 'Assign to Subordinates' },
    ],
  },
  {
    resource: 'invoices',
    label: 'Invoices',
    actions: [
      { key: 'create', label: 'Create' },
      { key: 'read', label: 'View' },
      { key: 'update', label: 'Edit' },
      { key: 'delete', label: 'Delete' },
    ],
  },
  {
    resource: 'team',
    label: 'Team Members',
    actions: [
      { key: 'read', label: 'View' },
      { key: 'update', label: 'Manage' },
      { key: 'invite', label: 'Invite' },
      { key: 'delete', label: 'Remove' },
    ],
  },
  {
    resource: 'roles',
    label: 'Roles',
    actions: [
      { key: 'create', label: 'Create' },
      { key: 'read', label: 'View' },
      { key: 'update', label: 'Edit' },
      { key: 'delete', label: 'Delete' },
    ],
  },
  {
    resource: 'settings',
    label: 'Settings',
    actions: [
      { key: 'read', label: 'View' },
      { key: 'update', label: 'Manage' },
    ],
  },
];

const COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', 
  '#eab308', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
];

export default function NewRolePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentTeam } = useTeam();

  const editRoleId = searchParams.get('edit');
  const [isLoading, setIsLoading] = useState(!!editRoleId);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [isDefault, setIsDefault] = useState(false);
  const [reportToRoleId, setReportToRoleId] = useState('');
  const [permissions, setPermissions] = useState<Record<string, Record<string, boolean>>>(() => {
    const initial: Record<string, Record<string, boolean>> = {};
    PERMISSIONS.forEach(p => {
      initial[p.resource] = {};
      p.actions.forEach(a => {
        initial[p.resource][a.key] = false;
      });
    });
    return initial;
  });
  
  const [availableRoles, setAvailableRoles] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Load role data if editing and available roles
  useEffect(() => {
    if (!currentTeam) return;

    const loadData = async () => {
      try {
        setIsLoading(true);
        const response = await teamsApi.getRoles(currentTeam.id);
        const roles = response.data.data;
        
        // Set available roles (exclude current role if editing)
        setAvailableRoles(editRoleId ? roles.filter((r: any) => r.id !== editRoleId) : roles);
        
        if (editRoleId) {
          const role = roles.find((r: any) => r.id === editRoleId);
          
          if (role) {
            setName(role.name);
            setDescription(role.description || '');
            setColor(role.color || '#6366f1');
            setIsDefault(role.isDefault || false);
            setReportToRoleId(role.reportToRoleId || '');
            setPermissions(role.permissions || {});
          } else {
            setError('Role not found');
          }
        }
      } catch (err) {
        setError('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [currentTeam, editRoleId]);

  const togglePermission = (resource: string, action: string) => {
    setPermissions(prev => ({
      ...prev,
      [resource]: {
        ...prev[resource],
        [action]: !prev[resource]?.[action],
      },
    }));
  };

  const toggleAllForResource = (resource: string, enable: boolean) => {
    const newPerms: Record<string, boolean> = {};
    PERMISSIONS.find(p => p.resource === resource)?.actions.forEach(a => {
      newPerms[a.key] = enable;
    });
    
    setPermissions(prev => ({
      ...prev,
      [resource]: newPerms,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentTeam) {
      setError('No team selected');
      return;
    }
    
    if (!name.trim()) {
      setError('Role name is required');
      return;
    }

    try {
      setIsSaving(true);
      setError('');
      
      if (editRoleId) {
        // Update existing role
        await teamsApi.updateRole(currentTeam.id, editRoleId, {
          name,
          description,
          color,
          isDefault,
          permissions,
          reportToRoleId: reportToRoleId || undefined,
        });
      } else {
        // Create new role
        await teamsApi.createRole(currentTeam.id, {
          name,
          description,
          color,
          isDefault,
          permissions,
          reportToRoleId: reportToRoleId || undefined,
        });
      }
      
      router.push('/team?tab=roles');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create role');
    } finally {
      setIsSaving(false);
    }
  };

  if (!currentTeam) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted">No team selected</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link 
          href="/team?tab=roles"
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: color + '20' }}
          >
            <Shield className="w-5 h-5" style={{ color }} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">
              {editRoleId ? 'Edit Role' : 'Create New Role'}
            </h1>
            <p className="text-sm text-gray-500">
              {editRoleId ? 'Update permissions for this role' : 'Define permissions for this role'}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">Role Information</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sales Manager"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                <div className="flex gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-lg transition-transform ${
                        color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this role is for..."
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reports To (Role Hierarchy)
              </label>
              <select
                value={reportToRoleId}
                onChange={(e) => setReportToRoleId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">No reporting (Top-level role)</option>
                {availableRoles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Members with this role will be visible to members of the selected role
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isDefault"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <label htmlFor="isDefault" className="text-sm text-gray-700">
                Set as default role for new members
              </label>
            </div>
          </div>
        </div>

        {/* Permissions */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">Permissions</h2>
          
          <div className="space-y-1 divide-y divide-gray-100">
            {PERMISSIONS.map((perm) => {
              const resourcePerms = permissions[perm.resource] || {};
              const enabledCount = Object.values(resourcePerms).filter(v => v).length;
              
              return (
                <div key={perm.resource} className="pt-4 first:pt-0">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-gray-900">{perm.label}</span>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleAllForResource(perm.resource, true)}
                        className="text-primary hover:underline"
                      >
                        All
                      </button>
                      <span className="text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => toggleAllForResource(perm.resource, false)}
                        className="text-gray-500 hover:underline"
                      >
                        None
                      </button>
                      <span className="text-gray-400">({enabledCount}/{perm.actions.length})</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    {perm.actions.map((action) => (
                      <label key={action.key} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={resourcePerms[action.key] || false}
                          onChange={() => togglePermission(perm.resource, action.key)}
                          className="rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span className="text-sm text-gray-700">{action.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-4">
          <Link
            href="/team?tab=roles"
            className="px-6 py-2.5 text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving || isLoading}
            className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            {editRoleId ? 'Update Role' : 'Create Role'}
          </button>
        </div>
      </form>
    </div>
  );
}
