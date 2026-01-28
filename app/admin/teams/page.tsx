'use client';

import { useEffect, useState } from 'react';
import { superadminApi } from '@/lib/api';
import { MoreVertical, Users, AlertTriangle, Archive, Trash2 } from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

interface Team {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  owner: {
    fullName: string;
    email: string;
  };
  _count: {
    members: number;
    leads: number;
  };
  createdAt: string;
}

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTeams, setTotalTeams] = useState(0);

  // Modal states
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    fetchTeams();
  }, [page, search]);

  const fetchTeams = async () => {
    try {
      const response = await superadminApi.getTeams({
        page,
        limit: 10,
        search: search || undefined,
      });
      setTeams(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotalTeams(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleArchiveTeam = async () => {
    if (!selectedTeam) return;

    setActionLoading(true);
    try {
      await superadminApi.archiveTeam(selectedTeam.id);
      setShowArchiveModal(false);
      setSelectedTeam(null);
      fetchTeams();
    } catch (error) {
      console.error('Failed to archive team:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;

    setActionLoading(true);
    try {
      await superadminApi.archiveTeam(selectedTeam.id);
      setShowDeleteModal(false);
      setSelectedTeam(null);
      fetchTeams();
    } catch (error) {
      console.error('Failed to delete team:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const openArchiveModal = (team: Team) => {
    setSelectedTeam(team);
    setShowArchiveModal(true);
    setActiveDropdown(null);
  };

  const openDeleteModal = (team: Team) => {
    setSelectedTeam(team);
    setShowDeleteModal(true);
    setActiveDropdown(null);
  };

  const totalMembers = teams.reduce((sum, team) => sum + (team._count?.members || 0), 0);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Teams</h1>
        <p className="text-gray-500">Manage all teams in the system</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Teams</p>
          <p className="text-2xl font-bold text-gray-800">{totalTeams}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-500">Total Members</p>
          <p className="text-2xl font-bold text-blue-600">{totalMembers}</p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search teams..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
        />
      </div>

      {/* Teams Table */}
      <div className="bg-white rounded-lg border border-gray-200">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Team</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Owner</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Members</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Leads</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Created</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : teams.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No teams found
                </td>
              </tr>
            ) : (
              teams.map((team) => (
                <tr key={team.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                        {team.logo ? (
                          <img src={team.logo} alt={team.name} className="w-6 h-6 rounded" />
                        ) : (
                          <span className="text-purple-600 font-medium">
                            {team.name.charAt(0)}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{team.name}</p>
                        <p className="text-sm text-gray-500">{team.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-gray-800">{team.owner.fullName}</p>
                    <p className="text-sm text-gray-500">{team.owner.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">{team._count?.members || 0}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {team._count?.leads || 0}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {formatDate(team.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="relative inline-block">
                      <button
                        onClick={() => setActiveDropdown(activeDropdown === team.id ? null : team.id)}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>

                      {activeDropdown === team.id && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                          <button
                            onClick={() => openArchiveModal(team)}
                            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                          >
                            <Archive className="w-4 h-4" />
                            Archive Team
                          </button>
                          <hr className="my-1" />
                          <button
                            onClick={() => openDeleteModal(team)}
                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete Team
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="px-3 py-1 text-sm border border-gray-200 rounded-lg disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="px-3 py-1 text-sm border border-gray-200 rounded-lg disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Archive Team Modal */}
      <ConfirmModal
        isOpen={showArchiveModal}
        onCancel={() => setShowArchiveModal(false)}
        onConfirm={handleArchiveTeam}
        title="Archive Team"
        message={`Are you sure you want to archive "${selectedTeam?.name}"? The team and its data will be preserved but the team will no longer be active.`}
        confirmText="Archive Team"
        variant="warning"
        isLoading={actionLoading}
      />

      {/* Delete Team Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteTeam}
        title="Delete Team"
        message={`Are you sure you want to delete "${selectedTeam?.name}"? This action cannot be undone and all team data will be permanently removed.`}
        confirmText="Delete Team"
        variant="danger"
        isLoading={actionLoading}
      />
    </div>
  );
}
