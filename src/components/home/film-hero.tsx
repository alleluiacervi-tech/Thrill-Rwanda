"use client";

import * as React from "react";
import { ImigongoSeam } from "@/components/brand/imigongo";
import { MapPin, Volume2, VolumeX } from "lucide-react";
import { linkBudget, subscribeLink, type LinkBudget } from "@/lib/link-budget";
import { rwandaFilm, type FilmChapter } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * The homepage hero: the Rwanda film, full-bleed, framed by Imigongo
 * no ornament over the film (the audit dropped the corner brackets).
 *
 * The still is in the server HTML and is the largest paint. The film fades
 * in over it once it plays, in HD on a fast wide or dense screen, 720p on a
 * slower link, and in a portrait framing on phones held upright. A 3G link
 * gets a small 360p cut; 2G or data saver keeps the still. It plays muted (browsers allow nothing
 * else) with a sound button in the corner, loops, and leaves the page when
 * the hero is scrolled away so the download stops. Only with motion allowed
 * and the hero video switch on (Admin → Settings). A caption names the place
 * on screen. The hero's type is passed in as children.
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

/** True only in the browser, with motion allowed. */
function useMotionAllowed() {
  return useMedia("(prefers-reduced-motion: no-preference)");
}

function useLinkBudget() {
  return React.useSyncExternalStore(subscribeLink, linkBudget, () => "full" as LinkBudget);
}

/** 1080p where it shows: a wide or dense screen. */
function useHd() {
  return useMedia("(min-width: 1280px), (min-width: 800px) and (min-resolution: 2dppx)");
}

function chapterAt(chapters: FilmChapter[], t: number) {
  let i = 0;
  while (i + 1 < chapters.length && chapters[i + 1].at <= t) i++;
  return i;
}

