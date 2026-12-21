/**
 * The shareable result grid.
 *
 * Split from the button so the iOS app can hand the same text to the native
 * share sheet — it aliases `shareResult` to @capacitor/share, because Web Share
 * inside a WKWebView is unreliable. See mobile/src/share.ts.
 */
import { SKIP } from "./matching";

export interface ShareResult {
  guesses: string[];
  /** Guess number that won the game, or null if unsolved. */
  solvedOn: number | null;
  puzzleNumber: number;
  maxGuesses: number;
  streak: number;
}

/** How the share attempt ended, so the button can confirm what happened. */
export type ShareOutcome = "shared" | "copied" | "failed";

export function buildShareText({
  guesses,
  solvedOn,
  puzzleNumber,
  maxGuesses,
  streak,
}: ShareResult): string {
  const grid = guesses
    .map((g, i) => (solvedOn === i + 1 ? "🟩" : g === SKIP ? "⬛" : "🟥"))
    .join("");
  const remaining = "⬛".repeat(Math.max(maxGuesses - guesses.length, 0));
  const score = solvedOn ? `${solvedOn}/${maxGuesses}` : `X/${maxGuesses}`;
  const streakLine = streak > 1 ? `\n🔥 ${streak} day streak` : "";
  return `📺 RetroTV #${puzzleNumber} ${score}\n${grid}${remaining}${streakLine}\nhttps://retrotv.fun`;
}

/** Native share sheet on mobile; clipboard everywhere else. */
export async function shareResult(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return "shared";
    } catch {
      /* dismissed or unsupported for this payload — fall through to copy */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}
