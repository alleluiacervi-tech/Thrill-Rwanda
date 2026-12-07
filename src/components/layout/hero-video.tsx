"use client";

import * as React from "react";

const QUERIES = ["(prefers-reduced-motion: reduce)", "(min-width: 1280px), (min-width: 800px) and (min-resolution: 2dppx)"];

function subscribe(onChange: () => void) {
  const lists = QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

/** "off", "hd" or "sd" in the browser; "off" on the server. */
function quality() {
  const saveData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData || window.matchMedia(QUERIES[0]!).matches) return "off";
  return window.matchMedia(QUERIES[1]!).matches ? "hd" : "sd";
}

/**
 * A silent, looping film behind an interior page's banner.
 *
 * The still (`poster`) is the server-rendered image underneath; the film fades
 * in over it once it is actually playing. 1080p on wide or dense screens,
 * 720p elsewhere. Skipped entirely with reduced motion or data saver, and
 * paused while the banner is off screen.
 */
export function HeroVideo({ sd, hd, position = "center" }: { sd: string; hd: string; position?: string }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const mode = React.useSyncExternalStore(subscribe, quality, () => "off");
  const src = mode === "off" ? null : mode === "hd" ? hd : sd;

  React.useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) video.play().catch(() => undefined);
      else video.pause();
    });
    seen.observe(video);
    return () => seen.disconnect();
  }, [src]);

  if (!src) return null;
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      aria-hidden
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
      className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out"
      style={{ objectPosition: position, opacity: playing ? 1 : 0 }}
    />
  );
}
