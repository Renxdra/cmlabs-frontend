'use client';

import { useState, useEffect } from 'react';
import { teamApi } from '@/lib/api';
import { USER_ROLES, USER_STATUSES } from '@/lib/constants';
import { formatDate, getInitials } from '@/lib/utils';
import {
  Plus,
  Search,
  Filter,
  MoreVertical,
  Mail,
  Phone,
  Building2,
  Users,
  Loader2,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

interface TeamMember {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  department?: string;
  phone?: string;
  createdAt: string;
  reportsTo?: {
    id: string;
    fullName: string;
  };
  _count?: {
    assignedLeads: number;
  };
}

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    memberId: string;
    memberName: string;
  }>({ isOpen: false, memberId: '', memberName: '' });

  useEffect(() => {
    fetchTeamMembers();
  }, [roleFilter, statusFilter]);

  const fetchTeamMembers = async () => {
    try {
      const params: { role?: string; status?: string; search?: string } = {};
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      if (searchQuery) params.search = searchQuery;
      
      const response = await teamApi.getAll(params);
      // Backend returns { members: [...], pagination: {...} }
      const membersData = response.data.data?.members || response.data.data || [];
      setMembers(Array.isArray(membersData) ? membersData : []);
    } catch (error) {
      console.error('Error fetching team:', error);
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    fetchTeamMembers();
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await teamApi.toggleStatus(id, newStatus);
      fetchTeamMembers();
    } catch (error) {
      console.error('Error toggling status:', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await teamApi.delete(id);
      fetchTeamMembers();
    } catch (error) {
      console.error('Error deleting member:', error);
    }
    setConfirmModal({ isOpen: false, memberId: '', memberName: '' });
  };

  const openDeleteModal = (id: string, name: string) => {
    setConfirmModal({ isOpen: true, memberId: id, memberName: name });
  };

  const getStatusColor = (status: string) => {
    const found = USER_STATUSES.find((s) => s.key === status);
    return found?.color || 'bg-gray-100 text-gray-600';
  };

  const filteredMembers = members.filter(
    (member) =>
      !searchQuery ||
      member.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Team Management</h1>
          <p className="text-muted text-sm mt-1">Manage your team members and roles</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search members..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Roles</option>
          {USER_ROLES.map((role) => (
            <option key={role.key} value={role.key}>
              {role.label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Status</option>
          {USER_STATUSES.map((status) => (
            <option key={status.key} value={status.key}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      {/* Team Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Member
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Role
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Department
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Status
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Leads
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Reports To
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-12">
                  No team members found
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => (
                <tr key={member.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-sm">
                        {getInitials(member.fullName)}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{member.fullName}</p>
                        <p className="text-xs text-muted">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm">
                      {USER_ROLES.find((r) => r.key === member.role)?.label || member.role}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm text-muted">{member.department || '-'}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        member.status
                      )}`}
                    >
                      {USER_STATUSES.find((s) => s.key === member.status)?.label || member.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm font-medium">
                      {member._count?.assignedLeads || 0}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm text-muted">
                      {member.reportsTo?.fullName || '-'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleStatus(member.id, member.status)}
                        className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
                        title={member.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      >
                        {member.status === 'ACTIVE' ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => openDeleteModal(member.id, member.fullName)}
                        className="p-2 hover:bg-red-50 rounded-lg text-red-500"
                        title="Delete"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <AddMemberModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchTeamMembers();
          }}
          existingMembers={members}
        />
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Delete Team Member"
        message={`Are you sure you want to delete ${confirmModal.memberName}? This action cannot be undone.`}
        variant="danger"
        confirmText="Delete Member"
        onConfirm={() => handleDelete(confirmModal.memberId)}
        onCancel={() => setConfirmModal({ isOpen: false, memberId: '', memberName: '' })}
      />
    </div>
  );
}

function AddMemberModal({
  onClose,
  onSuccess,
  existingMembers,
}: {
  onClose: () => void;
  onSuccess: () => void;
  existingMembers: TeamMember[];
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'SALES',
    department: '',
    phone: '',
    reportsToId: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await teamApi.create({
        ...formData,
        role: formData.role as 'ADMIN' | 'PROJECT_MANAGER' | 'SALES' | 'VIEWER',
        reportsToId: formData.reportsToId || undefined,
      });
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to create team member');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Add Team Member</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="john@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={8}
                className="w-full px-4 py-2.5 pr-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Min 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {USER_ROLES.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Sales"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="+62812345678"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reports To</label>
            <select
              value={formData.reportsToId}
              onChange={(e) => setFormData({ ...formData, reportsToId: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">No one</option>
              {existingMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName} ({member.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Add Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
