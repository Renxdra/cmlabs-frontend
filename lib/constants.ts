// Lead stages for Kanban
export const LEAD_STAGES = [
  { key: 'NEED_IDENTIFIED', label: 'Need Identified', color: 'bg-slate-100' },
  { key: 'CONTACT_MADE', label: 'Contact Made', color: 'bg-blue-50' },
  { key: 'PROPOSAL_MADE', label: 'Proposal Made', color: 'bg-indigo-50' },
  { key: 'NEGOTIATION', label: 'Negotiation', color: 'bg-purple-50' },
  { key: 'CONTRACT_SENT', label: 'Contract Sent', color: 'bg-amber-50' },
  { key: 'WON', label: 'Won', color: 'bg-green-50' },
  { key: 'LOST', label: 'Lost', color: 'bg-red-50' },
] as const;

// Lead priorities
export const LEAD_PRIORITIES = [
  { key: 'LOW', label: 'Low', color: 'bg-slate-100 text-slate-600' },
  { key: 'MEDIUM', label: 'Medium', color: 'bg-blue-100 text-blue-600' },
  { key: 'HIGH', label: 'High', color: 'bg-amber-100 text-amber-600' },
  { key: 'URGENT', label: 'Urgent', color: 'bg-red-100 text-red-600' },
] as const;

// User roles
export const USER_ROLES = [
  { key: 'ADMIN', label: 'Admin' },
  { key: 'PROJECT_MANAGER', label: 'Project Manager' },
  { key: 'SALES', label: 'Sales' },
  { key: 'VIEWER', label: 'Viewer' },
] as const;

// User statuses
export const USER_STATUSES = [
  { key: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-600' },
  { key: 'INACTIVE', label: 'Inactive', color: 'bg-slate-100 text-slate-600' },
  { key: 'ONBOARDING', label: 'Onboarding', color: 'bg-blue-100 text-blue-600' },
  { key: 'ON_LEAVE', label: 'On Leave', color: 'bg-amber-100 text-amber-600' },
] as const;

// Invoice statuses
export const INVOICE_STATUSES = [
  { key: 'DRAFT', label: 'Draft', color: 'bg-slate-100 text-slate-600' },
  { key: 'SENT', label: 'Sent', color: 'bg-blue-100 text-blue-600' },
  { key: 'PAID', label: 'Paid', color: 'bg-green-100 text-green-600' },
  { key: 'OVERDUE', label: 'Overdue', color: 'bg-red-100 text-red-600' },
  { key: 'CANCELLED', label: 'Cancelled', color: 'bg-slate-100 text-slate-600' },
] as const;

// Currency options
export const CURRENCIES = [
  { key: 'IDR', label: 'IDR', symbol: 'Rp' },
  { key: 'USD', label: 'USD', symbol: '$' },
  { key: 'EUR', label: 'EUR', symbol: '€' },
  { key: 'SGD', label: 'SGD', symbol: 'S$' },
] as const;

// Lead sources
export const LEAD_SOURCES = [
  'Website',
  'Referral',
  'LinkedIn',
  'Cold Call',
  'Email Campaign',
  'Trade Show',
  'Advertisement',
  'Partner',
  'Other',
] as const;
