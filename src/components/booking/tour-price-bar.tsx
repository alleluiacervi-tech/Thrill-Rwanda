"use client";

import * as React from "react";
import { ArrowDown } from "lucide-react";
import { ResidencyPrice } from "@/components/booking/residency-price";
import type { Residency } from "@/lib/residency";
import { cn } from "@/lib/utils";

type Rates = { priceMinor: number; priceResidentMinor: number | null; priceNonResidentMinor: number | null };

/**
 * Phones and tablets: the trip's price and its one action stay at the foot of
 * the screen while the visitor reads, because the price form sits at the end
 * of a long page. It steps aside once the form itself, or the footer, is on
 * screen, and leaves room on the right for the WhatsApp button.
 */
export function TourPriceBar({
  rates,
  currency,
  fallback,
  action,
  target = "book",
}: {
  rates: Rates;
  currency: string;
  fallback?: Residency;
  /** "Get my price" for a quote, "Book" when the trip is sold online. */
  action: string;
  /** The id of the form this bar leads to. */
  target?: string;
}) {
  const [shown, setShown] = React.useState(false);

  React.useEffect(() => {
    const form = document.getElementById(target);
    const footer = document.querySelector("footer");
    let formInView = false;
    let footerInView = false;
    let frame = 0;
    const update = () => {
      frame = 0;
      setShown(window.scrollY > 480 && !formInView && !footerInView);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            for (const e of entries) {
              if (e.target === form) formInView = e.isIntersecting;
              else footerInView = e.isIntersecting;
            }
            schedule();
          });
    if (form) io?.observe(form);
    if (footer) io?.observe(footer);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      io?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [target]);

  return (
    <div
      inert={!shown}
      className={cn(
        "fixed bottom-5 left-3 right-[5.25rem] z-40 flex items-center gap-2 rounded-[2px] bg-forest-950/92 py-1.5 pl-3.5 pr-1.5 text-white shadow-[0_12px_32px_-8px_rgb(4_14_10/0.55)] ring-1 ring-white/10 backdrop-blur-xl transition-[transform,opacity] duration-500 [transition-timing-function:var(--ease-out-expo)] sm:bottom-6 sm:left-6 sm:right-[6.5rem] lg:hidden",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[140%] opacity-0",
      )}
    >
      <p className="min-w-0 flex-1 text-xs leading-tight text-white/75">
        From
        <ResidencyPrice rates={rates} currency={currency} fallback={fallback} className="tnum block whitespace-nowrap text-[0.9375rem] font-semibold text-white" />
      </p>
      <a
        href={`#${target}`}
        data-service="TRIP"
        data-placement="TOUR_BAR"
        className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[2px] bg-sun-500 px-4 text-sm font-semibold text-forest-950 transition-colors active:bg-sun-300"
      >
        {action}
        <ArrowDown className="size-4 max-[400px]:hidden" aria-hidden />
      </a>
    </div>
  );
}
