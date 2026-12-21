/**
 * The daily reminder.
 *
 * A local notification, not a push: the puzzle for every future day is already
 * derivable on the device, so there is nothing a server would need to tell it.
 * That means no APNs certificates, no backend, and no player data leaving the
 * phone.
 *
 * One repeating notification at a chosen local hour. The text can't mention the
 * show — a notification that spoils the puzzle would be worse than none.
 */
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { AppSettings } from "./settings";

const REMINDER_ID = 1;

export type ReminderState = "on" | "off" | "denied" | "unsupported";

/** Make the scheduled reminder match the settings. Safe to call repeatedly. */
export async function syncReminder(settings: AppSettings): Promise<ReminderState> {
  if (!Capacitor.isNativePlatform()) return "unsupported";

  try {
    // Rescheduling the same id replaces it, but cancelling first keeps a
    // changed hour from leaving the old one behind on older iOS versions.
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    if (!settings.reminder) return "off";

    let granted = (await LocalNotifications.checkPermissions()).display === "granted";
    if (!granted) {
      granted = (await LocalNotifications.requestPermissions()).display === "granted";
    }
    if (!granted) return "denied";

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: "📺 Tonight's feature presentation",
          body: "A new RetroTV puzzle is on. Six frames, six guesses.",
          schedule: {
            on: { hour: settings.reminderHour, minute: 0 },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    });
    return "on";
  } catch {
    return "unsupported";
  }
}
