import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiRequest } from '../api/client';

interface DashboardResponse {
  stats: {
    messagesSent: number;
    failedMessages: number;
    queuedMessages: number;
    totalCampaigns: number;
  };
  dailyAnalytics: Array<{ date: string; sent: number; failed: number }>;
  recentCampaigns: Array<{
    _id: string;
    name: string;
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    status: string;
  }>;
}

export function Analytics() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardResponse>('/api/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="text-sm text-slate-500">Loading analytics...</div>;
  }

  const totalAttempted = data.stats.messagesSent + data.stats.failedMessages;
  const deliveryRate =
    totalAttempted > 0 ? Math.round((data.stats.messagesSent / totalAttempted) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Simple delivery performance across your WhatsApp campaigns.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm text-slate-500 dark:text-slate-400">Delivery Rate</div>
          <div className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
            {deliveryRate}%
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm text-slate-500 dark:text-slate-400">Total Delivered</div>
          <div className="mt-2 text-3xl font-bold">{data.stats.messagesSent}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm text-slate-500 dark:text-slate-400">Total Failed</div>
          <div className="mt-2 text-3xl font-bold text-rose-600 dark:text-rose-400">
            {data.stats.failedMessages}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-base font-semibold">Last 7 Days Delivery Trend</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.dailyAnalytics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="sent" name="Sent" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
