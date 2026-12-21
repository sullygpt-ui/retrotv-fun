"use client";

import { useEffect, useRef } from "react";
import { Stats } from "@/lib/gameState";
import StatsPanel from "./StatsPanel";

interface StatsModalProps {
  stats: Stats | null;
  /** Today's UTC date, used to decide whether a streak is still running. */
  today: string;
  open: boolean;
  onClose: () => void;
}

export default function StatsModal({ stats, today, open, onClose }: StatsModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !stats) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Statistics"
    >
      <div
        className="bg-[var(--bg-dark)] border border-[var(--amber-dark)] rounded-xl p-6 max-w-sm w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm text-[var(--amber)]">Statistics</h2>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close statistics"
            className="text-gray-400 hover:text-white text-2xl leading-none"
          >
            &times;
          </button>
        </div>
        <StatsPanel stats={stats} today={today} />
      </div>
    </div>
  );
}
