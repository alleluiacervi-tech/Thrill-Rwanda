"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The homepage's one set piece. The word RWANDA is cut out of the white page
 * with a sunrise behind it; scrolling opens the letters until the photograph
 * fills the screen, and the question "Where do you want to go?" is standing in
 * it with six places as the answers. Scrolling on, or pointing at a name,
 * turns the photograph to that place; each name is a link to its page.
 *
 * What the server sends is the finished scene: photograph, question, links.
 * The white sheet is drawn on top only once the script runs, so without it,
 * or with reduced motion, nothing is ever hidden.
 */

export type OpeningPlace = {
  name: string;
  what: string;
  line: string;
  href: string;
  image: string;
  position: string;
};

const WORD = "RWANDA";
/** Screens of scrolling: to open the letters, then for each place. */
const OPEN = 1.35;
const EACH = 0.45;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

type Cut = { family: string; size: number; width: number; baseline: number; x: number; y: number; r: number };

/**
 * Measures the word at a given width and finds the roomiest solid spot in its
 * letters, near the middle: the point the opening grows from. Growing from
 * inside a stroke is what makes the photograph fill the screen, not a gap.
 */
function measureCut(family: string, target: number): Cut | null {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return null;
  const font = (size: number) => `600 ${size}px ${family}`;
  probe.font = font(100);
  const size = (target / probe.measureText(WORD).width) * 100;

  // A small copy is enough to find the spot.
  const w = 640;
  const k = w / target;
  const h = Math.ceil(size * k * 1.1);
  probe.canvas.width = w;
  probe.canvas.height = h;
  probe.font = font(size * k);
  const baseline = size * k * 0.88;
  probe.fillText(WORD, 0, baseline);
  const ink = probe.getImageData(0, 0, w, h).data;
  // Two passes give each inked pixel its distance to the letter's edge.
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = ink[i * 4 + 3] > 200 ? 1e6 : 0;
  for (let y = 1; y < h; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.41, d[i - w + 1] + 1.41);
    }
  let best = -1;
  let bestScore = 0;
  for (let y = h - 2; y >= 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.41, d[i + w - 1] + 1.41);
      const score = d[i] * (1 - 0.8 * Math.abs(x / w - 0.5));
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
  if (best < 0) return null;
  return { family, size, width: target, baseline: baseline / k, x: (best % w) / k, y: Math.floor(best / w) / k, r: d[best] / k };
}

