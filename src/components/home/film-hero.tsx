"use client";

import * as React from "react";
import { MapPin, Maximize, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { rwandaFilm, type FilmChapter } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * The homepage hero: the Rwanda film, full-bleed, framed by Imigongo
 * corner brackets.
 *
 * Two layers, so the first screen stays fast:
 *  1. Ambient. The still is in the server HTML and is the largest paint.
 *     A short silent loop fades in over it once it plays: a landscape cut,
 *     or a portrait one on tall screens. Only with motion allowed, no data
 *     saver and the hero video switch on (Admin → Settings). It pauses when
 *     the hero is scrolled away. A caption names the place on screen.
 *  2. The film. The full minute with sound. Nothing downloads until the
 *     visitor points at or presses play; it then plays in place with its own
 *     controls (scrub, mute, full screen, close with Esc) and pauses when
 *     scrolled away.
 *
 * The hero's type is passed in as children and steps aside while the film
 * plays. <FilmPlayButton /> can sit anywhere inside it.
 */

const PORTRAIT = "(max-aspect-ratio: 4/5)";

function subscribeTo(query: string) {
  return (onChange: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  };
}

function useMedia(query: string) {
  const subscribe = React.useMemo(() => subscribeTo(query), [query]);
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function saveData() {
  return !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
}

/** True only in the browser, with motion allowed and no data saver. */
function useMotionAllowed() {
  return useMedia("(prefers-reduced-motion: no-preference)") && typeof navigator !== "undefined" && !saveData();
}

/** 1080p only where it shows: a wide or dense screen, without a data saver. */
function filmSource() {
  const pixels = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
  return pixels >= 1600 && !saveData() ? rwandaFilm.film.large : rwandaFilm.film.small;
}

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function chapterAt(chapters: FilmChapter[], t: number) {
  let i = 0;
  while (i + 1 < chapters.length && chapters[i + 1].at <= t) i++;
  return i;
}

type FullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

type Film = {
  open: () => void;
  prefetch: () => void;
  /** Callback ref for the play button, so focus can return to it when the film closes. */
  registerPlay: (el: HTMLButtonElement | null) => void;
};

const FilmContext = React.createContext<Film | null>(null);

export function FilmHero({
  video = true,
  next,
  className,
  children,
}: {
  /** Admin → Settings: off keeps the ambient layer as a still. The film still plays on request. */
  video?: boolean;
  /** Id of the section after the hero, for the scroll cue. */
  next?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { chapters, duration } = rwandaFilm;
  const motion = useMotionAllowed() && video;
  const portrait = useMedia(PORTRAIT);

  const heroRef = React.useRef<HTMLElement>(null);
  const ambientRef = React.useRef<HTMLVideoElement>(null);
  const filmRef = React.useRef<FullscreenVideo>(null);
  const playRef = React.useRef<HTMLButtonElement>(null);

  const [onScreen, setOnScreen] = React.useState(true);
  const [ambientLive, setAmbientLive] = React.useState(false);
  const [chapter, setChapter] = React.useState(0);

  const [theatre, setTheatre] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [time, setTime] = React.useState(0);
  const [buffering, setBuffering] = React.useState(false);

  // Arm the corners for their draw-in once the script runs, then draw them at first sight.
  React.useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === "undefined") return;
    hero.dataset.armed = "";
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(!!e?.isIntersecting);
        if (e?.isIntersecting) hero.dataset.drawn = "";
      },
      { threshold: 0.15 },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  // The ambient loop runs only while the hero is on screen and the film is not playing.
  React.useEffect(() => {
    const ambient = ambientRef.current;
    if (!ambient) return;
    if (onScreen && !theatre) ambient.play().catch(() => {});
    else ambient.pause();
  }, [onScreen, theatre, motion, portrait]);

  // Scrolling the film away pauses it; it does not resume by itself.
  React.useEffect(() => {
    if (!onScreen) filmRef.current?.pause();
  }, [onScreen]);

  const onAmbientTime = () => {
    const ambient = ambientRef.current;
    if (ambient) setChapter(chapterAt(chapters, ambient.currentTime));
  };

  /** Point the film at its file; nothing is fetched before this. */
  const load = React.useCallback((preload: "metadata" | "auto") => {
    const film = filmRef.current;
    if (!film) return;
    if (!film.getAttribute("src")) {
      film.preload = preload;
      film.src = filmSource();
      setLoaded(true);
    }
  }, []);

  /** Runs inside the click, so the browser allows sound. */
  const open = React.useCallback(() => {
    const film = filmRef.current;
    if (!film) return;
    load("auto");
    setTheatre(true);
    film.muted = false;
    if (film.ended) film.currentTime = 0;
    film.play().catch(() => {
      // Sound refused: play muted, and leave the unmute button to the visitor.
      film.muted = true;
      film.play().catch(() => {});
    });
  }, [load]);

  const prefetch = React.useCallback(() => load("metadata"), [load]);

  const close = React.useCallback(() => {
    filmRef.current?.pause();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setTheatre(false);
    // Hand focus back to the button that opened the film.
    requestAnimationFrame(() => playRef.current?.focus({ preventScroll: true }));
  }, []);

  const togglePlay = () => {
    const film = filmRef.current;
    if (!film) return;
    if (film.paused) film.play().catch(() => {});
    else film.pause();
  };

  const toggleMute = () => {
    const film = filmRef.current;
    if (film) film.muted = !film.muted;
  };

  const fullscreen = () => {
    const hero = heroRef.current;
    const film = filmRef.current;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (hero?.requestFullscreen) hero.requestFullscreen().catch(() => film?.webkitEnterFullscreen?.());
    // iPhone Safari: only the video element itself can go full screen.
    else film?.webkitEnterFullscreen?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!theatre) return;
    const tag = (e.target as HTMLElement).tagName;
    if (e.key === "Escape" && !document.fullscreenElement) {
      e.preventDefault();
      close();
    } else if ((e.key === " " || e.key === "k") && tag !== "BUTTON" && tag !== "INPUT") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "m") {
      toggleMute();
    } else if (e.key === "f") {
      fullscreen();
    }
  };

  const registerPlay = React.useCallback((el: HTMLButtonElement | null) => {
    playRef.current = el;
  }, []);
  const film = React.useMemo(() => ({ open, prefetch, registerPlay }), [open, prefetch, registerPlay]);
  const current = chapters[chapter];
  const progress = Math.min(100, (time / duration) * 100);

  return (
    <FilmContext.Provider value={film}>
      <section
        ref={heroRef}
        data-film-hero
        onKeyDown={onKeyDown}
        className={cn(
          "on-dark relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#06140f] text-white",
          className,
        )}
      >
        {/* -------------------------------------------------- Ambient layer */}
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10 transition-[filter,transform,opacity] duration-1000 [transition-timing-function:var(--ease-out-expo)]",
            theatre && "scale-110 opacity-50 blur-2xl",
          )}
        >
          <picture>
            <source media={PORTRAIT} srcSet={rwandaFilm.poster.portrait} />
            <img
              src={rwandaFilm.poster.landscape}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </picture>
          {motion ? (
            <video
              ref={ambientRef}
              key={portrait ? "portrait" : "landscape"}
              src={portrait ? rwandaFilm.ambient.portrait : rwandaFilm.ambient.landscape}
              muted
              loop
              autoPlay
              playsInline
              preload="auto"
              tabIndex={-1}
              disablePictureInPicture
              onPlaying={() => setAmbientLive(true)}
              onTimeUpdate={onAmbientTime}
              onError={() => setAmbientLive(false)}
              className={cn(
                "absolute inset-0 size-full object-cover transition-opacity duration-1000",
                ambientLive ? "opacity-100" : "opacity-0",
              )}
            />
          ) : null}
        </div>

        {/* Scrims: a vignette for the corners, a ceiling for the header, a floor for the captions. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700",
            theatre ? "opacity-0" : "opacity-100",
          )}
          style={{
            background:
              "radial-gradient(120% 85% at 50% 50%, rgb(6 20 15 / 0.3) 0%, rgb(6 20 15 / 0.5) 55%, rgb(6 20 15 / 0.85) 100%), linear-gradient(180deg, rgb(6 20 15 / 0.65) 0%, transparent 24%, transparent 58%, rgb(10 38 29 / 0.85) 90%, rgb(15 58 44) 100%)",
          }}
        />
        {/* Film grain, so the still and the loop sit together. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        {/* -------------------------------------------------------- The film */}
        <video
          ref={filmRef}
          playsInline
          preload="none"
          aria-label="Rwanda in one minute, a film"
          aria-hidden={!theatre}
          tabIndex={-1}
          onPlaying={() => {
            setPlaying(true);
            setBuffering(false);
          }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setBuffering(true)}
          onCanPlay={() => setBuffering(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          onEnded={close}
          onClick={togglePlay}
          className={cn(
            "absolute inset-0 -z-10 size-full object-cover transition-opacity duration-700 [@media(max-aspect-ratio:6/5)]:object-contain",
            theatre ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />

        {/* --------------------------------------------------------- Corners */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-4 bottom-4 top-[5.25rem] transition-[opacity,transform] duration-700 [transition-timing-function:var(--ease-out-expo)] sm:inset-x-6 sm:bottom-6 lg:inset-x-9 lg:bottom-9 lg:top-[7.5rem]",
            theatre && "opacity-50",
          )}
        >
          <Corner className="left-0 top-0" />
          <Corner className="right-0 top-0 -scale-x-100" delay={0.12} />
          <Corner className="bottom-0 left-0 -scale-y-100" delay={0.24} />
          <Corner className="bottom-0 right-0 scale-[-1]" delay={0.36} />
        </div>

        {/* ------------------------------------------------------------ Type */}
        <div
          className={cn(
            "relative flex flex-1 items-center justify-center px-8 pb-32 pt-[clamp(8rem,17vh,11rem)] transition-[opacity,transform] duration-700 [transition-timing-function:var(--ease-out-expo)] sm:px-16 sm:pb-36",
            theatre && "pointer-events-none -translate-y-4 opacity-0",
          )}
          inert={theatre}
        >
          {children}
        </div>

        {/* ------------------------------------- Foot: chapter, cue, bearing */}
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 grid grid-cols-[1fr_auto_1fr] items-end gap-4 px-9 pb-10 transition-opacity duration-500 sm:px-14 sm:pb-12 lg:px-24 lg:pb-16",
            theatre && "pointer-events-none opacity-0",
          )}
          inert={theatre}
        >
          <div className="min-w-0">
            {ambientLive ? (
              <p
                key={chapter}
                className="anim-fade hidden items-center gap-1.5 truncate text-xs font-semibold text-white/75 sm:flex"
              >
                <MapPin className="size-3.5 shrink-0 text-sun-400" aria-hidden />
                {current.place}
              </p>
            ) : null}
          </div>

          {next ? (
            <a
              href={`#${next}`}
              aria-label="Scroll to explore"
              className="group/cue rounded-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-sun-400"
            >
              <svg viewBox="0 0 32 28" className="film-bob h-6 w-7 sm:h-7 sm:w-8" aria-hidden>
                <path d="M2 2h28L16 26Z" fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                <path d="M10 7h12l-6 10Z" className="fill-sun-400 transition group-hover/cue:fill-sun-300" />
              </svg>
            </a>
          ) : (
            <span />
          )}

          <span />
        </div>

        {/* ------------------------------------------------ Theatre controls */}
        {theatre ? (
          <>
            <button
              type="button"
              onClick={close}
              aria-label="Close the film"
              className="absolute right-20 top-[6.5rem] z-10 grid size-11 place-items-center rounded-full bg-black/35 text-white ring-1 ring-white/25 backdrop-blur-md transition hover:bg-white hover:text-forest-950 sm:right-28 lg:right-40 lg:top-[9rem]"
            >
              <X className="size-5" aria-hidden />
            </button>

            {buffering ? (
              <span
                aria-hidden
                className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-white/25 border-t-sun-400"
              />
            ) : null}

            <div className="anim-rise absolute inset-x-4 bottom-4 z-10 flex items-center gap-2 rounded-2xl bg-black/45 px-2.5 py-2 text-white ring-1 ring-white/15 backdrop-blur-xl sm:inset-x-auto sm:bottom-10 sm:left-1/2 sm:w-[min(42rem,calc(100%-8rem))] sm:-translate-x-1/2 sm:gap-4 sm:px-4">
              <button
                type="button"
                onClick={togglePlay}
                autoFocus
                aria-label={playing ? "Pause" : "Play"}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-sun-500 text-forest-950 transition hover:bg-sun-300"
              >
                {playing ? (
                  <Pause className="size-4 fill-current" aria-hidden />
                ) : (
                  <Play className="ml-0.5 size-4 fill-current" aria-hidden />
                )}
              </button>
              <span className="hidden w-[5.5rem] shrink-0 text-xs font-semibold tabular-nums text-white/85 sm:block">
                {clock(time)} / {clock(duration)}
              </span>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={time}
                disabled={!loaded}
                aria-label="Seek"
                aria-valuetext={`${clock(time)} of ${clock(duration)}`}
                onChange={(e) => {
                  const t = Number(e.currentTarget.value);
                  if (filmRef.current) filmRef.current.currentTime = t;
                  setTime(t);
                }}
                className="film-scrub min-w-0 flex-1"
                style={{ "--p": `${progress}%` } as React.CSSProperties}
              />
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className="grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-white/15"
              >
                {muted ? <VolumeX className="size-[1.125rem]" aria-hidden /> : <Volume2 className="size-[1.125rem]" aria-hidden />}
              </button>
              <button
                type="button"
                onClick={fullscreen}
                aria-label="Full screen"
                className="grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-white/15"
              >
                <Maximize className="size-[1.125rem]" aria-hidden />
              </button>
            </div>
          </>
        ) : null}
      </section>
    </FilmContext.Provider>
  );
}

