/**
 * Sharing a result from inside the app.
 *
 * Swapped in for @/lib/share. Web Share inside a WKWebView is unreliable — it
 * needs a user gesture the bridge has often already consumed — so the app hands
 * the same text to the native sheet instead. A dismissed sheet is not a
 * failure: copying to the clipboard behind the player's back and announcing
 * "Copied!" would be worse than doing nothing.
 */
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { shareResult as webShareResult, type ShareOutcome } from "../../src/lib/share";

export { buildShareText } from "../../src/lib/share";
export type { ShareOutcome, ShareResult } from "../../src/lib/share";

export async function shareResult(text: string): Promise<ShareOutcome> {
  if (!Capacitor.isNativePlatform()) return webShareResult(text);
  try {
    const { value } = await Share.canShare();
    if (!value) return webShareResult(text);
    await Share.share({ text, dialogTitle: "Share your RetroTV result" });
    return "shared";
  } catch {
    return "shared";
  }
}
