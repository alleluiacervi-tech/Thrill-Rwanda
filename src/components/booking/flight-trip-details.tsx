"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { FareCard } from "@/lib/flight-provider";
import { TripPanel } from "./flight-trip-panel";
import s from "./flight-checkout.module.css";

/** "Flight details": the same timeline panel as on the results, without choosing a fare again. */
export function TripDetailsButton({ fare, places, returning }: { fare: FareCard; places: Record<string, string>; returning: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={s.detailsButton} onClick={() => setOpen(true)} aria-haspopup="dialog">
        Flight details <ChevronRight aria-hidden />
      </button>
      {open ? <TripPanel fare={fare} choices={[]} places={places} returning={returning} note="" onClose={() => setOpen(false)} /> : null}
    </>
  );
}
