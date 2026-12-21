/**
 * App settings, in Preferences so they survive a web view wipe like the saves.
 *
 * Preferences works on the web too (it falls back to localStorage), so the
 * bundle still runs in a desktop browser for development.
 */
import { Preferences } from "@capacitor/preferences";

export interface AppSettings {
  /** Daily "new puzzle" reminder. Off until the player asks for it. */
  reminder: boolean;
  /** Local hour, 0-23, to fire the reminder. */
  reminderHour: number;
  /** How many days ahead to keep frames on the device for offline play. */
  offlineDays: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  reminder: false,
  reminderHour: 9,
  offlineDays: 7,
};

const KEY = "app_settings";

export async function loadSettings(): Promise<AppSettings> {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (!value) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(value) as Partial<AppSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await Preferences.set({ key: KEY, value: JSON.stringify(settings) });
  } catch {
    /* the screen still reflects the change for this session */
  }
}
