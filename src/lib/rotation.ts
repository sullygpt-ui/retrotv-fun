/**
 * Puzzle scheduling, answers included.
 *
 * Puzzles are derived from the date rather than read from a fixed calendar, so
 * the game can never run out: day N shows `rotation[rotationIndex(N)]`. Day 0
 * is EPOCH and is puzzle #1, which keeps every puzzle number (and the
 * localStorage saves keyed by it) identical to the original 190-day schedule.
 * The day-to-slot arithmetic lives in schedule.ts, which the iOS app shares.
 *
 * Server-only — importing this from a client component would ship every answer
 * to the browser. Use `getPublicPuzzle` to cross that boundary.
 */
import rotation from "../data/rotation.json";
import { sha256Hex } from "./hash";
import { normalizeTitle } from "./matching";
import { dayIndex, poolSizeForDate, rotationIndex } from "./schedule";
import type { PublicPuzzle, PuzzleAnswer } from "./puzzle-types";

export {
  EPOCH,
  dateForPuzzleNumber,
  dayIndex,
  isSettledPuzzleDate,
  isValidPuzzleDate,
  pastDates,
} from "./schedule";

/** One entry in the rotation: a show with a complete set of frames on disk. */
interface RotationEntry extends PuzzleAnswer {
  tmdbId: number;
  /**
   * Opaque directory holding the show's frames. Frames are not served from
   * /frames/<slug>/ because the image URL would give the answer away — see
   * scripts/frame_dirs.py.
   */
  frameDir: string;
}

export interface Puzzle extends PuzzleAnswer {
  number: number;
  date: string;
  tmdbId: number;
  frames: string[];
}

const ROTATION = rotation as RotationEntry[];

/** The puzzle for a date, answer included. Null before launch. */
export function getPuzzle(date: string): Puzzle | null {
  const i = dayIndex(date);
  if (i < 0) return null;
  const show = ROTATION[rotationIndex(i, ROTATION.length)];
  return {
    number: i + 1,
    date,
    showName: show.showName,
    showSlug: show.showSlug,
    tmdbId: show.tmdbId,
    frames: Array.from({ length: 6 }, (_, f) => `/frames/${show.frameDir}/${f + 1}.jpg`),
  };
}

/** Hash of a show's normalized title — what the client compares guesses against. */
export function answerHash(showName: string): Promise<string> {
  return sha256Hex(normalizeTitle(showName));
}

/** The browser-safe view of a puzzle: frames plus a hash, never the answer. */
export async function getPublicPuzzle(date: string): Promise<PublicPuzzle | null> {
  const puzzle = getPuzzle(date);
  if (!puzzle) return null;
  return {
    number: puzzle.number,
    date: puzzle.date,
    frames: puzzle.frames,
    answerHash: await answerHash(puzzle.showName),
  };
}

/** How many distinct shows are in the rotation. */
export const ROTATION_LENGTH = ROTATION.length;

/** How many shows the puzzle for a date was drawn from. */
export function currentPoolSize(date: string): number {
  return poolSizeForDate(date, ROTATION.length);
}
