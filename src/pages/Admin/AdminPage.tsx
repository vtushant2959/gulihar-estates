import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  RefreshCw,
  Shield,
  Sliders,
  Users,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { useAuth } from '../../hooks/useAuth';
import { usePageSeo } from '../../hooks/usePageSeo';
import {
  canAccessModule,
  getRoleDisplayLabel,
  type AdminModule,
} from '../../utils/rbac';
import { BrandLogo } from '../../components/common/BrandLogo';
import { AdminBlogPanel } from './AdminBlogPanel';
import { AdminContentPanel } from './AdminContentPanel';
import { AdminLeadsPanel } from './AdminLeadsPanel';
import { AdminPropertiesPanel } from './AdminPropertiesPanel';
import { AdminSeoPanel } from './AdminSeoPanel';
import { AdminTaxonomyPanel } from './AdminTaxonomyPanel';
import { AdminUsersPanel } from './AdminUsersPanel';

export function AdminPage() {
  usePageSeo({
    path: '/admin',
    title: 'Admin Console | Gulihar Estates',
    description: 'Secure CMS, property inventory, and CRM console for Gulihar Estates.',
    noIndex: true,
  });

  const {
    adminUser,
    authReady,
    authLoading,
    authError,
    login,
    logout,
    resetPassword,
    clearAuthError,
  } = useAuth();

  const {
    properties,
    locations,
    categories,
    leads,
    articles,
    refreshAdminData,
    initializeDefaultTaxonomy,
  } = useEstate();

  const [activeTab, setActiveTab] = useState<AdminModule>('overview');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [showResetMode, setShowResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetFeedback, setResetFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  const [refreshing, setRefreshing] = useState(false);
  const [seedingTaxonomy, setSeedingTaxonomy] = useState(false);
  const [adminBanner, setAdminBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const allNavItems: { id: AdminModule; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    useMemo(
      () => [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'properties', label: 'Properties', icon: Building2 },
        { id: 'taxonomy', label: 'Locations & Categories', icon: MapPin },
        { id: 'leads', label: 'Leads & CRM', icon: Inbox },
        { id: 'content', label: 'Website CMS', icon: Sliders },
        { id: 'blog', label: 'Insights & Blog', icon: FileText },
        { id: 'seo', label: 'SEO & Metadata', icon: Globe },
        { id: 'admins', label: 'Admin Users', icon: Users },
      ],
      []
    );

  const permittedNavItems = useMemo(() => {
    if (!adminUser) return [];
    return allNavItems.filter((item) => canAccessModule(adminUser.role, item.id));
  }, [adminUser, allNavItems]);

  // Keep active tab inside user's RBAC permissions
  useEffect(() => {
    if (adminUser && !canAccessModule(adminUser.role, activeTab)) {
      setActiveTab('overview');
    }
  }, [adminUser, activeTab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearAuthError();
    if (!email.trim() || !password) {
      setFormError('Enter your authorized admin email address and password.');
      return;
    }
    const res = await login(email.trim(), password);
    if (!res.ok) {
      setFormError(res.error || 'Authentication failed.');
    } else {
      setPassword('');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetFeedback(null);
    if (!resetEmail.trim()) {
      setResetFeedback({ ok: false, message: 'Enter your registered admin email address.' });
      return;
    }
    setResetBusy(true);
    const res = await resetPassword(resetEmail.trim());
    setResetFeedback(res);
    setResetBusy(false);
  };

  const handleRefreshData = async () => {
    setRefreshing(true);
    setAdminBanner(null);
    try {
      await refreshAdminData();
      setAdminBanner({ type: 'ok', text: 'Live Firestore inventory, CMS, and CRM records refreshed.' });
    } catch {
      setAdminBanner({ type: 'err', text: 'Unable to refresh live data.' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleInitTaxonomy = async () => {
    setSeedingTaxonomy(true);
    setAdminBanner(null);
    const res = await initializeDefaultTaxonomy();
    if (res.ok) {
      setAdminBanner({
        type: 'ok',
        text: 'Default NCR locations and property categories have been written to Firestore.',
      });
    } else {
      setAdminBanner({
        type: 'err',
        text: res.error || 'Unable to initialize default taxonomy.',
      });
    }
    setSeedingTaxonomy(false);
  };

  // Loading gate before Firebase Auth resolves persisted session
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#171917] text-[#F5F2EA] flex items-center justify-center px-6">
        <div className="flex flex-col items-center gap-5 text-center">
          <BrandLogo size="lg" surface="dark" priority />
          <Loader2 className="w-6 h-6 animate-spin text-[#B79A69]" />
          <p className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#C9C2B3]">
            Verifying Firebase Admin Session
          </p>
        </div>
      </div>
    );
  }

  // Unauthenticated or unauthorized: show clean Firebase Email/Password Sign-In
  if (!adminUser) {
    const displayedError = formError || authError;

    return (
      <div className="min-h-screen bg-[#171917] text-[#F5F2EA] flex items-center justify-center px-6 py-24">
        <div className="w-full max-w-md border border-[#F5F2EA]/15 bg-[#1F221F] p-8 md:p-10 space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center pb-1">
              <Link to="/" aria-label="Gulihar Estates Home">
                <BrandLogo size="lg" surface="dark" priority />
              </Link>
            </div>
            <div className="inline-flex items-center gap-2 border border-[#B79A69]/35 px-3 py-1 text-[#B79A69]">
              {showResetMode ? <KeyRound className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span className="font-mono text-[10px] tracking-[0.24em] uppercase">
                Administration Console
              </span>
            </div>
            <h1 className="font-serif text-3xl text-[#F5F2EA] font-light">
              {showResetMode ? 'Reset Admin Password' : 'Authorized Sign In'}
            </h1>
            <p className="text-xs text-[#C9C2B3] leading-relaxed">
              {showResetMode
                ? 'Enter your registered Firebase admin email to receive a password reset link.'
                : 'Sign in with your verified Gulihar Estates Firebase Authentication account.'}
            </p>
          </div>

          {!showResetMode ? (
            <form onSubmit={handleLogin} className="space-y-4" autoComplete="on">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#C9C2B3] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@guliharestates.in"
                  className="w-full bg-[#171917] border border-[#F5F2EA]/18 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#7A7E75] focus:border-[#B79A69] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#C9C2B3] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-[#171917] border border-[#F5F2EA]/18 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#7A7E75] focus:border-[#B79A69] focus:outline-none"
                />
              </div>

              {displayedError && (
                <div className="border border-red-400/35 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-300" />
                  <span>{displayedError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#B79A69] text-[#171917] py-3.5 text-xs font-medium uppercase tracking-[0.24em] hover:bg-[#CBB080] transition-colors disabled:opacity-60"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authLoading ? 'Authenticating...' : 'Sign In to Console'}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetMode(true);
                    setResetEmail(email);
                    setResetFeedback(null);
                  }}
                  className="text-xs text-[#C9C2B3] hover:text-[#B79A69] transition-colors"
                >
                  Forgot password?
                </button>
                <Link
                  to="/"
                  className="text-xs text-[#C9C2B3] hover:text-[#F5F2EA] transition-colors"
                >
                  Return to Website
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#C9C2B3] mb-1.5"
                >
                  Registered Admin Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@guliharestates.in"
                  className="w-full bg-[#171917] border border-[#F5F2EA]/18 px-4 py-3 text-sm text-[#F5F2EA] placeholder:text-[#7A7E75] focus:border-[#B79A69] focus:outline-none"
                />
              </div>

              {resetFeedback && (
                <div
                  className={`border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                    resetFeedback.ok
                      ? 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
                      : 'border-red-400/35 bg-red-950/40 text-red-200'
                  }`}
                >
                  {resetFeedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{resetFeedback.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={resetBusy}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#B79A69] text-[#171917] py-3.5 text-xs font-medium uppercase tracking-[0.24em] hover:bg-[#CBB080] transition-colors disabled:opacity-60"
              >
                {resetBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Password Reset Email
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowResetMode(false);
                  setResetFeedback(null);
                }}
                className="w-full text-center text-xs text-[#C9C2B3] hover:text-[#F5F2EA] pt-1"
              >
                Back to Sign In
              </button>
            </form>
          )}

          <div className="border-t border-[#F5F2EA]/10 pt-4 text-[11px] text-[#7A7E75] leading-relaxed">
            Access is restricted to active administrators provisioned in Firebase Authentication and
            verified against the Firestore <code className="text-[#C9C2B3]">admins</code> registry.
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = properties.filter((p) => p.published).length;
  const sellLeadsCount = leads.filter(
    (l) => l.leadCollection === 'sellPropertyLeads' || l.enquiryType === 'SELL PROPERTY LEAD'
  ).length;
  const newLeadsCount = leads.filter((l) => l.status === 'New').length;
  const publishedArticlesCount = articles.filter((a) => a.published).length;

  return (
    <div className="min-h-screen bg-[#F5F2EA] text-[#171917] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-[#171917] text-[#F5F2EA] shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#F5F2EA]/10">
        <div>
          <div className="p-6 border-b border-[#F5F2EA]/10">
            <Link to="/" aria-label="Gulihar Estates Home" className="block group">
              <BrandLogo size="md" surface="dark" priority />
              <span className="mt-3 block font-mono text-[9px] tracking-[0.24em] uppercase text-[#B79A69]">
                Firebase Production Console
              </span>
            </Link>
            <div className="mt-4 pt-3 border-t border-[#F5F2EA]/10">
              <p className="text-xs text-[#F5F2EA] truncate">{adminUser.name}</p>
              <p className="text-[11px] text-[#C9C2B3] truncate">{adminUser.email}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 border border-[#B79A69]/40 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#B79A69]">
                <Shield className="w-3 h-3" />
                {getRoleDisplayLabel(adminUser.role)}
              </span>
            </div>
          </div>

          <nav className="p-3 space-y-1" aria-label="Admin Navigation">
            {permittedNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-left text-xs uppercase tracking-[0.18em] transition-colors ${
                    active
                      ? 'bg-[#B79A69] text-[#171917] font-medium'
                      : 'text-[#C9C2B3] hover:bg-[#F5F2EA]/8 hover:text-[#F5F2EA]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.id === 'leads' && newLeadsCount > 0 && (
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 ${
                        active ? 'bg-[#171917] text-[#F5F2EA]' : 'bg-[#B79A69] text-[#171917]'
                      }`}
                    >
                      {newLeadsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#F5F2EA]/10 space-y-2">
          <Link
            to="/"
            className="w-full inline-flex items-center justify-between px-4 py-2.5 text-xs uppercase tracking-[0.18em] text-[#C9C2B3] hover:text-[#F5F2EA] border border-[#F5F2EA]/15"
          >
            View Live Website
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void handleRefreshData()}
            disabled={refreshing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-[#C9C2B3] hover:text-[#F5F2EA] border border-[#F5F2EA]/15 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Live Data
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-red-200 hover:bg-red-950/40 border border-red-400/25 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 lg:p-12 overflow-y-auto">
        {adminBanner && (
          <div
            className={`mb-6 border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
              adminBanner.type === 'ok'
                ? 'border-emerald-700/25 bg-emerald-50 text-emerald-900'
                : 'border-red-700/25 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {adminBanner.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{adminBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminBanner(null)}
              className="text-xs uppercase tracking-[0.16em] opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
                  Executive Overview
                </span>
                <h1 className="mt-2 font-serif text-4xl text-[#171917] font-light">
                  Gulihar Estates Control Center
                </h1>
                <p className="mt-2 text-sm text-[#4A4E48]">
                  Live Firebase Firestore, Cloud Storage, and Role-Based CRM connected to project{' '}
                  <code className="font-mono text-xs text-[#171917]">gulihar-estates</code>.
                </p>
              </div>

              {adminUser.role === 'SUPER_ADMIN' && (
                <button
                  type="button"
                  onClick={() => void handleInitTaxonomy()}
                  disabled={seedingTaxonomy}
                  className="inline-flex items-center gap-2 border border-[#171917]/20 bg-white px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] text-[#171917] hover:border-[#171917] transition-colors disabled:opacity-50"
                >
                  {seedingTaxonomy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Database className="w-3.5 h-3.5 text-[#B79A69]" />
                  )}
                  Initialize Default NCR Taxonomy
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <div className="border border-[#171917]/12 bg-white p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                  Published Properties
                </p>
                <p className="mt-3 font-serif text-4xl text-[#171917]">
                  {publishedCount}
                  <span className="text-lg text-[#7A7E75]"> / {properties.length}</span>
                </p>
                <p className="mt-2 text-xs text-[#4A4E48]">
                  Live listings synced in Firestore
                </p>
              </div>

              <div className="border border-[#171917]/12 bg-white p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                  Active Locations
                </p>
                <p className="mt-3 font-serif text-4xl text-[#171917]">
                  {locations.filter((l) => l.enabled).length}
                </p>
                <p className="mt-2 text-xs text-[#4A4E48]">
                  Across {categories.length} property categories
                </p>
              </div>

              <div className="border border-[#171917]/12 bg-white p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                  CRM Leads
                </p>
                <p className="mt-3 font-serif text-4xl text-[#171917]">{leads.length}</p>
                <p className="mt-2 text-xs text-[#4A4E48]">
                  {newLeadsCount} new · {sellLeadsCount} sell property leads
                </p>
              </div>

              <div className="border border-[#171917]/12 bg-white p-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#7A7E75]">
                  Published Insights
                </p>
                <p className="mt-3 font-serif text-4xl text-[#171917]">
                  {publishedArticlesCount}
                  <span className="text-lg text-[#7A7E75]"> / {articles.length}</span>
                </p>
                <p className="mt-2 text-xs text-[#4A4E48]">Editorial articles live</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {canAccessModule(adminUser.role, 'leads') && (
                <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-[#171917]">Recent Enquiries & Mandates</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('leads')}
                      className="text-xs uppercase tracking-[0.18em] text-[#B79A69] hover:text-[#171917]"
                    >
                      Open CRM
                    </button>
                  </div>
                  {leads.length === 0 ? (
                    <p className="text-sm text-[#4A4E48] py-4">
                      No leads submitted yet. Enquiries from public forms and Sell Your Property appear here in real time.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#171917]/10">
                      {leads.slice(0, 5).map((lead) => (
                        <div key={lead.id} className="py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#171917] truncate">
                              {lead.fullName}
                            </p>
                            <p className="text-xs text-[#7A7E75] truncate">
                              {lead.enquiryType} · {lead.location || 'Delhi NCR'}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 bg-[#F5F2EA] text-[#171917]">
                            {lead.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
                <h2 className="font-serif text-2xl text-[#171917]">Quick Actions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {canAccessModule(adminUser.role, 'properties') && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('properties')}
                      className="text-left border border-[#171917]/15 p-4 hover:border-[#171917] transition-colors"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                        Inventory
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#171917]">
                        Add / Edit Property
                      </p>
                    </button>
                  )}
                  {canAccessModule(adminUser.role, 'taxonomy') && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('taxonomy')}
                      className="text-left border border-[#171917]/15 p-4 hover:border-[#171917] transition-colors"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                        Geography
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#171917]">
                        Manage Locations
                      </p>
                    </button>
                  )}
                  {canAccessModule(adminUser.role, 'content') && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('content')}
                      className="text-left border border-[#171917]/15 p-4 hover:border-[#171917] transition-colors"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                        Brand CMS
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#171917]">
                        Edit Website Copy
                      </p>
                    </button>
                  )}
                  {canAccessModule(adminUser.role, 'seo') && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('seo')}
                      className="text-left border border-[#171917]/15 p-4 hover:border-[#171917] transition-colors"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B79A69]">
                        Search Visibility
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#171917]">
                        Configure SEO & Meta
                      </p>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'properties' && canAccessModule(adminUser.role, 'properties') && (
          <AdminPropertiesPanel />
        )}
        {activeTab === 'taxonomy' && canAccessModule(adminUser.role, 'taxonomy') && (
          <AdminTaxonomyPanel />
        )}
        {activeTab === 'leads' && canAccessModule(adminUser.role, 'leads') && <AdminLeadsPanel />}
        {activeTab === 'content' && canAccessModule(adminUser.role, 'content') && (
          <AdminContentPanel />
        )}
        {activeTab === 'blog' && canAccessModule(adminUser.role, 'blog') && <AdminBlogPanel />}
        {activeTab === 'seo' && canAccessModule(adminUser.role, 'seo') && <AdminSeoPanel />}
        {activeTab === 'admins' && canAccessModule(adminUser.role, 'admins') && (
          <AdminUsersPanel />
        )}
      </main>
    </div>
  );
}
