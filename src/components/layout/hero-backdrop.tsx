"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import s from "./hero-backdrop.module.css";

/*
 * A hero background that shows its photographs one at a time. Each fades in
 * over the last and drifts slowly while it shows. The sequence pauses when the
 * tab is hidden and stays on the first photograph for reduced motion.
 */

export type HeroSlide = {
  src: string;
  /** object-position from small tablets up, e.g. "60% 45%". */
  position?: string;
  /** object-position on phones, where the crop is narrow. */
  phone?: string;
};

const HOLD_MS = 6500;

export function HeroBackdrop({ slides }: { slides: readonly HeroSlide[] }) {
  const [{ shown, leaving }, setState] = useState({ shown: 0, leaving: -1 });

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const tick = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === "visible") setState(({ shown: n }) => ({ shown: (n + 1) % slides.length, leaving: n }));
        tick();
      }, HOLD_MS);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [slides.length]);

  return (
    <div className={s.slides} aria-hidden>
      {slides.map((slide, i) => (
        <div key={slide.src} className={s.slide} data-shown={i === shown || undefined} data-leaving={i === leaving || undefined}
          style={{ "--pos": slide.position ?? "center", "--pos-phone": slide.phone ?? slide.position ?? "center" } as React.CSSProperties}>
          <Image src={slide.src} alt="" fill preload={i === 0} sizes="100vw" className={s.photo} />
        </div>
      ))}
    </div>
  );
}
