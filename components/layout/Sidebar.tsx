'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useSocket } from '@/lib/socket-context';
import { useTeam } from '@/lib/team-context';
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
  ChevronDown,
  Check,
  Plus,
  Building2,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: Kanban, permission: { resource: 'leads', action: 'read' } },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Invoices', href: '/invoices', icon: FileText, permission: { resource: 'invoices', action: 'read' } },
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
  const { teams, currentTeam, switchTeam, hasPermission } = useTeam();
  const [isTeamDropdownOpen, setIsTeamDropdownOpen] = useState(false);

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.team-dropdown')) {
        setIsTeamDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTeamSwitch = async (teamId: string) => {
    if (teamId !== currentTeam?.id) {
      await switchTeam(teamId);
    }
    setIsTeamDropdownOpen(false);
  };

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

        {/* Team Switcher */}
        {teams.length > 0 && (
          <div className="p-3 border-b border-primary/15">
            <div className="team-dropdown relative">
              <button
                onClick={() => setIsTeamDropdownOpen(!isTeamDropdownOpen)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/50 hover:bg-white/70 border border-primary/10 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                  {currentTeam?.logo ? (
                    <img src={currentTeam.logo} alt="" className="w-full h-full rounded-lg object-cover" />
                  ) : (
                    currentTeam?.name?.charAt(0).toUpperCase() || <Building2 className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium truncate">{currentTeam?.name || 'Select Team'}</p>
                  <p className="text-xs text-muted truncate">{currentTeam?.role?.name || 'No role'}</p>
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isTeamDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isTeamDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-primary/15 shadow-lg z-50 overflow-hidden">
                  <div className="py-1 max-h-64 overflow-y-auto">
                    {teams.map((team) => (
                      <button
                        key={team.id}
                        onClick={() => handleTeamSwitch(team.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 hover:bg-primary/5 transition-colors ${
                          team.id === currentTeam?.id ? 'bg-primary/10' : ''
                        }`}
                      >
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                          {team.logo ? (
                            <img src={team.logo} alt="" className="w-full h-full rounded-lg object-cover" />
                          ) : (
                            team.name?.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-medium truncate">{team.name}</p>
                          <p className="text-xs text-muted truncate">{team.role?.name}</p>
                        </div>
                        {team.id === currentTeam?.id && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                  
                  {/* Create New Team */}
                  <div className="border-t border-primary/10">
                    {/* Team Settings */}
                    {currentTeam && (
                      <Link
                        href="/team"
                        onClick={() => setIsTeamDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 hover:bg-primary/5 transition-colors text-gray-700"
                      >
                        <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Settings className="w-4 h-4 text-gray-500" />
                        </div>
                        <span className="text-sm font-medium">Team Settings</span>
                      </Link>
                    )}
                    <Link
                      href="/team/new"
                      onClick={() => setIsTeamDropdownOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-primary/5 transition-colors text-primary"
                    >
                      <div className="w-7 h-7 rounded-lg border-2 border-dashed border-primary/30 flex items-center justify-center">
                        <Plus className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium">Create New Team</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            // Hide menu if no permission
            if (item.permission && !hasPermission(item.permission.resource, item.permission.action)) {
              return null;
            }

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
