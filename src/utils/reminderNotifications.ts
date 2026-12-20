import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { stableNotificationId } from './notificationIds';

/** Cancel the OS notifications that belong to one alarm (first and optional second dose). */
export async function cancelAlarmNotifications(alarm: { id: string }): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: stableNotificationId(alarm.id, 0) }, { id: stableNotificationId(alarm.id, 1) }],
    });
  } catch {
    // Notifications are optional; never block the UI.
  }
}

/** Cancel every pending Tibb notification, e.g. after the account is wiped. */
export async function cancelAllTibbNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
  } catch {
    // Notifications are optional; never block the UI.
  }
}
