"use client";

import { Check, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { createContext, type KeyboardEvent, type ReactNode, use, useEffect, useId, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { useHydrated } from "./hooks";

/** What the entries of a list need: how to close it, and whether it is a menu or a list of pages. */
const Inside = createContext<{ close: () => void; menu: boolean }>({ close: () => undefined, menu: true });
const GAP = 6;

/** Puts a list next to its button and keeps it inside the window. */
function placeBeside(popup: HTMLElement, button: HTMLElement): void {
  const at = button.getBoundingClientRect();
  // Measured in the corner: at its last place there may be less room than it needs.
  popup.style.left = popup.style.top = "0";
  const { offsetWidth: width, offsetHeight: height } = popup;
  const leftwards = document.documentElement.dir === "rtl";
  const fromStart = leftwards ? at.right - width : at.left;
  const fromEnd = leftwards ? at.left : at.right - width;
  const fits = (left: number) => left >= 8 && left + width <= innerWidth - 8;
  const left = fits(fromStart) ? fromStart : fits(fromEnd) ? fromEnd : Math.max(8, Math.min(fromStart, innerWidth - width - 8));
  const below = at.bottom + GAP;
  const top = below + height <= innerHeight - 8 || at.top < height + GAP + 8 ? Math.min(below, Math.max(8, innerHeight - height - 8)) : at.top - GAP - height;
  popup.style.left = `${left}px`;
  popup.style.top = `${top}px`;
}

interface MenuProps {
  /** Says what the button opens. Left out when the button shows a text. */
  label?: string;
  button: ReactNode;
  className?: string;
  /** A list of pages. It holds ordinary links, so it is navigation and no menu for a screen reader. */
  pages?: boolean;
  children: ReactNode;
}

/** A button with a list. The browser closes it on Escape, on a click elsewhere, and gives the focus back. */
export function Menu({ label, button, className = "btn", pages = false, children }: MenuProps) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const ready = useHydrated();
  const items = () => [...(popup.current?.querySelectorAll<HTMLElement>("a, button:not(:disabled)") ?? [])];

  useEffect(() => {
    if (!open) return;
    const follow = (event: Event) => {
      const [list, from] = [popup.current, trigger.current];
      if (!list || !from || (event.target instanceof Node && list.contains(event.target))) return;
      const { top, bottom } = from.getBoundingClientRect();
      if (bottom < 0 || top > innerHeight) list.hidePopover();
      else placeBeside(list, from);
    };
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  const move = (event: KeyboardEvent) => {
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to === undefined) {
      if (event.key === "Tab" && !pages) popup.current?.hidePopover();
      return;
    }
    event.preventDefault();
    list[(to + list.length) % list.length]?.focus();
  };

  return (
    <>
      <button ref={trigger} type="button" className={className} aria-label={label} title={label} aria-haspopup={pages ? undefined : "menu"} aria-expanded={open} popoverTarget={id}>
        {button}
      </button>
      {ready &&
        // At the end of the page, so that nothing around the button can cut it off or restyle it.
        createPortal(
          <div
            ref={popup}
            id={id}
            popover="auto"
            role={pages ? "navigation" : "menu"}
            tabIndex={-1}
            aria-label={label}
            className="menu"
            onKeyDown={move}
            // Filled and measured before it is shown, so that it opens at its place.
            onBeforeToggle={(event) => {
              if (event.newState !== "open") return;
              const list = event.currentTarget;
              flushSync(() => setOpen(true));
              list.style.display = "block";
              if (trigger.current) placeBeside(list, trigger.current);
              list.style.display = "";
            }}
            onToggle={(event) => {
              const opened = event.newState === "open";
              setOpen(opened);
              if (opened) items()[0]?.focus();
            }}
          >
            {open && <Inside value={{ close: () => popup.current?.hidePopover(), menu: !pages }}>{children}</Inside>}
          </div>,
          document.body,
        )}
    </>
  );
}

interface ItemProps {
  children: ReactNode;
  icon?: LucideIcon;
  /** For a list with one choice: whether this is the chosen one. */
  checked?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export function MenuItem({ children, icon: Icon, checked, disabled, onSelect }: ItemProps) {
  const { close } = use(Inside);
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      tabIndex={-1}
      disabled={disabled}
      onClick={() => {
        close();
        onSelect();
      }}
    >
      {Icon && <Icon size={18} strokeWidth={1.9} aria-hidden="true" />}
      <span className="menu-words">{children}</span>
      {checked && <Check size={17} strokeWidth={2.2} aria-hidden="true" />}
    </button>
  );
}

export function MenuLink({ href, current, children }: { href: string; current?: boolean; children: ReactNode }) {
  const { close, menu } = use(Inside);
  return (
    <Link href={href} role={menu ? "menuitem" : undefined} tabIndex={menu ? -1 : undefined} aria-current={current ? "page" : undefined} onClick={close}>
      <span className="menu-words">{children}</span>
    </Link>
  );
}
