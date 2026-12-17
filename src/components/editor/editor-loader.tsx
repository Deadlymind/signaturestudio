"use client";

import dynamic from "next/dynamic";
import { LogoMark } from "@/components/logo";

/**
 * The editor reads localStorage during its first render, so it is client-only.
 * This avoids hydration mismatches and "set state in effect" restore logic.
 */
const Editor = dynamic(() => import("./editor-shell"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <LogoMark className="size-10 animate-pulse" />
      Loading editor…
    </div>
  ),
});

export function EditorLoader() {
  return <Editor />;
}
