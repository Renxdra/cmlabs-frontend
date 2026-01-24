'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTeam } from '@/lib/team-context';
import { useAuth } from '@/lib/auth-context';
import { teamsApi, teamApi } from '@/lib/api';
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
  Shield,
  Settings as SettingsIcon,
  Crown,
  Trash2,
  Edit,
  Edit2,
  UserPlus,
  Save,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Check,
  Copy,
} from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

interface TeamMember {
  id: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    status: string;
  };
  role: {
    id: string;
    name: string;
    color?: string;
  } | null;
  isOwner: boolean;
  joinedAt: string;
}

interface TeamRole {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  permissions: Record<string, Record<string, boolean>>;
  isDefault: boolean;
  reportToRoleId?: string | null;
  reportToRole?: {
    id: string;
    name: string;
  } | null;
  subordinateRoles?: Array<{
    id: string;
    name: string;
  }>;
  _count?: { members: number };
}

interface TeamInvitation {
  id: string;
  email: string;
  status: string;
  expiresAt: string;
  role: {
    id: string;
    name: string;
  } | null;
  createdAt: string;
}

interface SmtpConfig {
  id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromEmail: string;
  fromName: string | null;
  isVerified: boolean;
}

export default function TeamPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentTeam, refreshTeams, teams, setCurrentTeam, hasPermission } = useTeam();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'members' | 'roles' | 'settings' | 'smtp'>('members');
  const [isLoading, setIsLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  
  // Members
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  
  // Roles
  const [roles, setRoles] = useState<TeamRole[]>([]);
  
  // Settings
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [teamDetails, setTeamDetails] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // SMTP
  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig | null>(null);
  const [smtpForm, setSmtpForm] = useState({
    host: '',
    port: 587,
    secure: false,
    username: '',
    password: '',
    fromEmail: '',
    fromName: '',
  });
  const [isSavingSmtp, setIsSavingSmtp] = useState(false);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [smtpTestEmail, setSmtpTestEmail] = useState('');
  
  // Invitations
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  
  // Messages
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Confirm modal
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  // Edit member modal
  const [editMemberModal, setEditMemberModal] = useState<{
    isOpen: boolean;
    member: TeamMember | null;
    selectedRoleId: string;
  }>({ isOpen: false, member: null, selectedRoleId: '' });
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);

  // Read tab from URL query params
  useEffect(() => {
    const tab = searchParams.get('tab');
    
    if (tab && ['members', 'roles', 'settings', 'smtp'].includes(tab)) {
      setActiveTab(tab as 'members' | 'roles' | 'settings' | 'smtp');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!currentTeam) {
      router.push('/team/new');
      return;
    }
    loadTeamData();
  }, [currentTeam?.id]);

  const loadTeamData = async () => {
    if (!currentTeam) return;
    
    setIsLoading(true);
    try {
      const [teamRes, membersRes, rolesRes, invitationsRes, smtpRes] = await Promise.all([
        teamsApi.getTeam(currentTeam.id),
        teamsApi.getMembers(currentTeam.id),
        teamsApi.getRoles(currentTeam.id),
        teamsApi.getInvitations(currentTeam.id).catch(() => ({ data: { data: [] } })),
        teamsApi.getSmtpConfig(currentTeam.id).catch(() => ({ data: { data: null } })),
      ]);

      const team = teamRes.data.data;
      const membersList = membersRes.data.data;
      
      setTeamDetails(team);
      setTeamName(team.name);
      setTeamDescription(team.description || '');
      setMembers(membersList);
      setRoles(rolesRes.data.data);
      setInvitations(invitationsRes.data.data || []);
      
      // Check if current user is owner from members data
      if (user) {
        const currentUserMember = membersList.find((m: TeamMember) => m.user.id === user.id);
        const ownerStatus = currentUserMember?.isOwner || false;
        setIsOwner(ownerStatus);
      }
      
      if (smtpRes.data.data) {
        setSmtpConfig(smtpRes.data.data);
        setSmtpForm({
          host: smtpRes.data.data.host,
          port: smtpRes.data.data.port,
          secure: smtpRes.data.data.secure,
          username: smtpRes.data.data.username,
          password: '',
          fromEmail: smtpRes.data.data.fromEmail,
          fromName: smtpRes.data.data.fromName || '',
        });
      }
    } catch (error) {
      console.error('Error loading team data:', error);
      setMessage({ type: 'error', text: 'Failed to load team data' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!currentTeam) return;
    
    setIsSaving(true);
    setMessage(null);
    try {
      await teamsApi.updateTeam(currentTeam.id, {
        name: teamName,
        description: teamDescription,
      });
      
      // Refresh teams list to get updated data
      await refreshTeams();
      setMessage({ type: 'success', text: 'Team settings saved successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save team settings' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!currentTeam) return;
    
    try {
      await teamsApi.removeMember(currentTeam.id, memberId);
      await loadTeamData();
      setMessage({ type: 'success', text: 'Member removed successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to remove member' });
    }
  };

  const handleUpdateMemberRole = async () => {
    if (!currentTeam || !editMemberModal.member) return;
    
    setIsUpdatingMember(true);
    try {
      await teamsApi.updateMemberRole(
        currentTeam.id,
        editMemberModal.member.id,
        editMemberModal.selectedRoleId || ''
      );
      await loadTeamData();
      setMessage({ type: 'success', text: 'Member role updated successfully' });
      setEditMemberModal({ isOpen: false, member: null, selectedRoleId: '' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update member role' });
    } finally {
      setIsUpdatingMember(false);
    }
  };

  const openEditMemberModal = (member: TeamMember) => {
    setEditMemberModal({
      isOpen: true,
      member,
      selectedRoleId: member.role?.id || '',
    });
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!currentTeam) return;
    
    try {
      await teamsApi.deleteRole(currentTeam.id, roleId);
      await loadTeamData();
      setMessage({ type: 'success', text: 'Role deleted successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete role' });
    }
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeam) return;
    
    setIsSavingSmtp(true);
    setMessage(null);
    try {
      await teamsApi.updateSmtpConfig(currentTeam.id, smtpForm);
      await loadTeamData();
      setMessage({ type: 'success', text: 'SMTP configuration saved successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save SMTP configuration' });
    } finally {
      setIsSavingSmtp(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!currentTeam || !smtpTestEmail) return;
    
    setIsTestingSmtp(true);
    setMessage(null);
    try {
      await teamsApi.testSmtpConfig(currentTeam.id);
      setMessage({ type: 'success', text: 'Test email sent successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to send test email' });
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    if (!currentTeam) return;
    
    try {
      await teamsApi.cancelInvitation(currentTeam.id, invitationId);
      await loadTeamData();
      setMessage({ type: 'success', text: 'Invitation cancelled' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to cancel invitation' });
    }
  };

  const filteredMembers = members.filter(
    (member) =>
      !searchQuery ||
      member.user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentTeam) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Building2 className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-bold mb-2">No Team Selected</h2>
        <p className="text-muted text-sm mb-4">Please create or select a team to continue</p>
        <button
          onClick={() => router.push('/team/new')}
          className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
        >
          Create Team
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Building2 className="w-7 h-7 text-primary" />
            {currentTeam.name}
          </h1>
          <p className="text-muted text-sm mt-1">
            {teamDetails?.description || 'Manage team members, roles, and settings'}
          </p>
        </div>
        {hasPermission('team', 'invite') && (
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
          >
            <UserPlus className="w-4 h-4" />
            Invite Member
          </button>
        )}
      </div>

      {/* Message Alert */}
      {message && (
        <div
          className={`p-4 rounded-xl border ${
            message.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          } flex items-start gap-3`}
        >
          {message.type === 'success' ? (
            <Check className="w-5 h-5 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          )}
          <p className="text-sm">{message.text}</p>
          <button onClick={() => setMessage(null)} className="ml-auto">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {[
            { key: 'members' as const, label: 'Members', icon: Users, permission: { resource: 'team', action: 'read' } },
            { key: 'roles' as const, label: 'Roles', icon: Shield, permission: { resource: 'roles', action: 'read' } },
            { key: 'settings' as const, label: 'Settings', icon: SettingsIcon, permission: { resource: 'settings', action: 'read' } },
            { key: 'smtp' as const, label: 'Email (SMTP)', icon: Mail, ownerOnly: true },
          ]
            .filter(tab => {
              // SMTP tab hanya untuk owner
              if (tab.ownerOnly && !isOwner) return false;
              // Check permission untuk tab lainnya
              if (tab.permission && !hasPermission(tab.permission.resource, tab.permission.action)) return false;
              return true;
            })
            .map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-1 py-3 border-b-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Members Table */}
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
                    Status
                  </th>
                  <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                    Joined
                  </th>
                  {isOwner && (
                    <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-12">
                      No members found
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-sm">
                            {getInitials(member.user.fullName)}
                          </div>
                          <div>
                            <p className="font-medium text-sm flex items-center gap-2">
                              {member.user.fullName}
                              {member.isOwner && (
                                <span title="Team Owner">
                                  <Crown className="w-4 h-4 text-yellow-500" />
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-muted">{member.user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {member.role ? (
                          <span
                            className="inline-block px-2.5 py-1 rounded-full text-xs font-medium"
                            style={{
                              backgroundColor: member.role.color ? `${member.role.color}15` : '#f3f4f6',
                              color: member.role.color || '#6b7280',
                            }}
                          >
                            {member.role.name}
                          </span>
                        ) : (
                          <span className="text-sm text-muted">No role</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                            member.user.status === 'ACTIVE'
                              ? 'bg-green-100 text-green-600'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {member.user.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm text-muted">{formatDate(member.joinedAt)}</span>
                      </td>
                      {(hasPermission('team', 'update') || hasPermission('team', 'delete')) && (
                        <td className="px-5 py-4">
                          {!member.isOwner && (
                            <div className="flex items-center gap-2">
                              {hasPermission('team', 'update') && (
                                <button
                                  onClick={() => openEditMemberModal(member)}
                                  className="p-2 hover:bg-blue-50 rounded-lg text-blue-500"
                                  title="Edit member role"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {hasPermission('team', 'delete') && (
                                <button
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Remove Member',
                                      message: `Are you sure you want to remove ${member.user.fullName} from the team?`,
                                      onConfirm: () => {
                                        handleRemoveMember(member.id);
                                        setConfirmModal({ ...confirmModal, isOpen: false });
                                      },
                                    });
                                  }}
                                  className="p-2 hover:bg-red-50 rounded-lg text-red-500"
                                  title="Remove member"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pending Invitations */}
          {invitations.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Pending Invitations</h3>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50">
                {invitations.map((invitation) => (
                  <div key={invitation.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                        <Mail className="w-5 h-5 text-gray-400" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{invitation.email}</p>
                        <p className="text-xs text-muted">
                          {invitation.role?.name || 'No role'} · Expires{' '}
                          {formatDate(invitation.expiresAt)}
                        </p>
                      </div>
                    </div>
                    {isOwner && (
                      <button
                        onClick={() => handleCancelInvitation(invitation.id)}
                        className="text-sm text-red-500 hover:text-red-600"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {hasPermission('roles', 'create') && (
              <button
                onClick={() => router.push('/team/roles/new')}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" />
                Create Role
              </button>
            )}
          </div>

          <div className="grid gap-4">
            {roles.map((role) => (
              <div
                key={role.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold"
                      style={{
                        backgroundColor: role.color || '#6b7280',
                      }}
                    >
                      <Shield className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg">{role.name}</h3>
                        {role.isDefault && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-600 text-xs font-medium rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted mb-3">
                        {role.description || 'No description'}
                      </p>
                      {role.reportToRole && (
                        <div className="mb-2 flex items-center gap-2 text-xs text-gray-600">
                          <span className="flex items-center gap-1.5 px-2 py-1 bg-gray-100 rounded-lg">
                            <ArrowUp className="w-3 h-3" />
                            Reports to: <span className="font-medium">{role.reportToRole.name}</span>
                          </span>
                        </div>
                      )}
                      {role.subordinateRoles && role.subordinateRoles.length > 0 && (
                        <div className="mb-2 flex items-center gap-2 text-xs text-gray-600">
                          <span className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 rounded-lg text-blue-700">
                            <ArrowDown className="w-3 h-3" />
                            Manages: {role.subordinateRoles.map(r => r.name).join(', ')}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {role._count?.members || 0} members
                        </span>
                        <span>
                          {Object.keys(role.permissions).length} resource permissions
                        </span>
                      </div>
                    </div>
                  </div>
                  {(hasPermission('roles', 'update') || hasPermission('roles', 'delete')) && (
                    <div className="flex items-center gap-2">
                      {hasPermission('roles', 'update') && (
                        <button
                          onClick={() =>
                            router.push(`/team/roles/${role.id}`)
                          }
                          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
                          title="Edit role"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {!role.isDefault && hasPermission('roles', 'delete') && (
                        <button
                          onClick={() => {
                            setConfirmModal({
                              isOpen: true,
                              title: 'Delete Role',
                              message: `Are you sure you want to delete the role "${role.name}"? Members with this role will have no role.`,
                              onConfirm: () => {
                                handleDeleteRole(role.id);
                                setConfirmModal({ ...confirmModal, isOpen: false });
                              },
                            });
                          }}
                          className="p-2 hover:bg-red-50 rounded-lg text-red-500"
                          title="Delete role"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {activeTab === 'settings' && (
        <div className="max-w-2xl">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">Team Information</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Team Name *
                  </label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    disabled={!hasPermission('settings', 'update')}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                    placeholder="My Team"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={teamDescription}
                    onChange={(e) => setTeamDescription(e.target.value)}
                    disabled={!hasPermission('settings', 'update')}
                    rows={3}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                    placeholder="Describe your team..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Team Slug</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={teamDetails?.slug || ''}
                      disabled
                      className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(teamDetails?.slug || '');
                        setMessage({ type: 'success', text: 'Slug copied to clipboard' });
                      }}
                      className="p-2.5 hover:bg-gray-100 rounded-xl text-gray-500"
                      title="Copy slug"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    Used for unique team identification
                  </p>
                </div>

                {isOwner && (
                  <div className="pt-4">
                    <button
                      onClick={handleSaveSettings}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Changes
                    </button>
                  </div>
                )}
              </div>
            </div>

            {isOwner && (
              <div className="border-t border-gray-100 pt-6">
                <h3 className="text-lg font-semibold mb-2 text-red-600">Danger Zone</h3>
                <p className="text-sm text-muted mb-4">
                  Once you delete a team, there is no going back. Please be certain.
                </p>
                <button
                  onClick={() => {
                    setConfirmModal({
                      isOpen: true,
                      title: 'Delete Team',
                      message: `Are you sure you want to delete "${currentTeam.name}"? This action cannot be undone. All team data will be permanently deleted.`,
                      onConfirm: async () => {
                        try {
                          await teamsApi.deleteTeam(currentTeam.id);
                          await refreshTeams();
                          router.push('/dashboard');
                        } catch (error) {
                          setMessage({ type: 'error', text: 'Failed to delete team' });
                        }
                        setConfirmModal({ ...confirmModal, isOpen: false });
                      },
                    });
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Team
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'smtp' && (
        <div className="max-w-2xl">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-semibold mb-4">SMTP Configuration</h3>
            <p className="text-sm text-muted mb-6">
              Configure SMTP settings for sending emails from this team
            </p>

            <form onSubmit={handleSaveSmtp} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SMTP Host *
                  </label>
                  <input
                    type="text"
                    value={smtpForm.host}
                    onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })}
                    disabled={!isOwner}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                    placeholder="smtp.gmail.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Port *</label>
                  <input
                    type="number"
                    value={smtpForm.port}
                    onChange={(e) => setSmtpForm({ ...smtpForm, port: parseInt(e.target.value) })}
                    disabled={!isOwner}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                    placeholder="587"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={smtpForm.secure}
                    onChange={(e) => setSmtpForm({ ...smtpForm, secure: e.target.checked })}
                    disabled={!isOwner}
                    className="rounded"
                  />
                  Use SSL/TLS
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username *
                </label>
                <input
                  type="text"
                  value={smtpForm.username}
                  onChange={(e) => setSmtpForm({ ...smtpForm, username: e.target.value })}
                  disabled={!isOwner}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password *
                </label>
                <input
                  type="password"
                  value={smtpForm.password}
                  onChange={(e) => setSmtpForm({ ...smtpForm, password: e.target.value })}
                  disabled={!isOwner}
                  required={!smtpConfig}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                  placeholder={smtpConfig ? '••••••••' : 'Enter password'}
                />
                {smtpConfig && (
                  <p className="text-xs text-muted mt-1">
                    Leave blank to keep current password
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  From Email *
                </label>
                <input
                  type="email"
                  value={smtpForm.fromEmail}
                  onChange={(e) => setSmtpForm({ ...smtpForm, fromEmail: e.target.value })}
                  disabled={!isOwner}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                  placeholder="noreply@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  From Name
                </label>
                <input
                  type="text"
                  value={smtpForm.fromName}
                  onChange={(e) => setSmtpForm({ ...smtpForm, fromName: e.target.value })}
                  disabled={!isOwner}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50"
                  placeholder="CRM Team"
                />
              </div>

              {smtpConfig && (
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <Check className="w-5 h-5 text-green-600" />
                  <span className="text-sm text-green-700">
                    SMTP configuration is {smtpConfig.isVerified ? 'verified' : 'saved'}
                  </span>
                </div>
              )}

              {isOwner && (
                <div className="flex items-center gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={isSavingSmtp}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isSavingSmtp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Save SMTP Config
                  </button>
                </div>
              )}
            </form>

            {smtpConfig && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <h4 className="text-sm font-semibold mb-3">Test SMTP Connection</h4>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Test Email
                    </label>
                    <input
                      type="email"
                      value={smtpTestEmail}
                      onChange={(e) => setSmtpTestEmail(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="test@example.com"
                    />
                  </div>
                  <button
                    onClick={handleTestSmtp}
                    disabled={isTestingSmtp || !smtpTestEmail}
                    className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-medium hover:bg-secondary/90 disabled:opacity-50"
                  >
                    {isTestingSmtp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    Send Test
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <InviteMemberModal
          teamId={currentTeam.id}
          roles={roles}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => {
            setShowInviteModal(false);
            loadTeamData();
            setMessage({ type: 'success', text: 'Invitation sent successfully' });
          }}
        />
      )}

      {/* Edit Member Modal */}
      {editMemberModal.isOpen && editMemberModal.member && (
        <EditMemberModal
          member={editMemberModal.member}
          roles={roles}
          selectedRoleId={editMemberModal.selectedRoleId}
          onRoleChange={(roleId) =>
            setEditMemberModal({ ...editMemberModal, selectedRoleId: roleId })
          }
          onSave={handleUpdateMemberRole}
          onClose={() => setEditMemberModal({ isOpen: false, member: null, selectedRoleId: '' })}
          isUpdating={isUpdatingMember}
        />
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        variant="danger"
        confirmText="Confirm"
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ ...confirmModal, isOpen: false })}
      />
    </div>
  );
}

function InviteMemberModal({
  teamId,
  roles,
  onClose,
  onSuccess,
}: {
  teamId: string;
  roles: TeamRole[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsInviting(true);

    try {
      await teamsApi.inviteMember(teamId, { email, roleId: roleId || undefined });
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to send invitation');
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Invite Team Member</h2>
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
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="colleague@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
            <select
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">No role (can be assigned later)</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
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
              disabled={isInviting}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {isInviting && <Loader2 className="w-4 h-4 animate-spin" />}
              Send Invitation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Member Modal Component
function EditMemberModal({
  member,
  roles,
  selectedRoleId,
  onRoleChange,
  onSave,
  onClose,
  isUpdating,
}: {
  member: TeamMember;
  roles: TeamRole[];
  selectedRoleId: string;
  onRoleChange: (roleId: string) => void;
  onSave: () => void;
  onClose: () => void;
  isUpdating: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Edit Member Role</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Member Info */}
          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold">
              {getInitials(member.user.fullName)}
            </div>
            <div>
              <p className="font-medium text-sm">{member.user.fullName}</p>
              <p className="text-xs text-muted">{member.user.email}</p>
            </div>
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Assign Role
            </label>
            <select
              value={selectedRoleId}
              onChange={(e) => onRoleChange(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">No role</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isUpdating}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isUpdating}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

