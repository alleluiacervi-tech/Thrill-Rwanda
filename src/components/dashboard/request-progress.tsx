import { Check } from "lucide-react";
import { PROGRESS_STEPS, requestProgress, type EnquiryStatusCode } from "@/lib/request-progress";
import { cn } from "@/lib/utils";

/** The steps of a request, the current one marked, with one sentence on what happens now. */
export function RequestProgressTracker({ status, className }: { status: EnquiryStatusCode; className?: string }) {
  const p = requestProgress(status);
  if (p.closed) {
    return (
      <section aria-label="Request status" className={cn("my-6 rounded-xl border border-[var(--line)] p-5", className)}>
        <p className="font-semibold">{p.label}</p>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">{p.note}</p>
      </section>
    );
  }
  return (
    <section aria-label="Request status" className={cn("my-6 rounded-xl border border-[var(--line)] p-5", className)}>
      <p className="font-semibold">
        {p.label}
        {p.waitingOnYou ? <span className="ml-2 rounded-full bg-sun-100 px-2 py-0.5 text-xs font-semibold text-forest-950">Your turn</span> : null}
      </p>
      <p className="mt-1 text-sm text-[var(--ink-muted)]">{p.note}</p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-7 sm:gap-2">
        {PROGRESS_STEPS.map((step, i) => {
          const done = i < p.step;
          const now = i === p.step;
          return (
            <li key={step.title} aria-current={now ? "step" : undefined} className="flex items-center gap-2.5 sm:flex-col sm:items-start sm:gap-2">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ring-1",
                  done && "bg-forest-800 text-white ring-forest-800",
                  now && "bg-sun-500 text-forest-950 ring-sun-500",
                  !done && !now && "bg-white text-[var(--ink-muted)] ring-[var(--line-strong)]",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={cn("text-sm leading-tight", now ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-muted)]")}>
                {step.title}
                <span className="sr-only">{done ? " (done)" : now ? " (now)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
