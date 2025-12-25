'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { leadsApi, activitiesApi } from '@/lib/api';
import { LEAD_STAGES, LEAD_PRIORITIES } from '@/lib/constants';
import { formatCurrency, formatDate, getStageColor, getPriorityColor } from '@/lib/utils';
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Calendar,
  Edit,
  Trash2,
  Plus,
  MessageSquare,
  Video,
  PhoneCall,
  Send,
  Clock,
  Loader2,
  X,
} from 'lucide-react';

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
  contactEmail?: string;
  contactPhone?: string;
  source?: string;
  dueDate?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  pic?: {
    id: string;
    fullName: string;
    email: string;
  };
  stageHistory?: {
    id: string;
    fromStage?: string;
    toStage: string;
    createdAt: string;
    changedBy?: { fullName: string };
  }[];
}

interface Activity {
  id: string;
  type: 'note' | 'meeting' | 'call' | 'email';
  content?: string;
  title?: string;
  subject?: string;
  startTime?: string;
  endTime?: string;
  duration?: number;
  direction?: string;
  status?: string;
  createdAt: string;
  user?: { fullName: string };
}

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'notes' | 'meetings' | 'calls' | 'emails'>('timeline');
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchLeadData();
  }, [id]);

  const fetchLeadData = async () => {
    try {
      const [leadRes, timelineRes] = await Promise.all([
        leadsApi.getById(id),
        activitiesApi.getTimeline(id),
      ]);
      setLead(leadRes.data.data);
      // Timeline API returns { timeline: [...] } not array directly
      const timelineData = timelineRes.data.data?.timeline || timelineRes.data.data || [];
      setActivities(Array.isArray(timelineData) ? timelineData : []);
    } catch (error) {
      console.error('Error fetching lead:', error);
      setActivities([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.createNote(id, newNote);
      setNewNote('');
      setShowAddNote(false);
      fetchLeadData();
    } catch (error) {
      console.error('Error adding note:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStageChange = async (newStage: string) => {
    try {
      await leadsApi.updateStage(id, newStage);
      fetchLeadData();
    } catch (error) {
      console.error('Error updating stage:', error);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      await leadsApi.delete(id);
      router.push('/leads');
    } catch (error) {
      console.error('Error deleting lead:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <p className="text-muted">Lead not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/leads')}
            className="p-2 hover:bg-gray-100 rounded-xl"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">{lead.title}</h1>
            <p className="text-muted text-sm mt-1">
              Created {formatDate(lead.createdAt, 'relative')} • Last updated{' '}
              {formatDate(lead.updatedAt, 'relative')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50">
            <Edit className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-xl text-sm hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="col-span-2 space-y-6">
          {/* Value & Stage Card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-sm text-muted mb-1">Deal Value</p>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(lead.value, lead.currency)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted mb-1">Priority</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(
                    lead.priority
                  )}`}
                >
                  {lead.priority}
                </span>
              </div>
            </div>

            <div>
              <p className="text-sm text-muted mb-3">Stage</p>
              <div className="flex gap-2 flex-wrap">
                {LEAD_STAGES.map((stage) => (
                  <button
                    key={stage.key}
                    onClick={() => handleStageChange(stage.key)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                      lead.stage === stage.key
                        ? getStageColor(stage.key)
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    {stage.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Activities */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div className="flex gap-1">
                {[
                  { key: 'timeline', label: 'Timeline', icon: Clock },
                  { key: 'notes', label: 'Notes', icon: MessageSquare },
                  { key: 'meetings', label: 'Meetings', icon: Video },
                  { key: 'calls', label: 'Calls', icon: PhoneCall },
                  { key: 'emails', label: 'Emails', icon: Send },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      activeTab === tab.key
                        ? 'bg-primary/10 text-primary'
                        : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowAddNote(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" />
                Add Note
              </button>
            </div>

            <div className="p-4">
              {activities.length === 0 ? (
                <p className="text-center text-muted py-8">No activities yet</p>
              ) : (
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex gap-3 p-3 border border-gray-100 rounded-xl"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          activity.type === 'note'
                            ? 'bg-blue-50 text-blue-600'
                            : activity.type === 'meeting'
                            ? 'bg-purple-50 text-purple-600'
                            : activity.type === 'call'
                            ? 'bg-green-50 text-green-600'
                            : 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        {activity.type === 'note' && <MessageSquare className="w-5 h-5" />}
                        {activity.type === 'meeting' && <Video className="w-5 h-5" />}
                        {activity.type === 'call' && <PhoneCall className="w-5 h-5" />}
                        {activity.type === 'email' && <Send className="w-5 h-5" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium text-sm">
                            {activity.title || activity.subject || 'Note'}
                          </p>
                          <p className="text-xs text-muted">
                            {formatDate(activity.createdAt, 'relative')}
                          </p>
                        </div>
                        {activity.content && (
                          <p className="text-sm text-gray-600">{activity.content}</p>
                        )}
                        {activity.user && (
                          <p className="text-xs text-muted mt-2">by {activity.user.fullName}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Contact Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Contact Information</h3>
            <div className="space-y-3">
              {lead.companyName && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">Company</p>
                    <p className="text-sm font-medium">{lead.companyName}</p>
                  </div>
                </div>
              )}
              {lead.contactPerson && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <User className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">Contact Person</p>
                    <p className="text-sm font-medium">{lead.contactPerson}</p>
                  </div>
                </div>
              )}
              {lead.contactEmail && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <Mail className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">Email</p>
                    <a
                      href={`mailto:${lead.contactEmail}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {lead.contactEmail}
                    </a>
                  </div>
                </div>
              )}
              {lead.contactPhone && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <Phone className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">Phone</p>
                    <a
                      href={`tel:${lead.contactPhone}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {lead.contactPhone}
                    </a>
                  </div>
                </div>
              )}
              {lead.dueDate && (
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted">Due Date</p>
                    <p className="text-sm font-medium">{formatDate(lead.dueDate)}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Source</span>
                <span className="font-medium">{lead.source || '-'}</span>
              </div>
              {lead.labels && lead.labels.length > 0 && (
                <div>
                  <p className="text-muted mb-2">Labels</p>
                  <div className="flex flex-wrap gap-1">
                    {lead.labels.map((label) => (
                      <span
                        key={label}
                        className="px-2 py-1 bg-accent/20 text-gray-700 rounded-full text-xs font-medium"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {lead.description && (
                <div>
                  <p className="text-muted mb-2">Description</p>
                  <p className="text-gray-600">{lead.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Assigned To */}
          {lead.pic && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="font-semibold mb-4">Assigned To</h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white font-bold text-sm">
                  {lead.pic.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <p className="font-medium text-sm">{lead.pic.fullName}</p>
                  <p className="text-xs text-muted">{lead.pic.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* Stage History */}
          {lead.stageHistory && lead.stageHistory.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="font-semibold mb-4">Stage History</h3>
              <div className="space-y-3">
                {lead.stageHistory.map((history) => (
                  <div key={history.id} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                    <div>
                      <p className="text-sm">
                        {history.fromStage ? (
                          <>
                            <span className="text-muted">{history.fromStage}</span>
                            <span className="mx-2">→</span>
                          </>
                        ) : null}
                        <span className="font-medium">{history.toStage}</span>
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(history.createdAt, 'relative')}
                        {history.changedBy && ` by ${history.changedBy.fullName}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Note Modal */}
      {showAddNote && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Add Note</h3>
              <button onClick={() => setShowAddNote(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="Write your note..."
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowAddNote(false)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAddNote}
                disabled={isSubmitting || !newNote.trim()}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Add Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
