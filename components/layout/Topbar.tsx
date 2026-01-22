'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useSocket } from '@/lib/socket-context';
import { notificationsApi, searchApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Search, Bell, ChevronDown, Loader2, FileText, Users, Receipt } from 'lucide-react';

interface SearchResults {
  leads: Array<{
    id: string;
    title: string;
    companyName: string;
    stage: string;
    value: number;
    currency: string;
  }>;
  team: Array<{
    id: string;
    fullName: string;
    email: string;
    role: string;
    department: string;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    status: string;
    lead: {
      title: string;
      companyName: string;
    };
  }>;
}

export default function Topbar() {
  const { user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const { unreadCount, setUnreadCount } = useSocket();
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch initial unread count
    const fetchUnreadCount = async () => {
      try {
        const response = await notificationsApi.getAll({ unreadOnly: 'true' });
        setUnreadCount(response.data.data?.unreadCount || 0);
      } catch (error) {
        console.error('Error fetching unread count:', error);
      }
    };
    
    fetchUnreadCount();
  }, [setUnreadCount]);

  // Handle search with debounce
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length < 2) {
      setSearchResults(null);
      setShowResults(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await searchApi.global(searchQuery, 5);
        setSearchResults(response.data.data);
        setShowResults(true);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults(null);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  // Close results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResultClick = (type: 'lead' | 'team' | 'invoice', id: string) => {
    setShowResults(false);
    setSearchQuery('');
    
    if (type === 'lead') {
      router.push(`/leads/${id}`);
    } else if (type === 'team') {
      router.push(`/team/${id}`);
    } else if (type === 'invoice') {
      router.push(`/invoices/${id}`);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border border-gray-100 rounded-2xl shadow-sm px-4 py-3 mb-4">
      <div className="flex items-center justify-between gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md relative" ref={searchRef}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search leads, activities, invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults && setShowResults(true)}
              className="w-full pl-10 pr-10 py-2.5 bg-white border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />
            )}
          </div>

          {/* Search Results Dropdown */}
          {showResults && searchResults && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-96 overflow-y-auto z-50">
              {/* Leads */}
              {searchResults.leads.length > 0 && (
                <div className="p-3 border-b border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="w-4 h-4 text-gray-400" />
                    <h3 className="text-xs font-semibold text-gray-500 uppercase">Leads</h3>
                  </div>
                  {searchResults.leads.map((lead) => (
                    <button
                      key={lead.id}
                      onClick={() => handleResultClick('lead', lead.id)}
                      className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <p className="text-sm font-medium text-gray-900">{lead.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">{lead.companyName}</span>
                        <span className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                          {lead.stage}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatCurrency(lead.value, lead.currency)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Team */}
              {searchResults.team.length > 0 && (
                <div className="p-3 border-b border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    <h3 className="text-xs font-semibold text-gray-500 uppercase">Team</h3>
                  </div>
                  {searchResults.team.map((member) => (
                    <button
                      key={member.id}
                      onClick={() => handleResultClick('team', member.id)}
                      className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <p className="text-sm font-medium text-gray-900">{member.fullName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">{member.email}</span>
                        <span className="text-xs px-2 py-0.5 bg-purple-50 text-purple-600 rounded-full">
                          {member.role}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Invoices */}
              {searchResults.invoices.length > 0 && (
                <div className="p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Receipt className="w-4 h-4 text-gray-400" />
                    <h3 className="text-xs font-semibold text-gray-500 uppercase">Invoices</h3>
                  </div>
                  {searchResults.invoices.map((invoice) => (
                    <button
                      key={invoice.id}
                      onClick={() => handleResultClick('invoice', invoice.id)}
                      className="w-full text-left p-2 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <p className="text-sm font-medium text-gray-900">{invoice.invoiceNumber}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">
                          {invoice.lead.companyName || invoice.lead.title}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          invoice.status === 'PAID' 
                            ? 'bg-green-50 text-green-600'
                            : invoice.status === 'PENDING'
                            ? 'bg-yellow-50 text-yellow-600'
                            : 'bg-red-50 text-red-600'
                        }`}>
                          {invoice.status}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatCurrency(invoice.totalAmount)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* No Results */}
              {searchResults.leads.length === 0 && 
               searchResults.team.length === 0 && 
               searchResults.invoices.length === 0 && (
                <div className="p-6 text-center">
                  <p className="text-sm text-gray-500">No results found</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Period Filter */}
          <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 bg-white border border-gray-200 rounded-full hover:bg-gray-50">
            <span>This Month</span>
            <ChevronDown className="w-4 h-4" />
          </button>

          {/* Notifications */}
          <button 
            onClick={() => router.push('/notifications')}
            className="relative p-2.5 bg-white border border-gray-200 rounded-full hover:bg-gray-50"
          >
            <Bell className="w-4 h-4 text-gray-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-semibold rounded-full px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* User */}
          <div className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 bg-white border border-gray-200 rounded-full">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-secondary to-primary relative">
              <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
            </div>
            <div>
              <p className="text-xs font-semibold">{user?.fullName || 'User'}</p>
              <p className="text-[11px] text-gray-500">{user?.role || 'Role'}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
