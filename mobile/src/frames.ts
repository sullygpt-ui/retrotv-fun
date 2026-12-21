/**
 * Where a puzzle's six frames come from.
 *
 * Three sources, in order of preference:
 *
 *   downloaded  pulled onto the device by `cacheFrames`, so the next few days
 *               play with no signal at all
 *   bundled     shipped inside the app by scripts/build-app-data.ts — a window
 *               around the build date, so a fresh install works offline
 *   remote      streamed from retrotv.fun, for archive days outside the window
 *
 * Resolution has to be synchronous, because it happens while rendering, so the
 * downloaded set is read off disk once at launch and kept in memory.
 */
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import meta from "./generated/meta.json";

const BUNDLED = new Set<string>(meta.bundledFrameDirs);
const REMOTE_BASE = meta.remoteBase;
const CACHE_ROOT = "frames";
const FRAME_COUNT = 6;

const downloaded = new Map<string, string[]>();

function frameNames(base: string): string[] {
  return Array.from({ length: FRAME_COUNT }, (_, i) => `${base}/${i + 1}.jpg`);
}

/** The six URLs for a show's frames, best source first. */
export function frameUrls(frameDir: string): string[] {
  const local = downloaded.get(frameDir);
  if (local) return local;
  if (BUNDLED.has(frameDir)) return frameNames(`/frames/${frameDir}`);
  return frameNames(`${REMOTE_BASE}/frames/${frameDir}`);
}

export function isOffline(frameDir: string): boolean {
  return downloaded.has(frameDir) || BUNDLED.has(frameDir);
}

async function webViewUrls(frameDir: string): Promise<string[]> {
  const urls: string[] = [];
  for (let i = 1; i <= FRAME_COUNT; i += 1) {
    const { uri } = await Filesystem.getUri({
      path: `${CACHE_ROOT}/${frameDir}/${i}.jpg`,
      directory: Directory.Data,
    });
    urls.push(Capacitor.convertFileSrc(uri));
  }
  return urls;
}

/**
 * Index what's already on disk.
 *
 * A directory only counts once its last frame is there: a download interrupted
 * halfway would otherwise register as cached and leave the player staring at a
 * broken image on frame 4.
 */
export async function initFrameCache(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { files } = await Filesystem.readdir({ path: CACHE_ROOT, directory: Directory.Data });
    for (const entry of files) {
      if (entry.type !== "directory") continue;
      try {
        await Filesystem.stat({
          path: `${CACHE_ROOT}/${entry.name}/${FRAME_COUNT}.jpg`,
          directory: Directory.Data,
        });
      } catch {
        continue; // incomplete — let it download again
      }
      downloaded.set(entry.name, await webViewUrls(entry.name));
    }
  } catch {
    /* nothing cached yet */
  }
}

/** Download any of these shows' frames that aren't already playable offline. */
export async function cacheFrames(frameDirs: string[]): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;
  let added = 0;
  for (const dir of frameDirs) {
    if (isOffline(dir)) continue;
    try {
      for (let i = 1; i <= FRAME_COUNT; i += 1) {
        await Filesystem.downloadFile({
          url: `${REMOTE_BASE}/frames/${dir}/${i}.jpg`,
          path: `${CACHE_ROOT}/${dir}/${i}.jpg`,
          directory: Directory.Data,
          recursive: true,
        });
      }
      downloaded.set(dir, await webViewUrls(dir));
      added += 1;
    } catch {
      // Offline, or the host is down. The frames stay remote and the player
      // sees them when there's a signal.
    }
  }
  return added;
}

/**
 * Drop downloaded frames the app no longer expects to need, so browsing the
 * archive for a year doesn't quietly fill the phone.
 */
export async function pruneFrameCache(keep: Iterable<string>): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;
  const keepSet = new Set(keep);
  let removed = 0;
  for (const dir of [...downloaded.keys()]) {
    if (keepSet.has(dir)) continue;
    try {
      await Filesystem.rmdir({
        path: `${CACHE_ROOT}/${dir}`,
        directory: Directory.Data,
        recursive: true,
      });
      downloaded.delete(dir);
      removed += 1;
    } catch {
      /* leave it; it'll be tried again next launch */
    }
  }
  return removed;
}

/** Shows whose frames are inside the app bundle. */
export const bundledFrameDirs: readonly string[] = meta.bundledFrameDirs;
