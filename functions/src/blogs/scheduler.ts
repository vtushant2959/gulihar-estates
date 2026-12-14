import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';

/**
 * Scheduled Cloud Function that automatically publishes editorial articles
 * marked with `status == 'Scheduled'`, `published == false`, and `scheduledAt <= now`.
 * Runs every 15 minutes in Asia/Kolkata timezone.
 */
export const publishScheduledBlogs = onSchedule(
  {
    schedule: 'every 15 minutes',
    region: 'asia-south1',
    timeZone: 'Asia/Kolkata',
    maxInstances: 1,
  },
  async () => {
    const db = admin.firestore();
    const nowIso = new Date().toISOString();

    const dueSnap = await db
      .collection('blogs')
      .where('status', '==', 'Scheduled')
      .where('published', '==', false)
      .where('scheduledAt', '<=', nowIso)
      .limit(100)
      .get();

    if (dueSnap.empty) {
      return;
    }

    const batch = db.batch();
    dueSnap.forEach((docSnap) => {
      batch.update(docSnap.ref, {
        status: 'Published',
        published: true,
        publishedAt: nowIso,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await batch.commit();
  }
);
