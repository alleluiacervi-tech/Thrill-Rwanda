import * as React from "react";

/** One of the six answers to "Where do you want to go?". */
export type Place = {
  name: string;
  what: string;
  line: string;
  href: string;
  /** Cropped tall, for phones and tablets. */
  image: string;
  position: string;
  /** The same place across a whole wide screen. The left third carries the names, so the subject sits to the right. */
  wide: { image: string; position: string; /** Moves a subject in the middle of the photograph off the fold, onto the right page. */ clearFold?: boolean };
};

/** Resting on the closed word this long opens it. */
const REST_MS = 900;
/** On a slow connection the scene waits this long for its photographs. */
const PATIENCE_MS = 1500;

export const canvasFont = (section: HTMLElement) => getComputedStyle(section).getPropertyValue("--font-cormorant").trim() || "Georgia, serif";

/**
 * Whether the scene may be covered and opened on this device. It is only ever
 * covered while still below the screen, so nothing already seen is hidden.
 */
export function useCovered(sectionRef: React.RefObject<HTMLElement | null>, media: string) {
  const [covered, setCovered] = React.useState(false);
  React.useEffect(() => {
    const suits = window.matchMedia(`${media} and (prefers-reduced-motion: no-preference) and (min-height: 30rem)`);
    const update = () => {
      const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
      setCovered((now) => suits.matches && (now || top >= window.innerHeight));
    };
    update();
    suits.addEventListener("change", update);
    return () => suits.removeEventListener("change", update);
  }, [sectionRef, media]);
  return covered;
}

/**
 * Decides when a covered scene opens: once scrolled into, or when the reader
 * rests on it. `open` must then finish by itself. Going back above the scene
 * closes it out of sight; jumping past it leaves it finished.
 */
export function watchScene(section: HTMLElement, scene: { begun: () => boolean; open: () => void; finish: () => void; close: () => void }) {
  let rest = 0;
  let asked = 0;
  const forget = () => {
    clearTimeout(rest);
    rest = 0;
  };
  const open = () => {
    forget();
    if (scene.begun()) return;
    const now = performance.now();
    asked ||= now;
    if (now - asked < PATIENCE_MS && [...section.querySelectorAll("img")].some((img) => !img.complete)) {
      rest = window.setTimeout(open, 100);
      return;
    }
    asked = 0;
    scene.open();
  };
  const onScroll = () => {
    const { top, bottom } = section.getBoundingClientRect();
    const vh = window.innerHeight;
    if (top > vh) {
      if (scene.begun()) scene.close();
    } else if (!scene.begun()) {
      if (bottom < 0) scene.finish();
      else if (top < -0.06 * vh) open();
      else if (top < 0.15 * vh) rest ||= window.setTimeout(open, REST_MS);
    }
    if (top >= 0.15 * vh && rest) forget();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  return () => {
    forget();
    window.removeEventListener("scroll", onScroll);
  };
}
