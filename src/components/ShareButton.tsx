"use client";

import { useState } from "react";
import { buildShareText, shareResult, type ShareResult } from "@/lib/share";

export default function ShareButton(props: ShareResult) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const text = buildShareText(props);
    const outcome = await shareResult(text);
    if (outcome === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else if (outcome === "failed") {
      prompt("Copy your results:", text);
    }
  };

  return (
    <button
      onClick={handleShare}
      className="bg-[var(--amber)] text-black px-6 py-3 rounded-lg font-retro text-sm hover:bg-[var(--amber-dark)] focus-visible:ring-2 focus-visible:ring-white transition pulse-glow"
    >
      {copied ? "Copied! 📋" : "Share Results 📤"}
    </button>
  );
}
