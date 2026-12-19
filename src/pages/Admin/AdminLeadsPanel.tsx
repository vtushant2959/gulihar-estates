import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Mail,
  MessageSquarePlus,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { fetchPrivateStorageBlob } from '../../lib/storage';
import {
  fetchLeadActivitiesAdmin,
  retryLeadEmailNotification,
} from '../../services/crmService';
import type {
  Lead,
  LeadActivity,
  LeadPriority,
  LeadStatus,
  PrivateDocumentAsset,
} from '../../types';
import { leadsToCsv } from '../../utils/propertyFilters';

const STATUS_OPTIONS: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Follow-up Required',
  'Site Visit Scheduled',
  'Negotiation',
  'Converted',
  'Closed',
  'Lost',
];

const PRIORITY_OPTIONS: LeadPriority[] = ['Urgent', 'High', 'Normal', 'Low'];

const ASSIGNEE_OPTIONS = ['Unassigned', 'Sunil Gulihar', 'Satvik Gulihar', 'Advisory Desk'];

export function AdminLeadsPanel() {
  const { leads, leadsLoading, leadsError, updateLead, addLeadNote, deleteLead, refreshAdminData } =
    useEstate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [retryingEmail, setRetryingEmail] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<{
    name: string;
    contentType: string;
    objectUrl: string;
  } | null>(null);
  const [docLoadingPath, setDocLoadingPath] = useState<string | null>(null);
  const [confirmDeleteLead, setConfirmDeleteLead] = useState<Lead | null>(null);

  const contactCounts = useMemo(() => {
    const phones = new Map<string, number>();
    const emails = new Map<string, number>();
    for (const lead of leads) {
      const pKey = lead.phone.replace(/\D/g, '').slice(-10);
      if (pKey.length >= 10) phones.set(pKey, (phones.get(pKey) || 0) + 1);
      const eKey = lead.email.trim().toLowerCase();
      if (eKey) emails.set(eKey, (emails.get(eKey) || 0) + 1);
    }
    return { phones, emails };
  }, [leads]);

  const getDuplicateCount = (lead: Lead): number => {
    const pKey = lead.phone.replace(/\D/g, '').slice(-10);
    const eKey = lead.email.trim().toLowerCase();
    return Math.max(
      pKey ? contactCounts.phones.get(pKey) || 1 : 1,
      eKey ? contactCounts.emails.get(eKey) || 1 : 1
    );
  };

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (statusFilter !== 'All' && l.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && (l.priority || 'Normal') !== priorityFilter) return false;
      if (typeFilter === 'SELL' && l.enquiryType !== 'SELL PROPERTY LEAD') return false;
      if (typeFilter === 'ENQUIRY' && l.enquiryType === 'SELL PROPERTY LEAD') return false;
      if (
        typeFilter === 'AI' &&
        l.leadSourceChannel !== 'AI Assistant' &&
        !(l.source || '').toLowerCase().startsWith('ai-assistant')
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          l.fullName.toLowerCase().includes(q) ||
          l.phone.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          (l.referenceNumber || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, statusFilter, priorityFilter, typeFilter, search]);

  const selectedLead: Lead | null = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || filteredLeads[0] || null,
    [leads, selectedLeadId, filteredLeads]
  );

  // Clean up ephemeral blob URL on unmount or preview close
  useEffect(() => {
    return () => {
      if (previewDoc?.objectUrl) {
        URL.revokeObjectURL(previewDoc.objectUrl);
      }
    };
  }, [previewDoc]);

  useEffect(() => {
    if (!previewDoc && !confirmDeleteLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (previewDoc) {
        URL.revokeObjectURL(previewDoc.objectUrl);
        setPreviewDoc(null);
      } else if (confirmDeleteLead && !saving) {
        setConfirmDeleteLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc, confirmDeleteLead, saving]);

  // Fetch activity audit timeline when selected lead changes
  useEffect(() => {
    let active = true;
    if (!selectedLead) {
      setActivities([]);
      return;
    }
    setActivitiesLoading(true);
    fetchLeadActivitiesAdmin(selectedLead.id)
      .then((list) => {
        if (active) setActivities(list);
      })
      .finally(() => {
        if (active) setActivitiesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedLead?.id, selectedLead?.updatedAt]);

  const handleUpdateField = async (
    updates: Partial<Pick<Lead, 'status' | 'priority' | 'assignedTo' | 'followUpDate'>>
  ) => {
    if (!selectedLead) return;
    setSaving(true);
    setFeedback(null);
    const res = await updateLead(selectedLead.id, updates);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to update lead.' });
    } else {
      setFeedback({ type: 'ok', text: 'Lead updated and recorded in activity log.' });
      const refreshed = await fetchLeadActivitiesAdmin(selectedLead.id);
      setActivities(refreshed);
    }
  };

  const handleRetryEmail = async (lead: Lead) => {
    const col =
      lead.leadCollection === 'sellPropertyLeads' || lead.enquiryType === 'SELL PROPERTY LEAD'
        ? 'sellPropertyLeads'
        : 'enquiries';
    setRetryingEmail(true);
    setFeedback(null);
    const res = await retryLeadEmailNotification(lead.id, col);
    setRetryingEmail(false);
    if (!res.ok) {
      setFeedback({
        type: 'err',
        text: res.error || 'Email retry failed. Verify Gmail SMTP configuration on server.',
      });
    } else {
      setFeedback({
        type: 'ok',
        text: `Notification emails re-dispatched (status: ${res.overallStatus || 'sent'}).`,
      });
      await refreshAdminData();
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    setSaving(true);
    setFeedback(null);
    const res = await addLeadNote(selectedLead.id, noteInput.trim());
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to add note.' });
    } else {
      setNoteInput('');
      setFeedback({ type: 'ok', text: 'Internal note saved to Firestore.' });
      const refreshed = await fetchLeadActivitiesAdmin(selectedLead.id);
      setActivities(refreshed);
    }
  };

  const handleDeleteLead = async (lead: Lead) => {
    setSaving(true);
    setFeedback(null);
    const res = await deleteLead(lead.id);
    setSaving(false);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Unable to delete lead.' });
    } else {
      setSelectedLeadId(null);
      setFeedback({
        type: 'ok',
        text: 'Lead record and any attached private Storage files have been removed.',
      });
    }
  };

  const handleOpenPrivateAsset = async (
    asset: PrivateDocumentAsset,
    mode: 'view' | 'download'
  ) => {
    setDocLoadingPath(asset.storagePath);
    setFeedback(null);
    try {
      const blob = await fetchPrivateStorageBlob(asset.storagePath);
      const objectUrl = URL.createObjectURL(blob);

      if (mode === 'download') {
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = asset.name || 'document';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      } else {
        if (previewDoc?.objectUrl) {
          URL.revokeObjectURL(previewDoc.objectUrl);
        }
        setPreviewDoc({
          name: asset.name,
          contentType: asset.contentType || blob.type,
          objectUrl,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to retrieve private file from Cloud Storage. Verify Storage rules and your admin role.',
      });
    } finally {
      setDocLoadingPath(null);
    }
  };

  const handleExportCsv = () => {
    const csv = leadsToCsv(filteredLeads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gulihar-estates-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Firebase CRM & Private Mandate Desk
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Leads, Enquiries & Activity History
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Manage enquiries and confidential Sell Your Property submissions with admin-only private document access.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredLeads.length === 0}
          className="inline-flex items-center gap-2 border border-[#171917]/20 bg-white px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-[#171917] hover:border-[#171917] disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV ({filteredLeads.length})
        </button>
      </div>

      {leadsError && (
        <div className="border border-red-700/25 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{leadsError}</span>
        </div>
      )}

      {feedback && (
        <div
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

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white border border-[#171917]/12 p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A7E75] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email, reference..."
            className="w-full border border-[#171917]/15 pl-9 pr-3 py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by pipeline stage"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white"
        >
          <option value="All">All Lead Stages</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white"
        >
          <option value="All">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p} Priority
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by lead source"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-[#171917]/15 px-3 py-2 text-sm text-[#171917] bg-white"
        >
          <option value="All">All Lead Sources</option>
          <option value="ENQUIRY">Buyer / Rental / General Enquiries</option>
          <option value="SELL">Sell Your Property Mandates</option>
          <option value="AI">AI Assistant Qualified Leads</option>
        </select>
      </div>

      {leadsLoading ? (
        <div className="border border-[#171917]/12 bg-white p-12 flex items-center justify-center gap-2 text-sm text-[#4A4E48]">
          <Loader2 className="w-4 h-4 animate-spin text-[#B79A69]" />
          Loading encrypted CRM records from Firestore...
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="border border-[#171917]/12 bg-white p-12 text-center space-y-2">
          <p className="font-serif text-2xl text-[#171917]">No CRM leads yet</p>
          <p className="text-sm text-[#4A4E48]">
            Submitted website enquiries and Sell Your Property mandates will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Lead List */}
          <div className="xl:col-span-5 border border-[#171917]/12 bg-white divide-y divide-[#171917]/10 max-h-[760px] overflow-y-auto">
            {filteredLeads.map((lead) => {
              const active = selectedLead?.id === lead.id;
              const isSell =
                lead.leadCollection === 'sellPropertyLeads' ||
                lead.enquiryType === 'SELL PROPERTY LEAD';
              const dupCount = getDuplicateCount(lead);
              const prio = lead.priority || 'Normal';
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => setSelectedLeadId(lead.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    active ? 'bg-[#F5F2EA] border-l-2 border-l-[#B79A69]' : 'hover:bg-[#F5F2EA]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-[#171917] truncate">
                          {lead.fullName}
                        </p>
                        {dupCount > 1 && (
                          <span className="shrink-0 font-mono text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-900">
                            {dupCount}x
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4A4E48] truncate">
                        {lead.phone} · {lead.location || 'Delhi NCR'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] px-2 py-0.5 bg-[#171917]/8 text-[#171917]">
                        {lead.status}
                      </span>
                      {(prio === 'Urgent' || prio === 'High') && (
                        <span
                          className={`font-mono text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 ${
                            prio === 'Urgent'
                              ? 'bg-red-100 text-red-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {prio}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#7A7E75]">
                    <span
                      className={`font-mono text-[9px] uppercase tracking-[0.14em] ${
                        isSell ? 'text-[#8E703E]' : 'text-[#4A4E48]'
                      }`}
                    >
                      {isSell ? 'SELL MANDATE' : lead.enquiryType}
                      {(lead.leadSourceChannel === 'AI Assistant' ||
                        (lead.source || '').toLowerCase().startsWith('ai-assistant')) &&
                        ' · AI'}
                    </span>
                    <span>{new Date(lead.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Lead Inspector */}
          {selectedLead && (
            <div className="xl:col-span-7 border border-[#171917]/12 bg-white p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#171917]/10 pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#B79A69]">
                    {selectedLead.referenceNumber || selectedLead.id} · {selectedLead.enquiryType}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl text-[#171917]">
                    {selectedLead.fullName}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[#4A4E48]">
                    <a
                      href={`tel:${selectedLead.phone}`}
                      className="inline-flex items-center gap-1 hover:text-[#171917]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#B79A69]" />
                      {selectedLead.phone}
                    </a>
                    {selectedLead.email && <span>{selectedLead.email}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmDeleteLead(selectedLead)}
                  className="inline-flex items-center gap-1.5 border border-red-700/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Lead
                </button>
              </div>

              {/* Pipeline Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Pipeline Status
                  </label>
                  <select
                    disabled={saving}
                    value={selectedLead.status}
                    onChange={(e) =>
                      void handleUpdateField({ status: e.target.value as LeadStatus })
                    }
                    className="w-full border border-[#171917]/15 bg-[#F5F2EA]/50 px-3 py-2 text-sm text-[#171917]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Priority
                  </label>
                  <select
                    disabled={saving}
                    value={selectedLead.priority || 'Normal'}
                    onChange={(e) =>
                      void handleUpdateField({ priority: e.target.value as LeadPriority })
                    }
                    className="w-full border border-[#171917]/15 bg-[#F5F2EA]/50 px-3 py-2 text-sm text-[#171917]"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    Assigned Advisor
                  </label>
                  <select
                    disabled={saving}
                    value={selectedLead.assignedTo || 'Unassigned'}
                    onChange={(e) => void handleUpdateField({ assignedTo: e.target.value })}
                    className="w-full border border-[#171917]/15 bg-[#F5F2EA]/50 px-3 py-2 text-sm text-[#171917]"
                  >
                    {ASSIGNEE_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1">
                    <Calendar className="w-3 h-3 inline mr-1" />
                    Follow-Up Date
                  </label>
                  <input
                    type="date"
                    disabled={saving}
                    value={selectedLead.followUpDate || ''}
                    onChange={(e) => void handleUpdateField({ followUpDate: e.target.value })}
                    className="w-full border border-[#171917]/15 bg-[#F5F2EA]/50 px-3 py-2 text-sm text-[#171917]"
                  />
                </div>
              </div>

              {/* Enquiry / Mandate Details */}
              <div className="bg-[#F5F2EA]/70 border border-[#171917]/10 p-4 space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="font-mono uppercase text-[10px] text-[#7A7E75] block">
                      Location
                    </span>
                    <span className="text-[#171917]">{selectedLead.location || 'Not specified'}</span>
                  </div>
                  <div>
                    <span className="font-mono uppercase text-[10px] text-[#7A7E75] block">
                      Budget / Expected Price
                    </span>
                    <span className="text-[#171917]">{selectedLead.budget || 'Not specified'}</span>
                  </div>
                  {selectedLead.interestedProperty && (
                    <div className="sm:col-span-2">
                      <span className="font-mono uppercase text-[10px] text-[#7A7E75] block">
                        Referenced Property
                      </span>
                      <span className="text-[#171917]">{selectedLead.interestedProperty}</span>
                    </div>
                  )}
                </div>

                {selectedLead.message && (
                  <div className="pt-2 border-t border-[#171917]/10">
                    <span className="font-mono uppercase text-[10px] text-[#7A7E75] block mb-1">
                      Client Message
                    </span>
                    <p className="text-sm text-[#171917] whitespace-pre-line">
                      {selectedLead.message}
                    </p>
                  </div>
                )}

                {(selectedLead.leadSourceChannel ||
                  selectedLead.siteVisitDetails ||
                  selectedLead.aiSummary ||
                  selectedLead.preferredContactMethod ||
                  selectedLead.timeline) && (
                  <div className="pt-3 border-t border-[#171917]/10 space-y-2 text-xs">
                    <span className="font-mono uppercase text-[10px] text-[#8E703E] block">
                      AI Qualification &amp; Visit Schedule Details
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#171917]">
                      {selectedLead.leadSourceChannel && (
                        <p>
                          <strong>Channel:</strong> {selectedLead.leadSourceChannel}
                        </p>
                      )}
                      {selectedLead.preferredContactMethod && (
                        <p>
                          <strong>Preferred Contact:</strong> {selectedLead.preferredContactMethod}
                          {selectedLead.preferredContactTime
                            ? ` (${selectedLead.preferredContactTime})`
                            : ''}
                        </p>
                      )}
                      {selectedLead.timeline && (
                        <p>
                          <strong>Timeline:</strong> {selectedLead.timeline}
                        </p>
                      )}
                      {selectedLead.siteVisitDetails && (
                        <p className="sm:col-span-2">
                          <strong>Site Visit Slot:</strong>{' '}
                          {selectedLead.siteVisitDetails.preferredDate || 'Flexible date'} ·{' '}
                          {selectedLead.siteVisitDetails.preferredTime || 'Flexible time'} ·{' '}
                          {selectedLead.siteVisitDetails.visitorCount || '2 Visitors'} (
                          {selectedLead.siteVisitDetails.confirmationStatus ||
                            'Pending Advisory Confirmation'}
                          )
                        </p>
                      )}
                    </div>
                    {selectedLead.aiSummary && (
                      <p className="text-[#4A4E48] bg-white border border-[#171917]/10 p-2.5">
                        <strong className="text-[#171917]">Conversation Summary:</strong>{' '}
                        {selectedLead.aiSummary}
                      </p>
                    )}
                  </div>
                )}

                {/* Attribution, Consent & Email Notification Status */}
                <div className="pt-3 border-t border-[#171917]/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="font-mono uppercase text-[10px] text-[#7A7E75] block mb-1">
                      Attribution &amp; Source
                    </span>
                    <p className="text-[#171917]">
                      Source:{' '}
                      {selectedLead.attribution?.utm_source ||
                        selectedLead.attribution?.firstTouchSource ||
                        selectedLead.source ||
                        'direct'}
                    </p>
                    {(selectedLead.attribution?.utm_campaign ||
                      selectedLead.attribution?.utm_medium) && (
                      <p className="text-[#4A4E48]">
                        Campaign: {selectedLead.attribution?.utm_campaign || 'none'} (
                        {selectedLead.attribution?.utm_medium || 'organic'})
                      </p>
                    )}
                    {selectedLead.attribution?.landingUrl && (
                      <p className="text-[#5A5952] truncate">
                        Landing: {selectedLead.attribution.landingUrl}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="font-mono uppercase text-[10px] text-[#7A7E75] block mb-1">
                      Consent &amp; Email Delivery
                    </span>
                    <p className="text-[#171917]">
                      Privacy: {selectedLead.consent?.privacyAccepted === false ? 'Not Recorded' : 'Accepted'} ·
                      Marketing: {selectedLead.consent?.marketingOptIn ? 'Opted In' : 'Declined'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 ${
                          selectedLead.emailNotification?.overallStatus === 'sent'
                            ? 'bg-emerald-100 text-emerald-900'
                            : selectedLead.emailNotification?.overallStatus === 'failed'
                              ? 'bg-red-100 text-red-900'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        <Mail className="w-3 h-3" />
                        Email: {selectedLead.emailNotification?.overallStatus || 'pending'}
                      </span>
                      <button
                        type="button"
                        disabled={retryingEmail}
                        onClick={() => void handleRetryEmail(selectedLead)}
                        className="inline-flex items-center gap-1 border border-[#171917]/20 bg-white px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA] disabled:opacity-50"
                      >
                        {retryingEmail ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3" />
                        )}
                        Retry Email
                      </button>
                    </div>
                  </div>
                </div>

                {selectedLead.sellDetails && (
                  <div className="pt-3 border-t border-[#171917]/10 space-y-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E703E]">
                      Seller Property Submission
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#171917]">
                      <p>
                        <strong>Category:</strong> {selectedLead.sellDetails.propertyCategory} ·{' '}
                        {selectedLead.sellDetails.propertySubcategory}
                      </p>
                      <p>
                        <strong>Area:</strong> {selectedLead.sellDetails.areaValue}{' '}
                        {selectedLead.sellDetails.areaUnit}
                      </p>
                      <p>
                        <strong>Ownership:</strong> {selectedLead.sellDetails.ownershipType}
                      </p>
                      <p>
                        <strong>Status:</strong> {selectedLead.sellDetails.currentStatus}
                      </p>
                      <p className="sm:col-span-2">
                        <strong>Address:</strong> {selectedLead.sellDetails.completeAddress}
                      </p>
                    </div>

                    {/* Authenticated Private Cloud Storage Assets */}
                    {((selectedLead.sellDetails.uploadedImages?.length || 0) > 0 ||
                      (selectedLead.sellDetails.privateDocuments?.length || 0) > 0) && (
                      <div className="border border-[#B79A69]/35 bg-white p-4 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#171917]">
                          <Lock className="w-3.5 h-3.5 text-[#B79A69]" />
                          Private Cloud Storage Files (Admin-Only Access)
                        </div>

                        <div className="space-y-2">
                          {[
                            ...(selectedLead.sellDetails.uploadedImages || []).map((f) => ({
                              ...f,
                              kind: 'image' as const,
                            })),
                            ...(selectedLead.sellDetails.privateDocuments || []).map((f) => ({
                              ...f,
                              kind: 'document' as const,
                            })),
                          ].map((asset) => {
                            const isLoading = docLoadingPath === asset.storagePath;
                            return (
                              <div
                                key={asset.id || asset.storagePath}
                                className="flex flex-wrap items-center justify-between gap-2 border border-[#171917]/10 px-3 py-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {asset.kind === 'image' ? (
                                    <ImageIcon className="w-3.5 h-3.5 text-[#B79A69] shrink-0" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5 text-[#B79A69] shrink-0" />
                                  )}
                                  <span className="truncate text-[#171917]">{asset.name}</span>
                                  <span className="font-mono text-[10px] text-[#7A7E75]">
                                    ({Math.max(1, Math.round(asset.sizeBytes / 1024))} KB)
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={() => void handleOpenPrivateAsset(asset, 'view')}
                                    className="inline-flex items-center gap-1 border border-[#171917]/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA] disabled:opacity-50"
                                  >
                                    {isLoading ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Eye className="w-3 h-3" />
                                    )}
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={() => void handleOpenPrivateAsset(asset, 'download')}
                                    className="inline-flex items-center gap-1 border border-[#171917]/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA] disabled:opacity-50"
                                  >
                                    <Download className="w-3 h-3" />
                                    Download
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Internal Notes */}
              <div className="space-y-3">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#4A4E48]">
                  Internal Advisory Notes ({selectedLead.notes.length})
                </h4>
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add confidential CRM follow-up note..."
                    className="flex-1 border border-[#171917]/15 px-3.5 py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving || !noteInput.trim()}
                    className="inline-flex items-center gap-1.5 bg-[#171917] text-[#F5F2EA] px-4 py-2 text-xs uppercase tracking-[0.18em] disabled:opacity-50"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    Add Note
                  </button>
                </form>

                {selectedLead.notes.length > 0 && (
                  <ul className="space-y-2">
                    {selectedLead.notes.map((n, i) => (
                      <li
                        key={i}
                        className="border-l-2 border-[#B79A69] bg-[#F5F2EA]/60 px-3 py-2 text-xs text-[#171917]"
                      >
                        {n}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Lead Activity Audit Timeline */}
              <div className="space-y-3 border-t border-[#171917]/10 pt-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#B79A69]" />
                  <h4 className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#4A4E48]">
                    Activity Audit Timeline
                  </h4>
                </div>
                {activitiesLoading ? (
                  <p className="text-xs text-[#7A7E75]">Loading activity log...</p>
                ) : activities.length === 0 ? (
                  <p className="text-xs text-[#7A7E75]">
                    No admin actions recorded yet for this lead. Status changes, assignments, and notes are logged automatically.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {activities.map((act) => (
                      <div
                        key={act.id}
                        className="border border-[#171917]/10 bg-[#F5F2EA]/40 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#7A7E75]">
                          <span>
                            {act.actorName} ({act.actorRole})
                          </span>
                          <span>{new Date(act.createdAt).toLocaleString('en-IN')}</span>
                        </div>
                        <p className="mt-1 text-[#171917]">{act.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ephemeral Private Document Preview Modal */}
      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-doc-title"
          className="fixed inset-0 z-50 bg-[#171917]/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl bg-[#F5F2EA] border border-[#171917]/20 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#171917]/10 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                  Confidential Owner Attachment
                </p>
                <p id="preview-doc-title" className="text-sm font-medium text-[#171917]">
                  {previewDoc.name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close document preview"
                onClick={() => {
                  URL.revokeObjectURL(previewDoc.objectUrl);
                  setPreviewDoc(null);
                }}
                className="p-1.5 text-[#4A4E48] hover:text-[#171917]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-white border border-[#171917]/10 flex items-center justify-center p-3">
              {previewDoc.contentType.startsWith('image/') ? (
                <img
                  src={previewDoc.objectUrl}
                  alt={previewDoc.name}
                  className="max-h-[64vh] w-auto object-contain"
                />
              ) : previewDoc.contentType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.objectUrl}
                  title={previewDoc.name}
                  className="w-full h-[64vh] border-0"
                />
              ) : (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#4A4E48]">
                    Inline preview is not supported for this document format ({previewDoc.contentType}).
                  </p>
                  <a
                    href={previewDoc.objectUrl}
                    download={previewDoc.name}
                    className="inline-flex items-center gap-2 bg-[#171917] text-[#F5F2EA] px-5 py-2.5 text-xs uppercase tracking-[0.2em]"
                  >
                    <Download className="w-4 h-4" />
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmDeleteLead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-lead-title"
          className="fixed inset-0 z-50 bg-[#171917]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#F5F2EA] border border-[#171917]/20 p-6 space-y-4">
            <h3 id="confirm-delete-lead-title" className="font-serif text-2xl text-[#171917]">
              Confirm Lead Deletion
            </h3>
            <p className="text-sm text-[#4A4E48] leading-relaxed">
              Permanently delete{' '}
              <strong className="text-[#171917]">{confirmDeleteLead.fullName}</strong> (
              {confirmDeleteLead.referenceNumber || confirmDeleteLead.id}) from Firestore? This
              action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 border-t border-[#171917]/12 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmDeleteLead(null)}
                className="border border-[#171917]/25 px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#171917]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const target = confirmDeleteLead;
                  setConfirmDeleteLead(null);
                  void handleDeleteLead(target);
                }}
                className="bg-red-700 text-white px-5 py-2 text-xs uppercase tracking-[0.18em] hover:bg-red-800 disabled:opacity-50"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
