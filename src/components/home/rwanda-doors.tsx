"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The homepage's one set piece. RWANDA has six letters and there are six
 * places to go, so each letter is a door: it stands on the ivory page holding
 * its own place's photograph, a line of light runs up and down from it, and it
 * slides open into a tall panel with the place's name. Six across on wide
 * screens, two by three on phones.
 *
 * Scrolling starts the opening but does not drive it. Once started it always
 * finishes, so there is no half-open screen to stop on. It also opens by
 * itself if the reader rests on the word.
 *
 * What the server sends is the finished scene: question, photographs, links.
 * The ivory sheet is drawn on top only once the script runs, so without it,
 * or with reduced motion, nothing is ever hidden.
 */

export type Place = { name: string; what: string; line: string; href: string; image: string; position: string };

const WORD = "RWANDA";
/** Where each letter's door starts: the stem of R, N and D, the point of W and A. */
const HINGE = [0.27, 0.5, 0.49, 0.2, 0.27, 0.49];
/** W and A have no stem, so their light falls from the point at the top. */
const POINTED = [false, true, true, false, false, true];
const OPENING_MS = 1800;
/** Resting on the closed word this long opens it. */
const REST_MS = 900;
/** On a slow connection the doors wait this long for their photographs. */
const PATIENCE_MS = 1500;
/** Screens of scrolling the scene stays for after it arrives. */
const HOLD = 1.1;

type Phase = "still" | "closed" | "opening" | "named" | "open";
type Box = { x: number; y: number; w: number; h: number };
type Letter = { width: number; x: number; baseline: number };
type Layout = { font: string; cap: number; stem: number; letters: Letter[]; from: Box[]; to: Box[]; columns: number };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Sizes the word to the panels: set as one line across six, or a letter to each panel when they stand in rows. */
function layOut(ctx: CanvasRenderingContext2D, family: string, w: number, h: number, columns: number, headRoom: number): Layout {
  const font = (size: number) => `600 ${size}px ${family}`;
  ctx.font = font(100);
  const unit = [...WORD].map((l) => ctx.measureText(l).width / 100);
  const capUnit = ctx.measureText("N").actualBoundingBoxAscent / 100;
  const rows = WORD.length / columns;
  const cell = { w: w / columns, h: h / rows };
  const to = unit.map((_, i) => ({ x: (i % columns) * cell.w, y: Math.floor(i / columns) * cell.h, w: cell.w, h: cell.h }));

  if (rows > 1) {
    const size = Math.min((cell.w * 0.82) / Math.max(...unit), (cell.h * 0.78) / capUnit);
    const cap = size * capUnit;
    const letters = unit.map((u, i) => ({ width: u * size, x: to[i].x + (cell.w - u * size) / 2, baseline: to[i].y + (cell.h + cap) / 2 }));
    return { font: font(size), cap, stem: size * 0.07, letters, from: to, to, columns };
  }

  const gap = 0.015;
  const total = unit.reduce((a, b) => a + b, 0) + gap * (unit.length - 1);
  const size = Math.min((w * 0.92) / total, ((h - headRoom) * 0.72) / capUnit);
  const cap = size * capUnit;
  const baseline = headRoom + (h - headRoom + cap) / 2 - h * 0.03;
  let x = (w - total * size) / 2;
  const letters = unit.map((u) => {
    const letter = { width: u * size, x, baseline };
    x += (u + gap) * size;
    return letter;
  });
  // While closed, a panel ends midway between two letters, so every letter holds one photograph.
  const edges = [0, ...letters.slice(1).map((l) => l.x - (gap * size) / 2), w];
  const from = letters.map((_, i) => ({ x: edges[i], y: 0, w: edges[i + 1] - edges[i], h }));
  return { font: font(size), cap, stem: size * 0.07, letters, from, to, columns };
}

