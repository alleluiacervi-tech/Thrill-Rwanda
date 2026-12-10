"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RELIEF_MAP, type JourneyStop } from "@/lib/rwanda-journey";
import { cn } from "@/lib/utils";
import { canUseLiveMap, LiveMap } from "@/components/journey/live-map";

const noop = () => () => {};

/**
 * A scroll journey across Rwanda: a tilted relief map stays in view while
 * the reader scrolls, and the camera glides to each place as its story
 * reaches the middle of the screen. The first step shows the whole country.
 *
 * Camera moves are CSS transforms on one image (no map service, nothing to
 * load but the picture). Clips play only for the stop in view. With reduced
 * motion the map still follows, without gliding, and clips stay as stills.
 */

const TILT = 22;
const ZOOM = 2.1;

function useReducedMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

function Map({ stops, active }: { stops: JourneyStop[]; active: number }) {
  const reduced = useReducedMotion();
  const stop = active > 0 ? stops[active - 1] : null;
  const k = stop ? ZOOM : 1;
  const dx = stop ? 50 - stop.x : 0;
  const dy = stop ? 50 - stop.y : 0;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-card)] bg-[#e9e5d8]" style={{ perspective: "1400px" }}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          aspectRatio: `${RELIEF_MAP.width} / ${RELIEF_MAP.height}`,
          width: `min(100cqw, calc(100cqh * ${RELIEF_MAP.width / RELIEF_MAP.height}))`,
          transformOrigin: "50% 50%",
          transform: `translate(-50%, -50%) rotateX(${TILT}deg) scale(${k}) translate(${dx}%, ${dy}%)`,
          transition: reduced ? "none" : "transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)",
          ["--k" as string]: k,
        }}
      >
        <Image
          src={RELIEF_MAP.src}
          alt="Relief map of Rwanda showing its volcanoes, lakes, forests and savannah"
          fill
          sizes="(min-width: 1024px) 1600px, 1200px"
          className="select-none object-contain"
          draggable={false}
        />
        {stops.map((s, i) => {
          const on = active === i + 1;
          // Overview: every label. On a stop: only its own label, the others as dots.
          const label = on || active === 0;
          return (
            <span
              key={s.id}
              className={cn("absolute flex items-center", s.labelBelow ? "flex-col-reverse" : "flex-col")}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                transform: `translate(-50%, ${s.labelBelow ? "0" : "-100%"}) rotateX(${-TILT}deg) scale(calc(1 / var(--k)))`,
                transformOrigin: s.labelBelow ? "50% 0%" : "50% 100%",
                transition: reduced ? "none" : "transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {label ? (
                <span
                  className={cn(
                    "flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold shadow-[0_6px_18px_-6px_rgb(4_14_10/0.6)] transition-colors duration-500 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs",
                    on ? "bg-sun-400 text-forest-950" : "bg-forest-950/85 text-white",
                  )}
                >
                  <MapPin className="size-3 sm:size-3.5" aria-hidden />
                  <span className="hidden lg:inline">{s.place}</span>
                  <span className="lg:hidden">{s.short}</span>
                </span>
              ) : null}
              <span aria-hidden className={cn("block w-px", label ? "h-2.5" : "h-0", on ? "bg-sun-400" : "bg-forest-950/70")} />
              <span aria-hidden className={cn("block size-2 rounded-full ring-2 ring-white/90", on ? "bg-sun-400" : "bg-forest-950")} />
            </span>
          );
        })}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_rgb(30_40_30/0.18)]" />
    </div>
  );
}

function StopMedia({ stop, active }: { stop: JourneyStop; active: boolean }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  React.useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (active && !reduced) video.play().catch(() => undefined);
    else video.pause();
  }, [active, reduced]);
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-forest-950">
      <Image src={stop.image} alt={stop.imageAlt} fill sizes="(min-width: 1024px) 34vw, 100vw" className="object-cover" />
      {stop.video && !reduced ? (
        <video
          ref={ref}
          src={active ? stop.video : undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          tabIndex={-1}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", active ? "opacity-100" : "opacity-0")}
        />
      ) : null}
    </div>
  );
}

