"use client";

import * as React from "react";
import { Bold, Heading2, ImagePlus, Link2, List, Loader2, Quote } from "lucide-react";
import { saveBlogPost, type BlogState } from "@/app/actions/blog";
import { BlogBody } from "@/components/blog/blog-body";
import { useFlashAction } from "@/components/dashboard/flash";
import { ImageUploader } from "@/components/dashboard/image-uploader";
import { FormBanner, Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { BLOG_TOPICS } from "@/lib/blog";
import { cn } from "@/lib/utils";

export type BlogFormInitial = {
  id: string;
  title: string;
  topic: string;
  excerpt: string;
  cover: string;
  coverAlt: string;
  body: string;
  author: string;
  isPublished: boolean;
};

const MAX_BYTES = 6 * 1024 * 1024;

/** Writes one post. The toolbar puts the formatting in, so nobody has to know the marks; Preview shows the page's own look. */
export function BlogForm({ existing, author }: { existing?: BlogFormInitial; author: string }) {
  const [state, action, pending] = React.useActionState(useFlashAction(saveBlogPost), { status: "idle" } as BlogState);
  const [body, setBody] = React.useState(existing?.body ?? "");
  const [tab, setTab] = React.useState<"write" | "preview">("write");
  const [uploading, setUploading] = React.useState(false);
  const [photoError, setPhotoError] = React.useState<string>();
  const area = React.useRef<HTMLTextAreaElement>(null);

  /** Replaces the selection and leaves the part to type over selected. */
  function insert(make: (selected: string) => { text: string; select: string }, ownLine = false) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: from, selectionEnd: to } = el;
    const { text, select } = make(body.slice(from, to));
    const before = body.slice(0, from);
    const lead = ownLine && before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const tail = ownLine ? "\n\n" : "";
    setBody(before + lead + text + tail + body.slice(to));
    const at = from + lead.length + text.indexOf(select);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at, at + select.length);
    });
  }

  async function addPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(undefined);
    if (file.size > MAX_BYTES) {
      setPhotoError("That photo is larger than 6 MB. Choose a smaller one.");
      return;
    }
    setUploading(true);
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: data });
      const result = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !result.url) throw new Error(result.error);
      insert(() => ({ text: `![Say what the photo shows](${result.url})`, select: "Say what the photo shows" }), true);
    } catch (err) {
      setPhotoError(err instanceof Error && err.message ? err.message : "That photo could not be uploaded. Try again.");
    } finally {
      setUploading(false);
    }
  }

  const tools = [
    { label: "Heading", icon: Heading2, make: (s: string) => ({ text: `## ${s || "Heading"}`, select: s || "Heading" }), ownLine: true },
    { label: "Bold", icon: Bold, make: (s: string) => ({ text: `**${s || "bold words"}**`, select: s || "bold words" }), ownLine: false },
    { label: "List", icon: List, make: (s: string) => ({ text: (s || "First point\nSecond point").split("\n").filter(Boolean).map((l) => `- ${l}`).join("\n"), select: s.split("\n")[0] || "First point" }), ownLine: true },
    { label: "Quote", icon: Quote, make: (s: string) => ({ text: `> ${s || "A line worth remembering"}`, select: s || "A line worth remembering" }), ownLine: true },
    { label: "Link", icon: Link2, make: (s: string) => ({ text: `[${s || "words to press"}](https://)`, select: s ? "https://" : "words to press" }), ownLine: false },
  ];
  const tool = "inline-flex h-9 items-center gap-1.5 rounded px-2.5 text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--paper-sunken)] hover:text-[var(--ink)]";

  return (
    // React clears a form after its action; the writer's words must stay.
    <form action={action} onReset={(e) => e.preventDefault()} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <input type="hidden" name="id" value={existing?.id ?? ""} />
      <div className="min-w-0 space-y-5 rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-5 sm:p-6">
        <FormBanner message={state.status === "error" ? state.message : undefined} />
        <Labelled label="Title">
          <input name="title" required minLength={5} maxLength={120} defaultValue={existing?.title} placeholder="A weekend on Lake Kivu" className={cn(fieldCls, "text-base font-medium")} />
        </Labelled>
        <Labelled label="Short summary" hint="One or two sentences. Readers see it in the list, on Google and when the post is shared.">
          <textarea name="excerpt" required minLength={20} maxLength={260} rows={2} defaultValue={existing?.excerpt} className={fieldCls} />
        </Labelled>

        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label htmlFor="blog-body" className="text-sm font-semibold">Story</label>
            <div role="group" aria-label="Show" className="inline-flex rounded border border-[var(--line-strong)] p-0.5">
              {(["write", "preview"] as const).map((t) => (
                <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cn("h-8 rounded px-3.5 text-sm font-medium", tab === t ? "bg-forest-800 text-bone-50" : "text-[var(--ink-muted)] hover:text-[var(--ink)]")}>
                  {t === "write" ? "Write" : "Preview"}
                </button>
              ))}
            </div>
          </div>
          <div className={cn("mt-2 rounded-[var(--radius-inset)] border border-[var(--line-strong)] focus-within:border-lake-600", tab === "preview" && "hidden")}>
            <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 border-b border-[var(--line)] p-1.5">
              {tools.map((t) => (
                <button key={t.label} type="button" onClick={() => insert(t.make, t.ownLine)} className={tool}>
                  <t.icon className="size-4" aria-hidden />
                  {t.label}
                </button>
              ))}
              <label className={cn(tool, "cursor-pointer focus-within:outline-2 focus-within:outline-lake-600")}>
                {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
                {uploading ? "Uploading…" : "Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  className="sr-only"
                  onChange={(e) => {
                    void addPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <textarea
              ref={area}
              id="blog-body"
              name="body"
              required
              maxLength={40000}
              rows={20}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write as you would tell it to a friend. Leave an empty line between paragraphs."
              className="block w-full resize-y bg-transparent px-4 py-3 text-base leading-relaxed text-[var(--ink)] outline-none placeholder:text-[var(--ink-faint)]"
            />
          </div>
          {photoError ? <p role="alert" className="mt-2 text-sm font-medium text-red-700">{photoError}</p> : null}
          {tab === "preview" ? (
            <div className="mt-2 rounded-[var(--radius-inset)] border border-[var(--line-strong)] bg-white px-5 py-7 sm:px-10">
              <div className="mx-auto max-w-[42rem]">{body.trim() ? <BlogBody body={body} /> : <p className="text-[var(--ink-muted)]">Nothing written yet.</p>}</div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-5 rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-5 xl:sticky xl:top-20">
        <div className="grid gap-2">
          {existing?.isPublished ? (
            <Button type="submit" name="intent" value="save" variant="accent" disabled={pending || uploading}>{pending ? "Saving…" : "Save and update the website"}</Button>
          ) : (
            <>
              <Button type="submit" name="intent" value="publish" variant="accent" disabled={pending || uploading}>{pending ? "Saving…" : "Publish on the website"}</Button>
              <Button type="submit" name="intent" value="save" variant="outline" disabled={pending || uploading}>Save as a draft</Button>
            </>
          )}
        </div>
        <Labelled label="Topic">
          <select name="topic" required defaultValue={existing?.topic ?? ""} className={fieldCls}>
            <option value="" disabled>Choose…</option>
            {BLOG_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Labelled>
        <Labelled label="Written by" hint="As readers will see it.">
          <input name="author" required minLength={2} maxLength={80} defaultValue={existing?.author ?? author} className={fieldCls} />
        </Labelled>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Cover photo</legend>
          <ImageUploader name="cover" max={1} defaultValue={existing?.cover ? [existing.cover] : []} />
        </fieldset>
        <Labelled label="What the cover shows" hint="Read aloud to people who cannot see it.">
          <input name="coverAlt" required minLength={10} maxLength={200} defaultValue={existing?.coverAlt} placeholder="Fishing boats on Lake Kivu at dusk" className={fieldCls} />
        </Labelled>
      </div>
    </form>
  );
}
