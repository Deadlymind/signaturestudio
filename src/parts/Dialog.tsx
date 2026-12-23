"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import "./parts.css";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Buttons that stay in sight below the content. */
  footer?: ReactNode;
  /** With room for a preview beside the fields. */
  wide?: boolean;
  className?: string;
}

/** A sheet of paper in front of the page. It is open as long as it is rendered. */
export function Dialog({ title, onClose, children, footer, wide, className = "" }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  // Only a press that also began outside closes it: a text marked with the mouse often ends out there.
  const pressed = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    const before = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      // Undo, save and the other keys of the page keep working in here.
      data-commands=""
      aria-labelledby={heading}
      className={`dialog ${wide ? "dialog-wide" : ""} ${className}`}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressed.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressed.current) onClose();
      }}
    >
      <div className="dialog-paper">
        <div className="dialog-head">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </dialog>
  );
}
