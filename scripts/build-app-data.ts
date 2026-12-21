/**
 * Builds the data the iOS app ships with.
 *
 * The web app asks the server what today's puzzle is and calls /api/reveal for
 * the answer once a game ends. The app has no server behind it, so it carries
 * its own copy of both — generated here from the same rotation.json the site
 * runs on, so the two can never disagree about which show is on which day.
 *
 * Three things come out of this, into mobile/src/generated:
 *
 *   rotation.app.json  one entry per show, in rotation order: the frame
 *                      directory and the hash of the answer. No titles — the
 *                      app works out today's slot and checks guesses against
 *                      the hash, exactly as the browser does.
 *   answers.json       hash -> title, for the end screen. Sorted by hash, so
 *                      the file is in no useful order: you cannot read off
 *                      what tomorrow's show is without hashing candidates,
 *                      which is the same bar the website sets.
 *   meta.json          what this run bundled, for the app's offline logic.
 *
 * Frames for a window of upcoming days are copied into mobile/public/frames.
 * Everything outside the window streams from retrotv.fun and is cached on
 * device — see mobile/src/frames.ts. Bundling all 366 shows is ~132 MB, which
 * costs more install conversion than a 2-month window is worth.
 *
 * Run: npm run app:data   (env: APP_FRAME_DAYS, APP_FRAME_BACKFILL, APP_BUNDLE_ALL)
 */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { addDays, todayUTC } from "../src/lib/dates";
import { sha256Hex } from "../src/lib/hash";
import { normalizeTitle } from "../src/lib/matching";
import { EPOCH, dayIndex, rotationIndex } from "../src/lib/schedule";

interface RotationEntry {
  showName: string;
  showSlug: string;
  tmdbId: number;
  frameDir: string;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GENERATED = path.join(ROOT, "mobile/src/generated");
const APP_FRAMES = path.join(ROOT, "mobile/public/frames");
const SITE_FRAMES = path.join(ROOT, "public/frames");

const FORWARD_DAYS = Number(process.env.APP_FRAME_DAYS ?? 60);
const BACKFILL_DAYS = Number(process.env.APP_FRAME_BACKFILL ?? 7);
const BUNDLE_ALL = process.env.APP_BUNDLE_ALL === "1";
const REMOTE_BASE = process.env.APP_REMOTE_BASE ?? "https://retrotv.fun";

async function main(): Promise<void> {
  const rotation = JSON.parse(
    await readFile(path.join(ROOT, "src/data/rotation.json"), "utf8"),
  ) as RotationEntry[];

  // Rotation order has to survive: the app indexes into this array with the
  // same arithmetic the site uses.
  const hashes = await Promise.all(
    rotation.map((show) => sha256Hex(normalizeTitle(show.showName))),
  );

  const slots = rotation.map((show, i) => ({ frameDir: show.frameDir, answerHash: hashes[i] }));

  // Keyed by frame directory, not by answer hash: two rotation entries can
  // normalize to the same title — "The Transformers" (TMDB 4269) and
  // "Transformers" (11841) both key to "transformers" — and a hash-keyed map
  // would name the wrong one of the pair on the end screen. Frame directories
  // are unique per entry. Sorted, so the file is in no useful order.
  const answers: Record<string, { showName: string; showSlug: string }> = {};
  for (const show of rotation) {
    answers[show.frameDir] = { showName: show.showName, showSlug: show.showSlug };
  }
  const sortedAnswers = Object.fromEntries(
    Object.entries(answers).sort(([a], [b]) => a.localeCompare(b)),
  );

  // Not fatal — a shared hash means either title wins on either day, which is
  // the forgiving outcome — but it does mean the same show airs twice a cycle.
  const byHash = new Map<string, string[]>();
  for (const [i, hash] of hashes.entries()) {
    byHash.set(hash, [...(byHash.get(hash) ?? []), rotation[i].showName]);
  }
  for (const [, titles] of byHash) {
    if (titles.length > 1) console.warn(`warning: same show twice in rotation: ${titles.join(", ")}`);
  }

  // Which shows to bundle: the window around today, resolved through the same
  // schedule the site uses, so the app ships the frames it is about to need.
  const today = todayUTC();
  const bundled = new Set<string>();
  if (BUNDLE_ALL) {
    for (const slot of slots) bundled.add(slot.frameDir);
  } else {
    for (let offset = -BACKFILL_DAYS; offset < FORWARD_DAYS; offset += 1) {
      const date = addDays(today, offset);
      const day = dayIndex(date);
      if (day < 0) continue;
      bundled.add(slots[rotationIndex(day, slots.length)].frameDir);
    }
  }

  await mkdir(GENERATED, { recursive: true });
  await writeFile(path.join(GENERATED, "rotation.app.json"), JSON.stringify(slots));
  await writeFile(path.join(GENERATED, "answers.json"), JSON.stringify(sortedAnswers));
  await writeFile(
    path.join(GENERATED, "meta.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        generatedForDate: today,
        epoch: EPOCH,
        rotationLength: slots.length,
        bundledFrameDirs: [...bundled].sort(),
        remoteBase: REMOTE_BASE,
      },
      null,
      2,
    ),
  );

  // Rebuilt from scratch: a stale frame directory left behind from an earlier
  // window is dead weight in every build after it.
  await rm(APP_FRAMES, { recursive: true, force: true });
  await mkdir(APP_FRAMES, { recursive: true });
  let copied = 0;
  for (const dir of bundled) {
    await cp(path.join(SITE_FRAMES, dir), path.join(APP_FRAMES, dir), { recursive: true });
    copied += 1;
  }

  console.log(
    `app data: ${slots.length} shows, ${Object.keys(sortedAnswers).length} answers, ` +
      `${copied} frame sets bundled (${BUNDLE_ALL ? "all" : `${BACKFILL_DAYS}+${FORWARD_DAYS} days from ${today}`})`,
  );
}

await main();
