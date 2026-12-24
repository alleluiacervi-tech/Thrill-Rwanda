"use client";

import * as React from "react";
import { linkBudget, subscribeLink } from "@/lib/link-budget";

const MOTION = "(prefers-reduced-motion: reduce)";
const WIDE = "(min-width: 1280px), (min-width: 800px) and (min-resolution: 2dppx)";

function subscribe(onChange: () => void) {
  const lists = [MOTION, WIDE].map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  const stopLink = subscribeLink(onChange);
  return () => {
    lists.forEach((l) => l.removeEventListener("change", onChange));
    stopLink();
  };
}

/** The file to play, or null when the still should stand alone. */
function pick(sd: string, hd: string) {
  if (window.matchMedia(MOTION).matches) return null;
  const budget = linkBudget();
  if (budget === "off" || budget === "light") return null; // no small cut of these films
  const wide = window.matchMedia(WIDE).matches;
  return budget === "sd" || !wide ? sd : hd;
}

/**
 * A silent, looping film behind an interior page's banner.
 *
 * The still (`poster`) is the server-rendered image underneath; the film fades
 * in over it once it is actually playing. 1080p on a fast wide or dense
 * screen, 720p on a slower link, and no film at all with reduced motion, data
 * saver or a 2G/3G connection. The file is attached only while the banner is
 * on screen, so scrolling away stops the download.
 */
export function HeroVideo({ sd, hd, position = "center" }: { sd: string; hd: string; position?: string }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [onScreen, setOnScreen] = React.useState(false);
  const file = React.useSyncExternalStore(subscribe, () => pick(sd, hd), () => null);

  React.useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const seen = new IntersectionObserver(([entry]) => {
      const on = !!entry?.isIntersecting;
      setOnScreen(on);
      if (!on) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    });
    seen.observe(video);
    return () => seen.disconnect();
  }, [file]);

  React.useEffect(() => {
    const video = ref.current;
    if (!video || !onScreen) return;
    video.play().catch(() => undefined);
  }, [onScreen, file]);

  if (!file) return null;
  return (
    <video
      ref={ref}
      src={onScreen ? file : undefined}
      muted
      loop
      playsInline
      autoPlay
      preload="none"
      aria-hidden
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
      className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out"
      style={{ objectPosition: position, opacity: playing ? 1 : 0 }}
    />
  );
}
