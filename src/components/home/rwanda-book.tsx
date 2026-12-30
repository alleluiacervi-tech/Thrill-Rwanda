"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { canvasFont, type Place, useCovered, watchScene } from "@/components/home/scene";
import { cn } from "@/lib/utils";

/**
 * The homepage's set piece on wide screens: a book of Rwanda lying on the
 * page, nearly the size of the window. Its ivory cover has RWANDA cut out of
 * it with a sunrise behind. The cover opens from the middle, and each place
 * after that is a photograph across both pages. Scrolling on, or pointing at a name, turns the page
 * about the spine: forwards for a later place, back for an earlier one.
 *
 * Scrolling only chooses the page. The cover and every page turn run by
 * themselves to the end, so there is no half-turned page to stop on. Phones
 * and tablets have their own scene (rwanda-doors.tsx).
 *
 * What the server sends is the open book at its first page, with the question
 * and the six links. Without the script or with reduced motion, nothing is
 * covered and pages change without turning.
 */

const COVER_MS = 1700;
const TURN_MS = 1150;
/** Screens of scrolling: the first page, each place, and a little rest on the last. */
const FIRST = 0.4;
const EACH = 0.42;
const REST = 0.15;
const IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
/** A page this long in arriving turns anyway. */
const PAGE_PATIENCE_MS = 4000;

/** Space between the cover's letters, as a share of their size. */
const GAP = 0.02;

const LEFT_HALF = "inset(0 50% 0 0)";
const RIGHT_HALF = "inset(0 0 0 50%)";

/** Draws one half of the cover: ivory, a soft fold at the spine, and three letters cut out. */
function drawCover(canvas: HTMLCanvasElement, side: "left" | "right", section: HTMLElement) {
  const ctx = canvas.getContext("2d");
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = getComputedStyle(section).getPropertyValue("--paper").trim() || "#f7f5ef";
  ctx.fillRect(0, 0, w, h);
  const spine = side === "left" ? w : 0;
  const fold = ctx.createLinearGradient(spine, 0, side === "left" ? w * 0.86 : w * 0.14, 0);
  fold.addColorStop(0, "rgb(20 51 41 / 0.16)");
  fold.addColorStop(0.25, "rgb(20 51 41 / 0.05)");
  fold.addColorStop(1, "rgb(20 51 41 / 0)");
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, w, h);

  const family = canvasFont(section);
  ctx.font = `600 100px ${family}`;
  const units = (word: string) => [...word].reduce((sum, l) => sum + ctx.measureText(l).width / 100 + GAP, 0);
  const width = { left: units("RWA"), right: units("NDA") };
  const capUnit = ctx.measureText("N").actualBoundingBoxAscent / 100;
  // Both halves share one size, so the word meets at the spine as if set in one piece.
  const size = Math.min((w * 0.93) / Math.max(width.left, width.right), (h * 0.5) / capUnit);
  ctx.font = `600 ${size}px ${family}`;
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  const letters = side === "left" ? "RWA" : "NDA";
  let x = (side === "left" ? w - width.left * size : 0) + (size * GAP) / 2;
  for (const letter of letters) {
    ctx.fillText(letter, x, (h + size * capUnit) / 2);
    x += ctx.measureText(letter).width + size * GAP;
  }
}

/** One photograph across both pages, with its own shade for the words and the fold down the middle, so they turn with it. */
function Spread({ image, position, clearFold }: Place["wide"]) {
  return (
    <>
      <span className={cn("absolute inset-y-0 left-0", clearFold ? "w-[118%]" : "w-full")}>
        <Image src={image} alt="" fill sizes={clearFold ? "111vw" : "94vw"} className="object-cover" style={{ objectPosition: position }} />
      </span>
      <span className="absolute inset-0 bg-[linear-gradient(to_right,rgb(8_20_15/0.8),rgb(8_20_15/0.52)_32%,transparent_60%),linear-gradient(to_top,rgb(8_20_15/0.78),rgb(8_20_15/0.5)_24%,transparent_50%)]" />
      <span className="absolute inset-y-0 left-1/2 w-[16%] -translate-x-1/2 bg-[linear-gradient(to_right,transparent,rgb(8_20_15/0.12)_30%,rgb(8_20_15/0.5)_49.8%,rgb(255_255_255/0.2)_50.2%,rgb(255_255_255/0.06)_62%,transparent)]" />
    </>
  );
}

