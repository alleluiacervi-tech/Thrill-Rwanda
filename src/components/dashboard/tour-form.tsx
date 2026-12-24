"use client";

import { TEMBERA_LENGTHS, TEMBERA_WHO } from "@/lib/tembera";

import * as React from "react";

import Link from "next/link";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createTour } from "@/app/actions/listings";
import { updateTour } from "@/app/actions/listings-edit";
import type { ListingState } from "@/lib/listing-schemas";
import { ImageUploader } from "@/components/dashboard/image-uploader";
import {
  DraftNotice,
  FormBanner,
  Labelled,
  ListingSaved,
  ProviderSelect,
  type ProviderOption,
  fieldCls,
} from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { destinations } from "@/lib/content";
import { JOURNEY_LABELS, TOUR_COLLECTIONS } from "@/lib/journey-requests";
import { PARK_IDS, PARK_NAMES } from "@/lib/national-parks";
import { cn } from "@/lib/utils";

const initial: ListingState = { status: "idle" };

export type TourInitial = {
  collection: string | null;
  enquiryOnly: boolean;
  fixedDepartures: boolean;
  itinerary: string; suitability: string; inclusions: string[]; exclusions: string[];
  accommodation: string | null; transport: string | null; requirements: string | null; questions: string | null;
  id: string;
  name: string;
  destination: string;
  durationDays: number;
  maxParticipants: number;
  priceMinor: number;
  priceResidentMinor: number | null;
  priceNonResidentMinor: number | null;
  description: string | null;
  pickupInfo: string | null;
  activities: string[];
  images: string[];
  currency?: string;
  priceChildMinor?: number | null;
  singleSupplementMinor?: number | null;
  series?: string | null;
  tier?: string | null;
  minToRun?: number | null;
  depositPercent?: number | null;
  instalments?: number;
  parks?: string[];
};

