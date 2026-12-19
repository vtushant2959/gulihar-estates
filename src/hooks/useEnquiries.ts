import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth.ts';
import { fetchAllLeadsAdmin } from '../services/crmService.ts';
import type { Lead } from '../types/index.ts';
import { canManageLeads } from '../utils/rbac.ts';

/**
 * Authenticated Admin CRM leads hook.
 * Never queries Firestore unless an active admin with CRM permissions is signed in.
 */
export function useEnquiries() {
  const { adminUser, authReady } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const authorized = Boolean(adminUser && canManageLeads(adminUser.role));

  const refresh = useCallback(async () => {
    if (!authorized) {
      setLeads([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllLeadsAdmin();
      setLeads(data);
    } catch (err) {
      console.error('Failed to load CRM leads:', err);
      setError('Unable to load enquiries and sell-property leads from Firestore.');
    } finally {
      setLoading(false);
    }
  }, [authorized]);

  useEffect(() => {
    if (!authReady) return;
    if (!authorized) {
      setLeads([]);
      return;
    }
    void refresh();
  }, [authReady, authorized, refresh]);

  return { leads, setLeads, loading, error, refresh };
}
