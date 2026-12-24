import { PROGRESS_STEPS, requestProgress, type EnquiryStatusCode } from "@/lib/request-progress";
import { cn } from "@/lib/utils";

/**
 * Where a request stands: what is happening now in a sentence, then the steps
 * as one line that fills. On a phone the line stands alone and the step is
 * counted in words, so seven labels do not push the quote off the screen.
 */
export function RequestProgressTracker({ status, className }: { status: EnquiryStatusCode; className?: string }) {
  const p = requestProgress(status);
  return (
    <section aria-label="Request status" className={cn("border-t border-[var(--line-strong)] pt-6", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-2xl sm:text-[1.75rem]">{p.label}</h2>
        {!p.closed && p.waitingOnYou ? (
          <span className="bg-sun-500 px-2 py-0.5 text-sm font-semibold text-forest-950">Your turn</span>
        ) : null}
      </div>
      <p className="mt-2 max-w-xl leading-relaxed text-[var(--ink-muted)]">{p.note}</p>
      {p.closed ? null : (
        <>
          <p className="mt-6 text-sm text-[var(--ink-muted)] md:hidden">
            Step {p.step + 1} of {PROGRESS_STEPS.length}
            {PROGRESS_STEPS[p.step + 1] ? `. Next: ${PROGRESS_STEPS[p.step + 1]!.title.toLowerCase()}` : ""}
          </p>
          <ol className="mt-3 grid grid-cols-7 gap-1 md:mt-8 md:gap-2">
            {PROGRESS_STEPS.map((step, i) => {
              const done = i < p.step;
              const now = i === p.step;
              return (
                <li key={step.title} aria-current={now ? "step" : undefined}>
                  <span
                    aria-hidden
                    className={cn("block h-1.5", done ? "bg-forest-700" : now ? "bg-sun-500" : "bg-[var(--line)]")}
                  />
                  <span
                    className={cn(
                      "sr-only mt-3 text-sm leading-snug md:not-sr-only md:mt-3 md:block",
                      now ? "font-semibold" : "text-[var(--ink-muted)]",
                    )}
                  >
                    {step.title}
                    <span className="sr-only">{done ? " (done)" : now ? " (now)" : ""}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
