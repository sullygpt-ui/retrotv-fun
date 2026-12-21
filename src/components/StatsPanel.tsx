"use client";

import { Stats, displayStreak } from "@/lib/gameState";

interface StatsPanelProps {
  stats: Stats;
  /** Today's UTC date, used to decide whether a streak is still running. */
  today: string;
}

/**
 * The numbers themselves, without the dialog around them. Split out so the iOS
 * app can give stats a tab of their own instead of a modal.
 */
export default function StatsPanel({ stats, today }: StatsPanelProps) {
  const winPct = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const maxDist = Math.max(...stats.guessDistribution, 1);
  const streak = displayStreak(stats, today);

  return (
    <>
      <div className="grid grid-cols-4 gap-2 text-center mb-6">
        {[
          [stats.gamesPlayed, "Played"],
          [winPct, "Win %"],
          [streak, "Streak"],
          [stats.maxStreak, "Max"],
        ].map(([val, label]) => (
          <div key={String(label)}>
            <div className="text-2xl text-white">{String(val)}</div>
            <div className="text-xs text-gray-400">{String(label)}</div>
          </div>
        ))}
      </div>

      <h3 className="text-xs text-[var(--amber)] mb-2">Guess Distribution</h3>
      <div className="space-y-1">
        {stats.guessDistribution.map((count, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-4 text-right text-sm">{i + 1}</span>
            <div
              className="stat-bar rounded text-right px-2 text-xs text-black font-bold"
              style={{ width: `${Math.max((count / maxDist) * 100, 8)}%` }}
            >
              {count}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[10px] text-gray-500 font-retro leading-relaxed">
        Only the daily puzzle counts toward stats — archive puzzles are just for fun.
      </p>
    </>
  );
}
