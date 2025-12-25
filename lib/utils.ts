import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'IDR'): string {
  const formatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return formatter.format(amount);
}

export function formatNumber(num: number): string {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + 'B';
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function formatDate(date: string | Date | undefined | null, format: 'short' | 'long' | 'relative' = 'short'): string {
  if (!date) return '-';
  
  const d = new Date(date);
  
  // Check for invalid date
  if (isNaN(d.getTime())) return '-';
  
  if (format === 'relative') {
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days < 0) {
      const futureDays = Math.abs(days);
      if (futureDays === 0) return 'Today';
      if (futureDays === 1) return 'Tomorrow';
      if (futureDays < 7) return `In ${futureDays} days`;
      if (futureDays < 30) return `In ${Math.floor(futureDays / 7)} weeks`;
      return `In ${Math.floor(futureDays / 30)} months`;
    }
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  }
  
  if (format === 'long') {
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
  
  return d.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(date: string | Date): string {
  return new Date(date).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

export function getStageColor(stage: string): string {
  const colors: Record<string, string> = {
    NEED_IDENTIFIED: 'bg-slate-100 text-slate-700 border-slate-200',
    CONTACT_MADE: 'bg-blue-100 text-blue-700 border-blue-200',
    PROPOSAL_MADE: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    NEGOTIATION: 'bg-purple-100 text-purple-700 border-purple-200',
    CONTRACT_SENT: 'bg-amber-100 text-amber-700 border-amber-200',
    WON: 'bg-green-100 text-green-700 border-green-200',
    LOST: 'bg-red-100 text-red-700 border-red-200',
  };
  return colors[stage] || 'bg-gray-100 text-gray-700 border-gray-200';
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    LOW: 'bg-slate-100 text-slate-600',
    MEDIUM: 'bg-blue-100 text-blue-600',
    HIGH: 'bg-amber-100 text-amber-600',
    URGENT: 'bg-red-100 text-red-600',
  };
  return colors[priority] || 'bg-gray-100 text-gray-600';
}
