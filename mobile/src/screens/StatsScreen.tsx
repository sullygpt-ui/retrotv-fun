import { useState } from "react";
import StatsPanel from "@/components/StatsPanel";
import { getStats } from "@/lib/gameState";

export default function StatsScreen({ today }: { today: string }) {
  // Read once, when the tab mounts: there's no server render to hydrate from
  // here, and the mirror has already put any restored saves back by now.
  const [stats] = useState(getStats);

  return (
    <div className="pt-2">
      <h2 className="font-retro text-sm text-[var(--amber)] text-center mb-4">Statistics</h2>
      <StatsPanel stats={stats} today={today} />
    </div>
  );
}
