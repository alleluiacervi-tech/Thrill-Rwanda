"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import s from "./flight-hero-backdrop.module.css";

/*
 * The flights hero background: RwandAir outside and in, one photograph at a
 * time. Each fades in over the last and drifts slowly while it shows. The
 * sequence pauses when the tab is hidden and stays on the first photograph
 * for reduced motion.
 */

const SLIDES = [
  { src: "/media/photos/rwandair-rcb.jpg", position: "60% 45%", phone: "88% 45%" },
  { src: "/media/photos/rwandair-economy-cabin.jpg", position: "55% 50%", phone: "60% 50%" },
  { src: "/media/photos/rwandair-takeoff.jpg", position: "55% 50%", phone: "65% 50%" },
  { src: "/media/photos/rwandair-business-class.jpg", position: "70% 40%", phone: "62% 40%" },
];
const HOLD_MS = 6500;

export function FlightHeroBackdrop() {
  const [{ shown, leaving }, setState] = useState({ shown: 0, leaving: -1 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const tick = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState === "visible") setState(({ shown: n }) => ({ shown: (n + 1) % SLIDES.length, leaving: n }));
        tick();
      }, HOLD_MS);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className={s.slides}>
      {SLIDES.map((slide, i) => (
        <div key={slide.src} className={s.slide} data-shown={i === shown || undefined} data-leaving={i === leaving || undefined}
          style={{ "--pos": slide.position, "--pos-phone": slide.phone } as React.CSSProperties}>
          <Image src={slide.src} alt="" fill preload={i === 0} sizes="100vw" className={s.photo} />
        </div>
      ))}
    </div>
  );
}
