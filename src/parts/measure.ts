"use client";
// What can only be known by trying: how large a picture really is, and whether a signature fits a phone.
import { type RefCallback, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Natural } from "@/engine/checks";
import { safeImage } from "@/engine/links";

/** The width of a small phone, and what a mail program leaves of it for the letter. */
export const PHONE = 360;
export const PHONE_ROOM = PHONE - 2 * 16;

let known: Readonly<Record<string, Natural | undefined>> = {};
const asked = new Set<string>();
const listeners = new Set<() => void>();
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
};
const nothing = {};

function ask(address: string): void {
  if (asked.has(address)) return;
  asked.add(address);
  const tell = (size: Natural) => {
    known = { ...known, [address]: size };
    for (const listener of listeners) listener();
  };
  const image = new Image();
  image.onload = () => tell({ width: image.naturalWidth, height: image.naturalHeight });
  image.onerror = () => {
    // It may be put there in a minute, and without a connection nothing can be said about it.
    asked.delete(address);
    if (navigator.onLine) tell("missing");
  };
  image.src = address;
}

/** The real sizes of the pictures behind these addresses, as soon as they are known. */
export function useNatural(raw: readonly string[]): Readonly<Record<string, Natural | undefined>> {
  const list = raw.map(safeImage).filter(Boolean).join("\n");
  useEffect(() => {
    const all = () => {
      for (const address of list.split("\n")) if (address) ask(address);
    };
    // Not at every letter of an address that is being typed.
    const later = window.setTimeout(all, 500);
    // Somebody who comes back from another tab may have just put the picture online.
    window.addEventListener("focus", all);
    return () => {
      clearTimeout(later);
      window.removeEventListener("focus", all);
    };
  }, [list]);
  return useSyncExternalStore(
    subscribe,
    () => known,
    () => nothing,
  );
}

/** By how many pixels the content of an element is too wide for it. */
export function useOverflow(): [RefCallback<HTMLElement>, number] {
  const [over, setOver] = useState(0);
  const measure = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const look = () => setOver(Math.max(0, Math.round(element.scrollWidth - element.clientWidth)));
    const observer = new MutationObserver(look);
    observer.observe(element, { childList: true, subtree: true });
    const later = window.setTimeout(look);
    element.addEventListener("load", look, true);
    return () => {
      observer.disconnect();
      clearTimeout(later);
      element.removeEventListener("load", look, true);
    };
  }, []);
  return [measure, over];
}