export function RwandaOpening({ places, intro }: { places: OpeningPlace[]; intro: { image: string; position: string } }) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const wordsRef = React.useRef<HTMLDivElement>(null);
  const [animated, setAnimated] = React.useState(false);
  /** 0 is the opening photograph; 1 onwards are the places. */
  const [scene, setScene] = React.useState(0);
  const [pointed, setPointed] = React.useState<number | null>(null);
  const shown = pointed ?? scene;
  // A photograph loads one scene ahead, and stays once it has been seen.
  const [reach, setReach] = React.useState(0);
  if (Math.max(shown, scene + 1) > reach && animated) setReach(Math.max(shown, scene + 1));

  React.useEffect(() => {
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimated(!quiet.matches);
    update();
    quiet.addEventListener("change", update);
    return () => quiet.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!animated || !section || !canvas || !ctx) return;
    let cut: Cut | null = null;
    let frame = 0;
    let last = -1;
    let gone = false;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      // While the page is being left the canvas has no size: nothing to measure or draw.
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const family = getComputedStyle(section).getPropertyValue("--font-cormorant").trim() || "Georgia, serif";
      cut = measureCut(family, Math.min(w * 0.9, h * 2.4));
      last = -1;
    };

    const draw = (p: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.style.visibility = p >= 1 ? "hidden" : "visible";
      // The question and its shade come up as the last of the sheet leaves, so the letters hold only the sunrise.
      if (wordsRef.current) wordsRef.current.style.opacity = String(clamp((p - 0.74) / 0.22));
      if (p >= 1) return;
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#f7f5ef";
      ctx.fillRect(0, 0, w, h);
      if (!cut) return;
      // Even growth to the eye is a constant ratio per step, eased in so the first moments are slow.
      const eased = p * p * (3 - 2 * p) * 0.55 + p * 0.45;
      const full = (Math.hypot(w, h) / 2 / cut.r) * 1.12;
      const scale = Math.exp(Math.log(full) * eased);
      const homeX = (w - cut.width) / 2 + cut.x;
      const homeY = (h - cut.size * 0.72) / 2 - (cut.baseline - cut.size * 0.72) + cut.y;
      const drift = clamp(eased * 1.6);
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.translate(homeX + (w / 2 - homeX) * drift, homeY + (h / 2 - homeY) * drift);
      ctx.scale(scale, scale);
      ctx.font = `600 ${cut.size}px ${cut.family}`;
      ctx.fillText(WORD, -cut.x, cut.baseline - cut.y);
      ctx.restore();
    };

    const step = () => {
      frame = 0;
      const vh = canvas.clientHeight || window.innerHeight;
      const y = -section.getBoundingClientRect().top;
      // The word stands whole for a moment before it starts to open.
      const p = clamp((y - vh * 0.1) / (vh * (OPEN - 0.1)));
      if (p !== last) {
        last = p;
        draw(p);
      }
      const past = y - vh * (OPEN + 0.1);
      setScene(past < 0 ? 0 : Math.min(places.length, Math.floor(past / (vh * EACH)) + 1));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onScroll = () => {
      setPointed(null);
      schedule();
    };
    const resized = new ResizeObserver(() => {
      size();
      schedule();
    });
    resized.observe(canvas);
    // The word is measured again once its own typeface has arrived.
    document.fonts?.ready.then(() => {
      if (gone) return;
      size();
      schedule();
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    const words = wordsRef.current;
    return () => {
      gone = true;
      if (words) words.style.opacity = "";
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [animated, places.length]);

  /** Tabbing to a name while the sheet is still closed brings the opened scene to the reader. */
  const reveal = (i: number) => {
    const section = sectionRef.current;
    if (animated && section && canvasRef.current?.style.visibility !== "hidden") {
      const vh = window.innerHeight;
      window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + vh * (OPEN + 0.2 + i * EACH), behavior: "instant" });
    }
    setPointed(i + 1);
  };

  const photos = [intro, ...places];
  const active = shown > 0 ? places[shown - 1] : null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="places-title"
      className="relative bg-[var(--paper)]"
      style={animated ? { height: `${(1 + OPEN + 0.1 + places.length * EACH) * 100}svh` } : undefined}
    >
      <div className={cn("on-dark relative h-[100svh] min-h-[36rem] overflow-hidden bg-forest-950", animated && "sticky top-0")}>
        {/* next/image wants a positioned parent of its own; the stage itself is sticky. */}
        <div className="absolute inset-0">
        {photos.map((photo, i) =>
          i <= reach ? (
            <Image
              key={photo.image}
              src={photo.image}
              alt=""
              fill
              sizes="100vw"
              className={cn(
                "object-cover transition-[opacity,scale] duration-1000 ease-[var(--ease-out-quint)]",
                i === shown ? "scale-100 opacity-100" : "scale-[1.05] opacity-0",
              )}
              style={{ objectPosition: photo.position }}
            />
          ) : null,
        )}
        </div>
        <div ref={wordsRef} className="absolute inset-0">
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: "linear-gradient(to top, rgb(6 20 15 / 0.86) 0%, rgb(6 20 15 / 0.5) 48%, rgb(6 20 15 / 0.12) 82%)" }}
          />

          <div className="absolute inset-x-0 bottom-0 grid gap-8 px-6 pb-28 sm:px-14 lg:grid-cols-[1fr_24rem] lg:items-end lg:px-24 lg:pb-20">
            <div>
              <h2 id="places-title" className="on-media text-[clamp(1.75rem,1.4rem+1.4vw,2.75rem)] leading-tight tracking-[-0.015em] text-white">
                Where do you want to go?
              </h2>
              <ul className="mt-4 sm:mt-6">
                {places.map((place, i) => (
                  <li key={place.name}>
                    <Link
                      href={place.href}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(i + 1)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && setPointed(null)}
                      onFocus={() => reveal(i)}
                      className={cn(
                        "on-media inline-block py-1 font-display text-[clamp(2.375rem,0.8rem+min(6vw,7.6svh),5.75rem)] font-light leading-[0.98] tracking-[-0.015em] transition-colors duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun-400",
                        !active || active === place ? "text-white" : "text-white/70",
                      )}
                    >
                      {place.name}
                      <span className="sr-only">: {place.what}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {/* The same words are in each link for screen readers. */}
            <div aria-hidden className="min-h-[6.5rem] text-white lg:pb-3">
              {active ? (
                <div key={active.name} className="anim-fade">
                  <p className="text-lg font-semibold">{active.what}</p>
                  <p className="mt-1.5 max-w-sm text-[1.0625rem] leading-relaxed text-white/85">{active.line}</p>
                </div>
              ) : (
                <p className="max-w-sm text-[1.0625rem] leading-relaxed text-white/85">Six places in one small country. Most trips join two or three.</p>
              )}
            </div>
          </div>
        </div>

        {animated ? <canvas ref={canvasRef} aria-hidden className="absolute inset-0 z-10 size-full" /> : null}
      </div>
    </section>
  );
}
