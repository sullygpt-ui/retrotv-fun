import { useMemo } from "react";
import Game from "@/components/Game";
import { isOffline } from "../frames";
import { feedback } from "../haptics";
import { appPuzzle, slotForDate } from "../puzzle";

export default function Today({ today }: { today: string }) {
  const puzzle = useMemo(() => appPuzzle(today), [today]);
  const slot = useMemo(() => slotForDate(today), [today]);

  if (!puzzle || !slot) {
    return (
      <div className="text-center py-20">
        <p className="font-retro text-red-400 text-sm">No puzzle today</p>
        <p className="text-gray-400 mt-2">RetroTV starts on 13 March 2026.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-center font-retro text-[10px] text-gray-500 mb-2">
        Puzzle #{puzzle.number}
        {!isOffline(slot.frameDir) && " · needs a signal"}
      </p>
      {/* Remount on the day change so no state carries into the new puzzle. */}
      <Game key={puzzle.number} puzzle={puzzle} today={today} onOutcome={feedback} />
    </div>
  );
}
