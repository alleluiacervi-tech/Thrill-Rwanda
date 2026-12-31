import Image from "next/image";
import { ArrowDown, ArrowUp } from "lucide-react";
import { deleteLibraryPhoto, moveLibraryPhoto, setLibraryPhotoPublished } from "@/app/actions/library";
import { ActionButton } from "@/components/dashboard/action-button";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { LibraryPhotoForm } from "@/components/dashboard/library-photo-form";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { LIBRARY_PATH, libraryItems, libraryPlaces } from "@/lib/library";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Photos & films",
  robots: { index: false, follow: false },
};

const placeLabel = (id: string) => libraryPlaces.find((p) => p.id === id)?.label ?? id;

export default async function AdminLibraryPage() {
  await requireAdmin("/admin/library");
  const photos = await db.libraryPhoto.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const live = photos.filter((p) => p.isPublished).length;
  const builtIn = libraryItems.length;

  return (
    <>
      <DashboardHead
        title="Photos and films"
        lede="The public library at Tours & Experiences → Photos & films. Add photos from your trips here; they show before the built-in pictures and films. Films are added by the developer, since video files are too large to upload here."
        action={
          <Button href={LIBRARY_PATH} variant="quiet" size="sm">
            View the library
          </Button>
        }
      />

      <StatGrid cols={3}>
        <StatTile label="Your photos" value={photos.length} />
        <StatTile label="On the website" value={live} tone="good" />
        <StatTile label="Built-in pictures and films" value={builtIn} note="maintained in the code" />
      </StatGrid>

      <Panel title="Add a photo" className="mb-6">
        <LibraryPhotoForm />
      </Panel>

      <Panel title="Your photos" description={photos.length ? "In the order they appear. Hidden photos stay here until you show or remove them." : "None yet."} flush>
        <ul className="divide-y divide-[var(--line)]">
          {photos.map((p, i) => (
            <li key={p.id} className="grid gap-4 p-5 md:grid-cols-[8rem_minmax(0,1fr)_auto] md:items-start">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-inset)] bg-[var(--paper-sunken)]">
                <Image src={p.src} alt={p.alt} fill sizes="128px" className="object-cover" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {p.title}
                  <StatusPill tone={p.isPublished ? "good" : "neutral"}>{p.isPublished ? "On the website" : "Hidden"}</StatusPill>
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {placeLabel(p.place)} · {p.location} · {p.source === "own" ? "Our trip" : `Credit: ${p.credit}`} · {p.width} × {p.height}
                </p>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-forest-800">Edit details</summary>
                  <div className="mt-4">
                    <LibraryPhotoForm
                      key={p.updatedAt.toISOString()}
                      existing={{ ...p }}
                    />
                  </div>
                </details>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <ActionButton action={moveLibraryPhoto} fields={{ id: p.id, direction: "up" }} variant="ghost" className={i === 0 ? "invisible" : undefined}>
                  <ArrowUp className="size-4" aria-label="Move up" />
                </ActionButton>
                <ActionButton action={moveLibraryPhoto} fields={{ id: p.id, direction: "down" }} variant="ghost" className={i === photos.length - 1 ? "invisible" : undefined}>
                  <ArrowDown className="size-4" aria-label="Move down" />
                </ActionButton>
                <ActionButton action={setLibraryPhotoPublished} fields={{ id: p.id, publish: String(!p.isPublished) }} variant={p.isPublished ? "ghost" : "primary"}>
                  {p.isPublished ? "Hide" : "Show"}
                </ActionButton>
                <ActionButton action={deleteLibraryPhoto} fields={{ id: p.id }} variant="ghost" confirm="Remove for good">
                  Remove
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
