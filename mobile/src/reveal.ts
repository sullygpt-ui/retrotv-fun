/**
 * The answer to a finished puzzle, looked up on the device.
 *
 * Swapped in for @/lib/reveal, which asks the website's /api/reveal. The app
 * has to work on a plane, so the titles ship with it — keyed by frame
 * directory, in no particular order, which is the same bar the site sets: the
 * guess list is in the bundle either way, so this is obfuscation, not secrecy.
 * What it does prevent is the end screen showing "…" with no signal.
 */
import type { PuzzleAnswer } from "@/lib/puzzle-types";
import { isValidPuzzleDate } from "@/lib/schedule";
import answers from "./generated/answers.json";
import { slotForDate } from "./puzzle";

const ANSWERS = answers as Record<string, PuzzleAnswer>;

export async function revealAnswer(date: string): Promise<PuzzleAnswer | null> {
  // Same refusal the API makes: a future date has no answer to give out.
  if (!isValidPuzzleDate(date)) return null;
  const slot = slotForDate(date);
  return (slot && ANSWERS[slot.frameDir]) || null;
}

/**
 * The same lookup, synchronously, for the archive list — which has to label
 * dozens of finished rows while it renders and can't await each one.
 */
export function revealedAnswer(date: string): PuzzleAnswer | null {
  if (!isValidPuzzleDate(date)) return null;
  const slot = slotForDate(date);
  return (slot && ANSWERS[slot.frameDir]) || null;
}
