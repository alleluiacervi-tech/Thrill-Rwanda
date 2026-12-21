"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { journeyThread, RELIEF_MAP, type JourneyStop } from "@/lib/rwanda-journey";
import { cn } from "@/lib/utils";
import { canUseLiveMap, LiveMap } from "@/components/journey/live-map";

const noop = () => () => {};

/**
 * One crossing of Rwanda, scrolled like a story. The map stays beside the
 * page while the places move with the finger. The gold trail draws behind
 * the camera, and each place's silent film covers the map once you arrive.
 * The last story pulls back to the whole country.
 *
 * A pin still jumps straight to a place. With reduced motion the camera
 * cuts, the trail is already drawn to the current place, and the film stays off.
 */

const TILT = 12;
const ZOOM = 1.72;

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

function threadPath(stops: JourneyStop[]) {
  return stops.map((stop, i) => `${i === 0 ? "M" : "L"} ${stop.x} ${stop.y}`).join(" ");
}

/** Fraction of the thread's length covered by the first `traveled` places. */
function threadDrawn(stops: JourneyStop[], traveled: number) {
  if (traveled <= 1 || stops.length < 2) return 0;
  const lengths: number[] = [];
  for (let i = 1; i < stops.length; i++) {
    lengths.push(Math.hypot(stops[i].x - stops[i - 1].x, stops[i].y - stops[i - 1].y));
  }
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (!total) return 0;
  const walked = lengths.slice(0, traveled - 1).reduce((sum, length) => sum + length, 0);
  return Math.min(1, walked / total);
}

function Map({
  stops,
  active,
  drawn,
  onSelect,
}: {
  stops: JourneyStop[];
  active: number;
  /** 0 at the first place, 1 when the trail has reached the last. */
  drawn: number;
  onSelect: (step: number) => void;
}) {
  const reduced = useReducedMotion();
  const stop = active > 0 ? stops[active - 1] : null;
  const k = stop ? ZOOM : 1;
  const dx = stop ? 50 - stop.x : 0;
  const dy = stop ? 50 - stop.y : 0;
  const move = reduced ? "none" : "transform 700ms var(--ease-out-quint)";
  const d = threadPath(stops);
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#e9e5d8]" style={{ perspective: "1400px" }}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          aspectRatio: `${RELIEF_MAP.width} / ${RELIEF_MAP.height}`,
          width: `min(100cqw, calc(100cqh * ${RELIEF_MAP.width / RELIEF_MAP.height}))`,
          transformOrigin: "50% 50%",
          transform: `translate(-50%, -50%) rotateX(${TILT}deg) scale(${k}) translate(${dx}%, ${dy}%)`,
          transition: move,
          ["--k" as string]: k,
        }}
      >
        <Image
          src={RELIEF_MAP.src}
          alt="Relief map of Rwanda showing its volcanoes, lakes, forests and savannah"
          fill
          sizes="(min-width: 1024px) 70vw, 100vw"
          className="select-none object-contain"
          draggable={false}
        />
        {d ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d={d} fill="none" stroke="#0f3a2c" strokeWidth="3.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.28" />
            <path
              d={d}
              fill="none"
              stroke="#f8c300"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              pathLength={1}
              className="journey-thread-gold"
              style={{ strokeDashoffset: 1 - drawn }}
            />
          </svg>
        ) : null}
        {stops.map((s, i) => {
          const on = active === i + 1;
          const label = on || active === 0;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              aria-label={s.place}
              onClick={() => onSelect(i + 1)}
              className={cn(
                "absolute size-11 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-950",
                on ? "z-20" : "z-10",
              )}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                transform: `translate(-50%, -50%) rotateX(${-TILT}deg) scale(calc(1 / var(--k)))`,
                transformOrigin: "50% 50%",
                transition: move,
              }}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white",
                  on ? "bg-sun-400" : "bg-forest-950",
                )}
              />
              {label ? (
                <span
                  className={cn(
                    "pointer-events-none absolute left-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold shadow-[0_6px_18px_-6px_rgb(4_14_10/0.6)]",
                    s.labelBelow ? "top-[calc(50%+10px)]" : "bottom-[calc(50%+10px)]",
                    "-translate-x-1/2",
                    on ? "bg-sun-400 text-forest-950" : "bg-forest-950/88 text-white",
                  )}
                >
                  {s.short}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_rgb(30_40_30/0.18)]" />
    </div>
  );
}

const mapChip =
  "rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-forest-950 shadow-[var(--shadow-lift)] ring-1 ring-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-800";

/**
 * After the camera settles, one silent film covers the map. Opacity only.
 * "Map" fades it back off without leaving the place. Reduced motion never mounts it.
 */