/** One component for both create and edit — `existing` switches the action. */
export function TourForm({
  existing,
  providers,
  defaultProviderId,
  defaultCollection,
  defaultDays,
  basePath = "/provider/listings",
}: {
  existing?: TourInitial;
  /** Admin only. A provider is never given this, so never submits an owner. */
  providers?: ProviderOption[];
  /** Preselects the owner when arriving from a provider's page. */
  defaultProviderId?: string;
  /** Files a new offer under a collection, e.g. TEMBERA from "New Tembera edition". */
  defaultCollection?: string;
  /** For a new Tembera trip: which of the three lengths. */
  defaultDays?: number;
  /** Where Cancel and the success panel return to. */
  basePath?: string;
}) {
  const router = useRouter();
  // A Tembera edition runs on set dates; the success panel then leads to adding them.
  const fixedDefault = existing ? existing.fixedDepartures : defaultCollection === "TEMBERA";
  // Tembera i Wacu is three fixed products: one price, 3, 5 or 10 days, set dates.
  const [collection, setCollection] = React.useState<string>(existing?.collection ?? defaultCollection ?? "");
  const tembera = collection === "TEMBERA";
  // Dollars are stored in cents, francs as francs.
  // Tembera editions are sold to Rwandans and East Africans, so a new one starts in francs.
  const [currency, setCurrency] = React.useState(
    existing ? (existing.currency === "RWF" ? "RWF" : "USD") : defaultCollection === "TEMBERA" ? "RWF" : "USD",
  );
  const per = existing?.currency === "RWF" ? 1 : 100;
  const shown = (minor: number | null | undefined) => (minor ? minor / per : undefined);
  const [state, action, pending] = useActionState(
    existing ? updateTour : createTour,
    initial,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  if (state.status === "success") {
    return (
      <ListingSaved
        title={existing ? "Tour updated" : "Tour saved as a draft"}
        body={
          existing
            ? "Your changes are saved for review. Existing bookings retain their recorded details."
            : "Its calendar is open for the next 365 days, with one seat per participant. Check the details, then publish it from your listings."
        }
        previewHref={`/tours/${state.slug}`}
        onDone={() => router.push(basePath)}
        next={
          existing
            ? undefined
            : { href: `${basePath}/tours/${state.id}/edit${fixedDefault ? "#departures" : ""}`, label: fixedDefault ? "Next: add dates" : "Open it to finish" }
        }
      />
    );
  }

  return (
    <form action={action} className="mx-auto max-w-2xl space-y-6 rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-5 sm:p-7">
      {existing ? <input type="hidden" name="id" value={existing.id} /> : null}

      <FormBanner message={state.status === "error" ? state.message : undefined} />

      {providers ? (
        <ProviderSelect providers={providers} defaultValue={defaultProviderId} kind="TOUR" error={errors.providerId} />
      ) : null}

      <Labelled label="Trip name" error={errors.name}>
        <input
          name="name"
          required
          defaultValue={existing?.name}
          placeholder="Mountain Gorilla Trekking"
          className={fieldCls}
        />
      </Labelled>

      <Labelled
        label="Collection"
        hint="Where this offer appears under Tours & Experiences. Unfiled offers appear only in the full list."
      >
        <select name="collection" value={collection} onChange={(e) => setCollection(e.target.value)} className={fieldCls}>
          <option value="">Unfiled</option>
          {TOUR_COLLECTIONS.map((key) => (
            <option key={key} value={key}>
              {JOURNEY_LABELS[key]}
            </option>
          ))}
        </select>
      </Labelled>

      <fieldset id="how-sold" className="scroll-mt-24 space-y-3 rounded-[var(--radius-inset)] border border-[var(--line)] p-4">
        <legend className="px-1 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
          How it is sold
        </legend>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            name="fixedDepartures"
            key={tembera ? "tembera" : "other"}
            defaultChecked={tembera || (existing ? existing.fixedDepartures : false)}
            disabled={tembera}
            className="mt-0.5 size-4 shrink-0 accent-forest-800"
          />
          <span>
            <span className="font-medium">Runs on set dates only</span>
            <span className="block text-[var(--ink-muted)]">
              For Tembera i Wacu editions and other group departures. Travellers
              choose from the dates you add after saving; no other date can be booked.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input
            type="checkbox"
            name="enquiryOnly"
            defaultChecked={existing?.enquiryOnly}
            className="mt-0.5 size-4 shrink-0 accent-forest-800"
          />
          <span>
            <span className="font-medium">Sold by written quote only</span>
            <span className="block text-[var(--ink-muted)]">
              For private, luxury and honeymoon journeys. Travellers send a request
              instead of booking, even while direct booking is switched on for trips.
            </span>
          </span>
        </label>
      </fieldset>

      <Labelled
        label="Priced in"
        hint="Francs for offers sold to Rwandans and East Africans (Tembera i Wacu); dollars for overseas visitors."
      >
        <select
          name="currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value === "RWF" ? "RWF" : "USD")}
          className={fieldCls}
        >
          <option value="USD">US dollars (USD)</option>
          <option value="RWF">Rwandan francs (RWF)</option>
        </select>
      </Labelled>

      {/* Ticking a park lists this trip on that park's page, where it can be booked. */}
      <fieldset className="rounded-[var(--radius-inset)] border border-[var(--line-strong)] p-4">
        <legend className="px-1 text-sm font-medium text-[var(--ink)]">National parks this trip visits</legend>
        <p className="text-xs text-[var(--ink-faint)]">
          The trip is offered for booking on each ticked park&apos;s page. Leave all unticked for a trip outside the parks.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {PARK_IDS.map((id) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-3 rounded-[var(--radius-inset)] border border-[var(--line)] bg-[var(--paper-raised)] px-3 py-2.5 text-sm has-[:checked]:border-forest-700 has-[:checked]:bg-forest-100/60"
            >
              <input
                type="checkbox"
                name="parks"
                value={id}
                defaultChecked={existing?.parks?.includes(id)}
                className="size-4 accent-forest-700"
              />
              {PARK_NAMES[id]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="Destination" error={errors.destination}>
          <input
            name="destination"
            required
            defaultValue={existing?.destination}
            list="tour-destinations"
            placeholder="Volcanoes National Park"
            className={fieldCls}
          />
          <datalist id="tour-destinations">
            {destinations.map((d) => (
              <option key={d.slug} value={d.name} />
            ))}
          </datalist>
        </Labelled>
        <Labelled
          label={tembera ? `Price per person (${currency})` : `East African citizen (${currency})`}
          hint={
            tembera
              ? `One price for everyone who can join: ${TEMBERA_WHO}. Covers everything on the plan.`
              : "Whole units, per traveller. The rate used if you set no others."
          }
          error={errors.price}
        >
          <input
            name="price"
            type="number"
            required
            min={1}
            step={1}
            defaultValue={existing ? existing.priceMinor / per : undefined}
            placeholder="58500"
            className={cn(fieldCls, "tnum")}
          />
        </Labelled>
      </div>

      {/* Park fees differ by residency, so most operators quote three rates. Tembera has one. */}
      <div className={cn("grid gap-4 sm:grid-cols-2", tembera && "hidden")}>
        <Labelled
          label={`East African resident (${currency})`}
          hint="On a work or residence permit. Blank charges the citizen rate."
          error={errors.priceResident}
        >
          <input
            name="priceResident"
            type="number"
            min={1}
            step={1}
            defaultValue={
              shown(existing?.priceResidentMinor)
            }
            placeholder="72000"
            className={cn(fieldCls, "tnum")}
          />
        </Labelled>
        <Labelled
          label={`Non-resident (${currency})`}
          hint="Visiting from outside East Africa. Blank charges the citizen rate."
          error={errors.priceNonResident}
        >
          <input
            name="priceNonResident"
            type="number"
            min={1}
            step={1}
            defaultValue={
              shown(existing?.priceNonResidentMinor)
            }
            placeholder="105000"
            className={cn(fieldCls, "tnum")}
          />
        </Labelled>
      </div>

      {/* Child and single rates, shown to clients as a guide; the quote or checkout confirms. */}
      <div className={cn("grid gap-4 sm:grid-cols-2", tembera && "hidden")}>
        <Labelled label={`Child under 12 (${currency})`} hint="Blank: children pay the adult rate." error={errors.priceChild}>
          <input name="priceChild" type="number" min={1} step={1} defaultValue={shown(existing?.priceChildMinor)} className={cn(fieldCls, "tnum")} />
        </Labelled>
        <Labelled label={`Single room supplement (${currency})`} hint="Extra per person for a room alone. Prices assume two sharing." error={errors.singleSupplement}>
          <input name="singleSupplement" type="number" min={1} step={1} defaultValue={shown(existing?.singleSupplementMinor)} className={cn(fieldCls, "tnum")} />
        </Labelled>
      </div>

      <fieldset className="grid gap-4 rounded-[var(--radius-card)] border border-[var(--line)] p-4 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold">Trip menu and payment plan</legend>
        <Labelled label="Series" hint="The same trip in other lengths or styles shares this key, e.g. gorilla-safari. The trip page links them." error={errors.series}>
          <input name="series" defaultValue={existing?.series ?? ""} placeholder="gorilla-safari" className={fieldCls} />
        </Labelled>
        <Labelled label="Style" hint="Comfort or Premium, when the series has both. Blank: one style." error={errors.tier}>
          <select name="tier" defaultValue={existing?.tier ?? ""} className={fieldCls}>
            <option value="">One style</option>
            <option value="Comfort">Comfort</option>
            <option value="Premium">Premium</option>
          </select>
        </Labelled>
        <Labelled label="Guaranteed once this many book" hint="Dated editions only. Shown as a guarantee: below it, everyone is refunded or moved free." error={errors.minToRun}>
          <input name="minToRun" type="number" min={1} max={200} defaultValue={existing?.minToRun ?? undefined} placeholder="8" className={cn(fieldCls, "tnum")} />
        </Labelled>
        <Labelled label="Deposit to book (%)" hint="Blank: the site-wide deposit in Settings." error={errors.depositPercent}>
          <input name="depositPercent" type="number" min={1} max={100} defaultValue={existing?.depositPercent ?? undefined} placeholder="20" className={cn(fieldCls, "tnum")} />
        </Labelled>
        <Labelled label="Pay the balance in" hint="Equal parts by mobile money or card, the last 14 days before travel. Fewer when travel is close." error={errors.instalments}>
          <select name="instalments" defaultValue={String(existing?.instalments ?? 0)} className={fieldCls}>
            <option value="0">One payment</option>
            <option value="2">Up to 2 payments</option>
            <option value="3">Up to 3 payments</option>
          </select>
        </Labelled>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled
          label={tembera ? "Which Tembera trip" : "Duration (days)"}
          hint={tembera ? "Each length is one product; there can be only one of each." : undefined}
          error={errors.durationDays}
        >
          {tembera ? (
            <select name="durationDays" defaultValue={String(existing?.durationDays ?? defaultDays ?? 3)} className={fieldCls}>
              {TEMBERA_LENGTHS.map((days) => (
                <option key={days} value={days}>
                  {days} days
                </option>
              ))}
            </select>
          ) : (
            <input
              name="durationDays"
              type="number"
              required
              defaultValue={existing?.durationDays ?? 3}
              min={1}
              max={60}
              className={cn(fieldCls, "tnum")}
            />
          )}
        </Labelled>
        <Labelled
          label="Maximum group size"
          hint="Seats per departure. This is your daily capacity."
          error={errors.maxParticipants}
        >
          <input
            name="maxParticipants"
            type="number"
            required
            defaultValue={existing?.maxParticipants ?? 6}
            min={1}
            max={200}
            className={cn(fieldCls, "tnum")}
          />
        </Labelled>
      </div>

      <Labelled label="Description">
        <textarea
          name="description"
          rows={4}
          defaultValue={existing?.description ?? ""}
          placeholder="What the trip is, who it suits, what makes it worth booking."
          className={cn(fieldCls, "resize-y leading-relaxed")}
        />
      </Labelled>

      <fieldset className="space-y-4 rounded-[var(--radius-card)] border border-[var(--line)] p-4">
        <legend className="px-1 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
          The trip in detail (needed for approval)
        </legend>
        {(
          [
            ["itinerary", "Day by day (one day per line)", "Day 1: Kigali to Musanze, village walk\nDay 2: Gorilla trek, return to Kigali"],
            ["suitability", "Who it suits: fitness, ages, accessibility", "Moderate fitness. Gorilla treks are for ages 15 and over."],
            ["inclusions", "Included (one per line)", "Transport from Kigali\nGorilla permit\nTwo nights' lodging"],
            ["exclusions", "Not included (one per line)", "International flights\nTips\nVisa"],
          ] as const
        ).map(([name, label, placeholder]) => (
          <Labelled key={name} label={label} error={errors[name]}>
            <textarea
              name={name}
              required
              rows={name === "itinerary" ? 5 : 3}
              maxLength={6000}
              placeholder={placeholder}
              defaultValue={Array.isArray(existing?.[name]) ? (existing[name] as string[]).join("\n") : ((existing?.[name] as string) ?? "")}
              className={cn(fieldCls, "resize-y leading-relaxed")}
            />
          </Labelled>
        ))}
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          Changing a trip after it is approved removes the approval until an administrator approves it again.
        </p>
      </fieldset>

      <fieldset className="space-y-4 rounded-[var(--radius-card)] border border-[var(--line)] p-4">
        <legend className="px-1 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">
          More for the trip page (optional)
        </legend>
        {(
          [
            ["accommodation", "Where guests sleep", "Two nights in a lodge near Kinigi, twin or double rooms, own bathroom."],
            ["transport", "Vehicle and driving", "A private 4x4 with a pop-up roof. The longest drive is three hours."],
            ["requirements", "What to bring and have ready", "Passport or national ID, walking boots, a light waterproof."],
            ["questions", "Questions and answers (one per line)", "Can we arrive the day before? Yes, we book the extra night for you."],
          ] as const
        ).map(([name, label, placeholder]) => (
          <Labelled key={name} label={label} error={errors[name]}>
            <textarea
              name={name}
              rows={3}
              maxLength={3000}
              placeholder={placeholder}
              defaultValue={existing?.[name] ?? ""}
              className={cn(fieldCls, "resize-y leading-relaxed")}
            />
          </Labelled>
        ))}
        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">Write only what is agreed with the supplier. A blank box leaves its section off the page.</p>
      </fieldset>

      <Labelled
        label="Activities"
        hint="One per line, or comma separated — e.g. Gorilla trek, Canopy walk."
      >
        <textarea
          name="activities"
          rows={3}
          defaultValue={existing?.activities.join("\n")}
          placeholder={"Gorilla trek\nCanopy walk\nCultural village"}
          className={cn(fieldCls, "resize-y leading-relaxed")}
        />
      </Labelled>

      <Labelled label="Pickup information">
        <input
          name="pickupInfo"
          defaultValue={existing?.pickupInfo ?? ""}
          placeholder="Pickup from your Kigali hotel, or the airport on request."
          className={fieldCls}
        />
      </Labelled>

      <ImageUploader defaultValue={existing?.images} />

      {existing ? null : <DraftNotice noun="tour" />}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="accent" size="lg" disabled={pending}>
          {pending ? "Saving…" : existing ? "Save changes" : "Save tour"}
        </Button>
        <Link
          href={basePath}
          className="inline-flex items-center px-2 text-sm text-[var(--ink-muted)] underline-offset-4 hover:underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