export function RwandaJourney({ stops, cta = true }: { stops: JourneyStop[]; cta?: boolean }) {
  const [active, setActive] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  // MapLibre and its tiles wait until the journey is near the screen.
  const [near, setNear] = React.useState(false);
  const capable = React.useSyncExternalStore(noop, canUseLiveMap, () => false);
  const live = capable && near;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const steps = React.useRef<(HTMLElement | null)[]>([]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNear(true);
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.current.forEach((el) => el && seen.observe(el));
    return () => seen.disconnect();
  }, [stops.length]);

  return (
    <div ref={rootRef} className="relative lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
      {/* The map: pinned under the header on phones, beside the stories on wide screens. */}
      <div className="sticky top-[4.5rem] z-10 -mx-5 h-[42svh] bg-[var(--paper)] px-5 pb-3 pt-2 sm:-mx-8 sm:px-8 lg:order-2 lg:top-28 lg:mx-0 lg:h-[calc(100svh-9rem)] lg:px-0 lg:pb-0 lg:pt-0">
        <div className="relative h-full [container-type:size]">
          <Map stops={stops} active={active} />
          {live ? (
            <div
              className={cn(
                "absolute inset-0 overflow-hidden rounded-[var(--radius-card)] transition-opacity duration-700",
                ready ? "opacity-100" : "opacity-0",
              )}
            >
              <LiveMap stops={stops} active={active} onReady={() => setReady(true)} />
            </div>
          ) : null}
        </div>
      </div>

      <ol className="relative lg:order-1">
        <li
          ref={(el) => {
            steps.current[0] = el;
          }}
          data-step={0}
          className="flex min-h-[55svh] flex-col justify-center py-10 lg:min-h-[80svh]"
        >
          <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Scroll to travel</p>
          <p className="mt-3 max-w-md font-display text-3xl leading-tight sm:text-4xl">
            Volcanoes in the north, a Great Lake in the west, savannah in the east, all within a day&apos;s drive of Kigali.
          </p>
        </li>
        {stops.map((stop, i) => (
          <li
            key={stop.id}
            ref={(el) => {
              steps.current[i + 1] = el;
            }}
            data-step={i + 1}
            className="flex min-h-[75svh] flex-col justify-center py-10 lg:min-h-[85svh]"
          >
            <article
              className={cn(
                "transition-opacity duration-500",
                active === i + 1 ? "opacity-100" : "opacity-45",
              )}
            >
              <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.16em] text-forest-700">
                <span className="tnum">{String(i + 1).padStart(2, "0")}</span>
                <span aria-hidden className="h-px w-6 bg-current" />
                {stop.place} · {stop.region}
              </p>
              <h3 className="mt-3 text-display-sm">{stop.title}</h3>
              <div className="mt-5">
                <StopMedia stop={stop} active={active === i + 1} />
              </div>
              <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{stop.body}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {stop.highlights.map((h) => (
                  <li key={h} className="rounded-full border border-[var(--line-strong)] px-3 py-1 text-sm">
                    {h}
                  </li>
                ))}
              </ul>
              {stop.link ? (
                <Link href={stop.link.href} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-forest-800 underline underline-offset-4">
                  {stop.link.label} <ArrowRight className="size-4" aria-hidden />
                </Link>
              ) : null}
            </article>
          </li>
        ))}
        {cta ? (
          <li className="flex min-h-[40svh] flex-col justify-center py-10">
            <h3 className="text-display-sm">Link them in one trip</h3>
            <p className="mt-3 max-w-md text-[var(--ink-muted)]">
              Gorillas and the savannah, the lake and the forest: our Kigali desk plans the route, the drives and the stays.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/tours">See trips</Button>
              <Button href="/tembera-iwacu" variant="outline">
                Tembera i Wacu
              </Button>
            </div>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
