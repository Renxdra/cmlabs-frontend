'use client';

import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { useTeam } from '@/lib/team-context';
import { usePeriod } from '@/lib/period-context';
import { leadsApi, CreateLeadData, teamApi } from '@/lib/api';
import { LEAD_STAGES, LEAD_PRIORITIES, LEAD_SOURCES } from '@/lib/constants';
import { formatCurrency, getPriorityColor } from '@/lib/utils';
import PermissionDenied from '@/components/PermissionDenied';
import {
  Plus,
  Filter,
  Archive,
  Search,
  Building2,
  User,
  Calendar,
  X,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface Lead {
  id: string;
  title: string;
  value: number;
  currency: string;
  stage: string;
  priority: string;
  labels: string[];
  companyName?: string;
  contactPerson?: string;
  dueDate?: string;
  pic?: {
    id: string;
    fullName: string;
  };
}

interface KanbanData {
  [key: string]: Lead[];
}

export default function LeadsPage() {
  const { hasPermission } = useTeam();
  const { getApiParams } = usePeriod();
  const [kanbanData, setKanbanData] = useState<KanbanData>({});
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [assignableMembers, setAssignableMembers] = useState<{ id: string; fullName: string }[]>([]);
  const [permissionDenied, setPermissionDenied] = useState<{ isOpen: boolean; action: string; resource: string }>({
    isOpen: false,
    action: '',
    resource: '',
  });
  const [filters, setFilters] = useState({
    priority: '',
    source: '',
    picId: '',
  });

  useEffect(() => {
    fetchKanbanData();
    fetchAssignableMembers();
  }, [showArchived, filters, getApiParams]);

  const fetchAssignableMembers = async () => {
    try {
      const response = await teamApi.getAssignable();
      setAssignableMembers(response.data.data || []);
    } catch (error) {
      console.error('Error fetching assignable members:', error);
      setAssignableMembers([]);
    }
  };

  const fetchKanbanData = async () => {
    try {
      const params: any = {};
      if (showArchived) params.isArchived = 'true';
      if (filters.priority) params.priority = filters.priority;
      if (filters.source) params.source = filters.source;
      if (filters.picId) params.picId = filters.picId;
      
      // Add period filter parameters
      const periodParams = getApiParams();
      if (periodParams.year !== undefined) params.year = periodParams.year;
      if (periodParams.month !== undefined) params.month = periodParams.month;
      
      const response = await leadsApi.getKanban(params);
      const data: KanbanData = {};
      
      LEAD_STAGES.forEach((stage) => {
        data[stage.key] = [];
      });
      
      response.data.data.forEach((item: { stage: string; leads: Lead[] }) => {
        data[item.stage] = item.leads || [];
      });
      
      setKanbanData(data);
    } catch (error) {
      console.error('Error fetching kanban data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragEnd = async (result: DropResult) => {
    // Check permission to update
    if (!hasPermission('leads', 'update')) {
      setPermissionDenied({ isOpen: true, action: 'update', resource: 'leads' });
      return;
    }

    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) {
      return;
    }

    const sourceStage = source.droppableId;
    const destStage = destination.droppableId;

    // Optimistic update
    const newKanbanData = { ...kanbanData };
    const [movedLead] = newKanbanData[sourceStage].splice(source.index, 1);
    movedLead.stage = destStage;
    newKanbanData[destStage].splice(destination.index, 0, movedLead);
    setKanbanData(newKanbanData);

    // API call
    try {
      await leadsApi.updateStage(draggableId, destStage);
    } catch (error) {
      console.error('Error updating lead stage:', error);
      // Revert on error
      fetchKanbanData();
    }
  };

  const handleAddLead = async (data: CreateLeadData) => {
    // Check permission
    if (!hasPermission('leads', 'create')) {
      setPermissionDenied({ isOpen: true, action: 'create', resource: 'leads' });
      return { success: false, error: 'Tidak memiliki izin untuk membuat lead' };
    }

    try {
      const response = await leadsApi.create(data);
      
      // Check if response is successful
      if (response.data.success) {
        setShowAddModal(false);
        // Refresh kanban data in background without awaiting
        fetchKanbanData().catch(err => {
          console.error('Error refreshing kanban:', err);
        });
        return { success: true };
      } else {
        return { success: false, error: response.data.message || 'Failed to create lead' };
      }
    } catch (error: any) {
      console.error('Error creating lead:', error);
      
      // Handle different error types
      let errorMessage = 'Failed to create lead. Please try again.';
      
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout. Please check your connection and try again.';
      } else if (error.response) {
        errorMessage = error.response.data?.message || 'Server error occurred.';
      } else if (error.request) {
        errorMessage = 'No response from server. Please check your connection.';
      }
      
      return { success: false, error: errorMessage };
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Leads Management</h1>
          <p className="text-muted text-sm mt-1">Kanban pipeline with drag & drop</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search leads..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-sm hover:bg-gray-50 ${
              showFilters ? 'bg-primary text-white hover:bg-primary/90' : 'bg-white border-gray-200'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <button 
            onClick={() => setShowArchived(!showArchived)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-xl text-sm hover:bg-gray-50 ${
              showArchived ? 'bg-primary text-white hover:bg-primary/90' : 'bg-white border-gray-200'
            }`}
          >
            <Archive className="w-4 h-4" />
            {showArchived ? 'Active Leads' : 'Archive'}
          </button>
          {hasPermission('leads', 'create') && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All Priorities</option>
                {LEAD_PRIORITIES.map((priority) => (
                  <option key={priority.key} value={priority.key}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Assigned To</label>
              <select
                value={filters.picId}
                onChange={(e) => setFilters({ ...filters, picId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All Members</option>
                {assignableMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
              <select
                value={filters.source}
                onChange={(e) => setFilters({ ...filters, source: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All Sources</option>
                {LEAD_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ priority: '', source: '', picId: '' })}
                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kanban Board */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <p className="text-xs text-muted mb-4">
          Tip: Drag and drop cards to move leads between stages
        </p>

        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {LEAD_STAGES.map((stage) => (
              <div
                key={stage.key}
                className={`flex-shrink-0 w-72 ${stage.color} rounded-2xl p-3`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-sm">{stage.label}</h3>
                  <span className="text-xs text-muted bg-white px-2 py-1 rounded-full border border-gray-200">
                    {kanbanData[stage.key]?.length || 0}
                  </span>
                </div>

                <Droppable droppableId={stage.key}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`min-h-[400px] space-y-3 transition-colors ${
                        snapshot.isDraggingOver ? 'bg-primary/5 rounded-xl' : ''
                      }`}
                    >
                      {kanbanData[stage.key]
                        ?.filter(
                          (lead) =>
                            !searchQuery ||
                            lead.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            lead.companyName?.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((lead, index) => (
                          <Draggable key={lead.id} draggableId={lead.id} index={index}>
                            {(provided, snapshot) => (
                              <Link href={`/leads/${lead.id}`}>
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={`bg-white border border-gray-200 rounded-2xl p-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow ${
                                    snapshot.isDragging ? 'shadow-lg ring-2 ring-primary/20' : ''
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2 mb-2">
                                    <h4 className="font-medium text-sm line-clamp-2">
                                      {lead.title}
                                    </h4>
                                    <span
                                      className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${getPriorityColor(
                                        lead.priority
                                      )}`}
                                    >
                                      {lead.priority}
                                    </span>
                                  </div>

                                  <p className="text-lg font-bold text-primary mb-2">
                                    {formatCurrency(lead.value, lead.currency)}
                                  </p>

                                  <div className="space-y-1.5 text-xs text-muted">
                                    {lead.companyName && (
                                      <div className="flex items-center gap-1.5">
                                        <Building2 className="w-3.5 h-3.5" />
                                        <span className="truncate">{lead.companyName}</span>
                                      </div>
                                    )}
                                    {lead.contactPerson && (
                                      <div className="flex items-center gap-1.5">
                                        <User className="w-3.5 h-3.5" />
                                        <span className="truncate">{lead.contactPerson}</span>
                                      </div>
                                    )}
                                    {lead.dueDate && (
                                      <div className="flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>
                                          {new Date(lead.dueDate).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                          })}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {lead.labels && lead.labels.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {lead.labels.slice(0, 2).map((label) => (
                                        <span
                                          key={label}
                                          className="text-[10px] px-2 py-0.5 bg-accent/20 text-gray-700 rounded-full font-medium"
                                        >
                                          {label}
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  {lead.pic && (
                                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-100">
                                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white text-[10px] font-bold">
                                        {lead.pic.fullName
                                          .split(' ')
                                          .map((n) => n[0])
                                          .join('')
                                          .slice(0, 2)}
                                      </div>
                                      <span className="text-xs text-muted truncate">
                                        {lead.pic.fullName}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </Link>
                            )}
                          </Draggable>
                        ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>

      {/* Add Lead Modal */}
      {showAddModal && (
        <AddLeadModal 
          onClose={() => setShowAddModal(false)} 
          onSubmit={handleAddLead}
          assignableMembers={assignableMembers}
        />
      )}

      {/* Permission Denied Notification */}
      <PermissionDenied
        isOpen={permissionDenied.isOpen}
        onClose={() => setPermissionDenied({ isOpen: false, action: '', resource: '' })}
        action={permissionDenied.action}
        resource={permissionDenied.resource}
      />
    </div>
  );
}

function AddLeadModal({
  onClose,
  onSubmit,
  assignableMembers,
}: {
  onClose: () => void;
  onSubmit: (data: CreateLeadData) => Promise<{ success: boolean; error?: any }>;
  assignableMembers: { id: string; fullName: string }[];
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [formData, setFormData] = useState<CreateLeadData>({
    title: '',
    value: '' as unknown as number,
    currency: 'IDR',
    stage: 'NEED_IDENTIFIED',
    priority: 'MEDIUM',
    companyName: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    source: '',
    description: '',
    picId: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const result = await onSubmit(formData);
      if (!result.success) {
        setError(typeof result.error === 'string' ? result.error : 'Failed to create lead. Please try again.');
      }
      // If success, modal will be closed by parent component
    } catch (err) {
      console.error('Unexpected error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Add New Lead</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Deal title"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value *</label>
              <input
                type="number"
                value={formData.value === 0 ? '' : formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value === '' ? 0 : Number(e.target.value) })}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Enter value"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="IDR">IDR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stage</label>
              <select
                value={formData.stage}
                onChange={(e) => setFormData({ ...formData, stage: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {LEAD_STAGES.map((stage) => (
                  <option key={stage.key} value={stage.key}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {LEAD_PRIORITIES.map((priority) => (
                  <option key={priority.key} value={priority.key}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
            <input
              type="text"
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="PT Example"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
              <input
                type="email"
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="john@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
            <select
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select source</option>
              {LEAD_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
            <select
              value={formData.picId}
              onChange={(e) => setFormData({ ...formData, picId: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Unassigned (will be assigned to you)</option>
              {assignableMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="Additional details..."
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
