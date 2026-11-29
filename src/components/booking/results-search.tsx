"use client";

import { useState, type ReactNode } from "react";
import { Pencil, X } from "lucide-react";
import s from "./flight-shop.module.css";

/**
 * The search above the results. On wide screens the form is always there, filled
 * with this search; on phones the route summary stands in for it until the
 * traveller taps "Edit search".
 */
export function ResultsSearch({ summary, children, open: startOpen = false }: { summary?: ReactNode; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(startOpen || !summary);
  return (
    <div className={s.resultsSearch} data-open={open || undefined}>
      {summary ? (
        <div className={s.summaryBar}>
          {summary}
          <button type="button" className={s.change} aria-expanded={open} aria-controls="results-search" onClick={() => setOpen(o => !o)}>
            {open ? <><X aria-hidden size={15} /> Close</> : <><Pencil aria-hidden size={14} /> Edit search</>}
          </button>
        </div>
      ) : null}
      <div id="results-search" className={s.searchEditor}>{children}</div>
    </div>
  );
}
