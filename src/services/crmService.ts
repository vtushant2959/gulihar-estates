import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { buildAdminApiHeaders, buildApiUrl } from '../lib/api.ts';
import { db } from '../lib/firebase.ts';
import {
  COLLECTIONS,
  handleFirestoreError,
  nowServerTimestamp,
  OperationType,
  stripUndefined,
  toIsoString,
} from '../lib/firestore.ts';
import { deleteStorageObject } from '../lib/storage.ts';
import type {
  AdminAccountStatus,
  AdminRole,
  AdminUser,
  EmailLogRecord,
  Lead,
  LeadActivity,
  LeadPriority,
  LeadStatus,
} from '../types/index.ts';
import { sanitizePlainText } from '../utils/rbac.ts';

function mapLeadDoc(
  id: string,
  data: DocumentData,
  leadCollection: 'enquiries' | 'sellPropertyLeads'
): Lead {
  return {
    id,
    referenceNumber: data.referenceNumber ? String(data.referenceNumber) : undefined,
    leadCollection,
    fullName: String(data.fullName || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    enquiryType: data.enquiryType || (leadCollection === 'sellPropertyLeads' ? 'SELL PROPERTY LEAD' : 'General Enquiry'),
    interestedProperty: data.interestedProperty ? String(data.interestedProperty) : undefined,
    propertyId: data.propertyId ? String(data.propertyId) : undefined,
    propertyRefId: data.propertyRefId ? String(data.propertyRefId) : undefined,
    propertyType: data.propertyType ? String(data.propertyType) : undefined,
    location: String(data.location || ''),
    budget: String(data.budget || ''),
    message: String(data.message || ''),
    source: data.source ? String(data.source) : undefined,
    leadSourceChannel: data.leadSourceChannel ? String(data.leadSourceChannel) : undefined,
    preferredContactMethod: data.preferredContactMethod
      ? String(data.preferredContactMethod)
      : undefined,
    preferredContactTime: data.preferredContactTime
      ? String(data.preferredContactTime)
      : undefined,
    timeline: data.timeline ? String(data.timeline) : undefined,
    referencedPropertyIds: Array.isArray(data.referencedPropertyIds)
      ? data.referencedPropertyIds.map(String)
      : undefined,
    aiSummary: data.aiSummary ? String(data.aiSummary) : undefined,
    siteVisitDetails:
      data.siteVisitDetails && typeof data.siteVisitDetails === 'object'
        ? data.siteVisitDetails
        : undefined,
    sellDetails: data.sellDetails || undefined,
    status: (data.status as LeadStatus) || 'New',
    priority: (data.priority as LeadPriority) || 'Normal',
    assignedTo: String(data.assignedTo || 'Unassigned'),
    followUpDate: data.followUpDate ? String(data.followUpDate) : undefined,
    attribution:
      data.attribution && typeof data.attribution === 'object' ? data.attribution : undefined,
    consent: data.consent && typeof data.consent === 'object' ? data.consent : undefined,
    emailNotification:
      data.emailNotification && typeof data.emailNotification === 'object'
        ? data.emailNotification
        : undefined,
    notes: Array.isArray(data.notes) ? data.notes.map(String) : [],
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

/**
 * Authenticated Admin CRM: loads both `enquiries` and `sellPropertyLeads` sorted newest-first.
 */
export async function fetchAllLeadsAdmin(): Promise<Lead[]> {
  try {
    const [enqSnap, sellSnap] = await Promise.all([
      getDocs(query(collection(db, COLLECTIONS.enquiries), orderBy('createdAt', 'desc'), limit(250))),
      getDocs(
        query(collection(db, COLLECTIONS.sellPropertyLeads), orderBy('createdAt', 'desc'), limit(250))
      ),
    ]);

    const enqLeads = enqSnap.docs.map((d) => mapLeadDoc(d.id, d.data(), 'enquiries'));
    const sellLeads = sellSnap.docs.map((d) => mapLeadDoc(d.id, d.data(), 'sellPropertyLeads'));

    return [...enqLeads, ...sellLeads].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enquiries+sellPropertyLeads');
  }
}

/**
 * Real-time Admin CRM listener: subscribes to both `enquiries` and `sellPropertyLeads`
 * using Firestore `onSnapshot` so incoming leads appear live in the Admin Console.
 * Must only be invoked while an authorized SALES_MANAGER+ admin is signed in.
 */
export function subscribeAllLeadsAdmin(
  onUpdate: (leads: Lead[]) => void,
  onError: (err: unknown) => void
): () => void {
  let latestEnquiries: Lead[] = [];
  let latestSellLeads: Lead[] = [];

  const emitMerged = () => {
    const merged = [...latestEnquiries, ...latestSellLeads].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    onUpdate(merged);
  };

  const enqQuery = query(
    collection(db, COLLECTIONS.enquiries),
    orderBy('createdAt', 'desc'),
    limit(250)
  );
  const sellQuery = query(
    collection(db, COLLECTIONS.sellPropertyLeads),
    orderBy('createdAt', 'desc'),
    limit(250)
  );

  const unsubEnq = onSnapshot(
    enqQuery,
    (snap) => {
      latestEnquiries = snap.docs.map((d) => mapLeadDoc(d.id, d.data(), 'enquiries'));
      emitMerged();
    },
    (err) => {
      onError(err);
    }
  );

  const unsubSell = onSnapshot(
    sellQuery,
    (snap) => {
      latestSellLeads = snap.docs.map((d) => mapLeadDoc(d.id, d.data(), 'sellPropertyLeads'));
      emitMerged();
    },
    (err) => {
      onError(err);
    }
  );

  return () => {
    unsubEnq();
    unsubSell();
  };
}

export async function logLeadActivityAdmin(params: {
  leadId: string;
  leadCollection: 'enquiries' | 'sellPropertyLeads';
  action: LeadActivity['action'];
  summary: string;
  actor: AdminUser;
}): Promise<void> {
  try {
    await addDoc(collection(db, COLLECTIONS.leadActivities), {
      leadId: params.leadId,
      leadCollection: params.leadCollection,
      action: params.action,
      summary: sanitizePlainText(params.summary, 500),
      actorUid: params.actor.uid,
      actorName: sanitizePlainText(params.actor.name, 120),
      actorRole: params.actor.role,
      createdAt: nowServerTimestamp(),
    });
  } catch (err) {
    console.warn('Failed to log lead activity:', err);
  }
}

export async function fetchLeadActivitiesAdmin(leadId: string): Promise<LeadActivity[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.leadActivities),
      where('leadId', '==', leadId),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        leadId: String(data.leadId || leadId),
        leadCollection:
          data.leadCollection === 'sellPropertyLeads' ? 'sellPropertyLeads' : 'enquiries',
        action: data.action || 'NOTE_ADDED',
        summary: String(data.summary || ''),
        actorUid: String(data.actorUid || ''),
        actorName: String(data.actorName || 'Admin'),
        actorRole: (data.actorRole as AdminRole) || 'ADMIN',
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'failed-precondition') {
      const snap = await getDocs(
        query(collection(db, COLLECTIONS.leadActivities), where('leadId', '==', leadId), limit(50))
      );
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            leadId: String(data.leadId || leadId),
            leadCollection:
              data.leadCollection === 'sellPropertyLeads' ? 'sellPropertyLeads' : 'enquiries',
            action: data.action || 'NOTE_ADDED',
            summary: String(data.summary || ''),
            actorUid: String(data.actorUid || ''),
            actorName: String(data.actorName || 'Admin'),
            actorRole: (data.actorRole as AdminRole) || 'ADMIN',
            createdAt: toIsoString(data.createdAt),
          } satisfies LeadActivity;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    console.error('Failed to fetch lead activities:', err);
    return [];
  }
}

