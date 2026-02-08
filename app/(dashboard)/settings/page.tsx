'use client';

import { useState } from 'react';
import {
  Bell,
  Globe,
  Lock,
  Moon,
  Palette,
  Mail,
  MessageSquare,
  DollarSign,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { Toggle } from '@/components/ui';
import { PageHeader } from '@/components/layout';

export default function SettingsPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState({
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    leadAssignmentNotify: true,
    dealClosedNotify: true,
    taskReminderNotify: true,
    weeklyReportNotify: false,
    // Appearance
    darkMode: false,
    compactMode: false,
    sidebarCollapsed: false,
    // Regional
    language: 'en',
    timezone: 'Asia/Jakarta',
    dateFormat: 'DD/MM/YYYY',
    currency: 'IDR',
    // Privacy
    profileVisibility: 'team',
    activitySharing: true,
    showOnlineStatus: true,
  });

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
  };

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your preferences and configurations"
      />

      {/* Notifications Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <Bell className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h2 className="font-semibold">Notifications</h2>
            <p className="text-sm text-muted">Configure how you receive notifications</p>
          </div>
        </div>
        <div className="p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium">Email Notifications</p>
                <p className="text-xs text-muted">Receive notifications via email</p>
              </div>
            </div>
            <Toggle
              checked={settings.emailNotifications}
              onChange={() => handleToggle('emailNotifications')}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium">Push Notifications</p>
                <p className="text-xs text-muted">Receive push notifications in browser</p>
              </div>
            </div>
            <Toggle
              checked={settings.pushNotifications}
              onChange={() => handleToggle('pushNotifications')}
            />
          </div>
          <div className="border-t border-gray-100 pt-5">
            <p className="text-sm font-medium mb-3">Notify me about:</p>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">Lead assignments</p>
                <Toggle
                  checked={settings.leadAssignmentNotify}
                  onChange={() => handleToggle('leadAssignmentNotify')}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">Deal closures</p>
                <Toggle
                  checked={settings.dealClosedNotify}
                  onChange={() => handleToggle('dealClosedNotify')}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">Task reminders</p>
                <Toggle
                  checked={settings.taskReminderNotify}
                  onChange={() => handleToggle('taskReminderNotify')}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">Weekly reports</p>
                <Toggle
                  checked={settings.weeklyReportNotify}
                  onChange={() => handleToggle('weeklyReportNotify')}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Appearance Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
            <Palette className="w-5 h-5 text-purple-500" />
          </div>
          <div>
            <h2 className="font-semibold">Appearance</h2>
            <p className="text-sm text-muted">Customize the look and feel</p>
          </div>
        </div>
        <div className="p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium">Dark Mode</p>
                <p className="text-xs text-muted">Use dark theme (coming soon)</p>
              </div>
            </div>
            <Toggle
              checked={settings.darkMode}
              onChange={() => handleToggle('darkMode')}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 text-gray-400 flex items-center justify-center">⊞</div>
              <div>
                <p className="text-sm font-medium">Compact Mode</p>
                <p className="text-xs text-muted">Reduce spacing for more content</p>
              </div>
            </div>
            <Toggle
              checked={settings.compactMode}
              onChange={() => handleToggle('compactMode')}
            />
          </div>
        </div>
      </div>

      {/* Regional Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
            <Globe className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <h2 className="font-semibold">Regional</h2>
            <p className="text-sm text-muted">Language, timezone, and formats</p>
          </div>
        </div>
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
              <select
                value={settings.language}
                onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="en">English</option>
                <option value="id">Indonesian</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
              <select
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date Format</label>
              <select
                value={settings.dateFormat}
                onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="IDR">IDR - Indonesian Rupiah</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="SGD">SGD - Singapore Dollar</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
            <Lock className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h2 className="font-semibold">Privacy</h2>
            <p className="text-sm text-muted">Control your privacy settings</p>
          </div>
        </div>
        <div className="p-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Profile Visibility
            </label>
            <select
              value={settings.profileVisibility}
              onChange={(e) => setSettings({ ...settings, profileVisibility: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="public">Everyone</option>
              <option value="team">Team members only</option>
              <option value="private">Only me</option>
            </select>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Activity Sharing</p>
              <p className="text-xs text-muted">Allow team to see your activity</p>
            </div>
            <Toggle
              checked={settings.activitySharing}
              onChange={() => handleToggle('activitySharing')}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Online Status</p>
              <p className="text-xs text-muted">Show when you're online</p>
            </div>
            <Toggle
              checked={settings.showOnlineStatus}
              onChange={() => handleToggle('showOnlineStatus')}
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-4">
        <Button onClick={handleSave} disabled={isSaving} isLoading={isSaving}>
          {isSaving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </div>
  );
}
