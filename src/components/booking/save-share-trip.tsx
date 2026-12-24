"use client";

import * as React from "react";
import { Check, Heart, Share2 } from "lucide-react";
import { toggleSavedTrip, useSavedTrips } from "@/lib/saved-trips";
import { cn } from "@/lib/utils";

/** Save a trip to compare later, or send it to whoever you travel with. */
export function SaveShareTrip({ slug, name, tone = "media", className }: { slug: string; name: string; tone?: "media" | "light"; className?: string }) {
  const saved = useSavedTrips().includes(slug);
  const [copied, setCopied] = React.useState(false);

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    const data = { title: name, text: `${name}: a trip in Rwanda with Thrill Rwanda`, url };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Dismissed or blocked: nothing to do.
    }
  };

  const pill = cn(
    "inline-flex h-10 items-center gap-2 rounded-[2px] px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
    tone === "media"
      ? "bg-white/12 text-white ring-1 ring-white/25 backdrop-blur-md hover:bg-white/20 focus-visible:outline-sun-300"
      : "text-[var(--ink)] ring-1 ring-[var(--line-strong)] hover:bg-bone-100 focus-visible:outline-lake-600",
  );
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <button type="button" aria-pressed={saved} onClick={() => toggleSavedTrip(slug)} className={pill}>
        <Heart className={cn("size-4", saved && "fill-sun-400 text-sun-400")} aria-hidden />
        {saved ? "Saved" : "Save"}
      </button>
      <button type="button" onClick={share} className={pill}>
        {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
        <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
      </button>
    </div>
  );
}
