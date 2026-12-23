"use client";
import { type RefCallback, useCallback, useSyncExternalStore } from "react";

const never = () => () => undefined;
/** False in the markup from the server and in the first picture, true from then on. */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/** Whether a media query matches. Always false in the first picture that comes from the server. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (tell: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", tell);
      return () => list.removeEventListener("change", tell);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const stillness = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Makes a signature smaller when its longest words need more room than there is, as phones do with
 * wide letters: the element gets --fit, and the zoom of the signature in it does the rest.
 */
export function useShrink(): RefCallback<HTMLElement> {
  return useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const page = document.documentElement;
    const room = () => `${page.clientWidth} ${element.clientWidth}`;
    let measured = "";
    const fit = () => {
      const inner = element.querySelector<HTMLElement>(".sig");
      if (!inner) return;
      element.style.setProperty("--fit", "1");
      const share = inner.clientWidth / inner.scrollWidth;
      if (share < 1) element.style.setProperty("--fit", `${Math.floor(share * 1000) / 1000}`);
      measured = room();
    };
    // Only another width is a reason to measure again: the height changes with the size that is set here.
    const sizes = new ResizeObserver(() => {
      if (room() !== measured) fit();
    });
    const words = new MutationObserver(fit);
    sizes.observe(element);
    // An element that is as wide as its signature does not grow by itself when there is more room.
    sizes.observe(page);
    words.observe(element, { childList: true, characterData: true, subtree: true });
    return () => {
      sizes.disconnect();
      words.disconnect();
    };
  }, []);
}

/**
 * Draws something as if there were `room` pixels, whatever room there is: the element's own style
 * gets --fit, and `zoom: var(--fit)` on what is inside does the rest.
 */
export function useFit(room: number, most = 1): RefCallback<HTMLElement> {
  return useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const fit = () => {
        const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(element);
        const inner = element.clientWidth - Number.parseFloat(paddingInlineStart) - Number.parseFloat(paddingInlineEnd);
        if (inner > 0) element.style.setProperty("--fit", `${Math.min(most, inner / room)}`);
      };
      const observer = new ResizeObserver(fit);
      observer.observe(element);
      return () => observer.disconnect();
    },
    [room, most],
  );
}