export async function updateLeadAdmin(
  lead: Lead,
  updates: Partial<Pick<Lead, 'status' | 'priority' | 'assignedTo' | 'followUpDate' | 'notes'>>,
  actor: AdminUser
): Promise<void> {
  const targetCol =
    lead.leadCollection === 'sellPropertyLeads' || lead.enquiryType === 'SELL PROPERTY LEAD'
      ? COLLECTIONS.sellPropertyLeads
      : COLLECTIONS.enquiries;

  const payload = stripUndefined({
    ...updates,
    updatedAt: nowServerTimestamp(),
  });

  try {
    await updateDoc(doc(db, targetCol, lead.id), payload);

    if (updates.status && updates.status !== lead.status) {
      await logLeadActivityAdmin({
        leadId: lead.id,
        leadCollection: targetCol,
        action: 'STATUS_CHANGED',
        summary: `Status changed from "${lead.status}" to "${updates.status}".`,
        actor,
      });
    }
    if (updates.priority && updates.priority !== (lead.priority || 'Normal')) {
      await logLeadActivityAdmin({
        leadId: lead.id,
        leadCollection: targetCol,
        action: 'STATUS_CHANGED',
        summary: `Priority updated from "${lead.priority || 'Normal'}" to "${updates.priority}".`,
        actor,
      });
    }
    if (updates.assignedTo && updates.assignedTo !== lead.assignedTo) {
      await logLeadActivityAdmin({
        leadId: lead.id,
        leadCollection: targetCol,
        action: 'ASSIGNED',
        summary: `Lead assigned to ${updates.assignedTo}.`,
        actor,
      });
    }
    if (updates.followUpDate !== undefined && updates.followUpDate !== lead.followUpDate) {
      await logLeadActivityAdmin({
        leadId: lead.id,
        leadCollection: targetCol,
        action: 'FOLLOW_UP_SET',
        summary: updates.followUpDate
          ? `Follow-up scheduled for ${updates.followUpDate}.`
          : 'Follow-up date cleared.',
        actor,
      });
    }
    if (updates.notes && updates.notes.length > lead.notes.length) {
      const latestNote = updates.notes[updates.notes.length - 1];
      await logLeadActivityAdmin({
        leadId: lead.id,
        leadCollection: targetCol,
        action: 'NOTE_ADDED',
        summary: `Internal note added: "${latestNote}"`,
        actor,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${targetCol}/${lead.id}`);
  }
}

export async function deleteLeadAdmin(lead: Lead): Promise<void> {
  const targetCol =
    lead.leadCollection === 'sellPropertyLeads' || lead.enquiryType === 'SELL PROPERTY LEAD'
      ? COLLECTIONS.sellPropertyLeads
      : COLLECTIONS.enquiries;

  try {
    const privatePaths: string[] = [];
    lead.sellDetails?.uploadedImages?.forEach((f) => {
      if (f.storagePath) privatePaths.push(f.storagePath);
    });
    lead.sellDetails?.privateDocuments?.forEach((f) => {
      if (f.storagePath) privatePaths.push(f.storagePath);
    });
    if (privatePaths.length > 0) {
      await Promise.allSettled(privatePaths.map((p) => deleteStorageObject(p)));
    }
    await deleteDoc(doc(db, targetCol, lead.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${targetCol}/${lead.id}`);
  }
}

// ============================================================================
// ADMIN USERS MANAGEMENT (SUPER_ADMIN)
// ============================================================================

export async function fetchAdminUsersList(): Promise<AdminUser[]> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.admins));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        role: (data.role as AdminRole) || 'SALES_MANAGER',
        status: (data.status as AdminAccountStatus) || 'disabled',
        emailVerified: Boolean(data.emailVerified),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        lastLogin: data.lastLogin ? toIsoString(data.lastLogin) : undefined,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTIONS.admins);
  }
}

