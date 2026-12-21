import { useCallback, useEffect, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { todayUTC } from "@/lib/dates";
import { cacheFrames, pruneFrameCache } from "./frames";
import { frameDirsForWindow } from "./puzzle";
import type { AppSettings } from "./settings";
import Today from "./screens/Today";
import Archive from "./screens/Archive";
import StatsScreen from "./screens/StatsScreen";
import SettingsScreen from "./screens/SettingsScreen";

type Tab = "today" | "archive" | "stats" | "settings";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "📺" },
  { id: "archive", label: "Archive", icon: "📼" },
  { id: "stats", label: "Stats", icon: "📊" },
  { id: "settings", label: "Setup", icon: "🎛️" },
];

/** How far back the archive keeps frames once they've been downloaded. */
const CACHE_BACKFILL_DAYS = 30;

export default function App({ initialSettings }: { initialSettings: AppSettings }) {
  const [tab, setTab] = useState<Tab>("today");
  const [today, setToday] = useState(todayUTC);
  const [settings, setSettings] = useState(initialSettings);

  // The puzzle rolls over at midnight UTC, and phones sit in a pocket across
  // it. Re-reading the date on resume is what moves the app to the new day.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapacitorApp.addListener("appStateChange", ({ isActive }) => {
      if (isActive) setToday(todayUTC());
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, []);

  // Pull the next few days onto the device, then drop anything well behind us.
  useEffect(() => {
    let cancelled = false;
    const work = async () => {
      const upcoming = frameDirsForWindow(today, 1, settings.offlineDays);
      await cacheFrames(upcoming);
      if (cancelled) return;
      await pruneFrameCache([
        ...upcoming,
        ...frameDirsForWindow(today, CACHE_BACKFILL_DAYS, 0),
      ]);
    };
    void work();
    return () => {
      cancelled = true;
    };
  }, [today, settings.offlineDays]);

  const onSettingsChange = useCallback((next: AppSettings) => setSettings(next), []);

  return (
    <div className="app-shell">
      <header className="text-center pt-3 pb-2">
        <h1 className="text-xl text-[var(--amber)] tracking-wider">📺 RetroTV</h1>
        <p className="text-[9px] mt-1 text-gray-500 font-retro">Daily 70s &amp; 80s TV Challenge</p>
      </header>

      <div className="crt-overlay" />

      <main className="app-main">
        {tab === "today" && <Today today={today} />}
        {tab === "archive" && <Archive today={today} />}
        {tab === "stats" && <StatsScreen today={today} />}
        {tab === "settings" && (
          <SettingsScreen today={today} settings={settings} onChange={onSettingsChange} />
        )}
      </main>

      <nav className="tab-bar" role="tablist" aria-label="Sections">
        {TABS.map(({ id, label, icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className="tab-button"
            onClick={() => setTab(id)}
          >
            <span className="tab-icon" aria-hidden="true">
              {icon}
            </span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
