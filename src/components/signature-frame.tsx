"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { renderDocument } from "@/lib/signature/render";
import { cn } from "@/lib/utils";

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
}

interface Size {
  w: number;
  h: number;
}

interface ContentSize extends Size {
  /** All images finished (or failed) loading, so the size is final. */
  ready: boolean;
}

/**
 * Renders signature HTML inside a sandboxed iframe (no scripts) so the app's CSS cannot leak into
 * the preview — what you see is what the email client receives. The frame auto-sizes to its content.
 */
export function SignatureFrame({
  html,
  background = "#FFFFFF",
  padding = 20,
  title = "Signature preview",
  className,
  virtualWidth,
  interactive = true,
}: SignatureFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  /** Full document height (iframe height). */
  const [docHeight, setDocHeight] = useState(120);
  /** Size of the signature itself, including padding — what thumbnails fit to. */
  const [content, setContent] = useState<ContentSize | null>(null);
  const [box, setBox] = useState<Size | null>(null);

  const doc = useMemo(() => renderDocument(html, { background, padding, title }), [html, background, padding, title]);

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
  const attach = useCallback(() => {
    const body = frameRef.current?.contentDocument?.body;
    if (!body || !body.childElementCount) return;
    observerRef.current?.disconnect();
    const imgs = Array.from(body.querySelectorAll("img"));
    let forced = false;
    const measure = () => {
      const h = Math.ceil(body.scrollHeight);
      if (h > 0) setDocHeight(h);
      const sig = body.querySelector(":scope > table") as HTMLElement | null;
      if (sig) {
        const w = Math.ceil(sig.offsetWidth + padding * 2);
        const sh = Math.ceil(sig.offsetHeight + padding * 2);
        // Images without a fixed height (logos, banners) change the size when they arrive.
        // Thumbnails stay hidden until then so they never visibly re-zoom.
        const ready = forced || imgs.every((img) => img.complete);
        setContent((prev) => (prev && prev.w === w && prev.h === sh && prev.ready === ready ? prev : { w, h: sh, ready }));
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    observerRef.current = ro;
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
  }, [padding]);

  // A native load listener (not React's onLoad) so a load that happens before hydration is
  // still handled: if the document is already complete we attach immediately.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    if (frame.contentDocument?.readyState === "complete") attach();
    frame.addEventListener("load", attach);
    return () => frame.removeEventListener("load", attach);
  }, [doc, attach]);

  if (!virtualWidth) {
    return (
      <div className={className}>
        <iframe
          ref={frameRef}
          title={title}
          srcDoc={doc}
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          tabIndex={interactive ? undefined : -1}
          className={cn("block border-0", !interactive && "pointer-events-none")}
          style={{ width: "100%", height: docHeight }}
        />
      </div>
    );
  }

  // Contain-fit: scale the signature (not the whole virtual page) into the box and center it.
  const cw = Math.min(content?.w ?? virtualWidth, virtualWidth);
  const ch = content?.h ?? docHeight;
  const scale = box ? Math.min(1, box.w / cw, box.h / ch) : 0;
  const left = box ? Math.max(0, (box.w - cw * scale) / 2) : 0;
  const top = box ? Math.max(0, (box.h - ch * scale) / 2) : 0;

  return (
    <div ref={boxRef} className={cn("relative overflow-hidden", className)} style={{ backgroundColor: background }}>
      <iframe
        ref={frameRef}
        title={title}
        srcDoc={doc}
        scrolling="no"
        sandbox="allow-same-origin"
        loading="lazy"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute border-0"
        style={{
          left,
          top,
          width: virtualWidth,
          height: Math.max(docHeight, ch),
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          opacity: box && content?.ready ? 1 : 0,
          transition: "opacity 150ms",
        }}
      />
    </div>
  );
}
