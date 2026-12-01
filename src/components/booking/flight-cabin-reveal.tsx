"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import s from "./flight-offer.module.css";

/*
 * Two RwandAir cabin photographs, opened by a sawtooth edge like the imigongo
 * panels in the economy cabin itself. One reveal when the pair scrolls into
 * view, then the smaller photograph drifts a little against the page as it
 * scrolls. Reduced motion shows both at once and keeps them still.
 */

const TEETH = 9;
const AMPLITUDE = 7;

/** A polygon whose top edge is a row of triangles sitting at `edge` percent. */
function sawtooth(edge: number, bottom: number) {
  const top = Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const x = 100 - (i * 100) / (TEETH * 2);
    const y = edge + (i % 2 === 0 ? AMPLITUDE : 0);
    return `${x.toFixed(2)}% ${y}%`;
  });
  return `polygon(0% ${bottom}%, 100% ${bottom}%, ${top.join(", ")})`;
}
const hidden = sawtooth(100 + AMPLITUDE, 100 + AMPLITUDE * 2);
const shown = sawtooth(-AMPLITUDE, 100);

export function CabinReveal() {
  const root = useRef<HTMLDivElement>(null);
  const drift = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) {
      el.dataset.in = "true";
      return;
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        el.dataset.in = "true";
        seen.disconnect();
      }
    }, { threshold: 0.15 });
    seen.observe(el);

    let frame = 0;
    let visible = false;
    const move = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const offset = (box.top + box.height / 2 - window.innerHeight / 2) * -0.08;
      drift.current?.style.setProperty("--drift", `${Math.max(-28, Math.min(28, offset)).toFixed(1)}px`);
    };
    const onScroll = () => { if (visible && !frame) frame = requestAnimationFrame(move); };
    const watch = new IntersectionObserver(([entry]) => { visible = !!entry?.isIntersecting; if (visible) onScroll(); });
    watch.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      seen.disconnect();
      watch.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} className={s.stack} style={{ "--hidden": hidden, "--shown": shown } as React.CSSProperties}>
      <figure className={s.main}>
        <div className={s.frame}>
          <Image
            src="/media/photos/rwandair-economy-cabin.jpg"
            alt="The economy cabin of a RwandAir aircraft, with imigongo patterns on the walls and a mountain gorilla on every seat screen"
            fill
            sizes="(min-width: 1024px) 34vw, 92vw"
            className={s.photo}
          />
        </div>
      </figure>
      <div ref={drift} className={s.driftWrap}>
        <figure className={s.inset}>
          <div className={`${s.frame} ${s.late}`}>
            <Image
              src="/media/photos/rwandair-business-class.jpg"
              alt="A traveller reading the in-flight magazine in a RwandAir business class seat"
              fill
              sizes="(min-width: 1024px) 20vw, 55vw"
              className={s.photo}
              style={{ objectPosition: "38% 50%" }}
            />
          </div>
        </figure>
      </div>
      <p className={s.caption}>On board RwandAir, Rwanda&apos;s national airline</p>
    </div>
  );
}
