/**
 * Where a date lands in the rotation.
 *
 * Pure scheduling math, split out of rotation.ts so the iOS app can work out
 * the same puzzle number and rotation slot from the same schedule.json without
 * importing rotation.json, which names every answer. Two copies of this
 * arithmetic would mean the app and the site could show different puzzles on
 * the same day, and the puzzle number keys every saved game.
 */
import schedule from "../data/schedule.json";
import { addDays, daysBetween, isISODate, todayUTC } from "./dates";

/** Launch day: puzzle #1. */
export const EPOCH = "2026-12-23";

/**
 * How the day number maps into the pool, over time.
 *
 * A plain `day % poolSize` breaks twice when shows are added: it reassigns days
 * that have already been played (including archive pages search engines have
 * indexed), and the new shows sit at the end of the pool unseen until the cycle
 * wraps, which can be months away.
 *
 * So each segment pins a pool size and a starting index from the day it takes
 * effect. `build_rotation.py` appends a segment starting tomorrow whose
 * `startIndex` is the first newly added show, which freezes history and lets a
 * new batch debut the next day. Segments are ordered by `fromDay`.
 */
export interface ScheduleSegment {
  fromDay: number;
  poolSize: number;
  startIndex: number;
  /**
   * Set on the segment that picks up after a fresh run, which starts at
   * whichever index has gone longest unseen rather than at 0. Only
   * build_rotation.py reads it — it tells a later run which segments are
   * queued debuts it must not skip past.
   */
  resume?: boolean;
}

const SCHEDULE = schedule as ScheduleSegment[];

export function segmentForDay(day: number): ScheduleSegment {
  let active = SCHEDULE[0];
  for (const segment of SCHEDULE) {
    if (segment.fromDay <= day) active = segment;
    else break;
  }
  return active;
}

/** Index into the rotation for a given day since EPOCH. */
export function rotationIndex(day: number, rotationLength: number): number {
  const segment = segmentForDay(day);
  const poolSize = Math.min(segment.poolSize, rotationLength);
  return (segment.startIndex + (day - segment.fromDay)) % poolSize;
}

/** Whole days from EPOCH to `date`; negative before launch. */
export function dayIndex(date: string): number {
  return daysBetween(EPOCH, date);
}

/** The date a given puzzle number falls on. */
export function dateForPuzzleNumber(n: number): string {
  return addDays(EPOCH, n - 1);
}

/** True for a launched, non-future date we are willing to serve. */
export function isValidPuzzleDate(date: string, today: string = todayUTC()): boolean {
  if (!isISODate(date)) return false;
  const i = dayIndex(date);
  return i >= 0 && i <= dayIndex(today);
}

/**
 * Whether a date's answer is safe to publish.
 *
 * Archive pages name their show so they can rank for it, but today's puzzle is
 * the one with streaks at stake, so its answer must never reach the HTML. Only
 * dates strictly before today qualify.
 */
export function isSettledPuzzleDate(date: string, today: string = todayUTC()): boolean {
  return isValidPuzzleDate(date, today) && date < today;
}

/** Past puzzle dates, newest first, excluding today. */
export function pastDates(limit?: number, today: string = todayUTC()): string[] {
  const days = dayIndex(today);
  const out: string[] = [];
  for (let i = days - 1; i >= 0 && (limit === undefined || out.length < limit); i--) {
    out.push(dateForPuzzleNumber(i + 1));
  }
  return out;
}

/** How many shows the puzzle for a date was drawn from. */
export function poolSizeForDate(date: string, rotationLength: number): number {
  const segment = segmentForDay(dayIndex(date));
  return Math.min(segment.poolSize, rotationLength);
}
