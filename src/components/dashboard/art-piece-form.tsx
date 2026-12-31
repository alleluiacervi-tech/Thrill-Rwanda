"use client";

import * as React from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { saveArtPiece, type ArtState } from "@/app/actions/art";
import { useFlashAction } from "@/components/dashboard/flash";
import { FormBanner, Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { ART_KINDS, ART_STATUS } from "@/lib/art";

export type ArtPieceInitial = {
  id: string;
  title: string;
  kind: string;
  maker: string | null;
  origin: string | null;
  story: string;
  materials: string | null;
  size: string | null;
  priceRwf: number | null;
  status: string;
  images: string[];
  alt: string;
};

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_BYTES = 6 * 1024 * 1024;
const MAX_PHOTOS = 6;

async function send(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is larger than 6 MB.`);
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/uploads", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error ?? `${file.name} could not be uploaded.`);
  return data.url;
}

/** Adds or edits one piece in the Art Gallery. Photos upload as they are chosen; the rest is saved with the form. */
export function ArtPieceForm({ existing }: { existing?: ArtPieceInitial }) {
  const [images, setImages] = React.useState(existing?.images ?? []);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  // After adding a piece, clear the form for the next one.
  const save = React.useCallback(
    async (prev: ArtState, form: FormData) => {
      const result = await saveArtPiece(prev, form);
      if (result.status === "ok" && !existing) {
        formRef.current?.reset();
        setImages([]);
      }
      return result;
    },
    [existing],
  );
  const [state, action, pending] = React.useActionState(useFlashAction(save), { status: "idle" } as ArtState);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(null);
    setUploading(true);
    for (const file of Array.from(files).slice(0, MAX_PHOTOS - images.length)) {
      try {
        const url = await send(file);
        setImages((held) => [...held, url]);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "That photo could not be uploaded.");
      }
    }
    setUploading(false);
  }

  return (
    <form ref={formRef} action={action} className="space-y-6">
      <input type="hidden" name="id" value={existing?.id ?? ""} />
      {images.map((src) => (
        <input key={src} type="hidden" name="images" value={src} />
      ))}
      <FormBanner message={state.status === "error" ? state.message : uploadError ?? undefined} />

      <fieldset>
        <legend className="text-sm font-medium">Photos</legend>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Up to {MAX_PHOTOS}, 6 MB each. The first is the cover. Daylight and a plain wall show the work best.
        </p>
        <ul className="mt-3 flex flex-wrap gap-3">
          {images.map((src, i) => (
            <li key={src} className="relative h-36 w-28 overflow-hidden rounded-[var(--radius-inset)] bg-[var(--paper-sunken)]">
              <Image src={src} alt={`Photo ${i + 1}`} fill sizes="112px" className="object-cover" />
              <button
                type="button"
                onClick={() => setImages((held) => held.filter((x) => x !== src))}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black"
              >
                <X className="size-3.5" aria-hidden />
              </button>
              {i === 0 ? (
                <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-2xs text-white">Cover</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setImages((held) => [src, ...held.filter((x) => x !== src)])}
                  className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-2xs text-white hover:bg-black"
                >
                  Make cover
                </button>
              )}
            </li>
          ))}
          {images.length < MAX_PHOTOS ? (
            <li>
              <label className="grid h-36 w-28 cursor-pointer place-items-center rounded-[var(--radius-inset)] border border-dashed border-[var(--line-strong)] bg-[var(--paper-sunken)] text-center text-xs text-[var(--ink-muted)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lake-600 hover:border-forest-600">
                {uploading ? (
                  <Loader2 className="size-6 animate-spin" aria-label="Uploading" />
                ) : (
                  <span className="grid justify-items-center gap-2 p-2">
                    <ImagePlus className="size-6" aria-hidden />
                    Add photos
                  </span>
                )}
                <input
                  type="file"
                  accept={ACCEPT}
                  multiple
                  disabled={uploading}
                  className="sr-only"
                  onChange={(e) => {
                    void add(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </li>
          ) : null}
        </ul>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="Name of the piece">
          <input name="title" required minLength={3} maxLength={80} defaultValue={existing?.title} placeholder="Imigongo panel, black and red" className={fieldCls} />
        </Labelled>
        <Labelled label="Kind">
          <select name="kind" required defaultValue={existing?.kind ?? ""} className={fieldCls}>
            <option value="" disabled>Choose…</option>
            {ART_KINDS.map((k) => (
              <option key={k.id} value={k.id}>{k.label}</option>
            ))}
          </select>
        </Labelled>
        <Labelled label="What the cover shows" hint="Read aloud to people who cannot see the photo." className="sm:col-span-2">
          <input name="alt" required minLength={10} maxLength={200} defaultValue={existing?.alt} placeholder="A square panel of nested diamonds in black, white and red" className={fieldCls} />
        </Labelled>
        <Labelled label="About the piece" hint="How it is made, what it means, how to hang or care for it." className="sm:col-span-2">
          <textarea name="story" required minLength={20} maxLength={2000} rows={5} defaultValue={existing?.story} className={fieldCls} />
        </Labelled>
        <Labelled label="Made by" hint="The artist or cooperative, as they want to be named.">
          <input name="maker" maxLength={80} defaultValue={existing?.maker ?? ""} className={fieldCls} />
        </Labelled>
        <Labelled label="Made in">
          <input name="origin" maxLength={80} defaultValue={existing?.origin ?? ""} placeholder="Nyakarambi, Kirehe" className={fieldCls} />
        </Labelled>
        <Labelled label="Materials">
          <input name="materials" maxLength={160} defaultValue={existing?.materials ?? ""} placeholder="Sisal and sweetgrass" className={fieldCls} />
        </Labelled>
        <Labelled label="Size">
          <input name="size" maxLength={60} defaultValue={existing?.size ?? ""} placeholder="40 × 60 cm" className={fieldCls} />
        </Labelled>
        <Labelled label="Price in francs (RWF)" hint="Leave empty to show “Price on request”.">
          <input name="priceRwf" inputMode="numeric" defaultValue={existing?.priceRwf ?? ""} placeholder="45,000" className={fieldCls} />
        </Labelled>
        <Labelled label="Can it be bought?">
          <select name="status" defaultValue={existing?.status ?? "AVAILABLE"} className={fieldCls}>
            {Object.entries(ART_STATUS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Labelled>
        {!existing ? (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="publish" value="true" defaultChecked className="size-4 accent-forest-800" />
            Show it on the website now
          </label>
        ) : null}
      </div>

      <Button type="submit" variant="accent" disabled={pending || uploading || images.length === 0}>
        {pending ? "Saving…" : existing ? "Save piece" : "Add to the gallery"}
      </Button>
    </form>
  );
}
