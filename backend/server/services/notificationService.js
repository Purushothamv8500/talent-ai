import { getDb } from '../db.js';
import crypto from 'crypto';

export async function createNotification(userId, type, title, message, relatedId = null) {
  try {
    const db = await getDb();
    const id = crypto.randomUUID();
    const result = await db.run(
      'INSERT INTO notifications (id, user_id, type, title, message, related_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, userId, type, title, message, relatedId, new Date().toISOString()]
    );
    return { success: true, notificationId: id };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
}

export async function getNotificationsForUser(userId) {
  try {
    const db = await getDb();
    const notifications = await db.all('SELECT * FROM notifications WHERE user_id = ?', [userId]);
    return notifications;
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

export async function markNotificationAsRead(notificationId) {
  try {
    const db = await getDb();
    await db.run('UPDATE notifications SET read = ? WHERE id = ?', [true, notificationId]);
    return { success: true };
  } catch (error) {
    console.error('Error marking notification read:', error);
    return { success: false, error: error.message };
  }
}