/** The cut edges of the pages: the read ones gather on the left, the ones to come wait on the right. */
const EDGES = "absolute inset-y-[3px] bg-[repeating-linear-gradient(to_right,#fdfbf6_0_1px,#cfc7b4_1px_2px)] transition-[width] duration-1000 ease-[var(--ease-out-quint)]";

export function RwandaBook({ places, intro }: { places: Place[]; intro: Place["wide"] }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const coverRef = React.useRef<HTMLDivElement>(null);
  const pagesRef = React.useRef<HTMLDivElement>(null);
  const leafRef = React.useRef<HTMLDivElement>(null);
  const castRef = React.useRef<HTMLDivElement>(null);
  const turnTo = React.useRef<(page: number) => void>(() => {});
  const openNow = React.useRef<() => void>(() => {});
  const covered = useCovered(sectionRef, "(min-width: 64rem)");
  const [open, setOpen] = React.useState(false);
  /** Page 0 is the sunrise; 1 onwards are the places. */
  const [page, setPage] = React.useState(0);
  // Photographs load one page ahead, and all of them once somebody reaches for the names.
  const [reach, setReach] = React.useState(1);
  if (page + 1 > reach) setReach(page + 1);

  const sheets = [intro, ...places.map((p) => p.wide)];
  const pageCount = sheets.length;
  const waiting = covered && !open;

  // The pages.
  React.useEffect(() => {
    const pages = pagesRef.current;
    const leaf = leafRef.current;
    const cast = castRef.current;
    if (!pages || !leaf || !cast) return;
    const wide = window.matchMedia("(min-width: 64rem) and (prefers-reduced-motion: no-preference)");
    let at = 0;
    let want = 0;
    let busy = false;
    let gone = false;
    let running: Animation[] = [];
    const sheet = (stack: HTMLElement, i: number) => stack.children[i] as HTMLElement | undefined;
    const lay = (el: HTMLElement | undefined, style: Partial<CSSStyleDeclaration>) => el && Object.assign(el.style, style);

    const arrived = async (i: number) => {
      const start = performance.now();
      while (!gone && want === i && performance.now() - start < PAGE_PATIENCE_MS) {
        const imgs = [pages, leaf].map((stack) => sheet(stack, i)?.querySelector("img"));
        if (imgs.every((img) => img?.complete && img.naturalWidth > 0)) {
          await Promise.all(imgs.map((img) => img?.decode().catch(() => {})));
          return;
        }
        await new Promise((r) => setTimeout(r, 40));
      }
    };

    const settle = (from: number, to: number) => {
      lay(sheet(pages, from), { visibility: "hidden", zIndex: "", clipPath: "" });
      lay(sheet(pages, to), { visibility: "visible", zIndex: "", clipPath: "" });
      for (const i of [from, to]) lay(sheet(leaf, i), { visibility: "hidden" });
      cast.style.visibility = "hidden";
    };

    const turn = async (from: number, to: number) => {
      if (!wide.matches) return settle(from, to);
      const forward = to > from;
      const lifts = forward ? RIGHT_HALF : LEFT_HALF;
      const lands = forward ? LEFT_HALF : RIGHT_HALF;
      // Underneath: the new photograph, with the old one still lying on the side the page will land on.
      lay(sheet(pages, to), { visibility: "visible", zIndex: "0", clipPath: "" });
      lay(sheet(pages, from), { visibility: "visible", zIndex: "1", clipPath: lands });
      // The page itself: the old photograph on its face, the new one on its back.
      lay(sheet(leaf, from), { visibility: "visible", transform: "none", clipPath: lifts });
      lay(sheet(leaf, to), { visibility: "visible", transform: "rotateY(180deg)", clipPath: lands });
      lay(cast, { visibility: "visible", clipPath: lifts });
      const timing = { duration: TURN_MS, easing: IN_OUT, fill: "both" as const };
      const half = forward ? -90 : 90;
      const shade = (i: number, frames: Keyframe[]) => sheet(leaf, i)?.querySelector("[data-shade]")?.animate(frames, timing);
      running = [
        leaf.animate(
          [
            { transform: "rotateY(0deg) skewY(0deg)" },
            { transform: `rotateY(${half}deg) skewY(${forward ? -2.5 : 2.5}deg)` },
            { transform: `rotateY(${half * 2}deg) skewY(0deg)` },
          ],
          timing,
        ),
        shade(from, [{ opacity: 0 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0.6 }]),
        shade(to, [{ opacity: 0.6 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0 }]),
        cast.animate([{ opacity: 0.75 }, { opacity: 0 }], timing),
      ].filter((a) => a !== undefined);
      await Promise.all(running.map((a) => a.finished.catch(() => {})));
      if (gone) return;
      settle(from, to);
      running.forEach((a) => a.cancel());
      running = [];
    };

    const run = async () => {
      if (busy) return;
      busy = true;
      while (!gone && want !== at) {
        const to = want;
        await arrived(to);
        if (gone || want !== to) continue;
        await turn(at, to);
        at = to;
      }
      busy = false;
    };
    turnTo.current = (i) => {
      want = i;
      // Asked for another page before this one has landed: finish it quickly rather than jump.
      if (busy) running.forEach((a) => a.updatePlaybackRate(2.2));
      void run();
    };
    return () => {
      gone = true;
      turnTo.current = () => {};
      running.forEach((a) => a.cancel());
    };
  }, []);

  // While the cover is closed the book waits at its first page.
  React.useEffect(() => turnTo.current(waiting ? 0 : page), [page, waiting]);

  // The cover, and which page the scroll has reached.
  React.useEffect(() => {
    const section = sectionRef.current;
    const cover = coverRef.current;
    if (!covered || !section || !cover) return;
    const halves = [...cover.children] as HTMLElement[];
    const draw = () => halves.forEach((half, i) => drawCover(half as HTMLCanvasElement, i ? "right" : "left", section));
    let running: Animation[] = [];
    let begun = false;
    let gone = false;
    let words = 0;

    const lift = () => {
      begun = true;
      clearTimeout(words);
      running.forEach((a) => a.cancel());
      running = [];
      cover.style.visibility = "hidden";
      setOpen(true);
    };
    const stop = watchScene(section, {
      begun: () => begun,
      open: () => {
        begun = true;
        const timing = { duration: COVER_MS, easing: IN_OUT, fill: "both" as const };
        running = halves.map((half, i) =>
          half.animate(
            [
              { transform: "rotateY(0deg)", filter: "brightness(1)" },
              { transform: `rotateY(${i ? 100 : -100}deg)`, filter: "brightness(0.78)" },
            ],
            timing,
          ),
        );
        words = window.setTimeout(() => setOpen(true), COVER_MS * 0.62);
        running[0].finished.then(lift, () => {});
      },
      finish: lift,
      close: () => {
        begun = false;
        clearTimeout(words);
        running.forEach((a) => a.cancel());
        running = [];
        cover.style.visibility = "visible";
        setOpen(false);
        setPage(0);
      },
    });
    openNow.current = lift;

    let last = -1;
    const onScroll = () => {
      const vh = section.firstElementChild?.clientHeight || window.innerHeight;
      const past = -section.getBoundingClientRect().top - vh * FIRST;
      const reached = past < 0 ? 0 : Math.min(pageCount - 1, Math.floor(past / (vh * EACH)) + 1);
      // Only a new stretch of scrolling changes the page, so a name pointed at stays open until then.
      if (reached !== last) setPage(reached);
      last = reached;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const resized = new ResizeObserver(draw);
    resized.observe(cover);
    // Drawn again once the letters' own typeface has arrived.
    document.fonts?.ready.then(() => !gone && draw());
    return () => {
      gone = true;
      stop();
      openNow.current = () => {};
      clearTimeout(words);
      running.forEach((a) => a.cancel());
      resized.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [covered, pageCount]);

  const active = page > 0 ? places[page - 1] : null;

  return (
    <section
      ref={sectionRef}
      data-full-scene
      aria-labelledby="book-title"
      className="relative hidden bg-[var(--paper-sunken)] lg:block"
      style={covered ? { height: `${(1 + FIRST + places.length * EACH + REST) * 100}svh` } : undefined}
    >
      <div className={cn("h-[100svh] min-h-[34rem] overflow-hidden", covered ? "sticky top-0" : "relative")}>
        <div className="on-dark absolute inset-x-[3vw] inset-y-[clamp(1.5rem,5svh,3.5rem)] [perspective:320vw]">
          <div aria-hidden className="absolute inset-0 shadow-[0_2px_6px_rgb(8_20_15/0.25),0_36px_60px_-24px_rgb(8_20_15/0.55)]" />
          <div aria-hidden className={cn(EDGES, "right-full")} style={{ width: 2 + page * 2 }} />
          <div aria-hidden className={cn(EDGES, "left-full")} style={{ width: 2 + (pageCount - 1 - page) * 2 }} />

          <div ref={pagesRef} className="absolute inset-0 isolate">
            {sheets.map((photo, i) => (
              <div key={photo.image} className={cn("absolute inset-0 overflow-hidden bg-forest-950", i > 0 && "invisible")}>
                {i <= reach ? <Spread {...photo} /> : null}
              </div>
            ))}
          </div>
          {/* The shadow the lifted page leaves on the page under it. */}
          <div ref={castRef} aria-hidden className="invisible absolute inset-0 bg-[linear-gradient(to_right,rgb(8_20_15/0.1),rgb(8_20_15/0.8)_50%,rgb(8_20_15/0.1))]" />
          <div ref={leafRef} aria-hidden className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
            {sheets.map((photo, i) => (
              <div key={photo.image} className="invisible absolute inset-0 overflow-hidden bg-forest-950 [backface-visibility:hidden]">
                {i <= reach ? <Spread {...photo} /> : null}
                <div data-shade className="absolute inset-0 bg-[linear-gradient(to_right,rgb(8_20_15/0.35),rgb(8_20_15)_50%,rgb(8_20_15/0.35))] opacity-0" />
              </div>
            ))}
          </div>

          <div className={cn("absolute inset-x-0 bottom-0 grid grid-cols-2 items-end px-[3.4vw] pb-[clamp(1.75rem,6svh,4rem)] transition-opacity duration-700", waiting && "opacity-0")}>
            <div>
              <h2 id="book-title" className="on-media mb-[2.2svh] text-title text-white">Where do you want to go?</h2>
              <ul onPointerEnter={() => setReach(pageCount)}>
                {places.map((place, i) => (
                  <li
                    key={place.name}
                    className={cn("transition-[opacity,translate] duration-700 ease-[var(--ease-out-quint)]", waiting && "translate-y-4 opacity-0")}
                    style={{ transitionDelay: waiting ? undefined : `${i * 45}ms` }}
                  >
                    <Link
                      href={place.href}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setPage(i + 1)}
                      onFocus={(e) => {
                        if (!e.currentTarget.matches(":focus-visible")) return;
                        openNow.current();
                        setReach(pageCount);
                        setPage(i + 1);
                      }}
                      className={cn(
                        "on-media inline-block py-[0.06em] font-display text-[clamp(2.25rem,min(5vw,7.9svh),5.75rem)] leading-none text-white transition-[opacity,translate] duration-500 ease-[var(--ease-out-quint)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun-400",
                        active && (active === place ? "translate-x-3" : "opacity-65"),
                      )}
                    >
                      {place.name}
                      <span className="sr-only">: {place.what}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="on-media min-h-[8.5rem] w-[22rem] justify-self-end text-white">
              {/* The same words are in each link for screen readers. */}
              <div key={active?.name ?? "first"} aria-hidden className="anim-fade">
                {active ? <p className="text-lg font-semibold">{active.what}</p> : null}
                <p className="mt-1.5 text-[1.0625rem] leading-relaxed text-white">{active?.line ?? "Six places in one small country. Most trips join two or three."}</p>
              </div>
              <Link href="/destinations" className="mt-3 inline-block py-1.5 font-semibold underline underline-offset-4">All destinations</Link>
            </div>
          </div>

          {covered ? (
            <div ref={coverRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 [perspective:320vw]">
              <canvas className="absolute inset-y-0 left-0 h-full w-1/2 origin-left [backface-visibility:hidden]" />
              <canvas className="absolute inset-y-0 left-1/2 h-full w-1/2 origin-right [backface-visibility:hidden]" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
