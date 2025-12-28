'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { notificationsApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Search, Bell, ChevronDown } from 'lucide-react';

export default function Topbar() {
  const { user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationsApi.getAll({ unreadOnly: 'true' });
      const count = response.data.data?.unreadCount || 0;
      setUnreadCount(count);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border border-gray-100 rounded-2xl shadow-sm px-4 py-3 mb-4">
      <div className="flex items-center justify-between gap-4">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search leads, activities, invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
            />
          </div>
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
