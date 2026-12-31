"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import type { NavGroup } from "@/components/dashboard/nav-types";
import { cn } from "@/lib/utils";

type Hit = { href: string; label: string; note: string };

/** Pages whose name or everyday words start with, or contain, every word typed. */
export function findPages(groups: NavGroup[], text: string): Hit[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return groups.flatMap((group) =>
    group.items
      .filter((item) => {
        const haystack = `${item.label} ${item.also ?? ""} ${group.label}`.toLowerCase();
        return words.every((word) => haystack.includes(word));
      })
      .map((item) => ({ href: item.href, label: item.label, note: group.label })),
  );
}

/**
 * One box that goes anywhere: type "photo" to open the photo page, or a
 * client's name to look for their request.
 */
export function QuickFind({ groups, className }: { groups: NavGroup[]; className?: string }) {
  const router = useRouter();
  const [text, setText] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLFormElement>(null);
  const panelId = React.useId();
  const q = text.trim();

  const all = groups.flatMap((g) => g.items);
  const requests = all.find((i) => i.href.endsWith("/enquiries"))?.href;
  const clients = all.find((i) => i.href.endsWith("/contacts"))?.href;
  const pages = findPages(groups, q).slice(0, 6);
  const people: Hit[] =
    q.length >= 2
      ? [
          ...(requests ? [{ href: `${requests}?q=${encodeURIComponent(q)}`, label: `Requests from “${q}”`, note: "Search" }] : []),
          ...(clients ? [{ href: `${clients}?q=${encodeURIComponent(q)}`, label: `Clients called “${q}”`, note: "Search" }] : []),
        ]
      : [];
  const hits = [...pages, ...people];

  React.useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const done = () => {
    setText("");
    setOpen(false);
  };

  return (
    <form
      ref={root}
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (!hits[0]) return;
        router.push(hits[0].href);
        done();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const stops = [...(root.current?.querySelectorAll<HTMLElement>("input, a") ?? [])];
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = stops[at + (e.key === "ArrowDown" ? 1 : -1)];
        if (next) {
          e.preventDefault();
          next.focus();
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-faint)]" />
      <input
        type="search"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        aria-label="Find a page or a client"
        aria-controls={panelId}
        aria-expanded={open && q.length > 0}
        role="combobox"
        aria-autocomplete="none"
        autoComplete="off"
        placeholder="Find a page or a client"
        className="h-10 w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] pl-9 pr-3 text-sm outline-none transition-colors focus:border-[var(--focus)] focus:bg-[var(--paper-raised)]"
      />
      {open && q ? (
        <div id={panelId} className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--paper-raised)] py-1 shadow-[var(--shadow-lift)]">
          {hits.length ? (
            <ul>
              {hits.map((hit, i) => (
                <li key={hit.href}>
                  <Link href={hit.href} onClick={done} className="flex min-h-11 items-center gap-3 px-3 py-2 text-sm outline-none hover:bg-[var(--paper-sunken)] focus-visible:bg-[var(--paper-sunken)]">
                    <span className="min-w-0 flex-1 truncate">{hit.label}</span>
                    <span className="shrink-0 text-xs text-[var(--ink-faint)]">{hit.note}</span>
                    {i === 0 ? <CornerDownLeft aria-hidden className="size-3.5 shrink-0 text-[var(--ink-faint)]" /> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-3 text-sm text-[var(--ink-muted)]">Nothing found. Try a shorter word.</p>
          )}
        </div>
      ) : null}
    </form>
  );
}