/** The round gold play button that opens the film with sound. Sits inside <FilmHero>. */
export function FilmPlayButton({ className }: { className?: string }) {
  const film = React.useContext(FilmContext);
  if (!film) throw new Error("<FilmPlayButton> must sit inside <FilmHero>.");
  const { open, prefetch, registerPlay } = film;
  return (
    <button
      ref={registerPlay}
      type="button"
      onClick={open}
      // A mouse on its way to the button: fetch the film's index so play starts at once.
      onPointerEnter={(e) => e.pointerType === "mouse" && prefetch()}
      onFocus={prefetch}
      data-placement="HOME_FILM"
      className={cn(
        "group/play inline-flex items-center gap-3.5 rounded-full py-1 pl-1 pr-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
        className,
      )}
    >
      <span className="relative grid size-12 shrink-0 place-items-center">
        <span aria-hidden className="film-ripple absolute inset-0 rounded-full ring-1 ring-white/70 motion-reduce:hidden" />
        <span
          aria-hidden
          className="film-ripple absolute inset-0 rounded-full ring-1 ring-white/50 [animation-delay:1.4s] motion-reduce:hidden"
        />
        <span className="absolute inset-0 rounded-full bg-white/15 ring-1 ring-white/60 backdrop-blur-md transition duration-500 [transition-timing-function:var(--ease-spring)] group-hover/play:scale-110 group-hover/play:bg-white" />
        <Play
          className="relative ml-0.5 size-5 fill-white text-white transition group-hover/play:fill-forest-950 group-hover/play:text-forest-950"
          aria-hidden
        />
      </span>
      <span className="font-display text-lg leading-tight text-white">Watch the film</span>
    </button>
  );
}

