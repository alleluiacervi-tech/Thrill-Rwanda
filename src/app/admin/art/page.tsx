import Image from "next/image";
import { ArrowDown, ArrowUp } from "lucide-react";
import { deleteArtPiece, moveArtPiece, setArtPublished } from "@/app/actions/art";
import { ActionButton } from "@/components/dashboard/action-button";
import { ArtPieceForm } from "@/components/dashboard/art-piece-form";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { Button } from "@/components/ui/button";
import { ART_NAME, ART_PATH, ART_STATUS, isArtStatus, kindLabel } from "@/lib/art";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatMoney } from "@/lib/utils";

export const metadata = {
  title: "Art Gallery",
  robots: { index: false, follow: false },
};

export default async function AdminArtPage() {
  await requireAdmin("/admin/art");
  const pieces = await db.artPiece.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const live = pieces.filter((p) => p.isPublished);

  return (
    <>
      <DashboardHead
        title="Art Gallery"
        lede={`Imigongo, imitako, baskets and other work sold through ${ART_NAME}. Post a piece here and it appears on the website. The gallery joins the menu, the homepage and Google once the first piece is showing.`}
        action={
          <Button href={ART_PATH} variant="quiet" size="sm">
            View the gallery
          </Button>
        }
      />

      <StatGrid cols={3}>
        <StatTile label="Pieces" value={pieces.length} />
        <StatTile label="On the website" value={live.length} tone={live.length ? "good" : undefined} />
        <StatTile label="Sold" value={pieces.filter((p) => p.status === "SOLD").length} />
      </StatGrid>

      <Panel title="Add a piece" className="mb-6">
        <ArtPieceForm />
      </Panel>

      <Panel title="Your pieces" description={pieces.length ? "In the order they appear. Hidden pieces stay here until you show or remove them." : "None yet."} flush>
        <ul className="divide-y divide-[var(--line)]">
          {pieces.map((p, i) => (
            <li key={p.id} className="grid gap-4 p-5 md:grid-cols-[6rem_minmax(0,1fr)_auto] md:items-start">
              <span className="relative block aspect-[4/5] w-24 overflow-hidden rounded-[var(--radius-inset)] bg-[var(--paper-sunken)]">
                {p.images[0] ? <Image src={p.images[0]} alt={p.alt} fill sizes="96px" className="object-cover" /> : null}
              </span>
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {p.title}
                  <StatusPill tone={p.isPublished ? "good" : "neutral"}>{p.isPublished ? "On the website" : "Hidden"}</StatusPill>
                  {p.status !== "AVAILABLE" ? <StatusPill tone="warn">{isArtStatus(p.status) ? ART_STATUS[p.status] : p.status}</StatusPill> : null}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {[kindLabel(p.kind), p.maker, p.priceRwf ? formatMoney(p.priceRwf, "RWF") : "Price on request"].filter(Boolean).join(" · ")}
                </p>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-forest-800">Edit details</summary>
                  <div className="mt-4">
                    <ArtPieceForm key={p.updatedAt.toISOString()} existing={p} />
                  </div>
                </details>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <ActionButton action={moveArtPiece} fields={{ id: p.id, direction: "up" }} variant="ghost" className={i === 0 ? "invisible" : undefined}>
                  <ArrowUp className="size-4" aria-label="Move up" />
                </ActionButton>
                <ActionButton action={moveArtPiece} fields={{ id: p.id, direction: "down" }} variant="ghost" className={i === pieces.length - 1 ? "invisible" : undefined}>
                  <ArrowDown className="size-4" aria-label="Move down" />
                </ActionButton>
                <ActionButton action={setArtPublished} fields={{ id: p.id, publish: String(!p.isPublished) }} variant={p.isPublished ? "outline" : "primary"}>
                  {p.isPublished ? "Hide" : "Show"}
                </ActionButton>
                <ActionButton action={deleteArtPiece} fields={{ id: p.id }} variant="outline" confirm="Remove for good">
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
