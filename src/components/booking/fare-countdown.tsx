"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import s from "./flight-shop.module.css";

const left = (until: number) => Math.max(0, Math.floor((until - Date.now()) / 1000));
const clock = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const sec = seconds % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m}:${String(sec).padStart(2, "0")}`;
};

/**
 * How long the airline keeps this price on sale, ticking down. When it runs
 * out the traveller is sent back to fresh results instead of typing passport
 * details for a fare that has gone.
 */
export function FareCountdown({ expiresAt, back }: { expiresAt: string; back: string }) {
  const until = Date.parse(expiresAt);
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!Number.isFinite(until)) return;
    const tick = () => setSeconds(left(until));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  if (!Number.isFinite(until) || seconds === null) return null;
  // Over a day away: a countdown would only add pressure.
  if (seconds > 86_400) return null;

  if (seconds === 0) {
    return (
      <div className={s.countdown} data-state="gone" role="alert">
        <Clock aria-hidden />
        <p><b>This price is no longer on sale.</b> Airlines release each fare for a short time. See today&apos;s fares for these flights.</p>
        <Link href={back} className={s.select}>See current fares</Link>
      </div>
    );
  }
  return (
    <div className={s.countdown} data-state={seconds < 300 ? "soon" : undefined} role="timer" aria-live="off">
      <Clock aria-hidden />
      <p>
        <b>On sale at this price for {clock(seconds)}</b>
        <span>Complete payment before then. After that the airline may change the price or stop selling it.</span>
      </p>
    </div>
  );
}
