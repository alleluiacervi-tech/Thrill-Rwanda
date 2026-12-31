"use client";

import * as React from "react";
import Image from "next/image";
import { ImagePlus, Loader2 } from "lucide-react";
import { saveLibraryPhoto, type LibraryState } from "@/app/actions/library";
import { useFlashAction } from "@/components/dashboard/flash";
import { FormBanner, Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { libraryPlaces } from "@/lib/library";

export type LibraryPhotoInitial = {
  id: string;
  src: string;
  width: number;
  height: number;
  title: string;
  alt: string;
  place: string;
  location: string;
  source: string;
  credit: string | null;
};

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_BYTES = 6 * 1024 * 1024;

/** The picture's real size, read in the browser so the public wall can lay it out before it loads. */
async function measure(file: File) {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

/**
 * Adds or edits one photograph in the public Photos & films library. The
 * file uploads as soon as it is chosen; the details are saved with the form.
 */
export function LibraryPhotoForm({ existing }: { existing?: LibraryPhotoInitial }) {
  const [photo, setPhoto] = React.useState(existing ? { src: existing.src, width: existing.width, height: existing.height } : null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [source, setSource] = React.useState(existing?.source === "credited" ? "credited" : "own");
  const formRef = React.useRef<HTMLFormElement>(null);

  // After adding a photo, clear the form for the next one.
  const save = React.useCallback(
    async (prev: LibraryState, form: FormData) => {
      const result = await saveLibraryPhoto(prev, form);
      if (result.status === "ok" && !existing) {
        formRef.current?.reset();
        setPhoto(null);
        setSource("own");
      }
      return result;
    },
    [existing],
  );
  const [state, action, pending] = React.useActionState(useFlashAction(save), { status: "idle" } as LibraryState);

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (file.size > MAX_BYTES) return setUploadError(`${file.name} is larger than 6 MB.`);
    setUploading(true);
    try {
      const size = await measure(file);
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "That photo could not be uploaded.");
      setPhoto({ src: data.url, ...size });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "That photo could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form ref={formRef} action={action} className="space-y-5">
      <input type="hidden" name="id" value={existing?.id ?? ""} />
      <input type="hidden" name="src" value={photo?.src ?? ""} />
      <input type="hidden" name="width" value={photo?.width ?? ""} />
      <input type="hidden" name="height" value={photo?.height ?? ""} />
      <FormBanner message={state.status === "error" ? state.message : uploadError ?? undefined} />

      <div className="grid gap-5 md:grid-cols-[14rem_minmax(0,1fr)]">
        <label className="relative grid aspect-[4/3] cursor-pointer place-items-center overflow-hidden rounded-[var(--radius-inset)] border border-dashed border-[var(--line-strong)] bg-[var(--paper-sunken)] text-center text-xs text-[var(--ink-muted)] hover:border-forest-600">
          {photo ? (
            <Image src={photo.src} alt="" fill sizes="224px" className="object-cover" />
          ) : uploading ? (
            <Loader2 className="size-6 animate-spin" aria-hidden />
          ) : (
            <span className="grid justify-items-center gap-2 p-3">
              <ImagePlus className="size-6" aria-hidden />
              Choose a photo
              <span className="text-2xs">JPEG, PNG, WebP or AVIF, up to 6 MB</span>
            </span>
          )}
          <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => void upload(e.target.files?.[0])} />
          {photo ? (
            <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/55 px-2 py-1 text-2xs text-white">
              {uploading ? "Uploading…" : "Change photo"}
            </span>
          ) : null}
        </label>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <Labelled label="Title" className="sm:col-span-2">
            <input name="title" required minLength={3} maxLength={80} defaultValue={existing?.title} placeholder="Our group at the canopy walkway" className={fieldCls} />
          </Labelled>
          <Labelled label="What it shows" hint="Read aloud to people who cannot see the photo." className="sm:col-span-2">
            <input name="alt" required minLength={10} maxLength={200} defaultValue={existing?.alt} placeholder="Six travellers crossing the canopy walkway above the forest" className={fieldCls} />
          </Labelled>
          <Labelled label="Place">
            <select name="place" required defaultValue={existing?.place ?? ""} className={fieldCls}>
              <option value="" disabled>Choose…</option>
              {libraryPlaces.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </Labelled>
          <Labelled label="Where exactly">
            <input name="location" required minLength={2} maxLength={80} defaultValue={existing?.location} placeholder="Nyungwe National Park" className={fieldCls} />
          </Labelled>
          <fieldset className="sm:col-span-2">
            <legend className="text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]">Whose photo</legend>
            <div className="mt-2 flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="source" value="own" checked={source === "own"} onChange={() => setSource("own")} className="accent-forest-800" />
                Taken on a Thrill Rwanda trip
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="source" value="credited" checked={source === "credited"} onChange={() => setSource("credited")} className="accent-forest-800" />
                Someone else&rsquo;s, with permission
              </label>
            </div>
          </fieldset>
          {source === "credited" ? (
            <Labelled label="Credit" hint="Shown under the photo, e.g. Visit Rwanda." className="sm:col-span-2">
              <input name="credit" required minLength={2} maxLength={120} defaultValue={existing?.credit ?? ""} className={fieldCls} />
            </Labelled>
          ) : null}
          {!existing ? (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="publish" value="true" defaultChecked className="size-4 accent-forest-800" />
              Show it on the website now
            </label>
          ) : null}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
        Only add photos you have the right to use. People who can be recognised should have agreed to appear.
      </p>
      <Button type="submit" variant="accent" disabled={pending || uploading || !photo}>
        {pending ? "Saving…" : existing ? "Save photo" : "Add to the library"}
      </Button>
    </form>
  );
}
