/**
 * Looking up the answer to a puzzle the player has finished.
 *
 * The page payload carries only a hash of the answer, so the end screen has to
 * ask for the title. On the web that's `/api/reveal/[date]`, which refuses
 * future dates. The iOS app has no server behind it, so it aliases this module
 * to a lookup against the answers bundled with the app — see mobile/src/reveal.ts.
 */
import type { PuzzleAnswer } from "./puzzle-types";

export async function revealAnswer(date: string): Promise<PuzzleAnswer | null> {
  try {
    const res = await fetch(`/api/reveal/${date}`);
    if (!res.ok) return null;
    return (await res.json()) as PuzzleAnswer;
  } catch {
    // Offline, or the request was cancelled — leave the answer hidden rather
    // than breaking the end screen.
    return null;
  }
}
