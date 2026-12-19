import nodemailer, { type SendMailOptions, type Transporter } from 'nodemailer';
import type { Firestore } from 'firebase-admin/firestore';
import { getSmtpEnv, type ResolvedSmtpEnv } from './env.ts';
import { FieldValue } from './firebaseAdmin.ts';
import { sanitizeSingleLineHeaderValue, hasHeaderInjection } from './security.ts';
import {
  buildBusinessNotificationEmail,
  buildCustomerAcknowledgementEmail,
  buildSmtpDiagnosticEmail,
  type LeadEmailPayload,
} from './emailTemplates.ts';

export interface SmtpConfigSummary {
  configured: boolean;
  hostConfigured: boolean;
  port: number;
  secure: boolean;
  userConfigured: boolean;
  passConfigured: boolean;
  fromConfigured: boolean;
  notificationRecipientConfigured: boolean;
  missingKeys: string[];
}

export function getSmtpConfigSummary(): SmtpConfigSummary {
  const env = getSmtpEnv();
  return {
    configured: env.configured,
    hostConfigured: Boolean(env.host),
    port: env.port,
    secure: env.secure,
    userConfigured: Boolean(env.user),
    passConfigured: Boolean(env.pass),
    fromConfigured: Boolean(env.fromEmail),
    notificationRecipientConfigured: Boolean(env.notificationEmail),
    missingKeys: env.missingKeys,
  };
}

