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
 * Rwanda as one map. Scrolling it into view holds the country, then the
 * camera flies to the volcanoes and that silent film opens in the same
 * frame. Choosing a place still flies there; "Map" fades the film off.
 * The story keeps the still.
 *
 * Camera moves on the relief are CSS transforms on one image. The thread
 * draws once. With reduced motion the map stays put until a place is
 * chosen, the thread is already there, and the film stays off.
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
  return journeyThread(stops)
    .map((stop, i) => `${i === 0 ? "M" : "L"} ${stop.x} ${stop.y}`)
    .join(" ");
}

function Map({
  stops,
  active,
  onSelect,
}: {
  stops: JourneyStop[];
  active: number;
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
            <path d={d} fill="none" stroke="#0f3a2c" strokeWidth="3.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} className="journey-thread" opacity="0.45" />
            <path d={d} fill="none" stroke="#f8c300" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} className="journey-thread" />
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

function Story({ stop }: { stop: JourneyStop | null }) {
  if (!stop) {
    return (
      <div className="journey-story">
        <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">The country</p>
        <h3 className="mt-3 text-display-sm">Volcanoes in the north, a Great Lake in the west, savannah in the east</h3>
        <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
          All within a day&apos;s drive of Kigali.
        </p>
      </div>
    );
  }
  return (
    <article className="journey-story">
      <p className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.16em] text-forest-700">
        <span aria-hidden className="h-px w-6 bg-current" />
        {stop.place} · {stop.region}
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
  const mapFrameRef = React.useRef<HTMLDivElement>(null);
  const railRef = React.useRef<HTMLDivElement>(null);
  const led = React.useRef(false);
  const followed = React.useRef(false);
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const stop = active > 0 ? stops[active - 1] : null;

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

  // The country is the first frame. Once the map is actually on screen, the
  // volcanoes film follows. A flick past the section does not start it, and
  // a click always wins over the scroll.
  React.useEffect(() => {
    const frame = mapFrameRef.current;
    if (!frame || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    if (reduced) return;
    const step = stops.findIndex((stop) => stop.id === "volcanoes") + 1;
    if (step <= 0) return;
    let dwell = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        const ratio = entry?.intersectionRatio ?? 0;
        const looking = ratio >= 0.35;
        setInView((on) => (on === looking ? on : looking));
        if (led.current || followed.current) return;
        window.clearTimeout(dwell);
        if (ratio < 0.5) return;
        dwell = window.setTimeout(() => {
          if (led.current || followed.current) return;
          followed.current = true;
          setMapHeld(false);
          setActive(step);
        }, 200);
      },
      { threshold: [0, 0.35, 0.5] },
    );
    io.observe(frame);
    return () => {
      io.disconnect();
      window.clearTimeout(dwell);
    };
  }, [reduced, stops]);

  React.useEffect(() => {
    const tab = active > 0 ? tabs.current[active - 1] : null;
    const rail = railRef.current;
    if (!tab || !rail) return;
    const left = tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2;
    rail.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  }, [active, reduced]);

  function onTabKey(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % stops.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + stops.length) % stops.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = stops.length - 1;
    else return;
    event.preventDefault();
    select(next + 1);
    tabs.current[next]?.focus();
  }

  function select(step: number) {
    led.current = true;
    setMapHeld(false);
    setActive(step);
    setInView(true);
  }

  return (
    <div ref={rootRef}>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-10">
        <div className="order-2 lg:order-1 lg:pt-2">
          <div role="tabpanel" id="journey-place" aria-labelledby={stop ? `journey-tab-${stop.id}` : undefined}>
            <Story stop={stop ?? null} />
          </div>
          {cta ? (
            <div className="mt-8 border-t border-[var(--line)] pt-6">
              <p className="font-display text-2xl leading-tight">Link them in one trip</p>
              <p className="mt-2 max-w-md text-[var(--ink-muted)]">
                Gorillas and the savannah, the lake and the forest: our Kigali desk plans the route, the drives and the stays.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/tours">See trips</Button>
                <Button href="/tembera-iwacu" variant="outline">
                  Tembera i Wacu
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="order-1 lg:order-2">
          <div ref={mapFrameRef} className="relative h-[min(78vw,26rem)] overflow-hidden rounded-[var(--radius-panel)] bg-[#e9e5d8] shadow-[var(--shadow-float)] ring-1 ring-black/5 sm:h-[30rem] lg:h-[min(72vh,40rem)] [container-type:size]">
            <Map stops={stops} active={active} onSelect={select} />
            {live ? (
              <div
                className={cn(
                  "absolute inset-0 z-10 overflow-hidden transition-opacity duration-700",
                  ready ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <LiveMap stops={stops} active={active} onReady={() => setReady(true)} onSelect={select} />
              </div>
            ) : null}
            <MapFilm
              video={reduced || mapHeld ? undefined : stop?.video}
              placeId={stop?.id ?? ""}
              settle={live && ready ? 1400 : 900}
              play={inView}
              onCover={onCover}
            />
            {active !== 0 ? (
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
        </div>
      </div>

      <div
        ref={railRef}
        role="tablist"
        aria-label="Places in Rwanda"
        className="no-bar -mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 py-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0"
      >
        {stops.map((s, i) => {
          const selected = active === i + 1;
          return (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`journey-tab-${s.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="journey-place"
              tabIndex={selected || (active === 0 && i === 0) ? 0 : -1}
              onClick={() => select(i + 1)}
              onKeyDown={(event) => onTabKey(event, i)}
              className="w-[5.75rem] shrink-0 snap-start text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-800"
            >
              <span
                className={cn(
                  "relative block aspect-square overflow-hidden rounded-2xl bg-forest-950 ring-2 ring-offset-2 ring-offset-white",
                  selected ? "ring-sun-500" : "ring-transparent",
                )}
              >
                <Image src={s.image} alt="" fill sizes="92px" className="object-cover" />
              </span>
              <span className={cn("mt-1.5 block text-xs font-semibold leading-tight", selected ? "text-forest-950" : "text-[var(--ink-muted)]")}>
                {s.short}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
