/**
 * Touch feedback for the one moment that earns it: a guess landing.
 *
 * Everything is best-effort — haptics are absent on web, on an iPad, and when
 * the player has turned system feedback off, and none of that should surface
 * as an error in the game.
 */
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

export function feedback(outcome: "right" | "wrong" | "lost"): void {
  if (!Capacitor.isNativePlatform()) return;
  const run = async () => {
    if (outcome === "right") await Haptics.notification({ type: NotificationType.Success });
    else if (outcome === "lost") await Haptics.notification({ type: NotificationType.Warning });
    else await Haptics.impact({ style: ImpactStyle.Light });
  };
  void run().catch(() => {
    /* no haptic engine, or the user has them switched off */
  });
}
