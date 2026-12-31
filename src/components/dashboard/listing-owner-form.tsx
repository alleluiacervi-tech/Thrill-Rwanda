"use client";

import * as React from "react";
import { changeListingOwner, type ProviderDeskState } from "@/app/actions/provider-desk";
import { useFlashAction } from "@/components/dashboard/flash";
import { FormBanner, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";

/** Moves a listing to another verified provider. */
export function ListingOwnerForm({
  kind,
  id,
  current,
  providers,
}: {
  kind: "TOUR" | "HOTEL" | "VEHICLE";
  id: string;
  current: { id: string; businessName: string };
  providers: { id: string; businessName: string }[];
}) {
  const [state, action, pending] = React.useActionState(useFlashAction(changeListingOwner), { status: "idle" } as ProviderDeskState);
  const others = providers.filter((p) => p.id !== current.id);
  const [choice, setChoice] = React.useState("");

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">
        Listed under <strong>{current.businessName}</strong>.{" "}
        <a href={`/admin/providers/${current.id}`} className="font-medium text-forest-800 hover:underline">Open provider</a>
      </p>
      <FormBanner message={state.status === "error" ? state.message : undefined} />
      {others.length ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            name="providerId"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            aria-label="Move to provider"
            className={`${fieldCls} sm:flex-1`}
          >
            <option value="">Move to another provider…</option>
            {others.map((p) => (
              <option key={p.id} value={p.id}>{p.businessName}</option>
            ))}
          </select>
          <Button type="submit" variant="outline" size="sm" disabled={!choice || pending} className="sm:self-center">
            {pending ? "Moving…" : "Move"}
          </Button>
        </div>
      ) : (
        <p className="text-xs text-[var(--ink-muted)]">No other verified provider offers this kind of listing.</p>
      )}
      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">Bookings already made stay with the provider they were made with.</p>
    </form>
  );
}
