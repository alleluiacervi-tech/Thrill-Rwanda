"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { canvasFont, type Place, useCovered, watchScene } from "@/components/home/scene";
import { cn } from "@/lib/utils";

/**
 * The homepage's set piece on phones and tablets (wide screens have
 * rwanda-book.tsx). RWANDA has six letters and there are six places to go, so
 * each letter is a door: it stands on the ivory page holding its own place's
 * photograph, a line of light runs up and down from it, and it slides open
 * into a panel with the place's name. Two by three on phones, three by two on
 * tablets.
 *
 * Scrolling starts the opening but does not drive it. Once started it always
 * finishes, so there is no half-open screen to stop on. It also opens by
 * itself if the reader rests on the word.
 *
 * What the server sends is the finished scene: question, photographs, links.
 * The ivory sheet is drawn on top only once the script runs, so without it,
 * or with reduced motion, nothing is ever hidden.
 */

const WORD = "RWANDA";
/** Where each letter's door starts: the stem of R, N and D, the point of W and A. */
const HINGE = [0.27, 0.5, 0.49, 0.2, 0.27, 0.49];
/** W and A have no stem, so their light falls from the point at the top. */
const POINTED = [false, true, true, false, false, true];
const OPENING_MS = 1800;
/** Screens of scrolling the scene stays for after it arrives. */
const HOLD = 1.1;

type Phase = "closed" | "opening" | "named" | "open";
type Box = { x: number; y: number; w: number; h: number };
type Letter = { width: number; x: number; baseline: number };
type Layout = { font: string; cap: number; stem: number; letters: Letter[]; boxes: Box[] };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Stands one letter in the middle of each panel, all six at one size. */
function layOut(ctx: CanvasRenderingContext2D, family: string, w: number, h: number, columns: number): Layout {
  const font = (size: number) => `600 ${size}px ${family}`;
  ctx.font = font(100);
  const unit = [...WORD].map((l) => ctx.measureText(l).width / 100);
  const capUnit = ctx.measureText("N").actualBoundingBoxAscent / 100;
  const cell = { w: w / columns, h: h / (WORD.length / columns) };
  const boxes = unit.map((_, i) => ({ x: (i % columns) * cell.w, y: Math.floor(i / columns) * cell.h, ...cell }));
  const size = Math.min((cell.w * 0.82) / Math.max(...unit), (cell.h * 0.78) / capUnit);
  const cap = size * capUnit;
  const letters = unit.map((u, i) => ({ width: u * size, x: boxes[i].x + (cell.w - u * size) / 2, baseline: boxes[i].y + (cell.h + cap) / 2 }));
  return { font: font(size), cap, stem: size * 0.07, letters, boxes };
}

export function RwandaDoors({ places, children }: { places: Place[]; children: React.ReactNode }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const openNow = React.useRef<() => void>(() => {});
  const covered = useCovered(sectionRef, "(max-width: 63.99rem)");
  const [opened, setPhase] = React.useState<Phase>("closed");
  const phase = covered ? opened : "open";
  const shut = phase === "closed" || phase === "opening";

  React.useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!covered || !section || !canvas || !ctx) return;

    let layout: Layout | null = null;
    let progress = 0;
    let started = 0;
    let named = false;
    let frame = 0;
    let gone = false;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.style.visibility = progress >= 1 ? "hidden" : "visible";
      if (progress >= 1 || !layout) return;
      const { letters, boxes, cap, stem } = layout;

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
        ctx.fillText(WORD[i], letter.x, letter.baseline);
        if (own <= 0) return;
        const light = inOut(clamp(own / 0.55));
        const door = inOut(clamp((own - 0.3) / 0.7));
        const hinge = letter.x + letter.width * HINGE[i];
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
      layout = layOut(ctx, canvasFont(section), w, h, w >= 640 ? 3 : 2);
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
      started = performance.now();
      named = false;
      setPhase("opening");
      frame = requestAnimationFrame(tick);
    };
    const close = () => {
      cancelAnimationFrame(frame);
      progress = 0;
      started = 0;
      setPhase("closed");
      draw();
    };
    openNow.current = () => {
      if (progress < 1) finish();
    };

    const stop = watchScene(section, { begun: () => progress > 0 || started > 0, open, finish, close });

    const resized = new ResizeObserver(size);
    resized.observe(canvas);
    // The word is measured again once its own typeface has arrived.
    document.fonts?.ready.then(() => !gone && size());
    return () => {
      gone = true;
      openNow.current = () => {};
      stop();
      cancelAnimationFrame(frame);
      resized.disconnect();
    };
  }, [covered]);

  return (
    <section
      ref={sectionRef}
      data-full-scene
      aria-labelledby="places-title"
      className="relative bg-[var(--paper)] lg:hidden"
      style={covered ? { height: `${(1 + HOLD) * 100}svh` } : undefined}
    >
      <div className={cn("flex h-[100svh] min-h-[30rem] flex-col overflow-hidden", covered ? "sticky top-0" : "relative")}>
        <div className="relative z-20 pb-6 pt-[5.5rem]">{children}</div>

        <div className="relative min-h-0 flex-1">
          <ul className="absolute inset-0 grid grid-cols-2 grid-rows-3 sm:grid-cols-3 sm:grid-rows-2">
            {places.map((place, i) => (
              <li key={place.name} className="relative min-w-0 overflow-hidden bg-forest-950">
                <Link
                  href={place.href}
                  onFocus={() => openNow.current()}
                  className="absolute inset-0 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sun-400"
                >
                  <span
                    className={cn(
                      "absolute inset-0 transition-transform ease-[var(--ease-out-quint)]",
                      phase === "closed" ? "scale-[1.14] duration-0" : "scale-100 duration-[2600ms]",
                    )}
                  >
                    <Image src={place.image} alt="" fill sizes="(min-width: 640px) 50vw, 75vw" className="object-cover" style={{ objectPosition: place.position }} />
                  </span>
                  <span
                    aria-hidden
                    className={cn("absolute inset-0 bg-linear-to-t from-[rgb(8_20_15/0.86)] via-[rgb(8_20_15/0.45)] via-22% to-transparent to-48% transition-opacity duration-700", shut && "opacity-0")}
                  />
                  <span
                    className={cn(
                      "on-media absolute bottom-0 left-0 w-full p-4 transition-[opacity,transform] duration-700 ease-[var(--ease-out-quint)] sm:p-5",
                      shut && "translate-y-3 opacity-0",
                    )}
                    style={{ transitionDelay: phase === "named" ? `${i * 45}ms` : undefined }}
                  >
                    <span className="block whitespace-nowrap font-display text-subtitle">{place.name}</span>
                    <span className="mt-1 block text-sm leading-snug text-white/90">{place.what}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {covered ? <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" /> : null}
        </div>
      </div>
    </section>
  );
}
