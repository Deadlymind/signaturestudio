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
   * When set, the signature is laid out at this virtual width and scaled down to fit the
   * container (used for template thumbnails).
   */
  virtualWidth?: number;
  interactive?: boolean;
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
  const wrapRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const [contentHeight, setContentHeight] = useState(120);
  const [scale, setScale] = useState(1);

  const doc = useMemo(() => renderDocument(html, { background, padding, title }), [html, background, padding, title]);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  // Fit-to-width scaling for thumbnails
  useEffect(() => {
    if (!virtualWidth || !wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w > 0) setScale(Math.min(1, w / virtualWidth));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [virtualWidth]);

  /**
   * Size the frame to its content. Measurement is driven from the parent window: the sandbox
   * disables scripts inside the frame, so observers created in the frame's realm never fire.
   */
  const attach = useCallback(() => {
    const body = frameRef.current?.contentDocument?.body;
    if (!body || !body.childElementCount) return;
    observerRef.current?.disconnect();
    const measure = () => {
      const h = Math.ceil(body.scrollHeight);
      if (h > 0) setContentHeight(h);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    observerRef.current = ro;
    requestAnimationFrame(measure);
    // Images load after the document; re-measure as they arrive.
    body.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", measure, { once: true });
    });
  }, []);

  // A native load listener (not React's onLoad) so a load that happens before hydration is
  // still handled: if the document is already complete we attach immediately.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    if (frame.contentDocument?.readyState === "complete") attach();
    frame.addEventListener("load", attach);
    return () => frame.removeEventListener("load", attach);
  }, [doc, attach]);

  const iframe = (
    <iframe
      ref={frameRef}
      title={title}
      srcDoc={doc}
      scrolling={virtualWidth ? "no" : undefined}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      loading={virtualWidth ? "lazy" : undefined}
      tabIndex={interactive ? undefined : -1}
      className={cn("block border-0", !interactive && "pointer-events-none")}
      style={
        virtualWidth
          ? { width: virtualWidth, height: contentHeight, transform: `scale(${scale})`, transformOrigin: "top left" }
          : { width: "100%", height: contentHeight }
      }
    />
  );

  if (!virtualWidth) return <div className={className}>{iframe}</div>;
  return (
    <div ref={wrapRef} className={cn("overflow-hidden", className)} style={{ height: contentHeight * scale }}>
      {iframe}
    </div>
  );
}
