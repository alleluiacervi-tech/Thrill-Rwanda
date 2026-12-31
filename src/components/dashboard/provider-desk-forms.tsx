"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  createProvider,
  linkProviderLogin,
  updateProviderDetails,
  type ProviderDeskState,
} from "@/app/actions/provider-desk";
import { useFlashAction } from "@/components/dashboard/flash";
import { FormBanner, Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";

type Kind = "TOUR" | "HOTEL" | "CAR";

export type ProviderDetails = {
  id: string;
  businessName: string;
  kinds: Kind[];
  contactName: string | null;
  contactEmail: string | null;
  phone: string | null;
  city: string | null;
  address: string | null;
  taxId: string | null;
  licenceNumber: string | null;
  about: string | null;
};

const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "TOUR", label: "Trips and tours", hint: "Safaris, gorilla treks, Tembera editions, honeymoons" },
  { value: "HOTEL", label: "Stays", hint: "Hotels, lodges and guesthouses" },
  { value: "CAR", label: "Cars", hint: "Car hire, with or without a driver" },
];

const idle: ProviderDeskState = { status: "idle" };

/** Business details for a new provider (the desk manages it) or an existing one. */
export function ProviderDetailsForm({ existing }: { existing?: ProviderDetails }) {
  const router = useRouter();
  const [state, action, pending] = React.useActionState(
    useFlashAction(existing ? updateProviderDetails : createProvider),
    idle,
  );

  React.useEffect(() => {
    if (!existing && state.status === "ok" && state.id) router.push(`/admin/providers/${state.id}`);
  }, [existing, router, state]);

  return (
    <form action={action} className="space-y-6">
      {existing ? <input type="hidden" name="id" value={existing.id} /> : null}
      <FormBanner message={state.status === "error" ? state.message : undefined} />

      <Labelled label="Business name">
        <input name="businessName" required minLength={2} maxLength={160} defaultValue={existing?.businessName} className={fieldCls} />
      </Labelled>

      <fieldset className="space-y-2">
        <legend className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">What they provide</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-inset)] border border-[var(--line)] p-3 text-sm has-[:checked]:border-forest-600 has-[:checked]:bg-forest-50"
            >
              <input
                type="checkbox"
                name="kinds"
                value={k.value}
                defaultChecked={existing ? existing.kinds.includes(k.value) : false}
                className="mt-0.5 size-4 accent-forest-800"
              />
              <span>
                <span className="block font-medium">{k.label}</span>
                <span className="block text-xs text-[var(--ink-muted)]">{k.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="Contact person">
          <input name="contactName" maxLength={120} defaultValue={existing?.contactName ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="Phone">
          <input name="phone" type="tel" maxLength={40} defaultValue={existing?.phone ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="Email" hint="Where the desk sends confirmations. They are not sent automatic emails.">
          <input name="contactEmail" type="email" maxLength={200} defaultValue={existing?.contactEmail ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="Town">
          <input name="city" maxLength={80} defaultValue={existing?.city ?? ""} placeholder="Kigali" className={fieldCls} />
        </Labelled>
        <Labelled label="Address" className="sm:col-span-2">
          <input name="address" maxLength={200} defaultValue={existing?.address ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="RRA TIN">
          <input name="taxId" maxLength={40} defaultValue={existing?.taxId ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="Licence or registration number">
          <input name="licenceNumber" maxLength={60} defaultValue={existing?.licenceNumber ?? ""} className={fieldCls} />
        </Labelled>
      </div>

      <Labelled label="Notes for the team" hint="Not shown to clients.">
        <textarea name="about" rows={4} maxLength={2000} defaultValue={existing?.about ?? ""} className={`${fieldCls} resize-y`} />
      </Labelled>

      <Button type="submit" variant="accent" disabled={pending}>
        {pending ? "Saving…" : existing ? "Save details" : "Add provider"}
      </Button>
    </form>
  );
}

/** Attach the partner's own account, so they can manage their listings themselves. */
export function LinkLoginForm({ providerId }: { providerId: string }) {
  const [state, action, pending] = React.useActionState(useFlashAction(linkProviderLogin), idle);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={providerId} />
      <FormBanner message={state.status === "error" ? state.message : undefined} />
      <Labelled label="Their account email" hint="They sign up on the website first. Super admins only.">
        <input name="email" type="email" required maxLength={200} className={fieldCls} />
      </Labelled>
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Linking…" : "Give them their own login"}
      </Button>
    </form>
  );
}
