"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeftRight, ArrowRight, CalendarDays, Search, UsersRound, X } from "lucide-react";
import s from "./flight-shop.module.css";

type Summary = { from: { city: string; code: string }; to: { city: string; code: string }; dates: string; travellers: string; round: boolean };

/**
 * The search above the results: one line saying what was searched, which
 * opens the full form in place to change it. With nothing searched yet the
 * form is simply open.
 */
export function ResultsSearch({ summary, children }: { summary?: Summary; children: ReactNode }) {
  const [open, setOpen] = useState(!summary);
  return (
    <div className={s.resultsSearch}>
      {summary ? (
        <button type="button" className={s.searchLine} aria-expanded={open} aria-controls="results-search" onClick={() => setOpen(o => !o)}>
          <span className={s.searchRoute}>
            <span><b>{summary.from.city}</b> <small>{summary.from.code}</small></span>
            {summary.round ? <ArrowLeftRight aria-label="and back to" /> : <ArrowRight aria-label="to" />}
            <span><b>{summary.to.city}</b> <small>{summary.to.code}</small></span>
          </span>
          <span className={s.searchFact}><CalendarDays aria-hidden />{summary.dates}</span>
          <span className={s.searchFact}><UsersRound aria-hidden />{summary.travellers}</span>
          <span className={s.searchEdit}>{open ? <><X aria-hidden /> Close</> : <><Search aria-hidden /> Edit search</>}</span>
        </button>
      ) : null}
      <div id="results-search" className={s.searchEditor} hidden={!open}>{children}</div>
    </div>
  );
}
