"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { usePageOffer } from "@/components/layout/page-offer-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The homepage and a trip have a bar of their own; the others are a form from top to bottom, or a step after one. */
const NO_BAR = /^\/($|(tours\/.+|enquire|checkout|pay|payments|flights\/book|contact|support|legal|fare-alerts|soft-launch|suspended)(\/|$))/;

/**
 * Phones and tablets: the page's one button stays a thumb away once the hero
 * has gone. It steps aside while a form, or the section it leads to, or the
 * footer is on screen, and leaves room on the right for the WhatsApp button.
 */
export function PageBar() {
  const pathname = usePathname();
  const offer = usePageOffer();
  const off = NO_BAR.test(pathname);
  const target = offer.href.startsWith("#") ? offer.href.slice(1) : null;
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    if (off) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const visible = (el: Element | null) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.bottom > 0 && r.top < height;
      };
      // A list's own filter bar does not count. Read on each frame: forms arrive after the page does (a date checker, a fare search), and some have a footer of their own.
      const busy =
        visible(document.querySelector("[data-placement=CLOSING]")?.closest("footer") ?? null) ||
        visible(target ? document.getElementById(target) : null) ||
        Array.from(document.querySelectorAll("main form:not([role=search])")).some(visible);
      setShown(window.scrollY > 480 && !busy);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [off, target, pathname]);

  if (off) return null;
  return (
    <aside
      aria-label="Next step"
      inert={!shown}
      className={cn(
        "fixed bottom-5 left-3 right-[5.25rem] z-40 rounded-[2px] bg-forest-950/90 p-1.5 shadow-[0_12px_32px_-8px_rgb(4_14_10/0.55)] ring-1 ring-white/10 backdrop-blur-xl transition-[transform,opacity] duration-500 [transition-timing-function:var(--ease-out-expo)] sm:bottom-6 sm:left-6 sm:right-[6.5rem] lg:hidden",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[140%] opacity-0",
      )}
    >
      <Button href={offer.href} variant="accent" data-service={offer.service ?? "OTHER"} data-placement="PAGE_BAR" className="w-full shadow-none">
        {offer.label}
      </Button>
    </aside>
  );
}
