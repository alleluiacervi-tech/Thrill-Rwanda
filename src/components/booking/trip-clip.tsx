"use client";

import * as React from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { Reel } from "@/lib/media";

/**
 * One of our own clips on a trip page: a phone-shaped frame that plays muted
 * while it is on screen, with a sound toggle. With reduced motion it stays on
 * its still until the reader presses play.
 */
export function TripClip({ reel }: { reel: Reel }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = React.useState(true);

  React.useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) video.play().catch(() => undefined);
      else video.pause();
    }, { threshold: 0.4 });
    seen.observe(video);
    return () => seen.disconnect();
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    video.muted = !muted;
    setMuted(!muted);
    if (video.paused) video.play().catch(() => undefined);
  };

  return (
    <div className="relative mx-auto aspect-[9/16] w-52 shrink-0 overflow-hidden rounded-[1.75rem] bg-forest-950 shadow-[0_24px_60px_-28px_rgb(4_14_10/0.7)] ring-1 ring-black/10 sm:mx-0">
      <video
        ref={ref}
        src={reel.src}
        poster={reel.poster}
        muted
        loop
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
        aria-label={`${reel.title}, ${reel.place}`}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={muted ? "Turn sound on" : "Turn sound off"}
        className="absolute bottom-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/60"
      >
        {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
