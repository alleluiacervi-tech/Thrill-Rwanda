"use client";

import { useActionState } from "react";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { syncSearchNow, type SearchSyncState } from "@/app/actions/search-sync";
import { FormBanner } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initial: SearchSyncState = { status: "idle" };

/** Announces changes now instead of waiting for the next 15-minute sync. */
export function SearchSyncButton() {
  const [state, action, pending] = useActionState(syncSearchNow, initial);
  return (
    <form action={action} className="space-y-4">
      {state.status === "error" ? <FormBanner message={state.message} /> : null}
      {state.status === "done" ? (
        <p role="status" className="flex items-start gap-3 rounded-[var(--radius-inset)] border border-forest-200 bg-forest-50 p-4 text-sm leading-relaxed text-forest-900">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      ) : null}
      <Button type="submit" variant="outline" disabled={pending}>
        <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden />
        {pending ? "Syncing…" : "Sync with search engines now"}
      </Button>
    </form>
  );
}
