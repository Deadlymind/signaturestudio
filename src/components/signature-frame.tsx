"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { renderDocument } from "@/lib/signature/render";
import { cn } from "@/lib/utils";
import { rtl, t } from "@/i18n";
import { useLocale } from "@/use-locale";

interface SignatureFrameProps {
  html: string;
  background?: string;
  padding?: number;
  title?: string;
  className?: string;
  /**
   * Thumbnail mode: the signature is laid out at this virtual width, then scaled to fit
   * *inside* the container (which must have its own size, e.g. an aspect-ratio box) and centered.
   */
  virtualWidth?: number;
  interactive?: boolean;
  /** Called with the src of every image that failed to load (an empty list once all are fine). */
  onBrokenImages?: (srcs: string[]) => void;
}

interface Size {
  w: number;
  h: number;
}

interface ContentSize extends Size {
  /** All images finished (or failed) loading, so the size is final. */
  ready: boolean;
}

/** Round a CSS length to the nearest whole device pixel (handles 125%/150% display scaling). */
function snap(value: number): number {
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
}

interface Rendered {
  lang: string;
  title: string;
  html: string;
  background: string;
  padding: number;
}

/**
 * Renders signature HTML inside a sandboxed iframe (no scripts) so the app's CSS cannot leak into
 * the preview — what you see is what the email client receives. The frame auto-sizes to its content.
 *
 * The document is loaded once; later changes are swapped into its <body> in place. Reloading via
 * srcDoc on every keystroke blanks the frame for a moment and re-decodes every image, which made
 * the preview visibly jerk while typing or switching templates.
 */
