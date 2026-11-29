"use client";

import { useState } from "react";
import { airlines, isAirlineCode } from "@/lib/flight-airlines";
import { cn } from "@/lib/utils";
import s from "./flight-results.module.css";

/** The airline's symbol, from the same source as the fare data; its code when there is none. */
const symbolUrl = (code: string) => `https://assets.duffel.com/img/airlines/for-light-background/full-color-logo/${code}.svg`;

export const carrierName = (code: string, fallback?: { code: string; name: string }) =>
  fallback?.code === code ? fallback.name : isAirlineCode(code) ? airlines[code] : code;

export function CarrierLogo({ code, logo, size = "md", className }: { code: string; logo?: string | null; size?: "sm" | "md" | "lg"; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = logo || (/^[A-Z0-9]{2}$/.test(code) ? symbolUrl(code) : null);
  return (
    <span className={cn(s.carrier, s[`carrier_${size}`], className)} aria-hidden>
      {src && !failed
        // Remote airline marks stay out of the image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
        : <b>{code}</b>}
    </span>
  );
}
