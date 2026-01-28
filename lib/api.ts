import axios from 'axios';
import Cookies from 'js-cookie';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Store current team ID in memory for API requests
let currentTeamId: string | null = null;

export const setApiTeamContext = (teamId: string | null) => {
  currentTeamId = teamId;
};

export const getApiTeamContext = (): string | null => {
  return currentTeamId;
};

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
  withCredentials: true, // Required for CORS with credentials
});

// Request interceptor to add auth token and team context
api.interceptors.request.use(
  (config) => {
    // Check for superadmin token first
    const superadminToken = Cookies.get('superadminAccessToken');
    if (superadminToken) {
      config.headers.Authorization = `Bearer ${superadminToken}`;
      return config;
    }
    
    // Regular user token
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add team context header from memory
    if (currentTeamId) {
      config.headers['X-Team-Id'] = currentTeamId;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Helper function to get cookie options
type CookieOptions = {
  domain?: string;
  sameSite: 'lax' | 'strict' | 'none' | undefined;
  secure: boolean;
};

const getCookieOptions = (): CookieOptions => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    const parts = hostname.split('.');
    if (parts.length > 2) {
      return {
        domain: parts.slice(-2).join('.'),
        sameSite: 'lax',
        secure: window.location.protocol === 'https:'
      };
    }
  }
  return { sameSite: 'lax', secure: true };
};

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const refreshToken = Cookies.get('refreshToken');
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_URL}/auth/refresh-token`, {
            refreshToken,
          });
          
          const { accessToken } = response.data.data;
          const cookieOptions = getCookieOptions();
          Cookies.set('accessToken', accessToken, { expires: 1, ...cookieOptions });
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, logout user
          Cookies.remove('accessToken');
          Cookies.remove('refreshToken');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authApi = {
  signIn: (email: string, password: string) =>
    api.post('/auth/signin', { email, password }),
  
  signUp: (data: { email: string; password: string; fullName: string }) =>
    api.post('/auth/signup', data),
  
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),
  
  logout: () => api.post('/auth/logout'),

  // Google OAuth
  getGoogleAuthUrl: (type: 'login' | 'link' = 'login') =>
    api.get('/google/auth-url', { params: { type } }),
};

// Dashboard API
export const dashboardApi = {
  getAnalytics: (period?: string, year?: number, month?: number) =>
    api.get('/dashboard/analytics', { params: { period, year, month } }),
  
  getLeadsByMonth: (year?: number, month?: number) =>
    api.get('/dashboard/leads-by-month', { params: { year, month } }),
  
  getRevenueByMonth: (year?: number, month?: number) =>
    api.get('/dashboard/revenue-by-month', { params: { year, month } }),
  
  getLeadSources: (year?: number, month?: number) => 
    api.get('/dashboard/lead-sources', { params: { year, month } }),
  
  getPipelineOverview: (year?: number, month?: number) => 
    api.get('/dashboard/pipeline-overview', { params: { year, month } }),
  
  getRecentDeals: (year?: number, month?: number) => 
    api.get('/dashboard/recent-deals', { params: { year, month } }),
  
  getUpcomingActivities: () => api.get('/dashboard/upcoming-activities'),
};

// Leads API
export const leadsApi = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    stage?: string;
    search?: string;
    picId?: string;
    isArchived?: string;
  }) => api.get('/leads', { params }),
  
  getKanban: (params?: {
    picId?: string;
    source?: string;
    priority?: string;
    label?: string;
    search?: string;
    isArchived?: string;
    startDate?: string;
    endDate?: string;
  }) => api.get('/leads/kanban', { params }),
  
  getById: (id: string) => api.get(`/leads/${id}`),
  
  create: (data: CreateLeadData) => api.post('/leads', data),
  
  update: (id: string, data: Partial<CreateLeadData>) =>
    api.put(`/leads/${id}`, data),
  
  updateStage: (id: string, stage: string) =>
    api.patch(`/leads/${id}/stage`, { stage }),
  
  delete: (id: string) => api.delete(`/leads/${id}`),
  
  bulkAction: (action: string, ids: string[]) => 
    api.post('/leads/bulk', { action, ids }),
};

// Activities API
export const activitiesApi = {
  getTimeline: (leadId: string, params?: { type?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) => 
    api.get(`/activities/${leadId}/timeline`, { params }),
  
  // Notes
  createNote: (leadId: string, content: string) =>
    api.post(`/activities/${leadId}/notes`, { content }),
  
  updateNote: (noteId: string, content: string) =>
    api.put(`/activities/notes/${noteId}`, { content }),
  
  deleteNote: (noteId: string) => api.delete(`/activities/notes/${noteId}`),
  
  // Meetings
  getMeeting: (meetingId: string) =>
    api.get(`/activities/meetings/${meetingId}`),
  
  createMeeting: (leadId: string, data: CreateMeetingData) =>
    api.post(`/activities/${leadId}/meetings`, data),
  
  updateMeeting: (meetingId: string, data: Partial<CreateMeetingData>) =>
    api.put(`/activities/meetings/${meetingId}`, data),
  
  deleteMeeting: (meetingId: string) =>
    api.delete(`/activities/meetings/${meetingId}`),
  
  // Calls
  getCall: (callId: string) =>
    api.get(`/activities/calls/${callId}`),
  
  createCall: (leadId: string, data: CreateCallData) =>
    api.post(`/activities/${leadId}/calls`, data),
  
  updateCall: (callId: string, data: Partial<CreateCallData>) =>
    api.put(`/activities/calls/${callId}`, data),
  
  completeCall: (callId: string, result?: string, notes?: string) =>
    api.put(`/activities/calls/${callId}/complete`, { result, notes }),
  
  missCall: (callId: string) =>
    api.put(`/activities/calls/${callId}/miss`),
  
  deleteCall: (callId: string) =>
    api.delete(`/activities/calls/${callId}`),
  
  // Emails
  getEmail: (emailId: string) =>
    api.get(`/activities/emails/${emailId}`),
  
  createEmail: (leadId: string, data: CreateEmailData) =>
    api.post(`/activities/${leadId}/emails`, data),
  
  sendEmail: (emailId: string) =>
    api.post(`/activities/emails/${emailId}/send`),
  
  deleteEmail: (emailId: string) =>
    api.delete(`/activities/emails/${emailId}`),
};

// Team API
export const teamApi = {
  getAll: (params?: { role?: string; status?: string; search?: string }) =>
    api.get('/team', { params }),
  
  getById: (id: string) => api.get(`/team/${id}`),
  
  getAssignable: () => api.get('/team/assignable'),
  
  create: (data: CreateTeamMemberData) => api.post('/team', data),
  
  update: (id: string, data: Partial<CreateTeamMemberData>) =>
    api.put(`/team/${id}`, data),
  
  delete: (id: string) => api.delete(`/team/${id}`),
  
  toggleStatus: (id: string, status: 'ACTIVE' | 'INACTIVE') => 
    api.patch(`/team/${id}/status`, { status }),
  
  getPerformance: (id: string, period?: string) =>
    api.get(`/team/${id}/performance`, { params: { period } }),
};

// Teams Management API (Multi-team feature)
export const teamsApi = {
  // Team CRUD
  getUserTeams: () => api.get('/teams'),
  
  createTeam: (data: { name: string; description?: string; logo?: string }) =>
    api.post('/teams', data),
  
  getTeam: (teamId: string) => api.get(`/teams/${teamId}`),
  
  updateTeam: (teamId: string, data: { name?: string; description?: string; logo?: string }) =>
    api.put(`/teams/${teamId}`, data),
  
  deleteTeam: (teamId: string) => api.delete(`/teams/${teamId}`),
  
  setDefaultTeam: (teamId: string) => api.post(`/teams/${teamId}/set-default`),
  
  // Team Roles
  getRoles: (teamId: string) => api.get(`/teams/${teamId}/roles`),
  
  createRole: (teamId: string, data: CreateTeamRoleData) =>
    api.post(`/teams/${teamId}/roles`, data),
  
  updateRole: (teamId: string, roleId: string, data: Partial<CreateTeamRoleData>) =>
    api.put(`/teams/${teamId}/roles/${roleId}`, data),
  
  deleteRole: (teamId: string, roleId: string) =>
    api.delete(`/teams/${teamId}/roles/${roleId}`),
  
  // Team Members
  getMembers: (teamId: string) => api.get(`/teams/${teamId}/members`),
  
  updateMemberRole: (teamId: string, memberId: string, roleId: string) =>
    api.put(`/teams/${teamId}/members/${memberId}`, { roleId }),
  
  removeMember: (teamId: string, memberId: string) =>
    api.delete(`/teams/${teamId}/members/${memberId}`),
  
  // Invitations
  inviteMember: (teamId: string, data: { email: string; roleId?: string }) =>
    api.post(`/teams/${teamId}/invitations`, data),
  
  getInvitations: (teamId: string) => api.get(`/teams/${teamId}/invitations`),
  
  cancelInvitation: (teamId: string, invitationId: string) =>
    api.delete(`/teams/${teamId}/invitations/${invitationId}`),
  
  acceptInvitation: (token: string) =>
    api.post(`/teams/invitations/${token}/accept`),
  
  // SMTP Configuration
  getSmtpConfig: (teamId: string) => api.get(`/teams/${teamId}/smtp`),
  
  updateSmtpConfig: (teamId: string, data: TeamSmtpConfigData) =>
    api.post(`/teams/${teamId}/smtp`, data),
  
  testSmtpConfig: (teamId: string) =>
    api.post(`/teams/${teamId}/smtp/test`),
};

// Invoices API
export const invoicesApi = {
  getAll: (params?: { status?: string; leadId?: string; startDate?: string; endDate?: string }) =>
    api.get('/invoices', { params }),
  
  getById: (id: string) => api.get(`/invoices/${id}`),
  
  create: (data: CreateInvoiceData) => {
    const { leadId, ...invoiceData } = data;
    return api.post(`/invoices/lead/${leadId}`, invoiceData);
  },
  
  update: (id: string, data: Partial<CreateInvoiceData>) =>
    api.put(`/invoices/${id}`, data),
  
  delete: (id: string) => api.delete(`/invoices/${id}`),
  
  updateStatus: (id: string, status: string) =>
    api.patch(`/invoices/${id}/status`, { status }),
};

// Profile API
export const profileApi = {
  get: () => api.get('/profile'),
  
  update: (data: UpdateProfileData) => api.put('/profile', data),
  
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/profile/password', { currentPassword, newPassword }),
  
  getNotificationPreferences: () => api.get('/profile/notification-preferences'),
  
  updateNotificationPreferences: (preferences: NotificationPreferences) =>
    api.put('/profile/notification-preferences', preferences),
};

// Notifications API
export const notificationsApi = {
  getAll: (params?: { unreadOnly?: string }) =>
    api.get('/notifications', { params }),
  
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  
  markAllAsRead: () => api.patch('/notifications/read-all'),
  
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

// Reports API
export const reportsApi = {
  getLeads: (params?: ReportParams) => api.get('/reports/leads', { params }),
  getDeals: (params?: ReportParams) => api.get('/reports/deals', { params }),
  getActivities: (params?: ReportParams) => api.get('/reports/activities', { params }),
  getInvoices: (params?: ReportParams) => api.get('/reports/invoices', { params }),
  exportLeadsCsv: (params?: ReportParams) =>
    api.get('/reports/export/leads/csv', { params, responseType: 'blob' }),
  exportLeadsPdf: (params?: ReportParams) =>
    api.get('/reports/export/leads/pdf', { params, responseType: 'blob' }),
};

// Search API
export const searchApi = {
  global: (query: string, limit?: number) =>
    api.get('/admin/search', { params: { q: query, limit } }),
};

// Subscription API
export const subscriptionApi = {
  // Plans
  getPlans: () => api.get('/subscriptions/plans'),
  
  getPlanById: (id: string) => api.get(`/subscriptions/plans/${id}`),
  
  // User Subscription
  getCurrentSubscription: () => api.get('/subscriptions/current'),
  
  getUsage: () => api.get('/subscriptions/usage'),
  
  createCheckout: (planId: string) => 
    api.post('/subscriptions/create-checkout', { planId }),
  
  cancelSubscription: () => api.post('/subscriptions/cancel'),
  
  reactivateSubscription: () => api.post('/subscriptions/reactivate'),
  
  // Billing
  getBillingHistory: () => api.get('/subscriptions/billing/history'),
  
  getInvoices: () => api.get('/subscriptions/invoices'),
  
  getInvoiceById: (id: string) => api.get(`/subscriptions/invoices/${id}`),
};

// Types
export interface CreateLeadData {
  title: string;
  value: number;
  currency?: string;
  stage?: string;
  priority?: string;
  labels?: string[];
  companyName?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  source?: string;
  dueDate?: string;
  description?: string;
  picId?: string;
}

export interface CreateMeetingData {
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  timezone?: string;
  location?: string;
  meetingLink?: string;
  attendees?: string[];
  reminderMinutes?: number;
}

export interface CreateCallData {
  direction: 'INBOUND' | 'OUTBOUND';
  scheduledAt: string;
  duration?: number;
  reminderMinutes?: number;
}

export interface CreateEmailData {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  scheduledAt?: string;
}

export interface CreateTeamMemberData {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface CreateInvoiceData {
  leadId: string;
  invoiceDate: string;
  dueDate: string;
  items: {
    itemName: string;
    quantity: number;
    unitPrice: number;
  }[];
  notes?: string;
  taxRate?: number;
}

export interface UpdateProfileData {
  fullName?: string;
  phone?: string;
  bio?: string;
  avatar?: string;
  skills?: string[];
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  leadAssigned: boolean;
  leadStageChanged: boolean;
  meetingReminder: boolean;
  invoicePaid: boolean;
}

export interface ReportParams {
  startDate?: string;
  endDate?: string;
  stage?: string;
  picId?: string;
}

export interface CreateTeamRoleData {
  name: string;
  description?: string;
  color?: string;
  permissions: Record<string, Record<string, boolean>>;
  isDefault?: boolean;
  reportToRoleId?: string;
}

export interface TeamSmtpConfigData {
  host: string;
  port: number;
  secure?: boolean;
  username: string;
  password: string;
  fromEmail: string;
  fromName?: string;
}

// Subscription Types
export interface SubscriptionPlanData {
  id: string;
  name: string;
  displayName: string;
  description: string | null;
  maxUsers: number;
  maxTeams: number;
  maxLeads: number;
  priceMonthly: number;
  features: string[] | null;
  isActive: boolean;
  sortOrder?: number;
}

export interface SubscriptionData {
  hasSubscription: boolean;
  subscription?: {
    id: string;
    status: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  };
  plan: SubscriptionPlanData;
  usage: {
    users: number;
    teams: number;
    leads: number;
    maxUsers: number;
    maxTeams: number;
    maxLeads: number;
  };
}

export interface UsageData {
  users: {
    current: number;
    limit: number;
    percentage: number;
  };
  teams: {
    current: number;
    limit: number;
    percentage: number;
  };
  leads: {
    current: number;
    limit: number;
    percentage: number;
  };
}

export interface CheckoutSession {
  type: 'free' | 'paid';
  invoiceId?: string;
  invoiceUrl?: string;
  invoiceNumber?: string;
  expiresAt?: string;
  subscription?: {
    id: string;
  };
}

export interface BillingHistoryItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  xenditInvoiceId: string | null;
  invoiceNumber: string;
  invoiceUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

// Admin API
export const adminApi = {
  // Dashboard
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  
  // Users
  getUsers: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    api.get('/admin/users', { params }),
  
  getUserById: (id: string) => api.get(`/admin/users/${id}`),
  
  updateUser: (id: string, data: { status?: string }) =>
    api.put(`/admin/users/${id}`, data),
  
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  
  setUserSubscription: (userId: string, data: { planId: string; status?: string }) =>
    api.post(`/admin/users/${userId}/subscription`, data),
  
  // Teams
  getTeams: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/admin/teams', { params }),
  
  deleteTeam: (id: string) => api.delete(`/admin/teams/${id}`),
  
  // Plans
  getPlans: () => api.get('/admin/plans'),
  
  createPlan: (data: {
    name: string;
    displayName: string;
    description?: string;
    maxUsers?: number;
    maxTeams?: number;
    maxLeads?: number;
    priceMonthly?: number;
    features?: string[];
    isActive?: boolean;
  }) => api.post('/admin/plans', data),
  
  updatePlan: (id: string, data: Partial<{
    name: string;
    displayName: string;
    description: string;
    maxUsers: number;
    maxTeams: number;
    maxLeads: number;
    priceMonthly: number;
    features: string[];
    isActive: boolean;
    sortOrder: number;
  }>) => api.put(`/admin/plans/${id}`, data),
  
  deletePlan: (id: string) => api.delete(`/admin/plans/${id}`),
  
  // Billing
  getBillingOverview: (params?: { startDate?: string; endDate?: string }) =>
    api.get('/admin/billing', { params }),
};

// Superadmin API
export const superadminApi = {
  signIn: (email: string, password: string) =>
    api.post('/superadmin/auth/signin', { email, password }),
  
  logout: () => api.post('/superadmin/auth/logout'),
  
  refreshToken: (refreshToken: string) =>
    api.post('/superadmin/auth/refresh-token', { refreshToken }),
  
  getProfile: () => api.get('/superadmin/profile'),
  
  updateProfile: (data: { fullName?: string; phone?: string }) =>
    api.put('/superadmin/profile', data),
  
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/superadmin/profile/password', { currentPassword, newPassword }),
  
  getDashboardStats: () => api.get('/superadmin/dashboard/stats'),
  
  // Users
  getUsers: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
    api.get('/superadmin/users', { params }),
  
  getUserById: (id: string) => api.get(`/superadmin/users/${id}`),
  
  updateUserStatus: (id: string, status: string) =>
    api.put(`/superadmin/users/${id}/status`, { status }),
  
  suspendUser: (id: string, data?: { reason?: string; duration?: number }) =>
    api.post(`/superadmin/users/${id}/suspend`, data),
  
  deleteUser: (id: string) => api.delete(`/superadmin/users/${id}`),
  
  // Teams
  getTeams: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/superadmin/teams', { params }),
  
  getTeamById: (id: string) => api.get(`/superadmin/teams/${id}`),
  
  archiveTeam: (id: string) => api.post(`/superadmin/teams/${id}/archive`),
  
  // Plans
  getPlans: () => api.get('/superadmin/plans'),
  
  createPlan: (data: {
    name: string;
    displayName: string;
    description?: string;
    maxUsers?: number;
    maxTeams?: number;
    maxLeads?: number;
    priceMonthly?: number;
    priceYearly?: number;
    features?: string[];
    sortOrder?: number;
    isActive?: boolean;
    xenditProductId?: string;
  }) => api.post('/superadmin/plans', data),
  
  updatePlan: (id: string, data: Partial<{
    name: string;
    displayName: string;
    description: string;
    maxUsers: number;
    maxTeams: number;
    maxLeads: number;
    priceMonthly: number;
    priceYearly: number;
    features: string[];
    sortOrder: number;
    isActive: boolean;
    xenditProductId: string;
  }>) => api.put(`/superadmin/plans/${id}`, data),
  
  deletePlan: (id: string) => api.delete(`/superadmin/plans/${id}`),
  
  // Billing
  getBillingOverview: (params?: { startDate?: string; endDate?: string }) =>
    api.get('/superadmin/billing', { params }),
};
