/**
 * Today's puzzle, worked out on the device.
 *
 * The website renders the puzzle on the server; the app has no server, so it
 * carries the rotation and runs the same arithmetic from src/lib/schedule.ts.
 * Both read the same schedule.json, which is what keeps the app and the site on
 * the same show on the same day — the puzzle number keys every saved game.
 *
 * rotation.app.json holds no titles: a slot is a frame directory and a hash of
 * the answer, exactly what the browser gets from getPublicPuzzle().
 */
import type { PublicPuzzle } from "@/lib/puzzle-types";
import { dateForPuzzleNumber, dayIndex, rotationIndex } from "@/lib/schedule";
import { addDays } from "@/lib/dates";
import slots from "./generated/rotation.app.json";
import { frameUrls } from "./frames";

interface Slot {
  frameDir: string;
  answerHash: string;
}

const SLOTS = slots as Slot[];

export interface PuzzleSlot extends Slot {
  /** Sequential day number since launch; also the save key. */
  number: number;
  date: string;
}

/** The rotation slot a date lands on, or null before launch. */
export function slotForDate(date: string): PuzzleSlot | null {
  const day = dayIndex(date);
  if (day < 0) return null;
  return { ...SLOTS[rotationIndex(day, SLOTS.length)], number: day + 1, date };
}

/** The puzzle for a date, in the same shape the web page hands to <Game>. */
export function appPuzzle(date: string): PublicPuzzle | null {
  const slot = slotForDate(date);
  if (!slot) return null;
  return {
    number: slot.number,
    date: slot.date,
    frames: frameUrls(slot.frameDir),
    answerHash: slot.answerHash,
  };
}

/**
 * Frame directories for a window of days around `from`, newest first.
 *
 * Used both to decide what to download for offline play and what to keep when
 * pruning, so the two can't disagree.
 */
export function frameDirsForWindow(from: string, back: number, forward: number): string[] {
  const dirs: string[] = [];
  for (let offset = -back; offset <= forward; offset += 1) {
    const slot = slotForDate(addDays(from, offset));
    if (slot && !dirs.includes(slot.frameDir)) dirs.push(slot.frameDir);
  }
  return dirs;
}

/** Puzzle numbers for the archive list, newest first, today excluded. */
export function archiveDates(today: string, limit: number, offset = 0): string[] {
  const latest = dayIndex(today); // today's day index; the archive starts one back
  const dates: string[] = [];
  for (let i = latest - 1 - offset; i >= 0 && dates.length < limit; i -= 1) {
    dates.push(dateForPuzzleNumber(i + 1));
  }
  return dates;
}