export function SignatureFrame({
  html,
  background = "#FFFFFF",
  padding = 20,
  title = "Signature preview",
  className,
  virtualWidth,
  interactive = true,
  onBrokenImages,
}: SignatureFrameProps) {
  const lang = useLocale();
  const frameTitle = t(title);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  /** Full document height (iframe height). */
  const [docHeight, setDocHeight] = useState(120);
  /** Size of the signature itself, including padding — what thumbnails fit to. */
  const [content, setContent] = useState<ContentSize | null>(null);
  const [box, setBox] = useState<Size | null>(null);
  /** Thumbnails fade in once, then stay visible through later updates. */
  const [shown, setShown] = useState(false);

  // Initial document only — never changes, so the iframe never reloads.
  const [doc] = useState(() => renderDocument(html, { background, padding, title: frameTitle }));
  const latestRef = useRef<Rendered>({ html, background, padding, lang, title: frameTitle });
  const appliedRef = useRef<Rendered>({ html, background, padding, lang, title: frameTitle });
  /** Bumped on every sync so callbacks from an older render ignore themselves. */
  const genRef = useRef(0);
  const brokenCbRef = useRef(onBrokenImages);
  /** null until the first report, so a remounted frame always reports its current state. */
  const brokenKeyRef = useRef<string | null>(null);
  useEffect(() => {
    brokenCbRef.current = onBrokenImages;
  }, [onBrokenImages]);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  // Thumbnail container size
  useEffect(() => {
    if (!virtualWidth || !boxRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setBox({ w: width, h: height });
    });
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, [virtualWidth]);

  /**
   * Measure the document. Measurement is driven from the parent window: the sandbox disables
   * scripts inside the frame, so observers created in the frame's realm never fire.
   */
  const sync = useCallback(() => {
    const d = frameRef.current?.contentDocument;
    const body = d?.body;
    // Ignore the initial about:blank document that exists before srcdoc has loaded.
    if (!d || !body || d.URL !== "about:srcdoc" || d.readyState !== "complete") return;

    // Swap in the latest signature without reloading the document.
    const next = latestRef.current;
    const applied = appliedRef.current;
    if (next.lang !== applied.lang) {
      d.documentElement.lang = next.lang;
      d.documentElement.dir = rtl() ? "rtl" : "ltr";
    }
    if (next.title !== applied.title) d.title = next.title;
    if (next.html !== applied.html) body.innerHTML = `\n${next.html}\n`;
    if (next.background !== applied.background) body.style.backgroundColor = next.background;
    if (next.padding !== applied.padding) body.style.padding = `${next.padding}px`;
    appliedRef.current = next;

    const gen = ++genRef.current;
    observerRef.current?.disconnect();
    const imgs = Array.from(body.querySelectorAll("img"));
    let forced = false;
    const measure = () => {
      if (gen !== genRef.current) return;
      const pad = next.padding;
      const h = Math.ceil(body.scrollHeight);
      if (h > 0) setDocHeight(h);
      const sig = body.querySelector(":scope > table") as HTMLElement | null;
      if (sig) {
        const w = Math.ceil(sig.offsetWidth + pad * 2);
        const sh = Math.ceil(sig.offsetHeight + pad * 2);
        // Images without a fixed height (logos, banners) change the size when they arrive.
        // Thumbnails stay hidden until then so they never visibly re-zoom.
        const ready = forced || imgs.every((img) => img.complete);
        setContent((prev) => (prev && prev.w === w && prev.h === sh && prev.ready === ready ? prev : { w, h: sh, ready }));
        if (ready) setShown(true);
      }
      // A loaded image always has a natural width; a settled one without it failed.
      const broken = imgs.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.getAttribute("src") ?? "");
      const key = broken.join("\n");
      if (key !== brokenKeyRef.current) {
        brokenKeyRef.current = key;
        brokenCbRef.current?.(broken);
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    observerRef.current = ro;
    measure();
    requestAnimationFrame(measure);
    imgs.forEach((img) => {
      if (img.complete) return;
      img.addEventListener("load", measure, { once: true });
      img.addEventListener("error", measure, { once: true });
    });
    // Never wait forever on a slow or hanging image host.
    if (imgs.some((img) => !img.complete)) {
      window.setTimeout(() => {
        forced = true;
        measure();
      }, 2500);
    }
  }, []);

  // A native load listener (not React's onLoad) so a load that happens before hydration is
  // still handled: if the document is already complete we sync immediately.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    sync();
    frame.addEventListener("load", sync);
    return () => frame.removeEventListener("load", sync);
  }, [sync]);

  // Push every change into the already-loaded document (or queue it until the load event).
  useEffect(() => {
    latestRef.current = { html, background, padding, lang, title: frameTitle };
    sync();
  }, [html, background, padding, lang, frameTitle, sync]);

  // Contain-fit (thumbnails): scale the signature, not the whole virtual page, into the box and center it.
  const cw = Math.min(content?.w ?? virtualWidth ?? 0, virtualWidth ?? 0);
  const ch = content?.h ?? docHeight;
  const scale = box && cw ? Math.min(1, box.w / cw, box.h / ch) : 0;
  const rawLeft = box ? Math.max(0, (box.w - cw * scale) / 2) : 0;
  const rawTop = box ? Math.max(0, (box.h - ch * scale) / 2) : 0;

  // Put the thumbnail on whole device pixels *on the page*, not just inside its box: card
  // sizes in a flexible grid are often fractional (e.g. 198.75px). A scaled iframe at a
  // sub-pixel position is re-snapped by the compositor on every scroll and repaint, which
  // makes its text shiver. Runs after every render so a moved card is corrected too.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const boxEl = boxRef.current;
    if (!virtualWidth || !frame || !boxEl) return;
    const r = boxEl.getBoundingClientRect();
    frame.style.left = `${snap(r.left + rawLeft) - r.left}px`;
    frame.style.top = `${snap(r.top + rawTop) - r.top}px`;
  });

  if (!virtualWidth) {
    return (
      <div className={className}>
        <iframe
          ref={frameRef}
          translate="no"
          title={frameTitle}
          srcDoc={doc}
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          tabIndex={interactive ? undefined : -1}
          className={cn("block border-0", !interactive && "pointer-events-none")}
          style={{ width: "100%", height: docHeight }}
        />
      </div>
    );
  }


  return (
    <div ref={boxRef} className={cn("relative overflow-hidden", className)} style={{ backgroundColor: background }}>
      <iframe
        ref={frameRef}
        translate="no"
        title={frameTitle}
        srcDoc={doc}
        scrolling="no"
        sandbox="allow-same-origin"
        loading="lazy"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute border-0"
        style={{
          width: virtualWidth,
          height: Math.max(docHeight, ch),
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          opacity: box && shown ? 1 : 0,
          transition: "opacity 150ms",
        }}
      />
    </div>
  );
}
