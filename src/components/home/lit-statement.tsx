"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * One plain statement that lights up word by word as it is scrolled through.
 * The unlit words stay readable (3:1 at this size), and every word is lit
 * until the script has measured the page: without it, or with reduced motion,
 * it is simply a paragraph.
 */
export function LitStatement({ children, className }: { children: string; className?: string }) {
  const words = children.split(" ");
  const ref = React.useRef<HTMLParagraphElement>(null);
  const [lit, setLit] = React.useState(words.length);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // From the paragraph's top reaching 85% of the screen to its end reaching 55%.
      const travelled = vh * 0.85 - box.top;
      const whole = box.height + vh * 0.3;
      setLit(Math.round(Math.min(1, Math.max(0, travelled / whole)) * words.length));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [words.length]);

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <span key={i} className={cn("transition-colors duration-500", i < lit ? "text-[var(--ink)]" : "text-[#968872]")}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}
