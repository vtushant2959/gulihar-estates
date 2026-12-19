import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  dispatchAdminTestEmail,
  fetchEmailNotificationsAdmin,
  retryLeadEmailNotification,
  type AdminSmtpSummary,
} from '../../services/crmService';
import type { EmailLogRecord } from '../../types';

function formatIstTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function AdminNotificationsPanel() {
  const { adminUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [smtp, setSmtp] = useState<AdminSmtpSummary | null>(null);
  const [logs, setLogs] = useState<EmailLogRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'sent' | 'failed'>('all');
  const [filterKind, setFilterKind] = useState<string>('all');
  const [testingEmail, setTestingEmail] = useState(false);
  const [retryingKey, setRetryingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    const res = await fetchEmailNotificationsAdmin();
    setLoading(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to load notification logs.' });
      return;
    }
    setSmtp(res.smtp || null);
    setLogs(res.logs);
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setFeedback(null);
    const res = await dispatchAdminTestEmail();
    setTestingEmail(false);
    if (!res.ok) {
      setFeedback({
        type: 'err',
        text: res.error || 'SMTP diagnostic test failed. Verify server SMTP variables.',
      });
    } else {
      setFeedback({
        type: 'ok',
        text: `Test email dispatched via Gmail SSL/TLS to ${res.recipientEmail || 'guliharestates9@gmail.com'}.`,
      });
      await loadNotifications();
    }
  };

  const handleRetryLead = async (log: EmailLogRecord) => {
    if (!log.leadId || log.kind === 'admin_test') return;
    const key = `${log.leadCollection}:${log.leadId}`;
    setRetryingKey(key);
    setFeedback(null);
    const res = await retryLeadEmailNotification(log.leadId, log.leadCollection);
    setRetryingKey(null);
    if (!res.ok) {
      setFeedback({
        type: 'err',
        text: res.error || `Retry failed for reference ${log.referenceNumber}.`,
      });
    } else {
      setFeedback({
        type: 'ok',
        text: `Notification retry completed for ${log.referenceNumber} (status: ${res.overallStatus || 'sent'}).`,
      });
      await loadNotifications();
    }
  };

  const sentCount = useMemo(() => logs.filter((l) => l.status === 'sent').length, [logs]);
  const failedCount = useMemo(() => logs.filter((l) => l.status === 'failed').length, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (filterStatus !== 'all' && l.status !== filterStatus) return false;
      if (filterKind !== 'all' && l.kind !== filterKind) return false;
      return true;
    });
  }, [logs, filterStatus, filterKind]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Gmail SMTP Delivery &amp; Audit
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Email Notifications &amp; Delivery Logs
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Monitor server-side Gmail SSL/TLS delivery for advisory alerts and client acknowledgements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 border border-[#171917]/20 bg-white px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#171917] hover:border-[#171917] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {adminUser?.role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={() => void handleSendTestEmail()}
              disabled={testingEmail}
              className="inline-flex min-h-10 items-center gap-2 bg-[#171917] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#F5F2EA] hover:bg-[#343A31] disabled:opacity-50"
            >
              {testingEmail ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B79A69]" />
              ) : (
                <Send className="w-3.5 h-3.5 text-[#B79A69]" />
              )}
              {testingEmail ? 'Sending Test...' : 'Send Test Email'}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`border px-4 py-3 text-sm flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? 'border-emerald-700/25 bg-emerald-50 text-emerald-900'
              : 'border-red-700/25 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Non-Secret SMTP Configuration Health Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="border border-[#171917]/12 bg-white p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7A7E75]">
            SMTP Transport
          </p>
          <div className="mt-2 flex items-center gap-2">
            <ShieldCheck
              className={`w-4 h-4 ${smtp?.configured ? 'text-emerald-700' : 'text-amber-600'}`}
            />
            <span className="font-serif text-xl text-[#171917]">
              {smtp ? (smtp.configured ? 'Configured' : 'Missing SMTP_PASS') : 'Checking...'}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-[#5A5952] truncate">
            {smtp ? `${smtp.host}:${smtp.port} (${smtp.secure ? 'SSL/TLS' : 'STARTTLS'})` : 'smtp.gmail.com:465'}
          </p>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7A7E75]">
            Notification Inbox
          </p>
          <p className="mt-2 font-serif text-lg text-[#171917] truncate">
            {smtp?.notificationEmail || 'guliharestates9@gmail.com'}
          </p>
          <p className="mt-1.5 text-xs text-[#5A5952] truncate">
            Sender: {smtp?.fromEmail || 'guliharestates9@gmail.com'}
          </p>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7A7E75]">
            Delivered Emails
          </p>
          <p className="mt-2 font-serif text-3xl text-emerald-800 tabular-nums">{sentCount}</p>
          <p className="mt-1 text-xs text-[#5A5952]">Recent 100 audit records</p>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#7A7E75]">
            Failed / Retryable
          </p>
          <p className="mt-2 font-serif text-3xl text-[#171917] tabular-nums">{failedCount}</p>
          <p className="mt-1 text-xs text-[#5A5952]">Use Retry to re-dispatch</p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#171917]/12 bg-white p-4">
        <select
          aria-label="Filter by delivery status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'all' | 'sent' | 'failed')}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white"
        >
          <option value="all">All Delivery Statuses</option>
          <option value="sent">Delivered (Sent)</option>
          <option value="failed">Failed</option>
        </select>

        <select
          aria-label="Filter by email type"
          value={filterKind}
          onChange={(e) => setFilterKind(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white"
        >
          <option value="all">All Notification Types</option>
          <option value="business_notification">Business Lead Alert</option>
          <option value="customer_acknowledgement">Customer Confirmation</option>
          <option value="admin_test">SMTP Diagnostic Test</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="border border-[#171917]/12 bg-white overflow-x-auto">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#5A5952]">
            <Loader2 className="w-4 h-4 animate-spin text-[#B79A69]" />
            Loading SMTP audit logs...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Mail className="w-6 h-6 mx-auto text-[#B79A69]" />
            <p className="font-serif text-xl text-[#171917]">No matching email logs</p>
            <p className="text-xs text-[#5A5952]">
              Every public enquiry, sell mandate, and SMTP diagnostic email writes an immutable audit log here.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-[#171917]/12 bg-[#FAF8F3] font-mono text-[10px] uppercase tracking-[0.16em] text-[#5A5952]">
              <tr>
                <th className="px-4 py-3">Timestamp (IST)</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#171917]/10">
              {filteredLogs.map((log) => {
                const retryId = `${log.leadCollection}:${log.leadId}`;
                const busy = retryingKey === retryId;
                return (
                  <tr key={log.id} className="hover:bg-[#FAF8F3]/60">
                    <td className="px-4 py-3 text-[#5A5952] whitespace-nowrap">
                      {formatIstTimestamp(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#171917] whitespace-nowrap">
                      {log.referenceNumber}
                    </td>
                    <td className="px-4 py-3 text-[#171917]">
                      {log.kind === 'business_notification'
                        ? 'Business Alert'
                        : log.kind === 'customer_acknowledgement'
                          ? 'Client Confirmation'
                          : 'Admin Test'}
                    </td>
                    <td className="px-4 py-3 text-[#46453F] max-w-[220px] truncate">
                      {log.recipientEmail}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 ${
                          log.status === 'sent'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {log.status}
                      </span>
                      {log.errorSummary && (
                        <p className="mt-1 text-[11px] text-red-700 max-w-[220px] truncate">
                          {log.errorSummary}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {log.kind !== 'admin_test' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRetryLead(log)}
                          className="inline-flex items-center gap-1 border border-[#171917]/20 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA] disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
