"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { signUpNewsletter, type NewsletterState } from "@/app/actions/newsletter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initial: NewsletterState = { status: "idle" };

/** Newsletter sign-up: an email, a consent tick and one button. The address joins the list only once confirmed by email. */
export function NewsletterForm({ source, onDark = false }: { source: "FOOTER" | "BLOG"; onDark?: boolean }) {
  const [state, action, pending] = useActionState(signUpNewsletter, initial);
  const id = useId();
  if (state.status === "done") {
    return (
      <p role="status" className={cn("max-w-xl text-lg leading-relaxed", onDark ? "text-white" : "text-forest-950")}>
        {state.message}
      </p>
    );
  }
  return (
    // The address stays in the field when something needs correcting.
    <form action={action} onReset={(e) => e.preventDefault()} className="relative max-w-xl">
      <input type="hidden" name="source" value={source} />
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label htmlFor={id} className={cn("text-sm font-medium", onDark ? "text-white" : "text-forest-950")}>Your email</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          type="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="you@example.com"
          className={cn(
            "h-12 min-w-0 flex-1 rounded-[2px] border px-4 text-base outline-offset-2 focus-visible:outline-2",
            onDark
              ? "border-white/40 bg-transparent text-white placeholder:text-forest-200 focus-visible:outline-sun-300"
              : "border-[var(--line-strong)] bg-white text-forest-950 placeholder:text-[var(--ink-faint)] focus-visible:outline-lake-600",
          )}
        />
        <Button type="submit" variant={onDark ? "outline" : "primary"} disabled={pending} className={cn("h-12 px-7", onDark && "border-white/60 text-white hover:border-white hover:bg-white hover:text-forest-950")}>
          {pending ? "Sending…" : "Subscribe"}
        </Button>
      </div>
      <label className={cn("mt-4 flex items-start gap-3 text-sm leading-relaxed", onDark ? "text-forest-100" : "text-[var(--ink-muted)]")}>
        <input type="checkbox" name="consent" required className="mt-1 size-4 shrink-0 accent-sun-500" />
        <span>
          Email me the newsletter. I can unsubscribe at any time. See the{" "}
          <Link href="/legal/privacy" className="underline underline-offset-4">privacy notice</Link>.
        </span>
      </label>
      {state.status === "error" ? (
        <p role="alert" className={cn("mt-3 text-sm font-medium", onDark ? "text-sun-200" : "text-clay-800")}>{state.message}</p>
      ) : null}
    </form>
  );
}
