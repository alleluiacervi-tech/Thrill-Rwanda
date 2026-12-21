"use client";

import * as React from "react";

/**
 * Trips a visitor saved to compare later, kept in this browser only (no
 * account needed). Shared with whoever they travel with by link instead.
 */
const KEY = "tr-saved-trips-v1";
const EVENT = "tr-saved-trips";
const MAX = 24;

function read(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function toggleSavedTrip(slug: string) {
  const list = read();
  const next = list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage refused (private mode): the choice lasts this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

let cache: { raw: string | null; list: string[] } = { raw: null, list: [] };
const EMPTY: string[] = [];

function snapshot(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== cache.raw) cache = { raw, list: read() };
  return cache.list;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The saved slugs, newest first; empty on the server and before hydration. */
export function useSavedTrips(): string[] {
  return React.useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
