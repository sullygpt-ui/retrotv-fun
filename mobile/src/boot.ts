/**
 * Everything that has to happen before the first render.
 *
 * Saves are restored from the native mirror first: <Game> reads localStorage in
 * an effect, so a mirror restored after mount would be a frame too late and the
 * player would watch a finished game reset itself.
 */
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { initFrameCache } from "./frames";
import { syncReminder } from "./notifications";
import { loadSettings, type AppSettings } from "./settings";
import { backfillMirror, installStorageMirror, restoreMirroredSaves } from "./storage";

export async function boot(): Promise<AppSettings> {
  installStorageMirror();

  const [settings] = await Promise.all([
    loadSettings(),
    restoreMirroredSaves(),
    initFrameCache(),
  ]);

  // First launch after this feature shipped: make the streak already on the
  // device durable now, not after the next game.
  backfillMirror();

  if (Capacitor.isNativePlatform()) {
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    // Reinstalling clears scheduled notifications, so re-arm from settings.
    void syncReminder(settings);
    void SplashScreen.hide().catch(() => {});
  }

  return settings;
}
