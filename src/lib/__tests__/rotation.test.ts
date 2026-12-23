import { describe, expect, it } from "vitest";
import {
  EPOCH,
  ROTATION_LENGTH,
  answerHash,
  dateForPuzzleNumber,
  currentPoolSize,
  dayIndex,
  getPublicPuzzle,
  getPuzzle,
  isSettledPuzzleDate,
  isValidPuzzleDate,
  pastDates,
} from "@/lib/rotation";
import { addDays, todayUTC } from "@/lib/dates";
import { normalizeTitle } from "@/lib/matching";
import rotation from "@/data/rotation.json";

describe("scheduling", () => {
  it("numbers the epoch as puzzle #1", () => {
    expect(getPuzzle(EPOCH)?.number).toBe(1);
    expect(dayIndex(EPOCH)).toBe(0);
    expect(dateForPuzzleNumber(1)).toBe(EPOCH);
  });

  it("walks the rotation straight through from index 0", () => {
    // The restart dropped the old 190-show schedule and its seams, so day 0 is
    // the first show in rotation.json and each day takes the next one.
    expect(getPuzzle(EPOCH)?.showName).toBe(rotation[0].showName);
    expect(getPuzzle(dateForPuzzleNumber(2))?.showName).toBe(rotation[1].showName);
    expect(getPuzzle(dateForPuzzleNumber(ROTATION_LENGTH))?.showName).toBe(
      rotation[ROTATION_LENGTH - 1].showName,
    );
  });

  it("draws every day from the whole rotation", () => {
    // schedule.json is a single segment now: no pool is frozen behind a seam.
    // build_rotation.py adds a segment again the next time shows are appended,
    // to keep played days fixed and debut the new batch straight away.
    expect(currentPoolSize(EPOCH)).toBe(ROTATION_LENGTH);
    expect(currentPoolSize(dateForPuzzleNumber(ROTATION_LENGTH))).toBe(ROTATION_LENGTH);
  });

  it("airs every show once before repeating any of them", () => {
    const seen = new Set<string>();
    for (let n = 1; n <= ROTATION_LENGTH; n += 1) {
      seen.add(getPuzzle(dateForPuzzleNumber(n))!.showSlug);
    }
    expect(seen.size).toBe(ROTATION_LENGTH);

    // The cycle is exactly as long as the rotation, so the day after it ends
    // comes back to the start.
    expect(getPuzzle(dateForPuzzleNumber(ROTATION_LENGTH + 1))?.showName).toBe(
      rotation[0].showName,
    );
  });

  it("never runs out of puzzles", () => {
    const farFuture = addDays(EPOCH, 10_000);
    expect(getPuzzle(farFuture)?.number).toBe(10_001);
    expect(getPuzzle(farFuture)?.frames).toHaveLength(6);
  });

  it("airs every show nobody has seen before repeating any of them", () => {
    // 59 shows were appended but had not aired yet, so they run back to back.
    const seen = new Set<string>();
    for (let day = 0; day <= dayIndex(todayUTC()); day += 1) {
      seen.add(getPuzzle(dateForPuzzleNumber(day + 1))!.showSlug);
    }
    const queued = ROTATION_LENGTH - seen.size;
    expect(queued).toBeGreaterThan(0);

    for (let i = 1; i <= queued; i += 1) {
      const date = addDays(todayUTC(), i);
      expect(seen.has(getPuzzle(date)!.showSlug), `${date} repeats early`).toBe(false);
      seen.add(getPuzzle(date)!.showSlug);
    }
    expect(seen.size).toBe(ROTATION_LENGTH);
  });

  it("rests a show for months before bringing it back", () => {
    // The resume segment in schedule.json starts the next cycle at the show
    // that has gone longest unseen. Starting at index 0 instead would replay
    // the shows from the tail of the old 190-day pool after only 102 days.
    const lastSeen = new Map<string, number>();
    let soonest = Infinity;

    for (let day = 0; day < dayIndex(todayUTC()) + 800; day += 1) {
      const slug = getPuzzle(dateForPuzzleNumber(day + 1))!.showSlug;
      const previous = lastSeen.get(slug);
      // Days already played are history and can't be improved.
      if (previous !== undefined && day > dayIndex(todayUTC())) {
        soonest = Math.min(soonest, day - previous);
      }
      lastSeen.set(slug, day);
    }

    expect(soonest).toBeGreaterThanOrEqual(200);
  });

  it("has no puzzle before launch", () => {
    expect(getPuzzle(addDays(EPOCH, -1))).toBeNull();
  });

  it("only serves launched, non-future dates", () => {
    const today = todayUTC();
    expect(isValidPuzzleDate(today)).toBe(true);
    expect(isValidPuzzleDate(addDays(today, 1))).toBe(false);
    expect(isValidPuzzleDate(addDays(EPOCH, -1))).toBe(false);
    expect(isValidPuzzleDate("not-a-date")).toBe(false);
    expect(isValidPuzzleDate("2026-13-45")).toBe(false);
  });

  it("only calls a puzzle settled once the day is over", () => {
    // Archive pages print their answer. Today's must never be one of them —
    // the daily puzzle is where streaks are at stake.
    // Pinned to a day well into the run, so the rule is checked the same way
    // on the day the rotation restarts as it is a year later.
    const later = addDays(EPOCH, 10);
    expect(isSettledPuzzleDate(later, later)).toBe(false);
    expect(isSettledPuzzleDate(addDays(later, 1), later)).toBe(false);
    expect(isSettledPuzzleDate(addDays(later, -1), later)).toBe(true);
    expect(isSettledPuzzleDate(EPOCH, later)).toBe(true);
    expect(isSettledPuzzleDate(addDays(EPOCH, -1), later)).toBe(false);
    expect(isSettledPuzzleDate("not-a-date", later)).toBe(false);

    // And against the real clock, wherever that falls: today is never settled.
    expect(isSettledPuzzleDate(todayUTC())).toBe(false);

    // pastDates() is what the sitemap lists, so it must agree.
    for (const date of pastDates(5)) expect(isSettledPuzzleDate(date)).toBe(true);
  });

  it("builds six frame paths that don't name the show", () => {
    const frames = getPuzzle(EPOCH)!.frames;
    expect(frames).toHaveLength(6);
    expect(frames.map((f) => f.replace(/.*\//, ""))).toEqual([
      "1.jpg",
      "2.jpg",
      "3.jpg",
      "4.jpg",
      "5.jpg",
      "6.jpg",
    ]);
    for (const frame of frames) {
      expect(frame).not.toContain("a-team");
      expect(frame).toMatch(/^\/frames\/[0-9a-f]{16}\/[1-6]\.jpg$/);
    }
  });
});

describe("getPublicPuzzle", () => {
  it("never includes the answer, not even in the frame URLs", async () => {
    const puzzle = await getPublicPuzzle(EPOCH);
    expect(Object.keys(puzzle!).sort()).toEqual(["answerHash", "date", "frames", "number"]);
    const payload = JSON.stringify(puzzle).toLowerCase();
    expect(payload).not.toContain("a-team");
    expect(payload).not.toContain("a team");
  });

  it("hashes the normalized answer so guesses can be checked client-side", async () => {
    const puzzle = await getPublicPuzzle(EPOCH);
    expect(puzzle!.answerHash).toBe(await answerHash("The A-Team"));
    expect(puzzle!.answerHash).toBe(await answerHash("a-team"));
    expect(normalizeTitle("The A-Team")).toBe("team");
  });
});
