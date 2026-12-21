/**
 * Keeping saves alive outside the web view.
 *
 * localStorage inside a WKWebView is not durable: iOS can clear it when the
 * device runs short on space, and the app installs on top of it. A streak is
 * the only thing a player accumulates here, so every save is mirrored into
 * UserDefaults through @capacitor/preferences — which rides along in iCloud
 * device backups — and read back at launch.
 *
 * localStorage stays the live copy. The mirror only fills in keys the web view
 * has lost, so a save can never be overwritten by a staler mirrored one.
 */
import { seedStorage, setStorageMirror } from "@/lib/gameState";
import { Preferences } from "@capacitor/preferences";

const PREFIX = "mirror:";

/** Copy every later save into Preferences, fire and forget. */
export function installStorageMirror(): void {
  setStorageMirror((key, value) => {
    void Preferences.set({ key: PREFIX + key, value }).catch(() => {
      /* nothing else to try; localStorage still has it */
    });
  });
}

/** Put mirrored saves back into a web view that has lost them. */
export async function restoreMirroredSaves(): Promise<number> {
  try {
    const { keys } = await Preferences.keys();
    const entries: Record<string, string> = {};
    for (const key of keys) {
      if (!key.startsWith(PREFIX)) continue;
      const { value } = await Preferences.get({ key });
      if (value !== null) entries[key.slice(PREFIX.length)] = value;
    }
    seedStorage(entries);
    return Object.keys(entries).length;
  } catch {
    return 0;
  }
}

/**
 * Mirror what's already in the web view.
 *
 * Covers the first launch after an update that adds the mirror: without it, a
 * player's existing streak would only become durable after their next game.
 */
export function backfillMirror(): void {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith("retrotv")) continue;
      const value = localStorage.getItem(key);
      if (value !== null) void Preferences.set({ key: PREFIX + key, value });
    }
  } catch {
    /* storage blocked — nothing to back up */
  }
}
