'use client';

import { useState, useEffect } from 'react';
import { dashboardApi, reportsApi } from '@/lib/api';
import { useTeam } from '@/lib/team-context';
import { usePeriod } from '@/lib/period-context';
import { formatCurrency, formatNumber } from '@/lib/utils';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Target,
  CheckCircle,
  Calendar,
  ArrowUpRight,
  Download,
  Loader2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

interface Analytics {
  kpiCards?: {
    totalPipelineValue: number;
    activeDeals: number;
    totalWon: number;
    wonValue: number;
    totalLost: number;
    totalLeads: number;
    activeLeads: number;
    averageDealSize: number;
  };
  pipelineValue?: number;
  activeDeals?: number;
  wonDeals?: number;
  conversionRate?: number;
  pipelineChange?: number;
  dealsChange?: number;
  wonChange?: number;
  conversionChange?: number;
}

interface LeadsByMonth {
  month: string;
  count: number;
}

interface RevenueByMonth {
  month: string;
  estimation: number;
  realization: number;
}

interface LeadSource {
  source: string;
  count: number;
  percentage?: number;
  [key: string]: string | number | undefined;
}

interface PipelineStage {
  stage: string;
  count: number;
  value: number;
}

interface RecentDeal {
  id: string;
  title: string;
  companyName: string;
  value: number;
  stage: string;
  updatedAt: string;
}

interface UpcomingActivity {
  id: string;
  type: string;
  // Meeting fields
  title?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  // Call fields
  direction?: string;
  scheduledAt?: string;
  // Email fields
  subject?: string;
  // Invoice fields
  invoiceNumber?: string;
  dueDate?: string;
  totalAmount?: number;
  status?: string;
  // Common lead info
  lead?: {
    id: string;
    title: string;
  };
}

const COLORS = ['#5A4FB5', '#CAA9FF', '#C7FB00', '#2D8EFF', '#FFAB00', '#257047'];

