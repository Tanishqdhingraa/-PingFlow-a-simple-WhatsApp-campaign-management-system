import React, { useEffect, useState } from 'react';
import {
  Plus,
  Play,
  Pause,
  Trash2,
  Eye,
  Pencil,
  Calendar,
  Send,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { Modal } from '../components/Modal';
import { TemplateItem } from './Templates';

interface ContactItem {
  _id: string;
  name: string;
  phoneNumber: string;
  consent: boolean;
}

interface CampaignItem {
  _id: string;
  name: string;
  templateId?: TemplateItem;
  customMessage?: string;
  contactIds: string[];
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed';
  scheduledAt: string | null;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
}

interface MessageLogItem {
  _id: string;
  contactName: string;
  phoneNumber: string;
  renderedMessage: string;
  status: 'queued' | 'sent' | 'failed';
  attempts: number;
  whatsappMessageId?: string;
  error?: string;
}

const statusBadges: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  running: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  paused: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
};

export function Campaigns() {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CampaignItem | null>(null);
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');
  const [saving, setSaving] = useState(false);

  // Logs modal
  const [logsModalOpen, setLogsModalOpen] = useState(false);
  const [logsTitle, setLogsTitle] = useState('');
  const [logs, setLogs] = useState<MessageLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cData, tData, contactData] = await Promise.all([
        apiRequest<CampaignItem[]>('/api/campaigns'),
        apiRequest<TemplateItem[]>('/api/templates'),
        apiRequest<ContactItem[]>('/api/contacts?consent=true'),
      ]);
      setCampaigns(cData);
      setTemplates(tData.filter((t) => t.isApproved));
      setContacts(contactData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTemplateId(templates[0]?._id || '');
    setCustomMessage('');
    setSelectedContactIds(contacts.map((c) => c._id));
    setScheduledAt('');
    setModalOpen(true);
  };

  const openEdit = (c: CampaignItem) => {
    setEditing(c);
    setName(c.name);
    setTemplateId(c.templateId?._id || templates[0]?._id || '');
    setCustomMessage(c.customMessage || '');
    setSelectedContactIds(c.contactIds || []);
    setScheduledAt(c.scheduledAt ? new Date(c.scheduledAt).toISOString().slice(0, 16) : '');
    setModalOpen(true);
  };

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllContacts = () => {
    if (selectedContactIds.length === contacts.length) {
      setSelectedContactIds([]);
    } else {
      setSelectedContactIds(contacts.map((c) => c._id));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        name,
        templateId,
        customMessage,
        contactIds: selectedContactIds,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      };
      if (editing) {
        await apiRequest(`/api/campaigns/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice('Campaign updated');
      } else {
        await apiRequest('/api/campaigns', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice('Campaign created');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleStart = async (id: string) => {
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>(`/api/campaigns/${id}/start`, {
        method: 'POST',
      });
      setNotice(res.message);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handlePause = async (id: string) => {
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>(`/api/campaigns/${id}/pause`, {
        method: 'POST',
      });
      setNotice(res.message);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this campaign and its message logs?')) return;
    try {
      await apiRequest(`/api/campaigns/${id}`, { method: 'DELETE' });
      setNotice('Campaign deleted');
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openLogs = async (c: CampaignItem) => {
    setLogsTitle(c.name);
    setLogsModalOpen(true);
    setLoadingLogs(true);
    try {
      const data = await apiRequest<MessageLogItem[]>(`/api/campaigns/${c._id}/logs`);
      setLogs(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const selectedTemplate = templates.find((t) => t._id === templateId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Campaigns</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create, schedule, start, pause, and track WhatsApp promotional campaigns.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                <th className="px-5 py-3.5 font-medium">Campaign</th>
                <th className="px-5 py-3.5 font-medium">Template</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 font-medium">Schedule</th>
                <th className="px-5 py-3.5 font-medium">Progress</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading campaigns...
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No campaigns yet. Click "New Campaign" to create one.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <div className="font-medium">{c.name}</div>
                      {c.customMessage && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {c.customMessage}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {c.templateId?.name || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          statusBadges[c.status] || statusBadges.draft
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {c.scheduledAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(c.scheduledAt).toLocaleString()}
                        </span>
                      ) : (
                        'Immediate'
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        {c.sentCount} sent
                      </span>
                      {' • '}
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        {c.failedCount} failed
                      </span>
                      {' / '}
                      {c.totalRecipients}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {c.status === 'running' ? (
                          <button
                            onClick={() => handlePause(c._id)}
                            title="Pause Campaign"
                            className="rounded-lg p-1.5 text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-950/40"
                          >
                            <Pause className="h-4 w-4" />
                          </button>
                        ) : (
                          c.status !== 'completed' && (
                            <button
                              onClick={() => handleStart(c._id)}
                              title="Start / Resume Campaign"
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              <Play className="h-4 w-4" />
                            </button>
                          )
                        )}
                        <button
                          onClick={() => openLogs(c)}
                          title="View Delivery Logs"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {c.status !== 'running' && (
                          <button
                            onClick={() => openEdit(c)}
                            title="Edit Campaign"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(c._id)}
                          title="Delete Campaign"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Campaign Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Campaign' : 'Create Campaign'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Campaign Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. New Year Promo"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Approved WhatsApp Template
            </label>
            {templates.length === 0 ? (
              <p className="text-xs text-rose-600">
                No approved templates found. Approve a template in the Templates page first.
              </p>
            ) : (
              <select
                required
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
              >
                {templates.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.language})
                  </option>
                ))}
              </select>
            )}
            {selectedTemplate && (
              <div className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                <span className="font-semibold">Template Preview:</span> {selectedTemplate.body}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Campaign Note / Promotional Summary (optional)
            </label>
            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Internal note about this promotional campaign"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Schedule Date & Time (leave blank to launch manually)
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium">
                Select Consented Contacts ({selectedContactIds.length} selected)
              </label>
              <button
                type="button"
                onClick={toggleAllContacts}
                className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {selectedContactIds.length === contacts.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-800">
              {contacts.length === 0 ? (
                <p className="p-3 text-center text-xs text-slate-500">
                  No contacts with marketing consent found.
                </p>
              ) : (
                contacts.map((contact) => (
                  <label
                    key={contact._id}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedContactIds.includes(contact._id)}
                        onChange={() => toggleContact(contact._id)}
                        className="h-4 w-4 rounded accent-emerald-600"
                      />
                      <span>{contact.name}</span>
                    </div>
                    <span className="font-mono text-xs text-slate-500">
                      +{contact.phoneNumber}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || templates.length === 0 || selectedContactIds.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Campaign'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Message Logs Modal */}
      <Modal
        open={logsModalOpen}
        title={`Message Logs — ${logsTitle}`}
        onClose={() => setLogsModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        {loadingLogs ? (
          <div className="py-6 text-center text-sm text-slate-500">Loading logs...</div>
        ) : logs.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No messages queued yet. Start the campaign to queue messages in RabbitMQ.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                  <th className="pb-2.5 font-medium">Contact</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Attempts</th>
                  <th className="pb-2.5 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="py-2.5">
                      <div className="font-medium">{log.contactName}</div>
                      <div className="font-mono text-xs text-slate-500">+{log.phoneNumber}</div>
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          log.status === 'sent'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : log.status === 'failed'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs">{log.attempts}</td>
                    <td className="py-2.5 text-xs text-slate-500 dark:text-slate-400">
                      {log.error || log.whatsappMessageId || 'Waiting in queue'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
