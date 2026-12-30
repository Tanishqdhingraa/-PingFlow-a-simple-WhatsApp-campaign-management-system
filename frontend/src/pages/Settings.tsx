import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface SettingsStatus {
  whatsappConfigured: boolean;
  apiVersion: string;
  phoneNumberId: string;
  mongoConnected: boolean;
  rabbitMQConnected: boolean;
}

export function Settings() {
  const { user } = useAuth();
  const [status, setStatus] = useState<SettingsStatus | null>(null);

  useEffect(() => {
    apiRequest<SettingsStatus>('/api/settings').then(setStatus).catch(() => null);
  }, []);

  const StatusBadge = ({ ok, label }: { ok: boolean; label: string }) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        ok
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
      }`}
    >
      {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
      {label}
    </span>
  );

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          System connections and WhatsApp Cloud API configuration status.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-base font-semibold">Admin Account</h2>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Name:</span>{' '}
            <span className="font-medium">{user?.name}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Email:</span>{' '}
            <span className="font-medium">{user?.email}</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-base font-semibold">Service & Integration Status</h2>
        {!status ? (
          <p className="text-sm text-slate-500">Checking services...</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <span>MongoDB Database</span>
              <StatusBadge ok={status.mongoConnected} label={status.mongoConnected ? 'Connected' : 'Disconnected'} />
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <span>RabbitMQ Message Queue</span>
              <StatusBadge ok={status.rabbitMQConnected} label={status.rabbitMQConnected ? 'Connected' : 'Disconnected'} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div>WhatsApp Cloud API ({status.apiVersion})</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Phone Number ID: {status.phoneNumberId}
                </div>
              </div>
              <StatusBadge
                ok={status.whatsappConfigured}
                label={status.whatsappConfigured ? 'Configured' : 'Not Configured'}
              />
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-100/70 p-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        Credentials are managed via environment variables in <code className="font-mono">backend/.env</code>:
        <code className="ml-1 font-mono">WHATSAPP_PHONE_NUMBER_ID</code>,{' '}
        <code className="font-mono">WHATSAPP_ACCESS_TOKEN</code>,{' '}
        <code className="font-mono">MONGO_URI</code>, and <code className="font-mono">RABBITMQ_URL</code>.
      </div>
    </div>
  );
}
