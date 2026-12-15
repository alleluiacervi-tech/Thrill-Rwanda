"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Images, MapPin, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { cropStyle, visibleSize } from "@/lib/media";
import {
  libraryPlaces,
  placeFor,
  creditFor,
  type LibraryFilm,
  type LibraryItem,
  type LibraryPlace,
} from "@/lib/library";

/**
 * The photo and film library: filter by kind and place, a masonry wall of
 * captioned frames, and a full-screen viewer that steps through whatever the
 * filters show. Every frame carries its source in the viewer.
 */

export type Kind = "all" | "photo" | "film";

const kinds: { id: Kind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "photo", label: "Photos" },
  { id: "film", label: "Films" },
];

function formatDuration(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
}

/** Keeps the filters in the address, so a filtered view can be shared or linked from a park page. */
function writeQuery(kind: Kind, place: LibraryPlace | null) {
  const url = new URL(window.location.href);
  if (kind === "all") url.searchParams.delete("type");
  else url.searchParams.set("type", kind === "photo" ? "photos" : "films");
  if (place) url.searchParams.set("place", place);
  else url.searchParams.delete("place");
  window.history.replaceState(window.history.state, "", url);
}

export function MediaLibrary({
  items,
  initialKind = "all",
  initialPlace = null,
}: {
  items: LibraryItem[];
  initialKind?: Kind;
  initialPlace?: LibraryPlace | null;
}) {
  const [kind, setKind] = React.useState<Kind>(initialKind);
  const [place, setPlace] = React.useState<LibraryPlace | null>(initialPlace);
  const [open, setOpen] = React.useState<number | null>(null);

  const shown = React.useMemo(
    () => items.filter((i) => (kind === "all" || i.kind === kind) && (!place || i.place === place)),
    [items, kind, place],
  );
  // A place chip is offered only when the chosen kind has something there.
  const placesWithItems = React.useMemo(
    () => libraryPlaces.filter((p) => items.some((i) => i.place === p.id && (kind === "all" || i.kind === kind))),
    [items, kind],
  );

  const choose = (nextKind: Kind, nextPlace: LibraryPlace | null) => {
    // Switching kind can leave a place with nothing in it; fall back to every place.
    const keepPlace =
      nextPlace && items.some((i) => i.place === nextPlace && (nextKind === "all" || i.kind === nextKind)) ? nextPlace : null;
    setKind(nextKind);
    setPlace(keepPlace);
    writeQuery(nextKind, keepPlace);
  };

  const photos = shown.filter((i) => i.kind === "photo").length;
  const films = shown.length - photos;
  const count = [photos ? `${photos} photo${photos === 1 ? "" : "s"}` : "", films ? `${films} film${films === 1 ? "" : "s"}` : ""]
    .filter(Boolean)
    .join(" and ");
  const current = placeFor(place ?? undefined);

  return (
    <>
      <div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div role="group" aria-label="Show" className="inline-flex w-fit rounded-full bg-bone-200/70 p-1 ring-1 ring-black/5">
            {kinds.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                onClick={() => choose(k.id, place)}
                className={cn(
                  "min-h-9 rounded-full px-4 text-sm font-medium transition-colors duration-200",
                  kind === k.id ? "bg-forest-800 text-bone-50 shadow-sm" : "text-bone-700 hover:text-forest-900",
                )}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Place"
            className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:justify-end lg:overflow-visible lg:px-0"
          >
            <PlaceChip active={!place} onClick={() => choose(kind, null)}>
              Everywhere
            </PlaceChip>
            {placesWithItems.map((p) => (
              <PlaceChip key={p.id} active={place === p.id} onClick={() => choose(kind, p.id)}>
                {p.label}
              </PlaceChip>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 lg:mt-10">
        <p aria-live="polite" className="text-sm text-[var(--ink-muted)]">
          {count}
          {current ? ` from ${current.label}` : ""}
        </p>
        {current ? (
          <Link
            href={current.link.href}
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-forest-900"
          >
            {current.link.label}
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        ) : null}
      </div>

      <ul className="mt-5 columns-2 gap-3 sm:gap-5 lg:columns-3 2xl:columns-4">
        {shown.map((item, i) => (
          <li key={item.src} className="mb-6 break-inside-avoid sm:mb-8">
            <Tile item={item} onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>

      {open !== null && shown[open] ? (
        <Viewer items={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

function PlaceChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-sm transition-colors duration-200",
        active
          ? "bg-sun-500 font-semibold text-forest-950"
          : "text-bone-700 ring-1 ring-[var(--line)] hover:bg-bone-100 hover:text-forest-900",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ Tile */

/** Shape of a tile: a photo keeps its own; a vertical reel is cut to 4:5 so the wall stays even. */
function tileRatio(item: LibraryItem) {
  if (item.kind === "photo") return item.width / item.height;
  const vis = visibleSize(item);
  return vis.w / vis.h < 0.8 ? 0.8 : vis.w / vis.h;
}

function Tile({ item, onOpen }: { item: LibraryItem; onOpen: () => void }) {
  const film = item.kind === "film" ? item : null;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${film ? "Watch" : "View"}: ${item.title}, ${item.where}${film ? `, ${formatDuration(film.duration)}` : ""}`}
      className="group block w-full rounded-[var(--radius-card)] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-700"
    >
      <span
        className="relative block overflow-hidden rounded-[var(--radius-card)] bg-bone-200 ring-1 ring-black/5"
        style={{ aspectRatio: tileRatio(item) }}
      >
        <Image
          src={film ? film.poster : item.src}
          alt=""
          fill
          sizes="(min-width: 1536px) 24vw, (min-width: 1024px) 31vw, 48vw"
          className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]"
          // A reel with a title burned into its top is framed from lower down.
          style={film?.cropTop ? { objectPosition: "center 75%" } : undefined}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgb(8_20_15/0.45)] via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
        {item.source === "own" ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-forest-950/70 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-sun-300 ring-1 ring-white/15 backdrop-blur-md sm:text-[0.6875rem]">
            Our trip
          </span>
        ) : null}
        {film ? (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[0.6875rem] font-semibold text-white tabular-nums ring-1 ring-white/20 backdrop-blur-md">
            <Play className="size-2.5 fill-current" aria-hidden />
            {formatDuration(film.duration)}
          </span>
        ) : null}
      </span>
      <span className="mt-2.5 block px-0.5">
        <span className="block text-[0.9375rem] font-medium leading-snug text-[var(--ink)] transition-colors group-hover:text-forest-800">
          {item.title}
        </span>
        <span className="mt-0.5 flex items-center gap-1 text-xs text-[var(--ink-muted)]">
          <MapPin className="size-3 shrink-0" aria-hidden />
          {item.where}
        </span>
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- Viewer */

function Viewer({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: LibraryItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const item = items[index]!;
  const film = item.kind === "film" ? item : null;
  const vis = visibleSize(film ?? item);
  const ratio = vis.w / vis.h;
  const where = placeFor(item.place);
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;
  const prev = React.useCallback(() => hasPrev && onIndex(index - 1), [hasPrev, index, onIndex]);
  const next = React.useCallback(() => hasNext && onIndex(index + 1), [hasNext, index, onIndex]);

  // A real modal: focus held inside, Escape closes, the page behind stays put.
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("button[data-close]")?.focus();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  // Swipe sideways to step on phones.
  const touch = React.useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5) (dx < 0 ? next : prev)();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Arrow keys belong to the video's own controls while they have focus.
    if (e.target instanceof HTMLVideoElement) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${item.title}, ${item.where}`}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-[rgb(6_14_11/0.94)] backdrop:backdrop-blur-md open:flex open:flex-col"
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
        <span className="text-sm text-white/70 tabular-nums">
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          data-close
          onClick={onClose}
          aria-label="Close"
          className="grid size-11 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 transition hover:bg-white/20"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      {/* A click on the dark around the picture closes it. */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-20"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <button
          type="button"
          onClick={prev}
          disabled={!hasPrev}
          aria-label="Previous"
          className="absolute left-4 top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 transition hover:bg-white/20 disabled:opacity-0 sm:grid"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>

        <div
          key={item.src}
          className="anim-fade relative overflow-hidden rounded-xl bg-black shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)] ring-1 ring-white/10"
          style={{ aspectRatio: ratio, width: `min(100%, calc((100dvh - 11.5rem) * ${ratio}))` }}
        >
          {film ? (
            <FilmPlayer film={film} />
          ) : (
            <Image src={item.src} alt={item.alt} fill sizes="100vw" quality={85} className="object-contain" priority />
          )}
        </div>

        <button
          type="button"
          onClick={next}
          disabled={!hasNext}
          aria-label="Next"
          className="absolute right-4 top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 transition hover:bg-white/20 disabled:opacity-0 sm:grid"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      <div className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <p className="font-display text-xl leading-tight sm:text-2xl">{item.title}</p>
            <p className="mt-1 text-sm text-white/70">
              {item.where} · <span className={cn(item.source === "own" && "text-sun-300")}>{creditFor(item)}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {/* Phones step with these, or by swiping. */}
            <button
              type="button"
              onClick={prev}
              disabled={!hasPrev}
              aria-label="Previous"
              className="grid size-11 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 disabled:opacity-30 sm:hidden"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={next}
              disabled={!hasNext}
              aria-label="Next"
              className="grid size-11 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 disabled:opacity-30 sm:hidden"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
            {where ? (
              <Link
                href={where.link.href}
                className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-sun-500 px-4 text-sm font-semibold text-forest-950 transition hover:bg-sun-400"
              >
                {where.link.label}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </dialog>
  );
}

/** A film in the viewer: starts on open (it was a tap), with the browser's own controls. */
function FilmPlayer({ film }: { film: LibraryFilm }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.play().catch(() => {
      // Some browsers refuse sound without a fresh gesture; start silent rather than not at all.
      v.muted = true;
      v.play().catch(() => {});
    });
  }, []);
  return (
    <video
      ref={ref}
      src={film.src}
      poster={film.poster}
      controls
      playsInline
      preload="auto"
      aria-label={film.title}
      style={cropStyle(film.cropTop)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/* --------------------------------------------------------- Featured film */

/** The one-minute film, large, with its chapters; it loads nothing until played. */
export function FeaturedFilm({
  film,
  sdSrc,
  chapters,
}: {
  film: LibraryFilm;
  /** A lighter cut for narrow screens. */
  sdSrc: string;
  chapters: { at: number; title: string; place: string }[];
}) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [src, setSrc] = React.useState<string | null>(null);

  const start = (at = 0) => {
    if (!src) setSrc(window.matchMedia("(min-width: 1024px)").matches ? film.src : sdSrc);
    setPlaying(true);
    requestAnimationFrame(() => {
      const v = ref.current;
      if (!v) return;
      v.currentTime = at;
      v.play().catch(() => {});
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-10">
      <div className="relative aspect-video overflow-hidden rounded-[1.5rem] bg-black shadow-[0_40px_100px_-40px_rgb(4_14_10/0.9)] ring-1 ring-white/10">
        {src ? (
          <video
            ref={ref}
            src={src}
            poster={film.poster}
            controls
            playsInline
            preload="auto"
            aria-label={film.title}
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        {!playing ? (
          <button
            type="button"
            onClick={() => start()}
            aria-label={`Play: ${film.title}, ${formatDuration(film.duration)}, with sound`}
            className="group absolute inset-0 block text-left"
          >
            <Image src={film.poster} alt="" fill priority sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[rgb(8_20_15/0.85)] via-[rgb(8_20_15/0.1)] to-transparent" />
            <span
              aria-hidden
              className="absolute left-1/2 top-[38%] grid size-14 -translate-x-1/2 -translate-y-1/2 sm:top-1/2 place-items-center rounded-full bg-white/15 ring-1 ring-white/40 backdrop-blur-md transition duration-500 ease-out group-hover:scale-110 group-hover:bg-white/25 sm:size-20"
            >
              <Play className="size-6 translate-x-0.5 fill-white text-white sm:size-7" />
            </span>
            <span className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <span className="on-media block font-display text-xl leading-tight text-white sm:text-3xl">{film.title}</span>
              <span className="mt-1.5 block text-xs text-white/75 sm:text-sm">
                {formatDuration(film.duration)} · with sound · {creditFor(film)}
              </span>
            </span>
          </button>
        ) : null}
      </div>

      {/* Chapters: jump to a place in the film. */}
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-sun-300">
          <Images className="size-3.5" aria-hidden />
          In this film
        </p>
        <ol className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-0">
          {chapters.map((c) => (
            <li key={c.at} className="shrink-0">
              <button
                type="button"
                onClick={() => start(c.at)}
                className="flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-left ring-1 ring-white/12 transition-colors hover:bg-white/[0.07] lg:ring-0"
              >
                <span className="text-xs text-forest-200/70 tabular-nums">{formatDuration(c.at)}</span>
                <span className="whitespace-nowrap text-sm text-bone-50 lg:whitespace-normal">{c.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