export default function DashboardPage() {
  const { hasPermission } = useTeam();
  const { periodFilter, getApiParams } = usePeriod();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [leadsByMonth, setLeadsByMonth] = useState<LeadsByMonth[]>([]);
  const [revenueByMonth, setRevenueByMonth] = useState<RevenueByMonth[]>([]);
  const [leadSources, setLeadSources] = useState<LeadSource[]>([]);
  const [pipeline, setPipeline] = useState<PipelineStage[]>([]);
  const [recentDeals, setRecentDeals] = useState<RecentDeal[]>([]);
  const [upcomingActivities, setUpcomingActivities] = useState<UpcomingActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    console.log('Dashboard useEffect triggered with periodFilter:', periodFilter);
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodFilter.type, periodFilter.year, periodFilter.month, periodFilter.startDate, periodFilter.endDate]);

  // Debug state changes
  useEffect(() => {
    console.log('leadsByMonth state changed:', leadsByMonth);
  }, [leadsByMonth]);

  useEffect(() => {
    console.log('revenueByMonth state changed:', revenueByMonth);
  }, [revenueByMonth]);

  useEffect(() => {
    console.log('analytics state changed:', analytics);
  }, [analytics]);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      // Get period parameters
      const periodParams = getApiParams();

      // Prepare all API calls
      const apiCalls = [];

      // Analytics requires team read permission
      // For custom period, send year and month; otherwise use period parameter
      if (hasPermission('team', 'read')) {
        const analyticsPeriod = periodParams.period || 'monthly';
        apiCalls.push(
          dashboardApi.getAnalytics(analyticsPeriod, periodParams.year, periodParams.month)
            .then(res => {
              console.log('Analytics API response:', res.data.data);
              return { type: 'analytics', data: res.data.data };
            })
        );
      }

      // Leads data requires leads read permission
      if (hasPermission('leads', 'read')) {
        apiCalls.push(dashboardApi.getLeadsByMonth(periodParams.year, periodParams.month).then(res => {
          const data = res.data.data;
          console.log('Leads API response:', data);
          let transformed;
          if (data?.months && data?.values) {
            transformed = data.months.map((month: string, index: number) => ({
              month,
              count: data.values[index] || 0,
            }));
          } else {
            transformed = Array.isArray(data) ? data : [];
          }
          return { type: 'leadsByMonth', data: transformed };
        }));
      }

      // Revenue data requires invoices read permission
      if (hasPermission('invoices', 'read')) {
        apiCalls.push(dashboardApi.getRevenueByMonth(periodParams.year, periodParams.month).then(res => {
          const data = res.data.data;
          let transformed;
          if (data?.months && data?.estimation) {
            transformed = data.months.map((month: string, index: number) => ({
              month,
              estimation: data.estimation[index] || 0,
              realization: data.realisation?.[index] || 0,
            }));
          } else {
            transformed = Array.isArray(data) ? data : [];
          }
          return { type: 'revenueByMonth', data: transformed };
        }));
      }

      // Lead sources requires leads read permission
      if (hasPermission('leads', 'read')) {
        apiCalls.push(dashboardApi.getLeadSources(periodParams.year, periodParams.month).then(res => ({ type: 'leadSources', data: Array.isArray(res.data.data) ? res.data.data : [] })));
      }

      // Pipeline overview requires leads read permission
      if (hasPermission('leads', 'read')) {
        apiCalls.push(dashboardApi.getPipelineOverview(periodParams.year, periodParams.month).then(res => ({ type: 'pipeline', data: Array.isArray(res.data.data) ? res.data.data : [] })));
      }

      // Recent deals requires leads read permission
      if (hasPermission('leads', 'read')) {
        apiCalls.push(dashboardApi.getRecentDeals(periodParams.year, periodParams.month).then(res => ({ type: 'recentDeals', data: Array.isArray(res.data.data) ? res.data.data : [] })));
      }

      // Upcoming activities requires team read permission
      if (hasPermission('team', 'read')) {
        apiCalls.push(dashboardApi.getUpcomingActivities().then(res => ({ type: 'upcomingActivities', data: Array.isArray(res.data.data) ? res.data.data : [] })));
      }

      // Execute all calls in parallel
      const results = await Promise.allSettled(apiCalls);

      // Process results
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          const { type, data } = result.value;
          console.log(`Setting ${type} state:`, data);
          switch (type) {
            case 'analytics':
              setAnalytics(data);
              break;
            case 'leadsByMonth':
              setLeadsByMonth(data);
              break;
            case 'revenueByMonth':
              setRevenueByMonth(data);
              break;
            case 'leadSources':
              setLeadSources(data);
              break;
            case 'pipeline':
              setPipeline(data);
              break;
            case 'recentDeals':
              setRecentDeals(data);
              break;
            case 'upcomingActivities':
              setUpcomingActivities(data);
              break;
          }
        } else {
          console.error('API call failed:', result.reason);
        }
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Set empty arrays on error
      setAnalytics(null);
      setLeadsByMonth([]);
      setRevenueByMonth([]);
      setLeadSources([]);
      setPipeline([]);
      setRecentDeals([]);
      setUpcomingActivities([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (type: 'leads' | 'deals' | 'invoices', format: 'csv' | 'pdf') => {
    // Check permission based on export type
    if (type === 'leads' && !hasPermission('leads', 'read')) {
      return;
    }
    if (type === 'invoices' && !hasPermission('invoices', 'read')) {
      return;
    }
    if (type === 'deals' && !hasPermission('leads', 'read')) {
      return;
    }

    setIsExporting(true);
    setShowExportMenu(false);
    try {
      const endpoint = format === 'csv' 
        ? `/reports/export/${type}/csv` 
        : `/reports/export/${type}/pdf`;
      
      const response = await reportsApi.exportLeadsCsv.call(null, {}); // Using existing api pattern
      
      // Use fetch with blob for file download
      const token = document.cookie.split('; ').find(row => row.startsWith('accessToken='))?.split('=')[1];
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      
      const fetchResponse = await fetch(`${apiUrl}${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!fetchResponse.ok) {
        throw new Error('Export failed');
      }
      
      const blob = await fetchResponse.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report-${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 h-80 bg-white rounded-2xl" />
          <div className="h-80 bg-white rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted text-sm mt-1">Overview of your sales performance</p>
        </div>
        <div className="relative">
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isExporting ? 'Exporting...' : 'Export Report'}
          </button>
          
          {showExportMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 z-50 py-2">
              {hasPermission('leads', 'read') && (
                <>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Leads Report</div>
                  <button 
                    onClick={() => handleExport('leads', 'csv')}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Export as CSV
                  </button>
                  <button 
                    onClick={() => handleExport('leads', 'pdf')}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Export as PDF
                  </button>
                  <div className="border-t border-gray-100 my-2"></div>
                </>
              )}
              
              {hasPermission('leads', 'read') && (
                <>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Deals Report</div>
                  <button 
                    onClick={() => handleExport('deals', 'csv')}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Export as CSV
              </button>
              <button 
                onClick={() => handleExport('deals', 'pdf')}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Export as PDF
              </button>
              
              <div className="border-t border-gray-100 my-2"></div>
                </>
              )}
              
              {hasPermission('invoices', 'read') && (
                <>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">Invoices Report</div>
                  <button 
                onClick={() => handleExport('invoices', 'csv')}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Export as CSV
              </button>
              <button 
                onClick={() => handleExport('invoices', 'pdf')}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Export as PDF
              </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <KPICard
          title="Pipeline Value"
          value={formatCurrency(analytics?.kpiCards?.totalPipelineValue || analytics?.pipelineValue || 0)}
          change={analytics?.pipelineChange || 0}
          icon={DollarSign}
          iconBg="bg-primary/10"
          iconColor="text-primary"
        />
        <KPICard
          title="Active Deals"
          value={(analytics?.kpiCards?.activeDeals || analytics?.activeDeals || 0).toString()}
          change={analytics?.dealsChange || 0}
          icon={Target}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <KPICard
          title="Won Deals"
          value={(analytics?.kpiCards?.totalWon || analytics?.wonDeals || 0).toString()}
          change={analytics?.wonChange || 0}
          icon={CheckCircle}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
        <KPICard
          title="Total Leads"
          value={(analytics?.kpiCards?.totalLeads || 0).toString()}
          change={0}
          icon={Users}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-3 gap-4">
        {/* Leads by Month */}
        {hasPermission('leads', 'read') && (
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Leads by Month</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#5A4FB5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Lead Sources */}
        {hasPermission('leads', 'read') && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Lead Sources</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={leadSources}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {leadSources.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {leadSources.slice(0, 4).map((source, index) => (
              <div key={source.source} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span>{source.source}</span>
                </div>
                <span className="font-medium">{source.count}</span>
              </div>
            ))}
          </div>
        </div>
        )}
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-3 gap-4">
        {/* Revenue Chart */}
        {hasPermission('invoices', 'read') && (
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Revenue Estimation vs Realization</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => formatNumber(v)} />
                <Tooltip formatter={(value) => formatCurrency(Number(value) || 0)} />
                <Line
                  type="monotone"
                  dataKey="estimation"
                  stroke="#CAA9FF"
                  strokeWidth={2}
                  dot={{ fill: '#CAA9FF' }}
                  name="Estimation"
                />
                <Line
                  type="monotone"
                  dataKey="realization"
                  stroke="#5A4FB5"
                  strokeWidth={2}
                  dot={{ fill: '#5A4FB5' }}
                  name="Realization"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        )}

        {/* Pipeline Overview */}
        {hasPermission('leads', 'read') && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Pipeline Overview</h3>
            <div className="space-y-3">
              {pipeline.map((stage) => (
              <div key={stage.stage} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{stage.stage.replace(/_/g, ' ')}</span>
                  <span className="font-medium">{stage.count}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${Math.min((stage.count / (pipeline[0]?.count || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        )}
      </div>

      {/* Recent Deals and Activities */}
      <div className="grid grid-cols-2 gap-4">
        {/* Recent Deals */}
        {hasPermission('leads', 'read') && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Recent Deals</h3>
          <div className="space-y-3">
            {recentDeals.length === 0 ? (
              <p className="text-sm text-muted text-center py-8">No recent deals</p>
            ) : (
              recentDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="flex items-center justify-between p-3 border border-gray-100 rounded-xl"
                >
                  <div>
                    <p className="font-medium text-sm">{deal.title}</p>
                    <p className="text-xs text-muted">{deal.companyName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatCurrency(deal.value)}</p>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        deal.stage === 'WON'
                          ? 'bg-green-100 text-green-600'
                          : deal.stage === 'LOST'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {deal.stage}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        )}

        {/* Upcoming Activities */}
        {hasPermission('team', 'read') && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold mb-4">Upcoming Activities</h3>
            <div className="space-y-3">
              {upcomingActivities.length === 0 ? (
                <p className="text-sm text-muted text-center py-8">No upcoming activities</p>
              ) : (
                upcomingActivities.map((activity) => {
                // Get activity title based on type
                const getActivityTitle = () => {
                  switch (activity.type) {
                    case 'MEETING':
                      return activity.title || 'Meeting';
                    case 'CALL':
                      return `${activity.direction === 'OUTGOING' ? 'Outgoing' : 'Incoming'} Call`;
                    case 'EMAIL':
                      return activity.subject || 'Email';
                    case 'INVOICE':
                      return `Invoice ${activity.invoiceNumber || ''}`;
                    default:
                      return activity.type;
                  }
                };

                // Get activity date based on type
                const getActivityDate = () => {
                  const dateStr = activity.startTime || activity.scheduledAt || activity.dueDate;
                  if (!dateStr) return '-';
                  return new Date(dateStr).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                };

                // Get activity type badge color
                const getTypeColor = () => {
                  switch (activity.type) {
                    case 'MEETING':
                      return 'bg-blue-100 text-blue-600';
                    case 'CALL':
                      return 'bg-green-100 text-green-600';
                    case 'EMAIL':
                      return 'bg-purple-100 text-purple-600';
                    case 'INVOICE':
                      return 'bg-orange-100 text-orange-600';
                    default:
                      return 'bg-gray-100 text-gray-600';
                  }
                };

                return (
                  <div
                    key={`${activity.type}-${activity.id}`}
                    className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl"
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{getActivityTitle()}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getTypeColor()}`}>
                          {activity.type}
                        </span>
                      </div>
                      <p className="text-xs text-muted">{activity.lead?.title || '-'}</p>
                    </div>
                    <p className="text-xs text-muted">
                      {getActivityDate()}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

function KPICard({
  title,
  value,
  change,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  title: string;
  value: string;
  change: number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  const isPositive = change >= 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
      </div>
      <div className="flex items-center gap-1 mt-3">
        {isPositive ? (
          <TrendingUp className="w-4 h-4 text-green-500" />
        ) : (
          <TrendingDown className="w-4 h-4 text-red-500" />
        )}
        <span className={`text-sm font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {isPositive ? '+' : ''}
          {change.toFixed(1)}%
        </span>
        <span className="text-xs text-muted">vs last month</span>
      </div>
    </div>
  );
}