function MapFilm({
  video,
  placeId,
  settle,
  play,
  onCover,
}: {
  video?: string;
  placeId: string;
  settle: number;
  /** Pause while the map is off screen. The fade itself is unchanged. */
  play: boolean;
  onCover: (open: boolean) => void;
}) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const settleRef = React.useRef(settle);
  const key = `${placeId}\0${video ?? ""}`;
  const [src, setSrc] = React.useState<string | undefined>(video);
  const [revealed, setRevealed] = React.useState<string | null>(null);
  // Remember the last clip so it can fade off after the place changes. The
  // cover itself is derived, so a new place starts hidden without an effect.
  if (video && src !== video) setSrc(video);
  const clip = video ?? src;
  const cover = Boolean(video) && revealed === key;

  React.useEffect(() => {
    settleRef.current = settle;
  }, [settle]);

  React.useEffect(() => {
    const dropped = window.setTimeout(() => onCover(false), 0);
    if (!video) {
      const hide = window.setTimeout(() => setSrc(undefined), 450);
      return () => {
        window.clearTimeout(dropped);
        window.clearTimeout(hide);
      };
    }
    const show = window.setTimeout(() => {
      setRevealed(key);
      onCover(true);
    }, settleRef.current);
    return () => {
      window.clearTimeout(dropped);
      window.clearTimeout(show);
    };
  }, [video, key, onCover]);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || !clip) return;
    node.muted = true;
    if (!play) {
      node.pause();
      return;
    }
    const pending = node.play();
    if (pending) pending.catch(() => undefined);
    return () => node.pause();
  }, [clip, play]);

  if (!clip) return null;
  return (
    <div
      aria-hidden
      className={cn("journey-film absolute inset-0 z-30 bg-forest-950", cover ? "opacity-100" : "pointer-events-none opacity-0")}
    >
      <video ref={ref} key={clip} src={clip} muted loop playsInline preload="auto" tabIndex={-1} className="h-full w-full object-cover" />
    </div>
  );
}

function Story({ stop, index, total }: { stop: JourneyStop; index: number; total: number }) {
  return (
    <article>
      <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.16em] text-forest-700">
        <span className="tnum shrink-0 whitespace-nowrap">
          {String(index + 1).padStart(2, "0")}
          <span className="text-[var(--ink-faint)]"> / {String(total).padStart(2, "0")}</span>
        </span>
        <span aria-hidden className="h-px w-6 shrink-0 bg-current" />
        <span className="min-w-0">{stop.place} · {stop.region}</span>
      </p>
      <h3 className="mt-3 text-display-sm">{stop.title}</h3>
      <div className="relative mt-5 aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-forest-950">
        <Image src={stop.image} alt={stop.imageAlt} fill sizes="(min-width: 1024px) 24rem, 100vw" className="object-cover" />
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
  );
}