/* ================================================================ Pieces */

/** A zigzag between two heights, from x0 to x1: the Imigongo sawtooth. */
function zig(x0: number, x1: number, step: number, yHigh: number, yLow: number, vertical = false) {
  const pts: string[] = [];
  for (let x = x0, i = 0; x <= x1; x += step, i++) {
    const y = i % 2 ? yHigh : yLow;
    pts.push(vertical ? `${y} ${x}` : `${x} ${y}`);
  }
  return `M${pts.join(" L")}`;
}

const TOP_ZIG = zig(26, 86, 5, 2.6, 7.4);
const SIDE_ZIG = zig(26, 86, 5, 2.6, 7.4, true);

/**
 * One corner bracket, drawn for the top left and mirrored for the others:
 * a double rule with a gold sawtooth run between, a nested-diamond medallion
 * where the arms meet, and a gold lozenge capping each arm. The strokes draw
 * themselves in; the medallion heart and the caps pop in after them.
 */
function Corner({ className, delay = 0 }: { className?: string; delay?: number }) {
  const d = (s: number) => ({ "--d": `${delay + s}s` }) as React.CSSProperties;
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn(
        "film-corner absolute size-[clamp(3.5rem,8vw,7rem)] overflow-visible drop-shadow-[0_2px_10px_rgb(0_0_0/0.35)]",
        className,
      )}
      fill="none"
      strokeLinecap="square"
    >
      {/* Outer and inner rules */}
      <path data-draw pathLength={1} style={d(0)} d="M1 99V1h98" stroke="white" strokeWidth="1.6" />
      <path data-draw pathLength={1} style={d(0.15)} d="M9 92V9h83" stroke="white" strokeOpacity="0.55" strokeWidth="1" />
      {/* Sawtooth runs between the rules */}
      <path data-draw pathLength={1} style={d(0.35)} d={TOP_ZIG} className="stroke-sun-400" strokeWidth="1.2" strokeLinejoin="miter" />
      <path data-draw pathLength={1} style={d(0.35)} d={SIDE_ZIG} className="stroke-sun-400" strokeWidth="1.2" strokeLinejoin="miter" />
      {/* Medallion at the crook: nested diamonds, gold heart */}
      <path data-draw pathLength={1} style={d(0.25)} d="M18 8.5 27.5 18 18 27.5 8.5 18Z" stroke="white" strokeWidth="1.2" />
      <path data-draw pathLength={1} style={d(0.45)} d="M18 12.5 23.5 18 18 23.5 12.5 18Z" stroke="white" strokeOpacity="0.7" strokeWidth="1" />
      <path data-pop style={d(0.9)} d="M18 15.4 20.6 18 18 20.6 15.4 18Z" className="fill-sun-400" />
      {/* Lozenges capping the arms */}
      <path data-pop style={d(1.05)} d="M95 1.5 98.5 5 95 8.5 91.5 5Z" className="fill-sun-400" />
      <path data-pop style={d(1.05)} d="M5 91.5 8.5 95 5 98.5 1.5 95Z" className="fill-sun-400" />
    </svg>
  );
}
