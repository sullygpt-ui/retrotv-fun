/**
 * The app and the site must never disagree about which show is on which day.
 *
 * They run the same schedule but from different data: the site reads
 * rotation.json on the server, the app reads the stripped copy built by
 * scripts/build-app-data.ts. If those two drift, a player's streak breaks on
 * one of them and the puzzle numbers they share stop lining up.
 */
import { describe, expect, it } from "vitest";
import { addDays, todayUTC } from "@/lib/dates";
import { EPOCH, dateForPuzzleNumber } from "@/lib/schedule";
import { answerHash, getPuzzle } from "@/lib/rotation";
import rotation from "@/data/rotation.json";
import { appPuzzle, frameDirsForWindow, slotForDate, archiveDates } from "../puzzle";
import { revealedAnswer } from "../reveal";
import slots from "../generated/rotation.app.json";
import meta from "../generated/meta.json";

const today = todayUTC();

/**
 * Dates worth checking: the launch, the end of the first cycle and the wrap
 * past it, the days around now, and far out. Filtered to launched days so the
 * list still holds the day the rotation restarts, when nothing precedes today.
 */
const SAMPLE = [
  EPOCH,
  addDays(EPOCH, 1),
  dateForPuzzleNumber(rotation.length),
  dateForPuzzleNumber(rotation.length + 1),
  addDays(today, -30),
  addDays(today, -1),
  today,
  addDays(today, 1),
  addDays(today, 60),
  addDays(today, 400),
].filter((date) => date >= EPOCH);

describe("app puzzle data", () => {
  it("ships one slot per show, in rotation order", () => {
    expect(slots).toHaveLength(rotation.length);
    expect(meta.rotationLength).toBe(rotation.length);
    expect(slots[0].frameDir).toBe(rotation[0].frameDir);
    expect(slots.at(-1)!.frameDir).toBe(rotation.at(-1)!.frameDir);
  });

  it("names no show in the rotation it ships", () => {
    // Same rule the website's payload follows: titles never travel with the
    // puzzle, only a hash to check guesses against.
    const payload = JSON.stringify(slots).toLowerCase();
    for (const show of rotation) {
      expect(payload).not.toContain(show.showSlug);
      expect(payload).not.toContain(show.showName.toLowerCase());
    }
  });

  it("puts the same show on the same day as the server", async () => {
    for (const date of SAMPLE) {
      const server = getPuzzle(date)!;
      const app = appPuzzle(date)!;
      expect(app.number, date).toBe(server.number);
      expect(app.answerHash, date).toBe(await answerHash(server.showName));
      expect(slotForDate(date)!.frameDir, date).toBe(
        server.frames[0].replace("/frames/", "").replace("/1.jpg", ""),
      );
    }
  });

  it("reveals the title the server would have revealed", () => {
    for (const date of SAMPLE) {
      if (date > today) continue; // the API refuses future dates; so does the app
      expect(revealedAnswer(date)?.showName, date).toBe(getPuzzle(date)!.showName);
    }
    expect(revealedAnswer(addDays(today, 1))).toBeNull();
    expect(revealedAnswer(addDays(EPOCH, -1))).toBeNull();
  });

  it("builds six frame URLs, bundled for the days around today", () => {
    const puzzle = appPuzzle(today)!;
    expect(puzzle.frames).toHaveLength(6);
    // The generator bundles a window around its build date, so today's frames
    // are on the device — this is what makes a fresh install playable offline.
    for (const frame of puzzle.frames) {
      expect(frame).toMatch(/^\/frames\/[0-9a-f]{16}\/[1-6]\.jpg$/);
    }
  });

  it("streams days outside the bundled window instead of breaking", () => {
    const far = appPuzzle(addDays(today, 365))!;
    for (const frame of far.frames) {
      expect(frame.startsWith("/frames/") || frame.startsWith(meta.remoteBase)).toBe(true);
    }
  });

  it("asks for exactly the days it means to keep offline", () => {
    const dirs = frameDirsForWindow(today, 1, 7);
    expect(dirs.length).toBeGreaterThan(0);
    expect(dirs.length).toBeLessThanOrEqual(9);
    expect(new Set(dirs).size).toBe(dirs.length);
    expect(dirs).toContain(slotForDate(today)!.frameDir);
    expect(dirs).toContain(slotForDate(addDays(today, 7))!.frameDir);
  });

  it("lists the archive newest first, today excluded", () => {
    // Anchored a few days past launch, so the ordering is exercised wherever
    // the rotation currently stands.
    const later = addDays(EPOCH, 10);
    const dates = archiveDates(later, 5);
    expect(dates[0]).toBe(addDays(later, -1));
    expect(dates).toHaveLength(5);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(dates).not.toContain(later);

    // On launch day there is nothing behind today — the archive starts empty.
    expect(archiveDates(EPOCH, 5)).toEqual([]);
  });
});