export function FilmHero({
  video = true,
  next,
  layout = "centered",
  className,
  children,
}: {
  /** "editorial": type set low and to the left, the film left clear above it; a seam of Imigongo closes the frame. */
  layout?: "centered" | "editorial";
  /** Admin → Settings: off shows the still only, and the film never downloads. */
  video?: boolean;
  /** Id of the section after the hero, for the scroll cue. */
  next?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { chapters } = rwandaFilm;
  const motion = useMotionAllowed() && video;
  const link = useLinkBudget();
  // The link as it was when the film was about to start. A phone that drifts between 3G and 4G keeps the file it has,
  // instead of starting over and downloading a second one. Falling to 2G or data saver still stops the film.
  const [startLink, setStartLink] = React.useState<LinkBudget>("off");
  const budget = link === "off" ? "off" : startLink;
  const portrait = useMedia(PORTRAIT);
  const hd = useHd();
  const heroRef = React.useRef<HTMLElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const [onScreen, setOnScreen] = React.useState(false);
  // The film starts a moment after the page has loaded, so the still, the text and the scripts get the connection and the
  // processor first. On a phone the film is megabytes; it competes with everything the visitor is waiting for.
  const [settled, setSettled] = React.useState(false);
  // 1080p only on a fast link. Phones held upright keep the portrait cut,
  // which is the smaller file. Nothing is requested until the hero is in view.
  const { hd: film1080, sd: film720, portrait: upright, light, portraitLight } = rwandaFilm.video;
  const wide = budget === "sd" || !hd ? film720 : film1080;
  const file = budget === "light" ? (portrait ? portraitLight : light) : portrait ? upright : wide;
  const src = motion && budget !== "off" && onScreen && settled ? file : null;

  const [live, setLive] = React.useState(false);
  const [chapter, setChapter] = React.useState(0);
  const [muted, setMuted] = React.useState(true);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      timer = setTimeout(() => {
        setStartLink(linkBudget());
        setSettled(true);
      }, 1500);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", later);
    };
  }, []);

  // Arm the corners for their draw-in once the script runs, then draw them at first sight.
  React.useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof IntersectionObserver === "undefined") {
      setOnScreen(true);
      return;
    }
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

  // Plays only while the hero is on screen; scrolled away, it pauses (and falls silent).
  React.useEffect(() => {
    const film = videoRef.current;
    if (!film) return;
    if (onScreen) film.play().catch(() => {});
    else film.pause();
  }, [onScreen, motion, src]);

  const onTime = () => {
    const film = videoRef.current;
    if (film) setChapter(chapterAt(chapters, film.currentTime));
  };

  /** Sound is off until the visitor asks for it: browsers allow nothing else, and it is polite. */
  const toggleSound = () => {
    const film = videoRef.current;
    if (!film) return;
    film.muted = !film.muted;
    setMuted(film.muted);
    if (!film.muted) film.play().catch(() => {});
  };

  const current = chapters[chapter];

  return (
    <section
      ref={heroRef}
      data-film-hero
      className={cn(
        "on-dark relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#0c1f19] text-white",
        className,
      )}
    >
      {/* ------------------------------------------------------------ Film */}
      <div aria-hidden className="absolute inset-0 -z-10">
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
        {src ? (
          <video
            ref={videoRef}
            key={src}
            src={src}
            muted
            loop
            autoPlay
            playsInline
            preload="none"
            tabIndex={-1}
            disablePictureInPicture
            onPlaying={() => setLive(true)}
            onTimeUpdate={onTime}
            onError={() => setLive(false)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-1000",
              live ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
      </div>

      {/* Scrims: a vignette for the corners, a ceiling for the header, a floor for the captions. Light, so the HD footage reads. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(120% 85% at 50% 50%, rgb(6 20 15 / 0.18) 0%, rgb(6 20 15 / 0.38) 60%, rgb(6 20 15 / 0.75) 100%), linear-gradient(180deg, rgb(6 20 15 / 0.6) 0%, transparent 22%, transparent 62%, rgb(10 38 29 / 0.8) 90%, rgb(15 58 44) 100%)",
        }}
      />

      {/* ------------------------------------------------------------ Type */}
      <div
        className={cn(
          "relative flex flex-1",
          layout === "editorial"
            ? "mx-auto w-full max-w-[110rem] items-end justify-start px-5 pb-28 pt-[clamp(6.5rem,16vh,12rem)] sm:px-8 sm:pb-28 lg:pb-32"
            : "items-center justify-center px-8 pb-32 pt-[clamp(8rem,17vh,11rem)] sm:px-16 sm:pb-36",
        )}
      >
        {children}
      </div>

      {/* ------------------------------------- Foot: sound, place, cue */}
      <div className="absolute inset-x-0 bottom-0 mx-auto grid max-w-[110rem] grid-cols-[1fr_auto_1fr] items-end gap-4 px-5 pb-10 sm:px-8">
        {/* Sound and place on the left: the right-hand corner belongs to the WhatsApp button. */}
        <div className="flex min-w-0 items-center gap-3">
          {live ? (
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={!muted}
              aria-label={muted ? "Turn the film's sound on" : "Turn the film's sound off"}
              className="anim-fade grid size-11 shrink-0 place-items-center rounded-full bg-black/25 text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400"
            >
              {muted ? <VolumeX className="size-[1.125rem]" aria-hidden /> : <Volume2 className="size-[1.125rem]" aria-hidden />}
            </button>
          ) : null}
          {live ? (
            <p
              key={chapter}
              className="anim-fade hidden items-center gap-1.5 truncate text-xs font-semibold text-white/80 sm:flex"
            >
              <MapPin className="size-3.5 shrink-0 text-sun-400" aria-hidden />
              {current.place}
            </p>
          ) : null}
        </div>

        {next && layout !== "editorial" ? (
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
      {layout === "editorial" ? <ImigongoSeam className="absolute inset-x-0 bottom-0" /> : null}
    </section>
  );
}