export async function saveAdminUserRecord(params: {
  uid: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminAccountStatus;
  isNew?: boolean;
}): Promise<void> {
  const uid = params.uid.trim();
  if (!uid) throw new Error('Firebase Auth UID is required.');

  const payload = stripUndefined({
    uid,
    name: sanitizePlainText(params.name, 120),
    email: sanitizePlainText(params.email, 160).toLowerCase(),
    role: params.role,
    status: params.status,
    updatedAt: nowServerTimestamp(),
    ...(params.isNew ? { createdAt: nowServerTimestamp() } : {}),
  });

  try {
    await setDoc(doc(db, COLLECTIONS.admins, uid), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTIONS.admins}/${uid}`);
  }
}

// ============================================================================
// ADMIN EMAIL NOTIFICATIONS & SMTP LOGS (/api/admin/notifications)
// ============================================================================

export interface AdminSmtpSummary {
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  fromEmail: string;
  notificationEmail: string;
}

export async function fetchEmailNotificationsAdmin(): Promise<{
  ok: boolean;
  smtp?: AdminSmtpSummary;
  logs: EmailLogRecord[];
  error?: string;
}> {
  try {
    const headers = await buildAdminApiHeaders();
    const res = await fetch(buildApiUrl('/api/admin/notifications'), {
      method: 'GET',
      headers,
    });
    const data = (await res.json()) as {
      ok?: boolean;
      smtp?: AdminSmtpSummary;
      logs?: EmailLogRecord[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        logs: [],
        error: data.error || 'Unable to load email notification status.',
      };
    }
    return {
      ok: true,
      smtp: data.smtp,
      logs: Array.isArray(data.logs) ? data.logs : [],
    };
  } catch (err) {
    return {
      ok: false,
      logs: [],
      error: err instanceof Error ? err.message : 'Unable to reach notification service.',
    };
  }
}

export async function dispatchAdminTestEmail(): Promise<{
  ok: boolean;
  recipientEmail?: string;
  messageId?: string;
  error?: string;
}> {
  try {
    const headers = await buildAdminApiHeaders();
    const res = await fetch(buildApiUrl('/api/admin/notifications'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'test' }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      recipientEmail?: string;
      messageId?: string;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      recipientEmail: data.recipientEmail,
      messageId: data.messageId,
      error: data.error,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to dispatch test email.',
    };
  }
}

export async function retryLeadEmailNotification(
  leadId: string,
  leadCollection: 'enquiries' | 'sellPropertyLeads'
): Promise<{
  ok: boolean;
  overallStatus?: string;
  error?: string;
}> {
  try {
    const headers = await buildAdminApiHeaders();
    const res = await fetch(buildApiUrl('/api/admin/notifications'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ action: 'retry', leadId, leadCollection }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      overallStatus?: string;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      overallStatus: data.overallStatus,
      error: data.error,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to retry email notification.',
    };
  }
}
