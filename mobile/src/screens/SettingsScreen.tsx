import { useMemo, useState } from "react";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { cacheFrames, isOffline } from "../frames";
import meta from "../generated/meta.json";
import { syncReminder, type ReminderState } from "../notifications";
import { frameDirsForWindow } from "../puzzle";
import { saveSettings, type AppSettings } from "../settings";

const OFFLINE_CHOICES = [3, 7, 14, 30];

function hourLabel(hour: number): string {
  const suffix = hour < 12 ? "AM" : "PM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}:00 ${suffix}`;
}

interface Props {
  today: string;
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
}

export default function SettingsScreen({ today, settings, onChange }: Props) {
  const [reminderState, setReminderState] = useState<ReminderState | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const upcoming = useMemo(
    () => frameDirsForWindow(today, 1, settings.offlineDays),
    [today, settings.offlineDays],
  );
  const ready = upcoming.filter(isOffline).length;

  const update = async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    onChange(next);
    await saveSettings(next);
    if (patch.reminder !== undefined || patch.reminderHour !== undefined) {
      setReminderState(await syncReminder(next));
    }
  };

  const download = async () => {
    setDownloading(true);
    setDownloadNote(null);
    const added = await cacheFrames(upcoming);
    setDownloading(false);
    setDownloadNote(
      Capacitor.isNativePlatform()
        ? added > 0
          ? `Saved ${added} more ${added === 1 ? "day" : "days"} for offline play.`
          : "Everything in range is already on this device."
        : "Offline downloads only work in the installed app.",
    );
  };

  return (
    <div className="pt-2 space-y-3">
      <h2 className="font-retro text-sm text-[var(--amber)] text-center mb-4">Setup</h2>

      <div className="setting-row">
        <div>
          <p className="text-lg leading-tight">Daily reminder</p>
          <p className="text-xs text-gray-500">
            A nudge when the new puzzle is up. Never names the show.
          </p>
        </div>
        <button
          role="switch"
          aria-checked={settings.reminder}
          aria-label="Daily reminder"
          className="switch"
          onClick={() => void update({ reminder: !settings.reminder })}
        />
      </div>

      {settings.reminder && (
        <div className="setting-row">
          <p className="text-lg">Remind me at</p>
          <select
            value={settings.reminderHour}
            onChange={(e) => void update({ reminderHour: Number(e.target.value) })}
            className="bg-[var(--bg-darker)] border border-[var(--amber-dark)] rounded-lg px-3 py-2 text-lg"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
        </div>
      )}

      {reminderState === "denied" && (
        <p className="text-xs text-red-400 px-1">
          iOS is blocking notifications for RetroTV. Settings › Notifications › RetroTV to allow
          them.
        </p>
      )}

      <div className="setting-row">
        <div>
          <p className="text-lg leading-tight">Keep offline</p>
          <p className="text-xs text-gray-500">
            {ready} of {upcoming.length} upcoming days ready to play with no signal.
          </p>
        </div>
        <select
          value={settings.offlineDays}
          onChange={(e) => void update({ offlineDays: Number(e.target.value) })}
          className="bg-[var(--bg-darker)] border border-[var(--amber-dark)] rounded-lg px-3 py-2 text-lg"
        >
          {OFFLINE_CHOICES.map((d) => (
            <option key={d} value={d}>
              {d} days
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={() => void download()}
        disabled={downloading}
        className="w-full py-3 rounded-lg bg-gray-800 text-gray-200 font-retro text-[10px] disabled:opacity-50"
      >
        {downloading ? "Downloading…" : "Download now"}
      </button>
      {downloadNote && <p className="text-xs text-gray-400 px-1">{downloadNote}</p>}

      <div className="pt-4 space-y-2">
        {[
          ["retrotv.fun", "https://retrotv.fun"],
          ["I Used to Watch This — the podcast", "https://iusedtowatchthis.com"],
        ].map(([label, url]) => (
          <button
            key={url}
            onClick={() => void Browser.open({ url }).catch(() => window.open(url, "_blank"))}
            className="archive-row text-[var(--amber)]"
          >
            <span className="flex-1 text-lg">{label}</span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>

      <p className="text-[10px] text-gray-600 font-retro leading-relaxed pt-4 text-center">
        {meta.rotationLength} shows in rotation · puzzle data from {meta.generatedForDate}
        <br />
        Frames courtesy of TMDB. A new puzzle every day at midnight UTC.
      </p>
    </div>
  );
}