export function RwandaDoors({ places, children }: { places: Place[]; children: React.ReactNode }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const headRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const openNow = React.useRef<() => void>(() => {});
  const [phase, setPhase] = React.useState<Phase>("still");
  const [active, setActive] = React.useState<number | null>(null);
  const moving = phase !== "still";
  const shut = phase === "closed" || phase === "opening";

  // The word is only laid over the scene while the scene is still below the screen, so nothing seen is ever covered up.
  React.useEffect(() => {
    const suits = window.matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 30rem)");
    const update = () => {
      const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
      setPhase((now) => (!suits.matches ? "still" : now === "still" && top >= window.innerHeight ? "closed" : now));
    };
    update();
    suits.addEventListener("change", update);
    return () => suits.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const list = listRef.current;
    const ctx = canvas?.getContext("2d");
    if (!moving || !section || !canvas || !list || !ctx) return;

    let layout: Layout | null = null;
    let progress = 0;
    let started = 0;
    let named = false;
    let frame = 0;
    let rest = 0;
    let asked = 0;
    let gone = false;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.style.visibility = progress >= 1 ? "hidden" : "visible";
      if (progress >= 1 || !layout) {
        list.style.removeProperty("--cols");
        return;
      }
      const { letters, from, to, cap, stem, columns } = layout;
      const slide = inOut(clamp((progress - 0.28) / 0.72));
      const boxes = from.map((box, i) => ({ x: mix(box.x, to[i].x, slide), y: box.y, w: mix(box.w, to[i].w, slide), h: box.h }));
      if (columns === WORD.length) list.style.setProperty("--cols", boxes.map((b) => `${b.w.toFixed(2)}fr`).join(" "));

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = getComputedStyle(section).backgroundColor;
      ctx.clearRect(0, 0, w, h);
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "destination-out";
      ctx.font = layout.font;
      letters.forEach((letter, i) => {
        const box = boxes[i];
        // One after another, left to right, the way the word is read.
        const own = clamp((progress - i * 0.035) / 0.825);
        const x = mix(letter.x, to[i].x + (to[i].w - letter.width) / 2, slide);
        ctx.fillText(WORD[i], x, letter.baseline);
        if (own <= 0) return;
        const light = inOut(clamp(own / 0.55));
        const door = inOut(clamp((own - 0.3) / 0.7));
        const hinge = x + letter.width * HINGE[i];
        const half = (stem / 2) * clamp(own / 0.3);
        const left = mix(hinge - half, box.x, door);
        const right = mix(hinge + half, box.x + box.w, door);
        const top = mix(letter.baseline - cap * 0.9, box.y, light);
        const bottom = mix(letter.baseline - cap * (POINTED[i] ? 0.9 : 0.1), box.y + box.h, light);
        // Half a pixel over, so two open doors never leave a hairline between them.
        ctx.fillRect(left - door * 0.5, top, right - left + door, bottom - top);
      });
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const family = getComputedStyle(section).getPropertyValue("--font-cormorant").trim() || "Georgia, serif";
      const columns = w >= 1024 ? 6 : w >= 640 ? 3 : 2;
      const over = headRef.current && columns === 6 ? headRef.current.offsetTop + headRef.current.offsetHeight : 0;
      layout = layOut(ctx, family, w, h, columns, over);
      draw();
    };

    const finish = () => {
      progress = 1;
      started = 0;
      cancelAnimationFrame(frame);
      draw();
      setPhase("open");
    };
    const tick = (now: number) => {
      started ||= now;
      progress = clamp((now - started) / OPENING_MS);
      if (progress >= 1) return finish();
      if (!named && progress > 0.8) {
        named = true;
        setPhase("named");
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const open = () => {
      clearTimeout(rest);
      rest = 0;
      if (progress > 0 || started) return;
      const now = performance.now();
      asked ||= now;
      if (now - asked < PATIENCE_MS && [...list.querySelectorAll("img")].some((img) => !img.complete)) {
        rest = window.setTimeout(open, 100);
        return;
      }
      asked = 0;
      started = now;
      named = false;
      setPhase("opening");
      frame = requestAnimationFrame(tick);
    };
    const close = () => {
      cancelAnimationFrame(frame);
      progress = 0;
      started = 0;
      setActive(null);
      setPhase("closed");
      draw();
    };
    openNow.current = () => {
      if (progress < 1) finish();
    };

    const onScroll = () => {
      const { top, bottom } = section.getBoundingClientRect();
      const vh = canvas.clientHeight || window.innerHeight;
      // Back above the scene, the word closes out of sight, ready for next time.
      if (top > window.innerHeight) {
        if (progress > 0) close();
      } else if (progress === 0 && !started) {
        if (bottom < 0) finish();
        else if (top < -0.06 * vh) open();
        else if (top < 0.15 * vh) rest ||= window.setTimeout(open, REST_MS);
      }
      if (top >= 0.15 * vh && rest) {
        clearTimeout(rest);
        rest = 0;
      }
    };

    const resized = new ResizeObserver(size);
    resized.observe(canvas);
    // The word is measured again once its own typeface has arrived.
    document.fonts?.ready.then(() => !gone && size());
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      gone = true;
      openNow.current = () => {};
      clearTimeout(rest);
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", onScroll);
      list.style.removeProperty("--cols");
    };
  }, [moving]);

  const ready = phase === "still" || phase === "open";
  const widened = ready && active !== null ? places.map((_, i) => (i === active ? "2.4fr" : "1fr")).join(" ") : undefined;

  return (
    <section
      ref={sectionRef}
      data-full-scene
      aria-labelledby="places-title"
      className="relative bg-[var(--paper)]"
      style={moving ? { height: `${(1 + HOLD) * 100}svh` } : undefined}
    >
      <div className={cn("flex h-[100svh] min-h-[30rem] flex-col overflow-hidden", moving ? "sticky top-0" : "relative")}>
        <div
          ref={headRef}
          className={cn(
            "relative z-20 pb-6 pt-[5.5rem] transition-opacity lg:pointer-events-none lg:absolute lg:inset-x-0 lg:top-0 lg:pb-0 lg:pt-24",
            phase === "opening" ? "duration-200 lg:opacity-0" : "duration-700",
            !shut && "on-doors lg:text-white lg:[&_h2]:text-white",
          )}
        >
          {children}
        </div>

        <div className="relative min-h-0 flex-1">
          <ul
            ref={listRef}
            onPointerLeave={() => setActive(null)}
            style={{ "--cols": widened } as React.CSSProperties}
            className={cn(
              "absolute inset-0 grid grid-cols-2 grid-rows-3 sm:grid-cols-3 sm:grid-rows-2 lg:grid-cols-[var(--cols,1fr_1fr_1fr_1fr_1fr_1fr)] lg:grid-rows-1",
              ready && "transition-[grid-template-columns] duration-700 ease-[var(--ease-out-quint)]",
            )}
          >
            {places.map((place, i) => (
              <li key={place.name} className="relative min-w-0 overflow-hidden bg-forest-950">
                <Link
                  href={place.href}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                  onFocus={(e) => {
                    openNow.current();
                    if (e.currentTarget.matches(":focus-visible")) setActive(i);
                  }}
                  onBlur={() => setActive(null)}
                  className="group absolute inset-0 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sun-400"
                >
                  {/* The photograph keeps one size; the panel is a window that widens over it. */}
                  <span
                    className={cn(
                      "absolute inset-y-0 left-1/2 w-full -translate-x-1/2 transition-transform ease-[var(--ease-out-quint)] lg:w-[34vw]",
                      phase === "closed" ? "scale-[1.14] duration-0" : "scale-100 duration-[2600ms]",
                    )}
                  >
                    <Image src={place.image} alt="" fill sizes="(min-width: 1024px) 64vw, (min-width: 640px) 50vw, 75vw" className="object-cover" style={{ objectPosition: place.position }} />
                  </span>
                  <span
                    aria-hidden
                    className={cn("absolute inset-0 bg-linear-to-t from-[rgb(8_20_15/0.86)] via-[rgb(8_20_15/0.45)] via-22% to-transparent to-48% transition-opacity duration-700", shut && "opacity-0")}
                  />
                  <span
                    className={cn(
                      "on-media absolute bottom-0 left-0 w-full p-4 transition-[opacity,transform] duration-700 ease-[var(--ease-out-quint)] sm:p-5 lg:p-4 lg:pb-6 xl:p-6",
                      shut ? "translate-y-3 opacity-0 lg:translate-y-[4.75rem]" : !(active === i && ready) && "lg:translate-y-[3.75rem]",
                    )}
                    style={{ transitionDelay: phase === "named" ? `${i * 45}ms` : undefined }}
                  >
                    <span className="block whitespace-nowrap font-display text-subtitle lg:text-[clamp(1.625rem,2.3vw,2.75rem)] lg:leading-tight">{place.name}</span>
                    <span className="mt-1 block text-sm leading-snug text-white/90 lg:min-h-[4.2em] xl:min-h-[2.8em]">{place.what}</span>
                    <span
                      className={cn(
                        "mt-3 hidden min-h-[3.25em] w-[28vw] xl:w-[24vw] max-w-[24rem] text-base leading-relaxed text-white transition-opacity duration-500 lg:block",
                        active === i && ready ? "opacity-100 delay-150" : "opacity-0",
                      )}
                    >
                      {place.line}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 hidden h-72 bg-linear-to-b from-[rgb(8_20_15/0.7)] via-[rgb(8_20_15/0.52)] via-55% to-transparent transition-opacity duration-700 lg:block", shut && "opacity-0")} />
          {moving ? <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" /> : null}
        </div>
      </div>
    </section>
  );
}