function createTransporter(env: ResolvedSmtpEnv): Transporter {
  return nodemailer.createTransport({
    host: env.host,
    port: env.port,
    secure: env.secure,
    auth: {
      user: env.user,
      pass: env.pass,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

function isTransientNetworkError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  return ['ETIMEDOUT', 'ECONNECTION', 'ECONNRESET', 'ESOCKET', 'EAI_AGAIN'].includes(code);
}

async function sendWithTransientRetry(
  transporter: Transporter,
  mailOptions: SendMailOptions
): Promise<{
  ok: boolean;
  messageId?: string;
  accepted: string[];
  rejected: string[];
  attemptCount: number;
  errorSummary?: string;
}> {
  let attemptCount = 0;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    attemptCount = attempt;
    try {
      const info = await transporter.sendMail(mailOptions);
      return {
        ok: true,
        messageId: typeof info.messageId === 'string' ? info.messageId : undefined,
        accepted: Array.isArray(info.accepted) ? info.accepted.map(String) : [],
        rejected: Array.isArray(info.rejected) ? info.rejected.map(String) : [],
        attemptCount,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 1 && isTransientNetworkError(err)) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      break;
    }
  }

  const rawMessage = lastError instanceof Error ? lastError.message : 'SMTP delivery failed.';
  const sanitizedError = rawMessage.slice(0, 240);
  return {
    ok: false,
    accepted: [],
    rejected: [],
    attemptCount,
    errorSummary: sanitizedError,
  };
}

export interface EmailDispatchResult {
  overallStatus: 'sent' | 'partial' | 'failed';
  businessStatus: 'sent' | 'failed';
  customerStatus: 'sent' | 'failed';
  errorSummary?: string;
}

export async function dispatchLeadEmails(
  db: Firestore,
  payload: LeadEmailPayload
): Promise<EmailDispatchResult> {
  const summary = getSmtpConfigSummary();
  const env = getSmtpEnv();
  const nowIso = new Date().toISOString();

  if (!summary.configured) {
    const missingMsg = `SMTP not configured (${summary.missingKeys.join(', ')}).`;
    await Promise.all([
      db.collection('emailLogs').add({
        leadId: payload.leadId,
        leadCollection: payload.leadCollection,
        referenceNumber: payload.referenceNumber,
        kind: 'business_notification',
        recipientEmail: env.notificationEmail || 'unconfigured',
        subject: `New Enquiry | Gulihar Estates | ${payload.referenceNumber}`,
        status: 'failed',
        accepted: [],
        rejected: [],
        attemptCount: 0,
        errorSummary: missingMsg,
        createdAt: nowIso,
        timestamp: FieldValue.serverTimestamp(),
      }),
      db.collection('emailLogs').add({
        leadId: payload.leadId,
        leadCollection: payload.leadCollection,
        referenceNumber: payload.referenceNumber,
        kind: 'customer_acknowledgement',
        recipientEmail: payload.email,
        subject: `Thank You for Contacting Gulihar Estates | ${payload.referenceNumber}`,
        status: 'failed',
        accepted: [],
        rejected: [],
        attemptCount: 0,
        errorSummary: missingMsg,
        createdAt: nowIso,
        timestamp: FieldValue.serverTimestamp(),
      }),
      db
        .collection(payload.leadCollection)
        .doc(payload.leadId)
        .set(
          {
            emailNotification: {
              overallStatus: 'failed',
              businessStatus: 'failed',
              customerStatus: 'failed',
              lastAttemptAt: nowIso,
              errorSummary: missingMsg,
            },
          },
          { merge: true }
        ),
    ]).catch((logErr) => console.error('Email config log warning:', logErr));

    return {
      overallStatus: 'failed',
      businessStatus: 'failed',
      customerStatus: 'failed',
      errorSummary: missingMsg,
    };
  }

  const transporter = createTransporter(env);
  const fromAddress = `"${env.fromName.replace(/"/g, '')}" <${env.fromEmail}>`;

  const bizMail = buildBusinessNotificationEmail(payload);
  const custMail = buildCustomerAcknowledgementEmail(payload);
  const safeReplyTo =
    !hasHeaderInjection(payload.email) && payload.email ? payload.email : undefined;

  const [bizOutcome, custOutcome] = await Promise.allSettled([
    sendWithTransientRetry(transporter, {
      from: fromAddress,
      to: env.notificationEmail,
      replyTo: safeReplyTo,
      subject: sanitizeSingleLineHeaderValue(bizMail.subject, 200),
      html: bizMail.html,
      text: bizMail.text,
    }),
    sendWithTransientRetry(transporter, {
      from: fromAddress,
      to: payload.email,
      replyTo: env.notificationEmail,
      subject: sanitizeSingleLineHeaderValue(custMail.subject, 200),
      html: custMail.html,
      text: custMail.text,
    }),
  ]);

  const bizResult =
    bizOutcome.status === 'fulfilled'
      ? bizOutcome.value
      : {
          ok: false,
          accepted: [],
          rejected: [env.notificationEmail],
          attemptCount: 1,
          errorSummary: 'Business notification promise rejected.',
        };

  const custResult =
    custOutcome.status === 'fulfilled'
      ? custOutcome.value
      : {
          ok: false,
          accepted: [],
          rejected: [payload.email],
          attemptCount: 1,
          errorSummary: 'Customer acknowledgement promise rejected.',
        };

  const businessStatus: 'sent' | 'failed' = bizResult.ok ? 'sent' : 'failed';
  const customerStatus: 'sent' | 'failed' = custResult.ok ? 'sent' : 'failed';
  const overallStatus: 'sent' | 'partial' | 'failed' =
    bizResult.ok && custResult.ok
      ? 'sent'
      : bizResult.ok || custResult.ok
        ? 'partial'
        : 'failed';

  const errors = [
    bizResult.errorSummary ? `Business: ${bizResult.errorSummary}` : '',
    custResult.errorSummary ? `Customer: ${custResult.errorSummary}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  await Promise.all([
    db.collection('emailLogs').add({
      leadId: payload.leadId,
      leadCollection: payload.leadCollection,
      referenceNumber: payload.referenceNumber,
      kind: 'business_notification',
      recipientEmail: env.notificationEmail,
      subject: bizMail.subject,
      status: businessStatus,
      messageId: bizResult.messageId || null,
      accepted: bizResult.accepted,
      rejected: bizResult.rejected,
      attemptCount: bizResult.attemptCount,
      errorSummary: bizResult.errorSummary || null,
      createdAt: nowIso,
      timestamp: FieldValue.serverTimestamp(),
    }),
    db.collection('emailLogs').add({
      leadId: payload.leadId,
      leadCollection: payload.leadCollection,
      referenceNumber: payload.referenceNumber,
      kind: 'customer_acknowledgement',
      recipientEmail: payload.email,
      subject: custMail.subject,
      status: customerStatus,
      messageId: custResult.messageId || null,
      accepted: custResult.accepted,
      rejected: custResult.rejected,
      attemptCount: custResult.attemptCount,
      errorSummary: custResult.errorSummary || null,
      createdAt: nowIso,
      timestamp: FieldValue.serverTimestamp(),
    }),
    db
      .collection(payload.leadCollection)
      .doc(payload.leadId)
      .set(
        {
          emailNotification: {
            overallStatus,
            businessStatus,
            customerStatus,
            lastAttemptAt: nowIso,
            errorSummary: errors || null,
          },
        },
        { merge: true }
      ),
  ]).catch((err) => console.error('Failed persisting email delivery logs:', err));

  return {
    overallStatus,
    businessStatus,
    customerStatus,
    errorSummary: errors || undefined,
  };
}

export async function dispatchSmtpTestEmail(
  db: Firestore,
  requestedByEmail: string
): Promise<{
  ok: boolean;
  recipientEmail: string;
  messageId?: string;
  errorSummary?: string;
}> {
  const summary = getSmtpConfigSummary();
  const env = getSmtpEnv();
  const nowIso = new Date().toISOString();

  if (!summary.configured) {
    return {
      ok: false,
      recipientEmail: env.notificationEmail || 'unconfigured',
      errorSummary: `SMTP configuration incomplete: missing ${summary.missingKeys.join(', ')}.`,
    };
  }

  const transporter = createTransporter(env);
  const fromAddress = `"${env.fromName.replace(/"/g, '')}" <${env.fromEmail}>`;
  const testMail = buildSmtpDiagnosticEmail(requestedByEmail);

  const result = await sendWithTransientRetry(transporter, {
    from: fromAddress,
    to: env.notificationEmail,
    subject: testMail.subject,
    html: testMail.html,
    text: testMail.text,
  });

  await db
    .collection('emailLogs')
    .add({
      leadId: 'smtp-diagnostic',
      leadCollection: 'enquiries',
      referenceNumber: 'SMTP-TEST',
      kind: 'admin_test',
      recipientEmail: env.notificationEmail,
      subject: testMail.subject,
      status: result.ok ? 'sent' : 'failed',
      messageId: result.messageId || null,
      accepted: result.accepted,
      rejected: result.rejected,
      attemptCount: result.attemptCount,
      errorSummary: result.errorSummary || null,
      createdAt: nowIso,
      timestamp: FieldValue.serverTimestamp(),
    })
    .catch((err) => console.error('Failed logging SMTP diagnostic test:', err));

  return {
    ok: result.ok,
    recipientEmail: env.notificationEmail,
    messageId: result.messageId,
    errorSummary: result.errorSummary,
  };
}
