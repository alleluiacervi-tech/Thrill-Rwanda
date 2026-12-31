import Link from "next/link";
import { CheckCircle2, CircleAlert, ExternalLink } from "lucide-react";
import type { Visibility } from "@/lib/listing-visibility";
import type { AdminState } from "@/app/actions/admin";
import { ActionButton } from "@/components/dashboard/action-button";
import { StatusPill } from "@/components/dashboard/dash-ui";
import { cn } from "@/lib/utils";

type PublishAction = (prev: AdminState, formData: FormData) => Promise<AdminState>;

/** A pill for table rows: whether visitors can see the listing. */
export function LivePill({ visibility }: { visibility: Visibility }) {
  const missing = visibility.checks.filter((c) => !c.ok).length;
  return (
    <StatusPill tone={visibility.live ? "good" : "warn"}>
      {visibility.live ? "Live" : `Not live · ${missing} to fix`}
    </StatusPill>
  );
}

/**
 * The panel at the top of every listing's edit page: live or not, each
 * condition the public site checks, and the control that fixes each one.
 */
export function ListingStatus({
  visibility,
  publish,
  previewHref,
}: {
  visibility: Visibility;
  /** The publish action and its fields; omitted where publishing happens elsewhere. */
  publish?: { action: PublishAction; fields: Record<string, string> };
  previewHref?: string;
}) {
  return (
    <section
      aria-label="Shown on the website"
      className={cn(
        "mb-6 rounded-[var(--radius-card)] border p-5",
        visibility.live ? "border-forest-300 bg-forest-50" : "border-sun-500/50 bg-sun-300/15",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg">
          {visibility.live ? (
            <CheckCircle2 className="size-5 text-forest-700" aria-hidden />
          ) : (
            <CircleAlert className="size-5 text-sun-900" aria-hidden />
          )}
          {visibility.live ? "Live on the website" : "Not on the website yet"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {visibility.live && previewHref ? (
            <Link
              href={previewHref}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-800 hover:underline"
            >
              View the public page
              <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          ) : null}
          {visibility.live && publish ? (
            <ActionButton action={publish.action} fields={{ ...publish.fields, publish: "false" }} variant="ghost" confirm="Take it off the website">
              Unpublish
            </ActionButton>
          ) : null}
        </div>
      </div>
      <ul className="mt-3 grid gap-2 text-sm">
        {visibility.checks.map((check) => (
          <li key={check.label} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold",
                check.ok ? "bg-forest-700 text-white" : "bg-sun-500 text-forest-950",
              )}
            >
              {check.ok ? "✓" : "!"}
            </span>
            <span className={check.ok ? "text-[var(--ink-muted)]" : "font-medium"}>
              <span className="sr-only">{check.ok ? "Done: " : "To do: "}</span>
              {check.label}
            </span>
            {!check.ok && check.fix?.kind === "publish" && publish ? (
              <ActionButton action={publish.action} fields={{ ...publish.fields, publish: "true" }} variant="primary">
                Publish
              </ActionButton>
            ) : null}
            {!check.ok && (check.fix?.kind === "link" || check.fix?.kind === "anchor") ? (
              <a href={check.fix.href} className="text-sm font-semibold text-forest-800 underline-offset-2 hover:underline">
                {check.fix.label}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
