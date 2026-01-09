'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useSocket } from '@/lib/socket-context';
import { notificationsApi } from '@/lib/api';
import {
  LayoutDashboard,
  Users,
  Kanban,
  FileText,
  User,
  Settings,
  HelpCircle,
  LogOut,
  Bell,
  Wifi,
  WifiOff,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: Kanban },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Invoices', href: '/invoices', icon: FileText },
  { name: 'Notifications', href: '/notifications', icon: Bell, showBadge: true },
];

const secondaryNav = [
  { name: 'Profile', href: '/profile', icon: User },
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Help', href: '/help', icon: HelpCircle },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { unreadCount, setUnreadCount, isConnected } = useSocket();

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

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-gradient-to-b from-primary/10 to-secondary/10 border-r border-primary/10">
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className="flex items-center gap-3 p-4 border-b border-primary/15">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-primary shadow-md relative">
            <div className="absolute right-2 bottom-2 w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_0_3px_rgba(199,251,0,0.2)]" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm">CRM cmlabs</p>
            <p className="text-xs text-muted">Sales Pipeline</p>
          </div>
          {/* Connection Status */}
          <div title={isConnected ? 'Real-time connected' : 'Connecting...'}>
            {isConnected ? (
              <Wifi className="w-4 h-4 text-green-500" />
            ) : (
              <WifiOff className="w-4 h-4 text-gray-400" />
            )}
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${isActive
                    ? 'bg-primary/15 border border-primary/20 text-primary'
                    : 'hover:bg-primary/8 border border-transparent text-gray-700'
                  }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-accent shadow-[0_0_0_4px_rgba(199,251,0,0.15)]' : 'bg-primary/40'}`} />
                <item.icon className="w-4 h-4" />
                <span className="flex-1">{item.name}</span>
                {item.showBadge && unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 flex items-center justify-center bg-red-500 text-white text-xs font-semibold rounded-full px-1.5 animate-pulse">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="my-4 border-t border-primary/10" />

          {secondaryNav.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
                  ${isActive
                    ? 'bg-primary/15 border border-primary/20 text-primary'
                    : 'hover:bg-primary/8 border border-transparent text-gray-700'
                  }`}
              >
                <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-accent shadow-[0_0_0_4px_rgba(199,251,0,0.15)]' : 'bg-primary/40'}`} />
                <item.icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* User & Logout */}
        <div className="p-3 border-t border-primary/15">
          <div className="flex items-center gap-3 p-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center text-white text-xs font-bold">
              {user?.fullName?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.fullName || 'User'}</p>
              <p className="text-xs text-muted truncate">{user?.role || 'Role'}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
}
