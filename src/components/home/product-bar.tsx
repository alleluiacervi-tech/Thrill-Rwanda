"use client";

import * as React from "react";
import Link from "next/link";
import { Compass, Plane } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Phones and tablets: once the hero has scrolled away, the two products
 * (trips in gold, air tickets beside) stay a thumb away in a slim bar at
 * the foot of the screen. It leaves room on the right for the WhatsApp
 * button, and steps aside over the footer, which has its own links, and over
 * a scene that fills the screen with links of its own (`data-full-scene`).
 */
export function ProductBar({ trip, flight }: { trip: string | null; flight: string | null }) {
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const hero = document.querySelector("[data-film-hero]");
    const footer = document.querySelector("footer");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    let pastHero = false;
    let atFooter = false;
    let atScene = false;
    const update = () => setShown(pastHero && !atFooter && !atScene);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) pastHero = !e.isIntersecting && e.boundingClientRect.top < 0;
        else atFooter = e.isIntersecting;
      }
      update();
    });
    io.observe(hero);
    if (footer) io.observe(footer);
    // Only the foot of the screen counts, where the bar stands.
    const foot = new IntersectionObserver(
      ([e]) => {
        atScene = e.isIntersecting;
        update();
      },
      { rootMargin: "-85% 0px 0px 0px" },
    );
    const scene = document.querySelector("[data-full-scene]");
    if (scene) foot.observe(scene);
    return () => {
      io.disconnect();
      foot.disconnect();
    };
  }, []);

  return (
    <nav
      aria-label="Book with Thrill Rwanda"
      inert={!shown}
      className={cn(
        "fixed bottom-5 left-3 right-[5.25rem] z-40 flex gap-2 rounded-[2px] bg-forest-950/90 p-1.5 shadow-[0_12px_32px_-8px_rgb(4_14_10/0.55)] ring-1 ring-white/10 backdrop-blur-xl transition-[transform,opacity] duration-500 [transition-timing-function:var(--ease-out-expo)] sm:bottom-6 sm:left-6 sm:right-[6.5rem] lg:hidden",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[140%] opacity-0",
      )}
    >
      {trip ? (
        <Link
          href="/experiences"
          data-service="TRIP"
          data-placement="HOME_BAR"
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[2px] bg-sun-500 text-sm font-semibold text-forest-950 transition-colors active:bg-sun-300"
        >
          <Compass className="size-4" aria-hidden />
          {trip}
        </Link>
      ) : null}
      {flight ? (
        <Link
          href="/flights"
          data-service="FLIGHT"
          data-placement="HOME_BAR"
          className={cn(
            "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[2px] text-sm font-semibold transition-colors",
            trip ? "bg-white/10 text-white ring-1 ring-white/20 active:bg-white/20" : "bg-sun-500 text-forest-950",
          )}
        >
          <Plane className="size-4" aria-hidden />
          {flight}
        </Link>
      ) : null}
    </nav>
  );
}