function Route({
  places,
  traveled,
  active,
  reduced,
  onSelect,
}: {
  places: JourneyStop[];
  traveled: number;
  active: number;
  reduced: boolean;
  onSelect: (step: number) => void;
}) {
  return (
    <ol aria-label="Places along the crossing" className="flex items-center pb-1 pt-3">
      {places.map((place, i) => {
        const step = i + 1;
        const filled = i > 0 && traveled >= step;
        return (
          <li key={place.id} className={cn("flex items-center", i > 0 && "min-w-0 flex-1")}>
            {i > 0 ? (
              <span className="relative mx-0.5 h-px min-w-2 flex-1 bg-[var(--line-strong)]" aria-hidden>
                <span
                  className="absolute inset-0 bg-sun-500"
                  style={{
                    clipPath: filled ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
                    transition: reduced ? "none" : "clip-path 700ms var(--ease-out-quint)",
                  }}
                />
              </span>
            ) : null}
            <button
              type="button"
              aria-current={active === step ? "step" : undefined}
              aria-label={place.place}
              onClick={() => onSelect(step)}
              className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-800"
            >
              <span
                className={cn(
                  "block size-2.5 rounded-full ring-2 ring-[var(--paper)]",
                  active === step ? "bg-sun-400" : traveled >= step ? "bg-forest-800" : "bg-[var(--line-strong)]",
                )}
              />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function RwandaJourney({ stops, cta = true }: { stops: JourneyStop[]; cta?: boolean }) {
  const [active, setActive] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [near, setNear] = React.useState(false);
  const [mapHeld, setMapHeld] = React.useState(false);
  const [filmOn, setFilmOn] = React.useState(false);
  const [inView, setInView] = React.useState(false);
  const onCover = React.useCallback((open: boolean) => setFilmOn(open), []);
  const capable = React.useSyncExternalStore(noop, canUseLiveMap, () => false);
  const live = capable && near;
  const reduced = useReducedMotion();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const dockRef = React.useRef<HTMLDivElement>(null);
  const mapFrameRef = React.useRef<HTMLDivElement>(null);
  const steps = React.useRef<(HTMLElement | null)[]>([]);
  // A pin jump ignores the places the scroll passes on the way.
  const jump = React.useRef<number | null>(null);
  const jumpTimer = React.useRef(0);
  const activeRef = React.useRef(0);
  const measureRef = React.useRef<() => void>(() => {});
  const places = React.useMemo(() => journeyThread(stops), [stops]);
  const total = places.length + (cta ? 2 : 1);
  const closing = cta && active === places.length + 1;
  const place = active >= 1 && active <= places.length ? places[active - 1] : null;
  const traveled = closing ? places.length : place ? active : 0;
  const drawn = threadDrawn(places, traveled);
  const mapActive = place ? active : 0;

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
    const frame = mapFrameRef.current;
    if (!frame || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    if (reduced) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const looking = (entry?.intersectionRatio ?? 0) >= 0.35;
        setInView((on) => (on === looking ? on : looking));
      },
      { threshold: [0, 0.35, 0.5] },
    );
    io.observe(frame);
    return () => io.disconnect();
  }, [reduced]);

  // Whichever story is at the reading line is the place. On a phone that
  // line sits just under the map, because the map covers the top.
  React.useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (jump.current !== null) return;
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      const dockBottom = dockRef.current?.getBoundingClientRect().bottom ?? 0;
      const raw = wide ? window.innerHeight * 0.5 : dockBottom + 16;
      const line = Math.max(24, Math.min(window.innerHeight - 24, raw));
      let best = 0;
      let bestDist = Infinity;
      steps.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dist = rect.top <= line && rect.bottom >= line ? 0 : Math.min(Math.abs(rect.top - line), Math.abs(rect.bottom - line));
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      if (best === activeRef.current) return;
      activeRef.current = best;
      setActive(best);
      setMapHeld(false);
    };
    measureRef.current = measure;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [stops.length, total]);

  React.useEffect(() => {
    const release = () => {
      jump.current = null;
    };
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.clearTimeout(jumpTimer.current);
    };
  }, []);

  function select(step: number) {
    jump.current = step;
    activeRef.current = step;
    window.clearTimeout(jumpTimer.current);
    setMapHeld(false);
    setActive(step);
    steps.current[step]?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    jumpTimer.current = window.setTimeout(() => {
      if (jump.current === step) jump.current = null;
      measureRef.current();
    }, reduced ? 80 : 900);
  }

  const spoken = place ? place.place : closing ? "Link them in one trip" : "The whole country";
  const beat = "scroll-mt-[calc(38svh+9.25rem)] py-8 transition-opacity duration-[280ms] ease-[var(--ease-out-quint)] motion-reduce:transition-none lg:scroll-mt-32 lg:py-12";

  return (
    <div ref={rootRef} className="relative lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-12">
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
      <div
        ref={dockRef}
        className="sticky top-[4.5rem] z-10 -mx-5 bg-[var(--paper)] px-5 pb-2 pt-2 sm:-mx-8 sm:px-8 lg:top-28 lg:order-2 lg:mx-0 lg:h-[calc(100svh-9rem)] lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-0"
      >
        <div className="flex h-[38svh] flex-col lg:h-full">
          <div
            ref={mapFrameRef}
            className="relative min-h-0 flex-1 overflow-hidden rounded-[var(--radius-panel)] bg-[#e9e5d8] shadow-[var(--shadow-float)] ring-1 ring-black/5 [container-type:size]"
          >
            <Map stops={places} active={mapActive} drawn={drawn} onSelect={select} />
            {live ? (
              <div
                className={cn(
                  "absolute inset-0 z-10 overflow-hidden transition-opacity duration-700",
                  ready ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <LiveMap stops={places} active={mapActive} traveled={traveled} onReady={() => setReady(true)} onSelect={select} />
              </div>
            ) : null}
            <MapFilm
              video={reduced || mapHeld ? undefined : place?.video}
              placeId={place?.id ?? ""}
              settle={live && ready ? 1400 : 900}
              play={inView}
              onCover={onCover}
            />
            {mapActive !== 0 ? (
              <div className="absolute left-3 top-3 z-40 flex gap-2">
                <button type="button" onClick={() => select(0)} className={mapChip}>
                  Whole country
                </button>
                {filmOn ? (
                  <button type="button" onClick={() => setMapHeld(true)} className={mapChip}>
                    Map
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
          <Route places={places} traveled={traveled} active={mapActive} reduced={reduced} onSelect={select} />
        </div>
      </div>

      <ol className="relative lg:order-1">
        <li
          ref={(el) => {
            steps.current[0] = el;
          }}
          data-step={0}
          className={cn(beat, "lg:flex lg:min-h-[42vh] lg:items-center", active === 0 ? "opacity-100" : "opacity-90 [&_img]:opacity-50")}
        >
          <div>
            <h3 className="text-display-sm">Volcanoes in the north, a Great Lake in the west, savannah in the east</h3>
            <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">All within a day&apos;s drive of Kigali.</p>
          </div>
        </li>
        {places.map((stop, i) => (
          <li
            key={stop.id}
            ref={(el) => {
              steps.current[i + 1] = el;
            }}
            data-step={i + 1}
            className={cn(beat, active === i + 1 ? "opacity-100" : "opacity-90 [&_img]:opacity-50")}
          >
            <Story stop={stop} index={i} total={places.length} />
          </li>
        ))}
        {cta ? (
          <li
            ref={(el) => {
              steps.current[places.length + 1] = el;
            }}
            data-step={places.length + 1}
            className={cn(beat, "lg:flex lg:min-h-[36vh] lg:items-center", closing ? "opacity-100" : "opacity-90 [&_img]:opacity-50")}
          >
            <div>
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
            </div>
          </li>
        ) : null}
      </ol>
    </div>
  );
}
