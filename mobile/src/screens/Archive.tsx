import { useMemo, useState } from "react";
import Game from "@/components/Game";
import { getGameState } from "@/lib/gameState";
import { isOffline } from "../frames";
import { feedback } from "../haptics";
import { appPuzzle, archiveDates, slotForDate } from "../puzzle";
import { revealedAnswer } from "../reveal";

const PAGE = 30;

/** A finished row names its show; an unplayed one must not. */
function label(date: string, state: ReturnType<typeof getGameState>): string {
  if (!state || (!state.solved && !state.failed)) return "Not played";
  return revealedAnswer(date)?.showName ?? "Played";
}

export default function Archive({ today }: { today: string }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const dates = useMemo(() => archiveDates(today, shown), [today, shown]);

  if (playing) {
    const puzzle = appPuzzle(playing);
    return (
      <div>
        <button
          onClick={() => setPlaying(null)}
          className="font-retro text-[10px] text-[var(--amber)] mb-3"
        >
          ‹ Back to archive
        </button>
        <p className="text-center font-retro text-[10px] text-gray-500 mb-2">
          Puzzle #{puzzle?.number} · {playing} · archive
        </p>
        {puzzle && (
          <Game
            key={puzzle.number}
            puzzle={puzzle}
            today={today}
            isDaily={false}
            onOutcome={feedback}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <p className="font-retro text-[10px] text-gray-500 text-center mb-3">
        Every past puzzle. Archive games don&apos;t touch your streak.
      </p>
      <ol className="space-y-2">
        {dates.map((date) => {
          const slot = slotForDate(date);
          const state = getGameState(slot!.number);
          const won = state?.solved === true;
          const lost = state?.failed === true;
          return (
            <li key={date}>
              <button className="archive-row" onClick={() => setPlaying(date)}>
                <span className="font-retro text-[10px] text-[var(--amber)] w-12">
                  #{slot!.number}
                </span>
                <span className="flex-1">
                  <span className="block text-lg leading-tight">{label(date, state)}</span>
                  <span className="block text-xs text-gray-500">{date}</span>
                </span>
                <span aria-hidden="true" className="text-lg">
                  {won ? "🟩" : lost ? "🟥" : isOffline(slot!.frameDir) ? "▶" : "☁"}
                </span>
                <span className="sr-only">
                  {won ? "solved" : lost ? "missed" : "not played"}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {dates.length >= shown && (
        <button
          onClick={() => setShown((n) => n + PAGE)}
          className="w-full mt-4 py-3 rounded-lg bg-gray-800 text-gray-300 font-retro text-[10px]"
        >
          Load 30 more
        </button>
      )}
    </div>
  );
}
