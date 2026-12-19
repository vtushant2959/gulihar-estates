import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Shield,
  Terminal,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { buildAdminApiHeaders, buildApiUrl } from '../../lib/api';
import { fetchAdminUsersList } from '../../services/crmService';
import type { AdminAccountStatus, AdminRole, AdminUser } from '../../types';
import { getRoleDisplayLabel } from '../../utils/rbac';

const ROLE_OPTIONS: AdminRole[] = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'SALES_MANAGER'];
const STATUS_OPTIONS: AdminAccountStatus[] = ['active', 'disabled', 'pending'];

export function AdminUsersPanel() {
  const { adminUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formUid, setFormUid] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<AdminRole>('SALES_MANAGER');
  const [formStatus, setFormStatus] = useState<AdminAccountStatus>('active');
  const [editingUid, setEditingUid] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAdminUsersList();
      setUsers(list.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load admin accounts. Ensure you are signed in as SUPER_ADMIN.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const resetForm = () => {
    setFormUid('');
    setFormName('');
    setFormEmail('');
    setFormRole('SALES_MANAGER');
    setFormStatus('active');
    setEditingUid(null);
  };

  const handleEdit = (user: AdminUser) => {
    setEditingUid(user.uid);
    setFormUid(user.uid);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormStatus(user.status);
    setNotice(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!formUid.trim() || !formName.trim() || !formEmail.trim()) {
      setError('Firebase Auth UID, full name, and email address are all required.');
      return;
    }

    if (editingUid && editingUid === adminUser?.uid && formStatus !== 'active') {
      setError('You cannot disable your own active Super Admin account from this screen.');
      return;
    }

    setSaving(true);
    try {
      const headers = await buildAdminApiHeaders(true);
      const response = await fetch(buildApiUrl('/api/admin/roles'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          uid: formUid.trim(),
          name: formName.trim(),
          email: formEmail.trim().toLowerCase(),
          role: formRole,
          status: formStatus,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? ((await response.json()) as { ok?: boolean; error?: string; claimsSynced?: boolean })
        : null;

      if (!response.ok || !payload?.ok) {
        throw new Error(
          payload?.error ||
            'Unable to synchronize admin role via /api/admin/roles. Ensure Vercel Firebase Admin credentials are configured and you are signed in as SUPER_ADMIN.'
        );
      }

      setNotice(
        editingUid
          ? `Synchronized Firebase custom claims and Firestore role for ${formName.trim()}.`
          : `Provisioned admin role and synchronized Firebase custom claims for ${formName.trim()}.`
      );
      resetForm();
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save admin user record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
            Super Admin Governance
          </span>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
            Admin Users & Role-Based Access
          </h2>
          <p className="mt-1 text-sm text-[#4A4E48]">
            Manage Firestore role assignments across Super Admin, Admin, Content Manager, and Sales Manager accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAdmins()}
          disabled={loading}
          className="inline-flex items-center gap-2 border border-[#171917]/20 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] text-[#171917] hover:border-[#171917] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Directory
        </button>
      </div>

      <div className="border border-[#B79A69]/35 bg-[#F5F2EA] p-5 flex items-start gap-3">
        <Terminal className="w-5 h-5 text-[#B79A69] shrink-0 mt-0.5" />
        <div className="text-xs text-[#4A4E48] leading-relaxed space-y-1">
          <p className="font-medium text-[#171917]">
            Dual-Layer RBAC Verification (Firestore + Firebase Custom Claims)
          </p>
          <p>
            For maximum security, Firebase Authentication accounts should be provisioned with matching custom claims
            via the trusted CLI script (<code className="font-mono text-[#171917]">node scripts/provision-super-admin.mjs</code>)
            or the authenticated <code className="font-mono text-[#171917]">/api/admin/roles</code> Vercel endpoint.
            Disabling an account below immediately revokes Firestore and CMS access.
          </p>
        </div>
      </div>

      {error && (
        <div className="border border-red-700/25 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="border border-emerald-700/25 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Directory Table */}
        <div className="xl:col-span-7 border border-[#171917]/12 bg-white">
          <div className="px-6 py-4 border-b border-[#171917]/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#B79A69]" />
              <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#171917]">
                Registered Admin Accounts ({users.length})
              </span>
            </div>
          </div>

          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#4A4E48]">
              <Loader2 className="w-4 h-4 animate-spin text-[#B79A69]" />
              Loading admin directory from Firestore...
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4A4E48]">
              No admin user records found in Firestore <code className="font-mono">admins</code> collection.
            </div>
          ) : (
            <div className="divide-y divide-[#171917]/10">
              {users.map((u) => {
                const isSelf = u.uid === adminUser?.uid;
                return (
                  <div
                    key={u.uid}
                    className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F5F2EA]/50 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-[#171917]">
                          {u.name || 'Unnamed Admin'}
                        </p>
                        {isSelf && (
                          <span className="font-mono text-[9px] uppercase tracking-[0.18em] px-2 py-0.5 bg-[#171917] text-[#F5F2EA]">
                            Current Session
                          </span>
                        )}
                        <span
                          className={`font-mono text-[9px] uppercase tracking-[0.18em] px-2 py-0.5 ${
                            u.status === 'active'
                              ? 'bg-emerald-950/10 text-emerald-900'
                              : 'bg-red-950/10 text-red-900'
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A4E48]">{u.email}</p>
                      <p className="font-mono text-[10px] text-[#7A7E75] break-all">
                        UID: {u.uid}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 border border-[#171917]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#171917]">
                        <Shield className="w-3 h-3 text-[#B79A69]" />
                        {getRoleDisplayLabel(u.role)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleEdit(u)}
                        className="border border-[#171917]/20 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA] transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add / Edit Admin Record Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 border border-[#171917]/12 bg-white p-6 space-y-5 h-fit"
        >
          <div className="flex items-center justify-between border-b border-[#171917]/10 pb-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#B79A69]" />
              <h3 className="font-serif text-xl text-[#171917]">
                {editingUid ? 'Update Admin Access' : 'Register Admin Role Record'}
              </h3>
            </div>
            {editingUid && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-[#7A7E75] hover:text-[#171917]"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48] mb-1.5">
              Firebase Auth UID *
            </label>
            <input
              type="text"
              required
              disabled={Boolean(editingUid)}
              value={formUid}
              onChange={(e) => setFormUid(e.target.value)}
              placeholder="Paste UID from Firebase Auth Console"
              className="w-full border border-[#171917]/15 bg-[#F5F2EA]/40 px-3.5 py-2.5 text-sm font-mono text-[#171917] focus:border-[#171917] focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48] mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Satvik Gulihar"
              className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48] mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              placeholder="name@guliharestates.in"
              className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48] mb-1.5">
                RBAC Role
              </label>
              <select
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as AdminRole)}
                className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              >
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {getRoleDisplayLabel(role)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#4A4E48] mb-1.5">
                Account Status
              </label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as AdminAccountStatus)}
                className="w-full border border-[#171917]/15 bg-white px-3.5 py-2.5 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border border-[#171917]/10 bg-[#F5F2EA]/60 p-3.5 text-[11px] text-[#4A4E48] space-y-1">
            <p className="font-mono uppercase tracking-[0.16em] text-[#171917] text-[10px]">
              Role Capabilities
            </p>
            <p>• <strong>Super Admin</strong>: Full access + Admin Users + Taxonomy Init</p>
            <p>• <strong>Admin</strong>: Properties, Taxonomy, CRM Leads, CMS, Blog, SEO</p>
            <p>• <strong>Content Manager</strong>: CMS Content, Blog Insights, SEO</p>
            <p>• <strong>Sales Manager</strong>: Overview + CRM Leads & Private Docs</p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#171917] text-[#F5F2EA] py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#2A2D28] transition-colors disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {editingUid ? 'Save Role Changes' : 'Save Admin Role Record'}
          </button>
        </form>
      </div>
    </div>
  );
}
