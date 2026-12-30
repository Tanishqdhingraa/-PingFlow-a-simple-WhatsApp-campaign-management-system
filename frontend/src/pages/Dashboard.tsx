import { useEffect, useState } from 'react';
import { Users, Megaphone, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../api/client';

interface DashboardData {
  stats: {
    totalContacts: number;
    consentedContacts: number;
    totalCampaigns: number;
    totalTemplates: number;
    messagesSent: number;
    failedMessages: number;
    queuedMessages: number;
  };
  recentCampaigns: Array<{
    _id: string;
    name: string;
    status: string;
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    createdAt: string;
    templateId?: { name: string };
  }>;
  dailyAnalytics: Array<{
    date: string;
    sent: number;
    failed: number;
  }>;
}

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  running: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  paused: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
};

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<DashboardData>('/api/dashboard')
      .then(setData)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500">Loading dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
        {error || 'Unable to load dashboard'}
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Contacts',
      value: data.stats.totalContacts,
      sub: `${data.stats.consentedContacts} consented`,
      icon: Users,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Total Campaigns',
      value: data.stats.totalCampaigns,
      sub: `${data.stats.totalTemplates} templates`,
      icon: Megaphone,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Messages Sent',
      value: data.stats.messagesSent,
      sub: `${data.stats.queuedMessages} queued`,
      icon: CheckCircle2,
      color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      label: 'Failed Messages',
      value: data.stats.failedMessages,
      sub: 'After 3 retry attempts',
      icon: AlertCircle,
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Overview of your WhatsApp contacts, campaigns, and delivery metrics.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2 ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold">{card.value}</div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Campaigns */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold">7-Day Message Activity</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyAnalytics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="sent" name="Sent" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <h2 className="mb-4 text-base font-semibold">Recent Campaigns</h2>
          {data.recentCampaigns.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No campaigns created yet. Head to Campaigns to launch your first one.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="pb-3 font-medium">Campaign</th>
                    <th className="pb-3 font-medium">Template</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 text-right font-medium">Sent / Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recentCampaigns.map((c) => (
                    <tr key={c._id}>
                      <td className="py-3 font-medium">{c.name}</td>
                      <td className="py-3 text-slate-500 dark:text-slate-400">
                        {c.templateId?.name || '—'}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            statusColors[c.status] || statusColors.draft
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        {c.sentCount} / {c.totalRecipients}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
