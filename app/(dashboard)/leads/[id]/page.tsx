'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { leadsApi, activitiesApi, teamApi } from '@/lib/api';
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
  Archive,
  Plus,
  MessageSquare,
  Video,
  PhoneCall,
  Send,
  Clock,
  Loader2,
  X,
  Link,
  Users,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import ConfirmModal from '@/components/ConfirmModal';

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
  isArchived?: boolean;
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
  activityType?: string;
  type?: string;
  content?: string;
  title?: string;
  subject?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  scheduledAt?: string;
  duration?: number;
  direction?: string;
  status?: string;
  result?: string;
  notes?: string;
  attendees?: string[];
  meetingLink?: string;
  location?: string;
  createdAt: string;
  user?: { fullName: string };
}

type ModalType = 'note' | 'meeting' | 'call' | 'email' | 'edit' | 'view' | null;

interface SelectedActivity {
  id: string;
  type: string;
  data: Activity;
}

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'notes' | 'meetings' | 'calls' | 'emails'>('timeline');
  const [showModal, setShowModal] = useState<ModalType>(null);
  const [filterType, setFilterType] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<SelectedActivity | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [assignableMembers, setAssignableMembers] = useState<{ id: string; fullName: string }[]>([]);
  
  // Confirm modal states
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: 'danger' | 'warning' | 'info';
    confirmText: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', variant: 'danger', confirmText: 'Confirm', onConfirm: () => {} });

  // Edit lead form state
  const [editForm, setEditForm] = useState({
    title: '',
    value: '' as unknown as number,
    currency: 'USD',
    stage: '',
    priority: 'MEDIUM',
    labels: [] as string[],
    companyName: '',
    contactPerson: '',
    contactEmail: '',
    contactPhone: '',
    source: '',
    dueDate: '',
    description: '',
    labelInput: '',
    picId: '',
  });

  // Form states
  const [noteContent, setNoteContent] = useState('');
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    location: '',
    meetingLink: '',
    attendees: '',
  });
  const [callForm, setCallForm] = useState({
    direction: 'OUTBOUND' as 'INBOUND' | 'OUTBOUND',
    scheduledAt: '',
    duration: 15,
  });
  const [emailForm, setEmailForm] = useState({
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    body: '',
    scheduledAt: '',
  });

  useEffect(() => {
    fetchLeadData();
    fetchAssignableMembers();
  }, [id, filterType]);

  const fetchAssignableMembers = async () => {
    try {
      const response = await teamApi.getAssignable();
      setAssignableMembers(response.data.data || []);
    } catch (error) {
      console.error('Error fetching assignable members:', error);
      setAssignableMembers([]);
    }
  };

  const fetchLeadData = async () => {
    try {
      const params: Record<string, string | undefined> = {};
      if (filterType) params.type = filterType;
      
      const [leadRes, timelineRes] = await Promise.all([
        leadsApi.getById(id),
        activitiesApi.getTimeline(id, params),
      ]);
      setLead(leadRes.data.data);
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
    if (!noteContent.trim()) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.createNote(id, noteContent);
      setNoteContent('');
      setShowModal(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error adding note:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateMeeting = async () => {
    if (!meetingForm.title || !meetingForm.startTime || !meetingForm.endTime) return;
    setIsSubmitting(true);
    try {
      const attendeesArray = meetingForm.attendees
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a);
      await activitiesApi.createMeeting(id, {
        title: meetingForm.title,
        description: meetingForm.description,
        startTime: meetingForm.startTime,
        endTime: meetingForm.endTime,
        location: meetingForm.location,
        meetingLink: meetingForm.meetingLink,
        attendees: attendeesArray,
      });
      setMeetingForm({ title: '', description: '', startTime: '', endTime: '', location: '', meetingLink: '', attendees: '' });
      setShowModal(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error creating meeting:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateCall = async () => {
    if (!callForm.direction || !callForm.scheduledAt) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.createCall(id, {
        direction: callForm.direction,
        scheduledAt: callForm.scheduledAt,
        duration: callForm.duration,
      });
      setCallForm({ direction: 'OUTBOUND', scheduledAt: '', duration: 15 });
      setShowModal(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error creating call:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteCall = async (callId: string, activity: Activity) => {
    try {
      const result = window.prompt('Call result:');
      const notes = window.prompt('Call notes:');
      await activitiesApi.completeCall(callId, result || undefined, notes || undefined);
      fetchLeadData();
    } catch (error) {
      console.error('Error completing call:', error);
    }
  };

  const handleMissCall = (callId: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Mark Call as Missed',
      message: 'Are you sure you want to mark this call as missed?',
      variant: 'warning',
      confirmText: 'Mark as Missed',
      onConfirm: async () => {
        try {
          await activitiesApi.missCall(callId);
          fetchLeadData();
        } catch (error) {
          console.error('Error missing call:', error);
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
    });
  };

  // View activity details
  const handleViewActivity = (activity: Activity) => {
    const type = (activity.activityType || activity.type || '').toLowerCase();
    setSelectedActivity({ id: activity.id, type, data: activity });
    setShowModal('view');
    setIsEditing(false);
  };

  // Edit handlers
  const handleEditNote = async () => {
    if (!selectedActivity?.data.content?.trim()) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.updateNote(selectedActivity.id, selectedActivity.data.content);
      setShowModal(null);
      setSelectedActivity(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error updating note:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMeeting = async () => {
    const data = selectedActivity?.data;
    if (!data?.title || !data.startTime || !data.endTime) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.updateMeeting(selectedActivity!.id, {
        title: data.title,
        description: data.description,
        startTime: data.startTime,
        endTime: data.endTime,
        location: data.location,
        meetingLink: data.meetingLink,
      });
      setShowModal(null);
      setSelectedActivity(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error updating meeting:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCall = async () => {
    const data = selectedActivity?.data;
    if (!data?.scheduledAt) return;
    setIsSubmitting(true);
    try {
      await activitiesApi.updateCall(selectedActivity!.id, {
        direction: data.direction as 'INBOUND' | 'OUTBOUND',
        scheduledAt: data.scheduledAt,
        duration: data.duration,
      });
      setShowModal(null);
      setSelectedActivity(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error updating call:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteActivity = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Activity',
      message: 'Are you sure you want to delete this activity? This action cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete',
      onConfirm: async () => {
        try {
          const type = selectedActivity?.type;
          if (type === 'note') await activitiesApi.deleteNote(selectedActivity!.id);
          else if (type === 'meeting') await activitiesApi.deleteMeeting(selectedActivity!.id);
          else if (type === 'call') await activitiesApi.deleteCall(selectedActivity!.id);
          else if (type === 'email') await activitiesApi.deleteEmail(selectedActivity!.id);
          setShowModal(null);
          setSelectedActivity(null);
          fetchLeadData();
        } catch (error) {
          console.error('Error deleting activity:', error);
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleSendEmail = async () => {
    if (!emailForm.to || !emailForm.subject || !emailForm.body) return;
    setIsSubmitting(true);
    try {
      const toArray = emailForm.to.split(',').map((e) => e.trim()).filter((e) => e);
      const ccArray = emailForm.cc ? emailForm.cc.split(',').map((e) => e.trim()).filter((e) => e) : [];
      const bccArray = emailForm.bcc ? emailForm.bcc.split(',').map((e) => e.trim()).filter((e) => e) : [];
      await activitiesApi.createEmail(id, {
        to: toArray,
        cc: ccArray,
        bcc: bccArray,
        subject: emailForm.subject,
        body: emailForm.body,
        scheduledAt: emailForm.scheduledAt || undefined,
      });
      setEmailForm({ to: '', cc: '', bcc: '', subject: '', body: '', scheduledAt: '' });
      setShowModal(null);
      fetchLeadData();
    } catch (error) {
      console.error('Error sending email:', error);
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

  const handleDelete = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Lead',
      message: 'Are you sure you want to delete this lead? All associated activities, notes, and invoices will also be deleted. This action cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete Lead',
      onConfirm: async () => {
        try {
          await leadsApi.delete(id);
          router.push('/leads');
        } catch (error) {
          console.error('Error deleting lead:', error);
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleArchive = () => {
    const action = lead?.isArchived ? 'unarchive' : 'archive';
    const message = lead?.isArchived 
      ? 'This will restore the lead to your active leads list.'
      : 'This will move the lead to your archived leads. You can restore it later.';
    
    setConfirmModal({
      isOpen: true,
      title: lead?.isArchived ? 'Unarchive Lead' : 'Archive Lead',
      message,
      variant: 'warning',
      confirmText: lead?.isArchived ? 'Unarchive' : 'Archive',
      onConfirm: async () => {
        try {
          await leadsApi.bulkAction(action, [id]);
          router.push('/leads');
        } catch (error) {
          console.error(`Error ${action} lead:`, error);
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleEditClick = () => {
    if (lead) {
      setEditForm({
        title: lead.title || '',
        value: lead.value || 0,
        currency: lead.currency || 'USD',
        stage: lead.stage || '',
        priority: lead.priority || 'MEDIUM',
        labels: lead.labels || [],
        companyName: lead.companyName || '',
        contactPerson: lead.contactPerson || '',
        contactEmail: lead.contactEmail || '',
        contactPhone: lead.contactPhone || '',
        source: lead.source || '',
        dueDate: lead.dueDate ? lead.dueDate.split('T')[0] : '',
        description: lead.description || '',
        labelInput: '',
        picId: lead.pic?.id || '',
      });
      setShowEditModal(true);
    }
  };

  const handleSaveLead = async () => {
    if (!editForm.title) return;
    setIsSubmitting(true);
    try {
      await leadsApi.update(id, {
        title: editForm.title,
        value: editForm.value,
        currency: editForm.currency,
        stage: editForm.stage,
        priority: editForm.priority,
        labels: editForm.labels,
        companyName: editForm.companyName,
        contactPerson: editForm.contactPerson,
        contactEmail: editForm.contactEmail,
        contactPhone: editForm.contactPhone,
        source: editForm.source,
        dueDate: editForm.dueDate || undefined,
        description: editForm.description,
        picId: editForm.picId || undefined,
      });
      setShowEditModal(false);
      fetchLeadData();
    } catch (error) {
      console.error('Error updating lead:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddLabel = () => {
    const label = editForm.labelInput.trim();
    if (label && !editForm.labels.includes(label)) {
      setEditForm({ ...editForm, labels: [...editForm.labels, label], labelInput: '' });
    }
  };

  const handleRemoveLabel = (labelToRemove: string) => {
    setEditForm({ ...editForm, labels: editForm.labels.filter(l => l !== labelToRemove) });
  };

  const getActivityIcon = (type: string) => {
    const activityType = type?.toLowerCase();
    switch (activityType) {
      case 'note':
        return <MessageSquare className="w-5 h-5" />;
      case 'meeting':
        return <Video className="w-5 h-5" />;
      case 'call':
        return <PhoneCall className="w-5 h-5" />;
      case 'email':
        return <Send className="w-5 h-5" />;
      default:
        return <Clock className="w-5 h-5" />;
    }
  };

  const getActivityColor = (type: string) => {
    const activityType = type?.toLowerCase();
    switch (activityType) {
      case 'note':
        return 'bg-blue-50 text-blue-600';
      case 'meeting':
        return 'bg-purple-50 text-purple-600';
      case 'call':
        return 'bg-green-50 text-green-600';
      case 'email':
        return 'bg-amber-50 text-amber-600';
      default:
        return 'bg-gray-50 text-gray-600';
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
          <button
            onClick={handleEditClick}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
          >
            <Edit className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={handleArchive}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
          >
            <Archive className="w-4 h-4" />
            {lead.isArchived ? 'Unarchive' : 'Archive'}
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
              <div className="flex gap-1 items-center">
                {[
                  { key: 'timeline', label: 'Timeline', icon: Clock },
                  { key: 'notes', label: 'Notes', icon: MessageSquare },
                  { key: 'meetings', label: 'Meetings', icon: Video },
                  { key: 'calls', label: 'Calls', icon: PhoneCall },
                  { key: 'emails', label: 'Emails', icon: Send },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => {
                      setActiveTab(tab.key as typeof activeTab);
                      if (tab.key === 'timeline') {
                        setFilterType('');
                      } else if (tab.key === 'notes') {
                        setFilterType('NOTE');
                      } else if (tab.key === 'meetings') {
                        setFilterType('MEETING');
                      } else if (tab.key === 'calls') {
                        setFilterType('CALL');
                      } else if (tab.key === 'emails') {
                        setFilterType('EMAIL');
                      }
                    }}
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

              {/* Add Activity Dropdown */}
              <div className="relative group">
                <button className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90">
                  <Plus className="w-4 h-4" />
                  Add Activity
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button
                    onClick={() => setShowModal('note')}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left text-sm"
                  >
                    <MessageSquare className="w-4 h-4 text-blue-600" />
                    Add Note
                  </button>
                  <button
                    onClick={() => setShowModal('meeting')}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left text-sm"
                  >
                    <Video className="w-4 h-4 text-purple-600" />
                    Schedule Meeting
                  </button>
                  <button
                    onClick={() => setShowModal('call')}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left text-sm"
                  >
                    <PhoneCall className="w-4 h-4 text-green-600" />
                    Schedule Call
                  </button>
                  <button
                    onClick={() => setShowModal('email')}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left text-sm"
                  >
                    <Send className="w-4 h-4 text-amber-600" />
                    Send Email
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4">
              {activities.length === 0 ? (
                <p className="text-center text-muted py-8">No activities found</p>
              ) : (
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      onClick={() => handleViewActivity(activity)}
                      className="flex gap-3 p-3 border border-gray-100 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getActivityColor(
                          (activity.activityType || activity.type) || ''
                        )}`}
                      >
                        {getActivityIcon((activity.activityType || activity.type) || '')}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium text-sm">
                            {activity.title || activity.subject || 'Note'}
                          </p>
                          <p className="text-xs text-muted">
                            {formatDate(activity.createdAt || activity.startTime || activity.scheduledAt, 'relative')}
                          </p>
                        </div>
                        
                        {/* Meeting details */}
                        {(activity.activityType === 'MEETING' || activity.type === 'meeting') && (
                          <div className="text-sm text-gray-600 space-y-1">
                            {activity.startTime && (
                              <p className="flex items-center gap-2">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDate(activity.startTime)}
                              </p>
                            )}
                            {activity.duration && (
                              <p className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5" />
                                {activity.duration} minutes
                              </p>
                            )}
                            {activity.attendees && activity.attendees.length > 0 && (
                              <p className="flex items-center gap-2">
                                <Users className="w-3.5 h-3.5" />
                                {activity.attendees.length} attendees
                              </p>
                            )}
                            {activity.meetingLink && (
                              <a href={activity.meetingLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline">
                                <Link className="w-3.5 h-3.5" />
                                Join Meeting
                              </a>
                            )}
                          </div>
                        )}
                        
                        {/* Call details */}
                        {(activity.activityType === 'CALL' || activity.type === 'call') && (
                          <div className="text-sm text-gray-600 space-y-1">
                            <p className="flex items-center gap-2">
                              <PhoneCall className="w-3.5 h-3.5" />
                              {activity.direction} call
                            </p>
                            {activity.scheduledAt && (
                              <p className="flex items-center gap-2">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatDate(activity.scheduledAt)}
                              </p>
                            )}
                            {activity.status && (
                              <p className={`flex items-center gap-2 ${
                                activity.status === 'COMPLETED' ? 'text-green-600' :
                                activity.status === 'MISSED' ? 'text-red-600' : 'text-gray-500'
                              }`}>
                                {activity.status === 'COMPLETED' && <CheckCircle className="w-3.5 h-3.5" />}
                                {activity.status === 'MISSED' && <XCircle className="w-3.5 h-3.5" />}
                                {activity.status === 'SCHEDULED' && <Clock className="w-3.5 h-3.5" />}
                                {activity.status}
                              </p>
                            )}
                            {activity.status === 'SCHEDULED' && (
                              <div className="flex gap-2 mt-2">
                                <button
                                  onClick={() => handleCompleteCall(activity.id, activity)}
                                  className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-lg text-xs hover:bg-green-200"
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  Complete
                                </button>
                                <button
                                  onClick={() => handleMissCall(activity.id)}
                                  className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-lg text-xs hover:bg-red-200"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Missed
                                </button>
                              </div>
                            )}
                            {activity.result && (
                              <p className="text-xs mt-1"><span className="font-medium">Result:</span> {activity.result}</p>
                            )}
                          </div>
                        )}
                        
                        {/* Email details */}
                        {(activity.activityType === 'EMAIL' || activity.type === 'email') && (
                          <div className="text-sm text-gray-600 space-y-1">
                            {activity.description && (
                              <p className="line-clamp-2">{activity.description}</p>
                            )}
                            {activity.scheduledAt && (
                              <p className="flex items-center gap-2 text-amber-600">
                                <Clock className="w-3.5 h-3.5" />
                                Scheduled for {formatDate(activity.scheduledAt)}
                              </p>
                            )}
                          </div>
                        )}
                        
                        {/* Note content */}
                        {(activity.activityType === 'NOTE' || activity.type === 'note') && activity.content && (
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
      {showModal === 'note' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Add Note</h3>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="Write your note..."
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowModal(null)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAddNote}
                disabled={isSubmitting || !noteContent.trim()}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Add Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Meeting Modal */}
      {showModal === 'meeting' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Schedule Meeting</h3>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input
                  type="text"
                  value={meetingForm.title}
                  onChange={(e) => setMeetingForm({ ...meetingForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Meeting title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={meetingForm.description}
                  onChange={(e) => setMeetingForm({ ...meetingForm, description: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Meeting description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Time *</label>
                  <input
                    type="datetime-local"
                    value={meetingForm.startTime}
                    onChange={(e) => setMeetingForm({ ...meetingForm, startTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Time *</label>
                  <input
                    type="datetime-local"
                    value={meetingForm.endTime}
                    onChange={(e) => setMeetingForm({ ...meetingForm, endTime: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Location</label>
                <input
                  type="text"
                  value={meetingForm.location}
                  onChange={(e) => setMeetingForm({ ...meetingForm, location: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Physical location"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Meeting Link</label>
                <input
                  type="url"
                  value={meetingForm.meetingLink}
                  onChange={(e) => setMeetingForm({ ...meetingForm, meetingLink: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Attendees (comma separated emails)</label>
                <input
                  type="text"
                  value={meetingForm.attendees}
                  onChange={(e) => setMeetingForm({ ...meetingForm, attendees: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="email1@example.com, email2@example.com"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(null)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateMeeting}
                disabled={isSubmitting || !meetingForm.title || !meetingForm.startTime || !meetingForm.endTime}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Schedule Meeting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Call Modal */}
      {showModal === 'call' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Schedule Call</h3>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Direction *</label>
                <select
                  value={callForm.direction}
                  onChange={(e) => setCallForm({ ...callForm, direction: e.target.value as 'INBOUND' | 'OUTBOUND' })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="OUTBOUND">Outbound</option>
                  <option value="INBOUND">Inbound</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Scheduled Time *</label>
                <input
                  type="datetime-local"
                  value={callForm.scheduledAt}
                  onChange={(e) => setCallForm({ ...callForm, scheduledAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  value={callForm.duration}
                  onChange={(e) => setCallForm({ ...callForm, duration: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  min="5"
                  step="5"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(null)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCall}
                disabled={isSubmitting || !callForm.scheduledAt}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Schedule Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Email Modal */}
      {showModal === 'email' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Send Email</h3>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">To *</label>
                <input
                  type="text"
                  value={emailForm.to}
                  onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="email@example.com (comma separated for multiple)"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">CC</label>
                  <input
                    type="text"
                    value={emailForm.cc}
                    onChange={(e) => setEmailForm({ ...emailForm, cc: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="CC emails"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">BCC</label>
                  <input
                    type="text"
                    value={emailForm.bcc}
                    onChange={(e) => setEmailForm({ ...emailForm, bcc: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="BCC emails"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subject *</label>
                <input
                  type="text"
                  value={emailForm.subject}
                  onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Email subject"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Body *</label>
                <textarea
                  value={emailForm.body}
                  onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Email content..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Schedule (optional)</label>
                <input
                  type="datetime-local"
                  value={emailForm.scheduledAt}
                  onChange={(e) => setEmailForm({ ...emailForm, scheduledAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <p className="text-xs text-muted mt-1">Leave empty to send immediately</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(null)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSendEmail}
                disabled={isSubmitting || !emailForm.to || !emailForm.subject || !emailForm.body}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {emailForm.scheduledAt ? 'Schedule Email' : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Lead Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Edit Lead</h3>
              <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title *</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Lead title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Value</label>
                  <input
                    type="number"
                    value={editForm.value === 0 ? '' : editForm.value}
                    onChange={(e) => setEditForm({ ...editForm, value: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Enter value"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Currency</label>
                  <select
                    value={editForm.currency}
                    onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="IDR">IDR</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select
                    value={editForm.priority}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {LEAD_PRIORITIES.map((priority) => (
                      <option key={priority.key} value={priority.key}>{priority.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stage</label>
                <select
                  value={editForm.stage}
                  onChange={(e) => setEditForm({ ...editForm, stage: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Select Stage</option>
                  {LEAD_STAGES.map((stage) => (
                    <option key={stage.key} value={stage.key}>{stage.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Source</label>
                <input
                  type="text"
                  value={editForm.source}
                  onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="e.g., Website, Referral, Cold Call"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Assign To</label>
                <select
                  value={editForm.picId}
                  onChange={(e) => setEditForm({ ...editForm, picId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Unassigned</option>
                  {assignableMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Company Name</label>
                  <input
                    type="text"
                    value={editForm.companyName}
                    onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={editForm.contactPerson}
                    onChange={(e) => setEditForm({ ...editForm, contactPerson: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Contact person name"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={editForm.contactEmail}
                    onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editForm.contactPhone}
                    onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="+1 234 567 8900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Labels</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {editForm.labels.map((label) => (
                    <span
                      key={label}
                      className="px-2 py-1 bg-accent/20 text-gray-700 rounded-full text-xs font-medium flex items-center gap-1"
                    >
                      {label}
                      <button
                        onClick={() => handleRemoveLabel(label)}
                        className="hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editForm.labelInput}
                    onChange={(e) => setEditForm({ ...editForm, labelInput: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddLabel())}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Add a label"
                  />
                  <button
                    onClick={handleAddLabel}
                    className="px-4 py-2 bg-gray-100 rounded-xl text-sm hover:bg-gray-200"
                  >
                    Add
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="Lead description..."
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveLead}
                disabled={isSubmitting || !editForm.title}
                className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View/Edit Activity Modal */}
      {showModal === 'view' && selectedActivity && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {getActivityIcon(selectedActivity.type)}
                <h3 className="font-semibold capitalize">{selectedActivity.type} Details</h3>
              </div>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isEditing ? (
              // View Mode
              <div className="space-y-4">
                {/* Note View */}
                {selectedActivity.type === 'note' && (
                  <div>
                    <p className="text-sm text-muted mb-1">Content</p>
                    <p className="text-gray-700">{selectedActivity.data.content}</p>
                  </div>
                )}

                {/* Meeting View */}
                {selectedActivity.type === 'meeting' && (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted mb-1">Title</p>
                      <p className="font-medium">{selectedActivity.data.title}</p>
                    </div>
                    {selectedActivity.data.description && (
                      <div>
                        <p className="text-sm text-muted mb-1">Description</p>
                        <p className="text-gray-700">{selectedActivity.data.description}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted mb-1">Start Time</p>
                        <p className="text-gray-700">{formatDate(selectedActivity.data.startTime)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted mb-1">End Time</p>
                        <p className="text-gray-700">{formatDate(selectedActivity.data.endTime)}</p>
                      </div>
                    </div>
                    {selectedActivity.data.location && (
                      <div>
                        <p className="text-sm text-muted mb-1">Location</p>
                        <p className="text-gray-700">{selectedActivity.data.location}</p>
                      </div>
                    )}
                    {selectedActivity.data.meetingLink && (
                      <div>
                        <p className="text-sm text-muted mb-1">Meeting Link</p>
                        <a href={selectedActivity.data.meetingLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          {selectedActivity.data.meetingLink}
                        </a>
                      </div>
                    )}
                    {selectedActivity.data.attendees && selectedActivity.data.attendees.length > 0 && (
                      <div>
                        <p className="text-sm text-muted mb-1">Attendees</p>
                        <p className="text-gray-700">{selectedActivity.data.attendees.join(', ')}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Call View */}
                {selectedActivity.type === 'call' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted mb-1">Direction</p>
                        <p className="text-gray-700">{selectedActivity.data.direction}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted mb-1">Status</p>
                        <p className={`font-medium ${
                          selectedActivity.data.status === 'COMPLETED' ? 'text-green-600' :
                          selectedActivity.data.status === 'MISSED' ? 'text-red-600' : 'text-gray-700'
                        }`}>
                          {selectedActivity.data.status}
                        </p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted mb-1">Scheduled Time</p>
                      <p className="text-gray-700">{formatDate(selectedActivity.data.scheduledAt)}</p>
                    </div>
                    {selectedActivity.data.duration && (
                      <div>
                        <p className="text-sm text-muted mb-1">Duration</p>
                        <p className="text-gray-700">{selectedActivity.data.duration} minutes</p>
                      </div>
                    )}
                    {selectedActivity.data.result && (
                      <div>
                        <p className="text-sm text-muted mb-1">Result</p>
                        <p className="text-gray-700">{selectedActivity.data.result}</p>
                      </div>
                    )}
                    {selectedActivity.data.notes && (
                      <div>
                        <p className="text-sm text-muted mb-1">Notes</p>
                        <p className="text-gray-700">{selectedActivity.data.notes}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Email View */}
                {selectedActivity.type === 'email' && (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted mb-1">Subject</p>
                      <p className="font-medium">{selectedActivity.data.subject}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted mb-1">To</p>
                      <p className="text-gray-700">{(selectedActivity.data as any).to?.join(', ')}</p>
                    </div>
                    {(selectedActivity.data as any).cc?.length > 0 && (
                      <div>
                        <p className="text-sm text-muted mb-1">CC</p>
                        <p className="text-gray-700">{(selectedActivity.data as any).cc?.join(', ')}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-muted mb-1">Body</p>
                      <p className="text-gray-700 whitespace-pre-wrap">{(selectedActivity.data as any).body}</p>
                    </div>
                  </div>
                )}

                {/* Common info */}
                <div className="pt-4 border-t border-gray-100">
                  <p className="text-xs text-muted">
                    Created {formatDate(selectedActivity.data.createdAt, 'relative')}
                    {selectedActivity.data.user && ` by ${selectedActivity.data.user.fullName}`}
                  </p>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    onClick={handleDeleteActivity}
                    className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-sm hover:bg-red-50 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowModal(null)}
                      className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 flex items-center gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              // Edit Mode
              <div className="space-y-4">
                {/* Note Edit */}
                {selectedActivity.type === 'note' && (
                  <div>
                    <label className="block text-sm font-medium mb-1">Content</label>
                    <textarea
                      value={selectedActivity.data.content || ''}
                      onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, content: e.target.value } })}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                    />
                  </div>
                )}

                {/* Meeting Edit */}
                {selectedActivity.type === 'meeting' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Title</label>
                      <input
                        type="text"
                        value={selectedActivity.data.title || ''}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, title: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Description</label>
                      <textarea
                        value={selectedActivity.data.description || ''}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, description: e.target.value } })}
                        rows={2}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Start Time</label>
                        <input
                          type="datetime-local"
                          value={selectedActivity.data.startTime ? selectedActivity.data.startTime.slice(0, 16) : ''}
                          onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, startTime: e.target.value } })}
                          className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">End Time</label>
                        <input
                          type="datetime-local"
                          value={selectedActivity.data.endTime ? selectedActivity.data.endTime.slice(0, 16) : ''}
                          onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, endTime: e.target.value } })}
                          className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Location</label>
                      <input
                        type="text"
                        value={selectedActivity.data.location || ''}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, location: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Meeting Link</label>
                      <input
                        type="url"
                        value={selectedActivity.data.meetingLink || ''}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, meetingLink: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                )}

                {/* Call Edit */}
                {selectedActivity.type === 'call' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Direction</label>
                      <select
                        value={selectedActivity.data.direction || 'OUTBOUND'}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, direction: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="OUTBOUND">Outbound</option>
                        <option value="INBOUND">Inbound</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Scheduled Time</label>
                      <input
                        type="datetime-local"
                        value={selectedActivity.data.scheduledAt ? selectedActivity.data.scheduledAt.slice(0, 16) : ''}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, scheduledAt: e.target.value } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Duration (minutes)</label>
                      <input
                        type="number"
                        value={selectedActivity.data.duration || 15}
                        onChange={(e) => setSelectedActivity({ ...selectedActivity, data: { ...selectedActivity.data, duration: parseInt(e.target.value) } })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                        min="5"
                        step="5"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 border border-gray-200 rounded-xl text-sm hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (selectedActivity.type === 'note') handleEditNote();
                      else if (selectedActivity.type === 'meeting') handleEditMeeting();
                      else if (selectedActivity.type === 'call') handleEditCall();
                    }}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmText={confirmModal.confirmText}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
